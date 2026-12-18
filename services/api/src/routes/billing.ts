import { bodyLimit } from 'hono/body-limit'
import { Hono } from 'hono'
import { zValidator } from '../lib/validate.ts'
import { eq } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { z } from 'zod'
import { paidPlanIdSchema, planIdSchema, type Currency, type PlanView } from '@prompttoppt/validation'
import { getEntitlements } from '../billing/entitlements.ts'
import { razorpayEnabled, razorpayTestMode } from '../billing/razorpay.ts'
import { simulatorEnabled } from '../billing/simulator.ts'
import { testPay, testPayOrder, testRefund, testRenew } from '../billing/test-payments.ts'
import { cancelAtPeriodEnd, confirmCheckout, handleWebhook, startCheckout, subscriptionSummary } from '../billing/subscriptions.ts'
import { confirmTopUp, startTopUp, topUpHistory, topUpOffer } from '../billing/top-ups.ts'
import { db } from '../db/index.ts'
import { plan, planPrice, subscription } from '../db/schema.ts'
import { env } from '../env.ts'
import { audit, ipOf } from '../lib/audit.ts'
import { visitorCountry } from '../lib/country.ts'
import { alertOwner } from '../alerts/owner-alerts.ts'
import { byUser, rateLimit } from '../middleware/rate-limit.ts'
import { requireAuth, type AppEnv } from '../middleware/session.ts'
import { confirmPurchase, startPurchase } from '../billing/once.ts'
import { soldOnce } from '../billing/providers.ts'
import { assertPlanChange, previewPlanChange } from '../billing/plan-change.ts'

export const billing = new Hono<AppEnv>()

/**
 * Country → billing currency, from a header our own edge sets (CloudFront-Viewer-Country / Cloudflare), never from
 * the client. In development only, `x-debug-country` lets us preview India pricing locally.
 * Payment authorisation must re-derive this server-side; this only decides what the pricing page displays.
 */
export function detectCurrency(headers: Headers): { country: string | null; currency: Currency } {
  const country = visitorCountry(headers)
  return { country, currency: env.BILLING_FORCE_CURRENCY ?? (country === 'IN' ? 'INR' : 'USD') }
}

/** The public plan list with the prices of ONE currency (what a page displays; checkout always re-derives the currency from the real visitor). */
async function plansIn(currency: Currency): Promise<PlanView[]> {
  const [plans, prices] = await Promise.all([db.select().from(plan).where(eq(plan.isActive, true)).orderBy(plan.sortOrder), db.select().from(planPrice).where(eq(planPrice.isActive, true))])
  return plans.map((p) => ({
    id: p.id as PlanView['id'], name: p.name, monthlyCredits: p.monthlyCredits, maxSlides: p.maxSlides,
    maxPresentationsPerMonth: p.maxPresentationsPerMonth, maxImagesPerPresentation: p.maxImagesPerPresentation, maxImagesPerMonth: p.maxImagesPerMonth, features: p.features,
    prices: prices.filter((x) => x.planId === p.id && x.currency === currency).sort((a, b) => (a.interval === 'month' ? -1 : 1) - (b.interval === 'month' ? -1 : 1)).map((x) => ({ interval: x.interval as 'month' | 'year', amountMinor: x.amountMinor, currency })),
  }))
}

billing.get('/plans', async (c) => {
  const { currency, country } = detectCurrency(c.req.raw.headers)
  const data = await plansIn(currency)
  c.header('Cache-Control', 'public, max-age=60, s-maxage=300')
  c.header('Vary', 'CloudFront-Viewer-Country, CF-IPCountry')
  return c.json({ success: true, data: { currency, country, plans: data } })
})

/**
 * The same list in Indian rupees whoever asks, for the website's "pricing in India" page (search engines and visitors from elsewhere read it too). It is a fixed path, not a
 * query option: the answer never varies by who asks, so it caches cleanly, and the plain /plans keeps ignoring any currency a client sends. It only DISPLAYS rupees: what a
 * person is charged is decided at checkout from where they really are.
 */
billing.get('/plans/inr', async (c) => {
  c.header('Cache-Control', 'public, max-age=60, s-maxage=300')
  return c.json({ success: true, data: { currency: 'INR' as const, country: null, plans: await plansIn('INR') } })
})

/**
 * The same list in US dollars whoever asks. With /plans/inr it lets the website put BOTH prices in its pages at build time, so the browser shows the visitor's
 * currency from the first frame instead of drawing dollars (the server's own country, Sydney) and then switching to rupees (components/sections/PricingCards.tsx).
 */
billing.get('/plans/usd', async (c) => {
  c.header('Cache-Control', 'public, max-age=60, s-maxage=300')
  return c.json({ success: true, data: { currency: 'USD' as const, country: null, plans: await plansIn('USD') } })
})

billing.get('/me/entitlements', requireAuth, async (c) => {
  const { period: _period, ...ent } = await getEntitlements(c.get('session')!.user.id)
  return c.json({ success: true, data: ent })
})

// ─── payments (Razorpay) ────────────────────────────────────────────────────

/** Starts a checkout. Plan price and currency are resolved server-side; the browser only names plan + interval. */
billing.post('/billing/checkout', requireAuth, rateLimit({ windowMs: 60_000, max: 10, key: byUser('checkout') }), zValidator('json', z.object({ planId: paidPlanIdSchema, interval: z.enum(['month', 'year']) })), async (c) => {
  const { user } = c.get('session')!
  const { planId, interval } = c.req.valid('json')
  const { currency } = detectCurrency(c.req.raw.headers)
  // plans only go UP (owner 2026-12-18): a downgrade, the plan they already have, or buying again a cancelled plan that still runs is refused before any payment session exists
  await assertPlanChange(user.id, planId, interval)
  // the server decides how the plan is sold: a subscription that renews by itself (rupees), or a month/year paid once (US dollars, paid through PayPal: billing/once.ts)
  const session = soldOnce(currency) ? await startPurchase(user.id, planId, interval, currency) : { mode: 'subscription' as const, ...(await startCheckout(user.id, planId, interval, currency)) }
  return c.json({ success: true, data: { ...session, prefill: { name: user.name ?? '', email: user.email } } })
})

/** What buying this plan would be (upgrade, new, …) and what an upgrade carries over, for the sentence the plan window shows BEFORE the person pays. Read-only. */
billing.get('/billing/change-preview', requireAuth, zValidator('query', z.object({ planId: paidPlanIdSchema, interval: z.enum(['month', 'year']) })), async (c) => {
  const { planId, interval } = c.req.valid('query')
  return c.json({ success: true, data: await previewPlanChange(c.get('session')!.user.id, planId, interval) })
})

/** A plan paid once finished in the browser: verify the signature, then start (or extend) the plan. (The webhook does the same independently.) */
billing.post(
  '/billing/purchase/verify', requireAuth, rateLimit({ windowMs: 60_000, max: 20, key: byUser('purchase-verify') }),
  zValidator('json', z.object({ razorpay_order_id: z.string().min(5).max(64), razorpay_payment_id: z.string().min(5).max(64), razorpay_signature: z.string().min(32).max(128) })),
  async (c) => {
    const b = c.req.valid('json')
    const userId = c.get('session')!.user.id
    await confirmPurchase(userId, { orderId: b.razorpay_order_id, paymentId: b.razorpay_payment_id, signature: b.razorpay_signature })
    const { period: _p, ...ent } = await getEntitlements(userId)
    return c.json({ success: true, data: ent })
  },
)

/** Checkout finished in the browser: verify Razorpay's signature, then activate. (The webhook does the same independently.) */
billing.post(
  '/billing/verify', requireAuth, rateLimit({ windowMs: 60_000, max: 20, key: byUser('verify') }),
  zValidator('json', z.object({ razorpay_payment_id: z.string().min(5).max(64), razorpay_subscription_id: z.string().min(5).max(64), razorpay_signature: z.string().min(32).max(128) })),
  async (c) => {
    const b = c.req.valid('json')
    const userId = c.get('session')!.user.id
    await confirmCheckout(userId, { paymentId: b.razorpay_payment_id, subscriptionId: b.razorpay_subscription_id, signature: b.razorpay_signature })
    const { period: _p, ...ent } = await getEntitlements(userId)
    return c.json({ success: true, data: ent })
  },
)

// ─── credit top-ups (one-off: the plan's credits again, at the plan's price) ───
/** What a top-up would give this person and cost them. Safe to call before anything is created with the provider. */
billing.get('/billing/top-up', requireAuth, async (c) =>
  c.json({ success: true, data: await topUpOffer(c.get('session')!.user.id, detectCurrency(c.req.raw.headers).currency) }))

/** Starts the one-off checkout. Credits, price and currency are decided server-side; the browser only asks for a top-up. */
billing.post('/billing/top-up/checkout', requireAuth, rateLimit({ windowMs: 60_000, max: 10, key: byUser('topup') }), async (c) => {
  const { user } = c.get('session')!
  const session = await startTopUp(user.id, detectCurrency(c.req.raw.headers).currency)
  void audit(user.id, 'billing.top_up_started', { credits: session.credits, amountMinor: session.amountMinor, currency: session.currency }, ipOf(c.req.raw.headers))
  return c.json({ success: true, data: { ...session, prefill: { name: user.name ?? '', email: user.email } } })
})

/** The one-off checkout finished in the browser: verify the signature, then add the credits. (The webhook does the same independently.) */
billing.post(
  '/billing/top-up/verify', requireAuth, rateLimit({ windowMs: 60_000, max: 20, key: byUser('topup-verify') }),
  zValidator('json', z.object({ razorpay_order_id: z.string().min(5).max(64), razorpay_payment_id: z.string().min(5).max(64), razorpay_signature: z.string().min(32).max(128) })),
  async (c) => {
    const b = c.req.valid('json')
    const userId = c.get('session')!.user.id
    await confirmTopUp(userId, { orderId: b.razorpay_order_id, paymentId: b.razorpay_payment_id, signature: b.razorpay_signature })
    const { period: _p, ...ent } = await getEntitlements(userId)
    return c.json({ success: true, data: ent })
  },
)

billing.get('/billing/subscription', requireAuth, async (c) => {
  const userId = c.get('session')!.user.id
  const [summary, topUps] = await Promise.all([subscriptionSummary(userId), topUpHistory(userId)])
  return c.json({ success: true, data: { ...summary, topUps, billingEnabled: razorpayEnabled(), testMode: razorpayTestMode(), simulator: simulatorEnabled() } })
})

billing.post('/billing/cancel', requireAuth, rateLimit({ windowMs: 60_000, max: 10, key: byUser('cancel') }), async (c) => {
  const userId = c.get('session')!.user.id
  await cancelAtPeriodEnd(userId)
  void audit(userId, 'billing.cancel_requested', {}, ipOf(c.req.raw.headers))
  return c.json({ success: true, data: await subscriptionSummary(userId) })
})

/** Razorpay → us. No session: authenticity is the HMAC of the raw body. */
billing.post('/webhooks/razorpay', bodyLimit({ maxSize: 256 * 1024, onError: (c) => c.json({ success: false, error: { code: 'TOO_LARGE', message: 'Payload too large' } }, 413) }), rateLimit({ windowMs: 60_000, max: 120 }), async (c) => {
  const { status, body } = await handleWebhook(await c.req.text(), c.req.raw.headers)
  // a call that carries Razorpay's signature header but does not verify means the webhook secret in Razorpay and ours differ: renewals, refunds and top-ups would silently not arrive. The owner is told (a bot without the header is not).
  if (status === 401 && c.req.header('x-razorpay-signature')) await alertOwner('razorpay-webhook-signature', 'Razorpay webhook calls are refused (signature does not match)', ['A call to the Razorpay webhook carried a signature that does not match our webhook secret.', 'The secret saved in the Razorpay dashboard (Webhooks) and the live secret RAZORPAY_WEBHOOK_SECRET must be the same value. Until they are, renewals, refunds, chargebacks and top-ups do not update accounts.'], 6 * 3600_000)
  return c.json(body, status)
})

// ─── test payments (PAYMENTS_SIMULATOR only; 404 when the flag is off, refused at start-up in production) ───
const simOnly = async (c: { json: (b: unknown, s: 404) => Response }, next: () => Promise<void>) => (simulatorEnabled() ? next() : c.json({ success: false, error: { code: 'NOT_FOUND', message: 'Not found' } }, 404))
billing.post('/billing/simulator/pay', simOnly, requireAuth, rateLimit({ windowMs: 60_000, max: 30, key: byUser('sim-pay') }), zValidator('json', z.object({ subscriptionId: z.string().min(5).max(64), outcome: z.enum(['success', 'failure']) })), async (c) => {
  const b = c.req.valid('json')
  return c.json({ success: true, data: await testPay(c.get('session')!.user.id, b.subscriptionId, b.outcome) })
})
billing.post('/billing/simulator/pay-order', simOnly, requireAuth, rateLimit({ windowMs: 60_000, max: 30, key: byUser('sim-pay-order') }), zValidator('json', z.object({ orderId: z.string().min(5).max(64), outcome: z.enum(['success', 'failure']) })), async (c) => {
  const b = c.req.valid('json')
  return c.json({ success: true, data: await testPayOrder(c.get('session')!.user.id, b.orderId, b.outcome) })
})
billing.post('/billing/simulator/renew', simOnly, requireAuth, rateLimit({ windowMs: 60_000, max: 30, key: byUser('sim-renew') }), async (c) => {
  const userId = c.get('session')!.user.id
  await testRenew(userId)
  const { period: _p, ...ent } = await getEntitlements(userId)
  return c.json({ success: true, data: ent })
})
billing.post('/billing/simulator/refund', simOnly, requireAuth, rateLimit({ windowMs: 60_000, max: 30, key: byUser('sim-refund') }), async (c) => {
  const userId = c.get('session')!.user.id
  await testRefund(userId)
  const { period: _p, ...ent } = await getEntitlements(userId)
  return c.json({ success: true, data: ent })
})

// NOTE: there is intentionally no 'set my plan' endpoint. Plans change only through verified payment webhooks (or the admin-run QA scripts).
