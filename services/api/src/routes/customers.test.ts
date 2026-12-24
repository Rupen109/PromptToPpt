import { strFromU8, unzipSync } from 'fflate'
import { and, eq, isNull } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import type { Presentation, TextElement } from '@prompttoppt/validation'
import { app } from '../app.ts'
import { db } from '../db/index.ts'
import { customerList, customerRow, presentationMember, presentationVersion, shareLink, user } from '../db/schema.ts'
import { api, json, makeDeck, origin, setPlan, signUp } from '../test-utils.ts'

const LIST = { title: 'Leads', columns: ['Company', 'Contact', 'Price'], rows: [['Acme', 'Priya', '₹1,200'], ['Beta', 'Sam', '']], nameColumn: 'Company' }
/** an owner with a deck whose first slide greets {Company} and {Contact} */
async function setup(plan: 'gold' | 'premium' | 'pro' = 'gold', prefix = 'cus') {
  const owner = await signUp(prefix); await setPlan(owner.id, plan)
  const deck = await makeDeck(owner.id, 2)
  const doc = structuredClone(deck.doc) as Presentation
  const box = doc.slides[0]!.elements.find((e): e is TextElement => e.type === 'text')!
  box.paragraphs = [{ runs: [{ text: 'Hello {Company}, dear {Contact}' }] }]
  doc.slides[0]!.speakerNotes = 'Secret about {Company}'
  await db.update(presentationVersion).set({ document: doc }).where(eq(presentationVersion.presentationId, deck.id))
  const call = (method: string, path = '', body?: unknown, cookie = owner.cookie) => api(cookie, method, `/presentations/${deck.id}/customers${path}`, body)
  const list = async () => (await json(await call('GET'))).data.list
  const open = (url: string, headers: Record<string, string> = {}) => app.request(`/api/v1/public/share/${url.split('/s/')[1]}`, { headers })
  return { owner, deck, call, list, open, boxId: box.id }
}
const words = (doc: Presentation) => JSON.stringify(doc)

describe('one deck, many customers', () => {
  it('a list is saved, read back and changed; each customer gets a file and a link with their own words', async () => {
    const t = await setup()
    expect((await json(await t.call('GET'))).data).toEqual({ list: null, limit: 50 })
    expect((await t.call('PUT', '', LIST)).status).toBe(200)
    const l = await t.list()
    expect(l.rows.map((r: any) => r.values)).toEqual(LIST.rows)

    const file = await t.call('POST', `/rows/${l.rows[0].id}/pptx`)
    expect(file.status).toBe(200)
    expect(decodeURIComponent(file.headers.get('content-disposition')!)).toContain('Acme.pptx')
    const zip = unzipSync(new Uint8Array(await file.arrayBuffer()))
    expect(strFromU8(zip['ppt/slides/slide1.xml']!)).toContain('Hello Acme, dear Priya')
    expect(Object.entries(zip).filter(([n]) => n.endsWith('.xml')).map(([, b]) => strFromU8(b)).join('')).not.toContain('{Company}')

    const made = await json(await t.call('POST', '/links', {}))
    expect(made.data.made).toBe(2)
    const [a, b] = made.data.list.rows
    expect(a.link.url).not.toBe(b.link.url)
    const seen = await json(await t.open(b.link.url))
    expect(words(seen.data.document)).toContain('Hello Beta, dear Sam')
    expect(words(seen.data)).not.toMatch(/Acme|Priya|\{Company\}|Secret/)
    expect((await json(await t.call('POST', '/links', {}))).data.made).toBe(0) // asked again: nothing new, nothing changed

    // a cell corrected in the editor shows at once behind the link that was already sent
    await t.call('PATCH', `/rows/${b.id}`, { values: ['Beta Ltd', 'Samira', '9'] })
    expect(words((await json(await t.open(b.link.url))).data.document)).toContain('Hello Beta Ltd, dear Samira')
  })

  it('the ordinary link and the customers\' links live side by side and end separately; views are counted per customer', async () => {
    const t = await setup()
    await t.call('PUT', '', LIST)
    const own = (await json(await api(t.owner.cookie, 'POST', `/presentations/${t.deck.id}/share`))).data.url
    const rows = (await json(await t.call('POST', '/links', { password: 'letmein1' }))).data.list.rows
    expect((await json(await api(t.owner.cookie, 'GET', `/presentations/${t.deck.id}/share`))).data).toMatchObject({ url: own, hasPassword: false })
    expect(rows[0].link.hasPassword).toBe(true)
    expect((await t.open(rows[0].link.url)).status).toBe(401)
    const token = (u: string) => u.split('/s/')[1]!
    const unlocked = await json(await app.request(`/api/v1/public/share/${token(rows[0].link.url)}/unlock`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'letmein1' }) }))
    const access = { 'x-share-access': unlocked.data.access }
    expect((await t.open(rows[0].link.url, access)).status).toBe(200)
    await app.request(`/api/v1/public/share/${token(rows[0].link.url)}/analytics/start`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'user-agent': 'Mozilla/5.0 Chrome/124', ...access }, body: JSON.stringify({ vid: 'v'.repeat(20) }) })
    expect((await t.list()).rows.map((r: any) => r.link.views)).toEqual([1, 0])
    expect((await json(await api(t.owner.cookie, 'GET', `/presentations/${t.deck.id}/share`))).data.views).toBe(0)

    await api(t.owner.cookie, 'DELETE', `/presentations/${t.deck.id}/share`) // turning the ordinary link off leaves the customers' links
    expect((await t.open(own)).status).toBe(404); expect((await t.open(rows[0].link.url, access)).status).toBe(200)
    await t.call('DELETE', `/links?row=${rows[0].id}`)
    expect((await t.open(rows[0].link.url, access)).status).toBe(404); expect((await t.open(rows[1].link.url)).status).toBe(401)
    expect((await json(await t.call('DELETE', '/links'))).data.ended).toBe(1)
  })

  it('a corrected file keeps the links of the customers who are still in it, and ends the others', async () => {
    const t = await setup()
    await t.call('PUT', '', LIST)
    const [acme, beta] = (await json(await t.call('POST', '/links', {}))).data.list.rows
    const again = await json(await t.call('PUT', '', { ...LIST, columns: ['Contact', 'Company'], rows: [['Lee', 'Gamma'], ['Pooja', ' ACME ']] }))
    expect(again.data.endedLinks).toBe(1)
    expect(again.data.list.rows.map((r: any) => [r.values[1], r.link?.url ?? null])).toEqual([['Gamma', null], ['ACME', acme.link.url]])
    expect(words((await json(await t.open(acme.link.url))).data.document)).toContain('Hello ACME, dear Pooja')
    expect((await t.open(beta.link.url)).status).toBe(404)
    // two customers with one name cannot be told apart: no link may open the other one's offer
    expect((await json(await t.call('PUT', '', { ...LIST, rows: [['Acme', 'One', ''], ['Acme', 'Two', '']] }))).data).toMatchObject({ endedLinks: 1 })
    expect((await t.open(acme.link.url)).status).toBe(404)
  })

  it('a choice: another column for a gap, or the text left as it is', async () => {
    const t = await setup()
    await t.call('PUT', '', { ...LIST, columns: ['Client', 'Contact', 'Price'], nameColumn: 'Client' })
    const url = (await json(await t.call('POST', '/links', {}))).data.list.rows[0].link.url
    expect(words((await json(await t.open(url))).data.document)).toContain('Hello, dear Priya') // nobody matched {Company}: blank, never braces
    expect((await t.call('PATCH', '', { mapping: { company: 'Client', contact: null } })).status).toBe(200)
    expect(words((await json(await t.open(url))).data.document)).toContain('Hello Acme, dear {Contact}')
    expect((await t.call('PATCH', '', { nameColumn: 'Nope' })).status).toBe(422)
  })

  it('deleting the list, or the deck, deletes the customers for good and ends their links', async () => {
    const t = await setup()
    for (const how of ['list', 'deck']) {
      await t.call('PUT', '', LIST)
      const url = (await json(await t.call('POST', '/links', {}))).data.list.rows[0].link.url
      const [l] = await db.select().from(customerList).where(eq(customerList.presentationId, t.deck.id))
      if (how === 'list') expect((await json(await t.call('DELETE'))).data.list).toBeNull()
      else await api(t.owner.cookie, 'DELETE', `/presentations/${t.deck.id}`)
      expect((await t.open(url)).status).toBe(404)
      expect(await db.select().from(customerList).where(eq(customerList.presentationId, t.deck.id))).toEqual([])
      expect(await db.select().from(customerRow).where(eq(customerRow.listId, l!.id))).toEqual([])
      expect(await db.select().from(shareLink).where(and(eq(shareLink.presentationId, t.deck.id), isNull(shareLink.revokedAt)))).toEqual([])
    }
  })
})

describe('who may use it', () => {
  it('Pro is asked to upgrade before anything is read; Gold holds 50 customers, Premium 200', async () => {
    const t = await setup('pro')
    const form = new FormData(); form.append('file', new Blob(['Company\nAcme\n']), 'c.csv')
    const send = () => app.request(`/api/v1/presentations/${t.deck.id}/customers/read`, { method: 'POST', headers: { Cookie: t.owner.cookie, Origin: origin }, body: form })
    expect(await json(await send())).toMatchObject({ error: { code: 'UPGRADE_REQUIRED' } })
    expect((await t.call('PUT', '', LIST)).status).toBe(403)
    const many = (n: number) => ({ ...LIST, rows: Array.from({ length: n }, (_, i) => [`C${i}`, 'x', '']) })
    await setPlan(t.owner.id, 'gold')
    expect((await json(await send())).data.sheets).toEqual([{ name: 'c', columns: ['Company'], rows: [['Acme']], more: 0 }])
    expect((await t.call('PUT', '', many(50))).status).toBe(200)
    expect((await t.call('PUT', '', many(51))).status).toBe(429)
    expect((await t.list()).rows).toHaveLength(50)
    await setPlan(t.owner.id, 'premium')
    expect((await t.call('PUT', '', many(200))).status).toBe(200)
    expect((await t.call('PUT', '', many(201))).status).toBe(429)
  })
  it('after a downgrade: links already sent still open and can be ended, nothing new is made', async () => {
    const t = await setup()
    await t.call('PUT', '', LIST)
    const rows = (await json(await t.call('POST', '/links', {}))).data.list.rows
    await setPlan(t.owner.id, 'pro')
    expect((await t.open(rows[0].link.url)).status).toBe(200)
    expect((await t.call('POST', `/rows/${rows[0].id}/pptx`)).status).toBe(403)
    expect((await t.call('POST', '/links', {})).status).toBe(403)
    expect((await t.call('DELETE', '/links')).status).toBe(200)
    expect((await t.call('DELETE')).status).toBe(200)
  })
  it('a collaborator and a stranger never see the list; a row of another list is not found', async () => {
    const t = await setup(), other = await setup('gold', 'cuo')
    await t.call('PUT', '', LIST); await other.call('PUT', '', LIST)
    const mine = (await t.list()).rows[0].id
    const mail = (await db.select().from(user).where(eq(user.id, other.owner.id)))[0]!.email
    await api(t.owner.cookie, 'POST', `/presentations/${t.deck.id}/members`, { email: mail })
    const tok = (await db.select().from(presentationMember).where(eq(presentationMember.presentationId, t.deck.id)))[0]!.token
    await api(other.owner.cookie, 'POST', `/invites/${tok}/accept`)
    for (const [m, p, b] of [['GET', ''], ['PUT', '', LIST], ['PATCH', '', {}], ['DELETE', ''], ['POST', '/links', {}], ['DELETE', '/links'], ['POST', `/rows/${mine}/pptx`], ['PATCH', `/rows/${mine}`, { values: [] }], ['DELETE', `/rows/${mine}`]] as [string, string, unknown?][])
      expect((await t.call(m, p, b, other.owner.cookie)).status, `${m} ${p}`).toBe(404)
    for (const [m, p, b] of [['POST', `/rows/${mine}/pptx`], ['PATCH', `/rows/${mine}`, { values: [] }], ['DELETE', `/rows/${mine}`]] as [string, string, unknown?][]) expect((await other.call(m, p, b)).status).toBe(404)
    await other.call('DELETE', `/links?row=${mine}`)
    expect((await t.list()).rows).toHaveLength(2)
    expect((await app.request(`/api/v1/presentations/${t.deck.id}/customers`)).status).toBe(401)
  })
  it('a bad list is refused in plain words', async () => {
    const t = await setup()
    for (const bad of [{ ...LIST, rows: [] }, { ...LIST, nameColumn: 'Nope' }, { ...LIST, columns: ['A', 'A'] }, { ...LIST, rows: [['x'.repeat(1001)]] }]) {
      const r = await t.call('PUT', '', bad); expect(r.status).toBe(400); expect((await json(r)).error.message).toMatch(/customer|column|cell/i)
    }
  })
})
