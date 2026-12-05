import type { Presentation } from '@prompttoppt/validation'
import { deviceDb, tx } from './local-drafts'

/**
 * THE AI REQUESTS THIS DEVICE SENT AND HAS NOT SEEN FINISH (docs/EDITOR_RELIABILITY.md §2.6). Written before a request is sent, removed once its
 * answer is applied, refused or found never to have arrived. What is left after a dropped connection, a refresh or a crash is looked up by its id on
 * the server (which keeps every answer), so nothing is lost and nothing is sent, or charged, twice.
 *
 * `base` is the deck as the server read it for this request: when the answer is applied later, slides and objects the person changed since then are
 * left as the person made them (assist-apply.ts).
 */
export interface AiOp {
  /** the request id (also the store key) */
  id: string
  deckId: string
  kind: 'assist'
  /** what the person asked, as typed (shown again if it never arrived) */
  instruction: string
  /** the message as the chat shows it */
  shown: string
  base: Presentation | null
  startedAt: number
}

/** a recovered answer is offered for this long; later, the deck has moved on and the credits of unapplied changes have been returned */
export const OFFER_FOR_MS = 25 * 60_000
/** after this the entry is simply dropped */
const FORGET_AFTER_MS = 24 * 3600_000

/** records a request before it is sent (true = on this device now; a failure only means it cannot be recovered after a refresh) */
export async function recordOp(op: AiOp): Promise<boolean> {
  const d = await deviceDb()
  if (!d) return false
  try { await tx(d, 'readwrite', (s) => s.put(op), 'ai-ops'); return true } catch { return false }
}

/** sign-out: the typed requests and deck copies of this device are dropped (a shared computer keeps nothing of them); lib/session.tsx endSession */
export async function forgetAllOps(): Promise<void> {
  const d = await deviceDb()
  if (!d) return
  try { await tx(d, 'readwrite', (s) => s.clear(), 'ai-ops') } catch { /* ignore */ }
}

export async function forgetOp(id: string): Promise<void> {
  const d = await deviceDb()
  if (!d) return
  try { await tx(d, 'readwrite', (s) => s.delete(id), 'ai-ops') } catch { /* ignore */ }
}

/** this deck's unfinished requests, oldest first (entries older than a day are dropped on the way) */
export async function opsFor(deckId: string): Promise<AiOp[]> {
  const d = await deviceDb()
  if (!d) return []
  let all: AiOp[] = []
  try { all = (await tx<AiOp[]>(d, 'readonly', (s) => s.getAll() as IDBRequest<AiOp[]>, 'ai-ops')) ?? [] } catch { return [] }
  const old = all.filter((o) => Date.now() - o.startedAt > FORGET_AFTER_MS)
  for (const o of old) void forgetOp(o.id)
  return all.filter((o) => o.deckId === deckId && !old.includes(o)).sort((a, b) => a.startedAt - b.startedAt)
}
