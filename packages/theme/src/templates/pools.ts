import { VARIANT_NAMES } from '../layout/variants'
import { POOL_COVERS, POOL_VARIANTS, type Mood } from '../layout/pool'
import { CONTENT_TYPES, templateMood, type AssignTemplate, type ContentType, type PoolOption } from './assign'
import { DESIGNS, OWN_LAYOUTS } from './build'

/** the moods of the shareable compositions written before the pool (round 3 and the families): the rest of the pool carries its own */
const OLDER_MOODS: Record<string, readonly Mood[]> = {
  default: ['clean'], wash: ['bold'], rings: ['clean', 'bold'], strip: ['editorial', 'clean'], hero: ['bold'], chevrons: ['bold'], ladder: ['clean'], zigzag: ['clean'], versus: ['bold'],
  split: ['editorial'], tiles: ['clean'], hub: ['clean'], corner: ['editorial'], banner: ['bold'], marks: ['editorial'], track: ['clean'], boxes: ['clean'], circles: ['clean'], wide: ['editorial'],
  bars: ['clean'], letters: ['bold'], columns: ['clean'], temple: ['editorial'], ruled: ['editorial'], panel: ['clean'], flow: ['clean'], segmented: ['bold'],
}
const steps = (l: string) => (l === 'timeline' ? 'process' : l)

/** every composition a template may take from the shared pool, by slide type (and covers under 'title'): everything except what one template owns (rounds 4 to 7: the templates with their own cover) */
export function sharedPools(): Record<ContentType, PoolOption[]> {
  const owned = new Set<string>()
  for (const own of Object.values(OWN_LAYOUTS)) if (own['title']) for (const [l, n] of Object.entries(own)) owned.add(`${steps(l)}/${n}`)
  const content = Object.fromEntries(CONTENT_TYPES.map((l) => [l, (VARIANT_NAMES[l] ?? []).filter((n) => !owned.has(`${steps(l)}/${n}`)).map((n) => ({ name: n, mood: POOL_VARIANTS[l]?.[n]?.mood ?? OLDER_MOODS[n] ?? ['clean'] }))]))
  // covers: only the pool's (every earlier cover belongs to one template); a template with no pool cover yet keeps its kit's title composition
  return { ...content, title: Object.entries(POOL_COVERS).map(([name, v]) => ({ name, mood: v.mood })) } as Record<ContentType, PoolOption[]>
}

/** the catalogue as the assignment sees it: each template's category, character and own compositions */
export const assignInput = (): AssignTemplate[] => DESIGNS.map((d) => ({ id: d.id, category: d.category, mood: templateMood(d.theme.style ?? {}, d.theme.fonts.heading), own: OWN_LAYOUTS[d.id] ?? {} }))
