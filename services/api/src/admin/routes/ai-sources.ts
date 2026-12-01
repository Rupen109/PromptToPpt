import { Hono } from 'hono'
import { aiSourcesView } from '../ai-sources.ts'
import { invalidateCatalog } from '../../ai/registry-db.ts'
import { configuredSources, loadSources, refuse, saveSources, sourcesBody, activeOrder } from '../../ai/sources.ts'
import { env } from '../../env.ts'
import { audit, ipOf } from '../../lib/audit.ts'
import { zValidator } from '../../lib/validate.ts'
import { rateLimit } from '../../middleware/rate-limit.ts'
import type { AppEnv } from '../../middleware/session.ts'

/**
 * Owner section: AI sources (which door Gemini is reached through, and in what order). Mounted by routes/admin.ts under /api/v1/admin/ai-sources; sign-in, the admin role, the audit
 * trail and the rate limit are applied there. The choice is stored; the keys never are, and never appear in an answer.
 */
export const aiSourcesRoutes = new Hono<AppEnv>()

aiSourcesRoutes.get('/', async (c) => c.json({ success: true, data: await aiSourcesView() }))

aiSourcesRoutes.put('/', rateLimit({ windowMs: 60_000, max: 20, message: 'Too many changes. Please wait a moment.', key: (c) => `ai-sources:${(c.get('session') as { user: { id: string } }).user.id}` }), zValidator('json', sourcesBody), async (c) => {
  if (env.AI_PROVIDER !== 'gemini') return c.json({ success: false, error: { code: 'NOT_SWITCHABLE', message: `This server runs AI_PROVIDER=${env.AI_PROVIDER}, which has no sources to switch between.` } }, 409)
  const body = c.req.valid('json')
  const before = await loadSources()
  const no = refuse(body, before, configuredSources(), env.APP_ENV === 'production')
  if (no) return c.json({ success: false, error: { code: no.code, message: no.message } }, no.code === 'NEEDS_ACKNOWLEDGEMENT' ? 409 : 400)
  const actor = c.get('session')!.user.id
  await saveSources(body, actor)
  invalidateCatalog()
  // the audit trail keeps what changed (ids and switches only)
  await audit(actor, 'ai-sources.update', {
    before: { order: before.map((s) => s.id), enabled: Object.fromEntries(before.map((s) => [s.id, s.enabled])) },
    after: { order: body.order, enabled: body.enabled, active: activeOrder(await loadSources()) }, acknowledgedFreeTier: body.acknowledgeFreeTier === true,
  }, ipOf(c.req.raw.headers))
  return c.json({ success: true, data: await aiSourcesView() })
})
