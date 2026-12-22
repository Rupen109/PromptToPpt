import { z } from 'zod'
import { slideTitle } from '@prompttoppt/theme'
import { LAYOUT_IDS, contentLength, lengthTarget, pointLists, slideContentSchema, textGoalFit, textGoalProblem, wantedCounts, type SlideContent, type TextGoal, withoutIcons } from '@prompttoppt/validation'
import { LAYOUT_MAX_POINTS, figureCorpus } from '../../ai/ai-assist.ts'
import { LAYOUT_SHAPES } from '../../ai/prompts.ts'
import { figuresNotInSources, figuresOf } from '../../generation/policy.ts'
import { textOf } from '../../generation/quality.ts'
import { MAX_SLIDE_CHARS } from '../planner.ts'
import { insertionPoints, isClosingRow } from '../resolve.ts'
import { numberOf } from '../state.ts'
import { VALUES } from '../understand.ts'
import { addSlideNote } from './template-notes.ts'
import { memoryWords } from '../memory/blocks.ts'
import { groundNotes, groundSlides } from '../grounding.ts'
import { agendaFromDeck } from '../deck-derived.ts'
import { inPlaceBoxes, linesOf, rewriteInPlace } from './in-place.ts'
import { emptySlideOps, type Capability, type Preflight, type RunCtx, type Step, type Unmet } from './types.ts'

/**
 * The three families that need a model to WRITE: the words of slides (text), the same words in other layouts (layout) and new slides
 * (add_slide). Each makes a focused call with its own card and only the slides it is about, then checks the result itself.
 *
 * The writer's answer is accepted SLIDE BY SLIDE: the gateway only checks its overall shape, then every slide is checked against the slide
 * rules here. The slides that fit are kept; only the ones that do not are asked for again, with the exact reason for each. One slide that
 * breaks a rule (a missing field, one bullet too many) never throws away the others, and is never reported as "the AI is busy".
 */

/** models cite sources in whatever shape comes to mind and write null for unused fields: keep real citations, drop the rest */
const cleanContent = (raw: unknown): unknown => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return raw
  const c = Object.fromEntries(Object.entries(raw as Record<string, unknown>).filter(([, v]) => v !== null))
  if (Array.isArray(c['sources'])) c['sources'] = (c['sources'] as unknown[]).filter((s) => s && typeof (s as { sourceId?: unknown }).sourceId === 'string')
  if (!Array.isArray(c['sources'])) c['sources'] = []
  return c
}
const content = z.preprocess(cleanContent, slideContentSchema)
const issuesOf = (e: z.ZodError) => e.issues.slice(0, 4).map((i) => `${i.path.join('.') || 'content'}: ${i.message}`).join('; ')
export const parseContent = (raw: unknown): { ok: true; content: SlideContent } | { ok: false; why: string } => {
  const r = content.safeParse(raw)
  return r.success ? { ok: true, content: r.data as SlideContent } : { ok: false, why: issuesOf(r.error) }
}

/** the answer's overall shape only; each slide's content is checked on its own (see above) */
/** a slide written with its fields on the entry itself ({"slideId", "layout", "title", …}) instead of under "content": the same slide (2026-12-16: a writer answer was rejected for it) */
const contentOnEntry = (v: unknown) => {
  if (!v || typeof v !== 'object' || Array.isArray(v) || 'content' in v || !('layout' in v)) return v
  const { slideId, ...content } = v as Record<string, unknown>
  return { ...(slideId !== undefined ? { slideId } : {}), content }
}
export const slidesOut = z.object({ slides: z.array(z.preprocess(contentOnEntry, z.object({ slideId: z.string().max(64), content: z.unknown() }))).max(12).default([]) })
export const newSlidesOut = z.object({ slides: z.array(z.preprocess(contentOnEntry, z.object({ content: z.unknown() }))).max(5).default([]) })

const slideOf = (ctx: RunCtx, id: string) => ctx.virtual.slides.find((s) => s.id === id)
const numberFor = (ctx: RunCtx, id: string) => numberOf(ctx.state, id) || ctx.virtual.slides.findIndex((x) => x.id === id) + 1

/** the slides a model may rewrite: not locked, not hand-edited, with semantic content; the rest are blocked, with the reason (the preflight asks about them first; the notes name them) */
export function writable(ctx: RunCtx, ids: string[]): { ok: string[]; notes: string[]; blocked: Preflight['blocked'] } {
  const ok: string[] = [], notes: string[] = [], blocked: Preflight['blocked'] = []
  for (const id of ids) {
    const s = slideOf(ctx, id)
    const n = numberFor(ctx, id)
    if (!s) continue
    if (s.locked) { notes.push(`Slide ${n} is locked, so I left it alone.`); blocked.push({ slideId: id, why: 'it is locked' }) }
    else if (s.manual || !s.content) { notes.push(`Slide ${n} was edited by hand, so I left its words alone.`); blocked.push({ slideId: id, why: 'edited by hand' }) }
    else ok.push(id)
  }
  return { ok, notes, blocked }
}
/** PREFLIGHT of the writing families: which slides will not be written, before any writing call */
const writingPreflight = (ctx: RunCtx, ids: string[]): Preflight => { const w = writable(ctx, ids); return { blocked: w.blocked, doable: w.ok.length } }

/**
 * The WORDS of a slide arranged by hand or imported from a file (docs/EDIT_WITH_AI_AUDIT.md, pass B). It has no layout content to rewrite, and its placement is the
 * person's own, so its words are changed WHERE THEY ARE: each text box keeps its place, size, styling and figures (capabilities/in-place.ts). It used to be refused
 * ("edited by hand, so I left its words alone"), which closed most imported decks to every words change.
 */
export function wordsTargets(ctx: RunCtx, ids: string[]): { ok: string[]; inPlace: string[]; notes: string[]; blocked: Preflight['blocked'] } {
  const w = writable(ctx, ids)
  const inPlace: string[] = [], notes: string[] = [], blocked: Preflight['blocked'] = []
  for (const b of w.blocked) {
    const s = slideOf(ctx, b.slideId)!
    if (b.why === 'edited by hand' && inPlaceBoxes(s).length) { inPlace.push(b.slideId); continue }
    const why = b.why === 'edited by hand' ? 'it has no text I can change' : b.why
    blocked.push({ ...b, why })
    notes.push(`Slide ${numberFor(ctx, b.slideId)} ${b.why === 'edited by hand' ? 'has no text I can change' : 'is locked'}, so I left it alone.`)
  }
  return { ok: w.ok, inPlace: ids.filter((id) => inPlace.includes(id)), notes, blocked }
}
const wordsPreflight = (ctx: RunCtx, ids: string[]): Preflight => { const w = wordsTargets(ctx, ids); return { blocked: w.blocked, doable: w.ok.length + w.inPlace.length } }

/** the slides whose words were changed in place, said once: their layout is the person's and stays */
export const inPlaceLine = (ctx: RunCtx, ids: string[]) => (ids.length ? [`I changed the words of ${ids.length === 1 ? `slide ${numberFor(ctx, ids[0]!)}` : `slides ${ids.map((id) => numberFor(ctx, id)).join(', ').replace(/, (\d+)$/, ' and $1')}`} where they are, so ${ids.length === 1 ? 'its' : 'their'} layout stays as you made it.`] : [])

const notesOut = z.object({ speakerNotes: z.string().max(1500).default('') })
const NOTES_IN_PLACE_RULES = `Return {"speakerNotes":"<the notes>"}: speaker notes for the slide in input.slide (its words, box by box), doing what input.request asks.
- Plain sentences the presenter says aloud, no markdown, no bullet characters.
- Use only the slide's own words and facts (and <source> blocks): never add a figure, name, date or claim that is not there.
- input.words, when given, is how many words the notes must have (atLeast and atMost): count before you answer.
- input.problems, when present, lists what was wrong with your previous answer: fix exactly that.`

/** speaker notes for a slide arranged by hand or imported: written from its boxes' words, checked by code (not empty, changed, the timed length), one retry */
export async function notesInPlace(ctx: RunCtx, id: string, request: string, seconds: number | undefined): Promise<{ text: string } | { why: string }> {
  const s = slideOf(ctx, id)!
  const range = seconds ? notesWordRange(seconds) : undefined
  const problem = (t: string) => (!t.trim() ? 'the notes came back empty' : t.trim() === (s.speakerNotes ?? '').trim() ? 'the notes did not change' : range && (notesWords(t) < range.atLeast || notesWords(t) > range.atMost) ? `the speaker notes must be ${range.atLeast}-${range.atMost} words (about ${seconds} seconds spoken); they have ${notesWords(t)}` : null)
  let why: string | null = null
  for (let attempt = 0; attempt < 2; attempt++) {
    const out = await ctx.write({ card: 'slide_notes', rules: NOTES_IN_PLACE_RULES, route: 'quality', schema: notesOut, material: ctx.material.length ? ctx.material : undefined, input: { request, slide: { n: numberFor(ctx, id), boxes: inPlaceBoxes(s).map((i) => linesOf(i.element)), notesNow: s.speakerNotes ?? '' }, ...(range ? { words: { atLeast: range.atLeast, atMost: range.atMost } } : {}), ...(why ? { problems: [`Your previous answer was rejected: ${why}.`] } : {}) } })
    const t = out.speakerNotes.trim().slice(0, 1500)
    why = problem(t)
    if (!why) return { text: t }
  }
  return { why: why! }
}

/**
 * Groups written AT THE SAME TIME (at most WRITE_AT_ONCE calls in flight, which keeps within the model's rate limits): each group's prompt, model and checks are
 * exactly what they were one by one, so the answers are the same; only the waiting is shorter. Results come back in the groups' order.
 */
/** what writing this many slides costs, in credits (docs/MARGIN_POLICY.md: one AI edit, then each further slide), said before the person confirms */
const costOf = (ctx: RunCtx, slides: number) => (ctx.price ? `It uses ${ctx.price.edit + Math.max(0, slides - 1) * ctx.price.slide} credits, and ` : 'It uses more credits than a one-slide edit, and ')
const WRITE_AT_ONCE = 3
export async function inParallel<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length)
  let next = 0
  const lane = async () => { while (next < items.length) { const i = next++; out[i] = await fn(items[i]!) } }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, lane))
  return out
}

/** slides in groups that fit one call's budget (a 30-slide translation becomes a few calls, never one huge prompt) */
function batches(ctx: RunCtx, ids: string[]): string[][] {
  const out: string[][] = [[]]
  let size = 0
  for (const id of ids) {
    const len = JSON.stringify(withoutIcons(slideOf(ctx, id)?.content) ?? {}).length
    if ((size + len > MAX_SLIDE_CHARS || out.at(-1)!.length >= 8) && out.at(-1)!.length) { out.push([]); size = 0 }
    out.at(-1)!.push(id); size += len
  }
  return out.filter((b) => b.length)
}

/** each slide's exact limits, as numbers the writer can count against */
export const slideInput = (ctx: RunCtx, id: string, goal?: TextGoal) => {
  const s = slideOf(ctx, id)!
  const maxPoints = LAYOUT_MAX_POINTS[s.layoutId]
  return { slideId: id, n: numberFor(ctx, id), layout: s.layoutId, content: s.content, ...(maxPoints ? { limits: { maxPointsPerList: maxPoints } } : {}), ...(goal && s.content ? { goal: goalInput(s.content as SlideContent, goal) } : {}) }
}
/** the goal of one slide as numbers the writer can count against */
function goalInput(c: SlideContent, g: TextGoal) {
  const counts = wantedCounts(c, g)
  const b = g.length ? lengthTarget(contentLength(c), g.length) : null
  return {
    ...(counts ? { points: Object.fromEntries(counts.map((x) => [x.path, x.want])) } : {}),
    ...(b ? { words: b.words, letters: b.chars } : {}),
    ...(g.length === 'longer' && roomy(c).length ? { mayAddPoints: Object.fromEntries(pointLists(c).filter((l) => l.count < l.max).map((l) => [l.path, l.max])) } : {}),
  }
}
/** point lists that still have room for another item */
const roomy = (c: SlideContent) => pointLists(c).filter((l) => l.count < l.max).map((l) => l.path)
/** the lists an edit may change the length of: the ones a point goal names, or (for "more content") every list with room; nothing else (keepShape keeps the rest) */
export const allowedLists = (c: SlideContent, g: TextGoal): string[] => wantedCounts(c, g)?.map((x) => x.path) ?? (g.length === 'longer' ? roomy(c) : [])
/** the countable part of a text request: what code checks before calling it done */
export const textGoal = (v: { addPoints?: number | undefined; totalPoints?: number | undefined; length?: 'longer' | 'shorter' | undefined }): TextGoal => ({ ...(v.addPoints ? { addPoints: v.addPoints } : {}), ...(v.totalPoints ? { totalPoints: v.totalPoints } : {}), ...(v.length ? { length: v.length } : {}) })
export const sameWords = (a: SlideContent, b: SlideContent) => JSON.stringify(textOf(a)) === JSON.stringify(textOf(b))
/** the same data whatever order its keys are in (a parsed slide comes back in the schema's key order) */
const canonical = (v: unknown): string => (Array.isArray(v) ? `[${v.map(canonical).join(',')}]` : v && typeof v === 'object' ? `{${Object.keys(v).filter((k) => (v as Record<string, unknown>)[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonical((v as Record<string, unknown>)[k])}`).join(',')}}` : JSON.stringify(v))
const withoutNotes = (c: SlideContent) => canonical({ ...c, speakerNotes: '', sources: [] })
/** a normal speaking pace (words a minute): how a timed script ("30 seconds") becomes words. An estimate, and said as one */
const SPEAK_WPM = 140
export const notesWordRange = (seconds: number) => { const about = Math.round((seconds * SPEAK_WPM) / 60); return { about, atLeast: Math.max(5, Math.floor(about * 0.8)), atMost: Math.ceil(about * 1.2) } }
const notesWords = (t: string) => t.trim().split(/\s+/).filter(Boolean).length
/** a timed script: the notes must be about as long as the time asked (code counts, never the model) */
export const timedProblem = (c: SlideContent, seconds: number | undefined): string | null => {
  if (!seconds) return null
  const r = notesWordRange(seconds), n = notesWords(c.speakerNotes ?? '')
  return n < r.atLeast || n > r.atMost ? `the speaker notes must be ${r.atLeast}-${r.atMost} words (about ${seconds} seconds spoken); they have ${n}` : null
}
/** what a notes-only request must do: new notes, the slide itself untouched */
export const notesProblem = (a: SlideContent, b: SlideContent): string | null => (withoutNotes(a) !== withoutNotes(b) ? 'only the speaker notes may change: keep every other field exactly as it is' : (a.speakerNotes ?? '').trim() === (b.speakerNotes ?? '').trim() ? 'the speaker notes did not change' : null)

/**
 * Asks for the slides of `ids`, keeps every slide that fits the rules, and asks ONCE more for only the ones that do not, naming each reason.
 * `accept` adds a capability's own rule for a slide (for example "must keep its layout"). Returns what fit and why the rest did not.
 */
/**
 * The exact JSON shape of one layout, from the writer's own guide (LAYOUT_SHAPES): sent back WITH a rejection for a wrong shape, so the writer sees which fields exist. "Turn the bullets into one
 * short paragraph" was answered with a "body" the layout does not have, twice in a row, because the rejection said only "bullets: expected array" (E3, 2026-12-21).
 */
export function shapeOf(layout: string): string | null {
  const m = new RegExp(`(?:[\\w-]+ / )*${layout.replace(/[^\w-]/g, '')}(?: / [\\w-]+)*: \\{`).exec(LAYOUT_SHAPES)
  if (!m) return null
  const start = m.index + m[0].length - 1
  let depth = 0
  for (let i = start; i < LAYOUT_SHAPES.length; i++) {
    if (LAYOUT_SHAPES[i] === '{') depth++
    else if (LAYOUT_SHAPES[i] === '}' && --depth === 0) return LAYOUT_SHAPES.slice(start, i + 1)
  }
  return null
}

export async function writeValid(
  ctx: RunCtx, ids: string[], earlier: string[] | undefined,
  ask: (ids: string[], problems: string[]) => Promise<z.infer<typeof slidesOut>>,
  accept: (id: string, c: SlideContent) => string | null,
  /** the answer's content for a slide, set right before it is checked (a field the capability decides itself, not the model) */
  prepare?: (id: string, raw: unknown) => unknown,
): Promise<{ good: Map<string, SlideContent>; failed: Map<string, string> }> {
  const good = new Map<string, SlideContent>()
  let failed = new Map<string, string>()
  let todo = ids
  let problems = earlier ?? []
  // up to THREE tries: a rejection names the exact number it missed (words, letters, the layout's fields), and a second miss by a few words is common (E3, 2026-12-21)
  for (let attempt = 0; attempt < 3 && todo.length; attempt++) {
    const out = await ask(todo, problems)
    const byId = new Map(out.slides.map((s) => [s.slideId, s.content]))
    failed = new Map()
    for (const id of todo) {
      if (!byId.has(id)) { failed.set(id, 'it was not returned'); continue }
      const parsed = parseContent(prepare ? prepare(id, byId.get(id)) : byId.get(id))
      if (!parsed.ok) {
        const shape = shapeOf(String(slideOf(ctx, id)?.layoutId ?? ''))
        failed.set(id, shape ? `${parsed.why}. This layout has ONLY these fields: ${shape}; write the new words inside those fields (a paragraph is ONE item of a list, a short list is a few items), and add no other field` : parsed.why)
        continue
      }
      const refused = accept(id, parsed.content)
      if (refused) failed.set(id, refused); else good.set(id, parsed.content)
    }
    todo = [...failed.keys()]
    if (process.env['ASSIST_TRACE'] === '1' && failed.size) console.error('[assist-trace] writer rejected', JSON.stringify({ attempt, why: [...failed.values()].map((w) => w.slice(0, 300)) }))
    problems = [...(earlier ?? []), ...todo.map((id) => `Slide ${numberFor(ctx, id)} was rejected: ${failed.get(id)}. Return that slide again so it follows the rules.`)]
  }
  return { good, failed }
}
/** a reason the person can read: a slide the writer returned in a shape no layout has is said plainly (P02, 2026-12-16: "layout: Invalid discriminator value…" was shown) */
const plainWhy = (why: string) => (/Invalid discriminator|Invalid enum|Required|Expected .* received|invalid_type|^[\w.]+: /.test(why) ? 'the new slide came back in a shape I cannot use' : why)
const couldNotFit = (ctx: RunCtx, failed: Map<string, string>) => [...failed.entries()].map(([id, why]) => `Slide ${numberFor(ctx, id)}: I couldn't do that (${plainWhy(why).replace(/[.\s]+$/, '').slice(0, 160)}), so I left it as it was.`)

const TEXT_RULES = `Return {"slides":[{"slideId":"<id>","content":{...}}]}: one entry for every slide in input.slides, with that slide's new content.
- Do what input.request asks, visibly: never return a slide unchanged.
- Keep each slide's layout and JSON shape: the same fields. Lists keep their number of items, EXCEPT when input.slides[].goal.points is given: then each list named there ends with EXACTLY that many items (add or remove items, each item complete in the same shape as the others). Count before you answer.
- input.slides[].goal.words and goal.letters, when given, are how many visible words and letters (spaces not counted) the slide must have (atLeast or atMost); both count, so shorter means fewer AND shorter words: more words means more real detail, never padding or repetition. goal.mayAddPoints names lists that may also take NEW items (up to the number given per list), when more detail fits better as new points.
- Respect input.slides[].limits: no point list may have more items than limits.maxPointsPerList.
- Adding content without a source: write useful points about the slide's own topic from general knowledge, in the slide's voice, with qualitative wording instead of figures.
- Keep "sources" as they were, unless you use a <source> block: then cite it as {"sourceId":"<id>","locator":"<page or section>"}.
- input.problems, when present, lists what was wrong with your previous answer: fix exactly that.`

export const text: Capability<z.infer<typeof VALUES.text>> = {
  family: 'text', values: VALUES.text, scope: 'slides', cost: 'writing',
  preflight: wordsPreflight,
  async run(ctx, ids, v, problems) {
    const { ok, inPlace, notes } = wordsTargets(ctx, ids)
    const goal = textGoal(v)
    // BEFORE writing: a slide that cannot hold what is asked ("8 points" on a layout that holds 6) is asked about, never filled "as far as it goes" and called done
    const misfit = ok.map((id) => ({ id, fit: textGoalFit(slideOf(ctx, id)!.content as SlideContent, goal) })).filter((x) => !x.fit.ok) as { id: string; fit: { ok: false; why: string; fits: number } }[]
    if (misfit.length) {
      const first = misfit[0]!, n = numberFor(ctx, first.id)
      const list = misfit.map((x) => `slide ${numberFor(ctx, x.id)}: ${x.fit.why}`).join('; ')
      return { ops: [], ask: { text: `I can't do that exactly: ${list}. Nothing was changed. Shall I make ${misfit.length === 1 ? `slide ${n}` : 'them'} ${first.fit.fits} points instead?`, options: [{ label: `Yes, ${first.fit.fits} points`, reply: `make ${misfit.length === 1 ? `slide ${n}` : misfit.map((x) => `slide ${numberFor(ctx, x.id)}`).join(' and ')} ${first.fit.fits} points in total` }, { label: 'No, leave it', reply: 'No, leave it as it is' }] } }
    }
    // rewriting the words of MORE THAN HALF the deck (four slides or more) is shown first, with what it costs, and confirmed; the confirmed request and slides come from the request, never from the model
    const total = ctx.virtual.slides.length
    const all = [...ok, ...inPlace]
    if (ctx.confirm?.kind !== 'text_bulk' && all.length >= 4 && all.length * 2 > total) {
      const notesOnly = !!v.notesOnly
      return { ops: [], ask: { text: `This ${notesOnly ? 'writes the speaker notes of' : 'rewrites the words of'} ${all.length} of the ${total} slides ("${v.request.slice(0, 160)}${v.request.length > 160 ? '…' : ''}"). ${costOf(ctx, all.length)}Ctrl+Z puts ${notesOnly ? 'the old notes' : 'the old words'} back right after. Go ahead?`, options: [{ label: notesOnly ? 'Yes, write the notes' : 'Yes, rewrite them', reply: notesOnly ? 'Yes, write those notes' : 'Yes, rewrite those slides', confirm: { kind: 'text_bulk', request: v.request, ...goal, ...(v.notesSeconds ? { notesSeconds: v.notesSeconds } : {}), ...(v.notesOnly ? { notesOnly: true } : {}), slideIds: ids.filter((id) => all.includes(id)) } }, { label: 'No, leave them', reply: 'No, leave my slides as they are' }] } }
    }
    const ops: Step['ops'] = []
    const groups = batches(ctx, ok)
    let finished = 0
    const say = () => ctx.progress?.(`${v.notesOnly ? 'Writing speaker notes for' : 'Rewriting'} ${all.length} ${all.length === 1 ? 'slide' : 'slides'}`, finished, groups.length + inPlace.length)
    say()
    // the slides arranged by hand or imported: their words (or notes) changed where they are, one call each, within the same limit of calls at once as the rest
    type Job = { kind: 'content'; group: string[] } | { kind: 'inPlace'; id: string }
    const jobs: Job[] = [...groups.map((group): Job => ({ kind: 'content', group })), ...inPlace.map((id): Job => ({ kind: 'inPlace', id }))]
    const placed: { id: string; r: Awaited<ReturnType<typeof rewriteInPlace>> | null; notes?: { text: string } | { why: string } }[] = []
    const results0 = await inParallel(jobs, WRITE_AT_ONCE, async (job) => {
      if (job.kind === 'content') return runGroup(job.group)
      const s = slideOf(ctx, job.id)!
      if (v.notesOnly) placed.push({ id: job.id, r: null, notes: await notesInPlace(ctx, job.id, v.request, v.notesSeconds) })
      else placed.push({ id: job.id, r: await rewriteInPlace(ctx, inPlaceBoxes(s), v.request, { goal, useSources: !!v.useSources || ctx.material.length > 0, slideLevel: true }) })
      finished++; say()
      return null
    })
    const results = results0.filter((r): r is NonNullable<typeof r> => !!r)
    function runGroup(group: string[]) { return writeValid(ctx, group, problems,
        (sub, why) => ctx.write({
          card: 'text', rules: TEXT_RULES, route: 'quality', schema: slidesOut,
          input: { request: v.request, slides: sub.map((id) => slideInput(ctx, id, goal)), ...(v.notesSeconds ? { speakerNotesWords: notesWordRange(v.notesSeconds) } : {}), ...(why.length ? { problems: why } : {}) },
          material: v.useSources || ctx.material.length ? ctx.material : undefined,
        }),
        // a slide is accepted only when it does what was asked: its layout kept, its words really changed, and the countable goal met (points, length)
        (id, c) => {
          const before = slideOf(ctx, id)!.content as SlideContent
          if (c.layout !== slideOf(ctx, id)!.layoutId) return `it must keep the ${slideOf(ctx, id)!.layoutId} layout (you returned ${c.layout})`
          if (v.notesOnly) return notesProblem(before, c) ?? timedProblem(c, v.notesSeconds)
          if (sameWords(before, c)) return 'it came back with the same words'
          return textGoalProblem(before, c, goal)
        },
        // this writer never changes a layout: a layout name that is not a layout at all is the slide's own (a model that wrote it wrong failed a good rewrite); a real but different layout is still refused above
        (id, raw) => {
          // speaker notes only: the writer supplies the notes, code puts them on the slide exactly as it is (nothing else can change)
          if (v.notesOnly) return { ...(slideOf(ctx, id)!.content as object), speakerNotes: String((raw as { speakerNotes?: unknown } | null)?.speakerNotes ?? '').slice(0, 1500) }
          return raw && typeof raw === 'object' && !Array.isArray(raw) && !(LAYOUT_IDS as readonly string[]).includes(String((raw as { layout?: unknown }).layout)) ? { ...(raw as object), layout: slideOf(ctx, id)!.layoutId } : raw
        },
      ).then((r) => { finished++; say(); return r }) }
    for (const [gi, group] of groups.entries()) {
      const { good, failed } = results[gi]!
      for (const slideId of group) { const c = good.get(slideId); const lists = allowedLists(slideOf(ctx, slideId)!.content as SlideContent, goal); if (c) ops.push({ op: 'edit_slide', slideId, content: c, ...(lists?.length ? { lists } : {}) }) } // in the order asked; the lists the goal is about may change length
      notes.push(...couldNotFit(ctx, failed))
    }
    // a timed script: its length is an ESTIMATE at a normal pace, said as one
    const timed = v.notesSeconds ? ops.flatMap((o) => (o.op === 'edit_slide' ? [`Slide ${numberFor(ctx, o.slideId)}: about ${v.notesSeconds! >= 90 ? `${Math.round(v.notesSeconds! / 60 * 10) / 10} minutes` : `${v.notesSeconds} seconds`} spoken at a normal pace (${notesWords((o.content as SlideContent).speakerNotes ?? '')} words; your own pace may differ).`] : [])) : []
    // the slides changed in place, in the order asked
    const elementChanges: NonNullable<Step['slideOps']>['elementChanges'] = [], speakerNotes: { slideId: string; text: string }[] = [], already: string[] = []
    let writtenInPlace = 0
    const changedInPlace: string[] = []
    /** the slides changed in place have no layout edit to be listed from: their own lines (an answer with ONLY those once read "I couldn't do that") */
    const appliedInPlace: string[] = []
    for (const id of inPlace) {
      const x = placed.find((p) => p.id === id)
      if (!x) continue
      if (x.notes) { if ('text' in x.notes) { speakerNotes.push({ slideId: id, text: x.notes.text }); writtenInPlace++; appliedInPlace.push(`Wrote the speaker notes of slide ${numberFor(ctx, id)}`) } else notes.push(`Slide ${numberFor(ctx, id)}: I couldn't write its notes (${x.notes.why}), so I left them as they were.`); continue }
      const r = x.r!
      elementChanges.push(...r.elementChanges); notes.push(...r.refused); already.push(...r.already); writtenInPlace += r.written
      if (r.elementChanges.length) { changedInPlace.push(id); appliedInPlace.push(`Rewrote slide ${numberFor(ctx, id)}`) }
    }
    const info = [...timed, ...(v.notesOnly ? [] : inPlaceLine(ctx, changedInPlace))]
    return { ops, refused: notes, ...(already.length ? { already } : {}), ...(appliedInPlace.length ? { applied: appliedInPlace } : {}), written: ops.length + writtenInPlace, ...(info.length ? { notes: info } : {}), ...(elementChanges.length || speakerNotes.length ? { slideOps: { ...emptySlideOps(), elementChanges, speakerNotes } } : {}) } // (every refused note here is a part not done: a locked slide, a slide with no text, a slide the goal could not be met on)
  },
  // every slide in the result already met its goal (writeValid accepts nothing else); the check is the safety net that nothing slipped through
  check(ctx, ids, v, step) {
    const goal = textGoal(v)
    const out: Unmet[] = []
    for (const o of step.ops) {
      if (o.op !== 'edit_slide') continue
      const before = slideOf(ctx, o.slideId)?.content as SlideContent | undefined
      if (!before) continue
      const why = v.notesOnly ? notesProblem(before, o.content as SlideContent) ?? timedProblem(o.content as SlideContent, v.notesSeconds) : sameWords(before, o.content as SlideContent) ? 'it came back with the same words' : textGoalProblem(before, o.content as SlideContent, goal)
      if (why) out.push({ slideId: o.slideId, why })
    }
    return out
  },
}

/** layouts that show a picture */
const PICTURE_LAYOUTS = new Set(['split-image-text'])
const hasPicture = (s: { content?: unknown; background?: { type: string } | undefined; elements?: { type: string; decorative?: boolean | undefined }[] }) => !!(s.content as { imageUrl?: string } | undefined)?.imageUrl || s.background?.type === 'image' || (s.elements ?? []).some((e) => e.type === 'image' && !e.decorative)

const LAYOUT_RULES = `Return {"slides":[{"slideId":"<id>","content":{...}}]}: every slide in input.slides re-fitted into a DIFFERENT layout from its current one (input.slides[].layout).
- If input.layout is set, use that layout for every slide.
- Otherwise choose for each slide the layout that suits its content: a sequence or steps → process, timeline or roadmap; two sides or options → comparison; key figures → metrics or big-number; several themes → agenda or matrix; a story or example → case-study or quote; how parts fit together → architecture; stages that narrow → funnel; strengths, weaknesses, opportunities and threats → swot; three or four core ideas → pillars; plans with their prices → pricing; a question to check understanding → quiz. Neighbouring slides get different layouts; prefer layouts the deck uses little (input.look.layoutsInUse). Use split-image-text only for a slide that already has a picture.
- Keep the slide's own words and every fact, trimmed to the field sizes; never invent figures, names or claims.
- input.items, when present, are the items the person listed for this slide ("an architecture diagram: web app, API, database, queue"): show EVERY one of them, in their words, as the layout's items; the slide's own words fill the rest. An item that is a quote or a figure ("Less typing, more selling", "85%") is the quote or the big number itself, exactly as given. When a figure is given without saying what it measures, its label is the slide's own topic in the slide's words, never a claim about what the figure means (no "efficiency gain", no "growth").
- input.problems, when present, lists what was wrong with your previous answer: fix exactly that.
Layout JSON shapes:
${LAYOUT_SHAPES}`

/**
 * A new LAYOUT for slides (pass B). A slide arranged by hand that still has its words as layout content can take one, but only once the person agrees: the new
 * layout re-places everything from its words and their own placement goes (Undo brings it back). A slide imported from a file (or built by hand) has no layout
 * content: it is said plainly, with what can be done instead (its words change in place).
 */
function layoutTargets(ctx: RunCtx, ids: string[]): { ok: string[]; hand: string[]; notes: string[]; blocked: Preflight['blocked'] } {
  const w = writable(ctx, ids)
  const hand: string[] = [], notes: string[] = [], blocked: Preflight['blocked'] = []
  for (const b of w.blocked) {
    const s = slideOf(ctx, b.slideId)!
    if (b.why === 'edited by hand' && s.content) { hand.push(b.slideId); continue }
    const n = numberFor(ctx, b.slideId)
    if (b.why === 'edited by hand') { blocked.push({ ...b, why: 'it came from a file or was built by hand, so it has no layout to change', soft: true }); notes.push(`Slide ${n} came from a file or was built by hand, so it has no layout I can change. I can still change its words where they are ("rewrite the words of slide ${n}").`) }
    else { blocked.push(b); notes.push(`Slide ${n} is locked, so I left it alone.`) }
  }
  return { ok: w.ok, hand: ids.filter((id) => hand.includes(id)), notes, blocked }
}

export const layout: Capability<z.infer<typeof VALUES.layout>> = {
  family: 'layout', values: VALUES.layout, scope: 'slides', cost: 'writing',
  preflight: (ctx, ids) => { const t = layoutTargets(ctx, ids); return { blocked: t.blocked, doable: t.ok.length + t.hand.length } },
  async run(ctx, ids0, v0, problems) {
    // "look like slide N": the layout of that slide is the layout asked for (a slide built by hand or part of a template animation has no layout to copy)
    let ids = ids0, v = v0
    const pre: string[] = []
    if (v0.like !== undefined) {
      const src = ctx.virtual.slides[v0.like - 1]
      if (!src) return { ops: [], refused: [`There is no slide ${v0.like} to copy the layout from.`] }
      if (src.layoutId.startsWith('morph') || src.manual) return { ops: [], refused: [`Slide ${v0.like} was ${src.manual ? 'built by hand' : 'made from an animated template'}, so it has no layout I can copy.`] }
      ids = ids0.filter((id) => id !== src.id)
      if (ids.length < ids0.length) pre.push(`Slide ${v0.like} is the one being copied, so I left it as it is.`)
      v = { ...v0, layout: src.layoutId as never }
    }
    // a layout that SHOWS a figure ("one big number", "key figures") needs a figure: from the slide or from the message, never one made up (P02, 2026-12-16: a slide with no
    // number came back in another layout). With none, the person is asked for it; nothing is changed or charged
    if (v.layout === 'big-number' || v.layout === 'metrics') {
      const said = /\d/.test(ctx.instruction.replace(/\bslides?\s+\d+(\s*(,|and|to|-|–)\s*\d+)*/gi, ''))
      const none = said ? [] : ids.filter((id) => { const c = slideOf(ctx, id)?.content; return c && !/\d/.test(textOf(c).join(' ')) }) // (any digit counts: "3 regions" can be shown big)
      if (none.length) {
        const ns = none.map((id) => numberFor(ctx, id)), one = ns.length === 1
        const which = one ? `Slide ${ns[0]} has` : `Slides ${ns.slice(0, -1).join(', ')} and ${ns.at(-1)} have`
        return { ops: [], ask: { text: `${which} no number to show${v.layout === 'big-number' ? ' big' : ''}, and I never make one up. Which number should ${one ? 'it' : 'they'} show? For example: "make slide ${ns[0]} one big number: 40% faster delivery". Nothing was changed yet.`, options: [] } }
      }
    }
    const t = layoutTargets(ctx, ids)
    // ONLY slides imported from a file (no layout to change) and no layout named: the request was about how they read ("make slide 2 more professional" can mean words
    // or looks), and the one thing that can be done is offered, never guessed: "Yes" rewrites their words where they are, with the person's own request (nothing charged before)
    // ONLY slides with no layout to change (imported from a file, or built by hand) and no layout named: the request was about how they look or read ("make slide 2 more
    // professional" can mean looks or words), so what CAN be done is offered, never guessed: "Tidy how it looks" (pass F's polish, by code, every word kept) and, where
    // there are words to change in place, "Change the words" (the person's own request, written in place; nothing charged before)
    const noLayout = t.blocked.filter((b) => b.soft).map((b) => b.slideId)
    if (!t.ok.length && !t.hand.length && !v0.layout && v0.like === undefined && noLayout.length && noLayout.length === t.blocked.length) {
      const wordsOnly = noLayout.filter((id) => inPlaceBoxes(slideOf(ctx, id)!).length)
      const ns = noLayout.map((id) => numberFor(ctx, id)), one = ns.length === 1
      const which = one ? `Slide ${ns[0]}` : `Slides ${ns.slice(0, -1).join(', ')} and ${ns.at(-1)}`
      const its = one ? 'its' : 'their'
      return { ops: [], ask: { text: `${which} came from a file or ${one ? 'was' : 'were'} built by hand, so ${one ? 'it has' : 'they have'} no layout I can change. I can tidy how ${one ? 'it looks' : 'they look'} (line up, space and size what is there, every word kept)${wordsOnly.length ? `, or make ${its} words more polished where they are` : ''}. Nothing was changed yet. Which would you like?`, options: [
        { label: 'Tidy how it looks', reply: 'Tidy how it looks', confirm: { kind: 'proceed', tasks: [{ family: 'polish', targets: ns.map((n) => ({ by: 'number', n })), values: {} }] } },
        ...(wordsOnly.length ? [{ label: 'Change the words', reply: 'Change the words where they are', confirm: { kind: 'text_bulk' as const, request: ctx.instruction.slice(0, 400), slideIds: wordsOnly } }] : []),
        { label: 'No, leave it', reply: 'No, leave it as it is' },
      ] } }
    }
    const notes = [...pre, ...t.notes]
    // slides the person arranged by hand: asked first (nothing done, nothing charged); confirmed, they are re-laid out like the others
    const agreed = ctx.confirm?.kind === 'relayout' ? new Set(ctx.confirm.slideIds) : new Set<string>()
    const unasked = t.hand.filter((id) => !agreed.has(id))
    if (unasked.length) {
      const ns = unasked.map((id) => numberFor(ctx, id)), one = ns.length === 1
      const which = one ? `Slide ${ns[0]}` : `Slides ${ns.slice(0, -1).join(', ')} and ${ns.at(-1)}`
      const all = [...t.ok, ...t.hand]
      return { ops: [], ask: { text: `${which} ${one ? 'was' : 'were'} arranged by hand. A new layout re-places everything on ${one ? 'it' : 'them'} from ${one ? 'its' : 'their'} words, so your own placement and sizes go (Undo brings them back). Nothing was changed yet. Go ahead?`, options: [{ label: 'Yes, new layout', reply: 'Yes, give them a new layout', confirm: { kind: 'relayout', slideIds: ids.filter((id) => all.includes(id)), ...(v.layout ? { layout: v.layout } : {}) } }, { label: 'No, keep my layout', reply: 'No, keep my layout' }] } }
    }
    const ok = [...t.ok, ...t.hand]
    const overHand = new Set(t.hand)
    const ops: Step['ops'] = []
    // the items the person listed for ONE slide whose layout they named are shown on it (P05, 2026-12-16: "an architecture diagram: web app, API, database, queue" kept the old steps)
    const items = v.layout && ok.length === 1 ? listedItems(ctx.instruction) : []
    // the words or the figure the person GAVE for the one slide ("a quote slide with the quote 'Less typing, more selling'", "a big number slide that shows 85%"): the writer is told them and the answer must show them
    const given = v.layout && ok.length === 1 ? givenForLayout(v.layout, ctx.instruction) : ''
    if (given) items.push(given)
    const groups = batches(ctx, ok)
    let finished = 0
    const say = () => ctx.progress?.(`Choosing new layouts for ${ok.length} ${ok.length === 1 ? 'slide' : 'slides'}`, finished, groups.length)
    say()
    const results = await inParallel(groups, WRITE_AT_ONCE, (group) => writeValid(ctx, group, problems,
        (sub, why) => ctx.write({
          card: 'layout', rules: LAYOUT_RULES, route: 'quality', schema: slidesOut,
          input: { ...(v.layout ? { layout: v.layout } : {}), ...(items.length ? { items } : {}), slides: sub.map((id) => slideInput(ctx, id)), ...(why.length ? { problems: why } : {}) },
        }),
        (id, c) => {
          if (c.layout === slideOf(ctx, id)!.layoutId) return `it kept the ${c.layout} layout; it needs a different one`
          // a new layout shows the SAME words in another arrangement: it may shorten them or reuse them as a label, never bring in words the slide did not have (C33, 2026-12-15)
          // (a layout the person NAMED may need a few words of its own, "one big number with a short line": the rule holds for a new layout they did not name)
          if (!v.layout) { const was = slideOf(ctx, id)!.content; if (was) { const vocab = (x: SlideContent) => textOf(x).join(' ').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2); const had = new Set(vocab(was)); const fresh = [...new Set(vocab(c).filter((w) => !had.has(w)))]; if (fresh.length > Math.max(3, had.size * 0.1)) return `it brings in words the slide did not have (${fresh.slice(0, 6).join(', ')}): a new layout keeps the slide's own words (shorten them to fit, never add)` } }
          if (v.layout && c.layout !== v.layout) return `it must use the ${v.layout} layout`
          { const left = items.filter((it) => !isShown(c, it)); if (left.length) return `it leaves out ${left.map((x) => `"${x}"`).join(', ')}: show every item the person listed` }
          // a picture layout for a slide with no picture would show an empty picture box: refused unless the person asked for that layout by name
          if (PICTURE_LAYOUTS.has(c.layout) && !v.layout && !hasPicture(slideOf(ctx, id)!)) return `the ${c.layout} layout needs a picture and this slide has none: choose a layout without a picture`
          return null
        },
      ).then((r) => { finished++; say(); return r }))
    for (const [gi, group] of groups.entries()) {
      const { good, failed } = results[gi]!
      for (const slideId of group) { const c = good.get(slideId); if (c) ops.push({ op: 'restructure_slide', slideId, content: c, ...(overHand.has(slideId) ? { overHand: true as const } : {}) }) }
      notes.push(...couldNotFit(ctx, failed))
    }
    return { ops, refused: notes, written: ops.length } // (every note here is a part not done: a locked slide, a slide with no layout content, a slide the goal could not be met on)
  },
  check(ctx, ids, v, step) {
    const chosen = step.ops.filter((o) => o.op === 'restructure_slide').map((o) => (o as { content: SlideContent }).content.layout)
    // several slides asked for "different layouts" must not all come back the same (the whole step is about that, so it is withheld as a whole when it does)
    return !v.layout && chosen.length >= 3 && new Set(chosen).size === 1 && writable(ctx, ids).ok.length >= 3 ? [{ why: `all ${chosen.length} slides came back with the same layout (${chosen[0]}); neighbouring slides need different layouts` }] : []
  },
}

const ADD_RULES = `Return {"slides":[{"content":{...}}]} with exactly input.count new slides, in order.
- Each new slide continues the deck's story at its place (input.places[i] gives the titles of the slides before and after it) in the same voice and density as the deck.
- About: input.about. If input.layout is set, use it; a closing or thank-you slide uses "thank-you"; otherwise choose the layout that suits the content and differs from the neighbours.
- Use only facts already in the deck (input.deck) or in <source> blocks.
- When the message gives the items of a list, table or pricing (names, prices, figures), the slide holds exactly those: no column, row, tier or item the person did not give, and no feature or description for them. Where the slide needs more, leave it out.
- input.problems, when present, lists what was wrong with your previous answer: fix exactly that.
- A QUESTION for the reader (an FAQ, a quiz, a discussion prompt) needs no facts: write every question in full. Only an ANSWER that needs a fact the deck does not have is a bracketed blank such as [your free trial policy]; never blank a question. An FAQ or a list of questions is a "title-body" slide with one full question per bullet, each ending with "?" (not a quiz, pricing or pillars slide: those need answers, figures or facts).
Layout JSON shapes:
${LAYOUT_SHAPES}`

/** what the person gave to be SHOWN by a layout they named: the words in quotes for a quote slide, the figure for a big number slide ("shows 85%", "of 40% faster"); '' when they gave none */
export function givenForLayout(layout: string, message: string): string {
  const plain = message.replace(/\bslides?\s+\d+(\s*(,|and|to|-|–)\s*\d+)*/gi, ' ')
  if (layout === 'quote') return /["“‘']([^"”’']{3,200})["”’'](?=\s|[.,!?;:]|$)/.exec(plain)?.[1]?.trim() ?? ''
  if (layout === 'big-number') return /[$€£₹]?\d[\d,.]*\s?(?:%|[kKmMbB]\b)?/.exec(plain)?.[0]?.trim().replace(/[.,]$/, '') ?? ''
  return ''
}
/** the items a message LISTS after a colon ("a timeline: Q1 beta, Q2 launch, Q3 scale"): short ones only (a sentence after a colon is not a list) */
export function listedItems(message: string): string[] {
  const after = /:\s*([^\n]+)$/.exec(message)?.[1]
  if (!after) return []
  // (a comma inside a number, "₹2,499", is not a separator)
  const items = after.split(/\s*(?:,(?!\d{3}\b)|;|\band\b)\s*/i).map((x) => x.trim().replace(/[.!]+$/, '')).filter(Boolean)
  return items.length >= 2 && items.every((x) => x.split(/\s+/).length <= 6) ? items : []
}
/** words as they read, punctuation aside ("Result: 40% faster" shows "result 40% faster") */
const plainWords = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}%₹$€£]+/gu, ' ').replace(/\s+/g, ' ').trim()
const shown = (c: SlideContent) => plainWords(textOf(c).join(' '))
/** an item the person listed is on the slide when every one of its words is ("Q1 beta" shown as "Q1 · Execute the beta": P06, 2026-12-16), in any order */
export const isShown = (c: SlideContent, item: string) => { const on = new Set(shown(c).split(' ')); return plainWords(item).split(' ').every((w) => on.has(w)) }

export const addSlide: Capability<z.infer<typeof VALUES.add_slide>> = {
  family: 'add_slide', values: VALUES.add_slide, scope: 'none', cost: 'writing',
  async run(ctx, _ids, v, problems) {
    // four or more new slides are written at once: shown first with what it costs, and confirmed (the confirmed numbers come from the request, never from the model)
    if (ctx.confirm?.kind !== 'add_bulk' && v.count >= 4 && v.where !== 'after') {
      const now = ctx.virtual.slides.length
      return { ops: [], ask: { text: `This writes ${v.count} new slides${v.about ? ` about "${v.about.slice(0, 120)}"` : ''}, taking the deck from ${now} to ${now + v.count} slides. ${costOf(ctx, v.count)}Ctrl+Z takes the new slides away right after. Go ahead?`, options: [{ label: `Yes, add ${v.count} slides`, reply: 'Yes, add those slides', confirm: { kind: 'add_bulk', count: v.count, where: v.where as 'end' | 'start' | 'spread', ...(v.about ? { about: v.about } : {}), ...(v.layout ? { layout: v.layout } : {}) } }, { label: 'No, leave the deck', reply: 'No, leave my deck as it is' }] } }
    }
    let afterId: string | undefined
    if (v.where === 'after') {
      const r = v.after ? ctx.resolveAnchor([v.after]) : { ok: false as const, refuse: 'Tell me after which slide the new slides should go.' }
      if (!r.ok) return { ops: [], refused: ['refuse' in r ? r.refuse : r.ask.text] }
      afterId = r.ids.at(-1)
    }
    // a closing slide is one they ASKED for ("add a thank you slide"): it goes last; any other new slide goes before the deck's closing slide, and is never a second one (R18)
    const closingAsked = v.layout === 'thank-you' || /\b(thank|thanks|closing|ending|q\s*&\s*a|questions)\b/i.test(v.about ?? ctx.instruction)
    const hasClosing = ctx.state.slides.some(isClosingRow)
    const points = insertionPoints(ctx.state, v.count, v.where, afterId, closingAsked)
    // a closing slide asked for when the deck already ends with one: said, not a second one, unless they ask for another (LM05, 2026-12-15: "…if there isn't one already" added a second)
    const lastRow = ctx.state.slides[ctx.state.slides.length - 1]
    const onlyIfMissing = /\bif\s+(there\s+)?(is\s*n['o]?t|isn['’]?t|is\s+no|there\s+is\s+no|not\s+(already|there)|none|missing)\b|\bunless\b[^.]{0,30}\b(already|one)\b|\bif\s+(it'?s\s+)?not\s+already\b/i.test(ctx.instruction)
    if (closingAsked && onlyIfMissing && v.count === 1 && v.where !== 'after' && v.where !== 'start' && lastRow && isClosingRow(lastRow))
      return { ops: [], already: [`The deck already ends with a closing slide (slide ${lastRow.n}${lastRow.title ? `, "${lastRow.title.slice(0, 40)}"` : ''}), so I did not add another. Say "add another thank-you slide" if you want a second one.`] }
    const titleAt = (id: string | null) => (id ? slideTitle(ctx.virtual.slides.find((s) => s.id === id)?.content) : '')
    const nextOf = (id: string | null) => { const i = id ? ctx.virtual.slides.findIndex((s) => s.id === id) : -1; return slideTitle(ctx.virtual.slides[i + 1]?.content) }
    const ask = (count: number, why: string[]) => ctx.write({
      card: 'add_slide', rules: ADD_RULES, route: 'quality', schema: newSlidesOut, material: ctx.material.length ? ctx.material : undefined,
      input: {
        count, about: v.about ?? ctx.instruction, ...(v.layout ? { layout: v.layout } : {}),
        places: points.slice(0, count).map((p) => ({ before: v.where === 'start' ? '' : titleAt(p), after: v.where === 'start' ? titleAt(ctx.virtual.slides[0]?.id ?? null) : nextOf(p) })),
        deck: { title: ctx.virtual.title, slides: ctx.state.slides.map((r) => `${r.n}. ${r.title || r.layout}`) },
        ...(why.length ? { problems: why } : {}),
      },
    })
    // every new slide is checked on its own; the ones that do not fit are asked for again (only those), the rest are kept
    const made: SlideContent[] = []
    let missing = v.count
    let why = problems ?? []
    // a figure found nowhere (not in the message, the deck or the sources) is sent back once to be written without it, instead of the whole slide being dropped later (R27)
    const corpus = figureCorpus(ctx.virtual, `${ctx.instruction}\n${memoryWords(ctx.memory)}`, ctx.material.map((m) => m.text))
    for (let attempt = 0; attempt < 2 && missing > 0; attempt++) {
      const out = await ask(missing, why)
      const reasons: string[] = []
      for (const [i, s] of out.slides.slice(0, missing).entries()) {
        const parsed = parseContent(s.content)
        const madeUp = parsed.ok && attempt === 0 ? figuresNotInSources(parsed.content, corpus) : []
        // the items the person LISTED for ONE new slide ("a timeline: Q1 beta, Q2 launch, Q3 scale") are all on it: sent back once with the missing ones (P06, 2026-12-15)
        const left = parsed.ok && attempt === 0 && v.count === 1 ? listedItems(ctx.instruction).filter((it) => !isShown(parsed.content, it)) : []
        if (left.length) { reasons.push(`New slide ${i + 1} was rejected: it leaves out what the person listed: ${left.map((x) => `"${x}"`).join(', ')}. Put every listed item on the slide, in their words.`); continue }
        if (madeUp.length) { reasons.push(`New slide ${i + 1} was rejected: it has figures (${madeUp.slice(0, 5).join(', ')}) that are not in input.deck or the sources; write it again without any figure, year or number that is not there. A field that needs one (a price, a count) gets a bracketed blank such as [price]: never leave a required field out.`); continue }
        if (parsed.ok && parsed.content.layout === 'thank-you' && hasClosing && !closingAsked) reasons.push(`New slide ${i + 1} was rejected: the deck already ends with a closing slide, and a new slide must carry content about input.about, not a second thank-you.`)
        else if (parsed.ok) made.push(parsed.content); else reasons.push(`New slide ${i + 1} was rejected: ${parsed.why}. Every field of the layout is required: a field with no fact from the person gets a bracketed blank such as [price]. ${(() => { const sh = shapeOf(String((s.content as { layout?: unknown } | undefined)?.layout ?? '')); return sh ? `Its fields: ${sh}` : '' })()}`)
      }
      if (out.slides.length < missing) reasons.push(`You returned ${out.slides.length} slide${out.slides.length === 1 ? '' : 's'}; ${missing} are needed.`)
      if (process.env['ASSIST_TRACE'] && reasons.length) console.log('[assist-trace] new slide rejected', JSON.stringify({ attempt, reasons: reasons.map((x) => x.slice(0, 300)) }))
      missing = v.count - made.length
      why = [...(problems ?? []), ...reasons]
    }
    // an agenda lists the deck's own slides: its items come from the slide titles by code (deck-derived.ts), never from the model's wording
    const agendaNotes: string[] = []
    const personListed = listedItems(ctx.instruction).length > 0
    made.forEach((c, i) => { const r = agendaFromDeck(c, ctx.state.slides, personListed); made[i] = r.content; if (r.note) agendaNotes.push(r.note) })
    // what nothing supports is a visible blank, never a guess (grounding.ts): the new slide may only say what the person, their deck or their sources say
    const grounded = await groundSlides(ctx, made)
    grounded.slides.forEach((g, i) => { made[i] = g.content })
    // new slides get their ids here, so a later task of the same message ("…and make them blue") can target them; slides added at the same place keep their order
    const ops: Step['ops'] = []
    const added: string[] = []
    let prevAnchor: string | null | undefined, prevId: string | undefined
    made.forEach((c, i) => {
      const id = ctx.newId()
      const anchor = points[i] ?? null
      const after = prevId !== undefined && anchor === prevAnchor ? prevId : anchor
      ops.push({ op: 'add_slide', id, afterSlideId: after, content: c, ...(v.where === 'start' && after === null ? { atStart: true } : {}) })
      added.push(id); prevAnchor = anchor; prevId = id
    })
    const tplNote = ops.length ? addSlideNote(ctx.virtual) : null
    const stillLeft = v.count === 1 && made[0] ? listedItems(ctx.instruction).filter((it) => !isShown(made[0]!, it)) : []
    const refused = [...(missing > 0 ? [`I could only make ${made.length} of the ${v.count} slides you asked for.`] : []), ...(stillLeft.length ? [`The new slide leaves out ${stillLeft.map((x) => `"${x}"`).join(', ')} from your list: add ${stillLeft.length === 1 ? 'it' : 'them'} by asking, or type ${stillLeft.length === 1 ? 'it' : 'them'} in.`] : [])]
    const notes = [...(tplNote ? [tplNote] : []), ...agendaNotes, ...groundNotes(grounded)]
    return { ops, added, written: ops.length, refused, ...(notes.length ? { notes } : {}) }
  },
}


const PARTS_LAYOUTS = 'title-body'
const MERGE_RULES = `Return {"content":{...}}: ONE slide that combines input.slides into a single slide.
- Use ONLY the words and facts of input.slides: never add a figure, name, claim or example that is not in them.
- Keep the key point of every slide, shorten the wording so it fits; do not drop a figure unless there is no room.
- Layout: "title-body" or input.keepLayout (the first slide's own layout). Use the JSON shape of the layout you choose.
- input.problems, when present, lists what was wrong with your previous answer: fix exactly that.
Layout JSON shapes:
${LAYOUT_SHAPES}`
const SPLIT_RULES = `Return {"slides":[{"content":{...}}, ...]}: input.parts slides made from the ONE slide in input.slide, in reading order.
- Use ONLY the words and facts of that slide: never add a figure, name, claim or example that is not in it. Every part has its own clear title.
- Share the points between the parts so each part is about one idea; keep every figure on one of the parts.
- Layout of each part: "title-body" or input.keepLayout (the slide's own layout). Use the JSON shape of the layout you choose.
- input.problems, when present, lists what was wrong with your previous answer: fix exactly that.
Layout JSON shapes:
${LAYOUT_SHAPES}`
const mergeOut = z.object({ content: z.unknown() })
const splitOut = z.object({ slides: z.array(z.object({ content: z.unknown() })).max(3).default([]) })
/** how many words a slide says (titles included): a merge or split may re-shape the words but must not ADD to them */
const wordCount = (cs: SlideContent[]) => cs.map((c) => textOf(c).join(' ')).join(' ').split(/\s+/).filter(Boolean).length
const pointsOf = (c: SlideContent) => pointLists(c).reduce((a, l) => a + l.count, 0)
const wordsIn = (cs: SlideContent[]) => cs.map((c) => textOf(c).join(' ')).join(' ')
const listOf = (ns: number[]) => (ns.length === 1 ? `slide ${ns[0]}` : `slides ${ns.slice(0, -1).join(', ')} and ${ns.at(-1)}`)
/** "what was kept, what was not", from the real content (never from the writer's word): the figures of the originals that are not on the result, and the number of points before and after */
function keptReport(before: SlideContent[], after: SlideContent[]): string[] {
  const had = figuresOf(wordsIn(before)), has = new Set(figuresOf(wordsIn(after)))
  const lost = had.filter((f) => !has.has(f))
  const p0 = before.reduce((a, c) => a + pointsOf(c), 0), p1 = after.reduce((a, c) => a + pointsOf(c), 0)
  return [
    ...(had.length ? [lost.length ? `These figures from the original ${before.length === 1 ? 'slide' : 'slides'} are not in the result: ${lost.slice(0, 8).join(', ')}.` : `Every figure of the original ${before.length === 1 ? 'slide' : 'slides'} is in the result.`] : []),
    ...(p0 || p1 ? [`The result has ${p1} point${p1 === 1 ? '' : 's'} (the original ${before.length === 1 ? 'slide had' : 'slides had'} ${p0}).`] : []),
  ]
}

/**
 * Merging several slides into one, or splitting one slide into two or three. The writer uses ONLY the words and facts of the slides it is given; code then checks the layout, traces every figure to the
 * deck (the same rule as everything else the assistant writes), and says from the real content what was kept and which figures of the originals are not on the result. A merge keeps the first slide's
 * place and deletes the others; a split keeps the first part in the slide's place and adds the others right after it. Nothing happens to locked or hand-edited slides: the whole request is refused with the reason.
 */
export const combine: Capability<z.infer<typeof VALUES.combine>> = {
  family: 'combine', values: VALUES.combine, scope: 'slides', cost: 'writing',
  async run(ctx, ids, v, problems) {
    const { ok, notes } = writable(ctx, ids)
    if (ok.length < ids.length) return { ops: [], refused: [...notes, 'So I did not merge or split anything: every slide involved has to be open for changes.'] }
    const keep = (id: string) => slideOf(ctx, id)!.layoutId
    // a figure that is nowhere in the person's message, the deck or the sources is refused HERE, before anything is returned: the other slides of a merge must never be deleted for a result that is then refused
    const corpus = [ctx.instruction, ...ctx.material.map((m) => m.text), JSON.stringify(ctx.state.doc.slides.map((s) => withoutIcons(s.content) ?? ''))].join('\n')
    const invented = (cs: SlideContent[]) => [...new Set(cs.flatMap((c) => figuresNotInSources(c, corpus)))]
    const parse = (raw: unknown, first: string) => { const r = parseContent(raw); return r.ok && r.content.layout !== PARTS_LAYOUTS && r.content.layout !== keep(first) ? { ok: false as const, why: `the layout must be ${PARTS_LAYOUTS} or ${keep(first)} (you returned ${r.content.layout})` } : r }
    const op = (slideId: string, c: SlideContent): Step['ops'][number] => (c.layout === keep(slideId) ? { op: 'edit_slide', slideId, content: c } : { op: 'restructure_slide', slideId, content: c })
    if (v.action === 'merge') {
      if (ids.length < 2) return { ops: [], refused: ['Tell me which slides to merge: at least two, for example "merge slides 3 and 4".'] }
      if (ids.length > 4) return { ops: [], refused: ['I can merge up to 4 slides into one at a time.'] }
      let why = problems ?? [], made: SlideContent | null = null, bad = ''
      for (let attempt = 0; attempt < 2 && !made; attempt++) {
        const out = await ctx.write({ card: 'combine_merge', rules: MERGE_RULES, route: 'quality', schema: mergeOut, input: { keepLayout: keep(ids[0]!), slides: ids.map((id) => slideInput(ctx, id)), ...(why.length ? { problems: why } : {}) } })
        const r = parse(out.content, ids[0]!)
        const had = wordCount(ids.map((id) => slideOf(ctx, id)!.content as SlideContent))
        if (r.ok && wordCount([r.content]) > had + 4) { bad = `it has ${wordCount([r.content])} words but the slides only have ${had}: use only their own words, add none`; why = [...(problems ?? []), `Your answer was rejected: ${bad}.`]; continue }
        // a figure found nowhere is sent back ONCE to be written without it (as a new slide is, R27), not refused on the first try: the same slides merged fine on the next answer (E12, 2026-12-21)
        const madeUp = r.ok ? invented([r.content]) : []
        if (madeUp.length && attempt === 0) { bad = `it has figures (${madeUp.slice(0, 5).join(', ')}) that are not in input.slides`; why = [...(problems ?? []), `Your answer was rejected: ${bad}. Use only the figures that are written in input.slides; leave out any other number, year or percentage.`]; continue }
        if (r.ok) made = r.content; else { bad = r.why; why = [...(problems ?? []), `Your answer was rejected: ${bad}. Return the merged slide again so it follows the rules.`] }
      }
      if (!made) return { ops: [], refused: [`I could not fit those slides into one (${bad}), so nothing was changed.`] }
      const bogus = invented([made])
      if (bogus.length) return { ops: [], refused: [`I did not merge them: the merged slide had figures (${bogus.slice(0, 5).join(', ')}) that are not in your slides, your message or your sources, and I never make up numbers. Nothing was changed.`] }
      const nums = ids.map((id) => numberFor(ctx, id))
      return { ops: [op(ids[0]!, made)], slideOps: { removals: ids.slice(1) }, applied: [`Merged ${listOf(nums)} into slide ${nums[0]} and deleted ${listOf(nums.slice(1))}`], notes: keptReport(ids.map((id) => slideOf(ctx, id)!.content as SlideContent), [made]), written: 1 }
    }
    // split
    if (ids.length !== 1) return { ops: [], refused: ['Tell me which ONE slide to split, for example "split slide 5 into two".'] }
    const id = ids[0]!, parts = v.parts ?? 2
    let why = problems ?? [], made: SlideContent[] | null = null, bad = ''
    for (let attempt = 0; attempt < 2 && !made; attempt++) {
      const out = await ctx.write({ card: 'combine_split', rules: SPLIT_RULES, route: 'quality', schema: splitOut, input: { keepLayout: keep(id), parts, slide: slideInput(ctx, id), ...(why.length ? { problems: why } : {}) } })
      const rs = out.slides.map((s, i) => (i === 0 ? parse(s.content, id) : parse(s.content, id)))
      if (rs.length !== parts) { bad = `${parts} slides are needed, you returned ${rs.length}`; why = [...(problems ?? []), `Your answer was rejected: ${bad}.`]; continue }
      const failed = rs.find((r) => !r.ok)
      if (failed && !failed.ok) { bad = failed.why; why = [...(problems ?? []), `Your answer was rejected: ${bad}. Return the parts again so they follow the rules.`]; continue }
      const cs = rs.map((r) => (r as { ok: true; content: SlideContent }).content)
      const had = wordCount([slideOf(ctx, id)!.content as SlideContent]), now = wordCount(cs)
      if (now > had + 4 * (parts - 1) + 2) { bad = `the parts have ${now} words but the slide only has ${had}: share its own words, add none (a title for each part is fine)`; why = [...(problems ?? []), `Your answer was rejected: ${bad}.`]; continue }
      const madeUp = invented(cs)
      if (madeUp.length && attempt === 0) { bad = `the parts have figures (${madeUp.slice(0, 5).join(', ')}) that are not in input.slide`; why = [...(problems ?? []), `Your answer was rejected: ${bad}. Use only the figures written in input.slide; leave out any other number, year or percentage.`]; continue }
      made = cs
    }
    if (!made) return { ops: [], refused: [`I could not split that slide cleanly (${bad}), so nothing was changed.`] }
    const bogus = invented(made)
    if (bogus.length) return { ops: [], refused: [`I did not split it: the new slides had figures (${bogus.slice(0, 5).join(', ')}) that are not in your slide, your message or your sources, and I never make up numbers. Nothing was changed.`] }
    const n = numberFor(ctx, id)
    const added: string[] = []
    const ops: Step['ops'] = [op(id, made[0]!)]
    let prev = id
    for (const c of made.slice(1)) { const nid = ctx.newId(); ops.push({ op: 'add_slide', afterSlideId: prev, content: c, id: nid }); added.push(nid); prev = nid }
    return { ops, added, applied: [`Split slide ${n} into ${parts} slides (${n} to ${n + parts - 1})`], notes: keptReport([slideOf(ctx, id)!.content as SlideContent], made), written: parts }
  },
}
