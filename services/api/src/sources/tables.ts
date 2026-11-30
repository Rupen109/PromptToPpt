/**
 * Tables read out of a source, kept as tables (rows and columns of the cells' own text) beside the source's text pieces, so figures can be taken by CODE — a column by name, a
 * row by its label — instead of a model reading "a | b | c" lines (docs/AI_DATA_VISUALS.md, stage D2). Pure functions: this file runs inside the file-reading worker, so it
 * imports nothing from the rest of the app. What each column holds (figures, dates, words) is decided later, on save (packages/validation figures.ts).
 */

export interface RawTable {
  /** where a person finds it: "Sales (rows 1–41)", "slide 4", "slide 4 (chart)", "table 2", "Results — table 1" */
  locator: string
  /** a name for it: the sheet's, the chart's, the caption, or the section it sits in */
  title: string
  header: string[]
  rows: string[][]
}

export const TABLE_LIMITS = { tables: 40, rows: 5000, columns: 60, cellChars: 200, cells: 200_000 } as const

const cell = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, TABLE_LIMITS.cellChars)
/** a header row: at least two filled cells, none of them a long sentence */
const headerLike = (r: string[]) => r.filter(Boolean).length >= 2 && r.every((c) => c.length <= 80)

/** Trims empty edge columns, pads short rows, keeps tables of two columns and at least one data row. */
export function tidy(t: RawTable): RawTable | null {
  const all = [t.header, ...t.rows].map((r) => r.map(cell))
  let width = Math.min(TABLE_LIMITS.columns, Math.max(0, ...all.map((r) => r.length)))
  while (width > 0 && all.every((r) => !r[width - 1])) width--
  let first = 0
  while (first < width && all.every((r) => !r[first])) first++
  const cut = all.map((r) => Array.from({ length: width - first }, (_, i) => r[first + i] ?? ''))
  const [header, ...rows] = cut
  const kept = rows.filter((r) => r.some(Boolean)).slice(0, TABLE_LIMITS.rows)
  if (!header || header.length < 2 || kept.length < 1) return null
  return { locator: t.locator, title: cell(t.title).slice(0, 160) || t.locator, header, rows: kept }
}

/** Caps the tables of one source: at most 40, and 200,000 cells in all (later tables are left out, never cut in half). */
export function capTables(tables: (RawTable | null)[]): RawTable[] {
  const out: RawTable[] = []
  let cells = 0
  for (const t of tables) {
    if (!t) continue
    const n = (t.rows.length + 1) * t.header.length
    if (out.length >= TABLE_LIMITS.tables || cells + n > TABLE_LIMITS.cells) break
    out.push(t); cells += n
  }
  return out
}

/**
 * A sheet's rows → its tables. A sheet often holds more than one block (a summary above, a detail table below): blocks are split at empty rows (or a gap in the row
 * numbers), and each block whose first row
 * looks like a header becomes a table ("Sales (rows 3–14)"). Row numbers are the sheet's own, so a citation points at the right rows.
 */
export function tablesFromSheet(name: string, rows: { n: number; cells: string[] }[]): RawTable[] {
  const out: RawTable[] = []
  let block: { n: number; cells: string[] }[] = []
  const flush = () => {
    const filled = block
    block = []
    const head = filled.findIndex((r) => headerLike(r.cells.map(cell)))
    if (head < 0 || filled.length - head < 2) return
    const body = filled.slice(head + 1)
    const t = tidy({ locator: `${name} (rows ${filled[head]!.n}–${body.at(-1)!.n})`, title: name, header: filled[head]!.cells, rows: body.map((r) => r.cells) })
    if (t) out.push(t)
  }
  for (const r of rows) {
    if (!r.cells.some((c) => c.trim())) { flush(); continue }
    if (block.length && r.n > block.at(-1)!.n + 1) flush() // (an Excel file leaves empty rows out altogether: a gap in the row numbers is an empty row)
    block.push(r)
  }
  flush()
  return out
}

/**
 * Tables written as "a | b | c" lines (our own text form of Word tables and spreadsheet rows, and how the picture reader writes a table it sees): runs of at least two
 * consecutive lines with the same number of cells. `locator` names where the text came from.
 */
export function tablesFromPipes(text: string, locator: string, title = locator): RawTable[] {
  const out: RawTable[] = []
  let run: string[][] = []
  const flush = () => {
    if (run.length >= 2) {
      const t = tidy({ locator, title, header: run[0]!, rows: run.slice(1) })
      if (t) out.push(t)
    }
    run = []
  }
  for (const raw of text.split('\n')) {
    const line = raw.trim().replace(/^\||\|$/g, '').trim()
    if (!line.includes(' | ') && !/^\S+\s*\|\s*\S/.test(line)) { flush(); continue }
    if (/^[-:|\s]+$/.test(line)) continue // a Markdown rule line under a header
    const cells = line.split('|').map((c) => c.trim())
    if (run.length && cells.length !== run[0]!.length) { if (cells.length < run[0]!.length) { while (cells.length < run[0]!.length) cells.push('') } else { flush() } }
    run.push(cells)
  }
  flush()
  return out.map((t, i, all) => (all.length === 1 ? { ...t, locator } : { ...t, locator: `${locator} — table ${i + 1}` }))
}

type El = { tagName: string; children: ArrayLike<El>; textContent: string | null; querySelectorAll(sel: string): ArrayLike<El>; getAttribute?(n: string): string | null; previousElementSibling?: El | null; parentElement?: El | null }

/** the nearest heading above an element (its earlier siblings, then its parents' earlier siblings): what a table without a caption is about ("2024 list", "Revenue by region") */
function headingBefore(el: El): string {
  let cur: El | null | undefined = el, steps = 0
  while (cur && steps++ < 200) {
    let sib: El | null | undefined = cur.previousElementSibling
    while (sib && steps++ < 200) {
      if (/^h[1-4]$/i.test(sib.tagName)) return cell(sib.textContent ?? '')
      const inner = Array.from(sib.querySelectorAll('h1,h2,h3,h4'))
      if (inner.length) return cell(inner[inner.length - 1]!.textContent ?? '')
      sib = sib.previousElementSibling
    }
    cur = cur.parentElement
  }
  return ''
}

/**
 * HTML <table>s → tables (web pages: run on the main content Readability kept, so menus and adverts are not read). A table inside another table (a page laid out with
 * tables) is skipped, and so is a menu of links laid out as a table; a first row that is one title across the table names it; the header is the next row; a table
 * without a caption or title row is named by the heading above it. Merged header cells (colspan) are repeated across their columns so every column keeps its name.
 */
export function tablesFromHtml(root: El, where = 'table'): RawTable[] {
  const out: RawTable[] = []
  const tables = Array.from(root.querySelectorAll('table'))
  tables.forEach((tb) => {
    if (Array.from(tb.querySelectorAll('table')).length) return // a layout table holding others
    let caption = cell(tb.querySelectorAll('caption')[0]?.textContent ?? '')
    let cells = 0, linkOnly = 0
    const rows = Array.from(tb.querySelectorAll('tr')).map((tr) => Array.from(tr.children).filter((c) => /^(td|th)$/i.test(c.tagName)).flatMap((c) => {
      const span = Math.min(20, Math.max(1, Number(c.getAttribute?.('colspan') ?? 1) || 1))
      const text = cell(c.textContent ?? '')
      if (text) { cells++; const links = Array.from(c.querySelectorAll('a')); if (links.length && cell(links.map((a) => a.textContent ?? '').join(' ')) === text) linkOnly++ }
      return Array.from({ length: span }, () => text)
    })).filter((r) => r.some(Boolean))
    if (cells && linkOnly / cells >= 0.8) return // a menu of links laid out as a table, not data
    // a first row that is one title across the whole table ("Monthly sales figures") names the table; the column names are in the row under it
    while (rows.length > 2 && new Set(rows[0]!.filter(Boolean)).size <= 1) { caption = caption || rows[0]!.find(Boolean) || ''; rows.shift() }
    if (rows.length < 2) return
    caption = caption || headingBefore(tb)
    const t = tidy({ locator: `${where} ${out.length + 1}`, title: caption || `${where} ${out.length + 1}`, header: rows[0]!, rows: rows.slice(1) })
    if (t) out.push(t)
  })
  return out
}

// ─── PowerPoint: tables (a:tbl) and the figures cached in native charts ─────────────────────────────

const XML_ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }
const dec = (s: string) => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, e: string) => (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : (XML_ENT[e.toLowerCase()] ?? '')))
const runs = (xml: string) => [...xml.matchAll(/<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/g)].map((m) => dec(m[1]!)).join(' ')

/** The tables drawn on one slide (a:tbl): each row's cells, merged cells read as empty (hMerge/vMerge carry no text). */
export function tablesFromSlideXml(xml: string, slide: number): RawTable[] {
  const out: RawTable[] = []
  for (const tb of xml.matchAll(/<a:tbl>([\s\S]*?)<\/a:tbl>/g)) {
    const rows = [...tb[1]!.matchAll(/<a:tr\b[^>]*>([\s\S]*?)<\/a:tr>/g)].map((tr) => [...tr[1]!.matchAll(/<a:tc\b[^>]*?(?:\/>|>([\s\S]*?)<\/a:tc>)/g)].map((tc) => cell(runs(tc[1] ?? ''))))
    if (rows.length < 2) continue
    const t = tidy({ locator: `slide ${slide}`, title: `slide ${slide} table`, header: rows[0]!, rows: rows.slice(1) })
    if (t) out.push(t)
  }
  return out.map((t, i, all) => (all.length > 1 ? { ...t, locator: `slide ${slide} — table ${i + 1}` } : t))
}

/**
 * The figures a native chart keeps in its own XML (the cached categories and values PowerPoint draws from) → a table: the categories down the first column, a column per
 * series. A figure missing from the cache stays empty (never 0). The chart's title names the table when it has one.
 */
export function tableFromChartXml(xml: string, slide: number): RawTable | null {
  const plot = /<c:plotArea>([\s\S]*?)<\/c:plotArea>/.exec(xml)?.[1]
  if (!plot) return null
  const sers = [...plot.matchAll(/<c:ser>([\s\S]*?)<\/c:ser>/g)].map((m) => m[1]!).slice(0, 59)
  if (!sers.length) return null
  const pts = (x: string | undefined) => (x ? [...x.matchAll(/<c:pt idx="(\d+)"[^>]*>\s*<c:v>([\s\S]*?)<\/c:v>/g)].map((m) => ({ i: Number(m[1]), v: dec(m[2]!).trim() })) : [])
  const part = (s: string, tag: string) => new RegExp(`<c:${tag}>([\\s\\S]*?)</c:${tag}>`).exec(s)?.[1]
  const cats = pts(part(sers[0]!, 'cat') ?? part(sers[0]!, 'xVal'))
  const count = Math.max(cats.reduce((m, p) => Math.max(m, p.i + 1), 0), ...sers.map((s) => pts(part(s, 'val') ?? part(s, 'yVal')).reduce((m, p) => Math.max(m, p.i + 1), 0)))
  if (!count) return null
  const label = Array.from({ length: count }, (_, i) => cats.find((p) => p.i === i)?.v ?? String(i + 1))
  const names = sers.map((s, k) => cell(dec(/<c:tx>[\s\S]*?<c:v>([\s\S]*?)<\/c:v>/.exec(s)?.[1] ?? '') || `Series ${k + 1}`))
  const cols = sers.map((s) => { const p = pts(part(s, 'val') ?? part(s, 'yVal')); return Array.from({ length: count }, (_, i) => p.find((x) => x.i === i)?.v ?? '') })
  const title = cell(runs(/<c:title>([\s\S]*?)<\/c:title>/.exec(xml)?.[1] ?? ''))
  return tidy({ locator: `slide ${slide} (chart)`, title: title || `slide ${slide} chart`, header: [/<c:xVal>/.test(sers[0]!) ? 'X' : 'Category', ...names], rows: label.map((l, i) => [l, ...cols.map((c) => c[i]!)]) })
}

/** A table as plain text for writers and figure checks: its name, then " | " rows (the same form the readers use for sheets). */
export const tableText = (t: RawTable) => [t.title, t.header.join(' | '), ...t.rows.map((r) => r.join(' | '))].join('\n')
