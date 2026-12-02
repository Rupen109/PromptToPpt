import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { tablesFromJson, titleOf } from './chart-data.ts'
import { renderAvailable, renderConfig, renderPage, renderTransport, RenderBusyError } from './render.ts'

const FIX = (f: string) => readFileSync(new URL(`./render-fixtures/${f}`, import.meta.url), 'utf8')
const LIB = (p: string) => readFileSync(new URL(`../../node_modules/${p}`, import.meta.url))
const REVENUE = { rows: [{ period: 'Q1 FY25', revenue: 4206 }, { period: 'Q2 FY25', revenue: 5405 }, { period: 'Q3 FY25', revenue: 5533 }, { period: 'Q4 FY25', revenue: 5833 }] }

/** the pages the browser asks for, served from the fixtures (the transport is the ONLY thing replaced: the page, its scripts and the real chart libraries run in a real Chromium) */
const served: string[] = []
const original = renderTransport.fetch
let hangSignal: AbortSignal | null = null
beforeAll(() => {
  renderTransport.fetch = async (url, init) => {
    const u = new URL(url)
    served.push(u.pathname)
    if (u.hostname !== 'charts.example.com') return original(url, init)
    const html = (name: string) => new Response(FIX(name), { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } })
    const routes: Record<string, () => Response | Promise<Response>> = {
      '/chartjs': () => html('chartjs.html'), '/echarts': () => html('echarts.html'), '/xhr': () => html('xhr.html'), '/svg': () => html('svg.html'), '/lazy': () => html('lazy.html'),
      '/canvas-only': () => html('canvas-only.html'), '/hostile': () => html('hostile.html'), '/flood': () => html('flood.html'), '/hang': () => html('hang.html'),
      '/static/chart.umd.js': () => new Response(LIB('chart.js/dist/chart.umd.js'), { headers: { 'content-type': 'text/javascript' } }),
      '/static/echarts.min.js': () => new Response(LIB('echarts/dist/echarts.min.js'), { headers: { 'content-type': 'text/javascript' } }),
      '/api/revenue-history': () => new Response(JSON.stringify(REVENUE), { headers: { 'content-type': 'application/json' } }),
      '/api/never.js': () => new Promise<Response>((_, rej) => { hangSignal = init.signal; init.signal.addEventListener('abort', () => rej(new Error('aborted'))) }),
    }
    const r = routes[u.pathname]
    return r ? r() : new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } })
  }
})
afterAll(() => { renderTransport.fetch = original })

const available = await renderAvailable()
const real = describe.skipIf(!available)

describe('chart data found in JSON the page fetched (pure)', () => {
  it('a readable title from the address', () => {
    expect(titleOf('', '/react/revenue-history?stock_id=57002&period=quarterly')).toBe('Revenue history (quarterly)')
    expect(titleOf('', '/react/revenue-history?stock_id=57002&period=annual')).toBe('Revenue history (annual)')
    expect(titleOf('data.sales', '/api/v2/report')).toBe('Sales')
  })
  it('rows of objects, pairs, and {labels, datasets}; only real values; a too-small or figure-less structure is not a table', () => {
    const t = tablesFromJson(REVENUE, '/api/revenue-history?period=quarterly')
    expect(t).toHaveLength(1)
    expect(t[0]).toMatchObject({ header: ['period', 'revenue'], rows: [['Q1 FY25', '4206'], ['Q2 FY25', '5405'], ['Q3 FY25', '5533'], ['Q4 FY25', '5833']] })
    expect(t[0]!.title).toBe('Revenue history (quarterly)')
    expect(t[0]!.locator).toMatch(/^chart data: \/api\/revenue-history\?period=quarterly rows/)
    expect(tablesFromJson({ labels: ['a', 'b', 'c'], datasets: [{ label: 'S1', data: [1, 2, 3] }, { label: 'S2', data: [4, null, 6] }] }, '/d')[0]).toMatchObject({ header: ['label', 'S1', 'S2'], rows: [['a', '1', '4'], ['b', '2', ''], ['c', '3', '6']] })
    expect(tablesFromJson({ series: [['2023', 10], ['2024', 12], ['2025', 15]] }, '/p')[0]!.rows).toEqual([['2023', '10'], ['2024', '12'], ['2025', '15']])
    expect(tablesFromJson({ rows: [{ id: 1, name: 'x' }, { id: 2, name: 'y' }, { id: 3, name: 'z' }] }, '/n')).toEqual([]) // (no figures)
    expect(tablesFromJson({ rows: [{ period: 'a', v: 1 }, { period: 'b', v: 2 }] }, '/s')).toEqual([]) // (fewer than 3 rows)
    expect(tablesFromJson('text', '/t')).toEqual([])
    // a list of settings with a constant number is not a chart (seen on a real page: chat personalities with revision 1)
    expect(tablesFromJson([{ name: 'Standard Bot', revision: null }, { name: 'Downside Bot', revision: 1 }, { name: 'Buffett Bot', revision: 1 }, { name: 'Other Bot', revision: 1 }], '/p')).toEqual([])
  })
})

real('pages that draw with script, read in a real headless Chromium', () => {
  const url = (p: string) => `https://charts.example.com${p}`

  it('Chart.js (canvas): the exact data the library holds, both series, with the chart\'s own title', async () => {
    const r = await renderPage(url('/chartjs'))
    const t = r.extracted.tables!.find((x) => /Chart\.js/.test(x.locator))!
    expect(t).toBeTruthy()
    expect(t.title).toBe('Revenue and profit (INR crore)')
    expect(t.header).toEqual(['label', 'Revenue', 'Profit'])
    expect(t.rows).toEqual([['2023', '120.5', '18'], ['2024', '150', '24.5'], ['2025', '171.25', '36.4']])
    expect(r.limitations).toEqual([])
  })
  it('ECharts: its option data (categories and two series)', async () => {
    const r = await renderPage(url('/echarts'))
    const t = r.extracted.tables!.find((x) => /ECharts/.test(x.locator))!
    expect(t.header).toEqual(['label', 'North', 'South'])
    expect(t.rows).toEqual([['Q1', '120', '95'], ['Q2', '135', '100'], ['Q3', '150', '110'], ['Q4', '170', '118']])
  })
  it('SVG shapes that name their values are read as labelled; nothing else is taken from the graphic', async () => {
    const r = await renderPage(url('/svg'))
    const t = r.extracted.tables!.find((x) => /SVG/.test(x.locator))!
    expect(t.rows).toEqual([['Sales', '120'], ['Tech', '80'], ['Support', '45'], ['Finance', '28']])
  })
  it('a page that loads its figures with script: the table the script built AND the data it fetched are both read (not twice), and the hand-drawn canvas is reported as unreadable, never estimated', async () => {
    const r = await renderPage(url('/xhr'))
    const dom = r.extracted.tables!.find((x) => /Quarterly revenue/.test(x.title))!
    expect(dom.rows).toEqual([['Q1 FY25', '4206'], ['Q2 FY25', '5405'], ['Q3 FY25', '5533'], ['Q4 FY25', '5833']])
    expect(r.extracted.tables!.filter((x) => x.rows.length === 4 && x.rows[0]![1] === '4206')).toHaveLength(1) // (the same figures from two places are one table)
    expect(r.limitations.join(' ')).toMatch(/1 chart is drawn on a canvas that does not expose its data, so the values could not be read \(nothing was estimated from the picture\)/)
    expect(r.stats.canvasesUnread).toBe(1)
  })
  it('lazy-loaded content that appears only on scrolling is read', async () => {
    const r = await renderPage(url('/lazy'))
    const t = r.extracted.tables!.find((x) => /Plans/.test(x.title))!
    expect(t.rows).toEqual([['Pro', '300'], ['Gold', '700'], ['Premium', '1300']])
    expect(r.stats.scrolled).toBeGreaterThan(0)
  })
  it('a canvas that exposes no data gives NO figures and says so', async () => {
    const r = await renderPage(url('/canvas-only'))
    expect(r.extracted.tables ?? []).toEqual([])
    expect(r.limitations.join(' ')).toMatch(/drawn on a canvas that does not expose its data/)
    // the chart is photographed (a real PNG of the canvas) so its printed values can be read by the picture reader
    expect(r.shots).toHaveLength(1)
    expect(r.shots[0]!.png.subarray(1, 4).toString()).toBe('PNG'); expect(r.shots[0]!.png.length).toBeGreaterThan(300)
    expect(r.extracted.parts.map((p) => p.text).join(' ')).toContain('drawn pixel by pixel')
  })
  it('a hostile page cannot reach private or metadata addresses or open sockets: every such request is refused (counted), nothing from inside is returned', async () => {
    const before = served.length
    const r = await renderPage(url('/hostile'))
    expect(r.stats.blocked).toBeGreaterThanOrEqual(4)
    expect(served.slice(before).some((p) => /meta-data|admin/.test(p))).toBe(false) // (the transport was never even asked)
    expect(r.extracted.parts.map((p) => p.text).join(' ')).toContain('reached: 0')
    expect(r.limitations.join(' ')).toMatch(/requests? the page made (was|were) not allowed/)
  })
  it('the request limit holds: a page asking for 250 resources gets at most 80, and the answer says what was skipped', async () => {
    const r = await renderPage(url('/flood'))
    expect(r.stats.requests).toBeLessThanOrEqual(renderConfig.maxRequests)
    expect(r.stats.blocked).toBeGreaterThan(100)
    expect(r.limitations.join(' ')).toMatch(/not allowed \(private addresses, size or count limits\)/)
  })
  it('the time limit holds: a page that never finishes loading ends within the limit, with what was readable and a plain statement', async () => {
    const was = renderConfig.timeoutMs
    renderConfig.timeoutMs = 7000
    try {
      const t0 = Date.now()
      const r = await renderPage(url('/hang'))
      expect(Date.now() - t0).toBeLessThan(15_000)
      expect(r.extracted.parts.map((p) => p.text).join(' ')).toContain('keeps loading a script')
      expect(r.limitations.join(' ')).toMatch(/still loading|time limit/)
      expect(hangSignal).toBeTruthy()
    } finally { renderConfig.timeoutMs = was }
  })
  it('one page at a time: with the queue full, another is answered "busy" at once (nothing piles up)', async () => {
    const was = renderConfig.queue
    renderConfig.queue = 0
    try {
      const first = renderPage(url('/lazy'))
      await new Promise((r) => setTimeout(r, 50))
      await expect(renderPage(url('/chartjs'))).rejects.toBeInstanceOf(RenderBusyError)
      await first
    } finally { renderConfig.queue = was }
  })
  it('an address the browser should never be pointed at is refused before a browser is used', async () => {
    await expect(renderPage('http://169.254.169.254/latest/meta-data/')).rejects.toThrow(/not allowed/)
    await expect(renderPage('http://localhost:4000/')).rejects.toThrow(/standard web ports|not allowed/)
    await expect(renderPage('http://localhost/')).rejects.toThrow(/not allowed/)
    await expect(renderPage('file:///etc/passwd')).rejects.toThrow(/Only http/)
  })
}, 300_000)
