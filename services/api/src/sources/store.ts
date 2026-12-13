import { createHash } from 'node:crypto'
import { and, count, desc, eq } from 'drizzle-orm'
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
export async function saveSource(userId: string, type: SourceType, ex: Extracted, url?: string, how?: { readMode?: 'static' | 'browser'; limitations?: string[]; fileHash?: string; pictureKind?: string }) {
  const chunks = chunkText(ex.parts)
  if (chunks.length === 0) throw new Error('No readable text found')
  const id = nanoid()
  try {
    await insertSource(id, userId, type, ex, chunks, url, how)
  } catch (e) {
    // the same file was saved a moment ago by another copy of this request (a retry sent while the first was still being read): that one is the source
    const again = how?.fileHash && isUniqueViolation(e) ? await reusedUpload(userId, how.fileHash) : null
    if (again) return again
    throw e
  }
  /** `parts`: how many pieces the file had (for a PowerPoint: slides with text) */
  return { id, type, title: ex.title, chunks: chunks.length, parts: ex.parts.length, tables: ex.tables?.length ?? 0 }
}

const isUniqueViolation = (e: unknown) => { const x = e as { code?: string; cause?: { code?: string } }; return x?.code === '23505' || x?.cause?.code === '23505' }

async function insertSource(id: string, userId: string, type: SourceType, ex: Extracted, chunks: ReturnType<typeof chunkText>, url: string | undefined, how: { readMode?: 'static' | 'browser'; limitations?: string[]; fileHash?: string; pictureKind?: string } | undefined) {
  await db.transaction(async (tx) => {
    await tx.insert(sourceDocument).values({ id, userId, type, title: ex.title, url: url ?? null, tablesVersion: 1, rootId: id, readMode: how?.readMode ?? 'static', ...(how?.pictureKind ? { pictureKind: how.pictureKind } : {}), ...(how?.limitations?.length ? { limitations: how.limitations.slice(0, 12) } : {}), contentHash: contentHashOf(ex), ...(how?.fileHash ? { fileHash: how.fileHash } : {}), parts: ex.parts.length, retrievedAt: new Date(), ...(ex.coverage ? { pagesTotal: ex.coverage.total, pagesRead: ex.coverage.read, truncated: ex.coverage.truncated } : {}) })
    await tx.insert(sourceChunk).values(chunks.map((ch, i) => ({ id: nanoid(), sourceId: id, ordinal: i, locator: ch.locator, text: ch.text })))
    if (ex.tables?.length) await tx.insert(sourceTable).values(tableRows(id, ex.tables, type === 'image' ? 'picture' : how?.readMode === 'browser' ? 'render' : 'file'))
  })
}

/** sha256 of an uploaded file's bytes (sourceDocument.fileHash, generatedAsset.fileHash) */
export const fileHashOf = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')

/**
 * ONE COPY PER FILE. The person's source made from exactly these bytes, if they have one: an upload sent again (the answer was lost and the browser retried, or the same file was
 * added twice) gets it back instead of a second copy, a second model read and a second charge. `reused: true` lets the browser say so. Deleted sources are gone, so a file
 * added again after its source was deleted is read again.
 */
export async function reusedUpload(userId: string, fileHash: string) {
  const [row] = await db.select().from(sourceDocument).where(and(eq(sourceDocument.userId, userId), eq(sourceDocument.fileHash, fileHash), eq(sourceDocument.status, 'ready'))).orderBy(desc(sourceDocument.createdAt)).limit(1)
  if (!row) return null
  const [[c], [t]] = await Promise.all([
    db.select({ n: count() }).from(sourceChunk).where(eq(sourceChunk.sourceId, row.id)),
    db.select({ n: count() }).from(sourceTable).where(eq(sourceTable.sourceId, row.id)),
  ])
  return { id: row.id, type: row.type as SourceType, title: row.title, chunks: c?.n ?? 0, parts: row.parts ?? c?.n ?? 0, tables: t?.n ?? 0, reused: true as const }
}
