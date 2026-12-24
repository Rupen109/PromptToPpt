import { ALL_COVERS as BASE_COVERS } from './signatures'
import type { R5Set, R5Variant } from './r5/kit'
import { R5_SETS } from './r5'
import { R6_SETS } from './r6'
import { R7_SETS } from './r7'
import { R9_SETS } from './r9'
import { R10_SETS } from './r10'
import { R11_SETS } from './r11'
import { R12_SETS } from './r12'
import { R15_SETS } from './r15'
import { R13_SETS } from './r13'
import { R14_SETS } from './r14'
import { R16_SETS } from './r16'
import { R17_SETS } from './r17'
import { R18_SETS } from './r18'
import { POOL_COVERS } from './pool/covers'

/** every later round's sets (round 5, round 6…), one list: their compositions and covers join the catalogue's */
const SETS: R5Set[] = [...Object.values(R5_SETS), ...Object.values(R6_SETS), ...Object.values(R7_SETS), ...Object.values(R9_SETS), ...Object.values(R10_SETS), ...Object.values(R11_SETS), ...Object.values(R12_SETS), ...Object.values(R15_SETS), ...Object.values(R13_SETS), ...Object.values(R14_SETS), ...Object.values(R16_SETS), ...Object.values(R17_SETS), ...Object.values(R18_SETS)]

export const ROUND_VARIANTS: Record<string, Record<string, R5Variant>> = {}
for (const set of SETS) for (const [layout, names] of Object.entries(set.variants)) ROUND_VARIANTS[layout] = { ...(ROUND_VARIANTS[layout] ?? {}), ...names }

/** every cover a design can name with `layouts.title`: the earlier ones, every round's, and the shared pool's (round 8) */
export const ALL_COVERS = { ...BASE_COVERS, ...Object.assign({}, ...SETS.map((s) => s.covers)), ...POOL_COVERS } as typeof BASE_COVERS
