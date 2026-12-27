import { join } from 'node:path'
import { API, EDITOR, WEB, expect, launch, suite } from '../lib.mjs'
import { api, person, png, tsx } from '../kits-lib.mjs'

/**
 * The Support page (form → owner's dashboard inbox) and the header language button translating the website itself (our own service)
 * (real internet). No AI is called. Flow ids: docs/CONTENT_FUNCTIONAL_FLOWS.md.
 */
const SHOTS = new URL('../results/', import.meta.url).pathname
const run = Date.now().toString(36)
const DEVANAGARI = /[ऀ-ॿ]/

export default async function () {
  const s = suite('43-support-and-translate')
  const b = await launch({ google: true }) // this suite tests the real Google widget
  const O = await person(b, 'supowner'); tsx(`scripts/qa-set-role.ts ${O.email} admin`)
  const U = await person(b, 'supuser')
  const v = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage()
  const o = O.p

  try {
    await s.check('A1 Navbar has Support (desktop and phone menu) and it opens a page like the reference: heading, 24–48 hours note, e-mail chip, form with required fields, screenshot box, Submit', v, async () => {
      await v.goto(WEB + '/', { waitUntil: 'networkidle' })
      await v.locator('header').getByRole('link', { name: 'Support', exact: true }).click()
      await v.waitForURL(/\/support$/, { timeout: 10000 })
      await v.getByRole('heading', { level: 1, name: 'Contact us' }).waitFor()
      expect(await v.getByText(/within 24–48 hours/).count() >= 1, 'no 24–48 hours note')
      expect((await v.getByRole('link', { name: /@/ }).first().getAttribute('href')).startsWith('mailto:'), 'e-mail chip is not a mailto link')
      for (const l of [/^Email/, /How can we help\?/]) expect(await v.getByLabel(l).count() === 1, `${l} field missing`)
      expect(await v.getByText(/attach screenshots \(optional\)/).count() === 1, 'no screenshot box')
      expect(await v.getByRole('button', { name: /Submit/ }).isDisabled(), 'Submit should wait for a valid form')
      await v.screenshot({ path: join(SHOTS, '43-support.png'), fullPage: true })
      await v.setViewportSize({ width: 390, height: 800 }); await v.goto(WEB + '/support', { waitUntil: 'networkidle' })
      expect(await v.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'phone: scrolls sideways')
      await v.getByRole('button', { name: 'Open menu' }).click(); expect(await v.locator('#mobile-nav').getByRole('link', { name: 'Support' }).count() === 1, 'phone menu lacks Support')
      await v.setViewportSize({ width: 1440, height: 900 })
    })

    await s.check('A2 Sending: e-mail + message + a screenshot → "Thanks, we got your message" with a reference', v, async () => {
      await v.goto(WEB + '/support', { waitUntil: 'networkidle' })
      const email = `visitor.${run}@example.com`
      for (let i = 0; i < 8 && !(await v.getByLabel(/^Email/).inputValue()); i++) { await v.getByLabel(/^Email/).fill(email); await v.waitForTimeout(250) }
      await v.getByLabel(/How can we help\?/).fill(`The export button does nothing on my Mac (${run}). Screenshot attached.`)
      await v.getByLabel('Choose screenshots').setInputFiles({ name: 'export-bug.png', mimeType: 'image/png', buffer: png(320, 200) })
      await v.getByText('export-bug.png').waitFor()
      await v.getByRole('button', { name: /Submit/ }).click()
      await v.getByRole('heading', { name: /Thanks, we got your message/ }).waitFor({ timeout: 15000 })
      expect(await v.getByText(email).count() >= 1, 'the address is not repeated back')
      await v.screenshot({ path: join(SHOTS, '43-support-sent.png') })
    })

    await s.check('A3 The owner sees it in Control → Support: e-mail, text, a screenshot that loads, Reply by e-mail; marking resolved moves it; delete removes it', o, async () => {
      await o.goto(EDITOR + '/admin/support', { waitUntil: 'load' })
      const card = o.locator('li', { hasText: `(${run})` }).first(); await card.waitFor({ timeout: 15000 })
      expect((await card.innerText()).includes(`visitor.${run}@example.com`), 'sender missing')
      const img = card.locator('img').first(); await img.waitFor()
      await o.waitForFunction((el) => el.complete && el.naturalWidth > 0, await img.elementHandle(), { timeout: 10000 })
      expect((await card.getByRole('link', { name: /Reply by e-mail/ }).getAttribute('href')).startsWith(`mailto:visitor.${run}@example.com`), 'reply link')
      await o.screenshot({ path: join(SHOTS, '43-support-inbox.png') })
      await card.getByRole('button', { name: /Mark resolved/ }).click()
      await o.waitForFunction((t) => !document.body.innerText.includes(t), `(${run})`, { timeout: 8000 })
      await o.getByRole('tab', { name: /resolved/ }).click()
      const done = o.locator('li', { hasText: `(${run})` }).first(); await done.waitFor({ timeout: 8000 })
      o.once('dialog', (d) => d.accept()); await done.getByRole('button', { name: /Delete/ }).click()
      await o.waitForFunction((t) => !document.body.innerText.includes(t), `(${run})`, { timeout: 8000 })
    })

    await s.check('A4 Plain refusals on the page: not a picture, too big, more than 3, short message; and a customer cannot open the support inbox', v, async () => {
      await v.goto(WEB + '/support', { waitUntil: 'networkidle' })
      await v.getByLabel('Choose screenshots').setInputFiles({ name: 'run.exe', mimeType: 'application/octet-stream', buffer: Buffer.from('MZ not a picture') })
      await v.getByRole('alert').filter({ hasText: /not a PNG, JPG or WebP/ }).waitFor()
      await v.getByLabel('Choose screenshots').setInputFiles({ name: 'huge.png', mimeType: 'image/png', buffer: Buffer.alloc(6 * 1024 * 1024, 1) })
      await v.getByRole('alert').filter({ hasText: /larger than 5 MB/ }).waitFor()
      await v.getByLabel('Choose screenshots').setInputFiles([1, 2, 3, 4].map((n) => ({ name: `p${n}.png`, mimeType: 'image/png', buffer: png(8, 8) })))
      await v.getByRole('alert').filter({ hasText: /up to 3 pictures/ }).waitFor()
      expect(await v.getByRole('button', { name: /Remove p3.png/ }).count() === 1 && await v.getByRole('button', { name: /Remove p4.png/ }).count() === 0, 'extra pictures were kept')
      await v.getByLabel(/^Email/).fill('a@b.co'); await v.getByLabel(/How can we help\?/).fill('short')
      expect(await v.getByRole('button', { name: /Submit/ }).isDisabled(), 'a too-short message can be submitted')
      expect((await api.get(U, '/admin/support')).status === 403, 'a customer can read the inbox')
    })

    await s.check('A5 A signed-in visitor has their e-mail filled in', U.p, async () => {
      await U.p.goto(WEB + '/support', { waitUntil: 'networkidle' })
      await U.p.waitForFunction((e) => document.querySelector('#support-email')?.value === e, U.email, { timeout: 10000 })
    })

    await s.check('B1 Header language: choosing Hindi translates the website itself (our own service): Devanagari text, brand name untouched, menus and typing still work, survives a reload, no Google script', v, async () => {
      const google = []; v.on('request', (r) => { if (/translate\.google|translate\.googleapis/.test(r.url())) google.push(r.url()) })
      await v.goto(WEB + '/', { waitUntil: 'networkidle' })
      await v.locator('header').getByLabel('Presentation language').selectOption('hi')
      await v.waitForFunction(() => /[ऀ-ॿ]/.test(document.querySelector('h1')?.innerText ?? ''), null, { timeout: 45000 })
      expect(DEVANAGARI.test(await v.locator('main h1').innerText()) && DEVANAGARI.test(await v.locator('main p').first().innerText()), 'the page text is not Hindi')
      expect((await v.locator('header a[aria-label="SlidesDone home"]').innerText()).includes('SlidesDone') || await v.locator('header svg').count() > 0, 'brand name changed')
      await v.screenshot({ path: join(SHOTS, '43-hindi.png') })
      // the page keeps working while translated
      await v.locator('header').getByRole('link', { name: /Resources|संसाधन|रिसोर्स/ }).first().hover()
      await v.waitForTimeout(500)
      await v.locator('main textarea').first().fill('सौर ऊर्जा पर प्रस्तुति'); expect(await v.locator('main textarea').first().inputValue() === 'सौर ऊर्जा पर प्रस्तुति', 'typing broke')
      await v.reload({ waitUntil: 'networkidle' })
      await v.waitForFunction(() => /[ऀ-ॿ]/.test(document.querySelector('h1')?.innerText ?? ''), null, { timeout: 15000 })
      // the hand-off to the editor still carries the language code
      let target = null; await v.route(/\/start\?draft=/, (r) => { target = r.request().url(); void r.fulfill({ contentType: 'text/html', body: 'editor' }) }) // (answered, not cancelled: a cancelled load leaves Chrome's error page, and the next page then never goes quiet)
      await v.locator('main textarea').first().fill('A deck about solar energy'); await v.locator('main button:has(svg.lucide-send)').click(); await v.waitForTimeout(3000)
      expect(target && /[?&]lang=hi\b/.test(target), `hand-off: ${target}`); await v.unroute(/\/start\?draft=/)
      expect(google.length === 0, `the page asked Google ${google.length} time(s)`)
    })

    await s.check('B2 Choosing English again brings the original text back in place: nothing translated, still English after a reload', v, async () => {
      await v.goto(WEB + '/', { waitUntil: 'networkidle' })
      await v.locator('header').getByLabel('Presentation language').selectOption('en')
      await v.waitForFunction(() => /Turn Messy Documents/.test(document.querySelector('h1')?.innerText ?? ''), null, { timeout: 20000 })
      expect(!DEVANAGARI.test(await v.locator('main h1').innerText()) && !DEVANAGARI.test(await v.locator('main p').first().innerText()), 'still Hindi') // (the language list itself shows native names, so only the headings and text are checked)
      await v.reload({ waitUntil: 'networkidle' }); await v.waitForTimeout(1500)
      expect(!DEVANAGARI.test(await v.locator('main h1').innerText()), 'the heading changed on its own')
      expect(await v.evaluate(() => document.documentElement.lang === 'en'), 'the page language attribute is not en')
    })

    await s.check('B3 Every offered language translates the website (a sample is checked against English) and a language saved earlier that is no longer offered leaves the site in English', v, async () => {
      await v.goto(WEB + '/', { waitUntil: 'networkidle' })
      const english = await v.locator('main h1').innerText()
      for (const code of ['de', 'ar']) {
        await v.locator('header').getByLabel('Presentation language').selectOption(code)
        await v.waitForFunction((e) => (document.querySelector('main h1')?.innerText ?? e) !== e, english, { timeout: 45000 })
        expect((await v.locator('main h1').innerText()) !== english, `${code}: not translated`)
        await v.locator('header').getByLabel('Presentation language').selectOption('en')
        await v.waitForFunction((e) => document.querySelector('main h1')?.innerText === e, english, { timeout: 10000 })
      }
      await v.evaluate(() => localStorage.setItem('slidesdone:deck-language', 'ta')); await v.reload({ waitUntil: 'networkidle' }); await v.waitForTimeout(2000)
      expect((await v.locator('main h1').innerText()) === english, 'a language that is no longer offered translated the site')
      await v.evaluate(() => localStorage.removeItem('slidesdone:deck-language'))
    })

    await s.check('B5 Picking any offered language never waits for a model: the heading changes within a second from the file shipped with the website, even with our service switched off', v, async () => {
      for (const code of ['hi', 'de', 'es', 'ar', 'fr']) {
        const pg = await (await b.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' })).newPage()
        await pg.route('**/api/v1/i18n/translate', (r) => r.abort())
        await pg.goto(WEB + '/', { waitUntil: 'load' }); await pg.waitForTimeout(1200)
        const english = await pg.locator('main h1').innerText(); const t0 = Date.now()
        await pg.locator('header').getByLabel('Presentation language').selectOption(code)
        await pg.waitForFunction((e) => (document.querySelector('main h1')?.innerText ?? e) !== e, english, { timeout: 5000 }).catch(() => { throw new Error(`${code}: the heading stayed English`) })
        expect(Date.now() - t0 < 1000, `${code}: ${Date.now() - t0} ms`)
        await pg.context().close()
      }
    })
    await s.check('B4 Fast and private: an English visitor sends nothing to be translated; a language already seen is applied from this browser with no request, back to English is in place and instant; a returning visitor sees the page translated without asking again', v, async () => {
      const pg = await (await b.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' })).newPage()
      const asks = []; const asked = []; pg.on('request', (r) => { if (r.url().includes('/i18n/translate')) { asks.push(r.url()); try { asked.push(...JSON.parse(r.postData()).strings) } catch { /* not ours */ } } })
      await pg.goto(WEB + '/', { waitUntil: 'networkidle' }); await pg.waitForTimeout(2500)
      const english = await pg.locator('main h1').innerText()
      expect(asks.length === 0, `an English visitor sent text to be translated (${asks.length} request(s))`)
      // first time in this browser: translated (the server's table, or the model once)
      await pg.locator('header').getByLabel('Presentation language').selectOption('de')
      await pg.waitForFunction((e) => (document.querySelector('main h1')?.innerText ?? e) !== e, english, { timeout: 45000 })
      await pg.waitForFunction(() => document.querySelector('header label')?.getAttribute('aria-busy') === 'false', null, { timeout: 45000 })
      // let the whole page appear first (lazy parts only exist once scrolled to), so everything on it is translated in this first visit
      for (let y = 0; y <= 9000; y += 900) { await pg.mouse.wheel(0, 900); await pg.waitForTimeout(150) }
      await pg.waitForTimeout(2500)
      await pg.waitForFunction(() => document.querySelector('header label')?.getAttribute('aria-busy') === 'false', null, { timeout: 45000 })
      await pg.evaluate(() => window.scrollTo(0, 0))
      // back to English in place: no reload, no request
      let reloaded = false; pg.on('framenavigated', (f) => { if (f === pg.mainFrame()) reloaded = true })
      const before = asks.length
      const t1 = Date.now()
      await pg.locator('header').getByLabel('Presentation language').selectOption('en')
      await pg.waitForFunction((e) => document.querySelector('main h1')?.innerText === e, english, { timeout: 10000 })
      expect(!reloaded, 'going back to English reloaded the page'); expect(Date.now() - t1 < 1500, `going back to English took ${Date.now() - t1} ms`)
      // the language again: from this browser's memory, no request
      const t2 = Date.now()
      await pg.locator('header').getByLabel('Presentation language').selectOption('de')
      await pg.waitForFunction((e) => (document.querySelector('main h1')?.innerText ?? e) !== e, english, { timeout: 10000 })
      expect(Date.now() - t2 < 1000, `a language seen before took ${Date.now() - t2} ms`)
      expect(asks.length === before, `a language seen before asked the server again (${asks.length - before} request(s))`)
      // a returning visitor: reload; translated at once, still no request
      const after = asks.length; const askedBefore = asked.length
      await pg.reload({ waitUntil: 'domcontentloaded' })
      const t3 = Date.now()
      await pg.waitForFunction((e) => (document.querySelector('main h1')?.innerText ?? e) !== e, english, { timeout: 10000 })
      expect(Date.now() - t3 < 2000, `a returning visitor waited ${Date.now() - t3} ms`)
      await pg.waitForTimeout(1500)
      // (only text that did not exist in the first visit may be asked: the sliders' dot labels appear once their section mounts; the page itself comes from this browser)
      const late = asked.slice(askedBefore)
      console.log(`      returning visitor asked: ${late.length} sentences in ${asks.length - after} request(s), e.g. ${JSON.stringify(late.slice(0, 4))}`)
      expect(asks.length - after <= 2 && late.length <= 30, `a returning visitor asked the server again (${asks.length - after} request(s), ${late.length} sentences: ${JSON.stringify(late.slice(0, 6))})`)
      await pg.context().close()
    })
  } finally { await b.close() }
  return s.done()
}
