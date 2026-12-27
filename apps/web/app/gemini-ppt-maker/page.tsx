import { ArrowRight, FileText, MessageSquare, Presentation, Sparkles } from '@prompttoppt/ui/icons'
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
 * "Gemini PPT maker" (competitor study 2026-12-23: a competitor's one /gemini-ppt-maker page brings about 1,500 visits a month in India from 13 phrases that rank 2 to 4,
 * all of low difficulty). What is said about Gemini here is only what is true of THIS product (the privacy page lists Google's Gemini models as the AI provider of every
 * plan; the plan decides which one) and what the free tools already do with a Gemini answer. Nothing is claimed about what Google's own apps can or cannot do.
 */
export const metadata: Metadata = withShare({
  title: 'Gemini PPT Maker: Make a Deck with Gemini AI',
  description: 'Gemini PPT maker: type a topic and Google’s Gemini models write the slides of an editable deck. Or paste a Gemini answer and turn it into slides. Free to start.',
  alternates: { canonical: '/gemini-ppt-maker' },
})

const STEPS = [
  { icon: Sparkles, title: 'Type your topic above', text: 'One or two sentences are enough: the subject, who it is for and how long. Or attach a PDF, Word file or website link and the slides use what it says.' },
  { icon: Presentation, title: 'Gemini writes the slides', text: `${SITE_NAME} sends your request to Google’s Gemini models, which plan the story, write each slide and choose pictures. The layout and design are drawn by ${SITE_NAME}, so every slide fits.` },
  { icon: MessageSquare, title: 'Edit by chatting', text: 'Open the deck in your browser and ask for changes in plain words: “shorten slide 3”, “add a chart”, “make it darker”. Every change can be undone.' },
] as const

/** which start fits which situation: each row names a thing that exists today (the free tools, the home box, the file tools) */
const START_ROWS = [
  ['You have a topic', 'Type it in the box above', 'A whole deck, written and designed'],
  ['You wrote an outline in Gemini', 'Paste it into the ChatGPT or Gemini to PPT tool', 'A clean slide-by-slide outline, then a designed deck'],
  ['You have a PDF or a Word file', 'Attach it in the box above, or use the PDF to PPT tool', 'Slides built from what the file says'],
  ['You have a YouTube video', 'Use the YouTube to PPT tool', 'Key points turned into slides'],
] as const

function faqsFor(f: PlanFacts | null): Faq[] {
  return [
    { q: 'What is a Gemini PPT maker?', a: `A Gemini PPT maker is a tool that uses Google’s Gemini AI models to write the slides of a PowerPoint presentation. ${SITE_NAME} does that: you describe the presentation, Gemini writes it, and the editor lays it out as real, editable slides.` },
    { q: 'Can I make a Google Gemini PPT here?', a: 'Yes. A Google Gemini PPT made in SlidesDone is written by Google’s Gemini models and then designed into slides you can edit and download. Describe the topic or add a file, and the Gemini AI PPT maker plans the deck.' },
    { q: 'Does SlidesDone use Google Gemini?', a: `Yes. Every plan uses Google’s Gemini models; the plan decides which one. If Google’s service is unavailable, the same Gemini models are reached through a backup route. See the privacy page for who handles what.` },
    { q: 'Is the Gemini PPT maker free?', a: `You can start free. The free plan makes and edits presentations with AI in your browser, with monthly credits and no card. ${exportLine(f)}` },
    { q: 'Can I turn a Gemini answer into a PPT?', a: 'Yes. Ask Gemini for a slide-by-slide outline, copy its answer and paste it into the free ChatGPT or Gemini to PPT tool. It removes the Markdown marks and chat filler and gives you a clean outline you can turn into a designed deck.' },
    { q: 'Can I edit the PPT in PowerPoint afterwards?', a: `Yes. Every slide is built from real text boxes, shapes, charts and tables, so the exported .pptx stays editable in PowerPoint. ${exportLine(f)}` },
    { q: 'Can the deck be in Hindi or another language?', a: 'Yes. Choose the language of the deck next to the prompt box before you create it, and the slides are written in that language.' },
    { q: 'How is this different from asking Gemini for slides in a chat?', a: `A chat answer is text. ${SITE_NAME} takes the request through to a finished presentation: a chosen design, laid-out slides with pictures, charts and tables, and an editor where you keep changing it by chatting.` },
  ]
}

export default async function GeminiPptMakerPage() {
  const [facts, freeLine] = await Promise.all([loadPlanFacts(), loadFreePlanLine()])
  const faqs = faqsFor(facts)
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <JsonLd data={breadcrumbLd([['Home', '/'], ['Gemini PPT maker', '/gemini-ppt-maker']])} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Gemini PPT Maker', url: `${SITE_URL}/gemini-ppt-maker`, ...modified('/gemini-ppt-maker'), isPartOf: SITE_REF, about: APP_REF }} />
      <Header />
      <main>
        <section className="bg-gradient-to-b from-[#f8f9fc] to-[#f0f4f8] border-b-2 border-foreground px-4 sm:px-6 pt-10 pb-12 md:pt-16 md:pb-16 text-center">
          <p className="font-heading font-extrabold text-xs uppercase tracking-wide text-primary">Gemini AI PPT maker</p>
          <h1 className="mt-3 mx-auto max-w-[860px] font-heading font-extrabold text-[1.9rem] sm:text-5xl leading-[1.12] text-foreground text-balance">Gemini PPT Maker: make a presentation with Gemini AI</h1>
          <p className="mt-5 mx-auto max-w-[700px] text-base sm:text-lg leading-7 font-medium text-[#475569]">
            Type a topic and Google’s Gemini models write the slides, {SITE_NAME} designs them, and you get an editable PowerPoint-style deck in your browser. Add a PDF or a link if you want the slides to use your own material.
          </p>
          <div className="mt-8">
            <PromptBox freeLine={freeLine} initialPrompt="" />
          </div>
        </section>

        <section className="px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[1000px] mx-auto">
            <h2 className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">How to make a PPT with Gemini AI</h2>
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
            <h2 className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">Which Gemini PPT start is right for you?</h2>
            <p className="mt-4 text-center text-[#475569] leading-7 max-w-[760px] mx-auto">Every route ends in the same editor and the same designs. Pick the one that matches what you already have.</p>
            <div tabIndex={0} role="region" aria-label="Comparison table, scrolls sideways on a small screen" className="mt-8 overflow-x-auto rounded-2xl border-2 border-foreground bg-white focus-visible:outline-2 focus-visible:outline-primary">
              <table className="w-full min-w-[560px] text-start text-sm">
                <thead><tr className="border-b-2 border-foreground bg-[#f8f9fc]"><th scope="col" className="p-4 font-heading font-extrabold">You have</th><th scope="col" className="p-4 font-heading font-extrabold">Do this</th><th scope="col" className="p-4 font-heading font-extrabold">You get</th></tr></thead>
                <tbody>{START_ROWS.map(([have, doThis, get]) => <tr key={have} className="border-b border-[#e2e8f0] last:border-0"><th scope="row" className="p-4 font-bold text-foreground align-top">{have}</th><td className="p-4 text-[#475569] align-top">{doThis}</td><td className="p-4 text-[#475569] align-top">{get}</td></tr>)}</tbody>
              </table>
            </div>
            <div className="mt-8 flex flex-wrap justify-center gap-3 text-sm font-bold">
              <Link href="/free-tools/chatgpt-to-ppt" className="inline-flex items-center gap-2 rounded-lg border-2 border-foreground bg-white px-4 py-2"><FileText aria-hidden size={16} />ChatGPT or Gemini to PPT</Link>
              <Link href="/free-tools/pdf-to-ppt" className="inline-flex items-center gap-2 rounded-lg border-2 border-foreground bg-white px-4 py-2"><FileText aria-hidden size={16} />PDF to PPT</Link>
              <Link href="/free-tools/youtube-to-ppt" className="inline-flex items-center gap-2 rounded-lg border-2 border-foreground bg-white px-4 py-2"><FileText aria-hidden size={16} />YouTube to PPT</Link>
            </div>
          </div>
        </section>

        <section className="px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[760px] mx-auto">
            <h2 className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">What Gemini does here, and what {SITE_NAME} does</h2>
            <p className="mt-5 text-[#475569] leading-7">Gemini is the writer. It reads your topic, plans the story, writes the points on every slide and suggests what picture each slide needs. That is the part a language model is good at.</p>
            <p className="mt-4 text-[#475569] leading-7">{SITE_NAME} is the designer and the safety net. Code, not the model, picks a layout that fits each slide, keeps the text inside its boxes, applies one template across the deck, and checks the result in code: a figure you never gave is taken out, and a section you asked for that is missing is written again. That is why you get a deck you can present, not a wall of text.</p>
            <p className="mt-6 text-center"><Link href="/signup?from=gemini-ppt-maker" className="inline-flex items-center gap-2 bg-primary text-white font-heading font-extrabold px-6 py-3 rounded-lg border-2 border-foreground shadow-solid">Create a free deck <ArrowRight aria-hidden size={18} /></Link></p>
            <p className="mt-8 text-center text-sm text-[#475569]">More ways in: <Link href="/ai-ppt-maker" className="text-primary font-semibold underline">free AI PPT maker</Link> · <Link href="/free-templates" className="text-primary font-semibold underline">free PPT templates</Link> · <Link href="/alternatives" className="text-primary font-semibold underline">compare AI presentation makers</Link></p>
          </div>
        </section>

        <FaqSection faqs={faqs} more />
      </main>
      <Footer />
    </div>
  )
}
