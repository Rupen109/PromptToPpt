import { BIZ_TEMPLATE } from './templates/biz'
import { COOL_TEMPLATE } from './templates/cool'
import { EDU_TEMPLATE } from './templates/edu'
import { LAUNCH_TEMPLATE } from './templates/launch'
import { PITCH_ORBIT } from './templates/pitch-orbit'
import { BIZ_MATRIX } from './templates/biz-matrix'
import { BIZ_ROADMAP } from './templates/biz-roadmap'
import { BIZ_ANNUAL } from './templates/biz-annual'
import { PITCH_MARKET } from './templates/pitch-market'
import { PITCH_CARDS } from './templates/pitch-cards'
import { MKT_BILLBOARD } from './templates/mkt-billboard'
import { MKT_FEED } from './templates/mkt-feed'
import { MKT_MOODBOARD } from './templates/mkt-moodboard'
import { LAUNCH_UNBOX } from './templates/launch-unbox'
import { LAUNCH_SPOTLIGHT } from './templates/launch-spotlight'
import { LAUNCH_COUNTDOWN } from './templates/launch-countdown'
import { TECH_NEURAL } from './templates/tech-neural'
import { TECH_DASHBOARD } from './templates/tech-dashboard'
import { TECH_CIRCUIT } from './templates/tech-circuit'
import { EDU_CHALK } from './templates/edu-chalk'
import { EDU_LAB } from './templates/edu-lab'
import { EDU_ATLAS } from './templates/edu-atlas'
import { SPACE_TEMPLATE } from './templates/space'
import { BIZ_SALES } from './templates/biz-sales'
import { BIZ_CASESTUDY } from './templates/biz-casestudy'
import { BIZ_TEAM } from './templates/biz-team'
import { EDU_HEALTH } from './templates/edu-health'
import { BIZ_FINANCE } from './templates/biz-finance'
import { BIZ_AIWORK } from './templates/biz-aiwork'
import { BIZ_GREEN } from './templates/biz-green'
import { PITCH_AI } from './templates/pitch-ai'
import { PITCH_HEALTH } from './templates/pitch-health'
import { MKT_CREATOR } from './templates/mkt-creator'
import { MKT_STORY } from './templates/mkt-story'
import { LAUNCH_DROP } from './templates/launch-drop'
import { LAUNCH_GLOW } from './templates/launch-glow'
import { registerMorphTemplates } from './lookup'
import type { MorphTemplate } from './types'

/** Every Morph template, in the order they are shown. More are added here. */
export const MORPH_TEMPLATES: MorphTemplate[] = [SPACE_TEMPLATE, LAUNCH_TEMPLATE, EDU_TEMPLATE, COOL_TEMPLATE, BIZ_TEMPLATE, PITCH_ORBIT,
  BIZ_MATRIX, BIZ_ROADMAP, BIZ_ANNUAL, PITCH_MARKET, PITCH_CARDS, MKT_BILLBOARD, MKT_FEED, MKT_MOODBOARD, LAUNCH_UNBOX, LAUNCH_SPOTLIGHT, LAUNCH_COUNTDOWN, TECH_NEURAL, TECH_DASHBOARD, TECH_CIRCUIT, EDU_CHALK, EDU_LAB, EDU_ATLAS,
  BIZ_SALES, BIZ_CASESTUDY, BIZ_TEAM, EDU_HEALTH, BIZ_FINANCE,
  BIZ_AIWORK, BIZ_GREEN, PITCH_AI, PITCH_HEALTH, MKT_CREATOR, MKT_STORY, LAUNCH_DROP, LAUNCH_GLOW,
]
/** Newest first; templates of the same day (and the older ones without a day) keep their library order. */
export const newestMorphFirst = <T extends Pick<MorphTemplate, 'addedOn'>>(list: readonly T[]): T[] => [...list].sort((a, b) => (b.addedOn ?? '').localeCompare(a.addedOn ?? ''))
const LATEST_BATCH = newestMorphFirst(MORPH_TEMPLATES)[0]?.addedOn
/** part of the latest batch: marked "New" until the next batch arrives (no clock, so a page built today and one built next month agree) */
export const isNewMorphTemplate = (t: Pick<MorphTemplate, 'addedOn'>): boolean => !!t.addedOn && t.addedOn === LATEST_BATCH

export const getMorphTemplate = (id: string): MorphTemplate | undefined => MORPH_TEMPLATES.find((t) => t.id === id)

// importing this module is what makes the templates known to the layout engine (see lookup.ts)
registerMorphTemplates(getMorphTemplate)
