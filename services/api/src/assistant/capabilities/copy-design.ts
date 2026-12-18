import { z } from 'zod'
import { placeIntoDesign, planLooksLikeTitleSlide, slideTheme } from '@prompttoppt/theme'
import { numberOf } from '../state.ts'
import { VALUES } from '../understand.ts'
import type { Capability } from './types.ts'

/**
 * "Make slide 3 look like this" with a picture of a slide attached (docs/EDIT_WITH_AI_DESIGN_COPY_AND_SLIDE_MODE.md, part B; Gold and Premium: plan feature
 * `referenceDesign`, checked before anything runs). The picture is read ONCE into a design plan (layout only, never its words: assistant/design-read.ts, kept with the
 * picture), its colours come from its pixels, and CODE places each slide's own words, pictures and charts into it (packages/theme assist/design-copy.ts): every word
 * kept, never under 11 pt. A slide that cannot hold its words in that design is named with the reason and left as it is. The slide becomes arranged by hand (its boxes
 * are its own now), and one Undo puts it back whole.
 * Priced as writing: one AI edit, plus the per-slide price for each further slide laid out (the vision read is inside it).
 */
const TITLE_LAYOUTS = new Set(['title', 'section-divider', 'thank-you'])
const list = (ns: number[]) => (ns.length === 1 ? `slide ${ns[0]}` : `slides ${ns.slice(0, -1).join(', ')} and ${ns[ns.length - 1]}`)
/** at most this many slides in one message (one vision read, then code per slide) */
const MAX_SLIDES = 30

export const copyDesign: Capability<z.infer<typeof VALUES.copy_design>> = {
  family: 'copy_design', values: VALUES.copy_design, scope: 'slides', cost: 'writing',
  async run(ctx, ids, v) {
    const pics = ctx.attached.filter((i) => i.type === 'image' && !!i.url)
    // the picture sent with this message; or one whose design this deck copied before (named by code: "make slide 4 like slide 3"), else the newest of those
    const earlier = ctx.designPictures ?? []
    const pic = pics.find((i) => i.id === v.attached) ?? earlier.find((i) => i.id === v.attached) ?? (pics.length === 1 ? pics[0] : !pics.length ? earlier[0] : undefined)
    if (!pic) return { ops: [], refused: [pics.length ? 'Tell me which of the attached pictures has the design you want.' : 'Attach a picture of the slide whose design you want (a JPG or PNG) to this message, and tell me which slides to lay out like it.'] }
    if (!ctx.readDesign) return { ops: [], refused: ['I could not read the picture just now, so nothing was changed. Please try again.'] }
    const read = await ctx.readDesign(pic).catch(() => null)
    if (!read) return { ops: [], refused: [`I could not see a slide layout in ${pic.title}, so nothing was changed. A picture of one whole slide works best.`] }
    // not a slide at all (a photo of a product, a place, a person): there is no layout to copy; what CAN be done with the picture is offered
    if ('notSlide' in read) return { ops: [], refused: ['Your picture does not look like a slide, so there is no layout to copy and nothing was changed. I can use its colours ("use the colours of this picture") or put it on a slide ("put this picture on slide 3").'] }
    const titleLike = planLooksLikeTitleSlide(read.plan)
    const several = ids.length > 1
    const copies: { slideId: string; elements: unknown[]; background: unknown; sourceId: string }[] = []
    const done: number[] = [], refused: string[] = [], notes = new Set<string>(), skipped: number[] = []
    for (const id of ids.slice(0, MAX_SLIDES)) {
      const s = ctx.virtual.slides.find((x) => x.id === id)
      if (!s) continue
      const n = numberOf(ctx.state, id)
      if (s.locked) { refused.push(`Slide ${n} is locked, so it keeps its design.`); continue }
      if (s.writing) { refused.push(`Slide ${n} is still being written; ask again when it is ready.`); continue }
      // over several slides, a cover is laid out only like a cover and a content slide only like a content slide (a single named slide is tried as asked)
      const isTitle = TITLE_LAYOUTS.has(s.content?.layout ?? s.layoutId)
      if (several && isTitle !== titleLike) { skipped.push(n); continue }
      const r = placeIntoDesign({ slide: s, plan: read.plan, colours: read.colours ?? undefined, theme: slideTheme(ctx.virtual.theme, s), aspect: ctx.virtual.aspectRatio, newId: ctx.newId })
      if (r.refused) { refused.push(`Slide ${n}: ${r.refused} I left it as it was.`); continue }
      copies.push({ slideId: id, elements: r.elements, background: r.background, sourceId: pic.id })
      r.notes.forEach((x) => notes.add(`Slide ${n}: ${x}`))
      done.push(n)
    }
    if (ids.length > MAX_SLIDES) refused.push(`I lay out up to ${MAX_SLIDES} slides at a time; ask again for the rest.`)
    if (skipped.length) notes.add(`${list(skipped)[0]!.toUpperCase()}${list(skipped).slice(1)} ${skipped.length === 1 ? 'is a' : 'are'} ${titleLike ? 'content' : 'title'} slide${skipped.length === 1 ? '' : 's'} and your picture shows a ${titleLike ? 'title' : 'content'} slide, so I left ${skipped.length === 1 ? 'it' : 'them'} as ${skipped.length === 1 ? 'it was' : 'they were'}.`)
    if (!copies.length) return { ops: [], refused, ...(notes.size ? { notes: [...notes] } : {}) }
    return {
      ops: [], refused, written: copies.length,
      // (the picture's title is what its reader saw IN it, often the slide's own heading: "your picture" names it without quoting another slide's words)
      applied: [`Laid out ${list(done)} like ${pics.includes(pic) ? 'your picture' : 'the picture you sent before'}, with ${done.length === 1 ? 'its' : 'their'} own words`],
      ...(notes.size ? { notes: [...notes] } : {}),
      slideOps: { designCopies: copies as never },
    }
  },
}

/**
 * "Make slide 4 like slide 3" (or "do the same for slide 4") where slide 3 was laid out like a picture of a slide: the layout task cannot copy a slide arranged by hand,
 * and what the person means is that same design. Such a layout task (its `like` slide carries `designFrom`, still arranged by hand, no layout named) becomes the copy of
 * that picture, on the same slides. Decided from the deck (where the slide's design came from), never from the words. Pure (tested).
 */
export function likeCopiedSlide<I extends { tasks: import('../understand.ts').Task[] }>(intent: I, slides: { designFrom?: string | undefined; manual?: boolean | undefined }[], known: string[]): I {
  if (!known.length) return intent
  return { ...intent, tasks: intent.tasks.map((t) => {
    const v = t.values as { like?: number; layout?: string }
    if (t.family !== 'layout' || v.layout || v.like === undefined) return t
    const from = slides[v.like - 1]
    return from?.manual && from.designFrom && known.includes(from.designFrom) ? { ...t, family: 'copy_design', values: { attached: from.designFrom } } as typeof t : t
  }) }
}
