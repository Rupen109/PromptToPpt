import type { R5Set } from './kit'
import { SET as TERRITORY_MAP } from './t-territory-map'
import { SET as MONTHLY_PULSE } from './t-monthly-pulse'
import { SET as PRODUCT_SHOWCASE } from './t-product-showcase'
import { SET as REVENUE_ENGINE } from './t-revenue-engine'
import { SET as RAMP_PLAN } from './t-ramp-plan'

/** the round-9 sets: five sales templates (2026-12-16), one file each so they can be built at the same time; our own compositions, none shared */
export const R9_SETS: Record<string, R5Set> = { 'territory-map': TERRITORY_MAP, 'monthly-pulse': MONTHLY_PULSE, 'product-showcase': PRODUCT_SHOWCASE, 'revenue-engine': REVENUE_ENGINE, 'ramp-plan': RAMP_PLAN }
