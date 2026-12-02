import { and, count, eq, inArray, like, sql } from 'drizzle-orm'
import type { Presentation } from '@prompttoppt/validation'
import { usedOnBySource } from '../assistant/context.ts'
import { db } from '../db/index.ts'
import { sourceChunk, sourceDocument, sourceTable } from '../db/schema.ts'
import { renderAvailable } from './render.ts'
import { describeChange, newerVersions } from './versions.ts'

/**
 * The deck's SOURCE REGISTRY as the person sees it (the panel in Edit with AI): every source the deck cites, whether it is ready, what could be taken from it, and what has already been
 * made from it. Facts only, read from what is stored: no text and no figures leave here, and only the deck owner's sources are looked up (a source id of someone else is "missing").
 */
export interface SourceView {
  id: string
  kind: 'file' | 'link' | 'picture' | 'text' | 'recording'
  type: string
  title: string
  url?: string | undefined
  /** ready: read and usable; partial: usable, but not every page was read (see missingPages / truncated); failed: could not be read (error says why); missing: the deck cites it but it no longer exists (deleted) */
  status: 'ready' | 'partial' | 'failed' | 'missing'
  /** partial: the pages (of a paged file) that gave no text and have not been read as pictures yet (at most 50), and whether the text was cut at the size limit */
  missingPages?: number[] | undefined
  truncated?: boolean | undefined
  error?: string | undefined
  /** pieces of text kept (pages, sections, slides) */
  parts: number
  tables: number
  charts: number
  /** a plain sentence about what the assistant can take from it */
  can: string
  /** the slides that already hold a chart or table made from it */
  usedOn: number[]
  addedAt?: string | undefined
  /** versions (sources/versions.ts): the version this is, when its content was read, when it was last used or checked, and the newer version if there is one (NOT used until the person moves the deck to it) */
  version: number
  retrievedAt?: string | undefined
  lastAccessedAt?: string | undefined
  lastCheckedAt?: string | undefined
  newer?: { id: string; version: number; retrievedAt: string; change: string } | undefined
  /** a web page can be fetched again; a file can be replaced by a new file */
  canRefetch: boolean
  canReplace: boolean
  /** a web page can be read with a browser (this server has one) to get charts a script draws */
  canRender: boolean
  /** PDF: pages whose text names a figure or chart and that have no table of figures and no picture reading yet (candidates for "read the charts on these pages"), and the pages already read as pictures */
  chartPages?: number[] | undefined
  picturePages?: number[] | undefined
  /** 'browser' when the page was read with a browser; what could not be read then */
  readMode: 'static' | 'browser'
  limitations?: string[] | undefined
}

const kindOf = (type: string): SourceView['kind'] => (type === 'url' ? 'link' : type === 'image' ? 'picture' : type === 'text' ? 'text' : type === 'transcript' ? 'recording' : 'file')

/** the pages of a paged source that are still unread: no text kept for them and no picture reading of them (pure, tested) */
export function missingPagesOf(total: number | null, textLocators: (string | null)[], tableLocators: string[]): number[] {
  if (!total || total < 1) return []
  const have = new Set<number>()
  for (const l of textLocators) { const m = /^p\. (\d+)( \(picture\))?$/.exec(l ?? ''); if (m) have.add(Number(m[1])) }
  for (const l of tableLocators) { const m = /^p\. (\d+) \(/.exec(l); if (m) have.add(Number(m[1])) }
  const out: number[] = []
  for (let n = 1; n <= total && out.length < 50; n++) if (!have.has(n)) out.push(n)
  return out
}

/** the pages of a PDF that look like chart pages (a caption names a figure or chart) and still need a picture reading, and the pages already read as pictures (pure, tested) */
/** a caption that names a figure or chart (a regular expression, passed as a parameter: it is not an escape sequence in a template) */
const CAPTION = '(^|[^a-z])(figure|fig\\.|chart|graph)\\s*\\d+'

export function pdfPages(captioned: (string | null)[], textLocators: (string | null)[], tableLocators: string[]): { chartPages?: number[]; picturePages?: number[] } {
  const pageOf = (l: string | null | undefined, re: RegExp) => { const m = re.exec(l ?? ''); return m ? Number(m[1]) : null }
  const picture = new Set<number>()
  for (const l of [...textLocators, ...tableLocators]) { const n = pageOf(l, /^p\. (\d+) \((?:chart )?picture\)/); if (n) picture.add(n) }
  const withTable = new Set(tableLocators.map((l) => pageOf(l, /^p\. (\d+) — table/)).filter((n): n is number => !!n))
  const chart = [...new Set(captioned.map((l) => pageOf(l, /^p\. (\d+)$/)).filter((n): n is number => !!n))].filter((n) => !withTable.has(n) && !picture.has(n)).sort((a, b) => a - b).slice(0, 200)
  return { ...(chart.length ? { chartPages: chart } : {}), ...(picture.size ? { picturePages: [...picture].sort((a, b) => a - b) } : {}) }
}

export function canSentence(type: string, tables: number, charts: number, parts: number): string {
  const t = tables - charts
  const found = [t > 0 ? `${t} table${t === 1 ? '' : 's'}` : '', charts > 0 ? `${charts} chart${charts === 1 ? '' : 's'}` : ''].filter(Boolean).join(' and ')
  if (found) return `${found} found, ${parts} part${parts === 1 ? '' : 's'} of text`
  if (type === 'pdf') return `${parts} page${parts === 1 ? '' : 's'} of text; no tables of figures were found (charts drawn as pictures are not read: attach a screenshot of the chart)`
  if (type === 'image') return 'text read from the picture; no table found'
  return `${parts} part${parts === 1 ? '' : 's'} of text; no tables found`
}

export async function deckSourceRegistry(ownerId: string, doc: Pick<Presentation, 'sources' | 'slides' | 'datasets'>): Promise<SourceView[]> {
  const cited = doc.sources ?? []
  if (!cited.length) return []
  const ids = cited.map((s) => s.id)
  const docs = await db.select().from(sourceDocument).where(and(eq(sourceDocument.userId, ownerId), inArray(sourceDocument.id, ids)))
  const chunkCounts = await db.select({ id: sourceChunk.sourceId, n: count() }).from(sourceChunk).where(inArray(sourceChunk.sourceId, docs.map((d) => d.id))).groupBy(sourceChunk.sourceId)
  const tableCounts = await db.select({ id: sourceTable.sourceId, n: count(), charts: sql<number>`count(*) filter (where ${like(sourceTable.locator, '%chart%')})` }).from(sourceTable).where(inArray(sourceTable.sourceId, docs.map((d) => d.id))).groupBy(sourceTable.sourceId)
  const locs = await db.selectDistinct({ id: sourceChunk.sourceId, locator: sourceChunk.locator }).from(sourceChunk).where(inArray(sourceChunk.sourceId, docs.map((d) => d.id)))
  const tlocs = await db.select({ id: sourceTable.sourceId, locator: sourceTable.locator }).from(sourceTable).where(inArray(sourceTable.sourceId, docs.map((d) => d.id)))
  const pdfIds = docs.filter((d) => d.type === 'pdf').map((d) => d.id)
  const captioned = pdfIds.length ? await db.selectDistinct({ id: sourceChunk.sourceId, locator: sourceChunk.locator }).from(sourceChunk).where(and(inArray(sourceChunk.sourceId, pdfIds), sql`${sourceChunk.text} ~* ${CAPTION}`)) : []
  const used = usedOnBySource(doc)
  const canRender = await renderAvailable()
  const newer = await newerVersions(ownerId, docs.map((d) => d.id))
  return cited.map((s): SourceView => {
    const d = docs.find((x) => x.id === s.id)
    if (!d) return { id: s.id, kind: kindOf(s.type), type: s.type, title: s.title, ...(s.url ? { url: s.url } : {}), status: 'missing', version: 1, canRefetch: false, canReplace: false, canRender: false, readMode: 'static', parts: 0, tables: 0, charts: 0, can: 'This source no longer exists, so nothing can be taken from it. The slides keep their citations.', usedOn: used.get(s.id) ?? [] }
    const parts = Number(chunkCounts.find((c) => c.id === d.id)?.n ?? 0)
    const tc = tableCounts.find((c) => c.id === d.id)
    const tables = Number(tc?.n ?? 0), charts = Number(tc?.charts ?? 0)
    const failed = d.status !== 'ready'
    const missingPages = failed || d.type !== 'pdf' ? [] : missingPagesOf(d.pagesTotal, locs.filter((x) => x.id === d.id).map((x) => x.locator), tlocs.filter((x) => x.id === d.id).map((x) => x.locator))
    const partial = !failed && (missingPages.length > 0 || d.truncated)
    const pp = d.type === 'pdf' && !failed ? pdfPages(captioned.filter((x) => x.id === d.id).map((x) => x.locator), locs.filter((x) => x.id === d.id).map((x) => x.locator), tlocs.filter((x) => x.id === d.id).map((x) => x.locator)) : {}
    return {
      id: d.id, kind: kindOf(d.type), type: d.type, title: d.title, ...(d.url ? { url: d.url } : {}), status: failed ? 'failed' : partial ? 'partial' : 'ready', ...(missingPages.length ? { missingPages } : {}), ...(d.truncated ? { truncated: true } : {}), ...(failed && d.error ? { error: d.error.slice(0, 200) } : {}),
      version: d.version, retrievedAt: (d.retrievedAt ?? d.createdAt).toISOString(), ...(d.lastAccessedAt ? { lastAccessedAt: d.lastAccessedAt.toISOString() } : {}), ...(d.lastCheckedAt ? { lastCheckedAt: d.lastCheckedAt.toISOString() } : {}),
      ...(newer.get(d.id) ? { newer: { id: newer.get(d.id)!.id, version: newer.get(d.id)!.version, retrievedAt: (newer.get(d.id)!.retrievedAt ?? newer.get(d.id)!.createdAt).toISOString(), change: newer.get(d.id)!.changeSummary ? describeChange(newer.get(d.id)!.changeSummary!) : '' } } : {}),
      readMode: d.readMode === 'browser' ? 'browser' : 'static', ...(d.limitations?.length ? { limitations: d.limitations } : {}), canRender: canRender && d.type === 'url' && !!d.url,
      ...pp,
      canRefetch: d.type === 'url' && !!d.url, canReplace: ['pdf', 'pptx', 'docx', 'xlsx', 'csv', 'text', 'email'].includes(d.type),
      parts, tables, charts, can: failed ? 'It could not be read, so nothing can be taken from it.' : [canSentence(d.type, tables, charts, parts), missingPages.length ? `No text was found on page${missingPages.length === 1 ? '' : 's'} ${missingPages.slice(0, 8).join(', ')}${missingPages.length > 8 ? '…' : ''} (scans or pictures): read ${missingPages.length === 1 ? 'it' : 'them'} as pictures` : '', d.truncated ? 'the text was cut at the size limit, so the end of the file is not included' : '', pp.chartPages?.length ? `${pp.chartPages.length} page${pp.chartPages.length === 1 ? '' : 's'} name a figure or chart that is drawn as a picture (not read yet)` : ''].filter(Boolean).join('; '), usedOn: used.get(d.id) ?? [], addedAt: d.createdAt.toISOString(),
    }
  })
}
