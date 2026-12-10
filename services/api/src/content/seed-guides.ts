import { and, eq, sql } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { db } from '../db/index.ts'
import { post } from '../db/schema.ts'
import { GUIDE_ADDITIONS } from './guide-additions.ts'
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

/**
 * Descriptions we shipped earlier and have since rewritten (2026-12-10, SEO audit: 80-109 characters is too short for a search result). A live row that still holds
 * exactly the old text gets the new one from guides.ts; any other text is the owner's (edited in Owner → Content) and is left alone, like everything else the seed
 * touches. The row's updatedAt is not changed: a description is not a change to the guide, so its sitemap date stays true. Delete the old texts once every
 * environment has deployed.
 */
const REPLACED_DESCRIPTIONS: Record<string, string> = {
  'make-a-deck-from-a-link': 'Make a presentation from a web page or a Google Docs, Sheets or Slides link in SlidesDone.',
  'make-a-deck-from-pictures-audio-video': 'Make a presentation from a photo, screenshot, audio recording, video or YouTube transcript with SlidesDone.',
  'research-with-wikipedia-and-the-web': 'Use Wikipedia and live web research as sources for a presentation in SlidesDone.',
  'ask-your-deck': 'Ask questions about your presentation and its sources with the SlidesDone Ask tab.',
  'animations-and-transitions': 'Add animations, slide transitions and Morph effects to a presentation in SlidesDone.',
  'change-templates-colours-and-fonts': 'Change the template, colour palette and fonts of a presentation in SlidesDone with the Style panel.',
  'your-brand-kit': 'Create a brand kit in SlidesDone with your logo, colours and fonts and apply it to any presentation.',
  'present-your-deck': 'Present a SlidesDone presentation full screen in the browser with speaker notes, a laser pointer and drawing.',
  'share-and-collaborate': 'Share a SlidesDone presentation, invite editors and viewers, and use comments to work together.',
  'export-your-presentation': 'Export a SlidesDone presentation to an editable PowerPoint (PPTX), PDF, PNG, JPG or HTML.',
  'history-and-versions': 'Use undo and version history in SlidesDone to go back to an earlier version of a presentation.',
  'use-your-own-powerpoint-design': 'Make new presentations in the design of your own PowerPoint or PDF with SlidesDone.',
}

/** Moves untouched live guides to their rewritten description. Runs with the migrations on every deploy. Returns how many rows changed. */
export async function upgradeGuideDescriptions(): Promise<number> {
  let changed = 0
  for (const g of GUIDES) {
    const was = REPLACED_DESCRIPTIONS[g.slug]
    if (!was || was === g.seoDescription) continue
    const done = await db.update(post).set({ seoDescription: g.seoDescription })
      .where(and(eq(post.kind, 'guide'), eq(post.slug, g.slug), eq(post.seoDescription, was))).returning({ id: post.id })
    changed += done.length
  }
  return changed
}

/**
 * Sentences we shipped that were wrong once the plans changed (2026-12-10, found while checking a blog article's claims): Edit with AI has been part of the FREE plan since
 * 2026-12-03 (migration 0065), but two guides still said it was paid-only. A live guide gets the corrected sentence only where it still holds the exact old one; any other text
 * is the owner's (edited in Owner → Content) and is left alone, like everything else the seed touches. Unlike a description, a changed sentence IS a change to the guide, so
 * its date moves. Delete an entry once every environment has deployed.
 */
const REPLACED_TEXT: { slug: string; from: string; to: string }[] = [
  { slug: 'plans-and-credits', from: 'A free account can build decks with AI and edit them in the editor. Presenting, sharing, exporting, Edit with AI and Ask are part of the paid plans, and a free deck carries a small SlidesDone mark.', to: 'A free account can build decks with AI, edit them in the editor and use Edit with AI. Presenting, sharing, exporting and Ask are part of the paid plans, and a free deck carries a small SlidesDone mark.' },
  { slug: 'plans-and-credits', from: '| Present, share, Edit with AI, Ask | yes | yes | yes |', to: '| Present, share, Ask | yes | yes | yes |' },
  { slug: 'edit-with-ai', from: '**Edit with AI** is an assistant that changes your deck when you ask. It is on the Pro, Gold and Premium plans.', to: '**Edit with AI** is an assistant that changes your deck when you ask. It is on every plan, the free one included, and each change uses credits.' },
]

/**
 * One-line summaries (the line under a guide's title and in the guide list) corrected in live guides that still have the old line word for word. An owner who rewrote a
 * summary keeps it. 2026-12-10: the speed said "about a minute" while the home page and site description say seconds (SEO audit #23); real runs: median 12 s, 3 in 4 under 30 s.
 */
const REPLACED_SUMMARY: { slug: string; from: string; to: string }[] = [
  { slug: 'make-your-first-presentation', from: 'Describe your topic in a sentence, check what the AI understood, press Start, and get a designed, editable deck in about a minute.', to: 'Describe your topic in a sentence, check what the AI understood, press Start, and get a designed, editable deck in under a minute.' },
]

/** Corrects the sentences above in untouched live guides. Runs with the migrations on every deploy. Returns how many rows changed. */
export async function upgradeGuideText(): Promise<number> {
  let changed = 0
  for (const r of REPLACED_TEXT) {
    const done = await db.update(post).set({ body: sql`replace(${post.body}, ${r.from}, ${r.to})`, updatedAt: new Date() })
      .where(and(eq(post.kind, 'guide'), eq(post.slug, r.slug), sql`position(${r.from} in ${post.body}) > 0`)).returning({ id: post.id })
    changed += done.length
  }
  for (const r of REPLACED_SUMMARY) {
    const done = await db.update(post).set({ summary: r.to, updatedAt: new Date() })
      .where(and(eq(post.kind, 'guide'), eq(post.slug, r.slug), eq(post.summary, r.from))).returning({ id: post.id })
    changed += done.length
  }
  // the sections added to nine short guides: appended to a live guide that still ends with the exact line they follow and does not have them yet
  for (const r of GUIDE_ADDITIONS) {
    const done = await db.update(post).set({ body: sql`${post.body} || ${r.add}`, updatedAt: new Date() })
      .where(and(eq(post.kind, 'guide'), eq(post.slug, r.slug), sql`right(${post.body}, ${r.after.length}) = ${r.after}`)).returning({ id: post.id })
    changed += done.length
  }
  return changed
}
