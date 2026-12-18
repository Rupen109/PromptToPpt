import { z } from 'zod'
import { themeMode } from '@prompttoppt/theme'
import { numberOf } from '../state.ts'
import { VALUES } from '../understand.ts'
import type { Capability } from './types.ts'

/**
 * "Keep slide 1 light", "make slide 4 dark", "make slide 3 like the rest" (docs/EDIT_WITH_AI_DESIGN_COPY_AND_SLIDE_MODE.md, part A): a slide's OWN light or dark mode.
 * Code only (no model writing): the editor's own command (setSlideMode) draws the slide again in the deck's colours worked out in that mode. The mode is a pin, so a
 * slide asked to be light stays light when the deck goes dark, in the same message or later. "deck" = follow the deck's mode again.
 * Runs after the deck's own design changes of the same message (PHASE), so the reply describes the deck as it will be.
 */
const list = (ns: number[]) => (ns.length === 1 ? `slide ${ns[0]}` : `slides ${ns.slice(0, -1).join(', ')} and ${ns[ns.length - 1]}`)

export const slideMode: Capability<z.infer<typeof VALUES.slide_mode>> = {
  family: 'slide_mode', values: VALUES.slide_mode, scope: 'slides', cost: 'action',
  async run(ctx, ids, v) {
    const deck = themeMode(ctx.virtual.theme)
    const want = v.mode === 'deck' ? null : v.mode
    const change: string[] = [], refused: string[] = [], already: number[] = [], ownColour: number[] = []
    for (const id of ids) {
      const s = ctx.virtual.slides.find((x) => x.id === id)
      if (!s) continue
      const n = numberOf(ctx.state, id)
      if (s.locked) { refused.push(`Slide ${n} is locked, so it keeps its look. Unlock it first if you want it ${want ?? "to follow the deck's mode"}.`); continue }
      if ((s.mode ?? null) === want) { already.push(n); continue }
      if (s.ownLook && s.background && s.background.type !== 'image') ownColour.push(n)
      change.push(id)
    }
    const alreadyText = already.length ? [want ? `${list(already)[0]!.toUpperCase()}${list(already).slice(1)} ${already.length === 1 ? 'is' : 'are'} already ${want}.` : `${list(already)[0]!.toUpperCase()}${list(already).slice(1)} already follow${already.length === 1 ? 's' : ''} the deck's mode.`] : []
    if (!change.length) return { ops: [], refused, already: alreadyText }
    const ns = change.map((id) => numberOf(ctx.state, id))
    const applied = want
      ? want === deck
        ? `${list(ns)[0]!.toUpperCase()}${list(ns).slice(1)} will stay ${want} even when the deck's mode changes`
        : `Made ${list(ns)} ${want} (the rest of the deck stays ${deck})`
      : `${list(ns)[0]!.toUpperCase()}${list(ns).slice(1)} ${ns.length === 1 ? 'follows' : 'follow'} the deck's ${deck} mode again`
    const notes = ownColour.length ? [`${list(ownColour)[0]!.toUpperCase()}${list(ownColour).slice(1)} had a background colour of ${ownColour.length === 1 ? 'its' : 'their'} own; it now takes the ${want ?? deck} background. Tell me a colour if you want one again.`] : []
    return { ops: [], applied: [applied], refused, already: alreadyText, ...(notes.length ? { notes } : {}), slideOps: { slideModes: [{ slideIds: change, mode: want }] } }
  },
}
