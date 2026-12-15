import { Hono } from 'hono'
import { zValidator } from '../../lib/validate.ts'
import type { AppEnv } from '../../middleware/session.ts'
import { rangeSchema } from '../range.ts'
import { review, reviewCsv } from '../assist-review.ts'

/** Owner section: the Edit with AI review. Mounted by routes/admin.ts under /api/v1/admin/assist-review; auth + role + audit + rate limit are applied there. */
export const assistReviewRoutes = new Hono<AppEnv>()

assistReviewRoutes.get('/', zValidator('query', rangeSchema), async (c) => c.json({ success: true, data: await review(c.req.valid('query')) }))
assistReviewRoutes.get('/csv', zValidator('query', rangeSchema), async (c) => new Response(await reviewCsv(c.req.valid('query')), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="edit-with-ai-review.csv"' } }))
