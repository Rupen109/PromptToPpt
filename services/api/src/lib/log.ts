import type { MiddlewareHandler } from 'hono'

/**
 * Structured logs: one JSON line per event, so a failure a person reports ("reference 3f9c…") can be found by its request id, and failures can be
 * counted by kind. What is never written: request or response bodies (documents, prompts, files), headers (cookies, keys), query strings (share
 * tokens), e-mail addresses. A user is named by their opaque id only.
 */
export function logEvent(level: 'info' | 'warn' | 'error', msg: string, fields: Record<string, unknown> = {}): void {
  const line = JSON.stringify({ t: new Date().toISOString(), level, msg, ...fields })
  if (level === 'error') console.error(line)
  else if (level === 'warn') console.warn(line)
  else console.log(line)
}

const ID = /^[A-Za-z0-9-]{8,64}$/

/** Gives every request an id (the client's X-Request-Id when it sent a sane one), answers with it, and logs the request when it is done. */
export const requestLog: MiddlewareHandler<{ Variables: { requestId: string; session?: { user: { id: string } } | null } }> = async (c, next) => {
  const given = c.req.header('X-Request-Id')
  const requestId = given && ID.test(given) ? given : crypto.randomUUID()
  c.set('requestId', requestId)
  const started = Date.now()
  await next()
  c.header('X-Request-Id', requestId)
  const status = c.res.status
  // health checks and successful asset reads are the bulk of the traffic and say nothing: only their failures are kept
  if ((c.req.path === '/health' || c.req.path.startsWith('/api/v1/assets/')) && status < 400) return
  const userId = (c.get('session') as { user?: { id: string } } | null | undefined)?.user?.id
  logEvent(status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info', 'request', { requestId, method: c.req.method, path: c.req.path, status, ms: Date.now() - started, ...(userId ? { userId } : {}) })
}
