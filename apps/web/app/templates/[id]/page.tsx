import { ArrowRight, LayoutList, Clapperboard, Ruler, Pencil } from '@prompttoppt/ui/icons'
import { templateModified } from '@/lib/page-dates'
import { HoverLink } from '@/components/ui/HoverLink'
import type { Metadata } from 'next'
import { JsonLd } from '@/components/seo/JsonLd'
import { ORG_REF, breadcrumbLd, firstFit, sentenceCase, withShare } from '@/lib/seo'
import { SITE_URL } from '@/lib/env'
import { slideKinds, templateDescription, templateHeading, templateTitle } from '@/lib/template-seo'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CATEGORIES, DESIGNS, DESIGNS_NEWEST_FIRST, designById, isDark, photoCreditsFor, slideTitle, templateContents, templateDeckSource, unsplashLink } from '@prompttoppt/theme'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { Card } from '@/components/ui/Card'
import { TemplatePreview, UseTemplateButton } from '@/components/templates/TemplatePreview'
import { TemplateThumb } from '@/components/templates/TemplateThumb'
import { FreeDownloadCard } from '@/components/templates/FreeDownloadCard'
import { THUMB_PX, THUMB_VERSIONS } from '@/lib/template-thumbs'
import { landingByCategory } from '@/lib/template-landing'

export const dynamicParams = false
export const generateStaticParams = () => DESIGNS.map((d) => ({ id: d.id }))

const categoryOf = (id: string) => CATEGORIES.find((c) => c.id === id)!

/** the template's cover picture (made ahead of time, 640 × 360): its share card and the `image` of its structured data (SEO keyword audit 2026-12-17, G7) */
const coverOf = (id: string, name: string) => (THUMB_VERSIONS[id] ? { url: `/template-thumbs/${id}.webp?v=${THUMB_VERSIONS[id]}`, ...THUMB_PX, alt: `Cover slide of the ${name} template` } : undefined)

/** the free template collection a template belongs to (every category has one), named as its own page names itself */
function collectionOf(categoryId: string) {
  const l = landingByCategory(categoryId)
  if (!l) return undefined
  const free = DESIGNS.some((d) => d.category === categoryId && !d.premium)
  return { href: `/free-templates/${l.slug}`, name: free ? `Free ${l.keyword}` : l.keyword, all: `See all ${free ? 'free ' : ''}${sentenceCase(l.keyword)}` }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const d = designById(id)
  if (!d) return {}
  const cat = categoryOf(d.category)
  return withShare({
    // the topic people search for leads the title (lib/template-seo.ts); "Free" only on the templates that are free
    title: templateTitle(d, cat.name),
    // whole sentences only, longest wording that fits (no cut-off "…"). The tagline is what makes each page's description its own: a long one (some run to 200
    // characters) is led by the part before its first colon or semicolon, and the last resort names the template instead of being the same on every page
    description: templateDescription(d, templateContents(d.id)!.map((x) => x.layout)) ?? (() => {
      const full = d.tagline.replace(/[.\s]+$/, '')
      const tag = full.length <= 100 ? full : (full.split(/[:;]/)[0] ?? '').trim()
      const n = templateContents(d.id)!.length
      const deck = `A ready-made ${n}-slide ${sentenceCase(cat.name)} deck`
      return firstFit([
        `${tag}. ${deck} with animated transitions. Open it in the editor and make it yours.`,
        `${tag}. ${deck} with animated transitions, ready to edit.`,
        `${tag}. ${deck}. Open it in the editor and make it yours.`,
        `${tag}. ${deck} to edit in your browser.`,
        `${tag}. ${deck}.`,
        `${tag}. A ready-made ${n}-slide template.`,
        `${d.name}: ${deck.replace(/^A /, 'a ')}. Open it in the editor and make it yours.`,
      ], 158)
    })(),
    alternates: { canonical: `/templates/${d.id}` },
  }, coverOf(d.id, d.name))
}

export default async function TemplatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const d = designById(id)
  if (!d) notFound()
  const cat = categoryOf(d.category)
  const slides = templateContents(d.id)!
  // what the deck covers: a template with its own (or topic) deck is described by that deck's slides; one on its category's generic deck by the category's usual contents
  const covers = templateDeckSource(d.id) === 'category' ? cat.covers : `${slides.slice(1, -1).slice(0, 5).map((x) => slideTitle(x).replace(/[.:]+$/, '').toLowerCase()).join(', ')} and more`
  const related = DESIGNS_NEWEST_FIRST.filter((x) => x.category === d.category && x.id !== d.id).slice(0, 3)
  const motion = d.theme.motion
  const collection = collectionOf(d.category)
  const cover = coverOf(d.id, d.name)
  const trail: [string, string][] = [['Home', '/'], ['Templates', '/templates'], ...(collection ? [[collection.name, collection.href] as [string, string]] : []), [d.name, `/templates/${d.id}`]]
  return (
    <div className="flex flex-col min-h-screen bg-[#f3f4f9]">
      {/* the template as answer engines read it: a presentation document with its slides, look and price, and where it sits */}
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@graph': [
          { '@type': 'PresentationDigitalDocument', '@id': `${SITE_URL}/templates/${d.id}#template`, ...templateModified(d.id, d.added), url: `${SITE_URL}/templates/${d.id}`, name: templateHeading(d),
            description: `${d.tagline}. ${slides.length} slides covering ${covers}.`, genre: cat.name, inLanguage: 'en', isAccessibleForFree: !d.premium,
            ...(cover ? { image: { '@type': 'ImageObject', url: `${SITE_URL}${cover.url}`, width: cover.width, height: cover.height, caption: cover.alt } } : {}),
            numberOfPages: slides.length, hasPart: slides.map((x, i) => ({ '@type': 'CreativeWork', position: i + 1, name: slideTitle(x) })), publisher: ORG_REF },
          { ...breadcrumbLd(trail), '@context': undefined },
        ],
      }} />
      <Header />
      <main className="max-w-[1280px] w-full mx-auto px-5 md:px-10 py-8 md:py-12">
        {/* the same trail as the breadcrumb data: Home › Templates › its free collection › this template (the collection is linked from every template page, G1) */}
        <nav aria-label="Breadcrumb" className="tap-pad text-sm text-slate-600 mb-6">
          <ol className="flex flex-wrap items-center gap-x-1.5">
            {trail.map(([name, href], i) => (
              <li key={href} className="list-none inline-flex items-center gap-x-1.5">
                {i > 0 && <span aria-hidden>›</span>}
                {i < trail.length - 1 ? <Link href={href} className="text-primary underline underline-offset-2 hover:no-underline">{name}</Link> : <span aria-current="page" className="text-foreground font-semibold">{name}</span>}
              </li>
            ))}
          </ol>
        </nav>
        <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_380px] gap-8 lg:gap-12 items-start">
          {/* the browser gets only titles, three colours and the cover picture here; the live deck is fetched when the preview is used (TemplatePreview) */}
          <TemplatePreview designId={d.id} name={d.name} titles={slides.map((x) => slideTitle(x))} cover={THUMB_VERSIONS[d.id]}
            look={{ background: d.theme.colors.background, text: d.theme.colors.textPrimary, accent: d.theme.colors.accent }} />
          <aside className="lg:sticky lg:top-28">
            <div className="font-heading font-extrabold text-xs uppercase tracking-wide text-primary mb-2">{cat.name} · {d.premium ? 'Pro' : 'Free'}</div>
            <h1 className="font-heading font-extrabold text-4xl text-foreground leading-tight mb-3">{templateHeading(d)}</h1>
            <p className="text-slate-700 text-lg mb-6">{d.tagline}.</p>
            <ul className="text-sm text-slate-700 space-y-2 mb-8">
              <li className="flex items-start gap-2"><LayoutList aria-hidden size={16} className="mt-1 shrink-0" /><span><b>{slides.length} slides</b>: {covers}.</span></li>
              <li className="flex items-start gap-2"><Clapperboard aria-hidden size={16} className="mt-1 shrink-0" /><span>Animated: {motion && motion.entrance !== 'none' ? `${motion.entrance.replace('-', ' ')} entrances and ${motion.transition} slide transitions` : 'smooth slide transitions'}.</span></li>
              <li className="flex items-start gap-2"><Ruler aria-hidden size={16} className="mt-1 shrink-0" /><span>Works in 16:9, 4:3 and square.</span></li>
              <li className="flex items-start gap-2"><Pencil aria-hidden size={16} className="mt-1 shrink-0" /><span>Fully editable — and the AI assistant can rewrite it for your topic.</span></li>
            </ul>
            {/* a FREE DOWNLOAD template (round 11): its .pptx downloads with no account, so that comes first */}
            {d.freeDownload && <FreeDownloadCard id={d.id} name={d.name} fonts={{ heading: d.theme.fonts.heading, body: d.theme.fonts.body }} className="mb-6" />}
            <UseTemplateButton designId={d.id} premium={d.premium} />
            <p className="text-xs text-slate-600 mt-6">Sample text and numbers are placeholders for a fictional company — replace them with your own.</p>
          </aside>
        </div>
        {/* what the deck holds, readable without JavaScript (search and answer engines read this, not the live preview) */}
        <div className="mt-16 grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
          <section aria-labelledby="inside">
            <h2 id="inside" className="font-heading font-extrabold text-2xl text-foreground mb-2">What is inside the {d.name} template</h2>
            <p className="text-slate-700 mb-6">{slides.length} slides in a proven order for a {cat.name.toLowerCase()} deck: {covers}. Each slide comes with a presenter note.</p>
            <ol className="space-y-3">
              {slides.map((x, i) => (
                <li key={i} className="list-none rounded-xl border border-border bg-white p-4">
                  <div className="font-heading font-extrabold text-foreground">{i + 1}. {slideTitle(x)}</div>
                  {x.speakerNotes && <p className="mt-1 text-sm text-slate-700">{x.speakerNotes}</p>}
                </li>
              ))}
            </ol>
          </section>
          <section aria-labelledby="details">
            <h2 id="details" className="font-heading font-extrabold text-2xl text-foreground mb-4">Template details</h2>
            <dl className="rounded-xl border border-border bg-white p-4 text-sm grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
              <dt className="font-bold text-foreground">Category</dt><dd className="text-slate-700">{cat.name}</dd>
              <dt className="font-bold text-foreground">Slides</dt><dd className="text-slate-700">{slides.length}</dd>
              <dt className="font-bold text-foreground">Slide types</dt><dd className="text-slate-700">{slideKinds(slides.map((x) => x.layout))}</dd>
              <dt className="font-bold text-foreground">Look</dt><dd className="text-slate-700">{isDark(d.theme.colors.background) ? 'Dark' : 'Light'} background</dd>
              <dt className="font-bold text-foreground">Fonts</dt><dd className="text-slate-700">{d.theme.fonts.heading === d.theme.fonts.body ? d.theme.fonts.heading : `${d.theme.fonts.heading} (headings), ${d.theme.fonts.body} (text)`}</dd>
              <dt className="font-bold text-foreground">Sizes</dt><dd className="text-slate-700">16:9, 4:3 and square</dd>
              <dt className="font-bold text-foreground">Price</dt><dd className="text-slate-700">{d.premium ? 'Pro template (paid plans)' : 'Free'}</dd>
              <dt className="font-bold text-foreground">Edit</dt><dd className="text-slate-700">In the browser, by hand or with the AI assistant; export to PowerPoint and PDF on paid plans</dd>
              {d.freeDownload && <><dt className="font-bold text-foreground">Download</dt><dd className="text-slate-700">Free as a PowerPoint (.pptx) file, no account needed</dd></>}
              {/* the template's own photos (Unsplash): every photographer credited and linked, as the Unsplash API guidelines ask */}
              {photoCreditsFor(d.ownPhotos).length > 0 && <><dt className="font-bold text-foreground">Photos</dt><dd className="text-slate-700">{photoCreditsFor(d.ownPhotos).map((c, i, all) => <span key={c.profile}>{i > 0 ? (i === all.length - 1 ? ' and ' : ', ') : ''}<a href={unsplashLink(c.profile)} rel="nofollow noopener" className="underline underline-offset-2 hover:text-primary">{c.name}</a></span>)} on <a href={unsplashLink('https://unsplash.com/')} rel="nofollow noopener" className="underline underline-offset-2 hover:text-primary">Unsplash</a></dd></>}
            </dl>
          </section>
        </div>
        <section className="mt-20" aria-labelledby="more">
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <h2 id="more" className="font-heading font-extrabold text-2xl text-foreground">More {cat.name.toLowerCase()} templates</h2>
            {collection && <Link href={collection.href} className="inline-flex items-center gap-1.5 font-heading font-extrabold text-primary underline-offset-2 hover:underline">{collection.all} <ArrowRight aria-hidden size={16} /></Link>}
          </div>
          <ul className="grid sm:grid-cols-3 gap-8">
            {related.map((r, i) => (
              <li key={r.id}>
                <Card index={i} className="group/card overflow-hidden h-full">
                  <HoverLink href={`/templates/${r.id}`} className="block">
                    <div className="p-4 pb-0"><div className="border-2 border-foreground rounded-xl overflow-hidden"><TemplateThumb designId={r.id} className="transition-transform duration-500 motion-safe:group-hover/card:scale-[1.04]" /></div></div>
                    <div className="p-4"><div className="font-heading font-extrabold text-lg">{r.name}</div><div className="text-sm text-slate-600">{r.tagline}</div></div>
                  </HoverLink>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Footer />
    </div>
  )
}
