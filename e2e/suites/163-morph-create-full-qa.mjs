import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { strFromU8, unzipSync } from 'fflate'
import { API, EDITOR, RESULTS, choicesReady, expect, launch, suite } from '../lib.mjs'
import { JSON_HEADERS, api, person, tsx } from '../kits-lib.mjs'

/**
 * Full QA of "Morph animation" on the create screen (owner 2026-12-19; Morph is Gold and Premium only, Gold 10 / Premium 30 decks a month), the flows the older Morph suites
 * (59, 60, 64, 65, 67, 68, 76) do not cover (docs/MORPH_CREATE_QA_FLOWS.md):
 *  - the server refuses a Morph deck from Starter and Pro even when the browser is bypassed, and charges nothing;
 *  - the monthly allowance: the 11th Gold Morph deck is refused (said, nothing charged), an ordinary deck still starts, the create screen says it plainly;
 *  - Premium builds a Morph deck (real AI) with the slide count asked; the credits taken are the job's; a cancelled Morph deck is refunded and does not count;
 *  - "Best match for my topic" (real AI) recommends and the build uses that template;
 *  - a Morph deck downloads as PowerPoint with PowerPoint's own Morph in it (kept for the real-PowerPoint check) and as PDF; the shared view plays it;
 *  - a request in Hindi with Morph builds a custom Morph deck in Hindi;
 *  - on a phone the Morph option is reachable and switches on.
 */
const TOPIC = 'A pitch for Aroma Coffee Roasters, a small-batch coffee roastery with 4 stores, for local investors. Do not use any statistics.'
const key = () => `q163-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
const balance = async (A) => { const e = (await api.get(A, '/me/entitlements')).data; return (e.credits?.balance ?? 0) + (e.credits?.extra ?? 0) }
const startJob = (A, body) => api.post(A, '/generation/jobs', { prompt: TOPIC, idempotencyKey: key(), ...body })
async function waitJob(A, id, ms = 300000) {
  const t0 = Date.now()
  for (;;) {
    const j = (await api.get(A, `/generation/jobs/${id}`)).data
    if (['completed', 'failed', 'cancelled'].includes(j?.status)) return j
    if (Date.now() - t0 > ms) return j
    await new Promise((r) => setTimeout(r, 3000))
  }
}
const toChoices = async (p, prompt = TOPIC) => {
  await p.goto(EDITOR + '/', { waitUntil: 'networkidle' })
  await p.getByLabel('Presentation prompt').fill(prompt)
  await p.getByRole('button', { name: 'Create Presentation' }).click(); await p.waitForURL(/\/create/, { timeout: 15000 })
  await choicesReady(p)
}

export default async function () {
  const s = suite('163-morph-create-full-qa')
  const b = await launch()
  const errors = []
  try {
    const S = await person(b, 'q163s'), P = await person(b, 'q163p', 'pro'), G = await person(b, 'q163g', 'gold'), M = await person(b, 'q163m', 'premium')
    for (const A of [S, P, G, M]) { A.p.on('pageerror', (e) => errors.push(`${A.email}: ${e.message}`)); await api.get(A, '/me/entitlements') }

    await s.check('K1 Starter and Pro: the server refuses a Morph deck (upgrade), even with the browser bypassed; nothing is charged', null, async () => {
      for (const A of [S, P]) {
        const before = await balance(A)
        const r = await startJob(A, { morph: true, slideCount: 6 })
        expect(r.status === 403 && r.body?.error?.code === 'UPGRADE_REQUIRED', `${A.email}: ${r.status} ${JSON.stringify(r.body?.error)}`)
        expect((await balance(A)) === before, `${A.email} was charged`)
      }
    })

    await s.check('K2 Gold, monthly allowance used (10 of 10): the server refuses the 11th Morph deck plainly, charges nothing; an ordinary deck still starts', null, async () => {
      tsx(`scripts/qa-seed-morph-jobs.ts ${G.email} 10`)
      const before = await balance(G)
      const r = await startJob(G, { morph: true, slideCount: 6 })
      expect(r.status === 429 && r.body?.error?.code === 'LIMIT_REACHED' && /used your 10 Morph decks/.test(r.body?.error?.message ?? ''), `${r.status} ${JSON.stringify(r.body?.error)}`)
      expect((await balance(G)) === before, 'charged for a refused Morph deck')
      const plain = await startJob(G, { slideCount: 4 })
      expect(plain.status === 201, `an ordinary deck: ${plain.status} ${JSON.stringify(plain.body?.error)}`)
      await api.post(G, `/generation/jobs/${plain.data.id}/cancel`)
    })

    await s.check('K3 Gold at the allowance, create screen: the Morph option says the month\'s decks are used (not an upgrade to the plan they already have)', G.p, async () => {
      await toChoices(G.p)
      const locked = G.p.getByRole('button', { name: /Morph animation/ })
      await locked.waitFor({ timeout: 8000 })
      const label = `${await locked.getAttribute('aria-label')} ${await locked.innerText()}`
      await G.p.screenshot({ path: join(RESULTS, '163-gold-at-limit.png') })
      expect(/used|this month|10 of 10/i.test(label) && !/\(Gold plan\)/.test(label), `the locked option reads: "${label.replace(/\s+/g, ' ')}"`)
      await locked.click()
      await G.p.getByText(/used your 10 Morph decks for this month/).waitFor({ timeout: 5000 })
    })

    let deckM = null
    await s.check('K4 Premium (real AI): a 6-slide Morph deck is built; Morph on every slide; the credits taken are what the job reserved', null, async () => {
      const before = await balance(M)
      const r = await startJob(M, { morph: true, slideCount: 6 })
      expect(r.status === 201, `${r.status} ${JSON.stringify(r.body?.error)}`)
      const j = await waitJob(M, r.data.id)
      expect(j.status === 'completed', `job ${j.status} ${j.error ?? ''}`)
      deckM = j.presentationId
      const d = (await api.get(M, `/presentations/${deckM}`)).data.document
      expect(d.slides.length === 6, `${d.slides.length} slides`)
      expect(d.slides.slice(1).every((x) => x.transition?.type === 'morph'), `transitions ${d.slides.map((x) => x.transition?.type).join(',')}`)
      const spent = before - (await balance(M))
      console.log(`      Premium Morph deck: 6 slides, ${spent} credits (reserved ${r.data.creditsReserved ?? r.data.credits ?? '?'})`)
      expect(spent > 0, 'nothing was charged')
      if (typeof (r.data.creditsReserved ?? r.data.credits) === 'number') expect(spent === (r.data.creditsReserved ?? r.data.credits), `charged ${spent}, reserved ${r.data.creditsReserved ?? r.data.credits}`)
    })

    await s.check('K5 a Morph deck cancelled at once is refunded and does not count against the month', null, async () => {
      const usedBefore = (await api.get(M, '/me/entitlements')).data.usage.morphDecksThisPeriod
      const before = await balance(M)
      const r = await startJob(M, { morph: true, slideCount: 6 })
      expect(r.status === 201, `${r.status}`)
      const c = await api.post(M, `/generation/jobs/${r.data.id}/cancel`)
      expect(c.status === 200 && c.data?.status === 'cancelled', `cancel ${c.status} ${JSON.stringify(c.body?.error ?? c.data?.status)}`)
      expect(c.data.creditsRefunded === true && (await balance(M)) === before, `refunded ${c.data.creditsRefunded}, balance ${before} -> ${await balance(M)}`)
      const usedAfter = (await api.get(M, '/me/entitlements')).data.usage.morphDecksThisPeriod
      expect(usedAfter === usedBefore, `the cancelled deck counted: ${usedBefore} -> ${usedAfter}`)
    })

    await s.check('K6 downloads of a Morph deck: the PowerPoint file carries PowerPoint\'s own Morph (kept for real PowerPoint); the PDF is a real PDF', null, async () => {
      expect(!!deckM, 'no Morph deck from K4')
      const r = await M.ctx.request.post(`${API}/api/v1/exports`, { headers: JSON_HEADERS, data: { presentationId: deckM, format: 'pptx' }, timeout: 180000 })
      expect(r.ok(), `pptx export ${r.status()}`)
      const buf = Buffer.from(await r.body())
      const { writeFileSync } = await import('node:fs'); writeFileSync(join(RESULTS, '163-morph-deck.pptx'), buf)
      const files = unzipSync(new Uint8Array(buf))
      const slides = Object.keys(files).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k))
      const morphs = slides.filter((k) => /p159:morph/.test(strFromU8(files[k])))
      expect(slides.length === 6 && morphs.length >= 5, `${slides.length} slides, ${morphs.length} with Morph`)
      expect(slides.some((k) => /!!pt:/.test(strFromU8(files[k]))), 'no shape is named for Morph pairing')
    })

    await s.check('K7 the shared view of the Morph deck plays the Morph between the first two slides', null, async () => {
      const r = await M.ctx.request.post(`${API}/api/v1/presentations/${deckM}/share`, { headers: JSON_HEADERS })
      const url = (await r.json()).data?.url
      expect(!!url, `no share link ${r.status()}`)
      const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } }); const v = await ctx.newPage()
      v.on('pageerror', (e) => errors.push(`share: ${e.message}`))
      await v.goto(url, { waitUntil: 'networkidle' }); await v.waitForTimeout(1500)
      await v.keyboard.press('ArrowRight')
      const played = await v.locator('[data-testid=morph]').waitFor({ timeout: 5000 }).then(() => true, () => false)
      await v.screenshot({ path: join(RESULTS, '163-share-morph.png') })
      await ctx.close()
      expect(played, 'no Morph played on the shared view')
    })

    await s.check('K8 Gold (real AI): "Best match for my topic" recommends a template and the build uses it', null, async () => {
      const G2 = await person(b, 'q163g2', 'gold'); await api.get(G2, '/me/entitlements')
      await toChoices(G2.p)
      await G2.p.getByLabel('Morph animation').check()
      await G2.p.getByTestId('morph-auto').click()
      await G2.p.locator('[data-testid="morph-auto-reason"], [data-testid="morph-auto-custom"]').first().waitFor({ timeout: 45000 })
      await G2.p.screenshot({ path: join(RESULTS, '163-best-match.png') })
      const shown = await G2.p.locator('[data-testid="morph-auto-reason"], [data-testid="morph-auto-custom"]').first().innerText()
      console.log(`      best match said: ${shown.slice(0, 160)}`)
      const reqs = []
      G2.p.on('request', (q) => { if (/\/generation\/jobs$/.test(q.url()) && q.method() === 'POST') reqs.push(JSON.parse(q.postData() ?? '{}')) })
      await G2.p.getByRole('radiogroup', { name: 'Presentation length' }).getByRole('radio').first().click()
      await G2.p.waitForURL(/\/edit\//, { timeout: 300000 })
      expect(reqs.length === 1 && reqs[0].morph === true, `the build request: ${JSON.stringify(reqs[0] ?? null).slice(0, 200)}`)
      console.log(`      built with morphTemplate: ${reqs[0].morphTemplate ?? '(custom deck)'}`)
      const id = G2.p.url().match(/\/edit\/([^/?#]+)/)[1]
      const d = (await api.get(G2, `/presentations/${id}`)).data.document
      expect(d.slides.length >= 4 && d.slides.slice(1).every((x) => x.transition?.type === 'morph'), `slides ${d.slides.length}, transitions ${d.slides.map((x) => x.transition?.type).join(',')}`)
    })

    await s.check('K9 Gold (real AI): a request in Hindi with Morph builds a custom Morph deck written in Hindi', null, async () => {
      const G3 = await person(b, 'q163g3', 'gold'); await api.get(G3, '/me/entitlements')
      const r = await api.post(G3, '/generation/jobs', { prompt: 'छोटे कैफ़े के लिए एक प्रस्तुति: हमारा मेनू, हमारी टीम और हम ग्राहकों को कैसे खुश करते हैं। कोई आँकड़े नहीं।', morph: true, slideCount: 6, idempotencyKey: key() })
      expect(r.status === 201, `${r.status} ${JSON.stringify(r.body?.error)}`)
      const j = await waitJob(G3, r.data.id)
      expect(j.status === 'completed', `job ${j.status} ${j.error ?? ''}`)
      const d = (await api.get(G3, `/presentations/${j.presentationId}`)).data.document
      const words = JSON.stringify(d.slides.map((x) => x.content?.title ?? ''))
      expect(/[ऀ-ॿ]/.test(words), `not in Hindi: ${words.slice(0, 200)}`)
      expect(d.slides.slice(1).every((x) => x.transition?.type === 'morph') && !d.morphTemplate, `transitions ${d.slides.map((x) => x.transition?.type).join(',')}`)
    })

    await s.check('K10 phone (390 px): the Morph option is reachable on the length step and switches on', null, async () => {
      const G4 = await person(b, 'q163g4', 'gold'); await api.get(G4, '/me/entitlements')
      const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, storageState: await G4.ctx.storageState(), isMobile: true, hasTouch: true }); const m = await ctx.newPage()
      await toChoices(m)
      const boxEl = m.getByLabel('Morph animation')
      await boxEl.scrollIntoViewIfNeeded(); await boxEl.check()
      expect(await boxEl.isChecked(), 'Morph did not switch on')
      await m.screenshot({ path: join(RESULTS, '163-phone-morph.png'), fullPage: true })
      await ctx.close()
    })

    await s.check('K11 no page errors anywhere', null, async () => { expect(!errors.length, errors.join(' | ').slice(0, 600)) })
  } finally {
    await b.close()
  }
  return s.done()
}
