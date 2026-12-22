import { API, expect, launch, suite } from '../lib.mjs'
import { api, person } from '../kits-lib.mjs'

/**
 * REAL MODEL, a seventh list (2026-12-22), different from 167, 168, 170, 171, 174, 175: effects not tried yet (rise up, split, transparency, letter by letter, spin and fade, drift, float away, enter then exit), more transitions
 * (replace all, duration, push, timers, flip = refused), editing a Morph template deck (bullet, title, notes, duplicate, move, translate, dark, bigger title), shapes, links, tables, comments, new slide kinds (funnel, comparison, team, process, pricing),
 * deck settings (4:3, watermark, footer date) and questions about the deck. 50 prompts. Judged by code on the answer the API gives;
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
  // ── animation effects not tried yet
  { id: 'A1', say: 'Make the title on slide 4 rise up from the bottom edge', slide: 3, check: (x) => fxIs(x, /^(rise-up|fly-in|float-in)$/) },
  { id: 'A2', say: 'Make the title on slide 6 split open as it appears', slide: 5, check: (x) => fxIs(x, /^split-in$/) },
  { id: 'A3', say: 'Make the picture on slide 3 fade to half see-through for a moment as an emphasis', slide: 2, check: (x) => fxIs(x, /^transparency$/) },
  { id: 'A4', say: 'Make all the pictures in the deck fade in', check: (x) => hasFx(x, (e) => e.type === 'fade-in') },
  { id: 'A5', say: 'Make the bullets on slide 3 appear one at a time, each on a click', slide: 2, check: (x) => hasFx(x, (e) => e.start === 'click' || !!e.trigger || !!e.sequence || e.textBy === 'paragraph') },
  { id: 'A6', say: 'Make the title on slide 7 type itself out letter by letter', slide: 6, check: (x) => hasFx(x, (e) => e.textBy === 'letter' || e.textBy === 'character') },
  { id: 'A7', say: 'Make the title on slide 2 spin and fade in at the same time', slide: 1, check: (x) => fxIs(x, /^(spin-in|grow-turn)$/) },
  { id: 'A8', say: 'Make the picture on slide 3 slowly drift to the left', slide: 2, check: (x) => fxIs(x, /^path-/) },
  { id: 'A9', say: 'Make the title on slide 5 float away upward at the end', slide: 4, check: (x) => hasFx(x, (e) => /^(float-out|fly-out)$/.test(e.type) && e.direction === 'up') },
  { id: 'A10', say: 'Make the title on slide 8 appear before everything else on that slide', slide: 7, check: (x) => anyFx(x) },
  { id: 'A11', say: 'Make the title on slide 2 fade in and then fade out a few seconds later', slide: 1, check: (x) => (fxt(x).length >= 2 && fx(x).some((e) => e.effect.type === 'fade-in') && fx(x).some((e) => e.effect.type === 'fade-out') ? null : `${J(fx(x).map((e) => e.effect)).slice(0, 220)} ${said(x).slice(0, 120)}`) },
  // ── transitions on the plain deck
  { id: 'T1', say: 'Use a flip transition on slide 5', slide: 4, check: (x) => saysNo(x, /flip|3D|cube|fade|slide|zoom|push|wipe|morph/i) },
  { id: 'T2', say: 'Replace all the zoom transitions with a fade', check: (x) => (trs(x).length >= 8 && trs(x).every((t) => t.to.type === 'fade') ? null : `${trs(x).length} transitions ${J(trs(x).slice(0, 2)).slice(0, 160)} ${said(x).slice(0, 120)}`) },
  { id: 'T3', say: 'Make the transition on slide 4 last three seconds', slide: 3, check: (x) => (trs(x).some((t) => t.to.duration === 3000) ? null : `${J(trs(x)).slice(0, 200)} ${said(x).slice(0, 120)}`) },
  { id: 'T4', say: 'Make slide 1 appear with a slow fade', slide: 0, check: (x) => trIs(x, /"fade"/) },
  { id: 'T5', say: 'Make slide 9 push in from the bottom', slide: 8, check: (x) => trIs(x, /"push"/) },
  { id: 'T6', say: 'Use Morph on every slide', confirmAny: true, check: (x) => (trs(x).some((t) => t.to.type === 'morph') || (!changedAnything(x) && /morph/i.test(said(x))) ? null : said(x).slice(0, 220)) },
  { id: 'T7', say: 'Make slides 2 and 3 move on by themselves after 4 seconds', check: (x) => (trs(x).length >= 2 && trs(x).every((t) => t.to.advanceAfter === 4000) ? null : `${J(trs(x)).slice(0, 220)} ${said(x).slice(0, 120)}`) },
  // ── a deck made from a Morph template
  { id: 'M1', deck: 'morph', say: 'Add a bullet about free delivery on slide 3', slide: 2, check: (x) => (/free delivery/i.test(J({ e: x.edits, c: ech(x) })) || (!changedAnything(x) && /Morph|template|layout/i.test(said(x))) ? null : said(x).slice(0, 220)) },
  { id: 'M2', deck: 'morph', say: 'Rewrite the title of slide 2 to be catchier', slide: 1, check: (x) => ok(x) },
  { id: 'M3', deck: 'morph', say: 'Add speaker notes to every slide', confirmAny: true, check: (x) => ((x.speakerNotes ?? []).length >= 3 || (x.edits ?? []).filter((e) => e.content?.speakerNotes).length >= 3 ? null : said(x).slice(0, 220)) },
  { id: 'M4', deck: 'morph', say: 'Duplicate slide 3', slide: 2, check: (x) => ((x.duplicates ?? []).length === 1 || (!changedAnything(x) && /Morph|template/i.test(said(x))) ? null : said(x).slice(0, 220)) },
  { id: 'M5', deck: 'morph', say: 'Move slide 4 to the end', check: (x) => ((x.moves ?? []).length === 1 || (!changedAnything(x) && /Morph|template/i.test(said(x))) || x.ask ? null : said(x).slice(0, 220)) },
  { id: 'M6', deck: 'morph', say: 'Translate this deck to Hindi', confirmAny: true, check: (x) => (changedAnything(x) || /Hindi|language|Latin|Morph|template/i.test(said(x)) ? null : said(x).slice(0, 220)) },
  { id: 'M7', deck: 'morph', say: 'Make the whole deck dark', confirmAny: true, check: (x) => (changedAnything(x) || /dark|Morph|template/i.test(said(x)) ? null : said(x).slice(0, 220)) },
  { id: 'M8', deck: 'morph', say: 'Make the title on slide 2 bigger', slide: 1, check: (x) => (ok(x) === null || /Morph|template/i.test(said(x)) ? null : said(x).slice(0, 220)) },
  // ── objects, shapes, tables, comments
  { id: 'D1', say: 'Add an arrow pointing at the picture on slide 3', slide: 2, check: (x) => jin(x, /arrow/i) },
  { id: 'D2', say: 'Add a star shape in the top right corner of slide 2', slide: 1, check: (x) => jin(x, /star/i) },
  { id: 'D3', say: 'Make the title on slide 6 a link that opens https://example.com', slide: 5, check: (x) => (/example\.com/.test(J({ e: ech(x), s: x.edits })) || (!changedAnything(x) && /link/i.test(said(x))) ? null : said(x).slice(0, 220)) },
  { id: 'D4', say: 'Turn the bullets on slide 3 into a numbered list', slide: 2, check: (x) => (/number|ordered|1\./i.test(J({ e: ech(x), s: x.edits })) || (!changedAnything(x) && /number|list/i.test(said(x))) ? null : said(x).slice(0, 220)) },
  { id: 'D5', say: 'Add a caption under the picture on slide 3 that says Our shop', slide: 2, check: (x) => jin(x, /Our shop/) },
  { id: 'D6', say: 'Make the picture on slide 3 fill the whole slide', slide: 2, check: (x) => (ech(x).length && NOT_REFUSED(x) ? null : said(x).slice(0, 220)) },
  { id: 'D7', say: 'Add a thin outline to the title on slide 2', slide: 1, check: (x) => jin(x, /outline|stroke/i) },
  { id: 'D8', say: 'Add a row to the table on slide 5', slide: 4, check: (x) => saysNo(x, /no table|table/i) }, // slide 5 is a metrics slide: no table, said honestly
  { id: 'D9', say: 'Make the three numbers on slide 5 dark blue', slide: 4, check: (x) => (ech(x).length && NOT_REFUSED(x) ? null : said(x).slice(0, 220)) },
  { id: 'D10', say: 'Change the label under the first number on slide 5 to Waitlist', slide: 4, check: (x) => jin(x, /Waitlist/) },
  { id: 'D11', say: 'Add a comment on slide 2 saying check these numbers', slide: 1, check: (x) => (/comment/i.test(said(x)) && NOT_REFUSED(x) ? null : said(x).slice(0, 220)) },
  { id: 'D12', say: 'Make the picture on slide 3 as wide as the title', slide: 2, check: (x) => ((ech(x).length && NOT_REFUSED(x)) || (!changedAnything(x) && /room|overlap|cover/i.test(said(x))) ? null : said(x).slice(0, 220)) }, // the picture has no free room to grow: said, with the way out
  // ── new slide kinds and deck settings
  { id: 'E1', say: 'Add a funnel slide: Visitors 1000, Signups 300, Paying 60', check: (x) => (x.additions?.length === 1 && /funnel/.test(J(added(x))) && /1000|1,000/.test(J(added(x))) ? null : said(x).slice(0, 220)) },
  { id: 'E2', say: 'Add a comparison slide: Monthly vs Yearly billing', check: (x) => (x.additions?.length === 1 && /comparison/.test(J(added(x))) ? null : said(x).slice(0, 220)) },
  { id: 'E3', say: 'Add a team slide with three people: Asha CEO, Ravi CTO, Meera Design', check: (x) => (x.additions?.length === 1 && /Asha/.test(J(added(x))) && /Ravi/.test(J(added(x))) && /Meera/.test(J(added(x))) ? null : said(x).slice(0, 220)) },
  { id: 'E4', say: 'Add a slide that shows our five step process: Plan, Build, Test, Launch, Learn', check: (x) => (x.additions?.length === 1 && ['Plan', 'Build', 'Test', 'Launch', 'Learn'].every((w) => J(added(x)).includes(w)) ? null : said(x).slice(0, 220)) },
  { id: 'E5', say: 'Add a pricing slide with two plans: Free and Pro $12', check: (x) => (x.additions?.length === 1 && /pricing/.test(J(added(x))) && /12/.test(J(added(x))) ? null : said(x).slice(0, 220)) },
  { id: 'E6', say: 'Change the slide size to 4:3', check: (x) => (changedAnything(x) || /4:3|size|aspect|ratio|can't|cannot|not/i.test(said(x)) ? null : said(x).slice(0, 220)) },
  { id: 'E7', say: 'Add a watermark that says DRAFT on every slide', check: (x) => (changedAnything(x) && /DRAFT/.test(J(x)) || (!changedAnything(x) && /watermark|can't|cannot|not/i.test(said(x))) ? null : said(x).slice(0, 220)) },
  { id: 'E8', say: "Add today's date in the footer of every slide", check: (x) => (changedAnything(x) && NOT_REFUSED(x) || (!changedAnything(x) && /date|footer/i.test(said(x))) ? null : said(x).slice(0, 220)) },
  // ── questions about the deck
  { id: 'Q1', say: 'Which slide has the most words?', ask: true, check: (x) => ((x.reply?.length ?? 0) > 10 && /slide\s*\d+/i.test(x.reply) ? null : x.reply?.slice(0, 200)) },
  { id: 'Q2', say: 'Does this deck have speaker notes?', ask: true, check: (x) => ((x.reply?.length ?? 0) > 10 && /note|speaker/i.test(x.reply) ? null : x.reply?.slice(0, 200)) },
  { id: 'Q3', say: 'Is the text on slide 3 too small to read?', ask: true, check: (x) => ((x.reply?.length ?? 0) > 10 ? null : x.reply) },
  { id: 'Q4', say: 'What animations does slide 4 have?', ask: true, check: (x) => ((x.reply?.length ?? 0) > 10 && /animat|none|no /i.test(x.reply) ? null : x.reply?.slice(0, 200)) },
]

export default async function () {
  const s = suite('176-edit-with-ai-seventh-list')
  const b = await launch()
  const board = []
  try {
    const A = await person(b, 'am176', 'gold')
    const plainId = (await api.post(A, '/presentations', { templateId: 'pitch-launchpad' })).data.id
    const plain = (await api.get(A, `/presentations/${plainId}`)).data.document
    // the Morph template deck: the real create flow, one small model call
    const job = await api.post(A, '/generation/jobs', { prompt: 'A pitch for our neighbourhood bakery delivery service for busy families in Pune', morph: true, morphTemplate: 'pitch-orbit', slideCount: 6, idempotencyKey: `am176-${Math.random().toString(36).slice(2)}` })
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
    const rid = () => `d176-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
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
    console.log('\n      SCOREBOARD (176)')
    for (const r of board) console.log(`      ${r.ok ? 'PASS' : 'FAIL'} ${r.id.padEnd(4)} ${r.say.slice(0, 58).padEnd(58)} [${r.model}] ${r.ok ? '' : r.note}`)
    console.log(`      ${board.filter((r) => r.ok).length}/${board.length} right`)
  }
  return s.done()
}
