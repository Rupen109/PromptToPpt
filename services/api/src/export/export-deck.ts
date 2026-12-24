import { and, eq } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { presentationSchema, slidesFileSuffix, type Presentation } from '@prompttoppt/validation'
import { db } from '../db/index.ts'
import { exportEvent, presentationVersion, type presentation } from '../db/schema.ts'
import { buildPptx, fetchImageLoader } from './pptx.ts'

/** letters, combining marks (Hindi and Gujarati vowel signs are marks, not letters) and digits are kept */
const fileName = (title: string, ext: string, suffix = '') => `${title.replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'presentation'}${suffix}.${ext}`
/**
 * Download header for any title. HTTP headers carry only Latin-1, so a Hindi or Gujarati title in `filename` crashed the export (500).
 * RFC 6266: `filename` gets an ASCII fallback for old clients, `filename*` the real name, UTF-8 percent-encoded.
 */
export const attachment = (title: string, ext: string, suffix = '') => {
  const name = fileName(title, ext, suffix)
  const ascii = name.replace(/[^\x20-\x7e]+/g, '-').replace(/-+/g, '-').replace(/^-|-(?=\.)/g, '')
  return `attachment; filename="${ascii.startsWith('.') ? `presentation${ascii}` : ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`
}

export type PptxExport = { ok: true; file: Uint8Array<ArrayBuffer>; headers: Record<string, string> } | { ok: false; status: 422 | 500; code: 'EXPORT_FAILED' | 'SLIDES_GONE'; message: string }

/** One customer's version of the deck (src/customers): their words in the gaps, and the name the file gets. */
export interface CustomerVersion { fill: (doc: Presentation) => Presentation; fileName: (filledTitle: string) => string }

/**
 * The saved deck as a PowerPoint file, recorded in the export log (owner "Exports" section) however it ends. The caller has already checked that the deck
 * may be exported by this person (their deck, their plan): the website's export route and the link an app hands out (src/connector) both end here.
 */
export async function exportPptx(p: Pick<typeof presentation.$inferSelect, 'id' | 'title' | 'latestVersion'>, userId: string, slideIds?: readonly string[], customer?: CustomerVersion): Promise<PptxExport> {
  const eventId = nanoid()
  const t0 = Date.now()
  await db.insert(exportEvent).values({ id: eventId, userId, presentationId: p.id, format: 'pptx', mode: 'server' })
  const failed = async (error: string) => { await db.update(exportEvent).set({ status: 'failed', error: error.slice(0, 300), durationMs: Date.now() - t0 }).where(eq(exportEvent.id, eventId)) }

  const [v] = await db.select().from(presentationVersion).where(and(eq(presentationVersion.presentationId, p.id), eq(presentationVersion.version, p.latestVersion)))
  const parsed = presentationSchema.safeParse(v?.document)
  if (!parsed.success) {
    await failed('invalid document')
    return { ok: false, status: 422, code: 'EXPORT_FAILED', message: 'This presentation could not be exported. Open it, fix any highlighted slide and try again.' }
  }
  // a part of the deck: every slide asked for must still be in it (a slide deleted in another tab is never silently left out)
  const numbers = slideIds ? slideIds.map((sid) => parsed.data.slides.findIndex((s) => s.id === sid) + 1) : []
  if (numbers.some((n) => n === 0)) {
    await failed('slides not in the deck')
    return { ok: false, status: 422, code: 'SLIDES_GONE', message: 'One of the slides you chose is no longer in this presentation. Choose the slides again.' }
  }
  const total = parsed.data.slides.length
  try {
    const doc = customer ? customer.fill({ ...parsed.data, title: p.title }) : parsed.data
    const file = await buildPptx(doc, fetchImageLoader(), { slideIds })
    await db.update(exportEvent).set({ status: 'success', bytes: file.length, slideCount: slideIds ? new Set(slideIds).size : total, durationMs: Date.now() - t0 }).where(eq(exportEvent.id, eventId))
    return { ok: true, file: new Uint8Array(file), headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'Content-Disposition': attachment(customer ? customer.fileName(doc.title) : p.title, 'pptx', slidesFileSuffix(numbers, total)),
      'Cache-Control': 'no-store',
    } }
  } catch (e) {
    await failed(String((e as Error).message))
    console.error('[export]', e)
    return { ok: false, status: 500, code: 'EXPORT_FAILED', message: 'Export failed. Please try again.' }
  }
}
