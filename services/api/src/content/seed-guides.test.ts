import { existsSync } from 'node:fs'
import { and, eq, inArray } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { db } from '../db/index.ts'
import { post } from '../db/schema.ts'
import { GUIDES } from './guides.ts'
import { SUMMARY_MAX } from './posts.ts'
import { seedGuides } from './seed-guides.ts'

const MEDIA = new URL('../../../../apps/web/public/guide-media/', import.meta.url)
const slugs = GUIDES.map((g) => g.slug)

describe('shipped guides', () => {
  it('are well formed: unique addresses, short summaries, every picture and video exists (videos with their poster)', () => {
    expect(new Set(slugs).size).toBe(slugs.length)
    // the website lists sections by their lowest number and guides by number: the file's order is the order on the site
    expect(GUIDES.map((g) => g.sortOrder)).toEqual([...GUIDES].map((g) => g.sortOrder).sort((a, b) => a - b))
    for (const g of GUIDES) {
      expect(g.summary.length, g.slug).toBeLessThanOrEqual(SUMMARY_MAX.guide)
      expect(g.seoDescription.length, g.slug).toBeLessThanOrEqual(170)
      expect(g.body, g.slug).not.toMatch(/<[a-z]/i) // Markdown only, no raw HTML
      for (const [, src] of g.body.matchAll(/!\[[^\]]*\]\((\S+)/g)) {
        expect(src, g.slug).toMatch(/^\/guide-media\/[\w-]+\.(jpg|mp4)$/)
        expect(existsSync(new URL(src!.slice('/guide-media/'.length), MEDIA)), src).toBe(true)
        if (src!.endsWith('.mp4')) expect(existsSync(new URL(src!.slice('/guide-media/'.length).replace(/\.mp4$/, '.jpg'), MEDIA)), `${src} poster`).toBe(true)
      }
      // a guide named in the text ("see *Edit with AI*") is one that exists
      for (const [, name] of g.body.matchAll(/see \*([^*]+)\*/gi)) expect(GUIDES.some((o) => o.title === name || o.title.startsWith(name!)), `${g.slug} → ${name}`).toBe(true)
    }
  })

  it('are added published once, and never overwrite what the owner changed', async () => {
    await db.delete(post).where(and(eq(post.kind, 'guide'), inArray(post.slug, slugs)))
    expect(await seedGuides()).toBe(GUIDES.length)
    const rows = await db.select().from(post).where(and(eq(post.kind, 'guide'), inArray(post.slug, slugs)))
    expect(rows).toHaveLength(GUIDES.length)
    expect(rows.every((r) => r.status === 'published' && r.publishedAt && r.readingMinutes >= 1 && r.section)).toBe(true)

    const first = GUIDES[0]!.slug
    await db.update(post).set({ title: 'Owner title', status: 'draft' }).where(and(eq(post.kind, 'guide'), eq(post.slug, first)))
    expect(await seedGuides()).toBe(0)
    const [kept] = await db.select().from(post).where(and(eq(post.kind, 'guide'), eq(post.slug, first)))
    expect(kept!.title).toBe('Owner title')
    expect(kept!.status).toBe('draft')
  })
})
