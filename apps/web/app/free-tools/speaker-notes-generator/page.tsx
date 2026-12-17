import type { Metadata } from 'next'
import { withShare } from '@/lib/seo'
import { SpeakerNotesTool } from '@/components/free-tools/SpeakerNotesTool'
import { ToolShell } from '@/components/free-tools/ToolShell'

export const metadata: Metadata = withShare({
  title: 'AI Speaker Notes Generator: Free, No Sign-Up',
  description: 'AI speaker notes generator: paste your slides or upload a .pptx and get what to say on every slide, timed, in your tone and language. Free, no sign-up.',
  alternates: { canonical: '/free-tools/speaker-notes-generator' },
})

/**
 * The statements here are kept equal to the tool by services/api/src/free-tools/free-tool-pages.test.ts (slide limit, word ranges, speaking speed, tones, file sizes).
 * The worked example is a real answer of the tool (17 December 2026, Gemini 3.1 Flash-Lite, "Normal" length, conversational tone), unedited.
 */
export default function Page() {
  return (
    <ToolShell
      path="/free-tools/speaker-notes-generator"
      title="Free AI Speaker Notes Generator"
      intro="This AI speaker notes generator writes what to say on every slide of your presentation. Paste the text of your slides or upload your PowerPoint, pick a length and a tone, and get natural, timed notes you can copy, download or add to your deck."
      highlights={['No sign-up', 'Up to 30 slides a run', 'Paste text, .pptx or PDF', 'Timed for each slide', 'Your language']}
      stepsTitle="How to generate speaker notes with AI"
      steps={[
        { title: 'Add your slides', text: 'Paste the words of your slides (start each with “Slide 1”, “Slide 2”, or leave an empty line between them), or upload a .pptx or a PDF of the slides. We read the words on each slide.' },
        { title: 'Choose length and tone', text: 'Short (35–60 words a slide), Normal (70–110) or Detailed (130–180), and a tone from conversational to persuasive. Add a line about the talk if you like: who is listening and how long you have.' },
        { title: 'Copy, download or build the deck', text: 'Every slide gets its own note and an estimated speaking time. Copy one note or all of them, download a .txt, or send the slides and notes to the editor to build a designed deck. Signed in, you can write the notes straight into one of your decks.' },
      ]}
      guide={[
        {
          title: 'What are speaker notes, and what does this generator write?',
          paragraphs: [
            'Speaker notes are the words a presenter keeps for themselves: what to say while a slide is on screen. The audience sees the slide; you see the slide and your notes (in PowerPoint’s Presenter View, Google Slides’ presenter mode, or on paper).',
            'The generator writes those words for you. It reads the text of each slide and writes a short spoken script for it, in the first person, as you would say it: it explains the slide’s points instead of reading them out, opens the talk on the first slide, closes it on the last, and links most slides to the next one. Each note comes with the time it takes to say at an average 140 words a minute, and the whole talk gets a total.',
          ],
          note: 'Last updated 17 December 2026.',
        },
        {
          title: 'How do I write speaker notes for a presentation?',
          paragraphs: ['Good notes are a prompt for your memory, not an essay to read aloud. Whether you write them yourself or start from the generated ones, the same rules apply:'],
          points: [
            'Say what the slide does not. If a slide reads “Costs fell 12%”, the note says why they fell and what it means for the listener.',
            'One idea per note. If a note needs two ideas, the slide probably needs splitting.',
            'Plan the bridges. The last sentence of a note should lead into the next slide, so the talk flows without “Next slide, please”.',
            'Write for speaking: short sentences, everyday words, “you” and “we”. Read each note aloud once; change anything you would not naturally say.',
            'Time it. About one slide a minute suits most talks; at 140 words a minute that is roughly 70 to 110 words a slide, the generator’s Normal length.',
          ],
        },
        {
          title: 'A worked example: three slides and their notes',
          paragraphs: ['Three slides of a short talk, pasted as text, with the Normal length, the conversational tone and “a short talk at a small-business owners meetup” as About the talk. These are the notes the tool wrote for them, about 2 minutes in all (41, 41 and 40 seconds):'],
          table: {
            head: ['Slide', 'On the slide', 'Speaker notes written'],
            rows: [
              ['1', 'Why we switched to UPI at the shop / Cash handling took an hour every evening', 'Hello everyone, it is great to be here with fellow business owners. Today I want to share our experience with moving toward digital payments at our shop. For a long time, we were stuck in a daily grind where handling physical cash took up an entire hour every single evening. It was a repetitive, manual task that kept us from focusing on more important parts of our business. I want to talk about why we finally decided to make the switch to UPI and how that simple change transformed our daily operations for the better.'],
              ['2', 'What changed in three months / Faster checkout, fewer counting errors, no bank queue', 'After making the transition, the last three months have been a complete game changer for us. The checkout process is significantly faster now, which keeps our customers happy and moving. We have also seen a massive drop in counting errors, which saves us a lot of stress at the end of the day. Plus, no more waiting in long bank queues just to deposit our daily earnings. It has really freed up our time and improved our accuracy across the board. Let me wrap up by sharing the simplest way for you to get started.'],
              ['3', 'Questions / Start with one QR code at the counter', 'If you are considering making this change, you do not need to overhaul your entire system overnight. You can start small by simply placing one QR code at your counter. It is an easy, low-risk way to test the waters and see how your customers respond. I hope this gives you a bit of encouragement to simplify your own processes. I would love to hear your thoughts or answer any questions you might have about our journey. Thank you for listening, and I look forward to hearing how your own digital transition goes.'],
            ],
          },
          note: 'Slide text is shown with “/” between its lines. A real answer of the tool on 17 December 2026, shown in full and unedited.',
        },
        {
          title: 'Who uses an AI speaker notes generator?',
          points: [
            'Students with a class presentation, a seminar or a viva: a script to practise from, in the tone a teacher expects (choose Academic).',
            'Teachers and trainers who reuse a deck: notes for a colleague who will give the same lesson.',
            'Founders and sales teams pitching: Persuasive notes that lead with the benefit and end on the ask.',
            'Anyone presenting in a second language: notes written in plain sentences, in the language you pick at the top of the page.',
            'People who made slides with someone else: a fast way to learn what each slide is meant to say.',
          ],
        },
        {
          title: 'Tips for better notes',
          points: [
            'Give the slides their real words. A slide that is only a picture has nothing for the generator to read; paste a line describing it instead.',
            'Use “About the talk”. “A 5-minute update for the finance team” changes the vocabulary and the examples more than any other setting.',
            'Pick the length by your time. Short for a fast five-minute talk, Normal for one slide a minute, Detailed for a lecture or when you are new to the topic.',
            'Check every fact. The generator is told never to add numbers, names or quotations that are not on your slides, so where a point needs a figure the note speaks in general terms: add your own figures.',
            'Make it yours. Change a few phrases into the way you speak; the notes are a draft to rehearse with, not a script you must read.',
          ],
        },
        {
          title: 'Limits, honestly',
          points: [
            'Up to 30 slides a run and 1,500 characters of text per slide. A longer deck: run it again with the remaining slides.',
            'Files: PowerPoint (.pptx) up to 15 MB and PDFs up to 10 MB. Old .ppt files must be saved as .pptx first. A PDF whose pages are pictures (a scan) has no text to read.',
            'Only the words on the slides are read: not pictures, charts drawn as images, or animations. Notes already in your file are not sent; the new notes are written from the slide text.',
            'Without an account: a few runs a day, so the tool stays free for everyone. Signed in, each run uses a few credits for every started 10 slides, shown with the result.',
            'Your slides and notes are kept for one hour so the editor can build the deck, then removed if you do not continue. We do not train models on them.',
          ],
        },
      ]}
      checkedOn="17 December 2026"
      faqs={[
        { q: 'Is this speaker notes generator really free?', a: 'Yes. You can generate notes without an account, a few runs a day, up to 30 slides each. Signed-in users can run it more and pay a few credits for every started 10 slides.' },
        { q: 'Can I upload my PowerPoint file?', a: 'Yes, a .pptx up to 15 MB or a PDF of your slides up to 10 MB. The words on each slide are read on our server; pictures are not. Old .ppt files need to be saved as .pptx first.' },
        { q: 'How long should speaker notes be?', a: 'Long enough to cover one slide in about a minute: 70 to 110 words, the Normal length. Choose Short (35–60 words) for quick talks and Detailed (130–180 words) for lectures or when you need more support.' },
        { q: 'How do I add the notes to my PowerPoint?', a: 'In PowerPoint, click Notes under the slide (View > Notes) and paste the note for that slide; it then appears in Presenter View. In Google Slides, paste it into the speaker notes box under the slide. Signed in to SlidesDone, the “Add these notes to one of my decks” button writes them into your deck for you.' },
        { q: 'Can the audience see my speaker notes?', a: 'No. In Presenter View (PowerPoint, Keynote, Google Slides and SlidesDone’s own presenter mode) only you see the notes; the audience sees the slides.' },
        { q: 'Which languages does it write in?', a: 'The language you pick at the top of the page. If you pick none, the notes follow the language of your slides.' },
        { q: 'Will it make up facts or numbers?', a: 'It is told not to. Notes use only what is on your slides and speak in general terms where a point would need a number. Always read them through before you present.' },
        { q: 'What happens to my slides?', a: 'They are read for this request and kept for one hour so the editor can build your deck, then removed if you do not continue. We do not train models on them.' },
      ]}
      related={[
        { href: '/free-tools/ppt-summarizer', label: 'PPT summarizer' },
        { href: '/free-tools/presentation-topic-generator', label: 'Presentation topic generator' },
        { href: '/free-tools/presentation-outline-generator', label: 'Presentation outline generator' },
        { href: '/free-tools/script-to-slides', label: 'Text to PPT' },
        { href: '/ai-ppt-maker', label: 'Free AI PPT maker' },
        { href: '/free-templates/education-presentation-templates', label: 'Free education presentation templates' },
      ]}
    >
      <SpeakerNotesTool />
    </ToolShell>
  )
}
