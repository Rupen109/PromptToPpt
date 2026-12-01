import { inArray, sql } from 'drizzle-orm'
import { gateway } from '../ai/gateway.ts'
import { SOURCE_IDS, SOURCE_INFO, activeOrder, freeKeyCount, loadSources } from '../ai/sources.ts'
import { db } from '../db/index.ts'
import { user } from '../db/schema.ts'
import { env } from '../env.ts'

const iso = (v: unknown) => (v ? new Date(v as string).toISOString() : null)
const num = (v: unknown) => Number(v ?? 0)
const ids = sql.join(SOURCE_IDS.map((id) => sql`${id}`), sql`, `)

/**
 * What the owner sees on "AI sources": the order and switches, which sources this server has keys for, and how each one did in the last 24 hours (from the usage ledger).
 * Booleans, counts and the owner's own choices only: never a key, a key fragment, a key's name or an error's text (only its short code).
 */
export async function aiSourcesView() {
  const states = await loadSources()
  const since = new Date(Date.now() - 24 * 3600_000).toISOString()
  const who = states.map((s) => s.updatedBy).filter((x): x is string => !!x)
  const [agg, lastOk, lastErr, people] = await Promise.all([
    db.execute(sql`SELECT provider, count(*)::int AS calls, count(*) FILTER (WHERE status = 'error')::int AS failed, coalesce(sum(provider_cost_usd),0)::float8 AS cost
      FROM ai_usage_event WHERE created_at >= ${since}::timestamp AND provider IN (${ids}) GROUP BY 1`),
    db.execute(sql`SELECT provider, max(created_at) AS at FROM ai_usage_event WHERE status = 'success' AND provider IN (${ids}) GROUP BY 1`),
    db.execute(sql`SELECT DISTINCT ON (provider) provider, error_code, created_at AS at FROM ai_usage_event WHERE status = 'error' AND provider IN (${ids}) ORDER BY provider, created_at DESC`),
    who.length ? db.select({ id: user.id, email: user.email }).from(user).where(inArray(user.id, who)) : Promise.resolve([]),
  ])
  const by = (rows: Record<string, unknown>[]) => new Map(rows.map((r) => [String(r['provider']), r]))
  const a = by(agg.rows), ok = by(lastOk.rows), er = by(lastErr.rows)
  const emails = new Map(people.map((p) => [p.id, p.email]))
  const active = activeOrder(states)
  return {
    /** only AI_PROVIDER=gemini has the three sources; a test (mock) or load-test (ollama) server runs the one provider it was started with */
    switchable: env.AI_PROVIDER === 'gemini',
    provider: env.AI_PROVIDER,
    environment: env.APP_ENV,
    live: env.APP_ENV === 'production',
    answeringFirst: active[0] ?? null,
    sources: states.map((s) => ({
      id: s.id, label: SOURCE_INFO[s.id].label, detail: SOURCE_INFO[s.id].detail,
      position: s.position, enabled: s.enabled, configured: s.configured, active: active.includes(s.id),
      ...(s.id === 'gemini_free' ? { keyCount: freeKeyCount() } : {}),
      /** the safety breaker passed this source over after a refusal or outage; it is tried again by itself */
      pausedForMs: gateway.providerDownFor(s.id),
      last24h: { calls: num(a.get(s.id)?.['calls']), failed: num(a.get(s.id)?.['failed']), costUsd: num(a.get(s.id)?.['cost']), lastSuccessAt: iso(ok.get(s.id)?.['at']), lastErrorCode: (er.get(s.id)?.['error_code'] as string | null) ?? null, lastErrorAt: iso(er.get(s.id)?.['at']) },
      updatedBy: s.updatedBy ? (emails.get(s.updatedBy) ?? null) : null, updatedAt: s.updatedAt,
    })),
  }
}
