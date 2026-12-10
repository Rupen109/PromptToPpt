/**
 * How a customer can pay: written ONCE here and used by the pricing cards, /pricing/india and the FAQ, so the pages cannot disagree (SEO audit #23, 2026-12-10).
 * India (rupees): the owner confirmed on 2026-12-10 that UPI AutoPay is enabled for plans and working, with cards and net banking. Payments go through Razorpay; we never see
 * or store card details.
 */
export const PAY_METHODS_INR = 'UPI (including UPI AutoPay for plans), cards or net banking'
/** US dollars are paid through PayPal on Razorpay, as a month or a year paid once (validation soldOnce; services/api billing/once.ts) */
export const PAY_METHODS_INTL = 'PayPal'

/**
 * Whether dollar prices are sold today. NO on 2026-12-10: production runs with BILLING_FORCE_CURRENCY=INR until the owner's PayPal account is linked in Razorpay
 * (docs/BILLING.md "Dollars through PayPal"). Set it to true in the same release that removes the forced INR, so the FAQ starts naming PayPal and one-time plans.
 */
export const SELLS_USD = false

/** the sentence under the pricing cards for the currency the API says is shown (the API decides; INR everywhere today) */
export const payLine = (currency: string): string => `Pay with ${currency === 'INR' ? PAY_METHODS_INR : PAY_METHODS_INTL}.`

/** the FAQ answer (the FAQ is the same for every visitor) */
export const PAY_FAQ_ANSWER = SELLS_USD
  ? `Payments are handled securely by Razorpay. In rupees you can pay with ${PAY_METHODS_INR}, and plans renew until you cancel; in US dollars you pay with ${PAY_METHODS_INTL}, once for a month or a year, and nothing renews by itself. We never see or store your card details.`
  : `Payments are handled securely by Razorpay, in Indian rupees, with ${PAY_METHODS_INR}. We never see or store your card details.`
