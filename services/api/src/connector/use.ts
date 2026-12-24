import { sql } from 'drizzle-orm'
import { db } from '../db/index.ts'
import { connectorUse } from '../db/schema.ts'
import { logEvent } from '../lib/log.ts'

/** The app's own web address names it; its host is what the owner knows it by. */
export const appHost = (clientId: string): string => { try { return new URL(clientId).host.slice(0, 120) } catch { return 'other' } }

/** One more call of a tool (schema.ts connectorUse). A call never waits for it and never fails because of it. */
export function countCall(clientId: string, tool: string, result: string): void {
  db.insert(connectorUse).values({ app: appHost(clientId), tool, result, day: sql`(now() at time zone 'utc')::date`, n: 1 })
    .onConflictDoUpdate({ target: [connectorUse.app, connectorUse.tool, connectorUse.day, connectorUse.result], set: { n: sql`${connectorUse.n} + 1` } })
    .catch((e: Error) => logEvent('warn', 'connector_count', { error: e.name }))
}
