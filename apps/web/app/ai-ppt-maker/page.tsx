import { ArrowRight, FileText, LayoutTemplate, MessageSquare, PencilRuler, Presentation, Sparkles } from '@prompttoppt/ui/icons'
import { modified } from '@/lib/page-dates'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { JsonLd } from '@/components/seo/JsonLd'
import FaqSection from '@/components/sections/FaqSection'
import { COLLECTION_LINKS, LinkRow, MAKE_FROM_LINKS } from '@/components/sections/LinkRows'
import { APP_REF, SITE_NAME, SITE_REF, breadcrumbLd, withShare, type Faq } from '@/lib/seo'
import { SITE_URL } from '@/lib/env'
import { exportLine, loadPlanFacts, type PlanFacts } from '@/lib/plan-facts'
import { loadFreePlanLine } from '@/lib/plans'

/**
 * The hub for "AI PPT maker / AI slide generator / AI PowerPoint generator" (docs/seo/keyword-status-2026-12-17/KEYWORDS.md §2, §9). "Free" is said of what the free
 * plan really does (owner, 2026-12-17): making and editing decks with AI. Downloading is on paid plans, and the page says so in plain words (lib/plan-facts.ts).
 */
export const metadata: Metadata = withShare({
  title: 'Free AI PPT Maker: Make a PowerPoint with AI',
  description: 'Free AI PPT maker and AI slide generator: describe a topic or add a PDF, text or YouTube link and get an editable PowerPoint deck in seconds. Start free.',
  alternates: { canonical: '/ai-ppt-maker' },
})

const STEPS = [
  { icon: Sparkles, title: 'Say what it is about', text: 'Type a topic in a sentence or two, or add a PDF, Word, Excel or PowerPoint file, an email, a website link, your own recording or a YouTube transcript as the source.' },
  { icon: Presentation, title: 'The AI builds the deck', text: 'It writes every slide, picks a template that fits your topic and lays out text, pictures, charts and tables for you.' },
  { icon: PencilRuler, title: 'Edit, share, export', text: 'Change anything in your browser and ask the AI to rewrite a slide, free. On a paid plan, share a link and export to PowerPoint, PDF or images.' },
] as const

const FEATURES = [
  { icon: FileText, title: 'Start from your own material', text: 'Turn a report, spreadsheet, email thread or video into slides. The AI uses your facts and numbers, so the deck says what your source says.' },
  { icon: LayoutTemplate, title: 'Designer templates', text: 'Light and dark looks for pitch decks, sales, marketing, strategy, education and reports. Pick one yourself or let the AI choose.' },
  { icon: MessageSquare, title: 'Edit by chatting', text: 'Ask for a shorter slide, a different tone or a new background. The AI changes the slide and you can undo it.' },
  { icon: PencilRuler, title: 'Or build it yourself', text: 'Create from scratch with text, shapes, tables, charts, pictures and backgrounds. No AI credits are used.' },
] as const

/** the "AI slide generator or a template?" comparison: what each start gives you */
const START_ROWS = [
  ['You have', 'A topic, notes or a document', 'A clear idea of the slides you want'],
  ['What you do', 'Describe it, or add the file', 'Pick a design and type over the sample'],
  ['What you get', 'A whole deck written for your topic', 'A finished design with sample words to replace'],
  ['Best for', 'A first draft fast, or turning a long source into a talk', 'Full control of every word, or a look you already like'],
] as const

/** this page's own questions (KEYWORDS.md §9): what people searching "AI PPT maker" ask, answered from the plan data */
function faqsFor(f: PlanFacts | null): Faq[] {
  return [
    { q: 'What is AI slides?', a: 'AI slides are presentation slides that an AI writes and lays out for you from a short description or a document. In SlidesDone you type a topic or add a file, and the AI plans the story, writes each slide, picks a design and places the text, pictures, charts and tables. You then edit every slide by hand or by asking the AI.' },
    { q: 'Is there a free AI PPT maker?', a: `Yes. SlidesDone's free plan makes and edits presentations with AI in your browser${f ? `: ${f.freeSummary}` : ', with monthly credits, the full editor and Edit with AI'}. No card is needed. ${exportLine(f)}` },
    { q: 'AI slide generator or a template: which should I use?', a: 'Use the AI slide generator when you have a topic, notes or a document and want a whole first draft written for you. Use a template when you know what each slide should say and want a finished design to type into. You can mix them: start from a template and let the AI rewrite it for your topic.' },
    { q: 'Can AI make a PPT from text, a PDF or a YouTube video?', a: 'Yes. Paste text or a script, upload a PDF, Word, Excel or PowerPoint file, add a web link, or paste a YouTube transcript, and the AI builds the slides from what that source says. The free tools Text to PPT, PDF to PPT with AI and YouTube to PPT start from each of these.' },
    { q: 'What is the best AI PPT maker?', a: 'The best AI PPT maker is the one that fits what you start with and what you must hand in. Check five things: it works from your own files as well as a topic, its slides are real text boxes you can edit in PowerPoint, you can change a slide by asking, you can make and edit a deck on a free plan, and the price is in your own currency. SlidesDone does all five; the comparison pages set it beside other tools using what each tool’s own site says.' },
    { q: 'Is SlidesDone an AI slide maker or an AI slideshow maker?', a: 'It is an AI slide maker and AI presentation generator: an AI slide deck generator that writes and designs a whole presentation you can edit, present and share. If you want a video slideshow of photos set to music, a video editor is the better tool; SlidesDone makes presentations.' },
    { q: 'What is presentation AI?', a: 'Presentation AI is software that uses artificial intelligence to plan, write and design a presentation for you. You give it a topic or a file, and it returns slides you can edit. People also call it an AI presentation maker, a presentation maker AI, or a presentation AI maker. SlidesDone is one: it makes a presentation with AI from a topic, notes, a PDF or a link, and every slide stays editable.' },
    { q: 'How do I make a presentation with AI in SlidesDone?', a: 'To make a presentation with AI in SlidesDone, type what the talk is about, or add a file, and choose the language. The AI plans the slides and writes them in a design you can change. To create a presentation using AI from a document, add the PDF, Word, Excel or PowerPoint file instead of typing a topic. Then edit any slide by hand, or ask Edit with AI to change it.' },
    { q: 'Is there a free presentation AI?', a: 'Yes. SlidesDone has a presentation AI free to start: you can make and edit decks with AI on the free plan, with monthly credits. Sign up, describe your topic, and edit the first draft in your browser.' },
    { q: 'What is an AI-powered presentation generator?', a: 'An AI-powered presentation generator is a tool that writes and lays out slides from your input. You will also see it called an AI-powered presentation maker, an AI-powered presentation tool, AI-powered presentation software, or AI-powered presentation tools in the plural. They all describe the same idea: the AI does the first draft, and you edit it. SlidesDone is an AI-powered presentation generator that works from a topic, a document or a link.' },
    { q: 'Can I make a PowerPoint presentation with AI?', a: 'Yes. A PowerPoint presentation AI tool builds the slides for you, and the result opens in PowerPoint as real text boxes, shapes, charts and tables. If you search for a power point presentation AI or a PPT presentation AI, this is what you get: a deck made by AI that you can still edit in PowerPoint after you export it.' },
    { q: 'What is the best PPT maker AI?', a: 'The best PPT maker AI is the one that fits your starting point: a topic, a long document, a YouTube video or a rough outline. Look for editable slides, your own files as input, and a clear way to fix a slide when the first try is wrong. SlidesDone is built around those three things, so try it with your real topic and judge the first draft yourself.' },
    { q: 'Is SlidesDone a slidemaker?', a: 'Yes. A slidemaker, also written as slide maker, turns your idea into slides. SlidesDone is an AI slidemaker: it writes the slides, designs them, and lets you edit every one in the browser.' },
    { q: 'Can I edit the AI PowerPoint in PowerPoint?', a: `Yes, after you export it. Every slide is built from real text boxes, shapes, charts and tables, so the .pptx file stays editable in PowerPoint. ${exportLine(f)}` },
  ]
}

export default async function AIPPTMakerPage() {
  const [facts, freeLine] = await Promise.all([loadPlanFacts(), loadFreePlanLine()])
  const faqs = faqsFor(facts)
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <JsonLd data={breadcrumbLd([['Home', '/'], ['AI PPT maker', '/ai-ppt-maker']])} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Free AI PPT Maker', url: `${SITE_URL}/ai-ppt-maker`, ...modified('/ai-ppt-maker'), isPartOf: SITE_REF, about: APP_REF }} />
      <Header />
      <main>
        <section className="bg-gradient-to-b from-[#f8f9fc] to-[#f0f4f8] border-b-2 border-foreground px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[880px] mx-auto text-center">
            <p className="font-heading font-extrabold text-xs uppercase tracking-wide text-primary">AI PowerPoint generator</p>
            <h1 className="mt-3 font-heading font-extrabold text-4xl md:text-5xl leading-[1.05] text-foreground">Free AI PPT Maker: make a PowerPoint presentation in seconds</h1>
            {/* the answer first: what it is, in plain words (also what an AI assistant will quote) */}
            <p className="mt-5 text-lg leading-7 font-medium text-[#475569] max-w-[700px] mx-auto">
              {`${SITE_NAME} is a free AI PPT maker and AI slide generator. Describe your topic or add a document, and it writes the slides, picks a design and gives you an editable presentation in your browser. Boardroom-ready presentations, free, with no design skills needed.`}
            </p>
            {freeLine && <p data-testid="free-plan-line" className="mt-5 inline-flex items-start gap-2 rounded-xl border-2 border-foreground bg-white px-4 py-2 text-sm font-bold text-slate-700 text-start"><Sparkles aria-hidden size={16} className="mt-0.5 shrink-0 text-primary" />{freeLine}</p>}
            <p className="mt-3 text-sm font-medium text-[#475569]">{exportLine(facts)}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/signup" className="inline-flex items-center gap-2 bg-primary text-white font-heading font-extrabold px-6 py-3 rounded-lg border-2 border-foreground shadow-solid">Create a free deck <ArrowRight aria-hidden size={18} /></Link>
              <Link href="/templates" className="inline-flex items-center gap-2 bg-white text-foreground font-heading font-extrabold px-6 py-3 rounded-lg border-2 border-foreground">Browse templates</Link>
            </div>
          </div>
        </section>

        <section className="px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[1000px] mx-auto">
            <h2 className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">How to make a presentation with AI</h2>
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

        <section className="px-5 md:px-10 pb-14 md:pb-20">
          <div className="max-w-[1000px] mx-auto">
            <h2 className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">What the AI slide generator does for you</h2>
            <ul className="mt-8 grid gap-5 md:grid-cols-2">
              {FEATURES.map((f) => (
                <li key={f.title} className="rounded-2xl border-2 border-foreground bg-white p-6 flex gap-4">
                  <f.icon aria-hidden size={26} className="text-primary shrink-0 mt-1" />
                  <div><h3 className="font-heading font-extrabold text-lg">{f.title}</h3><p className="mt-1 text-[#475569] leading-6">{f.text}</p></div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="bg-white border-y-2 border-foreground px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[1000px] mx-auto">
            <h2 className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">AI PowerPoint generator from text, PDF or YouTube</h2>
            <p className="mt-4 text-center text-[#475569] leading-7 max-w-[760px] mx-auto">
              The deck can start from what you already have. Paste a script or notes and the AI splits it into slides; upload a PDF and it picks out what matters; paste a YouTube transcript and it summarises the video. Each of these has a free tool that gives you the outline first, then opens it in the editor as a designed deck.
            </p>
            <LinkRow id="make-from" title="Start from a file or a video" links={MAKE_FROM_LINKS} className="mt-8" />
          </div>
        </section>

        <section className="px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[1000px] mx-auto">
            <h2 className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">PPT maker AI or a template: which start is right?</h2>
            <p className="mt-4 text-center text-[#475569] leading-7 max-w-[760px] mx-auto">Both end in the same editor, with the same designs. The difference is who writes the first draft.</p>
            <div className="mt-8 overflow-x-auto rounded-2xl border-2 border-foreground bg-white">
              <table className="w-full min-w-[560px] text-start text-sm">
                <thead><tr className="border-b-2 border-foreground bg-[#f8f9fc]"><th scope="col" className="p-4 font-heading font-extrabold"><span className="sr-only">Compare</span></th><th scope="col" className="p-4 font-heading font-extrabold">AI slide generator</th><th scope="col" className="p-4 font-heading font-extrabold">Template</th></tr></thead>
                <tbody>{START_ROWS.map(([k, ai, tpl]) => <tr key={k} className="border-b border-[#e2e8f0] last:border-0"><th scope="row" className="p-4 font-bold text-foreground align-top">{k}</th><td className="p-4 text-[#475569] align-top">{ai}</td><td className="p-4 text-[#475569] align-top">{tpl}</td></tr>)}</tbody>
              </table>
            </div>
            <LinkRow id="collections" title="Free PPT templates by use" links={COLLECTION_LINKS} className="mt-10" />
            <p className="mt-10 text-center text-[#475569]">
              Want to see which AI writes it? Read about the <Link href="/gemini-ppt-maker" className="text-primary font-semibold underline">Gemini PPT maker</Link>. Making single slides? Try the <Link href="/ai-slide-maker" className="text-primary font-semibold underline">AI slide maker</Link>. Raising money? Try the <Link href="/ai-pitch-deck-generator" className="text-primary font-semibold underline">AI pitch deck generator</Link>. A student? See the <Link href="/ai-ppt-maker-for-students" className="text-primary font-semibold underline">AI PPT maker for students</Link>, or read <Link href="/ai-se-ppt-kaise-banaye" className="text-primary font-semibold underline">AI se PPT kaise banaye</Link> in Hinglish. Comparing tools? See how SlidesDone <Link href="/alternatives" className="text-primary font-semibold underline">compares with other AI presentation makers</Link>. Also see the <Link href="/free-tools" className="text-primary font-semibold underline">free presentation tools</Link>, <Link href="/pricing" className="text-primary font-semibold underline">pricing</Link> and the <Link href="/guides" className="text-primary font-semibold underline">how-to guides</Link>.
            </p>
          </div>
        </section>

        <FaqSection faqs={faqs} more />
      </main>
      <Footer />
    </div>
  )
}
