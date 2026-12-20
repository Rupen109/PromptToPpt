import { streamSSE } from 'hono/streaming'
import type { MiddlewareHandler } from 'hono'
import { followProgress, keptSteps, progressFor, stagesOf, timing } from '../assistant/progress.ts'
import { logEvent } from '../lib/log.ts'
import { endRun, startRun, stopRun, type RunHandle, type StopReason } from '../assistant/runs.ts'
import { quickConfirm } from '../assistant/quick.ts'
import { Hono } from 'hono'
import { nothingChangedReply } from '../assistant/replies.ts'
import { bodyLimit } from 'hono/body-limit'
import { zValidator } from '../lib/validate.ts'
import { and, asc, desc, eq, gte, inArray, isNull, notInArray, sql } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { loadMemory, rememberFromMessage } from '../assistant/memory/store.ts'
import { explicitForget, explicitNotes, withExplicit } from '../assistant/memory/notes.ts'
import { qrPng } from '../assistant/qr.ts'
import { assetUrl, storeAsset } from '../brand/assets.ts'
import { LIMITS as TRANSLATE_LIMITS, checkedLine, replyLanguage, translateOutput as replyTranslation, translatePrompt } from '../assistant/reply-language.ts'
import { EMPTY_MEMORY, type MemoryContext } from '../assistant/memory/blocks.ts'
import { z } from 'zod'
import { AIUnavailableError } from '@prompttoppt/ai'
import { PREMIUM_THEME_IDS, composeSlide, describeElement, designById, expectationsFromChanges, getTheme, slideTitle, templateSlides } from '@prompttoppt/theme'
import { MAX_DECK_SLIDES, SOURCE_TYPES, aspectRatioSchema, compactSlides, findUrls, presentationSchema, profileColumns, LAYOUTS_BEFORE_DATA_SLIDES, type AccessTier, type Presentation, type PhotoCredit, type SlideContent, ASSIST_LIMITS, clip, withoutIcons } from '@prompttoppt/validation'
import { aiAssistInput, aiAssistOutput, aiAssistPrompt, compileAssist, isSmallTalk, smallTalkReply, CHAT_REPLY, LIST_SHORTFALL, morePointsAsked, aimsAtOneSlide, namesOneSlide, needsSlideChoice, photoApplied } from '../ai/ai-assist.ts'
import { resolvePhoto } from '../ai/photo-resolve.ts'
import { readLinkedPages, type LinkedPage } from '../ai/linked-pages.ts'
import { aiEditInput, aiEditOutput, aiEditPrompt } from '../ai/ai-edit.ts'
import { sameUrl } from '../sources/same-url.ts'
import { askDeckInput, askDeckOutput, askDeckPrompt, deckDigest } from '../ai/ask-deck.ts'
import { aiConfigured, catalog, gateway } from '../ai/gateway.ts'
import { resolveAccess } from '../collab/access.ts'
import { publishRevision } from '../live/bus.ts'
import { isPremiumTheme, lookOf } from '../billing/premium-look.ts'
import { creditPrice, refundCredits, reserveCredits } from '../billing/credits.ts'
import { searchWikipedia, wikiLang } from '../research/wikipedia.ts'
import { briefWithSources, webResearchPrompt } from '../research/web.ts'
import { operationState, recordsOperation } from '../assistant/operations.ts'
import { morphAdded } from '../billing/animation-gate.ts'
import { assertAiEdits, assertMorph, assertAskDeck, assertModelTier, assertPresentationQuota, getEntitlements, livePlanFor } from '../billing/entitlements.ts'
import { BillingError, ConflictError, GateError } from '../billing/errors.ts'
import { db } from '../db/index.ts'
import { env } from '../env.ts'
import { isFlagOn, refuseIfOff, refuseIfOn } from '../flags/flags.ts'
import { audit, ipOf } from '../lib/audit.ts'
import { aiAssistRequest, aiChatMessage, creditLedger, generationJob, presentation, presentationVersion, project, sourceChunk, sourceDocument, sourceTable } from '../db/schema.ts'
import { settleAssistRequest } from '../assistant/settle.ts'
import { buildAnswer, changesTheDeck } from '../assistant/answer.ts'
import { capabilitiesGreeting, quickActions } from '../assistant/registry.ts'
import { readSiteBrandForAssist } from '../assistant/site-brand.ts'
import { loadBrand, loadBrandKits, loadUploads } from '../assistant/loaders.ts'
import { createBrandTheme, listBrandThemes } from '../brand/themes.ts'
import { brandAllowed, createKit, deleteKit, updateKit } from '../brand/kits.ts'
import { hasNumbers, sanitizeContent } from '../generation/policy.ts'
import { loadSources } from '../generation/sources.ts'
import { describeDeck } from '../remix/describe.ts'
import { saveSource, tableRows } from '../sources/store.ts'
import { sourceTables } from '../sources/source-tables.ts'
import { readLink } from '../sources/link.ts'
import type { DataTable, Passage } from '../assistant/capabilities/types.ts'
import { enrichSlides, loadChunks } from '../ai/enrich.ts'
import { byUser, rateLimit } from '../middleware/rate-limit.ts'
import { requireAuth, type AppEnv } from '../middleware/session.ts'
import { chooseModel } from './models.ts'
import { elementOpsAnswer, elementOpsSalvage, intentSalvage, intentSchema } from '../assistant/understand.ts'
import { readBudget, readingSchema, type Reading } from '../assistant/reading.ts'
import { joinParts } from '../assistant/context.ts'
import { deckSourceRegistry } from '../sources/registry.ts'
import { versionInfo } from '../sources/versions.ts'
import { buildSourceBrief } from '../assistant/context.ts'
import { searchChunks, searchPassages } from '../sources/search.ts'
import type { SourcePiece } from '../assistant/capabilities/types.ts'
import { acquireExtraction, releaseExtraction } from '../sources/extraction-lock.ts'
import { continuationView } from '../assistant/capabilities/extract-all.ts'
import { runAssistant } from '../assistant/pipeline.ts'
import { readLogo } from '../media/logo-colours.ts'
import { pictureBytes } from '../media/cutout-picture.ts'
import { picturePalette } from '../brand/picture-palette.ts'
import { loadAttachmentItems } from '../attachments/roles.ts'
import { storedPicture } from '../media/deck-picture.ts'
import { addThread, deckThreads, resolveThreads } from './comments.ts'
import { cleanBox, subjectBoxOutput, subjectBoxPrompt } from '../assistant/vision.ts'
import { designPicturesOf, readDesignFor } from '../assistant/design-read.ts'
import { cutOutPicture, CutoutBusyError } from '../media/cutout-picture.ts'
import { CutoutError } from '../media/cutout.ts'
import { insertDeck } from '../decks/create.ts'
import { safeJobError } from '../generation/view.ts'

export const presentations = new Hono<AppEnv>()
presentations.use('*', requireAuth)

/** A new history snapshot is cut at most this often; saves in between update the latest snapshot in place. */
const SNAPSHOT_EVERY_MS = 5 * 60_000
const notFound = (c: any) => c.json({ success: false, error: { code: 'NOT_FOUND', message: 'Presentation not found' } }, 404)
const mine = (id: string, userId: string) => and(eq(presentation.id, id), eq(presentation.userId, userId), isNull(presentation.deletedAt))


presentations.get('/', async (c) => {
  const projectId = c.req.query('projectId')
  // the first slide + theme ride along so library cards can show a real thumbnail
  const rows = await db
    .select({ id: presentation.id, title: presentation.title, aspectRatio: presentation.aspectRatio, updatedAt: presentation.updatedAt, projectId: presentation.projectId, cover: sql<unknown>`${presentationVersion.document}->'slides'->0`, theme: sql<unknown>`${presentationVersion.document}->'theme'` })
    .from(presentation)
    .leftJoin(presentationVersion, and(eq(presentationVersion.presentationId, presentation.id), eq(presentationVersion.version, presentation.latestVersion)))
    .where(and(eq(presentation.userId, c.get('session')!.user.id), isNull(presentation.deletedAt), ...(projectId ? [eq(presentation.projectId, projectId)] : [])))
    .orderBy(desc(presentation.updatedAt))
    .limit(60)
  return c.json({ success: true, data: rows })
})

/**
 * New deck from a template design (or a blank deck): the design's theme + its category's starter story, composed server-side.
 * Counts toward the monthly presentation allowance; premium designs need the plan feature. No AI, so no credits.
 */
presentations.post('/', rateLimit({ windowMs: 60_000, max: 20, key: (c) => `create:${(c.get('session') as { user: { id: string } }).user.id}` }), zValidator('json', z.object({
  templateId: z.string().max(80).optional(),
  title: z.string().trim().min(1).max(200).optional(),
  aspectRatio: aspectRatioSchema.default('16:9'),
  projectId: z.string().max(40).optional(),
  /** "Create from scratch": one empty slide in the chosen look (templateId then only supplies the colours and fonts) */
  blank: z.boolean().default(false),
  /** the browser's id for this click: sent again after a lost answer, it gets the deck already made (assistant/operations.ts), never a second one */
  requestId: z.string().min(8).max(64).optional(),
})), recordsOperation('create'), async (c) => {
  const userId = c.get('session')!.user.id
  const input = c.req.valid('json')
  const ent = await getEntitlements(userId)

  const design = input.templateId ? designById(input.templateId) : undefined
  if (input.templateId && !design) return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'That template does not exist.' } }, 404)
  if (design?.premium && !ent.features.premiumTemplates) throw new GateError('UPGRADE_REQUIRED', `"${design.name}" is a Pro template.`, 403, { feature: 'premiumTemplates' })
  if (input.projectId) {
    const [proj] = await db.select({ id: project.id }).from(project).where(and(eq(project.id, input.projectId), eq(project.userId, userId), isNull(project.deletedAt)))
    if (!proj) return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'Project not found' } }, 404)
  }

  const id = nanoid()
  const idGen = () => nanoid(12)
  const built = design ? templateSlides(design.id, input.aspectRatio, idGen, `${env.WEB_URL}/template-assets`)! : null
  const theme = built?.theme ?? getTheme('cobalt')
  const blankSlide = () => ({ layoutId: 'blank' as const, manual: true, background: { type: 'color' as const, value: theme.colors.background }, elements: [], speakerNotes: '', sources: [] })
  // a template's story is longer than a small plan allows (Starter: 10): the deck starts with as many of its slides as the plan holds instead of refusing the template
  const slides = input.blank ? [blankSlide()] : (built?.slides.slice(0, ent.limits.maxSlides) ?? [composeSlide({ layout: 'title', title: 'Untitled presentation', subtitle: 'Click to edit', speakerNotes: '', sources: [] }, theme, input.aspectRatio, idGen)])
  const title = input.title ?? design?.name ?? 'Untitled presentation'
  const doc: Presentation = {
    schemaVersion: 1, id, title, aspectRatio: input.aspectRatio, language: 'en', theme, sources: [],
    slides: slides.map((s) => ({ id: nanoid(12), locked: false, validation: { status: 'pending' as const, issues: [] }, ...s })),
  }
  await insertDeck(userId, ent, { id, title, aspectRatio: input.aspectRatio, doc, projectId: input.projectId })
  return c.json({ success: true, data: { id } }, 201)
})

/** The saved (latest) document of one of YOUR decks, or why it cannot be used. */
async function ownLatest(id: string, userId: string): Promise<{ doc: Presentation; projectId: string | null } | 'missing' | 'unreadable'> {
  const [row] = await db.select({ v: presentationVersion.document, projectId: presentation.projectId }).from(presentation)
    .innerJoin(presentationVersion, and(eq(presentationVersion.presentationId, presentation.id), eq(presentationVersion.version, presentation.latestVersion))).where(mine(id, userId))
  if (!row) return 'missing'
  const parsed = presentationSchema.safeParse(row.v)
  return parsed.success ? { doc: parsed.data, projectId: row.projectId } : 'unreadable'
}

/** Exact copy of one of your decks as a NEW deck (its own history). Counts toward the monthly allowance like any new deck; no AI, no credits. */
presentations.post('/:id/duplicate', rateLimit({ windowMs: 60_000, max: 10, key: byUser('dup') }), recordsOperation('duplicate'), async (c) => { // body optional: { requestId } makes a lost answer safe to ask again
  const userId = c.get('session')!.user.id
  const own = await ownLatest(c.req.param('id'), userId)
  if (own === 'missing') return notFound(c)
  if (own === 'unreadable') return c.json({ success: false, error: { code: 'UNREADABLE', message: 'This presentation could not be copied. Open it and try again.' } }, 422)
  const ent = await getEntitlements(userId)
  const id = nanoid()
  const title = `Copy of ${own.doc.title}`.slice(0, 200)
  if (own.doc.slides.length > ent.limits.maxSlides) throw new GateError('UPGRADE_REQUIRED', `The ${ent.plan.name} plan allows up to ${ent.limits.maxSlides} slides per presentation.`, 403, { feature: 'slides', limit: ent.limits.maxSlides })
  await insertDeck(userId, ent, { id, title, aspectRatio: own.doc.aspectRatio, doc: { ...own.doc, id, title }, projectId: own.projectId })
  return c.json({ success: true, data: { id, title } }, 201)
})

/**
 * Step 1 of "Remix": turns one of your decks into a private text source the generator can read (every slide, with its figures),
 * so a remix starts from your real content instead of a blank page. Step 2 is an ordinary generation job (with `remixOf`), which
 * charges credits per slide like any new deck. Pro and Gold.
 */
const REMIX_SOURCES_KEPT = 20
presentations.post('/:id/remix-source', rateLimit({ windowMs: 60_000, max: 10, key: byUser('remix') }), async (c) => {
  const userId = c.get('session')!.user.id
  const ent = await getEntitlements(userId)
  if (ent.plan.id === 'starter') throw new GateError('UPGRADE_REQUIRED', 'Remixing a presentation is available on Pro, Gold and Premium.', 403, { feature: 'remix' })
  const own = await ownLatest(c.req.param('id'), userId)
  if (own === 'missing') return notFound(c)
  if (own === 'unreadable') return c.json({ success: false, error: { code: 'UNREADABLE', message: 'This presentation could not be read. Open it and try again.' } }, 422)
  const text = describeDeck(own.doc)
  if (text.parts.length === 0) return c.json({ success: false, error: { code: 'NOTHING_TO_REMIX', message: 'This presentation has no slide text to remix.' } }, 422)
  const src = await saveSource(userId, 'text', { title: `Remix source: ${own.doc.title}`.slice(0, 200), parts: text.parts })
  // these are working copies: keep only the newest few so remixing never fills the user's source allowance (never one younger than an hour: a queued remix job may still need it)
  await db.execute(sql`delete from source_document where user_id = ${userId} and title like 'Remix source: %' and created_at < now() - interval '1 hour' and id not in (select id from source_document where user_id = ${userId} and title like 'Remix source: %' order by created_at desc limit ${REMIX_SOURCES_KEPT})`)
  return c.json({ success: true, data: { sourceId: src.id, title: own.doc.title, slideCount: own.doc.slides.length, aspectRatio: own.doc.aspectRatio, skipped: text.skipped } }, 201)
})

/** Move a deck into a project (or out: projectId null). Moving is never plan-gated. */
presentations.put('/:id/project', zValidator('json', z.object({ projectId: z.string().max(40).nullable() })), async (c) => {
  const userId = c.get('session')!.user.id
  const { projectId } = c.req.valid('json')
  if (projectId) {
    const [proj] = await db.select({ id: project.id }).from(project).where(and(eq(project.id, projectId), eq(project.userId, userId), isNull(project.deletedAt)))
    if (!proj) return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'Project not found' } }, 404)
  }
  const [row] = await db.update(presentation).set({ projectId }).where(mine(c.req.param('id'), userId)).returning({ id: presentation.id })
  return row ? c.json({ success: true, data: { id: row.id, projectId } }) : notFound(c)
})

presentations.get('/:id', async (c) => {
  const access = await resolveAccess(c.req.param('id'), c.get('session')!.user.id, 'view')
  if (!access) return notFound(c)
  const [p] = await db.select().from(presentation).where(mine(c.req.param('id'), access.ownerId))
  if (!p) return notFound(c)
  // `?since=<revision>`: "give me the deck only if it changed". Open editors ask this while a deck is being written: nothing changed → a few bytes, no document read at all.
  const since = Number(c.req.query('since'))
  if (Number.isInteger(since) && since === p.revision) return c.json({ success: true, data: { unchanged: true, revision: p.revision } })
  // The document goes out exactly as stored: reading it as text and placing it in the answer skips parsing a large JSON document only to write it out again (the hottest read in the product)
  const res = await db.execute<{ doc: string }>(sql`select document::text as doc from presentation_version where presentation_id = ${p.id} and version = ${p.latestVersion}`)
  const doc = res.rows[0]?.doc
  if (!doc) return notFound(c)
  // the most slides the deck may have, under its OWNER's plan (a collaborator edits under it): the editor refuses adding past it before the save would be refused
  const maxSlides = access.role === 'viewer' ? null : (await livePlanFor(access.ownerId)).plan.maxSlides
  return c.body(`{"success":true,"data":{"id":${JSON.stringify(p.id)},"title":${JSON.stringify(p.title)},"revision":${p.revision},"version":${p.latestVersion},"document":${doc},"role":${JSON.stringify(access.role)}${maxSlides ? `,"maxSlides":${maxSlides}` : ''}}}`, 200, { 'Content-Type': 'application/json' })
})

/**
 * Conflict-safe save. The client states the revision its copy is based on; if anyone else saved since (another tab,
 * another device) we answer 409 instead of silently overwriting. Autosave calls this constantly, so history snapshots are
 * cut at most every 5 minutes (or when asked) and in-between saves update the newest snapshot in place.
 */
/**
 * The largest deck a save may send: 50 KB a slide at the most slides a deck can have (it was 3 MB for 60 slides). A generated slide is about 6 KB, and the heaviest
 * worst-case sample layout 14 KB (packages/theme samples.ts), so a full 100-slide deck has room for slides arranged by hand with many objects and long notes.
 */
const SAVE_BODY_BYTES = MAX_DECK_SLIDES * 50 * 1024
presentations.put(
  '/:id',
  bodyLimit({ maxSize: SAVE_BODY_BYTES, onError: (c) => c.json({ success: false, error: { code: 'TOO_LARGE', message: 'Presentation is too large' } }, 413) }),
  rateLimit({ windowMs: 60_000, max: 120, key: byUser('save') }),
  // keepPrevious: the copy the server holds now must stay in Version history as it is (recovering edits made offline, or keeping both sides of a
  // conflict). Unlike `snapshot` it is never folded into the newest version: if the account asks for it too often the answer is 429 (retried), not a quiet overwrite.
  zValidator('json', z.object({ baseRevision: z.number().int().min(1), document: z.unknown(), snapshot: z.boolean().default(false), keepPrevious: z.boolean().default(false) })),
  async (c) => {
    const id = c.req.param('id')
    if (c.req.valid('json').keepPrevious && !allowKeep(c.get('session')!.user.id)) {
      return c.json({ success: false, error: { code: 'RATE_LIMITED', message: 'Too many saved versions in a minute. Trying again shortly.' } }, 429, { 'Retry-After': '20' })
    }
    // collaborators save into the owner's deck under the owner's plan limits
    const access = await resolveAccess(id, c.get('session')!.user.id)
    if (!access) return notFound(c)
    const userId = access.ownerId
    const body = c.req.valid('json')
    const parsed = presentationSchema.safeParse(body.document)
    if (!parsed.success) return c.json({ success: false, error: { code: 'INVALID_DOCUMENT', message: parsed.error.issues.slice(0, 3).map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') } }, 400)
    const doc = parsed.data
    if (doc.id !== id) return c.json({ success: false, error: { code: 'INVALID_DOCUMENT', message: 'Document id does not match' } }, 400)

    const ent = await getEntitlements(userId)

    const result = await db.transaction(async (tx) => {
      const [p] = await tx.select().from(presentation).where(mine(id, userId)).for('update')
      if (!p) return null
      if (p.revision !== body.baseRevision) throw new ConflictError('This presentation was changed elsewhere.', { currentRevision: p.revision })
      const [latest] = await tx.select().from(presentationVersion).where(and(eq(presentationVersion.presentationId, id), eq(presentationVersion.version, p.latestVersion)))

      // The plan's slide limit is checked when slides are ADDED past it (so a deck that is over it after a plan change keeps every slide and can still be edited,
      // and slides can be deleted until it fits); the editor checks the same before adding (editor/store.ts slideCap).
      if (doc.slides.length > ent.limits.maxSlides && doc.slides.length > (latest?.document.slides.length ?? 0)) {
        throw new GateError('UPGRADE_REQUIRED', `The ${ent.plan.name} plan allows up to ${ent.limits.maxSlides} slides per presentation.`, 403, { feature: 'slides', limit: ent.limits.maxSlides })
      }

      // Premium themes need the plan feature — checked when the LOOK changes (so a later downgrade doesn't lock old decks). The look is judged by its
      // colours/fonts/style, not by the id the client sent: pasting a premium theme under another id must not get around the gate.
      if (latest && lookOf(latest.document.theme) !== lookOf(doc.theme) && isPremiumTheme(doc.theme) && !ent.features.premiumTemplates) {
        throw new GateError('UPGRADE_REQUIRED', `The "${doc.theme.name}" theme is available on the Pro plan.`, 403, { feature: 'premiumTemplates' })
      }

      // Morph needs the plan feature — checked when a Morph transition is ADDED or CHANGED (so a later downgrade keeps old decks playing, and lets the person remove it). Object effects are open to every plan.
      if (!ent.features.morph && morphAdded(latest?.document, doc)) assertMorph(ent)

      // Only the user's own recent autosave snapshot is mutable. Generation / restore / AI-edit snapshots are history and
      // are never overwritten — otherwise the first autosave would destroy "the deck as generated".
      const mutable = !!latest && latest.createdBy === 'user' && Date.now() - latest.createdAt.getTime() <= SNAPSHOT_EVERY_MS
      // explicit "save a version" is honoured up to 12 times a minute per account (otherwise 120 saves/min × 5 MB would flood the database with history)
      const cut = body.keepPrevious || (body.snapshot && allowSnapshot(userId)) || !mutable
      let version = p.latestVersion
      if (cut) {
        version = p.latestVersion + 1
        await tx.insert(presentationVersion).values({ id: nanoid(), presentationId: id, version, document: doc, createdBy: 'user' })
        // keep history bounded: autosave snapshots beyond the newest MAX_VERSIONS are dropped (generation / restore / AI snapshots are never pruned)
        await tx.execute(sql`DELETE FROM presentation_version WHERE presentation_id = ${id} AND created_by = 'user' AND id NOT IN (SELECT id FROM presentation_version WHERE presentation_id = ${id} ORDER BY version DESC LIMIT ${MAX_VERSIONS})`)
      } else {
        await tx.update(presentationVersion).set({ document: doc }).where(eq(presentationVersion.id, latest!.id))
      }
      const revision = p.revision + 1
      await tx.update(presentation).set({ title: doc.title, aspectRatio: doc.aspectRatio, latestVersion: version, revision, updatedAt: new Date() }).where(eq(presentation.id, id))
      return { revision, version }
    })
    if (result) publishRevision(id, result.revision, c.get('session')!.user.id) // everyone else in the deck merges this revision live
    return result ? c.json({ success: true, data: result }) : notFound(c)
  },
)

/** How the writing of this deck is going (the editor follows it while slides are still being written); null when no job wrote it. */
presentations.get('/:id/build', async (c) => {
  const access = await resolveAccess(c.req.param('id'), c.get('session')!.user.id, 'view')
  if (!access) return notFound(c)
  const [job] = await db.select().from(generationJob).where(eq(generationJob.presentationId, c.req.param('id'))).orderBy(desc(generationJob.createdAt)).limit(1)
  return c.json({ success: true, data: job ? { jobId: job.id, status: job.status, progress: job.progress, error: safeJobError(job.error) } : null })
})

/** A rewrite of this deck that is still running (the editor shows its progress again after a refresh), or null. Rewrites are the owner's. */
presentations.get('/:id/rewrite', async (c) => {
  const access = await resolveAccess(c.req.param('id'), c.get('session')!.user.id)
  if (!access || access.role !== 'owner') return c.json({ success: true, data: null })
  const [job] = await db.select({ id: generationJob.id, status: generationJob.status, options: generationJob.options }).from(generationJob)
    .where(and(eq(generationJob.userId, access.ownerId), sql`${generationJob.options}->>'targetPresentationId' = ${c.req.param('id')}`, notInArray(generationJob.status, ['completed', 'failed', 'cancelled'])))
    .orderBy(desc(generationJob.createdAt)).limit(1)
  return c.json({ success: true, data: job ? { jobId: job.id, status: job.status, picturesOnly: (job.options as { picturesOnly?: boolean } | null)?.picturesOnly === true } : null })
})

presentations.get('/:id/versions', async (c) => {
  const access = await resolveAccess(c.req.param('id'), c.get('session')!.user.id, 'view')
  if (!access) return notFound(c)
  const userId = access.ownerId
  const [p] = await db.select({ id: presentation.id }).from(presentation).where(mine(c.req.param('id'), userId))
  if (!p) return notFound(c)
  const rows = await db
    .select({ version: presentationVersion.version, createdAt: presentationVersion.createdAt, createdBy: presentationVersion.createdBy, slides: sql<number>`jsonb_array_length(${presentationVersion.document}->'slides')` })
    .from(presentationVersion)
    .where(eq(presentationVersion.presentationId, p.id))
    .orderBy(desc(presentationVersion.version))
    .limit(50)
  return c.json({ success: true, data: rows })
})

/** Restoring never rewrites history: the old snapshot becomes a NEW latest version. */
presentations.post('/:id/versions/:version/restore', rateLimit({ windowMs: 60_000, max: 20, key: byUser('restore') }), zValidator('json', z.object({ baseRevision: z.number().int().min(1) })), async (c) => {
  const id = c.req.param('id')
  const access = await resolveAccess(id, c.get('session')!.user.id)
  if (!access) return notFound(c)
  const userId = access.ownerId
  const target = Number(c.req.param('version'))
  if (!Number.isInteger(target) || target < 1 || target > 1_000_000) return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'Version not found' } }, 404)
  const ent = await getEntitlements(userId)
  const out = await db.transaction(async (tx) => {
    const [p] = await tx.select().from(presentation).where(mine(id, userId)).for('update')
    if (!p) return null
    if (p.revision !== c.req.valid('json').baseRevision) throw new ConflictError('This presentation was changed elsewhere.', { currentRevision: p.revision })
    const [old] = await tx.select().from(presentationVersion).where(and(eq(presentationVersion.presentationId, id), eq(presentationVersion.version, target)))
    if (!old) return undefined
    // restoring must not smuggle in what the current plan does not allow (a deck from before a downgrade, or a premium look)
    if (old.document.slides.length > ent.limits.maxSlides) throw new GateError('UPGRADE_REQUIRED', `That version has more slides than the ${ent.plan.name} plan allows (${ent.limits.maxSlides}).`, 403, { feature: 'slides', limit: ent.limits.maxSlides })
    const current = await tx.select().from(presentationVersion).where(and(eq(presentationVersion.presentationId, id), eq(presentationVersion.version, p.latestVersion)))
    if (current[0] && lookOf(current[0].document.theme) !== lookOf(old.document.theme) && isPremiumTheme(old.document.theme) && !ent.features.premiumTemplates) {
      throw new GateError('UPGRADE_REQUIRED', `That version uses the "${old.document.theme.name}" theme, which is on the Pro plan.`, 403, { feature: 'premiumTemplates' })
    }
    const version = p.latestVersion + 1
    const revision = p.revision + 1
    await tx.insert(presentationVersion).values({ id: nanoid(), presentationId: id, version, document: old.document, createdBy: 'restore' })
    await tx.update(presentation).set({ title: old.document.title, latestVersion: version, revision, updatedAt: new Date() }).where(eq(presentation.id, id))
    return { revision, version, document: old.document }
  })
  if (out === null) return notFound(c)
  if (out === undefined) return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'Version not found' } }, 404)
  publishRevision(id, out.revision, c.get('session')!.user.id)
  return c.json({ success: true, data: out })
})

presentations.delete('/:id', async (c) => {
  const userId = c.get('session')!.user.id
  const res = await db.update(presentation).set({ deletedAt: new Date() }).where(mine(c.req.param('id'), userId)).returning({ id: presentation.id })
  if (!res.length) return notFound(c)
  void audit(userId, 'presentation.delete', { presentationId: res[0]!.id }, ipOf(c.req.raw.headers))
  return c.json({ success: true, data: null })
})

/**
 * Chat with the presentation: a question about the deck's own words (and its attached sources) → a short answer that points to slides.
 * Read-only: it never changes the deck. Pro/Gold; charged per question (idempotent by requestId) and refunded if the model fails.
 */
presentations.post('/:id/ask', rateLimit({ windowMs: 60_000, max: 20, key: byUser('askdeck') }), zValidator('json', askDeckInput), async (c) => {
  if (!aiConfigured) return c.json({ success: false, error: { code: 'AI_NOT_CONFIGURED', message: 'AI is not configured on this server' } }, 503)
  const id = c.req.param('id')
  const access = await resolveAccess(id, c.get('session')!.user.id)
  if (!access) return notFound(c)
  const userId = access.ownerId // a collaborator's question is charged to the OWNER, like AI edits
  const input = c.req.valid('json')
  const off = (await refuseIfOn('maintenance_mode', c, userId)) ?? (await refuseIfOff('ai_assistant', c, userId))
  if (off) return off

  const ent = await getEntitlements(userId)
  assertAskDeck(ent)
  const [p] = await db.select().from(presentation).where(mine(id, userId))
  if (!p) return notFound(c)
  const [v] = await db.select().from(presentationVersion).where(and(eq(presentationVersion.presentationId, id), eq(presentationVersion.version, p.latestVersion)))
  const doc = v!.document as Presentation

  const { rows } = await catalog()
  const picked = chooseModel(ent, rows, input.model)
  if (!picked) return c.json({ success: false, error: { code: 'INVALID_MODEL', message: 'That model is not available.' } }, 400)
  const tier = picked.accessTier as AccessTier
  assertModelTier(ent, tier)
  const price = await creditPrice('ask_deck', tier)
  await reserveCredits(userId, price, 'ask_deck', input.requestId, { strict: true })
  try {
    const sources = trimSources(await loadSources(userId, (doc.sources ?? []).map((x) => x.id)), 24_000)
    const digest = deckDigest(doc)
    // WHERE THE PERSON IS WORKING: the slide on screen and what they have selected, so "this slide" / "this chart" need no explaining (the ids are checked against the deck, never trusted)
    const activeIdx = doc.slides.findIndex((x) => x.id === input.activeSlideId)
    const selectedIds = new Set(input.selection?.elementIds ?? [])
    const picked0 = selectedIds.size ? doc.slides.flatMap((sl, n) => sl.elements.filter((e) => selectedIds.has(e.id)).map((e) => ({ e, n: n + 1 }))) : []
    const focus = activeIdx >= 0 || picked0.length ? {
      ...(activeIdx >= 0 ? { slide: { n: activeIdx + 1, title: slideTitle(doc.slides[activeIdx]!.content) || '', text: deckDigest({ ...doc, slides: [doc.slides[activeIdx]!] }, 2_000).text.slice(0, 1_200) } } : {}),
      ...(picked0.length ? { selected: picked0.slice(0, 12).map(({ e, n }) => ({ what: `${describeElement(e)} on slide ${n}`, ...(e.type === 'text' ? { detail: e.paragraphs.map((pp) => pp.runs.map((r) => r.text).join('')).join(' / ').slice(0, 300) } : e.type === 'table' ? { detail: `${e.rows.length + 1} rows × ${e.header.length} columns; headers: ${e.header.join(', ').slice(0, 160)}; rows: ${e.rows.slice(0, 6).map((row) => row.join(' | ')).join(' ; ').slice(0, 400)}` } : e.type === 'chart' ? { detail: `${e.chartType}; labels ${e.labels.slice(0, 12).join(', ').slice(0, 160)}; ${e.series.map((x) => `${x.name}: ${x.values.slice(0, 12).join(', ')}`).join(' ; ').slice(0, 400)}` } : e.type === 'image' ? { detail: e.alt || 'a picture' } : e.type === 'shape' ? { detail: `${e.shape} shape` } : {}) })) } : {}),
    } : undefined
    // ONE selected picture and a question about it: the model is shown the picture itself, so the answer comes from what is in it, not from its file name
    const onlyPicture = picked0.length === 1 && picked0[0]!.e.type === 'image' ? (picked0[0]!.e as { src?: string }).src : undefined
    const pic = onlyPicture && /\b(this|it|picture|image|photo|shown|visual)\b/i.test(input.question) ? await storedPicture(userId, onlyPicture).catch(() => null) : null
    const out = await gateway.run({
      route: 'fast', model: picked.id, requestType: 'ask_deck',
      ...askDeckPrompt({ question: input.question, history: input.history, title: doc.title, digest: digest.text, slideCount: digest.slideCount, language: doc.language, sources, ...(focus ? { focus: { ...focus, ...(pic ? { picture: true } : {}) } } : {}) }),
      ...(pic ? { images: [{ mimeType: pic.mime, data: pic.bytes }] } : {}),
      schema: askDeckOutput, ctx: { userId, presentationId: id },
    })
    const slides = [...new Set(out.slides)].filter((n) => n >= 1 && n <= doc.slides.length).map((n) => ({ n, id: doc.slides[n - 1]!.id }))
    // an edit typed into Ask: not answered here (Ask never changes the deck), so nothing is charged; the panel offers to do it in Edit with the same words
    if (out.isEdit) { await refundCredits(userId, 'ask_deck', input.requestId); return c.json({ success: true, data: { answer: "That's a change to your presentation: the Edit tab makes changes. Do it there?", slides: [], creditsCharged: 0, model: picked.id, editRequest: input.question } }) }
    return c.json({ success: true, data: { answer: out.answer, slides, creditsCharged: price, model: picked.id } })
  } catch (e) {
    await refundCredits(userId, 'ask_deck', input.requestId)
    if (e instanceof AIUnavailableError) return c.json({ success: false, error: { code: 'AI_UNAVAILABLE', message: 'The AI service is busy or unavailable. You were not charged — please try again.' } }, 503)
    console.error('[ask-deck]', e)
    return c.json({ success: false, error: { code: 'ASK_FAILED', message: 'The AI could not answer that. You were not charged.' } }, 502)
  }
})

/**
 * AI edit of ONE slide → a validated replacement SlideContent (same layout) that the client applies as an undoable command.
 * Pro+ only; honours slide locks; charged per action (idempotent by requestId) and refunded if the model fails.
 */
presentations.post('/:id/ai-edit', rateLimit({ windowMs: 60_000, max: 20, key: byUser('aiedit') }), zValidator('json', aiEditInput), async (c) => {
  if (!aiConfigured) return c.json({ success: false, error: { code: 'AI_NOT_CONFIGURED', message: 'AI is not configured on this server' } }, 503)
  const id = c.req.param('id')
  const access = await resolveAccess(id, c.get('session')!.user.id)
  if (!access) return notFound(c)
  const userId = access.ownerId // a collaborator's AI edit is charged to the OWNER: credits, model tiers and the usage ledger all use the owner
  const input = c.req.valid('json')
  const off = (await refuseIfOn('maintenance_mode', c, userId)) ?? (await refuseIfOff('ai_assistant', c, userId)) // before credits are reserved
  if (off) return off

  const ent = await getEntitlements(userId)
  assertAiEdits(ent)

  const [p] = await db.select().from(presentation).where(mine(id, userId))
  if (!p) return notFound(c)
  const [v] = await db.select().from(presentationVersion).where(and(eq(presentationVersion.presentationId, id), eq(presentationVersion.version, p.latestVersion)))
  const doc = v!.document as Presentation
  const slide = doc.slides.find((s) => s.id === input.slideId)
  if (!slide) return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'Slide not found' } }, 404)
  if (slide.locked) return c.json({ success: false, error: { code: 'SLIDE_LOCKED', message: 'This slide is locked. Unlock it to use AI edits.' } }, 409)

  const { rows } = await catalog()
  const picked = chooseModel(ent, rows, input.model)
  if (!picked) return c.json({ success: false, error: { code: 'INVALID_MODEL', message: 'That model is not available.' } }, 400)
  const tier = picked.accessTier as AccessTier
  assertModelTier(ent, tier)
  const price = await creditPrice('ai_edit', tier)
  await reserveCredits(userId, price, 'ai_edit', input.requestId, { strict: true })

  const texts = slide.elements.flatMap((e) => (e.type === 'text' ? [e.paragraphs.map((p) => p.runs.map((r) => r.text).join('')).join('\n')] : []))
  try {
    const deckSources = trimSources(await loadSources(userId, (doc.sources ?? []).map((x) => x.id)), 24_000)
    const out = await gateway.run({
      route: 'quality', model: picked.id, requestType: 'ai_edit',
      ...aiEditPrompt({ command: input.command, argument: input.argument, layout: slide.layoutId, content: slide.manual ? null : (slide.content ?? null), texts, language: doc.language, sources: deckSources }),
      schema: aiEditOutput, ctx: { userId, presentationId: id },
    })
    if (out.slide.layout !== slide.layoutId) throw new Error('model changed the layout')
    const known = new Set(doc.sources.map((s) => s.id))
    const content = sanitizeContent(out.slide, known, hasNumbers('', [JSON.stringify(withoutIcons(slide.content) ?? texts), ...deckSources.map((x) => x.text)]), slide.content as SlideContent | null | undefined)
    // the answer's promise as a checkable fact; the server checks the SAVED deck for it when the credits are settled (assistant/settle.ts)
    const expect = expectationsFromChanges(doc, { theme: null, edits: [{ slideId: slide.id, content }] })
    await db.insert(aiAssistRequest).values({ id: input.requestId, userId, presentationId: id, expectations: expect, reservations: [{ ref: input.requestId, units: price, kind: 'base', refType: 'ai_edit' }], baseVersion: p.latestVersion }).onConflictDoNothing()
    return c.json({ success: true, data: { content, creditsCharged: price, model: picked.id, requestId: input.requestId, expect } })
  } catch (e) {
    await refundCredits(userId, 'ai_edit', input.requestId)
    if (e instanceof AIUnavailableError) return c.json({ success: false, error: { code: 'AI_UNAVAILABLE', message: 'The AI service is busy or unavailable. You were not charged — please try again.' } }, 503)
    console.error('[ai-edit]', e)
    return c.json({ success: false, error: { code: 'AI_EDIT_FAILED', message: 'The AI could not edit this slide. You were not charged.' } }, 502)
  }
})

/**
 * Chat-style assistant: a free-form instruction ("change the colours, animate every slide, shorten slide 3") becomes a closed
 * list of validated operations (see ai/ai-assist.ts). The server resolves them into a concrete theme + slide edits; the
 * editor applies the result as ONE undoable step. Charged per message (deck scope costs 2× an AI edit — bigger prompt, more
 * output), idempotent by requestId, refunded when it fails or when nothing could be applied.
 */
/** Built from what really happened, never from model prose (which can describe things it didn't do). */
const replyFor = (changes: number, pictures: number, done: string[] = []) =>
  [changes > 0 ? (changes === 1 && done.length === 1 ? `Done — ${done[0]!.charAt(0).toLowerCase()}${done[0]!.slice(1).replace(/\.$/, '')}.` : `Done — ${changes === 1 ? 'one change' : `${changes} changes`} applied to your deck.`) : '', pictures > 0 ? (changes > 0 ? 'I also prepared' : 'I prepared') + ` ${pictures === 1 ? 'a picture' : `${pictures} pictures`} for you to confirm below.` : ''].filter(Boolean).join(' ')

/** Shown when no operation applied: lists what the assistant CAN do, so a greeting, a question or an unsupported ask is never met with a bare refusal. */
export const CAPABILITIES_REPLY = capabilitiesGreeting() // generated from the capability registry: never typed by hand
/** the Comments panel's own code, as the person (their name on what is added, with an AI label in the words) */
function assistantComments(deckId: string, ownerId: string, actor: { id: string; name: string }) {
  return {
    list: async () => (await deckThreads(deckId, ownerId, actor.id)).map((t) => ({ id: t.id, slideId: t.slideId, status: t.status, comments: t.comments.map((m) => ({ authorName: m.authorName, body: m.body })) })),
    add: async (slideId: string, pin: { x?: number; y?: number; elementId?: string }, body: string) => { const r = await addThread(deckId, ownerId, actor, { slideId, ...pin, body }); return r.ok ? { ok: true as const } : { ok: false as const, why: r.why } },
    resolve: (ids: string[]) => resolveThreads(deckId, actor, ids),
  }
}

/** the deck as it was in its previous saved version (the one before the newest), and how long ago */
async function previousVersionOf(deckId: string): Promise<{ doc: Presentation; when: string } | null> {
  const rows = await db.select({ document: presentationVersion.document, createdAt: presentationVersion.createdAt }).from(presentationVersion).where(eq(presentationVersion.presentationId, deckId)).orderBy(desc(presentationVersion.version)).limit(2)
  const prev = rows[1]
  if (!prev) return null
  const mins = Math.max(1, Math.round((Date.now() - prev.createdAt.getTime()) / 60000))
  return { doc: prev.document as Presentation, when: mins < 60 ? `${mins} minute${mins === 1 ? '' : 's'} ago` : mins < 60 * 48 ? `${Math.round(mins / 60)} hours ago` : `${Math.round(mins / 1440)} days ago` }
}

/** the kit actions the assistant may take AFTER the person confirmed: the very functions (and plan rules) of the Brand tab; their own errors are said plainly */
function kitActions(userId: string, ent: Awaited<ReturnType<typeof getEntitlements>>) {
  const run = async (f: () => Promise<unknown>): Promise<{ ok: true } | { ok: false; why: string }> => { try { await f(); return { ok: true } } catch (e) { return { ok: false, why: e instanceof Error ? e.message : 'the brand kit could not be saved.' } } }
  return {
    create: (i: Record<string, string | number | undefined>) => run(() => createKit(userId, ent as never, i as never)),
    update: (id: string, p: Record<string, unknown>) => run(() => updateKit(userId, id, p as never)),
    remove: (id: string) => run(() => deleteKit(userId, id)),
    createTheme: (i: { kitId: string; designId: string; mode: 'light' | 'dark'; name?: string | undefined }) => run(() => createBrandTheme(userId, ent, i)),
  }
}

/** what a stopped request says (pass C): only ever said when nothing was applied */
const stoppedText = (why: StopReason, charged: boolean) => (why === 'deadline'
  ? 'This was taking too long, so I stopped it. Nothing was changed and no credits were used. Try again, or ask for a smaller part (one slide, or a few at a time).'
  : `Stopped. Nothing was changed${charged ? '.' : ' and no credits were used.'}`)
const nothingAppliedReply = (notes: string[]) => (notes.length ? "I couldn't do that — see the note below." : CAPABILITIES_REPLY)

/**
 * How long one assistant model call may take before the gateway moves on to the next model in its chain. A person is waiting in the chat, so the
 * general 60 s is too long: one stuck call once held a chat for a minute. Set from the ledger (60 days, successful calls): understanding p99.9 = 27 s,
 * writing p99.9 = 24 s; so these only ever stop calls that are already outliers, and the answer comes from the next model instead.
 * The reading step (assistant/reading.ts) is optional: one model gets 8 s and the whole step at most 12 s, then the message is understood without it.
 */
const ASSIST_TIMEOUT_MS = { read: 8_000, readTotal: 12_000, understand: 25_000, write: 30_000, /** the read step's memory notes are still collected when it answers late (never delaying the plan) */ readLate: 25_000, readGrace: 3_000 } as const
/** a promise's value if it settles within `ms`, else null (never throws) */
const within = <T>(p: Promise<T> | null, ms: number): Promise<T | null> => (p ? Promise.race([p.catch(() => null), new Promise<null>((res) => setTimeout(() => res(null), ms))]) : Promise.resolve(null))

/**
 * The request's run and progress are always ended when it answers, however it answers (the editor's progress stream then closes), with ONE log line: how long
 * each stage took, stages named by their first word only (pass C: the "before" for every speed change; the ledger rows of its model calls carry the same request id).
 */
const endsProgress: MiddlewareHandler<AppEnv> = async (c, next) => {
  try { await next() } finally {
    const rid = (c.req as unknown as { valid: (t: 'json') => { requestId?: string } }).valid('json')?.requestId
    if (rid) {
      const user = c.get('session')!.user.id
      const r = endRun(user, rid)
      if (r) logEvent('info', 'assist_request', { assistRequestId: rid, ...(r.stopped ? { stopped: r.stopped } : {}), ...timing(stagesOf(user, rid), r.started, Date.now()) })
      progressFor(user, rid).end()
    }
  }
}

/**
 * What an assist request is doing right now (Server-Sent Events), for the person who sent it: "Reading your request", "Rewriting 12 slides (1 of 2)".
 * Only that person's own request (the key is their account + the request id they chose); it closes when the request answers, or just after its deadline.
 */
presentations.get('/:id/ai-assist/:requestId/progress', async (c) => {
  const rid = c.req.param('requestId')
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(rid)) return c.json({ success: false, error: { code: 'BAD_REQUEST', message: 'Not a request id' } }, 400)
  const viewer = c.get('session')!.user.id
  c.header('X-Accel-Buffering', 'no'); c.header('Cache-Control', 'no-store')
  return streamSSE(c, async (stream) => {
    let open = true
    const stop = followProgress(viewer, rid, (st) => {
      if (!open) return
      if (st === null) { open = false; void stream.writeSSE({ event: 'end', data: '{}' }).catch(() => {}).then(() => stream.close()); return }
      void stream.writeSSE({ event: 'stage', data: JSON.stringify(st) }).catch(() => { open = false })
    })
    stream.onAbort(() => { open = false; stop() })
    const until = Date.now() + ASSIST_LIMITS.deadlineMs + ASSIST_LIMITS.answerMarginMs // (the request itself ends by its deadline)
    while (open && !stream.aborted && Date.now() < until) { await stream.sleep(15_000); if (open) void stream.writeSSE({ event: 'ping', data: '{}' }).catch(() => { open = false }) }
    stop(); if (open) await stream.close()
  })
})

/**
 * The person's Stop for their OWN running request (pass C). `stopping`: it is being stopped; its own answer comes back saying "Stopped" (nothing applied, credits
 * back), so the editor says it only then. `finished`: it had already finished; its answer is delivered as it is. `unknown`: not running (never arrived, or on
 * another server while it runs: it cannot be stopped from here).
 */
presentations.post('/:id/ai-assist/:requestId/stop', rateLimit({ windowMs: 60_000, max: 30, key: (c) => `assiststop:${(c.get('session') as { user: { id: string } }).user.id}` }), async (c) => {
  const rid = c.req.param('requestId')
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(rid)) return c.json({ success: false, error: { code: 'BAD_REQUEST', message: 'Not a request id' } }, 400)
  const user = c.get('session')!.user.id
  let state = stopRun(user, rid)
  if (state === 'unknown' && (await operationState(user, c.req.param('id'), rid)).state === 'done') state = 'finished'
  return c.json({ success: true, data: { state } })
})

/**
 * An assist request read back by its id (after a dropped connection or a refresh): still running, its stored answer, or unknown (it never reached the
 * server: nothing was done or charged). Only the person who sent it can read it.
 */
presentations.get('/:id/ai-assist/:requestId', async (c) => {
  const rid = c.req.param('requestId')
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(rid)) return c.json({ success: false, error: { code: 'BAD_REQUEST', message: 'Not a request id' } }, 400)
  const access = await resolveAccess(c.req.param('id'), c.get('session')!.user.id, 'view')
  if (!access) return notFound(c)
  return c.json({ success: true, data: await operationState(c.get('session')!.user.id, c.req.param('id'), rid) })
})

// recordsOperation: the request is recorded before any credit is reserved and its answer kept, so a retry of the same id gets that answer back (never a second run or charge)
presentations.post('/:id/ai-assist', rateLimit({ windowMs: 60_000, max: 15, key: (c) => `assist:${(c.get('session') as { user: { id: string } }).user.id}` }), zValidator('json', aiAssistInput), recordsOperation('assist'), endsProgress, async (c) => {
  if (!aiConfigured) return c.json({ success: false, error: { code: 'AI_NOT_CONFIGURED', message: 'AI is not configured on this server' } }, 503)
  const id = c.req.param('id')
  const access = await resolveAccess(id, c.get('session')!.user.id)
  if (!access) return notFound(c)
  const userId = access.ownerId // charged to the OWNER (see ai-edit)
  const isOwner = access.role === 'owner'
  const input = c.req.valid('json')
  // ONE signal for the whole request: the person's Stop and the deadline abort every model call it makes (ended by endsProgress, however it answers)
  const run = startRun(c.get('session')!.user.id, input.requestId)
  const off = (await refuseIfOn('maintenance_mode', c, userId)) ?? (await refuseIfOff('ai_assistant', c, userId)) // before credits are reserved
  if (off) return off

  const ent = await getEntitlements(userId)
  assertAiEdits(ent)
  const [p] = await db.select().from(presentation).where(mine(id, userId))
  if (!p) return notFound(c)
  const [v] = await db.select().from(presentationVersion).where(and(eq(presentationVersion.presentationId, id), eq(presentationVersion.version, p.latestVersion)))
  const doc = v!.document as Presentation
  if (input.scope === 'slide') {
    const s = doc.slides.find((x) => x.id === input.slideId)
    if (!s) return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'Slide not found' } }, 404)
    if (s.locked) return c.json({ success: false, error: { code: 'SLIDE_LOCKED', message: 'This slide is locked. Unlock it to use AI.' } }, 409)
  }

  const progress = progressFor(c.get('session')!.user.id, input.requestId)
  progress.stage('Reading your request')
  // a greeting, a thank-you or a plain "ok" is not a request: one short line at once, for free, with no model asked (also on v2)
  if (isSmallTalk(input.instruction) && !input.quick && !input.confirm) { progressFor(c.get('session')!.user.id, input.requestId).end(); return c.json({ success: true, data: { reply: smallTalkReply(input.instruction), theme: null, edits: [], additions: [], reverts: [], images: [], applied: [], notes: [], rewrite: null, creditsCharged: 0, model: input.model ?? '', sources: [] } }) }
  if (await isFlagOn('assistant_v2', { userId })) return assistV2(c, { id, userId, isOwner, input, ent, doc, baseVersion: p.latestVersion, progress: progress.stage, run })
  // quick edits are fixed assistant tasks: only the v2 pipeline runs them (the old single-prompt assistant would have to guess from the label)
  if (input.quick) return c.json({ success: false, error: { code: 'FEATURE_DISABLED', message: 'Quick edits are not available right now. Describe the change in the chat instead.' } }, 503)

  // A request about ONE slide that does not say which: ask before anything is read, charged or guessed (see needsSlideChoice)
  if (needsSlideChoice(input.instruction, input.scope, Boolean(input.activeSlideId))) {
    const at = input.activeSlideId ? doc.slides.findIndex((x) => x.id === input.activeSlideId) : -1
    return c.json({ success: true, data: { reply: at >= 0 ? `Which slide should I change — slide ${at + 1} (the one you're on), every slide, or another one?` : 'Which slide should I change — one slide, or every slide?', ask: true, theme: null, edits: [], additions: [], reverts: [], images: [], applied: [], notes: [], rewrite: null, creditsCharged: 0, model: input.model ?? '', sources: [] } })
  }

  // a greeting or a thank-you is not a request: answer it for free (the model once read "hey" as "add that slide again")
  if (isSmallTalk(input.instruction)) return c.json({ success: true, data: { reply: smallTalkReply(input.instruction), theme: null, edits: [], additions: [], reverts: [], images: [], applied: [], notes: [], rewrite: null, creditsCharged: 0, model: input.model ?? '', sources: [] } })

  const { rows } = await catalog()
  const picked = chooseModel(ent, rows, input.model)
  if (!picked) return c.json({ success: false, error: { code: 'INVALID_MODEL', message: 'That model is not available.' } }, 400)
  const tier = picked.accessTier as AccessTier
  assertModelTier(ent, tier)
  // Links in the message are read server-side (SSRF-safe) BEFORE charging; each page that is actually read adds one edit-price unit
  // (the prompt carries up to ~12k characters of page text per link).
  // a link the deck or this message already has as a SOURCE is not read (and charged) a second time: its words and tables come from the source
  const haveUrls = new Set((await loadSources(userId, [...new Set([...(doc.sources ?? []).map((x) => x.id), ...input.sourceIds])])).flatMap((x) => (x.url ? [sameUrl(x.url)] : [])))
  const pages = await readLinkedPages(findUrls(input.instruction).filter((u) => !haveUrls.has(sameUrl(u))))
  const readCount = pages.filter((p) => p.status === 'read').length
  const price = (await creditPrice('ai_edit', tier)) * ((input.scope === 'deck' && !aimsAtOneSlide(input.instruction, Boolean(input.activeSlideId)) ? 2 : 1) + readCount) // a message that names one slide costs one edit, a deck-wide one two
  await reserveCredits(userId, price, 'ai_assist', input.requestId, { strict: true })
  /** stopped (Stop, or the deadline) before its answer was used: nothing applied, nothing charged */
  const stoppedV1 = async (why: StopReason) => { await refundCredits(userId, 'ai_assist', input.requestId); return c.json({ success: true, data: { reply: stoppedText(why, false), stopped: why, theme: null, edits: [], additions: [], reverts: [], images: [], applied: [], notes: [], rewrite: null, creditsCharged: 0, model: picked.id, sources: [] } }) }

  try {
    // The deck's own sources (attached when it was created, plus any attached to this message) stay in context for the whole journey
    const deckIds = (doc.sources ?? []).map((x) => x.id)
    const sources = await loadSources(userId, [...new Set([...deckIds, ...input.sourceIds])])
    const added = sources.filter((x) => !deckIds.includes(x.id)).map((x) => ({ id: x.id, type: ((SOURCE_TYPES as readonly string[]).includes(x.type) ? x.type : 'text') as (typeof SOURCE_TYPES)[number], // (a picture is recorded as a picture, not as text)
      title: x.title.slice(0, 300), ...(x.url ? { url: x.url } : {}) }))
    const promptSources = trimSources(sources, 30_000)
    const runModel = (instruction: string) => gateway.run({
      route: 'quality', model: picked.id, requestType: 'ai_assist',
      ...aiAssistPrompt({ conversation: input.conversation, activeSlideId: input.activeSlideId, recent: input.recent, instruction, scope: input.scope, focusSlideId: input.slideId, doc, pages, sources: promptSources }),
      schema: aiAssistOutput, ctx: { userId, presentationId: id, requestId: input.requestId }, signal: run.signal,
    })
    // a model's answer never carries the person's confirmation (overHand: a new layout for a slide they arranged by hand is only ever set by code from their "Yes")
    const fromModel = (o: Awaited<ReturnType<typeof runModel>>) => ({ ...o, operations: o.operations.map((x) => (x.op === 'restructure_slide' ? { op: x.op, slideId: x.slideId, content: x.content } : x)) })
    const compileFor = (o: Awaited<ReturnType<typeof runModel>>) => compileAssist({ ...doc, sources: [...(doc.sources ?? []), ...added] }, fromModel(o), ent, input.scope, input.slideId, [...pages.filter((p) => p.status === 'read').map((p) => p.text), ...sources.map((x) => x.text)], input.recent, input.instruction)
    let out = await runModel(input.instruction)
    let result = compileFor(out)
    // "add 2 more points" answered by only rewording the points: ask the model once more, precisely, before telling the person it did not work
    const more = morePointsAsked(input.instruction)
    if (more && result.notes.some((n) => LIST_SHORTFALL.test(n))) {
      const again = await runModel(`${input.instruction}\n(Your previous answer did not add the points. Count the points the slide has now: each list you change must end with exactly ${more} more point${more > 1 ? 's' : ''} than it has now. Return the slide with the new points added.)`).catch(() => null)
      const retried = again ? compileFor(again) : null
      if (again && retried && !retried.notes.some((n) => LIST_SHORTFALL.test(n))) { result = retried; out = again }
    }
    if (!run.commit()) return stoppedV1(run.stopped!)
    if (!isOwner && result.rewrite) {
      // rebuilding every slide runs as a separate generation job under the OWNER's account: collaborators edit slides, the owner rebuilds decks
      await refundPlanning(userId, input.requestId)
      return c.json({ success: true, data: { reply: 'Only the owner can rebuild the whole presentation. I can still change individual slides, colours and fonts for you.', theme: null, edits: [], additions: [], reverts: [], images: [], applied: [], notes: [], rewrite: null, creditsCharged: 0, model: picked.id, sources: [] } })
    }
    const enrichCharged = result.enrich ? await enrichFromSources(result, { doc, userId, requestId: input.requestId, tier, model: picked.id, onlySlideId: input.scope === 'slide' ? input.slideId : undefined, instruction: input.instruction, sourceIds: [...new Set([...deckIds, ...input.sourceIds])], known: new Set([...(doc.sources ?? []).map((x) => x.id), ...added.map((x) => x.id)]), allTexts: sources.map((x) => x.text) }) : 0
    for (const p of pages) if (p.status === 'failed') result.notes.push(`Couldn't read ${p.url} — ${p.reason ?? 'unknown problem'}`)
    if (result.applied.length === 0 && out.ask) {
      // the request needs a slide (or a choice) the user didn't give: ask instead of guessing; nothing changed, nothing charged
      await refundPlanning(userId, input.requestId)
      return c.json({ success: true, data: { reply: out.ask, ask: true, theme: null, edits: [], additions: [], reverts: [], images: [], applied: [], notes: [], rewrite: null, creditsCharged: 0, model: picked.id, sources: added } })
    }
    if (result.applied.length === 0) {
      if (!out.onTopic) result.notes.length = 0 // not about the deck at all: the help list is the whole answer, never a made-up note
      await refundPlanning(userId, input.requestId) // nothing changed → nothing charged (within a daily allowance)
      return c.json({ success: true, data: { reply: nothingAppliedReply(result.notes), theme: null, edits: [], additions: [], reverts: [], images: [], applied: [], notes: result.notes, rewrite: null, creditsCharged: 0, model: picked.id, sources: added } })
    }
    if (result.reverts.length > 0 && result.applied.length === result.reverts.length) {
      // putting back a change the assistant made is free: the user is correcting us, not asking for new work
      await refundPlanning(userId, input.requestId)
      return c.json({ success: true, data: { reply: "Sorry about that — I've put it back the way it was.", theme: null, edits: [], additions: [], reverts: result.reverts, images: [], rewrite: null, applied: result.applied, notes: result.notes, creditsCharged: 0, model: picked.id, sources: added } })
    }
    if (result.rewrite && result.applied.length === 1) {
      // the full rewrite is charged by its own generation job (per slide), so the planning call costs the user nothing (within a daily allowance)
      await refundPlanning(userId, input.requestId)
      return c.json({ success: true, data: { reply: result.rewrite.picturesOnly ? "On it — I'll pick new pictures that match each slide and keep your text." : "Got it — I'll rebuild every slide from your details, keeping this design.", theme: null, edits: [], additions: [], reverts: [], images: [], rewrite: result.rewrite, applied: result.applied, notes: result.notes, creditsCharged: 0, model: picked.id, sources: added } })
    }
    const pictures = await placePhotos(result, c.get('session')!.user.id, userId) // only now: an answer that asks or changes nothing never stores a photo
    return c.json({ success: true, data: { reply: replyFor(result.applied.length - result.images.length, result.images.length, result.applied.filter((a) => !a.startsWith('Proposed a picture'))), theme: result.theme, edits: result.edits, additions: result.additions, reverts: result.reverts, backgrounds: result.backgrounds, readability: result.readability, pictures, images: result.images, rewrite: result.rewrite, applied: result.applied, notes: result.notes, creditsCharged: price + enrichCharged, model: picked.id, sources: added } })
  } catch (e) {
    await refundCredits(userId, 'ai_assist', input.requestId)
    if (run.stopped) return stoppedV1(run.stopped)
    if (e instanceof BillingError || e instanceof GateError) throw e
    if (e instanceof AIUnavailableError) return c.json({ success: false, error: { code: 'AI_UNAVAILABLE', message: 'The AI service is busy or unavailable. You were not charged — please try again.' } }, 503)
    console.error('[ai-assist]', e)
    return c.json({ success: false, error: { code: 'AI_EDIT_FAILED', message: 'The AI could not complete that. You were not charged.' } }, 502)
  }
})


/**
 * The assistant v2 (docs/AI_ASSISTANT_V2_ARCHITECTURE.md): understand (cheapest model) → resolve (code) → do (capabilities) → check → validate.
 * Credits: one AI-edit unit (plus one per link read) is reserved before anything runs; a second unit is reserved before any writing call when
 * more than one slide will be written. Nothing applied, a question back, or putting back the assistant's own change = refunded.
 */
async function assistV2(c: any, o: { id: string; userId: string; isOwner: boolean; input: z.infer<typeof aiAssistInput>; ent: Awaited<ReturnType<typeof getEntitlements>>; doc: Presentation; baseVersion: number; progress?: (text: string, done?: number, total?: number) => void; run: RunHandle }) {
  const { id, userId, isOwner, input, ent, doc, baseVersion, run } = o
  const empty = { theme: null, edits: [], additions: [], reverts: [], images: [], applied: [], notes: [], rewrite: null, creditsCharged: 0, sources: [] as unknown[] }
  const { rows } = await catalog()
  const picked = chooseModel(ent, rows, input.model)
  if (!picked) return c.json({ success: false, error: { code: 'INVALID_MODEL', message: 'That model is not available.' } }, 400)
  const tier = picked.accessTier as AccessTier
  assertModelTier(ent, tier)
  // "Part 2" of a long extraction (capabilities/extract-all.ts): one part at a time per deck. A second click while a part is being added would read the same "what is left" and add the same slides twice
  const extracting = input.confirm?.kind === 'proceed' && input.confirm.tasks.some((t) => (t.values as { all?: boolean } | undefined)?.all === true)
  // the deck's sources and the files attached to this message, loaded ONCE: their links, their text (the writers' material) and their tables
  const deckIds = (doc.sources ?? []).map((x) => x.id)
  const [sources, unit, perSlide] = await Promise.all([loadSources(userId, [...new Set([...deckIds, ...input.sourceIds])]), creditPrice('ai_edit', tier), creditPrice('ai_write_slide', tier)]) // (perSlide: each slide written after the first, docs/MARGIN_POLICY.md)
  // a link the deck or this message already has as a SOURCE is not read (and charged) a second time: its words and tables come from the source
  const haveUrls = new Set(sources.flatMap((x) => (x.url ? [sameUrl(x.url)] : [])))
  const linked = findUrls(input.instruction).filter((u) => !haveUrls.has(sameUrl(u)))
  // The pages linked in the message are read WHILE the message is understood (pass D, docs/EDIT_WITH_AI_AUDIT.md): nothing waits for them until a task needs their words
  // (`pagesNow`), and they are charged only then, one unit per page read. A message that turns out to be a question, a chat or a plan to confirm never waits for them.
  const linkReads = readLinkedPages(linked) // (never rejects: a page that cannot be read comes back as "failed")
  const used: { pages: LinkedPage[] | null } = { pages: null } // the pages, once a task needed them
  let pagesNeeded: Promise<LinkedPage[]> | null = null
  // reading the pages in the message is charged on its own (one unit each) and given back when the page's words were never used: a link that was not needed costs nothing
  let pagesKept = 0
  const pagesNow = () => (pagesNeeded ??= linkReads.then(async (got) => {
    const units = unit * got.filter((p) => p.status === 'read').length
    if (units) { await reserveCredits(userId, units, 'ai_assist', `${input.requestId}:pages`, { strict: true }); pagesKept = units }
    used.pages = got
    return got
  }))
  // A FOLLOW-UP ("2 more charts from it", "do the rest") means the page the chat was about: the link of the last few messages, read again only when a chart or table is made from data (lazy: a message
  // about anything else never waits for it). It is not charged on its own (making the chart is); it counts as a page only when the understanding says the figures are "from the page".
  let earlier: Promise<LinkedPage[]> | null = null
  const earlierPages = () => (earlier ??= linked.length ? Promise.resolve([]) : readLinkedPages(findUrls(input.conversation.filter((t) => t.role === 'user').slice(-4).map((t) => t.text).join('\n')).filter((u) => !haveUrls.has(sameUrl(u))).slice(0, 1)).then((r) => r.map((x) => ({ ...x, id: `earlier${x.id}` }))))
  const base = unit
  await reserveCredits(userId, base, 'ai_assist', input.requestId, { strict: true })
  const dropPages = async () => { if (pagesKept) { await refundCredits(userId, 'ai_assist', `${input.requestId}:pages`); pagesKept = 0 } }
  let materialSeen = false
  let extra = 0
  /** a deep web search for a chart's figures the person said yes to (its own reference, 'web_research') */
  let webCharged = 0
  let moreRef = `${input.requestId}:more` // (re-priced under a new reference when a task failed: see below)
  /** gives the credits back for a reply that changed nothing; returns what to tell the person when it could not (the daily allowance of free checks is used up), so a charge is never silent */
  /** what the request did, in the past, kept on its answer ("Read your request · Rewrote 3 slides"): the stages it really went through */
  const steps = () => keptSteps(stagesOf(c.get('session')!.user.id, input.requestId))
  const refundAll = async (): Promise<{ creditsCharged?: number; charged?: string }> => { const free = await refundPlanning(userId, input.requestId); if (extra) await refundCredits(userId, 'ai_assist', moreRef); if (free) { await dropPages(); return {} } const total = base + pagesKept; return { creditsCharged: total, charged: `You have used today's ${MAX_FREE_PLANNING_PER_DAY} free checks and answers, so this reply used ${total} credits.` } }
  /**
   * Stopped (the person's Stop, or the deadline) before its answer was used: nothing is applied. The deadline is ours: everything is given back. A Stop is a reply that
   * changed nothing: given back like one (within the daily allowance of free replies, said when not).
   */
  const stoppedReply = async (why: StopReason) => {
    let paid: { creditsCharged?: number; charged?: string } = {}
    if (why === 'deadline') { await refundCredits(userId, 'ai_assist', input.requestId); if (extra) await refundCredits(userId, 'ai_assist', moreRef); await dropPages(); if (webCharged) { await refundCredits(userId, 'web_research', `${input.requestId}:web`); webCharged = 0 } } else paid = await refundAll()
    await refundCredits(userId, 'ai_assist', `${input.requestId}:enrich`).catch(() => {})
    return c.json({ success: true, data: { ...empty, model: picked.id, reply: stoppedText(why, !!paid.charged), stopped: why, steps: steps(), ...(paid.charged ? { creditsCharged: paid.creditsCharged, notes: [paid.charged] } : {}) } })
  }
  // the part's lock is taken here, right before the work whose `finally` gives it back: a failure before this line (too few credits, a source that cannot be loaded) never leaves the deck locked
  if (extracting && !(await acquireExtraction(id))) {
    await refundCredits(userId, 'ai_assist', input.requestId)
    return c.json({ success: true, data: { ...empty, model: picked.id, reply: 'The next part is still being added. It will appear in a moment; then you can continue.', notes: [] } })
  }
  try {
    const added = sources.filter((x) => !deckIds.includes(x.id)).map((x) => ({ id: x.id, type: ((SOURCE_TYPES as readonly string[]).includes(x.type) ? x.type : 'text') as (typeof SOURCE_TYPES)[number], // (a picture is recorded as a picture, not as text)
      title: x.title.slice(0, 300), ...(x.url ? { url: x.url } : {}) }))
    const material = trimSources(sources, 10_000).map((x) => ({ id: x.id, title: `DECK SOURCE: ${x.title}`, text: x.text }))
    const pagesMaterial = async () => (await pagesNow()).filter((p) => p.status === 'read').map((p) => ({ id: p.id, title: p.title, text: p.text }))
    const ctx = { userId, presentationId: id, requestId: input.requestId }
    // the data tables within reach of a "make a chart / table from …" request (assistant/capabilities/visual.ts): the tables of the deck's sources and attached files, and of the pages
    // linked in the message. A link saved before whole-page tables were read is read again once (the same safe reader), and its tables kept.
    const dataTables = async (): Promise<DataTable[]> => {
      const ids = [...new Set([...deckIds, ...input.sourceIds])]
      let found = await sourceTables(userId, ids)
      const stale = sources.filter((x) => x.type === 'url' && x.url && !found.some((t) => t.sourceId === x.id)).slice(0, 2)
      for (const x of stale) {
        try { const ex = await Promise.race([readLink(x.url!), new Promise<never>((_, rej) => setTimeout(() => rej(new Error('timeout')), 15_000).unref())]); if (ex.tables?.length) await db.insert(sourceTable).values(tableRows(x.id, ex.tables, 'file')) } catch { /* the page cannot be read now: its kept text still is */ }
      }
      if (stale.length) found = await sourceTables(userId, ids)
      const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return u } }
      return [
        ...found.map((t): DataTable => ({ id: t.id, title: t.title, where: `${t.sourceTitle} — ${t.locator}`, header: t.header, rows: t.rows, columns: t.columns, origin: 'source', sourceId: t.sourceId, locator: t.locator, ...(input.sourceIds.includes(t.sourceId) ? { attached: true } : {}) })),
        ...(await pagesNow()).flatMap((p) => (p.tables ?? []).map((t, k): DataTable => ({ id: `${p.id}-t${k + 1}`, title: t.title, where: `${host(p.url)} — ${t.locator}`, header: t.header, rows: t.rows, columns: profileColumns(t.header, t.rows), origin: 'page', url: p.url, locator: t.locator }))),
      ]
    }
    // the TEXT of the same sources and pages, as passages with their place ("[p. 4] …" in the loaded source text): figures written in prose are read from these
    const dataTexts = async (): Promise<Passage[]> => {
      const out: Passage[] = []
      for (const x of sources) {
        const parts = x.text.split(/\n?\[([^\]\n]{1,60})\] /).slice(1)
        for (const g of joinParts(parts)) out.push({ id: `${x.id}:${g.at}`, title: x.title, where: `${x.title} — ${g.locator}`, locator: g.locator, text: g.text, origin: 'source', sourceId: x.id, ...(input.sourceIds.includes(x.id) ? { attached: true } : {}) })
      }
      for (const p of await pagesNow()) if (p.status === 'read') p.text.split(/\n{2,}/).reduce<string[]>((acc, para) => { const last = acc.at(-1); if (last !== undefined && last.length + para.length < 1500) acc[acc.length - 1] = `${last}\n\n${para}`; else acc.push(para); return acc }, []).forEach((t, k) => out.push({ id: `${p.id}:${k}`, title: p.title, where: `${(() => { try { return new URL(p.url).hostname.replace(/^www\./, '') } catch { return p.url } })()} — part ${k + 1}`, locator: `part ${k + 1}`, text: t, origin: 'page', url: p.url, attached: true }))
      // a long source is loaded only up to its cap: the pieces that match the request are searched in the database, so a figure written deep in a big document is still found
      out.push(...await searchPassages(userId, [...new Set([...deckIds, ...input.sourceIds])], input.instruction, new Map(sources.map((x) => [x.id, x.title])), new Set(input.sourceIds), out).catch(() => []))
      return out
    }
    /** the page the chat was about (see earlierPages): its tables and its text as passages; asked for only when the figures are said to come from "the page" and this message names none */
    const earlierData = async (): Promise<{ tables: DataTable[]; texts: Passage[] }> => {
      const got = (await earlierPages()).filter((p) => p.status === 'read')
      const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return u } }
      return {
        tables: got.flatMap((p) => (p.tables ?? []).map((t, k): DataTable => ({ id: `${p.id}-t${k + 1}`, title: t.title, where: `${host(p.url)} — ${t.locator}`, header: t.header, rows: t.rows, columns: profileColumns(t.header, t.rows), origin: 'page', url: p.url, locator: t.locator }))),
        texts: got.flatMap((p) => p.text.split(/\n{2,}/).reduce<string[]>((acc, para) => { const last = acc.at(-1); if (last !== undefined && last.length + para.length < 1500) acc[acc.length - 1] = `${last}\n\n${para}`; else acc.push(para); return acc }, []).map((t, k): Passage => ({ id: `${p.id}:${k}`, title: p.title, where: `${host(p.url)} — part ${k + 1}`, locator: `part ${k + 1}`, text: t, origin: 'page', url: p.url }))),
      }
    }
    // the kept text of a page / slide / section of the person's sources, exactly as stored ("add the exact text of page 12"): read from the database, never through a model
    const sourcePieces = async (q: { page?: number | undefined; about?: string | undefined; sourceId?: string | undefined }): Promise<SourcePiece[]> => {
      const ids = [...new Set([...deckIds, ...input.sourceIds])].filter((x) => !q.sourceId || x === q.sourceId)
      if (!ids.length) return []
      const titles = new Map(sources.map((x) => [x.id, x.title]))
      if (q.page) {
        const locs = [`p. ${q.page}`, `slide ${q.page}`, `p. ${q.page} (picture)`]
        const rows = await db.select({ sourceId: sourceChunk.sourceId, locator: sourceChunk.locator, text: sourceChunk.text, ordinal: sourceChunk.ordinal }).from(sourceChunk).innerJoin(sourceDocument, eq(sourceDocument.id, sourceChunk.sourceId))
          .where(and(eq(sourceDocument.userId, userId), inArray(sourceChunk.sourceId, ids), inArray(sourceChunk.locator, locs))).orderBy(asc(sourceChunk.sourceId), asc(sourceChunk.ordinal))
        return rows.map((r) => ({ sourceId: r.sourceId, title: titles.get(r.sourceId) ?? 'Source', locator: r.locator ?? `p. ${q.page}`, text: r.text }))
      }
      if (q.about) return (await searchChunks(userId, ids, q.about, 3)).map((h) => ({ sourceId: h.sourceId, title: titles.get(h.sourceId) ?? 'Source', locator: h.locator, text: h.text }))
      return []
    }
    // PUBLISHED FIGURES for a chart the person asked for (assistant/capabilities/visual.ts; owner decisions 2026-12-19): Wikipedia free on every plan; the web search only after the
    // person said yes to its price, charged on its own reference (given back if this request then fails or runs out of time)
    const paras = (text: string) => text.split(/\n{2,}/).reduce<string[]>((acc, para) => { const last = acc.at(-1); if (last !== undefined && last.length + para.length < 1500) acc[acc.length - 1] = `${last}\n\n${para}`; else acc.push(para); return acc }, [])
    const webPrice = ent.features.webData === 'web' ? await creditPrice('web_research', 'starter') : null
    const figureLookup = {
      webPrice,
      async find(q: { about: string; web: boolean }): Promise<{ texts: Passage[]; charged: number; failed?: boolean }> {
        const lang = wikiLang(doc.language)
        if (!q.web) {
          let pages: Awaited<ReturnType<typeof searchWikipedia>>
          try { pages = await searchWikipedia(q.about, lang, 2) } catch { return { texts: [], charged: 0, failed: true } }
          return { charged: 0, texts: pages.flatMap((p, i) => paras(p.text).map((t, k): Passage => ({ id: `wiki${i + 1}:${k}`, title: `${p.title} (Wikipedia)`, where: `${p.title} (Wikipedia)`, locator: `part ${k + 1}`, text: t, origin: 'page', url: p.url }))) }
        }
        if (webPrice == null || !aiConfigured) return { texts: [], charged: 0, failed: true }
        await reserveCredits(userId, webPrice, 'web_research', `${input.requestId}:web`, { strict: true })
        try {
          const out = await gateway.search({ route: 'fast', requestType: 'web_research', ...webResearchPrompt(`${q.about} (latest published figures)`, lang), ctx: { userId, presentationId: id } })
          const brief = briefWithSources(q.about, out.text, out.citations)
          webCharged = webPrice
          return { charged: webPrice, texts: paras(brief.text).map((t, k): Passage => ({ id: `web:${k}`, title: 'Web search', where: `web search (${out.citations.slice(0, 2).map((x) => { try { return new URL(x.url).hostname.replace(/^www\./, '') } catch { return x.title } }).join(', ') || 'pages it found'})`, locator: `part ${k + 1}`, text: t, origin: 'page', ...(out.citations[0] ? { url: out.citations[0].url } : {}) })) }
        } catch {
          await refundCredits(userId, 'web_research', `${input.requestId}:web`)
          return { texts: [], charged: 0, failed: true }
        }
      },
    }
    // what the assistant may need to know about this person, looked up at once (not one after another)
    const branded = brandAllowed(ent)
    const me = c.get('session')!.user.id // memory is the CHATTING person's own, also on a shared deck (docs/ASSISTANT_MEMORY.md)
    const [versions, uploads, brand, brandKits, brandThemeList, bgRemoval, imageGen, attached, memory] = await Promise.all([
      versionInfo(userId, [...deckIds, ...input.sourceIds]), loadUploads(userId), branded ? loadBrand(userId) : null, branded ? loadBrandKits(userId) : [], branded ? listBrandThemes(userId) : [],
      isFlagOn('background_removal', { userId }), isFlagOn('image_generation', { userId }),
      loadAttachmentItems(userId, input.sourceIds), // what was sent WITH this message, and what each item is (assistant/attachments.ts)
      loadMemory(me, id).catch(() => EMPTY_MEMORY), // what this person told the assistant earlier: never a reason for a request to fail
    ])
    let reading: Reading | null = null
    let lateRead: Promise<Reading> | null = null
    const outcome = await runAssistant(
      { figureLookup, memory, makeQr: async (address, dark) => assetUrl(await storeAsset(userId, 'qr', await qrPng(address, dark), 'image/png', `QR code for ${address}`)), dataTables, dataTexts, earlierData, sourcePieces, maxSlides: ent.limits.maxSlides, sourceBrief: buildSourceBrief(doc, sources, deckIds, input.sourceIds, versions), doc: { ...doc, sources: [...(doc.sources ?? []), ...added] }, ent, price: { edit: unit, slide: perSlide }, instruction: input.instruction, conversation: input.conversation, activeSlideId: input.activeSlideId, onlySlideId: input.scope === 'slide' ? input.slideId : undefined, recent: input.recent, material, materialLater: linked.length ? pagesMaterial : undefined, hasSources: sources.length > 0, selection: input.selection, uploads, confirm: input.quick ? quickConfirm(input.quick) : input.confirm, brand, brandKits, brandThemeList, comments: assistantComments(id, userId, c.get('session')!.user), previousVersion: () => previousVersionOf(id), kits: brandAllowed(ent) && isOwner ? kitActions(userId, ent) : undefined, siteBrand: brandAllowed(ent) ? (u: string) => readSiteBrandForAssist(userId, u) : undefined, attached, pictureColors: async (u: string) => { const bytes = await pictureBytes(userId, u); return bytes ? picturePalette(bytes) : null }, picture: (u: string) => storedPicture(userId, u), findSubject: async (pic, subject) => cleanBox(await gateway.run({ route: 'fast', requestType: 'assist_vision', ...subjectBoxPrompt(subject), images: [{ mimeType: pic.mime, data: pic.bytes }], schema: subjectBoxOutput, ctx, maxOutputTokens: 200, thinkingBudget: 0 })), readDesign: ent.features.referenceDesign ? (pic) => readDesignFor(userId, pic, (i) => gateway.run({ ...i, ctx }), run.signal) : undefined, designPictures: ent.features.referenceDesign ? await designPicturesOf(userId, deckIds).catch(() => []) : [], logoBrand: brandAllowed(ent) ? async (u: string) => { const bytes = await pictureBytes(userId, u); return bytes ? readLogo(bytes) : { ok: false as const, say: 'I can only use one of your own uploaded pictures as the logo.' } } : undefined, isOwner, planName: ent.plan?.name, flags: { background_removal: bgRemoval, image_generation: imageGen } },
      {
        onRead: (r) => { reading = r },
        // the reading only helps the PLAN: past its cap the message is understood on its own. The same call keeps going a little longer for its MEMORY notes, collected once
        // the answer is ready (docs/ASSISTANT_MEMORY.md): on a slow key a third of the readings came after the cap, and "this deck is for CFOs" was then never remembered
        read: (p) => {
          const budget = readBudget(input.instruction.length) // (a long message gets the room and the time its restatement needs)
          lateRead = gateway.run({ route: 'fast', requestType: 'assist_read', ...p, schema: readingSchema, ctx, maxOutputTokens: budget.tokens, thinkingBudget: 0, timeoutMs: ASSIST_TIMEOUT_MS.read + budget.extraMs, signal: AbortSignal.any([AbortSignal.timeout(ASSIST_TIMEOUT_MS.readLate + budget.extraMs), run.signal]) })
          lateRead.catch(() => {})
          return within(lateRead, ASSIST_TIMEOUT_MS.readTotal + budget.extraMs).then((r) => { if (!r) throw new Error('reading past its cap'); return r })
        },
        understand: (p, o) => gateway.run({ route: 'fast', requestType: 'assist_understand', ...p, schema: intentSchema, salvage: intentSalvage, ctx, maxOutputTokens: Math.min(6000, 900 + 250 * (o?.parts ?? 0)), thinkingBudget: 0, timeoutMs: ASSIST_TIMEOUT_MS.understand, signal: run.signal }), // (a long message, read into many parts, needs a longer answer)
        understandOps: (p) => gateway.run({ route: 'fast', requestType: 'assist_understand', ...p, schema: elementOpsAnswer, salvage: elementOpsSalvage, ctx, maxOutputTokens: 1200, thinkingBudget: 0, timeoutMs: ASSIST_TIMEOUT_MS.understand, signal: run.signal }),
        write: (p, schema, route) => { if (p.prompt.includes('<source')) materialSeen = true; return gateway.run({ route, ...(route === 'quality' ? { model: picked.id } : {}), requestType: 'assist_write', ...p, schema, ctx, maxOutputTokens: 8000, timeoutMs: ASSIST_TIMEOUT_MS.write, signal: run.signal }) },
        authorize: async (units) => { if (units > 1) { extra = perSlide * (units - 1); await reserveCredits(userId, extra, 'ai_assist', moreRef, { strict: true }) } },
        progress: o.progress,
      },
    )
    // THE POINT OF NO RETURN: stopped before here = nothing applied ("Stopped"); from here on the answer is finished and delivered (a later Stop is told "finished")
    if (!run.commit()) return await stoppedReply(run.stopped!)
    // the answer is delivered from here: what the person said to remember is kept now, and the answer says so (never silent; a stopped request remembers nothing)
    // the read step is optional (skipped when slow): the person's explicit phrasings ("remember that …", "never use …") are then read by code, so they are never lost
    const readFinal = (reading as Reading | null) ?? (await within(lateRead as Promise<Reading> | null, ASSIST_TIMEOUT_MS.readGrace))
    // (the read step's notes, always with what code reads from the person's own words: memory/notes.ts withExplicit)
    const memReading = readFinal ? { ...readFinal, remember: withExplicit(readFinal.remember ?? [], input.instruction) } : fallbackReading(input.instruction, memory)
    const remembered = await rememberFromMessage(me, id, memory, memReading, input.instruction)
    // the language to answer in (docs/EDIT_WITH_AI_NEXT_FEATURES.md §1): the editor translates the answer it builds from the checks into it
    const answerIn = replyLanguage(readFinal?.language, input.instruction)
    const reply = (data: Record<string, unknown>) => c.json({ success: true, data: { ...empty, model: picked.id, sources: added, steps: steps(), ...data, ...(webCharged ? { creditsCharged: ((data['creditsCharged'] as number | undefined) ?? 0) + webCharged } : {}), ...(remembered.length ? { notes: [...((data['notes'] as string[] | undefined) ?? []), ...remembered], remembered } : {}), ...(answerIn ? { replyLanguage: answerIn } : {}) } })
    if (pagesKept && !materialSeen) { await dropPages(); if (outcome.kind === 'done') outcome.notes.push('I did not need the page you linked for this, so reading it was not charged.') }
    if (outcome.kind !== 'done') {
      const paid = await refundAll()
      const told = paid.charged ? { creditsCharged: paid.creditsCharged, notes: [paid.charged] } : {}
      if (outcome.kind === 'ask') return reply({ reply: outcome.question.text, ask: true, options: outcome.question.options, ...told })
      if (outcome.kind === 'answer') return reply({ reply: outcome.text, ...told })
      // a message that only told the assistant something to remember ("the audience is CFOs"): acknowledged, never the greeting
      return reply({ reply: outcome.kind === 'chat' ? (remembered.length ? 'Got it.' : CHAT_REPLY) : CAPABILITIES_REPLY, ...told })
    }
    // a task that failed on its own is not paid for: the slides reserved for it are given back, and only what ran stays reserved
    const ranExtra = perSlide * Math.max(0, outcome.units - 1)
    if (extra > ranExtra) {
      await refundCredits(userId, 'ai_assist', moreRef)
      extra = ranExtra
      moreRef = `${input.requestId}:more-ran`
      if (extra) await reserveCredits(userId, extra, 'ai_assist', moreRef, { strict: true })
    }
    const result = outcome.compiled
    if (!isOwner && result.rewrite) { await refundAll(); return reply({ reply: 'Only the owner can rebuild the whole presentation. I can still change individual slides, colours and fonts for you.' }) }
    const enrichCharged = result.enrich ? await enrichFromSources(result, { doc, userId, requestId: input.requestId, tier, model: picked.id, onlySlideId: input.scope === 'slide' ? input.slideId : undefined, instruction: input.instruction, sourceIds: [...new Set([...deckIds, ...input.sourceIds])], known: new Set([...(doc.sources ?? []).map((x) => x.id), ...added.map((x) => x.id)]), allTexts: sources.map((x) => x.text) }) : 0
    for (const p of used.pages ?? []) if (p.status === 'failed') { const t = `Couldn't read ${p.url} — ${p.reason ?? 'unknown problem'}`; outcome.notes.push(t); outcome.refused.push(t) }
    const photoSwaps: { slideId: string; elementId: string; url: string; alt: string; source: 'photo' }[] = []
    const pictures = await placePhotos(result, c.get('session')!.user.id, userId, photoSwaps)
    pictures.push(...outcome.slideOps.uploads.map((u) => ({ ...u, source: 'upload' as const }))) // (the person's own uploads, put on slides that had no picture)
    outcome.slideOps.swaps.push(...photoSwaps) // (verified and worded like the person's own pictures: a replacement)
    const pictureSwaps = await cutOutPictures(outcome, userId)
    const allApplied = [...result.applied, ...outcome.applied]
    const notes = [...new Set([...outcome.notes, ...result.notes])]
    // each note's kind travels with it: the editor builds "Done" / "Partly done" / "Nothing needed changing" from these, never from the wording
    const refused = [...new Set([...outcome.refused, ...result.refused])].filter((t) => notes.includes(t)), already = [...new Set([...outcome.already, ...result.already])].filter((t) => notes.includes(t) && !refused.includes(t))
    // an answer built by code (comment summaries, what changed since the last version): nothing changed, nothing charged
    if (allApplied.length === 0 && outcome.answers?.length && !outcome.outside?.length) { const paid = await refundAll(); return reply({ reply: outcome.answers.join('\n\n'), notes, refused, already, ...(paid.charged ? { creditsCharged: paid.creditsCharged } : {}) }) }
    // done OUTSIDE the deck after the person confirmed (a brand kit saved, a comment added or resolved): their account or the comments changed, not the deck; nothing is charged
    if (allApplied.length === 0 && outcome.outside?.length) { const paid = await refundAll(); return reply({ reply: `Done — ${outcome.outside.join('; ').replace(/^./, (x) => x.toLowerCase())}.`, applied: outcome.outside, notes, refused, already, outsideChanged: true, ...(paid.charged ? { creditsCharged: paid.creditsCharged } : {}) }) }
    // present / export / share: prepared, never done by the assistant: the chat shows ONE button, the person's click is the confirmation; nothing in the deck changes, so nothing is charged
    if (allApplied.length === 0 && outcome.ui) { const paid = await refundAll(); return reply({ reply: outcome.ui.kind === 'present' ? `Ready to present from slide ${outcome.ui.fromSlide}.` : outcome.ui.kind === 'export' ? `Ready to export ${outcome.ui.slides ? `${outcome.ui.slides.length === 1 ? 'slide' : 'slides'} ${compactSlides(outcome.ui.slides)} ` : ''}as ${outcome.ui.format.toUpperCase()}.` : 'Ready to open Share.', uiAction: outcome.ui, notes, refused, already, ...(paid.charged ? { creditsCharged: paid.creditsCharged } : {}) }) }
    // "select …": the editor selects the objects found; nothing in the deck changes, so nothing is charged
    if (allApplied.length === 0 && outcome.slideOps.select.length) { const paid = await refundAll(); const sel = outcome.slideOps.select[0]!; return reply({ reply: sel.say, selectObjects: { slideId: sel.slideId, elementIds: sel.elementIds }, notes, refused, already, ...(paid.charged ? { creditsCharged: paid.creditsCharged } : {}) }) }
    if (allApplied.length === 0) { const paid = await refundAll(); return reply({ reply: nothingChangedReply(notes, already, CAPABILITIES_REPLY), refused, already, ...(outcome.retry?.length ? { retry: outcome.retry } : {}), notes: paid.charged ? [...notes, paid.charged] : notes, ...(paid.charged ? { creditsCharged: paid.creditsCharged } : {}), ...(outcome.upgrade ? { upgrade: outcome.upgrade } : {}), ...(outcome.later?.length ? { continueWith: outcome.later.join('. ') } : {}) }) }
    if (outcome.units === 0 || (result.reverts.length > 0 && allApplied.length === result.reverts.length)) { await refundAll(); return reply({ reply: "Sorry about that — I've put it back the way it was.", reverts: result.reverts, applied: allApplied, notes }) }
    if (result.rewrite && allApplied.length === 1) { await refundAll(); return reply({ reply: result.rewrite.picturesOnly ? "On it — I'll pick new pictures that match each slide and keep your text." : "Got it — I'll rebuild every slide from your details, keeping this design.", rewrite: result.rewrite, applied: allApplied, notes }) }
    // What this answer PROMISES, as checkable facts about the deck (packages/theme/src/assist). The editor checks them on its live deck after applying, and the SERVER checks them again on the
    // saved deck when it settles the credits; the chat's wording is built from those checks, never from the plan.
    const { changes, expect } = buildAnswer(doc, { compiled: result, slideOps: outcome.slideOps, pictures, pictureSwaps, newId: () => nanoid(12) })
    const additions = changes.additions ?? []
    // the page must be able to DRAW every slide this answer adds or changes: a page left open across an update cannot draw a newer kind of slide (it would draw it blank and save it).
    // Nothing is changed or charged; the person is told to reload.
    const drawable = new Set(input.canDraw ?? LAYOUTS_BEFORE_DATA_SLIDES)
    const cannotDraw = [...additions.map((a) => a.content.layout), ...result.edits.map((e) => e.content.layout), ...((changes.elementChanges ?? []).some((c) => c.addTable) ? ['el:add-table'] : [])].filter((l) => !drawable.has(l))
    if (cannotDraw.length) { await refundAll(); return reply({ reply: 'SlidesDone was updated while this page was open, and this page cannot show that kind of slide yet. Reload the page (your work is saved) and ask again. Nothing was changed or charged.', refused: ['reload'], notes: [] }) }
    const reservations = [{ ref: input.requestId, units: base, kind: 'base' as const }, ...(pagesKept ? [{ ref: `${input.requestId}:pages`, units: pagesKept, kind: 'enrich' as const }] : []), ...(extra ? [{ ref: moreRef, units: extra, kind: 'more' as const }] : []), ...(enrichCharged ? [{ ref: `${input.requestId}:enrich`, units: enrichCharged, kind: 'enrich' as const }] : [])]
    const judged = changesTheDeck(expect)
    if (judged) await db.insert(aiAssistRequest).values({ id: input.requestId, userId, presentationId: id, expectations: expect, reservations, baseVersion }).onConflictDoNothing()
    return reply({
      reply: replyFor(allApplied.length - result.images.length, result.images.length, allApplied.filter((a) => !a.startsWith('Proposed a picture'))),
      theme: changes.theme, edits: result.edits, additions, reverts: result.reverts, backgrounds: result.backgrounds, readability: result.readability, pictures, images: result.images, rewrite: result.rewrite,
      ...outcome.slideOps, pictureSwaps: changes.pictureSwaps ?? [], elementChanges: changes.elementChanges ?? [], applied: allApplied, notes, refused, already, ...(outcome.retry?.length ? { retry: outcome.retry } : {}), creditsCharged: base + pagesKept + extra + enrichCharged, ...(outcome.upgrade ? { upgrade: outcome.upgrade } : {}), ...(outcome.later?.length ? { continueWith: outcome.later.join('. ') } : {}), ...(outcome.continuation ? { continuation: continuationView(outcome.continuation) } : {}),
      ...(judged ? { requestId: input.requestId, expect } : {}),
    })
  } catch (e) {
    if (run.stopped) return await stoppedReply(run.stopped) // (a model call ended by the Stop or the deadline)
    await refundAll().catch(() => {})
    await dropPages().catch(() => {})
    if (webCharged) await refundCredits(userId, 'web_research', `${input.requestId}:web`).catch(() => {}) // (the search ran, but the person got nothing from it)
    await refundCredits(userId, 'ai_assist', `${input.requestId}:enrich`).catch(() => {}) // a no-op unless the enrichment had already reserved its credits
    if (e instanceof BillingError || e instanceof GateError) throw e
    if (e instanceof AIUnavailableError) {
      // the models answered but nothing fit our rules: say so (the provider was fine), and keep the reason in the log (usage events carry error_detail)
      if (e.answersRejected) return c.json({ success: false, error: { code: 'AI_ANSWER_REJECTED', message: "I couldn't turn that into changes this time. Nothing was changed and you were not charged. Please try again, or say it a little differently." } }, 422)
      return c.json({ success: false, error: { code: 'AI_UNAVAILABLE', message: 'The AI service is busy or unavailable. You were not charged — please try again.' } }, 503)
    }
    console.error('[ai-assist v2]', e)
    return c.json({ success: false, error: { code: 'AI_EDIT_FAILED', message: 'The AI could not complete that. You were not charged.' } }, 502)
  }
  finally { if (extracting) await releaseExtraction(id).catch(() => {}) }
}

/** a reading made by code when the read step was skipped: only the person's explicit memory phrasings (assistant/memory/notes.ts) */
const fallbackReading = (message: string, memory: MemoryContext): Reading | null => { const remember = explicitNotes(message), forget = explicitForget(message, memory.notes); return remember.length || forget.length ? ({ request: message, relation: 'new', assumptions: [], parts: [], remember, forget } as Reading) : null }

type Compiled = ReturnType<typeof compileAssist>
type PlacedPicture = { slideId: string; placement: 'background' | 'beside' | 'floating'; url: string; alt: string; source: 'stock' | 'library' | 'upload'; credit?: string; attribution?: PhotoCredit }

/** Free photos the answer asked for, looked up and copied into our storage now; if none can be found, say so and propose a generated one instead. */
async function placePhotos(result: Compiled, sessionUserId: string, ownerId: string, swaps?: { slideId: string; elementId: string; url: string; alt: string; source: 'photo' }[]): Promise<PlacedPicture[]> {
  const pictures: PlacedPicture[] = []
  if (result.photos.length === 0) return pictures
  const found = await Promise.all(result.photos.map((ph) => resolvePhoto(ph.query, { userId: sessionUserId, ownerId })))
  result.photos.forEach((ph, i) => {
    const r = found[i]!
    const line = photoApplied(ph)
    if (ph.placement === 'replace') {
      // "replace this picture": the found photo takes that picture's place (verified as a replacement); without a photo nothing changes and the person is told
      if (r.ok && swaps && ph.elementId) { swaps.push({ slideId: ph.slideId, elementId: ph.elementId, url: r.photo.url, alt: r.photo.alt || ph.alt, source: 'photo' }); return }
      result.applied = result.applied.filter((a) => a !== line)
      const t = `I couldn't find a free photo of "${ph.query}", so the picture on slide ${ph.slideNumber} is unchanged. Say what the photo should show, or ask me to generate one.`
      result.notes.push(t); result.refused.push(t)
      return
    }
    if (r.ok) { pictures.push({ slideId: ph.slideId, placement: ph.placement, url: r.photo.url, alt: r.photo.alt || ph.alt, source: r.photo.source, ...(r.photo.credit ? { credit: r.photo.credit } : {}), ...(r.photo.attribution ? { attribution: r.photo.attribution } : {}) }); return }
    result.applied = result.applied.filter((a) => a !== line)
    result.notes.push(`I couldn't find a free photo for "${ph.query}", so I prepared a generated picture for slide ${ph.slideNumber} instead (it uses credits, confirm below).`)
    result.images.push({ slideId: ph.slideId, slideNumber: ph.slideNumber, placement: ph.placement, prompt: `${ph.query}${ph.placement === 'background' ? ', wide background photograph' : ''}, no text`, alt: ph.alt })
    result.applied.push(`Proposed a picture for slide ${ph.slideNumber} — confirm below to generate it`)
  })
  return pictures
}

/**
 * "Remove the background of this picture": each requested picture is cut out now (an open model on this server, one at a time) and kept as a new picture of the owner's. What worked is returned
 * as a swap for the editor to apply; what did not is said in a note and never reported as done.
 */
async function cutOutPictures(outcome: Extract<Awaited<ReturnType<typeof runAssistant>>, { kind: 'done' }>, ownerId: string): Promise<{ slideId: string; elementId: string; url: string; alt: string; transparentShare: number }[]> {
  const swaps: { slideId: string; elementId: string; url: string; alt: string; transparentShare: number }[] = []
  const done = new Set<string>()
  if (outcome.slideOps.cutouts.length > 0 && !(await isFlagOn('background_removal', { userId: ownerId }))) { outcome.refused.push('Removing a picture\'s background is not available yet, so the picture was not changed.'); outcome.notes.push('Removing a picture\'s background is not available yet, so the picture was not changed.'); return swaps }
  for (const req of outcome.slideOps.cutouts) {
    try {
      const r = await cutOutPicture(ownerId, req.url)
      swaps.push({ slideId: req.slideId, elementId: req.elementId, url: r.url, alt: r.name, transparentShare: r.transparentShare }) // (cutOutPicture refuses a result that is not really see-through)
      done.add(req.line)
    } catch (e) {
      const t = e instanceof CutoutBusyError || e instanceof CutoutError ? `Slide ${/slide (\d+)/.exec(req.line)?.[1] ?? ''}: ${e.message}` : 'Removing the background is not available right now. The picture was not changed.'
      if (!(e instanceof CutoutBusyError || e instanceof CutoutError)) console.error('[assist cutout]', e)
      outcome.notes.push(t); outcome.refused.push(t)
    }
  }
  for (const line of done) outcome.applied.push(line)
  return swaps
}

/** "Add more content from my document": each slide expanded from its own excerpts (retrieval), charged separately, refunded when nothing changed. Returns the credits charged. */
async function enrichFromSources(result: Compiled, o: { doc: Presentation; userId: string; requestId: string; tier: AccessTier; model: string; onlySlideId: string | undefined; instruction: string; sourceIds: string[]; known: Set<string>; allTexts: string[] }): Promise<number> {
  result.applied = result.applied.filter((a) => a !== 'Adding detail from your attached sources')
  const chunks = await loadChunks(o.sourceIds, o.userId)
  if (chunks.length === 0) { const t = 'There is no attached document to take content from — attach a PDF or link with the 📎 button, then ask again.'; result.notes.push(t); result.refused.push(t); return 0 }
  const slidesN = o.onlySlideId ? 1 : o.doc.slides.length
  const extra = (await creditPrice('ai_write_slide', o.tier)) * slidesN // each slide it writes, like any written slide (docs/MARGIN_POLICY.md)
  await reserveCredits(o.userId, extra, 'ai_assist', `${o.requestId}:enrich`, { strict: true }) // throws INSUFFICIENT_CREDITS (402) → the caller refunds the planning charge and passes it on
  const r = await enrichSlides({ doc: o.doc, chunks, instruction: o.instruction, onlySlideId: o.onlySlideId, userId: o.userId, model: o.model, known: o.known, allTexts: o.allTexts })
  if (r.edits.length === 0) await refundCredits(o.userId, 'ai_assist', `${o.requestId}:enrich`)
  for (const e of r.edits) { const i = result.edits.findIndex((x) => x.slideId === e.slideId); if (i >= 0) result.edits[i] = e; else result.edits.push(e) }
  if (r.edits.length) result.applied.push(`Added detail from your document to ${r.edits.length === 1 ? 'slide ' + (o.doc.slides.findIndex((x) => x.id === r.edits[0]!.slideId) + 1) : `${r.edits.length} slides`}`)
  if (r.unchanged.length) result.notes.push(`${r.unchanged.length === 1 ? 'Slide' : 'Slides'} ${r.unchanged.join(', ')}: I couldn't find more relevant detail in the document, so ${r.unchanged.length === 1 ? 'it was' : 'they were'} left as is.`)
  return r.edits.length ? extra : 0
}

/** Trim source text for a prompt: each source keeps its start (locator-tagged), the total stays under `budget` characters. */
function trimSources(list: { id: string; title: string; text: string }[], budget: number) {
  const each = Math.max(2000, Math.floor(budget / Math.max(1, list.length)))
  return list.map((x) => ({ id: x.id, title: x.title, text: x.text.slice(0, each) }))
}

/**
 * The browser says it applied an answer and saved. This only TRIGGERS the settlement: the server checks the saved deck itself and decides the money from that (assistant/settle.ts); what the
 * browser claims is stored for comparison and never used. Safe to call again: a settled request answers with its stored result.
 */
const outcomeBody = z.object({ results: z.array(z.object({ key: z.string().max(60), status: z.string().max(20) })).max(300).optional(), savedRevision: z.number().int().optional() })
/**
 * An answer's lines in the person's language (docs/EDIT_WITH_AI_NEXT_FEATURES.md §1): signed in, the deck's own people only, one model call, nothing kept. Every translated line
 * keeps the English line's numbers, quoted words and web addresses, or the English line is answered instead; a failure answers the English lines (never an error in the chat).
 */
presentations.post('/:id/ai-assist/translate', rateLimit({ windowMs: 60_000, max: 30, key: byUser('assisttranslate') }), zValidator('json', z.object({ lang: z.string().trim().min(2).max(12), lines: z.array(z.string().max(TRANSLATE_LIMITS.chars)).min(1).max(TRANSLATE_LIMITS.lines) })), async (c) => {
  const userId = c.get('session')!.user.id
  if (!(await resolveAccess(c.req.param('id'), userId, 'view'))) return notFound(c)
  const { lang, lines } = c.req.valid('json')
  const code = replyLanguage(lang, '')
  if (!code || !aiConfigured) return c.json({ success: true, data: { lines, translated: false } })
  try {
    const out = await gateway.run({ route: 'fast', requestType: 'assist_translate', ...translatePrompt(code, lines), schema: replyTranslation, ctx: { userId }, maxOutputTokens: Math.min(4000, 200 + lines.join(' ').length), thinkingBudget: 0, timeoutMs: 15_000 })
    return c.json({ success: true, data: { lines: lines.map((l, i) => checkedLine(l, out.t[i])), translated: out.t.length === lines.length } })
  } catch {
    return c.json({ success: true, data: { lines, translated: false } })
  }
})

presentations.post('/:id/ai-assist/:requestId/outcome', rateLimit({ windowMs: 60_000, max: 60, key: (c) => `assistoutcome:${(c.get('session') as { user: { id: string } }).user.id}` }), zValidator('json', outcomeBody), async (c) => {
  const access = await resolveAccess(c.req.param('id'), c.get('session')!.user.id)
  if (!access) return notFound(c)
  const requestId = c.req.param('requestId')
  const [row] = await db.select({ presentationId: aiAssistRequest.presentationId, userId: aiAssistRequest.userId }).from(aiAssistRequest).where(eq(aiAssistRequest.id, requestId))
  if (!row || row.presentationId !== c.req.param('id') || row.userId !== access.ownerId) return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'No such request.' } }, 404)
  const settled = await settleAssistRequest(requestId, { trigger: 'client', report: { ...(c.req.valid('json').results ? { results: c.req.valid('json').results } : {}) } })
  if (!settled) return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'No such request.' } }, 404)
  return c.json({ success: true, data: { settled: true, verified: settled.plan.verified, judged: settled.plan.judged, refunded: settled.refunded.length > 0, reason: settled.plan.reason, already: settled.already } })
})

// ─── AI assistant conversation (persisted per presentation) ──────────────────────────────────────────────
/** a saved chat message. What the assistant wrote (reply, change lines, notes) is trimmed to the sizes kept, never a reason to lose the message; hard caps stop unbounded data */
const kept = (max: number) => z.string().max(20_000).transform((t) => clip(t, max))
const chatBody = z.object({ role: z.enum(['user', 'ai', 'error']), text: kept(ASSIST_LIMITS.instruction).optional(), reply: kept(4000).optional(), /** the answer as built (English) when it is shown in the person's language */ original: z.object({ reply: kept(4000), applied: z.array(kept(300)).max(30), notes: z.array(kept(400)).max(20) }).optional().catch(undefined), applied: z.array(kept(300)).max(200).transform((a) => a.slice(0, 30)).optional(), notes: z.array(kept(400)).max(200).transform((a) => a.slice(0, 20)).optional(), credits: z.number().optional(), undo: z.string().max(100_000).optional(), /** the buttons under an answer survive a reload (a confirm in them is checked again by the server when it is used) */ upgrade: kept(600).optional(), continueWith: kept(2000).optional(), askAbout: kept(300).optional(), options: z.array(z.object({ label: kept(120), reply: kept(ASSIST_LIMITS.instruction), confirm: z.unknown().optional() })).max(8).refine((o) => JSON.stringify(o).length <= 30_000, 'too large').optional().catch(undefined), action: z.record(z.string().max(40), z.unknown()).refine((o) => JSON.stringify(o).length <= 4000, 'too large').optional().catch(undefined), revertedUndo: z.array(z.string().max(64)).max(10).optional(), /** what the request did, kept on the answer (pass C) */ steps: z.array(kept(160)).max(12).optional(), /** problems the answer brought into the slides it changed, and the parts to try again (pass E): ids and codes only, the panel re-checks them on the live deck */ attention: z.array(z.object({ code: z.string().max(24), slideId: z.string().max(64), elementId: z.string().max(64).optional(), otherId: z.string().max(64).optional(), fix: z.string().max(24).optional() })).max(40).optional().catch(undefined), retry: z.array(z.object({ text: kept(ASSIST_LIMITS.instruction), slideId: z.string().max(64).optional() })).max(10).optional().catch(undefined), images: z.array(z.record(z.string().max(40), z.union([z.string().max(600), z.number(), z.boolean(), z.null()])).refine((o) => Object.keys(o).length <= 12, 'too many fields')).max(6).optional(), /** a long job done in parts: its progress and the button for the next part survive a refresh (the part itself is read from the deck, so a stale button is harmless) */ continuation: z.object({ finished: z.boolean().optional(), part: z.number(), parts: z.number(), total: z.number(), done: z.number(), remaining: z.number(), charts: z.number(), tables: z.number(), title: z.string().max(300), label: z.string().max(120), reply: z.string().max(400), confirm: z.object({ kind: z.literal('proceed'), tasks: z.array(z.object({ family: z.string().max(40), targets: z.array(z.unknown()).max(0), values: z.record(z.string().max(40), z.unknown()) })).max(1), later: z.array(z.string().max(200)).max(0) }) }).optional() })
const MAX_CHAT = 200
const MAX_VERSIONS = 100
const MAX_FREE_PLANNING_PER_DAY = 25
/**
 * The planning call of an assist request is refunded when it changed nothing or only proposed a rewrite (the rewrite job is charged separately).
 * That is fair for honest use, but unlimited it is a free model call per request: past a daily allowance the planning call is simply charged.
 */
async function refundPlanning(userId: string, requestId: string): Promise<boolean> {
  const since = new Date(Date.now() - 24 * 3600_000)
  const [{ n } = { n: 0 }] = await db.select({ n: sql<number>`count(*)::int` }).from(creditLedger).where(and(eq(creditLedger.userId, userId), eq(creditLedger.reason, 'refund'), eq(creditLedger.refType, 'ai_assist'), gte(creditLedger.createdAt, since)))
  if (n >= MAX_FREE_PLANNING_PER_DAY) return false
  await refundCredits(userId, 'ai_assist', requestId)
  return true
}
/** at most `max` hits a minute per account, in memory (one API process) */
function perMinute(max: number) {
  const seen = new Map<string, number[]>()
  return (userId: string): boolean => {
    const now = Date.now()
    const hits = (seen.get(userId) ?? []).filter((t) => now - t < 60_000)
    if (hits.length >= max) { seen.set(userId, hits); return false }
    hits.push(now)
    seen.set(userId, hits)
    if (seen.size > 5000) seen.clear()
    return true
  }
}
const allowSnapshot = perMinute(12)
/** keep-both saves are rare (a recovery, a conflict): 6 a minute is far above real use and still bounds history growth */
const allowKeep = perMinute(6)

/** The quick-action chips of the assistant panel, generated from the capability registry for THIS person, deck and slide (never a typed list). */
/** the deck's source registry (the panel in Edit with AI): status, what can be taken from each source and what was already made from it. Any member who can open the deck may look. */
presentations.get('/:id/sources', async (c) => {
  const access = await resolveAccess(c.req.param('id'), c.get('session')!.user.id, 'view')
  if (!access) return notFound(c)
  const [p] = await db.select().from(presentation).where(mine(c.req.param('id'), access.ownerId))
  if (!p) return notFound(c)
  const [v] = await db.select().from(presentationVersion).where(and(eq(presentationVersion.presentationId, p.id), eq(presentationVersion.version, p.latestVersion)))
  return c.json({ success: true, data: await deckSourceRegistry(access.ownerId, v!.document as Presentation) })
})

presentations.get('/:id/assistant/chips', async (c) => {
  const userId = c.get('session')!.user.id
  const access = await resolveAccess(c.req.param('id'), userId)
  if (!access) return notFound(c)
  const ent = await getEntitlements(access.ownerId)
  const [p] = await db.select().from(presentation).where(mine(c.req.param('id'), access.ownerId))
  if (!p) return notFound(c)
  const [v] = await db.select().from(presentationVersion).where(and(eq(presentationVersion.presentationId, p.id), eq(presentationVersion.version, p.latestVersion)))
  const doc = v!.document as Presentation
  const sl = doc.slides.find((x) => x.id === c.req.query('slideId'))
  const chips = quickActions({
    features: ent.features as never, isOwner: access.role === 'owner', hasSources: (doc.sources ?? []).length > 0, planName: ent.plan?.name,
    flags: { background_removal: await isFlagOn('background_removal', { userId: access.ownerId }), image_generation: await isFlagOn('image_generation', { userId: access.ownerId }) },
    slide: sl ? { n: doc.slides.indexOf(sl) + 1, layout: sl.layoutId, fromFile: !!sl.fromFile, locked: !!sl.locked } : null,
  })
  return c.json({ success: true, data: chips })
})

presentations.get('/:id/chat', async (c) => {
  const userId = c.get('session')!.user.id // each person keeps their OWN assistant conversation, even on a shared deck
  const access = await resolveAccess(c.req.param('id'), userId)
  if (!access) return notFound(c)
  const [p] = await db.select({ id: presentation.id }).from(presentation).where(mine(c.req.param('id'), access.ownerId))
  if (!p) return notFound(c)
  const rows = await db.select({ body: aiChatMessage.body }).from(aiChatMessage).where(and(eq(aiChatMessage.presentationId, p.id), eq(aiChatMessage.userId, userId))).orderBy(desc(aiChatMessage.createdAt)).limit(MAX_CHAT)
  return c.json({ success: true, data: rows.reverse().map((r) => r.body) })
})

presentations.post('/:id/chat', rateLimit({ windowMs: 60_000, max: 60, key: byUser('chat') }), zValidator('json', z.object({ messages: z.array(chatBody).min(1).max(4) })), async (c) => {
  const userId = c.get('session')!.user.id
  const access = await resolveAccess(c.req.param('id'), userId)
  if (!access) return notFound(c)
  const [p] = await db.select({ id: presentation.id }).from(presentation).where(mine(c.req.param('id'), access.ownerId))
  if (!p) return notFound(c)
  const base = Date.now()
  await db.insert(aiChatMessage).values(c.req.valid('json').messages.map((m, i) => ({ id: nanoid(), presentationId: p.id, userId, role: m.role, body: m, createdAt: new Date(base + i) })))
  // keep the newest MAX_CHAT messages
  await db.execute(sql`DELETE FROM ai_chat_message WHERE presentation_id = ${p.id} AND user_id = ${userId} AND id NOT IN (SELECT id FROM ai_chat_message WHERE presentation_id = ${p.id} AND user_id = ${userId} ORDER BY created_at DESC LIMIT ${MAX_CHAT})`)
  return c.json({ success: true, data: { saved: true } })
})

presentations.delete('/:id/chat', async (c) => {
  const userId = c.get('session')!.user.id
  const access = await resolveAccess(c.req.param('id'), userId)
  if (!access) return notFound(c)
  const [p] = await db.select({ id: presentation.id }).from(presentation).where(mine(c.req.param('id'), access.ownerId))
  if (!p) return notFound(c)
  await db.delete(aiChatMessage).where(and(eq(aiChatMessage.presentationId, p.id), eq(aiChatMessage.userId, userId)))
  return c.json({ success: true, data: { cleared: true } })
})
