import type { Metadata } from 'next'
import { SITE_URL } from './env'
import { modified } from './page-dates'

export const SITE_NAME = 'SlidesDone'
export const SUPPORT_MAIL = 'support@slidesdone.app'
/**
 * The brand's own address, written next to its name wherever the site says who it is (the About page, the FAQ's "What is SlidesDone?", llms.txt), and the name as it
 * is also written (the web address). Search and answer engines found other products under similar names (a brand search for "SlidesDone" returned a PowerPoint add-in
 * from another company, and "slidesdone.app" was read as another product), so the name always comes with the address. A fixed value, not the running site's address:
 * a local build says the same thing.
 */
export const BRAND_HOST = 'slidesdone.app'
export const BRAND_ALT_NAME = 'SlidesDone.app'
export const BRAND_FULL = `SlidesDone (${BRAND_HOST})`
/** THE one description of SlidesDone: the home page's meta description and the description in the organisation, website and product data (they must not differ) */
/** what SlidesDone does, one line each: the product's structured data and the About page */
export const FEATURES = ['AI presentation generation from a prompt, document, web page or video',
        'Editable slides (text, shapes, tables, charts, pictures) in the browser',
        'Designer templates, light and dark',
        'Export to PowerPoint (PPTX), PDF, PNG, JPG and HTML on paid plans',
        'Share links and live collaboration',] as const
export const SITE_DESCRIPTION = 'AI presentation maker and AI deck generator: type a topic or add a PDF, Word file or YouTube link and get a designed, editable deck in seconds. Start free.'

/** JSON for a <script type="application/ld+json">: "<" is escaped so content can never close the tag. */
export const ldJson = (data: unknown): string => JSON.stringify(data).replace(/</g, '\\u003c')

export interface Faq { q: string; a: string }

export const faqLd = (faqs: readonly Faq[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
})

/** Breadcrumb trail: [name, path] pairs, first is Home. */
/** a list page of articles (blog, news, guides) for search and answer engines: what the page is, who publishes it, and the articles on it */
export const postListLd = (type: 'Blog' | 'CollectionPage', path: string, name: string, posts: readonly { title: string; kind: 'blog' | 'news' | 'guide'; slug: string; publishedAt: string | null; updatedAt: string; authorName: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': type,
  '@id': `${SITE_URL}${path}#page`, url: `${SITE_URL}${path}`, name, publisher: ORG_REF,
  ...(posts.length ? { dateModified: posts.map((p) => p.updatedAt).sort().at(-1) } : {}),
  [type === 'Blog' ? 'blogPost' : 'hasPart']: posts.map((p) => ({
    '@type': type === 'Blog' ? 'BlogPosting' : p.kind === 'news' ? 'NewsArticle' : 'Article',
    headline: p.title, url: `${SITE_URL}${{ blog: '/blog', news: '/trending', guide: '/guides' }[p.kind]}/${p.slug}`,
    ...(p.publishedAt ? { datePublished: p.publishedAt } : {}), dateModified: p.updatedAt, author: authorLd(p.authorName),
  })),
})

export const breadcrumbLd = (trail: readonly (readonly [string, string])[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: trail.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE_URL}${path}` })),
})

/**
 * The brand's own pages on other sites (company page, video channel, product listing…), as the full address of each. They tie the name "SlidesDone" to this site for search and
 * answer engines (`sameAs` on the organisation). ONLY pages that really exist and that we run belong here: a made-up or someone else's page would point the brand at a stranger.
 * The owner's own pages (LinkedIn, Instagram, YouTube, X: given by the owner 2026-12-10); Reddit is added when it exists (docs/seo/audit-2026-12-10/PROFILES-KIT.md). With none, no `sameAs` is written at all.
 * SOCIAL_LINKS are also shown in the footer of every page, one link each (owner, 2026-12-13).
 */
export const SOCIAL_LINKS = [
  { name: 'LinkedIn', url: 'https://www.linkedin.com/company/slidesdone' },
  { name: 'Instagram', url: 'https://www.instagram.com/slidesdone/' },
  { name: 'YouTube', url: 'https://www.youtube.com/@SlidesDoneAI' },
  { name: 'X', url: 'https://x.com/slidesdone' },
] as const
export const SOCIAL_PROFILES: readonly string[] = [
  ...SOCIAL_LINKS.map((l) => l.url),
  // the same YouTube channel by its permanent address too (the handle can be renamed, the channel id cannot); structured data only
  'https://www.youtube.com/channel/UCspGlxJLq8JsGE9LiKMepNw',
]
export const ORG_ID = `${SITE_URL}/#organization`
export const SITE_ID = `${SITE_URL}/#website`
const APP_ID = `${SITE_URL}/#software`
/**
 * How a page points at the organisation / the website. Google reads each JSON-LD block on its own and does not follow an `@id` into another block, so a bare
 * `{ '@id': ORG_ID }` (the full node lives in the layout's block) tells it nothing. These carry the name and address too; the `@id` still ties them to the full node
 * for any reader that does join blocks.
 */
export const ORG_REF = { '@type': 'Organization', '@id': ORG_ID, name: SITE_NAME, url: SITE_URL } as const
export const APP_REF = { '@type': 'SoftwareApplication', '@id': APP_ID, name: SITE_NAME, url: SITE_URL } as const
export const SITE_REF = { '@type': 'WebSite', '@id': SITE_ID, name: SITE_NAME, url: SITE_URL } as const
/** the byline the site gives its own articles (an article by a named person has that person as author) */
export const HOUSE_BYLINE = 'SlidesDone team'
/** the author as schema.org wants it: the house byline is the organisation, a named author is a Person (one rule for the articles and for the lists that carry them) */
export const authorLd = (name: string, personUrl?: string) => (name.trim() === HOUSE_BYLINE ? ORG_REF : { '@type': 'Person', name, ...(personUrl ? { url: personUrl } : {}) })

/** Who we are, the website, and the product: one connected graph that search and answer engines can read (every page carries it via the root layout). */
export const siteGraph = () => ({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': ORG_ID,
      name: SITE_NAME,
      alternateName: BRAND_ALT_NAME,
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/android-chrome-512x512.png`, width: 512, height: 512 },
      ...(SOCIAL_PROFILES.length ? { sameAs: [...SOCIAL_PROFILES] } : {}),
      contactPoint: [{ '@type': 'ContactPoint', contactType: 'customer support', email: SUPPORT_MAIL, url: `${SITE_URL}/support`, availableLanguage: ['English'] }],
    },
    { '@type': 'WebSite', '@id': SITE_ID, url: SITE_URL, name: SITE_NAME, alternateName: BRAND_ALT_NAME, description: SITE_DESCRIPTION, inLanguage: 'en', publisher: { '@id': ORG_ID } },
    {
      '@type': 'SoftwareApplication',
      '@id': APP_ID,
      name: SITE_NAME,
      alternateName: BRAND_ALT_NAME,
      url: SITE_URL,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      description: SITE_DESCRIPTION,
      featureList: [...FEATURES],
      // no `offers` here on purpose: prices come from the live plan data and sit on the pages that show them (components/sections/PricingSection.tsx, same @id),
      // so no page can carry two conflicting price lists for the one product
      publisher: { '@id': ORG_ID },
    },
  ],
})

/** Text cut at a word boundary to at most `max` characters, so search results show a whole sentence instead of a cut-off one. */
export function fit(text: string, max: number): string {
  const t = text.replace(/\s+/g, ' ').trim()
  if (t.length <= max) return t
  const cut = t.slice(0, max - 1)
  const at = cut.lastIndexOf(' ')
  return `${(at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,;:.\-–—]+$/, '')}…`
}

/**
 * One FREE web tool as search and answer engines should read it: a free browser app (WebApplication, price 0) by us, where it sits (breadcrumbs) and its questions (FAQPage).
 * No HowTo markup: Google no longer shows it, and the steps are on the page for people. Built from the same title, intro and FAQs the page shows, so the data never says more than the page.
 */
export const toolGraph = (t: { path: string; title: string; intro: string; faqs: readonly Faq[] }) => {
  const url = `${SITE_URL}${t.path}`
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication', '@id': `${url}#tool`, name: t.title, url, description: t.intro, ...modified(t.path),
        applicationCategory: 'BusinessApplication', operatingSystem: 'Any (runs in the browser)', browserRequirements: 'Requires JavaScript',
        isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        provider: ORG_REF, isPartOf: SITE_REF,
      },
      { ...breadcrumbLd([['Home', '/'], ['Free tools', '/free-tools'], [t.title, t.path]]), '@context': undefined },
      { ...faqLd(t.faqs), '@context': undefined },
    ],
  }
}

/** The site's share picture (1200 × 630): every page's social card shows it unless the page has its own. */
export const OG_IMAGE = { url: '/og-image.png', width: 1200, height: 630, alt: 'SlidesDone — AI Presentation Maker' }

/**
 * A page's metadata with its SHARE card made from its own title, description and canonical address (Open Graph + Twitter). Next.js replaces nested metadata
 * like openGraph instead of merging it (docs: generate-metadata, "Merging"), so a page that set none showed the home page's title and description, and a page
 * that set its own lost the picture. Every page's metadata goes through here; what a page sets itself still wins.
 */
export function withShare(m: Metadata): Metadata {
  const t = m.title
  const own = typeof t === 'string' ? t : t && typeof t === 'object' ? ('absolute' in t && t.absolute) || ('default' in t && t.default) || '' : ''
  const absolute = !!t && typeof t === 'object' && 'absolute' in t
  // (a title that already names the brand, like the home page's, is not given it twice)
  const title = own ? (absolute || own.includes(SITE_NAME) ? own : `${own} | ${SITE_NAME}`) : undefined
  const description = typeof m.description === 'string' ? m.description : undefined
  const canonical = m.alternates?.canonical
  const url = typeof canonical === 'string' ? canonical : canonical instanceof URL ? canonical.toString() : undefined
  const og = (m.openGraph ?? {}) as Record<string, unknown>
  const tw = (m.twitter ?? {}) as Record<string, unknown>
  return {
    ...m,
    // the page's language (the site is written in English; the header's translation happens in the browser) and the blog's feed, on every page
    alternates: { ...m.alternates, ...(url ? { languages: { en: url, 'x-default': url } } : {}), types: m.alternates?.types ?? { 'application/rss+xml': [{ url: '/blog/rss.xml', title: `${SITE_NAME} Blog` }] } },
    openGraph: { type: 'website', siteName: SITE_NAME, locale: 'en_US', ...(title ? { title } : {}), ...(description ? { description } : {}), ...(url ? { url } : {}), images: [OG_IMAGE], ...og } as Metadata['openGraph'],
    twitter: { card: 'summary_large_image', ...(title ? { title } : {}), ...(description ? { description } : {}), images: [OG_IMAGE.url], ...tw } as Metadata['twitter'],
  }
}

/** words a cut title must not end on (a headline cut after "featuring" reads as a mistake) */
const DANGLING = /\s(?:a|an|the|of|and|or|but|with|for|to|in|on|at|by|as|from|into|that|its|their|is|are|featuring|including|over|after|amid)$/i
/**
 * A title cut at a word boundary to at most `max` characters, never with "…": a search result adds its own, and a "…" typed into a title tag is part of the title.
 * It does not end on a joining word or inside a bracket ("Nothing introduces Ear (note) wireless earbuds featuring…" becomes "Nothing introduces Ear (note) wireless earbuds").
 * Use firstFit with real alternatives first; this is for text we do not write ourselves (a news headline).
 */
export function titleFit(text: string, max: number): string {
  const t = text.replace(/\s+/g, ' ').trim()
  if (t.length <= max) return t
  const sliced = t.slice(0, max + 1)
  let cut = (t[max] === ' ' ? t.slice(0, max) : sliced.slice(0, sliced.lastIndexOf(' ') > max * 0.5 ? sliced.lastIndexOf(' ') : max)).replace(/[\s,;:.\-–—(]+$/, '')
  for (let i = 0; i < 4 && DANGLING.test(cut); i++) cut = cut.replace(DANGLING, '').replace(/[\s,;:.\-–—(]+$/, '')
  if ((cut.match(/\(/g) ?? []).length > (cut.match(/\)/g) ?? []).length) cut = cut.slice(0, cut.lastIndexOf('(')).replace(/[\s,;:.\-–—]+$/, '')
  return cut
}

/**
 * A description of whole sentences that fits in `max` characters: as many of the text's sentences as fit, never a cut-off one. Only when even the first sentence is
 * too long is it cut at a word (with "…", as `fit` does).
 */
export function sentencesFit(text: string, max: number): string {
  const t = text.replace(/\s+/g, ' ').trim()
  if (t.length <= max) return t
  let out = ''
  for (const s of t.match(/[^.!?]+[.!?]+(?=\s|$)/g) ?? []) {
    const next = out ? `${out} ${s.trim()}` : s.trim()
    if (next.length > max) break
    out = next
  }
  return out || fit(t, max)
}

/** "Team and HR": lower case for running text, but acronyms (two or more capitals) stay as they are */
export const sentenceCase = (s: string): string => s.split(' ').map((w) => (/^[A-Z]{2,}$/.test(w) ? w : w.toLowerCase())).join(' ')

/** The first wording that fits in `max` characters (a title is rewritten shorter, never cut off with "…"); the last one is cut only if none fits. */
export function firstFit(options: readonly string[], max: number): string {
  return options.find((o) => o.length <= max) ?? fit(options[options.length - 1]!, max)
}
