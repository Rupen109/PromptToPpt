import type { Draft } from 'immer'
import { effectSchema, EFFECTS, type Effect, type EffectCategory, type Presentation, type Slide } from '@prompttoppt/validation'
import { EFFECT_INFO, effectApplies, presetPath } from '@prompttoppt/ui'

/** (the effects of a slide that is drawn again: packages/deck-edit, shared with the server) */
export { pruneEffects, remapEffects, snapshotElements, successorMap, type ElementSnapshot } from '@prompttoppt/deck-edit'

/**
 * Commands for a slide's object effects (its animation timeline). Pure mutators over an immer draft, like the rest of the document commands: the store records
 * patches, so every one of these is undoable. A slide's `effects` is one list in play order; each effect names the element it plays on.
 */
type D = Draft<Presentation>
type IdGen = () => string
const MAX_EFFECTS = 200 // the same cap as the schema

const slideOf = (d: D, slideId: string) => d.slides.find((s) => s.id === slideId)

/** Adds an effect at the end of the slide's timeline. The first one on a slide starts On Click, like PowerPoint; the options are the schema's defaults unless given. Returns its id, or null when it cannot be added. */
export function addEffect(d: D, slideId: string, elementId: string, category: EffectCategory, type: Effect['type'], gen: IdGen, options: Partial<Effect> = {}): string | null {
  const s = slideOf(d, slideId)
  const el = s?.elements.find((e) => e.id === elementId)
  if (!s || s.locked || !el || el.locked || (s.effects?.length ?? 0) >= MAX_EFFECTS) return null
  const made = effectSchema.safeParse({ ...options, id: gen(), elementId, category, type })
  if (!made.success) return null
  s.effects = [...(s.effects ?? []), made.data] as Draft<Slide>['effects']
  // the slide is NOT marked hand-edited: a layout or theme swap may redraw it, and the effects follow their objects (remapEffects)
  return made.data.id
}

/** Changes the options of one effect. A change the schema refuses (a type from another category, a duration out of range) is not applied; a change that changes nothing records nothing. */
export function updateEffect(d: D, slideId: string, effectId: string, patch: Partial<Omit<Effect, 'id' | 'elementId'>>): boolean {
  const s = slideOf(d, slideId)
  const i = s?.effects?.findIndex((e) => e.id === effectId) ?? -1
  if (!s || s.locked || !s.effects || i < 0) return false
  const old = s.effects[i]! as Effect
  const next = effectSchema.safeParse({ ...old, ...patch })
  if (!next.success) return false
  if (JSON.stringify(next.data) === JSON.stringify(old)) return true
  s.effects[i] = next.data as Draft<Effect>
  return true
}

export function removeEffect(d: D, slideId: string, effectId: string) {
  const s = slideOf(d, slideId)
  if (!s || s.locked || !s.effects?.some((e) => e.id === effectId)) return
  const keep = s.effects.filter((e) => e.id !== effectId)
  if (keep.length) s.effects = keep
  else delete s.effects
}

/** A copy of an effect, placed right after it. Returns the new id. */
export function duplicateEffect(d: D, slideId: string, effectId: string, gen: IdGen): string | null {
  const s = slideOf(d, slideId)
  const i = s?.effects?.findIndex((e) => e.id === effectId) ?? -1
  if (!s || s.locked || !s.effects || i < 0 || s.effects.length >= MAX_EFFECTS) return null
  const copy = { ...(JSON.parse(JSON.stringify(s.effects[i])) as Effect), id: gen() }
  s.effects.splice(i + 1, 0, copy as Draft<Effect>)
  return copy.id
}

/** Moves an effect to another place in the play order (drag and drop in the animation pane). */
export function moveEffect(d: D, slideId: string, from: number, to: number) {
  const s = slideOf(d, slideId)
  const n = s?.effects?.length ?? 0
  if (!s || s.locked || !s.effects || from < 0 || from >= n || to < 0 || to >= n || from === to) return
  const [item] = s.effects.splice(from, 1)
  s.effects.splice(to, 0, item!)
}

/** The effects of a copied slide: new ids, pointing at the copy's elements (`elementIds` maps each old element id to its new one). Effects on an element that was not copied are dropped. */
export function copyEffects(effects: Effect[] | undefined, elementIds: Map<string, string>, gen: IdGen): Effect[] | undefined {
  const out = (effects ?? []).filter((e) => elementIds.has(e.elementId)).map((e) => ({ ...e, id: gen(), elementId: elementIds.get(e.elementId)! }))
  return out.length ? out : undefined
}

/**
 * The effects of elements that are being copied (Ctrl+D, Copy and Paste), pointing at the copies (`map`: each source element's id → its copy's id). An effect whose click trigger is
 * another element follows that element's copy when it was copied too; otherwise it loses its trigger and plays in the click sequence (the trigger would point at nothing on another slide).
 */
export function effectsForCopies(effects: Effect[] | undefined, map: Map<string, string>, gen: IdGen): Effect[] {
  return (effects ?? []).filter((e) => map.has(e.elementId)).map((e) => {
    const { trigger, ...rest } = e
    return { ...rest, id: gen(), elementId: map.get(e.elementId)!, ...(trigger && map.has(trigger) ? { trigger: map.get(trigger)! } : {}) }
  })
}

const categoryOf = (type: Effect['type']): EffectCategory => (Object.keys(EFFECTS) as EffectCategory[]).find((c) => (EFFECTS[c] as readonly string[]).includes(type))!

/** The options a freshly chosen effect type starts with (its catalogue defaults), and for a path its points. */
export function startOptions(type: Effect['type'], carry: Partial<Effect> = {}): Partial<Effect> {
  const info = EFFECT_INFO[type]
  const out: Partial<Effect> = { ...info.defaults }
  // a motion path stores its points: the preset of its type, at the direction and size it starts with
  if (info.path && type !== 'path-custom') out.path = presetPath(type, out.direction ?? 'right', out.distance ?? 300)
  if (type === 'path-custom') out.path = carry.path ?? presetPath(type, 'right', 300)
  return out
}

/**
 * The gallery click (PowerPoint's behaviour): the effect is applied to every selected object, in selection order, as one undo step. An object that already has an
 * effect of that kind has it replaced (its start, timing and easing are kept; its options start from the new type's defaults); an object without one gets a new
 * effect at the end of the timeline. Objects the effect cannot play on (a colour change on a picture) and locked ones are skipped. Returns the ids of the effects set.
 */
export function applyEffect(d: D, slideId: string, elementIds: string[], type: Effect['type'], gen: IdGen): string[] {
  const s = slideOf(d, slideId)
  if (!s || s.locked) return []
  const category = categoryOf(type)
  const out: string[] = []
  for (const elementId of elementIds) {
    const el = s.elements.find((e) => e.id === elementId)
    if (!el || el.locked || !effectApplies(type, el)) continue
    const old = s.effects?.find((e) => e.elementId === elementId && e.category === category && !e.trigger)
    if (old) {
      const keep = { start: old.start, duration: old.duration, delay: old.delay, easing: old.easing, repeat: old.repeat, loop: old.loop, trigger: old.trigger }
      const made = effectSchema.safeParse({ ...startOptions(type, old as Effect), ...keep, id: old.id, elementId, category, type })
      if (!made.success) continue
      const i = s.effects!.findIndex((e) => e.id === old.id)
      s.effects![i] = made.data as Draft<Effect>
      out.push(old.id)
    } else {
      const id = addEffect(d, slideId, elementId, category, type, gen, startOptions(type))
      if (id) out.push(id)
    }
  }
  return out
}

/** PowerPoint's "Add Animation": a further effect on an object that already has some (entrance, then emphasis, then exit). It starts With Previous only when asked; the default is On Click. */
export function addAnimation(d: D, slideId: string, elementId: string, type: Effect['type'], gen: IdGen, start: Effect['start'] = 'click'): string | null {
  const s = slideOf(d, slideId)
  const el = s?.elements.find((e) => e.id === elementId)
  if (!el || !effectApplies(type, el)) return null
  return addEffect(d, slideId, elementId, categoryOf(type), type, gen, { ...startOptions(type), start })
}

/** "None": takes every effect off the selected objects (also the ones that wait for them as trigger). Returns how many were removed. */
/** an object's animations off: the ones added to it (the slide's effects) AND the entrance it was drawn with (its own `animation`, from the design's motion): "None" means none (owner QA 2026-12-15, HN44) */
export function clearEffects(d: D, slideId: string, elementIds: string[]): number {
  const s = slideOf(d, slideId)
  if (!s || s.locked) return 0
  const ids = new Set(elementIds.filter((id) => !s.elements.find((e) => e.id === id)?.locked))
  let n = 0
  if (s.effects) {
    const keep = s.effects.filter((e) => !ids.has(e.elementId))
    n += s.effects.length - keep.length
    if (keep.length) s.effects = keep; else delete s.effects
  }
  for (const e of s.elements) if (ids.has(e.id) && e.animation) { delete e.animation; n++ }
  return n
}

/** Animation Painter: copies the effects of one object onto the others (new ids, same timing and options; the targets' own effects are replaced). Returns the number of effects made. */
export function paintAnimation(d: D, slideId: string, fromId: string, toIds: string[], gen: IdGen): number {
  const s = slideOf(d, slideId)
  if (!s || s.locked || !s.effects) return 0
  const source = s.effects.filter((e) => e.elementId === fromId && !e.trigger)
  if (source.length === 0) return 0
  const targets = toIds.filter((id) => id !== fromId && s.elements.some((e) => e.id === id && !e.locked))
  let made = 0
  for (const id of targets) {
    const el = s.elements.find((e) => e.id === id)!
    const fits = source.filter((e) => effectApplies(e.type, el))
    if (fits.length === 0) continue
    s.effects = s.effects.filter((e) => e.elementId !== id)
    for (const e of fits) {
      if (s.effects.length >= MAX_EFFECTS) break
      s.effects.push({ ...(JSON.parse(JSON.stringify(e)) as Effect), id: gen(), elementId: id } as Draft<Effect>)
      made++
    }
  }
  return made
}

/** Plays when another object is clicked (PowerPoint's Trigger); null puts it back in the slide's click sequence. The trigger must be another object on the slide. */
export function setTrigger(d: D, slideId: string, effectId: string, triggerId: string | null): boolean {
  const s = slideOf(d, slideId)
  if (!s || s.locked) return false
  const i = s.effects?.findIndex((e) => e.id === effectId) ?? -1
  if (i < 0) return false
  if (triggerId !== null && !s.elements.some((e) => e.id === triggerId)) return false
  const next = { ...(s.effects![i] as Effect) }
  if (triggerId === null) delete next.trigger; else next.trigger = triggerId
  const made = effectSchema.safeParse(next)
  if (!made.success) return false
  if (JSON.stringify(made.data) !== JSON.stringify(s.effects![i])) s.effects![i] = made.data as Draft<Effect>
  return true
}

/** Resizes or re-aims a preset motion path (line, arc, turn, circle): its points are drawn again. A custom path is left as drawn. */
export function setPathShape(d: D, slideId: string, effectId: string, shape: { direction?: NonNullable<Effect['direction']>; distance?: number }): boolean {
  const s = slideOf(d, slideId)
  const e = s?.effects?.find((x) => x.id === effectId)
  if (!s || s.locked || !e || !EFFECT_INFO[e.type].path || e.type === 'path-custom') return false
  const direction = shape.direction ?? e.direction ?? 'right', distance = shape.distance ?? e.distance ?? 300
  return updateEffect(d, slideId, effectId, { direction, distance, path: presetPath(e.type, direction, distance) })
}

/** A hand-drawn path (points as offsets from the object's place). Fewer than two points is refused. */
export function setCustomPath(d: D, slideId: string, effectId: string, points: [number, number][]): boolean {
  if (points.length < 2) return false
  return updateEffect(d, slideId, effectId, { path: points })
}

/** Moves one effect a step earlier / later in the play order (the pane's up and down buttons). */
export function nudgeEffect(d: D, slideId: string, effectId: string, by: -1 | 1) {
  const s = slideOf(d, slideId)
  const i = s?.effects?.findIndex((e) => e.id === effectId) ?? -1
  if (i >= 0) moveEffect(d, slideId, i, i + by)
}

/** Moves a group of effects (all those of one object, say) so each ends up where the list says: the whole list is replaced by `order` (ids). Unknown ids are refused; missing ones keep their relative place at the end. */
export function reorderEffects(d: D, slideId: string, order: string[]) {
  const s = slideOf(d, slideId)
  if (!s || s.locked || !s.effects) return
  const byId = new Map(s.effects.map((e) => [e.id, e]))
  if (order.some((id) => !byId.has(id))) return
  const rest = s.effects.filter((e) => !order.includes(e.id))
  const next = [...order.map((id) => byId.get(id)!), ...rest]
  if (next.every((e, i) => e.id === s.effects![i]!.id)) return
  s.effects = next
}

/**
 * Effects lost when a slide was DRAWN AGAIN (a re-layout, a design swap, an AI rewrite): the slide is still there but at least half of its old objects are gone, and some effects with them.
 * Deleting a few objects by hand is not counted (that is a choice). The editor tells the person when this happens.
 */
export function lostEffects(before: Presentation, after: Presentation): number {
  let n = 0
  const now = new Map(after.slides.map((s) => [s.id, s]))
  for (const old of before.slides) {
    const cur = now.get(old.id)
    if (!cur || !old.effects?.length) continue
    const els = new Set(cur.elements.map((e) => e.id))
    const gone = old.elements.filter((e) => !els.has(e.id)).length
    if (old.elements.length === 0 || gone / old.elements.length < 0.5) continue
    const live = new Set((cur.effects ?? []).map((e) => e.id))
    for (const e of old.effects) if (!live.has(e.id) && !els.has(e.elementId)) n++
  }
  return n
}
