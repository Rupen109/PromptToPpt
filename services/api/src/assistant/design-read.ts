import { and, desc, eq, inArray, isNotNull, sql } from 'drizzle-orm'
import type { AttachmentItem } from '../attachments/roles.ts'
import { designPlanSchema, normaliseDesignPlan, type DesignColours, type DesignPlan } from '@prompttoppt/theme'
import { db } from '../db/index.ts'
import { sourceDocument } from '../db/schema.ts'
import { storedPicture } from '../media/deck-picture.ts'
import { designColours } from './design-pixels.ts'
import { readDesignPlan, type GatewayRun } from './design-vision.ts'

/**
 * "Copy this design": a picture the person attached, read into a DESIGN PLAN once and kept with the picture (source_document.design_plan), so using the same picture
 * again (another slide, the next message) costs no second vision call. The colours are read from the pixels every time (cheap, exact, never stored).
 * The picture must be one of the person's OWN kept pictures (ownership: the source row is theirs, the bytes come from their stored picture).
 */
/** a slide picture's layout and colours, or `notSlide` when the picture is not a slide at all (nothing to copy: said, with what can be done with it) */
export type ReadDesign = { plan: DesignPlan; colours: DesignColours | null } | { notSlide: true }

export async function readDesignFor(userId: string, item: { id: string; url: string | null }, run: GatewayRun, signal?: AbortSignal): Promise<ReadDesign | null> {
  if (!item.url) return null
  const pic = await storedPicture(userId, item.url)
  if (!pic) return null
  const [row] = await db.select({ plan: sourceDocument.designPlan }).from(sourceDocument).where(and(eq(sourceDocument.id, item.id), eq(sourceDocument.userId, userId)))
  if (!row) return null
  if ((row.plan as { notSlide?: boolean } | null)?.notSlide) return { notSlide: true }
  const kept = designPlanSchema.safeParse(row.plan)
  let plan: DesignPlan | null = kept.success ? normaliseDesignPlan(kept.data) : null
  if (!plan) {
    const read = await readDesignPlan(run, { mime: pic.mime, bytes: pic.bytes }, signal)
    if (read === 'not_a_slide') { await db.update(sourceDocument).set({ designPlan: { notSlide: true } }).where(and(eq(sourceDocument.id, item.id), eq(sourceDocument.userId, userId))); return { notSlide: true } }
    if (!read) return null
    plan = read
    await db.update(sourceDocument).set({ designPlan: plan }).where(and(eq(sourceDocument.id, item.id), eq(sourceDocument.userId, userId)))
  }
  return { plan, colours: await designColours(pic.bytes, plan).catch(() => null) }
}

/**
 * The pictures whose design was copied earlier in THIS deck (its sources that have a design plan), newest first: "do the same for slide 4" in a later message,
 * after the attachment left the message box, uses one again (its plan is kept, so no second read).
 */
export async function designPicturesOf(userId: string, deckSourceIds: string[]): Promise<AttachmentItem[]> {
  if (!deckSourceIds.length) return []
  const rows = await db.select({ id: sourceDocument.id, type: sourceDocument.type, title: sourceDocument.title, url: sourceDocument.url, pictureKind: sourceDocument.pictureKind }).from(sourceDocument)
    .where(and(eq(sourceDocument.userId, userId), eq(sourceDocument.status, 'ready'), inArray(sourceDocument.id, deckSourceIds.slice(0, 200)), isNotNull(sourceDocument.designPlan), sql`${sourceDocument.designPlan} ->> 'notSlide' is null`)) // (a picture found not to be a slide is never "the one from before")
    .orderBy(desc(sourceDocument.createdAt)).limit(10)
  return rows.filter((r) => !!r.url).map((r, k) => ({ ...r, ref: `E${k + 1}` }))
}
