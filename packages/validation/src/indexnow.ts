/**
 * IndexNow (indexnow.org): tells Bing, and the other search engines that share IndexNow (Yandex, Seznam, Naver, Yep), which pages of slidesdone.app are new,
 * changed or gone, the moment it happens, instead of waiting for their crawlers to come back. ChatGPT search and Microsoft Copilot answer from Bing's index.
 * Google does not use IndexNow (it reads the sitemap, submitted in Search Console 2026-12-11).
 *
 * The key is PUBLIC by design: the protocol proves we own the site by serving it at https://slidesdone.app/<key>.txt
 * (apps/web/public/<key>.txt; a test checks the file matches). It unlocks nothing. Changing it = new file + this constant, in one release.
 *
 * Two senders, one format (indexNowBody):
 *  - the API, when a blog post, news item or guide is published, changed, unpublished or deleted (services/api/src/content/indexnow.ts);
 *  - the deploy, for the pages whose sitemap date is newer than the previous release (scripts/indexnow-deploy.mjs).
 * Dependency-free on purpose: the deploy script imports this file directly with Node.
 */
export const INDEXNOW_KEY = '981f873357a8d5cc8e9dfb447ae36ce9'
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow'
/** the protocol's limit per request */
export const INDEXNOW_MAX_URLS = 10_000

export interface IndexNowBody { host: string; key: string; keyLocation: string; urlList: string[] }

// the standard URL class, present in every runtime this runs in (Node, browsers); declared here because this package compiles without DOM or Node types
interface WhatwgUrl { host: string; protocol: string; origin: string; href: string; hash: string }
declare const URL: new (url: string, base?: string | WhatwgUrl) => WhatwgUrl

/**
 * The request body for `urls` on the site at `siteUrl`: only absolute addresses on that same host (the protocol refuses the whole batch otherwise),
 * each once, at most INDEXNOW_MAX_URLS. Null when nothing is left to send.
 */
export function indexNowBody(siteUrl: string, urls: readonly string[]): IndexNowBody | null {
  const site = new URL(siteUrl)
  const seen = new Set<string>()
  for (const u of urls) {
    let url: WhatwgUrl
    try { url = new URL(u, site) } catch { continue }
    if (url.host !== site.host || url.protocol !== site.protocol) continue
    url.hash = ''
    seen.add(url.href)
    if (seen.size === INDEXNOW_MAX_URLS) break
  }
  if (!seen.size) return null
  const list = [...seen]
  return { host: site.host, key: INDEXNOW_KEY, keyLocation: `${site.origin}/${INDEXNOW_KEY}.txt`, urlList: list }
}

/** the pages of a sitemap whose <lastmod> is after `since` (pages without a date are left out: nothing says they changed) */
export function sitemapChangedSince(xml: string, since: Date): string[] {
  const out: string[] = []
  for (const m of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = /<loc>\s*([^<\s]+)\s*<\/loc>/.exec(m[1]!)?.[1]
    const mod = /<lastmod>\s*([^<\s]+)\s*<\/lastmod>/.exec(m[1]!)?.[1]
    if (!loc || !mod) continue
    const t = Date.parse(mod)
    if (Number.isFinite(t) && t > since.getTime()) out.push(loc.replace(/&amp;/g, '&'))
  }
  return out
}
