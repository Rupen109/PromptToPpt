import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { OWN_BODY_LIMIT, app } from './app.ts'

/**
 * Every JSON body is capped at 256 KB by app.ts before any route runs; routes that take files declare their own (larger) bodyLimit and must be listed in OWN_BODY_LIMIT, or a real file
 * is refused with "Request is too large" before the route ever sees it. That list is written by hand, so it drifted (2026-12-03: replacing a source file, reading a scanned PDF's page
 * pictures and making a template from a file were all refused for any file over 256 KB). This test finds every route that declares its own bodyLimit, in the route files themselves,
 * and checks that the list lets it through: a new upload route that is not listed fails here.
 */
const dir = new URL('./routes/', import.meta.url)
const appSrc = readFileSync(new URL('./app.ts', import.meta.url), 'utf8')
/** router variable imported in app.ts → the prefix it is mounted at */
const mounts = new Map<string, string[]>()
for (const m of appSrc.matchAll(/app\.route\('([^']+)', (\w+)\)/g)) mounts.set(m[2]!, [...(mounts.get(m[2]!) ?? []), m[1]!])

function routesWithOwnLimit(): { file: string; path: string }[] {
  const out: { file: string; path: string }[] = []
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.ts') && !x.includes('.test.'))) {
    const src = readFileSync(new URL(f, dir), 'utf8')
    // names that hold a bodyLimit middleware (`const limit = bodyLimit(...)`)
    const held = [...src.matchAll(/const (\w+) = bodyLimit\(/g)].map((m) => m[1]!)
    // each route definition, up to the next one (its middleware list is in there)
    for (const m of src.matchAll(/\b(\w+)\.(post|put|patch)\(\s*'([^']+)'([\s\S]*?)(?=\n\w+\.(?:get|post|put|patch|delete|use)\(|$)/g)) {
      const [, router, , sub, mw] = m
      if (!/bodyLimit\(/.test(mw!) && !held.some((h) => new RegExp(`\\b${h}\\b`).test(mw!))) continue
      for (const prefix of mounts.get(router!) ?? []) out.push({ file: f, path: `${prefix}${sub === '/' ? '' : sub}`.replace(/:\w+/g, '123') })
    }
  }
  return out
}

describe('upload routes are not caught by the 256 KB ceiling', () => {
  const routes = routesWithOwnLimit()
  it('finds the routes that declare their own limit (the scan works)', () => {
    const paths = routes.map((r) => r.path)
    for (const known of ['/api/v1/sources/pdf', '/api/v1/sources/123/replace', '/api/v1/file-templates', '/api/v1/presentations/123']) expect(paths).toContain(known)
  })
  it('every one of them is let through by OWN_BODY_LIMIT', () => {
    const missing = routes.filter((r) => !OWN_BODY_LIMIT.test(r.path)).map((r) => `${r.path} (${r.file})`)
    expect(missing).toEqual([])
  })
  it('a 400 KB file to such a route is not refused as "Request is too large" (the request reaches the route)', async () => {
    const big = new Uint8Array(400 * 1024)
    for (const path of ['/api/v1/sources/x1/replace', '/api/v1/sources/x1/page-picture', '/api/v1/file-templates']) {
      const form = new FormData(); form.append('file', new Blob([big]), 'a.pdf')
      const r = await app.request(path, { method: 'POST', headers: { Origin: process.env['WEB_URL'] ?? 'http://localhost:3000' }, body: form })
      const text = await r.text()
      expect(text, path).not.toContain('Request is too large')
    }
  })
})

describe('a body refused as too large', () => {
  it('is answered 413 with "Connection: close", so the half-read connection is never reused for the next request', async () => {
    const r = await app.request('/api/v1/presentations', { method: 'POST', headers: { Origin: process.env['WEB_URL'] ?? 'http://localhost:3000', 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'x'.repeat(300 * 1024) }) })
    expect(r.status).toBe(413)
    expect(r.headers.get('connection')).toBe('close')
  })
})
