import { describe, expect, it } from 'vitest'
import { profileColumns } from '@prompttoppt/validation'
import { build, buildCombined, chartLook, chooseChart, itemKey, pairsFromMessage, readUnit } from './capabilities/visual.ts'
import type { DataTable } from './capabilities/types.ts'
import { VALUES } from './understand.ts'
import { figuresInTextNotIn } from '../generation/policy.ts'

/** Charts and tables from data (capabilities/visual.ts): every figure comes from the table's own cells; gaps, totals, units and size are handled by code. */
let n = 0
const id = () => `id${n++}`
const table = (header: string[], rows: string[][], o: Partial<DataTable> = {}): DataTable => ({ id: 't1', title: 'Tata Monthly Car Sales Figures in India', where: 'v3cars.com — table 1', header, rows, columns: profileColumns(header, rows), origin: 'page', url: 'https://www.v3cars.com/tata-cars-monthly-sales', locator: 'table 1', ...o })
const MONTHS = ['May 2026', 'Jun 2026', 'Jul 2026', 'Aug 2026', 'Sep 2026', 'Oct 2026']
const SALES = table(['Model Name', ...MONTHS], [
  ['Tata Nexon', '19,100', '18,335', '17,471', '18,431', '20,456', '21,966'],
  ['Tata Punch', '20,208', '21,006', '21,313', '21,320', '20,333', '20,525'],
  ['Tata Tiago', '4,178', '7,329', '7,429', '8,537', '7,043', '8,043'],
  ['Tata Aeris', '0', '0', '0', '0', '2,406', '4,005'],
  ['Monthly Sales Number (Total)', '59,090', '62,076', '62,593', '65,253', '68,810', '73,894'],
])
const v = (o: Record<string, unknown> = {}) => VALUES.visual.parse({ make: ['chart', 'table'], ...o })

describe('a chart and a table from a page table (the car-sales case)', () => {
  it('months across the top, charted by the total row: the figures are the page\'s own, the months are the axis, a line chart; a small table sits beside it on ONE slide', () => {
    const b = build(SALES, { table: 't1', items: 'columns', label: 'Model Name', series: ['Monthly Sales Number (Total)'], tableView: 'same', title: 'Tata monthly car sales' }, v(), id, [])
    if ('problems' in b) throw new Error(b.problems.join(' '))
    expect(b.content).toHaveLength(1)
    const c = b.content[0] as any
    expect(c.chart).toMatchObject({ chartType: 'line', labels: MONTHS, series: [{ name: 'Monthly Sales Number (Total)', values: [59090, 62076, 62593, 65253, 68810, 73894] }] })
    expect(c.table.rows).toEqual([['Monthly Sales Number (Total)', '59,090', '62,076', '62,593', '65,253', '68,810', '73,894']])
    expect(c.note).toBe('Source: v3cars.com — table 1')
    expect(b.dataset).toMatchObject({ origin: 'sources', rows: MONTHS.map((m, i) => [m, [59090, 62076, 62593, 65253, 68810, 73894][i]]) })
    expect(b.traced.join('\n')).toContain('73,894')
  })
  it('"the exact table": the whole table, as on the page; too big to sit beside the chart, so it gets its own slide right after (never squeezed)', () => {
    const b = build(SALES, { table: 't1', items: 'columns', label: 'Model Name', series: ['Monthly Sales Number (Total)'], tableView: 'full', title: 'Tata monthly car sales' }, v(), id, [])
    if ('problems' in b) throw new Error(b.problems.join(' '))
    expect(b.content).toHaveLength(2)
    expect((b.content[0] as any).chart).toBeTruthy(); expect((b.content[0] as any).table).toBeUndefined()
    expect((b.content[1] as any).table.header).toEqual(['Model Name', ...MONTHS])
    expect((b.content[1] as any).table.rows[0]).toEqual(['Tata Nexon', '19,100', '18,335', '17,471', '18,431', '20,456', '21,966'])
    expect(b.notes.join(' ')).toMatch(/its own slide right after the chart/)
  })
  it('models as the items (rows) for one month: the total row is left out of the chart and said; long names go sideways', () => {
    const b = build(SALES, { table: 't1', items: 'rows', label: 'Model Name', series: ['Oct 2026'], tableView: 'same', title: 'October sales by model' }, v({ make: ['chart'] }), id, [])
    if ('problems' in b) throw new Error(b.problems.join(' '))
    const c = b.content[0] as any
    expect(c.chart.labels).toEqual(['Tata Nexon', 'Tata Punch', 'Tata Tiago', 'Tata Aeris'])
    expect(c.chart.series[0].values).toEqual([21966, 20525, 8043, 4005])
    expect(b.notes.join(' ')).toMatch(/total row is left out/)
  })
  it('READABLE: every model × every month (too many bars) turns round: months along the axis, one line each for the 5 biggest models in the latest month; the table keeps all', () => {
    const b = build(SALES, { table: 't1', items: 'rows', label: 'Model Name', series: MONTHS, tableView: 'full', title: 'Tata monthly car sales' }, v(), id, [])
    if ('problems' in b) throw new Error(b.problems.join(' '))
    const c = b.content[0] as any
    expect(c.chart.labels).toEqual(MONTHS)
    expect(c.chart.chartType).toBe('line')
    expect(c.chart.series.map((x: any) => x.name)).toEqual(['Tata Nexon', 'Tata Punch', 'Tata Tiago', 'Tata Aeris'])
    expect(c.chart.series[0].values).toEqual([19100, 18335, 17471, 18431, 20456, 21966])
    expect((b.content[1] as any).table.rows).toHaveLength(5) // the whole table, on its own slide
  })
  it('a name the model got wrong is a problem to fix (one more try), never a guess', () => {
    const b = build(SALES, { table: 't1', items: 'rows', label: 'Brand', series: ['Nov 2026'], tableView: 'same', title: 'x' }, v(), id, [])
    expect('problems' in b && b.problems.join(' ')).toMatch(/no column "Brand"/)
    const near = build(SALES, { table: 't1', items: 'rows', label: 'Model', series: ['Oct'], tableView: 'same', title: 'x' }, v({ make: ['chart'] }), id, [])
    expect('problems' in near).toBe(false) // "Model" = the one column "Model Name"; "Oct" = the one column "Oct 2026"
  })
})

describe('figures typed in a message', () => {
  it('years as items ("2022 100, 2023 150, 2024 220"), and several series one after another ("Shop A Jan 10, Feb 14; Shop B Jan 8, Feb 9")', () => {
    expect(pairsFromMessage('creat a grph for revnue 2022 100, 2023 150, 2024 220')!.rows).toEqual([['2022', '100'], ['2023', '150'], ['2024', '220']])
    const two = pairsFromMessage('Create a line graph comparing monthly sales of two shops: Shop A Jan 10, Feb 14, Mar 18; Shop B Jan 8, Feb 9, Mar 15')!
    expect(two.header).toEqual(['Item', 'Shop A', 'Shop B'])
    expect(two.rows).toEqual([['Jan', '10', '8'], ['Feb', '14', '9'], ['Mar', '18', '15']])
  })
  it('the last figure is kept when more words follow it ("…Mar 210, and highlight March", 2026-12-21: the comma after 210 made it a broken number and March vanished)', () => {
    const jan = [['Jan', '120'], ['Feb', '150'], ['Mar', '210']]
    for (const say of [
      'Add a chart of monthly leads: Jan 120, Feb 150, Mar 210, and highlight March.',
      'Jan 120, Feb 150, Mar 210, and highlight March',
      'Add a chart of monthly leads: Jan 120, Feb 150, Mar 210 and highlight March',
      'chart of leads: Jan 120, Feb 150, Mar 210, then make it blue',
      'monthly leads: Jan 120, Feb 150, Mar 210.',
      'monthly leads: Jan 120, Feb 150, Mar 210 (highlight March)',
    ]) expect(pairsFromMessage(say)!.rows, say).toEqual(jan)
    // a comma inside a number is still part of it
    expect(pairsFromMessage('revenue: Jan 1,250, Feb 1,400, Mar 2,100, and highlight March')!.rows).toEqual([['Jan', '1,250'], ['Feb', '1,400'], ['Mar', '2,100']])
  })
  it('when the choosing call fails, code chooses the table the person pointed at and its own columns (never a figure)', async () => {
    const { defaultChoice } = await import('./capabilities/visual.ts')
    const deckTable = { ...SALES, id: 'deck', origin: 'slide' as const }
    const attached = { ...table(['Region', 'Q1', 'Q2'], [['North', '1', '2'], ['South', '3', '4']]), id: 'att', origin: 'source' as const, attached: true }
    expect(defaultChoice([deckTable, attached], v({ make: ['chart'] }))).toMatchObject({ table: 'att', items: 'rows', label: 'Region', series: ['Q1', 'Q2'] })
    expect(defaultChoice([SALES], v({ make: ['chart', 'table'] }))).toMatchObject({ table: 't1', items: 'columns', series: ['Monthly Sales Number (Total)'], tableView: 'full' })
  })
})

describe('rules', () => {
  it('figures typed in a message become a table by code ("Q1 40, Q2 60, Q3 80 and Q4 100")', () => {
    const t = pairsFromMessage('Create a bar chart showing quarterly sales: Q1 40, Q2 60, Q3 80 and Q4 100.')!
    expect(t.rows).toEqual([['Q1', '40'], ['Q2', '60'], ['Q3', '80'], ['Q4', '100']])
    expect(pairsFromMessage('add a chart after slide 8')).toBeNull() // "slide 8" is a place, not data
    expect(pairsFromMessage('our revenue was 120 in 2023 and 150 in 2024, make a chart')).toBeNull() // a sentence ("in 2023" is not an item): read as text instead
  })
  it('a gap in the source is a gap: the item is left out of the chart (never drawn as 0) and said; the table keeps the cell as it is', () => {
    const t = table(['Company', 'Revenue'], [['Acme', '120'], ['Beta', '-'], ['Gamma', '150']], { origin: 'source', where: 'peers.csv — peers (rows 1–4)', sourceId: 's1' })
    const b = build(t, { table: 't1', items: 'rows', label: 'Company', series: ['Revenue'], tableView: 'same', title: 'Revenue' }, v(), id, ['s1'])
    if ('problems' in b) throw new Error(b.problems.join(' '))
    expect((b.content[0] as any).chart.labels).toEqual(['Acme', 'Gamma'])
    expect((b.content[0] as any).table.rows).toEqual([['Acme', '120'], ['Beta', '-'], ['Gamma', '150']])
    expect(b.dataset.rows).toEqual([['Acme', 120], ['Beta', null], ['Gamma', 150]])
    expect(b.dataset.sources).toEqual([{ sourceId: 's1', locator: 'table 1' }])
    expect(b.notes.join(' ')).toMatch(/Beta has no figure in the source/)
  })
  it('the person\'s chart type when the figures allow it; otherwise the fitting one, said; 3D is said honestly as not yet available', () => {
    const t = table(['Company', 'Revenue', 'Profit'], [['Acme', '120', '12'], ['Beta', '95', '8']])
    const pie = build(t, { table: 't1', items: 'rows', label: 'Company', series: ['Revenue', 'Profit'], tableView: 'same', title: 'x' }, v({ make: ['chart'], chartType: 'pie' }), id, [])
    if ('problems' in pie) throw new Error('x')
    expect((pie.content[0] as any).chart.chartType).toBe('bar')
    expect(pie.notes.join(' ')).toMatch(/pie chart does not fit/)
    const d3 = build(t, { table: 't1', items: 'rows', label: 'Company', series: ['Revenue'], tableView: 'same', title: 'x' }, v({ make: ['chart'], threeD: true }), id, [])
    if ('problems' in d3) throw new Error('x')
    expect((d3.content[0] as any).chart.threeD).toBe(true) // (a true 3D column chart now)
    expect(d3.notes.join(' ')).not.toMatch(/3D/)
  })
  it('chart choice: time = line, shares of 100% = doughnut, long names = sideways bars', () => {
    expect(chooseChart(MONTHS, [{ values: [1, 2, 3, 4, 5, 6] }])).toEqual({ type: 'line', horizontal: false })
    expect(chooseChart(['A', 'B', 'C'], [{ values: [50, 30, 20] }], '%')).toEqual({ type: 'doughnut', horizontal: false })
    expect(chooseChart(['Hindustan Unilever Limited', 'B'], [{ values: [5, 6] }])).toEqual({ type: 'bar', horizontal: true })
  })
  it('figure cards come from the dataset (latest, change worked out by code, highest), and the worked-out figures are vouched for the figure check', () => {
    const b = build(SALES, { table: 't1', items: 'columns', label: 'Model Name', series: ['Monthly Sales Number (Total)'], tableView: 'same', title: 'Sales' }, v({ make: ['chart', 'kpis'] }), id, [])
    if ('problems' in b) throw new Error('x')
    expect((b.content[0] as any).kpis).toEqual([{ value: '73,894', label: 'Monthly Sales Number (Total), Oct 2026' }, { value: '+7.4%', label: 'Change from Sep 2026' }, { value: 'Oct 2026', label: 'Highest Monthly Sales Number (Total)' }])
    expect(b.traced.join('\n')).toContain('+7.4%')
  })
})

describe('a data task brings its own slide (pipeline foldVisualSlides)', () => {
  it('"add a new slide after slide 8 with a chart and a table": the plain slide tasks fold into ONE data task placed after slide 8', async () => {
    const { foldVisualSlides } = await import('./pipeline.ts')
    const slide8 = { by: 'number', n: 8 }
    const intent = { kind: 'edit', clarity: 'act', unsupported: [], tasks: [
      { family: 'add_slide', targets: [], values: { count: 1, where: 'after', after: slide8 } },
      { family: 'add_slide', targets: [], values: { count: 1, where: 'after', after: slide8 } },
      { family: 'visual', targets: [{ by: 'added_by_task', task: 0 }], values: { make: ['chart'], about: 'sales' } },
      { family: 'visual', targets: [{ by: 'added_by_task', task: 1 }], values: { make: ['table'] } },
      { family: 'background', targets: [{ by: 'added_by_task', task: 2 }], values: { color: '#112233' } },
    ] } as never
    const out = foldVisualSlides(intent) as any
    expect(out.tasks.map((t: any) => t.family)).toEqual(['visual', 'background'])
    expect(out.tasks[0].values).toMatchObject({ make: ['chart', 'table'], where: 'new_slide', after: slide8, about: 'sales' })
    expect(out.tasks[0].targets).toEqual([])
    expect(out.tasks[1].targets).toEqual([{ by: 'added_by_task', task: 0 }]) // "make it blue" still points at the data slide
  })
  it('a plain slide another task still needs is kept; a lone data task is untouched', async () => {
    const { foldVisualSlides } = await import('./pipeline.ts')
    const intent = { kind: 'edit', clarity: 'act', unsupported: [], tasks: [
      { family: 'add_slide', targets: [], values: { count: 1, where: 'end' } },
      { family: 'visual', targets: [{ by: 'added_by_task', task: 0 }], values: { make: ['chart'] } },
      { family: 'text', targets: [{ by: 'added_by_task', task: 0 }], values: { request: 'write an intro' } },
    ] } as never
    const out = foldVisualSlides(intent) as any
    expect(out.tasks.map((t: any) => t.family)).toEqual(['add_slide', 'visual', 'text'])
    expect(out.tasks[1].values.after).toEqual({ by: 'last', count: 1 })
    const lone = { kind: 'edit', clarity: 'act', unsupported: [], tasks: [{ family: 'visual', targets: [], values: { make: ['chart'] } }] } as never
    expect(foldVisualSlides(lone)).toEqual(lone)
  })
})

describe('the figure check on a data slide', () => {
  it('passes when every figure is in the table it was read from (the dataset id and the source line are not figures); a figure that is not there is still caught', async () => {
    const { figuresNotInSources } = await import('../generation/policy.ts')
    const b = build(SALES, { table: 't1', items: 'columns', label: 'Model Name', series: ['Monthly Sales Number (Total)'], tableView: 'full', title: 'Tata monthly car sales' }, v({ make: ['chart', 'table', 'kpis'] }), () => 'x63y77z9', [])
    if ('problems' in b) throw new Error('x')
    for (const c of b.content) expect(figuresNotInSources({ ...c, note: 'Source: Sales (rows 3–7)' } as never, b.traced.join('\n'))).toEqual([])
    const bad = { ...(b.content[0] as any), chart: { ...(b.content[0] as any).chart, series: [{ name: 'x', values: [12345] }] } }
    expect(figuresNotInSources(bad, b.traced.join('\n'))).toEqual(['12345'])
  })
})

describe('where the figures are is a preference', () => {
  it('"using the attached page" (from: page) finds the attached link\'s table (stored as a source) and builds from it', async () => {
    const { visual } = await import('./capabilities/visual.ts')
    const src = { ...SALES, origin: 'source' as const, id: 'tbl1', sourceId: 's1' }
    const ctx = { virtual: { slides: [{ id: 'a', elements: [] }], sources: [{ id: 's1' }] }, instruction: 'using the attached page, chart the October sales by model', dataTables: async () => [src], newId: id, state: { focus: { current: 'a' } }, resolveAnchor: () => ({ ok: true, ids: ['a'] }),
      write: async () => ({ table: 'tbl1', items: 'rows', label: 'Model Name', series: ['Oct 2026'], tableView: 'same', title: 'October sales' }) } as never
    const step = await visual.run(ctx, [], v({ make: ['chart'], from: 'page' }))
    expect(step.refused ?? []).toEqual([])
    expect(step.ops).toHaveLength(1)
    expect((step.ops[0] as any).content.chart.series[0].values).toEqual([21966, 20525, 8043, 4005])
  })
})

describe('the choosing answer, as small models shape it', () => {
  it('a list, the table as an object, no title: read by code (the names are still checked)', async () => {
    const { pickOutput } = await import('./capabilities/visual.ts')
    expect(pickOutput.parse([{ table: { id: 't1', title: 'x' }, items: 'rows', series: ['Oct 2026'] }])).toMatchObject({ table: 't1', title: '', series: ['Oct 2026'] })
  })
})

describe('a chart is selected and only its type is asked ("make it a line chart instead")', () => {
  it('becomes a change to THAT chart, not a new chart; a request for a table, or naming other data, stays a data task', async () => {
    const { retargetVisualToSelection } = await import('./pipeline.ts')
    const state = { focus: { current: 's5' }, selection: { slideIds: ['s5'], elementIds: ['c5'] }, doc: { slides: [{ id: 's5', elements: [{ type: 'chart', id: 'c5' }] }] } } as never
    const intent = (values: Record<string, unknown>) => ({ kind: 'edit', clarity: 'act', unsupported: [], tasks: [{ family: 'visual', targets: [], values }] }) as never
    const out = retargetVisualToSelection(intent({ make: ['chart'], chartType: 'line' }), state, 'make it a line chart instead') as any
    expect(out.tasks[0]).toMatchObject({ family: 'element', values: { elements: [{ by: 'selected' }], ops: [{ op: 'chart_type', to: 'line' }] } })
    expect((retargetVisualToSelection(intent({ make: ['table'] }), state, 'turn it into a table') as any).tasks[0].family).toBe('visual')
    expect((retargetVisualToSelection(intent({ make: ['chart'], chartType: 'bar', from: 'sources' }), state, 'a bar chart from the sheet') as any).tasks[0].family).toBe('visual')
    expect((retargetVisualToSelection(intent({ make: ['chart'], chartType: 'line' }), { ...(state as any), selection: { slideIds: [], elementIds: [] } }, 'a line chart') as any).tasks[0].family).toBe('visual')
  })
})

describe('on THIS slide, through the route', () => {
  it('the step says what it added (the route ships only answers that applied something: without it the changes were dropped as "nothing changed")', async () => {
    const { visual } = await import('./capabilities/visual.ts')
    const slide = { id: 'a', layoutId: 'blank', locked: false, elements: [] }
    const ctx = { virtual: { aspectRatio: '16:9', slides: [slide], sources: [] }, instruction: 'add a chart to this slide: Alpha 5, Beta 7, Gamma 9', dataTables: async () => [], newId: id, state: { focus: { current: 'a' } }, resolveAnchor: () => ({ ok: true, ids: ['a'] }),
      write: async () => ({ table: 'message', items: 'rows', label: 'Item', series: ['Value'], tableView: 'same', title: 'Figures' }) } as never
    const step = await visual.run(ctx, [], v({ make: ['chart'], where: 'this_slide' }))
    expect(step.applied).toEqual(['Added a chart on slide 1'])
    expect(step.slideOps?.elementChanges?.[0]?.addChart?.series[0]?.values).toEqual([5, 7, 9])
  })
})

describe('figures written in text (P3): read by the model, every figure checked against its passage by code', () => {
  const pdf = { id: 'src1:0', title: 'annual-report', where: 'annual-report — p. 1', locator: 'p. 1', origin: 'source' as const, sourceId: 'src1', attached: true, text: 'Annual report 2025. Revenue by year (USD millions): 2021 210, 2022 245, 2023 290, 2024 340, 2025 410.' }
  it('a table whose figures are all written in the passage passes; a figure that is not there, or an item that is not its word, is a problem', async () => {
    const { extractedProblems } = await import('./capabilities/visual.ts')
    expect(extractedProblems({ header: ['Year', 'Revenue'], rows: [['2021', '210'], ['2025', '410']] }, pdf)).toEqual([])
    expect(extractedProblems({ header: ['Year', 'Revenue'], rows: [['2021', '215']] }, pdf).join(' ')).toMatch(/"215" is not written/)
    expect(extractedProblems({ header: ['Company', 'Revenue'], rows: [['Acme', '210']] }, pdf).join(' ')).toMatch(/"Acme" is not a word/)
    expect(extractedProblems({ header: ['a', 'b'], rows: [['2021', '210']] }, undefined)).toEqual(['that passage id does not exist'])
  })
  it('when the person attached a document with figures, the reader sees ONLY that (never a slide\'s sentence instead)', async () => {
    const { visual } = await import('./capabilities/visual.ts')
    let seen: string[] = []
    const ctx = { virtual: { aspectRatio: '16:9', slides: [{ id: 'a', layoutId: 'blank', locked: false, elements: [{ type: 'text', id: 't', role: 'body', paragraphs: [{ runs: [{ text: 'Revenue grew every year: 2022 120, 2023 150, 2024 210.' }] }] }] }], sources: [] }, instruction: 'use the attached PDF and chart the revenue', dataTables: async () => [], dataTexts: async () => [pdf], newId: id, state: { focus: { current: 'a' } }, resolveAnchor: () => ({ ok: true, ids: ['a'] }),
      write: async (req: { card: string; input: any }) => { if (req.card === 'visual_extract') { seen = req.input.passages.map((p: any) => p.id); return { tables: [] , missing: 'x' } } throw new Error('no') } } as never
    await visual.run(ctx, [], v({ make: ['chart'] }))
    expect(seen).toEqual(['src1:0'])
  })
  it('passages with figures that share the request\'s words come first', async () => {
    const { rankPassages } = await import('./capabilities/visual.ts')
    const other = { ...pdf, id: 'x', text: 'Our team grew to 45 people in 2024 and we opened 3 offices.' }
    expect(rankPassages([other, pdf, { ...pdf, id: 'nofig', text: 'No figures here at all.' }], 'chart the revenue by year').map((p) => p.id)).toEqual(['src1:0', 'x'])
  })
  it('no table answers the request: the text is read, the checked table is charted, it costs one more unit, and the reply says the figures were read from the text', async () => {
    const { visual } = await import('./capabilities/visual.ts')
    const calls: string[] = []
    const ctx = { virtual: { aspectRatio: '16:9', slides: [{ id: 'a', layoutId: 'blank', locked: false, elements: [] }], sources: [{ id: 'src1' }] }, instruction: 'Use the attached PDF and create a line chart showing the revenue growth over the last five years.', dataTables: async () => [], dataTexts: async () => [pdf], newId: id, state: { focus: { current: 'a' } }, resolveAnchor: () => ({ ok: true, ids: ['a'] }),
      write: async (req: { card: string; input: any }) => {
        calls.push(req.card)
        if (req.card === 'visual_extract') return { tables: [{ passage: 'src1:0', title: 'Revenue by year', header: ['Year', 'Revenue (USD millions)'], rows: [['2021', '210'], ['2022', '245'], ['2023', '290'], ['2024', '340'], ['2025', '410']] }] }
        return { table: req.input.tables[0].id, items: 'rows', label: 'Year', series: ['Revenue (USD millions)'], tableView: 'same', title: 'Revenue growth' }
      } } as never
    const step = await visual.run(ctx, [], v({ make: ['chart'], chartType: 'line' }))
    expect(calls).toEqual(['visual_extract', 'visual_pick'])
    // and with the deck holding a chart of its own (a template's sample), the attached PDF still comes first
    calls.length = 0
    const withDeckChart = { ...(ctx as any), virtual: { ...(ctx as any).virtual, slides: [{ id: 'a', layoutId: 'blank', locked: false, elements: [{ type: 'chart', id: 'sample', chartType: 'bar', labels: ['2021', '2022'], series: [{ name: 'Market size', values: [18, 22] }] }] }] } }
    const step2 = await visual.run(withDeckChart, [], v({ make: ['chart'], chartType: 'line' }))
    expect(calls[0]).toBe('visual_extract')
    expect((step2.ops[0] as any).content.chart.series[0].values).toEqual([210, 245, 290, 340, 410])
    expect(step.refused ?? []).toEqual([])
    expect((step.ops[0] as any).content.chart).toMatchObject({ chartType: 'line', labels: ['2021', '2022', '2023', '2024', '2025'], series: [{ values: [210, 245, 290, 340, 410] }] })
    expect(step.written).toBe(2) // one slide + reading the text
    expect(step.notes!.join(' ')).toMatch(/read from the text of annual-report — p\. 1, and each one was checked/)
  })
  it('a figure the model added that is not in the text: one more try with the problem named; still wrong = dropped, never charted', async () => {
    const { visual } = await import('./capabilities/visual.ts')
    let tries = 0
    const ctx = { virtual: { aspectRatio: '16:9', slides: [{ id: 'a', layoutId: 'blank', locked: false, elements: [] }], sources: [] }, instruction: 'chart the revenue from the PDF', dataTables: async () => [], dataTexts: async () => [pdf], newId: id, state: { focus: { current: 'a' } }, resolveAnchor: () => ({ ok: true, ids: ['a'] }),
      write: async (req: { card: string; input: any }) => { if (req.card === 'visual_extract') { tries++; return { tables: [{ passage: 'src1:0', header: ['Year', 'Revenue'], rows: [['2021', '210'], ['2026', '480']] }] } } throw new Error('not reached') } } as never
    const step = await visual.run(ctx, [], v({ make: ['chart'] }))
    expect(tries).toBe(2)
    expect(step.ops).toEqual([])
    expect(step.refused!.join(' ')).toMatch(/could not find those figures written there/)
  })
})

describe('a link the person pasted is what is charted (the Zomato case: slide 12\'s own figures were charted instead)', () => {
  const deckWithChart = { aspectRatio: '16:9', slides: [{ id: 'a', layoutId: 'blank', locked: false, elements: [{ type: 'chart', id: 'sample', chartType: 'line', labels: ['2024', '2025'], series: [{ name: 'Revenue', values: [179.72, 202.43] }] }] }], sources: [] }
  const page = { id: 'link1:0', title: 'Zomato revenue', where: 'stockcircle.com — part 1', locator: 'part 1', text: 'Quarterly Revenue $241.38B 77.62% YoY. Annual Revenue (TTM) $779.56B 143.65% YoY. Annual Revenue (TTM) a year earlier $319.95B.', origin: 'page' as const, attached: true }
  const base = { virtual: deckWithChart, instruction: 'add the more charts from: https://stockcircle.com/stocks/zomato.ns/total-revenue after the 12 slide.', dataTables: async () => [], dataTexts: async () => [page], newId: id, state: { focus: { current: 'a' }, selection: { slideIds: [], elementIds: [] } }, resolveAnchor: () => ({ ok: true, ids: ['a'] }) }
  it('the page has no figures I can chart: it says so, and the deck\'s own chart is NOT charted in its place', async () => {
    const { visual } = await import('./capabilities/visual.ts')
    const calls: string[] = []
    const ctx = { ...base, write: async (req: { card: string }) => { calls.push(req.card); return { tables: [], missing: 'the page draws its charts with script' } } } as never
    const step = await visual.run(ctx, [], v({ make: ['chart'], from: 'any' }))
    expect(calls).toEqual(['visual_extract', 'visual_extract']) // the reader is asked to look once more when it gives up; never the choosing call over slide 12's table
    expect(step.ops).toEqual([])
    expect(step.refused!.join(' ')).toMatch(/draws its charts with script/)
  })
  it('the page\'s figures are charted ALONE (the deck\'s chart is not offered next to them), and what the page did not hold is said', async () => {
    const { visual } = await import('./capabilities/visual.ts')
    let offered: string[] = []
    const ctx = { ...base, write: async (req: { card: string; input: any }) => {
      if (req.card === 'visual_extract') return { missing: 'the Total Revenue History chart (drawn by script)', tables: [{ passage: 'link1:0', title: 'Annual revenue', header: ['Period', 'Revenue ($B)'], rows: [['Annual Revenue (TTM) a year earlier', '319.95'], ['Annual Revenue (TTM)', '779.56']] }] }
      offered = req.input.tables.map((t: { where: string }) => t.where)
      return { table: req.input.tables[0].id, items: 'rows', label: 'Period', series: ['Revenue ($B)'], tableView: 'same', title: 'Annual revenue' }
    } } as never
    const step = await visual.run(ctx, [], v({ make: ['chart'], from: 'page' }))
    expect(offered).toEqual(['stockcircle.com — part 1']) // only the page
    expect(step.notes!.join(' ')).toMatch(/Not included: the Total Revenue History chart/)
    expect(step.notes!.join(' ')).toMatch(/read from the text of stockcircle.com/)
  })
  it('one figure is not a chart: the person is offered figure cards, and nothing is drawn', async () => {
    const { visual } = await import('./capabilities/visual.ts')
    const ctx = { ...base, write: async (req: { card: string; input: any }) => {
      if (req.card === 'visual_extract') return { tables: [{ passage: 'link1:0', title: 'Quarterly revenue', header: ['Period', 'Revenue ($B)'], rows: [['Quarterly Revenue', '241.38']] }] }
      return { table: req.input.tables[0].id, items: 'rows', label: 'Period', series: ['Revenue ($B)'], tableView: 'same', title: 'Quarterly revenue' }
    } } as never
    const step = await visual.run(ctx, [], v({ make: ['chart'], from: 'page' }))
    expect(step.ops).toEqual([])
    expect(step.ask!.text).toMatch(/too few for a chart/)
    expect(step.ask!.options[0]!.reply).toMatch(/figure cards/)
  })
  it('a quarter and a full year never share one table: the reader is told to split them, and a table that still mixes them is dropped', async () => {
    const { extractedProblems, periodClass } = await import('./capabilities/visual.ts')
    expect(periodClass('Quarterly Revenue (Sep 2026)')).toBe('quarter')
    expect(periodClass('Annual Revenue (TTM, Sep 2026)')).toBe('year')
    expect(periodClass('2024')).toBeNull()
    expect(extractedProblems({ header: ['Period', 'Revenue'], rows: [['Quarterly Revenue', '241.38'], ['Annual Revenue (TTM)', '779.56']] }, page).join(' ')).toMatch(/mix quarterly and annual/)
    expect(extractedProblems({ header: ['Period', 'Revenue'], rows: [['Quarterly Revenue', '241.38']] }, page)).toEqual([])
  })
  it('a source attached EARLIER in the chat is what "from the sources" means on a later message: its text is read (not a sample table of the deck), and the chart is made from it', async () => {
    const { visual } = await import('./capabilities/visual.ts')
    const earlierSource = { id: 'src1:0', title: 'Zerodha update', where: 'Zerodha update — part 6', locator: 'part 6', origin: 'source' as const, sourceId: 'src1', text: 'We started offering FDs this year and are already at ~₹130 crores in AUM. NPS is at ~₹155 crore.' } // (not attached to THIS message: no `attached`)
    let seen: string[] = []
    const ctx = { ...base, instruction: 'please add one more chart also', dataTexts: async () => [earlierSource],
      write: async (req: { card: string; input: any }) => {
        if (req.card === 'visual_extract') { seen = req.input.passages.map((p: { id: string }) => p.id); return { tables: [{ passage: 'src1:0', title: 'AUM of new products', header: ['Product', 'AUM (₹ crore)'], rows: [['FDs', '~₹130 crores'], ['NPS', '~₹155 crore']] }] } }
        return { table: req.input.tables[0].id, items: 'rows', label: 'Product', series: ['AUM (₹ crore)'], tableView: 'same', title: 'AUM of new products' }
      } } as never
    const step = await visual.run(ctx, [], v({ make: ['chart'], from: 'sources' }))
    expect(seen).toEqual(['src1:0'])
    expect(step.ops.length).toBeGreaterThan(0)
    expect(step.refused ?? []).toEqual([])
  })
  it('an item may be a short label made of the passage\'s own words ("Borrowed by clients"), but a word the passage does not have is an invention', async () => {
    const { extractedProblems } = await import('./capabilities/visual.ts')
    const p = { id: 'p1', title: 't', where: 'w', locator: 'part 7', origin: 'source' as const, text: 'Our MTF book now stands at ₹9,000 crores, our clients have borrowed ~₹6000 crore.' }
    expect(extractedProblems({ header: ['Item', 'Amount'], rows: [['MTF book', '₹9,000 crores'], ['Borrowed by clients', '~₹6000 crore']] }, p)).toEqual([])
    expect(extractedProblems({ header: ['Item', 'Amount'], rows: [['Client borrowing', '~₹6000 crore']] }, p)).toEqual([]) // ("borrowing" is of the family of the passage's "borrowed")
    expect(extractedProblems({ header: ['Item', 'Amount'], rows: [['Total revenue', '₹9,000 crores']] }, p).join(' ')).toMatch(/is not a word of passage/)
  })
  it('what the reader says is missing reaches the person clean: no internal passage id, no "None", no doubled full stop', async () => {
    const { visual } = await import('./capabilities/visual.ts')
    const run = async (missing: string) => {
      const ctx = { ...base, dataTexts: async () => [{ ...page, attached: true }], write: async (req: { card: string; input: any }) => { if (req.card === 'visual_extract') return { tables: [], missing }; throw new Error('not reached') } } as never
      return visual.run(ctx, [], v({ make: ['chart'], from: 'page' }))
    }
    expect((await run('The passage B86Q1AW3kSb0n7Ir1NUag:6 says ~25% of net worth, but the figure 24,000 is not written.')).refused!.join(' ')).toBe('I could not make that: the text says ~25% of net worth, but the figure 24,000 is not written. Send those figures, or attach the file that has them.')
    expect((await run('None.')).refused!.join(' ')).not.toMatch(/None/)
  })
  it('which table a chart comes from, without being told: by the items, series and title it shares; a table that shares nothing is not offered; two sources matching equally are asked about', async () => {
    const { rankForChart } = await import('./capabilities/visual.ts')
    const chart = { labels: ['FY23', 'FY24', 'FY25'], series: ['Revenue'], title: 'Revenue by year' }
    const rev = table(['Year', 'Revenue'], [['FY23', '100'], ['FY24', '120'], ['FY25', '130']], { id: 'rev', title: 'Revenue by year', sourceId: 'a', where: 'report-a.xlsx — Sheet1' })
    const staff = table(['Team', 'People'], [['Sales', '12'], ['Tech', '30']], { id: 'staff', title: 'Headcount', sourceId: 'a', where: 'report-a.xlsx — Sheet2' })
    const r1 = rankForChart(chart, [staff, rev])
    expect(r1.ordered.map((t) => t.id)).toEqual(['rev']); expect(r1.ambiguous).toBeNull()
    expect(rankForChart(chart, [staff]).ordered.map((t) => t.id)).toEqual(['staff']) // (nothing matches: all stay, the choosing call says what is missing)
    const rev2 = { ...rev, id: 'rev2', sourceId: 'b', where: 'report-b.pdf — table 1' }
    const r2 = rankForChart(chart, [rev, rev2])
    expect(r2.ambiguous!.map((t) => t.sourceId)).toEqual(['a', 'b'])
    expect(rankForChart(chart, [rev, { ...rev, id: 'rev3' }]).ambiguous).toBeNull() // (the same source twice is not a question)
  })
  it('a long series over time shows the LATEST 24 periods (not the oldest), says so, and the table keeps every row', async () => {
    const { build } = await import('./capabilities/visual.ts')
    const rows = Array.from({ length: 30 }, (_, k) => { const m = k % 12, y = 2020 + Math.floor(k / 12); return [`${y}-${String(m + 1).padStart(2, '0')}-28`, String(1000 + k * 10)] })
    const t = table(['date', 'revenue'], rows, { id: 'long', title: 'Revenue history', where: 'x', origin: 'source' })
    const b = build(t, { table: 'long', items: 'rows', label: 'date', series: ['revenue'], tableView: 'full', title: 'Revenue history' } as never, v({ make: ['chart', 'table'] }), id, [])
    if ('problems' in b) throw new Error(b.problems.join())
    const chart = (b.content as { chart?: { labels: string[] } }[]).find((c) => c.chart)!.chart!
    expect(chart.labels).toHaveLength(24)
    expect(chart.labels[0]).toBe(rows[6]![0]); expect(chart.labels.at(-1)).toBe(rows[29]![0])
    expect(b.notes.join(' ')).toMatch(/shows the latest 24 of 30 items/)
    expect(b.dataset.rows).toHaveLength(30)
  })
  it('two sources that both hold the figure: asked which (never picked silently), unless one is named or only one is attached', async () => {
    const { rivalSource, visual } = await import('./capabilities/visual.ts')
    const a = table(['Year', 'Revenue'], [['2023', '100'], ['2024', '120']], { id: 'a', title: 'Report A revenue', where: 'Acme report.xlsx — Sheet1', sourceId: 'sa', origin: 'source' })
    const b = table(['Year', 'Revenue'], [['2023', '90'], ['2024', '110']], { id: 'b', title: 'Report B revenue', where: 'Beta report.xlsx — Sheet1', sourceId: 'sb', origin: 'source' })
    const pick = { series: ['Revenue'], label: 'Year' }
    expect(rivalSource(a, pick, [a, b], 'make a chart of revenue')!.id).toBe('b')
    expect(rivalSource(a, pick, [a, b], 'make a chart of revenue from the Beta report')).toBeNull() // (a word only one of them has: named)
    expect(rivalSource(a, pick, [a, { ...b, attached: undefined }], 'chart of revenue')!.id).toBe('b')
    expect(rivalSource({ ...a, attached: true }, pick, [{ ...a, attached: true }, b], 'chart of revenue')).toBeNull() // (one attached to this message)
    expect(rivalSource(a, { series: ['Profit'], label: 'Year' }, [a, b], 'chart')).toBeNull() // (the other has no such column)
    const ctx = { ...base, instruction: 'make a chart of revenue', dataTables: async () => [a, b], dataTexts: async () => [], write: async (req: { input: any }) => ({ table: 'a', items: 'rows', label: 'Year', series: ['Revenue'], tableView: 'same', title: 'Revenue' }) } as never
    const step = await visual.run(ctx, [], v({ make: ['chart'], from: 'sources' }))
    expect(step.ops).toEqual([])
    expect(step.ask!.text).toMatch(/Both Acme report.xlsx and Beta report.xlsx have Revenue/)
    expect(step.ask!.options.map((o) => o.label)).toEqual(['Acme report.xlsx', 'Beta report.xlsx'])
    expect(step.ask!.options[1]!.reply).toContain('(use "Beta report.xlsx")')
  })
  it('an update from the data says what changed: old → new per figure, items added or removed, a changed unit; and when nothing differs it says so', async () => {
    const { changeReport } = await import('./capabilities/visual.ts')
    const before = { labels: ['FY23', 'FY24', 'FY25'], series: [{ name: 'Revenue', values: [100, 120, 130] }], unit: 'INR crore' }
    expect(changeReport(before, { labels: ['FY23', 'FY24', 'FY25', 'FY26'], series: [{ name: 'Revenue', values: [100, 125, 130, 150] }], unit: 'INR crore' })).toEqual(['Changed figures: FY24: 120 → 125.', 'Added: FY26.'])
    expect(changeReport(before, { labels: ['FY24', 'FY25'], series: [{ name: 'Revenue', values: [120, 130] }], unit: 'USD m' })).toEqual(['No longer shown: FY23.', 'The unit changed from INR crore to USD m: check it is the same measure.'])
    expect(changeReport(before, before)).toEqual(['Every figure on the chart is the same as in the source.'])
  })
  it('a follow-up with no link ("2 more charts from it"): the page the chat was about is read and charted, never slide 12', async () => {
    const { visual } = await import('./capabilities/visual.ts')
    let seen: string[] = []
    const ctx = { ...base, instruction: 'i said all charts so 2 more charts is remaining', dataTexts: async () => [], earlierData: async () => ({ tables: [], texts: [{ ...page, attached: undefined }] }),
      write: async (req: { card: string; input: any }) => { if (req.card === 'visual_extract') { seen = req.input.passages.map((p: { id: string }) => p.id); return { tables: [], missing: 'x' } } throw new Error('not reached') } } as never
    const step = await visual.run(ctx, [], v({ make: ['chart'], from: 'page' }))
    expect(seen).toEqual(['link1:0'])
    expect(step.ops).toEqual([])
  })
})

// ─── SEVERAL SOURCES COMPARED (P4) ───────────────────────────────────────────────────────────────────────────────────────────────────
describe('several sources joined into one dataset (P4: buildCombined)', () => {
  const report = (id: string, where: string, header: string[], rows: string[][], o: Partial<DataTable> = {}) => table(header, rows, { id, title: `${where} figures`, where: `${where} — p. 3`, origin: 'source', locator: 'p. 3', sourceId: `src-${id}`, ...o })
  const ACME = report('a', 'acme-annual-report-2025', ['Year', 'Revenue (USD m)'], [['2023', '1,200'], ['2024', '1,350'], ['2025', '1,500']])
  const BETA = report('b', 'beta-annual-report-2025', ['Year', 'Revenue (USD bn)'], [['2023', '0.9'], ['2024', '1.1'], ['2025', '1.25']])
  const GAMMA = report('c', 'gamma-annual-report-2025', ['Fiscal year', 'Revenue (USD m)'], [['FY2025', '640'], ['FY2024', '610'], ['FY2023', '580']])
  const pick = (combine: any[], o: Record<string, unknown> = {}) => ({ table: 'combine', items: 'rows' as const, series: [], tableView: 'same' as const, title: 'Revenue compared', combine: combine.map((c) => ({ items: 'rows', series: [], ...c })), ...o })
  const tables = [ACME, BETA, GAMMA]

  it('three annual reports, one line each: years matched ("FY2024" = "2024") and in order, $bn put on the $m scale (said), every figure traced, all three sources named', () => {
    const b = buildCombined(tables, pick([{ table: 'a', label: 'Year', series: ['Revenue (USD m)'], as: ['Acme'] }, { table: 'b', label: 'Year', series: ['Revenue (USD bn)'], as: ['Beta'] }, { table: 'c', label: 'Fiscal year', series: ['Revenue (USD m)'], as: ['Gamma'] }]), v(), id, ['src-a', 'src-b', 'src-c'])
    if (!('content' in b)) throw new Error(JSON.stringify(b))
    const c = b.content[0] as any
    expect(c.chart.chartType).toBe('line')
    expect(c.chart.labels).toEqual(['2023', '2024', '2025'])
    expect(c.chart.series).toEqual([{ name: 'Acme', values: [1200, 1350, 1500] }, { name: 'Beta', values: [900, 1100, 1250] }, { name: 'Gamma', values: [580, 610, 640] }])
    expect(c.table.header).toEqual(['Year', 'Acme', 'Beta', 'Gamma'])
    expect(c.table.rows[0]).toEqual(['2023', '1,200', '900', '580'])
    expect(c.title).toBe('Revenue compared (USD m)')
    expect(c.note).toBe('Sources: acme-annual-report-2025 — p. 3; beta-annual-report-2025 — p. 3; gamma-annual-report-2025 — p. 3')
    expect(b.notes.join(' ')).toMatch(/beta-annual-report-2025 gives "Revenue \(USD bn\)" in USD bn; it is shown in USD m \(× 1,000\)/)
    expect(b.dataset.sources.map((s) => s.sourceId)).toEqual(['src-a', 'src-b', 'src-c'])
    expect(b.dataset.columns.map((x) => [x.name, x.unit])).toEqual([['Year', undefined], ['Acme', 'USD m'], ['Beta', 'USD m'], ['Gamma', 'USD m']])
    // the figure guard sees every figure on the slide, the converted ones too
    expect(figuresInTextNotIn([...c.chart.series.flatMap((s: any) => s.values), ...c.table.rows.flat()].join(' '), b.traced.join('\n'))).toEqual([])
  })

  it('one company, two reports, the same "Revenue" continuing: the shared year is used once when both agree', () => {
    const r24 = report('r24', 'acme-2024', ['Year', 'Revenue (USD m)'], [['2023', '1,200'], ['2024', '1,350']])
    const r25 = report('r25', 'acme-2025', ['Year', 'Revenue (USD m)'], [['2024', '1,350'], ['2025', '1,500']])
    const b = buildCombined([r24, r25], pick([{ table: 'r24', label: 'Year', series: ['Revenue (USD m)'], as: ['Revenue'] }, { table: 'r25', label: 'Year', series: ['Revenue (USD m)'], as: ['Revenue'] }]), v({ make: ['chart'] }), id, [])
    if (!('content' in b)) throw new Error(JSON.stringify(b))
    expect((b.content[0] as any).chart).toMatchObject({ labels: ['2023', '2024', '2025'], series: [{ name: 'Revenue', values: [1200, 1350, 1500] }] })
  })

  it('a restated year (the reports disagree): ASKED, one button per report, never picked silently; with the person\'s choice (prefer) that report\'s figure is used and said', () => {
    const r24 = report('r24', 'acme-2024', ['Year', 'Revenue (USD m)'], [['2023', '1,200'], ['2024', '1,350']])
    const r25 = report('r25', 'acme-2025', ['Year', 'Revenue (USD m)'], [['2024', '1,320'], ['2025', '1,500']])
    const parts = [{ table: 'r24', label: 'Year', series: ['Revenue (USD m)'], as: ['Revenue'] }, { table: 'r25', label: 'Year', series: ['Revenue (USD m)'], as: ['Revenue'] }]
    const asked = buildCombined([r24, r25], pick(parts), v(), id, [])
    expect('ask' in asked && asked.ask.text).toMatch(/disagree: Revenue for 2024 is 1,350 in acme-2024 and 1,320 in acme-2025/)
    expect('ask' in asked && asked.ask.options.map((o) => o.label)).toEqual(['Use acme-2024', 'Use acme-2025'])
    const b = buildCombined([r24, r25], pick(parts, { prefer: 'r25' }), v({ make: ['chart'] }), id, [])
    if (!('content' in b)) throw new Error(JSON.stringify(b))
    expect((b.content[0] as any).chart.series[0].values).toEqual([1200, 1320, 1500])
    expect(b.notes.join(' ')).toMatch(/figures from acme-2025 are used, as you said/)
  })

  it('different currencies are never converted (no invented exchange rate): asked', () => {
    const inr = report('i', 'tata-report', ['Year', 'Revenue (₹ crore)'], [['2024', '4,37,928'.replace(/,/g, '')], ['2025', '440000']])
    const b = buildCombined([ACME, inr], pick([{ table: 'a', label: 'Year', series: ['Revenue (USD m)'], as: ['Acme'] }, { table: 'i', label: 'Year', series: ['Revenue (₹ crore)'], as: ['Tata'] }]), v(), id, [])
    expect('ask' in b && b.ask.text).toMatch(/different currencies \(USD in acme-annual-report-2025 and INR in tata-report\)/)
    expect('ask' in b && b.ask.options.map((o) => o.reply)).toEqual(['Make it only from the figures of acme-annual-report-2025 — p. 3', 'Make it only from the figures of tata-report — p. 3'])
  })

  it('yearly beside quarterly figures cannot share an axis: asked', () => {
    const q = report('q', 'beta-q-report', ['Quarter', 'Revenue (USD m)'], [['Q1 2025', '300'], ['Q2 2025', '310']])
    const b = buildCombined([ACME, q], pick([{ table: 'a', label: 'Year', series: ['Revenue (USD m)'], as: ['Acme'] }, { table: 'q', label: 'Quarter', series: ['Revenue (USD m)'], as: ['Beta'] }]), v(), id, [])
    expect('ask' in b && b.ask.text).toMatch(/acme-annual-report-2025 gives yearly figures and beta-q-report quarterly ones/)
  })

  it('a revenue table and a profit table: companies matched without their legal form ("Acme Ltd." = "Acme"), one series per measure; a company in one table only is a gap, said', () => {
    const rev = report('rev', 'revenue.xlsx', ['Company', 'Revenue (USD m)'], [['Acme Ltd.', '1,500'], ['Beta Corp', '1,250'], ['Delta', '400']])
    const pro = report('pro', 'profit.xlsx', ['Company', 'Profit (USD m)'], [['Acme', '210'], ['Beta Corporation', '95']])
    const b = buildCombined([rev, pro], pick([{ table: 'rev', label: 'Company', series: ['Revenue (USD m)'] }, { table: 'pro', label: 'Company', series: ['Profit (USD m)'] }]), v(), id, [])
    if (!('content' in b)) throw new Error(JSON.stringify(b))
    const c = b.content[0] as any
    expect(c.chart.labels).toEqual(['Acme Ltd.', 'Beta Corp'])
    expect(c.chart.series).toEqual([{ name: 'Revenue (USD m)', values: [1500, 1250] }, { name: 'Profit (USD m)', values: [210, 95] }])
    expect(c.table.rows).toEqual([['Acme Ltd.', '1,500', '210'], ['Beta Corp', '1,250', '95'], ['Delta', '400', '']])
    expect(b.notes.join(' ')).toMatch(/Delta has no figure in the source/)
  })

  it('two series with one name and no "as": each gets its source\'s name (never joined by accident)', () => {
    const x = report('x', 'shop-a.csv', ['Month', 'Sales'], [['Jan', '10'], ['Feb', '12']])
    const y = report('y', 'shop-b.csv', ['Month', 'Sales'], [['Jan', '8'], ['Feb', '9']])
    const b = buildCombined([x, y], pick([{ table: 'x', label: 'Month', series: ['Sales'] }, { table: 'y', label: 'Month', series: ['Sales'] }]), v({ make: ['chart'] }), id, [])
    if (!('content' in b)) throw new Error(JSON.stringify(b))
    expect((b.content[0] as any).chart.series.map((s: any) => s.name)).toEqual(['Sales (shop-a.csv)', 'Sales (shop-b.csv)'])
  })

  it('a wrong name in one part is a problem naming that table (one more try), never a guess', () => {
    const b = buildCombined(tables, pick([{ table: 'a', label: 'Year', series: ['Profit'] }, { table: 'b', label: 'Year', series: ['Revenue (USD bn)'] }]), v(), id, [])
    expect('problems' in b && b.problems[0]).toMatch(/In a: There is no column "Profit"/)
  })

  it('units and items read by code: currency × scale × the rest; "FY 2023-24" = "2023-24"', () => {
    expect(readUnit('USD m')).toEqual({ currency: 'USD', scale: 1e6, rest: '' })
    expect(readUnit('Rs crore')).toEqual({ currency: 'INR', scale: 1e7, rest: '' })
    expect(readUnit('%')).toEqual({ scale: 1, rest: '%' })
    expect(itemKey('FY 2023-24')).toBe('2023-24')
    expect(itemKey('FY2024')).toBe('2024')
    expect(itemKey('Acme Ltd*')).toBe('acme ltd')
  })
})

// ─── design wishes on a chart made from data (P5, C5: "blue and purple, highlight the highest") ─────────────────────────────────────────────
describe('a highlight asked for months makes bars, so it can show', () => {
  const MSG = table(['Item', 'Value'], [['Jan', '120'], ['Feb', '150'], ['Mar', '210']], { origin: 'message', where: 'your message', title: 'Figures in your message' })
  const pick = (o: Record<string, unknown> = {}) => ({ table: 't1', items: 'rows' as const, label: 'Item', series: ['Value'], tableView: 'same' as const, title: 'Monthly leads', ...o })
  const chartOf = (p: ReturnType<typeof pick>, vv = v({ make: ['chart'] })) => { const b = build(MSG, p, vv, id, []); if ('problems' in b) throw new Error(b.problems.join(' ')); return { chart: (b.content[0] as any).chart, notes: b.notes } }
  it('months alone are a line; with a highlight (named, highest or lowest) and no type named they are bars', () => {
    expect(chartOf(pick()).chart.chartType).toBe('line')
    for (const o of [{ highlight: 'highest' }, { highlightItems: ['Mar'] }]) {
      const r = chartOf(pick(o as never))
      expect(r.chart.chartType, JSON.stringify(o)).toBe('bar')
      expect(r.notes.join(' ')).toMatch(/A highlight shows on bars, so this is a bar chart/)
    }
  })
  it('a type the person named is kept (a line chart with a highlight says that nothing can be highlighted)', () => {
    expect(chartOf(pick({ highlight: 'highest' }), v({ make: ['chart'], chartType: 'line' })).chart.chartType).toBe('line')
  })
})

describe('the person\'s colours and highlight (chartLook)', () => {
  const theme = { primary: '#112233', secondary: '#445566', accent: '#778899', textPrimary: '#000000' } as never
  const bar = () => ({ chartType: 'bar', labels: ['North', 'South', 'East'], series: [{ name: 'Sales', values: [120, 95, 150] }] }) as any
  it('"blue and purple, highlight the highest": the first colour for the bars, the second for the highest one, worked out by code', () => {
    const c = bar(), notes: string[] = []
    chartLook(c, { colors: ['#2563eb', '#7C3AED'], highlight: 'highest' }, theme, notes)
    expect(c).toMatchObject({ colors: ['#2563EB', '#7C3AED'], highlight: ['East'] })
    expect(notes).toEqual(['The highest figure is highlighted (East).'])
  })
  it('the deck\'s own colour words are used; a word that is not a colour is said, never guessed; extra colours are said', () => {
    const c = bar(), notes: string[] = []
    chartLook(c, { colors: ['accent', 'sunset glow', 'purple'] }, theme, notes)
    expect(c.colors).toEqual(['#778899'])
    expect(notes.join(' ')).toMatch(/"sunset glow" is not a colour I can use/)
    expect(notes.join(' ')).toMatch(/one series, so one colour was not needed/)
  })
  it('a highlight that cannot show (several series, a line chart) is said, and nothing is highlighted', () => {
    const two = { ...bar(), series: [{ name: 'A', values: [1, 2, 3] }, { name: 'B', values: [3, 2, 1] }] }, notes: string[] = []
    chartLook(two, { highlight: 'highest' }, theme, notes)
    expect(two.highlight).toBeUndefined(); expect(notes[0]).toMatch(/this one has 2/)
    const line = { ...bar(), chartType: 'line' }, n2: string[] = []
    chartLook(line, { highlight: 'lowest' }, theme, n2)
    expect(line.highlight).toBeUndefined(); expect(n2[0]).toMatch(/this is a line chart/)
  })
  it('items the person NAMED are highlighted (not the highest), matched to the chart\'s own names; a name that is not there is said (2026-12-21: "highlight Feb" was dropped without a word)', () => {
    const c = bar(), notes: string[] = []
    chartLook(c, { items: ['south'] }, theme, notes)
    expect(c.highlight).toEqual(['South'])
    expect(notes).toEqual(['South is highlighted.'])
    const d = bar(), n2: string[] = []
    chartLook(d, { items: ['East', 'West'], highlight: 'lowest' }, theme, n2) // (named wins over "lowest")
    expect(d.highlight).toEqual(['East'])
    expect(n2.join(' ')).toMatch(/There is no "West" in the chart, so only the others are highlighted/)
    const e = bar(), n3: string[] = []
    chartLook(e, { items: ['March'] }, theme, n3)
    expect(e.highlight).toBeUndefined()
    expect(n3).toEqual(['There is no "March" in the chart, so nothing is highlighted.'])
    const line = { ...bar(), chartType: 'line' }, n4: string[] = []
    chartLook(line, { items: ['East'] }, theme, n4)
    expect(line.highlight).toBeUndefined(); expect(n4[0]).toMatch(/this is a line chart/)
  })
  it('ties: every item with the highest figure is highlighted', () => {
    const c = { ...bar(), series: [{ name: 'S', values: [150, 95, 150] }] }, notes: string[] = []
    chartLook(c, { highlight: 'highest' }, theme, notes)
    expect(c.highlight).toEqual(['North', 'East'])
  })
})

// ─── CHANGE a chart made from data (P5: updateFromData) ──────────────────────────────────────────────────────────────────────────────────
describe('a chart made from data, changed from its data ("add the expenses too")', () => {
  const deck = (o: { colors?: string[]; highlight?: string[] } = {}) => {
    const chart = { type: 'chart', id: 'dch', x: 120, y: 260, width: 820, height: 600, rotation: 0, locked: false, zIndex: 5, opacity: 1, chartType: 'bar', labels: ['North', 'South', 'East'], series: [{ name: 'Revenue', values: [120, 95, 150] }], datasetId: 'ds1', ...o }
    const table = { type: 'table', id: 'dtb', x: 1000, y: 260, width: 800, height: 400, rotation: 0, locked: false, zIndex: 6, opacity: 1, header: ['Region', 'Revenue'], rows: [['North', '120'], ['South', '95'], ['East', '150']], datasetId: 'ds1' }
    const full = { type: 'table', id: 'full', x: 120, y: 300, width: 1200, height: 400, rotation: 0, locked: false, zIndex: 5, opacity: 1, header: ['Region', 'Revenue', 'Expenses'], rows: [['North', '120', '80'], ['South', '95', '70'], ['East', '150', '90']] }
    return { aspectRatio: '16:9', theme: { colors: { primary: '#112233', secondary: '#445566', accent: '#778899', textPrimary: '#000000' } }, sources: [], slides: [{ id: 'a', locked: false, elements: [chart, table] }, { id: 'b', locked: false, elements: [full] }], datasets: [{ id: 'ds1', title: 'Revenue by region', columns: [{ name: 'Region', kind: 'text' }, { name: 'Revenue', kind: 'number' }], rows: [], origin: 'slides', sources: [] }] }
  }
  const run = async (doc: object, answer: object, selected: string[] = []) => {
    const { visual } = await import('./capabilities/visual.ts')
    let seen: any
    const ctx = { virtual: doc, instruction: 'add the expenses too', dataTables: async () => [], newId: id, state: { focus: { current: 'a' }, selection: { slideIds: ['a'], elementIds: selected } }, resolveAnchor: () => ({ ok: true, ids: ['a'] }), write: async (c: any) => { seen = c.input; return answer } } as never
    return { step: await visual.run(ctx, [], v({ make: ['chart'], where: 'update' })), seen }
  }
  it('the chart and its table change IN PLACE with the other table\'s own figures, as ONE dataset (same id); the choosing call sees the chart as it is now', async () => {
    const { step, seen } = await run(deck(), { table: 'slide2-full', items: 'rows', label: 'Region', series: ['Revenue', 'Expenses'], title: 'Revenue and expenses' })
    expect(seen.current).toEqual({ table: 'slide1-dch', chartType: 'bar', items: ['North', 'South', 'East'], series: ['Revenue'] })
    const [c, t] = step.slideOps!.elementChanges!
    expect(c).toMatchObject({ slideId: 'a', elementId: 'dch', patch: { chartType: 'bar', labels: ['North', 'South', 'East'], series: [{ name: 'Revenue', values: [120, 95, 150] }, { name: 'Expenses', values: [80, 70, 90] }] } })
    expect(t).toMatchObject({ elementId: 'dtb', patch: { header: ['Region', 'Revenue', 'Expenses'], rows: [['North', '120', '80'], ['South', '95', '70'], ['East', '150', '90']] } })
    expect(step.slideOps!.datasets![0]!.id).toBe('ds1')
    expect(step.ops).toEqual([])
  })
  it('the chart\'s look is kept where it still fits: its colours stay; a highlight that cannot show on two series is taken off', async () => {
    const { step } = await run(deck({ colors: ['#111111', '#222222'], highlight: ['East'] }), { table: 'slide2-full', items: 'rows', label: 'Region', series: ['Revenue', 'Expenses'], title: 'x' })
    const p = step.slideOps!.elementChanges![0]!.patch!
    expect(p.colors).toBeUndefined() // (unchanged, so not in the change)
    expect(p.highlight).toBeNull()
  })
  it('design wishes read by the choosing call ("make it blue and purple and highlight the highest") apply to the changed chart', async () => {
    const { step } = await run(deck(), { table: 'slide1-dch', items: 'rows', label: 'Item', series: ['Revenue'], title: 'x', colors: ['#2563EB', '#7C3AED'], highlight: 'highest' })
    expect(step.slideOps!.elementChanges![0]!.patch).toMatchObject({ colors: ['#2563EB', '#7C3AED'], highlight: ['East'] })
    expect(step.notes!.join(' ')).toMatch(/highest figure is highlighted \(East\)/)
  })
  it('two charts on the slide and none selected: asked to select one, nothing changed; a locked chart is said', async () => {
    const two = deck(); (two.slides[0]!.elements as any[]).push({ ...two.slides[0]!.elements[0], id: 'other' })
    expect((await run(two, {})).step.refused?.[0]).toMatch(/Slide 1 has 2 charts: select the one/)
    const locked = deck({}); (locked.slides[0]!.elements[0] as any).locked = true
    expect((await run(locked, {})).step.refused?.[0]).toMatch(/locked/)
  })
  it('a chart MADE FROM DATA selected + a chart asked for = that chart changes (decided by code from the selection, not the words)', async () => {
    const { retargetVisualToSelection } = await import('./pipeline.ts')
    const state = { focus: { current: 's5' }, selection: { slideIds: ['s5'], elementIds: ['c5'] }, doc: { slides: [{ id: 's5', elements: [{ type: 'chart', id: 'c5', datasetId: 'd1' }] }] } } as never
    const intent = (values: Record<string, unknown>) => ({ kind: 'edit', clarity: 'act', unsupported: [], tasks: [{ family: 'visual', targets: [], values }] }) as never
    expect((retargetVisualToSelection(intent({ make: ['chart'], about: 'expenses' }), state, 'add the expenses too') as any).tasks[0]).toMatchObject({ family: 'visual', values: { where: 'update' } })
    expect((retargetVisualToSelection(intent({ make: ['chart'], chartType: 'line' }), state, 'make it a line chart') as any).tasks[0].family).toBe('element')
    expect((retargetVisualToSelection(intent({ make: ['table'] }), state, 'turn it into a table') as any).tasks[0].values.where).toBeUndefined()
  })
})

describe('figures written in the MESSAGE are read from the message (G4: a slide saying something similar is not read instead)', () => {
  it('"our revenue was 120 in 2023 and 150 in 2024": the reader sees only the message, so the chart is 120, 150', async () => {
    const { visual } = await import('./capabilities/visual.ts')
    const prose = { type: 'text', id: 'p', role: 'body', x: 0, y: 0, width: 800, height: 100, rotation: 0, locked: false, zIndex: 1, opacity: 1, color: 'textPrimary', fontSize: 28, paragraphs: [{ runs: [{ text: 'Revenue grew every year: 2022 120, 2023 150, 2024 210.' }] }] }
    const doc = { aspectRatio: '16:9', theme: { colors: {} }, sources: [], slides: [{ id: 'a', locked: false, elements: [] }, { id: 'b', locked: false, elements: [prose] }] }
    const seen: string[][] = []
    const ctx = { virtual: doc, instruction: 'our revenue was 120 in 2023 and 150 in 2024, show it as a bar chart', dataTables: async () => [], dataTexts: async () => [], newId: id, state: { focus: { current: 'a' }, selection: { slideIds: [], elementIds: [] } }, resolveAnchor: () => ({ ok: true, ids: ['a'] }),
      write: async (c: any) => {
        if (c.card === 'visual_extract') { seen.push(c.input.passages.map((p: any) => p.id)); return { tables: [{ passage: 'message', title: 'Revenue', header: ['Year', 'Revenue'], rows: [['2023', '120'], ['2024', '150']] }] } }
        return { table: 'text1', items: 'rows', label: 'Year', series: ['Revenue'], title: 'Revenue' }
      } } as never
    const step = await visual.run(ctx, [], v({ make: ['chart'], chartType: 'bar' }))
    expect(seen).toEqual([['message']])
    expect((step.ops[0] as any).content.chart.series[0].values).toEqual([120, 150])
  })
})

describe('figures typed in the message win over the deck\'s own chart of the same years (suite 124 G4, 2026-12-20)', () => {
  it('a deck already charting 2022 210, 2023 245, 2024 290: "our revenue was 120 in 2023 and 150 in 2024" is read from the message and charted as 120, 150', async () => {
    const { visual } = await import('./capabilities/visual.ts')
    const chart = { type: 'chart', id: 'c', x: 0, y: 0, width: 800, height: 400, rotation: 0, locked: false, zIndex: 1, opacity: 1, chartType: 'bar', labels: ['2022', '2023', '2024'], series: [{ name: 'Revenue', values: [210, 245, 290] }] }
    const doc = { aspectRatio: '16:9', theme: { colors: {} }, sources: [], slides: [{ id: 'a', locked: false, elements: [] }, { id: 'b', locked: false, elements: [chart] }] }
    const calls: string[] = []
    const ctx = { virtual: doc, instruction: 'our revenue was 120 in 2023 and 150 in 2024, show it as a bar chart', dataTables: async () => [], dataTexts: async () => [], newId: id, state: { focus: { current: 'a' }, selection: { slideIds: [], elementIds: [] } }, resolveAnchor: () => ({ ok: true, ids: ['a'] }),
      write: async (c: any) => {
        calls.push(c.card)
        if (c.card === 'visual_extract') return { tables: [{ passage: 'message', title: 'Revenue', header: ['Year', 'Revenue'], rows: [['2023', '120'], ['2024', '150']] }] }
        // the choosing call is offered ONLY the message's figures (the deck's chart is not next to them)
        expect(c.input.tables.map((t: any) => t.id)).toEqual(['text1'])
        return { table: 'text1', items: 'rows', label: 'Year', series: ['Revenue'], title: 'Revenue' }
      } } as never
    const step = await visual.run(ctx, [], v({ make: ['chart'], chartType: 'bar', from: 'message' }))
    expect(calls).toEqual(['visual_extract', 'visual_pick'])
    expect((step.ops[0] as any).content.chart.series[0].values).toEqual([120, 150])
  })
})

describe('one name joins series only when they ARE one measure (G2: "Key statistics" for revenue and employees)', () => {
  it('the choice\'s shared name is checked against the columns: different figures stay apart under their own names, said; the same measure still joins', () => {
    const p1 = table(['Year', 'Revenue (USD m)'], [['2021', '210'], ['2022', '245']], { id: 'p1', where: 'annual-report — p. 1', origin: 'source', locator: 'p. 1' })
    const p2 = table(['Year', 'Employees'], [['2021', '1,200'], ['2022', '1,350']], { id: 'p2', where: 'annual-report — p. 2', origin: 'source', locator: 'p. 2' })
    const pick = { table: 'combine', items: 'rows' as const, series: [], tableView: 'same' as const, title: 'Key statistics', combine: [{ table: 'p1', items: 'rows' as const, label: 'Year', series: ['Revenue (USD m)'], as: ['Key statistics'] }, { table: 'p2', items: 'rows' as const, label: 'Year', series: ['Employees'], as: ['Key statistics'] }] }
    const b = buildCombined([p1, p2], pick, v({ make: ['table'] }), id, [])
    if (!('content' in b)) throw new Error(JSON.stringify(b))
    expect((b.content[0] as any).table.header).toEqual(['Year', 'Revenue (USD m)', 'Employees'])
    expect((b.content[0] as any).table.rows).toEqual([['2021', '210', '1,200'], ['2022', '245', '1,350']])
    expect(b.notes.join(' ')).toMatch(/"Revenue \(USD m\)" and "Employees" are different figures, so they are kept apart/)
  })
})

describe('the person waiting is told each step of a data request (P8)', () => {
  it('reading the figures, choosing them and building the chart each say so, in order', async () => {
    const { visual } = await import('./capabilities/visual.ts')
    const lines: string[] = []
    const doc = { aspectRatio: '16:9', theme: { colors: {} }, sources: [], slides: [{ id: 'a', locked: false, elements: [] }] }
    const ctx = { virtual: doc, instruction: 'a bar chart: Alpha 5, Beta 7, Gamma 9', dataTables: async () => [], dataTexts: async () => [], newId: id, progress: (t: string) => lines.push(t), state: { focus: { current: 'a' }, selection: { slideIds: [], elementIds: [] } }, resolveAnchor: () => ({ ok: true, ids: ['a'] }),
      write: async () => ({ table: 'message', items: 'rows', label: 'Item', series: ['Value'], tableView: 'same', title: 'Figures' }) } as never
    await visual.run(ctx, [], v({ make: ['chart'], from: 'message' }))
    expect(lines).toEqual(['Reading the figures in your sources', 'Choosing the figures', 'Building the chart and table from the figures'])
  })
})

// ─── PUBLISHED FIGURES for a chart (owner bug report 2026-12-19: "add charts" must never be ignored; Wikipedia free, the web search only after a yes) ─────────
describe('a chart of figures nobody gave: Wikipedia first, then ask before a paid web search', () => {
  const wikiText = 'Key facts (Wikipedia infobox):\nRevenue: ₹20,243 crore (2025)\nOperating income: ₹697 crore (2025)\nNet income: ₹527 crore (2025)'
  const deck = { aspectRatio: '16:9', slides: [{ id: 'a', layoutId: 'blank', locked: false, elements: [] }], sources: [] }
  const base = (over: Record<string, unknown> = {}) => ({ virtual: deck, instruction: 'add a chart of Zomato profit', dataTables: async () => [], dataTexts: async () => [], newId: id, state: { focus: { current: 'a' } }, resolveAnchor: () => ({ ok: true, ids: ['a'] }), attached: [], ...over })
  const wikiPage = { id: 'wiki1:0', title: 'Eternal Limited (Wikipedia)', where: 'Eternal Limited (Wikipedia)', locator: 'part 1', text: wikiText, origin: 'page', url: 'https://en.wikipedia.org/wiki/Eternal_Limited' }
  const reader = (calls: string[]) => async (req: { card: string; input: any }) => {
    calls.push(req.card)
    if (req.card === 'visual_extract') return req.input.passages.some((p: any) => p.id === 'wiki1:0') ? { tables: [{ passage: 'wiki1:0', title: 'Profit 2025', header: ['Measure', 'Value (₹ crore)'], rows: [['Operating income', '697'], ['Net income', '527']] }] } : { tables: [], missing: 'the profit figures' }
    return { table: req.input.tables[0].id, items: 'rows', label: 'Measure', series: ['Value (₹ crore)'], tableView: 'same', title: 'Zomato profit 2025' }
  }
  it('found on Wikipedia (free, every plan): the chart is made from those figures and the reply says where they came from', async () => {
    const { visual } = await import('./capabilities/visual.ts')
    const calls: string[] = [], asked: unknown[] = []
    const ctx = base({ write: reader(calls), figureLookup: { webPrice: null, find: async (q: unknown) => { asked.push(q); return { texts: [wikiPage], charged: 0 } } } }) as never
    const step = await visual.run(ctx, [], v({ make: ['chart'], about: 'Zomato profit' }))
    expect(asked).toEqual([{ about: 'Zomato profit', web: false }])
    expect((step.ops[0] as any).content.chart.series[0].values).toEqual([697, 527])
    expect(step.notes!.join(' ')).toMatch(/come from Wikipedia \(Eternal Limited \(Wikipedia\)\), free/)
  })
  it('the deck\'s own source lacked the figures, Wikipedia had them: the reply names only the page used and no stale "not included" (live check 2026-12-20)', async () => {
    const { visual } = await import('./capabilities/visual.ts')
    const own = { id: 'src1:0', title: 'Web research: Blue Tokai', where: 'Web research: Blue Tokai', locator: 'part 1', text: 'Blue Tokai revenue grew to ₹216 crore in FY2024.', origin: 'source' }
    const other = { ...wikiPage, id: 'wiki2:0', title: 'GameStop (Wikipedia)', where: 'GameStop (Wikipedia)', text: 'GameStop is a video game retailer. Revenue: US$3.8 billion (2025)' }
    const calls: string[] = []
    const ctx = base({ dataTexts: async () => [own], write: reader(calls), figureLookup: { webPrice: null, find: async () => ({ texts: [wikiPage, other], charged: 0 }) } }) as never
    const step = await visual.run(ctx, [], v({ make: ['chart'], about: 'Zomato profit' }))
    expect((step.ops[0] as any).content.chart.series[0].values).toEqual([697, 527])
    const said = step.notes!.join(' ')
    expect(said).toMatch(/come from Wikipedia \(Eternal Limited \(Wikipedia\)\), free/)
    expect(said).not.toMatch(/GameStop/)
    expect(said).not.toMatch(/Not included/)
  })
  it('not on Wikipedia, Gold/Premium: ASKED, at the price; the yes button carries the task with web (nothing is searched or charged yet)', async () => {
    const { visual } = await import('./capabilities/visual.ts')
    const asked: any[] = []
    const ctx = base({ write: reader([]), figureLookup: { webPrice: 60, find: async (q: any) => { asked.push(q); return { texts: [], charged: 0 } } } }) as never
    const step = await visual.run(ctx, [], v({ make: ['chart'], about: 'Zomato profit' }))
    expect(asked).toEqual([{ about: 'Zomato profit', web: false }])
    expect(step.ops).toEqual([])
    expect(step.ask!.text).toMatch(/not in your slides, your sources or on Wikipedia.*costs 60 credits and runs only if you say yes/)
    expect(step.ask!.options[0]).toMatchObject({ label: 'Search the web (60 credits)', confirm: { kind: 'proceed', tasks: [{ family: 'visual', values: { web: true, about: 'Zomato profit' } }] } })
    expect(step.ask!.options[1]!.label).toBe('No, leave it')
  })
  it('not on Wikipedia, Starter/Pro: told plainly, never a made-up chart', async () => {
    const { visual } = await import('./capabilities/visual.ts')
    const ctx = base({ write: reader([]), figureLookup: { webPrice: null, find: async () => ({ texts: [], charged: 0 }) } }) as never
    const step = await visual.run(ctx, [], v({ make: ['chart'], about: 'Zomato profit' }))
    expect(step.ops).toEqual([])
    expect(step.refused!.join(' ')).toMatch(/not in your slides, your sources or on Wikipedia, and I never make up figures\. Type the figures, or attach/)
  })
  it('the web search runs ONLY on the confirmation; a web flag from the model alone searches Wikipedia', async () => {
    const { visual } = await import('./capabilities/visual.ts')
    const asked: any[] = []
    const find = async (q: any) => { asked.push(q); return q.web ? { texts: [{ ...wikiPage, id: 'wiki1:0' }], charged: 60 } : { texts: [], charged: 0 } }
    await visual.run(base({ write: reader([]), figureLookup: { webPrice: 60, find } }) as never, [], v({ make: ['chart'], about: 'Zomato profit', web: true }))
    expect(asked.map((q) => q.web)).toEqual([false])
    asked.length = 0
    const step = await visual.run(base({ write: reader([]), figureLookup: { webPrice: 60, find }, confirm: { kind: 'proceed', tasks: [] } }) as never, [], v({ make: ['chart'], about: 'Zomato profit', web: true }))
    expect(asked.map((q) => q.web)).toEqual([true])
    expect((step.ops[0] as any).content.chart.series[0].values).toEqual([697, 527])
    expect(step.notes!.join(' ')).toMatch(/web search you asked for \(60 credits\)/)
  })
  it('the web search finds nothing: said with what it cost, no chart', async () => {
    const { visual } = await import('./capabilities/visual.ts')
    const ctx = base({ write: reader([]), confirm: { kind: 'proceed', tasks: [] }, figureLookup: { webPrice: 60, find: async () => ({ texts: [], charged: 60 }) } }) as never
    const step = await visual.run(ctx, [], v({ make: ['chart'], about: 'Zomato profit', web: true }))
    expect(step.refused!.join(' ')).toMatch(/web search found no published figures for Zomato profit \(the search used 60 credits\)/)
  })
  it('the person pointed at their OWN data (figures typed, a file attached): nothing is looked up', async () => {
    const { visual } = await import('./capabilities/visual.ts')
    const asked: unknown[] = []
    const figureLookup = { webPrice: 60, find: async (q: unknown) => { asked.push(q); return { texts: [], charged: 0 } } }
    await visual.run(base({ write: reader([]), figureLookup, attached: [{ ref: 'A1' }] }) as never, [], v({ make: ['chart'], about: 'profit' }))
    await visual.run(base({ write: reader([]), figureLookup }) as never, [], v({ make: ['chart'], about: 'profit', from: 'slides' }))
    expect(asked).toEqual([])
  })
})
describe('a year in the message is not the person\'s figures (suite 164 F5)', () => {
  it('"…net income for 2025" read as from the message still looks on Wikipedia; real figures typed do not', async () => {
    const { visual } = await import('./capabilities/visual.ts')
    const asked: unknown[] = []
    const figureLookup = { webPrice: null, find: async (q: unknown) => { asked.push(q); return { texts: [], charged: 0 } } }
    const ctx = (instruction: string) => ({ virtual: { aspectRatio: '16:9', slides: [{ id: 'a', layoutId: 'blank', locked: false, elements: [] }], sources: [] }, instruction, dataTables: async () => [], dataTexts: async () => [], newId: id, state: { focus: { current: 'a' } }, resolveAnchor: () => ({ ok: true, ids: ['a'] }), attached: [], figureLookup, write: async () => ({ tables: [], missing: 'the figures' }) }) as never
    await visual.run(ctx('Add a bar chart of Eternal Limited\'s revenue and net income for FY2025'), [], v({ make: ['chart'], about: 'Eternal revenue', from: 'message' }))
    expect(asked).toHaveLength(1)
    await visual.run(ctx('Add a bar chart: revenue 120, net income 45'), [], v({ make: ['chart'], about: 'revenue', from: 'message' }))
    expect(asked).toHaveLength(1)
  })
})
