// Pictures for blog article 1 (docs/blog/01-how-to-turn-a-pdf-into-a-presentation.md): real captures of our own free tools plus our own drawn graphics.
// No picture here is AI-generated. Needs the website (E2E_WEB) and API running; "capture" makes one real model call (the free PDF to Presentation tool).
//   RAW=<dir> E2E_WEB=http://localhost:3100 node e2e/make-blog-media.mjs capture    raw captures of the two free tools into RAW
//   RAW=<dir> node e2e/make-blog-media.mjs compose                                   the finished pictures into docs/blog/media/01-pdf-to-presentation (annotations and the two drawn graphics)
import { mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { WEB, launch } from './lib.mjs'

const RAW = process.env.RAW
const web = createRequire(new URL('../apps/web/package.json', import.meta.url))
const { PDFDocument, StandardFonts, rgb } = web('pdf-lib')

/** a clean sample report we write ourselves (no real content) */
export async function samplePdf() {
  const doc = await PDFDocument.create(); const h = await doc.embedFont(StandardFonts.HelveticaBold); const f = await doc.embedFont(StandardFonts.Helvetica)
  const p = doc.addPage([595, 842])
  p.drawRectangle({ x: 0, y: 742, width: 595, height: 100, color: rgb(0.1, 0.25, 0.8) })
  p.drawText('Solar Rooftops for Small Factories', { x: 40, y: 790, size: 24, font: h, color: rgb(1, 1, 1) })
  p.drawText('2026 feasibility report', { x: 40, y: 762, size: 13, font: f, color: rgb(0.9, 0.93, 1) })
  p.drawText('Key findings', { x: 40, y: 700, size: 16, font: h, color: rgb(0.1, 0.1, 0.15) })
  ;['Small factories spend 18 percent of operating cost on electricity.', 'A 50 kW rooftop system costs about 22 lakh rupees and produces 70,000 units a year.', 'We measured 12 factories in Rajkot for six months: payback averaged 3.8 years.', 'Factories with daytime shifts saw the best results; net metering decides most of the value.'].forEach((t, i) => p.drawText(`•  ${t}`, { x: 40, y: 672 - i * 22, size: 11, font: f, color: rgb(0.15, 0.15, 0.2) }))
  p.drawText('Recommendation', { x: 40, y: 560, size: 16, font: h, color: rgb(0.1, 0.1, 0.15) })
  p.drawText('Start with daytime factories, use net metering, and sign a maintenance contract.', { x: 40, y: 536, size: 11, font: f, color: rgb(0.15, 0.15, 0.2) })
  return Buffer.from(await doc.save())
}

if (process.argv[2] === 'capture') {
  mkdirSync(RAW, { recursive: true })
  const b = await launch()
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 })
  const p = await ctx.newPage()
  const pdf = { name: 'solar-report.pdf', mimeType: 'application/pdf', buffer: await samplePdf() }
  await p.goto(`${WEB}/free-tools/pdf-to-ppt`, { waitUntil: 'networkidle' })
  await p.getByLabel(/Choose a PDF/).first().setInputFiles(pdf)
  await p.waitForTimeout(1500)
  await p.screenshot({ path: `${RAW}/v3-converter.png` })
  await p.goto(`${WEB}/free-tools/pdf-to-presentation`, { waitUntil: 'networkidle' })
  await p.getByLabel('Choose a PDF').setInputFiles(pdf)
  await p.getByRole('button', { name: 'Create from PDF' }).click()
  await p.getByRole('button', { name: /Make this a designed, editable presentation/ }).waitFor({ timeout: 90_000 })
  await p.waitForTimeout(800)
  // the result card only (the whole page would show the sticky header halfway down)
  const card = p.locator('div').filter({ has: p.getByRole('heading', { name: 'Solar Rooftops for Small Factories' }) }).filter({ has: p.getByRole('button', { name: /Make this a designed/ }) }).last()
  await p.addStyleTag({ content: 'header,nav{position:static !important}' })
  await card.screenshot({ path: `${RAW}/v9-result.png` })
  await b.close()
  console.log('captured')
}

if (process.argv[2] === 'compose') {
  const OUT = new URL('../docs/blog/media/01-pdf-to-presentation/', import.meta.url).pathname
  const GM = new URL('../apps/web/public/guide-media/', import.meta.url).pathname
  mkdirSync(OUT, { recursive: true })
  const uri = (path, type) => `data:${type};base64,${readFileSync(path).toString('base64')}`
  const ACCENT = '#d13f0f', INK = '#181b25', BLUE = '#1d3fd1'
  const CSS = `*{box-sizing:border-box}body{margin:0;font-family:Inter,-apple-system,"Segoe UI",Roboto,sans-serif;color:${INK}}
  .badge{position:absolute;width:30px;height:30px;border-radius:50%;background:${ACCENT};color:#fff;font-weight:800;font-size:16px;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 1px 4px #0005}
  .ring{position:absolute;border:3px solid ${ACCENT};border-radius:10px}`
  const b = await launch()
  const ctx = await b.newContext({ deviceScaleFactor: 2 })
  const p = await ctx.newPage()
  async function render(name, w, h, html) {
    await p.setViewportSize({ width: w, height: h })
    await p.setContent(`<style>${CSS}</style><body>${html}</body>`)
    await p.waitForTimeout(150)
    await p.screenshot({ path: `${OUT}${name}.png`, clip: { x: 0, y: 0, width: w, height: h } })
    console.log('  ', name)
  }
  /** a crop of a screenshot (x,y,w,h in the picture's own 1x pixels) with rings and numbered badges placed in crop coordinates */
  const crop = (src, type, scale, [x, y, w, h], marks) => `<div style="position:relative;width:${w}px;height:${h}px;overflow:hidden;background:#fff"><img src="${uri(src, type)}" style="position:absolute;left:${-x}px;top:${-y}px;width:${scale}px">${marks}</div>`
  const ring = (x, y, w, h) => `<div class="ring" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"></div>`
  const badge = (n, x, y) => `<div class="badge" style="left:${x}px;top:${y}px">${n}</div>`

  // V1: the one decision the article is about (also the cover)
  const page = `<div style="position:absolute;left:70px;top:150px;width:250px;height:330px;background:#fff;border:3px solid ${INK};border-radius:14px;box-shadow:6px 7px 0 ${INK};padding:26px 24px">
    <div style="height:30px;background:${BLUE};border-radius:6px;width:80%"></div><div style="margin-top:20px;height:10px;background:#cbd5e1;border-radius:5px"></div><div style="margin-top:12px;height:10px;background:#cbd5e1;border-radius:5px;width:92%"></div><div style="margin-top:12px;height:10px;background:#cbd5e1;border-radius:5px;width:85%"></div>
    <div style="margin-top:26px;height:72px;background:#e2e8f0;border-radius:8px"></div><div style="margin-top:22px;height:10px;background:#cbd5e1;border-radius:5px"></div><div style="margin-top:12px;height:10px;background:#cbd5e1;border-radius:5px;width:70%"></div></div>
    <div style="position:absolute;left:70px;top:496px;width:250px;text-align:center;font-weight:800;font-size:22px">Your PDF</div>`
  const box = (top, color, title, line1, line2, mini) => `<div style="position:absolute;left:700px;top:${top}px;width:430px;height:190px;background:#fff;border:3px solid ${INK};border-radius:16px;box-shadow:6px 7px 0 ${INK};padding:24px 28px">
    <div style="display:inline-block;background:${color};color:#fff;font-weight:800;font-size:22px;padding:4px 16px;border-radius:999px">${title}</div>
    <div style="margin-top:16px;font-size:23px;font-weight:700;line-height:1.3">${line1}</div><div style="margin-top:8px;font-size:19px;color:#475569;line-height:1.35">${line2}</div></div>`
  const arrow = (d) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`
  await render('pdf-to-presentation-two-paths', 1200, 630, `<div style="position:relative;width:1200px;height:630px;background:#f4f6fb">
    <div style="position:absolute;left:70px;top:48px;font-weight:800;font-size:40px">One PDF, two ways to get slides</div>
    ${page}
    <svg style="position:absolute;left:0;top:0" width="1200" height="630" viewBox="0 0 1200 630">${arrow('M335 280 C 500 280, 520 200, 680 200')}${arrow('M660 186 L 684 200 L 660 214')}${arrow('M335 350 C 500 350, 520 450, 680 450')}${arrow('M660 436 L 684 450 L 660 464')}</svg>
    ${box(112, BLUE, 'Convert', 'Same look, every page a slide', 'The words become text you can edit. Best when people will read it.')}
    ${box(354, ACCENT, 'Rebuild', 'A shorter talk with a story', 'AI reads the document and designs a new deck. Best when you will present it.')}
    </div>`)

  // V8: a vague prompt and a specific one (the same example as the article's first example)
  const mark = (label, text) => `<span style="background:#fde7c8;border-bottom:3px solid ${ACCENT};padding:0 3px;border-radius:3px">${text}</span><sup style="color:${ACCENT};font-weight:800;font-size:15px"> ${label}</sup>`
  await render('prompt-vague-and-specific', 1600, 760, `<div style="position:relative;width:1600px;height:760px;background:#f4f6fb">
    <div style="position:absolute;left:60px;top:44px;font-weight:800;font-size:40px">The same PDF, two prompts</div>
    <div style="position:absolute;left:60px;top:130px;width:660px;height:520px;background:#fff;border:3px solid ${INK};border-radius:18px;box-shadow:6px 7px 0 ${INK};padding:34px 40px">
      <div style="font-weight:800;font-size:24px;color:#64748b;letter-spacing:.04em;text-transform:uppercase">Vague</div>
      <div style="margin-top:26px;font-size:34px;line-height:1.45;background:#f8fafc;border:2px solid #cbd5e1;border-radius:12px;padding:24px 28px">Make a presentation from this PDF.</div>
      <div style="margin-top:34px;font-size:26px;line-height:1.5;color:#475569">The AI has to guess who is listening, how long you have, what you want from them, and what to skip.</div></div>
    <div style="position:absolute;left:800px;top:130px;width:740px;height:520px;background:#fff;border:3px solid ${INK};border-radius:18px;box-shadow:6px 7px 0 ${INK};padding:34px 40px">
      <div style="font-weight:800;font-size:24px;color:${BLUE};letter-spacing:.04em;text-transform:uppercase">Specific</div>
      <div style="margin-top:26px;font-size:34px;line-height:1.65;background:#f8fafc;border:2px solid #cbd5e1;border-radius:12px;padding:24px 28px">Make a ${mark('length', '7 slide')} presentation for ${mark('audience', 'the finance committee')} from this report. Lead with ${mark('goal', 'the three decisions we need')}. Leave out ${mark('skip', 'the appendix')}.</div>
      <div style="margin-top:34px;font-size:26px;line-height:1.5;color:#475569">Length, audience, goal and what to leave out. All four are in one sentence.</div></div>
    </div>`)

  // V3: the converter with its two modes (a real capture; the file is a sample report we wrote)
  const v3 = `${process.env.RAW}/v3-converter.png`
  await render('pdf-to-ppt-no-ocr-or-ocr', 903, 407, crop(v3, 'image/png', 1280, [190, 357, 903, 407], `${badge(1, 22, 22)}${badge(2, 22, 180)}${badge(2, 836, 180)}`))

  // V9: the free PDF to Presentation result, from the slide outline down (a real run on the sample report; the summary above it is cropped away)
  await render('pdf-to-presentation-outline-result', 868, 790, crop(`${process.env.RAW}/v9-result.png`, 'image/png', 880, [8, 462, 868, 790], ''))

  // V5, V6, V7: crops of the real product screens we already record for the guides, with numbered marks
  await render('add-sources-upload-file', 512, 212, crop(`${GM}sources-dialog.jpg`, 'image/jpeg', 1440, [464, 248, 512, 212], `${ring(20, 64, 98, 38)}${badge(1, 4, 48)}${ring(20, 156, 436, 52)}${badge(2, 4, 142)}`))
  await render('prompt-box-with-pdf-attached', 862, 272, crop(`${GM}home-with-file.jpg`, 'image/jpeg', 1440, [410, 250, 862, 272], `${ring(20, 126, 248, 36)}${badge(1, 4, 110)}`))
  await render('here-is-what-i-understood', 772, 380, crop(`${GM}create-understood.jpg`, 'image/jpeg', 1440, [334, 282, 772, 380], `${ring(10, 44, 752, 70)}${badge(1, 738, 28)}${ring(10, 342, 380, 26)}${badge(2, 386, 330)}`))
  await b.close()
  console.log('composed')
}
