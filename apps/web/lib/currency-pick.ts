/**
 * Which currency the visitor sees, decided BEFORE the first paint (owner, 2026-12-11: the pricing jumped from dollars to rupees on every load).
 *
 * The pages are built once and cached, and our server is in Sydney, so the plan list they are built with is in dollars; the visitor's own currency (India:
 * rupees) only arrives when the browser asks the API. Rather than draw dollars and then switch, every price is in the page in BOTH currencies
 * (components/sections/PricingCards.tsx) and this choice, made by a tiny script in <head> (app/layout.tsx), shows one of them from the first frame:
 *  1. what the API said for this browser last time (stored by PricingCards when its answer arrives), else
 *  2. on a first visit, the device's time zone: India's (Asia/Kolkata, or the older name Asia/Calcutta) means rupees, anything else dollars.
 * The API's answer always wins: if it differs from the guess (a VPN, a traveller), the page switches once and remembers. What is CHARGED is decided by the
 * server at checkout, never by this choice.
 */
export const CURRENCY_KEY = 'sd:currency'
export type ShownCurrency = 'INR' | 'USD'

/** the <head> script: sets <html data-cur="INR|USD"> before anything is drawn */
export const CURRENCY_PICK_SCRIPT = `try{var c=localStorage.getItem('${CURRENCY_KEY}');if(c!=='INR'&&c!=='USD'){var z=Intl.DateTimeFormat().resolvedOptions().timeZone||'';c=/^Asia\\/(Kolkata|Calcutta)$/.test(z)?'INR':'USD'}document.documentElement.dataset.cur=c}catch(e){}`

/** the API's answer arrived: show that currency and remember it for this browser's next visit */
export function confirmCurrency(c: ShownCurrency): void {
  try { localStorage.setItem(CURRENCY_KEY, c) } catch { /* private mode: the time-zone guess is used next time */ }
  document.documentElement.dataset.cur = c
}
