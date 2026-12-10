import { createHmac } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../app.ts'
import { db } from '../db/index.ts'
import { creditBalance, payment, planPurchase, subscription, user } from '../db/schema.ts'
import { env } from '../env.ts'
import { mailOutbox } from '../lib/mailer.ts'
import { api, json, rid, signUp } from '../test-utils.ts'
import { addMonthsUtc, getEntitlements, periodFor } from './entitlements.ts'
import { REMIND_DAYS_BEFORE, remindEndingPlans } from './once.ts'
import { soldOnce } from './providers.ts'
import { razorpay, type RzpOrder, type RzpPayment } from './razorpay.ts'

/**
 * Plans paid once (billing/once.ts): customers paying in US dollars (PayPal through Razorpay, which cannot charge again by itself) buy a month or a year.
 * What matters: the server decides what is sold, one payment adds its time exactly once however often it is reported, buying the same plan again adds time after
 * the end, a refund takes back exactly the time it paid for, nothing can be "cancelled", and the end is announced before it comes.
 */

const KEY_SECRET = 'unit-test-key-secret'
const WEBHOOK_SECRET = 'unit-test-webhook-secret-0123456789'
const hmac = (secret: string, body: string) => createHmac('sha256', secret).update(body).digest('hex')
const DAY = 86_400_000

const orders = new Map<string, RzpOrder>()
const payments = new Map<string, RzpPayment>()
beforeEach(() => {
  ;(env as { RAZORPAY_INTERNATIONAL: boolean }).RAZORPAY_INTERNATIONAL = true // dollars are on for these tests (production turns them on with the PayPal link)
  vi.spyOn(razorpay, 'createOrder').mockImplementation(async (p) => {
    const o: RzpOrder = { id: `order_${rid()}`, amount: p.amount, amount_paid: 0, currency: p.currency, status: 'created', receipt: p.receipt, notes: p.notes }
    orders.set(o.id, o)
    return o
  })
  vi.spyOn(razorpay, 'fetchOrder').mockImplementation(async (id) => { const o = orders.get(id); if (!o) throw new Error('no such order'); return { ...o } })
  vi.spyOn(razorpay, 'fetchPayment').mockImplementation(async (id) => { const p = payments.get(id); if (!p) throw new Error('no such payment'); return { ...p } })
})
afterEach(() => {
  ;(env as { RAZORPAY_INTERNATIONAL: boolean }).RAZORPAY_INTERNATIONAL = false
  vi.restoreAllMocks()
})

const pay = (orderId: string, amount?: number) => {
  const o = orders.get(orderId)!
  o.status = 'paid'
  o.amount_paid = amount ?? o.amount
  const p: RzpPayment = { id: `pay_${rid()}`, amount: amount ?? o.amount, currency: o.currency, status: 'captured', method: 'wallet', created_at: Math.floor(Date.now() / 1000), order_id: o.id }
  payments.set(p.id, p)
  return { order: { ...o }, payment: p }
}
/** checkout as a visitor from the United States (no country header = dollars too) */
const checkout = async (cookie: string, planId: string, interval: 'month' | 'year') =>
  app.request('/api/v1/billing/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie, 'x-debug-country': 'US' }, body: JSON.stringify({ planId, interval }) })
const verify = (cookie: string, orderId: string, paymentId: string, signature?: string) =>
  api(cookie, 'POST', '/billing/purchase/verify', { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature ?? hmac(KEY_SECRET, `${orderId}|${paymentId}`) })
const webhook = (event: string, payload: object) => {
  const body = JSON.stringify({ event, payload })
  return app.request('/api/v1/webhooks/razorpay', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Razorpay-Signature': hmac(WEBHOOK_SECRET, body), 'X-Razorpay-Event-Id': `evt_${rid()}` }, body })
}
const subOf = async (userId: string) => (await db.select().from(subscription).where(eq(subscription.userId, userId)))[0]
/** buy and pay through the browser path; returns the order and payment */
const buy = async (cookie: string, planId: string, interval: 'month' | 'year') => {
  const s = (await json(await checkout(cookie, planId, interval))).data
  const paid = pay(s.orderId)
  const r = await verify(cookie, s.orderId, paid.payment.id)
  expect(r.status, JSON.stringify(await r.clone().json())).toBe(200)
  return { session: s, ...paid }
}
const near = (a: Date, b: Date) => Math.abs(a.getTime() - b.getTime()) < 60_000

describe('what is sold to whom', () => {
  it('dollars are sold once, rupees by subscription', () => {
    expect(soldOnce('USD')).toBe(true)
    expect(soldOnce('INR')).toBe(false)
  })

  it('a dollar checkout is a one-off order for the price in the table, whatever the browser sends', async () => {
    const u = await signUp('once-order')
    const r = await app.request('/api/v1/billing/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: u.cookie, 'x-debug-country': 'US' }, body: JSON.stringify({ planId: 'pro', interval: 'month', amount: 1, currency: 'INR' }) })
    expect(r.status).toBe(200)
    const s = (await json(r)).data
    expect(s).toMatchObject({ mode: 'once', planName: 'Pro', interval: 'month', amountMinor: 1000, currency: 'USD' })
    expect(orders.get(s.orderId)).toMatchObject({ amount: 1000, currency: 'USD' })
    // a double click hands back the same unpaid order
    const again = (await json(await checkout(u.cookie, 'pro', 'month'))).data
    expect(again.orderId).toBe(s.orderId)
  })

  it('dollars stay off until international payments are switched on', async () => {
    ;(env as { RAZORPAY_INTERNATIONAL: boolean }).RAZORPAY_INTERNATIONAL = false
    const u = await signUp('once-off')
    const r = await checkout(u.cookie, 'pro', 'month')
    expect(r.status).toBe(400)
    expect((await json(r)).error.code).toBe('CURRENCY_UNAVAILABLE')
  })
})

describe('paying', () => {
  it('starts the plan for one month; the browser and the webhook together add the time once, record one payment and send one receipt', async () => {
    const u = await signUp('once-pay')
    mailOutbox.length = 0
    const { session, order, payment: p } = await buy(u.cookie, 'pro', 'month')
    await webhook('order.paid', { order: { entity: order }, payment: { entity: p } })
    await webhook('payment.captured', { payment: { entity: p } })
    const sub = (await subOf(u.id))!
    expect(sub).toMatchObject({ planId: 'pro', provider: 'razorpay_once', status: 'active', cancelAtPeriodEnd: true, interval: 'month', currency: 'USD' })
    expect(near(sub.currentPeriodEnd, addMonthsUtc(sub.currentPeriodStart, 1))).toBe(true)
    expect((await getEntitlements(u.id)).plan.id).toBe('pro')
    expect((await db.select().from(payment).where(eq(payment.providerPaymentId, p.id))).length).toBe(1)
    const [row] = await db.select().from(planPurchase).where(eq(planPurchase.id, session.purchaseId))
    expect(row).toMatchObject({ status: 'paid', providerPaymentId: p.id })
    const receipts = mailOutbox.filter((m) => /Payment received/.test(m.subject))
    expect(receipts.length).toBe(1)
    expect(receipts[0]!.text).toMatch(/1 month, paid once \(does not renew by itself\)/)
  })

  it('refuses a forged signature, another person\'s order and an underpaid order', async () => {
    const a = await signUp('once-a'), b = await signUp('once-b')
    const s = (await json(await checkout(a.cookie, 'gold', 'month'))).data
    const paid = pay(s.orderId)
    expect((await verify(a.cookie, s.orderId, paid.payment.id, 'f'.repeat(64))).status).toBe(400)
    expect((await verify(b.cookie, s.orderId, paid.payment.id)).status).toBe(400)
    expect((await subOf(b.id))).toBeUndefined()

    const s2 = (await json(await checkout(b.cookie, 'gold', 'month'))).data
    const under = pay(s2.orderId, 100)
    expect((await verify(b.cookie, s2.orderId, under.payment.id)).status).toBe(400)
    expect((await getEntitlements(b.id)).plan.id).toBe('starter')
  })

  it('buying the same plan again adds the time after the current end; a different plan starts now', async () => {
    const u = await signUp('once-extend')
    await buy(u.cookie, 'pro', 'month')
    const first = (await subOf(u.id))!
    await buy(u.cookie, 'pro', 'year')
    const extended = (await subOf(u.id))!
    expect(extended.currentPeriodStart.getTime()).toBe(first.currentPeriodStart.getTime()) // same running plan, credits keep their months
    expect(near(extended.currentPeriodEnd, addMonthsUtc(first.currentPeriodEnd, 12))).toBe(true)

    await buy(u.cookie, 'premium', 'month')
    const switched = (await subOf(u.id))!
    expect(switched.planId).toBe('premium')
    expect(near(switched.currentPeriodEnd, addMonthsUtc(new Date(), 1))).toBe(true)
  })

  it('is refused while a subscription that renews by itself is running (that person would pay twice)', async () => {
    const u = await signUp('once-subscribed')
    const now = new Date()
    await db.insert(subscription).values({ id: rid(), userId: u.id, planId: 'pro', status: 'active', currency: 'INR', interval: 'month', currentPeriodStart: now, currentPeriodEnd: new Date(now.getTime() + 20 * DAY), provider: 'razorpay', providerRef: `sub_${rid()}` })
    const r = await checkout(u.cookie, 'gold', 'month')
    expect(r.status).toBe(409)
    expect((await json(r)).error.code).toBe('ALREADY_SUBSCRIBED')
  })

  it('has nothing to cancel: it simply ends', async () => {
    const u = await signUp('once-cancel')
    await buy(u.cookie, 'pro', 'month')
    const r = await api(u.cookie, 'POST', '/billing/cancel')
    expect(r.status).toBe(409)
    expect((await json(r)).error.code).toBe('NOTHING_TO_CANCEL')
  })
})

describe('credits', () => {
  it('renew every month of the paid time, also past twelve months when the plan was extended', () => {
    const start = new Date('2026-01-10T00:00:00Z')
    const sub = { currentPeriodStart: start, currentPeriodEnd: addMonthsUtc(start, 13), interval: 'month', provider: 'razorpay_once' }
    const feb = periodFor(sub, new Date('2026-02-15T00:00:00Z'))
    expect(feb.start.toISOString()).toBe('2026-02-10T00:00:00.000Z')
    const month13 = periodFor(sub, new Date('2027-01-20T00:00:00Z'))
    expect(month13.start.toISOString()).toBe('2027-01-10T00:00:00.000Z')
    expect(month13.end.toISOString()).toBe('2027-02-10T00:00:00.000Z')
    expect(new Set([feb.key, month13.key]).size).toBe(2)
  })

  it('a monthly one-time plan gets the plan\'s monthly credits', async () => {
    const u = await signUp('once-credits')
    await buy(u.cookie, 'gold', 'month')
    const e = await getEntitlements(u.id)
    expect(e.credits.balance).toBe(2000) // Gold's monthly credits (billing/seed.ts)
  })
})

describe('money coming back', () => {
  it('a refund of the running time ends the plan and takes back its credits', async () => {
    const u = await signUp('once-refund')
    const { payment: p } = await buy(u.cookie, 'pro', 'month')
    await getEntitlements(u.id) // credits granted
    mailOutbox.length = 0
    const r = await webhook('refund.processed', { refund: { entity: { id: `rfnd_${rid()}`, payment_id: p.id, amount: p.amount } } })
    expect(r.status).toBe(200)
    expect((await getEntitlements(u.id)).plan.id).toBe('starter')
    const [bal] = await db.select().from(creditBalance).where(eq(creditBalance.userId, u.id))
    expect(bal!.balance).toBeLessThanOrEqual(150) // the Pro credits went back; at most the free allowance remains
    expect(mailOutbox.filter((m) => /refund/i.test(m.subject)).length).toBe(1)
    const [row] = await db.select().from(planPurchase).where(eq(planPurchase.providerPaymentId, p.id))
    expect(row!.status).toBe('refunded')
  })

  it('a refund of an extension not started yet takes back only that time', async () => {
    const u = await signUp('once-refund-ext')
    await buy(u.cookie, 'pro', 'month')
    const before = (await subOf(u.id))!
    const { payment: ext } = await buy(u.cookie, 'pro', 'month')
    await webhook('refund.processed', { refund: { entity: { id: `rfnd_${rid()}`, payment_id: ext.id, amount: ext.amount } } })
    const after = (await subOf(u.id))!
    expect(after.status).toBe('active')
    expect(near(after.currentPeriodEnd, before.currentPeriodEnd)).toBe(true)
    expect((await getEntitlements(u.id)).plan.id).toBe('pro')
  })

  it('a partial refund keeps the plan', async () => {
    const u = await signUp('once-partial')
    const { payment: p } = await buy(u.cookie, 'pro', 'month')
    await webhook('refund.processed', { refund: { entity: { id: `rfnd_${rid()}`, payment_id: p.id, amount: 100 } } })
    expect((await getEntitlements(u.id)).plan.id).toBe('pro')
  })
})

describe('the end is announced', () => {
  it(`e-mails once, ${REMIND_DAYS_BEFORE} days before the end, and again for an extension's own end`, async () => {
    const u = await signUp('once-remind')
    await buy(u.cookie, 'pro', 'month')
    const sub = (await subOf(u.id))!
    const [{ email }] = await db.select({ email: user.email }).from(user).where(eq(user.id, u.id)) as [{ email: string }]
    // other tests' plans end around the same time and are e-mailed too: count only this person's
    const ends = (n: number) => mailOutbox.filter((m) => m.to === email && /plan ends on/.test(m.subject)).length === n
    mailOutbox.length = 0
    await remindEndingPlans(new Date(sub.currentPeriodEnd.getTime() - 10 * DAY)) // too early
    expect(ends(0)).toBe(true)
    const inTime = new Date(sub.currentPeriodEnd.getTime() - 2 * DAY)
    await remindEndingPlans(inTime)
    await remindEndingPlans(inTime) // the next hourly round: not again
    expect(ends(1)).toBe(true)
    expect(mailOutbox.find((m) => m.to === email && /plan ends on/.test(m.subject))!.text).toMatch(/does not renew by itself/)

    await buy(u.cookie, 'pro', 'month') // extended: a new end, reminded when it comes
    const later = (await subOf(u.id))!
    await remindEndingPlans(new Date(later.currentPeriodEnd.getTime() - 2 * DAY))
    expect(ends(2)).toBe(true)
    const [last] = await db.select().from(planPurchase).where(and(eq(planPurchase.id, later.providerRef!)))
    expect(last!.reminderSentAt).not.toBeNull()
  })
})
