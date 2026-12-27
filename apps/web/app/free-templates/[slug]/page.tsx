import { ArrowRight } from '@prompttoppt/ui/icons'
import { modified } from '@/lib/page-dates'
import { HoverLink } from '@/components/ui/HoverLink'
import type { Metadata } from 'next'
import { ORG_REF, SITE_REF, breadcrumbLd, firstFit, sentenceCase, withShare } from '@/lib/seo'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CATEGORIES, DESIGNS_NEWEST_FIRST, designById, templateContents } from '@prompttoppt/theme'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { TemplateThumb } from '@/components/templates/TemplateThumb'
import { LANDINGS, landingBySlug, landingDesigns } from '@/lib/template-landing'
import { SITE_URL } from '@/lib/env'

export const dynamicParams = false

const designsWord = (k: number) => (k === 1 ? 'design' : 'designs')
/** "A", "A and B", "A, B and C" */
const andList = (xs: string[]) => (xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)
export const generateStaticParams = () => LANDINGS.map((l) => ({ slug: l.slug }))

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const l = landingBySlug(slug)
  if (!l) return {}
  const inCat = landingDesigns(l, DESIGNS_NEWEST_FIRST)
  const n = inCat.length
  const free = inCat.filter((d) => !d.premium).length
  // "Free" leads only while the category really has free designs, and the description says how many are free and how many need Pro (SEO audit #23: the old
  // "Free pitch deck templates: 30 designed pitch decks" read as if all 30 were free, when most are Pro)
  const lead = free > 0 ? `Free ${l.keyword}` : l.keyword
  return withShare({
    // the page's own search phrase in the title, the H1 and the first words of the description
    // "(PPT)" is added to the title of the collections whose phrase does not already say it: "ppt" is in about 30% of what people type for templates (docs/seo/TEMPLATE_KEYWORD_PLAN_2026-12-21.md)
    title: firstFit(/\bPPT\b/i.test(l.keyword) ? [lead, l.keyword] : [`${lead} (PPT)`, lead, l.keyword], 47),
    // whole sentences only, longest wording that fits (no cut-off "…"); "HR" keeps its capitals, and a noun that already ends in "deck" is not given a second one
    description: (() => {
      const kw = sentenceCase(l.keyword)
      const noun = sentenceCase(l.noun)
      const decks = /\bdecks?$/i.test(noun) ? noun.replace(/decks?$/i, 'decks') : `${noun} decks`
      const deckOf = (k: number) => (k === 1 ? decks.replace(/decks$/, 'deck') : decks)
      const split = free === n ? `${n} free designed ${deckOf(n)}` : free > 0 ? `${free} free designed ${deckOf(free)} and ${n - free} more with Pro` : `${n} designed ${deckOf(n)} with Pro`
      const head = free > 0 ? `Free ${kw}` : kw.charAt(0).toUpperCase() + kw.slice(1)
      const core = `${head}: ${split}, to edit in your browser with AI that fills them in for your topic.`
      const short = free === n ? `${n} free ${designsWord(n)}` : free > 0 ? `${free} free ${designsWord(free)} and ${n - free} more with Pro` : `${n} ${designsWord(n)} with Pro`
      // the page's free .pptx downloads (rounds 11-15): "free X template download without sign up" is a searched phrase, and true for these designs
      const dls = inCat.filter((d) => d.freeDownload)
      const dlLine = dls.length ? ` ${andList(dls.map((d) => d.name))} ${dls.length === 1 ? 'is a free PPT download' : 'are free PPT downloads'}, no sign-up.` : ''
      return firstFit([...(dlLine ? [`${core}${dlLine}`] : []), `${core} Also ${l.also[0]}.`, core, `${head}: ${short}, to edit in your browser with AI that fills them in for your topic.`, `${head}: ${short}, to edit in your browser with AI.`], 158)
    })(),
    alternates: { canonical: `/free-templates/${l.slug}` },
  })
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const l = landingBySlug(slug)
  if (!l) notFound()
  const cat = CATEGORIES.find((c) => c.id === l.category)!
  const designs = landingDesigns(l, DESIGNS_NEWEST_FIRST)
  const free = designs.filter((d) => !d.premium).length
  // templates with their own sample deck differ in length: say the range
  const counts = designs.map((d) => templateContents(d.id)!.length)
  const slides = Math.min(...counts) === Math.max(...counts) ? String(counts[0]) : `${Math.min(...counts)}–${Math.max(...counts)}`
  const others = LANDINGS.filter((x) => x.slug !== l.slug)
  // "which template for which meeting": only rows whose template is still in the catalogue, named as it is today
  // the designs on this page that download as a .pptx with no account (`freeDownload`, one or more): said in the intro and answered in the FAQ
  const dls = designs.filter((d) => d.freeDownload)
  const noun = l.noun.toLowerCase()
  const one = dls.length === 1
  const faqs = dls.length ? [...l.faqs, { q: `Can I download a free ${noun} template without sign-up?`, a: `Yes. ${andList(dls.map((d) => d.name))} ${one ? 'downloads' : 'download'} as a PowerPoint (.pptx) file without sign-up or login: no account, no email and no payment. The other ${noun} templates here are edited in your browser, the free ones with a free account and the rest with Pro.` }] : l.faqs
  const meetings = (l.meetings ?? []).flatMap(([id, meeting, why]) => { const d = designById(id); return d && designs.some((x) => x.id === id) ? [{ id, name: d.name, meeting, why }] : [] })
  const ld = [
    // the list sits inside a CollectionPage: the page's own date belongs to the page (an ItemList has no dateModified), and the breadcrumb matches the one on the page
    {
      '@context': 'https://schema.org', '@type': 'CollectionPage', '@id': `${SITE_URL}/free-templates/${l.slug}#page`, url: `${SITE_URL}/free-templates/${l.slug}`, name: free > 0 ? `Free ${l.keyword}` : l.keyword,
      ...modified(`/free-templates/${l.slug}`), inLanguage: 'en', isPartOf: SITE_REF, publisher: ORG_REF,
      mainEntity: { '@type': 'ItemList', name: `${l.keyword}`, alternateName: l.also, numberOfItems: designs.length, itemListElement: designs.map((d, i) => ({ '@type': 'ListItem', position: i + 1, name: d.name, url: `${SITE_URL}/templates/${d.id}` })) },
    },
    breadcrumbLd([['Home', '/'], ['Templates', '/templates'], [l.label ?? cat.name, `/free-templates/${l.slug}`]]),
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
  ]
  return (
    <div className="flex flex-col min-h-screen bg-[#f3f4f9]">
      <Header />
      <main>
        <section className="px-5 md:px-10 pt-10 md:pt-14 pb-8">
          <div className="max-w-[1280px] mx-auto">
            <nav aria-label="Breadcrumb" className="tap-pad text-sm text-slate-600 mb-5"><Link href="/templates" className="text-primary underline underline-offset-2 hover:no-underline">Templates</Link> <span aria-hidden>/</span> {l.label ?? cat.name}</nav>
            <h1 className="font-heading font-extrabold text-4xl md:text-5xl leading-[1.05] text-foreground max-w-[860px]">{free > 0 ? `Free ${l.keyword}` : l.keyword}</h1>
            <div className="mt-5 max-w-[760px] flex flex-col gap-3 text-lg leading-7 font-medium text-[#475569]">{l.intro.map((p) => <p key={p}>{p}</p>)}{dls.length > 0 && <p>{dls.map((d, i) => <span key={d.id}>{i > 0 ? (i === dls.length - 1 ? ' and ' : ', ') : ''}<Link href={`/templates/${d.id}`} className="text-primary font-semibold underline underline-offset-2">{d.name}</Link></span>)} {one ? 'is a free download' : 'are free downloads'}: get {one ? 'it' : 'them'} as a PowerPoint (.pptx) file without sign-up or login, on {one ? 'its' : 'their'} own page or with all the <Link href="/free-ppt-templates" className="text-primary font-semibold underline underline-offset-2">free PPT templates to download</Link>.</p>}</div>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Button href="#templates" variant="accent" size="lg" arrow>Browse templates</Button>
              <p className="text-sm font-medium text-[#475569]">{slides} slides each · edit free in your browser · {free} {designsWord(free)} free, {designs.length - free} with Pro</p>
            </div>
          </div>
        </section>

        <section id="templates" aria-labelledby="t-h" className="px-5 md:px-10 pb-16 scroll-mt-24">
          <div className="max-w-[1280px] mx-auto">
            <h2 id="t-h" className="sr-only">{l.noun} templates</h2>
            <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {designs.map((d, i) => (
                <li key={d.id}>
                  <Card index={i % 6} className="group/card overflow-hidden h-full">
                    <HoverLink href={`/templates/${d.id}`} className="block" aria-label={`${d.name} — ${d.tagline}`}>
                      <div className="p-5 pb-0"><div className="border-2 border-foreground rounded-2xl overflow-hidden"><TemplateThumb designId={d.id} /></div></div>
                      <div className="p-5">
                        <div className="font-heading font-extrabold text-xs tracking-wide uppercase text-primary">{d.premium ? 'Pro' : 'Free'}</div>
                        <h3 className="font-heading font-extrabold text-xl text-foreground mt-1">{d.name}</h3>
                        <p className="text-sm text-slate-600 mt-1">{d.tagline}</p>
                        <span className="mt-3 inline-flex items-center gap-1.5 font-heading font-extrabold text-sm text-primary">Use this template<ArrowRight aria-hidden size={14} /></span>
                      </div>
                    </HoverLink>
                  </Card>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="bg-white border-y-2 border-foreground px-5 md:px-10 py-14 md:py-16">
          <div className="max-w-[1000px] mx-auto">
            <h2 className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">What every {l.noun.toLowerCase()} template covers</h2>
            <p className="mt-3 text-center text-sm md:text-base font-medium text-[#475569] max-w-[680px] mx-auto">{(() => { const c = l.covers ?? cat.covers; return c.charAt(0).toUpperCase() + c.slice(1) })()}.</p>
            <ul className="mt-8 grid gap-5 md:grid-cols-3">
              {l.tips.map((t) => (
                <li key={t.title} className="list-none"><Card tone="cream" radius="2xl" shadow="sm" border hover={false} className="p-6 h-full" wrapperClassName="h-full"><h3 className="font-heading font-extrabold text-lg text-foreground">{t.title}</h3><p className="mt-2 text-sm leading-6 font-medium text-[#475569]">{t.text}</p></Card></li>
              ))}
            </ul>
          </div>
        </section>

        {meetings.length > 0 && (
          <section aria-labelledby="meet-h" className="px-5 md:px-10 pt-14 md:pt-16">
            <div className="max-w-[1000px] mx-auto">
              <h2 id="meet-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">Which {l.noun.toLowerCase()} template for which meeting</h2>
              <div className="mt-8 overflow-x-auto rounded-2xl border-2 border-foreground bg-white">
                <table className="w-full min-w-[620px] text-start text-sm">
                  <thead><tr className="border-b-2 border-foreground bg-[#f8f9fc]"><th scope="col" className="p-4 font-heading font-extrabold">Meeting</th><th scope="col" className="p-4 font-heading font-extrabold">Template</th><th scope="col" className="p-4 font-heading font-extrabold">Why it fits</th></tr></thead>
                  <tbody>{meetings.map((m) => <tr key={m.id} className="border-b border-[#e2e8f0] last:border-0"><th scope="row" className="p-4 font-bold text-foreground align-top">{m.meeting}</th><td className="p-4 align-top"><Link href={`/templates/${m.id}`} className="font-semibold text-primary underline underline-offset-2">{m.name}</Link></td><td className="p-4 text-[#475569] align-top">{m.why}</td></tr>)}</tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        <section className="px-5 md:px-10 py-14 md:py-16">
          <div className="max-w-[816px] mx-auto">
            <h2 className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">Questions</h2>
            <div className="mt-8 flex flex-col gap-4">
              {faqs.map((f) => <Card key={f.q} tone="white" radius="2xl" shadow="sm" border hover={false} className="p-6" wrapperClassName="h-auto"><h3 className="font-heading font-extrabold text-base text-foreground">{f.q}</h3><p className="mt-2 text-sm leading-6 font-medium text-[#475569]">{f.a}</p></Card>)}
            </div>
          </div>
        </section>

        <section className="bg-secondary border-y-2 border-foreground px-5 md:px-10 py-12 text-center">
          <h2 className="font-heading font-extrabold text-2xl md:text-3xl text-foreground">Prefer to start from a prompt?</h2>
          <p className="mt-3 text-base font-medium text-foreground max-w-[560px] mx-auto">Describe your topic and the AI builds a designed, editable deck for you in about a minute.</p>
          <div className="mt-6"><Button href="/signup" variant="accent" size="lg" arrow>Create a free deck</Button></div>
        </section>

        <section className="px-5 md:px-10 py-12" aria-labelledby="more-h">
          <div className="max-w-[1280px] mx-auto">
            {l.category === 'pitch' && <p className="mb-8 font-medium text-[#475569]">Want the AI to write the deck for you? Try the <Link href="/ai-pitch-deck-generator" className="text-primary font-semibold underline">AI pitch deck generator</Link>.</p>}
            <p className="mb-8 font-medium text-[#475569]">Want a file now? The <Link href="/free-ppt-templates" className="text-primary font-semibold underline">free PPT templates to download</Link> come as an editable .pptx with no account. Prefer movement? See the <Link href="/morph-animation-templates" className="text-primary font-semibold underline">Morph PowerPoint templates</Link>.</p>
            <h2 id="more-h" className="font-heading font-extrabold text-xl text-foreground">More template collections</h2>
            <ul className="mt-4 flex flex-wrap gap-3">{others.map((o) => <li key={o.slug}><Link href={`/free-templates/${o.slug}`} className="inline-block rounded-full border-2 border-foreground bg-white px-4 py-2 text-sm font-bold text-foreground hover:bg-secondary">Free {o.keyword}</Link></li>)}</ul>
          </div>
        </section>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      </main>
      <Footer />
    </div>
  )
}
