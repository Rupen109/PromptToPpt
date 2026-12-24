import type { Metadata } from 'next'
import { modified } from '@/lib/page-dates'
import { breadcrumbLd, withShare } from '@/lib/seo'
import { SITE_URL } from '@/lib/env'
import { CATEGORIES, DESIGNS_NEWEST_FIRST } from '@prompttoppt/theme'
import { JsonLd } from '@/components/seo/JsonLd'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import Link from 'next/link'
import { Sparkles } from '@prompttoppt/ui/icons'
import { LANDINGS } from '@/lib/template-landing'
import { TemplateGallery } from '@/components/templates/TemplateGallery'
import { loadFreePlanLine } from '@/lib/plans'

export const metadata: Metadata = withShare({
  // "PPT templates" and "slide templates" are how most people (India above all) search for these (docs/seo/keyword-status-2026-12-17/KEYWORDS.md §4)
  title: 'Free PPT Templates & Presentation Templates',
  description: 'Free PPT templates and slide templates for pitch decks, sales, marketing, business, reports, training and project presentations. Designer-made and editable.',
  alternates: { canonical: '/templates' },
})

export default async function TemplatesIndexPage() {
  const freeLine = await loadFreePlanLine()
  return (
    <div className="flex flex-col min-h-screen bg-[#f3f4f9]">
      <Header />
      <main className="max-w-[1280px] w-full mx-auto px-5 md:px-10 py-10 md:py-16">
        <h1 className="font-heading font-extrabold text-4xl md:text-5xl text-foreground leading-tight mb-3">Free presentation templates that look finished on slide one</h1>
        <p className="text-slate-600 text-lg max-w-[760px] mb-10">Free PPT templates and slide templates in eleven categories, for project presentations, pitches, lessons and reports, each with its own story already laid out. Pick a design, open it in the editor, and let the AI assistant rewrite it for your topic.</p>
        {freeLine && <p data-testid="free-plan-line" className="-mt-6 mb-10 inline-flex items-start gap-2 rounded-xl border-2 border-foreground bg-white px-4 py-2 text-sm font-bold text-slate-700"><Sparkles aria-hidden size={16} className="mt-0.5 shrink-0 text-primary" />{freeLine}</p>}
        <TemplateGallery />
        <nav aria-labelledby="collections" className="mt-16">
          <h2 id="collections" className="font-heading font-extrabold text-2xl text-foreground mb-4">Free slide templates by use</h2>
          <ul className="flex flex-wrap gap-3">{LANDINGS.map((l) => <li key={l.slug}><Link href={`/free-templates/${l.slug}`} className="inline-block rounded-full border-2 border-foreground bg-white px-4 py-2 text-sm font-bold text-foreground hover:bg-secondary">Free {l.keyword}</Link></li>)}</ul>
        </nav>
        {/* what "free" means here, said plainly (owner, 2026-12-17): free templates are edited free in the browser; only the free-download templates download without a plan */}
        <section aria-labelledby="free-how" className="mt-14 max-w-[860px]">
          <h2 id="free-how" className="font-heading font-extrabold text-2xl text-foreground mb-3">How the free PPT templates work</h2>
          <p className="text-slate-700 leading-7">Every template marked Free opens in the editor on the free plan: change the words, pictures, colours and fonts in your browser, and ask the AI to rewrite it for your topic. Presenting, sharing and downloading a deck as a PowerPoint or PDF file are on the paid plans. The exception is the <Link href="/free-ppt-templates" className="text-primary font-semibold underline">free PPT templates to download</Link>: those download as an editable .pptx file straight away, with no account.</p>
          <p className="mt-3 text-slate-700 leading-7">Looking for templates with animation? The <Link href="/morph-animation-templates" className="text-primary font-semibold underline">Morph PowerPoint templates</Link> move every object smoothly from one slide to the next; you can watch each one play for free. For a deck written for you instead, use the <Link href="/ai-ppt-maker" className="text-primary font-semibold underline">free AI PPT maker</Link>.</p>
        </section>
        <section aria-labelledby="best-free" className="mt-10 max-w-[860px]">
          <h2 id="best-free" className="font-heading font-extrabold text-2xl text-foreground mb-3">What are the best free PowerPoint templates?</h2>
          <p className="text-slate-700 leading-7">The best free PowerPoint templates fit the meeting you are preparing for, tell the story in a clear order and stay fully editable. Start from the collection for your use above, pitch deck, sales, marketing, business, education and more, or take one of the <Link href="/free-ppt-templates" className="text-primary font-semibold underline">free PPT templates to download</Link>, which open straight in PowerPoint with no account needed.</p>
        </section>
        {/* every template with its address, for search and answer engines (the gallery itself is drawn in the browser) */}
        <JsonLd data={{
          '@context': 'https://schema.org',
          '@graph': [
            { '@type': 'CollectionPage', '@id': `${SITE_URL}/templates#page`, ...modified('/templates'), url: `${SITE_URL}/templates`, name: 'Presentation templates',
              mainEntity: { '@type': 'ItemList', numberOfItems: DESIGNS_NEWEST_FIRST.length, itemListElement: DESIGNS_NEWEST_FIRST.map((d, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}/templates/${d.id}`, name: `${d.name} (${CATEGORIES.find((c) => c.id === d.category)?.name ?? d.category})` })) } },
            { ...breadcrumbLd([['Home', '/'], ['Templates', '/templates']]), '@context': undefined },
          ],
        }} />
      </main>
      <Footer />
    </div>
  )
}
