import { createRequire } from 'node:module'
import { WEB, expect, launch, suite } from '../lib.mjs'

/**
 * FREE TOOLS, production-readiness QA (owner, 2026-12-11: "do QA test end to end, then mark it production ready"). Run against a PRODUCTION build (next build + next start).
 *  A. Every one of the 13 tool pages, on a computer and on a phone: loads, one H1, the tool is there, no script errors, no sideways scroll, every picture loads,
 *     the title fits, valid structured data, and every link on the page that stays on our site answers.
 *  B. The hub lists all 13 tools.
 *  C. PDF to PPT (rebuilt 2026-12-11) end to end: a text PDF becomes a valid PowerPoint with its words; a scanned page with OCR comes back as editable words;
 *     without OCR the scanned page is kept as a picture and the visitor is told; a file that is not a PDF is refused with a message; the new sections are all there.
 * The AI tools' own flows are proven by suites 141 (outline, script, PDF to presentation), 37 (audio/video) and 38 (script); the PDF tools by 104, 106, 107, 40, 62, 67, 117.
 * This suite makes no AI call.
 *   E2E_WEB=http://localhost:3100 node e2e/run.mjs 151-free-tools-production
 */
const web = createRequire(new URL('../../apps/web/package.json', import.meta.url))
const { PDFDocument, StandardFonts } = web('pdf-lib')
const { unzipSync, strFromU8 } = createRequire(new URL('../../services/api/package.json', import.meta.url))('fflate')

const TOOLS = ['pdf-editor', 'presentation-outline-generator', 'pdf-to-presentation', 'pdf-to-ppt', 'merge-pdf', 'split-pdf', 'organize-pdf', 'compress-pdf', 'pdf-to-jpg', 'sitemap-generator', 'youtube-transcript-to-slides', 'video-to-slides', 'script-to-slides']
const DESKTOP = { viewport: { width: 1366, height: 900 } }
const PHONE = { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true }

async function textPdf(pages) {
  const doc = await PDFDocument.create(); const font = await doc.embedFont(StandardFonts.Helvetica)
  for (let i = 0; i < pages; i++) { const p = doc.addPage([842, 595]); p.drawText(`Harbour clinic report page ${i + 1}`, { x: 60, y: 500, size: 30, font }); p.drawText('Waiting times fell this quarter.', { x: 60, y: 450, size: 18, font }) }
  return Buffer.from(await doc.save())
}
/** a "scanned" page: only a picture of the words, no text in the PDF */
async function scannedPdf(b) {
  const ctx = await b.newContext({ viewport: { width: 1200, height: 800 } }); const p = await ctx.newPage()
  await p.setContent('<body style="margin:0;background:#fff"><h1 style="font:bold 72px Arial;margin:120px 80px">Quarterly safety review</h1><p style="font:40px Arial;margin:0 80px">Every visitor signs in at the front desk</p></body>')
  const png = await p.screenshot(); await ctx.close()
  const doc = await PDFDocument.create(); const img = await doc.embedPng(png); const page = doc.addPage([img.width / 2, img.height / 2]); page.drawImage(img, { x: 0, y: 0, width: img.width / 2, height: img.height / 2 })
  return Buffer.from(await doc.save())
}
const slideTexts = (pptx) => { const z = unzipSync(new Uint8Array(pptx)); return Object.keys(z).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0])).map((n) => [...strFromU8(z[n]).matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]).join(' ')) }

export default async function () {
  const s = suite('151-free-tools-production')
  const b = await launch()
  const linkStatus = new Map()

  for (const [label, opts] of [['computer', DESKTOP], ['phone', PHONE]]) {
    for (const tool of TOOLS) {
      await s.check(`${label}: /free-tools/${tool} loads clean: one H1, the tool, no script errors, no sideways scroll, pictures load, title fits, valid data${label === 'computer' ? ', every link answers' : ''}`, null, async () => {
        const ctx = await b.newContext(opts); const p = await ctx.newPage(); const errs = []
        p.on('pageerror', (e) => errs.push(String(e)))
        p.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource: the server responded with a status of 401/.test(m.text())) errs.push(m.text()) })
        try {
          const r = await p.goto(`${WEB}/free-tools/${tool}`, { waitUntil: 'networkidle' })
          expect(r.status() === 200, `status ${r.status()}`)
          expect((await p.locator('h1').count()) === 1, 'not exactly one H1')
          expect((await p.locator('main input:not([type=hidden]):not([type=checkbox]):not([type=radio]), main textarea').count()) > 0, 'no tool input on the page')
          // scroll through so lazy pictures load
          const h = await p.evaluate(() => document.documentElement.scrollHeight); for (let y = 0; y < h; y += 600) { await p.evaluate((v) => window.scrollTo(0, v), y); await p.waitForTimeout(60) }
          await p.waitForTimeout(500)
          const broken = await p.evaluate(() => [...document.images].filter((i) => i.getAttribute('loading') !== 'lazy' || i.getBoundingClientRect().top < innerHeight * 3).filter((i) => !(i.complete && i.naturalWidth > 0)).map((i) => i.src))
          expect(broken.length === 0, `pictures did not load: ${broken.slice(0, 2).join(', ')}`)
          expect(!(await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)), 'the page scrolls sideways')
          const title = await p.title(); expect(title.endsWith('| SlidesDone') && title.length <= 60, `title "${title}" (${title.length})`)
          const ld = await p.evaluate(() => [...document.querySelectorAll('script[type="application/ld+json"]')].map((x) => { try { JSON.parse(x.textContent); return true } catch { return false } }))
          expect(ld.length > 0 && ld.every(Boolean), 'structured data missing or invalid')
          if (label === 'computer') {
            const hrefs = [...new Set(await p.evaluate(() => [...document.querySelectorAll('main a[href^="/"]')].map((a) => a.getAttribute('href').split('#')[0]).filter(Boolean)))]
            for (const href of hrefs) {
              if (!linkStatus.has(href)) linkStatus.set(href, (await fetch(WEB + href, { redirect: 'manual' })).status)
              expect(linkStatus.get(href) < 400, `link ${href} answers ${linkStatus.get(href)}`)
            }
          }
          expect(errs.length === 0, `errors: ${errs.slice(0, 2).join(' | ')}`)
        } finally { await ctx.close() }
      })
    }
  }

  await s.check('the free tools hub lists all 13 tools', null, async () => {
    const html = await (await fetch(`${WEB}/free-tools`)).text()
    const missing = TOOLS.filter((t) => !html.includes(`href="/free-tools/${t}"`))
    expect(missing.length === 0, `not listed: ${missing.join(', ')}`)
  })

  // ── PDF to PPT, end to end ──────────────────────────────────────────────
  const convert = async (opts, file, { ocr = false } = {}) => {
    const ctx = await b.newContext({ ...opts, acceptDownloads: true }); const p = await ctx.newPage(); const errs = []
    p.on('pageerror', (e) => errs.push(String(e)))
    await p.goto(`${WEB}/free-tools/pdf-to-ppt`, { waitUntil: 'networkidle' })
    await p.getByLabel('Choose a PDF').setInputFiles(file)
    if (ocr) await p.getByRole('radio').nth(1).check()
    await p.getByRole('button', { name: 'Convert to PowerPoint' }).click()
    const ready = p.getByText('Your PowerPoint is ready')
    await ready.waitFor({ timeout: 180_000 })
    const status = await p.locator('[role=status]').filter({ hasText: 'Your PowerPoint is ready' }).innerText()
    const dl = p.waitForEvent('download'); await p.getByRole('button', { name: 'Download .pptx' }).click()
    const d = await dl; const path = await d.path(); const { readFileSync } = await import('node:fs')
    const out = { pptx: readFileSync(path), name: d.suggestedFilename(), status, errs }
    await ctx.close(); return out
  }

  for (const [label, opts] of [['computer', DESKTOP], ['phone', PHONE]]) {
    await s.check(`${label}: a 3-page text PDF becomes a valid 3-slide PowerPoint with its words as text`, null, async () => {
      const r = await convert(opts, { name: 'clinic-report.pdf', mimeType: 'application/pdf', buffer: await textPdf(3) })
      const slides = slideTexts(r.pptx)
      expect(slides.length === 3, `${slides.length} slides`)
      expect(slides.every((t, i) => t.includes(`Harbour clinic report page ${i + 1}`)), `slide text: ${slides.map((t) => t.slice(0, 40)).join(' / ')}`)
      expect(/\.pptx$/.test(r.name), `file name ${r.name}`)
      expect(r.errs.length === 0, `errors: ${r.errs[0]}`)
    })
  }

  await s.check('a scanned page with OCR comes back as editable words', null, async () => {
    const r = await convert(DESKTOP, { name: 'scan.pdf', mimeType: 'application/pdf', buffer: await scannedPdf(b) }, { ocr: true })
    const text = slideTexts(r.pptx).join(' ')
    expect(/safety/i.test(text) && /review/i.test(text), `OCR text: "${text.slice(0, 120)}"`)
  })

  await s.check('the same scanned page without OCR is kept as a picture, and the visitor is told', null, async () => {
    const r = await convert(DESKTOP, { name: 'scan.pdf', mimeType: 'application/pdf', buffer: await scannedPdf(b) })
    expect(/1 page has no selectable text/.test(r.status), `status: ${r.status.slice(0, 160)}`)
    const z = unzipSync(new Uint8Array(r.pptx))
    expect(Object.keys(z).some((n) => /^ppt\/media\//.test(n)), 'no page picture in the file')
  })

  await s.check('a file that is not a PDF is refused with a message, and nothing breaks', null, async () => {
    const ctx = await b.newContext(PHONE); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)))
    try {
      await p.goto(`${WEB}/free-tools/pdf-to-ppt`, { waitUntil: 'networkidle' })
      await p.getByLabel('Choose a PDF').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('just text') })
      await p.getByText('Please choose a PDF file.').waitFor({ timeout: 10000 })
      await p.getByLabel('Choose a PDF').setInputFiles({ name: 'broken.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 this is not really a pdf') })
      await p.getByRole('button', { name: 'Convert to PowerPoint' }).click()
      await p.getByText(/could not|couldn't|not a valid|damaged|Something went wrong|Try a different PDF/i).first().waitFor({ timeout: 30000 })
      expect(errs.length === 0, `errors: ${errs[0]}`)
    } finally { await ctx.close() }
  })

  await s.check('the rebuilt page: the six facts, both pictures, what changes, the comparison with 6 rows and 5 nofollow sources, the checked-on lines', null, async () => {
    const ctx = await b.newContext(PHONE); const p = await ctx.newPage()
    try {
      await p.goto(`${WEB}/free-tools/pdf-to-ppt`, { waitUntil: 'networkidle' })
      expect((await p.getByRole('list', { name: 'What free means here' }).locator('li').count()) === 6, 'the six facts are not there')
      for (const f of ['before', 'after']) {
        const img = p.locator(`img[src="/free-tools/pdf-to-ppt/${f}.webp"]`); await img.scrollIntoViewIfNeeded(); await p.waitForTimeout(400)
        expect(await img.evaluate((i) => i.complete && i.naturalWidth === 960), `${f} picture did not load`)
      }
      expect((await p.getByRole('heading', { name: 'How to convert PDF to PPT for free' }).count()) === 1, 'steps heading')
      const compare = p.locator('article').filter({ has: p.getByRole('heading', { name: 'Free PDF to PPT converters compared' }) })
      expect((await compare.locator('tbody tr').count()) === 6, 'comparison rows')
      const src = compare.locator('a[rel~="nofollow"]'); expect((await src.count()) === 5, `${await src.count()} source links`)
      expect(/Read from each converter's own page on \d+ \w+ 20\d\d/.test(await compare.innerText()), 'no checked date on the comparison')
      expect(/last checked against the tool on \d+ \w+ 20\d\d/.test(await p.locator('main').innerText()), 'no checked-on line')
      expect((await p.getByRole('heading', { name: 'Are links in my PDF kept?' }).count()) === 1, 'links FAQ')
    } finally { await ctx.close() }
  })

  // ── Sitemap generator, end to end (the server visits a real public site; 8 sites an hour per visitor, so this makes 1 crawl) ──
  await s.check('sitemap generator: a real public website becomes a valid sitemap.xml (download, copy box, page count, our own pages listed, 25-page limit kept)', null, async () => {
    const ctx = await b.newContext({ ...DESKTOP, acceptDownloads: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)))
    try {
      await p.goto(`${WEB}/free-tools/sitemap-generator`, { waitUntil: 'networkidle' })
      await p.getByLabel('Website address').fill('slidesdone.app')
      await p.getByLabel('Most pages to list').selectOption('25')
      await p.getByRole('button', { name: 'Generate sitemap' }).click()
      await p.getByRole('heading', { name: /Your sitemap for slidesdone\.app is ready/ }).waitFor({ timeout: 120_000 })
      const found = Number(/(\d+) pages? listed/.exec(await p.locator('main').innerText())?.[1] ?? 0)
      expect(found >= 5 && found <= 25, `${found} pages listed (expected 5 to 25)`)
      const dl = p.waitForEvent('download'); await p.getByRole('button', { name: /Download sitemap\.xml/ }).click()
      const d = await dl; const { readFileSync } = await import('node:fs'); const xml = readFileSync(await d.path(), 'utf8')
      expect(d.suggestedFilename() === 'sitemap.xml', `file name ${d.suggestedFilename()}`)
      expect(/^<\?xml version="1\.0" encoding="UTF-8"\?>/.test(xml) && /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9"/.test(xml), 'not a valid sitemap header')
      const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
      expect(locs.length === found, `${locs.length} <loc> entries but the page says ${found}`)
      expect(locs.every((u) => u.startsWith('https://slidesdone.app')), `a page from another site: ${locs.find((u) => !u.startsWith('https://slidesdone.app'))}`)
      expect(locs.includes('https://slidesdone.app/') || locs.includes('https://slidesdone.app'), 'the home page is not listed')
      expect(new Set(locs).size === locs.length, 'a page is listed twice')
      expect((await p.getByLabel('Sitemap XML').inputValue()) === xml, 'the copy box differs from the download')
      expect(errs.length === 0, `errors: ${errs[0]}`)
    } finally { await ctx.close() }
  })

  await s.check('sitemap generator: a private address and a non-address are refused with a plain message (nothing crawled)', null, async () => {
    const ctx = await b.newContext(PHONE); const p = await ctx.newPage()
    try {
      await p.goto(`${WEB}/free-tools/sitemap-generator`, { waitUntil: 'networkidle' })
      for (const bad of ['http://192.168.1.1', 'localhost:3000', 'not a website']) {
        await p.getByLabel('Website address').fill(bad)
        await p.getByRole('button', { name: 'Generate sitemap' }).click()
        const alert = p.locator('p[role=alert]') // not getByRole: Next's route announcer is also role=alert
        await alert.waitFor({ timeout: 30_000 })
        const msg = await alert.innerText()
        expect(msg.length > 10 && !/Something went wrong/i.test(msg), `"${bad}" gave: ${msg}`)
        expect((await p.getByRole('heading', { name: /Your sitemap for/ }).count()) === 0, `"${bad}" produced a sitemap`)
      }
    } finally { await ctx.close() }
  })

  await b.close()
  return s.done()
}
