import { z } from 'zod'
import { describeElement, standOf } from '@prompttoppt/theme'
import { lengthTarget, lengthProblem, textLength, type TextGoal } from '@prompttoppt/validation'
import type { ElementChange, Slide, SlideElement, TextElement } from '@prompttoppt/validation'
import { figuresOf } from '../../generation/policy.ts'
import { numberOf } from '../state.ts'
import type { RunCtx } from './types.ts'

/**
 * The WORDS of text boxes changed WHERE THEY ARE (docs/EDIT_WITH_AI_AUDIT.md, pass B): each box keeps its place, size, styling and every figure; only its lines change.
 *
 * Two callers, one writer:
 *  - a text box named or selected ("rewrite this", "change the title to …"): `element` family, op rewrite_text;
 *  - a whole slide whose words are asked for ("shorten slide 3", "translate this slide") when the slide was arranged by hand or imported from a file: it has no
 *    layout content to rewrite, so its text boxes are rewritten in place instead of the slide being refused ("edited by hand" used to block every words change).
 *
 * Code checks every box (empty, the same words, a figure dropped, far too long) and, for a slide, the countable goal (shorter, longer, N points); a box that fails
 * is left exactly as it was and said.
 */
export type InPlaceItem = { slideId: string; element: SlideElement }
export type InPlaceResult = { elementChanges: ElementChange[]; refused: string[]; already: string[]; /** slides whose words a MODEL wrote */ written: number }

export const linesOf = (e: SlideElement): string[] => (e.type === 'text' ? e.paragraphs.map((p) => p.runs.map((x) => x.text).join('')) : [])

/** the text boxes of a slide whose words may change in place: visible, not locked, not a decoration, with words on them */
export function inPlaceBoxes(s: Slide): InPlaceItem[] {
  return s.elements.filter((e) => e.type === 'text' && !e.locked && !e.hidden && !(e as { decorative?: boolean }).decorative && linesOf(e).join('').trim()).map((element) => ({ slideId: s.id, element }))
}

/** the box that holds a slide's points: the body box with the most lines (two or more) */
function pointsBox(items: InPlaceItem[]): InPlaceItem | undefined {
  return items.filter((i) => i.element.type === 'text' && i.element.role !== 'title' && i.element.role !== 'subtitle' && i.element.paragraphs.length >= 2).sort((a, b) => linesOf(b.element).length - linesOf(a.element).length)[0]
}

/** the answer shape of a words rewrite: the new lines of each object named */
export const rewriteOut = z.object({ objects: z.array(z.object({ id: z.string().max(64), lines: z.array(z.string().max(600)).max(20).default([]) })).max(12).default([]) })

export const REWRITE_RULES = `Return {"objects":[{"id":"<the object's id>","lines":["<line 1>", "..."]}]}: one entry for EVERY object in input.objects, with its new words.
- Do exactly what input.request asks, to those words only. Keep the meaning and every fact.
- KEEP EVERY FIGURE in input.objects[].mustKeepFigures exactly as written, EXCEPT a figure the request itself tells you to change ("update the 25 to 21", "show 2021-26"): then write the figure the request gives, in the same style as the old one ("FY25-FY26" with "21" becomes "FY21-FY26"). Never add a figure, name, date or claim that is not already in the object, in input.slide, or in a <source> block.
- "lines" are plain text, one per line of the box (input.objects[].lines are the lines it has now). Keep roughly the same number of lines unless the request asks otherwise ("as bullet points" may make more, "one line" fewer). When input.objects[].wantLines is given, return EXACTLY that many lines for that object, each a complete point in the style of the others. No markdown, no bullet characters: the slide draws the bullets.
- Keep each line about as long as the box can hold: a title stays a title (a few words), a body line stays a line. input.objects[].role says what the box is.
- input.slide gives the slide's title and its other text, so your words fit the slide: never repeat the other text, and never write words for the other objects.
- input.words and input.letters, when given, are how many words and letters (spaces not counted) ALL the objects together must have (atLeast or atMost); both count: shorter means fewer AND shorter words, more words means more real detail, never padding.
- Never return a line unchanged when the request asks for a change.
- When input.request gives the new words themselves (in quotes, or "make it say …"), write exactly those words: same letters and capitals, nothing added, dropped or shortened, even for a title.
- input.problems, when present, lists what was wrong with your previous answer: fix exactly that.`

/** the slide's title, for the words rewrite's context */
const slideTitleOf = (ctx: RunCtx, slideId: string) => ctx.state.slides.find((r) => r.id === slideId)?.title ?? ''
/** the text of the OTHER objects on the slide (so a rewrite fits in, and never repeats them) */
const otherTextOf = (ctx: RunCtx, slideId: string, exceptIds: string[]) =>
  (ctx.virtual.slides.find((s) => s.id === slideId)?.elements ?? [])
    .filter((e) => e.type === 'text' && !exceptIds.includes(e.id) && !e.hidden)
    .map((e) => linesOf(e).join(' '))
    .filter(Boolean).slice(0, 6).map((t) => t.slice(0, 160))

/**
 * The new words in the box's OWN styling: each new line keeps the styling of the line it replaces (the first run's bold, colour, size and the paragraph's list marker);
 * extra lines follow the first line's styling. Mixed styling inside one line (one word in a colour) cannot survive a rewrite of that line, which is why only the lines
 * that really changed are rebuilt.
 */
export function rebuiltParagraphs(old: TextElement['paragraphs'], lines: string[]): TextElement['paragraphs'] {
  return lines.map((text, i) => {
    const from = old[i] ?? old[0]!
    const was = from.runs.map((r) => r.text).join('')
    if (was === text) return from // this line did not change: keep it exactly, mixed styling and all
    const { text: _drop, ...style } = from.runs[0] ?? { text: '' }
    return { ...from, runs: [{ ...style, text }] }
  })
}

const cap = (s: string) => `${s.charAt(0).toUpperCase()}${s.slice(1)}`

/**
 * Rewrites the words of `items` (text boxes; others are said and skipped) for `request`, in ONE writing call (and one more for a slide whose goal was missed), or
 * writes `exact` (the person's own typed words) into them by code. `goal` (a slide's words: shorter, longer, N points) is checked over all the boxes together.
 */
/** the message names this kind of text */
const namedIn = (t: string, role: string): boolean => ({ title: /\b(?:titles?|headings?|headlines?)\b/i, subtitle: /\bsub-?\s?(?:titles?|headings?)\b/i, heading: /\b(?:headings?|headlines?|cards?)\b/i, body: /\b(?:bod(?:y|ies)|bullets?|points?|paragraphs?|lists?|text)\b/i, caption: /\bcaptions?\b/i } as Record<string, RegExp>)[role]?.test(t) ?? true
export async function rewriteInPlace(ctx: RunCtx, items: InPlaceItem[], request: string, opts: { exact?: string[] | null; goal?: TextGoal; useSources?: boolean; /** the whole slide's words were asked for (not boxes the person named): a box may stay as it is */ slideLevel?: boolean } = {}): Promise<InPlaceResult> {
  const out: InPlaceResult = { elementChanges: [], refused: [], already: [], written: 0 }
  const texts = items.filter((i) => i.element.type === 'text' && !i.element.locked && !ctx.virtual.slides.find((s) => s.id === i.slideId)?.locked)
  for (const o of items.filter((i) => i.element.type !== 'text')) out.refused.push(`${describeElement(o.element).replace(/^(the|a) /, '')} is not text, so I could not rewrite its words.`)
  if (!texts.length) { if (items.every((i) => i.element.type === 'text')) out.refused.push('There is no text there to rewrite, so nothing was changed.'); return out }
  const exact = opts.exact ?? null
  const goal = opts.goal ?? {}
  const n = numberOf(ctx.state, texts[0]!.slideId) || undefined
  const before = texts.flatMap((i) => linesOf(i.element))
  const lengthBefore = textLength(before)
  // a points goal is about ONE box (the list): how many lines it must end with
  const box = goal.addPoints || goal.totalPoints ? pointsBox(texts) : undefined
  // its points are separate boxes the person placed (or there is no list): more or fewer points means placing boxes, which is a new layout, not a words change
  if ((goal.addPoints || goal.totalPoints) && !box) { const where = n ? `slide ${n}` : 'that slide'; out.refused.push(`${cap(where)} was arranged by hand and its points are not one list, so I can't ${goal.addPoints ? 'add points' : 'change how many points it has'} without re-arranging it. Nothing was changed. Say "give ${where} a new layout" and I will (that replaces your placement; Undo brings it back).`); return out }
  const wantLines = box ? (goal.totalPoints ?? linesOf(box.element).length + (goal.addPoints ?? 0)) : undefined
  const bounds = goal.length ? lengthTarget(lengthBefore, goal.length) : undefined
  const ask = (problems: string[]) => ctx.write({
    card: 'element_text', route: 'quality', schema: rewriteOut, material: ctx.material.length && (opts.useSources ?? true) ? ctx.material : undefined,
    rules: REWRITE_RULES,
    input: {
      request,
      objects: texts.map((i) => ({ id: i.element.id, what: describeElement(i.element), slide: numberOf(ctx.state, i.slideId) || undefined, role: i.element.type === 'text' ? i.element.role : undefined, lines: linesOf(i.element), isList: i.element.type === 'text' && !!i.element.paragraphs[0]?.list, mustKeepFigures: figuresOf(linesOf(i.element).join(' ')), ...(box?.element.id === i.element.id ? { wantLines } : {}) })),
      slide: { title: slideTitleOf(ctx, texts[0]!.slideId), otherText: otherTextOf(ctx, texts[0]!.slideId, texts.map((i) => i.element.id)) },
      ...(bounds ? { words: bounds.words, letters: bounds.chars } : {}),
      ...(problems.length ? { problems } : {}),
    },
  })
  // the slide's goal, over all its boxes (only a slide-level request has one)
  const goalProblem = (byId: Map<string, string[]>): string | null => {
    const now = texts.flatMap((i) => byId.get(i.element.id) ?? linesOf(i.element))
    const long = goal.length ? lengthProblem(lengthBefore, textLength(now), goal.length) : null
    if (long) return long
    if (box && wantLines !== undefined && (byId.get(box.element.id) ?? []).length !== wantLines) return `the list must have exactly ${wantLines} points (it has ${(byId.get(box.element.id) ?? []).length})`
    return null
  }
  const clean = (r: z.infer<typeof rewriteOut>) => new Map(r.objects.map((x) => [x.id, x.lines.map((l) => l.trim()).filter(Boolean)]))
  let byId: Map<string, string[]>
  if (exact) byId = new Map(texts.map((i) => [i.element.id, exact]))
  else {
    byId = clean(await ask([]))
    const why = goalProblem(byId)
    if (why) { byId = clean(await ask([`Your previous answer was rejected: ${why}. Answer again so it does.`])); const still = goalProblem(byId); if (still) { out.refused.push(`${n ? `Slide ${n}` : 'That slide'}: I couldn't do that (${still}), so I left its words as they were.`); return out } }
  }
  const asked = figuresOf(request).filter((f) => !figuresOf(before.join(' ')).includes(f))
  const slides = new Set<string>()
  for (const i of texts) {
    const el = i.element
    if (el.type !== 'text') continue
    const was = linesOf(el)
    const lines = byId.get(el.id) ?? []
    // a slide-level rewrite may leave a box as it is (its title already fits); only a box the person NAMED must change
    if (!exact && opts.slideLevel && lines.join('\n') === was.join('\n')) continue
    const nowFigs = figuresOf(lines.join(' '))
    // a figure the PERSON names is a change they asked for ("update the 25 to 21"): when the new text carries every figure of theirs that was not there before, the old figures may go
    const edited = exact !== null || (asked.length > 0 && asked.every((f) => nowFigs.includes(f)))
    const lost = edited ? [] : figuresOf(was.join(' ')).filter((f) => !nowFigs.includes(f))
    if (exact && lines.join('\n') === was.join('\n')) { out.already.push(`${cap(describeElement(el))} already says that.`); continue }
    const why = !lines.length ? 'it came back empty' : lines.join('\n') === was.join('\n') ? 'it came back with the same words' : lost.length ? `it dropped the figure${lost.length === 1 ? '' : 's'} ${lost.slice(0, 5).join(', ')}` : !exact && !bounds && !wantLines && lines.join(' ').length > Math.max(400, was.join(' ').length * 3) ? 'it came back far longer than the box can hold' : ''
    // (a box the message never names, sent along and rightly left as it was, is no part not done: "cut the last bullet to five words" was "partly done" for its title, 2026-12-24)
    if (texts.length > 1 && lines.length && lines.join('\n') === was.join('\n') && !namedIn(ctx.instruction, el.role)) continue
    if (why) { out.refused.push(`I couldn't rewrite ${describeElement(el)} (${why}), so I left it exactly as it was.`); continue }
    const slide = ctx.state.doc.slides.find((s) => s.id === i.slideId), stand = slide && standOf(slide, el) // (another task of the same answer may draw the slide again: the words then go to the box that took its place)
    out.elementChanges.push({ slideId: i.slideId, elementId: el.id, ...(stand ? { stand } : {}), patch: { paragraphs: rebuiltParagraphs(el.paragraphs, lines) }, verb: exact ? 'Changed the words of {}' : 'Rewrote the words of {}', desc: describeElement(el) })
    slides.add(i.slideId)
  }
  if (!exact) out.written = slides.size
  if (!exact && opts.slideLevel && !out.elementChanges.length && !out.refused.length) out.refused.push(`${n ? `Slide ${n}` : 'That slide'}: the words came back the same, so nothing was changed.`)
  return out
}
