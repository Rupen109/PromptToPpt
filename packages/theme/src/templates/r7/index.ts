import type { SlideContent } from '@prompttoppt/validation'
import type { CategoryId, Row, R5Templates } from './kit'
import { PITCH } from './pitch'
import { EDUCATION } from './education'
import { MARKETING } from './marketing'
import { STRATEGY } from './strategy'
import { PRODUCT } from './product'
import { TPL as STARTUP_DECK } from './t-startup-deck'
import { TPL as STUDY_GUIDE } from './t-study-guide'
import { TPL as GROUP_PROJECT } from './t-group-project'
import { TPL as THESIS } from './t-thesis'
import { TPL as AD_BRIEF } from './t-ad-brief'
import { TPL as GREEN_MARKETING } from './t-green-marketing'
import { TPL as SOCIAL_PORTFOLIO } from './t-social-portfolio'
import { TPL as REDBLUE_MARKETING } from './t-redblue-marketing'
import { TPL as BLUE_CASE } from './t-blue-case'
import { TPL as DARKBLUE_PRO } from './t-darkblue-pro'
import { TPL as GREEN_RESEARCH } from './t-green-research'
import { TPL as PURPLE_BRAND } from './t-purple-brand'
import { TPL as BLUEYELLOW_BRAND } from './t-blueyellow-brand'

/** every round-7 file by category, in catalogue order (a row's position decides free / premium and pictures, so new files are only ever appended to a category's list) */
const BY_CATEGORY: Partial<Record<CategoryId, R5Templates[]>> = {
  pitch: [PITCH, STARTUP_DECK],
  education: [EDUCATION, STUDY_GUIDE, GROUP_PROJECT, THESIS],
  marketing: [MARKETING, AD_BRIEF, GREEN_MARKETING, SOCIAL_PORTFOLIO, REDBLUE_MARKETING],
  strategy: [STRATEGY, BLUE_CASE, DARKBLUE_PRO, GREEN_RESEARCH],
  product: [PRODUCT, PURPLE_BRAND, BLUEYELLOW_BRAND],
}

/** round 7's design rows by category, appended after round 6's */
export const R7_ROWS: Partial<Record<CategoryId, Row[]>> = Object.fromEntries(Object.entries(BY_CATEGORY).map(([c, list]) => [c, list.flatMap((t) => t.rows)]))
export const R7_SAMPLES: Record<string, SlideContent[]> = Object.assign({}, ...Object.values(BY_CATEGORY).flatMap((list) => list.map((t) => t.samples)))
