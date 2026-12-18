/**
 * PLAN CHANGES (owner decisions 2026-12-18, services/api billing/plan-change.ts), in test-payment mode (PAYMENTS_SIMULATOR=true): plans only go up; an upgrade tells the
 * person what moves over BEFORE they pay and then moves it (this month's unused credits + a yearly plan's remaining months); lower plans show no buy button on the
 * website or in the editor and the server refuses them; a cancelled plan is not sold twice; a failed upgrade payment keeps the old plan; renewal resets plan credits.
 * Skips (passes) with a note when the server is not in test-payment mode.
 */
import { API, EDITOR, WEB, expect, launch, suite } from '../lib.mjs'
import { api, person, tsx } from '../kits-lib.mjs'

export default async function () {
  const s = suite('159-plan-changes')
  const b = await launch()
  const A = await person(b, 'pchg')
  const mode = (await (await A.ctx.request.get(`${API}/api/v1/billing/subscription`)).json()).data
  if (!mode?.simulator) { console.log('  (server is not in test-payment mode: PAYMENTS_SIMULATOR is off, nothing to check)'); await b.close(); return 0 }
  const p = A.p
  const ent = async (P = A) => (await api.get(P, '/me/entitlements')).data
  const spend = (P, n, daysAgo = 0) => tsx(`scripts/qa-spend-credits.ts ${P.email} ${n} ${daysAgo}`)
  /** buys through the real checkout + the test payment window's answer + the real /billing/verify */
  async function buy(P, planId, interval, outcome = 'success') {
    const co = await api.post(P, '/billing/checkout', { planId, interval })
    if (co.status !== 200) return co
    const pay = await api.post(P, '/billing/simulator/pay', { subscriptionId: co.data.subscriptionId, outcome })
    if (pay.data?.outcome !== 'paid') return pay
    return api.post(P, '/billing/verify', { razorpay_payment_id: pay.data.razorpay_payment_id, razorpay_subscription_id: pay.data.razorpay_subscription_id, razorpay_signature: pay.data.razorpay_signature })
  }

  await s.check('Gold yearly: Pro and Gold monthly are refused by the server (no payment session is opened)', p, async () => {
    expect((await buy(A, 'gold', 'year')).status === 200, 'could not buy Gold yearly')
    const down = await api.post(A, '/billing/checkout', { planId: 'pro', interval: 'year' })
    expect(down.status === 409 && down.body?.error?.code === 'DOWNGRADE_NOT_ALLOWED', `pro: ${down.status} ${down.body?.error?.code}`)
    const monthly = await api.post(A, '/billing/checkout', { planId: 'gold', interval: 'month' })
    expect(monthly.status === 409 && monthly.body?.error?.code === 'DOWNGRADE_NOT_ALLOWED', `gold monthly: ${monthly.status} ${monthly.body?.error?.code}`)
  })

  await s.check('the website pricing page shows a Gold person no "Switch to Pro" button, only a line that Gold already includes it', p, async () => {
    await p.goto(`${WEB}/pricing`, { waitUntil: 'networkidle' })
    await p.locator('[data-testid="current-plan-badge"]').first().waitFor({ timeout: 20000 })
    expect(await p.getByRole('link', { name: /Switch to Pro/i }).count() === 0, 'a Switch to Pro button is still there')
    const note = await p.locator('[data-testid="plan-no-buy"]').first().innerText()
    expect(/already includes/i.test(note), `note: ${note}`)
    expect(await p.getByRole('link', { name: /Upgrade to Premium/i }).count() >= 1, 'no upgrade to Premium')
  })

  await s.check('the editor plan window: no buy button on Pro; upgrading to Premium first says what moves over (unused credits + the remaining Gold months)', p, async () => {
    spend(A, 500, 40) // the second month of the year is running; 500 of its 2,000 are used
    await p.goto(`${EDITOR}/billing`, { waitUntil: 'networkidle' })
    await p.getByRole('button', { name: /Change plan|Upgrade/ }).first().click()
    const dialog = p.getByRole('dialog', { name: 'Upgrade your plan' })
    await dialog.waitFor({ timeout: 15000 })
    await p.getByRole('button', { name: 'ANNUAL' }).click()
    await p.locator('[data-plan="pro"] [data-testid="plan-no-buy"]').waitFor({ timeout: 10000 })
    expect(await p.locator('[data-plan="pro"] button').count() === 0, 'Pro still has a button')
    await p.locator('[data-plan="premium"] button').click()
    const confirm = p.getByTestId('upgrade-confirm')
    await confirm.waitFor({ timeout: 15000 })
    const t = await confirm.innerText()
    expect(/1,500 unused Gold credits move to Premium and never expire/.test(t), `confirm: ${t}`)
    expect(/months of Gold you already paid for still arrive: \+2,000 credits each month/.test(t), `confirm: ${t}`)
    await p.getByRole('button', { name: 'Back' }).click()
  })

  await s.check('the upgrade itself: Premium starts with its own 3,700 and the 1,500 Gold credits sit in the bought pot', p, async () => {
    expect((await buy(A, 'premium', 'year')).status === 200, 'upgrade failed')
    const e = await ent()
    expect(e.plan.id === 'premium' && e.credits.bought === 1500 && e.credits.balance === 3700 + 1500, `after: ${e.plan.id} ${e.credits.balance} (bought ${e.credits.bought})`)
  })

  const B = await person(b, 'pchg2')
  await s.check('Pro monthly → Gold: unused Pro credits move; a failed payment on the next upgrade keeps Gold untouched', B.p, async () => {
    expect((await buy(B, 'pro', 'month')).status === 200, 'pro')
    spend(B, 150, 3)
    expect((await buy(B, 'gold', 'month')).status === 200, 'gold')
    let e = await ent(B)
    expect(e.plan.id === 'gold' && e.credits.bought === 1000 && e.credits.balance === 3000, `after Gold: ${e.plan.id} ${e.credits.balance} (bought ${e.credits.bought})`)
    const failed = await buy(B, 'premium', 'month', 'failure')
    expect(failed.data?.outcome === 'failed', 'payment did not fail')
    e = await ent(B)
    expect(e.plan.id === 'gold' && e.credits.balance === 3000, `after failed: ${e.plan.id} ${e.credits.balance}`)
  })

  await s.check('a cancelled plan that still runs is not sold again (no paying twice); the card says when it can be bought', B.p, async () => {
    expect((await api.post(B, '/billing/cancel')).status === 200, 'cancel')
    const again = await api.post(B, '/billing/checkout', { planId: 'gold', interval: 'month' })
    expect(again.status === 409 && again.body?.error?.code === 'PLAN_ENDING', `again: ${again.status} ${again.body?.error?.code}`)
    await B.p.goto(`${WEB}/pricing`, { waitUntil: 'networkidle' })
    await B.p.locator('[data-testid="plan-no-buy"][data-standing="ending"]').first().waitFor({ timeout: 20000 })
    expect(/subscribe again after that/i.test(await B.p.locator('[data-testid="plan-no-buy"][data-standing="ending"]').first().innerText()), 'ending note')
  })

  const C = await person(b, 'pchg3')
  await s.check('renewal: plan credits reset to the plan amount (rollover is off until the 2027 re-pricing); bought credits stay', C.p, async () => {
    expect((await buy(C, 'pro', 'month')).status === 200, 'pro')
    spend(C, 100)
    expect((await api.post(C, '/billing/simulator/renew')).status === 200, 'renew')
    const e = await ent(C)
    expect(e.credits.balance === 1150 && e.credits.bought === 0, `after renewal: ${e.credits.balance} (bought ${e.credits.bought})`)
  })

  await b.close()
  return s.done()
}
