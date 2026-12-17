import type { Theme } from '@prompttoppt/validation'
import { CATEGORIES, type CategoryId } from './categories'
import { DESIGN_ROWS } from './designs'
import { LAYOUT_ASSIGNMENTS } from './layout-assignments'
import { FONT_PAIRS, KITS, MAX_WEIGHT, MOTIONS } from './kits'
import { makeColors, type PaletteSeed } from '../palette'

export interface TemplateDesign {
  id: string
  name: string
  category: CategoryId
  tagline: string
  /** zero-based position inside its category */
  index: number
  /** which of the category's photos this design starts from. Defaults to `index`; fixed per design so re-ordering the list never changes a template's pictures */
  photoSeed: number
  /** Starter gets the first 3 designs of every category, plus any marked free; the rest need `premiumTemplates` (Pro+). */
  premium: boolean
  /** has its own sample deck (TEMPLATE_SAMPLES), built in its own layouts, instead of the category's shared one */
  ownSample: boolean
  /** a FREE DOWNLOAD template: its sample deck downloads as a .pptx with no account (round 11) */
  freeDownload: boolean
  /** the template's OWN photos (row option `photos`; keys in template-assets, credited in photo-credits.ts): its sample deck uses them in order before the shared pool */
  ownPhotos: string[]
  /** the day it joined the catalogue (YYYY-MM-DD), or '' for the original catalogue; galleries show the newest first (galleryOrder) */
  added: string
  kit: string
  motion: string
  theme: Theme
  /** the design's own light/dark mode and background temperature, so a deck that swaps in the topic's colours keeps this look */
  look: Pick<PaletteSeed, 'mode' | 'bg' | 'ground'>
}

/** How each design frames its pictures, from its title composition (odd-numbered `bar` designs get arches, so neighbours differ). */
const PHOTO_FOR_TITLE: Record<string, NonNullable<Theme['style']>['photo']> = { split: 'split', diagonal: 'diagonal', center: 'full', band: 'full', stack: 'full', frame: 'frame', badge: 'circle', minimal: 'arch', bar: 'full' }

export const FREE_PER_CATEGORY = 3
const slug = (s: string) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** Largest weight the family really has that doesn't exceed the kit's request. */
function clampWeight(font: string, want: number): number {
  const max = MAX_WEIGHT[font] ?? 900
  return Math.min(want, max)
}

export const DESIGNS: TemplateDesign[] = CATEGORIES.flatMap((cat) =>
  DESIGN_ROWS[cat.id].map(([name, tagline, primary, accent, mode, bg, fonts, kit, motion, extra], index): TemplateDesign => {
    const [heading, body] = FONT_PAIRS[fonts]
    const k = KITS[kit] as Record<string, unknown> & { headingWeight?: number }
    const id = `${cat.id}-${slug(name)}`
    const theme: Theme = {
      id, name, templateId: id,
      colors: makeColors({ primary, accent, mode, ...(bg.startsWith('#') ? { ground: bg } : bg !== '-' ? { bg: bg as 'white' | 'warm' | 'cool' | 'sun' } : {}) }),
      fonts: { heading, body },
      radius: extra?.radius ?? 16,
      // every content slide type: the template's own composition, else the one the shared pool gave it (layout-assignments.ts, round 8)
      style: { ...KITS[kit], photo: kit === 'classicBar' && index % 2 ? 'arch' : PHOTO_FOR_TITLE[(KITS[kit] as { title: string }).title] ?? 'full', headingWeight: clampWeight(heading, k.headingWeight ?? 800), ...(extra?.style ?? {}), layouts: { ...(LAYOUT_ASSIGNMENTS[id] ?? {}), ...(extra?.style?.layouts ?? {}) } } as Theme['style'],
      motion: { ...MOTIONS[motion] } as Theme['motion'],
    }
    const look: TemplateDesign['look'] = { mode, ...(bg.startsWith('#') ? { ground: bg } : bg !== '-' ? { bg: bg as 'white' | 'warm' | 'cool' | 'sun' } : {}) }
    return { id, name, category: cat.id, tagline, index, photoSeed: extra?.seed ?? index, premium: index >= FREE_PER_CATEGORY && !extra?.free, ownSample: !!extra?.sample, freeDownload: !!extra?.freeDownload, ownPhotos: extra?.photos ?? [], added: extra?.added ?? '', kit, motion, theme, look }
  }),
)

export const designById = (id: string) => DESIGNS.find((d) => d.id === id)

/** each template's OWN compositions (its row's `style.layouts`, rounds 3 to 7), without what the shared pool gave it: the uniqueness checks and the pool assignment read these */
export const OWN_LAYOUTS: Record<string, Record<string, string>> = Object.fromEntries(CATEGORIES.flatMap((cat) => DESIGN_ROWS[cat.id].map(([name, , , , , , , , , extra]) => [`${cat.id}-${slug(name)}`, { ...(extra?.style?.layouts ?? {}) }])))

/**
 * Templates the owner wants shown first in every gallery (the website's, the editor's, a category's tabs, the style drawer), in this order; a category shows its own among them first.
 * Only display order changes: `index` (and with it which designs are free, and their pictures) stays the row's position.
 */
export const FEATURED_DESIGN_IDS: readonly string[] = [
  'product-red-label',
  'strategy-fieldwork',
  'strategy-blue-hour',
  'marketing-big-swirl',
  'strategy-violet-star',
  'product-harbour-gold',
  'pitch-blue-haze',
]
/**
 * The order every gallery shows templates in: the featured ones first (FEATURED_DESIGN_IDS, in that order), then the newest round first, then the catalogue order inside a round.
 * Only display order changes: `index` (and with it which designs are free, and their pictures) stays the row's position, so a new round never changes an existing template.
 */
export function galleryOrder<T extends Pick<TemplateDesign, 'added' | 'id'>>(designs: readonly T[]): T[] {
  const rank = (d: T) => { const r = FEATURED_DESIGN_IDS.indexOf(d.id); return r < 0 ? FEATURED_DESIGN_IDS.length : r }
  return designs.map((d, i) => [d, i] as const).sort((a, b) => rank(a[0]) - rank(b[0]) || b[0].added.localeCompare(a[0].added) || a[1] - b[1]).map(([d]) => d)
}
/** All designs in gallery order (featured first, then newest first). */
export const DESIGNS_NEWEST_FIRST: TemplateDesign[] = galleryOrder(DESIGNS)
