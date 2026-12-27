import { planHierarchy, planPolish, polishLeftovers, slideAttention } from '@prompttoppt/theme'
import type { ElementChange, Presentation, Slide, Theme } from '@prompttoppt/validation'
import { lockedSlides } from './preflight.ts'
import { numberOf } from '../state.ts'
import { VALUES } from '../understand.ts'
import type { AssistOperation } from '../../ai/ai-assist.ts'
import type { Capability } from './types.ts'
import type { z } from 'zod'

/**
 * POLISH ONE SLIDE (docs/EDIT_WITH_AI_AUDIT.md, pass F): "make slide 3 more professional", "tidy this slide", "make it look cleaner". Done by code, no model, every word kept
 * (packages/theme/src/assist/polish.ts plans it): a slide arranged by hand gets its boxes lined up, evenly spaced, one body size and a title that stands out, anything off the slide
 * brought back, words that do not fit made to fit; a slide its design laid out keeps its layout and only gets real problems fixed. Hard-to-read text gets the readability fix.
 * What it cannot fix for certain (boxes on top of each other) is said, and the WORDS are offered as the next step (a separate, priced writing task the person chooses).
 */
/** words that say the person does not like how the slide looks, without saying what to change */
const ONLY_TIDY = /\b(tid(?:y|ied|ier)|clean(?:ed)?(?:\s+up)?|neat(?:en|er)?|align(?:ed|ment)?|line\s+up|spacing|straighten)\b/i // (asked only to tidy: "already tidy" is the whole answer; any other wish about how a slide looks is not answered by it)
const LEFTOVER: Record<string, string> = {
  overlap: 'two boxes sit on top of each other (move one, or ask for a new layout)',
  picture_shape: 'a picture is squeezed out of shape',
  empty_slide: 'the slide is empty',
}

/** a slide tidying would change nothing on (its design laid it out, or its boxes already line up), and that reads well */
export const nothingToTidy = (s: Slide, theme: Theme, aspect: Presentation['aspectRatio']): boolean =>
  !planPolish(s, theme, aspect).changes.length && !slideAttention(s, theme, aspect).some((a) => a.code === 'contrast' && a.fix === 'readable')

export const polish: Capability<z.infer<typeof VALUES.polish>> = {
  family: 'polish', values: VALUES.polish, scope: 'slides', cost: 'action',
  preflight: lockedSlides,
  async run(ctx, ids, v) {
    const elementChanges: ElementChange[] = []
    const ops: AssistOperation[] = []
    const notes: string[] = [], already: string[] = [], refused: string[] = [], applied: string[] = []
    const theme = ctx.virtual.theme, aspect = ctx.virtual.aspectRatio
    // "improve the hierarchy": the title clearly larger than the body text, by code (packages/theme polish.ts planHierarchy); said with the real sizes
    if (v?.focus === 'hierarchy') {
      for (const id of ids) {
        const s = ctx.virtual.slides.find((x) => x.id === id)
        const n = numberOf(ctx.state, id) || ctx.virtual.slides.findIndex((x) => x.id === id) + 1
        if (!s) continue
        const h = planHierarchy(s, theme)
        if (h.already) { already.push(`Slide ${n}: ${h.already}`); continue }
        if (h.why) { refused.push(`Slide ${n}: I left it: ${h.why}.`); continue }
        elementChanges.push(...h.changes)
        applied.push(`Made the title stand out on slide ${n}`)
        notes.push(`Slide ${n}: ${h.did.join(', ')}. Every word is kept.`)
      }
      return { ops, applied, notes, already, refused, slideOps: { elementChanges } }
    }
    for (const id of ids) {
      const s = ctx.virtual.slides.find((x) => x.id === id)
      const n = numberOf(ctx.state, id) || ctx.virtual.slides.findIndex((x) => x.id === id) + 1
      if (!s) continue
      if (s.locked) { refused.push(`Slide ${n} is locked; skipped.`); continue }
      if (s.writing) { refused.push(`Slide ${n} is still being written; try again when it is finished.`); continue }
      const plan = planPolish(s, theme, aspect)
      const hard = slideAttention(s, theme, aspect).some((a) => a.code === 'contrast' && a.fix === 'readable')
      if (hard) { ops.push({ op: 'fix_readability', slideId: id }); plan.did.push('made hard-to-read text readable') }
      const left = polishLeftovers(s, theme, aspect).flatMap((c) => (LEFTOVER[c] ? [LEFTOVER[c]] : []))
      if (left.length) notes.push(`Slide ${n}: ${left.join('; ')}. I left that for you to decide.`)
      if (!plan.changes.length && !hard) {
        already.push(plan.designed
          ? `Slide ${n} already follows its design (its spacing, alignment and text sizes come from the layout), so there was nothing to tidy. For a different look, ask for another layout, for example "make slide ${n} a two-column layout".`
          : `Slide ${n} is already tidy: its boxes line up, its text fits and its sizes match.`)
        continue
      }
      elementChanges.push(...plan.changes)
      if (plan.changes.length) applied.push(`Tidied slide ${n}`) // (the route needs a line per changed slide; the editor's verified claims replace it)
      if (plan.did.length) notes.push(`Slide ${n}: ${plan.did.join(', ')}. Every word is kept.`)
    }
    // "make it better", "it looks boring" on ONE slide its design laid out: tidying finds nothing, but the person is not happy with it. "Nothing needed changing" would
    // dismiss them (suite 177 V1/V2, 2026-12-24): the ways that DO change it are offered as a question (free), each a message they can send with one click.
    if (!elementChanges.length && !ops.length && !refused.length && ids.length === 1 && already.length === 1 && !ctx.chosen && !ONLY_TIDY.test(ctx.instruction) && ctx.instruction.length <= 80) {
      const s = ctx.virtual.slides.find((x) => x.id === ids[0])
      const n = numberOf(ctx.state, ids[0]!)
      if (s && n && s.layoutId !== 'morph-template') {
        const points = Object.values((s.content ?? {}) as Record<string, unknown>).some((v) => Array.isArray(v) && v.length >= 2)
        const pictured = s.elements.some((e) => e.type === 'image' && !e.decorative)
        const options = [
          { label: 'A different layout', reply: `Give slide ${n} a different layout that suits its words` },
          { label: 'Livelier words', reply: `Rewrite the words of slide ${n} so they are livelier and more engaging` },
          ...(points ? [{ label: 'Icons on its points', reply: `Add icons to the points of slide ${n}` }] : []),
          ...(pictured ? [] : [{ label: 'A photo', reply: `Add a photo that fits slide ${n}` }]),
        ]
        return { ops: [], ask: { text: `Slide ${n} already follows its design, so there is nothing to tidy. What would make it better for you?`, options } }
      }
    }
    const words = ids.flatMap((id) => { const s = ctx.virtual.slides.find((x) => x.id === id); return s && !s.locked && !s.writing ? [numberOf(ctx.state, id)] : [] }).filter((n) => n > 0)
    const which = words.length === 1 ? `slide ${words[0]}` : `slides ${words.join(', ')}`
    return {
      ops, applied, notes, already, refused,
      slideOps: { elementChanges },
      // the words are a separate, priced writing task: offered, never done unasked
      ...(words.length && words.length <= 5 ? { next: [`Rewrite the words of ${which} so they read more professionally`] } : {}),
    }
  },
}
