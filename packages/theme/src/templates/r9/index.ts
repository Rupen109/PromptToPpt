import type { SlideContent } from '@prompttoppt/validation'
import type { CategoryId, Row, R5Templates } from './kit'
import { TPL as TERRITORY_MAP } from './t-territory-map'
import { TPL as MONTHLY_PULSE } from './t-monthly-pulse'
import { TPL as PRODUCT_SHOWCASE } from './t-product-showcase'
import { TPL as REVENUE_ENGINE } from './t-revenue-engine'
import { TPL as RAMP_PLAN } from './t-ramp-plan'

/** every round-9 file by category, in catalogue order (a row's position decides free / premium and pictures, so new files are only ever appended) */
const BY_CATEGORY: Partial<Record<CategoryId, R5Templates[]>> = {
  sales: [TERRITORY_MAP, MONTHLY_PULSE, PRODUCT_SHOWCASE, REVENUE_ENGINE, RAMP_PLAN],
}

/** round 9's design rows by category, appended after round 7's */
export const R9_ROWS: Partial<Record<CategoryId, Row[]>> = Object.fromEntries(Object.entries(BY_CATEGORY).map(([c, list]) => [c, list.flatMap((t) => t.rows)]))
export const R9_SAMPLES: Record<string, SlideContent[]> = Object.assign({}, ...Object.values(BY_CATEGORY).flatMap((list) => list.map((t) => t.samples)))
