import type { Context, MiddlewareHandler } from 'hono'
import { env } from '../env.ts'
import { viewerIpFromHeaders } from '../lib/country.ts'
import { getConnInfo } from '@hono/node-server/conninfo'

/**
 * Client IP. Behind our CloudFront edge it is the edge's `CloudFront-Viewer-Address` (trusted only with the edge secret).
 * Otherwise X-Forwarded-For is client-controlled for every hop except the ones our own infrastructure appended, so only trust the
 * entry TRUSTED_PROXY_HOPS from the right (0 = no proxy → use the socket address; one reverse proxy = 1).
 */
export function clientIp(c: Context): string {
  const viewer = viewerIpFromHeaders(c.req.raw.headers)
  if (viewer) return viewer
  if (env.TRUSTED_PROXY_HOPS > 0) {
    const parts = (c.req.header('x-forwarded-for') ?? '').split(',').map((p) => p.trim()).filter(Boolean)
    const ip = parts[parts.length - env.TRUSTED_PROXY_HOPS]
    if (ip) return ip
  }
  try {
    return getConnInfo(c).remote.address ?? 'unknown'
  } catch {
    return 'unknown' // not running under the Node server (e.g. unit tests)
  }
}

interface Options {
  windowMs: number
  max: number
  /** bucket key; defaults to the client IP. Use the user id for authenticated, costly actions (one noisy IP can't starve others). */
  key?: (c: Context) => string
  /** what the person sees when they hit the limit (default: a generic line) */
  message?: string
}

/**
 * Fixed-window in-memory counter: `take(key)` counts one use and answers 0, or how many seconds to wait when the key is over its limit.
 * Per-instance only — fine for a single API task; swap the store for a shared one
 * (Redis/DynamoDB/WAF) before running multiple instances. Tracked in docs/adr.
 */
export function windowCounter({ windowMs, max }: { windowMs: number; max: number }): (key: string) => number {
  const hits = new Map<string, { count: number; resetAt: number }>()
  setInterval(() => {
    const now = Date.now()
    for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k)
  }, windowMs).unref()
  return (key) => {
    const now = Date.now()
    const entry = hits.get(key)
    if (!entry || entry.resetAt <= now) hits.set(key, { count: 1, resetAt: now + windowMs })
    else if (++entry.count > max) return Math.ceil((entry.resetAt - now) / 1000)
    return 0
  }
}

/** The counter as a route guard, keyed by client IP unless told otherwise. */
export function rateLimit({ windowMs, max, key, message }: Options): MiddlewareHandler {
  const take = windowCounter({ windowMs, max })
  return async (c, next) => {
    const wait = take(key ? key(c) : clientIp(c))
    if (wait) {
      c.header('Retry-After', String(wait))
      return c.json({ success: false, error: { code: 'RATE_LIMITED', message: message ?? 'Too many requests' } }, 429)
    }
    await next()
  }
}

/** Bucket key for authenticated, costly routes: one noisy account can't starve others, and rotating IPs doesn't buy a fresh quota. */
export const byUser = (name: string) => (c: Context) => `${name}:${(c.get('session') as { user: { id: string } } | null)?.user.id ?? clientIp(c)}`
