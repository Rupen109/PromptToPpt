import { and, asc, eq, inArray } from 'drizzle-orm'
import type { DatasetColumn } from '@prompttoppt/validation'
import { db } from '../db/index.ts'
import { sourceChunk, sourceDocument, sourceTable } from '../db/schema.ts'
import { tableRows } from './store.ts'
import { capTables, tablesFromPipes, type RawTable } from './tables.ts'

/** A table from one of a person's sources, with what each column holds (docs/AI_DATA_VISUALS.md, stage D2). */
export interface SourceTable {
  id: string
  sourceId: string
  sourceTitle: string
  sourceType: string
  locator: string
  title: string
  header: string[]
  rows: string[][]
  columns: DatasetColumn[]
  origin: 'file' | 'text' | 'picture'
}

/**
 * Tables of a source saved before tables were kept, rebuilt from its kept text where that text still holds them exactly: spreadsheet rows were kept as "a | b | c" lines with
 * the header repeated on every piece ("Sales (rows 2–41)"); Word tables and tables read off pictures as "a | b" lines. A web page's or PowerPoint's tables cannot be
 * rebuilt (their text did not keep the cells apart): adding the file or link again reads them.
 */
export function rebuildTables(type: string, chunks: readonly { locator: string | null; text: string }[]): RawTable[] {
  if (type === 'xlsx' || type === 'csv') {
    const sheets = new Map<string, { from: number; to: number; header: string; lines: string[] }>()
    for (const ch of chunks) {
      const m = /^(.*) \(rows (\d+)–(\d+)\)$/.exec(ch.locator ?? '')
      if (!m) continue
      const lines = ch.text.split('\n').filter((l) => l.trim() && !/^\(… /.test(l))
      const s = sheets.get(m[1]!)
      if (!s) { sheets.set(m[1]!, { from: Number(m[2]), to: Number(m[3]), header: lines[0] ?? '', lines: lines.slice(1) }); continue }
      s.to = Math.max(s.to, Number(m[3]))
      s.lines.push(...(lines[0] === s.header ? lines.slice(1) : lines))
    }
    return capTables([...sheets.entries()].flatMap(([name, s]) => tablesFromPipes([s.header, ...s.lines].join('\n'), `${name} (rows ${s.from}–${s.to})`, name).map((t, i, all) => ({ ...t, locator: all.length > 1 ? `${name} (rows ${s.from}–${s.to}) — table ${i + 1}` : `${name} (rows ${s.from}–${s.to})` }))))
  }
  if (type === 'docx' || type === 'image' || type === 'text' || type === 'email') return capTables(chunks.flatMap((ch) => tablesFromPipes(ch.text, ch.locator ?? 'document', ch.locator ?? 'Document')))
  return []
}

/**
 * The tables of a person's sources (only their own; unknown ids are ignored), in source order. A source saved before tables were kept gets them rebuilt from its text the
 * first time it is used (rebuildTables), and is marked so that is never tried again.
 */
export async function sourceTables(userId: string, sourceIds: readonly string[]): Promise<SourceTable[]> {
  if (!sourceIds.length) return []
  const docs = await db.select().from(sourceDocument).where(and(eq(sourceDocument.userId, userId), inArray(sourceDocument.id, [...sourceIds])))
  for (const d of docs.filter((x) => x.tablesVersion === 0)) {
    const chunks = await db.select({ locator: sourceChunk.locator, text: sourceChunk.text }).from(sourceChunk).where(eq(sourceChunk.sourceId, d.id)).orderBy(asc(sourceChunk.ordinal))
    const rebuilt = rebuildTables(d.type, chunks)
    await db.transaction(async (tx) => {
      if (rebuilt.length) await tx.insert(sourceTable).values(tableRows(d.id, rebuilt, 'text'))
      await tx.update(sourceDocument).set({ tablesVersion: 1 }).where(eq(sourceDocument.id, d.id))
    })
  }
  if (!docs.length) return []
  const rows = await db.select().from(sourceTable).where(inArray(sourceTable.sourceId, docs.map((d) => d.id))).orderBy(asc(sourceTable.ordinal))
  const order = new Map(sourceIds.map((id, i) => [id, i]))
  const byId = new Map(docs.map((d) => [d.id, d]))
  return rows
    .sort((a, b) => (order.get(a.sourceId)! - order.get(b.sourceId)!) || a.ordinal - b.ordinal)
    .map((t) => ({ id: t.id, sourceId: t.sourceId, sourceTitle: byId.get(t.sourceId)!.title, sourceType: byId.get(t.sourceId)!.type, locator: t.locator, title: t.title, header: t.header, rows: t.rows, columns: t.columns, origin: t.origin as SourceTable['origin'] }))
}
