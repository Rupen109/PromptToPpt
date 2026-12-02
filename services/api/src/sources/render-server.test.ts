import { readFileSync } from 'node:fs'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { env } from '../env.ts'
import { renderAvailable, renderPage, renderTransport } from './render.ts'
import { makeRenderServer } from './render-server.ts'

/** The page reader as its own process (production: its own container): token, health, a real render over HTTP, the API's remote mode, and refusals. */
const FIX = (f: string) => readFileSync(new URL(`./render-fixtures/${f}`, import.meta.url), 'utf8')
const TOKEN = 'test-render-token-0123456789abcdef'
const server = makeRenderServer()
let base = ''
const was = { url: env.RENDER_URL, token: env.RENDER_TOKEN, fetch: renderTransport.fetch }
beforeAll(async () => {
  env.RENDER_TOKEN = TOKEN
  renderTransport.fetch = async (u) => new URL(u).pathname === '/canvas-only' ? new Response(FIX('canvas-only.html'), { headers: { 'content-type': 'text/html' } }) : new Response('{}', { headers: { 'content-type': 'application/json' } })
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})
afterAll(async () => { env.RENDER_URL = was.url; env.RENDER_TOKEN = was.token; renderTransport.fetch = was.fetch; await new Promise((r) => server.close(r)) })

const available = await (async () => { const { renderBrowserPath } = await import('./render.ts'); return (await renderBrowserPath()) !== null })()
describe.skipIf(!available)('the page reader container', () => {
  it('refuses a call without the token (and with a wrong one), answers its health check with it', async () => {
    expect((await fetch(`${base}/health`)).status).toBe(401)
    expect((await fetch(`${base}/health`, { headers: { 'x-render-token': 'x'.repeat(TOKEN.length) } })).status).toBe(401)
    expect((await fetch(`${base}/health`, { headers: { 'x-render-token': TOKEN } })).status).toBe(200)
  })
  it('renders over HTTP: the page, its limits and the chart picture come back; a private address is refused as BLOCKED', async () => {
    const r = await fetch(`${base}/render`, { method: 'POST', headers: { 'x-render-token': TOKEN, 'content-type': 'application/json' }, body: JSON.stringify({ url: 'https://charts.example.com/canvas-only' }) })
    expect(r.status).toBe(200)
    const j = await r.json() as { result: { shots: { png: string }[]; limitations: string[] } }
    expect(j.result.shots).toHaveLength(1)
    expect(Buffer.from(j.result.shots[0]!.png, 'base64').subarray(1, 4).toString()).toBe('PNG')
    const bad = await fetch(`${base}/render`, { method: 'POST', headers: { 'x-render-token': TOKEN, 'content-type': 'application/json' }, body: JSON.stringify({ url: 'http://169.254.169.254/latest/meta-data/' }) })
    expect(bad.status).toBe(400); expect((await bad.json() as { code: string }).code).toBe('BLOCKED')
    expect((await fetch(`${base}/render`, { method: 'POST', headers: { 'x-render-token': TOKEN }, body: 'not json' })).status).toBe(400)
  })
  it('the API in remote mode: available when the container answers; a render goes through it (pictures as bytes); a stopped container is "not available", never an API error', async () => {
    env.RENDER_URL = base
    try {
      expect(await renderAvailable()).toBe(true)
      const r = await renderPage('https://charts.example.com/canvas-only')
      expect(r.shots[0]!.png.subarray(1, 4).toString()).toBe('PNG')
      await expect(renderPage('http://127.0.0.1/')).rejects.toThrow(/not allowed/)
      env.RENDER_URL = 'http://127.0.0.1:9'
      await expect(renderPage('https://charts.example.com/canvas-only')).rejects.toThrow(/not available right now/)
    } finally { env.RENDER_URL = was.url }
  })
}, 120_000)
