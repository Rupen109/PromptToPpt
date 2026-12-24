import { zip, type AsyncZippable } from 'fflate'
import { ApiError } from '@prompttoppt/api-client'

/**
 * Many files in one download: a PowerPoint for every customer. The files are asked for one at a time (two at once), so no request is long, progress is real, and stopping
 * loses nothing that is already here. A customer whose file could not be made is named at the end; the others are still downloaded.
 */
export interface Made { blob: Blob; filename: string }
export interface Batch { files: Map<string, Made>; failed: { id: string; why: string }[]; stopped: boolean }

const AT_ONCE = 2, TRIES = 5
const pause = (ms: number, signal: AbortSignal) => new Promise<void>((r) => { const done = () => { clearTimeout(t); signal.removeEventListener('abort', done); r() }; const t = setTimeout(done, ms); signal.addEventListener('abort', done) })
/** worth asking again: too many at once, a lost connection, a server that is restarting. A plan that does not allow it, or a deck that is gone, is not. */
const passing = (e: unknown) => e instanceof ApiError && (e.category === 'network' || e.status === 0 || e.status === 503 || e.status === 502 || (e.status === 429 && e.code !== 'LIMIT_REACHED'))

export async function makeFiles(ids: readonly string[], get: (id: string) => Promise<Made>, o: { signal: AbortSignal; onDone: (done: number, total: number) => void; /** an error that would stop every other file too (an upgrade is needed) ends the batch */ fatal?: (e: unknown) => boolean; waitMs?: number }): Promise<Batch> {
  const files = new Map<string, Made>(), failed: Batch['failed'] = []
  let next = 0, done = 0, end: { e: unknown } | null = null
  const one = async (id: string) => {
    for (let n = 1; ; n++) {
      try { files.set(id, await get(id)); return } catch (e) {
        if (o.fatal?.(e)) { end ??= { e }; return }
        if (o.signal.aborted) return
        if (n >= TRIES || !passing(e)) { failed.push({ id, why: e instanceof ApiError ? e.message : 'The file could not be made.' }); return }
        await pause(Math.min(60_000, Math.max(e instanceof ApiError ? (e.retryAfterMs ?? 0) : 0, (o.waitMs ?? 2000) * 2 ** (n - 1))), o.signal)
        if (o.signal.aborted) return
      }
    }
  }
  await Promise.all(Array.from({ length: AT_ONCE }, async () => { while (next < ids.length && !o.signal.aborted && !end) { await one(ids[next++]!); o.onDone(++done, ids.length) } }))
  if (end) throw (end as { e: unknown }).e
  return { files, failed, stopped: o.signal.aborted }
}

/** Two customers with one name still get two files: "Acme.pptx", "Acme (2).pptx" (Windows and Mac read "ACME" and "Acme" as the same name). */
export function uniqueNames(names: readonly string[]): string[] {
  const taken = new Set<string>()
  return names.map((name) => {
    const dot = name.lastIndexOf('.'), base = dot > 0 ? name.slice(0, dot) : name, ext = dot > 0 ? name.slice(dot) : ''
    let n = name
    for (let k = 2; taken.has(n.toLowerCase()); k++) n = `${base} (${k})${ext}`
    taken.add(n.toLowerCase())
    return n
  })
}

/** The files in as few zips as keeps each one a size a browser can hold (a deck full of photos times 200 customers is more than one). */
export function inZips<T extends { blob: { size: number } }>(files: readonly T[], most = 200 * 1024 * 1024): T[][] {
  const out: T[][] = []
  let size = 0
  for (const f of files) {
    if (!out.length || size + f.blob.size > most) { out.push([]); size = 0 }
    out.at(-1)!.push(f); size += f.blob.size
  }
  return out
}
export async function zipOf(files: readonly Made[]): Promise<Blob> {
  const entries: AsyncZippable = {}
  const names = uniqueNames(files.map((f) => f.filename))
  for (const [i, f] of files.entries()) entries[names[i]!] = [new Uint8Array(await f.blob.arrayBuffer()), { level: 0 }] // (a .pptx is already compressed)
  return new Promise((ok, no) => zip(entries, (e, data) => (e ? no(e) : ok(new Blob([data as Uint8Array<ArrayBuffer>], { type: 'application/zip' })))))
}
