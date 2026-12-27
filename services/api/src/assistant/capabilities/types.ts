import type { ZodType } from 'zod'
import type { BackgroundOp, Dataset, ElementChange, Entitlements, Restructure, ExpectationKind, Presentation, SlideBrand, Theme, TransitionSpec } from '@prompttoppt/validation'
import type { AssistOperation } from '../../ai/ai-assist.ts'
import type { Family, Ref } from '../understand.ts'
import type { DeckState } from '../state.ts'
import type { Question, Resolved } from '../resolve.ts'
import type { WriteRequest } from '../planner.ts'
import type { SiteBrandResult } from '../site-brand.ts'
import type { LogoBrand } from '../../media/logo-colours.ts'

/**
 * STAGE 4: one capability per task family. A capability is the ONLY place that knows how its kind of task is done: what values it needs,
 * which slides it may touch, whether it needs a writing call, what "done" means (its check) and what it costs. Adding an ability is one
 * entry here plus one editor command; no shared prompt changes.
 */

/** Changes the editor applies that have no AssistOperation of their own (slide management and looks done purely by code). */
export interface SlideOps {
  removals: string[]
  moves: { slideId: string; afterSlideId: string | null }[]
  duplicates: { slideId: string; newId: string }[]
  /** empty slides the person fills in themselves (the editor's own blank slide); afterSlideId null = before the first slide */
  blanks: { afterSlideId: string | null; newId: string }[]
  locks: { slideId: string; locked: boolean }[]
  /** slides hidden from Present, or shown again */
  hides: { slideId: string; hidden: boolean }[]
  /** how slides arrive (the type and the options asked for) */
  transitions: { slideId: string; to: TransitionSpec }[]
  /** speaker notes of slides arranged by hand or imported, written as they are (capabilities/writing.ts, in place) */
  speakerNotes: { slideId: string; text: string }[]
  gradients: { slideId: string; from: string; to: string; /** from the middle out (absent = linear) */ kind?: 'radial' | undefined; /** degrees (absent = the slide's gradient keeps its direction) */ angle?: number | undefined }[]
  /** a background picture softened (0 = sharp again) */
  blurs: { slideId: string; blur: number }[]
  /** a pattern over a slide's background colour (null = none) */
  patterns: { slideId: string; kind: 'dots' | 'grid' | 'lines' | 'diagonal' | null }[]
  /** remove the pictures of a slide: its background picture and the photos placed on it */
  clearPictures: string[]
  /** pictures whose background is to be cut out (the server does it after the assistant has answered, and says which worked); `line` is the sentence reported when it did */
  cutouts: { slideId: string; elementId: string; url: string; line: string }[]
  /** objects changed in size, place, text or existence (planned into absolute values by packages/theme/src/assist/element-ops.ts) */
  elementChanges: ElementChange[]
  /** the person's own uploaded pictures put where a picture is (no cut-out: nothing to compute) */
  swaps: { slideId: string; elementId: string; url: string; alt: string; /** how the picture fills its frame (absent = shown whole) */ fit?: 'cover' | 'contain' | undefined; /** where the replacing picture came from: a free stock photo (absent = the person's own upload) */ source?: 'photo' | 'exchange' | undefined }[]
  /** the deck's theme with the person's saved brand applied (at most one) */
  brandThemes: Theme[]
  /** a brand put on SOME slides only, or taken off them (brand null) */
  slideBrands: { slideIds: string[]; brand: SlideBrand | null }[]
  /** slides given a light or dark mode of their own, or back to following the deck (mode null) */
  slideModes: { slideIds: string[]; mode: 'light' | 'dark' | null }[]
  /** slides laid out like a picture of a slide (copy_design): their new objects and background, drawn by code with their own words */
  designCopies: { slideId: string; elements: import('@prompttoppt/validation').SlideElement[]; background: NonNullable<import('@prompttoppt/validation').Slide['background']>; sourceId: string }[]
  /** objects the editor is to SELECT ("select all pictures on slide 3"): nothing in the deck changes, so it is free; `say` is the reply */
  select: { slideId: string; elementIds: string[]; say: string }[]
  /** one of the person's OWN uploads put on a slide that has no picture yet (placed like a found photo, checked the same way) */
  uploads: { slideId: string; placement: 'background' | 'beside' | 'floating'; url: string; alt: string }[]
  /** one slide's background, exactly as it is, put on other slides (the editor's copyBackground: "use this background on the whole section") */
  backgroundCopies: { fromSlideId: string; slideIds: string[] }[]
  /** background changes taken by the editor's background engine as they are (overlay, darker / lighter, a gradient's direction, a picture's fit and position, back to the design) */
  backgroundOps: { slideId: string; op: BackgroundOp }[]
  /** datasets to keep in the deck (Presentation.datasets): the checked figures a chart or table was made from, with where they came from */
  datasets: Dataset[]
}
/** the plan features a whole capability can need, and what the person is told when their plan does not have it (pipeline.ts admit, registry.ts) */
export const FEATURE_NEEDED = {
  advancedEditor: { refuse: 'Changing objects from the chat is part of the advanced editor, which your plan does not include, so nothing was changed.', short: 'the advanced editor' },
  brandKit: { refuse: 'Applying your brand needs a plan with brand kits, so nothing was changed.', short: 'brand kits' },
  referenceDesign: { refuse: 'Copying a design from a picture is on the Gold and Premium plans, so nothing was changed.', short: 'copying a design from a picture (Gold and Premium)' },
} as const
export type NeedsFeature = keyof typeof FEATURE_NEEDED

export const emptySlideOps = (): SlideOps => ({ slideBrands: [], slideModes: [], designCopies: [], removals: [], moves: [], duplicates: [], blanks: [], locks: [], hides: [], transitions: [], speakerNotes: [], gradients: [], blurs: [], patterns: [], clearPictures: [], cutouts: [], elementChanges: [], swaps: [], brandThemes: [], select: [], uploads: [], backgroundCopies: [], backgroundOps: [], datasets: [] })

/** present / export / share, prepared by the assistant and done only when the person presses the button the chat shows */
export type UiAction = { kind: 'present'; fromSlide: number } | { kind: 'export'; format: 'pptx' | 'pdf' | 'png' | 'jpg' | 'html'; /** only these slides (ids), and their numbers when the answer was made (for the button) */ slideIds?: string[]; slides?: number[] } | { kind: 'share'; email?: string | undefined; /** invite them to view and comment only */ role?: 'viewer' | undefined }

export interface Step {
  /** validated afterwards by compileAssist (template/plan gates, locks, the content sanitiser, picture placements…) */
  ops: AssistOperation[]
  slideOps?: Partial<SlideOps> | undefined
  /** what to tell the person for work done outside compileAssist (slide management) */
  applied?: string[] | undefined
  /** a workflow action for the person to confirm with one button (nothing in the deck changes) */
  ui?: UiAction | undefined
  /** done OUTSIDE the deck after the person confirmed (a brand kit saved, a comment added or resolved): what was done */
  outside?: string | undefined
  /** an answer built by code (a comment summary, what changed since the last version): shown as the reply, nothing changed */
  answer?: string | undefined
  /** what the person should know about the work done (info) */
  notes?: string[] | undefined
  /** a part of the request that was NOT done, with the reason (the reply then reads "Partly done" or "I couldn't do that", never just "Done") */
  refused?: string[] | undefined
  /** a part of the request that needed nothing: it already was like that (the reply then reads "Nothing needed changing", never "I couldn't") */
  already?: string[] | undefined
  /** ids of slides this step adds, so a later task of the same message can target them */
  added?: string[] | undefined
  /** instead of changing anything: show the person this plan and ask them to confirm (the options carry what to apply when they do) */
  ask?: Question | undefined
  /** slides whose words a model wrote (pricing) */
  written?: number | undefined
  /** tables this step read BY CODE (their " | " text) and figures it worked out from them: the figure check accepts what is in them, as it accepts the attached sources */
  traced?: string[] | undefined
  /** a request the person may want next, in their kind of words ("Rewrite the words of slide 3…"): offered as the next step under the answer, never done unasked */
  next?: string[] | undefined
  /** a long job done in parts (capabilities/extract-all.ts): what was added, what is left, and the button that does the next part */
  continuation?: Continuation | undefined
}

/** "Add every chart and table of a source" is done in parts. The state is the deck itself (what is already in it is done), so this only carries what the person is shown and what the next click sends. */
export interface Continuation {
  sourceId: string
  title: string
  part: number
  parts: number
  total: number
  done: number
  remaining: number
  charts: number
  tables: number
  /** the button's words and the message it sends; the structured task goes with it as a confirmation (nothing is guessed again) */
  label: string
  reply: string
  task: { family: 'visual' | 'source_text'; targets: []; values: Record<string, unknown> }
}

/** a piece of a source's own text as it is kept, with where it is ("p. 12"): what "the exact words of page 12" is made from */
export interface SourcePiece { sourceId: string; title: string; locator: string; text: string }

export interface RunCtx {
  /** the credit prices for this person (one AI edit; each further slide written): a confirm question says what the work costs */
  price?: { edit: number; slide: number } | undefined
  /** say what this step is doing now, for the person waiting ("Rewriting 12 slides"); optional */
  progress?: ((text: string, done?: number, total?: number) => void) | undefined
  /** the owner of the presentation (an invited editor cannot export or share) */
  isOwner?: boolean | undefined
  /** the deck's comment threads and the Comments panel's own actions (as the person) */
  comments?: { list(): Promise<import('./comments.ts').ThreadInfo[]>; add(slideId: string, pin: { x?: number; y?: number; /** the object the comment is on (its pin follows it) */ elementId?: string }, body: string): Promise<{ ok: true } | { ok: false; why: string }>; resolve(ids: string[]): Promise<number> } | undefined
  /** the deck as it was in its previous saved version, and when that was ("2 hours ago") */
  previousVersion?: (() => Promise<{ doc: import('@prompttoppt/validation').Presentation; when: string } | null>) | undefined
  /** all the person's saved brand kits (Gold, Premium), and the kit actions (the same code and plan rules as the Brand tab) */
  brandKits?: import('./brand-kit.ts').KitInfo[] | undefined
  /** the person's themes made from a brand kit (brand/themes.ts): picked by name like a template */
  brandThemeList?: { id: string; name: string; kitName: string; designName: string; mode: 'light' | 'dark'; theme: Theme }[] | undefined
  kits?: { create(i: Record<string, string | number | undefined>): Promise<{ ok: true } | { ok: false; why: string }>; update(id: string, p: Record<string, unknown>): Promise<{ ok: true } | { ok: false; why: string }>; remove(id: string): Promise<{ ok: true } | { ok: false; why: string }>; createTheme(i: { kitId: string; designId: string; mode: 'light' | 'dark'; name?: string | undefined }): Promise<{ ok: true } | { ok: false; why: string }> } | undefined
  state: DeckState
  /** the deck plus slides added by earlier tasks of the same message (validation and targets see them) */
  virtual: Presentation
  /** slides whose words an earlier task of this message wrote: their content now */
  writtenNow?: ReadonlyMap<string, import('@prompttoppt/validation').SlideContent> | undefined
  ent: Pick<Entitlements, 'features'>
  instruction: string
  /** stage 4b: one focused writing call (the planner adds the ledger, budget and model) */
  write: <T>(req: WriteRequest<T>) => Promise<T>
  /** resolves a POSITION given as a value ("after slide 3"): exact, no default slide, no "This slide" limit */
  resolveAnchor: (refs: Ref[]) => Resolved
  /** what the person has selected in the editor (the objects "this" and "it" mean) */
  selection: { slideIds: string[]; elementIds: string[] }
  /** the person's own uploaded pictures, newest first */
  uploads: { id: string; url: string; name: string }[]
  /** what was attached to THIS message (attachments/roles.ts): the pictures a picture task places, the picture a palette takes its colours from, the logo */
  attached: import('../../attachments/roles.ts').AttachmentItem[]
  /** the colours of one of the person's own pictures, read from its pixels (brand/picture-palette.ts); absent = cannot be read here */
  pictureColors?: ((url: string) => Promise<import('../../brand/picture-palette.ts').PicturePalette | null>) | undefined
  /** the person's saved (default) brand kit, if they have one */
  brand: { name: string | null; primary: string | null; accent: string | null; headingFont: string | null; bodyFont: string | null; logo: { url: string; aspect: number } | null; /** its light or dark and corners (null = the deck's own) */ look?: { mode: 'light' | 'dark' | null; radius: number | null } | undefined } | null
  /** page texts and deck sources a text task may use as facts */
  material: { id: string; title: string; text: string }[]
  /** makes a QR code image of a web address and stores it (the route): its URL, or null */
  makeQr?: ((address: string, dark: string) => Promise<string | null>) | undefined
  /** what this person told the assistant earlier (memory/, docs/ASSISTANT_MEMORY.md): code-held rules read from it (a rejected colour) */
  memory?: import('../memory/blocks.ts').MemoryContext | undefined
  newId: () => string
  /** the person already chose this task from a question: it is done or said, never asked about again */
  chosen?: boolean | undefined
  /** a plan the person has confirmed (set by the pipeline from the request, never from a model's answer) */
  confirm?: Restructure | undefined
  /** reads a company website's brand (colours, fonts, logo) for "match the brand of …"; absent when the deployment cannot */
  siteBrand?: ((url: string) => Promise<SiteBrandResult>) | undefined
  /** one of the deck's pictures as stored (only the person's own and our stored pictures, never a URL from outside): its bytes and its own shape (width ÷ height) */
  picture?: ((url: string) => Promise<{ aspect: number; bytes: Uint8Array; mime: string } | null>) | undefined
  /** the vision step: where the named subject is in a picture (fractions of the whole picture), or null when it is not there */
  findSubject?: ((pic: { bytes: Uint8Array; mime: string }, subject: string) => Promise<{ x: number; y: number; w: number; h: number } | null>) | undefined
  /** "copy this design": an attached picture of a slide read into a design plan (once, kept with the picture) and its colours from its pixels (assistant/design-read.ts); absent = cannot be read here */
  readDesign?: ((pic: import('../../attachments/roles.ts').AttachmentItem) => Promise<import('../design-read.ts').ReadDesign | null>) | undefined
  /** the pictures whose design this deck copied before, newest first ("do the same for slide 4" once the attachment has left the message box) */
  designPictures?: import('../../attachments/roles.ts').AttachmentItem[] | undefined
  /** reads the shape and brand colours of one of the person's uploaded logo pictures for "use my logo" */
  logoBrand?: ((url: string) => Promise<LogoBrand>) | undefined
  /** the data tables of the deck's sources, attached files and linked pages (read by code: sources/tables.ts); absent when the deployment has none */
  dataTables?: (() => Promise<DataTable[]>) | undefined
  /** the TEXT of the deck's sources, attached files and linked pages, as passages with their place ("p. 4"): figures written in prose are read from these (capabilities/visual.ts) */
  dataTexts?: (() => Promise<Passage[]>) | undefined
  /** the page the chat was about before this message (a follow-up like "2 more charts from it"): its tables and text, read only when asked for */
  earlierData?: (() => Promise<{ tables: DataTable[]; texts: Passage[] }>) | undefined
  /** the most slides the person's plan allows in one deck: work that adds slides in parts stops before it (the editor would otherwise show slides the server refuses to save) */
  maxSlides?: number | undefined
  /**
   * PUBLISHED FIGURES for a chart the person asked for when their slides, sources and message have none (owner decisions 2026-12-19, docs/CHARTS_NEED_REAL_FIGURES.md):
   * Wikipedia, free on every plan, looked up by itself; a deep web search only after the person said yes to its price (`webPrice` null = not on their plan). The texts come back
   * as pages; the figures are copied out of them by the same checked reader as any page. Absent when the deployment cannot look anything up.
   */
  figureLookup?: { webPrice: number | null; find(q: { about: string; web: boolean }): Promise<{ texts: Passage[]; charged: number; failed?: boolean | undefined }> } | undefined
  /** the kept text of a page, a slide or a matching section of the person's sources, exactly as stored (capabilities/source-text.ts) */
  sourcePieces?: ((q: { page?: number | undefined; about?: string | undefined; sourceId?: string | undefined }) => Promise<SourcePiece[]>) | undefined
}

/** a piece of text that may hold figures, with where it is (a page of a PDF, a section, a web page, a slide, the message) */
export interface Passage {
  id: string
  title: string
  where: string
  locator: string
  text: string
  origin: 'source' | 'page' | 'slide' | 'message'
  sourceId?: string | undefined
  url?: string | undefined
  /** attached to THIS message, or a page linked in it (the person is pointing at it) */
  attached?: boolean | undefined
}

/** a table of figures the assistant may chart, from wherever it was found */
export interface DataTable {
  id: string
  title: string
  /** where it is, for the person: "the page v3cars.com — table 1", "Sales.xlsx — Sales (rows 3–7)", "slide 4" */
  where: string
  header: string[]
  rows: string[][]
  columns: { name: string; kind: 'text' | 'number' | 'date'; unit?: string | undefined }[]
  origin: 'source' | 'page' | 'slide' | 'message'
  /** a deck source it came from (cited on the slide), or the page's address */
  sourceId?: string | undefined
  url?: string | undefined
  locator: string
  /** attached to THIS message (the person is pointing at it) */
  attached?: boolean | undefined
}

/** What a person (and the capabilities answer) can know about a capability. Declared once per family in meta.ts; everything the assistant says about what it can do is generated from this. */
export type SlideKind = 'normal' | 'morph' | 'morph-template' | 'own-template'
export interface CapabilityPart {
  id: string
  label: string
  examples: string[]
  /** a feature flag that must be on for this part (e.g. background removal is development-only until a provider is approved) */
  flag?: string
  /** a plan feature (boolean) the person's plan must have for this part */
  feature?: 'premiumTemplates' | 'brandKit' | 'morph' | 'knowledgeBase' | 'advancedEditor'
  /** never offered as a ready-made chip (it needs something the person has to name, like a website) */
  noChip?: boolean
  /** a note shown with the part (cost, limits) */
  note?: string
}
export interface CapabilityMeta {
  /** short, lower-case, "what I can do": used in sentences like "I can: <label>, <label>" */
  label: string
  description: string
  examples: string[]
  scopes: ('slide' | 'slides' | 'deck')[]
  /** the editor implementation, a verifier and scenario tests exist (the scenario coverage is enforced by a test); false hides the capability everywhere */
  ready: boolean
  /** which expectation kinds verify this capability's result (every ready capability names at least one) */
  verifiedBy: ExpectationKind[]
  /** never changes the deck (present / export / share: one button the PERSON presses): nothing on the deck to verify, the click is the confirmation */
  changesNothing?: boolean
  /** only the owner of the deck can use it */
  ownerOnly?: boolean
  /** a plan feature the person's plan must have (the editor's own gate for the same thing) */
  needsFeature?: NeedsFeature
  /** needs something attached (a document or a link) */
  needsSources?: boolean
  /** the sub-abilities with their own requirements (flags, plan features, costs) */
  parts?: CapabilityPart[]
  /** what it does on animated-template slides; `refuse` stops it for those slides with `why` */
  templates?: Partial<Record<Exclude<SlideKind, 'normal'>, { rule: 'refuse'; why: string }>>
}

export interface Capability<V = Record<string, unknown>> {
  family: Family
  values: ZodType<V>
  /** 'slides' = acts on target slides (default: the current one); 'deck' = the whole deck; 'none' = no slides (undo, rewrite) */
  scope: 'slides' | 'deck' | 'none'
  /** 'free' (undo), 'action' (done by code), 'writing' (a model writes slide content) */
  cost: 'free' | 'action' | 'writing'
  /** deck-wide families cannot run while the panel is limited to one slide */
  deckWide?: boolean
  run: (ctx: RunCtx, ids: string[], v: V, problems?: string[]) => Promise<Step>
  /**
   * STAGE 5: what the person asked for that the result does not do. One retry is made with these problems named; what is STILL not met after it is withheld, never applied
   * and claimed: a problem with `slideId` withholds that slide's change, one without withholds the whole step. `why` is said to the person.
   */
  check?: (ctx: RunCtx, ids: string[], v: V, step: Step) => Unmet[]
  /** what will be blocked and how much is doable, worked out WITHOUT running (see `Preflight`); absent = nothing this capability does is ever blocked */
  preflight?: (ctx: RunCtx, ids: string[], v: V) => Preflight
}

/** a part of a request the result does not meet (see `Capability.check`) */
export interface Unmet { slideId?: string; why: string }

/**
 * BEFORE anything runs or is charged (docs/AI_EDIT_V3_ARCHITECTURE.md §7): which parts of the request will NOT be done for a reason the person controls (a locked slide or object,
 * a hand-edited slide, an animated-template slide, a limit), and how many parts can be done. When some can and some cannot, the person is asked first ("do the rest?").
 */
export interface Preflight { blocked: { slideId: string; elementId?: string; why: string; /** the part does not APPLY to this kind of slide (an imported slide has no layout to change), not a lock the person set */ soft?: boolean }[]; doable: number; /** what `doable` counts (default slides) */ unit?: 'slides' | 'objects' }
