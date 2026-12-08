import { TABLE_CELL_PAD, TABLE_LINE_HEIGHT } from '@prompttoppt/validation'
import { estimateLines, textWidth, type MetricOpts } from '../text-metrics'
import type { Ctx } from './primitives'

/**
 * How big a table is drawn: ONE measure for every composition that places a table (the round templates and the shared pool), built on the renderer's own rules
 * (packages/ui SlideCanvas): fixed column shares, cell padding TABLE_CELL_PAD × size/30, lines TABLE_LINE_HEIGHT × size, a 2 px rule between rows, the header in
 * the heading font at 700, a highlighted cell at 700, words measured in the deck's own fonts (text-metrics).
 *
 * Columns start from the composition's own proportions (`weights`, its look), then every column is lifted to hold its longest word and, for a short cell
 * ("7 months", "$149 per site"), the whole cell on one line, taking the room from the columns that have more than they need.
 * The size is the largest from `max` down to `min` at which every row fits `room` and every column holds its words. `h` is the REAL height at that size
 * (never cut to the room, so a frame drawn around the table always holds it); `fits` says whether it is within the room.
 */
export type TableFit = { f: number; h: number; shares: number[]; fits: boolean }
export type TableFitOpts = {
  max?: number
  min?: number
  /** the composition's column proportions (any scale); default: by the length of each column's longest entry */
  weights?: readonly number[]
  /** exact column proportions the table must keep (a data table's own widths): no lifting */
  exact?: readonly number[] | undefined
  /** cells drawn bold (highlights) */
  bold?: readonly { row: number; column: number }[]
}

const sumOf = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0)
const words = (t: string) => t.split(/\s+/).filter(Boolean)
/** a cell short enough that it should never break across lines */
const short = (t: string) => t.length <= 18 && words(t).length <= 3
/** rows separated by 2 px rules (border-collapse: one rule between rows, one above and below) */
const RULE = 2

/** each column's proportion by the length of its longest entry: short figures do not take the room long names need */
export const lengthWeights = (head: readonly string[], rows: readonly (readonly string[])[], power = 0.75): number[] =>
  head.map((h, i) => Math.max(5, Math.min(34, Math.max(h.length * 0.8, ...rows.map((r) => (r[i] ?? '').length)))) ** power)

export function fitTable(c: Pick<Ctx, 'theme'>, head: readonly string[], rows: readonly (readonly string[])[], width: number, room: number, o: TableFitOpts = {}): TableFit {
  const max = o.max ?? 40, min = Math.min(o.min ?? 18, max)
  const base = o.weights && o.weights.length === head.length && o.weights.every((x) => x > 0) ? [...o.weights] : lengthWeights(head, rows)
  const body: MetricOpts = { font: c.theme.fonts.body }, bold: MetricOpts = { font: c.theme.fonts.body, weight: 700 }, headF: MetricOpts = { font: c.theme.fonts.heading, weight: 700 }
  const isBold = (r: number, i: number) => !!o.bold?.some((b) => b.row === r && b.column === i)
  const fontOf = (r: number, i: number) => (r < 0 ? headF : isBold(r, i) ? bold : body)
  const padX = (f: number) => 2 * Math.round(TABLE_CELL_PAD.x * (f / 30))
  /** what a column must hold at size f: its longest word, and every short cell whole (measured bold: a design may highlight any cell, and a highlight is drawn bold) */
  const needAt = (f: number) => head.map((h, i) => {
    const cells: [string, MetricOpts][] = [[h, headF], ...rows.map((r): [string, MetricOpts] => [r[i] ?? '', bold])]
    return Math.max(0, ...cells.map(([t, m]) => (short(t) ? textWidth(t, f, m) : Math.max(0, ...words(t).map((w) => textWidth(w, f, m)))))) + padX(f) + 2
  })
  const widthsAt = (f: number): { ws: number[]; whole: boolean } => {
    if (o.exact && o.exact.length === head.length) return { ws: o.exact.map((b) => (width * b) / sumOf(o.exact!)), whole: true }
    const need = needAt(f)
    let ws = base.map((b) => (width * b) / sumOf(base))
    for (let n = 0; n < 6; n++) {
      const lack = ws.map((w, i) => Math.max(0, need[i]! - w)), spare = ws.map((w, i) => Math.max(0, w - need[i]!))
      if (sumOf(lack) < 1 || sumOf(spare) <= 0) break
      const take = Math.min(1, sumOf(lack) / sumOf(spare))
      ws = ws.map((w, i) => (lack[i]! > 0 ? need[i]! : w - spare[i]! * take))
    }
    return { ws, whole: sumOf(need) <= width + 1 }
  }
  const heightAt = (f: number) => {
    const { ws } = widthsAt(f)
    const k = f / 30
    const row = (cells: readonly string[], r: number) => {
      const padY = 2 * Math.round((r < 0 ? TABLE_CELL_PAD.head : TABLE_CELL_PAD.body) * k)
      const lines = Math.max(...head.map((_, i) => estimateLines(cells[i] || ' ', f, Math.max(20, ws[i]! - padX(f)), fontOf(r, i))))
      return padY + lines * f * TABLE_LINE_HEIGHT + RULE
    }
    return row(head, -1) + rows.reduce((a, r, ri) => a + row(r, ri), 0) + RULE
  }
  let f = max
  while (f > min && (heightAt(f) > room || !widthsAt(f).whole)) f -= 1
  const h = Math.ceil(heightAt(f))
  return { f, h, shares: widthsAt(f).ws.map((w) => Math.round((w / width) * 1000) / 10), fits: h <= room && widthsAt(f).whole }
}
