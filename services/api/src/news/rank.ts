import type { FeedItem } from './rss.ts'
import { keywords } from './signals.ts'

/** shopping lists, adverts and promos are never news ("deals" the shopping word; "a huge compute deal" is a real story, and so is "Microsoft deals with an outage") */
export const NOT_NEWS = /\b(deals\b(?!\s+with)|discounts?|coupons?|promo codes?|giveaways?|sponsored|advertorial|horoscope|best .{0,30} to buy|buying guide|sale ends)\b/i

export interface Signals { outlets: number; hnPoints: number; hnComments: number; searchTraffic: number }
export interface Weighed {
  item: FeedItem
  signals: Signals
  parts: { recency: number; coverage: number; discussion: number; search: number; lead: number }
  score: number
}

export const hoursOld = (item: FeedItem, now: Date) => Math.max(0, (now.getTime() - item.publishedAt.getTime()) / 3_600_000)
/** 1 for the first 4 hours, fading to 0 at 12 hours: "trending" is about today, not this week */
export const freshness = (h: number) => (h <= 4 ? 1 : h >= 12 ? 0 : 1 - (h - 4) / 8)

/** a cheap first score (no network): used to pick the few stories worth looking up */
export const preScore = (item: FeedItem, now: Date) => freshness(hoursOld(item, now)) * 60 + Math.max(0, 8 - item.position)

/**
 * The score of a story, up to 100: how many different outlets cover it (40, on a log scale: 50 outlets is full marks, so a story in 80 outlets does not tie with one in 20),
 * how fresh it is (25), how much people discussed it on Hacker News (20), whether it matches one of Google's top searches today (10) and whether its own feed leads with it (5).
 * Each part is written out in the log so the choice can be checked.
 */
export function weigh(item: FeedItem, s: Signals, now: Date): Weighed {
  const r1 = (n: number) => Math.round(n * 10) / 10
  const parts = {
    recency: r1(freshness(hoursOld(item, now)) * 25),
    coverage: r1(Math.min(1, Math.log(Math.max(1, s.outlets)) / Math.log(50)) * 40),
    discussion: r1(Math.min(1, Math.log10(1 + s.hnPoints + 2 * s.hnComments) / 2.7) * 20),
    search: s.searchTraffic > 0 ? 10 : 0,
    lead: Math.max(0, 5 - item.position),
  }
  return { item, signals: s, parts, score: r1(Object.values(parts).reduce((a, b) => a + b, 0)) }
}

const tokenSet = (t: string) => new Set(keywords(t))
export const similarity = (a: string, b: string): number => {
  const x = tokenSet(a), y = tokenSet(b)
  if (x.size === 0 || y.size === 0) return 0
  let both = 0
  for (const w of x) if (y.has(w)) both++
  return both / (x.size + y.size - both)
}
/** the same story as one posted lately (another outlet's headline for it, or the same story again) */
export const repeatsRecent = (title: string, recent: string[], limit = 0.45) => recent.some((r) => similarity(title, r) >= limit)
