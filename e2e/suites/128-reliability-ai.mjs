import { launch, expect, suite } from '../lib.mjs'
import { api, newDeck, openDeck, person } from '../kits-lib.mjs'

/**
 * AI requests when the connection fails (docs/EDITOR_RELIABILITY.md §2.5, Passes 2 and 5), in a real browser: an answer lost on the way back is read back by its
 * request id; a message that never arrived is said plainly and put back in the box; a page refreshed while a (real, charged) request runs finds it afterwards,
 * offers the answer (never applies it unasked), applies it once, and the request is charged once. ONE real AI call (the refresh); the others use the free
 * small-talk path.
 */
const ASSIST = /\/api\/v1\/presentations\/[^/]+\/ai-assist$/
const chatHas = (p, re, ms = 60000) => p.waitForFunction((src) => new RegExp(src).test(document.querySelector('[aria-label="Conversation"]')?.textContent ?? ''), re.source, { timeout: ms }).then(() => true, () => false)
const box = (p) => p.getByLabel('Message to the AI assistant')
const openAi = async (p) => {
  if (!(await p.locator('aside[aria-label="AI assistant"]').count())) await p.getByRole('button', { name: 'Edit with AI' }).click()
  await box(p).waitFor({ timeout: 15000 })
  await p.waitForFunction(() => !document.querySelector('[aria-label="Message to the AI assistant"]')?.disabled, null, { timeout: 20000 })
}
const send = async (p, t) => { await box(p).fill(t); await box(p).press('Enter') }
const onPost = (fn) => async (route) => (route.request().method() === 'POST' ? fn(route) : route.continue())
const balance = async (A) => { const d = (await api.get(A, '/me/entitlements')).data; return d?.credits?.balance ?? d?.balance }

export default async function () {
  const s = suite('128-reliability-ai')
  const b = await launch()
  try {
    const A = await person(b, 'rai', 'premium')
    const p = A.p
    const id = await newDeck(A, 'AI recovery deck')
    await openDeck(p, id)
    await openAi(p)

    await s.check('the answer is lost on the way back (the server finished): read back by its id and shown, not sent again', p, async () => {
      let posts = 0
      await p.route(ASSIST, onPost(async (route) => { posts++; await route.fetch().catch(() => {}); await route.abort('internetdisconnected') }))
      await send(p, 'hey')
      expect(await chatHas(p, /The connection dropped, but your request finished/, 45000), 'not recovered')
      await p.unroute(ASSIST)
      expect(posts === 1, `sent ${posts} times`)
    })

    await s.check('the message never reached the server: said plainly ("nothing was done or charged"), and the words are back in the box', p, async () => {
      await p.route(ASSIST, onPost((route) => route.abort('internetdisconnected')))
      await send(p, 'hello there')
      expect(await chatHas(p, /didn't reach SlidesDone/, 45000), 'not said')
      expect((await box(p).inputValue()) === 'hello there', `box: ${await box(p).inputValue()}`)
      await p.unroute(ASSIST)
      await box(p).fill('')
    })

    let rid = ''
    let before = 0
    await s.check('refresh while a real request runs: the server finishes it anyway', p, async () => {
      before = await balance(A)
      const sent = p.waitForRequest((r) => ASSIST.test(r.url()) && r.method() === 'POST', { timeout: 15000 })
      await send(p, 'Change the title of slide 1 to "Recovered after a refresh"')
      rid = JSON.parse((await sent).postData()).requestId
      await p.waitForTimeout(400)
      await p.reload({ waitUntil: 'domcontentloaded' })
      let st = null
      for (let i = 0; i < 60; i++) { st = (await api.get(A, `/presentations/${id}/ai-assist/${rid}`)).data; if (st?.state !== 'running') break; await new Promise((r) => setTimeout(r, 2000)) }
      expect(st?.state === 'done' && st.status === 200, JSON.stringify(st).slice(0, 200))
    })

    await s.check('after the refresh the earlier answer is offered (not applied unasked); applied, it is saved; asked again with the same id it is the stored answer; charged once', p, async () => {
      const card = p.locator('[data-testid="ai-recovered"]')
      await card.waitFor({ timeout: 40000 })
      expect(!/Recovered after a refresh/.test(JSON.stringify((await api.get(A, `/presentations/${id}`)).data.document.slides[0])), 'applied before being asked')
      await card.getByRole('button', { name: /Apply it|Show the answer/ }).click()
      expect(await chatHas(p, /Your earlier request/, 15000), 'not said which request it was')
      await p.waitForFunction(() => /^Saved$/.test(document.querySelector('[data-testid="save-status"]')?.textContent?.trim() ?? ''), null, { timeout: 30000 })
      expect(/Recovered after a refresh/.test(JSON.stringify((await api.get(A, `/presentations/${id}`)).data.document.slides[0])), 'not in the saved deck')
      const again = await api.post(A, `/presentations/${id}/ai-assist`, { instruction: 'Change the title of slide 1 to "Recovered after a refresh"', requestId: rid, scope: 'deck' })
      expect(again.status === 200 && again.headers['x-replayed'] === '1', `again: ${again.status} replayed=${again.headers['x-replayed']}`)
      await p.waitForTimeout(1500)
      const st = (await api.get(A, `/presentations/${id}/ai-assist/${rid}`)).data
      const charged = st?.answer?.data?.creditsCharged ?? 0
      const after = await balance(A)
      expect(typeof before === 'number' && after === before - charged, `before ${before}, after ${after}, charged ${charged}`)
    })
  } finally {
    await b.close()
  }
  return s.done()
}
