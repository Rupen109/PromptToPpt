import type { Metadata } from 'next'
import { withShare } from '@/lib/seo'
import { PdfTool } from '@/components/free-tools/PdfTool'
import { ToolShell } from '@/components/free-tools/ToolShell'

export const metadata: Metadata = withShare({
  // "PDF to PPT with AI" is the search (KEYWORDS.md §3) and the real difference from a page-by-page converter; the address stays
  title: 'PDF to PPT with AI: Free PDF to Presentation',
  description: 'PDF to PPT with AI: turn any PDF into a presentation. Get a summary and a slide-by-slide outline in seconds, then open a designed, editable deck. Free.',
  alternates: { canonical: '/free-tools/pdf-to-presentation' },
})

export default function Page() {
  return (
    <ToolShell
      path="/free-tools/pdf-to-presentation"
      title="PDF to PPT with AI: Turn a PDF into a Presentation"
      intro="Upload a report, paper or plan. AI reads it, pulls out what matters and lays it out as slides you can edit and present."
      steps={[
        { title: 'Upload your PDF', text: 'Reports, research papers, business plans or course notes. Text PDFs up to 5 MB.' },
        { title: 'Choose the result', text: 'A professional presentation, a summary in slides, an executive briefing, an academic talk or a business deck.' },
        { title: 'Open it in the editor', text: 'Get the summary and slide outline instantly, then make a designed, editable deck from the same document.' },
      ]}
      guide={[
        { title: 'What you get', points: ['A title and a summary of up to 120 words.', 'Four to seven key points, one sentence each.', 'A slide-by-slide outline of 6 to 10 slides, each with a title that states its point and three short points.', 'The outline can be edited, copied or downloaded, and opened in the editor as a designed, editable deck.'] },
        { title: 'Choose the result', paragraphs: ['The result type decides how the document is cut into a talk.'], table: { head: ['Result', 'What it does'], rows: [['Professional presentation', 'A clear, well-structured presentation that follows the document'], ['Summary in slides', 'A faithful short walk-through of the main parts'], ['Executive briefing', 'Conclusions, evidence and decisions needed, for busy decision-makers'], ['Academic talk', 'Research question, method, findings, limitations and conclusion'], ['Business deck', 'Situation, opportunity, plan, the numbers that appear in the document, and next steps']] } },
        { title: 'Convert or rebuild?', paragraphs: ['This tool rebuilds the document as a short talk: it picks what matters, puts it in order and drops the rest. If you want every page kept exactly as it looks, as editable slides, use the free PDF to PPT converter instead. Choose this tool when you will talk over the slides, and the converter when people will read them.'] },
        { title: 'How much of a long PDF is read', paragraphs: ['The AI reads the first 30,000 characters of the document\'s text, so the outline reflects the start of a very long report. To cover a later part, split the PDF first and use that part.'] },
        { title: 'What happens to your file', points: ['The PDF is read for your request, and kept for an hour so you can continue to the editor without uploading it again. After that it is removed.', 'It must contain real text: a PDF that is only pictures of pages is not supported here. Run it through the converter with OCR first.', 'The facts in the outline come from your document. The AI is told to use only what the document says.'] },
      ]}
      checkedOn="10 December 2026"
      faqs={[
        { q: 'Is this a plain PDF to PowerPoint converter?', a: 'No. It reads your document, understands it and restructures it into slides, which usually gives a much better presentation than copying pages into slides.' },
        { q: 'Is it free?', a: 'Yes, no sign-up needed to get your summary and outline. There is a daily limit per visitor. Making the full designed deck uses the free plan credits.' },
        { q: 'What happens to my PDF?', a: 'It is read for this request and removed within an hour if you do not continue. We do not train models on it.' },
        { q: 'Which PDFs work best?', a: 'PDFs with selectable text. Scanned image-only PDFs are not supported yet.' },
        { q: 'How big can the PDF be?', a: 'Text PDFs up to 5 MB without an account. Only the first 30,000 characters of the text are read, so split a very long document first.' },
        { q: 'Does it keep the original layout?', a: 'No. It rebuilds the content as a short presentation. To keep every page as it looks, use the free PDF to PPT converter.' },
        { q: 'Can I change the outline before making the deck?', a: 'Yes. Edit the titles and points, change their order, then continue to the editor.' },
      ]}
      related={[{ href: '/free-tools/pdf-to-ppt', label: 'Free PDF to PPT converter' }, { href: '/free-tools/script-to-slides', label: 'Text to PPT' }, { href: '/ai-ppt-maker', label: 'Free AI PPT maker' }, { href: '/templates', label: 'Free presentation templates' }]}
    >
      <PdfTool />
    </ToolShell>
  )
}
