import { eq, sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { db } from '../db/index.ts'
import { extractionLock } from '../db/schema.ts'
import { acquireExtraction, releaseExtraction } from './extraction-lock.ts'

describe('one extraction part at a time per deck (a database lock)', () => {
  it('a second holder is refused until the first releases; decks do not block each other; a crashed holder is taken over after two minutes', async () => {
    expect(await acquireExtraction('lockDeckA')).toBe(true)
    expect(await acquireExtraction('lockDeckA')).toBe(false)
    expect(await acquireExtraction('lockDeckB')).toBe(true)
    await releaseExtraction('lockDeckA')
    expect(await acquireExtraction('lockDeckA')).toBe(true)
    await db.update(extractionLock).set({ lockedAt: sql`now() - interval '3 minutes'` }).where(eq(extractionLock.presentationId, 'lockDeckA'))
    expect(await acquireExtraction('lockDeckA')).toBe(true) // taken over
    expect(await acquireExtraction('lockDeckA')).toBe(false) // and held again
    await releaseExtraction('lockDeckA'); await releaseExtraction('lockDeckB')
    expect(await db.select().from(extractionLock).where(eq(extractionLock.presentationId, 'lockDeckB'))).toEqual([])
  })
})
