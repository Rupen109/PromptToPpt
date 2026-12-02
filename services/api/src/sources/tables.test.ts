import { strToU8, zipSync } from 'fflate'
import { eq } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { describe, expect, it } from 'vitest'
import { cellValue, parseFigure, profileColumns } from '@prompttoppt/validation'
import { app } from '../app.ts'
import { db } from '../db/index.ts'
import { sourceChunk, sourceDocument, sourceTable, user } from '../db/schema.ts'
import { fromCsv } from './csv.ts'
import { fromDocx } from './docx.ts'
import { chunkText, fromHtml, fromPptx } from './extract.ts'
import { rebuildTables } from './source-tables.ts'
import { tablesFromPipes } from './tables.ts'
import { fromXlsx } from './xlsx.ts'

/** Tables kept as tables (docs/AI_DATA_VISUALS.md, stage D2): figures read exactly, columns told apart, every kind of file, and older sources rebuilt from their text. */
const enc = (s: string) => strToU8(s)
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

describe('reading a figure from a cell (one rule everywhere)', () => {
  it('plain figures, currencies, percentages, accounting negatives, units; the value is never scaled', () => {
    expect(parseFigure('1,150')).toEqual({ value: 1150 })
    expect(parseFigure('$1,150.50')).toEqual({ value: 1150.5, unit: 'USD' })
    expect(parseFigure('(1,200)')).toEqual({ value: -1200 })
    expect(parseFigure('−5')).toEqual({ value: -5 })
    expect(parseFigure('12%')).toEqual({ value: 12, unit: '%' })
    expect(parseFigure('3.5 bn')).toEqual({ value: 3.5, unit: 'bn' })
    expect(parseFigure('€3.5bn')).toEqual({ value: 3.5, unit: 'EUR bn' })
    expect(parseFigure('₹ 4,500')).toEqual({ value: 4500, unit: 'INR' })
    expect(parseFigure('120 people')).toEqual({ value: 120, unit: 'people' })
    expect(parseFigure('2,500 USD')).toEqual({ value: 2500, unit: 'USD' })
  })
  it('an approximate figure (~, ≈) is still the figure', () => {
    expect(parseFigure('~₹130 crores')).toEqual({ value: 130, unit: 'INR crores' })
    expect(parseFigure('≈ 25%')).toEqual({ value: 25, unit: '%' })
  })
  it('anything ambiguous is NOT a figure (never guessed): a decimal comma, ranges, words around it, quarter names', () => {
    for (const t of ['12,5', '40-50', 'about 40', 'Q1', '', 'n/a', '1,23,456', 'Revenue', '5 to 6', '12.5.3']) expect(parseFigure(t), t).toBeNull()
  })
  it('columns: years and quarters are a time axis, figures with one unit are numbers, one word in a figure column makes it text; the unit comes from the header first', () => {
    const cols = profileColumns(['Year', 'Revenue ($m)', 'Growth %', 'Region', 'Note', 'Units'], [
      ['2022', '100', '5%', 'North', 'launch', '1,200'],
      ['2023', '150', '8%', 'South', '12', '-'],
      ['2024', '220', '9.5%', 'East', 'big year', '1,900'],
    ])
    expect(cols).toEqual([
      { name: 'Year', kind: 'date' },
      { name: 'Revenue ($m)', kind: 'number', unit: 'USD m' },
      { name: 'Growth %', kind: 'number', unit: '%' },
      { name: 'Region', kind: 'text' },
      { name: 'Note', kind: 'text' },
      { name: 'Units', kind: 'number' },
    ])
    expect(profileColumns(['Quarter', 'Sales'], [['Q1 2024', '10'], ['Q2 2024', '12']])[0]!.kind).toBe('date')
    expect(profileColumns(['Store', 'Opened'], [['A', '2019'], ['B', '2021']])[1]!.kind).toBe('number') // years in a column not named for time, not first: figures
  })
  it('a cell becomes a dataset value: a gap stays a gap (null), never 0', () => {
    expect(cellValue('-', { kind: 'number' })).toBeNull()
    expect(cellValue('n/a', { kind: 'number' })).toBeNull()
    expect(cellValue('$1,200', { kind: 'number' })).toBe(1200)
    expect(cellValue('North', { kind: 'text' })).toBe('North')
  })
})

// ─── Excel: blocks on a sheet, a title row above a table ───────────────────────────────────────
const row = (n: number, cells: string) => `<row r="${n}">${cells}</row>`
const cs = (ref: string, idx: number) => `<c r="${ref}" t="s"><v>${idx}</v></c>`
const cn = (ref: string, v: number, s = 0) => `<c r="${ref}" s="${s}"><v>${v}</v></c>`
function xlsx(sheets: { name: string; rows: string[] }[], shared: string[]) {
  const files: Record<string, Uint8Array> = {
    '[Content_Types].xml': enc('<Types/>'),
    'xl/workbook.xml': enc(`<workbook><sheets>${sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`),
    'xl/_rels/workbook.xml.rels': enc(`<Relationships>${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}</Relationships>`),
    'xl/sharedStrings.xml': enc(`<sst>${shared.map((t) => `<si><t xml:space="preserve">${esc(t)}</t></si>`).join('')}</sst>`),
    'xl/styles.xml': enc('<styleSheet><cellXfs><xf numFmtId="0"/><xf numFmtId="14"/><xf numFmtId="9"/></cellXfs></styleSheet>'),
  }
  sheets.forEach((s, i) => { files[`xl/worksheets/sheet${i + 1}.xml`] = enc(`<worksheet><sheetData>${s.rows.join('')}</sheetData></worksheet>`) })
  return zipSync(files)
}
const SHARED = ['Annual report 2024', 'Region', 'Revenue', 'Share', 'North', 'South', 'East', 'Month', 'Jan', 'Feb', 'Costs']
const BOOK = () => xlsx([
  { name: 'Summary', rows: [
    row(1, cs('A1', 0)), // a title line above the table
    row(2, cs('A2', 1) + cs('B2', 2) + cs('C2', 3)),
    row(3, cs('A3', 4) + cn('B3', 120) + cn('C3', 0.4, 2)),
    row(4, cs('A4', 5) + cn('B4', 95) + cn('C4', 0.35, 2)),
    row(5, cs('A5', 6) + cn('C5', 0.25, 2)), // East has no revenue figure
    // an empty row, then a second block on the same sheet
    row(7, cs('A7', 7) + cs('B7', 10)),
    row(8, cs('A8', 8) + cn('B8', 30)),
    row(9, cs('A9', 9) + cn('B9', 32)),
  ] },
], SHARED)

describe('spreadsheets keep their tables', () => {
  it('each block on a sheet is its own table, with the sheet\'s own row numbers; a title line above is not taken as the header; percentages and gaps come through', () => {
    const ex = fromXlsx(BOOK(), 'report.xlsx')
    expect(ex.tables!.map((t) => t.locator)).toEqual(['Summary (rows 2–5)', 'Summary (rows 7–9)'])
    const [a, b] = ex.tables!
    expect(a!.header).toEqual(['Region', 'Revenue', 'Share'])
    expect(a!.rows).toEqual([['North', '120', '40%'], ['South', '95', '35%'], ['East', '', '25%']])
    expect(profileColumns(a!.header, a!.rows)).toEqual([{ name: 'Region', kind: 'text' }, { name: 'Revenue', kind: 'number' }, { name: 'Share', kind: 'number', unit: '%' }])
    expect(cellValue(a!.rows[2]![1]!, { kind: 'number' })).toBeNull() // East's missing revenue stays missing
    expect(b!.header).toEqual(['Month', 'Costs'])
  })
  it('a CSV is one table; a "-" is a gap', () => {
    const ex = fromCsv(enc('Company,Revenue,Growth\nAcme,120,12%\nBeta,-,8%\n'), 'peers.csv')
    expect(ex.tables).toEqual([{ locator: 'peers (rows 1–3)', title: 'peers', header: ['Company', 'Revenue', 'Growth'], rows: [['Acme', '120', '12%'], ['Beta', '-', '8%']] }])
  })
  it('an OLD spreadsheet source (saved before tables were kept) gets its table back from its kept text: exact cell for cell for a sheet holding one table', () => {
    const big = fromCsv(enc(['Day,Visits', ...Array.from({ length: 400 }, (_, i) => `${i + 1},${(i * 37) % 1000}`)].join('\n')), 'visits.csv')
    const back = rebuildTables('csv', chunkText(big.parts))
    expect(back).toHaveLength(1)
    expect(back[0]!.header).toEqual(big.tables![0]!.header)
    expect(back[0]!.rows).toEqual(big.tables![0]!.rows) // 400 rows over many text pieces (header repeated on each) come back as one table, in order
    // a sheet with two blocks: the old text cut empty cells off the end of each row, so where one block ends and the next starts cannot be told; the first block's rows are
    // still exact (the second block comes back joined under it: reading the file again keeps them apart)
    const ex = fromXlsx(BOOK(), 'report.xlsx')
    const rebuilt = rebuildTables('xlsx', chunkText(ex.parts))
    expect(rebuilt[0]!.header).toEqual(['Region', 'Revenue', 'Share'])
    expect(rebuilt[0]!.rows.slice(0, 3)).toEqual(ex.tables![0]!.rows)
  })
})

describe('Word, PowerPoint, web pages and pictures keep their tables', () => {
  it('Word: a table under a heading is located by that section', () => {
    const p = (t: string, style?: string) => `<w:p>${style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : ''}<w:r><w:t>${esc(t)}</w:t></w:r></w:p>`
    const tbl = (rows: string[][]) => `<w:tbl>${rows.map((r) => `<w:tr>${r.map((c) => `<w:tc>${p(c)}</w:tc>`).join('')}</w:tr>`).join('')}</w:tbl>`
    const styles = '<w:styles><w:style w:styleId="Heading1"><w:name w:val="heading 1"/></w:style></w:styles>'
    const body = p('Results', 'Heading1') + p('The year in numbers.') + tbl([['Metric', '2023', '2024'], ['Revenue', '$1.2m', '$1.9m'], ['Customers', '40', '65']])
    const ex = fromDocx(zipSync({ '[Content_Types].xml': enc('<Types/>'), 'word/document.xml': enc(`<w:document><w:body>${body}</w:body></w:document>`), 'word/styles.xml': enc(styles) }), 'r.docx')
    expect(ex.tables).toEqual([{ locator: 'Results — table 1', title: 'Results', header: ['Metric', '2023', '2024'], rows: [['Revenue', '$1.2m', '$1.9m'], ['Customers', '40', '65']] }])
  })
  it('PowerPoint: a table on a slide, and a native chart\'s own figures (a missing point stays empty), each located by slide', () => {
    const tc = (t: string) => `<a:tc><a:txBody><a:p><a:r><a:t>${esc(t)}</a:t></a:r></a:p></a:txBody></a:tc>`
    const slide = `<p:sld><p:cSld><p:spTree><p:sp><p:txBody><a:p><a:r><a:t>Market share</a:t></a:r></a:p></p:txBody></p:sp><p:graphicFrame><a:graphic><a:graphicData><a:tbl>${[['Company', 'Share'], ['Acme', '41%'], ['Beta', '29%']].map((r) => `<a:tr h="1">${r.map(tc).join('')}</a:tr>`).join('')}</a:tbl></a:graphicData></a:graphic></p:graphicFrame></p:spTree></p:cSld></p:sld>`
    const pt = (i: number, v: string) => `<c:pt idx="${i}"><c:v>${v}</c:v></c:pt>`
    const ser = (name: string, vals: [number, string][]) => `<c:ser><c:tx><c:strRef><c:strCache>${pt(0, name)}</c:strCache></c:strRef></c:tx><c:cat><c:strRef><c:strCache>${pt(0, 'Q1')}${pt(1, 'Q2')}${pt(2, 'Q3')}</c:strCache></c:strRef></c:cat><c:val><c:numRef><c:numCache>${vals.map(([i, v]) => pt(i, v)).join('')}</c:numCache></c:numRef></c:val></c:ser>`
    const chart = `<c:chartSpace><c:chart><c:title><c:tx><c:rich><a:p><a:r><a:t>Sales by quarter</a:t></a:r></a:p></c:rich></c:tx></c:title><c:plotArea><c:barChart>${ser('North', [[0, '10'], [1, '12'], [2, '15']])}${ser('South', [[0, '8'], [2, '11']])}</c:barChart></c:plotArea></c:chart></c:chartSpace>`
    const rels = '<Relationships><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart" Target="../charts/chart7.xml"/></Relationships>'
    const ex = fromPptx(zipSync({ 'ppt/slides/slide2.xml': enc(slide), 'ppt/slides/_rels/slide2.xml.rels': enc(rels), 'ppt/charts/chart7.xml': enc(chart) }), 'deck.pptx')
    expect(ex.parts.map((p) => p.locator)).toEqual(['slide 2']) // the text pieces are unchanged
    expect(ex.tables).toEqual([
      { locator: 'slide 2', title: 'slide 2 table', header: ['Company', 'Share'], rows: [['Acme', '41%'], ['Beta', '29%']] },
      { locator: 'slide 2 (chart)', title: 'Sales by quarter', header: ['Category', 'North', 'South'], rows: [['Q1', '10', '8'], ['Q2', '12', ''], ['Q3', '15', '11']] },
    ])
  })
  it('web page: tables in the main content are read (header from <thead>, merged header cells named across); a menu laid out as a table is not', () => {
    const para = '<p>' + 'The market grew strongly this year as the top companies expanded into new regions and new customers arrived. '.repeat(4) + '</p>'
    const html = `<html><head><title>Market report</title></head><body>
      <nav><table><tr><td><a href="/">Home</a></td><td><a href="/about">About</a></td></tr><tr><td><a href="/x">X</a></td><td><a href="/y">Y</a></td></tr></table></nav>
      <article><h1>Market report 2025</h1>${para}${para}
      <table><caption>Top companies by market share</caption><thead><tr><th>Company</th><th colspan="2">Share</th></tr><tr><th></th><th>2024</th><th>2025</th></tr></thead>
      <tbody><tr><td>Acme</td><td>31%</td><td>33%</td></tr><tr><td>Beta</td><td>22%</td><td>21%</td></tr></tbody></table>${para}</article></body></html>`
    const ex = fromHtml(html, 'https://example.com/market')
    expect(ex.tables).toHaveLength(1)
    expect(ex.tables![0]).toMatchObject({ title: 'Top companies by market share', header: ['Company', 'Share', 'Share'] })
    expect(ex.tables![0]!.rows).toEqual([['', '2024', '2025'], ['Acme', '31%', '33%'], ['Beta', '22%', '21%']])
    const two = fromHtml(`<html><body><article><h1>Lists</h1>${para}<h2>2024 list</h2><div><table><tr><th>Company</th><th>Revenue</th></tr><tr><td>Acme</td><td>10</td></tr></table></div><h2>2025 list</h2>${para}<table><tr><th>Company</th><th>Revenue</th></tr><tr><td>Acme</td><td>12</td></tr></table>${para}</article></body></html>`, 'https://example.com/lists')
    expect(two.tables!.map((t) => t.title)).toEqual(['2024 list', '2025 list']) // no caption: named by the heading above
  })
  it('a table written out as "a | b" lines (how the picture reader writes what it sees; Markdown rules are skipped); prose around it is not a table', () => {
    const text = 'Chart: Revenue by year\n\n| Year | Revenue |\n|---|---|\n| 2023 | 100 |\n| 2024 | 140 |\n\nSource: annual report | page 4'
    expect(tablesFromPipes(text, 'picture')).toEqual([{ locator: 'picture', title: 'picture', header: ['Year', 'Revenue'], rows: [['2023', '100'], ['2024', '140']] }])
  })
})

describe('the tables of a person\'s sources (API)', () => {
  const origin = process.env['WEB_URL'] ?? 'http://localhost:3000'
  const rid = () => Math.random().toString(36).slice(2, 10)
  async function signUp() {
    const email = `tb-${rid()}@example.com`
    const res = await app.request('/api/auth/sign-up/email', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify({ email, password: 'password123', name: 'T' }) })
    return { cookie: res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; '), email }
  }
  it('an uploaded spreadsheet\'s tables come back with what each column holds; another person cannot see them', async () => {
    const a = await signUp(), b = await signUp()
    const fd = new FormData(); fd.set('file', new File([Buffer.from(BOOK())], 'report.xlsx'))
    const up = await app.request('/api/v1/sources/file', { method: 'POST', headers: { Cookie: a.cookie }, body: fd })
    expect(up.status).toBe(201)
    const id = ((await up.json()) as any).data.id
    const res = await app.request(`/api/v1/sources/${id}/tables`, { headers: { Cookie: a.cookie } })
    const data = ((await res.json()) as any).data
    expect(data.map((t: any) => t.locator)).toEqual(['Summary (rows 2–5)', 'Summary (rows 7–9)'])
    expect(data[0]).toMatchObject({ origin: 'file', rowCount: 3, columns: [{ name: 'Region', kind: 'text' }, { name: 'Revenue', kind: 'number' }, { name: 'Share', kind: 'number', unit: '%' }] })
    expect((await app.request(`/api/v1/sources/${id}/tables`, { headers: { Cookie: b.cookie } })).status).toBe(404)
  })
  it('an older source (saved before tables were kept) gets its tables rebuilt from its text on first use, once', async () => {
    const a = await signUp()
    const [me] = await db.select({ id: user.id }).from(user).where(eq(user.email, a.email))
    const ex = fromCsv(enc('Company,Revenue\nAcme,120\nBeta,95\n'), 'old.csv')
    const id = nanoid()
    await db.insert(sourceDocument).values({ id, userId: me!.id, type: 'csv', title: 'old', tablesVersion: 0 })
    await db.insert(sourceChunk).values(chunkText(ex.parts).map((ch, i) => ({ id: nanoid(), sourceId: id, ordinal: i, locator: ch.locator, text: ch.text })))
    const get = async () => ((await (await app.request(`/api/v1/sources/${id}/tables`, { headers: { Cookie: a.cookie } })).json()) as any).data
    const first = await get()
    expect(first).toHaveLength(1)
    expect(first[0]).toMatchObject({ origin: 'text', header: ['Company', 'Revenue'], rows: [['Acme', '120'], ['Beta', '95']] })
    await get()
    expect(await db.select().from(sourceTable).where(eq(sourceTable.sourceId, id))).toHaveLength(1) // not rebuilt twice
  })
})
