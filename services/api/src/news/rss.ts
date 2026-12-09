import type { NewsSource } from './sources.ts'

export interface FeedItem {
  source: string // NewsSource.id
  sourceName: string
  title: string
  url: string
  /** the feed's own short description, tags removed: used to understand the story, never published */
  excerpt: string
  publishedAt: Date
  category: string
  /** the preview picture the feed itself names, if any */
  imageUrl: string | null
  /** 0 = first in its feed (feeds list their lead stories first) */
  position: number
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…' }
export const decode = (s: string): string =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') { const n = e[1]!.toLowerCase() === 'x' ? Number.parseInt(e.slice(2), 16) : Number.parseInt(e.slice(1), 10); return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m }
    return ENTITIES[e.toLowerCase()] ?? m
  })
const unCdata = (s: string) => s.replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, '$1')
export const plain = (s: string): string => decode(unCdata(s).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim()

function tag(block: string, name: string): string {
  const m = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i').exec(block)
  return m ? unCdata(m[1]!).trim() : ''
}
function attr(block: string, tagName: string, attrName: string, where?: RegExp): string | null {
  for (const m of block.matchAll(new RegExp(`<${tagName}\\s[^>]*>`, 'gi'))) {
    if (where && !where.test(m[0])) continue
    const a = new RegExp(`${attrName}="([^"]+)"`, 'i').exec(m[0])
    if (a) return decode(a[1]!)
  }
  return null
}

/** reads an RSS 2.0 feed; items without a title, an https link or a valid date are dropped */
export function parseFeed(xml: string, src: Pick<NewsSource, 'id' | 'name'>): FeedItem[] {
  const out: FeedItem[] = []
  const items = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? []
  items.forEach((block) => {
    const title = plain(tag(block, 'title'))
    const url = decode(plain(tag(block, 'link')))
    const when = new Date(plain(tag(block, 'pubDate')))
    if (!title || !/^https:\/\//i.test(url) || Number.isNaN(when.getTime())) return
    const image = attr(block, 'media:content', 'url', /medium="image"|type="image/i) ?? attr(block, 'media:thumbnail', 'url') ?? attr(block, 'enclosure', 'url', /type="image/i)
    out.push({ source: src.id, sourceName: src.name, title, url, excerpt: plain(tag(block, 'description')).slice(0, 400), publishedAt: when, category: plain(tag(block, 'category')).slice(0, 60), imageUrl: image && /^https:\/\//i.test(image) ? image : null, position: out.length })
  })
  return out
}

/** the top searches of Google Trends' feed: the search words with how big they are ("200+", "1M+") */
export function parseTrends(xml: string): { term: string; traffic: number }[] {
  const out: { term: string; traffic: number }[] = []
  for (const block of xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? []) {
    const term = plain(tag(block, 'title'))
    const raw = plain(tag(block, 'ht:approx_traffic')).replace(/[+,\s]/g, '').toUpperCase()
    const n = Number.parseFloat(raw) * (raw.endsWith('M') ? 1_000_000 : raw.endsWith('K') ? 1000 : 1)
    if (term) out.push({ term, traffic: Number.isFinite(n) ? n : 0 })
  }
  return out
}

/** the outlets named in a Google News search result */
export function parseNewsOutlets(xml: string): string[] {
  const names = new Set<string>()
  for (const block of xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? []) { const n = plain(tag(block, 'source')); if (n) names.add(n.toLowerCase()) }
  return [...names]
}
