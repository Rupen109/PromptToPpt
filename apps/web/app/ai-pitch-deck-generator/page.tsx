import { ArrowRight, FileText, PencilRuler, ShieldCheck, Sparkles } from '@prompttoppt/ui/icons'
import { modified } from '@/lib/page-dates'
import type { Metadata } from 'next'
import Link from 'next/link'
import { DESIGNS_NEWEST_FIRST } from '@prompttoppt/theme'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { JsonLd } from '@/components/seo/JsonLd'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { HoverLink } from '@/components/ui/HoverLink'
import { TemplateThumb } from '@/components/templates/TemplateThumb'
import { APP_REF, SITE_NAME, SITE_REF, breadcrumbLd, withShare } from '@/lib/seo'
import { SITE_URL } from '@/lib/env'
import { loadFreePlanLine } from '@/lib/plans'

/**
 * The page for the search "AI pitch deck generator" (SEO audit 2026-12-10, action plan #13: the audit found no page of the right type for it).
 * Every claim here is something the product does today, checked against the code (prompts.ts and generation/policy.ts for the no-invented-numbers rule, the plan data for
 * limits and export) and kept honest by suite 145 check #13. Google Slides export is deliberately not mentioned: it does not exist.
 */
const PITCH = DESIGNS_NEWEST_FIRST.filter((d) => d.category === 'pitch')
const PITCH_FREE = PITCH.filter((d) => !d.premium).length
const SHOWN = PITCH.slice(0, 6)

export const metadata: Metadata = withShare({
  title: 'AI Pitch Deck Generator for Startups',
  description: `AI pitch deck generator: describe your startup or add your notes and get an editable investor deck with the story investors expect. ${PITCH.length} pitch templates.`,
  alternates: { canonical: '/ai-pitch-deck-generator' },
})

const STEPS = [
  { icon: Sparkles, title: 'Say what you are raising for', text: 'Type your company, stage and audience in a sentence or two ("a 10-slide pitch deck for my AI note-taking startup, for seed investors"), or add your notes, a PDF, a Word or PowerPoint file, a website link or a recording as the source.' },
  { icon: FileText, title: 'The AI writes the story', text: 'It lays out the slides in the order investors read a pitch, from the problem and your solution through how it works, the market, traction, business model and team to the ask, and picks a pitch template that fits your topic.' },
  { icon: PencilRuler, title: 'Make it yours', text: 'Edit any slide in your browser, ask the AI to tighten a slide or change its tone, and undo anything you do not like.' },
] as const

const STORY = [
  ['Problem', 'who has it and what it costs them'],
  ['Solution', 'what you built, in one plain sentence'],
  ['How it works', 'what the customer actually sees and does'],
  ['Market', 'how big the opportunity is, with a source'],
  ['Traction', 'your best real number, on its own slide'],
  ['Business model', 'how money comes in'],
  ['Team', 'why you are the people to do it'],
  ['The ask', 'how much you are raising and what it buys'],
] as const

const PROMPTS = [
  'A 10-slide pitch deck for my AI note-taking startup, for seed investors',
  'Series A pitch deck for a B2B AI operations startup raising $8.5M',
  'A short investor update from the notes I attach',
] as const

export default async function AIPitchDeckGeneratorPage() {
  const freeLine = await loadFreePlanLine()
  const faqs = [
    { q: 'Can an AI pitch deck generator make up traction or market numbers?', a: 'Not here. The writer is told never to invent statistics, quotations, customer names or logos, and every figure that reaches a slide is checked against your message and your sources. A figure that cannot be found there is removed. If you have no numbers yet, the slide stays in words. Put your real metrics in your prompt or in a file you add, and they are used as you gave them.' },
    { q: 'Can I start from my own notes or an old deck?', a: 'Yes. Add a PDF, Word, Excel or PowerPoint file, an email, a website link, your own recording or a YouTube transcript, and the deck is built from what that source says.' },
    { q: 'How many slides should a pitch deck have?', a: 'Most investor decks work well at 10 to 14 slides. You choose the length when you describe the deck, and the number of slides per deck a plan allows is shown on the pricing page.' },
    { q: 'Can I edit the deck and export it?', a: 'Yes, you edit every slide in your browser and can ask the AI to rewrite one. Paid plans export to PowerPoint and PDF.' },
    { q: 'Is the pitch deck generator free?', a: freeLine ? `Yes, you can start free. ${freeLine}. Pro and above add the Pro templates and PowerPoint and PDF export.` : 'Yes, you can start free. The pricing page shows what each plan includes.' },
    { q: 'Do I need design skills?', a: `No. ${PITCH.length} pitch templates are ready, ${PITCH_FREE} of them free, and the AI picks one that fits your topic unless you choose one yourself. Colours and fonts change without touching the layout.` },
  ]
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <JsonLd data={breadcrumbLd([['Home', '/'], ['AI pitch deck generator', '/ai-pitch-deck-generator']])} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebPage', '@id': `${SITE_URL}/ai-pitch-deck-generator#page`, name: 'AI Pitch Deck Generator', url: `${SITE_URL}/ai-pitch-deck-generator`, ...modified('/ai-pitch-deck-generator'), inLanguage: 'en', isPartOf: SITE_REF, about: APP_REF }} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }} />
      <Header />
      <main>
        <section className="bg-gradient-to-b from-[#f8f9fc] to-[#f0f4f8] border-b-2 border-foreground px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[880px] mx-auto text-center">
            <p className="font-heading font-extrabold text-xs uppercase tracking-wide text-primary">Pitch deck maker for founders</p>
            <h1 className="mt-3 font-heading font-extrabold text-4xl md:text-5xl leading-[1.05] text-foreground">AI pitch deck generator: an investor deck from a few sentences</h1>
            {/* the answer first: what it is, in plain words (also what an AI assistant will quote) */}
            <p className="mt-5 text-lg leading-7 font-medium text-[#475569] max-w-[700px] mx-auto">
              {SITE_NAME} is an AI pitch deck generator. Tell it about your startup, or add your notes or an old deck, and it writes an investor deck in the order investors expect, on a designed template you can edit in your browser.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/signup" className="inline-flex items-center gap-2 bg-primary text-white font-heading font-extrabold px-6 py-3 rounded-lg border-2 border-foreground shadow-solid">Create a free pitch deck <ArrowRight aria-hidden size={18} /></Link>
              <Link href="/free-templates/pitch-deck-templates" className="inline-flex items-center gap-2 bg-white text-foreground font-heading font-extrabold px-6 py-3 rounded-lg border-2 border-foreground">Browse {PITCH.length} pitch templates</Link>
            </div>
            {freeLine && <p className="mt-5 inline-flex items-start gap-2 text-sm font-bold text-slate-700"><Sparkles aria-hidden size={16} className="mt-0.5 shrink-0 text-primary" />{freeLine}</p>}
          </div>
        </section>

        <section className="px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[1000px] mx-auto">
            <h2 className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">How to make a pitch deck with AI</h2>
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

        <section aria-labelledby="story-h" className="bg-white border-y-2 border-foreground px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[1000px] mx-auto">
            <h2 id="story-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">The story an investor deck has to tell</h2>
            <p className="mt-3 text-center font-medium text-[#475569] max-w-[680px] mx-auto">Investors give a pitch a few minutes. The generator follows this order unless you give it a structure of your own, so the first read already answers what they ask.</p>
            <ol className="mt-8 grid gap-4 sm:grid-cols-2">
              {STORY.map(([name, text], i) => (
                <li key={name} className="flex gap-4 rounded-2xl border-2 border-foreground bg-[#f8f9fc] p-5">
                  <span aria-hidden className="grid place-items-center shrink-0 w-9 h-9 rounded-lg bg-secondary border-2 border-foreground font-heading font-extrabold text-sm">{i + 1}</span>
                  <div><h3 className="font-heading font-extrabold text-base">{name}</h3><p className="mt-0.5 text-sm leading-6 text-[#475569]">{text}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="honest-h" className="px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[880px] mx-auto rounded-2xl border-2 border-foreground bg-white p-6 md:p-8 flex gap-5">
            <ShieldCheck aria-hidden size={30} className="text-primary shrink-0 mt-1" />
            <div>
              <h2 id="honest-h" className="font-heading font-extrabold text-2xl text-foreground">It does not make up your numbers</h2>
              <p className="mt-3 text-[#475569] leading-7">A pitch deck is a set of claims you will defend in the room, so the writer is told never to invent statistics, quotations, customer names or logos. Every figure that reaches a slide is checked against what you typed and what you attached, and a figure it cannot find there is removed. Give it your real traction, and that is what the slide says. Check every number before you present, as you would with any draft.</p>
            </div>
          </div>
        </section>

        <section aria-labelledby="tpl-h" className="px-5 md:px-10 pb-14 md:pb-20">
          <div className="max-w-[1280px] mx-auto">
            <h2 id="tpl-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">Pitch deck templates the AI can use</h2>
            <p className="mt-3 text-center font-medium text-[#475569] max-w-[680px] mx-auto">{PITCH.length} designs for pitch decks, {PITCH_FREE} free and {PITCH.length - PITCH_FREE} with Pro. Light and dark looks, every one editable.</p>
            <ul className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {SHOWN.map((d, i) => (
                <li key={d.id}>
                  <Card index={i % 6} className="group/card overflow-hidden h-full">
                    <HoverLink href={`/templates/${d.id}`} className="block" aria-label={`${d.name}: ${d.tagline}`}>
                      <div className="p-5 pb-0"><div className="border-2 border-foreground rounded-2xl overflow-hidden"><TemplateThumb designId={d.id} /></div></div>
                      <div className="p-5">
                        <div className="font-heading font-extrabold text-xs tracking-wide uppercase text-primary">{d.premium ? 'Pro' : 'Free'}</div>
                        <h3 className="font-heading font-extrabold text-xl text-foreground mt-1">{d.name}</h3>
                        <p className="text-sm text-slate-600 mt-1">{d.tagline}</p>
                      </div>
                    </HoverLink>
                  </Card>
                </li>
              ))}
            </ul>
            <p className="mt-8 text-center"><Link href="/free-templates/pitch-deck-templates" className="inline-flex items-center gap-1.5 font-heading font-extrabold text-primary underline underline-offset-2">See all {PITCH.length} pitch deck templates<ArrowRight aria-hidden size={16} /></Link></p>
          </div>
        </section>

        <section aria-labelledby="try-h" className="bg-white border-y-2 border-foreground px-5 md:px-10 py-14 md:py-16">
          <div className="max-w-[880px] mx-auto">
            <h2 id="try-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">Prompts to try</h2>
            <ul className="mt-6 flex flex-col gap-3">
              {PROMPTS.map((p) => <li key={p} className="rounded-xl border-2 border-foreground bg-[#f8f9fc] px-5 py-3 font-medium text-foreground">{p}</li>)}
            </ul>
            <p className="mt-6 text-center text-[#475569]">Paste one into the box on the <Link href="/" className="text-primary font-semibold underline">home page</Link>, or <Link href="/signup" className="text-primary font-semibold underline">sign up</Link> and add your own notes.</p>
          </div>
        </section>

        <section className="px-5 md:px-10 py-14 md:py-20" aria-labelledby="faq-h">
          <div className="max-w-[816px] mx-auto">
            <h2 id="faq-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">Questions about the AI pitch deck generator</h2>
            <div className="mt-8 flex flex-col gap-4">
              {faqs.map((f) => <Card key={f.q} tone="white" radius="2xl" shadow="sm" border hover={false} className="p-6" wrapperClassName="h-auto"><h3 className="font-heading font-extrabold text-base text-foreground">{f.q}</h3><p className="mt-2 text-sm leading-6 font-medium text-[#475569]">{f.a}</p></Card>)}
            </div>
            <p className="mt-8 text-center text-[#475569]">
              Also see the <Link href="/ai-ppt-maker" className="text-primary font-semibold underline">AI PPT maker</Link>, the free <Link href="/free-tools/presentation-outline-generator" className="text-primary font-semibold underline">presentation outline generator</Link>, <Link href="/pricing" className="text-primary font-semibold underline">pricing</Link> and how SlidesDone <Link href="/alternatives" className="text-primary font-semibold underline">compares with other tools</Link>.
            </p>
          </div>
        </section>

        <section className="bg-secondary border-y-2 border-foreground px-5 md:px-10 py-12 text-center">
          <h2 className="font-heading font-extrabold text-2xl md:text-3xl text-foreground">Ready to build your pitch deck?</h2>
          <div className="mt-6"><Button href="/signup" variant="accent" size="lg" arrow>Create a free pitch deck</Button></div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
