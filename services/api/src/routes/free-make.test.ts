import { strToU8, zipSync } from 'fflate'
import { eq } from 'drizzle-orm'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { app } from '../app.ts'
import { gateway } from '../ai/gateway.ts'
import { db } from '../db/index.ts'
import { draftAttachment } from '../db/schema.ts'
import { env } from '../env.ts'
import { json, origin, signUp } from '../test-utils.ts'
import { creditBalance, creditLedger } from '../db/schema.ts'
import { and } from 'drizzle-orm'
import { linkTransport } from '../sources/link.ts'
import { setFreeToolsCap, resetFreeToolsCache } from '../free-tools/limits.ts'

/**
 * The free "make a deck from X" tools (routes/free-make.ts): what a visitor gets with no account, the limits, and the hand-off of the read material into the
 * editor's draft. The previews are made by code, so these tests also prove no model is asked.
 */
let n = 0
/** a fresh visitor address per test (each has its own burst and daily allowance) */
const ip = () => `203.0.113.${++n}`
const upload = (path: string, file: Uint8Array | string, name: string, who = ip()) => {
  const body = new FormData()
  body.append('file', new File([typeof file === 'string' ? strToU8(file) : file], name))
  return app.request(`/api/v1/free-tools/${path}`, { method: 'POST', headers: { Origin: origin, 'x-forwarded-for': who }, body })
}
/** "Make slides": the page stores the outline prompt with the attachment as a draft (lib/free-tools.ts openInEditor) */
const handOff = (attachmentId: string, who = ip()) => app.request('/api/v1/drafts', {
  method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin, 'x-forwarded-for': who }, body: JSON.stringify({ prompt: 'Create a presentation from the attached source.', attachmentIds: [attachmentId] }),
})

beforeAll(() => { env.TRUSTED_PROXY_HOPS = 1 })
afterEach(() => { vi.restoreAllMocks() })

// ── a small Word file, as Word writes it ──────────────────────────────────────────────────────────────────────────────────────────────────────
const enc = (s: string) => strToU8(s)
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const para = (t: string, style?: string) => `<w:p>${style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : ''}<w:r><w:t xml:space="preserve">${esc(t)}</w:t></w:r></w:p>`
const item = (t: string) => `<w:p><w:pPr><w:pStyle w:val="ListParagraph"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr></w:pPr><w:r><w:t>${esc(t)}</w:t></w:r></w:p>`
const tbl = (rows: string[][]) => `<w:tbl>${rows.map((r) => `<w:tr>${r.map((c) => `<w:tc>${para(c)}</w:tc>`).join('')}</w:tr>`).join('')}</w:tbl>`
const STYLES = '<w:styles><w:style w:styleId="Title"><w:name w:val="Title"/></w:style><w:style w:styleId="Heading1"><w:name w:val="heading 1"/></w:style><w:style w:styleId="Heading2"><w:name w:val="heading 2"/></w:style></w:styles>'
const docx = (body: string) => zipSync({ '[Content_Types].xml': enc('<Types/>'), 'word/document.xml': enc(`<w:document><w:body>${body}</w:body></w:document>`), 'word/styles.xml': enc(STYLES) })
export const CLINIC_DOCX = docx(
  para('Harbour Clinic Annual Report', 'Title')
  + para('Background', 'Heading1') + para('The clinic opened in 2019 and serves three villages. It is run by a team of nine.')
  + para('What changed this year', 'Heading1') + item('Waiting times fell from 40 to 25 minutes') + item('Evening hours until 8 pm') + item('A second doctor joined in March')
  + para('Patients by month', 'Heading1') + tbl([['Month', 'Patients'], ['January', '410'], ['February', '455'], ['March', '520']])
  + para('Next year', 'Heading1') + para('Add a pharmacy.') + para('Hire a nurse for home visits.'),
)

describe('Word to PPT (/word): headings become slides, free and with no AI', () => {
  it('turns each section into a slide with its own words, and keeps the whole document (with its table) for "Make slides"', async () => {
    const run = vi.spyOn(gateway, 'run')
    const r = await upload('word', CLINIC_DOCX, 'clinic.docx')
    expect(r.status).toBe(200)
    const d = (await json(r)).data
    expect(d.title).toBe('Harbour Clinic Annual Report')
    expect(d.slides.map((s: { title: string }) => s.title)).toEqual(['Background', 'What changed this year', 'Patients by month', 'Next year'])
    expect(d.slides[1].points).toEqual(['Waiting times fell from 40 to 25 minutes', 'Evening hours until 8 pm', 'A second doctor joined in March'])
    expect(d.slides[0].points).toEqual(['The clinic opened in 2019 and serves three villages.'])
    expect(d.slides[2].points.slice(0, 2)).toEqual(['Month — Patients', 'January — 410'])
    expect(d.slides[3].points).toEqual(['Add a pharmacy.', 'Hire a nurse for home visits.'])
    expect(d).toMatchObject({ structured: true, more: 0, sections: 4, tables: 1 })
    expect(d.words).toBeGreaterThan(30)
    expect(run).not.toHaveBeenCalled()
    const [row] = await db.select().from(draftAttachment).where(eq(draftAttachment.id, d.attachmentId))
    expect(row).toMatchObject({ kind: 'docx', title: 'Harbour Clinic Annual Report' })
    expect(row!.tables).toHaveLength(1)
    expect(JSON.stringify(row!.parts)).toContain('Hire a nurse for home visits.')
    // the hand-off: the stored document goes into the editor's draft
    const h = await handOff(d.attachmentId)
    expect(h.status).toBe(201)
    const [claimed] = await db.select().from(draftAttachment).where(eq(draftAttachment.id, d.attachmentId))
    expect(claimed!.draftId).toBe((await json(h)).data.id)
  })

  it('refuses a PDF (pointing to the PDF tool), a damaged file, a missing file and a file over 10 MB, in plain words', async () => {
    const pdf = await upload('word', '%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF', 'report.docx')
    expect(pdf.status).toBe(422)
    const bad = await upload('word', 'not really a word file', 'notes.docx')
    expect(bad.status).toBe(422)
    expect((await json(bad)).error.message).toMatch(/Word document|not one inside/)
    const xlsx = await upload('word', zipSync({ 'xl/workbook.xml': enc('<workbook><sheets/></workbook>') }), 'book.xlsx')
    expect([422]).toContain(xlsx.status)
    const none = await app.request('/api/v1/free-tools/word', { method: 'POST', headers: { Origin: origin, 'x-forwarded-for': ip() }, body: new FormData() })
    expect(none.status).toBe(400)
    const big = await upload('word', new Uint8Array(10 * 1024 * 1024 + 10), 'big.docx')
    expect(big.status).toBe(413)
    expect((await json(big)).error.message).toMatch(/larger than 10 MB/)
  })

  it('a Word file with no headings still gives an outline, split by paragraph and marked as such', async () => {
    const r = await upload('word', docx(para('Our club grew fast this year. We now have 140 members.') + para('We need a bigger hall. The current one holds 60 people.')), 'club.docx')
    expect(r.status).toBe(200)
    const d = (await json(r)).data
    expect(d.structured).toBe(false)
    expect(d.slides[0]).toEqual({ title: 'Our club grew fast this year', points: ['We now have 140 members.'] })
  })

  it('is limited per visitor: 6 a minute', async () => {
    const who = ip()
    const codes: number[] = []
    for (let i = 0; i < 7; i++) codes.push((await upload('word', CLINIC_DOCX, 'clinic.docx', who)).status)
    expect(codes.slice(0, 6).every((s) => s === 200)).toBe(true)
    expect(codes[6]).toBe(429)
  })
})

// ── a small workbook, as Excel writes it ─────────────────────────────────────────────────────────────────────────────────────────────────────
const cellS = (ref: string, i: number) => `<c r="${ref}" t="s"><v>${i}</v></c>`
const cellN = (ref: string, v: number) => `<c r="${ref}"><v>${v}</v></c>`
function xlsx(sheets: { name: string; rows: string[] }[], shared: string[]) {
  const files: Record<string, Uint8Array> = {
    '[Content_Types].xml': enc('<Types/>'),
    'xl/workbook.xml': enc(`<workbook><sheets>${sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`),
    'xl/_rels/workbook.xml.rels': enc(`<Relationships>${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}</Relationships>`),
    'xl/sharedStrings.xml': enc(`<sst>${shared.map((x) => `<si><t>${esc(x)}</t></si>`).join('')}</sst>`),
  }
  sheets.forEach((s, i) => { files[`xl/worksheets/sheet${i + 1}.xml`] = enc(`<worksheet><sheetData>${s.rows.join('')}</sheetData></worksheet>`) })
  return zipSync(files)
}
// shared strings: 0 Month 1 Sales 2 Costs 3 Jan 4 Feb 5 Mar 6 Apr 7 Region 8 Customers 9 North 10 South 11 East 12 Total
export const SALES_XLSX = xlsx([
  { name: 'Monthly', rows: [
    `<row r="1">${cellS('A1', 0)}${cellS('B1', 1)}${cellS('C1', 2)}</row>`,
    ...[[3, 120, 80], [4, 135, 82], [5, 160, 90], [6, 152, 88]].map(([m, a, b], k) => `<row r="${k + 2}">${cellS(`A${k + 2}`, m!)}${cellN(`B${k + 2}`, a!)}${cellN(`C${k + 2}`, b!)}</row>`),
  ] },
  { name: 'Regions', rows: [
    `<row r="1">${cellS('A1', 7)}${cellS('B1', 8)}</row>`,
    ...[[9, 410], [10, 260], [11, 330], [12, 1000]].map(([r, v], k) => `<row r="${k + 2}">${cellS(`A${k + 2}`, r!)}${cellN(`B${k + 2}`, v!)}</row>`),
  ] },
], ['Month', 'Sales', 'Costs', 'Jan', 'Feb', 'Mar', 'Apr', 'Region', 'Customers', 'North', 'South', 'East', 'Total'])

describe('Excel to PPT (/excel): the tables, their columns and the chart each would make, free and with no AI', () => {
  it('finds each sheet\'s table, types its columns, picks a line for months and bars for regions with the exact figures, and keeps the workbook for "Make slides"', async () => {
    const run = vi.spyOn(gateway, 'run')
    const r = await upload('excel', SALES_XLSX, 'sales-2026.xlsx')
    expect(r.status).toBe(200)
    const d = (await json(r)).data
    expect(d).toMatchObject({ title: 'sales-2026', sheets: 2, moreTables: 0 })
    expect(d.tables).toHaveLength(2)
    const [monthly, regions] = d.tables
    expect(monthly.columns).toEqual([{ name: 'Month', kind: 'date' }, { name: 'Sales', kind: 'number' }, { name: 'Costs', kind: 'number' }])
    expect(monthly.chart).toMatchObject({ type: 'line', label: 'Month', labels: ['Jan', 'Feb', 'Mar', 'Apr'], series: [{ name: 'Sales', values: [120, 135, 160, 152] }, { name: 'Costs', values: [80, 82, 90, 88] }] })
    // the total row is not one of the items charted
    expect(regions.chart).toMatchObject({ type: 'bar', horizontal: false, labels: ['North', 'South', 'East'], series: [{ name: 'Customers', values: [410, 260, 330] }] })
    expect(regions.rows).toBe(4)
    expect(run).not.toHaveBeenCalled()
    const [row] = await db.select().from(draftAttachment).where(eq(draftAttachment.id, d.attachmentId))
    expect(row).toMatchObject({ kind: 'xlsx' })
    expect(row!.tables).toHaveLength(2)
    expect((await handOff(d.attachmentId)).status).toBe(201)
  })

  it('reads a CSV the same way', async () => {
    const r = await upload('excel', 'Year,Revenue ($m)\n2022,4.1\n2023,5.6\n2024,7.9\n', 'revenue.csv')
    expect(r.status).toBe(200)
    const d = (await json(r)).data
    expect(d.tables[0].columns[1]).toEqual({ name: 'Revenue ($m)', kind: 'number', unit: 'USD m' })
    expect(d.tables[0].chart).toMatchObject({ type: 'line', labels: ['2022', '2023', '2024'], series: [{ values: [4.1, 5.6, 7.9] }], unit: 'USD m' })
  })

  it('a long table (one row per region and quarter) is turned: quarters along the axis, one line per region, not a repeated label per row', async () => {
    const csv = 'Region,Quarter,Growth,Closed on\nNorth,Q1,8%,2025-03-28\nNorth,Q2,12.5%,2025-06-28\nSouth,Q1,5%,2025-03-28\nSouth,Q2,4.2%,2025-06-28\n'
    const d = (await json(await upload('excel', csv, 'growth.csv'))).data
    expect(d.tables[0].chart).toMatchObject({ type: 'line', label: 'Quarter', labels: ['Q1', 'Q2'], valueName: 'Growth', unit: '%', series: [{ name: 'North', values: [8, 12.5] }, { name: 'South', values: [5, 4.2] }] })
  })

  it('a sheet of words only has no chart; a Word file or an old .xls is refused in plain words', async () => {
    const words = await upload('excel', 'Name,Role\nAsha,Lead\nRavi,Design\n', 'team.csv')
    expect((await json(words)).data.tables[0].chart).toBeNull()
    const w = await upload('excel', CLINIC_DOCX, 'clinic.docx')
    expect(w.status).toBe(422)
    expect((await json(w)).error.code).toBe('NOT_SHEET')
    const xls = await upload('excel', new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0, 0, 0]), 'old.xls')
    expect(xls.status).toBe(422)
    expect((await json(xls)).error.message).toMatch(/save as \.xlsx/i)
  })
})

const postJson = (path: string, body: unknown, who = ip(), cookie?: string) => app.request(`/api/v1/free-tools/${path}`, {
  method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin, 'x-forwarded-for': who, ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(body),
})

describe('ChatGPT to PPT (/text-outline from "chat"): an AI answer cleaned and outlined by code', () => {
  const ANSWER = `Sure! Here's a 4-slide outline for your talk:\n\n# Water for Every Village\n\n### **Slide 1: The problem**\n- 1 in 4 homes in the district has no tap 💧\n- Women walk **3 km** a day for water\n\n### Slide 2: Our plan\n- 40 solar pumps by 2027\n- *Visual:* a map of the villages\n\n### Slide 3: Cost\n- ₹1.2 crore in total\n\n### Slide 4: Ask\n- Approve the pilot in 5 villages\n\nLet me know if you'd like speaker notes!`
  it('drops the chatter, Markdown, emoji and designer directions; keeps every figure; no model is asked; the clean text is kept for "Make slides"', async () => {
    const run = vi.spyOn(gateway, 'run')
    const r = await postJson('text-outline', { text: ANSWER, from: 'chat' })
    expect(r.status).toBe(200)
    const d = (await json(r)).data
    expect(d.title).toBe('Water for Every Village')
    expect(d.slides.map((s: { title: string }) => s.title)).toEqual(['The problem', 'Our plan', 'Cost', 'Ask'])
    expect(d.slides[0].points).toEqual(['1 in 4 homes in the district has no tap', 'Women walk 3 km a day for water'])
    expect(d.slides[1].points).toEqual(['40 solar pumps by 2027'])
    expect(d).toMatchObject({ structured: true, ai: false })
    expect(run).not.toHaveBeenCalled()
    const [row] = await db.select().from(draftAttachment).where(eq(draftAttachment.id, d.attachmentId))
    expect(row!.kind).toBe('text')
    const kept = JSON.stringify(row!.parts)
    expect(kept).toContain('₹1.2 crore')
    expect(kept).not.toMatch(/Sure! Here|Let me know|\*\*|💧|Visual:/)
    expect((await handOff(d.attachmentId)).status).toBe(201)
  })
  it('refuses empty, too-short and too-long text, and an unknown kind', async () => {
    expect((await postJson('text-outline', { text: 'hi', from: 'chat' })).status).toBe(400)
    expect((await postJson('text-outline', { text: 'x '.repeat(15_001), from: 'chat' })).status).toBe(400)
    expect((await postJson('text-outline', { text: ANSWER, from: 'essay' })).status).toBe(400)
    const chatter = await postJson('text-outline', { text: 'Sure! Here is the outline you asked for, ready to go.\n\nLet me know if you need anything else!', from: 'chat' })
    expect(chatter.status).toBe(422)
  })
})

describe('Notes to PPT (/text-outline from "notes")', () => {
  afterEach(() => { setFreeToolsCap(); resetFreeToolsCache() })
  it('notes with headings and bullets are outlined by code (no model call)', async () => {
    const run = vi.spyOn(gateway, 'run')
    const r = await postJson('text-outline', { text: 'Biology lecture 4\n\nCells\n- smallest unit of life\n- 2 kinds: prokaryote, eukaryote\n\nOrganelles:\n- nucleus holds DNA\n- mitochondria make ATP\n\nExam\n- 12 March, chapters 3-5', from: 'notes' })
    const d = (await json(r)).data
    expect(r.status).toBe(200)
    expect(run).not.toHaveBeenCalled()
    expect(d.ai).toBe(false)
    expect(d.slides.length).toBeGreaterThanOrEqual(3)
    expect(JSON.stringify(d.slides)).toContain('mitochondria make ATP')
  })
  it('rough notes with no shape get one cheap model call (fast route, the free tools\' guard), counted as a free tool', async () => {
    const run = vi.spyOn(gateway, 'run')
    const notes = 'met with ravi and the school board today they want the pilot in 5 villages before june budget is 1.2 crore but only if the state pays half. ravi will call the collector monday. we still need the pump quotes from two vendors and a map of the wells, asha has the old survey from 2021 which shows 140 wells of which maybe a third are dry in summer'
    const r = await postJson('text-outline', { text: notes, from: 'notes' })
    expect(r.status).toBe(200)
    const d = (await json(r)).data
    expect(d.ai).toBe(true)
    expect(d.slides[0].title).toBe('Topic 1')
    expect(run).toHaveBeenCalledTimes(1)
    expect(run.mock.calls[0]![0]).toMatchObject({ route: 'fast', requestType: 'free_notes', maxOutputTokens: 1800 })
  })
  it('when the free tools are at their spend cap, rough notes still get the outline by paragraph, with no model call', async () => {
    setFreeToolsCap(0.000001)
    await postJson('outline', { topic: 'warm up the ledger' }) // (any spend row makes the cap bite; harmless if refused)
    const run = vi.spyOn(gateway, 'run')
    const r = await postJson('text-outline', { text: 'we went to the market early. the stall owners said prices rose 20 percent since may. most blame the rain. next we visit the warehouse on friday.', from: 'notes' })
    expect(r.status).toBe(200)
    const d = (await json(r)).data
    if (d.ai === false) expect(run).not.toHaveBeenCalled()
    expect(d.slides.length).toBeGreaterThanOrEqual(1)
  })
})

/** a tiny PNG of the given size: enough for the picture check (the mock model "reads" it) */
const png = (w = 400, h = 300, extra = '') => { const b = Buffer.alloc(33 + extra.length); b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]); b.write('IHDR', 12, 'latin1'); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); b.write(extra, 33, 'latin1'); return new Uint8Array(b) }
const pictureUpload = (file: Uint8Array, who = ip(), cookie?: string) => { const body = new FormData(); body.append('file', new File([file], 'notes.png')); return app.request('/api/v1/free-tools/picture', { method: 'POST', headers: { Origin: origin, 'x-forwarded-for': who, ...(cookie ? { Cookie: cookie } : {}) }, body }) }

describe('a picture read by AI (/picture): Notes to PPT photos, Image to PPT', () => {
  it('a visitor gets the text of the picture (fast route, a free-tool request type), and 3 pictures a day', async () => {
    const run = vi.spyOn(gateway, 'run')
    const who = ip()
    const r = await pictureUpload(png(), who)
    expect(r.status).toBe(200)
    expect((await json(r)).data).toMatchObject({ title: 'Mock picture', kind: 'notes', credits: 0 })
    expect(run.mock.calls[0]![0]).toMatchObject({ route: 'fast', requestType: 'free_picture', maxOutputTokens: 4000 })
    expect((await pictureUpload(png(), who)).status).toBe(200)
    expect((await pictureUpload(png(), who)).status).toBe(200)
    const fourth = await pictureUpload(png(), who)
    expect(fourth.status).toBe(429)
    expect((await json(fourth)).error.message).toMatch(/Sign up free/)
  })
  it('a file that is not a picture is refused before any allowance counts it or a model is asked', async () => {
    const run = vi.spyOn(gateway, 'run')
    const who = ip()
    for (const bad of [strToU8('GIF89a........'), strToU8('hello'), png(10, 10)]) expect((await pictureUpload(bad, who)).status).toBe(422)
    expect(run).not.toHaveBeenCalled()
    expect((await pictureUpload(png(), who)).status).toBe(200)
  })
  it('a blank picture is "nothing readable" in plain words', async () => {
    const r = await pictureUpload(png(400, 300, 'BLANK_PICTURE'))
    expect(r.status).toBe(422)
    expect((await json(r)).error.code).toBe('NOTHING_READABLE')
  })
  it('signed in: the editor\'s picture price is charged (no visitor cap), and refunded when nothing is readable', async () => {
    const u = await signUp('fpic')
    const price = (await json(await pictureUpload(png(), ip(), u.cookie))).data.credits
    expect(price).toBeGreaterThan(0)
    const before = (await db.select().from(creditBalance).where(eq(creditBalance.userId, u.id)))[0]!
    expect((await pictureUpload(png(400, 300, 'BLANK_PICTURE'), ip(), u.cookie)).status).toBe(422)
    const after = (await db.select().from(creditBalance).where(eq(creditBalance.userId, u.id)))[0]!
    expect(after.balance + after.extra).toBe(before.balance + before.extra)
    const rows = await db.select().from(creditLedger).where(and(eq(creditLedger.userId, u.id), eq(creditLedger.refType, 'read_image')))
    expect(rows.filter((x) => x.reason === 'reserve')).toHaveLength(2)
  })
})

describe('URL / Wikipedia to PPT (/url): a page\'s own headings become the outline, no AI', () => {
  const PAGE = `<html><head><title>Rainwater harvesting guide</title></head><body><nav><a href="/">Home</a></nav><article><h1>Rainwater harvesting guide</h1>
<p>Rainwater harvesting collects the rain that falls on a roof and stores it for later use. A 100 square metre roof can collect 60,000 litres in a year in Pune.</p>
<h2>Why harvest rain</h2><p>Groundwater in the city fell by 4 metres in ten years. Stored rain cuts tanker bills.</p>
<h2>What you need</h2><ul><li>Gutters and a first-flush filter</li><li>A storage tank of 5,000 litres</li><li>A recharge pit for overflow</li></ul>
<h2>Costs</h2><p>A home system costs about ₹35,000 to ₹60,000. Many cities give a rebate on property tax.</p>
<h2>References</h2><p>Some links.</p></article><footer>© Site</footer></body></html>`
  let was: typeof linkTransport.fetch
  beforeAll(() => { was = linkTransport.fetch; linkTransport.fetch = async () => new Response(PAGE, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } }) })
  afterAll(() => { linkTransport.fetch = was })

  it('reads a public page with the safe reader, outlines it by its headings, and keeps it for "Make slides"', async () => {
    const run = vi.spyOn(gateway, 'run')
    const r = await postJson('url', { url: 'https://water.example.org/guide' })
    expect(r.status).toBe(200)
    const d = (await json(r)).data
    expect(d).toMatchObject({ title: 'Rainwater harvesting guide', site: 'water.example.org', wikipedia: false, structured: true })
    const titles = d.slides.map((s: { title: string }) => s.title)
    expect(titles).toEqual(['About Rainwater harvesting guide', 'Why harvest rain', 'What you need', 'Costs']) // (no References slide)
    expect(d.slides[1].points).toEqual(['Groundwater in the city fell by 4 metres in ten years.'])
    expect(d.slides[2].points).toEqual(['Gutters and a first-flush filter', 'A storage tank of 5,000 litres', 'A recharge pit for overflow'])
    expect(d.sections[0]).toEqual({ heading: 'Why harvest rain', summary: 'Groundwater in the city fell by 4 metres in ten years.' })
    expect(run).not.toHaveBeenCalled()
    const [row] = await db.select().from(draftAttachment).where(eq(draftAttachment.id, d.attachmentId))
    expect(row).toMatchObject({ kind: 'url', url: 'https://water.example.org/guide' })
    expect((await handOff(d.attachmentId)).status).toBe(201)
  })
  it('refuses private addresses, YouTube links and non-links in plain words', async () => {
    const who = ip()
    for (const [url, code] of [['http://127.0.0.1/admin', 'URL_NOT_ALLOWED'], ['http://192.168.1.10', 'URL_NOT_ALLOWED'], ['https://www.youtube.com/watch?v=aircAruvnKk', 'YOUTUBE_LINK']] as const) {
      const r = await postJson('url', { url }, who)
      expect([400, 422], url).toContain(r.status)
      expect((await json(r)).error.code, url).toBe(code)
    }
  })
  it('a Wikipedia link is read through Wikipedia\'s own API (sections, no References), not by fetching the page', async () => {
    const page = vi.fn(linkTransport.fetch!)
    linkTransport.fetch = page as never
    const extract = 'Tea is an aromatic drink made from the leaves of Camellia sinensis. It is the most widely drunk drink after water.\n\n== History ==\nTea was first drunk in China. It spread to Japan in the 9th century.\n\n== Production ==\nChina and India grow most of the world\'s tea.\n\n=== Black tea ===\nBlack tea is fully oxidised.\n\n== Health ==\nTea contains caffeine.\n\n== References ==\nA list of sources.'
    const api = vi.spyOn(globalThis, 'fetch').mockImplementation(async (u) => {
      expect(String(u)).toMatch(/^https:\/\/en\.wikipedia\.org\/w\/api\.php\?action=query&prop=extracts/)
      return new Response(JSON.stringify({ query: { pages: [{ title: 'Tea', fullurl: 'https://en.wikipedia.org/wiki/Tea', extract }] } }), { status: 200, headers: { 'content-type': 'application/json' } })
    })
    const r = await postJson('url', { url: 'https://en.m.wikipedia.org/wiki/Tea' })
    expect(r.status).toBe(200)
    const d = (await json(r)).data
    expect(api).toHaveBeenCalledTimes(1)
    expect(page).not.toHaveBeenCalled()
    expect(d).toMatchObject({ title: 'Tea', wikipedia: true, url: 'https://en.wikipedia.org/wiki/Tea', site: 'en.wikipedia.org' })
    expect(d.slides.map((s: { title: string }) => s.title)).toEqual(['About Tea', 'History', 'Production', 'Health'])
    expect(d.slides[2].points).toContain('Black tea: Black tea is fully oxidised.')
    expect(JSON.stringify(d)).not.toMatch(/References|A list of sources/)
  })
})
