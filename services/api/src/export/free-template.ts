import { createHash } from 'node:crypto'
import { unzipSync, zipSync, type Zippable } from 'fflate'
import sharp from 'sharp'
import { DESIGNS, designById, templateSlides, type TemplateDesign } from '@prompttoppt/theme'
import { presentationSchema, type Presentation, type SlideElement } from '@prompttoppt/validation'
import { env } from '../env.ts'
import { logEvent } from '../lib/log.ts'
import { getStorage } from '../storage/index.ts'
import { buildPptx, fetchImageLoader, type ImageLoader } from './pptx.ts'

/**
 * FREE DOWNLOAD templates (owner decision 2026-12-17): the designs flagged `freeDownload` download as a .pptx with no account, for "free ppt templates download".
 * The file is the design's own sample deck (the one its template page shows) plus ONE extra credit slide at the end, in the template's own look, that the person can delete.
 * Pictures are the website's 1280 px copies of the template photos, so a file is a couple of MB. A file is built once per version of its deck and kept in storage.
 */

/** bump when the exporter changes in a way that should rebuild every cached free download (the deck's own changes already give a new key) */
const BUILD_VERSION = 1
export const PPTX_MIME = 'application/vnd.openxmlformats-officedocument.presentationml.presentation'

/** the templates anyone may download, in catalogue order (a flagged row whose id another design already has is left out: its id would download the other design) */
export const freeDownloadDesigns = (): TemplateDesign[] => DESIGNS.filter((d) => d.freeDownload && designById(d.id) === d)
export const freeDownloadDesign = (id: string): TemplateDesign | undefined => { const d = designById(id); return d?.freeDownload ? d : undefined }

const googleFontUrl = (family: string) => `https://fonts.google.com/specimen/${family.trim().replace(/\s+/g, '+')}`
/** "Seedling free template - SlidesDone.pptx" (ASCII: design names are ours) */
export const downloadName = (d: TemplateDesign) => `${d.name.replace(/[^A-Za-z0-9 &'-]+/g, ' ').replace(/\s+/g, ' ').trim()} free template - SlidesDone.pptx`

/** The credit slide: small and quiet, in the template's colours and fonts, on its own at the end so it can be deleted without touching the template's slides. */
function creditSlide(d: TemplateDesign) {
  const { heading, body } = d.theme.fonts
  const site = env.WEB_URL.replace(/\/+$/, '')
  const box = (id: string, y: number, h: number) => ({ id, x: 160, y, width: 1600, height: h, rotation: 0, locked: false, zIndex: 1, opacity: 1 })
  const run = (text: string, extra: Record<string, unknown> = {}) => ({ text, ...extra })
  const fontRuns = heading === body
    ? [run('Font: '), run(heading, { link: googleFontUrl(heading), underline: true }), run(', free on Google Fonts.')]
    : [run('Fonts: '), run(heading, { link: googleFontUrl(heading), underline: true }), run(' (headings) and '), run(body, { link: googleFontUrl(body), underline: true }), run(' (text), both free on Google Fonts.')]
  const elements: SlideElement[] = [
    { type: 'shape', shape: 'rect', fill: 'accent', radius: 5, ...box('credit-bar', 372, 10), width: 96 },
    { type: 'text', role: 'heading', ...box('credit-title', 410, 96), fontSize: 64, align: 'left', valign: 'top', color: 'textPrimary', bullet: '•', paragraphs: [{ runs: [run('Made with SlidesDone')] }] },
    { type: 'text', role: 'body', ...box('credit-edit', 530, 60), fontSize: 34, align: 'left', valign: 'top', color: 'textPrimary', bullet: '•', paragraphs: [{ runs: [run('Edit this deck free with AI at '), run('slidesdone.app', { link: `${site}/templates/${d.id}`, bold: true, underline: true })] }] },
    { type: 'text', role: 'body', ...box('credit-fonts', 620, 50), fontSize: 26, align: 'left', valign: 'top', color: 'textSecondary', bullet: '•', paragraphs: [{ runs: fontRuns }] },
    { type: 'text', role: 'caption', ...box('credit-note', 900, 44), fontSize: 22, align: 'left', valign: 'top', color: 'textSecondary', bullet: '•', paragraphs: [{ runs: [run('This slide is a credit, not part of the template: delete it whenever you like.')] }] },
  ] as SlideElement[]
  return {
    id: 'credit', layoutId: 'blank' as const, manual: true, locked: false, validation: { status: 'passed' as const, issues: [] },
    background: { type: 'color' as const, value: d.theme.colors.background }, elements,
    speakerNotes: 'This credit slide was added by SlidesDone. The slides before it are the template; you can delete this one.', sources: [],
  }
}

/** The deck a free download holds (the sample deck + the credit slide), or null when the design is not a free download. Pure and deterministic, so its hash names its version. */
export function freeTemplateDeck(designId: string): { doc: Presentation; templateSlides: number } | null {
  const d = freeDownloadDesign(designId)
  if (!d) return null
  let n = 0
  const built = templateSlides(d.id, '16:9', () => `e${(n++).toString(36)}`, `${env.WEB_URL.replace(/\/+$/, '')}/template-assets/w1280`)
  if (!built) return null
  const slides = built.slides.map((s, i) => ({ id: `s${i + 1}`, locked: false, validation: { status: 'passed' as const, issues: [] }, ...s }))
  const doc = presentationSchema.parse({ schemaVersion: 1, id: `free-${d.id}`.slice(0, 64), title: `${d.name} template`, aspectRatio: '16:9', language: 'en', theme: built.theme, sources: [], slides: [...slides, creditSlide(d)] })
  return { doc, templateSlides: slides.length }
}

/** the storage key of a deck's built file: the design id plus a hash of the deck (and BUILD_VERSION), so a changed template gets a new file and an unchanged one is reused */
export function cacheKey(designId: string, doc: Presentation): string {
  const hash = createHash('sha256').update(`v${BUILD_VERSION}\n${JSON.stringify(doc)}`).digest('hex').slice(0, 16)
  return `ftpl_${designId.replace(/[^a-z0-9-]/g, '').slice(0, 40)}_${hash}.pptx`
}

/**
 * Pictures from OUR template photos only (the website's /template-assets, same origin as WEB_URL): the deck is ours, but the loader still refuses anything else, so no URL can
 * make the server fetch elsewhere. A 1280 px copy that is missing falls back to the original. `complete()` says whether every picture was found: a file with a missing
 * picture (the website briefly down) is served but never cached.
 */
export function templatePictureLoader(base: ImageLoader = fetchImageLoader({ maxImages: 80 })): { load: ImageLoader; complete: () => boolean } {
  const origin = new URL(env.WEB_URL).origin
  let missing = 0
  const load: ImageLoader = async (url) => {
    let u: URL
    try { u = new URL(url) } catch { missing++; return null }
    if (u.origin !== origin || !u.pathname.startsWith('/template-assets/') || u.search || u.pathname.includes('..')) { missing++; return null }
    const img = (await base(u.toString())) ?? (u.pathname.startsWith('/template-assets/w1280/') ? await base(`${origin}${u.pathname.replace('/template-assets/w1280/', '/template-assets/')}`) : null)
    if (!img) missing++
    return img
  }
  return { load, complete: () => missing === 0 }
}

/**
 * The exporter draws a picture with a shape, mask, filter or shadow into a PNG at its full size on the slide (export/picture-bake.ts), so one picture can be 2-5 MB and a
 * template 10-16 MB. Our photos are 1280 px copies, so those PNGs are upscaled: brought back to at most MEDIA_MAX px (still sharp on a full-screen slide, transparency kept)
 * and saved with a palette they are about a tenth of the size. Only big pictures are touched; the slides' geometry is in the XML, so PowerPoint shows them in exactly the same place and size.
 */
const MEDIA_MAX = 1320
const BIG = 300 * 1024
export async function shrinkMedia(file: Buffer): Promise<Buffer> {
  const files = unzipSync(new Uint8Array(file))
  const out: Zippable = {}
  let changed = false
  for (const [name, bytes] of Object.entries(files)) {
    const media = name.startsWith('ppt/media/')
    if (media && bytes.length > BIG && /\.(png|jpe?g)$/i.test(name)) {
      try {
        const img = sharp(bytes, { limitInputPixels: 8192 * 8192 }).resize({ width: MEDIA_MAX, height: MEDIA_MAX, fit: 'inside', withoutEnlargement: true })
        // a PNG keeps its transparency (a shaped or shadowed picture) with a high-quality 256-colour palette: about a third of the size, no visible change on a slide
        const small = /\.png$/i.test(name) ? await img.png({ palette: true, quality: 90, effort: 8, compressionLevel: 9 }).toBuffer() : await img.jpeg({ quality: 82, mozjpeg: true }).toBuffer()
        if (small.length < bytes.length) { out[name] = [new Uint8Array(small), { level: 0 }]; changed = true; continue }
      } catch { /* kept as it is */ }
    }
    out[name] = media ? [bytes, { level: 0 }] : bytes
  }
  return changed ? Buffer.from(zipSync(out)) : file
}

const decks = new Map<string, { doc: Presentation; templateSlides: number; key: string }>()
const building = new Map<string, Promise<Buffer>>()

/** tests: forget the composed decks (a test that changes WEB_URL or the designs) */
export const resetFreeTemplateMemo = () => { decks.clear(); building.clear() }

/**
 * The .pptx of a free download: from storage when this version was built before, else built now (once, however many people ask at the same moment) and stored.
 * null = not a free download. Storage trouble never fails a download: the file is built and served anyway.
 */
export async function freeTemplateFile(designId: string, loader?: () => { load: ImageLoader; complete: () => boolean }): Promise<{ file: Buffer; design: TemplateDesign; cached: boolean } | null> {
  const design = freeDownloadDesign(designId)
  if (!design) return null
  let entry = decks.get(design.id)
  if (!entry) {
    const composed = freeTemplateDeck(design.id)
    if (!composed) return null
    entry = { ...composed, key: cacheKey(design.id, composed.doc) }
    decks.set(design.id, entry)
  }
  const { doc, templateSlides: counted, key } = entry
  const storage = await getStorage()
  try {
    const hit = await storage.get(key)
    if (hit) return { file: Buffer.from(hit), design, cached: true }
  } catch (e) { logEvent('warn', 'free_template_cache_read_failed', { designId: design.id, error: String((e as Error).message).slice(0, 200) }) }

  let job = building.get(key)
  if (!job) {
    job = (async () => {
      const t0 = Date.now()
      const pics = (loader ?? templatePictureLoader)()
      const file = await shrinkMedia(await buildPptx(doc, pics.load, { footerCounts: counted }))
      if (pics.complete()) {
        try { await storage.put(key, new Uint8Array(file), PPTX_MIME) } catch (e) { logEvent('warn', 'free_template_cache_write_failed', { designId: design.id, error: String((e as Error).message).slice(0, 200) }) }
      } else logEvent('warn', 'free_template_pictures_missing', { designId: design.id, note: 'served without caching' })
      logEvent('info', 'free_template_built', { designId: design.id, key, bytes: file.length, ms: Date.now() - t0 })
      return file
    })().finally(() => building.delete(key))
    building.set(key, job)
  }
  return { file: await job, design, cached: false }
}
