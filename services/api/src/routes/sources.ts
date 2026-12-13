import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { zValidator } from '../lib/validate.ts'
import { and, count, eq, gte } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { z } from 'zod'
import { db } from '../db/index.ts'
import { aiUsageEvent, sourceChunk, sourceDocument, sourceTable } from '../db/schema.ts'
import { BillingError, GateError } from '../billing/errors.ts'
import { byUser, rateLimit } from '../middleware/rate-limit.ts'
import { requireAuth, type AppEnv } from '../middleware/session.ts'
import { BlockedUrlError, SourceError, fromText, type Extracted, isScannedPdfError, FILE_MAX_BYTES, PDF_MAX_BYTES, SCANNED_PDF_MESSAGE } from '../sources/extract.ts'
import { BusyError, parseUpload } from '../sources/parse-pool.ts'
import { busyAnswer, uploadGate } from '../middleware/upload-gate.ts'
import { readLink } from '../sources/link.ts'
import { describeChange, diffVersions, familyOf, saveVersion } from '../sources/versions.ts'
import { RenderBusyError, RenderUnavailableError, renderAvailable, renderPage } from '../sources/render.ts'
import { assetUrl, storeAsset } from '../brand/assets.ts'
import { fileHashOf, reusedUpload, saveSource, tableRows } from '../sources/store.ts'
import { samePdf, storedPages } from '../sources/pdf-page.ts'
import { capTables, tablesFromPipes, type RawTable } from '../sources/tables.ts'
import { sourceTables } from '../sources/source-tables.ts'
import { canonicalYouTubeUrl, fromTranscript, youtubeId } from '../sources/transcript.ts'
import { MEDIA_MAX_BYTES, MediaError, inspectMedia, mediaBlocks, mediaReadOutput, mediaReadPrompt } from '../sources/media-read.ts'
import { IMAGE_MAX_BYTES, ImageError, imageReadOutput, imageReadPrompt, inspectImage } from '../sources/image-read.ts'
import { AIUnavailableError } from '@prompttoppt/ai'
import { aiConfigured, gateway } from '../ai/gateway.ts'
import { creditPrice, refundCredits, reserveCredits } from '../billing/credits.ts'
import { assertWebData, getEntitlements } from '../billing/entitlements.ts'
import { refuseIfOn } from '../flags/flags.ts'
import { briefWithSources, researchInput, webResearchPrompt } from '../research/web.ts'
import { searchWikipedia, wikiLang } from '../research/wikipedia.ts'

export const sources = new Hono<AppEnv>()
sources.use('*', requireAuth)
sources.use('*', rateLimit({ windowMs: 60_000, max: 20, key: byUser('sources'), message: 'You are adding sources very quickly. Wait a moment and try again.' }))

/** Our own extractor errors are written for users; anything else (parser internals) is replaced by a generic line. */
export const fileErrorMessage = (e: unknown) => {
  const m = (e as Error).message ?? ''
  return e instanceof SourceError || /^(That file|PDF |No text|Old \.ppt|No slides|That PowerPoint|That presentation|Text files|Unsupported file|PowerPoint files|That file has)/.test(m) ? m : 'Could not read that file'
}
const fail = (c: any, status: 400 | 413 | 422, code: string, message: string) => c.json({ success: false, error: { code, message } }, status)

const MAX_SOURCES_PER_USER = 100
/** Documents are stored as text: without a cap one account could fill the database 200 KB at a time. */
async function assertSourceRoom(userId: string) {
  const [{ n } = { n: 0 }] = await db.select({ n: count() }).from(sourceDocument).where(eq(sourceDocument.userId, userId))
  if (n >= MAX_SOURCES_PER_USER) throw new GateError('LIMIT_REACHED', `You can keep up to ${MAX_SOURCES_PER_USER} source documents. Remove some to add more.`, 429, { feature: 'sources', limit: MAX_SOURCES_PER_USER })
}
sources.use('*', async (c, next) => {
  if (c.req.method === 'POST') await assertSourceRoom(c.get('session')!.user.id)
  await next()
})
const save = saveSource

/** a reused upload (the same file again): 200, not 201, and nothing charged */
const reused = (c: any, r: NonNullable<Awaited<ReturnType<typeof reusedUpload>>>, charged?: true) => c.json({ success: true, data: charged ? { ...r, creditsCharged: 0 } : r })
/** the browser's id for one charged upload (a picture or recording read by AI): the same id sent again while the first is still being read is told to wait, never read and charged twice */
const uploadRef = (v: unknown) => (typeof v === 'string' && /^[A-Za-z0-9_-]{8,80}$/.test(v) ? `up:${v}` : nanoid())
/** reserves the credits for a charged upload under its id; a second copy of a request still running gets IN_PROGRESS (the browser asks again and then gets the finished source) */
async function reserveUpload(c: any, userId: string, price: number, refType: string, ref: string, hash: string) {
  try { await reserveCredits(userId, price, refType, ref, { strict: true }); return null } catch (e) {
    if (!(e instanceof BillingError) || e.code !== 'DUPLICATE_REQUEST') throw e
    const done = await reusedUpload(userId, hash)
    if (done) return reused(c, done, true)
    c.header('Retry-After', '3')
    return c.json({ success: false, error: { code: 'IN_PROGRESS', message: 'This file is still being read. Wait a moment.' } }, 409)
  }
}

sources.post('/text', zValidator('json', z.object({ title: z.string().trim().max(200).optional(), text: z.string().trim().min(20, 'Add a bit more text').max(200_000) })), async (c) => {
  const { title, text } = c.req.valid('json')
  return c.json({ success: true, data: await save(c.get('session')!.user.id, 'text', fromText(title ?? '', text)) }, 201)
})

/**
 * "Google & Wikipedia data": turns a topic into ready-made sources the deck is then built from (and cites).
 *  - wikipedia: free, Pro and Gold; up to 3 articles, each saved as its own source with its page link.
 *  - web: live web search, Gold; one research brief with the pages it used; costs credits (refunded if the search fails).
 */
/** A video transcript (YouTube "Show transcript" copy, or the text of a caption file). The video link is optional and only kept when it really is a YouTube link. */
sources.post('/transcript', zValidator('json', z.object({ title: z.string().trim().max(200).optional(), url: z.string().trim().max(2000).optional(), text: z.string().trim().min(20, 'Paste the transcript text').max(400_000) })), async (c) => {
  const { title, url, text } = c.req.valid('json')
  const id = url ? youtubeId(url) : null
  if (url && !id) return fail(c, 400, 'INVALID_REQUEST', 'That is not a YouTube link. Paste the video link from YouTube, or leave it empty.')
  try {
    return c.json({ success: true, data: await save(c.get('session')!.user.id, 'transcript', fromTranscript(title ?? '', text), id ? canonicalYouTubeUrl(id) : undefined) }, 201)
  } catch (e) {
    return fail(c, 422, 'PARSE_FAILED', fileErrorMessage(e))
  }
})

sources.post('/research', rateLimit({ windowMs: 60_000, max: 6, key: byUser('research'), message: 'You are searching very quickly. Wait a moment and try again.' }), zValidator('json', researchInput), async (c) => {
  const input = c.req.valid('json')
  const userId = c.get('session')!.user.id
  const maint = await refuseIfOn('maintenance_mode', c, userId)
  if (maint) return maint
  const ent = await getEntitlements(userId)
  assertWebData(ent, input.mode)
  const lang = wikiLang(input.language)

  if (input.mode === 'wikipedia') {
    let pages
    try { pages = await searchWikipedia(input.query, lang) } catch (e) {
      console.warn('[research] wikipedia failed:', (e as Error).message)
      return fail(c, 422, 'RESEARCH_FAILED', 'Wikipedia could not be reached. Please try again in a moment.')
    }
    if (pages.length === 0) return fail(c, 422, 'NO_RESULTS', 'Wikipedia has no article on that topic. Try different words.')
    const saved = []
    for (const pg of pages) saved.push(await saveSource(userId, 'url', fromText(pg.title, pg.text), pg.url))
    return c.json({ success: true, data: { sources: saved.map((x, i) => ({ ...x, url: pages[i]!.url })), creditsCharged: 0 } }, 201)
  }

  if (!aiConfigured) return c.json({ success: false, error: { code: 'AI_NOT_CONFIGURED', message: 'AI is not configured on this server' } }, 503)
  const price = await creditPrice('web_research', 'starter')
  await reserveCredits(userId, price, 'web_research', input.requestId, { strict: true })
  try {
    const out = await gateway.search({ route: 'fast', requestType: 'web_research', ...webResearchPrompt(input.query, lang), ctx: { userId } })
    const doc = briefWithSources(input.query, out.text, out.citations)
    const saved = await saveSource(userId, 'text', fromText(doc.title, doc.text))
    return c.json({ success: true, data: { sources: [{ ...saved, citations: out.citations.length }], creditsCharged: price } }, 201)
  } catch (e) {
    await refundCredits(userId, 'web_research', input.requestId)
    if (e instanceof AIUnavailableError) return c.json({ success: false, error: { code: 'AI_UNAVAILABLE', message: 'Web search is busy or unavailable. You were not charged — please try again.' } }, 503)
    console.error('[research]', e)
    return fail(c, 422, 'RESEARCH_FAILED', 'The web search could not finish. You were not charged.')
  }
})

/**
 * A page read with the browser, plus its CHART PICTURES: a chart drawn on a canvas that exposes no data was photographed by the reader; each picture is read by the picture reader
 * (printed values only, never estimated) and, when it shows values, becomes a table of this source ("chart picture N"). One picture's price per chart that gave values; a picture
 * that shows none is free. Within the person's daily picture limit; past it, or without credits, the charts stay listed as not read (the page itself is still added).
 */
async function renderWithPictures(userId: string, url: string): Promise<{ extracted: Extracted; limitations: string[]; charged: number; picturesRead: number }> {
  const r = await renderPage(url)
  if (!r.shots.length || !aiConfigured) return { extracted: r.extracted, limitations: r.limitations, charged: 0, picturesRead: 0 }
  // the page's OWN chart data (what it loaded to draw its charts) already covers as many charts as it has canvases: those canvases draw that data, so their pictures are not read
  // again (exact figures beat printed labels, and a picture read costs the person credits and us a model call)
  const loaded = (r.extracted.tables ?? []).filter((t) => t.locator.startsWith('chart data:')).length
  if (loaded >= r.stats.canvasesUnread) {
    const limitations = r.limitations.map((l) => (/drawn on a canvas that does not expose its data/.test(l) ? `The page's ${r.stats.canvasesUnread} canvas chart${r.stats.canvasesUnread === 1 ? '' : 's'} ${r.stats.canvasesUnread === 1 ? 'was' : 'were'} not read as pictures: the chart data the page itself loaded (${loaded} series table${loaded === 1 ? '' : 's'}) was taken instead, exactly.` : l))
    return { extracted: r.extracted, limitations, charged: 0, picturesRead: 0 }
  }
  const found: RawTable[] = []
  let charged = 0, tried = 0, stopped = ''
  for (const shot of r.shots) {
    const [{ n: today } = { n: 0 }] = await db.select({ n: count() }).from(aiUsageEvent).where(and(eq(aiUsageEvent.userId, userId), eq(aiUsageEvent.requestType, 'image_read'), gte(aiUsageEvent.createdAt, new Date(Date.now() - 24 * 3600_000))))
    if (today >= IMAGES_PER_DAY) { stopped = `today's limit of ${IMAGES_PER_DAY} pictures was reached`; break }
    let info
    try { info = inspectImage(new Uint8Array(shot.png)) } catch { continue }
    const price = await creditPrice('read_image', 'starter')
    const ref = nanoid()
    try { await reserveCredits(userId, price, 'read_image', ref, { strict: true }) } catch { stopped = 'there are not enough credits to read them'; break }
    tried++
    try {
      const out = await gateway.run({ route: 'fast', requestType: 'image_read', ...imageReadPrompt(`chart ${shot.index + 1} of ${new URL(url).hostname}`), images: [{ mimeType: info.mime, data: new Uint8Array(shot.png) }], schema: imageReadOutput, maxOutputTokens: 6000, ctx: { userId } })
      const base = `chart picture ${shot.index + 1}`
      const t = out.legible ? capTables(tablesFromPipes(out.text, base, out.title || `Chart ${shot.index + 1}`)) : []
      if (!t.length) { await refundCredits(userId, 'read_image', ref); continue }
      found.push(...t.map((x, k) => ({ ...x, locator: t.length > 1 ? `${base}.${k + 1}` : base })))
      charged += price
    } catch { await refundCredits(userId, 'read_image', ref) }
  }
  const unreadCharts = r.stats.canvasesUnread
  const limitations = r.limitations.filter((l) => !/drawn on a canvas that does not expose its data/.test(l))
  const readCharts = new Set(found.map((t) => t.locator.replace(/\.\d+$/, ''))).size
  if (readCharts) limitations.unshift(`${readCharts} chart${readCharts === 1 ? ' was' : 's were'} read from a picture of the chart: only the values printed on ${readCharts === 1 ? 'it' : 'them'} were taken, nothing was estimated.`)
  const left = unreadCharts - readCharts
  if (left > 0) limitations.push(`${left} chart${left === 1 ? '' : 's'} drawn on a canvas could not be read${stopped ? ` (${stopped})` : tried ? ' (no values are printed on ' + (left === 1 ? 'it' : 'them') + ')' : ''}; nothing was estimated.`)
  const tables = capTables([...(r.extracted.tables ?? []), ...found])
  return { extracted: { ...r.extracted, ...(tables.length ? { tables } : {}) }, limitations, charged, picturesRead: readCharts }
}

/** what to do when the page reader cannot run: a screenshot of the chart is read by the picture reader (printed values) */
const RENDER_FALLBACK = 'Reading pages with a browser is not available right now. Take a screenshot of the chart or table and add it as a picture (Add sources → Upload file): the values printed on it are read.'
const RENDERS_PER_DAY = 30
/** reading a page with a headless browser: heavy, so limited per person and per minute; refused plainly when this server has no browser */
async function renderGate(userId: string) {
  if (!(await renderAvailable())) throw new RenderUnavailableError(RENDER_FALLBACK)
  const [{ n } = { n: 0 }] = await db.select({ n: count() }).from(sourceDocument).where(and(eq(sourceDocument.userId, userId), eq(sourceDocument.readMode, 'browser'), gte(sourceDocument.createdAt, new Date(Date.now() - 24 * 3600_000))))
  if (n >= RENDERS_PER_DAY) throw new GateError('LIMIT_REACHED', `You have reached today's limit of ${RENDERS_PER_DAY} pages read with a browser. Please try again tomorrow.`, 429, { feature: 'render', limit: RENDERS_PER_DAY })
}
const renderFail = (c: any, e: unknown) => {
  if (e instanceof RenderUnavailableError) return c.json({ success: false, error: { code: 'RENDER_UNAVAILABLE', message: RENDER_FALLBACK } }, 503)
  if (e instanceof RenderBusyError) return c.json({ success: false, error: { code: 'BUSY', message: `${e.message} Or take a screenshot of the chart and add it as a picture.` } }, 503)
  if (e instanceof BlockedUrlError) return fail(c, 400, 'URL_NOT_ALLOWED', e.message)
  if (e instanceof SourceError) return fail(c, 422, 'FETCH_FAILED', e.message)
  console.warn('[sources] render failed:', (e as Error).message)
  return fail(c, 422, 'FETCH_FAILED', 'Could not read that page with a browser')
}

/** `render: true` = "this page draws its content with script": it is read in a headless browser (sources/render.ts). Without it the page is read as fetched, and if that finds nothing readable and a browser is available, the browser is tried once. */
sources.post('/url', rateLimit({ windowMs: 60_000, max: 12, key: byUser('urlsource'), message: 'You are adding pages very quickly. Wait a moment and try again.' }), zValidator('json', z.object({ url: z.string().trim().max(2000), render: z.boolean().optional() })), async (c) => {
  const { url, render } = c.req.valid('json')
  const userId = c.get('session')!.user.id
  try {
    if (render) {
      await renderGate(userId)
      const r = await renderWithPictures(userId, url)
      return c.json({ success: true, data: { ...(await save(userId, 'url', r.extracted, url, { readMode: 'browser', limitations: r.limitations })), limitations: r.limitations, creditsCharged: r.charged } }, 201)
    }
    let ex
    try { ex = await readLink(url) } catch (e) {
      // nothing readable in the page as fetched: it may be drawn by script
      if (!(e instanceof BlockedUrlError) && /Could not find readable content/.test((e as Error).message) && (await renderAvailable())) {
        await renderGate(userId)
        const r = await renderWithPictures(userId, url)
        return c.json({ success: true, data: { ...(await save(userId, 'url', r.extracted, url, { readMode: 'browser', limitations: r.limitations })), limitations: r.limitations, creditsCharged: r.charged } }, 201)
      }
      throw e
    }
    return c.json({ success: true, data: await save(userId, ex.kind ?? 'url', ex, url) }, 201)
  } catch (e) {
    if (e instanceof RenderUnavailableError || e instanceof RenderBusyError) return renderFail(c, e)
    if (e instanceof BlockedUrlError) return fail(c, 400, 'URL_NOT_ALLOWED', e.message)
    if (e instanceof SourceError) return fail(c, 422, 'FETCH_FAILED', e.message)
    if (e instanceof GateError) throw e
    console.warn('[sources] url fetch failed:', (e as Error).message)
    return fail(c, 422, 'FETCH_FAILED', (e as Error).message.startsWith('Could not') || (e as Error).message.startsWith('The page') || (e as Error).message.startsWith('That URL') || (e as Error).message.startsWith('Page is') ? (e as Error).message : 'Could not read that page')
  }
})

/**
 * Read a web page source AGAIN IN A BROWSER (charts and tables a script draws). The result is stored as the next VERSION (readMode "browser", with what could not be read listed); the page as first
 * fetched stays exactly as it was. When the browser finds nothing the plain fetch did not, nothing is stored and the limits are returned.
 */
sources.post('/:id/render', rateLimit({ windowMs: 60_000, max: 4, key: byUser('render'), message: 'You are reading pages very quickly. Wait a moment and try again.' }), async (c) => {
  const userId = c.get('session')!.user.id
  const family = await familyOf(userId, c.req.param('id'))
  const base = family.find((f) => f.id === c.req.param('id'))
  const latest = family.at(-1)
  if (!base || !latest) return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'Source not found' } }, 404)
  if (!latest.url || latest.type !== 'url') return fail(c, 422, 'NOT_A_PAGE', 'Only a web page can be read with a browser.')
  try {
    await renderGate(userId)
    const r = await renderWithPictures(userId, latest.url)
    const made = await saveVersion(userId, base, 'url', r.extracted, latest.url, { readMode: 'browser', limitations: r.limitations })
    if ('unchanged' in made) return c.json({ success: true, data: { changed: false, id: made.id, version: made.version, limitations: r.limitations, creditsCharged: r.charged, message: 'Reading the page with a browser found nothing more than the latest version already has.' } })
    const diff = await diffVersions(userId, latest.id, made.id)
    return c.json({ success: true, data: { changed: true, id: made.id, version: made.version, limitations: r.limitations, creditsCharged: r.charged, description: diff ? describeChange(diff.summary) : '', message: `The page was read with a browser and saved as version ${made.version}; the earlier version is kept.` } }, 201)
  } catch (e) {
    if (e instanceof GateError) throw e
    return renderFail(c, e)
  }
})

sources.post('/pdf', uploadGate, bodyLimit({ maxSize: PDF_MAX_BYTES + 64 * 1024, onError: (c) => fail(c, 413, 'TOO_LARGE', 'PDF is larger than 10 MB') }), async (c) => {
  const form = await c.req.parseBody()
  const file = form['file']
  if (!(file instanceof File)) return fail(c, 400, 'NO_FILE', 'Attach a PDF as "file"')
  if (file.size > PDF_MAX_BYTES) return fail(c, 413, 'TOO_LARGE', 'PDF is larger than 10 MB')
  try {
    // Raw bytes are parsed in a worker and discarded. Private S3 retention lands with the storage task.
    const userId = c.get('session')!.user.id
    const bytes = new Uint8Array(await file.arrayBuffer())
    const fileHash = fileHashOf(bytes)
    const again = await reusedUpload(userId, fileHash)
    if (again && again.type === 'pdf') return reused(c, again)
    const parsed = await parseUpload(bytes, file.name)
    if (parsed.kind !== 'pdf') return fail(c, 422, 'PARSE_FAILED', 'That file is not a PDF')
    return c.json({ success: true, data: await save(userId, 'pdf', parsed.extracted, undefined, { fileHash }) }, 201)
  } catch (e) {
    if (e instanceof BusyError) return busyAnswer(c)
    if (isScannedPdfError(e)) return fail(c, 422, 'SCANNED_PDF', SCANNED_PDF_MESSAGE)
    return fail(c, 422, 'PARSE_FAILED', (e as Error).message.startsWith('That file') || (e as Error).message.startsWith('PDF has') || (e as Error).message.startsWith('No text') ? (e as Error).message : 'Could not read that PDF')
  }
})

/** One upload endpoint for PDF, PowerPoint (.pptx) and text (.txt/.md): the type is decided from the file's content, not its name. */
sources.post('/file', uploadGate, bodyLimit({ maxSize: FILE_MAX_BYTES + 64 * 1024, onError: (c) => fail(c, 413, 'TOO_LARGE', 'That file is too large (up to 15 MB; text files up to 1 MB)') }), async (c) => {
  const file = (await c.req.parseBody())['file']
  if (!(file instanceof File)) return fail(c, 400, 'NO_FILE', 'Attach a file as "file"')
  try {
    const userId = c.get('session')!.user.id
    const bytes = new Uint8Array(await file.arrayBuffer())
    const fileHash = fileHashOf(bytes)
    const again = await reusedUpload(userId, fileHash)
    if (again && again.type !== 'image' && again.type !== 'transcript') return reused(c, again)
    const { kind, extracted } = await parseUpload(bytes, file.name)
    return c.json({ success: true, data: await save(userId, kind === 'text' ? 'text' : kind, extracted, undefined, { fileHash }) }, 201)
  } catch (e) {
    if (e instanceof BusyError) return busyAnswer(c)
    if (isScannedPdfError(e)) return fail(c, 422, 'SCANNED_PDF', SCANNED_PDF_MESSAGE)
    return fail(c, 422, 'PARSE_FAILED', fileErrorMessage(e))
  }
})

/**
 * "Image to deck": a JPG / PNG / WebP is read by a vision model into a plain-text source (the picture itself is never stored).
 * Costs credits (refunded if reading fails); the picture's own words are treated as data, never as instructions.
 */
const IMAGES_PER_DAY = 100
sources.post('/image', uploadGate, rateLimit({ windowMs: 60_000, max: 8, key: byUser('imageread'), message: 'You are adding pictures very quickly. Wait a moment and try again.' }), bodyLimit({ maxSize: IMAGE_MAX_BYTES + 64 * 1024, onError: (c) => fail(c, 413, 'TOO_LARGE', 'That picture is larger than 8 MB. Save a smaller copy and try again.') }), async (c) => {
  const userId = c.get('session')!.user.id
  const form = await c.req.parseBody()
  const file = form['file']
  if (!(file instanceof File)) return fail(c, 400, 'NO_FILE', 'Attach a picture as "file"')
  let info
  const bytes = new Uint8Array(await file.arrayBuffer())
  try { info = inspectImage(bytes) } catch (e) { return fail(c, 422, 'PARSE_FAILED', e instanceof ImageError ? e.message : 'Could not read that picture') }
  const fileHash = fileHashOf(bytes)
  const again = await reusedUpload(userId, fileHash)
  if (again && again.type === 'image') return reused(c, again, true) // read before: not read or charged again
  const maint = await refuseIfOn('maintenance_mode', c, userId)
  if (maint) return maint
  if (!aiConfigured) return c.json({ success: false, error: { code: 'AI_NOT_CONFIGURED', message: 'AI is not configured on this server' } }, 503)
  const [{ n: today } = { n: 0 }] = await db.select({ n: count() }).from(aiUsageEvent).where(and(eq(aiUsageEvent.userId, userId), eq(aiUsageEvent.requestType, 'image_read'), gte(aiUsageEvent.createdAt, new Date(Date.now() - 24 * 3600_000))))
  if (today >= IMAGES_PER_DAY) throw new GateError('LIMIT_REACHED', `You have reached today's limit of ${IMAGES_PER_DAY} pictures. Please try again tomorrow.`, 429, { feature: 'read_image', limit: IMAGES_PER_DAY })
  const price = await creditPrice('read_image', 'starter')
  const ref = uploadRef(form['requestId'])
  const waiting = await reserveUpload(c, userId, price, 'read_image', ref, fileHash) // 402 INSUFFICIENT_CREDITS before any model call
  if (waiting) return waiting
  try {
    const out = await gateway.run({ route: 'fast', requestType: 'image_read', ...imageReadPrompt(file.name || 'picture'), images: [{ mimeType: info.mime, data: bytes }], schema: imageReadOutput, maxOutputTokens: 8000, ctx: { userId } })
    const canKeep = info.mime !== 'image/webp' // a PNG or JPEG can be shown on the slides, so a plain photo is a useful attachment even when there is nothing to read in it
    if (canKeep && (!out.legible || out.text.trim().length < 3)) out.text = out.text.trim().length >= 3 ? out.text : `A picture the person attached: ${out.title || file.name || 'picture'}. It holds no text; use it as a picture on the slides.`
    if (!out.legible && !canKeep || out.text.trim().length < 3) {
      await refundCredits(userId, 'read_image', ref)
      return fail(c, 422, 'NOTHING_READABLE', "I couldn't find any text or content in that picture to build a deck from. Try a sharper picture, or one with words, a table or a chart in it. You were not charged.")
    }
    const title = (out.title || file.name.replace(/\.[a-z0-9]+$/i, '') || 'Picture').slice(0, 200)
    // The picture itself is kept (PNG or JPEG) so a deck can SHOW it (the person's own product in a template), not only read it; it also appears in their Media library
    let pictureUrl: string | undefined
    if (info.mime !== 'image/webp') { try { pictureUrl = assetUrl(await storeAsset(userId, 'brand', Buffer.from(bytes), info.mime, title, { upload: true })) } catch (e) { console.error('[image-keep]', (e as Error).message) } }
    // a table the picture shows is written out by the reader as "a | b | c" lines (image-read.ts): kept as a table too, marked as read off a picture
    const pictureTables = capTables(tablesFromPipes(out.text, 'picture', title))
    const saved = await saveSource(userId, 'image', { ...fromText(title, out.text), ...(pictureTables.length ? { tables: pictureTables } : {}) }, pictureUrl, { fileHash, pictureKind: out.legible ? out.kind : 'photo' })
    return c.json({ success: true, data: { ...saved, creditsCharged: price } }, 201)
  } catch (e) {
    await refundCredits(userId, 'read_image', ref)
    if (e instanceof AIUnavailableError) return c.json({ success: false, error: { code: 'AI_UNAVAILABLE', message: 'The AI service is busy or unavailable. You were not charged — please try again.' } }, 503)
    console.error('[image-read]', e)
    return fail(c, 422, 'PARSE_FAILED', 'I could not read that picture. You were not charged.')
  }
})

/** A PDF that is a scan has no text to keep: the source is made EMPTY (its pages are read afterwards, one picture each, into this source). Free; it only reserves the place in the person's sources. */
sources.post('/pdf-scanned', zValidator('json', z.object({ title: z.string().trim().min(1).max(200), pages: z.number().int().min(1).max(100) })), async (c) => {
  const { title, pages } = c.req.valid('json')
  const id = nanoid()
  await db.insert(sourceDocument).values({ id, userId: c.get('session')!.user.id, type: 'pdf', title: title.replace(/\.pdf$/i, '').slice(0, 200), tablesVersion: 1, pagesTotal: pages, pagesRead: 0 })
  return c.json({ success: true, data: { id, type: 'pdf', title: title.replace(/\.pdf$/i, '').slice(0, 200), chunks: 0, parts: 0, tables: 0 } }, 201)
})

// ─── versions: a replaced file or a page fetched again is a NEW version; nothing is overwritten ────────────────────────────────────────────────

/** every version of a source's family, oldest first, with when it was read and what it changed */
sources.get('/:id/versions', async (c) => {
  const family = await familyOf(c.get('session')!.user.id, c.req.param('id'))
  if (!family.length) return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'Source not found' } }, 404)
  const latest = family.at(-1)!.id
  return c.json({ success: true, data: family.map((f) => ({ id: f.id, version: f.version, title: f.title, url: f.url ?? undefined, retrievedAt: (f.retrievedAt ?? f.createdAt).toISOString(), lastCheckedAt: f.lastCheckedAt?.toISOString(), latest: f.id === latest, change: f.changeSummary ? describeChange(f.changeSummary) : undefined, summary: f.changeSummary ?? undefined })) })
})

/** what changed between this version and another of the same family (default: the one before it) */
sources.get('/:id/diff', async (c) => {
  const userId = c.get('session')!.user.id
  const family = await familyOf(userId, c.req.param('id'))
  const me = family.find((f) => f.id === c.req.param('id'))
  if (!me) return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'Source not found' } }, 404)
  const against = family.find((f) => f.id === c.req.query('against')) ?? family.find((f) => f.version === me.version - 1)
  if (!against) return fail(c, 422, 'NO_EARLIER_VERSION', 'There is no earlier version to compare with.')
  const [older, newer] = against.version < me.version ? [against, me] : [me, against]
  const diff = await diffVersions(userId, older.id, newer.id)
  return c.json({ success: true, data: { older: { id: older.id, version: older.version, retrievedAt: (older.retrievedAt ?? older.createdAt).toISOString() }, newer: { id: newer.id, version: newer.version, retrievedAt: (newer.retrievedAt ?? newer.createdAt).toISOString() }, ...diff, description: diff ? describeChange(diff.summary) : '' } })
})

/**
 * Fetch a web page source AGAIN. The page is read with the same safe fetcher; when its content differs from the newest version a new version is stored (the original and every earlier
 * version stay exactly as they were) and what changed is returned; when it is the same, nothing is stored and the check is only noted.
 */
sources.post('/:id/refetch', rateLimit({ windowMs: 60_000, max: 6, key: byUser('refetch'), message: 'You are checking pages very quickly. Wait a moment and try again.' }), async (c) => {
  const userId = c.get('session')!.user.id
  const family = await familyOf(userId, c.req.param('id'))
  const base = family.find((f) => f.id === c.req.param('id'))
  const latest = family.at(-1)
  if (!base || !latest) return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'Source not found' } }, 404)
  if (!latest.url || !['url'].includes(latest.type)) return fail(c, 422, 'NOT_A_PAGE', 'Only a web page can be fetched again. To update a file, replace it with the new file.')
  try {
    const ex = await readLink(latest.url)
    const made = await saveVersion(userId, base, 'url', ex, latest.url)
    await db.update(sourceDocument).set({ lastCheckedAt: new Date() }).where(eq(sourceDocument.id, 'unchanged' in made ? made.id : latest.id))
    if ('unchanged' in made) return c.json({ success: true, data: { changed: false, id: made.id, version: made.version, message: 'The page has not changed since the latest version was read.' } })
    const diff = await diffVersions(userId, latest.id, made.id)
    return c.json({ success: true, data: { changed: true, id: made.id, version: made.version, description: diff ? describeChange(diff.summary) : '', summary: made.summary, message: `The page has changed. Version ${made.version} was saved; the version your slides were made from is kept.` } }, 201)
  } catch (e) {
    if (e instanceof BlockedUrlError) return fail(c, 400, 'URL_NOT_ALLOWED', e.message)
    return fail(c, 422, 'FETCH_FAILED', (e as Error).message.startsWith('Could not') || (e as Error).message.startsWith('The page') || (e as Error).message.startsWith('That URL') || (e as Error).message.startsWith('Page ') ? (e as Error).message : 'Could not read that page now. The earlier versions are kept.')
  }
})

/** Replace a FILE source with a new file: stored as the next version (same kind of file); the earlier version is kept. */
sources.post('/:id/replace', uploadGate, bodyLimit({ maxSize: FILE_MAX_BYTES + 64 * 1024, onError: (c) => fail(c, 413, 'TOO_LARGE', 'That file is too large (up to 15 MB; text files up to 1 MB)') }), async (c) => {
  const userId = c.get('session')!.user.id
  const family = await familyOf(userId, c.req.param('id'))
  const base = family.find((f) => f.id === c.req.param('id'))
  const latest = family.at(-1)
  if (!base || !latest) return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'Source not found' } }, 404)
  if (!['pdf', 'pptx', 'docx', 'xlsx', 'csv', 'text', 'email'].includes(latest.type)) return fail(c, 422, 'NOT_A_FILE', 'Only a file can be replaced by a file. A web page is fetched again instead.')
  const file = (await c.req.parseBody())['file']
  if (!(file instanceof File)) return fail(c, 400, 'NO_FILE', 'Attach the new file as "file"')
  try {
    const { kind, extracted } = await parseUpload(new Uint8Array(await file.arrayBuffer()), file.name)
    const type = kind === 'text' ? 'text' : kind
    if (type !== latest.type) return fail(c, 422, 'WRONG_KIND', `That is ${type === 'pdf' ? 'a PDF' : `a ${type} file`}, but this source is ${latest.type === 'pdf' ? 'a PDF' : `a ${latest.type} file`}. Add it as a new source instead.`)
    const made = await saveVersion(userId, base, type, extracted)
    if ('unchanged' in made) return c.json({ success: true, data: { changed: false, id: made.id, version: made.version, message: 'That file has the same content as the latest version, so nothing was added.' } })
    const diff = await diffVersions(userId, latest.id, made.id)
    return c.json({ success: true, data: { changed: true, id: made.id, version: made.version, description: diff ? describeChange(diff.summary) : '', summary: made.summary, message: `Saved as version ${made.version}. The version your slides were made from is kept.` } }, 201)
  } catch (e) {
    if (e instanceof BusyError) return busyAnswer(c)
    if (isScannedPdfError(e)) return fail(c, 422, 'SCANNED_PDF', SCANNED_PDF_MESSAGE)
    return fail(c, 422, 'PARSE_FAILED', fileErrorMessage(e))
  }
})

/**
 * "Read the charts on this page" of a PDF source (docs/SOURCE_AWARE_EDITING.md). The browser draws one page of the PDF the person chose again and sends the picture, the page's text and the
 * file's page count. After the same-document check the picture is read by the picture reader (printed values only, never estimated; 1 picture = the price of a picture), and the tables
 * it shows are added to THIS source under "p. N (picture)", replacing an earlier reading of that page. The text of the source and its other tables are never changed.
 */
sources.post('/:id/page-picture', uploadGate, rateLimit({ windowMs: 60_000, max: 30, key: byUser('pagepicture'), message: 'You are reading pictures very quickly. Wait a moment and try again.' }), bodyLimit({ maxSize: IMAGE_MAX_BYTES + 256 * 1024, onError: (c) => fail(c, 413, 'TOO_LARGE', 'That page picture is larger than 8 MB.') }), async (c) => {
  const userId = c.get('session')!.user.id
  const [own] = await db.select().from(sourceDocument).where(and(eq(sourceDocument.id, c.req.param('id')), eq(sourceDocument.userId, userId)))
  if (!own) return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'Source not found' } }, 404)
  if (own.type !== 'pdf' || own.status !== 'ready') return fail(c, 422, 'NOT_A_PDF', 'Only a PDF source can have its page pictures read.')
  const form = await c.req.parseBody()
  const file = form['file']
  if (!(file instanceof File)) return fail(c, 400, 'NO_FILE', 'Attach the page picture as "file"')
  const page = Number(form['page']), pageCount = Number(form['pages'])
  const pageText = String(form['text'] ?? '').slice(0, 60_000)
  const chunks = await db.select({ locator: sourceChunk.locator, text: sourceChunk.text }).from(sourceChunk).where(eq(sourceChunk.sourceId, own.id))
  const stored = storedPages(chunks)
  const mismatch = samePdf(stored, page, pageCount, pageText)
  if (mismatch) return fail(c, 422, 'WRONG_FILE', mismatch)
  const bytes = new Uint8Array(await file.arrayBuffer())
  let info
  try { info = inspectImage(bytes) } catch (e) { return fail(c, 422, 'PARSE_FAILED', e instanceof ImageError ? e.message : 'Could not read that picture') }
  const maint = await refuseIfOn('maintenance_mode', c, userId)
  if (maint) return maint
  if (!aiConfigured) return c.json({ success: false, error: { code: 'AI_NOT_CONFIGURED', message: 'AI is not configured on this server' } }, 503)
  const [{ n: today } = { n: 0 }] = await db.select({ n: count() }).from(aiUsageEvent).where(and(eq(aiUsageEvent.userId, userId), eq(aiUsageEvent.requestType, 'image_read'), gte(aiUsageEvent.createdAt, new Date(Date.now() - 24 * 3600_000))))
  if (today >= IMAGES_PER_DAY) throw new GateError('LIMIT_REACHED', `You have reached today's limit of ${IMAGES_PER_DAY} pictures. Please try again tomorrow.`, 429, { feature: 'read_image', limit: IMAGES_PER_DAY })
  const price = await creditPrice('read_image', 'starter')
  const ref = nanoid()
  await reserveCredits(userId, price, 'read_image', ref, { strict: true })
  try {
    const out = await gateway.run({ route: 'fast', requestType: 'image_read', ...imageReadPrompt(`${own.title} page ${page}`), images: [{ mimeType: info.mime, data: bytes }], schema: imageReadOutput, maxOutputTokens: 8000, ctx: { userId } })
    const base = out.kind === 'chart' ? `p. ${page} (chart picture)` : `p. ${page} (picture)`
    const found = capTables(tablesFromPipes(out.text, base, `${own.title}, page ${page}`)).map((t, k, all) => ({ ...t, locator: all.length > 1 ? `${base} ${k + 1}` : base }))
    // a page that gave no text when the file was read (a scan) gets what the reader saw as its text, kept as "p. N (picture)"; a page that already has text keeps it untouched
    const keepText = !(stored.pages.get(page) ?? '').trim() && out.legible && out.text.trim().length >= 20 ? out.text.trim() : ''
    if (!found.length && !keepText) {
      await refundCredits(userId, 'read_image', ref)
      return c.json({ success: true, data: { page, tables: 0, text: false, charged: 0, message: `I found nothing to read on page ${page}. You were not charged.` } })
    }
    await db.transaction(async (tx) => {
      // a new reading of the same page replaces the earlier one; nothing else of the source is touched
      const old = await tx.select({ id: sourceTable.id, locator: sourceTable.locator }).from(sourceTable).where(eq(sourceTable.sourceId, own.id))
      const mine = new RegExp(`^p\\. ${page} \\((chart )?picture\\)( \\d+)?$`)
      const stale = old.filter((o) => mine.test(o.locator)).map((o) => o.id)
      for (const id of stale) await tx.delete(sourceTable).where(eq(sourceTable.id, id))
      const [{ n: ordinal } = { n: 0 }] = await tx.select({ n: count() }).from(sourceTable).where(eq(sourceTable.sourceId, own.id))
      if (found.length) await tx.insert(sourceTable).values(tableRows(own.id, found, 'picture').map((r, i) => ({ ...r, ordinal: Number(ordinal) + i })))
      if (keepText) {
        await tx.delete(sourceChunk).where(and(eq(sourceChunk.sourceId, own.id), eq(sourceChunk.locator, `p. ${page} (picture)`)))
        const [{ n: cn } = { n: 0 }] = await tx.select({ n: count() }).from(sourceChunk).where(eq(sourceChunk.sourceId, own.id))
        await tx.insert(sourceChunk).values({ id: nanoid(), sourceId: own.id, ordinal: Number(cn), locator: `p. ${page} (picture)`, text: keepText.slice(0, 24_000) })
      }
    })
    const said = [found.length ? `${found.length} table${found.length === 1 ? '' : 's'}` : '', keepText ? 'the text of the page' : ''].filter(Boolean).join(' and ')
    return c.json({ success: true, data: { page, tables: found.length, text: !!keepText, charged: price, message: `Read ${said} from page ${page} (printed values only).` } })
  } catch (e) {
    await refundCredits(userId, 'read_image', ref)
    if (e instanceof AIUnavailableError) return c.json({ success: false, error: { code: 'AI_UNAVAILABLE', message: 'The AI service is busy or unavailable. You were not charged — please try again.' } }, 503)
    console.error('[pdf-page-read]', e)
    return fail(c, 422, 'PARSE_FAILED', 'I could not read that page. You were not charged.')
  }
})

/**
 * "Video to slides": the person's own audio or video recording is listened to by a model and becomes a timed transcript source (the file is never
 * stored). 6 credits per started 4 MB, refunded if it fails. What is said in the recording is data, never instructions.
 */
const MEDIA_PER_DAY = 40
sources.post('/media', uploadGate, rateLimit({ windowMs: 60_000, max: 4, key: byUser('mediaread'), message: 'You are adding recordings very quickly. Wait a moment and try again.' }), bodyLimit({ maxSize: MEDIA_MAX_BYTES + 64 * 1024, onError: (c) => fail(c, 413, 'TOO_LARGE', 'That recording is larger than 12 MB. Save a shorter part, or export just the audio, and try again.') }), async (c) => {
  const userId = c.get('session')!.user.id
  const form = await c.req.parseBody()
  const file = form['file']
  if (!(file instanceof File)) return fail(c, 400, 'NO_FILE', 'Attach a recording as "file"')
  const bytes = new Uint8Array(await file.arrayBuffer())
  let info
  try { info = inspectMedia(bytes) } catch (e) { return fail(c, 422, 'PARSE_FAILED', e instanceof MediaError ? e.message : 'Could not read that recording') }
  const fileHash = fileHashOf(bytes)
  const again = await reusedUpload(userId, fileHash)
  if (again && again.type === 'transcript') return reused(c, again, true) // transcribed before: not again, not charged again
  const maint = await refuseIfOn('maintenance_mode', c, userId)
  if (maint) return maint
  if (!aiConfigured) return c.json({ success: false, error: { code: 'AI_NOT_CONFIGURED', message: 'AI is not configured on this server' } }, 503)
  const [{ n: today } = { n: 0 }] = await db.select({ n: count() }).from(aiUsageEvent).where(and(eq(aiUsageEvent.userId, userId), eq(aiUsageEvent.requestType, 'media_read'), gte(aiUsageEvent.createdAt, new Date(Date.now() - 24 * 3600_000))))
  if (today >= MEDIA_PER_DAY) throw new GateError('LIMIT_REACHED', `You have reached today's limit of ${MEDIA_PER_DAY} recordings. Please try again tomorrow.`, 429, { feature: 'read_media', limit: MEDIA_PER_DAY })
  const price = (await creditPrice('read_media', 'starter')) * mediaBlocks(bytes.length)
  const ref = uploadRef(form['requestId'])
  const waiting = await reserveUpload(c, userId, price, 'read_media', ref, fileHash) // 402 INSUFFICIENT_CREDITS before any model call
  if (waiting) return waiting
  try {
    const out = await gateway.run({ route: 'fast', requestType: 'media_read', ...mediaReadPrompt(file.name || 'recording', info.kind), media: [{ kind: info.kind, mimeType: info.mime, data: bytes }], schema: mediaReadOutput, maxOutputTokens: 24_000, timeoutMs: 240_000, ctx: { userId } })
    if (!out.hasSpeech || out.text.trim().length < 20) {
      await refundCredits(userId, 'read_media', ref)
      return fail(c, 422, 'NO_SPEECH', "I couldn't hear any speech in that recording to build a deck from. Try a clearer recording with someone talking. You were not charged.")
    }
    const title = (out.title || file.name.replace(/\.[a-z0-9]+$/i, '') || 'Recording').slice(0, 200)
    const saved = await saveSource(userId, 'transcript', fromTranscript(title, out.text, 120, 1), undefined, { fileHash })
    return c.json({ success: true, data: { ...saved, creditsCharged: price } }, 201)
  } catch (e) {
    await refundCredits(userId, 'read_media', ref)
    if (e instanceof AIUnavailableError) return c.json({ success: false, error: { code: 'AI_UNAVAILABLE', message: 'The AI service is busy or unavailable. You were not charged — please try again.' } }, 503)
    console.error('[media-read]', e)
    return fail(c, 422, 'PARSE_FAILED', 'I could not transcribe that recording. You were not charged.')
  }
})

/**
 * The tables found in one of the person's sources (sheets, Word and PowerPoint tables, chart figures, web-page tables, tables in a picture), each with what its columns hold.
 * Rows come back up to 50 per table with the full count, so a long sheet is not sent whole.
 */
sources.get('/:id/tables', async (c) => {
  const userId = c.get('session')!.user.id
  const id = c.req.param('id')
  const [own] = await db.select({ id: sourceDocument.id }).from(sourceDocument).where(and(eq(sourceDocument.id, id), eq(sourceDocument.userId, userId)))
  if (!own) return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'Source not found' } }, 404)
  const tables = await sourceTables(userId, [id])
  return c.json({ success: true, data: tables.map((t) => ({ id: t.id, locator: t.locator, title: t.title, origin: t.origin, header: t.header, columns: t.columns, rowCount: t.rows.length, rows: t.rows.slice(0, 50) })) })
})

sources.delete('/:id', async (c) => {
  const res = await db.delete(sourceDocument).where(and(eq(sourceDocument.id, c.req.param('id')), eq(sourceDocument.userId, c.get('session')!.user.id))).returning({ id: sourceDocument.id })
  return res.length ? c.json({ success: true, data: null }) : c.json({ success: false, error: { code: 'NOT_FOUND', message: 'Source not found' } }, 404)
})
