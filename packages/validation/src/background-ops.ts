/**
 * ONE background change, as every part of SlidesDone asks for it: the Background menu, the colour pickers, the picture library, an upload, the AI assistant, copying to other slides.
 * The editor's background engine (apps/editor/src/editor/background.ts) reads what is behind the slide first and then replaces, updates or adds: a colour replaces a picture (and its
 * overlay), a new picture replaces the old one and keeps the overlay, an overlay is added over the picture and never replaces it, "reset" goes back to the design's own background.
 */
import type { PhotoCredit } from './presentation'
export const BACKGROUND_ADJUST = ['darker', 'lighter', 'more_vivid', 'subtler'] as const
export type BackgroundAdjust = (typeof BACKGROUND_ADJUST)[number]
export type BackgroundPatternKind = 'dots' | 'grid' | 'lines' | 'diagonal'

export type BackgroundOp =
  /** a plain colour (replaces a picture or a gradient, and their overlay) */
  | { kind: 'color'; color: string }
  /** a two-colour gradient; an existing gradient keeps its direction when no angle is given */
  | { kind: 'gradient'; from: string; to: string; angle?: number | undefined; radial?: boolean | undefined }
  /** the direction of the existing gradient */
  | { kind: 'gradient_angle'; angle: number }
  /** a picture behind the slide (sets it, or replaces the picture there; the overlay and softening stay) */
  | { kind: 'image'; url: string; fit?: 'cover' | 'contain' | undefined; focus?: { x: number; y: number } | undefined; /** the credit of a stock photo (Unsplash terms: shown wherever the photo is) */ attribution?: PhotoCredit | undefined }
  /** how the background picture fills the slide and which part of it stays in view */
  | { kind: 'image_fit'; fit?: 'cover' | 'contain' | undefined; focus?: { x: number; y: number } | undefined }
  /** add or change the overlay over a picture or gradient (the background under it stays) */
  | { kind: 'overlay'; color?: string | undefined; opacity?: number | undefined }
  /** take the overlay off (the background under it stays) */
  | { kind: 'overlay_off' }
  /** darker, lighter, more vivid or subtler, worked out from the background that is there */
  | { kind: 'adjust'; how: BackgroundAdjust }
  /** soften the background picture (canvas units; 0 = sharp) */
  | { kind: 'blur'; blur: number }
  /** a pattern over the background colour (null = none) */
  | { kind: 'pattern'; pattern: BackgroundPatternKind | null; size?: number | undefined }
  /** back to the design's own background for this slide (a picture, a colour or gradient chosen for it, and their overlay are taken off) */
  | { kind: 'reset' }
  /** the background of another slide, exactly as it is */
  | { kind: 'copy'; fromSlideId: string }

export type BackgroundOpKind = BackgroundOp['kind']
/** the ops that put a new background in place of the one there (a full-slide panel drawn as the background goes with it) */
export const REPLACING_OPS: readonly BackgroundOpKind[] = ['color', 'gradient', 'image']
