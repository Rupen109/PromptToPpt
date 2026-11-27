import { and, desc, eq, isNull } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { PAID_PLAN_IDS, type PaidPlanId } from '@prompttoppt/validation'
import { db } from '../db/index.ts'
import { plan, planGrant, subscription, user } from '../db/schema.ts'
import { audit } from '../lib/audit.ts'
import * as mail from '../lib/email-templates.ts'
import { sendMail } from '../lib/mailer.ts'

/**
 * OWNER-GRANTED PLANS — the owner gives a paid plan without a payment (a partner, a tester, a reviewer, a customer they want to thank).
 *
 *  · Chosen in the owner dashboard: an e-mail address, Pro / Gold / Premium, and 1, 3, 6 or 12 months.
 *  · An existing account gets it at once; an address with no account gets it the moment it signs up (and may sign up even while the site is invite-only).
 *  · While it runs the person's `subscription` row is provider 'grant': every plan gate, limit and price already reads that row, so nothing else needs to
 *    know about grants. The plan's credits renew every month (billing/entitlements.ts periodFor), and it ends by itself after the chosen months.
 *  · It NEVER replaces a running paid subscription: someone paying keeps exactly what they pay for.
 *  · The person is told by e-mail; every grant and revoke is in the audit log.
 */

export const GRANT_MONTHS = [1, 3, 6, 12] as const
export type GrantMonths = (typeof GRANT_MONTHS)[number]
const LIVE = ['active', 'trialing', 'past_due']

export class GrantError extends Error {
  constructor(public readonly code: 'PAYING' | 'NOT_FOUND' | 'INVALID', message: string) {
    super(message)
  }
}

const addMonthsUtc = (d: Date, n: number) => { const x = new Date(d); x.setUTCMonth(x.getUTCMonth() + n); return x }
const normal = (email: string) => email.trim().toLowerCase()

/** Puts a grant on an account now: the person's subscription row becomes this grant (unless they are paying). */
async function applyGrant(grantId: string, userId: string, now = new Date()): Promise<{ startsAt: Date; endsAt: Date }> {
  return db.transaction(async (tx) => {
    const [g] = await tx.select().from(planGrant).where(eq(planGrant.id, grantId)).for('update')
    if (!g || g.revokedAt) throw new GrantError('NOT_FOUND', 'That grant no longer exists.')
    const [sub] = await tx.select().from(subscription).where(eq(subscription.userId, userId)).for('update')
    if (sub && sub.provider !== 'grant' && LIVE.includes(sub.status) && sub.currentPeriodEnd > now) {
      throw new GrantError('PAYING', `This person already pays for ${sub.planId} until ${sub.currentPeriodEnd.toISOString().slice(0, 10)}: a grant would replace their paid plan, so it was not applied.`)
    }
    const startsAt = now
    const endsAt = addMonthsUtc(now, g.months)
    const values = { planId: g.planId, status: 'active', currency: 'INR', interval: 'month', currentPeriodStart: startsAt, currentPeriodEnd: endsAt, cancelAtPeriodEnd: true, provider: 'grant', providerRef: g.id }
    await tx.insert(subscription).values({ id: nanoid(), userId, ...values }).onConflictDoUpdate({ target: subscription.userId, set: { ...values, updatedAt: now } })
    await tx.update(planGrant).set({ userId, startsAt, endsAt }).where(eq(planGrant.id, g.id))
    return { startsAt, endsAt }
  })
}

/** The owner gives `planId` for `months` to `email`. Applied now if the account exists, otherwise when that address signs up. */
export async function grantPlan(o: { ownerId: string; email: string; planId: PaidPlanId; months: GrantMonths; note?: string | undefined }): Promise<{ id: string; status: 'active' | 'pending'; endsAt: string | null }> {
  const email = normal(o.email)
  if (!(PAID_PLAN_IDS as readonly string[]).includes(o.planId) || !(GRANT_MONTHS as readonly number[]).includes(o.months)) throw new GrantError('INVALID', 'Choose a paid plan and 1, 3, 6 or 12 months.')
  const [p] = await db.select({ name: plan.name }).from(plan).where(eq(plan.id, o.planId))
  if (!p) throw new GrantError('INVALID', 'That plan does not exist.')
  const [u] = await db.select({ id: user.id, name: user.name }).from(user).where(eq(user.email, email))
  // a newer grant for the same address replaces an earlier one that has not been applied yet
  await db.update(planGrant).set({ revokedAt: new Date() }).where(and(eq(planGrant.email, email), isNull(planGrant.userId), isNull(planGrant.revokedAt)))
  const id = nanoid()
  await db.insert(planGrant).values({ id, email, planId: o.planId, months: o.months, note: o.note?.trim().slice(0, 200) || null, grantedBy: o.ownerId })
  let endsAt: Date | null = null
  if (u) {
    try { endsAt = (await applyGrant(id, u.id)).endsAt }
    catch (e) { await db.update(planGrant).set({ revokedAt: new Date() }).where(eq(planGrant.id, id)); throw e }
  }
  void audit(o.ownerId, 'billing.plan_granted', { grantId: id, email, planId: o.planId, months: o.months, applied: !!u })
  await sendMail({ to: email, ...mail.planGranted({ name: u?.name ?? null, planName: p.name, months: o.months, endsAt, hasAccount: !!u, email }) })
    .catch((e) => console.error('[grant mail]', (e as Error).message)) // the grant stands even if the e-mail fails; the dashboard shows it
  return { id, status: u ? 'active' : 'pending', endsAt: endsAt?.toISOString() ?? null }
}

/** A new account's waiting grant, if any, is applied (called right after the account is created). Never throws: sign-up must not fail because of it. */
export async function applyPendingGrant(userId: string, emailRaw: string): Promise<void> {
  try {
    const [g] = await db.select().from(planGrant).where(and(eq(planGrant.email, normal(emailRaw)), isNull(planGrant.userId), isNull(planGrant.revokedAt))).orderBy(desc(planGrant.createdAt)).limit(1)
    if (!g) return
    await applyGrant(g.id, userId)
    void audit(userId, 'billing.plan_grant_applied', { grantId: g.id, planId: g.planId, months: g.months })
  } catch (e) { console.error('[grant apply]', (e as Error).message) }
}

/** May this address sign up although the site is invite-only? Yes when the owner has granted it a plan that is still waiting. */
export async function hasPendingGrant(emailRaw: string): Promise<boolean> {
  const [g] = await db.select({ id: planGrant.id }).from(planGrant).where(and(eq(planGrant.email, normal(emailRaw)), isNull(planGrant.userId), isNull(planGrant.revokedAt))).limit(1)
  return !!g
}

/** Ends a grant now. A running grant drops the person to the free plan at once; a paid plan bought since is never touched. */
export async function revokeGrant(ownerId: string, grantId: string, now = new Date()): Promise<void> {
  await db.transaction(async (tx) => {
    const [g] = await tx.select().from(planGrant).where(eq(planGrant.id, grantId)).for('update')
    if (!g) throw new GrantError('NOT_FOUND', 'That grant does not exist.')
    if (g.revokedAt) return
    await tx.update(planGrant).set({ revokedAt: now }).where(eq(planGrant.id, g.id))
    if (g.userId) {
      await tx.update(subscription).set({ status: 'cancelled', currentPeriodEnd: now, cancelAtPeriodEnd: true, updatedAt: now })
        .where(and(eq(subscription.userId, g.userId), eq(subscription.provider, 'grant'), eq(subscription.providerRef, g.id)))
    }
  })
  void audit(ownerId, 'billing.plan_grant_revoked', { grantId })
}

export type GrantStatus = 'pending' | 'active' | 'ended' | 'revoked' | 'replaced'
export interface GrantRow { id: string; email: string; planId: string; months: number; note: string | null; status: GrantStatus; startsAt: string | null; endsAt: string | null; createdAt: string; grantedBy: string | null }

/** The owner's list, newest first, with what each grant is doing now. */
export async function listGrants(now = new Date()): Promise<GrantRow[]> {
  const rows = await db.select({ g: planGrant, sub: subscription, by: user.email }).from(planGrant)
    .leftJoin(subscription, eq(subscription.userId, planGrant.userId))
    .leftJoin(user, eq(user.id, planGrant.grantedBy))
    .orderBy(desc(planGrant.createdAt)).limit(200)
  return rows.map(({ g, sub, by }) => {
    const status: GrantStatus = g.revokedAt ? 'revoked'
      : !g.userId ? 'pending'
      : sub?.provider !== 'grant' || sub.providerRef !== g.id ? 'replaced'
      : g.endsAt && g.endsAt <= now ? 'ended' : 'active'
    return { id: g.id, email: g.email, planId: g.planId, months: g.months, note: g.note, status, startsAt: g.startsAt?.toISOString() ?? null, endsAt: g.endsAt?.toISOString() ?? null, createdAt: g.createdAt.toISOString(), grantedBy: by ?? null }
  })
}
