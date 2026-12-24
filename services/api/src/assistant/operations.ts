import type { MiddlewareHandler } from 'hono'
import { and, eq, lt, sql } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { db } from '../db/index.ts'
import { aiAssistRequest, aiOperation, generatedAsset } from '../db/schema.ts'
import { refundCredits } from '../billing/credits.ts'
import { resolveAccess } from '../collab/access.ts'
import { logEvent } from '../lib/log.ts'
import type { AppEnv } from '../middleware/session.ts'

/**
 * RECOVERABLE AI REQUESTS (docs/EDITOR_RELIABILITY.md §2.6). An AI request from the editor is recorded before anything is charged, and finished with the
 * exact answer that was sent. The answer can then be read again by its id (after a dropped connection or a refresh), and the same id sent twice never
 * runs, or charges, twice.
 */

/** a request running longer than this is not running any more: the server stopped mid-way (a restart, a crash) */
export const STUCK_AFTER_MS = 15 * 60_000
/** answers are kept this long to be read back */
export const KEEP_MS = 24 * 3600_000
/** what the person is told about a request the server lost; the sweeper gives back its credits before saying so */
export const INTERRUPTED = { success: false, error: { code: 'AI_INTERRUPTED', message: 'This request was interrupted on our side and did not finish. Nothing was changed and you were not charged. Please send it again.' } } as const

/**
 * Wraps a route that takes `{ requestId }` in its JSON body (after its validator). First time: records the request, runs the route, stores the
 * answer (whatever it was, an error included). Again with the same id: the stored answer (`X-Replayed: 1`), or 409 IN_PROGRESS while it still runs.
 * A request that cannot reach the deck is passed through unrecorded (the route answers 404 itself).
 *
 * Kinds: `assist` (an AI request on deck :id), `duplicate` (a copy of deck :id), `create` (a new deck: no deck yet). A new deck or a copy whose answer was lost is
 * therefore never made twice when the browser asks again.
 */
export type OperationKind = 'assist' | 'create' | 'duplicate'
/** Records the request as running, or finds the one already recorded under this id. */
async function claim(o: { actorId: string; requestId: string; kind: OperationKind; presentationId: string | null; ownerId: string }) {
  const [mine] = await db.insert(aiOperation).values({ id: nanoid(), ...o }).onConflictDoNothing().returning({ id: aiOperation.id })
  const [row] = mine ? [] : await db.select().from(aiOperation).where(and(eq(aiOperation.actorId, o.actorId), eq(aiOperation.requestId, o.requestId)))
  return { mine, row }
}

/**
 * The same promise for work that is not a website route (an app's tool call, src/connector): `work` runs once per id, and asking again gives the first answer. Only a
 * finished answer is kept: work that failed can be asked for again under the same id. `usable` says whether a kept answer still holds (the deck it made was not deleted since).
 */
export async function onceFor<T extends object>(actorId: string, requestId: string, work: () => Promise<T>, usable: (answer: T) => Promise<boolean>): Promise<{ state: 'running' } | { state: 'done'; answer: T }> {
  const o = { actorId, requestId, kind: 'create' as const, presentationId: null, ownerId: actorId }
  let { mine, row } = await claim(o)
  if (row?.status === 'running') return { state: 'running' }
  if (row?.httpStatus === 200 && (await usable(row.response as T))) return { state: 'done', answer: row.response as T }
  if (row) {
    await db.delete(aiOperation).where(and(eq(aiOperation.id, row.id), eq(aiOperation.status, 'done')))
    ;({ mine } = await claim(o))
  }
  if (!mine) return { state: 'running' } // another copy of the same request got there first
  try {
    const answer = await work()
    await db.update(aiOperation).set({ status: 'done', httpStatus: 200, response: answer, finishedAt: new Date() }).where(eq(aiOperation.id, mine.id))
    return { state: 'done', answer }
  } catch (e) {
    await db.delete(aiOperation).where(eq(aiOperation.id, mine.id)).catch(() => {}) // (the reason the work failed is the one to report)
    throw e
  }
}

/** the request id from the route's validated JSON, or (a route whose body is optional, e.g. duplicate) from the raw body; anything malformed counts as none */
async function requestIdOf(c: Parameters<MiddlewareHandler<AppEnv>>[0]): Promise<string | undefined> {
  let v: unknown
  try { v = (c.req as unknown as { valid: (t: 'json') => { requestId?: unknown } }).valid('json')?.requestId } catch { v = undefined }
  if (v === undefined) v = ((await c.req.json().catch(() => null)) as { requestId?: unknown } | null)?.requestId
  return typeof v === 'string' && v.length >= 8 && v.length <= 64 ? v : undefined
}
export const recordsOperation = (kind: OperationKind): MiddlewareHandler<AppEnv> => async (c, next) => {
  const requestId = await requestIdOf(c)
  const actorId = c.get('session')?.user.id
  const deckId = kind === 'create' ? null : (c.req.param('id') ?? null)
  if (!requestId || !actorId || (kind !== 'create' && !deckId)) return next()
  let ownerId = actorId
  if (deckId) {
    const access = await resolveAccess(deckId, actorId)
    if (!access) return next()
    ownerId = access.ownerId
  }
  const { mine, row } = await claim({ actorId, requestId, kind, presentationId: deckId, ownerId })
  if (!mine) {
    if (!row || row.kind !== kind || row.presentationId !== deckId) return c.json({ success: false, error: { code: 'DUPLICATE_REQUEST', message: 'This request was already used. Send it again as a new message.' } }, 409)
    if (row.status === 'running') { c.header('Retry-After', '3'); return c.json({ success: false, error: { code: 'IN_PROGRESS', message: 'This request is still being worked on.' } }, 409) }
    c.header('X-Replayed', '1')
    return c.json((row.response ?? INTERRUPTED) as Record<string, unknown>, (row.httpStatus ?? 500) as 200)
  }
  try {
    await next()
  } finally {
    let body: unknown = null
    try { if ((c.res.headers.get('content-type') ?? '').includes('json')) body = await c.res.clone().json() } catch { body = null }
    await db.update(aiOperation).set({ status: 'done', httpStatus: c.res.status, response: body, finishedAt: new Date() }).where(eq(aiOperation.id, mine.id))
      .catch((e) => logEvent('error', 'ai_operation_record_failed', { requestId, detail: e instanceof Error ? e.message : String(e) }))
  }
}

export type OperationState = { state: 'running' } | { state: 'done'; status: number; answer: unknown } | { state: 'unknown' }

/** The sender's own request, read back by its id. `unknown` = it never reached the server (nothing was done or charged) or is over a day old. */
export async function operationState(actorId: string, deckId: string, requestId: string): Promise<OperationState> {
  const [row] = await db.select().from(aiOperation).where(and(eq(aiOperation.actorId, actorId), eq(aiOperation.requestId, requestId)))
  if (!row || row.presentationId !== deckId) return { state: 'unknown' }
  if (row.status === 'running') return { state: 'running' }
  return { state: 'done', status: row.httpStatus ?? 500, answer: row.response ?? INTERRUPTED }
}

/** the credit references one assist request may have reserved (routes/presentations.ts assistV2) */
const assistRefs = (rid: string) => [rid, `${rid}:pages`, `${rid}:more`, `${rid}:more-ran`, `${rid}:enrich`] // (:more-ran = the re-priced extra after a failed task)

/**
 * Requests the server lost (still `running` long after any could take): finished as INTERRUPTED and their credits given back. A request whose answer
 * made it to the settlement table is left to settlement (it decides from the saved deck). Also deletes answers older than a day.
 */
export async function sweepStuckOperations(olderThanMs = STUCK_AFTER_MS, limit = 100): Promise<number> {
  const cut = new Date(Date.now() - olderThanMs)
  const rows = await db.update(aiOperation).set({ status: 'done', httpStatus: 500, response: INTERRUPTED, finishedAt: new Date() })
    .where(sql`${aiOperation.id} in (select id from ai_operation where status = 'running' and created_at < ${cut} limit ${limit})`).returning()
  for (const r of rows) {
    try {
      if (r.kind !== 'assist') { logEvent('warn', 'operation_interrupted', { requestId: r.requestId, kind: r.kind }); continue } // a new deck or a copy charges nothing
      const [settled] = await db.select({ id: aiAssistRequest.id }).from(aiAssistRequest).where(eq(aiAssistRequest.id, r.requestId))
      if (!settled) for (const ref of assistRefs(r.requestId)) await refundCredits(r.ownerId, 'ai_assist', ref)
      logEvent('warn', 'ai_operation_interrupted', { requestId: r.requestId, kind: r.kind, refunded: !settled })
    } catch (e) { logEvent('error', 'ai_operation_sweep_failed', { requestId: r.requestId, detail: e instanceof Error ? e.message : String(e) }) }
  }
  await db.delete(aiOperation).where(and(eq(aiOperation.status, 'done'), lt(aiOperation.createdAt, new Date(Date.now() - KEEP_MS))))
  return rows.length
}

/** a picture is made in about a minute; one still `pending` after this was lost with the server */
export const PICTURE_STUCK_AFTER_MS = 10 * 60_000

/**
 * Pictures the server lost mid-way: the `pending` row holds a quota slot and makes the same request id answer "still being generated" for ever. The slot
 * is freed and the credits given back, so the same request (or a new one) can run.
 */
export async function sweepStuckPictures(olderThanMs = PICTURE_STUCK_AFTER_MS, limit = 100): Promise<number> {
  const rows = await db.delete(generatedAsset).where(sql`${generatedAsset.id} in (select id from generated_asset where status = 'pending' and created_at < ${new Date(Date.now() - olderThanMs)} limit ${limit})`).returning({ userId: generatedAsset.userId, requestId: generatedAsset.requestId })
  for (const r of rows) {
    try { if (r.requestId) await refundCredits(r.userId, 'image', r.requestId) } catch (e) { logEvent('error', 'picture_sweep_failed', { requestId: r.requestId, detail: e instanceof Error ? e.message : String(e) }) }
    logEvent('warn', 'picture_interrupted', { requestId: r.requestId })
  }
  return rows.length
}
