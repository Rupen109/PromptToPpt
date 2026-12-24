import { describe, expect, it } from 'vitest'
import { promptAnalysisSchema, slideContentSchema, type SlideContent, type SlideElement } from '@prompttoppt/validation'
import { composePlaceholderSlide, composeSlide } from '../../index'
import { SAMPLES } from '../../samples'
import { DESIGNS, OWN_LAYOUTS } from '../../templates/build'
import { STYLE_CATEGORY_IDS } from '../../templates/categories'
import { pickDesign, templateSlides } from '../../templates/deck'

type TableElement = Extract<SlideElement, { type: 'table' }>
const CLASSIC = DESIGNS.filter((d) => d.category === 'classic')
const covers = ['title', 'section-divider', 'thank-you']
const slide = (c: SlideContent, d: (typeof DESIGNS)[number]) => { let n = 0; return composeSlide(c, d.theme, '16:9', () => `e${n++}`) }

describe('Classic Corporate (round 16)', () => {
  it('every template draws every slide type itself, so nothing playful from the shared pool can appear in a sober deck', () => {
    const types = [...new Set(SAMPLES.map((s) => s.layout))].filter((l) => !['section-divider', 'thank-you', 'morph', 'morph-template'].includes(l))
    for (const d of CLASSIC) expect(types.filter((l) => !OWN_LAYOUTS[d.id]![l]), d.id).toEqual([])
  })

  it('the title sits in the same box at the same size on every slide of a deck, short or long', () => {
    for (const d of CLASSIC) {
      const boxes = SAMPLES.filter((s) => !covers.includes(s.layout) && s.layout !== 'quote' && 'title' in s && s.title && !['morph', 'morph-template'].includes(s.layout)).map((s) => {
        const el = slide(s, d).elements.find((e) => e.type === 'text' && e.role === 'title')! as { x: number; y: number; width: number; height: number; fontSize: number }
        return `${el.x},${el.y},${el.width},${el.height},${el.fontSize}`
      })
      expect(boxes.length, d.id).toBeGreaterThan(15)
      expect([...new Set(boxes)], d.id).toHaveLength(1)
    }
  })

  it('no gradient, no rounded corner, no tilted picture anywhere in the sample decks', () => {
    for (const d of CLASSIC) for (const s of templateSlides(d.id, '16:9', (() => { let n = 0; return () => `e${n++}` })(), 'https://example.test')!.slides) {
      expect(s.background?.type, d.id).toBe('color')
      for (const e of s.elements) {
        expect((e as { radius?: number }).radius ?? 0, `${d.id} ${s.layoutId}`).toBe(0)
        if (e.type === 'image') expect(e.rotation, `${d.id} ${s.layoutId}`).toBe(0)
      }
    }
  })

  it('tables: figures to the right, words to the left, the total row marked, status words filled', () => {
    const c = slideContentSchema.parse({ layout: 'table', title: 'T', header: ['Item', 'Amount', 'Status'], rows: [['Freight', '262', 'Green'], ['Total', '1,284', 'Red']], speakerNotes: '', sources: [] })
    for (const d of CLASSIC) {
      const t = slide(c, d).elements.find((e) => e.type === 'table') as TableElement
      expect([...new Set(t.aligns!.map((a) => a.column))], d.id).toEqual([1])
      const fill = (row: number, column: number) => t.highlights!.find((h) => h.row === row && h.column === column)?.fill
      expect(fill(1, 0), d.id).toBeDefined()
      expect(fill(0, 0), d.id).toBeUndefined()
      expect(new Set([fill(0, 2), fill(1, 2)]).size, d.id).toBe(2)
      expect(['grid', 'rows']).toContain(t.borderLines)
    }
  })

  it('a new blank slide is plain but keeps its title frame: no page furniture, and the title bar stays behind its white title (also on Comparison, which drops ornaments)', () => {
    for (const d of CLASSIC) for (const kind of ['content', 'two-content', 'title-only', 'comparison'] as const) {
      let n = 0
      const s = composePlaceholderSlide(kind, d.theme, '16:9', () => `e${n++}`)
      const shapes = s.elements.filter((e) => e.type === 'shape')
      expect(shapes.filter((e) => e.decorative), `${d.id} ${kind}`).toEqual([])
      expect(shapes.some((e) => e.locked && e.y < 220), `${d.id} ${kind}: its line, band or bar`).toBe(true)
      if (d.theme.style?.header === 'title-bar') expect(shapes.some((e) => e.x === 0 && e.y === 0 && e.width === 1920 && e.height > 100), `${d.id} ${kind}: the bar`).toBe(true)
    }
  })

  it('it is a style, not a topic: the AI never files a request under it and an automatic pick never lands on it, while the galleries hold its five designs', () => {
    expect(STYLE_CATEGORY_IDS).toEqual(['classic'])
    const topics = promptAnalysisSchema.shape.category
    expect(topics.safeParse('strategy').success).toBe(true)
    expect(topics.safeParse('classic').data as string | undefined).not.toBe('classic')
    for (const seed of ['a', 'board meeting', 'corporate', 'audit']) for (const cat of [undefined, 'strategy', 'reports', 'unknown']) expect(pickDesign(cat, true, seed).category).not.toBe('classic')
    expect(CLASSIC.map((d) => [d.name, d.premium])).toEqual([['Board Paper', false], ['Management Report', false], ['Audit Committee', false], ['Project Status', true], ['Official Briefing', true]])
  })
})
