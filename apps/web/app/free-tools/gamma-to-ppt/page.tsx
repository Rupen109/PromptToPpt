import type { Metadata } from 'next'
import { withShare } from '@/lib/seo'
import { exportLine, loadPlanFacts } from '@/lib/plan-facts'
import { TextOutlineTool } from '@/components/free-tools/TextOutlineTool'
import { ToolShell } from '@/components/free-tools/ToolShell'

export const metadata: Metadata = withShare({
  title: 'Gamma to PPT: Export or Convert a Gamma Deck',
  description: 'Gamma to PPT: how to export a Gamma to PowerPoint, what to expect, and a free way to turn its text or PDF into an editable deck when you cannot export.',
  alternates: { canonical: '/free-tools/gamma-to-ppt' },
})

/**
 * Gamma to PPT (competitor study 2026-12-23: "gamma ppt" has 60,500 searches a month and the page that ranks for it is a tool page). What this page says about Gamma is only what
 * Gamma's own help pages state (read 23 December 2026, linked under the section); what it says about the tool is what the tool does (it reads pasted text: it does not open Gamma links).
 */
const GAMMA_EXPORT = 'https://help.gamma.app/en/articles/8022861-what-s-the-easiest-way-to-export-my-gamma'
const GAMMA_MATCH = 'https://help.gamma.app/en/articles/15939201-why-doesn-t-my-exported-pdf-or-powerpoint-match-what-i-see-in-gamma'
const GAMMA_SHARE = 'https://help.gamma.app/en/articles/11047226-how-do-collaboration-and-sharing-settings-work-in-gamma'

const EXAMPLE = `Why our school should start a seed library

The idea
A seed library lets students borrow seeds, grow plants and return seeds from the harvest.

What students learn
- How plants grow from seed to harvest
- How to save seeds for the next season
- Why local varieties matter

How it would work
1. A shelf of labelled seed packets in the library
2. Students sign out a packet and a growing guide
3. In autumn they return seeds from what they grew

What we need
- One shelf and some labelled envelopes
- A teacher to look after it
- A short guide for beginners`

export default async function Page() {
  const f = await loadPlanFacts() // what the free plan downloads, from the live plan data (lib/plan-facts.ts)
  return (
    <ToolShell
      path="/free-tools/gamma-to-ppt"
      title="Gamma to PPT: Export or Convert a Gamma Deck"
      intro="Gamma to PPT, free: see how to export a Gamma to PowerPoint, and when you cannot export it (a view-only link, a badge you want gone, a look that did not carry over), paste its text here and turn it into a clean, editable deck."
      highlights={['No sign-up for the outline', 'Works from copied text', 'PDF route in your browser', 'Deleted after 1 hour']}
      stepsTitle="How to convert a Gamma to PPT"
      steps={[
        { title: 'Try Gamma’s own export first', text: 'In Gamma choose Share, then Export, then Export to PowerPoint. If it works for you, you are done.' },
        { title: 'Or copy the text from the Gamma', text: 'Select the text of the cards and paste it in the box below. The tool turns it into a slide-by-slide outline.' },
        { title: 'Make slides', text: 'Check the outline, then open it in the editor: AI writes and designs each slide, and you keep editing in the browser.' },
      ]}
      guide={[
        {
          title: 'How do I export a Gamma to PowerPoint?',
          paragraphs: [
            'Gamma’s help centre says you open the Gamma, click Share at the top right and choose Export (or use the three-dot menu and choose Export). You can export all slides or a custom range, then pick the format: PDF, PNG, PowerPoint (PPTX) or Google Slides. If the export takes longer than about 25 seconds, Gamma emails you a download link.',
            'To export one slide only, Gamma says to hover over the slide, open its three-dot menu and use the download icon.',
          ],
          sources: [{ label: 'Gamma help: the easiest way to export', href: GAMMA_EXPORT }],
          note: 'Read on Gamma’s own help pages on 23 December 2026. Menus and limits change, so follow the steps Gamma shows you today.',
        },
        {
          title: 'What does the exported PowerPoint keep?',
          paragraphs: ['Gamma’s help pages describe what to expect from an exported file. These are Gamma’s own statements, not a test of ours:'],
          points: [
            'Tables export as real, editable tables by default, and speaker notes are included.',
            'Gamma embeds the theme’s fonts in the .pptx; if a font fails to embed it can be installed from the export menu.',
            'Slide masters are not included: the Slide Master in PowerPoint appears blank.',
            'Gradient headings may show as a single colour, and some effects use fallback styles.',
            'Charts that came from Google Sheets export as pictures, not live charts.',
            'The export matches Gamma’s present mode, so small layout differences from the editor are expected.',
          ],
          sources: [{ label: 'Gamma help: why an export may not match', href: GAMMA_MATCH }, { label: 'Gamma help: export', href: GAMMA_EXPORT }],
          note: 'Read on Gamma’s own help pages on 23 December 2026.',
        },
        {
          title: 'Why can’t I export my Gamma?',
          paragraphs: [
            'Gamma’s help says people who open a view-only link do not get its export or download controls, and suggests duplicating the Gamma and exporting the copy when you have the right to. It also says exports from a workspace on its Free plan carry a “Made by Gamma” badge, and that workspaces on a paid plan can export without it.',
            'Only convert decks you made or have permission to use. If you can copy the text of a deck you are allowed to reuse, the tool below gives you the structure without the original design.',
          ],
          sources: [{ label: 'Gamma help: sharing settings', href: GAMMA_SHARE }, { label: 'Gamma help: export', href: GAMMA_EXPORT }],
          note: 'Read on Gamma’s own help pages on 23 December 2026.',
        },
        {
          title: 'How to convert a Gamma to PPT with SlidesDone',
          paragraphs: [
            'This tool does not open Gamma links. It reads text you paste: copy the words from your Gamma, paste them above and the tool builds an outline from the headings, lists and paragraphs. Then press Make slides and the editor writes and designs each slide in a template you choose, keeping your facts, names and numbers.',
            'If you can save the Gamma as a PDF, the free PDF to PPT converter works from the file instead. It runs in your browser, so the file is not uploaded, and it rebuilds the pages with editable text boxes and separate pictures.',
          ],
        },
        {
          title: 'Is the PPT free?',
          paragraphs: [`The outline is free with no account. Making the designed deck needs a free sign-up and uses the free plan’s monthly credits. On the free plan you can make and edit the deck in your browser. ${exportLine(f)}`],
        },
        {
          title: 'Limits, said plainly',
          points: [
            'Up to 30,000 characters of pasted text.',
            'Pictures and charts in the Gamma are not copied with the text; the editor adds pictures to the new deck.',
            'The design is not carried over: the new deck uses a SlidesDone template, which you can change.',
            'The text is kept for one hour so the editor can use it, then removed if you do not continue. It is never used to train AI models.',
          ],
        },
      ]}
      checkedOn="23 December 2026"
      faqs={[
        { q: 'Can Gamma export to PowerPoint?', a: 'Yes. Gamma’s help centre lists PowerPoint (PPTX), PDF, PNG and Google Slides as export formats, under Share, then Export. This was read on Gamma’s own help pages on 23 December 2026.' },
        { q: 'How do I get a Gamma PPT, or a Gamma AI PPT, I can edit?', a: 'A Gamma PPT is a deck exported from Gamma as a PowerPoint file. If you want a Gamma AI PPT you can keep editing outside Gamma, copy the text of your Gamma into this page and make a new SlidesDone deck from it, or use Gamma’s own PowerPoint export.' },
        { q: 'How do I convert a Gamma link to PPT?', a: 'This tool does not open Gamma links. Open the Gamma and use Gamma’s own Export, or copy its text and paste it into the box above, or save it as a PDF and use the free PDF to PPT converter.' },
        { q: 'Is exporting from Gamma free?', a: 'Gamma’s help says exports from a workspace on its Free plan carry a “Made by Gamma” badge and that paid plans can export without it. Check Gamma’s own pricing page for what each plan includes today.' },
        { q: 'Will my Gamma design carry over?', a: 'No. Pasting text gives you the structure and the words. The new deck uses a SlidesDone template, and you can pick a different one or let the AI choose.' },
        { q: 'Can I turn a Gamma PDF into an editable PPT?', a: 'Yes. Use the free PDF to PPT converter: it runs in your browser and rebuilds each page with editable text boxes and separate pictures.' },
        { q: 'Is it free?', a: 'Yes, the outline is free with no sign-up. Making the designed deck uses the free plan’s credits after a free sign-up.' },
      ]}
      related={[
        { href: '/free-tools/pdf-to-ppt', label: 'PDF to PPT' },
        { href: '/free-tools/chatgpt-to-ppt', label: 'ChatGPT or Gemini to PPT' },
        { href: '/free-tools/text-to-ppt', label: 'Text to PPT' },
        { href: '/alternatives/gamma', label: 'SlidesDone vs Gamma' },
        { href: '/free-templates', label: 'Free PPT templates' },
      ]}
    >
      <TextOutlineTool from="notes" label="Paste the text of your Gamma" placeholder="Copy the text from your Gamma deck and paste it here…" example={EXAMPLE} button="Make my slide outline" busyLabel="Reading your text…" source="Gamma text" />
    </ToolShell>
  )
}
