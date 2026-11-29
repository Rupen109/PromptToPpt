import { API, EDITOR, expect, launch, suite } from '../lib.mjs'
import { JSON_HEADERS, api, person } from '../kits-lib.mjs'

/**
 * The round-3 templates (packages/theme templates/designs.ts, template-samples.ts, layout/variants.ts), in a real browser against the real server, on a FREE account:
 * the free one of a category opens as its own deck (its own slides, drawn in its own compositions), a Pro one is locked in the browser AND refused by the server,
 * and a knowledge check keeps its answer hidden until the presenter clicks. No AI is called.
 */
const settle = (ms) => new Promise((r) => setTimeout(r, ms))

export default async function () {
  const s = suite('121-layout-templates')
  const b = await launch()
  try {
    const A = await person(b, 'layouttpl')
    const { p } = A
    const deckOf = async (id) => (await api.get(A, `/presentations/${id}`)).data.document

    await s.check('Keystone (free in Business & Strategy) opens as its own deck: its SWOT and pillars slides, drawn in its own compositions', p, async () => {
      await p.goto(EDITOR + '/templates', { waitUntil: 'networkidle' })
      await p.getByLabel('Search templates').fill('Keystone')
      await p.getByRole('button', { name: /^Keystone —/ }).first().click()
      const dlg = p.getByRole('dialog'); await dlg.waitFor({ timeout: 8000 })
      expect(!/Upgrade/.test(await dlg.innerText()), 'a free template asks to upgrade')
      await dlg.getByRole('button', { name: /Use this template/ }).click()
      await p.waitForURL(/\/edit\//, { timeout: 25000 })
      const doc = await deckOf(p.url().split('/edit/')[1])
      const layouts = doc.slides.map((sl) => sl.layoutId)
      expect(layouts.length === 10, `${layouts.length} slides`)
      expect(layouts.includes('swot') && layouts.includes('pillars'), `slide types: ${layouts.join(', ')}`)
      expect(doc.theme.style.layouts?.pillars === 'temple' && doc.theme.style.layouts?.swot === 'letters', `compositions: ${JSON.stringify(doc.theme.style.layouts)}`)
      expect(JSON.stringify(doc).includes('Harbourline'), 'not the template’s own sample deck')
    })

    await s.check('Graphite Council (Pro) is locked on a free plan, and the server refuses it too (not just hidden)', p, async () => {
      await p.goto(EDITOR + '/templates', { waitUntil: 'networkidle' })
      await p.getByLabel('Search templates').fill('Graphite')
      await p.getByRole('button', { name: /^Graphite Council —/ }).first().click()
      const dlg = p.getByRole('dialog'); await dlg.waitFor({ timeout: 8000 })
      expect(/Upgrade/.test(await dlg.innerText()), 'no upgrade on a Pro template')
      await p.keyboard.press('Escape')
      const r = await api.post(A, '/presentations', { title: 'Try', aspectRatio: '16:9', templateId: 'strategy-graphite-council' })
      expect(r.status === 403, `server answered ${r.status}`)
    })

    // presenting needs a paid plan (free decks cannot be presented), so this one runs on a Pro account
    const P = await person(b, 'layouttplpro', 'pro')
    await s.check('a knowledge check (Lesson Plan) keeps its answer hidden while presenting until the presenter clicks (Pro account)', P.p, async () => {
      const p = P.p
      const deckOf = async (id) => (await api.get(P, `/presentations/${id}`)).data.document
      const r = await api.post(P, '/presentations', { title: 'Water cycle', aspectRatio: '16:9', templateId: 'education-lesson-plan' })
      expect(r.status === 200 || r.status === 201, `create answered ${r.status}`)
      const id = r.data.id
      const doc = await deckOf(id)
      const at = doc.slides.findIndex((sl) => sl.layoutId === 'quiz')
      expect(at >= 0, 'no knowledge-check slide')
      const ring = doc.slides[at].effects?.[0]?.elementId
      expect(!!ring && doc.slides[at].effects[0].start === 'click', 'no click reveal on the answer')
      await p.goto(`${EDITOR}/present/${id}?slide=${at + 1}`, { waitUntil: 'networkidle' })
      await p.locator('[data-testid=present]').waitFor()
      const el = p.locator(`[data-pt-el="${ring}"]`)
      await el.waitFor({ state: 'attached', timeout: 10000 })
      await settle(1500)
      const shown = () => el.evaluate((n) => { const cs = getComputedStyle(n); return cs.visibility === 'visible' && Number(cs.opacity) > 0.99 })
      expect(!(await shown()), 'the answer was visible before the click')
      await p.keyboard.press('Space')
      await settle(1200)
      expect(await shown(), 'the answer did not appear on the click')
    })
    void API; void JSON_HEADERS
    await A.ctx.close(); await P.ctx.close()
  } finally { await b.close() }
  return s.done()
}
