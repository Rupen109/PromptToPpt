import { z } from 'zod'

/**
 * A DESIGN PLAN: what one vision call reads from a picture of a slide ("make slide 3 look like this"), docs/EDIT_WITH_AI_DESIGN_COPY_AND_SLIDE_MODE.md section B.
 * It is LAYOUT only: where the title, the text, the picture, the bands are, how they are aligned and how big their text is. Never the words of the picture and never
 * colours: colours are read from the picture's pixels by code (services/api assistant/design-pixels.ts), so a model cannot invent them.
 *
 * Positions are fractions of the slide (0-1 from the top-left corner). The schema is a little wider than the slide (-1..2) so an answer a hair outside it is not
 * thrown away: packages/theme design-copy.ts `normaliseDesignPlan` clamps, drops and untangles the regions before anything is drawn.
 */
export const DESIGN_REGION_ROLES = ['title', 'subtitle', 'body', 'bullets', 'number', 'quote', 'picture', 'shape', 'icon', 'chart', 'table', 'caption'] as const
export type DesignRegionRole = (typeof DESIGN_REGION_ROLES)[number]
/** the text size of a region relative to the slide: xs = small print, s = body text, m = a lead line, l = a heading, xl = a cover headline or a big figure */
export const DESIGN_TEXT_SIZES = ['xs', 's', 'm', 'l', 'xl'] as const
export type DesignTextSize = (typeof DESIGN_TEXT_SIZES)[number]
export const DESIGN_MAX_REGIONS = 24

const frac = z.number().min(-1).max(2)
export const designRegionSchema = z.object({
  role: z.enum(DESIGN_REGION_ROLES),
  x: frac,
  y: frac,
  w: frac,
  h: frac,
  align: z.enum(['left', 'center', 'right']).optional(),
  size: z.enum(DESIGN_TEXT_SIZES).optional(),
  /** the outline of a picture or a shape */
  shape: z.enum(['rect', 'rounded', 'circle', 'line']).optional(),
  /** reading order, 0 first */
  order: z.number().int().min(0).max(99),
})
export type DesignRegion = z.infer<typeof designRegionSchema>

export const designPlanSchema = z.object({
  background: z.object({
    kind: z.enum(['color', 'gradient', 'photo']),
    /** the direction of a gradient, degrees (0 = upwards, 90 = to the right, as CSS) */
    angle: z.number().min(0).max(360).optional(),
  }),
  regions: z.array(designRegionSchema).max(DESIGN_MAX_REGIONS),
  /**
   * Where the SLIDE is inside the picture (fractions of the picture), when the picture shows it inside something else: a phone photo of a screen or a projector, a screenshot with
   * a window around it. The regions are fractions of the slide itself; the pixel sampler reads the colours inside this box only (copy design QA 2026-12-18: a phone photo's desk
   * became the slide's grey frame).
   */
  crop: z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1), w: z.number().min(0.05).max(1), h: z.number().min(0.05).max(1) }).optional(),
})
export type DesignPlan = z.infer<typeof designPlanSchema>
