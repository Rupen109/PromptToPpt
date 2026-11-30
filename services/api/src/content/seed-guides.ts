import { nanoid } from 'nanoid'
import { db } from '../db/index.ts'
import { post } from '../db/schema.ts'
import { GUIDES } from './guides.ts'
import { createPost, publishProblem, readingMinutes } from './posts.ts'

/**
 * Puts the shipped guides (content/guides.ts) on the website: each one is inserted, published, when no guide with its address exists yet. It never updates or
 * re-publishes an existing row, so the owner's edits in Owner → Content are kept, and an unpublished guide stays unpublished. (A deleted guide comes back on the
 * next deploy: unpublish it instead.) Runs with the migrations on every deploy (db/migrate.ts). Returns how many were added.
 */
export async function seedGuides(): Promise<number> {
  const now = new Date()
  const rows = GUIDES.map((g) => {
    // the same checks the owner's editor applies, so a shipped guide can always be saved and published from Owner → Content too
    const parsed = createPost.safeParse({ kind: 'guide', slug: g.slug, title: g.title, summary: g.summary, body: g.body, section: g.section, sortOrder: g.sortOrder, seoDescription: g.seoDescription })
    if (!parsed.success) throw new Error(`Guide "${g.slug}" is not valid: ${parsed.error.issues.map((i) => i.message).join('; ')}`)
    const problem = publishProblem({ kind: 'guide', title: g.title, summary: g.summary, body: g.body, sourceUrl: null, section: g.section })
    if (problem) throw new Error(`Guide "${g.slug}": ${problem}`)
    return { id: nanoid(16), kind: 'guide', slug: g.slug, title: g.title, summary: g.summary, body: g.body, section: g.section, sortOrder: g.sortOrder, seoDescription: g.seoDescription, status: 'published', publishedAt: now, readingMinutes: readingMinutes(g.body), createdAt: now, updatedAt: now }
  })
  const added = await db.insert(post).values(rows).onConflictDoNothing({ target: [post.kind, post.slug] }).returning({ id: post.id })
  return added.length
}
