import { expect, launch, suite, WEB } from '../lib.mjs'

/**
 * What the website makes a visitor wait for (SEO audit #21, 2026-12-10). Measured before the change on a phone with a 4x slower processor: the pricing page's heading appeared at 1.3 s
 * (hidden until scripts had run), every page fetched 209 KB of menu pictures nobody had asked for. (Drawing far-down home sections on demand was tried and measured no gain, so it is not in.) No AI is used.
 *   E2E_WEB=http://localhost:3100 node e2e/run.mjs 147-page-weight
 */
const POSTERS = /\/morph-posters\//

export default async function () {
  const s = suite('147-page-weight')
  const b = await launch()

  for (const path of ['/pricing', '/']) {
    await s.check(`${path}: what is on the first screen is visible in the page as the server sends it (no scripts needed)`, null, async () => {
      const ctx = await b.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true })
      await ctx.route(/\/_next\/static\/chunks\/.*\.js/, (r) => void r.abort()) // JavaScript is on but never arrives: what the first paint is made of
      const page = await ctx.newPage()
      try {
        await page.goto(`${WEB}${path}`, { waitUntil: 'domcontentloaded' })
        const h1 = page.locator('h1').first()
        await h1.waitFor({ state: 'visible', timeout: 10000 })
        const seen = await h1.evaluate((e) => { let o = 1; for (let n = e; n && n !== document.body; n = n.parentElement) o = Math.min(o, +getComputedStyle(n).opacity); return o })
        expect(seen === 1, `the heading is at opacity ${seen} until scripts run`)
        const top = await h1.boundingBox()
        expect(top.y < 812, 'the heading is not on the first screen')
        if (path === '/pricing') {
          const card = await page.locator('[data-reveal]').first().evaluate((e) => +getComputedStyle(e).opacity)
          expect(card === 1, `the first plan card is at opacity ${card} until scripts run`)
        }
      } finally { await ctx.close() }
    })
  }

  await s.check('/pricing: what is below the first screen still fades in when it arrives (hidden after the page runs, shown on scroll)', null, async () => {
    const ctx = await b.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true }); const page = await ctx.newPage()
    try {
      await page.goto(`${WEB}/pricing`, { waitUntil: 'networkidle' })
      await page.waitForTimeout(400)
      const below = await page.evaluate(() => { const els = [...document.querySelectorAll('[data-reveal]')].filter((e) => e.getBoundingClientRect().top > window.innerHeight + 200); return { n: els.length, armed: els.filter((e) => e.hasAttribute('data-armed') && !e.hasAttribute('data-visible')).length } })
      expect(below.n > 0, 'no revealable block was found below the first screen')
      expect(below.armed === below.n, `${below.n - below.armed} of ${below.n} blocks below the first screen are not waiting for their turn`)
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(1200)
      const after = await page.evaluate(() => [...document.querySelectorAll('[data-reveal][data-armed]')].filter((e) => { const r = e.getBoundingClientRect(); return r.top < window.innerHeight && r.bottom > 0 }).every((e) => e.hasAttribute('data-visible') && +getComputedStyle(e).opacity > 0.95))
      expect(after, 'a block that scrolled into view did not fade in')
      const above = await page.evaluate(() => [...document.querySelectorAll('[data-reveal]')].filter((e) => e.getBoundingClientRect().top + window.scrollY < 300).some((e) => e.hasAttribute('data-armed')))
      expect(!above, 'a block at the very top of the page was armed to be hidden')
    } finally { await ctx.close() }
  })

  await s.check('menu pictures: a phone, and a visitor who asked to save data, never fetch them; a desktop still gets them in its idle time', null, async () => {
    const seen = async (opts, init) => {
      const ctx = await b.newContext(opts); const page = await ctx.newPage(); let n = 0
      page.on('request', (r) => { if (POSTERS.test(r.url())) n++ })
      if (init) await page.addInitScript(init)
      await page.goto(`${WEB}/`, { waitUntil: 'networkidle' }); await page.waitForTimeout(3500)
      await ctx.close(); return n
    }
    const phone = await seen({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true })
    expect(phone === 0, `a phone fetched ${phone} menu pictures on the home page`)
    const saver = await seen({ viewport: { width: 1366, height: 800 } }, () => Object.defineProperty(navigator, 'connection', { value: { saveData: true, effectiveType: '4g' } }))
    expect(saver === 0, `a data-saver desktop fetched ${saver} menu pictures`)
    const desktop = await seen({ viewport: { width: 1366, height: 800 } })
    expect(desktop >= 6, `a desktop fetched only ${desktop} of the 6 menu pictures in its idle time`)
  })

  await b.close()
  return s.done()
}
