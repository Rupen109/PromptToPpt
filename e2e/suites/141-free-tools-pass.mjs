import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { WEB, expect, launch, suite } from '../lib.mjs'

/**
 * The free tools pass (2026-12-05), in a real browser against the real API and model:
 *  - the AI outline tools share one result: it can be edited (title, a slide's title and points, order, a slide removed or added), copied (says Copied),
 *    downloaded as .txt, asked again, and the deck is made from the outline AS EDITED (the draft's prompt carries the edits);
 *  - the outline is written in the language picked in the site header (never chosen: the language of what was given);
 *  - the PDF to presentation tool says plainly when a PDF is a scan (no "credits" wording for a visitor);
 *  - compress: a compact PDF offers Strong and another PDF; PDF to JPG offers another PDF;
 *  - PDF editor: Tick, Cross and Date place with one click and are in the saved file (the tick's and cross's strokes are drawn, the date is real text);
 *  - signing up is never promised a wrong number of credits.
 * It makes 4 model calls: run it once a minute at most (the free tools allow 6 a minute per visitor, and 20 a day: a local API restart resets the day count).
 */
const web = createRequire(new URL('../../apps/web/package.json', import.meta.url))
const { PDFDocument, StandardFonts } = web('pdf-lib')

async function textPdf(lines, pages = 1) {
  const doc = await PDFDocument.create(); const font = await doc.embedFont(StandardFonts.Helvetica)
  for (let i = 0; i < pages; i++) { const p = doc.addPage([595, 842]); lines.forEach((t, k) => p.drawText(t, { x: 50, y: 780 - k * 18, size: 11, font })) }
  return Buffer.from(await doc.save())
}
const REPORT = [
  'Solar Rooftops for Small Factories: 2026 Feasibility Report',
  'Small factories in Gujarat spend 18 percent of operating cost on electricity.',
  'A 50 kW rooftop system costs about 22 lakh rupees and produces 70,000 units a year.',
  'We measured 12 factories in Rajkot for six months. Payback was 3.8 years on average.',
  'Factories with daytime shifts saw the best results. Net metering decides most of the value.',
  'Recommendation: start with daytime factories, use net metering, sign a maintenance contract.',
]

export default async function () {
  const s = suite('141-free-tools-pass')
  const b = await launch()
  const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] })
  const p = await ctx.newPage()

  try {
    await s.check('outline: edit the result (title, slide, order, delete, add) → copy, download and the deck use the edited outline', p, async () => {
      await p.goto(`${WEB}/free-tools/presentation-outline-generator`, { waitUntil: 'networkidle' })
      await p.getByPlaceholder(/Salesforce/).fill('Rooftop solar for small factories in Gujarat')
      await p.locator('label', { hasText: /^Slides/ }).locator('select').selectOption('5')
      await p.getByRole('button', { name: 'Generate outline' }).click()
      const deck = p.getByRole('button', { name: /Turn this outline into a full presentation/ }); await deck.waitFor({ timeout: 90_000 })
      expect(await p.getByRole('list', { name: 'Slides' }).locator('> li').count() === 5, 'not 5 slides')
      await p.getByRole('button', { name: 'Edit outline' }).click()
      await p.getByLabel('Presentation title').fill('Solar pays back in Rajkot')
      await p.getByLabel('Slide 2 title').fill('Our own test slide title')
      await p.getByLabel('Slide 2 points, one per line').fill('First edited point\nSecond edited point')
      await p.getByRole('button', { name: 'Move slide 2 up' }).click() // → it is slide 1 now
      await p.getByRole('button', { name: 'Delete slide 5' }).click()
      await p.getByRole('button', { name: 'Add a slide' }).click()
      await p.getByLabel('Slide 5 title').fill('Questions and next steps')
      await p.getByLabel('Slide 5 points, one per line').fill('Send questions by Friday')
      await p.getByRole('button', { name: 'Done editing' }).click()
      await p.getByRole('button', { name: 'Copy', exact: true }).click()
      await p.getByRole('button', { name: 'Copied' }).waitFor()
      const clip = await p.evaluate(() => navigator.clipboard.readText())
      expect(clip.startsWith('Solar pays back in Rajkot') && /1\. Our own test slide title\n {3}- First edited point/.test(clip) && clip.includes('5. Questions and next steps'), `clipboard: ${clip.slice(0, 160)}`)
      const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Download .txt' }).click()])
      expect(dl.suggestedFilename() === 'Solar pays back in Rajkot.txt', `download name ${dl.suggestedFilename()}`)
      expect(readFileSync(await dl.path(), 'utf8') === clip, 'the download differs from the copy')
      const made = p.waitForRequest((r) => /\/api\/v1\/drafts$/.test(r.url()) && r.method() === 'POST')
      await Promise.all([p.waitForURL(/\/start\?draft=/, { timeout: 20_000 }), deck.click()])
      const prompt = JSON.parse((await made).postData() ?? '{}').prompt ?? ''
      expect(/titled "Solar pays back in Rajkot" with exactly 5 slides/.test(prompt) && prompt.includes('1. Our own test slide title — First edited point; Second edited point') && prompt.includes('5. Questions and next steps'), `draft prompt: ${prompt.slice(0, 300)}`)
    })

    await s.check('outline: the language picked in the header is the language of the outline; a refused "Try again" is said in the result card and the outline stays', p, async () => {
      await p.goto(`${WEB}/free-tools/presentation-outline-generator`, { waitUntil: 'networkidle' })
      await p.evaluate(() => localStorage.setItem('slidesdone:deck-language', 'es'))
      await p.reload({ waitUntil: 'networkidle' })
      const sent = p.waitForRequest((r) => r.url().includes('/free-tools/outline'))
      await p.getByPlaceholder(/Salesforce/).fill('Rooftop solar for small factories in Gujarat')
      await p.getByRole('button', { name: 'Generate outline' }).click()
      expect(JSON.parse((await sent).postData() ?? '{}').language === 'es', 'the header language was not sent')
      await p.getByRole('button', { name: /Turn this outline into a full presentation/ }).waitFor({ timeout: 90_000 })
      const first = await p.getByRole('list', { name: 'Slides' }).innerText()
      expect(/\b(de|para|los|las|del|el|en)\b/i.test(first) && !/\b(the|and|for|with)\b/i.test(first), `not Spanish: ${first.slice(0, 200)}`)
      // a refused "Try again" (the visitor's limit, a busy model) is said in the result card, where it was clicked, and the outline stays (answered here, no model call)
      await p.route('**/api/v1/free-tools/outline', (r) => r.fulfill({ status: 429, contentType: 'application/json', body: JSON.stringify({ success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests, slow down.' } }) }))
      await p.getByRole('button', { name: 'Try again' }).click()
      const card = p.getByRole('list', { name: 'Slides' }).locator('xpath=..')
      await card.getByRole('alert').filter({ hasText: 'Too many requests' }).waitFor({ timeout: 10_000 })
      expect(await p.getByRole('list', { name: 'Slides' }).innerText() === first, 'the outline changed or went away after a refused Try again')
      await p.unroute('**/api/v1/free-tools/outline')
      await p.evaluate(() => localStorage.removeItem('slidesdone:deck-language'))
    })

    await s.check('PDF to presentation: the result can be edited too; a scanned PDF is explained without "credits"', p, async () => {
      await p.goto(`${WEB}/free-tools/pdf-to-presentation`, { waitUntil: 'networkidle' })
      await p.getByLabel('Choose a PDF').setInputFiles({ name: 'report.pdf', mimeType: 'application/pdf', buffer: await textPdf(REPORT, 2) })
      await p.getByRole('button', { name: 'Create from PDF' }).click()
      await p.getByRole('button', { name: /Make this a designed, editable presentation/ }).waitFor({ timeout: 90_000 })
      expect(await p.getByRole('heading', { name: 'Key points', exact: true }).count() === 1 && await p.getByRole('button', { name: 'Edit outline' }).count() === 1, 'summary or editing missing')
      const scan = await PDFDocument.create(); scan.addPage([595, 842])
      const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
      scan.getPage(0).drawImage(await scan.embedPng(png), { x: 40, y: 40, width: 515, height: 760 })
      await p.getByLabel('Choose a PDF').setInputFiles({ name: 'scan.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await scan.save()) })
      await p.getByRole('button', { name: 'Create from PDF' }).click()
      const alert = p.getByRole('alert').filter({ hasText: /\w/ }).last(); await alert.waitFor({ timeout: 60_000 }) // (Next's route announcer is an empty role=alert on every page)
      const msg = await alert.innerText()
      expect(/scan/i.test(msg) && /PDF to PPT/i.test(msg) && !/credit/i.test(msg), `scan message: ${msg}`)
    })

    await s.check('compress: an already compact PDF offers Strong and another PDF', p, async () => {
      await p.goto(`${WEB}/free-tools/compress-pdf`, { waitUntil: 'networkidle' })
      await p.getByLabel('Choose a PDF').setInputFiles({ name: 'text.pdf', mimeType: 'application/pdf', buffer: await textPdf(REPORT) })
      await p.getByRole('button', { name: 'Compress PDF' }).click()
      await p.getByText('This PDF is already compact').waitFor({ timeout: 30_000 })
      await p.getByRole('button', { name: 'Try Strong' }).click() // compresses again at Strong at once
      await p.getByText('your original is as small as it gets').waitFor({ timeout: 30_000 })
      expect(await p.getByRole('radio', { name: /Strong/ }).isChecked(), 'Strong is not the chosen level')
      await p.getByRole('button', { name: 'Compress another PDF' }).click()
      await p.getByText('Drop your PDF here, or click to choose').waitFor()
    })

    await s.check('PDF to JPG: "Convert another PDF" starts again', p, async () => {
      await p.goto(`${WEB}/free-tools/pdf-to-jpg`, { waitUntil: 'networkidle' })
      await p.getByLabel('Choose a PDF').setInputFiles({ name: 'two.pdf', mimeType: 'application/pdf', buffer: await textPdf(REPORT, 2) })
      await p.getByRole('button', { name: 'Convert to JPG' }).click()
      await p.getByRole('button', { name: /Download all/ }).waitFor({ timeout: 60_000 })
      const chooser = p.waitForEvent('filechooser')
      await p.getByRole('button', { name: 'Convert another PDF' }).click()
      await chooser
      expect(await p.locator('img[alt^="Page"]').count() === 0, 'old pictures still shown')
    })

    await s.check('PDF editor: Tick, Cross and Date are placed with one click each and saved into the file', p, async () => {
      await p.goto(`${WEB}/free-tools/pdf-editor`, { waitUntil: 'networkidle' })
      await p.getByLabel('Choose a PDF').first().setInputFiles({ name: 'form.pdf', mimeType: 'application/pdf', buffer: await textPdf(['Name: ____________   Agree [  ]   Disagree [  ]   Date: __________']) })
      const stage = p.locator('[data-testid=stage]').first(); await stage.waitFor({ timeout: 30_000 })
      const box = await stage.boundingBox()
      const at = async (fx, fy) => p.mouse.click(box.x + box.width * fx, box.y + box.height * fy)
      await p.getByRole('button', { name: 'Tick', exact: true }).click(); await at(0.45, 0.07)
      await p.getByText('Tick added.').waitFor({ state: 'attached' })
      await p.getByRole('button', { name: 'Cross', exact: true }).click(); await at(0.65, 0.07)
      await p.getByRole('button', { name: 'Date', exact: true }).click(); await at(0.85, 0.07)
      await p.getByText('Date added. Click it to change it.').waitFor({ state: 'attached' })
      const today = await p.evaluate(() => new Date().toLocaleDateString(undefined, { day: '2-digit', month: '2-digit', year: 'numeric' }))
      const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Download edited PDF' }).click()])
      const bytes = readFileSync(await dl.path())
      const pdfjs = await import(new URL('../../apps/web/node_modules/pdfjs-dist/legacy/build/pdf.mjs', import.meta.url).href).catch(() => import(web.resolve('pdfjs-dist/legacy/build/pdf.mjs')))
      const d = await pdfjs.getDocument({ data: new Uint8Array(bytes), isEvalSupported: false }).promise
      const text = (await (await d.getPage(1)).getTextContent()).items.map((x) => x.str).join(' ')
      expect(text.includes(today), `date "${today}" not in the saved text: ${text.slice(0, 200)}`)
      const ops = await (await d.getPage(1)).getOperatorList()
      const strokes = ops.fnArray.filter((f) => f === pdfjs.OPS.stroke || f === pdfjs.OPS.constructPath).length
      expect(strokes >= 4, `tick and cross strokes not drawn (${strokes})`) // tick: 2 segments, cross: 2 strokes
    })

    await s.check('signing up is never promised a wrong number of credits on the tool pages', p, async () => {
      for (const path of ['/free-tools/video-to-slides', '/free-tools/presentation-outline-generator', '/free-tools/script-to-slides', '/free-tools/pdf-to-presentation']) {
        await p.goto(`${WEB}${path}`, { waitUntil: 'domcontentloaded' })
        const t = await p.locator('main').innerText()
        expect(!/\b100 (free )?credits\b/.test(t), `${path} still promises 100 credits`)
      }
    })
  } finally {
    await b.close()
  }
  return s.done()
}
