import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { WEB, expect, launch, suite } from '../lib.mjs'

/**
 * The free PDF → PowerPoint converter keeps the parts of a page as separate, editable PowerPoint objects (a designed deck exported to PDF, like a Canva export):
 *  - a paragraph is ONE text box (click it, the whole paragraph is selected), a heading keeps its two lines in one box;
 *  - a photo is a picture of its own (selectable, "Change picture"), its rounded corners transparent;
 *  - a chart is a picture of its own with its labels as words on top;
 *  - the background holds neither the photo nor the chart (moving them never moves the background, nothing is left behind);
 *  - there is no "OCR or not" choice: every page is made editable (a page that is only a picture is read with OCR by itself).
 * The test PDF is drawn here (pdf-lib) from the site's own template photos. No AI is used.
 */
const web = createRequire(new URL('../../apps/web/package.json', import.meta.url))
const { PDFDocument, StandardFonts, rgb } = web('pdf-lib')
const { unzipSync, strFromU8 } = createRequire(new URL('../../services/api/package.json', import.meta.url))('fflate')
const PHOTOS = new URL('../../apps/web/public/template-assets/w768/', import.meta.url).pathname
const DARK = [0x26 / 255, 0x25 / 255, 0x24 / 255], CREAM = [0xff / 255, 0xfd / 255, 0xf0 / 255]
const W = 1280, H = 720
const BODY = ['Lorem ipsum dolor sit amet, consectetur adipiscing', 'elit. Suspendisse sed purus hendrerit, consequat eros', 'at, faucibus leo. Duis ornare tempus lacus id porta.']

async function makeDeck(b) {
  // a photo with rounded corners over the dark page colour (the corners are the page colour, as in a clipped photo)
  const file = readdirSync(PHOTOS).filter((f) => f.endsWith('.jpg'))[0]
  const p0 = await (await b.newContext()).newPage()
  const photoB64 = readFileSync(join(PHOTOS, file)).toString('base64')
  await p0.setContent(`<body style="margin:0;background:#262524"><div id="d" style="width:480px;height:340px;background:#262524;padding:0"><img style="width:480px;height:340px;object-fit:cover;border-radius:34px" src="data:image/jpeg;base64,${photoB64}"></div></body>`)
  await p0.waitForTimeout(300)
  const png = await p0.locator('#d').screenshot({ type: 'png' })
  await p0.context().close()

  const doc = await PDFDocument.create()
  const reg = await doc.embedFont(StandardFonts.Helvetica), bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const photo = await doc.embedPng(png)
  const mk = (title2, chart) => {
    const p = doc.addPage([W, H])
    p.drawRectangle({ x: 0, y: 0, width: W, height: H, color: rgb(...DARK) })
    p.drawSvgPath('M 0 0 L 90 0 L 90 720 L 0 720 Z', { x: W - 70, y: H, color: rgb(...CREAM) }) // a side panel running off the page
    p.drawText('Impact Inc', { x: 120, y: H - 120, size: 22, font: reg, color: rgb(1, 1, 1) })
    for (let i = 0; i < 4; i++) p.drawCircle({ x: 1080 + i * 36, y: H - 110, size: 11, color: rgb(...CREAM) })
    p.drawLine({ start: { x: 330, y: 70 }, end: { x: 1130, y: 70 }, thickness: 2, color: rgb(...CREAM) })
    p.drawText('www.reallygreatsite.com', { x: 120, y: 66, size: 16, font: reg, color: rgb(1, 1, 1) })
    p.drawText(title2[0], { x: 600, y: H - 280, size: 84, font: bold, color: rgb(...CREAM) })
    p.drawText(title2[1], { x: 600, y: H - 368, size: 84, font: bold, color: rgb(...CREAM) })
    BODY.forEach((l, i) => p.drawText(l, { x: 612, y: H - 430 - i * 20, size: 14.5, font: reg, color: rgb(1, 1, 1) }))
    if (!chart) p.drawImage(photo, { x: 60, y: 220, width: 480, height: 340 })
    else {
      // a chart: grid lines, four bars, axis numbers and category names (all drawn shapes and words, no picture)
      for (const [i, v] of [0, 20, 40, 60, 80].entries()) {
        p.drawRectangle({ x: 150, y: 140 + i * 90, width: 420, height: 1, color: rgb(0.35, 0.35, 0.35) })
        p.drawText(String(v), { x: 112, y: 134 + i * 90, size: 13, font: reg, color: rgb(1, 1, 1) })
      }
      for (const [i, [name, h]] of [['Sales', 330], ['Finance', 255], ['Marketing', 190], ['HR', 130]].entries()) {
        p.drawRectangle({ x: 155 + i * 105, y: 140, width: 85, height: h, color: rgb(...CREAM) })
        p.drawText(name, { x: 160 + i * 105, y: 120, size: 13, font: reg, color: rgb(1, 1, 1) })
      }
    }
  }
  mk(['BUSINESS', 'CASE'], false)
  mk(['MARKET', 'ASSESSMENT'], true)
  // a table: header cells and body cells with white borders, the words in each cell centred on three lines
  {
    const p = doc.addPage([W, H])
    p.drawRectangle({ x: 0, y: 0, width: W, height: H, color: rgb(...DARK) })
    p.drawText('SWOT ANALYSIS', { x: 380, y: H - 150, size: 64, font: bold, color: rgb(...CREAM) })
    for (const [c, head] of ['STRENGTHS', 'WEAKNESSES', 'OPPORTUNITIES'].entries()) {
      const x = 150 + c * 330
      p.drawRectangle({ x, y: 400, width: 320, height: 70, color: rgb(0.8, 0.8, 0.76), borderColor: rgb(1, 1, 1), borderWidth: 2 })
      p.drawText(head, { x: x + 160 - bold.widthOfTextAtSize(head, 18) / 2, y: 428, size: 18, font: bold, color: rgb(0.1, 0.1, 0.1) })
      p.drawRectangle({ x, y: 160, width: 320, height: 240, color: rgb(...DARK), borderColor: rgb(1, 1, 1), borderWidth: 2 })
      ;['Lorem ipsum dolor sit', 'amet, consectetur', 'adipiscing elit sed purus'].forEach((l, i) => p.drawText(l, { x: x + 160 - reg.widthOfTextAtSize(l, 16) / 2, y: 300 - i * 22, size: 16, font: reg, color: rgb(1, 1, 1) }))
    }
  }
  return doc.save()
}

export default async function () {
  const s = suite('173-pdf-to-ppt-editable-parts')
  const dir = mkdtempSync(join(tmpdir(), 'pdf2ppt-parts-'))
  const b = await launch()
  try {
    const pdfPath = join(dir, 'deck.pdf'); writeFileSync(pdfPath, await makeDeck(b)); if (process.env.KEEP_PDF) writeFileSync(process.env.KEEP_PDF, readFileSync(pdfPath))
    const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1300, height: 900 } }); const p = await ctx.newPage()
    await p.goto(`${WEB}/free-tools/pdf-to-ppt`, { waitUntil: 'networkidle' })
    let zip
    await s.check('there is no "OCR or not" choice; one Convert button makes the file', p, async () => {
      const body = await p.locator('body').innerText()
      expect(!/\bNo OCR\b/.test(body) && (await p.getByRole('radio').count()) === 0, 'the page still asks "OCR or not"')
      await p.getByLabel('Choose a PDF').setInputFiles(pdfPath)
      await p.getByRole('button', { name: 'Convert to PowerPoint' }).click()
      const done = p.getByRole('button', { name: 'Download .pptx' })
      await done.waitFor({ timeout: 180000 })
      const [dl] = await Promise.all([p.waitForEvent('download'), done.click()])
      if (process.env.KEEP_PPTX) writeFileSync(process.env.KEEP_PPTX, readFileSync(await dl.path())) // to look at the file in PowerPoint
      zip = unzipSync(readFileSync(await dl.path()))
    })
    const slide = (i) => strFromU8(zip[`ppt/slides/slide${i}.xml`])
    const rels = (i) => strFromU8(zip[`ppt/slides/_rels/slide${i}.xml.rels`])
    const shapes = (xml) => xml.split('<p:sp>').slice(1).map((x) => x.split('</p:sp>')[0])
    const pics = (xml) => (xml.match(/<p:pic>/g) ?? []).length

    await s.check('a paragraph is ONE text box with all its lines (not a box per line)', p, async () => {
      for (const i of [1, 2]) {
        const boxes = shapes(slide(i)).filter((x) => x.includes('Lorem ipsum'))
        expect(boxes.length === 1, `slide ${i}: ${boxes.length} text boxes hold the paragraph`)
        expect(boxes[0].includes('consequat eros') && boxes[0].includes('lacus id porta'), `slide ${i}: the paragraph box is missing lines`)
      }
    })
    await s.check('a two-line heading is one text box that keeps its line break', p, async () => {
      const t1 = shapes(slide(1)).filter((x) => x.includes('BUSINESS')), t2 = shapes(slide(2)).filter((x) => x.includes('ASSESSMENT'))
      expect(t1.length === 1 && t1[0].includes('CASE'), 'BUSINESS and CASE are not one box')
      expect(t2.length === 1 && t2[0].includes('MARKET'), 'MARKET and ASSESSMENT are not one box')
      expect((t1[0].match(/<a:p>/g) ?? []).length === 2, 'the heading lost its line break')
    })
    await s.check('headings keep their weight (bold) on every page, the first one included', p, async () => {
      for (const [i, word] of [[1, 'BUSINESS'], [2, 'MARKET'], [3, 'SWOT']]) {
        const box = shapes(slide(i)).find((x) => x.includes(word))
        expect(box && /<a:rPr[^>]* b="1"/.test(box), `slide ${i}: the heading "${word}" lost its bold`)
      }
    })
    await s.check('a table: each cell\'s words are ONE centred text box, and the table is a picture of its own with the page colour behind it', p, async () => {
      const cells = shapes(slide(3)).filter((x) => x.includes('Lorem ipsum dolor sit'))
      expect(cells.length === 3, `${cells.length} text boxes for 3 cells`)
      expect(cells.every((c) => c.includes('amet, consectetur') && c.includes('adipiscing elit') && /algn="ctr"/.test(c)), 'a cell is split or not centred')
      expect(pics(slide(3)) === 2, `slide 3 has ${pics(slide(3))} pictures (background + table expected)`)
    })
    await s.check('the photo is a picture of its own (plus the background), the chart is a picture of its own; short single words stay text', p, async () => {
      expect(pics(slide(1)) === 2, `slide 1 has ${pics(slide(1))} pictures (background + photo expected)`)
      expect(pics(slide(2)) === 2, `slide 2 has ${pics(slide(2))} pictures (background + chart expected)`)
      expect(shapes(slide(2)).some((x) => x.includes('>Sales<')) && shapes(slide(2)).some((x) => x.includes('>Marketing<')), 'the chart labels are not words on the slide')
    })
    await s.check('the background holds neither the photo nor the chart: where they were it is the flat page colour', p, async () => {
      // the first picture of each slide is the background (drawn first); look at its pixels where the photo / the chart sit
      const probe = async (i, box) => {
        const m = [...rels(i).matchAll(/Target="\.\.\/media\/([^"]+)"/g)].map((x) => x[1])
        const bg = zip[`ppt/media/${m[0]}`]
        const b64 = Buffer.from(bg).toString('base64'), mime = /\.png$/i.test(m[0]) ? 'image/png' : 'image/jpeg'
        return p.evaluate(async ({ b64, mime, box }) => {
          const img = new Image(); img.src = `data:${mime};base64,${b64}`; await img.decode()
          const c = document.createElement('canvas'); c.width = img.width; c.height = img.height
          const g = c.getContext('2d'); g.drawImage(img, 0, 0)
          const k = img.width / 1280
          const d = g.getImageData(Math.round(box.x * k), Math.round(box.y * k), Math.round(box.w * k), Math.round(box.h * k)).data
          let off = 0
          for (let o = 0; o < d.length; o += 4) if (Math.abs(d[o] - 0x26) + Math.abs(d[o + 1] - 0x25) + Math.abs(d[o + 2] - 0x24) > 40) off++
          return off / (d.length / 4)
        }, { b64, mime, box })
      }
      const photoOff = await probe(1, { x: 90, y: 160, w: 420, h: 280 }) // well inside the photo (slide 1)
      const chartOff = await probe(2, { x: 160, y: 200, w: 400, h: 330 }) // the bars (slide 2)
      expect(photoOff < 0.02, `${Math.round(photoOff * 100)}% of the photo's place on the background is not page colour`)
      expect(chartOff < 0.02, `${Math.round(chartOff * 100)}% of the chart's place on the background is not page colour`)
    })
    await s.check('the file has no broken links and every picture has a type', p, async () => {
      const names = new Set(Object.keys(zip)); const bad = []
      for (const n of names) if (n.endsWith('.rels')) {
        const dir = n.replace(/_rels\/[^/]+$/, '')
        for (const [, t, mode] of strFromU8(zip[n]).matchAll(/Target="([^"]+)"(?: TargetMode="(\w+)")?/g)) {
          if (mode === 'External') continue
          const out = []; for (const x of (t.startsWith('/') ? t.slice(1) : dir + t).split('/')) x === '..' ? out.pop() : x !== '.' && out.push(x)
          if (!names.has(out.join('/')) && !/slideMaster/.test(n)) bad.push(`${n} → ${t}`)
        }
      }
      expect(bad.length === 0, bad.slice(0, 3).join(' | '))
    })
    await s.check('a photo that a frame crops (drawn bigger than the frame, clipped to it: how browsers and design tools export a photo that fills a rounded card) is the FRAME\'s size, not the whole image', p, async () => {
      const photoB64 = readFileSync(join(PHOTOS, readdirSync(PHOTOS).filter((f) => f.endsWith('.jpg'))[0])).toString('base64')
      const q = await (await b.newContext()).newPage()
      await q.setContent(`<style>@page{size:1280px 720px;margin:0}body{margin:0;background:#f7f4ee}img{position:absolute;right:64px;top:70px;width:470px;height:580px;object-fit:cover;border-radius:18px}</style><h1 style="position:absolute;left:60px;top:70px;font:bold 54px Arial;color:#1d2433">Quarterly update</h1><img src="data:image/jpeg;base64,${photoB64}">`)
      const clipped = join(dir, 'clipped.pdf'); writeFileSync(clipped, await q.pdf({ width: '1280px', height: '720px', printBackground: true })); await q.context().close()
      await p.goto(`${WEB}/free-tools/pdf-to-ppt`, { waitUntil: 'networkidle' })
      await p.getByLabel('Choose a PDF').setInputFiles(clipped)
      await p.getByRole('button', { name: 'Convert to PowerPoint' }).click()
      const done = p.getByRole('button', { name: 'Download .pptx' })
      await done.waitFor({ timeout: 120000 })
      const [dl] = await Promise.all([p.waitForEvent('download'), done.click()])
      const z = unzipSync(readFileSync(await dl.path()))
      const xml = strFromU8(z['ppt/slides/slide1.xml'])
      const pic = (xml.match(/<p:pic>[\s\S]*?<\/p:pic>/g) ?? [])[1]
      expect(pic, `the photo is not a picture of its own (${(xml.match(/<p:pic>/g) ?? []).length} pictures, media: ${Object.keys(z).filter((n) => /media/.test(n)).join(',')})`)
      const [, cx, cy] = /<a:ext cx="(\d+)" cy="(\d+)"/.exec(pic)
      const want = 470 * 0.75 * 12700 // the frame, in EMU (a CSS pixel is 0.75 pt)
      expect(Math.abs(Number(cx) - want) / want < 0.08, `the photo is ${Math.round(Number(cx) / 12700)} pt wide, the frame is ${Math.round(want / 12700)} pt`)
      expect(Math.abs(Number(cy) - 580 * 0.75 * 12700) / (580 * 0.75 * 12700) < 0.08, 'the photo is not the frame\'s height')
    })
    await ctx.close()
  } finally { await b.close(); rmSync(dir, { recursive: true, force: true }) }
  return s.done()
}
