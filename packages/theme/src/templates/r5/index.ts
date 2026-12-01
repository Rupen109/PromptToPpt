import type { SlideContent } from '@prompttoppt/validation'
import type { CategoryId, Row } from './kit'
import { EDUCATION } from './education'
import { MARKETING } from './marketing'
import { PITCH } from './pitch'
import { SALES } from './sales'
import { STRATEGY } from './strategy'

/** round 5's design rows by category, appended after the existing rows (a row's position decides free / premium and pictures, so appending changes no earlier template) */
export const R5_ROWS: Partial<Record<CategoryId, Row[]>> = { marketing: MARKETING.rows, sales: SALES.rows, pitch: PITCH.rows, strategy: STRATEGY.rows, education: EDUCATION.rows }
export const R5_SAMPLES: Record<string, SlideContent[]> = { ...MARKETING.samples, ...SALES.samples, ...PITCH.samples, ...STRATEGY.samples, ...EDUCATION.samples }
