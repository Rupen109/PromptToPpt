import { Hono } from 'hono'
import { z } from 'zod'
import { paidPlanIdSchema } from '@prompttoppt/validation'
import { GRANT_MONTHS, GrantError, grantPlan, listGrants, revokeGrant } from '../../billing/grants.ts'
import { zValidator } from '../../lib/validate.ts'
import { rateLimit } from '../../middleware/rate-limit.ts'
import type { AppEnv } from '../../middleware/session.ts'

/** Owner section: give a paid plan to an e-mail address without a payment, see every grant, and revoke one (admin role checked by the admin router). */
export const grantsRoutes = new Hono<AppEnv>()
const fail = (c: any, e: unknown) => {
  if (e instanceof GrantError) return c.json({ success: false, error: { code: e.code, message: e.message } }, e.code === 'NOT_FOUND' ? 404 : e.code === 'PAYING' ? 409 : 400)
  throw e
}

grantsRoutes.get('/', async (c) => c.json({ success: true, data: { items: await listGrants(), months: GRANT_MONTHS } }))

// each grant sends an e-mail: a slip (or a stolen owner session) cannot mail hundreds of people
grantsRoutes.post('/', rateLimit({ windowMs: 60 * 60_000, max: 60, key: (c) => `grant:${(c.get('session') as { user: { id: string } }).user.id}` }),
  zValidator('json', z.object({ email: z.string().trim().email().max(200), planId: paidPlanIdSchema, months: z.union([z.literal(1), z.literal(3), z.literal(6), z.literal(12)]), note: z.string().max(200).optional() })),
  async (c) => {
    const b = c.req.valid('json')
    try { return c.json({ success: true, data: await grantPlan({ ownerId: c.get('session')!.user.id, ...b }) }, 201) } catch (e) { return fail(c, e) }
  })

grantsRoutes.post('/:id/revoke', async (c) => {
  try { await revokeGrant(c.get('session')!.user.id, c.req.param('id').slice(0, 40)); return c.json({ success: true, data: { revoked: true } }) } catch (e) { return fail(c, e) }
})
