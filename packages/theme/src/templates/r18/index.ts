import type { SlideContent } from '@prompttoppt/validation'
import type { CategoryId, Row, R5Templates } from './kit'
import { TPL as FOUR_CORNERS } from './t-four-corners'
import { TPL as CONTAINER_YARD } from './t-container-yard'
import { TPL as JOURNEY_LINE } from './t-journey-line'
import { TPL as POCKET_APP } from './t-pocket-app'
import { TPL as STRONG_PASSWORD } from './t-strong-password'
import { TPL as AGENT_LOOP } from './t-agent-loop'

/** Round 18 (2026-12-24): two templates each for business (strategy), product and technology, built to current topics. In each category the light one is free, the dark one is not. */
const BY_CATEGORY: Partial<Record<CategoryId, R5Templates[]>> = {
  strategy: [FOUR_CORNERS, CONTAINER_YARD],
  product: [JOURNEY_LINE, POCKET_APP],
  tech: [STRONG_PASSWORD, AGENT_LOOP],
}
export const R18_ROWS: Partial<Record<CategoryId, Row[]>> = Object.fromEntries(Object.entries(BY_CATEGORY).map(([c, list]) => [c, list.flatMap((t) => t.rows)]))
export const R18_SAMPLES: Record<string, SlideContent[]> = Object.assign({}, ...Object.values(BY_CATEGORY).flatMap((list) => list.map((t) => t.samples)))
