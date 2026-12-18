import { EDITOR, WEB, expect, launch, suite } from '../lib.mjs'
import { person } from '../kits-lib.mjs'

/**
 * "Current plan" everywhere plans are shown (planStanding in packages/api-client src/plans.ts), in a real browser:
 * the website's pricing cards and the editor's upgrade window mark the plan the person has, never offer it again, and turn the other cards into
 * upgrade / switch; a signed-out visitor sees the usual offer. No AI is called; the plan is set with the QA script (no payment).
 */
export default async function () {
  const s = suite('120-current-plan')
  const b = await launch()
  try {
    const A = await person(b, 'curplan', 'gold') // Gold, billed monthly
    const { p } = A
    const card = (name) => p.getByRole('region', { name: 'Pricing plans' }).locator('h3', { hasText: new RegExp(`^${name}$`) }).locator('xpath=ancestor::*[contains(@class,"flex-col")][1]')

    await s.check('website pricing: Gold is marked "Current plan" with its renewal date and a Manage link; Premium says upgrade and Pro is not offered', p, async () => {
      await p.goto(`${WEB}/pricing`, { waitUntil: 'networkidle' })
      await p.getByTestId('current-plan-badge').waitFor({ timeout: 20000 })
      const gold = card('Gold')
      expect(await gold.getByTestId('current-plan-badge').count() === 1, 'the badge is not on the Gold card')
      expect(/Renews \d/.test(await gold.innerText()), await gold.innerText())
      const manage = gold.getByRole('link', { name: 'Manage your plan' })
      expect((await manage.getAttribute('href')) === `${EDITOR}/billing`, `manage link: ${await manage.getAttribute('href')}`)
      // plans only go up (owner 2026-12-18): Pro is never offered to a Gold person, its card says Gold already includes it (suite 159 has the full rules)
      expect(await card('Pro').getByRole('link').count() === 0 && /already includes/i.test(await card('Pro').innerText()), 'Pro is still offered to a Gold person')
      expect(await card('Premium').getByRole('link', { name: 'Upgrade to Premium' }).count() === 1, 'Premium is not offered as an upgrade')
      expect(await p.getByTestId('current-plan-badge').count() === 1, 'more than one card is marked current')
    })

    await s.check('website pricing, Annual: Gold becomes "Switch to annual billing" (their plan, other billing period), not a new plan', p, async () => {
      await p.getByRole('button', { name: 'Annual' }).click()
      const gold = card('Gold')
      expect(await gold.getByRole('link', { name: 'Switch to annual billing' }).count() === 1, await gold.innerText())
      expect(/Your plan, billed monthly now/.test(await gold.innerText()), 'no note that this is their plan')
      expect(await p.getByTestId('current-plan-badge').count() === 0, 'annual Gold is marked as current')
    })

    await s.check('editor upgrade window: Gold is "Current plan", its button cannot buy it again; Premium is an upgrade', p, async () => {
      await p.goto(`${EDITOR}/billing`, { waitUntil: 'networkidle' })
      await p.getByRole('button', { name: 'Change plan' }).click()
      const dlg = p.getByRole('dialog', { name: 'Upgrade your plan' })
      const gold = dlg.locator('[data-plan="gold"]')
      await gold.waitFor({ timeout: 15000 })
      await p.waitForFunction(() => document.querySelector('[data-plan="gold"]')?.getAttribute('data-standing') === 'current', null, { timeout: 15000 })
      expect(/Current plan/.test(await gold.innerText()) && /Renews \d/.test(await gold.innerText()), await gold.innerText())
      const own = gold.getByRole('button', { name: 'Your current plan' })
      expect(await own.isDisabled(), 'the current plan can be bought again')
      expect(await dlg.locator('[data-plan="premium"]').getByRole('button', { name: 'Upgrade to Premium' }).count() === 1, 'Premium is not an upgrade')
      expect(await dlg.locator('[data-plan="pro"]').getByRole('button').count() === 0 && await dlg.locator('[data-plan="pro"] [data-testid="plan-no-buy"]').count() === 1, 'Pro is still offered to a Gold person')
    })

    await s.check('signed out: no "Current plan" anywhere, the usual "Get Gold"', p, async () => {
      const ctx = await b.newContext()
      const q = await ctx.newPage()
      await q.goto(`${WEB}/pricing`, { waitUntil: 'networkidle' })
      await q.getByRole('link', { name: 'Get Gold' }).first().waitFor({ timeout: 20000 })
      expect(await q.getByTestId('current-plan-badge').count() === 0, 'a signed-out visitor sees a current plan')
      await ctx.close()
    })
    await A.ctx.close()
  } finally { await b.close() }
  return s.done()
}
