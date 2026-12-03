import type { AspectRatio, SlideContent, Theme } from '@prompttoppt/validation'
import { harmonizeType } from './harmonize'
import { composeSlide, type ComposeOptions, type IdGen } from './index'
import { defaultId } from './primitives'

/** One designed slide to compose: its words, the theme it is drawn in (the deck's, with the slide's own brand when it has one) and its picture options. */
export interface DesignedSlide { content: SlideContent; theme: Theme; opts?: ComposeOptions | undefined }

/**
 * THE DECK ENGINE: composes a deck's designed slides in a design the way that design builds its own deck. Every slide type takes the composition the design names for it
 * (`style.layouts`; the cover, section openers and closing slide through `layouts.title`), plain bullet slides rotate through their looks in deck order so neighbours differ,
 * and like text shares one size across the deck (harmonizeType).
 *
 * One engine for every place a whole deck is drawn in a design: a template's own deck (templates/deck.ts composeDeck), and a template, theme, palette, font or design
 * setting applied to an existing deck, from the editor's Style panel or from the assistant (both apply the new theme with the editor's applyThemeObject, which calls this).
 * So switching a deck to template B gives the slides B would have built from the same words. Pure; the words, figures and pictures come only from `content` and `opts`.
 */
export function composeDesigned(items: readonly DesignedSlide[], aspect: AspectRatio, idGen: IdGen = defaultId) {
  let plain = 0
  return harmonizeType(items.map(({ content, theme, opts }) => composeSlide(content, theme, aspect, idGen, content.layout === 'title-body' ? { ...opts, variant: plain++ } : opts ?? {})))
}
