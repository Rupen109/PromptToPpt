import type { SlideContent } from '@prompttoppt/validation'
import type { Row, R5Templates } from './kit'
import { TPL as CLOUD_NATIVE } from './t-cloud-native'
import { TPL as SYSTEM_DESIGN } from './t-system-design'
import { TPL as MICROSERVICES } from './t-microservices'
import { TPL as API_REFERENCE } from './t-api-reference'
import { TPL as DEVOPS_PIPELINE } from './t-devops-pipeline'

/**
 * Round 10 (2026-12-16): five technology templates REDESIGNED in place. Each file's one row REPLACES the catalogue row of the same name (templates/designs.ts), at the
 * same position, so the template keeps its id, address, free / Pro place and search phrase; only its look, compositions and sample deck are new.
 */
const ALL: R5Templates[] = [CLOUD_NATIVE, SYSTEM_DESIGN, MICROSERVICES, API_REFERENCE, DEVOPS_PIPELINE]
export const R10_REPLACE: Record<string, Row> = Object.fromEntries(ALL.flatMap((t) => t.rows).map((r) => [r[0], r]))
export const R10_SAMPLES: Record<string, SlideContent[]> = Object.assign({}, ...ALL.map((t) => t.samples))
