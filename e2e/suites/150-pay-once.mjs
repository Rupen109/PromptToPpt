/**
 * PLANS PAID ONCE in a real browser (2026-12-10): customers paying in US dollars buy a month or a year through PayPal on Razorpay, which cannot charge again by itself,
 * so there is no subscription. Proves: the plan list says "paid once" and PayPal, Get Pro charges the dollar price once, the plan starts with its credits, the billing
 * page says "paid until", nothing can be "cancelled", buying the same plan again adds time after the end, and refunds take back exactly the time they paid for.
 * Needs the API in test-payment mode with dollars (PAYMENTS_SIMULATOR=true RAZORPAY_INTERNATIONAL=true BILLING_FORCE_CURRENCY=USD); otherwise it skips with a note.
 *   E2E_WEB=http://localhost:3100 node e2e/run.mjs 150-pay-once
 */
import { API, EDITOR, expect, launch, suite } from '../lib.mjs'
import { api, person } from '../kits-lib.mjs'

export default async function () {
  const s = suite('150-pay-once')
  const b = await launch()
  const A = await person(b, 'payonce')
  const p = await A.ctx.newPage()
  const mode = (await (await A.ctx.request.get(`${API}/api/v1/billing/subscription`)).json()).data
  const plans = (await (await A.ctx.request.get(`${API}/api/v1/plans`)).json()).data
  if (!mode?.simulator || plans?.currency !== 'USD') { console.log('  (needs PAYMENTS_SIMULATOR=true and dollars: RAZORPAY_INTERNATIONAL=true BILLING_FORCE_CURRENCY=USD; nothing to check)'); await b.close(); return 0 }
  p.on('dialog', (d) => void d.accept())
  const sub = async () => (await api.get(A, '/billing/subscription')).data.subscription
  const plan = async () => (await api.get(A, '/me/entitlements')).data.plan.id
  const test = () => p.getByRole('dialog', { name: 'Test payment' })
  const openPlans = async () => { await p.goto(EDITOR + '/billing', { waitUntil: 'networkidle' }); await p.getByRole('button', { name: /Upgrade|Change plan|Add time/ }).first().click() }
  const days = (a, b) => Math.round((new Date(a) - new Date(b)) / 86_400_000)

  await s.check('the plan list sells dollars once: "Get Pro", "Paid once for 1 month", PayPal, no "renews"', p, async () => {
    await openPlans()
    await p.getByRole('button', { name: /^Get Pro$/ }).first().waitFor({ timeout: 15000 })
    const text = await p.locator('body').innerText()
    expect(/Paid once for 1 month, no auto-renewal/.test(text), 'no "paid once" price line')
    expect(/with PayPal/.test(text) && /nothing renews by itself/.test(text), 'the payment line does not say PayPal and no renewal')
    expect(!/Subscribe to Pro/.test(text), 'still offers a subscription')
  })

  await s.check('Get Pro opens the payment window for $10, paid once; Pay starts Pro for one month with its credits', p, async () => {
    await p.getByRole('button', { name: /^Get Pro$/ }).first().click()
    await test().waitFor({ timeout: 15000 })
    const t = await test().innerText()
    expect(/\$10/.test(t) && /paid once/i.test(t), `window text: ${t.slice(0, 160)}`)
    await test().getByRole('button', { name: /^Pay \(test\)/ }).click()
    await p.getByText(/You're on Pro now/).waitFor({ timeout: 15000 })
    const x = await sub()
    expect(x.provider === 'razorpay_once' && x.planId === 'pro' && x.currency === 'USD', `subscription ${JSON.stringify(x)}`)
    const d = days(x.currentPeriodEnd, Date.now())
    expect(d >= 28 && d <= 31, `paid until is ${d} days away`)
    const ent = (await api.get(A, '/me/entitlements')).data
    expect(ent.credits.balance >= 1000, `credits ${ent.credits.balance} (a Pro month is 1,150)`)
  })

  await s.check('the billing page says "Paid once · paid until …" and has no Cancel button; the server refuses a cancel', p, async () => {
    await p.goto(EDITOR + '/billing', { waitUntil: 'networkidle' })
    await p.getByText(/Paid once/).first().waitFor({ timeout: 15000 })
    expect(/paid until/i.test(await p.locator('[aria-label="Current plan"]').innerText()), 'no "paid until" date')
    expect((await p.getByRole('button', { name: /Cancel subscription/ }).count()) === 0, 'offers to cancel a plan that does not renew')
    const r = await A.ctx.request.post(`${API}/api/v1/billing/cancel`)
    expect(r.status() === 409, `cancel answered ${r.status()}`)
  })

  await s.check('"Add a month of Pro" adds the month after the current end', p, async () => {
    const before = await sub()
    await openPlans()
    await p.getByRole('button', { name: /Add a month of Pro/ }).first().click()
    await test().waitFor({ timeout: 15000 })
    await test().getByRole('button', { name: /^Pay \(test\)/ }).click()
    await test().waitFor({ state: 'detached', timeout: 15000 })
    await p.waitForTimeout(800)
    const after = await sub()
    const added = days(after.currentPeriodEnd, before.currentPeriodEnd)
    expect(added >= 28 && added <= 31, `the end moved by ${added} days`)
  })

  await s.check('refunds take back exactly what they paid for: the extension first (plan stays), then the first month (plan ends)', p, async () => {
    const extended = await sub()
    let r = await A.ctx.request.post(`${API}/api/v1/billing/simulator/refund`)
    expect(r.ok(), `refund ${r.status()}`)
    const afterOne = await sub()
    expect(afterOne && (await plan()) === 'pro', 'the plan ended on the extension refund')
    const back = days(extended.currentPeriodEnd, afterOne.currentPeriodEnd)
    expect(back >= 28 && back <= 31, `the end moved back ${back} days`)
    r = await A.ctx.request.post(`${API}/api/v1/billing/simulator/refund`)
    expect(r.ok(), `second refund ${r.status()}`)
    expect((await plan()) === 'starter', 'the plan did not end on the refund of the running month')
  })

  await b.close()
  return s.done()
}
