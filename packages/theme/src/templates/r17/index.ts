import type { SlideContent } from '@prompttoppt/validation'
import type { CategoryId, Row, R5Templates } from './kit'
import { TPL as FLOOR_PLAN } from './t-floor-plan'
import { TPL as AGENT_RUN } from './t-agent-run'
import { TPL as RACE_DAY } from './t-race-day'
import { TPL as SUN_PATH } from './t-sun-path'
import { TPL as MADE_TO_MEASURE } from './t-made-to-measure'
import { TPL as LIGHTBEAM } from './t-lightbeam'

/** Round 17 (2026-12-24): two templates each for pitch, sales and marketing, built to current topics. In each category the light one is free, the dark one is not. */
const BY_CATEGORY: Partial<Record<CategoryId, R5Templates[]>> = {
  pitch: [FLOOR_PLAN, AGENT_RUN],
  sales: [RACE_DAY, SUN_PATH],
  marketing: [MADE_TO_MEASURE, LIGHTBEAM],
}
export const R17_ROWS: Partial<Record<CategoryId, Row[]>> = Object.fromEntries(Object.entries(BY_CATEGORY).map(([c, list]) => [c, list.flatMap((t) => t.rows)]))
export const R17_SAMPLES: Record<string, SlideContent[]> = Object.assign({}, ...Object.values(BY_CATEGORY).flatMap((list) => list.map((t) => t.samples)))
