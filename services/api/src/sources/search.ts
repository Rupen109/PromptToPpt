import { sql } from 'drizzle-orm'
import { db } from '../db/index.ts'
import type { Passage } from '../assistant/capabilities/types.ts'

/**
 * RETRIEVAL for large documents. A source's loaded text is capped (the first ~40,000 characters of each), so a figure written on page 90 of a long report was invisible to the stages that
 * read prose. The pieces that answer a request are found in the database instead: full-text search over every piece of the person's sources (Postgres tsvector, GIN index, the 'simple'
 * configuration: every language and spelling kept as written, figures and names match exactly), ranked, a handful returned. Only the person's own sources are ever searched.
 */
export const searchWords = (query: string, max = 24): string[] =>
  [...new Set((query.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []).filter((w) => !STOP.has(w)))].slice(0, max)
const STOP = new Set(['the', 'and', 'for', 'from', 'with', 'this', 'that', 'add', 'all', 'please', 'also', 'make', 'chart', 'charts', 'table', 'tables', 'slide', 'slides', 'use', 'using', 'one', 'more', 'into', 'about', 'show'])

export interface Hit { id: string; sourceId: string; locator: string; text: string; rank: number }

export async function searchChunks(userId: string, sourceIds: string[], query: string, limit = 12): Promise<Hit[]> {
  const words = searchWords(query)
  if (!sourceIds.length || !words.length) return []
  const tsq = words.map((w) => `'${w.replace(/'/g, "''")}'`).join(' | ')
  const rows = await db.execute<{ id: string; source_id: string; locator: string | null; text: string; rank: number }>(sql`
    select c.id, c.source_id, c.locator, c.text, ts_rank(c.tsv, to_tsquery('simple', ${tsq})) as rank
    from source_chunk c join source_document d on d.id = c.source_id
    where d.user_id = ${userId} and c.source_id in (${sql.join(sourceIds.map((i) => sql`${i}`), sql`, `)}) and c.tsv @@ to_tsquery('simple', ${tsq})
    order by rank desc, c.ordinal asc limit ${limit}`)
  return rows.rows.map((r) => ({ id: r.id, sourceId: r.source_id, locator: r.locator ?? 'part', text: r.text, rank: Number(r.rank) }))
}

/**
 * The best-matching pieces of the sources as passages for the data stage, leaving out what is already inside `have` (the loaded text): the same source, and the piece's opening words found in a passage.
 */
export async function searchPassages(userId: string, sourceIds: string[], query: string, titles: Map<string, string>, attached: Set<string>, have: Passage[], limit = 10): Promise<Passage[]> {
  const hits = await searchChunks(userId, sourceIds, query, limit + have.length)
  // a piece already inside a loaded passage (passages are several pieces joined) is not offered again
  return hits.filter((h) => !have.some((p) => p.sourceId === h.sourceId && p.text.includes(h.text.slice(0, 80)))).slice(0, limit).map((h): Passage => ({
    id: `${h.sourceId}:hit${h.id}`, title: titles.get(h.sourceId) ?? 'Source', where: `${titles.get(h.sourceId) ?? 'Source'} — ${h.locator}`, locator: h.locator, text: h.text, origin: 'source', sourceId: h.sourceId,
    ...(attached.has(h.sourceId) ? { attached: true } : {}),
  }))
}
