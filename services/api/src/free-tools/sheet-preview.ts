import { cellValue, profileColumns } from '@prompttoppt/validation'
import type { Extracted } from '../sources/extract.ts'
import type { RawTable } from '../sources/tables.ts'
import { chooseChart } from '../assistant/capabilities/visual.ts'

/**
 * The Excel / CSV tool's free preview, made by CODE: the tables the workbook reader found (sheets split at empty rows, tables.ts), what each column holds (figures,
 * dates, words: the same rule as the AI data visuals, packages/validation figures.ts) and the chart each table would make, picked by the same rule Edit with AI
 * uses when no chart type is asked for (assistant/capabilities/visual.ts chooseChart). The figures are the cells' own; nothing is estimated.
 */
export const PREVIEW_TABLES = 6
export const CHART_ITEMS = 12
export const CHART_SERIES = 3
const SAMPLE_ROWS = 5

export interface SheetChart {
  type: 'bar' | 'line' | 'doughnut'; horizontal: boolean; label: string; labels: string[]; series: { name: string; values: (number | null)[] }[]; unit?: string; moreItems: number
  /** a turned (long) table: the column the values come from, and the series left out */
  valueName?: string; moreSeries?: number
}
export interface SheetTablePreview { title: string; where: string; rows: number; header: string[]; columns: { name: string; kind: 'number' | 'date' | 'text'; unit?: string }[]; sample: string[][]; chart: SheetChart | null }

/** the chart one table makes: its first column of words or dates along the axis, its first (up to 3) columns of figures as series; null when it has no figures */
export function chartOf(t: RawTable): SheetChart | null {
  const cols = profileColumns(t.header, t.rows)
  const label = cols.findIndex((c) => c.kind !== 'number')
  const figures = cols.map((c, i) => (c.kind === 'number' ? i : -1)).filter((i) => i >= 0 && i !== label).slice(0, CHART_SERIES)
  if (label < 0 || !figures.length) return null
  const rows = t.rows.filter((r) => (r[label] ?? '').trim() && !/^(total|grand total|sum)$/i.test((r[label] ?? '').trim())) // a total row is not one of the items
  if (rows.length < 2) return null
  const long = pivot(cols, label, figures[0]!, rows)
  if (long) return long
  const shown = rows.slice(0, CHART_ITEMS)
  const labels = shown.map((r) => r[label]!.trim().slice(0, 40))
  const series = figures.map((i) => ({ name: cols[i]!.name, values: shown.map((r) => cellValue(r[i] ?? '', cols[i]!) as number | null) }))
  const units = [...new Set(figures.map((i) => cols[i]!.unit ?? ''))]
  const unit = units.length === 1 && units[0] ? units[0] : undefined
  const pick = chooseChart(labels, series.map((s) => ({ values: s.values.map((v) => v ?? 0) })), unit)
  const type = pick.type === 'line' || pick.type === 'doughnut' ? pick.type : 'bar'
  return { type, horizontal: type === 'bar' && pick.horizontal, label: cols[label]!.name, labels, series, ...(unit ? { unit } : {}), moreItems: rows.length - shown.length }
}

export function sheetPreview(ex: Extracted): { sheets: number; rows: number; tables: SheetTablePreview[]; moreTables: number } {
  const tables = ex.tables ?? []
  const sheets = new Set(ex.parts.map((p) => (p.locator ?? '').replace(/\s*\(rows [^)]*\)$/, ''))).size
  return {
    sheets,
    rows: tables.reduce((n, t) => n + t.rows.length, 0),
    tables: tables.slice(0, PREVIEW_TABLES).map((t) => {
      const columns = profileColumns(t.header, t.rows).map((c) => ({ name: c.name, kind: c.kind, ...(c.unit ? { unit: c.unit } : {}) }))
      return { title: t.title, where: t.locator, rows: t.rows.length, header: t.header, columns, sample: t.rows.slice(0, SAMPLE_ROWS), chart: chartOf(t) }
    }),
    moreTables: Math.max(0, tables.length - PREVIEW_TABLES),
  }
}

const PIVOT_SERIES = 5
/**
 * A "long" table (one row per region AND quarter: North Q1, North Q2 … South Q1 …) charted row by row would repeat its labels. When the label column repeats and another
 * column of words or dates makes each row unique, the table is turned: that other column runs along the axis (dates preferred) and each label is a series, with the
 * first column of figures as the values (up to 5 series; a line when the axis is time).
 */
function pivot(cols: ReturnType<typeof profileColumns>, label: number, figure: number, rows: string[][]): SheetChart | null {
  const keys = rows.map((r) => r[label]!.trim())
  if (new Set(keys).size === keys.length) return null
  // the column with the fewest different values that still tells the rows apart ("Quarter" before "Closed on")
  const distinct = (i: number) => new Set(rows.map((r) => (r[i] ?? '').trim())).size
  const others = cols.map((c, i) => (c.kind !== 'number' && i !== label ? i : -1)).filter((i) => i >= 0).sort((a, b) => distinct(a) - distinct(b))
  for (const axis of others) {
    const pairs = new Set(rows.map((r) => `${r[label]!.trim()}\u0000${(r[axis] ?? '').trim()}`))
    if (pairs.size !== rows.length) continue
    const along = [...new Set(rows.map((r) => (r[axis] ?? '').trim()))].filter(Boolean)
    const names = [...new Set(keys)]
    if (along.length < 2 || along.length > CHART_ITEMS * 2) continue
    const shownAlong = along.slice(0, CHART_ITEMS), shownNames = names.slice(0, PIVOT_SERIES)
    const series = shownNames.map((n) => ({ name: n.slice(0, 40), values: shownAlong.map((a) => { const r = rows.find((x) => x[label]!.trim() === n && (x[axis] ?? '').trim() === a); return r ? (cellValue(r[figure] ?? '', cols[figure]!) as number | null) : null }) }))
    const unit = cols[figure]!.unit
    const pick = chooseChart(shownAlong, series.map((s) => ({ values: s.values.map((v) => v ?? 0) })), unit)
    const type = pick.type === 'line' ? 'line' : 'bar'
    return { type, horizontal: false, label: cols[axis]!.name, labels: shownAlong.map((a) => a.slice(0, 40)), series, ...(unit ? { unit } : {}), moreItems: along.length - shownAlong.length, valueName: cols[figure]!.name, moreSeries: names.length - shownNames.length }
  }
  return null
}
