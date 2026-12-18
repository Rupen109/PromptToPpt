import { and, eq } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import type { AccessTier } from '@prompttoppt/validation'
import { db } from '../db/index.ts'
import { creditBalance, creditCost, creditLedger, plan } from '../db/schema.ts'
import { BillingError, GateError } from './errors.ts'
import type { Period } from './entitlements.ts'

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]
type PlanRow = typeof plan.$inferSelect

export async function creditPrice(action: 'generate_slide' | 'ai_edit' | 'ai_write_slide' | 'image' | 'ask_deck' | 'web_research' | 'read_image' | 'read_media' | 'read_video' | 'youtube_link' | 'speaker_notes' | 'topic_ideas' | 'ppt_summary', tier: AccessTier): Promise<number> {
  const [row] = await db.select().from(creditCost).where(and(eq(creditCost.action, action), eq(creditCost.tier, tier)))
  if (!row) throw new Error(`no credit price for ${action}/${tier}`)
  return row.credits
}

export async function estimateGeneration(tier: AccessTier, slides: number): Promise<number> {
  return slides * (await creditPrice('generate_slide', tier))
}

/** Locks the user's balance row (creating it if needed). All balance changes go through a transaction holding this lock. */
async function lockBalance(tx: Tx, userId: string) {
  await tx.insert(creditBalance).values({ userId, balance: 0, extra: 0, periodKey: '' }).onConflictDoNothing()
  const [row] = await tx.select().from(creditBalance).where(eq(creditBalance.userId, userId)).for('update')
  return row!
}

/** How many months of plan credits can pile up with rollover on (owner 2026-12-18: two months' worth, like Gamma's 2× cap). Bought credits never count toward it. */
export const ROLLOVER_MONTHS = 2

/**
 * Lazily grants the plan allowance when a new period starts (monthly for Starter, billing period for paid; yearly plans month by month).
 * Idempotent: the grant has a unique key per (user, period), so concurrent requests grant exactly once.
 * Unused PLAN credits do not roll over, unless `rollover` is on (flag `credit_rollover`, owner 2026-12-18: switched on with the 2027 re-pricing): then the unused plan
 * credits of the previous period of the SAME plan (`ref`, the subscription's provider ref) are kept, up to ROLLOVER_MONTHS × the allowance. A plan that ended or was
 * replaced never passes its credits on through here (an upgrade moves them first, billing/plan-change.ts). Credits the person BOUGHT (`extra`) are never touched by a
 * reset — they were paid for outside the period and stay until they are spent.
 *
 * Coming BACK to a period that was already granted (Starter's calendar month after a plan ends early in it: an owner grant revoked, a refunded
 * subscription) grants nothing again, but the plan pot is cut to this plan's allowance: the credits of the plan that just ended never stay on
 * a smaller one. (It is not raised: a refund's clawback stays a clawback.)
 */
export async function ensureAllowance(userId: string, p: Pick<PlanRow, 'monthlyCredits'>, period: Period, opts: { ref?: string | null; rollover?: boolean } = {}): Promise<number> {
  const ref = opts.ref ?? null
  return db.transaction(async (tx) => {
    const row = await lockBalance(tx, userId)
    if (row.periodKey === period.key) {
      if (row.periodRef !== ref && opts.ref !== undefined) await tx.update(creditBalance).set({ periodRef: ref }).where(eq(creditBalance.userId, userId))
      return row.balance + row.extra
    }
    const allowance = p.monthlyCredits
    const kept = opts.rollover && ref !== null && row.periodRef === ref ? row.balance : 0
    const target = Math.min(allowance + kept, allowance * ROLLOVER_MONTHS)
    const [granted] = await tx
      .insert(creditLedger)
      .values({ id: nanoid(), userId, delta: target - row.balance, balanceAfter: target + row.extra, reason: 'plan_grant', refType: kept > 0 ? 'period_rollover' : 'period', refId: period.key, idempotencyKey: `grant:${userId}:${period.key}` })
      .onConflictDoNothing()
      .returning({ id: creditLedger.id })
    if (granted) {
      await tx.update(creditBalance).set({ balance: target, periodKey: period.key, periodRef: ref, updatedAt: new Date() }).where(eq(creditBalance.userId, userId))
      return target + row.extra
    }
    // this period was granted before: adopt it again (so the next call is the fast path above) and keep at most this plan's allowance
    const back = Math.min(row.balance, allowance)
    if (back < row.balance) {
      // the row lock makes this run once per return (afterwards periodKey = this period), so every cut is its own ledger row
      const id = nanoid()
      await tx.insert(creditLedger).values({ id, userId, delta: back - row.balance, balanceAfter: back + row.extra, reason: 'adjustment', refType: 'period', refId: period.key, idempotencyKey: `return:${userId}:${period.key}:${id}` })
    }
    await tx.update(creditBalance).set({ balance: back, periodKey: period.key, periodRef: ref, updatedAt: new Date() }).where(eq(creditBalance.userId, userId))
    return back + row.extra
  })
}

/**
 * An UPGRADE: the unused credits of the plan being replaced move to the bought pot, where they never expire (owner 2026-12-18: no refund on an upgrade, the credits
 * move instead). Idempotent per `key` (the checkout confirmation and the webhook both get here). Returns how many moved.
 */
export async function movePlanCreditsToExtra(userId: string, key: string, ref: string): Promise<number> {
  return db.transaction(async (tx) => {
    const row = await lockBalance(tx, userId)
    if (row.balance <= 0) return 0
    const [done] = await tx
      .insert(creditLedger)
      .values({ id: nanoid(), userId, delta: 0, extraDelta: row.balance, balanceAfter: row.balance + row.extra, reason: 'carry', refType: 'upgrade', refId: ref, idempotencyKey: `carry:${userId}:${key}` })
      .onConflictDoNothing()
      .returning({ id: creditLedger.id })
    if (!done) return 0
    await tx.update(creditBalance).set({ balance: 0, extra: row.extra + row.balance, updatedAt: new Date() }).where(eq(creditBalance.userId, userId))
    return row.balance
  })
}

/**
 * Adds credits the person BOUGHT (a paid top-up). Idempotent per `ref` (the provider payment), so a webhook and the
 * browser's confirmation of the same payment can both call it and it still grants once.
 * Returns the spendable total afterwards.
 */
export async function grantExtraCredits(userId: string, credits: number, ref: string, how: { reason: 'topup' | 'scheduled'; refType: string } = { reason: 'topup', refType: 'payment' }): Promise<number> {
  if (credits <= 0) throw new BillingError('PAYMENT_INVALID', 'Nothing to grant.', 400)
  return db.transaction(async (tx) => {
    const row = await lockBalance(tx, userId)
    const after = row.extra + credits
    const [done] = await tx
      .insert(creditLedger)
      .values({ id: nanoid(), userId, delta: credits, extraDelta: credits, balanceAfter: row.balance + after, reason: how.reason, refType: how.refType, refId: ref, idempotencyKey: `${how.reason === 'topup' ? 'topup' : 'scheduled'}:${userId}:${ref}` })
      .onConflictDoNothing()
      .returning({ id: creditLedger.id })
    if (!done) return row.balance + row.extra // already granted for this payment
    await tx.update(creditBalance).set({ extra: after, updatedAt: new Date() }).where(eq(creditBalance.userId, userId))
    return row.balance + after
  })
}

/** What the person can spend right now, and where it comes from. */
export async function creditPots(userId: string): Promise<{ plan: number; extra: number; total: number }> {
  const [row] = await db.select().from(creditBalance).where(eq(creditBalance.userId, userId))
  const planPot = row?.balance ?? 0
  const extra = row?.extra ?? 0
  return { plan: planPot, extra, total: planPot + extra }
}

/**
 * Attempt keys for one (refType, refId). Attempt 0 is `reserve:<type>:<id>`; after a refund the same ref may be tried again as attempt 1
 * (`…#1`), and so on. This is what makes a request id usable exactly once while it is paid for: a replay is never free,
 * and a refunded request can still be retried honestly (it is simply charged again).
 */
// the user id is part of the key: request ids are client-chosen, so two users must never share (or be able to burn) each other's keys
const attemptKey = (userId: string, refType: string, refId: string, n: number) => `reserve:${userId}:${refType}:${refId}${n ? `#${n}` : ''}`
const refundKeyOf = (reserveKey: string) => reserveKey.replace(/^reserve:/, 'refund:')

/**
 * Atomically takes `amount` credits for (refType, refId). Safe to retry: the same ref is only ever charged once per attempt.
 * `strict` (used by every route that runs the AI per request id): replaying an id that is already paid for and not refunded
 * is rejected with 409 instead of silently running the model again for free.
 */
export async function reserveCredits(userId: string, amount: number, refType: string, refId: string, opts: { strict?: boolean } = {}): Promise<number> {
  if (amount <= 0) return 0
  return db.transaction(async (tx) => {
    const row = await lockBalance(tx, userId)
    let n = 0
    for (;; n++) {
      const [reserved] = await tx.select({ id: creditLedger.id }).from(creditLedger).where(eq(creditLedger.idempotencyKey, attemptKey(userId, refType, refId, n)))
      if (!reserved) break
      const [refunded] = await tx.select({ id: creditLedger.id }).from(creditLedger).where(eq(creditLedger.idempotencyKey, refundKeyOf(attemptKey(userId, refType, refId, n))))
      if (!refunded) {
        if (opts.strict) throw new BillingError('DUPLICATE_REQUEST', 'This request was already processed. Start a new one.', 409)
        return row.balance + row.extra // already charged for this ref
      }
      if (n >= 50) throw new BillingError('DUPLICATE_REQUEST', 'Too many retries of the same request.', 409)
    }
    const key = attemptKey(userId, refType, refId, n)
    const have = row.balance + row.extra
    if (have < amount) throw new GateError('INSUFFICIENT_CREDITS', `This needs ${amount} credits but you have ${have}.`, 402, { needed: amount, balance: have })
    // the plan's credits go first: they expire at the end of the period, the bought ones do not
    const fromPlan = Math.min(row.balance, amount)
    const fromExtra = amount - fromPlan
    const after = have - amount
    await tx.update(creditBalance).set({ balance: row.balance - fromPlan, extra: row.extra - fromExtra, updatedAt: new Date() }).where(eq(creditBalance.userId, userId))
    await tx.insert(creditLedger).values({ id: nanoid(), userId, delta: -amount, extraDelta: -fromExtra, balanceAfter: after, reason: 'reserve', refType, refId, idempotencyKey: key })
    return after
  })
}

/** Gives back what `reserveCredits` took for this ref's latest attempt (failed/cancelled work). Idempotent; a no-op if nothing is outstanding. */
export async function refundCredits(userId: string, refType: string, refId: string): Promise<void> {
  await db.transaction(async (tx) => {
    const row = await lockBalance(tx, userId)
    let outstanding: typeof creditLedger.$inferSelect | undefined
    for (let n = 0; n <= 50; n++) {
      const [reserved] = await tx.select().from(creditLedger).where(eq(creditLedger.idempotencyKey, attemptKey(userId, refType, refId, n)))
      if (!reserved) break
      const [refunded] = await tx.select({ id: creditLedger.id }).from(creditLedger).where(eq(creditLedger.idempotencyKey, refundKeyOf(reserved.idempotencyKey!)))
      if (!refunded) outstanding = reserved
    }
    if (!outstanding) return
    const amount = -outstanding.delta
    const toExtra = -outstanding.extraDelta // what was taken from the bought pot goes back to it
    const toPlan = amount - toExtra
    const after = row.balance + row.extra + amount
    const [inserted] = await tx
      .insert(creditLedger)
      .values({ id: nanoid(), userId, delta: amount, extraDelta: toExtra, balanceAfter: after, reason: 'refund', refType, refId, idempotencyKey: refundKeyOf(outstanding.idempotencyKey!) })
      .onConflictDoNothing()
      .returning({ id: creditLedger.id })
    if (!inserted) return
    await tx.update(creditBalance).set({ balance: row.balance + toPlan, extra: row.extra + toExtra, updatedAt: new Date() }).where(eq(creditBalance.userId, userId))
  })
}

/**
 * A SUBSCRIPTION payment came back (refund / chargeback): zeroes the plan pot, which is what that payment granted. Idempotent per `ref`.
 * The bought pot is never touched here: each top-up is its own payment, and only its own refund takes its credits back (`clawbackExtra`).
 */
export async function clawbackPlanCredits(userId: string, ref: string): Promise<void> {
  await db.transaction(async (tx) => {
    const row = await lockBalance(tx, userId)
    if (row.balance <= 0) return
    const [done] = await tx
      .insert(creditLedger)
      .values({ id: nanoid(), userId, delta: -row.balance, extraDelta: 0, balanceAfter: row.extra, reason: 'clawback', refType: 'payment', refId: ref, idempotencyKey: `clawback:${userId}:${ref}` })
      .onConflictDoNothing()
      .returning({ id: creditLedger.id })
    if (!done) return
    await tx.update(creditBalance).set({ balance: 0, updatedAt: new Date() }).where(eq(creditBalance.userId, userId))
  })
}

/**
 * Takes back the credits ONE top-up granted (its payment was refunded or disputed), never more than is left.
 * Idempotent per `ref`; the person keeps whatever they already spent, and their plan credits are untouched.
 */
export async function clawbackExtra(userId: string, credits: number, ref: string): Promise<void> {
  await db.transaction(async (tx) => {
    const row = await lockBalance(tx, userId)
    const take = Math.min(row.extra, Math.max(0, credits))
    const [done] = await tx
      .insert(creditLedger)
      .values({ id: nanoid(), userId, delta: -take, extraDelta: -take, balanceAfter: row.balance + row.extra - take, reason: 'clawback', refType: 'topup', refId: ref, idempotencyKey: `clawback-topup:${userId}:${ref}` })
      .onConflictDoNothing()
      .returning({ id: creditLedger.id })
    if (!done || take === 0) return
    await tx.update(creditBalance).set({ extra: row.extra - take, updatedAt: new Date() }).where(eq(creditBalance.userId, userId))
  })
}
