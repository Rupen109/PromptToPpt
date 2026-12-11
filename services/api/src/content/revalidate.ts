import { env } from '../env.ts'
import { submitToIndexNow } from './indexnow.ts'

/** the website address of each kind of post (news moved from /news to /trending on 2026-12-03; /news only redirects) */
const BASE: Record<string, string> = { blog: '/blog', news: '/trending', guide: '/guides' }

/** the website pages a post shows up on: its own page, its list and the feeds */
export const pathsFor = (kind: string, slug: string) => { const base = BASE[kind] ?? `/${kind}`; return [base, `${base}/${slug}`, ...(kind === 'guide' ? [] : [`${base}/rss.xml`]), '/sitemap.xml'] }

/**
 * Tell the website that blog / news / guides changed so it rebuilds those pages now. Best effort: if the website is down or the hook is not set up,
 * nothing breaks, the pages just refresh when their cache runs out (about a minute). The website also loads the given pages once so the next visitor gets the new version.
 */
export async function notifyWebsite(paths: string[] = []): Promise<void> {
  if (!env.WEB_REVALIDATE_URL || !env.REVALIDATE_SECRET) return
  try {
    await fetch(env.WEB_REVALIDATE_URL, { method: 'POST', headers: { 'x-revalidate-secret': env.REVALIDATE_SECRET, 'Content-Type': 'application/json' }, body: JSON.stringify({ paths }), signal: AbortSignal.timeout(10_000) })
  } catch (e) {
    console.warn('[content] website refresh failed:', (e as Error).message)
  }
}

/**
 * A post was published, changed, unpublished or deleted: refresh the website first (so the new version is what gets fetched), then tell the search
 * engines that read IndexNow (Bing, which ChatGPT search and Copilot use) to come and read those pages. Both are best effort and never throw.
 */
export async function announceContent(paths: string[], opts: { scheduled?: boolean } = {}): Promise<void> {
  await notifyWebsite(paths)
  // a post scheduled for later is not on the website yet: announcing it now would send Bing to a missing page (the sitemap lists it once it is live)
  if (!opts.scheduled) await submitToIndexNow(paths)
}
