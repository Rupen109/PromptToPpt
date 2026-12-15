import { describe, expect, it } from 'vitest'
import { elementSchema, type Slide, type SlideElement } from '@prompttoppt/validation'
import { getTheme } from '../themes'
import { composeSlide } from '../layout'
import { planPolish } from './polish'

const theme = getTheme('cobalt')
const el = (o: Record<string, unknown>): SlideElement => elementSchema.parse({ rotation: 0, locked: false, opacity: 1, zIndex: 1, ...o })
const text = (id: string, words: string, o: Record<string, unknown> = {}) => el({ id, type: 'text', x: 96, y: 120, width: 900, height: 120, role: 'body', fontSize: 32, color: 'textPrimary', paragraphs: [{ runs: [{ text: words }] }], ...o })
const hand = (elements: SlideElement[], o: Partial<Slide> = {}): Slide => ({ id: 's', layoutId: 'blank', manual: true, locked: false, validation: { status: 'passed', issues: [] }, elements, speakerNotes: '', ...o } as unknown as Slide)
const apply = (s: Slide, plan: ReturnType<typeof planPolish>): Slide => ({ ...s, elements: s.elements.map((e) => { const c = plan.changes.find((x) => x.elementId === e.id); return c ? ({ ...e, ...c.patch } as SlideElement) : e }) })
const wordsOf = (s: Slide) => s.elements.map((e) => (e.type === 'text' ? JSON.stringify(e.paragraphs) : e.id))

describe('polish one slide (pass F)', () => {
  it('a messy hand-arranged slide: left edges lined up on the margin, even gaps, one body size, a title that stands out, a box brought back on; every word kept', () => {
    const s = hand([
      text('t', 'Our plan', { role: 'title', x: 104, y: 80, height: 100, fontSize: 34 }),
      text('a', 'First point about the plan', { x: 118, y: 260, height: 80, fontSize: 30 }),
      text('b', 'Second point about the plan', { x: 96, y: 380, height: 80, fontSize: 32 }),
      text('c', 'Third point about the plan', { x: 110, y: 610, height: 80, fontSize: 32 }),
      text('off', 'A note', { x: 1600, y: 900, width: 500, height: 60, fontSize: 24, role: 'caption' }),
    ])
    const plan = planPolish(s, theme)
    const after = apply(s, plan)
    const at = (id: string) => after.elements.find((e) => e.id === id)!
    expect(plan.designed).toBe(false)
    // left edges: one line, on the margin (9% of the short side = 97)
    // (a box a pixel from the margin already counts as on it: one line, within a pixel of 97)
    const xs = new Set(['t', 'a', 'b', 'c'].map((id) => at(id).x)); expect(xs.size).toBe(1); expect(Math.abs([...xs][0]! - 97)).toBeLessThanOrEqual(1)
    // even gaps between the stacked points (first top and last bottom kept)
    const gaps = [at('b').y - at('a').y - 80, at('c').y - at('b').y - 80]
    expect(Math.abs(gaps[0]! - gaps[1]!)).toBeLessThanOrEqual(1)
    expect(at('a').y).toBe(260); expect(at('c').y).toBe(610)
    // one body size; a title clearly bigger than the body
    expect(new Set(['a', 'b', 'c'].map((id) => (at(id) as { fontSize: number }).fontSize)).size).toBe(1)
    expect((at('t') as { fontSize: number }).fontSize).toBeGreaterThan(32 * 1.2)
    // the box off the slide is back inside the margins
    expect(at('off').x + at('off').width).toBeLessThanOrEqual(1920 - 97)
    // words never change
    expect(wordsOf(after)).toEqual(wordsOf(s))
    expect(plan.did.length).toBeGreaterThanOrEqual(4)
    expect(plan.changes.every((c) => c.verb === 'Tidied {}')).toBe(true)
  })

  it('locked, rotated and grouped boxes are never moved; a move that would make boxes overlap is not made', () => {
    const s = hand([
      text('l', 'Locked', { x: 120, y: 100, locked: true }),
      text('r', 'Turned', { x: 110, y: 300, rotation: 5 }),
      text('g1', 'In a group', { x: 130, y: 500, groupId: 'g' }),
      text('blocker', 'Sits to the left', { x: 40, y: 700, width: 70, height: 80, fontSize: 24 }),
      text('m', 'Would hit the blocker', { x: 118, y: 700, height: 80 }),
    ])
    const plan = planPolish(s, theme)
    for (const id of ['l', 'r', 'g1']) expect(plan.changes.find((c) => c.elementId === id)).toBeUndefined()
    const m = plan.changes.find((c) => c.elementId === 'm')
    expect(m?.patch?.x === undefined || m.patch.x >= 110).toBe(true)
  })

  it('a slide its design laid out keeps its layout: nothing is moved, only real problems are fixed', () => {
    let n = 0
    const composed = { id: 's', locked: false, validation: { status: 'pending', issues: [] }, ...composeSlide({ layout: 'title-body', title: 'Quarterly plan', bullets: ['Grow the north', 'Hire two people'], speakerNotes: '', sources: [] }, theme, '16:9', () => `e${n++}`) } as unknown as Slide
    const plan = planPolish(composed, theme)
    expect(plan.designed).toBe(true)
    expect(plan.changes).toEqual([])
  })

  it('a locked slide is left alone', () => {
    expect(planPolish(hand([text('a', 'x', { x: 140 }), text('b', 'y', { x: 120, y: 300 })], { locked: true }), theme).changes).toEqual([])
  })
})
