import { describe, expect, it } from 'vitest'
import { profileColumns } from '@prompttoppt/validation'
import { VALUES } from './understand.ts'
import { chartable, doneKeys, inventory, isNativeChart, partition, PART, runAll, tableSlides, continuationView } from './capabilities/extract-all.ts'
import type { DataTable } from './capabilities/types.ts'

const tbl = (n: number, o: Partial<DataTable> & { rows?: string[][]; header?: string[] } = {}): DataTable => {
  const header = o.header ?? ['Item', 'Amount (₹ crore)']
  const rows = o.rows ?? [['A', '10'], ['B', '20'], ['C', '30']]
  return { id: `t${n}`, title: `Table ${n}`, where: `Report.xlsx — Sheet${n}`, header, rows, columns: profileColumns(header, rows), origin: 'source', sourceId: 'src1', locator: `Sheet${n}`, ...o } as DataTable
}
const v = (o: Record<string, unknown> = {}) => VALUES.visual.parse({ make: ['chart', 'table'], all: true, ...o })
let seq = 0
const newId = () => `n${++seq}`
const ctxOf = (tables: DataTable[], datasets: unknown[] = [], over: Record<string, unknown> = {}) => ({
  virtual: { aspectRatio: '16:9', theme: { colors: { primary: '#112233', secondary: '#445566', accent: '#778899', textPrimary: '#000000' } }, sources: [{ id: 'src1', type: 'xlsx', title: 'Report.xlsx' }, { id: 'src2', type: 'pdf', title: 'Other.pdf' }], datasets, slides: [{ id: 's1', layoutId: 'blank', locked: false, elements: [] }] },
  state: { focus: { current: 's1' } }, instruction: 'add all charts and tables from the report', dataTables: async () => tables, dataTexts: async () => [], newId, ...over,
}) as never

describe('add every chart and table of a source (in parts)', () => {
  it('what is a chart and what is a table: native chart figures are charts; with only "charts" asked a table of figures is drawn and a table of words is left out (counted)', () => {
    const native = tbl(1, { locator: 'slide 4 (chart)' }), figures = tbl(2), words = tbl(3, { header: ['Plan', 'Feature'], rows: [['Pro', 'Export'], ['Gold', 'Brand kit']] })
    expect(isNativeChart(native)).toBe(true); expect(chartable(figures)).toBe(true); expect(chartable(words)).toBe(false)
    expect(inventory([native, figures, words], ['chart', 'table']).items.map((i) => i.kind)).toEqual(['chart', 'both', 'table']) // (a table of figures: a chart with its exact table)
    const charts = inventory([native, figures, words], ['chart'])
    expect(charts.items.map((i) => [i.table.id, i.kind])).toEqual([['t1', 'chart'], ['t2', 'chart']])
    expect(charts.left.map((t) => t.id)).toEqual(['t3'])
    expect(inventory([native, figures, words], ['table']).items.map((i) => i.table.id)).toEqual(['t2', 't3']) // (a native chart is a chart, not asked for)
  })
  it('parts: up to 5 items and 5 slides, in the source\'s order, a big table taking several slides', () => {
    const items = Array.from({ length: 14 }, (_, k) => ({ id: k, slides: 1 }))
    expect(partition(items).map((p) => p.length)).toEqual([5, 5, 4])
    const big = [{ id: 'a', slides: 3 }, { id: 'b', slides: 3 }, { id: 'c', slides: 1 }, { id: 'd', slides: 1 }]
    expect(partition(big).map((p) => p.map((x) => x.id).join(''))).toEqual(['a', 'bcd'])
    expect(partition([])).toEqual([])
  })
  it('a table is added whole and exact: every row in order, the header repeated on each slide, nothing rounded', () => {
    const rows = Array.from({ length: 40 }, (_, k) => [`Row ${k + 1}`, `${k + 1},234.50`])
    const { contents, dataset } = tableSlides(tbl(1, { rows }), newId, ['src1'])
    expect(contents).toHaveLength(Math.ceil(40 / PART.rowsPerSlide))
    expect(contents.map((c) => (c as { title: string }).title)).toEqual(['Table 1 (1 of 3)', 'Table 1 (2 of 3)', 'Table 1 (3 of 3)'])
    const shown = contents.flatMap((c) => (c as unknown as { table: { header: string[]; rows: string[][] } }).table.rows)
    expect(shown).toEqual(rows) // every row, in order, as written
    for (const c of contents) expect((c as unknown as { table: { header: string[] } }).table.header).toEqual(['Item', 'Amount (₹ crore)'])
    expect(dataset.sources).toEqual([{ sourceId: 'src1', locator: 'Sheet1' }])
    expect(dataset.rows[0]).toEqual(['Row 1', 1234.5])
  })
  it('PART 1 adds the first part and the answer carries real counts and the button; the deck is the progress', async () => {
    const tables = Array.from({ length: 10 }, (_, k) => tbl(k + 1))
    const step = await runAll(ctxOf(tables), v({ make: ['table'] }))
    expect(step.ops).toHaveLength(5)
    expect(step.slideOps!.datasets).toHaveLength(5)
    expect(step.continuation).toMatchObject({ part: 1, parts: 2, total: 10, done: 5, remaining: 5, tables: 5, charts: 0, sourceId: 'src1' })
    expect(step.continuation!.label).toBe('Part 2 – Add more tables')
    expect(step.notes!.join(' ')).toMatch(/Part 1 of 2: added 5 tables from Report.xlsx.*5 of 10 are in the deck, 5 left/)
    const view = continuationView(step.continuation!)
    expect(view.confirm).toMatchObject({ kind: 'proceed', tasks: [{ family: 'visual', values: { all: true, from: 'sources', sourceId: 'src1' } }] })
  })
  it('PART 2 adds only what is left (never the same table twice), in order after the last slide of part 1; the last part has no button', async () => {
    const tables = Array.from({ length: 10 }, (_, k) => tbl(k + 1))
    const first = await runAll(ctxOf(tables), v({ make: ['table'] }))
    const deckDatasets = first.slideOps!.datasets!
    const second = await runAll(ctxOf(tables, deckDatasets), v({ make: ['table'], sourceId: 'src1' }))
    expect(second.ops).toHaveLength(5)
    expect(second.slideOps!.datasets!.map((d) => d.sources[0]!.locator)).toEqual(['Sheet6', 'Sheet7', 'Sheet8', 'Sheet9', 'Sheet10'])
    expect(second.continuation).toMatchObject({ remaining: 0, done: 10, total: 10, label: '', reply: '' }) // the totals stay on screen, without a button
    expect(continuationView(second.continuation!).finished).toBe(true)
    expect(second.notes!.join(' ')).toMatch(/10 of 10 are in the deck: that is all of them/)
    const third = await runAll(ctxOf(tables, [...deckDatasets, ...second.slideOps!.datasets!]), v({ make: ['table'] }))
    expect(third.ops).toEqual([]) // a click after the end (or a double click) adds nothing
    expect(third.already!.join(' ')).toMatch(/already in this deck/)
  })
  it('numeric tables with "charts and tables": a chart with its EXACT table on one slide when they fit, else the chart then every row of the table; a part never goes over the slide limit', async () => {
    const small = tbl(1), big = tbl(2, { rows: Array.from({ length: 30 }, (_, k) => [`Row ${k + 1}`, `${k + 1}.5`]) })
    const one = await runAll(ctxOf([small]), v())
    expect(one.ops).toHaveLength(1)
    const c = (one.ops[0] as { content: { chart: unknown; table: { rows: string[][] } } }).content
    expect(c.chart).toBeTruthy(); expect(c.table.rows).toEqual([['A', '10'], ['B', '20'], ['C', '30']])
    const two = await runAll(ctxOf([big]), v())
    expect(two.ops.length).toBe(1 + 2) // the chart, then the 30 rows on two table slides
    expect(two.continuation).toMatchObject({ charts: 1, tables: 1, remaining: 0 })
    // five slides at most: the second item (3 slides) does not fit after the first (3): it waits whole for the next part
    const part = await runAll(ctxOf([big, tbl(3, { rows: big.rows })]), v())
    expect(part.ops).toHaveLength(3)
    expect(part.continuation).toMatchObject({ done: 1, remaining: 1, total: 2 })
  })
  it('the plan\'s slide limit: a part stops before it (what does not fit waits, with its dataset), and a deck that is full says so and adds nothing', async () => {
    const tables = Array.from({ length: 8 }, (_, k) => tbl(k + 1))
    const withSlides = (n: number, max: number) => { const c = ctxOf(tables) as any; c.virtual.slides = Array.from({ length: n }, (_, i) => ({ id: `s${i}`, layoutId: 'blank', locked: false, elements: [] })); c.maxSlides = max; return c }
    const near = await runAll(withSlides(13, 15), v({ make: ['table'] }))
    expect(near.ops).toHaveLength(2); expect(near.slideOps!.datasets).toHaveLength(2) // (room for two: two items, two datasets)
    expect(near.continuation).toMatchObject({ done: 2, remaining: 6 })
    expect(near.notes!.join(' ')).toMatch(/plan allows up to 15 slides/)
    const full = await runAll(withSlides(15, 15), v({ make: ['table'] }))
    expect(full.ops).toEqual([]); expect(full.refused!.join(' ')).toMatch(/plan allows up to 15 slides per presentation and this deck has 15.*8 of 8 items are still left/)
  })
  it('a repeated click on the same part (the deck not yet changed) builds the same part, so applying it twice cannot add a different item', async () => {
    const tables = Array.from({ length: 8 }, (_, k) => tbl(k + 1))
    const a = await runAll(ctxOf(tables), v({ make: ['table'] })), b = await runAll(ctxOf(tables), v({ make: ['table'] }))
    expect(a.slideOps!.datasets!.map((d) => d.sources[0]!.locator)).toEqual(b.slideOps!.datasets!.map((d) => d.sources[0]!.locator))
  })
  it('charts from figures are made by the same builder as a single chart, with the source\'s figures and place', async () => {
    const step = await runAll(ctxOf([tbl(1), tbl(2)]), v({ make: ['chart'] }))
    expect(step.ops).toHaveLength(2)
    const c = (step.ops[0] as { content: { chart: { labels: string[]; series: { values: number[] }[] } } }).content
    expect(c.chart.labels).toEqual(['A', 'B', 'C']); expect(c.chart.series[0]!.values).toEqual([10, 20, 30])
    expect(step.slideOps!.datasets![0]!.sources).toEqual([{ sourceId: 'src1', locator: 'Sheet1' }])
  })
  it('two sources with tables and none attached: it asks which, and the answer is a structured task (no guessing, no mixing)', async () => {
    const tables = [tbl(1), tbl(2, { sourceId: 'src2', where: 'Other.pdf — table 1', locator: 'table 1' })]
    const step = await runAll(ctxOf(tables), v({ make: ['table'] }))
    expect(step.ops).toEqual([])
    expect(step.ask!.options.map((o) => o.label)).toEqual(['Report.xlsx', 'Other.pdf'])
    expect(step.ask!.options[1]!.confirm).toMatchObject({ kind: 'proceed', tasks: [{ values: { all: true, sourceId: 'src2' } }] })
    const attached = await runAll(ctxOf([tbl(1), { ...tbl(2, { sourceId: 'src2', locator: 'table 1', where: 'Other.pdf — table 1' }), attached: true } as DataTable]), v({ make: ['table'] }))
    expect(attached.ops).toHaveLength(1) // the one attached to this message is what is meant
  })
  it('no tables, or none of the kind asked for: said plainly, nothing is invented', async () => {
    expect((await runAll(ctxOf([]), v())).refused!.join(' ')).toMatch(/found no tables or chart figures/)
    const words = tbl(1, { header: ['Plan', 'Feature'], rows: [['Pro', 'Export'], ['Gold', 'Brand kit']] })
    expect((await runAll(ctxOf([words]), v({ make: ['chart'] }))).refused!.join(' ')).toMatch(/none of them is a table of figures I can draw as a chart/)
  })
  it('doneKeys reads the deck\'s datasets: a table is done when a dataset cites its source and place', () => {
    expect([...doneKeys({ datasets: [{ id: 'd', sources: [{ sourceId: 'src1', locator: 'Sheet1' }] }] } as never)]).toEqual(['src1|Sheet1'])
    expect([...doneKeys({} as never)]).toEqual([])
  })
})
