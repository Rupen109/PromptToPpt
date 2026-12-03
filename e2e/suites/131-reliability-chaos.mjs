import { randomUUID } from 'node:crypto'
import { API, PASSWORD, expect, launch, suite } from '../lib.mjs'
import { JSON_HEADERS, api, newDeck, openDeck, person } from '../kits-lib.mjs'

/**
 * Data integrity under chaos (docs/EDITOR_RELIABILITY.md §2.4, Pass 5): many real edits in the browser while every save is, at random, let through, dropped
 * before the server, answered by the server but the answer lost, refused with a 500 or a 429, or slowed down, with offline spells in between. When the
 * network is fine again the server must hold exactly what the person made: every edit, nothing doubled, no slide lost, and nothing left over on the device.
 * Then the same with two devices of one person editing at once. Random but repeatable: E2E_SEED=<n> replays a run (the seed is printed). No AI.
 */
const SEED = Number(process.env.E2E_SEED ?? Math.floor(Math.random() * 2 ** 31))
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32 } } // mulberry32
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const status = (p) => p.locator('[data-testid="save-status"]').textContent().then((t) => t.trim(), () => '')
const settled = async (p, ms = 90000) => { // "Saved", and still "Saved" a moment later (no retry waiting in the background)
  const end = Date.now() + ms
  while (Date.now() < end) { if ((await status(p)) === 'Saved') { await sleep(2500); if ((await status(p)) === 'Saved') return true } await sleep(500) }
  return false
}
const draftOf = (p, id) => p.evaluate((id) => new Promise((res) => { const r = indexedDB.open('slidesdone-drafts'); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('drafts')) return res(null); const g = db.transaction('drafts').objectStore('drafts').get(id); g.onsuccess = () => res(g.result ? true : null) } }), id)

/** a save, at random: through, dropped, done but the answer lost, 500, 429, or slow */
function chaos(rand, tally) {
  return async (route) => {
    if (route.request().method() !== 'PUT') return route.continue()
    const x = rand()
    const kind = x < 0.4 ? 'ok' : x < 0.55 ? 'dropped' : x < 0.7 ? 'lost answer' : x < 0.8 ? '500' : x < 0.88 ? '429' : 'slow'
    tally[kind] = (tally[kind] ?? 0) + 1
    const err = (status, code, headers = {}) => route.fulfill({ status, contentType: 'application/json', headers, body: JSON.stringify({ success: false, error: { code, message: code } }) })
    if (kind === 'dropped') return route.abort('internetdisconnected')
    if (kind === 'lost answer') { await route.fetch().catch(() => {}); return route.abort('internetdisconnected') }
    if (kind === '500') return err(500, 'INTERNAL')
    if (kind === '429') return err(429, 'RATE_LIMITED', { 'Retry-After': '1' })
    if (kind === 'slow') await sleep(3000)
    return route.continue().catch(() => {})
  }
}

/** the edits a person makes, each also applied to the model of what they expect */
const ui = {
  async rename(p, model, t) { const i = p.getByLabel('Presentation title'); await i.click(); await i.fill(t); await i.press('Enter'); model.title = t },
  async note(p, model, k, t) {
    await p.locator(`[data-testid="thumb-${k}"]`).click()
    const box = p.getByRole('textbox', { name: 'Speaker notes' })
    if (!(await box.count())) await p.getByRole('button', { name: 'Speaker notes' }).click()
    await box.fill(t)
    model.notes[k] = t
  },
  async add(p, model) { // at the end: the last slide first, then "+ New slide" (it goes after the current one)
    await p.locator(`[data-testid="thumb-${model.notes.length - 1}"]`).click()
    await p.getByRole('button', { name: '+ New slide' }).click()
    await p.locator(`[data-testid="thumb-${model.notes.length}"]`).waitFor({ timeout: 5000 })
    model.notes.push('')
  },
  async removeLast(p, model) {
    const n = model.notes.length
    const opts = p.getByRole('button', { name: `Slide ${n} options` })
    await opts.scrollIntoViewIfNeeded(); await opts.click()
    await p.getByRole('menuitem', { name: 'Delete slide' }).click()
    await p.locator(`[data-testid="thumb-${n - 1}"]`).waitFor({ state: 'detached', timeout: 5000 })
    model.notes.pop()
  },
}
const same = (doc, model, firstIds) => {
  const ids = doc.slides.map((x) => x.id)
  const problems = []
  if (doc.title !== model.title) problems.push(`title "${doc.title}" ≠ "${model.title}"`)
  if (doc.slides.length !== model.notes.length) problems.push(`${doc.slides.length} slides ≠ ${model.notes.length}`)
  doc.slides.forEach((x, k) => { if ((x.speakerNotes ?? '') !== (model.notes[k] ?? '')) problems.push(`slide ${k + 1} notes "${x.speakerNotes}" ≠ "${model.notes[k]}"`) })
  if (new Set(ids).size !== ids.length) problems.push('a slide is there twice')
  if (firstIds.some((x, k) => ids[k] !== x)) problems.push('an original slide was lost or moved')
  return problems
}

export default async function () {
  const s = suite('131-reliability-chaos')
  console.log(`  (seed ${SEED}: E2E_SEED=${SEED} replays this run)`)
  const rand = rng(SEED)
  const b = await launch()
  try {
    const A = await person(b, 'rchaos', 'premium')
    const p = A.p
    const id = await newDeck(A, 'Chaos deck')
    const g = (await api.get(A, `/presentations/${id}`)).data
    const doc3 = { ...g.document, slides: [0, 1, 2].map((k) => g.document.slides[k] ?? { ...structuredClone(g.document.slides[0]), id: randomUUID().replace(/-/g, '').slice(0, 12) }) }
    const put = await A.ctx.request.fetch(`${API}/api/v1/presentations/${id}`, { method: 'PUT', headers: JSON_HEADERS, data: { baseRevision: g.revision, document: doc3 } })
    expect(put.ok(), `setup ${put.status()}`)
    const firstIds = doc3.slides.map((x) => x.id)
    const model = { title: doc3.title, notes: doc3.slides.map((x) => x.speakerNotes ?? '') }
    const tally = {}

    await s.check('30 edits while saves fail at random and the connection comes and goes: afterwards the server holds exactly what was made', p, async () => {
      await openDeck(p, id)
      await A.ctx.route(`${API}/api/v1/presentations/${id}`, chaos(rand, tally))
      let offlineFor = 0
      for (let i = 0; i < 30; i++) {
        if (offlineFor === 0 && rand() < 0.12) { offlineFor = 1 + Math.floor(rand() * 3); await A.ctx.setOffline(true); tally.offline = (tally.offline ?? 0) + 1 }
        const x = rand()
        if (x < 0.3) await ui.rename(p, model, `Chaos ${i}`)
        else if (x < 0.75) await ui.note(p, model, Math.floor(rand() * model.notes.length), `note ${i}`)
        else if (x < 0.88 && model.notes.length < 6) await ui.add(p, model)
        else if (model.notes.length > 3) await ui.removeLast(p, model)
        else await ui.note(p, model, 0, `note ${i}`)
        await sleep(100 + Math.floor(rand() * 2400)) // sometimes inside the 1.5 s pause before a save, sometimes after
        if (offlineFor > 0 && --offlineFor === 0) await A.ctx.setOffline(false)
      }
      await A.ctx.setOffline(false)
      await A.ctx.unrouteAll({ behavior: 'wait' })
      console.log(`      saves: ${Object.entries(tally).map(([k, v]) => `${v} ${k}`).join(', ')}`)
      expect(await settled(p), `never settled: "${await status(p)}"`)
      const problems = same((await api.get(A, `/presentations/${id}`)).data.document, model, firstIds)
      expect(problems.length === 0, problems.join('; '))
      expect((await p.getByLabel('Presentation title').inputValue()) === model.title && (await p.locator('[data-testid^="thumb-"]').count()) === model.notes.length, 'the page shows something else')
    })

    await s.check('reopened: nothing to recover, no copy left on the device, the same deck', p, async () => {
      await openDeck(p, id)
      await p.waitForTimeout(1500)
      expect(!/Recovered unsaved changes/.test(await p.evaluate(() => document.body.innerText)), 'it offered a recovery')
      expect((await draftOf(p, id)) === null, 'a device copy was left')
      expect((await p.getByLabel('Presentation title').inputValue()) === model.title, 'another title')
    })

    await s.check('two devices of one person edit at once (different slides, failures on both): both edits kept, and both devices end on the same deck', p, async () => {
      const ctx2 = await b.newContext({ viewport: { width: 1500, height: 950 } })
      try {
        const si = await ctx2.request.post(`${API}/api/auth/sign-in/email`, { headers: JSON_HEADERS, data: { email: A.email, password: PASSWORD } })
        expect(si.ok(), `second device sign-in ${si.status()}`)
        const q = await ctx2.newPage()
        await openDeck(p, id); await openDeck(q, id)
        const tally2 = {}
        await A.ctx.route(`${API}/api/v1/presentations/${id}`, chaos(rand, tally2))
        await ctx2.route(`${API}/api/v1/presentations/${id}`, chaos(rand, tally2))
        // device 1 writes the notes of slides 1 and 3, device 2 the notes of slide 2 and the title: the expected deck is the last of each
        const m1 = { title: model.title, notes: [...model.notes] }
        const m2 = { title: model.title, notes: [...model.notes] }
        for (let i = 0; i < 10; i++) {
          await ui.note(p, m1, i % 2 === 0 ? 0 : 2, `phone ${i}`)
          await sleep(200 + Math.floor(rand() * 1500))
          if (i % 3 === 0) await ui.rename(q, m2, `Laptop ${i}`)
          else await ui.note(q, m2, 1, `laptop ${i}`)
          await sleep(200 + Math.floor(rand() * 1500))
        }
        await A.ctx.unrouteAll({ behavior: 'wait' }); await ctx2.unrouteAll({ behavior: 'wait' })
        console.log(`      saves: ${Object.entries(tally2).map(([k, v]) => `${v} ${k}`).join(', ')}`)
        expect(await settled(p) && await settled(q), `never settled: "${await status(p)}" / "${await status(q)}"`)
        const want = { title: m2.title, notes: [m1.notes[0], m2.notes[1], m1.notes[2], ...model.notes.slice(3)] }
        const problems = same((await api.get(A, `/presentations/${id}`)).data.document, want, firstIds)
        expect(problems.length === 0, problems.join('; '))
        for (const page of [p, q]) {
          await openDeck(page, id)
          expect((await page.getByLabel('Presentation title').inputValue()) === want.title, 'a device shows another title')
          await page.locator('[data-testid="thumb-1"]').click()
          const box = page.getByRole('textbox', { name: 'Speaker notes' })
          if (!(await box.count())) await page.getByRole('button', { name: 'Speaker notes' }).click()
          expect((await box.inputValue()) === want.notes[1], `a device shows other notes: ${await box.inputValue()}`)
        }
      } finally {
        await ctx2.close()
      }
    })
  } finally {
    await b.close()
  }
  return s.done()
}
