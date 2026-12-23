import geminiNotebook from './gemini-notebook.ts'
import metaMuseIndia from './meta-muse-india.ts'

/**
 * Trending items that ship with the code (owner's request, 2026-12-24: a Trending post on Gemini Notebook). The daily desk (news/desk.ts) writes from feeds by itself; these are
 * the ones written by hand, from the company's OWN announcement pages, for a story the owner picks. They arrive in Owner → Content as DRAFTS (seed-news.ts) and the owner
 * publishes them. The parts are the desk's own (news/write.ts renderBody), so a shipped item reads exactly like a desk item: summary, key points, background, why it matters, words.
 */
export interface ShippedNews {
  slug: string
  /** the headline, 45-62 characters like the desk's */
  title: string
  /** 200-440 characters; the first sentence makes sense alone (it is the search description) */
  summary: string
  keyPoints: string[]
  background: string[]
  why: string
  terms: { term: string; meaning: string }[]
  tags: string[]
  /** our own picture in apps/web/public/blog-media/<slug>/ */
  coverUrl: string
  coverAlt: string
  /** the company's own page the facts were read on (shown to the owner only, like a desk item's) */
  sourceName: string
  sourceUrl: string
}

export const SHIPPED_NEWS: ShippedNews[] = [geminiNotebook, metaMuseIndia]
