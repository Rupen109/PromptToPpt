import { and, count, eq, inArray, like, sql } from 'drizzle-orm'
import type { Presentation } from '@prompttoppt/validation'
import { usedOnBySource } from '../assistant/context.ts'
import { db } from '../db/index.ts'
import { sourceChunk, sourceDocument, sourceTable } from '../db/schema.ts'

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
  const used = usedOnBySource(doc)
  return cited.map((s): SourceView => {
    const d = docs.find((x) => x.id === s.id)
    if (!d) return { id: s.id, kind: kindOf(s.type), type: s.type, title: s.title, ...(s.url ? { url: s.url } : {}), status: 'missing', parts: 0, tables: 0, charts: 0, can: 'This source no longer exists, so nothing can be taken from it. The slides keep their citations.', usedOn: used.get(s.id) ?? [] }
    const parts = Number(chunkCounts.find((c) => c.id === d.id)?.n ?? 0)
    const tc = tableCounts.find((c) => c.id === d.id)
    const tables = Number(tc?.n ?? 0), charts = Number(tc?.charts ?? 0)
    const failed = d.status !== 'ready'
    const missingPages = failed || d.type !== 'pdf' ? [] : missingPagesOf(d.pagesTotal, locs.filter((x) => x.id === d.id).map((x) => x.locator), tlocs.filter((x) => x.id === d.id).map((x) => x.locator))
    const partial = !failed && (missingPages.length > 0 || d.truncated)
    return {
      id: d.id, kind: kindOf(d.type), type: d.type, title: d.title, ...(d.url ? { url: d.url } : {}), status: failed ? 'failed' : partial ? 'partial' : 'ready', ...(missingPages.length ? { missingPages } : {}), ...(d.truncated ? { truncated: true } : {}), ...(failed && d.error ? { error: d.error.slice(0, 200) } : {}),
      parts, tables, charts, can: failed ? 'It could not be read, so nothing can be taken from it.' : [canSentence(d.type, tables, charts, parts), missingPages.length ? `No text was found on page${missingPages.length === 1 ? '' : 's'} ${missingPages.slice(0, 8).join(', ')}${missingPages.length > 8 ? '…' : ''} (scans or pictures): read ${missingPages.length === 1 ? 'it' : 'them'} as pictures` : '', d.truncated ? 'the text was cut at the size limit, so the end of the file is not included' : ''].filter(Boolean).join('; '), usedOn: used.get(d.id) ?? [], addedAt: d.createdAt.toISOString(),
    }
  })
}
