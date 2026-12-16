import type { R5Set } from './kit'
import { SET as CLOUD_NATIVE } from './t-cloud-native'
import { SET as SYSTEM_DESIGN } from './t-system-design'
import { SET as MICROSERVICES } from './t-microservices'
import { SET as API_REFERENCE } from './t-api-reference'
import { SET as DEVOPS_PIPELINE } from './t-devops-pipeline'

/** the round-10 sets: five technology templates REDESIGNED in place (2026-12-16), one file each; our own compositions, none shared */
export const R10_SETS: Record<string, R5Set> = { 'cloud-native': CLOUD_NATIVE, 'system-design': SYSTEM_DESIGN, microservices: MICROSERVICES, 'api-reference': API_REFERENCE, 'devops-pipeline': DEVOPS_PIPELINE }
