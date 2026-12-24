import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'
import { ContentPage } from '@/components/content/parts'
import { SupportMail } from '@/components/legal/LegalPage'
import { JsonLd } from '@/components/seo/JsonLd'
import { CONNECTOR_URL, claudeIsOn } from '@/lib/connector'
import { EDITOR_URL, SITE_URL } from '@/lib/env'
import { modified } from '@/lib/page-dates'
import { APP_REF, SITE_REF, breadcrumbLd, withShare } from '@/lib/seo'

/**
 * How to use SlidesDone from Claude. Also the public documentation page Anthropic asks of a connector (what it does, how to set it up, examples, troubleshooting, support),
 * so keep every one of those sections. The names of Claude's own buttons are from its help page, read on 24 December 2026:
 * https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp
 */
export const metadata: Metadata = withShare({
  title: 'Use SlidesDone in Claude: Make Slides in a Chat',
  description: 'Connect SlidesDone to Claude and ask for a presentation in the chat. Claude writes the slides, SlidesDone designs them, and you edit the deck in your browser.',
  alternates: { canonical: '/claude' },
})

/** Asked again every few minutes: the live image is built where the API cannot be reached, so the page starts as "not found" and appears by itself once the feature is on. */
export const revalidate = 300

const ASK = [
  ['Make a new presentation', 'Make an 8-slide presentation in SlidesDone about our spring safety training for new warehouse staff. Use the notes I pasted above.'],
  ['Turn a conversation into slides', 'Put the plan we just agreed into a short SlidesDone deck for my manager, with a timeline and a table of costs.'],
  ['Change a presentation you have', 'Find my SlidesDone deck “Harbour plan”, shorten slide 3 and add a slide with the three risks after slide 5.'],
  ['Change how it looks', 'Show me light designs that suit a school, then put the deck in the one I choose.'],
  ['Use your own brand', 'Make this deck in my company’s brand kit.'],
  ['Share or download it', 'Give me a view-only link to this deck, and a PowerPoint file.'],
] as const

const CAN = [
  ['Find and read', 'your presentations: their titles, words, figures and speaker notes'],
  ['Show', 'the slides in the chat, where Claude can display them'],
  ['Create', 'a designed presentation from slides Claude writes, with photos from a picture library'],
  ['Change', 'words, slides, their order, the title, the design and the brand'],
  ['Copy, share and download', 'a presentation, as far as your plan includes it'],
] as const

const TROUBLE: readonly (readonly [string, ReactNode])[] = [
  ['Claude does not use SlidesDone', 'Say “in SlidesDone” in your request, and check that the connector is turned on for this chat (the + button in the message box, then Connectors).'],
  ['“This connection was removed”', 'You disconnected Claude in SlidesDone, or the connection ran out after a long time without use. Connect it again in Claude’s connector settings.'],
  ['The Allow page says the request is too old', 'The page works for ten minutes. Go back to Claude and press Connect again.'],
  ['You see the wrong account', 'The Allow page shows which SlidesDone account you are logged in to. Choose another account there before you press Allow.'],
  ['A slide was changed and you want it back', 'Open the presentation in SlidesDone and choose Version history. Every change made from Claude is a version of its own that you can go back from.'],
  ['A download link no longer works', 'PowerPoint links are private and work for 15 minutes. Ask Claude for a new one.'],
]

const H2 = ({ id, children }: { id: string; children: ReactNode }) => <h2 id={id} className="mt-12 font-heading font-extrabold text-2xl md:text-3xl text-foreground">{children}</h2>
const text = 'mt-3 text-base leading-7 font-medium text-[#475569]'
const link = 'font-bold text-primary underline underline-offset-4'

export default async function Page() {
  if (!(await claudeIsOn())) notFound()
  return (
    <ContentPage eyebrow="SlidesDone in Claude" title="Make and change presentations in Claude" intro="Connect SlidesDone once, then ask Claude for a presentation in plain words. Claude writes the slides, SlidesDone designs them, and the finished deck is in your account, ready to edit.">
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': 'WebPage', '@id': `${SITE_URL}/claude#page`, url: `${SITE_URL}/claude`, name: 'Use SlidesDone in Claude', isPartOf: SITE_REF, about: APP_REF, ...modified('/claude') },
        { ...breadcrumbLd([['Home', '/'], ['SlidesDone in Claude', '/claude']]), '@context': undefined },
      ] }} />
      <div className="max-w-[816px] mx-auto">
        <H2 id="connect">Connect it</H2>
        <ol className="mt-4 list-decimal pl-6 space-y-3 text-base leading-7 font-medium text-[#475569]">
          <li>In Claude on the web or on your computer, open <a className={link} href="https://claude.ai/customize/connectors" rel="noopener">Connectors</a>, then choose <strong>Add</strong> and <strong>Add custom connector</strong>. In a Team or Enterprise organization, an owner adds it in the organization settings first.</li>
          <li>Paste this address and continue: <code data-testid="connector-url" className="rounded border border-[#cbd5e1] bg-white px-2 py-1 text-sm font-bold text-foreground [overflow-wrap:anywhere]">{CONNECTOR_URL}</code></li>
          <li>Keep the sign-in method Claude suggests (OAuth) and choose <strong>Add</strong>. Claude sends you to SlidesDone: log in, or make an account, read what Claude may do, and press <strong>Allow</strong>.</li>
          <li>In a chat, press the <strong>+</strong> button, open <strong>Connectors</strong> and check that SlidesDone is on.</li>
        </ol>
        <p className={text}>In Claude Code, run <code className="rounded border border-[#cbd5e1] bg-white px-2 py-1 text-sm font-bold text-foreground [overflow-wrap:anywhere]">claude mcp add --transport http slidesdone {CONNECTOR_URL}</code>, then <code className="font-bold text-foreground">/mcp</code> to log in.</p>

        <H2 id="ask">What to ask</H2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          {ASK.map(([what, say]) => (
            <div key={what} className="rounded-2xl border-2 border-foreground bg-white p-5">
              <dt className="font-heading font-extrabold text-base text-foreground">{what}</dt>
              <dd className="mt-2 text-sm leading-6 font-medium text-[#475569]">“{say}”</dd>
            </div>
          ))}
        </dl>

        <H2 id="can">What Claude can do in your account</H2>
        <ul className="mt-4 list-disc pl-6 space-y-2 text-base leading-7 font-medium text-[#475569]">
          {CAN.map(([what, how]) => <li key={what}><strong className="text-foreground">{what}</strong> {how}.</li>)}
        </ul>
        <p className={text}>Claude cannot delete a presentation. The writing is done by Claude, so check the figures before you present. Your SlidesDone plan’s limits for presentations and slides apply as they do on the website.</p>

        <H2 id="privacy">Your data, and disconnecting</H2>
        <p className={text}>Claude sees your presentations only after you press Allow, and SlidesDone sends it only what it asks for. SlidesDone never sees your Claude conversations or password, only the slides and requests Claude sends. The <Link className={link} href="/privacy#apps">privacy policy</Link> has the details.</p>
        <p className={text}>To end it, open <a className={link} href={`${EDITOR_URL}/connected-apps`}>Connected apps</a> in SlidesDone and press Disconnect. It stops working at once; the presentations you made stay yours.</p>

        <H2 id="trouble">If something does not work</H2>
        <dl className="mt-4 space-y-5">
          {TROUBLE.map(([q, a]) => <div key={q}><dt className="font-heading font-extrabold text-base text-foreground">{q}</dt><dd className="mt-1 text-base leading-7 font-medium text-[#475569]">{a}</dd></div>)}
        </dl>
        <p className={text}>Still stuck? Write to <SupportMail /> or use the <Link className={link} href="/support">support form</Link>.</p>
        <p className="mt-10 text-sm font-medium text-[#475569]">Claude is a product of Anthropic. SlidesDone is an independent service and is not run or endorsed by Anthropic.</p>
      </div>
    </ContentPage>
  )
}
