import { describe, expect, it } from 'vitest'
import { lengthBounds, lengthProblem, lengthTarget, textGoalProblem, textLength, type SlideContent } from '@prompttoppt/validation'

describe('a "shorter" / "longer" request is measured as the person sees it: words AND letters', () => {
  const before = textLength(['Small carriers rely on manual routing', 'Customers get vague delivery windows'])

  it('fewer but longer words are not shorter (the text takes as much room as before)', () => {
    const after = textLength(['Undersized transportation businesses', 'Customers experience imprecise windows'])
    expect(after.words).toBeLessThan(before.words)
    expect(lengthProblem(before, after, 'shorter')).toMatch(/at most \d+ words and \d+ letters/)
  })

  it('fewer words that take less room are shorter', () => {
    expect(lengthProblem(before, textLength(['Small carriers route by hand', 'Delivery windows are vague']), 'shorter')).toBeNull()
  })

  it('longer needs more words and more letters', () => {
    expect(lengthProblem(before, before, 'longer')).toMatch(/at least/)
    expect(lengthProblem(before, textLength(['Small carriers still rely on manual routing every single day', 'Customers get vague delivery windows and often miss their parcels']), 'longer')).toBeNull()
  })

  it('a slide content goal uses the same measure (notes and picture searches do not count)', () => {
    const c = (title: string, notes: string) => ({ layout: 'title-body', title, body: ['Short'], speakerNotes: notes }) as unknown as SlideContent
    expect(textGoalProblem(c('Our delivery network today', 'x'), c('Our network', 'a very long note '.repeat(30)), { length: 'shorter' })).toBeNull()
    expect(textGoalProblem(c('Our delivery network today', 'x'), c('Transcontinental logistics', 'x'), { length: 'shorter' })).toMatch(/letters/)
  })

  it('the writer aims past the line the check draws, so landing near the target still passes (M2 / E3 / D21: aiming AT the line missed it by a few letters)', () => {
    const t = lengthTarget(before, 'shorter'), b = lengthBounds(before, 'shorter')
    expect(t.words.atMost!).toBeLessThanOrEqual(b.words.atMost!)
    expect(t.chars.atMost!).toBeLessThanOrEqual(b.chars.atMost!)
    expect(lengthProblem(before, { words: t.words.atMost!, chars: t.chars.atMost! + 2 }, 'shorter')).toBeNull()
    const longer = lengthTarget(before, 'longer'), lb = lengthBounds(before, 'longer')
    expect(longer.words.atLeast!).toBeGreaterThanOrEqual(lb.words.atLeast!)
    expect(lengthProblem(before, { words: longer.words.atLeast!, chars: longer.chars.atLeast! - 2 }, 'longer')).toBeNull()
    // the message the writer gets on a miss names the target
    expect(lengthProblem(before, before, 'shorter')).toContain(`at most ${t.words.atMost} words and ${t.chars.atMost} letters`)
  })
})
