import Link from 'next/link'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { breadcrumbLd, postListLd, withShare } from '@/lib/seo'
import { JsonLd } from '@/components/seo/JsonLd'
import { Flame } from '@prompttoppt/ui/icons'
import { ContentPage, Empty, NewsItem, Pager, TagBar, Unavailable } from '@/components/content/parts'
import { getTags, getTrending, isUnknownTag, listPosts, tagOf, tagViewRobots } from '@/lib/content'

/** the topic views (?tag=ai) share this page's title, text and canonical: they stay out of search results (see tagViewRobots) */
export async function generateMetadata({ searchParams }: { searchParams: Promise<{ tag?: string }> }): Promise<Metadata> {
  return withShare({
    title: 'Trending Tech News: Short Daily Reads',
    description: 'Technology news for IT teams, analysts, sales leaders, CTOs and CEOs. One clear read a day, with the background you need. Updated daily by the SlidesDone team.',
    alternates: { canonical: '/trending', types: { 'application/rss+xml': [{ url: '/trending/rss.xml', title: 'SlidesDone Trending' }] } },
    ...tagViewRobots(tagOf((await searchParams).tag)),
  })
}

export const revalidate = 60

export default async function TrendingPage({ searchParams }: { searchParams: Promise<{ tag?: string; page?: string }> }) {
  const sp = await searchParams
  const page = Math.max(1, Math.min(500, Number.parseInt(sp.page ?? '1', 10) || 1))
  const tag = tagOf(sp.tag)
  const [list, tags, trending] = await Promise.all([listPosts('news', { page, ...(tag ? { tag } : {}), pageSize: 20 }), getTags('news'), getTrending()])
  if (isUnknownTag(tag, tags)) notFound()
  const showTrending = trending.ok && trending.data.length > 0 && page === 1 && !tag
  const strip = showTrending && trending.ok ? trending.data.slice(0, 4) : []
  // a story already shown in "Trending now" is not listed a second time underneath
  const stripIds = new Set(strip.map((p) => p.id))
  const rest = list.ok ? list.data.items.filter((p) => !stripIds.has(p.id)) : []
  return (
    <ContentPage eyebrow="Trending" title="What’s trending, in a minute" intro="Technology news for the people who build, buy, run and sell it: IT teams, analysts, sales leaders and executives. One clear read a day, with the background you need to understand it and explain it to others.">
      {!list.ok ? <Unavailable what="trending stories" /> : (
        <>
          <JsonLd data={breadcrumbLd([['Home', '/'], ['Trending', '/trending']])} />
          <p data-testid="ai-note" className="-mt-6 mb-10 text-center text-sm font-medium text-[#475569]">Every item is written by AI from a publisher’s report and checked by software and a second AI reader. <Link href="/how-we-write-the-news" className="font-bold text-primary underline">How we write the news</Link></p>
          <JsonLd data={postListLd('CollectionPage', '/trending', 'SlidesDone trending', list.data.items)} />
          {strip.length > 0 && (
            <section aria-labelledby="trending" className="mb-12">
              <h2 id="trending" className="flex items-center gap-2 font-heading font-extrabold text-2xl text-foreground"><Flame aria-hidden size={22} className="text-accent" />Trending now</h2>
              <ul className={`mt-5 grid gap-4 ${strip.length > 1 ? 'md:grid-cols-2' : ''}`}>{strip.map((p) => <li key={p.id} className="list-none md:[&:last-child:nth-child(odd)]:col-span-2"><NewsItem p={p} /></li>)}</ul>
            </section>
          )}
          {tags.ok && <TagBar kind="news" tags={tags.data} {...(tag ? { active: tag } : {})} />}
          {list.data.items.length === 0 ? <Empty>{tag ? `Nothing trending about “${tag}” yet.` : 'The first trending stories are coming soon.'}</Empty> : (
            rest.length > 0 && (
              <>
                <h2 className={strip.length > 0 ? 'font-heading font-extrabold text-2xl text-foreground mb-5' : 'sr-only'}>Latest</h2>
                <ul className="grid gap-4">{rest.map((p) => <li key={p.id} className="list-none"><NewsItem p={p} /></li>)}</ul>
              </>
            )
          )}
          <Pager kind="news" page={list.data.page} pages={list.data.pages} {...(tag ? { tag } : {})} />
        </>
      )}
    </ContentPage>
  )
}
