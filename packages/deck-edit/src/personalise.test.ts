import { describe, expect, it } from 'vitest'
import { templateSlides } from '@prompttoppt/theme'
import { SCHEMA_VERSION, presentationSchema, type Presentation, type SlideElement, type TextElement } from '@prompttoppt/validation'
import { columnFor, gapKey, gapsIn, personalise, wordsToGap } from './index'

const theme = templateSlides('pitch-bento-pitch', '16:9', () => 'x', 'https://x.example')!.theme
type Run = TextElement['paragraphs'][number]['runs'][number]
const box = (id: string, x: { width?: number; height?: number } = {}) => ({ id, x: 100, y: 100, width: 900, height: 200, rotation: 0, opacity: 1, locked: false, ...x })
const text = (runs: (string | Run)[], x: { width?: number; height?: number; fontSize?: number; role?: TextElement['role'] } = {}): unknown =>
  ({ type: 'text', ...box('t', x), role: x.role ?? 'body', fontSize: x.fontSize ?? 40, paragraphs: [{ runs: runs.map((r) => (typeof r === 'string' ? { text: r } : r)) }] })
const deck = (elements: unknown[], more: { title?: string; notes?: string } = {}): Presentation => presentationSchema.parse({
  schemaVersion: SCHEMA_VERSION, id: 'd', title: more.title ?? 'Offer', aspectRatio: '16:9', language: 'en', theme, sources: [],
  slides: [{ id: 's0', layoutId: 'blank', elements: [text(['Nothing to fill'])] }, { id: 's1', layoutId: 'blank', elements, speakerNotes: more.notes ?? '' }],
})
const el = <T extends SlideElement['type']>(d: Presentation, type: T, i = 0) => d.slides[1]!.elements.filter((e) => e.type === type)[i] as Extract<SlideElement, { type: T }>
const said = (d: Presentation) => el(d, 'text').paragraphs.map((p) => p.runs.map((r) => r.text).join('')).join('\n')
const COLS = ['Company', 'First name', 'Price']

describe('gaps', () => {
  it('finds each gap once, with its slides, however it is typed', () => {
    const d = deck([text(['For {Company}, {{ first name }}: {company}'])], { title: 'Offer for {COMPANY}', notes: 'Ask {First_Name} about {Budget}' })
    expect(gapsIn(d)).toEqual([{ key: 'company', name: 'COMPANY', slides: [2] }, { key: 'firstname', name: 'First_Name', slides: [2] }, { key: 'budget', name: 'Budget', slides: [2] }])
  })
  it('code, numbers and stray braces are not gaps', () => {
    expect(gapsIn(deck([text(['{ "a": 1 } {} {1} {x: 2} } { {' + 'a'.repeat(60) + '}'])]))).toEqual([])
  })
  it('works in any script', () => {
    const d = deck([text(['{कंपनी} के लिए'])])
    expect(said(personalise(d, ['कंपनी'], ['टाटा']).doc)).toBe('टाटा के लिए')
  })
  it('a chosen column wins, null leaves the text, a column that is gone falls back to the same name', () => {
    expect(columnFor('company', COLS, {})).toBe(0)
    expect(columnFor('client', COLS, { client: 'Company' })).toBe(0)
    expect(columnFor('company', COLS, { company: null })).toBeNull()
    expect(columnFor('company', COLS, { company: 'Old column' })).toBe(0)
    expect(columnFor('city', COLS, {})).toBeUndefined()
    expect(columnFor(gapKey('constructor'), COLS, {})).toBeUndefined()
  })
})

describe('one customer', () => {
  it('fills every kind of text, and changes nothing else', () => {
    const d = deck([
      text(['Hello {First name}']),
      { type: 'table', ...box('tb'), header: ['Item', '{Company}'], rows: [['Price', '{Price}']] },
      { type: 'chart', ...box('ch'), chartType: 'bar', labels: ['{Company}', 'Others'], series: [{ name: '{Company} sales', values: [1, 2] }], axisTitles: { category: '{Company}' } },
      { type: 'diagram', ...box('dg'), kind: 'flow', nodes: [{ id: 'n', label: '{Company}', detail: 'for {First name}' }] },
      { type: 'image', ...box('im'), alt: 'Office of {Company}' },
    ], { title: 'Offer for {Company}', notes: 'Call {First name}' })
    const before = structuredClone(d)
    const { doc, problems } = personalise(d, COLS, ['Acme', 'Priya', '₹1,200'])
    expect(problems).toEqual([])
    expect(doc.title).toBe('Offer for Acme')
    expect(said(doc)).toBe('Hello Priya')
    expect(el(doc, 'table')).toMatchObject({ header: ['Item', 'Acme'], rows: [['Price', '₹1,200']] })
    expect(el(doc, 'chart')).toMatchObject({ labels: ['Acme', 'Others'], series: [{ name: 'Acme sales', values: [1, 2] }], axisTitles: { category: 'Acme' } })
    expect(el(doc, 'diagram').nodes[0]).toMatchObject({ label: 'Acme', detail: 'for Priya' })
    expect(el(doc, 'image').alt).toBe('Office of Acme')
    expect(doc.slides[1]!.speakerNotes).toBe('Call Priya')
    expect(d).toEqual(before)
    expect(doc.slides[0]).toBe(d.slides[0])
    expect(gapsIn(doc)).toEqual([])
    expect(presentationSchema.safeParse(doc).success).toBe(true)
  })
  it('a gap split over runs takes the look of the run it starts in', () => {
    const d = deck([text(['Hi ', { text: '{Com', bold: true }, 'pan', { text: 'y}!', italic: true }])])
    expect(el(personalise(d, COLS, ['Acme', '', '']).doc, 'text').paragraphs[0]!.runs).toEqual([{ text: 'Hi ' }, { text: 'Acme', bold: true }, { text: '!', italic: true }])
  })
  it('a value that itself looks like a gap is not filled again', () => {
    expect(said(personalise(deck([text(['{Company}'])]), COLS, ['{Price}', '', '9']).doc)).toBe('{Price}')
  })
  it('an empty cell leaves clean words, and is reported', () => {
    const r = personalise(deck([text(['Dear {First name}, welcome {First name} to it. {First name}'])]), COLS, ['Acme', '  ', '9'])
    expect(said(r.doc)).toBe('Dear, welcome to it.')
    expect(r.problems).toEqual([{ kind: 'empty', gap: 'First name', slide: 2 }])
  })
  it('a bullet that held only an empty gap goes away; a box keeps its one line', () => {
    const three = text(['a']) as { paragraphs: unknown }
    three.paragraphs = [{ runs: [{ text: 'One' }], list: 'bullet' }, { runs: [{ text: '{Price}' }], list: 'bullet' }]
    expect(said(personalise(deck([three]), COLS, ['A', 'B', '']).doc)).toBe('One')
    expect(el(personalise(deck([text(['{Price}'])]), COLS, ['A', 'B', '']).doc, 'text').paragraphs).toHaveLength(1)
  })
  it('a gap nobody matched is blank and reported; one left alone stays as written', () => {
    const d = deck([text(['In {City} now'])])
    expect(personalise(d, COLS, ['A', 'B', 'C'])).toMatchObject({ problems: [{ kind: 'unmatched', gap: 'City', slide: 2 }] })
    expect(said(personalise(d, COLS, ['A', 'B', 'C']).doc)).toBe('In now')
    const alone = personalise(d, COLS, ['A', 'B', 'C'], { city: null })
    expect(said(alone.doc)).toBe('In {City} now')
    expect(alone.problems).toEqual([])
  })
})

describe('long values', () => {
  const headline = () => deck([text(['{Company}'], { width: 500, height: 80, fontSize: 60, role: 'title' })])
  it('letters get smaller to fit, down to a readable size', () => {
    const r = personalise(headline(), COLS, ['Northwind Trading', '', ''])
    expect(el(r.doc, 'text').fontSize).toBeLessThan(60)
    expect(el(r.doc, 'text').fontSize).toBeGreaterThanOrEqual(36)
    expect(r.problems).toEqual([])
    expect(el(personalise(headline(), COLS, ['Acme', '', '']).doc, 'text').fontSize).toBe(60)
  })
  it('one long word is made smaller, not broken in the middle', () => {
    const d = deck([text(['{Company}'], { width: 420, height: 400, fontSize: 60, role: 'title' })])
    expect(el(personalise(d, COLS, ['Telecommunications', '', '']).doc, 'text').fontSize).toBeLessThan(60)
  })
  it('what cannot fit is reported with the cell to shorten', () => {
    const d = deck([text(['{First name} {Company}'], { width: 500, height: 80, fontSize: 60, role: 'title' })])
    expect(personalise(d, COLS, ['A very long company name '.repeat(8), 'Al', '']).problems).toEqual([{ kind: 'too_long', gap: 'Company', slide: 2 }])
  })
  it('a box that was already too full is not blamed on the value', () => {
    const d = deck([text(['Long words '.repeat(40) + '{Price}'], { width: 300, height: 60 })])
    expect(personalise(d, COLS, ['', '', '9']).problems).toEqual([])
  })
})

describe('words into a gap', () => {
  it('whole words become the gap everywhere, also over runs; the slides without them are left out', () => {
    const d = deck([text(['Offer for ', { text: 'Ac', bold: true }, 'me. Acmetron, Acme\'s {Acme}']), { type: 'table', ...box('tb'), header: ['Acme'], rows: [] }], { title: 'Acme offer', notes: 'acme' })
    const r = wordsToGap(d, ' Acme ', 'Company')
    expect(r).toMatchObject({ title: '{Company} offer', found: 4 })
    expect(r.slides.map((x) => x.index)).toEqual([1])
    const now = { ...d, slides: d.slides.map((s, i) => r.slides.find((x) => x.index === i)?.slide ?? s) }
    expect(said(now)).toBe("Offer for {Company}. Acmetron, {Company}'s {Acme}")
    expect(el(now, 'text').paragraphs[0]!.runs[1]).toEqual({ text: '{Company}', bold: true })
    expect(now.slides[1]!.speakerNotes).toBe('acme')
  })
  it('nothing typed, or not found, changes nothing', () => {
    expect(wordsToGap(deck([text(['a b'])]), '  ', 'X')).toMatchObject({ found: 0, slides: [] })
    expect(wordsToGap(deck([text(['a b'])]), 'zz', 'X')).toMatchObject({ found: 0, slides: [] })
  })
})
