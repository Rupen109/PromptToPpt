import { ArrowRight, Check, Scale } from '@prompttoppt/ui/icons'
import { modified } from '@/lib/page-dates'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { JsonLd } from '@/components/seo/JsonLd'
import { Card } from '@/components/ui/Card'
import { ComparisonTable } from '@/components/compare/ComparisonTable'
import { COMPETITORS, checkedLabel, competitorBySlug } from '@/lib/competitors'
import { fill, ourFacts, ourTokens } from '@/lib/compare'
import { loadPlans } from '@/lib/plans'
import { SITE_REF, SUPPORT_MAIL, breadcrumbLd, firstFit, withShare } from '@/lib/seo'
import { SITE_URL } from '@/lib/env'

export const dynamicParams = false
export const generateStaticParams = () => COMPETITORS.map((c) => ({ slug: c.slug }))

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = competitorBySlug((await params).slug)
  if (!c) return {}
  return withShare({
    title: firstFit([...(c.title ? [c.title] : []), `${c.name} Alternative: SlidesDone Compared`, `${c.name} Alternative: SlidesDone`, `${c.name} Alternative`], 47),
    description: `${c.name} alternative: SlidesDone compared on ${c.rows ? (c.rows.includes('paid') ? 'free plan, price and editing' : 'what it is, inputs and editing') : 'free plan, price, inputs, export and editing'}, from ${c.name}'s own pages checked ${checkedLabel(c)}.`,
    alternates: { canonical: `/alternatives/${c.slug}` },
  })
}

export default async function AlternativePage({ params }: { params: Promise<{ slug: string }> }) {
  const c = competitorBySlug((await params).slug)
  if (!c) notFound()
  const data = await loadPlans()
  const ours = ourFacts(data?.plans ?? null)
  const tokens = ourTokens(data?.plans ?? null)
  const others = COMPETITORS.filter((x) => x.slug !== c.slug)
  const path = `/alternatives/${c.slug}`
  const faqs = [
    { q: `What is the main difference between ${c.name} and SlidesDone?`, a: c.difference },
    { q: `How much does ${c.name} cost?`, a: c.facts.paid ? `${c.facts.paid.text} This is what ${c.name} showed on its own site on ${checkedLabel(c)}; plans and prices change, so check its site before you decide.` : `Its current prices are on its own website.` },
    { q: 'Does SlidesDone have a free plan?', a: `Yes. ${ours.free} The pricing page shows every plan.` },
    ...(c.alsoCalled?.length ? [{ q: `Is ${c.alsoCalled[0]} the same as ${c.name}?`, a: `People search for ${c.name} as ${c.alsoCalled.join(', ')}. This page compares SlidesDone with ${c.name} however you search for it.` }] : []),
    { q: `Is SlidesDone affiliated with ${c.name}?`, a: `No. ${c.name} is a separate company and its name belongs to its owner.` },
  ]
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <JsonLd data={breadcrumbLd([['Home', '/'], ['Alternatives', '/alternatives'], [`${c.name} alternative`, path]])} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebPage', '@id': `${SITE_URL}${path}#page`, name: `${c.name} alternative: SlidesDone compared`, url: `${SITE_URL}${path}`, ...modified(path), inLanguage: 'en', isPartOf: SITE_REF }} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }} />
      <Header />
      <main>
        <section className="bg-gradient-to-b from-[#f8f9fc] to-[#f0f4f8] border-b-2 border-foreground px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[880px] mx-auto text-center">
            <p className="font-heading font-extrabold text-xs uppercase tracking-wide text-primary">Comparison</p>
            <h1 className="mt-3 font-heading font-extrabold text-4xl md:text-5xl leading-[1.05] text-foreground">{c.name} alternative: SlidesDone vs {c.name}</h1>
            <p className="mt-5 text-lg leading-7 font-medium text-[#475569] max-w-[720px] mx-auto">{c.difference}</p>
            <p className="mt-3 text-sm font-medium text-slate-500">What we say about {c.name} was read on its own site on {checkedLabel(c)}.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/signup" className="inline-flex items-center gap-2 bg-primary text-white font-heading font-extrabold px-6 py-3 rounded-lg border-2 border-foreground shadow-solid">Try SlidesDone free <ArrowRight aria-hidden size={18} /></Link>
              <Link href="/pricing" className="inline-flex items-center gap-2 bg-white text-foreground font-heading font-extrabold px-6 py-3 rounded-lg border-2 border-foreground">See SlidesDone plans</Link>
            </div>
          </div>
        </section>

        <section aria-labelledby="table-h" className="px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[1100px] mx-auto">
            <h2 id="table-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">SlidesDone and {c.name} side by side</h2>
            <div className="mt-8"><ComparisonTable them={c} ours={ours} /></div>
            <p className="mt-6 text-[#475569] leading-7">Try SlidesDone on what you have first, free: <Link href="/free-tools/youtube-to-ppt" className="text-primary font-semibold underline">YouTube to PPT</Link>, <Link href="/free-tools/video-to-ppt" className="text-primary font-semibold underline">video to PPT</Link>, <Link href="/free-tools/text-to-ppt" className="text-primary font-semibold underline">text to PPT</Link> and <Link href="/free-tools/pdf-to-presentation" className="text-primary font-semibold underline">PDF to PPT with AI</Link> each give you the outline in the browser, then a designed deck in the <Link href="/ai-ppt-maker" className="text-primary font-semibold underline">free AI PPT maker</Link>.</p>
            {c.slug === 'gamma' && <p className="mt-3 text-[#475569] leading-7">Already have a deck in Gamma? The free <Link href="/free-tools/gamma-to-ppt" className="text-primary font-semibold underline">Gamma to PPT converter</Link> turns its text into a SlidesDone outline.</p>}
            {(!c.rows || c.rows.includes('paid')) && <p className="mt-4 text-sm text-slate-600">{c.name}&apos;s prices are in {c.priceCurrency ?? 'US dollars'}, as it shows them. SlidesDone&apos;s are shown in {data?.currency ?? 'your local currency'}. The two tools count work differently (credits, presentations or slides), so compare what you will actually make each month, not the price alone.</p>}
          </div>
        </section>

        <section aria-labelledby="choose-h" className="bg-white border-y-2 border-foreground px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[1000px] mx-auto">
            <h2 id="choose-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">Which one fits you</h2>
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl border-2 border-foreground bg-[#f8f9fc] p-6">
                <h3 className="font-heading font-extrabold text-lg">Choose {c.name} if</h3>
                <ul className="mt-4 flex flex-col gap-3">{c.chooseThem.map((t) => <li key={t} className="flex gap-3 text-[#475569] leading-6"><Check aria-hidden size={18} className="mt-1 shrink-0 text-primary" />{t}</li>)}</ul>
              </div>
              <div className="rounded-2xl border-2 border-foreground bg-[#f8f9fc] p-6">
                <h3 className="font-heading font-extrabold text-lg">Choose SlidesDone if</h3>
                <ul className="mt-4 flex flex-col gap-3">{c.chooseUs.map((t) => <li key={t} className="flex gap-3 text-[#475569] leading-6"><Check aria-hidden size={18} className="mt-1 shrink-0 text-primary" />{fill(t, tokens)}</li>)}</ul>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="how-h" className="px-5 md:px-10 py-14 md:py-16">
          <div className="max-w-[816px] mx-auto rounded-2xl border-2 border-foreground bg-white p-6 md:p-8 flex gap-5">
            <Scale aria-hidden size={28} className="text-primary shrink-0 mt-1" />
            <div>
              <h2 id="how-h" className="font-heading font-extrabold text-xl text-foreground">How we checked</h2>
              <p className="mt-3 text-[#475569] leading-7">Every statement about {c.name} comes from its own website (the pricing, product, help and terms pages linked in the table) as read on {checkedLabel(c)}. Where its pages do not say, or contradict each other, the table says so and we do not guess. Plans change often, so confirm the details on its site before you pay. SlidesDone is not affiliated with {c.name}. If something here is out of date, tell us at <a href={`mailto:${SUPPORT_MAIL}`} className="text-primary font-semibold underline">{SUPPORT_MAIL}</a> and we will correct it.</p>
            </div>
          </div>
        </section>

        <section className="px-5 md:px-10 pb-14 md:pb-20" aria-labelledby="faq-h">
          <div className="max-w-[816px] mx-auto">
            <h2 id="faq-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">Questions</h2>
            <div className="mt-8 flex flex-col gap-4">
              {faqs.map((f) => <Card key={f.q} tone="white" radius="2xl" shadow="sm" border hover={false} className="p-6" wrapperClassName="h-auto"><h3 className="font-heading font-extrabold text-base text-foreground">{f.q}</h3><p className="mt-2 text-sm leading-6 font-medium text-[#475569]">{f.a}</p></Card>)}
            </div>
            <p className="mt-8 text-center text-[#475569]">
              More comparisons: {others.map((o, i) => <span key={o.slug}>{i > 0 ? ', ' : ''}<Link href={`/alternatives/${o.slug}`} className="text-primary font-semibold underline">{o.name}</Link></span>)}. See <Link href="/alternatives" className="text-primary font-semibold underline">all alternatives</Link>.
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
