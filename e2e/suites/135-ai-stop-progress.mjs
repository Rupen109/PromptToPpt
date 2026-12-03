import { API, expect, launch, suite } from '../lib.mjs'
import { api, newDeck, openDeck, person } from '../kits-lib.mjs'

/**
 * Stop, one deadline and progress you can follow (docs/EDIT_WITH_AI_AUDIT.md, pass C), in a real browser with real AI calls:
 *  - Stop pressed while the AI works: the bubble says "Stopping…", then the answer says "Stopped" (only once the server stopped it): nothing on the slide changed, no credits used;
 *  - a normal answer keeps what it did under it ("Read your request · …"), and the stages show while it works;
 *  - pass D: a page linked in the message is read while the message is understood, and used for the writing;
 *  - Stop pressed after the server had already finished (its answer held back in the browser for the test): it is told so, and the change stands, with Undo.
 * (The deadline itself is proved by the route tests: a real request is not kept waiting 150 s here.)
 */
const box = (p) => p.getByLabel('Message to the AI assistant')
const chat = (p) => p.locator('[aria-label="Conversation"]')
const idle = (p, ms = 150000) => p.waitForFunction(() => !document.querySelector('[aria-label="Message to the AI assistant"]')?.disabled, null, { timeout: ms })
const saved = (p, ms = 30000) => p.waitForFunction(() => /^Saved$/.test(document.querySelector('[data-testid="save-status"]')?.textContent?.trim() ?? ''), null, { timeout: ms })
const slide2 = async (A, id) => JSON.stringify((await api.get(A, `/presentations/${id}`)).data.document.slides[1])
const balance = async (A) => (await api.get(A, '/me/entitlements')).data.credits.balance

export default async function () {
  const s = suite('135-ai-stop-progress')
  const b = await launch()
  try {
    const A = await person(b, 'aistop', 'pro')
    const p = A.p
    const id = await newDeck(A, 'Stop deck')
    await openDeck(p, id)
    await p.getByRole('button', { name: 'Edit with AI' }).click()
    await box(p).waitFor({ timeout: 15000 })
    await idle(p, 20000)

    await s.check('Stop while the AI works: "Stopping…", then "Stopped" from the server; the slide is as it was and no credits were used', p, async () => {
      const before = await slide2(A, id), credits = await balance(A)
      await box(p).fill('Rewrite slide 2 so it is much shorter and more formal')
      await box(p).press('Enter')
      const stop = p.getByTestId('assist-stop')
      await stop.waitFor({ timeout: 10000 })
      await stop.click()
      await p.getByTestId('assist-working').getByText('Stopping…').waitFor({ timeout: 5000 })
      await idle(p)
      const said = await chat(p).textContent()
      expect(/Stopped\. Nothing was changed and no credits were used\./.test(said ?? ''), `the answer did not say it was stopped: ${(said ?? '').slice(-200)}`)
      expect(await slide2(A, id) === before, 'the slide changed')
      expect(await balance(A) === credits, 'credits were used')
      expect(!(await chat(p).getByRole('button', { name: 'Undo' }).count()), 'an Undo was offered for a stopped request')
    })

    await s.check('a normal answer: the stages show while it works, and what it did stays under the answer after a reload', p, async () => {
      let seenStage = false
      const watch = setInterval(() => { p.getByTestId('assist-stage').count().then((n) => { if (n) seenStage = true }).catch(() => {}) }, 100)
      await box(p).fill('Make the title of slide 1 say "Stop and progress"')
      await box(p).press('Enter')
      await idle(p)
      clearInterval(watch)
      await saved(p)
      expect(seenStage, 'no stage was shown while it worked')
      const steps = p.getByTestId('assist-steps').last()
      expect(/^Read your request/.test((await steps.textContent()) ?? ''), `the steps under the answer: ${await steps.textContent()}`)
      await p.reload()
      await p.getByRole('button', { name: 'Edit with AI' }).click()
      await box(p).waitFor({ timeout: 15000 })
      await idle(p, 20000)
      expect(await p.getByTestId('assist-steps').count() >= 1, 'the steps were not kept after a reload')
    })

    await s.check('Stop pressed after the server had finished: told so ("It had already finished…"), the change stands, Undo is offered', p, async () => {
      // the finished answer is held in the browser until Stop has been pressed and answered, so the server has truly finished first
      let release
      const gate = new Promise((r) => { release = r })
      await p.route('**/ai-assist', async (route) => { const res = await route.fetch(); await gate; await route.fulfill({ response: res }) })
      const stopAnswer = p.waitForResponse((r) => /\/ai-assist\/[^/]+\/stop$/.test(r.url()), { timeout: 150000 })
      const posted = p.waitForRequest((r) => /\/ai-assist$/.test(r.url()) && r.method() === 'POST', { timeout: 10000 })
      await box(p).fill('Make the title of slide 1 say "Too late to stop"')
      await box(p).press('Enter')
      await posted
      // wait until the server has answered (it is the browser that holds it): the request's own read-back says so
      const rid = JSON.parse((await posted).postData()).requestId
      for (let i = 0; i < 150; i++) { const st = await A.ctx.request.get(`${API}/api/v1/presentations/${id}/ai-assist/${rid}`); if ((await st.json()).data?.state === 'done') break; await p.waitForTimeout(1000) }
      await p.getByTestId('assist-stop').click()
      expect((await (await stopAnswer).json()).data.state === 'finished', 'the server did not say it had finished')
      await p.getByTestId('assist-stop-late').waitFor({ timeout: 5000 })
      release()
      await idle(p)
      await p.unroute('**/ai-assist')
      await saved(p)
      const said = await chat(p).textContent()
      expect(/It had already finished when you pressed Stop\./.test(said ?? ''), 'the answer does not say Stop came too late')
      expect(JSON.stringify((await api.get(A, `/presentations/${id}`)).data.document.slides[0]).includes('Too late to stop'), 'the change was not applied')
      expect(await chat(p).getByRole('button', { name: 'Undo' }).count() >= 1, 'no Undo under the change')
    })

    await s.check('pass D: a page linked in the message is read while the message is understood, then used to write the slide (and charged as read)', p, async () => {
      const count = async () => (await api.get(A, `/presentations/${id}`)).data.document.slides.length
      const before = await count(), credits = await balance(A)
      await box(p).fill('Add a slide after slide 1 with three short points using the facts on https://en.wikipedia.org/wiki/Slide_show')
      await box(p).press('Enter')
      await idle(p)
      await saved(p)
      const said = (await chat(p).textContent()) ?? ''
      expect(!/Couldn't read https:\/\/en\.wikipedia\.org/.test(said), `the page was not read: ${said.slice(-300)}`)
      expect(await count() === before + 1, `no slide was added: ${said.slice(-300)}`)
      const added = JSON.stringify((await api.get(A, `/presentations/${id}`)).data.document.slides[1])
      expect(/projector|projection|photograph|transparenc|carousel|35 ?mm|still images|screen/i.test(added), `the new slide does not use the page: ${added.slice(0, 400)}`)
      expect(await balance(A) < credits, 'nothing was charged')
    })
  } finally {
    await b.close()
  }
  return s.done()
}
