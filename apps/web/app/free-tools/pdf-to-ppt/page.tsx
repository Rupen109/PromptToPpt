import { PPT_MAX_BYTES, PPT_MAX_PAGES } from '@/lib/pdf-limits'
import { SOURCE_MAX_BYTES } from '@prompttoppt/validation'
import type { Metadata } from 'next'
import { withShare } from '@/lib/seo'
import { OCR_LANGUAGES } from '@/lib/pdf-editor/ocr-info'
import { CONVERTERS_CHECKED_ON, OTHER_CONVERTERS, OURS } from '@/lib/pdf-converters'
import { PdfToPptTool } from '@/components/free-tools/PdfToPptTool'
import { ToolShell } from '@/components/free-tools/ToolShell'

/**
 * The site's most-shown page in Google (Search Console 2026-11/12: 669 of 1,353 impressions, position ~53, no clicks), rebuilt from the content brief
 * docs/seo/briefs/pdf-to-ppt-2026-12-10.md: it leads with what only this converter does (the PDF never leaves the device), shows its real output (pictures made by
 * e2e/make-pdf-to-ppt-media.mjs from our own sample PDF with this very converter), says what stays and what changes (checked against lib/pdf-to-pptx.ts), and
 * compares the free converters that rank for "pdf to ppt" from their own pages (lib/pdf-converters.ts). Every number comes from the tool's constants;
 * services/api/src/free-tools/free-tool-pages.test.ts keeps it that way.
 */
const MB = PPT_MAX_BYTES / 1024 / 1024
const LANGS = OCR_LANGUAGES.map((l) => l.name)
const langList = `${LANGS.slice(0, -1).join(', ')} or ${LANGS.at(-1)}`

export const metadata: Metadata = withShare({
  title: 'PDF to PPT Free: Editable, No Upload or Sign-up',
  description: `Convert PDF to PPT free in your browser: editable text, free OCR for scans, no upload, no sign-up, no watermark, up to ${PPT_MAX_PAGES} pages. Try it now.`,
  alternates: { canonical: '/free-tools/pdf-to-ppt' },
})

export default function Page() {
  return (
    <ToolShell
      path="/free-tools/pdf-to-ppt"
      title="Free PDF to PPT Converter: PDF to PowerPoint, on Your Device"
      intro="Convert PDF to PPT free: an editable PowerPoint (.pptx) made right here in your browser, so your PDF is never uploaded. No sign-up, no watermark. Want it professionally designed instead? One click hands it to our AI."
      highlights={['No sign-up', 'No watermark', 'No daily limit', 'Free OCR for scans', `Up to ${PPT_MAX_PAGES} pages, ${MB} MB`, 'Never uploaded']}
      stepsTitle="How to convert PDF to PPT for free"
      steps={[
        { title: 'Choose your PDF', text: `Drop in a report, a set of notes or a presentation you only have as a PDF. Up to ${PPT_MAX_PAGES} pages.` },
        { title: 'Pick No OCR or OCR', text: 'No OCR for PDFs with selectable text; OCR for scanned PDFs and decks saved as pictures. Both are free.' },
        { title: 'Download or redesign', text: 'Download the .pptx right there, or let AI rebuild the content as a clean, designed presentation you can edit and present.' },
      ]}
      checkedOn="11 December 2026"
      guide={[
        {
          title: 'See the result: a PDF page and the editable slide',
          paragraphs: ['Below is one page of a sample PDF, and the slide this converter made from it, opened from the downloaded .pptx. Every dashed box is a PowerPoint text box you can click into and change. The photo, the chart and the coloured band stay as the slide\'s background.'],
          figures: [
            { src: '/free-tools/pdf-to-ppt/before.webp', alt: 'A PDF page: a clinic quarterly update with a heading, three bullet points, a small bar chart and a photo of a meeting', caption: 'Before: the PDF page.', width: 960, height: 540 },
            { src: '/free-tools/pdf-to-ppt/after.webp', alt: 'The same page as a PowerPoint slide, with dashed outlines around each line of text to show it is an editable text box', caption: 'After: the PowerPoint slide. Dashed boxes = editable text.', width: 960, height: 542 },
          ],
          note: 'Made from our own sample PDF with this converter (No OCR); the slide was drawn from the downloaded file, and the outlines mark the text boxes it contains.',
        },
        {
          title: 'What stays the same and what changes',
          paragraphs: ['Every page becomes one slide. A PDF records where each letter sits, not paragraphs, so the converter rebuilds the words as text boxes on top of a picture of the page without its text. That is why the slide looks like your PDF and why some details change.'],
          table: {
            head: ['Part of the page', 'In the PowerPoint'],
            rows: [
              ['Words', 'Editable text boxes, one per line, in the same place, size and colour'],
              ['Fonts', 'The closest common font: Arial, Times New Roman, Georgia or Courier New. Headings can look lighter or narrower than in the PDF'],
              ['Photos, shapes, colours', 'Kept as the slide\'s background picture'],
              ['Charts, tables and list bullets', 'Kept as part of the background picture; the words in them are editable text'],
              ['Page size', 'The slide has the same size and shape as the page (an A4 page gives a tall slide)'],
              ['Links', 'Not kept: add them again in PowerPoint'],
              ['Scanned pages', 'Editable text with OCR; kept as a picture without it, so nothing comes out blank'],
            ],
          },
        },
        {
          title: 'No OCR or OCR: which one to pick',
          points: [
            'Try to select a word in your PDF with the mouse. If you can, choose No OCR: it is fast and the words come out exactly as they are in the PDF.',
            'If you cannot (a scan, a photo of a page, or a deck saved as pictures), choose OCR. It reads the words from each page and puts them back as editable text.',
            `OCR reads ${langList}, on your device. Check names and numbers afterwards: unusual fonts can be misread.`,
            'With No OCR, pages that have no selectable text are kept as pictures, and the converter tells you how many.',
          ],
        },
        {
          title: 'Your PDF never leaves your device',
          paragraphs: [
            'Most online converters upload your PDF to their servers and delete it later. This one does the work in your browser: the PDF is read and the .pptx is written on your own computer, so there is nothing to delete and nothing to trust. That matters for contracts, reports and anything confidential.',
            'The only exception is the AI redesign: to read your document, the AI needs it, so choosing that option uploads the file.',
          ],
        },
        {
          title: 'Convert it, or redesign it with AI?',
          paragraphs: ['"PDF to PPT" can mean two different jobs. The converter on this page keeps the PDF exactly as it looks. The AI redesign reads the document and writes a shorter presentation from it, with headings, short points and a matching design.'],
          table: {
            head: ['Compared', 'Convert (this page)', 'Redesign with AI'],
            rows: [
              ['What you get', 'One slide per PDF page, same look, editable text', 'A new, shorter deck with a story and a matching design'],
              ['Best when', 'Your audience will read it, or you only have the deck as a PDF', 'You will stand up and present it'],
              ['Cost', 'Free, no account', 'Free to try with a free account; downloading is on paid plans'],
              ['Your file', 'Stays in your browser', 'Uploaded so the AI can read it'],
            ],
          },
        },
        {
          title: 'Open the PowerPoint in Google Slides or Keynote',
          points: [
            'Google Slides: upload the .pptx to Google Drive, then open it with Google Slides. The text boxes stay editable.',
            'Keynote: open the .pptx from Keynote (File, then Open). Keynote converts it to its own format.',
            'PowerPoint: double-click the .pptx, on Windows or Mac.',
          ],
        },
        {
          title: 'Free PDF to PPT converters compared',
          paragraphs: ['What the free converters that people find for "PDF to PPT" say on their own pages about sign-up, where your file goes, scanned PDFs and limits. Where a page does not say, the table says so.'],
          table: {
            head: ['Converter', 'Sign-up', 'Your PDF', 'Scanned PDFs (OCR)', 'Limits stated'],
            rows: [OURS, ...OTHER_CONVERTERS].map((c) => [c.name, c.signUp, c.file, c.ocr, c.limits]),
          },
          sources: OTHER_CONVERTERS.filter((c) => c.source).map((c) => ({ label: c.name, href: c.source! })),
          note: `Read from each converter's own page on ${CONVERTERS_CHECKED_ON}; their offers can change. See a mistake? Write to support@slidesdone.app and we will correct it.`,
        },
        {
          title: 'Limits',
          points: [`Up to ${PPT_MAX_PAGES} pages and ${MB} MB per PDF.`, `The optional AI redesign reads PDFs up to ${SOURCE_MAX_BYTES.pdf / 1024 / 1024} MB.`, 'No daily limit: convert as many files as you like.', 'The .pptx opens in PowerPoint, and in apps that open PowerPoint files, such as Google Slides and Keynote.'],
        },
      ]}
      faqs={[
        { q: 'Can I convert a PDF to PowerPoint for free, online, without signing up?', a: `Yes. Converting a PDF to PowerPoint here is free, with no sign-up, no watermark, no daily limit and nothing to install: it works in any modern browser on Windows, Mac, Linux and ChromeOS, for PDFs up to ${PPT_MAX_PAGES} pages and ${MB} MB. Only the optional AI redesign needs a free account.` },
        { q: 'Is my PDF uploaded anywhere?', a: 'No. The conversion happens in your browser. The file only leaves your device if you choose "Redesign it with AI", which uploads it so the AI can read it.' },
        { q: 'Will the PowerPoint be editable?', a: 'Yes. The text of every page becomes text boxes you can edit in PowerPoint, Google Slides or Keynote, on a background that keeps the page\'s photos, shapes and colours.' },
        { q: 'Will it keep my fonts?', a: 'It uses the closest font every computer has: Arial, Times New Roman, Georgia or Courier New, in the same size and colour. So the words stay where they were, but a heading can look a little lighter or narrower than in the PDF. You can change the font in PowerPoint afterwards.' },
        { q: 'Why does my converted file look different from the PDF?', a: 'PDFs describe where each letter sits on a page, not paragraphs and layouts, so any converter has to rebuild lines as text boxes, in fonts your computer has. For a clean, designed result, use the AI redesign instead.' },
        { q: 'Does it work with scanned PDFs?', a: `Yes, choose OCR. It reads the words from each page picture, in ${langList}, on your device, and turns them into editable text. It is free.` },
        { q: 'Are links in my PDF kept?', a: 'No. The words and the look of each page are kept, but links are not. Add them again in PowerPoint with Insert, then Link.' },
      ]}
      related={[{ href: '/free-tools/pdf-to-presentation', label: 'Redesign a PDF as a presentation with AI' }, { href: '/free-tools/merge-pdf', label: 'Combine PDFs before converting' }, { href: '/free-tools/split-pdf', label: 'Convert only some pages: split the PDF first' }, { href: '/free-tools/pdf-editor', label: 'Edit the PDF before converting' }, { href: '/templates', label: 'Free presentation templates' }]}
    >
      <PdfToPptTool />
    </ToolShell>
  )
}
