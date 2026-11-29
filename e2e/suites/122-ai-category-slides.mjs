import { expect, launch, suite } from '../lib.mjs'
import { api, person } from '../kits-lib.mjs'

/**
 * REAL MODEL: the five category slide types (funnel, SWOT, pricing, pillars, knowledge check) in decks the AI writes. One deck per category, each prompt asking in plain
 * words for what one of those slides is for. Checks: every deck is built and clean, the AI uses the new slide types where the words call for them, pricing only appears with
 * prices the person gave, and a funnel's figures are the person's own. Costs five generations on the configured model.
 */
const TOPICS = {
  strategy: 'A 7-slide board presentation for Crumb & Co, a bakery chain opening in a second city: a SWOT analysis of the move, and the three strategic pillars for next year.',
  pitch: 'An 8-slide seed pitch for Pawpal, a pet-care app. Plans: Basic $5 a month, Plus $12 a month, Family $20 a month. Last month: 20,000 downloads, 4,000 sign-ups, 900 paying users.',
  education: 'A 6-slide lesson for year 7 students on photosynthesis, ending with a quick quiz question to check they understood.',
  sales: 'A 7-slide sales proposal from Sparkle Cleaning to an office park. Our plans: Weekly $400 a month, Twice weekly $700 a month, Daily $1,500 a month.',
  marketing: 'A 7-slide marketing plan for Brewline, a new coffee brand: the customer journey from first seeing us to becoming a loyal regular, and our four brand pillars.',
}
const NEW = ['funnel', 'swot', 'pricing', 'pillars', 'quiz']

export default async function () {
  const s = suite('122-ai-category-slides')
  const b = await launch()
  const people = {}
  for (const key of Object.keys(TOPICS)) people[key] = await person(b, `cat${key}`, 'pro')
  const decks = {}
  try {
    await s.check('five real decks are generated, one per category (real model, whole pipeline)', null, async () => {
      await Promise.all(Object.entries(TOPICS).map(async ([key, prompt]) => {
        const P = people[key]
        const job = await api.post(P, '/generation/jobs', { prompt, idempotencyKey: `cat-${key}-${Math.random().toString(36).slice(2)}` })
        expect(job.status === 201, `${key}: job ${job.status} ${JSON.stringify(job.body).slice(0, 200)}`)
        for (let i = 0; i < 160; i++) {
          const v = (await api.get(P, `/generation/jobs/${job.data.id}`)).data
          if (v.status === 'completed') { decks[key] = (await api.get(P, `/presentations/${v.presentationId}`)).data.document; return }
          if (['failed', 'cancelled'].includes(v.status)) throw new Error(`${key}: job ${v.status} ${v.error ?? ''}`)
          await new Promise((r) => setTimeout(r, 4000))
        }
        throw new Error(`${key}: did not finish in time`)
      }))
    })
    const layouts = (key) => (decks[key]?.slides ?? []).map((sl) => sl.layoutId)
    for (const key of Object.keys(TOPICS)) console.log(`      ${key}: ${layouts(key).join(', ')}`)

    await s.check('every deck is clean: no slide has a validation error', null, async () => {
      for (const [key, doc] of Object.entries(decks)) {
        const bad = doc.slides.flatMap((sl, i) => (sl.validation?.issues ?? []).filter((x) => x.severity === 'error').map((x) => `${key} slide ${i + 1} ${sl.layoutId}: ${x.code}`))
        expect(bad.length === 0, bad.slice(0, 3).join(' · '))
      }
    })

    await s.check('the AI uses the new slide types where the words ask for them (at least 3 of the 5 across the decks; the SWOT and the quiz where asked)', null, async () => {
      const used = NEW.filter((t) => Object.keys(decks).some((k) => layouts(k).includes(t)))
      expect(used.length >= 3, `only ${used.join(', ') || 'none'} used`)
      expect(layouts('strategy').includes('swot'), `strategy deck has no SWOT: ${layouts('strategy').join(', ')}`)
      expect(layouts('education').includes('quiz'), `lesson has no knowledge check: ${layouts('education').join(', ')}`)
    })

    await s.check('pricing only with the person’s own prices; funnel figures only the person’s own', null, async () => {
      for (const [key, doc] of Object.entries(decks)) {
        for (const sl of doc.slides) {
          if (sl.layoutId === 'pricing') {
            expect(key === 'pitch' || key === 'sales', `${key}: a pricing slide although no prices were given`)
            for (const t of sl.content?.tiers ?? []) expect(/\$?(5|12|20|400|700|1,?500)\b/.test(t.price) || /custom/i.test(t.price), `${key}: invented price ${t.price}`)
          }
          if (sl.layoutId === 'funnel') for (const st of sl.content?.stages ?? []) if (st.value) expect(key === 'pitch' && /(20,?000|4,?000|900|20K|4K)/i.test(st.value), `${key}: invented funnel figure ${st.value}`)
        }
      }
    })
    await s.check('a knowledge check the AI wrote reveals its answer on the click and marks a real option', null, async () => {
      const q = decks.education?.slides.find((sl) => sl.layoutId === 'quiz')
      if (!q) return // reported by the check above
      expect(q.content.answer < q.content.options.length, `answer ${q.content.answer} of ${q.content.options.length} options`)
      expect(q.effects?.[0]?.start === 'click', 'no click reveal')
    })
  } finally {
    for (const P of Object.values(people)) await P.ctx.close().catch(() => {})
    await b.close()
  }
  return s.done()
}
