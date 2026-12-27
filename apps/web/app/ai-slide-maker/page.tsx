import { ArrowRight, BarChart3, Image as ImageIcon, LayoutTemplate, MessageSquare, Presentation, Sparkles } from '@prompttoppt/ui/icons'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { JsonLd } from '@/components/seo/JsonLd'
import FaqSection from '@/components/sections/FaqSection'
import { PromptBox } from '@/components/sections/PromptBox'
import { APP_REF, SITE_NAME, SITE_REF, breadcrumbLd, withShare, type Faq } from '@/lib/seo'
import { SITE_URL } from '@/lib/env'
import { modified } from '@/lib/page-dates'
import { exportLine, loadPlanFacts, type PlanFacts } from '@/lib/plan-facts'
import { loadFreePlanLine } from '@/lib/plans'

/**
 * "AI slide maker" / "slidemaker" (competitor study 2026-12-23: a competitor's AI slide creator page and the phrase "slidemaker" bring search visits; /ai-ppt-maker already covers
 * "PPT maker"). This page is about SLIDES, not the whole file: what a slide maker does for one slide and for a deck. Only things true of this product are said (layouts, pictures,
 * charts and tables, templates, Edit with AI); nothing is claimed about another tool.
 */
export const metadata: Metadata = withShare({
  title: 'AI Slide Maker: Free Slides from Any Topic',
  description: 'AI slide maker: type a topic or add a file and get designed, editable slides in your browser. Also called a slidemaker or AI slide generator. Free to start.',
  alternates: { canonical: '/ai-slide-maker' },
})

const STEPS = [
  { icon: Sparkles, title: 'Say what the slides are for', text: 'Write the topic, who will watch and roughly how many slides. Or add a PDF, Word file, web link or YouTube video and the slides use what it says.' },
  { icon: LayoutTemplate, title: 'The AI plans and designs each slide', text: `${SITE_NAME} writes a title and short points for every slide, picks a layout that fits what the slide says, and applies one template across the whole deck.` },
  { icon: MessageSquare, title: 'Change any slide by asking', text: 'Open the slides in your browser. Type or click to edit, or ask in plain words: “make slide 4 shorter”, “add a chart here”, “use a darker look”. Every change can be undone.' },
] as const

/** the kinds of slide the maker draws, each a thing the editor really makes (text, pictures, charts, tables) */
const SLIDE_KINDS = [
  { icon: Presentation, title: 'Title and agenda slides', text: 'An opening slide with your title, and a short list of what the talk covers, so the audience knows the route.' },
  { icon: ImageIcon, title: 'Text and picture slides', text: 'A heading, a few short points and a picture beside them. Pictures come from a free photo library or your own uploads.' },
  { icon: BarChart3, title: 'Chart and table slides', text: 'When you give the numbers, the slide shows them as a chart or a table you can edit like any other.' },
  { icon: LayoutTemplate, title: 'List and comparison slides', text: 'Points set out as a list or side by side, so two options or three steps are easy to take in.' },
] as const

const ROWS = [
  ['One slide, now', 'Ask Edit with AI to add or redraw it', 'A new slide in the same design'],
  ['A whole deck from a topic', 'Type it in the box above', 'Every slide written and designed'],
  ['Slides from a document', 'Attach the PDF, Word or Excel file', 'Slides built from what the file says'],
  ['Slides from a script or notes', 'Paste the text in the box or the text to PPT tool', 'A slide-by-slide outline, then a deck'],
] as const

function faqsFor(f: PlanFacts | null): Faq[] {
  return [
    { q: 'What is an AI slide maker?', a: `An AI slide maker is a tool that writes and designs slides for you. You give it a topic or a file, and it returns a set of slides with titles, points, pictures and a consistent look. ${SITE_NAME} is an AI slide maker: every slide stays editable, so the first draft is a start, not a finish.` },
    { q: 'Is a slidemaker the same as an AI slide generator?', a: 'Yes, they describe the same kind of tool. You will see AI slide maker, slidemaker, AI slide generator, AI slide creator and slide deck maker used for tools that draft slides from your input. What differs is what you can start from and how much you can change afterwards.' },
    { q: 'Is there a free AI slide maker?', a: `Yes. ${SITE_NAME} is a free AI slide maker to start: the free plan makes and edits slides with AI in your browser, with monthly credits and no card. ${exportLine(f)}` },
    { q: 'How do I make slides with AI?', a: 'Type what the slides are about, who they are for and how many you want, or attach a file. Press create, then edit any slide by hand or by asking the AI. Choose the language of the slides before you create them if you want something other than English.' },
    { q: 'Can the AI slide maker add pictures and charts?', a: 'Yes. Slides can carry pictures from a free photo library or your uploads, and charts and tables when you give it numbers. Every one of them is an object you can move, resize or replace.' },
    { q: 'Can I change just one slide?', a: 'Yes. Click the slide and edit it, or ask Edit with AI to rewrite, shorten, add a picture or redraw only that slide. The rest of the deck stays as it is.' },
    { q: 'Can I make slides from a PDF or a document?', a: 'Yes. Add a PDF, Word, Excel or PowerPoint file, a web link or a YouTube video, and the slides are built from what it says. Check every number against your source before you present.' },
    { q: 'Can I use the slides in PowerPoint?', a: `Yes. Each slide is built from real text boxes, shapes, charts and tables, so the exported .pptx opens and edits in PowerPoint. ${exportLine(f)}` },
  ]
}

export default async function AiSlideMakerPage() {
  const [facts, freeLine] = await Promise.all([loadPlanFacts(), loadFreePlanLine()])
  const faqs = faqsFor(facts)
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <JsonLd data={breadcrumbLd([['Home', '/'], ['AI slide maker', '/ai-slide-maker']])} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebPage', name: 'AI Slide Maker', url: `${SITE_URL}/ai-slide-maker`, ...modified('/ai-slide-maker'), isPartOf: SITE_REF, about: APP_REF }} />
      <Header />
      <main>
        <section className="bg-gradient-to-b from-[#f8f9fc] to-[#f0f4f8] border-b-2 border-foreground px-4 sm:px-6 pt-10 pb-12 md:pt-16 md:pb-16 text-center">
          <p className="font-heading font-extrabold text-xs uppercase tracking-wide text-primary">AI slide maker</p>
          <h1 className="mt-3 mx-auto max-w-[860px] font-heading font-extrabold text-[1.9rem] sm:text-5xl leading-[1.12] text-foreground text-balance">AI Slide Maker: make slides from a topic or a file</h1>
          <p className="mt-5 mx-auto max-w-[700px] text-base sm:text-lg leading-7 font-medium text-[#475569]">
            A slidemaker that writes and designs every slide for you. Type a topic, or add a PDF or a link, and edit the finished slides in your browser.
          </p>
          <div className="mt-8">
            <PromptBox freeLine={freeLine} initialPrompt="" />
          </div>
        </section>

        <section className="px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[1000px] mx-auto">
            <h2 className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">How the AI slide maker works</h2>
            <ol className="mt-8 grid gap-5 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title} className="rounded-2xl border-2 border-foreground bg-white p-6">
                  <div className="flex items-center gap-3"><span className="grid place-items-center w-10 h-10 rounded-xl bg-secondary border-2 border-foreground font-heading font-extrabold">{i + 1}</span><s.icon aria-hidden size={22} className="text-primary" /></div>
                  <h3 className="mt-4 font-heading font-extrabold text-lg">{s.title}</h3>
                  <p className="mt-2 text-[#475569] leading-6">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="bg-white border-y-2 border-foreground px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[1000px] mx-auto">
            <h2 className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">The kinds of slide it makes</h2>
            <p className="mt-4 text-center text-[#475569] leading-7 max-w-[760px] mx-auto">A good deck mixes a few kinds of slide. The slide maker chooses the layout that suits what each slide says, and you can swap it for another.</p>
            <ul className="mt-8 grid gap-5 sm:grid-cols-2">
              {SLIDE_KINDS.map((k) => (
                <li key={k.title} className="rounded-2xl border-2 border-foreground bg-[#f8f9fc] p-6">
                  <div className="flex items-center gap-3"><k.icon aria-hidden size={22} className="text-primary" /><h3 className="font-heading font-extrabold text-lg">{k.title}</h3></div>
                  <p className="mt-2 text-[#475569] leading-6">{k.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[1000px] mx-auto">
            <h2 className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">Which way to make slides fits you?</h2>
            <p className="mt-4 text-center text-[#475569] leading-7 max-w-[760px] mx-auto">Every route ends in the same editor and the same designs. Pick the one that matches what you already have.</p>
            <div tabIndex={0} role="region" aria-label="Comparison table, scrolls sideways on a small screen" className="mt-8 overflow-x-auto rounded-2xl border-2 border-foreground bg-white focus-visible:outline-2 focus-visible:outline-primary">
              <table className="w-full min-w-[560px] text-start text-sm">
                <thead><tr className="border-b-2 border-foreground bg-[#f8f9fc]"><th scope="col" className="p-4 font-heading font-extrabold">You want</th><th scope="col" className="p-4 font-heading font-extrabold">Do this</th><th scope="col" className="p-4 font-heading font-extrabold">You get</th></tr></thead>
                <tbody>{ROWS.map(([want, doThis, get]) => <tr key={want} className="border-b border-[#e2e8f0] last:border-0"><th scope="row" className="p-4 font-bold text-foreground align-top">{want}</th><td className="p-4 text-[#475569] align-top">{doThis}</td><td className="p-4 text-[#475569] align-top">{get}</td></tr>)}</tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="bg-white border-y-2 border-foreground px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[760px] mx-auto">
            <h2 className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">Tips for better slides from any slide maker</h2>
            <ul className="mt-6 space-y-3 text-[#475569] leading-7 list-disc ps-6">
              <li><strong className="text-foreground">One idea per slide.</strong> If a slide needs two headings, make it two slides.</li>
              <li><strong className="text-foreground">Short points.</strong> Say the detail out loud; keep the words on the slide to a line or two.</li>
              <li><strong className="text-foreground">Give real numbers.</strong> A chart is only as good as the figures you provide, so add yours instead of letting the AI guess.</li>
              <li><strong className="text-foreground">Read every slide once.</strong> Check names, dates and figures against your source before you present.</li>
              <li><strong className="text-foreground">End with one clear slide.</strong> A summary, a decision or your contact details beats a blank “Thank you”.</li>
            </ul>
            <p className="mt-8 text-center"><Link href="/signup?from=ai-slide-maker" className="inline-flex items-center gap-2 bg-primary text-white font-heading font-extrabold px-6 py-3 rounded-lg border-2 border-foreground shadow-solid">Create free slides <ArrowRight aria-hidden size={18} /></Link></p>
            <p className="mt-8 text-center text-sm text-[#475569]">More ways in: <Link href="/ai-ppt-maker" className="text-primary font-semibold underline">free AI PPT maker</Link> · <Link href="/templates" className="text-primary font-semibold underline">slide templates</Link> · <Link href="/ppt-topics" className="text-primary font-semibold underline">PPT topic ideas</Link> · <Link href="/free-tools/text-to-ppt" className="text-primary font-semibold underline">text to PPT</Link> · <Link href="/alternatives" className="text-primary font-semibold underline">compare with other tools</Link></p>
          </div>
        </section>

        <FaqSection faqs={faqs} more />
      </main>
      <Footer />
    </div>
  )
}
