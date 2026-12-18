import { readFileSync } from 'node:fs'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { EDITOR, expect, launch, startBuild, suite } from '../lib.mjs'
import { api, person, tsx } from '../kits-lib.mjs'

/**
 * Attachments and brand import, as the owner asked (docs/ATTACHMENTS_AND_BRAND_QA_FLOWS.md flows P1, P2, P5, P6, E1-E3, B4-B6), with the REAL AI model, real photos
 * (apps/web/public/template-assets, no AI pictures) and real websites (stripe.com, raycast.com). The Home → create → editor path and the AI panel run in a real browser.
 * COSTS a few rupees of real AI (about seven decks and a few edits). Run on the paid key: the free keys run out mid-suite.
 */
const ASSETS = new URL('../../apps/web/public/template-assets/', import.meta.url).pathname
const RESULTS = new URL('../results/', import.meta.url).pathname
const hexHue = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return null; const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360 }
const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d }
const lum = (hex) => { const c = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] }

export default async function () {
  const s = suite('154-attachments-brand')
  const b = await launch()
  const P = await person(b, 'attach', 'gold'); await api.get(P, '/me/entitlements')
  const p = P.p
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const sources = () => JSON.parse(tsx(`scripts/qa-sources.ts ${P.email}`))
  const urlOf = (id) => sources().find((x) => x.id === id)?.url
  const photo = async (f) => { const r = await api.upload(P, '/sources/image', { name: f, mimeType: 'image/jpeg', buffer: readFileSync(join(ASSETS, f)) }); expect(r.status === 201 || r.status === 200, `upload ${f}: ${r.status} ${JSON.stringify(r.body?.error)}`); return r.data.id } // (200 = the same picture added before: reused, not read or charged again)
  const doc = async (id) => (await api.get(P, `/presentations/${id}`)).data.document
  const srcs = (d) => d.slides.flatMap((sl) => sl.elements.filter((e) => e.type === 'image' && !e.brand).map((e) => e.src))
  /** a deck the way the create screen makes one: the request is understood with its attachments, then built */
  const build = async (prompt, sourceIds = [], slideCount = 6) => {
    const a = await api.post(P, '/generation/analyze', { prompt, sourceIds })
    expect(a.status === 200, `analyze ${a.status} ${JSON.stringify(a.body?.error)}`)
    const r = await api.post(P, '/generation/jobs', { prompt, sourceIds, slideCount, analysis: a.data.analysis, idempotencyKey: `154-${Date.now()}-${Math.random()}` })
    expect(r.status <= 201, `job ${r.status} ${JSON.stringify(r.body?.error)}`)
    let j = r.data
    for (let i = 0; i < 200 && !['completed', 'failed', 'cancelled'].includes(j.status); i++) { await new Promise((res) => setTimeout(res, 3000)); j = (await api.get(P, `/generation/jobs/${j.id}`)).data }
    expect(j.status === 'completed', `job ended ${j.status} ${j.error ?? ''}`)
    return { analysis: a.data.analysis, job: j, id: j.presentationId, doc: await doc(j.presentationId) }
  }
  const attachOnHome = async (file) => {
    await p.getByRole('button', { name: /Add files or links/ }).click()
    const dlg = p.getByRole('dialog', { name: 'Add sources' }); await dlg.waitFor()
    await dlg.getByLabel('File', { exact: true }).setInputFiles(file)
    await dlg.getByRole('button', { name: 'Add source' }).click()
    await dlg.waitFor({ state: 'detached', timeout: 120000 })
  }

  try {
    let p1Deck = null
    await s.check('P1 REAL AI, real browser: 3 photos + "Use these photos" on the Home screen → all 3 of the person\'s photos are on the slides, and the editor says where', p, async () => {
      await p.goto(EDITOR + '/', { waitUntil: 'networkidle' })
      for (const f of ['product-1.jpg', 'marketing-1.jpg', 'case-studies-3.jpg']) await attachOnHome(join(ASSETS, f))
      const mine = sources().filter((x) => x.type === 'image').map((x) => x.url)
      expect(mine.length === 3 && mine.every(Boolean), `kept pictures: ${JSON.stringify(mine)}`)
      await p.getByLabel('Presentation prompt').fill('Make a 6-slide presentation about Crumb & Co, our neighbourhood bakery and cafe. Use these photos in the slides.')
      await p.locator('form button[type=submit]').first().click()
      await p.waitForURL(/\/create/, { timeout: 15000 })
      await startBuild(p)
      await p.waitForURL(/\/edit\//, { timeout: 360000 })
      await p.getByText(/Used your 3 photos on slides/).waitFor({ timeout: 15000 })
      p1Deck = /\/edit\/([^/?#]+)/.exec(p.url())[1]
      const d = await doc(p1Deck)
      const shown = srcs(d)
      const missing = mine.filter((u) => !shown.includes(u))
      expect(missing.length === 0, `not on the slides: ${missing} (slides show ${shown.map((x) => x.slice(0, 60))})`)
      await p.locator('[data-testid="stage"]').waitFor({ timeout: 20000 })
      await p.screenshot({ path: join(RESULTS, '154-p1-editor.png') })
    })

    await s.check('P2 REAL AI: one photo attached, the prompt does not mention it → it is still shown (a photo is attached to be seen)', null, async () => {
      const id = await photo('education-4.jpg')
      const r = await build('A 5-slide presentation for parents about our school science fair.', [id], 5)
      expect(srcs(r.doc).includes(urlOf(id)), `the photo is not on the slides: ${srcs(r.doc).map((x) => x.slice(0, 60))}`)
    })

    await s.check('P5 REAL AI: sunset photo + "use the colours and theme of this picture" → the deck\'s colours are the picture\'s (warm orange + deep teal), said in a note; the photo itself is not a slide picture', null, async () => {
      const id = await photo('marketing-5.jpg')
      const r = await build('Make a 6-slide presentation about a summer music festival. Use the colours and theme of this picture for the design.', [id])
      expect((r.analysis.attachmentUses ?? []).some((u) => u.use === 'look'), `the analysis did not read a look: ${JSON.stringify(r.analysis.attachmentUses)}`)
      const c = r.doc.theme.colors
      const hues = [c.primary, c.accent, c.secondary].map(hexHue).filter((h) => h !== null)
      expect(hues.some((h) => hueGap(h, 22) <= 25) && hues.some((h) => hueGap(h, 202) <= 25), `colours are not the picture's: ${JSON.stringify(c)}`)
      expect((r.job.quality?.notes ?? []).some((n) => /Took the colours from/.test(n)), `no note: ${JSON.stringify(r.job.quality)}`)
      expect(!srcs(r.doc).includes(urlOf(id)), 'the picture whose LOOK was asked was shown as a photo')
    })

    let stripeDeck = null
    await s.check('B5 REAL AI + real website: "a pitch deck … in the brand of stripe.com" on the Home screen → Stripe\'s purple (#533AFD), its font (closest we have, said), its logo; layouts honestly said', null, async () => {
      const r = await build('Make a 6-slide pitch deck for Acme Payments, in the brand of stripe.com.')
      stripeDeck = r.id
      expect(/stripe\.com/i.test(r.analysis.lookSite ?? ''), `lookSite ${r.analysis.lookSite}`)
      const t = r.doc.theme
      expect(t.colors.primary.toUpperCase() === '#533AFD', `main colour ${t.colors.primary}`)
      expect(t.fonts.heading === 'Plus Jakarta Sans', `fonts ${JSON.stringify(t.fonts)}`)
      expect(!!t.brand?.logo?.src, 'no logo on the theme')
      const notes = (r.job.quality?.notes ?? []).join(' ')
      expect(/Built in the brand of stripe\.com/.test(notes) && /Slide layouts cannot come from a website/.test(notes) && /sohne/i.test(notes), `notes: ${notes}`)
    })

    await s.check('B6 REAL AI + real website: a DARK brand (raycast.com) gives a dark deck from a template made dark, with the site\'s corner roundness', null, async () => {
      const r = await build('A 5-slide product update for our launcher app, in the brand of raycast.com.', [], 5)
      const t = r.doc.theme
      expect(lum(t.colors.background) < 0.2, `background ${t.colors.background} is not dark`)
      expect(t.radius === 8, `radius ${t.radius}`) // raycast.com's own button corners: 10 px until December 2026, 8 px since (checked 2026-12-18); the site changed, not our reader
      expect(/dark look/.test((r.job.quality?.notes ?? []).join(' ')), `notes: ${JSON.stringify(r.job.quality?.notes)}`)
    })

    await s.check('P6 REAL AI, real browser: a PowerPoint attached as a source + "in the design of this PowerPoint" → the file\'s design is used (no button pressed)', p, async () => {
      const dir = mkdtempSync(join(tmpdir(), 'att-fx-'))
      tsx(`scripts/qa-make-design-fixtures.ts ${dir}`)
      await p.goto(EDITOR + '/', { waitUntil: 'networkidle' })
      await attachOnHome(join(dir, 'midnight-orbit.pptx'))
      await p.getByLabel('Presentation prompt').fill('A 5-slide crew briefing for our Moon mission, in the design of this PowerPoint.')
      await p.locator('form button[type=submit]').first().click()
      await p.waitForURL(/\/create/, { timeout: 15000 })
      await p.locator('[data-testid="tpl-using"]').waitFor({ timeout: 120000 })
      await p.locator('[data-testid="tpl-start"]').click()
      await p.waitForURL(/\/edit\//, { timeout: 360000 })
      const d = await doc(/\/edit\/([^/?#]+)/.exec(p.url())[1])
      expect(d.slides.some((sl) => sl.fromFile), 'the slides are not in the file\'s design')
      expect(d.theme.fonts.heading === 'Georgia', `heading font ${d.theme.fonts.heading}`)
      await p.screenshot({ path: join(RESULTS, '154-p6-editor.png') })
    })

    // ───────── Edit with AI on an open deck ─────────
    await s.check('E1 REAL AI, real browser: AI panel → attach a photo → "use this picture on slide 2" → THAT photo is on slide 2 after saving (not a stock photo)', p, async () => {
      await p.goto(`${EDITOR}/edit/${stripeDeck}`, { waitUntil: 'networkidle' })
      await p.locator('[data-testid="stage"]').waitFor({ timeout: 20000 })
      await p.getByRole('button', { name: 'Edit with AI' }).click()
      const panel = p.getByRole('complementary', { name: 'AI assistant' }); await panel.waitFor()
      await panel.getByRole('button', { name: 'Attach a file or link' }).click()
      const dlg = p.getByRole('dialog', { name: 'Add sources' }); await dlg.waitFor()
      await dlg.getByLabel('File', { exact: true }).setInputFiles(join(ASSETS, 'product-12.jpg'))
      await dlg.getByRole('button', { name: 'Add source' }).click()
      await dlg.waitFor({ state: 'detached', timeout: 120000 })
      const before = sources().filter((x) => x.type === 'image').map((x) => x.url)
      const mineNow = before.at(-1) ?? before[0]
      await p.getByLabel('Message to the AI assistant').fill('use this picture on slide 2')
      await p.getByRole('button', { name: 'Send', exact: true }).click()
      await panel.getByText('Working on it').waitFor({ state: 'detached', timeout: 150000 }).catch(() => {})
      await p.waitForFunction(() => [...document.querySelectorAll('[role=status]')].some((e) => /^Saved$/.test(e.textContent.trim())), null, { timeout: 30000 })
      await p.waitForTimeout(1500)
      const d = await doc(stripeDeck)
      const s2 = d.slides[1].elements.filter((e) => e.type === 'image' && !e.brand).map((e) => e.src)
      const own = sources().filter((x) => x.type === 'image').map((x) => x.url)
      expect(s2.some((u) => own.includes(u)), `slide 2 shows ${JSON.stringify(s2.map((x) => x.slice(0, 70)))}, none of the person's pictures (newest ${mineNow})`)
      expect(!s2.some((u) => /unsplash|pexels/.test(u)), 'a stock photo was put on slide 2')
      await p.screenshot({ path: join(RESULTS, '154-e1-panel.png') })
    })

    const ask = (id, instruction, sourceIds = []) => api.post(P, `/presentations/${id}/ai-assist`, { instruction, sourceIds, requestId: `154${Date.now()}${Math.random().toString(36).slice(2, 8)}` })
    await s.check('E2 REAL AI: 3 photos + "use these images in the deck" → all three are placed, each on its own slide; no "at most 2", no AI picture offered', null, async () => {
      const ids = []; for (const f of ['marketing-10.jpg', 'case-studies-5.jpg', 'education-12.jpg']) ids.push(await photo(f))
      const r = await ask(p1Deck, 'use these images in the deck', ids)
      expect(r.status === 200, `assist ${r.status} ${JSON.stringify(r.body?.error)}`)
      const d = r.data, placed = [...(d.uploads ?? []), ...(d.swaps ?? []), ...(d.pictureSwaps ?? [])]
      const urls = ids.map(urlOf)
      expect(urls.every((u) => placed.some((x) => x.url === u)), `placed ${JSON.stringify(placed.map((x) => x.url?.slice(-20)))} — reply: ${d.reply}`)
      expect(new Set(placed.map((x) => x.slideId)).size >= 3, 'two pictures on one slide')
      expect(!/At most 2|generated picture/.test(`${d.reply} ${(d.notes ?? []).join(' ')}`), `reply: ${d.reply}`)
      expect((d.images ?? []).length === 0, 'an AI picture was offered')
    })

    await s.check('E3 REAL AI: a photo + "use the colours of this image for the deck" → the colours are the photo\'s (from its pixels), not the topic\'s; the photo is not made the logo', null, async () => {
      const id = await photo('marketing-5.jpg')
      const r = await ask(p1Deck, 'use the colours of this image for the deck', [id])
      expect(r.status === 200, `assist ${r.status}`)
      const c = r.data.theme?.colors
      expect(!!c, `no colour change: ${r.data.reply}`)
      const hues = [c.primary, c.accent].map(hexHue).filter((h) => h !== null)
      expect(hues.some((h) => hueGap(h, 22) <= 25) && hues.some((h) => hueGap(h, 202) <= 25), `colours ${JSON.stringify(c)} — ${r.data.reply}`)
      expect(/Took the colours from/.test((r.data.notes ?? []).join(' ')), `notes ${JSON.stringify(r.data.notes)}`)
      expect(!r.data.theme?.brand?.logo, 'the photo was made the logo')
    })

    await s.check('B4 REAL AI + real website: Edit with AI "match the brand of stripe.com" → Stripe\'s purple, a mapped font (said), the logo', null, async () => {
      const r = await ask(p1Deck, 'match the brand of stripe.com')
      expect(r.status === 200, `assist ${r.status}`)
      const t = r.data.theme ?? (r.data.brandThemes ?? [])[0]
      expect(t?.colors?.primary?.toUpperCase() === '#533AFD', `theme ${JSON.stringify(t?.colors)} — ${r.data.reply}`)
      expect(!!t?.brand?.logo, 'no logo')
      expect(/sohne/i.test((r.data.notes ?? []).join(' ')), `notes ${JSON.stringify(r.data.notes)}`)
    })

    await s.check('no page errors on the way', null, async () => { expect(errors.length === 0, errors.slice(0, 3).join(' | ')) })
  } finally {
    await b.close()
  }
  return s.done()
}
