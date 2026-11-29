import { describe, expect, it } from 'vitest'
import { ASPECT_RATIOS, CANVAS, GENERATABLE_LAYOUTS, presentationSchema, type Presentation, type Theme } from '@prompttoppt/validation'
import { THEMES, applyValidation, composeSlide } from '../index'
import { SAMPLES } from '../samples'
import { DESIGNS } from '../templates/build'
import { VARIANTS, VARIANT_NAMES } from './variants'
import { initialsOf } from './content'

/**
 * Every composition of every slide type, in every design and every slide size, with each field at its longest: no overflow, readable text, nothing off the slide.
 * (A variant that does not fit a slide falls back to the default, which is then what is checked.)
 */
const problems = (theme: Theme, layout: string, variant: string) => {
  const sample = SAMPLES.find((s) => s.layout === layout)!
  const out: string[] = []
  for (const aspect of ASPECT_RATIOS) {
    const t: Theme = { ...theme, style: { ...(theme.style as object), layouts: { [layout]: variant } } as Theme['style'] }
    let n = 0
    const slide = { id: 's', locked: false, validation: { status: 'pending' as const, issues: [] }, ...composeSlide(sample, t, aspect, () => `e${n++}`) }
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
      expect(GENERATABLE_LAYOUTS).toContain(layout)
      expect(Object.keys(set)).toContain('default')
    }
  })
  it('every design names only compositions that exist', () => {
    for (const d of DESIGNS) for (const [layout, name] of Object.entries(d.theme.style?.layouts ?? {})) expect(VARIANT_NAMES[layout], `${d.id}: ${layout}`).toContain(name)
  })
  for (const [layout, set] of Object.entries(VARIANTS)) {
    for (const variant of Object.keys(set)) {
      it(`${layout} / ${variant}: clean in the base themes and all ${DESIGNS.length} designs, every aspect`, () => {
        const bad = [...THEMES, ...DESIGNS.map((d) => d.theme)].flatMap((t) => problems(t, layout, variant).map((p) => `${t.id} ${p}`))
        expect(bad.slice(0, 5)).toEqual([])
      })
    }
  }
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
