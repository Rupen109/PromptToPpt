import type { R5Set } from './kit'
import { SET as SEEDLING } from './t-seedling'
import { SET as DEAL_FLOW } from './t-deal-flow'
import { SET as CAMPAIGN_BURST } from './t-campaign-burst'
import { SET as NORTH_STAR } from './t-north-star'
import { SET as FEATURE_DROP } from './t-feature-drop'
import { SET as CIRCUIT } from './t-circuit'
import { SET as QUARTERLY_CLEAN } from './t-quarterly-clean'
import { SET as CHALK_TALK } from './t-chalk-talk'
import { SET as TURNAROUND } from './t-turnaround'
import { SET as TEAM_HUDDLE } from './t-team-huddle'

/** the round-11 sets: ten FREE DOWNLOAD templates (2026-12-17), one per category, one file each; our own compositions, none shared */
export const R11_SETS: Record<string, R5Set> = { 'seedling': SEEDLING, 'deal-flow': DEAL_FLOW, 'campaign-burst': CAMPAIGN_BURST, 'north-star': NORTH_STAR, 'feature-drop': FEATURE_DROP, 'circuit': CIRCUIT, 'quarterly-clean': QUARTERLY_CLEAN, 'chalk-talk': CHALK_TALK, 'turnaround': TURNAROUND, 'team-huddle': TEAM_HUDDLE }
