import { and, eq } from 'drizzle-orm'
import { db } from '../db/index.ts'
import { oauthConsent, oauthClient } from '../db/schema.ts'
import { isFlagOn } from '../flags/flags.ts'

/** Who a call is for: always taken from the checked token, never from what the app sends. */
export interface Caller { userId: string; clientId: string; /** what the person allowed this app */ scopes: ReadonlySet<string> }

/**
 * A token stays valid until it runs out, so by itself it would outlive "Disconnect". Every call therefore also needs the person's permission for this app to still
 * be there, the app not to be blocked by us, and the feature to be on for this person.
 */
export async function callerOf(claims: { sub?: string; azp?: unknown; scope?: unknown }): Promise<Caller | null> {
  const { sub: userId, azp: clientId } = claims
  if (!userId || typeof clientId !== 'string') return null
  const [allowed] = await db.select({ id: oauthConsent.id, disabled: oauthClient.disabled }).from(oauthConsent)
    .innerJoin(oauthClient, eq(oauthClient.clientId, oauthConsent.clientId))
    .where(and(eq(oauthConsent.userId, userId), eq(oauthConsent.clientId, clientId))).limit(1)
  if (!allowed || allowed.disabled) return null
  return (await isFlagOn('mcp_connector', { userId })) ? { userId, clientId, scopes: new Set(typeof claims.scope === 'string' ? claims.scope.split(' ') : []) } : null
}
