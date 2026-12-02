import { crc32, deflateSync } from 'node:zlib'
import { and, eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { app } from '../app.ts'
import { db } from '../db/index.ts'
import { creditBalance, generatedAsset, mediaJob, presentation, sourceDocument } from '../db/schema.ts'
import { reserveCredits } from '../billing/credits.ts'
import { ffmpegAvailable } from '../media/ffmpeg.ts'
import { fileHashOf, saveSource } from '../sources/store.ts'
import { fromText } from '../sources/extract.ts'
import { api, json, makeDeck, origin, rid, setPlan, signUp } from '../test-utils.ts'

/** Pass 3 of docs/EDITOR_RELIABILITY.md: a file sent again (a retry after a lost answer, or added twice) is never a second copy, a second read or a second charge. */
const be = (n: number) => { const b = Buffer.alloc(4); b.writeUInt32BE(n >>> 0); return b }
const chunk = (type: string, data: Buffer) => Buffer.concat([be(data.length), Buffer.from(type), data, be(crc32(Buffer.concat([Buffer.from(type), data])))])
function png(marker: string, w = 64, h = 64): Buffer {
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(w * 3, 200)])
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', Buffer.concat([be(w), be(h), Buffer.from([8, 2, 0, 0, 0])])), chunk('tEXt', Buffer.from(`k\0${marker}`)), chunk('IDAT', deflateSync(Buffer.concat(Array.from({ length: h }, () => row)))), chunk('IEND', Buffer.alloc(0))])
}
const send = (cookie: string, path: string, bytes: Buffer, name: string, type: string, fields: Record<string, string> = {}) => {
  const form = new FormData(); form.set('file', new File([new Uint8Array(bytes)], name, { type }))
  for (const [k, v] of Object.entries(fields)) form.set(k, v)
  return app.request(`/api/v1${path}`, { method: 'POST', headers: { Origin: origin, Cookie: cookie }, body: form })
}
const balance = async (id: string) => (await db.select().from(creditBalance).where(eq(creditBalance.userId, id)))[0]!.balance
const fresh = async (tag: string) => { const u = await signUp(tag); await json(await api(u.cookie, 'GET', '/me/entitlements')); return u }
const notes = (n: string) => Buffer.from(`Quarterly notes ${n}. Revenue grew in every region and the new product line sold out in the first week.`)

describe('one copy per uploaded file', () => {
  it('the same bytes again (any file name) return the first source with reused: true; deleting it lets the file be read again', async () => {
    const u = await fresh('dd2')
    const bytes = notes(rid())
    const a = (await json(await send(u.cookie, '/sources/file', bytes, 'q3.txt', 'text/plain'))).data
    const r = await send(u.cookie, '/sources/file', bytes, 'q3 (copy).txt', 'text/plain')
    expect(r.status).toBe(200)
    const b = (await json(r)).data
    expect(b).toMatchObject({ id: a.id, type: a.type, title: a.title, chunks: a.chunks, parts: a.parts, reused: true })
    expect(await db.select().from(sourceDocument).where(eq(sourceDocument.userId, u.id))).toHaveLength(1)
    // another person's identical file is theirs, never this one
    const v = await fresh('dd2v')
    const theirs = (await json(await send(v.cookie, '/sources/file', bytes, 'q3.txt', 'text/plain'))).data
    expect(theirs.id).not.toBe(a.id)
    expect(theirs.reused).toBeUndefined()
    expect((await api(u.cookie, 'DELETE', `/sources/${a.id}`)).status).toBe(200)
    const c = await send(u.cookie, '/sources/file', bytes, 'q3.txt', 'text/plain')
    expect(c.status).toBe(201)
    expect((await json(c)).data.id).not.toBe(a.id)
  })

  it('two copies of one upload saved at the same moment end as one source (the database refuses the second)', async () => {
    const u = await fresh('dd3')
    const fileHash = fileHashOf(new TextEncoder().encode(rid()))
    const ex = fromText('Race', 'Two requests carrying the same file arrive together and both finish reading it at the same time.')
    const [x, y] = await Promise.all([saveSource(u.id, 'text', ex, undefined, { fileHash }), saveSource(u.id, 'text', ex, undefined, { fileHash })])
    expect(x.id).toBe(y.id)
    expect(await db.select().from(sourceDocument).where(and(eq(sourceDocument.userId, u.id), eq(sourceDocument.fileHash, fileHash)))).toHaveLength(1)
  })

  it('a picture read by AI: charged once; the same picture again is the same source for 0 credits; a retry while the first is still being read waits (IN_PROGRESS)', async () => {
    const u = await fresh('dd4')
    const start = await balance(u.id)
    const pic = png(rid())
    const busyId = `busy-${rid()}-${rid()}`
    await reserveCredits(u.id, 4, 'read_image', `up:${busyId}`, { strict: true }) // the first copy of this request is still being read
    const waiting = await send(u.cookie, '/sources/image', pic, 'board.png', 'image/png', { requestId: busyId })
    expect(waiting.status).toBe(409)
    expect((await json(waiting)).error.code).toBe('IN_PROGRESS')
    expect(waiting.headers.get('Retry-After')).toBe('3')
    const first = await send(u.cookie, '/sources/image', pic, 'board.png', 'image/png', { requestId: `id-${rid()}-${rid()}` })
    expect(first.status).toBe(201)
    const a = (await json(first)).data
    expect(a.creditsCharged).toBe(4)
    const again = await send(u.cookie, '/sources/image', pic, 'board-copy.png', 'image/png', { requestId: `id-${rid()}-${rid()}` })
    expect(again.status).toBe(200)
    expect((await json(again)).data).toMatchObject({ id: a.id, creditsCharged: 0, reused: true })
    // the waiting copy, asked again, now gets the finished source
    const late = await send(u.cookie, '/sources/image', pic, 'board.png', 'image/png', { requestId: busyId })
    expect((await json(late)).data).toMatchObject({ id: a.id, creditsCharged: 0 })
    expect(await balance(u.id)).toBe(start - 4 - 4) // the picture once, plus the reservation this test made by hand
  })

  it('the Media library keeps one copy of a picture uploaded twice', async () => {
    const u = await fresh('dd5'); await setPlan(u.id, 'pro')
    const { id } = await makeDeck(u.id, 1)
    const pic = png(rid(), 32, 32)
    const up = async () => (await json(await send(u.cookie, `/presentations/${id}/images/upload`, pic, 'logo.png', 'image/png'))).data
    const a = await up()
    const b = await up()
    expect(b.assetId).toBe(a.assetId)
    expect(await db.select().from(generatedAsset).where(and(eq(generatedAsset.userId, u.id), eq(generatedAsset.fileHash, fileHashOf(pic))))).toHaveLength(1)
  })
})

describe('a new deck or a copy is made once per request id', () => {
  it('create: the same id after a lost answer gets the deck already made', async () => {
    const u = await fresh('cr1')
    const body = { blank: true, title: 'Board update', requestId: `new-${rid()}-${rid()}` }
    const a = await api(u.cookie, 'POST', '/presentations', body)
    expect(a.status).toBe(201)
    const made = (await json(a)).data.id
    const b = await api(u.cookie, 'POST', '/presentations', body)
    expect(b.status).toBe(201)
    expect(b.headers.get('X-Replayed')).toBe('1')
    expect((await json(b)).data.id).toBe(made)
    expect(await db.select().from(presentation).where(eq(presentation.userId, u.id))).toHaveLength(1)
    const other = await api(u.cookie, 'POST', '/presentations', { ...body, requestId: `new-${rid()}-${rid()}` })
    expect((await json(other)).data.id).not.toBe(made) // a new click is a new deck
  })

  it('duplicate: the same id gets the same copy; the id cannot be reused for another deck', async () => {
    const u = await fresh('cr2'); await setPlan(u.id, 'pro')
    const { id } = await makeDeck(u.id, 2)
    const other = await makeDeck(u.id, 1)
    const requestId = `dup-${rid()}-${rid()}`
    const a = (await json(await api(u.cookie, 'POST', `/presentations/${id}/duplicate`, { requestId }))).data
    const b = await api(u.cookie, 'POST', `/presentations/${id}/duplicate`, { requestId })
    expect(b.headers.get('X-Replayed')).toBe('1')
    expect((await json(b)).data.id).toBe(a.id)
    expect((await db.select().from(presentation).where(eq(presentation.userId, u.id))).length).toBe(3) // two made by the test, one copy
    const wrong = await api(u.cookie, 'POST', `/presentations/${other.id}/duplicate`, { requestId })
    expect(wrong.status).toBe(409)
    // without an id (an older page) it still works
    expect((await api(u.cookie, 'POST', `/presentations/${id}/duplicate`, {})).status).toBe(201)
  })
})

const haveFfmpeg = await ffmpegAvailable()
describe.skipIf(!haveFfmpeg)('a video upload continues instead of starting over', () => {
  const part = (cookie: string, jobId: string, n: number, bytes: Uint8Array) => app.request(`/api/v1/media/uploads/${jobId}/parts/${n}`, { method: 'PUT', headers: { Origin: origin, Cookie: cookie, 'Content-Type': 'application/octet-stream' }, body: bytes })
  it('the same file (key) again gets its job and the parts already received; a quiet upload of another file no longer blocks a new one', async () => {
    const u = await fresh('vr1')
    const size = 8 * 1024 * 1024 + 4096 // two parts
    const key = `vid-${rid()}-${rid()}`
    const a = (await json(await api(u.cookie, 'POST', '/media/uploads', { filename: 'talk.mp4', bytes: size, key }))).data
    expect(a).toMatchObject({ partsReceived: 0, status: 'uploading', resumed: false, partsTotal: 2 })
    expect((await part(u.cookie, a.id, 0, new Uint8Array(8 * 1024 * 1024))).status).toBe(200)
    // the connection dropped; the person presses Add source again with the same file
    const b = (await json(await api(u.cookie, 'POST', '/media/uploads', { filename: 'talk.mp4', bytes: size, key }))).data
    expect(b).toMatchObject({ id: a.id, partsReceived: 1, status: 'uploading', resumed: true })
    // another file while this one is still being sent: refused (it may be another tab)
    const other = await api(u.cookie, 'POST', '/media/uploads', { filename: 'other.mp4', bytes: size, key: `vid-${rid()}-${rid()}` })
    expect(other.status).toBe(429)
    // nobody has sent a part for two minutes: the new file replaces it
    await db.update(mediaJob).set({ updatedAt: new Date(Date.now() - 2 * 60_000) }).where(eq(mediaJob.id, a.id))
    const c = await api(u.cookie, 'POST', '/media/uploads', { filename: 'other.mp4', bytes: size, key: `vid-${rid()}-${rid()}` })
    expect(c.status).toBe(201)
    const [old] = await db.select().from(mediaJob).where(eq(mediaJob.id, a.id))
    expect(old).toMatchObject({ status: 'failed', error: 'Replaced by a newer upload.' })
  })
})
