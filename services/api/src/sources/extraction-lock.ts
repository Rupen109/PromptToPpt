import { eq, sql } from 'drizzle-orm'
import { db } from '../db/index.ts'
import { extractionLock } from '../db/schema.ts'

/**
 * One long extraction part at a time per deck, across every API server (a database row, not memory). Taken for the length of a part (code only: a second or two); a row older than
 * STALE_SECONDS belongs to a holder that crashed and is taken over, so a deck can never stay locked.
 */
export const STALE_SECONDS = 120

export async function acquireExtraction(presentationId: string): Promise<boolean> {
  const got = await db.insert(extractionLock).values({ presentationId })
    .onConflictDoUpdate({ target: extractionLock.presentationId, set: { lockedAt: sql`now()` }, setWhere: sql`${extractionLock.lockedAt} < now() - make_interval(secs => ${STALE_SECONDS})` })
    .returning({ id: extractionLock.presentationId })
  return got.length > 0
}

export async function releaseExtraction(presentationId: string): Promise<void> {
  await db.delete(extractionLock).where(eq(extractionLock.presentationId, presentationId))
}
