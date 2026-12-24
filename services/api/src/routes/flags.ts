import { Hono } from 'hono'
import { effectiveFlags, isFlagOn } from '../flags/flags.ts'
import { requireAuth, type AppEnv } from '../middleware/session.ts'

/** What is switched on FOR THIS USER — booleans only, never rollout/plan rules or notes. The server still enforces every flag itself. */
export const flagsPublic = new Hono<AppEnv>()
/** What the public website may speak of: true only when it is on for EVERYONE (no person is known here, so a part of the people or of the plans does not count). */
flagsPublic.get('/public', async (c) => {
  c.header('Cache-Control', 'public, max-age=60')
  return c.json({ success: true, data: { connectApps: await isFlagOn('mcp_connector') } })
})
flagsPublic.get('/', requireAuth, async (c) => {
  c.header('Cache-Control', 'no-store')
  return c.json({ success: true, data: await effectiveFlags({ userId: c.get('session')!.user.id }) })
})
