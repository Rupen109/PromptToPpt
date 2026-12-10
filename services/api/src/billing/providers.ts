/**
 * How a plan is held, as written in `subscription.provider`:
 *  · 'razorpay'       a subscription that renews by itself (cards, UPI AutoPay, net-banking mandate): customers paying in rupees.
 *  · 'razorpay_once'  a plan paid ONCE for a month or a year, no automatic renewal (billing/once.ts).
 *  · 'grant'          given by the owner without payment (billing/grants.ts).
 * Which currencies are sold once is one shared rule (packages/validation plans.ts), so the server, the editor and the website agree.
 */
export { ONCE_PROVIDER, ONE_TIME_CURRENCIES, soldOnce } from '@prompttoppt/validation'
