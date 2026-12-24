import { strToU8, zipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { formatDate, formatNumber } from './cell-format.ts'
import { LIST_LIMITS, listOf, readLists } from './list.ts'

describe('a number as the cell shows it', () => {
  it.each([
    [1200000, '#,##0', '1,200,000'], [1200000, '#,##,##0', '12,00,000'], [1234.5, '#,##0.00', '1,234.50'], [0.256, '0%', '26%'], [0.256, '0.0%', '25.6%'],
    [1200, '"$"#,##0', '$1,200'], [1200, '[$₹-4009] #,##0', '₹ 1,200'], [1200, '[$€-2] #,##0.00', '€ 1,200.00'], [1200, '#,##0 "kr"', '1,200 kr'], [1200, '#,##0\\ [$USD]', '1,200 USD'],
    [1200000, '[>=10000000]##\\,##\\,##\\,##0;[>=100000]##\\,##\\,##0;##,##0', '12,00,000'], [25000000, '[>=10000000]##\\,##\\,##\\,##0;[>=100000]##\\,##\\,##0;##,##0', '2,50,00,000'], [950, '[>=10000000]##\\,##\\,##\\,##0;[>=100000]##\\,##\\,##0;##,##0', '950'],
    [-50, '#,##0;(#,##0)', '(50)'], [-50, '#,##0;[Red]-#,##0', '-50'], [-50, '0.0', '-50.0'], [0, '#,##0;-#,##0;"-"', '-'], [-0.001, '0', '0'],
    [1200, '_("$"* #,##0_);_("$"* (#,##0);_("$"* "-"_);_(@_)', '$1,200'], [7, '000', '007'], [2.5, '0.0#', '2.5'], [2500000, '#,##0,,"M"', '3M'], [2500000, '0.0,,"M"', '2.5M'],
  ])('%s in %s is %s', (n, code, want) => { expect(formatNumber(n, code)).toBe(want) })
  it.each(['0.00E+00', '# ?/?', 'General'])('%s is not guessed', (code) => { expect(formatNumber(1200, code)).toBeNull() })
  it('dates', () => {
    const d = new Date('2026-03-05T00:00:00Z')
    expect(['dd/mm/yyyy', 'd mmm yyyy', 'mmmm d, yyyy', 'dddd', '[$-409]d-mmm-yy;@', 'yyyy-mm-dd'].map((c) => formatDate(d, c))).toEqual(['05/03/2026', '5 Mar 2026', 'March 5, 2026', 'Thursday', '5-Mar-26', '2026-03-05'])
    expect(formatDate(d, 'dd/mm/yyyy hh:mm')).toBeNull()
  })
})

describe('a sheet as a list', () => {
  it('skips a title above the header, empty rows and empty columns; every column has its own name', () => {
    expect(listOf('S', [['Customers 2026'], [], ['Name', '', 'Name', '', ''], ['Acme', '', 'A', 'x', ''], [], ['Beta', '', '', '', '']])).toEqual({ name: 'S', columns: ['Name', 'Name (2)', 'Column D'], rows: [['Acme', 'A', 'x'], ['Beta', '', '']], more: 0 })
  })
  it('a list of one column is a list; a header alone is not', () => {
    expect(listOf('S', [['Company'], ['Acme'], ['Beta']])).toMatchObject({ columns: ['Company'], rows: [['Acme'], ['Beta']] })
    expect(listOf('S', [['Company', 'City']])).toBeNull()
  })
  it('long cells are kept whole, and rows beyond the limit are counted', () => {
    const l = listOf('S', [['A', 'B'], ...Array.from({ length: LIST_LIMITS.rows + 5 }, () => ['x', 'y'.repeat(600)])])!
    expect(l.rows).toHaveLength(LIST_LIMITS.rows); expect(l.more).toBe(5); expect(l.rows[0]![1]).toHaveLength(600)
  })
})

const xlsx = (sheets: string[], xfs: string, fmts = '') => zipSync({
  'xl/workbook.xml': strToU8(`<workbook><sheets>${sheets.map((_, i) => `<sheet name="S${i + 1}" r:id="r${i + 1}"/>`).join('')}</sheets></workbook>`),
  'xl/_rels/workbook.xml.rels': strToU8(`<Relationships>${sheets.map((_, i) => `<Relationship Id="r${i + 1}" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}</Relationships>`),
  'xl/styles.xml': strToU8(`<styleSheet><numFmts>${fmts}</numFmts><cellXfs>${xfs}</cellXfs></styleSheet>`),
  ...Object.fromEntries(sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, strToU8(`<worksheet><sheetData>${s}</sheetData></worksheet>`)])),
})
describe('files', () => {
  const t = (r: string, s: string) => `<c r="${r}" t="inlineStr"><is><t>${s}</t></is></c>`
  it('an Excel file: prices and dates as the person sees them, one list per sheet that has one', () => {
    const bytes = xlsx([`<row r="1">${t('A1', 'Company')}${t('B1', 'Price')}${t('C1', 'Start')}</row><row r="2">${t('A2', 'Tata &amp; Sons')}<c r="B2" s="1"><v>1200000</v></c><c r="C2" s="2"><v>46096</v></c></row>`, `<row r="1">${t('A1', 'note')}</row>`],
      '<xf numFmtId="0"/><xf numFmtId="170"/><xf numFmtId="14"/>', '<numFmt numFmtId="170" formatCode="[$₹-4009]#,##,##0"/>')
    expect(readLists(bytes, 'c.xlsx')).toEqual([{ name: 'S1', columns: ['Company', 'Price', 'Start'], rows: [['Tata & Sons', '₹12,00,000', '15 Mar 2026']], more: 0 }])
  })
  it('a CSV file with semicolons, quotes and line breaks', () => {
    expect(readLists(strToU8('Company;Note\n"Acme; Inc";"two\nlines"\n'), 'c.csv')).toEqual([{ name: 'c', columns: ['Company', 'Note'], rows: [['Acme; Inc', 'two lines']], more: 0 }])
  })
  it('anything else is refused in plain words', () => {
    expect(() => readLists(strToU8('hello'), 'a.pdf')).toThrow(/Excel file/)
    expect(() => readLists(new Uint8Array(), 'a.csv')).toThrow(/empty/)
    expect(() => readLists(zipSync({ 'word/document.xml': strToU8('<x/>') }), 'a.xlsx')).toThrow(/Excel file/)
    expect(() => readLists(strToU8('Company,City\n'), 'a.csv')).toThrow(/No list was found/)
  })
})
