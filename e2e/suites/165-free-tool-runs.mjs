import { mkdtempSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { API, EDITOR, WEB, expect, launch, suite } from '../lib.mjs'
import { api, person, tsx } from '../kits-lib.mjs'

/**
 * The free tool run counter (2026-12-21): the free tools tell the API when they gave a result ("run") and when the visitor took it ("use"), so the owner can see which tools
 * are really used before building more. Real browser, real API and database; no AI is called (the PDF tools run on the visitor's device).
 *   E2E_WEB=http://localhost:3100 node e2e/run.mjs 165-free-tool
 * If the website was started for a different API address than E2E_API, the browser's calls are sent to E2E_API (the website here is built for :4000).
 */
const web = createRequire(new URL('../../apps/web/package.json', import.meta.url))
const { PDFDocument, StandardFonts } = web('pdf-lib')
const WEB_API = 'http://localhost:4000'

async function textPdf(tag, n) {
  const doc = await PDFDocument.create(); const font = await doc.embedFont(StandardFonts.Helvetica)
  for (let i = 1; i <= n; i++) { const p = doc.addPage([612, 792]); p.drawText(`${tag} page ${i}`, { x: 60, y: 700, size: 24, font }) }
  return Buffer.from(await doc.save())
}
const pdf = (name, buffer) => ({ name, mimeType: 'application/pdf', buffer })
const remap = (ctx) => (API === WEB_API ? undefined : ctx.route(`${WEB_API}/**`, (r) => r.continue({ url: r.request().url().replace(WEB_API, API) })))

export default async function () {
  const s = suite('165-free-tool-runs')
  const b = await launch()
  const O = await person(b, 'ftrowner')
  tsx(`scripts/qa-set-role.ts ${O.email} admin`)
  await remap(O.ctx)
  const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1300, height: 950 } })
  await remap(ctx)
  const p = await ctx.newPage() // an anonymous visitor
  const sent = []
  p.on('request', (r) => { if (r.url().endsWith('/api/v1/free-tools/runs')) sent.push({ body: r.postDataJSON(), cookie: r.headers()['cookie'] ?? null }) })
  const counts = async () => Object.fromEntries((await api.get(O, '/admin/free-tools')).data.byTool.map((t) => [t.tool, t]))
  const settle = () => p.waitForTimeout(800) // the count is sent after the result shows; give it a moment
  const dir = mkdtempSync(join(tmpdir(), 'ftr-'))

  try {
    await s.check('PDF to PPT: a conversion counts one run, and the download counts one use', p, async () => {
      const before = (await counts())['pdf-to-ppt']
      await p.goto(`${WEB}/free-tools/pdf-to-ppt`, { waitUntil: 'networkidle' })
      await p.locator('input[type=file]').setInputFiles(pdf('runs.pdf', await textPdf('Counter', 2)))
      await p.getByRole('button', { name: 'Convert to PowerPoint' }).click()
      await p.getByText('Your PowerPoint is ready').waitFor({ timeout: 60000 }); await settle()
      const mid = (await counts())['pdf-to-ppt']
      expect(mid.run === before.run + 1 && mid.use === before.use, `after converting: run ${before.run}→${mid.run}, use ${before.use}→${mid.use}`)
      await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Download .pptx' }).click()]); await settle()
      const after = (await counts())['pdf-to-ppt']
      expect(after.run === mid.run && after.use === mid.use + 1, `after download: run ${mid.run}→${after.run}, use ${mid.use}→${after.use}`)
    })

    await s.check('what is sent holds only the tool and the step: no cookie, no file name, no text', p, async () => {
      expect(sent.length >= 2, `only ${sent.length} counts were sent`)
      for (const r of sent) {
        expect(JSON.stringify(Object.keys(r.body).sort()) === '["step","tool"]', `body has ${Object.keys(r.body)}`)
        expect(r.cookie === null, 'a cookie was sent with the count')
        expect(!/runs\.pdf|Counter/.test(JSON.stringify(r.body)), 'the file name or text is in the count')
      }
    })

    await s.check('Merge PDF: a merge counts a run and its download a use (the shared result card)', p, async () => {
      const before = (await counts())['merge-pdf']
      await p.goto(`${WEB}/free-tools/merge-pdf`, { waitUntil: 'networkidle' })
      await p.locator('input[type=file]').first().setInputFiles([pdf('a.pdf', await textPdf('A', 1)), pdf('b.pdf', await textPdf('B', 2))])
      await p.getByRole('button', { name: /^Merge/ }).click()
      await p.getByText('Your merged PDF is ready').waitFor({ timeout: 30000 })
      await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: /^Download/ }).click()]); await settle()
      const after = (await counts())['merge-pdf']
      expect(after.run === before.run + 1 && after.use === before.use + 1, `merge: run ${before.run}→${after.run}, use ${before.use}→${after.use}`)
    })

    await s.check('PDF editor: opening a file counts a run, saving it a use', p, async () => {
      const before = (await counts())['pdf-editor']
      await p.goto(`${WEB}/free-tools/pdf-editor`, { waitUntil: 'networkidle' })
      await p.locator('input[type=file]').first().setInputFiles(pdf('edit.pdf', await textPdf('Edit', 1)))
      await p.getByText(/Opened edit\.pdf/).first().waitFor({ timeout: 30000 }); await settle()
      const mid = (await counts())['pdf-editor']
      expect(mid.run === before.run + 1, `editor run ${before.run}→${mid.run}`)
      await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: /^Download/ }).first().click()]); await settle()
      const after = (await counts())['pdf-editor']
      expect(after.use === before.use + 1, `editor use ${before.use}→${after.use}`)
    })

    await s.check('Excel to PPT (no AI): reading a spreadsheet counts a run, "Make slides" a use', p, async () => {
      const before = (await counts())['excel-to-ppt']
      await p.goto(`${WEB}/free-tools/excel-to-ppt`, { waitUntil: 'networkidle' })
      await p.locator('input[type=file]').setInputFiles({ name: 'sales.csv', mimeType: 'text/csv', buffer: Buffer.from('Region,Revenue\nNorth,120\nSouth,95\nEast,143\nWest,88\n') })
      const make = p.getByRole('button', { name: 'Make slides from this spreadsheet' })
      await make.waitFor({ timeout: 30000 }); await settle()
      const mid = (await counts())['excel-to-ppt']
      expect(mid.run === before.run + 1 && mid.use === before.use, `excel: run ${before.run}→${mid.run}, use ${before.use}→${mid.use}`)
      await make.click(); await p.waitForURL(/\/start\?draft=/, { timeout: 30000 }).catch(() => undefined); await settle()
      const after = (await counts())['excel-to-ppt']
      expect(after.use === before.use + 1, `excel use ${before.use}→${after.use}`)
    })

    await s.check('a count that cannot be sent never shows the visitor anything (the tool still works, no alert)', p, async () => {
      await p.route('**/api/v1/free-tools/runs', (r) => r.abort())
      await p.goto(`${WEB}/free-tools/pdf-to-ppt`, { waitUntil: 'networkidle' })
      await p.locator('input[type=file]').setInputFiles(pdf('offline.pdf', await textPdf('Offline', 1)))
      await p.getByRole('button', { name: 'Convert to PowerPoint' }).click()
      await p.getByText('Your PowerPoint is ready').waitFor({ timeout: 60000 })
      const alerts = (await p.getByRole('alert').allInnerTexts()).map((t) => t.trim()).filter(Boolean) // (Next's own route announcer is an empty alert)
      expect(alerts.length === 0, `an alert is shown: ${alerts.join(' | ')}`)
      await p.unroute('**/api/v1/free-tools/runs')
    })

    await s.check('the owner sees it: Product → Presentations → Free tools lists the tools with the numbers; an ordinary visitor cannot read them', O.p, async () => {
      const r = await ctx.request.get(`${API}/api/v1/admin/free-tools`)
      expect(r.status() === 401, `anonymous got ${r.status()}`)
      await O.p.goto(`${EDITOR}/admin/presentations?tab=free-tools`, { waitUntil: 'load' })
      await O.p.getByRole('heading', { name: 'By tool' }).waitFor({ timeout: 20000 })
      const row = O.p.getByRole('row').filter({ hasText: 'pdf-to-ppt' })
      await row.waitFor({ timeout: 10000 })
      expect(/\d/.test(await row.innerText()), 'the pdf-to-ppt row has no numbers')
      expect((await O.p.getByRole('row').count()) >= 22, 'not every tool is listed')
    })
  } finally {
    rmSync(dir, { recursive: true, force: true })
    await b.close()
  }
  return s.done()
}
