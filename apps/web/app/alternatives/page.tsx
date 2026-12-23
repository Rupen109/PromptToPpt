import { ArrowRight } from '@prompttoppt/ui/icons'
import { modified } from '@/lib/page-dates'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { JsonLd } from '@/components/seo/JsonLd'
import { Card } from '@/components/ui/Card'
import { VersusTile } from '@/components/sections/VersusTile'
import { CHECKED_ON_LABEL, COMPETITORS } from '@/lib/competitors'
import { ourFacts } from '@/lib/compare'
import { loadPlans } from '@/lib/plans'
import { SITE_REF, SUPPORT_MAIL, breadcrumbLd, withShare } from '@/lib/seo'
import { SITE_URL } from '@/lib/env'

export const metadata: Metadata = withShare({
  title: 'AI Presentation Maker Alternatives Compared',
  description: 'Compare SlidesDone with MagicSlides, Gamma, Canva, Slidesgo, Beautiful.ai, Plus AI and Presentations.ai on free plan, price and editing. Checked December 2026.',
  alternates: { canonical: '/alternatives' },
})

/** which tool fits which need: every line follows from a fact in lib/competitors.ts */
const NEEDS = [
  ['You want the deck to end up in Google Slides', 'MagicSlides and Gamma', 'magicslides'],
  ['You want to stay inside PowerPoint or Google Slides while you work', 'Plus AI', 'plus-ai'],
  ['You want one credit pool shared by a whole team', 'Presentations.ai', 'presentations-ai'],
  ['You want slides that re-arrange themselves as you edit, with team libraries', 'Beautiful.ai', 'beautiful-ai'],
] as const

export default async function AlternativesPage() {
  const data = await loadPlans()
  const ours = ourFacts(data?.plans ?? null)
  const faqs = [
    { q: 'Which AI presentation maker is right for me?', a: `It depends on where you want to work and how you want to pay. ${NEEDS.map(([need, tool]) => `${need}: look at ${tool}.`).join(' ')} If you want a free plan that renews its credits every month, a browser editor with Edit with AI on every plan and rupee prices in India, try SlidesDone.` },
    { q: 'How were these tools compared?', a: `Every statement about another tool comes from that tool's own website, read between ${CHECKED_ON_LABEL} and 23 December 2026 (each comparison gives its own date). Where its pages do not say, or contradict each other, we say so and do not guess.` },
    { q: 'Does SlidesDone have a free plan?', a: `Yes. ${ours.free}` },
  ]
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <JsonLd data={breadcrumbLd([['Home', '/'], ['Alternatives', '/alternatives']])} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'CollectionPage', '@id': `${SITE_URL}/alternatives#page`, name: 'AI presentation maker alternatives', url: `${SITE_URL}/alternatives`, ...modified('/alternatives'), inLanguage: 'en', isPartOf: SITE_REF }} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }} />
      <Header />
      <main>
        <section className="bg-gradient-to-b from-[#f8f9fc] to-[#f0f4f8] border-b-2 border-foreground px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[880px] mx-auto text-center">
            <p className="font-heading font-extrabold text-xs uppercase tracking-wide text-primary">Comparisons</p>
            <h1 className="mt-3 font-heading font-extrabold text-4xl md:text-5xl leading-[1.05] text-foreground">AI presentation maker alternatives, compared</h1>
            <p className="mt-5 text-lg leading-7 font-medium text-[#475569] max-w-[720px] mx-auto">Choosing an AI presentation maker comes down to where you want to work, what you want to start from and how you want to pay. Here is how SlidesDone compares with MagicSlides, Presentations.ai, Gamma, Beautiful.ai, Plus AI, Canva, SlideSpeak, SlidesAI, Visme and more, using only what each one says on its own site.</p>
            <p className="mt-3 text-sm font-medium text-slate-500">Facts checked between {CHECKED_ON_LABEL} and 23 December 2026; each comparison gives its own date.</p>
          </div>
        </section>

        <section aria-labelledby="list-h" className="px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[1100px] mx-auto">
            <h2 id="list-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">SlidesDone against each tool</h2>
            <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {COMPETITORS.map((c, i) => (
                <li key={c.slug} className="list-none">
                  <Link href={`/alternatives/${c.slug}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border-2 border-foreground bg-white shadow-[4px_5px_0_0_#181b25] transition-transform hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                    <h3 className="px-6 pt-5 pb-4 font-heading font-extrabold text-xl text-foreground">SlidesDone vs {c.name}</h3>
                    <VersusTile name={c.name} tone={i} />
                    <div className="flex flex-1 flex-col px-6 py-5">
                      <p className="text-sm leading-6 text-[#475569]">{c.difference}</p>
                      <span className="mt-auto pt-4 inline-flex items-center gap-1.5 font-heading font-extrabold text-primary group-hover:underline underline-offset-2">{c.name} alternative: full comparison<ArrowRight aria-hidden size={16} /></span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="needs-h" className="bg-white border-y-2 border-foreground px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[880px] mx-auto">
            <h2 id="needs-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">Which one fits which need</h2>
            <ul className="mt-8 flex flex-col gap-3">
              {NEEDS.map(([need, tool, slug]) => <li key={slug} className="rounded-xl border-2 border-foreground bg-[#f8f9fc] px-5 py-3 text-foreground"><span className="font-medium">{need}:</span> <Link href={`/alternatives/${slug}`} className="font-heading font-extrabold text-primary underline underline-offset-2">{tool}</Link></li>)}
              <li className="rounded-xl border-2 border-foreground bg-secondary px-5 py-3 text-foreground"><span className="font-medium">You want a free plan whose credits renew every month, Edit with AI on every plan and rupee prices in India:</span> <Link href="/signup" className="font-heading font-extrabold text-primary underline underline-offset-2">SlidesDone</Link></li>
            </ul>
          </div>
        </section>

        <section className="px-5 md:px-10 py-14 md:py-20" aria-labelledby="faq-h">
          <div className="max-w-[816px] mx-auto">
            <h2 id="faq-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">Questions</h2>
            <div className="mt-8 flex flex-col gap-4">
              {faqs.map((f) => <Card key={f.q} tone="white" radius="2xl" shadow="sm" border hover={false} className="p-6" wrapperClassName="h-auto"><h3 className="font-heading font-extrabold text-base text-foreground">{f.q}</h3><p className="mt-2 text-sm leading-6 font-medium text-[#475569]">{f.a}</p></Card>)}
            </div>
            <p className="mt-8 text-center text-sm text-slate-600">SlidesDone is not affiliated with any tool listed here. Plans change often: confirm details on each tool&apos;s site, and tell us at <a href={`mailto:${SUPPORT_MAIL}`} className="text-primary font-semibold underline">{SUPPORT_MAIL}</a> if something is out of date.</p>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
