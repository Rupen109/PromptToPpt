import { eq } from 'drizzle-orm'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { app } from '../app.ts'
import { db } from '../db/index.ts'
import { creditBalance, planGrant, subscription, user } from '../db/schema.ts'
import { mailOutbox } from '../lib/mailer.ts'
import { api, json, origin, rid, setPlan, signUp } from '../test-utils.ts'
import { getEntitlements, periodFor } from './entitlements.ts'
import { applyPendingGrant } from './grants.ts'

/**
 * Owner-granted plans: what the owner gives is exactly what the person gets (plan, credits, months), a paying customer is never overwritten,
 * a waiting grant opens sign-up and lands on the new account, revoking ends it at once, and only an owner can do any of it.
 */
const owner = async () => { const o = await signUp('owner'); await db.update(user).set({ role: 'admin' }).where(eq(user.id, o.id)); return o }
const grant = (cookie: string, body: object) => api(cookie, 'POST', '/admin/grants', body)

afterEach(() => { vi.unstubAllEnvs(); vi.resetModules() })

describe('owner grants a paid plan', () => {
  it('an existing account gets the plan, its credits and the chosen months at once, and is told by e-mail', async () => {
    const o = await owner()
    const u = await signUp('grantee')
    const [{ email }] = await db.select({ email: user.email }).from(user).where(eq(user.id, u.id)) as [{ email: string }]
    mailOutbox.length = 0
    const r = await grant(o.cookie, { email: email.toUpperCase(), planId: 'gold', months: 3, note: 'partner' })
    expect(r.status).toBe(201)
    expect((await json(r)).data.status).toBe('active')
    const ent = await getEntitlements(u.id)
    expect(ent.plan.id).toBe('gold')
    expect(ent.credits.monthlyAllowance).toBe(2000)
    expect(ent.credits.balance).toBe(2000)
    const [sub] = await db.select().from(subscription).where(eq(subscription.userId, u.id))
    const months = Math.round((sub!.currentPeriodEnd.getTime() - sub!.currentPeriodStart.getTime()) / (30.44 * 864e5))
    expect(sub).toMatchObject({ provider: 'grant', status: 'active', cancelAtPeriodEnd: true })
    expect(months).toBe(3)
    expect(mailOutbox.some((m) => m.to === email && /SlidesDone Gold for 3 months/.test(m.subject))).toBe(true)
  })

  it('credits renew every month while the grant runs, and it ends by itself after the chosen months', () => {
    const start = new Date('2026-01-10T00:00:00Z')
    const sub = { currentPeriodStart: start, currentPeriodEnd: new Date('2026-04-10T00:00:00Z'), interval: 'month', provider: 'grant' }
    const jan = periodFor(sub, new Date('2026-01-20T00:00:00Z'))
    const feb = periodFor(sub, new Date('2026-02-15T00:00:00Z'))
    expect(jan.key).not.toBe(feb.key) // a new month = a new credit period
    expect(feb.start.toISOString()).toBe('2026-02-10T00:00:00.000Z')
    expect(periodFor(sub, new Date('2026-04-01T00:00:00Z')).end.toISOString()).toBe('2026-04-10T00:00:00.000Z') // never past the end of the grant
  })

  it('never replaces a paying customer: refused with a reason, their plan untouched', async () => {
    const o = await owner()
    const u = await signUp('payer')
    const [{ email }] = await db.select({ email: user.email }).from(user).where(eq(user.id, u.id)) as [{ email: string }]
    await setPlan(u.id, 'pro')
    await db.update(subscription).set({ provider: 'razorpay', providerRef: `sub_${rid()}` }).where(eq(subscription.userId, u.id))
    const r = await grant(o.cookie, { email, planId: 'premium', months: 12 })
    expect(r.status).toBe(409)
    expect((await json(r)).error.message).toMatch(/already pays/)
    expect((await getEntitlements(u.id)).plan.id).toBe('pro')
  })

  it('an address with no account: the grant waits, opens the invite-only sign-up, and is on the new account straight away', async () => {
    const o = await owner()
    const email = `invitee-${rid()}@example.com`
    const r = await grant(o.cookie, { email, planId: 'pro', months: 1 })
    expect((await json(r)).data.status).toBe('pending')
    // the site is invite-only and this address is not on the list: the waiting grant lets it in
    vi.resetModules()
    vi.stubEnv('SIGNUP_ALLOWED_EMAILS', '@only-these.example')
    const { app: gated } = await import('../app.ts')
    const res = await gated.request('/api/auth/sign-up/email', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin, 'x-forwarded-for': `198.51.100.${Math.floor(Math.random() * 200)}` }, body: JSON.stringify({ email, password: 'password123', name: 'Invitee' }) })
    expect(res.status, JSON.stringify(await res.clone().json().catch(() => null))).toBe(200)
    const [u] = await db.select({ id: user.id }).from(user).where(eq(user.email, email))
    expect((await getEntitlements(u!.id)).plan.id).toBe('pro')
    const [g] = await db.select().from(planGrant).where(eq(planGrant.email, email))
    expect(g!.userId).toBe(u!.id)
  })

  it('revoking ends it at once (free plan again); a second grant to a waiting address replaces the first', async () => {
    const o = await owner()
    const u = await signUp('revokee')
    const [{ email }] = await db.select({ email: user.email }).from(user).where(eq(user.id, u.id)) as [{ email: string }]
    const g = (await json(await grant(o.cookie, { email, planId: 'gold', months: 6 }))).data
    expect((await getEntitlements(u.id)).plan.id).toBe('gold')
    expect((await api(o.cookie, 'POST', `/admin/grants/${g.id}/revoke`)).status).toBe(200)
    expect((await getEntitlements(u.id)).plan.id).toBe('starter')

    const waiting = `waiting-${rid()}@example.com`
    await grant(o.cookie, { email: waiting, planId: 'pro', months: 1 })
    await grant(o.cookie, { email: waiting, planId: 'premium', months: 3 })
    const rows = await db.select().from(planGrant).where(eq(planGrant.email, waiting))
    expect(rows.filter((x) => !x.revokedAt).map((x) => x.planId)).toEqual(['premium'])
    const list = (await json(await api(o.cookie, 'GET', '/admin/grants'))).data.items
    expect(list.find((x: { email: string; status: string }) => x.email === waiting && x.status === 'pending')?.planId).toBe('premium')
  })

  it('back on Starter in a month it was already granted, the person keeps at most Starter’s credits — never the revoked plan’s', async () => {
    const o = await owner()
    const u = await signUp('revoke-credits')
    const [{ email }] = await db.select({ email: user.email }).from(user).where(eq(user.id, u.id)) as [{ email: string }]
    const starter = await getEntitlements(u.id) // this month's Starter credits are granted now
    expect(starter.plan.id).toBe('starter')
    const g = (await json(await grant(o.cookie, { email, planId: 'premium', months: 1 }))).data
    expect((await getEntitlements(u.id)).credits.balance).toBe(3700)
    await api(o.cookie, 'POST', `/admin/grants/${g.id}/revoke`)
    const after = await getEntitlements(u.id)
    expect(after.plan.id).toBe('starter')
    expect(after.credits.balance).toBeLessThanOrEqual(after.credits.monthlyAllowance) // not 3,700 Premium credits on the free plan
    expect(after.credits.balance).toBe(150)
    // and it stays that way: the month's Starter grant is not handed out a second time
    expect((await getEntitlements(u.id)).credits.balance).toBe(150)
    const [bal] = await db.select().from(creditBalance).where(eq(creditBalance.userId, u.id))
    expect(bal!.periodKey).toBe(after.period.key)
  })

  it('only an owner can grant, list or revoke; bad input is refused', async () => {
    const someone = await signUp('notowner')
    expect((await grant(someone.cookie, { email: 'x@example.com', planId: 'gold', months: 1 })).status).toBe(403)
    expect((await api(someone.cookie, 'GET', '/admin/grants')).status).toBe(403)
    const signedOut = await app.request('/api/v1/admin/grants', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify({ email: 'x@example.com', planId: 'gold', months: 1 }) })
    expect(signedOut.status).toBe(401)
    const o = await owner()
    for (const bad of [{ email: 'x@example.com', planId: 'starter', months: 1 }, { email: 'x@example.com', planId: 'gold', months: 2 }, { email: 'not-an-email', planId: 'gold', months: 1 }]) {
      expect((await grant(o.cookie, bad)).status).toBe(400)
    }
  })

  it('applying a waiting grant never breaks a sign-up, even if something goes wrong', async () => {
    await expect(applyPendingGrant('no-such-user', `nobody-${rid()}@example.com`)).resolves.toBeUndefined()
  })
})
