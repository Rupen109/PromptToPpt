import { describe, expect, it } from 'vitest'
import type { SlideContent } from '@prompttoppt/validation'
import { cardValue, figuresCheckPrompt, missingFiguresNote, numberOf, placeFigures, recheckFigures, verifyFigures, type FiguresCheck } from './figures.ts'

/** Figures for the charts a request asks for (owner bug report 2026-12-19): a figure counts only when the source really says it. */
const wiki = { id: 'w1', text: 'Key facts (Wikipedia infobox):\nRevenue: ₹20,243 crore (US$2.2 billion) (2025)\nNet income: ₹527 crore (US$56 million) (2025)\n\nEternal Limited is an Indian company…' }
const blinkit = { id: 'w2', text: 'Key facts (Wikipedia infobox):\nRevenue: ₹5,206 crore (US$560 million) (FY25)\n\nBlinkit is a quick-commerce company.' }
const wanted = ['latest year revenue', 'profit and loss breakdown', 'Blinkit growth']

describe('verifyFigures: only figures the sources really say', () => {
  it('keeps a figure whose quote is in its source and whose number is in the quote; a wanted set with none is missing', () => {
    const answer: FiguresCheck = { wanted: [
      { about: 'latest year revenue', figures: [{ label: 'Revenue', value: '₹20,243 crore', period: '2025', source: 'w1', quote: 'Revenue: ₹20,243 crore (US$2.2 billion) (2025)' }] },
      { about: 'profit and loss breakdown', figures: [{ label: 'Net income', value: '₹527 crore', period: '2025', source: 'w1', quote: 'Net income: ₹527 crore' }] },
      { about: 'Blinkit growth', figures: [] },
    ] }
    const r = verifyFigures(answer, wanted, [wiki, blinkit])
    expect(r.found.map((f) => f.about)).toEqual(['latest year revenue', 'profit and loss breakdown'])
    expect(r.missing).toEqual(['Blinkit growth'])
  })
  it('drops an invented figure: a quote the source does not contain, a number not in the quote, an unknown source, a value with no number', () => {
    const answer: FiguresCheck = { wanted: [
      { about: 'latest year revenue', figures: [
        { label: 'Revenue', value: '₹22,000 crore', source: 'w1', quote: 'Revenue: ₹22,000 crore (2025)' }, // not in the text
        { label: 'Revenue', value: '₹21,000 crore', source: 'w1', quote: 'Revenue: ₹20,243 crore (US$2.2 billion) (2025)' }, // number not in the quote
        { label: 'Revenue', value: '₹20,243 crore', source: 'nope', quote: 'Revenue: ₹20,243 crore' }, // no such source
        { label: 'Revenue', value: 'large', source: 'w1', quote: 'Revenue: ₹20,243 crore' }, // no number
      ] },
      { about: 'profit and loss breakdown', figures: [] },
      { about: 'Blinkit growth', figures: [] },
    ] }
    const r = verifyFigures(answer, wanted, [wiki, blinkit])
    expect(r.found).toEqual([])
    expect(r.missing).toEqual(wanted)
  })
  it('matches quotes whatever the spacing and quote marks, and the wanted set by order when the model reworded it', () => {
    const answer: FiguresCheck = { wanted: [{ about: 'Revenue (latest year)', figures: [{ label: 'Revenue', value: '20,243', source: 'w1', quote: 'revenue:  ₹20,243   crore' }] }] }
    const r = verifyFigures(answer, ['latest year revenue'], [wiki])
    expect(r.found).toHaveLength(1)
  })
  it('a web search brief written in markdown: the quote without the bold marks still matches; changed words or numbers still do not (live check 2026-12-20)', () => {
    const brief = { id: 'web1', text: '### Revenue Growth (FY2022–FY2026)\n\n*   **FY2022:** The company reported revenue of **₹75 crore**.\n*   **FY2024:** Revenue grew to **₹216 crore** (a 70% year-on-year increase).[1]' }
    const fig = (value: string, quote: string) => ({ label: 'Revenue', value, source: 'web1', quote })
    const answer: FiguresCheck = { wanted: [{ about: 'revenue growth from FY2022 to FY2025', figures: [fig('₹75 crore', 'FY2022: The company reported revenue of ₹75 crore'), fig('₹216 crore', 'Revenue grew to ₹216 crore (a 70% year-on-year increase).'), fig('₹127 crore', 'Revenue grew to ₹127 crore'), fig('₹75 crore', 'The company reported sales of ₹75 crore')] }] }
    const r = verifyFigures(answer, ['revenue growth from FY2022 to FY2025'], [brief])
    expect(r.found[0]!.figures.map((f) => f.value)).toEqual(['₹75 crore', '₹216 crore'])
    // the server's own re-check of what the browser sends agrees
    expect(recheckFigures(r.found, [brief])[0]!.figures).toHaveLength(2)
  })
})

describe('what the person is told', () => {
  it('names the charts left out and how to add them; nothing missing = no note', () => {
    expect(missingFiguresNote(['Blinkit growth'])).toMatch(/^No chart for Blinkit growth: no published figures were found .*Attach a file or paste the figures to add it\.$/)
    expect(missingFiguresNote(['revenue', 'profit', 'growth'])).toMatch(/No chart for revenue, profit and growth: .* add them\.$/)
    expect(missingFiguresNote([])).toBeNull()
  })
  it('the check prompt keeps the texts as data and asks for exact quotes only', () => {
    const p = figuresCheckPrompt(['latest year revenue'], [{ id: 'w1', title: 'Eternal Limited', text: wiki.text }])
    expect(p.system).toMatch(/never estimate, never compute, never use what you know/)
    expect(p.prompt).toContain('<text id="w1" title="Eternal Limited">')
  })
})

describe('recheckFigures: the server never trusts figures sent by the browser', () => {
  it('keeps a figure whose quote is in its source; drops a changed number, an unknown source, a quote not in the text', () => {
    const found = [{ about: 'revenue', figures: [
      { label: 'Revenue', value: '₹20,243 crore', sourceId: 'w1', quote: 'Revenue: ₹20,243 crore (US$2.2 billion) (2025)' },
      { label: 'Revenue', value: '₹99,999 crore', sourceId: 'w1', quote: 'Revenue: ₹20,243 crore (US$2.2 billion) (2025)' },
      { label: 'Revenue', value: '₹20,243 crore', sourceId: 'w9', quote: 'Revenue: ₹20,243 crore' },
      { label: 'Profit', value: '₹1,000 crore', sourceId: 'w1', quote: 'Profit: ₹1,000 crore' },
    ] }, { about: 'growth', figures: [{ label: 'Growth', value: '50%', sourceId: 'w1', quote: 'Growth: 50%' }] }]
    const r = recheckFigures(found, [wiki])
    expect(r).toHaveLength(1)
    expect(r[0]!.figures.map((f) => f.value)).toEqual(['₹20,243 crore'])
  })
})

describe('numberOf and cardValue: a figure is never cut short', () => {
  it('reads the number and its unit', () => {
    expect(numberOf('₹20,243 crore')).toEqual({ n: 20243, unit: '₹ crore' })
    expect(numberOf('14%')).toEqual({ n: 14, unit: '%' })
    expect(numberOf('US$2.2 billion')).toEqual({ n: 2.2, unit: 'US$ billion' })
    expect(numberOf('large')).toBeNull()
  })
  it('keeps a short figure as written; a long one moves its unit to the label', () => {
    expect(cardValue('₹527 crore', 'Net income')).toEqual({ value: '₹527 crore', label: 'Net income' })
    expect(cardValue('₹20,243 crore (US$2.2 billion)', 'Revenue')).toEqual({ value: '20243', label: 'Revenue, ₹ crore US$2.2 billion' })
  })
})

const deck = (): SlideContent[] => [
  { layout: 'title', title: 'Zomato (Eternal Ltd.) FY25', subtitle: 'Results' },
  { layout: 'title-body', title: 'Revenue in the latest year', bullets: ['Revenue grew'] },
  { layout: 'title-body', title: 'Profit and loss breakdown', bullets: ['Costs'] },
  { layout: 'title-body', title: 'Hiring and culture', bullets: ['People first'] },
  { layout: 'thank-you', title: 'Thank you' },
] as unknown as SlideContent[]
const q = 'Key facts (Wikipedia infobox):\nRevenue: ₹20,243 crore (2025)\nOperating income: ₹697 crore (2025)\nNet income: ₹527 crore (2025)\nEmployees: 6,000 (2025)'
const pl = (about: string, figs: [string, string][]) => ({ about, figures: figs.map(([label, value]) => ({ label, value, period: '2025', sourceId: 'w1', quote: `${label}: ${value}` })) })
const src = () => 'Eternal Limited (Wikipedia)'

describe('placeFigures: the asked-for charts end up on the slides', () => {
  it('two figures in one unit → a bar chart on the slide about them, title kept, source on the slide and in the notes', () => {
    const r = placeFigures(deck(), [pl('profit and loss breakdown', [['Operating income', '₹697 crore'], ['Net income', '₹527 crore']])], src)
    expect(r.placed).toEqual([{ about: 'profit and loss breakdown', slide: 3 }])
    const c = r.contents[2] as Extract<SlideContent, { layout: 'chart' }>
    expect(c.layout).toBe('chart')
    expect(c.title).toBe('Profit and loss breakdown')
    expect(c.series[0]!.values).toEqual([697, 527])
    expect(c.labels).toEqual(['Operating income 2025', 'Net income 2025'])
    expect(c.unit).toBe('₹ crore')
    expect(c.takeaway).toBe('Source: Eternal Limited (Wikipedia)')
    expect(c.speakerNotes).toMatch(/Figures \(Eternal Limited \(Wikipedia\)\): Operating income ₹697 crore \(2025\)/)
    expect(r.contents).toHaveLength(5)
    expect(q).toContain('₹697 crore')
  })
  it('one figure → a big number; different units → figure cards with their source', () => {
    const r = placeFigures(deck(), [pl('latest year revenue', [['Revenue', '₹20,243 crore']]), pl('profit and loss breakdown', [['Net income', '₹527 crore'], ['Employees', '6,000']])], src)
    expect(r.contents[1]!.layout).toBe('big-number')
    const m = r.contents[2] as Extract<SlideContent, { layout: 'metrics' }>
    expect(m.layout).toBe('metrics')
    expect(m.metrics.map((x) => x.value)).toEqual(['₹527 crore', '6,000'])
    expect(m.metrics[0]!.detail).toBe('Source: Eternal Limited (Wikipedia)')
  })
  it('never the cover or the closing slide; no slide about it → a NEW slide before the closing one (no other slide lost)', () => {
    const r = placeFigures(deck(), [pl('Blinkit growth', [['Blinkit revenue', '₹5,206 crore']])], src)
    expect(r.contents).toHaveLength(6)
    expect(r.contents.slice(0, 4).map((c) => c.layout)).toEqual(['title', 'title-body', 'title-body', 'title-body'])
    expect(r.contents[4]!.layout).toBe('big-number')
    expect(r.contents[5]!.layout).toBe('thank-you')
    expect(r.placed).toEqual([{ about: 'Blinkit growth', slide: 5 }])
    expect((r.contents[4] as { title?: string }).title).toBe('Blinkit growth')
  })
  it('a slide that already shows the figures is left as it is', () => {
    const d = deck()
    d[2] = { layout: 'metrics', title: 'P&L', metrics: [{ value: '₹697 crore', label: 'Operating income' }, { value: '₹527 crore', label: 'Net income' }] } as unknown as SlideContent
    const r = placeFigures(d, [pl('profit and loss breakdown', [['Operating income', '₹697 crore'], ['Net income', '₹527 crore']])], src)
    expect(r.contents).toEqual(d)
    expect(r.placed).toEqual([{ about: 'profit and loss breakdown', slide: 3 }])
  })
  it('two sets never land on the same slide', () => {
    const r = placeFigures(deck(), [pl('revenue', [['Revenue', '₹20,243 crore']]), pl('revenue again', [['Revenue', '₹697 crore'], ['Net', '₹527 crore']])], src)
    expect(new Set(r.placed.map((p) => p.slide)).size).toBe(2)
  })
})
