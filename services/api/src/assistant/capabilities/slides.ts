import type { z } from 'zod'
import { MAX_DECK_SLIDES } from '@prompttoppt/validation'
import { lockedSlides } from './preflight.ts'
import { numberOf } from '../state.ts'
import { VALUES } from '../understand.ts'
import { removeProposal } from './restructure.ts'
import { sceneMoveNote } from './template-notes.ts'
import type { Capability, RunCtx, Step } from './types.ts'

/** Managing slides (delete, move, duplicate, lock) and the assistant's history (undo, rebuild, enrich): all done by code. */

/** deleting this many slides (or more) in one message is confirmed first */
export const DELETE_CONFIRM_AT = 3
const n = (ctx: RunCtx, id: string) => numberOf(ctx.state, id) || ctx.virtual.slides.findIndex((s) => s.id === id) + 1
const list = (ns: number[]) => (ns.length === 1 ? `slide ${ns[0]}` : `slides ${ns.slice(0, -1).join(', ')} and ${ns.at(-1)}`)

/** the slide the words say something goes BEFORE ("before slide 7", "before the team slide"), found the way a named slide is found; null when the words name none */
const BEFORE_HI = /\bslide\s+(\d+)\s+(?:se|ke)\s+(?:pehle|pahle)\b/i // ("slide 5 se pehle" = before slide 5)
const BEFORE = /\bbefore\s+(?:slide\s+(\d+)|(?:the\s+)?(?:slide\s+(?:about|on)\s+)?([\p{L}][\p{L}\s'&-]{1,40}?)\s+(?:slide|page)\b|(?:the\s+)?([\p{L}][\p{L}\s'&-]{1,40}?)(?=[.,!?]|$))/iu
export function beforeSlide(ctx: Pick<RunCtx, 'resolveAnchor' | 'virtual'>, instruction: string): string | null {
  const hi = BEFORE_HI.exec(instruction)
  if (hi) return ctx.virtual.slides[Number(hi[1]) - 1]?.id ?? null
  const m = BEFORE.exec(instruction)
  if (!m) return null
  if (m[1]) return ctx.virtual.slides[Number(m[1]) - 1]?.id ?? null
  const text = (m[2] ?? m[3] ?? '').trim()
  if (!text || /^(it|that|this|them|everything|anything|the end|the start)$/i.test(text)) return null
  const r = ctx.resolveAnchor([{ by: 'title', text }])
  return r.ok && r.ids.length === 1 ? r.ids[0]! : null
}

export const removeSlide: Capability<z.infer<typeof VALUES.remove_slide>> = {
  preflight: lockedSlides,
  family: 'remove_slide', values: VALUES.remove_slide, scope: 'slides', cost: 'action',
  async run(ctx, ids) {
    const notes: string[] = [], refused: string[] = []
    const ok = ids.filter((id) => { const s = ctx.virtual.slides.find((x) => x.id === id); if (s?.locked) refused.push(`Slide ${n(ctx, id)} is locked, so I kept it.`); return s && !s.locked })
    if (ok.length >= ctx.virtual.slides.length) return { ops: [], refused: ["I can't delete every slide — a presentation needs at least one."] }
    if (!ok.length) return { ops: [], refused }
    // deleting several slides at once is shown first and confirmed (one or two are done directly, as asked)
    if (ok.length >= DELETE_CONFIRM_AT) return { ...removeProposal(ctx, ok, `You asked me to delete ${ok.length} slides:`), refused }
    const sceneNote = sceneMoveNote(ctx.virtual, ok, 'delete')
    return { ops: [], refused, notes: [...notes, ...(sceneNote ? [sceneNote] : [])], slideOps: { removals: ok }, applied: [`Deleted ${list(ok.map((id) => n(ctx, id)))}`] }
  },
}

/** the order of the slides once these moves are done, one after the other */
export function orderAfter(order: string[], moves: { slideId: string; afterSlideId: string | null }[]): string[] {
  return moves.reduce((o, m) => { const rest = o.filter((id) => id !== m.slideId); rest.splice(m.afterSlideId === null ? 0 : rest.indexOf(m.afterSlideId) + 1, 0, m.slideId); return rest }, order)
}

export const moveSlide: Capability<z.infer<typeof VALUES.move_slide>> = {
  family: 'move_slide', values: VALUES.move_slide, scope: 'slides', cost: 'action',
  async run(ctx, ids, v) {
    // exchanging the places of two slides: the first goes where the second was, the second where the first was (done as moves, in this order, so each one is checked on the saved deck)
    if (v.where === 'swap') {
      if (ids.length !== 2) return { ops: [], refused: [`Swapping needs exactly two slides, and ${ids.length === 0 ? 'none were' : `${ids.length} were`} named: say which two, for example "swap slides 3 and 5".`] }
      const order = ctx.virtual.slides.map((x) => x.id)
      const [a, b] = ids[0] && order.indexOf(ids[0]) < order.indexOf(ids[1]!) ? [ids[0]!, ids[1]!] : [ids[1]!, ids[0]!]
      const ia = order.indexOf(a), ib = order.indexOf(b)
      const moves = ib === ia + 1
        ? [{ slideId: b, afterSlideId: order[ia - 1] ?? null }]
        : [{ slideId: b, afterSlideId: order[ia - 1] ?? null }, { slideId: a, afterSlideId: order[ib - 1]! }]
      return { ops: [], slideOps: { moves }, applied: [`Swapped slides ${ia + 1} and ${ib + 1}`] }
    }
    // the slides named, in the opposite order, in the places they already hold (a wrong order is never half of it: only the two ends swapped)
    if (v.where === 'reverse') {
      if (ids.length < 2) return { ops: [], refused: ['Reversing the order needs two slides or more: say which, for example "slides 3 to 6".'] }
      const now = ctx.virtual.slides.map((x) => x.id), places = now.flatMap((id, i) => (ids.includes(id) ? [i] : []))
      const want = [...now]; places.forEach((at, k) => { want[at] = now[places[places.length - 1 - k]!]! })
      const moves: { slideId: string; afterSlideId: string | null }[] = []
      const order = [...now]
      want.forEach((id, i) => { if (order[i] === id) return; order.splice(order.indexOf(id), 1); order.splice(i, 0, id); moves.push({ slideId: id, afterSlideId: want[i - 1] ?? null }) })
      return { ops: [], slideOps: { moves }, applied: [`Put ${list(places.map((i) => i + 1))} in reverse order`] }
    }
    let anchor: string | null
    if (v.where === 'start') anchor = null
    else if (v.where === 'end') anchor = [...ctx.virtual.slides].reverse().find((s) => !ids.includes(s.id))?.id ?? null
    else {
      const r = v.after ? ctx.resolveAnchor([v.after]) : { ok: false as const, refuse: 'Tell me after which slide it should go.' }
      if (!r.ok) return { ops: [], refused: ['refuse' in r ? r.refuse : r.ask.text] }
      anchor = r.ids.at(-1) ?? null
      // "put the roadmap slide BEFORE the team slide" planned as "after the team slide" (suite 177 N1, 2026-12-24): the words name the slide it goes before; when the plan's
      // anchor IS that slide, it goes after the slide before it (or to the start). An anchor the plan already moved back by one is left as it is.
      const before = beforeSlide(ctx, ctx.instruction)
      if (before && anchor === before && !/\bafter\b/i.test(ctx.instruction)) {
        const order = ctx.virtual.slides.map((s) => s.id).filter((id) => !ids.includes(id))
        anchor = order[order.indexOf(before) - 1] ?? null
      }
      if (anchor && ids.includes(anchor)) return { ops: [], refused: ['A slide cannot be moved after itself.'] }
    }
    // the moved slides keep their own order after the anchor
    const moves: { slideId: string; afterSlideId: string | null }[] = []
    let prev = anchor
    for (const id of ids) { moves.push({ slideId: id, afterSlideId: prev }); prev = id }
    // a move that leaves every slide where it is changes nothing: said as already so, never "Done — moved" (suite 177 N1: "Moved slide 8 after slide 7" on slide 8)
    const now = ctx.virtual.slides.map((s) => s.id)
    const after = orderAfter(now, moves)
    if (after.join() === now.join()) {
      // WHERE it already is, in the words of the request ("already right before slide 8"): "already there" alone was doubted by the check (round 7, 2026-12-25)
      const next = now[now.indexOf(ids.at(-1)!) + 1]
      const said = beforeSlide(ctx, ctx.instruction)
      const place = said && next === said ? `right before slide ${n(ctx, said)}` : anchor ? `right after slide ${n(ctx, anchor)}` : v.where === 'end' ? 'at the end' : 'at the start'
      return { ops: [], already: [`${list(ids.map((id) => n(ctx, id)))[0]!.toUpperCase()}${list(ids.map((id) => n(ctx, id))).slice(1)} ${ids.length === 1 ? 'is' : 'are'} already ${place}, so nothing was moved.`] }
    }
    const where = v.where === 'start' ? 'to the start' : v.where === 'end' ? 'to the end' : `after slide ${anchor ? n(ctx, anchor) : 1}`
    const sceneNote = sceneMoveNote(ctx.virtual, ids, 'move')
    return { ops: [], ...(sceneNote ? { notes: [sceneNote] } : {}), slideOps: { moves }, applied: [`Moved ${list(ids.map((id) => n(ctx, id)))} ${where}`] }
  },
}

export const duplicateSlide: Capability<z.infer<typeof VALUES.duplicate_slide>> = {
  family: 'duplicate_slide', values: VALUES.duplicate_slide, scope: 'slides', cost: 'action',
  async run(ctx, ids, v) {
    const copies = v.count ?? 1, room = Math.max(0, (ctx.maxSlides ?? MAX_DECK_SLIDES) - ctx.virtual.slides.length)
    if (copies > 1 && ids.length * copies > room) return { ops: [], refused: [`That would make ${ids.length * copies} more slides, and this deck has room for ${room}, so I copied nothing.`] }
    const duplicates = ids.slice(0, 10).flatMap((id) => Array.from({ length: copies }, () => ({ slideId: id, newId: ctx.newId() })))
    return { ops: [], slideOps: { duplicates }, added: duplicates.map((d) => d.newId), applied: [`Duplicated ${list(ids.slice(0, 10).map((id) => n(ctx, id)))}${copies > 1 ? ` (${copies} copies)` : ''}`] }
  },
}

export const lockSlide: Capability<z.infer<typeof VALUES.lock_slide>> = {
  family: 'lock_slide', values: VALUES.lock_slide, scope: 'slides', cost: 'action',
  async run(ctx, ids, v) {
    const change = ids.filter((id) => !!ctx.virtual.slides.find((s) => s.id === id)?.locked !== v.locked)
    if (!change.length) return { ops: [], already: [v.locked ? 'Those slides are already locked.' : 'Those slides are not locked.'] }
    return { ops: [], slideOps: { locks: change.map((id) => ({ slideId: id, locked: v.locked })) }, applied: [`${v.locked ? 'Locked' : 'Unlocked'} ${list(change.map((id) => n(ctx, id)))}${v.locked ? ' (the AI will not change it)' : ''}`] }
  },
}

/** "hide slide 4 when I present" / "show slide 4 again": skipped in Present, the shared view and PDF / picture exports; still in the deck (one Undo) */
export const hideSlide: Capability<z.infer<typeof VALUES.hide_slide>> = {
  family: 'hide_slide', values: VALUES.hide_slide, scope: 'slides', cost: 'action',
  async run(ctx, ids, v) {
    const change = ids.filter((id) => !!ctx.virtual.slides.find((s) => s.id === id)?.hidden !== v.hidden)
    if (!change.length) return { ops: [], already: [v.hidden ? 'Those slides are already hidden in Present.' : 'Those slides are not hidden.'] }
    return { ops: [], slideOps: { hides: change.map((id) => ({ slideId: id, hidden: v.hidden })) }, applied: [`${v.hidden ? 'Hid' : 'Showed'} ${list(change.map((id) => n(ctx, id)))} in Present${v.hidden ? '' : ' again'}`] }
  },
}

export const undo: Capability<z.infer<typeof VALUES.undo>> = {
  family: 'undo', values: VALUES.undo, scope: 'none', cost: 'free',
  async run(ctx, ids, v): Promise<Step> {
    if (!ctx.state.recent.length) return { ops: [], refused: ["There is no earlier change of mine to put back. Something you changed or deleted yourself comes back with Ctrl+Z (Cmd+Z on a Mac), or from Version history in the menu."] }
    return { ops: [{ op: 'revert', change: Math.min(v.change, ctx.state.recent.length - 1), part: v.part, ...(v.part === 'slide' && ids[0] ? { slideId: ids[0] } : {}) }] }
  },
}

export const rewriteDeck: Capability<z.infer<typeof VALUES.rewrite_deck>> = {
  family: 'rewrite_deck', values: VALUES.rewrite_deck, scope: 'none', cost: 'action', deckWide: true,
  async run(ctx, _ids, v) {
    // rebuilding EVERY slide is shown first and confirmed; the confirmed brief comes from the request, never from the model's answer
    if (ctx.confirm?.kind === 'rewrite') return { ops: [{ op: 'rewrite_deck', brief: ctx.confirm.brief }] }
    const n = ctx.virtual.slides.length
    return { ops: [], ask: { text: `This rebuilds all ${n} slide${n === 1 ? '' : 's'} from this brief: "${v.brief.slice(0, 300)}${v.brief.length > 300 ? '…' : ''}". Your current words are replaced; the version you have now stays in the version history, so you can go back to it. Rebuild the whole deck?`, options: [{ label: 'Yes, rebuild it', reply: 'Yes, rebuild the whole deck', confirm: { kind: 'rewrite', brief: v.brief } }, { label: 'No, keep my deck', reply: 'No, keep my deck as it is' }] } }
  },
}

export const enrich: Capability<z.infer<typeof VALUES.enrich>> = {
  family: 'enrich', values: VALUES.enrich, scope: 'none', cost: 'action',
  async run(ctx) {
    if (!ctx.state.hasSources) return { ops: [], refused: ['There is no attached document to take content from — attach a PDF or link with the 📎 button, then ask again.'] }
    return { ops: [{ op: 'enrich_deck' }] }
  },
}
