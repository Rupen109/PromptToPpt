/**
 * "Get Gold" on the website goes STRAIGHT to the payment window (2026-12-21, owner): no second "Change plan" click, no second plan list, for a free person and for a subscriber
 * moving up. After the payment the page shows a calm "Confirming your payment" loader and then the NEW plan and credits without a reload. Uses the test payment window
 * (PAYMENTS_SIMULATOR); skips with a note when the server is not in test-payment mode.
 */
import { API, EDITOR, expect, launch, suite } from '../lib.mjs'
import { api, person } from '../kits-lib.mjs'

export default async function () {
  const s = suite('169-pay-straight-from-pricing')
  const b = await launch()
  const A = await person(b, 'pay169')
  const p = await A.ctx.newPage()
  const mode = (await (await A.ctx.request.get(`${API}/api/v1/billing/subscription`)).json()).data
  if (!mode?.simulator) { console.log('  (server is not in test-payment mode: nothing to check)'); await b.close(); return 0 }
  const test = () => p.getByRole('dialog', { name: 'Test payment' })
  const planDialog = () => p.getByRole('dialog', { name: 'Upgrade your plan' })
  const ent = async () => (await api.get(A, '/me/entitlements')).data
  const planCard = () => p.getByRole('region', { name: 'Current plan' })

  await s.check('free person: "Get Gold" (billing?plan=gold) opens the payment window with no plan list in between', p, async () => {
    await p.goto(`${EDITOR}/billing?plan=gold&interval=month`, { waitUntil: 'commit' })
    await test().waitFor({ timeout: 20000 })
    expect(await planDialog().count() === 0, 'the plan list opened first')
    expect(!/plan=/.test(p.url()), `the address still has the plan: ${p.url()}`)
  })

  await s.check('after Pay: a "Confirming your payment" loader, then Gold and its credits on screen without a reload; the loader is gone', p, async () => {
    await test().getByRole('button', { name: /Pay \(test\)/ }).click()
    await planCard().getByText('Gold', { exact: false }).first().waitFor({ timeout: 30000 })
    await p.getByText('Payment successful — your plan is active.').waitFor({ timeout: 15000 })
    await p.getByTestId('payment-overlay').waitFor({ state: 'detached', timeout: 15000 })
    const e = await ent()
    expect(e.plan.id === 'gold', `plan ${e.plan.id}`)
    const shown = await p.locator('body').innerText()
    expect(shown.includes(e.credits.balance.toLocaleString()) || shown.includes(String(e.credits.balance)), `the credits (${e.credits.balance}) are not on the page`)
  })

  await s.check('a subscriber moving up: "Get Premium" (billing?plan=premium) also goes straight to the window and the page ends on Premium', p, async () => {
    await p.goto(`${EDITOR}/billing?plan=premium&interval=month`, { waitUntil: 'commit' })
    await test().waitFor({ timeout: 20000 })
    expect(await planDialog().count() === 0, 'the plan list opened first')
    await test().getByRole('button', { name: /Pay \(test\)/ }).click()
    await planCard().getByText('Premium', { exact: false }).first().waitFor({ timeout: 30000 })
    expect((await ent()).plan.id === 'premium', 'not on Premium')
    await p.getByTestId('payment-overlay').waitFor({ state: 'detached', timeout: 15000 })
  })

  await s.check('a lower plan (billing?plan=pro while on Premium): no window, no plan list, the reason is said and the loader is not left behind', p, async () => {
    await p.goto(`${EDITOR}/billing?plan=pro&interval=month`, { waitUntil: 'commit' })
    await p.getByRole('alert').first().waitFor({ timeout: 20000 })
    expect(await test().count() === 0, 'a payment window opened for a lower plan')
    expect(await p.getByTestId('payment-overlay').count() === 0, 'the loader is stuck')
    expect((await ent()).plan.id === 'premium', 'the plan changed')
  })

  await b.close()
  return s.done()
}
