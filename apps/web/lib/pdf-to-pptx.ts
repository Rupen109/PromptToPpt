import { xmlSafe } from '@prompttoppt/validation'
import { MAX_BYTES, MAX_PAGES, PPT_MAX_BYTES, PPT_MAX_PAGES, PdfConvertError, type PdfLimits } from './pdf-limits'
import type { Run } from './pdf-editor/render'
import type { Family } from './pdf-editor/model'

/**
 * PDF → PowerPoint, entirely in the visitor's browser (pdf.js to read, pptxgenjs to write). Nothing is uploaded and nothing costs us anything per run.
 * Every page becomes a slide whose parts are separate PowerPoint objects, like the original design:
 *  - words: paragraphs, one text box each (a title keeps its line breaks), at the same place, size and colour. A page with no real text (a scan, a deck exported
 *    as pictures) is read with OCR automatically, and its words become the same kind of text boxes: nobody converts a PDF to get a flat picture back;
 *  - photos: each picture of the page is its own picture object (select it, move it, "Change picture");
 *  - charts and diagrams: the drawn shapes that belong together are one picture object each (cut from the page, labels stay words on top);
 *  - the background: the page's colours and shapes, without the words, photos and charts (the places they covered are filled from the colours around them),
 *    so moving a photo or a chart never moves the background and nothing is left behind.
 * The finding of text, pictures, OCR, colours and covers is the PDF editor's own (lib/pdf-editor), so both tools read a page the same way. The libraries are heavy,
 * so they are loaded only when a file is converted.
 */
export { MAX_BYTES, MAX_PAGES, PPT_MAX_BYTES, PPT_MAX_PAGES, PdfConvertError, type PdfLimits }
const TOOL_LIMITS: PdfLimits = { maxPages: MAX_PAGES, maxBytes: MAX_BYTES }

export interface Progress { page: number; pages: number; /** reading the page's words from its picture */ reading?: boolean }
export interface ConvertOptions { /** language of scanned pages (lib/pdf-editor/ocr-info.ts) */ ocrLanguage: string }
export interface ConvertResult {
  blob: Blob
  pages: number
  /** photos and charts put on the slides as pictures of their own */
  objects: number
  /** pages read with OCR */
  read: number
  /** pages where OCR ran out of time and read only part of the page */
  partial: number
}

export async function openPdf(file: File, limits: PdfLimits = TOOL_LIMITS) {
  if (file.size > limits.maxBytes) throw new PdfConvertError(`That PDF is larger than ${limits.maxBytes / 1024 / 1024} MB. Try a smaller file.`)
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
  const data = new Uint8Array(await file.arrayBuffer())
  if (new TextDecoder('latin1').decode(data.subarray(0, 5)) !== '%PDF-') throw new PdfConvertError('That file is not a PDF.')
  try {
    const pdf = await pdfjs.getDocument({ data, fontExtraProperties: true }).promise
    if (pdf.numPages > limits.maxPages) { void pdf.loadingTask.destroy(); throw new PdfConvertError(`That PDF has ${pdf.numPages} pages. This free tool converts up to ${limits.maxPages}.`) }
    return pdf
  } catch (e) {
    if (e instanceof PdfConvertError) throw e
    const name = (e as { name?: string }).name
    throw new PdfConvertError(name === 'PasswordException' ? 'That PDF is password-protected. Remove the password and try again.' : 'Could not read that PDF. It may be damaged.')
  }
}
type Pdf = Awaited<ReturnType<typeof openPdf>>

/** fonts every PowerPoint, Keynote and Google Slides has, closest to the look the page's text was found to have */
const FACE: Record<Family, string> = { sans: 'Arial', inter: 'Arial', jakarta: 'Arial', roboto: 'Arial', opensans: 'Arial', serif: 'Times New Roman', lora: 'Georgia', mono: 'Courier New', jbmono: 'Courier New' }
/** how long OCR may spend on one page of a conversion (the editor, one page at a time, allows more) */
const OCR_PAGE_MS = 25_000
/** how sure an OCR reading must be to become text (the editor, where a person checks each line, takes less) */
const OCR_MIN_CONF = 75
/** the slide picture's width in pixels: sharp on a 1080p screen, small enough for 300 pages */
const BG_WIDTH = 1800
/** a size PowerPoint accepts: 1 to 4,000 pt (a PDF can hold text smaller than 1 pt, and one such run makes PowerPoint refuse the whole file) */
const ptSize = (pt: number) => Math.min(4000, Math.max(1, Math.round(pt * 10) / 10))
const hex6 = (c: string) => c.replace('#', '').slice(0, 6).toUpperCase()

/**
 * The page drawn as the slide's background, without its text: pdf.js draws text with the canvas's fillText / strokeText, which do nothing here, so photos,
 * shapes and colours stay and the words (which become text boxes) do not appear twice. Each skipped glyph's position and colour is kept, to colour the boxes.
 */
async function drawWithoutText(pdf: Pdf, n: number, k: number) {
  const page = await pdf.getPage(n)
  const viewport = page.getViewport({ scale: k })
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height)
  const glyphs: { x: number; y: number; colour: string }[] = []
  const keep = (x: number, y: number) => {
    const p = ctx.getTransform().transformPoint({ x, y })
    if (typeof ctx.fillStyle === 'string') glyphs.push({ x: p.x, y: p.y, colour: ctx.fillStyle })
  }
  ctx.fillText = (_t: string, x: number, y: number) => keep(x, y)
  ctx.strokeText = (_t: string, x: number, y: number) => keep(x, y)
  await page.render({ canvas, canvasContext: ctx, viewport }).promise
  page.cleanup()
  return { canvas, glyphs }
}

/** the page drawn as it is (for OCR pages and pages kept as pictures) */
async function drawPage(pdf: Pdf, n: number, k: number): Promise<HTMLCanvasElement> {
  const page = await pdf.getPage(n)
  const viewport = page.getViewport({ scale: k })
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height)
  await page.render({ canvas, canvasContext: ctx, viewport }).promise
  page.cleanup()
  return canvas
}

/** the colour most glyphs inside a box were drawn in (boxes in points, glyphs in pixels at k pixels per point) */
function colourIn(glyphs: { x: number; y: number; colour: string }[], box: Run['box'], k: number): string | null {
  const count = new Map<string, number>()
  const x0 = box.x * k, x1 = (box.x + box.w) * k, y0 = box.y * k, y1 = (box.y + box.h) * k
  for (const g of glyphs) if (g.x >= x0 - 2 && g.x <= x1 + 2 && g.y >= y0 - 2 && g.y <= y1 + 2) count.set(g.colour, (count.get(g.colour) ?? 0) + 1)
  return [...count.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
}

/** the colour of the pixels inside a box that the cover changed most (the letters), as #rrggbb; null when nothing changed */
function inkOf(before: ImageData, after: ImageData, box: { x: number; y: number; w: number; h: number }, k: number): string | null {
  const W = before.width, x0 = Math.max(0, Math.floor(box.x * k)), y0 = Math.max(0, Math.floor(box.y * k))
  const x1 = Math.min(W, Math.ceil((box.x + box.w) * k)), y1 = Math.min(before.height, Math.ceil((box.y + box.h) * k))
  const px: { d: number; r: number; g: number; b: number }[] = []
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const o = (y * W + x) * 4, a = before.data, c = after.data
    const d = Math.abs(a[o]! - c[o]!) + Math.abs(a[o + 1]! - c[o + 1]!) + Math.abs(a[o + 2]! - c[o + 2]!)
    if (d > 90) px.push({ d, r: a[o]!, g: a[o + 1]!, b: a[o + 2]! })
  }
  if (px.length < 4) return null
  // the clearest letter pixels (anti-aliased edges are a blend with the background)
  px.sort((p, q) => q.d - p.d)
  const top = px.slice(0, Math.max(4, Math.round(px.length * 0.3)))
  const avg = (f: (p: (typeof top)[number]) => number) => Math.round(top.reduce((s, p) => s + f(p), 0) / top.length)
  return `#${[avg((p) => p.r), avg((p) => p.g), avg((p) => p.b)].map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

/**
 * Where PowerPoint must put a box so it lands where the text is: the reading turns the unturned box about its TOP-LEFT corner (where the text starts),
 * PowerPoint turns a box about its CENTRE. Same centre after the turn → same place.
 */
export function placeTurned(x: number, y: number, w: number, h: number, rot: number): { x: number; y: number } {
  if (!rot) return { x, y }
  const t = (rot * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t)
  const cx = x + (w / 2) * c - (h / 2) * s, cy = y + (w / 2) * s + (h / 2) * c
  return { x: cx - w / 2, y: cy - h / 2 }
}

type Editor = typeof import('./pdf-editor/render')
type Rect = { x: number; y: number; w: number; h: number }

/** hides one box on the drawing: a smooth patch built from the colours around it (works on gradients), or a flat fill from the ring of colour around it */
async function paintCover(ed: Editor, canvas: HTMLCanvasElement, k: number, box: Rect) {
  const g = canvas.getContext('2d', { willReadFrequently: true })!
  const patch = ed.coverPatch(canvas, k, box)
  if (patch) {
    const img = await createImageBitmap(new Blob([patch.bytes as BlobPart], { type: 'image/png' }))
    g.drawImage(img, box.x * k, box.y * k, box.w * k, box.h * k); img.close(); URL.revokeObjectURL(patch.url)
  } else { g.fillStyle = ed.ringColour(canvas, k, box); g.fillRect(box.x * k, box.y * k, box.w * k, box.h * k) }
}

/**
 * Hides lines on the background (a cover built from the colours around each line: flat, or a smooth patch on a gradient) and returns each line's colour:
 * what the pixels the cover changed were before, i.e. the letters themselves, exact on dark cards and photos alike. Turned lines are covered by their real footprint.
 */
async function coverRuns(ed: Editor, canvas: HTMLCanvasElement, runs: Run[], k: number): Promise<Map<Run, string>> {
  const { turnedBounds } = await import('./pdf-editor/geometry')
  const g = canvas.getContext('2d', { willReadFrequently: true })!
  const before = g.getImageData(0, 0, canvas.width, canvas.height)
  const foot = (run: Run) => { const b = turnedBounds(run.box, run.box.rot), pad = 1.5; return { x: b.x - pad, y: b.y - pad, w: b.w + 2 * pad, h: b.h + 2 * pad } }
  for (const run of runs) await paintCover(ed, canvas, k, foot(run))
  const after = g.getImageData(0, 0, canvas.width, canvas.height)
  return new Map(runs.map((run) => [run, inkOf(before, after, foot(run), k) ?? '#000000']))
}

// ---------- photos and charts as pictures of their own ----------
/** the most objects of one page that become pictures: a page of hundreds of tiles (a map) stays one background */
const MAX_OBJECTS = 40
const rgbOf = (hex: string): [number, number, number] => { const h = hex.replace('#', ''); return [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0] }
const away = (d: Uint8ClampedArray, o: number, c: [number, number, number]) => Math.abs(d[o]! - c[0]) + Math.abs(d[o + 1]! - c[1]) + Math.abs(d[o + 2]! - c[2])
const area = (b: Rect) => b.w * b.h
const overlap = (a: Rect, b: Rect) => { const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); return w > 0 && h > 0 ? w * h : 0 }

interface PageObject { box: Rect; data: string }

/**
 * The part of the (text-free) drawing inside `box`, as a picture.
 *  - a photo: rounded corners become transparent (the corners show the colour around the photo; they are flooded in from each corner),
 *  - a chart: where the page behind it is one flat colour, that colour becomes transparent, so the chart can be moved onto anything.
 */
function cutOut(canvas: HTMLCanvasElement, k: number, box: Rect, ring: string, kind: 'photo' | 'graphic'): PageObject | null {
  const x = Math.max(0, Math.round(box.x * k)), y = Math.max(0, Math.round(box.y * k))
  const w = Math.min(canvas.width - x, Math.round(box.w * k)), h = Math.min(canvas.height - y, Math.round(box.h * k))
  if (w < 8 || h < 8) return null
  const out = document.createElement('canvas'); out.width = w; out.height = h
  try {
    const g = out.getContext('2d', { willReadFrequently: true })!
    g.drawImage(canvas, x, y, w, h, 0, 0, w, h)
    const img = g.getImageData(0, 0, w, h), d = img.data, c = rgbOf(ring)
    let see = false
    if (kind === 'photo') {
      const reach = Math.floor(Math.min(w, h) / 2), seen = new Uint8Array(w * h)
      for (const [sx, sy] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]] as [number, number][]) {
        if (away(d, (sy * w + sx) * 4, c) > 36) continue
        const q: number[] = [sx, sy]
        while (q.length) {
          const py = q.pop()!, px = q.pop()!
          if (px < 0 || py < 0 || px >= w || py >= h || seen[py * w + px]) continue
          // only the corner's own square: a photo that really contains the page colour is never eaten from inside
          if (Math.abs(px - sx) > reach || Math.abs(py - sy) > reach) continue
          const o = (py * w + px) * 4
          if (away(d, o, c) > 36) continue
          seen[py * w + px] = 1; d[o + 3] = 0; see = true
          q.push(px + 1, py, px - 1, py, px, py + 1, px, py - 1)
        }
      }
    } else {
      // only when the page behind the chart is flat (the whole rim of the box is that colour)
      let rim = 0, flat = 0
      for (let i = 0; i < w; i++) for (const j of [0, h - 1]) { rim++; if (away(d, (j * w + i) * 4, c) <= 24) flat++ }
      for (let j = 0; j < h; j++) for (const i of [0, w - 1]) { rim++; if (away(d, (j * w + i) * 4, c) <= 24) flat++ }
      if (flat / rim >= 0.9) {
        for (let o = 0; o < d.length; o += 4) { const a = away(d, o, c); if (a <= 14) { d[o + 3] = 0; see = true } else if (a < 40) { d[o + 3] = Math.round(((a - 14) / 26) * 255); see = true } }
      }
    }
    if (see) g.putImageData(img, 0, 0)
    return { box: { x: x / k, y: y / k, w: w / k, h: h / k }, data: see || kind === 'graphic' ? out.toDataURL('image/png') : out.toDataURL('image/jpeg', 0.92) }
  } finally { out.width = 0 }
}

/**
 * Takes the page's photos and charts out of the text-free drawing as pictures of their own, and fills the places they covered on the drawing (so the background
 * is only the page's colours and shapes). Anything that cannot be read as an object stays in the background: this never makes a conversion fail.
 */
async function takeObjects(ed: Editor, pdf: Pdf, src: number, geom: ReturnType<Editor['geomOf']>, canvas: HTMLCanvasElement, k: number, pw: number, ph: number): Promise<PageObject[]> {
  try {
    const [{ coverBox }, { findGraphics, shownPictures }] = await Promise.all([import('./pdf-editor/pictures'), import('./pdf-graphics')])
    const pics = await shownPictures(pdf, src, geom, pw, ph)
    const charts = (await findGraphics(pdf, src, geom, pw, ph)).filter((c) => !pics.some((p) => overlap(c, p) > 0.5 * area(c)))
    // a small picture inside a chart (an icon on a bar) is part of that chart
    const photos = pics.filter((p) => !charts.some((c) => overlap(c, p) > 0.7 * area(p)))
    const found = [...charts.map((box) => ({ box, kind: 'graphic' as const })), ...photos.map((box) => ({ box, kind: 'photo' as const }))]
    if (!found.length || found.length > MAX_OBJECTS) return []
    const cut: { obj: PageObject; pad: number }[] = []
    for (const f of found) {
      const ring = ed.ringColour(canvas, k, f.box)
      const obj = cutOut(canvas, k, f.box, ring, f.kind)
      if (obj) cut.push({ obj, pad: f.kind === 'photo' ? 1.5 : 2 })
    }
    // every cut is made before any cover is painted, so objects that touch are cut from the untouched drawing
    for (const c of cut) await paintCover(ed, canvas, k, coverBox(c.obj.box, pw, ph, c.pad))
    return cut.map((c) => c.obj)
  } catch (e) { console.warn('[pdf-to-ppt] photos and charts of one page stay in its background:', e); return [] }
}

const jpeg = (canvas: HTMLCanvasElement) => canvas.toDataURL('image/jpeg', 0.85)

/**
 * pdf.js keeps every page it has read (its fonts, decoded pictures, parsed drawing) until the document is closed: over 600 MB for 300 pages.
 * Between pages nothing is being drawn, so its caches can be emptied (its own `cleanup()`), every few pages so fonts shared by nearby pages are reused.
 */
async function releaseEvery(pdf: Pdf, n: number) {
  if (n % 10 === 0) await pdf.cleanup()
}

/** right-to-left script (Arabic, Hebrew...): kept as lines, never merged into a paragraph (same test as pdf-editor/text.ts, which is not loaded here: it brings the PDF writer along) */
const hasRtl = (t: string): boolean => /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/.test(t)

/** type this big or bigger is a heading: it keeps its line breaks, so "BUSINESS / CASE" stays two lines in a font that is narrower than the PDF's */
const HEADING_PT = 26

type PptSlide = { addText: (t: unknown, o: unknown) => unknown }
const FONT = (l: Run) => ({ bold: l.bold, italic: l.italic, fontSize: ptSize(l.box.size), fontFace: FACE[l.fam] ?? 'Arial' })

/** one line (or piece of a line) as its own text box at its exact place: turned lines and right-to-left lines */
function addLine(slide: PptSlide, l: Run, colour: string) {
  const rtl = hasRtl(l.str)
  const w = l.box.w * 1.08 + 6, h = Math.max(l.box.h, l.box.size * 1.3)
  const { x, y } = placeTurned(l.box.x, l.box.y, w, h, l.box.rot ?? 0)
  slide.addText([{ text: xmlSafe(l.str), options: { ...FONT(l), color: hex6(colour) } }], {
    x: x / 72, y: y / 72, w: w / 72, h: h / 72,
    margin: 0, valign: 'top', wrap: false, fit: 'none', align: rtl ? 'right' : 'left', ...(rtl ? { rtlMode: true } : {}), ...(l.box.rot ? { rotate: l.box.rot } : {}),
  })
}

/** how the lines of a paragraph sit: all starting at one edge (left), or sharing a middle with different edges (centred: a caption, a table cell) */
function alignOf(lines: Run[]): 'left' | 'center' {
  if (lines.length < 2) return 'left'
  const size = Math.max(...lines.map((l) => l.box.size))
  const lefts = lines.map((l) => l.box.x), mids = lines.map((l) => l.box.x + l.box.w / 2)
  const spread = (v: number[]) => Math.max(...v) - Math.min(...v)
  return spread(lefts) > size * 0.6 && spread(mids) <= size * 0.6 ? 'center' : 'left'
}

/** a paragraph as ONE text box: click it and the whole paragraph is selected; body text wraps as you type, a heading keeps its lines */
function addWords(slide: PptSlide, block: Run, colourOf: Map<Run, string>) {
  const lines = block.parts ?? [block]
  const colour = (l: Run) => hex6(colourOf.get(l) ?? '#000000')
  if (lines.length === 1 || lines.some((l) => l.box.rot || hasRtl(l.str))) { for (const l of lines) addLine(slide, l, colourOf.get(l) ?? '#000000'); return }
  const heading = block.box.size >= HEADING_PT
  const align = alignOf(lines)
  const runs = lines.map((l, i) => ({ text: xmlSafe(l.str) + (!heading && i < lines.length - 1 ? ' ' : ''), options: { ...FONT(l), color: colour(l), ...(heading && i < lines.length - 1 ? { breakLine: true } : {}) } }))
  const slack = heading ? 1.04 : 1.06
  const w = block.box.w * slack + 4, h = Math.max(block.box.h, block.box.size * 1.3)
  const x = align === 'center' ? block.box.x - (w - block.box.w) / 2 : block.box.x
  slide.addText(runs, {
    x: x / 72, y: block.box.y / 72, w: w / 72, h: h / 72,
    margin: 0, valign: 'top', wrap: !heading, fit: 'none', align, ...(block.pitch ? { lineSpacing: ptSize(block.pitch) } : {}),
  })
}

export async function convertPdf(file: File, o: ConvertOptions, onProgress?: (p: Progress) => void): Promise<ConvertResult> {
  const pdf = await openPdf(file, { maxPages: PPT_MAX_PAGES, maxBytes: PPT_MAX_BYTES })
  const [{ default: PptxGenJS }, ed, { groupRuns, joinSameLine }] = await Promise.all([import('pptxgenjs'), import('./pdf-editor/render'), import('./pdf-editor/blocks')])
  // pages with no real text (a scan, a deck saved as pictures) are read with OCR as they come: loaded the first time one is met
  let ocr: typeof import('./pdf-editor/ocr') | null = null
  const result = { objects: 0, read: 0, partial: 0 }
  try {
    const first = await pdf.getPage(1)
    const base = first.getViewport({ scale: 1 })
    const W = base.width, H = base.height // points; the slide is the first page's size
    const pres = new PptxGenJS()
    pres.defineLayout({ name: 'PDF', width: W / 72, height: H / 72 })
    pres.layout = 'PDF'
    pres.title = xmlSafe(file.name.replace(/\.pdf$/i, ''))

    for (let n = 1; n <= pdf.numPages; n++) {
      onProgress?.({ page: n, pages: pdf.numPages })
      const page = await pdf.getPage(n)
      const geom = ed.geomOf(page)
      const size1 = page.getViewport({ scale: 1 })
      page.cleanup()
      const k = Math.min(2, BG_WIDTH / size1.width)
      const slide = pres.addSlide()
      const runs = (await ed.extractRuns(pdf, n - 1, geom)).filter((r) => r.str.trim())
      let blocks: Run[] = []
      let colourOf = new Map<Run, string>()
      let objects: PageObject[] = []
      let canvas: HTMLCanvasElement

      if (runs.length) {
        // real text: background without it, text boxes in the colour each line is drawn in
        const drawn = await drawWithoutText(pdf, n, k)
        canvas = drawn.canvas
        const caught = new Map(runs.map((run) => [run, colourIn(drawn.glyphs, run.box, k)]))
        // photos and charts become pictures of their own, cut from the text-free drawing before anything is covered
        objects = await takeObjects(ed, pdf, n - 1, geom, canvas, k, size1.width, size1.height)
        // some PDFs draw their letters as shapes (no fillText to switch off): those lines are still on the background, so they are covered like OCR lines
        const missed = runs.filter((run) => caught.get(run) === null)
        const covered = missed.length ? await coverRuns(ed, canvas, missed, k) : new Map<Run, string>()
        colourOf = new Map(runs.map((run) => [run, caught.get(run) ?? covered.get(run) ?? '#000000']))
        blocks = groupRuns(runs, true)
      } else {
        // a picture of a page: read it (OCR), hide the words on the background, put them back as text
        ocr ??= await import('./pdf-editor/ocr')
        onProgress?.({ page: n, pages: pdf.numPages, reading: true })
        const job = ocr.ocrPage(pdf, n - 1, { w: size1.width, h: size1.height }, o.ocrLanguage, () => {}, OCR_PAGE_MS)
        // a reading the OCR is unsure of stays part of the picture (the words still show, just not editable) instead of becoming garbled text
        const read = joinSameLine((await job.done).filter((r) => r.str.trim() && (r.conf ?? 100) >= OCR_MIN_CONF))
        result.read++
        if (job.notes.partial) result.partial++
        canvas = await drawPage(pdf, n, k)
        colourOf = await coverRuns(ed, canvas, read, k)
        // photos of the page (a gallery, a slide of pictures with a few words): cut out after the words were covered, so no word is baked into a photo
        objects = await takeObjects(ed, pdf, n - 1, geom, canvas, k, size1.width, size1.height)
        blocks = groupRuns(read, false)
      }

      slide.addImage({ data: jpeg(canvas), x: 0, y: 0, w: W / 72, h: H / 72 })
      canvas.width = 0
      // the pieces of the page, bottom to top: background, charts and photos, words
      for (const ob of objects) slide.addImage({ data: ob.data, x: ob.box.x / 72, y: ob.box.y / 72, w: ob.box.w / 72, h: ob.box.h / 72 })
      result.objects += objects.length
      for (const b of blocks) addWords(slide as unknown as PptSlide, b, colourOf)
      await releaseEvery(pdf, n)
    }
    return { blob: (await pres.write({ outputType: 'blob' })) as Blob, pages: pdf.numPages, ...result }
  } finally {
    if (ocr) void ocr.stopOcr()
    void pdf.loadingTask.destroy() // the PDF itself (and pdf.js's copy in its worker) is let go as soon as the file is made
  }
}
