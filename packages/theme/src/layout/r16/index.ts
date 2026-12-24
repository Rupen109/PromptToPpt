import type { R5Set } from './kit'
import { SET as BOARD_PAPER } from './t-board-paper'
import { SET as MANAGEMENT_REPORT } from './t-management-report'
import { SET as AUDIT_COMMITTEE } from './t-audit-committee'
import { SET as PROJECT_STATUS } from './t-project-status'
import { SET as OFFICIAL_BRIEFING } from './t-official-briefing'

/** the round-16 sets (2026-12-24): the Classic Corporate category; one file per template, the arrangements they choose from in drawers.ts */
export const R16_SETS: Record<string, R5Set> = { 'board-paper': BOARD_PAPER, 'management-report': MANAGEMENT_REPORT, 'audit-committee': AUDIT_COMMITTEE, 'project-status': PROJECT_STATUS, 'official-briefing': OFFICIAL_BRIEFING }
