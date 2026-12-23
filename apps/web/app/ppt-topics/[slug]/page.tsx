import { ArrowRight } from '@prompttoppt/ui/icons'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { JsonLd } from '@/components/seo/JsonLd'
import FaqSection from '@/components/sections/FaqSection'
import { TopicIdeaList } from '@/components/free-tools/TopicIdeaList'
import { TOPIC_LISTS, topicCount, topicListBySlug } from '@/lib/ppt-topic-lists'
import { SITE_REF, breadcrumbLd, withShare } from '@/lib/seo'
import { SITE_URL } from '@/lib/env'
import { modified } from '@/lib/page-dates'

/**
 * One written list of presentation topics (lib/ppt-topic-lists.ts): every topic is drawn on the server, so the whole list is readable without JavaScript, and each has a
 * "Make this PPT" button that opens the editor with the topic filled in (components/free-tools/TopicIdeaList.tsx).
 */
export const dynamicParams = false
export const generateStaticParams = () => TOPIC_LISTS.map((l) => ({ slug: l.slug }))

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const l = topicListBySlug((await params).slug)
  if (!l) return {}
  return withShare({ title: l.seoTitle, description: l.description, alternates: { canonical: `/ppt-topics/${l.slug}` } })
}

export default async function TopicListPage({ params }: { params: Promise<{ slug: string }> }) {
  const l = topicListBySlug((await params).slug)
  if (!l) notFound()
  const path = `/ppt-topics/${l.slug}`
  const others = TOPIC_LISTS.filter((x) => x.slug !== l.slug)
  const starts = l.groups.map((_, i) => 1 + l.groups.slice(0, i).reduce((a, g) => a + g.ideas.length, 0))
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <JsonLd data={breadcrumbLd([['Home', '/'], ['PPT topics', '/ppt-topics'], [l.title, path]])} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: l.title, url: `${SITE_URL}${path}`, ...modified(path), isPartOf: SITE_REF, mainEntity: { '@type': 'ItemList', numberOfItems: topicCount(l), itemListElement: l.groups.flatMap((g) => g.ideas).map((i, k) => ({ '@type': 'ListItem', position: k + 1, name: i.title })) } }} />
      <Header />
      <main>
        <section className="bg-gradient-to-b from-[#f8f9fc] to-[#f0f4f8] border-b-2 border-foreground px-5 md:px-10 py-12 md:py-16">
          <div className="max-w-[880px] mx-auto text-center">
            <p className="font-heading font-extrabold text-xs uppercase tracking-wide text-primary">PPT topics</p>
            <h1 className="mt-3 font-heading font-extrabold text-3xl md:text-5xl leading-[1.08] text-foreground text-balance">{l.title}</h1>
            <p className="mt-5 text-lg leading-7 font-medium text-[#475569] max-w-[720px] mx-auto">{l.intro}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/free-tools/presentation-topic-generator" className="inline-flex items-center gap-2 bg-primary text-white font-heading font-extrabold px-6 py-3 rounded-lg border-2 border-foreground shadow-solid">Get topics on your own subject <ArrowRight aria-hidden size={18} /></Link>
              <Link href={`/signup?from=ppt-topics-${l.slug}`} className="inline-flex items-center gap-2 bg-white text-foreground font-heading font-extrabold px-6 py-3 rounded-lg border-2 border-foreground">Make a deck free</Link>
            </div>
            <nav aria-label="On this page" className="mt-8 flex flex-wrap justify-center gap-2">
              {l.groups.map((g) => <a key={g.id} href={`#${g.id}`} className="rounded-full border-2 border-foreground bg-white px-3 py-1 text-sm font-bold text-foreground">{g.heading.replace(/^(Easy|Funny) topics (for|about) /, '').replace(/^Easy topics from /, '')}</a>)}
            </nav>
          </div>
        </section>

        <div className="px-5 md:px-10 py-12 md:py-16">
          <div className="max-w-[1000px] mx-auto flex flex-col gap-14">
            {l.groups.map((g, gi) => {
              const start = starts[gi]!
              return (
                <section key={g.id} id={g.id} lang={l.lang} aria-labelledby={`${g.id}-h`} className="scroll-mt-24">
                  <h2 id={`${g.id}-h`} className="font-heading font-extrabold text-2xl md:text-3xl text-foreground">{g.heading}</h2>
                  <p className="mt-2 mb-6 text-[#475569] leading-7">{g.intro}</p>
                  <TopicIdeaList ideas={g.ideas} ctx={g.ctx} label={g.heading} start={start} />
                </section>
              )
            })}

            <section lang={l.lang} className="rounded-2xl border-2 border-foreground bg-white p-6 md:p-8">
              <h2 className="font-heading font-extrabold text-2xl text-foreground">{l.tips.title}</h2>
              <ul className="mt-4 list-disc pl-5 space-y-2 text-[#475569] leading-7">{l.tips.points.map((p) => <li key={p}>{p}</li>)}</ul>
            </section>

            <section aria-labelledby="more-lists">
              <h2 id="more-lists" className="font-heading font-extrabold text-2xl text-foreground">More presentation topic lists</h2>
              <ul className="mt-4 flex flex-wrap gap-3 text-sm font-bold">
                {others.map((o) => <li key={o.slug}><Link href={`/ppt-topics/${o.slug}`} className="inline-flex rounded-lg border-2 border-foreground bg-white px-4 py-2">{o.title.replace(/:.*$/, '')}</Link></li>)}
                <li><Link href="/ppt-topics" className="inline-flex rounded-lg border-2 border-foreground bg-white px-4 py-2">All PPT topics</Link></li>
                <li><Link href="/free-tools/presentation-topic-generator" className="inline-flex rounded-lg border-2 border-foreground bg-white px-4 py-2">Presentation topic generator</Link></li>
                <li><Link href="/ai-ppt-maker-for-students" className="inline-flex rounded-lg border-2 border-foreground bg-white px-4 py-2">AI PPT maker for students</Link></li>
              </ul>
            </section>
          </div>
        </div>
        <FaqSection faqs={l.faqs} />
      </main>
      <Footer />
    </div>
  )
}
