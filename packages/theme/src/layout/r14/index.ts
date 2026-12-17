import type { R5Set } from './kit'
import { SET as FESTIVAL_OF_LIGHTS } from './t-festival-of-lights'
import { SET as TRICOLOUR } from './t-tricolour'
import { SET as YEAR_END } from './t-year-end'
import { SET as FAREWELL } from './t-farewell'

/** the round-14 sets: festivals and celebrations (2026-12-18), one file each; our own compositions, none shared */
export const R14_SETS: Record<string, R5Set> = { 'festival-of-lights': FESTIVAL_OF_LIGHTS, 'tricolour': TRICOLOUR, 'year-end': YEAR_END, 'farewell': FAREWELL }
