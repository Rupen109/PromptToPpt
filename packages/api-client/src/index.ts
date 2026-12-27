import type { ConnectedApp } from './connect'
import { createAuthClient } from 'better-auth/react'
import { ASSIST_LIMITS, GATE_CODES } from '@prompttoppt/validation'
import type { PhotoCredit, BackgroundOp, GateCode, Persona, QuickEditId, AspectRatio, Direction, ElementChange, Entitlements, Expectation, MorphDecision, ExportFormat, PaidPlanId, PlanId, PlanView, Presentation, PromptAnalysis, Restructure, Slide, SlideContent, SubscriptionSummary, Theme, TopUpOffer } from '@prompttoppt/validation'

/** What Edit with AI remembers (services/api assistant/memory): one note in the person's own words */
export interface AssistantMemoryNote { id: string; kind: 'about' | 'style' | 'rule'; text: string; scope: 'deck' | 'all' }
export interface AssistantMemoryView {
  brief: { prompt: string; objective?: string; audience?: string; tone?: string; language?: string; facts: string[] } | null
  deck: AssistantMemoryNote[]
  personal: AssistantMemoryNote[]
  personalOn: boolean
}

export interface DeckSource {
  id: string; kind: 'file' | 'link' | 'picture' | 'text' | 'recording'; type: string; title: string; url?: string
  status: 'ready' | 'partial' | 'failed' | 'missing'; error?: string; missingPages?: number[]; truncated?: boolean
  parts: number; tables: number; charts: number; can: string; usedOn: number[]; addedAt?: string
  version: number; retrievedAt?: string; lastAccessedAt?: string; lastCheckedAt?: string
  newer?: { id: string; version: number; retrievedAt: string; change: string }
  canRefetch: boolean; canReplace: boolean; canRender: boolean; readMode: 'static' | 'browser'; limitations?: string[]; chartPages?: number[]; picturePages?: number[]
}
export interface SourceDiff {
  older: { id: string; version: number; retrievedAt: string }; newer: { id: string; version: number; retrievedAt: string }
  added: { locator: string; text: string }[]; removed: { locator: string; text: string }[]; modified: { before: { locator: string; text: string }; after: { locator: string; text: string } }[]
  tablesAdded: { title: string; locator: string }[]; tablesRemoved: { title: string; locator: string }[]
  tablesChanged: { title: string; locator: string; rowsAdded: number; rowsRemoved: number; cellsChanged: number; examples: { row: string; column: string; before: string; after: string }[] }[]
  description: string; same: boolean
}
export interface VersionResult { changed: boolean; id: string; version: number; message: string; description?: string }

export interface AiContinuation {
  /** nothing is left: the panel shows the final totals and no button */
  finished: boolean
  part: number; parts: number; total: number; done: number; remaining: number; charts: number; tables: number; title: string
  label: string; reply: string
  confirm: { kind: 'proceed'; tasks: { family: string; targets: unknown[]; values: Record<string, unknown> }[]; later: string[] }
}

export interface ApiClientConfig {
  /** e.g. https://api.slidesdone.app */
  apiUrl: string
  /** the account id this tab believes is signed in; sent on every write so the server can refuse it if another tab switched accounts */
  sessionUser?: () => string | null
  /** called when the server says the session changed under this tab (409 SESSION_CHANGED) */
  onSessionChanged?: () => void
  /** told about every request's outcome (the editor's connectivity monitor learns from real traffic instead of polling) */
  onOutcome?: (o: RequestOutcome) => void
}

/** What happened to one request, for the connectivity monitor: an answer (any status) or none at all, and how long it took. */
export interface RequestOutcome {
  /** 'answer' = the server answered (any status); 'network' = no answer (offline, DNS, refused, cut off); 'timeout' = no answer in time */
  kind: 'answer' | 'network' | 'timeout'
  status: number
  /** the answer came from our API (a JSON envelope), not from a proxy in front of it (a 502/503/504 page means the API itself is down) */
  fromApi: boolean
  ms: number
  method: string
  /** the time limit this request had (slow means slow against ITS limit: an AI request is allowed far longer than a read) */
  limitMs: number
}

/**
 * How long a request may wait for an answer, by kind (one rule, not one number for everything): reads are quick; a save carries up to 3 MB; AI work
 * runs several model calls; uploads and exports move files. A caller may pass its own.
 */
export const TIMEOUTS = { read: 20_000, save: 60_000, write: 180_000, ai: 240_000, upload: 15 * 60_000, export: 5 * 60_000 } as const
export type RequestKind = keyof typeof TIMEOUTS

export interface CurrentUser {
  id: string
  email: string
  name: string
  image: string | null
  role: 'user' | 'admin' | 'support'
  /** "Which of these best describes you?" (packages/validation persona.ts); null = not asked yet */
  persona?: Persona | null
}

export type JobStatus = 'queued' | 'analyzing' | 'outlining' | 'generating' | 'rendering' | 'validating' | 'completed' | 'failed' | 'cancelled'
export interface JobView {
  id: string
  status: JobStatus
  progress: number
  presentationId: string | null
  error: string | null
  /** what the generation quality gate found (present once the deck is composed) */
  quality?: { pictureSlots: number; picturesPlaced: number; openIssues: number; /** a pictures-only refresh: the slides (numbers) that kept their own picture because no DIFFERENT match was found */ picturesKept?: number[]; /** what the deck did with the attachments and the look asked for, in plain words (generation/attachments.ts) */ notes?: string[] } | null
}
/** What was found for the charts a request asks for (server generation/figures.ts): figures checked against their sources, what is missing, and the web search on offer. */
export interface FiguresReport {
  needed: boolean
  found: { about: string; figures: { label: string; value: string; period?: string; sourceId: string; quote: string }[] }[]
  missing: string[]
  sources: { id: string; title: string; url: string | null }[]
  /** the plan's web search for the rest, and its price (Gold and Premium); null = not on this plan */
  web: { price: number } | null
  /** false when the figures could not be checked just now (the person is told; the deck is built without the charts it has no figures for) */
  checked: boolean
}
export interface AnalyzeResult {
  /** an attached PowerPoint or PDF whose design the words ask for (the create screen sends it to "Use a file's design") */
  designSourceId?: string
  mode: 'broad' | 'detailed'
  analysis: PromptAnalysis
  directions?: Direction[]
  suggestedSlideCount: number
  maxSlides: number
  creditBalance: number
}

export interface ModelOption {
  id: string
  displayName: string
  vendor: string
  description: string
  tier: 'starter' | 'premium' | 'frontier'
  /** false = shown with an upgrade badge */
  allowed: boolean
  /** price in CREDITS (never provider dollars) — display only; the server recomputes at job creation */
  creditsPerSlide: number
  /** price of one AI edit with this model, in credits */
  creditsPerEdit: number
  /** each further slide one AI edit writes (a split, a bulk rewrite), in credits */
  creditsPerWrittenSlide?: number
  /** price of one picture with this (image) model, in credits */
  creditsPerImage: number
}
export interface CreateJobInput {
  /** template design to build with (omitted: chosen from the deck's category and your plan) */
  designId?: string
  /** rewrite this existing deck of yours instead of creating a new one */
  targetPresentationId?: string
  /** with targetPresentationId: keep every word, only re-pick the pictures */
  picturesOnly?: boolean
  prompt: string
  analysis?: PromptAnalysis
  direction?: Direction
  slideCount?: number
  model?: string
  /** build a new deck in this brand kit's colours, fonts and logo (paid plans) */
  brandKitId?: string
  /** build a new deck in one of your brand themes (its design, light or dark, and kit together) */
  brandThemeId?: string
  /** the figure sets the person asked to chart that were not found (findFigures): the deck then says which charts were left out and why */
  figuresMissing?: string[]
  /** the figures found for those charts (findFigures): the server checks them again against the sources and puts them on slides as charts */
  figures?: FiguresReport['found']
  /** build a Morph deck: slides made from the same elements, which move and morph into each other (Gold and Premium; a new presentation only) */
  morph?: boolean
  /** build the deck from one of the Morph templates (its layout, pictures and movement; the AI writes the words). Counts as a Morph deck: Gold and Premium. */
  morphTemplate?: string
  /** remix this deck of yours into a NEW deck with the same look (paid plans); its text comes in as `sourceIds` from remixSource() */
  remixOf?: string
  /** remix a PowerPoint: the title of the attached .pptx source (a new deck from its slides, in a fresh design) */
  remixFile?: string
  /** the shape of a new deck (a remix may change it); omitted: 16:9, or the original's for a remix */
  aspectRatio?: AspectRatio
  /** build the deck in the look of one of YOUR uploaded designs (Pro, Gold, Premium); a new presentation only */
  fromTemplateId?: string
  /** with fromTemplateId: 'ai' (default) writes the words; 'manual' makes slides with neutral placeholders to type into (no AI, no credits) */
  templateMode?: 'ai' | 'manual'
  sourceIds?: string[]
  /** language the person chose for the deck (code from DECK_LANGUAGES); omitted → detected from the request */
  language?: string
  idempotencyKey: string
}
/** An uploaded design ("Use a file's design"): summary the picker and the create screen show. */
export interface FileTemplateSummary {
  id: string
  name: string
  filename: string
  aspect: AspectRatio
  slideCount: number
  layouts: { index: number; name: string; layoutName: string; kind: 'cover' | 'content' | 'closing' }[]
  fontsReplaced: { original: string; mapped: string }[]
  warnings: string[]
  createdAt: string
}
export interface FileTemplateListItem { id: string; name: string; filename: string; aspect: AspectRatio; slideCount: number; createdAt: string; cover: Slide | null; theme: Theme; fontsReplaced: { original: string; mapped: string }[] }
export interface AskDeckAnswer { answer: string; slides: { n: number; id: string }[]; creditsCharged: number; model: string; /** the message asked for a CHANGE: the same words, to send to Edit when the person agrees */ editRequest?: string }
export interface SitemapRequest { url: string; maxPages?: number; lastmod?: boolean; changefreq?: 'none' | 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never'; priority?: boolean }
export interface SitemapResponse {
  site: string
  urls: { loc: string; depth: number; lastmod?: string }[]
  xml: string
  stats: { found: number; crawled: number; skipped: { robots: number; noindex: number; other: number }; failed: number; truncated: boolean; slow: boolean; ms: number; foundSitemap: boolean }
}
export interface ResearchResult { sources: (SourceSummary & { url?: string })[]; creditsCharged: number }
export interface PresentationSummary {
  id: string
  title: string
  aspectRatio: string
  updatedAt: string
  projectId: string | null
  /** first slide + theme, for thumbnails (absent on very old rows) */
  cover?: unknown
  theme?: unknown
}
export interface ProjectSummary {
  id: string
  name: string
  createdAt: string
  decks: number
}
export interface LoadedPresentation {
  id: string
  title: string
  /** optimistic-concurrency token: send it back as baseRevision when saving */
  revision: number
  version: number
  document: Presentation
  /** `editor` = a collaborator on someone else's deck (no export / share / delete; AI is charged to the owner) */
  role?: 'owner' | 'editor' | 'viewer'
  /** the most slides this deck may have under its owner's plan (absent for a viewer) */
  maxSlides?: number
}
export interface MemberView { id: string; email: string; status: 'pending' | 'active'; /** editor = changes the deck; viewer = looks, presents and comments only */ role: 'editor' | 'viewer'; createdAt: string; expiresAt: string | null }
export interface InvitePreview { title: string; from: string; status: 'pending' | 'active'; forThisAccount: boolean; presentationId: string | null }
export interface SharedDeck { id: string; title: string; updatedAt: string; aspectRatio: string; owner: string }
export interface LivePeer { clientId: string; userId: string; name: string; color: string; slideId: string | null; selection: string[]; editing: string | null; cursor: { x: number; y: number } | null; at: number }
export interface ShareLinkView { url: string | null; hasPassword: boolean; expiresAt: string | null; /** visitors must type their email address before the deck opens */ asksEmail: boolean; /** all-time visits recorded for the deck (every plan) and when the last one was */ views?: number; lastViewedAt?: string | null }
/** Share-link analytics (C7). `detail: false` = a plan without the dashboard: only the total. */
export interface ShareAnalyticsBasic { detail: false; totalViews: number; lastViewedAt: string | null }
export interface ShareAnalyticsFull {
  detail: true; days: 7 | 30 | 90; totalViews: number; lastViewedAt: string | null; capped: boolean
  totals: { views: number; visitors: number; avgSeconds: number; completionPct: number; avgSlidesSeen: number }
  daily: { date: string; views: number; visitors: number }[]
  slides: { slideId: string; index: number; reachPct: number; avgSeconds: number; leftHerePct: number; views: number }[]
  removedSlidesSeconds: number
  devices: { name: string; views: number; pct: number }[]; sources: { name: string; views: number; pct: number }[]; countries: { name: string; views: number; pct: number }[]
  /** the people who gave their email address (a link that asks for it), the latest first; nobody checked that the address is theirs */
  people: { email: string; firstAt: string; lastAt: string; opens: number; seconds: number; slidesReached: number; completed: boolean }[]
  recent: { at: string; email: string | null; device: 'phone' | 'tablet' | 'computer'; country: string | null; source: string; seconds: number; slidesReached: number; slideCount: number; completed: boolean }[]
}
export type ShareAnalytics = ShareAnalyticsBasic | ShareAnalyticsFull
/** what a protected link wants before it opens (sent with PASSWORD_REQUIRED / EMAIL_REQUIRED as `details.asks`) */
export interface ShareAsks { password: boolean; email: boolean }
export type ShareExpiry = 1 | 7 | 30 | 90 | null
/** One deck, many customers: the list attached to a deck, with each customer's own link and how often it was opened */
export interface CustomerLink { url: string; hasPassword: boolean; expiresAt: string | null; views: number; lastViewedAt: string | null }
export interface CustomerRowView { id: string; /** the cells, in the order of the list's columns */ values: string[]; link: CustomerLink | null }
export interface CustomerListView { title: string; columns: string[]; /** a gap's column by name, or null = left as written; a gap not in here takes the column with the same name */ mapping: Record<string, string | null>; nameColumn: string; rows: CustomerRowView[] }
export interface CustomerListAnswer { list: CustomerListView | null; /** customers a list may hold on this plan (0 = not included) */ limit: number }
export interface CustomerSheet { name: string; columns: string[]; rows: string[][]; more: number }
export interface PublicDeck { title: string; document: Presentation; watermark: boolean; /** the visitor had to type their email address to get in */ asksEmail: boolean }
export interface SaveResult {
  revision: number
  version: number
}
export interface VersionSummary {
  version: number
  createdAt: string
  createdBy: 'generation' | 'user' | 'restore' | 'ai_edit' | 'app'
  slides: number
}
export type AiEditCommand = 'rewrite' | 'shorten' | 'expand' | 'change_tone' | 'translate' | 'improve' | 'custom'
export interface AiEditResult {
  content: SlideContent
  creditsCharged: number
  model: string
  /** what the answer promises, as checkable facts about the deck (see AiAssistResult.expect) */
  requestId?: string
  expect?: Expectation[]
}

export type AiImageProposal = AiAssistResult['images'][number]
export interface AiAssistResult {
  reply: string
  /** the language the person wrote in, when it is not English (docs/EDIT_WITH_AI_NEXT_FEATURES.md §1): the editor translates the answer it builds into it */
  replyLanguage?: string
  /** it was stopped before anything was applied (pass C): by the person's Stop, or by the request's deadline */
  stopped?: 'person' | 'deadline'
  /** what the request did, in the past ("Read your request", "Rewrote 3 slides"): kept on the answer */
  steps?: string[]
  /** present when the answer changes the deck: the id the server holds this request under, and what the answer PROMISES as checkable facts about the deck (@prompttoppt/theme assist). The editor checks them on its live deck after applying, and reports the outcome; the server checks them again on the saved deck when it settles the credits */
  requestId?: string
  expect?: Expectation[]
  /** full replacement theme (null = unchanged) */
  theme: Theme | null
  edits: { slideId: string; content: SlideContent }[]
  /** new slides to insert (afterSlideId null = at the end, unless atStart); `id` is given by the server so other changes in the same answer can refer to the new slide */
  additions?: { afterSlideId: string | null; content: SlideContent; id?: string; atStart?: boolean }[]
  /** the assistant is asking which slide (or what) you mean; the reply is the question */
  ask?: boolean
  /** answers to the question, shown as buttons; each sends its `reply` as the next message (absent on the older assistant: the editor then offers its "which slide?" choices) */
  options?: { label: string; reply: string; /** a plan the person confirms by choosing this option: send it back as `confirm` */ confirm?: Restructure }[]
  /** slides to delete, move (after another slide; null = to the start), duplicate (as `newId`), lock or unlock */
  removals?: string[]
  moves?: { slideId: string; afterSlideId: string | null }[]
  duplicates?: { slideId: string; newId: string }[]
  locks?: { slideId: string; locked: boolean }[]
  transitions?: { slideId: string; to: { type: 'none' | 'fade' | 'slide' | 'zoom' | 'push' | 'wipe' | 'morph'; duration?: number; direction?: 'left' | 'right' | 'up' | 'down'; advanceAfter?: number } }[]
  /** speaker notes of slides arranged by hand or imported, written as they are */
  speakerNotes?: { slideId: string; text: string }[]
  /** empty slides for the person to fill in (afterSlideId null = before the first slide) */
  blanks?: { afterSlideId: string | null; newId: string }[]
  /** two-colour gradient backgrounds for single slides */
  gradients?: { slideId: string; from: string; to: string; kind?: 'radial'; angle?: number }[]
  blurs?: { slideId: string; blur: number }[]
  patterns?: { slideId: string; kind: 'dots' | 'grid' | 'lines' | 'diagonal' | null }[]
  /** one slide's background, as it is, put on other slides */
  backgroundCopies?: { fromSlideId: string; slideIds: string[] }[]
  /** background changes as the editor's background engine takes them (overlay, darker / lighter, a gradient's direction, a picture's fit and position, back to the design) */
  backgroundOps?: { slideId: string; op: BackgroundOp }[]
  /** slides whose pictures go: the background picture and the photos placed on them */
  clearPictures?: string[]
  /** pictures whose background was cut out: put the new picture where the old one was (on every slide it is on when it belongs to a Morph template) */
  pictureSwaps?: { slideId: string; elementId: string; url: string; alt: string; /** how the picture fills its frame (absent = shown whole) */ fit?: 'cover' | 'contain'; /** share of the new picture that is see-through, measured by the server when it made it */ transparentShare?: number; /** the person's own uploaded picture put in place (not a cut-out) */ replaced?: boolean; /** where the replacing picture came from: a free stock photo (absent = the person's own upload) */ source?: 'photo' | 'exchange' | undefined }[]
  /** objects changed in size, place, text or existence, as absolute values (the editor applies them with its own commands) */
  elementChanges?: ElementChange[]
  /** new background colours for single slides (applied with the editor's setSlideBackground, so the text stays readable) */
  backgrounds?: { slideId: string; color: string }[]
  /** free photos found for slides (the editor places each one: behind the slide, beside the text, or floating) */
  pictures?: { slideId: string; placement: 'background' | 'beside' | 'floating'; url: string; alt: string; source: 'stock' | 'library' | 'upload'; credit?: string; attribution?: PhotoCredit }[]
  /** slides whose text must be made readable on what is behind it (the editor recolours only the text that does not read) */
  readability?: string[]
  /** earlier assistant changes to put back (the editor holds the "before" of each) */
  reverts?: { change: number; part: 'all' | 'theme' | 'slide'; slideId?: string }[]
  /** pictures the user can confirm (generation is a separate, explicitly-paid step) */
  images: { slideId: string; slideNumber: number; placement: 'background' | 'beside' | 'floating'; prompt: string; alt: string }[]
  /** what was actually changed, human-readable */
  /** the user wants every slide rebuilt from their details: start a generation job with this brief (see createJob targetPresentationId) */
  rewrite?: { brief: string; picturesOnly?: boolean } | null
  /** sources attached to this message that the deck should now remember */
  sources?: { id: string; type: 'pdf' | 'url' | 'text'; title: string; url?: string }[]
  applied: string[]
  /** what was skipped or impossible (plan gates, locked slides, images…) */
  notes: string[]
  /** present / export / share prepared by the assistant: done only when the person presses the button the chat shows */
  uiAction?: { kind: 'present'; fromSlide: number } | { kind: 'export'; format: 'pptx' | 'pdf' | 'png' | 'jpg' | 'html'; /** only these slides (ids, and their numbers when the answer was made, for the button) */ slideIds?: string[]; slides?: number[] } | { kind: 'share'; /** invite them to view and comment only */ role?: 'viewer'; email?: string }
  /** "select …": the objects to select in the editor (on that slide); nothing in the deck changed */
  selectObjects?: { slideId: string; elementIds: string[] }
  /** the notes that are a part of the request NOT done (the reply then reads "Partly done" / "I couldn't") */
  refused?: string[]
  /** the notes that say a part was already so ("Nothing needed changing") */
  already?: string[]
  /** parts whose AI call failed (not done, not charged): their words and the slide they were for, for a "Try again" that runs just them */
  retry?: { text: string; slideId?: string }[]
  /** a plan limit is why something was refused: the reason, so the panel can offer the upgrade */
  upgrade?: string
  /** a big message was done step by step: send this (the parts still to do, in the person's words) to continue */
  continueWith?: string
  /** "add every chart and table of a source" is done in parts: the progress, and the button whose click sends `confirm` back with `reply` */
  continuation?: AiContinuation
  creditsCharged: number
  model: string
}

export type ImageStyle = 'photo' | 'illustration' | '3d' | 'minimal' | 'abstract' | 'watercolor'
export interface StockPhoto { id: string; provider: 'unsplash' | 'pexels'; thumb: string; full: string; alt: string; author: string; authorUrl?: string; pageUrl: string; trackUrl?: string; aspect?: number; attribution: PhotoCredit }
export interface ImageUsage {
  enabled: boolean
  deck: { used: number; max: number }
  month: { used: number; max: number }
}
export interface GeneratedImage {
  assetId: string
  /** unguessable capability URL, safe to store in the document */
  url: string
  mime: string
  creditsCharged: number
  model: string
  usage: Omit<ImageUsage, 'enabled'>
}

export interface FreeOutline { title: string; slides: { title: string; points: string[] }[] }
export interface FreeTranscript { title: string; words: number; timed: boolean; parts: { locator: string | null; text: string }[]; attachmentId: string }
/** "YouTube to PPT" from a link: Google's Gemini watched the public video; `parts` are the key points as a transcript (the same "Make slides" hand-off) */
export interface FreeYoutubeNotes extends FreeTranscript {
  url: string
  points: { heading: string; summary: string; start: string | null }[]
  language: string | null
  /** about how long the watched part was */
  minutes: number | null
  /** the video is longer than the limit (the plan's, or what the credits cover): the notes cover its first part, and `note` says so */
  partial: boolean
  note: string | null
  /** credits charged (0 without an account) */
  credits: number
}
export interface PublicReviews { count: number; average: number | null; items: { id: string; rating: number; body: string; name: string; role: string | null; createdAt: string }[] }
export interface MyReview { rating: number; body: string; displayName: string; role: string | null; status: 'pending' | 'approved' | 'rejected' }
/** an outline the free "make a deck from X" tools made by code from the material's own shape; the material is kept for an hour for "Make slides" */
export interface FreeMadeOutline extends FreeOutline {
  /** false: the text had no headings or lists, so it was split by paragraph */
  structured: boolean
  /** sections found beyond the most an outline shows (the deck still uses the whole material) */
  more: number
  attachmentId: string
}
export interface FreeWordOutline extends FreeMadeOutline { words: number; sections: number; tables: number }
/** a chart the Excel tool would draw from one table (picked by the same rule as Edit with AI: dates = line, shares of 100% = doughnut, else bars) */
export interface FreeSheetChart { type: 'bar' | 'line' | 'doughnut'; horizontal: boolean; label: string; labels: string[]; series: { name: string; values: (number | null)[] }[]; unit?: string; moreItems: number; /** a long table turned: the column the values come from, and the series not shown */ valueName?: string; moreSeries?: number }
export interface FreeSheetTable { title: string; where: string; rows: number; header: string[]; columns: { name: string; kind: 'number' | 'date' | 'text'; unit?: string }[]; sample: string[][]; chart: FreeSheetChart | null }
export interface FreeExcelResult { title: string; sheets: number; rows: number; tables: FreeSheetTable[]; moreTables: number; attachmentId: string }
export interface FreeTextOutline extends FreeMadeOutline { words: number; /** true when the text had no shape and the cheap AI outline made it */ ai: boolean }
export interface FreePictureRead { title: string; kind: string; text: string; /** credits charged (0 without an account) */ credits: number }
export interface FreeUrlOutline extends FreeMadeOutline { url: string; site: string; wikipedia: boolean; words: number; tables: number; sections: { heading: string; summary: string }[] }
/** a slide as the text AI free tools see it: its number in the file and its words */
export interface FreeSlideText { n: number; text: string }
/** read-slides: a .pptx or PDF of slides read into the text of each slide (no AI); the file is kept for an hour for the editor hand-off */
export interface FreeReadSlides { title: string; kind: 'pptx' | 'pdf'; slides: FreeSlideText[]; /** slides that already had speaker notes in the file */ withNotes: number; attachmentId: string }
export interface FreeSpeakerNotes {
  notes: { slide: number; text: string; /** seconds at `wordsPerMinute` */ seconds: number }[]
  totalSeconds: number; wordsPerMinute: number
  /** credits charged (0 without an account) */ credits: number
  /** the slides with their notes, kept for an hour for "Make a designed deck" */ attachmentId: string
}
/** one presentation topic idea: the same shape for the AI topic generator and the written topic lists (apps/web/lib/topic-ideas.ts) */
export interface TopicIdea { title: string; angle: string; type: 'informative' | 'persuasive' | 'case-study' | 'how-to' | 'debate' | 'research' | 'comparison' | 'story' }
export interface FreeTopicIdeas { ideas: TopicIdea[]; credits: number }
export interface FreePptSummary {
  title: string; summary: string; keyPoints: string[]; slides: { slide: number; line: string }[]
  slidesRead: number; slidesTotal: number; truncated: boolean; credits: number
}
export interface FreePdfResult extends FreeOutline { summary: string; keyPoints: string[]; mode: string; pages: number; attachmentId: string; truncated: boolean }

export interface DraftAttachment {
  id: string
  kind: 'pdf' | 'pptx' | 'docx' | 'xlsx' | 'csv' | 'email' | 'text' | 'url' | 'transcript'
  title: string
  chars: number
}

/** Comments on slides (C6). */
export interface CommentItem { id: string; authorId: string; authorName: string; body: string; createdAt: string; editedAt: string | null; mine: boolean }
export interface CommentThread { id: string; slideId: string; x: number | null; y: number | null; /** the object it is on (its pin follows the object); null = the slide or a spot on it */ elementId: string | null; status: 'open' | 'resolved'; createdAt: string; resolvedAt: string | null; resolvedByName: string | null; comments: CommentItem[] }
export interface CommentPerson { id: string; name: string; role: 'owner' | 'editor' | 'viewer' }
export interface CommentsData { threads: CommentThread[]; people: CommentPerson[]; unread: number; seenAt: string }

export interface SourceSummary {
  id: string
  type: 'text' | 'url' | 'pdf' | 'pptx' | 'docx' | 'xlsx' | 'csv' | 'email' | 'image' | 'transcript'
  title: string
  chunks: number
  /** the file's own pieces (a PowerPoint: the slides that have text); absent on older answers */
  parts?: number
  /** the same file was added before: this is the source the person already had (nothing read or charged again). It may be cited by another deck, so it is never deleted as "just added". */
  reused?: boolean
}

export type { Entitlements, PlanView, SubscriptionSummary, TopUpOffer }
/** GET /billing/change-preview (services/api billing/plan-change.ts) */
export interface ChangePreview {
  change: 'new' | 'extend' | 'upgrade' | 'current' | 'ending' | 'downgrade'
  /** unused credits of the current plan that move over now (they never expire) */
  moveCredits: number
  /** later months of the current plan that keep arriving after an upgrade */
  monthly: { credits: number; months: number; last: string } | null
}
export interface CheckoutSession {
  /** a subscription that renews by itself (rupees) */
  mode?: 'subscription'
  /** public Razorpay key id (the secret never leaves the server) */
  keyId: string
  subscriptionId: string
  currency: 'INR' | 'USD'
  amountMinor: number
  planName: string
  interval: 'month' | 'year'
  testMode: boolean
  /** true = show OUR test payment window instead of Razorpay's (the server runs with PAYMENTS_SIMULATOR) */
  simulated?: boolean
  prefill: { name: string; email: string }
}
/** A plan paid ONCE for a month or a year (US dollars, PayPal through Razorpay): a one-off order, no renewal (services/api billing/once.ts). */
export interface PurchaseSession {
  mode: 'once'
  keyId: string
  orderId: string
  purchaseId: string
  planName: string
  interval: 'month' | 'year'
  amountMinor: number
  currency: 'INR' | 'USD'
  testMode: boolean
  simulated?: boolean
  prefill: { name: string; email: string }
}
export interface PaymentSummary { id: string; amountMinor: number; currency: string; status: string; paidAt: string; planId: string | null }
/** What "use my brand" found on a company website. */
export interface BrandProfile {
  sourceUrl: string
  name: string | null
  colors: { primary: string | null; accent: string | null; accentDerived: boolean; palette: string[] }
  fonts: { heading: { family: string; original: string; exact: boolean } | null; body: { family: string; original: string; exact: boolean } | null; detected: string[] }
  /** saved on our side; width ÷ height */
  logo: { url: string; aspect: number } | null
  /** low = few brand signals on the page: check the result before applying */
  confidence: 'high' | 'low'
  /** the site's look where its CSS says it: a dark or light page, its buttons' corner roundness (px) */
  look?: { mode: 'light' | 'dark' | null; radius: number | null } | undefined
}
/** What "use my brand" found in an uploaded PowerPoint or PDF: the same card as a website, plus plain-language notes and whether the file can also give slide layouts. */
export interface BrandFileProfile {
  source: 'pptx' | 'pdf'
  fileName: string
  name: string | null
  colors: BrandProfile['colors']
  fonts: BrandProfile['fonts']
  logo: BrandProfile['logo']
  confidence: 'high' | 'low'
  /** what could not be read, what was replaced: shown to the person as it is */
  notes: string[]
  /** a PowerPoint also has slide layouts to keep as a design (Use a file's design); a PDF is a flat picture of each page */
  layouts: { available: boolean; reason: string }
}
/** A saved brand kit: colours, fonts, logo and pictures that "Apply" puts on a deck and new decks can be built in. */
export interface BrandKit {
  id: string
  name: string
  colors: { primary: string | null; accent: string | null; extra: string[] }
  fonts: { heading: string | null; body: string | null }
  logo: { url: string; aspect: number } | null
  images: { id: string; name: string; url: string; aspect: number }[]
  sourceUrl: string | null
  /** the brand's look: a dark or light page and its corner roundness (px); null = the deck's own */
  look: { mode: 'light' | 'dark' | null; radius: number | null }
  isDefault: boolean
  updatedAt: string
}
/** A theme made from a brand kit: a design in light or dark with the kit's colours, fonts and logo. `theme` is worked out from the kit as it is now. */
export interface BrandTheme {
  id: string
  name: string
  kitId: string
  kitName: string
  designId: string
  designName: string
  mode: 'light' | 'dark'
  theme: Theme
  createdAt: string
}
export interface BrandKitInput {
  name?: string
  primary?: string | null
  accent?: string | null
  extra?: string[]
  headingFont?: string | null
  bodyFont?: string | null
  sourceUrl?: string | null
  /** one of our own asset URLs, e.g. the logo a website lookup saved */
  logoUrl?: string
  /** the brand's look (null = the deck's own) */
  lookMode?: 'light' | 'dark' | null
  lookRadius?: number | null
}
export interface TopUpRecord { id: string; credits: number; amountMinor: number; currency: string; status: string; at: string }
export interface BillingOverview { subscription: SubscriptionSummary | null; payments: PaymentSummary[]; topUps?: TopUpRecord[]; billingEnabled: boolean; testMode: boolean; simulator?: boolean }
/** A one-off credit purchase in the browser: the same plan's credits again, at the same plan's price. */
export interface TopUpSession {
  keyId: string
  orderId: string
  topUpId: string
  credits: number
  amountMinor: number
  currency: 'INR' | 'USD'
  planName: string
  testMode: boolean
  simulated?: boolean
  prefill: { name: string; email: string }
}
export interface RazorpayOrderResult { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }
export type SimulatorOrderResult = ({ outcome: 'paid' } & RazorpayOrderResult) | { outcome: 'failed'; message: string }
export type SimulatorPayResult = ({ outcome: 'paid' } & RazorpayResult) | { outcome: 'failed'; message: string }
export interface RazorpayResult { razorpay_payment_id: string; razorpay_subscription_id: string; razorpay_signature: string }
export interface PlansResponse {
  currency: 'INR' | 'USD'
  country: string | null
  plans: PlanView[]
}

export interface UsageFilters {
  from?: string
  to?: string
  provider?: string
  model?: string
  requestType?: string
  environment?: 'development' | 'staging' | 'production'
  status?: 'success' | 'error'
  userId?: string
  country?: string
}
export interface UsageSummary {
  calls: number; successCalls: number; failedCalls: number; failureRate: number
  inputTokens: number; outputTokens: number; cachedTokens: number; reasoningTokens: number; totalTokens: number; images: number
  costUsd: number; reportedCostUsd: number; reportedCalls: number
  p50LatencyMs: number; p95LatencyMs: number; activeUsers: number; jobs: number; avgTokensPerJob: number; costPerJobUsd: number
}
export interface UsagePoint { t: string; calls: number; inputTokens: number; outputTokens: number; cachedTokens: number; reasoningTokens: number; costUsd: number; failed: number }
export type UsageDimension = 'model' | 'provider' | 'requestType' | 'user' | 'country' | 'status' | 'environment'
export interface UsageRow { key: string; label: string | null; calls: number; inputTokens: number; outputTokens: number; cachedTokens: number; reasoningTokens: number; totalTokens: number; costUsd: number; failed: number; avgLatencyMs: number }

const qs = (o: object) => {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(o)) if (v !== undefined && v !== '') p.set(k, String(v))
  const s = p.toString()
  return s ? `?${s}` : ''
}

/** What kind of failure it is (decides what the person is told and whether trying again can help). */
export type ErrorCategory = 'network' | 'server' | 'auth' | 'limit' | 'plan' | 'conflict' | 'not_found' | 'invalid' | 'ai'

/**
 * Every failure of a request, as one shape. HTTP errors carry the server's code and words; a request that got NO answer is one too (status 0:
 * NETWORK_OFFLINE, NETWORK_UNREACHABLE, NETWORK_TIMEOUT), so no caller has to recognise a raw TypeError. `requestId` is the id this request was sent
 * with (the server logs it), `retryAfterMs` the wait the server asked for (429/503).
 */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: Record<string, unknown>,
    public readonly requestId?: string,
    public readonly retryAfterMs?: number,
  ) {
    super(message)
  }
  get category(): ErrorCategory {
    if (this.status === 0) return 'network'
    if ((GATE_CODES as readonly string[]).includes(this.code)) return 'plan'
    if (this.status === 401 || this.code === 'SESSION_CHANGED') return 'auth'
    if (this.status === 429 || this.code === 'BUSY') return 'limit'
    if (this.status === 409) return 'conflict'
    if (this.status === 404) return 'not_found'
    if (/^AI_|^IMAGE_/.test(this.code)) return 'ai'
    if (this.status >= 500) return 'server'
    return 'invalid'
  }
  /** trying the same request again later can work (no answer, the server failed or was busy, a rate limit) */
  get retryable(): boolean {
    const c = this.category
    return c === 'network' || c === 'server' || c === 'limit' || (c === 'ai' && this.status >= 500)
  }
}

/** the request got no answer: why, in the person's words (the browser's own text is never shown) */
function networkError(e: unknown, timedOut: boolean, requestId: string): ApiError {
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false
  if (timedOut) return new ApiError(0, 'NETWORK_TIMEOUT', 'The server took too long to answer.', undefined, requestId)
  if (offline) return new ApiError(0, 'NETWORK_OFFLINE', 'You are offline.', undefined, requestId)
  return new ApiError(0, 'NETWORK_UNREACHABLE', 'SlidesDone could not be reached.', { cause: e instanceof Error ? e.name : 'unknown' }, requestId)
}

/** Retry-After in ms (seconds or an HTTP date), capped at 5 minutes */
function retryAfter(res: Response): number | undefined {
  const v = res.headers.get('Retry-After')
  if (!v) return undefined
  const secs = Number(v)
  const ms = Number.isFinite(secs) ? secs * 1000 : Date.parse(v) - Date.now()
  return Number.isFinite(ms) && ms > 0 ? Math.min(ms, 300_000) : undefined
}

const newRequestId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`)

type Envelope<T> = { success: true; data: T } | { success: false; error: { code: string; message: string; details?: Record<string, unknown> } }

/** Plan/credit refusals the UI should answer with an upgrade or top-up prompt. */
/** A plan gate the server named. The narrowed `code` lets the UI offer the right thing (more credits vs a bigger plan). */
export const isGateError = (e: unknown): e is ApiError & { code: GateCode } => e instanceof ApiError && (GATE_CODES as readonly string[]).includes(e.code)

const customersPath = (deckId: string, rest = '') => `/api/v1/presentations/${encodeURIComponent(deckId)}/customers${rest}`
/** the name of a file the server sent: the real one (any language) is in filename*, RFC 6266; filename is only an ASCII fallback */
function filenameOf(res: Response, fallback: string): string {
  const cd = res.headers.get('Content-Disposition') ?? ''
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(cd)?.[1]
  return (encoded ? (() => { try { return decodeURIComponent(encoded) } catch { return null } })() : null) ?? /filename="([^"]+)"/.exec(cd)?.[1] ?? fallback
}

export function createApiClient({ apiUrl, sessionUser, onSessionChanged, onOutcome }: ApiClientConfig) {
  const base = apiUrl.replace(/\/$/, '')

  /**
   * Every request goes through here: an id (X-Request-Id, logged by the server, echoed back), a time limit for its kind, and NO answer turned into an
   * ApiError like any other failure. The caller's own signal (a Cancel button) still cancels: that is rethrown as the AbortError it is.
   */
  async function send(path: string, init: RequestInit, kind: RequestKind, timeoutMs?: number): Promise<{ res: Response; requestId: string }> {
    const method = (init.method ?? 'GET').toUpperCase()
    const requestId = newRequestId()
    const limitMs = timeoutMs ?? TIMEOUTS[kind]
    const timer = typeof AbortController !== 'undefined' ? new AbortController() : null
    const t = timer ? setTimeout(() => timer.abort(), limitMs) : null
    const own = init.signal ?? null
    const signal = timer ? (own ? (typeof AbortSignal.any === 'function' ? AbortSignal.any([own, timer.signal]) : own) : timer.signal) : own
    const started = Date.now()
    const expected = method === 'GET' || method === 'HEAD' ? null : (sessionUser?.() ?? null)
    try {
      const res = await fetch(`${base}${path}`, {
        ...init,
        credentials: 'include', // session cookie (httpOnly) travels cross-origin
        ...(signal ? { signal } : {}),
        // FormData sets its own multipart boundary header; everything else is JSON
        headers: { ...(init.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), 'X-Request-Id': requestId, ...(expected ? { 'X-Session-User': expected } : {}), ...(init.headers as Record<string, string> | undefined) },
      })
      onOutcome?.({ kind: 'answer', status: res.status, fromApi: (res.headers.get('Content-Type') ?? '').includes('application/json') || res.ok, ms: Date.now() - started, method, limitMs })
      return { res, requestId }
    } catch (e) {
      if (own?.aborted) throw e // the person cancelled: not a failure of the connection
      const timedOut = !!timer?.signal.aborted
      onOutcome?.({ kind: timedOut ? 'timeout' : 'network', status: 0, fromApi: false, ms: Date.now() - started, method, limitMs })
      throw networkError(e, timedOut, requestId)
    } finally {
      if (t) clearTimeout(t)
    }
  }

  async function failure(res: Response, requestId: string): Promise<ApiError> {
    const body = (await res.json().catch(() => null)) as Envelope<never> | null
    const err = body && !body.success ? body.error : { code: res.status >= 500 ? 'SERVER_UNAVAILABLE' : 'HTTP_ERROR', message: res.status >= 500 ? 'The server is not available right now.' : res.statusText }
    if (err.code === 'SESSION_CHANGED') onSessionChanged?.()
    return new ApiError(res.status, err.code, err.message, 'details' in err ? err.details : undefined, res.headers.get('X-Request-Id') ?? requestId, retryAfter(res))
  }

  async function request<T>(path: string, init: RequestInit = {}, opts: { kind?: RequestKind; timeoutMs?: number } = {}): Promise<T> {
    const method = (init.method ?? 'GET').toUpperCase()
    const kind: RequestKind = opts.kind ?? (init.body instanceof FormData ? 'upload' : method === 'GET' || method === 'HEAD' ? 'read' : 'write')
    const { res, requestId } = await send(path, init, kind, opts.timeoutMs)
    if (!res.ok) throw await failure(res, requestId)
    const body = (await res.json().catch(() => null)) as Envelope<T> | null
    if (!body || !body.success) throw body && !body.success ? new ApiError(res.status, body.error.code, body.error.message, body.error.details, requestId) : new ApiError(res.status, 'BAD_ANSWER', 'The server sent an answer that could not be read.', undefined, requestId)
    return body.data
  }

  /** A POST that answers with a file (a picture) instead of JSON; errors still come as the usual envelope. */
  async function postForBlob(path: string, payload: unknown, signal?: AbortSignal): Promise<{ blob: Blob; headers: Headers }> {
    const { res, requestId } = await send(path, { method: 'POST', body: JSON.stringify(payload), ...(signal ? { signal } : {}) }, 'ai')
    if (!res.ok) throw await failure(res, requestId)
    return { blob: await res.blob(), headers: res.headers }
  }

  return {
    /** Better Auth client: signIn.email, signUp.email, signIn.social, signOut, useSession */
    auth: createAuthClient({ baseURL: base }),

    /** Returns null when anonymous instead of throwing. */
    async me(): Promise<CurrentUser | null> {
      try {
        return await request<CurrentUser>('/api/v1/me')
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null
        throw e
      }
    },

    /** Another app (Claude, ChatGPT) asking for access: what it calls itself. */
    async connectingApp(clientId: string): Promise<{ name: string }> {
      const { res, requestId } = await send(`/api/auth/oauth2/public-client?client_id=${encodeURIComponent(clientId)}`, {}, 'read')
      if (!res.ok) throw await failure(res, requestId)
      const name = ((await res.json()) as { client_name?: string }).client_name
      if (!name) throw new ApiError(res.status, 'BAD_ANSWER', 'The app did not give its name.', undefined, requestId)
      return { name }
    },
    /** The person's answer to that app, for the signed request the page was opened with (signedRequest). Returns where the browser goes next: back to the app. */
    async answerConnectingApp(oauthQuery: string, accept: boolean): Promise<string> {
      const { res, requestId } = await send('/api/auth/oauth2/consent', { method: 'POST', body: JSON.stringify({ accept, oauth_query: oauthQuery }) }, 'write')
      if (!res.ok) throw await failure(res, requestId)
      const url = ((await res.json()) as { url?: string }).url ?? ''
      if (!URL.canParse(url) || /^(javascript|data|vbscript|blob|file):/i.test(url)) throw new ApiError(res.status, 'BAD_ANSWER', 'The app did not say where to go back to.', undefined, requestId)
      return url
    },

    /** Saves the answer to "Which of these best describes you?" on the signed-in person's account. */
    setPersona: (persona: Persona) => request<{ persona: Persona }>('/api/v1/me/persona', { method: 'PUT', body: JSON.stringify({ persona }) }),

    /** Public free tools (no login; rate- and spend-limited server-side). */
    freeOutline: (b: { topic: string; kind?: string; audience?: string; slides?: number; language?: string }) =>
      request<FreeOutline>('/api/v1/free-tools/outline', { method: 'POST', body: JSON.stringify(b) }),
    /** Support page: a message (with up to 3 screenshots) for the owner; no sign-in needed. `website` is a hidden field real people leave empty. */
    sendSupport: (b: { email: string; message: string; files: File[]; website?: string }) => {
      const body = new FormData()
      body.set('email', b.email); body.set('message', b.message); body.set('website', b.website ?? '')
      for (const f of b.files) body.append('files', f)
      return request<{ id: string }>('/api/v1/support', { method: 'POST', body })
    },
    /** Free tool: crawl a public website and get its sitemap.xml (no sign-in, no AI). */
    freeSitemap: (b: SitemapRequest) => request<SitemapResponse>('/api/v1/free-tools/sitemap', { method: 'POST', body: JSON.stringify(b) }),
    /** Free tool: clean a transcript the visitor pasted from YouTube (or a caption file's text) and keep it for the editor hand-off. */
    freeTranscript: (body: { text: string; title?: string }) =>
      request<FreeTranscript>('/api/v1/free-tools/transcript', { method: 'POST', body: JSON.stringify(body) }),
    /** Free tool: key points of a PUBLIC YouTube video from its link (Google's Gemini API watches it); kept for an hour for the editor hand-off. Signed in = credits. */
    freeYoutubeNotes: (body: { url: string; language?: string }) =>
      request<FreeYoutubeNotes>('/api/v1/free-tools/youtube-notes', { method: 'POST', body: JSON.stringify(body) }),
    /** Approved customer reviews for the website (public). */
    reviews: () => request<PublicReviews>('/api/v1/reviews'),
    myReview: () => request<MyReview | null>('/api/v1/reviews/mine'),
    /** Needs at least one presentation; new and edited reviews wait for the owner's approval before they are shown. */
    saveMyReview: (b: { rating: number; body: string; displayName: string; role?: string }) => request<{ status: 'pending' }>('/api/v1/reviews/mine', { method: 'PUT', body: JSON.stringify(b) }),
    deleteMyReview: () => request<null>('/api/v1/reviews/mine', { method: 'DELETE' }),
    /** Free tool: a small recording of the visitor's own is transcribed (no account; a few a day). */
    freeMedia: (file: File) => {
      const body = new FormData()
      body.set('file', file)
      return request<FreeTranscript>('/api/v1/free-tools/media', { method: 'POST', body })
    },
    /** Free tool: a video / Reel script becomes a slide outline (and is kept for an hour for the editor hand-off). */
    freeScript: (b: { script: string; kind?: 'reel' | 'youtube' | 'talk' | 'podcast'; language?: string }) =>
      request<FreeOutline & { attachmentId: string }>('/api/v1/free-tools/script', { method: 'POST', body: JSON.stringify(b) }),
    /** Free tools' file step: a .pptx or PDF of slides → the text of each slide (no AI). */
    freeReadSlides: (file: File) => {
      const body = new FormData()
      body.set('file', file)
      return request<FreeReadSlides>('/api/v1/free-tools/read-slides', { method: 'POST', body })
    },
    /** Free tool: speaker notes for up to 30 slides (signed in = credits per started 10 slides). */
    freeSpeakerNotes: (b: { slides: FreeSlideText[]; title?: string; length?: 'short' | 'normal' | 'detailed'; tone?: string; context?: string; language?: string }) =>
      request<FreeSpeakerNotes>('/api/v1/free-tools/speaker-notes', { method: 'POST', body: JSON.stringify(b) }),
    /** Free tool: 20 presentation topic ideas; `avoid` = the titles already shown ("More ideas"). */
    freeTopicIdeas: (b: { subject: string; audience?: 'school' | 'college' | 'work' | 'general'; level?: string; country?: string; avoid?: string[]; language?: string }) =>
      request<FreeTopicIdeas>('/api/v1/free-tools/topic-ideas', { method: 'POST', body: JSON.stringify(b) }),
    /** Free tool: a summary of a deck's slides (from freeReadSlides). */
    freePptSummary: (b: { slides: FreeSlideText[]; /** how many slides with text the file has (the slides sent can be only its first part) */ total?: number; title?: string; language?: string }) =>
      request<FreePptSummary>('/api/v1/free-tools/ppt-summary', { method: 'POST', body: JSON.stringify(b) }),
    freePdf: (file: File, mode: string, language?: string) => {
      const body = new FormData()
      body.set('file', file)
      body.set('mode', mode)
      if (language) body.set('language', language)
      return request<FreePdfResult>('/api/v1/free-tools/pdf', { method: 'POST', body })
    },
    /** Free tools that make a deck from what the visitor brings (no account; previews made by code, kept an hour for "Make slides"). */
    freeWord: (file: File) => { const body = new FormData(); body.set('file', file); return request<FreeWordOutline>('/api/v1/free-tools/word', { method: 'POST', body }) },
    freeExcel: (file: File) => { const body = new FormData(); body.set('file', file); return request<FreeExcelResult>('/api/v1/free-tools/excel', { method: 'POST', body }) },
    /** `from`: a pasted AI chat answer, rough notes (an AI outline only when they have no shape), or the text read from pictures */
    freeTextOutline: (b: { text: string; from: 'chat' | 'notes' | 'pictures'; language?: string }) => request<FreeTextOutline>('/api/v1/free-tools/text-outline', { method: 'POST', body: JSON.stringify(b) }),
    /** a photo of notes, a whiteboard or a slide read by AI (a few a day without an account; signed in = credits) */
    freePicture: (file: File) => { const body = new FormData(); body.set('file', file); return request<FreePictureRead>('/api/v1/free-tools/picture', { method: 'POST', body }) },
    freeUrl: (b: { url: string }) => request<FreeUrlOutline>('/api/v1/free-tools/url', { method: 'POST', body: JSON.stringify(b) }),
    /** Landing page → stores the prompt server-side; returns an opaque id to put in the redirect URL. */
    createDraft: (prompt: string, attachmentIds: string[] = []) =>
      request<{ id: string; expiresInSeconds: number }>('/api/v1/drafts', { method: 'POST', body: JSON.stringify({ prompt, attachmentIds }) }),
    /** Landing page, before login: attach a PDF / PowerPoint (.pptx) / text file. Parsed immediately; bad files are rejected with a reason. */
    addDraftFile: (file: File) => {
      const body = new FormData()
      body.set('file', file)
      return request<DraftAttachment>('/api/v1/drafts/attachments', { method: 'POST', body })
    },
    /** Landing page, before login: a reference website (fetched and read immediately). */
    addDraftLink: (url: string) => request<DraftAttachment>('/api/v1/drafts/attachments/link', { method: 'POST', body: JSON.stringify({ url }) }),

    /** Editor → after login, exchanges the draft id for the prompt (single use, owner-bound). */
    /** The lengths a deck from this template can have for this request (scenes it cannot fill are left out; shorter decks drop the least important scenes). */
    morphLengths: (templateId: string, prompt: string, analysis: PromptAnalysis) =>
      request<{ template: string; lengths: number[]; fullLength: number; leftOut: { scene: string; title: string }[]; tooLong: boolean }>('/api/v1/generation/morph-lengths', { method: 'POST', body: JSON.stringify({ templateId, prompt, analysis }) }),
    /** Which designed Morph template fits this request, or none (then the deck is designed from the topic). Gold and Premium. */
    matchMorph: (prompt: string, analysis: PromptAnalysis) =>
      request<MorphDecision>('/api/v1/generation/morph-match', { method: 'POST', body: JSON.stringify({ prompt, analysis }) }),
    /** the figures for the charts a request asks for: what was given, then a free Wikipedia lookup (lookup), checked; Gold and Premium are then offered a web search */
    findFigures: (prompt: string, analysis: PromptAnalysis, sourceIds: string[] = [], lookup = true) =>
      request<FiguresReport>('/api/v1/generation/figures', { method: 'POST', body: JSON.stringify({ prompt, analysis, sourceIds, lookup }) }, { kind: 'ai' }),
    analyze: (prompt: string, sourceIds: string[] = [], language?: string) =>
      request<AnalyzeResult>('/api/v1/generation/analyze', { method: 'POST', body: JSON.stringify({ prompt, sourceIds, ...(language ? { language } : {}) }) }),
    createJob: (input: CreateJobInput) => request<JobView>('/api/v1/generation/jobs', { method: 'POST', body: JSON.stringify(input) }),
    /** How the writing of a deck is going while slides are still being written (null when no generation wrote it). */
    /** a rewrite of this deck that is still running (owner only), to show its progress again after a refresh */
    runningRewrite: (id: string) => request<{ jobId: string; status: JobView['status']; picturesOnly: boolean } | null>(`/api/v1/presentations/${encodeURIComponent(id)}/rewrite`),
    deckBuild: (id: string) => request<{ jobId: string; status: JobView['status']; progress: number; error: string | null } | null>(`/api/v1/presentations/${encodeURIComponent(id)}/build`),
    getJob: (id: string) => request<JobView>(`/api/v1/generation/jobs/${encodeURIComponent(id)}`),
    cancelJob: (id: string) => request<JobView>(`/api/v1/generation/jobs/${encodeURIComponent(id)}/cancel`, { method: 'POST' }),
    listPresentations: (projectId?: string) => request<PresentationSummary[]>(`/api/v1/presentations${projectId ? `?projectId=${encodeURIComponent(projectId)}` : ''}`),
    /** New deck from a template design (or blank when templateId is omitted). Premium designs need Pro (server-enforced). */
    createPresentation: (body: { templateId?: string; title?: string; aspectRatio?: AspectRatio; projectId?: string; blank?: boolean; /** the same id after a lost answer gets the deck already made */ requestId?: string }) =>
      request<{ id: string }>('/api/v1/presentations', { method: 'POST', body: JSON.stringify(body) }),
    moveToProject: (deckId: string, projectId: string | null) => request<{ id: string; projectId: string | null }>(`/api/v1/presentations/${encodeURIComponent(deckId)}/project`, { method: 'PUT', body: JSON.stringify({ projectId }) }),
    listProjects: () => request<ProjectSummary[]>('/api/v1/projects'),
    createProject: (name: string) => request<ProjectSummary>('/api/v1/projects', { method: 'POST', body: JSON.stringify({ name }) }),
    renameProject: (id: string, name: string) => request<{ id: string; name: string }>(`/api/v1/projects/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ name }) }),
    deleteProject: (id: string) => request<null>(`/api/v1/projects/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    /** Server-Sent Events URL for live editing of one deck (EventSource must be opened with `withCredentials`). */
    /** Server-Sent Events of what one AI assistant request is doing now ("stage" events, then "end"); open with `withCredentials` before sending the request */
    assistProgressUrl: (id: string, requestId: string) => `${base}/api/v1/presentations/${encodeURIComponent(id)}/ai-assist/${encodeURIComponent(requestId)}/progress`,
    liveUrl: (id: string, clientId: string) => `${base}/api/v1/presentations/${encodeURIComponent(id)}/live?client=${encodeURIComponent(clientId)}`,
    sendPresence: (id: string, body: { clientId: string; slideId: string | null; selection: string[]; editing: string | null; cursor: { x: number; y: number } | null }) =>
      request<{ ok: true }>(`/api/v1/presentations/${encodeURIComponent(id)}/live/presence`, { method: 'POST', body: JSON.stringify(body), keepalive: true }),
    /** View-only link (plans with live preview) and collaborators (paid plans). Owner-only. */
    getShareAnalytics: (id: string, days: 7 | 30 | 90 = 30) => request<ShareAnalytics>(`/api/v1/presentations/${encodeURIComponent(id)}/analytics?days=${days}`),
    clearShareAnalytics: (id: string) => request<{ cleared: number }>(`/api/v1/presentations/${encodeURIComponent(id)}/analytics`, { method: 'DELETE' }),
    /** viewer page: a visit began (never throws into the page: callers swallow errors) */
    shareViewStart: (token: string, body: { vid: string; referrer?: string; vw?: number }, access?: string) => request<{ viewId: string | null; ignored?: string }>(`/api/v1/public/share/${encodeURIComponent(token)}/analytics/start`, { method: 'POST', body: JSON.stringify(body), ...(access ? { headers: { 'X-Share-Access': access } } : {}) }),
    /** viewer page: seconds spent per slide since the last report; `keepalive` lets it finish while the tab closes */
    shareViewPing: (token: string, body: { viewId: string; vid: string; slides: { id: string; ms: number }[] }, access?: string) => request<{ ok: boolean }>(`/api/v1/public/share/${encodeURIComponent(token)}/analytics/ping`, { method: 'POST', body: JSON.stringify(body), keepalive: true, ...(access ? { headers: { 'X-Share-Access': access } } : {}) }),
    /** the last report of a visit, sent while the tab closes: a plain-text body needs no preflight, so the browser delivers it. Returns false when the browser would not queue it. */
    shareViewBeacon: (token: string, body: { viewId: string; vid: string; slides: { id: string; ms: number }[]; access?: string }): boolean => {
      try { return typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function' && navigator.sendBeacon(`${base}/api/v1/public/share/${encodeURIComponent(token)}/analytics/ping`, new Blob([JSON.stringify(body)], { type: 'text/plain;charset=UTF-8' })) } catch { return false }
    },
    getShareLink: (id: string) => request<ShareLinkView>(`/api/v1/presentations/${encodeURIComponent(id)}/share`),
    createShareLink: (id: string, opts: { password?: string; expiresInDays?: ShareExpiry; asksEmail?: boolean } = {}) => request<ShareLinkView>(`/api/v1/presentations/${encodeURIComponent(id)}/share`, { method: 'POST', body: JSON.stringify(opts) }),
    emailShareLink: (id: string, emails: string[], message?: string) => request<{ sent: number; failed: number }>(`/api/v1/presentations/${encodeURIComponent(id)}/share/email`, { method: 'POST', body: JSON.stringify({ emails, ...(message ? { message } : {}) }) }),
    /** Paid plans: set or remove the password (`null` removes), set or clear the expiry (`null` clears). */
    updateShareLink: (id: string, body: { password?: string | null; expiresInDays?: ShareExpiry; asksEmail?: boolean }) => request<ShareLinkView>(`/api/v1/presentations/${encodeURIComponent(id)}/share`, { method: 'PATCH', body: JSON.stringify(body) }),
    revokeShareLink: (id: string) => request<ShareLinkView>(`/api/v1/presentations/${encodeURIComponent(id)}/share`, { method: 'DELETE' }),
    getCustomers: (id: string) => request<CustomerListAnswer>(customersPath(id)),
    /** reads the lists in an Excel or CSV file; nothing is kept until `saveCustomers` */
    readCustomers: (id: string, file: File) => { const body = new FormData(); body.set('file', file); return request<{ title: string; sheets: CustomerSheet[] }>(customersPath(id, '/read'), { method: 'POST', body }) },
    /** saves the list in place of the one the deck had; a customer in both keeps their link */
    saveCustomers: (id: string, list: { title: string; columns: string[]; rows: string[][]; mapping: Record<string, string | null>; nameColumn: string }) => request<CustomerListAnswer & { endedLinks: number }>(customersPath(id), { method: 'PUT', body: JSON.stringify(list) }),
    setCustomerChoices: (id: string, body: { mapping?: Record<string, string | null>; nameColumn?: string }) => request<CustomerListAnswer>(customersPath(id), { method: 'PATCH', body: JSON.stringify(body) }),
    deleteCustomers: (id: string) => request<CustomerListAnswer>(customersPath(id), { method: 'DELETE' }),
    saveCustomer: (id: string, rowId: string, values: string[]) => request<CustomerListAnswer>(customersPath(id, `/rows/${encodeURIComponent(rowId)}`), { method: 'PATCH', body: JSON.stringify({ values }) }),
    deleteCustomer: (id: string, rowId: string) => request<CustomerListAnswer>(customersPath(id, `/rows/${encodeURIComponent(rowId)}`), { method: 'DELETE' }),
    /** a link for every customer who has none; the links that are there stay as they are */
    createCustomerLinks: (id: string, opts: { password?: string; expiresInDays?: ShareExpiry } = {}) => request<CustomerListAnswer & { made: number }>(customersPath(id, '/links'), { method: 'POST', body: JSON.stringify(opts) }),
    endCustomerLinks: (id: string, rowId?: string) => request<CustomerListAnswer & { ended: number }>(customersPath(id, `/links${rowId ? `?row=${encodeURIComponent(rowId)}` : ''}`), { method: 'DELETE' }),
    /** one customer's PowerPoint file */
    async customerPptx(id: string, rowId: string): Promise<{ blob: Blob; filename: string }> {
      const { res, requestId } = await send(customersPath(id, `/rows/${encodeURIComponent(rowId)}/pptx`), { method: 'POST' }, 'export')
      if (!res.ok) throw await failure(res, requestId)
      return { blob: await res.blob(), filename: filenameOf(res, 'presentation.pptx') }
    },
    listMembers: (id: string) => request<{ members: MemberView[]; limit: number }>(`/api/v1/presentations/${encodeURIComponent(id)}/members`),
    inviteMember: (id: string, email: string, role: 'editor' | 'viewer' = 'editor') => request<MemberView>(`/api/v1/presentations/${encodeURIComponent(id)}/members`, { method: 'POST', body: JSON.stringify({ email, role }) }),
    setMemberRole: (id: string, memberId: string, role: 'editor' | 'viewer') => request<MemberView>(`/api/v1/presentations/${encodeURIComponent(id)}/members/${encodeURIComponent(memberId)}`, { method: 'PATCH', body: JSON.stringify({ role }) }),
    removeMember: (id: string, memberId: string) => request<unknown>(`/api/v1/presentations/${encodeURIComponent(id)}/members/${encodeURIComponent(memberId)}`, { method: 'DELETE' }),
    leaveDeck: (id: string) => request<unknown>(`/api/v1/presentations/${encodeURIComponent(id)}/members/me`, { method: 'DELETE' }),
    getInvite: (token: string) => request<InvitePreview>(`/api/v1/invites/${encodeURIComponent(token)}`),
    acceptInvite: (token: string) => request<{ presentationId: string }>(`/api/v1/invites/${encodeURIComponent(token)}/accept`, { method: 'POST' }),
    listShared: () => request<SharedDeck[]>('/api/v1/shared'),
    /** Public (no login): what a share link shows. */
    getPublicDeck: (token: string, access?: string) => request<PublicDeck>(`/api/v1/public/share/${encodeURIComponent(token)}`, access ? { headers: { 'X-Share-Access': access } } : {}),
    unlockPublicDeck: (token: string, given: { password?: string; email?: string }) => request<{ access: string | null }>(`/api/v1/public/share/${encodeURIComponent(token)}/unlock`, { method: 'POST', body: JSON.stringify(given) }),
    getPresentation: (id: string) => request<LoadedPresentation>(`/api/v1/presentations/${encodeURIComponent(id)}`),
    /** the deck only if it is newer than `since` (a revision number); otherwise `{ unchanged: true }` without reading the document */
    getPresentationIfChanged: (id: string, since: number) => request<LoadedPresentation | { unchanged: true; revision: number }>(`/api/v1/presentations/${encodeURIComponent(id)}?since=${since}`),

    comments: (id: string) => request<CommentsData>(`/api/v1/presentations/${encodeURIComponent(id)}/comments`),
    addComment: (id: string, body: { slideId: string; x?: number; y?: number; elementId?: string; body: string }) => request<{ threadId: string; commentId: string }>(`/api/v1/presentations/${encodeURIComponent(id)}/comments`, { method: 'POST', body: JSON.stringify(body) }),
    replyComment: (id: string, threadId: string, body: string) => request<{ commentId: string }>(`/api/v1/presentations/${encodeURIComponent(id)}/comments/${encodeURIComponent(threadId)}/replies`, { method: 'POST', body: JSON.stringify({ body }) }),
    setThreadStatus: (id: string, threadId: string, status: 'open' | 'resolved') => request<{ status: string }>(`/api/v1/presentations/${encodeURIComponent(id)}/comments/${encodeURIComponent(threadId)}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    editComment: (id: string, commentId: string, body: string) => request<{ ok: boolean }>(`/api/v1/presentations/${encodeURIComponent(id)}/comments/items/${encodeURIComponent(commentId)}`, { method: 'PATCH', body: JSON.stringify({ body }) }),
    deleteComment: (id: string, commentId: string) => request<{ deleted: boolean }>(`/api/v1/presentations/${encodeURIComponent(id)}/comments/items/${encodeURIComponent(commentId)}`, { method: 'DELETE' }),
    markCommentsSeen: (id: string) => request<{ seenAt: string }>(`/api/v1/presentations/${encodeURIComponent(id)}/comments/seen`, { method: 'POST', body: '{}' }),
    addTextSource: (text: string, title?: string) => request<SourceSummary>('/api/v1/sources/text', { method: 'POST', body: JSON.stringify({ text, ...(title ? { title } : {}) }) }),
    /** Wikipedia (paid plans, free) or live web search (Gold and Premium, costs credits): the facts come back as ready-made sources. */
    research: (body: { query: string; mode: 'wikipedia' | 'web'; language?: string; requestId: string }) =>
      request<ResearchResult>('/api/v1/sources/research', { method: 'POST', body: JSON.stringify(body) }, { kind: 'ai' }),
    /** Image to deck: a JPG / PNG / WebP is read by AI into a text source (4 credits; refunded if it fails). The picture itself is not stored. */
    /** `requestId`: the same id for the same file while it is being sent, so a retry after a lost answer is never read or charged twice (the server answers IN_PROGRESS, then the source) */
    addImageSource: (file: File, requestId?: string) => {
      const body = new FormData()
      body.set('file', file)
      if (requestId) body.set('requestId', requestId)
      return request<SourceSummary & { creditsCharged: number; reused?: boolean }>('/api/v1/sources/image', { method: 'POST', body })
    },
    /** Fetch a web page source again: a changed page is saved as a NEW version (the first is kept), an unchanged one is not. */
    refetchSource: (id: string) => request<VersionResult>(`/api/v1/sources/${encodeURIComponent(id)}/refetch`, { method: 'POST' }),
    /** Replace a file source with a new file: saved as the next version, the earlier one is kept. */
    replaceSource: (id: string, file: File) => { const body = new FormData(); body.set('file', file); return request<VersionResult>(`/api/v1/sources/${encodeURIComponent(id)}/replace`, { method: 'POST', body }) },
    /** What changed between two versions (default: this one and the one before it). */
    sourceDiff: (id: string, against?: string) => request<SourceDiff>(`/api/v1/sources/${encodeURIComponent(id)}/diff${against ? `?against=${encodeURIComponent(against)}` : ''}`),
    /** One page of a PDF source drawn as a picture by the browser (with the page's text and the file's page count): its printed chart and table values are read into that source (1 picture's price; refunded when nothing is found). */
    readPdfPage: (sourceId: string, body: { picture: Blob; page: number; pages: number; text: string }) => {
      const form = new FormData()
      form.set('file', new File([body.picture], `page-${body.page}.png`, { type: 'image/png' }))
      form.set('page', String(body.page)); form.set('pages', String(body.pages)); form.set('text', body.text)
      return request<{ page: number; tables: number; text: boolean; charged: number; message: string }>(`/api/v1/sources/${encodeURIComponent(sourceId)}/page-picture`, { method: 'POST', body: form })
    },
    /** A PDF that is a scan has no text: this makes its (empty, free) source so its pages can be read into it as pictures. */
    addScannedPdfSource: (title: string, pages: number) => request<SourceSummary>('/api/v1/sources/pdf-scanned', { method: 'POST', body: JSON.stringify({ title, pages }) }),
    /** A video transcript (YouTube "Show transcript" text) or the text of a caption file; the optional YouTube link is kept so slides can cite the video. */
    addTranscriptSource: (body: { text: string; title?: string; url?: string }) =>
      request<SourceSummary>('/api/v1/sources/transcript', { method: 'POST', body: JSON.stringify(body) }),
    /** Video to slides: the person's own audio / video recording is transcribed by AI into a timed source (6 credits per started 4 MB, refunded if it fails). The file itself is not stored. */
    /** `requestId`: the same id for the same file while it is being sent, so a retry after a lost answer is never read or charged twice (the server answers IN_PROGRESS, then the source) */
    addMediaSource: (file: File, requestId?: string) => {
      const body = new FormData()
      body.set('file', file)
      if (requestId) body.set('requestId', requestId)
      return request<SourceSummary & { creditsCharged: number; reused?: boolean }>('/api/v1/sources/media', { method: 'POST', body })
    },
    /**
     * Video to slides for big recordings (up to 200 MB / 90 min, signed in, 3 credits per started minute, refunded if it fails):
     * sent in 8 MB parts (each retried), then the server works in the background while this polls. `onNote` gets plain progress text.
     */
    /**
     * A video or long recording: sent in parts, then prepared in the background. `key` is this file's id in this browser (see the editor's stableKey): sending the same file
     * again CONTINUES its upload from the parts the server already has, or follows the job it already started, so a dropped connection or a refresh never means starting over
     * or paying twice. Only a cancel (`signal`) or a refusal cancels the job; a lost connection leaves it for the next try.
     */
    async addVideoSource(file: File, onNote?: (note: string) => void, signal?: AbortSignal, key?: string): Promise<SourceSummary & { creditsCharged: number; reused?: boolean }> {
      const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
      const stop = () => { if (signal?.aborted) throw new ApiError(0, 'CANCELLED', 'Cancelled.') }
      const lost = (e: unknown) => e instanceof ApiError && e.category === 'network'
      const made = await request<{ id: string; partBytes: number; partsTotal: number; partsReceived: number; status: string; resumed: boolean }>('/api/v1/media/uploads', { method: 'POST', body: JSON.stringify({ filename: file.name, bytes: file.size, ...(key ? { key } : {}) }) })
      const enc = encodeURIComponent(made.id)
      let phase: 'upload' | 'prepare' = made.status === 'uploading' ? 'upload' : 'prepare'
      let sent = made.partsReceived ?? 0
      let charged = 0
      try {
        if (phase === 'upload') {
          for (let n = sent; n < made.partsTotal; n++) {
            stop()
            onNote?.(`Uploading ${Math.round((n / made.partsTotal) * 100)}%${made.resumed && n === made.partsReceived && n > 0 ? ' (continuing)' : ''}`)
            const piece = file.slice(n * made.partBytes, (n + 1) * made.partBytes)
            for (let attempt = 0; ; attempt++) {
              try { await request(`/api/v1/media/uploads/${enc}/parts/${n}`, { method: 'PUT', body: piece, headers: { 'Content-Type': 'application/octet-stream' } }, { kind: 'upload' }); break }
              catch (e) { if ((e instanceof ApiError && e.status > 0 && e.status < 500 && e.status !== 429) || attempt >= 3) throw e; await wait(1000 * (attempt + 1)) }
            }
            sent = n + 1
          }
          onNote?.('Checking the recording')
          charged = (await request<{ credits?: number }>(`/api/v1/media/uploads/${enc}/complete`, { method: 'POST', body: '{}' })).credits ?? 0
          phase = 'prepare'
        }
        let misses = 0
        for (;;) {
          stop()
          let j: { status: string; stage: string | null; progress: number; error: string | null; source: SourceSummary | null }
          try { j = await request(`/api/v1/media/jobs/${enc}`); misses = 0 } catch (e) { if (e instanceof ApiError && e.status > 0 && e.status < 500 && e.status !== 429) throw e; if (++misses > 60) throw e; await wait(2000); continue }
          if (j.status === 'completed' && j.source) return { ...j.source, creditsCharged: charged, ...(made.resumed ? { reused: true } : {}) }
          if (j.status === 'failed') throw new ApiError(422, 'MEDIA_FAILED', j.error ?? 'This recording could not be read. You were not charged.')
          onNote?.(`${j.stage ?? 'Working'} ${j.progress}%`)
          await wait(2000)
        }
      } catch (e) {
        if (lost(e)) {
          // the job stays: the same file added again continues it (no upload from the start, no second charge)
          const msg = phase === 'upload'
            ? `The connection dropped at ${Math.round((sent / made.partsTotal) * 100)}% of the upload. Choose the same file and press Add source again to continue from there. Nothing has been charged yet.`
            : 'The connection dropped, but your recording is still being prepared on our side. Choose the same file and press Add source again to follow it. You will not be charged twice.'
          throw new ApiError(0, (e as ApiError).code, msg, (e as ApiError).details, (e as ApiError).requestId)
        }
        if (phase === 'upload' || (e instanceof ApiError && e.code === 'CANCELLED')) void request(`/api/v1/media/jobs/${enc}`, { method: 'DELETE' }).catch(() => undefined) // cancel + refund if still waiting; no-op once processing
        throw e
      }
    },
    /** `render`: the page draws its content with script, so it is read in a browser (charts and tables a script builds); what could not be read comes back in `limitations`. */
    addUrlSource: (url: string, render?: boolean) => request<SourceSummary & { limitations?: string[]; creditsCharged?: number }>('/api/v1/sources/url', { method: 'POST', body: JSON.stringify({ url, ...(render ? { render: true } : {}) }) }),
    /** Read a web page source again in a browser: saved as a new version (the first is kept). */
    renderSource: (id: string) => request<VersionResult & { limitations: string[]; creditsCharged?: number }>(`/api/v1/sources/${encodeURIComponent(id)}/render`, { method: 'POST' }),
    addPdfSource: (file: File) => {
      const body = new FormData()
      body.set('file', file)
      return request<SourceSummary>('/api/v1/sources/pdf', { method: 'POST', body })
    },
    /** PDF, Word, PowerPoint, Excel, CSV, email (.eml) or text (.txt/.md): the server decides by content, not file name. */
    addFileSource: (file: File) => {
      const body = new FormData()
      body.set('file', file)
      return request<SourceSummary & { reused?: boolean }>('/api/v1/sources/file', { method: 'POST', body })
    },
    /** "Use a file's design": your uploaded designs (newest first), with the first slide of each for a thumbnail. */
    fileTemplates: () => request<{ templates: FileTemplateListItem[] }>('/api/v1/file-templates').then((r) => r.templates),
    /** Upload a PowerPoint (.pptx) or a text PDF as a design. Pro, Gold, Premium (402/403 UPGRADE_REQUIRED otherwise). A picture-only or portrait PDF answers 422 PARSE_FAILED with the reason. */
    uploadFileTemplate: (file: File) => { const body = new FormData(); body.set('file', file); return request<FileTemplateSummary>('/api/v1/file-templates', { method: 'POST', body }) },
    fileTemplate: (id: string) => request<{ summary: FileTemplateSummary; theme: Theme; aspect: string; slides: Slide[] }>(`/api/v1/file-templates/${encodeURIComponent(id)}`),
    /** The design's layouts with placeholder words, for the editor's "From your template" menu (404 once the design is deleted). */
    fileTemplateLayouts: (id: string) => request<{ theme: Theme; aspect: string; layouts: { index: number; name: string; layoutName: string; slide: Slide }[] }>(`/api/v1/file-templates/${encodeURIComponent(id)}/layouts`),
    deleteFileTemplate: (id: string) => request<null>(`/api/v1/file-templates/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    deleteSource: (id: string) => request<null>(`/api/v1/sources/${encodeURIComponent(id)}`, { method: 'DELETE' }),

    models: (kind: 'text' | 'image' = 'text') => request<{ default: string | null; /** true = this plan lets the person pick the model (Premium); otherwise the plan decides and no picker is shown */ choice: boolean; models: ModelOption[] }>(`/api/v1/models${kind === 'image' ? '?kind=image' : ''}`),
    /** Remaining AI-picture allowance for a deck / the month — show it BEFORE the user spends anything. */
    /** "Image URL": the server downloads the picture and keeps its own copy; returns the address of that copy. */
    importImage: (deckId: string, url: string) => request<{ assetId: string; url: string; mime: string; aspect: number }>(`/api/v1/presentations/${encodeURIComponent(deckId)}/images/import`, { method: 'POST', body: JSON.stringify({ url }) }),
    /** Remove the background of one of the person's pictures: a new transparent PNG (the original stays). Takes a few seconds; free. */
    cutoutImage: (deckId: string, url: string) => request<{ assetId: string; url: string; mime: string; aspect: number; name: string; width: number; height: number }>(`/api/v1/presentations/${encodeURIComponent(deckId)}/images/cutout`, { method: 'POST', body: JSON.stringify({ url }) }),
    /** Background removal dialog (development only, behind the `background_removal` flag): the model's foreground mask of one of the person's pictures, as a grey-scale PNG at the model's working size. */
    cutoutMask: async (deckId: string, url: string, signal?: AbortSignal) => {
      const r = await postForBlob(`/api/v1/presentations/${encodeURIComponent(deckId)}/images/cutout-mask`, { url }, signal)
      return { blob: r.blob, width: Number(r.headers.get('X-Mask-Width') ?? 0), height: Number(r.headers.get('X-Mask-Height') ?? 0) }
    },
    /** The original bytes of one of the person's pictures (so the editor never needs cross-site access to where it is kept). */
    originalPicture: async (deckId: string, url: string, signal?: AbortSignal) => (await postForBlob(`/api/v1/presentations/${encodeURIComponent(deckId)}/images/original`, { url }, signal)).blob,
    /** Add a picture from the computer (PNG or JPEG, up to 8 MB). */
    uploadImage: (deckId: string, file: File) => {
      const body = new FormData()
      body.set('file', file)
      return request<{ assetId: string; url: string; mime: string; aspect: number; name: string }>(`/api/v1/presentations/${encodeURIComponent(deckId)}/images/upload`, { method: 'POST', body })
    },
    myUploads: () => request<{ items: { id: string; url: string; name: string; createdAt: string }[] }>('/api/v1/media/mine'),
    deleteUpload: (assetId: string) => request<{ deleted: boolean }>(`/api/v1/media/mine/${encodeURIComponent(assetId)}`, { method: 'DELETE' }),
    searchStock: (q: string, page = 1) => request<{ photos: StockPhoto[]; page: number; hasMore: boolean }>(`/api/v1/media/search?${new URLSearchParams({ q, page: String(page) })}`),
    templateLibrary: (q: string) => request<{ items: { key: string; url: string; alt: string }[] }>(`/api/v1/media/library?${new URLSearchParams({ q })}`),
    /** Use a stock photo: the server keeps its own copy and returns the credit line. */
    useStockPhoto: (deckId: string, p: StockPhoto) => request<{ assetId: string | null; url: string; mime: string; aspect: number; alt: string; attribution: PhotoCredit }>(`/api/v1/presentations/${encodeURIComponent(deckId)}/images/stock`, { method: 'POST', body: JSON.stringify({ provider: p.provider, imageUrl: p.full, ...(p.trackUrl ? { trackUrl: p.trackUrl } : {}), alt: p.alt, author: p.author, ...(p.authorUrl ? { authorUrl: p.authorUrl } : {}), ...(p.aspect ? { aspect: p.aspect } : {}), pageUrl: p.pageUrl }) }),
    imageUsage: (deckId: string) => request<ImageUsage>(`/api/v1/presentations/${encodeURIComponent(deckId)}/images/usage`),
    /** One picture. Charged once per requestId (retries return the same picture); refunded on any failure. */
    generateImage: (deckId: string, body: { prompt: string; style?: ImageStyle; aspect: '16:9' | '4:3' | '1:1' | '3:4' | '9:16'; model?: string; requestId: string }) =>
      request<GeneratedImage>(`/api/v1/presentations/${encodeURIComponent(deckId)}/images`, { method: 'POST', body: JSON.stringify(body) }, { kind: 'ai' }),
    /**
     * Conflict-safe save: 409 CONFLICT (details.currentRevision) if someone else saved since `baseRevision`.
     * `snapshot` asks for a new version (best effort); `keepPrevious` guarantees the server's current copy stays in Version history as it is.
     */
    savePresentation: (id: string, baseRevision: number, document: Presentation, snapshot = false, keepPrevious = false) =>
      request<SaveResult>(`/api/v1/presentations/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify({ baseRevision, document, snapshot, ...(keepPrevious ? { keepPrevious } : {}) }) }, { kind: 'save' }),
    listVersions: (id: string) => request<VersionSummary[]>(`/api/v1/presentations/${encodeURIComponent(id)}/versions`),
    restoreVersion: (id: string, version: number, baseRevision: number) =>
      request<SaveResult & { document: Presentation }>(`/api/v1/presentations/${encodeURIComponent(id)}/versions/${version}/restore`, { method: 'POST', body: JSON.stringify({ baseRevision }) }),
    deletePresentation: (id: string) => request<null>(`/api/v1/presentations/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    /** Pro+. Returns validated replacement content for ONE slide; apply it as a command. */
    aiEdit: (id: string, body: { slideId: string; command: AiEditCommand; argument?: string; model?: string; requestId: string }) =>
      request<AiEditResult>(`/api/v1/presentations/${encodeURIComponent(id)}/ai-edit`, { method: 'POST', body: JSON.stringify(body) }, { kind: 'ai' }),
    /** Paid plans. A question about the deck's own text: a short answer that points at slides. Read-only. */
    askDeck: (id: string, body: { question: string; history?: { role: 'user' | 'ai'; text: string }[]; model?: string; requestId: string; /** the slide on screen and what is selected: "this slide", "this chart" are answered about them */ activeSlideId?: string; selection?: { slideIds: string[]; elementIds: string[] } }) =>
      request<AskDeckAnswer>(`/api/v1/presentations/${encodeURIComponent(id)}/ask`, { method: 'POST', body: JSON.stringify(body) }, { kind: 'ai' }),
    /** Chat-style assistant: free-form instruction → validated theme/animation/content changes to apply as ONE undoable step. */
    aiAssist: (id: string, body: { instruction: string; scope: 'deck' | 'slide'; slideId?: string; /** a quick edit from the editor's menu (the server runs its fixed task on slideId) */ quick?: QuickEditId; activeSlideId?: string; /** what is selected in the editor right now */ selection?: { slideIds: string[]; elementIds: string[] }; model?: string; requestId: string; sourceIds?: string[]; recent?: { theme: boolean; slideIds: string[]; summary: string[] }[]; conversation?: { role: 'user' | 'assistant'; text: string }[]; /** a plan the person confirmed (from an option of the last answer); the server checks it against the deck again */ confirm?: Restructure; /** the slide types this page can draw (validation LAYOUT_IDS): the server never sends one it cannot */ canDraw?: readonly string[] }) =>
      // waits the request's own deadline and a margin for its answer (the server answers "took too long" by then); past that the editor asks for it by its id
      request<AiAssistResult>(`/api/v1/presentations/${encodeURIComponent(id)}/ai-assist`, { method: 'POST', body: JSON.stringify(body) }, { kind: 'ai', timeoutMs: ASSIST_LIMITS.deadlineMs + ASSIST_LIMITS.answerMarginMs }),
    /**
     * Stop a running assist request (only the sender's own). `stopping`: its answer comes back saying it was stopped (nothing applied); `finished`: it had already
     * finished, its answer stands; `unknown`: it is not running where this reached.
     */
    aiAssistStop: (id: string, requestId: string) =>
      request<{ state: 'stopping' | 'finished' | 'unknown' }>(`/api/v1/presentations/${encodeURIComponent(id)}/ai-assist/${encodeURIComponent(requestId)}/stop`, { method: 'POST', body: '{}' }),
    /**
     * An assist request read back by its id, after a dropped connection or a refresh (the server keeps every answer for a day):
     *  running   still being worked on
     *  answered  the answer it sent (or would have sent)
     *  failed    the error it answered with (its words say what was charged)
     *  unknown   it never reached the server: nothing was done or charged
     */
    aiAssistState: async (id: string, requestId: string): Promise<{ state: 'running' } | { state: 'unknown' } | { state: 'answered'; result: AiAssistResult } | { state: 'failed'; error: ApiError }> => {
      const r = await request<{ state: 'running' | 'unknown' } | { state: 'done'; status: number; answer: { success?: boolean; data?: AiAssistResult; error?: { code: string; message: string; details?: Record<string, unknown> } } | null }>(`/api/v1/presentations/${encodeURIComponent(id)}/ai-assist/${encodeURIComponent(requestId)}`)
      if (r.state !== 'done') return r
      if (r.status < 400 && r.answer?.success && r.answer.data) return { state: 'answered', result: r.answer.data }
      const e = r.answer?.error
      return { state: 'failed', error: new ApiError(r.status, e?.code ?? 'AI_EDIT_FAILED', e?.message ?? 'The AI could not complete that.', e?.details) }
    },
    /** After applying an answer and saving: triggers the server's settlement of the credits (it checks the SAVED deck itself; `results` is only compared, never trusted). */
    aiAssistOutcome: (id: string, requestId: string, body: { results?: { key: string; status: string }[]; savedRevision?: number }) =>
      request<{ settled: boolean; verified: number; judged: number; refunded: boolean; reason: string; already: boolean }>(`/api/v1/presentations/${encodeURIComponent(id)}/ai-assist/${encodeURIComponent(requestId)}/outcome`, { method: 'POST', body: JSON.stringify(body) }),
    /** The assistant conversation of this presentation (persisted server-side; survives reloads and devices). */
    aiChat: (id: string) => request<Record<string, unknown>[]>(`/api/v1/presentations/${encodeURIComponent(id)}/chat`),
    /** The quick actions offered right now, generated by the server from what the assistant can really do for this person, deck and slide. */
    /** the deck's source registry: status, what can be taken from each source, what was made from it */
    deckSources: (id: string) => request<DeckSource[]>(`/api/v1/presentations/${encodeURIComponent(id)}/sources`),
    aiChips: (id: string, slideId?: string) => request<{ group: 'Edit' | 'Design' | 'Create' | 'Animations'; family: string; text: string }[]>(`/api/v1/presentations/${encodeURIComponent(id)}/assistant/chips${slideId ? `?slideId=${encodeURIComponent(slideId)}` : ''}`),
    /** an answer's lines in the person's language (each checked to keep its numbers and quoted words; English lines back on any failure) */
    translateAnswer: (id: string, lang: string, lines: string[]) => request<{ lines: string[]; translated: boolean }>(`/api/v1/presentations/${encodeURIComponent(id)}/ai-assist/translate`, { method: 'POST', body: JSON.stringify({ lang, lines }) }),
    saveAiChat: (id: string, messages: Record<string, unknown>[]) => request<{ saved: boolean }>(`/api/v1/presentations/${encodeURIComponent(id)}/chat`, { method: 'POST', body: JSON.stringify({ messages }) }),
    clearAiChat: (id: string) => request<{ cleared: boolean }>(`/api/v1/presentations/${encodeURIComponent(id)}/chat`, { method: 'DELETE' }),
    /** What Edit with AI remembers for this person (docs/ASSISTANT_MEMORY.md): this deck's brief and notes, their notes for all decks, and the switch */
    assistantMemory: (deckId: string) => request<AssistantMemoryView>(`/api/v1/assistant-memory/deck/${encodeURIComponent(deckId)}`),
    editMemoryNote: (noteId: string, text: string) => request<{ saved: boolean }>(`/api/v1/assistant-memory/notes/${encodeURIComponent(noteId)}`, { method: 'PATCH', body: JSON.stringify({ text }) }),
    deleteMemoryNote: (noteId: string) => request<{ deleted: boolean }>(`/api/v1/assistant-memory/notes/${encodeURIComponent(noteId)}`, { method: 'DELETE' }),
    forgetDeckMemory: (deckId: string) => request<{ forgotten: number }>(`/api/v1/assistant-memory/deck/${encodeURIComponent(deckId)}`, { method: 'DELETE' }),
    forgetPersonalMemory: () => request<{ forgotten: number }>('/api/v1/assistant-memory/personal', { method: 'DELETE' }),
    setPersonalMemory: (on: boolean) => request<{ personal: boolean }>('/api/v1/assistant-memory/settings', { method: 'PUT', body: JSON.stringify({ personal: on }) }),
    plans: () => request<PlansResponse>('/api/v1/plans'),
    entitlements: () => request<Entitlements>('/api/v1/me/entitlements'),
    flags: () => request<Record<string, boolean>>('/api/v1/flags'),
    /** The apps (Claude, ChatGPT) this person let into their account, and the way to end one: it stops working at once */
    connectedApps: () => request<ConnectedApp[]>('/api/v1/connected-apps'),
    disconnectApp: (clientId: string) => request<null>(`/api/v1/connected-apps?clientId=${encodeURIComponent(clientId)}`, { method: 'DELETE' }),
    /** Server-gated: Starter gets UPGRADE_REQUIRED. Real export arrives in the export phase. */
    /** PPTX comes back as a file (`{ blob, filename }`); the other formats are rendered in the browser after the server authorises them (`{ mode: 'client' }`). */
    /** `slideIds`: only these slides (in deck order); absent = the whole deck */
    async requestExport(presentationId: string, format: ExportFormat, slideIds?: string[]): Promise<{ mode: 'file'; blob: Blob; filename: string } | { mode: 'client'; format: ExportFormat; title: string; eventId: string }> {
      const { res, requestId } = await send('/api/v1/exports', { method: 'POST', body: JSON.stringify({ presentationId, format, ...(slideIds?.length ? { slideIds } : {}) }) }, 'export')
      if (!res.ok) throw await failure(res, requestId)
      if ((res.headers.get('Content-Type') ?? '').includes('application/json')) {
        const body = (await res.json().catch(() => null)) as Envelope<{ mode: 'client'; format: ExportFormat; title: string; eventId: string }> | null
        if (!body || !body.success) throw new ApiError(res.status, body && !body.success ? body.error.code : 'BAD_ANSWER', body && !body.success ? body.error.message : 'The server sent an answer that could not be read.', undefined, requestId)
        return body.data
      }
      return { mode: 'file', blob: await res.blob(), filename: filenameOf(res, `presentation.${format}`) }
    },
    /** Browser-rendered exports report their outcome for the owner's Exports section (best effort). */
    reportExport: (eventId: string, body: { ok: boolean; durationMs?: number; bytes?: number; slideCount?: number; error?: string }) => request<{ updated: boolean }>(`/api/v1/exports/events/${encodeURIComponent(eventId)}`, { method: 'PATCH', body: JSON.stringify(body) }).catch(() => null),
    /** Server picks price + currency; the browser then opens Razorpay Checkout with the returned subscription. */
    /** the server decides how the plan is sold: `mode` 'once' (a one-off order) or a subscription */
    startCheckout: (planId: PaidPlanId, interval: 'month' | 'year') => request<CheckoutSession | PurchaseSession>('/api/v1/billing/checkout', { method: 'POST', body: JSON.stringify({ planId, interval }) }),
    /** Send Razorpay's success payload; the server verifies the signature before activating the plan. */
    verifyPayment: (r: RazorpayResult) => request<Entitlements>('/api/v1/billing/verify', { method: 'POST', body: JSON.stringify(r) }),
    billing: () => request<BillingOverview>('/api/v1/billing/subscription'),
    /** What buying credits now would give and cost (the plan's own credits at the plan's own price). */
    topUpOffer: () => request<TopUpOffer>('/api/v1/billing/top-up'),
    /** what buying this plan would be, and what an upgrade carries over (shown before paying) */
    changePreview: (planId: PaidPlanId, interval: 'month' | 'year') => request<ChangePreview>(`/api/v1/billing/change-preview?planId=${planId}&interval=${interval}`),
    /** Server decides the credits and the price; the browser then pays the returned one-off order. */
    startTopUp: () => request<TopUpSession>('/api/v1/billing/top-up/checkout', { method: 'POST', body: '{}' }),
    /** Send the success payload; the server verifies the signature before adding the credits. */
    verifyPurchase: (r: RazorpayOrderResult) => request<Entitlements>('/api/v1/billing/purchase/verify', { method: 'POST', body: JSON.stringify(r) }),
    verifyTopUp: (r: RazorpayOrderResult) => request<Entitlements>('/api/v1/billing/top-up/verify', { method: 'POST', body: JSON.stringify(r) }),
    simulatorPayOrder: (orderId: string, outcome: 'success' | 'failure') => request<SimulatorOrderResult>('/api/v1/billing/simulator/pay-order', { method: 'POST', body: JSON.stringify({ orderId, outcome }) }),
    /** test payments only (the server answers 404 unless PAYMENTS_SIMULATOR is on) */
    simulatorPay: (subscriptionId: string, outcome: 'success' | 'failure') => request<SimulatorPayResult>('/api/v1/billing/simulator/pay', { method: 'POST', body: JSON.stringify({ subscriptionId, outcome }) }),
    simulatorRenew: () => request<Entitlements>('/api/v1/billing/simulator/renew', { method: 'POST', body: '{}' }),
    simulatorRefund: () => request<Entitlements>('/api/v1/billing/simulator/refund', { method: 'POST', body: '{}' }),
    /** Reads a website's colours, fonts and logo (paid plans). */
    /** An exact copy of one of your decks, saved as a new deck. */
    /** `requestId`: the same id after a lost answer gets the copy already made, never a second copy */
    duplicatePresentation: (id: string, requestId?: string) => request<{ id: string; title: string }>(`/api/v1/presentations/${encodeURIComponent(id)}/duplicate`, { method: 'POST', body: JSON.stringify(requestId ? { requestId } : {}) }),
    /** Step 1 of remix (paid plans): your deck's text as a private source; then createJob({ remixOf, sourceIds: [sourceId], … }). */
    remixSource: (id: string) => request<{ sourceId: string; title: string; slideCount: number; aspectRatio: string; skipped: number }>(`/api/v1/presentations/${encodeURIComponent(id)}/remix-source`, { method: 'POST', body: '{}' }),
    /** Your brand kits and how many your plan allows (0 = not on your plan). */
    brandKits: () => request<{ kits: BrandKit[]; limit: number }>('/api/v1/brand/kits'),
    brandKitCreate: (body: BrandKitInput) => request<BrandKit>('/api/v1/brand/kits', { method: 'POST', body: JSON.stringify(body) }),
    brandKitUpdate: (id: string, body: BrandKitInput & { isDefault?: boolean; removeLogo?: boolean }) => request<BrandKit>(`/api/v1/brand/kits/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) }),
    brandKitDelete: (id: string) => request<{ deleted: true }>(`/api/v1/brand/kits/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    brandKitLogo: (id: string, file: File) => { const f = new FormData(); f.append('file', file); return request<BrandKit>(`/api/v1/brand/kits/${encodeURIComponent(id)}/logo`, { method: 'POST', body: f }) },
    brandKitImageAdd: (id: string, file: File, name?: string) => { const f = new FormData(); f.append('file', file); if (name) f.append('name', name); return request<BrandKit>(`/api/v1/brand/kits/${encodeURIComponent(id)}/images`, { method: 'POST', body: f }) },
    brandKitImageRemove: (id: string, imageId: string) => request<BrandKit>(`/api/v1/brand/kits/${encodeURIComponent(id)}/images/${encodeURIComponent(imageId)}`, { method: 'DELETE' }),
    /** Your themes made from a brand kit, and how many you can keep (0 = not on your plan). */
    brandThemes: () => request<{ themes: BrandTheme[]; limit: number }>('/api/v1/brand/themes'),
    brandThemeCreate: (body: { kitId: string; designId: string; mode: 'light' | 'dark'; name?: string }) => request<BrandTheme>('/api/v1/brand/themes', { method: 'POST', body: JSON.stringify(body) }),
    brandThemeDelete: (id: string) => request<{ deleted: true }>(`/api/v1/brand/themes/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    brandExtract: (url: string) => request<BrandProfile>('/api/v1/brand/extract', { method: 'POST', body: JSON.stringify({ url }) }),
    /** Read the brand (colours, fonts, logo, name) of an uploaded PowerPoint (.pptx) or PDF (Pro, Gold, Premium; nothing is saved but the logo). */
    brandFromFile: (file: File) => { const body = new FormData(); body.set('file', file); return request<BrandFileProfile>('/api/v1/brand/from-file', { method: 'POST', body }) },
    cancelSubscription: () => request<Omit<BillingOverview, 'billingEnabled'>>('/api/v1/billing/cancel', { method: 'POST' }),
    /** Development/staging only (404 in production): switch plans without payment to exercise gating. */

    /** Owner analytics (server returns 403 unless role=admin). Source: the immutable AI usage ledger. */
    admin: {
      /** Generic owner-section access: `api.admin.get('/sales/summary', {from})`, `api.admin.send('PUT','/flags/images',{...})`. Paths are relative to /api/v1/admin. */
      get: <T>(path: string, query: Record<string, string | number | undefined> = {}) => request<T>(`/api/v1/admin${path}${qs(query)}`),
      send: <T>(method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, body?: unknown) => request<T>(`/api/v1/admin${path}`, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }),
      /** owner uploads (a picture for a post): multipart, field "file" */
      upload: <T>(path: string, file: File) => { const body = new FormData(); body.set('file', file); return request<T>(`/api/v1/admin${path}`, { method: 'POST', body }) },
      summary: (f: UsageFilters) => request<UsageSummary>(`/api/v1/admin/usage/summary${qs(f)}`),
      timeseries: (f: UsageFilters, bucket: 'hour' | 'day' | 'week' | 'month' = 'day') => request<UsagePoint[]>(`/api/v1/admin/usage/timeseries${qs({ ...f, bucket })}`),
      breakdown: (f: UsageFilters, by: UsageDimension, limit = 20) => request<UsageRow[]>(`/api/v1/admin/usage/breakdown${qs({ ...f, by, limit })}`),
    },

    claimDraft: (id: string) => request<{ prompt: string; sources: { id: string; type: string; title: string; chunks: number }[]; sourceIds: string[] }>(`/api/v1/drafts/${encodeURIComponent(id)}/claim`, { method: 'POST' }),
  }
}

export type ApiClient = ReturnType<typeof createApiClient>

/**
 * Open-redirect guard for `?next=`. Accepts only same-app relative paths or absolute URLs whose
 * origin is explicitly allowed; anything else (protocol-relative, javascript:, other hosts) → fallback.
 */
export function safeRedirect(next: string | null | undefined, allowedOrigins: string[], fallback: string): string {
  if (!next) return fallback
  if (next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\')) return next
  try {
    const url = new URL(next)
    if ((url.protocol === 'https:' || url.protocol === 'http:') && allowedOrigins.includes(url.origin)) return url.toString()
  } catch {
    /* not a URL */
  }
  return fallback
}
export * from './plans'
export * from './connect'
