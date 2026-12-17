import { SOURCE_MAX_BYTES, UPLOAD_MAX_BYTES } from '@prompttoppt/validation/source-limits' // (its own entry: the file-reading worker loads no other workspace code)
import { Readability } from '@mozilla/readability'
import { parseHTML } from 'linkedom'
import { extractText, getDocumentProxy } from 'unpdf'
import { unzipSync } from 'fflate'
import { CSV_MAX_BYTES, fromCsv } from './csv.ts'
import { DOCX_MAX_BYTES, fromDocx } from './docx.ts'
import { EML_MAX_BYTES, fromEml } from './eml.ts'
import { SourceError } from './errors.ts'
import { clean, MAX_TEXT_CHARS } from './limits.ts'
import { fromTranscript } from './transcript.ts'
import { XLSX_MAX_BYTES, fromXlsx } from './xlsx.ts'
import { isEncryptedOffice, isOle, isZip, zipNames } from './zip.ts'
import { tablesFromItems } from './pdf-tables.ts'
import { capTables, tableFromChartXml, tablesFromHtml, tableText, tablesFromSlideXml, type RawTable } from './tables.ts'
import { assertPublicUrl, BlockedUrlError, safeFetch } from './ssrf.ts'

export interface Extracted {
  title: string
  /** locator → text; locator is what citations show ("p. 4", "section 2") */
  parts: { locator: string | null; text: string }[]
  /** set when the text came from a Google document: what kind of file it was exported as (decides the icon) */
  kind?: 'docx' | 'xlsx' | 'pptx'
  /** the tables found in it, kept as rows and columns (tables.ts): sheets, Word tables, PowerPoint tables and chart figures, web-page tables */
  tables?: RawTable[]
  /** how much of a paged file was read: its pages, the pages that gave text, and whether the text was cut at the size limit (the sources panel says "partly read") */
  coverage?: { total: number; read: number; truncated: boolean }
  /** a web page's own headings with the text under each (its main content only): the free URL to PPT tool previews them. Not stored. */
  sections?: { heading: string; level: number; text: string }[]
}

/** What to tell a person when a website refuses or fails: plain words and a way forward (many news sites block automated readers on purpose). */
export function pageStatusMessage(status: number): string {
  if (status === 401 || status === 403) return `That website does not allow automated reading (it answered ${status}). Many news sites do this. Copy the text from the page and use Paste text, or try another link.`
  if (status === 404 || status === 410) return `That page was not found (${status}). Check the address.`
  if (status === 429) return 'That website is limiting automated visits right now. Try again in a few minutes, or paste the text.'
  if (status >= 500) return `That website had a problem on its side (error ${status}). Try again later, or paste the text.`
  return `The page responded with ${status}. Try another link, or paste the text.`
}

export const MAX_FETCH_BYTES = 2 * 1024 * 1024
export { MAX_TEXT_CHARS }
const MAX_REDIRECTS = 3


/** Chunk on paragraph boundaries (~1500 chars) so citations point at a small, findable region. */
export function chunkText(parts: Extracted['parts'], target = 1500): { locator: string | null; text: string }[] {
  const out: { locator: string | null; text: string }[] = []
  for (const part of parts) {
    let cur = ''
    const flush = () => {
      if (cur.trim()) out.push({ locator: part.locator, text: cur.trim() })
      cur = ''
    }
    for (const para of part.text.split(/\n{2,}/)) {
      if (cur && cur.length + para.length > target) flush()
      if (para.length > target * 2) {
        for (let i = 0; i < para.length; i += target) out.push({ locator: part.locator, text: para.slice(i, i + target) })
      } else cur += (cur ? '\n\n' : '') + para
    }
    flush()
  }
  return out
}

export function fromText(title: string, text: string): Extracted {
  return { title: title.slice(0, 200) || 'Pasted text', parts: [{ locator: null, text: clean(text).slice(0, MAX_TEXT_CHARS) }] }
}

/** the parts of a page that are never its content: menus, the site's header and footer, side bars, forms, hidden things */
const PAGE_CHROME = 'nav, header, footer, aside, form, dialog, [role="navigation"], [role="banner"], [role="contentinfo"], [role="search"], [aria-hidden="true"], [hidden]'

export function fromHtml(html: string, url: string): Extracted {
  const { document } = parseHTML(html)
  // the page's data tables, from the WHOLE page minus its menus, header, footer and side bars. Readability's "main content" alone is not enough: on many pages (a car-sales
  // page, a results page) the figures sit in a table beside a short intro that Readability takes for the article. Read first: Readability changes the document it reads.
  const whole = parseHTML(html).document
  for (const el of Array.from(whole.querySelectorAll(PAGE_CHROME)) as { remove(): void }[]) el.remove()
  const tables = capTables(tablesFromHtml(whole.body as never))
  const article = new Readability(document as never).parse() // main content, not nav/ads
  const text = clean(article?.textContent ?? document.body?.textContent ?? '')
  if (text.length < 80 && !tables.length) throw new Error('Could not find readable content on that page')
  // each table the article text does not already hold goes in as its own part ("table 2"), so writers, citations and the figure checks see its figures
  const inText = (t: RawTable) => t.rows.slice(0, 3).every((r) => r.filter((c) => /\d/.test(c)).every((c) => text.includes(c)))
  let room = MAX_TEXT_CHARS - Math.min(text.length, MAX_TEXT_CHARS)
  const tableParts: Extracted['parts'] = []
  for (const t of tables) {
    if (inText(t)) continue
    const tt = clean(tableText(t))
    if (tt.length > room) break
    tableParts.push({ locator: t.locator, text: tt }); room -= tt.length
  }
  const parts = [...(text.length >= 80 ? [{ locator: null, text: text.slice(0, MAX_TEXT_CHARS) }] : []), ...tableParts]
  const sections = article?.content ? pageSections(article.content) : []
  return { title: (article?.title || document.title || new URL(url).hostname).slice(0, 200), parts, ...(tables.length ? { tables } : {}), ...(sections.length ? { sections } : {}) }
}

const SECTION_CHARS = 2000
/** the main content's headings (h2–h4; h1 is the page title) and the paragraphs and list items under each, in order; text before the first heading is the intro (heading "") */
export function pageSections(html: string): NonNullable<Extracted['sections']> {
  const { document } = parseHTML(`<!doctype html><html><body>${html}</body></html>`)
  const out: NonNullable<Extracted['sections']> = [{ heading: '', level: 1, text: '' }]
  for (const el of Array.from(document.querySelectorAll('h2, h3, h4, p, li, blockquote')) as { tagName: string; textContent: string | null; closest(s: string): unknown }[]) {
    const tag = el.tagName.toLowerCase()
    const t = (el.textContent ?? '').replace(/\[(?:edit|\d{1,3}|citation needed)\]/gi, '').replace(/\s+/g, ' ').trim()
    if (!t) continue
    if (/^h\d$/.test(tag)) { if (out.length >= 60) break; out.push({ heading: t.slice(0, 120), level: Number(tag[1]), text: '' }); continue }
    if (tag !== 'li' && el.closest('li')) continue // a paragraph inside a list item was read with the item
    const cur = out[out.length - 1]!
    if (cur.text.length < SECTION_CHARS) cur.text += `${cur.text ? '\n' : ''}${tag === 'li' ? '- ' : ''}${t}`.slice(0, SECTION_CHARS)
  }
  return out.filter((x) => x.heading || x.text)
}

type FetchLike = (url: string, init: { redirect: 'manual'; signal: AbortSignal; headers: Record<string, string> }) => Promise<Response>

/** Fetch a public web page: validated URL, validated redirects, size + time caps, text/html only. */
export async function fetchPage(rawUrl: string, fetchImpl?: FetchLike): Promise<Extracted> {
  const doFetch: FetchLike = fetchImpl ?? ((u, init) => safeFetch(u, init))
  let url = assertPublicUrl(rawUrl)
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const res = await doFetch(url.toString(), { redirect: 'manual', signal: AbortSignal.timeout(10_000), headers: { 'User-Agent': 'SlidesDone-bot/1.0', Accept: 'text/html,text/plain' } })
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get('location')
      if (!loc) throw new Error('Bad redirect')
      url = assertPublicUrl(new URL(loc, url).toString()) // every hop re-validated
      continue
    }
    if (!res.ok) throw new Error(pageStatusMessage(res.status))
    const type = res.headers.get('content-type') ?? ''
    if (!/text\/html|text\/plain|application\/xhtml/.test(type)) throw new Error('That URL is not a web page')
    const reader = res.body?.getReader()
    if (!reader) throw new Error('Empty response')
    const chunks: Uint8Array[] = []
    let total = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.length
      if (total > MAX_FETCH_BYTES) {
        await reader.cancel()
        throw new Error('Page is too large')
      }
      chunks.push(value)
    }
    const body = Buffer.concat(chunks).toString('utf8')
    return type.includes('text/plain') ? { title: url.hostname, parts: [{ locator: null, text: clean(body).slice(0, MAX_TEXT_CHARS) }] } : fromHtml(body, url.toString())
  }
  throw new Error('Too many redirects')
}

/** a PDF with no text at all (a scan, or text turned into pictures): the routes answer SCANNED_PDF and the editor offers to read its pages as pictures */
export const SCANNED_PDF_MESSAGE = 'This PDF has no text to read: it is a scan, or its text was turned into pictures. Its pages can be read as pictures instead (a few credits per page).'
export const isScannedPdfError = (e: unknown) => (e as Error | undefined)?.message === SCANNED_PDF_MESSAGE

export const PDF_MAX_BYTES = SOURCE_MAX_BYTES.pdf // packages/validation/src/source-limits.ts
export const PDF_MAX_PAGES = 200
const PDF_PARSE_MS = 25_000

export async function fromPdf(bytes: Uint8Array, filename: string): Promise<Extracted> {
  // Magic-byte check: never trust the extension or client-declared content type.
  if (Buffer.from(bytes.subarray(0, 5)).toString('latin1') !== '%PDF-') throw new Error('That file is not a PDF')
  // pdf.js runs in this process: a crafted PDF must not be able to hold it forever, so parsing gets a wall-clock budget
  let timer: NodeJS.Timeout | undefined
  const timeout = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('That PDF took too long to read')), PDF_PARSE_MS) })
  const work = (async () => {
    const pdf = await getDocumentProxy(new Uint8Array(bytes))
    if (pdf.numPages > PDF_MAX_PAGES) throw new Error(`PDF has too many pages (max ${PDF_MAX_PAGES})`)
    const text = await extractText(pdf, { mergePages: false })
    // the tables of figures, from where the words sit on each page (pdf-tables.ts); never allowed to fail the text
    const tables: RawTable[] = []
    try {
      for (let n = 1; n <= pdf.numPages && tables.length < 40; n++) {
        const content = await (await pdf.getPage(n)).getTextContent()
        const items = content.items.flatMap((it) => ('str' in it && it.transform ? [{ str: it.str, x: it.transform[4]!, y: it.transform[5]!, w: it.width, h: it.height || Math.abs(it.transform[3]!) }] : []))
        tables.push(...tablesFromItems(items, n))
      }
    } catch { /* the text is what counts */ }
    return { ...text, tables, pages: pdf.numPages }
  })()
  work.catch(() => {}) // a late failure after the timeout must not surface as an unhandled rejection
  const { text, tables: found, pages } = await Promise.race([work, timeout]).finally(() => clearTimeout(timer))
  const parts = text.map((t, i) => ({ locator: `p. ${i + 1}`, text: clean(t) })).filter((p) => p.text)
  if (parts.length === 0) throw new Error(SCANNED_PDF_MESSAGE)
  let budget = MAX_TEXT_CHARS
  const kept = capTables(found)
  const cut = parts.map((p) => ({ ...p, text: p.text.slice(0, Math.max(0, (budget -= p.text.length) + p.text.length)) })).filter((p) => p.text)
  return { title: filename.replace(/\.pdf$/i, '').slice(0, 200) || 'PDF', ...(kept.length ? { tables: kept } : {}), parts: cut, coverage: { total: pages, read: cut.length, truncated: cut.length < parts.length || cut.some((p, i) => p.text.length < parts[i]!.text.length) } }
}

export const PPTX_MAX_BYTES = SOURCE_MAX_BYTES.pptx // packages/validation/src/source-limits.ts
export const PPTX_MAX_SLIDES = 200
export const TXT_MAX_BYTES = UPLOAD_MAX_BYTES.text // packages/validation/src/source-limits.ts
const MAX_TOTAL_INFLATED = 40 * 1024 * 1024
const MAX_ENTRY_BYTES = 8 * 1024 * 1024 // one slide's XML can't legitimately be larger → zip-bomb guard

const XML_ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }
const decodeXml = (s: string) => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, e: string) => (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : (XML_ENTITIES[e.toLowerCase()] ?? '')))

/** Text of a slide / notes XML: each <a:p> paragraph on its own line, runs (<a:t>) joined, tabs/breaks kept as spaces. */
/** Placeholders a notes page carries that are not the speaker's notes: the slide picture, slide number, header, footer and date (the slide number's "1" was read as a note). */
const NOT_NOTES = /<p:ph\b[^>]*\btype="(?:sldNum|sldImg|hdr|ftr|dt)"/
/** The speaker notes on a notes page: the text of its shapes, leaving out the slide number, header, footer and date placeholders. */
export function notesText(xml: string): string {
  const shapes = xml.match(/<p:sp\b[^>]*>[\s\S]*?<\/p:sp>/g)
  if (!shapes) return xmlText(xml)
  return xmlText(shapes.filter((s) => !NOT_NOTES.test(s)).join(''))
}

function xmlText(xml: string): string {
  return xml
    .split(/<\/a:p>/)
    .map((para) => [...para.matchAll(/<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/g)].map((m) => decodeXml(m[1]!)).join(''))
    .map((l) => l.trim())
    .filter(Boolean)
    .join('\n')
}

/**
 * PowerPoint (.pptx = a zip of XML). Reads slide text and speaker notes, one part per slide ("slide 4"). Old binary .ppt files
 * are rejected with a hint. Entry names are filtered BEFORE decompression and oversized entries are skipped (zip-bomb guard).
 */
export function fromPptx(bytes: Uint8Array, filename: string): Extracted {
  const head = Buffer.from(bytes.subarray(0, 8))
  if (head.subarray(0, 4).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0]))) throw new Error('Old .ppt files are not supported — open it in PowerPoint and save as .pptx')
  if (!(head[0] === 0x50 && head[1] === 0x4b)) throw new Error('That file is not a PowerPoint (.pptx) presentation')
  let entries: Record<string, Uint8Array>
  // Zip-bomb guard: besides the per-entry cap, the TOTAL that would be inflated and the NUMBER of entries are capped (a 15 MB file of many 8 MB entries
  // would otherwise inflate to gigabytes of memory in the API process).
  let total = 0, count = 0, extra = 0, bomb = false
  try {
    entries = unzipSync(new Uint8Array(bytes), {
      filter: (f) => {
        if (!/^ppt\/(slides\/slide\d+|notesSlides\/notesSlide\d+|charts\/chart\d+)\.xml$/.test(f.name) && !/^ppt\/slides\/_rels\/slide\d+\.xml\.rels$/.test(f.name)) return false // (charts and slide links: a chart's own figures are read as a table)
        total += f.originalSize
        // slides and notes keep their own cap; charts and slide links are counted apart (a deck can have a chart and a link file per slide), so neither can be used to pass the other
        if (/^ppt\/(slides|notesSlides)\/[a-zA-Z]+\d+\.xml$/.test(f.name)) count++; else extra++
        if (f.originalSize > MAX_ENTRY_BYTES || total > MAX_TOTAL_INFLATED || count > 2 * PPTX_MAX_SLIDES + 10 || extra > 3 * PPTX_MAX_SLIDES + 10) { bomb = true; return false }
        return true
      },
    })
  } catch {
    throw new Error('That PowerPoint file could not be opened')
  }
  if (bomb) throw new Error('That PowerPoint file is too large or unusual to read')
  const num = (name: string) => Number(/(\d+)\.xml$/.exec(name)?.[1] ?? 0)
  const slides = Object.keys(entries).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => num(a) - num(b))
  if (slides.length === 0) throw new Error('No slides found in that PowerPoint file')
  if (slides.length > PPTX_MAX_SLIDES) throw new Error(`That presentation has too many slides (max ${PPTX_MAX_SLIDES})`)
  const dec = new TextDecoder()
  const notes = new Map(Object.keys(entries).filter((n) => n.startsWith('ppt/notesSlides/')).map((n) => [num(n), notesText(dec.decode(entries[n]!))]))
  let budget = MAX_TEXT_CHARS
  const parts: Extracted['parts'] = []
  for (const name of slides) {
    const n = num(name)
    const body = xmlText(dec.decode(entries[name]!))
    const note = notes.get(n)
    const text = clean([body, note ? `Speaker notes: ${note}` : ''].filter(Boolean).join('\n\n'))
    if (!text || budget <= 0) continue
    parts.push({ locator: `slide ${n}`, text: text.slice(0, budget) })
    budget -= text.length
  }
  if (parts.length === 0) throw new Error('No text found in that PowerPoint file (it may contain only images)')
  // its tables and the figures of its native charts, slide by slide (a chart is found through the slide's links: ../charts/chartN.xml)
  const tables: RawTable[] = []
  for (const name of slides) {
    const n = num(name)
    tables.push(...tablesFromSlideXml(dec.decode(entries[name]!), n))
    const rels = entries[`ppt/slides/_rels/slide${n}.xml.rels`]
    for (const m of rels ? dec.decode(rels).matchAll(/Target="(?:\.\.\/|\/ppt\/)charts\/(chart\d+\.xml)"/g) : []) {
      const x = entries[`ppt/charts/${m[1]}`]
      const t = x ? tableFromChartXml(dec.decode(x), n) : null
      if (t) tables.push(t)
    }
  }
  const kept = capTables(tables)
  return { title: filename.replace(/\.pptx?$/i, '').slice(0, 200) || 'Presentation', parts, ...(kept.length ? { tables: kept } : {}) }
}

/** Plain text / Markdown. Rejects anything that looks binary. */
export function fromTextFile(bytes: Uint8Array, filename: string): Extracted {
  if (bytes.length > TXT_MAX_BYTES) throw new Error('Text files can be up to 1 MB')
  if (bytes.subarray(0, 4096).includes(0)) throw new Error('That file does not look like plain text')
  const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes)
  if (text.trim().length < 20) throw new Error('That file has too little text')
  return fromText(filename.replace(/\.(txt|md|markdown)$/i, ''), text)
}

export type FileKind = 'pdf' | 'pptx' | 'docx' | 'xlsx' | 'csv' | 'email' | 'text' | 'transcript'
export const FILE_MAX_BYTES = Math.max(PDF_MAX_BYTES, PPTX_MAX_BYTES, DOCX_MAX_BYTES, XLSX_MAX_BYTES, CSV_MAX_BYTES)
export const FILE_TYPES_HELP = 'PDF, Word (.docx), PowerPoint (.pptx), Excel (.xlsx), CSV, email (.eml), caption files (.srt, .vtt), or text/Markdown'

/** a file whose NAME says one type while its contents are something else (damaged, or renamed) */
const NOT_REALLY = (what: string) => { const a = /^[aeiou]/i.test(what) ? 'an' : 'a'; return `That file is named like ${a} ${what} but is not one inside — it may be damaged or renamed from another type. Open it and save it as ${a} ${what} again.` }
const ext = (name: string) => /\.([a-z0-9]+)$/i.exec(name)?.[1]?.toLowerCase() ?? ''
const tooBig = (kind: string, max: number, n: number) => { if (n > max) throw new SourceError(`That ${kind} is larger than ${Math.round(max / 1024 / 1024)} MB`) }

/** Decides what an upload is from its CONTENT (magic bytes, and for zip files the names inside), never from the file name or declared type; the extension only separates the plain-text kinds. */
export async function fromFile(bytes: Uint8Array, filename: string): Promise<{ kind: FileKind; extracted: Extracted }> {
  const head = Buffer.from(bytes.subarray(0, 5)).toString('latin1')
  const e = ext(filename)
  // said plainly, before anything else: an empty file is not an "unsupported type"
  if (bytes.length === 0) throw new SourceError('That file is empty. Check you chose the right file and try again.')
  if (head === '%PDF-') {
    if (bytes.length > PDF_MAX_BYTES) throw new Error('PDF is larger than 10 MB')
    return { kind: 'pdf', extracted: await fromPdf(bytes, filename) }
  }
  if (isEncryptedOffice(bytes)) throw new SourceError('That file is password-protected. Remove the password in Word, Excel or PowerPoint, save it, and upload it again.')
  if (isOle(bytes)) {
    if (e === 'msg') return { kind: 'email', extracted: fromEml(bytes, filename) } // throws the .msg hint
    if (e === 'doc' || e === 'dot' || e === 'rtf') throw new SourceError('Old .doc files are not supported — open it in Word and save as .docx')
    if (e === 'xls' || e === 'xlt') throw new SourceError('Old .xls files are not supported — open it in Excel and save as .xlsx (or CSV)')
    if (e === 'ppt' || e === 'pps') throw new SourceError('Old .ppt files are not supported — open it in PowerPoint and save as .pptx')
    throw new SourceError(`Unsupported file type — upload ${FILE_TYPES_HELP}`)
  }
  if (isZip(bytes)) {
    const names = zipNames(bytes)
    if (names.includes('word/document.xml')) { tooBig('Word file', DOCX_MAX_BYTES, bytes.length); return { kind: 'docx', extracted: fromDocx(bytes, filename) } }
    if (names.includes('xl/workbook.xml')) { tooBig('workbook', XLSX_MAX_BYTES, bytes.length); return { kind: 'xlsx', extracted: fromXlsx(bytes, filename) } }
    if (names.includes('xl/workbook.bin')) throw new SourceError('.xlsb workbooks are not supported — open it in Excel and save as .xlsx (or CSV)')
    if (names.some((n) => n.startsWith('ppt/slides/') || n === 'ppt/presentation.xml')) { tooBig('PowerPoint file', PPTX_MAX_BYTES, bytes.length); return { kind: 'pptx', extracted: fromPptx(bytes, filename) } }
    if (e === 'docx' || e === 'xlsx' || e === 'pptx') throw new SourceError(NOT_REALLY(e === 'docx' ? 'Word document' : e === 'xlsx' ? 'Excel workbook' : 'PowerPoint file'))
    throw new SourceError(`Unsupported file type — upload ${FILE_TYPES_HELP}`)
  }
  if (e === 'csv' || e === 'tsv') { tooBig('file', CSV_MAX_BYTES, bytes.length); return { kind: 'csv', extracted: fromCsv(bytes, filename) } }
  if (e === 'eml') { tooBig('email', EML_MAX_BYTES, bytes.length); return { kind: 'email', extracted: fromEml(bytes, filename) } }
  if (e === 'srt' || e === 'vtt' || e === 'sbv') {
    if (bytes.length > UPLOAD_MAX_BYTES.captions) throw new SourceError('That caption file is larger than 2 MB')
    if (bytes.subarray(0, 4096).includes(0)) throw new SourceError('That file does not look like a caption file')
    return { kind: 'transcript', extracted: fromTranscript(filename.replace(/\.(srt|vtt|sbv)$/i, ''), new TextDecoder('utf-8', { fatal: false }).decode(bytes)) }
  }
  // every content check has run (a real Word file renamed .pdf was read as Word above): what is left is named .pdf but is not one —
  // telling this person to "upload a PDF" would make no sense to them
  if (e === 'pdf') throw new SourceError(NOT_REALLY('PDF'))
  if (e === 'doc' || e === 'xls' || e === 'ppt' || e === 'docx' || e === 'xlsx' || e === 'pptx') throw new SourceError(NOT_REALLY(e === 'docx' || e === 'doc' ? 'Word document' : e === 'xlsx' || e === 'xls' ? 'Excel workbook' : 'PowerPoint file'))
  if (!/\.(txt|md|markdown|text)$/i.test(filename)) throw new SourceError(`Unsupported file type — upload ${FILE_TYPES_HELP}`)
  return { kind: 'text', extracted: fromTextFile(bytes, filename) }
}

export { BlockedUrlError, SourceError }
