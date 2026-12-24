import { Hono } from 'hono'
import { nanoid } from 'nanoid'
import { zValidator } from '../lib/validate.ts'
import { and, eq, isNull } from 'drizzle-orm'
import { z } from 'zod'
import { exportFormatSchema } from '@prompttoppt/validation'
import { assertExport, getEntitlements } from '../billing/entitlements.ts'
import { db } from '../db/index.ts'
import { exportEvent, presentation } from '../db/schema.ts'
import { exportPptx } from '../export/export-deck.ts'
import { refuseIfOff } from '../flags/flags.ts'
import { rateLimit } from '../middleware/rate-limit.ts'
import { requireAuth, type AppEnv } from '../middleware/session.ts'

export const exportsRoute = new Hono<AppEnv>()
exportsRoute.use('*', requireAuth)

/**
 * The plan gate lives here for every format. PPTX is built on the server and streamed back. PDF / PNG / JPG / HTML are rendered
 * in the browser (that is where the fonts and the slide renderer are) — the server only authorises them, so the answer is
 * `{ mode: 'client' }` and the same plan check still applies.
 */
exportsRoute.post('/', rateLimit({ windowMs: 60_000, max: 20, key: (c) => `export:${(c.get('session') as { user: { id: string } }).user.id}` }), zValidator('json', z.object({ presentationId: z.string().max(64), format: exportFormatSchema, /** only these slides ("this slide", "1-3, 5"), in deck order; absent = the whole deck */ slideIds: z.array(z.string().min(1).max(64)).min(1).max(500).optional() })), async (c) => {
  const userId = c.get('session')!.user.id
  const { presentationId, format, slideIds } = c.req.valid('json')
  const off = await refuseIfOff('exports', c, userId)
  if (off) return off
  const ent = await getEntitlements(userId)
  assertExport(ent, format)

  const [p] = await db.select().from(presentation).where(and(eq(presentation.id, presentationId), eq(presentation.userId, userId), isNull(presentation.deletedAt)))
  if (!p) return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'Presentation not found' } }, 404)
  if (format !== 'pptx') {
    const eventId = nanoid()
    await db.insert(exportEvent).values({ id: eventId, userId, presentationId, format, mode: 'client' })
    return c.json({ success: true, data: { mode: 'client', format, title: p.title, eventId } })
  }
  const r = await exportPptx(p, userId, slideIds)
  return r.ok ? c.body(r.file, 200, r.headers) : c.json({ success: false, error: { code: r.code, message: r.message } }, r.status)
})

/** Browser-rendered formats report how they went (owner "Exports" section). Only the event's owner can update it, and only once. */
exportsRoute.patch('/events/:id', zValidator('json', z.object({ ok: z.boolean(), durationMs: z.number().int().min(0).max(3_600_000).optional(), bytes: z.number().int().min(0).optional(), slideCount: z.number().int().min(0).max(500).optional(), error: z.string().max(300).optional() })), async (c) => {
  const b = c.req.valid('json')
  const r = await db.update(exportEvent).set({ status: b.ok ? 'success' : 'failed', durationMs: b.durationMs ?? null, bytes: b.bytes ?? null, slideCount: b.slideCount ?? null, error: b.ok ? null : (b.error ?? 'failed') }).where(and(eq(exportEvent.id, c.req.param('id')), eq(exportEvent.userId, c.get('session')!.user.id), eq(exportEvent.status, 'started'))).returning({ id: exportEvent.id })
  return c.json({ success: true, data: { updated: r.length === 1 } })
})
