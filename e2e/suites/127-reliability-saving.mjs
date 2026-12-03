import { API, EDITOR, expect, launch, suite } from '../lib.mjs'
import { api, newDeck, openDeck, person } from '../kits-lib.mjs'

/**
 * Saving under every kind of network failure (docs/EDITOR_RELIABILITY.md §2.4, Passes 1 and 5), in a real browser against the real servers, with failures injected
 * into the browser's own requests: offline, the server down (a proxy 502 and a failing /health), a slow connection, a 429 with Retry-After, a run of 500s, the
 * session ending mid-edit, a save too large, Ctrl+S during an outage, a tab that dies with unsent edits, and a tab that dies while another device saves.
 * The rule checked throughout: the status never claims more than is true, and every edit ends up on the server exactly as made. No AI is used.
 */
const status = (p) => p.locator('[data-testid="save-status"]').textContent().then((t) => t.trim())
const waitStatus = (p, re, ms = 20000) => p.waitForFunction((src) => new RegExp(src).test(document.querySelector('[data-testid="save-status"]')?.textContent ?? ''), re.source, { timeout: ms }).then(() => true, () => false)
const banner = (p) => p.locator('[data-testid="connection-banner"]')
const bannerState = (p, state, ms = 30000) => p.waitForFunction((s) => document.querySelector('[data-testid="connection-banner"]')?.getAttribute('data-state') === s, state, { timeout: ms }).then(() => true, () => false)
const rename = async (p, t) => { const i = p.getByLabel('Presentation title'); await i.click(); await i.fill(t); await i.press('Enter') }
const draftOf = (p, id) => p.evaluate((id) => new Promise((res) => { const r = indexedDB.open('slidesdone-drafts'); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('drafts')) return res(null); const g = db.transaction('drafts').objectStore('drafts').get(id); g.onsuccess = () => res(g.result ? { title: g.result.doc.title, hasBase: !!g.result.base } : null) } }), id)
const crash = async (pg) => { const cdp = await pg.context().newCDPSession(pg); void cdp.send('Page.crash').catch(() => {}); await new Promise((r) => setTimeout(r, 800)); await Promise.race([pg.close().catch(() => {}), new Promise((r) => setTimeout(r, 3000))]) } // (the tab dies: no close events, no last-chance save; Page.crash never answers)
const envelope = (status, code, message, headers = {}) => ({ status, contentType: 'application/json', headers, body: JSON.stringify({ success: false, error: { code, message } }) })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export default async function () {
  const s = suite('127-reliability-saving')
  const b = await launch()
  try {
    const A = await person(b, 'rsave', 'premium')
    let p = A.p
    const server = async () => (await api.get(A, `/presentations/${id}`)).data
    const id = await newDeck(A, 'Reliability deck')
    const DECK = `${API}/api/v1/presentations/${id}`
    const onPut = (fn) => async (route) => (route.request().method() === 'PUT' ? fn(route) : route.continue())

    await s.check('a normal edit says "Saved" only once the server has it', p, async () => {
      await openDeck(p, id)
      await rename(p, 'Normal save')
      expect(await waitStatus(p, /^Saved$/), `status: ${await status(p)}`)
      expect((await server()).document.title === 'Normal save', 'the server does not have it')
    })

    await s.check('offline: "saved on this device" only after the local write (IndexedDB, with its base); the banner says so; back online it syncs and the copy is cleared', p, async () => {
      await A.ctx.setOffline(true)
      await rename(p, 'Edited offline')
      expect(await waitStatus(p, /^Offline · saved on this device$/, 30000), `status: ${await status(p)}`)
      const d = await draftOf(p, id)
      expect(d?.title === 'Edited offline' && d.hasBase, `draft: ${JSON.stringify(d)}`)
      await banner(p).waitFor({ timeout: 10000 })
      const t = await banner(p).textContent()
      expect(/You're offline/.test(t) && /saved on this device/.test(t), `banner: ${t}`)
      await A.ctx.setOffline(false)
      expect(await waitStatus(p, /^Saved$/, 40000), `status: ${await status(p)}`)
      expect((await server()).document.title === 'Edited offline', 'not synced')
      expect((await draftOf(p, id)) === null, 'the device copy was not cleared')
    })

    await s.check('the server down (a proxy 502, /health failing): "Sync pending · saved on this device", the banner says it is on our side; back up, "Try now" syncs without a reload', p, async () => {
      const down = (route) => route.fulfill({ status: 502, contentType: 'text/html', body: '<html>502 Bad Gateway</html>' })
      await p.route(DECK, onPut(down)); await p.route(`${API}/health`, down)
      await rename(p, 'Edited while server down')
      expect(await waitStatus(p, /^Sync pending · saved on this device$/, 30000), `status: ${await status(p)}`)
      expect(await bannerState(p, 'server_down', 15000), 'no server-down banner')
      const t = await banner(p).textContent()
      expect(/not responding/.test(t) && /on our side/.test(t), `banner: ${t}`)
      await p.unroute(DECK); await p.unroute(`${API}/health`)
      await p.getByRole('button', { name: 'Try now' }).click().catch(() => {})
      expect(await waitStatus(p, /^Saved$/, 40000), `status: ${await status(p)}`)
      expect((await server()).document.title === 'Edited while server down', 'not synced')
    })

    await s.check('a slow connection (every answer 8 s late): the banner says slow or unstable, an edit made meanwhile is saved, and fast answers clear it', p, async () => {
      const slow = async (route) => { await sleep(8000); await route.continue().catch(() => {}) }
      await A.ctx.route(`${API}/api/v1/**`, slow)
      await p.reload({ waitUntil: 'domcontentloaded' })
      await p.locator('[data-testid="stage"]').waitFor({ timeout: 40000 })
      await rename(p, 'Edited on a slow line')
      expect(await bannerState(p, 'unstable', 45000), 'no "slow or unstable" banner')
      expect(/slow or unstable/.test(await banner(p).textContent()), 'wrong words')
      expect(await waitStatus(p, /^Saved$/, 45000), `status: ${await status(p)}`)
      await A.ctx.unroute(`${API}/api/v1/**`, slow)
      for (const t of ['Fast again 1', 'Fast again 2', 'Fast again 3']) { await rename(p, t); await waitStatus(p, /^Saved$/, 20000) }
      expect(await p.waitForFunction(() => !document.querySelector('[data-testid="connection-banner"]') || document.querySelector('[data-testid="connection-banner"]')?.getAttribute('data-state') === 'restored', null, { timeout: 30000 }).then(() => true, () => false), 'the banner stayed')
      expect((await server()).document.title === 'Fast again 3', 'not synced')
    })

    await s.check('429 with Retry-After: 3 → "Sync pending", the next try waits the 3 s asked for, then it is saved', p, async () => {
      const at = []
      let n = 0
      await p.route(DECK, onPut(async (route) => { at.push(Date.now()); if (n++ === 0) return route.fulfill(envelope(429, 'RATE_LIMITED', 'Too many saves.', { 'Retry-After': '3' })); return route.continue() }))
      await rename(p, 'After a rate limit')
      expect(await waitStatus(p, /Sync pending/, 15000), `status: ${await status(p)}`)
      expect(await waitStatus(p, /^Saved$/, 30000), `status: ${await status(p)}`)
      await p.unroute(DECK)
      expect(at.length >= 2 && at[1] - at[0] >= 2800, `tries at ${at.map((t) => t - at[0]).join(', ')} ms`)
      expect((await server()).document.title === 'After a rate limit', 'not synced')
    })

    await s.check('three 500s in a row: kept on this device and retried with backoff; nothing lost when the server recovers', p, async () => {
      let n = 0
      await p.route(DECK, onPut((route) => (n++ < 3 ? route.fulfill(envelope(500, 'INTERNAL', 'Something went wrong.')) : route.continue())))
      await rename(p, 'After three errors')
      expect(await waitStatus(p, /Sync pending · saved on this device/, 15000), `status: ${await status(p)}`)
      expect(await waitStatus(p, /^Saved$/, 60000), `status: ${await status(p)} after ${n} tries`)
      await p.unroute(DECK)
      expect(n >= 4, `${n} tries`)
      expect((await server()).document.title === 'After three errors', 'not synced')
    })

    await s.check('the session ends mid-edit (401): "Sign in to sync" and a plain message, the edit kept; signed in again, it syncs on return to the tab', p, async () => {
      await p.route(DECK, onPut((route) => route.fulfill(envelope(401, 'UNAUTHORIZED', 'Sign in required.'))))
      await rename(p, 'Edited after the session ended')
      expect(await waitStatus(p, /^Sign in to sync$/, 15000), `status: ${await status(p)}`)
      const alert = await p.getByTestId('save-alert').textContent().catch(() => '')
      expect(/session has ended/i.test(alert ?? '') || /session has ended/i.test(await p.locator('[data-testid="save-status"]').getAttribute('title') ?? ''), `message: ${alert}`)
      await p.unroute(DECK)
      await p.evaluate(() => window.dispatchEvent(new Event('focus')))
      expect(await waitStatus(p, /^Saved$/, 20000), `status: ${await status(p)}`)
      expect((await server()).document.title === 'Edited after the session ended', 'not synced')
    })

    await s.check('a save refused as too large (413): "Not saved" with the reason, not retried in a loop; "Try again" works once it fits', p, async () => {
      let n = 0
      await p.route(DECK, onPut((route) => { n++; return route.fulfill(envelope(413, 'TOO_LARGE', 'Presentation is too large')) }))
      await rename(p, 'Too large at first')
      expect(await waitStatus(p, /^Not saved$/, 15000), `status: ${await status(p)}`)
      expect(/too large to save/.test(await p.getByTestId('save-alert').textContent()), 'no reason given')
      await sleep(4000)
      expect(n === 1, `retried ${n} times on its own`)
      await p.unroute(DECK)
      await p.getByTestId('save-alert').getByRole('button', { name: 'Try again' }).click()
      expect(await waitStatus(p, /^Saved$/, 20000), `status: ${await status(p)}`)
      expect((await server()).document.title === 'Too large at first', 'not synced')
    })

    await s.check('Ctrl+S during an outage never says "Version saved."', p, async () => {
      const busy = onPut((route) => route.fulfill(envelope(503, 'BUSY', 'busy')))
      await A.ctx.route(DECK, busy)
      await rename(p, 'Ctrl S test')
      await waitStatus(p, /Sync pending/, 20000)
      await p.locator('[data-testid="stage"]').click({ position: { x: 5, y: 5 } })
      await p.keyboard.press('Control+s')
      await sleep(1500)
      const t = await p.evaluate(() => document.body.innerText)
      expect(!/Version saved\./.test(t) && /Not saved to the server yet/.test(t), 'wrong message')
      // (left failing on purpose: the next check kills this tab with the edit unsent)
    })

    await s.check('the tab dies with unsent edits; reopened, they are recovered, said so, and saved', null, async () => {
      await crash(p)
      await A.ctx.unrouteAll({ behavior: 'ignoreErrors' })
      p = await A.ctx.newPage()
      await openDeck(p, id)
      await p.waitForTimeout(1000)
      expect(/Recovered unsaved changes/.test(await p.evaluate(() => document.body.innerText)), 'not said')
      expect((await p.getByLabel('Presentation title').inputValue()) === 'Ctrl S test', 'not recovered')
      expect(await waitStatus(p, /^Saved$/, 30000) && (await server()).document.title === 'Ctrl S test', 'not saved')
    })

    await s.check('the tab dies with unsent edits while another device saves; reopened, both are kept (merged), the person is told, the other copy stays in history', null, async () => {
      const block = onPut((route) => route.abort('internetdisconnected'))
      await A.ctx.route(DECK, block)
      await rename(p, 'Mine after merge')
      await p.waitForTimeout(1500)
      await crash(p)
      await A.ctx.unroute(DECK, block)
      const cur = await server()
      const theirs = { ...cur.document, slides: cur.document.slides.map((x, i) => (i === 0 ? { ...x, speakerNotes: 'their note' } : x)) }
      const put = await A.ctx.request.put(DECK, { headers: { origin: EDITOR }, data: { baseRevision: cur.revision, document: theirs } })
      expect(put.ok(), `the other device's save: ${put.status()}`)
      const before = (await api.get(A, `/presentations/${id}/versions`)).data.length
      p = await A.ctx.newPage()
      await openDeck(p, id)
      await waitStatus(p, /^Saved$/, 30000)
      const now = (await server()).document
      expect(now.title === 'Mine after merge' && now.slides[0].speakerNotes === 'their note', `${now.title} / ${now.slides[0].speakerNotes}`)
      expect(/added them to the newer version/.test(await p.evaluate(() => document.body.innerText)), 'not told')
      expect((await api.get(A, `/presentations/${id}/versions`)).data.length > before, 'their copy is not a version of its own')
    })
  } finally {
    await b.close()
  }
  return s.done()
}
