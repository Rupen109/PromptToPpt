import type { SourceBrief } from './context.ts'
import { randomUUID } from 'node:crypto'
import { AIUnavailableError } from '@prompttoppt/ai'
import type { ZodType } from 'zod'
import { ASSIST_LIMITS, same } from '@prompttoppt/validation'
import type { Entitlements, Presentation, Restructure, SlideContent } from '@prompttoppt/validation'
import { compileAssist, type AssistOperation, type CompiledAssist, type ConversationTurn, type RecentChange } from '../ai/ai-assist.ts'
import { nothingToTidy } from './capabilities/polish.ts'
import { CAPABILITIES } from './capabilities/index.ts'
import { META } from './capabilities/meta.ts'
import { brandReview } from './brand-review.ts'
import type { UiAction } from './capabilities/types.ts'
import { appRequest, appRequests, requestsIn } from './app-requests.ts'
import { UNSUPPORTED_IDS, refusalNote, unsupportedLabels } from './not-supported.ts'
import { figuresFromTheWords, heldToTheWords, slidesSaid, takenBack, type SaidContext } from './said.ts'
import { repairMessage } from './message/clean.ts'
import { StopError } from './runs.ts'
import { ABOUT_YOU, aboutMyChanges, QUESTION_RULES, checkedAnswer, deckAnswerSchema, deckForQuestions, wordSpelling } from './deck-question.ts'
import { STORY_RULES, composeStory, storyAdviceSchema, storyOutline } from './story-advice.ts'
import { reviewDeck, reviewFindings, themeMode as themeOf } from '@prompttoppt/theme'
import { orderAfter } from './capabilities/slides.ts'
import { repairRewriteCount } from './capabilities/repair.ts'
import { capabilityViews, describeCapabilities, isReady, slideKindOf, type CapCtx } from './registry.ts'
import type { SlideKind } from './capabilities/types.ts'
import { FEATURE_NEEDED, emptySlideOps, type Capability, type Continuation, type Preflight, type RunCtx, type SlideOps, type Step, type Unmet } from './capabilities/types.ts'
import { blockedText } from './capabilities/preflight.ts'
import { writePrompt, type WriteRequest } from './planner.ts'
import { CONFLICT_RULES, checkedConflicts, conflictQuestion, withConflicts, type Conflict } from './conflicts.ts'
import { byTitle, COLOUR_NAMES, needsObjects, resolveElements, resolveTargets, topicNotInDeck, type Question } from './resolve.ts'
import { buildState, numberOf, type DeckState } from './state.ts'
import { applyAttachmentUses } from './attachments.ts'
import { likeCopiedSlide } from './capabilities/copy-design.ts'
import type { AttachmentItem } from '../attachments/roles.ts'
import { readingPrompt, type Reading } from './reading.ts'
import { transformPlanSchema, transformWrites } from './transform-plan.ts'
import { memoryWords, type MemoryContext } from './memory/blocks.ts'
import { onlyToRemember } from './memory/notes.ts'
import { checkPrompt, describePlan, notDoneNote, nothingDoneNote, problemLines, worthChecking, type CheckAnswer, type CheckProblem } from './check.ts'
import { intentSchema, objectsPrompt, understandPrompt, type ElementOpsAnswer, type Family, type Intent, type Ref, type Task } from './understand.ts'

/**
 * The assistant, stage by stage: STATE (facts) → READ (cheapest model: the message restated with the conversation) → UNDERSTAND (cheapest model) → RESOLVE (code) → DO (capabilities; a writing call only where
 * words must be written) → CHECK (each capability's own check, one targeted retry) → VALIDATE (compileAssist: locks, plan, content sanitiser).
 * The route only does auth, credits and the response; the model calls come in through `deps`, so every stage is testable without a model.
 */
/** a part to run again on its own ("Try again"): the words to send, and the slide it was for */
export interface RetryPart { text: string; slideId?: string }

export interface AssistantInput {
  doc: Presentation
  /** the data tables of the deck's sources, attached files and linked pages (the route reads them: sources/tables.ts), for charts and tables made from data */
  dataTables?: (() => Promise<import('./capabilities/types.ts').DataTable[]>) | undefined
  dataTexts?: (() => Promise<import('./capabilities/types.ts').Passage[]>) | undefined
  earlierData?: (() => Promise<{ tables: import('./capabilities/types.ts').DataTable[]; texts: import('./capabilities/types.ts').Passage[] }>) | undefined
  /** published figures for a chart (Wikipedia free; the web search after a yes): capabilities/types.ts RunCtx.figureLookup */
  figureLookup?: import('./capabilities/types.ts').RunCtx['figureLookup']
  sourcePieces?: import('./capabilities/types.ts').RunCtx['sourcePieces']
  /** the plan's slide limit per deck */
  maxSlides?: number | undefined
  ent: Pick<Entitlements, 'features'>
  instruction: string
  conversation?: ConversationTurn[] | undefined
  /** what this person told the assistant earlier: the deck's brief and their notes (memory/, docs/ASSISTANT_MEMORY.md); absent = nothing remembered */
  memory?: MemoryContext | undefined
  /** makes and stores a QR code image (the route) */
  makeQr?: RunCtx['makeQr']
  activeSlideId?: string | undefined
  onlySlideId?: string | undefined
  recent?: RecentChange[] | undefined
  /** read pages and attached sources: facts a writing task may use */
  material?: { id: string; title: string; text: string }[] | undefined
  /**
   * Material that arrives later: the pages linked in the message, read while the message is understood (pass D). Waited for only once tasks will really run (a question,
   * a chat or a plan to confirm never waits for it); it then comes before `material`, as the pages of the message always did.
   */
  materialLater?: (() => Promise<{ id: string; title: string; text: string }[]>) | undefined
  hasSources?: boolean | undefined
  /** what the chat is about (context.ts): the sources in play, built by the route from what is stored */
  sourceBrief?: SourceBrief[] | undefined
  /** who is asking, what their plan has and which flags are on: what the assistant may do is decided from these (registry.ts), not guessed */
  isOwner?: boolean | undefined
  /** what the person has selected in the editor right now */
  selection?: { slideIds?: string[] | undefined; elementIds?: string[] | undefined } | undefined
  /** the person's own uploaded pictures (newest first) and saved brand kit, loaded by the route */
  uploads?: { id: string; url: string; name: string }[] | undefined
  /** what was attached to THIS message, in the order attached (attachments/roles.ts) */
  attached?: AttachmentItem[] | undefined
  pictureColors?: RunCtx['pictureColors']
  brand?: RunCtx['brand'] | undefined
  siteBrand?: RunCtx['siteBrand']
  picture?: RunCtx['picture']
  brandKits?: RunCtx['brandKits']
  brandThemeList?: RunCtx['brandThemeList']
  comments?: RunCtx['comments']
  previousVersion?: RunCtx['previousVersion']
  kits?: RunCtx['kits']
  findSubject?: RunCtx['findSubject']
  readDesign?: RunCtx['readDesign']
  designPictures?: RunCtx['designPictures']
  logoBrand?: RunCtx['logoBrand']
  /** a deck-level plan the person confirmed (see capabilities/restructure.ts) */
  confirm?: Restructure | undefined
  flags?: Record<string, boolean> | undefined
  planName?: string | undefined
  /** the credit prices of this person's model (the route reads them from credit_cost): one AI edit, and each further slide written. Shown in every confirm question. */
  price?: { edit: number; slide: number } | undefined
}

export interface AssistantDeps {
  /** STEP 0 (reading.ts): the message restated with the conversation, before anything is decided; absent, failed or timed out = understood from the message alone */
  read?: ((p: { system: string; prompt: string }) => Promise<Reading>) | undefined
  /** the reading of this message, handed back so the route can keep its memory notes once the answer is delivered (never before) */
  onRead?: ((r: Reading) => void) | undefined
  /** `parts` = how many separate requests the reading found: a long message needs a longer answer (the route sizes the output budget from it) */
  understand: (p: { system: string; prompt: string }, opts?: { parts?: number }) => Promise<Intent>
  /** the second step for object tasks: which objects and what to do to them (see understand.ts objectsPrompt); absent = the first step's operations are used as they are */
  understandOps?: ((p: { system: string; prompt: string }) => Promise<ElementOpsAnswer>) | undefined
  write: <T>(p: { system: string; prompt: string }, schema: ZodType<T>, route: 'quality' | 'fast', card: string) => Promise<T>
  /** called once, after planning and BEFORE any writing call, with the price units of the whole message; throws when the person cannot pay */
  authorize?: ((units: number) => Promise<void>) | undefined
  newId?: (() => string) | undefined
  /** what the request is doing now, for the person waiting (assistant/progress.ts); optional, never part of the answer */
  progress?: ((text: string, done?: number, total?: number) => void) | undefined
  /** THE CHECK STEP (check.ts): the finished answer, described by code, held against the message by the cheapest model; absent = not checked. A failed or slow check = delivered as it was */
  verify?: ((p: { system: string; prompt: string }) => Promise<CheckAnswer | null>) | undefined
}

export type AssistantOutcome =
  | { kind: 'chat' }
  | { kind: 'off_topic' }
  | { kind: 'answer'; text: string }
  | { kind: 'ask'; question: Question }
  /** `compiled.applied` lists the validated changes; `applied` the slide-management lines (delete, move, duplicate, lock, gradients, picture removal) */
  | { kind: 'done'; /** a workflow action prepared for the person to confirm */ ui?: UiAction; /** done outside the deck (confirmed): what was done */ outside?: string[]; /** answers built by code (summaries) */ answers?: string[]; compiled: CompiledAssist; slideOps: SlideOps; applied: string[]; notes: string[]; /** the notes that are a part NOT done */ refused: string[]; /** the notes that say a part was already so */ already: string[]; units: number; families: Family[]; written: number; /** what is still to do after a big message (the person's own words, one per part): offered as the next step */ later?: string[]; /** a plan limit is why something was refused: the reason, so the panel can offer the upgrade */ upgrade?: string; /** a long job done in parts: the button for the next part */ continuation?: Continuation; /** parts whose AI call failed (not done, not charged): their own words and the slide they were for, so the panel can offer "Try again" for just them */ retry?: RetryPart[]; /** what the check step found (check.ts), for the request's record: the first answer's problems, the second's, and which answer was delivered */ checked?: Checked }

/** the check step's record of one message: `first` = the problems of the first answer; `second` = of the answer planned again (null = its check failed); `result` = what was delivered */
export interface Checked { first: CheckProblem[]; second?: CheckProblem[] | null | undefined; result: 'first' | 'second' | 'partly' | 'nothing' | 'asked' }

/** how many tasks one message does; a longer message is done step by step (the rest is named and offered as the next step) */
const MAX_STEP = ASSIST_LIMITS.changesPerMessage
/** how many writing tasks run at the same time inside one message (different slides only) */
const WAVE = 4

/**
 * The order tasks of one message run in, whatever order they were said: slides are added, removed, moved, merged or split FIRST (so every later task finds them),
 * then the words, then layouts and objects, then the look (colours, fonts, pictures, brand), then motion. Inside a phase the message's own order is kept.
 * "Add a slide about pricing and make it a table" therefore always adds first; "rewrite slide 3 and lock it" rewrites before locking.
 */
const PHASE: Partial<Record<Family, number>> = {
  add_slide: 0, duplicate_slide: 0, combine: 0, restructure: 0, remove_slide: 0, move_slide: 0,
  text: 1, enrich: 1, repair: 1,
  layout: 2, element: 2, readability: 2, copy_design: 2,
  palette: 3, template: 3, fonts: 3, background: 3, brand: 3, footer: 3, picture: 3, refresh_pictures: 3, lock_slide: 3, hide_slide: 3, qr_code: 3,
  slide_mode: 3.5, // (after the deck's own design changes: "make it dark, keep slide 1 light" pins slide 1 on the dark deck)
  motion: 4, transition: 4,
}
const phaseOf = (f: Family) => PHASE[f] ?? 5
/** tasks that change WHICH slides exist: never run beside another task */
const CHANGES_SLIDES = new Set<Family>(['add_slide', 'duplicate_slide', 'combine', 'restructure', 'remove_slide', 'move_slide'])

const STOP = new Set(['the', 'and', 'for', 'with', 'this', 'that', 'slide', 'slides', 'make', 'please', 'then', 'also', 'into', 'from', 'all', 'every', 'one', 'more'])
const words = (t: string) => new Set((t.toLowerCase().match(/[a-z0-9#]{3,}/g) ?? []).filter((w) => !STOP.has(w)))
/**
 * The parts of the message (reading.parts) that no task and no "unsupported" entry accounts for: judged by the words they share, and ONLY when the count already says
 * something is missing (never a false "I didn't do X" for a part that was simply worded differently). At most as many as are missing.
 */
export function uncoveredParts(parts: string[], intent: Intent): string[] {
  const short = parts.length - (intent.tasks.length + intent.unsupported.length + (intent.unread ?? []).length)
  if (short <= 0) return []
  const said = [...intent.tasks.map((t) => t.phrase ?? ''), ...intent.unsupported, ...(intent.unread ?? [])].map(words)
  const overlap = (p: string) => { const w = words(p); return Math.max(0, ...said.map((x) => [...w].filter((y) => x.has(y)).length)) }
  return parts.map((p) => ({ p, o: overlap(p) })).sort((a, b) => a.o - b.o).slice(0, short).filter((x) => x.o < Math.min(2, words(x.p).size)).map((x) => x.p)
}

/** a "cannot do" entry whose every word (but the generic ones) is in the phrase of a task of the same answer: that part IS being done, so it is not refused. Listed ids (not-supported.ts) are always kept. */
const GENERIC = new Set(['theme', 'deck', 'presentation', 'whole', 'our', 'your', 'its', 'apply', 'use', 'put', 'add', 'change'])
export function doneByATask(u: string, intent: Intent): boolean {
  if (UNSUPPORTED_IDS.includes(u as (typeof UNSUPPORTED_IDS)[number])) return false
  const need = [...words(u)].filter((w) => !GENERIC.has(w))
  return need.length > 0 && intent.tasks.some((t) => { const have = words(t.phrase ?? ''); return need.every((w) => have.has(w)) })
}

/**
 * A model call that only IMPROVES an answer already in hand (the second look, the every-part re-ask): when it fails (a bad answer, a busy model), the first answer stands, the person is
 * never shown "the AI service is busy" for it (owner QA 2026-12-13: a good first answer was lost to a failed second look). A stop the person asked for still stops.
 */
async function optional<T>(call: Promise<T>): Promise<T | null> {
  try { return await call } catch (e) { if (e instanceof StopError) throw e; return null }
}

/** a task ready to run: `index` is its place in the message ("added_by_task" references use it) */
interface Planned { index: number; task: Task; cap: Capability<any>; values: any; estimate: number }

/**
 * Price units of a message (docs/MARGIN_POLICY.md, 2026-11-26: pay for the work done): 0 = free (undo); 1 = the base AI edit, which covers understanding the message,
 * any work done by code alone (colours, theme, moves) and the FIRST written slide; then 1 more for each further slide the AI writes (charged at the `ai_write_slide` price).
 */
/**
 * The word rules read English words: they act when every LETTER of the message is Latin script. Symbols, digits and typography never stop them ("revenue ₹48 Cr", curly quotes,
 * dashes: P01, 2026-12-16, the rule was skipped for the ₹ sign); a message in another script (Hindi, Arabic, Japanese…) goes to the model as before.
 */
/** a message that names an action on an object (a verb of change plus a direction, size, colour or effect): the person has said what to do */
const ACTION_WORDS = /\b(?:move|moving|shift|push|slide|morph|resize|bigger|smaller|larger|enlarge|shrink|rotate|flip|align|centre|center|colou?r|animate|fade|zoom|spin|lock|hide|delete|remove|group|crop|round|blur|shadow|border|left|right|top|bottom|up|down)\b/i
export const instructionHasAnAction = (t: string): boolean => ACTION_WORDS.test(t)
export const latinWords = (t: string): boolean => !/[^\p{Script=Latin}\P{L}]/u.test(t)

export function priceUnits(planned: { cap: Capability<any>; estimate: number }[]): number {
  if (planned.every((p) => p.cap.cost === 'free')) return 0
  const written = planned.filter((p) => p.cap.cost === 'writing').reduce((a, p) => a + p.estimate, 0)
  return 1 + Math.max(0, written - 1)
}

/** the credits of a message from its price units, for the person to see before they confirm (null when the route gave no prices) */
export function creditsFor(units: number, price: AssistantInput['price']): number | null {
  if (!price) return null
  return units === 0 ? 0 : price.edit + (units - 1) * price.slide
}
/** "It uses 13 credits." (or nothing when the price is not known) */
export const creditsLine = (units: number, price: AssistantInput['price']) => { const n = creditsFor(units, price); return n === null ? '' : ` It uses ${n} credit${n === 1 ? '' : 's'}.` }

const clipWords = (t: string, max: number) => (t.length <= max ? t : `${t.slice(0, max - 1).replace(/\s+\S*$/, '')}…`)
/** one task in a few plain words (for the plan preview and the progress steps): what, and where */
function describeTask(t: Task): string {
  const refs = t.targets as { by: string; n?: number; from?: number; to?: number }[]
  // a change made to the whole deck (colours, fonts, footer…) is never "on this slide"
  const deckWide = !refs.length && META[t.family].scopes.every((x) => x === 'deck')
  const where = deckWide ? 'the whole deck' : !refs.length || refs.every((r) => r.by === 'current') ? 'this slide' : refs.every((r) => r.by === 'added_by_task') ? 'the new slide' : refs.map((r) => (r.by === 'number' ? `slide ${r.n}` : r.by === 'range' ? `slides ${r.from} to ${r.to}` : r.by === 'all' ? 'every slide' : r.by === 'last' ? 'the last slide' : 'the slides named')).join(', ')
  const v = t.values as { type?: string; ops?: { op: string; to?: string; effect?: string }[]; color?: string; request?: string }
  if (t.family === 'add_slide') { const a = t.values as { count?: number; where?: string; about?: string }; return `add ${(a.count ?? 1) > 1 ? `${a.count} slides` : 'a slide'}${a.about ? ` about ${a.about}` : ''}${a.where === 'end' ? ' at the end' : a.where === 'start' ? ' at the start' : ''}` }
  if (t.family === 'duplicate_slide') return `duplicate ${where}`
  if (t.family === 'transition') return v.type === 'morph' ? `use Morph on ${where}` : `${v.type ?? 'a'} transition on ${where}`
  if (t.family === 'element' && v.ops?.length) return `${v.ops.map((o) => (o.op === 'move' ? `move ${o.to ?? ''}`.trim() : o.op === 'animate' ? `animate (${(o.effect ?? '').replace(/-/g, ' ')})` : o.op.replace(/_/g, ' '))).join(', ')} on ${where}`
  if (t.family === 'background' && v.color) return `background ${v.color} on ${where}`
  if (t.family === 'text' && v.request) return `${v.request} (${where})`
  const head = META[t.family].label.split(/ \(|, or /)[0]!
  return deckWide && /whole deck/.test(head) ? head : `${head} (${where})`
}

/** a message with this many separate changes is shown as a plan and confirmed first */
const PREVIEW_AT = 3

/**
 * A "Yes, go ahead" answers a question about the deck AS IT WAS: its tasks name slides by number ("slide 3") and by "this slide". Every question that carries such a
 * confirmation is stamped with the slide order and the slide on screen (one place, whichever capability asked). On "Yes": the slide on screen is the one the question was
 * about, and when slides were added, moved or deleted since, nothing is done and the person is asked to ask again (the numbers may point at other slides now).
 * Changes to what is ON the slides do not matter here: each task checks the slides it changes when it runs. A confirmation without a stamp (an older page) runs as before.
 */
export async function runAssistant(rawInput: AssistantInput, deps: AssistantDeps): Promise<AssistantOutcome> {
  // typos, stray characters and split words in the assistant's own vocabulary are repaired ONCE here, so the rules, the planner and the writers all read the same clean words (message/clean.ts)
  let input: AssistantInput = { ...rawInput, instruction: repairMessage(rawInput.instruction) }
  const at = input.confirm?.kind === 'proceed' ? input.confirm.at : undefined
  if (at) {
    const now = input.doc.slides.map((s) => s.id)
    if (now.length !== at.slides.length || now.some((id, i) => id !== at.slides[i])) {
      const t = 'Slides were added, moved or deleted since I asked, so I did not go ahead: the slide numbers in that plan may point at other slides now. Ask again and I will plan it on the deck as it is now.'
      return done(input, buildState(input.doc, { activeSlideId: input.activeSlideId, recent: input.recent, selection: input.selection }), [], emptySlideOps(), [], [t], { refused: [t], already: [] }, 0, [], 0)
    }
    if (at.current && now.includes(at.current)) input = { ...input, activeSlideId: at.current }
  }
  const out = await checked(input, deps)
  if (out.kind !== 'ask') return out
  const stamp = { slides: input.doc.slides.map((s) => s.id), ...(input.activeSlideId ? { current: input.activeSlideId } : {}) }
  return { ...out, question: { ...out.question, options: out.question.options.map((o) => (o.confirm?.kind === 'proceed' && !o.confirm.at ? { ...o, confirm: { ...o.confirm, at: stamp } } : o)) } }
}

/**
 * THE CHECK STEP (check.ts; owner 2026-12-25): the answer is planned and written as always; then, before it is delivered, code describes what it will really change and the cheapest
 * model holds that against the message. A clear mismatch is planned ONCE more, every model step of it told what the check found (the reading of the message is kept, not asked again;
 * the second plan may not cost more than the first was allowed). The second answer is delivered when its check finds nothing. When it still misses parts, the better answer is
 * delivered with those parts named as not done; when it still does something other than asked, nothing is changed and the person is told why. An answer that changes nothing keeps its own
 * honest words (its reasons are clearer than any said again). A confirmed plan is not checked (the
 * person said yes to exactly that), and a check that fails or is slow changes nothing.
 */
async function checked(input: AssistantInput, deps: AssistantDeps): Promise<AssistantOutcome> {
  if (!deps.verify || input.confirm) return runTurn(input, deps)
  let reading: Reading | null | undefined, authorized = 0
  const first = await runTurn(input, { ...deps, ...(deps.read ? { read: async (p: { system: string; prompt: string }) => { reading = null; const r = await deps.read!(p); reading = r; return r } } : {}), ...(deps.authorize ? { authorize: async (u: number) => { await deps.authorize!(u); authorized = Math.max(authorized, u) } } : {}) })
  if (first.kind !== 'done' || !worthChecking(first)) return first
  const verify = async (out: Extract<AssistantOutcome, { kind: 'done' }>) => { try { const v = await deps.verify!(checkPrompt(input, describePlan(input.doc, out))); return v ? (v.verdict === 'mismatch' ? v.problems : []) : null } catch { return null } }
  deps.progress?.('Checking the result against your message')
  const found = await verify(first)
  if (!found?.length) return found ? { ...first, checked: { first: [], result: 'first' } } : first
  deps.progress?.('Planning again: the first plan did not match your message')
  const told = problemLines(found)
  const plan = (p: { system: string; prompt: string }) => ({ ...p, prompt: `${p.prompt}\n\n<first plan check>\nA check held your first answer to this message against the message and found:\n${told}\nPlan this message again so these are right. Everything else stays as the message asks.\n</first plan check>` })
  const draft = (p: { system: string; prompt: string }) => ({ ...p, prompt: `${p.prompt}\n\n<first draft check>\nA first draft of this answer had these problems:\n${told}\nWrite it so they do not happen again.\n</first draft check>` })
  const again = await runTurn(input, {
    ...deps,
    // (the message was already read: the same reading, not asked or remembered twice)
    read: reading ? async () => reading! : undefined, onRead: undefined,
    understand: (p, o) => deps.understand(plan(p), o),
    ...(deps.understandOps ? { understandOps: (p: { system: string; prompt: string }) => deps.understandOps!(plan(p)) } : {}),
    write: (p, schema, route, card) => deps.write(draft(p), schema, route, card),
    // the second plan is paid by what the first one reserved: never more
    authorize: async (u) => { if (u > Math.max(authorized, 1)) throw new Error('the second plan needs more than the first reserved') },
  }).catch(() => null)
  if (again?.kind === 'ask') return again
  const second = again?.kind === 'done' && worthChecking(again) ? await verify(again) : null
  // the second answer matches, or its check failed or was slow (then it is delivered as it is, like any answer whose check failed)
  if (again?.kind === 'done' && !second?.length) return { ...again, checked: { first: found, second, result: 'second' } }
  const still = second ?? found
  // (an answer that changes nothing and only says why keeps its own honest words: a second "not done" or "nothing was changed because…" would only say it again, less clearly.
  //  An answer that says a part is ALREADY so, and the check finds it is not, is never delivered: that claim would be false)
  const base0 = second && again?.kind === 'done' ? again : first
  const plan0 = describePlan(input.doc, base0)
  if (!plan0.some((l) => !/^(SAID AS NOT DONE|ALSO SAID|LEFT FOR|FAILED,)/.test(l))) return { ...base0, checked: { first: found, second, result: base0 === first ? 'first' : 'second' } }
  if (!plan0.some((l) => !/^(SAID AS|ALSO SAID|LEFT FOR|FAILED,)/.test(l))) {
    const t = still.map((p) => notDoneNote(p, input.instruction))
    const state = buildState(input.doc, { activeSlideId: input.activeSlideId, recent: input.recent, selection: input.selection })
    const none = done(input, state, [], emptySlideOps(), [], t, { refused: t, already: [] }, 0, [], 0)
    return none.kind === 'done' ? { ...none, checked: { first: found, second, result: 'nothing' } } : none
  }
  // only parts left out: the better answer (the second when it was checked) with each missing part said as not done
  if (still.every((p) => p.kind === 'missing')) {
    const said = still.map((p) => notDoneNote(p, input.instruction))
    return { ...base0, notes: [...said, ...base0.notes], refused: [...said, ...base0.refused], checked: { first: found, second, result: 'partly' } }
  }
  const t = nothingDoneNote(still.filter((p) => p.kind !== 'missing'), input.instruction)
  const state = buildState(input.doc, { activeSlideId: input.activeSlideId, recent: input.recent, selection: input.selection })
  const none = done(input, state, [], emptySlideOps(), [], [t], { refused: [t], already: [] }, 0, [], 0)
  return none.kind === 'done' ? { ...none, checked: { first: found, second, result: 'nothing' } } : none
}

async function runTurn(input: AssistantInput, deps: AssistantDeps): Promise<AssistantOutcome> {
  const state = buildState(input.doc, { activeSlideId: input.activeSlideId, onlySlideId: input.onlySlideId, recent: input.recent, hasSources: input.hasSources, sourceBrief: input.sourceBrief, selection: input.selection })
  // a plan the person confirmed: the model is not asked anything. The same capability applies it after checking it against the deck as it is now (and `confirm` only ever comes from the request)
  const capCtx: CapCtx = { features: input.ent.features as CapCtx['features'], flags: input.flags ?? {}, isOwner: input.isOwner ?? true, hasSources: state.hasSources, planName: input.planName, slide: state.focus.current ? { n: state.slides.find((r) => r.id === state.focus.current)!.n, layout: state.slides.find((r) => r.id === state.focus.current)!.layout, fromFile: state.slides.find((r) => r.id === state.focus.current)!.fromFile, locked: state.slides.find((r) => r.id === state.focus.current)!.locked } : null }
  // "do the rest" (proceed): the person confirmed exactly the tasks they were asked about; they are checked again as new tasks, the model is not asked, and the blocked parts are skipped with their reasons
  const proceed = input.confirm?.kind === 'proceed'
  // the words checks hold a task against ("the name must be your own words", colour words): on a confirm that is what they said BEFORE "yes", in this conversation
  const said = proceed ? personsWords(input) : input.instruction
  let intent: Intent
  let reading: Reading | null = null
  if (input.confirm) {
    const parsed = intentSchema.safeParse({ kind: 'edit', clarity: 'act', tasks: input.confirm.kind === 'proceed' ? input.confirm.tasks : [confirmedTask(input.confirm, state)] })
    // a confirmation that does not hold up any more (an edited or tampered payload) changes nothing and is said plainly, never an error
    if (!parsed.success) { const t = 'That confirmation does not match what I can do any more, so nothing was changed. Please ask again.'; return done(input, state, [], emptySlideOps(), [], [t], { refused: [t], already: [] }, 0, [], 0) }
    intent = parsed.data
  } else {
    deps.progress?.('Reading your request')
    reading = await readFirst(deps, state, input)
    intent = await deps.understand(understandPrompt(state, input.instruction, input.conversation ?? [], { reading, attached: input.attached, memory: input.memory, designEarlier: !!input.designPictures?.length }), { parts: reading?.parts.length ?? 0 })
  }
  // "I can't do that yet" must never be a mistake: when the model said ANY part cannot be done (alone, or beside tasks it will do), it gets one second look at the list of what can
  // really be done for this person now (made by code from the registry). A mixed answer is replaced only when the second look keeps every task and refuses fewer parts.
  // (a part refused by its id on the list of what is not done is a deliberate answer, not a mistake: only the model's own free-worded refusals get the second look;
  //  owner QA 2026-12-13, BR21: the second look turned "a white version of our logo" into re-applying the brand's logo, said as "Done")
  if (!input.confirm && intent.kind === 'edit' && !appRequest(input.instruction) && intent.unsupported.some((u) => !UNSUPPORTED_IDS.includes(u as (typeof UNSUPPORTED_IDS)[number]))) {
    const first = understandPrompt(state, input.instruction, input.conversation ?? [], { reading, attached: input.attached, memory: input.memory, designEarlier: !!input.designPictures?.length })
    const can = capabilityViews(capCtx).filter((v) => v.availability.available).map((v) => `- ${v.label}`).join('\n')
    const again = await optional(deps.understand({ ...first, prompt: `${first.prompt}\n\n<second look>\nYou said these parts cannot be done: ${JSON.stringify(intent.unsupported)}.\nCheck each against this list of what CAN be done for this person right now. If one fits EXACTLY, answer with that task. Keep a part as unsupported only if nothing in the list does it, and then as ONE of these ids when it is that: ${unsupportedLabels('deck')}.\n${can}\n</second look>` }))
    // (a refusal now named by its id has a plain answer and a way forward: better than the model's own words for it)
    const named = (x: Intent) => x.kind === 'edit' && x.unsupported.length > 0 && x.tasks.length >= intent.tasks.length && x.unsupported.every((u) => UNSUPPORTED_IDS.includes(u as (typeof UNSUPPORTED_IDS)[number]))
    const better = (x: Intent | null | undefined): x is Intent => !!x && (named(x) || (intent.tasks.length === 0 ? x.kind !== 'edit' || x.tasks.length > 0 : x.kind === 'edit' && x.tasks.length >= intent.tasks.length && x.unsupported.length < intent.unsupported.length))
    if (better(again)) intent = again
    // a refusal that stands with NO task at all is looked at once more (suite 168 E30, 2026-12-22: "add a table with Region, Q1 and Q2" was refused one run in six): the model's answer varies, a refusal must not
    else if (intent.tasks.length === 0) {
      const third = await optional(deps.understand({ ...first, prompt: `${first.prompt}\n\n<second look>\nYou said ${JSON.stringify(intent.unsupported)} cannot be done, and a first check found nothing. Read the message again, word by word: is it a request for one of the things below, with the details it gives (a table with its rows, a slide, a chart, a colour)? If yes, answer with that task. Only if truly nothing below does it, keep it as unsupported.\n${can}\n</second look>` }))
      if (better(third)) intent = third
    }
  }
  // EVERY PART: a long message was read into its separate requests (reading.parts); the understanding must give each one a task, or say it cannot be done. Short of that,
  // ONE re-ask lists the parts; what is still not covered is named in the answer as not done (never dropped without a word).
  let missedParts: string[] = [], shortBy = 0
  if (!input.confirm && reading && reading.parts.length >= 2 && intent.kind === 'edit' && intent.clarity === 'act') {
    const covers = (x: Intent) => x.tasks.length + x.unsupported.length
    if (covers(intent) < reading.parts.length) {
      const base = understandPrompt(state, input.instruction, input.conversation ?? [], { reading, attached: input.attached, memory: input.memory, designEarlier: !!input.designPictures?.length })
      const list = reading.parts.map((p, i) => `${i + 1}. ${p}`).join('\n')
      const again = await optional(deps.understand({ ...base, prompt: `${base.prompt}\n\n<every part>\nThe message has ${reading.parts.length} separate requests:\n${list}\nYour answer covered only ${covers(intent)} of them. Answer again with one task (or one "unsupported" entry) for EVERY request, in this order, each with "phrase" = that request's words.\n</every part>` }, { parts: reading.parts.length }))
      if (again && again.kind === 'edit' && covers(again) > covers(intent)) intent = again
    }
    shortBy = Math.max(0, reading.parts.length - covers(intent))
    missedParts = uncoveredParts(reading.parts, intent)
  }
  // never "I can't do X" about a part a task of this same answer does (owner QA 2026-12-13: "apply my brand theme" refused beside the brand task that applied it)
  if (!input.confirm && intent.kind === 'edit' && intent.unsupported.length && intent.tasks.length) intent = { ...intent, unsupported: intent.unsupported.filter((u) => !doneByATask(u, intent) && !takenBack(u, input.instruction)) }


  // A big message is done STEP BY STEP: the first few tasks now, the rest named (in the person's own words) and offered as the next step. Nothing is dropped silently, and nothing is charged for what is not done.
  const later: string[] = input.confirm?.kind === 'proceed' ? [...(input.confirm.later ?? [])] : [] // (a confirmed plan keeps what was left for the next step)
  if (intent.tasks.length > MAX_STEP) { later.push(...intent.tasks.slice(MAX_STEP).map((t) => t.phrase?.trim() || META[t.family].label)); intent = { ...intent, tasks: intent.tasks.slice(0, MAX_STEP) } }

  // STEP 2 for objects: the first step only found that the message is about objects; which objects and what to do to them is decided now, with the full operation list
  // (also after "Go ahead": a confirmed object task that carries no operation is decided now from what the person said BEFORE "yes", never run empty: W65, 2026-12-15)
  // a task about the company LOGO is answered by the logo rule BEFORE the objects step, which otherwise asks "which objects are your logo?" (BR22, 2026-12-16)
  if (!input.confirm) intent = logoBeforeObjects(intent, input.instruction)
  if (!input.confirm && intent.kind === 'edit' && latinWords(input.instruction)) intent = figuresFromTheWords(intent, input.instruction, saidContext(input))
  const needOps = (!input.confirm || proceed) && intent.kind === 'edit' && deps.understandOps ? intent.tasks.map((t, i) => ({ t, i })).filter(({ t }) => t.family === 'element' && !(t.values as { ops?: unknown[] }).ops?.length) : []
  if (needOps.length && deps.understandOps) {
    deps.progress?.('Finding the objects you mean')
    // "not that picture, the one on slide 3" moves the LAST change to another object: what to do to it is what the earlier message asked for (suite 177 F3, 2026-12-24: the
    // correction alone was read as "not black and white", and the picture on slide 3 "already is like that")
    const moved = !proceed ? movedChange(input.instruction, input.conversation ?? []) : null
    const aboutSlides = [...new Set(needOps.flatMap(({ t }) => { const at = resolveTargets(state, t.targets as Ref[], { instruction: input.instruction, defaultToCurrent: true }); return at.ok ? at.ids : [] }))]
    const opsPrompt = (extra = '') => objectsPrompt(state, `${proceed ? said : moved ?? input.instruction}${extra}`, needOps.map(({ t, i }) => ({ index: i, targets: t.targets, ...(t.phrase?.trim() ? { about: t.phrase.trim() } : {}) })), input.conversation ?? [], reading, aboutSlides)
    const ask = async (extra?: string) => answersToTheirTasks((await deps.understandOps!(opsPrompt(extra))).tasks, needOps.map((n) => n.i), intent.tasks.length)
    let got = { tasks: await ask() }
    // a question back about WHAT to do, for a message that already says it ("Morph the picture on slide 3 to the right"), is asked of the model once more with the message in front of it (suite 170 T9, 2026-12-22: one run in three)
    if (got.tasks.some((r) => r.ask && needOps.some((n) => n.i === r.index)) && !input.selection?.elementIds?.length && instructionHasAnAction(input.instruction)) got = { tasks: await ask('\n(The message above says what to do. Choose the operations it asks for, and do not ask.)').catch(() => got.tasks) }
    const byIndex = new Map<number, typeof got.tasks>()
    for (const r of got.tasks) byIndex.set(r.index, [...(byIndex.get(r.index) ?? []), r])
    const asked = got.tasks.find((r) => r.ask && needOps.some((n) => n.i === r.index))
    if (asked?.ask) return { kind: 'ask', question: { text: asked.ask, options: [] } }
    const refused = got.tasks.filter((r) => r.unsupported && needOps.some((n) => n.i === r.index))
    // (a part whose objects answer could not be read, even after the repair: said in its own words as not done; the other parts go ahead)
    const unreadOps = got.tasks.filter((r) => r.unread && !r.unsupported && needOps.some((n) => n.i === r.index))
    intent = { ...intent, unread: [...(intent.unread ?? []), ...unreadOps.map((r) => intent.tasks[r.index]?.phrase?.trim() || r.unread!)] }
    intent = { ...intent, unsupported: [...intent.unsupported, ...refused.map((r) => (r.unsupported === 'other' ? r.said?.trim() || 'that' : r.unsupported!))], tasks: intent.tasks.flatMap((t, i): Task[] => {
      const all = byIndex.get(i), can = all?.filter((r) => !r.unsupported && !r.unread)
      if (!all || !needOps.some((n) => n.i === i)) return [t]
      return can!.map((r) => ({ ...t, values: { elements: r.elements.length ? r.elements : (t.values as { elements?: unknown[] }).elements ?? [], ops: r.ops } }) as Task)
    }) }
  }
  // what is SELECTED decides where a words change lands (see retargetToSelection): never the whole slide when one of its text boxes is selected
  if (!input.confirm) intent = retargetToSelection(oneWriter(intent), state, input.instruction)
  if (!input.confirm) intent = selectionIsThis(intent, state, input.instruction)
  // what was sent WITH this message: the tasks that use it are decided here, in code, from what the person wants each one for (assistant/attachments.ts)
  let attachRefusals: string[] = []
  if (!input.confirm) ({ intent, notes: attachRefusals } = applyAttachmentUses(intent, input.attached ?? []))
  // "make slide 4 like slide 3" where slide 3 was laid out like a picture: the same picture's design (capabilities/copy-design.ts)
  if (!input.confirm) intent = likeCopiedSlide(intent, input.doc.slides, [...(input.attached ?? []), ...(input.designPictures ?? [])].map((i) => i.id))
  if (!input.confirm) intent = foldVisualSlides(retargetVisualToSelection(intent, state, input.instruction))
  const elsewhere = requestsIn(intent, input.instruction).length > 0
  if (!input.confirm) intent = wordsDecide(intent, input)
  // (asked as a question, "can you put a password on it?", it gets the same plain answer and button, never one the model makes up)
  if (!input.confirm && elsewhere && ['edit', 'question', 'chat', 'off_topic'].includes(intent.kind)) intent = { ...intent, kind: 'edit', clarity: 'act' }
  // (a part the plan does is never also said as "can't do": HN41, 2026-12-16, "I can't do that yet: duplicate this slide" beside the duplicate)
  if (!input.confirm && intent.unsupported.length) intent = { ...intent, unsupported: intent.unsupported.filter((u) => !doneByATask(u, intent)) }
  // QA trace (never on in production): the plan as the word rules leave it, to explain a wrong answer (ASSIST_TRACE=1 on the local QA server)
  if (process.env['ASSIST_TRACE'] === '1') console.error('[assist-trace] plan', JSON.stringify({ instruction: input.instruction, reading: reading?.request ?? null, attachments: intent.attachments ?? null, kind: intent.kind, tasks: intent.tasks, unsupported: intent.unsupported, unread: intent.unread }))
  else if (proceed && needOps.length) intent = objectWords(namedObject(intent, said, input.selection?.elementIds?.length ?? 0), said)
  // "remember that our company is called Zentora": nothing on the slides changes; the route keeps the note and acknowledges it (memory/, docs/ASSISTANT_MEMORY.md)
  if (!input.confirm && intent.kind === 'edit' && onlyToRemember(input.instruction)) intent = { ...intent, kind: 'chat', tasks: [] }
  if (intent.kind === 'help') return { kind: 'answer', text: describeCapabilities(capCtx, intent.help ?? 'all') } // generated from the registry, the plan and the flags: never the model's words
  if (intent.kind === 'edit' && intent.review && intent.tasks.length === 0) intent = { ...intent, kind: 'review' } // a review focus and nothing to change IS a review, whatever kind the model wrote
  const spelled = !input.confirm && intent.kind !== 'edit' ? wordSpelling(input.instruction, input.doc) : null
  if (spelled) return { kind: 'answer', text: spelled }
  if (intent.kind === 'review' && intent.review === 'story') {
    // advice: an opinion from the outline, labelled as one; the deck is not touched
    const outline = storyOutline(input.doc)
    if (outline.length < 3) return { kind: 'answer', text: 'The deck is too short to say much about its story yet. Add a few more slides and ask again.' }
    const advice = await deps.write(writePrompt({ card: 'story_advice', rules: STORY_RULES, input: { outline }, schema: storyAdviceSchema, route: 'fast' } as never, state.look, input.doc.language, input.memory), storyAdviceSchema, 'fast', 'story_advice')
    return { kind: 'answer', text: composeStory(advice, outline.length) }
  }
  if (intent.kind === 'review' && intent.review === 'brand') return { kind: 'answer', text: brandReview(input.doc, input.brand ?? null, !!(input.ent.features as { brandKit?: boolean }).brandKit) } // (against the saved kit, computed by code: nothing changed)
  if (intent.kind === 'review') return { kind: 'answer', text: reviewDeck(input.doc, intent.review === 'story' || intent.review === 'brand' ? 'all' : intent.review ?? 'all') } // a report of facts computed from the deck by code: never the model's words, nothing changed
  // a QUESTION whose plan carries a task that ANSWERS it ("what changed since the last version?" = history; "which comments are still open?" = comments) runs that task, never a
  // chat reply that ignores it (W76, 2026-12-16: "Hi! Tell me what you would like to change")
  const answersIt = (x: Task) => x.family === 'history' || (x.family === 'comment' && ['summarise', 'unresolved', 'draft_replies'].includes(String((x.values as { action?: string }).action)))
  if ((intent.kind === 'question' || intent.kind === 'chat') && intent.tasks.length && intent.tasks.every(answersIt)) intent = { ...intent, kind: 'edit' }
  if (intent.kind === 'chat') return { kind: 'chat' }
  if (intent.kind === 'off_topic') return { kind: 'off_topic' }
  if (intent.kind === 'question') {
    const deck = deckForQuestions(input.doc), mine = aboutMyChanges(input.instruction, state.recent.length)
    if (mine) return { kind: 'answer', text: mine }
    const got = await optional(deps.write(writePrompt({ card: 'deck_question', rules: QUESTION_RULES, input: { question: input.instruction, ...(reading?.request ? { meant: reading.request } : {}), deck, ...(ABOUT_YOU.test(input.instruction) ? { yourChanges: state.recent.slice(0, 5).map((r) => r.summary.slice(0, 6)) } : {}) }, schema: deckAnswerSchema, route: 'fast' } as never, state.look, "the language of input.question", input.memory), deckAnswerSchema, 'fast', 'deck_question'))
    const answer = (got && checkedAnswer(got.answer, deck, input.instruction, input.doc.slides.length)) || intent.answer
    return answer ? { kind: 'answer', text: answer } : { kind: 'chat' }
  }
  if (intent.clarity === 'ask' && intent.question) return { kind: 'ask', question: { text: intent.question, options: [] } }
  const vague = vagueTarget(input, intent.tasks) ?? colourNotSaid(input, intent.tasks) ?? shapeNotSaid(input, intent.tasks) ?? unaskedDelete(input, intent.tasks) ?? deleteNotEverything(input, intent.tasks)
  if (vague) return { kind: 'ask', question: { text: vague, options: [] } }
  // "the pricing slide" in a deck that has no slide about pricing: the slide the plan picked is asked about, never changed on a guess (resolve.ts topicNotInDeck)
  if (!input.confirm && latinWords(input.instruction)) {
    const named = intent.tasks.flatMap((t) => t.targets.filter((r) => r.by === 'number' || r.by === 'title' || r.by === 'range'))
    const picked = named.length ? resolveTargets(state, named, { instruction: input.instruction, defaultToCurrent: false }) : null
    const topic = picked?.ok ? topicNotInDeck(state, input.instruction, picked.ids) : null
    if (topic) return { kind: 'ask', question: topic }
  }

  // PLAN: every task's values checked and its slides resolved before anything runs or is charged; a question stops here for free
  // what no capability does is said by code, in one fixed shape, never worded by the model and never replaced by a nearby action
  const notes: string[] = []
  // every note has a KIND, decided where it is written: a part not done (refused), a part already so (already), or something to know (info)
  const kinds: Kinds = { refused: [], already: [] }
  const refuse = (t: string) => { notes.push(t); kinds.refused.push(t) }
  intent.unsupported.map(refusalNote).forEach(refuse)
  notes.push(...intent.say)
  for (const u of intent.unread ?? []) refuse(`I couldn't work out how to do "${u}", so nothing was changed for it and it was not charged. Please say it another way, or try again.`)
  attachRefusals.forEach(refuse)
  if (missedParts.length) refuse(`I didn't do this part of your message: ${missedParts.join('; ')}. Ask for it on its own and I will.`)
  else if (shortBy > 0) refuse(`Your message had ${reading!.parts.length} parts and I could act on ${reading!.parts.length - shortBy}; tell me the part I missed on its own.`)
  if (later.length) notes.push(`That is a lot for one message, so I am doing it step by step: the first ${MAX_STEP} parts are done here. Still to do: ${later.join('; ')}.`)
  const planned: Planned[] = []
  let upgrade: string | undefined // set when a plan limit (not a switch or a rule) is the reason something was refused: the panel then offers the upgrade
  // a message that asks for MORPH is all or nothing without the Morph plan: never a duplicated, rearranged slide without the Morph that was the point of it
  const wantsMorph = intent.tasks.some((t) => t.family === 'transition' && (t.values as { type?: string }).type === 'morph')
  if (wantsMorph && !(input.ent.features as { morph?: boolean }).morph && intent.tasks.length > 1) {
    const t = 'Morph is on the Gold and Premium plans, so I changed nothing (a Morph sequence without Morph would only leave a copied slide). Fade, slide, zoom, push and wipe are on every plan.'
    const out = done(input, state, [], emptySlideOps(), [], [t], { refused: [t], already: [] }, 0, [], 0)
    return out.kind === 'done' ? { ...out, upgrade: t } : out
  }
  // the tasks in the order they will RUN (PHASE), each keeping its place in the message (`index`: what "added_by_task" references point at)
  const ordered = intent.tasks.map((task, index) => ({ task, index })).sort((a, b) => phaseOf(a.task.family) - phaseOf(b.task.family) || a.index - b.index)
  for (const { index, task } of ordered) {
    const cap = CAPABILITIES[task.family]
    const gate = admit(task, capCtx)
    if (gate) { refuse(gate.text); if (gate.upgrade && !upgrade) upgrade = gate.text; continue }
    const parsed = cap.values.safeParse(task.values)
    if (!parsed.success) { refuse(`I didn't understand the details of the ${task.family.replace(/_/g, ' ')} change; tell me a bit more.`); continue }
    if (cap.deckWide && state.onlySlideId) { refuse('Only the selected slide can be changed here — switch to "Whole deck" for theme, colour and animation changes.'); continue }
    const estimate = estimateSlides(state, task, cap, parsed.data, input.instruction, planned)
    if (typeof estimate !== 'number') { if ('ask' in estimate) return { kind: 'ask', question: estimate.ask }; refuse(estimate.refuse); continue }
    planned.push({ index, task, cap, values: parsed.data, estimate })
  }
  if (planned.length === 0) return { ...done(input, state, [], emptySlideOps(), [], notes, kinds, 0, [], 0), ...(upgrade ? { upgrade } : {}), ...(later.length ? { later } : {}) }

  if (input.materialLater) {
    const late = input.materialLater()
    // said only when the page is really what it waits for
    if (!(await Promise.race([late.then(() => true), new Promise<false>((r) => setTimeout(() => r(false), 50).unref?.())]))) deps.progress?.('Reading the page you linked')
    input = { ...input, material: [...(await late), ...(input.material ?? [])], materialLater: undefined }
  }
  const newId = deps.newId ?? (() => randomUUID().replace(/-/g, '').slice(0, 12))
  const virtual: Presentation = structuredClone(input.doc)
  const addedByTask = new Map<number, string[]>()
  // SOURCES THAT DISAGREE (conflicts.ts): a prose writer given two or more sources also reports the facts they give different values for; code checks each report
  // (written in the source it names, really different, from two sources, not already settled by the person's message), and a checked one becomes a question before anything is applied
  const PROSE = new Set(['text', 'element_text', 'slide_notes', 'add_slide', 'transform_text', 'transform_add'])
  const chosen = [...said.matchAll(/\(where the sources disagree on [^()]*\)/g)].map((m) => m[0].slice(1, -1)) // the person's own choice, from the question's answer (our words, not theirs)
  const writeWith = (found: Conflict[] | undefined) => async <T,>(req: WriteRequest<T>): Promise<T> => {
    const sources = new Set((req.material ?? []).map((m) => m.id))
    if (!found || !PROSE.has(req.card) || sources.size < 2) return deps.write(writePrompt(req, state.look, input.doc.language, input.memory), req.schema, req.route, req.card)
    const rules = `${req.rules}${CONFLICT_RULES}${chosen.length ? `\nThe person already chose: ${chosen.join('; ')}. Use exactly that.` : ''}`
    const out = await deps.write(writePrompt({ ...req, rules }, state.look, input.doc.language, input.memory), withConflicts(req.schema), req.route, req.card) as T & { conflicts?: Conflict[] }
    if (out.conflicts?.length) found.push(...out.conflicts)
    const { conflicts: _drop, ...rest } = out
    return rest as T
  }
  /** the words this message has already written, by slide: a later task on the same slide builds on them, never on the slide as it was (the second would undo the first) */
  const writtenNow = new Map<string, SlideContent>()
  const ctxFor = (found?: Conflict[]): RunCtx => ({
    writtenNow,
    memory: input.memory, makeQr: input.makeQr, chosen: !!input.confirm, state, virtual, ent: input.ent, price: input.price, dataTables: input.dataTables, dataTexts: input.dataTexts, earlierData: input.earlierData, figureLookup: input.figureLookup, sourcePieces: input.sourcePieces, maxSlides: input.maxSlides, instruction: said, material: input.material ?? [], newId, selection: state.selection, uploads: input.uploads ?? [], attached: input.attached ?? [], pictureColors: input.pictureColors, brand: input.brand ?? null, isOwner: input.isOwner ?? true, brandKits: input.brandKits, brandThemeList: input.brandThemeList, kits: input.kits, comments: input.comments, previousVersion: input.previousVersion, siteBrand: input.siteBrand, logoBrand: input.logoBrand, picture: input.picture, findSubject: input.findSubject, readDesign: input.readDesign, designPictures: input.designPictures, confirm: input.confirm,
    resolveAnchor: (refs) => resolveTargets(state, refs, { instruction: input.instruction, addedByTask, anchor: true }),
    write: writeWith(found),
    ...(deps.progress ? { progress: deps.progress } : {}),
  })

  if (planned.length > 1) deps.progress?.(`Planning ${planned.length} changes`)
  // PLAN PREVIEW: three or more separate changes in one message are listed first, in the person's own words, and confirmed; nothing runs or is charged before "Go ahead" (the confirm carries the very same tasks: no second reading)
  // ONE request for a range of slides ("remove the pictures on slides 3 to 8") planned as the same change per slide is not a plan to confirm (P10, 2026-12-16)
  const oneRequest = planned.length > 1 && new Set(planned.map((p) => `${p.task.family}|${JSON.stringify(p.values)}`)).size === 1 && /\bslides?\s+\d+\s*(to|-|–|through|and|,)\s*\d+/i.test(input.instruction)
  // …nor are the parts of ONE task ("change q1 to january, q2 to april and q3 to july": three texts of one slide, listed back as "rewrite text on slide 8" three times, 2026-12-24)
  const oneTask = planned.length > 1 && planned.every((p) => !!p.task.phrase && p.task.family === 'element') && new Set(planned.map((p) => `${JSON.stringify(p.task.targets)}|${p.task.phrase}`)).size === 1
  // …nor are words typed for several texts of the SAME slide: exact, free, undone in one step, and already said in full by the person (the same message, taken apart one step earlier)
  const typedWords = planned.length > 1 && planned.every((p) => p.task.family === 'element' && p.task.targets.length === 1 && ((p.values as { ops?: { op: string; text?: string }[] }).ops ?? []).every((o) => o.op === 'replace_words' || (o.op === 'rewrite_text' && !!o.text?.trim()))) && new Set(planned.map((p) => JSON.stringify(p.task.targets))).size === 1 && ['number', 'current', 'title'].includes(planned[0]!.task.targets[0]!.by)
  if (!input.confirm && planned.length >= PREVIEW_AT && !oneRequest && !oneTask && !typedWords) {
    // the person's own words when every part has its own clear phrase; otherwise each task said by code (what, where), never fragments of the sentence
    const phrases = planned.map((p) => (p.task.phrase ?? '').trim().toLowerCase())
    const ownWords = phrases.every((x, i) => x.split(/\s+/).length >= 3 && phrases.every((y, j) => i === j || (!y.includes(x) && !x.includes(y))))
    const lines = planned.map((p, i) => `${i + 1}. ${ownWords ? p.task.phrase!.trim() : describeTask(p.task)}`)
    return { kind: 'ask', question: { text: `I'll make these ${planned.length} changes:\n${lines.join('\n')}${later.length ? `\nThen, in the next step: ${later.join('; ')}.` : ''}\nNothing has changed yet.${creditsLine(priceUnits(planned), input.price)} Go ahead?`, options: [{ label: 'Yes, go ahead', reply: 'Yes, go ahead', confirm: { kind: 'proceed', tasks: planned.map((p) => ({ family: p.task.family, targets: p.task.targets, values: p.task.values, ...(p.task.phrase ? { phrase: p.task.phrase } : {}) })), ...(later.length ? { later } : {}) } }, { label: 'No, leave it', reply: 'No, leave it as it is' }] } }
  }

  // FEASIBILITY (before anything runs or is charged): when part of the request will not be done (a locked slide or object, a hand-edited or animated-template slide) and part can,
  // the person is asked first, with the reasons. "Yes" sends the very same tasks back (proceed); "No" changes nothing. Nothing doable at all: the run below says why, as before.
  {
    const looked = planned.map((p) => {
      const r = targetsOf(state, p.task, p.cap, input.instruction, addedByTask, personsWords(input))
      if (!r.ok) return { p, ok: false as const }
      const t = templateSplit(state, p.task.family, r.ids)
      const pf = p.cap.preflight?.(ctxFor(), t.ids, p.values)
      const blockedIds = new Set((pf?.blocked ?? []).map((b) => b.slideId))
      return { p, ok: true as const, t, pf, doableIds: t.ids.filter((id) => !blockedIds.has(id)) }
    })
    // a part that does not APPLY to its slides at all (soft: an imported slide has no layout to change) while another part of the same message serves those very slides
    // ("make slide 2 more professional" read as new words AND a new layout) is left out before anything runs or is charged, and said: it is not a part the person was refused
    for (const x of looked) {
      if (!x.ok || !x.pf || x.pf.doable > 0 || !x.pf.blocked.length || !x.pf.blocked.every((b) => b.soft)) continue
      const served = new Set(looked.filter((y) => y !== x && y.ok).flatMap((y) => (y.ok ? y.doableIds : [])))
      if (!x.pf.blocked.every((b) => served.has(b.slideId))) continue
      planned.splice(planned.indexOf(x.p), 1)
      const ns = [...new Set(x.pf.blocked.map((b) => numberOf(state, b.slideId)))].sort((a, b) => a - b)
      notes.push(`${ns.length === 1 ? `Slide ${ns[0]}` : `Slides ${ns.join(', ')}`} came from a file or ${ns.length === 1 ? 'was' : 'were'} built by hand, so I kept ${ns.length === 1 ? 'its' : 'their'} layout.`)
    }
  }
  if (!proceed) {
    let blocked: Preflight['blocked'] = [], doable = 0, objects = false
    for (const p of planned) {
      const r = targetsOf(state, p.task, p.cap, input.instruction, addedByTask, personsWords(input))
      if (!r.ok) continue
      const t = templateSplit(state, p.task.family, r.ids)
      blocked = [...blocked, ...t.refused.map((id) => ({ slideId: id, why: templateWhy(state, p.task.family, id) }))]
      const pf = p.cap.preflight?.(ctxFor(), t.ids, p.values)
      if (pf) { blocked = [...blocked, ...pf.blocked]; doable += pf.doable; objects ||= pf.unit === 'objects' } else doable += t.ids.length || 1
    }
    if (blocked.length && doable > 0) {
      const unit = objects ? 'object' : 'slide'
      return { kind: 'ask', question: { text: `I can do that for ${doable} ${unit}${doable === 1 ? '' : 's'}, but not on ${blockedText({ state, virtual }, blocked)}. Nothing was changed yet. Shall I do the rest?`, options: [{ label: 'Yes, do the rest', reply: 'Yes, do the rest', confirm: { kind: 'proceed', tasks: planned.map((p) => ({ family: p.task.family, targets: p.task.targets, values: p.task.values, ...(p.task.phrase ? { phrase: p.task.phrase } : {}) })) } }, { label: 'No, leave it', reply: 'No, leave it as it is' }] } }
    }
  }

  const units = priceUnits(planned)
  await deps.authorize?.(units)

  // EXECUTE, in phases (see PHASE). Inside a phase, writing tasks on DIFFERENT slides run at the same time, in waves of up to WAVE: four rewrites on four slides take about one
  // writing round, not four. A task that changes which slides exist, a deck-wide task, a task on the slides another task of the wave touches, and a task aimed at slides an earlier task
  // added all run on their own, in order. The results are merged in the running order, so the answer reads the same however the waves ran.
  const ops: AssistOperation[] = []
  const slideOps = emptySlideOps()
  const applied: string[] = []
  let written = 0
  /** what each task really wrote (its own count; its estimate when it reports none): the price is the work done, never the slides it was aimed at */
  const wrote = new Map<Planned, number>()
  let ui: UiAction | undefined
  const outside: string[] = []
  const answers: string[] = []
  const traced: string[] = []
  let continuation: Continuation | undefined
  type Prepared = { p: Planned; r: ReturnType<typeof targetsOf>; ids: string[]; tplRefused: string[] }
  const prepare = (p: Planned): Prepared => {
    const r = targetsOf(state, p.task, p.cap, input.instruction, addedByTask, personsWords(input))
    if (!r.ok) return { p, r, ids: [], tplRefused: [] }
    const t = templateSplit(state, p.task.family, r.ids) // animated-template slides a family may not touch: refused by rule, per slide, with the reason (never worked around)
    return { p, r, ids: t.ids, tplRefused: t.refused }
  }
  const waveable = (x: Prepared) => x.r.ok && x.ids.length > 0 && x.p.cap.cost === 'writing' && x.p.cap.scope !== 'deck' && !CHANGES_SLIDES.has(x.p.task.family) && !x.p.task.targets.some((t) => t.by === 'added_by_task')
  /** run one task: the capability, then its own CHECK with one targeted retry; what is still not met is withheld (never applied, never claimed) and said plainly */
  const execute = async (x: Prepared): Promise<{ step: Step; still: Unmet[] } | null> => {
    if (!x.r.ok || (x.tplRefused.length && x.ids.length === 0)) return null
    const found: Conflict[] = []
    const ctx = ctxFor(found)
    let step = await x.p.cap.run(ctx, x.ids, x.p.values)
    if (step.ask) return { step, still: [] }
    const disagree = checkedConflicts(found, ctx.material, said)
    if (disagree.length) return { step: { ops: [], ask: conflictQuestion(disagree, said) }, still: [] } // nothing applied or charged: the person picks the value first
    const problems = x.p.cap.check?.(ctx, x.ids, x.p.values, step) ?? []
    let still = problems
    if (problems.length && x.p.cap.cost === 'writing') {
      deps.progress?.('Retrying what the first try missed')
      const again = await x.p.cap.run(ctx, x.ids, x.p.values, problems.map((q) => q.why))
      const after = x.p.cap.check?.(ctx, x.ids, x.p.values, again) ?? []
      if (after.length < problems.length || (after.length === problems.length && again.ops.length >= step.ops.length)) { step = again; still = after }
    }
    const late = checkedConflicts(found, ctx.material, said) // (the retry wrote again)
    if (late.length) return { step: { ops: [], ask: conflictQuestion(late, said) }, still: [] }
    return { step: withhold(step, still), still }
  }
  /** merge one task's result into the answer, in order; returns a question when the task needs one (a plan to confirm): nothing is changed, the route gives the credits back */
  const merge = (x: Prepared, res: { step: Step; still: Unmet[] } | null): Question | null => {
    if (!x.r.ok) { refuse('refuse' in x.r ? x.r.refuse : x.r.ask.text); return null }
    notes.push(...x.r.notes)
    for (const id of x.tplRefused) refuse(`Slide ${state.slides.find((q) => q.id === id)!.n}: ${templateWhy(state, x.p.task.family, id)}.`)
    if (!res) return null
    const { step, still } = res
    if (step.ask) return step.ask
    // EVERY PART IS ACCOUNTED FOR: a part that ran and produced nothing (no change, no refusal, no "already", no note, no answer) is named as not done, never dropped in silence (W65)
    const nothingAtAll = !step.ops.length && !(step.applied ?? []).length && !(step.refused ?? []).length && !(step.already ?? []).length && !(step.notes ?? []).length && !step.answer && !step.ui && !step.outside && !step.continuation && !(step.added ?? []).length && !still.length
      && Object.values(step.slideOps ?? {}).every((v) => !(v as unknown[]).length)
    if (nothingAtAll) { refuse(`I couldn't do "${(x.p.task.phrase ?? '').trim() || describeTask(x.p.task)}": I could not work out the change to make, so nothing was changed for it. Say it again with what to change, for example "move the picture to the left".`); return null }
    still.map((q) => q.slideId ? `Slide ${state.slides.find((r) => r.id === q.slideId)?.n ?? virtual.slides.findIndex((sl) => sl.id === q.slideId) + 1}: I couldn't do that (${plainWhy(q.why)}), so I left it as it was.` : `I couldn't do that (${plainWhy(q.why)}), so nothing was changed for it.`).forEach(refuse)
    ops.push(...step.ops)
    for (const o of step.ops) if (o.op === 'edit_slide') writtenNow.set(o.slideId, o.content as SlideContent)
    for (const k of Object.keys(slideOps) as (keyof SlideOps)[]) (slideOps[k] as unknown[]).push(...((step.slideOps?.[k] as unknown[] | undefined) ?? []))
    stackTheme(virtual, step, input.ent) // the next design change builds on this one (brand, then dark mode, then fonts…), never on the deck as it was
    applied.push(...(step.applied ?? []))
    for (const t of step.refused ?? []) refuse(t)
    for (const t of step.already ?? []) { notes.push(t); kinds.already.push(t) }
    notes.push(...(step.notes ?? []))
    if (step.ui) ui = step.ui
    if (step.outside) outside.push(step.outside)
    if (step.answer) answers.push(step.answer)
    written += step.written ?? 0
    wrote.set(x.p, step.written ?? x.p.estimate)
    traced.push(...(step.traced ?? []))
    if (step.continuation) continuation = step.continuation
    for (const t of step.next ?? []) if (!later.includes(t)) later.push(t)
    // the next part of the answer works on the order these moves leave ("7 to the end", then "8 to the end")
    if (step.slideOps?.moves?.length) { const order = orderAfter(virtual.slides.map((s) => s.id), step.slideOps.moves); virtual.slides.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)) }
    if (step.added?.length) { addedByTask.set(x.p.index, step.added); addToVirtual(virtual, step.ops, slideOps.duplicates, slideOps.blanks) }
    else if (referenced.has(x.p.index)) addedByTask.set(x.p.index, []) // it ran and added no slide: a later task meant for "the new slide" is refused (resolveTargets), never moved to the slide on screen
    return null
  }
  // the tasks a later task points at with "added_by_task" ("add a slide … and put a chart on it")
  const referenced = new Set(planned.flatMap((p) => (p.task.targets as Ref[]).flatMap((t) => (t.by === 'added_by_task' ? [t.task] : []))))
  // ONE TASK FAILING NEVER LOSES THE OTHERS: a task whose model calls all failed (the AI service down, or no answer that fits the rules) is named in the answer, not charged, and
  // the rest of the message is kept. Only when nothing at all was done does the failure stand for the whole message (the route says so and charges nothing, as before).
  // Anything else (a plan limit, credits, a bug) still stops the message as before.
  const failed: Planned[] = []
  const retry: RetryPart[] = []
  let firstFailure: AIUnavailableError | undefined
  const failedTask = (x: Prepared, e: AIUnavailableError) => {
    failed.push(x.p)
    firstFailure ??= e
    if (referenced.has(x.p.index)) addedByTask.set(x.p.index, [])
    const what = (x.p.task.phrase ?? '').trim() || describeTask(x.p.task)
    refuse(`I couldn't do "${what}": ${e.answersRejected ? "the AI's answer didn't fit, so I left it" : 'the AI service did not answer in time'}. Nothing was changed for it and it was not charged; press Try again to run just that part.`)
    // the part's own words, and the one slide it was for (by id: its number may move when another part adds a slide)
    retry.push({ text: clipWords(what, 300), ...(x.ids.length === 1 && x.p.cap.scope !== 'deck' && !CHANGES_SLIDES.has(x.p.task.family) ? { slideId: x.ids[0]! } : {}) })
  }
  for (let i = 0; i < planned.length;) {
    const first = prepare(planned[i]!)
    const wave = [first]
    if (waveable(first)) {
      const used = new Set(first.ids)
      for (let j = i + 1; j < planned.length && wave.length < WAVE; j++) {
        const x = prepare(planned[j]!)
        if (!waveable(x) || x.ids.some((id) => used.has(id))) break
        wave.push(x); x.ids.forEach((id) => used.add(id))
      }
    }
    // said while it runs and kept on the answer ("Worked on …"): the task in a few words, never the capability's long catalogue label
    const what = (t: Task) => clipWords(describeTask(t), 80)
    deps.progress?.(planned.length === 1 ? `Working on: ${what(first.p.task)}` : wave.length === 1 ? `Working on change ${i + 1} of ${planned.length}: ${what(first.p.task)}` : `Working on ${wave.length} changes at once (${i + 1}–${i + wave.length} of ${planned.length})`)
    const results = await Promise.allSettled(wave.map(execute))
    for (const [k, x] of wave.entries()) {
      const r = results[k]!
      if (r.status === 'rejected') { if (!(r.reason instanceof AIUnavailableError)) throw r.reason; failedTask(x, r.reason); continue }
      const ask = merge(x, r.value)
      if (ask) {
        // the question is about ONE part; the parts after it are not asked, so they are named (never dropped in silence): the person asks for them once this one is settled
        const rest = [...wave.slice(k + 1).map((w) => w.p), ...planned.slice(i + wave.length)].map((q) => `"${clipWords((q.task.phrase ?? '').trim() || describeTask(q.task), 80)}"`)
        return { kind: 'ask', question: rest.length ? { ...ask, text: `${ask.text}\nYour message also said ${rest.join('; ')}. I am not doing ${rest.length === 1 ? 'that part' : 'those parts'} in this step: if this does not already cover ${rest.length === 1 ? 'it' : 'them'}, ask for ${rest.length === 1 ? 'it' : 'them'} after this one.` } : ask }
      }
    }
    i += wave.length
  }
  if (firstFailure) {
    const nothingDone = !ops.length && !applied.length && !answers.length && !outside.length && !ui && !continuation && Object.values(slideOps).every((a) => !(a as unknown[]).length)
    if (nothingDone) throw firstFailure
  }
  // PAY FOR THE WORK DONE (docs/MARGIN_POLICY.md): the price of what ran, each writing task at the slides it really wrote. Reserved up front by the estimate (its targets),
  // it never goes above that, and the route gives the rest back: "lay out all my slides like this" with 3 of 10 laid out (the rest refused or skipped, said) is 3 slides
  // of work, not 10 (full QA 2026-12-18: 31 credits were taken for 3 slides). A failed task is not charged.
  const ran = planned.filter((p) => !failed.includes(p)).map((p) => ({ cap: p.cap, estimate: Math.min(p.estimate, wrote.get(p) ?? p.estimate) }))
  const charged = Math.min(units, Math.max(units > 0 ? 1 : 0, priceUnits(ran)))
  return { ...done(input, state, ops, slideOps, applied, notes, kinds, charged, planned.map((p) => p.task.family), written, virtual, traced), ...(upgrade ? { upgrade } : {}), ...(later.length ? { later } : {}), ...(retry.length ? { retry } : {}), ...(continuation ? { continuation } : {}), ...(ui ? { ui } : {}), ...(outside.length ? { outside } : {}), ...(answers.length ? { answers } : {}) }
}

/**
 * THE SELECTION DECIDES, in code, not in the prompt: when the person has TEXT selected and asks for a change to WORDS that the understanding step aimed at the slide
 * they are on, the change belongs to the selected box, not to the whole slide. The model still says WHAT the change is (its `request`); code only moves it to the
 * right target. It is left alone when the message names a slide, the deck or every slide (an explicit scope always wins), when the selection is not all text,
 * when the task is about speaker notes (a slide's, not a box's), or when it aims anywhere but the slide on screen.
 */
/**
 * A CHART IS SELECTED and the message only changes its type ("make it a line chart instead"): that is a change to the selected chart (element chart_type), not a new chart made from
 * data. Decided by code from what is selected and what the task asks (only a chart, only a type, no other data named), never from the words.
 */
export function retargetVisualToSelection(intent: Intent, state: DeckState, instruction: string): Intent {
  if (intent.kind !== 'edit' || SAYS_SCOPE.test(instruction)) return intent
  const here = state.doc.slides.find((s) => s.id === state.focus.current)
  const chart = here?.elements.find((e) => e.type === 'chart' && state.selection.elementIds.includes(e.id))
  if (!chart) return intent
  return { ...intent, tasks: intent.tasks.map((t) => {
    const v = t.values as { make?: string[]; chartType?: string; from?: string }
    if (t.family !== 'visual' || (v.make ?? ['chart']).some((m) => m !== 'chart') || (v.from && !['any', 'slides', 'sources'].includes(v.from))) return t
    // only a type asked ("make it a line chart"): a change of THAT chart's type, its own figures
    if (v.chartType && (!v.from || ['any', 'slides'].includes(v.from)) && !(t.values as { about?: string }).about?.trim()) return { ...t, family: 'element', targets: [], values: { elements: [{ by: 'selected' }], ops: [{ op: 'chart_type', to: v.chartType }] } } as typeof t
    // a chart MADE FROM DATA is selected and a chart is asked for ("add the expenses too"): that chart changes, from its data (capabilities/visual.ts updateFromData)
    if ((chart as { datasetId?: string }).datasetId && (t.values as { where?: string }).where !== 'update') return { ...t, values: { ...(t.values as object), where: 'update' } } as typeof t
    return t
  }) }
}

/**
 * A chart, table or figure cards made from data bring THEIR OWN slide (capabilities/visual.ts). When the understanding also adds a plain slide for them to go on ("add a new slide with a
 * table and a chart": add_slide + visual aimed at the slide it adds), that slide task is folded into the data task: the data slide goes where that slide would have gone. Data tasks aimed
 * at the same place become ONE (a chart and a table from one dataset, never two copies of the figures). Decided by code from how the tasks are linked, never from the words.
 */
export function foldVisualSlides(intent: Intent): Intent {
  if (intent.kind !== 'edit' || !intent.tasks.some((t) => t.family === 'visual')) return intent
  const tasks = intent.tasks.map((t) => ({ ...t, targets: [...t.targets], values: { ...(t.values as Record<string, unknown>) } }))
  const drop = new Set<number>()
  const sameAs = new Map<number, number>() // a merged data task → the one that carries it
  tasks.forEach((t, i) => {
    if (t.family !== 'visual') return
    const adders = t.targets.flatMap((r) => (r.by === 'added_by_task' && tasks[r.task]?.family === 'add_slide' ? [r.task] : []))
    if (!adders.length) return
    const add = tasks[adders[0]!]!.values as { where?: string; after?: unknown }
    t.values['where'] = 'new_slide'
    if (!t.values['after']) { if (add.where === 'after' && add.after) t.values['after'] = add.after; else if (add.where === 'end') t.values['after'] = { by: 'last', count: 1 } }
    t.targets = t.targets.filter((r) => r.by !== 'added_by_task')
    // the plain slide is not needed any more, unless another (non-data) task of the message is aimed at it
    for (const k of adders) if (!tasks.some((o, j) => j !== i && o.family !== 'visual' && o.targets.some((r) => r.by === 'added_by_task' && r.task === k))) drop.add(k)
  })
  const place = (t: (typeof tasks)[number]) => JSON.stringify([t.values['where'] ?? 'new_slide', t.values['after'] ?? null])
  tasks.forEach((t, i) => {
    if (t.family !== 'visual' || drop.has(i)) return
    const first = tasks.findIndex((o, j) => j < i && o.family === 'visual' && !drop.has(j) && place(o) === place(t))
    if (first < 0) return
    const into = tasks[first]!.values as { make?: string[]; about?: string }
    into.make = [...new Set([...(into.make ?? ['chart']), ...((t.values['make'] as string[] | undefined) ?? ['chart'])])]
    if (!into.about && t.values['about']) into.about = t.values['about'] as string
    drop.add(i); sameAs.set(i, first)
  })
  return withoutTasks({ ...intent, tasks: tasks as Intent['tasks'] }, drop, sameAs)
}
/** the plan without some of its tasks; the others keep pointing at the right ones: "added_by_task" numbers follow the tasks that remain (or the one a dropped task went into) */
function withoutTasks<I extends { tasks: Task[] }>(intent: I, drop: Set<number>, sameAs: Map<number, number> = new Map()): I {
  if (!drop.size) return intent
  const tasks = intent.tasks
  const kept = tasks.map((_, i) => i).filter((i) => !drop.has(i))
  const newIndex = new Map(kept.map((old, k) => [old, k]))
  const remap = (r: Ref): Ref[] => { if (r.by !== 'added_by_task') return [r]; const to = newIndex.get(sameAs.get(r.task) ?? r.task); return to === undefined ? [] : [{ ...r, task: to }] }
  return { ...intent, tasks: kept.map((i) => ({ ...tasks[i]!, targets: (tasks[i]!.targets as Ref[]).flatMap(remap) })) as Task[] }
}
/**
 * A NEW SLIDE IS WRITTEN ONCE. "Add a slide with three risks: slow hiring, low retention, new rivals" came as a slide AND a rewrite of that slide's words: the rewrite wrote claims over the blanks the
 * fact check had just left, and the answer still spoke of blanks (2026-12-24). What the second task says about the words belongs to what the slide is about. Its notes, colours and objects stay tasks.
 */
export function newSlideWrittenOnce<I extends { tasks: Task[] }>(intent: I): I {
  const drop = new Set<number>(), about = new Map<number, string>()
  intent.tasks.forEach((x, i) => {
    const to = (x.targets as Ref[])[0]
    if (x.family !== 'text' || x.targets.length !== 1 || to?.by !== 'added_by_task' || !Object.keys(x.values).every((k) => ['request', 'totalPoints', 'addPoints', 'length', 'useSources'].includes(k))) return
    const add = intent.tasks[to.task], v = add?.values as { count?: number; blank?: boolean; about?: string } | undefined
    if (add?.family !== 'add_slide' || (v!.count ?? 1) !== 1 || v!.blank) return
    const now = about.get(to.task) ?? v!.about ?? '', more = (x.values as { request: string }).request
    about.set(to.task, (now && !now.includes(more) ? `${now}. ${more}` : now || more).slice(0, 300)); drop.add(i)
  })
  return withoutTasks({ ...intent, tasks: intent.tasks.map((x, i) => (about.has(i) ? { ...x, values: { ...x.values, about: about.get(i) } } as Task : x)) }, drop)
}

/**
 * "THIS" IS WHAT IS SELECTED (suite 177, 2026-12-24): with a picture selected, "delete this" was read as "delete slide 2" and the SLIDE was deleted; with three numbers selected,
 * "make these green" changed the slide's background. When objects are selected on the slide on screen, the message points at them ("this", "these", "it", "them", "that",
 * "those", "the selected…", Hinglish "isko", "ye") and names no slide, deck or "every", a slide task the plan aimed at that slide is about the selection: deleting the slide is
 * deleting the selected objects, a background colour is the selected objects' colour (the words' colour for text, the fill for shapes). Decided from the selection and the words.
 */
/**
 * A correction of WHICH object the last change was for ("not that picture, the one on slide 3", "wrong one, I meant the title on slide 5", "no, the chart on slide 4 instead"):
 * the change to make is the one the earlier message asked for, made on the object named now. Returns what the objects step is told, or null when the message is not such a
 * correction or nothing was asked before. Decided by the words and the conversation, never by the model.
 */
const CORRECTION = /^\s*(?:no+[,.!]?\s*|oops[,.!]?\s*|sorry[,.!]?\s*)?(?:not (?:that|this|the) (?:one|picture|image|photo|title|heading|chart|table|shape|icon|text|box|object|slide)|(?:the )?wrong (?:one|picture|image|photo|title|chart|table|shape|icon|slide)|i meant)\b/i
export function movedChange(instruction: string, conversation: { role: string; text: string }[]): string | null {
  if (!CORRECTION.test(instruction) || !/\b(slide|page)\s+\d+|\bthe one\b|\binstead\b/i.test(instruction)) return null
  const earlier = [...conversation].reverse().find((t) => t.role === 'user' && t.text.trim())?.text.trim()
  if (!earlier || CORRECTION.test(earlier)) return null
  return `${instruction}\n(The change to make is the one this earlier message asked for: "${earlier.slice(0, 300)}". Make that same change on the object named now; the earlier object is put back.)`
}

/** the one colour a message names ("green", "dark blue", "#22C55E"); null when it names none or several */
function colourNamed(instruction: string): string | null {
  const hex = instruction.match(/#[0-9a-f]{6}\b/gi) ?? []
  const t = instruction.toLowerCase().replace(/\b(dark|light|sky|navy|royal)\s+(red|green|blue|grey|gray)\b/g, '$1$2')
  const words = [...new Set((t.match(/[a-z]+/g) ?? []).filter((w) => COLOUR_NAMES[w]))]
  const all = [...new Set(hex.map((h) => h.toUpperCase()))].concat(words.map((w) => COLOUR_NAMES[w]!))
  return all.length === 1 ? all[0]! : null
}
const POINTS_AT = /\b(this|these|it|them|that|those|selected|selection|isko|ise|inko|inhe|ye|yeh)\b/i
const SAYS_SLIDE = /\b(slides?|page|pages|deck|presentation|every|all|background|bg)\b|\d/i
export function selectionIsThis(intent: Intent, state: DeckState, instruction: string): Intent {
  const ids = state.selection.elementIds
  if (intent.kind !== 'edit' || !ids.length || !POINTS_AT.test(instruction) || SAYS_SLIDE.test(instruction)) return intent
  const here = state.focus.current
  const picked = (state.doc.slides.find((s) => s.id === here)?.elements ?? []).filter((e) => ids.includes(e.id))
  if (!here || !picked.length) return intent
  const n = state.slides.find((r) => r.id === here)?.n
  const aimsHere = (t: Task) => t.targets.length === 0 || t.targets.every((r) => r.by === 'current' || (r.by === 'number' && r.n === n))
  const allText = picked.every((e) => e.type === 'text'), allShapes = picked.every((e) => e.type === 'shape' || e.type === 'icon')
  const onSelected = (t: Task, op: Record<string, unknown>) => ({ ...t, family: 'element' as Family, targets: [], values: { elements: [{ by: 'selected' }], ops: [op] } }) as Task
  return { ...intent, tasks: intent.tasks.map((t) => {
    if (!aimsHere(t)) return t
    if (t.family === 'remove_slide') return onSelected(t, { op: 'delete' })
    const v = t.values as { color?: string; gradient?: unknown; pattern?: unknown; blur?: unknown; removePicture?: unknown }
    if (t.family === 'background' && v.color && v.color !== 'deck' && !v.gradient && !v.pattern && !v.blur && !v.removePicture && (allText || allShapes)) return onSelected(t, allText ? { op: 'text_style', color: v.color } : { op: 'shape_style', fill: v.color })
    // or a new colour scheme for the deck (suite 177 S4, second run: "new dark colour scheme with the background #008000"): the ONE colour the words name is the selection's
    if (t.family === 'palette' && (allText || allShapes)) {
      const named = colourNamed(instruction)
      if (named) return onSelected(t, allText ? { op: 'text_style', color: named } : { op: 'shape_style', fill: named })
    }
    return t
  }) }
}

const SAYS_SCOPE = /\b(slide|slides|deck|presentation|every|all)\b/i
export function retargetToSelection(intent: Intent, state: DeckState, instruction: string): Intent {
  const ids = state.selection.elementIds
  if (intent.kind !== 'edit' || !ids.length || SAYS_SCOPE.test(instruction)) return intent
  const here = state.focus.current
  if (!here) return intent
  const on = state.doc.slides.find((s) => s.id === here)
  const picked = (on?.elements ?? []).filter((e) => ids.includes(e.id))
  if (!picked.length || !picked.every((e) => e.type === 'text')) return intent
  const n = state.slides.find((r) => r.id === here)?.n
  const aimsHere = (t: Task) => t.targets.length === 0 || t.targets.every((r) => r.by === 'current' || (r.by === 'number' && r.n === n))
  return {
    ...intent,
    tasks: intent.tasks.map((t) => {
      const v = t.values as { request?: string; notesOnly?: boolean; notesSeconds?: number }
      if (t.family !== 'text' || !v.request || v.notesOnly || v.notesSeconds || !aimsHere(t)) return t
      return { ...t, family: 'element' as Family, targets: [], values: { elements: [{ by: 'selected' }], ops: [{ op: 'rewrite_text', request: v.request }] } }
    }),
  }
}

/** The reading of the message (reading.ts). It only helps: when it fails, times out or comes back empty, the message is understood on its own, as before. */
async function readFirst(deps: AssistantDeps, state: DeckState, input: AssistantInput): Promise<Reading | null> {
  if (!deps.read) return null
  try { const r = await deps.read(readingPrompt(state, input.instruction, input.conversation ?? [], input.memory, input.attached ?? [])); if (!r.request.trim()) return null; deps.onRead?.(r); return r } catch { return null }
}

/** animated-template slides a family may not touch (its META rule), split from the rest; one rule for the feasibility check and the run */
function templateSplit(state: DeckState, family: Family, ids: string[]): { ids: string[]; refused: string[] } {
  const tpl = META[family].templates
  if (!tpl) return { ids, refused: [] }
  const refused = ids.filter((id) => { const r0 = state.slides.find((x) => x.id === id), k = slideKindOf(r0?.layout, r0?.fromFile); return k !== 'normal' && !!tpl[k] })
  return { ids: ids.filter((id) => !refused.includes(id)), refused }
}
const templateWhy = (state: DeckState, family: Family, id: string) => { const row = state.slides.find((x) => x.id === id)!; return META[family].templates![slideKindOf(row.layout, row.fromFile) as Exclude<SlideKind, 'normal'>]!.why }

/** A step without the changes that do not meet the request: a slide's own changes for a slide-level problem, everything for a problem about the whole step. */
function withhold(step: Step, unmet: Unmet[]): Step {
  if (!unmet.length) return step
  if (unmet.some((x) => !x.slideId)) return { ...step, ops: [], slideOps: undefined, applied: [], added: [], written: 0 }
  const bad = new Set(unmet.map((x) => x.slideId!))
  const ops = step.ops.filter((o) => !('slideId' in o && typeof o.slideId === 'string' && bad.has(o.slideId)))
  return { ...step, ops, written: Math.max(0, (step.written ?? 0) - (step.ops.length - ops.length)) }
}

/** The ADMIT stage: can this person do this here, now? Decided from the registry, the plan and the flags BEFORE anything runs or is charged. Returns the plain refusal, or null. */
function admit(task: Task, ctx: CapCtx): { text: string; upgrade?: true } | null {
  const m = META[task.family]
  if (!isReady(task.family)) return { text: "I can't do that yet." }
  if (m.ownerOnly && !ctx.isOwner) return { text: 'Only the owner of this presentation can do that.' }
  if (m.needsFeature && !(ctx.features as Record<string, unknown>)[m.needsFeature]) return { text: FEATURE_NEEDED[m.needsFeature].refuse, upgrade: true }
  const v = task.values as { cutout?: boolean; source?: string }
  if (task.family === 'picture' && v.cutout && ctx.flags['background_removal'] === false) return { text: "Removing a picture's background is not available yet, so nothing was changed." }
  if (task.family === 'picture' && v.source === 'ai' && ctx.flags['image_generation'] === false) return { text: 'Generating pictures is switched off right now, so nothing was changed.' }
  return null
}

/**
 * A request whose only target is a word like "it", "that" or "the other one", with nothing selected and nothing said before, names nothing: the model would have to guess, and a
 * guess that moves objects, deletes a slide or swaps a layout is worse than a question (owner QA 2026-12-15: "delete that" deleted slide 4, "move it to the left" moved 12 objects,
 * "make it like the other one" took a picture off). The words, a whole-deck look and answers are not affected ("make it shorter" is about the slide's words).
 */
const NAMED_THING = /\b(slides?|deck|presentation|titles?|headings?|subtitles?|text|words?|bullets?|points?|pictures?|images?|photos?|logo|charts?|graphs?|tables?|shapes?|box(es)?|icons?|stickers?|background|colou?rs?|fonts?|animations?|transitions?|notes|layout|design|theme|everything|all|page|card|quote|number|name)\b/i
/** "it", "them", "the other one", or "this / that / these / those" with nothing after them that names a thing ("this comparison" names one; "move this to the left" does not) */
const NOT_A_NAME = new Set(['to', 'on', 'in', 'into', 'onto', 'with', 'and', 'or', 'like', 'from', 'at', 'by', 'for', 'a', 'an', 'the', 'bit', 'more', 'less', 'bigger', 'smaller', 'left', 'right', 'up', 'down', 'please', 'now', 'again', 'too', 'one', 'same', 'look', 'is', 'be', 'red', 'blue', 'green', 'bold', 'darker', 'lighter', 'away', 'out', 'off', 'here', 'there'])
const bareTarget = (t: string): boolean => {
  if (/\b(it|them|the other one|the same as|like the other)\b/i.test(t)) return true
  for (const m of t.toLowerCase().matchAll(/\b(this|that|these|those)\b\s*([a-z']+)?/g)) if (!m[2] || NOT_A_NAME.has(m[2])) return true
  return false
}
const GUESSING = new Set(['element', 'remove_slide', 'layout', 'picture', 'duplicate_slide', 'move_slide', 'combine', 'icons'])
/** object operations that are about a set, never a guess about one object, and change nothing a person would lose ("ungroup these", "select them") */
const COLLECTIVE = new Set(['ungroup', 'group', 'select', 'distribute'])
export function vagueTarget(input: Pick<AssistantInput, 'instruction' | 'conversation' | 'selection'> & { confirm?: unknown }, tasks: { family: string; values?: Record<string, unknown> }[]): string | null {
  if ((input.selection?.elementIds?.length ?? 0) > 0) return null
  if (input.confirm) return null // (a plan the person confirmed names its own targets)
  const opsOf = (x: { values?: Record<string, unknown> }) => (x.values?.['ops'] as { op?: string }[] | undefined) ?? []
  if (tasks.length && tasks.every((x) => x.family === 'element' && opsOf(x).length > 0 && opsOf(x).every((o) => COLLECTIVE.has(o.op ?? '')))) return null
  if ((input.conversation ?? []).some((t) => t.role === 'user')) return null // (an earlier message gives "it" a meaning: the slides just changed)
  const t = input.instruction
  // ("the starter plan is no longer free, it costs $5 now": "it" is the starter plan, and the plan found its row by that name, 2026-12-24)
  const said = new Set(t.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []), named = (v: unknown) => { const w = typeof v === 'string' ? v.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [] : []; return w.some((x) => x.length > 2 && !NOT_A_NAME.has(x)) && w.every((x) => said.has(x)) }
  if (tasks.length && tasks.every((x) => opsOf(x).length > 0 && opsOf(x).every((o) => { const q = o as Record<string, unknown>; return [q['row'], q['label'], q['find']].some(named) }))) return null
  if (!bareTarget(t) || NAMED_THING.test(t) || !tasks.some((x) => GUESSING.has(x.family))) return null
  return tasks.some((x) => x.family === 'remove_slide')
    ? 'Delete what? Select the object on the slide and ask again, or say "delete this slide" (or its number).'
    : 'Which object do you mean? Select it on the slide (click it) and ask again, or name it, for example "move the picture to the left".'
}

/**
 * A colour is the person's to say: "change the color" names none, and the model then picks one itself (owner QA 2026-12-15, HN21: a background colour nobody asked for, "Done").
 * A background or deck-colour change whose message names no colour (a name, a code, or dark / light / brand / match / back to the design…) gets a question instead. Only for
 * messages in the English alphabet (other languages name colours in their own words, which the model reads).
 */
const COLOUR_SAID = /#[0-9a-f]{3,6}\b|\b(this|that|current|previous|next|first|last|other)\s+slides?'?s?\b|\b(of|from|as)\s+(the\s+)?(slide\s*\d+|this slide|that slide)\b|\bslide\s*\d+'?s\b|\bcopy\b|\blike\s+(slide|this|that)\b|\b(red|blue|green|yellow|orange|purple|violet|pink|black|white|gr[ae]y|brown|navy|teal|cyan|magenta|gold|golden|silver|beige|maroon|olive|lime|indigo|turquoise|coral|cream|peach|mint|lavender|dark|darker|light|lighter|brand|theme|deck|same|match|matching|gradient|pastel|neon|bright|brighter|muted|warm|warmer|cool|cooler|colou?rful|vibrant|transparent|default|original|design|reset|back|primary|accent|picture|photo|image|logo|website|night|day)\b/i
export function colourNotSaid(input: Pick<AssistantInput, 'instruction' | 'conversation'>, tasks: { family: string; values?: Record<string, unknown> }[]): string | null {
  const t = input.instruction
  if (!latinWords(t) || !/\b(colou?rs?|shades?|tints?|background|palette)\b/i.test(t) || COLOUR_SAID.test(t)) return null // (only a message that talks about a colour and names none)
  if ((input.conversation ?? []).some((x) => x.role === 'user' && COLOUR_SAID.test(x.text))) return null
  const v = (x: { values?: Record<string, unknown> }) => x.values ?? {}
  const picksColour = tasks.some((x) => (x.family === 'background' && (v(x)['color'] !== undefined || v(x)['gradient'] !== undefined)) || (x.family === 'palette' && (v(x)['primary'] !== undefined || v(x)['accent'] !== undefined)))
  return picksColour ? 'Which colour would you like, and for what? For example "make the background dark blue" or "make the titles our brand colour".' : null
}

/**
 * "update the text color to red" (no slide, no object, nothing selected, nothing said before) is ALL the text of the deck: the catalogue's own reading. The objects step sometimes
 * narrowed it to the title of the slide on screen, and the answer truthfully said so while the request was the whole deck (R02, 2026-12-15). Read by code from the words.
 */
const ALL_TEXT = /\b(text|font)\s+colou?rs?\b|\bcolou?rs?\s+of\s+(the\s+|all\s+(the\s+)?)?(text|font|words)\b|\ball\s+(the\s+)?text\b/i
const SOME_TEXT = /\b(slides?|page|this|that|these|those|it|title|titles|heading|headings|subtitle|bullets?|points?|box|boxes|caption|label|here|first|last|table|chart|shape|picture)\b|\d/i
export function wholeDeckText<I extends { tasks: Task[] }>(intent: I, input: Pick<AssistantInput, 'instruction' | 'conversation' | 'selection'>): I {
  const t = input.instruction
  if ((input.selection?.elementIds?.length ?? 0) > 0 || (input.conversation ?? []).some((x) => x.role === 'user') || !latinWords(t) || !ALL_TEXT.test(t) || SOME_TEXT.test(t.replace(ALL_TEXT, ' '))) return intent
  const colours = (x: Task) => ((x.values as { ops?: { op?: string; color?: unknown }[] }).ops ?? []).some((o) => o.op === 'text_style' && o.color !== undefined)
  return { ...intent, tasks: intent.tasks.map((x) => (x.family === 'element' && colours(x) ? { ...x, targets: [{ by: 'all' }], values: { ...x.values, elements: [{ by: 'all_text' }] } } as Task : x)) }
}

/**
 * "Add my name, roll number and college on the first slide: Riya Shah, 21CE045, LD College": the person's own WORDS go on the slide. A plan that only adds shapes for them (P20,
 * 2026-12-16: "added a rectangle", none of the words) becomes a words change of those slides, with the message as the request. Not when a shape is asked for.
 */
export function listedWordsAreText<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || !/\b(add|put|write|include|insert)\b/i.test(instruction) || SHAPE_WORDS.test(instruction) || !/:\s*\S/.test(instruction)) return intent
  const onlyShapes = (x: Task) => x.family === 'element' && ((x.values as { ops?: { op?: string }[] }).ops ?? []).length > 0 && ((x.values as { ops: { op?: string }[] }).ops).every((o) => o.op === 'add_shape')
  if (!intent.tasks.some(onlyShapes)) return intent
  return { ...intent, tasks: intent.tasks.map((x) => (onlyShapes(x) ? { family: 'text', targets: x.targets, phrase: x.phrase ?? instruction.slice(0, 160), values: { request: instruction.slice(0, 400) } } as unknown as Task : x)) }
}

/**
 * "replace the word team with crew everywhere in the deck": an exact find and replace, done by code (elements.ts replace_words): never a model rewriting every box (HN45,
 * 2026-12-16: every text box became "crew"). The whole deck unless slides are named; the words are taken from the message as typed.
 */
const REPLACE = /\b(?:replace|swap|change)\s+(?:all\s+|every\s+)?(?:the\s+)?(?:word|words|phrase|term|name)?\s*["'“‘]?([^"'”’]{1,60}?)["'”’]?\s+(?:with|to|by|for)\s+["'“‘]?([^"'”’]{1,60}?)["'”’]?(?=\s+(?:everywhere|throughout|in the (?:whole |entire )?(?:deck|presentation)|on (?:all|every|each) slides?|on slides?\s+\d|in slides?\s+\d)|\s*[.!]?\s*$)/i
/** "say small shops instead of market traders everywhere", "traders ki jagah shops likho": the new words come first or the old ones do, and it is the same exact replace (2026-12-24: it asked to rewrite twelve slides) */
const END = String.raw`(?=\s+(?:everywhere|throughout|in the (?:whole |entire )?(?:deck|presentation)|on (?:all|every|each) slides?|on slides?\s+\d|in slides?\s+\d)|\s*[.!]?\s*$)`
const WORDS_IN = String.raw`["'“‘]?([^"'”’]{1,60}?)["'”’]?`
const INSTEAD = new RegExp(String.raw`\b(?:say|use|write|put)\s+(?:the\s+(?:word|words|phrase|term)\s+)?${WORDS_IN}\s+(?:instead of|in place of|rather than|not)\s+(?:the\s+(?:word|words|phrase|term)\s+)?${WORDS_IN}${END}`, 'i')
const KI_JAGAH = new RegExp(String.raw`(?:^|[,.]\s*)(?:(?:har jagah|everywhere|sab jagah|sabhi slides? (?:me|mein))\s+)?${WORDS_IN}\s+ki\s+jagah\s+${WORDS_IN}\s+(?:likho|likh\s+do|karo|kar\s+do|use\s+karo|bolo|rakho)\b`, 'i')
/** which words go and which come, as typed; null when the message is no exchange of words */
function wordsExchanged(instruction: string): { find: string; withW: string } | null {
  const first = INSTEAD.exec(instruction)
  if (first) return { find: first[2]!.trim(), withW: first[1]!.trim() }
  const m = KI_JAGAH.exec(instruction) ?? REPLACE.exec(instruction)
  return m ? { find: m[1]!.trim(), withW: m[2]!.trim() } : null
}
export function replaceWords<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  // (what decides is the message OUTSIDE quotes: "change it to \"Same words\"" is a typed wording for one box, never a find and replace of "it")
  const bare = instruction.replace(/["\u201c][^"\u201d]*["\u201d]/g, ' ')
  const says = /\b(the\s+(word|words|phrase|term|name)|every|all\s+(the\s+)?(words?|mentions?)|everywhere|throughout|har jagah|sab jagah)\b/i.test(bare)
  if (!/\breplace\b/i.test(bare) && !says) return intent
  const m = wordsExchanged(instruction)
  if (!m) return intent
  const { find, withW } = m
  // (a thing on the slides, not words: "replace the background picture of slide 2 with navy", "change it to…" are other requests)
  if (!find || find.split(/\s+/).length > 6 || /^(it|this|that|these|those|them)$/i.test(find) || /\b(colou?rs?|fonts?|pictures?|images?|photos?|backgrounds?|layouts?|themes?|logos?|slides?|titles?|subtitles?|headings?|text|body|bullets?|points?|charts?|tables?|shapes?|box(es)?|icons?|design|template|animation|transition)\b/i.test(find)) return intent
  const slides = [...instruction.matchAll(/\bslides?\s+(\d+)(?:\s*(?:to|-|–)\s*(\d+))?/gi)]
  const targets = slides.length ? slides.map((x) => (x[2] ? { by: 'range', from: Number(x[1]), to: Number(x[2]) } : { by: 'number', n: Number(x[1]) })) : [{ by: 'all' }]
  const task = { family: 'element', targets, phrase: instruction.slice(0, 160), values: { elements: [{ by: 'all_text' }], ops: [{ op: 'replace_words', find, with: withW }] } } as unknown as Task
  // (the replace IS the request: any words task the model planned for it goes)
  const wordsTask = (x: Task) => x.family === 'text' || (x.family === 'element' && ((x.values as { ops?: { op?: string }[] }).ops ?? []).some((o) => o.op === 'rewrite_text'))
  return { ...intent, tasks: [task, ...intent.tasks.filter((x) => !wordsTask(x))] }
}

/**
 * "increase the line spacing of THE TEXT on slide 4": all the text of that slide, when no part is named (W01, 2026-12-16: only the body boxes changed, the headings not).
 * Only for text styling (spacing, size, font style, colour); a part the person names ("the body text", "the titles") is kept.
 */
const THE_TEXT = /\b(the|all( the)?) (text|words)\b/i, A_PART = /\b(title|titles|heading|headings|subtitle|subtitles|body|bullets?|points?|caption|captions|label|labels|quote|numbers?|box|boxes|selected)\b/i
export function slideAllText<I extends { tasks: Task[] }>(intent: I, instruction: string, selected: number): I {
  if (selected > 0 || !latinWords(instruction) || !THE_TEXT.test(instruction) || A_PART.test(instruction)) return intent
  const styling = (x: Task) => { const ops = (x.values as { ops?: { op?: string }[] }).ops ?? []; return ops.length > 0 && ops.every((o) => o.op === 'text_style' || o.op === 'font_size') }
  return { ...intent, tasks: intent.tasks.map((x) => (x.family === 'element' && styling(x) ? { ...x, values: { ...x.values, elements: [{ by: 'all_text' }] } } as Task : x)) }
}

/**
 * "centre the title" is the text inside its box, as the toolbar's Centre button does (element-ops.ts `align`); the objects step sometimes planned a MOVE of the box to the middle of
 * the slide, which then could not be done without covering the picture (C14, 2026-12-15). A move is kept when the words say so ("move", "middle of the slide", "on the page").
 */
/**
 * A size limit said WITH a whole-deck goal ("make it board-ready, max 12 slides") is a limit of that goal's plan (transform values.maxSlides, checked by code): the understanding step
 * also plans it as a second task that deletes slides on its own, and the two then answer against each other ("the deck has 12 slides already, so it cannot be brought up to 12").
 */
export function limitIsPartOfGoal<I extends { tasks: Task[] }>(intent: I): I {
  const plan = intent.tasks.find((x) => x.family === 'transform')
  const reduce = intent.tasks.find((x) => x.family === 'restructure' && (x.values as { action?: string }).action === 'reduce' && typeof (x.values as { target?: unknown }).target === 'number')
  if (!plan || !reduce) return intent
  const target = (reduce.values as { target: number }).target
  const have = (plan.values as { maxSlides?: number }).maxSlides
  return { ...intent, tasks: intent.tasks.filter((x) => x !== reduce).map((x) => (x === plan ? { ...x, values: { ...x.values, maxSlides: have === undefined ? target : Math.min(have, target) } } as Task : x)) }
}

/**
 * Changes to the SAME objects of the SAME slides, said in one message and planned as several object tasks, are one task with all their changes: each task is checked and answered on its own,
 * so one half refused and the other done (or planned a different way) read as contradictions ("no room to grow" beside "already like that", real run 2026-12-21).
 */
/**
 * One whole-deck setting is ONE task: "Playfair for headings and Inter for body, navy as the main colour and gold as the accent" was planned as two fonts tasks and two palette tasks
 * on some runs, and four steps asked to be confirmed ("I'll make these 4 changes") for what is one request (D2, 2026-12-21). Tasks of the same setting family with no slide
 * target are merged into the first one (their values joined; the later one wins where both say the same thing).
 */
const DECK_SETTINGS = new Set(['fonts', 'palette'])
export function oneSettingOneTask<I extends { tasks: Task[] }>(intent: I): I {
  const same = (f: string) => intent.tasks.filter((x) => x.family === f && DECK_SETTINGS.has(f) && !(x.targets as Ref[]).length)
  const dupes = [...DECK_SETTINGS].filter((f) => same(f).length > 1)
  if (!dupes.length) return intent
  const tasks: Task[] = []
  for (const x of intent.tasks) {
    const group = dupes.includes(x.family) && !(x.targets as Ref[]).length ? same(x.family) : null
    if (!group) { tasks.push(x); continue }
    if (group[0] !== x) continue
    tasks.push({ ...x, values: Object.assign({}, ...group.map((g) => g.values)) } as Task)
  }
  return { ...intent, tasks }
}

/** "put slides 7 and 8 at the end" planned as two moves to one place = ONE move of both, which keeps them in the order named (each on its own would land before the other) */
export function onePlaceOneMove<I extends { tasks: Task[] }>(intent: I): I {
  const place = (x: Task) => { const v = x.values as { where?: string; after?: unknown }; return x.family === 'move_slide' && ['start', 'end', 'after'].includes(v.where ?? '') ? JSON.stringify([v.where, v.after ?? null]) : null }
  const out: Task[] = []
  for (const x of intent.tasks) {
    const last = out[out.length - 1]
    if (last && place(x) && place(x) === place(last)) out[out.length - 1] = { ...last, targets: [...(last.targets as Ref[]), ...(x.targets as Ref[])], phrase: [last.phrase, x.phrase].filter(Boolean).join(' and ') || undefined } as Task
    else out.push(x)
  }
  return out.length === intent.tasks.length ? intent : { ...intent, tasks: out }
}

export function oneObjectOneTask<I extends { tasks: Task[] }>(intent: I): I {
  const key = (x: Task) => JSON.stringify([x.targets, (x.values as { elements?: unknown }).elements])
  const ops = (x: Task) => (x.values as { ops?: unknown[] }).ops
  const out: Task[] = []
  for (const x of intent.tasks) {
    const last = out[out.length - 1]
    if (last && x.family === 'element' && last.family === 'element' && Array.isArray(ops(x)) && ops(x)!.length && Array.isArray(ops(last)) && ops(last)!.length && key(x) === key(last)) {
      out[out.length - 1] = { ...last, phrase: [last.phrase, x.phrase].filter(Boolean).join(' and ') || undefined, values: { ...last.values, ops: [...ops(last)!, ...ops(x)!] } } as Task
    } else out.push(x)
  }
  return out.length === intent.tasks.length ? intent : { ...intent, tasks: out }
}

const CENTRE_TEXT = /\bcent(er|re)(ed)?\b/i, TEXT_THING = /\b(title|titles|heading|headings|subtitle|text|words|caption|label|quote)\b/i
const MOVE_WORDS = /\b(move|put|place|position|middle|slide|page|horizontally|vertically|both ways)\b/i
export function centreIsText<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  // (a slide NUMBER is not a place on the slide: "make the title on slide 1 bigger and centre it" is still the text)
  const said = instruction.replace(/\b(?:slides?|pages?)\s*(?:no\.?\s*)?\d+(?:\s*(?:-|to|and|&)\s*\d+)*/gi, ' ')
  if (!latinWords(instruction) || !CENTRE_TEXT.test(said) || !TEXT_THING.test(said) || MOVE_WORDS.test(said)) return intent
  const fix = (o: { op?: string; to?: string }) => (o.op === 'move' && (o.to === 'center' || o.to === 'center_h') ? { op: 'align', to: 'center' } : o)
  return { ...intent, tasks: intent.tasks.map((x) => (x.family === 'element' && Array.isArray((x.values as { ops?: unknown[] }).ops) ? { ...x, values: { ...x.values, ops: ((x.values as { ops: { op?: string; to?: string }[] }).ops).map(fix) } } as Task : x)) }
}

/**
 * Object operations the person's own words decide (real QA 2026-12-15):
 *  - "hide the subtitle" is HIDE, never delete (W13: the subtitle was deleted, and the answer said so; a hidden object comes back, a deleted one does not);
 *  - "send the picture behind the text": the picture moves, the text is what it goes behind (W11: the plan was the other way round, and "already behind" was the answer).
 */
const HIDE_WORDS = /\b(hide|hidden|invisible|unhide)\b/i, DELETE_WORDS = /\b(delete|remove|erase|get rid)\b/i
const NOUN = '(picture|image|photo|logo|icon|sticker|text|title|subtitle|heading|words|shape|box|chart|graph|table)'
const LAYER_SENTENCE = new RegExp(`\\b(?:send|put|move|place|bring|layer)\\s+(?:the\\s+|this\\s+|that\\s+)?${NOUN}\\b[^.]*?\\b(behind|under|below|beneath|above|over|in front of|on top of)\\s+(?:the\\s+|this\\s+|that\\s+)?${NOUN}\\b`, 'i')
type ObjRef = { by?: string; type?: string; role?: string }
const nounOf = (n: string) => (/picture|image|photo/i.test(n) ? 'image' : /logo|icon|sticker/i.test(n) ? 'icon' : /text|title|subtitle|heading|words/i.test(n) ? 'text' : /shape|box/i.test(n) ? 'shape' : /chart|graph/i.test(n) ? 'chart' : 'table')
const refIs = (r: ObjRef | undefined, kind: string) => !!r && ((r.by === 'type' && r.type === kind) || (kind === 'text' && (r.by === 'role' || r.by === 'all_text')) || (kind === 'image' && r.by === 'type' && r.type === 'image'))
/**
 * "make the title italic / bold / underlined": the part's own words decide the text style, never a change of another KIND of object the words do not mention
 * (BR26, 2026-12-16 regression run: "apply my brand and make the title on this slide italic" came back from the objects step as "restyle the charts" on every object,
 * then said as "the title is not a chart, so I left it"). Only plain asks: a "not bold" / "remove the italics" stays the model's.
 */
const STYLE_WORDS: [RegExp, 'bold' | 'italic' | 'underline'][] = [[/\bbold(er)?\b/i, 'bold'], [/\bitalic(s|i[sz]e)?\b/i, 'italic'], [/\bunderline(d)?\b/i, 'underline']]
const STYLE_UNSAID = /\b(un-?\w+|not|no|non|remove|without|take off|turn off|no longer)\s+(the\s+)?(bold|italic|underline)/i
/** words that name each other kind of object, so a step on that kind belongs to the part */
const KIND_WORDS: [RegExp, RegExp][] = [
  [/^(chart_|add_chart)/, /\b(chart|graph|plot|bars?|pie|doughnut|donut|axis|legend|series)\b/i],
  [/^table_/, /\b(table|rows?|columns?|cells?)\b/i],
  [/^(shape_|add_shape)/, /\b(shapes?|box(es)?|circles?|rectangles?|arrows?|lines?|icons?|outline|corners?|fill)\b/i],
  [/^(picture_style|crop)$/, /\b(pictures?|photos?|images?|logo|crop)\b/i],
]
const ROLE_SAID: [RegExp, string][] = [[/\b(title|headline)s?\b/i, 'title'], [/\bsub-?titles?\b/i, 'subtitle'], [/\bheadings?\b/i, 'heading'], [/\b(body|bullets?|points?|paragraphs?)\b/i, 'body'], [/\bcaptions?\b/i, 'caption'], [/\bquotes?\b/i, 'quote']]
/**
 * A slide lock is only what the person asks for by name (lock, freeze, protect). "Do not change any of the numbers. Make slide 5 shorter" came back as "lock slide 5" AND
 * "shorten slide 5" (P09, 2026-12-17 run): the lock then blocked the edit the same message asks for. A lock planned on a slide the same message also changes, with no lock
 * word, is dropped; the "do not change" part stays what it already is, a note the deck remembers (memory/notes.ts) that later edits follow.
 */
const LOCK_WORDS = /\b(lock|locked|locking|freeze|frozen|protect|protected|read[- ]only)\b/i
export function lockOnlyWhenSaid<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || LOCK_WORDS.test(instruction)) return intent
  const key = (r: unknown) => JSON.stringify(r)
  const edited = new Set(intent.tasks.filter((x) => x.family !== 'lock_slide').flatMap((x) => (x.targets ?? []).map(key)))
  const tasks = intent.tasks.filter((x) => !(x.family === 'lock_slide' && (x.values as { locked?: boolean }).locked !== false && (x.targets ?? []).some((r) => edited.has(key(r)))))
  return tasks.length === intent.tasks.length ? intent : { ...intent, tasks }
}

export function textStyleSaid<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction)) return intent
  const elementTasks = intent.tasks.filter((x) => x.family === 'element')
  return { ...intent, tasks: intent.tasks.map((x) => {
    if (x.family !== 'element') return x
    const words = (x as { phrase?: string }).phrase?.trim() || (elementTasks.length === 1 ? instruction : '')
    if (!words || STYLE_UNSAID.test(words)) return x
    const said = STYLE_WORDS.filter(([re]) => re.test(words)).map(([, k]) => k)
    if (!said.length) return x
    // only a part about TEXT: "make the chart title bold" is the chart's, "make the slide look bolder" is not a font style
    if (KIND_WORDS.some(([, re]) => re.test(words)) || !(ROLE_SAID.some(([re]) => re.test(words)) || /\b(text|words?|fonts?|letters?|sentences?|lines? of text)\b/i.test(words))) return x
    const v = x.values as { elements?: ObjRef[]; ops?: Record<string, unknown>[] }
    const ops = v.ops ?? []
    if (ops.some((o) => (o['op'] === 'text_style' || o['op'] === 'table_font') && said.every((k) => o[k] === true))) return x
    // the steps the words do not ask for (another kind of object, never mentioned) are the misreading: dropped; the style asked is added
    const kept = ops.filter((o) => { const kind = KIND_WORDS.find(([op]) => op.test(String(o['op']))); return !kind || kind[1].test(words) })
    const style = Object.fromEntries(said.map((k) => [k, true]))
    const existing = kept.find((o) => o['op'] === 'text_style')
    const nextOps = existing ? kept.map((o) => (o === existing ? { ...o, ...style } : o)) : [...kept, { op: 'text_style', ...style }]
    // the text the words name ("the title"): when the answer pointed at every object (or nothing), the named text instead
    const role = ROLE_SAID.find(([re]) => re.test(words))?.[1]
    const els = v.elements ?? []
    const vagueEls = !els.length || els.every((e) => e.by === 'all_objects')
    const elements = role && vagueEls ? [{ by: 'role', role }] : els.length ? els : [{ by: 'all_text' }]
    return { ...x, values: { ...v, elements, ops: nextOps } } as Task
  }) }
}

export function objectWords<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction)) return intent
  const hide = HIDE_WORDS.test(instruction) && !DELETE_WORDS.test(instruction)
  const layer = LAYER_SENTENCE.exec(instruction)
  const emptyWithDir = intent.tasks.some((x) => x.family === 'element' && !((x.values as { ops?: unknown[] }).ops ?? []).length && /\b(left|right|top|bottom|up|down)\b/i.test((x as { phrase?: string }).phrase ?? ''))
  if (!hide && !layer && !emptyWithDir && !(/\b(left|right|top|bottom|up|down)\b/i.test(instruction) && !DELETE_WORDS.test(instruction))) return intent
  return { ...intent, tasks: intent.tasks.map((x) => {
    if (x.family !== 'element') return x
    const v = x.values as { elements?: ObjRef[]; ops?: { op?: string; to?: string; of?: ObjRef }[] }
    let ops = v.ops ?? [], elements = v.elements ?? []
    if (hide) ops = ops.map((o) => (o.op === 'delete' ? { op: /unhide/i.test(instruction) ? 'show' : 'hide' } : o))
    // no operation at all, and a direction in this task's own words ("to the left"): a move there (W65: the plan carried an object task that did nothing)
    const ownDir = !ops.length ? /\b(left|right|top|bottom|up|down)\b/i.exec((x as { phrase?: string }).phrase ?? '')?.[1]?.toLowerCase() : undefined
    if (ownDir) ops = [{ op: 'move', to: ownDir === 'up' ? 'top' : ownDir === 'down' ? 'bottom' : ownDir }]
    // a delete nobody asked for, with a direction said ("morph the picture to the left"): a MOVE (W65, 2026-12-15: the picture was deleted)
    const dir = /\b(left|right|top|bottom|up|down)\b/i.exec(instruction)?.[1]?.toLowerCase()
    if (dir && !DELETE_WORDS.test(instruction)) ops = ops.map((o) => (o.op === 'delete' ? { op: 'move', to: dir === 'up' ? 'top' : dir === 'down' ? 'bottom' : dir } : o))
    if (layer) {
      const mover = nounOf(layer[1]!), other = nounOf(layer[3]!)
      const o = ops.find((q) => q.op === 'layer' && (q.to === 'behind' || q.to === 'above') && q.of)
      // the plan moves the OTHER object relative to the mover: turned the right way round (the mover moves, relative to the other)
      if (o && mover !== other && elements.length && elements.every((r) => refIs(r, other)) && refIs(o.of, mover)) {
        const moverRef = o.of!
        ops = ops.map((q) => (q === o ? { ...q, to: /behind|under|below|beneath/i.test(layer[2]!) ? 'behind' : 'above', of: elements[0]! } : q))
        elements = [moverRef]
      }
    }
    return { ...x, values: { ...x.values, elements, ops } } as Task
  }) }
}

/** "replace all the pictures with better ones" is the deck-wide picture refresh (asked first, every word kept), not new pictures added to a few slides (C37, 2026-12-15) */
const ALL_PICTURES = /\b(replace|change|refresh|update|swap|redo|improve)\b[^.]*\b(all|every)\s+(the\s+|of\s+the\s+)?(pictures?|photos?|images?)\b|\b(all|every)\s+(the\s+)?(pictures?|photos?|images?)\b[^.]*\b(better|new|different|replace|change)\b/i
export function allPictures<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || !ALL_PICTURES.test(instruction) || /\d|\bslides?\s+(one|two|three|four|five)\b/i.test(instruction)) return intent
  if (!intent.tasks.some((x) => x.family === 'picture') || intent.tasks.some((x) => x.family === 'refresh_pictures')) return intent
  const rest = intent.tasks.filter((x) => x.family !== 'picture')
  return { ...intent, tasks: [...rest, { family: 'refresh_pictures', targets: [], values: {} } as unknown as Task] }
}

/** an object DELETE the message never asked for (no delete / remove / erase / clear / take off): asked first, nothing changed; a deleted object is the one change a person cannot see to undo (W13, W65) */
const ASKED_TO_DELETE = /\b(delete|remove|erase|get rid|clear|take\b[^.]{0,40}?\b(off|out|away)|drop|cut|without|discard|lose|keep\s+(?:only|just)|(?:only|just)\s+keep)\b/i
export function unaskedDelete(input: Pick<AssistantInput, 'instruction' | 'confirm'>, tasks: { family: string; values?: Record<string, unknown> }[]): string | null {
  if (input.confirm || !latinWords(input.instruction) || ASKED_TO_DELETE.test(input.instruction)) return null
  const deletes = tasks.some((x) => x.family === 'element' && ((x.values?.['ops'] as { op?: string }[] | undefined) ?? []).some((o) => o.op === 'delete'))
  return deletes ? 'Should I delete it? Your message did not say to delete anything, so nothing was changed. Say "delete it" to go ahead, or tell me what to do with it instead (for example "hide it" or "move it to the left").' : null
}

/**
 * "make slide 4 an architecture diagram": a new layout redraws the slide from its words, so a delete of the slide's old objects (or shapes to draw it by hand) planned with it is the model clearing the way, not
 * something asked (P05, 2026-12-16: the whole message became "Should I delete it?"). Without delete words in the message, those deletes are dropped and the layout goes ahead;
 * a delete planned alone is still asked about (unaskedDelete).
 */
const SHAPE_WORDS = /\b(shapes?|boxes|box|circles?|rectangles?|arrows?|lines?|connectors?)\b/i
export function layoutRedraws<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || ASKED_TO_DELETE.test(instruction) || !intent.tasks.some((x) => x.family === 'layout')) return intent
  const ops = (x: Task) => ((x.values as { ops?: { op?: string }[] }).ops ?? [])
  return { ...intent, tasks: intent.tasks.flatMap((x) => {
    // (shapes planned to draw the diagram by hand are dropped too, unless the message asks for shapes: the layout IS the diagram; P05 live, 2026-12-16, "Partly done: no room for 4 shapes")
    const unasked = (o: { op?: string }) => o.op === 'delete' || (o.op === 'add_shape' && !SHAPE_WORDS.test(instruction))
    if (x.family !== 'element' || !ops(x).some(unasked)) return [x]
    const rest = ops(x).filter((o) => !unasked(o))
    return rest.length ? [{ ...x, values: { ...x.values, ops: rest } } as Task] : []
  }) }
}

/**
 * "remove the party popper from the background of all slides": a delete of EVERY object when the message names one thing means that thing was not found, never "delete it all"
 * (R16, 2026-12-16: 110 objects, titles included, were about to be deleted). Asked, with nothing changed. Only "everything" / "all the objects" said in words deletes everything.
 */
export function deleteNotEverything(input: Pick<AssistantInput, 'instruction' | 'confirm'>, tasks: { family: string; values?: Record<string, unknown> }[]): string | null {
  if (input.confirm || /\b(everything|all\s+(the\s+)?(objects|elements|things|items)|every\s+(object|element|thing))\b/i.test(input.instruction)) return null
  const all = tasks.some((x) => x.family === 'element' && ((x.values?.['elements'] as { by?: string }[] | undefined) ?? []).some((r) => r.by === 'all_objects') && ((x.values?.['ops'] as { op?: string }[] | undefined) ?? []).some((o) => o.op === 'delete'))
  if (!all) return null
  const thing = /\b(?:remove|delete|take off|take away|get rid of|erase)\s+(?:the\s+|all\s+(?:the\s+)?|every\s+)?([a-z][a-z\s-]{1,40}?)(?=\s+(?:from|on|in|of|at)\b|[.,!?]|$)/i.exec(input.instruction)?.[1]?.trim()
  return `I couldn't find ${thing ? `"${thing}"` : 'what you mean'} on your slides, so nothing was changed. Select it on a slide and ask again, or tell me what it looks like (a picture, an icon, a shape, a sticker…).`
}

/**
 * ONE writer for the words of a slide ("make the title on slide 8 shorter and bold", 2026-12-24): the first step planned a words task for the slide and the objects step, which reads the whole
 * message, planned a rewrite of its title too, so the same words were written twice. The slide's words task keeps the writing; the object task keeps everything else it does. Words the person TYPED for
 * an object are theirs, not a second writing: they stay (and follow the redrawn slide, in-place.ts).
 */
export function oneWriter<I extends { tasks: Task[] }>(intent: I): I {
  const key = (x: Task) => JSON.stringify(x.targets)
  const written = new Set(intent.tasks.filter((x) => x.family === 'text' && !(x.values as { notesOnly?: boolean }).notesOnly).map(key))
  if (!written.size) return intent
  return { ...intent, tasks: intent.tasks.flatMap((x) => {
    const ops = (x.values as { ops?: { op?: string; text?: string | null }[] }).ops
    if (x.family !== 'element' || !ops?.length || !written.has(key(x))) return [x]
    const kept = ops.filter((o) => o.op !== 'rewrite_text' || !!o.text?.trim())
    return kept.length === ops.length ? [x] : kept.length ? [{ ...x, values: { ...x.values, ops: kept } } as Task] : []
  }) }
}

/** "mirror the title" is a FLIP of the object (refused for text with the reason: it would read backwards), never a rewrite of its words (W93, 2026-12-15: the words were changed and "Done" said) */
const FLIP_WORDS = /\b(mirror|mirrored|flip|flipped|reflect)\b/i, WORDING = /\b(rewrite|reword|write|translate|shorten|expand|words?|text says|spell)\b/i
export function flipIsObject<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  const rewrites = (x: Task) => x.family === 'element' && ((x.values as { ops?: { op?: string }[] }).ops ?? []).some((o) => o.op === 'rewrite_text')
  if (!latinWords(instruction) || !FLIP_WORDS.test(instruction) || WORDING.test(instruction) || !intent.tasks.some((x) => x.family === 'text' || rewrites(x))) return intent
  const role = /\bsubtitle\b/i.test(instruction) ? 'subtitle' : /\b(title|heading)\b/i.test(instruction) ? 'title' : null
  const axis = /\b(upside|vertical|vertically|top to bottom)\b/i.test(instruction) ? 'vertical' : 'horizontal'
  // (the words writer, or the object's own words rewrite: both are a flip of that object)
  return { ...intent, tasks: intent.tasks.map((x) => (x.family === 'text' ? { family: 'element', targets: x.targets, values: { elements: [role ? { by: 'role', role } : { by: 'all_text' }], ops: [{ op: 'flip', axis }] } } as unknown as Task
    : rewrites(x) ? { ...x, values: { ...x.values, ops: [{ op: 'flip', axis }] } } as Task : x)) }
}

/**
 * Where the person's OWN words decide over the model's plan (real QA 2026-12-15), in one place and one order. Each rule reads only the message, changes only what the words
 * settle, and leaves everything else to the plan; a confirmed plan is never re-read (it carries its own targets).
 */
function saidContext(input: AssistantInput): SaidContext {
  const now = input.doc.slides.findIndex((s) => s.id === input.activeSlideId)
  return { doc: input.doc, current: now >= 0 ? now + 1 : null, selected: input.selection?.elementIds?.length ?? 0, attached: (input.attached ?? []).length, titled: (text) => byTitle(buildState(input.doc, {}), text).map((r) => r.n) }
}
/**
 * WHOSE ANSWER IS IT: the objects step answers per task, by the task's number from 0. A model that counts from 1 gives itself away with a number past the last task, and then every number is one too
 * high: read as they were written, "the last column of the table" got the edit of the bullet list named before it (2026-12-24).
 */
export function answersToTheirTasks<R extends { index: number }>(answers: R[], asked: number[], total: number): R[] {
  const from1 = answers.some((r) => r.index === total) && answers.every((r) => r.index >= 1 && r.index <= total)
  // one task and several answers: the step took it apart ("q1 to january, q2 to april and q3 to july" = three texts), and every part is that task's (only the first was done, and called done: 2026-12-24)
  const own = from1 ? answers.map((r) => ({ ...r, index: r.index - 1 })) : total === 1 ? answers.map((r) => ({ ...r, index: 0 })) : answers
  return own.filter((r) => asked.includes(r.index))
}
function wordsDecide<I extends { tasks: Task[]; unsupported: string[] }>(intent: I, input: AssistantInput): I {
  const t = input.instruction
  const at = saidContext(input)
  const rules: ((x: I) => I)[] = [
    (x) => newSlideWrittenOnce(x), // "add a slide with three risks: …" = one task, never the slide and then a rewrite of it
    (x) => namedObject(x, t, input.selection?.elementIds?.length ?? 0), // "the selected object" with nothing selected = the one object the message names
    (x) => wholeDeckText(x, input), // "update the text color to red" = all the text of the deck
    (x) => limitIsPartOfGoal(x), // "board-ready, max 12 slides" = ONE whole-deck plan held to 12 slides, never a second task that tidies the deck on its own
    (x) => oneObjectOneTask(x), // "make the title bigger and centre it" = ONE task with two changes of the title, never two tasks that can answer against each other
    (x) => onePlaceOneMove(x), // "slides 7 and 8 at the end" = one move of both, in that order
    (x) => oneSettingOneTask(x), // "Playfair for headings and Inter for body, navy and gold" = one fonts task and one palette task, never four steps to confirm
    (x) => centreIsText(x, t), // "centre the title" = its text, not a move of the box
    (x) => listedWordsAreText(x, t), // "add my name…: Riya Shah, 21CE045" = those words on the slide, never only a shape
    (x) => replaceWords(x, t), // "replace the word team with crew everywhere" = an exact find and replace by code, never every box rewritten
    (x) => slideAllText(x, t, input.selection?.elementIds?.length ?? 0), // "the line spacing of the text on slide 4" = all its text, when no part is named
    (x) => objectWords(x, t), // "hide" is hide; "send the picture behind the text"; a delete with a direction is a move
    (x) => textStyleSaid(x, t), // "make the title italic" = a text style on the title, never a chart change the words never mention (BR26)
    (x) => lockOnlyWhenSaid(x, t), // "do not change the numbers, make slide 5 shorter" = a deck note and the edit, never a lock that blocks the edit (P09)
    (x) => allPictures(x, t), // "replace all pictures" = the deck-wide refresh
    (x) => flipIsObject(x, t), // "mirror the title" = a flip of the object, never a rewrite
    (x) => brandOff(x, t), // "take the brand off slide 2" = the slide's own brand, not the deck's logo
    (x) => brandParts(x, t), // "only our brand fonts, keep the colours" = fonts on, colours off
    (x) => kitNamed(x, t), // "use my Acme Live kit" = apply THAT kit (never another), not make a theme from it
    (x) => crowdedIsShorter(x, t), // "make this slide less crowded" = fewer words (every point kept), not a tidy that finds nothing
    (x) => voiceIsText(x, t), // "more persuasive / casual / punchy" = a rewrite of the words, not a tidy that finds nothing
    (x) => toneIsText(x, input), // "more professional" on a slide with nothing to tidy = its words in that voice
    (x) => hierarchyFocus(x, t), // "improve the hierarchy" = the title clearly larger than the body (a tidy finds nothing on a designed slide)
    (x) => namedLayout(x, t, layoutsOf(x, input)),
    (x) => layoutOwnsItsWords(x, t), // "a big number slide that shows 85%": the words belong to the layout request, never a second task that works against it // "turn slide 5 into one big number" = the big-number layout, never another the writer picks
    (x) => layoutRedraws(x, t), // a new layout redraws the slide: deletes planned with it (not asked) are dropped, never a "Should I delete it?"
    (x) => numbersAfterMove(x, t, input.doc.slides.length), // "swap 3 and 5, then make the NEW slide 3 a timeline" = the slide that is 3rd after the swap
    (x) => theRestIsTheDeck(x, themeOf(input.doc.theme)), // "slide 6 dark, keep the rest light" = slide 6 only; the rest is the deck's own mode, never a pin on every slide
    (x) => themeMode(x, t), // "change the theme to dark" = dark mode, even when the plan forgot it
    (x) => logoIsNotAPhoto(x, t), // "make the logo bigger" is never a change to the slides' photos
    (x) => pointsSaid(x, t), // a number of points is the person's to say; "add detailed info" is longer points, never a count the model chose
    (x) => copyGetsTitle(x, t), // "duplicate this slide and change the title of the copy to Q4 plan" = the copy gets that title, exactly
    (x) => deckExportIsAll(x, t), // "export this deck as a PDF" = every slide, never only the one on screen
    (x) => iconsStyleAll(x, t, input.selection?.elementIds?.length ?? 0), // "make the icons clay 3D" = restyle the icons, never "change the one selected"
    (x) => gifIsStill(x, t), // "add an animated GIF" is said (moving pictures are not supported), never a still picture and "Done"
    (x) => replaceFromWords(x, t), // "change every mention of A to B": the words to find are the message's own, never "mention of A"
    (x) => textBoxIsAdd(x, t), // "add a text box that says …": one add_text operation with the person's own words, never an empty rectangle or words on whatever is selected
    (x) => threeDIsNotYet(x, t), // "a 3D deck with rotating cubes": said, never a guessed zoom on every slide
    (x) => threeDModelIsNotYet(x, t), // "a 3D model of a rocket that I can rotate": said; a rocket ICON beside the refusal is never added
    (x) => animateIsMotion(x, t), // "animate every slide" = the deck's motion, never a plain fade between slides and "Done"
    (x) => pictureGlowIsNotYet(x, t), // a glow is for words: said for a picture, with what a picture can have, never a made-up shadow or "already like that"
    (x) => fontIsDeckWide(x, t), // "change the font of the title on slide 1": a font is the deck's (headings, body), said, never "I was not told which style" or every slide changed
    (x) => effectKindFollowsWords(x, t), // "spin as it comes in" = the entrance (spin-in), "as it leaves" = the exit, never the emphasis that plays on a picture already there
    (x) => titleWordIsTheTitle(x, t), // "the title on slide 2" = the slide's title, never "there are 2 headings, select one"
    (x) => particlesAreNotYet(x, t), // "sparkle with glitter": no particle effect exists, said, never another animation and "Done"
    (x) => textByIsATextAnimation(x, t), // "animate the text word by word" is an object animation, never a Morph on the slide
    (x) => pathWordsMeanAPath(x, t), // "along a straight line" / "in a circle" = a motion path, never a fly in
    (x) => textByNeedsItsWords(x, t), // "word by word" / "letter by letter" only when the words say it, never a letter-by-letter spin the person did not ask for
    (x) => emphasisForAMoment(x, t), // "half see-through for a moment as an emphasis" = the transparency EFFECT, never a permanent opacity change
    (x) => spinAndFadeIsSpinIn(x, t), // "spin and fade in at the same time" = one spin-in entrance (it fades as it turns), never a spin that plays before the title is there
    (x) => tableIsNotAChart(x, t), // "add a table with Region, Q1, Q2: …" = a table, never a bar chart of the same figures
    (x) => formatIsNotALengthGoal(x, t), // "turn the bullets into one short paragraph" = a new FORM of the words, never a 15% cut the person did not ask for
    (x) => morphMoveNeedsItsMove(x, t), // "Morph the picture to the right" = the picture moves right on the copy, never a task with nothing to do and a question back
    (x) => pictureThereFillsTheSlide(x, t), // "make the picture fill the whole slide" = THAT picture resized to the slide, never a new stock photo behind it
    (x) => flipIsNotATransition(x, t), // "a flip transition": said (only fade, slide, zoom, push, wipe, morph exist), never "no transition" and "Done"
    (x) => animationSideIsWhereItComesFrom(x, t), // "wipe in from the bottom" = direction down (the side it comes from), never up
    (x) => transitionBetweenIsTheLaterSlide(x, t), // "the Morph between slide 3 and 4" is stored on slide 4, the one that arrives
    (x) => printIsNotAnEdit(x, t), // "ready for printing" has no print setting to change: said, with the PDF way, never eleven made-up changes and "Done"
    (x) => brandFontsWin(x, t), // "apply my brand" = the brand's fonts, never a pair the model added on its own
    (x) => stackedIsStyle(x, t), // "make the chart a 100% stacked bar chart" = a style of the chart that is there, never rebuilt from its figures
    (x) => keepSlideMode(x, t), // "…dark, keep slide 1 light": slide 1 gets a light mode of its own, never dropped
    (x) => thisSection(x, t), // "the rest of this section" = the section the slide on screen is in (the editor's own section rule), never numbers the model counted
    (x) => lookIsDesign(x, t), // "make the deck LOOK more premium" = a design (template), not a rewrite of every slide's words
    (x) => moodIsDesign(x, t), // "make the whole deck more playful" = one template for that mood every time, not a rewrite, a palette or a template by turns
    (x) => likeThisPictureNeedsIt(x, t, (input.attached ?? []).length + (input.designPictures ?? []).length), // "look like this picture" with no picture sent = the design copy, which asks for the picture (or says the plan), never a layout the model picked
    (x) => appRequests(x, t, { slides: slidesSaid(t, input.doc.slides.length).flatMap((m) => m.n).filter((n) => n <= input.doc.slides.length), current: at.current }), // a password, a PDF with the notes, a live rate: the plain answer and its button, never something nearby (app-requests.ts)
    (x) => (appRequest(t) || !latinWords(t) ? x : heldToTheWords(x, t, at)), // the slides, counts, rows, points, figures and colours the message states are the plan's (said.ts)
  ]
  return rules.reduce((x, rule) => rule(x), intent)
}

/**
 * "Make slide 5 look like this picture" with NO picture sent (and none sent before in this deck) was planned as a layout the model picked ("changed slide 5 to the big number
 * layout", Done; suite 177 G3/G4, 2026-12-24). It is the design copy (capabilities/copy-design.ts), on the slides the plan named: that capability asks for the picture, and on a plan
 * without it the gate says which plans have it. Decided by the words (a picture word after "like this / the same … as this") and by what was attached, never by the model.
 */
const LIKE_THIS_PICTURE = /\b(like|as|from)\s+(this|that|my)\s+(picture|image|photo|screenshot|screen\s?shot|screen grab|jpg|png)\b(?!\s+(on|in|of)\s+(slide|page)\b)|\b(this|that)\s+(picture|image|photo|screenshot)'?s?\s+(design|layout|look|style)\b/i
const DESIGN_TASKS = new Set(['layout', 'template', 'palette', 'copy_design', 'polish', 'picture'])
/** a design task, or an element task about "the picture" (suite 177 G4: "this picture" taken as the slide's own picture, then "Slide 5 has no picture to change") */
const isDesignTask = (x: Task) => DESIGN_TASKS.has(x.family) || (x.family === 'element' && ((x.values as { elements?: { by?: string; type?: string }[] }).elements ?? []).some((e) => e.by === 'type' && e.type === 'image'))
export function likeThisPictureNeedsIt<I extends { tasks: Task[] }>(intent: I, instruction: string, pictures: number): I {
  if (pictures > 0 || !latinWords(instruction) || !LIKE_THIS_PICTURE.test(instruction)) return intent
  // no task at all (the model asked "which design reference do you mean?", suite 177 G4 third run): the design copy of the slide the words name, which asks for the picture
  // itself (or says which plans have it); never a question a person on another plan cannot answer
  if (!intent.tasks.length) {
    const n = /\bslide\s+(\d+)\b/i.exec(instruction)?.[1]
    return { ...intent, kind: 'edit', clarity: 'act', question: undefined, tasks: [{ family: 'copy_design', targets: [n ? { by: 'number', n: Number(n) } : { by: 'current' }], values: {}, phrase: 'lay the slide out like your picture' } as unknown as Task] }
  }
  if (!intent.tasks.some(isDesignTask)) return intent
  const targets = intent.tasks.filter(isDesignTask).flatMap((x) => x.targets)
  const rest = intent.tasks.filter((x) => !isDesignTask(x))
  return { ...intent, tasks: [...rest, { family: 'copy_design', targets: targets.length ? targets : [{ by: 'current' }], values: {}, phrase: 'lay the slide out like your picture' } as unknown as Task] }
}

/** "take the brand off slide 2" is the slide's OWN brand going back to the deck's look (brand.remove), not the deck's logo (W115, 2026-12-15: "the deck shows no logo, nothing to take off") */
const BRAND_OFF = /\b(take|remove|strip|get rid of|drop|clear)\b[^.]*\bbrand(ing)?\b|\bbrand(ing)?\b[^.]*\b(off|removed)\b/i
export function brandOff<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || !BRAND_OFF.test(instruction) || /\blogo\b/i.test(instruction)) return intent
  const slides = /\bslides?\s+([\d\s,\-–to and]+)/i.exec(instruction)?.[1]?.replace(/\s+(and|to)\s+/gi, (m) => (/to/i.test(m) ? '-' : ',')).replace(/\s+/g, '').replace(/[,\-]+$/, '')
  return { ...intent, tasks: intent.tasks.map((x) => (x.family === 'footer' && (x.values as { logo?: string }).logo === 'none' ? { family: 'brand', targets: [], values: { remove: true, ...(slides ? { slides } : {}) } } as unknown as Task : x)) }
}

/**
 * Which parts of a brand the words ask for (BR02, 2026-12-15: "use only our brand fonts, keep the colours as they are" changed the colours and not the fonts):
 * "only X" = X alone; "keep / don't change X" = not X. Parts the words do not mention keep the plan's choice.
 */
const PART_WORD: Record<string, 'colors' | 'fonts' | 'logo'> = { colour: 'colors', colours: 'colors', color: 'colors', colors: 'colors', palette: 'colors', font: 'fonts', fonts: 'fonts', typography: 'fonts', logo: 'logo', logos: 'logo' }
const PARTS = '(colou?rs?|palette|fonts?|typography|logos?)'
export function brandParts<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || !intent.tasks.some((x) => x.family === 'brand')) return intent
  const only = [...instruction.matchAll(new RegExp(`\\bonly\\s+(?:the\\s+|our\\s+|my\\s+)?(?:brand(?:'s)?\\s+)?${PARTS}(?:\\s+(?:and|&)\\s+(?:the\\s+)?${PARTS})?`, 'gi'))].flatMap((m) => [m[1], m[2]]).filter(Boolean).map((w) => PART_WORD[w!.toLowerCase()]!)
  const kept = [...instruction.matchAll(new RegExp(`\\b(?:keep|leave|don'?t\\s+(?:change|touch)|do\\s+not\\s+(?:change|touch)|not\\s+the|without(?:\\s+changing)?)\\s+(?:the\\s+|our\\s+|my\\s+)?${PARTS}`, 'gi'))].map((m) => PART_WORD[m[1]!.toLowerCase()]!)
  if (!only.length && !kept.length) {
    // "apply my brand" with no part named is ALL of the brand (BR19, 2026-12-16: the plan turned the brand's fonts and logo off on its own). A separate request about the
    // logo ("and make the logo spin") is not a part named; "add our company logo" or "our brand colours" is, and keeps its own scope.
    const bare = instruction.replace(/\b(?:and\s+)?(?:make|have|let|get)\s+(?:the\s+|our\s+|my\s+)?logo\s+[^,.;]*/gi, ' ')
    // ("match / follow / copy the brand of stripe.com" is the whole brand too: suite 154 B4, 2026-12-20, the plan turned the site's logo off on its own)
    if (!/\b(apply|use|put|match|follow|copy)\b[^.]*\bbrand\b/i.test(bare) || /\b(logo|colou?rs?|fonts?|typefaces?)\b/i.test(bare)) return intent
    return { ...intent, tasks: intent.tasks.map((x) => (x.family === 'brand' && !(x.values as { remove?: boolean }).remove ? { ...x, values: { ...(x.values as Record<string, unknown>), colors: true, fonts: true, logo: true } } as Task : x)) }
  }
  return { ...intent, tasks: intent.tasks.map((x) => {
    if (x.family !== 'brand' || (x.values as { remove?: boolean }).remove) return x
    const v = { ...(x.values as Record<string, unknown>) }
    if (only.length) for (const part of ['colors', 'fonts', 'logo'] as const) v[part] = only.includes(part)
    for (const part of kept) v[part] = false
    return { ...x, values: v } as Task
  }) }
}

/**
 * A kit NAMED in the message is the kit used (BR08: "use my Acme Live kit on this deck" was read as "make a theme from it"; BR09: "apply my Nova brand kit", with no Nova kit,
 * applied the default kit instead). Applying a kit is the brand step with that kit, which refuses a name it cannot find; managing kits (make, save, delete, rename, a theme
 * from a kit) is only what the words ask for.
 */
const KIT_NAME = /\b(?:my|our|the)\s+([\w][\w &'-]{0,40}?)\s+(?:brand\s+)?kit\b/i
const MANAGE_KITS = /\b(theme|make|create|save|build|delete|remove|rename|update|change|edit|new)\b/i
export function kitNamed<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  const m = latinWords(instruction) ? KIT_NAME.exec(instruction) : null
  const name = m?.[1]?.replace(/\b(brand|saved|default)\b/gi, '').trim()
  if (!name || !/\b(use|apply|put|switch to|change to)\b/i.test(instruction)) return intent
  const manage = MANAGE_KITS.test(instruction.replace(/\b(change to)\b/i, ''))
  let tasks = intent.tasks.filter((x) => manage || x.family !== 'brand_kit')
  if (tasks.some((x) => x.family === 'brand')) tasks = tasks.map((x) => (x.family === 'brand' && !(x.values as { kit?: string }).kit ? { ...x, values: { ...x.values, kit: name } } as Task : x))
  else if (!manage) tasks = [...tasks, { family: 'brand', targets: [], values: { kit: name, colors: true, fonts: true, logo: true } } as unknown as Task]
  return { ...intent, tasks }
}

/**
 * "make this slide less crowded / too much text / cluttered": the slide carries too many WORDS, so its text is shortened (every point kept, as "shorter" always does). A tidy or a
 * new layout of a slide that follows its design found nothing and said "Nothing needed changing" to someone who just said it is crowded (C33, 2026-12-15). Layout words keep the plan.
 */
const CROWDED = /\b(less|too|so|very|over)[\s-]*(crowded|cluttered|busy|dense|packed|wordy|full)\b|\btoo much (text|content|writing|going on)\b|\bdeclutter\b|\bunclutter\b/i
export function crowdedIsShorter<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || !CROWDED.test(instruction) || /\b(layout|columns?|split|two slides)\b/i.test(instruction)) return intent
  const tidy = intent.tasks.filter((x) => x.family === 'polish' || x.family === 'layout')
  if (!tidy.length || intent.tasks.some((x) => x.family === 'text')) return intent
  const targets = tidy[0]!.targets
  return { ...intent, tasks: [...intent.tasks.filter((x) => !tidy.includes(x)), { family: 'text', targets, values: { request: instruction.slice(0, 400), length: 'shorter' } } as unknown as Task] }
}

/**
 * "make slide 4 more persuasive / casual / punchy": a request about the VOICE of the words is a rewrite of the text. The model sometimes read it as tidy-up and the tidy found nothing
 * to change ("Nothing needed changing" to "more persuasive", E2, 2026-12-21). "Professional" is left out on purpose: "make slide 3 more professional" is a tidy (polish).
 */
const VOICE = /\b(persuasive(?:ly)?|convincing|compelling|punchy|punchier|casual(?:ly)?|conversational|formal(?:ly)?|friendl(?:y|ier)|confident|engaging|exciting|inspiring|energetic|upbeat|warmer|more (?:human|natural|personal)|persuade|sell(?:ing)? (?:harder|better))\b/i
export function voiceIsText<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || !VOICE.test(instruction) || /\b(layout|columns?|colou?rs?|fonts?|background|picture|image|animation)\b/i.test(instruction)) return intent
  const tidy = intent.tasks.filter((x) => x.family === 'polish' || x.family === 'layout')
  if (!tidy.length || intent.tasks.some((x) => x.family === 'text')) return intent
  return { ...intent, tasks: [...intent.tasks.filter((x) => !tidy.includes(x)), { family: 'text', targets: tidy[0]!.targets, values: { request: instruction.slice(0, 400) } } as unknown as Task] }
}

/**
 * "make this slide a bit more professional" is a tidy where there is something to tidy. On a slide its design laid out there is nothing, and the person was asked what they meant (2026-12-24): what is
 * left of "professional" there is how it READS, so its words are rewritten in that voice. A message about how it looks keeps the tidy and its question.
 */
const TONE = /\b(?:professional(?:ly)?|formal(?:ly)?|corporate|business-?like|polished)\b/i
export function toneIsText<I extends { tasks: Task[] }>(intent: I, input: Pick<AssistantInput, 'instruction' | 'doc' | 'activeSlideId'>): I {
  const x = intent.tasks[0], t = input.instruction
  if (intent.tasks.length !== 1 || x!.family !== 'polish' || (x!.values as { focus?: string }).focus || !TONE.test(t) || /\b(?:looks?|design\w*|layout|style|colou?rs?|fonts?|background|pictures?|images?|tidy|clean\w*|neat\w*|align\w*|spacing)\b/i.test(t)) return intent
  const r = x!.targets as Ref[], at = !r.length || (r.length === 1 && r[0]!.by === 'current') ? input.doc.slides.find((s) => s.id === input.activeSlideId) : r.length === 1 && r[0]!.by === 'number' ? input.doc.slides[(r[0] as { n: number }).n - 1] : undefined
  if (!at || at.locked || !nothingToTidy(at, input.doc.theme, input.doc.aspectRatio)) return intent
  return { ...intent, tasks: [{ family: 'text', targets: x!.targets, phrase: x!.phrase, values: { request: t.slice(0, 400) } } as unknown as Task] }
}

/** "this section" / "the rest of this section" (no slide number typed): the slides of the section the slide on screen is in, by the editor's rule (W119, 2026-12-15: the model counted slides 6 and 7, the second being the next section's divider) */
export function thisSection<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!/\b(this|the current|the same|that|my)\s+section\b/i.test(instruction) || /\d/.test(instruction)) return intent
  return { ...intent, tasks: intent.tasks.map((x) => ((x.targets as Ref[]).some((r) => r.by === 'number' || r.by === 'range') ? { ...x, targets: [{ by: 'section' }] } as Task : x)) }
}

/**
 * An object task aimed at "the selected object" when NOTHING is selected, and the message names exactly one kind of object ("morph the picture to the left"): that kind
 * (W65, 2026-12-15: the move was asked "which object do you mean?" and not done). Two kinds named, or none, keep the plan (and its question).
 */
const KINDS: [RegExp, ObjRef][] = [[/\b(picture|image|photo)s?\b/i, { by: 'type', type: 'image' }], [/\bcharts?\b|\bgraphs?\b/i, { by: 'type', type: 'chart' }], [/\btables?\b/i, { by: 'type', type: 'table' }],
  [/\bsubtitles?\b/i, { by: 'role', role: 'subtitle' }], [/\b(title|heading)\b/i, { by: 'role', role: 'title' }], [/\bicons?\b|\bstickers?\b/i, { by: 'type', type: 'icon' }], [/\bshapes?\b/i, { by: 'type', type: 'shape' }]]
export function namedObject<I extends { tasks: Task[] }>(intent: I, instruction: string, selected: number): I {
  if (selected > 0 || !latinWords(instruction)) return intent
  const named = KINDS.filter(([re]) => re.test(instruction))
  if (named.length !== 1) return intent
  const ref = named[0]![1]
  return { ...intent, tasks: intent.tasks.map((x) => {
    const v = x.values as { elements?: ObjRef[] }
    return x.family === 'element' && v.elements?.length && v.elements.every((r) => r.by === 'selected') ? { ...x, values: { ...x.values, elements: [ref] } } as Task : x
  }) }
}

/**
 * "make the deck LOOK more premium / modern / elegant": a request about how it LOOKS is a design change (a template chosen for that mood, words untouched), not the whole-deck
 * transform that rewrites words (C34, 2026-12-15: a premium "look" planned rewrites of five slides). Anything about the words, the story or the audience keeps the transform.
 */
const LOOK_WORDS = /\b(look|looks|looking|design|style|styling|feel|visual(ly)?|aesthetic)\b/i
const WORD_GOALS = /\b(fonts?|typefaces?|words?|text|content|wording|story|storyline|rewrite|write|tone|pitch|talk|minutes?|executives?|investors?|audience|simpler|engaging|persuasive|clearer|shorter|longer|flow|structure|ending)\b/i
export function lookIsDesign<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  // (a website's look or the slides' layouts have their own paths: brand from a site, layouts)
  // (also a TIDY of the whole deck for a look request: "make the deck look more professional" found nothing to tidy on designed slides, HN56 2026-12-16)
  const deckWide = /\b(deck|presentation|slides|whole|entire|all)\b/i.test(instruction) && !/\b(this|current|that) slide\b|\bslides?\s+\d/i.test(instruction)
  if (deckWide && latinWords(instruction) && LOOK_WORDS.test(instruction) && !WORD_GOALS.test(instruction) && intent.tasks.length === 1 && intent.tasks[0]!.family === 'polish') return { ...intent, tasks: [{ family: 'template', targets: [], values: { mood: instruction.slice(0, 200) } } as unknown as Task] }
  if (!latinWords(instruction) || !LOOK_WORDS.test(instruction) || WORD_GOALS.test(instruction) || /\b(website|site|layouts?|[a-z0-9-]+\.(com|io|in|co|org|net|app|ai))\b/i.test(instruction) || !intent.tasks.some((x) => x.family === 'transform')) return intent
  if (intent.tasks.some((x) => x.family === 'template')) return { ...intent, tasks: intent.tasks.filter((x) => x.family !== 'transform') }
  return { ...intent, tasks: intent.tasks.map((x) => (x.family === 'transform' ? { family: 'template', targets: [], values: { mood: instruction.slice(0, 200) } } as unknown as Task : x)) }
}

/**
 * "make the whole deck more playful / elegant / bold": a MOOD of the deck with no word about the text is a design change (one template chosen for that mood), always. The model read it
 * three ways on the same words (a rewrite of every slide, a palette plus fonts, a template), so the same request gave different decks (E27, 2026-12-21). Words about the text, the story or the
 * audience keep their plan; so does any colour or font the person named.
 */
const MOOD = /\b(playful|fun|funky|quirky|serious|elegant|bold|minimal(?:ist)?|calm|vibrant|luxur(?:y|ious)|premium|sleek|cheerful|energetic|youthful|corporate|futuristic|cosy|cozy|warm|cool)\b/i
const DESIGN_FAMILIES = new Set(['transform', 'polish', 'template', 'palette', 'fonts'])
export function moodIsDesign<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  const deckWide = /\b(deck|presentation|slides|whole|entire|all)\b/i.test(instruction) && !/\b(this|current|that) slide\b|\bslides?\s+\d/i.test(instruction)
  if (!deckWide || !latinWords(instruction) || !MOOD.test(instruction) || WORD_GOALS.test(instruction) || /\b(colou?rs?|palette|background|[a-z0-9-]+\.(com|io|in|co|org|net|app|ai))\b/i.test(instruction)) return intent
  if (!intent.tasks.length || !intent.tasks.every((x) => DESIGN_FAMILIES.has(x.family)) || (intent.tasks.length === 1 && intent.tasks[0]!.family === 'template')) return intent
  return { ...intent, tasks: [{ family: 'template', targets: [], values: { mood: instruction.slice(0, 200) } } as unknown as Task] }
}

/**
 * A reason the person reads, never a schema message (C34, 2026-12-15: "imagePrompt: Invalid input: expected string, received undefined" was shown in the chat). A check's own
 * sentence is kept; a validation message of the writer's answer becomes what it means for them.
 */
export function plainWhy(why: string): string {
  const w = why.replace(/[.\s]+$/, '')
  return /invalid input|expected (string|number|array|object)|received undefined|^[a-z][A-Za-z]*(\.\d+)?(\.[a-zA-Z]+)*:/.test(w) ? 'the new version did not fit this slide\'s layout' : w
}

/** "improve the hierarchy / make the title stand out": the tidy step with that focus (R29: a designed slide got "nothing to tidy" for it) */
const HIERARCHY = /\bhierarch(y|ies)\b|\b(title|heading)s?\b[^.]{0,30}\bstand out\b|\bstand out\b[^.]{0,30}\b(title|heading)s?\b|\bemphasi[sz]e the (title|heading)/i
/** objects steps that only ARRANGE (never change a size or a look): they cannot make a title stand out, so for "improve the hierarchy" they are the model's misreading */
const ARRANGE_ONLY = new Set(['align', 'distribute', 'move', 'layer'])
const onlyArranges = (x: Task) => {
  if (x.family !== 'element') return false
  const ops = ((x as { values?: { ops?: { op: string }[] } }).values?.ops ?? [])
  return ops.length > 0 && ops.every((o) => ARRANGE_ONLY.has(o.op))
}
export function hierarchyFocus<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || !HIERARCHY.test(instruction)) return intent
  // R29 (2026-12-16 regression run): "Improve hierarchy slide 7" was planned as "align and spread the shapes", which then asked which of 5 shapes was meant
  const tidy = intent.tasks.filter((x) => x.family === 'polish' || x.family === 'layout' || (/\bhierarch/i.test(instruction) && onlyArranges(x)))
  if (!tidy.length) return intent
  return { ...intent, tasks: [...intent.tasks.filter((x) => !tidy.includes(x)), { family: 'polish', targets: tidy[0]!.targets, values: { focus: 'hierarchy' } } as unknown as Task] }
}

/**
 * A layout NAMED in the message is the layout used (P02, 2026-12-15: "turn slide 5 into one big number" became a title-and-points slide, said as "changed the layout"):
 * a layout task that names none, and a message that names exactly one kind of slide, gets that one (the writer is then held to it: writing.ts layout check).
 */
const LAYOUT_WORDS: [RegExp, string][] = [
  [/\bbig\s+number\b|\bone\s+(big|large|huge)\s+(number|figure|stat)\b|\bhero\s+(number|stat)\b/i, 'big-number'], [/\btimeline\b/i, 'timeline'], [/\broad\s?map\b/i, 'roadmap'],
  [/\b(process|step[\s-]by[\s-]step|steps)\b/i, 'process'], [/\bagenda\b/i, 'agenda'], [/\b2\s?x\s?2\b|\bmatrix\b|\bquadrants?\b/i, 'matrix'], [/\bswot\b/i, 'swot'], [/\bfunnel\b/i, 'funnel'],
  [/\bpillars?\b/i, 'pillars'], [/\barchitecture\b|\bsystem diagram\b/i, 'architecture'], [/\bcase study\b/i, 'case-study'], [/\bquote\b/i, 'quote'], [/\bpricing\b|\bprice (plans|tiers)\b/i, 'pricing'],
  [/\bteam\b/i, 'team'], [/\btwo[\s-]columns?\b|\bside[\s-]by[\s-]side\b|\bcomparison\b/i, 'comparison'], [/\bsection (divider|break)\b/i, 'section-divider'], [/\b(kpi|metric|stat)s?\b|\bfigure cards\b/i, 'metrics'],
]
/** the layouts the slides of a layout task have now */
const layoutsOf = (intent: { tasks: Task[] }, input: AssistantInput): Set<string> => {
  const ns = slidesSaid(input.instruction, input.doc.slides.length).flatMap((m) => m.n)
  const at = ns.length ? ns.map((n) => input.doc.slides[n - 1]) : [input.doc.slides.find((s) => s.id === input.activeSlideId)]
  return new Set(intent.tasks.some((x) => x.family === 'layout') ? at.flatMap((s) => (s ? [s.layoutId as string] : [])) : [])
}
const INTO_TABLE = /\b(?:as|into|in)\s+(?:an?\s+)?(?:\w+\s+){0,2}table\b/i
export function namedLayout<I extends { tasks: Task[] }>(intent: I, instruction: string, has: Set<string> = new Set()): I {
  if (!latinWords(instruction)) return intent
  // (a word that names what the slide IS, "show slide 6 comparison as a table", is not the layout it is to become: ninth list, 2026-12-24)
  const named = INTO_TABLE.test(instruction) && !has.has('table') ? ['table'] : [...new Set(LAYOUT_WORDS.filter(([re]) => re.test(instruction)).map(([, l]) => l))].filter((l) => !has.has(l))
  if (named.length !== 1) return intent
  // (the person's words win over the model's own pick: P02 came back with title-body chosen for "one big number"; "like slide 2" keeps its own path)
  return { ...intent, tasks: intent.tasks.map((x) => (x.family === 'layout' && !(x.values as { like?: number }).like && (x.values as { layout?: string }).layout !== named[0] ? { ...x, values: { ...x.values, layout: named[0] } } as Task : x)) }
}

/**
 * Slide numbers said AFTER a move in the same message ("swap slides 3 and 5, THEN make the new slide 3 a timeline") are the numbers of the new order (MX03, 2026-12-15: the old
 * slide 3, now 5th, was changed). The new order is worked out from the move (a swap, or a move to the start or the end); later tasks' numbers are mapped back to the slides meant.
 */
export function numbersAfterMove<I extends { tasks: Task[] }>(intent: I, instruction: string, total: number): I {
  if (!/\b(then|after that|afterwards|the new slide|new slide \d)\b/i.test(instruction)) return intent
  const mv = intent.tasks.find((x) => x.family === 'move_slide')
  if (!mv) return intent
  const nums = (mv.targets as Ref[]).filter((r) => r.by === 'number').map((r) => (r as { n: number }).n)
  const where = (mv.values as { where?: string }).where
  const order = Array.from({ length: total }, (_, i) => i + 1) // order[k] = the OLD number of the slide at new position k+1
  if (where === 'swap' && nums.length === 2) { const [a, b] = nums as [number, number]; if (a <= total && b <= total) { order[a - 1] = b; order[b - 1] = a } }
  else if ((where === 'end' || where === 'start') && nums.length === 1 && nums[0]! <= total) { const k = nums[0]!; order.splice(k - 1, 1); if (where === 'end') order.push(k); else order.unshift(k) }
  else return intent
  const at = intent.tasks.indexOf(mv)
  return { ...intent, tasks: intent.tasks.map((x, i) => (i > at && x.family !== 'move_slide' ? { ...x, targets: (x.targets as Ref[]).map((r) => (r.by === 'number' && (r as { n: number }).n <= total ? { ...r, n: order[(r as { n: number }).n - 1]! } : r)) } as Task : x)) }
}

/** "change the theme to dark / make the deck light": the mode, when the palette task left it out (MX04, 2026-12-15: the colours changed and the deck stayed light) */
export function themeMode<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction)) return intent
  const dark = /\b(theme|deck|presentation|everything|whole thing|all (the )?slides)\b[^.,;]{0,25}\bdark\b|\bdark\s+(theme|mode)\b/i.test(instruction)
  const light = /\b(theme|deck|presentation|everything|whole thing|all (the )?slides)\b[^.,;]{0,25}\blight\b|\blight\s+(theme|mode)\b/i.test(instruction)
  if (dark === light) return intent
  return { ...intent, tasks: intent.tasks.map((x) => (x.family === 'palette' && !(x.values as { mode?: string }).mode && !(x.values as { background?: string }).background ? { ...x, values: { ...x.values, mode: dark ? 'dark' : 'light' } } as Task : x)) }
}

/** an OBJECT task whose words are about the company logo ("make the logo spin"), in a message with no picture words: the logo's own answer, never an objects question */
export function logoBeforeObjects<I extends { tasks: Task[]; unsupported: string[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || !/\blogos?\b/i.test(instruction) || /\b(picture|pictures|image|images|photo|photos)\b/i.test(instruction)) return intent
  const aboutLogo = (x: Task) => x.family === 'element' && /\blogos?\b/i.test(x.phrase ?? '') && !((x.values as { ops?: unknown[] }).ops ?? []).length
  if (!intent.tasks.some(aboutLogo)) return intent
  return { ...intent, tasks: intent.tasks.filter((x) => !aboutLogo(x)), unsupported: [...new Set([...intent.unsupported, 'logo'])] }
}

/**
 * "make the logo bigger / move the logo up": the company logo is not one of the slides' photos (MX04, 2026-12-15: every picture of the deck was made bigger). A photo change
 * planned for a message about the logo, with no picture words in it, is dropped and the logo's own answer is given (not-supported.ts `logo`: what the logo can do).
 */
export function logoIsNotAPhoto<I extends { tasks: Task[]; unsupported: string[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || !/\blogos?\b/i.test(instruction) || /\b(picture|pictures|image|images|photo|photos)\b/i.test(instruction)) return intent
  const photoTask = (x: Task) => x.family === 'element' && ((x.values as { elements?: { by?: string; type?: string }[] }).elements ?? []).some((r) => r.type === 'image') // (a picture by type, by size or by colour)
  // (the model's own words for it, "make the logo bigger", are given the logo's answer too: what the logo CAN do)
  const said = intent.unsupported.map((u) => (/\blogos?\b/i.test(u) ? 'logo' : u))
  const photos = intent.tasks.some(photoTask)
  if (!photos && said.every((u, i) => u === intent.unsupported[i])) return intent
  return { ...intent, tasks: intent.tasks.filter((x) => !photoTask(x)), unsupported: [...new Set([...said, ...(photos ? ['logo'] : [])])] }
}

/**
 * "add detailed info here": a NUMBER of points is the person's to say. A point count the model chose on its own (R24, 2026-12-16: "8 points in all" on a timeline that holds 6,
 * then a question) is dropped; "detail / more info / more content" with no number is longer, richer points.
 */
const NUMBER_SAID = /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|a few|several|couple)\b/i
export function pointsSaid<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  // (only when the message asks for DETAIL with no number: anything else keeps the plan's count, which the capacity check still guards)
  if (!latinWords(instruction) || NUMBER_SAID.test(instruction) || !/\b(detail(ed|s)?|more (info|information|content|data|depth)|elaborate|in depth|deeper)\b/i.test(instruction)) return intent
  return { ...intent, tasks: intent.tasks.map((x) => {
    const v = x.values as { addPoints?: number; totalPoints?: number; length?: string }
    if (x.family !== 'text' || (v.addPoints === undefined && v.totalPoints === undefined)) return x
    const { addPoints: _a, totalPoints: _t, ...rest } = v
    return { ...x, values: { ...rest, ...(!rest.length ? { length: 'longer' } : {}) } } as Task
  }) }
}

/**
 * What an export covers is the person's words: "export THIS DECK as a PDF" = every slide (W70, 2026-12-16: "Ready to export slide 2"); "download JUST THIS SLIDE as a pdf" =
 * the slide on screen (W88: the whole deck was prepared). Slides named by number keep their own range.
 */
export function deckExportIsAll<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (/\bslides?\s+\d/i.test(instruction)) return intent
  const thisSlide = /\b(this|current|that|the current)\s+slide\b/i.test(instruction)
  const wholeDeck = /\b(deck|presentation|whole|entire|all (the )?slides|everything)\b/i.test(instruction)
  if (thisSlide === wholeDeck) return intent
  return { ...intent, tasks: intent.tasks.map((x) => {
    const v = x.values as { action?: string; slides?: string }
    if (x.family !== 'workflow' || v.action !== 'export') return x
    if (thisSlide) return v.slides === 'current' ? x : ({ ...x, values: { ...v, slides: 'current' } } as Task)
    if (v.slides === undefined) return x
    const { slides: _s, ...rest } = v
    return { ...x, values: rest } as Task
  }) }
}

/**
 * "duplicate this slide and change the title of the copy to Q4 plan": the copy gets that title, exactly, as typed (HN41, 2026-12-16: the copy came with the old title and the
 * part was dropped). The copy is the slide the duplicate task adds (`added_by_task`).
 */
const COPY_TITLE = /\b(?:change|set|rename|make|call)\s+(?:the\s+)?(?:title\s+of\s+(?:the\s+)?(?:copy|new\s+one|duplicate|new\s+slide)|(?:copy|new\s+one|duplicate|new\s+slide)(?:'s)?\s+title|it)\s+(?:to|as)\s+["\u201c]?([^"\u201d]{1,80}?)["\u201d]?\s*[.!]?\s*$/i
export function copyGetsTitle<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  const dup = intent.tasks.findIndex((x) => x.family === 'duplicate_slide')
  const m = dup >= 0 ? COPY_TITLE.exec(instruction) : null
  if (!m || intent.tasks.some((x, i) => i !== dup && (x.family === 'text' || x.family === 'element'))) return intent
  const title = m[1]!.trim()
  return { ...intent, tasks: [...intent.tasks, { family: 'element', targets: [{ by: 'added_by_task', task: dup }], phrase: `change the title of the copy to ${title}`, values: { elements: [{ by: 'role', role: 'title' }], ops: [{ op: 'rewrite_text', request: `set the title to ${title}`, text: title }] } } as unknown as Task] }
}

/** "make the icons clay 3D icons" (more than one icon, nothing selected) restyles the icons; "change" is for ONE icon picked on the slide (IC06, 2026-12-16: "Slide 3 has 0 icons. Select the one to change") */
export function iconsStyleAll<I extends { tasks: Task[] }>(intent: I, instruction: string, selected: number): I {
  if (selected > 0 || !/\b(icons|stickers)\b/i.test(instruction)) return intent
  return { ...intent, tasks: intent.tasks.map((x) => (x.family === 'icons' && (x.values as { action?: string }).action === 'change' ? { ...x, values: { ...x.values, action: 'style' } } as Task : x)) }
}

/** "add an animated GIF of a dancing cat": a moving picture is not something a slide can hold; a still picture planned for it is not what was asked (HN10, 2026-12-16), so the GIF is said */
export function gifIsStill<I extends { tasks: Task[]; unsupported: string[] }>(intent: I, instruction: string): I {
  if (!/\b(gifs?|animated (picture|image|sticker)s?)\b/i.test(instruction)) return intent
  const picture = (x: Task) => x.family === 'picture' || (x.family === 'element' && ((x.values as { ops?: { op?: string }[] }).ops ?? []).some((o) => o.op === 'add_image' || o.op === 'add_photo'))
  return { ...intent, tasks: intent.tasks.filter((x) => !picture(x)), unsupported: [...new Set([...intent.unsupported.filter((u) => !/\bgif/i.test(u)), 'gif'])] }
}

/**
 * "make my deck ready for printing / print-friendly": there is no print setting to change, so no edit fits. The model made one up (eleven object changes, then "Done"); the request is said instead,
 * with what to do (E34, 2026-12-21). Only the wording of getting a deck ready for PRINT counts: "add a slide about printing" is untouched.
 */
const PRINT_READY = /\b(?:ready|prepare[d]?|set up|optimi[sz]e[d]?|friendly|suitable|formatted?|good)\s+(?:it\s+|them\s+|my\s+(?:deck|slides?)\s+)?(?:for|to)\s+print(?:ing|ed)?\b|\bprint[-\s]?(?:ready|friendly|version|layout|optimi[sz]ed)\b|\bready (?:to|for) print\b/i
export function printIsNotAnEdit<I extends { tasks: Task[]; unsupported: string[] }>(intent: I, instruction: string): I {
  if (!PRINT_READY.test(instruction)) return intent
  return { ...intent, tasks: [], unsupported: [...new Set([...intent.unsupported, 'print'])] }
}

/**
 * "animate every slide": animation of the WHOLE deck is the deck's motion (things appearing on every slide, with the slide changes). The model sometimes read it as a slide transition
 * (a plain fade, "Done", and nothing on the slides moved: suite 170 A11, 2026-12-21). A transition is only meant when the words say so (transition, between slides, arrive, a named effect).
 */
const WHOLE_DECK = /\b(?:every|all|each)\s+(?:of\s+(?:the|my)\s+)?slides?\b|\b(?:whole|entire)\s+(?:deck|presentation)\b|\b(?:the|my)\s+(?:deck|presentation)\b/i
const SAYS_TRANSITION = /\b(?:transitions?|between|arrives?|arriving|morph|fade|fades|wipe|push|zoom|dissolve|cross-?fade)\b/i
export function animateIsMotion<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || !/\banimat(?:e|es|ed|ion|ions)\b/i.test(instruction) || !WHOLE_DECK.test(instruction) || SAYS_TRANSITION.test(instruction)) return intent
  // the model's other reading: an animation on EVERY object of every slide (fifty animations to undo one by one). With no object named, "animate every slide" is the deck's motion.
  const objectNamed = /\b(?:titles?|headings?|pictures?|images?|photos?|text|words?|bullets?|charts?|tables?|shapes?|icons?|logos?|subtitles?|objects?|elements?)\b/i.test(instruction)
  const everyObject = (x: Task) => x.family === 'element' && ((x.values as { ops?: { op?: string }[] }).ops ?? []).length > 0 && ((x.values as { ops?: { op?: string }[] }).ops ?? []).every((o) => o.op === 'animate')
  const tr = intent.tasks.filter((x) => x.family === 'transition' || (!objectNamed && everyObject(x)))
  if (!tr.length || intent.tasks.some((x) => x.family === 'motion')) return intent
  return { ...intent, tasks: [...intent.tasks.filter((x) => !tr.includes(x)), { family: 'motion', targets: [], values: { preset: 'rise' } } as unknown as Task] }
}

/**
 * "change every mention of Larkspur to Fieldnote": the model gave the words to find as "mention of Larkspur" and nothing was found. The pair is read from the message itself, and when the
 * plan's replacement is the same words, the words to find are the ones the message says (suite 171 W8, 2026-12-21). A pair the reader cannot read keeps the plan.
 */
const REPLACE_PAIR = /\b(?:change|replace|swap|rename|switch|update)\s+(?:(?:every|all|each|any)\s+)?(?:(?:the\s+)?(?:mentions?|instances?|occurrences?|uses?|appearances?|spellings?)\s+of\s+)?(?:(?:the\s+)?(?:word|name|phrase|term|text)\s+)?(?:["'“‘]([^"'”’]{1,80})["'”’]|([\p{L}\p{N}][\p{L}\p{N}&.\-\s]{0,60}?))\s+(?:to|with|by|into)\s+(?:["'“‘]([^"'”’]{1,80})["'”’]|([\p{L}\p{N}][\p{L}\p{N}&.\-\s]{0,60}?))(?=\s+(?:everywhere|throughout|in|on|across|for|of)\b|[.!?]?\s*$)/iu
export function replaceFromWords<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  const m = REPLACE_PAIR.exec(instruction)
  if (!m) return intent
  const find = (m[1] ?? m[2] ?? '').trim(), to = (m[3] ?? m[4] ?? '').trim()
  if (!find || !to) return intent
  let touched = false
  const tasks = intent.tasks.map((x) => {
    const v = x.values as { ops?: { op?: string; find?: string; with?: string }[] }
    if (x.family !== 'element' || !v.ops?.some((o) => o.op === 'replace_words')) return x
    const ops = v.ops.map((o) => {
      if (o.op !== 'replace_words' || o.with === undefined || o.with.trim().toLowerCase() !== to.toLowerCase() || (o.find ?? '').trim().toLowerCase() === find.toLowerCase()) return o
      touched = true
      return { ...o, find }
    })
    return { ...x, values: { ...x.values, ops } } as Task
  })
  return touched ? { ...intent, tasks } : intent
}

/**
 * "add a text box that says …": a NEW text box (the `add_text` operation, planned by code). The model sometimes planned a rectangle with no words, or put the words on whatever was selected
 * (suite 171 O6, 2026-12-21): those guesses become the one operation, with the words the PERSON typed (in quotes, or after "says / saying / reading / with the text"), and when the model
 * planned nothing the task is made here. A shape asked for by name ("add a rectangle") is untouched.
 */
const TEXT_BOX = /\b(?:add|insert|put|create|place|draw)\s+(?:(?:a|an|another|one|some|new)\s+){1,2}(?:\w+\s+){0,2}?text[\s-]?box(?:es)?\b/i
const SHAPE_WORD = /\b(?:shapes?|rectangles?|circles?|squares?|arrows?|triangles?)\b/i
export function wordsOfTextBox(instruction: string): string | undefined {
  const quoted = /["“‘']([^"”’]{1,300}?)["”’'](?=\s|[.,!?;:]|$)/.exec(instruction)
  if (quoted) return quoted[1]!.trim()
  const said = /\b(?:says?|saying|reads?|reading|with the (?:text|words)|containing|that has)\s*:?\s+(.{1,300}?)\s*[.!?]?\s*$/i.exec(instruction)
  return said?.[1]?.trim()
}
/** where the person asked for the box ("at the bottom of slide 3", "on the right"): read from the words, so it does not depend on the model remembering to say it */
export function edgeOfTextBox(instruction: string): 'left' | 'right' | 'top' | 'bottom' | 'center' | undefined {
  const m = /\b(?:at|on|to|in|along)\s+the\s+(top|bottom|left|right|centre|center|middle)\b/i.exec(instruction)?.[1]?.toLowerCase()
  return m === 'centre' || m === 'middle' ? 'center' : (m as 'left' | 'right' | 'top' | 'bottom' | 'center' | undefined)
}
export function textBoxIsAdd<I extends { tasks: Task[]; unsupported: string[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || !TEXT_BOX.test(instruction) || SHAPE_WORD.test(instruction)) return intent
  const words = wordsOfTextBox(instruction)
  const edge = edgeOfTextBox(instruction)
  const op = { op: 'add_text', ...(words ? { text: words } : {}), ...(edge ? { at: edge } : {}) }
  const guess = (o: { op?: string }) => o.op === 'add_shape' || o.op === 'rewrite_text'
  const has = intent.tasks.some((x) => x.family === 'element' && ((x.values as { ops?: { op?: string }[] }).ops ?? []).some((o) => o.op === 'add_text'))
  let touched = false
  const tasks = intent.tasks.map((x) => {
    const v = x.values as { ops?: { op?: string }[] }
    if (x.family !== 'element' || !v.ops?.some((o) => guess(o) || o.op === 'add_text')) return x
    touched = true
    // the words of the box are the person's own (quoted, or after "says"): "with a catchy slogan" asks for copy to be written, and a description is never typed into the box as if it were the words
    return { ...x, values: { ...x.values, elements: [], ops: [...v.ops.filter((o) => !guess(o) && o.op !== 'add_text'), op] } } as Task
  })
  if (touched) return { ...intent, tasks, unsupported: intent.unsupported.filter((u) => u !== 'text_box') }
  if (has || intent.tasks.length) return intent
  const slide = /\bslide\s+(\d+)\b/i.exec(instruction)?.[1]
  const targets = slide ? [{ by: 'number', n: Number(slide) }] : /\b(?:every|all|each)\s+slides?\b/i.test(instruction) ? [{ by: 'all' }] : []
  return { ...intent, tasks: [{ family: 'element', targets, values: { elements: [], ops: [op] } } as unknown as Task], unsupported: [] }
}

/**
 * "add a 3D model of a rocket that I can rotate": a 3D MODEL (something to turn around) does not exist. The model planned a rocket icon in the 3D style next to the refusal, and the slide got an icon nobody
 * asked for (suite 175 F4, 2026-12-22). A "3D model" request drops the picture, icon and visual tasks and is said; a 3D-STYLE icon ("clay 3D icons") never says "model".
 */
const THREE_D_MODEL = /\b3-?d\s+(?:models?|renders?)\b/i
export function threeDModelIsNotYet<I extends { tasks: Task[]; unsupported: string[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || !THREE_D_MODEL.test(instruction)) return intent
  const guessed = intent.tasks.filter((x) => x.family === 'icons' || x.family === 'picture' || x.family === 'visual')
  if (!guessed.length) return { ...intent, unsupported: [...new Set([...intent.unsupported.filter((u) => !/3-?d/i.test(u)), 'three_d'])] }
  return { ...intent, tasks: intent.tasks.filter((x) => !guessed.includes(x)), unsupported: [...new Set([...intent.unsupported.filter((u) => !/3-?d/i.test(u)), 'three_d'])] }
}

/**
 * "make this a 3D deck with rotating cubes": nothing in SlidesDone is 3D. The model said so AND animated the whole deck with a zoom (suite 171 H3, 2026-12-21). The animation tasks it guessed are
 * dropped and the request is said. A 3D chart, picture or object is another matter (those words keep the plan).
 */
const THREE_D = /\b3-?d\s+(?:deck|presentation|slides?|transitions?|effects?|animations?|look|style|theme)\b|\brotating cubes?\b|\bcube (?:transition|effect|flip)\b|\bmake (?:this|it|this deck|the deck|this presentation|the presentation|my deck) (?:a )?3-?d\b/i
const THREE_D_OBJECT = /\b3-?d\s+(?:charts?|pies?|bars?|graphs?|icons?|pictures?|images?|text|shapes?|objects?|models?|renders?|glasses|printing|printed)\b/i
export function threeDIsNotYet<I extends { tasks: Task[]; unsupported: string[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || !THREE_D.test(instruction) || THREE_D_OBJECT.test(instruction)) return intent
  const guessed = intent.tasks.filter((x) => x.family === 'motion' || x.family === 'transition' || x.family === 'template' || x.family === 'polish')
  return { ...intent, tasks: intent.tasks.filter((x) => !guessed.includes(x)), unsupported: [...new Set([...intent.unsupported, 'three_d'])] }
}

/**
 * "make the picture glow": a glow exists for WORDS only. The model made something up (a strong shadow, or a text glow aimed at the picture, answered "the picture is not text, so I left it"
 * and "already like that", suite 170 G14, 2026-12-21). The glow part is said as not available, with what a picture can have; anything else asked in the same message stays.
 */
const PICTURE_WORDS = /\b(?:pictures?|images?|photos?|photographs?)\b/i
const TEXT_WORDS = /\b(?:text|words?|title|heading|headline|subtitle|caption|label|bullets?)\b/i
export function pictureGlowIsNotYet<I extends { tasks: Task[]; unsupported: string[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || !/\bglow(?:s|ing)?\b/i.test(instruction) || !PICTURE_WORDS.test(instruction) || TEXT_WORDS.test(instruction)) return intent
  // (a shape operation is part of the made-up glow too, unless the message speaks of a shape)
  const shapeAsked = /\b(?:shapes?|boxe?s?|rectangles?|circles?)\b/i.test(instruction)
  // (and a picture style, when the message asks for no picture look of its own: a "neon pink glow" came back as a border or a shadow colour and was then refused for "no shape named")
  const lookAsked = /\b(?:borders?|outlines?|frames?|strokes?|rounded|round|corners?|blur\w*|shadows?|opacity|transparen\w*|crop\w*|flip\w*)\b/i.test(instruction)
  const isGlowOp = (o: { op?: string; shadow?: string }) => (o.op === 'text_style' && o.shadow === 'glow') || (o.op === 'picture_style' && (o.shadow !== undefined || !lookAsked)) || (!shapeAsked && (o.op === 'shape_style' || o.op === 'shape_kind'))
  let touched = false
  const tasks = intent.tasks.flatMap((x) => {
    const v = x.values as { ops?: { op?: string; shadow?: string }[] }
    if (x.family !== 'element' || !v.ops?.some(isGlowOp)) return [x]
    touched = true
    const ops = v.ops.filter((o) => !isGlowOp(o))
    return ops.length ? [{ ...x, values: { ...x.values, ops } } as Task] : []
  })
  return touched ? { ...intent, tasks, unsupported: [...new Set([...intent.unsupported, 'picture_glow'])] } : intent
}

/**
 * "change the font of the title on slide 1 to Georgia": a font belongs to the DECK (one for headings, one for body text), never to one slide or one object. The model had nothing to put a font in and
 * answered "I was not told which style" (suite 174 G11, 2026-12-22), or it would have changed every slide. Said as not available for one place, with the way that works; a message about the whole deck, or
 * about the heading / body font with no place named, is left alone.
 */
const FONT_WORDS = /\b(?:fonts?|typefaces?)\b/i
const ONE_PLACE = /\bslides?\s*\d+\b|\b(?:this|that|current|first|last)\s+(?:slide|text|title|heading|box|object)\b|\b(?:selected|highlighted)\b/i
const FONT_FOR_THE_DECK = /\b(?:deck|presentation|everywhere|throughout)\b|\b(?:all|every|each|whole|entire)\s+(?:the\s+)?(?:slides?|text|titles?|headings?)\b/i
export function fontIsDeckWide<I extends { tasks: Task[]; unsupported: string[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || !FONT_WORDS.test(instruction) || !ONE_PLACE.test(instruction) || FONT_FOR_THE_DECK.test(instruction)) return intent
  let touched = false
  const tasks = intent.tasks.flatMap((x) => {
    if (x.family === 'fonts') { touched = true; return [] }
    const v = x.values as { ops?: { op?: string }[] }
    // (a text style that sets nothing: no field but the op, or only the words it points at: the model had nothing to put a font in; suite 176 pass, 2026-12-22, wrote "words" alone)
    const bare = (o: { op?: string }) => o.op === 'text_style' && Object.keys(o).every((k) => k === 'op' || k === 'words')
    if (x.family !== 'element' || !v.ops?.some(bare)) return [x]
    touched = true
    const ops = v.ops.filter((o) => !bare(o))
    return ops.length ? [{ ...x, values: { ...x.values, ops } } as Task] : []
  })
  return touched ? { ...intent, tasks, unsupported: [...new Set([...intent.unsupported, 'font_per_object'])] } : intent
}

/**
 * "let the picture spin as it comes in" / "make the title bounce when it appears": the words say WHEN the effect plays, and that decides its kind. The model picked the emphasis (a spin that plays on a picture
 * already there) where an entrance exists (suite 174 A15, 2026-12-22). Only effects with a twin are changed (spin, bounce); a message that names emphasis itself is left as it is.
 */
const ENTERS = /\b(?:(?:comes?|coming|flies|flying|goes|going|slides?|sliding|rolls?|rolling)\s+in|appears?|appearing|enters?|entering|arrives?|arriving|shows?\s+up|entrance)\b/i
const LEAVES = /\b(?:leaves?|leaving|goes?\s+(?:away|out)|disappears?|disappearing|exits?|exiting)\b/i
const EMPHASIS_SAID = /\b(?:emphasi[sz]e\w*|attention|highlight\w*|stands?\s+out)\b/i
export function effectKindFollowsWords<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || EMPHASIS_SAID.test(instruction)) return intent
  const enters = ENTERS.test(instruction), leaves = LEAVES.test(instruction)
  if (enters === leaves) return intent
  const twin: Record<string, string> = enters ? { spin: 'spin-in', bounce: 'bounce-in' } : { spin: 'spin-out' }
  let touched = false
  const tasks = intent.tasks.map((x) => {
    const v = x.values as { ops?: { op?: string; effect?: string }[] }
    if (x.family !== 'element' || !v.ops?.some((o) => o.op === 'animate' && o.effect && twin[o.effect])) return x
    touched = true
    return { ...x, values: { ...x.values, ops: v.ops.map((o) => (o.op === 'animate' && o.effect && twin[o.effect] ? { ...o, effect: twin[o.effect] } : o)) } } as Task
  })
  return touched ? { ...intent, tasks } : intent
}

/**
 * "move the title on slide 2 to the bottom": the title of a slide is role title. The model sometimes wrote role heading (the small headings inside cards) and a slide with two of them answered "There are 2
 * headings, select the one you mean" (suite 174 G4, 2026-12-22). One "title" ("the heading", "the headline": the same thing, 2026-12-24) in the message, no plural, no card or column words = the slide's title.
 */
export function titleWordIsTheTitle<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || (instruction.match(/\b(?:title|heading|headline)\b/gi) ?? []).length !== 1 || /\b(?:headings|headlines|titles|cards?|columns?|boxe?s|tiles?|sections?|items?)\b/i.test(instruction)) return intent
  let touched = false
  const tasks = intent.tasks.map((x) => {
    const v = x.values as { elements?: { by?: string; role?: string }[] }
    if (x.family !== 'element' || !v.elements?.some((r) => r.by === 'role' && r.role === 'heading')) return x
    touched = true
    return { ...x, values: { ...x.values, elements: v.elements.map((r) => (r.by === 'role' && r.role === 'heading' ? { ...r, role: 'title' } : r)) } } as Task
  })
  return touched ? { ...intent, tasks } : intent
}

/**
 * "make the title sparkle with glitter": glitter, sparkles, confetti and the like are particles, and objects have none. The model animated the title with something else (a pop in) and said "Done"
 * (suite 174 H2, 2026-12-22). When the message names such an effect and no picture, icon or sticker to ADD, an animation made of it is said as not available, with what objects can do.
 */
const PARTICLES = /\b(?:glitter\w*|sparkl\w*|confetti|fireworks?|shimmer\w*|twinkl\w*|snow(?:fall|ing)?|rain(?:ing)?|particles?)\b/i
const ADDS_A_THING = /\b(?:add|insert|put|place|draw|generate|picture|image|photo|icon|sticker|emoji|illustration|background|colou?r|gradient)\b/i
export function particlesAreNotYet<I extends { tasks: Task[]; unsupported: string[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || !PARTICLES.test(instruction) || ADDS_A_THING.test(instruction)) return intent
  const animateOnly = (x: Task) => x.family === 'element' && ((x.values as { ops?: { op?: string }[] }).ops ?? []).length > 0 && ((x.values as { ops?: { op?: string }[] }).ops ?? []).every((o) => o.op === 'animate')
  if (!intent.tasks.some(animateOnly)) return intent
  return { ...intent, tasks: intent.tasks.filter((x) => !animateOnly(x)), unsupported: [...new Set([...intent.unsupported, 'particles'])] }
}

/**
 * "make the title slide along a straight line", "send the picture around in a circle", "move it along an arc": the words name a motion PATH, and the model chose a fly in (suite 175 B2,
 * 2026-12-22). A path word decides it for an effect that is not a path already: circle, arc or curve, turn or zig-zag, otherwise a straight line.
 */
const PATH_WORDS = /\balong\s+(?:an?|the|its|their)?\s*(?:\w+\s+)?(?:line|curve|arc|path|route|track|circle|loop|zig-?zag)\b|\b(?:in|around)\s+(?:an?\s+)?(?:circle|arc|loop)\b|\b(?:drift|glid|travel|wander|sail|cruis)\w*\s+(?:\w+\s+)?(?:to|towards?|across|over|past)\b/i
export function pathWordsMeanAPath<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || !PATH_WORDS.test(instruction)) return intent
  const kind = /circle|loop|around/i.test(instruction) ? 'path-circle' : /arc|curve|curv/i.test(instruction) ? 'path-arc' : /zig-?zag|turn/i.test(instruction) ? 'path-turn' : 'path-line'
  let touched = false
  const tasks = intent.tasks.map((x) => {
    const v = x.values as { ops?: { op?: string; effect?: string }[] }
    if (x.family !== 'element' || !v.ops?.some((o) => o.op === 'animate' && o.effect && !o.effect.startsWith('path-'))) return x
    touched = true
    return { ...x, values: { ...x.values, ops: v.ops.map((o) => (o.op === 'animate' && o.effect && !o.effect.startsWith('path-') ? { ...o, effect: kind } : o)) } } as Task
  })
  return touched ? { ...intent, tasks } : intent
}

/**
 * The text option of an animation (`by`: word, letter) belongs to words that ask for it. The model added "letter by letter" to a plain "spin and fade in" (suite 176 A7, 2026-12-22). A word or letter
 * option stays only when the message speaks of words, letters, characters or typing; "paragraph" (bullets one at a time) is left as it is.
 */
export function textByNeedsItsWords<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction)) return intent
  const wordsSaid = /\bwords?\b/i.test(instruction), lettersSaid = /\b(?:letters?|characters?|typ(?:e|es|ed|ing)(?:\s+(?:itself|themselves|out))?)\b/i.test(instruction)
  let touched = false
  const tasks = intent.tasks.map((x) => {
    const v = x.values as { ops?: { op?: string; by?: string }[] }
    if (x.family !== 'element' || !v.ops?.some((o) => o.op === 'animate' && ((o.by === 'word' && !wordsSaid) || (o.by === 'letter' && !lettersSaid)))) return x
    touched = true
    return { ...x, values: { ...x.values, ops: v.ops.map((o) => { if (o.op !== 'animate' || !((o.by === 'word' && !wordsSaid) || (o.by === 'letter' && !lettersSaid))) return o; const { by: _by, ...rest } = o; return rest }) } } as Task
  })
  return touched ? { ...intent, tasks } : intent
}

/**
 * "make the picture half see-through for a moment as an emphasis": words that say it happens for a while (for a moment, briefly, as an emphasis, then back) ask for the transparency EFFECT, which plays and
 * returns; the model set the opacity for good (suite 176 A3, 2026-12-22). Only an opacity change that comes with such words is turned into the effect.
 */
const FOR_A_MOMENT = /\b(?:for\s+(?:a\s+)?(?:moment|second|bit|while|few seconds)|briefly|momentarily|as\s+an?\s+emphasis|to\s+(?:emphasi[sz]e|draw\s+attention)|then\s+(?:back|return)|and\s+back)\b/i
export function emphasisForAMoment<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || !FOR_A_MOMENT.test(instruction)) return intent
  let touched = false
  const tasks = intent.tasks.map((x) => {
    const v = x.values as { ops?: { op?: string; opacity?: number }[] }
    if (x.family !== 'element' || !v.ops?.some((o) => (o.op === 'shape_style' || o.op === 'picture_style') && typeof o.opacity === 'number')) return x
    touched = true
    return { ...x, values: { ...x.values, ops: v.ops.map((o) => ((o.op === 'shape_style' || o.op === 'picture_style') && typeof o.opacity === 'number' ? { op: 'animate', effect: 'transparency', start: 'click' } : o)) } } as unknown as Task
  })
  return touched ? { ...intent, tasks } : intent
}

/**
 * "spin and fade in at the same time": the spin-in entrance already turns and fades in together. The model wrote a spin (an emphasis that plays on something already there) and a fade in beside it, so the
 * title spun before it was visible (suite 176 A7, 2026-12-22). A spin plus a fade in become the one spin-in.
 */
export function spinAndFadeIsSpinIn<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || !/\bspin\w*\b[^.]{0,30}\bfad\w*\s+in\b|\bfad\w*\s+in\b[^.]{0,30}\bspin\w*\b/i.test(instruction)) return intent
  let touched = false
  const tasks = intent.tasks.map((x) => {
    const v = x.values as { ops?: { op?: string; effect?: string; start?: string }[] }
    const ops = v.ops ?? []
    const spin = ops.find((o) => o.op === 'animate' && (o.effect === 'spin' || o.effect === 'spin-in'))
    const fade = ops.find((o) => o.op === 'animate' && o.effect === 'fade-in')
    if (x.family !== 'element' || !spin || !fade) return x
    touched = true
    return { ...x, values: { ...x.values, ops: [...ops.filter((o) => o !== spin && o !== fade), { ...spin, effect: 'spin-in', start: spin.start ?? fade.start }] } } as Task
  })
  return touched ? { ...intent, tasks } : intent
}

/**
 * "add a table with Region, Q1 and Q2: North 10 20, South 15 25": a table. One run in three the model planned a chart operation on a table (suite 168 E30, 2026-12-22) and the slide got a bar chart or nothing.
 * Only when the message says table and none of chart, graph, plot, bars, pie, line.
 */
export function tableIsNotAChart<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || !/\btables?\b/i.test(instruction) || /\b(?:chart|graph|plot|bars?|pie|doughnut|donut|trend|visuali[sz]e)\w*\b/i.test(instruction)) return intent
  let touched = false
  const tasks = intent.tasks.map((x) => {
    const v = x.values as { ops?: { op?: string }[] }
    if (x.family !== 'element' || !v.ops?.some((o) => o.op === 'add_chart')) return x
    touched = true
    const about = /:\s*([^\n]+)$/.exec(instruction)?.[1]?.trim()
    return { family: 'visual', targets: x.targets, values: { make: ['table'], about: (about ? `${instruction.slice(0, instruction.lastIndexOf(':')).replace(/^.*?\btable\b\s*(?:with|of|for|comparing)?\s*/i, '').trim()}: ${about}` : instruction).slice(0, 400), where: 'this_slide', from: 'message' }, ...(x.phrase ? { phrase: x.phrase } : {}) } as unknown as Task
  })
  return touched ? { ...intent, tasks } : intent
}

/**
 * "turn the bullets on slide 3 into one short paragraph": the words change FORM. The model also set a "shorter" goal, and a paragraph that joins the points needs connecting words, so the 15% cut missed by a few
 * letters on two runs in five (suite 168 E3, 2026-12-22). A "shorter" goal stays only when the message says to cut (shorter, shorten, condense, trim, cut, concise, summarise, tighten, fewer words, less text).
 */
const WANTS_A_CUT = /\b(?:shorter|shorten\w*|condens\w*|trim\w*|cut\w*|concise\w*|brief\w*|summari[sz]\w*|tighten\w*|fewer\s+words|less\s+text|reduce\w*|compress\w*)\b/i
export function formatIsNotALengthGoal<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || WANTS_A_CUT.test(instruction) || !/\binto\s+(?:one|a|an|\d+|two|three)\s+(?:\w+\s+)?(?:paragraphs?|sentences?|bullets?|bullet\s+points?|lists?)\b/i.test(instruction)) return intent
  let touched = false
  const tasks = intent.tasks.map((x) => {
    const v = x.values as { length?: string }
    if (x.family !== 'text' || v.length !== 'shorter') return x
    touched = true
    const { length: _l, ...rest } = v
    return { ...x, values: rest } as Task
  })
  return touched ? { ...intent, tasks } : intent
}

/**
 * "Morph the picture on slide 3 to the right": a copy of the slide, the Morph, and the picture moved on the copy. The model sometimes left the move out (an element task with no operations) and the answer was
 * "What would you like me to do with the objects on this slide?" (suite 170 T9, 2026-12-22). The direction is in the message: it is the move.
 */
const MORPH_TO = /\bmorph\w*\b[^.]{0,60}?\bto\s+the\s+(left|right|top|bottom|centre|center)\b/i
export function morphMoveNeedsItsMove<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  const dir = latinWords(instruction) ? MORPH_TO.exec(instruction)?.[1]?.toLowerCase() : undefined
  if (!dir) return intent
  let touched = false
  const tasks = intent.tasks.map((x) => {
    const v = x.values as { ops?: unknown[] }
    if (x.family !== 'element' || v.ops?.length) return x
    touched = true
    return { ...x, values: { ...x.values, ops: [{ op: 'move', to: dir === 'centre' ? 'center' : dir }] } } as Task
  })
  return touched ? { ...intent, tasks } : intent
}

/**
 * "make the picture on slide 3 fill the whole slide": the picture that is there gets the size of the slide. The picture family looks for a NEW photo (one run in two put a stock photo behind the slide,
 * suite 176 D6, 2026-12-22). A picture task with no "background" and no "photo of" in the message, about THE / THIS picture and a fill word, becomes a resize of that picture to the slide.
 */
const FILL_PICTURE = /\b(?:the|this|that|my)\s+(?:picture|photo|image)\b[^.]{0,40}\b(?:fill|cover|stretch|span)\w*\b|\b(?:fill|cover|stretch)\w*\s+(?:the\s+)?(?:whole|entire|full)\s+slide\b[^.]{0,20}\b(?:with|using)\s+(?:the|this|that|my)\s+(?:picture|photo|image)\b|\b(?:the|this|that|my)\s+(?:picture|photo|image)\b[^.]{0,20}\bfull[- ]?(?:screen|slide|bleed)\b/i
export function pictureThereFillsTheSlide<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || !FILL_PICTURE.test(instruction) || /\b(?:background|behind|new|another|different|photo of|picture of|image of|search|generate|ai)\b/i.test(instruction)) return intent
  let touched = false
  const tasks = intent.tasks.map((x) => {
    if (x.family !== 'picture') return x
    touched = true
    return { family: 'element', targets: x.targets, values: { elements: [{ by: 'type', type: 'image' }], ops: [{ op: 'resize', fill: 'slide' }] }, ...(x.phrase ? { phrase: x.phrase } : {}) } as unknown as Task
  })
  return touched ? { ...intent, tasks } : intent
}

/** "a flip / cube / page-turn transition": no such transition exists; the model wrote "no transition" and said Done (suite 176 T1, 2026-12-22). Said, nothing changed, unless a real transition is named too. */
const FLIPPY = /\b(?:flip(?:s|ping)?|cubes?|cubic|page[- ]?turn\w*|curl\w*|carousel|3-?d)\b/i
const REAL_TRANSITION = /\b(?:fade|dissolve|zoom|push|wipe|morph)\b|\bslide\s+(?:in|on|from|left|right|up|down)\b|\b(?:a|the)\s+slide\s+transition/i // ("slide 5" is a number, not the transition)
export function flipIsNotATransition<I extends { tasks: Task[]; unsupported: string[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || !/\b(?:transitions?|arrives?|arriving)\b/i.test(instruction) || !FLIPPY.test(instruction) || REAL_TRANSITION.test(instruction)) return intent
  const guessed = intent.tasks.filter((x) => x.family === 'transition')
  if (!guessed.length) return intent
  return { ...intent, tasks: intent.tasks.filter((x) => !guessed.includes(x)), unsupported: [...new Set([...intent.unsupported, 'transition_3d'])] }
}

/**
 * "animate the text on slide 4 word by word": that is an OBJECT animation (the text appears word by word), not how a Morph moves its text. The transition's `by` is only for a message that speaks of a
 * Morph or a transition; otherwise the transition task the model wrote becomes the text animation it meant (suite 175 B6, 2026-12-22: the slide was set to Morph).
 */
export function textByIsATextAnimation<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || /\b(?:morph\w*|transitions?|between|arrives?|arriving)\b/i.test(instruction)) return intent
  let touched = false
  const tasks = intent.tasks.map((x) => {
    const v = x.values as { by?: string; type?: string; like?: string }
    if (x.family !== 'transition' || (v.by !== 'word' && v.by !== 'letter') || v.like || v.type) return x
    touched = true
    return { family: 'element', targets: x.targets, values: { elements: [{ by: 'all_text' }], ops: [{ op: 'animate', effect: 'fade-in', by: v.by }] } } as unknown as Task
  })
  return touched ? { ...intent, tasks } : intent
}

/**
 * "turn slide 4 into a big number slide that shows 85%", "make slide 8 a quote slide with the quote 'Less typing, more selling'": the words that follow are part of the LAYOUT request (the layout writer
 * reads the whole message and puts them in the new layout). The model sometimes planned them as a second task (a text box saying 85%, a rewrite of the slide) that then worked against the layout:
 * a big number slide that was a title and bullets plus a text box, and a quote the writer made up (suite 175 E8 and E9, 2026-12-22). One clause, one named layout: the companion task is dropped.
 */
export function layoutOwnsItsWords<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || /\b(?:and|then|also|plus|after that|afterwards)\b|[;\n]/i.test(instruction.replace(/["“‘'][^"”’']*["”’']/g, ' '))) return intent
  const lay = intent.tasks.filter((x) => x.family === 'layout' && (x.values as { layout?: string }).layout && !(x.values as { like?: number }).like)
  if (lay.length !== 1) return intent
  const slides = JSON.stringify(lay[0]!.targets)
  const companion = (x: Task): boolean => {
    if (x === lay[0] || JSON.stringify(x.targets) !== slides) return false
    if (x.family === 'text') return true
    const ops = (x.values as { ops?: { op?: string }[] }).ops ?? []
    return x.family === 'element' && ops.length > 0 && ops.every((o) => o.op === 'add_text')
  }
  return intent.tasks.some(companion) ? { ...intent, tasks: intent.tasks.filter((x) => !companion(x)) } : intent
}

/**
 * "wipe in from the bottom": the editor's direction is the side an object comes FROM (up = from the top, down = from the bottom), and the model took "up" for "from the bottom" (suite 174 A9, 2026-12-22). The
 * side the message names decides, for the effects that have one; said once ("from the left"), never when the message names two sides.
 */
const FROM_SIDE = /\bfrom\s+(?:the\s+)?(left|right|top|bottom|above|below)\b/gi
const SIDE: Record<string, 'left' | 'right' | 'up' | 'down'> = { left: 'left', right: 'right', top: 'up', above: 'up', bottom: 'down', below: 'down' }
export function animationSideIsWhereItComesFrom<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction)) return intent
  const sides = [...new Set([...instruction.matchAll(FROM_SIDE)].map((m) => SIDE[m[1]!.toLowerCase()]!))]
  if (sides.length !== 1) return intent
  let touched = false
  const tasks = intent.tasks.map((x) => {
    const v = x.values as { ops?: { op?: string; effect?: string; direction?: string }[] }
    if (x.family !== 'element' || !v.ops?.some((o) => o.op === 'animate' && ['fly-in', 'float-in', 'wipe-in'].includes(o.effect ?? '') && o.direction !== sides[0])) return x
    touched = true
    return { ...x, values: { ...x.values, ops: v.ops.map((o) => (o.op === 'animate' && ['fly-in', 'float-in', 'wipe-in'].includes(o.effect ?? '') ? { ...o, direction: sides[0] } : o)) } } as Task
  })
  return touched ? { ...intent, tasks } : intent
}

/**
 * "make the Morph between slide 3 and slide 4 word by word": a transition is stored on the slide that ARRIVES, so "between 3 and 4" is slide 4. The model took the first number (suite 174 T2, 2026-12-22).
 */
export function transitionBetweenIsTheLaterSlide<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  const m = /\bbetween\s+(?:slides?\s+)?(\d+)\s+and\s+(?:slide\s+)?(\d+)\b/i.exec(instruction)
  if (!m || Number(m[2]) !== Number(m[1]) + 1) return intent
  const a = Number(m[1]), b = Number(m[2])
  let touched = false
  const tasks = intent.tasks.map((x) => {
    const t = x.targets as { by?: string; n?: number }[]
    if (x.family !== 'transition' || t.length > 1 || (t.length === 1 && !(t[0]!.by === 'number' && (t[0]!.n === a || t[0]!.n === b)))) return x
    if (t.length === 1 && t[0]!.n === b) return x
    touched = true
    return { ...x, targets: [{ by: 'number', n: b }] } as Task
  })
  return touched ? { ...intent, tasks } : intent
}

/**
 * "apply my brand, make it dark and add slide numbers": the brand's fonts ARE the fonts asked for. A fonts change the model added on its own (a pair it picked) is dropped when the
 * message says nothing about fonts, or it would replace the brand's fonts, the design changes stacking in order (BR19, 2026-12-16: the body font became Lora).
 */
export function brandFontsWin<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  const brand = intent.tasks.find((x) => x.family === 'brand')
  if (!brand || (brand.values as { fonts?: boolean }).fonts === false || /\b(fonts?|typefaces?|typography)\b/i.test(instruction)) return intent
  return intent.tasks.some((x) => x.family === 'fonts') ? { ...intent, tasks: intent.tasks.filter((x) => x.family !== 'fonts') } : intent
}

/**
 * "make the chart on slide 10 a 100% stacked bar chart": stacking the bars of a chart that is THERE is a style of that chart (element op chart_style, which also takes a trend
 * line off and says so), never a chart rebuilt from its figures (W108, 2026-12-16: "changed the chart from its data", still side by side). Not when new data is given or attached.
 */
const NEW_DATA = /\b(from|using|with) (my|the|this|our|attached|these)\b.*\b(data|sheet|file|table|figures|numbers)\b|:\s*\w+\s+\d/i
export function stackedIsStyle<I extends { tasks: Task[] }>(intent: I, instruction: string): I {
  if (!latinWords(instruction) || !/\bstack(ed)?\b/i.test(instruction) || !/\b(the|this|that|my|existing) (bar |column |area )?(chart|graph)\b/i.test(instruction) || NEW_DATA.test(instruction)) return intent
  const stack = /100\s*%|percent/i.test(instruction) ? 'percent' : 'stacked'
  return { ...intent, tasks: intent.tasks.map((x) => (x.family === 'visual'
    ? { family: 'element', targets: x.targets, phrase: x.phrase, values: { elements: [{ by: 'type', type: 'chart' }], ops: [{ op: 'chart_style', stack }] } } as unknown as Task
    : x)) }
}

/**
 * "give slide 6 a dark background but keep THE REST light" (2026-12-24: every slide, slide 6 too, was pinned light and slide 6 lost its new background). A light or dark mode for EVERY slide is
 * the deck's mode, not a pin on each slide: when the deck has it already there is nothing to do for the rest, otherwise it is the deck's mode that changes. The slides named keep their own task.
 */
export function theRestIsTheDeck<I extends { tasks: Task[] }>(intent: I, deck: 'light' | 'dark'): I {
  const every = (x: Task) => x.family === 'slide_mode' && x.targets.some((r) => r.by === 'all') && (x.values as { mode?: string }).mode !== 'deck'
  if (!intent.tasks.some(every)) return intent
  const others = intent.tasks.filter((x) => !every(x))
  return { ...intent, tasks: intent.tasks.flatMap((x) => {
    if (!every(x)) return [x]
    const mode = (x.values as { mode: string }).mode
    return (mode === deck && others.length) || others.some((o) => o.family === 'palette') ? [] : [{ ...x, family: 'palette', targets: [], values: { mode } } as unknown as Task]
  }) }
}

/**
 * "change the theme to dark, KEEP SLIDE 1 LIGHT" (MX04, 2026-12-16: the second part was dropped in silence). A slide can have its own mode now (slide_mode), so the
 * person's own words decide: slides they NUMBER as kept light / dark get that mode when the plan has no slide_mode task for them. Only beside a change of the deck's
 * mode in the same message (that is when "keep" means anything) and only when nothing else was planned for those slides' backgrounds.
 */
const KEEP_MODE = /\b(?:keep|leave)\s+slides?\s+(\d+(?:\s*(?:,|and|&)\s*\d+)*)\s+(?:as\s+)?(light|dark|white|bright|black)\b|\bslides?\s+(\d+(?:\s*(?:,|and|&)\s*\d+)*)\s+(?:stays?|remains?|should\s+stay)\s+(light|dark|white|bright|black)\b/i
export function keepSlideMode<I extends { tasks: Task[]; unsupported: string[] }>(intent: I, instruction: string): I {
  const m = latinWords(instruction) ? KEEP_MODE.exec(instruction) : null
  if (!m || intent.tasks.some((x) => x.family === 'slide_mode')) return intent
  if (!intent.tasks.some((x) => x.family === 'palette' && (x.values as { mode?: string }).mode) || intent.tasks.some((x) => x.family === 'background')) return intent
  const nums = [...new Set((m[1] ?? m[3] ?? '').match(/\d+/g)!.map(Number))].filter((n) => n >= 1 && n <= 500)
  const mode = /light|white|bright/i.test(m[2] ?? m[4] ?? '') ? 'light' : 'dark'
  if (!nums.length) return intent
  return {
    ...intent,
    unsupported: intent.unsupported.filter((u) => u !== 'slide_mode' && !/\b(keep|leave)\b.*\bslide\b/i.test(u)),
    tasks: [...intent.tasks, { family: 'slide_mode', targets: nums.map((n) => ({ by: 'number', n })), values: { mode } } as Task],
  }
}

/** shapes in the person's own words: a shape picked without one ("update the shape of this image") was made up by the model, so the shape is asked (R21, 2026-12-15) */
const SHAPE_SAID = /\b(circle|circular|round|rounded|oval|ellipse|hexagon|hex|arch|diagonal|slant|triangle|square|rectangle|rect|star|diamond|heart|pentagon|octagon|ring|pill|corners?|cloud|badge|ribbon|arrow|chevron|semicircle|plain|normal|no shape)\b/i
export function shapeNotSaid(input: Pick<AssistantInput, 'instruction' | 'conversation'>, tasks: { family: string; values?: Record<string, unknown> }[]): string | null {
  const t = input.instruction
  if (!latinWords(t) || !/\bshapes?\b/i.test(t) || SHAPE_SAID.test(t)) return null
  if ((input.conversation ?? []).some((x) => x.role === 'user' && SHAPE_SAID.test(x.text))) return null
  const ops = tasks.flatMap((x) => (x.family === 'element' ? ((x.values?.['ops'] as { op?: string; clip?: string; corners?: string }[] | undefined) ?? []) : []))
  const picksShape = ops.some((o) => o.op === 'shape_kind' || (o.op === 'picture_style' && (o.clip !== undefined || o.corners !== undefined)))
  return picksShape ? 'Which shape would you like? A picture can be a circle, an arch, a hexagon or a diagonal cut, or have rounded corners; a shape can be any shape from Insert → Shapes. For example "make this picture a circle".' : null
}

/** a slide named BY NUMBER needs a number in the person's own words (a digit, "first", "slide two"); with none anywhere in the conversation the model made it up, and the slide
 * meant is the one on screen (real QA 2026-12-14: "replace the numbers with 3D icons" with slide 2 on screen went to slide 3) */
const NUMBER_WORDS = /\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|half)\b/i
export function withoutInventedNumbers(targets: Task['targets'], words: string, hasCurrent: boolean): Task['targets'] {
  if (!hasCurrent || NUMBER_WORDS.test(words.replace(/\b(3|three)\s*-?\s*d\b/gi, ' ')) || !targets.some((t) => t.by === 'number' || t.by === 'range')) return targets
  const rest = targets.filter((t) => t.by !== 'number' && t.by !== 'range')
  return rest.some((t) => t.by === 'current') ? rest : [...rest, { by: 'current' as const }]
}

function targetsOf(state: DeckState, task: Task, cap: Capability<any>, instruction: string, addedByTask: Map<number, string[]>, words = instruction) {
  if (cap.scope === 'deck') return { ok: true as const, ids: [], notes: [] }
  if (task.family === 'icons') task = { ...task, targets: withoutInventedNumbers(task.targets, words, !!state.focus.current) } // (icons first, where it was seen; every family next: docs/ICONS.md)
  if (cap.scope === 'none') return task.targets.length ? resolveTargets(state, task.targets, { instruction, addedByTask, defaultToCurrent: false }) : { ok: true as const, ids: [], notes: [] }
  return resolveTargets(state, task.targets, { instruction, addedByTask })
}

/** how many slides a task will write (for the price), or the question / refusal its targets lead to */
function estimateSlides(state: DeckState, task: Task, cap: Capability<any>, values: any, instruction: string, planned: Planned[]): number | { ask: Question } | { refuse: string } {
  if (task.family === 'add_slide') return values.blank ? 0 : values.count ?? 1
  // a merge WRITES one slide (however many it takes in); a split writes its parts
  if (task.family === 'repair') return repairRewriteCount(reviewFindings(state.doc), values.focus ?? 'all')
  if (task.family === 'combine') return values.action === 'split' ? values.parts ?? 2 : 1
  // a whole-deck change: the plan call first (free in the end: a question is refunded), then exactly what the confirmed plan writes
  if (task.family === 'transform') { const plan = transformPlanSchema.safeParse(values.plan); return plan.success ? Math.max(1, transformWrites(plan.data)) : 1 }
  const byCode = task.family === 'text' && (values.points || values.clearNotes || values.exact) // (words moved or taken out by code: nothing is written)
  // slides an earlier task of this message adds are counted from that task's own estimate
  const fromEarlier = task.targets.reduce((a, t) => a + (t.by === 'added_by_task' ? planned.find((p) => p.index === t.task)?.estimate ?? 0 : 0), 0)
  const rest = task.targets.filter((t) => t.by !== 'added_by_task')
  if (fromEarlier && !rest.length) return fromEarlier
  const r = targetsOf(state, { ...task, targets: rest }, cap, instruction, new Map())
  if (!r.ok) return 'ask' in r ? { ask: r.ask } : { refuse: r.refuse }
  // an object task needs to know WHICH object: asked (once, free) before anything runs, never guessed
  if (task.family === 'element' && needsObjects(values.ops)) { const e = resolveElements(state, r.ids, values.elements, values.ops.map((o: { op: string }) => o.op)); if (!e.ok && 'ask' in e) return { ask: e.ask } }
  return byCode ? 0 : r.ids.length + fromEarlier
}

/** placeholders for slides this message adds, so later tasks (and validation) can target them */
/**
 * DESIGN CHANGES STACK, in the message's order (BR02 / BR19, 2026-12-15: "apply my brand, make it dark" kept the dark colours and lost the brand's fonts). Each whole-deck
 * change was made from the deck as it was before the message, and only one survived. Now each step's design is put on the working deck at once, so the next step reads it
 * and builds on it, and the answer carries the deck's final design (done() below).
 */
const THEME_OPS = new Set(['set_colors', 'set_fonts', 'set_motion', 'set_template'])
function stackTheme(virtual: Presentation, step: Step, ent: AssistantInput['ent']) {
  const whole = step.slideOps?.brandThemes ?? []
  if (whole.length) virtual.theme = structuredClone(whole[whole.length - 1]!)
  const themeOps = step.ops.filter((o) => THEME_OPS.has(o.op))
  if (!themeOps.length) return
  const c = compileAssist(virtual, { reply: '', operations: themeOps, unsupported: [], onTopic: true }, ent, 'deck')
  if (c.theme) virtual.theme = c.theme
}

function addToVirtual(virtual: Presentation, ops: AssistOperation[], duplicates: SlideOps['duplicates'], blanks: SlideOps['blanks']) {
  for (const b of blanks) {
    if (virtual.slides.some((s) => s.id === b.newId)) continue
    const at = b.afterSlideId ? virtual.slides.findIndex((s) => s.id === b.afterSlideId) + 1 : 0
    virtual.slides.splice(at, 0, { id: b.newId, layoutId: 'blank', locked: false, manual: true, elements: [], validation: { status: 'pending', issues: [] } } as unknown as Presentation['slides'][number])
  }
  for (const o of ops) {
    if (o.op !== 'add_slide' || !o.id || virtual.slides.some((s) => s.id === o.id)) continue
    const anchor = o.afterSlideId ? virtual.slides.findIndex((s) => s.id === o.afterSlideId) : -1
    const at = o.atStart ? 0 : anchor >= 0 ? anchor + 1 : virtual.slides.length
    virtual.slides.splice(at, 0, { id: o.id, layoutId: o.content.layout, locked: false, elements: [], content: o.content as SlideContent, validation: { status: 'pending', issues: [] } } as unknown as Presentation['slides'][number])
  }
  for (const d of duplicates) {
    if (virtual.slides.some((s) => s.id === d.newId)) continue
    const i = virtual.slides.findIndex((s) => s.id === d.slideId)
    if (i >= 0) virtual.slides.splice(i + 1, 0, { ...structuredClone(virtual.slides[i]!), id: d.newId })
  }
}

type Kinds = { refused: string[]; already: string[] }
/** everything the person wrote in this conversation, this message last: what a check against "their own words" reads */
const personsWords = (input: AssistantInput) => [...(input.conversation ?? []).filter((t) => t.role === 'user').map((t) => t.text), input.instruction].join('\n')
function done(input: AssistantInput, state: DeckState, ops: AssistOperation[], slideOps: SlideOps, applied: string[], notes: string[], kinds: Kinds, units: number, families: Family[], written: number, virtual?: Presentation, traced: string[] = []): AssistantOutcome {
  // VALIDATE: the same server checks as always (template ids and plan, palettes, locks, hand-edited slides, the content sanitiser, picture placements)
  const compiled = compileAssist(virtual ?? input.doc, { reply: '', operations: ops, unsupported: [], onTopic: true }, input.ent, state.onlySlideId ? 'slide' : 'deck', state.onlySlideId ?? undefined, [...(input.material ?? []).map((m) => m.text), ...traced], state.recent, undefined, { doc: input.doc, words: `${personsWords(input)}\n${memoryWords(input.memory)}` })
  // the deck's FINAL design: every design change of the message, stacked in order (stackTheme); one theme, so the answer and its checks are about all of them
  if (virtual && !same(virtual.theme, input.doc.theme)) compiled.theme = virtual.theme
  // refused first (what the person must know), then already, then info; one text, one kind
  const all = [...new Set([...notes, ...compiled.notes])]
  const refused = new Set([...kinds.refused, ...compiled.refused]), already = new Set([...kinds.already, ...compiled.already].filter((t) => !refused.has(t)))
  const order = (t: string) => (refused.has(t) ? 0 : already.has(t) ? 1 : 2)
  return { kind: 'done', compiled, slideOps, applied, notes: all.map((t, i) => ({ t, i })).sort((a, b) => order(a.t) - order(b.t) || a.i - b.i).map((x) => x.t), refused: [...refused], already: [...already], units, families, written }
}

/** The capability that owns a confirmed plan (the person confirmed; the model is not asked). Each re-checks the plan against the deck before doing anything. */
function confirmedTask(c: Restructure, state: DeckState) {
  // the slides a confirmed bulk rewrite was about, by number as they are NOW (a slide that is gone is simply not there; the capability checks the rest)
  if (c.kind === 'text_bulk') return { family: 'text', targets: c.slideIds.flatMap((id) => { const row = state.slides.find((r) => r.id === id); return row ? [{ by: 'number', n: row.n }] : [] }), values: { request: c.request, ...(c.addPoints ? { addPoints: c.addPoints } : {}), ...(c.totalPoints ? { totalPoints: c.totalPoints } : {}), ...(c.length ? { length: c.length } : {}), ...(c.notesOnly ? { notesOnly: true } : {}), ...(c.notesSeconds ? { notesSeconds: c.notesSeconds } : {}) } }
  // a new layout for slides arranged by hand, confirmed: the layout task again, on those slides as they are NOW (the capability checks each)
  if (c.kind === 'relayout') return { family: 'layout', targets: c.slideIds.flatMap((id) => { const row = state.slides.find((r) => r.id === id); return row ? [{ by: 'number', n: row.n }] : [] }), values: { ...(c.layout ? { layout: c.layout } : {}) } }
  if (c.kind === 'refresh_pictures') return { family: 'refresh_pictures', targets: [], values: {} }
  if (c.kind === 'add_bulk') return { family: 'add_slide', targets: [], values: { count: c.count, where: c.where, ...(c.about ? { about: c.about } : {}), ...(c.layout ? { layout: c.layout } : {}) } }
  if (c.kind === 'clear_pictures') return { family: 'picture', targets: [{ by: 'all' }], values: { remove: true } }
  if (c.kind === 'clear_animations') return { family: 'motion', targets: [], values: { preset: 'none' } }
  if (c.kind === 'rewrite') return { family: 'rewrite_deck', targets: [], values: { brief: c.brief } }
  if (c.kind === 'transform') return { family: 'transform', targets: [], values: { goal: c.plan.goal, plan: c.plan } }
  return { family: 'restructure', targets: [], values: { action: 'empty' } }
}
