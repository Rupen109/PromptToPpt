import { API, WEB, expect, launch, suite } from '../lib.mjs'

/**
 * PRICES NEVER JUMP (owner, 2026-12-11: "/pricing shows dollars while loading and then converts to rupees, every reload"). The pages carry both currencies and
 * <html data-cur>, set before the first paint (apps/web/lib/currency-pick.ts), shows one; the API's answer then confirms it (or switches once) and is remembered.
 * The visitor's country is simulated by answering the page's /plans request with the API's own fixed rupee or dollar list. No AI is used.
 *   E2E_WEB=http://localhost:3100 node e2e/run.mjs 153-pricing-no-jump
 */
const VIS = () => [...document.querySelectorAll('[data-show-cur]')].filter((e) => e.offsetParent !== null || getComputedStyle(e).display !== 'none').map((e) => e.textContent).join(' ')
const symbols = (t) => ({ inr: /₹/.test(t), usd: /\$\d/.test(t) })

export default async function () {
  const s = suite('153-pricing-no-jump')
  const b = await launch()
  /** a visitor in `tz` whom the API prices in `apiCur`; returns what is visible at first paint (before the page's scripts run) and after everything settled */
  const visit = async (path, { tz, apiCur, storage, js = true }) => {
    const ctx = await b.newContext({ timezoneId: tz, javaScriptEnabled: js, viewport: { width: 1366, height: 900 } })
    if (storage) await ctx.addInitScript((c) => { try { localStorage.setItem('sd:currency', c) } catch {} }, storage)
    const p = await ctx.newPage()
    await p.route('**/api/v1/plans', async (r) => r.fulfill({ response: await r.fetch({ url: `${API}/api/v1/plans/${apiCur.toLowerCase()}` }) }))
    // what is shown before React runs: stop the page's own scripts from loading, keep the inline <head> picker
    const first = await (async () => {
      const c2 = await b.newContext({ timezoneId: tz, javaScriptEnabled: js, viewport: { width: 1366, height: 900 } })
      if (storage) await c2.addInitScript((c) => { try { localStorage.setItem('sd:currency', c) } catch {} }, storage)
      const p2 = await c2.newPage()
      await p2.route('**/_next/static/**/*.js', (r) => r.abort())
      await p2.goto(`${WEB}${path}`, { waitUntil: 'domcontentloaded' })
      await p2.locator('[data-show-cur]').first().waitFor({ state: 'attached', timeout: 20000 })
      const out = await p2.evaluate(VIS); await c2.close(); return out
    })()
    await p.goto(`${WEB}${path}`, { waitUntil: 'networkidle' })
    await p.waitForTimeout(800)
    const after = js ? await p.evaluate(VIS) : await p.evaluate(VIS)
    const stored = js ? await p.evaluate(() => localStorage.getItem('sd:currency')) : null
    await ctx.close()
    return { first, after, stored }
  }

  for (const path of ['/pricing', '/']) {
    await s.check(`${path}: a visitor in India sees rupees from the first frame and still rupees after loading (no switch), and it is remembered`, null, async () => {
      const r = await visit(path, { tz: 'Asia/Kolkata', apiCur: 'INR' })
      expect(symbols(r.first).inr && !symbols(r.first).usd, `first paint showed: ${r.first.slice(0, 120)}`)
      expect(symbols(r.after).inr && !symbols(r.after).usd, `after loading: ${r.after.slice(0, 120)}`)
      expect(r.stored === 'INR', `remembered ${r.stored}`)
    })
    await s.check(`${path}: a visitor in the US sees dollars from the first frame and still dollars after loading`, null, async () => {
      const r = await visit(path, { tz: 'America/New_York', apiCur: 'USD' })
      expect(symbols(r.first).usd && !symbols(r.first).inr, `first paint showed: ${r.first.slice(0, 120)}`)
      expect(symbols(r.after).usd && !symbols(r.after).inr, `after loading: ${r.after.slice(0, 120)}`)
    })
  }

  await s.check('the API wins when the time zone guess is wrong (an Indian time zone, priced abroad): it switches once, and the next visit shows dollars from the first frame', null, async () => {
    const r = await visit('/pricing', { tz: 'Asia/Kolkata', apiCur: 'USD' })
    expect(symbols(r.after).usd && !symbols(r.after).inr, `after loading: ${r.after.slice(0, 120)}`)
    expect(r.stored === 'USD', `remembered ${r.stored}`)
    const again = await visit('/pricing', { tz: 'Asia/Kolkata', apiCur: 'USD', storage: 'USD' })
    expect(symbols(again.first).usd && !symbols(again.first).inr, `the next visit's first paint showed: ${again.first.slice(0, 120)}`)
  })

  await s.check('without JavaScript (and for crawlers) one currency shows, never both: dollars, as before', null, async () => {
    const r = await visit('/pricing', { tz: 'Asia/Kolkata', apiCur: 'INR', js: false })
    expect(symbols(r.after).usd && !symbols(r.after).inr, `no-JS page shows: ${r.after.slice(0, 120)}`)
  })

  await s.check('both lists come from the API\'s fixed paths and agree with them (Pro monthly)', null, async () => {
    const [inr, usd] = await Promise.all(['inr', 'usd'].map(async (c) => (await (await fetch(`${API}/api/v1/plans/${c}`)).json()).data))
    const html = await (await fetch(`${WEB}/pricing`)).text()
    const pro = (d) => d.plans.find((p) => p.id === 'pro').prices.find((x) => x.interval === 'month').amountMinor / 100
    expect(html.includes(`₹${pro(inr).toLocaleString('en-IN')}`), `the page lacks ₹${pro(inr)}`)
    expect(html.includes(`$${pro(usd)}`), `the page lacks $${pro(usd)}`)
  })

  await b.close()
  return s.done()
}
