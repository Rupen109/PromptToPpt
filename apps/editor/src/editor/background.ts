import { backgroundRefusal, backgroundState, hexToHsl, hslToHex, isDark, mix, type BackgroundState } from '@prompttoppt/theme'
import type { BackgroundOp, Presentation, Slide, Theme } from '@prompttoppt/validation'
import * as C from './commands'
import type { D } from './commands'

/**
 * THE BACKGROUND ENGINE: every background change in the editor goes through `applyBackground` (the Background menu, colour pickers, the picture library and uploads, the AI assistant,
 * "use on other slides"). It reads what is behind the slide FIRST (packages/theme background-state.ts) and then:
 *  - REPLACES when the kind changes: a colour or gradient in place of a picture takes the picture and its overlay away (on a designed picture slide the layout is drawn again
 *    without the picture, so its scrim goes too and its text colours are the design's own); a picture in place of a colour or gradient replaces them;
 *  - UPDATES when the kind stays: a new colour, a new gradient (its direction kept unless one is given), a new picture (its overlay and softening kept);
 *  - ADDS on top for effects: an overlay goes over the picture or gradient, never in place of it, and an existing overlay is changed rather than stacked;
 *  - a full-slide panel some designs draw as their background is treated as the background: it is taken away when a new background replaces it.
 * It never touches text, charts, tables, pictures or ornaments. A change that would change nothing changes nothing (no undo step). Each call is one undoable step of its caller.
 * Returns what happened, and why not when it did not (said to the person: "this slide has no background picture to soften").
 */
export interface BackgroundResult { changed: boolean; refused?: string | undefined; note?: string | undefined }

const plainSlide = (s: unknown) => C.plain(s) as Slide

/** what is behind the slide now */
export function readBackground(d: D | Presentation, slideId: string): BackgroundState | null {
  const s = d.slides.find((x) => x.id === slideId)
  return s ? backgroundState(plainSlide(s), C.plain(d.theme) as Theme, d.aspectRatio) : null
}

/** the overlay over a dark or light picture: dark by default (white words read on it), at a strength that keeps a white photo readable under white text */
export const DEFAULT_OVERLAY = { color: '#000000', opacity: 0.45 } as const

export function applyBackground(d: D, slideId: string, op: BackgroundOp): BackgroundResult {
  const s = C.findSlide(d, slideId)
  if (!s) return { changed: false, refused: 'That slide does not exist any more.' }
  if (s.locked) return { changed: false, refused: 'This slide is locked. Unlock it to change its background.' }
  const st = readBackground(d, slideId)!
  const why = backgroundRefusal(st, op)
  if (why) return { changed: false, refused: why }
  // a change that would change nothing records nothing: it is tried on a copy first
  const before = JSON.stringify(plainSlide(s))
  const trial = C.plain(d) as Presentation
  run(trial as D, slideId, op, st)
  const after = trial.slides.find((x) => x.id === slideId)
  if (!after || JSON.stringify(after) === before) return { changed: false }
  run(d, slideId, op, st)
  return { changed: true, ...(noteFor(st, op) ? { note: noteFor(st, op) } : {}) }
}

/** the same change on several slides (one undo step of the caller); returns how many changed and what was refused, slide by slide */
export function applyBackgroundToSlides(d: D, slideIds: readonly string[], op: BackgroundOp): { changed: number; refused: { slideId: string; why: string }[] } {
  let changed = 0
  const refused: { slideId: string; why: string }[] = []
  for (const id of slideIds) {
    const r = applyBackground(d, id, op)
    if (r.changed) changed++
    else if (r.refused) refused.push({ slideId: id, why: r.refused })
  }
  return { changed, refused }
}

function noteFor(st: BackgroundState, op: BackgroundOp): string | undefined {
  if ((op.kind === 'color' || op.kind === 'gradient') && st.kind === 'image') return 'The background picture was replaced.'
  if (op.kind === 'overlay_off' && st.overlay?.source === 'layout') return 'The design’s wash over the picture is off: the words are now read on the picture itself, so they were given colours that read on it.'
  return undefined
}

function run(d: D, slideId: string, op: BackgroundOp, st: BackgroundState): void {
  const s = () => C.findSlide(d, slideId)!
  // the full-slide panel some designs draw as their background IS the background: a new background takes its place
  const dropCover = () => { if (st.cover) C.removeElements(d, slideId, [st.cover.elementId]) }
  // a designed picture slide drawn again without its picture: the picture and the layout's scrim go, its text colours are the design's own again
  const dropDesignedPicture = () => { if (st.designedPicture) C.clearImageBackground(d, slideId) }
  // the overlay the background itself carries (never the layout's scrim, which belongs to its picture layout)
  const ownOverlay = st.overlay?.source === 'background' ? { color: st.overlay.color, opacity: st.overlay.opacity } : undefined
  const keepOverlay = (o: { color: string; opacity: number } | undefined) => { const b = s().background; if (o && b && b.type !== 'color') b.overlay = o; C.makeSlideReadable(d, slideId) }

  switch (op.kind) {
    case 'color': {
      dropCover(); dropDesignedPicture()
      C.setSlideBackground(d, slideId, op.color.toUpperCase()) // (a new colour object: an overlay does not belong on a plain colour)
      return
    }
    case 'gradient': {
      dropCover(); dropDesignedPicture()
      const angle = op.angle ?? (st.kind === 'gradient' ? st.gradient!.angle : 135)
      const radial = op.radial ?? (st.kind === 'gradient' ? st.gradient!.radial : false)
      C.setBackgroundGradient(d, slideId, op.from.toUpperCase(), op.to.toUpperCase(), angle, radial ? 'radial' : 'linear')
      keepOverlay(st.kind === 'gradient' ? ownOverlay : undefined) // (a gradient UPDATED keeps its overlay; one that REPLACES a picture does not take the picture's)
      return
    }
    case 'gradient_angle': {
      const g = st.gradient!
      C.setBackgroundGradient(d, slideId, g.from, g.to, ((Math.round(op.angle) % 360) + 360) % 360, g.radial ? 'radial' : 'linear')
      keepOverlay(ownOverlay)
      return
    }
    case 'image': {
      dropCover()
      const blur = st.kind === 'image' ? st.image!.blur : 0
      C.setBackgroundPicture(d, slideId, op.url)
      const b = s().background
      if (b?.type === 'image') {
        // a NEW picture: shown in full by default, cropped around its middle (unless the request said otherwise); the softening and the overlay of the old one stay
        delete b.fit; delete b.focus
        if (op.fit === 'contain') b.fit = 'contain'
        if (op.focus) b.focus = { x: clamp01(op.focus.x), y: clamp01(op.focus.y) }
        if (blur) b.blur = blur
        if (op.attribution) b.attribution = op.attribution; else delete b.attribution // (a stock photo carries its credit; any other picture has none)
      }
      keepOverlay(st.kind === 'image' ? ownOverlay : undefined) // (a picture UPDATED keeps its overlay; one that REPLACES a gradient does not take the gradient's)
      return
    }
    case 'image_fit': {
      const b = s().background
      if (b?.type !== 'image') return
      if (op.fit) { if (op.fit === 'contain') b.fit = 'contain'; else delete b.fit }
      if (op.focus) { const f = { x: clamp01(op.focus.x), y: clamp01(op.focus.y) }; if (f.x === 0.5 && f.y === 0.5) delete b.focus; else b.focus = f }
      s().ownLook = true
      return
    }
    case 'overlay': {
      const color = (op.color ?? st.overlay?.color ?? DEFAULT_OVERLAY.color).toUpperCase()
      const opacity = round2(clamp(op.opacity ?? st.overlay?.opacity ?? DEFAULT_OVERLAY.opacity, 0.05, 0.95))
      if (st.overlay?.source === 'layout' && st.overlay.elementId) {
        // the layout's scrim is the picture's overlay: it is changed, never stacked under a second one
        // (the scrim is a locked layout layer, so the object command would refuse it: it belongs to the background and only this engine changes it)
        const el = s().elements.find((e) => e.id === st.overlay!.elementId)
        if (el?.type === 'shape') { el.fill = color; el.opacity = opacity }
      } else {
        const b = s().background
        if (!b) return
        b.overlay = { color, opacity }
      }
      s().ownLook = true
      C.makeSlideReadable(d, slideId)
      return
    }
    case 'overlay_off': {
      if (st.overlay?.source === 'layout' && st.overlay.elementId) C.removeElements(d, slideId, [st.overlay.elementId])
      else { const b = s().background; if (b) delete b.overlay }
      s().ownLook = true
      C.makeSlideReadable(d, slideId)
      return
    }
    case 'adjust': return adjust(d, slideId, op.how, st)
    case 'blur': C.setBackgroundBlur(d, slideId, op.blur); return
    case 'pattern': dropCover(); C.setBackgroundPattern(d, slideId, op.pattern, op.size); return
    case 'reset': if (s().ownLook || s().themeOverrides) C.backToDeckBackground(d, slideId); return // (a slide that shows its design's own background already is left as it is)
    case 'copy': copyFrom(d, op.fromSlideId, slideId); return
  }
}

/** darker / lighter / more vivid / subtler, from what is there: a colour or a gradient's colours move in their own colour family; a picture gets (or changes) its overlay */
function adjust(d: D, slideId: string, how: 'darker' | 'lighter' | 'more_vivid' | 'subtler', st: BackgroundState): void {
  const shift = (c: string) => {
    if (how === 'darker') return mix(c, '#000000', 0.22)
    if (how === 'lighter') return mix(c, '#FFFFFF', 0.25)
    const [h, sat, l] = hexToHsl(c)
    return how === 'more_vivid' ? hslToHex(h, Math.min(1, sat + 0.2), l) : hslToHex(h, Math.max(0, sat - 0.25), Math.min(0.97, l + (1 - l) * 0.2))
  }
  if (st.cover) { const el = C.findSlide(d, slideId)?.elements.find((e) => e.id === st.cover!.elementId); if (el?.type === 'shape') el.fill = shift(st.cover.color); C.makeSlideReadable(d, slideId); return }
  if (st.kind === 'color') return void run(d, slideId, { kind: 'color', color: shift(st.color) }, st)
  if (st.kind === 'gradient') return void run(d, slideId, { kind: 'gradient', from: shift(st.gradient!.from), to: shift(st.gradient!.to) }, st)
  // a picture: darker = a dark overlay (stronger if there is one); lighter = a lighter or weaker dark overlay, or a light one; subtler = a soft wash in the deck's background colour
  const o = st.overlay
  const darkOverlay = o && isDark(o.color)
  let next: { color: string; opacity: number } | null
  if (how === 'darker') next = darkOverlay ? { color: o.color, opacity: o.opacity + 0.15 } : { color: '#000000', opacity: 0.35 }
  else if (how === 'lighter') next = darkOverlay ? (o.opacity - 0.15 < 0.08 ? null : { color: o.color, opacity: o.opacity - 0.15 }) : { color: '#FFFFFF', opacity: (o?.opacity ?? 0.2) + 0.15 }
  else next = { color: st.color, opacity: Math.max(o?.opacity ?? 0, 0.3) + (o ? 0.1 : 0) }
  run(d, slideId, next ? { kind: 'overlay', color: next.color, opacity: Math.min(0.9, next.opacity) } : { kind: 'overlay_off' }, st)
}

/** another slide's background, exactly as it is (its overlay, picture position and softening included), through the same rules */
function copyFrom(d: D, fromSlideId: string, toSlideId: string): void {
  const from = C.findSlide(d, fromSlideId)
  if (!from || fromSlideId === toSlideId) return
  const src = readBackground(d, fromSlideId)!
  const st = readBackground(d, toSlideId)!
  if (!from.ownLook || !from.background) { if (C.findSlide(d, toSlideId)?.ownLook) run(d, toSlideId, { kind: 'reset' }, st); return } // (the source shows the design's own background: so does this one)
  if (src.kind === 'color') { run(d, toSlideId, { kind: 'color', color: src.color }, st); if (src.pattern) C.setBackgroundPattern(d, toSlideId, src.pattern as never, from.background.type === 'color' ? from.background.pattern?.size : undefined) }
  else if (src.kind === 'gradient') run(d, toSlideId, { kind: 'gradient', from: src.gradient!.from, to: src.gradient!.to, angle: src.gradient!.angle, radial: src.gradient!.radial }, st)
  else {
    run(d, toSlideId, { kind: 'image', url: src.image!.url, fit: src.image!.fit, focus: src.image!.focus }, st)
    if (src.image!.blur) C.setBackgroundBlur(d, toSlideId, src.image!.blur)
  }
  if (src.overlay) {
    const now = readBackground(d, toSlideId)!
    if (now.kind !== 'color') run(d, toSlideId, { kind: 'overlay', color: src.overlay.color, opacity: src.overlay.opacity }, now)
  }
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const clamp01 = (v: number) => clamp(v, 0, 1)
const round2 = (v: number) => Math.round(v * 100) / 100
