import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { AIUnavailableError } from '@prompttoppt/ai'
import { aiConfigured, gateway } from '../ai/gateway.ts'
import { zValidator } from '../lib/validate.ts'
import type { AppEnv } from '../middleware/session.ts'
import { busyAnswer, uploadGate } from '../middleware/upload-gate.ts'
import { BusyError, parseUpload } from '../sources/parse-pool.ts'
import { isScannedPdfError } from '../sources/extract.ts'
import { SOURCE_MAX_BYTES } from '@prompttoppt/validation/source-limits'
import { attachLimit, dailyAttachLimit, storeAttachment } from './drafts.ts'
import { fileErrorMessage } from './sources.ts'
import { freeToolBurst, freeToolGuard } from '../free-tools/limits.ts'
import { refundTool, reserveTool, visitorDay, visitorsOnly } from '../free-tools/charge.ts'
import { slidesFromFile } from '../free-tools/slides.ts'
import { NOTES_BLOCK, WORDS_PER_MINUTE, notesMaxTokens, slidesWithNotes, speakerNotesInput, speakerNotesOutput, speakerNotesPrompt, speakingSeconds } from '../free-tools/speaker-notes.ts'
import { topicIdeasInput, topicIdeasOutput, topicIdeasPrompt } from '../free-tools/topic-ideas.ts'
import { pptSummaryInput, pptSummaryOutput, pptSummaryPrompt, slidesToRead } from '../free-tools/ppt-summary.ts'

/**
 * The text AI free tools (mounted at /api/v1/free-tools next to routes/free-tools.ts): speaker notes, topic ideas and the PPT summary, plus the file step they share
 * (read-slides: a .pptx or a PDF of slides → the text of each slide, no AI). Each AI route checks its input before anything counts; a visitor then passes the tool's
 * own daily allowance and the free tools' shared limits (free-tools/limits.ts); a signed-in person pays credits instead (free-tools/charge.ts), refunded when the
 * model gives nothing usable. Output is Zod-checked by the gateway. Nothing the visitor wrote is logged.
 */
export const freeAiTools = new Hono<AppEnv>()

type Fail = 400 | 413 | 422 | 503
const fail = (c: any, status: Fail, code: string, message: string) => c.json({ success: false, error: { code, message } }, status)
const unavailable = (c: any) => fail(c, 503, 'AI_UNAVAILABLE', 'The AI service is busy right now. Please try again in a moment.')

/** the largest file read-slides takes: the PowerPoint reader's own limit (a PDF keeps its smaller one, checked by the reader) */
export const READ_SLIDES_MAX_BYTES = SOURCE_MAX_BYTES.pptx
const tooBig = `That file is larger than ${READ_SLIDES_MAX_BYTES / 1024 / 1024} MB (PDFs up to ${SOURCE_MAX_BYTES.pdf / 1024 / 1024} MB). Save a copy with smaller pictures and try again.`

/**
 * A .pptx or a PDF of slides → the text of each slide (a PowerPoint's own speaker notes are counted, not returned). No AI. The read file is also kept for an hour
 * (like every free tool's hand-off) so "Make a shorter deck" can give it to the editor without a second upload.
 */
freeAiTools.post(
  '/read-slides',
  uploadGate, attachLimit, dailyAttachLimit,
  bodyLimit({ maxSize: READ_SLIDES_MAX_BYTES + 64 * 1024, onError: (c) => fail(c, 413, 'TOO_LARGE', tooBig) }),
  async (c) => {
    const file = (await c.req.parseBody())['file']
    if (!(file instanceof File)) return fail(c, 400, 'NO_FILE', 'Attach a PowerPoint (.pptx) or PDF file as "file"')
    if (file.size > READ_SLIDES_MAX_BYTES) return fail(c, 413, 'TOO_LARGE', tooBig)
    let parsed
    try {
      parsed = await parseUpload(new Uint8Array(await file.arrayBuffer()), file.name)
    } catch (e) {
      if (e instanceof BusyError) return busyAnswer(c)
      if (isScannedPdfError(e)) return fail(c, 422, 'SCANNED_PDF', 'This PDF has no text to read: its pages are pictures (a scan, or slides saved as images). Upload the .pptx instead, or paste the text of your slides.')
      return fail(c, 422, 'PARSE_FAILED', fileErrorMessage(e))
    }
    if (parsed.kind !== 'pptx' && parsed.kind !== 'pdf') return fail(c, 422, 'NOT_SLIDES', 'Choose a PowerPoint file (.pptx) or a PDF of your slides.')
    const { slides, withNotes } = slidesFromFile(parsed.kind, parsed.extracted)
    if (slides.length === 0) return fail(c, 422, 'NO_TEXT', 'No text was found on these slides (they may be pictures only). Paste the text of your slides instead.')
    const stored = await storeAttachment(parsed.kind, parsed.extracted)
    return c.json({ success: true, data: { title: parsed.extracted.title, kind: parsed.kind, slides, withNotes, attachmentId: stored.id } })
  },
)

/** Speaker notes for up to 30 slides. Signed in: credits per started 10 slides. The slides with their notes are kept for an hour for "Make a designed deck". */
freeAiTools.post(
  '/speaker-notes',
  freeToolBurst,
  zValidator('json', speakerNotesInput),
  visitorsOnly(visitorDay('notes', 'speaker notes')), visitorsOnly(freeToolGuard), visitorsOnly(dailyAttachLimit),
  async (c) => {
    if (!aiConfigured) return unavailable(c)
    const i = c.req.valid('json')
    const userId = c.get('session')?.user.id
    const charge = userId ? await reserveTool(userId, 'speaker_notes', Math.ceil(i.slides.length / NOTES_BLOCK)) : null // 402 before any model call
    try {
      const out = await gateway.run({
        route: 'fast', requestType: userId ? 'speaker_notes' : 'free_speaker_notes', ...speakerNotesPrompt(i), schema: speakerNotesOutput(i.slides.map((s) => s.n)),
        maxOutputTokens: notesMaxTokens(i.slides.length, i.length), thinkingBudget: 0, ctx: userId ? { userId } : {},
      })
      const notes = out.notes.map((n) => ({ slide: n.slide, text: n.text, seconds: speakingSeconds(n.text) }))
      const stored = await storeAttachment('text', { title: i.title || 'Presentation', parts: slidesWithNotes(i.slides, out.notes) })
      return c.json({ success: true, data: { notes, totalSeconds: notes.reduce((t, n) => t + n.seconds, 0), wordsPerMinute: WORDS_PER_MINUTE, credits: charge?.credits ?? 0, attachmentId: stored.id } })
    } catch (e) {
      await refundTool(charge)
      if (e instanceof AIUnavailableError) return unavailable(c)
      throw e
    }
  },
)

/** 20 topic ideas for a subject and an audience. "More ideas" sends the titles on screen as `avoid`. */
freeAiTools.post(
  '/topic-ideas',
  freeToolBurst,
  zValidator('json', topicIdeasInput),
  visitorsOnly(visitorDay('topics', 'topic ideas')), visitorsOnly(freeToolGuard),
  async (c) => {
    if (!aiConfigured) return unavailable(c)
    const i = c.req.valid('json')
    const userId = c.get('session')?.user.id
    const charge = userId ? await reserveTool(userId, 'topic_ideas') : null
    try {
      const out = await gateway.run({
        route: 'fast', requestType: userId ? 'topic_ideas' : 'free_topics', ...topicIdeasPrompt(i), schema: topicIdeasOutput(i.avoid),
        maxOutputTokens: 3000, thinkingBudget: 0, ctx: userId ? { userId } : {},
      })
      return c.json({ success: true, data: { ...out, credits: charge?.credits ?? 0 } })
    } catch (e) {
      await refundTool(charge)
      if (e instanceof AIUnavailableError) return unavailable(c)
      throw e
    }
  },
)

/** Key points, a one-paragraph summary and one line per slide, from the slides read-slides returned (the first 60 slides / 30,000 characters are read). */
freeAiTools.post(
  '/ppt-summary',
  freeToolBurst,
  zValidator('json', pptSummaryInput),
  visitorsOnly(visitorDay('summary', 'summaries')), visitorsOnly(freeToolGuard),
  async (c) => {
    if (!aiConfigured) return unavailable(c)
    const i = c.req.valid('json')
    const userId = c.get('session')?.user.id
    const { read, truncated: cut } = slidesToRead(i.slides)
    const total = Math.max(i.total ?? 0, i.slides.length)
    const truncated = cut || total > read.length
    const charge = userId ? await reserveTool(userId, 'ppt_summary') : null
    try {
      const out = await gateway.run({
        route: 'fast', requestType: userId ? 'ppt_summary' : 'free_ppt_summary', ...pptSummaryPrompt({ slides: read, title: i.title, language: i.language }),
        schema: pptSummaryOutput(read.map((s) => s.n)), maxOutputTokens: 2400 + read.length * 45, thinkingBudget: 0, ctx: userId ? { userId } : {},
      })
      return c.json({ success: true, data: { ...out, slidesRead: read.length, slidesTotal: total, truncated, credits: charge?.credits ?? 0 } })
    } catch (e) {
      await refundTool(charge)
      if (e instanceof AIUnavailableError) return unavailable(c)
      throw e
    }
  },
)
