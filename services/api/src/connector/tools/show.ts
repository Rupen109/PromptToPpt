import { aspectRatioSchema, type Slide } from '@prompttoppt/validation'
import { z } from 'zod'
import { getEntitlements } from '../../billing/entitlements.ts'
import { part } from '../part.ts'
import { deckId, editorUrl, openDeck, tool } from '../tool.ts'

export const showPresentation = tool({
  title: 'Show a presentation',
  description: "Shows one of the person's SlidesDone presentations as slides they can page through in the chat. Use it when they want to see a presentation. In an app that cannot show it, give them the link instead.",
  input: z.object({ presentationId: deckId }),
  output: z.object({ id: z.string(), title: z.string(), slides: z.number().int(), url: z.string() }),
  changes: 'nothing', repeatable: true, card: true,
  run: async ({ presentationId }, { userId }) => {
    const { doc } = await openDeck(presentationId, userId)
    return { id: presentationId, title: doc.title, slides: doc.slides.length, url: editorUrl(presentationId) }
  },
})

/** Claude keeps an answer over about 150,000 characters for itself instead of passing it to the card: a deck is drawn in parts that stay well under that. */
const DRAW_CHARS = 90_000
/** what the slide renderer draws from, without the words only we work with (notes, sources, checks, the content it was composed from) */
const drawn = ({ id, layoutId, background, elements, themeOverrides, brand, mode, hidden, ownLook }: Slide) =>
  ({ id, layoutId, background, elements, themeOverrides, brand, mode, hidden, ownLook })

export const drawPresentation = tool({
  title: 'Draw the preview',
  description: 'Drawing instructions for the preview card of a presentation. Only the card uses it; to read a presentation use get_presentation.',
  input: z.object({ presentationId: deckId, fromSlide: z.number().int().min(1).max(500).default(1) }),
  output: z.object({
    id: z.string(), title: z.string(), url: z.string(), revision: z.number().int(), slideCount: z.number().int(), nextSlide: z.number().int().optional(),
    aspectRatio: aspectRatioSchema, theme: z.record(z.string(), z.unknown()), watermark: z.boolean(), slides: z.array(z.record(z.string(), z.unknown())),
  }),
  changes: 'nothing', repeatable: true, forCard: true,
  run: async ({ presentationId, fromSlide }, { userId }) => {
    const [{ doc, revision }, ent] = await Promise.all([openDeck(presentationId, userId), getEntitlements(userId)])
    const { items, next } = part(doc.slides.map(drawn), fromSlide, DRAW_CHARS)
    return {
      id: presentationId, title: doc.title, url: editorUrl(presentationId), revision, slideCount: doc.slides.length, ...(next ? { nextSlide: next } : {}),
      aspectRatio: doc.aspectRatio, theme: doc.theme, watermark: ent.features.watermark, slides: items,
    }
  },
})
