import { ALL_COVERS as BASE_COVERS } from './signatures'
import type { R5Set, R5Variant } from './r5/kit'
import { R5_SETS } from './r5'
import { R6_SETS } from './r6'

/** every later round's sets (round 5, round 6…), one list: their compositions and covers join the catalogue's */
const SETS: R5Set[] = [...Object.values(R5_SETS), ...Object.values(R6_SETS)]

export const ROUND_VARIANTS: Record<string, Record<string, R5Variant>> = {}
for (const set of SETS) for (const [layout, names] of Object.entries(set.variants)) ROUND_VARIANTS[layout] = { ...(ROUND_VARIANTS[layout] ?? {}), ...names }

/** every cover a design can name with `layouts.title`: the earlier ones and every round's */
export const ALL_COVERS = { ...BASE_COVERS, ...Object.assign({}, ...SETS.map((s) => s.covers)) } as typeof BASE_COVERS
