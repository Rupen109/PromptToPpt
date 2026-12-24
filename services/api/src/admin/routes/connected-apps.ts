import { Hono } from 'hono'
import { zValidator } from '../../lib/validate.ts'
import type { AppEnv } from '../../middleware/session.ts'
import { connectedAppsUse } from '../connected-apps.ts'
import { rangeSchema } from '../range.ts'

/** Owner section: use of Claude and ChatGPT with SlidesDone. Mounted by routes/admin.ts under /api/v1/admin/connected-apps; auth + role + audit + rate limit are applied there. */
export const connectedAppsRoutes = new Hono<AppEnv>().get('/', zValidator('query', rangeSchema), async (c) => c.json({ success: true, data: await connectedAppsUse(c.req.valid('query')) }))
