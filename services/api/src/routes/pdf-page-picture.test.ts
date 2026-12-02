import { crc32, deflateSync } from 'node:zlib'
import { and, asc, eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { app } from '../app.ts'
import { db } from '../db/index.ts'
import { creditBalance, sourceChunk, sourceDocument, sourceTable } from '../db/schema.ts'
import { api, json, origin, setPlan, signUp } from '../test-utils.ts'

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
})
