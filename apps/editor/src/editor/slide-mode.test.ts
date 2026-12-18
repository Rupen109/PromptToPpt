import { beforeEach, describe, expect, it } from 'vitest'
import { DESIGNS, composeSlide, contrastRatio, effectiveBackground, getTheme, isDark, resolveColor, slideTheme, themeMode } from '@prompttoppt/theme'
import type { Presentation, Slide, SlideContent, TextElement, Theme } from '@prompttoppt/validation'
import * as C from './commands'
import { useDoc } from './store'

/** "Keep slide 1 light" / "make slide 4 dark": a slide's own light or dark mode (docs/EDIT_WITH_AI_DESIGN_COPY_AND_SLIDE_MODE.md, part A). */

let n = 0
const gen = () => `id${++n}`
const contents: SlideContent[] = [
  { layout: 'title', title: 'Quarterly review', subtitle: 'Northwind Labs', speakerNotes: '', sources: [] },
  { layout: 'title-body', title: 'What changed', bullets: ['Faster onboarding', 'Two new markets', 'Lower support load'], speakerNotes: '', sources: [] },
  { layout: 'process', title: 'Next steps', steps: [1, 2, 3].map((i) => ({ label: `Step ${i}`, detail: 'detail' })), speakerNotes: '', sources: [] },
  { layout: 'thank-you', title: 'Thank you', subtitle: 'Questions?', speakerNotes: '', sources: [] } as SlideContent,
]
const mkDoc = (theme: Theme): Presentation => ({
  schemaVersion: 1, id: 'p1', title: 'T', aspectRatio: '16:9', language: 'en', theme, sources: [],
  slides: contents.map((c, i) => ({ id: `s${i}`, locked: false, validation: { status: 'pending' as const, issues: [] }, ...composeSlide(c, theme, '16:9', gen) })) as Presentation['slides'],
})
const doc = () => useDoc.getState().doc!
const slide = (id: string) => doc().slides.find((s) => s.id === id)!
const apply = (label: string, r: (d: C.D) => void) => useDoc.getState().apply(label, r)
/** what the slide really shows behind its text */
const shownBg = (s: Slide) => (s.background?.type === 'color' ? s.background.value : s.background?.type === 'gradient' && s.background.gradient ? s.background.gradient.from : slideTheme(doc().theme, s).colors.background)
const unreadable = (s: Slide) => s.elements.filter((e) => e.type === 'text' && !e.decorative).filter((e) => {
  const t = e as TextElement
  const fg = resolveColor(t.color, doc().theme, s) ?? '#000000'
  return contrastRatio(fg, effectiveBackground(s, doc().theme, t)) < 3
}).map((e) => (e as TextElement).paragraphs.map((p) => p.runs.map((r) => r.text).join('')).join(' '))
const light = DESIGNS.find((d) => d.look.mode === 'light' && (d.look.bg === 'warm' || d.look.ground))!

beforeEach(() => {
  n = 0
  useDoc.getState().load(mkDoc(structuredClone(light.theme) as Theme), 1)
})

describe("a slide's own light / dark mode", () => {
  it('makes one slide dark in a light deck: drawn again in the dark version of the same colours, every word readable, the other slides untouched', () => {
    const others = ['s0', 's2', 's3'].map((id) => JSON.stringify(slide(id)))
    apply('Slide dark', (d) => { expect(C.setSlideMode(d, ['s1'], 'dark')).toEqual(['s1']) })
    const s = slide('s1')
    expect(s.mode).toBe('dark')
    expect(isDark(shownBg(s))).toBe(true)
    expect(themeMode(slideTheme(doc().theme, s))).toBe('dark')
    expect(unreadable(s)).toEqual([])
    expect(['s0', 's2', 's3'].map((id) => JSON.stringify(slide(id)))).toEqual(others)
    // the words are the slide's own: nothing rewritten
    expect(JSON.stringify(s.content)).toContain('Two new markets')
  })

  it('is a pin: the slide stays light when the whole deck goes dark, and follows the deck again when asked', () => {
    apply('Keep light', (d) => { C.setSlideMode(d, ['s0'], 'light') })
    apply('Deck dark', (d) => C.setThemeMode(d, 'dark'))
    expect(themeMode(doc().theme)).toBe('dark')
    expect(isDark(shownBg(slide('s0')))).toBe(false)
    expect(isDark(shownBg(slide('s1')))).toBe(true)
    expect(unreadable(slide('s0'))).toEqual([])
    // the design's OWN light ground comes back on the light slide (a warm paper / its own colour), not a plain white
    expect(shownBg(slide('s0')).toLowerCase()).not.toBe('#ffffff')
    apply('Follow deck', (d) => { C.setSlideMode(d, ['s0'], null) })
    expect(slide('s0').mode).toBeUndefined()
    expect(isDark(shownBg(slide('s0')))).toBe(true)
    expect(unreadable(slide('s0'))).toEqual([])
  })

  it('back to following the deck draws the slide exactly as the deck draws it (same background, same text colours)', () => {
    const was = slide('s1')
    apply('Dark', (d) => { C.setSlideMode(d, ['s1'], 'dark') })
    apply('Follow', (d) => { C.setSlideMode(d, ['s1'], null) })
    const now = slide('s1')
    expect(now.background).toEqual(was.background)
    const colours = (s: Slide) => s.elements.filter((e) => e.type === 'text').map((e) => (e as TextElement).color)
    expect(colours(now)).toEqual(colours(was))
  })

  it('a slide arranged by hand keeps every object where it is; its background and text follow the new mode', () => {
    apply('Move', (d) => { const s = C.findSlide(d, 's1')!; s.manual = true; s.elements[0]!.x += 40 })
    const boxes = slide('s1').elements.map((e) => [e.id, e.x, e.y, e.width, e.height])
    apply('Dark', (d) => { C.setSlideMode(d, ['s1'], 'dark') })
    const s = slide('s1')
    expect(s.elements.map((e) => [e.id, e.x, e.y, e.width, e.height])).toEqual(boxes)
    expect(isDark(shownBg(s))).toBe(true)
    expect(unreadable(s)).toEqual([])
  })

  it('a background colour chosen for the slide gives way to the mode; a locked slide is left alone', () => {
    apply('Own colour', (d) => C.setSlideBackground(d, 's2', '#FFE8A3'))
    apply('Lock', (d) => C.setSlideLocked(d, 's3', true))
    let changed: string[] = []
    apply('Dark', (d) => { changed = C.setSlideMode(d, ['s2', 's3'], 'dark') })
    expect(changed).toEqual(['s2'])
    expect(slide('s2').ownLook).toBeUndefined()
    expect(isDark(shownBg(slide('s2')))).toBe(true)
    expect(slide('s3').mode).toBeUndefined()
  })

  it('is one undo step that puts the deck back exactly', () => {
    const before = doc()
    apply('Dark', (d) => { C.setSlideMode(d, ['s0', 's1'], 'dark') })
    useDoc.getState().undo()
    expect(doc()).toEqual(before)
  })

  it("Edit with AI: applied through the slide menu's own command, and its Undo puts each slide back whole", () => {
    const before = doc()
    apply('AI', (d) => { C.applyAssist(d, { edits: [], slideModes: [{ slideIds: ['s1'], mode: 'dark' }] } as unknown as C.AssistChanges) })
    const after = doc()
    expect(slide('s1').mode).toBe('dark')
    const undo = C.snapshotAssist(before, after, false, ['Made slide 2 dark'], 'u1', C.lookSlideIds({ edits: [], slideModes: [{ slideIds: ['s1'], mode: 'dark' }] } as unknown as C.AssistChanges))
    expect(Object.keys(undo.modeSlides ?? {})).toEqual(['s1'])
    expect(C.undoSlideIds(undo)).toContain('s1')
    apply('Undo AI', (d) => C.revertAssist(d, undo, 'all'))
    expect(slide('s1')).toEqual(before.slides[1])
  })

  it('a new design keeps the pinned slide in its mode', () => {
    apply('Dark', (d) => { C.setSlideMode(d, ['s1'], 'dark') })
    const other = DESIGNS.find((d) => d.look.mode === 'light' && d.id !== light.id)!
    apply('Design', (d) => C.applyDesign(d, other.id))
    expect(doc().theme.templateId).toBe(other.id)
    expect(slide('s1').mode).toBe('dark')
    expect(isDark(shownBg(slide('s1')))).toBe(true)
    expect(isDark(shownBg(slide('s0')))).toBe(false)
    expect(unreadable(slide('s1'))).toEqual([])
  })
})
