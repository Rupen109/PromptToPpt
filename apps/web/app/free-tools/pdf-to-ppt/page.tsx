import { PPT_MAX_BYTES, PPT_MAX_PAGES } from '@/lib/pdf-limits'
import { SOURCE_MAX_BYTES } from '@prompttoppt/validation'
import type { Metadata } from 'next'
import { withShare } from '@/lib/seo'
import { PdfToPptTool } from '@/components/free-tools/PdfToPptTool'
import { ToolShell } from '@/components/free-tools/ToolShell'

export const metadata: Metadata = withShare({
  title: 'Free PDF to PPT Converter — Online, No Sign-up',
  description: 'Convert PDF to PowerPoint free, online: an editable .pptx with real text boxes. No sign-up, no watermark, no daily limit. OCR for scans. Nothing is uploaded.',
  alternates: { canonical: '/free-tools/pdf-to-ppt' },
})

export default function Page() {
  return (
    <ToolShell
      path="/free-tools/pdf-to-ppt"
      title="Free PDF to PPT Converter: PDF to PowerPoint Online"
      intro="Convert a PDF to an editable PowerPoint (.pptx) online, free, with no sign-up and no watermark. It runs on your device, so your document is not uploaded. Want something that looks professionally designed? One click hands it to our AI."
      steps={[
        { title: 'Choose your PDF', text: `Drop in a report, a set of notes or a presentation you only have as a PDF. Up to ${PPT_MAX_PAGES} pages.` },
        { title: 'Pick No OCR or OCR', text: 'No OCR for PDFs with selectable text; OCR for scanned PDFs and decks saved as pictures. Both are free.' },
        { title: 'Download or redesign', text: 'Download the .pptx right there, or let AI rebuild the content as a clean, designed presentation you can edit and present.' },
      ]}
      guide={[
        {
          title: 'What you get: an editable PowerPoint that looks like your PDF',
          paragraphs: ['Every page becomes a slide. Its photos, shapes and colours stay as the slide background, and its words become PowerPoint text boxes in the same place, size and colour, so you can change, move and restyle them.'],
          points: [
            'No OCR: for PDFs whose text you can select. Fast, and the words come out exactly as they are in the PDF.',
            'OCR: for scanned PDFs and decks saved as pictures. The words are read from each page on your device, hidden on the background and put back as editable text. Check names and numbers afterwards: OCR can misread unusual fonts.',
            'Pages with no selectable text, when OCR is off, are kept as pictures so nothing comes out blank; the converter tells you how many.',
            'Text uses fonts every computer has (Arial, Times New Roman, Georgia, Courier New), the closest match to the original look.',
          ],
        },
        {
          title: 'Convert PDF to PowerPoint free, online, without installing anything',
          points: [
            'Open this page in any modern browser (Windows, Mac, Linux or ChromeOS), choose your PDF and download the .pptx. There is no software to install, no account and no email address to give.',
            `Free means free: no watermark on the slides and no daily limit. A PDF can have up to ${PPT_MAX_PAGES} pages and be up to ${PPT_MAX_BYTES / 1024 / 1024} MB.`,
            'The result is an editable PowerPoint file, not a set of pictures: the words are text boxes, so you can retype, move and restyle them in PowerPoint, Google Slides or Keynote.',
            'Not sure which option to pick? If you can select the words in your PDF with the mouse, choose No OCR. If you cannot (a scan, or a deck saved as pictures), choose OCR.',
          ],
        },
        {
          title: 'Convert it, or redesign it with AI?',
          paragraphs: ['"PDF to PPT" can mean two different jobs. The converter on this page keeps the PDF exactly as it looks. The AI redesign reads the document and writes a shorter presentation from it. The right one depends on what you will do with the slides.'],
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
          title: 'Your PDF stays on your device',
          paragraphs: [
            'The conversion runs in your browser, so the PDF is never uploaded to a server. That matters for contracts, reports and anything confidential. You can close the page and nothing is kept.',
            'The only exception is the AI redesign below: to read your document, the AI needs it, so choosing that option uploads the file.',
          ],
        },
        {
          title: 'Turn a PDF into a designed presentation with AI',
          paragraphs: ['A plain PDF to PPT conversion keeps the PDF layout, which was made for reading, not presenting. "Redesign it with AI" reads the document and builds a real presentation instead: a slide-by-slide story with headings and short points, a matching design, and slides you can edit in the browser.'],
          points: [
            'Free to try with a free SlidesDone account.',
            'Downloading the redesigned deck as PowerPoint or PDF is part of the paid plans.',
            'The plain conversion above stays free, with no account at all.',
          ],
        },
        {
          title: 'Limits',
          points: [`Up to ${PPT_MAX_PAGES} pages and ${PPT_MAX_BYTES / 1024 / 1024} MB per PDF.`, `The optional AI redesign reads PDFs up to ${SOURCE_MAX_BYTES.pdf / 1024 / 1024} MB.`, 'No daily limit: convert as many files as you like.', 'The .pptx opens in PowerPoint, and in apps that open PowerPoint files, such as Google Slides and Keynote.'],
        },
      ]}
      faqs={[
        { q: 'Can I convert a PDF to PowerPoint for free, online, without signing up?', a: `Yes. Converting a PDF to PowerPoint here is free, with no sign-up, no watermark, no daily limit and nothing to install: it works in any modern browser on Windows, Mac, Linux and ChromeOS, for PDFs up to ${PPT_MAX_PAGES} pages and ${PPT_MAX_BYTES / 1024 / 1024} MB. Only the optional AI redesign needs a free account.` },
        { q: 'Is my PDF uploaded anywhere?', a: 'No. The conversion happens in your browser. The file only leaves your device if you choose "Redesign it with AI", which uploads it so the AI can read it.' },
        { q: 'Will the PowerPoint be editable?', a: 'Yes. The text of every page becomes text boxes you can edit in PowerPoint, Google Slides or Keynote, on a background that keeps the page\'s photos, shapes and colours.' },
        { q: 'Why does my converted file look different from the PDF?', a: 'PDFs describe where each letter sits on a page, not paragraphs and layouts, so any converter has to rebuild lines as text boxes, in fonts your computer has. For a clean, designed result, use the AI redesign instead.' },
        { q: 'Does it work with scanned PDFs?', a: 'Yes, choose OCR. It reads the words from each page picture, in English, Spanish, French, German, Portuguese, Italian, Hindi or Arabic, on your device, and turns them into editable text. It is free.' },
      ]}
      related={[{ href: '/free-tools/pdf-editor', label: 'Free PDF editor' }, { href: '/free-tools/pdf-to-presentation', label: 'Free AI PDF to presentation' }, { href: '/free-tools/presentation-outline-generator', label: 'Free presentation outline generator' }, { href: '/templates', label: 'Free presentation templates' }]}
    >
      <PdfToPptTool />
    </ToolShell>
  )
}
