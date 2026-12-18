import { describe, expect, it } from 'vitest'
import { CANVAS, elementSchema, type DesignPlan, type Slide, type SlideContent, type SlideElement, type TextElement } from '@prompttoppt/validation'
import { getTheme } from '../themes'
import { composeSlide } from '../layout'
import { contrastRatio } from '../color'
import { effectiveBackground, resolveColor } from '../validate'
import { unreadableTexts } from './expectations'
import { DATA_SAMPLE, SAMPLES } from '../samples'
import { designCopySourceTexts, designCopyTexts, normaliseDesignPlan, placeIntoDesign, planLooksLikeTitleSlide, type PlaceResult } from './design-copy'

const theme = getTheme('cobalt')
const { width: W, height: H } = CANVAS['16:9']
let n = 0
const newId = () => `n${++n}`

const designed = (content: SlideContent): Slide => {
  const c = composeSlide(content, theme, '16:9')
  return { id: 's1', layoutId: content.layout, content, elements: c.elements, background: c.background, speakerNotes: '', sources: [], locked: false, validation: { status: 'passed', issues: [] } } as unknown as Slide
}
const el = (o: Record<string, unknown>): SlideElement => elementSchema.parse({ rotation: 0, locked: false, opacity: 1, zIndex: 1, ...o })
const text = (id: string, words: string | string[], o: Record<string, unknown> = {}) => el({ id, type: 'text', x: 96, y: 120, width: 900, height: 120, role: 'body', fontSize: 32, color: 'textPrimary', paragraphs: (Array.isArray(words) ? words : [words]).map((t) => ({ runs: [{ text: t }] })), ...o })
const manual = (elements: SlideElement[]): Slide => ({ id: 's2', layoutId: 'blank', manual: true, locked: false, validation: { status: 'passed', issues: [] }, elements, speakerNotes: '', sources: [] } as unknown as Slide)

/** the hard rules every result must meet: the same words, every box inside the slide, every box a valid element, ids fresh */
function expectSound(before: Slide, r: PlaceResult) {
  expect(r.refused).toBeUndefined()
  expect(designCopyTexts(r.elements)).toEqual(designCopySourceTexts(before, theme, '16:9'))
  for (const e of r.elements) {
    expect(elementSchema.safeParse(e).success).toBe(true)
    expect(e.x).toBeGreaterThanOrEqual(0); expect(e.y).toBeGreaterThanOrEqual(0)
    expect(e.x + e.width).toBeLessThanOrEqual(W); expect(e.y + e.height).toBeLessThanOrEqual(H)
    if (e.type === 'text') expect(e.fontSize).toBeGreaterThanOrEqual(22)
  }
  const old = new Set(before.elements.map((e) => e.id))
  expect(r.elements.filter((e) => old.has(e.id))).toEqual([])
  expect(new Set(r.elements.map((e) => e.id)).size).toBe(r.elements.length)
}
const texts = (r: PlaceResult) => r.elements.filter((e): e is TextElement => e.type === 'text')
const words = (t: TextElement) => t.paragraphs.map((p) => p.runs.map((x) => x.text).join(''))

// a picture of a two-column content slide: a thin accent band at the top, the title, two lists side by side, a small footer line
const twoColumns: DesignPlan = {
  background: { kind: 'color' },
  regions: [
    { role: 'shape', x: 0, y: 0, w: 1, h: 0.03, shape: 'rect', order: 0 },
    { role: 'title', x: 0.06, y: 0.08, w: 0.88, h: 0.14, align: 'left', size: 'l', order: 1 },
    { role: 'bullets', x: 0.06, y: 0.28, w: 0.42, h: 0.6, align: 'left', size: 's', order: 2 },
    { role: 'bullets', x: 0.52, y: 0.28, w: 0.42, h: 0.6, align: 'left', size: 's', order: 3 },
  ],
}
// a picture of a cover: a centred headline, a line under it, a band at the foot
const cover: DesignPlan = {
  background: { kind: 'gradient', angle: 160 },
  regions: [
    { role: 'title', x: 0.1, y: 0.3, w: 0.8, h: 0.2, align: 'center', size: 'xl', order: 0 },
    { role: 'subtitle', x: 0.2, y: 0.53, w: 0.6, h: 0.08, align: 'center', size: 'm', order: 1 },
    { role: 'shape', x: 0, y: 0.9, w: 1, h: 0.1, shape: 'rect', order: 2 },
  ],
}
// a picture of a "photo on the right" slide
const photoRight: DesignPlan = {
  background: { kind: 'color' },
  regions: [
    { role: 'picture', x: 0.55, y: 0, w: 0.45, h: 1, shape: 'rect', order: 2 },
    { role: 'title', x: 0.06, y: 0.1, w: 0.44, h: 0.18, size: 'l', order: 0 },
    { role: 'body', x: 0.06, y: 0.32, w: 0.44, h: 0.55, size: 's', order: 1 },
  ],
}

describe('copy a design from a picture: placing the slide into the plan', () => {
  it('a designed bullets slide into a two-column picture design: the title in the title area, the points split over both columns, every word kept', () => {
    const points = ['Revenue grew in every region this year', 'Costs fell after the move to one supplier', 'Two new markets opened in spring', 'Customer churn is the lowest on record', 'The team doubled in size', 'Next year: launch the subscription plan']
    const s = designed({ layout: 'title-body', title: 'Where we stand in 2026', bullets: points, speakerNotes: '', sources: [] } as SlideContent)
    const r = placeIntoDesign({ slide: s, plan: twoColumns, theme, aspect: '16:9', newId })
    expectSound(s, r)
    const title = texts(r).find((t) => t.role === 'title')!
    expect(words(title)).toEqual(['Where we stand in 2026'])
    expect(title.x).toBe(Math.round(0.06 * W))
    const cols = texts(r).filter((t) => t.role === 'body').sort((a, b) => a.x - b.x)
    expect(cols).toHaveLength(2)
    expect(cols[1]!.x).toBeGreaterThan(W / 2)
    // reading order kept: the left column has the first points, the right the rest
    expect([...words(cols[0]!), ...words(cols[1]!)]).toEqual(points)
    expect(words(cols[0]!).length).toBeGreaterThanOrEqual(2); expect(words(cols[1]!).length).toBeGreaterThanOrEqual(2)
    // a list area draws its points as a list
    expect(cols[0]!.paragraphs.every((p) => p.list === 'bullet')).toBe(true)
    // the band is a shape, under the text
    const band = r.elements.find((e) => e.type === 'shape' && e.y === 0)!
    expect(band.zIndex).toBeLessThan(Math.min(...texts(r).map((t) => t.zIndex)))
    expect(r.placed.join(' | ')).toMatch(/across 2 text areas/)
  })

  it('a title slide: the cover design is recognised as a title slide, a content design is not; title and subtitle land in their areas', () => {
    expect(planLooksLikeTitleSlide(cover)).toBe(true)
    expect(planLooksLikeTitleSlide(twoColumns)).toBe(false)
    expect(planLooksLikeTitleSlide(photoRight)).toBe(false)
    const s = designed({ layout: 'title', title: 'Northwind Annual Review', subtitle: 'Results and plans for the year ahead', speakerNotes: '', sources: [] } as SlideContent)
    const r = placeIntoDesign({ slide: s, plan: cover, colours: { background: { from: '#1B2A4A', to: '#3C5A99' }, regions: { 2: { fill: '#F2C14E' } } }, theme, aspect: '16:9', newId })
    expectSound(s, r)
    const title = texts(r).find((t) => t.role === 'title')!, sub = texts(r).find((t) => t.role === 'subtitle')!
    expect(title.align).toBe('center'); expect(sub.align).toBe('center')
    expect(title.fontSize).toBeGreaterThan(sub.fontSize)
    expect(r.background).toMatchObject({ type: 'gradient', gradient: { from: '#1B2A4A', to: '#3C5A99', angle: 160 } })
    expect(r.elements.some((e) => e.type === 'shape' && e.fill === '#F2C14E')).toBe(true)
  })

  it('a hand-made slide with a picture: the picture keeps its address and credit, fills the picture area (cover, its old crop dropped), the text goes left', () => {
    const pic = el({ id: 'p', type: 'image', x: 100, y: 500, width: 600, height: 400, src: 'https://images.example.com/team.jpg', alt: 'The team at work', crop: { x: 0.1, y: 0.1, w: 0.5, h: 0.5 }, attribution: { author: 'A. Person', url: 'https://example.com/a', source: 'Unsplash', license: 'Unsplash License' } })
    const s = manual([text('t', 'Meet the team', { role: 'title', fontSize: 60 }), text('b', ['Twelve people in three cities', 'Design, engineering and support'], { y: 300, height: 160 }), pic])
    const r = placeIntoDesign({ slide: s, plan: photoRight, theme, aspect: '16:9', newId })
    expectSound(s, r)
    const img = r.elements.find((e) => e.type === 'image')!
    expect(img).toMatchObject({ src: 'https://images.example.com/team.jpg', alt: 'The team at work', fit: 'cover', x: Math.round(0.55 * W), y: 0, height: H, attribution: { author: 'A. Person' } })
    expect('crop' in img).toBe(false)
    expect(texts(r).every((t) => t.x + t.width <= W * 0.55)).toBe(true)
    expect(img.zIndex).toBeLessThan(Math.min(...texts(r).map((t) => t.zIndex)))
  })

  it('a picture with no picture area: a photo-background design takes it as the background (under a veil); otherwise it goes in a free space, said in the notes', () => {
    const pic = el({ id: 'p', type: 'image', x: 1000, y: 200, width: 800, height: 600, src: 'https://images.example.com/city.jpg', alt: 'A city at night' })
    const s = manual([text('t', 'Our city', { role: 'title' }), pic])
    const photoPlan: DesignPlan = { background: { kind: 'photo' }, regions: [{ role: 'title', x: 0.1, y: 0.4, w: 0.8, h: 0.2, size: 'xl', align: 'center', order: 0 }] }
    const a = placeIntoDesign({ slide: s, plan: photoPlan, colours: { background: { from: '#202020' } }, theme, aspect: '16:9', newId })
    expect(a.refused).toBeUndefined()
    expect(a.background).toMatchObject({ type: 'image', value: 'https://images.example.com/city.jpg', overlay: { color: '#0B0F1A', opacity: 0.7 } })
    expect(a.elements.some((e) => e.type === 'image')).toBe(false)
    expect(unreadableTexts({ ...s, background: a.background, elements: a.elements } as Slide, theme)).toBe(0)
    const textOnly: DesignPlan = { background: { kind: 'color' }, regions: [{ role: 'title', x: 0.06, y: 0.06, w: 0.88, h: 0.15, order: 0 }, { role: 'body', x: 0.06, y: 0.25, w: 0.4, h: 0.6, order: 1 }] }
    const b = placeIntoDesign({ slide: s, plan: textOnly, theme, aspect: '16:9', newId })
    expectSound(s, b)
    const img = b.elements.find((e) => e.type === 'image')!
    expect(img.x).toBeGreaterThan(0.46 * W) // in the free right half, clear of the text areas
    expect(b.notes.join(' ')).toMatch(/no picture area/)
  })

  it('too much text for the design is refused with a plain reason and no boxes; a title too long for its area too', () => {
    const tight: DesignPlan = {
      background: { kind: 'color' },
      regions: [
        { role: 'title', x: 0, y: 0, w: 1, h: 0.2, order: 0 },
        { role: 'body', x: 0, y: 0.2, w: 0.5, h: 0.1, order: 1 },
        { role: 'picture', x: 0.5, y: 0.2, w: 0.5, h: 0.8, order: 2 },
        { role: 'shape', x: 0, y: 0.3, w: 0.5, h: 0.7, order: 3 },
      ],
    }
    const long = Array.from({ length: 6 }, (_, i) => `Point ${i + 1}: a long sentence that explains the finding in full detail, with the numbers and the reasons behind them`)
    const s = manual([text('t', 'Findings', { role: 'title' }), text('b', long, { y: 300, height: 700 })])
    const r = placeIntoDesign({ slide: s, plan: tight, theme, aspect: '16:9', newId })
    expect(r.refused).toMatch(/do not fit the text areas of the design in the picture, even at 11 pt/)
    expect(r.elements).toEqual([])
    const big = manual([text('t', 'A very long title that goes on and on about every single thing this slide is going to cover today and tomorrow', { role: 'title' })])
    // a tiny title area hemmed in by other areas (a picture beside it, text right under it): no room to grow, so it is said
    const tinyTitle: DesignPlan = { background: { kind: 'color' }, regions: [
      { role: 'title', x: 0.1, y: 0.1, w: 0.2, h: 0.04, order: 0 },
      { role: 'picture', x: 0.32, y: 0.05, w: 0.64, h: 0.4, order: 1 },
      { role: 'body', x: 0.1, y: 0.16, w: 0.2, h: 0.7, order: 2 },
    ] }
    expect(placeIntoDesign({ slide: big, plan: tinyTitle, theme, aspect: '16:9', newId }).refused).toMatch(/title is too long/)
    // the same tiny area alone on the slide GROWS into the free room beside and below it (grow before shrinking) and the title keeps a readable size
    const lone: DesignPlan = { background: { kind: 'color' }, regions: [{ role: 'title', x: 0.1, y: 0.1, w: 0.2, h: 0.04, order: 0 }] }
    const grown = placeIntoDesign({ slide: big, plan: lone, theme, aspect: '16:9', newId })
    expect(grown.refused).toBeUndefined()
    const t = texts(grown).find((x) => x.role === 'title')!
    expect(t.width).toBeGreaterThan(0.5 * W)
    expect(t.fontSize).toBeGreaterThanOrEqual(30)
  })

  it('the extra text goes into the spare text areas, largest first, before anything is refused', () => {
    const plan: DesignPlan = {
      background: { kind: 'color' },
      regions: [
        { role: 'title', x: 0.05, y: 0.05, w: 0.9, h: 0.12, order: 0 },
        { role: 'body', x: 0.05, y: 0.2, w: 0.9, h: 0.1, order: 1 },
        { role: 'quote', x: 0.05, y: 0.35, w: 0.9, h: 0.55, order: 2 },
        { role: 'picture', x: 0, y: 0.92, w: 1, h: 0.08, order: 3 },
      ],
    }
    const pts = Array.from({ length: 5 }, (_, i) => `Point ${i + 1} explains one part of the plan in a full sentence`)
    const s = manual([text('t', 'The plan', { role: 'title' }), text('b', pts, { y: 300, height: 600 })])
    const r = placeIntoDesign({ slide: s, plan, theme, aspect: '16:9', newId })
    expectSound(s, r)
    const body = texts(r).filter((t) => t.role === 'body').sort((a, b) => a.y - b.y)
    expect(body).toHaveLength(2)
    expect(body[1]!.y).toBe(Math.round(0.35 * H)) // the spare quote area took the rest
    expect(body.flatMap(words)).toEqual(pts)
  })

  it('invalid regions are normalised: outside the slide or empty dropped, part-outside clamped, overlapping text untangled; normalising twice changes nothing', () => {
    const messy: DesignPlan = {
      background: { kind: 'color' },
      regions: [
        { role: 'title', x: -0.1, y: 0.05, w: 0.7, h: 0.15, order: 0 },
        { role: 'body', x: 0.05, y: 0.1, w: 0.9, h: 0.8, order: 1 }, // overlaps the title: gives way below it
        { role: 'picture', x: 1.2, y: 0.2, w: 0.3, h: 0.3, order: 2 }, // off the slide
        { role: 'caption', x: 0.3, y: 0.3, w: 0, h: 0.1, order: 3 }, // no width
        { role: 'shape', x: 0.8, y: 0.8, w: 0.5, h: 0.5, order: 4 }, // part outside
        { role: 'caption', x: 0.1, y: 0.3, w: 0.3, h: 0.2, order: 5 }, // inside the body: under a third of it is left beside it → dropped
      ],
    }
    const p = normaliseDesignPlan(messy)
    expect(p.regions.map((r) => r.role)).toEqual(['title', 'body', 'shape'])
    expect(p.regions[0]).toMatchObject({ x: 0, w: 0.6 })
    expect(p.regions[1]!.y).toBeCloseTo(0.2, 4); expect(p.regions[1]!.y + p.regions[1]!.h).toBeCloseTo(0.9, 4)
    expect(p.regions[2]).toMatchObject({ x: 0.8, y: 0.8, w: 0.2, h: 0.2 })
    expect(p.regions.map((r) => r.order)).toEqual([0, 1, 2])
    expect(normaliseDesignPlan(p)).toEqual(p)
    // and placing into it is sound
    const s = manual([text('t', 'Messy picture', { role: 'title' }), text('b', ['One', 'Two'])])
    expectSound(s, placeIntoDesign({ slide: s, plan: messy, theme, aspect: '16:9', newId }))
  })

  it('colours come from the pixels and every text reads on what is under it, even when the picture\'s ink would not', () => {
    const plan: DesignPlan = {
      background: { kind: 'color' },
      regions: [
        { role: 'title', x: 0.05, y: 0.05, w: 0.9, h: 0.18, size: 'l', order: 0 },
        { role: 'body', x: 0.05, y: 0.3, w: 0.42, h: 0.6, order: 1 },
        { role: 'body', x: 0.53, y: 0.3, w: 0.42, h: 0.6, order: 2 },
      ],
    }
    // a dark picture with a light card behind the right column; the sampler's inks are deliberately poor (dark on dark) to prove the readability step
    const colours = { background: { from: '#101820' }, regions: { 0: { ink: '#1A1A1A' }, 1: { ink: '#202020' }, 2: { fill: '#F4F1E8', ink: '#F4F1E8' } } }
    const s = designed({ layout: 'title-body', title: 'Three reasons', bullets: ['Faster', 'Cheaper', 'Kinder to the planet', 'Built here'], speakerNotes: '', sources: [] } as SlideContent)
    const r = placeIntoDesign({ slide: s, plan, colours, theme, aspect: '16:9', newId })
    expectSound(s, r)
    expect(r.background).toEqual({ type: 'color', value: '#101820' })
    const card = r.elements.find((e) => e.type === 'shape' && e.fill === '#F4F1E8')!
    expect(card).toMatchObject({ x: Math.round(0.53 * W), width: Math.round(0.42 * W) })
    const after = { ...s, background: r.background, elements: r.elements } as Slide
    expect(unreadableTexts(after, theme)).toBe(0)
    for (const t of texts(r)) expect(contrastRatio(resolveColor(t.color, theme, after), effectiveBackground(after, theme, t))).toBeGreaterThanOrEqual(3)
    // the text on the light card is dark, the text on the dark slide is light
    const right = texts(r).find((t) => t.x > W / 2)!, title = texts(r).find((t) => t.role === 'title')!
    expect(contrastRatio(resolveColor(right.color, theme, after), '#000000')).toBeLessThan(contrastRatio(resolveColor(right.color, theme, after), '#FFFFFF'))
    expect(contrastRatio(resolveColor(title.color, theme, after), '#FFFFFF')).toBeLessThan(contrastRatio(resolveColor(title.color, theme, after), '#000000'))
  })

  it('a chart and a table go to their areas; a table keeps every cell and is never set under 11 pt', () => {
    const chart = el({ id: 'c', type: 'chart', x: 100, y: 300, width: 800, height: 600, chartType: 'bar', labels: ['Q1', 'Q2', 'Q3'], series: [{ name: 'Sales', values: [3, 5, 8] }] })
    const table = el({ id: 'tb', type: 'table', x: 1000, y: 300, width: 800, height: 400, header: ['Region', 'Sales'], rows: [['North', '12'], ['South', '9']] })
    const s = manual([text('t', 'Sales by quarter', { role: 'title' }), chart, table])
    const plan: DesignPlan = { background: { kind: 'color' }, regions: [
      { role: 'title', x: 0.05, y: 0.05, w: 0.9, h: 0.15, order: 0 },
      { role: 'table', x: 0.55, y: 0.3, w: 0.4, h: 0.6, order: 2 },
      { role: 'chart', x: 0.05, y: 0.3, w: 0.45, h: 0.6, order: 1 },
    ] }
    const r = placeIntoDesign({ slide: s, plan, theme, aspect: '16:9', newId })
    expectSound(s, r)
    expect(r.elements.find((e) => e.type === 'chart')).toMatchObject({ x: Math.round(0.05 * W), labels: ['Q1', 'Q2', 'Q3'] })
    const t = r.elements.find((e) => e.type === 'table')!
    expect(t).toMatchObject({ x: Math.round(0.55 * W), rows: [['North', '12'], ['South', '9']] })
    expect(t.type === 'table' && (t.fontSize ?? 30) >= 22).toBe(true)
  })

  it('the logo and hidden objects stay as they were; the old design\'s ornaments are replaced; icons without an icon area are said, not drawn', () => {
    const logo = el({ id: 'logo', type: 'image', x: 1700, y: 40, width: 160, height: 60, src: 'https://images.example.com/logo.png', alt: 'Logo', brand: true })
    const orn = el({ id: 'orn', type: 'shape', x: 0, y: 0, width: 1920, height: 20, shape: 'rect', fill: 'accent', decorative: true })
    const icon = el({ id: 'i', type: 'icon', x: 100, y: 100, width: 80, height: 80, name: 'rocket' })
    const s = manual([text('t', 'Launch', { role: 'title' }), logo, orn, icon])
    const r = placeIntoDesign({ slide: s, plan: twoColumns, theme, aspect: '16:9', newId })
    expect(r.refused).toBeUndefined()
    expect(r.elements.find((e) => e.id === 'logo')).toMatchObject({ x: 1700, y: 40, brand: true })
    expect(r.elements.find((e) => e.id === 'orn')).toBeUndefined()
    expect(r.elements.some((e) => e.type === 'icon')).toBe(false)
    expect(r.notes.join(' ')).toMatch(/Left out 1 icon/)
    expect(Math.max(...r.elements.map((e) => e.zIndex))).toBe(r.elements.find((e) => e.id === 'logo')!.zIndex)
  })

  it('every slide type at its longest (the layout samples) either keeps every word in a rich design or is refused with a reason and no boxes', () => {
    const rich: DesignPlan = { background: { kind: 'color' }, regions: [
      { role: 'title', x: 0.05, y: 0.04, w: 0.9, h: 0.12, size: 'l', order: 0 },
      { role: 'bullets', x: 0.05, y: 0.19, w: 0.43, h: 0.77, order: 1 },
      { role: 'body', x: 0.52, y: 0.19, w: 0.43, h: 0.4, order: 2 },
      { role: 'picture', x: 0.52, y: 0.62, w: 0.21, h: 0.34, order: 3 },
      { role: 'chart', x: 0.74, y: 0.62, w: 0.21, h: 0.34, order: 4 },
    ] }
    let placed = 0
    for (const content of [...SAMPLES, DATA_SAMPLE]) {
      const s = designed(content)
      const src = designCopySourceTexts(s, theme, '16:9')
      const title = (content as { title?: string }).title
      if (title) expect(src).toContain(title)
      const r = placeIntoDesign({ slide: s, plan: rich, theme, aspect: '16:9', newId })
      if (r.refused) { expect(r.elements).toEqual([]); expect(r.refused.length).toBeGreaterThan(20); continue }
      expectSound(s, r)
      placed++
    }
    expect(placed).toBeGreaterThanOrEqual(15)
  })
})

describe('copy a design: the headline area', () => {
  // a slide picture read as: a small kicker the reader called "title", a big figure, a lead line, a short list, a photo (copy design QA 2026-12-18)
  const kicker: DesignPlan = { background: { kind: 'color' }, regions: [
    { role: 'title', x: 0.048, y: 0.098, w: 0.192, h: 0.044, size: 'm', align: 'left', order: 0 },
    { role: 'number', x: 0.048, y: 0.232, w: 0.281, h: 0.207, size: 'xl', align: 'left', order: 1 },
    { role: 'body', x: 0.048, y: 0.499, w: 0.478, h: 0.116, size: 'l', align: 'left', order: 2 },
    { role: 'bullets', x: 0.048, y: 0.665, w: 0.3, h: 0.082, size: 's', align: 'left', order: 3 },
    { role: 'picture', x: 0.57, y: 0.075, w: 0.382, h: 0.616, shape: 'rounded', order: 4 },
  ] }
  it('a slide with no figure of its own: its title takes the big figure area (the headline), not the small kicker the reader called "title"', () => {
    const s = designed({ layout: 'title-body', title: 'Weekly orders since launch', bullets: ['Orders grow 9% a week, with no paid advertising.'], speakerNotes: '', sources: [] } as SlideContent)
    const r = placeIntoDesign({ slide: s, plan: kicker, theme, aspect: '16:9', newId })
    expectSound(s, r)
    const title = texts(r).find((t) => t.role === 'title')!
    expect(words(title)).toEqual(['Weekly orders since launch'])
    expect(title.y).toBeGreaterThanOrEqual(Math.round(0.232 * H) - 2)
    expect(title.fontSize).toBeGreaterThan(40)
  })
  it('a slide WITH a figure of its own keeps the figure in the figure area; its title goes to the title area', () => {
    const s = designed({ layout: 'big-number', title: 'Missed visits', value: '1 in 5', label: 'clinic appointments are missed', context: [], speakerNotes: '', sources: [] } as unknown as SlideContent)
    const r = placeIntoDesign({ slide: s, plan: kicker, theme, aspect: '16:9', newId })
    if (r.refused) return // (a figure that needs more room than the plan gives is said, never squeezed)
    const fig = texts(r).find((t) => words(t).join(' ').includes('1 in 5'))!
    expect(fig.y).toBeGreaterThanOrEqual(Math.round(0.232 * H) - 2)
  })
})


describe('copy a design: an empty panel and the markers of empty rows', () => {
  // a slide picture from another tool: a title, three rows of points each with a round marker beside it, and a big empty rounded panel on the right (its picture placeholder)
  const rows: DesignPlan = { background: { kind: 'color' }, regions: [
    { role: 'title', x: 0.07, y: 0.15, w: 0.47, h: 0.16, size: 'l', order: 0 },
    ...[0, 1, 2].flatMap((i) => [
      { role: 'shape' as const, x: 0.07, y: 0.47 + i * 0.133, w: 0.035, h: 0.062, shape: 'circle' as const, order: 1 + i * 2 },
      { role: 'bullets' as const, x: 0.125, y: 0.475 + i * 0.133, w: 0.4, h: 0.05, size: 's' as const, order: 2 + i * 2 },
    ]),
    { role: 'shape', x: 0.6, y: 0.1, w: 0.34, h: 0.8, shape: 'rounded', order: 8 },
  ] }
  it("the slide's picture goes into the big empty panel (not a thin free strip), and the markers of rows left empty are not drawn", () => {
    const pic = el({ id: 'p', type: 'image', x: 900, y: 200, width: 600, height: 400, src: 'https://x.test/photo.jpg', alt: 'A photo', fit: 'cover', clip: 'none' })
    const s = manual([text('t', 'The round', { role: 'title' }), text('b', 'What the money buys', { y: 300 }), pic])
    const r = placeIntoDesign({ slide: s, plan: rows, theme, aspect: '16:9', newId })
    expect(r.refused).toBeUndefined()
    const img = r.elements.find((e) => e.type === 'image')!
    expect(img.x).toBe(Math.round(0.6 * W)); expect(img.width).toBe(Math.round(0.34 * W))
    // one point: one marker beside it; the two empty rows' markers are left out
    const markers = r.elements.filter((e) => e.type === 'shape' && e.width < 0.05 * W)
    expect(markers).toHaveLength(1)
  })
})

describe('copy a design: text that runs over keeps the reading order', () => {
  it("a funnel's stages that run over a short list area never land in a label area above the title", () => {
    const plan: DesignPlan = { background: { kind: 'color' }, regions: [
      { role: 'caption', x: 0.06, y: 0.18, w: 0.2, h: 0.04, size: 'xs', order: 0 },
      { role: 'title', x: 0.06, y: 0.25, w: 0.42, h: 0.16, size: 'l', order: 1 },
      { role: 'bullets', x: 0.06, y: 0.5, w: 0.38, h: 0.06, size: 's', order: 2 },
      { role: 'shape', x: 0.52, y: 0.1, w: 0.42, h: 0.8, shape: 'rounded', order: 3 },
    ] }
    const s = designed({ layout: 'funnel', title: 'From download to weekly customer', stages: [['Download the app', '41,000'], ['First order', '14,500'], ['Third order', '8,200'], ['Weekly customer', '5,100']].map(([label, value]) => ({ label, value })), speakerNotes: '', sources: [] } as unknown as SlideContent)
    const r = placeIntoDesign({ slide: s, plan, theme, aspect: '16:9', newId })
    expect(r.refused).toBeUndefined()
    const title = texts(r).find((t) => t.role === 'title')!
    for (const t of texts(r)) if (t !== title) expect(t.y, `"${words(t).join(' ')}" is above the title`).toBeGreaterThanOrEqual(title.y)
    expect(designCopyTexts(r.elements).join(' ')).toContain('5,100')
  })
})
