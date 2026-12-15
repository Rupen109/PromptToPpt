import { beforeEach, describe, expect, it } from 'vitest'
import { composeSlide, getTheme } from '@prompttoppt/theme'
import type { Presentation, SlideContent } from '@prompttoppt/validation'
import * as C from './commands'
import { planAnswerUndo, undoIdIn } from './assist-undo'
import { useDoc } from './store'

let n = 0
const gen = () => `id${++n}`
/** The chat's Undo under an AI answer undoes THAT answer, never just the newest step (docs/EDIT_WITH_AI_AUDIT.md, pass A). */
const mkDoc = (slides = 3): Presentation => {
  const theme = getTheme('cobalt')
  const c: SlideContent = { layout: 'title-body', title: 'Body', bullets: ['a', 'b'], speakerNotes: '', sources: [] }
  return { schemaVersion: 1, id: 'p1', title: 'T', aspectRatio: '16:9', language: 'en', theme, sources: [], slides: Array.from({ length: slides }, (_, i) => ({ id: `s${i}`, locked: false, validation: { status: 'pending' as const, issues: [] }, ...composeSlide(c, theme, '16:9', gen) })) }
}
const doc = () => useDoc.getState().doc!
const st = () => ({ doc: doc(), past: useDoc.getState().past })
/** an "AI answer": rename slide s1's title, recorded as the panel records it */
function answer(title: string) {
  const before = doc()
  useDoc.getState().apply('AI assistant', (d) => C.replaceContent(d, 's1', { ...(d.slides[1]!.content as SlideContent), title } as SlideContent))
  const after = doc()
  return { rec: C.snapshotAssist(before, after, false, [`Changed the title of slide 2 to ${title}`]), after }
}
const titleOf = (id: string) => (doc().slides.find((s) => s.id === id)!.content as { title: string }).title

beforeEach(() => { n = 0; useDoc.setState({ readOnly: false, slideCap: null }); useDoc.getState().load(mkDoc(), 1) })

describe('the chat\'s Undo under an AI answer', () => {
  it('nothing changed since: the exact editor undo', () => {
    const a = answer('New')
    expect(planAnswerUndo(st(), a.rec, a.after)).toEqual({ kind: 'exact' })
  })
  it('a hand edit on ANOTHER slide since: only the answer is put back, the hand edit stays (the old button took back the hand edit)', () => {
    const a = answer('New')
    useDoc.getState().apply('hand', (d) => C.replaceContent(d, 's2', { ...(d.slides[2]!.content as SlideContent), title: 'Mine' } as SlideContent))
    const how = planAnswerUndo(st(), a.rec, a.after)
    expect(how).toEqual({ kind: 'revert' })
    useDoc.getState().apply('Undo AI change', (d) => C.revertAssist(d, a.rec, 'all'))
    expect(titleOf('s1')).toBe('Body')
    expect(titleOf('s2')).toBe('Mine')
  })
  it('a later change to the SAME slide: refused, and the slide is named (undoing would throw that work away)', () => {
    const a = answer('New')
    useDoc.getState().apply('hand', (d) => C.replaceContent(d, 's1', { ...(d.slides[1]!.content as SlideContent), title: 'Mine' } as SlideContent))
    const how = planAnswerUndo(st(), a.rec, a.after)
    expect(how.kind).toBe('refuse')
    expect(how.kind === 'refuse' && how.why).toMatch(/slide 2 was changed after it/)
  })
  it('an older answer, a newer answer on another slide: the older one alone is put back', () => {
    const first = answer('First')
    const before = doc()
    useDoc.getState().apply('AI assistant', (d) => C.replaceContent(d, 's2', { ...(d.slides[2]!.content as SlideContent), title: 'Second' } as SlideContent))
    C.snapshotAssist(before, doc(), false, ['x'])
    expect(planAnswerUndo(st(), first.rec, first.after)).toEqual({ kind: 'revert' })
  })
  it('after a reload (no picture of the deck after the answer): put back from the record, as "undo that" in the chat does', () => {
    const a = answer('New')
    expect(planAnswerUndo(st(), a.rec, undefined)).toEqual({ kind: 'revert' })
  })
  it('the record id is read from the saved chat without parsing it', () => {
    const a = answer('New')
    expect(undoIdIn(JSON.stringify(a.rec))).toBe(a.rec.id)
    expect(undoIdIn(undefined)).toBeUndefined()
  })
})

describe('"undo that" after "apply my brand" puts the design back EXACTLY (owner QA 2026-12-13, BR10: the logo stayed and the answer still said "put it back")', () => {
  it('the logo the brand put on goes again with the colours and fonts; a template switch still keeps a logo', () => {
    const before = doc()
    const branded = { ...before.theme, fonts: { heading: 'Playfair Display', body: 'Inter' }, brand: { name: 'Acme', logo: { src: 'https://x.test/logo.png', aspect: 3 } } }
    useDoc.getState().apply('AI assistant', (d) => C.applyThemeObject(d, structuredClone(branded)))
    const rec = C.snapshotAssist(before, doc(), true, ['Changed the colours, fonts and logo of the whole deck'])
    expect(doc().theme.brand?.logo).toBeTruthy()
    useDoc.getState().apply('Undo AI change', (d) => C.revertAssist(d, rec, 'all'))
    expect(doc().theme).toEqual(before.theme)
    expect(doc().theme.brand).toBeUndefined()
    // (choosing another design is not an undo: the company logo stays on the deck)
    useDoc.getState().apply('logo', (d) => C.applyThemeObject(d, structuredClone(branded)))
    useDoc.getState().apply('template', (d) => C.applyThemeObject(d, structuredClone(getTheme('midnight'))))
    expect(doc().theme.brand?.logo?.src).toBe('https://x.test/logo.png')
  })
})

describe('"put the design back" is exact on the slides nobody touched since (R03, 2026-12-15)', () => {
  it('a deck drawn with older text sizes comes back with ITS sizes, not redrawn ones; a slide edited since keeps that edit', () => {
    // the deck as an older engine drew it: other text sizes than today's
    useDoc.getState().apply('older engine', (d) => { for (const s of d.slides) for (const e of s.elements) if (e.type === 'text') (e as { fontSize: number }).fontSize = 61 })
    const before = doc()
    useDoc.getState().apply('AI assistant', (d) => C.applyThemeObject(d, structuredClone(getTheme('midnight'))))
    const after = doc()
    const rec = C.snapshotAssist(before, after, true, ['Changed the design'])
    useDoc.getState().apply('hand', (d) => C.replaceContent(d, 's2', { ...(d.slides[2]!.content as SlideContent), title: 'Mine' } as SlideContent))
    useDoc.getState().apply('Undo AI change', (d) => C.revertAssist(d, rec, 'all', undefined, { before, after }))
    expect(doc().theme).toEqual(before.theme)
    expect(doc().slides[0]).toEqual(before.slides[0])
    expect(doc().slides[1]).toEqual(before.slides[1])
    expect(titleOf('s2')).toBe('Mine') // edited after the answer: kept, drawn in the old design
    // without the decks (a reload since): drawn again in the old design, as before
    useDoc.getState().load(before, 1)
    useDoc.getState().apply('AI assistant', (d) => C.applyThemeObject(d, structuredClone(getTheme('midnight'))))
    useDoc.getState().apply('Undo AI change', (d) => C.revertAssist(d, rec, 'all'))
    expect(doc().theme).toEqual(before.theme)
  })
})
