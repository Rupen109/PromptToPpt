import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { getTheme } from '@prompttoppt/theme'
import { db } from '../db/index.ts'
import { creditBalance, presentationVersion } from '../db/schema.ts'
import { api, json, makeDeck, rid, setPlan, signUp } from '../test-utils.ts'

const get = async (cookie: string, id: string) => (await json(await api(cookie, 'GET', `/presentations/${id}`))).data
const save = (cookie: string, id: string, baseRevision: number, document: unknown, extra: object = {}) => api(cookie, 'PUT', `/presentations/${id}`, { baseRevision, document, ...extra })
const balance = async (id: string) => (await db.select().from(creditBalance).where(eq(creditBalance.userId, id)))[0]!.balance
const edited = (doc: any, title: string) => ({ ...doc, title })

describe('save: optimistic concurrency + versions', () => {
  it('a save needs the current revision; a stale one gets 409 instead of overwriting', async () => {
    const u = await signUp('sv'); const { id } = await makeDeck(u.id)
    const a = await get(u.cookie, id)
    expect(a.revision).toBe(1)
    const ok = await save(u.cookie, id, 1, edited(a.document, 'Tab A'))
    expect(ok.status).toBe(200)
    expect((await json(ok)).data.revision).toBe(2)
    const stale = await save(u.cookie, id, 1, edited(a.document, 'Tab B'))
    expect(stale.status).toBe(409)
    expect((await json(stale)).error).toMatchObject({ code: 'CONFLICT', details: { currentRevision: 2 } })
    expect((await get(u.cookie, id)).document.title).toBe('Tab A') // nothing was overwritten
  })

  it('autosaves update the newest snapshot in place; explicit snapshots add history; restore never rewrites history', async () => {
    const u = await signUp('sv'); const { id } = await makeDeck(u.id)
    let { revision, document } = await get(u.cookie, id)
    for (const t of ['v-a', 'v-b', 'v-c']) {
      revision = (await json(await save(u.cookie, id, revision, edited(document, t)))).data.revision
    }
    const versionsAfterAutosaves = (await json(await api(u.cookie, 'GET', `/presentations/${id}/versions`))).data
    // v1 = the deck as generated (immutable); the first user save cuts v2; the next autosaves update v2 in place
    expect(versionsAfterAutosaves.map((v: any) => v.version)).toEqual([2, 1])

    const snap = await json(await save(u.cookie, id, revision, edited(document, 'milestone'), { snapshot: true }))
    revision = snap.data.revision
    expect(snap.data.version).toBe(3)
    revision = (await json(await save(u.cookie, id, revision, edited(document, 'after milestone')))).data.revision // updates v3 in place

    const versions = (await json(await api(u.cookie, 'GET', `/presentations/${id}/versions`))).data
    expect(versions.map((v: any) => v.version)).toEqual([3, 2, 1])

    const restored = await json(await api(u.cookie, 'POST', `/presentations/${id}/versions/1/restore`, { baseRevision: revision }))
    expect(restored.data.version).toBe(4) // a NEW latest version
    expect(restored.data.document.title).toBe('Test deck')
    expect((await get(u.cookie, id)).document.title).toBe('Test deck')
    const all = await db.select().from(presentationVersion).where(eq(presentationVersion.presentationId, id))
    expect(all).toHaveLength(4) // history preserved
    expect((await api(u.cookie, 'POST', `/presentations/${id}/versions/1/restore`, { baseRevision: 1 })).status).toBe(409) // stale
    expect((await api(u.cookie, 'POST', `/presentations/${id}/versions/99/restore`, { baseRevision: restored.data.revision })).status).toBe(404)
  })

  it('keepPrevious always keeps the server copy as a version of its own (recovery / conflict "keep both"), and is rate limited, never folded in', async () => {
    const u = await signUp('sv'); const { id } = await makeDeck(u.id)
    let { revision, document } = await get(u.cookie, id)
    revision = (await json(await save(u.cookie, id, revision, edited(document, 'theirs')))).data.revision // v2 = a recent autosave (normally updated in place)
    const kept = await json(await save(u.cookie, id, revision, edited(document, 'mine'), { keepPrevious: true }))
    expect(kept.data.version).toBe(3)
    const v2 = await db.select().from(presentationVersion).where(eq(presentationVersion.presentationId, id))
    expect(v2.find((v) => v.version === 2)!.document.title).toBe('theirs') // the other copy is still there, untouched
    expect(v2.find((v) => v.version === 3)!.document.title).toBe('mine')
    // "load the latest, keep mine": restore the version before mine on top; both stay in history
    const back = await json(await api(u.cookie, 'POST', `/presentations/${id}/versions/${kept.data.version - 1}/restore`, { baseRevision: kept.data.revision }))
    expect(back.data.document.title).toBe('theirs')
    revision = back.data.revision
    let limited: Response | null = null
    for (let i = 0; i < 8 && !limited; i++) {
      const r = await save(u.cookie, id, revision, edited(document, `k${i}`), { keepPrevious: true })
      if (r.status === 429) limited = r
      else revision = (await json(r)).data.revision
    }
    expect(limited?.status).toBe(429) // asked too often: refused (the client waits and retries), never a quiet in-place overwrite
    expect(limited?.headers.get('Retry-After')).toBe('20')
  })

  it('rejects invalid documents, mismatched ids, other users, and oversize payloads', async () => {
    const u = await signUp('sv'); const other = await signUp('sv'); const { id } = await makeDeck(u.id)
    const { document } = await get(u.cookie, id)
    expect((await save(u.cookie, id, 1, { nope: true })).status).toBe(400)
    expect((await save(u.cookie, id, 1, { ...document, id: 'someone-elses' })).status).toBe(400)
    expect((await save(u.cookie, id, 1, { ...document, slides: [] })).status).toBe(400)
    expect((await save(other.cookie, id, 1, document)).status).toBe(404)
    expect((await api(other.cookie, 'GET', `/presentations/${id}/versions`)).status).toBe(404)
    expect((await api(other.cookie, 'POST', `/presentations/${id}/versions/1/restore`, { baseRevision: 1 })).status).toBe(404)
    expect((await save(u.cookie, id, 1, { ...document, slides: [{ ...document.slides[0], speakerNotes: 'y'.repeat(6000) }] })).status).toBe(400) // schema limit
    expect((await save(u.cookie, id, 1, { junk: 'a'.repeat(5.2e6) })).status).toBe(413) // body limit (50 KB a slide at 100 slides)
  })

  it('plan limits hold on save: Starter cannot add slides past its limit; premium themes need Pro', async () => {
    const free = await signUp('sv')
    const small = await makeDeck(free.id, 3)
    const doc = (await get(free.cookie, small.id)).document
    // adding slides past the limit is refused (a deck already over it after a plan change can still be saved: routes/editor-edges.test.ts)
    const r = await save(free.cookie, small.id, 1, { ...doc, slides: Array.from({ length: 11 }, (_, i) => ({ ...doc.slides[i % 3], id: `extra${i}` })) })
    expect(r.status).toBe(403)
    expect((await json(r)).error.code).toBe('UPGRADE_REQUIRED')

    const forest = await save(free.cookie, small.id, 1, { ...doc, theme: getTheme('forest') })
    expect(forest.status).toBe(403)
    expect((await save(free.cookie, small.id, 1, { ...doc, theme: getTheme('slate') })).status).toBe(200)

    const pro = await signUp('sv'); await setPlan(pro.id, 'pro')
    const p = await makeDeck(pro.id, 3)
    expect((await save(pro.cookie, p.id, 1, { ...(await get(pro.cookie, p.id)).document, theme: getTheme('midnight') })).status).toBe(200)
  })

  it('object animations are on every plan; a Morph transition is Gold: Starter and Pro cannot add it, Gold can, and after a downgrade the deck keeps playing and Morph can be removed but not changed', async () => {
    const effect = (id: string, elementId: string) => ({ id, elementId, category: 'entrance', type: 'fade-in', start: 'click', duration: 600, delay: 0, easing: 'ease-out', repeat: 1, reverse: false })
    const withFx = (doc: any, ...effects: object[]) => ({ ...doc, slides: doc.slides.map((s: any, i: number) => (i === 0 ? { ...s, effects } : s)) })
    const withMorph = (doc: any, extra: object = {}) => ({ ...doc, slides: doc.slides.map((s: any, i: number) => (i === 0 ? { ...s, transition: { type: 'morph', duration: 1200, ...extra } } : s)) })
    for (const plan of ['starter', 'pro'] as const) {
      const u = await signUp('fx'); if (plan !== 'starter') await setPlan(u.id, plan)
      const { id } = await makeDeck(u.id, 2); const doc = (await get(u.cookie, id)).document
      const fx = await save(u.cookie, id, 1, withFx(doc, effect('a', doc.slides[0].elements[0].id)))
      expect(fx.status).toBe(200) // object effects are open to every plan
      const r = await save(u.cookie, id, 2, withMorph(doc))
      expect(r.status).toBe(403)
      expect((await json(r)).error).toMatchObject({ code: 'UPGRADE_REQUIRED', details: { feature: 'morph' } })
    }
    const gold = await signUp('fx'); await setPlan(gold.id, 'gold')
    const { id } = await makeDeck(gold.id, 2); let { document: doc, revision } = await get(gold.cookie, id)
    const saved = withMorph(doc)
    const ok = await save(gold.cookie, id, revision, saved)
    expect(ok.status).toBe(200)
    revision = (await json(ok)).data.revision
    await setPlan(gold.id, 'pro') // downgrade
    expect((await save(gold.cookie, id, revision, { ...saved, title: 'still fine' })).status).toBe(200) // saving the deck as it is
    revision += 1
    expect((await save(gold.cookie, id, revision, withMorph(doc, { duration: 2000 }))).status).toBe(403) // changing it
    expect((await save(gold.cookie, id, revision, doc)).status).toBe(200) // removing it
  })

  it('deleted decks disappear from the list and from reads', async () => {
    const u = await signUp('sv'); const { id } = await makeDeck(u.id)
    expect((await api(u.cookie, 'DELETE', `/presentations/${id}`)).status).toBe(200)
    expect((await api(u.cookie, 'GET', `/presentations/${id}`)).status).toBe(404)
    expect((await json(await api(u.cookie, 'GET', '/presentations'))).data.some((p: any) => p.id === id)).toBe(false)
  })
})

describe('GET /presentations/:id?since', () => {
  it('sends the saved document untouched; "only if changed" answers a few bytes when nothing changed and the deck when it did', async () => {
    const u = await signUp('since'); const { id, doc } = await makeDeck(u.id, 3)
    const full = await json(await api(u.cookie, 'GET', `/presentations/${id}`))
    expect(full.data).toMatchObject({ id, revision: 1, role: 'owner' })
    expect(full.data.document.slides.map((s: { id: string }) => s.id)).toEqual(doc.slides.map((s) => s.id))
    const same = await json(await api(u.cookie, 'GET', `/presentations/${id}?since=1`))
    expect(same).toEqual({ success: true, data: { unchanged: true, revision: 1 } })
    const older = await json(await api(u.cookie, 'GET', `/presentations/${id}?since=0`))
    expect(older.data.document.slides).toHaveLength(3)
    expect((await api(u.cookie, 'GET', `/presentations/${id}?since=abc`)).status).toBe(200) // nonsense is ignored: the deck comes back
    const stranger = await signUp('since')
    expect((await api(stranger.cookie, 'GET', `/presentations/${id}?since=1`)).status).toBe(404) // no information leaks through the cheap answer
  })
})

describe('AI edit', () => {
  const body = (slideId: string, extra: object = {}) => ({ slideId, command: 'shorten', requestId: `r-${rid()}-${rid()}`, ...extra })

  it('Starter (free) has AI edits on its own credits (owner 2026-12-03): charged its price, from its 150', async () => {
    const u = await signUp('ai'); const { id, doc } = await makeDeck(u.id)
    const r = await api(u.cookie, 'POST', `/presentations/${id}/ai-edit`, body(doc.slides[1]!.id))
    expect(r.status).toBe(200)
    const charged = (await json(r)).data.creditsCharged
    expect(charged).toBeGreaterThan(0)
    expect(await balance(u.id)).toBe(150 - charged)
  })

  it('Pro is stopped, not charged, when out of credits', async () => {
    const u = await signUp('ai'); await setPlan(u.id, 'pro'); const { id, doc } = await makeDeck(u.id)
    await api(u.cookie, 'GET', '/me/entitlements')
    await db.update(creditBalance).set({ balance: 1 }).where(eq(creditBalance.userId, u.id))
    const broke = await api(u.cookie, 'POST', `/presentations/${id}/ai-edit`, body(doc.slides[1]!.id))
    expect(broke.status).toBe(402)
    expect((await json(broke)).error.code).toBe('INSUFFICIENT_CREDITS')
    expect(await balance(u.id)).toBe(1)
  })

  it('only Premium picks the model: on Pro a requested premium model is ignored (the plan decides), no premium price is charged', async () => {
    const u = await signUp('ai'); await setPlan(u.id, 'pro'); const { id, doc } = await makeDeck(u.id)
    const models = (await json(await api(u.cookie, 'GET', '/models'))).data.models
    const premium = models.find((m: any) => m.tier === 'premium')?.id
    const r = await json(await api(u.cookie, 'POST', `/presentations/${id}/ai-edit`, body(doc.slides[1]!.id, premium ? { model: premium } : {})))
    expect(r.data.creditsCharged).toBe(4)
  })

  it('Pro: returns a validated same-layout patch, charges the tier price, and retries are charged once', async () => {
    const u = await signUp('ai'); await setPlan(u.id, 'pro'); const { id, doc } = await makeDeck(u.id)
    const slide = doc.slides[1]!
    const payload = body(slide.id)
    const r = await json(await api(u.cookie, 'POST', `/presentations/${id}/ai-edit`, payload))
    expect(r.data.content.layout).toBe(slide.layoutId)
    expect(r.data.content.title).toContain('✎')
    expect(r.data.creditsCharged).toBe(4)
    expect(await balance(u.id)).toBe(1150 - 4)
    await api(u.cookie, 'POST', `/presentations/${id}/ai-edit`, payload) // same requestId (client retry)
    expect(await balance(u.id)).toBe(1150 - 4)
  })

  it('respects locked slides and unknown slides; a failing model refunds the charge', async () => {
    const u = await signUp('ai'); await setPlan(u.id, 'pro'); const { id, doc } = await makeDeck(u.id)
    const locked = { ...doc, slides: doc.slides.map((s, i) => (i === 1 ? { ...s, locked: true } : s)) }
    expect((await save(u.cookie, id, 1, locked)).status).toBe(200)
    const l = await api(u.cookie, 'POST', `/presentations/${id}/ai-edit`, body(doc.slides[1]!.id))
    expect(l.status).toBe(409)
    expect((await json(l)).error.code).toBe('SLIDE_LOCKED')
    expect((await api(u.cookie, 'POST', `/presentations/${id}/ai-edit`, body('nope'))).status).toBe(404)

    await json(await api(u.cookie, 'GET', '/me/entitlements')) // ensure allowance granted
    const before = await balance(u.id)
    const fail = await api(u.cookie, 'POST', `/presentations/${id}/ai-edit`, body(doc.slides[2]!.id, { command: 'custom', argument: 'FAIL_PLEASE' }))
    expect(fail.status).toBe(503)
    expect(await balance(u.id)).toBe(before) // refunded
  })

  it("cannot edit another user's presentation", async () => {
    const owner = await signUp('ai'); const other = await signUp('ai'); await setPlan(other.id, 'pro')
    const { id, doc } = await makeDeck(owner.id)
    expect((await api(other.cookie, 'POST', `/presentations/${id}/ai-edit`, body(doc.slides[1]!.id))).status).toBe(404)
  })
})

describe('assistant chat keeps the undo record with the message', () => {
  it('saves it (and which undo records were later put back) and returns it on reload', async () => {
    const u = await signUp('chat')
    const { id } = await makeDeck(u.id)
    const undo = JSON.stringify({ id: 'u1', theme: null, contents: { s1: { layout: 'title', title: 'Old', speakerNotes: '', sources: [] } }, added: [], summary: ['Rewrote slide 1'] })
    const save = await api(u.cookie, 'POST', `/presentations/${id}/chat`, { messages: [{ role: 'user', text: 'shorten slide 1' }, { role: 'ai', reply: 'Done', applied: ['Rewrote slide 1'], notes: [], credits: 2, undo }, { role: 'ai', reply: 'Put back', applied: ['Put back my earlier change'], notes: [], credits: 0, revertedUndo: ['u1'] }] })
    expect(save.status).toBe(200)
    const rows = (await json(await api(u.cookie, 'GET', `/presentations/${id}/chat`))).data
    expect(rows).toHaveLength(3)
    expect(JSON.parse(rows[1].undo).id).toBe('u1')
    expect(rows[2].revertedUndo).toEqual(['u1'])
    const tooBig = await api(u.cookie, 'POST', `/presentations/${id}/chat`, { messages: [{ role: 'ai', reply: 'x', undo: 'x'.repeat(100_001) }] })
    expect(tooBig.status).toBe(400)
  })
  it('the buttons under an answer (a question\'s options, the next step, upgrade, a prepared action) come back after a reload; one too big is dropped, the message still saved', async () => {
    const u = await signUp('chatbtn')
    const { id } = await makeDeck(u.id)
    const options = [{ label: 'Yes, go ahead', reply: 'Yes, go ahead', confirm: { kind: 'proceed', tasks: [] } }, { label: 'No', reply: 'No' }]
    const save = await api(u.cookie, 'POST', `/presentations/${id}/chat`, { messages: [
      { role: 'ai', reply: 'I\'ll make these 3 changes… Go ahead?', applied: [], notes: [], credits: 0, options, continueWith: 'add a summary slide', upgrade: 'Morph is on the Gold plan.', askAbout: 'which slide', action: { kind: 'present', fromSlide: 2 } },
      { role: 'ai', reply: 'Big', applied: [], notes: [], credits: 0, options: [{ label: 'x', reply: 'x', confirm: { blob: 'y'.repeat(31_000) } }] },
    ] })
    expect(save.status).toBe(200)
    const rows = (await json(await api(u.cookie, 'GET', `/presentations/${id}/chat`))).data
    expect(rows[0]).toMatchObject({ options, continueWith: 'add a summary slide', upgrade: 'Morph is on the Gold plan.', askAbout: 'which slide', action: { kind: 'present', fromSlide: 2 } })
    expect(rows[1].reply).toBe('Big')
    expect(rows[1].options).toBeUndefined()
  })
})
