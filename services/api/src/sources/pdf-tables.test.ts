import { describe, expect, it } from 'vitest'
import { fromPdf } from './extract.ts'
import { isFigure, tablesFromItems, type PdfItem } from './pdf-tables.ts'

/** a one-page PDF with text placed at exact positions (a real file, so pdf.js reads it the way it reads any other) */
function makePdf(texts: { x: number; y: number; t: string }[]): Uint8Array {
  const body = texts.map((q) => `BT /F1 10 Tf 1 0 0 1 ${q.x} ${q.y} Tm (${q.t.replace(/[()\\]/g, '\\$&')}) Tj ET`).join('\n')
  const objs = [
    '<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    '<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',
    `<</Length ${body.length}>>\nstream\n${body}\nendstream`, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>',
  ]
  let out = '%PDF-1.4\n'; const off: number[] = []
  objs.forEach((o, i) => { off.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n` })
  const xref = out.length
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${off.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size ${objs.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`
  return new TextEncoder().encode(out)
}
const item = (x: number, y: number, str: string, w = str.length * 5): PdfItem => ({ str, x, y, w, h: 10 })
const row = (y: number, cells: string[], xs = [60, 300, 400, 500]) => cells.map((c, k) => item(xs[k]!, y, c))

describe('tables of figures in a PDF, from where the words sit', () => {
  const table = [row(600, ['Line item', 'FY2024', 'FY2025', 'Change']), row(586, ['Revenue', '1,200.50', '1,350.25', '12.5%']), row(572, ['Operating profit', '230.00', '310.75', '35.1%']), row(558, ['Net profit', '(45.20)', '120.00', '—']), row(544, ['Total assets', '9,000', '9,800', '8.9%'])].flat()
  it('finds a table of figures: header, every row, every cell exactly as printed; the line above it is its title', () => {
    const t = tablesFromItems([item(60, 625, 'Consolidated results (₹ crore)', 160), ...table, item(60, 500, 'Notes: figures are audited and in line with the standards of the year.', 300)], 7)
    expect(t).toHaveLength(1)
    expect(t[0]).toEqual({ locator: 'p. 7 — table 1', title: 'Consolidated results (₹ crore)', header: ['Line item', 'FY2024', 'FY2025', 'Change'], rows: [['Revenue', '1,200.50', '1,350.25', '12.5%'], ['Operating profit', '230.00', '310.75', '35.1%'], ['Net profit', '(45.20)', '120.00', '—'], ['Total assets', '9,000', '9,800', '8.9%']] })
  })
  it('does not take what is not a table of figures: prose in two columns, a list of captions, a table of words', () => {
    const prose = [0, 1, 2, 3].flatMap((k) => row(600 - 14 * k, ['This is a sentence of body text that runs across', 'and this is the second column of the page text here'], [60, 320]))
    expect(tablesFromItems(prose, 1)).toEqual([])
    const words = [['Plan', 'Feature'], ['Pro', 'Export'], ['Gold', 'Brand kit'], ['Premium', 'Everything']].flatMap((c, k) => row(600 - 14 * k, c, [60, 200]))
    expect(tablesFromItems(words, 1)).toEqual([])
    expect(tablesFromItems(row(600, ['Only', 'one', 'line']), 1)).toEqual([]) // (a table is at least a header and two rows)
  })
  it('a row that is missing a cell keeps its place; a cell between the columns means it is not a table', () => {
    const gap = [...table.slice(0, 8), ...row(572, ['Operating profit', '230.00', '', '35.1%']).filter((c) => c.str), ...table.slice(12)]
    const t = tablesFromItems(gap, 1)
    expect(t[0]?.rows[1]).toEqual(['Operating profit', '230.00', '', '35.1%'])
    const stray = [...table, item(250, 544, '7,777', 30)]
    expect(tablesFromItems(stray, 1)).toEqual([])
  })
  it('what counts as a figure', () => {
    for (const s of ['1,200.50', '(45.20)', '12.5%', '₹ 9,000', '$3.4m', '—', '-5']) expect(isFigure(s), s).toBe(true)
    for (const s of ['Revenue', 'FY2025 results', 'Q1 and Q2']) expect(isFigure(s), s).toBe(false)
  })
  it('a real PDF file: its tables are kept as rows and columns beside the page text', async () => {
    const lines = [{ x: 60, y: 700, t: 'Annual summary' }, ...[['Item', '2024', '2025'], ['Revenue', '1,200', '1,350'], ['Profit', '230', '310'], ['Assets', '9,000', '9,800']].flatMap((c, k) => c.map((t, i) => ({ x: [60, 300, 420][i]!, y: 650 - 16 * k, t })))]
    const ex = await fromPdf(makePdf(lines), 'summary.pdf')
    expect(ex.parts[0]!.text).toContain('Revenue')
    expect(ex.coverage).toEqual({ total: 1, read: 1, truncated: false })
    expect(ex.tables).toEqual([{ locator: 'p. 1 — table 1', title: 'Annual summary', header: ['Item', '2024', '2025'], rows: [['Revenue', '1,200', '1,350'], ['Profit', '230', '310'], ['Assets', '9,000', '9,800']] }])
  })
  it('a PDF with no table is read exactly as before (text only, no tables key)', async () => {
    const ex = await fromPdf(makePdf([{ x: 60, y: 700, t: 'Just a paragraph of text with no table at all in it.' }]), 'plain.pdf')
    expect(ex.tables).toBeUndefined()
    expect(ex.parts[0]!.text).toContain('paragraph')
  })
})
