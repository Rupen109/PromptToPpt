import type { Metadata } from 'next'
import { BASE_PATH, type Full, hrefOf, shareImage, type Kind } from './content'
import { SITE_NAME, sentencesFit, titleFit, withShare } from './seo'

/** what a search result shows: about 60 characters of title and 160 of description */
const TITLE_MAX = 60
const DESCRIPTION_MAX = 160
const WHERE: Record<Kind, string> = { blog: 'SlidesDone Blog', news: 'SlidesDone Trending', guide: 'SlidesDone Guides' }
/** page title, description, canonical and social card of an article; posts that are not found are kept out of search */
export function articleMetadata(p: Full | null, kind: Kind): Metadata {
  if (!p) return { title: 'Not found', robots: { index: false } }
  const written = p.seoTitle || p.title
  // the brand follows the title only when the whole thing fits a search result (60 characters); a longer headline is cut at a word instead, without the brand
  const branded = `${written} | ${SITE_NAME}`
  const title = branded.length <= TITLE_MAX ? written : { absolute: titleFit(written, TITLE_MAX) }
  const shown = typeof title === 'string' ? title : title.absolute
  // as many whole sentences of the description (or the summary) as fit a search result
  const description = sentencesFit(p.seoDescription || p.summary, DESCRIPTION_MAX)
  const image = shareImage(p.coverUrl)
  return withShare({
    title,
    description,
    // a news item points to the news feed, not the blog's (which is empty)
    alternates: { canonical: hrefOf(p), ...(kind === 'news' ? { types: { 'application/rss+xml': [{ url: `${BASE_PATH.news}/rss.xml`, title: 'SlidesDone Trending' }] } } : {}) },
    openGraph: { type: 'article', title: shown, description, siteName: WHERE[kind], publishedTime: p.publishedAt ?? undefined, modifiedTime: p.updatedAt, authors: [p.authorName], tags: p.tags, ...(image ? { images: [{ url: image }] } : {}) },
    // always the large card: with no picture of our own the site's share picture (1200 x 630) is used (withShare)
    twitter: { title: shown, description, ...(image ? { images: [image] } : {}) },
  })
}
