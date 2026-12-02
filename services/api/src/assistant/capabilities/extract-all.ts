import { DATA_TOGETHER } from '@prompttoppt/theme'
import { cellValue, type Dataset, type SlideContent } from '@prompttoppt/validation'
import { MAX_ADDED_SLIDES } from '../../ai/ai-assist.ts'
import type { Question } from '../resolve.ts'
import type { Continuation, DataTable, RunCtx, Step } from './types.ts'
import { build, defaultChoice, type V } from './visual.ts'

/**
 * "Add ALL the charts and tables of this source": a long job done in PARTS, each part an ordinary, checked deck change.
 *
 * The inventory is the source's own tables (source_table: sheets, Word and PowerPoint tables, the figures of native charts, web tables, tables read off pictures), in the order
 * the source has them. What is DONE is not kept in a job row that could drift from the deck: it is read from the deck itself (a dataset that cites the source and the table's place
 * is a table that is already in). So progress survives a refresh, a second click on "Part 2" adds only what is still missing, a failed part leaves nothing half-done (an item
 * counts only once its slide is in the saved deck), and an item the person deleted is not forced back (it stays done: it was added once).
 * Every part is made by CODE from the source's own cells: no model call, nothing re-worded, nothing rounded.
 */
export const PART = { items: MAX_ADDED_SLIDES, slides: MAX_ADDED_SLIDES, rowsPerSlide: 16, columnsPerSlide: 8 } as const

/** chart = drawn as a chart; table = shown as a table; both = a chart with its exact table (one slide when they fit together, else the chart and then the table's own slides) */
export interface Item { key: string; table: DataTable; kind: 'chart' | 'table' | 'both'; slides: number }

const keyOf = (t: DataTable) => `${t.sourceId}|${t.locator}`
/** a chart of the source itself (the figures of a native PowerPoint or Word chart, kept as a table with "(chart)" in its place) */
export const isNativeChart = (t: DataTable) => /\bchart\b/i.test(t.locator)
/** figures worth a chart: at least two rows, one column of words or dates to run along and one of figures */
export const chartable = (t: DataTable) => t.rows.length >= 2 && t.columns.some((c) => c.kind === 'number') && t.columns.some((c) => c.kind !== 'number')
const fitsTogether = (t: DataTable) => t.rows.length <= Math.min(PART.rowsPerSlide, DATA_TOGETHER.rows) && t.header.length <= Math.min(PART.columnsPerSlide, DATA_TOGETHER.columns)
const tableSlideCount = (t: DataTable) => Math.max(1, Math.ceil(t.rows.length / PART.rowsPerSlide))
/** the slides an item is expected to take (the real count is known once it is built; a part never goes over the limit) */
const slidesFor = (t: DataTable, kind: Item['kind']) => (kind === 'chart' ? 1 : kind === 'table' ? tableSlideCount(t) : fitsTogether(t) ? 1 : 1 + tableSlideCount(t))

/** what the person asked for, applied to every table of the source. Charts AND tables: a native chart is a chart, a table of figures is a chart with its exact table, a table of words is a table. Only charts: native charts and tables of figures are drawn, a table of words is left out (counted, said). Only tables: every table except the native charts. */
export function inventory(tables: DataTable[], make: V['make']): { items: Item[]; left: DataTable[] } {
  const wantChart = make.includes('chart'), wantTable = make.includes('table')
  const items: Item[] = [], left: DataTable[] = []
  for (const t of tables) {
    const kind: Item['kind'] | null = isNativeChart(t) ? (wantChart ? 'chart' : null) : wantChart && wantTable ? (chartable(t) ? 'both' : 'table') : wantTable ? 'table' : wantChart && chartable(t) ? 'chart' : null
    if (kind) items.push({ key: keyOf(t), table: t, kind, slides: slidesFor(t, kind) }); else left.push(t)
  }
  return { items, left }
}

/** the tables of the source that the deck already holds: from the datasets that cite the source and the table's place */
export const doneKeys = (virtual: Pick<RunCtx['virtual'], 'datasets'>): Set<string> => new Set((virtual.datasets ?? []).flatMap((d) => (d.sources ?? []).map((s) => `${s.sourceId}|${s.locator ?? ''}`)))

/** the parts the items fall into: a part holds up to 5 slides (the most one answer may add), whatever mixes (a big table takes several slides) */
export function partition<T extends { slides: number }>(items: T[]): T[][] {
  const out: T[][] = []
  let cur: T[] = [], slides = 0
  for (const it of items) {
    if (cur.length && (cur.length >= PART.items || slides + it.slides > PART.slides)) { out.push(cur); cur = []; slides = 0 }
    cur.push(it); slides += it.slides
  }
  if (cur.length) out.push(cur)
  return out
}

/** a table as slides: every row, in order, `rowsPerSlide` at a time with the header repeated; the dataset keeps every cell exactly as the source has it */
export function tableSlides(t: DataTable, newId: () => string, deckSourceIds: string[]): { contents: SlideContent[]; dataset: Dataset; notes: string[] } {
  const notes: string[] = []
  const datasetId = newId()
  const header = t.header.slice(0, PART.columnsPerSlide).map((h) => h.slice(0, 60))
  if (t.header.length > PART.columnsPerSlide) notes.push(`${t.title} has ${t.header.length} columns; a slide shows the first ${PART.columnsPerSlide} and the saved data has them all.`)
  const pages = Math.max(1, Math.ceil(t.rows.length / PART.rowsPerSlide))
  const contents = Array.from({ length: pages }, (_, k) => ({
    layout: 'data' as const,
    title: (pages > 1 ? `${t.title.slice(0, 70)} (${k + 1} of ${pages})` : t.title).slice(0, 90),
    table: { header, rows: t.rows.slice(k * PART.rowsPerSlide, (k + 1) * PART.rowsPerSlide).map((r) => header.map((_, i) => String(r[i] ?? '').slice(0, 120))) },
    note: `Source: ${t.where}`.slice(0, 160),
    datasetId, speakerNotes: '', sources: [],
  })) as unknown as SlideContent[]
  const dataset: Dataset = {
    id: datasetId, title: t.title.slice(0, 160),
    columns: t.columns.slice(0, 24).map((c) => ({ name: c.name.slice(0, 80), kind: c.kind, ...(c.unit ? { unit: c.unit } : {}) })),
    rows: t.rows.slice(0, 200).map((r) => t.columns.slice(0, 24).map((c, i) => (c.kind === 'number' ? (cellValue(r[i] ?? '', { kind: 'number' }) as number | null) : String(r[i] ?? '').slice(0, 200)))),
    origin: 'sources',
    sources: t.sourceId && deckSourceIds.includes(t.sourceId) ? [{ sourceId: t.sourceId, locator: t.locator.slice(0, 120) }] : [],
    notes: [(t.url ? `From ${t.url} (${t.locator})` : `From ${t.where}`).slice(0, 200)],
  } as Dataset
  return { contents, dataset, notes }
}

/** the source's tables by source: the ones attached to this message when there are any, else all the deck's */
function sourcesIn(found: DataTable[], v: V): { id: string; title: string; tables: DataTable[] }[] {
  const by = new Map<string, DataTable[]>()
  for (const t of found) if (t.origin === 'source' && t.sourceId) by.set(t.sourceId, [...(by.get(t.sourceId) ?? []), t])
  let groups = [...by].map(([id, tables]) => ({ id, title: tables[0]!.where.split(' — ')[0] ?? id, tables }))
  if (v.sourceId) return groups.filter((g) => g.id === v.sourceId)
  const attached = groups.filter((g) => g.tables.some((t) => t.attached))
  if (attached.length) groups = attached
  return groups
}

const WORDS = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export async function runAll(ctx: RunCtx, v: V): Promise<Step> {
  ctx.progress?.('Listing every chart and table of your source')
  const found = (await ctx.dataTables?.()) ?? []
  const groups = sourcesIn(found, v)
  if (!groups.length) return { ops: [], refused: ['I found no tables or chart figures in the sources attached to this deck. A PDF is read as text (its tables are not separated yet): attach the Excel, Word or PowerPoint file, or a web page that has them, or tell me which figures to chart.'] }
  if (groups.length > 1) {
    const q: Question = {
      text: `Which source should I take every ${v.make.includes('table') && !v.make.includes('chart') ? 'table' : v.make.includes('chart') && !v.make.includes('table') ? 'chart' : 'chart and table'} from? ${groups.map((g) => `"${g.title}" has ${WORDS(g.tables.length, 'table', 'tables')}`).join('; ')}.`,
      options: groups.slice(0, 4).map((g) => ({ label: g.title.slice(0, 50), reply: `Add all the charts and tables from "${g.title}"`, confirm: { kind: 'proceed' as const, tasks: [{ family: 'visual', targets: [], values: { ...v, all: true, from: 'sources', sourceId: g.id } }], later: [] } })),
    }
    return { ops: [], ask: q }
  }
  const g = groups[0]!
  const { items, left } = inventory(g.tables, v.make)
  if (!items.length) return { ops: [], refused: [`${g.title} has ${WORDS(g.tables.length, 'table', 'tables')}, but none of them is ${v.make.includes('table') ? 'a table I can add' : 'a table of figures I can draw as a chart'}. Ask for the tables instead, or say which figures to chart.`] }
  const done = doneKeys(ctx.virtual)
  const pending = items.filter((i) => !done.has(i.key))
  const doneItems = items.filter((i) => done.has(i.key))
  if (!pending.length) return { ops: [], already: [`Every ${WORDS(items.length, 'chart or table', 'charts and tables')} of ${g.title} is already in this deck.`] }

  // the plan's slide limit per deck: a part never adds slides the server would refuse to save
  const room = ctx.maxSlides ? ctx.maxSlides - ctx.virtual.slides.length : Number.POSITIVE_INFINITY
  if (room <= 0) return { ops: [], refused: [`Your plan allows up to ${ctx.maxSlides} slides per presentation and this deck has ${ctx.virtual.slides.length}, so nothing more can be added. ${pending.length} of ${items.length} ${pending.length === 1 ? 'item is' : 'items are'} still left from ${g.title}: delete slides you do not need, or move to a bigger plan, and ask for the next part.`] }
  const batch = partition(pending)[0]!
  const part = partition(doneItems).length + 1
  const parts = part - 1 + partition(pending).length
  ctx.progress?.(`Adding part ${part} of ${parts}`, 0, batch.length)

  const deckIds = ctx.virtual.sources.map((s) => s.id)
  // the new slides follow the last slide already made from this source (so the parts read in order), else the slide on screen
  const cites = new Set(g.tables.map((t) => t.sourceId))
  const lastMade = ctx.virtual.slides.map((s, i) => ({ s, i })).filter(({ s }) => (s.content as { datasetId?: string } | undefined)?.datasetId && (ctx.virtual.datasets ?? []).some((d) => d.id === (s.content as { datasetId?: string }).datasetId && (d.sources ?? []).some((r) => cites.has(r.sourceId)))).at(-1)
  let prev: string | null = lastMade?.s.id ?? ctx.state.focus.current ?? ctx.virtual.slides.at(-1)?.id ?? null
  const ops: Step['ops'] = []
  const datasets: Dataset[] = []
  const notes: string[] = []
  const traced: string[] = []
  const added: string[] = []
  let charts = 0, tables = 0
  const failed: string[] = []
  let skippedForRoom = 0
  for (const it of batch) {
    let contents: SlideContent[] | null = null
    const chartOf = () => {
      const mk = { ...v, make: ['chart'] as V['make'] }
      const pick = defaultChoice([it.table], mk)
      const b = pick ? build(it.table, pick, mk, ctx.newId, deckIds) : null
      return b && !('problems' in b) && !('ask' in b) ? b : null
    }
    if (it.kind === 'chart') {
      const b = chartOf()
      if (b) { contents = b.content as SlideContent[]; datasets.push(b.dataset); traced.push(...b.traced); notes.push(...b.notes.map((n) => `${it.table.title}: ${n}`)) }
    } else if (it.kind === 'both' && fitsTogether(it.table)) {
      // one slide: the chart and the table's own rows side by side (the same builder as a single "chart and table" request, with the table shown whole)
      const mk = { ...v, make: ['chart', 'table'] as V['make'] }
      const pick = defaultChoice([it.table], mk)
      const b = pick ? build(it.table, { ...pick, tableView: 'full' }, mk, ctx.newId, deckIds) : null
      if (b && !('problems' in b) && !('ask' in b)) { contents = b.content as SlideContent[]; datasets.push(b.dataset); traced.push(...b.traced); notes.push(...b.notes.map((n) => `${it.table.title}: ${n}`)) }
    } else if (it.kind === 'both') {
      // too big to sit beside a chart: the chart, then every row of the table on slides of its own
      const b = chartOf()
      if (b) { const s = tableSlides(it.table, ctx.newId, deckIds); contents = [...(b.content as SlideContent[]), ...s.contents.map((c) => ({ ...c, datasetId: (b.dataset as Dataset).id }) as SlideContent)]; datasets.push(b.dataset); traced.push(...b.traced); notes.push(...s.notes) }
    } else {
      const s = tableSlides(it.table, ctx.newId, deckIds)
      contents = s.contents; datasets.push(s.dataset); notes.push(...s.notes); traced.push(`${it.table.title}\n${it.table.header.join(' | ')}\n${it.table.rows.map((r) => r.join(' | ')).join('\n')}`)
    }
    if (!contents) { failed.push(it.table.title); continue }
    // an answer may add only so many slides: an item that would not fit whole waits for the next part (its dataset is not kept either)
    if (added.length + contents.length > Math.min(PART.slides, room) && (added.length || contents.length > room)) { datasets.pop(); skippedForRoom++; continue }
    if (it.kind !== 'table') charts++
    if (it.kind !== 'chart') tables++
    for (const content of contents) { const id = ctx.newId(); ops.push({ op: 'add_slide', id, afterSlideId: prev, content }); added.push(id); prev = id }
  }
  if (!ops.length && skippedForRoom) return { ops: [], refused: [`Your plan allows up to ${ctx.maxSlides} slides per presentation and the next item needs more room than this deck has left (${Math.max(0, room)}). Delete slides you do not need, or move to a bigger plan.`] }
  if (!ops.length) return { ops: [], refused: [`I could not build ${failed.slice(0, 3).join(', ')} from the source's own figures, so nothing was added. Tell me which figures to chart.`] }

  const madeNow = batch.length - failed.length - skippedForRoom
  const remaining = pending.length - madeNow
  const doneNow = doneItems.length + madeNow
  const counts = [charts ? WORDS(charts, 'chart', 'charts') : '', tables ? WORDS(tables, 'table', 'tables') : ''].filter(Boolean).join(' and ')
  if (skippedForRoom && Number.isFinite(room)) notes.push(`Your plan allows up to ${ctx.maxSlides} slides per presentation, so this part stops at ${ctx.virtual.slides.length + added.length}; the rest waits for room.`)
  if (failed.length) notes.push(`Could not build ${failed.slice(0, 3).join(', ')} from the source's figures; ${failed.length === 1 ? 'it stays' : 'they stay'} in the list of what is left.`)
  if (left.length) notes.push(`${WORDS(left.length, 'table', 'tables')} of the source ${left.length === 1 ? 'is' : 'are'} not included: ${v.make.includes('chart') && !v.make.includes('table') ? 'tables of words are not drawn as charts (ask for tables to add them)' : 'not asked for'}.`)
  const step: Step = {
    ops, added, written: 0, traced, slideOps: { datasets }, notes: [`Part ${part}${remaining ? ` of ${parts}` : ''}: added ${counts} from ${g.title}, each with the source's own figures and its place (${[...new Set(batch.map((i) => i.table.locator))].slice(0, 4).join(', ')}${batch.length > 4 ? '…' : ''}). ${doneNow} of ${items.length} are in the deck${remaining ? `, ${remaining} left` : ': that is all of them'}.`, ...notes],
  }
  const wording = v.make.includes('table') && !v.make.includes('chart') ? 'tables' : v.make.includes('chart') && !v.make.includes('table') ? 'charts' : 'charts & tables'
  const values = { ...v, all: true, from: 'sources', sourceId: g.id }
  const next = part + 1
  const doneKeysAfter = new Set(doneItems.map((i) => i.key))
  const countOf = (pick: (i: Item) => boolean) => items.filter((i) => pick(i) && doneKeysAfter.has(i.key)).length
  // the progress is always shown, also at the end (then without a button: "all of them are in")
  step.continuation = {
    sourceId: g.id, title: g.title, part, parts: remaining ? parts : part, total: items.length, done: doneNow, remaining,
    charts: countOf((i) => i.kind !== 'table') + charts, tables: countOf((i) => i.kind !== 'chart') + tables,
    label: remaining ? `Part ${next} – Add more ${wording}` : '', reply: remaining ? `Continue with part ${next}: add the next ${wording === 'charts & tables' ? 'charts and tables' : wording} from "${g.title}"` : '',
    task: { family: 'visual', targets: [], values },
  }
  return step
}

/** what the answer carries for the panel: the progress and the button, whose click sends the structured task back as a confirmation (the next part is never guessed from words) */
export const continuationView = (c: Continuation) => ({
  finished: c.remaining === 0, part: c.part, parts: c.parts, total: c.total, done: c.done, remaining: c.remaining, charts: c.charts, tables: c.tables, title: c.title,
  label: c.label, reply: c.reply, confirm: { kind: 'proceed' as const, tasks: [c.task], later: [] as string[] },
})
