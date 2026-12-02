import { nanoid } from 'nanoid'
import { db } from '../db/index.ts'
import { profileColumns } from '@prompttoppt/validation'
import { sourceChunk, sourceDocument, sourceTable } from '../db/schema.ts'
import { chunkText, type Extracted } from './extract.ts'
import { contentHashOf } from './hash.ts'
import type { RawTable } from './tables.ts'

/** A source's tables as rows to store: each with what its columns hold (figures with a unit, dates, words). */
export const tableRows = (sourceId: string, tables: readonly RawTable[], origin: 'file' | 'text' | 'picture' | 'render') =>
  tables.map((t, i) => ({ id: nanoid(), sourceId, ordinal: i, locator: t.locator.slice(0, 200), title: t.title, header: t.header, rows: t.rows, columns: profileColumns(t.header, t.rows), origin }))

/** Everything a person can add as a source. The deck's own list of citeable kinds (validation SOURCE_TYPES) must contain all of these. */
export const SOURCE_KINDS = ['text', 'url', 'pdf', 'pptx', 'docx', 'xlsx', 'csv', 'email', 'image', 'transcript'] as const
export type SourceType = (typeof SOURCE_KINDS)[number]

/** Persists extracted text as a private source (+ chunks with citation locators). Shared by the sources API and draft hand-off. */
export async function saveSource(userId: string, type: SourceType, ex: Extracted, url?: string, how?: { readMode?: 'static' | 'browser'; limitations?: string[] }) {
  const chunks = chunkText(ex.parts)
  if (chunks.length === 0) throw new Error('No readable text found')
  const id = nanoid()
  await db.transaction(async (tx) => {
    await tx.insert(sourceDocument).values({ id, userId, type, title: ex.title, url: url ?? null, tablesVersion: 1, rootId: id, readMode: how?.readMode ?? 'static', ...(how?.limitations?.length ? { limitations: how.limitations.slice(0, 12) } : {}), contentHash: contentHashOf(ex), retrievedAt: new Date(), ...(ex.coverage ? { pagesTotal: ex.coverage.total, pagesRead: ex.coverage.read, truncated: ex.coverage.truncated } : {}) })
    await tx.insert(sourceChunk).values(chunks.map((ch, i) => ({ id: nanoid(), sourceId: id, ordinal: i, locator: ch.locator, text: ch.text })))
    if (ex.tables?.length) await tx.insert(sourceTable).values(tableRows(id, ex.tables, type === 'image' ? 'picture' : how?.readMode === 'browser' ? 'render' : 'file'))
  })
  /** `parts`: how many pieces the file had (for a PowerPoint: slides with text) */
  return { id, type, title: ex.title, chunks: chunks.length, parts: ex.parts.length, tables: ex.tables?.length ?? 0 }
}
