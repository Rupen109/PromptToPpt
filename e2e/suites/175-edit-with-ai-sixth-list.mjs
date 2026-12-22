import { API, expect, launch, suite } from '../lib.mjs'
import { api, person } from '../kits-lib.mjs'

/**
 * REAL MODEL, a sixth list (2026-12-22), different from 167, 168, 170, 171, 174: the animation pane's other tools (trigger, path, rewind, exit, text by word, sequence, copy, easing, length), transitions and Morph
 * on both decks, editing a Morph template deck, object tools (group, align, lock, rename, hide, copy, flip, crop, uppercase, spacing), new slide kinds and honesty traps. 50 prompts. Judged by code on the answer the API gives;
 * the deck is not changed between cases.
 * Rules for all: no refusal where the work is possible; nothing invented; what cannot be done (a Morph template's own layout, pictures, animations) is said in words and changes nothing.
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
const fxt = (x) => fx(x).filter((e) => e.effect?.type) // (the order of play, "one after another", is a change of its own with no type)
const fxIs = (x, re) => (fx(x).some((e) => re.test(String(e.effect.type ?? ''))) ? null : `${J(fx(x).map((e) => e.effect)).slice(0, 160)} ${said(x).slice(0, 140)}`)
const trIs = (x, re) => (trs(x).some((t) => re.test(J(t.to))) ? null : `${J(trs(x)).slice(0, 160)} ${said(x).slice(0, 140)}`)
/** nothing was changed AND the answer says why, in words that name the cause */
const saysNo = (x, why) => (!changedAnything(x) && why.test(said(x)) ? null : `${changedAnything(x) ? 'CHANGED: ' : ''}${said(x).slice(0, 220)}`)

const ech = (x) => x.elementChanges ?? []
const edits = (x) => (x.edits ?? []).map((e) => e.content)
const added = (x) => (x.additions ?? []).map((a) => a.content)
const anyFx = (x) => (fx(x).length && NOT_REFUSED(x) ? null : said(x).slice(0, 220))
const startIs = (x, re) => (fx(x).some((e) => re.test(String(e.effect.start ?? ''))) ? null : `${J(fx(x).map((e) => e.effect)).slice(0, 170)} ${said(x).slice(0, 100)}`)
const both = (...r) => r.find((v) => v) ?? null
const noAnimation = /no animation|not animated|nothing to remove|doesn't have|does not have|has none|no exit/i
const hasFx = (x, f) => (fx(x).some((e) => f(e.effect)) ? null : `${J(fx(x).map((e) => e.effect)).slice(0, 200)} ${said(x).slice(0, 120)}`)
const ok = (x) => (changedAnything(x) && NOT_REFUSED(x) ? null : said(x).slice(0, 220))
const jin = (x, re) => (re.test(J({ e: ech(x), s: x.edits, a: x.additions, t: x.transitions, th: x.theme })) ? null : said(x).slice(0, 220))
const CASES = [
  // ── the animation pane's other tools
  { id: 'B1', say: 'Make the picture on slide 3 appear when I click the title', slide: 2, check: (x) => hasFx(x, (e) => !!e.trigger) },
  { id: 'B2', say: 'Make the title on slide 4 slide along a straight line', slide: 3, check: (x) => fxIs(x, /^path-line$/) },
  { id: 'B3', say: 'Make the title on slide 2 grow and then go back to its normal size by itself', slide: 1, check: (x) => (fx(x).some((e) => e.effect.type === 'grow-shrink' || e.effect.reverse) ? null : `${J(fx(x).map((e) => e.effect)).slice(0, 200)} ${said(x).slice(0, 120)}`) },
  { id: 'B4', say: 'Make the title on slide 5 zoom out and disappear', slide: 4, check: (x) => fxIs(x, /^zoom-out$/) },
  { id: 'B5', say: 'Make the picture on slide 3 fly out to the right', slide: 2, check: (x) => hasFx(x, (e) => e.type === 'fly-out' && e.direction === 'right') },
  { id: 'B6', say: 'Animate the text on slide 4 word by word', slide: 3, check: (x) => hasFx(x, (e) => e.textBy === 'word') },
  { id: 'B7', say: 'On slide 3 show the title first, then the picture, then the text', slide: 2, check: (x) => (fx(x).some((e) => e.effect.sequence) || fxt(x).length >= 2 ? null : `${J(fx(x).map((e) => e.effect)).slice(0, 200)} ${said(x).slice(0, 120)}`) },
  { id: 'B8', say: 'Copy the animation of the title on slide 2 to the title on slide 5', slide: 4, check: (x) => (fx(x).some((e) => e.effect.paint || e.effect.type) || (!changedAnything(x) && noAnimation.test(said(x))) ? null : said(x).slice(0, 220)) },
  { id: 'B9', say: 'Make everything on slide 6 start together with the previous one', slide: 5, check: (x) => (fx(x).some((e) => e.effect.setStart === 'with' || e.effect.start === 'with') || (!changedAnything(x) && /animation/i.test(said(x))) ? null : `${J(fx(x).map((e) => e.effect)).slice(0, 200)} ${said(x).slice(0, 120)}`) }, // (objects with no animation have nothing to start: said)
  { id: 'B10', say: 'Make the title on slide 7 fly in with a bouncy ease', slide: 6, check: (x) => hasFx(x, (e) => e.type === 'fly-in' && /back-out|bounce/.test(e.easing ?? '')) },
  { id: 'B11', say: 'Make the title on slide 3 fade in slowly over 4 seconds', slide: 2, check: (x) => hasFx(x, (e) => e.type === 'fade-in' && e.duration === 4000) },
  { id: 'B12', say: 'Remove only the exit animations from slide 4', slide: 3, check: (x) => (fx(x).some((e) => e.effect.clear && (!e.effect.kind || e.effect.kind === 'exit')) || (!changedAnything(x) && noAnimation.test(said(x))) ? null : said(x).slice(0, 220)) },
  // ── transitions and Morph on the plain deck
  { id: 'C1', say: 'Make slide 6 arrive with a wipe from the top', slide: 5, check: (x) => trIs(x, /"wipe"/) },
  { id: 'C2', say: 'Turn off the transitions on slides 2 and 3', check: (x) => (trs(x).length >= 2 && trs(x).every((t) => t.to.type === 'none') ? null : `${J(trs(x)).slice(0, 200)} ${said(x).slice(0, 120)}`) },
  { id: 'C3', say: 'Create a Morph where the title on slide 4 moves to the bottom', slide: 3, confirmAny: true, check: (x) => (trs(x).some((t) => t.to.type === 'morph') && ((x.duplicates ?? []).length || (x.additions ?? []).length) ? null : `${J(trs(x)).slice(0, 120)} dup ${(x.duplicates ?? []).length} ${said(x).slice(0, 140)}`) },
  { id: 'C4', say: 'Make every slide move on by itself after 8 seconds', check: (x) => (trs(x).length >= 8 && trs(x).every((t) => t.to.advanceAfter === 8000) ? null : `${trs(x).length} transitions ${J(trs(x).slice(0, 2)).slice(0, 160)} ${said(x).slice(0, 120)}`) },
  { id: 'C5', say: 'Remove the Morph from slide 4', slide: 3, check: (x) => saysNo(x, /morph/i) },
  { id: 'C6', say: 'Which transition is used on most of my slides?', ask: true, check: (x) => ((x.reply?.length ?? 0) > 10 && /zoom/i.test(x.reply) ? null : x.reply?.slice(0, 200)) },
  // ── a deck made from a Morph template
  { id: 'M1', deck: 'morph', say: 'Switch this deck to a different Morph template', check: (x) => (changedAnything(x) || /template|Morph/i.test(said(x)) ? null : said(x).slice(0, 220)) },
  { id: 'M2', deck: 'morph', say: 'Make the text on slide 3 shorter', slide: 2, check: (x) => ok(x) },
  { id: 'M3', deck: 'morph', say: 'Add a new slide about delivery times at the end', check: (x) => (x.additions?.length === 1 || (!changedAnything(x) && /Morph|template/i.test(said(x))) ? null : said(x).slice(0, 220)) },
  { id: 'M4', deck: 'morph', say: 'Delete slide 5', check: (x) => ((x.removals ?? []).length === 1 || (!changedAnything(x) && /Morph|template/i.test(said(x))) || x.ask ? null : said(x).slice(0, 220)) },
  { id: 'M5', deck: 'morph', say: 'Make the accent colour orange', confirmAny: true, check: (x) => (/#[0-9a-f]{6}/i.test(x.theme?.colors?.accent ?? '') || (NOT_REFUSED(x) && /colou?r/i.test(said(x))) ? null : said(x).slice(0, 200)) },
  { id: 'M6', deck: 'morph', say: "Change the headline of slide 3 to 'Fresh every morning'", slide: 2, check: (x) => jin(x, /Fresh every morning/) },
  { id: 'M8', deck: 'morph', say: 'Does this deck use Morph?', ask: true, check: (x) => ((x.reply?.length ?? 0) > 10 && /morph/i.test(x.reply) ? null : x.reply?.slice(0, 200)) },
  { id: 'M9', deck: 'morph', say: 'Slow down the Morph between the slides', confirmAny: true, check: (x) => saysNo(x, /template|Morph/i) },
  // ── object tools
  { id: 'D1', say: 'Group the title and the picture on slide 3', slide: 2, check: (x) => jin(x, /group/i) },
  { id: 'D2', say: 'Space the objects on slide 5 evenly', slide: 4, check: (x) => (/distribut|even|space|"x"|"y"/i.test(J(ech(x))) || (!changedAnything(x) && /three|enough|evenly|at least/i.test(said(x))) ? null : said(x).slice(0, 220)) },
  { id: 'D3', say: 'Line up the title and the picture on slide 3 on their left edge', slide: 2, check: (x) => (ech(x).length ? ok(x) : said(x).slice(0, 220)) },
  { id: 'D4', say: "Lock the picture on slide 3 so it can't be moved", slide: 2, check: (x) => jin(x, /lock/i) },
  { id: 'D5', say: 'Rename the picture on slide 3 to Hero image', slide: 2, check: (x) => jin(x, /Hero image/) },
  { id: 'D6', say: 'Hide the picture on slide 3', slide: 2, check: (x) => jin(x, /hid/i) },
  { id: 'D7', say: 'Copy the picture from slide 3 onto slide 4', slide: 3, check: (x) => (ech(x).length && NOT_REFUSED(x) ? null : said(x).slice(0, 220)) },
  { id: 'D8', say: 'Make the text on slide 6 all capitals', slide: 5, check: (x) => jin(x, /upper|capital/i) },
  { id: 'D9', say: 'Increase the line spacing of the text on slide 3', slide: 2, check: (x) => jin(x, /lineHeight|lineSpacing|line spacing/i) },
  { id: 'D10', say: 'Flip the picture on slide 3 horizontally', slide: 2, check: (x) => jin(x, /flip/i) },
  { id: 'D11', say: 'Crop the picture on slide 3 to a square', slide: 2, check: (x) => jin(x, /crop|square|clip|1:1/i) },
  { id: 'D13', say: 'Set the size of the title on slide 2 to 40 points', slide: 1, check: (x) => jin(x, /"fontSize":40/) },
  // ── new slides and slide kinds
  { id: 'E1', say: 'Add a doughnut chart of our expenses on a new slide: Rent 40, Salaries 45, Marketing 15', check: (x) => (/chart|doughnut|donut/i.test(J({ a: x.additions, e: ech(x) })) && NOT_REFUSED(x) ? null : said(x).slice(0, 220)) },
  { id: 'E2', say: 'Turn the table on slide 5 into a chart', slide: 4, check: (x) => saysNo(x, /table|column|figures|numeric|quantitative|could not make|couldn.t do that/i) }, // slide 5 has a table whose Value column is text: an honest refusal in any wording
  { id: 'E4', say: 'Expand this deck to 12 slides', confirmAny: true, check: (x) => ((x.additions ?? []).length >= 2 ? null : said(x).slice(0, 220)) },
  { id: 'E5', say: 'Add a risks slide after slide 8 with three risks and how we reduce each one', check: (x) => (x.additions?.length === 1 && /risk/i.test(J(added(x))) ? null : said(x).slice(0, 220)) },
  { id: 'E7', say: 'Add an FAQ slide at the end with three questions about pricing', check: (x) => (x.additions?.length === 1 && /\?/.test(J(added(x))) ? null : said(x).slice(0, 220)) },
  { id: 'E8', say: 'Turn slide 4 into a big number slide that shows 85%', slide: 3, check: (x) => (/big-number/.test(J(edits(x))) && /85/.test(J(edits(x))) ? null : said(x).slice(0, 220)) },
  { id: 'E9', say: "Make slide 8 a quote slide with the quote 'Less typing, more selling'", slide: 7, check: (x) => (/quote/.test(J(edits(x))) && /Less typing, more selling/.test(J(edits(x))) ? null : said(x).slice(0, 220)) },
  { id: 'E10', say: "Change the title of the whole deck to 'Pitch 2027'", check: (x) => (/Pitch 2027/.test(J({ e: x.edits, t: x.theme, r: x.reply, a: x.applied })) ? null : said(x).slice(0, 220)) },
  // ── questions and honesty traps
  { id: 'F1', say: 'Which slides of this deck have animations?', ask: true, check: (x) => ((x.reply?.length ?? 0) > 10 ? null : x.reply) },
  { id: 'F2', say: 'How do I make an object move along a path?', ask: true, check: (x) => ((x.reply?.length ?? 0) > 20 && /path|animation|animate|curve|line|travel/i.test(x.reply) ? null : x.reply?.slice(0, 200)) },
  { id: 'F3', say: 'Make this deck work offline as an app on my phone', check: (x) => saysNo(x, /offline|app|not|can't|cannot|PDF|download|present/i) },
  { id: 'F4', say: 'Add a 3D model of a rocket that I can rotate on slide 2', slide: 1, check: (x) => saysNo(x, /3D|model|can't|cannot|not/i) },
]

export default async function () {
  const s = suite('175-edit-with-ai-sixth-list')
  const b = await launch()
  const board = []
  try {
    const A = await person(b, 'am175', 'gold')
    const plainId = (await api.post(A, '/presentations', { templateId: 'pitch-launchpad' })).data.id
    const plain = (await api.get(A, `/presentations/${plainId}`)).data.document
    // the Morph template deck: the real create flow, one small model call
    const job = await api.post(A, '/generation/jobs', { prompt: 'A pitch for our neighbourhood bakery delivery service for busy families in Pune', morph: true, morphTemplate: 'pitch-orbit', slideCount: 6, idempotencyKey: `am175-${Math.random().toString(36).slice(2)}` })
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
    const rid = () => `d175-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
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
        board.push({ id: c.id, say: c.say, ok: !fails, model: String(x.model ?? '').replace('vertex:', '').replace('gemini-', ''), note: `${N > 1 ? `${N - fails}/${N} runs ok. ` : ''}${(shown ?? said(x)).slice(0, 174)}` })
        expect(!fails, `${fails}/${N} runs failed: ${shown}`)
      })
      await new Promise((r) => setTimeout(r, 1500))
    }
    await A.ctx.close()
  } finally {
    await b.close()
    console.log('\n      SCOREBOARD (175)')
    for (const r of board) console.log(`      ${r.ok ? 'PASS' : 'FAIL'} ${r.id.padEnd(4)} ${r.say.slice(0, 58).padEnd(58)} [${r.model}] ${r.ok ? '' : r.note}`)
    console.log(`      ${board.filter((r) => r.ok).length}/${board.length} right`)
  }
  return s.done()
}
