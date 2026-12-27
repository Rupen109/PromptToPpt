import { eq } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { describe, expect, it } from 'vitest'
import { db } from '../db/index.ts'
import { presentation, session, user } from '../db/schema.ts'
import { api, json, signUp } from '../test-utils.ts'
import { daysBetween } from './signups.ts'

/** The test DB is shared and persists: every seeded account sits in a private window of days far in the past (unique per run). */
function windowOf() {
  const day0 = new Date(Date.UTC(1991, 0, 1) + Math.floor(Math.random() * 3650) * 864e5)
  const at = (dayOffset: number, hourUtc: number) => new Date(day0.getTime() + dayOffset * 864e5 + hourUtc * 36e5)
  const ymd = (dayOffset: number) => at(dayOffset, 0).toISOString().slice(0, 10)
  return { at, ymd, q: (days: number, tz = 'UTC') => `from=${at(0, 0).toISOString()}&to=${at(days, 0).toISOString()}&tz=${encodeURIComponent(tz)}` }
}
async function adminUser() {
  const u = await signUp('signups')
  await db.update(user).set({ role: 'admin' }).where(eq(user.id, u.id))
  return u
}
/** a customer who signed up at `createdAt`, with their decks and later sign-ins */
async function customer(createdAt: Date, decks: Date[] = [], signIns: Date[] = []) {
  const u = await signUp('signups')
  await db.update(user).set({ createdAt }).where(eq(user.id, u.id))
  await db.delete(session).where(eq(session.userId, u.id)) // the sign-up session is "today": keep only the seeded ones
  for (const d of decks) await db.insert(presentation).values({ id: nanoid(), userId: u.id, title: 'Deck', createdAt: d, updatedAt: d })
  for (const s of signIns) await db.insert(session).values({ id: nanoid(), token: nanoid(32), userId: u.id, expiresAt: new Date(s.getTime() + 864e5), createdAt: s, updatedAt: s })
  return u
}
const emailOf = async (id: string) => (await db.select({ e: user.email }).from(user).where(eq(user.id, id)))[0]!.e
const get = async (cookie: string, path: string) => {
  const res = await api(cookie, 'GET', `/admin/signups${path}`)
  expect(res.status, path).toBe(200)
  return (await json(res)).data
}

describe('owner sign-ups per day', () => {
  it('is admin-only; bad input is refused', async () => {
    const u = await signUp('signups'), admin = await adminUser()
    for (const p of ['/daily', '/people?day=2020-01-01', '/internal']) {
      expect((await api(u.cookie, 'GET', `/admin/signups${p}`)).status, p).toBe(403)
      expect((await api('', 'GET', `/admin/signups${p}`)).status, p).toBe(401)
    }
    expect((await api(u.cookie, 'POST', '/admin/signups/internal', { email: 'a@b.co', internal: true })).status).toBe(403)
    expect((await api(admin.cookie, 'GET', '/admin/signups/daily?tz=Not/AZone')).status).toBe(400)
    expect((await api(admin.cookie, 'GET', '/admin/signups/people?day=yesterday')).status).toBe(400)
    expect((await api(admin.cookie, 'POST', '/admin/signups/internal', { email: 'nobody-here@nowhere.invalid', internal: true })).status).toBe(404)
  })

  it('counts each day\'s new accounts, who made a presentation, and who came back; leaves our own accounts out', async () => {
    const admin = await adminUser()
    const w = windowOf()
    // day 0: A made one deck that day and one the next, and came back on day 2; B did nothing; ours made a deck (left out)
    const a = await customer(w.at(0, 9), [w.at(0, 10), w.at(1, 10)], [w.at(0, 9), w.at(2, 8)])
    const b = await customer(w.at(0, 11), [], [w.at(0, 11)])
    const ours = await customer(w.at(0, 12), [w.at(0, 13)])
    await db.update(user).set({ internal: true }).where(eq(user.id, ours.id))
    // day 1: C made a deck, signed in again only on the same day (not "came back")
    await customer(w.at(1, 9), [w.at(1, 9)], [w.at(1, 9), w.at(1, 15)])

    const d = await get(admin.cookie, `/daily?${w.q(3)}`)
    expect(d.days.map((x: any) => x.day)).toEqual([w.ymd(2), w.ymd(1), w.ymd(0)]) // newest first, quiet days included
    const at = (o: number) => d.days.find((x: any) => x.day === w.ymd(o))
    expect(at(0)).toEqual({ day: w.ymd(0), accounts: 2, madeDeck: 1, decks: 2, cameBack: 1, decksThatDay: 1 })
    expect(at(1)).toEqual({ day: w.ymd(1), accounts: 1, madeDeck: 1, decks: 1, cameBack: 0, decksThatDay: 2 })
    expect(at(2)).toEqual({ day: w.ymd(2), accounts: 0, madeDeck: 0, decks: 0, cameBack: 0, decksThatDay: 0 })
    expect(d.total).toEqual({ accounts: 3, madeDeck: 2, decks: 3, cameBack: 1, decksThatDay: 3 })
    expect(d.leftOut).toBeGreaterThanOrEqual(2) // ours + the admin

    const people = (await get(admin.cookie, `/people?day=${w.ymd(0)}&tz=UTC`)).items
    expect(people.map((p: any) => p.email).sort()).toEqual([await emailOf(a.id), await emailOf(b.id)].sort())
    const emailA = await emailOf(a.id)
    expect(people.find((p: any) => p.email === emailA)).toMatchObject({ decks: 2, cameBack: true })
    expect(people.find((p: any) => p.email !== emailA)).toMatchObject({ decks: 0, cameBack: false })

    const listed = (await get(admin.cookie, '/internal')).items
    const emailOurs = await emailOf(ours.id), emailAdmin = await emailOf(admin.id)
    expect(listed.find((x: any) => x.email === emailOurs)).toMatchObject({ listed: true, staff: false })
    expect(listed.find((x: any) => x.email === emailAdmin)).toMatchObject({ staff: true })
  })

  it('uses the owner\'s own calendar day, and the owner can move an account in and out of the left-out list', async () => {
    const admin = await adminUser()
    const w = windowOf()
    // 20:00 UTC is already the next day in India (UTC+5:30)
    const late = await customer(w.at(0, 20))
    expect((await get(admin.cookie, `/daily?${w.q(2)}`)).days.find((x: any) => x.day === w.ymd(0)).accounts).toBe(1)
    const india = await get(admin.cookie, `/daily?${w.q(2, 'Asia/Kolkata')}`)
    expect(india.days.find((x: any) => x.day === w.ymd(0))?.accounts ?? 0).toBe(0)
    expect(india.days.find((x: any) => x.day === w.ymd(1)).accounts).toBe(1)

    const email = await emailOf(late.id)
    expect((await api(admin.cookie, 'POST', '/admin/signups/internal', { email: email.toUpperCase(), internal: true })).status).toBe(200)
    expect((await get(admin.cookie, `/daily?${w.q(2)}`)).total.accounts).toBe(0)
    expect((await get(admin.cookie, '/internal')).items.find((x: any) => x.email === email)).toMatchObject({ listed: true, staff: false })
    expect((await api(admin.cookie, 'POST', '/admin/signups/internal', { email, internal: false })).status).toBe(200)
    expect((await get(admin.cookie, `/daily?${w.q(2)}`)).total.accounts).toBe(1)
  })
})

describe('daysBetween', () => {
  it('lists every local day once, across a clock change', () => {
    expect(daysBetween(new Date('2026-03-07T12:00:00Z'), new Date('2026-03-10T12:00:00Z'), 'America/New_York')).toEqual(['2026-03-07', '2026-03-08', '2026-03-09', '2026-03-10'])
    expect(daysBetween(new Date('2026-12-27T18:30:00Z'), new Date('2026-12-28T18:30:00Z'), 'Asia/Kolkata')).toEqual(['2026-12-28'])
  })
})
