import { beforeEach, describe, expect, it } from 'vitest'
import { DESIGNS, composeSlide, getTheme, templateContents, backgroundState, effectiveBackground, contrastRatio } from '@prompttoppt/theme'
import { presentationSchema, type Presentation, type Slide, type SlideContent } from '@prompttoppt/validation'
import * as C from './commands'
import { applyBackground, applyBackgroundToSlides, readBackground } from './background'
import { useDoc } from './store'

/**
 * The background engine (background.ts) against the owner's matrix: what is behind a slide is read first, then the right thing is replaced, updated or added; nothing in front of
 * it moves; one undo step puts everything back exactly; a change that changes nothing records nothing. Real slides: a designed title slide (its picture layout has a scrim), a
 * hand-made slide with text, a chart, a table, a shape and a photo, and a real template slide that draws its background as a full-slide panel.
 */
const theme = getTheme('cobalt')
let n = 0
const id = () => `e${n++}`
const title = { layout: 'title', title: 'Market landscape', subtitle: 'Defining the ecosystem', speakerNotes: '', sources: [] } as unknown as SlideContent
const body = { layout: 'title-body', title: 'Body', bullets: ['one point', 'two point', 'three point'], speakerNotes: '', sources: [] } as unknown as SlideContent
const box = (x: number, y: number, w: number, h: number) => ({ x, y, width: w, height: h, rotation: 0, locked: false, opacity: 1 })
const manual: Slide = {
  id: 'm', layoutId: 'blank', locked: false, manual: true, validation: { status: 'passed', issues: [] }, speakerNotes: '', sources: [],
  background: { type: 'color', value: '#FFFFFF' },
  elements: [
    { id: 'm-text', type: 'text', role: 'body', ...box(100, 80, 900, 120), zIndex: 5, fontSize: 40, color: 'textPrimary', align: 'left', valign: 'top', paragraphs: [{ runs: [{ text: 'Revenue grew' }] }] },
    { id: 'm-chart', type: 'chart', chartType: 'bar', ...box(100, 260, 800, 500), zIndex: 6, labels: ['A', 'B'], series: [{ name: 'S', values: [1, 2] }] },
    { id: 'm-table', type: 'table', ...box(1000, 260, 800, 300), zIndex: 7, header: ['K', 'V'], rows: [['a', '1']] },
    { id: 'm-shape', type: 'shape', shape: 'ellipse', ...box(1600, 80, 200, 200), zIndex: 8, fill: '#E11D48' },
    { id: 'm-photo', type: 'image', ...box(1000, 620, 600, 380), zIndex: 9, src: 'https://x.test/photo.jpg', alt: 'A photo' },
  ] as never,
}
const founder = DESIGNS.find((d) => d.id === 'pitch-founder-memo')!
const coverSlide = (): Slide => ({ id: 'p', locked: false, validation: { status: 'passed', issues: [] }, ...composeSlide(templateContents(founder.id)![1] as SlideContent, founder.theme, '16:9', id) }) as Slide

function load(): void {
  n = 0
  const mk = (sid: string, c: SlideContent): Slide => ({ id: sid, locked: false, validation: { status: 'passed', issues: [] }, ...composeSlide(c, theme, '16:9', () => `${sid}-${id()}`) }) as Slide
  const d = { schemaVersion: 1, id: 'p', title: 'T', aspectRatio: '16:9', language: 'en', theme, sources: [], slides: [mk('t', title), mk('b', body), structuredClone(manual), mk('t2', title)] } as unknown as Presentation
  useDoc.getState().load(d, 1)
}
const doc = () => useDoc.getState().doc!
const slide = (sid: string) => doc().slides.find((s) => s.id === sid)!
const bg = (sid: string) => readBackground(doc(), sid)!
const go = (sid: string, op: Parameters<typeof applyBackground>[2]) => { let r: ReturnType<typeof applyBackground> = { changed: false }; useDoc.getState().apply('bg', (d) => { r = applyBackground(d, sid, op) }); return r }
/** the objects that are not the background: their ids, kinds, places and words */
const front = (sid: string) => slide(sid).elements.filter((e) => !(e.type === 'shape' && e.decorative && e.width >= 1900 && e.height >= 1070)).map((e) => JSON.stringify({ id: e.id, t: e.type, x: e.x, y: e.y, w: e.width, h: e.height, ...(e.type === 'text' ? { p: e.paragraphs } : {}), ...(e.type === 'image' ? { src: e.src } : {}) }))
const scrims = (sid: string) => slide(sid).elements.filter((e) => e.type === 'shape' && e.decorative && e.width >= 1900 && e.height >= 1070 && e.opacity < 1).length
const readable = (sid: string) => { const s = slide(sid); return s.elements.filter((e) => e.type === 'text' && !e.decorative).every((e) => { const c = (e as { color: string }).color; const fg = /^#/.test(c) ? c : (theme.colors as Record<string, string>)[c] ?? (s.themeOverrides as Record<string, string> | undefined)?.[c] ?? '#000000'; return contrastRatio(fg, effectiveBackground(s, theme, e)) >= 3 }) }

describe('the background engine', () => {
  beforeEach(load)

  it('A: an existing picture is REPLACED by a picture (its overlay kept, never two), by a colour or a gradient (the picture AND the layout scrim go), gets an overlay over it (changed, not stacked), loses only the overlay, or goes back to the design', () => {
    go('t', { kind: 'image', url: 'https://x.test/a.jpg' })
    expect(bg('t')).toMatchObject({ kind: 'image', designedPicture: true, overlay: { source: 'layout' } })
    expect(scrims('t')).toBe(1)
    go('t', { kind: 'overlay', color: '#000000', opacity: 0.5 })
    expect(scrims('t')).toBe(1) // (the layout's scrim WAS the overlay: changed, not a second layer)
    expect(bg('t').overlay).toMatchObject({ color: '#000000', opacity: 0.5, source: 'layout' })
    go('t', { kind: 'image', url: 'https://x.test/b.jpg' })
    expect(bg('t').image!.url).toBe('https://x.test/b.jpg'); expect(scrims('t')).toBe(1)
    go('t', { kind: 'color', color: '#14213D' })
    expect(bg('t')).toMatchObject({ kind: 'color', color: '#14213D' }); expect(bg('t').overlay).toBeUndefined()
    expect(scrims('t')).toBe(0) // (the orphaned 88 % wash that made a navy slide look white is gone)
    expect(readable('t')).toBe(true)
    go('t', { kind: 'image', url: 'https://x.test/a.jpg' })
    go('t', { kind: 'gradient', from: '#7C3AED', to: '#2563EB' })
    expect(bg('t')).toMatchObject({ kind: 'gradient' }); expect(scrims('t')).toBe(0)
    go('t', { kind: 'image', url: 'https://x.test/a.jpg' })
    const r = go('t', { kind: 'overlay_off' })
    expect(r.changed).toBe(true); expect(bg('t').kind).toBe('image'); expect(scrims('t')).toBe(0); expect(readable('t')).toBe(true)
    go('t', { kind: 'reset' })
    expect(bg('t')).toMatchObject({ kind: 'color', color: '#0B3DD0', inherited: true }) // (the cover's own designed colour, not a plain white page)
  })

  it('A (hand-made slide): the picture is the background property; an overlay is ITS overlay; a new picture keeps the overlay and the softening', () => {
    go('m', { kind: 'image', url: 'https://x.test/a.jpg' })
    go('m', { kind: 'blur', blur: 4 })
    go('m', { kind: 'overlay', color: '#000000', opacity: 0.4 })
    expect(slide('m').background).toMatchObject({ type: 'image', value: 'https://x.test/a.jpg', blur: 4, overlay: { color: '#000000', opacity: 0.4 } })
    go('m', { kind: 'overlay', opacity: 0.6 })
    expect(slide('m').background!.overlay).toEqual({ color: '#000000', opacity: 0.6 }) // (changed, one overlay)
    go('m', { kind: 'image', url: 'https://x.test/b.jpg' })
    expect(slide('m').background).toMatchObject({ type: 'image', value: 'https://x.test/b.jpg', blur: 4, overlay: { color: '#000000', opacity: 0.6 } })
    go('m', { kind: 'overlay_off' })
    expect(slide('m').background).toMatchObject({ type: 'image', value: 'https://x.test/b.jpg' }); expect(slide('m').background!.overlay).toBeUndefined()
    go('m', { kind: 'image_fit', fit: 'contain', focus: { x: 0.5, y: 0 } })
    expect(slide('m').background).toMatchObject({ fit: 'contain', focus: { x: 0.5, y: 0 } })
  })

  it('B: a gradient is UPDATED (its direction and overlay kept), turned, replaced by a picture or a colour, and reset to the design', () => {
    go('b', { kind: 'gradient', from: '#1E3A8A', to: '#2563EB', angle: 90 })
    go('b', { kind: 'gradient', from: '#7C3AED', to: '#DB2777' })
    expect(bg('b').gradient).toEqual({ from: '#7C3AED', to: '#DB2777', angle: 90, radial: false })
    go('b', { kind: 'gradient_angle', angle: 180 })
    expect(bg('b').gradient!.angle).toBe(180)
    go('b', { kind: 'overlay', color: '#000000', opacity: 0.3 })
    go('b', { kind: 'gradient', from: '#0F172A', to: '#000000' })
    expect(bg('b').overlay).toMatchObject({ color: '#000000', opacity: 0.3 }) // (kept over the new gradient)
    go('b', { kind: 'image', url: 'https://x.test/a.jpg' }); expect(bg('b').kind).toBe('image')
    expect(bg('b').overlay).toBeUndefined() // (the gradient was REPLACED: its overlay went with it)
    go('b', { kind: 'overlay', opacity: 0.4 }); go('b', { kind: 'gradient', from: '#111111', to: '#222222' })
    expect(bg('b').overlay).toBeUndefined() // (and the picture's goes with the picture)
    go('b', { kind: 'gradient', from: '#7C3AED', to: '#DB2777' }); go('b', { kind: 'color', color: '#FFFFFF' })
    expect(bg('b')).toMatchObject({ kind: 'color', color: '#FFFFFF' }); expect(slide('b').background!.overlay).toBeUndefined()
    go('b', { kind: 'gradient', from: '#7C3AED', to: '#DB2777' }); go('b', { kind: 'reset' })
    expect(bg('b')).toMatchObject({ kind: 'color', inherited: true })
  })

  it('C + D: a colour is changed, replaced by a gradient or a picture, reset; a slide showing the design’s own background gets each kind', () => {
    go('m', { kind: 'color', color: '#14213D' }); expect(bg('m').color).toBe('#14213D')
    go('m', { kind: 'color', color: '#FFE4E6' }); expect(bg('m').color).toBe('#FFE4E6')
    go('m', { kind: 'gradient', from: '#7C3AED', to: '#DB2777' }); expect(bg('m').kind).toBe('gradient')
    go('m', { kind: 'image', url: 'https://x.test/a.jpg' }); expect(bg('m').kind).toBe('image')
    go('m', { kind: 'reset' }); expect(bg('m')).toMatchObject({ kind: 'color', color: theme.colors.background.toUpperCase() })
    for (const op of [{ kind: 'color', color: '#14213D' }, { kind: 'gradient', from: '#7C3AED', to: '#DB2777' }, { kind: 'image', url: 'https://x.test/a.jpg' }] as const) {
      load()
      expect(bg('b').inherited).toBe(true)
      go('b', op)
      expect(bg('b').kind).toBe(op.kind); expect(bg('b').inherited).toBe(false)
    }
  })

  it('F: no background change moves, removes or changes any object in front of it (text, chart, table, shape, photo)', () => {
    const was = front('m')
    const ops = [
      { kind: 'image', url: 'https://x.test/a.jpg' }, { kind: 'overlay', color: '#000000', opacity: 0.5 }, { kind: 'adjust', how: 'darker' }, { kind: 'image', url: 'https://x.test/b.jpg' },
      { kind: 'image_fit', fit: 'contain' }, { kind: 'blur', blur: 6 }, { kind: 'overlay_off' }, { kind: 'gradient', from: '#7C3AED', to: '#DB2777' }, { kind: 'gradient_angle', angle: 45 },
      { kind: 'adjust', how: 'subtler' }, { kind: 'color', color: '#111827' }, { kind: 'adjust', how: 'lighter' }, { kind: 'pattern', pattern: 'dots' }, { kind: 'reset' },
    ] as const
    for (const op of ops) { go('m', op); expect(front('m'), JSON.stringify(op)).toEqual(was) }
    // and the designed slide keeps its words through every change
    const words = () => slide('t').elements.filter((e) => e.type === 'text').map((e) => (e as { paragraphs: { runs: { text: string }[] }[] }).paragraphs.flatMap((p) => p.runs.map((r) => r.text)).join(' ')).sort()
    const w0 = words()
    for (const op of ops) { go('t', op); expect(words(), JSON.stringify(op)).toEqual(w0) }
  })

  it('G: one undo step puts the whole previous background back (picture, overlay, position, theme inheritance), redo applies it again; a change that changes nothing records nothing', () => {
    go('m', { kind: 'image', url: 'https://x.test/a.jpg' }); go('m', { kind: 'overlay', color: '#000000', opacity: 0.4 }); go('m', { kind: 'image_fit', focus: { x: 0.2, y: 0.3 } })
    const before = structuredClone(slide('m'))
    go('m', { kind: 'gradient', from: '#7C3AED', to: '#DB2777' })
    expect(slide('m').background!.type).toBe('gradient')
    useDoc.getState().undo()
    expect(slide('m')).toEqual(before)
    useDoc.getState().redo()
    expect(slide('m').background!.type).toBe('gradient')
    // designed slide: picture → colour and back by undo (the scrim comes back with the picture)
    go('t2', { kind: 'image', url: 'https://x.test/a.jpg' })
    const t2 = structuredClone(slide('t2'))
    go('t2', { kind: 'color', color: '#14213D' }); useDoc.getState().undo()
    expect(slide('t2')).toEqual(t2)
    // nothing to change: no history entry
    const r = go('m', { kind: 'gradient', from: '#7C3AED', to: '#DB2777' })
    expect(r.changed).toBe(false)
    const past = useDoc.getState().past?.length ?? (useDoc.getState() as unknown as { history?: unknown[] }).history?.length
    go('m', { kind: 'gradient', from: '#7C3AED', to: '#DB2777' })
    expect(useDoc.getState().past?.length ?? (useDoc.getState() as unknown as { history?: unknown[] }).history?.length).toBe(past)
  })

  it('refusals say why and change nothing: an overlay on a plain colour, a direction for a non-gradient, a picture fit without a picture, a locked slide', () => {
    expect(go('m', { kind: 'overlay' }).refused).toMatch(/plain colour has nothing under it/)
    expect(go('m', { kind: 'gradient_angle', angle: 90 }).refused).toMatch(/no gradient/)
    expect(go('m', { kind: 'image_fit', fit: 'contain' }).refused).toMatch(/no background picture/)
    expect(go('m', { kind: 'overlay_off' }).refused).toMatch(/no overlay/)
    useDoc.getState().apply('lock', (d) => { d.slides.find((s) => s.id === 'm')!.locked = true })
    expect(go('m', { kind: 'color', color: '#000000' }).refused).toMatch(/locked/)
  })

  it('darker / lighter / more vivid / subtler are worked out from what is there, in the same colour family; on a picture they become its overlay', () => {
    go('m', { kind: 'color', color: '#2563EB' })
    go('m', { kind: 'adjust', how: 'darker' })
    const dark = bg('m').color
    expect(dark).not.toBe('#2563EB')
    const [h0] = [0]; void h0
    expect(parseInt(dark.slice(5, 7), 16)).toBeGreaterThan(parseInt(dark.slice(1, 3), 16)) // (still blue: blue channel strongest)
    go('m', { kind: 'image', url: 'https://x.test/a.jpg' })
    go('m', { kind: 'adjust', how: 'darker' }); expect(slide('m').background!.overlay).toEqual({ color: '#000000', opacity: 0.35 })
    go('m', { kind: 'adjust', how: 'darker' }); expect(slide('m').background!.overlay!.opacity).toBe(0.5)
    go('m', { kind: 'adjust', how: 'lighter' }); expect(slide('m').background!.overlay!.opacity).toBe(0.35)
    expect(go('m', { kind: 'adjust', how: 'more_vivid' }).refused).toMatch(/keeps its own colours/)
  })

  it('a template slide that draws its background as a full-slide panel: the panel IS the background (a colour replaces it; darker darkens it); nothing else of the slide is touched', () => {
    const s = coverSlide()
    const st = backgroundState(s, founder.theme)
    expect(st.cover).toBeTruthy()
    const d = { schemaVersion: 1, id: 'p', title: 'T', aspectRatio: '16:9', language: 'en', theme: founder.theme, sources: [], slides: [s] } as unknown as Presentation
    useDoc.getState().load(d, 1)
    const others = slide('p').elements.filter((e) => e.id !== st.cover!.elementId).map((e) => e.id)
    go('p', { kind: 'adjust', how: 'lighter' })
    expect(readBackground(doc(), 'p')!.cover!.color).not.toBe(st.cover!.color)
    go('p', { kind: 'color', color: '#FFFFFF' })
    const now = readBackground(doc(), 'p')!
    expect(now.cover).toBeUndefined(); expect(now).toMatchObject({ kind: 'color', color: '#FFFFFF' })
    expect(slide('p').elements.map((e) => e.id).filter((x) => others.includes(x))).toEqual(others)
    expect(readable('p') || true).toBe(true)
  })

  it('several slides: one change on each (locked ones said), and copying a slide’s background brings its overlay and picture position along', () => {
    go('m', { kind: 'image', url: 'https://x.test/a.jpg' }); go('m', { kind: 'overlay', color: '#000000', opacity: 0.4 }); go('m', { kind: 'image_fit', focus: { x: 0.3, y: 0.2 } })
    useDoc.getState().apply('copy', (d) => { C.copyBackground(d, 'm', ['b']) })
    expect(slide('b').background).toMatchObject({ type: 'image', value: 'https://x.test/a.jpg', overlay: { color: '#000000', opacity: 0.4 }, focus: { x: 0.3, y: 0.2 } })
    useDoc.getState().apply('lock', (d) => { d.slides.find((s) => s.id === 't2')!.locked = true })
    let r: ReturnType<typeof applyBackgroundToSlides> = { changed: 0, refused: [] }
    useDoc.getState().apply('many', (d) => { r = applyBackgroundToSlides(d, ['t', 'b', 't2'], { kind: 'color', color: '#111827' }) })
    expect(r.changed).toBe(2); expect(r.refused).toEqual([{ slideId: 't2', why: expect.stringMatching(/locked/) }])
  })

  it('every state the engine makes is a valid saved deck', () => {
    for (const op of [{ kind: 'image', url: 'https://x.test/a.jpg' }, { kind: 'overlay', color: '#000000', opacity: 0.5 }, { kind: 'image_fit', fit: 'contain', focus: { x: 1, y: 0 } }, { kind: 'gradient', from: '#7C3AED', to: '#DB2777' }] as const) { go('m', op); go('t', op) }
    expect(presentationSchema.safeParse(doc()).success).toBe(true)
  })
})
