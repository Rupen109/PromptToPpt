import { expect, launch, suite, WEB } from '../lib.mjs'

/**
 * The cookie banner on public pages, on a phone and on a desktop (written 2026-12-10 after the SEO audit found it covered 21% of a phone screen: the hero prompt box,
 * the first plan card and the main buttons, and that it painted after the page's scripts, so it was the slowest element on light pages).
 *
 * The banner exists only when an analytics id is set, so start the website like the live site:
 *   web:  NEXT_PUBLIC_GA_ID=G-TESTLOCAL1   E2E_WEB=http://localhost:3100
 * Without it the banner never shows and every check here says so and fails, on purpose: a run that skips them proves nothing about the live site.
 * Google's own script is answered empty, so nothing leaves the machine.
 */
const REGION = '[aria-label="Cookie choice"]'
const PAGES = ['/', '/pricing', '/ai-ppt-maker', '/guides/make-a-deck-from-a-link']
const NO_ID = 'the cookie banner never appeared: start the website with NEXT_PUBLIC_GA_ID=G-TESTLOCAL1'

export default async function () {
  const s = suite('144-cookie-banner')
  const b = await launch()
  const open = async (viewport, phone) => {
    const ctx = await b.newContext({ viewport, isMobile: phone, hasTouch: phone })
    await ctx.route(/googletagmanager\.com/, (r) => void r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }))
    return { ctx, page: await ctx.newPage() }
  }
  const banner = async (page, path) => {
    await page.goto(`${WEB}${path}`, { waitUntil: 'networkidle' })
    await page.waitForSelector(REGION, { timeout: 15000 }).catch(() => { throw new Error(`${NO_ID} (${path})`) })
    return page.locator(REGION)
  }

  for (const path of PAGES) {
    await s.check(`phone ${path}: the banner is slim, in view, and both buttons share one row`, null, async () => {
      const { ctx, page } = await open({ width: 375, height: 812 }, true)
      try {
        const box = await (await banner(page, path)).boundingBox()
        expect(box.height / 812 <= 0.18, `the banner is ${Math.round((100 * box.height) / 812)}% of the phone screen (limit 18%)`)
        expect(box.y >= 0 && box.y + box.height <= 812, 'the banner is not fully inside the screen')
        const refuse = await page.getByRole('button', { name: 'Refuse' }).boundingBox()
        const accept = await page.getByRole('button', { name: 'Accept cookies' }).boundingBox()
        expect(Math.abs(refuse.y - accept.y) < 2, 'Refuse and Accept are not on one row')
        expect(refuse.height >= 32 && accept.height >= 32, `a button is only ${Math.round(Math.min(refuse.height, accept.height))}px tall`)
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        expect(over <= 1, `the page is ${over}px too wide with the banner`)
      } finally { await ctx.close() }
    })
  }

  await s.check('phone: the banner is not the largest paint on a light page', null, async () => {
    const { ctx, page } = await open({ width: 375, height: 812 }, true)
    try {
      await page.addInitScript(() => {
        window.__lcp = []
        new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp.push(!!e.element?.closest('[aria-label="Cookie choice"]')) }).observe({ type: 'largest-contentful-paint', buffered: true })
      })
      await banner(page, '/guides/make-a-deck-from-a-link')
      await page.waitForTimeout(1200)
      const last = await page.evaluate(() => window.__lcp.at(-1))
      expect(last === false, 'the cookie banner is the largest contentful paint again')
    } finally { await ctx.close() }
  })

  await s.check('refusing hides the banner for good and loads no analytics', null, async () => {
    const { ctx, page } = await open({ width: 375, height: 812 }, true)
    try {
      await banner(page, '/pricing')
      await page.getByRole('button', { name: 'Refuse' }).tap()
      expect((await page.locator(REGION).count()) === 0, 'the banner is still showing after Refuse')
      await page.reload({ waitUntil: 'networkidle' })
      await page.waitForTimeout(600)
      expect((await page.locator(REGION).count()) === 0, 'the banner came back after a reload')
      expect((await page.locator('#sd-ga').count()) === 0, 'analytics was loaded after Refuse')
    } finally { await ctx.close() }
  })

  await s.check('accepting hides the banner for good and loads analytics', null, async () => {
    const { ctx, page } = await open({ width: 1366, height: 768 }, false)
    try {
      await banner(page, '/pricing')
      await page.getByRole('button', { name: 'Accept cookies' }).click()
      expect((await page.locator(REGION).count()) === 0, 'the banner is still showing after Accept')
      await page.waitForSelector('#sd-ga', { state: 'attached', timeout: 5000 }).catch(() => { throw new Error('analytics was not loaded after Accept') })
      await page.reload({ waitUntil: 'networkidle' })
      await page.waitForTimeout(600)
      expect((await page.locator(REGION).count()) === 0, 'the banner came back after a reload')
    } finally { await ctx.close() }
  })

  await s.check('desktop: both buttons are visible and the cookie notice link works', null, async () => {
    const { ctx, page } = await open({ width: 1366, height: 768 }, false)
    try {
      const region = await banner(page, '/')
      expect(await page.getByRole('button', { name: 'Refuse' }).isVisible(), 'Refuse is not visible')
      expect(await page.getByRole('button', { name: 'Accept cookies' }).isVisible(), 'Accept cookies is not visible')
      await region.getByRole('link', { name: 'Cookie notice' }).click()
      await page.waitForURL(/\/cookies/, { timeout: 10000 })
    } finally { await ctx.close() }
  })

  await b.close()
  return s.done()
}
