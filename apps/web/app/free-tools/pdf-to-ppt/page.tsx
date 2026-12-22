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
        { title: 'Convert: everything is editable', text: 'Text, photos and charts come out as separate objects you can edit. Scanned pages and decks saved as pictures are read with free OCR automatically.' },
        { title: 'Download or redesign', text: 'Download the .pptx right there, or let AI rebuild the content as a clean, designed presentation you can edit and present.' },
      ]}
      checkedOn="22 December 2026"
      guide={[
        {
          title: 'See the result: a PDF page and the editable slide',
          paragraphs: ['Below is one page of a sample PDF, and the slide this converter made from it, opened from the downloaded .pptx. Every blue dashed box is a PowerPoint text box you can click into and change. The two green dashed boxes, the photo and the chart, are pictures of their own that you can select, move or replace, and the background stays put.'],
          figures: [
            { src: '/free-tools/pdf-to-ppt/before.webp', alt: 'A PDF page: a clinic quarterly update with a heading, three bullet points, a small bar chart and a photo of a meeting', caption: 'Before: the PDF page.', width: 960, height: 540 },
            { src: '/free-tools/pdf-to-ppt/after.webp', alt: 'The same page as a PowerPoint slide, with blue dashed outlines around each piece of text and green dashed outlines around the photo and the bar chart, to show they are separate editable objects', caption: 'After: the PowerPoint slide. Blue = editable text, green = pictures you can select and replace.', width: 960, height: 542 },
          ],
          note: 'Made from our own sample PDF with this converter ; the slide was drawn from the downloaded file, and the outlines mark the text boxes it contains.',
        },
        {
          title: 'What stays the same and what changes',
          paragraphs: ['Every page becomes one slide. A PDF records where each letter sits, not paragraphs, so the converter rebuilds the words as text boxes, the photos and charts as pictures, and keeps the page\'s colours and shapes as the background. That is why the slide looks like your PDF and why some details change.'],
          table: {
            head: ['Part of the page', 'In the PowerPoint'],
            rows: [
              ['Words', 'Editable text boxes, one per paragraph (a heading keeps its lines), in the same place, size and colour'],
              ['Fonts', 'The closest common font: Arial, Times New Roman, Georgia or Courier New. Headings can look lighter or narrower than in the PDF'],
              ['Photos', 'Each photo is a picture of its own: select it, move it, replace it'],
              ['Charts and diagrams', 'Each is a picture of its own (not a PowerPoint chart, so the figures are not editable); the labels are editable text'],
              ['Shapes and colours', 'Kept as the slide\'s background; list bullets stay with it'],
              ['Page size', 'The slide has the same size and shape as the page (an A4 page gives a tall slide)'],
              ['Links', 'Not kept: add them again in PowerPoint'],
              ['Scanned pages', 'Read with OCR automatically: the words become editable text'],
            ],
          },
        },
        {
          title: 'Scanned PDFs and OCR',
          points: [
            'If the words in your PDF can be selected with the mouse, they are used exactly as they are: fast, with nothing to guess.',
            'If they cannot (a scan, a photo of a page, or a deck saved as pictures), the converter reads the words from the page with OCR and puts them back as editable text. You do not have to choose anything.',
            `OCR reads ${langList}, on your device. Check names and numbers afterwards: unusual fonts can be misread.`,
            'The converter tells you how many pages were read with OCR, so you know which ones to check.',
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
        { q: 'Will the PowerPoint be editable?', a: 'Yes. Paragraphs become text boxes, photos and charts become pictures you can select, move or replace, and the page\'s colours and shapes stay as the background. It works in PowerPoint, Google Slides and Keynote.' },
        { q: 'Will it keep my fonts?', a: 'It uses the closest font every computer has: Arial, Times New Roman, Georgia or Courier New, in the same size and colour. So the words stay where they were, but a heading can look a little lighter or narrower than in the PDF. You can change the font in PowerPoint afterwards.' },
        { q: 'Why does my converted file look different from the PDF?', a: 'PDFs describe where each letter sits on a page, not paragraphs and layouts, so any converter has to rebuild lines as text boxes, in fonts your computer has. For a clean, designed result, use the AI redesign instead.' },
        { q: 'Does it work with scanned PDFs?', a: `Yes, automatically. It reads the words from each page picture, in ${langList}, on your device, and turns them into editable text. It is free.` },
        { q: 'Are links in my PDF kept?', a: 'No. The words and the look of each page are kept, but links are not. Add them again in PowerPoint with Insert, then Link.' },
      ]}
      related={[{ href: '/free-tools/pdf-to-presentation', label: 'Redesign a PDF as a presentation with AI' }, { href: '/free-tools/merge-pdf', label: 'Combine PDFs before converting' }, { href: '/free-tools/split-pdf', label: 'Convert only some pages: split the PDF first' }, { href: '/free-tools/pdf-editor', label: 'Edit the PDF before converting' }, { href: '/templates', label: 'Free presentation templates' }]}
    >
      <PdfToPptTool />
    </ToolShell>
  )
}
