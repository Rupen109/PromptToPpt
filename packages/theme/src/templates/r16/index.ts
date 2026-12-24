import type { SlideContent } from '@prompttoppt/validation'
import type { CategoryId, Row, R5Templates } from './kit'
import { TPL as BOARD_PAPER } from './t-board-paper'
import { TPL as MANAGEMENT_REPORT } from './t-management-report'
import { TPL as AUDIT_COMMITTEE } from './t-audit-committee'
import { TPL as PROJECT_STATUS } from './t-project-status'
import { TPL as OFFICIAL_BRIEFING } from './t-official-briefing'

/** Round 16 (2026-12-24): the Classic Corporate category, five sober templates for people who judge a deck by its structure. The first three are free (FREE_PER_CATEGORY). */
const BY_CATEGORY: Partial<Record<CategoryId, R5Templates[]>> = { classic: [BOARD_PAPER, MANAGEMENT_REPORT, AUDIT_COMMITTEE, PROJECT_STATUS, OFFICIAL_BRIEFING] }
export const R16_ROWS: Partial<Record<CategoryId, Row[]>> = Object.fromEntries(Object.entries(BY_CATEGORY).map(([c, list]) => [c, list.flatMap((t) => t.rows)]))
export const R16_SAMPLES: Record<string, SlideContent[]> = Object.assign({}, ...Object.values(BY_CATEGORY).flatMap((list) => list.map((t) => t.samples)))
