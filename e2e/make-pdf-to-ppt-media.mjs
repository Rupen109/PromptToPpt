/**
 * Makes the before/after pictures on /free-tools/pdf-to-ppt from a sample PDF we own (2026-12-10, content brief docs/seo/briefs/pdf-to-ppt-2026-12-10.md):
 *  1. a one-page sample PDF (our own words, one of our template photos, a simple chart) is printed by the browser;
 *  2. "before": that PDF's page, rendered by macOS (sips);
 *  3. it is converted by OUR converter on the page itself, exactly as a visitor does, and the .pptx is downloaded;
 *  4. "after": Microsoft PowerPoint opens that .pptx and exports the slide as a picture, and the text boxes PowerPoint holds are outlined on it
 *     (their positions read from the file), so the picture shows what is editable.
 * Needs: the web app running (E2E_WEB, default http://localhost:3100), macOS with Microsoft PowerPoint. Writes apps/web/public/free-tools/pdf-to-ppt/{before,after}.webp.
 *   E2E_WEB=http://localhost:3100 node e2e/make-pdf-to-ppt-media.mjs
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { WEB, launch } from './lib.mjs'

const ROOT = new URL('..', import.meta.url).pathname
const OUT = join(ROOT, 'apps/web/public/free-tools/pdf-to-ppt')
// sharp comes with Next.js (image optimisation), as in apps/web/scripts/make-template-thumbs.mts
const webRequire = createRequire(join(ROOT, 'apps/web/package.json'))
const sharp = createRequire(webRequire.resolve('next/package.json'))('sharp')
const work = mkdtempSync(join(tmpdir(), 'pdf2ppt-media-'))
mkdirSync(OUT, { recursive: true })

const photo = readFileSync(join(ROOT, 'apps/web/public/template-assets/w768/case-studies-1.jpg')).toString('base64')
const SAMPLE = `<!doctype html><html><head><style>
  @page { size: 1280px 720px; margin: 0 } * { box-sizing: border-box; margin: 0 }
  body { width: 1280px; height: 720px; font-family: Georgia, serif; background: #f7f4ee; color: #1d2433; position: relative; overflow: hidden }
  .band { position: absolute; left: 0; top: 0; width: 1280px; height: 14px; background: #1f6f5c }
  h1 { position: absolute; left: 72px; top: 70px; font-size: 52px; line-height: 1.1; width: 640px }
  .sub { position: absolute; left: 72px; top: 210px; font: 22px Arial, sans-serif; color: #4a5568 }
  ul { position: absolute; left: 92px; top: 280px; font: 24px/1.7 Arial, sans-serif; width: 600px }
  .chart { position: absolute; left: 72px; top: 520px; display: flex; gap: 18px; align-items: flex-end; height: 140px }
  .bar { width: 64px; background: #1f6f5c; border-radius: 6px 6px 0 0 }
  .label { position: absolute; left: 72px; top: 668px; font: 16px Arial, sans-serif; color: #4a5568 }
  img { position: absolute; right: 64px; top: 70px; width: 470px; height: 580px; object-fit: cover; border-radius: 18px }
</style></head><body>
  <div class="band"></div>
  <h1>Riverside Clinic: quarterly update</h1>
  <p class="sub">Operations team · Sample document</p>
  <ul><li>Waiting time down from 24 to 15 minutes</li><li>Two new evening sessions each week</li><li>Patient survey: 9 in 10 would recommend us</li></ul>
  <div class="chart"><div class="bar" style="height:60px"></div><div class="bar" style="height:85px"></div><div class="bar" style="height:110px"></div><div class="bar" style="height:138px"></div></div>
  <p class="label">Visits per week, Q1 to Q4 (sample figures)</p>
  <img src="data:image/jpeg;base64,${photo}" alt="">
</body></html>`

const b = await launch()
try {
  // 1. the sample PDF, printed by the browser (real text, so "No OCR" applies)
  const p1 = await (await b.newContext()).newPage()
  await p1.setContent(SAMPLE, { waitUntil: 'load' })
  const pdf = join(work, 'riverside-clinic-update.pdf')
  writeFileSync(pdf, await p1.pdf({ width: '1280px', height: '720px', printBackground: true }))

  // 2. before: the PDF page as macOS renders it
  execFileSync('sips', ['-s', 'format', 'png', '-Z', '1600', pdf, '--out', join(work, 'before.png')], { stdio: 'ignore' })
  await sharp(join(work, 'before.png')).resize({ width: 960 }).webp({ quality: 82 }).toFile(join(OUT, 'before.webp'))

  // 3. converted by our own tool, as a visitor would
  const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 900 } })
  const p2 = await ctx.newPage()
  await p2.goto(`${WEB}/free-tools/pdf-to-ppt`, { waitUntil: 'networkidle' })
  await p2.getByLabel('Choose a PDF').setInputFiles(pdf)
  await p2.getByRole('button', { name: 'Convert to PowerPoint' }).click()
  const dl = p2.waitForEvent('download', { timeout: 120_000 })
  await p2.getByRole('button', { name: 'Download .pptx' }).click({ timeout: 120_000 })
  const pptx = join(work, 'riverside-clinic-update.pptx')
  await (await dl).saveAs(pptx)

  // 4. after: macOS Quick Look draws the slide from the .pptx (PowerPoint's scripting cannot export a slide picture); the text boxes the file holds are
  //    outlined from the file's own positions. PowerPoint opens the same file in step 5 to prove it is valid (not "Repaired").
  const exportDir = join(work, 'export')
  mkdirSync(exportDir)
  execFileSync('qlmanage', ['-t', '-s', '1920', '-o', exportDir, pptx], { stdio: 'ignore', timeout: 60_000 })
  const png = readdirSync(exportDir).find((f) => /\.png$/i.test(f))
  if (!png) throw new Error('Quick Look did not draw the slide')
  const slidePng = join(exportDir, png)
  const xml = execFileSync('unzip', ['-p', pptx, 'ppt/slides/slide1.xml']).toString()
  const pres = execFileSync('unzip', ['-p', pptx, 'ppt/presentation.xml']).toString()
  const [, cxs, cys] = /<p:sldSz cx="(\d+)" cy="(\d+)"/.exec(pres)
  const cx = Number(cxs), cy = Number(cys)
  // work at the size the page shows (960 px wide); the picture must have the slide's own shape, or the outlines would not line up
  const base = await sharp(slidePng).resize({ width: 960 }).png().toBuffer()
  const meta = await sharp(base).metadata()
  if (Math.abs(meta.width / meta.height - cx / cy) > 0.01) throw new Error(`the slide picture is ${meta.width}x${meta.height}, not the slide's shape ${cx}:${cy}`)
  const scale = meta.width / cx
  // text shapes only: <p:sp> that contain <p:txBody>
  const boxes = [...xml.matchAll(/<p:sp>([\s\S]*?)<\/p:sp>/g)].map((m) => m[1]).filter((s) => /<p:txBody>/.test(s) && /<a:t>[^<]+<\/a:t>/.test(s))
    .map((s) => { const o = /<a:off x="(-?\d+)" y="(-?\d+)"\/>/.exec(s); const e = /<a:ext cx="(\d+)" cy="(\d+)"\/>/.exec(s); return o && e ? { x: +o[1] * scale, y: +o[2] * scale, w: +e[1] * scale, h: +e[2] * scale } : null })
    .filter(Boolean)
  if (boxes.length < 4) throw new Error(`only ${boxes.length} text boxes found in the slide`)
  // pictures of their own (the first picture is the background): outlined in green, so the photo and the chart show as separate, selectable objects
  const pictures = [...xml.matchAll(/<p:pic>([\s\S]*?)<\/p:pic>/g)].map((m) => m[1]).slice(1)
    .map((s) => { const o = /<a:off x="(-?\d+)" y="(-?\d+)"\/>/.exec(s); const e = /<a:ext cx="(\d+)" cy="(\d+)"\/>/.exec(s); return o && e ? { x: +o[1] * scale, y: +o[2] * scale, w: +e[1] * scale, h: +e[2] * scale } : null })
    .filter(Boolean)
  if (pictures.length < 2) throw new Error(`only ${pictures.length} pictures of their own in the slide (the photo and the chart are expected)`)
  const rects = (list, colour) => list.map((r) => `<rect x="${r.x - 3}" y="${r.y - 3}" width="${r.w + 6}" height="${r.h + 6}" fill="none" stroke="${colour}" stroke-width="2" stroke-dasharray="10 6" rx="4"/>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${meta.width}" height="${meta.height}">${rects(boxes, '#2563eb')}${rects(pictures, '#16a34a')}</svg>`
  await sharp(base).composite([{ input: Buffer.from(svg), top: 0, left: 0 }]).webp({ quality: 82 }).toFile(join(OUT, 'after.webp'))
  // 5. the converted file opens cleanly in Microsoft PowerPoint (a "Repaired" name would mean an invalid file); only our own file is closed
  const name = execFileSync('osascript', ['-e', `tell application "Microsoft PowerPoint"
    open POSIX file "${pptx}"
    delay 3
    set n to name of presentation "riverside-clinic-update.pptx"
    set c to count of slides of presentation "riverside-clinic-update.pptx"
    close presentation "riverside-clinic-update.pptx" saving no
    return n & " / " & c
  end tell`], { timeout: 120_000 }).toString().trim()
  if (/Repaired/i.test(name)) throw new Error(`PowerPoint had to repair the file: ${name}`)
  console.log(`PowerPoint opened it cleanly: ${name} slide(s)`)
  console.log(`made before.webp and after.webp (${boxes.length} text boxes and ${pictures.length} pictures outlined) in ${OUT}`)
} finally {
  await b.close()
  rmSync(work, { recursive: true, force: true })
}
