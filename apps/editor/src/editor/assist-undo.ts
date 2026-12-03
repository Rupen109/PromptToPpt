import type { Presentation } from '@prompttoppt/validation'
import { undoSlideIds, type AssistUndo } from './commands'

/**
 * The chat's "Undo" under one AI answer undoes THAT answer (docs/EDIT_WITH_AI_AUDIT.md, pass A). It used to press the editor's own undo, which takes back the newest
 * step: a hand edit made after the answer, or a later answer.
 *
 *  - nothing changed since the answer (it is the newest step and the deck is as it left it): the editor's own undo, exact
 *  - other things changed since, but not what this answer touched: only this answer is put back (its record, the same one "undo that" in the chat uses), as a new step
 *  - something this answer touched was changed since: refused with the slides named; undoing it would throw away that later work
 *  - no picture of the deck right after the answer (the page was reloaded): put back from the record, as "undo that" in the chat does
 */
export type AnswerUndo = { kind: 'exact' } | { kind: 'revert' } | { kind: 'refuse'; why: string }

export function planAnswerUndo(st: { doc: Presentation; past: { after: Presentation }[] }, rec: AssistUndo, after: Presentation | undefined): AnswerUndo {
  if (!after) return { kind: 'revert' }
  if (st.doc === after && st.past[st.past.length - 1]?.after === after) return { kind: 'exact' }
  const slideIn = (d: Presentation, id: string) => d.slides.find((s) => s.id === id)
  const touched = [...new Set([...undoSlideIds(rec), ...rec.added])]
  const changed = touched.filter((id) => slideIn(st.doc, id) !== slideIn(after, id) && (slideIn(st.doc, id) || slideIn(after, id)))
  const designChanged = !!rec.theme && st.doc.theme !== after.theme
  if (!changed.length && !designChanged) return { kind: 'revert' }
  const numbers = changed.map((id) => st.doc.slides.findIndex((s) => s.id === id) + 1).filter((n) => n > 0).sort((a, b) => a - b)
  const where = numbers.length ? `slide${numbers.length === 1 ? '' : 's'} ${numbers.join(', ')}` : designChanged ? 'the design' : 'a slide it changed'
  return { kind: 'refuse', why: `This AI change can't be undone on its own: ${where} ${numbers.length === 1 || (!numbers.length && designChanged) ? 'was' : 'were'} changed after it, and undoing it would also throw that work away. Use Undo in the toolbar step by step, or tell me what to put back.` }
}

/** the undo record's id inside a saved chat message (the record is saved as JSON with `id` first), without parsing up to 90 KB on every render */
export const undoIdIn = (json: string | undefined) => (json ? /^\{"id":"([^"]+)"/.exec(json)?.[1] : undefined)
