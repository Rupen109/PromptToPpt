import { useEffect, useState } from 'react'
import type { CustomerListView, CustomerRowView } from '@prompttoppt/api-client'
import { gapKey, personalise, type Gap, type PersonaliseProblem } from '@prompttoppt/deck-edit'
import type { Presentation } from '@prompttoppt/validation'

/** the column that most likely names the customer: one called company, customer or client, else a name, else the first */
export function nameColumnOf(columns: readonly string[]): string {
  const find = (re: RegExp) => columns.find((c) => re.test(c))
  return find(/\b(compan(y|ies)|customer|client|account|organi[sz]ation|business|school|firm)\b(?!.*\b(id|no|number|email|phone|city|address)\b)/i) ?? find(/\bname\b/i) ?? columns[0]!
}
export const nameOf = (list: Pick<CustomerListView, 'columns' | 'nameColumn'>, row: Pick<CustomerRowView, 'values'>, i: number) => row.values[list.columns.indexOf(list.nameColumn)] || `Customer ${i + 1}`

/** a CSV that Excel opens in any language (the mark at the start says UTF-8); a cell that would be read as a formula is kept as text */
export function csvOf(rows: readonly (readonly string[])[]): string {
  const cell = (s: string) => { const t = /^(=|@|[+-](?!\d))/.test(s) ? `'${s}` : s; return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t }
  return `\ufeff${rows.map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`
}
/** a list to fill in: a column for each gap of the deck, or the usual ones */
export const sampleList = (gaps: readonly Gap[]) => { const cols = gaps.length ? gaps.map((g) => g.name) : ['Company', 'Contact name', 'Price']; return csvOf([cols, cols.map((c) => (gapKey(c) === 'company' ? 'Acme Ltd' : gapKey(c) === 'contactname' ? 'Priya Shah' : gapKey(c) === 'price' ? '$1,200' : `Your ${c.toLowerCase()}`))]) }

export const PROBLEM: Record<PersonaliseProblem['kind'], (p: PersonaliseProblem) => string> = {
  empty: (p) => `${p.gap} is empty${where(p)}`,
  unmatched: (p) => `{${p.gap}} has no column${where(p)}`,
  too_long: (p) => `${p.gap} is too long to fit${where(p)}`,
}
const where = (p: PersonaliseProblem) => (p.slide === 0 ? ' (title)' : ` (slide ${p.slide})`)

/** What is wrong for each customer, worked out a few at a time so a long list never freezes the page; null = not looked at yet. */
export function useProblems(doc: Presentation, list: CustomerListView): Map<string, PersonaliseProblem[]> {
  const [out, setOut] = useState<{ of: unknown[]; found: Map<string, PersonaliseProblem[]> }>({ of: [], found: new Map() })
  const { rows, columns, mapping } = list
  useEffect(() => {
    let i = 0, timer = 0
    const found = new Map<string, PersonaliseProblem[]>()
    const step = () => {
      const until = performance.now() + 12
      while (i < rows.length && performance.now() < until) { const r = rows[i++]!; found.set(r.id, personalise(doc, columns, r.values, mapping).problems) }
      if (i >= rows.length) setOut({ of: [doc, rows, mapping], found })
      else timer = window.setTimeout(step)
    }
    timer = window.setTimeout(step)
    return () => window.clearTimeout(timer)
  }, [doc, rows, columns, mapping])
  return out.found
}
