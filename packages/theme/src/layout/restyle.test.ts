import { describe, expect, it } from 'vitest'
import { slideContentSchema, type Slide, type SlideContent, type TextElement, type Theme } from '@prompttoppt/validation'
import { getTheme } from '../themes'
import { SAMPLES } from '../samples'
import { DESIGNS, designById } from '../templates/build'
import { ALL_SAMPLE_DECKS, composeDeck, templateContents } from '../templates/deck'
import { composeDesigned } from './designed'
import { contentHoldsSlideWords, contentWords, convertContent, layoutChoices, ownComposition, templateLayouts } from './convert'
import { syncTypedWords } from './typed-words'
import { composeSlide } from './index'

/**
 * The deck engine behind a template switch (layout/designed.ts), the layout choices of a slide (layout/convert.ts) and typed words going back into a designed slide's
 * content (layout/typed-words.ts). The editor's own tests (apps/editor template-switch.test.ts) check the same engine through the document store, with undo.
 */
const ids = (p: string) => { let n = 0; return () => `${p}${n++}` }
const geometry = (s: { elements: Slide['elements'] }) => s.elements.map((e) => `${e.type}:${Math.round(e.x)},${Math.round(e.y)},${Math.round(e.width)},${Math.round(e.height)}`).join('|')
const textsOf = (s: { elements: Slide['elements'] }) => s.elements.flatMap((e) => (e.type === 'text' ? e.paragraphs.map((p) => p.runs.map((r) => r.text).join('').trim()) : [])).filter(Boolean)
/** the round-6 templates with their own sample decks: each has its own layout family */
const R6 = DESIGNS.filter((d) => d.added === '2026-12-03' && d.ownSample)

describe('deck engine: a deck drawn in another template', () => {
  it('a template deck redrawn in template B is the deck B builds from the same words (every slide, same geometry and words)', () => {
    for (const [a, b] of [['sales-business-case', 'product-ship-log'], ['product-ship-log', 'sales-quota-line'], ['sales-quota-line', 'sales-business-case']] as const) {
      const words = templateContents(a)!
      const B = designById(b)!
      const own = composeDeck(words, B, '16:9', ids('o'))
      const switched = composeDesigned(words.map((content) => ({ content, theme: B.theme })), '16:9', ids('s'))
      expect(switched.map(geometry), `${a} → ${b}`).toEqual(own.map(geometry))
      expect(switched.map(textsOf), `${a} → ${b}`).toEqual(own.map(textsOf))
    }
  })

  it('every slide type B has a layout of its own for is drawn in B\'s layout, not A\'s (the cover, section opener and closing slide take B\'s cover)', () => {
    const A = designById('sales-business-case')!, B = designById('sales-quota-line')!
    const words = templateContents(A.id)!
    const inA = composeDesigned(words.map((content) => ({ content, theme: A.theme })), '16:9', ids('a'))
    const inB = composeDesigned(words.map((content) => ({ content, theme: B.theme })), '16:9', ids('b'))
    let compared = 0
    words.forEach((c, i) => {
      const a = ownComposition(A.theme, c.layout), b = ownComposition(B.theme, c.layout)
      if (!b || a === b) return
      compared++
      expect(geometry(inB[i]!), `${c.layout}: ${a ?? 'default'} → ${b}`).not.toBe(geometry(inA[i]!))
      // and it is exactly B's composition of these words
      expect(geometry(inB[i]!)).toBe(geometry(composeSlide(c, B.theme, '16:9', ids('x'), c.layout === 'title-body' ? { variant: 0 } : {})))
    })
    expect(compared).toBeGreaterThanOrEqual(4)
  })

  it('bullet slides rotate through their looks in deck order, as in a template\'s own deck', () => {
    const t = DESIGNS[0]!.theme
    const bullets = (n: number): SlideContent => ({ layout: 'title-body', title: `Point ${n}`, bullets: ['One short point', 'Another short point', 'A third short point'], speakerNotes: '', sources: [] })
    const out = composeDesigned([0, 1, 2].map((n) => ({ content: bullets(n), theme: t })), '16:9', ids('r'))
    expect(new Set(out.map(geometry)).size, 'three neighbouring bullet slides look different').toBe(3)
  })
})

describe('no template sample words or pictures in a person\'s deck', () => {
  // a person's deck with words no sample deck has (every slide type, every field filled)
  const filler = 'zqx kelp vortex mauve quill '.repeat(40)
  const own = (x: unknown, key = ''): unknown => typeof x === 'string' ? (['layout', 'chartType'].includes(key) ? x : filler.slice(0, Math.max(2, Math.min(x.length, 60))).trim()) : Array.isArray(x) ? x.map((v) => own(v, key)) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, own(v, k)])) : x
  const USER = SAMPLES.map((c) => slideContentSchema.parse(own(c)))
  const sampleLines = new Set(ALL_SAMPLE_DECKS.flat().flatMap((c) => { const out: string[] = []; const walk = (x: unknown) => { if (typeof x === 'string') out.push(x.trim()); else if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') Object.entries(x).forEach(([k, v]) => k !== 'speakerNotes' && walk(v)) }; walk(c); return out }).filter((l) => l.split(/\s+/).length >= 3))

  it('every template draws only the person\'s words and pictures (every template × every slide type)', () => {
    // (the check can see a leak: a template's own sample deck is full of such lines)
    const sample = composeDeck(templateContents('sales-business-case')!, designById('sales-business-case')!, '16:9', ids('k'))
    expect(sample.flatMap(textsOf).filter((l) => sampleLines.has(l)).length).toBeGreaterThan(10)
    const leaks: string[] = []
    for (const d of DESIGNS) {
      const slides = composeDesigned(USER.map((content) => ({ content, theme: d.theme })), '16:9', ids('l'))
      slides.forEach((s, i) => {
        for (const line of textsOf(s)) if (sampleLines.has(line)) leaks.push(`${d.id} ${USER[i]!.layout}: "${line}"`)
        for (const e of s.elements) if (e.type === 'image' && e.src && !e.decorative) leaks.push(`${d.id} ${USER[i]!.layout}: picture ${e.src}`)
      })
    }
    expect(leaks).toEqual([])
  }, 60_000) // every template × every slide type: about 2 s alone, more while the whole repo's tests run at once
})

describe('layout choices of a slide', () => {
  const base = { speakerNotes: 'notes', sources: [] }
  const bullets: SlideContent = { layout: 'title-body', title: 'How we work', bullets: ['Discovery: we listen to your team first', 'Design: we shape the plan with you', 'Delivery: we ship in two-week steps'], ...base }

  it('converts only when every word is kept; notes go along', () => {
    const steps = convertContent(bullets, 'process')
    expect(steps).toMatchObject({ layout: 'process', steps: [{ label: 'Discovery', detail: 'we listen to your team first' }, { label: 'Design' }, { label: 'Delivery' }], speakerNotes: 'notes' })
    for (const to of ['agenda', 'pillars', 'timeline', 'split-image-text'] as const) {
      const c = convertContent(bullets, to)!
      expect(c, to).not.toBeNull()
      for (const w of contentWords(bullets)) expect(contentWords(c).has(w), `${to} keeps "${w}"`).toBe(true)
      expect(contentWords(convertContent(c, 'title-body')!), `${to} and back`).toEqual(contentWords(bullets))
    }
    // a bullet with no "head: detail" break cannot become a step (a step needs both); six bullets do not fit the picture layout (five at most)
    expect(convertContent({ ...bullets, bullets: ['Plain point one', 'Plain point two', 'Plain point three'] } as SlideContent, 'process')).toBeNull()
    expect(convertContent({ ...bullets, bullets: ['a', 'b', 'c', 'd', 'e', 'f'] } as SlideContent, 'split-image-text')).toBeNull()
    // the person's picture is never dropped; an intro with nowhere to go is never dropped; a chart never becomes bullets
    expect(convertContent({ layout: 'split-image-text', title: 'T', bullets: ['a: b'], imagePrompt: 'x', imageAlt: 'x', imageUrl: 'https://x.test/p.jpg', ...base }, 'title-body')).toBeNull()
    expect(convertContent({ layout: 'pillars', title: 'T', intro: 'An intro', pillars: [1, 2, 3].map((n) => ({ heading: `H${n}`, detail: `D${n}` })), ...base }, 'process')).toBeNull()
    expect(convertContent(SAMPLES.find((s) => s.layout === 'chart')!, 'title-body')).toBeNull()
    // covers swap among themselves
    expect(convertContent({ layout: 'title', title: 'Q3 review', subtitle: 'Revenue team', ...base }, 'thank-you')).toMatchObject({ layout: 'thank-you', title: 'Q3 review', subtitle: 'Revenue team' })
  })

  it('lists the template\'s own layouts, and puts them first among a slide\'s choices', () => {
    const B = designById('sales-business-case')!.theme
    const own = templateLayouts(B)
    expect(own).toEqual(expect.arrayContaining(['title', 'section-divider', 'thank-you', 'split-image-text', 'big-number', 'comparison', 'pillars', 'chart', 'table', 'pricing', 'timeline']))
    for (const k of Object.keys(B.style!.layouts!)) expect(own, k).toContain(k === 'title' ? 'title' : k)
    expect(templateLayouts(getTheme('cobalt')), 'a classic theme has no layouts of its own').toEqual([])
    const choices = layoutChoices(bullets, B)
    expect(choices[0]).toMatchObject({ layout: 'title-body', current: true })
    const firstOther = choices.findIndex((c) => !c.own && !c.current)
    expect(choices.filter((c) => c.own).every((c) => choices.indexOf(c) < (firstOther < 0 ? Infinity : firstOther)), 'own layouts come before the others').toBe(true)
    expect(choices.find((c) => c.layout === 'pillars')).toMatchObject({ own: true, label: 'Pillars' })
    // round 8: a template draws EVERY content slide type its own way (its own compositions, the rest from the shared pool), so every choice is its own
    expect(choices.find((c) => c.layout === 'agenda')).toMatchObject({ own: true, label: 'Agenda' })
  })

  it('every own layout of every round-6 template is a real composition', () => {
    for (const d of R6) for (const k of templateLayouts(d.theme)) expect(ownComposition(d.theme, k), `${d.id} ${k}`).toBeTruthy()
  })
})

describe('typed words go back into a designed slide\'s content', () => {
  const t: Theme = DESIGNS[0]!.theme
  const c: SlideContent = { layout: 'title-body', title: 'Quarterly review', bullets: ['Revenue grew in every region', 'Churn fell to a record low', 'Hiring stayed on plan'], speakerNotes: '', sources: [] }
  const p = (...lines: string[]) => lines.map((l) => ({ runs: [{ text: l }] }))

  it('a title, one bullet, or a whole list of bullets', () => {
    expect(syncTypedWords(c, p('Quarterly review'), p('Our year in review'))).toMatchObject({ title: 'Our year in review', bullets: c.layout === 'title-body' ? c.bullets : [] })
    expect(syncTypedWords(c, p('Churn fell to a record low'), p('Churn halved'))).toMatchObject({ bullets: ['Revenue grew in every region', 'Churn halved', 'Hiring stayed on plan'] })
    expect(syncTypedWords(c, p('Churn fell to a record low'), p('Churn halved', 'Support got faster'))).toMatchObject({ bullets: ['Revenue grew in every region', 'Churn halved', 'Support got faster', 'Hiring stayed on plan'] })
    expect(syncTypedWords(c, p(...(c as { bullets: string[] }).bullets), p('One', 'Two'))).toMatchObject({ bullets: ['One', 'Two'] })
  })

  it('anything it cannot put back exactly is refused (the slide is then hand-edited)', () => {
    expect(syncTypedWords(c, p('01'), p('Hello')), 'a number the layout drew').toBeNull()
    expect(syncTypedWords(c, p('Quarterly review'), p('Two', 'lines')), 'a line break in a one-line field').toBeNull()
    expect(syncTypedWords(c, p('Quarterly review'), [{ runs: [{ text: 'Bold ', bold: true }, { text: 'review' }] }]), 'formatting added by hand').toBeNull()
    expect(syncTypedWords(c, p('Quarterly review'), p('')), 'emptied').toBeNull()
    expect(syncTypedWords({ ...c, bullets: ['Same words', 'Same words', 'Other'] } as SlideContent, p('Same words'), p('Changed')), 'two fields with the same words').toBeNull()
    expect(syncTypedWords(c, p('Quarterly review'), p('x'.repeat(200))), 'longer than the field allows').toBeNull()
  })

  it('a hand-arranged slide whose content no longer holds its words is never redrawn from it', () => {
    let n = 0
    const slide = { content: c, ...composeSlide(c, t, '16:9', () => `h${n++}`) }
    expect(contentHoldsSlideWords(slide, t, '16:9')).toBe(true)
    const typed = { ...slide, elements: slide.elements.map((e) => (e.type === 'text' && (e as TextElement).role === 'title' ? { ...e, paragraphs: p('Words the content never had') } : e)) }
    expect(contentHoldsSlideWords(typed as typeof slide, t, '16:9')).toBe(false)
  })
})
