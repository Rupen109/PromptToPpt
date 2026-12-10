import { API_URL, SITE_URL } from './env'

/** Blog, news and guides are written in the owner dashboard and read here from the API (cached for a minute so the site stays fast). */
export type Kind = 'blog' | 'news' | 'guide'
export interface Card {
  id: string; kind: Kind; slug: string; title: string; summary: string; coverUrl: string | null; coverAlt: string | null; coverCredit: string | null; videoUrl: string | null; tags: string[]; section: string | null; sortOrder: number
  sourceName: string | null; trending: boolean; featured: boolean; authorName: string; publishedAt: string | null; updatedAt: string; readingMinutes: number; hasBody: boolean
}
export interface Full extends Card { body: string; seoTitle: string | null; seoDescription: string | null; headings: { level: 2 | 3; text: string; id: string }[]; related: Card[]; prev: Card | null; next: Card | null }
export interface Listing { items: Card[]; total: number; page: number; pages: number }
export interface GuideGroup { name: string; items: Card[] }

/** The blog's list page stays out of search results (and the sitemap) until it has at least this many articles: a page that says "coming soon" is a thin page. Each article is indexed from the day it is published. */
export const MIN_BLOG_POSTS_LISTED = 3

export const BASE_PATH: Record<Kind, string> = { blog: '/blog', news: '/trending', guide: '/guides' }

/** The topic a list page was opened with (`?tag=`), as the pages use it: lower case, at most 30 characters, empty means "no topic". */
export const tagOf = (raw: string | undefined): string | undefined => raw?.slice(0, 30).toLowerCase() || undefined
/** A topic view (`?tag=ai`) is a thin copy of the list: kept out of search results (links are still followed; robots.txt must not block it, or the canonical could not be read). */
export const tagViewRobots = (tag: string | undefined) => (tag ? { robots: { index: false, follow: true } } : {})
/** True when a topic was asked for that no story carries: a made-up address must answer 404, not an empty page that says 200. An unreachable tag list never counts (a failed lookup must not turn real pages into 404s). */
export const isUnknownTag = (tag: string | undefined, tags: { ok: true; data: { tag: string }[] } | { ok: false }): boolean => !!tag && tags.ok && !tags.data.some((t) => t.tag === tag)
/** the id of a YouTube address (watch or embed form), or null */
export const youtubeIdOf = (url: string | null): string | null => (url && /^https:\/\/(?:www\.)?youtube(?:-nocookie)?\.com\/(?:watch\?v=|embed\/)([A-Za-z0-9_-]{11})/.exec(url)?.[1]) || null
export const hrefOf = (c: Pick<Card, 'kind' | 'slug'>) => `${BASE_PATH[c.kind]}/${c.slug}`
/** pictures uploaded in the dashboard live on the API */
/** a picture that ships with the website itself (blog article covers): served from the website's own origin, not from the API */
const isShipped = (path: string) => path.startsWith('/blog-media/')
export const imageSrc = (path: string | null) => (path ? (isShipped(path) ? path : path.startsWith('/') ? `${API_URL}${path}` : path) : null)
export const absImage = (path: string | null) => imageSrc(path) ?? undefined
/**
 * A picture's address for what leaves the page: the social card (og:image, Twitter) and the structured data. Only OUR pictures (an upload, which is a path on our API) are
 * handed on. A news item's picture belongs to the publisher: the page shows it linked, credited and without a referrer, but its address is never put into share cards or
 * markup (it can break or be blocked, and it would name the publisher's host in our public data). Without one, those fall back to the site's own share picture.
 */
export const shareImage = (path: string | null): string | undefined => (path?.startsWith('/') ? `${isShipped(path) ? SITE_URL.replace(/\/$/, '') : API_URL}${path}` : undefined)
export const dateLabel = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '')

export async function fetchContent<T>(path: string, revalidate = 60): Promise<{ ok: true; data: T } | { ok: false; status: number }> {
  try {
    const r = await fetch(`${API_URL}/api/v1/content${path}`, { next: { revalidate, tags: ['content'] } })
    if (!r.ok) return { ok: false, status: r.status }
    return { ok: true, data: (await r.json()).data as T }
  } catch {
    return { ok: false, status: 0 } // the API is unreachable: pages show "back soon" instead of crashing the build
  }
}

export const listPosts = (kind: Kind, { tag, page = 1, pageSize = 12 }: { tag?: string; page?: number; pageSize?: number } = {}) =>
  fetchContent<Listing>(`/posts?kind=${kind}&page=${page}&pageSize=${pageSize}${tag ? `&tag=${encodeURIComponent(tag)}` : ''}`)
export const getPost = (kind: Kind, slug: string) => fetchContent<Full>(`/posts/${kind}/${encodeURIComponent(slug)}`)
export const getTags = (kind: Kind) => fetchContent<{ tag: string; count: number }[]>(`/tags?kind=${kind}`)
export const getTrending = () => fetchContent<Card[]>('/news/trending')
export const getGuides = () => fetchContent<GuideGroup[]>('/guides')
export const siteUrl = (path: string) => `${SITE_URL.replace(/\/$/, '')}${path}`
