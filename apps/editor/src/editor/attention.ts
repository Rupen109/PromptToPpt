import type { AttentionAction } from '@prompttoppt/theme'
import * as C from './commands'
import type { D } from './commands'

/**
 * A fix offered by the check after an AI edit (theme/assist/after-edit.ts, pass E), applied through the editor's own commands: the readability pass for a slide's text,
 * removing an empty box, or a change to one object (its size, its place, its text size). The caller wraps it in one `apply`, so a fix is one step Undo takes back.
 */
export function runAttentionFix(d: D, act: AttentionAction) {
  if (act.kind === 'readable') C.makeSlideReadable(d, act.slideId)
  else if (act.kind === 'remove') C.removeElements(d, act.slideId, [act.elementId])
  else C.updateElement(d, act.slideId, act.elementId, act.patch)
}

/**
 * Several fixes at once ("Fix all"), in the one order that keeps each right: places and sizes first, removals next, colours last. The readability pass reads what is
 * behind each word, so it must run after a box is moved back onto the slide (a box moved onto a dark panel needs light words). Once per slide is enough for it.
 */
export function orderFixes(acts: readonly AttentionAction[]): AttentionAction[] {
  const rank = (a: AttentionAction) => (a.kind === 'patch' ? 0 : a.kind === 'remove' ? 1 : 2)
  const seen = new Set<string>()
  return [...acts].sort((a, b) => rank(a) - rank(b)).filter((a) => a.kind !== 'readable' || (!seen.has(a.slideId) && !!seen.add(a.slideId)))
}
