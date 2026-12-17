import type { Metadata } from 'next'
import { withShare } from '@/lib/seo'
import { exportLine, loadPlanFacts } from '@/lib/plan-facts'
import { TextOutlineTool } from '@/components/free-tools/TextOutlineTool'
import { ToolShell } from '@/components/free-tools/ToolShell'

export const metadata: Metadata = withShare({
  title: 'Notes to PPT: Free Notes to Presentation Maker',
  description: 'Notes to PPT, free: paste lecture or meeting notes, or a photo of handwritten notes, and get a slide outline with no sign-up. Then build an editable deck.',
  alternates: { canonical: '/free-tools/notes-to-ppt' },
})

/** the sample the "Try an example" button loads: real-looking lecture notes, with a heading line above each list (outlined by code, no AI) */
const EXAMPLE = `Biology lecture 4: cells

Cells
- smallest unit of life
- 2 kinds: prokaryote (no nucleus) and eukaryote
- most cells 10-100 micrometres

Organelles:
- nucleus holds the DNA
- mitochondria make ATP (energy)
- ribosomes build proteins

Cell membrane
- phospholipid bilayer
- lets some molecules through, blocks others

Exam
- 12 March, chapters 3-5
- bring a labelled cell diagram`

export default async function Page() {
  const f = await loadPlanFacts() // what the free plan downloads, from the live plan data (lib/plan-facts.ts)
  return (
    <ToolShell
      path="/free-tools/notes-to-ppt"
      title="Notes to PPT: Turn Your Notes into Slides"
      intro="Notes to PPT, free: paste your lecture, meeting or study notes, or read a photo of handwritten notes, and get a slide outline right here with no sign-up. Then turn it into a designed presentation you can edit."
      highlights={['No sign-up', 'Handwritten notes from a photo', 'Your facts and terms kept', 'Deleted after 1 hour']}
      stepsTitle="How to turn notes into a PPT in 3 steps"
      steps={[
        { title: 'Add your notes', text: 'Paste typed notes, or press Read a photo of my notes for a page you wrote by hand. Check the words it read and fix anything marked [unclear].' },
        { title: 'Get the outline', text: 'Notes with headings or lists become slides straight away. Notes written as one long block are grouped into topics by AI, using only your words.' },
        { title: 'Make slides', text: 'Change titles, points or order, then open the outline in the editor to get a designed, editable deck.' },
      ]}
      guide={[
        {
          title: 'How do I turn my notes into a PowerPoint?',
          paragraphs: [
            'Paste the notes above, exactly as you wrote them. The tool looks for the shape notes usually have: a short line with a list under it (“Cells” followed by bullets), a line ending in a colon, numbered points, or headings copied from a notes app. Each of those becomes a slide, and the list under it becomes the slide’s points. This is done by code, with no AI, so your wording and abbreviations stay as they are.',
            'Notes are often one long block: what you typed during a meeting, with no breaks. When the tool cannot find any structure, it asks AI once to group the notes into 4 to 10 topics, with a short title and two to four points each, told to keep your facts, numbers, names and terms and to add nothing. The result says which way it was made, so you always know.',
            'For notes on paper, press Read a photo of my notes. A vision model writes down what it can read, handwriting included, and marks what it cannot read as [unclear] instead of guessing. The text goes into the box first so you can correct it before any slides are made.',
          ],
        },
        {
          title: 'Worked example: biology lecture notes',
          paragraphs: ['Press Try an example above to load these notes. They have four short heading lines with lists under them, so the outline is made by code in a moment, with no AI.'],
          table: {
            head: ['In the notes', 'In the outline'],
            rows: [
              ['“Cells” and three bullets', 'Slide “Cells”: “smallest unit of life”, “2 kinds: prokaryote (no nucleus) and eukaryote”, “most cells 10-100 micrometres”'],
              ['“Organelles:” and three bullets', 'Slide “Organelles” with the nucleus, mitochondria and ribosome points'],
              ['“Cell membrane” and two bullets', 'Slide “Cell membrane”'],
              ['“Exam” and two bullets', 'Slide “Exam”: “12 March, chapters 3-5” and “bring a labelled cell diagram”'],
            ],
          },
        },
        {
          title: 'Can I turn handwritten notes into a presentation?',
          paragraphs: [
            'Yes. Take a photo of the page in good light, straight on, and add it with Read a photo of my notes. Without an account you can read 3 photos a day for free; signed in, reading a photo uses a few credits, the same as adding a picture as a source in the editor. Neat handwriting and printed notes read best. Diagrams are described in words (boxes and the arrows between them), and a table is written out row by row.',
            'The photo is sent to the AI service to be read and is not stored by us; only the text you see in the box is used.',
          ],
        },
        {
          title: 'Is Notes to PPT free?',
          paragraphs: [`Yes. Outlines are free with no account, within a fair daily limit per visitor. Making the full designed deck needs a free sign-up and uses the free plan’s monthly credits. On the free plan you can make and edit the deck in your browser. ${exportLine(f)}`],
        },
        {
          title: 'Who uses it',
          points: [
            'Students turning class notes into a revision deck or a presentation for a seminar.',
            'Teachers making lesson slides from their own planning notes.',
            'Team leads turning meeting notes into a short update for the next meeting.',
            'Speakers who drafted a talk as bullet points on their phone.',
          ],
        },
        {
          title: 'Tips for the best result',
          points: [
            'Put a short topic line above each group of points: it becomes the slide title.',
            'One topic per group. A group with ten points still becomes one slide with its first five points; split it for more slides.',
            'For a photo, fill the frame with the page and avoid shadows. Read one page per photo.',
            'Fix [unclear] words in the box before you make the outline: the deck only knows what the text says.',
          ],
        },
        {
          title: 'Limits, said plainly',
          points: [
            'Up to 30,000 characters of notes. Up to 14 slides in the outline; the deck can use everything you pasted.',
            'Photos: JPG, PNG or WebP up to 8 MB, 3 photos a day without an account. iPhone HEIC photos must be saved as JPG first (a screenshot works).',
            'The AI outline for unstructured notes is part of the free tools’ daily allowance; when it is used up, the notes are split by paragraph instead, and the page says so.',
            'Your notes are kept for one hour so the editor can use them, then removed if you do not continue. They are never used to train AI models.',
          ],
        },
      ]}
      checkedOn="17 December 2026"
      faqs={[
        { q: 'How do I convert notes into a presentation?', a: 'Paste the notes on this page (or read a photo of them), press Make my slide outline, check it, and press Make slides to open a designed deck in the editor.' },
        { q: 'Can it read handwritten notes?', a: 'Yes, from a photo. A vision model writes down what it can read and marks what it cannot as [unclear], so you can fix it before making slides. Without an account, 3 photos a day are free.' },
        { q: 'Does AI rewrite my notes?', a: 'Notes with headings or lists are outlined by code with your own words. Only notes with no structure at all are grouped by AI, which is told to keep your facts and terms and add nothing.' },
        { q: 'Can I use meeting notes or notes from my phone?', a: 'Yes. Paste them from any notes app. A short line above each group of points helps: it becomes the slide title.' },
        { q: 'Is it free?', a: 'Yes, the outline is free with no sign-up. Making the designed deck uses the free plan’s credits after a free sign-up.' },
        { q: 'Are my notes or photos stored?', a: 'Photos are not stored. The text is kept for one hour so the editor can use it, then removed. Nothing is used to train AI models.' },
      ]}
      related={[
        { href: '/free-tools/image-to-ppt', label: 'Image to PPT' },
        { href: '/free-tools/chatgpt-to-ppt', label: 'ChatGPT to PPT' },
        { href: '/free-tools/text-to-ppt', label: 'Text to PPT' },
        { href: '/free-tools/word-to-ppt', label: 'Word to PPT' },
        { href: '/free-templates/education-presentation-templates', label: 'Free education templates' },
      ]}
    >
      <TextOutlineTool from="notes" photo label="Your notes" placeholder="Paste your notes, or read a photo of them…" example={EXAMPLE} button="Make my slide outline" busyLabel="Organising your notes…" source="notes" />
    </ToolShell>
  )
}
