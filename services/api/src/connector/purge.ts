import { and, isNotNull, lt, or } from 'drizzle-orm'
import { db } from '../db/index.ts'
import { oauthAccessToken, oauthClientAssertion, oauthRefreshToken } from '../db/schema.ts'

/** Kept a while after it stopped working: the library recognises a stolen key by its second use, which it can only do while it still knows the first. */
const KEEP_MS = 7 * 24 * 3600_000

/** Keys that stopped working are cleared out. An app renews its key every quarter of an hour it is in use, so without this the table only grows. */
export async function purgeConnectorKeys(now = Date.now()): Promise<number> {
  const before = new Date(now - KEEP_MS)
  await db.delete(oauthAccessToken).where(lt(oauthAccessToken.expiresAt, before))
  await db.delete(oauthClientAssertion).where(lt(oauthClientAssertion.expiresAt, before))
  const gone = await db.delete(oauthRefreshToken).where(or(lt(oauthRefreshToken.expiresAt, before), and(isNotNull(oauthRefreshToken.revoked), lt(oauthRefreshToken.revoked, before)))).returning({ id: oauthRefreshToken.id })
  return gone.length
}
