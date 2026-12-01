/**
 * Everything a round-5 composition needs, in one import (docs/TEMPLATE_REDESIGN_PLAN.md "Round 5"): the building blocks of the signature compositions (signatures.ts), the family helpers
 * (families.ts), the primitives, the ink helpers and the picture kit.
 */
export { chartEl, tableEl, tableH, num, maxCells, seriesStats, T, tint, fmt, withUnit, lineRule, wide, k, W } from '../signatures'
export { COVERS, box, contentImage, kick, n2, panelTitle, text, type Cover } from '../families'
export { hairline, initialsOf, inner, stepFill, wideCtx } from '../content'
export { header } from '../header'
export { accentOn, inkOn, inkPanel, solid, strong, strong2 } from '../ink'
export { picture } from '../photoKit'
export { emphasised, hug, onBg, pal, para, shape, textNeed, type Ctx } from '../primitives'
export { contrastRatio, mix } from '../../color'
import type { Ctx } from '../primitives'
import type { SlideContent } from '@prompttoppt/validation'
import type { Cover } from '../families'

/** a composition a design can name for a slide type (the same shape as every other variant: layout/variants.ts) */
export type R5Variant = { draw: (c: Ctx, s: never) => void; fits?: (c: Ctx, s: never) => boolean; own?: boolean }
/** one category's round-5 set: compositions by slide type and name, and covers by name */
export interface R5Set {
  variants: Partial<Record<Exclude<SlideContent['layout'], 'title' | 'section-divider' | 'thank-you'>, Record<string, R5Variant>>>
  covers: Record<string, { draw: (c: Ctx, s: Cover) => void; fits: (c: Ctx) => boolean }>
}
