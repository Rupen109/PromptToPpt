import { and, eq } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { describe, expect, it } from 'vitest'
import { db } from '../db/index.ts'
import { aiOperation, creditBalance, creditLedger, generatedAsset } from '../db/schema.ts'
import { reserveCredits } from '../billing/credits.ts'
import { api, json, makeDeck, rid, setPlan, signUp } from '../test-utils.ts'
import { INTERRUPTED, STUCK_AFTER_MS, sweepStuckOperations, sweepStuckPictures } from './operations.ts'

/** Recoverable AI requests (assistant/operations.ts): recorded before anything is charged, answer kept, never run or charged twice, lost ones refunded. */
const balance = async (id: string) => (await db.select().from(creditBalance).where(eq(creditBalance.userId, id)))[0]!.balance
async function setup(tag: string) {
  const u = await signUp(tag); await setPlan(u.id, 'pro')
  const { id, doc } = await makeDeck(u.id, 4)
  await api(u.cookie, 'GET', '/me/entitlements')
  return { u, id, doc, start: await balance(u.id) }
}
const reqId = () => `req-${rid()}-${rid()}`
const assist = (cookie: string, deckId: string, requestId: string, instruction = 'shorten slide 2', extra: object = {}) => api(cookie, 'POST', `/presentations/${deckId}/ai-assist`, { instruction, requestId, ...extra })
const state = async (cookie: string, deckId: string, requestId: string) => (await json(await api(cookie, 'GET', `/presentations/${deckId}/ai-assist/${requestId}`))).data

describe('recoverable AI requests', () => {
  it('the same request id sent again gets the stored answer: one model run, one charge', async () => {
    const { u, id, doc, start } = await setup('op1')
    const r = reqId()
    expect(await state(u.cookie, id, r)).toEqual({ state: 'unknown' }) // never sent: nothing done, nothing charged
    const first = await assist(u.cookie, id, r, 'shorten slide 2', { activeSlideId: doc.slides[0]!.id })
    expect(first.status).toBe(200)
    const a = await json(first)
    expect(a.data.creditsCharged).toBe(4)
    const again = await assist(u.cookie, id, r, 'shorten slide 2', { activeSlideId: doc.slides[0]!.id })
    expect(again.status).toBe(200)
    expect(again.headers.get('X-Replayed')).toBe('1')
    expect(await json(again)).toEqual(a)
    expect(await balance(u.id)).toBe(start - 4) // charged once
    const read = await state(u.cookie, id, r)
    expect(read.state).toBe('done')
    expect(read.status).toBe(200)
    expect(read.answer).toEqual(a)
  })

  it('an error answer is stored too (a retry with the same id gets the same refusal, never a second run)', async () => {
    const { u, id } = await setup('op2')
    const r = reqId()
    const bad = await assist(u.cookie, id, r, 'shorten slide 2', { scope: 'slide', slideId: 'no-such-slide' })
    expect(bad.status).toBe(404)
    const again = await assist(u.cookie, id, r, 'shorten slide 2', { scope: 'slide', slideId: 'no-such-slide' })
    expect(again.status).toBe(404)
    expect(again.headers.get('X-Replayed')).toBe('1')
  })

  it('a request still running answers IN_PROGRESS; another deck with the same id is refused; only the sender can read it', async () => {
    const { u, id } = await setup('op3')
    const other = await makeDeck(u.id, 2)
    const r = reqId()
    await db.insert(aiOperation).values({ id: nanoid(), actorId: u.id, requestId: r, kind: 'assist', presentationId: id, ownerId: u.id })
    const busy = await assist(u.cookie, id, r)
    expect(busy.status).toBe(409)
    expect((await json(busy)).error.code).toBe('IN_PROGRESS')
    expect(busy.headers.get('Retry-After')).toBe('3')
    expect(await state(u.cookie, id, r)).toEqual({ state: 'running' })
    const elsewhere = await assist(u.cookie, other.id, r)
    expect((await json(elsewhere)).error.code).toBe('DUPLICATE_REQUEST')
    expect(await state(u.cookie, other.id, r)).toEqual({ state: 'unknown' })
    const stranger = await signUp('op3s')
    expect((await api(stranger.cookie, 'GET', `/presentations/${id}/ai-assist/${r}`)).status).toBe(404)
  })

  it('a request the server lost (still running after 15 min) is finished as interrupted and every credit it reserved is given back', async () => {
    const { u, id, start } = await setup('op4')
    const r = reqId()
    await db.insert(aiOperation).values({ id: nanoid(), actorId: u.id, requestId: r, kind: 'assist', presentationId: id, ownerId: u.id, createdAt: new Date(Date.now() - STUCK_AFTER_MS - 60_000) })
    await reserveCredits(u.id, 4, 'ai_assist', r, { strict: true })
    await reserveCredits(u.id, 3, 'ai_assist', `${r}:more`, { strict: true })
    expect(await balance(u.id)).toBe(start - 7)
    const fresh = reqId() // a request that is merely slow is left alone
    await db.insert(aiOperation).values({ id: nanoid(), actorId: u.id, requestId: fresh, kind: 'assist', presentationId: id, ownerId: u.id })
    expect(await sweepStuckOperations()).toBeGreaterThanOrEqual(1)
    expect(await balance(u.id)).toBe(start)
    expect(await state(u.cookie, id, r)).toEqual({ state: 'done', status: 500, answer: INTERRUPTED })
    expect(await state(u.cookie, id, fresh)).toEqual({ state: 'running' })
    await sweepStuckOperations() // idempotent: refunds once
    expect(await balance(u.id)).toBe(start)
    expect((await db.select().from(creditLedger).where(and(eq(creditLedger.userId, u.id), eq(creditLedger.reason, 'refund')))).length).toBe(2)
  })

  it('a picture the server lost frees its slot and gives its credits back; the same request id can then run', async () => {
    const { u, id, start } = await setup('op5')
    const r = reqId()
    await db.insert(generatedAsset).values({ id: nanoid(32), userId: u.id, presentationId: id, status: 'pending', provider: 'x', model: 'x', prompt: 'a cat', requestId: r, mime: '', bytes: 0, storageKey: '', createdAt: new Date(Date.now() - 11 * 60_000) })
    await reserveCredits(u.id, 10, 'image', r, { strict: true })
    expect(await sweepStuckPictures()).toBeGreaterThanOrEqual(1)
    expect(await balance(u.id)).toBe(start)
    expect(await db.select().from(generatedAsset).where(and(eq(generatedAsset.userId, u.id), eq(generatedAsset.requestId, r)))).toHaveLength(0)
    await reserveCredits(u.id, 10, 'image', r, { strict: true }) // a new attempt of the same id is allowed after the refund
    expect(await balance(u.id)).toBe(start - 10)
  })
})

describe('a rewrite still running is found again after a refresh', () => {
  it('GET /presentations/:id/rewrite returns the running rewrite of this deck (owner only); the same key never starts a second one', async () => {
    const { u, id } = await setup('op6')
    expect((await json(await api(u.cookie, 'GET', `/presentations/${id}/rewrite`))).data).toBeNull()
    const key = `rw-${rid()}-${rid()}`
    const body = { prompt: 'Rewrite this deck about our onboarding process for new customers', targetPresentationId: id, idempotencyKey: key }
    const a = await json(await api(u.cookie, 'POST', '/generation/jobs', body))
    const b = await json(await api(u.cookie, 'POST', '/generation/jobs', body)) // a retry after a lost answer
    expect(b.data.id).toBe(a.data.id)
    const running = (await json(await api(u.cookie, 'GET', `/presentations/${id}/rewrite`))).data
    expect(running).toMatchObject({ jobId: a.data.id, picturesOnly: false })
    const stranger = await signUp('op6s')
    expect((await json(await api(stranger.cookie, 'GET', `/presentations/${id}/rewrite`))).data).toBeNull()
  })
})
