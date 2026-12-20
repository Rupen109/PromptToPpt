import { Hono } from 'hono'
import { zValidator } from '../../lib/validate.ts'
import { rangeSchema } from '../range.ts'
import { freeToolUse } from '../free-tool-runs.ts'
import type { AppEnv } from '../../middleware/session.ts'

/** Owner section: free tool use. Mounted by routes/admin.ts under /api/v1/admin/free-tools; auth + role + audit + rate limit are applied there. */
export const freeToolsRoutes = new Hono<AppEnv>().get('/', zValidator('query', rangeSchema), async (c) => c.json({ success: true, data: await freeToolUse(c.req.valid('query')) }))
