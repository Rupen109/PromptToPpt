import type { R5Set } from './kit'
import { SET as BUSINESS_PLAN } from './t-business-plan'
import { SET as COMPANY_PROFILE } from './t-company-profile'
import { SET as ABOUT_ME } from './t-about-me'
import { SET as RESUME_DECK } from './t-resume-deck'

/** the round-15 sets (2026-12-18): business and personal templates, two in Business & Strategy and two in Case Studies, one file each; our own compositions, none shared */
export const R15_SETS: Record<string, R5Set> = { 'business-plan': BUSINESS_PLAN, 'company-profile': COMPANY_PROFILE, 'about-me': ABOUT_ME, 'resume-deck': RESUME_DECK }
