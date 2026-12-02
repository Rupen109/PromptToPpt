import type { SlideContent } from '@prompttoppt/validation'
import { MAX_ADDED_SLIDES } from '../../ai/ai-assist.ts'
import type { Question } from '../resolve.ts'
import { VALUES } from '../understand.ts'
import type { Capability, Continuation, RunCtx, SourcePiece, Step } from './types.ts'
import type { z } from 'zod'

/**
 * THE EXACT WORDS OF A SOURCE ("add the exact text of page 12", "the pricing section word for word"). Not a summary and not a rewrite: the text the source kept for that page, slide or
 * section is put on new slides as it is (only the line breaks of the extraction become bullets, one sentence each; a sentence longer than a bullet continues in the next one at a word
 * boundary). Done entirely by code: no model reads or writes a word of it. Each slide says where the words came from. What a PDF reader cannot give (columns, special characters,
 * text inside pictures) is said, never repaired.
 */
type V = z.infer<typeof VALUES.source_text>
export const BULLET_MAX = 180, BULLETS_PER_SLIDE = 6

/** the pieces' text as bullets: a sentence per bullet, a longer sentence cut at word boundaries (nothing added, nothing dropped, whitespace collapsed) */
export function splitVerbatim(text: string, max = BULLET_MAX): string[] {
  const out: string[] = []
  for (const para of text.split(/\n+/)) {
    for (const sentence of para.split(/(?<=[.!?])\s+/)) {
      let rest = sentence.replace(/\s+/g, ' ').trim()
      while (rest.length > max) {
        let cut = rest.lastIndexOf(' ', max)
        if (cut < max * 0.5) cut = max // a very long word: cut it where it stands
        out.push(rest.slice(0, cut).trim()); rest = rest.slice(cut).trim()
      }
      if (rest) out.push(rest)
    }
  }
  return out
}

const titleOf = (source: string, locator: string, part: number, parts: number) => `${locator.replace(/^p\. /, 'Page ').replace(/^slide /, 'Slide ')}: ${source}`.slice(0, parts > 1 ? 78 : 90) + (parts > 1 ? ` (${part} of ${parts})` : '')

export async function runSourceText(ctx: RunCtx, v: V): Promise<Step> {
  if (!v.page && !v.about) return { ops: [], refused: ['Tell me which page, slide or section to take the words from (for example "the exact text of page 12").'] }
  const pieces: SourcePiece[] = (await ctx.sourcePieces?.({ page: v.page, about: v.about, sourceId: v.sourceId })) ?? []
  if (!pieces.length) {
    return { ops: [], refused: [v.page ? `I found no text for page ${v.page} in your sources. The page may be a picture (read it as a picture from the sources panel), or it is past the last page.` : `I found no section matching "${v.about}" in your sources.`] }
  }
  const sources = [...new Map(pieces.map((p) => [p.sourceId, p.title])).entries()]
  if (sources.length > 1 && !v.sourceId) {
    const q: Question = {
      text: `${v.page ? `Page ${v.page}` : `"${v.about}"`} is in more than one source: ${sources.map(([, t]) => `"${t}"`).join(' and ')}. Which one should I take the exact words from?`,
      options: sources.slice(0, 4).map(([id, t]) => ({ label: t.slice(0, 50), reply: `Add the exact text of ${v.page ? `page ${v.page}` : `"${v.about}"`} from "${t}"`, confirm: { kind: 'proceed' as const, tasks: [{ family: 'source_text', targets: [], values: { ...v, sourceId: id } }], later: [] } })),
    }
    return { ops: [], ask: q }
  }
  const [sourceId, source] = sources[0]!
  const mine = pieces.filter((p) => p.sourceId === sourceId)
  const locator = mine[0]!.locator
  const bullets = splitVerbatim(mine.map((p) => p.text).join('\n'))
  if (!bullets.length) return { ops: [], refused: [`The text kept for ${locator} of ${source} is empty.`] }
  const from = v.from ?? 0
  const groups: string[][] = []
  for (let i = 0; i < bullets.length; i += BULLETS_PER_SLIDE) groups.push(bullets.slice(i, i + BULLETS_PER_SLIDE))
  const firstGroup = Math.floor(from / BULLETS_PER_SLIDE)
  const room = ctx.maxSlides ? ctx.maxSlides - ctx.virtual.slides.length : Number.POSITIVE_INFINITY
  if (room <= 0) return { ops: [], refused: [`Your plan allows up to ${ctx.maxSlides} slides per presentation and this deck has ${ctx.virtual.slides.length}, so the text cannot be added. Delete slides you do not need, or move to a bigger plan.`] }
  const batch = groups.slice(firstGroup, firstGroup + Math.min(MAX_ADDED_SLIDES, room))
  if (!batch.length) return { ops: [], already: [`All the text of ${locator} of ${source} is already added.`] }
  let prev: string | null = ctx.state.focus.current ?? ctx.virtual.slides.at(-1)?.id ?? null
  if (v.after && from === 0) { const r = ctx.resolveAnchor([v.after]); if (!r.ok) return { ops: [], refused: ['refuse' in r ? r.refuse : r.ask.text] }; prev = r.ids.at(-1) ?? prev }
  else if (from > 0) prev = ctx.virtual.slides.at(-1)?.id ?? prev // (a continuation follows what was added before)
  const ops: Step['ops'] = [], added: string[] = []
  batch.forEach((g, k) => {
    const content = { layout: 'title-body', title: titleOf(source, locator, firstGroup + k + 1, groups.length), bullets: g, speakerNotes: '', sources: ctx.virtual.sources.some((s) => s.id === sourceId) ? [{ sourceId, locator: locator.slice(0, 120) }] : [] } as SlideContent
    const id = ctx.newId(); ops.push({ op: 'add_slide', id, afterSlideId: prev, content }); added.push(id); prev = id
  })
  const doneBullets = Math.min(bullets.length, (firstGroup + batch.length) * BULLETS_PER_SLIDE)
  const left = bullets.length - doneBullets
  const step: Step = {
    ops, added, written: 0, traced: [mine.map((p) => p.text).join('\n')],
    notes: [`Added the exact words of ${locator} of ${source} on ${batch.length} slide${batch.length === 1 ? '' : 's'}, one sentence per line, nothing changed or summarised.${left ? ` ${left} more line${left === 1 ? '' : 's'} of that page are still to add.` : ''}`, 'Text taken from a PDF can lose its columns, tables and special characters; what is shown is what the file kept.'],
  }
  if (left) {
    const cont: Continuation = { sourceId: sourceId!, title: source!, part: firstGroup + 1, parts: groups.length, total: bullets.length, done: doneBullets, remaining: left, charts: 0, tables: 0, label: `Add the rest of ${locator}`, reply: `Continue adding the exact text of ${locator} from "${source}"`, task: { family: 'source_text', targets: [], values: { ...v, sourceId, from: doneBullets } } }
    step.continuation = cont
  }
  return step
}

export const sourceText: Capability<V> = { family: 'source_text', values: VALUES.source_text, scope: 'none', cost: 'action', run: (ctx, _ids, v) => runSourceText(ctx, v) }
