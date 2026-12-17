import type { Metadata } from 'next'
import { withShare } from '@/lib/seo'
import { exportLine, loadPlanFacts } from '@/lib/plan-facts'
import { ImageTool } from '@/components/free-tools/ImageTool'
import { ToolShell } from '@/components/free-tools/ToolShell'

export const metadata: Metadata = withShare({
  title: 'Image to PPT Converter: Free JPG to Slides',
  description: 'Image to PPT, free: add photos of slides, whiteboards or printed pages, read their text in your browser with no upload, then make an editable presentation.',
  alternates: { canonical: '/free-tools/image-to-ppt' },
})

/**
 * Image to PPT (2026-12-17). Printed text is read in the browser (lib/picture-ocr.ts, the PDF tools' self-hosted Tesseract), so the free preview costs nothing
 * and uploads nothing; reading handwriting, charts and diagrams needs a vision model, which is a sign-in step (owner brief: a preview that costs AI money is not free).
 */
export default async function Page() {
  const f = await loadPlanFacts() // what the free plan downloads, from the live plan data (lib/plan-facts.ts)
  return (
    <ToolShell
      path="/free-tools/image-to-ppt"
      title="Image to PPT: Turn Pictures into Slides"
      intro="Image to PPT, free: add photos of slides, whiteboards, printed pages or screenshots, and read their words right in your browser, with nothing uploaded and no sign-up. Then turn the text into a designed, editable presentation."
      highlights={['No sign-up, no upload', 'Up to 10 pictures at once', 'JPG, PNG or WebP', 'Edit every word before slides']}
      stepsTitle="How to convert images to PPT in 3 steps"
      steps={[
        { title: 'Add your pictures', text: 'Drop up to 10 JPG, PNG or WebP pictures. Each one is read on your device by a free text finder; the first time, it downloads once (about 4 MB).' },
        { title: 'Check what it read', text: 'Each picture’s words appear next to it. Fix any word, delete a picture, or (signed in) read a hard picture with AI. Then make the outline: one slide per picture.' },
        { title: 'Make slides', text: 'Open the outline in the editor and get a designed deck written from the words in your pictures.' },
      ]}
      guide={[
        {
          title: 'How do I convert an image to a PPT?',
          paragraphs: [
            'Add the pictures above. Each one is read with Tesseract, an open-source text finder that runs inside your browser, so the pictures never leave your device and no AI is paid for. It reads printed and typed text in English, Spanish, French, German, Portuguese, Italian, Hindi and Arabic; pick the language of the text before you add the pictures.',
            'Every picture gets its own box with the words it found, line by line, so you can fix a misread word or remove a line before anything is made. Then press Make my slide outline: each picture becomes one slide, titled with its first short line (on a photo of a slide, that is the slide’s title), and its other lines become the points.',
            'Press Make slides and the editor opens with the outline and all of the pictures’ text as the source. AI writes and designs each slide from it. The pictures themselves are not placed on the slides; their words are.',
          ],
        },
        {
          title: 'Worked example: three lecture slides and a page of notes',
          paragraphs: ['We added three screenshots of lecture slides and a picture of notes in a handwriting-style font, all four at once. This is what the free in-browser reading gave, unchanged:'],
          table: {
            head: ['Picture', 'What it read', 'In the outline'],
            rows: [
              ['Slide “Supply and demand” with three bullets', 'The title and all three lines word for word; the bullet marks came out as * and ¢', 'Slide 1 “Supply and demand” with the three lines as points (the stray marks are dropped)'],
              ['Slide “Elasticity” with a formula line', '“Elasticity = % change in quantity / % change in price”, exactly', 'Slide 2 “Elasticity” with the formula and two examples'],
              ['Slide “Market failure”', 'All three lines', 'Slide 3 “Market failure”'],
              ['Handwriting-style notes “Team meeting 14 Dec”', 'Most of it, with two slips: “14 bec” for “14 Dec” and “hive” for “hire”', 'Slide 4, after fixing the two words in the box. Read with AI (signed in) read the same picture with no mistakes'],
            ],
          },
        },
        {
          title: 'Can I convert JPG to PPT for free?',
          paragraphs: [
            `Yes: reading printed text from up to 10 pictures at a time, editing it and making the outline are free with no account, because it all runs on your device. Making the designed deck needs a free sign-up and uses the free plan’s monthly credits; on the free plan you can make and edit it in your browser. ${exportLine(f)}`,
            'Reading handwriting, charts and diagrams needs a vision AI model, which costs money for each picture. That is why it is a sign-in step: signed in, Read with AI on a picture uses a few credits, the same as adding a picture as a source in the editor. For a single page of handwritten notes, Notes to PPT reads up to 3 photos a day free.',
          ],
        },
        {
          title: 'Who uses Image to PPT',
          points: [
            'Students who photographed lecture slides or a textbook page and need their own slides.',
            'Teachers turning a printed worksheet or a poster into lesson slides.',
            'Teams that took a photo of the whiteboard after a meeting.',
            'Anyone with screenshots of an article or an infographic to present.',
          ],
        },
        {
          title: 'Tips for the best result',
          points: [
            'Shoot straight on, in good light, with the text filling the frame. Slanted or shadowed text reads worst.',
            'Use screenshots rather than photos of a screen when you can: they read almost perfectly.',
            'Pick the language before adding pictures; a Hindi or Arabic page needs its own model.',
            'Correct numbers by hand before making the outline: a misread 8 or 3 would carry into the deck.',
          ],
        },
        {
          title: 'Limits, said plainly',
          points: [
            'JPG, PNG and WebP pictures up to 8 MB each, 10 at a time. iPhone HEIC photos must be saved as JPG first (a screenshot works).',
            'The free reading finds printed text. It does not read handwriting well, and it does not turn a chart into numbers: use Read with AI (signed in) for those.',
            'The text finder downloads once (about 4 MB) the first time and runs on your device, so a slow phone takes longer.',
            'Only the text you keep is sent when you make the outline. It is kept for one hour for the editor, then removed, and never used to train AI models.',
          ],
        },
      ]}
      checkedOn="17 December 2026"
      faqs={[
        { q: 'How do I convert pictures into a PowerPoint presentation?', a: 'Add the pictures on this page, check the words read from each one, press Make my slide outline, then Make slides to get a designed deck in the editor.' },
        { q: 'Are my pictures uploaded?', a: 'No. Printed text is read in your browser. Only the words you keep are sent when you make the outline. A picture is sent to the AI service only if you choose Read with AI while signed in.' },
        { q: 'Can it read handwriting or charts?', a: 'Not with the free in-browser reading. Signed in, Read with AI reads handwriting, charts (their printed values) and diagrams for a few credits per picture. For handwritten notes, Notes to PPT reads 3 photos a day free.' },
        { q: 'Will the pictures appear on my slides?', a: 'No. Their words are used to write the slides. You can add your own pictures to any slide in the editor afterwards.' },
        { q: 'How many images can I convert at once?', a: 'Up to 10 pictures at a time, each up to 8 MB. Each picture becomes one slide in the outline.' },
        { q: 'Which languages can it read?', a: 'English, Spanish, French, German, Portuguese, Italian, Hindi and Arabic, in the free in-browser reading.' },
      ]}
      related={[
        { href: '/free-tools/notes-to-ppt', label: 'Notes to PPT' },
        { href: '/free-tools/pdf-to-ppt', label: 'PDF to PPT converter' },
        { href: '/free-tools/pdf-to-jpg', label: 'PDF to JPG' },
        { href: '/free-tools/chatgpt-to-ppt', label: 'ChatGPT to PPT' },
        { href: '/free-templates/education-presentation-templates', label: 'Free education templates' },
      ]}
    >
      <ImageTool />
    </ToolShell>
  )
}
