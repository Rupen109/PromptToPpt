import { beforeEach, describe, expect, it, vi } from 'vitest'
import { composeSlide, getTheme } from '@prompttoppt/theme'
import type { Presentation, SlideContent } from '@prompttoppt/validation'
import * as C from './commands'
import * as A from './object-actions'
import { useDoc } from './store'
import { useUi } from './ui'
import { clearNotes, useNotes } from '@/lib/notify'

/** Pass 4 of docs/EDITOR_RELIABILITY.md: locks, the plan's slide limit and viewers, enforced where every part of the editor goes through (the commands and the store). */
let n = 0
const gen = () => `id${++n}`
const mkDoc = (slides = 3): Presentation => {
  const theme = getTheme('cobalt')
  const c: SlideContent = { layout: 'title-body', title: 'Body', bullets: ['a', 'b'], speakerNotes: '', sources: [] }
  return { schemaVersion: 1, id: 'p1', title: 'T', aspectRatio: '16:9', language: 'en', theme, sources: [], slides: Array.from({ length: slides }, (_, i) => ({ id: `s${i}`, locked: false, validation: { status: 'pending' as const, issues: [] }, ...composeSlide(c, theme, '16:9', gen) })) }
}
const doc = () => useDoc.getState().doc!
const apply = (r: (d: C.D) => void) => useDoc.getState().apply('x', r)

beforeEach(() => {
  n = 0
  clearNotes()
  useDoc.setState({ readOnly: false, slideCap: null })
  useDoc.getState().load(mkDoc(), 1)
})

describe('a locked slide', () => {
  it('is never deleted (the menu, the assistant: one rule in the command); it can still be moved and copied, the copy unlocked', () => {
    apply((d) => C.setSlideLocked(d, 's1', true))
    expect(C.cannotDeleteSlide(doc(), 's1')).toMatch(/locked\. Unlock it first/)
    apply((d) => C.deleteSlide(d, 's1'))
    expect(doc().slides.map((s) => s.id)).toEqual(['s0', 's1', 's2'])
    apply((d) => C.moveSlide(d, 1, 2))
    expect(doc().slides.map((s) => s.id)).toEqual(['s0', 's2', 's1'])
    let copy: string | null = null
    apply((d) => { copy = C.duplicateSlide(d, 's1', gen) })
    expect(doc().slides.find((s) => s.id === copy)!.locked).toBe(false)
    expect(C.cannotDeleteSlide(doc(), copy!)).toBeNull()
  })

  it('the last slide is never deleted either, and the reason is said', () => {
    useDoc.getState().load(mkDoc(1), 1)
    expect(C.cannotDeleteSlide(doc(), 's0')).toMatch(/at least one slide/)
  })

  it('deleting, pasting or duplicating objects on it says why nothing happened (it used to do nothing, silently)', () => {
    apply((d) => C.setSlideLocked(d, 's0', true))
    const el = doc().slides[0]!.elements[0]!
    useUi.setState({ activeSlideId: 's0', selection: [el.id] })
    expect(A.remove(() => true)).toBe(false)
    expect(A.duplicate(() => true)).toBe(false)
    expect(doc().slides[0]!.elements).toHaveLength(mkDoc().slides[0]!.elements.length)
    const notes = useNotes.getState().notes
    expect(notes).toHaveLength(1) // the same reason twice is one message
    expect(notes[0]).toMatchObject({ text: expect.stringMatching(/This slide is locked\. Unlock it from the More menu/), count: 2 })
  })
})

describe("the plan's slide limit", () => {
  it('a change that adds slides past it is refused (whatever asked for it) and said; changes within it go through', () => {
    const onOver = vi.fn()
    useDoc.getState().setSlideCap({ max: 4, onOver })
    apply((d) => { C.duplicateSlide(d, 's0', gen) })
    expect(doc().slides).toHaveLength(4)
    apply((d) => { C.duplicateSlide(d, 's0', gen) })
    expect(doc().slides).toHaveLength(4)
    expect(onOver).toHaveBeenCalledWith(4)
    apply((d) => { C.addSlideAt(d, 0, C.blankSlide(d.theme as never)); C.addSlideAt(d, 0, C.blankSlide(d.theme as never)) }) // (an assistant answer with two new slides)
    expect(doc().slides).toHaveLength(4)
    expect(useDoc.getState().past).toHaveLength(1) // nothing recorded for the refused changes
  })

  it('a deck already over it (the plan changed) keeps every slide; editing and deleting work, adding does not', () => {
    useDoc.getState().load(mkDoc(6), 1)
    const onOver = vi.fn()
    useDoc.getState().setSlideCap({ max: 4, onOver })
    apply((d) => C.setTitle(d, 'Still mine'))
    expect(doc().title).toBe('Still mine')
    apply((d) => C.deleteSlide(d, 's5'))
    expect(doc().slides).toHaveLength(5)
    apply((d) => { C.duplicateSlide(d, 's0', gen) })
    expect(doc().slides).toHaveLength(5)
    expect(onOver).toHaveBeenCalledTimes(1)
  })
})

describe('a viewer', () => {
  it("cannot change the deck by any route, and is not told about locks (nothing that changes the deck is offered)", () => {
    useDoc.getState().setReadOnly(true)
    const before = doc()
    apply((d) => C.deleteSlide(d, 's1'))
    apply((d) => C.setTitle(d, 'x'))
    expect(doc()).toBe(before)
    apply((d) => C.setSlideLocked(d, 's0', true)) // (refused too)
    useUi.setState({ activeSlideId: 's0', selection: [doc().slides[0]!.elements[0]!.id] })
    expect(A.remove(() => true)).toBe(false)
    expect(useNotes.getState().notes).toHaveLength(0)
  })
})

describe('a consequence of a change joins its undo step (store.amend: a table frame grown to its rows)', () => {
  it('one undo takes back the change and its consequence; nothing is amended after an undo, or into a viewer copy', () => {
    const before = doc()
    apply((d) => C.setTitle(d, 'Edited'))
    useDoc.getState().amend((d) => { d.slides[0]!.speakerNotes = 'grown' })
    expect(doc()).toMatchObject({ title: 'Edited' })
    expect(doc().slides[0]!.speakerNotes).toBe('grown')
    expect(useDoc.getState().past).toHaveLength(1)
    useDoc.getState().undo()
    expect(doc()).toEqual(before)
    useDoc.getState().amend((d) => { d.title = 'after undo' }) // (the last step was taken back: nothing to add to)
    expect(doc().title).toBe(before.title)
    useDoc.getState().redo()
    expect(doc().slides[0]!.speakerNotes).toBe('grown')
  })
})
