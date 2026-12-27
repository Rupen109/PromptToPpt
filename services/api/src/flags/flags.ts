import { createHash } from 'node:crypto'
import { eq } from 'drizzle-orm'
import type { Context } from 'hono'
import { refuseIfOverBudget } from '../ai/budget.ts'
import { livePlanFor } from '../billing/entitlements.ts'
import { db } from '../db/index.ts'
import { featureFlag, user } from '../db/schema.ts'
import { env } from '../env.ts'
import { activeBackgroundProvider } from '../media/bg-providers.ts'
import { FLAGS, FLAG_KEYS, type FlagKey } from './registry.ts'

export type FlagRow = typeof featureFlag.$inferSelect
export interface FlagCtx { userId?: string | undefined; planId?: string | undefined; isAdmin?: boolean | undefined }

const TTL_MS = 15_000
let cache: { at: number; rows: Map<string, FlagRow> } | null = null
let loading: Promise<Map<string, FlagRow>> | null = null

/** All DB rows, cached for 15s per process; writes in this process call `invalidateFlags()` so they show up immediately. */
export async function loadFlagRows(): Promise<Map<string, FlagRow>> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.rows
  if (!loading) {
    const started = loading = db.select().from(featureFlag).then((rows) => {
      const map = new Map(rows.map((r) => [r.key, r]))
      if (loading === started) cache = { at: Date.now(), rows: map } // an invalidation during the read discards this result
      return map
    }).finally(() => { if (loading === started) loading = null })
  }
  return loading
}
export function invalidateFlags() {
  cache = null
  loading = null
}

/** Stable 0..99 bucket per (user, flag): the same user always lands in the same bucket, and buckets are spread evenly. */
export function bucketOf(userId: string, key: string): number {
  return createHash('sha256').update(`${userId}:${key}`).digest().readUInt32BE(0) % 100
}

/** Background removal needs a provider that may run in this environment: in production only one in the approved allow-list (media/bg-providers.ts), whatever the flag or the environment says. */
export const backgroundRemovalBlocked = (nodeEnv: string, selectedProvider: string | undefined) => activeBackgroundProvider(nodeEnv, selectedProvider) === null

/** Pure resolution: state → owner accounts only → rollout → plan restriction. */
export function resolveFlag(key: FlagKey, row: FlagRow | undefined, ctx: FlagCtx = {}): boolean {
  let on = row ? row.enabled : FLAGS[key].default
  if (!on) return false
  if (row?.adminsOnly) on = ctx.isAdmin === true
  else if (row) {
    const pct = row.rolloutPercent
    if (pct < 100) on = ctx.userId ? bucketOf(ctx.userId, key) < pct : false
    if (!on) return false
    const plans = row.plans ?? []
    if (plans.length > 0) on = !!ctx.planId && plans.includes(ctx.planId)
  }
  // the env switch is a hard kill for images, on top of the flag
  if (key === 'image_generation' && !env.IMAGES_ENABLED) return false
  // background removal cannot be switched on by the flag alone: a provider must be allowed to run here (in production: approved in code)
  if (key === 'background_removal' && backgroundRemovalBlocked(env.NODE_ENV, env.BACKGROUND_REMOVAL_PROVIDER)) return false
  return on
}

export async function isFlagOn(key: FlagKey, ctx: FlagCtx = {}): Promise<boolean> {
  const row = (await loadFlagRows()).get(key)
  return resolveFlag(key, row, await known(ctx, row ? [row] : []))
}
/** What the rules of these flags need to know about the person, looked up only when a rule asks for it. */
async function known(ctx: FlagCtx, rows: FlagRow[]): Promise<FlagCtx> {
  const { userId } = ctx
  if (!userId) return ctx
  const out = { ...ctx }
  if (out.planId === undefined && rows.some((r) => (r.plans ?? []).length > 0)) out.planId = (await livePlanFor(userId)).plan.id
  if (out.isAdmin === undefined && rows.some((r) => r.adminsOnly)) out.isAdmin = (await db.select({ role: user.role }).from(user).where(eq(user.id, userId)))[0]?.role === 'admin'
  return out
}

/** On for at least some people: for addresses that are asked before anyone is known (sign-in discovery). The person's own answer is still `isFlagOn` with their id. */
export async function isFlagOnForAnyone(key: FlagKey): Promise<boolean> {
  const row = (await loadFlagRows()).get(key)
  return row ? row.enabled && (row.adminsOnly || row.rolloutPercent > 0) : FLAGS[key].default
}

/** Effective value of every known flag for one user (what GET /api/v1/flags returns). */
export async function effectiveFlags(ctx: FlagCtx): Promise<Record<FlagKey, boolean>> {
  const rows = await loadFlagRows()
  const c = await known(ctx, [...rows.values()])
  return Object.fromEntries(FLAG_KEYS.map((k) => [k, resolveFlag(k, rows.get(k), c)])) as Record<FlagKey, boolean>
}

const MESSAGES: Record<FlagKey, { status: 403 | 503; code: string; message: string }> = {
  maintenance_mode: { status: 503, code: 'MAINTENANCE', message: "We're doing some quick maintenance, so AI features are paused for a short while. Your work is safe — please try again soon." },
  ai_assistant: { status: 403, code: 'FEATURE_DISABLED', message: 'The AI assistant is switched off right now.' },
  assistant_v2: { status: 403, code: 'FEATURE_DISABLED', message: 'The AI assistant is switched off right now.' },
  assistant_check: { status: 403, code: 'FEATURE_DISABLED', message: 'The answer check is switched off right now.' },
  image_generation: { status: 403, code: 'FEATURE_DISABLED', message: 'Image generation is switched off right now.' },
  mcp_connector: { status: 403, code: 'FEATURE_DISABLED', message: 'Connecting other apps is not available yet.' },
  exports: { status: 403, code: 'FEATURE_DISABLED', message: 'Exporting is switched off right now.' },
  credit_rollover: { status: 403, code: 'FEATURE_DISABLED', message: 'Credit rollover is not on.' },
  background_removal: { status: 403, code: 'FEATURE_DISABLED', message: 'Background removal is not available yet.' },
}

/**
 * Route guard. `refuseIfOff('ai_assistant', c, userId)` returns the standard error Response when the flag is off for this
 * user (call it BEFORE reserving credits), else null. `refuseIfOn('maintenance_mode', ...)` is the inverse for kill-switches.
 */
export async function refuseIfOff(key: FlagKey, c: Context, userId: string): Promise<Response | null> {
  if (key === 'image_generation') {
    const over = await refuseIfOverBudget(c, userId)
    if (over) return over
  }
  if (await isFlagOn(key, { userId })) return null
  const m = MESSAGES[key]
  return c.json({ success: false, error: { code: m.code, message: m.message } }, m.status)
}
export async function refuseIfOn(key: FlagKey, c: Context, userId: string): Promise<Response | null> {
  if (key === 'maintenance_mode') {
    const over = await refuseIfOverBudget(c, userId) // every costly route passes through this kill-switch check first
    if (over) return over
  }
  if (!(await isFlagOn(key, { userId }))) return null
  const m = MESSAGES[key]
  return c.json({ success: false, error: { code: m.code, message: m.message } }, m.status)
}
