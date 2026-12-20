import type { generationJob } from '../db/schema.ts'
import { missingFiguresNote } from './figures.ts'

/** Internal error text (stack fragments, provider messages, paths) never reaches the browser: only a short, plain-language reason does. */
export const safeJobError = (e: string | null): string | null => (e ? (/^[A-Z][^\n]{0,140}$/.test(e) && !/(\bat\b .*\(|\/|\\|https?:|key|token|secret|SELECT|INSERT|ECONN|ENOTFOUND|undefined|\[object)/i.test(e) ? e : 'Generation failed. You were not charged — please try again.') : null)

/** What the browser may know about a job (never internal error text). */
export const jobView = (j: typeof generationJob.$inferSelect) => {
  // what the deck did with the request, said when it opens: the attachments and look, then the charts that had no real figures (never a silent drop)
  const missing = missingFiguresNote(((j.options as { figuresMissing?: string[] }).figuresMissing ?? []).slice(0, 6))
  const r0 = (j.checkpoint as { report?: { attachments?: string[]; figureNotes?: string[] } }).report
  const notes = [...(r0?.attachments ?? []), ...(r0?.figureNotes ?? []), ...(missing && j.status === 'completed' ? [missing] : [])]
  const r = (j.checkpoint as { report?: { pictures?: { slots: number; placed: number; keptSlides?: number[] }; remaining?: unknown[]; attachments?: string[] } }).report
  return { id: j.id, status: j.status, progress: j.progress, presentationId: j.presentationId, error: safeJobError(j.error), quality: r ? { pictureSlots: r.pictures?.slots ?? 0, picturesPlaced: r.pictures?.placed ?? 0, openIssues: r.remaining?.length ?? 0, ...(r.pictures?.keptSlides?.length ? { picturesKept: r.pictures.keptSlides } : {}), ...(notes.length ? { notes: notes.slice(0, 8) } : {}) } : null }
}
