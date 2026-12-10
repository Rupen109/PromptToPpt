import type { SlideContent } from '@prompttoppt/validation'
import { TOPIC_SAMPLES_A } from './topic-samples-a'
import { TOPIC_SAMPLES_B } from './topic-samples-b'
import { TOPIC_SAMPLES_C } from './topic-samples-c'
import { TOPIC_SAMPLES_D } from './topic-samples-d'
import { TOPIC_SAMPLES_E } from './topic-samples-e'
import { TOPIC_SAMPLES_F } from './topic-samples-f'

/**
 * TOPIC SAMPLE DECKS (SEO audit #19, 2026-12-10). 137 of the 217 designs have no deck of their own and showed their category's generic deck, so 12 to 17 template pages per category
 * carried identical slides, even though most of those designs are NAMED for a topic people search for ("Tech Radar", "Release Notes", "Annual Review"). A design listed here shows
 * that topic's own story instead. Order of use (templates/deck.ts): the design's own deck, else its topic deck, else its category's. These decks are generic compositions, like the category
 * decks, and compose cleanly in the design they are listed for; they are tested the same way (templates/topic-samples.test.ts, skeletons.test.ts). Add a deck for a template when
 * its topic is searched for (docs/seo/template-keywords-2026-12-10.md) and its words are not yet in a deck of its own.
 */
export const TOPIC_SAMPLES: Record<string, SlideContent[]> = { ...TOPIC_SAMPLES_A, ...TOPIC_SAMPLES_B, ...TOPIC_SAMPLES_C, ...TOPIC_SAMPLES_D, ...TOPIC_SAMPLES_E, ...TOPIC_SAMPLES_F }
