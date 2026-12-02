import { existsSync } from 'node:fs'
import type { Browser, BrowserContext, Page, Route } from 'playwright-core'
import { env } from '../env.ts'
import { tableFromFinding, tablesFromJson, type ChartFinding } from './chart-data.ts'
import { BlockedUrlError, assertPublicUrl, safeFetch } from './ssrf.ts'
import { SourceError } from './errors.ts'
import { fromHtml, type Extracted } from './extract.ts'
import { capTables, type RawTable } from './tables.ts'

/**
 * READING A PAGE THAT DRAWS ITS CONTENT WITH SCRIPT, in a real (headless) browser, as the fallback when the plain fetch of a page finds no figures. What it can get is the DOM after the
 * page ran (tables the script built), the data the page FETCHED to draw its charts (JSON responses), and the data objects of the chart libraries on the page (Chart.js, ECharts, Highcharts,
 * Plotly, SVG shapes that name their values). What it cannot get it SAYS: a chart drawn on a canvas that exposes no data gives no values, and the answer lists it as a limitation instead
 * of reading numbers off pixels.
 *
 * SAFETY. The browser never touches the network itself: every request the page makes is answered by OUR safe fetcher (private and metadata addresses are refused at the connected address,
 * redirects are re-checked), so the page can reach nothing the server could not be pointed at by a person. On top of that the browser is started with a dead proxy (anything not intercepted
 * fails), service workers, downloads, popups, permissions and WebSockets are off, a page has a time limit, a request count, a byte budget and a size limit per resource, images, media and
 * fonts are never loaded, one render runs at a time (a short queue behind it, then "busy"), and every render has its own throw-away browser context.
 */
export const renderConfig = { timeoutMs: env.RENDER_TIMEOUT_MS, queue: env.RENDER_QUEUE, maxRequests: 80, maxBytes: 12 * 1024 * 1024, maxResourceBytes: 3 * 1024 * 1024, scrolls: 8, /** pictures of charts that expose no data, per page */ shots: 4 }

/** how a request is answered: the safe fetcher in production; a test supplies the pages it serves (the browser still never touches the network) */
export const renderTransport: { fetch: (url: string, init: { method: string; headers: Record<string, string>; body?: Buffer | undefined; signal: AbortSignal }) => Promise<Response> } = {
  fetch: (url, init) => safeFetch(url, { redirect: 'manual', signal: init.signal, headers: init.headers, ...({ method: init.method, body: init.body } as object) }) as Promise<Response>,
}

export class RenderUnavailableError extends SourceError {}
export class RenderBusyError extends SourceError {}

let browserPath: string | null | undefined
/** the browser to use, or null: RENDER_BROWSER_PATH; else (development) the Chromium Playwright downloaded; never when switched off */
export async function renderBrowserPath(): Promise<string | null> {
  if (env.RENDER_BROWSER === 'off') return null
  if (browserPath !== undefined) return browserPath
  if (env.RENDER_BROWSER_PATH) return (browserPath = existsSync(env.RENDER_BROWSER_PATH) ? env.RENDER_BROWSER_PATH : null)
  if (env.NODE_ENV === 'production') return (browserPath = null)
  try { const { chromium } = await import('playwright-core'); const p = chromium.executablePath(); return (browserPath = existsSync(p) ? p : null) } catch { return (browserPath = null) }
}
/** remote mode (production): the reader container answers its health check; cached for a minute so the sources panel does not ask on every view */
let remoteHealth: { at: number; ok: boolean } | null = null
async function remoteAvailable(): Promise<boolean> {
  if (remoteHealth && Date.now() - remoteHealth.at < 60_000) return remoteHealth.ok
  let ok = false
  try { const r = await fetch(`${env.RENDER_URL}/health`, { signal: AbortSignal.timeout(2000), headers: { 'x-render-token': env.RENDER_TOKEN ?? '' } }); ok = r.ok } catch { ok = false }
  remoteHealth = { at: Date.now(), ok }
  return ok
}
export const renderAvailable = async () => (env.RENDER_BROWSER === 'off' ? false : env.RENDER_URL ? remoteAvailable() : (await renderBrowserPath()) !== null)

/** a page read by the reader container: the same answer as a local render, over the private network */
async function renderRemote(rawUrl: string): Promise<Rendered> {
  assertPublicUrl(rawUrl) // (refused here too, before anything is sent)
  let res: Response
  try {
    res = await fetch(`${env.RENDER_URL}/render`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-render-token': env.RENDER_TOKEN ?? '' }, body: JSON.stringify({ url: rawUrl }), signal: AbortSignal.timeout(renderConfig.timeoutMs * (renderConfig.queue + 1) + 10_000) })
  } catch { remoteHealth = null; throw new RenderUnavailableError('Reading pages with a browser is not available right now.') }
  const j = (await res.json().catch(() => null)) as { ok?: boolean; code?: string; message?: string; result?: Omit<Rendered, 'shots'> & { shots: { index: number; png: string }[] } } | null
  if (res.ok && j?.result) return { ...j.result, shots: j.result.shots.map((s) => ({ index: s.index, png: Buffer.from(s.png, 'base64') })) }
  const message = j?.message ?? 'The page could not be read with a browser.'
  if (j?.code === 'BUSY') throw new RenderBusyError(message)
  if (j?.code === 'BLOCKED') throw new BlockedUrlError(message)
  if (j?.code === 'UNAVAILABLE' || res.status >= 500) throw new RenderUnavailableError(message)
  throw new SourceError(message)
}

/** reads a page with a browser: in the reader container when one is configured (production), else here (development, tests) */
export const renderPage = (rawUrl: string): Promise<Rendered> => (env.RENDER_URL ? renderRemote(rawUrl) : renderLocal(rawUrl))

let browser: Browser | null = null
let renders = 0
async function getBrowser(): Promise<Browser> {
  const path = await renderBrowserPath()
  if (!path) throw new RenderUnavailableError('Reading pages with a browser is not available on this server.')
  if (browser && (!browser.isConnected() || renders >= 40)) { await browser.close().catch(() => {}); browser = null; renders = 0 }
  if (!browser) {
    const { chromium } = await import('playwright-core')
    browser = await chromium.launch({
      executablePath: path, headless: true,
      args: ['--disable-gpu', '--disable-dev-shm-usage', '--no-first-run', '--disable-extensions', '--disable-background-networking', '--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=<-loopback>', '--mute-audio', '--disable-features=WebRtcHideLocalIpsWithMdns', '--force-webrtc-ip-handling-policy=disable_non_proxied_udp', ...(process.getuid?.() === 0 || env.RENDER_SANDBOX === 'off' ? ['--no-sandbox'] : [])],
    })
  }
  renders++
  return browser
}

let idleTimer: NodeJS.Timeout | undefined
/** a browser nobody has used for a minute is closed (it holds memory); the next page starts a new one */
const closeSoon = () => { clearTimeout(idleTimer); idleTimer = setTimeout(() => { if (running === 0) { void browser?.close().catch(() => {}); browser = null; renders = 0 } }, 60_000); idleTimer.unref() }
let running = 0
const waiting: (() => void)[] = []
async function slot<T>(fn: () => Promise<T>): Promise<T> {
  if (running >= 1) {
    if (waiting.length >= renderConfig.queue) throw new RenderBusyError('Several pages are being read right now. Please try again in a moment.')
    await new Promise<void>((r) => waiting.push(r))
  }
  running++
  try { return await fn() } finally { running--; waiting.shift()?.(); closeSoon() }
}

/** a picture of one chart that exposes no data (the caller may read its printed values with the picture reader) */
export interface Shot { index: number; png: Buffer }
export interface Rendered { extracted: Extracted; limitations: string[]; shots: Shot[]; stats: { requests: number; blocked: number; bytes: number; charts: number; canvasesUnread: number; scrolled: number } }

// What the page tells us about itself once it has run. Plain JavaScript in a string, evaluated IN the page (a TypeScript function would be rewritten by the build and could not be sent as it is).
const INPAGE = String.raw`(() => {
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v.trim()) ? Number(v) : null)
  const w = window
  const findings = []
  const claimed = new Set()
  const str = (v) => (v === null || v === undefined ? '' : String(v))
  try {
    const C = w['Chart']
    if (C && C.getChart) for (const cv of Array.from(document.querySelectorAll('canvas'))) {
      const ch = C.getChart(cv)
      if (!ch || !ch.data) continue
      claimed.add(cv)
      const cfg = ch.config || {}
      const type = cfg.type || (cfg._config && cfg._config.type)
      const opts = ch.options || {}
      findings.push({ library: 'Chart.js', kind: str(type), title: str(opts.plugins && opts.plugins.title && opts.plugins.title.text), labels: (ch.data.labels || []).map(str), series: (ch.data.datasets || []).map((d) => ({ name: str(d.label), values: (d.data || []).map((x) => num(x && typeof x === 'object' ? x.y : x)) })) })
    }
  } catch (e) {}
  try {
    const E = w['echarts']
    if (E && E.getInstanceByDom) for (const el of Array.from(document.querySelectorAll('div'))) {
      const inst = E.getInstanceByDom(el)
      if (!inst) continue
      claimed.add(el); el.querySelectorAll('canvas, svg').forEach((c) => claimed.add(c))
      const o = inst.getOption()
      const x = Array.isArray(o.xAxis) ? o.xAxis[0] : o.xAxis
      const series = o.series || []
      const pie = series.find((s) => s.type === 'pie')
      const labels = pie ? (pie.data || []).map((d) => str(d.name)) : ((x && x.data) || []).map((d) => str(d && d.value !== undefined ? d.value : d))
      const title = Array.isArray(o.title) ? (o.title[0] && o.title[0].text) : (o.title && o.title.text)
      findings.push({ library: 'ECharts', kind: str(series[0] && series[0].type), title: str(title), labels, series: pie ? [{ name: str(pie.name), values: (pie.data || []).map((d) => num(d.value)) }] : series.map((s) => ({ name: str(s.name), values: (s.data || []).map((d) => num(d && typeof d === 'object' && !Array.isArray(d) ? d.value : Array.isArray(d) ? d[1] : d)) })) })
    }
  } catch (e) {}
  try {
    for (const ch of ((w['Highcharts'] && w['Highcharts'].charts) || [])) {
      if (!ch || !ch.series) continue
      if (ch.container) { claimed.add(ch.container); ch.container.querySelectorAll('svg').forEach((c) => claimed.add(c)) }
      const cats = ((ch.xAxis && ch.xAxis[0] && ch.xAxis[0].categories) || []).map(str)
      const first = (ch.series[0] && ch.series[0].points) || []
      findings.push({ library: 'Highcharts', kind: str(ch.options && ch.options.chart && ch.options.chart.type), title: str((ch.title && ch.title.textStr) || (ch.options && ch.options.title && ch.options.title.text)), labels: cats.length ? cats : first.map((p) => str(p.name !== undefined ? p.name : p.x)), series: ch.series.map((s) => ({ name: str(s.name), values: (s.points || []).map((p) => num(p.y)) })) })
    }
  } catch (e) {}
  try {
    for (const el of Array.from(document.querySelectorAll('.js-plotly-plot'))) {
      if (!Array.isArray(el.data)) continue
      claimed.add(el); el.querySelectorAll('canvas, svg').forEach((c) => claimed.add(c))
      const t0 = el.data[0] || {}
      const lt = el.layout && el.layout.title
      findings.push({ library: 'Plotly', kind: str(t0.type), title: str(lt && lt.text !== undefined ? lt.text : lt), labels: (t0.x || t0.labels || []).map(str), series: el.data.map((t) => ({ name: str(t.name), values: (t.y || t.values || []).map(num) })) })
    }
  } catch (e) {}
  const svgFindings = []
  let svgUnread = 0
  for (const svg of Array.from(document.querySelectorAll('svg'))) {
    if (claimed.has(svg)) continue
    const box = svg.getBoundingClientRect()
    if (box.width < 120 || box.height < 80) continue
    const labels = [], values = []
    for (const el of Array.from(svg.querySelectorAll('rect, circle, path, g, line'))) {
      const t = el.querySelector(':scope > title')
      const raw = el.getAttribute('aria-label') || (t && t.textContent) || ''
      const m = /^\s*(.{1,60}?)\s*[:=–-]\s*(-?[\d][\d,]*(?:\.\d+)?)\s*%?\s*$/.exec(raw)
      if (m) { labels.push(m[1]); values.push(num(m[2].replace(/,/g, ''))) }
    }
    const st = svg.querySelector(':scope > title')
    if (labels.length >= 3) { claimed.add(svg); svgFindings.push({ title: str(svg.getAttribute('aria-label') || (st && st.textContent) || ''), labels, values }) }
    else svgUnread++
  }
  const unread = Array.from(document.querySelectorAll('canvas')).filter((c) => { const b = c.getBoundingClientRect(); return !claimed.has(c) && b.width >= 150 && b.height >= 100 })
  // each unread chart is marked so its picture can be taken (the person's charts that expose no data are read from what they SHOW: printed values only)
  unread.forEach((c, i) => c.setAttribute('data-sd-unread', String(i)))
  return { findings, svgFindings, canvasesUnread: unread.length, svgUnread, chartLike: document.querySelectorAll('canvas, svg').length }
})()`

/**
 * Renders `rawUrl` and returns what could be read, and what could not. The text and tables come from the same reader as a plain fetch (fromHtml), run on the page AFTER its script ran.
 */
export async function renderLocal(rawUrl: string): Promise<Rendered> {
  const start = assertPublicUrl(rawUrl)
  return slot(async () => {
    const b = await getBrowser()
    const limitations: string[] = []
    let requests = 0, blocked = 0, bytes = 0, scrolled = 0
    const json: { url: string; body: unknown }[] = []
    const ctx: BrowserContext = await b.newContext({ javaScriptEnabled: true, serviceWorkers: 'block', acceptDownloads: false, permissions: [], viewport: { width: 1280, height: 1800 }, userAgent: 'Mozilla/5.0 (compatible; SlidesDone-bot/1.0)', locale: 'en-US', ignoreHTTPSErrors: false })
    const deadline = Date.now() + renderConfig.timeoutMs
    const abort = new AbortController()
    const killer = setTimeout(() => abort.abort(), renderConfig.timeoutMs)
    try {
      await ctx.routeWebSocket(/.*/, (ws) => { blocked++; void ws.close() }).catch(() => {})
      await ctx.route('**/*', async (route: Route) => {
        const req = route.request()
        const type = req.resourceType()
        if (['image', 'media', 'font', 'websocket', 'eventsource', 'manifest', 'other'].includes(type)) return void route.abort('blockedbyclient')
        if (requests >= renderConfig.maxRequests || bytes >= renderConfig.maxBytes) { blocked++; return void route.abort('blockedbyclient') }
        requests++
        try {
          const u = assertPublicUrl(req.url())
          if (!['GET', 'HEAD', 'POST'].includes(req.method())) throw new BlockedUrlError('method')
          const body = req.postDataBuffer()
          const res = await renderTransport.fetch(u.toString(), { method: req.method(), headers: { ...stripHeaders(req.headers()), 'User-Agent': 'Mozilla/5.0 (compatible; SlidesDone-bot/1.0)' }, ...(body && body.length <= 64 * 1024 ? { body } : {}), signal: abort.signal })
          if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
            const target = assertPublicUrl(new URL(res.headers.get('location')!, u).toString()) // every redirect re-checked
            return void route.fulfill({ status: res.status, headers: { location: target.toString() }, body: '' })
          }
          const buf = Buffer.from(await res.arrayBuffer())
          if (buf.length > renderConfig.maxResourceBytes) { blocked++; return void route.abort('blockedbyclient') }
          bytes += buf.length
          const ctype = res.headers.get('content-type') ?? ''
          if (/json/i.test(ctype) && buf.length <= 1_000_000) { try { json.push({ url: u.toString(), body: JSON.parse(buf.toString('utf8')) }) } catch { /* not JSON after all */ } }
          const headers: Record<string, string> = {}
          res.headers.forEach((v, k) => { if (!/^(content-encoding|content-length|transfer-encoding|set-cookie|content-security-policy)/i.test(k)) headers[k] = v })
          await route.fulfill({ status: res.status, headers, body: buf })
        } catch (e) {
          if (e instanceof BlockedUrlError || /not allowed|blocked/i.test((e as Error).message)) blocked++
          await route.abort('blockedbyclient').catch(() => {})
        }
      })
      const page: Page = await ctx.newPage()
      page.on('dialog', (d) => void d.dismiss().catch(() => {}))
      page.on('popup', (p) => void p.close().catch(() => {}))
      try { await page.goto(start.toString(), { waitUntil: 'domcontentloaded', timeout: Math.min(15_000, deadline - Date.now()) }) } catch (e) {
        // a page that does not finish loading (a script that never ends) is still read as far as it got; anything else (the page could not be reached at all) is an error
        if ((e as Error).name !== 'TimeoutError') throw new SourceError(`The page could not be opened (${(e as Error).message.split('\n')[0]!.slice(0, 120)}).`)
        limitations.push('The page did not finish loading within the time limit, so only what had loaded was read.')
      }
      await page.waitForLoadState('networkidle', { timeout: Math.max(1000, Math.min(6000, deadline - Date.now())) }).catch(() => limitations.push('The page was still loading when the time limit was reached, so some content may be missing.'))
      // lazy-loaded content: scroll down in steps until the page stops growing
      let last = 0
      for (let i = 0; i < renderConfig.scrolls && Date.now() < deadline - 1500; i++) {
        const h = (await page.evaluate('(() => { window.scrollBy(0, window.innerHeight); return document.documentElement.scrollHeight })()')) as number
        scrolled++
        await page.waitForTimeout(350)
        if (h === last) break
        last = h
      }
      await page.evaluate('window.scrollTo(0, 0)')
      await page.waitForLoadState('networkidle', { timeout: Math.max(500, Math.min(2500, deadline - Date.now())) }).catch(() => {})
      const seen = (await page.evaluate(INPAGE)) as { findings: ChartFinding[]; svgFindings: { title: string; labels: string[]; values: (number | null)[] }[]; canvasesUnread: number; svgUnread: number; chartLike: number }
      // pictures of the charts that expose no data (canvas only), largest budget first: a chart is photographed as it is drawn, never "measured"
      const shots: Shot[] = []
      for (let i = 0; i < Math.min(seen.canvasesUnread, renderConfig.shots) && Date.now() < deadline - 1000; i++) {
        try {
          const el = page.locator(`[data-sd-unread="${i}"]`)
          await el.scrollIntoViewIfNeeded({ timeout: 1500 })
          const png = await el.screenshot({ type: 'png', timeout: Math.max(1000, Math.min(4000, deadline - Date.now())), animations: 'disabled' })
          if (png.length > 300 && png.length <= 7.5 * 1024 * 1024) shots.push({ index: i, png })
        } catch { /* a chart that cannot be photographed stays a limitation */ }
      }
      const html = await page.content()
      const title = await page.title()

      let extracted: Extracted
      try { extracted = fromHtml(html, page.url()) } catch { extracted = { title: title || start.hostname, parts: [] } }
      const chartTables: RawTable[] = []
      for (const f of seen.findings) { const t = tableFromFinding(f, start.hostname); if (t) chartTables.push(t); else limitations.push(`A ${f.library} chart${f.title ? ` ("${f.title}")` : ''} has no values the page exposes.`) }
      for (const s of seen.svgFindings) chartTables.push({ locator: `chart: ${s.title || 'SVG chart'} (SVG labels)`, title: (s.title || 'SVG chart').slice(0, 120), header: ['label', 'value'], rows: s.labels.map((l, i) => [l, s.values[i] === null || s.values[i] === undefined ? '' : String(s.values[i])]) })
      const chartish = seen.chartLike > 0
      for (const j of json) { let host = ''; try { const u = new URL(j.url); host = `${u.pathname}${u.search}`.slice(0, 120) } catch { /* ignore */ } chartTables.push(...tablesFromJson(j.body, host, chartish ? 'chart data' : 'data')) }
      // a table of the page and a chart table with the same figures are one: drop the repeats (same header and rows)
      const keyOf = (t: RawTable) => t.rows.map((r) => r.join('|')).join('\n') // (the values decide, not what a column is called)
      const have = new Set((extracted.tables ?? []).map(keyOf))
      const fresh = chartTables.filter((t) => { const k = keyOf(t); if (have.has(k)) return false; have.add(k); return true })
      const tables = capTables([...(extracted.tables ?? []), ...fresh])
      if (seen.canvasesUnread > 0) limitations.push(`${seen.canvasesUnread} chart${seen.canvasesUnread === 1 ? ' is' : 's are'} drawn on a canvas that does not expose its data, so the values could not be read (nothing was estimated from the picture).`)
      if (seen.svgUnread > 0 && !fresh.length && seen.canvasesUnread === 0 && seen.svgUnread >= 1) limitations.push(`${seen.svgUnread} SVG graphic${seen.svgUnread === 1 ? '' : 's'} on the page ${seen.svgUnread === 1 ? 'does' : 'do'} not name ${seen.svgUnread === 1 ? 'its' : 'their'} values, so no figures were taken from ${seen.svgUnread === 1 ? 'it' : 'them'}.`)
      if (blocked > 0) limitations.push(`${blocked} request${blocked === 1 ? '' : 's'} the page made ${blocked === 1 ? 'was' : 'were'} not allowed (private addresses, size or count limits) and ${blocked === 1 ? 'was' : 'were'} skipped.`)
      if (Date.now() >= deadline) limitations.push('The time limit for reading one page was reached.')
      const parts = extracted.parts.length ? extracted.parts : []
      if (!parts.length && !tables.length) throw new SourceError('Nothing readable was found on that page, even after it ran its script.')
      const out: Extracted = { title: extracted.title || title || start.hostname, parts: parts.length ? parts : [{ locator: null, text: tables.slice(0, 3).map((t) => `${t.title}: ${t.header.join(' | ')}`).join('\n') }], ...(tables.length ? { tables } : {}) }
      return { extracted: out, limitations, shots, stats: { requests, blocked, bytes, charts: fresh.length, canvasesUnread: seen.canvasesUnread, scrolled } }
    } finally {
      clearTimeout(killer)
      await ctx.close().catch(() => {})
    }
  })
}

/** request headers a page may send (the browser's own bookkeeping, cookies and anything about the browser are not forwarded) */
function stripHeaders(h: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(h)) if (/^(accept|accept-language|content-type|x-requested-with)$/i.test(k)) out[k] = v
  return out
}
