/**
 * Reading figures from table cells: ONE rule for the source readers, the dataset builder and the checks (docs/AI_DATA_VISUALS.md).
 * A cell is a figure only when it plainly is one: "1,150", "$1,150.50", "(1,200)" (accounting negative), "−5", "12%", "3.5 bn", "120 people". Ambiguous text is NOT
 * guessed: "12,5" (a decimal comma or a typo?) is not a figure, nor is "Q1", "about 40" or "40-50". The value is never scaled: "3.5 bn" is 3.5 with the unit "bn".
 */
import type { DatasetColumn } from './presentation'

export interface Figure { value: number; unit?: string }

const SYMBOLS: Record<string, string> = { $: 'USD', US$: 'USD', '€': 'EUR', '£': 'GBP', '₹': 'INR', '¥': 'JPY', Rs: 'INR', 'Rs.': 'INR', A$: 'AUD', C$: 'CAD' }
const CODES = /^(USD|EUR|GBP|INR|JPY|CNY|AUD|CAD|CHF|SGD|AED|SAR|ZAR|BRL|MXN|KRW|HKD|NZD|SEK|NOK|DKK)$/
const PREFIX = /^(US\$|A\$|C\$|Rs\.?|[$€£₹¥]|USD|EUR|GBP|INR|JPY|CNY|AUD|CAD|CHF|SGD|AED)\s?/
/** a cell that says "no figure here" (shown as a gap, never as 0) */
export const MISSING_CELL = /^(?:|-|—|–|n\/?a|na|null|none|nil|\.{1,3}|\?)$/i

/** The figure in a cell, or null when the cell is not plainly one number (see the file's note). */
export function parseFigure(raw: string): Figure | null {
  let t = raw.trim().replace(/ /g, ' ').replace(/[−‒–]/g, '-')
  t = t.replace(/^(?:[~≈∼]|c\.|approx\.?)\s*/i, '') // "~₹130 crores": an approximate figure is still the figure
  if (!t || t.length > 40) return null
  let negative = false
  if (/^\(.*\)$/.test(t)) { negative = true; t = t.slice(1, -1).trim() }
  if (/^[-+]/.test(t)) { negative = negative !== (t[0] === '-'); t = t.slice(1).trim() }
  let unit: string | undefined
  const pre = PREFIX.exec(t)
  if (pre) { unit = SYMBOLS[pre[1]!] ?? pre[1]!.toUpperCase(); t = t.slice(pre[0].length) }
  if (/^[-+]/.test(t)) { negative = negative !== (t[0] === '-'); t = t.slice(1).trim() } // "$-5"
  const m = /^(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?\s*(%|[A-Za-z]{1,12}\.?|[$€£₹¥])?$/.exec(t)
  if (!m) return null
  const value = Number(m[1]!.replace(/,/g, '') + (m[2] ?? ''))
  if (!Number.isFinite(value)) return null
  const suffix = m[3]?.replace(/\.$/, '')
  if (suffix) {
    if (unit && suffix !== '%') unit = `${unit} ${suffix}` // "$3.5 bn" → "USD bn"
    else unit = SYMBOLS[suffix] ?? (CODES.test(suffix.toUpperCase()) && suffix.length === 3 ? suffix.toUpperCase() : suffix)
  }
  return { value: negative ? -value : value, ...(unit ? { unit } : {}) }
}

const DATEISH = [
  /^(19|20)\d{2}$/, // 2024
  /^(FY|CY|H[12]|Q[1-4])\s?'?(19|20)?\d{2}$/i, // FY24, Q1 2024, H1'25
  /^Q[1-4]$/i, /^H[12]$/i, // Q1 (with the year elsewhere)
  /^(19|20)\d{2}[-/.](0?[1-9]|1[0-2])([-/.](0?[1-9]|[12]\d|3[01]))?$/, // 2024-01, 2024-01-15
  /^(0?[1-9]|[12]\d|3[01])[-/.](0?[1-9]|1[0-2])[-/.](19|20)?\d{2}$/, // 15/01/2024
  /^(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?(\s+'?(19|20)?\d{2})?$/i, // Jan, January 2024, Jan '24
  /^(19|20)\d{2}\s*[-–/]\s*(19|20)?\d{2}$/, // 2023-24, 2023/2024
  /^(19|20)\d{2}\s+(Q[1-4]|H[12])$/i, // 2024 Q1
]
/** A cell that names a time: a year, a quarter, a month, a date or a fiscal period. */
export const isDateish = (raw: string) => DATEISH.some((r) => r.test(raw.trim()))

/** the unit a column's name gives ("Revenue ($m)", "Share [%]", "Sales in €bn", "Growth %"), or undefined */
export function unitFromHeader(name: string): string | undefined {
  const b = /[([]\s*([^)\]]{1,24}?)\s*[)\]]\s*$/.exec(name)
  const tail = b?.[1] ?? /\b(?:in|en)\s+([$€£₹¥]?\s?[A-Za-z]{0,10}[$€£₹¥%]?)\s*$/i.exec(name)?.[1] ?? (/%\s*$/.test(name) ? '%' : undefined)
  if (!tail) return undefined
  const t = tail.trim()
  const sym = /^([$€£₹¥])\s?(.*)$/.exec(t)
  if (sym) return [SYMBOLS[sym[1]!], sym[2]!.trim()].filter(Boolean).join(' ')
  return t
}

/**
 * What each column of a table holds: `date` when every filled cell names a time (a column of years is a time axis, not figures to add up), `number` when every filled cell is a
 * figure (cells that say "no figure" are gaps), else `text` — one cell of words in a column of figures makes it text, so no figure is ever guessed. A number column's unit comes from its name, else from its cells when they all agree.
 */
export function profileColumns(header: readonly string[], rows: readonly (readonly string[])[]): DatasetColumn[] {
  return header.map((h, c) => {
    const name = (h.trim() || `Column ${c + 1}`).slice(0, 80)
    const cells = rows.map((r) => (r[c] ?? '').trim())
    const filled = cells.filter((x) => !MISSING_CELL.test(x))
    if (!filled.length) return { name, kind: 'text' as const }
    if (filled.every(isDateish) && (filled.some((x) => !/^\d+$/.test(x)) || /year|fy|period|date|month|quarter/i.test(name) || c === 0)) return { name, kind: 'date' as const }
    const figs = filled.map(parseFigure)
    const ok = figs.filter((f): f is Figure => !!f)
    if (ok.length && ok.length === filled.length) {
      const units = [...new Set(ok.map((f) => f.unit ?? ''))]
      const unit = unitFromHeader(name) ?? (units.length === 1 && units[0] ? units[0] : undefined)
      return { name, kind: 'number' as const, ...(unit ? { unit: unit.slice(0, 24) } : {}) }
    }
    return { name, kind: 'text' as const }
  })
}

/** A cell as a dataset value: a number in a number column (null when it says "no figure" or is not a figure), the text otherwise. */
export function cellValue(raw: string, column: Pick<DatasetColumn, 'kind'>): number | string | null {
  const t = raw.trim()
  if (column.kind !== 'number') return t || null
  if (MISSING_CELL.test(t)) return null
  return parseFigure(t)?.value ?? null
}
