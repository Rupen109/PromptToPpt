import { nanoid } from 'nanoid'
import { db } from '../db/index.ts'
import { post } from '../db/schema.ts'
import { BLOG_ARTICLES } from './blog/index.ts'
import { createPost, publishProblem, readingMinutes } from './posts.ts'

/**
 * Puts the shipped blog articles (content/blog/) into Owner → Content as DRAFTS, never published: the owner reads each one, sets the byline if wanted, and publishes it (or
 * schedules it for its Tuesday). An article is inserted only when no blog post with its address exists yet; an existing row is never touched, so the owner's edits are kept and an
 * article the owner published stays published. (Deleting an article brings its draft back on the next deploy: unpublish it instead.) Runs with the migrations on every deploy
 * (db/migrate.ts). The same checks as the owner's editor apply, so a shipped article can always be saved and published from there too. Returns how many were added.
 */
export async function seedBlogDrafts(): Promise<number> {
  const now = new Date()
  const rows = BLOG_ARTICLES.map((a) => {
    const parsed = createPost.safeParse({ kind: 'blog', slug: a.slug, title: a.title, summary: a.summary, body: a.body, coverUrl: a.coverUrl, coverAlt: a.coverAlt, tags: a.tags, featured: a.featured, sortOrder: a.sortOrder, seoTitle: a.seoTitle, seoDescription: a.seoDescription, ...(a.authorName ? { authorName: a.authorName } : {}) })
    if (!parsed.success) throw new Error(`Blog article "${a.slug}" is not valid: ${parsed.error.issues.map((i) => i.message).join('; ')}`)
    const problem = publishProblem({ kind: 'blog', title: a.title, summary: a.summary, body: a.body, sourceUrl: null, section: null })
    if (problem) throw new Error(`Blog article "${a.slug}": ${problem}`)
    return {
      id: nanoid(16), kind: 'blog', slug: a.slug, title: a.title, summary: a.summary, body: a.body, coverUrl: a.coverUrl, coverAlt: a.coverAlt, tags: a.tags, featured: a.featured,
      sortOrder: a.sortOrder, seoTitle: a.seoTitle, seoDescription: a.seoDescription, authorName: a.authorName ?? 'SlidesDone team', status: 'draft', publishedAt: null,
      readingMinutes: readingMinutes(a.body), createdAt: now, updatedAt: now,
    }
  })
  if (!rows.length) return 0
  const added = await db.insert(post).values(rows).onConflictDoNothing({ target: [post.kind, post.slug] }).returning({ id: post.id })
  return added.length
}
