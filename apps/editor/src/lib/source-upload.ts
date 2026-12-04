import { ApiError, type SourceSummary } from '@prompttoppt/api-client'
import { UPLOAD_MAX_BYTES, uploadKindOf, uploadTooBig } from '@prompttoppt/validation/source-limits'
import { api } from './api'
import { untilAnswered } from './stable-key'

/**
 * ONE WAY TO UPLOAD A SOURCE FILE (the Sources dialog and the home page box). It
 *  · checks the size against the server's own limits first (packages/validation/src/source-limits.ts), so a file the server would refuse is never sent;
 *  · picks the route: a picture is read by AI, a short recording is transcribed at once, a video or long recording is uploaded in parts and prepared in the background,
 *    anything else is read as a document;
 *  · gives the file ONE id while it is being sent (its name, size and date), so a retry after a lost answer gets the same result: the server answers "still in progress"
 *    and then the source, never a second read or charge (a document or picture sent twice is the same source: the server keeps one copy per file);
 *  · resends by itself while there is no answer, for up to two minutes, keeping the file.
 */
export type Uploaded = SourceSummary & { creditsCharged?: number; reused?: boolean }
export type UploadRoute = 'image' | 'audio' | 'video' | 'file'

/** one id per file being sent, kept in this tab's session (several files can be on their way at once; a refresh keeps the ids, so a video picked again continues) */
const STORE = 'slidesdone:upload-keys'
const sigOf = (f: File) => `${f.name}|${f.size}|${f.lastModified}`
const readKeys = (): Record<string, string> => { try { return JSON.parse(sessionStorage.getItem(STORE) ?? '{}') ?? {} } catch { return {} } }
const writeKeys = (k: Record<string, string>) => { try { sessionStorage.setItem(STORE, JSON.stringify(k)) } catch { /* storage blocked: ids live for this call only */ } }
function keyFor(sig: string): string {
  const k = readKeys()
  if (!k[sig]) { k[sig] = crypto.randomUUID(); writeKeys(k) }
  return k[sig]!
}
function forgetKey(sig: string) { const k = readKeys(); if (sig in k) { delete k[sig]; writeKeys(k) } }

export function uploadRoute(f: File): UploadRoute {
  const kind = uploadKindOf(f.name)
  if (kind === 'image') return 'image'
  if (kind === 'video') return 'video'
  if (kind === 'audio') return f.size > UPLOAD_MAX_BYTES.audio ? 'video' : 'audio' // too big to read at once: the background way
  return 'file'
}

/** null when the file may be sent, else the sentence to show (the server's own limit and words) */
export const uploadProblem = (f: File): string | null => uploadTooBig(f.name, f.size)

export async function uploadSource(f: File, opts: { onNote?: (note: string) => void; signal?: AbortSignal } = {}): Promise<Uploaded> {
  const problem = uploadProblem(f)
  if (problem) throw new Error(problem)
  const route = uploadRoute(f)
  const sig = sigOf(f)
  const id = keyFor(sig)
  const waiting = () => opts.onNote?.('Waiting for the connection…')
  const result: Uploaded = await (route === 'video'
    ? api.addVideoSource(f, opts.onNote, opts.signal, id) // continues its own upload; a lost connection is said plainly and the next try continues it
    : untilAnswered(() => (route === 'image' ? api.addImageSource(f, id) : route === 'audio' ? api.addMediaSource(f, id) : api.addFileSource(f)), waiting))
  forgetKey(sig) // finished: the next upload of this file is a new request (and the server hands back the same source)
  return result
}

/**
 * A picture for the Media library or a slide (PNG or JPEG). Checked against the server's limit first; resent by itself while there is no answer (the server keeps one copy
 * per picture, so a retry after a lost answer is the same picture, not a second one).
 */
export async function uploadPicture(deckId: string, f: File) {
  // refused before sending, as the same error the server gives for a picture over its limit (413 TOO_LARGE): every screen shows a refusal's own words for both
  const problem = uploadTooBig(f.name, f.size, 'picture')
  if (problem) throw new ApiError(413, 'TOO_LARGE', problem)
  return untilAnswered(() => api.uploadImage(deckId, f))
}
