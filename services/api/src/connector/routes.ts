import { requireMcpAuth } from '@better-auth/mcp'
import { createMcpHandler } from '@modelcontextprotocol/server'
import { Hono, type MiddlewareHandler } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { auth } from '../auth.ts'
import { isFlagOnForAnyone } from '../flags/flags.ts'
import { logEvent } from '../lib/log.ts'
import { rateLimit, windowCounter } from '../middleware/rate-limit.ts'
import { callerOf, type Caller } from './access.ts'
import { DOWNLOAD_PATH, downloads } from './download.ts'
import { connectorServer } from './server.ts'
import { DECKS_READ, MCP_URL } from './sign-in.ts'

/** While the feature is off, none of its addresses exist. */
export const connectorOn: MiddlewareHandler = async (c, next) => ((await isFlagOnForAnyone('mcp_connector')) ? next() : c.notFound())

/**
 * Apps call from their own servers, so many people share one address: the per-address limits only stop a flood. The fair limit is per person (below), once the token says who it is.
 */
export const connectorFlood = rateLimit({ windowMs: 60_000, max: 1200 })
const callsBy = windowCounter({ windowMs: 60_000, max: 60 })

/** The parts of the library's sign-in that apps and our own pages use. It has more (creating apps by hand, admin, user info, its own list of permissions: ours is connected-apps.ts): those stay closed. */
const SIGN_IN_PATHS = new Set(['authorize', 'token', 'revoke', 'consent', 'public-client'])
export const connectorSignInPaths: MiddlewareHandler = async (c, next) =>
  SIGN_IN_PATHS.has(new URL(c.req.url).pathname.slice('/api/auth/oauth2/'.length)) ? next() : c.notFound()

/** One request, one server for that person: nothing is kept between calls. Serves both the 2026-07-28 protocol and the one before it (the library's default), as apps move at their own pace. */
const serve = (caller: Caller, request: Request) => createMcpHandler(() => connectorServer(caller), { onerror: (e) => logEvent('warn', 'connector', { error: e.name, detail: e.message.slice(0, 200) }) }).fetch(request)

const refuse = (status: 403 | 429, message: string, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify({ jsonrpc: '2.0', error: { code: -32000, message }, id: null }), { status, headers: { 'Content-Type': 'application/json', ...headers } })

const handler = requireMcpAuth(auth, async (request, claims) => {
  const caller = await callerOf(claims)
  if (!caller) return refuse(403, 'This connection was removed. Connect SlidesDone again to continue.')
  const wait = callsBy(caller.userId)
  if (wait) return refuse(429, 'Too many requests. Please wait a moment and try again.', { 'Retry-After': String(wait) })
  return serve(caller, request)
}, { resource: MCP_URL, requiredScopes: [DECKS_READ] })

export const connector = new Hono()
connector.use('/mcp', connectorOn, connectorFlood, bodyLimit({ maxSize: 1024 * 1024 }))
connector.all('/mcp', async (c) => {
  const res = await handler(c.req.raw)
  const headers = new Headers(res.headers)
  headers.set('Cache-Control', 'no-store')
  return new Response(res.body, { status: res.status, headers })
})
/** Where an app finds out how to sign in (RFC 8414 and RFC 9728 put these at the root of the site); the auth library writes the answers. */
connector.on(['GET', 'HEAD'], ['/.well-known/oauth-protected-resource', '/.well-known/oauth-protected-resource/mcp', '/.well-known/oauth-authorization-server/api/auth'], connectorOn, connectorFlood, (c) => auth.handler(c.req.raw))
connector.use(`${DOWNLOAD_PATH}/*`, connectorOn, connectorFlood)
connector.route('/', downloads)
