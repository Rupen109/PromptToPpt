import { and, count, desc, eq, ilike, isNull, sql } from 'drizzle-orm'
import { db } from '../db/index.ts'
import { presentation, presentationVersion } from '../db/schema.ts'

const MAX = 60
const newest = and(eq(presentationVersion.presentationId, presentation.id), eq(presentationVersion.version, presentation.latestVersion))
const ownedBy = (userId: string, projectId?: string) => and(eq(presentation.userId, userId), isNull(presentation.deletedAt), ...(projectId ? [eq(presentation.projectId, projectId)] : []))

/** The person's library, last changed first. The first slide + theme ride along so library cards can show a real thumbnail. */
export const listDecks = (userId: string, projectId?: string) => db
  .select({ id: presentation.id, title: presentation.title, aspectRatio: presentation.aspectRatio, updatedAt: presentation.updatedAt, projectId: presentation.projectId, cover: sql<unknown>`${presentationVersion.document}->'slides'->0`, theme: sql<unknown>`${presentationVersion.document}->'theme'` })
  .from(presentation).leftJoin(presentationVersion, newest).where(ownedBy(userId, projectId)).orderBy(desc(presentation.updatedAt)).limit(MAX)

/**
 * The same library in words only, a page at a time (for an app that lists decks, not one that draws them). `search` finds decks whose title has every word of it, in any order.
 */
export async function listDeckSummaries(userId: string, o: { search?: string | undefined; page?: number | undefined; limit?: number | undefined } = {}) {
  const limit = Math.min(o.limit ?? MAX, MAX), page = o.page ?? 1
  const words = (o.search ?? '').split(/\s+/).filter(Boolean).slice(0, 12)
  const where = and(ownedBy(userId), ...words.map((w) => ilike(presentation.title, `%${w.replace(/[\\%_]/g, '\\$&')}%`)))
  const [[all], decks] = await Promise.all([
    db.select({ n: count() }).from(presentation).where(where),
    db.select({ id: presentation.id, title: presentation.title, updatedAt: presentation.updatedAt, slides: sql<number>`coalesce(jsonb_array_length(${presentationVersion.document}->'slides'), 0)::int` })
      .from(presentation).leftJoin(presentationVersion, newest).where(where).orderBy(desc(presentation.updatedAt), presentation.id).limit(limit).offset((page - 1) * limit),
  ])
  const total = all?.n ?? 0
  return { decks, total, nextPage: page * limit < total ? page + 1 : undefined }
}
