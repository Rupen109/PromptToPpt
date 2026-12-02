import { afterEach, describe, expect, it } from 'vitest'
import { app } from '../app.ts'
import { linkTransport } from '../sources/link.ts'
import { and, eq } from 'drizzle-orm'
import { db } from '../db/index.ts'
import { presentationVersion } from '../db/schema.ts'
import { api, json, makeDeck, origin, signUp } from '../test-utils.ts'

/** a representative pricing page (headings, prose, a price table), served through the link transport: the page is read, split, stored and compared by the real code */
const pricing = (pro: string, extra = '') => `<!doctype html><html><head><title>Acme Pricing</title></head><body><main><article>
<h1>Acme pricing</h1>
<p>Simple pricing for every team that wants to present better, with no hidden fees at all.</p>
<p>The Pro plan costs ${pro} rupees a month and includes export to PowerPoint and PDF.</p>
<p>The Gold plan costs 700 rupees a month and adds brand kits, animations and priority support.</p>
${extra}
<table><caption>Plans</caption><thead><tr><th>Plan</th><th>Price (₹ per month)</th></tr></thead><tbody><tr><td>Pro</td><td>${pro}</td></tr><tr><td>Gold</td><td>700</td></tr><tr><td>Starter</td><td>0</td></tr></tbody></table>
</article></main></body></html>`
let html = pricing('300')
linkTransport.fetch = async () => new Response(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } })
afterEach(() => { html = pricing('300') })

const upload = (cookie: string, id: string, name: string, body: string, type = 'text/csv') => {
  const form = new FormData(); form.set('file', new File([body], name, { type }))
  return app.request(`/api/v1/sources/${id}/replace`, { method: 'POST', headers: { Origin: origin, Cookie: cookie }, body: form })
}

describe('source versions through the API', () => {
  it('a page fetched again: unchanged = no new version; changed = version 2 with what changed; the original is kept and comparable; strangers see nothing', async () => {
    const u = await signUp('sv1'); const other = await signUp('sv2')
    const made = await api(u.cookie, 'POST', '/sources/url', { url: 'https://shop.example.com/pricing' })
    expect(made.status).toBe(201)
    const v1 = (await json(made)).data.id

    const same = await json(await api(u.cookie, 'POST', `/sources/${v1}/refetch`))
    expect(same.data).toMatchObject({ changed: false, version: 1, id: v1 })

    html = pricing('350', '<p>A new Premium plan is now available for large organisations with many users.</p>')
    const changed = await api(u.cookie, 'POST', `/sources/${v1}/refetch`)
    expect(changed.status).toBe(201)
    const c = (await json(changed)).data
    expect(c).toMatchObject({ changed: true, version: 2 })
    expect(c.description).toMatch(/paragraphs: 1 added, 2 changed.*1 table changed/)
    const v2 = c.id

    const again = await json(await api(u.cookie, 'POST', `/sources/${v2}/refetch`)) // (from either version of the family)
    expect(again.data).toMatchObject({ changed: false, version: 2 })

    const versions = (await json(await api(u.cookie, 'GET', `/sources/${v1}/versions`))).data
    expect(versions.map((v: any) => [v.version, v.latest])).toEqual([[1, false], [2, true]])
    const diff = (await json(await api(u.cookie, 'GET', `/sources/${v2}/diff`))).data
    expect(diff.older.version).toBe(1); expect(diff.newer.version).toBe(2)
    expect(diff.tablesChanged[0].examples[0]).toMatchObject({ row: 'Pro', before: '300', after: '350' })
    expect(diff.modified[0].before.text).toContain('300 rupees'); expect(diff.modified[0].after.text).toContain('350 rupees')
    // the ORIGINAL is exactly what was read first
    const t1 = (await json(await api(u.cookie, 'GET', `/sources/${v1}/tables`))).data
    expect(t1[0].rows).toContainEqual(['Pro', '300'])
    const t2 = (await json(await api(u.cookie, 'GET', `/sources/${v2}/tables`))).data
    expect(t2[0].rows).toContainEqual(['Pro', '350'])

    for (const path of [`/sources/${v1}/versions`, `/sources/${v1}/diff`]) expect((await api(other.cookie, 'GET', path)).status).toBe(404)
    expect((await api(other.cookie, 'POST', `/sources/${v1}/refetch`)).status).toBe(404)
  })

  it('a page that cannot be fetched keeps every earlier version and says so; a file source cannot be "fetched again"', async () => {
    const u = await signUp('sv3')
    const v1 = (await json(await api(u.cookie, 'POST', '/sources/url', { url: 'https://shop.example.com/pricing' }))).data.id
    linkTransport.fetch = async () => new Response('forbidden', { status: 403 })
    const r = await api(u.cookie, 'POST', `/sources/${v1}/refetch`)
    expect(r.status).toBe(422); expect((await json(r)).error.code).toBe('FETCH_FAILED')
    expect((await json(await api(u.cookie, 'GET', `/sources/${v1}/versions`))).data).toHaveLength(1)
    linkTransport.fetch = async () => new Response(html, { status: 200, headers: { 'content-type': 'text/html' } })
    const form = new FormData(); form.set('file', new File(['Region,Revenue\nNorth,120\nSouth,95\nEast,150\n'], 'sales.csv', { type: 'text/csv' }))
    const csv = await app.request('/api/v1/sources/file', { method: 'POST', headers: { Origin: origin, Cookie: u.cookie }, body: form })
    const fileId = (await json(csv)).data.id
    expect((await api(u.cookie, 'POST', `/sources/${fileId}/refetch`)).status).toBe(422)
  })

  it('a file replaced by a new file: stored as version 2 (the first is kept); the same file again adds nothing; another kind of file is refused', async () => {
    const u = await signUp('sv4')
    const form = new FormData(); form.set('file', new File(['Region,Revenue\nNorth,120\nSouth,95\nEast,150\n'], 'sales.csv', { type: 'text/csv' }))
    const v1 = (await json(await app.request('/api/v1/sources/file', { method: 'POST', headers: { Origin: origin, Cookie: u.cookie }, body: form }))).data.id

    const csv2 = 'Region,Revenue\nNorth,125\nSouth,95\nEast,150\nWest,80\n'
    const r = await upload(u.cookie, v1, 'sales-updated.csv', csv2)
    expect(r.status).toBe(201)
    const d = (await json(r)).data
    expect(d).toMatchObject({ changed: true, version: 2 })
    expect((await json(await api(u.cookie, 'GET', `/sources/${v1}/tables`))).data[0].rows).toContainEqual(['North', '120']) // (the first version still says 120)
    expect((await json(await api(u.cookie, 'GET', `/sources/${d.id}/tables`))).data[0].rows).toContainEqual(['North', '125'])
    expect((await json(await upload(u.cookie, v1, 'again.csv', csv2))).data).toMatchObject({ changed: false, version: 2 })
    const wrong = await upload(u.cookie, v1, 'notes.txt', 'Just some plain notes about the quarter that are long enough to be read.', 'text/plain')
    expect(wrong.status).toBe(422); expect((await json(wrong)).error.code).toBe('WRONG_KIND')
  })

  it('the deck\'s source panel shows the version the deck uses and the newer one that exists, and the deck keeps its own until it is moved', async () => {
    const u = await signUp('sv5')
    const v1 = (await json(await api(u.cookie, 'POST', '/sources/url', { url: 'https://shop.example.com/pricing' }))).data.id
    const deck = await makeDeck(u.id, 2)
    await db.update(presentationVersion).set({ document: { ...deck.doc, sources: [{ id: v1, type: 'url', title: 'Acme Pricing', url: 'https://shop.example.com/pricing' }] } as never }).where(and(eq(presentationVersion.presentationId, deck.id), eq(presentationVersion.version, 1)))
    let reg = (await json(await api(u.cookie, 'GET', `/presentations/${deck.id}/sources`))).data[0]
    expect(reg).toMatchObject({ version: 1, canRefetch: true, canReplace: false }); expect(reg.newer).toBeUndefined()
    html = pricing('350')
    const v2 = (await json(await api(u.cookie, 'POST', `/sources/${v1}/refetch`))).data
    reg = (await json(await api(u.cookie, 'GET', `/presentations/${deck.id}/sources`))).data[0]
    expect(reg).toMatchObject({ id: v1, version: 1 }) // (the deck still cites version 1)
    expect(reg.newer).toMatchObject({ id: v2.id, version: 2 }); expect(reg.newer.change).toMatch(/changed/)
    expect(reg.retrievedAt).toBeTruthy()
  })
})
