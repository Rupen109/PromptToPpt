import Link from 'next/link'
import { ArrowLeft, ArrowRight, Clock } from '@prompttoppt/ui/icons'
import { Markdown } from '@prompttoppt/ui/markdown'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { API_URL } from '@/lib/env'
import { HOUSE_BYLINE, ORG_ID, OG_IMAGE, authorLd } from '@/lib/seo'
import { BASE_PATH, type Full, dateLabel, hrefOf, imageSrc, shareImage, siteUrl, youtubeIdOf } from '@/lib/content'
import { CopyLink } from './ShareLinks'
import { Related, TryCta } from './parts'
import { VideoEmbed } from './VideoEmbed'
import { BriefCta } from './BriefCta'

const LABEL = { blog: 'Blog', news: 'Trending', guide: 'Guides' } as const

const wordsIn = (md: string) => (md.match(/\S+/g) ?? []).length

/** JSON-LD for search engines: the article itself (a named author is a Person, the house byline is the organisation; the publisher is the one organisation of the site graph) and its breadcrumb */
function jsonLd(p: Full) {
  const url = siteUrl(hrefOf(p))
  const cover = shareImage(p.coverUrl)
  return [
    {
      '@context': 'https://schema.org', '@type': p.kind === 'news' ? 'NewsArticle' : 'Article', '@id': `${url}#article`,
      headline: p.title, description: p.seoDescription || p.summary,
      // our own cover when there is one (never a publisher's picture, see shareImage), else the site's share picture (a result with no image is weaker)
      image: [cover ?? siteUrl(OG_IMAGE.url)],
      datePublished: p.publishedAt, dateModified: p.updatedAt, inLanguage: 'en', wordCount: wordsIn(p.body),
      ...(p.tags.length ? { keywords: p.tags.join(', ') } : {}),
      author: authorLd(p.authorName, siteUrl('/about')),
      publisher: { '@type': 'Organization', '@id': ORG_ID, name: 'SlidesDone', url: siteUrl('/'), logo: { '@type': 'ImageObject', url: siteUrl('/android-chrome-512x512.png'), width: 512, height: 512 } },
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
      // the page that says how a news item is made (schema.org publishingPrinciples)
      ...(p.kind === 'news' ? { publishingPrinciples: siteUrl('/how-we-write-the-news') } : {}),
    },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl('/') }, { '@type': 'ListItem', position: 2, name: LABEL[p.kind], item: siteUrl(BASE_PATH[p.kind]) }, { '@type': 'ListItem', position: 3, name: p.title, item: url }] },
  ]
}

export function Article({ p }: { p: Full }) {
  const img = imageSrc(p.coverUrl)
  const video = p.kind === 'news' ? youtubeIdOf(p.videoUrl) : null
  const isGuide = p.kind === 'guide'
  // a contents list helps on a long article: guides and blog posts with enough sections
  const toc = (isGuide && p.headings.length > 1) || (p.kind === 'blog' && p.headings.length > 3)
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />
      <main className="px-5 md:px-10 py-10 md:py-14">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(p)).replace(/</g, '\\u003c') }} />
        <div className={`mx-auto ${toc ? 'max-w-[1060px] lg:grid lg:grid-cols-[1fr_240px] lg:gap-12' : 'max-w-[760px]'}`}>
          <article>
            <nav aria-label="Breadcrumb" className="tap-pad mb-6 font-heading font-bold text-xs text-[#64748b]">
              <Link href={BASE_PATH[p.kind]} className="inline-flex items-center gap-1 hover:text-primary"><ArrowLeft aria-hidden size={14} />{LABEL[p.kind]}</Link>
              {isGuide && p.section && <span> / {p.section}</span>}
            </nav>
            <h1 className="font-heading font-extrabold text-3xl md:text-5xl leading-[1.1] text-foreground">{p.title}</h1>
            <p className="mt-4 text-lg leading-8 font-medium text-[#475569]">{p.summary}</p>
            {/* date and reading time only (owner, 2026-12-13): the house byline "SlidesDone team" and "Reported by …" are not shown; a real author's name still is.
                A news item names its publisher in its summary (checked in code: services/api/src/news/write.ts problemWith); search engines still get the author (the organisation) from the structured data. */}
            <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 font-heading font-bold text-xs text-[#64748b]">
              {[
                p.authorName.trim() && p.authorName.trim() !== HOUSE_BYLINE ? <span key="by">{p.authorName}</span> : null,
                p.publishedAt ? <time key="at" dateTime={p.publishedAt}>{dateLabel(p.publishedAt)}</time> : null,
                p.body.trim() ? <span key="read" className="inline-flex items-center gap-1"><Clock aria-hidden size={12} />{p.readingMinutes} min read</span> : null,
              ].filter(Boolean).flatMap((el, i) => (i ? [<span key={`dot${i}`} aria-hidden>·</span>, el] : [el]))}
            </p>
            {/* no AI-written note on the item (owner, 2026-12-13): how items are made is explained on /how-we-write-the-news (footer, and publishingPrinciples in the data) */}
            {p.tags.length > 0 && <ul className="mt-4 flex flex-wrap gap-2">{p.tags.map((t) => <li key={t} className="list-none"><Link href={`${BASE_PATH[p.kind]}?tag=${encodeURIComponent(t)}`} className="rounded-full bg-[#f1f5f9] px-3 py-1 font-heading font-bold text-xs text-[#475569] hover:bg-[#e2e8f0]">{t}</Link></li>)}</ul>}
            {video ? (
              <figure className="mt-8">
                <VideoEmbed id={video} title={p.title} poster={img} />
                {p.coverCredit && img && <figcaption className="mt-2 font-heading font-bold text-xs text-[#64748b]">{p.coverCredit}</figcaption>}
              </figure>
            ) : img && (
              <figure className="mt-8">
                {/* a news story's own preview is linked from the publisher's picture host (never copied) and sent no referrer */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img} alt={p.coverAlt ?? ''} width={1600} height={900} fetchPriority="high" decoding="async" referrerPolicy="no-referrer" className="w-full aspect-[16/9] object-cover rounded-3xl border-2 border-foreground shadow-[4px_5px_0_0_#181b25] bg-[#f1f5f9]" />
                {p.coverCredit && <figcaption className="mt-2 font-heading font-bold text-xs text-[#64748b]">{p.coverCredit}</figcaption>}
              </figure>
            )}
            {p.body.trim() && <div className="mt-8"><Markdown assetBase={API_URL}>{p.body}</Markdown></div>}
            <div className="mt-10 flex items-center gap-3"><CopyLink url={siteUrl(hrefOf(p))} /></div>

            {isGuide && (p.prev || p.next) && (
              <nav aria-label="More guides" className="mt-12 grid gap-4 sm:grid-cols-2">
                {p.prev ? <Link href={hrefOf(p.prev)} className="rounded-2xl border-2 border-foreground bg-white p-4 hover:bg-[#f8f9fc]"><span className="flex items-center gap-1 font-heading font-bold text-xs text-[#64748b]"><ArrowLeft aria-hidden size={12} />Previous</span><span className="mt-1 block font-heading font-extrabold text-foreground">{p.prev.title}</span></Link> : <span />}
                {p.next ? <Link href={hrefOf(p.next)} className="rounded-2xl border-2 border-foreground bg-white p-4 text-right hover:bg-[#f8f9fc]"><span className="flex items-center justify-end gap-1 font-heading font-bold text-xs text-[#64748b]">Next<ArrowRight aria-hidden size={12} /></span><span className="mt-1 block font-heading font-extrabold text-foreground">{p.next.title}</span></Link> : <span />}
              </nav>
            )}
            {p.kind === 'news' ? <BriefCta title={p.title} summary={p.summary} /> : <TryCta {...(p.kind === 'blog' ? { source: p.slug } : {})} />}
            {!isGuide && <Related items={p.related} title={p.kind === 'news' ? 'More news' : 'Keep reading'} />}
          </article>
          {toc && (
            <aside className="hidden lg:block">
              <nav aria-label="On this page" className="sticky top-28 rounded-2xl border-2 border-foreground bg-white p-4">
                <p className="font-heading font-extrabold text-xs uppercase tracking-wide text-foreground">On this page</p>
                <ul className="mt-3 space-y-2">
                  {p.headings.map((h) => <li key={h.id + h.text} className={`list-none ${h.level === 3 ? 'pl-3' : ''}`}><a href={`#${h.id}`} className="font-heading font-bold text-xs leading-5 text-[#475569] hover:text-primary">{h.text}</a></li>)}
                </ul>
              </nav>
            </aside>
          )}
        </div>
      </main>
      <Footer />
    </div>
  )
}
