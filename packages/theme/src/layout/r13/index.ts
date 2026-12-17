import type { R5Set } from './kit'
import { SET as CASE_ROUNDS } from './t-case-rounds'
import { SET as HEALTH_CAMP } from './t-health-camp'
import { SET as WARD_NOTES } from './t-ward-notes'
import { SET as CLINICAL_TRIAL } from './t-clinical-trial'

/** the round-13 sets: four Medical & healthcare templates (2026-12-18), one file each; our own compositions, none shared */
export const R13_SETS: Record<string, R5Set> = { 'case-rounds': CASE_ROUNDS, 'health-camp': HEALTH_CAMP, 'ward-notes': WARD_NOTES, 'clinical-trial': CLINICAL_TRIAL }
