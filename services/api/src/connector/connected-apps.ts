import { and, desc, eq, max } from 'drizzle-orm'
import { Hono } from 'hono'
import { db } from '../db/index.ts'
import { oauthAccessToken, oauthClient, oauthConsent, oauthRefreshToken } from '../db/schema.ts'
import { audit, ipOf } from '../lib/audit.ts'
import { byUser, rateLimit } from '../middleware/rate-limit.ts'
import { requireAuth, type AppEnv } from '../middleware/session.ts'

/** The apps this person allowed into their account, newest first. An app renews its key while it is in use, so its newest key says when that was. */
const appsOf = (userId: string) => db.select({ clientId: oauthConsent.clientId, name: oauthClient.name, scopes: oauthConsent.scopes, connectedAt: oauthConsent.createdAt, lastUsedAt: max(oauthRefreshToken.createdAt) })
  .from(oauthConsent).innerJoin(oauthClient, eq(oauthClient.clientId, oauthConsent.clientId))
  .leftJoin(oauthRefreshToken, and(eq(oauthRefreshToken.userId, oauthConsent.userId), eq(oauthRefreshToken.clientId, oauthConsent.clientId)))
  .where(eq(oauthConsent.userId, userId)).groupBy(oauthConsent.id, oauthClient.id).orderBy(desc(oauthConsent.createdAt))

/** Takes back everything the person gave this app: the permission (which every call asks for, access.ts, so it ends at once) and the keys it could renew itself with. */
const disconnect = (userId: string, clientId: string) => db.transaction(async (tx) => {
  const gone = await tx.delete(oauthConsent).where(and(eq(oauthConsent.userId, userId), eq(oauthConsent.clientId, clientId))).returning({ id: oauthConsent.id })
  await tx.delete(oauthAccessToken).where(and(eq(oauthAccessToken.userId, userId), eq(oauthAccessToken.clientId, clientId)))
  await tx.delete(oauthRefreshToken).where(and(eq(oauthRefreshToken.userId, userId), eq(oauthRefreshToken.clientId, clientId)))
  return gone.length > 0
})

/** The person's own page for this. Not behind the feature flag: whatever is switched off, a connection made earlier can always be looked at and ended. */
export const connectedApps = new Hono<AppEnv>()
connectedApps.use('*', requireAuth, rateLimit({ windowMs: 60_000, max: 60, key: byUser('connected-apps') }))
connectedApps.get('/', async (c) => {
  c.header('Cache-Control', 'no-store')
  return c.json({ success: true, data: await appsOf(c.get('session')!.user.id) })
})
// (an app's id is a web address, so it travels in the query, not in the path)
connectedApps.delete('/', async (c) => {
  const userId = c.get('session')!.user.id, clientId = c.req.query('clientId') ?? ''
  if (!(await disconnect(userId, clientId))) return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'This app is not connected.' } }, 404)
  void audit(userId, 'connector.disconnect', { clientId: clientId.slice(0, 200) }, ipOf(c.req.raw.headers))
  return c.json({ success: true, data: null })
})
