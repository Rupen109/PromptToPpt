import type { SlideContent } from '@prompttoppt/validation'
import type { CategoryId, Row, R5Templates } from './kit'
import { TPL as THESIS_READY } from './t-thesis-ready'
import { TPL as PROJECT_DAY } from './t-project-day'

/** Round 12 (2026-12-18): two more FREE DOWNLOAD templates for students (thesis / viva and final-year project / seminar), appended after round 11's rows (a row's position decides its pictures; they are free by flag) */
const BY_CATEGORY: Partial<Record<CategoryId, R5Templates[]>> = {
  'education': [THESIS_READY, PROJECT_DAY],
}
export const R12_ROWS: Partial<Record<CategoryId, Row[]>> = Object.fromEntries(Object.entries(BY_CATEGORY).map(([c, list]) => [c, list.flatMap((t) => t.rows)]))
export const R12_SAMPLES: Record<string, SlideContent[]> = Object.assign({}, ...Object.values(BY_CATEGORY).flatMap((list) => list.map((t) => t.samples)))
