import { GOOGLE_NEWS_SEARCH, HN_SEARCH, TRENDS_FEEDS } from './sources.ts'
import { parseNewsOutlets, parseTrends } from './rss.ts'
import type { Getter } from './fetch.ts'

const STOP = new Set('the a an and or of to in on at for with from by as is are was were be been it its this that these those after before over into than then new says say said will would could should has have had not but about up out more most how why what who when where which their they them his her our your you we i amid via per'.split(' '))

/** the words of a headline that say what it is about, in order, lower case */
export const keywords = (title: string): string[] => {
  const out: string[] = []
  for (const w of title.toLowerCase().replace(/[’']s\b/g, '').split(/[^a-z0-9$%.]+/)) {
    const t = w.replace(/^[.$]+|[.]+$/g, '')
    if (t.length >= 3 && !STOP.has(t) && !out.includes(t)) out.push(t)
  }
  return out
}

/** How many different outlets covered this story in the last two days (Google News search by its key words). 0 when the search failed: no signal, never a block. */
export async function outletsCovering(title: string, get: Getter): Promise<number> {
  const q = keywords(title).slice(0, 6).join(' ')
  if (!q) return 0
  try {
    const xml = await get(`${GOOGLE_NEWS_SEARCH}?q=${encodeURIComponent(`${q} when:2d`)}&hl=en-US&gl=US&ceid=US:en`, { timeoutMs: 9000, maxBytes: 400_000 })
    return parseNewsOutlets(xml).length
  } catch { return 0 }
}

/** Hacker News: the most points and comments any submission of this address got. */
export async function hnAttention(url: string, get: Getter): Promise<{ points: number; comments: number }> {
  try {
    const body = await get(`${HN_SEARCH}?query=${encodeURIComponent(url)}&restrictSearchableAttributes=url&tags=story&hitsPerPage=3`, { timeoutMs: 9000, maxBytes: 200_000, accept: 'application/json' })
    const hits = (JSON.parse(body) as { hits?: { url?: string; points?: number; num_comments?: number }[] }).hits ?? []
    const strip = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/[?#].*$/, '').replace(/\/$/, '')
    const same = hits.filter((h) => h.url && strip(h.url) === strip(url))
    return { points: Math.max(0, ...same.map((h) => h.points ?? 0)), comments: Math.max(0, ...same.map((h) => h.num_comments ?? 0)) }
  } catch { return { points: 0, comments: 0 } }
}

/** Google's top searches today (United States and India): the words people are searching for right now. */
export async function trendingSearches(get: Getter): Promise<{ term: string; traffic: number }[]> {
  const all = await Promise.allSettled(TRENDS_FEEDS.map((u) => get(u, { timeoutMs: 9000, maxBytes: 300_000 })))
  return all.flatMap((r) => (r.status === 'fulfilled' ? parseTrends(r.value) : []))
}

/** the size of the biggest top search that this headline is about (0 = none). A search matches when ALL its words are in the headline. */
export function searchHit(title: string, terms: { term: string; traffic: number }[]): number {
  const words = new Set(title.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean))
  let best = 0
  for (const t of terms) {
    const ws = t.term.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
    if (ws.length === 0 || (ws.length === 1 && ws[0]!.length < 5)) continue
    if (ws.every((w) => words.has(w))) best = Math.max(best, t.traffic || 1)
  }
  return best
}
