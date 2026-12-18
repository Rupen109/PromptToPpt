import { createHmac } from 'node:crypto'
import { eq, sql } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { planChange } from '@prompttoppt/validation'
import { app } from '../app.ts'
import { db } from '../db/index.ts'
import { creditSchedule, payment, planPrice, subscription } from '../db/schema.ts'
import { mailOutbox } from '../lib/mailer.ts'
import { json, rid, signUp } from '../test-utils.ts'
import { ensureAllowance, reserveCredits } from './credits.ts'
import { addMonthsUtc, getEntitlements } from './entitlements.ts'
import { remindEndingPlans } from './once.ts'
import { razorpay, type RzpPayment, type RzpSubscription } from './razorpay.ts'

/**
 * Plan changes (owner decisions 2026-12-18, billing/plan-change.ts): plans only go up; an upgrade moves the old plan's unused credits (and a yearly plan's remaining
 * months) instead of refunding; a cancelled plan is not sold twice; a refund of an upgraded plan's payment never touches the new plan; rollover keeps at most two months.
 */
const WEBHOOK_SECRET = 'unit-test-webhook-secret-0123456789'
const hmac = (secret: string, body: string) => createHmac('sha256', secret).update(body).digest('hex')
const PLAN_IDS: Record<string, string> = { 'pro-INR-month': 'plan_pc_pro_m', 'pro-INR-year': 'plan_pc_pro_y', 'gold-INR-month': 'plan_pc_gold_m', 'gold-INR-year': 'plan_pc_gold_y', 'premium-INR-month': 'plan_pc_prem_m', 'premium-INR-year': 'plan_pc_prem_y' }
const DAY = 86400
const nowS = () => Math.floor(Date.now() / 1000)
type Plan = 'pro' | 'gold' | 'premium'
const rzpSub = (userId: string, planId: Plan, interval: 'month' | 'year', o: Partial<RzpSubscription> = {}): RzpSubscription => ({
  id: o.id ?? `sub_${rid()}`, plan_id: PLAN_IDS[`${planId}-INR-${interval}`]!, status: o.status ?? 'active',
  current_start: o.current_start ?? nowS(), current_end: o.current_end ?? nowS() + (interval === 'year' ? 366 : 30) * DAY,
  notes: { userId, planId, interval, currency: 'INR' },
})
const rzpPay = (amount: number, subId: string): RzpPayment => ({ id: `pay_${rid()}`, amount, currency: 'INR', status: 'captured', method: 'card', created_at: nowS(), subscription_id: subId })
const webhook = (event: string, payload: object) => {
  const body = JSON.stringify({ event, payload })
  return app.request('/api/v1/webhooks/razorpay', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Razorpay-Signature': hmac(WEBHOOK_SECRET, body), 'X-Razorpay-Event-Id': `evt_${rid()}` }, body })
}
/** a subscription paid and activated, the way the provider reports it */
const activate = async (s: RzpSubscription, amount = 30000) => { const p = rzpPay(amount, s.id); expect((await webhook('subscription.charged', { subscription: { entity: s }, payment: { entity: p } })).status).toBe(200); return p }
const checkout = (cookie: string, planId: string, interval: string) => app.request('/api/v1/billing/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie, 'x-debug-country': 'IN' }, body: JSON.stringify({ planId, interval }) })

beforeAll(async () => {
  for (const [id, pid] of Object.entries(PLAN_IDS)) await db.update(planPrice).set({ providerPriceId: pid, providerAmountMinor: sql`amount_minor` }).where(eq(planPrice.id, id))
})
afterAll(async () => { await db.update(planPrice).set({ providerPriceId: null }) })
afterEach(() => vi.restoreAllMocks())

describe('the rule: plans only go up', () => {
  const sub = (planId: 'pro' | 'gold' | 'premium', interval: 'month' | 'year', o: { provider?: string; cancel?: boolean } = {}) => ({ planId, interval, provider: o.provider ?? 'razorpay', cancelAtPeriodEnd: o.cancel ?? false })
  it.each([
    [null, 'pro', 'month', 'new'],
    [sub('pro', 'month'), 'gold', 'month', 'upgrade'],
    [sub('pro', 'year'), 'gold', 'month', 'upgrade'], // a higher plan is an upgrade whatever the billing period
    [sub('gold', 'month'), 'gold', 'year', 'upgrade'], // monthly → yearly of the same plan
    [sub('gold', 'month'), 'pro', 'month', 'downgrade'],
    [sub('premium', 'year'), 'pro', 'year', 'downgrade'],
    [sub('gold', 'year'), 'gold', 'month', 'downgrade'], // yearly → monthly
    [sub('gold', 'month'), 'gold', 'month', 'current'],
    [sub('gold', 'month', { cancel: true }), 'gold', 'month', 'ending'],
    [sub('gold', 'month', { cancel: true }), 'premium', 'month', 'upgrade'],
    [sub('pro', 'month', { provider: 'razorpay_once' }), 'pro', 'year', 'extend'],
    [sub('gold', 'month', { provider: 'razorpay_once' }), 'pro', 'month', 'downgrade'],
    [sub('gold', 'month', { provider: 'grant' }), 'gold', 'year', 'current'],
  ] as const)('%o buying %s/%s → %s', (cur, planId, interval, want) => {
    expect(planChange(cur, { planId, interval })).toBe(want)
  })
})

describe('POST /billing/checkout refuses what is not an upgrade, before any payment session exists', () => {
  it('a downgrade, yearly → monthly, the plan they have, and a cancelled plan that still runs', async () => {
    const create = vi.spyOn(razorpay, 'createSubscription').mockImplementation(async (p) => ({ id: `sub_${rid()}`, plan_id: p.planId, status: 'created', current_start: null, current_end: null, notes: p.notes }))
    const u = await signUp('pcgate')
    await activate(rzpSub(u.id, 'gold', 'year'), 672000)
    const down = await checkout(u.cookie, 'pro', 'year')
    expect(down.status).toBe(409)
    expect((await json(down)).error.code).toBe('DOWNGRADE_NOT_ALLOWED')
    expect((await json(await checkout(u.cookie, 'gold', 'month'))).error.code).toBe('DOWNGRADE_NOT_ALLOWED') // yearly → monthly
    expect((await json(await checkout(u.cookie, 'gold', 'year'))).error.code).toBe('ALREADY_SUBSCRIBED')
    expect(create).not.toHaveBeenCalled()
    expect((await checkout(u.cookie, 'premium', 'month')).status).toBe(200) // an upgrade opens a session
    await db.update(subscription).set({ cancelAtPeriodEnd: true }).where(eq(subscription.userId, u.id))
    const again = await checkout(u.cookie, 'gold', 'year')
    expect(again.status).toBe(409)
    expect((await json(again)).error.code).toBe('PLAN_ENDING')
  })
})

describe('an upgrade moves what was paid for and not used', () => {
  it('monthly Pro → Gold: the 1,000 unused Pro credits move to the bought pot (never expire), Gold starts with its own 2,000; replaying the events moves nothing twice', async () => {
    const u = await signUp('pcup')
    await activate(rzpSub(u.id, 'pro', 'month', { current_start: nowS() - 5 * DAY, current_end: nowS() + 25 * DAY })) // bought 5 days ago
    await getEntitlements(u.id)
    await reserveCredits(u.id, 150, 'test', rid())
    const preview = await json(await app.request('/api/v1/billing/change-preview?planId=gold&interval=month', { headers: { Cookie: u.cookie } }))
    expect(preview.data).toEqual({ change: 'upgrade', moveCredits: 1000, monthly: null })
    const gold = rzpSub(u.id, 'gold', 'month')
    await activate(gold, 70000)
    await activate(gold, 70000) // the webhook again (a retry): nothing moves twice
    const e = await getEntitlements(u.id)
    expect(e.plan.id).toBe('gold')
    expect(e.credits.bought).toBe(1000)
    expect(e.credits.balance).toBe(3000)
  })

  it('yearly Gold → Premium: this month moves now and every whole month still paid for arrives on its day', async () => {
    const u = await signUp('pcyear')
    const start = nowS() - 40 * DAY // the second month of the year is running
    await activate(rzpSub(u.id, 'gold', 'year', { current_start: start, current_end: start + 366 * DAY }), 672000)
    await getEntitlements(u.id)
    await reserveCredits(u.id, 500, 'test', rid())
    const startD = new Date(start * 1000), endD = new Date((start + 366 * DAY) * 1000)
    const ahead: Date[] = []
    for (let k = 2; k < 14; k++) { const d = addMonthsUtc(startD, k); if (d.getTime() < endD.getTime() - 7 * 864e5) ahead.push(d) }
    expect(ahead).toHaveLength(10) // a year bought 40 days ago: months 3 to 12 are still ahead
    const preview = await json(await app.request('/api/v1/billing/change-preview?planId=premium&interval=month', { headers: { Cookie: u.cookie } }))
    expect(preview.data.moveCredits).toBe(1500)
    expect(preview.data.monthly).toMatchObject({ credits: 2000, months: ahead.length })
    await activate(rzpSub(u.id, 'premium', 'month'), 130000)
    const e = await getEntitlements(u.id)
    expect([e.plan.id, e.credits.bought, e.credits.balance]).toEqual(['premium', 1500, 3700 + 1500])
    const rows = await db.select().from(creditSchedule).where(eq(creditSchedule.userId, u.id))
    expect(rows.map((r) => r.dueAt.toISOString()).sort()).toEqual(ahead.map((d) => d.toISOString()))
    // the first scheduled month arrives on its day (into the bought pot), once
    const later = new Date(ahead[0]!.getTime() + 1000)
    const e2 = await getEntitlements(u.id, later)
    await getEntitlements(u.id, later)
    expect((await getEntitlements(u.id, later)).credits.bought).toBe(e2.credits.bought)
    expect(e2.credits.bought).toBe(1500 + 2000)
  })

  it('a refund of the OLD plan\'s payment takes back only what moved from it: the new plan keeps its credits (the bug found in QA)', async () => {
    const u = await signUp('pcrefund')
    const pro = rzpSub(u.id, 'pro', 'month', { current_start: nowS() - 3 * DAY, current_end: nowS() + 27 * DAY })
    const proPay = await activate(pro)
    await getEntitlements(u.id)
    await activate(rzpSub(u.id, 'gold', 'month'), 70000)
    expect((await getEntitlements(u.id)).credits).toMatchObject({ balance: 3150, bought: 1150 })
    expect((await webhook('refund.processed', { refund: { entity: { id: `rfnd_${rid()}`, payment_id: proPay.id, amount: proPay.amount } } })).status).toBe(200)
    const e = await getEntitlements(u.id)
    expect(e.plan.id).toBe('gold') // Gold was paid separately: it stays
    expect(e.credits).toMatchObject({ balance: 2000, bought: 0 }) // only the 1,150 that came from Pro went
    expect((await db.select().from(payment).where(eq(payment.providerPaymentId, proPay.id)))[0]!.status).toBe('refunded')
  })
})

describe('rollover (flag credit_rollover): the same plan keeps unused plan credits, up to two months', () => {
  it('keeps what is left, caps at 2×, never across plans, and only when switched on', async () => {
    const u = await signUp('pcroll')
    const plan = { monthlyCredits: 1150 }
    const period = (key: string) => ({ key, start: new Date(), end: new Date() })
    expect(await ensureAllowance(u.id, plan, period('r-1'), { ref: 'sub_a', rollover: true })).toBe(1150)
    await reserveCredits(u.id, 1000, 'test', rid())
    expect(await ensureAllowance(u.id, plan, period('r-2'), { ref: 'sub_a', rollover: true })).toBe(150 + 1150) // January's 150 stay
    expect(await ensureAllowance(u.id, plan, period('r-3'), { ref: 'sub_a', rollover: true })).toBe(2300) // 1,300 + 1,150, held at two months
    expect(await ensureAllowance(u.id, plan, period('r-4'), { ref: 'sub_b', rollover: true })).toBe(1150) // another plan: no carry through the reset
    await reserveCredits(u.id, 100, 'test', rid())
    expect(await ensureAllowance(u.id, plan, period('r-5'), { ref: 'sub_b', rollover: false })).toBe(1150) // off: reset as today
  })
})

describe('the reminder before a cancelled plan ends', () => {
  it('says how many plan credits are left and that bought credits stay; one e-mail per ending', async () => {
    const u = await signUp('pcremind')
    const s = rzpSub(u.id, 'pro', 'month', { current_start: nowS() - 27 * DAY, current_end: nowS() + 3 * DAY })
    await activate(s)
    await getEntitlements(u.id)
    await reserveCredits(u.id, 150, 'test', rid())
    await db.update(subscription).set({ cancelAtPeriodEnd: true }).where(eq(subscription.userId, u.id))
    const before = mailOutbox.length
    await remindEndingPlans()
    await remindEndingPlans()
    const mine = mailOutbox.slice(before).filter((m) => m.to.includes('pcremind'))
    expect(mine).toHaveLength(1)
    expect(mine[0]!.text).toMatch(/1,000 plan credits/)
  })
})

describe('Premium limits and the people / brand-kit numbers (owner 2026-12-18)', () => {
  it('Premium: 100 slides, 150 decks, 40 pictures a deck, 300 a month', async () => {
    const u = await signUp('pclim')
    await db.insert(subscription).values({ id: nanoid(), userId: u.id, planId: 'premium', status: 'active', currency: 'INR', interval: 'month', currentPeriodStart: new Date(), currentPeriodEnd: new Date(Date.now() + 30 * 864e5), provider: 'manual' })
    expect((await getEntitlements(u.id)).limits).toEqual({ maxSlides: 100, maxPresentationsPerMonth: 150, maxImagesPerPresentation: 40, maxImagesPerMonth: 300 })
  })
})
