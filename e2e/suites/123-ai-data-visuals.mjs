import { API, EDITOR, expect, launch, suite } from '../lib.mjs'
import { api, person } from '../kits-lib.mjs'

/**
 * REAL MODEL: "make a chart and a table from this data" in Edit with AI (docs/AI_DATA_VISUALS.md, D3-D4), with the owner's own two messages of 2026-11-30, word for word:
 *  1. the link pasted in the message → a data slide after slide 8 whose chart and table figures are the PAGE's own (compared with the page's table, read now: the site's figures change
 *     every month, so nothing is hard-coded);
 *  2. the link attached as a source → the same, never "I cannot access external websites";
 *  3. figures the page does not have (profit) → said plainly, nothing changed, nothing invented.
 * Needs the public page https://www.v3cars.com/tata-cars-monthly-sales (skipped, not failed, when it cannot be read). Costs a few fast-model calls.
 */
const URL_ = 'https://www.v3cars.com/tata-cars-monthly-sales'
const MSG1 = `i want to add the exact chart and table after 8 slide, and here is the data ${URL_}\nplease read the data from here and add the new slide inside that add table and chart`
const MSG2 = 'i want to add the exact chart and table after 8 slide, and for  data i have attached the link \nplease read the data from here and add the new slide inside that add table and chart'
const num = (t) => String(t).replace(/,/g, '').trim()
/** what a current editor page says it can draw (the API checks only the kinds an answer uses) */
const DRAWS = ['title', 'title-body', 'chart', 'table', 'metrics', 'data']

export default async function () {
  const s = suite('123-ai-data-visuals')
  const b = await launch()
  try {
    const A = await person(b, 'datavis', 'pro')
    const { p } = A
    // the page's own table, read now (the same safe reader as any link)
    const src = await api.post(A, '/sources/url', { url: URL_ })
    if (src.status !== 201) { console.log(`  (skipped: the page could not be read now: ${src.status} ${JSON.stringify(src.body?.error ?? '')})`); return s.done() }
    const tables = (await api.get(A, `/sources/${src.data.id}/tables`)).data
    const page = tables.find((t) => /sales/i.test(t.title)) ?? tables[0]
    if (!page) { console.log('  (skipped: the page has no table today)'); return s.done() }
    const full = (await api.get(A, `/sources/${src.data.id}/tables`)).data.find((t) => t.id === page.id)
    const pageCells = new Set([...full.header, ...full.rows.flat()].map(num))
    console.log(`      page table: "${page.title}", ${page.rowCount} rows × ${page.header.length} columns`)

    const id = (await api.post(A, '/presentations', { templateId: 'pitch-launchpad' })).data.id
    let doc = (await api.get(A, `/presentations/${id}`)).data
    expect(doc.document.slides.length >= 8, `the deck has only ${doc.document.slides.length} slides`)
    const dataSlides = async () => (await api.get(A, `/presentations/${id}`)).data.document.slides.map((sl, i) => ({ sl, i })).filter((x) => x.sl.layoutId === 'data')
    /** every figure on the data slides (chart values, table cells with digits) is one of the page's own */
    const notFromPage = (sls) => sls.flatMap(({ sl }) => sl.elements.flatMap((e) => (e.type === 'chart' ? e.series.flatMap((x) => x.values.map(String)) : e.type === 'table' ? e.rows.flat().filter((c) => /\d/.test(c)) : []))).filter((v) => !pageCells.has(num(v)))

    await s.check('1. REAL AI, link pasted in the message: a data slide after slide 8 with a chart AND a table, every figure the page\'s own, its source named', p, async () => {
      await p.setViewportSize({ width: 1500, height: 950 })
      await p.goto(`${EDITOR}/edit/${id}`, { waitUntil: 'networkidle' })
      await p.getByRole('button', { name: 'Edit with AI' }).click()
      const box = p.getByLabel('Message to the AI assistant')
      await box.fill(MSG1)
      await box.press('Enter')
      await p.waitForFunction(() => document.querySelector('textarea[aria-label="Message to the AI assistant"]')?.disabled === true, null, { timeout: 20000 }).catch(() => {})
      await p.waitForFunction(() => document.querySelector('textarea[aria-label="Message to the AI assistant"]')?.disabled === false, null, { timeout: 180000 })
      await p.waitForFunction(() => [...document.querySelectorAll('[role=status]')].some((e) => /^Saved$/.test(e.textContent?.trim() ?? '')), null, { timeout: 25000 }).catch(() => {})
      const said = (await p.getByRole('log', { name: 'Conversation' }).innerText()).slice(-700)
      const made = await dataSlides()
      expect(made.length >= 1, `no data slide was added; the assistant said: ${said}`)
      expect(made[0].i === 8, `the data slide is slide ${made[0].i + 1}, not 9 (after slide 8)`)
      const els = made.flatMap((x) => x.sl.elements)
      expect(els.some((e) => e.type === 'chart') && els.some((e) => e.type === 'table'), `chart ${els.some((e) => e.type === 'chart')}, table ${els.some((e) => e.type === 'table')}`)
      const bad = notFromPage(made)
      expect(bad.length === 0, `figures not on the page: ${bad.slice(0, 6).join(', ')}`)
      expect(els.some((e) => e.type === 'text' && JSON.stringify(e.paragraphs).includes('v3cars.com')), 'the source is not named on the slide')
      expect(!/couldn.t|cannot access|can.t access/i.test(said), `the assistant refused: ${said}`)
      await p.screenshot({ path: new URL('../results/123-data-slide.png', import.meta.url).pathname })
    })

    await s.check('2. REAL AI, the link ATTACHED as a source: the same request is done (never "I cannot access external websites"); the figures are the page\'s own', p, async () => {
      doc = (await api.get(A, `/presentations/${id}`)).data
      const r = await api.post(A, `/presentations/${id}/ai-assist`, { instruction: `${MSG2}\nAttached: ${src.data.title}`, requestId: `dv-${Date.now()}`, sourceIds: [src.data.id], activeSlideId: doc.document.slides[0].id, canDraw: DRAWS })
      expect(r.status === 200, `status ${r.status} ${JSON.stringify(r.body?.error ?? '')}`)
      const reply = `${r.data.reply} ${(r.data.notes ?? []).join(' ')}`
      expect(!/cannot access|can.t access|couldn.t/i.test(reply), `the assistant refused: ${reply}`)
      const adds = (r.data.additions ?? []).filter((a) => a.content.layout === 'data')
      expect(adds.length >= 1, `no data slide in the answer: ${reply}`)
      const figures = adds.flatMap((a) => [...(a.content.chart?.series.flatMap((x) => x.values.map(String)) ?? []), ...(a.content.table?.rows.flat().filter((c) => /\d/.test(c)) ?? [])])
      const bad = figures.filter((v) => !pageCells.has(num(v)))
      expect(figures.length > 0 && bad.length === 0, `figures not on the page: ${bad.slice(0, 6).join(', ')}`)
    })

    await s.check('3. REAL AI: figures the page does not have (profit) are said to be missing; nothing is made up, nothing changes', p, async () => {
      doc = (await api.get(A, `/presentations/${id}`)).data
      const r = await api.post(A, `/presentations/${id}/ai-assist`, { instruction: 'using the attached page, create a chart showing the annual profit of each Tata model', requestId: `dv3-${Date.now()}`, sourceIds: [src.data.id], activeSlideId: doc.document.slides[0].id, canDraw: DRAWS })
      expect(r.status === 200, `status ${r.status}`)
      const reply = `${r.data.reply} ${(r.data.notes ?? []).join(' ')}`
      const adds = (r.data.additions ?? []).filter((a) => a.content.layout === 'data')
      expect(adds.length === 0, `a chart was made without profit figures: ${JSON.stringify(adds[0]?.content?.chart ?? {}).slice(0, 200)}`)
      expect(/profit/i.test(reply), `the reply does not say profit is missing: ${reply}`)
    })
    await s.check('4. an editor page left open across an update (it does not say it can draw a data slide) is told to reload: nothing changes, nothing is charged', p, async () => {
      doc = (await api.get(A, `/presentations/${id}`)).data
      const before = (await api.get(A, '/me/entitlements')).data.credits.balance
      const r = await api.post(A, `/presentations/${id}/ai-assist`, { instruction: `${MSG2}\nAttached: ${src.data.title}`, requestId: `dv4-${Date.now()}`, sourceIds: [src.data.id], activeSlideId: doc.document.slides[0].id })
      expect(r.status === 200, `status ${r.status}`)
      expect(/reload the page/i.test(r.data.reply ?? ''), `reply: ${r.data.reply}`)
      expect(!(r.data.additions ?? []).length, 'slides were sent to a page that cannot draw them')
      const after = (await api.get(A, '/me/entitlements')).data.credits.balance
      expect(after === before, `credits ${before} → ${after}`)
    })

    await s.check('5. a data slide saved blank (drawn by an older page) is drawn again from its content when the deck opens, and saved', p, async () => {
      const cur = (await api.get(A, `/presentations/${id}`)).data
      const d = structuredClone(cur.document)
      const i = d.slides.findIndex((sl) => sl.layoutId === 'data')
      expect(i >= 0, 'no data slide to test with')
      d.slides[i].elements = d.slides[i].elements.filter((e) => e.decorative) // what the owner's old page saved
      const put = await A.ctx.request.put(`${API}/api/v1/presentations/${id}`, { headers: { origin: EDITOR }, data: { baseRevision: cur.revision, document: d, snapshot: false } })
      expect(put.ok(), `seed save ${put.status()}`)
      await p.goto(`${EDITOR}/edit/${id}`, { waitUntil: 'networkidle' })
      let healed = null
      for (let k = 0; k < 30 && !healed; k++) { await p.waitForTimeout(500); const sl = (await api.get(A, `/presentations/${id}`)).data.document.slides[i]; if (sl.elements.some((e) => e.type === 'chart' || e.type === 'table')) healed = sl }
      expect(!!healed, 'the blank data slide was not drawn again')
    })
    await s.check('6. REAL AI, P2 "to this slide": the chart and the table are put on the slide on screen (it has room), saved with exactly the typed figures; no new slide', p, async () => {
      // slide 3 keeps only its title: room for a chart and a table
      const cur = (await api.get(A, `/presentations/${id}`)).data
      const d = structuredClone(cur.document)
      d.slides[2].manual = true
      d.slides[2].elements = d.slides[2].elements.filter((e) => e.type === 'text' && e.role === 'title')
      const put = await A.ctx.request.put(`${API}/api/v1/presentations/${id}`, { headers: { origin: EDITOR }, data: { baseRevision: cur.revision, document: d, snapshot: false } })
      expect(put.ok(), `seed save ${put.status()}`)
      const count = d.slides.length
      await p.goto(`${EDITOR}/edit/${id}`, { waitUntil: 'networkidle' })
      await p.getByRole('button', { name: /^Slide 3\b/ }).first().click()
      await p.waitForTimeout(500)
      await p.getByRole('button', { name: 'Edit with AI' }).click()
      const box = p.getByLabel('Message to the AI assistant')
      await box.fill('add a chart and a table of these to this slide: North 120, South 95, East 150')
      await box.press('Enter')
      await p.waitForFunction(() => document.querySelector('textarea[aria-label="Message to the AI assistant"]')?.disabled === true, null, { timeout: 20000 }).catch(() => {})
      await p.waitForFunction(() => document.querySelector('textarea[aria-label="Message to the AI assistant"]')?.disabled === false, null, { timeout: 180000 })
      await p.waitForFunction(() => [...document.querySelectorAll('[role=status]')].some((e) => /^Saved$/.test(e.textContent?.trim() ?? '')), null, { timeout: 25000 }).catch(() => {})
      await p.waitForTimeout(1500)
      const said = (await p.getByRole('log', { name: 'Conversation' }).innerText()).slice(-500)
      const after = (await api.get(A, `/presentations/${id}`)).data.document
      const sl = after.slides[2]
      const chart = sl.elements.find((e) => e.type === 'chart'), table = sl.elements.find((e) => e.type === 'table')
      expect(after.slides.length === count, `a new slide was added (${count} → ${after.slides.length}); the assistant said: ${said}`)
      expect(chart && JSON.stringify(chart.series[0].values) === '[120,95,150]', `chart on slide 3: ${JSON.stringify(chart?.series)}; the assistant said: ${said}`)
      expect(table && JSON.stringify(table.rows) === JSON.stringify([['North', '120'], ['South', '95'], ['East', '150']]), `table on slide 3: ${JSON.stringify(table?.rows)}`)
      await p.screenshot({ path: new URL('../results/123-this-slide.png', import.meta.url).pathname })
    })
    await A.ctx.close()
  } finally { await b.close() }
  return s.done()
}
