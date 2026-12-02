import { timingSafeEqual } from 'node:crypto'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { env } from '../env.ts'
import { BlockedUrlError } from './ssrf.ts'
import { RenderBusyError, RenderUnavailableError, renderBrowserPath, renderLocal } from './render.ts'

/**
 * THE PAGE READER as its own process (production: its own container, `node dist/render-server.js`, with its own memory limit). It holds the headless browser, so a heavy or hostile page
 * can at worst restart THIS container: the API and every other person's work carry on. It is reachable only on the server's private network, and every call must carry the shared token.
 * POST /render { url } → the same answer as a local render (pictures as base64); GET /health → 200 when a browser is installed. One page at a time, a short queue, then "busy".
 */
const PORT = Number(process.env['RENDER_PORT'] ?? 4200)
const MAX_BODY = 8 * 1024

const tokenOk = (req: IncomingMessage) => {
  const want = Buffer.from(env.RENDER_TOKEN ?? '')
  const got = Buffer.from(String(req.headers['x-render-token'] ?? ''))
  return want.length >= 24 && got.length === want.length && timingSafeEqual(want, got)
}
const send = (res: ServerResponse, status: number, body: unknown) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)) }

async function readBody(req: IncomingMessage): Promise<string> {
  let size = 0
  const chunks: Buffer[] = []
  for await (const c of req) { size += (c as Buffer).length; if (size > MAX_BODY) throw new Error('too large'); chunks.push(c as Buffer) }
  return Buffer.concat(chunks).toString('utf8')
}

export function makeRenderServer() {
  return createServer(async (req, res) => {
    try {
      if (!tokenOk(req)) return send(res, 401, { ok: false, code: 'UNAUTHORIZED', message: 'unauthorized' })
      if (req.method === 'GET' && req.url === '/health') return (await renderBrowserPath()) !== null ? send(res, 200, { ok: true }) : send(res, 503, { ok: false, code: 'UNAVAILABLE', message: 'No browser is installed.' })
      if (req.method !== 'POST' || req.url !== '/render') return send(res, 404, { ok: false, code: 'NOT_FOUND', message: 'not found' })
      let url = ''
      try { url = String((JSON.parse(await readBody(req)) as { url?: unknown }).url ?? '') } catch { return send(res, 400, { ok: false, code: 'BAD_REQUEST', message: 'Send { "url": "…" }.' }) }
      const r = await renderLocal(url)
      return send(res, 200, { ok: true, result: { ...r, shots: r.shots.map((s) => ({ index: s.index, png: s.png.toString('base64') })) } })
    } catch (e) {
      const message = (e as Error).message.slice(0, 300)
      if (e instanceof RenderBusyError) return send(res, 503, { ok: false, code: 'BUSY', message })
      if (e instanceof RenderUnavailableError) return send(res, 503, { ok: false, code: 'UNAVAILABLE', message })
      if (e instanceof BlockedUrlError) return send(res, 400, { ok: false, code: 'BLOCKED', message })
      if ((e as { name?: string }).name === 'SourceError' || e instanceof Error) return send(res, 422, { ok: false, code: 'FAILED', message })
      return send(res, 500, { ok: false, code: 'FAILED', message: 'The page could not be read.' })
    }
  })
}

// started as a program (not when a test imports it)
if (process.argv[1] && /render-server\.(js|ts)$/.test(process.argv[1])) {
  if (!env.RENDER_TOKEN) { console.error('[render-server] RENDER_TOKEN is not set: refusing to start'); process.exit(1) }
  makeRenderServer().listen(PORT, '0.0.0.0', () => console.log(`[render-server] listening on ${PORT}`))
}
