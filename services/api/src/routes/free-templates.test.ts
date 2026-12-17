import { strFromU8, unzipSync } from 'fflate'
import sharp from 'sharp'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { DESIGNS } from '@prompttoppt/theme'
import { app } from '../app.ts'
import { env } from '../env.ts'
import { freeTemplateDeck, resetFreeTemplateMemo, templatePictureLoader } from '../export/free-template.ts'
import { setStorage, type AssetStorage } from '../storage/index.ts'
import { DOWNLOADS_PER_HOUR } from './free-templates.ts'

/** storage in memory, counting reads and writes */
const mem = () => {
  const m = new Map<string, Uint8Array>()
  const s = { puts: [] as string[], gets: 0, async put(k: string, bytes: Uint8Array) { m.set(k, bytes); s.puts.push(k) }, async get(k: string) { s.gets++; return m.get(k) ?? null } }
  return s satisfies AssetStorage
}
let storage: ReturnType<typeof mem>
let jpeg: Buffer
/** what the website's /template-assets answers (a tiny real JPEG), and every URL the server asked for */
let fetched: string[] = []
let picturesUp = true
let ipN = 0
/** each test downloads from its own client address (one trusted proxy hop), so the per-address limit never carries over between tests */
const freshIp = () => `203.0.113.${++ipN}`
const download = (id: string, ip: string, accept = '*/*') => app.request(`/api/v1/free-templates/${id}/download`, { headers: { 'x-forwarded-for': ip, Accept: accept } })
const slidesOf = (buf: ArrayBuffer) => {
  const files = unzipSync(new Uint8Array(buf))
  const slides = Object.keys(files).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k)).sort((a, b) => Number(a.match(/\d+/)![0]) - Number(b.match(/\d+/)![0]))
  return { files, xml: slides.map((k) => strFromU8(files[k]!)) }
}

const free = DESIGNS.filter((d) => d.freeDownload && DESIGNS.find((x) => x.id === d.id) === d)
const design = free[0]!
const normal = DESIGNS.find((d) => !d.freeDownload)!

beforeAll(async () => {
  jpeg = await sharp({ create: { width: 64, height: 36, channels: 3, background: '#88aacc' } }).jpeg().toBuffer()
})
beforeEach(() => {
  storage = mem(); setStorage(storage)
  resetFreeTemplateMemo()
  env.TRUSTED_PROXY_HOPS = 1
  fetched = []; picturesUp = true
  vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
    fetched.push(url)
    if (picturesUp && url.startsWith(`${new URL(env.WEB_URL).origin}/template-assets/`)) return new Response(new Uint8Array(jpeg), { status: 200, headers: { 'content-type': 'image/jpeg', 'content-length': String(jpeg.length) } })
    return new Response('not found', { status: 404 })
  }))
})
afterEach(() => { vi.unstubAllGlobals(); setStorage(undefined) })

describe('free download templates', () => {
  it('there are free-download designs to test with (the round 11 rows carry the flag)', () => {
    expect(free.length).toBeGreaterThan(0)
  })

  it('GET /:id/download: a .pptx of the sample deck plus ONE credit slide at the end, in the template\'s fonts; no login needed', async () => {
    const res = await download(design.id, freshIp())
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('presentationml.presentation')
    const cd = res.headers.get('content-disposition')!
    expect(cd).toContain(`attachment; filename="${design.name} free template - SlidesDone.pptx"`)
    expect(res.headers.get('x-robots-tag')).toContain('noindex')
    const { files, xml } = slidesOf(await res.arrayBuffer())
    const composed = freeTemplateDeck(design.id)!
    expect(xml).toHaveLength(composed.templateSlides + 1)
    const last = xml[xml.length - 1]!
    expect(last).toContain('Made with SlidesDone')
    expect(last).toContain('slidesdone.app')
    expect(last).toContain(design.theme.fonts.heading)
    expect(last).toContain('Google Fonts')
    // the credit is ONLY on the last slide
    expect(xml.slice(0, -1).some((x) => x.includes('Made with SlidesDone'))).toBe(false)
    // the footer counts the template's slides only: deleting the credit slide must not leave a wrong "/ N" on every slide
    const pad = (n: number) => String(n).padStart(2, '0')
    expect(xml.some((x) => x.includes(`/ ${pad(xml.length)}`))).toBe(false)
    // the pictures come from our own template photos, the small copies
    expect(Object.keys(files).some((k) => k.startsWith('ppt/media/'))).toBe(true)
    expect(fetched.length).toBeGreaterThan(0)
    expect(fetched.every((u) => u.startsWith(`${new URL(env.WEB_URL).origin}/template-assets/w1280/`))).toBe(true)
  })

  it('a normal template (or a made-up id) is a 404, JSON for scripts and a short page for a browser', async () => {
    const ip = freshIp()
    const a = await download(normal.id, ip)
    expect(a.status).toBe(404)
    expect(((await a.json()) as { error: { code: string } }).error.code).toBe('NOT_FOUND')
    expect((await download('no-such-template', ip)).status).toBe(404)
    expect((await download('..%2F..%2Fetc', ip)).status).toBe(404)
    const page = await download(normal.id, ip, 'text/html,application/xhtml+xml')
    expect(page.status).toBe(404)
    expect(page.headers.get('content-type')).toContain('text/html')
    expect(await page.text()).toContain('/free-ppt-templates')
    expect(storage.puts).toHaveLength(0)
  })

  it('built once, then served from storage (same bytes, no second build)', async () => {
    const ip = freshIp()
    const first = await download(design.id, ip)
    const a = new Uint8Array(await first.arrayBuffer())
    expect(storage.puts).toHaveLength(1)
    expect(storage.puts[0]).toMatch(new RegExp(`^ftpl_${design.id}_[0-9a-f]{16}\\.pptx$`))
    const pictureFetches = fetched.length
    const second = await download(design.id, ip)
    expect(second.status).toBe(200)
    const b = new Uint8Array(await second.arrayBuffer())
    expect(storage.puts).toHaveLength(1) // nothing written again
    expect(fetched.length).toBe(pictureFetches) // no picture fetched again: not rebuilt
    expect(Buffer.from(b).equals(Buffer.from(a))).toBe(true)
  })

  it('a file built while a picture could not be loaded is served but never cached', async () => {
    picturesUp = false
    const res = await download(design.id, freshIp())
    expect(res.status).toBe(200)
    expect(storage.puts).toHaveLength(0)
  })

  it(`at most ${DOWNLOADS_PER_HOUR} downloads an hour per client address, then a clear 429 (other addresses unaffected)`, async () => {
    const ip = freshIp()
    for (let i = 0; i < DOWNLOADS_PER_HOUR; i++) expect((await download(design.id, ip)).status).toBe(200)
    const over = await download(design.id, ip)
    expect(over.status).toBe(429)
    expect(Number(over.headers.get('retry-after'))).toBeGreaterThan(0)
    const body = (await over.json()) as { error: { code: string; message: string } }
    expect(body.error.code).toBe('RATE_LIMITED')
    expect(body.error.message).toMatch(/try again later/i)
    const page = await download(design.id, ip, 'text/html')
    expect(page.status).toBe(429)
    expect(await page.text()).toContain('Please wait a little')
    expect((await download(design.id, freshIp())).status).toBe(200)
  })

  it('GET / lists exactly the free-download designs with their fonts and download URL', async () => {
    const res = await app.request('/api/v1/free-templates')
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toContain('public')
    const { data } = (await res.json()) as { data: { id: string; fonts: { heading: string; body: string }; downloadUrl: string }[] }
    expect(data.map((d) => d.id).sort()).toEqual(free.map((d) => d.id).sort())
    expect(data[0]!.fonts.heading).toBeTruthy()
    expect(data[0]!.downloadUrl).toMatch(/\/api\/v1\/free-templates\/[a-z0-9-]+\/download$/)
  })

  it('the picture loader reads only our own template photos (no other origin or path is ever fetched)', async () => {
    const base = vi.fn(async () => ({ data: 'image/jpeg;base64,', w: 1, h: 1 }))
    const { load, complete } = templatePictureLoader(base)
    expect(await load('http://169.254.169.254/latest/meta-data/')).toBeNull()
    expect(await load(`${new URL(env.WEB_URL).origin}/api/secret.jpg`)).toBeNull()
    expect(await load('https://example.com/template-assets/pitch-1.jpg')).toBeNull()
    expect(base).not.toHaveBeenCalled()
    expect(complete()).toBe(false)
    expect(await load(`${new URL(env.WEB_URL).origin}/template-assets/w1280/pitch-1.jpg`)).not.toBeNull()
    expect(base).toHaveBeenCalledTimes(1)
  })
})
