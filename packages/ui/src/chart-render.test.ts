import { describe, expect, it } from 'vitest'
import { Chart } from './charts'

const theme = { colors: { primary: '#111111', accent: '#222222', secondary: '#333333', textSecondary: '#555555', background: '#ffffff', onPrimary: '#ffffff', textPrimary: '#000000' }, fonts: { heading: 'H', body: 'B' } } as never
type N = { type?: unknown; props: Record<string, unknown> & { children?: unknown } }
const walk = (n: unknown, out: N[] = []): N[] => { if (n && typeof n === 'object' && 'props' in (n as object)) { out.push(n as N); walk((n as N).props.children, out) } else if (Array.isArray(n)) n.forEach((x) => walk(x, out)); return out }
const base = { labels: ['A', 'B', 'C'], series: [{ name: 'Sales', values: [10, 20, 30] }], width: 800, height: 500, theme }
const tree = (o: object) => walk(Chart({ chartType: 'bar', ...base, ...o } as never))
const texts = (o: object) => tree(o).filter((n) => n.type === 'text').map((n) => String(n.props.children))
/** the figures drawn on the marks (size 20; the axis numbers are size 24) */
const figs = (o: object) => tree(o).filter((n) => n.type === 'text' && n.props['fontSize'] === 20).map((n) => String(n.props.children))
const fills = (o: object) => tree(o).filter((n) => n.type === 'rect' || n.type === 'path').map((n) => n.props['fill'])

describe('a chart draws the person\'s style choices', () => {
  it('nothing chosen = the deck\'s own colours, no legend for one series, no trend line; figures as in the PowerPoint file (8 items or fewer)', () => {
    expect(fills({})).toContain('#111111')
    expect(texts({})).not.toContain('Sales')
    expect(tree({}).some((n) => 'data-trend' in n.props)).toBe(false)
    expect(figs({})).toContain('10')
    const nine = { labels: 'ABCDEFGHI'.split(''), series: [{ name: 'Sales', values: [11, 2, 3, 4, 5, 6, 7, 8, 9] }] }
    expect(figs(nine)).not.toContain('11')
    expect(figs({ dataLabels: false })).not.toContain('10')
  })
  it('a combo chart: the line series is a line with a dot per figure over the bars, the bars keep the room of a category, the legend shows a line for it; sideways bars draw it as bars', () => {
    const combo = { legend: 'bottom', series: [{ name: 'Signups', values: [120, 150, 210] }, { name: 'Paying', values: [20, 45, 80], as: 'line' }] }
    const bars = (o: object) => tree(o).filter((n) => n.type === 'rect' && Number(n.props['height']) > 0 && Number(n.props['width']) > 30)
    expect(bars(combo)).toHaveLength(3)
    const line = tree(combo).find((n) => 'data-combo-line' in n.props)!
    expect(walk(line.props.children).filter((n) => n.type === 'circle')).toHaveLength(3)
    expect(tree(combo).some((n) => 'data-legend-line' in n.props)).toBe(true)
    expect(figs(combo)).toEqual(expect.arrayContaining(['120', '80']))
    expect(tree({ ...combo, horizontal: true }).some((n) => 'data-combo-line' in n.props)).toBe(false)
    // stacked: only the bar series stack; the axis still reaches the line's figures
    expect(tree({ ...combo, series: [...combo.series, { name: 'Costs', values: [10, 10, 10] }], stack: 'stacked' }).some((n) => 'data-combo-line' in n.props)).toBe(true)
  })
  it('stacked bars: one bar per item, segments on top of each other, a 0-100% axis for shares, no trend line', () => {
    const two = { legend: 'none', series: [{ name: 'Sales', values: [10, 20, 30] }, { name: 'Costs', values: [30, 20, 10] }] }
    const bars = (o: object) => tree(o).filter((n) => n.type === 'rect' && n.props['fill'] !== 'none' && Number(n.props['height']) > 0)
    const xs = (o: object) => new Set(bars(o).map((n) => n.props['x']))
    expect(xs({ ...two, stack: 'stacked' }).size).toBe(3) // the two series share each bar
    expect(xs(two).size).toBe(6)
    expect(texts({ ...two, stack: 'percent' })).toContain('100%')
    expect(tree({ ...two, stack: 'stacked', trendline: true }).some((n) => 'data-trend' in n.props)).toBe(false)
    expect(xs({ stack: 'stacked' }).size).toBe(3) // (one series: drawn as plain bars)
  })
  it('chosen colours replace the deck colours, one per series (bar) or per slice (pie)', () => {
    expect(fills({ colors: ['#ff0000'] })).toContain('#ff0000')
    expect(fills({ colors: ['#ff0000'] })).not.toContain('#111111')
    expect(fills({ chartType: 'pie', colors: ['#aa0000', '#00aa00', '#0000aa'] })).toEqual(expect.arrayContaining(['#aa0000', '#00aa00', '#0000aa']))
  })
  it('the legend goes where it is told, and can be switched off even for a pie', () => {
    expect(texts({ legend: 'right' })).toContain('Sales')
    expect(texts({ legend: 'bottom' })).toContain('Sales')
    expect(texts({ chartType: 'pie' }).some((t) => t.startsWith('A ('))).toBe(true)
    expect(texts({ chartType: 'pie', legend: 'none' }).some((t) => t.startsWith('A ('))).toBe(false)
  })
  it('a trend line is one dashed line per series, through the figures, only when asked', () => {
    const lines = tree({ trendline: true }).filter((n) => 'data-trend' in n.props)
    expect(lines).toHaveLength(1)
    expect(lines[0]!.props['strokeDasharray']).toBeTruthy()
    expect(tree({ chartType: 'line', series: [...base.series, { name: 'Cost', values: [5, 4, 3] }], trendline: true }).filter((n) => 'data-trend' in n.props)).toHaveLength(2)
  })
  it('data labels put the figure (and its unit) on each bar', () => {
    expect(texts({ dataLabels: true, unit: '%' })).toEqual(expect.arrayContaining(['10%', '20%', '30%']))
  })
  it('on a backdrop the same colour as a series, that series takes another deck colour and the words turn readable', () => {
    const on = fills({ backdrop: ['#111111'] })
    expect(on).not.toContain('#111111')
    expect(on).toContain('#555555') // (#222222 and #333333 are nearly as dark as the backdrop too: skipped)
    const words = tree({ backdrop: ['#111111'] }).filter((n) => n.type === 'text').map((n) => n.props['fill'])
    expect(words.every((f) => f === '#FFFFFF')).toBe(true)
  })
})

describe('area and scatter charts on screen', () => {
  it('an area chart fills under each line; a scatter places points at their real x values, with a numeric x axis and a fitted trend line', () => {
    expect(tree({ chartType: 'area' }).some((n) => n.type === 'polygon' && 'data-area' in n.props)).toBe(true)
    const sc = tree({ chartType: 'scatter', labels: ['1', '2', '10'], trendline: true })
    const cx = sc.filter((n) => n.type === 'circle').map((n) => Number(n.props['cx']))
    expect(cx).toHaveLength(3)
    expect((cx[2]! - cx[1]!) / (cx[1]! - cx[0]!)).toBeCloseTo(8, 0) // 1 → 2 → 10: the gaps follow the numbers, not the order
    expect(sc.some((n) => n.type === 'line' && 'data-trend' in n.props)).toBe(true)
    // labels that are not numbers: drawn as a line chart (the file does the same)
    expect(tree({ chartType: 'scatter' }).some((n) => n.type === 'circle')).toBe(false)
  })
  it('negative figures: bars hang down from a zero line, the axis reaches below 0, and the figure sits under its bar', () => {
    const neg = { series: [{ name: 'Profit', values: [10, -20, 30] }] }
    const bars = tree(neg).filter((n) => n.type === 'rect' && Number(n.props['height']) > 0)
    expect(bars).toHaveLength(3)
    expect(tree(neg).some((n) => 'data-zero' in n.props)).toBe(true)
    expect(texts(neg).some((t) => t.startsWith('-'))).toBe(true) // an axis tick below zero
    const zeroY = Number(tree(neg).find((n) => 'data-zero' in n.props)!.props['y1'])
    const down = bars[1]!.props
    expect(Number(down['y'])).toBeCloseTo(zeroY, 5) // the negative bar starts at the zero line…
    expect(Number(down['y']) + Number(down['height'])).toBeGreaterThan(zeroY) // …and goes down
    expect(Number(bars[0]!.props['y']) + Number(bars[0]!.props['height'])).toBeCloseTo(zeroY, 5) // a positive bar ends on it
    expect(tree({}).some((n) => 'data-zero' in n.props)).toBe(false) // all positive: no extra line
  })
  it('sideways bars: items down the left (first at the top), bars across from the zero line, no trend line; only for bar charts', () => {
    const side = tree({ horizontal: true, trendline: true })
    const bars = side.filter((n) => n.type === 'rect' && Number(n.props['width']) > 0)
    expect(bars).toHaveLength(3)
    const lefts = new Set(bars.map((b) => Number(b.props['x']).toFixed(3)))
    expect(lefts.size).toBe(1) // every bar starts at the same zero line
    const widths = bars.map((b) => Number(b.props['width']))
    expect(widths[0]!).toBeLessThan(widths[2]!) // 10 < 30
    expect(Number(bars[0]!.props['y'])).toBeLessThan(Number(bars[2]!.props['y'])) // A on top
    const label = side.find((n) => n.type === 'text' && n.props.children === 'A')!
    expect(label.props['textAnchor']).toBe('end')
    expect(side.some((n) => 'data-trend' in n.props)).toBe(false)
    expect(tree({ chartType: 'line', horizontal: true }).some((n) => n.type === 'polyline')).toBe(true) // a line chart ignores it
    const stackedSide = tree({ horizontal: true, stack: 'stacked', legend: 'none', series: [{ name: 'A', values: [1, 2, 3] }, { name: 'B', values: [3, 2, 1] }] }).filter((n) => n.type === 'rect' && Number(n.props['width']) > 0)
    expect(new Set(stackedSide.map((b) => b.props['y'])).size).toBe(3) // the two series share each bar
  })
})

describe('highlighted bars (chart-style.ts canHighlight)', () => {
  it('a one-series bar chart draws its highlighted items in the second colour, the others in the first; sideways too', () => {
    expect(fills({ colors: ['#1D4ED8', '#7C3AED'], highlight: ['C'] }).slice(0, 3)).toEqual(['#1D4ED8', '#1D4ED8', '#7C3AED'])
    expect(fills({ colors: ['#1D4ED8', '#7C3AED'], highlight: ['b'], horizontal: true }).slice(0, 3)).toEqual(['#1D4ED8', '#7C3AED', '#1D4ED8'])
  })
  it('nothing changes where a highlight cannot show (two series: each series keeps its colour)', () => {
    const two = fills({ colors: ['#1D4ED8', '#7C3AED'], highlight: ['C'], series: [{ name: 'A', values: [1, 2, 3] }, { name: 'B', values: [3, 2, 1] }] })
    expect(two.slice(0, 3)).toEqual(['#1D4ED8', '#1D4ED8', '#1D4ED8'])
  })
})

describe('3D charts (chart-style.ts canThreeD)', () => {
  it('upright columns are drawn with a lit top and a shaded side, behind a front face', () => {
    const t = tree({ threeD: true })
    expect(t.filter((n) => n.type === 'g' && n.props['data-3d'] !== undefined)).toHaveLength(3)
    expect(t.filter((n) => n.type === 'polygon')).toHaveLength(6) // a top and a side for each column
  })
  it('a pie in 3D is tilted (squeezed) with a wall under it; flat charts are unchanged', () => {
    const wall = (o: object) => tree({ chartType: 'pie', ...o }).filter((n) => n.type === 'path' && n.props['data-wall'] !== undefined).length
    expect(wall({ threeD: true })).toBeGreaterThan(10)
    expect(wall({})).toBe(0)
    expect(tree({}).filter((n) => n.type === 'polygon')).toHaveLength(0)
  })
  it('3D is ignored where it does not apply (sideways or stacked bars, a doughnut)', () => {
    expect(tree({ threeD: true, horizontal: true }).filter((n) => n.type === 'polygon')).toHaveLength(0)
    expect(tree({ chartType: 'doughnut', threeD: true }).filter((n) => n.props['data-wall'] !== undefined)).toHaveLength(0)
  })
})

describe('a chart with unusual data still draws (Pass 4 of docs/EDITOR_RELIABILITY.md)', () => {
  const paths = (o: object) => tree(o).filter((n) => n.type === 'path').map((n) => String(n.props['d']))
  it('a pie with one slice is a whole circle (an arc ending where it starts used to draw nothing); a doughnut keeps its hole', () => {
    const one = paths({ chartType: 'pie', labels: ['Only'], series: [{ name: 'S', values: [42] }] })
    expect(one).toHaveLength(1)
    expect(one[0]).toMatch(/^M [\d.]+ [\d.]+ A .* A .* Z$/)
    expect(one[0]!.match(/ A /g)).toHaveLength(2)
    const ring = paths({ chartType: 'doughnut', labels: ['Only', 'Zero'], series: [{ name: 'S', values: [42, 0] }] })
    expect(ring.filter((d) => d).some((d) => (d.match(/ A /g) ?? []).length === 4)).toBe(true) // the outside and the hole
    expect(tree({ chartType: 'doughnut', labels: ['Only'], series: [{ name: 'S', values: [42] }] }).find((n) => n.type === 'path')!.props['fillRule']).toBe('evenodd')
  })
  it('nothing to draw: a plain frame that says so, never an empty or broken drawing', () => {
    const empty = (o: object) => tree(o).some((n) => 'data-empty-chart' in n.props)
    expect(empty({ chartType: 'pie', series: [{ name: 'S', values: [0, 0, 0] }] })).toBe(true)
    expect(texts({ chartType: 'pie', series: [{ name: 'S', values: [0, -2, 0] }] })).toEqual(['No figures above zero to show'])
    expect(empty({ series: [] })).toBe(true)
    expect(empty({ labels: [] })).toBe(true)
    expect(empty({ series: [{ name: 'S', values: [] }] })).toBe(true)
    expect(texts({ series: [] })).toEqual(['No data to show'])
    expect(empty({})).toBe(false)
  })
  it('a figure that is not a number counts as 0 instead of breaking the drawing', () => {
    const d = tree({ series: [{ name: 'S', values: [10, Number.NaN, Number.POSITIVE_INFINITY] }] })
    expect(d.filter((n) => n.type === 'rect').every((n) => ['x', 'y', 'width', 'height'].every((k) => n.props[k] === undefined || Number.isFinite(Number(n.props[k]))))).toBe(true)
    expect(paths({ chartType: 'pie', series: [{ name: 'S', values: [5, Number.NaN, 5] }] }).every((p) => !p.includes('NaN'))).toBe(true)
  })
  it('axis titles (pass F): the figures\' title turned up the side and the items\' title under the bottom axis; sideways bars swap them; a pie has none; the chart keeps inside its box', () => {
    const at = (o: object, where: string) => tree(o).find((n) => n.type === 'text' && n.props['data-axis-title'] === where)
    const up = { axisTitles: { category: 'Region', value: 'Sales (USD)' } }
    expect(String(at(up, 'left')?.props.children)).toBe('Sales (USD)')
    expect(String(at(up, 'left')?.props['transform'])).toMatch(/rotate\(-90\)/)
    expect(String(at(up, 'bottom')?.props.children)).toBe('Region')
    // the item names move up to make room: they stay above the title, and everything stays inside the chart's height
    const names = tree(up).filter((n) => n.type === 'text' && ['A', 'B', 'C'].includes(String(n.props.children)))
    expect(Math.max(...names.map((n) => Number(n.props['y'])))).toBeLessThan(Number(at(up, 'bottom')!.props['y']) - 24)
    expect(Number(at(up, 'bottom')!.props['y'])).toBeLessThanOrEqual(500)
    const side = { ...up, horizontal: true }
    expect(String(at(side, 'left')?.props.children)).toBe('Region')
    expect(String(at(side, 'bottom')?.props.children)).toBe('Sales (USD)')
    expect(Number(at(side, 'bottom')!.props['y'])).toBeLessThanOrEqual(500)
    expect(at({ ...up, chartType: 'pie' }, 'left')).toBeUndefined()
    expect(at({}, 'left')).toBeUndefined(); expect(at({ axisTitles: { value: '  ' } }, 'left')).toBeUndefined()
  })
})
