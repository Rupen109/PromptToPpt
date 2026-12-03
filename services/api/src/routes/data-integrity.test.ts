import { and, asc, eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { db } from '../db/index.ts'
import { creditBalance, creditLedger, presentation, presentationVersion } from '../db/schema.ts'
import { api, json, makeDeck, rid, setPlan, signUp } from '../test-utils.ts'

/**
 * Pass 5 of docs/EDITOR_RELIABILITY.md: the server's own guarantees, checked as invariants rather than single cases. A save either lands whole (and moves the revision
 * by exactly one) or changes nothing; racing saves never both win; history only grows where it should; every credit is accounted for in the ledger.
 */
const get = async (cookie: string, id: string) => (await json(await api(cookie, 'GET', `/presentations/${id}`))).data
const save = (cookie: string, id: string, baseRevision: number, document: unknown, extra: object = {}) => api(cookie, 'PUT', `/presentations/${id}`, { baseRevision, document, ...extra })
const versions = async (id: string) => db.select().from(presentationVersion).where(eq(presentationVersion.presentationId, id)).orderBy(asc(presentationVersion.version))
const row = async (id: string) => (await db.select().from(presentation).where(eq(presentation.id, id)))[0]!

describe('saves are all or nothing', () => {
  it('eight saves racing on the same revision: exactly one wins, the others get 409, and the stored deck is the winner\'s, whole', async () => {
    const u = await signUp('di1')
    const { id } = await makeDeck(u.id, 3)
    const base = await get(u.cookie, id)
    const tries = Array.from({ length: 8 }, (_, i) => ({ ...base.document, title: `Racer ${i}`, slides: base.document.slides.map((s: any) => ({ ...s, speakerNotes: `racer ${i}` })) }))
    const answers = await Promise.all(tries.map((d) => save(u.cookie, id, base.revision, d)))
    const codes = answers.map((r) => r.status).sort()
    expect(codes.filter((c) => c === 200)).toHaveLength(1)
    expect(codes.filter((c) => c === 409)).toHaveLength(7)
    const winner = tries[answers.findIndex((r) => r.status === 200)]!
    const now = await get(u.cookie, id)
    expect(now.revision).toBe(base.revision + 1)
    expect(now.document).toEqual(winner) // every field of one save, never a mix of two
  })

  it('a long run of saves with refusals mixed in: each accepted save moves the revision by one, each refused one changes nothing, and the last accepted is what is stored', async () => {
    const u = await signUp('di2')
    const { id } = await makeDeck(u.id, 3)
    let cur = await get(u.cookie, id)
    let last = cur.document
    let accepted = 0
    for (let i = 0; i < 24; i++) {
      const before = { revision: (await row(id)).revision, versions: (await versions(id)).length, doc: (await get(u.cookie, id)).document }
      const kind = i % 6
      const doc = { ...cur.document, title: `Step ${i}`, slides: cur.document.slides.map((s: any, k: number) => (k === i % 3 ? { ...s, speakerNotes: `note ${i}` } : s)) }
      const r =
        kind === 1 ? await save(u.cookie, id, cur.revision - 1, doc) // stale: someone saved first
        : kind === 3 ? await save(u.cookie, id, cur.revision, { ...doc, slides: [] }) // invalid document
        : kind === 5 ? await save(u.cookie, id, cur.revision, { ...doc, slides: Array.from({ length: 11 }, (_, k) => ({ ...doc.slides[k % 3], id: `x${k}` })) }) // past the Starter limit
        : await save(u.cookie, id, cur.revision, doc, i % 4 === 0 ? { snapshot: true } : {})
      if (r.status === 200) {
        accepted++
        expect((await json(r)).data.revision).toBe(before.revision + 1)
        last = doc
        cur = await get(u.cookie, id)
        expect(cur.document).toEqual(doc)
      } else {
        expect([409, 400, 403]).toContain(r.status)
        expect((await row(id)).revision).toBe(before.revision)
        expect((await versions(id)).length).toBe(before.versions)
        expect((await get(u.cookie, id)).document).toEqual(before.doc)
      }
    }
    expect(accepted).toBe(12)
    expect((await get(u.cookie, id)).document).toEqual(last)
  })
})

describe('history', () => {
  it('the deck as generated is never overwritten or pruned; the latest version always exists; a restore adds a version and removes none', async () => {
    const u = await signUp('di3')
    const { id, doc } = await makeDeck(u.id, 3)
    let cur = await get(u.cookie, id)
    for (let i = 0; i < 12; i++) {
      const r = await save(u.cookie, id, cur.revision, { ...cur.document, title: `Snap ${i}` }, { snapshot: true })
      expect(r.status).toBe(200)
      cur = await get(u.cookie, id)
    }
    const all = await versions(id)
    const generated = all.find((v) => v.createdBy === 'generation')
    expect(generated?.document).toEqual(doc) // untouched by twelve saves
    const p = await row(id)
    expect(all.some((v) => v.version === p.latestVersion)).toBe(true)
    expect(new Set(all.map((v) => v.version)).size).toBe(all.length)

    const restore = await api(u.cookie, 'POST', `/presentations/${id}/versions/${generated!.version}/restore`, { baseRevision: cur.revision })
    expect(restore.status).toBe(200)
    const after = await versions(id)
    expect(after.length).toBe(all.length + 1)
    for (const v of all) expect(after.some((x) => x.id === v.id && JSON.stringify(x.document) === JSON.stringify(v.document))).toBe(true) // nothing earlier changed or went
    expect((await get(u.cookie, id)).document.title).toBe(doc.title)
  })
})

describe('credits', () => {
  it('after charges, retries, duplicates sent at once and a failure: each request is charged at most once, the failure is refunded, and the ledger adds up to the balance', async () => {
    const u = await signUp('di4'); await setPlan(u.id, 'pro')
    const { id, doc } = await makeDeck(u.id, 3)
    await json(await api(u.cookie, 'GET', '/me/entitlements')) // the allowance is granted
    const edit = (slide: number, requestId: string, extra: object = {}) => api(u.cookie, 'POST', `/presentations/${id}/ai-edit`, { slideId: doc.slides[slide]!.id, command: 'shorten', requestId, ...extra })
    const once = `r-${rid()}-${rid()}`
    expect((await edit(1, once)).status).toBe(200)
    // a retry of the same request is refused, never run or charged again (this older one-slide route has no stored answer to hand back; the editor's own
    // assistant route does: routes/ai-assist replay, Pass 2)
    expect((await edit(1, once)).status).toBe(409)
    const dup = `r-${rid()}-${rid()}`
    const burst = await Promise.all(Array.from({ length: 5 }, () => edit(2, dup))) // a double click and a flaky network: five copies at once
    expect(burst.map((r) => r.status).sort()).toEqual([200, 409, 409, 409, 409])
    expect((await edit(0, `r-${rid()}-${rid()}`, { command: 'custom', argument: 'FAIL_PLEASE' })).status).toBe(503)

    const ledger = await db.select().from(creditLedger).where(eq(creditLedger.userId, u.id)).orderBy(asc(creditLedger.createdAt))
    const [bal] = await db.select().from(creditBalance).where(eq(creditBalance.userId, u.id))
    expect(ledger.reduce((a, r) => a + r.delta, 0)).toBe(bal!.balance + bal!.extra) // every credit accounted for
    const reserves = ledger.filter((r) => r.reason === 'reserve')
    const refunds = ledger.filter((r) => r.reason === 'refund')
    for (const ref of [once, dup]) expect(reserves.filter((r) => r.refId?.includes(ref))).toHaveLength(1) // charged once per request, however many copies came
    expect(reserves).toHaveLength(3) // two requests that ran, one that failed
    expect(refunds).toHaveLength(1)
    expect(refunds[0]!.delta).toBe(-reserves.find((r) => !r.refId?.includes(once) && !r.refId?.includes(dup))!.delta) // the failure got exactly its charge back
    expect(ledger.every((r) => r.balanceAfter >= 0)).toBe(true)
    expect(await db.select().from(creditLedger).where(and(eq(creditLedger.userId, u.id), eq(creditLedger.reason, 'clawback')))).toHaveLength(0)
  })
})
