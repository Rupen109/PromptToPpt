import { describe, expect, it } from 'vitest'
import { composeSlide, getTheme } from '@prompttoppt/theme'
import { promptAnalysisSchema, type Presentation, type SlideContent } from '@prompttoppt/validation'
import { iconNotes, withPointIcons } from './icons.ts'

/** A new deck "with icons" (docs/ICONS.md): code picks an icon for each point from what it says; the notes say where they are and which slides had no room. */
const n = { speakerNotes: '', sources: [] }
const contents: SlideContent[] = [
  { layout: 'title', title: 'Onboarding', ...n },
  { layout: 'title-body', title: 'Why', bullets: ['Grow revenue', 'Cut costs', 'Secure data'], ...n },
  { layout: 'process', title: 'How', steps: [{ label: 'Sign up', detail: 'In a minute' }, { label: 'Connect data', detail: 'Your bank' }, { label: 'Report', detail: 'At year end' }], ...n },
  { layout: 'quote', quote: 'Simple', ...n },
] as SlideContent[]

describe('a new deck with icons', () => {
  it('the analysis reads which kind ("with 3D icons"), and anything else is no icons', () => {
    expect(promptAnalysisSchema.shape.icons.parse('3d')).toBe('3d')
    expect(promptAnalysisSchema.shape.icons.parse('emoji')).toBeUndefined()
  })
  it('every slide with points gets one icon per point, picked by meaning; slides without points are left alone', () => {
    const out = withPointIcons(contents, 'line', 'http://web.test')
    expect(out[0]).toBe(contents[0]); expect(out[3]).toBe(contents[3])
    expect(out[1]!.icons?.items.map((x) => x?.name)).toEqual(['trending-up', 'piggy-bank', 'shield-check'])
    expect(out[2]!.icons?.items).toHaveLength(3)
    const st = withPointIcons(contents, 'sticker', 'http://web.test')
    expect(st[1]!.icons!.items.every((x) => x?.kind === 'sticker' && x.src?.startsWith('http://web.test/stickers/'))).toBe(true)
  })
  it('the notes come from the drawn deck: where the icons are, and slides with no room named', () => {
    const t = getTheme('cobalt')
    const withIc = withPointIcons(contents, '3d', 'http://web.test')
    const doc = { slides: withIc.map((c, i) => ({ id: `s${i}`, content: c, ...composeSlide(c, t, '16:9', () => Math.random().toString(36).slice(2)) })) } as unknown as Presentation
    const notes = iconNotes(doc, '3d').join(' ')
    expect(notes).toMatch(/Put 3D icons on the points of slides? /)
    // a slide whose icons were not all drawn is named, never claimed
    const broken = { slides: [{ ...doc.slides[1]!, elements: doc.slides[1]!.elements.filter((e) => e.type !== 'icon') }] } as unknown as Presentation
    expect(iconNotes(broken, 'line').join(' ')).toMatch(/Slide 1 has no room for one on every point/)
  })
})
