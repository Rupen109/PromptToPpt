import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { INDEXNOW_ENDPOINT, INDEXNOW_KEY, indexNowBody, sitemapChangedSince } from '@prompttoppt/validation'
import { indexNowOn, submitToIndexNow } from './indexnow.ts'
import { pathsFor } from './revalidate.ts'

const SITE = 'https://slidesdone.app'
const publicDir = new URL('../../../../apps/web/public/', import.meta.url)

describe('IndexNow key file', () => {
  it('the website serves the key at /<key>.txt with exactly the key inside, and there is only one key file', () => {
    expect(INDEXNOW_KEY).toMatch(/^[a-f0-9]{32}$/)
    expect(readFileSync(new URL(`${INDEXNOW_KEY}.txt`, publicDir), 'utf8')).toBe(INDEXNOW_KEY)
    expect(readdirSync(publicDir).filter((f) => /^[a-f0-9]{32}\.txt$/.test(f))).toEqual([`${INDEXNOW_KEY}.txt`])
  })
})

describe('indexNowBody', () => {
  it('turns site paths into full addresses on our host, each once, with the key and where it lives', () => {
    expect(indexNowBody(SITE, ['/blog/a', '/blog/a', `${SITE}/trending/b#top`, '/'])).toEqual({
      host: 'slidesdone.app', key: INDEXNOW_KEY, keyLocation: `${SITE}/${INDEXNOW_KEY}.txt`,
      urlList: [`${SITE}/blog/a`, `${SITE}/trending/b`, `${SITE}/`],
    })
  })
  it('drops other hosts and http (the protocol refuses the whole batch for one foreign address)', () => {
    expect(indexNowBody(SITE, ['https://evil.example/x', 'http://slidesdone.app/y', 'https://app.slidesdone.app/z'])).toBeNull()
    expect(indexNowBody(SITE, [])).toBeNull()
  })
  it('stops at the 10,000-address limit', () => {
    expect(indexNowBody(SITE, Array.from({ length: 10_050 }, (_, i) => `/p${i}`))!.urlList).toHaveLength(10_000)
  })
})

describe('sitemapChangedSince', () => {
  const xml = `<?xml version="1.0"?><urlset>
    <url><loc>https://slidesdone.app</loc><lastmod>2026-12-11T06:17:54.000Z</lastmod></url>
    <url><loc>https://slidesdone.app/pricing</loc><lastmod>2026-12-01T00:00:00.000Z</lastmod></url>
    <url><loc>https://slidesdone.app/about</loc></url>
    <url><loc>https://slidesdone.app/a?x=1&amp;y=2</loc><lastmod>2026-12-11T00:00:00Z</lastmod></url>
  </urlset>`
  it('keeps only pages dated after the previous release; undated pages are not claimed as changed', () => {
    expect(sitemapChangedSince(xml, new Date('2026-12-10T00:00:00Z'))).toEqual(['https://slidesdone.app', 'https://slidesdone.app/a?x=1&y=2'])
    expect(sitemapChangedSince(xml, new Date('2027-01-01T00:00:00Z'))).toEqual([])
  })
})

describe('submitToIndexNow', () => {
  const capture = () => {
    const calls: { url: string; body: { urlList: string[]; key: string; host: string } }[] = []
    const send = async (url: string, init: RequestInit) => { calls.push({ url, body: JSON.parse(String(init.body)) }); return new Response(null, { status: 202 }) }
    return { calls, send }
  }

  it('is on only for the live site (APP_ENV=production on https), so laptops and tests never announce anything', () => {
    expect(indexNowOn({ APP_ENV: 'production', WEB_URL: 'https://slidesdone.app' })).toBe(true)
    expect(indexNowOn({ APP_ENV: 'development', WEB_URL: 'https://slidesdone.app' })).toBe(false)
    expect(indexNowOn({ APP_ENV: 'production', WEB_URL: 'http://localhost:3100' })).toBe(false)
  })

  it('off: sends nothing (the default in tests)', async () => {
    const { calls, send } = capture()
    expect(await submitToIndexNow(['/blog/x'], { send })).toBe('off')
    expect(calls).toHaveLength(0)
  })

  it('a published news item: its own page and the Trending list are announced at their real /trending addresses; feeds and the sitemap are left out', async () => {
    const { calls, send } = capture()
    expect(await submitToIndexNow([...pathsFor('news', 'big-story'), '/trending'], { on: true, siteUrl: SITE, send })).toBe('sent')
    expect(calls).toHaveLength(1)
    expect(calls[0]!.url).toBe(INDEXNOW_ENDPOINT)
    expect(calls[0]!.body.urlList).toEqual([`${SITE}/trending`, `${SITE}/trending/big-story`])
    expect(calls[0]!.body).toMatchObject({ host: 'slidesdone.app', key: INDEXNOW_KEY })
  })

  it('a refusal or a network failure is logged, never thrown (publishing must not fail because Bing is down)', async () => {
    expect(await submitToIndexNow(['/blog/x'], { on: true, siteUrl: SITE, send: async () => new Response('bad key', { status: 403 }) })).toBe('failed')
    expect(await submitToIndexNow(['/blog/x'], { on: true, siteUrl: SITE, send: async () => { throw new Error('offline') } })).toBe('failed')
  })
})

describe('pathsFor', () => {
  it('news lives at /trending (since 2026-12-03); /news only redirects', () => {
    expect(pathsFor('news', 's')).toEqual(['/trending', '/trending/s', '/trending/rss.xml', '/sitemap.xml'])
    expect(pathsFor('guide', 'g')).toEqual(['/guides', '/guides/g', '/sitemap.xml'])
    expect(pathsFor('blog', 'b')).toEqual(['/blog', '/blog/b', '/blog/rss.xml', '/sitemap.xml'])
  })
})
