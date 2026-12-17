import type { SlideContent } from '@prompttoppt/validation'
import type { CategoryId, Row, R5Templates } from './kit'
import { TPL as FESTIVAL_OF_LIGHTS } from './t-festival-of-lights'
import { TPL as TRICOLOUR } from './t-tricolour'
import { TPL as YEAR_END } from './t-year-end'
import { TPL as FAREWELL } from './t-farewell'

/** Round 14 (2026-12-18): festivals and celebrations (India first), appended at the end of Team & HR (a row's position decides its pictures; the free-download one is free by flag) */
const BY_CATEGORY: Partial<Record<CategoryId, R5Templates[]>> = {
  'team': [FESTIVAL_OF_LIGHTS, TRICOLOUR, YEAR_END, FAREWELL],
}
export const R14_ROWS: Partial<Record<CategoryId, Row[]>> = Object.fromEntries(Object.entries(BY_CATEGORY).map(([c, list]) => [c, list.flatMap((t) => t.rows)]))
export const R14_SAMPLES: Record<string, SlideContent[]> = Object.assign({}, ...Object.values(BY_CATEGORY).flatMap((list) => list.map((t) => t.samples)))
