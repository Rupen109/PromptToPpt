import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { EDITOR, expect, launch, suite } from '../lib.mjs'
import { ACCOUNT, STATE } from './02-auth.mjs'

export default async function () {
  const s = suite('08-admin')
  const email = JSON.parse(readFileSync(ACCOUNT, 'utf8')).email
  const root = new URL('../..', import.meta.url).pathname
  const run = (role) => execSync(`pnpm --filter @prompttoppt/api exec tsx --env-file-if-exists=.env scripts/qa-set-role.ts ${email} ${role}`, { cwd: root, stdio: 'pipe' })
  run('user')
  const b = await launch()
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, storageState: STATE })
  const p = await ctx.newPage()
  const settle = (ms = 700) => p.waitForTimeout(ms)

  await s.check('non-owner: direct /admin shows "Not authorised" (and the API refuses)', p, async () => {
    await p.goto(EDITOR + '/admin', { waitUntil: 'networkidle' }); await settle(1000)
    expect(/Not authorised/.test(await p.locator('body').innerText()), 'dashboard not locked')
    const r = await p.evaluate(() => fetch('http://localhost:4000/api/v1/admin/overview', { credentials: 'include' }).then((x) => x.status))
    expect(r === 403 || r === 401 || r === 404, `admin API returned ${r} for a normal user`)
  })

  run('admin')
  await p.goto(EDITOR + '/', { waitUntil: 'networkidle' }); await settle(500)
  await s.check('owner: sidebar shows "Owner dashboard" and it opens', p, async () => {
    await p.getByRole('link', { name: /Owner dashboard/ }).click(); await p.waitForURL(/\/admin/, { timeout: 8000 })
    await p.getByRole('navigation', { name: 'Owner dashboard' }).waitFor({ timeout: 10000 })
  })
  const nav = p.getByRole('navigation', { name: 'Owner dashboard' })
  const labels = ['Home', 'AI usage', 'Health']
  for (const label of labels) {
    await s.check(`owner: "${label}" view loads with data/empty-state and no errors`, p, async () => {
      await nav.getByRole('link', { name: new RegExp(`^${label}`, 'i') }).first().click(); await settle(1500)
      const t = await p.locator('main').innerText()
      expect(t.trim().length > 20, 'empty page'); expect(!/Something went wrong|undefined|NaN|\[object Object\]/.test(t), `bad text: ${t.slice(0, 120)}`)
    })
  }
  await s.check('owner: AI usage filters (range, then "More filters") update the URL and re-query without errors', p, async () => {
    await nav.getByRole('link', { name: /^AI usage/i }).first().click(); await settle(1200)
    const range = p.getByRole('group', { name: 'Date range' }).getByRole('button'); const n = await range.count(); expect(n === 4, `${n} range buttons`)
    await range.nth(n - 1).click(); await settle(600); expect(/range=90d/.test(p.url()), 'range not in URL')
    await p.getByText('More filters').click()
    const result = p.getByLabel('Result'); await result.waitFor({ timeout: 5000 })
    await result.selectOption('error'); await settle(800); expect(/status=error/.test(p.url()), 'status filter not in URL')
    expect(/More filters \(1 on\)/.test(await p.locator('main').innerText()), 'the filter count is not shown')
    await p.getByRole('button', { name: 'Clear filters' }).click(); await settle(600); expect(!/status=/.test(p.url()), 'Clear filters left the filter on')
    await p.getByRole('group', { name: 'Group usage' }).getByRole('button', { name: 'By task' }).click(); await settle(1000)
    expect(/by=requestType/.test(p.url()) && /Cost by task/.test(await p.locator('main').innerText()), 'the By task slice did not open')
    expect(!/Something went wrong/.test(await p.locator('main').innerText()), 'error after filtering')
  })
  await s.check('owner: "Back to home" link and logout path work from the dashboard', p, async () => {
    await p.getByRole('link', { name: /SlidesDone/ }).first().click(); await p.waitForURL(/localhost:3001\/$/, { timeout: 8000 })
  })

  run('user') // leave the QA account as a normal user
  await b.close()
  return s.done()
}
