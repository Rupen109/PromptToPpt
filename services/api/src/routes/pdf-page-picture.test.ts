import { crc32, deflateSync } from 'node:zlib'
import { and, asc, eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { app } from '../app.ts'
import { db } from '../db/index.ts'
import { creditBalance, presentationVersion, sourceChunk, sourceDocument, sourceTable } from '../db/schema.ts'
import { api, json, makeDeck, origin, setPlan, signUp } from '../test-utils.ts'

const be = (n: number) => { const b = Buffer.alloc(4); b.writeUInt32BE(n >>> 0); return b }
const chunk = (type: string, data: Buffer) => Buffer.concat([be(data.length), Buffer.from(type), data, be(crc32(Buffer.concat([Buffer.from(type), data])))])
const png = (marker: string) => { const w = 64, h = 64; const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(w * 3, 200)]); return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', Buffer.concat([be(w), be(h), Buffer.from([8, 2, 0, 0, 0])])), chunk('tEXt', Buffer.from(`k\0${marker}`)), chunk('IDAT', deflateSync(Buffer.concat(Array.from({ length: h }, () => row)))), chunk('IEND', Buffer.alloc(0))]) }
const send = (cookie: string, id: string, picture: Buffer, fields: Record<string, string>) => {
  const form = new FormData(); form.set('file', new File([new Uint8Array(picture)], 'page.png', { type: 'image/png' })); for (const [k, v] of Object.entries(fields)) form.set(k, v)
  return app.request(`/api/v1/sources/${id}/page-picture`, { method: 'POST', headers: { Origin: origin, Cookie: cookie }, body: form })
}
const balance = async (id: string) => (await db.select().from(creditBalance).where(eq(creditBalance.userId, id)))[0]!.balance
const TEXT = 'Quarterly revenue chart shows growth across regions and products every year'

describe('POST /sources/:id/page-picture: the charts on one page of a PDF source', () => {
  it('reads the printed values into THIS source (charged one picture), replaces an earlier reading of the page, never touches the text; a different file, another person\'s source and a blank page change and charge nothing', async () => {
    const u = await signUp('pgpic'); await setPlan(u.id, 'pro'); const other = await signUp('pgpic2')
    await api(u.cookie, 'GET', '/me/entitlements')
    await db.insert(sourceDocument).values({ id: 'pgpicSrc00000001', userId: u.id, type: 'pdf', title: 'Report.pdf', status: 'ready', tablesVersion: 1 })
    await db.insert(sourceChunk).values([{ id: 'pgpicC1', sourceId: 'pgpicSrc00000001', ordinal: 0, locator: 'p. 1', text: 'Overview of the year' }, { id: 'pgpicC2', sourceId: 'pgpicSrc00000001', ordinal: 1, locator: 'p. 2', text: TEXT }])
    const start = await balance(u.id)

    const r = await send(u.cookie, 'pgpicSrc00000001', png('CHART_PICTURE'), { page: '2', pages: '5', text: TEXT })
    expect(r.status).toBe(200)
    expect((await json(r)).data).toMatchObject({ page: 2, tables: 1, charged: 4 })
    expect(await balance(u.id)).toBe(start - 4)
    const tables = await db.select().from(sourceTable).where(eq(sourceTable.sourceId, 'pgpicSrc00000001'))
    expect(tables).toHaveLength(1)
    expect(tables[0]).toMatchObject({ locator: 'p. 2 (chart picture)', origin: 'picture', header: ['Year', 'Revenue'], rows: [['2023', '120.5'], ['2024', '150'], ['2025', '171.25']] })
    expect((await db.select().from(sourceChunk).where(and(eq(sourceChunk.sourceId, 'pgpicSrc00000001'))).orderBy(asc(sourceChunk.ordinal))).map((c) => c.text)).toEqual(['Overview of the year', TEXT]) // (the source's text is untouched)

    await send(u.cookie, 'pgpicSrc00000001', png('CHART_PICTURE'), { page: '2', pages: '5', text: TEXT })
    expect(await db.select().from(sourceTable).where(eq(sourceTable.sourceId, 'pgpicSrc00000001'))).toHaveLength(1) // read again: replaced, not doubled

    const before = await balance(u.id)
    const wrong = await send(u.cookie, 'pgpicSrc00000001', png('CHART_PICTURE'), { page: '2', pages: '5', text: 'A recipe for lemon cake with butter sugar and eggs baked slowly in the oven' })
    expect(wrong.status).toBe(422); expect((await json(wrong)).error.code).toBe('WRONG_FILE')
    const blank = await send(u.cookie, 'pgpicSrc00000001', png('BLANK_PICTURE'), { page: '1', pages: '5', text: 'Overview of the year' })
    expect((await json(blank)).data).toMatchObject({ tables: 0, charged: 0 })
    expect(await balance(u.id)).toBe(before - 4 + 4) // (the second reading above was charged; these two were not)
    const foreign = await send(other.cookie, 'pgpicSrc00000001', png('CHART_PICTURE'), { page: '2', pages: '5', text: TEXT })
    expect(foreign.status).toBe(404)
  })

  it('a scanned PDF (no text): the upload says so, an empty source can be made, its pages are read as pictures into it (their text kept as "p. N (picture)"), and the panel counts them as read', async () => {
    const u = await signUp('pgscan'); await setPlan(u.id, 'pro')
    await api(u.cookie, 'GET', '/me/entitlements')
    // a real, valid PDF whose page draws a rectangle and has no text at all
    const body = '0.5 g 50 50 200 200 re f'
    const objs = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R 3 0 R]/Count 2>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 300]/Contents 4 0 R>>', `<</Length ${body.length}>>\nstream\n${body}\nendstream`]
    let pdf = '%PDF-1.4\n'; const off: number[] = []
    objs.forEach((o, i) => { off.push(pdf.length); pdf += `${i + 1} 0 obj\n${o}\nendobj\n` })
    const xref = pdf.length
    pdf += `xref\n0 5\n0000000000 65535 f \n${off.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size 5/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`
    const form = new FormData(); form.set('file', new File([new TextEncoder().encode(pdf)], 'scan.pdf', { type: 'application/pdf' }))
    const up = await app.request('/api/v1/sources/pdf', { method: 'POST', headers: { Origin: origin, Cookie: u.cookie }, body: form })
    expect(up.status).toBe(422); expect((await json(up)).error.code).toBe('SCANNED_PDF')

    const made = await api(u.cookie, 'POST', '/sources/pdf-scanned', { title: 'scan.pdf', pages: 3 })
    expect(made.status).toBe(201)
    const id = (await json(made)).data.id
    expect(await db.select().from(sourceChunk).where(eq(sourceChunk.sourceId, id))).toEqual([]) // (nothing is kept until a page is read)
    const start = await balance(u.id)
    const r = await send(u.cookie, id, png('PLAIN_PAGE'), { page: '1', pages: '3', text: '' })
    expect((await json(r)).data).toMatchObject({ page: 1, text: true, tables: 0, charged: 4 })
    expect(await balance(u.id)).toBe(start - 4)
    const kept = await db.select().from(sourceChunk).where(eq(sourceChunk.sourceId, id))
    expect(kept.map((c) => c.locator)).toEqual(['p. 1 (picture)'])
    expect(kept[0]!.text).toContain('4,200 electric bicycles')
    await send(u.cookie, id, png('PLAIN_PAGE'), { page: '1', pages: '3', text: '' })
    expect(await db.select().from(sourceChunk).where(eq(sourceChunk.sourceId, id))).toHaveLength(1) // read again: replaced
    const deck = await makeDeck(u.id, 2)
    await db.update(presentationVersion).set({ document: { ...deck.doc, sources: [{ id, type: 'pdf', title: 'scan' }] } as never }).where(and(eq(presentationVersion.presentationId, deck.id), eq(presentationVersion.version, 1)))
    const reg = (await json(await api(u.cookie, 'GET', `/presentations/${deck.id}/sources`))).data[0]
    expect(reg).toMatchObject({ status: 'partial', missingPages: [2, 3] })
  })
})
