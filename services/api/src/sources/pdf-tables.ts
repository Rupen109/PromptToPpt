import type { RawTable } from './tables.ts'

/**
 * TABLES OF FIGURES IN A PDF, read from where the text sits on the page (no model, no guessing).
 *
 * A PDF has no table objects: only words at positions. A table is recognised when several consecutive lines split into the same columns, the columns line up from line to line
 * (left edges, or right edges for right-aligned figures), and the cells are mostly short and numeric. That last rule is deliberate: two-column prose and a list of captions line up
 * too, and a wrong table is worse than a missing one. So this finds tables of FIGURES (reports, statements, schedules); a table made only of words is not taken, and the person is
 * told a PDF is read as text when nothing is found. Every cell is the text exactly as printed. A header row is used when the first line is words over figures; otherwise the columns are
 * named "Column 1…" (never invented).
 * Not handled, said in docs/SOURCE_AWARE_EDITING.md: a table that continues on the next page is two tables; a cell broken over two lines; merged cells; scanned pages.
 */
export interface PdfItem { str: string; x: number; y: number; w: number; h: number }
interface Cell { text: string; x0: number; x1: number }
interface Line { y: number; h: number; cells: Cell[] }

const NUM = /^[\s(\-–−+]*[₹$€£¥]?\s*\d[\d,]*(\.\d+)?\s*(%|[A-Za-z]{0,4}\.?)?[)\s]*$/
export const isFigure = (s: string) => NUM.test(s.trim()) || /^[-–—]$/.test(s.trim())

/** words printed on one line, grouped into rows by their height on the page, then into cells by the gaps between them */
export function linesOf(items: PdfItem[]): Line[] {
  const real = items.filter((i) => i.str.trim() && Number.isFinite(i.x) && Number.isFinite(i.y))
  const rows: { y: number; h: number; items: PdfItem[] }[] = []
  for (const it of [...real].sort((a, b) => b.y - a.y || a.x - b.x)) {
    const h = it.h || 10
    const row = rows.find((r) => Math.abs(r.y - it.y) <= Math.max(2, 0.45 * Math.min(r.h, h)))
    if (row) row.items.push(it); else rows.push({ y: it.y, h, items: [it] })
  }
  return rows.map((r): Line => {
    const sorted = r.items.sort((a, b) => a.x - b.x)
    const cells: Cell[] = []
    for (const it of sorted) {
      const last = cells.at(-1)
      // words of one cell are a space apart; columns are further apart than a few characters
      if (last && it.x - last.x1 <= Math.max(3, 0.9 * r.h)) { last.text += `${it.x - last.x1 > 0.15 * r.h ? ' ' : ''}${it.str}`; last.x1 = Math.max(last.x1, it.x + it.w) }
      else cells.push({ text: it.str, x0: it.x, x1: it.x + it.w })
    }
    return { y: r.y, h: r.h, cells: cells.map((c) => ({ ...c, text: c.text.replace(/\s+/g, ' ').trim() })).filter((c) => c.text) }
  }).sort((a, b) => b.y - a.y)
}

const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)] ?? 0 }

/** the tables of figures on one page */
export function tablesFromItems(items: PdfItem[], page: number): RawTable[] {
  const lines = linesOf(items)
  const out: RawTable[] = []
  const pitch = median(lines.slice(1).map((l, i) => lines[i]!.y - l.y).filter((d) => d > 0)) || 12
  let i = 0
  while (i < lines.length) {
    if (lines[i]!.cells.length < 2) { i++; continue }
    // a run of lines with two or more cells, close together
    let j = i + 1
    while (j < lines.length && lines[j]!.cells.length >= 2 && lines[j - 1]!.y - lines[j]!.y <= Math.max(2.2 * pitch, 2.2 * lines[j]!.h)) j++
    const block = lines.slice(i, j)
    const table = block.length >= 3 ? asTable(block) : null
    if (table) {
      const above = lines[i - 1]
      const caption = above && above.cells.length === 1 && above.cells[0]!.text.length <= 110 && !isFigure(above.cells[0]!.text) && lines[i]!.y - 0 <= above.y + 3 * pitch ? above.cells[0]!.text : ''
      out.push({ locator: `p. ${page} — table ${out.length + 1}`, title: (caption || `Table ${out.length + 1} on page ${page}`).slice(0, 120), header: table.header, rows: table.rows })
      i = j
    } else i++
  }
  return out
}

/** a block of lines as columns and rows, or null when it is not a table of figures */
function asTable(block: Line[]): { header: string[]; rows: string[][] } | null {
  const counts = block.map((l) => l.cells.length)
  const modal = median(counts)
  if (modal < 2 || modal > 14) return null
  const full = block.filter((l) => l.cells.length === modal)
  if (full.length < Math.ceil(block.length * 0.6) || full.length < 3) return null
  // the columns: where the cells of the full lines start and end (the median of each column)
  const cols = Array.from({ length: modal }, (_, c) => ({ x0: median(full.map((l) => l.cells[c]!.x0)), x1: median(full.map((l) => l.cells[c]!.x1)) }))
  const tol = Math.max(6, 0.8 * median(block.map((l) => l.h)))
  const slot = (c: Cell): number => cols.findIndex((k) => Math.abs(c.x0 - k.x0) <= tol || Math.abs(c.x1 - k.x1) <= tol || (c.x0 >= k.x0 - tol && c.x1 <= k.x1 + tol))
  const rows: string[][] = []
  for (const l of block) {
    const r = Array.from({ length: modal }, () => '')
    for (const c of l.cells) {
      const k = slot(c)
      if (k < 0 || r[k]) return null // a cell between the columns, or two cells in one: not a table
      r[k] = c.text
    }
    rows.push(r)
  }
  // figures: most cells outside the first column are figures; the cells are short; the first column is words
  const body = rows.slice(1)
  const rest = body.flatMap((r) => r.slice(1)).filter(Boolean)
  if (!rest.length || rest.filter(isFigure).length / rest.length < 0.6) return null
  if (rows.some((r) => r.some((c) => c.length > 60))) return null
  const headerLike = rows[0]!.slice(1).filter(Boolean).length > 0 && rows[0]!.slice(1).filter(Boolean).every((c) => !isFigure(c) || /^(19|20)\d{2}$/.test(c.trim()) || /^FY\s?\d/i.test(c))
  const header = headerLike ? rows[0]!.map((c, k) => c || `Column ${k + 1}`) : rows[0]!.map((_, k) => `Column ${k + 1}`)
  const data = headerLike ? rows.slice(1) : rows
  if (data.length < 2) return null
  // every column must be told apart: two equal names would make the table ambiguous
  const seen = new Set<string>()
  const uniq = header.map((h, k) => { let n = h, t = 2; while (seen.has(n)) n = `${h} (${t++})`; seen.add(n); return n || `Column ${k + 1}` })
  return { header: uniq, rows: data }
}
