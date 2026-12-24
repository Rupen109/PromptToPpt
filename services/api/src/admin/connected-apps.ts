import { and, desc, gte, isNotNull, lte, sql } from 'drizzle-orm'
import { db } from '../db/index.ts'
import { connectorUse, oauthConsent, oauthRefreshToken } from '../db/schema.ts'
import { appHost } from '../connector/use.ts'
import { rangeOf, type RangeQuery } from './range.ts'

/** a call that did what was asked; the rest was refused (a plan limit, a deck changed since, words to correct) or went wrong with us */
const WORKED = 'ok', BROKE = 'failed'

/**
 * Owner section "Connected apps": who connected Claude or ChatGPT (counts only), and which tools the apps call, how often it worked and what stopped it. People connected and
 * people active are as they are NOW; calls are in the chosen range.
 */
export async function connectedAppsUse(q: RangeQuery) {
  const { from, to } = rangeOf(q)
  const inRange = and(gte(connectorUse.day, from.toISOString().slice(0, 10)), lte(connectorUse.day, to.toISOString().slice(0, 10)))
  const calls = sql<number>`sum(${connectorUse.n})::int`
  const worked = sql<number>`coalesce(sum(${connectorUse.n}) filter (where ${connectorUse.result} = ${WORKED}), 0)::int`
  const broke = sql<number>`coalesce(sum(${connectorUse.n}) filter (where ${connectorUse.result} = ${BROKE}), 0)::int`
  const month = new Date(Date.now() - 30 * 86_400_000)
  const [people, active, byTool, byDay, stopped] = await Promise.all([
    db.select({ clientId: oauthConsent.clientId, n: sql<number>`count(distinct ${oauthConsent.userId})::int` }).from(oauthConsent).where(isNotNull(oauthConsent.userId)).groupBy(oauthConsent.clientId),
    // (an app renews its key while it is in use: a new key in the last 30 days = used in the last 30 days)
    db.select({ clientId: oauthRefreshToken.clientId, n: sql<number>`count(distinct ${oauthRefreshToken.userId})::int` }).from(oauthRefreshToken).where(gte(oauthRefreshToken.createdAt, month)).groupBy(oauthRefreshToken.clientId),
    db.select({ app: connectorUse.app, tool: connectorUse.tool, calls, worked, broke }).from(connectorUse).where(inRange).groupBy(connectorUse.app, connectorUse.tool).orderBy(desc(calls), connectorUse.tool),
    db.select({ day: sql<string>`${connectorUse.day}::text`, calls }).from(connectorUse).where(inRange).groupBy(connectorUse.day).orderBy(connectorUse.day),
    db.select({ tool: connectorUse.tool, result: connectorUse.result, calls }).from(connectorUse).where(and(inRange, sql`${connectorUse.result} <> ${WORKED}`)).groupBy(connectorUse.tool, connectorUse.result).orderBy(desc(calls), connectorUse.tool).limit(30),
  ])
  const activeOf = new Map(active.map((a) => [a.clientId, a.n]))
  const apps = people.map((p) => ({ clientId: p.clientId, app: appHost(p.clientId), connected: p.n, active: activeOf.get(p.clientId) ?? 0 })).sort((a, b) => b.connected - a.connected)
  const sum = (k: 'calls' | 'worked' | 'broke') => byTool.reduce((n, t) => n + t[k], 0)
  return { apps, byTool, byDay, stopped, totals: { connected: apps.reduce((n, a) => n + a.connected, 0), active: apps.reduce((n, a) => n + a.active, 0), calls: sum('calls'), worked: sum('worked'), broke: sum('broke') } }
}
