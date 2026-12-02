import type { RawTable } from './tables.ts'

/**
 * Chart data found in what a script-drawn page FETCHED or EXPOSES: JSON responses (the way most dashboards load their series), and the data objects of chart libraries (Chart.js, ECharts,
 * Highcharts, Plotly). Pure functions: JSON in, tables out. A table is made only from values that are there (numbers as the page's own data has them, labels as written); nothing is
 * derived, estimated or filled in.
 */
export interface ChartFinding { library: string; kind: string; title: string; labels: string[]; series: { name: string; values: (number | null)[] }[] }

const LABEL_KEYS = ['label', 'name', 'x', 'date', 'period', 'category', 'year', 'quarter', 'month', 'time', 'timestamp', 'key', 'title', 'id']
const MAX_TABLES = 6, MIN_ROWS = 3, MAX_COLS = 8, MAX_ROWS = 500

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const numeric = (v: unknown): number | null => (isNum(v) ? v : typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v.trim()) ? Number(v) : null)
const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '')
const fmt = (n: number | null) => (n === null ? '' : String(n))

/** "2024-03-31T00:00:00Z" style timestamps stay as written; epoch milliseconds are shown as the ISO date (the only thing done to a label, and it is a pure re-spelling of the same instant) */
function labelOf(v: unknown): string {
  if (isNum(v) && v > 9e11 && v < 4.2e12) return new Date(v).toISOString().slice(0, 10)
  return text(v)
}

function fromObjects(rows: Record<string, unknown>[]): { header: string[]; rows: string[][] } | null {
  const sample = rows.slice(0, 50)
  const keys = [...new Set(sample.flatMap((r) => Object.keys(r)))].slice(0, 20)
  const numericKeys = keys.filter((k) => sample.filter((r) => numeric(r[k]) !== null).length >= sample.length * 0.8 && !/^(id|uuid|index|idx|count_id)$/i.test(k))
  const labelKey = LABEL_KEYS.find((k) => keys.includes(k) && !numericKeys.includes(k)) ?? keys.find((k) => !numericKeys.includes(k) && sample.every((r) => typeof r[k] === 'string' || isNum(r[k]))) ?? (keys.find((k) => LABEL_KEYS.includes(k)) ?? null)
  // a column of figures that is the same number all the way down (a revision, a flag) is not a series
  const valueKeys = numericKeys.filter((k) => k !== labelKey && new Set(rows.map((r) => numeric(r[k])).filter((n) => n !== null)).size >= 3).slice(0, MAX_COLS - 1)
  if (!labelKey || !valueKeys.length) return null
  return { header: [labelKey, ...valueKeys], rows: rows.slice(0, MAX_ROWS).map((r) => [labelOf(r[labelKey]), ...valueKeys.map((k) => fmt(numeric(r[k])))]) }
}

function fromPairs(rows: unknown[][]): { header: string[]; rows: string[][] } | null {
  if (!rows.every((r) => r.length >= 2 && r.length <= MAX_COLS && numeric(r[1]) !== null && (typeof r[0] === 'string' || isNum(r[0])))) return null
  const width = Math.max(...rows.map((r) => r.length))
  return { header: ['label', ...Array.from({ length: width - 1 }, (_, i) => (width === 2 ? 'value' : `value ${i + 1}`))], rows: rows.slice(0, MAX_ROWS).map((r) => [labelOf(r[0]), ...r.slice(1).map((v) => fmt(numeric(v)))]) }
}

/** { labels: [...], datasets|series: [{ label|name, data: [...] }] } and { x: [...], y: [...] } and { categories: [...], series: [...] } */
function fromColumns(o: Record<string, unknown>): { header: string[]; rows: string[][] } | null {
  const labels = (['labels', 'categories', 'x', 'dates', 'periods', 'years'] as const).map((k) => o[k]).find((v) => Array.isArray(v)) as unknown[] | undefined
  if (!labels || labels.length < MIN_ROWS) return null
  const sets = (['datasets', 'series'] as const).map((k) => o[k]).find((v) => Array.isArray(v)) as { label?: unknown; name?: unknown; data?: unknown; values?: unknown }[] | undefined
  const cols: { name: string; values: unknown[] }[] = []
  if (sets) for (const [i, s] of sets.entries()) { const d = (Array.isArray(s?.data) ? s.data : Array.isArray(s?.values) ? s.values : null) as unknown[] | null; if (d && d.length === labels.length) cols.push({ name: text(s.label) || text(s.name) || `series ${i + 1}`, values: d }) }
  else for (const k of ['y', 'values', 'data', 'counts'] as const) if (Array.isArray(o[k]) && (o[k] as unknown[]).length === labels.length) cols.push({ name: k, values: o[k] as unknown[] })
  const good = cols.filter((c) => c.values.every((v) => v === null || numeric(v) !== null)).slice(0, MAX_COLS - 1)
  if (!good.length) return null
  return { header: ['label', ...good.map((c) => c.name)], rows: labels.slice(0, MAX_ROWS).map((l, i) => [labelOf(l), ...good.map((c) => fmt(numeric(c.values[i])))]) }
}

function visit(v: unknown, path: string, depth: number, out: { path: string; t: { header: string[]; rows: string[][] } }[]): void {
  if (out.length >= MAX_TABLES * 2 || depth > 4 || v === null || typeof v !== 'object') return
  if (Array.isArray(v)) {
    if (v.length >= MIN_ROWS && v.every((r) => r && typeof r === 'object' && !Array.isArray(r))) { const t = fromObjects(v as Record<string, unknown>[]); if (t && t.rows.length >= MIN_ROWS) { out.push({ path, t }); return } }
    if (v.length >= MIN_ROWS && v.every((r) => Array.isArray(r))) { const t = fromPairs(v as unknown[][]); if (t && t.rows.length >= MIN_ROWS) { out.push({ path, t }); return } }
    v.slice(0, 8).forEach((x, i) => visit(x, `${path}[${i}]`, depth + 1, out))
    return
  }
  const o = v as Record<string, unknown>
  const cols = fromColumns(o)
  if (cols && cols.rows.length >= MIN_ROWS) { out.push({ path, t: cols }); return }
  for (const [k, x] of Object.entries(o).slice(0, 40)) visit(x, path ? `${path}.${k}` : k, depth + 1, out)
}

/** the tables hidden in one JSON response (at most 6 per page): each only when it has at least 3 rows and a column of figures */
export function tablesFromJson(json: unknown, source: string, kind: 'chart data' | 'data' = 'chart data'): RawTable[] {
  const found: { path: string; t: { header: string[]; rows: string[][] } }[] = []
  visit(json, '', 0, found)
  return found.slice(0, MAX_TABLES).map(({ path, t }, i) => ({ locator: `${kind}: ${source}${path ? ` ${path}` : ''}`.slice(0, 190), title: titleOf(path, source) + (i ? ` #${i + 1}` : ''), header: t.header, rows: t.rows }))
}

/** a chart library's own data as a table (exact: the library holds these values, the page draws them) */
export function tableFromFinding(f: ChartFinding, source: string): RawTable | null {
  const series = f.series.filter((s) => s.values.some((v) => v !== null)).slice(0, MAX_COLS - 1)
  if (!series.length || f.labels.length < 2) return null
  return { locator: `chart: ${f.title || f.kind} (${f.library})`.slice(0, 190), title: (f.title || `${f.kind} chart`).slice(0, 120), header: ['label', ...series.map((s) => s.name || 'value')], rows: f.labels.slice(0, MAX_ROWS).map((l, i) => [l, ...series.map((s) => fmt(s.values[i] ?? null))]) }
}

/** a readable name for data fetched from an address: "/react/revenue-history?stock_id=57002&period=quarterly" → "Revenue history (quarterly)"; ids and numbers are not part of the name */
export function titleOf(path: string, source: string): string {
  const [route, query = ''] = source.split('?')
  const last = (path.split(/[.[\]]+/).filter((p) => p && !/^\d+$/.test(p)).at(-1) ?? route!.split('/').filter(Boolean).at(-1) ?? 'Data')
  const words = last.replace(/[-_]+/g, ' ').trim()
  const generic = /^(rows|data|items|results|series|values|chart|list)$/i.test(words)
  const base = generic ? (route!.split('/').filter(Boolean).at(-1) ?? words).replace(/[-_]+/g, ' ').trim() : words
  const qualifiers = [...new URLSearchParams(query)].filter(([, v]) => /^[A-Za-z][A-Za-z ]{1,20}$/.test(v)).map(([, v]) => v)
  const name = base.charAt(0).toUpperCase() + base.slice(1)
  return `${name}${qualifiers.length ? ` (${qualifiers.join(', ')})` : ''}`.slice(0, 120)
}
