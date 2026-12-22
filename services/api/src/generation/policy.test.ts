import { describe, expect, it } from 'vitest'
import { directionSchema, MAX_DECK_SLIDES, morphPlanSchema, MORPH_MAX_SLIDES, outlineSchema, presentationSchema, promptAnalysisSchema, SUGGESTED_SLIDES_MAX, type Outline, type PromptAnalysis } from '@prompttoppt/validation'
import { getTheme } from '@prompttoppt/theme'
import { condense, decideMode, figuresInTextNotIn, figuresNotInSources, hasNumbers, joinOutlineParts, PART_SLIDES, partSizes, resolveSlideCount, sanitizeContent, sanitizeOutline, sanitizeParts } from './policy.ts'

const analysis = (o: Partial<PromptAnalysis> = {}): PromptAnalysis => ({ topic: 't', language: 'en', requiredSections: [], facts: [], specificity: 'broad_topic', missing: [], ...o })

describe('decideMode', () => {
  it('short topic is broad even if the model claims detailed', () => expect(decideMode('Salesforce Agentforce', analysis({ specificity: 'detailed' }), false)).toBe('broad'))
  it('long brief is detailed even if the model claims broad', () => expect(decideMode('word '.repeat(45), analysis(), false)).toBe('detailed'))
  it('stated constraints make a mid-length prompt detailed', () => expect(decideMode('Quarterly review for the sales team with revenue', analysis({ audience: 'sales team' }), false)).toBe('detailed'))
  it('supplied sources always go straight through', () => expect(decideMode('Q3', analysis(), true)).toBe('detailed'))
})

describe('slide count', () => {
  it('user number beats direction beats default, and is clamped', () => {
    expect(resolveSlideCount(analysis({ slideCount: 12 }))).toBe(12)
    expect(resolveSlideCount(analysis(), { id: 'x', title: 'x', description: 'x', suggestedSlideCount: 7 })).toBe(7)
    expect(resolveSlideCount(analysis())).toBe(10)
    expect(resolveSlideCount(analysis({ slideCount: 500 }))).toBe(100) // the system ceiling (Premium's 100 slides per deck)
    expect(resolveSlideCount(analysis({ slideCount: 100 }), undefined, undefined, 100)).toBe(100)
    expect(resolveSlideCount(analysis(), undefined, 80, 100)).toBe(80)
    expect(resolveSlideCount(analysis({ slideCount: 500 }), undefined, undefined, 20)).toBe(20)
    expect(resolveSlideCount(analysis({ slideCount: 1 }))).toBe(3)
  })
})

describe('anti-fabrication guards', () => {
  it('numbers allowed only when present in prompt or sources', () => {
    expect(hasNumbers('market overview', [])).toBe(false)
    // a year or a period says WHEN, it is no figure to chart (suite 164 F3, 2026-12-19: "monthly sales in 2025" unlocked a chart of made-up sales)
    expect(hasNumbers('market overview 2025', [])).toBe(false)
    expect(hasNumbers('sales in FY25 and Q3 of 2024-25', [])).toBe(false)
    expect(hasNumbers('sales grew to 1,200 units in 2025', [])).toBe(true)
    expect(hasNumbers('overview', ['revenue grew 12%'])).toBe(true)
  })
  const outline = (layouts: string[]): Outline => ({ title: 'T', slides: layouts.map((layout, i) => ({ title: `s${i}`, purpose: 'p', layout, keyPoints: [], needsVisual: false })) })
  it('replaces chart/metrics when no numbers exist, forces title first and a proper close', () => {
    const o = sanitizeOutline(outline(['title-body', 'chart', 'metrics', 'process', 'quote']), 5, false)
    // 5 slides: one content slide becomes picture + text (decks are photo-led)
    expect(o.slides.map((s) => s.layout)).toEqual(['title', 'title-body', 'split-image-text', 'process', 'thank-you'])
  })
  it('photo-led: a long deck gets two picture slides, a tiny one none, and existing picture slides are kept', () => {
    const long = sanitizeOutline(outline(['title', 'title-body', 'title-body', 'title-body', 'title-body', 'title-body', 'process', 'thank-you']), 8, true)
    expect(long.slides.filter((s) => s.layout === 'split-image-text').length).toBeGreaterThanOrEqual(2)
    expect(sanitizeOutline(outline(['title', 'title-body', 'thank-you']), 3, true).slides.some((s) => s.layout === 'split-image-text')).toBe(false)
    expect(sanitizeOutline(outline(['title', 'split-image-text', 'split-image-text', 'title-body', 'title-body', 'thank-you']), 6, true).slides.filter((s) => s.layout === 'split-image-text')).toHaveLength(2)
  })
  it('pads short outlines and trims long ones to the requested count', () => {
    expect(sanitizeOutline(outline(['title', 'process', 'thank-you']), 6, true).slides).toHaveLength(6)
    expect(sanitizeOutline(outline(Array(9).fill('title-body')), 5, true).slides).toHaveLength(5)
  })
  it('drops citations to unknown sources and rewrites numeric slides', () => {
    const c = sanitizeContent({ layout: 'title-body', title: 't', bullets: ['a'], speakerNotes: '', sources: [{ sourceId: 'real' }, { sourceId: 'invented' }] }, new Set(['real']), true)
    expect(c.sources).toEqual([{ sourceId: 'real' }])
    const m = sanitizeContent({ layout: 'metrics', title: 't', metrics: [{ value: '9', label: 'x' }, { value: '8', label: 'y' }], speakerNotes: '', sources: [] }, new Set(), false)
    expect(m.layout).toBe('title-body')
  })
  it('condense shortens without changing layout', () => {
    const c = condense({ layout: 'title-body', title: 't', bullets: Array(6).fill('x'.repeat(200)), speakerNotes: '', sources: [] })
    expect(c.layout === 'title-body' && c.bullets.length).toBe(4)
  })
})

describe('hasNumbers', () => {
  it('ignores deck-size instructions but keeps real figures', async () => {
    const { hasNumbers } = await import('./policy.ts')
    expect(hasNumbers('Make an 8 slide deck about my QA internship, 10 minutes', [])).toBe(false)
    expect(hasNumbers('Revenue grew 40% last year', [])).toBe(true)
    expect(hasNumbers('about my internship', ['we shipped 12 releases'])).toBe(true)
  })
})

describe('long decks (Premium: 100 slides)', () => {
  it('decks up to 30 slides keep their single outline call; longer ones are split evenly into parts of at most 25', () => {
    for (const n of [3, 10, 15, 25, 30]) expect(partSizes(n)).toEqual([n])
    expect(partSizes(31)).toEqual([16, 15])
    expect(partSizes(60)).toEqual([20, 20, 20])
    expect(partSizes(100)).toEqual([25, 25, 25, 25])
    expect(partSizes(99)).toEqual([25, 25, 25, 24])
    for (let n = 31; n <= MAX_DECK_SLIDES; n++) { const s = partSizes(n); expect(s.reduce((a, b) => a + b, 0)).toBe(n); expect(Math.max(...s)).toBeLessThanOrEqual(PART_SLIDES) }
  })
  it('the parts plan always has the parts the code fixed, each owning its slides in order', () => {
    const sizes = [25, 25, 25, 25]
    const short = sanitizeParts({ title: 'T', parts: [{ heading: 'A', covers: ['a'] }, { heading: 'B', covers: ['b'] }] }, sizes, 'Topic')
    expect(short.parts.map((p) => [p.from, p.size])).toEqual([[0, 25], [25, 25], [50, 25], [75, 25]])
    expect(short.parts[3]!.heading).toContain('Topic')
    const long = sanitizeParts({ title: 'T', parts: [1, 2, 3, 4, 5].map((k) => ({ heading: `H${k}`, covers: [`c${k}`] })) }, sizes, 'Topic')
    expect(long.parts).toHaveLength(4)
    expect(long.parts[3]!.covers).toEqual(['c4', 'c5']) // what the extra part covered is not lost
  })
  it('joins the parts: each cut or padded to its size, no title or thank-you slide in the middle of the deck', () => {
    const part = (layouts: string[]) => ({ slides: layouts.map((layout, i) => ({ title: `${layout} ${i}`, purpose: 'p', layout, keyPoints: [], needsVisual: false })) })
    const joined = joinOutlineParts('Deck', [part(['title', 'title-body', 'thank-you']), part(['title', 'process']), part(['title-body', 'title-body', 'title-body', 'thank-you'])], [3, 3, 3], ['A', 'B', 'C'])
    expect(joined.slides.map((s) => s.layout)).toEqual(['title', 'title-body', 'title-body', 'section-divider', 'process', 'title-body', 'title-body', 'title-body', 'title-body'])
    const deck = sanitizeOutline(joined, 9, true)
    expect(deck.slides[0]!.layout).toBe('title')
    expect(deck.slides.at(-1)!.layout).toMatch(/thank-you|title-body/)
    expect(deck.slides.slice(1).some((s) => s.layout === 'title')).toBe(false)
  })
})

describe('the 100-slide ceiling in the shared schemas', () => {
  const slide = (i: number) => ({ id: `s${i}`, layoutId: 'blank', locked: false, elements: [] })
  const doc = (n: number) => ({ schemaVersion: 1, id: 'd', title: 'T', aspectRatio: '16:9', language: 'en', theme: getTheme('cobalt'), sources: [], slides: Array.from({ length: n }, (_, i) => slide(i)) })
  it('a deck may have 100 slides, not 101', () => {
    expect(MAX_DECK_SLIDES).toBe(100)
    expect(presentationSchema.safeParse(doc(100)).success).toBe(true)
    expect(presentationSchema.safeParse(doc(101)).success).toBe(false)
  })
  it('the analysis may carry a stated count above 30 (up to 100); suggested directions stay short', () => {
    const a = { topic: 't', specificity: 'detailed' }
    expect(promptAnalysisSchema.safeParse({ ...a, slideCount: 80 }).success).toBe(true)
    expect(promptAnalysisSchema.safeParse({ ...a, slideCount: 100 }).success).toBe(true)
    expect(promptAnalysisSchema.safeParse({ ...a, slideCount: 101 }).success).toBe(false)
    expect(promptAnalysisSchema.safeParse(a).data?.slideCount).toBeUndefined() // an ordinary request states no count: the default length stays
    expect(directionSchema.safeParse({ id: 'x', title: 'x', description: 'x', suggestedSlideCount: SUGGESTED_SLIDES_MAX + 1 }).success).toBe(false)
  })
  it('an outline takes up to 100 slides; a Morph plan stays at 60 scenes', () => {
    const entry = { title: 't', purpose: 'p', layout: 'title-body' }
    expect(outlineSchema.safeParse({ title: 'T', slides: Array(100).fill(entry) }).success).toBe(true)
    expect(outlineSchema.safeParse({ title: 'T', slides: Array(101).fill(entry) }).success).toBe(false)
    const scene = { scene: 'cards-row', title: 't' }
    const plan = (n: number) => ({ title: 'T', concepts: [{ heading: 'a', text: 'a' }, { heading: 'b', text: 'b' }], scenes: Array(n).fill(scene) })
    expect(morphPlanSchema.safeParse(plan(MORPH_MAX_SLIDES)).success).toBe(true)
    expect(morphPlanSchema.safeParse(plan(MORPH_MAX_SLIDES + 1)).success).toBe(false)
  })
})

describe('"Free" says its price (suite 176 E5)', () => {
  const big = (value: string) => ({ layout: 'big-number', title: 'T', value, label: 'x', speakerNotes: '', sources: [] }) as never
  it('a free plan shown as $0 is not an invented figure, but only when the words say free', () => {
    expect(figuresNotInSources(big('$0'), 'a pricing slide with two plans: Free and Pro $12 $12')).toEqual([])
    expect(figuresNotInSources(big('$0'), 'a pricing slide with Pro $12')).toEqual(['0'])
  })
})

describe('figures written the way another language writes them are the same figures (2026-12-21: "translate to German" refused "5.000 traders")', () => {
  const corpus = 'reach 5,000 traders and earn $500K; revenue grew 1,250,000 in 2025; 120 150 210'
  const big = (value: string, label = 'x') => ({ layout: 'big-number', title: 'T', value, label, speakerNotes: '', sources: [] }) as never
  it('German 5.000 and French 5 000 (no-break space) are 5,000; a different number is still refused', () => {
    expect(figuresNotInSources(big('$500K', 'um 5.000 Händler zu erreichen'), corpus)).toEqual([])
    expect(figuresNotInSources(big('$500K', 'atteindre 5\u202f000 commerçants'), corpus)).toEqual([])
    expect(figuresNotInSources(big('1.250.000'), corpus)).toEqual([])
    expect(figuresNotInSources(big('$500K', 'um 6.000 Händler zu erreichen'), corpus)).toEqual(['6'])
  })
  it('data cells are traced the same way, and an English decimal is not read as thousands', () => {
    expect(figuresInTextNotIn('5.000', corpus)).toEqual([])
    expect(figuresInTextNotIn('7.000', corpus)).toEqual(['7'])
    expect(figuresInTextNotIn('2.5', 'grew 2.5 times')).toEqual([])
  })
})
