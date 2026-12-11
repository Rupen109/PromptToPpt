import { INDEXNOW_ENDPOINT, indexNowBody } from '@prompttoppt/validation'
import { env } from '../env.ts'

type Send = (url: string, init: RequestInit) => Promise<Response>

/** only the live site announces itself: a laptop or a test server must never tell Bing about localhost pages or a second copy of the site */
export const indexNowOn = (e: { APP_ENV: string; WEB_URL: string } = env) => e.APP_ENV === 'production' && e.WEB_URL.startsWith('https://')

/**
 * Tell Bing (and the other IndexNow engines) that these website pages are new, changed or gone (packages/validation/src/indexnow.ts).
 * Best effort, like the website refresh: a failure is logged and nothing else happens; the pages are still found through the sitemap.
 * Paths may be site paths ('/blog/x') or full addresses; feeds and the sitemap are left out (engines read those on their own).
 */
export async function submitToIndexNow(paths: readonly string[], opts: { on?: boolean; siteUrl?: string; send?: Send } = {}): Promise<'sent' | 'off' | 'nothing' | 'failed'> {
  if (!(opts.on ?? indexNowOn())) return 'off'
  const body = indexNowBody(opts.siteUrl ?? env.WEB_URL, paths.filter((p) => !/\.xml$/.test(p)))
  if (!body) return 'nothing'
  try {
    const r = await (opts.send ?? fetch)(INDEXNOW_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(body), signal: AbortSignal.timeout(10_000) })
    // 200 = received, 202 = received and the key is still being checked; anything else is logged (403 key not found, 422 wrong host, 429 too many)
    if (r.status === 200 || r.status === 202) return 'sent'
    console.warn(`[indexnow] ${r.status} for ${body.urlList.length} page(s)`)
    return 'failed'
  } catch (e) {
    console.warn('[indexnow] not sent:', (e as Error).message)
    return 'failed'
  }
}
