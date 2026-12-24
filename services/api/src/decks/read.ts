import { and, eq, isNull } from 'drizzle-orm'
import { presentationSchema, type Presentation } from '@prompttoppt/validation'
import { db } from '../db/index.ts'
import { presentation, presentationVersion } from '../db/schema.ts'

/** One of this person's OWN decks that is not deleted. Anyone else's id finds nothing. */
export const ownDeck = (id: string, userId: string) => and(eq(presentation.id, id), eq(presentation.userId, userId), isNull(presentation.deletedAt))

/** The saved (latest) document of one of YOUR decks, or why it cannot be used. */
export async function ownLatest(id: string, userId: string): Promise<{ doc: Presentation; projectId: string | null; revision: number } | 'missing' | 'unreadable'> {
  const [row] = await db.select({ v: presentationVersion.document, projectId: presentation.projectId, revision: presentation.revision }).from(presentation)
    .innerJoin(presentationVersion, and(eq(presentationVersion.presentationId, presentation.id), eq(presentationVersion.version, presentation.latestVersion))).where(ownDeck(id, userId))
  if (!row) return 'missing'
  const parsed = presentationSchema.safeParse(row.v)
  return parsed.success ? { doc: parsed.data, projectId: row.projectId, revision: row.revision } : 'unreadable'
}
