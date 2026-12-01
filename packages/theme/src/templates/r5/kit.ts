import type { SlideContent } from '@prompttoppt/validation'
import type { CategoryId } from '../categories'
import type { Row } from '../designs'

/** the note every sample figure carries, and the speaker-notes helper of the sample decks (templates/template-samples.ts) */
export const SAMPLE = 'Sample figures — replace with your own numbers before presenting.'
export const n = (speakerNotes: string) => ({ speakerNotes, sources: [] })
export interface R5Templates { rows: Row[]; samples: Record<string, SlideContent[]> }
export type { CategoryId, Row }
