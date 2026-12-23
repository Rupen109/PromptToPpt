import { existsSync, readFileSync } from 'node:fs'
import { and, eq, inArray } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { db } from '../db/index.ts'
import { post } from '../db/schema.ts'
import { BLOG_ARTICLES } from './blog/index.ts'
import { GUIDES } from './guides.ts'
import { IMAGE_PATH, SHIPPED_IMAGE_PATH, SUMMARY_MAX, createPost, headings, publishProblem } from './posts.ts'
import { seedBlogDrafts } from './seed-blog.ts'

const PUBLIC = new URL('../../../../apps/web/public/', import.meta.url)
const slugs = BLOG_ARTICLES.map((a) => a.slug)
const FREE_TOOL_PAGES = new Set([...readFileSync(new URL('../../../../apps/web/lib/free-tool-list.ts', import.meta.url), 'utf8').matchAll(/href: '(\/free-tools\/[a-z0-9-]+)'/g)].map((m) => m[1]!))
const SITE_PAGES = new Set(['/pricing', '/templates', '/signup', '/ai-ppt-maker', '/free-tools', '/free-ppt-templates', '/ai-ppt-maker-for-students', '/gemini-ppt-maker', '/ppt-topics'])
// the comparison pages that exist (/alternatives/<slug>, one per tool in apps/web/lib/competitors.ts)
const ALTERNATIVE_PAGES = new Set(['/alternatives', ...[...readFileSync(new URL('../../../../apps/web/lib/competitors.ts', import.meta.url), 'utf8').matchAll(/^\s{4}slug: '([a-z0-9-]+)'/gm)].map((m) => `/alternatives/${m[1]}`)])
const ALLOWED_OUTSIDE = new Set(['www.iso.org', 'www.w3.org'])

describe('shipped blog articles', () => {
  it('are well formed: unique addresses, valid for the editor, search fields the right length, every picture exists, no placeholder left', () => {
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const a of BLOG_ARTICLES) {
      const ok = createPost.safeParse({ kind: 'blog', slug: a.slug, title: a.title, summary: a.summary, body: a.body, coverUrl: a.coverUrl, coverAlt: a.coverAlt, tags: a.tags, seoTitle: a.seoTitle, seoDescription: a.seoDescription })
      expect(ok.success, `${a.slug}: ${ok.success ? '' : ok.error.issues.map((i) => i.message).join('; ')}`).toBe(true)
      expect(publishProblem({ kind: 'blog', title: a.title, summary: a.summary, body: a.body, sourceUrl: null, section: null }), a.slug).toBeNull()
      expect(a.summary.length, a.slug).toBeLessThanOrEqual(SUMMARY_MAX.blog)
      // the site adds " | SlidesDone" (13 characters): the whole title must stay within 60
      expect(a.seoTitle.length + 13, `${a.slug} seoTitle`).toBeLessThanOrEqual(60)
      expect(a.seoDescription.length, `${a.slug} seoDescription`).toBeGreaterThanOrEqual(110)
      expect(a.seoDescription.length, `${a.slug} seoDescription`).toBeLessThanOrEqual(160)
      expect(a.coverAlt.length, a.slug).toBeGreaterThan(20)
      expect(SHIPPED_IMAGE_PATH.test(a.coverUrl) && !IMAGE_PATH.test(a.coverUrl), `${a.slug} cover`).toBe(true)
      expect(existsSync(new URL(a.coverUrl.slice(1), PUBLIC)), `${a.slug} cover file`).toBe(true)
      expect(a.body, a.slug).not.toMatch(/\[\[/) // no placeholder from a draft
      expect(a.body, a.slug).not.toMatch(/^#\s/m) // the title is the one H1
      const ids = headings(a.body).map((h) => h.id)
      expect(ids.filter((id, i) => ids.indexOf(id) !== i), `${a.slug}: two headings with the same text share one anchor`).toEqual([])
      expect(a.body, a.slug).not.toMatch(/<[a-z]/i) // Markdown only
      for (const [, src] of a.body.matchAll(/!\[[^\]]*\]\((\S+)/g)) {
        expect(src, a.slug).toMatch(/^\/(blog-media\/[\w-]+|guide-media)\/[\w-]+\.jpg$/)
        expect(existsSync(new URL(src!.slice(1), PUBLIC)), src).toBe(true)
      }
    }
  })

  it('keep to the product-claims register: no price or credit number, no timing promise, no claim the product does not meet', () => {
    for (const a of BLOG_ARTICLES) {
      const text = a.body
      // (prices change: an article may print them only with the day they were checked, written in the article itself, e.g. a comparison of plans)
      if (a.pricesCheckedOn) expect(text, `${a.slug}: prices without the day they were checked`).toContain(a.pricesCheckedOn)
      else expect(text, `${a.slug}: a price`).not.toMatch(/[$₹€£]\s?\d/)
      expect(text, `${a.slug}: a credit amount`).not.toMatch(/\b\d[\d,.]*\s+credits\b/i)
      expect(text, `${a.slug}: a timing promise`).not.toMatch(/\b(in (a few )?(seconds|minutes)|in under a minute|instantly|in a minute|within a minute)\b/i)
      expect(text, `${a.slug}: a claim the product does not meet`).not.toMatch(/without (a )?(watermark|login|sign-?up)|free export|exports? to google slides/i)
      // Edit with AI is on every plan (the free one included) since 2026-12-03: an article may not call it paid-only
      expect(text, `${a.slug}: Edit with AI as paid-only`).not.toMatch(/Edit with AI[^.\n]*(paid plans|Pro, Gold and Premium)/)
    }
  })

  it('link only to pages that exist, and to outside sites on the short allowed list', () => {
    for (const a of BLOG_ARTICLES) {
      for (const [, href] of a.body.matchAll(/(?<!!)\[[^\]]+\]\(([^)\s]+)/g)) {
        const url = href!
        if (/^https?:\/\//.test(url)) { expect(ALLOWED_OUTSIDE.has(new URL(url).hostname), `${a.slug}: outside link ${url}`).toBe(true); continue }
        const path = url.split('?')[0]!.split('#')[0]!
        const ok = SITE_PAGES.has(path) || FREE_TOOL_PAGES.has(path) || ALTERNATIVE_PAGES.has(path) || path === '/' ||
          (path.startsWith('/guides/') && GUIDES.some((g) => `/guides/${g.slug}` === path)) ||
          (path.startsWith('/blog/') && BLOG_ARTICLES.some((b) => `/blog/${b.slug}` === path))
        expect(ok, `${a.slug}: link to ${url} goes nowhere`).toBe(true)
      }
      // a sign-up link carries the cookie-free source tag of its own article, nothing else
      for (const [, tag] of a.body.matchAll(/\/signup\?from=([^)\s]+)/g)) expect(tag, a.slug).toBe(`blog-${a.slug}`)
    }
  })

  it('arrive as drafts, once, and never overwrite or unpublish what the owner did', async () => {
    await db.delete(post).where(and(eq(post.kind, 'blog'), inArray(post.slug, slugs)))
    expect(await seedBlogDrafts()).toBe(BLOG_ARTICLES.length)
    const rows = await db.select().from(post).where(and(eq(post.kind, 'blog'), inArray(post.slug, slugs)))
    expect(rows).toHaveLength(BLOG_ARTICLES.length)
    for (const r of rows) { expect(r.status).toBe('draft'); expect(r.publishedAt).toBeNull(); expect(r.authorName).toBe(BLOG_ARTICLES.find((x) => x.slug === r.slug)!.authorName ?? 'SlidesDone team') }
    expect(await seedBlogDrafts()).toBe(0)
    const first = BLOG_ARTICLES[0]!.slug
    await db.update(post).set({ title: 'Owner title', status: 'published', publishedAt: new Date(), authorName: 'A. Writer' }).where(and(eq(post.kind, 'blog'), eq(post.slug, first)))
    expect(await seedBlogDrafts()).toBe(0)
    const [kept] = await db.select().from(post).where(and(eq(post.kind, 'blog'), eq(post.slug, first)))
    expect(kept!.title).toBe('Owner title')
    expect(kept!.status).toBe('published')
    expect(kept!.authorName).toBe('A. Writer')
    await db.delete(post).where(and(eq(post.kind, 'blog'), inArray(post.slug, slugs)))
  })
})
