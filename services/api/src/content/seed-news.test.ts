import { existsSync } from 'node:fs'
import { and, eq, inArray } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { db } from '../db/index.ts'
import { post } from '../db/schema.ts'
import { SHIPPED_NEWS } from './news/index.ts'
import { SUMMARY_MAX } from './posts.ts'
import { seedNewsDrafts, shippedNewsBody } from './seed-news.ts'

const PUBLIC = new URL('../../../../apps/web/public/', import.meta.url)
const slugs = SHIPPED_NEWS.map((n) => n.slug)

describe('shipped Trending items', () => {
  it('follow the desk\'s shape: headline and summary lengths, 3-4 key points, 3 background paragraphs, our own picture, no price or timing promise', () => {
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const n of SHIPPED_NEWS) {
      expect(n.title.length, n.slug).toBeGreaterThanOrEqual(45)
      expect(n.title.length, n.slug).toBeLessThanOrEqual(62)
      expect(n.summary.length, n.slug).toBeGreaterThanOrEqual(200)
      expect(n.summary.length, n.slug).toBeLessThanOrEqual(Math.min(440, SUMMARY_MAX.news))
      expect(n.keyPoints.length, n.slug).toBeGreaterThanOrEqual(3)
      expect(n.keyPoints.length, n.slug).toBeLessThanOrEqual(4)
      expect(n.background.length, n.slug).toBe(3)
      expect(n.why.length, n.slug).toBeLessThanOrEqual(220)
      expect(existsSync(new URL(`.${n.coverUrl}`, PUBLIC)), `${n.slug} cover`).toBe(true)
      expect(n.sourceUrl, n.slug).toMatch(/^https:\/\//)
      const text = [n.title, n.summary, shippedNewsBody(n)].join('\n')
      expect(text, n.slug).not.toMatch(/[$₹€£]\s?\d/)
      expect(text, n.slug).not.toMatch(/\b(in (a few )?(seconds|minutes)|instantly)\b/i)
      expect(shippedNewsBody(n), n.slug).toMatch(/^## The key points/)
    }
  })

  it('arrive as trending drafts, once, and never overwrite what the owner did', async () => {
    await db.delete(post).where(and(eq(post.kind, 'news'), inArray(post.slug, slugs)))
    expect(await seedNewsDrafts()).toBe(SHIPPED_NEWS.length)
    const rows = await db.select().from(post).where(and(eq(post.kind, 'news'), inArray(post.slug, slugs)))
    expect(rows.every((r) => r.status === 'draft' && r.trending && !r.publishedAt)).toBe(true)
    await db.update(post).set({ status: 'published', publishedAt: new Date(), title: 'Owner edit' }).where(eq(post.id, rows[0]!.id))
    expect(await seedNewsDrafts()).toBe(0)
    const [again] = await db.select().from(post).where(eq(post.id, rows[0]!.id))
    expect(again!.title).toBe('Owner edit')
    expect(again!.status).toBe('published')
    await db.delete(post).where(and(eq(post.kind, 'news'), inArray(post.slug, slugs)))
  })
})
