import { contrastRatio, mix, readableOn } from '../color'
import type { SlideElement, TextElement } from '@prompttoppt/validation'
import { pal, type Ctx } from './primitives'

/**
 * Colours that are safe to draw with, shared by the compositions (variants.ts, families.ts).
 *  · `strong` / `strong2`: brand colours that read clearly on the slide body (4.5:1, so a design's soft ornaments under them never make them faint), else the text colour.
 *  · `solid`: a fill text can sit on — darkened (or, on a dark fill, lightened) a little until white or near-black text on it reads at 4.5:1.
 *  · `inkOn`: the readable text colour on a given fill, from the design's own colours first.
 */
const strongs = (c: Ctx) => [pal(c).accent, pal(c).primary, pal(c).secondary].filter((x) => contrastRatio(x, c.bodyBg) >= 4.5)
export const strong = (c: Ctx) => strongs(c)[0] ?? pal(c).textPrimary
export const strong2 = (c: Ctx) => strongs(c)[1] ?? strong(c)
export function solid(fill: string): string {
  let f = fill
  const ok = (x: string) => contrastRatio('#FFFFFF', x) >= 4.5 || contrastRatio('#0B0F1A', x) >= 4.5
  const towards = contrastRatio('#FFFFFF', fill) >= contrastRatio('#0B0F1A', fill) ? '#000000' : '#FFFFFF'
  for (let t = 0; t < 10 && !ok(f); t++) f = mix(f, towards, 0.1)
  return f
}
export const inkOn = (c: Ctx, fill: string, need = 4.5) => readableOn(fill, [pal(c).textPrimary, pal(c).background, '#FFFFFF', '#0B0F1A'], need)
/** an accent that reads on a given fill (for small labels on panels and boxes) */
export const accentOn = (c: Ctx, fill: string) => readableOn(fill, [pal(c).accent, pal(c).primary, pal(c).secondary, pal(c).textPrimary, '#FFFFFF', '#0B0F1A'], 4.5)
/** the darkest "ink" panel of a design: near-black on a light design, the primary on a dark one */
export const inkPanel = (c: Ctx) => solid(contrastRatio(pal(c).background, '#FFFFFF') < 3 ? pal(c).textPrimary : pal(c).primary)

/**
 * The colour really behind a box on the slide being drawn: the slide body under every filled shape whose box holds the centre (panels, cards, a design's large soft ornaments),
 * blended through their opacity, in drawing order — the same rule the readability check uses (validate.ts effectiveBackground).
 */
const SHAPES_BEHIND = new Set(['rect', 'ellipse', 'chevron', 'triangle', 'polygon'])
export function bgAt(c: Ctx, x: number, y: number, w: number, h: number, below = Infinity): string {
  const cx = x + w / 2, cy = y + h / 2
  const hexOf = (f: string) => (f.startsWith('#') ? f : ((pal(c) as unknown as Record<string, string>)[f === 'text' ? 'textPrimary' : f] ?? c.bodyBg))
  let bg = c.bodyBg
  const under = c.els
    .filter((e): e is Extract<SlideElement, { type: 'shape' }> => e.type === 'shape' && e.fill !== 'none' && SHAPES_BEHIND.has(e.shape) && e.zIndex < below)
    .filter((e) => !(e.decorative && (Math.min(e.width, e.height) < 8 || e.width * e.height < 90_000)))
    .filter((e) => cx >= e.x && cx <= e.x + e.width && cy >= e.y && cy <= e.y + e.height)
    .sort((a, b) => a.zIndex - b.zIndex)
  for (const s of under) bg = mix(bg, s.gradient ? mix(s.gradient.from, s.gradient.to, 0.5) : hexOf(s.fill as string), s.opacity)
  return bg
}
/** Makes a text element readable where it actually sits: if its colour does not reach the size's contrast on the colour behind it, the nearest readable colour is used. */
export function legible<E extends TextElement>(c: Ctx, el: E): E {
  const bg = bgAt(c, el.x, el.y, el.width, el.height, el.zIndex)
  const hex = el.color.startsWith('#') ? el.color : ((pal(c) as unknown as Record<string, string>)[el.color] ?? pal(c).textPrimary)
  const need = el.fontSize >= 32 || ((el.weight ?? 400) >= 700 && el.fontSize >= 24) ? 3 : 4.5
  if (contrastRatio(hex, bg) < need) el.color = readableOn(bg, [hex, pal(c).textPrimary, pal(c).textSecondary, '#FFFFFF', '#0B0F1A'], need)
  return el
}
