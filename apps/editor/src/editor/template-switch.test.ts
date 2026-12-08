import { beforeEach, describe, expect, it } from 'vitest'
import { ALL_SAMPLE_DECKS, MAX_WEIGHT, composeDeck, designById, layoutChoices, makeColors, templateContents, templateLayouts, templateSlides } from '@prompttoppt/theme'
import type { Presentation, Slide, SlideContent, TextElement } from '@prompttoppt/validation'
import * as C from './commands'
import { useDoc } from './store'

/**
 * The Style panel's template switch, through the document store: designed slides are redrawn in the new template's own layouts with the person's words and pictures,
 * hand-arranged slides keep their objects and take the colours and fonts, nothing of the template's sample deck comes in, and one undo puts everything back.
 * The engine itself is tested in packages/theme layout/restyle.test.ts.
 */
const A = 'sales-business-case', B = 'product-ship-log'
const doc = () => useDoc.getState().doc!
const apply = (label: string, fn: (d: C.D) => void) => useDoc.getState().apply(label, fn)
const geometry = (s: { elements: Slide['elements'] }) => s.elements.filter((e) => !e.brand).map((e) => `${e.type}:${Math.round(e.x)},${Math.round(e.y)},${Math.round(e.width)},${Math.round(e.height)}`).join('|')
const textsOf = (s: { elements: Slide['elements'] }) => s.elements.flatMap((e) => (e.type === 'text' ? e.paragraphs.map((p) => p.runs.map((r) => r.text).join('').trim()) : [])).filter(Boolean)
const PHOTO = 'https://x.test/template-assets'

function load(withPhotos = false) {
  let n = 0
  const built = templateSlides(A, '16:9', () => `e${n++}`, withPhotos ? PHOTO : undefined)!
  const d: Presentation = { schemaVersion: 1, id: 'p', title: 'Deck', aspectRatio: '16:9', language: 'en', theme: built.theme, sources: [], slides: built.slides.map((s, i) => ({ id: `s${i}`, locked: false, validation: { status: 'passed' as const, issues: [] }, ...s })) as Slide[] }
  useDoc.getState().load(d, 1)
}

describe('switching the template in the Style panel', () => {
  beforeEach(() => load())

  it('redraws every designed slide in the new template\'s own layouts: the deck is the one the new template builds from the same words', () => {
    const words = doc().slides.map((s) => s.content as SlideContent)
    apply('Change template', (d) => C.applyDesign(d, B))
    expect(doc().theme.templateId).toBe(B)
    let n = 0
    const own = composeDeck(words, designById(B)!, '16:9', () => `o${n++}`)
    expect(doc().slides.map(geometry)).toEqual(own.map(geometry))
    expect(doc().slides.map(textsOf)).toEqual(own.map(textsOf))
    // and those are B's layouts, not A's: every slide type B has its own layout for looks different from how A drew it
    const own2 = templateLayouts(designById(B)!.theme)
    load()
    const inA = doc().slides.map(geometry)
    apply('Change template', (d) => C.applyDesign(d, B))
    const changed = doc().slides.filter((s, i) => own2.includes(s.layoutId as SlideContent['layout']) && geometry(s) !== inA[i])
    expect(changed.length).toBeGreaterThanOrEqual(6)
  })

  it('keeps every word and figure exactly, and brings in no words or pictures of the new template\'s sample deck', () => {
    load(true)
    const before = structuredClone(doc())
    apply('Change template', (d) => C.applyDesign(d, B))
    expect(doc().slides.map((s) => s.content)).toEqual(before.slides.map((s) => s.content))
    const mine = new Set(before.slides.flatMap((s) => JSON.stringify(s.content)))
    const sampleB = templateContents(B)!.flatMap((c) => [c.layout === 'title' || c.layout === 'section-divider' || c.layout === 'thank-you' ? c.title : 'title' in c ? String(c.title) : ''])
    for (const line of doc().slides.flatMap(textsOf)) for (const s of sampleB) if (s.split(' ').length >= 3) expect(line === s && ![...mine].some((m) => m.includes(s)), `"${line}" is a sample line of ${B}`).toBe(false)
    const pics = (p: Presentation) => new Set(p.slides.flatMap((s) => s.elements.flatMap((e) => (e.type === 'image' && e.src && !e.decorative ? [e.src] : []))))
    for (const src of pics(doc())) expect(pics(before).has(src), `${src} was not in the deck`).toBe(true)
    expect(pics(doc()).size, 'the deck\'s pictures are all still there').toBe(pics(before).size)
    // nothing from ANY sample deck that the deck did not already have
    const sampleLines = new Set(ALL_SAMPLE_DECKS.flat().flatMap((c) => ('title' in c && typeof c.title === 'string' ? [c.title] : [])))
    const had = new Set(before.slides.flatMap(textsOf))
    for (const line of doc().slides.flatMap(textsOf)) if (sampleLines.has(line)) expect(had.has(line), line).toBe(true)
  })

  it('a slide arranged by hand keeps every object where the person put it and only takes the colours and fonts', () => {
    const s = doc().slides[3]!
    const el = s.elements.find((e) => e.type === 'text')!
    apply('move', (d) => C.moveElements(d, s.id, [el.id], 40, 20))
    const hand = structuredClone(doc().slides[3]!)
    expect(hand.manual).toBe(true)
    apply('Change template', (d) => C.applyDesign(d, B))
    const after = doc().slides[3]!
    expect(geometry(after)).toBe(geometry(hand))
    expect(textsOf(after)).toEqual(textsOf(hand))
    expect(doc().theme.fonts).toEqual(designById(B)!.theme.fonts)
    if (hand.background?.type === 'color' && hand.background.value === designById(A)!.theme.colors.background) expect(after.background?.value).toBe(designById(B)!.theme.colors.background)
    // ...unless the person agrees: then it is drawn in B like the rest (its words are all in its content)
    let n = 0
    apply('Redraw', (d) => { n = C.redrawHandSlides(d, [after.id]) })
    expect(n).toBe(1)
    expect(doc().slides[3]!.manual).toBeFalsy()
    expect(textsOf(doc().slides[3]!).join(' ')).toContain((hand.content as { title: string }).title)
  })

  it('words typed on a designed slide stay designed and come along to the new template', () => {
    const s = doc().slides.find((x) => x.layoutId === 'timeline')!
    const title = s.elements.find((e): e is TextElement => e.type === 'text' && e.paragraphs.map((p) => p.runs.map((r) => r.text).join('')).join('') === (s.content as { title: string }).title)!
    apply('Edit text', (d) => C.setText(d, s.id, title.id, [{ runs: [{ text: 'Our plan to go live' }] }]))
    const edited = doc().slides.find((x) => x.id === s.id)!
    expect(edited.manual, 'typing words is not arranging').toBeFalsy()
    expect((edited.content as { title: string }).title).toBe('Our plan to go live')
    apply('Change template', (d) => C.applyDesign(d, B))
    expect(textsOf(doc().slides.find((x) => x.id === s.id)!)).toContain('Our plan to go live')
  })

  it('words typed where they cannot be put back exactly make the slide hand-edited, and it is never redrawn with older words', () => {
    const s = doc().slides.find((x) => x.layoutId === 'timeline')!
    const title = (s.content as { title: string }).title
    const box = s.elements.find((e): e is TextElement => e.type === 'text' && textsOf({ elements: [e] }).join(' ') === title)!
    // two lines typed into the one-line title: the layout cannot show that, so it stays only in the box
    apply('Edit text', (d) => C.setText(d, s.id, box.id, [{ runs: [{ text: 'Words of my own' }] }, { runs: [{ text: 'on a second line' }] }]))
    expect(doc().slides.find((x) => x.id === s.id)!.manual).toBe(true)
    apply('Change template', (d) => C.applyDesign(d, B))
    expect(textsOf(doc().slides.find((x) => x.id === s.id)!)).toContain('Words of my own')
    let n = -1
    apply('Redraw', (d) => { n = C.redrawHandSlides(d, [s.id]) })
    expect(n, 'redrawing would lose the typed words').toBe(0)
    apply('relayout', (d) => C.relayout(d, s.id, 'process'))
    expect(textsOf(doc().slides.find((x) => x.id === s.id)!)).toContain('Words of my own')
  })

  it('one undo puts the whole deck back exactly', () => {
    apply('move', (d) => C.moveElements(d, 's2', [doc().slides[2]!.elements[0]!.id], 10, 0))
    const before = JSON.stringify(doc())
    apply('Change template', (d) => C.applyDesign(d, B))
    expect(JSON.stringify(doc())).not.toBe(before)
    useDoc.getState().undo()
    expect(JSON.stringify(doc())).toBe(before)
  })
})

describe('the Layouts list follows the template', () => {
  beforeEach(() => load())

  it('lists the deck template\'s own layouts, and a slide\'s choices are drawn in them', () => {
    const own = templateLayouts(doc().theme)
    expect(own).toEqual(expect.arrayContaining(['title', 'split-image-text', 'big-number', 'comparison', 'pillars', 'chart', 'table', 'pricing', 'timeline']))
    apply('Change template', (d) => C.applyDesign(d, B))
    const ownB = templateLayouts(doc().theme)
    expect(ownB).toEqual(expect.arrayContaining(['title', 'metrics', 'pillars', 'split-image-text', 'table', 'comparison', 'chart', 'timeline']))
    // every template draws every content slide type its own way (round 8: its own compositions, the rest from the shared pool), so a switch changes them all
    expect(ownB).toEqual(expect.arrayContaining(['pricing', 'quote', 'team', 'funnel', 'swot', 'quiz', 'data', 'case-study', 'architecture', 'title-body']))
    const timeline = doc().slides.find((s) => s.layoutId === 'timeline')!
    const choices = layoutChoices(timeline.content, doc().theme)
    expect(choices[0]).toMatchObject({ layout: 'timeline', current: true, own: true })
    expect(choices.map((c) => c.layout)).toContain('process')
    apply('Change layout', (d) => C.relayout(d, timeline.id, 'process'))
    const after = doc().slides.find((s) => s.id === timeline.id)!
    expect(after.layoutId).toBe('process')
    expect(textsOf(after).join(' ')).toContain((timeline.content as { steps: { detail: string }[] }).steps[0]!.detail)
  })
})

describe('the other Style controls', () => {
  beforeEach(() => load())

  it('fonts: the designed slides are fitted again in the new letters; a heading weight the font lacks is brought down', () => {
    const before = JSON.stringify(doc().slides.map((s) => s.elements))
    apply('Change font', (d) => C.setFonts(d, { heading: 'Oswald', body: 'Inter' }))
    expect(doc().theme.fonts).toEqual({ heading: 'Oswald', body: 'Inter' })
    expect(doc().theme.style!.headingWeight).toBeLessThanOrEqual(MAX_WEIGHT['Oswald'] ?? 900)
    expect(JSON.stringify(doc().slides.map((s) => s.elements))).not.toBe(before)
    useDoc.getState().undo()
    expect(JSON.stringify(doc().slides.map((s) => s.elements))).toBe(before)
  })

  it('light and dark: back in the template\'s own mode, the deck gets the template\'s own ground again', () => {
    const t = designById(A)!
    const ground = doc().theme.colors.background
    apply('Deck mode', (d) => C.setThemeMode(d, t.look.mode === 'light' ? 'dark' : 'light'))
    expect(doc().theme.colors.background).not.toBe(ground)
    apply('Deck mode', (d) => C.setThemeMode(d, t.look.mode))
    expect(doc().theme.colors.background).toBe(makeColors({ primary: doc().theme.colors.primary, accent: doc().theme.colors.accent, ...t.look }).background)
    expect(doc().theme.colors.background).toBe(ground)
  })
})
