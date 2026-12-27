import { describe, expect, it } from 'vitest'
import { ASPECT_RATIOS, CANVAS, GENERATABLE_LAYOUTS, presentationSchema, type Presentation, type SlideContent, type Theme } from '@prompttoppt/validation'
import { THEMES, applyValidation, composeSlide } from '../index'
import { DATA_SAMPLE, SAMPLES, at } from '../samples'
import { DESIGNS, OWN_LAYOUTS } from '../templates/build'
import { VARIANTS, VARIANT_NAMES } from './variants'
import { ALL_COVERS as COVERS } from './rounds'
import { TEMPLATE_SAMPLES } from '../templates/template-samples'
import { initialsOf } from './content'

/**
 * Every composition of every slide type, in every design and every slide size, with each field at its longest: no overflow, readable text, nothing off the slide.
 * (A variant that does not fit a slide falls back to the default, which is then what is checked.)
 */
const PHOTO = { src: 'https://example.test/p.jpg', alt: 'A photograph' }
/** the heaviest charts and tables the schema allows (12 labels × 4 series; 8 rows × 5 columns of long cells), drawn as well as the usual samples */
const HEAVY: Partial<Record<string, SlideContent>> = {
  chart: { layout: 'chart', title: at(90), chartType: 'bar', labels: Array.from({ length: 12 }, (_, i) => `Month ${i + 1} of the plan year`), series: [1, 2, 3, 4].map((k) => ({ name: `Series ${k}: a long series name here`, values: Array.from({ length: 12 }, (_, i) => (i + 1) * k * 137) })), unit: 'thousand', takeaway: at(200), speakerNotes: '', sources: [] },
  table: { layout: 'table', title: at(90), header: [at(40), at(40), at(40), at(40), at(40)], rows: Array.from({ length: 8 }, () => [at(80), at(80), at(80), at(80), at(80)]), speakerNotes: '', sources: [] },
}
/** the list of each slide type that can be edited down, and how few items it may be left with (a founder leaves a team of two, a step goes from three) */
const FEWEST: Record<string, [list: string, items: number]> = { metrics: ['metrics', 1], process: ['steps', 2], timeline: ['steps', 2], pillars: ['pillars', 2], roadmap: ['phases', 2], agenda: ['items', 2], team: ['people', 1], funnel: ['stages', 2], pricing: ['tiers', 1] }
const fewest = (layout: string): SlideContent => {
  const [list, n] = FEWEST[layout]!, { icons: _none, ...c } = SAMPLES.find((s) => s.layout === layout)! as unknown as Record<string, unknown[]>
  return { ...c, [list]: c[list]!.slice(0, n) } as unknown as SlideContent
}
const problems = (theme: Theme, layout: string, variant: string, key = layout, photo?: typeof PHOTO, use?: SlideContent) => {
  const sample = use ?? [...SAMPLES, DATA_SAMPLE].find((s) => s.layout === layout)!
  const out: string[] = []
  for (const aspect of ASPECT_RATIOS) {
    const t: Theme = { ...theme, style: { ...(theme.style as object), layouts: { [key]: variant } } as Theme['style'] }
    let n = 0
    const slide = { id: 's', locked: false, validation: { status: 'pending' as const, issues: [] }, ...composeSlide(sample, t, aspect, () => `e${n++}`, photo ? { photo } : {}) }
    const doc = { schemaVersion: 1, id: 'p', title: 'T', aspectRatio: aspect, language: 'en', theme: t, sources: [], slides: [slide] } as Presentation
    const parsed = presentationSchema.safeParse(doc)
    if (!parsed.success) { out.push(`${aspect} schema ${JSON.stringify(parsed.error.issues[0])}`); continue }
    for (const i of applyValidation(doc).report.slides.flatMap((s) => s.issues)) if (i.severity === 'error' || i.code === 'contrast') out.push(`${aspect} ${i.code} ${i.message}`)
    const { width: W, height: H } = CANVAS[aspect]
    for (const e of slide.elements) if (!e.decorative && !e.rotation && (e.x < -1 || e.y < -1 || e.x + e.width > W + 1 || e.y + e.height > H + 1)) out.push(`${aspect} off-slide ${e.type} ${e.id}`)
  }
  return out
}

describe('layout variants', () => {
  it('every slide type with variants has a default, and every name is a real composition', () => {
    for (const [layout, set] of Object.entries(VARIANTS)) {
      expect([...GENERATABLE_LAYOUTS, 'data']).toContain(layout)
      expect(Object.keys(set)).toContain('default')
    }
  })
  it('every design names only compositions that exist', () => {
    for (const d of DESIGNS) for (const [layout, name] of Object.entries(d.theme.style?.layouts ?? {})) {
      if (layout === 'title') expect(COVERS[name], `${d.id}: cover ${name}`).toBeDefined()
      else expect(VARIANT_NAMES[layout], `${d.id}: ${layout}`).toContain(name)
    }
  })
  for (const [layout, set] of Object.entries(VARIANTS)) {
    for (const variant of Object.keys(set)) {
      it(`${layout} / ${variant}: clean in the base themes and all ${DESIGNS.length} designs, every aspect`, () => {
        const withPhoto = layout === 'quote' || layout === 'big-number'
        const bad = [...THEMES, ...DESIGNS.map((d) => d.theme)].flatMap((t) => [...problems(t, layout, variant), ...(withPhoto ? problems(t, layout, variant, layout, PHOTO) : []), ...(HEAVY[layout] ? problems(t, layout, variant, layout, undefined, HEAVY[layout]) : [])].map((p) => `${t.id} ${p}`))
        expect(bad.slice(0, 5)).toEqual([])
      }, 60_000) // every design × every aspect: seconds, not milliseconds
    }
  }
  // (every sixth design: how few items a composition can draw does not depend on the colours)
  for (const layout of Object.keys(FEWEST)) {
    it(`${layout}: every composition is clean with the fewest items an edit may leave`, () => {
      const themes = [...THEMES, ...DESIGNS.filter((_, i) => i % 6 === 0).map((d) => d.theme)]
      expect(VARIANT_NAMES[layout]!.flatMap((v) => themes.flatMap((t) => problems(t, layout, v, layout, undefined, fewest(layout)).map((p) => `${v}: ${p}`))).slice(0, 5)).toEqual([])
    }, 120_000)
  }
  for (const cover of Object.keys(COVERS)) {
    it(`cover ${cover}: title, section and closing slides clean in every design and aspect, with and without a picture`, () => {
      const bad = [...THEMES, ...DESIGNS.map((d) => d.theme)].flatMap((t) => ['title', 'section-divider', 'thank-you'].flatMap((l) => [...problems(t, l, cover, 'title'), ...problems(t, l, cover, 'title', PHOTO)]).map((p) => `${t.id} ${p}`))
      expect(bad.slice(0, 5)).toEqual([])
    }, 60_000)
  }
  // rounds 4, 5 and 6 (docs/TEMPLATE_REDESIGN_PLAN.md): every one of these templates is built its own way
  const round4 = DESIGNS.filter((d) => OWN_LAYOUTS[d.id]?.['title']) // (their OWN cover: since round 8 every template has a cover, most from the shared pool)
  it('round-4, round-5 and round-6 templates: no cover and no slide composition is shared with any other template', () => {
    expect(round4).toHaveLength(116)
    expect(round4.filter((d) => d.added === '2026-12-24')).toHaveLength(17) // round 16: the Classic Corporate category (5); rounds 17 and 18: two more in six categories (12)
    expect(round4.filter((d) => d.added === '2026-12-01')).toHaveLength(15)
    expect(round4.filter((d) => d.added === '2026-12-03')).toHaveLength(20)
    expect(round4.filter((d) => d.added === '2026-12-04')).toHaveLength(15)
    expect(round4.filter((d) => d.added === '2026-12-16')).toHaveLength(10) // round 9: five sales templates; round 10: five technology templates redesigned
    expect(round4.filter((d) => d.added === '2026-12-17')).toHaveLength(24) // round 11: ten free-download templates, one per category; rounds 12-15 (built the same day): students, medical, festivals, business and personal
    const owners = new Map<string, string[]>()
    // a template's OWN compositions (its row), not what the shared pool gave it (round 8: those are shared on purpose, templates/layout-assignments.ts)
    for (const d of DESIGNS) for (const [layout, name] of Object.entries(OWN_LAYOUTS[d.id] ?? {})) {
      const key = `${layout === 'timeline' ? 'process' : layout}/${name}`
      owners.set(key, [...(owners.get(key) ?? []), d.id])
    }
    for (const d of round4) for (const [layout, name] of Object.entries(OWN_LAYOUTS[d.id]!)) {
      const key = `${layout === 'timeline' ? 'process' : layout}/${name}`
      expect(owners.get(key), key).toEqual([d.id])
    }
  })
  it('round-4 templates: every sample deck is data-led and uses only slide types the template draws its own way', () => {
    for (const d of round4) {
      const own = new Set(Object.keys(OWN_LAYOUTS[d.id]!))
      const deck = TEMPLATE_SAMPLES[d.id]!
      for (const sl of deck) if (!['title', 'section-divider', 'thank-you'].includes(sl.layout)) expect(own.has(sl.layout), `${d.id}: ${sl.layout} has no composition of its own`).toBe(true)
      const types = new Set(deck.map((sl) => sl.layout))
      expect(types.has('chart') && types.has('table'), `${d.id}: needs a chart and a table`).toBe(true)
    }
  })
  it('a knowledge check reveals its answer on the presenter click (effects on the ring and the explanation)', () => {
    const quiz = SAMPLES.find((s) => s.layout === 'quiz')!
    const slide = composeSlide(quiz, THEMES[0]!, '16:9')
    expect(slide.effects?.length).toBe(3)
    expect(slide.effects?.[0]?.start).toBe('click')
    for (const e of slide.effects ?? []) expect(slide.elements.some((el) => el.id === e.elementId)).toBe(true)
  })
  it('avatar initials come from words that start with a letter', () => {
    expect(initialsOf('Clara, 34')).toBe('C')
    expect(initialsOf('Mei Ling Tan')).toBe('ML')
    expect(initialsOf('42')).toBe('?')
  })
})

describe('a cover that sets one word of its title very large', () => {
  it('keeps an article with the word it belongs to', () => {
    const theme = DESIGNS.find((d) => d.name === 'Fieldwork')!.theme
    const big = (title: string) => {
      const { elements } = composeSlide({ layout: 'title', title, subtitle: 'Plan for the council', speakerNotes: '', sources: [] }, theme, '16:9')
      const texts = elements.flatMap((e) => (e.type === 'text' ? [{ size: e.fontSize, text: e.paragraphs.map((p) => p.runs.map((r) => r.text).join('')).join(' ') }] : []))
      return texts.sort((a, b) => b.size - a.size)[0]!.text
    }
    expect(big('A greener town centre')).toBe('A greener')
    expect(big('Coastal survey plan')).toBe('Coastal')
    expect(big('The')).toBe('The')
  })
})
