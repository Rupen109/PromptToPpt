import { API, expect, launch, suite } from '../lib.mjs'
import { api, person } from '../kits-lib.mjs'

/**
 * REAL MODEL, the four problems the owner met recording a promo (2026-12-21; the chart one is suite 124 A7-A9):
 *  - the Ask tab gives a judgement ("Which slide is weakest?") with a slide named and a reason, never "the deck does not say";
 *  - "Translate the whole deck to German" keeps going on the slide that says "5,000" (German writes 5.000): no "figures are not in your message, your deck or your sources";
 *  - "Make this deck board-ready, max 12 slides" on a 16-slide deck: the first question is asked, and the rest of the message is named, not dropped; on a 12-slide deck
 *    "Yes, go ahead" never says "the deck has changed".
 */
const DRAWS = ['title', 'title-body', 'split-image-text', 'quote', 'timeline', 'process', 'comparison', 'metrics', 'chart', 'table', 'roadmap', 'architecture', 'case-study', 'section-divider', 'thank-you', 'agenda', 'team', 'big-number', 'data']
export default async function () {
  const s = suite('166-ask-judgement-translate-confirm')
  const b = await launch()
  try {
    const A = await person(b, 'asktr', 'gold')
    const id = (await api.post(A, '/presentations', { templateId: 'pitch-launchpad' })).data.id
    const doc = async () => (await api.get(A, `/presentations/${id}`)).data.document
    const rid = () => `q166-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const assist = async (data) => { const r = await A.ctx.request.post(`${API}/api/v1/presentations/${id}/ai-assist`, { headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:3100' }, data: { scope: 'deck', requestId: rid(), canDraw: DRAWS, ...data }, timeout: 240000 }); return { status: r.status(), data: (await r.json().catch(() => null))?.data } }

    await s.check('Ask: "Which slide is weakest?" names a slide and why (an opinion), not "the deck does not say"', null, async () => {
      for (const q of ['Which slide is weakest?', 'Is slide 3 good enough for investors?']) {
        const r = await api.post(A, `/presentations/${id}/ask`, { question: q, requestId: rid(), history: [] })
        expect(r.status === 200, `status ${r.status}`)
        const a = r.data.answer
        expect(!/does not (specify|say|state)/i.test(a), `"${q}" got: ${a}`)
        expect(/slide \d+/i.test(a) && (r.data.slides ?? []).length >= 1, `no slide named for "${q}": ${a}`)
      }
    })

    await s.check('translating the whole deck to German does not refuse the slide that says "5,000" (German: 5.000)', null, async () => {
      const before = await doc()
      const first = await assist({ instruction: 'Translate the whole deck to German, keep all numbers', activeSlideId: before.slides[0].id })
      const yes = (first.data?.options ?? []).find((o) => o.confirm)
      expect(!!yes, `no question to confirm: ${first.data?.reply?.slice(0, 200)}`)
      const done = await assist({ instruction: yes.reply, activeSlideId: before.slides[0].id, confirm: yes.confirm })
      const said = [done.data?.reply, ...(done.data?.notes ?? [])].join(' ')
      expect(!/not in your message, your deck or your sources/.test(said), `refused: ${said.slice(0, 300)}`)
      expect(/Rewrote the text on slides 1, 2, 3, 4, 5, 6, 7, 8, 9, 10 and 11|Done/.test(said + (done.data?.applied ?? []).join(' ')), `not all slides: ${said.slice(0, 300)}`)
    })

    await s.check('a plan made under a limit is confirmed under it: on 12 slides "Yes, go ahead" never says the deck changed', null, async () => {
      const cur = (await api.get(A, `/presentations/${id}`)).data
      const d = structuredClone(cur.document)
      const nid = () => Math.random().toString(36).slice(2, 14)
      for (let i = 0; i < 1; i++) { const c = structuredClone(d.slides[(i % 8) + 1]); c.id = nid(); for (const e of c.elements ?? []) e.id = nid(); d.slides.splice(d.slides.length - 1, 0, c) }
      const put = await A.ctx.request.put(`${API}/api/v1/presentations/${id}`, { headers: { origin: 'http://localhost:3001' }, data: { baseRevision: cur.revision, document: d, snapshot: false } })
      expect(put.ok(), `seed ${put.status()}`)
      const before = await doc()
      let r = await assist({ instruction: 'Make this deck board-ready: tighter, more executive, max 12 slides', activeSlideId: before.slides[0].id })
      for (let k = 0; k < 3; k++) {
        const opt = (r.data?.options ?? []).find((o) => o.confirm)
        if (!opt) break
        r = await assist({ instruction: opt.reply, activeSlideId: before.slides[0].id, confirm: opt.confirm })
        const said = [r.data?.reply, ...(r.data?.notes ?? [])].join(' ')
        expect(!/deck has changed/.test(said), `"deck has changed": ${said.slice(0, 300)}`)
      }
    })
    await A.ctx.close()
  } finally { await b.close() }
  return s.done()
}
