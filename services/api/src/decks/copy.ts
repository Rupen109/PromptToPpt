import { nanoid } from 'nanoid'
import { getEntitlements } from '../billing/entitlements.ts'
import { GateError } from '../billing/errors.ts'
import { insertDeck } from './create.ts'
import { ownLatest } from './read.ts'

/** Exact copy of one of a person's decks as a NEW deck with its own history. Counts toward the monthly allowance like any new deck; no AI, no credits. */
export async function copyDeck(id: string, userId: string, title?: string): Promise<{ id: string; title: string; slides: number } | 'missing' | 'unreadable'> {
  const own = await ownLatest(id, userId)
  if (typeof own === 'string') return own
  const ent = await getEntitlements(userId)
  if (own.doc.slides.length > ent.limits.maxSlides) throw new GateError('UPGRADE_REQUIRED', `The ${ent.plan.name} plan allows up to ${ent.limits.maxSlides} slides per presentation.`, 403, { feature: 'slides', limit: ent.limits.maxSlides })
  const made = { id: nanoid(), title: (title ?? `Copy of ${own.doc.title}`).slice(0, 200) }
  await insertDeck(userId, ent, { ...made, aspectRatio: own.doc.aspectRatio, doc: { ...own.doc, ...made }, projectId: own.projectId })
  return { ...made, slides: own.doc.slides.length }
}
