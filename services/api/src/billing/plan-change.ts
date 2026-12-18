import { and, eq, inArray, lte, sql } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { planChange, type PlanChange, type SubscriptionSummary } from '@prompttoppt/validation'
import { db } from '../db/index.ts'
import { creditLedger, creditSchedule, plan, subscription } from '../db/schema.ts'
import { isFlagOn } from '../flags/flags.ts'
import { clawbackExtra, creditPots, ensureAllowance, grantExtraCredits, movePlanCreditsToExtra } from './credits.ts'
import { addMonthsUtc, livePlanFor, periodFor } from './entitlements.ts'
import { BillingError } from './errors.ts'
import { ONCE_PROVIDER } from './providers.ts'

/**
 * PLAN CHANGES (owner decisions 2026-12-18, docs/BILLING.md "Plan changes"):
 *  · Only UP. A lower plan, or yearly → monthly of the same plan, is never offered and is refused here (DOWNGRADE_NOT_ALLOWED). Someone who wants less cancels the
 *    renewal, keeps what they paid for to its end, and buys the smaller plan after that.
 *  · An upgrade is the new plan at its full price, with NO refund of the old one. Instead nothing paid for is lost:
 *      - the unused credits of the old plan's current month move to the bought pot (they never expire), and
 *      - a plan with whole months still ahead (yearly, granted, or paid once for longer) keeps delivering those months' credits on the days it would have, into the
 *        bought pot (`credit_schedule`). The person is told both before paying (GET /billing/change-preview).
 *  · A cancelled plan that is still running is not sold again until it ends (PLAN_ENDING): that would charge twice for the same days.
 * The rule itself (`planChange`) lives in packages/validation so the website and the editor offer exactly what the server allows.
 */

type SubRow = typeof subscription.$inferSelect
const LIVE = ['active', 'trialing', 'past_due']
const running = (s: SubRow | null | undefined, now: Date): s is SubRow => !!s && LIVE.includes(s.status) && s.currentPeriodEnd > now
const day = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const sourceOf = (s: SubRow) => s.providerRef ?? s.id
const STUB_MS = 7 * 864e5

/** Rollover is a product switch (flag `credit_rollover`), off until the 2027 re-pricing. */
export const rolloverOn = () => isFlagOn('credit_rollover')

/** What buying `planId`/`interval` is for this person right now, or a refusal the plan window explains. Called before any payment session is opened. */
export async function assertPlanChange(userId: string, planId: string, interval: 'month' | 'year', now = new Date()): Promise<PlanChange> {
  const { sub, plan: current } = await livePlanFor(userId, now)
  const change = planChange(sub ? { planId: sub.planId as SubscriptionSummary['planId'], interval: sub.interval as 'month' | 'year', provider: sub.provider, cancelAtPeriodEnd: sub.cancelAtPeriodEnd } : null, { planId, interval })
  if (change === 'downgrade') {
    throw new BillingError('DOWNGRADE_NOT_ALLOWED', sub!.planId === planId
      ? `Your ${current.name} plan is billed yearly, which already covers this. Monthly billing can be chosen when the year ends.`
      : `Your ${current.name} plan already includes everything in this plan. To move to a smaller plan, cancel the renewal: you keep ${current.name} until it ends, then choose the smaller plan.`, 409)
  }
  if (change === 'current') throw new BillingError('ALREADY_SUBSCRIBED', `You are already on ${current.name}.`, 409)
  if (change === 'ending') throw new BillingError('PLAN_ENDING', `Your ${current.name} plan is paid until ${day(sub!.currentPeriodEnd)}. You can subscribe again after that, so you never pay twice for the same days.`, 409)
  return change
}

/** The whole months a plan still has ahead after the current one (yearly, granted, or paid once for longer). A monthly subscription has none. */
function monthsAhead(old: SubRow, now: Date): Date[] {
  if (!(old.interval === 'year' || old.provider === 'grant' || old.provider === ONCE_PROVIDER)) return []
  const n = Number(periodFor(old, now).key.split('#')[1] ?? 0)
  const out: Date[] = []
  for (let k = n + 1; k < n + 241; k++) {
    const due = addMonthsUtc(old.currentPeriodStart, k)
    // a "month" that starts in the plan's last few days is the rounding of a 365/366-day year, not a month the person paid for
    if (due.getTime() >= old.currentPeriodEnd.getTime() - STUB_MS) break
    out.push(due)
  }
  return out
}

export interface ChangePreview {
  change: PlanChange
  /** unused credits of the current plan that move over now (they never expire) */
  moveCredits: number
  /** later months of the current plan that keep arriving: credits each month, how many months, the last one */
  monthly: { credits: number; months: number; last: string } | null
}

/** What an upgrade would carry over, for the sentence the plan window shows before the person pays. Read-only. */
export async function previewPlanChange(userId: string, planId: string, interval: 'month' | 'year', now = new Date()): Promise<ChangePreview> {
  const { sub, plan: current } = await livePlanFor(userId, now)
  const change = planChange(sub ? { planId: sub.planId as SubscriptionSummary['planId'], interval: sub.interval as 'month' | 'year', provider: sub.provider, cancelAtPeriodEnd: sub.cancelAtPeriodEnd } : null, { planId, interval })
  if (change !== 'upgrade' || !sub) return { change, moveCredits: 0, monthly: null }
  const pots = await creditPots(userId)
  const months = monthsAhead(sub, now)
  return { change, moveCredits: pots.plan, monthly: months.length ? { credits: current.monthlyCredits, months: months.length, last: months[months.length - 1]!.toISOString() } : null }
}

/**
 * The old plan is being replaced by `newRef` (an upgrade, or any replacement that reaches us): moves its unused credits and schedules its remaining months.
 * Idempotent (the checkout confirmation and the webhook both call it). Must run BEFORE the new plan's period starts, or the reset would take the old credits.
 */
export async function carryOnPlanChange(userId: string, old: SubRow | null | undefined, newRef: string, now = new Date()): Promise<{ moved: number; months: number }> {
  if (!running(old, now) || sourceOf(old) === newRef) return { moved: 0, months: 0 }
  const [p] = await db.select().from(plan).where(eq(plan.id, old.planId))
  if (!p) return { moved: 0, months: 0 }
  // the old plan's current month is granted first (if nobody has used the account since it began), so what moves is what this month really holds
  await ensureAllowance(userId, p, periodFor(old, now), { ref: old.providerRef, rollover: await rolloverOn() })
  const moved = await movePlanCreditsToExtra(userId, `${sourceOf(old)}>${newRef}`, sourceOf(old))
  const months = monthsAhead(old, now)
  if (months.length) {
    await db.insert(creditSchedule).values(months.map((dueAt, i) => ({ id: nanoid(), userId, sourceRef: sourceOf(old), seq: i + 1, planId: old.planId, credits: p.monthlyCredits, dueAt }))).onConflictDoNothing()
  }
  return { moved, months: months.length }
}

/** Delivers the scheduled months that are due (lazily, like the plan's own monthly grant). Grant first, then mark: a crash in between is re-granted safely (idempotent per row). */
export async function grantDueSchedules(userId: string, now = new Date()): Promise<void> {
  const due = await db.select().from(creditSchedule).where(and(eq(creditSchedule.userId, userId), eq(creditSchedule.status, 'pending'), lte(creditSchedule.dueAt, now)))
  for (const r of due) {
    await grantExtraCredits(userId, r.credits, r.id, { reason: 'scheduled', refType: 'upgrade_month' })
    await db.update(creditSchedule).set({ status: 'granted', grantedAt: now }).where(and(eq(creditSchedule.id, r.id), eq(creditSchedule.status, 'pending')))
  }
}

/**
 * The payment of a plan that was later UPGRADED came back (refund or dispute): what moved from it is taken back — its pending months are cancelled and the credits
 * it already passed on (the moved month, the delivered months) leave the bought pot, never more than is left there. Idempotent per `refundKey`.
 */
export async function revokeCarryFrom(userId: string, sourceRef: string, refundKey: string): Promise<void> {
  await db.update(creditSchedule).set({ status: 'cancelled' }).where(and(eq(creditSchedule.userId, userId), eq(creditSchedule.sourceRef, sourceRef), eq(creditSchedule.status, 'pending')))
  const [moved] = await db.select({ n: sql<number>`coalesce(sum(${creditLedger.extraDelta}), 0)::int` }).from(creditLedger)
    .where(and(eq(creditLedger.userId, userId), eq(creditLedger.reason, 'carry'), eq(creditLedger.refId, sourceRef)))
  const sent = await db.select({ id: creditSchedule.id, credits: creditSchedule.credits }).from(creditSchedule)
    .where(and(eq(creditSchedule.userId, userId), eq(creditSchedule.sourceRef, sourceRef), inArray(creditSchedule.status, ['granted'])))
  const total = (moved?.n ?? 0) + sent.reduce((a, r) => a + r.credits, 0)
  if (total > 0) await clawbackExtra(userId, total, `carry:${refundKey}`)
}
