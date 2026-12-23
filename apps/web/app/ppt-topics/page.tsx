import { ArrowRight } from '@prompttoppt/ui/icons'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { JsonLd } from '@/components/seo/JsonLd'
import { TOPIC_LISTS, topicCount } from '@/lib/ppt-topic-lists'
import { SITE_REF, breadcrumbLd, withShare } from '@/lib/seo'
import { SITE_URL } from '@/lib/env'
import { modified } from '@/lib/page-dates'

export const metadata: Metadata = withShare({
  title: 'PPT Topics: Presentation Ideas for Any Class',
  description: 'PPT topics and presentation ideas for school, college and work: easy, funny, seminar, science, IT and Hindi lists, each with an angle, plus a free generator.',
  alternates: { canonical: '/ppt-topics' },
})

export default function PptTopicsPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <JsonLd data={breadcrumbLd([['Home', '/'], ['PPT topics', '/ppt-topics']])} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'PPT topics', url: `${SITE_URL}/ppt-topics`, ...modified('/ppt-topics'), isPartOf: SITE_REF }} />
      <Header />
      <main>
        <section className="bg-gradient-to-b from-[#f8f9fc] to-[#f0f4f8] border-b-2 border-foreground px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[880px] mx-auto text-center">
            <p className="font-heading font-extrabold text-xs uppercase tracking-wide text-primary">Presentation ideas</p>
            <h1 className="mt-3 font-heading font-extrabold text-4xl md:text-5xl leading-[1.05] text-foreground">PPT topics: presentation topic ideas for any class</h1>
            <p className="mt-5 text-lg leading-7 font-medium text-[#475569] max-w-[700px] mx-auto">Choose a topic, then make the PPT in one click. Every idea has an angle and a type, so you know how to build it. Looking for topics for PowerPoint presentation for students? Start with the easy, seminar and science lists. Need a topic on your own subject? Use the free generator.</p>
            <div className="mt-8"><Link href="/free-tools/presentation-topic-generator" className="inline-flex items-center gap-2 bg-primary text-white font-heading font-extrabold px-6 py-3 rounded-lg border-2 border-foreground shadow-solid">Presentation topic generator <ArrowRight aria-hidden size={18} /></Link></div>
          </div>
        </section>
        <section className="px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[1000px] mx-auto grid gap-5 md:grid-cols-2">
            {TOPIC_LISTS.map((l) => (
              <Link key={l.slug} href={`/ppt-topics/${l.slug}`} className="flex flex-col rounded-2xl border-2 border-foreground bg-white p-6 hover:shadow-solid transition-shadow">
                <span className="font-heading font-extrabold text-xs uppercase tracking-wide text-primary">{topicCount(l)} topics</span>
                <h2 className="mt-2 font-heading font-extrabold text-xl text-foreground">{l.title.replace(/:.*$/, '')}</h2>
                <p className="mt-2 text-[#475569] leading-6">{l.blurb}</p>
                <span className="mt-4 inline-flex items-center gap-1.5 font-heading font-extrabold text-sm text-primary">See the list <ArrowRight aria-hidden size={15} /></span>
              </Link>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
