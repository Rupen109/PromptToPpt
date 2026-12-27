import { z } from 'zod'
import { CHART_TYPES, canHighlight, canThreeD, cellValue, chartTypeProblem, isDateish, parseFigure, profileColumns, type Dataset, type DatasetColumn, type SlideContent, type SlideElement, type Theme } from '@prompttoppt/validation'
import type { ElementChange } from '@prompttoppt/validation'
import { DATA_TOGETHER, dataFitsTogether, planDataOnSlide, planShowAs } from '@prompttoppt/theme'
import { slideContentSchema } from '@prompttoppt/validation'
import { tablesFromPipes, tableText } from '../../sources/tables.ts'
import { COLOUR_NAMES } from '../resolve.ts'
import { VALUES } from '../understand.ts'
import { numberOf } from '../state.ts'
import { figuresInTextNotIn } from '../../generation/policy.ts'
import type { Capability, DataTable, Passage, RunCtx, Step } from './types.ts'

/**
 * A chart, a table or figure cards made FROM DATA (docs/AI_DATA_VISUALS.md, stages D3–D4). The model never types a figure here:
 *  1. FIND (code): every table of figures within reach: tables the person typed or listed in the message, the deck's own tables and charts, the tables of attached files and
 *     linked pages (read by code: sources/tables.ts).
 *  2. CHOOSE (one cheap model call): WHICH table, which rows and columns, which way round. It sees the tables' names, columns and row names, and answers with names only.
 *  3. BUILD (code): the dataset from the cells themselves, checked (a gap is a gap, never 0; units kept apart), then the chart type (the person's, when the data allows it), the
 *     figure cards, the table, and the slides: a chart and a small table share one slide, a big table gets its own slide after it (never everything squeezed onto one).
 *  4. SAY what could not be done plainly: no table found, the figures asked for are not in it ("the reports have revenue but no profit"), a 3D chart not available yet.
 */
export type V = z.infer<typeof VALUES.visual>
const TOTAL_ROW = /^(?:grand\s+)?(?:total|sum|overall|all)\b|\(total\)|\btotal\s*$/i
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim()

/** what the choosing call answers: names only (of a table, of its columns and rows), never a figure */
/** forgiving of how a small model shapes its answer: a list (the first entry), the table as an object (its id), no title (the table's own) — the NAMES inside are still checked by code */
const asChoice = (v: unknown) => (Array.isArray(v) ? v[0] : v)
const asId = (v: unknown) => (v && typeof v === 'object' ? ((v as { id?: unknown; table?: unknown }).id ?? (v as { table?: unknown }).table) : v)
export const pickOutput = z.preprocess(asChoice, z.object({
  table: z.preprocess(asId, z.string().max(60)),
  /** the figures the person asked for are not in any table: what is missing, in plain words */
  missing: z.string().max(240).optional(),
  /** "rows": each row is one item on the chart (a company, a region); "columns": each column is one item (months or years across the top) */
  items: z.enum(['rows', 'columns']).default('rows'),
  /** the column whose cells name the rows */
  label: z.string().max(80).optional(),
  /** items "rows": the columns to chart; items "columns": the rows (by their name) to chart */
  series: z.array(z.string().max(80)).max(6).default([]),
  /** keep only these items (row names, or column names when items is "columns"); absent = all */
  only: z.array(z.string().max(80)).max(24).optional(),
  /** the table on the slide: the same figures as the chart, or the whole table as it is in the source */
  tableView: z.enum(['same', 'full']).default('same'),
  title: z.string().trim().max(90).default(''),
  /** one short line saying what the figures show, using only figures that are in the table */
  intro: z.string().trim().max(160).optional(),
  /** the figures are spread over SEVERAL tables (several reports, files, sheets): one part per table, joined into one dataset by code (buildCombined) */
  combine: z.array(z.object({
    table: z.preprocess(asId, z.string().max(60)),
    items: z.enum(['rows', 'columns']).default('rows'),
    label: z.string().max(80).optional(),
    series: z.array(z.string().max(80)).max(6).default([]),
    only: z.array(z.string().max(80)).max(24).optional(),
    /** what each of this table's series is called in the joined chart: the same name = the same measure continuing across tables */
    as: z.array(z.string().max(60)).max(6).optional(),
  })).max(6).optional(),
  /** where the sources give different figures for the same thing: the table the person said to use */
  prefer: z.preprocess(asId, z.string().max(60)).optional(),
  /** the person's DESIGN WISHES for the chart, read from their words: the colours they named, as hex, in order; a bar to highlight (the highest or lowest, worked out by code) */
  colors: z.array(z.string().regex(/^#[0-9a-fA-F]{6}$/)).max(6).optional().catch(undefined),
  highlight: z.enum(['highest', 'lowest']).optional().catch(undefined),
  /** the items the person NAMED to highlight ("highlight March"): matched to the chart's own items by code; a name that is not there is said */
  highlightItems: z.array(z.string().max(80)).max(6).optional().catch(undefined),
}))
type Choice = z.infer<typeof pickOutput>

const PICK_RULES = `You choose the data for a chart or table the person asked for. input.request is what they want; input.tables are the tables found (in their own words: names, columns with
their kind and unit, the names of their rows, a few sample rows). Choose names ONLY: never write a figure.
- table: the id of the ONE table that holds what they asked for. If none of the tables holds the figures they asked for (they ask for profit and the tables have only revenue), answer
  table "none" and say in missing what is missing, plainly ("profit figures: the tables have revenue only").
- items: "rows" when each ROW is one thing to show (a company, a model, a region) and the figures to show are in columns; "columns" when the things to show run ACROSS the top (months,
  years, quarters as column names) and the person wants them along the chart's axis (monthly / yearly trends).
- label: the column whose cells name the rows (usually the first one).
- series: items "rows" = the column names to chart (1-4, the ones the request is about); items "columns" = the NAMES OF THE ROWS to chart (1-4: the total row for "total sales", or
  the rows they name). Exactly as written in the table.
- only: the items to keep when they ask for some (top five, these companies, the last 6 months), else leave it out.
- tableView: "full" when they ask for the table as it is / all the data / the exact table, else "same".
- title: a short slide title in the deck's language. intro: one short line, only figures that are in the table, or leave it out.
- combine: ONLY when the figures asked for are spread over DIFFERENT tables (several reports, files, sheets or companies, each in its own table) and the request compares or joins
  them. Then table is "combine" and combine lists one entry per table (2-6): {"table", "items", "label", "series", "only", "as"}, with the same meaning as above inside that table.
  "as" names each of its series in the joined chart: the SAME name for the same measure continuing across tables (a company's report per year: ["Revenue"] in each), DIFFERENT
  names for different things (one per company: ["Acme"], ["Beta"]). Never combine when one table already holds everything.
- prefer: when the person said which source to use where the sources disagree, that table's id.
- colors: ONLY when the person names colours for the chart, as hex in their order ("blue and purple" → ["#2563EB","#7C3AED"]). highlight: "highest" or "lowest" when they ask to
  highlight or emphasise the top or bottom figure. highlightItems: the NAMES of the items when they name which to highlight ("highlight March" → ["March"]), exactly as
  the person or the table writes them (then leave highlight out). A name is ALWAYS a highlightItems entry, even when no such item is in the table ("highlight April" → ["April"]): code
  then says it is not there. highlight is ONLY for the top or bottom figure by value ("the highest", "the best", "the smallest"), never for a name. Leave all three out otherwise.
- input.problems, when present, lists what was wrong with your previous answer: fix exactly that.
Answer with ONE JSON object, for example {"table":"t2","items":"rows","label":"Region","series":["Q4"],"only":["North","South"],"tableView":"same","title":"Q4 sales by region"} or {"items":"columns","table":"t1","label":"Model Name","series":["Tata Nexon","Tata Punch"],"tableView":"same","title":"Nexon and Punch by month"} or {"table":"none","missing":"profit figures: the tables have revenue only","title":"Profit"} or {"table":"combine","combine":[{"table":"t1","items":"rows","label":"Year","series":["Revenue"],"as":["Acme"]},{"table":"t2","items":"rows","label":"Year","series":["Revenue (USD m)"],"as":["Beta"]}],"title":"Revenue: Acme and Beta"}.`

// (a comma belongs to a number only when digits follow it, "1,250": "…Mar 210, and highlight March" once read "210," as a broken number and dropped March, 2026-12-21)
const PAIR = /((?:19|20)\d{2}|[A-Za-z\u00C0-\u024F][\w\u00C0-\u024F &'./-]{0,40}?)\s*(?:[:=–-]\s*)?(\(?[$€£₹]?\s?-?\d+(?:,\d+)*(?:\.\d+)?\s?%?\)?)(?=\s*(?:[,;.!?\n)(]|and\b|$))/g
/** "label value" pairs in a piece of text (a label is words, or a year: "2022 100") */
function pairsIn(text: string): [string, string][] {
  const pairs: [string, string][] = []
  for (const m of text.matchAll(PAIR)) {
    let label = m[1]!.replace(/^(?:and|or|then|with)\s+/i, '').trim()
    const year = /(?:^|\s)((?:19|20)\d{2})$/.exec(label)
    if (year) label = year[1]! // "… revenue 2022 100": the item is the year, not the words before it
    // an item is never a linking word, nor ends with one ("…was 120 in" before "2023" is a sentence, not an item: such text is read as text instead)
    if (!label || /(^|\s)(in|on|at|by|of|to|for|from|with|is|was|were|are|be|been|and|or|the|a|an|than|about|around|over|under)$/i.test(label) || /^(slide|page|step|after|before|top|last|first)s?$/i.test(label) || /\b(slide|page)s?$/i.test(label) || !parseFigure(m[2]!)) continue
    pairs.push([label, m[2]!.trim()])
  }
  return pairs
}
/**
 * Figures a person typed, as a table, read by code: "Q1 40, Q2 60, Q3 80 and Q4 100" (one series), "2022 100, 2023 150" (years as items), and several series written one after another
 * ("Shop A Jan 10, Feb 14; Shop B Jan 8, Feb 9": each part names its series before its first item, and the parts share the same items).
 */
/** where the chart goes is no part of its figures ("…Mar 120 after slide 5": the 120 was lost, and a chart of two months called done, 2026-12-24) */
const PLACE_OF_IT = /\s+(?:(?:right|just)\s+)?(?:after|before|at|on|onto|to|in|into|under|below|above)\s+(?:(?:a|an|the|this|that|my|our|new|next)\s+)*(?:(?:first|last|second|third|current|title|closing)\s+)?(?:slides?|page|deck|presentation|end)\b(?:\s*(?:no\.?|number|#)?\s*\d{1,3})?/gi
export function pairsFromMessage(message: string): DataTable | null {
  const text = message.replace(PLACE_OF_IT, ', ')
  const parts = text.split(/[;\n]+/).map((p) => ({ p, pairs: pairsIn(p) })).filter((x) => x.pairs.length >= 2)
  if (parts.length >= 2) {
    // the series' name is what comes before the first item in each part ("Shop A Jan" → "Shop A" + "Jan"), when the items after it repeat across the parts
    const split = parts.map(({ pairs }) => { const words = pairs[0]![0].split(/\s+/); const first = words.at(-1)!; return { name: words.slice(0, -1).join(' ').replace(/^.*[:,]\s*/, '').trim(), items: [first, ...pairs.slice(1).map((x) => x[0])], values: pairs.map((x) => x[1]) } })
    const items = split[0]!.items
    if (split.every((x) => x.name && x.items.join('|').toLowerCase() === items.join('|').toLowerCase())) {
      const header = ['Item', ...split.map((x) => x.name)]
      const rows = items.map((it, k) => [it, ...split.map((x) => x.values[k]!)])
      return { id: 'message', title: 'Figures in your message', where: 'your message', header, rows, columns: profileColumns(header, rows), origin: 'message', locator: 'your message' }
    }
  }
  const pairs = pairsIn(text)
  if (pairs.length < 2) return null
  // every figure after the colon is in the table, or this is not a reading of it (the words are then read as text instead)
  const typed = (s: string) => (s.match(/\d+(?:[.,]\d+)*/g) ?? []), data = text.slice(text.indexOf(':') + 1)
  if (text.includes(':') && typed(data).length > pairs.reduce((n, p) => n + typed(p.join(' ')).length, 0)) return null
  const header = ['Item', 'Value']
  return { id: 'message', title: 'Figures in your message', where: 'your message', header, rows: pairs, columns: profileColumns(header, pairs), origin: 'message', locator: 'your message' }
}

/**
 * A table typed WITH its column names: "a table with Region, Q1 and Q2: North 10 20, South 15 25" (the names before the colon, one row per label with a figure for every other column).
 * Read by code so the columns are the ones the person wrote; the pairs reader below made "Item / Value" with "Q" and "North 10" as rows when the model chose the typed words (E30, 2026-12-21).
 * Every row must have exactly one figure per figure column, or this is not a grid and null is returned (the other readers then try).
 */
const NUM = /^[-+]?[$€£₹]?\d[\d,]*(?:\.\d+)?%?$/
export function gridFromMessage(text: string): DataTable | null {
  const at = text.indexOf(':')
  if (at < 0) return null
  const left = text.slice(0, at).replace(/^.*?\b(?:with|of|columns?|headers?|headings?|titled|called)\s+(?:the\s+)?(?:columns?\s+|headers?\s+)?/i, '')
  const header = left.split(/\s*(?:,|&|\band\b)\s*/i).map((h) => h.trim()).filter(Boolean)
  if (header.length < 2 || header.length > 6 || header.some((h) => h.length > 24 || NUM.test(h) || h.split(/\s+/).length > 3)) return null
  const rows: string[][] = []
  for (const raw of text.slice(at + 1).replace(/[.\s]+$/, '').split(/\s*[;\n]\s*|,\s+|\s+and\s+(?=[\p{L}])/u)) {
    const tokens = raw.trim().split(/\s+/).filter(Boolean)
    const nums: string[] = []
    while (tokens.length > 1 && NUM.test(tokens.at(-1)!)) nums.unshift(tokens.pop()!)
    if (!tokens.length || nums.length !== header.length - 1) return null
    rows.push([tokens.join(' '), ...nums])
  }
  if (rows.length < 2) return null
  return { id: 'message', title: 'Table in your message', where: 'your message', header, rows, columns: profileColumns(header, rows), origin: 'message', locator: 'your message' }
}

/** the deck's own tables and charts (as tables), and tables typed in the message */
export function deckTables(ctx: Pick<RunCtx, 'virtual' | 'instruction'>): DataTable[] {
  const out: DataTable[] = []
  ctx.virtual.slides.forEach((sl, i) => {
    for (const e of sl.elements) {
      if (e.type === 'table' && e.rows.length) {
        const header = e.header.map(String), rows = e.rows.map((r) => header.map((_, k) => String(r[k] ?? '')))
        out.push({ id: `slide${i + 1}-${e.id}`, title: `Table on slide ${i + 1}`, where: `slide ${i + 1}`, header, rows, columns: profileColumns(header, rows), origin: 'slide', locator: `slide ${i + 1}` })
      }
      if (e.type === 'chart' && !e.placeholder) {
        const header = [e.chartType === 'scatter' ? 'X' : 'Item', ...e.series.map((s) => s.name || 'Series')]
        const rows = e.labels.map((l, k) => [l, ...e.series.map((s) => (s.values[k] === undefined ? '' : String(s.values[k])))])
        out.push({ id: `slide${i + 1}-${e.id}`, title: `Chart on slide ${i + 1}`, where: `slide ${i + 1}`, header, rows, columns: profileColumns(header, rows), origin: 'slide', locator: `slide ${i + 1}` })
      }
    }
  })
  const typed = tablesFromPipes(ctx.instruction, 'your message').map((t, k) => ({ id: `typed${k + 1}`, title: 'Table in your message', where: 'your message', header: t.header, rows: t.rows, columns: profileColumns(t.header, t.rows), origin: 'message' as const, locator: 'your message' }))
  const grid = typed.length ? null : gridFromMessage(ctx.instruction)
  const pairs = typed.length || grid ? null : pairsFromMessage(ctx.instruction)
  return [...typed, ...(grid ? [grid] : []), ...(pairs ? [pairs] : []), ...out]
}

/** a table described for the choosing call: names only, plus a few sample rows (never the whole sheet) */
const describe = (t: DataTable) => ({ id: t.id, title: t.title, where: t.where, columns: t.columns.map((c) => ({ name: c.name, kind: c.kind, ...(c.unit ? { unit: c.unit } : {}) })), rowNames: t.rows.map((r) => r[0] ?? '').slice(0, 40), rows: t.rows.length, sample: t.rows.slice(0, 3) })

/** a name as the model wrote it, matched to the table's own: exactly, then without a unit in brackets ("Revenue" = "Revenue ($m)"), then the ONE name containing it or contained in it */
function matchName(names: readonly string[], name: string | undefined): number {
  if (!name) return -1
  const bare = (x: string) => norm(x.replace(/\s*[([].*?[)\]]\s*/g, ' '))
  const exact = names.findIndex((h) => norm(h) === norm(name))
  if (exact >= 0) return exact
  const b = names.map(bare), want = bare(name)
  const same = b.filter((x) => x === want)
  if (same.length === 1) return b.indexOf(want)
  const near = b.map((x, i) => (x && want && (x.includes(want) || want.includes(x)) ? i : -1)).filter((i) => i >= 0)
  return near.length === 1 ? near[0]! : -1
}
const findCol = (t: DataTable, name: string | undefined) => matchName(t.header, name)
const findRow = (t: DataTable, label: number, name: string) => matchName(t.rows.map((r) => r[label] ?? ''), name)

/** the chart type for these figures when the person named none: a time axis is a line (up to 5 series; bars beyond), shares of 100% a doughnut, long or many names sideways bars, else bars */
export function chooseChart(labels: string[], series: { values: number[] }[], unit?: string): { type: (typeof CHART_TYPES)[number]; horizontal: boolean } {
  if (labels.every(isDateish)) return { type: series.length <= 5 ? 'line' : 'bar', horizontal: false }
  const sum = series[0]!.values.reduce((a, b) => a + b, 0)
  if (series.length === 1 && labels.length <= 8 && unit === '%' && Math.abs(sum - 100) <= 2 && series[0]!.values.every((v) => v >= 0)) return { type: 'doughnut', horizontal: false }
  return { type: 'bar', horizontal: labels.length > 8 || Math.max(...labels.map((l) => l.length)) > 14 }
}

/** what to say about where the figures came from, on the slide */
const sourceNote = (ts: DataTable[]): string | undefined => {
  const named = [...new Set(ts.filter((t) => t.origin !== 'message').map((t) => (t.origin === 'slide' ? `${t.where} of this deck` : t.where)))]
  return named.length ? `${named.length > 1 ? 'Sources' : 'Source'}: ${named.join('; ')}`.slice(0, 200) : undefined
}

interface Built { content: SlideContent[]; dataset: Dataset; notes: string[]; traced: string[] }
type Ask = { text: string; options: { label: string; reply: string }[] }

/** what is taken from ONE table: the items along the chart, the series of figures (null = no figure; `raw` = the cells as written), the table to show, and the label column */
interface Picked {
  labels: string[]
  series: { name: string; values: (number | null)[]; raw: string[]; unit?: string | undefined }[]
  /** the unit of each figure column used (rows: one per series; columns: one per item) */
  units: (string | undefined)[]
  table: { header: string[]; rows: string[][] }
  label: { name: string; kind: DatasetColumn['kind'] }
  notes: string[]
}
type Part = Pick<Choice, 'items' | 'label' | 'series' | 'only'>

/** the rows and columns the choice names, read from the table's own cells; what is wrong instead when a name does not exist or a column has no figures */
function pickFrom(t: DataTable, p: Part): Picked | { problems: string[] } {
  const problems: string[] = []
  const notes: string[] = []
  const label = p.label ? findCol(t, p.label) : Math.max(0, t.columns.findIndex((c) => c.kind !== 'number'))
  if (label < 0) return { problems: [`There is no column "${p.label}" in that table (columns: ${t.header.join(', ')}).`] }
  const numberCols = t.columns.map((c, i) => (c.kind === 'number' ? i : -1)).filter((i) => i >= 0)
  if (p.items === 'rows') {
    const cols = (p.series.length ? p.series : numberCols.slice(0, 1).map((i) => t.header[i]!)).map((n) => ({ n, i: findCol(t, n) }))
    for (const c of cols) if (c.i < 0) problems.push(`There is no column "${c.n}" (columns: ${t.header.join(', ')}).`); else if (t.columns[c.i]!.kind !== 'number') problems.push(`The column "${c.n}" holds no figures.`)
    let rows = t.rows
    if (p.only?.length) { const keep = p.only.map((n) => ({ n, i: findRow(t, label, n) })); for (const k of keep) if (k.i < 0) problems.push(`There is no row "${k.n}".`); rows = keep.filter((k) => k.i >= 0).map((k) => t.rows[k.i]!) }
    else if (rows.length >= 3) { const kept = rows.filter((r) => !TOTAL_ROW.test(r[label] ?? '')); if (kept.length < rows.length) notes.push('The total row is left out of the chart (it would dwarf the others).'); rows = kept }
    if (problems.length) return { problems }
    return {
      labels: rows.map((r) => r[label] ?? ''),
      series: cols.map((c) => ({ name: t.header[c.i]!, values: rows.map((r) => cellValue(r[c.i] ?? '', { kind: 'number' }) as number | null), raw: rows.map((r) => r[c.i] ?? ''), unit: t.columns[c.i]!.unit })),
      units: cols.map((c) => t.columns[c.i]!.unit),
      table: { header: [t.header[label]!, ...cols.map((c) => t.header[c.i]!)], rows: rows.map((r) => [r[label] ?? '', ...cols.map((c) => r[c.i] ?? '')]) },
      label: { name: t.header[label]!, kind: t.columns[label]!.kind },
      notes,
    }
  }
  let cats = numberCols
  if (p.only?.length) { cats = p.only.map((n) => findCol(t, n)); p.only.forEach((n, k) => { if (cats[k]! < 0) problems.push(`There is no column "${n}" (columns: ${t.header.join(', ')}).`) }) }
  const rowsWanted = (p.series.length ? p.series : [t.rows.find((r) => TOTAL_ROW.test(r[label] ?? ''))?.[label] ?? t.rows[0]?.[label] ?? '']).map((n) => ({ n, i: findRow(t, label, n) }))
  for (const r of rowsWanted) if (r.i < 0) problems.push(`There is no row "${r.n}" (rows: ${t.rows.map((x) => x[label]).slice(0, 15).join(', ')}).`)
  if (problems.length) return { problems }
  const labels = cats.map((i) => t.header[i]!)
  const units = cats.map((i) => t.columns[i]!.unit)
  const one = new Set(units.map((u) => u ?? '')).size === 1 ? units[0] : undefined
  return {
    labels,
    series: rowsWanted.map((r) => ({ name: t.rows[r.i]![label] ?? r.n, values: cats.map((i) => cellValue(t.rows[r.i]![i] ?? '', { kind: 'number' }) as number | null), raw: cats.map((i) => t.rows[r.i]![i] ?? ''), unit: one })),
    units,
    table: { header: [t.header[label]!, ...labels], rows: rowsWanted.map((r) => [t.rows[r.i]![label] ?? '', ...cats.map((i) => t.rows[r.i]![i] ?? '')]) },
    label: { name: t.header[label] && norm(t.header[label]!) !== 'category' ? 'Period' : 'Item', kind: labels.every(isDateish) ? 'date' : 'text' },
    notes,
  }
}

/** builds the dataset and the slides from the choice; returns what is wrong with the choice instead when a name does not exist or a column has no figures */
export function build(t: DataTable, p: Choice, v: V, newId: () => string, deckSourceIds: string[]): Built | { problems: string[] } {
  const pk = pickFrom(t, p)
  if ('problems' in pk) return pk
  return render(pk, [t], p, v, newId, deckSourceIds, p.tableView === 'full' ? { header: t.header, rows: t.rows } : undefined)
}

/** the slides, the figure cards and the dataset from figures already picked (from one table, or several combined) */
function render(pk: Picked, srcs: DataTable[], p: Choice, v: V, newId: () => string, deckSourceIds: string[], fullTable?: { header: string[]; rows: string[][] }, extraTraced: string[] = []): Built | { problems: string[] } {
  const notes = [...pk.notes]
  const { labels, series, units } = pk
  if (!labels.length || !series.length) return { problems: ['That choice leaves nothing to show.'] }
  // a figure missing from the source is a gap: those items are left out of the chart (never drawn as 0) and said
  const gaps = labels.map((_, k) => series.some((s) => s.values[k] === null))
  const missingItems = labels.filter((_, k) => gaps[k])
  if (missingItems.length) notes.push(`${missingItems.slice(0, 5).join(', ')} ${missingItems.length === 1 ? 'has' : 'have'} no figure in the source, so ${missingItems.length === 1 ? 'it is' : 'they are'} left out of the chart (not shown as 0).`)
  // a chart shows at most 24 items. Over time (every item is a date or period, oldest first) it is the LATEST 24 that matter; otherwise the first 24. The table and the dataset keep all of them.
  const plotted = labels.filter((_, k) => !gaps[k])
  const latest = plotted.length > 24 && plotted.every((l) => isDateish(l))
  const window24 = <T,>(xs: T[]): T[] => (latest ? xs.slice(-24) : xs.slice(0, 24))
  let cLabels = window24(plotted)
  let cSeries = series.map((s) => ({ name: s.name.slice(0, 60), values: window24(s.values.filter((_, k) => !gaps[k])) as number[] }))
  if (plotted.length > 24) notes.push(`The chart shows the ${latest ? 'latest' : 'first'} 24 of ${plotted.length} items.`)
  // READABLE: a slide chart shows at most 24 bars (items × series) and 4 series. When the series are periods (months across the top: "May 2026 … Oct 2026") the chart turns round:
  // the periods along the axis, one line per item, the biggest items in the latest period; otherwise the first series are kept. The table and the dataset keep everything.
  if (cSeries.length > 4 || (cLabels.length * cSeries.length > 24 && (v.chartType ?? 'bar') === 'bar')) {
    if (cSeries.length >= 3 && cSeries.every((x) => isDateish(x.name)) && !cLabels.every(isDateish)) {
      const latest = cSeries.length - 1
      const top = cLabels.map((l, k) => ({ l, k, last: cSeries[latest]!.values[k]! })).sort((a, b) => b.last - a.last).slice(0, 5)
      const periods = cSeries.map((x) => x.name)
      cSeries = top.map((t) => ({ name: t.l.slice(0, 60), values: cSeries.map((x) => x.values[t.k]!) }))
      cLabels = periods
      if (labels.length > 5) notes.push(`The chart follows the ${top.length} biggest of the ${labels.length} items month by month (by ${periods[latest]}); the table has them all.`)
    } else {
      const keep = Math.max(1, Math.min(4, Math.floor(24 / Math.max(1, cLabels.length))))
      if (cSeries.length > keep) { notes.push(`The chart shows ${keep === 1 ? `"${cSeries[0]!.name}"` : `the first ${keep} of the ${cSeries.length} columns`} so it stays readable; the table has them all.`); cSeries = cSeries.slice(0, keep) }
    }
  }
  const sameUnit = new Set(units.map((u) => u ?? '')).size <= 1
  if (!sameUnit) notes.push(`The figures use different units (${[...new Set(units.filter(Boolean))].join(', ')}): read the chart with the table beside it.`)
  const unit = sameUnit ? units[0] : undefined

  // the chart type: the person's, when the figures allow it
  const auto = cLabels.length ? chooseChart(cLabels, cSeries, unit) : { type: 'bar' as const, horizontal: false }
  let chartType = v.chartType ?? auto.type
  // a highlight colours BARS (chart-style.ts canHighlight): months would be a line, but when a highlight is asked and no type was named, the chart is bars so the highlight can show (2026-12-21: "…Mar 210, and highlight March" gave a line and no highlight)
  if (v.chartType === undefined && chartType === 'line' && cSeries.length === 1 && (v.highlight || p.highlight || p.highlightItems?.length)) { chartType = 'bar'; notes.push('A highlight shows on bars, so this is a bar chart.') }
  const why = cLabels.length ? chartTypeProblem({ labels: cLabels, series: cSeries }, chartType) : null
  if (why) { notes.push(`A ${chartType} chart does not fit these figures (${why}), so it is a ${auto.type} chart.`); chartType = auto.type }
  // a TRUE 3D chart where the type allows it (chart-style.ts canThreeD: upright columns, a pie); else flat, and said why. Long names made the bars sideways by themselves: 3D columns stand upright.
  let horizontal = chartType === 'bar' && (v.horizontal ?? auto.horizontal)
  if (v.threeD && chartType === 'bar' && v.horizontal === undefined) horizontal = false
  const threeDNow = !!v.threeD && canThreeD({ chartType, horizontal })
  if (v.threeD && !threeDNow) notes.push(`3D is for columns and pies, so this is a flat ${chartType === 'bar' ? 'sideways bar' : chartType} chart with the same figures.`)

  const wantChart = v.make.includes('chart') && cLabels.length > 0
  const wantTable = v.make.includes('table')
  const shown = fullTable ?? pk.table
  const tHeader = shown.header.slice(0, 8)
  const tRows = shown.rows.slice(0, 16).map((r) => tHeader.map((_, k) => (r[k] ?? '').slice(0, 80)))
  if (shown.header.length > 8) notes.push(`The table shows the first 8 of its ${shown.header.length} columns.`)
  if (shown.rows.length > 16) notes.push(`The table shows the first 16 of its ${shown.rows.length} rows.`)

  // figure cards: figures straight from the dataset (the latest, the change from the one before, the highest), worked out by code
  const traced: string[] = [...srcs.map((t) => tableText({ locator: t.locator, title: t.title, header: t.header, rows: t.rows })), ...extraTraced]
  const kpis: { value: string; label: string }[] = []
  if (v.make.includes('kpis') && cLabels.length) {
    const s0 = cSeries[0]!, n = s0.values.length
    const fmt = (x: number) => x.toLocaleString('en-US', { maximumFractionDigits: 2 })
    const sfx = unit === '%' ? '%' : ''
    if (cLabels.every(isDateish)) {
      kpis.push({ value: `${fmt(s0.values[n - 1]!)}${sfx}`, label: `${s0.name}, ${cLabels[n - 1]}` })
      if (n >= 2 && s0.values[n - 2]) { const ch = ((s0.values[n - 1]! - s0.values[n - 2]!) / Math.abs(s0.values[n - 2]!)) * 100; kpis.push({ value: `${ch >= 0 ? '+' : ''}${ch.toFixed(1)}%`, label: `Change from ${cLabels[n - 2]}` }) }
    }
    const hi = s0.values.indexOf(Math.max(...s0.values))
    kpis.push({ value: cLabels[hi]!.slice(0, 20), label: `Highest ${s0.name}${cLabels.every(isDateish) ? '' : ` (${fmt(s0.values[hi]!)}${sfx})`}`.slice(0, 60) })
    if (!cLabels.every(isDateish) && n >= 2 && sameUnit && unit !== '%') kpis.push({ value: `${fmt(s0.values.reduce((a, b) => a + b, 0))}`, label: `Total ${s0.name}`.slice(0, 60) })
    traced.push(kpis.map((k) => `${k.value} ${k.label}`).join('\n'))
  }

  // the intro may only use figures that are in the table (or the cards worked out from it)
  const corpus = traced.join('\n').replace(/(\d),(\d{3})/g, '$1$2')
  const intro = p.intro && (p.intro.match(/\d[\d,.]*/g) ?? []).every((x) => corpus.includes(x.replace(/,/g, '').replace(/\.$/, ''))) ? p.intro : undefined
  const unitWord = unit && unit !== '%' && !p.title.toLowerCase().includes(unit.toLowerCase()) ? ` (${unit})` : ''
  const title = `${p.title}${unitWord}`.slice(0, 90)
  const note = sourceNote(srcs)
  const datasetId = newId()
  const chart = wantChart ? { chartType, labels: cLabels.map((l) => l.slice(0, 40)), series: cSeries, ...(unit === '%' ? { unit: '%' } : {}), ...(horizontal ? { horizontal: true } : {}), ...(threeDNow ? { threeD: true } : {}) } : undefined
  const table = wantTable ? { header: tHeader.map((h) => h.slice(0, 60)), rows: tRows } : undefined
  const one = { layout: 'data' as const, title, ...(intro ? { intro } : {}), ...(kpis.length ? { kpis: kpis.slice(0, 4) } : {}), ...(note ? { note } : {}), datasetId, speakerNotes: '', sources: [] }
  const contents: unknown[] = []
  if (chart && table && !dataFitsTogether({ chart, table })) {
    contents.push({ ...one, chart })
    contents.push({ layout: 'data', title: `${title.slice(0, 70)}: the figures`, table, ...(note ? { note } : {}), datasetId, speakerNotes: '', sources: [] })
    notes.push(`The table has ${table.rows.length} rows and ${table.header.length} columns, more than fit readably beside a chart (${DATA_TOGETHER.rows} × ${DATA_TOGETHER.columns}), so it has its own slide right after the chart.`)
  } else contents.push({ ...one, ...(chart ? { chart } : {}), ...(table ? { table } : {}) })
  const parsed = contents.map((c) => slideContentSchema.safeParse(c))
  const bad = parsed.find((x) => !x.success)
  if (bad && !bad.success) return { problems: [`The slide could not be built: ${bad.error.issues[0]?.message ?? 'invalid'}.`] }

  const columns = [{ name: pk.label.name, kind: pk.label.kind }, ...series.map((s, k) => ({ name: s.name, kind: 'number' as const, ...((s.unit ?? (units.length === series.length ? units[k] : unit)) ? { unit: s.unit ?? (units.length === series.length ? units[k] : unit) } : {}) }))]
  const origins = new Set(srcs.map((t) => t.origin))
  const dataset: Dataset = {
    id: datasetId, title: p.title.slice(0, 160), columns: columns.slice(0, 24), rows: labels.map((l, k) => [l, ...series.map((s) => s.values[k] ?? null)]).slice(0, 200),
    origin: origins.size === 1 && origins.has('message') ? 'message' : origins.size === 1 && origins.has('slide') ? 'slides' : 'sources',
    sources: srcs.filter((t) => t.sourceId && deckSourceIds.includes(t.sourceId)).map((t) => ({ sourceId: t.sourceId!, locator: t.locator.slice(0, 120) })),
    notes: srcs.map((t) => (t.url ? `From ${t.url} (${t.locator})` : `From ${t.where}`).slice(0, 200)),
  }
  return { content: parsed.map((x) => (x as { data: SlideContent }).data), dataset, notes, traced }
}

// ─── SEVERAL SOURCES COMPARED (P4): one dataset from several tables ─────────────────────────────────────────────────────────────────────
// Three annual reports, two years' sheets, a revenue table and a profit table: each part is picked from its own table exactly as above, then CODE matches the items (years,
// companies) across them, puts figures in one currency on one scale, and joins the series. It never decides for the person: two sources giving different figures for the same
// thing, different currencies (no exchange rate is ever invented) and yearly beside quarterly figures are ASKED.

const CURRENCY: Record<string, string> = { USD: 'USD', $: 'USD', 'US$': 'USD', EUR: 'EUR', '€': 'EUR', GBP: 'GBP', '£': 'GBP', INR: 'INR', '₹': 'INR', RS: 'INR', 'RS.': 'INR', JPY: 'JPY', '¥': 'JPY', CNY: 'CNY', AUD: 'AUD', CAD: 'CAD', CHF: 'CHF', SGD: 'SGD', AED: 'AED', SAR: 'SAR', ZAR: 'ZAR', BRL: 'BRL', MXN: 'MXN', KRW: 'KRW', HKD: 'HKD', NZD: 'NZD', SEK: 'SEK', NOK: 'NOK', DKK: 'DKK' }
const SCALES: [RegExp, number, string][] = [[/^(k|thousands?|'?000s?)$/i, 1e3, 'thousand'], [/^(m|mn|mm|mio|millions?)$/i, 1e6, 'million'], [/^(b|bn|billions?)$/i, 1e9, 'billion'], [/^(tn|trillions?)$/i, 1e12, 'trillion'], [/^(lakhs?|lacs?)$/i, 1e5, 'lakh'], [/^(crores?|cr)$/i, 1e7, 'crore']]
/** a unit read as currency × scale × the rest ("USD m" → USD, 1,000,000; "INR crore" → INR, 10,000,000; "%" → the rest "%") */
export function readUnit(u: string | undefined): { currency?: string; scale: number; rest: string } {
  let currency: string | undefined, scale = 1
  const rest: string[] = []
  for (const w of (u ?? '').trim().split(/\s+/).filter(Boolean)) {
    const c = CURRENCY[w.toUpperCase()]
    const sc = SCALES.find(([r]) => r.test(w.replace(/\.$/, '')))
    if (c && !currency) currency = c
    else if (sc && scale === 1) scale = sc[1]
    else rest.push(w.toLowerCase())
  }
  return { ...(currency ? { currency } : {}), scale, rest: rest.join(' ') }
}

const YEAR_KEY = /^(?:fy|cy)?\s*'?((?:19|20)\d{2}(?:\s*[-–/]\s*(?:19|20)?\d{2})?)$/i
/** an item's name for matching: case and spacing ignored, a footnote mark dropped, "FY2024" = "2024", "FY 2023-24" = "2023-24" */
export function itemKey(label: string): string {
  const k = norm(label).replace(/[*†‡]+$/, '').trim()
  const y = YEAR_KEY.exec(k)
  return y ? y[1]!.replace(/\s*[-–/]\s*/, '-') : k
}
/** a company's name without its legal form ("Acme Ltd." = "Acme Limited" = "Acme") */
const bareKey = (k: string) => k.replace(/[.,]/g, ' ').replace(/\b(ltd|limited|inc|incorporated|corp|corporation|plc|llc|co|company|pvt|private|group|holdings?|sa|ag|gmbh)\b/g, ' ').replace(/\s+/g, ' ').trim()
type Period = 'year' | 'half' | 'quarter' | 'month' | 'mixed' | 'other'
/** what kind of time the items are (a source's yearly figures never share an axis with another's quarterly ones) */
export function periodKind(labels: string[]): Period {
  if (!labels.length || !labels.every(isDateish)) return 'other'
  const kinds = new Set(labels.map((l) => { const t = l.trim(); return YEAR_KEY.test(norm(t)) ? 'year' : /\bH[12]\b|^H[12]/i.test(t) ? 'half' : /Q[1-4]/i.test(t) ? 'quarter' : 'month' }))
  return kinds.size === 1 ? ([...kinds][0] as Period) : 'mixed'
}
const PERIOD_WORD: Record<Period, string> = { year: 'yearly', half: 'half-yearly', quarter: 'quarterly', month: 'monthly', mixed: 'mixed', other: '' }
const shortWhere = (t: DataTable) => t.where.split(/\s+—\s+/)[0]!.slice(0, 60)
const fmtNum = (x: number) => x.toLocaleString('en-US', { maximumFractionDigits: 6 })
const differ = (a: number, b: number) => Math.abs(a - b) > 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))

/** one dataset from several tables (the choice's `combine`): items matched, units on one scale, same-named series joined; or a question when the sources disagree */
export function buildCombined(tables: DataTable[], p: Choice, v: V, newId: () => string, deckSourceIds: string[]): Built | { problems: string[] } | { ask: Ask } {
  const problems: string[] = []
  const got: { t: DataTable; pk: Picked; as: string[] }[] = []
  for (const c of p.combine ?? []) {
    const t = tables.find((x) => x.id === c.table)
    if (!t) { problems.push(`There is no table "${c.table}"; the ids are: ${tables.map((x) => x.id).join(', ')}.`); continue }
    if (got.some((g) => g.t.id === t.id)) { problems.push(`Table "${c.table}" is listed twice in combine: name each table once, with all its series.`); continue }
    const pk = pickFrom(t, c)
    if ('problems' in pk) problems.push(...pk.problems.map((x) => `In ${t.id}: ${x}`)); else got.push({ t, pk, as: c.as ?? [] })
  }
  if (problems.length) return { problems }
  if (got.length === 1) return render(got[0]!.pk, [got[0]!.t], p, v, newId, deckSourceIds)
  if (!got.length) return { problems: ['combine names no table.'] }
  const only = (why: string): { ask: Ask } => ({ ask: { text: why, options: got.slice(0, 4).map((g) => ({ label: `Only ${shortWhere(g.t)}`, reply: `Make it only from the figures of ${g.t.where}` })) } })

  // 1. TIME: yearly figures never share an axis with quarterly ones
  const kinds = got.map((g) => periodKind(g.pk.labels))
  if (kinds.every((k) => k !== 'other') && new Set(kinds).size > 1) {
    const [a, b] = got.map((g, i) => ({ g, k: kinds[i]! })).filter((x, i, all) => all.findIndex((y) => y.k === x.k) === i)
    return only(`${shortWhere(a!.g.t)} gives ${PERIOD_WORD[a!.k]} figures and ${shortWhere(b!.g.t)} ${PERIOD_WORD[b!.k]} ones, so they cannot share one axis without adding figures up, which I do not do on my own. Which should I use?`)
  }

  // 2. NAMES: each series is called what the choice says (the same name = the same measure continuing across sources); two different series with one name get their source's name
  const flat = got.flatMap((g, gi) => g.pk.series.map((s, j) => ({ gi, s, name: (g.as[j]?.trim() || s.name).slice(0, 60), named: !!g.as[j]?.trim() })))
  // ONE name joins series of different tables only when they ARE one measure: their own column names agree, units aside (a report per year: "Revenue (USD m)" twice). The
  // choice's word is checked, never trusted: "Revenue" and "Employees" both called "Key statistics" stay apart, each under its own column name
  const own = (f: (typeof flat)[number]) => norm(f.s.name.replace(/\s*[([].*?[)\]]\s*/g, ' '))
  const sameMeasure = (a: (typeof flat)[number], b: (typeof flat)[number]) => a.named && b.named && own(a) === own(b)
  const apart = flat.filter((f) => f.named && flat.some((o) => o.gi !== f.gi && norm(o.name) === norm(f.name) && !sameMeasure(o, f)))
  const apartNote = apart.length ? `${apart.map((f) => `"${f.s.name}"`).filter((x, i, a) => a.indexOf(x) === i).join(' and ')} are different figures, so they are kept apart rather than joined under "${apart[0]!.name}".` : ''
  apart.forEach((f) => { f.name = f.s.name.slice(0, 60) })
  const clash = flat.map((f) => flat.some((o) => o !== f && o.gi !== f.gi && norm(o.name) === norm(f.name) && !sameMeasure(o, f)))
  flat.forEach((f, i) => { if (clash[i]) f.name = `${f.name} (${shortWhere(got[f.gi]!.t)})`.slice(0, 60) })

  // 3. UNITS: one currency (never converted between currencies); one scale (code converts $bn to $m, crore to lakh... and says so)
  const parsedUnits = flat.map((f) => readUnit(f.s.unit))
  const currencies = [...new Set(parsedUnits.map((u) => u.currency).filter(Boolean))]
  if (currencies.length > 1) {
    const where = currencies.map((c) => `${c} in ${[...new Set(flat.filter((_, i) => parsedUnits[i]!.currency === c).map((f) => shortWhere(got[f.gi]!.t)))].join(', ')}`).join(' and ')
    return only(`The sources use different currencies (${where}). I do not convert between currencies, since that needs an exchange rate you choose. Which should I use?`)
  }
  const extraTraced: string[] = []
  const notes: string[] = [...new Set(got.flatMap((g) => g.pk.notes)), ...(apartNote ? [apartNote] : [])]
  const groups = new Map<string, number[]>() // the same currency and rest: convertible to one scale
  parsedUnits.forEach((u, i) => { if (!flat[i]!.s.unit) return; const k = `${u.currency ?? ''}|${u.rest}`; groups.set(k, [...(groups.get(k) ?? []), i]) })
  const converted = flat.map((f) => ({ values: [...f.s.values], raw: [...f.s.raw], unit: f.s.unit }))
  for (const members of groups.values()) {
    const scales = members.map((i) => parsedUnits[i]!.scale)
    if (new Set(scales).size < 2) continue
    const count = new Map<number, number>(); scales.forEach((x) => count.set(x, (count.get(x) ?? 0) + 1))
    const target = [...count].sort((a, b) => b[1] - a[1])[0]![0]
    const targetUnit = flat[members.find((i) => parsedUnits[i]!.scale === target)!]!.s.unit
    for (const i of members) {
      const from = parsedUnits[i]!.scale
      if (from === target) continue
      const factor = from / target
      const c = converted[i]!
      c.values = c.values.map((x) => (x === null ? null : Number((x * factor).toPrecision(12))))
      c.raw = c.values.map((x, k) => (x === null ? flat[i]!.s.raw[k]! : fmtNum(x)))
      c.unit = targetUnit
      notes.push(`${shortWhere(got[flat[i]!.gi]!.t)} gives "${flat[i]!.s.name}" in ${flat[i]!.s.unit}; it is shown in ${targetUnit} (× ${fmtNum(factor)}) so all the figures share one scale.`)
      extraTraced.push(`${flat[i]!.s.name} of ${got[flat[i]!.gi]!.t.where}, in ${targetUnit}: ${flat[i]!.s.values.map((x, k) => (x === null ? '' : `${flat[i]!.s.raw[k]} → ${fmtNum(c.values[k]!)} (${c.values[k]})`)).filter(Boolean).join('; ')}`)
    }
  }

  // 4. ITEMS matched across the sources: the same key ("FY2024" = "2024"), the same company without its legal form, or the one name that starts the other
  const items: { key: string; bare: string; label: string }[] = []
  const at: number[][] = got.map((g) => {
    const used = new Set<number>()
    return g.pk.labels.map((l) => {
      const key = itemKey(l), bare = bareKey(key)
      let i = items.findIndex((x) => x.key === key)
      if (i < 0 && bare) { const same = items.filter((x) => x.bare === bare); if (same.length === 1) i = items.indexOf(same[0]!) }
      if (i < 0 && bare.length >= 4 && !isDateish(l)) { const near = items.filter((x) => x.bare.length >= 4 && !isDateish(x.label) && (x.bare.startsWith(`${bare} `) || bare.startsWith(`${x.bare} `))); if (near.length === 1) i = items.indexOf(near[0]!) }
      if (i < 0 || used.has(i)) { items.push({ key, bare, label: l }); i = items.length - 1 }
      used.add(i)
      return i
    })
  })
  // years in order; anything else in the order the sources list it
  const order = items.map((_, i) => i)
  if (items.every((x) => /^(19|20)\d{2}(-\d{2,4})?$/.test(x.key))) order.sort((a, b) => items[a]!.key.localeCompare(items[b]!.key))

  // 5. SERIES joined by name; where two sources give a different figure for the same thing, the person decides (or said already: `prefer`)
  const names: string[] = []
  flat.forEach((f) => { if (!names.some((n) => norm(n) === norm(f.name))) names.push(f.name) })
  const conflicts: { name: string; item: string; by: { t: DataTable; raw: string }[] }[] = []
  const preferred = p.prefer ? got.find((g) => g.t.id === p.prefer) : undefined
  const series = names.map((name) => {
    const members = flat.map((f, i) => ({ f, i })).filter((x) => norm(x.f.name) === norm(name))
    const values: (number | null)[] = items.map(() => null), raw: string[] = items.map(() => '')
    const from: (number | null)[] = items.map(() => null)
    for (const { f, i } of members) {
      const c = converted[i]!
      at[f.gi]!.forEach((item, k) => {
        const x = c.values[k]
        if (x === null || x === undefined) return
        const prev = values[item]
        if (prev !== null && prev !== undefined && differ(prev, x)) {
          const other = got[flat[from[item]!]!.gi]!.t
          const c0 = conflicts.find((y) => y.name === name && y.item === items[item]!.label)
          if (c0) c0.by.push({ t: got[f.gi]!.t, raw: c.raw[k]! }); else conflicts.push({ name, item: items[item]!.label, by: [{ t: other, raw: raw[item]! }, { t: got[f.gi]!.t, raw: c.raw[k]! }] })
          if (!preferred || preferred.t.id !== got[f.gi]!.t.id) return
        }
        values[item] = x; raw[item] = c.raw[k]!; from[item] = i
      })
    }
    const unit = members.map((x) => converted[x.i]!.unit).find(Boolean)
    return { name, values: order.map((i) => values[i]!), raw: order.map((i) => raw[i]!), ...(unit ? { unit } : {}) }
  })
  if (conflicts.length && !preferred) {
    const c = conflicts[0]!
    const tablesIn = [...new Set(conflicts.flatMap((x) => x.by.map((b) => b.t)))]
    return { ask: { text: `The sources disagree: ${c.name} for ${c.item} is ${c.by.map((b) => `${b.raw} in ${shortWhere(b.t)}`).join(' and ')}${conflicts.length > 1 ? ` (and ${conflicts.length - 1} more like it)` : ''}. Which figures should I use where they differ?`,
      options: tablesIn.slice(0, 4).map((t) => ({ label: `Use ${shortWhere(t)}`, reply: `Make it, and where the sources disagree use the figures from ${t.where}` })) } }
  }
  if (conflicts.length && preferred) notes.push(`Where the sources disagree (${conflicts.slice(0, 3).map((c) => `${c.name}, ${c.item}`).join('; ')}), the figures from ${shortWhere(preferred.t)} are used, as you said.`)

  const labels = order.map((i) => items[i]!.label)
  const allTime = got.every((g) => g.pk.label.kind === 'date') || labels.every(isDateish)
  const labelName = allTime ? (kinds.every((k) => k === 'year') ? 'Year' : 'Period') : got[0]!.pk.label.name
  const units = series.map((s) => s.unit)
  notes.push(`Joined ${got.length} sources (${got.map((g) => shortWhere(g.t)).join(', ')}) into one set of figures, matched by ${allTime ? 'period' : labelName.toLowerCase()}.`)
  const pk: Picked = {
    labels, series, units,
    table: { header: [labelName, ...series.map((s) => s.name)], rows: labels.map((l, k) => [l, ...series.map((s) => s.raw[k] ?? '')]) },
    label: { name: labelName, kind: allTime ? 'date' : got[0]!.pk.label.kind },
    notes,
  }
  return render(pk, got.map((g) => g.t), p, v, newId, deckSourceIds, undefined, extraTraced)
}

/** the most likely table and its own first columns (the table the person pointed at first): what the question names when the choosing call fails. Never a figure. */
export function defaultChoice(tables: DataTable[], v: V): Choice | null {
  const rank = (t: DataTable) => (t.origin === 'page' ? 0 : t.attached ? 1 : t.origin === 'message' ? 2 : t.origin === 'source' ? 3 : 4)
  const t = [...tables].sort((a, b) => rank(a) - rank(b))[0]
  if (!t) return null
  const label = Math.max(0, t.columns.findIndex((c) => c.kind !== 'number'))
  const nums = t.columns.map((c, i) => (c.kind === 'number' ? i : -1)).filter((i) => i >= 0)
  if (!nums.length) return null
  const across = nums.length >= 3 && nums.every((i) => isDateish(t.header[i]!)) && !t.rows.every((r) => isDateish(r[label] ?? ''))
  return across
    ? { table: t.id, items: 'columns', label: t.header[label]!, series: [t.rows.find((r) => TOTAL_ROW.test(r[label] ?? ''))?.[label] ?? t.rows[0]![label]!], tableView: v.make.includes('table') ? 'full' : 'same', title: t.title.slice(0, 90) }
    : { table: t.id, items: 'rows', label: t.header[label]!, series: nums.slice(0, 3).map((i) => t.header[i]!), tableView: 'same', title: t.title.slice(0, 90) }
}

// ─── figures WRITTEN IN TEXT (P3): PDF pages, Word sections, pasted text, web prose, slide text, the message ─────────────────────────────

/** the deck's slides as passages: the words on each slide (its text boxes), where figures may be written in sentences */
export function slidePassages(ctx: Pick<RunCtx, 'virtual'>): Passage[] {
  return ctx.virtual.slides.map((sl, i) => ({ id: `slide${i + 1}`, title: `Slide ${i + 1}`, where: `slide ${i + 1}`, locator: `slide ${i + 1}`, origin: 'slide' as const,
    text: sl.elements.flatMap((e) => (e.type === 'text' ? [e.paragraphs.map((p) => p.runs.map((r) => r.text).join('')).join('\n')] : [])).join('\n') })).filter((p) => /\d/.test(p.text))
}
const WORD = (t: string) => new Set(t.toLowerCase().match(/[\p{L}]{3,}/gu) ?? [])
/** the passages worth reading for this request: those with figures, the ones sharing most words with it first, within ~9,000 characters */
export function rankPassages(passages: Passage[], request: string, limit = 9000): Passage[] {
  const want = WORD(request)
  const scored = passages.filter((p) => /\d/.test(p.text)).map((p) => ({ p, s: (p.attached ? 100 : 0) + [...WORD(p.text)].filter((w) => want.has(w)).length + (p.text.match(/\d[\d,.]*/g)?.length ?? 0) * 0.05 }))
  const out: Passage[] = []
  let used = 0
  for (const { p } of scored.sort((a, b) => b.s - a.s)) { if (used + Math.min(p.text.length, 3000) > limit) break; out.push({ ...p, text: p.text.slice(0, 3000) }); used += Math.min(p.text.length, 3000) }
  return out
}

/** what the reading call answers: tables copied out of ONE passage each */
export const extractOutput = z.preprocess((v) => (Array.isArray(v) ? { tables: v } : v), z.object({
  tables: z.array(z.object({ passage: z.string().max(80), title: z.string().max(120).default(''), header: z.array(z.string().max(60)).min(2).max(8), rows: z.array(z.array(z.string().max(80))).min(1).max(20) })).max(3).default([]),
  missing: z.string().max(240).optional(),
}))
const EXTRACT_RULES = `You copy figures that are WRITTEN IN TEXT into small tables, for the chart or table the person asked for (input.request). input.passages are pieces of their documents, pages
and slides, each with an id. Rules:
- Each table comes from ONE passage: give its id in "passage". Copy every figure EXACTLY as the passage writes it (the same digits, the same unit sign); never calculate, round, convert
  or add a figure that is not written there. Labels (years, names, items) are the passage's own words.
- header: a short name for each column, the item column first ("Year", "Revenue (USD millions)").
- When the request asks for several charts or tables but the passages hold the figures of only some of them (a page often draws its charts with script, so their figures are not in its text), give the tables whose figures ARE written there and say in "missing" what is not (name those charts); never fill them from anywhere else.
- A page's charts may be pictures: the figures are then only what its sentences state ("FDs ~₹130 crores in AUM", "NPS at ~₹155 crore", "MTF book ₹9,000 crores"). Do NOT refuse because the exact chart is a picture: when two or more written figures share one unit and one meaning, copy them as a table of their own (label = what each is, as the text names it, unit in the header, for example ["Product","AUM (₹ crore)"]) and say in "missing" only which charts could not be read. Answer with no table only when fewer than two comparable figures are written.
- Figures of different period kinds (a quarter and a full year) go in separate tables, never one.
- Only what the request is about; at most 3 tables. When the request compares several documents, one table per document, each named after what it is about ("Acme revenue"). If no passage holds the figures asked for, answer {"tables": [], "missing": "<what is missing, plainly>"}.
- input.problems, when present, lists what was wrong with your previous answer: fix exactly that.
Answer with ONE JSON object, for example {"tables":[{"passage":"p7","title":"Revenue by year","header":["Year","Revenue (USD millions)"],"rows":[["2021","210"],["2022","245"]]}]}.`

/**
 * What is wrong with a table read out of a passage (nothing = it may be used): every figure in its cells must be written in that passage, and the items it names must be words of the
 * passage. Code checks; the model is only trusted to have copied.
 */
/** a row's period kind when its own label says it (a quarter, a full year / trailing twelve months); null when it does not say */
export function periodClass(label: string): 'quarter' | 'year' | null {
  if (/\b(q[1-4]|quarter(?:ly)?|monthly|month)\b/i.test(label)) return 'quarter'
  if (/\b(annual(?:ly)?|yearly|ttm|trailing|fy\s?\d*|full[- ]year)\b/i.test(label)) return 'year'
  return null
}
export function extractedProblems(t: { header: string[]; rows: string[][] }, passage: Passage | undefined): string[] {
  if (!passage) return ['that passage id does not exist']
  const problems: string[] = []
  // a quarter and a full year are not comparable: they never share one table (a chart of them would put 241 beside 780 as if they were two measures of the same period)
  const kinds = new Set(t.rows.map((r) => periodClass(r[0] ?? '')).filter(Boolean))
  if (kinds.size > 1) problems.push('the rows mix quarterly and annual (or trailing-twelve-month) figures: put each period kind in its own table, or leave one out')
  for (const r of t.rows) {
    for (const c of r) { const bad = figuresInTextNotIn(c, passage.text); if (bad.length) problems.push(`"${c}" is not written in passage ${passage.id} (${bad.join(', ')} is not there)`) }
    const label = (r[0] ?? '').trim()
    // an item is the passage's own words: written as it is there, or a short label made of its words ("Borrowed by clients" for "our clients have borrowed"); a word the passage does not have is an invention
    const inPassage = (l: string) => passage.text.toLowerCase().includes(l.toLowerCase()) || (() => { const have = WORD(passage.text), words = [...WORD(l)]; return words.length > 0 && words.every((w) => have.has(w) || (w.length >= 5 && [...have].some((h) => h.length >= 5 && h.slice(0, 5) === w.slice(0, 5)))) })() // (a word of the passage's own family counts: "borrowing" for "borrowed")
    if (label && !/\d/.test(label) && !inPassage(label)) problems.push(`the item "${label}" is not a word of passage ${passage.id}`)
  }
  return problems.slice(0, 6)
}

/** reads figures written in text into tables, checked by code; one more try with the problems named; what is still wrong is dropped, never used */
async function readFromText(ctx: RunCtx, v: V, texts: Passage[]): Promise<{ tables: DataTable[]; missing?: string | undefined; read: boolean }> {
  const all = [...texts, ...slidePassages(ctx), ...(/\d/.test(ctx.instruction) ? [{ id: 'message', title: 'Your message', where: 'your message', locator: 'your message', text: ctx.instruction, origin: 'message' as const }] : [])]
  // what the person POINTS AT is ALL the reader sees when it holds figures: a file attached or a page linked ("use the attached PDF" never reads a slide's sentence instead), else
  // figures written in the message itself ("our revenue was 120 in 2023 and 150 in 2024" never reads the slide that says something similar); otherwise every passage
  const ownFigures = (t: string) => (t.match(/\d[\d,.]*/g) ?? []).filter((x) => !/^(19|20)\d{2}$/.test(x)).length
  const attached = all.filter((p) => p.attached && /\d/.test(p.text))
  // (a follow-up like "2 more charts from it" points at the page or source the conversation is about)
  const aboutSource = (v.from === 'page' || v.from === 'sources') ? all.filter((p) => (p.origin === 'page' || p.origin === 'source') && /\d/.test(p.text)) : []
  const pointed = attached.length ? attached : aboutSource.length ? aboutSource : all.filter((p) => p.origin === 'message' && ownFigures(p.text) >= 2)
  const passages = rankPassages(pointed.length ? pointed : all, [v.about, ctx.instruction].join(' '))
  if (!passages.length) return { tables: [], read: false }
  let problems: string[] = []
  for (let attempt = 0; attempt < 2; attempt++) {
    // the cheap model: copying figures out of a passage is simple, and code checks every one of them (a failed read is said, never guessed around)
    let out: z.infer<typeof extractOutput>
    try { out = await ctx.write({ card: 'visual_extract', rules: EXTRACT_RULES, route: 'fast', schema: extractOutput, input: { request: [v.about, ctx.instruction].filter(Boolean).join(' — ').slice(0, 600), passages: passages.map((p) => ({ id: p.id, where: p.where, text: p.text })), ...(problems.length ? { problems } : {}) } }) } catch { return { tables: [], read: false, missing: 'I could not read the text of your documents just now (the AI service is busy); please try again in a moment' } }
    // what the reader says is missing is shown to the person: "None" is not a gap, and an internal passage id never reaches them ("passage Ab12…:6" = "the text"); it is one sentence without a closing full stop (the refusal adds its own)
    if (out.missing !== undefined) {
      const m = out.missing.replace(/\b(?:the\s+)?passages?\s+[\w-]{8,}:\d+/gi, 'the text').replace(/[\w-]{16,}:\d+/g, 'the text').replace(/[\s.]+$/, '').trim()
      out = { ...out, missing: /^\W*(none|n\/a|nothing|no|null)?\W*$/i.test(m) ? undefined : m } // (the reader writing "None" for nothing missing is not a gap)
    }
    // a small model sometimes gives up on a first look at prose that does hold the figures (the passages were chosen BECAUSE they hold numbers): it is asked once to look again, naming what it must find
    if (!out.tables.length && attempt === 0) { problems = ['you gave no table, but these passages hold figures: look again in every sentence for the figures the request names, and copy them into a table']; continue }
    if (!out.tables.length) return { tables: [], missing: out.missing, read: true }
    const checked = out.tables.map((t) => ({ t, p: passages.find((x) => x.id === t.passage) })).map((x) => ({ ...x, problems: extractedProblems(x.t, x.p) }))
    const good = checked.filter((x) => !x.problems.length)
    if (good.length === checked.length || attempt === 1) {
      return { read: true, ...(out.missing ? { missing: out.missing } : {}), tables: good.map(({ t, p }, k) => {
        const width = t.header.length
        const rows = t.rows.map((r) => Array.from({ length: width }, (_, i) => (r[i] ?? '').trim()))
        return { id: `text${k + 1}`, title: t.title || p!.title, where: p!.where, header: t.header, rows, columns: profileColumns(t.header, rows), origin: p!.origin === 'message' ? 'message' : p!.origin === 'slide' ? 'slide' : p!.origin, locator: p!.locator, ...(p!.sourceId ? { sourceId: p!.sourceId } : {}), ...(p!.url ? { url: p!.url } : {}) } satisfies DataTable
      }) }
    }
    problems = checked.flatMap((x) => x.problems)
  }
  return { tables: [], read: true }
}


// ─── the person's COLOURS and HIGHLIGHT on a chart made from data (P5, C5: "blue and purple, highlight the highest") ─────────────────────────────
type ChartLike = { chartType: string; threeD?: boolean | undefined; labels: string[]; series: { name: string; values: number[] }[]; stack?: string | undefined; colors?: string[] | undefined; highlight?: string[] | undefined }
/** the colours asked for, as hex: a hex as written, or one of the deck's own colours by its word; anything else is said, never guessed */
function resolveColors(asked: string[] | undefined, theme: Theme['colors'], notes: string[]): string[] | undefined {
  if (!asked?.length) return undefined
  const out: string[] = []
  for (const c of asked) {
    const k = c.trim().toLowerCase()
    const hex = /^#[0-9a-f]{6}$/i.test(k) ? k.toUpperCase() : (COLOUR_NAMES[k] ?? (theme as Record<string, string>)[k === 'text' ? 'textPrimary' : k] ?? '').toUpperCase()
    if (/^#[0-9A-F]{6}$/.test(hex)) out.push(hex); else notes.push(`"${c}" is not a colour I can use, so it was left out.`)
  }
  return out.length ? out : undefined
}
/** the order the person asked the items in, from their words ("sorted from highest to lowest", "biggest first", "ascending"): worked out by code, never left to the model's ordering (E29, 2026-12-21) */
export function sortFromWords(message: string): 'high-to-low' | 'low-to-high' | undefined {
  const t = message.toLowerCase()
  if (/\b(?:highest|largest|biggest|greatest|most|top|high)\s*(?:to|->|→|-|down to)\s*(?:the\s*)?(?:lowest|smallest|least|bottom|low)\b|\bdescending\b|\b(?:highest|biggest|largest|best)\s+first\b|\b(?:sort(?:ed)?|rank(?:ed)?|order(?:ed)?)\s+(?:by\s+)?(?:size|value|amount)\b|\bhigh to low\b/.test(t)) return 'high-to-low'
  if (/\b(?:lowest|smallest|least|bottom|low)\s*(?:to|->|→|-|up to)\s*(?:the\s*)?(?:highest|largest|biggest|greatest|most|top|high)\b|\bascending\b|\b(?:lowest|smallest)\s+first\b|\blow to high\b/.test(t)) return 'low-to-high'
  return undefined
}
/** the items in the asked order, by the first series' figures (every series and label moves together); ties keep their place */
export function chartOrder(chart: ChartLike, sort: 'high-to-low' | 'low-to-high', notes: string[]): void {
  const first = chart.series[0]?.values
  if (!first || chart.labels.length < 2) return
  const idx = chart.labels.map((_, i) => i).sort((a, b) => (sort === 'high-to-low' ? first[b]! - first[a]! : first[a]! - first[b]!) || a - b)
  chart.labels = idx.map((i) => chart.labels[i]!)
  chart.series = chart.series.map((s) => ({ ...s, values: idx.map((i) => s.values[i]!) }))
  notes.push(`The items are sorted from ${sort === 'high-to-low' ? 'highest to lowest' : 'lowest to highest'}.`)
}
/** puts the order, the colours and the highlight on the chart (worked out from its own figures); what cannot be done is said */
export function chartLook(chart: ChartLike, v: Pick<V, 'colors' | 'highlight'> & { items?: string[] | undefined; sort?: 'high-to-low' | 'low-to-high' | undefined }, theme: Theme['colors'], notes: string[]): void {
  if (v.sort) chartOrder(chart, v.sort, notes)
  const colors = resolveColors(v.colors, theme, notes)
  const named = v.items?.length ? v.items : undefined // (items the person named win over "highest" / "lowest")
  const wants = !!(named || v.highlight)
  const lit = wants && canHighlight(chart)
  if (wants && !lit) notes.push(chart.chartType !== 'bar' ? `A highlight colours the bars of a bar chart; this is a ${chart.chartType} chart, so nothing is highlighted.` : chart.series.length !== 1 ? `A highlight colours single bars of a chart with one series; this one has ${chart.series.length}, so nothing is highlighted (each series has its own colour).` : 'A highlight needs the bars side by side, not stacked, so nothing is highlighted.')
  if (lit && named) {
    const key = (x: string) => x.trim().toLowerCase()
    const found = [...new Set(named.map((n) => chart.labels.find((l) => key(l) === key(n))).filter((l): l is string => !!l))]
    const missing = named.filter((n) => !chart.labels.some((l) => key(l) === key(n)))
    if (found.length) { chart.highlight = found; notes.push(`${found.join(', ')} ${found.length > 1 ? 'are' : 'is'} highlighted.`) }
    if (missing.length) notes.push(`There is no ${missing.map((m) => `"${m}"`).join(' or ')} in the chart, so ${found.length ? 'only the others are' : 'nothing is'} highlighted.`)
  } else if (lit) {
    const vals = chart.series[0]!.values
    const t = v.highlight === 'highest' ? Math.max(...vals) : Math.min(...vals)
    chart.highlight = chart.labels.filter((_, k) => vals[k] === t)
    notes.push(`The ${v.highlight} ${chart.highlight.length > 1 ? 'figures are' : 'figure is'} highlighted (${chart.highlight.join(', ')}).`)
  }
  if (colors) {
    chart.colors = colors.slice(0, Math.max(chart.chartType === 'pie' || chart.chartType === 'doughnut' ? chart.labels.length : chart.series.length, lit ? 2 : 1))
    const used = chart.colors.length
    if (colors.length > used) notes.push(`The chart has ${chart.series.length === 1 ? 'one series' : `${chart.series.length} series`}${lit ? ' and a highlight' : ''}, so ${colors.length - used === 1 ? 'one colour was' : `${colors.length - used} colours were`} not needed.`)
  }
}

// ─── CHANGE a chart made from data (P5: "add the expenses too", "only the top 5", "show profit instead") ─────────────────────────────────────────
const UPDATE_RULES = `
- input.current is the chart being CHANGED; its own figures are the table input.current.table. Answer the WHOLE chart as it must be AFTER the change: keep the items and series it shows
  unless the person asks otherwise. To ADD figures from another table ("add the expenses too"), use combine: input.current.table with the series it has, plus the other table's
  columns. When ONE table holds both what the chart shows and what is to be added, choose that table alone. To show other figures INSTEAD, choose the table that has them; to keep
  only some items, use only.`

/** a chart on the slide on screen, changed from data: the figures come from its own dataset's sources (or its own figures), chosen by names, built by code, applied in place */
/**
 * WHICH TABLE does a chart come from, when the person did not say? By what they share: the chart's items found in the table's rows (or columns), its series names found in the table's
 * header, a little for the title. Worked out by code, so the choosing call sees the best candidates first and a table that shares nothing is not offered when another shares something.
 * `ambiguous`: the two best tables, from different sources, match equally well: the person is asked which source (never silently picks one).
 */
export function rankForChart(chart: { labels: string[]; series: string[]; title: string }, tables: DataTable[]): { ordered: DataTable[]; ambiguous: [DataTable, DataTable] | null } {
  const want = new Set(chart.labels.map(norm)), series = chart.series.map(norm)
  const titleWords = new Set((chart.title.toLowerCase().match(/[\p{L}]{4,}/gu) ?? []))
  const scored = tables.map((t) => {
    const cells = new Set([...t.rows.map((r) => norm(r[0] ?? '')), ...t.header.map(norm)])
    const labelHits = [...want].filter((l) => l && cells.has(l)).length
    const seriesHits = series.filter((x) => x && t.header.some((h) => norm(h) === x)).length
    const words = new Set((t.title.toLowerCase().match(/[\p{L}]{4,}/gu) ?? []))
    return { t, score: 3 * labelHits + 2 * seriesHits + 0.5 * [...titleWords].filter((w) => words.has(w)).length, labelHits }
  }).sort((a, b) => b.score - a.score)
  const anyHit = scored.some((x) => x.score > 0)
  const ordered = (anyHit ? scored.filter((x) => x.score > 0) : scored).map((x) => x.t)
  const [a, b] = scored
  const ambiguous = a && b && a.labelHits > 0 && b.score >= a.score * 0.9 && a.t.sourceId && b.t.sourceId && a.t.sourceId !== b.t.sourceId ? ([a.t, b.t] as [DataTable, DataTable]) : null
  return { ordered, ambiguous }
}

/**
 * What an update from the data really changed, in plain lines for the person: figures that changed (old → new), items added or removed, and a change of unit. Worked out by code from the
 * chart as it was and as it will be, so the person can check the new figures against their source before trusting them. At most 6 lines.
 */
export function changeReport(before: { labels: string[]; series: { name: string; values: number[] }[]; unit?: string | undefined }, after: { labels: string[]; series: { name: string; values: number[] }[]; unit?: string | undefined }): string[] {
  const fmt = (n: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 6 }).format(n)
  const lines: string[] = []
  const at = (c: typeof before, label: string, series: string) => { const li = c.labels.findIndex((l) => norm(l) === norm(label)); const s = c.series.find((x) => norm(x.name) === norm(series)) ?? (c.series.length === 1 ? c.series[0] : undefined); return li >= 0 && s ? s.values[li] : undefined }
  const changed: string[] = []
  for (const l of after.labels) for (const s of after.series) {
    const was = at(before, l, s.name), now = s.values[after.labels.indexOf(l)]
    if (was !== undefined && now !== undefined && was !== now) changed.push(`${after.series.length > 1 ? `${s.name} ` : ''}${l}: ${fmt(was)} → ${fmt(now)}`)
  }
  const added = after.labels.filter((l) => !before.labels.some((b) => norm(b) === norm(l)))
  const removed = before.labels.filter((l) => !after.labels.some((a) => norm(a) === norm(l)))
  if (changed.length) lines.push(`Changed figures: ${changed.slice(0, 6).join('; ')}${changed.length > 6 ? ` and ${changed.length - 6} more` : ''}.`)
  if (added.length) lines.push(`Added: ${added.slice(0, 6).join(', ')}${added.length > 6 ? ` and ${added.length - 6} more` : ''}.`)
  if (removed.length) lines.push(`No longer shown: ${removed.slice(0, 6).join(', ')}${removed.length > 6 ? ` and ${removed.length - 6} more` : ''}.`)
  if ((before.unit ?? '') !== (after.unit ?? '')) lines.push(`The unit changed from ${before.unit || 'none'} to ${after.unit || 'none'}: check it is the same measure.`)
  if (!lines.length) lines.push('Every figure on the chart is the same as in the source.')
  return lines
}

/**
 * Another SOURCE'S table that holds the same figure as the one chosen: the same series name in its header and most of the same items. null when the person pointed at one (named it, or only one
 * of the two is attached to this message), because then there is nothing to ask.
 */
export function rivalSource(chosen: DataTable, pick: Pick<Choice, 'series' | 'label'>, tables: DataTable[], said: string): DataTable | null {
  if (!chosen.sourceId || chosen.origin !== 'source') return null
  const want = new Set(chosen.rows.map((r) => norm(r[0] ?? '')))
  const series = pick.series.map(norm)
  const rivals = tables.filter((x) => x.id !== chosen.id && x.origin === 'source' && x.sourceId && x.sourceId !== chosen.sourceId && series.every((s) => x.header.some((h) => norm(h) === s)) && [...want].filter((l) => l && x.rows.some((r) => norm(r[0] ?? '') === l)).length >= Math.max(1, Math.ceil(want.size * 0.5)))
  if (!rivals.length) return null
  const group = [chosen, ...rivals]
  if (group.filter((x) => x.attached).length === 1) return null
  const words = (x: DataTable) => new Set((x.where.split(' — ')[0] ?? '').toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? [])
  const heard = new Set(said.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? [])
  const named = group.some((x) => [...words(x)].some((w) => heard.has(w) && group.filter((y) => y !== x && words(y).has(w)).length === 0))
  return named ? null : rivals[0]!
}

async function updateFromData(ctx: RunCtx, v: V): Promise<Step | 'no_chart'> {
  const here = ctx.virtual.slides.find((x) => x.id === ctx.state.focus.current)
  if (!here) return { ops: [], refused: ['Open the slide with the chart you want changed, select the chart, and ask again.'] }
  const n = ctx.virtual.slides.indexOf(here) + 1
  type ChartEl = Extract<SlideElement, { type: 'chart' }>
  const charts = here.elements.filter((e): e is ChartEl => e.type === 'chart' && !e.placeholder)
  const chosen = charts.filter((e) => ctx.state.selection.elementIds.includes(e.id))
  const fromData = charts.filter((e) => e.datasetId)
  const pool = chosen.length ? chosen : fromData.length ? fromData : charts
  // no chart at all to change: the person is asking for a NEW one (the caller makes it, and says so)
  if (!pool.length) return 'no_chart'
  if (pool.length !== 1) return { ops: [], refused: [`Slide ${n} has ${pool.length} charts: select the one to change and ask again.`] }
  const chart = pool[0]!
  if (here.locked || chart.locked) return { ops: [], refused: [`The chart on slide ${n} is locked, so I changed nothing. Unlock it first.`] }
  const ds = chart.datasetId ? ctx.virtual.datasets?.find((d) => d.id === chart.datasetId) : undefined

  // FIND: the chart's own figures (with its dataset's units), then where they came from: its sources, else every table within reach
  const deck = deckTables(ctx)
  const ownId = `slide${n}-${chart.id}`
  const own = deck.find((t) => t.id === ownId)
  if (!own) return { ops: [], refused: [`The chart on slide ${n} has no figures to start from.`] }
  const unitOf = (name: string) => ds?.columns.find((c) => norm(c.name) === norm(name))?.unit ?? (chart.unit === '%' ? '%' : undefined)
  const current: DataTable = { ...own, title: `The chart on slide ${n}`, where: `the chart on slide ${n}`, columns: own.columns.map((c, i) => (i > 0 && c.kind === 'number' && unitOf(c.name) ? { ...c, unit: unitOf(c.name) } : c)) }
  const provided = (await ctx.dataTables?.()) ?? []
  const fromSources = ds?.sources.length ? provided.filter((t) => t.sourceId && ds.sources.some((x) => x.sourceId === t.sourceId)) : []
  const others = fromSources.length ? [...deck.filter((t) => t.origin === 'message'), ...fromSources] : [...provided, ...deck.filter((t) => t.id !== ownId)]
  const candidates = others.filter((t) => t.id !== ownId && t.columns.some((c) => c.kind === 'number'))
  // the chart says what it is about: its items, series and title point at the table it came from (or at the one source to ask about)
  const ranking = rankForChart({ labels: chart.labels, series: chart.series.map((x) => x.name), title: ds?.title ?? '' }, candidates)
  if (!fromSources.length && ranking.ambiguous) {
    const [x, y] = ranking.ambiguous
    const name = (t: DataTable) => t.where.split(' — ')[0] ?? t.where
    return { ops: [], ask: { text: `The chart on slide ${n} matches more than one source: ${name(x)} and ${name(y)}. Which one should its figures come from?`, options: [x, y].map((t) => ({ label: name(t).slice(0, 50), reply: `Update the chart on slide ${n} from "${name(t)}"` })) } }
  }
  const tables = [current, ...ranking.ordered]

  // the linked tables (made from the same dataset) change with it, so the chart and its table never disagree
  const linked = chart.datasetId ? ctx.virtual.slides.flatMap((sl) => sl.elements.filter((e) => e.type === 'table' && e.datasetId === chart.datasetId).map((e) => ({ sl, e }))) : []
  const make: V['make'] = linked.length ? ['chart', 'table'] : ['chart']
  const vv: V = { ...v, make, chartType: v.chartType ?? chart.chartType, horizontal: v.horizontal ?? chart.horizontal, threeD: v.threeD ?? chart.threeD }

  let problems: string[] = []
  ctx.progress?.('Choosing the figures for the chart')
  for (let attempt = 0; attempt < 2; attempt++) {
    let pick: Choice
    try { pick = await ctx.write({
      card: 'visual_pick', rules: PICK_RULES + UPDATE_RULES, route: 'fast', schema: pickOutput,
      input: { request: [v.about, ctx.instruction].filter(Boolean).join(' — ').slice(0, 600), make, current: { table: current.id, chartType: chart.chartType, items: chart.labels, series: chart.series.map((x) => x.name) }, tables: tables.slice(0, 12).map(describe), ...(problems.length ? { problems } : {}) },
      material: tables.filter((t) => t.origin === 'page' || t.origin === 'source').slice(0, 4).map((t) => ({ id: t.id, title: t.title, text: tableText({ locator: t.locator, title: t.title, header: t.header, rows: t.rows.slice(0, 40) }) })),
    }) } catch { return { ops: [], refused: [`I could not work out which figures to put on the chart just now (the AI service is busy). Please try again in a moment.`] } }
    const several = (pick.combine?.length ?? 0) >= 2
    if (!several && (pick.table === 'none' || pick.missing)) {
      const names = [...new Set(tables.slice(1).map((t) => `${t.title} (${t.where})`))].slice(0, 3).join('; ')
      return { ops: [], refused: [`I could not change the chart: ${pick.missing ?? 'the figures you asked for are not in the data I found'}.${names ? ` I looked at ${names}.` : ' It has no sources to take more figures from.'} Send those figures, or attach the file that has them.`] }
    }
    const srcs = several ? (pick.combine ?? []).map((c) => tables.find((x) => x.id === c.table)).filter((x): x is DataTable => !!x) : tables.filter((x) => x.id === pick.table)
    if (!srcs.length) { problems = [`There is no table "${pick.table}"; the ids are: ${tables.map((x) => x.id).join(', ')}.`]; continue }
    if (!pick.title) pick = { ...pick, title: ds?.title.slice(0, 90) ?? 'Chart' }
    pick = { ...pick, tableView: 'same' } // (the table made from the same data shows exactly the chart's figures, never the whole sheet)
    const b = several ? buildCombined(tables, pick, vv, ctx.newId, ctx.virtual.sources.map((x) => x.id)) : build(srcs[0]!, pick, vv, ctx.newId, ctx.virtual.sources.map((x) => x.id))
    if ('ask' in b) return { ops: [], ask: b.ask }
    if ('problems' in b) { problems = b.problems; continue }
    type C = { chart?: ChartLike & { unit?: string; horizontal?: boolean }; table?: { header: string[]; rows: string[][] } }
    const next = (b.content as C[]).find((c) => c.chart)?.chart as (ChartLike & { unit?: string; horizontal?: boolean }) | undefined
    const table = (b.content as C[]).find((c) => c.table)?.table
    if (!next) { problems = ['That choice leaves no chart to show.']; continue }
    const notes = b.notes.filter((x) => !/own slide right after/.test(x))
    // the look: what the person asked now, else what the chart had (its colours; its highlighted items that are still there)
    const look = { colors: v.colors ?? pick.colors, highlight: v.highlight ?? pick.highlight, items: pick.highlightItems, sort: sortFromWords(ctx.instruction) }
    if (look.colors || look.highlight || look.items?.length || look.sort) chartLook(next, look, ctx.virtual.theme.colors, notes)
    else {
      if (chart.colors) next.colors = chart.colors
      const kept = (chart.highlight ?? []).filter((h) => next.labels.some((l) => norm(l) === norm(h)))
      if (kept.length && canHighlight(next)) next.highlight = kept
    }
    const datasetId = chart.datasetId ?? b.dataset.id
    const dataset = { ...b.dataset, id: datasetId }
    const desc = 'the chart'
    notes.unshift(...changeReport({ labels: chart.labels, series: chart.series, unit: chart.unit }, { labels: next.labels, series: next.series, unit: next.unit }))
    const patch: NonNullable<ElementChange['patch']> = { chartType: next.chartType as ChartEl['chartType'], labels: next.labels, series: next.series }
    if ((next.unit ?? undefined) !== chart.unit) patch.unit = next.unit ?? null
    if (!!next.horizontal !== !!chart.horizontal) patch.horizontal = !!next.horizontal
    if (!!next.threeD !== !!chart.threeD) patch.threeD = !!next.threeD
    if (next.colors && JSON.stringify(next.colors) !== JSON.stringify(chart.colors ?? [])) patch.colors = next.colors
    if (JSON.stringify(next.highlight ?? []) !== JSON.stringify(chart.highlight ?? [])) patch.highlight = next.highlight?.length ? next.highlight : null
    if (!chart.datasetId) patch.datasetId = datasetId
    const changes: ElementChange[] = [{ slideId: here.id, elementId: chart.id, desc, verb: 'Changed the figures of {}', patch }]
    const applied = [`Changed the chart on slide ${n} from its data`]
    for (const { sl, e } of linked) {
      if (!table) break
      const m = ctx.virtual.slides.indexOf(sl) + 1
      if (sl.locked || e.locked) { notes.push(`The table on slide ${m} is locked, so it still shows the old figures.`); continue }
      changes.push({ slideId: sl.id, elementId: e.id, desc: 'the table', verb: 'Changed the figures of {}', patch: { header: table.header, rows: table.rows } })
      applied.push(`Changed the table on slide ${m} to the same figures`)
    }
    const src = srcs.length > 1 ? `${srcs.length} sources (${[...new Set(srcs.map((x) => x.where))].join('; ')})` : srcs[0]!.where
    return { ops: [], traced: b.traced, written: 0, slideOps: { elementChanges: changes, datasets: [dataset] }, applied, notes: [`Changed the chart on slide ${n}${linked.length ? ' and its table' : ''} using the figures of ${src}.`, ...notes] }
  }
  return { ops: [], refused: [`I could not match your request to the chart's data (${problems[0] ?? 'no matching columns'}). Tell me which figures to show.`] }
}

/**
 * "Show signups as a table instead of a chart": the kind asked for is the one the slide does NOT have, and it has exactly one object of the other kind. Its own figures are shown that
 * way in its place, by code (no figure is chosen, so no model is asked). Null = it is a change of the figures, handled below.
 */
function showOtherWay(ctx: RunCtx, v: V): Step | null {
  const to = v.make.length === 1 && (v.make[0] === 'table' || v.make[0] === 'chart') ? v.make[0] : null
  const here = ctx.virtual.slides.find((x) => x.id === ctx.state.focus.current)
  if (!to || !here || typedFigures(ctx.instruction) >= 2) return null
  const own = (kind: 'table' | 'chart') => here.elements.filter((e) => e.type === kind && !(e as { placeholder?: boolean }).placeholder)
  if (own(to).length) return null
  const from = own(to === 'table' ? 'chart' : 'table')
  const picked = from.filter((e) => ctx.state.selection.elementIds.includes(e.id))
  const el = picked.length === 1 ? picked[0]! : from.length === 1 ? from[0]! : null
  if (!el) return null
  const n = ctx.virtual.slides.indexOf(here) + 1
  const made = planShowAs(ctx.virtual, here, el, to, ctx.newId(), v.chartType)
  if (!made.ok) return { ops: [], refused: [`Slide ${n}: ${made.why}, so I changed nothing.`] }
  return { ops: [], written: 0, slideOps: { elementChanges: made.changes }, applied: [`Showed the figures of slide ${n} as a ${to}`] }
}

export const visual: Capability<V> = {
  family: 'visual', values: VALUES.visual, scope: 'none', cost: 'writing',
  async run(ctx, _ids, v): Promise<Step> {
    // EVERY chart / table of a source, in parts (extract-all.ts); a normal request goes on below
    if (v.all) return (await import('./extract-all.ts')).runAll(ctx, v)
    // CHANGE a chart already made ("add the expenses too"): its own figures and its sources, applied in place
    let fellBack = false
    if (v.where === 'update') {
      const other = showOtherWay(ctx, v)
      if (other) return other
      const u = await updateFromData(ctx, v)
      if (u !== 'no_chart') return u
      v = { ...v, where: 'new_slide' }; fellBack = true
    }
    // 1. FIND
    ctx.progress?.('Reading the figures in your sources')
    const found = [...deckTables(ctx), ...((await ctx.dataTables?.()) ?? [])]
    // where the person said the figures are is a PREFERENCE, never a reason to miss them: an attached link is a source, a pasted link is a page, and people call both "the page" or
    // "the attached data"; when nothing is where they said, every table found is used
    const numeric = found.filter((t) => t.columns.some((c) => c.kind === 'number'))
    const said = (t: DataTable) => v.from === 'any' || (v.from === 'message' ? t.origin === 'message' : v.from === 'slides' ? t.origin === 'slide' : t.origin === 'source' || t.origin === 'page')
    let tables = numeric.some(said) ? numeric.filter(said) : numeric
    // figures WRITTEN IN TEXT are read only when no table answers the request (no table at all, or the choosing call says the figures are not in them): one more AI read, charged
    let readText = false, textMissing: string | undefined
    let texts = (await ctx.dataTexts?.()) ?? []
    // "from the page" / "from the link" with no link in THIS message: the page the chat was about (read now, once)
    if ((v.from === 'page' || v.from === 'sources') && !tables.some((t) => t.origin === 'page' || (t.origin === 'source' && t.attached)) && !texts.some((p) => p.origin === 'page' || p.attached)) {
      const e = await ctx.earlierData?.()
      if (e) { texts = [...texts, ...e.texts]; const more = e.tables.filter((t) => t.columns.some((c) => c.kind === 'number')); if (more.length) tables = [...more, ...tables] }
    }
    // "from the sources / the page / the attached …" while nothing came with THIS message: the sources attached earlier in the chat are what the person points at (the same standing as a
    // file attached now). Without this a follow-up ("add this chart also") read the deck's own sample tables, or found "no reference data", although the source was in the deck all along.
    if ((v.from === 'sources' || v.from === 'page') && !tables.some((t) => t.attached) && !texts.some((p) => p.attached)) {
      tables = tables.map((t) => (t.origin === 'source' ? { ...t, attached: true } : t))
      texts = texts.map((p) => (p.origin === 'source' ? { ...p, attached: true } : p))
    }
    // read at most ONCE per request (it is a model call, and charged)
    let textTried = false
    const fromText = async () => { if (textTried) return []; textTried = true; ctx.progress?.('Reading the text of your documents for figures'); const r = await readFromText(ctx, v, texts); readText ||= r.read; textMissing = r.missing; return r.tables }
    // PUBLISHED FIGURES (owner decisions 2026-12-19): nothing in the person's own message, slides or sources has them, and they pointed at none of their own: Wikipedia is looked up
    // (free, every plan); a deep web search runs only on the button of the question that named its price (v.web on that confirmation, never from the model's reading)
    const lookup = await lookupState(ctx, v, tables, texts)
    const lookUp = async (): Promise<DataTable[]> => {
      if (!lookup.allowed || lookup.tried) return []
      lookup.tried = true
      ctx.progress?.(lookup.web ? 'Searching the web for the figures' : 'Looking for published figures on Wikipedia')
      const r = await ctx.figureLookup!.find({ about: lookup.about, web: lookup.web }).catch(() => ({ texts: [], charged: 0, failed: true }))
      lookup.charged = r.charged; lookup.failed = !!r.failed; lookup.where = [...new Set(r.texts.map((p) => p.title))].slice(0, 3)
      if (!r.texts.length) return []
      const got = await readFromText(ctx, { ...v, from: 'page' }, r.texts.map((p) => ({ ...p, attached: true })))
      readText ||= got.read
      if (got.tables.length) {
        // the reply names only the pages the figures came from, and what the person's own documents lacked is no longer "not included" (live check 2026-12-20: the reply
        // named an unrelated second article and said the figures were not included while the chart had them)
        lookup.used = true; textMissing = undefined
        lookup.where = [...new Set(got.tables.map((t) => t.where))].slice(0, 3)
      }
      return got.tables
    }
    // WHAT THE PERSON POINTS AT COMES FIRST: a file attached to this message (or the documents they say the figures are in) with figures only in its text is read BEFORE choosing
    // among the deck's own tables ("use the attached PDF" must never chart the template's sample chart)
    const docTables = tables.filter((t) => t.attached || (t.origin === 'page'))
    const pointedText = v.from !== 'slides' && texts.some((p) => p.attached && /\d/.test(p.text))
    // "from the sources / the page" while no source or page has a table: the figures can only be in their text
    const aboutText = (v.from === 'sources' || v.from === 'page') && !tables.some((t) => t.origin === 'source' || t.origin === 'page')
    // figures TYPED in the message that code could not lay out as a table ("our revenue was 120 in 2023 and 150 in 2024") are what the person points at too: they are read
    // before choosing, or the deck's own chart of the same years was charted instead (suite 124 G4, 2026-12-20: 245, 290 from the sample chart)
    const messageText = v.from === 'message' && !tables.some((t) => t.origin === 'message') && typedFigures(ctx.instruction) >= 2
    if (!docTables.length && (pointedText || aboutText || messageText)) {
      const read = await fromText()
      if (read.length) tables = v.from === 'any' ? [...read, ...tables] : read // what the person points at is what is charted: the deck's own sample tables are not offered next to it
      // they pointed at a page or a file and the figures are not written in it: no table of the deck is charted in its place (the refusal below says what was missing)
      else if (pointedText || aboutText) tables = []
    }
    if (!tables.length) tables = await fromText()
    if (!tables.length) tables = await lookUp()
    if (!tables.length && lookup.tried) return notFound(ctx, v, lookup, readText)
    if (!tables.length) {
      if (textMissing) return { ops: [], refused: [`I could not make that: ${textMissing}. Send those figures, or attach the file that has them.`], written: readText ? 1 : 0 }
      if (readText) return { ops: [], refused: ['I read the text of your documents, pages and slides but could not find those figures written there (each figure I take must be written in the text, exactly). Type the figures, or tell me where they are.'], written: 1 }
      const looked = [...new Set(found.map((t) => t.where))]
      return { ops: [], refused: [`I found no table of figures to chart${looked.length ? ` in ${looked.slice(0, 3).join(', ')}` : ' in your message, your slides or anything attached'}. Type the figures, or attach the file or link that has them, and I will build it from those.`] }
    }
    // 2. CHOOSE (names only), with one more try when a name does not exist
    ctx.progress?.('Choosing the figures')
    let problems: string[] = []
    for (let attempt = 0; attempt < 2; attempt++) {
      let pick: Choice
      try { pick = await ctx.write({
        card: 'visual_pick', rules: PICK_RULES, route: 'fast', schema: pickOutput,
        input: { request: [v.about, ctx.instruction].filter(Boolean).join(' — ').slice(0, 600), make: v.make, tables: tables.slice(0, 12).map(describe), ...(problems.length ? { problems } : {}) },
        // the page and file tables travel as source material too (a page that was read and used is charged as read)
        material: tables.filter((t) => t.origin === 'page' || t.origin === 'source').slice(0, 4).map((t) => ({ id: t.id, title: t.title, text: tableText({ locator: t.locator, title: t.title, header: t.header, rows: t.rows.slice(0, 40) }) })),
      }) } catch {
        // the choosing call failed (an answer the model could not get right, a timeout): code never guesses WHICH figures were meant (that could chart revenue for a request about
        // profit); it asks, naming the most likely table and its columns, one button each
        const d = defaultChoice(tables, v)
        const t = d ? tables.find((x) => x.id === d.table) : undefined
        if (!t) throw new Error('no choice')
        const cols = t.columns.filter((c) => c.kind === 'number').map((c) => c.name).slice(0, 4)
        return { ops: [], ask: { text: `I found ${t.title} (${t.where}) with ${cols.join(', ')}. Which figures should I use?`, options: cols.map((c) => ({ label: c, reply: `Make it from the "${c}" figures of ${t.title}` })) } }
      }
      if ((pick.table === 'none' || pick.missing) && !textTried) {
        // not in any table: the figures may be written in the text (a PDF's sentences, a slide's words)
        const more = await fromText()
        if (more.length) { tables = [...more, ...tables]; problems = []; attempt = -1; continue }
      }
      if ((pick.table === 'none' || pick.missing) && !lookup.tried && lookup.allowed) {
        // not in anything of theirs: published figures (Wikipedia, or the web search they said yes to) are the only tables offered then
        const more = await lookUp()
        if (more.length) { tables = more; problems = []; attempt = -1; continue }
        return notFound(ctx, v, lookup, readText)
      }
      const several = (pick.combine?.length ?? 0) >= 2
      if (!several && (pick.table === 'none' || pick.missing)) {
        const names = [...new Set(tables.map((t) => `${t.title} (${t.where})`))].slice(0, 3).join('; ')
        return { ops: [], refused: [`I could not make that: ${pick.missing ?? 'the figures you asked for are not in the data I found'}. I looked at ${names}. Send those figures, or tell me to chart what is there.`] }
      }
      // 3. BUILD: from one table, or from several joined into one dataset (SEVERAL SOURCES COMPARED)
      ctx.progress?.('Building the chart and table from the figures')
      const srcs = several ? (pick.combine ?? []).map((c) => tables.find((x) => x.id === c.table)).filter((x): x is DataTable => !!x) : tables.filter((x) => x.id === pick.table)
      const t = srcs[0]
      if (!t) { problems = [`There is no table "${pick.table}"; the ids are: ${tables.map((x) => x.id).join(', ')}.`]; continue }
      // TWO SOURCES THAT BOTH HOLD THIS FIGURE and the person named neither (nor attached just one): the choice is theirs, never made silently
      if (!several) {
        const rival = rivalSource(t, pick, tables, ctx.instruction) // (the PERSON's words: a source name the understanding added to `about` is not the person naming one)
        if (rival) {
          const nm = (x: DataTable) => x.where.split(' — ')[0] ?? x.where
          return { ops: [], ask: { text: `Both ${nm(t)} and ${nm(rival)} have ${pick.series.slice(0, 2).join(' / ') || 'those figures'}, and they may differ. Which one should the chart use?`, options: [t, rival].map((x) => ({ label: nm(x).slice(0, 50), reply: `${ctx.instruction.replace(/[.!?\s]+$/, '')} (use "${nm(x)}")` })) }, written: readText ? 1 : 0 }
        }
      }
      if (!pick.title) pick = { ...pick, title: (several ? srcs.map((x) => x.title).join(' and ') : t.title).slice(0, 90) }
      const deckIds = ctx.virtual.sources.map((s) => s.id)
      const b = several ? buildCombined(tables, pick, v, ctx.newId, deckIds) : build(t, pick, v, ctx.newId, deckIds)
      if ('ask' in b) return { ops: [], ask: b.ask, written: readText ? 1 : 0 }
      if ('problems' in b) { problems = b.problems; continue }
      // ONE figure is not a chart (a line of one point says nothing): the figures are offered as figure cards, never drawn as a chart
      const lone = b.content as { chart?: { labels: string[] } }[]
      if (v.make.includes('chart') && !v.make.includes('table') && !v.make.includes('kpis') && lone.length && lone.every((c) => c.chart && c.chart.labels.length < 2)) {
        return { ops: [], ask: { text: `${t.where} holds only single figures (${t.rows.slice(0, 3).map((r) => r.join(' ')).join('; ')}): too few for a chart. I can show them as figure cards instead.`, options: [{ label: 'Show them as figure cards', reply: `Make figure cards from the figures of ${t.title}` }] }, written: readText ? 1 : 0 }
      }
      // the person's colours and highlight ("blue and purple, highlight the highest"): on the chart, worked out by code
      const look = { colors: v.colors ?? pick.colors, highlight: v.highlight ?? pick.highlight, items: pick.highlightItems, sort: sortFromWords(ctx.instruction) }
      if (look.colors || look.highlight || look.items?.length || look.sort) for (const c of b.content as { chart?: ChartLike }[]) if (c.chart) chartLook(c.chart, look, ctx.virtual.theme.colors, b.notes)
      const fromWhere = srcs.length > 1 ? `${srcs.length} sources (${[...new Set(srcs.map((x) => x.where))].join('; ')})` : t.where
      const readWhere = srcs.filter((x) => x.id.startsWith('text')).map((x) => x.where)
      // 4. WHERE: after the slide they named, else after the slide on screen
      let afterId: string | null = ctx.state.focus.current ?? ctx.virtual.slides.at(-1)?.id ?? null
      const said = (n: number) => new RegExp(`(^|\\D)${n}(\\D|$)`).test(ctx.instruction)
      const after = v.after && (v.after as { by: string; n?: number }).by === 'number' && !said((v.after as { n: number }).n) ? undefined : v.after
      if (after) { const r = ctx.resolveAnchor([after]); if (!r.ok) return { ops: [], refused: ['refuse' in r ? r.refuse : r.ask.text] }; afterId = r.ids.at(-1) ?? afterId }
      // ON THIS SLIDE ("add a chart to this slide"): the chart and the table go into the slide's free room, readable; when they do not fit, on a new slide right after it (said)
      const here = ctx.virtual.slides.find((x) => x.id === ctx.state.focus.current)
      if (v.where === 'this_slide' && here && !v.make.includes('kpis')) {
        const c0 = b.content[0] as { chart?: never; table?: never }, c1 = b.content[1] as { table?: never } | undefined
        const placed = planDataOnSlide(ctx.virtual, here, { chart: c0.chart, table: c0.table ?? c1?.table, datasetId: b.dataset.id }, { chart: ctx.newId(), table: ctx.newId() })
        const n = ctx.virtual.slides.indexOf(here) + 1
        if (placed.ok) {
          const what = [placed.changes.some((x) => x.addChart) ? 'a chart' : '', placed.changes.some((x) => x.addTable) ? 'a table' : ''].filter(Boolean).join(' and ')
          return { ops: [], traced: b.traced, written: readText ? 1 : 0, slideOps: { elementChanges: placed.changes, datasets: [b.dataset] }, applied: [`Added ${what} on slide ${n}`], notes: [`Put ${what} on slide ${n}, made from ${fromWhere} with ${srcs.length > 1 ? 'their' : 'its'} own figures.`, ...b.notes.filter((x) => !/own slide right after/.test(x))] }
        }
        b.notes.push(`Slide ${n} has no free room for it (${placed.why}), so it is on a new slide right after it; nothing was shrunk to fit.`)
        afterId = here.id
      } else if (v.where === 'this_slide') b.notes.push('Figure cards need a slide of their own, so it is on a new slide right after this one.')
      const ops: Step['ops'] = []
      const added: string[] = []
      let prev = afterId
      for (const content of b.content) { const id = ctx.newId(); ops.push({ op: 'add_slide', id, afterSlideId: prev, content }); added.push(id); prev = id }
      const what = [v.make.includes('chart') ? 'a chart' : '', v.make.includes('table') ? 'a table' : '', v.make.includes('kpis') ? 'figure cards' : ''].filter(Boolean).join(' and ').replace(/ and (?=.* and )/, ', ')
      return { ops, added, written: b.content.length + (readText ? 1 : 0), traced: b.traced, slideOps: { datasets: [b.dataset] }, notes: [...(lookup.used ? [lookup.web ? `Your slides and sources do not have these figures, so they come from the web search you asked for (${lookup.charged} credits), each one copied from the page that says it; the pages are named on the slide.` : `Your slides and sources do not have these figures, so they come from Wikipedia (${lookup.where.join(', ')}), free; each figure was copied from it and checked.`] : []), ...(fellBack ? ['There was no chart on this slide to change, so this is a new one.'] : []), `Made ${what} from ${fromWhere}, using ${srcs.length > 1 ? 'their' : 'its'} own figures.`, ...(readWhere.length ? [`The figures were read from the text of ${readWhere.join('; ')}, and each one was checked against it.`] : []), ...(readWhere.length && textMissing ? [`Not included: ${textMissing}.`] : []), ...b.notes] }
    }
    // a table of WORDS ("a table comparing Newton's three laws"): no figure was asked for and none fits, so it is a new table slide written from the deck's own words (C39, 2026-12-15)
    if (v.make.length === 1 && v.make[0] === 'table' && !/\d/.test(ctx.instruction)) {
      const { addSlide } = await import('./writing.ts')
      const here = ctx.state.focus.current ? numberOf(ctx.state, ctx.state.focus.current) : 0
      return addSlide.run(ctx, [], { count: 1, where: here ? 'after' : 'end', ...(here ? { after: { by: 'number', n: here } } : {}), about: ctx.instruction, layout: 'table' } as never)
    }
    return { ops: [], refused: [`I could not match your request to the data I found (${problems[0] ?? 'no matching columns'}). Tell me which figures to show.`] }
  },
}

// ─── PUBLISHED FIGURES for a chart the person asked for (owner decisions 2026-12-19, docs/CHARTS_NEED_REAL_FIGURES.md) ─────────────────────────────
/** how many FIGURES a message holds: a year or a period ("in 2025", "FY25", "Q3") says when, it is not a figure */
const typedFigures = (text: string) => (text.replace(/\bFY\s?\d{2,4}\b|\b[QH][1-4]\b/gi, ' ').match(/\d[\d,.]*/g) ?? []).filter((x) => !/^(19|20|21)\d{2}$/.test(x)).length
interface LookupState { allowed: boolean; web: boolean; about: string; tried: boolean; used: boolean; failed: boolean; charged: number; where: string[] }
/**
 * Whether published figures may be looked up for this request: a chart of figures the person did not give and did not point at in their own data (their message, their slides,
 * a file or link they attached or named). The web search only on the confirmation of the question that named its price (`v.web` is never trusted from the model's reading).
 */
async function lookupState(ctx: RunCtx, v: V, tables: DataTable[], texts: Passage[]): Promise<LookupState> {
  const confirmed = (ctx.confirm as { kind?: string } | undefined)?.kind === 'proceed'
  // "from the message" counts only when the message really holds figures: a year or a period ("for 2025", "FY25") says when, not what (suite 164 F5, 2026-12-19: the reading
  // said "from the message" for "…net income for 2025" and Wikipedia was never looked at)
  const theirs = (v.from === 'message' && typedFigures(ctx.instruction) > 0) || v.from === 'slides' || tables.some((t) => t.attached || t.origin === 'message') || texts.some((p) => p.attached) || (ctx.attached ?? []).length > 0
  const web = v.web === true && confirmed && ctx.figureLookup?.webPrice != null
  return { allowed: !!ctx.figureLookup && !theirs && !!(v.about || ctx.instruction).trim(), web, about: (v.about || ctx.instruction).slice(0, 200), tried: false, used: false, failed: false, charged: 0, where: [] }
}
/** nothing found anywhere: never a chart of made-up figures. Gold and Premium are ASKED about the web search, at its price; the others are told how to add the figures */
function notFound(ctx: RunCtx, v: V, lookup: LookupState, readText: boolean): Step {
  const written = readText ? 1 : 0
  const what = (v.about || 'those figures').replace(/[.\s]+$/, '')
  if (lookup.web) {
    return { ops: [], written, refused: [lookup.failed ? 'The web search could not finish just now, so no chart was made and you were not charged for it. Please try again in a moment.' : `The web search found no published figures for ${what} (the search used ${lookup.charged} credits), so no chart was made: I never make up figures. If you have them, type them or attach the file that has them.`] }
  }
  const wiki = lookup.failed ? 'Wikipedia could not be reached just now' : `they are not in your slides, your sources or on Wikipedia${lookup.where.length ? ` (I read ${lookup.where.join(', ')})` : ''}`
  const price = ctx.figureLookup?.webPrice
  if (price != null && !lookup.failed) {
    return { ops: [], written, ask: { text: `I could not find published figures for ${what}: ${wiki}. A deep web search can look for them; it costs ${price} credits and runs only if you say yes. Search the web?`,
      options: [
        { label: `Search the web (${price} credits)`, reply: `Yes, search the web for ${what} (${price} credits)`, confirm: { kind: 'proceed', tasks: [{ family: 'visual', targets: [], values: { ...v, web: true }, phrase: `search the web for ${what}`.slice(0, 160) }] } },
        { label: 'No, leave it', reply: 'No, do not search the web. Leave the chart out.' },
      ] } }
  }
  return { ops: [], written, refused: [`I could not make that chart: ${wiki}, and I never make up figures. Type the figures, or attach the file or link that has them, and I will build it from those.`] }
}
