import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { app } from '../app.ts'
import { db } from '../db/index.ts'
import { shareViewer } from '../db/schema.ts'
import { api, json, makeDeck, setPlan, signUp } from '../test-utils.ts'
import { issueShareAccess, readShareAccess } from '../security/passwords.ts'

/** Asking visitors for their email address before a shared deck opens (decks/share-gate.ts) */
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
const post = async (path: string, body: unknown, o: { cookie?: string; access?: string } = {}) => {
  const r = await app.request(`/api/v1/public${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'user-agent': UA, ...(o.cookie ? { Cookie: o.cookie } : {}), ...(o.access ? { 'x-share-access': o.access } : {}) }, body: JSON.stringify(body) })
  return { status: r.status, ...(await json(r)) }
}
const vid = (n: string) => n.padEnd(20, 'x')

async function gated(more: Record<string, unknown> = {}) {
  const owner = await signUp('gate'); await setPlan(owner.id, 'pro')
  const deck = await makeDeck(owner.id, 3), path = `/presentations/${deck.id}`
  const made = await json(await api(owner.cookie, 'POST', `${path}/share`, { asksEmail: true, ...more }))
  const token = made.data.url.split('/s/')[1] as string
  const open = async (access?: string) => { const r = await app.request(`/api/v1/public/share/${token}`, { headers: access ? { 'x-share-access': access } : {} }); return { status: r.status, ...(await json(r)) } }
  const unlock = (body: unknown, cookie?: string) => post(`/share/${token}/unlock`, body, cookie ? { cookie } : {})
  const viewers = () => db.select().from(shareViewer).where(eq(shareViewer.presentationId, deck.id))
  const dash = async () => (await json(await api(owner.cookie, 'GET', `${path}/analytics?days=30`))).data
  return { owner, deck, path, token, made, open, unlock, viewers, dash }
}

describe('a shared link that asks for an email address', () => {
  it('stays shut without one, says what it asks for, and opens with one', async () => {
    const t = await gated()
    expect(t.made.data).toMatchObject({ asksEmail: true, hasPassword: false })
    expect(await t.open()).toMatchObject({ status: 401, error: { code: 'EMAIL_REQUIRED', details: { asks: { email: true, password: false } } } })
    for (const email of [undefined, '', 'nobody', 'a@b']) expect(await t.unlock({ email })).toMatchObject({ status: 400, error: { code: 'EMAIL_INVALID' } })
    expect(await t.viewers()).toHaveLength(0)
    const r = await t.unlock({ email: ' Meera@Shop.example ' })
    expect(await t.open(r.data.access)).toMatchObject({ status: 200, data: { title: expect.any(String) } })
    expect(await t.viewers()).toMatchObject([{ email: 'Meera@Shop.example', opens: 1 }])
  })
  it('the same person coming back is one line on the list', async () => {
    const t = await gated()
    await t.unlock({ email: 'meera@shop.example' }); await t.unlock({ email: 'MEERA@shop.example' })
    await Promise.all([1, 2, 3].map(() => t.unlock({ email: 'ravi@shop.example' })))
    expect((await t.viewers()).map((v) => [v.email, v.opens]).sort()).toEqual([['meera@shop.example', 2], ['ravi@shop.example', 3]])
  })
  it('with a password too: both at once, and a wrong password puts nobody on the list', async () => {
    const t = await gated({ password: 'secret-pass' })
    expect(await t.open()).toMatchObject({ status: 401, error: { code: 'PASSWORD_REQUIRED', details: { asks: { email: true, password: true } } } })
    expect(await t.unlock({ email: 'a@shop.example', password: 'wrong' })).toMatchObject({ status: 401, error: { code: 'WRONG_PASSWORD' } })
    expect(await t.unlock({ password: 'secret-pass' })).toMatchObject({ status: 400, error: { code: 'EMAIL_INVALID' } })
    expect(await t.viewers()).toHaveLength(0)
    expect((await t.open((await t.unlock({ email: 'a@shop.example', password: 'secret-pass' })).data.access)).status).toBe(200)
  })
  it('a proof cannot be made up, moved to another link, or carried from before the question was asked', async () => {
    const t = await gated(), other = await gated()
    const access = (await t.unlock({ email: 'a@shop.example' })).data.access as string
    expect((await other.open(access)).status).toBe(401)
    const [exp, viewer, mac] = access.split('.')
    for (const bad of [`${exp}.someone.${mac}`, `${Number(exp) + 1}.${viewer}.${mac}`, `${exp}.${mac}`, 'x', `${access}.y`]) expect((await t.open(bad)).status, bad).toBe(401)
    expect((await t.open(issueShareAccess(t.token, null))).status).toBe(401) // in, but nobody said who
    expect(readShareAccess(issueShareAccess(t.token, null, 'v', Date.now() - 13 * 3600_000), t.token, null)).toBeNull() // twelve hours are over
  })
  it('the owner is let in and never listed', async () => {
    const t = await gated()
    const r = await t.unlock({ email: 'me@shop.example' }, t.owner.cookie)
    expect((await t.open(r.data.access)).status).toBe(200)
    expect(await t.viewers()).toHaveLength(0)
  })
  it('the owner sees who looked, for how long and how far; two people on one computer are two visits', async () => {
    const t = await gated()
    const a = (await t.unlock({ email: 'a@shop.example' })).data.access, b = (await t.unlock({ email: 'b@shop.example' })).data.access
    expect((await post(`/share/${t.token}/analytics/start`, { vid: vid('one') })).status).toBe(404) // not in: nothing is recorded
    const v = (await post(`/share/${t.token}/analytics/start`, { vid: vid('one') }, { access: a })).data.viewId
    expect((await post(`/share/${t.token}/analytics/start`, { vid: vid('one') }, { access: b })).data.viewId).not.toBe(v)
    await post(`/share/${t.token}/analytics/ping`, { viewId: v, vid: vid('one'), slides: t.deck.doc.slides.map((s) => ({ id: s.id, ms: 2000 })) }, { access: a })
    const d = await t.dash()
    expect(d.totals.views).toBe(2)
    expect(d.people.find((p: { email: string }) => p.email === 'a@shop.example')).toMatchObject({ opens: 1, seconds: 6, slidesReached: 3, completed: true })
    expect(d.people.find((p: { email: string }) => p.email === 'b@shop.example')).toMatchObject({ seconds: 0, completed: false })
    expect(d.recent.map((r: { email: string }) => r.email).sort()).toEqual(['a@shop.example', 'b@shop.example'])
  })
  it('"clear analytics" takes the addresses too, and a visitor still reading is counted without one', async () => {
    const t = await gated()
    const a = (await t.unlock({ email: 'a@shop.example' })).data.access
    await api(t.owner.cookie, 'DELETE', `${t.path}/analytics`)
    expect(await t.viewers()).toHaveLength(0)
    expect((await t.open(a)).status).toBe(200)
    expect((await post(`/share/${t.token}/analytics/start`, { vid: vid('one') }, { access: a })).data.viewId).toBeTruthy()
    expect((await t.dash()).recent).toMatchObject([{ email: null }])
  })
  it('asking needs the plan; to stop asking never does', async () => {
    const t = await gated()
    await setPlan(t.owner.id, 'starter')
    expect((await json(await api(t.owner.cookie, 'PATCH', `${t.path}/share`, { asksEmail: false }))).data).toMatchObject({ asksEmail: false })
    expect((await t.open()).status).toBe(200)
    const no = await api(t.owner.cookie, 'PATCH', `${t.path}/share`, { asksEmail: true })
    expect(no.status).toBe(403); expect((await json(no)).error.code).toBe('UPGRADE_REQUIRED')
  })
})
