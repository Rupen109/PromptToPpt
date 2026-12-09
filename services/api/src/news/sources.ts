/**
 * Where the daily news desk looks for stories. A source is only READ for its headline, a two-line excerpt and its preview picture (what any link preview shows):
 * the item that is posted is written fresh, in our own words, and always links to the original and names the publisher. Nothing is copied.
 * Change this list to add or drop a source; nothing else needs to know the names.
 */
export interface NewsSource {
  id: string
  name: string
  feed: string
  /** the publisher's own web addresses (the story page is only ever opened on these) */
  articleHosts: string[]
  /** where its preview pictures live: a picture is linked from here, never copied, and any other host is refused. Must also be allowed in scripts/csp.mjs (img-src). */
  imageHosts: string[]
}

export const NEWS_SOURCES: NewsSource[] = [
  { id: 'techcrunch', name: 'TechCrunch', feed: 'https://techcrunch.com/feed/', articleHosts: ['techcrunch.com'], imageHosts: ['techcrunch.com'] },
  { id: 'thehindu', name: 'The Hindu', feed: 'https://www.thehindu.com/sci-tech/technology/feeder/default.rss', articleHosts: ['www.thehindu.com', 'thehindu.com'], imageHosts: ['th-i.thgim.com'] },
]

/** the demand signals (free, no key): Google News search (how many outlets cover it), Hacker News (how many people discussed it), Google's daily top searches */
export const GOOGLE_NEWS_SEARCH = 'https://news.google.com/rss/search'
export const HN_SEARCH = 'https://hn.algolia.com/api/v1/search'
export const TRENDS_FEEDS = ['https://trends.google.com/trending/rss?geo=US', 'https://trends.google.com/trending/rss?geo=IN']

/** YouTube's thumbnail host (used only when a story has a video and no other picture) */
export const VIDEO_THUMB_HOST = 'i.ytimg.com'

export const hostOk = (url: string, hosts: string[]): boolean => {
  try { const u = new URL(url); return u.protocol === 'https:' && hosts.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`)) } catch { return false }
}
