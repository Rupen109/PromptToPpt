import { nanoid } from 'nanoid'
import { db } from '../db/index.ts'
import { post } from '../db/schema.ts'
import { renderBody } from '../news/write.ts'
import { SHIPPED_NEWS, type ShippedNews } from './news/index.ts'
import { createPost, publishProblem, readingMinutes } from './posts.ts'

/** the body a shipped item gets: the desk's own sections, so it reads like every other Trending item */
export const shippedNewsBody = (n: ShippedNews) => renderBody({ keyPoints: n.keyPoints, background: n.background, why: n.why, terms: n.terms })

/**
 * Puts the hand-written Trending items (content/news/) into Owner → Content as DRAFTS, marked trending: the owner reads each one and publishes it, and it then shows on /trending
 * like a desk item. Same rules as seed-blog.ts: inserted only when no news item with its address exists, an existing row is never touched. Runs with the migrations
 * (db/migrate.ts). Returns how many were added.
 */
export async function seedNewsDrafts(): Promise<number> {
  const now = new Date()
  const rows = SHIPPED_NEWS.map((n) => {
    const body = shippedNewsBody(n)
    const parsed = createPost.safeParse({ kind: 'news', slug: n.slug, title: n.title, summary: n.summary, body, coverUrl: n.coverUrl, coverAlt: n.coverAlt, tags: n.tags, sourceName: n.sourceName, sourceUrl: n.sourceUrl, trending: true })
    if (!parsed.success) throw new Error(`News item "${n.slug}" is not valid: ${parsed.error.issues.map((i) => i.message).join('; ')}`)
    const problem = publishProblem({ kind: 'news', title: n.title, summary: n.summary, body, sourceUrl: n.sourceUrl, section: null })
    if (problem) throw new Error(`News item "${n.slug}": ${problem}`)
    return {
      id: nanoid(16), kind: 'news', slug: n.slug, title: n.title, summary: n.summary, body, coverUrl: n.coverUrl, coverAlt: n.coverAlt, tags: n.tags, sourceName: n.sourceName,
      sourceUrl: n.sourceUrl, trending: true, featured: false, authorName: 'SlidesDone team', status: 'draft', publishedAt: null, readingMinutes: readingMinutes(body), createdAt: now, updatedAt: now,
    }
  })
  if (!rows.length) return 0
  const added = await db.insert(post).values(rows).onConflictDoNothing({ target: [post.kind, post.slug] }).returning({ id: post.id })
  return added.length
}
