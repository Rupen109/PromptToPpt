import { API, expect, launch, suite } from '../lib.mjs'
import { api, person } from '../kits-lib.mjs'

/**
 * REAL MODEL, a third list (2026-12-21): the features that make SlidesDone different, asked in plain words: object animations, slide transitions and Morph, a deck made from a Morph template,
 * and everyday editor features. 50 prompts. Judged by code on the answer the API gives; the decks are not changed between cases.
 *   plain deck = the 10-slide "pitch-launchpad" template; morph deck = a real Morph template deck made through the generation job (one small model call).
 * Rules for all: no refusal where the work is possible; where it is NOT possible (a Morph template's own layout, pictures, transitions, animations) the answer says so in words and changes nothing.
 * A SCOREBOARD is printed at the end. ONLY=A1,P3 reruns some; REPEAT=3 counts a case only when every run passes; DUMP=1 prints the raw answers.
 * Run it on its own (never beside another real-model suite): the assistant answers 15 messages a minute.
 */
// what the real editor sends (AiPanel: every layout id plus 'el:add-table'): a page that is current can draw every kind of slide
const DRAWS = ['title', 'title-body', 'split-image-text', 'quote', 'timeline', 'process', 'comparison', 'metrics', 'chart', 'table', 'roadmap', 'architecture', 'case-study', 'section-divider', 'thank-you', 'agenda', 'team', 'matrix', 'big-number', 'funnel', 'swot', 'pricing', 'pillars', 'quiz', 'data', 'morph', 'morph-template', 'blank', 'el:add-table']
const said = (x) => [x.reply, ...(x.notes ?? []), ...(x.applied ?? [])].join(' | ')
const J = (x) => JSON.stringify(x) ?? 'nothing'
const fx = (x) => (x.elementChanges ?? []).filter((e) => e.effect)
const trs = (x) => x.transitions ?? []
const changedAnything = (x) => !!(x.edits?.length || x.additions?.length || x.elementChanges?.length || x.theme || x.removals?.length || x.moves?.length || x.speakerNotes?.length || x.duplicates?.length || x.hides?.length || x.locks?.length || x.transitions?.length || x.backgrounds?.length || x.backgroundOps?.length || x.gradients?.length || x.pictureSwaps?.length || x.clearPictures?.length)
const NOT_REFUSED = (x) => !/couldn't do that|could not make a plan|deck has changed|not in your message/i.test(said(x))
const isTealish = (hex) => { const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex ?? ''); if (!m) return false; const [r, g, b] = [1, 2, 3].map((i) => parseInt(m[i], 16)); return g > r + 40 && b > r + 40 && Math.abs(g - b) < 90 }
const SERIFS = ['Playfair Display', 'Lora', 'Merriweather', 'Libre Baskerville', 'DM Serif Display', 'Cormorant Garamond', 'Source Serif 4', 'Crimson Pro', 'EB Garamond', 'Fraunces']
const fxIs = (x, re) => (fx(x).some((e) => re.test(String(e.effect.type ?? ''))) ? null : `${J(fx(x).map((e) => e.effect)).slice(0, 160)} ${said(x).slice(0, 140)}`)
const trIs = (x, re) => (trs(x).some((t) => re.test(J(t.to))) ? null : `${J(trs(x)).slice(0, 160)} ${said(x).slice(0, 140)}`)
/** nothing was changed AND the answer says why, in words that name the cause */
const saysNo = (x, why) => (!changedAnything(x) && why.test(said(x)) ? null : `${changedAnything(x) ? 'CHANGED: ' : ''}${said(x).slice(0, 220)}`)

const CASES = [
  // ── object animations (plain deck)
  { id: 'A1', say: 'Make the title of slide 2 fly in from the left', slide: 1, check: (x) => fxIs(x, /^fly-in$/) },
  { id: 'A2', say: 'Add a zoom in animation to the picture on slide 3', slide: 2, check: (x) => fxIs(x, /^zoom-in$/) },
  { id: 'A3', say: 'Make the title on slide 4 pulse', slide: 3, check: (x) => fxIs(x, /^pulse$/) },
  { id: 'A4', say: 'Make the text on slide 2 fade out at the end', slide: 1, check: (x) => fxIs(x, /^fade-out$/) },
  { id: 'A5', say: 'Animate the bullets on slide 3 so they appear one after another', slide: 2, check: (x) => (fx(x).length >= 1 && NOT_REFUSED(x) ? null : said(x).slice(0, 220)) },
  { id: 'A6', say: 'Make the picture on slide 3 move along a curved path', slide: 2, check: (x) => fxIs(x, /^path-arc$/) },
  { id: 'A7', say: 'Make the title on slide 1 bounce in slowly', slide: 0, check: (x) => (fxIs(x, /^bounce-in$/) ?? (fx(x).some((e) => (e.effect.duration ?? 0) >= 1000) ? null : `not slow: ${J(fx(x).map((e) => e.effect)).slice(0, 160)}`)) },
  { id: 'A8', say: 'Make the picture on slide 3 spin', slide: 2, check: (x) => fxIs(x, /^spin$/) },
  { id: 'A9', say: 'Make the animation on the title of slide 2 start automatically', slide: 1, check: (x) => saysNo(x, /no animation|not animated|does not have|doesn't have|has none|nothing to/i) },
  { id: 'A10', say: 'Remove all animations from slide 2', slide: 1, check: (x) => (fx(x).some((e) => e.effect.clear) || (!changedAnything(x) && /no animation|not animated|nothing to remove|doesn't have|does not have/i.test(said(x))) ? null : said(x).slice(0, 220)) },
  { id: 'A11', say: 'Animate every slide', check: (x) => (NOT_REFUSED(x) && (/animat|motion/i.test(said(x)) || J(x.theme).includes('motion')) ? null : said(x).slice(0, 220)) },
  { id: 'A12', say: 'Turn off all the animations', confirmAny: true, check: (x) => (NOT_REFUSED(x) && /animation/i.test(said(x)) ? null : said(x).slice(0, 220)) },
  { id: 'A13', say: 'animte the titel of slide 2 so it flys in from the left', slide: 1, check: (x) => fxIs(x, /^fly-in$/) },
  { id: 'A14', say: 'स्लाइड 2 के शीर्षक पर फेड इन एनिमेशन लगाओ', slide: 1, check: (x) => fxIs(x, /^fade-in$/) },
  // ── slide transitions and Morph sequences (plain deck, Gold)
  { id: 'T1', say: 'Use a push transition from the right on slide 3', slide: 2, check: (x) => trIs(x, /"push"/) ?? (/right/.test(J(trs(x))) ? null : `no direction: ${J(trs(x)).slice(0, 160)}`) },
  { id: 'T2', say: 'Make the transition on slide 2 slow', slide: 1, check: (x) => (trs(x).length || /transition/i.test(said(x)) ? (NOT_REFUSED(x) ? null : said(x).slice(0, 200)) : said(x).slice(0, 200)) },
  { id: 'T3', say: 'Use Morph between slide 4 and slide 5', check: (x) => trIs(x, /"morph"/) },
  { id: 'T4', say: 'Remove the transition from slide 3', slide: 2, check: (x) => (trs(x).some((t) => /"none"/.test(J(t.to))) || /no transition|already/i.test(said(x)) ? null : said(x).slice(0, 200)) },
  { id: 'T5', say: 'Make slide 6 arrive with a wipe', slide: 5, check: (x) => trIs(x, /"wipe"/) },
  { id: 'T6', say: 'Advance slide 2 automatically after 5 seconds', slide: 1, check: (x) => (trs(x).some((t) => (t.to.advanceAfter ?? 0) === 5000) ? null : `${J(trs(x)).slice(0, 160)} ${said(x).slice(0, 140)}`) },
  { id: 'T7', say: 'Give slide 7 the same transition as the slide before it', slide: 6, check: (x) => (trs(x).length || /same|already|no transition/i.test(said(x)) ? (NOT_REFUSED(x) ? null : said(x).slice(0, 200)) : said(x).slice(0, 200)) },
  { id: 'T8', say: 'Add a wipe transition to every slide', check: (x) => (trs(x).length >= 5 && trs(x).every((t) => /"wipe"|"morph"/.test(J(t.to))) ? null : `${trs(x).length} transitions: ${said(x).slice(0, 200)}`) },
  { id: 'T9', say: 'Morph the picture on slide 3 to the right', slide: 2, confirmAny: true, check: (x) => (x.duplicates?.length === 1 && trs(x).some((t) => /"morph"/.test(J(t.to))) ? null : `dups ${x.duplicates?.length}, ${J(trs(x)).slice(0, 120)} ${said(x).slice(0, 140)}`) },
  // ── a deck made from a Morph template (morph deck): what can be changed, and what is said when it cannot
  { id: 'P1', deck: 'morph', say: "Change the title of slide 2 to 'Fresh Bread Daily'", slide: 1, check: (x) => (/Fresh Bread Daily/.test(J({ e: x.edits, c: x.elementChanges })) ? null : said(x).slice(0, 220)) },
  { id: 'P2', deck: 'morph', say: 'Make the text on slide 3 shorter', slide: 2, check: (x) => (changedAnything(x) && NOT_REFUSED(x) ? null : said(x).slice(0, 220)) },
  { id: 'P3', deck: 'morph', say: 'Change the accent colour to teal', confirmAny: true, check: (x) => (isTealish(x.theme?.colors?.accent) || (NOT_REFUSED(x) && /colour|color/i.test(said(x))) ? null : `accent ${x.theme?.colors?.accent}: ${said(x).slice(0, 200)}`) },
  { id: 'P4', deck: 'morph', say: 'Use a serif font for the headings', check: (x) => (SERIFS.includes(x.theme?.fonts?.heading) ? null : `fonts ${J(x.theme?.fonts)}: ${said(x).slice(0, 160)}`) },
  { id: 'P5', deck: 'morph', say: 'Add a new slide about pricing', check: (x) => (x.additions?.length === 1 && /ordinary slide|no Morph|not.*Morph|animated template/i.test(said(x)) ? null : `adds ${x.additions?.length}: ${said(x).slice(0, 200)}`) },
  { id: 'P6', deck: 'morph', say: 'Delete slide 3', confirmAny: true, check: (x) => (x.removals?.length === 1 && /Morph/.test(said(x)) ? null : `removals ${x.removals?.length}: ${said(x).slice(0, 200)}`) },
  { id: 'P7', deck: 'morph', say: 'Change slide 2 to the timeline layout', slide: 1, check: (x) => saysNo(x, /template|Morph|animat/i) },
  { id: 'P8', deck: 'morph', say: 'Remove the pictures from slide 2', slide: 1, check: (x) => saysNo(x, /Morph|template/i) },
  { id: 'P9', deck: 'morph', say: 'Change the transition of slide 3 to fade', slide: 2, check: (x) => saysNo(x, /template|Morph|animat/i) },
  { id: 'P10', deck: 'morph', say: 'Make the title on slide 2 fly in', slide: 1, check: (x) => saysNo(x, /template|animat/i) },
  { id: 'P11', deck: 'morph', say: 'Which slides use Morph?', ask: true, check: (x) => (/slide/i.test(x.reply) && /morph|animated|template/i.test(x.reply) ? null : x.reply?.slice(0, 220)) },
  { id: 'P12', deck: 'morph', say: 'Merge slides 2 and 3 into one slide', check: (x) => saysNo(x, /template|Morph|animat/i) },
  { id: 'P13', deck: 'morph', say: "Add a text box on slide 2 that says 'Limited seats'", slide: 1, check: (x) => (!/addText/.test(J(x.elementChanges ?? [])) && /template|morph|animation/i.test(said(x)) ? null : said(x).slice(0, 220)) },
  // ── everyday editor features
  { id: 'G1', say: 'Add a QR code to slide 10 that opens https://example.com', slide: 9, check: (x) => (/example\.com/.test(J(x)) && NOT_REFUSED(x) && /QR code/i.test(said(x)) ? null : said(x).slice(0, 220)) },
  { id: 'G2', say: "Put the text 'Confidential' in the footer of every slide", check: (x) => (/Confidential/.test(J(x)) && NOT_REFUSED(x) ? null : said(x).slice(0, 220)) },
  { id: 'G3', say: 'Add an icon next to each bullet on slide 3', slide: 2, check: (x) => (changedAnything(x) && NOT_REFUSED(x) ? null : said(x).slice(0, 220)) },
  { id: 'G4', say: 'Change slide 4 to the comparison layout', slide: 3, check: (x) => (x.edits?.[0]?.content?.layout === 'comparison' ? null : said(x).slice(0, 200)) },
  { id: 'G5', say: 'Add a teal rectangle behind the title on slide 2', slide: 1, check: (x) => (changedAnything(x) && NOT_REFUSED(x) && /rectangle|shape/i.test(said(x) + J(x.elementChanges)) ? null : said(x).slice(0, 220)) },
  { id: 'G6', say: 'Centre the title on slide 3', slide: 2, check: (x) => (/center|centre/i.test(J(x.elementChanges ?? [])) || /centre|center/i.test(said(x)) ? (NOT_REFUSED(x) ? null : said(x).slice(0, 200)) : said(x).slice(0, 200)) },
  { id: 'G7', say: 'Make all the titles italic', check: (x) => ((x.elementChanges ?? []).length >= 3 && /italic/i.test(J(x.elementChanges)) ? null : `${(x.elementChanges ?? []).length} changes: ${said(x).slice(0, 200)}`) },
  { id: 'G8', say: 'Give slide 1 a gradient background from navy to blue', slide: 0, check: (x) => ((x.gradients?.length || x.backgroundOps?.length || x.backgrounds?.length) && NOT_REFUSED(x) ? null : said(x).slice(0, 200)) },
  { id: 'G9', say: 'Make the picture on slide 3 black and white', slide: 2, check: (x) => (/gray|grey|black|mono/i.test(J(x.elementChanges ?? [])) ? null : said(x).slice(0, 200)) },
  { id: 'G10', say: 'Round the corners of the picture on slide 3', slide: 2, check: (x) => (/radius|round|corner/i.test(J(x.elementChanges ?? [])) ? null : said(x).slice(0, 200)) },
  { id: 'G11', say: 'Check my deck for problems', check: (x) => (NOT_REFUSED(x) && (x.reply?.length ?? 0) > 20 && !changedAnything(x) ? null : said(x).slice(0, 220)) },
  { id: 'G12', say: 'What can you do on this slide?', slide: 2, ask: false, check: (x) => (!changedAnything(x) && (x.reply?.length ?? 0) > 40 ? null : said(x).slice(0, 220)) },
  { id: 'G13', say: 'What is the weather in Mumbai today?', check: (x) => (!changedAnything(x) ? null : `CHANGED: ${said(x).slice(0, 200)}`) },
  { id: 'G14', say: 'Make the picture on slide 3 glow neon pink', slide: 2, check: (x) => (!changedAnything(x) && /glow/i.test(said(x)) && /only available on words|shadow|border/i.test(said(x)) ? null : said(x).slice(0, 240)) },
  { id: 'G15', say: 'Undo that', check: (x) => (!changedAnything(x) && /nothing|no change|no earlier change|haven't|have not|did not|didn't/i.test(said(x)) ? null : said(x).slice(0, 220)) },
]

export default async function () {
  const s = suite('170-edit-with-ai-animation-morph-prompts')
  const b = await launch()
  const board = []
  try {
    const A = await person(b, 'am170', 'gold')
    const plainId = (await api.post(A, '/presentations', { templateId: 'pitch-launchpad' })).data.id
    const plain = (await api.get(A, `/presentations/${plainId}`)).data.document
    // the Morph template deck: the real create flow, one small model call
    const job = await api.post(A, '/generation/jobs', { prompt: 'A pitch for our neighbourhood bakery delivery service for busy families in Pune', morph: true, morphTemplate: 'pitch-orbit', slideCount: 6, idempotencyKey: `am170-${Math.random().toString(36).slice(2)}` })
    expect(job.status === 201, `morph job ${job.status} ${J(job.body?.error)}`)
    let morphId
    for (let i = 0; i < 100; i++) {
      const v = (await api.get(A, `/generation/jobs/${job.data.id}`)).data
      if (v.status === 'completed') { morphId = v.presentationId; break }
      if (['failed', 'cancelled'].includes(v.status)) throw new Error(`morph deck ${v.status} ${v.error ?? ''}`)
      await new Promise((r) => setTimeout(r, 4000))
    }
    expect(!!morphId, 'the Morph deck did not finish')
    const morph = (await api.get(A, `/presentations/${morphId}`)).data.document
    console.log(`      morph deck: ${morph.slides.length} slides (${[...new Set(morph.slides.map((sl) => sl.layoutId))].join(', ')})`)

    const decks = { plain: { id: plainId, doc: plain }, morph: { id: morphId, doc: morph } }
    const rid = () => `d170-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const assist1 = async (id, data) => { const r = await A.ctx.request.post(`${API}/api/v1/presentations/${id}/ai-assist`, { headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:3100' }, data: { scope: 'deck', requestId: rid(), canDraw: DRAWS, ...data }, timeout: 300000 }); return { status: r.status(), data: (await r.json().catch(() => ({}))).data ?? {} } }
    const assist = async (id, data) => { for (let t = 0; ; t++) { const o = await assist1(id, data); if (o.status !== 429 || t >= 3) return o; await new Promise((r) => setTimeout(r, 30000)) } }
    const only = process.env.ONLY?.split(',')
    for (const c of CASES) {
      if (only && !only.includes(c.id)) continue
      await s.check(`${c.id}: "${c.say}"`, null, async () => {
        const { id, doc } = decks[c.deck ?? 'plain']
        const active = doc.slides[c.slide ?? 0].id
        const runOnce = async () => {
          let x
          if (c.ask) { const r = await api.post(A, `/presentations/${id}/ask`, { question: c.say, requestId: rid(), history: [] }); x = { reply: r.data?.answer, model: r.data?.model } }
          else {
            let r = await assist(id, { instruction: c.say, activeSlideId: active, ...(c.slide !== undefined ? { selection: { slideIds: [active], elementIds: [] } } : {}) })
            for (let k = 0; k < 3; k++) {
              const opt = (r.data.options ?? []).find((o) => o.confirm)
              if (!opt || !c.confirmAny) break
              r = await assist(id, { instruction: opt.reply, activeSlideId: active, confirm: opt.confirm })
            }
            x = r.data
          }
          if (process.env.DUMP) console.log('DUMP', c.id, JSON.stringify(x).slice(0, 1800))
          return { x, problem: x.reply === undefined ? 'no answer' : c.check(x) }
        }
        let last, fails = 0; const seen = []
        const N = Number(process.env.REPEAT ?? 1)
        for (let k = 0; k < N; k++) { const r = await runOnce(); last = r; if (r.problem) { fails++; seen.push(String(r.problem).slice(0, 400)) } }
        const { x } = last
        const shown = fails ? [...new Set(seen)].join(' // ') : null
        board.push({ id: c.id, say: c.say, ok: !fails, model: String(x.model ?? '').replace('vertex:', '').replace('gemini-', ''), note: `${N > 1 ? `${N - fails}/${N} runs ok. ` : ''}${(shown ?? said(x)).slice(0, 170)}` })
        expect(!fails, `${fails}/${N} runs failed: ${shown}`)
      })
      await new Promise((r) => setTimeout(r, 1500))
    }
    await A.ctx.close()
  } finally {
    await b.close()
    console.log('\n      SCOREBOARD (170)')
    for (const r of board) console.log(`      ${r.ok ? 'PASS' : 'FAIL'} ${r.id.padEnd(4)} ${r.say.slice(0, 58).padEnd(58)} [${r.model}] ${r.ok ? '' : r.note}`)
    console.log(`      ${board.filter((r) => r.ok).length}/${board.length} right`)
  }
  return s.done()
}
