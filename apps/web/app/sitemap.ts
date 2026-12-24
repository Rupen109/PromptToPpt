import { MORPH_CATEGORIES } from '@/lib/morph-categories'
import type { MetadataRoute } from 'next'

import { DESIGNS } from '@prompttoppt/theme'
import { SITE_URL } from '@/lib/env'
import { BASE_PATH, MIN_BLOG_POSTS_LISTED, type Kind, fetchContent } from '@/lib/content'
import { claudeIsOn } from '@/lib/connector'
import { LANDINGS } from '@/lib/template-landing'
import { COMPETITORS } from '@/lib/competitors'
import { TOPIC_LISTS } from '@/lib/ppt-topic-lists'
import { FREE_TOOLS } from '@/lib/free-tool-list'
import { pageDate, templateDate } from '@/lib/page-dates'

const BASE_URL = SITE_URL

/**
 * Only the address and, where it is truly known, the date it last changed. `priority` and `changefreq` are left out on purpose: Google ignores both
 * (its sitemap guidance says so), and a guessed "daily" is a claim nobody checks.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Only pages that exist (the old list advertised /blog, /contact, /privacy… which 404).
  const staticPaths = [
    '',
    '/ai-ppt-maker',
    '/gemini-ppt-maker',
    '/ai-slide-maker',
    '/ai-ppt-maker-for-students',
    '/ai-se-ppt-kaise-banaye',
    '/ai-pitch-deck-generator',
    '/alternatives',
    ...COMPETITORS.map((c) => `/alternatives/${c.slug}`),
    '/templates',
    '/free-ppt-templates',
    '/morph-animation-templates',
    ...MORPH_CATEGORIES.map((c) => `/morph-animation-templates/${c.slug}`),
    '/ppt-topics',
    ...TOPIC_LISTS.map((l) => `/ppt-topics/${l.slug}`),
    '/free-tools',
    ...FREE_TOOLS.map((t) => t.href),
    ...((await claudeIsOn()) ? ['/claude'] : []),
    '/support',
    '/about',
    '/faq',
    '/how-we-write-the-news',
    '/legal', '/terms', '/privacy', '/cookies', '/refunds', '/shipping',
    '/pricing',
    '/pricing/india',
    ...LANDINGS.map((l) => `/free-templates/${l.slug}`),
  ]

  // Only REAL dates: a page's last change from git (lib/page-dates.ts), an article's own update time, a template's own date (the code that draws it, or the day it joined);
  // a page whose date is unknown carries none ("now" on every request told search engines every page changed every time, so they learned to ignore the dates).
  const dated = staticPaths.map((path) => { const d = pageDate(path || '/'); return { url: `${BASE_URL}${path}`, ...(d ? { lastModified: d } : {}) } })
  const templates = DESIGNS.map((d) => { const m = templateDate(d.id, d.added); return { url: `${BASE_URL}/templates/${d.id}`, ...(m ? { lastModified: m } : {}) } })

  // blog, news and guides written in the dashboard (only published ones are listed by the API)
  const posts = await fetchContent<{ kind: Kind; slug: string; updatedAt: string }[]>('/index', 300)
  // a list page changed when its newest article did (no article yet: no date)
  const newest = (kind: Kind) => { const ds = posts.ok ? posts.data.filter((p) => p.kind === kind).map((p) => +new Date(p.updatedAt)) : []; return ds.length ? { lastModified: new Date(Math.max(...ds)) } : {} }
  const content = [
    // the blog's list page is listed once it has enough articles (see MIN_BLOG_POSTS_LISTED); an empty one is noindex
    ...([['/blog', 'blog'], ['/trending', 'news'], ['/guides', 'guide']] as const)
      .filter(([, k]) => k !== 'blog' || (posts.ok && posts.data.filter((p) => p.kind === 'blog').length >= MIN_BLOG_POSTS_LISTED))
      .map(([p, k]) => ({ url: `${BASE_URL}${p}`, ...newest(k) })),
    ...(posts.ok ? posts.data.map((p) => ({ url: `${BASE_URL}${BASE_PATH[p.kind]}/${p.slug}`, lastModified: new Date(p.updatedAt) })) : []),
  ]

  return [...dated, ...templates, ...content]
}
