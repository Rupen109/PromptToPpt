import { nanoid } from 'nanoid'
import { describe, expect, it } from 'vitest'
import { db } from '../db/index.ts'
import { presentationMember } from '../db/schema.ts'
import { api, json, makeDeck, rid, setPlan, signUp } from '../test-utils.ts'

/** Pass 4 of docs/EDITOR_RELIABILITY.md: the plan's slide limit is about ADDING slides, and the editor is told the limit it works under (the owner's). */
const save = async (cookie: string, id: string) => {
  const got = (await json(await api(cookie, 'GET', `/presentations/${id}`))).data
  return { got, put: (document: unknown) => api(cookie, 'PUT', `/presentations/${id}`, { baseRevision: got.revision, document }) }
}
/** the deck with `n` slides (copies of its first slide, new ids) */
const withSlides = (doc: any, n: number) => ({ ...doc, slides: Array.from({ length: n }, (_, i) => doc.slides[i] ?? { ...doc.slides[0], id: nanoid(12) }) })

describe('the slide limit', () => {
  it('the editor is told the limit; adding past it is refused with the upgrade code; a deck already over it (the plan changed) keeps its slides and can still be edited and trimmed', async () => {
    const u = await signUp('cap')
    const { id } = await makeDeck(u.id, 3)
    const { got, put } = await save(u.cookie, id)
    const max = got.maxSlides as number
    expect(max).toBeGreaterThan(3) // the Starter plan's limit, sent with the deck

    const over = await put(withSlides(got.document, max + 1))
    expect(over.status).toBe(403)
    expect((await json(over)).error).toMatchObject({ code: 'UPGRADE_REQUIRED', details: { feature: 'slides', limit: max } })

    // a bigger plan made a deck of max + 2 slides; then the plan went back to Starter
    await setPlan(u.id, 'pro')
    const big = await (await save(u.cookie, id)).put(withSlides(got.document, max + 2))
    expect(big.status).toBe(200)
    await setPlan(u.id, 'starter')
    const now = await save(u.cookie, id)
    expect(now.got.maxSlides).toBe(max)
    const renamed = await now.put({ ...now.got.document, title: 'Still editable' })
    expect(renamed.status).toBe(200) // (this was refused before: every save of an over-limit deck failed)
    const again = await save(u.cookie, id)
    expect((await again.put(withSlides(again.got.document, max + 3))).status).toBe(403) // adding more is still refused
    expect((await again.put(withSlides(again.got.document, max + 1))).status).toBe(200) // deleting one is fine, even while still over
  })

  it("a collaborator works under the OWNER's limit; a viewer is sent none (they change nothing)", async () => {
    const owner = await signUp('capo'); await setPlan(owner.id, 'pro')
    const ed = await signUp('cape')
    const vw = await signUp('capv')
    const { id } = await makeDeck(owner.id, 2)
    const member = (u: { id: string }, role: 'editor' | 'viewer') => ({ id: nanoid(), presentationId: id, email: `${u.id}@example.com`, emailCanonical: `${u.id}@example.com`.toLowerCase(), userId: u.id, role, status: 'active' as const, token: rid() + rid(), invitedBy: owner.id, expiresAt: new Date(Date.now() + 86_400_000) })
    await db.insert(presentationMember).values([member(ed, 'editor'), member(vw, 'viewer')])
    const own = (await json(await api(owner.cookie, 'GET', `/presentations/${id}`))).data.maxSlides
    const starter = (await json(await api(ed.cookie, 'GET', `/presentations/${(await makeDeck(ed.id, 1)).id}`))).data.maxSlides
    expect(own).toBeGreaterThan(starter)
    expect((await json(await api(ed.cookie, 'GET', `/presentations/${id}`))).data).toMatchObject({ role: 'editor', maxSlides: own })
    const asViewer = (await json(await api(vw.cookie, 'GET', `/presentations/${id}`))).data
    expect(asViewer.role).toBe('viewer')
    expect(asViewer.maxSlides).toBeUndefined()
  })
})
