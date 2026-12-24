import type { R5Set } from './kit'
import { SET as FLOOR_PLAN } from './t-floor-plan'
import { SET as AGENT_RUN } from './t-agent-run'
import { SET as RACE_DAY } from './t-race-day'
import { SET as SUN_PATH } from './t-sun-path'
import { SET as MADE_TO_MEASURE } from './t-made-to-measure'
import { SET as LIGHTBEAM } from './t-lightbeam'

/** the round-17 sets (2026-12-24): two templates each for pitch, sales and marketing; one file per template, each with compositions of its own */
export const R17_SETS: Record<string, R5Set> = { 'pitch-floor-plan': FLOOR_PLAN, 'pitch-agent-run': AGENT_RUN, 'sales-race-day': RACE_DAY, 'sales-sun-path': SUN_PATH, 'marketing-made-to-measure': MADE_TO_MEASURE, 'marketing-lightbeam': LIGHTBEAM }
