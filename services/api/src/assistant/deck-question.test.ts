import { describe, expect, it } from 'vitest'
import type { Presentation } from '@prompttoppt/validation'
import { checkedAnswer, deckForQuestions } from './deck-question.ts'

const text = (role: string, t: string, more: object = {}) => ({ id: t, type: 'text', role, paragraphs: [{ runs: [{ text: t }] }], ...more })
const doc = { slides: [
  { id: 'a', elements: [text('title', 'Our round'), text('metric', '$500K'), text('body', 'page 1', { decorative: true })] },
  { id: 'b', hidden: true, elements: [text('title', 'Plans'), { id: 't', type: 'table', header: ['Plan', 'Price'], rows: [['Pro', '$12']] }, { id: 'c', type: 'chart', chartType: 'bar', labels: ['Jan'], series: [{ name: 'Signups', values: [120] }] }] },
] } as unknown as Presentation

describe('a question about the deck is answered from what its slides say', () => {
  const deck = deckForQuestions(doc)
  it('every slide with its words counted, its table and its figures; the page furniture is left out', () => {
    expect(deck).toMatch(/Slide 1 \(3 words\):[\s\S]*\$500K/)
    expect(deck).toMatch(/Slide 2 \(5 words\), hidden when presenting:[\s\S]*Pro \| \$12[\s\S]*Signups: 120/)
    expect(deck).not.toMatch(/page 1/)
  })
  it('an answer with a figure that is nowhere in the deck is not used', () => {
    expect(checkedAnswer('Slide 1 asks for $500K.', deck, 'what about money', 2)).toBe('Slide 1 asks for $500K.')
    expect(checkedAnswer('Slide 1 asks for $750K.', deck, 'what about money', 2)).toBeNull()
  })
})
