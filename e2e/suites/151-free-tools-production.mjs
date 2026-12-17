import { createRequire } from 'node:module'
import { WEB, expect, launch, suite } from '../lib.mjs'

/**
 * FREE TOOLS, production-readiness QA (owner, 2026-12-11: "do QA test end to end, then mark it production ready"). Run against a PRODUCTION build (next build + next start).
 *  A. Every one of the 13 tool pages, on a computer and on a phone: loads, one H1, the tool is there, no script errors, no sideways scroll, every picture loads,
 *     the title fits, valid structured data, and every link on the page that stays on our site answers.
 *  B. The hub lists every tool; the old addresses of Text to PPT and Video to PPT move to the new ones for good (308).
 *  D. The "make a deck from X" tools (2026-12-17): Word, Excel, ChatGPT answer, notes, pictures (read in the browser) and a link each give their free outline on
 *     the page and hand it to the editor. Their outlines are made by code, so these checks make no AI call (the URL check reads one real Wikipedia article).
 *  C. PDF to PPT (rebuilt 2026-12-11) end to end: a text PDF becomes a valid PowerPoint with its words; a scanned page with OCR comes back as editable words;
 *     without OCR the scanned page is kept as a picture and the visitor is told; a file that is not a PDF is refused with a message; the new sections are all there.
 * The AI tools' own flows are proven by suites 141 (outline, script, PDF to presentation), 37 (audio/video) and 38 (script); the PDF tools by 104, 106, 107, 40, 62, 67, 117.
 * This suite makes no AI call.
 *   E2E_WEB=http://localhost:3100 node e2e/run.mjs 151-free-tools-production
 */
const web = createRequire(new URL('../../apps/web/package.json', import.meta.url))
const { PDFDocument, StandardFonts } = web('pdf-lib')
const { unzipSync, strFromU8, zipSync, strToU8 } = createRequire(new URL('../../services/api/package.json', import.meta.url))('fflate')

const TOOLS = ['pdf-editor', 'presentation-outline-generator', 'pdf-to-presentation', 'pdf-to-ppt', 'merge-pdf', 'split-pdf', 'organize-pdf', 'compress-pdf', 'pdf-to-jpg', 'sitemap-generator', 'youtube-to-ppt', 'video-to-ppt', 'text-to-ppt', 'word-to-ppt', 'excel-to-ppt', 'chatgpt-to-ppt', 'notes-to-ppt', 'image-to-ppt', 'url-to-ppt']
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


// ── the "make a deck from X" tools (2026-12-17): the free outline appears on the page, and "Make slides" hands it to the editor (the editor's address is answered
//    here, so no other server is touched). No AI: the outlines are made by code.
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const wpara = (t, style) => `<w:p>${style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : ''}<w:r><w:t xml:space="preserve">${esc(t)}</w:t></w:r></w:p>`
const witem = (t) => `<w:p><w:pPr><w:pStyle w:val="ListParagraph"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr></w:pPr><w:r><w:t>${esc(t)}</w:t></w:r></w:p>`
const WSTYLES = '<w:styles><w:style w:styleId="Title"><w:name w:val="Title"/></w:style><w:style w:styleId="Heading1"><w:name w:val="heading 1"/></w:style></w:styles>'
const sampleDocx = () => Buffer.from(zipSync({ '[Content_Types].xml': strToU8('<Types/>'), 'word/styles.xml': strToU8(WSTYLES), 'word/document.xml': strToU8(`<w:document><w:body>${
  wpara('Harbour Clinic Annual Report', 'Title') + wpara('Background', 'Heading1') + wpara('The clinic opened in 2019 and serves three villages.')
  + wpara('What changed this year', 'Heading1') + witem('Waiting times fell from 40 to 25 minutes') + witem('Evening hours until 8 pm') + wpara('Next year', 'Heading1') + wpara('Add a pharmacy.')}</w:body></w:document>`) }))
/** the tool's own outline (its numbered slide list), not the "How it works" steps */
const outlineItems = (p) => p.getByRole('list', { name: 'Slides' }).locator(':scope > li').allInnerTexts()
/** presses the "Make slides" button and proves the browser goes to the editor with a draft id (the editor itself is not loaded) */
async function handsOff(p, button) {
  await p.context().route(/\/start\?draft=/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>editor</title>' }))
  await Promise.all([p.waitForURL(/\/start\?draft=[A-Za-z0-9_-]{10,}/, { timeout: 20_000 }), p.getByRole('button', { name: button }).click()])
}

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

  await s.check('the free tools hub lists every tool', null, async () => {
    const html = await (await fetch(`${WEB}/free-tools`)).text()
    const missing = TOOLS.filter((t) => !html.includes(`href="/free-tools/${t}"`))
    expect(missing.length === 0, `not listed: ${missing.join(', ')}`)
  })


  await s.check('Word to PPT: a .docx becomes an outline from its headings on the page (phone), and "Make slides" hands it to the editor; a PDF is refused in words', null, async () => {
    const ctx = await b.newContext(PHONE); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)))
    try {
      await p.goto(`${WEB}/free-tools/word-to-ppt`, { waitUntil: 'networkidle' })
      await p.getByLabel('Choose a Word document').setInputFiles({ name: 'clinic.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: sampleDocx() })
      await p.getByRole('heading', { name: 'Harbour Clinic Annual Report' }).waitFor({ timeout: 30_000 })
      const items = await outlineItems(p)
      expect(items.length === 3 && /Background/.test(items[0]) && /Waiting times fell from 40 to 25 minutes/.test(items[1]) && /Add a pharmacy/.test(items[2]), `outline: ${items.join(' / ')}`)
      await handsOff(p, 'Make slides from this document')
      await p.goto(`${WEB}/free-tools/word-to-ppt`, { waitUntil: 'networkidle' })
      await p.getByLabel('Choose a Word document').setInputFiles({ name: 'report.pdf', mimeType: 'application/pdf', buffer: await textPdf(1) })
      await p.locator('p[role=alert]').filter({ hasText: /Word document/ }).waitFor({ timeout: 10_000 })
      expect(errs.length === 0, `errors: ${errs[0]}`)
    } finally { await ctx.close() }
  })


  await s.check('the old addresses move for good: /free-tools/script-to-slides → /free-tools/text-to-ppt, /free-tools/video-to-slides → /free-tools/video-to-ppt (308)', null, async () => {
    for (const [from, to] of [['script-to-slides', 'text-to-ppt'], ['video-to-slides', 'video-to-ppt']]) {
      const r = await fetch(`${WEB}/free-tools/${from}`, { redirect: 'manual' })
      expect(r.status === 308 && new URL(r.headers.get('location'), WEB).pathname === `/free-tools/${to}`, `${from} answers ${r.status} → ${r.headers.get('location')}`)
    }
  })

  await s.check('Excel to PPT: a workbook shows its tables, typed columns and a chart drawn from its own figures (computer), and "Make slides" hands it to the editor', null, async () => {
    const ctx = await b.newContext(DESKTOP); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)))
    try {
      await p.goto(`${WEB}/free-tools/excel-to-ppt`, { waitUntil: 'networkidle' })
      await p.getByLabel('Choose a spreadsheet').setInputFiles({ name: 'growth.csv', mimeType: 'text/csv', buffer: Buffer.from('Region,Quarter,Growth\nNorth,Q1,8%\nNorth,Q2,12.5%\nSouth,Q1,5%\nSouth,Q2,4.2%\nWest,Q1,19%\nWest,Q2,10.5%\n') })
      await p.getByRole('list', { name: 'Tables found' }).waitFor({ timeout: 30_000 })
      const card = await p.getByRole('list', { name: 'Tables found' }).innerText()
      expect(/Growth · figures \(%\)/.test(card) && /a line chart of Growth by Quarter, one line each for North, South, West/.test(card), `card: ${card.slice(0, 300)}`)
      expect((await p.locator('svg[role=img]').count()) === 1 && (await p.locator('svg[role=img] polyline').count()) === 3, 'the chart drawing is missing')
      await handsOff(p, 'Make slides from this spreadsheet')
      expect(errs.length === 0, `errors: ${errs[0]}`)
    } finally { await ctx.close() }
  })

  await s.check('ChatGPT to PPT: the example answer becomes a clean 5-slide outline (no ** or emoji, the chat closer gone) and "Make slides" hands it to the editor (phone)', null, async () => {
    const ctx = await b.newContext(PHONE); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)))
    try {
      await p.goto(`${WEB}/free-tools/chatgpt-to-ppt`, { waitUntil: 'networkidle' })
      await p.getByRole('button', { name: 'Try an example' }).click()
      await p.getByRole('button', { name: 'Make my slide outline' }).click()
      await p.getByRole('heading', { name: 'Less Waste, Better Lunches' }).waitFor({ timeout: 30_000 })
      const items = await outlineItems(p)
      expect(items.length === 5 && /The problem/.test(items[0]) && /45 kg/.test(items[0]) && /The ask/.test(items[4]), `outline: ${items.join(' / ').slice(0, 300)}`)
      expect(!/\*\*|###|Let me know|Visual:/.test(items.join(' ')), 'chat noise left in the outline')
      await handsOff(p, 'Make slides from this outline')
      expect(errs.length === 0, `errors: ${errs[0]}`)
    } finally { await ctx.close() }
  })

  await s.check('Notes to PPT: the example notes become slides from their own heading lines with no AI, and the photo button is there', null, async () => {
    const ctx = await b.newContext(DESKTOP); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)))
    try {
      await p.goto(`${WEB}/free-tools/notes-to-ppt`, { waitUntil: 'networkidle' })
      expect(await p.getByRole('button', { name: 'Read a photo of my notes' }).isVisible(), 'no photo button')
      await p.getByRole('button', { name: 'Try an example' }).click()
      await p.getByRole('button', { name: 'Make my slide outline' }).click()
      await p.getByRole('heading', { name: 'Biology lecture 4: cells' }).waitFor({ timeout: 30_000 })
      const items = await outlineItems(p)
      expect(items.length === 4 && /Cells/.test(items[0]) && /mitochondria make ATP/.test(items[1]) && /12 March/.test(items[3]), `outline: ${items.join(' / ').slice(0, 300)}`)
      expect(/made from your own headings and lists, with no AI/.test(await p.locator('main').innerText()), 'the outline does not say it was made without AI')
      expect(errs.length === 0, `errors: ${errs[0]}`)
    } finally { await ctx.close() }
  })

  await s.check('Image to PPT: a picture of a slide is read IN THE BROWSER (nothing uploaded), its words become an outline, and "Make slides" hands it to the editor', null, async () => {
    const shot = await (async () => { const c = await b.newContext({ viewport: { width: 1280, height: 720 } }); const q = await c.newPage(); await q.setContent('<body style="margin:0;background:#fff;font-family:Arial"><div style="padding:60px 80px"><h1 style="font-size:60px;margin:0 0 40px">Supply and demand</h1><p style="font-size:34px">Price rises when demand is higher than supply</p><p style="font-size:34px">The market settles at the equilibrium price</p></div></body>'); const png = await q.screenshot(); await c.close(); return png })()
    const ctx = await b.newContext(DESKTOP); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)))
    const uploads = []; p.on('request', (r) => { if (r.method() === 'POST' && r.postDataBuffer()?.includes(Buffer.from('IHDR'))) uploads.push(r.url()) })
    try {
      await p.goto(`${WEB}/free-tools/image-to-ppt`, { waitUntil: 'networkidle' })
      await p.getByLabel('Choose pictures').setInputFiles({ name: 'lecture-slide.png', mimeType: 'image/png', buffer: shot })
      const box = p.getByLabel('Text read from picture 1')
      await p.waitForFunction(() => /equilibrium/i.test(document.querySelector('textarea[aria-label="Text read from picture 1"]')?.value ?? ''), null, { timeout: 120_000 })
      expect(/Supply and demand/i.test(await box.inputValue()), `read: ${(await box.inputValue()).slice(0, 120)}`)
      await p.getByRole('button', { name: 'Make my slide outline' }).click()
      await p.getByRole('list', { name: 'Slides' }).waitFor({ timeout: 30_000 })
      const items = await outlineItems(p)
      expect(items.length === 1 && /Supply and demand/i.test(items[0]) && /equilibrium/i.test(items[0]), `outline: ${items.join(' / ')}`)
      expect(uploads.length === 0, `the picture was uploaded to ${uploads[0]}`)
      await handsOff(p, 'Make slides from my pictures')
      expect(errs.length === 0, `errors: ${errs[0]}`)
    } finally { await ctx.close() }
  })

  // the free tools allow 6 requests a minute per visitor (free-tools/limits.ts freeToolBurst): the five checks above used five, and this one makes two
  await new Promise((r) => setTimeout(r, 61_000))
  await s.check('URL to PPT: a Wikipedia link is read through Wikipedia (sections become slides, no References slide), and a private address is refused in words', null, async () => {
    const ctx = await b.newContext(PHONE); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)))
    try {
      await p.goto(`${WEB}/free-tools/url-to-ppt`, { waitUntil: 'networkidle' })
      await p.getByLabel('Paste a web page or Wikipedia link').fill('http://192.168.1.1/admin')
      await p.getByRole('button', { name: 'Get the outline' }).click()
      await p.locator('p[role=alert]').waitFor({ timeout: 20_000 })
      await p.getByRole('button', { name: 'Wikipedia: Photosynthesis' }).click()
      await p.getByRole('button', { name: 'Get the outline' }).click()
      await p.getByRole('heading', { name: 'Photosynthesis', exact: true }).waitFor({ timeout: 30_000 })
      const items = await outlineItems(p)
      expect(items.length >= 4 && /About Photosynthesis/.test(items[0]), `outline: ${items.map((x) => x.split('\n')[1]).join(' / ').slice(0, 300)}`)
      expect(!items.some((x) => /^\d*\s*(References|See also|External links)/m.test(x.split('\n').slice(0, 2).join(' '))), 'a references slide is in the outline')
      expect(/Wikipedia article/.test(await p.locator('main').innerText()), 'the source line is missing')
      await handsOff(p, 'Make slides from this page')
      expect(errs.length === 0, `errors: ${errs[0]}`)
    } finally { await ctx.close() }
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
