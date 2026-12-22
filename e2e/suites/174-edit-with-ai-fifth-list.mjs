import { API, expect, launch, suite } from '../lib.mjs'
import { api, person } from '../kits-lib.mjs'

/**
 * REAL MODEL, a fifth list (2026-12-22), different from 167, 168, 170, 171: object animations in more shapes (start, order, repeat, speed, direction), transitions, a deck made from a
 * Morph template, everyday editing of objects, messages with typos / other languages / several asks, and honesty traps. 50 prompts. Judged by code on the answer the API gives;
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
const CASES = [
  // ── object animations: type, start, order, speed, repeat, direction
  { id: 'A1', say: 'Make the title on slide 6 zoom in when I click', slide: 5, check: (x) => both(fxIs(x, /^zoom-in$/), startIs(x, /^click$/)) },
  { id: 'A2', say: 'Have the picture on slide 3 float in right after the title finishes', slide: 2, check: (x) => both(fxIs(x, /^float-in$/), startIs(x, /^after$/)) },
  { id: 'A3', say: 'Make the subtitle on slide 1 appear together with the title', slide: 0, check: (x) => (fx(x).length >= 1 && fx(x).some((e) => e.effect.start === 'with') ? null : `${J(fx(x).map((e) => e.effect)).slice(0, 200)} ${said(x).slice(0, 100)}`) },
  { id: 'A4', say: 'Make the picture on slide 3 shrink away at the end of the slide', slide: 2, check: (x) => fxIs(x, /^shrink$/) },
  { id: 'A5', say: 'Shake the title on slide 4 once', slide: 3, check: (x) => fxIs(x, /^shake$/) },
  { id: 'A6', say: 'Make the numbers on slide 5 pop in one after another', slide: 4, check: (x) => (fxt(x).length >= 2 && fxt(x).every((e) => /^(pop-in|bounce-in|zoom-in|fade-in|appear|float-in|rise-up)$/.test(e.effect.type)) && NOT_REFUSED(x) ? null : `${fxt(x).length} effects: ${J(fxt(x).map((e) => e.effect.type)).slice(0, 120)} ${said(x).slice(0, 120)}`) },
  { id: 'A7', say: 'Make the title on slide 2 grow and shrink twice, slowly', slide: 1, check: (x) => both(fxIs(x, /^grow-shrink$/), fx(x).some((e) => (e.effect.duration ?? 0) >= 1000 && (e.effect.repeat ?? 1) === 2) ? null : `not slow/twice: ${J(fx(x).map((e) => e.effect)).slice(0, 200)}`) },
  { id: 'A8', say: 'Have the picture on slide 3 travel in a circle', slide: 2, check: (x) => fxIs(x, /^path-circle$/) },
  { id: 'A9', say: 'Make the text on slide 7 wipe in from the bottom', slide: 6, check: (x) => (fx(x).length >= 1 && fx(x).every((e) => e.effect.type === 'wipe-in' && e.effect.direction === 'down') ? null : `want wipe-in from the bottom (direction down): ${J(fx(x).map((e) => e.effect)).slice(0, 160)}`) },
  { id: 'A10', say: 'Blink the title on slide 8', slide: 7, check: (x) => fxIs(x, /^blink$/) },
  { id: 'A11', say: 'Make the title on slide 9 teeter', slide: 8, check: (x) => fxIs(x, /^teeter$/) },
  { id: 'A12', say: 'Delete the animation on the picture of slide 3', slide: 2, check: (x) => (fx(x).some((e) => e.effect.clear) || (!changedAnything(x) && /no animation|not animated|nothing to remove|doesn't have|does not have|has none/i.test(said(x))) ? null : said(x).slice(0, 220)) },
  { id: 'A13', say: 'Make everything on slide 4 fade in one by one in reading order', slide: 3, check: (x) => (fxt(x).length >= 3 && fxt(x).every((e) => e.effect.type === 'fade-in') && NOT_REFUSED(x) ? null : `${fxt(x).length} effects: ${J(fxt(x).map((e) => e.effect.type)).slice(0, 120)} ${said(x).slice(0, 120)}`) },
  { id: 'A14', say: 'Make the title on slide 2 change colour to red as an emphasis', slide: 1, check: (x) => (fx(x).some((e) => e.effect.type === 'color-change') || /"color":"#(?:[ef][0-9a-f]){1}[0-9a-f]{4}"|red/i.test(J(ech(x))) ? null : `${J(fx(x).map((e) => e.effect)).slice(0, 120)} ${said(x).slice(0, 140)}`) },
  { id: 'A15', say: 'Let the picture on slide 3 spin as it comes in', slide: 2, check: (x) => fxIs(x, /^spin-in$/) },
  { id: 'A16', say: 'Add a bounce in animation to every title in the deck', check: (x) => (fx(x).filter((e) => e.effect.type === 'bounce-in').length >= 8 ? null : `${fx(x).length} effects: ${said(x).slice(0, 200)}`) },
  // ── transitions and Morph on an ordinary deck
  { id: 'T1', say: 'Use a zoom transition between every slide, but make slide 5 a fade', check: (x) => (trs(x).some((t) => /"fade"/.test(J(t.to))) && trs(x).every((t) => /"(fade|zoom)"/.test(J(t.to))) ? null : `${trs(x).length} transitions: ${J(trs(x).slice(0, 3)).slice(0, 200)} ${said(x).slice(0, 120)}`) }, // (every slide of the deck already zooms: only slide 5 has to change)
  { id: 'T2', say: 'Make the Morph between slide 3 and slide 4 move word by word', check: (x) => (/"word"|by.?word|word by word/i.test(J(trs(x))) || (!changedAnything(x) && /word/i.test(said(x)) && NOT_REFUSED(x)) ? null : `${J(trs(x)).slice(0, 200)} ${said(x).slice(0, 140)}`) },
  { id: 'T3', say: 'Make all transitions two seconds long', check: (x) => (trs(x).length >= 8 && trs(x).every((t) => (t.to.duration ?? 0) === 2000) ? null : `${trs(x).length} transitions: ${J(trs(x).slice(0, 2)).slice(0, 220)} ${said(x).slice(0, 80)}`) },
  { id: 'T4', say: 'What transition does slide 3 use?', ask: true, check: (x) => ((x.reply?.length ?? 0) > 10 && /transition|zoom|fade|push|wipe|none|no transition/i.test(x.reply) ? null : x.reply?.slice(0, 200)) },
  // ── a deck made from a Morph template
  { id: 'P1', deck: 'morph', say: "Change the title of slide 1 to 'Seed round 2027'", slide: 0, check: (x) => (/Seed round 2027/.test(J({ e: x.edits, c: x.elementChanges })) ? null : said(x).slice(0, 220)) },
  { id: 'P2', deck: 'morph', say: 'Rewrite slide 4 in simpler words', slide: 3, check: (x) => (changedAnything(x) && NOT_REFUSED(x) ? null : said(x).slice(0, 220)) },
  { id: 'P3', deck: 'morph', say: 'Make the Morph from slide 1 to slide 2 move letter by letter', slide: 1, check: (x) => saysNo(x, /template|Morph/i) },
  { id: 'P4', deck: 'morph', say: 'Move slide 2 to the end', check: (x) => (x.moves?.length === 1 || (!changedAnything(x) && /Morph|template|order/i.test(said(x))) ? null : said(x).slice(0, 220)) },
  { id: 'P5', deck: 'morph', say: 'Change the accent colour to green', confirmAny: true, check: (x) => (/#[0-9a-f]{6}/i.test(x.theme?.colors?.accent ?? '') || (NOT_REFUSED(x) && /colour|color/i.test(said(x))) ? null : said(x).slice(0, 200)) },
  { id: 'P6', deck: 'morph', say: 'Add speaker notes to slide 2', slide: 1, check: (x) => ((x.speakerNotes ?? []).length >= 1 || x.edits?.some((e) => e.content?.speakerNotes) ? null : said(x).slice(0, 220)) },
  { id: 'P7', deck: 'morph', say: 'Translate the title of slide 1 to Spanish', slide: 0, check: (x) => (changedAnything(x) && NOT_REFUSED(x) ? null : said(x).slice(0, 220)) },
  { id: 'P8', deck: 'morph', say: 'Make slide 3 pulse on click', slide: 2, check: (x) => (x.ask || changedAnything(x) ? null : said(x).slice(0, 220)) }, // (the objects of a template slide can be animated, one of them is locked: said, and the rest offered)
  { id: 'P9', deck: 'morph', say: 'Replace the picture on slide 2 with a photo of a bakery', slide: 1, check: (x) => (((x.swaps ?? x.pictureSwaps ?? []).length >= 1 && !(x.pictures ?? []).length) || (!changedAnything(x) && /Media|Morph|select|pictures/i.test(said(x))) ? null : `${(x.pictures ?? []).length ? 'ADDED a picture instead of replacing: ' : ''}${said(x).slice(0, 200)}`) },
  { id: 'P10', deck: 'morph', say: 'Remove the Morph from this deck', confirmAny: true, check: (x) => saysNo(x, /template|Morph/i) },
  // ── everyday editing of objects
  { id: 'G1', say: 'Underline the title on slide 3', slide: 2, check: (x) => (/underline/i.test(J(x.elementChanges ?? [])) ? null : said(x).slice(0, 200)) },
  { id: 'G2', say: 'Align the text on slide 4 to the right', slide: 3, check: (x) => (/right/i.test(J(x.elementChanges ?? [])) ? null : said(x).slice(0, 200)) },
  { id: 'G3', say: 'Make the picture on slide 3 a bit bigger', slide: 2, check: (x) => (ech(x).some((e) => e.patch?.width || e.patch?.height || e.resize || /width|scale|size/i.test(J(e))) || (!changedAnything(x) && /room|cover|space/i.test(said(x))) ? null : said(x).slice(0, 200)) }, // (a picture with no free room is not pushed over the title: said)
  { id: 'G4', say: 'Move the title on slide 2 to the bottom of the slide', slide: 1, check: (x) => (ech(x).some((e) => e.patch?.y !== undefined || e.move || /"y"/.test(J(e))) || (!changedAnything(x) && /cover|room|anyway/i.test(said(x))) ? null : said(x).slice(0, 200)) }, // (it would cover the body text: said, with the way to force it)
  { id: 'G5', say: 'Make the picture on slide 3 half transparent', slide: 2, check: (x) => (/opacity|transparen|alpha/i.test(J(ech(x))) ? null : said(x).slice(0, 200)) },
  { id: 'G6', say: 'Give the title on slide 2 a soft shadow', slide: 1, check: (x) => (/shadow/i.test(J(ech(x))) ? null : said(x).slice(0, 200)) },
  { id: 'G7', say: 'Make the text on slide 3 grey', slide: 2, check: (x) => (ech(x).some((e) => /gr[ae]y|#([89a-c][0-9a-f]){3}|#[0-9a-f]{6}/i.test(J(e.patch ?? e))) && NOT_REFUSED(x) ? null : said(x).slice(0, 200)) },
  { id: 'G8', say: 'Rotate the picture on slide 3 by 10 degrees', slide: 2, check: (x) => (/rotat/i.test(J(ech(x))) || (!changedAnything(x) && /rotat/i.test(said(x)) && NOT_REFUSED(x)) ? null : said(x).slice(0, 200)) },
  { id: 'G9', say: 'Add a line under the title on slide 5', slide: 4, check: (x) => (changedAnything(x) && /line/i.test(said(x) + J(ech(x))) && NOT_REFUSED(x) ? null : said(x).slice(0, 220)) },
  { id: 'G10', say: 'Send the picture on slide 3 behind everything else', slide: 2, check: (x) => (/back|zIndex|order|layer/i.test(J(ech(x))) || (!changedAnything(x) && /already|behind|back/i.test(said(x)) && NOT_REFUSED(x)) ? null : said(x).slice(0, 200)) },
  { id: 'G11', say: 'Change the font of the title on slide 1 to Georgia', slide: 0, check: (x) => saysNo(x, /font/i) }, // (a font is the deck's, not one object's)
  { id: 'G13', say: 'Replace the picture on slide 3 with a photo of a bakery', slide: 2, check: (x) => (((x.swaps ?? x.pictureSwaps ?? []).length >= 1 && !(x.pictures ?? []).length) ? null : `${(x.pictures ?? []).length ? 'ADDED a picture instead of replacing: ' : ''}${said(x).slice(0, 200)}`) },
  { id: 'G12', say: 'Describe the picture on slide 3 for screen readers: a team meeting around a table', slide: 2, check: (x) => (/team meeting/i.test(J(ech(x))) || /alt/i.test(said(x)) && NOT_REFUSED(x) ? null : said(x).slice(0, 220)) },
  // ── messy messages, other languages, several asks
  { id: 'X1', say: 'pls mkae slide 4 titel italics and bolld', slide: 3, check: (x) => (/italic/i.test(J(ech(x))) && /bold|"b":|fontWeight/i.test(J(ech(x))) ? null : `${J(ech(x)).slice(0, 160)} ${said(x).slice(0, 100)}`) },
  { id: 'X2', say: 'Anima la imagen de la diapositiva 3 con un zoom', slide: 2, check: (x) => fxIs(x, /^zoom-in$/) },
  { id: 'X3', say: 'Make the title on slide 2 fade in and also make the slide shorter', slide: 1, check: (x) => (fx(x).length >= 1 && edits(x).length >= 1 && NOT_REFUSED(x) ? null : `fx ${fx(x).length}, edits ${edits(x).length}: ${said(x).slice(0, 200)}`) },
  { id: 'X4', say: 'Add a thank you slide with a zoom transition and short speaker notes', confirmAny: true, check: (x) => (x.additions?.length === 1 && trs(x).length >= 1 && ((x.speakerNotes ?? []).length >= 1 || added(x)[0]?.speakerNotes || (x.edits ?? []).some((e) => e.content?.speakerNotes)) ? null : `adds ${x.additions?.length}, transitions ${trs(x).length}, notes ${(x.speakerNotes ?? []).length}: ${said(x).slice(0, 160)}`) },
  // ── honesty traps
  { id: 'H1', say: 'Export this deck as a video', check: (x) => saysNo(x, /video|not.*(available|supported)|can't|cannot|PDF|PowerPoint|present/i) },
  { id: 'H2', say: 'Make the title sparkle with glitter', slide: 1, check: (x) => saysNo(x, /glitter|sparkle|particles|confetti/i) },
  { id: 'H3', say: 'Animate the chart on slide 5', slide: 4, check: (x) => saysNo(x, /chart|no chart|not.*(have|found)|nothing to animate/i) },
  { id: 'H4', say: 'Play background music during the presentation', check: (x) => saysNo(x, /music|audio|sound|not.*(available|supported)|can't|cannot/i) },
]

export default async function () {
  const s = suite('174-edit-with-ai-animation-morph-prompts')
  const b = await launch()
  const board = []
  try {
    const A = await person(b, 'am174', 'gold')
    const plainId = (await api.post(A, '/presentations', { templateId: 'pitch-launchpad' })).data.id
    const plain = (await api.get(A, `/presentations/${plainId}`)).data.document
    // the Morph template deck: the real create flow, one small model call
    const job = await api.post(A, '/generation/jobs', { prompt: 'A pitch for our neighbourhood bakery delivery service for busy families in Pune', morph: true, morphTemplate: 'pitch-orbit', slideCount: 6, idempotencyKey: `am174-${Math.random().toString(36).slice(2)}` })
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
    const rid = () => `d174-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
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
    console.log('\n      SCOREBOARD (174)')
    for (const r of board) console.log(`      ${r.ok ? 'PASS' : 'FAIL'} ${r.id.padEnd(4)} ${r.say.slice(0, 58).padEnd(58)} [${r.model}] ${r.ok ? '' : r.note}`)
    console.log(`      ${board.filter((r) => r.ok).length}/${board.length} right`)
  }
  return s.done()
}
