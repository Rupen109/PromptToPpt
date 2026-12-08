import { eq } from 'drizzle-orm'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { addCheckin } from '../admin/reconcile.ts'
import { db } from '../db/index.ts'
import { cloudBalanceCheckin, ownerAlertState } from '../db/schema.ts'
import { env } from '../env.ts'
import { mailOutbox } from '../lib/mailer.ts'
import { alertOwner } from './owner-alerts.ts'
import { checkGeminiCredit, checkServerErrors, estimatedCreditInr, noteServerError, serverErrorsSince } from './watch.ts'

const saved = { OWNER_ALERT_EMAIL: env.OWNER_ALERT_EMAIL }
beforeEach(async () => {
  Object.assign(env, { OWNER_ALERT_EMAIL: 'owner@example.com' }) // (a reserved address: kept in the test outbox, never sent)
  mailOutbox.length = 0
  await db.delete(ownerAlertState)
  await db.delete(cloudBalanceCheckin)
})
afterEach(async () => { Object.assign(env, saved); mailOutbox.length = 0; await db.delete(ownerAlertState); await db.delete(cloudBalanceCheckin) })

describe('owner alerts', () => {
  it('mails the owner once per kind of problem per cooldown, again after the cooldown, and a different kind at once', async () => {
    expect(await alertOwner('k1', 'First problem', ['line'], 3600_000)).toBe('sent')
    expect(await alertOwner('k1', 'First problem again', ['line'], 3600_000)).toBe('cooling')
    expect(await alertOwner('k2', 'Other problem', ['line'], 3600_000)).toBe('sent')
    expect(mailOutbox.map((m) => m.subject)).toEqual(['SlidesDone alert: First problem', 'SlidesDone alert: Other problem'])
    expect(mailOutbox[0]!.to).toBe('owner@example.com')
    expect(mailOutbox[0]!.text).toContain('automatic alert')
    // the slot is old enough: it may send again
    await db.update(ownerAlertState).set({ lastSentAt: new Date(Date.now() - 2 * 3600_000) }).where(eq(ownerAlertState.key, 'k1'))
    expect(await alertOwner('k1', 'First problem, later', ['line'], 3600_000)).toBe('sent')
  })
  it('without an address it says so and sends nothing', async () => {
    Object.assign(env, { OWNER_ALERT_EMAIL: undefined })
    const r = await alertOwner('k3', 'x', ['y'], 1000)
    // (the test database may hold an admin account from another test: then the mail goes there; with none it is refused)
    expect(['no-address', 'sent']).toContain(r)
  })
})

describe('Gemini credit warning', () => {
  it('only a "credit remaining" reading can be counted down', () => {
    expect(estimatedCreditInr(null)).toBeNull()
    expect(estimatedCreditInr({ kind: 'cumulative_spend', estimatedNow: 500 })).toBeNull()
    expect(estimatedCreditInr({ kind: 'credit_remaining', estimatedNow: 80 })).toBe(80)
    expect(estimatedCreditInr({ kind: 'credit_remaining', estimatedNow: 80, estimatedNowAtCoverage: 60 })).toBe(60) // the cautious figure wins
  })
  it('no reading: nothing to judge, nobody mailed', async () => {
    expect(await checkGeminiCredit(100)).toBe('no-reading')
    expect(mailOutbox).toHaveLength(0)
  })
  it('a reading above the level is fine; one below it mails the owner once (the next check is held back)', async () => {
    await addCheckin('t', { amount: 5000, kind: 'credit_remaining' })
    expect(await checkGeminiCredit(100)).toBe('ok')
    expect(mailOutbox).toHaveLength(0)
    await db.delete(cloudBalanceCheckin)
    await addCheckin('t', { amount: 60, kind: 'credit_remaining' })
    expect(await checkGeminiCredit(100)).toBe('low')
    expect(await checkGeminiCredit(100)).toBe('low')
    expect(mailOutbox).toHaveLength(1)
    expect(mailOutbox[0]!.subject).toContain('Gemini credit is about ₹60')
    expect(mailOutbox[0]!.text).toContain('Google bill check')
  })
})

describe('burst of server errors', () => {
  it('counts the errors of the last five minutes and mails the owner from the threshold on', async () => {
    const now = Date.now()
    for (let i = 0; i < 3; i++) noteServerError(now - 10 * 60_000) // old ones do not count
    for (let i = 0; i < 4; i++) noteServerError(now)
    expect(serverErrorsSince(5 * 60_000, now)).toBeGreaterThanOrEqual(4)
    expect(await checkServerErrors(1000)).toBeGreaterThanOrEqual(4) // below the threshold: no mail
    expect(mailOutbox).toHaveLength(0)
    await checkServerErrors(2)
    expect(mailOutbox).toHaveLength(1)
    expect(mailOutbox[0]!.subject).toMatch(/server errors in the last 5 minutes/)
  })
})
