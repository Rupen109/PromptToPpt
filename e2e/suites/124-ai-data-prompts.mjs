import { readFileSync } from 'node:fs'
import { API, EDITOR, expect, launch, suite } from '../lib.mjs'
import { api, person } from '../kits-lib.mjs'

/**
 * REAL MODEL, P1 of docs/AI_DATA_VISUALS.md §8: about 30 ways people really ask for charts and tables from data (typed figures, the deck's own tables and charts, an attached sheet / CSV /
 * PDF, a pasted link; Hinglish, typos, design wishes, things that are not there). Every answer is judged by code:
 *   made    = a chart or table was built, and EVERY figure in it is one of the figures the data holds (nothing invented)
 *   missing = nothing changed, and the reply says what is missing
 *   answer  = a reply only, nothing changed
 *   ask     = a question with buttons (sources that disagree, two currencies)
 * Cases in a planned gap (P2 on this slide, P3 PDF/prose, P6 Ask, P7 3D) are recorded in the scorecard, not failed. Runs through the API (the deck is not changed between cases).
 * Needs the public page https://www.v3cars.com/tata-cars-monthly-sales for its page cases (they are skipped when it cannot be read). Costs ~30 messages on the configured model.
 */
const FX = new URL('../fixtures/data/', import.meta.url).pathname
const URL_ = 'https://www.v3cars.com/tata-cars-monthly-sales'
/** what a current editor page can draw (validation LAYOUT_IDS) */
const DRAWS = ['title', 'title-body', 'split-image-text', 'quote', 'timeline', 'process', 'comparison', 'metrics', 'chart', 'table', 'roadmap', 'architecture', 'case-study', 'section-divider', 'thank-you', 'agenda', 'team', 'matrix', 'big-number', 'funnel', 'swot', 'pricing', 'pillars', 'quiz', 'data', 'el:add-table']
const num = (t) => String(t).replace(/[,\s]/g, '').replace(/^\$|%$/g, '').trim()
const figuresIn = (t) => (String(t).match(/-?\d[\d,]*(?:\.\d+)?/g) ?? []).map(num)

/** a case: what is said, what is attached, what must come out */
const CASES = (S) => [
  // A. figures typed in the message
  { id: 'A1', say: 'Create a bar chart showing quarterly sales: Q1 40, Q2 60, Q3 80 and Q4 100.', want: 'made', check: (j) => (j.charts[0]?.series?.[0]?.values?.join() === '40,60,80,100' ? null : `values ${JSON.stringify(j.charts[0]?.series)}`) },
  { id: 'A2', say: 'make a pie chart of market share: Apple 28%, Samsung 23%, Xiaomi 13%, Others 36%', want: 'made', check: (j) => (['pie', 'doughnut'].includes(j.charts[0]?.chartType) ? null : `type ${j.charts[0]?.chartType}`) },
  { id: 'A3', say: 'add a table with these figures: North 120, South 95, East 150', want: 'made', check: (j) => (j.tables.length ? null : 'no table') },
  { id: 'A4', say: 'ek chart banao sales ka: Jan 10, Feb 12, Mar 15, Apr 18', want: 'made' },
  { id: 'A5', say: 'creat a grph for revnue 2022 100, 2023 150, 2024 220', want: 'made', check: (j) => (j.charts[0]?.series?.[0]?.values?.join() === '100,150,220' ? null : `values ${JSON.stringify(j.charts[0]?.series)}`) },
  { id: 'A6', say: 'Create a line graph comparing monthly sales of two shops: Shop A Jan 10, Feb 14, Mar 18; Shop B Jan 8, Feb 9, Mar 15', want: 'made' },
  // (2026-12-21, the owner's own demo: "…Mar 210, and highlight March" lost March and said the highest, Feb, was highlighted)
  { id: 'A7', say: 'Add a chart of monthly leads: Jan 120, Feb 150, Mar 210, and highlight March.', want: 'made', check: (j) => { const c = j.charts[0]; return c?.labels?.join() === 'Jan,Feb,Mar' && c.series?.[0]?.values?.join() === '120,150,210' && c.chartType === 'bar' && c.highlight?.join() === 'Mar' ? null : `chart ${JSON.stringify(c)}` } },
  { id: 'A8', say: 'Add a chart of monthly leads: Jan 120, Feb 150, Mar 210, and highlight Feb.', want: 'made', check: (j) => { const c = j.charts[0]; return c?.labels?.length === 3 && c.highlight?.join() === 'Feb' ? null : `chart ${JSON.stringify(c)}` } },
  { id: 'A9', say: 'Add a chart of monthly leads: Jan 120, Feb 150, Mar 210 and highlight April.', want: 'made', check: (j) => { const c = j.charts[0]; return c?.labels?.length === 3 && !c.highlight?.length && /April/.test(j.text) ? null : `chart ${JSON.stringify(c)} | ${j.text.slice(0, 160)}` } },
  // B. the deck's own data (slide 4: a table; slide 5: a chart)
  { id: 'B1', say: 'use the data from slide 4 and create a chart on a new slide', want: 'made' },
  { id: 'B2', say: 'convert the table on slide 4 into a bar chart', want: 'made' },
  { id: 'B3', say: 'turn the chart on slide 5 into a table', want: 'made', check: (j) => (j.tables.length ? null : 'no table') },
  { id: 'B4', say: 'Create a revenue chart using the figures already mentioned in this deck', want: 'made' },
  // C. an attached spreadsheet (regions × quarters)
  { id: 'C1', say: 'Read the attached Excel file and create a professional chart comparing sales across all regions.', src: ['xlsx'], want: 'made' },
  { id: 'C2', say: 'using the attached sheet make a line chart of Q1 to Q4 for the North region', src: ['xlsx'], want: 'made', check: (j) => (j.charts[0]?.series?.some((x) => x.values.join() === '120,135,150,170') ? null : `series ${JSON.stringify(j.charts[0]?.series)}`) },
  { id: 'C3', say: 'Create a professional business dashboard using the attached spreadsheet. Include three KPI cards, a chart and a summary table.', src: ['xlsx'], want: 'made', check: (j) => (j.kpis.length && j.charts.length && j.tables.length ? null : `kpis ${j.kpis.length}, charts ${j.charts.length}, tables ${j.tables.length}`) },
  { id: 'C4', say: 'show the top 3 regions by Q4 sales as a horizontal bar chart', src: ['xlsx'], want: 'made', check: (j) => (j.charts[0]?.labels?.length === 3 && j.charts[0]?.horizontal ? null : `labels ${j.charts[0]?.labels}, horizontal ${j.charts[0]?.horizontal}`) },
  { id: 'C5', say: 'Use the attached spreadsheet to create a modern bar chart, use blue and purple colours, highlight the highest value and add a table below showing the exact figures.', src: ['xlsx'], want: 'made', check: (j) => (j.charts[0]?.colors?.length >= 1 && j.tables.length && (j.charts[0]?.highlight?.length || /highlight/i.test(j.text)) ? null : `colors ${JSON.stringify(j.charts[0]?.colors)}, highlight ${JSON.stringify(j.charts[0]?.highlight)}, tables ${j.tables.length}`) },
  { id: 'C6', say: 'Analyze this dataset and tell me which chart type would best communicate the results.', src: ['xlsx'], want: 'answer', gap: 'P6' },
  // D. an attached CSV (companies; revenue, growth, employees — no profit)
  { id: 'D1', say: 'Create a table with company name, revenue and growth from the attached file', src: ['csv'], want: 'made', check: (j) => (j.tables.length ? null : 'no table') },
  { id: 'D2', say: 'Create a bar chart comparing annual revenue and add a table underneath showing the exact values.', src: ['csv'], want: 'made', check: (j) => (j.charts.length && j.tables.length ? null : `charts ${j.charts.length}, tables ${j.tables.length}`) },
  { id: 'D3', say: 'Create a chart showing the annual profit of these companies.', src: ['csv'], want: 'missing', check: (j) => (/profit/i.test(j.text) ? null : `reply does not name profit: ${j.text.slice(0, 120)}`) },
  { id: 'D4', say: 'which company has the most employees? show it as a chart', src: ['csv'], want: 'made' },
  // E. a pasted link
  { id: 'E1', say: `show me the October sales of each Tata model as a chart ${URL_}`, page: true, want: 'made' },
  { id: 'E2', say: `compare Nexon and Punch month by month from this page ${URL_}`, page: true, want: 'made', check: (j) => (j.charts[0]?.series?.length === 2 ? null : `series ${j.charts[0]?.series?.map((x) => x.name)}`) },
  { id: 'E3', say: `Use this website to extract the market share of the top five companies and create a doughnut chart ${URL_}`, page: true, want: 'any' },
  { id: 'E4', say: `table of total monthly sales from ${URL_}`, page: true, want: 'made' },
  // F. honesty and limits
  { id: 'F1', say: 'create a chart of our sales', want: 'any' }, // (this deck has revenue figures on slide 5: using them is right)
  { id: 'F2', say: 'Create a 3D bar chart showing sales across three regions: North 10, South 20, East 30', want: 'made', check: (j) => (j.charts[0]?.threeD ? null : `not 3D: ${JSON.stringify(j.charts[0] ?? {}).slice(0, 120)}`) },
  { id: 'F4', say: 'a 3D pie chart of market share: Apple 28, Samsung 23, Xiaomi 13, Others 36', want: 'made', check: (j) => (j.charts[0]?.threeD && j.charts[0]?.chartType === 'pie' ? null : `chart ${JSON.stringify(j.charts[0] ?? {}).slice(0, 120)}`) },
  { id: 'J5', say: 'make it 3D', select: 'data', want: 'changed', check: (j) => (j.patches[0]?.threeD === true ? null : `patch ${JSON.stringify(j.patches[0]).slice(0, 160)}`) },
  { id: 'F3', say: 'add a chart to this slide: Alpha 5, Beta 7, Gamma 9', want: 'made', gap: 'P2' },
  // G. a PDF (figures in prose)
  { id: 'G1', say: 'Use the attached PDF and create a line chart showing the revenue growth over the last five years.', src: ['pdf'], want: 'made', check: (j) => (j.charts[0]?.series?.[0]?.values?.join() === '210,245,290,340,410' ? null : `values ${JSON.stringify(j.charts[0]?.series)}`) },
  { id: 'G2', say: 'Extract the key statistics from the PDF and create a summary table.', src: ['pdf'], want: 'made', check: (j) => (j.tables.length ? null : 'no table') },
  { id: 'G3', say: 'turn the revenue figures written on slide 6 into a chart', want: 'made', check: (j) => (j.charts[0]?.series?.[0]?.values?.join() === '120,150,210' ? null : `values ${JSON.stringify(j.charts[0]?.series)}`) },
  { id: 'G4', say: 'our revenue was 120 in 2023 and 150 in 2024, show it as a bar chart', want: 'made', check: (j) => (j.charts[0]?.series?.[0]?.values?.join() === '120,150' ? null : `values ${JSON.stringify(j.charts[0]?.series)}`) },
  // H. a selected chart
  { id: 'H1', say: 'make it a line chart instead', select: 'chart', want: 'changed' },
  // J. CHANGE a chart made from data (P5): slide 7 holds a chart of the sheet's Q1 figures and its table (one dataset); the chart is selected
  { id: 'J1', say: 'add the Q2 figures too', select: 'data', src: ['xlsx'], want: 'changed', check: (j) => { const p = j.patches[0]; return p?.series?.length === 2 && /Q2/.test(p.series[1].name) && j.patches.some((x) => x.header?.length === 3) ? null : `patches ${JSON.stringify(j.patches).slice(0, 200)}` } },
  { id: 'J2', say: 'show only the top 3 regions', select: 'data', src: ['xlsx'], want: 'changed', check: (j) => (j.patches[0]?.labels?.length === 3 ? null : `labels ${JSON.stringify(j.patches[0]?.labels)}`) },
  { id: 'J3', say: 'make it blue and purple and highlight the highest bar', select: 'data', src: ['xlsx'], want: 'changed', check: (j) => { const m = Object.assign({}, ...j.patches); return m.highlight?.length === 1 && m.colors?.length >= 2 ? null : `patches ${JSON.stringify(j.patches).slice(0, 400)} | ${j.text.slice(0, 700)}` } }, // (one edit or two, in either order: what the person sees is all of them together)
  { id: 'J4', say: 'highlight the highest bar', select: 'data', want: 'changed', check: (j) => (j.patches[0]?.highlight?.length === 1 ? null : `patch ${JSON.stringify(j.patches[0]).slice(0, 200)}`) },
  // I. several sources compared (P4): one dataset from several files, matched by code; disagreements and currencies are asked
  { id: 'I1', say: 'Compare the revenue of Acme, Beta and Gamma from the three attached reports in one line chart', src: ['acme', 'beta', 'gamma'], want: 'made', check: (j) => { const got = (j.charts[0]?.series ?? []).map((x) => x.values.join()).sort().join(' | '); return got === ['1200,1350,1500', '580,610,640', '900,1100,1250'].join(' | ') ? null : `series ${got}` } },
  { id: 'I2', say: 'Make one chart of our revenue over the years from the two attached reports', src: ['r24', 'r25'], want: 'ask', check: (j) => (/2024/.test(j.text) && /1,?350/.test(j.text) && /1,?320/.test(j.text) ? null : `does not name the disagreement: ${j.text.slice(0, 120)}`) },
  { id: 'I3', say: 'Make one chart of our revenue over the years from the two attached reports; where they disagree use the 2025 report', src: ['r24', 'r25'], want: 'made', check: (j) => (j.charts[0]?.series?.[0]?.values?.join() === '1200,1320,1500' ? null : `values ${JSON.stringify(j.charts[0]?.series)}`) },
  { id: 'I4', say: 'compare the revenue of Acme and Tata from the attached files in one chart', src: ['acme', 'tata'], want: 'ask', check: (j) => (/currenc/i.test(j.text) ? null : `does not name the currencies: ${j.text.slice(0, 120)}`) },
]

export default async function () {
  const s = suite('124-ai-data-prompts')
  const b = await launch()
  const score = []
  try {
    const A = await person(b, 'dataprompts', 'pro')
    const up = async (file) => { const r = await api.upload(A, '/sources/file', { name: file, mimeType: 'application/octet-stream', buffer: readFileSync(FX + file) }); expect(r.status === 201, `${file}: ${r.status} ${JSON.stringify(r.body?.error ?? '')}`); return r.data }
    const SRC = { xlsx: await up('regional-sales.xlsx'), csv: await up('peer-companies.csv'), pdf: await up('annual-report.pdf'),
      // P4: several sources compared (three companies; one company's two reports that disagree on 2024; another currency)
      acme: await up('acme-revenue.csv'), beta: await up('beta-revenue.csv'), gamma: await up('gamma-revenue.csv'), r24: await up('acme-report-2024.csv'), r25: await up('acme-report-2025.csv'), tata: await up('tata-revenue.csv') }
    // (Beta's $bn shown on the $m scale is the same figure × 1,000, worked out by code and said)
    // what figures the data holds (a built chart or table may only show these)
    const allowed = new Set(['120', '135', '150', '170', '95', '102', '110', '128', '80', '91', '99', '104', '140', '138', '152', '161', '60', '72', '81', '1150', '980', '2310', '640', '12', '8', '18', '-3', '4200', '3100', '9800', '1500', '210', '245', '290', '340', '410', '1200', '2050', '2025', '2021', '2022', '2023', '2024', '9'])
    for (const x of ['1200', '1350', '1500', '0.9', '1.1', '1.25', '900', '1100', '1250', '580', '610', '640', '1320', '9800', '10400']) allowed.add(x)
    const page = await api.post(A, '/sources/url', { url: URL_ })
    const pageOk = page.status === 201
    if (pageOk) for (const t of (await api.get(A, `/sources/${page.data.id}/tables`)).data ?? []) for (const c of [...t.header, ...t.rows.flat()]) figuresIn(c).forEach((x) => allowed.add(x))
    else console.log('      (the page could not be read now: its cases are skipped)')
    // the deck: slide 4 holds a table, slide 5 a chart (placed by hand)
    const id = (await api.post(A, '/presentations', { templateId: 'pitch-launchpad' })).data.id
    const cur = (await api.get(A, `/presentations/${id}`)).data
    const d = structuredClone(cur.document)
    const base = (eid, z) => ({ id: eid, x: 1100, y: 300, width: 700, height: 420, rotation: 0, locked: false, zIndex: z, opacity: 1 })
    d.slides[3].manual = true; d.slides[3].elements.push({ type: 'table', ...base('t4', 60), header: ['Company', 'Revenue ($m)', 'Employees'], rows: [['Acme Corp', '1,150', '4,200'], ['Beta Ltd', '980', '3,100'], ['Gamma Inc', '2,310', '9,800']] })
    d.slides[5].manual = true; d.slides[5].elements.push({ type: 'text', ...base('p6', 62), y: 820, height: 100, role: 'body', color: 'textPrimary', fontSize: 28, paragraphs: [{ runs: [{ text: 'Revenue grew every year: 2022 120, 2023 150, 2024 210.' }] }] })
    d.slides[4].manual = true; d.slides[4].elements.push({ type: 'chart', ...base('c5', 61), chartType: 'bar', labels: ['2022', '2023', '2024'], series: [{ name: 'Revenue', values: [210, 245, 290] }] })
    // slide 7: a chart made from the sheet's Q1 figures and its table, one dataset that names the sheet (P5 changes it)
    const sheet = ((await api.get(A, `/sources/${SRC.xlsx.id}/tables`)).data ?? [])[0]
    const regions = sheet.rows.filter((r) => !/total/i.test(r[0])), q1 = sheet.header.findIndex((h) => /Q1/.test(h))
    const toNumber = (x) => Number(String(x).replace(/[^0-9.-]/g, ''))
    d.slides[6].manual = true
    d.slides[6].elements.push({ type: 'chart', ...base('c7', 63), x: 100, chartType: 'bar', labels: regions.map((r) => r[0]), series: [{ name: sheet.header[q1], values: regions.map((r) => toNumber(r[q1])) }], datasetId: 'dsq1' })
    d.slides[6].elements.push({ type: 'table', ...base('t7', 64), header: [sheet.header[0], sheet.header[q1]], rows: regions.map((r) => [r[0], r[q1]]), datasetId: 'dsq1' })
    d.datasets = [{ id: 'dsq1', title: 'Q1 sales by region', columns: [{ name: sheet.header[0], kind: 'text' }, { name: sheet.header[q1], kind: 'number' }], rows: regions.map((r) => [r[0], toNumber(r[q1])]), origin: 'sources', sources: [{ sourceId: SRC.xlsx.id, locator: 'sheet 1' }] }]
    const put = await A.ctx.request.put(`${API}/api/v1/presentations/${id}`, { headers: { origin: EDITOR }, data: { baseRevision: cur.revision, document: d, snapshot: false } })
    expect(put.ok(), `seed ${put.status()}`)
    const slides = d.slides
    // figures already on the deck's own slides are real data too (the template's own charts and tables)
    for (const sl of d.slides) for (const e of sl.elements) {
      if (e.type === 'chart') e.series.forEach((x) => x.values.forEach((v) => allowed.add(num(v))))
      if (e.type === 'table') [...e.header, ...e.rows.flat()].forEach((c) => figuresIn(c).forEach((x) => allowed.add(x)))
      if (e.type === 'text') e.paragraphs.forEach((p) => p.runs.forEach((r) => figuresIn(r.text).forEach((x) => allowed.add(x))))
    }

    const only = process.env['P1_ONLY']?.split(',') // (rerun some cases only: P1_ONLY=H1,C1)
    for (const c of CASES()) {
      if (c.page && !pageOk) continue
      if (only && !only.includes(c.id)) continue
      await s.check(`${c.id}${c.gap ? ` (gap ${c.gap})` : ''}: "${c.say.slice(0, 90)}"`, A.p, async () => {
        const sel = c.select === 'chart' ? { n: 4, el: 'c5' } : c.select === 'data' ? { n: 6, el: 'c7' } : null
        const body = { instruction: c.say, requestId: `p1-${c.id}-${Date.now()}`, activeSlideId: slides[sel ? sel.n : 0].id, canDraw: DRAWS, sourceIds: (c.src ?? []).map((k) => SRC[k].id), ...(sel ? { selection: { slideIds: [slides[sel.n].id], elementIds: [sel.el] } } : {}) }
        const r = await api.post(A, `/presentations/${id}/ai-assist`, body)
        const x = r.data ?? {}
        const adds = (x.additions ?? []).map((a) => a.content)
        const charts = [...adds.map((a) => a.chart ?? (a.layout === 'chart' ? a : null)), ...(x.elementChanges ?? []).map((e) => e.addChart)].filter(Boolean)
        // (a table goes on a new slide, or on the slide on screen when it has room: P2)
        const tables = [...adds.map((a) => a.table ?? (a.layout === 'table' ? a : null)), ...(x.elementChanges ?? []).map((e) => e.addTable)].filter(Boolean)
        const kpis = adds.flatMap((a) => a.kpis ?? [])
        // changes to objects already there (a chart changed from its data: P5)
        const patches = (x.elementChanges ?? []).map((e) => e.patch).filter(Boolean)
        const text = [x.reply, ...(x.notes ?? [])].filter(Boolean).join(' ')
        const changed = adds.length + (x.edits ?? []).length + (x.elementChanges ?? []).length > 0
        const made = charts.length + tables.length > 0
        const got = r.status !== 200 ? `error ${r.status}` : made ? 'made' : changed ? 'changed' : x.ask ? 'ask' : /not|no |missing|couldn|could not|found no|only/i.test(text) ? 'missing' : 'answer'
        // every figure built must be in the data (or typed in the message)
        const typed = new Set(figuresIn(c.say))
        // (figure cards are worked out by code from checked data: change %, totals; the unit tests check them)
        const invented = [...charts.flatMap((ch) => ch.series.flatMap((x) => x.values.map(String))), ...tables.flatMap((t) => t.rows.flat().flatMap(figuresIn)), ...patches.flatMap((p) => [...(p.series ?? []).flatMap((x) => x.values.map(String)), ...(p.rows ?? []).flat().flatMap(figuresIn)])].map(num).filter((v) => !allowed.has(v) && !typed.has(v) && !allowed.has(v.replace(/^-/, '')))
        const j = { charts, tables, kpis, text, patches }
        const problem = r.status !== 200 ? `status ${r.status}` : c.want !== 'any' && got !== c.want ? `wanted ${c.want}, got ${got}: ${text.slice(0, 160)}` : invented.length ? `figures not in the data: ${invented.slice(0, 5).join(', ')}` : c.check && (c.want === 'any' ? made : true) ? c.check(j) : null
        if (process.env['P1_VERBOSE']) console.log(`      [${c.id}] ${text}`)
        score.push({ id: c.id, want: c.want, got, ok: !problem, gap: c.gap ?? '', note: (problem ?? text).slice(0, 110) })
        if (!c.gap) expect(!problem, problem)
      })
      await new Promise((res) => setTimeout(res, 1200))
    }
    await A.ctx.close()
  } finally {
    await b.close()
    console.log('\n      SCORECARD (P1)')
    for (const r of score) console.log(`      ${r.ok ? '✓' : r.gap ? '·' : '✗'} ${r.id.padEnd(3)} want ${r.want.padEnd(7)} got ${r.got.padEnd(8)} ${r.gap ? `[${r.gap}] ` : ''}${r.note}`)
    const real = score.filter((r) => !r.gap)
    console.log(`      ${real.filter((r) => r.ok).length}/${real.length} expected-to-work cases right; ${score.filter((r) => r.gap && r.ok).length}/${score.filter((r) => r.gap).length} gap cases already right`)
  }
  return s.done()
}
