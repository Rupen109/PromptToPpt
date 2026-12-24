import type { R5Set } from './kit'
import { SET as FOUR_CORNERS } from './t-four-corners'
import { SET as CONTAINER_YARD } from './t-container-yard'
import { SET as JOURNEY_LINE } from './t-journey-line'
import { SET as POCKET_APP } from './t-pocket-app'
import { SET as STRONG_PASSWORD } from './t-strong-password'
import { SET as AGENT_LOOP } from './t-agent-loop'

/** the round-18 sets (2026-12-24): two templates each for business (strategy), product and technology; one file per template, each with compositions of its own */
export const R18_SETS: Record<string, R5Set> = { 'four-corners': FOUR_CORNERS, 'container-yard': CONTAINER_YARD, 'journey-line': JOURNEY_LINE, 'pocket-app': POCKET_APP, 'strong-password': STRONG_PASSWORD, 'agent-loop': AGENT_LOOP }
