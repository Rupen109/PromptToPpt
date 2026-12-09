import { Hono } from 'hono'
import { z } from 'zod'
import { zValidator } from '../../lib/validate.ts'
import { audit, ipOf } from '../../lib/audit.ts'
import type { AppEnv } from '../../middleware/session.ts'
import { runNewsDesk } from '../../news/desk.ts'
import { recentRuns } from '../../news/schedule.ts'

/** Owner section: the daily trending-news desk. Mounted by routes/admin.ts under /api/v1/admin/news; auth + role + audit + rate limit are applied there. */
export const newsRoutes = new Hono<AppEnv>()

newsRoutes.get('/runs', async (c) => {
  const rows = await recentRuns(14)
  return c.json({ success: true, data: rows.map((r) => ({ id: r.id, day: r.day, status: r.status, postId: r.postId, error: r.error, log: r.log, createdAt: r.createdAt.toISOString(), finishedAt: r.finishedAt?.toISOString() ?? null })) })
})

/** "Post today's item now" (when none went out yet) or, with replace, "post a different one" (the earlier one of today is taken down first). */
newsRoutes.post('/run', zValidator('json', z.object({ replace: z.boolean().default(false) }).default({ replace: false })), async (c) => {
  const replace = c.req.valid('json').replace
  const r = await runNewsDesk({ replace })
  await audit(c.get('session')!.user.id, 'news.run', { replace, status: r.status }, ipOf(c.req.raw.headers))
  return c.json({ success: true, data: r })
})
