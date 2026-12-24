import { MAX_DECK_SLIDES } from '@prompttoppt/validation'
import { z } from 'zod'
import { onceFor } from '../../assistant/operations.ts'
import { ConflictError } from '../../billing/errors.ts'
import { changeDesign, changeSlides, type OpenDeck } from '../../decks/change.ts'
import type { Caller } from '../access.ts'
import { requestIdFor } from '../request-id.ts'
import { appSlideSchema, rewrittenSlideSchema, toContent } from '../slides.ts'
import { ToolRefusal, deckId, editorUrl, notFound, openDeck, tool } from '../tool.ts'

const revision = z.number().int().min(1).describe('The revision from get_presentation, or from your last change to this presentation')
const slideId = z.string().min(1).max(64).describe('The id of a slide, from get_presentation')
const after = z.string().min(1).max(64).nullable().describe('The id of the slide it comes after; null puts it first')
const changed = { id: z.string(), title: z.string(), slides: z.number().int(), revision: z.number().int().describe('Use this one for the next change'), url: z.string(), notes: z.array(z.string()) }

/** Runs one change once: a repeat of the same call gets the same answer, and a deck someone changed since it was read is left alone. */
async function change<T extends object>(name: string, input: { presentationId: string; revision: number }, { userId, clientId }: Caller, work: (deck: OpenDeck) => Promise<T | null>) {
  const r = await onceFor(userId, requestIdFor(clientId, name, input), async () => {
    const deck = await openDeck(input.presentationId, userId)
    if (deck.revision !== input.revision) throw new ConflictError('This presentation was changed elsewhere.', { currentRevision: deck.revision })
    const done = await work(deck)
    if (!done) throw notFound() // (deleted while it was being changed)
    return done
  }, async () => true)
  if (r.state === 'running') throw new ToolRefusal(`This change is still being made. Call ${name} again with the same input in a few seconds.`)
  return { ...r.answer, id: input.presentationId, url: editorUrl(input.presentationId) }
}

export const updateSlides = tool({
  title: 'Change slides',
  description: [
    "Changes the slides of one of the person's SlidesDone presentations: rewrite, add, move or remove; or gives the presentation another title. Read it with get_presentation first. The changes are made in the order given, all of them or none; slides you do not name stay exactly as they are.",
    'Change only what the person asked for. A rewrite replaces all the words of that slide, so give back the ones that should stay; its photo and speaker notes stay unless you give new ones. Ask before you remove a slide or rewrite one marked arrangedByHand.',
    'Never invent figures, names or quotations. The person can go back to the version before your change in SlidesDone (Version history).',
  ].join(' '),
  input: z.object({
    presentationId: deckId, revision,
    title: z.string().trim().min(1).max(200).optional().describe('A new title for the whole presentation, only when asked'),
    changes: z.array(z.discriminatedUnion('do', [
      z.object({ do: z.literal('rewrite'), slideId, slide: rewrittenSlideSchema }).strict(),
      z.object({ do: z.literal('add'), after, slide: appSlideSchema }).strict(),
      z.object({ do: z.literal('move'), slideId, after }).strict(),
      z.object({ do: z.literal('remove'), slideId }).strict(),
    ])).max(MAX_DECK_SLIDES).default([]),
  }).refine((x) => x.changes.length > 0 || x.title !== undefined, 'Give at least one change, or a new title.'),
  output: z.object({ ...changed, added: z.array(z.object({ id: z.string(), slide: z.number().int() })) }),
  changes: 'replaces', repeatable: true, card: true,
  run: (input, caller) => change('update_slides', input, caller, (deck) => {
    const was = new Map(deck.doc.slides.map((s) => [s.id, s.content]))
    return changeSlides(deck, input.changes.map((c) => {
      if (c.do === 'rewrite') return { do: c.do, slideId: c.slideId, content: toContent(c.slide, was.get(c.slideId)) }
      return c.do === 'add' ? { do: c.do, after: c.after, content: toContent(c.slide) } : c
    }), { title: input.title })
  }),
})

export const changeDesignTool = tool({
  title: 'Change the design',
  description: "Puts one of the person's presentations in another SlidesDone design (colours, fonts, layouts), in one of their brand kits, or both. Every word stays. Find a design with find_designs, a brand kit with list_brand_kits. The person can go back in SlidesDone (Version history).",
  input: z.object({
    presentationId: deckId, revision,
    designId: z.string().min(1).max(80).optional().describe('From find_designs; left out, the design stays and only the brand is put on it'),
    brandKitId: z.string().min(1).max(64).optional().describe('From list_brand_kits'),
  }).refine((x) => x.designId !== undefined || x.brandKitId !== undefined, 'Give a designId, a brandKitId, or both.'),
  output: z.object({ ...changed, design: z.string() }),
  changes: 'replaces', repeatable: true, card: true,
  run: async (input, caller) => { const { added: _none, ...r } = await change('change_design', input, caller, (deck) => changeDesign(deck, input)); return r },
})
