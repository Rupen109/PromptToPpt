import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { EDITOR, expect, launch, suite } from '../lib.mjs'
import { api, newDeck, openDeck, person, saved } from '../kits-lib.mjs'

/** A shared link that asks for an email address: the owner's switch, the visitor's form, the viewers list and its file, clearing. No AI is used. */
const axeSrc = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')
const shot = (p, n) => (process.env.SHOTS ? p.screenshot({ path: join(process.env.SHOTS, `${n}.png`) }) : null)
const serious = async (p) => { await p.evaluate(axeSrc); return p.evaluate(async () => (await window.axe.run(document, { resultTypes: ['violations'] })).violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes[0]?.target}`)) }

export default async function () {
  const s = suite('181-share-email-gate')
  const b = await launch()
  const O = await person(b, 'gate', 'pro'), o = O.p
  o.on('dialog', (d) => void d.accept())
  const id = await newDeck(O, 'Offer for buyers')
  await openDeck(o, id); await saved(o)
  const link = (await api.post(O, `/presentations/${id}/share`)).data.url, token = link.split('/s/')[1]
  const share = o.getByRole('dialog', { name: 'Share presentation' }), sw = share.getByRole('switch', { name: /Ask for an email address/ })
  const visitor = async (viewport) => { const ctx = await b.newContext({ viewport: viewport ?? { width: 1280, height: 800 } }); const p = await ctx.newPage(); await p.goto(`${EDITOR}/s/${token}`); return { ctx, p } }
  const slide = (p) => p.locator('main[aria-label="Slide"]')
  const openShare = async (page = o) => { await page.getByRole('button', { name: /^Share/ }).click(); await page.getByRole('tab', { name: 'View-only link' }).click() }

  await s.check('1 the owner turns the question on; the choice is still on after a reload', o, async () => {
    await openShare(); await sw.waitFor()
    expect(!(await sw.isChecked()), 'on before it was asked')
    await sw.click(); await share.getByText('Viewers must now type their email address').waitFor(); await shot(o, '1-switch')
    const bad = await serious(o); expect(!bad.length, bad.join(' | '))
    await o.reload(); await openShare(); await sw.waitFor()
    await o.waitForFunction(() => document.querySelector('[role=switch]')?.checked)
    await o.keyboard.press('Escape')
  })

  const V = await visitor()
  await s.check('2 a visitor is asked first, told who sees the address, and a mistyped one is explained', V.p, async () => {
    const field = V.p.getByLabel('Email address'); await field.waitFor()
    expect(await V.p.getByLabel('Password').count() === 0, 'a password was asked')
    expect(/owner of this presentation will see your email address/.test(await V.p.getByTestId('gate-notice').innerText()), 'no notice')
    expect(await V.p.getByRole('button', { name: 'Open presentation' }).isDisabled(), 'an empty form can be sent')
    const bad = await serious(V.p); expect(!bad.length, bad.join(' | ')); await shot(V.p, '2-gate')
    await field.fill('buyer@company'); await V.p.keyboard.press('Enter')
    await V.p.getByRole('alert').filter({ hasText: 'Enter your email address' }).waitFor()
    expect(await field.getAttribute('aria-invalid') === 'true', 'the field is not marked')
  }).catch(() => {})
  await s.check('3 the right address opens it, a reload does not ask again, and the privacy line says what is kept', V.p, async () => {
    await V.p.getByLabel('Email address').fill('buyer@company.example'); await V.p.keyboard.press('Enter'); await slide(V.p).waitFor()
    await V.p.reload(); await slide(V.p).waitFor()
    await V.p.getByText('Privacy', { exact: true }).click()
    expect(/email address you typed is kept/.test(await V.p.getByTestId('view-notice').innerText()), 'the notice is the old one')
    await V.p.waitForTimeout(2500); await V.p.goto('about:blank'); await V.ctx.close()
  })

  await s.check('4 with a password too: one form; a wrong password keeps the address typed (on a phone)', o, async () => {
    expect((await api.patch(O, `/presentations/${id}/share`, { password: 'secret-123' })).status === 200, 'password')
    const P = await visitor({ width: 375, height: 740 })
    await P.p.getByLabel('Email address').fill('phone@company.example'); await P.p.getByLabel('Password').fill('wrong-one'); await P.p.keyboard.press('Enter')
    await P.p.getByRole('alert').filter({ hasText: 'password is not right' }).waitFor(); await shot(P.p, '4-phone')
    expect(await P.p.getByLabel('Email address').inputValue() === 'phone@company.example', 'the address was lost')
    expect(await P.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the page scrolls sideways')
    await P.p.getByLabel('Password').fill('secret-123'); await P.p.keyboard.press('Enter'); await slide(P.p).waitFor()
    await P.p.waitForTimeout(1500); await P.p.goto('about:blank'); await P.ctx.close()
  })

  const dash = o.getByRole('dialog', { name: 'Link analytics' })
  await s.check('5 the owner sees who opened it, and downloads the list', o, async () => {
    await o.reload(); await openShare(); await share.getByRole('button', { name: 'See analytics' }).click()
    for (const e of ['buyer@company.example', 'phone@company.example']) await dash.locator(`[data-viewer="${e}"]`).waitFor()
    expect(await dash.locator('[data-viewer]').count() === 2, 'a refused try is on the list')
    const [f] = await Promise.all([o.waitForEvent('download'), dash.getByRole('button', { name: 'Download list' }).click()])
    const text = readFileSync(await f.path(), 'utf8'); expect(/buyer@company\.example/.test(text) && text.trim().split('\r\n').length === 3, text.slice(0, 300))
    await shot(o, '5-viewers'); const bad = await serious(o); expect(!bad.length, bad.join(' | '))
    await o.setViewportSize({ width: 375, height: 740 }); await shot(o, '5-viewers-phone')
    expect(await dash.evaluate((d) => d.scrollWidth <= d.clientWidth + 1), 'the list is wider than a phone')
    await o.setViewportSize({ width: 1500, height: 950 })
  })
  await s.check('6 clearing takes the addresses too; switched off, the link opens straight away', o, async () => {
    await dash.getByRole('button', { name: /Clear analytics/ }).click(); await dash.locator('[data-viewer]').first().waitFor({ state: 'detached' })
    expect((await api.get(O, `/presentations/${id}/analytics`)).data.people.length === 0, 'addresses are left')
    expect((await api.patch(O, `/presentations/${id}/share`, { password: null, asksEmail: false })).status === 200, 'off')
    const N = await visitor(); await slide(N.p).waitFor(); await N.ctx.close()
  })
  await s.check('7 a plan without protected links is refused by the server', o, async () => {
    const F = await person(b, 'gatefree'); const fid = await newDeck(F, 'Free deck')
    const r = await api.post(F, `/presentations/${fid}/share`, { asksEmail: true }); expect(r.status === 403, `status ${r.status}`); await F.ctx.close()
  })
  await b.close()
  return s.done()
}
