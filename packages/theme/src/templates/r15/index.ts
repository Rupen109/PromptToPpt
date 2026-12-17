import type { SlideContent } from '@prompttoppt/validation'
import type { CategoryId, Row, R5Templates } from './kit'
import { TPL as BUSINESS_PLAN } from './t-business-plan'
import { TPL as COMPANY_PROFILE } from './t-company-profile'
import { TPL as ABOUT_ME } from './t-about-me'
import { TPL as RESUME_DECK } from './t-resume-deck'

/** Round 15 (2026-12-18): business and personal templates, appended after round 11's rows (a row's position decides its pictures; the free-download ones are free by flag) */
const BY_CATEGORY: Partial<Record<CategoryId, R5Templates[]>> = {
  'strategy': [BUSINESS_PLAN, COMPANY_PROFILE],
  'case-studies': [ABOUT_ME, RESUME_DECK],
}
export const R15_ROWS: Partial<Record<CategoryId, Row[]>> = Object.fromEntries(Object.entries(BY_CATEGORY).map(([c, list]) => [c, list.flatMap((t) => t.rows)]))
export const R15_SAMPLES: Record<string, SlideContent[]> = Object.assign({}, ...Object.values(BY_CATEGORY).flatMap((list) => list.map((t) => t.samples)))
