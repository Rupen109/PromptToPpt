import { randomUUID } from 'node:crypto'
import { API, expect, launch, suite } from '../lib.mjs'
import { JSON_HEADERS, api, newDeck, openDeck, person } from '../kits-lib.mjs'

/**
 * Edit with AI answers you can trust (docs/EDIT_WITH_AI_AUDIT.md, pass A), in a real browser with ONE real AI call:
 *  - the panel closed and opened again while a request runs: no second request can be sent, the earlier-requests check does not offer the answer this page is already
 *    applying, the answer shows in the chat when it comes, and the change is made once;
 *  - the chat's Undo under that answer, after a hand edit on another slide: only the answer is put back, the hand edit stays (it used to undo the hand edit).
 */
const ASSIST = /\/api\/v1\/presentations\/[^/]+\/ai-assist$/
const box = (p) => p.getByLabel('Message to the AI assistant')
const panelOpen = async (p) => { if (!(await p.locator('aside[aria-label="AI assistant"]').count())) await p.getByRole('button', { name: 'Edit with AI' }).click(); await box(p).waitFor({ timeout: 15000 }) }
const saved = (p, ms = 30000) => p.waitForFunction(() => /^Saved$/.test(document.querySelector('[data-testid="save-status"]')?.textContent?.trim() ?? ''), null, { timeout: ms })
const slideText = async (A, id, i) => JSON.stringify((await api.get(A, `/presentations/${id}`)).data.document.slides[i])
const TITLE = 'Trust check title'

export default async function () {
  const s = suite('132-ai-trust')
  const b = await launch()
  try {
    const A = await person(b, 'aitrust', 'premium')
    const p = A.p
    const id = await newDeck(A, 'Trust deck')
    const g = (await api.get(A, `/presentations/${id}`)).data
    const doc = { ...g.document, slides: [0, 1, 2].map((k) => g.document.slides[k] ?? { ...structuredClone(g.document.slides[0]), id: randomUUID().replace(/-/g, '').slice(0, 12) }) }
    expect((await A.ctx.request.fetch(`${API}/api/v1/presentations/${id}`, { method: 'PUT', headers: JSON_HEADERS, data: { baseRevision: g.revision, document: doc } })).ok(), 'setup')
    await openDeck(p, id)

    await s.check('the panel closed and opened again mid-request: nothing else can be sent, nothing offered twice, the answer shows and is made once', p, async () => {
      let posts = 0
      p.on('request', (r) => { if (ASSIST.test(r.url()) && r.method() === 'POST') posts++ })
      await panelOpen(p)
      await p.waitForFunction(() => !document.querySelector('[aria-label="Message to the AI assistant"]')?.disabled, null, { timeout: 20000 })
      await box(p).fill(`Change the title of slide 1 to "${TITLE}"`)
      await box(p).press('Enter')
      await p.waitForFunction(() => document.querySelector('[aria-label="Message to the AI assistant"]')?.disabled, null, { timeout: 10000 })
      await p.getByRole('button', { name: 'Close AI panel' }).click()
      await panelOpen(p)
      expect(await box(p).isDisabled(), 'the reopened panel lets a second message be sent while the first runs')
      await p.waitForFunction(() => !document.querySelector('[aria-label="Message to the AI assistant"]')?.disabled, null, { timeout: 150000 })
      await p.waitForFunction((t) => (document.querySelector('[aria-label="Conversation"]')?.textContent ?? '').includes(t), TITLE, { timeout: 20000 })
      expect((await p.locator('[data-testid="ai-recovered"]').count()) === 0, 'it offered the answer this page was already applying')
      await saved(p)
      const s0 = await slideText(A, id, 0)
      expect(s0.split(TITLE).length - 1 >= 1, 'the change is not in the saved deck')
      expect(posts === 1, `${posts} requests were sent`)
    })

    await s.check('Undo under that answer after a hand edit on another slide: only the answer is put back, the hand edit stays', p, async () => {
      await p.locator('[data-testid="thumb-1"]').click()
      const notes = p.getByRole('textbox', { name: 'Speaker notes' })
      if (!(await notes.count())) await p.getByRole('button', { name: 'Speaker notes' }).click()
      await notes.fill('my own note')
      await saved(p)
      await p.locator('[aria-label="Conversation"]').getByRole('button', { name: 'Undo' }).last().click()
      await p.waitForFunction(() => (document.querySelector('[aria-label="Conversation"]')?.textContent ?? '').includes('Undone'), null, { timeout: 10000 })
      await saved(p)
      expect(!(await slideText(A, id, 0)).includes(TITLE), 'the answer was not put back')
      expect((await api.get(A, `/presentations/${id}`)).data.document.slides[1].speakerNotes === 'my own note', 'the hand edit was undone')
      expect((await p.locator('[aria-label="Conversation"]').getByRole('button', { name: 'Undo' }).count()) === 0, 'Undo is still offered for an answer already undone')
    })
  } finally {
    await b.close()
  }
  return s.done()
}
