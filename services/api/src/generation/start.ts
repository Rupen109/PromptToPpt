import { and, count, eq, gte, inArray, isNull, notInArray, sql } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { z } from 'zod'
import { designById, getTheme } from '@prompttoppt/theme'
import { getMorphTemplate } from '@prompttoppt/theme/morph-templates'
import { planScenes, requestFacts } from './morph-scenes.ts'
import { productPicture } from './sources.ts'
import { markUsed } from './morph-log.ts'
import { DECK_PROMPT_LIMIT, MORPH_MAX_SLIDES, SCHEMA_VERSION, aspectRatioSchema, deckLanguage, deckPromptTooLong, directionSchema, promptAnalysisSchema, type AspectRatio } from '@prompttoppt/validation'
import { catalog } from '../ai/gateway.ts'
import { chooseModel } from '../routes/models.ts'
import { assertBrand, getKit } from '../brand/kits.ts'
import { getBrandTheme } from '../brand/themes.ts'
import { GateError } from '../billing/errors.ts'
import { estimateGeneration, refundCredits, reserveCredits } from '../billing/credits.ts'
import { assertTemplateFromFile, assertModelTier, morphDecksUsed, assertMorph, assertMorphQuota, assertPresentationQuota, assertSlideLimit, getEntitlements } from '../billing/entitlements.ts'
import { insertDeck } from '../decks/create.ts'
import { db } from '../db/index.ts'
import { generationJob, presentation, presentationVersion, sourceDocument } from '../db/schema.ts'
import { env } from '../env.ts'
import { MAX_SLIDES, resolveSlideCount } from './policy.ts'
import { templateSlideCount } from './uploaded-template.ts'
import { getUserTemplate } from '../template-import/user-templates.ts'
import type { UploadedTemplate } from '../template-import/types.ts'
import { placeholderSlide } from './progress.ts'
import { laneOfSpeed, PARALLEL_BY_LANE } from './queue.ts'
import { notifyJob } from './wake.ts'
import { jobView as view } from './view.ts'

/**
 * Starting a deck: every gate, the credit reservation, the deck itself (created now, written into as it is generated) and the job.
 * One function for everything that starts a generation (the route, tools and scripts), so there is a single place where the rules live.
 */
export const err = (code: string, message: string) => ({ success: false as const, error: { code, message } })
export const MAX_ACTIVE_JOBS_PER_USER = 2
export const promptField = z.string().trim().min(3).max(DECK_PROMPT_LIMIT, deckPromptTooLong())
export const sourceIds = z.array(z.string().max(64)).max(10).default([])
/** a language from the deck language list (100+); anything else is a 400, so the model is never told an invented language */
export const languageField = z.string().max(12).refine((c) => deckLanguage(c) !== undefined, 'Unknown language').optional()

export const createJob = z.object({
  prompt: promptField,
  analysis: promptAnalysisSchema.optional(),
  direction: directionSchema.optional(),
  slideCount: z.number().int().min(3).max(MAX_SLIDES).optional(), // plan cap enforced below
  /** template design to build with; omitted → chosen from the deck's category and the plan */
  designId: z.string().max(80).optional(),
  /** rewrite this existing deck of yours instead of creating a new one */
  targetPresentationId: z.string().max(64).optional(),
  /** with targetPresentationId: keep all words, only replace the pictures */
  picturesOnly: z.boolean().default(false),
  /** catalog id the user picked (GET /models); omitted → the plan's default model */
  model: z.string().max(120).optional(),
  /** remix this deck of yours into a NEW deck (Pro/Gold): same look and format, content taken from the deck's text source (see POST /presentations/:id/remix-source) */
  remixOf: z.string().max(64).optional(),
  /** remix this PowerPoint (the title of the attached .pptx source): a NEW deck whose content is that file's slides, in a fresh design (Pro, Gold, Premium) */
  remixFile: z.string().max(200).optional(),
  /** the shape of a NEW deck: 16:9 (default), 4:3, 1:1 or 9:16; a remix of a deck may change it; a rewrite keeps the deck's, a deck in your own design keeps the file's. Morph is 16:9 only. */
  aspectRatio: aspectRatioSchema.optional(),
  /** build a new deck in this brand kit (Pro/Gold); ignored when rewriting an existing deck */
  brandKitId: z.string().max(32).optional(),
  /** a theme made from a brand kit (brand/themes.ts): its design, mode and kit together */
  brandThemeId: z.string().max(32).optional(),
  sourceIds,
  /** the figure sets the person asked to chart that were not found (generation/figures.ts, shown on the create screen): the deck then says which charts were left out and why */
  figuresMissing: z.array(z.string().trim().min(1).max(120)).max(6).optional(),
  /** the figures found for the charts the request asks for (generation/figures.ts, with the source words that hold each): RE-CHECKED against the sources when the deck is built */
  figures: z.array(z.object({ about: z.string().trim().min(1).max(120), figures: z.array(z.object({ label: z.string().max(120), value: z.string().max(60), period: z.string().max(40).optional(), sourceId: z.string().max(64), quote: z.string().max(400) })).min(1).max(12) })).max(6).optional(),
  /** build a Morph deck: slides made from the same elements, which move and regroup from slide to slide (Gold/Premium; a new presentation only) */
  morph: z.boolean().optional(),
  /** build the deck from one of the Morph templates (its layout, pictures and movement; only the words are written). Counts as a Morph deck. */
  morphTemplate: z.string().max(40).optional(),
  /** build the deck in the look of one of YOUR uploaded designs (Pro, Gold, Premium): its theme, fonts and slide layouts; a new presentation only */
  fromTemplateId: z.string().max(40).optional(),
  /** with fromTemplateId: 'ai' writes the words from the request; 'manual' makes the slides with neutral placeholders for the person to type into (no AI call, no credits) */
  templateMode: z.enum(['ai', 'manual']).default('ai'),
  /** the language the person chose for the deck (any of the 100+ in the picker); omitted → detected from the request */
  language: languageField,
  /** generated once per user action in the client; retries of the same action reuse it */
  idempotencyKey: z.string().min(8).max(64),
})

export type CreateJobInput = z.infer<typeof createJob>

/** The result is what the route sends: a status and a JSON body (gate errors are thrown, as before, and rendered by the app's error handler). */
export async function startDeckJob(userId: string, body: CreateJobInput): Promise<{ status: number; body: unknown }> {
  const reply = (b: unknown, status: number) => ({ status, body: b })
  // Idempotent: same (user, key) returns the existing job — no second deck, no second charge.
  const [existing] = await db.select().from(generationJob).where(and(eq(generationJob.userId, userId), eq(generationJob.idempotencyKey, body.idempotencyKey)))
  if (existing) return reply({ success: true, data: view(existing) }, 200)

  // Server-side limits (spec: never trust the client; plan-based limits replace this in Phase 5).
  const since = new Date(Date.now() - 24 * 3600_000)
  const [{ n } = { n: 0 }] = await db.select({ n: count() }).from(generationJob).where(and(eq(generationJob.userId, userId), gte(generationJob.createdAt, since)))
  if (n >= env.GENERATION_DAILY_LIMIT) return reply(err('LIMIT_REACHED', `Daily generation limit (${env.GENERATION_DAILY_LIMIT}) reached`), 429)
  // one account must not fill the shared queue: a few at a time, the rest wait for these to finish
  const [{ active } = { active: 0 }] = await db.select({ active: count() }).from(generationJob).where(and(eq(generationJob.userId, userId), notInArray(generationJob.status, ['completed', 'failed', 'cancelled'])))
  if (active >= MAX_ACTIVE_JOBS_PER_USER) return reply(err('LIMIT_REACHED', `You already have ${active} presentations being created. Wait for one to finish before starting another.`), 429)

  if (body.sourceIds.length) {
    const owned = await db.select({ id: sourceDocument.id }).from(sourceDocument).where(and(eq(sourceDocument.userId, userId), inArray(sourceDocument.id, body.sourceIds)))
    if (owned.length !== new Set(body.sourceIds).size) return reply(err('INVALID_SOURCE', 'Unknown source'), 400)
  }

  // Plan gates — all decided from server-side entitlements, never from anything the client sent about its plan.
  const ent = await getEntitlements(userId)
  if (body.slideCount !== undefined) assertSlideLimit(ent, body.slideCount)
  let fileTpl: UploadedTemplate | undefined
  if (body.fromTemplateId) {
    if (body.targetPresentationId || body.remixOf || body.picturesOnly || body.morph || body.morphTemplate) return reply(err('INVALID_REQUEST', 'A presentation in your own design is made as a new presentation: it cannot be combined with remix, rewrite, pictures-only or Morph.'), 400)
    if (body.designId || body.brandKitId || body.brandThemeId) return reply(err('INVALID_REQUEST', 'A presentation in your own design already has its look: do not choose a template or brand kit as well.'), 400)
    assertTemplateFromFile(ent) // from the plan, never from the browser: checked on every start
    fileTpl = (await getUserTemplate(userId, body.fromTemplateId))?.template
    if (!fileTpl) return reply(err('NOT_FOUND', 'That design was not found. Upload it again.'), 404)
  }
  const design = body.designId ? designById(body.designId) : undefined
  if (body.designId && !design) return reply(err('INVALID_TEMPLATE', 'Unknown template'), 400)
  if (design?.premium && !ent.features.premiumTemplates) throw new GateError('UPGRADE_REQUIRED', `"${design.name}" is a Pro template.`, 403, { feature: 'premiumTemplates' })
  if (body.remixFile) {
    if (body.targetPresentationId || body.remixOf || body.picturesOnly || body.morph || body.morphTemplate || body.fromTemplateId) return reply(err('INVALID_REQUEST', 'Remixing a PowerPoint makes a new presentation: it cannot be combined with rewrite, Morph or your own design.'), 400)
    if (!body.sourceIds || body.sourceIds.length === 0) return reply(err('REMIX_NEEDS_SOURCE', 'A remix needs the PowerPoint it is built from. Choose the file again.'), 400)
    if (ent.plan.id === 'starter') throw new GateError('UPGRADE_REQUIRED', 'Remixing a presentation is available on Pro, Gold and Premium.', 403, { feature: 'remix' })
  }
  if ((body.morph || body.morphTemplate) && body.aspectRatio && body.aspectRatio !== '16:9') return reply(err('INVALID_REQUEST', 'Morph animation is made in the widescreen (16:9) format.'), 400)
  if (body.fromTemplateId && body.aspectRatio) return reply(err('INVALID_REQUEST', 'A deck in your own design keeps the shape of that design.'), 400)
  let remixAspect: string | undefined
  if (body.remixOf) {
    if (body.targetPresentationId) return reply(err('INVALID_REQUEST', 'Choose either remix or rewrite'), 400)
    if (!body.sourceIds || body.sourceIds.length === 0) return reply(err('REMIX_NEEDS_SOURCE', 'A remix needs the presentation text it is built from. Start the remix again.'), 400) // without it the model would invent content
    if (ent.plan.id === 'starter') throw new GateError('UPGRADE_REQUIRED', 'Remixing a presentation is available on Pro, Gold and Premium.', 403, { feature: 'remix' })
    const [orig] = await db.select({ aspectRatio: presentation.aspectRatio }).from(presentation).where(and(eq(presentation.id, body.remixOf), eq(presentation.userId, userId), isNull(presentation.deletedAt)))
    if (!orig) return reply(err('NOT_FOUND', 'Presentation not found'), 404)
    remixAspect = orig.aspectRatio
  }
  if (body.morphTemplate) {
    if (!getMorphTemplate(body.morphTemplate)) return reply(err('INVALID_MORPH_TEMPLATE', 'That Morph template does not exist.'), 400)
    body.morph = true // a template deck is a Morph deck: same plan gate, same monthly allowance
  }
  if (body.morph) {
    if (body.targetPresentationId || body.remixOf || body.picturesOnly) return reply(err('INVALID_REQUEST', 'A Morph presentation is made as a new presentation.'), 400)
    assertMorph(ent) // Gold and Premium: checked here from the plan, never from what the browser says
    assertMorphQuota(ent) // this month's allowance (re-checked under a lock below, so parallel starts cannot pass together)
  }
  if (body.brandThemeId) {
    if (body.designId || body.brandKitId || body.targetPresentationId || body.remixOf || body.remixFile) return reply(err('INVALID_REQUEST', 'A brand theme is the whole look of a new presentation: do not choose a template or brand kit as well.'), 400)
    assertBrand(ent)
    const t = await getBrandTheme(userId, body.brandThemeId)
    if (!t) return reply(err('INVALID_BRAND_THEME', 'Unknown brand theme'), 400)
    if (designById(t.designId)?.premium && !ent.features.premiumTemplates) throw new GateError('UPGRADE_REQUIRED', `"${t.designName}" is a Pro template.`, 403, { feature: 'premiumTemplates' })
  }
  if (body.brandKitId) {
    assertBrand(ent)
    if (!(await getKit(userId, body.brandKitId))) return reply(err('INVALID_BRAND_KIT', 'Unknown brand kit'), 400)
  }
  let target: { aspectRatio: string; slideCount: number } | undefined
  if (body.targetPresentationId) {
    const [t] = await db.select({ aspectRatio: presentation.aspectRatio, v: presentation.latestVersion }).from(presentation).where(and(eq(presentation.id, body.targetPresentationId), eq(presentation.userId, userId), isNull(presentation.deletedAt)))
    if (!t) return reply(err('NOT_FOUND', 'Presentation not found'), 404)
    const [ver] = await db.select({ n: sql<number>`jsonb_array_length(${presentationVersion.document}->'slides')` }).from(presentationVersion).where(and(eq(presentationVersion.presentationId, body.targetPresentationId), eq(presentationVersion.version, t.v)))
    target = { aspectRatio: t.aspectRatio, slideCount: Number(ver?.n ?? 8) }
    // the deck's own sources (PDF / site / notes attached when it was created) stay the factual basis of every rewrite
    const [docRow] = await db.select({ ids: sql<string[]>`coalesce((select jsonb_agg(s->>'id') from jsonb_array_elements(${presentationVersion.document}->'sources') s), '[]'::jsonb)` }).from(presentationVersion).where(and(eq(presentationVersion.presentationId, body.targetPresentationId), eq(presentationVersion.version, t.v)))
    for (const sid of docRow?.ids ?? []) if (!body.sourceIds.includes(sid)) body.sourceIds.push(sid)
  } else assertPresentationQuota(ent) // a rewrite replaces an existing deck: it does not use up a new-deck allowance
  const morphTpl = body.morphTemplate ? getMorphTemplate(body.morphTemplate) : undefined
  // A template deck shows the scenes this request can fill, at the length asked for (shorter than the template when the person chose that, or the plan requires it). Settled here, once: the job gets the list.
  let morphPlan = morphTpl ? planScenes(morphTpl, requestFacts(body.analysis ?? { topic: body.prompt.slice(0, 200), facts: [], requiredSections: [] }, body.prompt), body.slideCount) : undefined
  if (morphTpl && morphPlan && morphPlan.scenes.length > ent.limits.maxSlides) morphPlan = planScenes(morphTpl, requestFacts(body.analysis ?? { topic: body.prompt.slice(0, 200), facts: [], requiredSections: [] }, body.prompt), ent.limits.maxSlides)
  if (morphTpl && morphPlan && morphPlan.scenes.length > ent.limits.maxSlides) return reply(err('SLIDE_LIMIT', `This template needs at least ${morphPlan.scenes.length} slides and your plan allows ${ent.limits.maxSlides} in a deck.`), 400)
  // With a picture of the person's own product the scenes about the template's original product (its box, its accessories) are left out; the first and last scene always stay
  if (morphTpl?.swap?.dropScenes?.length && morphPlan && (await productPicture(userId, body.sourceIds ?? []))) {
    const drop = new Set(morphTpl.swap.dropScenes)
    const keep = morphPlan.scenes.filter((id, k) => k === 0 || k === morphPlan!.scenes.length - 1 || !drop.has(id))
    if (keep.length >= 2) morphPlan = { ...morphPlan, scenes: keep }
  }
  // a Morph deck's scenes are planned in one call, so it stays within MORPH_MAX_SLIDES whatever the plan allows (every plan with Morph allows fewer today, except Premium)
  const lengthCap = body.morph ? Math.min(ent.limits.maxSlides, MORPH_MAX_SLIDES) : ent.limits.maxSlides
  const slideCount = fileTpl ? templateSlideCount(fileTpl, body.slideCount ?? body.analysis?.slideCount, ent.limits.maxSlides) : morphPlan ? morphPlan.scenes.length : resolveSlideCount(body.analysis ?? ({ slideCount: undefined } as never), body.direction, body.slideCount ?? (target ? Math.min(Math.max(target.slideCount, 4), ent.limits.maxSlides) : undefined), lengthCap)
  // Model: the user's pick (or the plan default), validated against the live catalogue and THEIR plan's tiers.
  const { rows } = await catalog()
  const picked = chooseModel(ent, rows, body.model)
  if (!picked) return reply(err('INVALID_MODEL', body.model ? 'That model is not available.' : 'No models are available right now.'), 400)
  const tier = picked.accessTier as 'starter' | 'premium' | 'frontier'
  assertModelTier(ent, tier)
  if (body.picturesOnly && !body.targetPresentationId) return reply(err('INVALID_REQUEST', 'picturesOnly needs a presentation'), 400)
  const estimate = fileTpl && body.templateMode === 'manual' ? 0 : await estimateGeneration(tier, body.picturesOnly ? Math.max(1, Math.ceil(slideCount / 4)) : slideCount)

  const id = nanoid()
  await reserveCredits(userId, estimate, 'job', id) // throws INSUFFICIENT_CREDITS (402) before any job exists
  const { prompt, idempotencyKey, ...rest } = body
  const lane = laneOfSpeed(ent.features.speed)
  const options: Record<string, unknown> & { slideIds?: string[] } = { ...rest, ...(morphPlan ? { morphScenes: morphPlan.scenes } : {}), parallel: PARALLEL_BY_LANE[lane], slideCount, tier, model: picked.id, creditsReserved: estimate, premiumTemplates: ent.features.premiumTemplates, ...(target ? { aspectRatio: target.aspectRatio } : fileTpl ? { aspectRatio: fileTpl.aspect } : body.aspectRatio ?? remixAspect ? { aspectRatio: body.aspectRatio ?? remixAspect } : {}) }
  // A NEW deck (or remix) exists from this moment: the browser opens it at once and watches it being written. A rewrite changes an existing deck at the end.
  let deckId: string | null = null
  if (!target) {
    const aspect = ((options as { aspectRatio?: string }).aspectRatio ?? '16:9') as AspectRatio
    const theme = fileTpl ? fileTpl.theme : getTheme('cobalt') // a deck in your own design shows its colours from the first second
    deckId = nanoid()
    const slides = Array.from({ length: slideCount }, () => placeholderSlide(nanoid(12), '', theme))
    const title = fileTpl && body.templateMode === 'manual' ? fileTpl.name.slice(0, 60) : prompt.replace(/\s+/g, ' ').slice(0, 60)
    try {
      await insertDeck(userId, ent, { id: deckId, title, aspectRatio: aspect, doc: { schemaVersion: SCHEMA_VERSION, id: deckId, title, aspectRatio: aspect, language: 'en', theme, sources: [], slides, ...(fileTpl && body.fromTemplateId ? { templateId: body.fromTemplateId } : {}) } })
    } catch (e) {
      await refundCredits(userId, 'job', id) // the deck limit said no: nothing was started, nothing is charged
      throw e
    }
    options.slideIds = slides.map((sl) => sl.id)
  }
  const [created] = await db.insert(generationJob).values({ id, userId, prompt, options, idempotencyKey, lane, ...(deckId ? { presentationId: deckId, checkpoint: { slideIds: options.slideIds } } : {}) }).onConflictDoNothing().returning()
  if (!created) {
    // lost a race with a concurrent identical request: give the credits back (and the empty deck), return the winner
    await refundCredits(userId, 'job', id)
    if (deckId) await db.delete(presentation).where(eq(presentation.id, deckId))
    const [again] = await db.select().from(generationJob).where(and(eq(generationJob.userId, userId), eq(generationJob.idempotencyKey, idempotencyKey)))
    return reply({ success: true, data: view(again!) }, 200)
  }
  if (body.morph) {
    // Parallel starts can all read "9 of 10 used" and all pass the check above. Counting AFTER the insert, in a fixed order (time, then id), lets exactly the first ones in stay.
    const rank = await morphDecksUsed(userId, ent.period.start, { createdAt: created.createdAt, id: created.id })
    if (rank > ent.features.morphDecksPerMonth) {
      await refundCredits(userId, 'job', id)
      await db.delete(generationJob).where(eq(generationJob.id, id))
      if (deckId) await db.delete(presentation).where(eq(presentation.id, deckId))
      assertMorphQuota({ ...ent, usage: { ...ent.usage, morphDecksThisPeriod: rank } })
    }
  }
  if (body.morph) await markUsed(userId, body.prompt, body.morphTemplate ?? null) // what the recommendation turned into (the owner's Morph matches report)
  await notifyJob() // an idle worker starts it now
  return reply({ success: true, data: view(created) }, 201)
}
