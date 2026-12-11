import { and, desc, eq, isNotNull } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { db } from '../db/index.ts'
import { newsRun, post } from '../db/schema.ts'
import { gateway } from '../ai/gateway.ts'
import { alertOwner, ownerAddress } from '../alerts/owner-alerts.ts'
import { freeSlug } from '../content/slug.ts'
import { readingMinutes } from '../content/posts.ts'
import { announceContent, pathsFor } from '../content/revalidate.ts'
import { sendMail } from '../lib/mailer.ts'
import { getText, type Getter } from './fetch.ts'
import { NOT_NEWS, hoursOld, preScore, repeatsRecent, similarity, weigh, type Weighed } from './rank.ts'
import { parseFeed, type FeedItem } from './rss.ts'
import { hnAttention, outletsCovering, searchHit, trendingSearches } from './signals.ts'
import { NEWS_SOURCES } from './sources.ts'
import { previewOf } from './unfurl.ts'
import { renderBody, writeNews, type WriteDeps } from './write.ts'

/**
 * THE DAILY NEWS DESK. Once a day (and on the owner's request): read the sources' feeds, look up which stories people are actually covering, discussing and
 * searching for, pick the strongest one that was not posted yet, write it fresh in our own words with the facts of the feed only, link the original and its
 * preview, publish it on /trending and tell the owner what was chosen and why. One row of news_run per India day makes a second post that day impossible.
 */
export interface DeskDeps { get: Getter; write: WriteDeps; now: () => Date; mailOwner: (subject: string, text: string) => Promise<void> }

const defaultDeps = (): DeskDeps => ({
  get: getText,
  write: { run: (input) => gateway.run(input as never) as never, verify: (input) => gateway.run(input as never) as never },
  now: () => new Date(),
  mailOwner: async (subject, text) => { const to = await ownerAddress(); if (to) await sendMail({ to, subject, text }).catch((e) => console.error('[news desk mail]', (e as Error).message)) },
})

export const indiaDay = (d: Date) => new Date(d.getTime() + 5.5 * 3_600_000).toISOString().slice(0, 10)
/** a story must be at most this old; only when NOTHING qualifies inside it (a quiet morning) is the window widened, once, so the day is not left without a post */
const MAX_AGE_HOURS = 12
const WIDEST_AGE_HOURS = 24
const MIN_EXCERPT = 60
const LOOK_UP = 12
export const WRITE_TRIES = 6
const MAX_ATTEMPTS_A_DAY = 3
const RETRY_AFTER_MS = 30 * 60_000
const WEB = 'https://slidesdone.app'

const stripUrl = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/[?#].*$/, '').replace(/\/$/, '')

async function pool<T, R>(items: T[], size: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length)
  let next = 0
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => { for (let i = next++; i < items.length; i = next++) out[i] = await fn(items[i]!) }))
  return out
}

export type DeskResult =
  | { status: 'published'; postId: string; slug: string; headline: string }
  | { status: 'already'; postId: string | null }
  | { status: 'busy' | 'waiting' | 'gave-up' }
  | { status: 'failed'; error: string }

const brief = (w: Weighed, now: Date) => ({ title: w.item.title, source: w.item.source, url: w.item.url, hoursOld: Math.round(hoursOld(w.item, now) * 10) / 10, score: w.score, parts: w.parts, signals: w.signals })

export async function runNewsDesk(opts: { replace?: boolean; deps?: Partial<DeskDeps> } = {}): Promise<DeskResult> {
  const deps: DeskDeps = { ...defaultDeps(), ...opts.deps }
  const now = deps.now()
  const day = indiaDay(now)

  // ── one run a day: the row of the day is the lock (a restart, a second server or a double click cannot post twice)
  let runId = nanoid(12)
  let attempts = 1
  const claimed = await db.insert(newsRun).values({ id: runId, day, status: 'running', log: { attempts: 1 }, createdAt: now }).onConflictDoNothing({ target: newsRun.day }).returning({ id: newsRun.id })
  if (claimed.length === 0) {
    const [cur] = await db.select().from(newsRun).where(eq(newsRun.day, day)).limit(1)
    if (!cur) return { status: 'busy' }
    const prev = ((cur.log as { attempts?: number } | null)?.attempts ?? 1)
    if (cur.status === 'published' && !opts.replace) return { status: 'already', postId: cur.postId }
    if (cur.status === 'running' && now.getTime() - cur.createdAt.getTime() < 15 * 60_000) return { status: 'busy' }
    if (cur.status === 'failed' && !opts.replace) {
      if (prev >= MAX_ATTEMPTS_A_DAY) return { status: 'gave-up' }
      if (cur.finishedAt && now.getTime() - cur.finishedAt.getTime() < RETRY_AFTER_MS) return { status: 'waiting' }
    }
    const took = await db.update(newsRun).set({ status: 'running', createdAt: now, finishedAt: null, error: null, log: { attempts: prev + 1 } }).where(and(eq(newsRun.id, cur.id), eq(newsRun.status, cur.status))).returning({ id: newsRun.id })
    if (took.length === 0) return { status: 'busy' }
    runId = cur.id
    attempts = prev + 1
    if (opts.replace && cur.postId) { // "post another one": the earlier one of the day is taken down first
      const [old] = await db.update(post).set({ status: 'draft', updatedAt: new Date() }).where(eq(post.id, cur.postId)).returning({ kind: post.kind, slug: post.slug })
      if (old) await announceContent(pathsFor(old.kind, old.slug))
    }
  }

  const finish = async (status: 'published' | 'failed' | 'skipped', patch: { postId?: string; error?: string; log?: unknown }) =>
    void (await db.update(newsRun).set({ status, finishedAt: deps.now(), ...(patch.postId ? { postId: patch.postId } : {}), ...(patch.error ? { error: patch.error.slice(0, 500) } : {}), ...(patch.log !== undefined ? { log: patch.log } : {}) }).where(eq(newsRun.id, runId)))
  const fail = async (error: string, log?: unknown): Promise<DeskResult> => {
    await finish('failed', { error, log: { attempts, ...(log as object | undefined) } })
    if (attempts >= MAX_ATTEMPTS_A_DAY) await alertOwner('news-desk-failed', 'The daily news item could not be posted', [`The news desk tried ${attempts} times today and could not post: ${error}`, 'Nothing was published. You can post one by hand (Dashboard → Content → News) or try again tomorrow.'], 12 * 3600_000)
    return { status: 'failed', error }
  }

  try {
    // ── 1. read the feeds
    const feeds = await Promise.allSettled(NEWS_SOURCES.map(async (s) => parseFeed(await deps.get(s.feed, { maxBytes: 1_500_000 }), s)))
    const all: FeedItem[] = feeds.flatMap((f) => (f.status === 'fulfilled' ? f.value : []))
    const feedErrors = feeds.map((f, i) => (f.status === 'rejected' ? `${NEWS_SOURCES[i]!.id}: ${String((f.reason as Error)?.message ?? f.reason).slice(0, 80)}` : null)).filter(Boolean)
    if (all.length === 0) return await fail(`no source answered (${feedErrors.join('; ')})`)

    // ── 2. what is eligible: fresh, real news, not posted before, not the same story as a recent one
    const posted = await db.select({ url: post.sourceUrl, title: post.title, at: post.createdAt }).from(post).where(and(eq(post.kind, 'news'), isNotNull(post.sourceUrl))).orderBy(desc(post.createdAt)).limit(600)
    const seen = new Set(posted.map((p) => stripUrl(p.url ?? '')))
    const weekAgo = now.getTime() - 7 * 24 * 3600_000
    const recentTitles = posted.filter((p) => p.at.getTime() >= weekAgo).map((p) => p.title)
    const pick = (maxAge: number): FeedItem[] => {
      const out: FeedItem[] = []
      for (const it of [...all].sort((a, b) => preScore(b, now) - preScore(a, now))) {
        const age = hoursOld(it, now)
        if (it.publishedAt.getTime() > now.getTime() + 3_600_000 || age > maxAge) continue
        if (it.excerpt.length < MIN_EXCERPT) continue // too little text to write from without guessing
        if (NOT_NEWS.test(it.title) || seen.has(stripUrl(it.url)) || repeatsRecent(it.title, recentTitles)) continue
        if (out.some((e) => similarity(e.title, it.title) >= 0.6)) continue // the same story from the other outlet: the better-placed one stays
        out.push(it)
      }
      return out
    }
    let eligible = pick(MAX_AGE_HOURS)
    let widened = false
    if (eligible.length === 0) { eligible = pick(WIDEST_AGE_HOURS); widened = eligible.length > 0 }
    if (eligible.length === 0) return await fail('no fresh story that was not already posted')

    // ── 3. look up what people do with the best few: outlets covering it, Hacker News, Google's top searches
    const shortlist = eligible.slice(0, LOOK_UP)
    const trends = await trendingSearches(deps.get)
    const weighed = (await pool(shortlist, 4, async (it) => {
      const [outlets, hn] = await Promise.all([outletsCovering(it.title, deps.get), hnAttention(it.url, deps.get)])
      return weigh(it, { outlets, hnPoints: hn.points, hnComments: hn.comments, searchTraffic: searchHit(it.title, trends) }, now)
    })).sort((a, b) => b.score - a.score)
    const log = { attempts, feedErrors, widened, eligible: eligible.length, trends: trends.length, candidates: weighed.slice(0, 10).map((w) => brief(w, now)) }

    // ── 4. write the strongest one that can be written cleanly
    let chosen: Weighed | null = null
    let text: Awaited<ReturnType<typeof writeNews>> | null = null
    const refused: string[] = []
    for (const w of weighed.slice(0, WRITE_TRIES)) {
      const r = await writeNews(w.item, deps.write)
      if (r.out) { chosen = w; text = r; break }
      refused.push(`${w.item.title.slice(0, 60)}: ${r.why}`)
    }
    if (!chosen || !text?.out) return await fail(`no story could be written cleanly (${refused.join(' | ').slice(0, 300)})`, { ...log, refused })
    const out = text.out

    // ── 5. its preview (linked, never copied), then publish
    const src = NEWS_SOURCES.find((s) => s.id === chosen!.item.source)!
    const preview = await previewOf(chosen.item, src, deps.get)
    const body = renderBody(out)
    const slug = await freeSlug('news', out.headline)
    const id = nanoid(16)
    await db.insert(post).values({
      id, kind: 'news', slug, title: out.headline, summary: out.summary, body, tags: out.tags,
      coverUrl: preview.image, coverAlt: preview.image ? out.headline.slice(0, 160) : null, coverCredit: preview.imageCredit, videoUrl: preview.video,
      sourceName: chosen.item.sourceName, sourceUrl: chosen.item.url, trending: true, featured: false, authorName: 'SlidesDone team', readingMinutes: readingMinutes(body),
      status: 'published', publishedAt: now, createdAt: now, updatedAt: now,
    })
    await announceContent([...pathsFor('news', slug), '/trending'])
    await finish('published', { postId: id, log: { ...log, refused, chosen: brief(chosen, now), picture: !!preview.image, video: !!preview.video } })

    const c = chosen
    void deps.mailOwner(`Trending news posted: ${out.headline}`, [
      `Today's trending item is live: ${WEB}/trending/${slug}`,
      '',
      `Headline: ${out.headline}`,
      `From: ${c.item.sourceName} (${c.item.url})`,
      `Score ${c.score} of 100: covered by ${c.signals.outlets} outlet(s) ${c.parts.coverage}/35, fit for IT / business readers ${c.parts.audience}/20, fresh ${c.parts.recency}/20, Hacker News ${c.signals.hnPoints} points / ${c.signals.hnComments} comments ${c.parts.discussion}/15, Google top search ${c.parts.search}/5, lead story ${c.parts.lead}/5.`,
      `Picture: ${preview.image ? preview.imageCredit : 'none'}. Video: ${preview.video ? 'yes' : 'none'}.`,
      '',
      'Not right? Dashboard → Content → News → Unpublish, or edit it there. The runner-up stories and their scores are kept in the news log.',
    ].join('\n'))
    return { status: 'published', postId: id, slug, headline: out.headline }
  } catch (e) {
    return fail(String((e as Error).message ?? e))
  }
}
