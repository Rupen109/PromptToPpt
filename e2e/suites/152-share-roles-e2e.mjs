import { API, EDITOR, WEB, expect, launch, suite } from '../lib.mjs'
import { api, newDeck, openDeck, person, plan, tsx } from '../kits-lib.mjs'

/**
 * SHARING, the parts the other sharing suites do not cover (owner QA request 2026-12-11: "one person shares to another, the other can edit, at the same time, check
 * everything"). Covered elsewhere and run alongside: 17-collab (links, passwords, expiry, invite → accept → edit, remove), 18-live (presence, pointers, text
 * locks, live merge, per-person undo, access ends live), 28-comments, 29-share-analytics, 45-share-link, 130 (a viewer's menus).
 * Here, with three real accounts (owner on Pro, an editor, a viewer) through the real invitation flow:
 *  - both invitees find the deck under "Shared with me"; the owner's editor and the editor's editor are open AT THE SAME TIME and a slide added by one appears for the other
 *  - a viewer is refused every change BY THE SERVER (save, rename, delete, invite), but may comment
 *  - the owner turns the editor into a viewer WHILE their editor is open: it turns read-only at once and the server refuses their save; and back again
 *  - a collaborator cannot share, invite or delete; a viewer can leave the deck themselves
 *  - Pro allows 3 collaborators: the 4th invitation is refused in words
 *  - the owner's plan losing collaboration pauses collaborators (plain message), and restoring it brings access back
 *  - the owner deletes the deck while the editor has it open: the editor is told plainly and the deck leaves "Shared with me"
 * No AI is used.
 *   E2E_WEB=http://localhost:3100 node e2e/run.mjs 152-share-roles-e2e   (the API must run with TURNSTILE_SECRET_KEY= and REQUIRE_EMAIL_VERIFICATION=false)
 */
const invite = async (owner, P, id, role) => {
  const r = await api.post(owner, `/presentations/${id}/members`, { email: P.email, role })
  expect(r.status < 300, `invite ${r.status} ${JSON.stringify(r.body)}`)
  const a = await api.post(P, `/invites/${tsx(`scripts/qa-invite-token.ts ${P.email}`)}/accept`)
  expect(a.status < 300, `accept ${a.status}`)
}
const thumbs = (p) => p.locator('[data-testid^="thumb-"]').count()
const deckOf = async (P, id) => api.get(P, `/presentations/${id}`)
/** a save exactly as the editor sends it: the current document at the current revision */
const save = async (P, id, change = (d) => d) => {
  const cur = await deckOf(P, id)
  if (cur.status !== 200) return cur
  return api.put ? api.put(P, `/presentations/${id}`, { baseRevision: cur.data.revision, document: change(cur.data.document) }) : null
}

export default async function () {
  const s = suite('152-share-roles-e2e')
  const b = await launch()
  // kits-lib has no PUT helper: the same call shape as its others
  api.put = async (A, path, data) => { const r = await A.ctx.request.fetch(`${API}/api/v1${path}`, { method: 'PUT', headers: { Origin: WEB, 'Content-Type': 'application/json' }, data }); let body = null; try { body = await r.json() } catch { /* empty */ } return { status: r.status(), body, data: body?.data } }
  try {
    const A = await person(b, 'share-owner', 'pro')
    const E = await person(b, 'share-editor')
    const V = await person(b, 'share-viewer')
    const id = await newDeck(A, 'Quarterly plan (shared)')

    await s.check('setup: the owner invites an editor and a viewer; both accept, and both find the deck under "Shared with me" with their role', null, async () => {
      await invite(A, E, id, 'editor')
      await invite(A, V, id, 'viewer')
      const members = (await api.get(A, `/presentations/${id}/members`)).data
      const list = Array.isArray(members) ? members : members?.members ?? []
      expect(list.length === 2, `owner sees ${list.length} members`)
      for (const [P, role] of [[E, 'editor'], [V, 'viewer']]) {
        const shared = (await api.get(P, '/shared')).data
        const rows = Array.isArray(shared) ? shared : shared?.items ?? shared?.presentations ?? []
        const row = rows.find((x) => x.id === id)
        expect(row, `${role} does not see the deck under Shared with me`)
        expect(!row.role || row.role === role, `${role} is listed as ${row.role}`)
      }
      await E.p.goto(`${EDITOR}/shared`, { waitUntil: 'networkidle' })
      await E.p.getByText('Quarterly plan (shared)').first().waitFor({ timeout: 15000 })
    })

    await s.check('at the same time: owner and editor have the deck open; a slide the editor adds appears in the owner\'s editor without a reload, and the reverse', null, async () => {
      await openDeck(A.p, id); await openDeck(E.p, id)
      const start = await thumbs(A.p)
      expect(start === (await thumbs(E.p)), 'they open with a different number of slides')
      await E.p.getByRole('button', { name: '+ New slide' }).click()
      await A.p.waitForFunction((n) => document.querySelectorAll('[data-testid^="thumb-"]').length === n, start + 1, { timeout: 20000 })
      await A.p.getByRole('button', { name: '+ New slide' }).click()
      await E.p.waitForFunction((n) => document.querySelectorAll('[data-testid^="thumb-"]').length === n, start + 2, { timeout: 20000 })
      // and it is really saved: a fresh read from the server has both
      await A.p.waitForTimeout(2500)
      expect((await deckOf(A, id)).data.document.slides.length === start + 2, 'the two new slides are not both saved')
    })

    await s.check('viewer: opens the deck read-only (view-only badge, no New slide) and the SERVER refuses every change; a comment is allowed', null, async () => {
      await openDeck(V.p, id)
      await V.p.getByTestId('view-only').waitFor({ timeout: 15000 })
      expect((await V.p.getByRole('button', { name: '+ New slide' }).count()) === 0, 'the viewer is offered New slide')
      const sv = await save(V, id, (d) => ({ ...d, title: 'Viewer was here' }))
      expect(sv.status === 403, `viewer save answered ${sv.status}`)
      expect((await deckOf(A, id)).data.document.title !== 'Viewer was here', 'the viewer changed the deck')
      expect((await api.del(V, `/presentations/${id}`)).status >= 400, 'the viewer could delete the deck')
      expect((await api.post(V, `/presentations/${id}/members`, { email: 'someone@example.com', role: 'editor' })).status >= 400, 'the viewer could invite')
      const slideId = (await deckOf(V, id)).data.document.slides[0].id
      const c = await api.post(V, `/presentations/${id}/comments`, { slideId, body: 'Viewer note: check the numbers on this slide.' })
      expect(c.status < 300, `viewer comment answered ${c.status}`)
    })

    await s.check('role change while open: the owner turns the editor into a viewer → their open editor turns read-only at once and the server refuses their save; turned back → editable again', null, async () => {
      await openDeck(E.p, id)
      await E.p.getByRole('button', { name: '+ New slide' }).waitFor({ timeout: 15000 })
      const members = (await api.get(A, `/presentations/${id}/members`)).data
      const m = (Array.isArray(members) ? members : members.members).find((x) => x.email === E.email)
      expect((await api.patch(A, `/presentations/${id}/members/${m.id}`, { role: 'viewer' })).status === 200, 'role change refused')
      await E.p.getByTestId('view-only').waitFor({ timeout: 15000 })
      expect((await E.p.getByRole('button', { name: '+ New slide' }).count()) === 0, 'New slide still offered after becoming a viewer')
      expect((await save(E, id)).status === 403, 'the server still accepts their save')
      expect((await api.patch(A, `/presentations/${id}/members/${m.id}`, { role: 'editor' })).status === 200, 'role change back refused')
      await E.p.getByRole('button', { name: '+ New slide' }).waitFor({ timeout: 15000 })
      expect((await save(E, id)).status === 200, 'the server refuses their save after becoming an editor again')
    })

    await s.check('a collaborator cannot share, invite or delete the deck (the server refuses)', null, async () => {
      expect((await api.post(E, `/presentations/${id}/share`, {})).status >= 400, 'the editor could make a share link')
      expect((await api.post(E, `/presentations/${id}/members`, { email: 'friend@example.com', role: 'editor' })).status >= 400, 'the editor could invite')
      expect((await api.del(E, `/presentations/${id}`)).status >= 400, 'the editor could delete the deck')
      expect((await deckOf(A, id)).status === 200, 'the deck is gone')
    })

    await s.check('a viewer can leave the deck themselves: it leaves "Shared with me" and no longer opens', null, async () => {
      expect((await api.del(V, `/presentations/${id}/members/me`)).status === 200, 'leaving refused')
      const shared = (await api.get(V, '/shared')).data
      const rows = Array.isArray(shared) ? shared : shared?.items ?? shared?.presentations ?? []
      expect(!rows.some((x) => x.id === id), 'still listed after leaving')
      expect((await deckOf(V, id)).status === 404, 'still opens after leaving')
    })

    await s.check('Pro allows 3 collaborators: the 4th invitation is refused in words', null, async () => {
      // the editor counts as one; two more invitations fill Pro's three, the next is refused
      for (const n of [1, 2]) expect((await api.post(A, `/presentations/${id}/members`, { email: `extra${n}-${Date.now()}@example.com`, role: 'viewer' })).status < 300, `invitation ${n + 1} refused`)
      const r = await api.post(A, `/presentations/${id}/members`, { email: `extra3-${Date.now()}@example.com`, role: 'viewer' })
      expect(r.status >= 400 && r.body?.error?.message?.length > 10, `4th invitation answered ${r.status} ${JSON.stringify(r.body)}`)
    })

    await s.check('the owner\'s plan losing collaboration pauses collaborators with a plain message; restoring the plan brings access back', null, async () => {
      plan(A.email, 'starter')
      const paused = await deckOf(E, id)
      expect(paused.status === 403 && /paused|plan/i.test(paused.body?.error?.message ?? ''), `collaborator got ${paused.status} ${JSON.stringify(paused.body)}`)
      plan(A.email, 'pro')
      expect((await deckOf(E, id)).status === 200, 'access did not come back with the plan')
    })

    await s.check('the owner deletes the deck while the editor has it open: the editor is told plainly (no broken page), and it leaves "Shared with me"', null, async () => {
      await openDeck(E.p, id)
      expect((await api.del(A, `/presentations/${id}`)).status < 300, 'owner delete refused')
      // their next action reaches the server: a reload shows the plain message
      await E.p.reload({ waitUntil: 'networkidle' })
      await E.p.getByText(/Presentation not found|no longer|was deleted/i).first().waitFor({ timeout: 15000 })
      const shared = (await api.get(E, '/shared')).data
      const rows = Array.isArray(shared) ? shared : shared?.items ?? shared?.presentations ?? []
      expect(!rows.some((x) => x.id === id), 'the deleted deck is still under Shared with me')
    })
  } finally {
    await b.close()
  }
  return s.done()
}
