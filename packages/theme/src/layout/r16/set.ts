import type { SlideContent } from '@prompttoppt/validation'
import type { Ctx } from '../primitives'
import type { Cover, R5Set } from '../r5/kit'

/** every slide type a template draws besides its cover */
export type Drawn = Exclude<SlideContent['layout'], 'title' | 'section-divider' | 'thank-you' | 'morph' | 'morph-template'>
type Draw<L extends Drawn> = (c: Ctx, s: Extract<SlideContent, { layout: L }>) => void
/** a landscape page (16:9 and 4:3 both print); on a portrait or square canvas the slide type's default is drawn under the same frame */
const landscape = (c: Ctx) => c.W > c.H * 1.2
/** One classic template's set. It owns EVERY slide type, so nothing from the shared pool (rings, tilted cards) can appear in a sober deck. A composition is named `<prefix>-<slide type>`. */
export function classicSet(prefix: string, draw: { [L in Drawn]: Draw<L> }, cover: (c: Ctx, s: Cover & { layout?: string }) => void): R5Set {
  const own = (l: string) => l === 'big-number' || l === 'quote'
  return {
    variants: Object.fromEntries(Object.entries(draw).map(([l, d]) => [l, { [`${prefix}-${l}`]: { draw: d, fits: landscape, ...(own(l) ? { own: true } : {}) } }])) as R5Set['variants'],
    covers: { [`${prefix}-cover`]: { draw: cover, fits: landscape } },
  }
}
