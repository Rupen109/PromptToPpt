import { and, eq, sql } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import type { Presentation } from '@prompttoppt/validation'
import { morphAdded } from '../billing/animation-gate.ts'
import { assertMorph, getEntitlements } from '../billing/entitlements.ts'
import { ConflictError, GateError } from '../billing/errors.ts'
import { isPremiumTheme, lookOf } from '../billing/premium-look.ts'
import { db } from '../db/index.ts'
import { presentation, presentationVersion } from '../db/schema.ts'
import { publishRevision } from '../live/bus.ts'
import { ownDeck } from './read.ts'

/** A new history snapshot is cut at most this often while a person edits; saves in between update the latest snapshot in place. */
const SNAPSHOT_EVERY_MS = 5 * 60_000
const MAX_VERSIONS = 100

export interface DeckSave {
  deckId: string
  /** whose deck it is: their plan decides what may be saved, whoever does the saving */
  ownerId: string
  /** who is saving (the owner or a collaborator): told to everyone who has the deck open */
  actorId: string
  doc: Presentation
  /** the revision this copy was made from: if anyone saved since, nothing is written (ConflictError) */
  baseRevision: number
  /** `user` = the editor, which saves every few seconds; `app` = a connected app (Claude, ChatGPT) */
  by: 'user' | 'app'
  /** keep the copy the server holds now as a version of its own */
  keepCurrent?: boolean
}

/**
 * THE way a changed deck is saved, from the editor and from a connected app: conflict-safe, under the owner's plan, with history, and told to every open editor.
 * An app's change is always a version of its own: one click in Version history puts back what was there before it, and the editor's next save never folds over it.
 * Null = there is no such deck.
 */
export async function saveDeck({ deckId, ownerId, actorId, doc, baseRevision, by, keepCurrent = false }: DeckSave): Promise<{ revision: number; version: number } | null> {
  const ent = await getEntitlements(ownerId)
  const result = await db.transaction(async (tx) => {
    const [p] = await tx.select().from(presentation).where(ownDeck(deckId, ownerId)).for('update')
    if (!p) return null
    if (p.revision !== baseRevision) throw new ConflictError('This presentation was changed elsewhere.', { currentRevision: p.revision })
    const [latest] = await tx.select().from(presentationVersion).where(and(eq(presentationVersion.presentationId, deckId), eq(presentationVersion.version, p.latestVersion)))

    // The plan's slide limit is checked when slides are ADDED past it (so a deck that is over it after a plan change keeps every slide and can still be edited,
    // and slides can be deleted until it fits); the editor checks the same before adding (editor/store.ts slideCap).
    if (doc.slides.length > ent.limits.maxSlides && doc.slides.length > (latest?.document.slides.length ?? 0)) {
      throw new GateError('UPGRADE_REQUIRED', `The ${ent.plan.name} plan allows up to ${ent.limits.maxSlides} slides per presentation.`, 403, { feature: 'slides', limit: ent.limits.maxSlides })
    }

    // Premium themes need the plan feature — checked when the LOOK changes (so a later downgrade doesn't lock old decks). The look is judged by its
    // colours/fonts/style, not by the id the client sent: pasting a premium theme under another id must not get around the gate.
    if (latest && lookOf(latest.document.theme) !== lookOf(doc.theme) && isPremiumTheme(doc.theme) && !ent.features.premiumTemplates) {
      throw new GateError('UPGRADE_REQUIRED', `The "${doc.theme.name}" theme is available on the Pro plan.`, 403, { feature: 'premiumTemplates' })
    }

    // Morph needs the plan feature — checked when a Morph transition is ADDED or CHANGED (so a later downgrade keeps old decks playing, and lets the person remove it). Object effects are open to every plan.
    if (!ent.features.morph && morphAdded(latest?.document, doc)) assertMorph(ent)

    // Only the user's own recent autosave snapshot is mutable. Generation / restore / app snapshots are history and
    // are never overwritten — otherwise the first autosave would destroy "the deck as generated".
    const mutable = by === 'user' && !!latest && latest.createdBy === 'user' && Date.now() - latest.createdAt.getTime() <= SNAPSHOT_EVERY_MS
    let version = p.latestVersion
    if (keepCurrent || !mutable) {
      version = p.latestVersion + 1
      await tx.insert(presentationVersion).values({ id: nanoid(), presentationId: deckId, version, document: doc, createdBy: by })
      // keep history bounded: the editor's and apps' snapshots beyond the newest MAX_VERSIONS are dropped (generation / restore snapshots are never pruned)
      await tx.execute(sql`DELETE FROM presentation_version WHERE presentation_id = ${deckId} AND created_by IN ('user', 'app') AND id NOT IN (SELECT id FROM presentation_version WHERE presentation_id = ${deckId} ORDER BY version DESC LIMIT ${MAX_VERSIONS})`)
    } else {
      await tx.update(presentationVersion).set({ document: doc }).where(eq(presentationVersion.id, latest!.id))
    }
    const revision = p.revision + 1
    await tx.update(presentation).set({ title: doc.title, aspectRatio: doc.aspectRatio, latestVersion: version, revision, updatedAt: new Date() }).where(eq(presentation.id, deckId))
    return { revision, version }
  })
  if (result) publishRevision(deckId, result.revision, actorId) // everyone who has the deck open merges this revision live
  return result
}
