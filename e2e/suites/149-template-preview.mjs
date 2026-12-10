import { expect, launch, suite, WEB } from '../lib.mjs'

/**
 * A template's own page (/templates/<id>, 217 of them) is light until its preview is used (2026-12-10). Before this the page downloaded the whole template catalogue
 * and layout engine (3.1 MB of script, 713 ms blocked on a slow phone) to compose the deck in the browser.
 * Now: as sent, the preview is the cover picture plus every slide's title in the design's colours. The renderer (LiveSlide) and the deck composed at build time
 * (/template-deck/<id>) load together on idle on a computer, or on the first touch on a phone. components/templates/TemplatePreview.tsx. No AI is used.
 *   E2E_WEB=http://localhost:3100 node e2e/run.mjs 149-template-preview
 */
const ID = 'tech-tech-radar'
const DECK = /\/template-deck\//

export default async function () {
  const s = suite('149-template-preview')
  const b = await launch()
  const open = async (path, phone) => {
    const ctx = await b.newContext(phone ? { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 900 } })
    const page = await ctx.newPage(); const deck = []; const errs = []; const scripts = []
    page.on('request', (r) => { if (DECK.test(r.url())) deck.push(r.url()) })
    page.on('response', async (r) => { if (r.request().resourceType() === 'script') try { scripts.push((await r.body()).length) } catch {} })
    page.on('pageerror', (e) => errs.push(String(e)))
    await page.goto(`${WEB}${path}`, { waitUntil: 'networkidle' })
    return { ctx, page, deck, errs, scripts }
  }
  const counter = (page) => page.locator('[data-preview-frame] ~ div span.tabular-nums').first().textContent()

  await s.check('phone: as sent the preview is the cover picture and the slide titles; nothing of the live preview is fetched', null, async () => {
    const { ctx, page, deck, errs } = await open(`/templates/${ID}`, true)
    try {
      await page.waitForTimeout(2500)
      const cover = await page.evaluate(() => { const i = document.querySelector('[data-preview-cover]'); return i && { ok: i.complete && i.naturalWidth > 0, alt: i.getAttribute('alt'), w: i.getAttribute('width'), h: i.getAttribute('height') } })
      expect(cover?.ok, 'the cover picture is missing or did not load')
      expect(/^Cover slide of the .+ template$/.test(cover.alt ?? ''), `the cover picture has no useful alt text: ${cover?.alt}`)
      expect(cover.w === '640' && cover.h === '360', 'the cover picture has no size (layout shift)')
      const tabs = await page.getByRole('tab').count()
      const inside = await page.locator('#inside ~ ol > li').count()
      expect(tabs > 3 && tabs === inside, `${tabs} slide tabs but ${inside} slides listed under "What is inside"`)
      expect(deck.length === 0, `the deck was fetched without any use of the preview (${deck[0]})`)
      expect((await page.locator('[data-live]').count()) === 0, 'the live preview loaded by itself on a phone')
      expect(errs.length === 0, `page errors: ${errs[0]}`)
    } finally { await ctx.close() }
  })

  await s.check('phone: the first tap on Next loads the live preview, shows slide 2, and the frame keeps its size', null, async () => {
    const { ctx, page, deck, errs } = await open(`/templates/${ID}`, true)
    try {
      const frame = page.locator('[data-preview-frame]')
      const before = await frame.boundingBox()
      await page.getByRole('button', { name: 'Next slide' }).tap()
      await page.locator('[data-live]').waitFor({ timeout: 20000 })
      await page.waitForTimeout(600)
      expect(deck.length === 1, `the deck was fetched ${deck.length} times`)
      expect((await counter(page))?.trim().startsWith('2 /'), `the counter shows ${await counter(page)}`)
      expect((await frame.locator('[data-preview-cover]').count()) === 0, 'the frame still shows the cover picture on slide 2')
      expect((await frame.locator('*').count()) > 10, 'slide 2 was not drawn')
      const after = await frame.boundingBox()
      expect(Math.abs(after.height - before.height) <= 2, `the frame changed height from ${before.height} to ${after.height} (layout shift)`)
      await page.getByRole('tab', { name: /^Slide 5:/ }).tap()
      expect((await counter(page))?.trim().startsWith('5 /'), `after tapping slide 5 the counter shows ${await counter(page)}`)
      expect(errs.length === 0, `page errors: ${errs[0]}`)
    } finally { await ctx.close() }
  })

  await s.check('computer: the live preview loads by itself when the page is idle, and Play animation works', null, async () => {
    const { ctx, page, errs } = await open(`/templates/${ID}`, false)
    try {
      await page.locator('[data-live]').waitFor({ timeout: 20000 })
      const drawnTabs = await page.getByRole('tab').evaluateAll((t) => t.filter((x) => x.querySelectorAll('*').length > 8).length)
      expect(drawnTabs === (await page.getByRole('tab').count()), `${drawnTabs} slide tabs are drawn live`)
      await page.getByRole('button', { name: /Play animation/ }).click()
      await page.waitForTimeout(800)
      expect(errs.length === 0, `page errors: ${errs[0]}`)
    } finally { await ctx.close() }
  })

  await s.check('phone: the page loads no more script than the template gallery (the catalogue stays on the server)', null, async () => {
    const a = await open(`/templates/${ID}`, true); const g = await open('/templates', true)
    try {
      const kb = (x) => Math.round(x.scripts.reduce((n, v) => n + v, 0) / 1024)
      expect(kb(a) <= kb(g) + 60, `the template page loads ${kb(a)} KB of script, the gallery ${kb(g)} KB`)
      expect(kb(a) < 1200, `the template page loads ${kb(a)} KB of script (it was 3,086 KB before the fix)`)
    } finally { await a.ctx.close(); await g.ctx.close() }
  })

  await s.check('the deck file: composed slides and theme for every slide on the page, kept out of search, unknown template is 404', null, async () => {
    const r = await fetch(`${WEB}/template-deck/${ID}`)
    expect(r.status === 200, `status ${r.status}`)
    expect(/noindex/.test(r.headers.get('x-robots-tag') ?? ''), 'the deck file can be indexed')
    const d = await r.json()
    expect(d.theme?.colors?.background && Array.isArray(d.slides) && d.slides.length > 3, 'the deck file has no theme or slides')
    expect(d.slides.every((x) => x.id && Array.isArray(x.elements)), 'a slide in the deck file is not composed')
    const page = await (await fetch(`${WEB}/templates/${ID}`)).text()
    expect(page.includes(`>${d.slides.length} slides<`) || page.includes(`${d.slides.length} slides`), 'the page and the deck file disagree on the slide count')
    expect((await fetch(`${WEB}/template-deck/no-such-template`)).status === 404, 'an unknown template does not answer 404')
  })

  await b.close()
  return s.done()
}
