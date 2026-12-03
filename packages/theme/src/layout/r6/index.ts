import type { R5Set } from './kit'
import { PRODUCT } from './product'
import { STRATEGY } from './strategy'
import { MARKETING } from './marketing'
import { EDUCATION } from './education'
import { SALES } from './sales'
import { PITCH } from './pitch'

/** the six round-6 sets (one per category) */
export const R6_SETS: Record<string, R5Set> = { product: PRODUCT, strategy: STRATEGY, marketing: MARKETING, education: EDUCATION, sales: SALES, pitch: PITCH }
