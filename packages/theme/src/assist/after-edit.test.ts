import { describe, expect, it } from 'vitest'
import { elementSchema, presentationSchema, type Presentation, type Slide, type SlideElement } from '@prompttoppt/validation'
import { getTheme } from '../themes'
import { DESIGNS, templateSlides } from '../templates'
import { attentionAction, introducedAttention, slideAttention, tableNeed, type Attention } from './after-edit'

const theme = getTheme('cobalt')
const el = (o: Record<string, unknown>): SlideElement => elementSchema.parse({ rotation: 0, locked: false, opacity: 1, zIndex: 1, ...o })
const text = (id: string, words: string, o: Record<string, unknown> = {}) => el({ id, type: 'text', x: 120, y: 120, width: 900, height: 120, role: 'body', fontSize: 32, color: 'textPrimary', paragraphs: [{ runs: [{ text: words }] }], ...o })
const slide = (id: string, elements: SlideElement[], o: Partial<Slide> = {}): Slide => ({ id, layoutId: 'blank', locked: false, validation: { status: 'passed', issues: [] }, elements, speakerNotes: '', ...o } as unknown as Slide)
const deck = (...slides: Slide[]): Presentation => presentationSchema.parse({ schemaVersion: 1, id: 'p', title: 'T', aspectRatio: '16:9', language: 'en', theme, sources: [], slides })
const codes = (a: Attention[]) => a.map((x) => x.code)
/** applies an action the way the editor does (the editor uses its own commands; this mirrors the patch, which is all a test needs) */
const run = (d: Presentation, a: Attention): Presentation => {
  const act = attentionAction(d, a)
  if (!act) throw new Error('no fix')
  const out = structuredClone(d)
  const s = out.slides.find((x) => x.id === act.slideId)!
  if (act.kind === 'patch') Object.assign(s.elements.find((e) => e.id === act.elementId)!, act.patch)
  else if (act.kind === 'remove') s.elements = s.elements.filter((e) => e.id !== act.elementId)
  return out
}
const LONG = 'Words that go on and on, far more than this small box was ever made to hold, line after line after line, until they run out of the bottom of it. '.repeat(3)

describe('the check after an edit (pass E)', () => {
  it('reports only what the answer brought in: a slide it did not change is not looked at, a problem the slide already had is not repeated', () => {
    const before = deck(slide('a', [text('t1', 'Short words')]), slide('b', [text('t2', LONG)]))
    const after = structuredClone(before)
    ;(after.slides[0]!.elements[0] as { paragraphs: unknown }).paragraphs = [{ runs: [{ text: LONG }] }]
    const got = introducedAttention(before, after)
    expect(codes(got)).toEqual(['overflow'])
    expect(got[0]).toMatchObject({ slideId: 'a', elementId: 't1' })
    // slide b overflowed before and still does: not this answer's doing
    ;(after.slides[1]!.elements[0] as { y: number }).y = 130
    expect(codes(introducedAttention(before, after))).toEqual(['overflow'])
  })

  it('"Make it fit" picks the largest size that fits and never goes under the readable size; when nothing fits, no fix is offered', () => {
    const d = deck(slide('a', [text('t', 'A sentence that needs a second line in this box at this size, and a bit more besides', { height: 50, fontSize: 40 })]))
    const [a] = slideAttention(d.slides[0]!, d.theme)
    expect(a).toMatchObject({ code: 'overflow', fix: 'shrink_text' })
    const fixed = run(d, a!)
    const fs = (fixed.slides[0]!.elements[0] as { fontSize: number }).fontSize
    expect(fs).toBeLessThan(40); expect(fs).toBeGreaterThanOrEqual(22)
    expect(slideAttention(fixed.slides[0]!, fixed.theme)).toEqual([])
    expect(attentionAction(fixed, a!)).toBeNull() // fixed already: nothing to do
    const hopeless = deck(slide('a', [text('t', LONG, { height: 40 })]))
    expect(slideAttention(hopeless.slides[0]!, hopeless.theme)[0]).toMatchObject({ code: 'overflow' })
    expect(slideAttention(hopeless.slides[0]!, hopeless.theme)[0]!.fix).toBeUndefined()
  })

  it('hard-to-read text, an empty slide and an empty "Click to add" box are found; a locked object gets no fix', () => {
    const d = deck(
      slide('a', [text('t', 'Pale words', { color: '#F2F4FF' })]),
      slide('b', [], { layoutId: 'title-body' } as Partial<Slide>),
      slide('c', [text('t3', 'Title here', { role: 'title' }), text('h', '', { hint: 'Click to add text', y: 400 })]),
      slide('d', [text('t4', LONG, { height: 50, locked: true })]),
    )
    expect(slideAttention(d.slides[0]!, d.theme)).toEqual([{ code: 'contrast', slideId: 'a', elementId: 't', fix: 'readable' }])
    expect(codes(slideAttention(d.slides[1]!, d.theme))).toEqual(['empty_slide'])
    expect(slideAttention(d.slides[2]!, d.theme)).toEqual([{ code: 'empty_box', slideId: 'c', elementId: 'h', fix: 'remove_box' }])
    expect(slideAttention(d.slides[3]!, d.theme)[0]!.fix).toBeUndefined()
  })

  it('on a hand-arranged slide: something off the slide is moved back on, words on top of words are reported, a table past the bottom is made to fit', () => {
    const tbl = el({ id: 'tb', type: 'table', x: 120, y: 700, width: 1600, height: 300, header: ['Region', 'Q1', 'Q2'], rows: Array.from({ length: 6 }, (_, i) => [`Region ${i + 1}`, '12', '14']), fontSize: 30 })
    const d = deck(slide('a', [text('off', 'Moved too far', { x: 1500, width: 600, height: 80 }), text('x', 'First words here', { x: 120, y: 300, height: 80 }), text('y', 'Second words on top', { x: 200, y: 310, height: 80 }), tbl], { manual: true } as Partial<Slide>))
    const got = slideAttention(d.slides[0]!, d.theme)
    expect(got).toContainEqual({ code: 'off_slide', slideId: 'a', elementId: 'off', fix: 'into_slide' })
    expect(got).toContainEqual({ code: 'overlap', slideId: 'a', elementId: 'x', otherId: 'y' })
    expect(got.find((a) => a.code === 'table_too_big')).toMatchObject({ elementId: 'tb', fix: 'shrink_table' })
    const moved = run(d, got.find((a) => a.code === 'off_slide')!)
    expect((moved.slides[0]!.elements[0] as { x: number }).x).toBe(1920 - 600)
    const shrunk = run(d, got.find((a) => a.code === 'table_too_big')!)
    const t = shrunk.slides[0]!.elements[3] as Extract<SlideElement, { type: 'table' }>
    expect(t.y + tableNeed(t)).toBeLessThanOrEqual(1080)
    expect(t.y + t.height).toBeLessThanOrEqual(1080)
  })

  it('a slide the layout engine composed is trusted for its geometry: no overlap or off-slide reports there (designed closeness, tested by the theme tests)', () => {
    const d = deck(slide('a', [text('x', 'First words here', { x: 120, y: 300, height: 80 }), text('y', 'Second words on top', { x: 200, y: 310, height: 80 }), text('off', 'Bleeds', { x: 1500, width: 600, height: 80, y: 600 })]))
    expect(slideAttention(d.slides[0]!, d.theme)).toEqual([])
  })

  it('no false alarms: every template\'s own slides, freshly composed, report nothing (what an answer that adds such a slide would show)', () => {
    const noisy: string[] = []
    let seen = 0
    for (const des of DESIGNS) {
      let n = 0
      const t = templateSlides(des.id, '16:9', () => `e${n++}`, 'https://example.test/assets')
      if (!t) continue
      t.slides.forEach((s, i) => { seen++; for (const a of slideAttention({ id: `s${i}`, locked: false, validation: { status: 'pending', issues: [] }, ...s } as unknown as Slide, des.theme, '16:9')) noisy.push(`${des.id}#${i + 1} ${a.code}`) })
    }
    expect(seen).toBeGreaterThan(2000)
    expect(noisy.slice(0, 10)).toEqual([])
  }, 120_000)
})
