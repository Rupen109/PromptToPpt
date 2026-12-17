import type { Metadata } from 'next'
import { withShare } from '@/lib/seo'
import { SummaryTool } from '@/components/free-tools/SummaryTool'
import { ToolShell } from '@/components/free-tools/ToolShell'

export const metadata: Metadata = withShare({
  title: 'PPT Summarizer: Free AI PowerPoint Summary',
  description: 'PPT summarizer: upload a PowerPoint or a PDF of slides and get the key points, a one-paragraph summary and one line per slide. Free, no sign-up.',
  alternates: { canonical: '/free-tools/ppt-summarizer' },
})

/** Statements are kept equal to the tool by services/api/src/free-tools/free-tool-pages.test.ts. The worked example is a real answer of the tool (17 December 2026) on a sample deck we made. */
export default function Page() {
  return (
    <ToolShell
      path="/free-tools/ppt-summarizer"
      title="PPT Summarizer: Summarize a PowerPoint with AI"
      intro="This PPT summarizer reads the slides of a PowerPoint or a PDF deck and gives you the key points, a one-paragraph summary and one line for every slide. Copy it, download it, or turn it into a shorter deck in one click."
      highlights={['No sign-up', '.pptx or PDF of slides', 'Up to 60 slides read', 'A line for every slide', 'Make a shorter deck']}
      stepsTitle="How to summarize a PPT with AI"
      steps={[
        { title: 'Upload the deck', text: 'Choose a PowerPoint file (.pptx, up to 15 MB) or a PDF of the slides (up to 10 MB). We read the words on each slide on our server; you see how many slides were read.' },
        { title: 'Get the summary', text: 'Click Summarize: the key points (most important first), one paragraph that says what the deck argues and asks, and a one-sentence line for every slide.' },
        { title: 'Use it', text: 'Copy the summary into an email or your notes, download it as a .txt, or click “Make a shorter deck” to open a designed, editable deck of 4 to 10 slides built from it.' },
      ]}
      guide={[
        {
          title: 'What does the PPT summarizer give you?',
          paragraphs: [
            'Three things, from the text on the slides. The key points: four to seven full sentences, the most important first, the way you would brief someone who missed the meeting. A summary: one paragraph of about 60 to 120 words that says what the presentation is about, what it found or argues, and what it asks for. And slide by slide: one sentence for each slide, so you can find the part you need without opening the file.',
            'Numbers, names and terms are kept as the slides give them. The summarizer is told to use only what is on the slides, and never to add a fact, a figure or a quotation of its own.',
          ],
          note: 'Last updated 17 December 2026.',
        },
        {
          title: 'A worked example: a six-slide clinic review',
          paragraphs: [
            'We made a six-slide PowerPoint, a clinic’s quarterly review of its waiting times, and uploaded it. The summarizer answered in about two seconds. This is what each slide says and the line it wrote for it:',
          ],
          table: {
            head: ['Slide', 'On the slide', 'Line written by the summarizer'],
            rows: [
              ['1', 'Harbour Clinic: cutting waiting times / Quarterly review, July to September', 'Harbour Clinic review covers waiting times from July to September.'],
              ['2', 'Where we started / Average wait before seeing a doctor: 52 minutes / Most complaints were about the morning rush', 'The average wait time was 52 minutes with many complaints regarding the morning rush.'],
              ['3', 'What we changed / Online booking for follow-up visits / A nurse triage desk from 8 to 11 am / Text message when the doctor is 15 minutes away', 'Changes included online booking, a morning nurse triage desk, and text message alerts.'],
              ['4', 'Results after three months / Average wait fell to 24 minutes / Morning complaints fell by half / Staff overtime stayed the same', 'Average waits fell to 24 minutes and morning complaints decreased by half.'],
              ['5', 'What did not work / Walk-in patients over 70 found online booking hard / Fix: a phone line for booking, staffed by volunteers', 'A volunteer-staffed phone line was introduced to help patients over 70 book appointments.'],
              ['6', 'Next quarter / Extend triage to the evening clinic / Survey patients in December / Decision needed: fund a second triage nurse', 'Future goals include evening triage, patient surveys, and deciding on a second triage nurse.'],
            ],
          },
          note: 'Slide text is shown with “/” between its lines. A real answer of the tool on 17 December 2026, unedited.',
        },
        {
          title: 'The summary and key points it wrote for that deck',
          paragraphs: ['This quarterly review for Harbour Clinic covers the period from July to September, focusing on initiatives to reduce patient waiting times. Before these changes, patients faced a 52-minute average wait, particularly during morning hours. The clinic implemented online booking for follow-ups, a morning nurse triage desk, and text notifications. These measures successfully reduced the average wait to 24 minutes and halved morning complaints without increasing staff overtime. While online booking presented challenges for patients over 70, the clinic addressed this with a volunteer-staffed phone line. Future plans include expanding triage services and conducting a patient survey, with a pending decision on funding for a second triage nurse.'],
          points: [
            'The average patient wait time decreased from 52 minutes to 24 minutes over three months.',
            'Morning patient complaints were reduced by half following the implementation of new triage procedures.',
            'Operational changes included introducing online booking, a morning nurse triage desk, and text notifications.',
            'A phone booking line staffed by volunteers was created to assist patients over 70 with accessibility issues.',
            'The clinic plans to extend triage services to the evening and conduct a patient survey in December.',
            'Management must decide whether to provide funding for a second triage nurse.',
          ],
        },
        {
          title: 'How do I summarize a PowerPoint presentation?',
          points: [
            'Start from the deck’s question: what does it want the audience to know, decide or do? A good summary answers that in its first sentence.',
            'Keep the numbers that carry the message (before and after, the cost, the deadline) and drop the ones that only decorate.',
            'Read the slide titles in order: in a well-made deck they already tell the story, and a summary follows the same order.',
            'End with the ask or the next step. Readers of a summary usually need to act on it.',
            'This tool does those steps for you; read its answer against the deck before you send it on.',
          ],
        },
        {
          title: 'Who uses a PPT summarizer?',
          points: [
            'Students revising from lecture slides: one line per slide makes a quick revision sheet.',
            'Managers and teams catching up on a deck from a meeting they missed.',
            'Anyone writing the email that goes with a presentation: the summary paragraph is a ready first draft.',
            'Presenters who need a shorter version of a long deck for a different audience.',
          ],
        },
        {
          title: 'Limits, honestly',
          points: [
            'The first 60 slides with text, and the first 30,000 characters of their text, are read. A longer deck is summarized from its first part, and the result says so.',
            'Files: PowerPoint (.pptx) up to 15 MB and PDFs up to 10 MB. Old .ppt files must be saved as .pptx first.',
            'Only the words on the slides are read: not pictures, charts saved as images, or a PDF whose pages are scans. Speaker notes in the file are not part of the summary.',
            'Without an account: a few summaries a day, so the tool stays free for everyone. Signed in, each summary uses a few credits, shown with the result.',
            'Your file is kept for one hour so “Make a shorter deck” can use it, then removed if you do not continue. We do not train models on it.',
          ],
        },
      ]}
      checkedOn="17 December 2026"
      faqs={[
        { q: 'Is the PPT summarizer free?', a: 'Yes. You can summarize presentations without an account, a few a day. Signed-in users pay a few credits a summary.' },
        { q: 'Can I summarize a PDF of slides?', a: 'Yes, as long as the PDF has selectable text (saved from PowerPoint, Keynote or Google Slides). A scanned PDF has only pictures of the words and cannot be read here.' },
        { q: 'How long a presentation can it summarize?', a: 'A PowerPoint up to 15 MB or a PDF up to 10 MB, of any length; the first 60 slides with text (up to 30,000 characters) are read. The result says when only the first part was used.' },
        { q: 'Does it summarize the speaker notes too?', a: 'No, only the words on the slides. To write notes for your slides, use the free AI speaker notes generator.' },
        { q: 'Can it make a shorter version of my deck?', a: 'Yes. After the summary, pick 4 to 10 slides and click “Make a shorter deck”: the SlidesDone editor builds a designed, editable deck from the summary and your file. Making the deck uses the free plan’s credits.' },
        { q: 'Which languages does it summarize in?', a: 'The language you pick at the top of the page; if you pick none, the language of the slides.' },
        { q: 'Is my file private?', a: 'Your file is read for this request and kept for one hour so the editor can use it, then removed if you do not continue. We do not train models on it.' },
      ]}
      related={[
        { href: '/free-tools/speaker-notes-generator', label: 'AI speaker notes generator' },
        { href: '/free-tools/pdf-to-presentation', label: 'PDF to PPT with AI' },
        { href: '/free-tools/presentation-topic-generator', label: 'Presentation topic generator' },
        { href: '/free-tools/presentation-outline-generator', label: 'Presentation outline generator' },
        { href: '/ai-ppt-maker', label: 'Free AI PPT maker' },
        { href: '/free-templates/report-presentation-templates', label: 'Free report presentation templates' },
      ]}
    >
      <SummaryTool />
    </ToolShell>
  )
}
