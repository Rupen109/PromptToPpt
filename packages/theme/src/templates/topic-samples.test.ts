import { describe, expect, it } from 'vitest'
import { presentationSchema, slideContentSchema, type Presentation } from '@prompttoppt/validation'
import { applyValidation } from '../validate'
import { DESIGNS } from './build'
import { templateContents, templateSlides } from './deck'
import { SKELETONS } from './skeletons'
import { TOPIC_SAMPLES } from './topic-samples'

describe('topic sample decks (a template named for a topic tells that topic\'s story)', () => {
  const ids = Object.keys(TOPIC_SAMPLES)

  it('each belongs to a real design that has no deck of its own, and is not its category\'s generic deck', () => {
    expect(ids.length).toBeGreaterThanOrEqual(20)
    for (const id of ids) {
      const d = DESIGNS.find((x) => x.id === id)
      expect(d, `${id} is not a design`).toBeTruthy()
      expect(d!.ownSample, `${id} already has its own deck`).toBe(false)
      expect(templateContents(id), id).toBe(TOPIC_SAMPLES[id])
      expect(JSON.stringify(TOPIC_SAMPLES[id]), id).not.toBe(JSON.stringify(SKELETONS[d!.category]))
    }
  })

  it('every deck is a real story: 9-11 valid slides, opens with a title, closes with thank-you, varied layouts, no layout three times in a row', () => {
    for (const id of ids) {
      const s = TOPIC_SAMPLES[id]!
      expect(s.length, id).toBeGreaterThanOrEqual(9)
      expect(s.length, id).toBeLessThanOrEqual(11)
      expect(s[0]!.layout, id).toBe('title')
      expect(s.at(-1)!.layout, id).toBe('thank-you')
      for (const [i, c] of s.entries()) { const r = slideContentSchema.safeParse(c); expect(r.success, `${id} slide ${i + 1} (${c.layout}): ${r.success ? '' : JSON.stringify(r.error.issues.slice(0, 2))}`).toBe(true) }
      expect(new Set(s.map((c) => c.layout)).size, `${id} layout variety`).toBeGreaterThanOrEqual(6)
      for (let i = 2; i < s.length; i++) expect(!(s[i]!.layout === s[i - 1]!.layout && s[i]!.layout === s[i - 2]!.layout), `${id} repeats a layout`).toBe(true)
    }
  })

  it('no two decks share a title slide, and none repeats another deck\'s slide titles wholesale', () => {
    const first = ids.map((id) => (TOPIC_SAMPLES[id]![0] as { title: string }).title)
    expect(new Set(first).size).toBe(first.length)
    const titles = (id: string) => new Set(TOPIC_SAMPLES[id]!.map((c) => (c as { title?: string }).title ?? ''))
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const a = titles(ids[i]!), b = titles(ids[j]!)
      const shared = [...a].filter((t) => t && b.has(t) && t !== 'Thank you').length
      expect(shared, `${ids[i]} and ${ids[j]} share ${shared} slide titles`).toBeLessThanOrEqual(3)
    }
  })

  it('sample numbers are flagged in the speaker notes, and nothing real is named', () => {
    for (const id of ids) {
      for (const c of TOPIC_SAMPLES[id]!) {
        if (c.layout === 'metrics' || c.layout === 'chart' || c.layout === 'case-study' || c.layout === 'funnel' || c.layout === 'pricing' || (c.layout === 'big-number' && /\d/.test(c.value))) {
          expect(/Sample figures|Sample figure|Sample quote|Sample risk|Sample scoring|Sample target|replace/i.test(c.speakerNotes), `${id}/${c.layout} "${(c as { title?: string }).title ?? ''}" needs a sample flag`).toBe(true)
        }
      }
      // fictional only: no real brand is named in a sample deck
      expect(JSON.stringify(TOPIC_SAMPLES[id]), id).not.toMatch(/\b(Google|Microsoft|Amazon|Apple|Meta|Facebook|Tesla|OpenAI|Slack|Stripe|Salesforce|Netflix|Uber)\b/)
    }
  })

  it('the duplication only goes down: how many designs still show their category\'s generic deck (lower these numbers as topic decks are added)', () => {
    const shared = DESIGNS.filter((d) => !d.ownSample && !TOPIC_SAMPLES[d.id])
    const byCategory: Record<string, number> = {}
    for (const d of shared) byCategory[d.category] = (byCategory[d.category] ?? 0) + 1
    // 2026-12-10, after waves 1 and 2 (137 topic decks): no design shows its category's generic deck any more. A NEW template must come with its own or a topic deck
    // (.claude/skills/add-a-template), or this fails.
    expect(shared.map((d) => d.id)).toEqual([])
    expect(Object.keys(byCategory)).toEqual([])
    // every distinct deck the catalogue shows: own + topic + one generic per category
    const distinct = new Set(DESIGNS.map((d) => JSON.stringify(templateContents(d.id)))).size
    expect(distinct).toBe(DESIGNS.length) // every template page shows a deck of its own
  })

  it('each composes clean (no overflow or contrast errors) in the design it is for, at every aspect ratio', () => {
    for (const id of ids) {
      for (const aspect of ['16:9', '4:3', '1:1'] as const) {
        let n = 0
        const built = templateSlides(id, aspect, () => `e${n++}`)!
        const doc: Presentation = { schemaVersion: 1, id: 'p', title: built.title, aspectRatio: aspect, language: 'en', theme: built.theme, sources: [], slides: built.slides.map((s, k) => ({ id: `s${k}`, locked: false, validation: { status: 'passed' as const, issues: [] }, ...s })) }
        expect(presentationSchema.safeParse(doc).success, `${id} @ ${aspect}`).toBe(true)
        const bad = applyValidation(doc).report.slides.flatMap((s) => s.issues.map((x) => ({ ...x, slide: s.slideId }))).filter((x) => x.severity === 'error' || x.code === 'contrast' || x.code === 'overflow')
        expect(bad, `${id} @ ${aspect}: ${JSON.stringify(bad.slice(0, 2))}`).toEqual([])
      }
    }
  }, 120_000)
})
