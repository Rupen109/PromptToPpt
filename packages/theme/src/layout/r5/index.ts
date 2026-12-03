import type { R5Set } from './kit'
import { EDUCATION } from './education'
import { MARKETING } from './marketing'
import { PITCH } from './pitch'
import { SALES } from './sales'
import { STRATEGY } from './strategy'

/** the five round-5 sets (one per category), merged: nothing is shared between them, and the layout tests check that nothing is shared with any other template either */
export const R5_SETS: Record<string, R5Set> = { marketing: MARKETING, sales: SALES, pitch: PITCH, strategy: STRATEGY, education: EDUCATION }
