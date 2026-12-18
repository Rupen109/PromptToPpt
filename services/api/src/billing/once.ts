import { and, desc, eq, gt, inArray, isNull, lte, sql } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import type { Currency, PaidPlanId } from '@prompttoppt/validation'
import { db } from '../db/index.ts'
import { plan, planPrice, planPurchase, subscription, user } from '../db/schema.ts'
import { env } from '../env.ts'
import { audit } from '../lib/audit.ts'
import * as mail from '../lib/email-templates.ts'
import { sendMail } from '../lib/mailer.ts'
import { clawbackPlanCredits, creditPots } from './credits.ts'
import { addMonthsUtc } from './entitlements.ts'
import { BillingError } from './errors.ts'
import { ONCE_PROVIDER } from './providers.ts'
import { razorpay, razorpayEnabled, razorpayTestMode, RazorpayApiError, verifyOrderSignature, type RzpOrder, type RzpPayment } from './razorpay.ts'
import { SIM_KEY_ID, simulatorEnabled } from './simulator.ts'
import { priceId, recordPayment } from './subscriptions.ts'

/**
 * PLANS PAID ONCE — a month or a year of Pro, Gold or Premium, bought with one payment and never charged again (owner decision 2026-12-10).
 *
 * Why: customers abroad pay in US dollars through PayPal on Razorpay (the owner is not a registered business, and Razorpay sends unregistered sellers to PayPal
 * for international payments), and Razorpay subscriptions cannot charge PayPal again. So these customers buy time, not a subscription.
 *  · The browser only names the plan and month/year. Price and currency come from `plan_price` here, and are written down before anyone pays.
 *  · While it runs, the person's `subscription` row is provider 'razorpay_once' with the paid end date: every plan gate, limit and credit grant already reads that
 *    row. Credits renew every month of the paid time (entitlements.ts periodFor), the same as a yearly plan.
 *  · Buying the SAME plan again adds the time after the current end (nothing is lost by extending early). A HIGHER plan starts now and replaces the current one;
 *    the old plan's unused credits and remaining months move over (billing/plan-change.ts). A lower plan is refused before any order is made.
 *  · It never replaces a running subscription that renews by itself: that person would be paying twice.
 *  · A few days before the end the person is e-mailed (remindEndingPlans), because nothing renews by itself.
 *  · A full refund or a dispute takes back the time that payment bought (and the plan's credits, if it was the running time).
 */

/** An unpaid order is handed out again for this long, so a double click does not create two orders with the provider. */
const ORDER_REUSE_MS = 15 * 60_000
const LIVE = ['active', 'trialing', 'past_due']
type Interval = 'month' | 'year'
const span = (from: Date, interval: string) => addMonthsUtc(from, interval === 'year' ? 12 : 1)

export interface PurchaseSession {
  mode: 'once'
  keyId: string
  orderId: string
  purchaseId: string
  planName: string
  interval: Interval
  amountMinor: number
  currency: Currency
  testMode: boolean
  /** true = the browser shows OUR test payment window (PAYMENTS_SIMULATOR), not Razorpay's */
  simulated: boolean
}

/** Creates the one-off order the browser will pay for. Plan, time, price and currency are decided here and written down before anyone pays. */
export async function startPurchase(userId: string, planId: PaidPlanId, interval: Interval, currency: Currency, now = new Date()): Promise<PurchaseSession> {
  if (!razorpayEnabled()) throw new BillingError('BILLING_DISABLED', 'Payments are not configured yet.', 503)
  if (currency === 'USD' && !env.RAZORPAY_INTERNATIONAL) throw new BillingError('CURRENCY_UNAVAILABLE', 'International (USD) payments are not available yet. Please check back soon.', 400)
  const [sub] = await db.select().from(subscription).where(eq(subscription.userId, userId))
  if (sub && sub.provider === 'razorpay' && LIVE.includes(sub.status) && sub.currentPeriodEnd > now && !sub.cancelAtPeriodEnd) {
    throw new BillingError('ALREADY_SUBSCRIBED', 'You already have a plan that renews automatically. Cancel its renewal first, or buy when it has ended.', 409)
  }
  const [price] = await db.select().from(planPrice).where(and(eq(planPrice.id, priceId(planId, currency, interval)), eq(planPrice.isActive, true)))
  const [p] = await db.select().from(plan).where(eq(plan.id, planId))
  if (!price || !p || price.amountMinor <= 0) throw new BillingError('PLAN_UNAVAILABLE', 'That plan is not available to buy.', 400)

  try {
    // one payment window per person at a time: a double click (or two tabs, or two servers) is handed the order the first click opened
    return await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`purchase:${userId}`}))`)
      const [recent] = await tx.select().from(planPurchase)
        .where(and(eq(planPurchase.userId, userId), eq(planPurchase.status, 'created'), eq(planPurchase.planId, planId), eq(planPurchase.interval, interval), eq(planPurchase.amountMinor, price.amountMinor), eq(planPurchase.currency, currency), gt(planPurchase.createdAt, new Date(now.getTime() - ORDER_REUSE_MS))))
        .orderBy(desc(planPurchase.createdAt))
      if (recent) {
        const known = await razorpay.fetchOrder(recent.providerOrderId).catch(() => null)
        if (known && known.status !== 'paid') return session(recent.id, known.id, p.name, interval, price.amountMinor, currency)
      }
      const id = nanoid()
      const order = await razorpay.createOrder({
        amount: price.amountMinor, currency, receipt: `plan_${id}`,
        notes: { kind: 'plan_purchase', purchaseId: id, userId, planId, interval, currency },
      })
      await tx.insert(planPurchase).values({ id, userId, planId, interval, amountMinor: price.amountMinor, currency, provider: 'razorpay', providerOrderId: order.id, status: 'created' })
      return session(id, order.id, p.name, interval, price.amountMinor, currency)
    })
  } catch (e) {
    if (e instanceof RazorpayApiError) throw new BillingError('PROVIDER_ERROR', `The payment provider refused the request: ${e.message}`, 502)
    throw e
  }
}

const session = (purchaseId: string, orderId: string, planName: string, interval: Interval, amountMinor: number, currency: Currency): PurchaseSession => ({
  mode: 'once', keyId: simulatorEnabled() ? SIM_KEY_ID : env.RAZORPAY_KEY_ID!, orderId, purchaseId, planName, interval, amountMinor, currency,
  testMode: razorpayTestMode(), simulated: simulatorEnabled(),
})

/**
 * Applies a purchase that is really paid for. Idempotent: the row moves `created` → `paid` once, inside a transaction that also moves the plan's end date, so the
 * browser's confirmation and the webhook can both arrive (in any order, at the same time) and the time is added exactly once.
 * What is applied is what we wrote down when the order was made, never a number from the browser or from the provider's notes.
 */
export async function grantPurchase(order: RzpOrder, pay: RzpPayment | null, opts: { paymentId?: string; now?: Date } = {}): Promise<'granted' | 'ignored'> {
  const now = opts.now ?? new Date()
  const [row] = await db.select().from(planPurchase).where(and(eq(planPurchase.provider, 'razorpay'), eq(planPurchase.providerOrderId, order.id)))
  if (!row) return 'ignored' // not a plan purchase (a credit top-up, or an order this server did not create)
  if (order.status !== 'paid' && pay?.status !== 'captured') return 'ignored' // not money yet
  if ((order.amount_paid ?? pay?.amount ?? 0) < row.amountMinor) return 'ignored' // paid less than the order: never grant

  if (row.status === 'created') {
    // a DIFFERENT plan replacing a running one is an upgrade (the server refuses the rest): its unused credits and remaining months move over first, before the new
    // plan's period resets the balance (billing/plan-change.ts). Idempotent, so the webhook and the browser's confirmation can both get here.
    const [cur] = await db.select().from(subscription).where(eq(subscription.userId, row.userId))
    if (cur && !(cur.provider === ONCE_PROVIDER && cur.planId === row.planId)) {
      const { carryOnPlanChange } = await import('./plan-change.ts')
      await carryOnPlanChange(row.userId, cur, row.id, now)
    }
  }
  const applied = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`purchase:${row.userId}`}))`)
    const [fresh] = await tx.select().from(planPurchase).where(eq(planPurchase.id, row.id)).for('update')
    if (!fresh || fresh.status !== 'created') return null // already applied (or refunded) by the other path
    const [sub] = await tx.select().from(subscription).where(eq(subscription.userId, row.userId)).for('update')
    const running = sub && LIVE.includes(sub.status) && sub.currentPeriodEnd > now
    // the same plan bought again while it runs: the new time starts where the current one ends
    const extend = !!running && sub.provider === ONCE_PROVIDER && sub.planId === row.planId
    const coversFrom = extend ? sub.currentPeriodEnd : now
    const coversTo = span(coversFrom, row.interval)
    const fresh_ = { planId: row.planId, status: 'active', currency: row.currency, interval: row.interval, currentPeriodStart: now, currentPeriodEnd: coversTo, cancelAtPeriodEnd: true, provider: ONCE_PROVIDER, providerRef: row.id, updatedAt: now }
    if (extend) await tx.update(subscription).set({ status: 'active', currentPeriodEnd: coversTo, cancelAtPeriodEnd: true, providerRef: row.id, updatedAt: now }).where(eq(subscription.userId, row.userId))
    else if (sub) await tx.update(subscription).set(fresh_).where(eq(subscription.userId, row.userId))
    else await tx.insert(subscription).values({ id: nanoid(), userId: row.userId, ...fresh_ })
    await tx.update(planPurchase).set({ status: 'paid', providerPaymentId: pay?.id ?? opts.paymentId ?? null, paidAt: now, coversFrom, coversTo }).where(eq(planPurchase.id, row.id))
    return { extend, coversTo, replaced: running && !extend ? { planId: sub.planId, provider: sub.provider } : null }
  })
  if (pay) await recordPayment(pay, { userId: row.userId, planId: row.planId, interval: row.interval }) // the receipt e-mail goes from here, once
  if (applied) void audit(row.userId, 'billing.plan_bought_once', { purchaseId: row.id, planId: row.planId, interval: row.interval, amountMinor: row.amountMinor, currency: row.currency, extended: applied.extend, until: applied.coversTo.toISOString(), replaced: applied.replaced })
  return 'granted'
}

/** The browser reports a finished one-off checkout. The HMAC proves the provider (not the user) vouches for this order+payment pair. */
export async function confirmPurchase(userId: string, input: { orderId: string; paymentId: string; signature: string }): Promise<void> {
  if (!verifyOrderSignature(input.orderId, input.paymentId, input.signature)) throw new BillingError('PAYMENT_INVALID', 'Payment signature could not be verified.', 400)
  const [row] = await db.select().from(planPurchase).where(and(eq(planPurchase.provider, 'razorpay'), eq(planPurchase.providerOrderId, input.orderId)))
  if (!row) throw new BillingError('PAYMENT_INVALID', 'That payment is not one of ours.', 400)
  if (row.userId !== userId) throw new BillingError('PAYMENT_INVALID', 'This payment belongs to a different account.', 400)
  let order: RzpOrder
  try {
    order = await razorpay.fetchOrder(input.orderId)
  } catch (e) {
    if (e instanceof RazorpayApiError) throw new BillingError('PROVIDER_ERROR', 'Could not confirm the payment with the provider. If you were charged, your plan will start automatically.', 502)
    throw e
  }
  const pay = await razorpay.fetchPayment(input.paymentId).catch(() => null)
  if ((await grantPurchase(order, pay, { paymentId: input.paymentId })) === 'ignored') throw new BillingError('PAYMENT_INVALID', 'This payment is not complete yet. If you were charged, your plan will start automatically.', 400)
}

/**
 * A plan purchase's money came back (full refund or dispute): the time it bought is taken back.
 *  · Time not started yet (an extension): the plan's end moves back by that time.
 *  · The running time: it ends now (any later extension still counts from now), and the plan's credits for the period are taken back.
 * Returns true when the payment was a plan purchase (the caller then does nothing else with it).
 */
export async function revokePurchaseForPayment(providerPaymentId: string, kind: 'refunded' | 'disputed', now = new Date()): Promise<boolean> {
  const [row] = await db.select().from(planPurchase).where(and(eq(planPurchase.provider, 'razorpay'), eq(planPurchase.providerPaymentId, providerPaymentId)))
  if (!row) return false
  if (row.status !== 'paid' || !row.coversFrom || !row.coversTo) return true // already taken back
  const running = await db.transaction(async (tx) => {
    await tx.update(planPurchase).set({ status: kind }).where(eq(planPurchase.id, row.id))
    const [sub] = await tx.select().from(subscription).where(and(eq(subscription.userId, row.userId), eq(subscription.provider, ONCE_PROVIDER))).for('update')
    if (!sub || sub.planId !== row.planId || sub.currentPeriodEnd <= now) return false
    const length = row.coversTo!.getTime() - row.coversFrom!.getTime()
    if (row.coversFrom! > now) { // not started yet: only that time goes
      await tx.update(subscription).set({ currentPeriodEnd: new Date(Math.max(now.getTime(), sub.currentPeriodEnd.getTime() - length)), updatedAt: now }).where(eq(subscription.id, sub.id))
      return false
    }
    const later = Math.max(0, sub.currentPeriodEnd.getTime() - row.coversTo!.getTime()) // time bought by extensions after this one
    await tx.update(subscription).set(later > 0 ? { currentPeriodEnd: new Date(now.getTime() + later), updatedAt: now } : { status: 'cancelled', currentPeriodEnd: now, updatedAt: now }).where(eq(subscription.id, sub.id))
    return true
  })
  if (running) await clawbackPlanCredits(row.userId, `${kind}:${providerPaymentId}`)
  else {
    // this purchase's plan was since upgraded: only what moved over from it goes (billing/plan-change.ts); a no-op when nothing did
    const { revokeCarryFrom } = await import('./plan-change.ts')
    await revokeCarryFrom(row.userId, row.id, `${kind}:${providerPaymentId}`)
  }
  void audit(row.userId, 'billing.plan_purchase_revoked', { purchaseId: row.id, reason: kind, paymentId: providerPaymentId, runningTime: running }, null)
  return true
}

/** How many days before the end the reminder goes out. */
export const REMIND_DAYS_BEFORE = 5

/**
 * E-mails everyone whose one-time plan ends within REMIND_DAYS_BEFORE days, once per paid end date: the purchase that set the end records that it was reminded,
 * so an extension (a new purchase, a new end) is reminded again when its own end comes. Returns how many were e-mailed.
 */
export async function remindEndingPlans(now = new Date()): Promise<number> {
  const soon = new Date(now.getTime() + REMIND_DAYS_BEFORE * 86_400_000)
  const due = await db.select({ sub: subscription, u: { email: user.email, name: user.name } }).from(subscription)
    .innerJoin(user, eq(user.id, subscription.userId))
    .where(and(eq(subscription.provider, ONCE_PROVIDER), inArray(subscription.status, LIVE), gt(subscription.currentPeriodEnd, now), lte(subscription.currentPeriodEnd, soon)))
  let sent = 0
  for (const { sub, u } of due) {
    if (!sub.providerRef) continue
    // claim the reminder first (one server, one e-mail), then send
    const [claimed] = await db.update(planPurchase).set({ reminderSentAt: now })
      .where(and(eq(planPurchase.id, sub.providerRef), eq(planPurchase.status, 'paid'), isNull(planPurchase.reminderSentAt))).returning({ id: planPurchase.id })
    if (!claimed) continue
    try {
      await sendMail({ to: u.email, ...mail.planEndingSoon({ name: u.name, planId: sub.planId, endsOn: sub.currentPeriodEnd }) })
      sent++
    } catch (e) {
      await db.update(planPurchase).set({ reminderSentAt: null }).where(eq(planPurchase.id, claimed.id)) // try again on the next round
      console.error('[plan reminder]', (e as Error).message)
    }
  }
  return sent + (await remindCancelledSubscriptions(now))
}

/**
 * The same reminder for a SUBSCRIPTION whose renewal was cancelled: it ends on its own date, and its plan credits end with it (bought credits stay). Claimed per
 * ending (`end_reminder_for` = "<provider ref>:<end>"), so each ending gets one e-mail however often this runs.
 */
async function remindCancelledSubscriptions(now: Date): Promise<number> {
  const soon = new Date(now.getTime() + REMIND_DAYS_BEFORE * 86_400_000)
  const due = await db.select({ sub: subscription, u: { email: user.email, name: user.name } }).from(subscription)
    .innerJoin(user, eq(user.id, subscription.userId))
    .where(and(eq(subscription.provider, 'razorpay'), eq(subscription.cancelAtPeriodEnd, true), inArray(subscription.status, LIVE), gt(subscription.currentPeriodEnd, now), lte(subscription.currentPeriodEnd, soon)))
  let sent = 0
  for (const { sub, u } of due) {
    const tag = `${sub.providerRef ?? sub.id}:${sub.currentPeriodEnd.toISOString()}`
    const [claimed] = await db.update(subscription).set({ endReminderFor: tag })
      .where(and(eq(subscription.id, sub.id), sql`${subscription.endReminderFor} is distinct from ${tag}`)).returning({ id: subscription.id })
    if (!claimed) continue
    try {
      const pots = await creditPots(sub.userId)
      await sendMail({ to: u.email, ...mail.subscriptionEndingSoon({ name: u.name, planId: sub.planId, endsOn: sub.currentPeriodEnd, planCredits: pots.plan, boughtCredits: pots.extra }) })
      sent++
    } catch (e) {
      await db.update(subscription).set({ endReminderFor: null }).where(eq(subscription.id, sub.id)) // try again on the next round
      console.error('[plan reminder]', (e as Error).message)
    }
  }
  return sent
}

/** Checks every hour (the work is one small query); started with the API like the news desk. */
export function startPlanReminders(): () => void {
  const tick = () => void remindEndingPlans().then((n) => { if (n) console.log(`[plan reminder] e-mailed ${n}`) }).catch((e) => console.error('[plan reminder]', (e as Error).message))
  const first = setTimeout(tick, 5 * 60_000)
  const every = setInterval(tick, 60 * 60_000)
  first.unref(); every.unref()
  return () => { clearTimeout(first); clearInterval(every) }
}
