import type { Metadata } from 'next'
import { withShare } from '@/lib/seo'
import { PdfEditorTool } from '@/components/free-tools/pdf-editor/PdfEditorTool'
import { ToolShell } from '@/components/free-tools/ToolShell'

export const metadata: Metadata = withShare({
  title: 'Free PDF Editor — Edit PDF Online, No Sign-up',
  description: 'Edit PDF online free: change and add text, whiteout, highlight, draw, sign, add pictures, and rotate, reorder or delete pages. Your file is not uploaded.',
  alternates: { canonical: '/free-tools/pdf-editor' },
})

export default function Page() {
  return (
    <ToolShell
      path="/free-tools/pdf-editor"
      wide
      title="Free PDF Editor"
      intro="Fix a typo, add a signature, black out a line or reorder pages, right in your browser. Your PDF is not uploaded, there is nothing to install and no account to make."
      steps={[
        { title: 'Open your PDF', text: 'Drop in a contract, form, invoice or report. Up to 60 pages and 30 MB.' },
        { title: 'Edit it', text: 'Click text to change it (on a picture page, the editor finds the text for you), click a picture to move, replace or delete it, add new text, whiteout, highlight, draw, add shapes or pictures, sign, and rotate, move, add or delete pages. Undo anything.' },
        { title: 'Download', text: 'Save the edited PDF. The original pages stay sharp: the text in them is not turned into a picture.' },
      ]}
      faqs={[
        { q: 'Is my PDF uploaded anywhere?', a: 'No. The editor runs entirely in your browser, so your file never leaves your device and nobody else can see it.' },
        { q: 'Can I edit the text that is already in the PDF?', a: 'Yes. Choose "Edit text" and click a line or paragraph of text. The tool covers the original and writes your new text in the same place; a paragraph wraps at its own width and line spacing, and text that would run off the page wraps at the page edge. It never pushes the text around it: if your new text is shorter or longer, the neighbours stay where they are. If the words mix bold, italic and regular (a bold lead-in followed by plain words), those stretches are kept while you edit: typing inside a bold word stays bold, and Bold or Italic on the words you select changes only those. Delete all the words of a block to remove them (the area stays covered); the editor then asks whether the bullet symbol in front of them should go too, in real text and in pictures of pages. A line that is part of the drawing is not text and stays. The old text stays inside the file under the cover, so this is not secure redaction.' },
        { q: 'Is this a secure way to remove private information?', a: 'No. When you edit text or use whiteout, the old text is covered but is still inside the file, and someone could copy it out. Do not use this tool to hide passwords, ID numbers or anything confidential. Use a dedicated redaction tool for that.' },
        { q: 'Can I edit a scanned PDF, or a PDF made of pictures?', a: 'Yes, with a little care. A scan, or a presentation saved as images (such as a PDF exported from SlidesDone), has no text inside the file. Just open it: the editor reads the pages on your device by itself (the page on screen first, the others in the background), outlines the text it finds (lines that belong together, such as a wrapped title or bullet, are one block), and you click a block to change all of it: the new words wrap at the same width and line spacing. Alt-click, or tick "Edit line by line", to change one line. The reading is approximate, so check the words before you download. The first time it downloads about 4 MB (then your browser keeps it) and nothing is uploaded. English is the default; a "Text language" list above the page switches to Spanish, French, German, Portuguese, Italian, Hindi or Arabic (a reading model of 1 to 3 MB is downloaded only when you choose one; Arabic is edited right to left; Hindi and Arabic are read from a larger copy of the page, which takes about twice as long and read slightly more words correctly in our tests). Sideways and tilted lines are read too. Press Cancel to stop the reading everywhere; it also waits while the tab is in the background, and in a long scan only the first pages are read by themselves, the others when you open them. Other languages, or one spot the reader missed: drag a box over the words instead. Either way the old picture stays underneath the cover, and your new words are real text in the saved PDF.' },
        { q: 'Are there limits?', a: 'PDFs up to 30 MB and 60 pages. The saved file is your original document changed in place, so bookmarks, form fields, page labels, document information, named destinations and links stay as they were; what points at a page you deleted is dropped (a bookmark, a link, a form field on that page), the tagged-PDF accessibility structure keeps the tags of the pages that stay and loses those of the deleted ones, and a duplicated page gets its own copy of its comments, links and form fields (a copied field has its own name and always holds the same value as the original). Password-protected PDFs: the editor asks for the password; the saved copy has no password and none of the file\u2019s restrictions (it says so before you download, and Download waits until you confirm). Fields of a fillable form show as boxes you can type in, tick or choose from, with undo, and are written into the file; you can also flatten the form. Empty signature fields are left as they are. A digitally signed PDF cannot stay signed: saving makes a different file, so the saved copy has no signatures (the editor warns you as soon as the file opens, and Download waits until you confirm; the signature fields stay and can be signed again). Scripts inside a PDF are never run, attached files are never opened, and a damaged file (a broken index, or the end of the file missing) is repaired when it can be read at all, otherwise you get a plain message. What the editor still does not keep: the original font file of edited text, and anything a PDF only declares in compressed form that this tool does not recognise (such as unusual 3D or multimedia items).' },
      ]}
      related={[{ href: '/free-tools/pdf-to-jpg', label: 'Free PDF to JPG converter' }, { href: '/free-tools/pdf-to-ppt', label: 'Free PDF to PPT converter' }, { href: '/free-tools/pdf-to-presentation', label: 'Free AI PDF to presentation' }, { href: '/templates', label: 'Free presentation templates' }]}
    >
      <PdfEditorTool />
    </ToolShell>
  )
}
