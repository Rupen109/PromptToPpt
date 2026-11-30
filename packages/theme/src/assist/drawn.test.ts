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

describe('a chart and a table put on THIS slide (planDataOnSlide)', async () => {
  const { planDataOnSlide } = await import('./element-ops')
  const chart = { chartType: 'bar' as const, labels: ['North', 'South', 'East'], series: [{ name: 'Q4', values: [170, 128, 104] }] }
  const table = { header: ['Region', 'Q4'], rows: [['North', '170'], ['South', '128'], ['East', '104']] }
  const doc = (slide: unknown) => deck(slide)
  const emptyish = { id: 's', locked: false, validation: { status: 'pending' as const, issues: [] }, layoutId: 'blank', elements: [{ type: 'text', id: 'ti', role: 'title', x: 100, y: 60, width: 1700, height: 120, rotation: 0, locked: false, zIndex: 1, opacity: 1, paragraphs: [{ runs: [{ text: 'Results' }] }], color: 'textPrimary', fontSize: 60 }] }
  it('on a slide with room: the chart and the table both go in free room, apart from each other and from the title, the table text readable', () => {
    const r = planDataOnSlide(doc(emptyish), emptyish as never, { chart, table, datasetId: 'd1' }, { chart: 'c', table: 't' })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    const [c, t] = [r.changes.find((x) => x.addChart)!.addChart!, r.changes.find((x) => x.addTable)!.addTable!]
    const overlap = (a: { x: number; y: number; width: number; height: number }, b: typeof a) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
    expect(overlap(c, t)).toBe(false)
    expect(overlap(c, { x: 100, y: 60, width: 1700, height: 120 }) || overlap(t, { x: 100, y: 60, width: 1700, height: 120 })).toBe(false)
    expect(t.fontSize).toBeGreaterThanOrEqual(18)
    expect(t.x).toBeGreaterThanOrEqual(c.x + c.width) // a narrow table sits BESIDE the chart (laid out as one, under the title)
    expect(t.fontSize).toBeGreaterThanOrEqual(24)
    expect(c.datasetId).toBe('d1'); expect(t.rows).toEqual(table.rows)
  })
  it('a full slide, or a locked one: not placed (the caller puts it on a new slide instead of shrinking it)', () => {
    const pic = (id: string, x: number) => ({ type: 'image', id, src: 'https://example.com/p.jpg', alt: '', fit: 'cover', clip: 'none', x, y: 200, width: 880, height: 840, rotation: 0, locked: false, zIndex: 2, opacity: 1 })
    const full = { ...emptyish, elements: [...emptyish.elements, pic('p1', 60), pic('p2', 980)] } // (two pictures fill the slide under its title; one covering most of the slide would be a backdrop, and room)
    expect(planDataOnSlide(doc(full), full as never, { chart, table }, { chart: 'c', table: 't' }).ok).toBe(false)
    expect(planDataOnSlide(doc(emptyish), { ...emptyish, locked: true } as never, { chart }, { chart: 'c', table: 't' })).toMatchObject({ ok: false, why: 'the slide is locked' })
  })
})
