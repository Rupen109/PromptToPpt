import { existsSync } from 'node:fs'
import { and, eq, inArray } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { db } from '../db/index.ts'
import { post } from '../db/schema.ts'
import { GUIDE_ADDITIONS } from './guide-additions.ts'
import { GUIDES } from './guides.ts'
import { SUMMARY_MAX } from './posts.ts'
import { seedGuides, upgradeGuideDescriptions, upgradeGuideText } from './seed-guides.ts'
import { PLAN_SEED } from '../billing/seed.ts'

const MEDIA = new URL('../../../../apps/web/public/guide-media/', import.meta.url)
const slugs = GUIDES.map((g) => g.slug)

describe('shipped guides', () => {
  it('are well formed: unique addresses, short summaries, every picture and video exists (videos with their poster)', () => {
    expect(new Set(slugs).size).toBe(slugs.length)
    // the website lists sections by their lowest number and guides by number: the file's order is the order on the site
    expect(GUIDES.map((g) => g.sortOrder)).toEqual([...GUIDES].map((g) => g.sortOrder).sort((a, b) => a - b))
    for (const g of GUIDES) {
      expect(g.summary.length, g.slug).toBeLessThanOrEqual(SUMMARY_MAX.guide)
      // a search result shows about 160 characters: long enough to say something, short enough not to be cut
      expect(g.seoDescription.length, g.slug).toBeLessThanOrEqual(160)
      expect(g.seoDescription.length, g.slug).toBeGreaterThanOrEqual(110)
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

  it('moves an untouched old description to the rewritten one, and leaves one the owner wrote alone', async () => {
    await db.delete(post).where(and(eq(post.kind, 'guide'), inArray(post.slug, slugs)))
    await seedGuides()
    const old = 'Ask questions about your presentation and its sources with the SlidesDone Ask tab.'
    const mine = 'The owner wrote this description.'
    const edited = 'share-and-collaborate'
    await db.update(post).set({ seoDescription: old }).where(and(eq(post.kind, 'guide'), eq(post.slug, 'ask-your-deck')))
    await db.update(post).set({ seoDescription: mine }).where(and(eq(post.kind, 'guide'), eq(post.slug, edited)))
    const [before] = await db.select().from(post).where(and(eq(post.kind, 'guide'), eq(post.slug, 'ask-your-deck')))
    expect(await upgradeGuideDescriptions()).toBe(1)
    const [after] = await db.select().from(post).where(and(eq(post.kind, 'guide'), eq(post.slug, 'ask-your-deck')))
    expect(after!.seoDescription).toBe(GUIDES.find((g) => g.slug === 'ask-your-deck')!.seoDescription)
    expect(after!.updatedAt.getTime()).toBe(before!.updatedAt.getTime())
    const [kept] = await db.select().from(post).where(and(eq(post.kind, 'guide'), eq(post.slug, edited)))
    expect(kept!.seoDescription).toBe(mine)
    expect(await upgradeGuideDescriptions()).toBe(0) // nothing left to move
  })

  it('no guide says a plan lacks something the plan data gives it (Edit with AI is on the free plan since 2026-12-03)', () => {
    const starter = PLAN_SEED.find((p) => p.id === 'starter')!
    expect(starter.features.aiEdits).toBe(true)
    for (const g of GUIDES) {
      expect(g.body, `guide ${g.slug}`).not.toMatch(/Edit with AI[^.|\n]*(paid plans|Pro, Gold and Premium)/)
      expect(g.body, `guide ${g.slug}`).not.toMatch(/\|\s*Present, share, Edit with AI/)
    }
  })

  it('corrects an old sentence in an untouched live guide, keeps the owner\'s other edits, and is done after one pass', async () => {
    await db.delete(post).where(and(eq(post.kind, 'guide'), inArray(post.slug, slugs)))
    await seedGuides()
    const old = '**Edit with AI** is an assistant that changes your deck when you ask. It is on the Pro, Gold and Premium plans.'
    const [row] = await db.select().from(post).where(and(eq(post.kind, 'guide'), eq(post.slug, 'edit-with-ai')))
    const ownerNote = '\n\nOWNER NOTE: keep this line.'
    await db.update(post).set({ body: row!.body.replace(/\*\*Edit with AI\*\* is an assistant[^\n]*/, old) + ownerNote }).where(and(eq(post.kind, 'guide'), eq(post.slug, 'edit-with-ai')))
    expect(await upgradeGuideText()).toBe(1)
    const [after] = await db.select().from(post).where(and(eq(post.kind, 'guide'), eq(post.slug, 'edit-with-ai')))
    expect(after!.body).toContain('It is on every plan, the free one included')
    expect(after!.body).not.toContain('It is on the Pro, Gold and Premium plans.')
    expect(after!.body).toContain('OWNER NOTE: keep this line.')
    expect(await upgradeGuideText()).toBe(0)
  })

  it('corrects an old one-line summary in a live guide, but never one the owner rewrote', async () => {
    await db.delete(post).where(and(eq(post.kind, 'guide'), inArray(post.slug, slugs)))
    await seedGuides()
    const slug = 'make-your-first-presentation'
    const old = 'Describe your topic in a sentence, check what the AI understood, press Start, and get a designed, editable deck in about a minute.'
    await db.update(post).set({ summary: old }).where(and(eq(post.kind, 'guide'), eq(post.slug, slug)))
    expect(await upgradeGuideText()).toBe(1)
    const [after] = await db.select().from(post).where(and(eq(post.kind, 'guide'), eq(post.slug, slug)))
    expect(after!.summary).toBe(GUIDES.find((g) => g.slug === slug)!.summary)
    expect(after!.summary).not.toContain('about a minute')
    await db.update(post).set({ summary: 'My own line.' }).where(and(eq(post.kind, 'guide'), eq(post.slug, slug)))
    expect(await upgradeGuideText()).toBe(0)
    const [kept] = await db.select().from(post).where(and(eq(post.kind, 'guide'), eq(post.slug, slug)))
    expect(kept!.summary).toBe('My own line.')
  })

  it('the nine short guides are no longer thin, and their added sections claim nothing new', () => {
    expect(GUIDE_ADDITIONS).toHaveLength(9)
    for (const a of GUIDE_ADDITIONS) {
      const g = GUIDES.find((x) => x.slug === a.slug)!
      expect(g.body.split(/\s+/).length, `${a.slug} words`).toBeGreaterThanOrEqual(300)
      expect(g.body.endsWith(a.add), a.slug).toBe(true)
      expect(a.add, a.slug).not.toMatch(/\[\[|<[a-z]/i) // Markdown only, no placeholder
      expect(a.add, `${a.slug}: a link to a blog article that may not be published`).not.toMatch(/\]\(\/blog\//)
      expect(a.add, `${a.slug}: a price or credit amount`).not.toMatch(/[$₹€£]\s?\d|\b\d[\d,.]*\s+credits\b/i)
      expect(a.add, `${a.slug}: a timing promise`).not.toMatch(/\b(in (a few )?(seconds|minutes)|instantly)\b/i)
    }
  })

  it('appends the added sections once to an untouched live guide, and leaves a guide the owner changed at its end alone', async () => {
    await db.delete(post).where(and(eq(post.kind, 'guide'), inArray(post.slug, slugs)))
    await seedGuides()
    const [a, b] = [GUIDE_ADDITIONS[0]!, GUIDE_ADDITIONS[1]!]
    const rowOf = async (slug: string) => (await db.select().from(post).where(and(eq(post.kind, 'guide'), eq(post.slug, slug))))[0]!
    // an old row: the guide as first shipped (without the sections)
    const oldBody = (await rowOf(a.slug)).body.slice(0, -a.add.length)
    await db.update(post).set({ body: oldBody }).where(and(eq(post.kind, 'guide'), eq(post.slug, a.slug)))
    // a changed row: the owner rewrote the ending of the other one
    const ownerBody = (await rowOf(b.slug)).body.slice(0, -b.add.length).replace(b.after, 'The owner rewrote this ending.')
    await db.update(post).set({ body: ownerBody }).where(and(eq(post.kind, 'guide'), eq(post.slug, b.slug)))
    expect(await upgradeGuideText()).toBe(1)
    expect((await rowOf(a.slug)).body).toBe(oldBody + a.add)
    expect((await rowOf(b.slug)).body).toBe(ownerBody)
    expect(await upgradeGuideText()).toBe(0) // done: the sections are not added twice
    expect((await rowOf(a.slug)).body).toBe(oldBody + a.add)
  })
})
