import { describe, expect, it } from 'vitest'
import { slideContentSchema, type Presentation } from '@prompttoppt/validation'
import { composeSlide } from '../index'
import { THEMES } from '../themes'
import { evaluate, undrawn } from './evaluate'

/** A new slide is DONE only when it is drawn from what it holds (the owner saw "Done" over two blank slides: an editor page left open across an update could not draw a data slide). */
const content = slideContentSchema.parse({ layout: 'data', title: 'Sales by month', chart: { chartType: 'line', labels: ['May', 'Jun', 'Jul'], series: [{ name: 'Total', values: [59090, 62076, 62593] }] }, table: { header: ['Month', 'Total'], rows: [['May', '59,090']] } })
let n = 0
const drawn = { id: 'new1', locked: false, validation: { status: 'pending' as const, issues: [] }, ...composeSlide(content, THEMES[0]!, '16:9', () => `e${n++}`) }
const deck = (slide: unknown): Presentation => ({ schemaVersion: 1, id: 'p', title: 'T', aspectRatio: '16:9', language: 'en', theme: THEMES[0]!, sources: [], slides: [slide as never] })

describe('a new slide is checked as DRAWN, not only as existing', () => {
  it('drawn from its content: done', () => {
    expect(undrawn(drawn)).toBeNull()
    expect(evaluate({ key: 'addition:0', kind: 'addition', id: 'new1', layout: 'data' }, deck(drawn), deck(drawn)).status).toBe('done')
  })
  it('only its background shapes (what an older page drew): NOT done, with the reason', () => {
    const blank = { ...drawn, elements: drawn.elements.filter((e) => e.decorative) }
    expect(undrawn(blank)).toMatch(/nothing is drawn/)
    const c = evaluate({ key: 'addition:0', kind: 'addition', id: 'new1', layout: 'data' }, deck(blank), deck(blank))
    expect(c.status).toBe('failed')
  })
  it('a chart with other figures than the slide holds, or a missing table: NOT done; a hand-made slide is never judged this way', () => {
    const wrong = { ...drawn, elements: drawn.elements.map((e) => (e.type === 'chart' ? { ...e, series: [{ name: 'Total', values: [1, 2, 3] }] } : e)) }
    expect(undrawn(wrong)).toMatch(/does not show the figures/)
    const noTable = { ...drawn, elements: drawn.elements.filter((e) => e.type !== 'table') }
    expect(undrawn(noTable)).toMatch(/should show a table/)
    expect(undrawn({ ...noTable, manual: true })).toBeNull()
  })
})
