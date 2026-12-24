import type { Draft } from 'immer'
import type { Slide } from '@prompttoppt/validation'
import type { D } from './draft'

export function addSlideAt(d: D, index: number, slide: Slide) {
  d.slides.splice(Math.max(0, Math.min(index, d.slides.length)), 0, slide as Draft<Slide>)
}

/**
 * Why this slide cannot be deleted, or null: a deck always keeps at least one slide, and a locked slide is never deleted (unlock it first). Locking keeps a slide's
 * content and its existence; its place in the deck can still change (moving, and the assistant's reordering), and a copy of it can be made (the copy is unlocked).
 */
export function cannotDeleteSlide(d: { slides: readonly { id: string; locked?: boolean | undefined }[] }, slideId: string): string | null {
  const s = d.slides.find((x) => x.id === slideId)
  if (!s) return null
  if (s.locked) return 'This slide is locked. Unlock it first to delete it.'
  if (d.slides.length <= 1) return 'A presentation keeps at least one slide.'
  return null
}

export function deleteSlide(d: D, slideId: string) {
  const i = d.slides.findIndex((s) => s.id === slideId)
  if (i < 0 || cannotDeleteSlide(d, slideId)) return
  d.slides.splice(i, 1)
}

export function moveSlide(d: D, from: number, to: number) {
  if (from === to || from < 0 || from >= d.slides.length) return
  const [s] = d.slides.splice(from, 1)
  d.slides.splice(Math.max(0, Math.min(to, d.slides.length)), 0, s!)
}
