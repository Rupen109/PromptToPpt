import type { Metadata } from 'next'
import { withShare } from '@/lib/seo'
import { exportLine, loadPlanFacts } from '@/lib/plan-facts'
import { ToolShell } from '@/components/free-tools/ToolShell'
import { WordTool } from '@/components/free-tools/WordTool'

export const metadata: Metadata = withShare({
  title: 'Word to PPT Converter: Free DOCX to Slides',
  description: 'Word to PPT, free: upload a .docx and see the slide outline its own headings make, with no sign-up. Then turn it into a designed, editable presentation.',
  alternates: { canonical: '/free-tools/word-to-ppt' },
})

/**
 * Word to PPT (2026-12-17). The outline is made by code from the document's own headings (services/api/src/free-tools/outline-from.ts), so the preview costs no AI;
 * the worked example below is what the tool really returns for that document (services/api/src/routes/free-make.test.ts, CLINIC_DOCX).
 */
export default async function Page() {
  const f = await loadPlanFacts() // what the free plan downloads, from the live plan data (lib/plan-facts.ts)
  return (
    <ToolShell
      path="/free-tools/word-to-ppt"
      title="Word to PPT: Turn a Word Document into Slides"
      intro="Word to PPT, free: upload a Word document (.docx) and see the slide outline its own headings make, right here and with no sign-up. Then let AI turn it into a designed presentation you can edit."
      highlights={['No sign-up for the outline', 'Your own words, no AI on the preview', '.docx up to 10 MB', 'Deleted after 1 hour']}
      stepsTitle="How to convert Word to PPT in 3 steps"
      steps={[
        { title: 'Upload your .docx', text: 'Drop a Word document on the box or click to choose one. Up to 10 MB, no account needed.' },
        { title: 'Check the outline', text: 'Each Heading 1 becomes a slide, and its list or first sentences become the points. Edit titles, points and order on the page, or copy and download it.' },
        { title: 'Make slides', text: 'One click opens the editor with your outline and the whole document. AI writes each slide from your text and tables, in a design you choose.' },
      ]}
      guide={[
        {
          title: 'How do I convert Word to PPT?',
          paragraphs: [
            'Upload the .docx above. The tool reads the document the way Word stores it: the headings you styled as Heading 1 and Heading 2, numbered and bulleted lists, tables, text boxes and footnotes. It leaves out comments, deleted tracked changes, hidden text and the page header and footer, because they are not part of what you want to present.',
            'From that it builds a slide outline with no AI at all. Every top-level section becomes one slide with the section heading as its title. If a section has a list, the list items become the points; if it has only paragraphs, the first sentence of each paragraph becomes a point. Sub-headings (Heading 2 or 3 under a Heading 1) become points of their slide, so a long report does not turn into fifty thin slides. A slide gets at most five points and the outline shows at most 14 slides.',
            'When the outline looks right, press Make slides. The editor opens with the outline and the full document attached as a source, and AI writes each slide from your own text, keeping your names and numbers. Tables in the document stay tables in the source, so a slide can show them as a table or a chart.',
          ],
        },
        {
          title: 'Worked example: a short clinic report',
          paragraphs: ['A two-page Word report with a Title line, four Heading 1 sections, one bulleted list and one table gives this outline. Nothing was rewritten: every point is a line or a first sentence from the document.'],
          table: {
            head: ['In the Word document', 'In the outline'],
            rows: [
              ['Title style: “Harbour Clinic Annual Report”', 'The deck title'],
              ['Heading 1 “Background” and a paragraph', 'Slide 1 “Background”: “The clinic opened in 2019 and serves three villages.”'],
              ['Heading 1 “What changed this year” and a 3-item list', 'Slide 2 with the three list items as its points'],
              ['Heading 1 “Patients by month” and a table (Month, Patients)', 'Slide 3 with the table’s first rows as points (“January — 410”); the whole table goes to the editor, ready for a chart'],
              ['Heading 1 “Next year” and two short paragraphs', 'Slide 4: “Add a pharmacy.” and “Hire a nurse for home visits.”'],
            ],
          },
        },
        {
          title: 'Can I convert Word to PowerPoint for free?',
          paragraphs: [
            `The outline on this page is free, with no account and no limit on how often you look at it beyond a fair-use cap per visitor. Making the full designed deck asks you to sign up free; it then uses the monthly credits of the free plan. On the free plan you can make and edit the deck in your browser. ${exportLine(f)}`,
            'If you only need the words moved across and no design, Word can do part of it: in PowerPoint, New Slide, Slides from Outline reads Word’s heading styles into plain slides. That gives you empty white slides with your headings; this tool gives you a checked outline first and then a designed deck written from the whole document.',
          ],
        },
        {
          title: 'Who uses Word to PPT',
          points: [
            'Students turning a report, an essay or project notes into a class presentation.',
            'Teachers making lesson slides from a worksheet or a scheme of work.',
            'Teams presenting a proposal, a policy or a monthly report that was written in Word first.',
            'Anyone with a document full of headings who wants the slide order decided before the design.',
          ],
        },
        {
          title: 'Tips for the best result',
          points: [
            'Use Word’s heading styles (Home, Styles, Heading 1) for the parts you want as slides. Bold text that only looks like a heading is read as a paragraph.',
            'Keep one idea per section. A section with ten pages becomes one slide in the outline; split it with Heading 1s, or let the editor add slides.',
            'Put figures in a real Word table rather than in a picture of a table, so they reach the slides as numbers you can chart.',
            'Edit the outline before you press Make slides: rename a slide, delete one, or move it. The deck follows the outline as it is.',
          ],
        },
        {
          title: 'Limits, said plainly',
          points: [
            'Word .docx and .docm files up to 10 MB without an account (15 MB when signed in). Old .doc files, .rtf, .odt and Pages files must be saved as .docx first.',
            'Pictures inside the document are not read; the text and tables are. A document that is only scanned pages has no text to read.',
            'Password-protected files cannot be opened: remove the password in Word, save, and upload again.',
            'The document is kept for one hour so the editor can use it, then deleted if you do not continue. It is never used to train AI models.',
          ],
        },
      ]}
      checkedOn="17 December 2026"
      faqs={[
        { q: 'How do I convert a Word document to a PowerPoint presentation?', a: 'Upload the .docx on this page, check the outline made from its headings, then press Make slides. The editor builds a designed deck from the outline and the whole document.' },
        { q: 'Is the Word to PPT converter free?', a: `Yes. The outline is free with no sign-up. Making the designed deck uses the free plan’s credits after a free sign-up. ${exportLine(f)}` },
        { q: 'Does it keep my formatting?', a: 'It keeps the structure, not the look: headings become slide titles, lists become points and tables stay tables. Fonts, colours and page layout come from the slide design you pick instead.' },
        { q: 'What happens to tables in my Word file?', a: 'Each real Word table is kept with its rows and columns and goes to the editor with the document, so a slide can show it as a table or turn its numbers into a chart.' },
        { q: 'Can I convert a DOC, RTF or Google Docs file?', a: 'Save it as .docx first. In Google Docs choose File, Download, Microsoft Word (.docx); in Word choose File, Save as, Word Document.' },
        { q: 'How long can the document be?', a: 'Up to 10 MB without an account. The outline shows up to 14 slides; when the document has more sections, the page says how many more, and the deck can still use the whole document.' },
        { q: 'Is my document kept or used for AI training?', a: 'It is kept for one hour so the editor can use it, then removed if you do not continue. It is never used to train AI models.' },
      ]}
      related={[
        { href: '/free-tools/pdf-to-presentation', label: 'PDF to PPT with AI' },
        { href: '/free-tools/text-to-ppt', label: 'Text to PPT' },
        { href: '/free-tools/excel-to-ppt', label: 'Excel to PPT' },
        { href: '/free-tools/presentation-outline-generator', label: 'Outline generator' },
        { href: '/free-templates/report-presentation-templates', label: 'Free report templates' },
      ]}
    >
      <WordTool />
    </ToolShell>
  )
}
