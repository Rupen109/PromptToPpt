import { Hono } from 'hono'
import { zValidator } from '../../lib/validate.ts'
import { daily, dailySchema, internalList, internalSchema, people, peopleSchema, setInternal } from '../signups.ts'
import type { AppEnv } from '../../middleware/session.ts'

/** Owner section: sign-ups per day. Mounted by routes/admin.ts under /api/v1/admin/signups; auth + role + audit + rate limit are applied there. */
export const signupsRoutes = new Hono<AppEnv>()
  .get('/daily', zValidator('query', dailySchema), async (c) => c.json({ success: true, data: await daily(c.req.valid('query')) }))
  .get('/people', zValidator('query', peopleSchema), async (c) => c.json({ success: true, data: { items: await people(c.req.valid('query')) } }))
  .get('/internal', async (c) => c.json({ success: true, data: { items: await internalList() } }))
  .post('/internal', zValidator('json', internalSchema), async (c) => {
    const ok = await setInternal(c.req.valid('json'))
    if (!ok) return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'No account has that e-mail address' } }, 404)
    return c.json({ success: true, data: { ok } })
  })
