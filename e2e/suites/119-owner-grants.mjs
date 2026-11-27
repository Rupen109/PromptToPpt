import { API, EDITOR, expect, launch, suite, uniqueEmail } from '../lib.mjs'
import { JSON_HEADERS, api, person, tsx, verifyEmail } from '../kits-lib.mjs'

/**
 * Owner dashboard → Granted plans (services/api src/billing/grants.ts, apps/editor pages/admin/sections/Grants.tsx), in a real browser:
 * the owner gives Gold to an existing account (it has it at once), gives Pro to an address with no account (it has it the moment it signs up),
 * revokes a grant (back to the free plan), and a normal customer cannot reach any of it. No AI is called; e-mails to example.com stay in the outbox.
 */
export default async function () {
  const s = suite('119-owner-grants')
  const b = await launch()
  try {
    const O = await person(b, 'grantowner')
    tsx(`scripts/make-admin.ts ${O.email}`)
    const B = await person(b, 'grantee')
    const plan = async (P) => (await api.get(P, '/me/entitlements')).data.plan.id
    const { p } = O
    const form = p.getByRole('form', { name: 'Grant a plan' })

    await s.check('the owner dashboard has "Granted plans" with a form: e-mail, plan, months, note', p, async () => {
      await p.goto(`${EDITOR}/admin/grants`, { waitUntil: 'networkidle' })
      await form.waitFor({ timeout: 20000 })
      expect(await form.getByLabel('E-mail address').count() === 1 && await form.getByLabel('Plan').count() === 1 && await form.getByLabel('For').count() === 1, 'the form is incomplete')
      const months = await form.getByLabel('For').locator('option').allInnerTexts()
      expect(months.join('|') === '1 month|3 months|6 months|12 months', `months: ${months.join('|')}`)
    })

    await s.check('granting Gold for 3 months to an existing account: they have Gold at once, and the list says Active', p, async () => {
      expect(await plan(B) === 'starter', 'the grantee did not start on the free plan')
      await form.getByLabel('E-mail address').fill(B.email)
      await form.getByLabel('Plan').selectOption('gold')
      await form.getByLabel('For').selectOption('3')
      await form.getByRole('button', { name: /Grant plan/ }).click()
      await form.getByRole('status').waitFor({ timeout: 15000 })
      expect(/now has Gold until/.test(await form.getByRole('status').innerText()), await form.getByRole('status').innerText())
      expect(await plan(B) === 'gold', `the grantee is on ${await plan(B)}`)
      const row = p.getByRole('list', { name: 'All grants' }).locator('li', { hasText: B.email })
      expect(/Active/.test(await row.innerText()) && /gold · 3 months/i.test(await row.innerText()), await row.innerText())
    })

    await s.check('granting Pro to an address with no account: it waits, and is on the account the moment that address signs up', p, async () => {
      const email = uniqueEmail('granted').toLowerCase()
      await form.getByLabel('E-mail address').fill(email)
      await form.getByLabel('Plan').selectOption('pro')
      await form.getByLabel('For').selectOption('1')
      await form.getByRole('button', { name: /Grant plan/ }).click()
      await form.getByRole('status').filter({ hasText: /no account yet/ }).waitFor({ timeout: 15000 })
      expect(/Waiting for sign-up/.test(await p.getByRole('list', { name: 'All grants' }).locator('li', { hasText: email }).innerText()), 'not shown as waiting')
      // that address signs up (and confirms its e-mail, as the server requires)
      const ctx = await b.newContext()
      const su = await ctx.request.post(`${API}/api/auth/sign-up/email`, { headers: JSON_HEADERS, data: { email, password: 'Passw0rd!qa-test', name: 'Granted' } })
      expect(su.ok(), `sign-up ${su.status()}`)
      verifyEmail(email)
      const si = await ctx.request.post(`${API}/api/auth/sign-in/email`, { headers: JSON_HEADERS, data: { email, password: 'Passw0rd!qa-test' } })
      expect(si.ok(), `sign-in ${si.status()}`)
      const ent = await (await ctx.request.get(`${API}/api/v1/me/entitlements`, { headers: JSON_HEADERS })).json()
      expect(ent.data.plan.id === 'pro', `the new account is on ${ent.data.plan.id}`)
      await ctx.close()
      await p.reload({ waitUntil: 'networkidle' })
      expect(/Active/.test(await p.getByRole('list', { name: 'All grants' }).locator('li', { hasText: email }).innerText()), 'the list did not move it to Active')
    })

    await s.check('revoking: the person is back on the free plan at once, and the list says Revoked', p, async () => {
      p.once('dialog', (d) => void d.accept())
      const row = p.getByRole('list', { name: 'All grants' }).locator('li', { hasText: B.email })
      await row.getByRole('button', { name: 'Revoke' }).click()
      await p.waitForTimeout(1200)
      expect(await plan(B) === 'starter', `still on ${await plan(B)}`)
      expect(/Revoked/.test(await p.getByRole('list', { name: 'All grants' }).locator('li', { hasText: B.email }).innerText()), 'not shown as revoked')
    })

    await s.check('a normal customer cannot list or grant plans (refused by the server, not just hidden)', B.p, async () => {
      expect((await api.get(B, '/admin/grants')).status === 403, 'a customer could list grants')
      expect((await api.post(B, '/admin/grants', { email: B.email, planId: 'premium', months: 12 })).status === 403, 'a customer could grant themselves a plan')
      expect(await plan(B) === 'starter', 'the customer changed their own plan')
    })
    await O.ctx.close(); await B.ctx.close()
  } finally { await b.close() }
  return s.done()
}
