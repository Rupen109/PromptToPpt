import { beforeEach, describe, expect, it } from 'vitest'
import { attentionAction, composeSlide, getTheme, introducedAttention } from '@prompttoppt/theme'
import type { Presentation, SlideContent } from '@prompttoppt/validation'
import * as C from './commands'
import { orderFixes, runAttentionFix } from './attention'
import { useDoc } from './store'

/** The check after an AI edit and its one-click fixes, through the editor's own store and commands (docs/EDIT_WITH_AI_AUDIT.md, pass E). */
let n = 0
const gen = () => `id${++n}`
const mkDoc = (): Presentation => {
  const theme = getTheme('cobalt')
  const c: SlideContent = { layout: 'title-body', title: 'Quarterly plan', bullets: ['Grow the north', 'Hire two people'], speakerNotes: '', sources: [] }
  return { schemaVersion: 1, id: 'p1', title: 'T', aspectRatio: '16:9', language: 'en', theme, sources: [], slides: [0, 1].map((i) => ({ id: `s${i}`, locked: false, validation: { status: 'pending' as const, issues: [] }, ...composeSlide(c, theme, '16:9', gen) })) } as Presentation
}
const doc = () => useDoc.getState().doc!

beforeEach(() => { n = 0; useDoc.setState({ readOnly: false, slideCap: null }); useDoc.getState().load(mkDoc(), 1) })

describe('the check after an AI edit (pass E)', () => {
  it('an answer that moves a box off the slide and makes its words unreadable: both found on that slide only, each fixed in one undoable step', () => {
    const before = doc()
    const body = before.slides[1]!.elements.find((e) => e.type === 'text' && e.role === 'body')!
    useDoc.getState().apply('AI assistant', (d) => C.updateElement(d, 's1', body.id, { x: 1700, color: before.theme.colors.background } as never))
    const after = doc()
    const found = introducedAttention(before, after)
    expect(found.map((a) => [a.code, a.slideId, a.fix])).toEqual(expect.arrayContaining([['contrast', 's1', 'readable'], ['off_slide', 's1', 'into_slide']]))
    expect(found.every((a) => a.slideId === 's1')).toBe(true)

    // "Fix all": one step, places before colours (the words are recoloured for the panel the box lands on, not for where it was)
    const steps = useDoc.getState().past.length
    const acts = orderFixes(found.map((a) => attentionAction(doc(), a)!))
    expect(acts.map((a) => a.kind)).toEqual(['patch', 'readable'])
    useDoc.getState().apply('Fix 2 problems', (d) => { for (const act of acts) runAttentionFix(d, act) })
    expect(useDoc.getState().past.length).toBe(steps + 1)
    expect(introducedAttention(before, doc())).toEqual([])
    // the problems are gone, so the items have nothing left to do (the list shows them as fixed)
    for (const a of found) expect(attentionAction(doc(), a)).toBeNull()
    // one Undo takes the fixes back
    useDoc.getState().undo()
    expect(introducedAttention(before, doc()).map((a) => a.code).sort()).toEqual(['contrast', 'off_slide'])
  })

  it('a locked object is never changed by a fix (none is offered)', () => {
    const before = doc()
    const body = before.slides[0]!.elements.find((e) => e.type === 'text' && e.role === 'body')!
    useDoc.getState().apply('AI assistant', (d) => C.updateElement(d, 's0', body.id, { x: 1700, locked: true } as never))
    const found = introducedAttention(before, doc())
    expect(found.find((a) => a.code === 'off_slide')).toBeDefined()
    expect(found.find((a) => a.code === 'off_slide')!.fix).toBeUndefined()
  })
})
