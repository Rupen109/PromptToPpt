import type { SlideContent } from '@prompttoppt/validation'
import type { CategoryId, Row } from './kit'
import { PRODUCT } from './product'
import { STRATEGY } from './strategy'
import { MARKETING } from './marketing'
import { EDUCATION } from './education'
import { SALES } from './sales'
import { PITCH } from './pitch'

/** round 6's design rows by category, appended after round 5's (a row's position decides free / premium and pictures, so appending changes no earlier template) */
export const R6_ROWS: Partial<Record<CategoryId, Row[]>> = { product: PRODUCT.rows, strategy: STRATEGY.rows, marketing: MARKETING.rows, education: EDUCATION.rows, sales: SALES.rows, pitch: PITCH.rows }
export const R6_SAMPLES: Record<string, SlideContent[]> = { ...PRODUCT.samples, ...STRATEGY.samples, ...MARKETING.samples, ...EDUCATION.samples, ...SALES.samples, ...PITCH.samples }
