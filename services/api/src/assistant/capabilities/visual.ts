import { z } from 'zod'
import { CHART_TYPES, cellValue, chartTypeProblem, isDateish, parseFigure, profileColumns, type Dataset, type SlideContent } from '@prompttoppt/validation'
import { DATA_TOGETHER, dataFitsTogether, planDataOnSlide } from '@prompttoppt/theme'
import { slideContentSchema } from '@prompttoppt/validation'
import { tablesFromPipes, tableText } from '../../sources/tables.ts'
import { VALUES } from '../understand.ts'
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
type V = z.infer<typeof VALUES.visual>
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
- input.problems, when present, lists what was wrong with your previous answer: fix exactly that.
Answer with ONE JSON object, for example {"table":"t2","items":"rows","label":"Region","series":["Q4"],"only":["North","South"],"tableView":"same","title":"Q4 sales by region"} or {"items":"columns","table":"t1","label":"Model Name","series":["Tata Nexon","Tata Punch"],"tableView":"same","title":"Nexon and Punch by month"} or {"table":"none","missing":"profit figures: the tables have revenue only","title":"Profit"}.`

const PAIR = /((?:19|20)\d{2}|[A-Za-z\u00C0-\u024F][\w\u00C0-\u024F &'./-]{0,40}?)\s*(?:[:=–-]\s*)?(\(?[$€£₹]?\s?-?\d[\d,]*(?:\.\d+)?\s?%?\)?)(?=\s*(?:[,;.\n)]|and\b|$))/g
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
export function pairsFromMessage(text: string): DataTable | null {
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
  const header = ['Item', 'Value']
  return { id: 'message', title: 'Figures in your message', where: 'your message', header, rows: pairs, columns: profileColumns(header, pairs), origin: 'message', locator: 'your message' }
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
  const pairs = typed.length ? null : pairsFromMessage(ctx.instruction)
  return [...typed, ...(pairs ? [pairs] : []), ...out]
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
const sourceNote = (t: DataTable): string | undefined => (t.origin === 'message' ? undefined : (t.origin === 'slide' ? `Source: ${t.where} of this deck` : `Source: ${t.where}`).slice(0, 200))

interface Built { content: SlideContent[]; dataset: Dataset; notes: string[]; traced: string[] }

/** builds the dataset and the slides from the choice; returns what is wrong with the choice instead when a name does not exist or a column has no figures */
export function build(t: DataTable, p: Choice, v: V, newId: () => string, deckSourceIds: string[]): Built | { problems: string[] } {
  const problems: string[] = []
  const notes: string[] = []
  const label = p.label ? findCol(t, p.label) : Math.max(0, t.columns.findIndex((c) => c.kind !== 'number'))
  if (label < 0) problems.push(`There is no column "${p.label}" in that table (columns: ${t.header.join(', ')}).`)
  if (problems.length) return { problems }
  const numberCols = t.columns.map((c, i) => (c.kind === 'number' ? i : -1)).filter((i) => i >= 0)
  let labels: string[] = [], series: { name: string; values: (number | null)[] }[] = [], units: (string | undefined)[] = []
  let tableHeader: string[], tableRows: string[][]
  if (p.items === 'rows') {
    const cols = (p.series.length ? p.series : numberCols.slice(0, 1).map((i) => t.header[i]!)).map((n) => ({ n, i: findCol(t, n) }))
    for (const c of cols) if (c.i < 0) problems.push(`There is no column "${c.n}" (columns: ${t.header.join(', ')}).`); else if (t.columns[c.i]!.kind !== 'number') problems.push(`The column "${c.n}" holds no figures.`)
    let rows = t.rows
    if (p.only?.length) { const keep = p.only.map((n) => ({ n, i: findRow(t, label, n) })); for (const k of keep) if (k.i < 0) problems.push(`There is no row "${k.n}".`); rows = keep.filter((k) => k.i >= 0).map((k) => t.rows[k.i]!) }
    else if (rows.length >= 3) { const kept = rows.filter((r) => !TOTAL_ROW.test(r[label] ?? '')); if (kept.length < rows.length) notes.push('The total row is left out of the chart (it would dwarf the others).'); rows = kept }
    if (problems.length) return { problems }
    labels = rows.map((r) => r[label] ?? '')
    series = cols.map((c) => ({ name: t.header[c.i]!, values: rows.map((r) => cellValue(r[c.i] ?? '', { kind: 'number' }) as number | null) }))
    units = cols.map((c) => t.columns[c.i]!.unit)
    tableHeader = [t.header[label]!, ...cols.map((c) => t.header[c.i]!)]
    tableRows = rows.map((r) => [r[label] ?? '', ...cols.map((c) => r[c.i] ?? '')])
  } else {
    let cats = numberCols
    if (p.only?.length) { cats = p.only.map((n) => findCol(t, n)); p.only.forEach((n, k) => { if (cats[k]! < 0) problems.push(`There is no column "${n}" (columns: ${t.header.join(', ')}).`) }) }
    const rowsWanted = (p.series.length ? p.series : [t.rows.find((r) => TOTAL_ROW.test(r[label] ?? ''))?.[label] ?? t.rows[0]?.[label] ?? '']).map((n) => ({ n, i: findRow(t, label, n) }))
    for (const r of rowsWanted) if (r.i < 0) problems.push(`There is no row "${r.n}" (rows: ${t.rows.map((x) => x[label]).slice(0, 15).join(', ')}).`)
    if (problems.length) return { problems }
    labels = cats.map((i) => t.header[i]!)
    series = rowsWanted.map((r) => ({ name: t.rows[r.i]![label] ?? r.n, values: cats.map((i) => cellValue(t.rows[r.i]![i] ?? '', { kind: 'number' }) as number | null) }))
    units = cats.map((i) => t.columns[i]!.unit)
    tableHeader = [t.header[label]!, ...labels]
    tableRows = rowsWanted.map((r) => [t.rows[r.i]![label] ?? '', ...cats.map((i) => t.rows[r.i]![i] ?? '')])
  }
  if (!labels.length || !series.length) return { problems: ['That choice leaves nothing to show.'] }
  // a figure missing from the source is a gap: those items are left out of the chart (never drawn as 0) and said
  const gaps = labels.map((_, k) => series.some((s) => s.values[k] === null))
  const missingItems = labels.filter((_, k) => gaps[k])
  if (missingItems.length) notes.push(`${missingItems.slice(0, 5).join(', ')} ${missingItems.length === 1 ? 'has' : 'have'} no figure in the source, so ${missingItems.length === 1 ? 'it is' : 'they are'} left out of the chart (not shown as 0).`)
  let cLabels = labels.filter((_, k) => !gaps[k]).slice(0, 24)
  let cSeries = series.map((s) => ({ name: s.name.slice(0, 60), values: s.values.filter((_, k) => !gaps[k]).slice(0, 24) as number[] }))
  if (labels.length - missingItems.length > 24) notes.push(`The chart shows the first 24 of ${labels.length - missingItems.length} items.`)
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
  const why = cLabels.length ? chartTypeProblem({ labels: cLabels, series: cSeries }, chartType) : null
  if (why) { notes.push(`A ${chartType} chart does not fit these figures (${why}), so it is a ${auto.type} chart.`); chartType = auto.type }
  if (v.threeD) notes.push(`3D charts are not available yet, so this is a flat ${chartType} chart with the same figures.`)
  const horizontal = chartType === 'bar' && (v.horizontal ?? auto.horizontal)

  const wantChart = v.make.includes('chart') && cLabels.length > 0
  const wantTable = v.make.includes('table')
  const full = p.tableView === 'full'
  const tHeader = (full ? t.header : tableHeader!).slice(0, 8)
  const tRows = (full ? t.rows : tableRows!).slice(0, 16).map((r) => tHeader.map((_, k) => (r[k] ?? '').slice(0, 80)))
  if ((full ? t.header.length : tableHeader!.length) > 8) notes.push(`The table shows the first 8 of its ${full ? t.header.length : tableHeader!.length} columns.`)
  if ((full ? t.rows.length : tableRows!.length) > 16) notes.push(`The table shows the first 16 of its ${full ? t.rows.length : tableRows!.length} rows.`)

  // figure cards: figures straight from the dataset (the latest, the change from the one before, the highest), worked out by code
  const traced: string[] = [tableText({ locator: t.locator, title: t.title, header: t.header, rows: t.rows })]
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
  const note = sourceNote(t)
  const datasetId = newId()
  const chart = wantChart ? { chartType, labels: cLabels.map((l) => l.slice(0, 40)), series: cSeries, ...(unit === '%' ? { unit: '%' } : {}), ...(horizontal ? { horizontal: true } : {}) } : undefined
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

  const columns = p.items === 'rows' ? [{ name: t.header[label]!, kind: t.columns[label]!.kind }, ...series.map((s, k) => ({ name: s.name, kind: 'number' as const, ...(units[k] ? { unit: units[k] } : {}) }))] : [{ name: t.header[label] && norm(t.header[label]!) !== 'category' ? 'Period' : 'Item', kind: labels.every(isDateish) ? 'date' as const : 'text' as const }, ...series.map((s) => ({ name: s.name, kind: 'number' as const, ...(unit ? { unit } : {}) }))]
  const dataset: Dataset = {
    id: datasetId, title: p.title.slice(0, 160), columns: columns.slice(0, 24), rows: labels.map((l, k) => [l, ...series.map((s) => s.values[k] ?? null)]).slice(0, 200),
    origin: t.origin === 'message' ? 'message' : t.origin === 'slide' ? 'slides' : 'sources',
    sources: t.sourceId && deckSourceIds.includes(t.sourceId) ? [{ sourceId: t.sourceId, locator: t.locator.slice(0, 120) }] : [],
    notes: [t.url ? `From ${t.url} (${t.locator})` : `From ${t.where}`].map((x) => x.slice(0, 200)),
  }
  return { content: parsed.map((x) => (x as { data: SlideContent }).data), dataset, notes, traced }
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
- Only what the request is about; at most 3 tables. If no passage holds the figures asked for, answer {"tables": [], "missing": "<what is missing, plainly>"}.
- input.problems, when present, lists what was wrong with your previous answer: fix exactly that.
Answer with ONE JSON object, for example {"tables":[{"passage":"p7","title":"Revenue by year","header":["Year","Revenue (USD millions)"],"rows":[["2021","210"],["2022","245"]]}]}.`

/**
 * What is wrong with a table read out of a passage (nothing = it may be used): every figure in its cells must be written in that passage, and the items it names must be words of the
 * passage. Code checks; the model is only trusted to have copied.
 */
export function extractedProblems(t: { header: string[]; rows: string[][] }, passage: Passage | undefined): string[] {
  if (!passage) return ['that passage id does not exist']
  const problems: string[] = []
  for (const r of t.rows) {
    for (const c of r) { const bad = figuresInTextNotIn(c, passage.text); if (bad.length) problems.push(`"${c}" is not written in passage ${passage.id} (${bad.join(', ')} is not there)`) }
    const label = (r[0] ?? '').trim()
    if (label && !/\d/.test(label) && !passage.text.toLowerCase().includes(label.toLowerCase())) problems.push(`the item "${label}" is not a word of passage ${passage.id}`)
  }
  return problems.slice(0, 6)
}

/** reads figures written in text into tables, checked by code; one more try with the problems named; what is still wrong is dropped, never used */
async function readFromText(ctx: RunCtx, v: V, texts: Passage[]): Promise<{ tables: DataTable[]; missing?: string | undefined; read: boolean }> {
  const all = [...texts, ...slidePassages(ctx), ...(/\d/.test(ctx.instruction) ? [{ id: 'message', title: 'Your message', where: 'your message', locator: 'your message', text: ctx.instruction, origin: 'message' as const }] : [])]
  // what the person attached or linked is ALL the reader sees when it holds figures ("use the attached PDF" never reads a slide's sentence instead); otherwise every passage
  const pointed = all.filter((p) => p.attached && /\d/.test(p.text))
  const passages = rankPassages(pointed.length ? pointed : all, [v.about, ctx.instruction].join(' '))
  if (!passages.length) return { tables: [], read: false }
  let problems: string[] = []
  for (let attempt = 0; attempt < 2; attempt++) {
    // the cheap model: copying figures out of a passage is simple, and code checks every one of them (a failed read is said, never guessed around)
    let out: z.infer<typeof extractOutput>
    try { out = await ctx.write({ card: 'visual_extract', rules: EXTRACT_RULES, route: 'fast', schema: extractOutput, input: { request: [v.about, ctx.instruction].filter(Boolean).join(' — ').slice(0, 600), passages: passages.map((p) => ({ id: p.id, where: p.where, text: p.text })), ...(problems.length ? { problems } : {}) } }) } catch { return { tables: [], read: false, missing: 'I could not read the text of your documents just now (the AI service is busy); please try again in a moment' } }
    if (!out.tables.length) return { tables: [], missing: out.missing, read: true }
    const checked = out.tables.map((t) => ({ t, p: passages.find((x) => x.id === t.passage) })).map((x) => ({ ...x, problems: extractedProblems(x.t, x.p) }))
    const good = checked.filter((x) => !x.problems.length)
    if (good.length === checked.length || attempt === 1) {
      return { read: true, tables: good.map(({ t, p }, k) => {
        const width = t.header.length
        const rows = t.rows.map((r) => Array.from({ length: width }, (_, i) => (r[i] ?? '').trim()))
        return { id: `text${k + 1}`, title: t.title || p!.title, where: p!.where, header: t.header, rows, columns: profileColumns(t.header, rows), origin: p!.origin === 'message' ? 'message' : p!.origin === 'slide' ? 'slide' : p!.origin, locator: p!.locator, ...(p!.sourceId ? { sourceId: p!.sourceId } : {}), ...(p!.url ? { url: p!.url } : {}) } satisfies DataTable
      }) }
    }
    problems = checked.flatMap((x) => x.problems)
  }
  return { tables: [], read: true }
}

export const visual: Capability<V> = {
  family: 'visual', values: VALUES.visual, scope: 'none', cost: 'writing',
  async run(ctx, _ids, v): Promise<Step> {
    // 1. FIND
    const found = [...deckTables(ctx), ...((await ctx.dataTables?.()) ?? [])]
    // where the person said the figures are is a PREFERENCE, never a reason to miss them: an attached link is a source, a pasted link is a page, and people call both "the page" or
    // "the attached data"; when nothing is where they said, every table found is used
    const numeric = found.filter((t) => t.columns.some((c) => c.kind === 'number'))
    const said = (t: DataTable) => v.from === 'any' || (v.from === 'message' ? t.origin === 'message' : v.from === 'slides' ? t.origin === 'slide' : t.origin === 'source' || t.origin === 'page')
    let tables = numeric.some(said) ? numeric.filter(said) : numeric
    // figures WRITTEN IN TEXT are read only when no table answers the request (no table at all, or the choosing call says the figures are not in them): one more AI read, charged
    let readText = false, textMissing: string | undefined
    const texts = (await ctx.dataTexts?.()) ?? []
    // read at most ONCE per request (it is a model call, and charged)
    let textTried = false
    const fromText = async () => { if (textTried) return []; textTried = true; const r = await readFromText(ctx, v, texts); readText ||= r.read; textMissing = r.missing; return r.tables }
    // WHAT THE PERSON POINTS AT COMES FIRST: a file attached to this message (or the documents they say the figures are in) with figures only in its text is read BEFORE choosing
    // among the deck's own tables ("use the attached PDF" must never chart the template's sample chart)
    const docTables = tables.filter((t) => t.attached || (t.origin === 'page'))
    const pointedText = texts.some((p) => p.attached && /\d/.test(p.text))
    if (!docTables.length && (pointedText || ((v.from === 'sources' || v.from === 'page') && !tables.some((t) => t.origin === 'source' || t.origin === 'page')))) {
      const read = await fromText()
      if (read.length) tables = [...read, ...tables]
    }
    if (!tables.length) tables = await fromText()
    if (!tables.length) {
      if (textMissing) return { ops: [], refused: [`I could not make that: ${textMissing}. Send those figures, or attach the file that has them.`], written: readText ? 1 : 0 }
      if (readText) return { ops: [], refused: ['I read the text of your documents, pages and slides but could not find those figures written there (each figure I take must be written in the text, exactly). Type the figures, or tell me where they are.'], written: 1 }
      const looked = [...new Set(found.map((t) => t.where))]
      return { ops: [], refused: [`I found no table of figures to chart${looked.length ? ` in ${looked.slice(0, 3).join(', ')}` : ' in your message, your slides or anything attached'}. Type the figures, or attach the file or link that has them, and I will build it from those.`] }
    }
    // 2. CHOOSE (names only), with one more try when a name does not exist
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
      if (pick.table === 'none' || pick.missing) {
        const names = [...new Set(tables.map((t) => `${t.title} (${t.where})`))].slice(0, 3).join('; ')
        return { ops: [], refused: [`I could not make that: ${pick.missing ?? 'the figures you asked for are not in the data I found'}. I looked at ${names}. Send those figures, or tell me to chart what is there.`] }
      }
      const t = tables.find((x) => x.id === pick.table)
      if (!t) { problems = [`There is no table "${pick.table}"; the ids are: ${tables.map((x) => x.id).join(', ')}.`]; continue }
      // 3. BUILD
      if (!pick.title) pick = { ...pick, title: t.title.slice(0, 90) }
      const b = build(t, pick, v, ctx.newId, ctx.virtual.sources.map((s) => s.id))
      if ('problems' in b) { problems = b.problems; continue }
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
          return { ops: [], traced: b.traced, written: readText ? 1 : 0, slideOps: { elementChanges: placed.changes, datasets: [b.dataset] }, applied: [`Added ${what} on slide ${n}`], notes: [`Put ${what} on slide ${n}, made from ${t.where} with its own figures.`, ...b.notes.filter((x) => !/own slide right after/.test(x))] }
        }
        b.notes.push(`Slide ${n} has no free room for it (${placed.why}), so it is on a new slide right after it; nothing was shrunk to fit.`)
        afterId = here.id
      } else if (v.where === 'this_slide') b.notes.push('Figure cards need a slide of their own, so it is on a new slide right after this one.')
      const ops: Step['ops'] = []
      const added: string[] = []
      let prev = afterId
      for (const content of b.content) { const id = ctx.newId(); ops.push({ op: 'add_slide', id, afterSlideId: prev, content }); added.push(id); prev = id }
      const what = [v.make.includes('chart') ? 'a chart' : '', v.make.includes('table') ? 'a table' : '', v.make.includes('kpis') ? 'figure cards' : ''].filter(Boolean).join(' and ').replace(/ and (?=.* and )/, ', ')
      return { ops, added, written: b.content.length + (readText ? 1 : 0), traced: b.traced, slideOps: { datasets: [b.dataset] }, notes: [`Made ${what} from ${t.where}, using its own figures.`, ...(t.id.startsWith('text') ? [`The figures were read from the text of ${t.where}, and each one was checked against it.`] : []), ...b.notes] }
    }
    return { ops: [], refused: [`I could not match your request to the data I found (${problems[0] ?? 'no matching columns'}). Tell me which figures to show.`] }
  },
}
