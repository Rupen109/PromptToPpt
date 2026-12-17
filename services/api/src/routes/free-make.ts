import { Hono, type MiddlewareHandler } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { nanoid } from 'nanoid'
import { z } from 'zod'
import { AIUnavailableError } from '@prompttoppt/ai'
import { deckLanguage } from '@prompttoppt/validation/languages'
import { aiConfigured, gateway } from '../ai/gateway.ts'
import { creditPrice, refundCredits, reserveCredits } from '../billing/credits.ts'
import { getEntitlements } from '../billing/entitlements.ts'
import { env } from '../env.ts'
import { zValidator } from '../lib/validate.ts'
import { clientIp, rateLimit } from '../middleware/rate-limit.ts'
import { BlockedUrlError, SourceError, fromText, type Extracted } from '../sources/extract.ts'
import { pageReader } from '../ai/linked-pages.ts'
import { isYouTubeLink } from '../sources/transcript.ts'
import { parseWikipediaLink, readWikipediaLink } from '../research/wikipedia.ts'
import { IMAGE_MAX_BYTES, ImageError, imageReadOutput, imageReadPrompt, inspectImage } from '../sources/image-read.ts'
import { notesPrompt, outlineOutput, type OutlineOutput } from '../free-tools/prompts.ts'
import type { AppEnv } from '../middleware/session.ts'
import { busyAnswer, uploadGate } from '../middleware/upload-gate.ts'
import { BusyError, parseUpload } from '../sources/parse-pool.ts'
import { freeToolBurst, freeToolGuard } from '../free-tools/limits.ts'
import { cleanChatText, firstSentence, outlineFromMarkdown, outlineFromPageSections, outlineFromParts, plainInline, shorten, wordCount, type MadeOutline } from '../free-tools/outline-from.ts'
import { sheetPreview } from '../free-tools/sheet-preview.ts'
import { dailyAttachLimit, storeAttachment } from './drafts.ts'
import { fileErrorMessage } from './sources.ts'

/**
 * The free "make a deck from X" tools (Word, Excel, an AI chat answer, notes, pictures, a link). Each reads what the visitor brings with the readers the product
 * already has, shows a free preview made by CODE where the material has a shape (no model call for a stranger), and keeps the read material for an hour as a draft
 * attachment, so "Make slides" opens the editor with it (the same hand-off as PDF to presentation). Mounted inside /api/v1/free-tools.
 */
export const freeMake = new Hono<AppEnv>()

const MB = 1024 * 1024
/** what a visitor may upload without an account (signed-in sources take 15 MB) */
export const FREE_OFFICE_MAX_BYTES = 10 * MB
const fail = (c: any, status: 400 | 413 | 422 | 429 | 503, code: string, message: string) => c.json({ success: false, error: { code, message } }, status)
const words = (parts: { text: string }[]) => parts.reduce((n, p) => n + wordCount(p.text), 0)
const tooBig = (what: string) => `That ${what} is larger than 10 MB. Save a copy with smaller pictures, or sign up free to use files up to 15 MB.`

/** reads one uploaded office file in the parsing pool; answers a refusal (Response) or the parsed file */
async function readUpload(c: any, maxBytes: number, what: string) {
  const file = (await c.req.parseBody())['file']
  if (!(file instanceof File)) return fail(c, 400, 'NO_FILE', `Attach a ${what} as "file"`)
  if (file.size > maxBytes) return fail(c, 413, 'TOO_LARGE', tooBig(what))
  try {
    return await parseUpload(new Uint8Array(await file.arrayBuffer()), file.name)
  } catch (e) {
    if (e instanceof BusyError) return busyAnswer(c)
    return fail(c, 422, 'PARSE_FAILED', fileErrorMessage(e))
  }
}

/**
 * Word to PPT: a .docx becomes a slide outline from its own headings (each section a slide, its lists or first sentences the points), free and with no AI. The whole
 * document (text and tables) is kept for an hour for "Make slides".
 */
freeMake.post(
  '/word',
  uploadGate, freeToolBurst, dailyAttachLimit,
  bodyLimit({ maxSize: FREE_OFFICE_MAX_BYTES + 64 * 1024, onError: (c) => fail(c, 413, 'TOO_LARGE', tooBig('Word file')) }),
  async (c) => {
    const parsed = await readUpload(c, FREE_OFFICE_MAX_BYTES, 'Word file')
    if (parsed instanceof Response) return parsed
    if (parsed.kind !== 'docx') return fail(c, 422, 'NOT_WORD', parsed.kind === 'pdf' ? 'That is a PDF. Use our free PDF to PPT with AI tool for PDFs, or upload a Word (.docx) file here.' : 'That is not a Word (.docx) file. Upload a .docx document (in Word: File, Save as, Word Document).')
    const ex = parsed.extracted
    const o = outlineFromParts(ex.parts, ex.title)
    if (!o.slides.length) return fail(c, 422, 'PARSE_FAILED', 'No text found in that Word document (it may contain only pictures).')
    const stored = await storeAttachment('docx', ex)
    return c.json({ success: true, data: { ...o, words: words(ex.parts), sections: ex.parts.length, tables: ex.tables?.length ?? 0, attachmentId: stored.id } })
  },
)

/**
 * Excel to PPT: an .xlsx or .csv is read (no AI); the page shows the tables found, what each column holds and the chart each table would make, from the cells'
 * own figures. The workbook (its text and its tables as rows and columns) is kept for an hour, so the editor's AI data visuals chart the real figures.
 */
freeMake.post(
  '/excel',
  uploadGate, freeToolBurst, dailyAttachLimit,
  bodyLimit({ maxSize: FREE_OFFICE_MAX_BYTES + 64 * 1024, onError: (c) => fail(c, 413, 'TOO_LARGE', tooBig('spreadsheet')) }),
  async (c) => {
    const parsed = await readUpload(c, FREE_OFFICE_MAX_BYTES, 'spreadsheet')
    if (parsed instanceof Response) return parsed
    if (parsed.kind !== 'xlsx' && parsed.kind !== 'csv') return fail(c, 422, 'NOT_SHEET', 'That is not an Excel workbook (.xlsx) or a CSV file. In Excel or Google Sheets, save or download it as .xlsx or .csv, then upload that.')
    const ex = parsed.extracted
    const view = sheetPreview(ex)
    const stored = await storeAttachment(parsed.kind, ex)
    return c.json({ success: true, data: { title: ex.title, ...view, attachmentId: stored.id } })
  },
)

/**
 * ChatGPT to PPT, Notes to PPT, and the text read from pictures (Image to PPT): pasted text becomes an outline. An AI chat answer is cleaned (the "Sure! Here is…"
 * opener, "Let me know…" closer, Markdown marks, designer directions, citation marks, emoji) and outlined from its own headings and lists by code. Notes with headings or
 * lists are outlined by code too; notes with no shape at all get ONE cheap model call (fast route, small output) behind the free tools' per-visitor and spend caps,
 * and when those caps are used up the code outline (by paragraph) is given instead. The text is kept for an hour for "Make slides".
 */
export const TEXT_OUTLINE_MAX_CHARS = 30_000
const FALLBACK_TITLE = { chat: 'Your presentation', notes: 'Notes', pictures: 'From your pictures' } as const
const language = z.string().trim().max(12).refine((l) => !!deckLanguage(l), 'That language is not offered').optional()

freeMake.post(
  '/text-outline',
  freeToolBurst, dailyAttachLimit,
  zValidator('json', z.object({
    text: z.string().trim().min(40, 'Paste a bit more text first (at least a couple of sentences)').max(TEXT_OUTLINE_MAX_CHARS, `That is too long. Paste up to ${TEXT_OUTLINE_MAX_CHARS.toLocaleString('en-US')} characters.`),
    from: z.enum(['chat', 'notes', 'pictures']),
    language,
  })),
  async (c) => {
    const { text, from, language: lang } = c.req.valid('json')
    const cleaned = from === 'chat' ? cleanChatText(text) : text.replace(/\r/g, '').trim()
    if (cleaned.replace(/\s/g, '').length < 20) return fail(c, 422, 'NOTHING_TO_OUTLINE', 'There is too little text left to make slides from. Paste the whole answer, not only its first line.')
    let made: MadeOutline = outlineFromMarkdown(cleaned, FALLBACK_TITLE[from])
    let ai = false
    if (from === 'notes' && !made.structured && aiConfigured) {
      let out: OutlineOutput | null = null
      const refused = await freeToolGuard(c, async () => {
        try { out = await gateway.run({ route: 'fast', requestType: 'free_notes', ...notesPrompt({ text: cleaned, language: lang }), schema: outlineOutput, ctx: {}, maxOutputTokens: 1800, thinkingBudget: 0 }) }
        catch (e) { if (!(e instanceof AIUnavailableError)) throw e } // the model is busy: the code outline below stands
      })
      const o = out as OutlineOutput | null
      if (!refused && o) { made = { title: o.title, slides: o.slides, structured: true, more: 0 }; ai = true }
    }
    if (!made.slides.length) return fail(c, 422, 'NOTHING_TO_OUTLINE', 'I could not find sentences or lines to turn into slides in that text.')
    const stored = await storeAttachment('text', fromText(made.title, from === 'chat' ? cleaned.split('\n').map((l) => plainInline(l)).join('\n') : cleaned))
    return c.json({ success: true, data: { ...made, ai, words: wordCount(cleaned), attachmentId: stored.id } })
  },
)

/**
 * A picture read by AI (Notes to PPT's photo of handwritten notes; Image to PPT's "read with AI"): the picture-to-text reader the editor uses (image-read.ts), on the
 * fast route. The picture is never stored; its text comes back to the page, where the visitor checks it before making the outline. Visitors: FREE_PICTURE_IP_DAY
 * pictures a day each, behind the free tools' daily runs and spend cap. Signed in: the editor's price for reading a picture (credit_cost read_image), refunded when
 * nothing could be read.
 */
const pictureVisitorDay = rateLimit({ windowMs: 86_400_000, max: env.FREE_PICTURE_IP_DAY, key: (c) => `pic:${clientIp(c)}`, message: "You've used today's free picture readings. Sign up free to keep going (reading a picture then uses a few credits), type the notes instead, or come back tomorrow." })
const visitorsOnly = (mw: MiddlewareHandler<AppEnv>): MiddlewareHandler<AppEnv> => (c, next) => (c.get('session') ? next() : mw(c, next))
/** the file is checked BEFORE any daily allowance counts it: a wrong file costs nothing */
const pictures = new WeakMap<Request, { bytes: Uint8Array; name: string; mime: 'image/png' | 'image/jpeg' | 'image/webp' }>()
const pictureFile: MiddlewareHandler<AppEnv> = async (c, next) => {
  const file = (await c.req.parseBody())['file']
  if (!(file instanceof File)) return fail(c, 400, 'NO_FILE', 'Attach a picture as "file"')
  const bytes = new Uint8Array(await file.arrayBuffer())
  try { pictures.set(c.req.raw, { bytes, name: file.name, mime: inspectImage(bytes).mime }) } catch (e) { return fail(c, 422, 'PARSE_FAILED', e instanceof ImageError ? e.message : 'Could not read that picture') }
  await next()
}
const UNREADABLE_PICTURE = "I couldn't find any words or content in that picture. Try a sharper, well-lit photo taken straight on, or type the text instead."

freeMake.post(
  '/picture',
  uploadGate, freeToolBurst,
  bodyLimit({ maxSize: IMAGE_MAX_BYTES + 64 * 1024, onError: (c) => fail(c, 413, 'TOO_LARGE', 'That picture is larger than 8 MB. Save a smaller copy and try again.') }),
  pictureFile,
  visitorsOnly(pictureVisitorDay), visitorsOnly(freeToolGuard),
  async (c) => {
    if (!aiConfigured) return fail(c, 503, 'AI_UNAVAILABLE', 'Reading pictures is not available right now. Type the text instead.')
    const pic = pictures.get(c.req.raw)!
    const userId = c.get('session')?.user.id
    const price = userId ? await creditPrice('read_image', 'starter') : 0
    const ref = `free-pic-${nanoid(16)}`
    if (userId) { await getEntitlements(userId); await reserveCredits(userId, price, 'read_image', ref, { strict: true }) } // (the plan's credits for this period are granted first) 402 before any model call
    try {
      const out = await gateway.run({ route: 'fast', requestType: userId ? 'image_read' : 'free_picture', ...imageReadPrompt(pic.name || 'picture'), images: [{ mimeType: pic.mime, data: pic.bytes }], schema: imageReadOutput, maxOutputTokens: userId ? 8000 : 4000, ctx: userId ? { userId } : {} })
      if (!out.legible || out.text.trim().length < 3) { if (userId) await refundCredits(userId, 'read_image', ref); return fail(c, 422, 'NOTHING_READABLE', `${UNREADABLE_PICTURE}${userId ? ' You were not charged.' : ''}`) }
      return c.json({ success: true, data: { title: out.title || pic.name.replace(/\.[a-z0-9]+$/i, '') || 'Picture', kind: out.kind, text: out.text, credits: price } })
    } catch (e) {
      if (userId) await refundCredits(userId, 'read_image', ref)
      if (e instanceof AIUnavailableError) return fail(c, 503, 'AI_UNAVAILABLE', 'The AI service is busy right now. Please try again in a moment.')
      console.error('[free-picture] read failed:', (e as Error).name) // (never the picture's text)
      return fail(c, 422, 'PARSE_FAILED', `I could not read that picture. Please try again.${userId ? ' You were not charged.' : ''}`)
    }
  },
)

/**
 * URL / Wikipedia to PPT: a public web page is read with the SSRF-safe page reader the editor uses for link sources (safeFetch: public hosts only, every redirect
 * re-checked, size and time caps); a Wikipedia link is read through Wikipedia's own API instead (clean text with its section headings, no references). The page's
 * own headings become the outline, by code. The read page is kept for an hour for "Make slides". No AI.
 */
const urlHourly = rateLimit({ windowMs: 3_600_000, max: env.FREE_URL_IP_HOUR, key: (c) => `url:${clientIp(c)}`, message: 'You have read a lot of pages this hour. Please try again later, or sign up free to keep going.' })
/** what a page that cannot be read gets told: our own reader's sentences, else a plain line (never a parser's internals) */
const pageError = (e: unknown) => {
  const m = (e as Error).message ?? ''
  return e instanceof SourceError || e instanceof BlockedUrlError || /^(Could not|The page|That URL|Page is|That website|That page|Too many redirects)/.test(m) ? m : 'Could not read that page. It may need a login or JavaScript to show its text. Copy the text and use ChatGPT to PPT or Text to PPT instead.'
}

freeMake.post(
  '/url',
  freeToolBurst,
  zValidator('json', z.object({ url: z.string().trim().min(4, 'Paste a link first').max(2000) })),
  urlHourly, dailyAttachLimit,
  async (c) => {
    const raw = c.req.valid('json').url
    const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
    if (isYouTubeLink(withScheme)) return fail(c, 400, 'YOUTUBE_LINK', 'That is a YouTube link. Use our free YouTube to PPT tool for videos.')
    const wiki = parseWikipediaLink(withScheme)
    let ex: Extracted, made: MadeOutline, url = withScheme
    let sections: { heading: string; level: number; text: string }[] = []
    try {
      if (wiki) {
        const a = await readWikipediaLink(wiki)
        if (!a) return fail(c, 422, 'FETCH_FAILED', 'That Wikipedia article was not found, or it is too short. Check the link.')
        url = a.url; sections = a.sections
        ex = { title: a.title, parts: [...(a.intro ? [{ locator: null, text: a.intro }] : []), ...a.sections.filter((s) => s.text).map((s) => ({ locator: s.heading.slice(0, 80), text: s.text }))] }
        made = outlineFromPageSections(a.sections, a.title, a.intro)
      } else {
        ex = await Promise.race([pageReader.read(withScheme), new Promise<never>((_, rej) => setTimeout(() => rej(new Error('The page took too long to load. Try again, or paste its text into Text to PPT.')), 20_000).unref())])
        sections = ex.sections ?? []
        const headed = sections.filter((s) => s.heading)
        made = headed.length >= 2 ? outlineFromPageSections(headed, ex.title, sections.find((s) => !s.heading)?.text ?? '') : outlineFromMarkdown(ex.parts.map((p) => p.text).join('\n\n'), ex.title)
      }
    } catch (e) {
      if (e instanceof BlockedUrlError) return fail(c, 400, 'URL_NOT_ALLOWED', e.message)
      return fail(c, 422, 'FETCH_FAILED', pageError(e))
    }
    if (!made.slides.length) return fail(c, 422, 'FETCH_FAILED', 'That page has too little text to make slides from.')
    const { sections: _s, ...keep } = ex
    const stored = await storeAttachment(ex.kind ?? 'url', keep, url)
    const site = (() => { try { return new URL(url).hostname.replace(/^www\./, '') } catch { return '' } })()
    return c.json({ success: true, data: {
      ...made, url, site, wikipedia: !!wiki, words: ex.parts.reduce((n, p) => n + wordCount(p.text), 0), tables: ex.tables?.length ?? 0,
      sections: sections.filter((s) => s.heading).slice(0, 20).map((s) => ({ heading: s.heading, summary: shorten(firstSentence(s.text.replace(/^- /gm, '')), 160) })),
      attachmentId: stored.id,
    } })
  },
)
