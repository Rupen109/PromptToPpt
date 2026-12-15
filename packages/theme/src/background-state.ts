import { CANVAS, type AspectRatio, type BackgroundOp, type Slide, type Theme } from '@prompttoppt/validation'
import { luminance } from './color'
import { slideTheme } from './slide-theme'
import { IMAGE_BG_LAYOUTS } from './layout/photo'

/**
 * WHAT IS BEHIND A SLIDE, read from the slide as it is (one reader for the editor's background engine, the assistant's understanding and the check of its answers).
 *
 * A slide's background is not only `slide.background`. A designed slide with a picture behind it also carries the layout's SCRIM (a full-slide, see-through shape in the design's
 * ground colour that keeps its text readable): that is the picture's overlay. And a few designs draw their background as a full-slide SHAPE at the very back (a dark panel the size of
 * the slide): changing `slide.background` under it would change nothing anyone can see. Both are told apart here from ordinary objects, so a background change replaces the right
 * thing and never touches text, charts, tables, pictures or ornaments.
 */
export type BackgroundKind = 'color' | 'gradient' | 'image'
export interface BackgroundState {
  kind: BackgroundKind
  /** the colour shown (a colour background; for a gradient its first colour; for a picture the colour behind it while it loads) */
  color: string
  gradient?: { from: string; to: string; angle: number; radial: boolean } | undefined
  image?: { url: string; blur: number; fit: 'cover' | 'contain'; focus: { x: number; y: number } } | undefined
  pattern?: string | undefined
  /** the overlay over a picture or gradient: the slide's own (background.overlay) or the designed layout's scrim (an element) */
  overlay?: { color: string; opacity: number; source: 'background' | 'layout'; elementId?: string | undefined } | undefined
  /** a full-slide shape at the back that IS the visible background (some designs draw it so) */
  cover?: { elementId: string; color: string } | undefined
  /** the slide shows the deck's own background (its design), not one chosen for this slide */
  inherited: boolean
  /** a designed slide on its picture layout (title, section, thank-you, quote, big number with the picture composition) */
  designedPicture: boolean
}

const hex6 = (v: string | undefined) => (v && /^#[0-9a-f]{6}$/i.test(v) ? v.toUpperCase() : undefined)

/** is the element the size of the whole slide (within a few units)? */
export function coversSlide(el: { x: number; y: number; width: number; height: number; rotation?: number }, aspect: AspectRatio): boolean {
  const { width: W, height: H } = CANVAS[aspect]
  return (el.rotation ?? 0) === 0 && el.x <= 4 && el.y <= 4 && el.x + el.width >= W - 4 && el.y + el.height >= H - 4
}

export function backgroundState(slide: Slide, theme: Theme, aspect: AspectRatio = '16:9'): BackgroundState {
  const b = slide.background
  const colors = slideTheme(theme, slide).colors
  const designedPicture = b?.type === 'image' && !slide.manual && !!slide.content && (IMAGE_BG_LAYOUTS as readonly string[]).includes(slide.layoutId)
  const back = [...slide.elements].sort((x, y) => x.zIndex - y.zIndex)
  // the layout's scrim: a decorative full-slide shape, see-through, over a designed picture background
  const scrim = designedPicture ? back.find((e) => e.type === 'shape' && e.decorative && coversSlide(e, aspect) && e.opacity < 1 && e.opacity > 0) : undefined
  // a full-slide, opaque, plain shape at the very back (nothing behind it but the slide): it is what people see as the background
  const first = back[0]
  const cover = first && first.type === 'shape' && first.shape === 'rect' && first.opacity >= 0.98 && !first.gradient && !first.hidden && coversSlide(first, aspect) && hex6(String(first.fill)) ? { elementId: first.id, color: hex6(String(first.fill))! } : undefined
  const overlay = b?.overlay ? { color: b.overlay.color.toUpperCase(), opacity: b.overlay.opacity, source: 'background' as const }
    : scrim && scrim.type === 'shape' ? { color: (hex6(String(scrim.fill)) ?? colors.background).toUpperCase(), opacity: scrim.opacity, source: 'layout' as const, elementId: scrim.id } : undefined
  const base = { inherited: !slide.ownLook, designedPicture, ...(overlay ? { overlay } : {}), ...(cover ? { cover } : {}) }
  if (b?.type === 'image') {
    return { kind: 'image', color: colors.background, image: { url: b.value, blur: b.blur ?? 0, fit: b.fit ?? 'cover', focus: b.focus ?? { x: 0.5, y: 0.5 } }, ...base }
  }
  if (b?.type === 'gradient' && b.gradient) {
    return { kind: 'gradient', color: b.gradient.from.toUpperCase(), gradient: { from: b.gradient.from.toUpperCase(), to: b.gradient.to.toUpperCase(), angle: b.gradient.angle ?? 135, radial: b.gradient.kind === 'radial' }, ...base }
  }
  return { kind: 'color', color: (hex6(b?.value) ?? colors.background).toUpperCase(), ...(b?.type === 'color' && b.pattern ? { pattern: b.pattern.kind } : {}), ...base }
}

/** one line for people and for the assistant: "a picture (soft blur) with a dark overlay at 45%", "a gradient #7C3AED → #2563EB at 135°", "#14213D" */
export function describeBackground(s: BackgroundState): string {
  const ov = s.overlay ? ` with a ${s.overlay.color} overlay at ${Math.round(s.overlay.opacity * 100)}%` : ''
  if (s.cover) return `a full-slide ${s.cover.color} panel${ov}`
  if (s.kind === 'image') return `a picture${s.image!.blur ? ' (softened)' : ''}${s.image!.fit === 'contain' ? ' shown whole' : ''}${ov}`
  if (s.kind === 'gradient') return `a ${s.gradient!.radial ? 'radial ' : ''}gradient ${s.gradient!.from} → ${s.gradient!.to}${s.gradient!.radial ? '' : ` at ${s.gradient!.angle}°`}${ov}`
  return `${s.color}${s.pattern ? ` with a ${s.pattern} pattern` : ''}${s.inherited ? ' (the design’s own)' : ''}${ov}`
}

const HEX = /^#[0-9a-f]{6}$/i

/**
 * Why a background change cannot be made on a slide as it is (null = it can). One rule for the editor's engine (it refuses), the assistant (it says so before promising anything)
 * and the menus (they grey the control out).
 */
export function backgroundRefusal(st: BackgroundState, op: BackgroundOp): string | null {
  switch (op.kind) {
    case 'color': return HEX.test(op.color) ? null : 'That is not a colour I can use.'
    case 'gradient': return HEX.test(op.from) && HEX.test(op.to) ? null : 'A gradient needs two colours.'
    case 'gradient_angle': return st.kind === 'gradient' && !st.cover ? null : 'This slide has no gradient background to turn.'
    case 'image': return /^https?:\/\//i.test(op.url) ? null : 'That picture cannot be used as a background.'
    case 'image_fit': case 'blur': return st.kind === 'image' ? null : 'This slide has no background picture.'
    case 'overlay': return st.kind === 'color' && !st.cover ? 'A plain colour has nothing under it to cover: choose a darker or lighter colour instead, or put a picture behind the slide first.' : op.color && !HEX.test(op.color) ? 'That is not a colour I can use.' : null
    case 'overlay_off': return st.overlay ? null : 'This background has no overlay to take off.'
    case 'adjust': return op.how === 'more_vivid' && st.kind === 'image' ? 'A picture keeps its own colours: I can make it darker or lighter (with an overlay), or soften it.' : null
    default: return null
  }
}

/** how light the background looks, 0 (black) to 1 (white): its colour, a gradient's two colours, a panel; a picture counts as mid-grey under its overlay */
export function backgroundTone(st: BackgroundState): number {
  const base = st.cover ? luminance(st.cover.color) : st.kind === 'gradient' && st.gradient ? (luminance(st.gradient.from) + luminance(st.gradient.to)) / 2 : st.kind === 'image' ? 0.5 : luminance(st.color)
  return st.overlay ? base * (1 - st.overlay.opacity) + luminance(st.overlay.color) * st.overlay.opacity : base
}

/** a fingerprint of what is seen behind the slide (to tell "changed" from "the same") */
export const backgroundPrint = (st: BackgroundState): string => JSON.stringify([st.kind, st.color, st.gradient ?? null, st.image ?? null, st.pattern ?? null, st.overlay ? [st.overlay.color, st.overlay.opacity] : null, st.cover?.color ?? null])

/**
 * Does the slide's background now show what the change asked for? (the check of an assistant answer, on the deck after it was applied). `was` is the background before, needed for
 * the changes that are relative ("darker"): those hold when the background moved the asked way.
 */
export function backgroundOpHolds(st: BackgroundState, op: BackgroundOp, was?: { tone: number; print: string } | undefined): boolean {
  const near = (a: number, b: number) => Math.abs(a - b) < 0.011
  switch (op.kind) {
    case 'color': return st.kind === 'color' && !st.cover && st.color === op.color.toUpperCase()
    case 'gradient': return st.kind === 'gradient' && !st.cover && st.gradient?.from === op.from.toUpperCase() && st.gradient.to === op.to.toUpperCase() && (op.angle === undefined || st.gradient.angle === op.angle) && (op.radial === undefined || st.gradient.radial === op.radial)
    case 'gradient_angle': return st.kind === 'gradient' && st.gradient?.angle === op.angle
    case 'image': return st.kind === 'image' && st.image?.url === op.url
    case 'image_fit': return st.kind === 'image' && (!op.fit || st.image!.fit === op.fit) && (!op.focus || (near(st.image!.focus.x, op.focus.x) && near(st.image!.focus.y, op.focus.y)))
    case 'overlay': return !!st.overlay && (!op.color || st.overlay.color === op.color.toUpperCase()) && (op.opacity === undefined || near(st.overlay.opacity, op.opacity))
    case 'overlay_off': return !st.overlay
    case 'blur': return st.kind === 'image' && near(st.image!.blur, op.blur)
    case 'pattern': return st.kind === 'color' && (st.pattern ?? null) === op.pattern
    case 'reset': return st.inherited
    case 'adjust': {
      if (!was) return false
      const t = backgroundTone(st)
      return op.how === 'darker' ? t < was.tone - 0.005 : op.how === 'lighter' ? t > was.tone + 0.005 : backgroundPrint(st) !== was.print
    }
    case 'copy': return true // (checked as a copy by its own expectation)
  }
}

/**
 * Whether a slide KEEPS its own plain background colour when the deck's colours change (the editor's applyThemeObject, apps/editor commands.ts): a designed slide is drawn again in
 * the new design unless the person gave it its own look; a hand-made slide's background follows the new palette when it is one of the deck's own colours. Only the slides this
 * says may be named as "keeping their own background" (R14, 2026-12-15: every slide was said to keep its colour, and every slide turned white).
 */
export function keepsOwnBackground(s: Slide, theme: Theme): boolean {
  if (s.background?.type !== 'color') return false
  if (!s.manual && s.content && !s.ownLook) return false
  const v = s.background.value.toLowerCase()
  return !Object.values(theme.colors).some((c) => c.toLowerCase() === v)
}
