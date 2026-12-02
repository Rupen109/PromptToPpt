/**
 * Source intelligence in the real editor (docs/SOURCE_AWARE_EDITING.md): a 150-page PDF (25 tables, 40 charts) attached to a deck; "add all the tables" in parts, a page refresh in the middle,
 * every Part button until done (saved slides counted after each click, no duplicates), then "add the exact text of page 12" checked word for word against the file's ground truth.
 * Needs the dev stack, a working AI (the paid key), and:  E2E_WEB=http://localhost:3100 node e2e/source-intelligence-large.mjs
 */
import { readFileSync } from 'node:fs'
import { API, EDITOR, launch } from './lib.mjs'
import { api, person, newDeck } from './kits-lib.mjs'
const PDF = new URL('../services/api/src/sources/fixtures/large-report.pdf', import.meta.url).pathname
const TRUTH = JSON.parse(readFileSync(PDF.replace('.pdf', '.truth.json'), 'utf8'))
const b = await launch()
const A = await person(b, 'lrg', 'premium')
const id = await newDeck(A, 'Large report')
const src = await api.upload(A, '/sources/pdf', { name: 'large-report.pdf', mimeType: 'application/pdf', buffer: readFileSync(PDF) })
const cur = (await api.get(A, '/presentations/' + id)).data
const doc = cur.document; doc.sources = [{ id: src.data.id, type: 'pdf', title: src.data.title }]
await A.ctx.request.put(API + '/api/v1/presentations/' + id, { headers: { origin: EDITOR }, data: { baseRevision: cur.revision, document: doc, snapshot: false } })
const open = async () => { const p = await A.ctx.newPage(); await p.setViewportSize({ width: 1500, height: 900 }); await p.goto(`${EDITOR}/edit/${id}`); await p.getByRole('button', { name: /Edit with AI/ }).click(); return p }
let p = await open()
const panel = () => p.getByRole('complementary', { name: 'AI assistant' })
await p.getByLabel('Message to the AI assistant').fill('add all the tables from the attached pdf')
await p.getByRole('button', { name: 'Send' }).click()
await panel().getByTestId('ai-part-next').waitFor({ timeout: 240000 })
console.log('PART1:', (await panel().getByTestId('ai-extraction').last().innerText()).replace(/\n/g, ' | '))
await p.waitForTimeout(3000) // (autosave)
console.log('REFRESH')
await p.close(); p = await open()
await panel().getByTestId('ai-part-next').waitFor({ timeout: 60000 })
console.log('AFTER REFRESH, button still there:', (await panel().getByTestId('ai-extraction').last().innerText()).replace(/\n/g, ' | '))
let clicks = 0
const count = async () => (await api.get(A, '/presentations/' + id)).data.document.slides.length
while (await panel().getByTestId('ai-part-next').count()) {
  const before = await count(), boxes = await panel().getByTestId('ai-extraction').count()
  await panel().getByTestId('ai-part-next').click(); clicks++
  await p.waitForFunction((n) => document.querySelectorAll('[data-testid="ai-extraction"]').length > n, boxes, { timeout: 120000 })
  let after = before; for (let i = 0; i < 30 && after === before; i++) { await p.waitForTimeout(1000); after = await count() }
  console.log('click', clicks, 'saved slides', before, '->', after, '|', (await panel().getByTestId('ai-extraction').last().innerText()).replace(/\n/g, ' | ').slice(0, 90))
  if (clicks > 8) break
}
console.log('CLICKS', clicks)
await p.waitForTimeout(3000)
const slides = (await api.get(A, '/presentations/' + id)).data.document.slides
const titles = slides.map((s) => s.content?.title ?? '')
const tableTitles = TRUTH.tables.map((t) => t.title)
console.log('slides', slides.length, '| tables present:', tableTitles.filter((t) => titles.some((x) => x && x.startsWith(t.slice(0, 40)))).length, '/ 25 | duplicates:', titles.length - new Set(titles).size)
// the exact text of page 12 through the real understanding
await p.getByLabel('Message to the AI assistant').fill('add the exact text of page 12 of the pdf')
await p.getByRole('button', { name: 'Send' }).click()
await p.waitForTimeout(25000); 
await p.waitForTimeout(3000)
const s2 = (await api.get(A, '/presentations/' + id)).data.document.slides
const page12 = s2.find((s) => /^Page 12/.test(s.content?.title ?? ''))
const text = (page12?.content?.bullets ?? []).join(' ').replace(/\s+/g, ' ')
console.log('PAGE 12 SLIDE:', page12?.content?.title, '| exact:', text.includes(TRUTH.verbatim.text))
await p.screenshot({ path: 'large-ui.png' })
await b.close()
