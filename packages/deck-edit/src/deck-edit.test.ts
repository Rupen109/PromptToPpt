import { produce } from 'immer'
import { describe, expect, it } from 'vitest'
import { SAMPLES, designById, templateSlides } from '@prompttoppt/theme'
import { SCHEMA_VERSION, presentationSchema, type Presentation, type SlideContent } from '@prompttoppt/validation'
import { addDesignedSlide, applyThemeObject, cannotDeleteSlide, deleteSlide, moveSlide, replaceContent, slidePhoto } from './index'

const CREDIT = { source: 'Unsplash: A. Person', license: 'Unsplash License', url: 'https://unsplash.com/photos/x' }
const PHOTO = { src: 'https://images.unsplash.com/photo-1', alt: 'A roof', attribution: CREDIT }
const PHOTO_DESIGN = 'pitch-bento-pitch'
const deck = (id = PHOTO_DESIGN): Presentation => {
  let n = 0
  const t = templateSlides(id, '16:9', () => `e${++n}`, 'https://x.example')!
  return presentationSchema.parse({ schemaVersion: SCHEMA_VERSION, id: 'd', title: 'T', aspectRatio: '16:9', language: 'en', theme: t.theme, sources: [], slides: t.slides.slice(0, 5).map((s, i) => ({ id: `s${i}`, locked: false, validation: { status: 'pending', issues: [] }, ...s })) })
}
const sample = (layout: SlideContent['layout']) => SAMPLES.find((s) => s.layout === layout)! as SlideContent
const picturesOf = (d: Presentation, i: number) => d.slides[i]!.elements.flatMap((e) => (e.type === 'image' && !e.decorative ? [e] : []))

describe('a deck changed on the server is the deck the editor would have made', () => {
  it('new words are drawn on the slide; the other slides are the very same objects', () => {
    const was = deck()
    const now = produce(was, (d) => replaceContent(d, 's1', { ...sample('process') }, true))
    expect(now.slides[1]!.layoutId).toBe('process')
    expect(now.slides[1]!.id).toBe('s1')
    expect(now.slides.filter((s, i) => s !== was.slides[i])).toHaveLength(1)
    expect(presentationSchema.safeParse(now).success).toBe(true)
  })
  it('a photo keeps its photographer\'s credit when its slide is drawn again: new words, a new design', () => {
    const withPhoto = produce(deck(), (d) => addDesignedSlide(d, 5, sample('thank-you'), 'new', PHOTO))
    const i = withPhoto.slides.findIndex((s) => s.id === 'new')
    expect(picturesOf(withPhoto, i)[0]).toMatchObject({ src: PHOTO.src, attribution: CREDIT })
    const reworded = produce(withPhoto, (d) => replaceContent(d, 'new', { ...sample('thank-you'), title: 'Bye' } as SlideContent))
    expect(slidePhoto(reworded.slides[i]!)).toEqual(PHOTO)
    const other = produce(reworded, (d) => applyThemeObject(d, designById('strategy-bullseye')!.theme))
    expect(other.theme.id).not.toBe(withPhoto.theme.id)
    expect(slidePhoto(other.slides[i]!)).toEqual(PHOTO)
  })
  it('a new picture given with the words takes the old one\'s place', () => {
    const d0 = produce(deck(), (d) => addDesignedSlide(d, 5, sample('thank-you'), 'new', PHOTO))
    const d1 = produce(d0, (d) => replaceContent(d, 'new', sample('thank-you'), false, { src: 'https://images.unsplash.com/photo-2', alt: 'B' }))
    expect(slidePhoto(d1.slides.at(-1)!)?.src).toBe('https://images.unsplash.com/photo-2')
  })
  it('bullet slides added one after another differ in look, like the slides of a new deck', () => {
    const now = produce(deck(), (d) => { for (const id of ['a', 'b']) addDesignedSlide(d, d.slides.length, sample('title-body'), id) })
    const shape = (id: string) => now.slides.find((s) => s.id === id)!.elements.map((e) => `${e.type}:${Math.round(e.x)},${Math.round(e.y)}`).join()
    expect(shape('a')).not.toBe(shape('b'))
  })
  it('a locked slide and the last slide stay', () => {
    const now = produce(deck(), (d) => { d.slides[0]!.locked = true; deleteSlide(d, 's0'); replaceContent(d, 's0', sample('process'), true); moveSlide(d, 0, 2); for (const id of ['s1', 's2', 's3', 's4']) deleteSlide(d, id) })
    expect(now.slides.map((s) => s.id)).toEqual(['s0'])
    expect(now.slides[0]!.layoutId).not.toBe('process')
    expect(cannotDeleteSlide(now, 's0')).toContain('locked')
  })
})
