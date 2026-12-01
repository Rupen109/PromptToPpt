import { ALL_COVERS as BASE_COVERS } from '../signatures'
import type { R5Set, R5Variant } from './kit'
import { EDUCATION } from './education'
import { MARKETING } from './marketing'
import { PITCH } from './pitch'
import { SALES } from './sales'
import { STRATEGY } from './strategy'

/** the five round-5 sets (one per category), merged: nothing is shared between them, and the layout tests check that nothing is shared with any other template either */
export const R5_SETS: Record<string, R5Set> = { marketing: MARKETING, sales: SALES, pitch: PITCH, strategy: STRATEGY, education: EDUCATION }

export const R5_VARIANTS: Record<string, Record<string, R5Variant>> = {}
for (const set of Object.values(R5_SETS)) for (const [layout, names] of Object.entries(set.variants)) R5_VARIANTS[layout] = { ...(R5_VARIANTS[layout] ?? {}), ...names }

/** every cover a design can name with `layouts.title`: the earlier ones and round 5's */
export const ALL_COVERS = { ...BASE_COVERS, ...Object.assign({}, ...Object.values(R5_SETS).map((s) => s.covers)) } as typeof BASE_COVERS
