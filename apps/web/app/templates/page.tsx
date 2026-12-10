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
  title: 'Free Presentation Templates',
  description: 'Free presentation templates for pitch decks, sales, marketing, business strategy, reports and training: designer-made, animated, editable. Free and Pro.',
  alternates: { canonical: '/templates' },
})

export default async function TemplatesIndexPage() {
  const freeLine = await loadFreePlanLine()
  return (
    <div className="flex flex-col min-h-screen bg-[#f3f4f9]">
      <Header />
      <main className="max-w-[1280px] w-full mx-auto px-5 md:px-10 py-10 md:py-16">
        <h1 className="font-heading font-extrabold text-4xl md:text-5xl text-foreground leading-tight mb-3">Free presentation templates that look finished on slide one</h1>
        <p className="text-slate-600 text-lg max-w-[720px] mb-10">Ten categories, each with its own story already laid out. Pick a design, open it in the editor, and let the AI assistant rewrite it for your topic.</p>
        {freeLine && <p data-testid="free-plan-line" className="-mt-6 mb-10 inline-flex items-start gap-2 rounded-xl border-2 border-foreground bg-white px-4 py-2 text-sm font-bold text-slate-700"><Sparkles aria-hidden size={16} className="mt-0.5 shrink-0 text-primary" />{freeLine}</p>}
        <TemplateGallery />
        <nav aria-labelledby="collections" className="mt-16">
          <h2 id="collections" className="font-heading font-extrabold text-2xl text-foreground mb-4">Browse by use</h2>
          <ul className="flex flex-wrap gap-3">{LANDINGS.map((l) => <li key={l.slug}><Link href={`/free-templates/${l.slug}`} className="inline-block rounded-full border-2 border-foreground bg-white px-4 py-2 text-sm font-bold text-foreground hover:bg-secondary">Free {l.keyword}</Link></li>)}</ul>
        </nav>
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
