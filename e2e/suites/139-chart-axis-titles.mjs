import { execSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { API, expect, launch, suite } from '../lib.mjs'
import { JSON_HEADERS, api, newDeck, openDeck, person } from '../kits-lib.mjs'

/**
 * Chart axis titles (docs/EDIT_WITH_AI_AUDIT.md, pass F), in a real browser with a real AI call:
 *  - "add axis titles to the chart on slide 2: Quarter along the bottom and Revenue up the side": saved on the chart, drawn on the slide (Revenue turned up the side);
 *  - the Chart dialog shows both titles by where they are, and changing one there is saved and drawn;
 *  - the PowerPoint file carries them as PowerPoint's own axis titles (category axis Quarter, value axis the new words).
 */
const box = (p) => p.getByLabel('Message to the AI assistant')
const saved = (p, ms = 30000) => p.waitForFunction(() => /^Saved$/.test(document.querySelector('[data-testid="save-status"]')?.textContent?.trim() ?? ''), null, { timeout: ms })
const idle = (p, ms = 150000) => p.waitForFunction(() => !document.querySelector('[aria-label="Message to the AI assistant"]')?.disabled, null, { timeout: ms })
const send = async (p, text) => { await idle(p, 20000); await box(p).fill(text); await box(p).press('Enter'); await p.waitForFunction(() => document.querySelector('[aria-label="Message to the AI assistant"]')?.disabled, null, { timeout: 10000 }); await idle(p) }

export default async function () {
  const s = suite('139-chart-axis-titles')
  const b = await launch()
  const dir = mkdtempSync(join(tmpdir(), 'axis-'))
  try {
    const A = await person(b, 'axis', 'pro')
    const p = A.p
    const id = await newDeck(A, 'Axis deck')
    const g = (await api.get(A, `/presentations/${id}`)).data
    const first = g.document.slides[0]
    const title = first.elements.find((e) => e.type === 'text' && e.role === 'title')
    const chart = { type: 'chart', id: 'ch2', x: 160, y: 260, width: 1200, height: 640, rotation: 0, locked: false, zIndex: 5, opacity: 1, chartType: 'bar', labels: ['Q1', 'Q2', 'Q3', 'Q4'], series: [{ name: 'Revenue', values: [12, 18, 15, 24] }] }
    const two = { ...first, id: 'ax2', layoutId: 'blank', manual: true, elements: [{ ...title, id: 'ax2t', x: 160, y: 80, width: 1400, height: 120, paragraphs: [{ runs: [{ text: 'Revenue by quarter' }] }] }, chart] }
    delete two.content
    expect((await A.ctx.request.fetch(`${API}/api/v1/presentations/${id}`, { method: 'PUT', headers: JSON_HEADERS, data: { baseRevision: g.revision, document: { ...g.document, slides: [first, two] } } })).ok(), 'setup')
    await openDeck(p, id)
    const chartNow = async () => (await api.get(A, `/presentations/${id}`)).data.document.slides[1].elements.find((e) => e.id === 'ch2')

    await s.check('asked in Edit with AI: the titles are saved on the chart and drawn on the slide (Revenue up the side, Quarter along the bottom)', p, async () => {
      await p.getByRole('button', { name: 'Edit with AI' }).click()
      await box(p).waitFor({ timeout: 15000 })
      await send(p, 'Add axis titles to the chart on slide 2: Quarter along the bottom and Revenue up the side')
      await saved(p)
      const c = await chartNow()
      expect(c.axisTitles?.category === 'Quarter' && c.axisTitles?.value === 'Revenue', `the chart's axis titles: ${JSON.stringify(c.axisTitles)}; the answer: ${(await p.locator('[aria-label="Conversation"]').innerText()).slice(-400)}`)
      await p.getByTestId('thumb-1').click()
      const left = p.locator('[data-testid="stage"] [data-axis-title="left"]').first()
      await left.waitFor({ timeout: 10000 })
      expect((await left.textContent()) === 'Revenue', `drawn up the side: ${await left.textContent()}`)
      expect((await p.locator('[data-testid="stage"] [data-axis-title="bottom"]').first().textContent()) === 'Quarter', 'not drawn along the bottom')
    })

    await s.check('the Chart dialog shows the titles by where they are; a title changed there is saved and drawn', p, async () => {
      await p.locator('[data-testid="stage"] [data-testid="el-chart"]').first().dblclick()
      const dialog = p.getByTestId('chart-dialog')
      await dialog.waitFor({ timeout: 10000 })
      const side = dialog.getByLabel('Side axis title')
      expect((await dialog.getByLabel('Bottom axis title').inputValue()) === 'Quarter' && (await side.inputValue()) === 'Revenue', 'the dialog does not show the titles')
      await side.fill('Revenue (USD m)')
      await side.press('Enter')
      await dialog.getByTestId('chart-dialog-done').click()
      await saved(p)
      expect((await chartNow()).axisTitles?.value === 'Revenue (USD m)', 'the new title was not saved')
      expect((await p.locator('[data-testid="stage"] [data-axis-title="left"]').first().textContent()) === 'Revenue (USD m)', 'the new title is not drawn')
      if (process.env.SHOT) await p.locator('[data-testid="stage"]').screenshot({ path: process.env.SHOT }) // (a look by eye: SHOT=<png>)
    })

    await s.check('the PowerPoint file has PowerPoint\'s own axis titles: Quarter on the category axis, the new words on the value axis', p, async () => {
      const r = await A.ctx.request.post(`${API}/api/v1/exports`, { headers: { Origin: 'http://localhost:3001', 'Content-Type': 'application/json' }, data: { presentationId: id, format: 'pptx' } })
      expect(r.ok(), `export failed: ${r.status()}`)
      const file = join(dir, 'axis.pptx'); writeFileSync(file, Buffer.from(await r.body()))
      const xml = execSync(`unzip -p "${file}" 'ppt/charts/chart*.xml'`).toString()
      expect(/<c:catAx>[\s\S]*<c:title>[\s\S]*Quarter[\s\S]*<\/c:catAx>/.test(xml), 'no category axis title in the file')
      expect(/<c:valAx>[\s\S]*<c:title>[\s\S]*Revenue \(USD m\)[\s\S]*<\/c:valAx>/.test(xml), 'no value axis title in the file')
      if (process.env.KEEP_PPTX) writeFileSync(process.env.KEEP_PPTX, Buffer.from(await r.body()))
    })
  } finally { await b.close(); rmSync(dir, { recursive: true, force: true }) }
  return s.done()
}
