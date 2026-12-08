/**
 * The SHARED COMPOSITION POOL (docs/TEMPLATE_REDESIGN_PLAN.md "Round 8"): the building blocks are round 5's (layout/r5/kit.ts), in one import.
 * A pool composition is drawn by many templates (each template's own layout set picks one per slide type, templates/layout-assignments.ts), so it must look right in ANY
 * template: light or dark, every card, header and photo style, every font pair. It takes its colours, fonts, corner radius and card treatment from the template.
 */
export * from '../r5/kit'
import type { SlideContent } from '@prompttoppt/validation'
import type { R5Variant } from '../r5/kit'

/**
 * Which template characters a composition suits (the assignment prefers a match):
 *  · bold      big type, solid colour fields, heavy shapes (sticker / shadow cards, uppercase or black headings, saturated dark decks)
 *  · clean     calm grids, soft cards, plenty of space (the neutral corporate look)
 *  · editorial hairlines, rules, numerals, serif-friendly, open layouts without boxes (outline / paper cards, duo / italic headers)
 */
export type Mood = 'bold' | 'clean' | 'editorial'
export type PoolVariant = R5Variant & { mood: readonly Mood[] }
/** the slide types the pool draws (covers are separate: title, section-divider and thank-you) */
export type PoolLayout = Exclude<SlideContent['layout'], 'title' | 'section-divider' | 'thank-you' | 'morph' | 'morph-template'>
export type PoolSet = Partial<Record<PoolLayout, Record<string, PoolVariant>>>
