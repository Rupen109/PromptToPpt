import { expect, launch, suite, WEB } from '../lib.mjs'

/**
 * Template cards show small pre-made cover pictures, not live drawings (SEO audit #21 follow-up, 2026-12-10). A live card needs the whole template engine in the browser (about 600 KB
 * compressed, 700 ms of processor time on a slow phone) and asks for a photo per card; a picture is an ordinary image. Only a template's OWN page draws live.
 * A live drawing is recognisable by the photos it asks for (/template-assets/w768/ for a card, w1280 for a template's own preview). No AI is used.
 *   E2E_WEB=http://localhost:3100 node e2e/run.mjs 148-gallery
 */
const LIVE_CARD_PHOTO = /\/template-assets\/w768\//

export default async function () {
  const s = suite('148-gallery-covers')
  const b = await launch()
  const visit = async (path, { phone = false, scroll = true, extra } = {}) => {
    const ctx = await b.newContext(phone ? { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 900 } })
    const page = await ctx.newPage(); const live = []; const errs = []
    page.on('request', (r) => { if (LIVE_CARD_PHOTO.test(r.url())) live.push(r.url()) })
    page.on('pageerror', (e) => errs.push(String(e)))
    await page.goto(`${WEB}${path}`, { waitUntil: 'networkidle' })
    if (scroll) { const h = await page.evaluate(() => document.documentElement.scrollHeight); for (let y = 0; y < h; y += 500) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(80) } await page.waitForTimeout(500) }
    if (extra) await extra(page)
    return { ctx, page, live, errs }
  }
  const covers = (page) => page.evaluate(() => [...document.querySelectorAll('img[src^="/template-thumbs/"]:not([data-preview-cover])')].map((i) => ({ src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0, w: i.getAttribute('width'), h: i.getAttribute('height'), alt: i.getAttribute('alt') })))

  for (const [path, min, phone] of [['/templates', 12, false], ['/templates', 12, true], ['/', 6, false], ['/free-templates/pitch-deck-templates', 20, false], ['/templates/tech-tech-radar', 3, false]]) {
    await s.check(`${path}${phone ? ' (phone)' : ''}: ${min}+ cards are cover pictures that loaded, and no card is drawn live`, null, async () => {
      const { ctx, live, errs, page } = await visit(path, { phone })
      try {
        const c = await covers(page)
        expect(c.length >= min, `only ${c.length} cover pictures on the page (expected ${min}+)`)
        expect(c.every((x) => x.ok), `a cover picture did not load: ${c.find((x) => !x.ok)?.src}`)
        expect(c.every((x) => /\?v=[a-z0-9-]+$/.test(x.src)), 'a cover picture address does not carry its version')
        expect(c.every((x) => x.w === '640' && x.h === '360' && x.alt === ''), 'a cover picture has no size (layout shift) or has alt text (the card is already named by its link)')
        expect(live.length === 0, `${live.length} cards were drawn live (asked for ${live[0]})`)
        expect(errs.length === 0, `page errors: ${errs[0]}`)
      } finally { await ctx.close() }
    })
  }

  await s.check('the Templates menu shows covers too (desktop: hover Templates, then a collection)', null, async () => {
    const { ctx, page, live } = await visit('/', { scroll: false })
    try {
      await page.getByRole('link', { name: 'Templates' }).first().hover()
      await page.getByRole('link', { name: /Pitch/i }).first().waitFor({ timeout: 8000 })
      await page.getByRole('link', { name: /Pitch/i }).first().hover()
      await page.waitForTimeout(1200)
      const menu = await page.locator('[aria-label="Templates links"] img[src^="/template-thumbs/"]').count()
      expect(menu >= 3, `only ${menu} cover pictures in the menu`)
      expect(live.length === 0, `the menu drew ${live.length} templates live`)
    } finally { await ctx.close() }
  })

  await s.check("a template's own page still draws its slides live (the preview works)", null, async () => {
    const { ctx, page } = await visit('/templates/tech-tech-radar', { scroll: false })
    try {
      // on a computer the live preview loads by itself once the page is idle (suite 149 covers phones and the details)
      await page.locator('[data-live]').waitFor({ timeout: 20000 })
      expect((await page.getByRole('button', { name: /next/i }).count()) > 0, 'the preview has no controls')
    } finally { await ctx.close() }
  })

  await b.close()
  return s.done()
}
