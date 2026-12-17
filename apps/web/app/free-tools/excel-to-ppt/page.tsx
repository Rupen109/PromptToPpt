import type { Metadata } from 'next'
import { withShare } from '@/lib/seo'
import { exportLine, loadPlanFacts } from '@/lib/plan-facts'
import { ExcelTool } from '@/components/free-tools/ExcelTool'
import { ToolShell } from '@/components/free-tools/ToolShell'

export const metadata: Metadata = withShare({
  title: 'Excel to PPT Converter: Free Charts from Data',
  description: 'Excel to PPT, free: upload an .xlsx or CSV file, see the tables found and the charts they make, with no sign-up. Then build an editable deck from your figures.',
  alternates: { canonical: '/free-tools/excel-to-ppt' },
})

/**
 * Excel to PPT (2026-12-17). The preview is made by code (services/api/src/free-tools/sheet-preview.ts: the workbook reader's tables, the figures rule of the AI
 * data visuals, the chart rule of Edit with AI); the worked example is what the tool returns for that workbook (services/api/src/routes/free-make.test.ts, SALES_XLSX).
 */
export default async function Page() {
  const f = await loadPlanFacts() // what the free plan downloads, from the live plan data (lib/plan-facts.ts)
  return (
    <ToolShell
      path="/free-tools/excel-to-ppt"
      title="Excel to PPT: Turn a Spreadsheet into Slides"
      intro="Excel to PPT, free: upload an Excel workbook or a CSV file and see every table it holds, what each column contains and the chart each table would make, right here with no sign-up. Then turn your figures into a designed, editable presentation."
      highlights={['No sign-up for the preview', 'Charts from your own cells', '.xlsx or .csv up to 10 MB', 'Deleted after 1 hour']}
      stepsTitle="How to convert Excel to PPT in 3 steps"
      steps={[
        { title: 'Upload the workbook', text: 'Drop an .xlsx or .csv file on the box. Every visible sheet is read; hidden sheets are skipped. Up to 10 MB without an account.' },
        { title: 'See tables and charts', text: 'Each table appears with its columns marked as figures, dates or words, its first rows, and a drawing of the chart it would make from its figures.' },
        { title: 'Make slides', text: 'Open the editor with the whole workbook as the source. AI writes the story around the numbers and draws editable charts from your cells.' },
      ]}
      guide={[
        {
          title: 'How do I convert Excel to PPT?',
          paragraphs: [
            'Upload the workbook above. The tool reads each visible sheet as you see it in Excel: dates stay dates, percentages stay percentages and a formula shows its last calculated value. A sheet often holds more than one block of data, such as a summary on top and a detail table below, so blocks separated by an empty row are found as separate tables. A table needs a first row of column names and at least one row of data under it.',
            'For every table the page shows what each column holds. A column is marked as figures only when every filled cell is plainly a number (1,150, $4.2, 12%, (300) for a negative); one cell of words makes it a column of words, so nothing is guessed. A column of years, quarters or months is a time axis rather than figures to add up.',
            'Then it picks the chart each table would make, by the same rule our editor uses when you ask for a chart without naming one: figures over time become a line chart, up to eight percentages that add up to 100% become a doughnut, and anything else becomes columns (sideways bars when the names are long). A row named Total is left out of the chart, because it is not one of the items being compared.',
          ],
        },
        {
          title: 'Worked example: monthly sales and customers by region',
          paragraphs: ['A workbook named sales-2026.xlsx with two sheets gives this preview. Every number in it is a cell from the file.'],
          table: {
            head: ['Sheet and table', 'What the preview shows'],
            rows: [
              ['“Monthly”: Month, Sales, Costs for Jan to Apr', 'Month is a time axis; Sales and Costs are figures. A line chart of Sales (120, 135, 160, 152) and Costs (80, 82, 90, 88) by month.'],
              ['“Regions”: Region, Customers, with a Total row', 'A column chart of Customers for North (410), South (260) and East (330). The Total row (1,000) is not drawn as a fourth bar.'],
            ],
          },
        },
        {
          title: 'Can I convert Excel to PowerPoint for free?',
          paragraphs: [
            `The preview on this page is free, with no account. Building the full deck needs a free sign-up and uses the free plan’s monthly credits. On the free plan you can make and edit the deck in your browser. ${exportLine(f)}`,
            'Doing it by hand means copying each chart from Excel, pasting it into PowerPoint, fixing its size and fonts, and writing a slide title that says what the chart shows. A pasted chart also keeps Excel’s colours and fonts rather than your slides’ design. Here each chart is drawn fresh in the slide design from the figures, stays editable in the editor, and gets a title that states the finding.',
          ],
        },
        {
          title: 'Who uses Excel to PPT',
          points: [
            'Analysts and managers turning a monthly report or a KPI sheet into a review deck.',
            'Founders putting traction numbers from a spreadsheet into an investor update.',
            'Students and researchers presenting survey results or lab measurements.',
            'Sales teams showing pipeline or regional results exported from a CRM as CSV.',
          ],
        },
        {
          title: 'Tips for the best result',
          points: [
            'Give every column a short name in the first row (“Revenue ($m)” rather than leaving it blank). The name, and a unit in brackets, become the chart’s labels.',
            'Leave an empty row between two tables on the same sheet, so they are read as two tables.',
            'Keep one kind of value per column. A note like “about 40” inside a column of numbers makes the whole column words, so it is not charted.',
            'Hide the sheets you do not want presented: hidden sheets are not read.',
          ],
        },
        {
          title: 'Limits, said plainly',
          points: [
            'Excel .xlsx and .xlsm, and CSV or TSV files, up to 10 MB without an account (15 MB signed in). Old .xls, .xlsb, Numbers and OpenDocument sheets must be saved as .xlsx or CSV first.',
            'Up to 5,000 rows and 60 columns per sheet are read. The preview shows the first 6 tables and up to 12 items per chart; the deck can use the rest.',
            'Charts and pictures already inside the workbook are not copied; the figures they were drawn from are.',
            'The file is kept for one hour so the editor can use it, then deleted if you do not continue. It is never used to train AI models.',
          ],
        },
      ]}
      checkedOn="17 December 2026"
      faqs={[
        { q: 'How do I turn an Excel spreadsheet into a PowerPoint presentation?', a: 'Upload the .xlsx or .csv here, check the tables and charts the preview finds, then press Make slides. The editor builds a designed deck with charts drawn from your cells.' },
        { q: 'Is the Excel to PPT converter free?', a: `Yes. The preview of tables and charts is free with no sign-up. Building the deck uses the free plan’s credits after a free sign-up. ${exportLine(f)}` },
        { q: 'Will my numbers be changed or rounded?', a: 'No. Figures are read from the cells as Excel shows them, and the charts use those exact values. Nothing is estimated from a picture of a chart.' },
        { q: 'Does it work with several sheets?', a: 'Yes. Every visible sheet is read, and a sheet with two blocks of data separated by an empty row gives two tables. Hidden sheets are skipped.' },
        { q: 'Which charts can it make?', a: 'The preview picks a line chart for figures over time, a doughnut for shares of 100%, and column or bar charts for comparisons. In the editor you can change any chart to another type.' },
        { q: 'Can I use a CSV file or Google Sheets?', a: 'Yes. Upload a CSV directly. From Google Sheets choose File, Download, Microsoft Excel (.xlsx) or Comma-separated values (.csv).' },
        { q: 'Is my spreadsheet stored?', a: 'It is kept for one hour so the editor can use it, then removed if you do not continue. It is never used to train AI models.' },
      ]}
      related={[
        { href: '/free-tools/word-to-ppt', label: 'Word to PPT' },
        { href: '/free-tools/pdf-to-presentation', label: 'PDF to PPT with AI' },
        { href: '/free-tools/text-to-ppt', label: 'Text to PPT' },
        { href: '/free-templates/report-presentation-templates', label: 'Free report and analytics templates' },
      ]}
    >
      <ExcelTool />
    </ToolShell>
  )
}
