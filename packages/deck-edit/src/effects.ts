import type { Draft } from 'immer'
import { IDENTITY_TYPES } from '@prompttoppt/theme'
import type { Effect, Slide } from '@prompttoppt/validation'

/** Removes the effects whose element is gone (an element was deleted, or the slide was laid out again), so no effect points at nothing. Records nothing when nothing is orphaned. */
export function pruneEffects(s: Draft<Slide>) {
  if (!s.effects) return
  const ids = new Set(s.elements.map((e) => e.id))
  const keep = s.effects.filter((e) => ids.has(e.elementId) && (!e.trigger || ids.has(e.trigger)))
  if (keep.length === s.effects.length) return
  if (keep.length) s.effects = keep
  else delete s.effects
}

/** What an element was before its slide was drawn again: enough to find its successor. */
export interface ElementSnapshot { id: string; type: string; role?: string | undefined; decorative?: boolean | undefined }

export const snapshotElements = (els: readonly { id: string; type: string; decorative?: boolean | undefined }[]): ElementSnapshot[] => els.map((e) => ({ id: e.id, type: e.type, role: (e as { role?: string }).role, decorative: e.decorative }))

/**
 * A slide was drawn again (another layout, a theme or design swap, an AI rewrite, a picture placed behind it): its elements are new objects with new ids. Instead of dropping the
 * effects, each effect follows its object to the element that takes its place: the same id when the new slide keeps it (Morph decks do), otherwise the same KIND of object in the same
 * ROLE and the same place in reading order (the second body text becomes the second body text; the first picture the first picture). Shapes and icons have no successor of their own (only their id).
 * Effects whose object has none are removed (and `lostEffects` tells the page). Triggers follow the same way. Returns how many effects were removed.
 */
export function remapEffects(s: Draft<Slide>, old: readonly ElementSnapshot[]): number {
  const before = s.effects?.length ?? 0
  if (!s.effects || before === 0) return 0
  const freshIds = new Set(s.elements.map((e) => e.id))
  const successor = successorMap(old, s.elements)
  s.effects = s.effects.flatMap((e) => {
    const to = successor.get(e.elementId) ?? (freshIds.has(e.elementId) ? e.elementId : undefined)
    if (!to) return []
    const next = { ...e, elementId: to } as Draft<Effect>
    if (e.trigger) { const t = successor.get(e.trigger) ?? (freshIds.has(e.trigger) ? e.trigger : undefined); if (!t) return []; next.trigger = t }
    return [next]
  })
  if (s.effects.length === 0) delete s.effects
  return before - (s.effects?.length ?? 0)
}

/**
 * Which new object takes the place of each old one when a slide is drawn again (the rule above): the same id when kept, otherwise the same KIND of object in the same ROLE and the
 * same place in reading order. Shapes, icons and decorations have no successor but their own id. Used for the effects and for an AI answer's object changes (assist-apply.ts).
 */
export function successorMap(old: readonly ElementSnapshot[], fresh: readonly { id: string; type: string; decorative?: boolean | undefined }[]): Map<string, string> {
  const freshIds = new Set(fresh.map((e) => e.id))
  const key = (e: { type: string; role?: string | undefined }) => `${e.type}:${e.type === 'text' ? e.role ?? '' : ''}`
  const successor = new Map<string, string>()
  const used = new Set<string>()
  // objects that kept their id are their own successor and are not up for taking by another
  for (const o of old) if (freshIds.has(o.id)) { successor.set(o.id, o.id); used.add(o.id) }
  const MEANINGFUL = IDENTITY_TYPES // (theme element-ops: the same rule as the assistant's checks; a shape has no identity beyond its id)
  const pools = new Map<string, string[]>()
  for (const e of fresh) { if (e.decorative || !MEANINGFUL.has(e.type) || used.has(e.id)) continue; const k = key({ type: e.type, role: (e as { role?: string }).role }); (pools.get(k) ?? pools.set(k, []).get(k)!).push(e.id) }
  const taken = new Map<string, number>()
  for (const o of old) {
    if (successor.has(o.id) || o.decorative || !MEANINGFUL.has(o.type)) continue
    const k = key(o), pool = pools.get(k) ?? [], i = taken.get(k) ?? 0
    taken.set(k, i + 1)
    if (pool[i]) successor.set(o.id, pool[i]!)
  }
  return successor
}
