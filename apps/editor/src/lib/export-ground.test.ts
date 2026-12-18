import { describe, expect, it } from 'vitest'
import { composeSlide, getTheme, isDark } from '@prompttoppt/theme'
import type { Presentation, SlideContent } from '@prompttoppt/validation'
import { groundOf } from './export'

/** the colour under a slide in a PNG, JPG or PDF file is the slide's OWN (full QA 2026-12-18: the deck's colour turned a dark slide in a light deck light in every file) */
describe('picture and PDF files: the colour under each slide', () => {
  const theme = getTheme('cobalt')
  const c: SlideContent = { layout: 'title-body', title: 'T', bullets: ['a'], speakerNotes: '', sources: [] }
  const slide = (extra: Record<string, unknown>) => ({ id: 's', locked: false, validation: { status: 'pending', issues: [] }, ...composeSlide(c, theme, '16:9', () => 'e'), ...extra })
  const doc = (slides: unknown[]) => ({ schemaVersion: 1, id: 'p', title: 'T', aspectRatio: '16:9', language: 'en', theme, sources: [], slides }) as unknown as Presentation
  it('a slide with its own background colour keeps it', () => {
    expect(groundOf(doc([slide({ background: { type: 'color', value: '#112244' } })]), 0)).toBe('#112244')
  })
  it('a slide in a mode of its own gets that mode\'s background, not the deck\'s', () => {
    const light = !isDark(theme.colors.background)
    const own = slide({ background: undefined, mode: light ? 'dark' : 'light' })
    expect(isDark(groundOf(doc([own]), 0))).toBe(light)
  })
  it('a gradient or picture background: the slide theme\'s colour sits under it', () => {
    expect(groundOf(doc([slide({ background: { type: 'image', value: 'https://x.test/p.jpg' } })]), 0)).toBe(theme.colors.background)
  })
})
