import { MAX_DECK_SLIDES, OFFERED_LANGUAGE_CODES, aspectRatioSchema } from '@prompttoppt/validation'
import { z } from 'zod'
import { onceFor } from '../../assistant/operations.ts'
import { DECK_KINDS, DECK_KINDS_EXPLAINED } from '../../decks/designs.ts'
import { createFromContent } from '../../decks/from-content.ts'
import { ownLatest } from '../../decks/read.ts'
import { requestIdFor } from '../request-id.ts'
import { appSlideSchema, toContent } from '../slides.ts'
import { ToolRefusal, editorUrl, tool } from '../tool.ts'

export const createPresentation = tool({
  title: 'Create a presentation',
  description: [
    "Creates a new, designed presentation in the person's SlidesDone account from slides you write, and returns a link to open and edit it.",
    'You write the words; SlidesDone does the layout, design and photos. Start with a "title" slide and end with a "thank-you" slide, choose the layout that suits each slide\'s content, and vary them.',
    'Use only figures, names and quotations the person gave you or that are in the conversation: never invent them. Afterwards ask the person to check the figures.',
  ].join(' '),
  input: z.object({
    title: z.string().trim().min(1).max(200),
    about: z.string().trim().min(2).max(120).describe('The subject in a few plain English words, whatever language the slides are in; used to find photos and a design'),
    category: z.enum(DECK_KINDS).describe(`The kind of deck. ${DECK_KINDS_EXPLAINED}`),
    designId: z.string().min(1).max(80).optional().describe('From find_designs; left out, a fitting one is chosen'),
    brandKitId: z.string().min(1).max(64).optional().describe('From list_brand_kits, when the person wants their own brand: its colours, fonts and logo go on the design'),
    language: z.enum(OFFERED_LANGUAGE_CODES).default('en').describe('The language the slides are written in'),
    aspectRatio: aspectRatioSchema.default('16:9'),
    slides: z.array(appSlideSchema).min(1).max(MAX_DECK_SLIDES),
  }),
  output: z.object({ id: z.string(), title: z.string(), slides: z.number().int(), design: z.string(), url: z.string(), notes: z.array(z.string()) }),
  changes: 'adds', repeatable: true, card: true,
  run: async (input, { userId, clientId }) => {
    const { slides, ...rest } = input
    const r = await onceFor(userId, requestIdFor(clientId, input), () => createFromContent(userId, { ...rest, contents: slides.map((s) => toContent(s)) }), async (made) => (await ownLatest(made.id, userId)) !== 'missing')
    if (r.state === 'running') throw new ToolRefusal('This presentation is still being made. Call create_presentation again with the same slides in a few seconds to get its link.')
    return { ...r.answer, url: editorUrl(r.answer.id) }
  },
})
