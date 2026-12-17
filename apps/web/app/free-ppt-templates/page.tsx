import { ArrowRight, Download, FileDown, Sparkles, Type, UserX } from '@prompttoppt/ui/icons'
import type { Metadata } from 'next'
import Link from 'next/link'
import { CATEGORIES, DESIGNS_NEWEST_FIRST, designById, templateContents, type TemplateDesign } from '@prompttoppt/theme'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { TemplateThumb } from '@/components/templates/TemplateThumb'
import { freeDownloadUrl, googleFontUrl } from '@/components/templates/FreeDownloadCard'
import { SITE_URL } from '@/lib/env'
import { modified } from '@/lib/page-dates'
import { ORG_REF, SITE_REF, breadcrumbLd, faqLd, firstFit, ldJson, withShare, type Faq } from '@/lib/seo'
import { THUMB_PX, THUMB_VERSIONS } from '@/lib/template-thumbs'

/**
 * The hub for "free ppt templates" / "free ppt templates download" / "free presentation templates download no login": every design flagged `freeDownload`
 * (packages/theme TemplateDesign), each with a direct .pptx download (services/api routes/free-templates.ts) and a link to edit it with AI. Read from the flag when
 * the page is built, so a new free-download template appears here on its own. The category filter is plain links and CSS (:target), so it works without JavaScript.
 */
const PATH = '/free-ppt-templates'

/** the free-download designs, newest first; a flagged row whose id another design already has is left out (the API refuses it too: its id is the other design's) */
const freeDesigns = (): TemplateDesign[] => DESIGNS_NEWEST_FIRST.filter((d) => d.freeDownload && designById(d.id) === d)
const catName = (id: string) => CATEGORIES.find((c) => c.id === id)?.name ?? id
const fontsOf = (d: TemplateDesign) => ({ heading: d.theme.fonts.heading, body: d.theme.fonts.body })
/** the families used across the set, in a readable list ("Inter, Sora and Lato") */
const listWords = (w: string[]) => (w.length <= 1 ? w.join('') : `${w.slice(0, -1).join(', ')} and ${w[w.length - 1]}`)

function faqs(designs: TemplateDesign[]): Faq[] {
  const families = [...new Set(designs.flatMap((d) => [d.theme.fonts.heading, d.theme.fonts.body]))].sort()
  return [
    { q: 'Are these PowerPoint templates really free?', a: 'Yes. Every template on this page downloads as a .pptx file at no cost: no account, no payment details and no trial. The last slide of each file is a short credit saying it was made with SlidesDone; it is a separate slide, so you can delete it.' },
    { q: 'Can I download these free PPT templates without login or sign-up?', a: 'Yes. The download button gives you the file straight away, without login, without sign-up and with no email. You only need a free SlidesDone account if you want to edit a template in the browser or have the AI write it for your topic.' },
    { q: 'Which fonts do the templates use?', a: `Each template names its fonts next to its download button, with a link to each one. They are all free on Google Fonts${families.length ? ` (this set uses ${listWords(families)})` : ''}. Install them before you open the file, or PowerPoint shows a similar font instead.` },
    { q: 'Can I edit them with AI?', a: 'Yes. Choose "Edit free with AI" on any template to open it in SlidesDone with a free account, then describe your topic and the AI rewrites the slides in that design. You can also change any text, picture or colour by hand.' },
    { q: 'Do they work in Google Slides?', a: 'They are PowerPoint (.pptx) files. Google Slides can import a .pptx: upload it to Google Drive and open it with Google Slides, or use File, Import slides. Fonts, effects and animations can look a little different there.' },
  ]
}

export async function generateMetadata(): Promise<Metadata> {
  const n = freeDesigns().length
  return withShare({
    title: 'Free PPT Templates: Download Free, No Login',
    description: firstFit([
      `Free PPT templates to download as PowerPoint files with no login and no sign-up: ${n} designed decks with sample slides, plus free AI editing if you want it.`,
      `Free PPT templates to download as PowerPoint files with no login and no sign-up: ${n} designed decks with sample slides.`,
      'Free PPT templates to download as PowerPoint files with no login and no sign-up.',
    ], 158),
    alternates: { canonical: PATH },
  })
}

/** one CSS rule per category: the chosen category's anchor (#c-<id>) is the page's :target, which hides the other cards and marks its chip; no anchor = all cards */
function filterCss(ids: string[]): string {
  return [
    '.ft-target{display:block;position:relative;top:-96px;visibility:hidden;height:0}',
    '.ft-target:target~.ft-grid>li{display:none}',
    '.ft-target:target~.ft-chips a[data-all]{background:#fff;color:#181b25}',
    ...ids.map((id) => `#c-${id}:target~.ft-grid>li[data-cat="${id}"]{display:block}#c-${id}:target~.ft-chips a[href="#c-${id}"]{background:#181b25;color:#fff}`),
  ].join('')
}

export default function Page() {
  const designs = freeDesigns()
  const cats = CATEGORIES.filter((c) => designs.some((d) => d.category === c.id))
  const list = faqs(designs)
  const counts = designs.map((d) => templateContents(d.id)?.length ?? 0).filter((n) => n > 0)
  const slides = counts.length === 0 ? '' : Math.min(...counts) === Math.max(...counts) ? `${counts[0]} slides` : `${Math.min(...counts)} to ${Math.max(...counts)} slides`
  const ld = [
    {
      '@context': 'https://schema.org', '@type': 'CollectionPage', '@id': `${SITE_URL}${PATH}#page`, url: `${SITE_URL}${PATH}`, name: 'Free PPT templates to download, no login',
      description: 'PowerPoint templates that download free as .pptx files, with no account needed.', ...modified(PATH), inLanguage: 'en', isPartOf: SITE_REF, publisher: ORG_REF,
      mainEntity: {
        '@type': 'ItemList', name: 'Free PowerPoint templates', numberOfItems: designs.length,
        itemListElement: designs.map((d, i) => ({ '@type': 'ListItem', position: i + 1, name: `${d.name} PowerPoint template`, url: `${SITE_URL}/templates/${d.id}` })),
      },
    },
    breadcrumbLd([['Home', '/'], ['Templates', '/templates'], ['Free PPT templates', PATH]]),
    faqLd(list),
  ]

  return (
    <div className="flex flex-col min-h-screen bg-[#f3f4f9]">
      <Header />
      <main>
        <section className="px-5 md:px-10 pt-10 md:pt-14 pb-8">
          <div className="max-w-[1280px] mx-auto">
            <nav aria-label="Breadcrumb" className="tap-pad text-sm text-slate-600 mb-5">
              <Link href="/" className="text-primary underline underline-offset-2 hover:no-underline">Home</Link> <span aria-hidden>/</span>{' '}
              <Link href="/templates" className="text-primary underline underline-offset-2 hover:no-underline">Templates</Link> <span aria-hidden>/</span> Free PPT templates
            </nav>
            <h1 className="font-heading font-extrabold text-4xl md:text-5xl leading-[1.05] text-foreground max-w-[900px]">Free PPT templates to download, no login</h1>
            <div className="mt-5 max-w-[760px] flex flex-col gap-3 text-lg leading-7 font-medium text-[#475569]">
              <p>Every template on this page is a free download: a PowerPoint (.pptx) file the moment you click, without login and without sign-up. There is no email and no payment, and no watermark on your slides: you get the file, open it in PowerPoint (or import it into Google Slides) and make it yours. They are free slides templates for pitches, sales, marketing, school lessons, reports and more.</p>
              <p>Each file holds the template&rsquo;s own sample slides{slides ? ` (${slides})` : ''}, with placeholder words and pictures to replace, and ends with one small credit slide you can delete. If you would rather not write the slides yourself, open the same template in SlidesDone and the AI fills it in for your topic.</p>
            </div>
            <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-foreground">
              <li className="flex items-center gap-2"><UserX aria-hidden size={16} className="text-primary" /> No account needed</li>
              <li className="flex items-center gap-2"><FileDown aria-hidden size={16} className="text-primary" /> .pptx for PowerPoint</li>
              <li className="flex items-center gap-2"><Type aria-hidden size={16} className="text-primary" /> Free Google Fonts</li>
              <li className="flex items-center gap-2"><Sparkles aria-hidden size={16} className="text-primary" /> Optional free AI editing</li>
            </ul>
          </div>
        </section>

        <section id="templates" aria-labelledby="t-h" className="px-5 md:px-10 pb-16 scroll-mt-24">
          <div className="max-w-[1280px] mx-auto">
            <h2 id="t-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground">{designs.length} free presentation templates to download for PowerPoint</h2>
            {designs.length === 0 ? (
              <p className="mt-4 font-medium text-[#475569]">The first free download templates are on their way. Meanwhile, <Link href="/templates" className="text-primary font-semibold underline">browse every template</Link> and edit one free in your browser.</p>
            ) : (
              <div className="mt-5">
                <style dangerouslySetInnerHTML={{ __html: filterCss(cats.map((c) => c.id)) }} />
                {cats.map((c) => <span key={c.id} id={`c-${c.id}`} className="ft-target" aria-hidden />)}
                <nav aria-label="Filter templates by category" className="ft-chips flex flex-wrap gap-2.5">
                  <a href="#templates" data-all className="rounded-full border-2 border-foreground bg-foreground px-4 py-2 text-sm font-bold text-white hover:bg-secondary hover:text-foreground">All</a>
                  {cats.map((c) => <a key={c.id} href={`#c-${c.id}`} className="rounded-full border-2 border-foreground bg-white px-4 py-2 text-sm font-bold text-foreground hover:bg-secondary">{c.name}</a>)}
                </nav>
                <ul className="ft-grid mt-7 grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
                  {designs.map((d, i) => {
                    const f = fontsOf(d)
                    const version = THUMB_VERSIONS[d.id]
                    return (
                      <li key={d.id} data-cat={d.category}>
                        <Card index={i % 6} hover={false} className="overflow-hidden h-full flex flex-col">
                          <div className="p-5 pb-0">
                            <Link href={`/templates/${d.id}`} className="block border-2 border-foreground rounded-2xl overflow-hidden" aria-label={`${d.name}: see the template`}>
                              {version ? (
                                <div className="aspect-video overflow-hidden bg-slate-100">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={`/template-thumbs/${d.id}.webp?v=${version}`} width={THUMB_PX.width} height={THUMB_PX.height} alt={`${d.name} free PowerPoint template, cover slide`} loading={i < 3 ? 'eager' : 'lazy'} decoding="async" className="h-full w-full object-cover" />
                                </div>
                              ) : <TemplateThumb designId={d.id} />}
                            </Link>
                          </div>
                          <div className="p-5 flex flex-col flex-1">
                            <p className="font-heading font-extrabold text-xs tracking-wide uppercase text-primary">{catName(d.category)}</p>
                            <h3 className="font-heading font-extrabold text-xl text-foreground mt-1">{d.name}</h3>
                            <p className="text-sm text-slate-600 mt-1">{d.tagline}</p>
                            <p className="mt-2 text-xs font-medium text-[#475569]">
                              {f.heading === f.body ? 'Font: ' : 'Fonts: '}
                              <a href={googleFontUrl(f.heading)} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2 hover:no-underline">{f.heading}</a>
                              {f.heading !== f.body && <>{' and '}<a href={googleFontUrl(f.body)} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2 hover:no-underline">{f.body}</a></>}
                            </p>
                            <div className="mt-auto pt-4 flex flex-wrap items-center gap-3">
                              <Button href={freeDownloadUrl(d.id)} rel="nofollow" variant="accent" size="md" aria-label={`Download .pptx: ${d.name} free template`}><Download aria-hidden size={16} strokeWidth={2.5} />Download .pptx</Button>
                              <Link href={`/templates/${d.id}`} className="inline-flex items-center gap-1.5 font-heading font-extrabold text-sm text-primary hover:underline">Edit free with AI<ArrowRight aria-hidden size={14} /></Link>
                            </div>
                          </div>
                        </Card>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
          </div>
        </section>

        <section className="bg-white border-y-2 border-foreground px-5 md:px-10 py-14 md:py-16" aria-labelledby="how-h">
          <div className="max-w-[1000px] mx-auto">
            <h2 id="how-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">How to use a free template</h2>
            <ol className="mt-8 grid gap-5 md:grid-cols-3">
              {[
                { t: 'Download the .pptx', x: 'Click Download on any template. The file arrives straight away; there is nothing to sign up for.' },
                { t: 'Install its fonts', x: 'Each template names its fonts. They are free on Google Fonts; with them installed the slides look exactly as designed.' },
                { t: 'Make it yours', x: 'Replace the sample words and pictures in PowerPoint, and delete the credit slide at the end if you like.' },
              ].map((s, i) => (
                <li key={s.t} className="list-none">
                  <Card tone="cream" radius="2xl" shadow="sm" border hover={false} className="p-6 h-full" wrapperClassName="h-full">
                    <p className="font-heading font-extrabold text-sm text-primary">Step {i + 1}</p>
                    <h3 className="mt-1 font-heading font-extrabold text-lg text-foreground">{s.t}</h3>
                    <p className="mt-2 text-sm leading-6 font-medium text-[#475569]">{s.x}</p>
                  </Card>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="px-5 md:px-10 py-14 md:py-16" aria-labelledby="faq-h">
          <div className="max-w-[816px] mx-auto">
            <h2 id="faq-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">Questions</h2>
            <div className="mt-8 flex flex-col gap-4">
              {list.map((f) => <Card key={f.q} tone="white" radius="2xl" shadow="sm" border hover={false} className="p-6" wrapperClassName="h-auto"><h3 className="font-heading font-extrabold text-base text-foreground">{f.q}</h3><p className="mt-2 text-sm leading-6 font-medium text-[#475569]">{f.a}</p></Card>)}
            </div>
          </div>
        </section>

        <section className="bg-secondary border-y-2 border-foreground px-5 md:px-10 py-12 text-center">
          <h2 className="font-heading font-extrabold text-2xl md:text-3xl text-foreground">Want more designs?</h2>
          <p className="mt-3 text-base font-medium text-foreground max-w-[560px] mx-auto">Browse the full template library and edit any design in your browser, or let the AI write the whole deck from your topic.</p>
          <div className="mt-6"><Button href="/templates" variant="accent" size="lg" arrow>Browse all templates</Button></div>
        </section>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ld) }} />
      </main>
      <Footer />
    </div>
  )
}
