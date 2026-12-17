import type { SlideContent } from '@prompttoppt/validation'
import type { CategoryId, Row, R5Templates } from './kit'
import { TPL as SEEDLING } from './t-seedling'
import { TPL as DEAL_FLOW } from './t-deal-flow'
import { TPL as CAMPAIGN_BURST } from './t-campaign-burst'
import { TPL as NORTH_STAR } from './t-north-star'
import { TPL as FEATURE_DROP } from './t-feature-drop'
import { TPL as CIRCUIT } from './t-circuit'
import { TPL as QUARTERLY_CLEAN } from './t-quarterly-clean'
import { TPL as CHALK_TALK } from './t-chalk-talk'
import { TPL as TURNAROUND } from './t-turnaround'
import { TPL as TEAM_HUDDLE } from './t-team-huddle'

/** Round 11 (2026-12-17): ten FREE DOWNLOAD templates, one per category, appended after round 9's rows (a row's position decides its pictures; they are free by flag) */
const BY_CATEGORY: Partial<Record<CategoryId, R5Templates[]>> = {
  'pitch': [SEEDLING],
  'sales': [DEAL_FLOW],
  'marketing': [CAMPAIGN_BURST],
  'strategy': [NORTH_STAR],
  'product': [FEATURE_DROP],
  'tech': [CIRCUIT],
  'reports': [QUARTERLY_CLEAN],
  'education': [CHALK_TALK],
  'case-studies': [TURNAROUND],
  'team': [TEAM_HUDDLE],
}
export const R11_ROWS: Partial<Record<CategoryId, Row[]>> = Object.fromEntries(Object.entries(BY_CATEGORY).map(([c, list]) => [c, list.flatMap((t) => t.rows)]))
export const R11_SAMPLES: Record<string, SlideContent[]> = Object.assign({}, ...Object.values(BY_CATEGORY).flatMap((list) => list.map((t) => t.samples)))
