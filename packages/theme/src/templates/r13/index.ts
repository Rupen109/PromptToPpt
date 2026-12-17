import type { SlideContent } from '@prompttoppt/validation'
import type { CategoryId, Row, R5Templates } from './kit'
import { TPL as CASE_ROUNDS } from './t-case-rounds'
import { TPL as HEALTH_CAMP } from './t-health-camp'
import { TPL as WARD_NOTES } from './t-ward-notes'
import { TPL as CLINICAL_TRIAL } from './t-clinical-trial'

/** Round 13 (2026-12-18): four Medical & healthcare templates, appended at the end of Reports (a row's position decides its pictures; Case Rounds is free by flag, the other three are Pro) */
const BY_CATEGORY: Partial<Record<CategoryId, R5Templates[]>> = {
  'reports': [CASE_ROUNDS, HEALTH_CAMP, WARD_NOTES, CLINICAL_TRIAL],
}
export const R13_ROWS: Partial<Record<CategoryId, Row[]>> = Object.fromEntries(Object.entries(BY_CATEGORY).map(([c, list]) => [c, list.flatMap((t) => t.rows)]))
export const R13_SAMPLES: Record<string, SlideContent[]> = Object.assign({}, ...Object.values(BY_CATEGORY).flatMap((list) => list.map((t) => t.samples)))
