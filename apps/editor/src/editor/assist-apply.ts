import { produce } from 'immer'
import { collateralChanges, collateralNote, compose, evaluateAll, type Check, type Composed, type Expectation } from '@prompttoppt/theme'
import type { Presentation, Theme } from '@prompttoppt/validation'
import { assistSteps, type AssistChanges, type D } from './commands'
import { useDoc } from './store'

/**
 * Applying an assistant answer so that what the chat says is what is in the deck.
 *
 *  1. Every change of the answer is a STEP (commands.ts assistSteps) that uses the editor's own commands.
 *  2. DRY RUN: each step is tried on its own on a plain copy. A step that throws changes nothing (immer is atomic per step) and is left out; the others do not depend on it, so they survive
 *     (a step that needed it finds its target missing and is reported as failed).
 *  3. COMMIT: the surviving steps (and `extra`, e.g. putting back a change) go into the store in ONE `apply`: one undo step, one redo step. Nothing is added to the history when nothing changed.
 *  4. VERIFY: every expectation is checked against the document the store NOW holds, never against what a command returned.
 *  5. COMPOSE: the message is built from those checks only (theme/assist/claims.ts).
 *
 * HAND EDITS MADE WHILE THE REQUEST RAN are never overwritten. Given `base` (the deck as the server read it for this request), a step that would rewrite
 * a slide the person changed since, or change an object the person changed since, is left out: their version stays, the check says so
 * (`changed_meanwhile`), and the server's settlement refunds that part (it is not in the saved deck).
 */
export interface AssistAnswer extends AssistChanges {
  /** what the answer promises (built by the server from the answer and the saved deck) */
  expect: Expectation[]
}

export interface AssistApplied {
  checks: Check[]
  composed: Composed
  /** the deck really changed (a new undo step exists) */
  changed: boolean
  /** steps that threw (and were left out), for the log */
  errors: { key: string; message: string }[]
  /** slides that changed although the answer did not name them (rule R6); empty when nothing else moved */
  collateral: number[]
  before: Presentation
  after: Presentation
}

export function applyAssistVerified(answer: AssistAnswer, o: { extra?: (d: D) => void; notes?: string[]; /** the kinds of the server's notes: parts not done, parts already so */ refused?: string[]; already?: string[]; label?: string; /** the deck as the server read it for this request (see above) */ base?: Presentation | null; /** an undo of an earlier AI change puts back THIS design (the one that change replaced): the revert is done only when the deck shows it again */ revertTheme?: Theme | null } = {}): AssistApplied {
  const st = useDoc.getState()
  const before = st.doc
  if (!before) throw new Error('No presentation is open.')
  const steps = assistSteps(answer)
  const mine = o.base && o.base !== before ? changedSince(o.base, before) : null
  // 2. dry run
  let cur = before
  const errors: { key: string; message: string }[] = []
  const kept: string[] = []
  const survivors = steps.filter((s) => {
    try {
      const next = produce(cur, (d) => { s.apply(d as D) })
      if (mine && overwritesMine(s.key, cur, next, mine)) { kept.push(s.key); return false }
      cur = next
      return true
    } catch (e) { errors.push({ key: s.key, message: e instanceof Error ? e.message : String(e) }); return false }
  })
  // 3. commit: one transaction (one undo step); if even this throws, nothing was applied
  try {
    st.apply(o.label ?? 'AI assistant', (d) => { for (const s of survivors) s.apply(d); o.extra?.(d) })
  } catch (e) {
    errors.push({ key: '*', message: e instanceof Error ? e.message : String(e) })
  }
  const after = useDoc.getState().doc!
  // 4. verify on the live document; a step that threw is a failure whatever the document looks like
  const failedKeys = new Set(errors.map((x) => x.key))
  const everything = errors.some((x) => x.key === '*')
  const checks = evaluateAll(answer.expect, after, before).map((c): Check =>
    everything || failedKeys.has(c.key) ? { key: c.key, kind: c.kind, status: 'failed', reason: 'not_applied', evidence: errors.filter((x) => x.key === c.key || x.key === '*').map((x) => `the step failed: ${x.message}`), ...(c.slideId ? { slideId: c.slideId } : {}) }
    : kept.includes(c.key) ? { key: c.key, kind: c.kind, status: 'failed', reason: 'changed_meanwhile', evidence: ['changed by the person while the request was being worked on'], ...(c.slideId ? { slideId: c.slideId } : {}) }
    // "put it back" is judged against what it must put back, not only "something changed" (owner QA 2026-12-13: an undo of "apply my brand" left the logo on and still said so)
    : c.kind === 'revert' && c.status === 'done' && o.revertTheme && JSON.stringify(after.theme) !== JSON.stringify(o.revertTheme) ? { key: c.key, kind: c.kind, status: 'failed', reason: 'not_applied', evidence: ['the design is not back as it was before that change'] }
    : c)
  // 5. compose
  // 6. nothing else may have changed: said when it did
  const collateral = collateralChanges(before, after, answer.expect)
  const side = collateralNote(collateral)
  return { checks, composed: compose(answer.expect, checks, after, [...(o.notes ?? []), ...(side ? [side] : [])], { refused: o.refused ?? [], already: o.already ?? [] }), changed: before !== after, errors, collateral, before, after }
}

/**
 * What a step may not overwrite:
 *  - steps that rewrite a whole slide: any slide the person changed;
 *  - steps that change single objects: any object the person changed;
 *  - a removal: a slide the person changed (deleting it would throw their work away);
 *  - steps that set one property of a slide (its background, brand, transition, lock): that property, when the person set it too.
 * Design (theme) changes, new slides and order never erase what someone did: they are not held back (a new design recolours a slide whose words were just typed, as it should).
 */
const SLIDE_STEPS = new Set(['edit', 'readability', 'clear_pictures', 'photo'])
const OBJECT_STEPS = new Set(['element', 'picture_swap'])
/** what a property step also touches without overwriting anything: it works on the live slide, so the person's objects stay (a new background only recolours text for contrast) */
const NOT_A_PROPERTY = new Set(['elements', 'manual', 'ownLook', 'validation'])
const PROPERTY_STEPS = new Set(['background', 'background_copy', 'background_op', 'blur', 'gradient', 'pattern', 'slide_brand', 'transition', 'lock', 'speaker_notes'])
const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b)

/** what the person changed between `base` and `now`: whole slides, and single objects (by id) */
export function changedSince(base: Presentation, now: Presentation): { slides: Set<string>; objects: Set<string>; fields: Map<string, Set<string>> } {
  const slides = new Set<string>(), objects = new Set<string>(), fields = new Map<string, Set<string>>()
  for (const b of base.slides) {
    const n = now.slides.find((x) => x.id === b.id)
    if (!n) { slides.add(b.id); continue }
    if (same(b, n)) continue
    slides.add(b.id)
    fields.set(b.id, changedKeys(b, n))
    for (const e of b.elements) { const m = n.elements.find((x) => x.id === e.id); if (!m || !same(e, m)) objects.add(e.id) }
  }
  return { slides, objects, fields }
}
/** the top-level properties of a slide that differ */
const changedKeys = (a: object, b: object) => new Set([...Object.keys(a), ...Object.keys(b)].filter((k) => !same((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k])))

/** does this step (tried from `from` to `to`) change a slide or an object the person changed since the request was sent? */
function overwritesMine(key: string, from: Presentation, to: Presentation, mine: ReturnType<typeof changedSince>): boolean {
  const kind = key.split(':')[0]!
  if (kind === 'removal') return from.slides.some((s) => mine.slides.has(s.id) && !to.slides.some((x) => x.id === s.id))
  if (PROPERTY_STEPS.has(kind)) {
    for (const s of to.slides) {
      const was = from.slides.find((x) => x.id === s.id)
      const theirs = mine.fields.get(s.id)
      if (!was || was === s || !theirs) continue
      for (const k of changedKeys(was, s)) if (!NOT_A_PROPERTY.has(k) && theirs.has(k)) return true
    }
    return false
  }
  if (!SLIDE_STEPS.has(kind) && !OBJECT_STEPS.has(kind)) return false
  for (const s of to.slides) {
    const was = from.slides.find((x) => x.id === s.id)
    if (!was || was === s) continue
    if (SLIDE_STEPS.has(kind)) { if (mine.slides.has(s.id)) return true; continue }
    for (const e of s.elements) { const old = was.elements.find((x) => x.id === e.id); if (old !== e && mine.objects.has(e.id)) return true }
    for (const old of was.elements) if (!s.elements.some((x) => x.id === old.id) && mine.objects.has(old.id)) return true
  }
  return false
}
