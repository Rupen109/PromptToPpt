import { and, eq, ne, sql } from 'drizzle-orm'
import { iconNotes, withPointIcons } from './icons.ts'
import { existingPicture, keepExistingPictures } from './keep-pictures.ts'
import { nanoid } from 'nanoid'
import { applyValidation, composeDeck, composeSlide, designById, pickDesign, type Photo } from '@prompttoppt/theme'
import { getMorphTemplate, templateTheme } from '@prompttoppt/theme/morph-templates'
import {
  MAX_DECK_SLIDES, MORPH_MAX_SLIDES, SCHEMA_VERSION, SOURCE_TYPES, accessTierSchema, aspectRatioSchema, deckLanguage, deckPartsSchema, directionSchema, morphPlanSchema, outlineSchema, promptAnalysisSchema, slideContentSchema,
  presentationSchema, type Direction, type MorphPlan, type Outline, type Presentation, type PromptAnalysis, type Slide, type SlideContent,
} from '@prompttoppt/validation'
import { z } from 'zod'
import { runPool } from './pool.ts'
import { gateway } from '../ai/gateway.ts'
import { analyzePrompt, asDeckParts, criticPrompt, deckPartsPrompt, morphPlanPrompt, outlinePrompt, slidesPrompt, templateFillPrompt } from '../ai/prompts.ts'
import { INSTRUCTIONS_VERSION } from '../ai/instructions/index.ts'
import { openPictureSession, type PictureRequest, type PictureSession } from '../pictures/pick.ts'
import { themeForAnalysis } from './theming.ts'
import { getKit } from '../brand/kits.ts'
import { getBrandTheme } from '../brand/themes.ts'
import { remixPrompt } from '../remix/prompt.ts'
import { themeWithKit } from '../brand/apply.ts'
import { allowedNumbers, checkContents, repairRequests, stripInventedNumbers, textOf, type QualityIssue } from './quality.ts'
import { db } from '../db/index.ts'
import { generationJob, presentation, presentationVersion, type JobStatus } from '../db/schema.ts'
import { env } from '../env.ts'
import { publishRevision } from '../live/bus.ts'
import { condense, hasNumbers, joinOutlineParts, partSizes, resolveSlideCount, sanitizeContent, sanitizeOutline, sanitizeParts } from './policy.ts'
import { loadSources, productPictures } from './sources.ts'
import { missingFiguresNote, placeFigures, recheckFigures } from './figures.ts'
import { analysisWithLook, ownPictureNotes, preferredMode, prepareAttachments, themeWithRequest, themeWithSite, type DeckAttachments } from './attachments.ts'
import { describeItem, loadAttachmentItems } from '../attachments/roles.ts'
import { chooseDesign } from './design-pick.ts'
import { DeckWriteCancelled, placeholderSlide, stableElementIds, writeDeck } from './progress.ts'
import { morphContents, sanitizeMorphPlan } from './morph-plan.ts'
import { runFileTemplateDeck } from './from-template.ts'
import type { UploadedFill } from './uploaded-template.ts'
import { blankLeftovers, carryAcrossScenes, productSwap, sanitizeChrome, sanitizeFill, stopgap, templateChrome, templateFillSchema, templateSlots, tooLong, type TemplateFill } from './template-deck.ts'

const BATCH = 4
/** the first batch is small so real text lands within seconds; the rest run in bigger batches side by side */
const FIRST_BATCH = 2
/** Independent model calls (slide batches, repair rewrites) that may run at once. Same prompts and models as before — only the waiting is shared. */
const PARALLEL_CALLS = 3
const LEASE_SECONDS = 120

export class JobCancelled extends Error {}

const optionsSchema = z.object({
  analysis: promptAnalysisSchema.optional(),
  /** the figures found for the charts the request asks for (generation/figures.ts): re-checked against the sources, then put on slides by code */
  figures: z.array(z.object({ about: z.string().trim().min(1).max(120), figures: z.array(z.object({ label: z.string().max(120), value: z.string().max(60), period: z.string().max(40).optional(), sourceId: z.string().max(64), quote: z.string().max(400) })).min(1).max(12) })).max(6).optional().catch(undefined),
  /** language the person chose for the deck (code from DECK_LANGUAGES); beats whatever the analysis detected */
  language: z.string().max(12).optional(),
  direction: directionSchema.optional(),
  slideCount: z.number().int().optional(),
  /** set by the server from the plan (and, later, the chosen model) — selects the model chain */
  tier: accessTierSchema.default('premium'),
  /** catalog id chosen at job creation (validated against plan + catalogue) */
  model: z.string().optional(),
  /** template design to use (id from the catalogue). Absent → picked from the deck's category and the plan. */
  designId: z.string().optional(),
  /** whether the user's plan may use premium designs (set by the server) */
  premiumTemplates: z.boolean().default(false),
  /** remix THIS deck of the user's into a new deck: its theme (look) is kept exactly; its text arrives as a source */
  remixOf: z.string().max(64).optional(),
  /** remix the attached PowerPoint file (its title): its slide text arrives as a source, the look is a fresh design; the model stays inside its content */
  remixFile: z.string().max(200).optional(),
  /** build a NEW deck in this brand kit's colours, fonts and logo (validated against the user + plan when the job was created) */
  brandKitId: z.string().max(32).optional(),
  brandThemeId: z.string().max(32).optional(),
  /** rewrite THIS existing deck (keeps its id, title history and versions) instead of creating a new one */
  targetPresentationId: z.string().optional(),
  aspectRatio: aspectRatioSchema.default('16:9'),
  /** keep every word of the existing deck and only replace its pictures (assistant "fix the pictures") */
  picturesOnly: z.boolean().default(false),
  sourceIds: z.array(z.string()).max(10).default([]),
  /** model calls this deck may run side by side (set from the plan's line when the job is created) */
  parallel: z.number().int().min(1).max(16).optional(),
  /** build a Morph deck (Gold/Premium, checked when the job was created): the slides share their elements, which move and regroup from slide to slide */
  morph: z.boolean().default(false),
  /** build the deck from this Morph template (its layout, pictures and movement; the model writes only the words). Implies `morph`. */
  morphTemplate: z.string().max(40).optional(),
  /** the scenes of that template this deck shows (decided when the job started: the ones the request can fill, at the length asked for) */
  morphScenes: z.array(z.string().max(8)).max(40).optional(),
  /** build the deck in the look of this uploaded design of the person's (checked against the person and the plan when the job was created) */
  fromTemplateId: z.string().max(40).optional(),
  templateMode: z.enum(['ai', 'manual']).default('ai'),
})
/** `slideIds`: the ids of the deck's slides, fixed when the deck is created so every write addresses the same slide. `marks`: milliseconds from job creation to each visible milestone (the numbers the speed targets are measured on). */
type Checkpoint = { /** what the attachments are for and the look they give (generation/attachments.ts), worked out once */ attach?: DeckAttachments; slideIds?: string[]; marks?: Record<string, number>; analysis?: PromptAnalysis; outline?: Outline; /** a long deck's parts (title, headings, what each covers) and the outline of each part written so far */ parts?: ReturnType<typeof sanitizeParts>; outlineParts?: (Outline['slides'] | null)[]; morph?: MorphPlan; templateFill?: TemplateFill; fileFill?: UploadedFill; contents?: SlideContent[]; repaired?: boolean; designId?: string; report?: Record<string, unknown> }

/** Moves the job to a stage, extends the lease, and aborts if the user cancelled in the meantime. */
async function stage(jobId: string, status: JobStatus, progress: number) {
  const rows = await db
    .update(generationJob)
    .set({ status, progress, updatedAt: new Date(), lockedUntil: sql`now() + make_interval(secs => ${LEASE_SECONDS})` })
    .where(and(eq(generationJob.id, jobId), ne(generationJob.status, 'cancelled')))
    .returning({ id: generationJob.id })
  if (rows.length === 0) throw new JobCancelled()
}
const saveCheckpoint = (jobId: string, cp: Checkpoint) => db.update(generationJob).set({ checkpoint: cp as Record<string, unknown> }).where(eq(generationJob.id, jobId))

/**
 * The picture each slide needs (if any). `nth` counts layouts in slide order and decides the alternating shape of big-number slides, so a request for slide N is the same
 * whether it is built from the first N slides (while later ones are still being written) or from the whole deck.
 */
function pictureRequests(contents: SlideContent[], outline: Outline, analysis: PromptAnalysis): { index: number; req: PictureRequest }[] {
  const wanted: { index: number; req: PictureRequest }[] = []
  const nthOf: Record<string, number> = {}
  contents.forEach((c, index) => {
    const nth = (nthOf[c.layout] = (nthOf[c.layout] ?? -1) + 1)
    const aspect = c.layout === 'quote' ? 'tall' : c.layout === 'big-number' ? (nth % 2 === 0 ? 'square' : null) : c.layout === 'split-image-text' ? 'standard' : ['title', 'thank-you', 'section-divider'].includes(c.layout) ? 'wide' : null
    if (!aspect) return
    const entry = outline.slides[index]
    const intent = entry?.imageIntent || (c.layout === 'split-image-text' ? c.imagePrompt : '') || ('title' in c && c.title ? c.title : analysis.topic)
    wanted.push({ index, req: { slideIndex: index, layout: c.layout, title: ('title' in c && c.title) || analysis.topic, text: textOf(c).join(' ').slice(0, 600), intent: String(intent).slice(0, 200), topic: analysis.topic, category: analysis.category ?? 'strategy', aspect, ...(entry?.imageQuery ? { query: entry.imageQuery } : {}) } })
  })
  return wanted
}

/** A real quotation in what the user supplied (a quote scene is never invented). */
const hasQuotation = (texts: string[]) => /["“][^"”\n]{12,}["”]/.test(texts.join('\n'))

/** The one picture of a Morph deck: what it should show comes from the plan. */
const heroRequest = (plan: MorphPlan, analysis: PromptAnalysis): PictureRequest => ({
  slideIndex: 0, layout: 'title', title: plan.title, text: plan.concepts.map((c) => `${c.heading}: ${c.text}`).join(' ').slice(0, 600),
  intent: (plan.imageIntent ?? analysis.topic).slice(0, 200), topic: analysis.topic, category: analysis.category ?? 'strategy', aspect: 'wide', ...(plan.imageQuery ? { query: plan.imageQuery } : {}),
})

/**
 * prompt → analysis → outline → slide content → layout → validation → persist.
 * Every stage output is checkpointed, so a retry (crash, lease expiry, transient AI failure) resumes where it
 * stopped and never re-pays for finished stages. Persisting is a single transaction guarded by the job row,
 * so a job can never produce two decks.
 */
export async function runGeneration(jobId: string): Promise<void> {
  const hold: { pictures?: PictureSession } = {}
  try {
    await generate(jobId, hold)
  } finally {
    hold.pictures?.close() // whatever picture lookups are still running stop here, whether the job finished, failed or was cancelled
  }
}

async function generate(jobId: string, hold: { pictures?: PictureSession }): Promise<void> {
  const [job] = await db.select().from(generationJob).where(eq(generationJob.id, jobId))
  if (!job || ['completed', 'failed', 'cancelled'].includes(job.status)) return
  const ctx = { userId: job.userId, jobId }
  const opts = optionsSchema.parse(job.options)
  const cp: Checkpoint = { ...(job.checkpoint as Checkpoint) }
  /** a NEW deck (or remix) already exists, created with the job, and is written into as the work goes; a rewrite replaces an existing deck's content in one step at the end */
  const deckId = !opts.targetPresentationId ? job.presentationId : null
  const slideIds = (cp.slideIds ??= [])
  const assetBase = `${env.WEB_URL}/template-assets`
  /** writes into the live deck; a cancelled job (or a deleted deck) stops the work */
  const write = async (next: Presentation) => { try { await writeDeck(jobId, deckId!, job.userId, next) } catch (e) { throw e instanceof DeckWriteCancelled ? new JobCancelled() : e } }
  const mark = (name: string) => { cp.marks ??= {}; cp.marks[name] ??= Date.now() - job.createdAt.getTime() }
  mark('start') // how long the job waited for a worker

  // Remix: the user's own deck is the content (it arrives as a source); only its look is carried over, and the model is told to stay inside it
  let remixDoc: Presentation | undefined
  if (opts.remixOf) {
    const [t] = await db.select({ doc: presentationVersion.document }).from(presentation).innerJoin(presentationVersion, and(eq(presentationVersion.presentationId, presentation.id), eq(presentationVersion.version, presentation.latestVersion))).where(and(eq(presentation.id, opts.remixOf), eq(presentation.userId, job.userId)))
    remixDoc = t?.doc as Presentation | undefined
  }
  let prompt = remixDoc ? remixPrompt(job.prompt, remixDoc.title, remixDoc.language, opts.slideCount) : job.prompt

  // The existing deck (rewrite / pictures-only jobs): its theme is kept EXACTLY, and for pictures-only its content is kept word for word.
  let existingDoc: Presentation | undefined
  if (opts.targetPresentationId) {
    const [t] = await db.select({ doc: presentationVersion.document }).from(presentation).innerJoin(presentationVersion, and(eq(presentationVersion.presentationId, presentation.id), eq(presentationVersion.version, presentation.latestVersion))).where(and(eq(presentation.id, opts.targetPresentationId), eq(presentation.userId, job.userId)))
    existingDoc = t?.doc as Presentation | undefined
  }

  let analysis: PromptAnalysis
  let outline: Outline
  let contents: SlideContent[]
  const sources = await loadSources(job.userId, opts.sourceIds)
  // a remix of a PowerPoint file: the file's slide text is the content; its own first words tell the model which language to write in
  if (!remixDoc && opts.remixFile) prompt = remixPrompt(job.prompt, opts.remixFile, undefined, opts.slideCount, (sources[0]?.text ?? '').replace(/\[[^\]\n]{0,40}\]\s*/g, ''))
  // a remix cites nothing: its working source is temporary, so no slide may point to it (the citations would dangle)
  const knownIds = new Set(remixDoc ? [] : sources.map((s) => s.id))
  const userTexts = [prompt, ...sources.map((s) => s.text)]
  const allowNumeric = hasNumbers(prompt, sources.map((s) => s.text))
  const tierRoute = opts.tier === 'starter' ? 'fast' : 'quality'

  const designed: { p?: Promise<NonNullable<ReturnType<typeof designById>>> } = {}
  /** the template and colours for this deck: one small model call for a NEW deck (remembered in the checkpoint so a retry never repeats it), the existing look for a rewrite or remix */
  const settleDesign = async (analysis: PromptAnalysis) => {
    const keepsLook = !!(existingDoc?.theme || remixDoc?.theme)
    // the brand kit the create screen sent (not when a website's brand was asked: that is the look): its light or dark picks a template made for it, its look goes on below
    const kit = !keepsLook && !opts.brandThemeId && !cp.attach?.site && opts.brandKitId ? await getKit(job.userId, opts.brandKitId) : null
    const modeAsked = !!(cp.analysis?.lightMode || cp.analysis?.darkMode)
    if (!opts.designId && !keepsLook && !cp.designId) {
      cp.designId = (await chooseDesign({ analysis, prompt, premiumAllowed: opts.premiumTemplates, ctx, preferMode: preferredMode(analysis, cp.attach) ?? (modeAsked ? undefined : kit?.look.mode ?? undefined) })).id
      await saveCheckpoint(jobId, cp)
    }
    let design = (opts.designId ? designById(opts.designId) : undefined) ?? (cp.designId ? designById(cp.designId) : undefined) ?? pickDesign(analysis.category, opts.premiumTemplates, prompt)
    // Rewriting an existing deck keeps its look EXACTLY (theme: colours, fonts, style, motion — including any custom colours the user set)
    if (existingDoc?.theme) design = { ...((existingDoc.theme.templateId ? designById(existingDoc.theme.templateId) : undefined) ?? design), theme: existingDoc.theme }
    // a NEW deck takes its colours from the topic, dark by default; a rewrite keeps the existing deck's theme untouched (set above)
    if (remixDoc?.theme) design = { ...((remixDoc.theme.templateId ? designById(remixDoc.theme.templateId) : undefined) ?? design), theme: remixDoc.theme } // a remix keeps the original's look exactly (colours, fonts, brand logo)
    else if (!existingDoc?.theme) design = { ...design, theme: themeForAnalysis(design.theme, analysis, design.look) }
    // a NEW deck can be built in the user's brand kit (its own colours, fonts and logo replace the topic palette); a rewrite keeps the deck's look
    // a NEW deck in one of the person's brand themes: that design, mode and kit exactly (worked out from the kit as it is now), not the topic's colours
    if (existingDoc?.theme || remixDoc?.theme) return design
    const chosen = opts.brandThemeId ? await getBrandTheme(job.userId, opts.brandThemeId) : null
    const chosenDesign = chosen ? designById(chosen.designId) : undefined
    if (chosen && chosenDesign) design = { ...chosenDesign, theme: chosen.theme }
    // a website's brand asked for in the request is the look of this deck (its colours, fonts, logo and corners), also over the default brand kit the create screen sends
    else if (cp.attach?.site) design = { ...design, theme: themeWithSite(design.theme, cp.attach.site, { modeAsked: !!(cp.analysis?.lightMode || cp.analysis?.darkMode) }) }
    else if (kit) design = { ...design, theme: themeWithKit(design.theme, kit, { modeAsked }) }
    // what the request ITSELF names (its colours, its fonts, an attached logo) goes on last: the person's own words win over a theme, a website or a kit picked for them
    return { ...design, theme: themeWithRequest(design.theme, cp.attach?.request) }
  }
  const designOnce = (analysis: PromptAnalysis) => (designed.p ??= settleDesign(analysis))
  const sourceRefs = remixDoc ? [] : opts.picturesOnly && existingDoc ? existingDoc.sources : sources.map((s) => ({ id: s.id, type: (SOURCE_TYPES as readonly string[]).includes(s.type) ? (s.type as (typeof SOURCE_TYPES)[number]) : 'text', title: s.title.slice(0, 300), ...(s.url ? { url: s.url } : {}) }))
  if (opts.fromTemplateId && deckId) {
    // a deck in the look of the person's own uploaded file: its own path (generation/from-template.ts); the open deck, checkpoints, cancel and ledger work as for every other path
    await runFileTemplateDeck({
      job: { id: jobId, userId: job.userId, lane: job.lane, prompt, createdAt: job.createdAt },
      opts: { slideCount: opts.slideCount, language: opts.language, analysis: opts.analysis, model: opts.model, tier: opts.tier, fromTemplateId: opts.fromTemplateId, templateMode: opts.templateMode },
      cp, deckId, slideIds, tierRoute, sources, sourceRefs, prompt, userTexts, allowNumeric, hold,
      stage: (status, progress) => stage(jobId, status, progress), write, save: async () => { await saveCheckpoint(jobId, cp) }, mark,
      complete: async (report) => {
        const done = await db.update(generationJob).set({ status: 'completed', progress: 100, updatedAt: new Date(), lockedUntil: null, checkpoint: { ...cp, report } as Record<string, unknown> }).where(and(eq(generationJob.id, jobId), ne(generationJob.status, 'cancelled'))).returning({ id: generationJob.id })
        if (done.length === 0) throw new JobCancelled()
      },
    })
    return
  }
  if (opts.picturesOnly && existingDoc) {
    // Keep every slide's words; only the pictures are re-chosen
    await stage(jobId, 'analyzing', 10)
    analysis = opts.analysis ?? { topic: existingDoc.title, language: existingDoc.language, requiredSections: [], facts: [], specificity: 'detailed', missing: [] }
    const composed = existingDoc.slides.filter((sl) => sl.content && !sl.manual)
    contents = composed.map((sl) => sl.content as SlideContent)
    outline = { title: existingDoc.title, slides: contents.map((c) => ({ title: ('title' in c && c.title) || existingDoc!.title, purpose: '', layout: c.layout, keyPoints: [], needsVisual: false })) } as Outline
  } else {
    // 1 ─ analyse
    await stage(jobId, 'analyzing', 5)
    if (!cp.analysis) {
      const chosen = deckLanguage(opts.language)
      const attached = opts.analysis ? [] : (await loadAttachmentItems(job.userId, opts.sourceIds)).map((i) => ({ ref: i.ref, line: describeItem(i) })) // (what each attachment is for is read with the request: no extra call)
      const found = opts.analysis ?? (await gateway.run({ priority: job.lane, route: 'fast', requestType: 'prompt_analysis', ...analyzePrompt(prompt, chosen, attached), schema: promptAnalysisSchema, ctx }))
      cp.analysis = chosen ? { ...found, language: chosen.code } : found
      await saveCheckpoint(jobId, cp)
    }
    analysis = cp.analysis
    // a NEW deck: what its attachments are for (own photos to show, a picture's colours, a website's brand), once; the design step then sees the look in place of the topic's colours
    if (!existingDoc && !remixDoc && !opts.remixFile && !cp.attach) {
      cp.attach = await prepareAttachments(job.userId, prompt, analysis, opts.sourceIds, new Map(sources.map((x) => [x.id, x.text])))
      await saveCheckpoint(jobId, cp)
    }
    analysis = analysisWithLook(analysis, cp.attach)
    const tpl = opts.morphTemplate ? getMorphTemplate(opts.morphTemplate) : undefined
    if (opts.morphTemplate && !tpl) throw new Error(`unknown Morph template "${opts.morphTemplate}"`)
    // a template deck shows the scenes chosen when the job started (a list in the template's own order that keeps its first and last scene); anything else means all of them
    const sceneIds = tpl ? ((): string[] => {
      const all = tpl.scenes.map((s) => s.id)
      const w = opts.morphScenes
      const ok = !!w && w.length >= 2 && w.every((id, i) => all.includes(id) && (i === 0 || all.indexOf(id) > all.indexOf(w[i - 1]!))) && w[0] === all[0] && w.at(-1) === all.at(-1)
      return ok ? w : all
    })() : []
    const slideCount = tpl ? sceneIds.length : resolveSlideCount(analysis, opts.direction as Direction | undefined, opts.slideCount, opts.morph ? MORPH_MAX_SLIDES : undefined)

    // The deck is already on screen. Its slide ids are fixed now, so every later write (placeholders, batches, the finished deck) addresses the same slides.
    if (deckId) { while (slideIds.length < slideCount) slideIds.push(nanoid(12)); await saveCheckpoint(jobId, cp) }
    let current: Presentation | null = job.shown ? presentationSchema.parse(job.shown) : null // the deck as generation last wrote it
    const skeleton = (theme: Presentation['theme'], title: string, titles: string[]): Presentation => ({ schemaVersion: SCHEMA_VERSION, id: deckId!, title: title.slice(0, 200), aspectRatio: opts.aspectRatio, language: analysis.language, theme, sources: sourceRefs, slides: slideIds.slice(0, slideCount).map((id, i) => placeholderSlide(id, titles[i] ?? '', theme)) })
    // As soon as the topic is understood the deck gets its template and colours: chosen while the outline is still being written (it does not wait for it)
    const designing = deckId && !tpl ? designOnce(analysis) : null // a template deck wears its template's colours: no design is chosen
    const skeletonDone = designing && cp.marks?.['skeleton'] === undefined
      ? designing.then(async (d) => { current = skeleton(d.theme, analysis.topic, []); await write(current); mark('skeleton'); await saveCheckpoint(jobId, cp) })
      : Promise.resolve()
    skeletonDone.catch(() => {}) // awaited below; this only keeps a failure from being reported twice while the outline is running

    if (tpl && deckId) {
      // 2 ─ a deck from a Morph template: ONE call writes the words of every text box; the template's own layout, pictures and Morph are used as they are (no picture search, no design call)
      await stage(jobId, 'outlining', 15)
      const theme = templateTheme(tpl)
      if (cp.marks?.['skeleton'] === undefined) { current = skeleton(theme, analysis.topic, []); await write(current); mark('skeleton'); await saveCheckpoint(jobId, cp) }
      const scenes = templateSlots(tpl, sceneIds)
      const tplAbout = `${tpl.tagline}. ${tpl.description}`.slice(0, 400)
      const chrome = templateChrome(tpl)
      const base = { analysis, templateName: tpl.name, templateAbout: tplAbout, scenes, chrome, figuresAllowed: allowNumeric, quotesAllowed: hasQuotation(userTexts), sources, userPrompt: prompt }
      if (!cp.templateFill) {
        const raw = await gateway.run({ priority: job.lane, route: tierRoute, model: opts.model, requestType: 'outline_generation', ...templateFillPrompt(base), schema: templateFillSchema, ctx })
        // boxes that are too long for what they were drawn for: ask once for shorter words (cheaper and better than cutting a sentence off)
        const long = tooLong(raw, scenes)
        if (long.length > 0) {
          try {
            const again = await gateway.run({ priority: job.lane, route: 'fast', requestType: 'outline_generation', ...templateFillPrompt({ ...base, shorten: long }), schema: templateFillSchema, ctx })
            for (const sc of again.scenes) { const into = raw.scenes.find((x) => x.scene === sc.scene); if (into) Object.assign(into.fields, sc.fields) }
          } catch { /* the words are fitted below whatever happens */ }
        }
        cp.templateFill = raw
        await saveCheckpoint(jobId, cp)
      }
      await stage(jobId, 'generating', 55)
      const fill = cp.templateFill
      const rules = { allowedNumbers: allowedNumbers([...userTexts, ...(analysis.facts ?? [])]), figuresAllowed: allowNumeric }
      const { fields, missing } = sanitizeFill(fill, scenes, rules)
      const branding = sanitizeChrome(fill, chrome, rules)
      const title = (fill.title.trim() || analysis.topic).slice(0, 100)
      for (const m of missing) { const slot = scenes.find((x) => x.scene === m.scene)?.slots.find((x) => x.id === m.id); if (slot) fields[m.scene]![m.id] = slot.spec ? '' : stopgap(slot, title) }
      carryAcrossScenes(tpl, scenes.map((x) => x.scene), fields) // the same object says the same thing on every scene
      blankLeftovers(tpl, scenes.map((x) => x.scene), fields, branding) // whatever is still only the sample deck's words is left out
      const swap = productSwap(tpl, await productPictures(job.userId, opts.sourceIds)) // the person's own product picture, when they attached one
      const contents: SlideContent[] = scenes.map((sc) => ({
        layout: 'morph-template', template: tpl.id, scene: sc.scene, fields: { ...branding, ...(fields[sc.scene] ?? {}) }, images: swap.images[sc.scene] ?? {}, ...(swap.swapped ? { swapped: true } : {}),
        speakerNotes: (fill.scenes.find((x) => x.scene === sc.scene)?.notes ?? '').slice(0, 1500), sources: [],
      }) as SlideContent)
      const composed = contents.map((c) => composeSlide(c, theme, opts.aspectRatio, () => nanoid(10), { assetBase: env.WEB_URL }))
      const built: Presentation = { schemaVersion: SCHEMA_VERSION, id: deckId, title, aspectRatio: opts.aspectRatio, language: analysis.language, theme, sources: sourceRefs, slides: composed.map((c, i) => ({ locked: false, validation: { status: 'pending' as const, issues: [] }, ...c, id: slideIds[i]! }) as Slide) }
      await stage(jobId, 'validating', 92)
      const { doc: checked, report: tplReport } = applyValidation(built)
      await write(checked)
      mark('firstSlide'); mark('done')
      const done = await db.update(generationJob).set({ status: 'completed', progress: 100, updatedAt: new Date(), lockedUntil: null, checkpoint: { ...cp, report: { template: tpl.id, scenes: scenes.length, boxesWithoutWords: missing.length, timing: cp.marks, completeness: tplReport.completeness, errors: tplReport.errors, warnings: tplReport.warnings } } }).where(and(eq(generationJob.id, jobId), ne(generationJob.status, 'cancelled'))).returning({ id: generationJob.id })
      if (done.length === 0) throw new JobCancelled()
      return
    }

    const morphDeck = opts.morph && !!deckId
    if (morphDeck) {
      // 2 ─ a Morph deck: ONE call plans the concepts (the cards that stay on every slide) and the scenes; the code then fixes the order (cover first, closing last, spotlights after the overview, no scene three times running, no figure or quote the user did not give)
      await stage(jobId, 'outlining', 15)
      const quotes = hasQuotation(userTexts)
      if (!cp.morph) {
        const raw = await gateway.run({ priority: job.lane, route: tierRoute, model: opts.model, requestType: 'outline_generation', ...morphPlanPrompt({ analysis, slideCount, figuresAllowed: allowNumeric, quotesAllowed: quotes, sources, userPrompt: prompt }), schema: morphPlanSchema, ctx })
        cp.morph = sanitizeMorphPlan(raw, slideCount, { allowNumeric, allowQuote: quotes, allowedNumbers: allowedNumbers([...userTexts, ...(analysis.facts ?? [])]) })
        await saveCheckpoint(jobId, cp)
      }
      const plan = cp.morph
      outline = { title: plan.title, slides: plan.scenes.map((sc) => ({ title: sc.title, purpose: '', layout: 'title-body', keyPoints: [], needsVisual: false })) } as Outline
      await skeletonDone
      const theme0 = (await designing!).theme
      if (cp.marks?.['titles'] === undefined) { current = skeleton(theme0, plan.title, plan.scenes.map((sc) => sc.title)); await write(current); mark('titles'); await saveCheckpoint(jobId, cp) }
      // the deck's one picture is looked up while the slides are laid out; until it arrives a colour block stands in for it
      hold.pictures = await openPictureSession({ userId: job.userId, jobId, own: cp.attach?.own })
      hold.pictures.warm(heroRequest(plan, analysis))
      contents = morphContents(plan, null)
      await stage(jobId, 'generating', 50)
      const shown = composeDeck(contents, await designOnce(analysis), opts.aspectRatio, () => nanoid(10), assetBase, analysis.category)
      current = { ...(current ?? skeleton(theme0, plan.title, [])), slides: shown.map((c, k) => ({ locked: false, validation: { status: 'pending' as const, issues: [] }, ...c, id: slideIds[k]! }) as Slide) }
      await write(current)
      mark('firstSlide')
    } else {
      // 2 ─ outline
      await stage(jobId, 'outlining', 15)
      if (!cp.outline) {
        const sizes = partSizes(slideCount)
        if (sizes.length === 1) {
          const raw = await gateway.run({ priority: job.lane, route: tierRoute, model: opts.model, requestType: 'outline_generation', ...outlinePrompt({ analysis, direction: opts.direction, slideCount, allowNumericLayouts: allowNumeric, sources, userPrompt: prompt, ownPictures: cp.attach?.own.map((o) => o.alt) }), schema: outlineSchema, ctx })
          cp.outline = sanitizeOutline(raw, slideCount, allowNumeric)
        } else {
          // a long deck: its parts first (one small call), then each part's outline, side by side; every finished step is checkpointed, so a retry never repeats paid work
          if (!cp.parts) {
            const raw = await gateway.run({ priority: job.lane, route: tierRoute, model: opts.model, requestType: 'outline_generation', ...deckPartsPrompt({ analysis, direction: opts.direction, sizes, sources, userPrompt: prompt }), schema: deckPartsSchema, ctx })
            cp.parts = sanitizeParts(raw, sizes, analysis.topic)
            await saveCheckpoint(jobId, cp)
          }
          const parts = asDeckParts(cp.parts)
          const written = (cp.outlineParts ??= parts.map(() => null))
          const todo = parts.filter((p) => !written[p.index])
          await runPool(todo, opts.parallel ?? PARALLEL_CALLS, async (p) => {
            // the person's own photos are offered to the first part only (each photo goes on one slide; the picture step matches them to slides anyway)
            const raw = await gateway.run({ priority: job.lane, route: tierRoute, model: opts.model, requestType: 'outline_generation', ...outlinePrompt({ analysis, direction: opts.direction, slideCount: p.size, allowNumericLayouts: allowNumeric, sources, userPrompt: prompt, ownPictures: p.index === 0 ? cp.attach?.own.map((o) => o.alt) : undefined, part: p }), schema: outlineSchema, ctx })
            return raw.slides
          }, async (slides, i) => { written[todo[i]!.index] = slides; await saveCheckpoint(jobId, cp) })
          cp.outline = sanitizeOutline(joinOutlineParts(cp.parts.title, written.map((s) => ({ slides: s ?? [] })), sizes, parts.map((p) => p.heading)), slideCount, allowNumeric)
        }
        await saveCheckpoint(jobId, cp)
      }
      outline = cp.outline
      if (deckId && designing) {
        await skeletonDone
        if (cp.marks?.['titles'] === undefined) {
          current = skeleton((await designing).theme, outline.title, outline.slides.map((e) => e.title))
          await write(current); mark('titles'); await saveCheckpoint(jobId, cp)
        }
      }

      // Pictures are looked up ALONGSIDE the writing, not after it. The outline already says what each picture should show, so the main stock search and the first
      // photo downloads start now; each slide's own lookup (with its vision check) starts the moment its text exists.
      hold.pictures = await openPictureSession({ userId: job.userId, jobId, own: cp.attach?.own })
      const early = outline.slides.map((e) => ({ layout: e.layout, title: e.title }) as unknown as SlideContent)
      for (const w of pictureRequests(early, outline, analysis)) if (outline.slides[w.index]?.imageIntent || outline.slides[w.index]?.imageQuery) hold.pictures.warm(w.req)

      // 3 ─ slide content, in batches (a failed batch retries alone; finished batches are checkpointed)
      contents = cp.contents ?? []
      /** start the picture lookup of every slide from `from` on, using the slides written so far */
      const startPictures = (from: number) => { for (const w of pictureRequests(contents, outline, analysis)) if (w.index >= from) hold.pictures?.add(w.req) }
      startPictures(0) // slides an earlier attempt of this job already wrote
      if (contents.length < outline.slides.length) {
        // Each batch prompt is built from the outline (never from another batch's text), so batches are independent and run side by side.
        const batches: { from: number; slides: typeof outline.slides }[] = []
        for (let from = contents.length, size = from === 0 && deckId ? FIRST_BATCH : BATCH; from < outline.slides.length; from += size, size = BATCH) batches.push({ from, slides: outline.slides.slice(from, from + size) })
        const finished = new Map<number, SlideContent[]>()
        let nextBatch = 0
        /** puts the slides from `from` on (as far as written) into the open deck: composed in the deck's design, pictures from the template library until the real ones arrive */
        const showSlides = async (from: number) => {
          if (!deckId || !current) return
          const shownDesign = await designOnce(analysis)
          const composed = composeDeck(contents, shownDesign, opts.aspectRatio, () => nanoid(10), assetBase, analysis.category).slice(from)
          const fresh = new Map(composed.map((c, k) => [slideIds[from + k]!, stableElementIds({ locked: false, validation: { status: 'pending', issues: [] }, ...c, id: slideIds[from + k]! } as Slide)]))
          current = { ...current, slides: current.slides.map((sl) => fresh.get(sl.id) ?? sl) }
          await write(current)
          mark('firstSlide')
        }
        let saved: Promise<void> = Promise.resolve() // writes happen one at a time, in order, so an older snapshot can never land after a newer one
        await stage(jobId, 'generating', 30)
        await runPool(batches, opts.parallel ?? PARALLEL_CALLS, async (b) => {
          const { slides } = await gateway.run({ priority: job.lane,
            route: tierRoute, model: opts.model, requestType: 'slide_content',
            ...slidesPrompt({ analysis, deckTitle: outline.title, outlineSlides: b.slides, startIndex: b.from, totalSlides: outline.slides.length, sources }),
            schema: z.object({ slides: z.array(slideContentSchema).length(b.slides.length) }), ctx,
          })
          return slides.map((s) => sanitizeContent(s, knownIds, allowNumeric))
        }, async (result, i) => {
          finished.set(i, result)
          // keep only the unbroken run of finished batches: a retry resumes right after it and never repeats paid work
          const before = contents.length
          while (finished.has(nextBatch)) { contents.push(...finished.get(nextBatch)!); nextBatch++ }
          startPictures(before) // these slides' pictures are looked up while the other batches, the critic and the repairs are still running
          cp.contents = contents
          saved = saved.then(async () => { await saveCheckpoint(jobId, cp); await stage(jobId, 'generating', 30 + Math.round((contents.length / outline.slides.length) * 40)); await showSlides(before) })
          await saved
        })
      }

      // 3b ─ quality gate (code, not prompt): invented numbers, sample leakage, empty/duplicate slides, uncovered topics.
      // One repair pass rewrites the offending slides with the exact problem; what still fails is fixed deterministically or reported.
      await stage(jobId, 'validating', 74)
      const rewriteSlides = async (todo: { slide: number; problem: string }[]) => {
        const bySlide = new Map<number, string[]>()
        for (const t of todo) bySlide.set(t.slide, [...(bySlide.get(t.slide) ?? []), t.problem])
        // each rewrite is independent (one slide, its own problems), so they run side by side
        await runPool([...bySlide], opts.parallel ?? PARALLEL_CALLS, async ([n, problems]) => {
          const entry = outline.slides[n - 1]
          if (!entry) return
          const { slides } = await gateway.run({ priority: job.lane,
            route: tierRoute, model: opts.model, requestType: 'slide_content',
            ...slidesPrompt({ analysis, deckTitle: outline.title, outlineSlides: [entry], startIndex: n - 1, totalSlides: outline.slides.length, sources, repair: problems.map((problem) => ({ slide: 1, problem })) }),
            schema: z.object({ slides: z.array(slideContentSchema).length(1) }), ctx,
          })
          contents[n - 1] = sanitizeContent(slides[0]!, knownIds, allowNumeric)
        })
      }
      let issues: QualityIssue[] = checkContents(contents, { userTexts, analysis })
      if (!cp.repaired) {
        let todo = repairRequests(issues)
        // premium/frontier plans also get a second model reading the whole deck against the brief
        if (opts.tier !== 'starter') {
          try {
            const critic = await gateway.run({ priority: job.lane, route: 'quality', model: opts.model, requestType: 'deck_critic', ...criticPrompt({ analysis, userPrompt: prompt, slides: contents.map((c) => textOf(c).join(' | ').slice(0, 600)) }), schema: z.object({ defects: z.array(z.object({ slide: z.number().int().min(1).max(MAX_DECK_SLIDES), issue: z.string().max(240) })).max(8).default([]) }), ctx })
            todo = [...todo, ...critic.defects.filter((d) => d.slide <= contents.length).map((d) => ({ slide: d.slide, problem: d.issue }))]
          } catch { /* the critic is a bonus: never fail a deck because it was unavailable */ }
        }
        if (todo.length) { await rewriteSlides(todo.slice(0, 8)); cp.contents = contents }
        cp.repaired = true
        await saveCheckpoint(jobId, cp)
        issues = checkContents(contents, { userTexts, analysis })
      }
      const allowed = allowedNumbers([...userTexts, ...analysis.facts])
      const corpus = [...userTexts, ...analysis.facts].join('\n')
      for (const i of issues) if (i.kind === 'invented_number' && i.slide > 0) contents[i.slide - 1] = stripInventedNumbers(contents[i.slide - 1]!, allowed, corpus)
      cp.report = { instructions: INSTRUCTIONS_VERSION, remaining: checkContents(contents, { userTexts, analysis }).map((i) => ({ slide: i.slide, kind: i.kind })) }
    }
  }

  // 3b ─ the CHARTS the request asked for, from the figures found for them (generation/figures.ts; owner bug report 2026-12-19): put on slides by code, never left to the
  // model's choice of layouts (it chose text layouts with the figures in hand). A figure must still be in its source, word for word; one that is not is not shown.
  // The notes live in report.figureNotes (their own field: the attachments step rewrites report.attachments).
  if (opts.figures?.length && (opts.morph || opts.morphTemplate || contents.length <= 2)) {
    const all = opts.figures.map((f) => f.about)
    cp.report = { ...(cp.report as object), figureNotes: [`No chart for ${all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : all[0]}: ${opts.morph || opts.morphTemplate ? 'a Morph deck has no chart slides' : 'the deck is too short for a chart slide'}. Edit with AI can add a chart slide.`] }
    await saveCheckpoint(jobId, cp)
  } else if (opts.figures?.length) {
    const texts = [{ id: 'request', text: prompt }, ...sources.map((s) => ({ id: s.id, text: s.text }))]
    const sure = recheckFigures(opts.figures, texts)
    const titleOf = (id: string) => (id === 'request' ? 'your request' : (() => { const s = sources.find((x) => x.id === id); return s ? `${s.title}${s.url && /wikipedia\.org/.test(s.url) ? ' (Wikipedia)' : ''}` : 'your source' })())
    const r = placeFigures(contents, sure, titleOf)
    contents = r.contents
    cp.contents = contents
    const placedNotes = r.placed.map((x) => `The figures for ${x.about} are on slide ${x.slide}, with their source.`)
    const lost = opts.figures.map((f) => f.about).filter((a) => !r.placed.some((x) => x.about === a))
    const lostNote = missingFiguresNote(lost)
    cp.report = { ...(cp.report as object), figureNotes: [...placedNotes, ...(lostNote ? [lostNote] : [])] }
    await saveCheckpoint(jobId, cp)
  }

  // 4 ─ pictures that MATCH each slide (stock search / tagged library, verified by a vision check). A missing picture beats a wrong one.
  await stage(jobId, 'rendering', 82)
  let picks: (Photo | null | undefined)[] = contents.map(() => undefined)
  if (opts.morph && deckId && cp.morph) {
    // a Morph deck has ONE picture (its hero, on every slide that has one); a missing picture leaves the colour block
    hold.pictures ??= await openPictureSession({ userId: job.userId, jobId, own: cp.attach?.own })
    hold.pictures.add(heroRequest(cp.morph, analysis))
    const hero = await hold.pictures.result(0)
    contents = morphContents(cp.morph, hero ? { url: hero.src, alt: hero.alt, ...(hero.attribution ? { attribution: hero.attribution } : {}) } : null)
    if (cp.attach) cp.report = { ...(cp.report as object), attachments: [...cp.attach.notes, ...ownPictureNotes(cp.attach.own, new Map(hero?.source === 'own' ? [[hero.src, [1]]] : []), "the deck's picture (a Morph deck shows one picture)")] }
    cp.report = { ...(cp.report as object), pictures: { slots: 1, placed: hero ? 1 : 0, stockBlocked: hold.pictures.blocked() } }
  } else {
    const wanted = pictureRequests(contents, outline, analysis)
    // "replace the pictures": each slide's lookup skips the picture it shows now, so a refresh finds a DIFFERENT one (the same search used to return the same photo)
    const showing = opts.picturesOnly && existingDoc ? existingDoc.slides.filter((sl) => sl.content && !sl.manual).map(existingPicture) : []
    for (const w of wanted) { const old = showing[w.index]; if (old) w.req.avoid = [old.src] }
    // pictures-only jobs have no writing phase, so their session opens here; for new decks it has been running since the outline
    hold.pictures ??= await openPictureSession({ userId: job.userId, jobId, own: cp.attach?.own })
    // A slide whose text did not change since its lookup started keeps that lookup (nothing is repeated); one the repair pass rewrote is looked up again against its new text.
    for (const w of wanted) hold.pictures.add(w.req)
    const picked = await Promise.all(wanted.map((w) => hold.pictures!.result(w.index)))
    picks = contents.map(() => undefined)
    wanted.forEach((w, k) => { const p = picked[k]; picks[w.index] = p ? { src: p.src, alt: p.alt, ...(p.attribution ? { attribution: p.attribution } : {}) } : null })
    // refreshing pictures never LOSES one: a slide that showed a picture keeps it unless a DIFFERENT one was found (keep-pictures.ts); the kept slides go into the report
    let keptPictures: number[] = [], keptSlides: number[] = []
    if (opts.picturesOnly && existingDoc) {
      const designed = existingDoc.slides.filter((sl) => sl.content && !sl.manual)
      const r = keepExistingPictures(picks, designed.map(existingPicture))
      picks = r.picks as typeof picks; keptPictures = r.kept
      // the slide NUMBERS the person sees (a pictures-only refresh keeps every slide in its place)
      keptSlides = r.kept.map((i) => existingDoc.slides.indexOf(designed[i]!) + 1).filter((n) => n > 0)
    }
    // a picture+text slide with no picture becomes a plain text slide (never an empty frame)
    contents = contents.map((c, i) => (c.layout === 'split-image-text' && picks[i] === null ? ({ layout: 'title-body', title: c.title, bullets: c.bullets, speakerNotes: c.speakerNotes, sources: c.sources } as SlideContent) : c))
    cp.report = { ...(cp.report as object), pictures: { slots: wanted.length, placed: picks.filter(Boolean).length, missing: wanted.filter((w) => !picks[w.index]).map((w) => w.index), ...(keptPictures.length ? { kept: keptPictures, keptSlides } : {}), stockBlocked: hold.pictures.blocked(), unsplashRequests: hold.pictures.stats() } }
  }

  // 5 ─ layout (deterministic) in the design, then validation (+ one condense-and-retry pass for overflow)
  // A NEW deck gets the template that fits ITS topic (one small model call over the category's shortlist, remembered in the checkpoint so a retry never repeats it);
  // a rewrite or remix keeps the existing deck's look and never asks.
  const design = await designOnce(analysis)
  const theme = design.theme
  const build = (cs: SlideContent[]): Presentation => {
    const composed = composeDeck(cs, design, opts.aspectRatio, () => nanoid(10), assetBase, analysis.category, picks).map((c, i): Slide => { const sl = { id: deckId ? slideIds[i]! : nanoid(12), locked: false, validation: { status: 'pending' as const, issues: [] }, ...c } as Slide; return deckId ? (sl.layoutId === 'morph' ? { ...sl, id: slideIds[i]! } : stableElementIds({ ...sl, id: slideIds[i]! })) : sl }) // a Morph slide's elements already have their stable names (m-title, m-c0…)
    // pictures-only: hand-edited slides are kept exactly as they were, in their original positions
    let slides = composed
    if (opts.picturesOnly && existingDoc) { let k = 0; slides = existingDoc.slides.map((sl) => (sl.content && !sl.manual ? composed[k++]! : sl)) }
    return { schemaVersion: SCHEMA_VERSION, id: '', title: (opts.picturesOnly && existingDoc ? existingDoc.title : outline.title).slice(0, 200), aspectRatio: opts.aspectRatio, language: analysis.language, theme, sources: sourceRefs, slides }
  }
  // a deck "with icons": an icon on each point, picked by code from what the point says (generation/icons.ts)
  if (analysis.icons && !opts.morph && !opts.picturesOnly) contents = withPointIcons(contents, analysis.icons, env.WEB_URL)
  await stage(jobId, 'validating', 92)
  let { doc, report } = applyValidation(build(contents))
  // EVERY photo the person attached to be shown is drawn on a slide: a photo handed to a slide whose design draws no picture there (some title styles) takes the place of a
  // stock photo on a picture + text slide, else a plain text slide becomes a picture + text slide for it. Then the notes say where each one IS (from the drawn deck, not the plan).
  if (cp.attach?.own.length && !opts.morph) {
    const drawn = (d: Presentation) => new Set(d.slides.flatMap((sl) => sl.elements.flatMap((e) => (e.type === 'image' && e.src ? [e.src] : []))))
    const ownUrls = new Set(cp.attach.own.map((o) => o.url))
    const missing = cp.attach.own.filter((o) => !drawn(doc).has(o.url))
    if (missing.length) {
      for (const o of missing) {
        const shown = drawn(doc)
        let i = contents.findIndex((c, k) => c.layout === 'split-image-text' && !!picks[k] && !ownUrls.has(picks[k]!.src) && shown.has(picks[k]!.src))
        if (i < 0) {
          i = contents.findIndex((c, k) => c.layout === 'title-body' && k > 0 && k < contents.length - 1)
          if (i >= 0) { const c = contents[i] as Extract<SlideContent, { layout: 'title-body' }>; contents[i] = { layout: 'split-image-text', title: c.title, bullets: c.bullets.slice(0, 4), imagePrompt: o.alt.slice(0, 200), imageAlt: o.alt.slice(0, 140), speakerNotes: c.speakerNotes, sources: c.sources } as SlideContent }
        }
        if (i >= 0) picks[i] = { src: o.url, alt: o.alt.slice(0, 200) }
        ;({ doc, report } = applyValidation(build(contents)))
      }
    }
    const placedOn = new Map<string, number[]>()
    doc.slides.forEach((sl, k) => { for (const e of sl.elements) if (e.type === 'image' && e.src && ownUrls.has(e.src) && !placedOn.get(e.src)?.includes(k + 1)) placedOn.set(e.src, [...(placedOn.get(e.src) ?? []), k + 1]) })
    cp.report = { ...(cp.report as object), attachments: [...cp.attach.notes, ...ownPictureNotes(cp.attach.own, placedOn)] }
  } else if (cp.attach && !opts.morph) cp.report = { ...(cp.report as object), attachments: cp.attach.notes }
  // a slide whose text overflowed, or could only be fitted in type smaller than 11 pt, gets its words shortened (one pass) instead of shipping tiny type
  // (a Morph deck's cards are small on some scenes by design and must stay identical on every slide, so only a real overflow shortens a Morph slide's words)
  const tooSmall = (i: { code: string }) => i.code === 'small_text' && !opts.morph
  // a pictures-only refresh PROMISES the words stay exactly as they are (C37, 2026-12-15: words were shortened on slides that overflow in today's engine): never condensed
  if (!opts.picturesOnly && (report.errors > 0 || report.slides.some((s) => s.issues.some(tooSmall)))) {
    const bad = new Set(report.slides.filter((s) => s.issues.some((i) => i.severity === 'error' || tooSmall(i))).map((s) => s.slideId))
    const fixed = contents.map((c, i) => (bad.has(doc.slides[i]!.id) ? condense(c) : c))
    ;({ doc, report } = applyValidation(build(fixed)))
  }
  if (analysis.icons && !opts.morph && !opts.picturesOnly) cp.report = { ...(cp.report as object), attachments: [...(((cp.report as { attachments?: string[] } | undefined)?.attachments) ?? []), ...iconNotes(doc, analysis.icons)] }


  // 6a ─ a deck that is already open (every new deck and remix): the finished deck is written over the placeholders and drafts, keeping whatever the person changed meanwhile
  if (deckId) {
    doc = { ...doc, id: deckId }
    await write(doc)
    mark('done')
    const done = await db.update(generationJob).set({ status: 'completed', progress: 100, updatedAt: new Date(), lockedUntil: null, checkpoint: { ...cp, report: { ...(cp.report as object), timing: cp.marks, completeness: report.completeness, errors: report.errors, warnings: report.warnings } } }).where(and(eq(generationJob.id, jobId), ne(generationJob.status, 'cancelled'))).returning({ id: generationJob.id })
    if (done.length === 0) throw new JobCancelled()
    return
  }

  // 6b ─ a rewrite replaces the existing deck's content in one step; a job queued before decks opened early still creates its deck here (transaction; the locked job row makes this idempotent)
  let published: { deck: string; rev: number } | null = null
  await db.transaction(async (tx) => {
    const [locked] = await tx.select().from(generationJob).where(eq(generationJob.id, jobId)).for('update')
    if (!locked || locked.status === 'cancelled') throw new JobCancelled()
    if (locked.presentationId) return // a previous attempt already persisted
    const id = opts.targetPresentationId ?? nanoid()
    doc = { ...doc, id }
    if (opts.targetPresentationId) {
      // Rewrite in place: a NEW version of the same deck (the old one stays in version history), revision bumped so open editors see a conflict-free reload
      const [p] = await tx.select().from(presentation).where(and(eq(presentation.id, id), eq(presentation.userId, job.userId))).for('update')
      if (!p) throw new Error('target presentation not found')
      const v = p.latestVersion + 1
      await tx.insert(presentationVersion).values({ id: nanoid(), presentationId: id, version: v, document: doc, createdBy: 'generation' })
      await tx.update(presentation).set({ title: doc.title, latestVersion: v, revision: p.revision + 1, updatedAt: new Date() }).where(eq(presentation.id, id))
      published = { deck: id, rev: p.revision + 1 }
    } else {
      await tx.insert(presentation).values({ id, userId: job.userId, title: doc.title, aspectRatio: doc.aspectRatio, latestVersion: 1 })
      await tx.insert(presentationVersion).values({ id: nanoid(), presentationId: id, version: 1, document: doc, createdBy: 'generation' })
    }
    await tx.update(generationJob).set({ status: 'completed', progress: 100, presentationId: id, updatedAt: new Date(), lockedUntil: null, checkpoint: { ...cp, report: { ...(cp.report as object), completeness: report.completeness, errors: report.errors, warnings: report.warnings } } }).where(eq(generationJob.id, jobId))
  })
  const pub = published as { deck: string; rev: number } | null
  if (pub) publishRevision(pub.deck, pub.rev, job.userId) // anyone editing the deck sees the rebuilt version
}
