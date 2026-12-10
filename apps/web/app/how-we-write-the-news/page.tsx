import { ArrowRight, Check } from '@prompttoppt/ui/icons'
import { modified } from '@/lib/page-dates'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { JsonLd } from '@/components/seo/JsonLd'
import { Card } from '@/components/ui/Card'
import { SITE_REF, SUPPORT_MAIL, breadcrumbLd, withShare } from '@/lib/seo'
import { SITE_URL } from '@/lib/env'

/**
 * How the daily Trending item is made, said exactly as the news desk works today (SEO audit 2026-12-10, action plan #17). Every statement here is a fact of the code in
 * services/api/src/news/ (desk.ts: choosing, the one-item-a-day run, the owner's email after posting; write.ts: what the AI is given and told, the code checks and the second reader;
 * sources.ts: the feeds; rank.ts: the ranking; schedule.ts: 8:00 am India time). services/api/src/news/news-page.test.ts keeps the numbers and names on this page equal to the code.
 * When the desk changes, change this page in the same commit and move DESCRIBES.
 */
const DESCRIBES = '10 December 2026'
const PATH = '/how-we-write-the-news'

export const metadata: Metadata = withShare({
  title: 'How We Write the News: AI-Written, Checked',
  description: 'Each Trending item is written by AI from a publisher’s report and checked by software and a second AI reader. No person reads it first. How to report a mistake.',
  alternates: { canonical: PATH },
})

const FAQS = [
  { q: 'Is the news on Trending written by a person?', a: 'No. Each item is written by an AI model from a publisher’s headline and short excerpt, checked by software and a second AI reader, and published without a person reading it first. The owner is told by email after it goes live and can edit or take it down.' },
  { q: 'Where does the information come from?', a: 'From the headline and short excerpt of a report by a technology publisher (today TechCrunch and The Hindu), which is named on every item. The background and “words to know” sections explain general ideas; they are not facts about the event.' },
  { q: 'Can I rely on a Trending item?', a: 'Treat it as a short, careful summary, not as the full story. The AI saw only an excerpt and can still misread it, and no person checks an item before it is published. For the full report, go to the publisher it names.' },
  { q: 'How do I report a mistake?', a: `Email ${SUPPORT_MAIL} with the address of the item and what is wrong. When we confirm a mistake, we correct the item or take it down.` },
] as const

const Block = ({ id, title, children }: { id: string; title: string; children: React.ReactNode }) => (
  <section aria-labelledby={id} className="mt-12">
    <h2 id={id} className="font-heading font-extrabold text-2xl text-foreground">{title}</h2>
    <div className="mt-4 flex flex-col gap-4 text-[#475569] leading-7">{children}</div>
  </section>
)
const Points = ({ items }: { items: string[] }) => <ul className="flex flex-col gap-3">{items.map((t) => <li key={t} className="flex gap-3"><Check aria-hidden size={18} className="mt-1 shrink-0 text-primary" /><span>{t}</span></li>)}</ul>

export default function HowWeWriteTheNewsPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <JsonLd data={breadcrumbLd([['Home', '/'], ['Trending', '/trending'], ['How we write the news', PATH]])} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebPage', '@id': `${SITE_URL}${PATH}#page`, name: 'How we write the news', url: `${SITE_URL}${PATH}`, ...modified(PATH), inLanguage: 'en', isPartOf: SITE_REF }} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQS.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }} />
      <Header />
      <main className="px-5 md:px-10 py-12 md:py-16">
        <div className="max-w-[760px] mx-auto">
          <p className="font-heading font-extrabold text-xs uppercase tracking-wide text-primary">Trending</p>
          <h1 className="mt-3 font-heading font-extrabold text-4xl md:text-5xl leading-[1.05] text-foreground">How we write the news</h1>
          <p className="mt-5 text-lg leading-8 font-medium text-[#475569]">
            Our <Link href="/trending" className="text-primary font-semibold underline">Trending</Link> page carries one short technology or business item a day. Each item is written by AI from a publisher’s report, then checked by software and by a second AI reader. No person reads it before it goes live. This page says how that works, what can still go wrong, and how to tell us about a mistake.
          </p>
          <p className="mt-3 text-sm font-medium text-slate-500">This describes the news desk as it works on {DESCRIBES}.</p>

          <Block id="what" title="What Trending is, and is not">
            <p>An item is a short summary of a report that another publisher has already published, written in our own words, with some background so that you learn the idea behind the story and not only the headline. It is made for people who work with technology: IT and engineering teams, analysts, sales leaders and executives.</p>
            <p>It is not original reporting. We do not interview anyone or check a story with its sources, and an item is not financial, legal or technical advice.</p>
          </Block>

          <Block id="choose" title="How a story is chosen">
            <p>Once a day, from 8:00 am India time, a program reads the technology feeds of TechCrunch and The Hindu. From each feed it takes only the headline, a short excerpt and the preview picture, not the full article.</p>
            <Points items={[
              'It drops shopping and deal posts, adverts and anything it has already posted or that repeats a recent item.',
              'It ranks what is left by how many outlets are covering the story, how much people are discussing it on Hacker News, whether it matches one of Google’s top searches, how well it fits our readers, and how fresh it is.',
              'The ranking is a program’s score, not an editor’s judgement. It can pick a story an editor would not.',
            ]} />
          </Block>

          <Block id="write" title="How an item is written">
            <p>An AI model is given the publisher’s name, the headline and the short excerpt, and nothing else about the story. It is told to:</p>
            <Points items={[
              'use only the facts in that excerpt, and not add names, numbers, dates, prices, quotes or claims that are not in it;',
              'write in its own words, never copy a phrase of more than five words, and never quote the report;',
              'say who reported it (“TechCrunch reports…”), and keep the report’s level of certainty, so that something “expected” or “claimed” stays expected or claimed;',
              'keep the story’s facts apart from the general explanation, which goes in a separate Background section and a “Words to know” list.',
            ]} />
            <p>The Background and Words to know sections use the AI’s general knowledge of how a technology works. They are explanations of ideas, not facts about the event.</p>
          </Block>

          <Block id="check" title="How an item is checked">
            <Points items={[
              'Software rules refuse an item that contains a link or a handle, repeats the original headline, copies more than five words in a row from the report, uses a number the report does not contain, or has a headline that is too long or a summary that says too little.',
              'A second AI reader then checks every claim in the report part against the excerpt, and checks the background for statements that are wrong or are really about this event. Anything it flags is sent back to the writer with the reason.',
              'If an item still fails, that story is dropped and the next best is tried, up to six stories. If none passes, nothing is published that day.',
            ]} />
          </Block>

          <Block id="wrong" title="What can still go wrong">
            <p>These checks make mistakes less likely; they do not remove them. The AI saw only an excerpt, so an item can miss context that is in the full report. It can misread the excerpt, and its background can contain an error that the second reader did not catch. Both readers are AI, and no person checks an item before it is published.</p>
            <p>Right after an item is published, an email tells the owner what was chosen and why, and the owner can edit the item or take it down from the dashboard.</p>
          </Block>

          <Block id="credit" title="Publishers, pictures and links">
            <p>Every item names the publisher whose report it is based on, in plain text. We do not link to the original from these pages, so to read the full report, look for the headline on the publisher’s own site.</p>
            <p>An item’s picture is the publisher’s own preview picture. It is shown from the publisher’s server, credited, and not copied to ours. Some items have no picture.</p>
          </Block>

          <Block id="corrections" title="Corrections">
            <p>If you see a mistake, email <a href={`mailto:${SUPPORT_MAIL}`} className="text-primary font-semibold underline">{SUPPORT_MAIL}</a> with the address of the item and what is wrong. When we confirm a mistake, we correct the item or take it down.</p>
          </Block>

          <Block id="who" title="Who is responsible">
            <p>SlidesDone publishes Trending, and items are signed “SlidesDone team”. There is no named editor who reviews them before they go out. The same <Link href="/about" className="text-primary font-semibold underline">team that makes SlidesDone</Link> answers for what is published here.</p>
          </Block>

          <section aria-labelledby="faq-h" className="mt-12">
            <h2 id="faq-h" className="font-heading font-extrabold text-2xl text-foreground">Questions</h2>
            <div className="mt-6 flex flex-col gap-4">
              {FAQS.map((f) => <Card key={f.q} tone="white" radius="2xl" shadow="sm" border hover={false} className="p-6" wrapperClassName="h-auto"><h3 className="font-heading font-extrabold text-base text-foreground">{f.q}</h3><p className="mt-2 text-sm leading-6 font-medium text-[#475569]">{f.a}</p></Card>)}
            </div>
          </section>

          <p className="mt-10"><Link href="/trending" className="inline-flex items-center gap-1.5 font-heading font-extrabold text-primary underline underline-offset-2">Back to Trending<ArrowRight aria-hidden size={16} /></Link></p>
        </div>
      </main>
      <Footer />
    </div>
  )
}
