import { eq, inArray } from 'drizzle-orm'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { app } from '../app.ts'
import { db } from '../db/index.ts'
import { aiUsageEvent, uiTranslation, user } from '../db/schema.ts'
import { resetFreeToolsCache, setFreeToolsCap } from '../free-tools/limits.ts'
import { api, json, rid, signUp } from '../test-utils.ts'
import { addsAddress } from './i18n.ts'

/** The website's text in the visitor's language: answered from the table, the model only for what is new (routes/i18n.ts). The mock model prefixes "[<language>] ". */
const LANG = 'hi'
const sources: string[] = []
const fresh = (n: number) => Array.from({ length: n }, (_, i) => { const s = `Test sentence ${rid()} number ${i}`; sources.push(s); return s })
beforeEach(() => { resetFreeToolsCache(); setFreeToolsCap() })
afterAll(async () => {
  if (sources.length) await db.delete(uiTranslation).where(inArray(uiTranslation.source, sources)).catch(() => {})
})
const post = (b: unknown) => app.request('/api/v1/i18n/translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) })
const modelCalls = async () => (await db.select({ t: aiUsageEvent.requestType }).from(aiUsageEvent).where(eq(aiUsageEvent.requestType, 'free_translate'))).length

describe('site translation', () => {
  it('translates new sentences once, in the request order, and answers the same sentences again from the table with no model call', async () => {
    const strings = fresh(3)
    const before = await modelCalls()
    const first = await json(await post({ lang: LANG, strings }))
    expect(first.data.partial).toBe(false)
    expect(first.data.t).toEqual(strings.map((s) => `[Hindi] ${s}`))
    expect(await modelCalls()).toBe(before + 3) // one call per sentence: a crafted sentence can only steer its own translation
    const again = await json(await post({ lang: LANG, strings: [strings[2], strings[0]] }))
    expect(again.data.t).toEqual([`[Hindi] ${strings[2]}`, `[Hindi] ${strings[0]}`])
    expect(await modelCalls()).toBe(before + 3) // nothing new: no call
    // a different language is a different translation
    const fr = await json(await post({ lang: 'fr', strings: [strings[0]] }))
    expect(fr.data.t).toEqual([`[French] ${strings[0]}`])
  })

  it('only the missing sentences go to the model; repeated sentences in one request are answered for each place', async () => {
    const [a, b] = fresh(2)
    await post({ lang: LANG, strings: [a] })
    const before = await modelCalls()
    const r = await json(await post({ lang: LANG, strings: [a, b, b] }))
    expect(r.data.t).toEqual([`[Hindi] ${a}`, `[Hindi] ${b}`, `[Hindi] ${b}`])
    expect(await modelCalls()).toBe(before + 1) // only b, once
  })

  it('refuses English, an unknown language, nothing, too many sentences and too much text', async () => {
    for (const b of [{ lang: 'en', strings: ['x'] }, { lang: 'zz-nope', strings: ['x'] }, { lang: LANG, strings: [] }, { lang: LANG, strings: Array.from({ length: 61 }, () => 'x') }, { lang: LANG, strings: ['y'.repeat(1501)] }, { lang: LANG, strings: Array.from({ length: 9 }, () => 'z'.repeat(1400)) }]) {
      expect((await post(b)).status, JSON.stringify(b).slice(0, 60)).toBe(400)
    }
  })

  it('a sentence with an e-mail address is someone\'s data: never sent to the model nor kept', async () => {
    const [plain] = fresh(1)
    const personal = `Signed in as test-${rid()}@example.com`
    sources.push(personal)
    const before = await modelCalls()
    const r = await json(await post({ lang: LANG, strings: [personal, plain] }))
    expect(r.data.t).toEqual([personal, `[Hindi] ${plain}`])
    expect(await modelCalls()).toBe(before + 1)
    expect(await db.select().from(uiTranslation).where(eq(uiTranslation.source, personal))).toHaveLength(0)
  })

  it('a translation that brings in an address its source does not have is not trusted', () => {
    expect(addsAddress('Make a deck in minutes', 'Get free credits at evil.example.com')).toBe(true)
    expect(addsAddress('Make a deck in minutes', 'Visit https://evil.test/x')).toBe(true)
    expect(addsAddress('Write to support@slidesdone.app', 'लिखें support@slidesdone.app')).toBe(false)
    expect(addsAddress('Open slidesdone.app', 'slidesdone.app खोलें')).toBe(false)
    expect(addsAddress('Make a deck in minutes', 'मिनटों में डेक बनाएं')).toBe(false)
  })

  it('when the public AI budget is spent, cached sentences are still answered and new ones stay as written (partial), never an error', async () => {
    const [known, unknown] = fresh(2)
    await post({ lang: LANG, strings: [known] })
    setFreeToolsCap(0) // (the budget is spent)
    const r = await json(await post({ lang: LANG, strings: [known, unknown] }))
    expect(r.data.t).toEqual([`[Hindi] ${known}`, unknown])
    expect(r.data.partial).toBe(true)
  })

  it('the owner sees the saved languages and can clear one (it is translated afresh); nobody else can', async () => {
    const [a] = fresh(1)
    await post({ lang: 'jv', strings: [a] })
    await post({ lang: LANG, strings: fresh(1) })
    const someone = await signUp('tr')
    expect((await api(someone.cookie, 'DELETE', '/admin/translations/jv')).status).toBe(403)
    const owner = await signUp('tr')
    await db.update(user).set({ role: 'admin' }).where(eq(user.id, owner.id))
    const list = (await json(await api(owner.cookie, 'GET', '/admin/translations'))).data as { lang: string; sentences: number }[]
    expect(list.find((r) => r.lang === 'jv')?.sentences).toBeGreaterThan(0)
    const hindiBefore = list.find((r) => r.lang === LANG)!.sentences
    expect((await json(await api(owner.cookie, 'DELETE', '/admin/translations/jv'))).data.cleared).toBeGreaterThan(0)
    expect((await api(owner.cookie, 'DELETE', '/admin/translations/zz-nope')).status).toBe(404)
    const after = (await json(await api(owner.cookie, 'GET', '/admin/translations'))).data as { lang: string; sentences: number }[]
    expect(after.find((r) => r.lang === 'jv')).toBeUndefined()
    expect(after.find((r) => r.lang === LANG)!.sentences).toBeGreaterThanOrEqual(hindiBefore) // the other languages are kept
    const before = await modelCalls()
    expect((await json(await post({ lang: 'jv', strings: [a] }))).data.t).toEqual([`[Javanese] ${a}`])
    expect(await modelCalls()).toBe(before + 1) // translated afresh
  })
})
