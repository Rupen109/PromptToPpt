import { API, expect, launch, suite } from '../lib.mjs'
import { api, person } from '../kits-lib.mjs'

/**
 * REAL MODEL, a fourth list (2026-12-21), different from 167, 168 and 170: words, structure, design, objects, data, animation timing, honesty traps, other languages and messages with
 * several asks. 50 prompts on the 10-slide "pitch-launchpad" deck (Gold). Judged by code on the answer the API gives; the deck is not changed between cases.
 * Rules for all: no refusal where the work is possible; nothing invented (blanks instead); what cannot be done is said in words and changes nothing.
 * ONLY=W1,S2 reruns some; REPEAT=3 counts a case only when every run passes; DUMP=1 prints the raw answers. Run it alone: the assistant answers 15 messages a minute.
 */
const said = (x) => [x.reply, ...(x.notes ?? []), ...(x.applied ?? [])].join(' | ')
const J = (x) => JSON.stringify(x) ?? 'nothing'
const fx = (x) => (x.elementChanges ?? []).filter((e) => e.effect)
const trs = (x) => x.transitions ?? []
const ech = (x) => x.elementChanges ?? []
const added = (x) => (x.additions ?? []).map((a) => a.content)
const edits = (x) => (x.edits ?? []).map((e) => e.content)
const changedAnything = (x) => !!(x.edits?.length || x.additions?.length || x.elementChanges?.length || x.theme || x.removals?.length || x.moves?.length || x.speakerNotes?.length || x.duplicates?.length || x.hides?.length || x.locks?.length || x.transitions?.length || x.backgrounds?.length || x.backgroundOps?.length || x.gradients?.length || x.pictureSwaps?.length || x.clearPictures?.length || x.patterns?.length || x.blurs?.length || x.slideModes?.length)
const NOT_REFUSED = (x) => !/couldn't do that|could not make a plan|deck has changed|not in your message/i.test(said(x))
const rgb = (hex) => { const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex ?? ''); return m ? [1, 2, 3].map((i) => parseInt(m[i], 16)) : null }
const isOrange = (hex) => { const c = rgb(hex); return !!c && c[0] > 200 && c[1] > 80 && c[1] < 205 && c[2] < 110 }
const isGold = (hex) => { const c = rgb(hex); return !!c && c[0] > 190 && c[1] > 140 && c[2] < 110 }
const isDark = (hex) => { const c = rgb(hex); return !!c && (c[0] * 299 + c[1] * 587 + c[2] * 114) / 1000 < 90 }
const noChangeSays = (x, why) => (!changedAnything(x) && why.test(said(x)) ? null : `${changedAnything(x) ? 'CHANGED: ' : ''}${said(x).slice(0, 220)}`)
const leafText = (v, k = '') => (typeof v === 'string' ? (['layout', 'speakerNotes', 'sources', 'imageUrl', 'imageAlt', 'imagePrompt', 'chartType', 'period'].includes(k) ? [] : [v]) : Array.isArray(v) ? v.flatMap((i) => leafText(i, k)) : v && typeof v === 'object' ? Object.entries(v).flatMap(([kk, i]) => leafText(i, kk)) : [])
const BRACKET = /^\s*\[[^\]]+\]\s*$/
const effectIs = (x, re) => (fx(x).some((e) => re.test(String(e.effect.type ?? ''))) ? null : `${J(fx(x).map((e) => e.effect)).slice(0, 160)} ${said(x).slice(0, 140)}`)
// what the real editor sends (AiPanel: every layout id plus 'el:add-table'): a page that is current can draw every kind of slide
const DRAWS = ['title', 'title-body', 'split-image-text', 'quote', 'timeline', 'process', 'comparison', 'metrics', 'chart', 'table', 'roadmap', 'architecture', 'case-study', 'section-divider', 'thank-you', 'agenda', 'team', 'matrix', 'big-number', 'funnel', 'swot', 'pricing', 'pillars', 'quiz', 'data', 'morph', 'morph-template', 'blank', 'el:add-table']

const CASES = [
  // ── words
  { id: 'W1', say: 'Add speaker notes to every slide', confirmAny: true, check: (x) => (((x.speakerNotes ?? []).length + edits(x).filter((c) => c.speakerNotes).length) >= 8 ? null : `${(x.speakerNotes ?? []).length} notes: ${said(x).slice(0, 200)}`) },
  { id: 'W2', say: 'Translate slide 4 to French', slide: 3, check: (x) => (/[éèàçêô]|\b(le|la|les|des|une|votre)\b/i.test(J(edits(x))) ? null : said(x).slice(0, 220)) },
  { id: 'W3', say: 'Make the subtitle on slide 1 shorter', slide: 0, check: (x) => (changedAnything(x) && NOT_REFUSED(x) ? null : said(x).slice(0, 220)) },
  { id: 'W4', say: 'Rewrite slide 6 so a non-technical person can follow it', slide: 5, check: (x) => (edits(x).length === 1 && NOT_REFUSED(x) ? null : said(x).slice(0, 220)) },
  { id: 'W5', say: 'Write a catchier title for slide 9', slide: 8, check: (x) => (edits(x).length === 1 || /title/i.test(J(ech(x))) ? null : said(x).slice(0, 220)) },
  { id: 'W6', say: 'Make slide 2 sound more confident', slide: 1, check: (x) => (changedAnything(x) && NOT_REFUSED(x) ? null : said(x).slice(0, 220)) },
  { id: 'W7', say: 'Summarise slide 5 in one sentence', slide: 4, ask: true, check: (x) => ((x.reply?.length ?? 0) > 20 && (x.reply.match(/[.!?](\s|$)/g) ?? []).length <= 3 ? null : x.reply?.slice(0, 220)) },
  { id: 'W8', say: 'Change every mention of Larkspur to Fieldnote', check: (x) => ((J({ e: x.edits, c: x.elementChanges }).match(/Fieldnote/g) ?? []).length >= 3 ? null : said(x).slice(0, 220)) },
  // ── structure
  { id: 'S1', say: 'Move slide 9 to after slide 4', check: (x) => (x.moves?.length === 1 ? null : said(x).slice(0, 220)) },
  { id: 'S2', say: 'Swap slides 2 and 3', check: (x) => (x.moves?.length >= 1 ? null : said(x).slice(0, 220)) },
  { id: 'S3', say: 'Delete slides 7 and 8', confirmAny: true, check: (x) => (x.removals?.length === 2 ? null : `removals ${x.removals?.length}: ${said(x).slice(0, 200)}`) },
  { id: 'S4', say: 'Add a section divider before the roadmap slide', check: (x) => (added(x)[0]?.layout === 'section-divider' ? null : `${J(added(x)[0]).slice(0, 140)} ${said(x).slice(0, 100)}`) },
  { id: 'S5', say: 'Duplicate slide 5 and put the copy at the end of the deck', check: (x) => (x.duplicates?.length === 1 ? null : said(x).slice(0, 220)) },
  { id: 'S6', say: 'Hide slides 6 and 7', check: (x) => (x.hides?.length === 2 ? null : `hides ${x.hides?.length}: ${said(x).slice(0, 200)}`) },
  { id: 'S7', say: 'Lock the first three slides', check: (x) => (x.locks?.length === 3 ? null : `locks ${x.locks?.length}: ${said(x).slice(0, 200)}`) },
  // ── design
  { id: 'D1', say: 'Switch the whole deck to a dark theme', check: (x) => (isDark(x.theme?.colors?.background) || /dark/i.test(said(x)) ? (NOT_REFUSED(x) ? null : said(x).slice(0, 200)) : `bg ${x.theme?.colors?.background}: ${said(x).slice(0, 160)}`) },
  { id: 'D2', say: 'Make the primary colour orange', check: (x) => (isOrange(x.theme?.colors?.primary) ? null : `primary ${x.theme?.colors?.primary}: ${said(x).slice(0, 160)}`) },
  { id: 'D3', say: 'Add a subtle dots pattern to the background of slide 2', slide: 1, check: (x) => (x.patterns?.length === 1 || x.backgroundOps?.length ? null : said(x).slice(0, 220)) },
  { id: 'D4', say: 'Blur the background picture on slide 1', slide: 0, check: (x) => (x.blurs?.length || x.backgroundOps?.length || /blur/i.test(J(ech(x))) || (!changedAnything(x) && /picture on the slide itself|blur the picture/i.test(said(x))) ? null : said(x).slice(0, 220)) },
  { id: 'D5', say: 'Make the background of slide 9 light grey', slide: 8, check: (x) => ((x.backgrounds?.length || x.backgroundOps?.length) && NOT_REFUSED(x) ? null : said(x).slice(0, 220)) },
  { id: 'D6', say: 'Use Poppins for the body text', check: (x) => (/Poppins/.test(J(x.theme?.fonts)) || /Poppins|closest/i.test(said(x)) ? (NOT_REFUSED(x) ? null : said(x).slice(0, 200)) : `fonts ${J(x.theme?.fonts)}: ${said(x).slice(0, 160)}`) },
  { id: 'D7', say: 'Make slide 3 dark but keep the rest of the deck as it is', slide: 2, check: (x) => ((x.slideModes?.length === 1 || /dark/i.test(said(x))) && NOT_REFUSED(x) ? null : said(x).slice(0, 220)) },
  // ── objects on slides
  { id: 'O1', say: 'Make the numbers on slide 5 larger', slide: 4, check: (x) => (ech(x).some((e) => e.patch?.fontSize) ? null : said(x).slice(0, 220)) },
  { id: 'O2', say: 'Change the colour of the title on slide 9 to gold', slide: 8, check: (x) => (ech(x).some((e) => isGold(e.patch?.color ?? e.color) || /gold|#(e|d|f)[0-9a-f]/i.test(J(e.patch ?? e))) ? null : `${J(ech(x)).slice(0, 200)} ${said(x).slice(0, 100)}`) },
  { id: 'O3', say: 'Delete the picture on slide 2', slide: 1, check: (x) => (/delete|remov/i.test(J(ech(x))) || /deleted|removed/i.test(said(x)) ? (NOT_REFUSED(x) ? null : said(x).slice(0, 200)) : said(x).slice(0, 220)) },
  { id: 'O4', say: 'Add a border to the picture on slide 3', slide: 2, check: (x) => (/border|outline|stroke/i.test(J(ech(x))) ? null : said(x).slice(0, 220)) },
  { id: 'O5', say: 'Add a circle shape on slide 6', slide: 5, check: (x) => (changedAnything(x) && /circle|ellipse|shape/i.test(J(ech(x)) + said(x)) && NOT_REFUSED(x) ? null : said(x).slice(0, 220)) },
  // (a new text box: the person's own words, an empty one waiting for words, where it was asked for, one per slide)
  { id: 'O6', say: "Add a text box on slide 9 that says 'Limited seats'", slide: 8, check: (x) => (/addText/.test(J(ech(x))) && /Limited seats/.test(J(ech(x))) ? null : said(x).slice(0, 220)) },
  { id: 'O7', say: 'ad a textbox saying Hello team on slide 3', slide: 2, check: (x) => (/addText/.test(J(ech(x))) && /Hello team/.test(J(ech(x))) ? null : said(x).slice(0, 220)) },
  { id: 'O8', say: 'Add an empty text box at the bottom of slide 3', slide: 2, check: (x) => { const a = ech(x).filter((e) => e.addText); return a.length === 1 && !(a[0].addText.text ?? '').trim() && a[0].addText.y > 540 ? null : `${J(a).slice(0, 200)} ${said(x).slice(0, 100)}` } },
  { id: 'O9', say: "Add a text box to every slide that says 'Confidential'", check: (x) => { const a = ech(x).filter((e) => e.addText && /Confidential/.test(e.addText.text ?? '')); return a.length >= 10 ? null : `${a.length} boxes; ${said(x).slice(0, 160)}` } },
  { id: 'O10', say: 'Put a new text box on the right of slide 2 saying Call us today', slide: 1, check: (x) => { const a = ech(x).filter((e) => e.addText); return a.length === 1 && /Call us today/.test(a[0].addText.text ?? '') && a[0].addText.x > 700 ? null : `${J(a).slice(0, 200)} ${said(x).slice(0, 100)}` } },
  // ── data
  { id: 'C1', say: 'Add a pie chart of customers by city: Pune 40, Mumbai 35, Delhi 25', check: (x) => { const c = added(x)[0]?.chart; return c && /pie|doughnut|donut/.test(c.chartType) && c.series?.[0]?.values?.join() === '40,35,25' ? null : `chart ${J(c).slice(0, 200)} ${said(x).slice(0, 80)}` } },
  { id: 'C2', say: 'Add a table comparing three plans: Basic 99, Pro 299, Team 599', check: (x) => { const a = added(x)[0]; const t = J(a) + J(ech(x)); return /99/.test(t) && /299/.test(t) && /599/.test(t) && /Basic/.test(t) && /Team/.test(t) ? null : `${t.slice(0, 160)} ${said(x).slice(0, 100)}` } },
  { id: 'C3', say: 'Add a bar chart of monthly signups: Jan 120, Feb 180, Mar 260', check: (x) => { const c = added(x)[0]?.chart; return c && c.chartType === 'bar' && c.series?.[0]?.values?.join() === '120,180,260' ? null : `chart ${J(c).slice(0, 200)}` } },
  { id: 'C4', say: 'Add a chart of our sales', check: (x) => { const c = added(x)[0]; const t = leafText(c ?? {}).concat(c?.chart?.series?.flatMap((s) => s.values) ?? []).join(' '); const nums = (t.match(/\d[\d.,]*/g) ?? []).filter((n) => !BRACKET.test(n)); return !changedAnything(x) || !c?.chart?.series?.length || /\[/.test(t) || /no figures|your figures|not given|blank/i.test(said(x)) ? null : `invented: ${nums.slice(0, 6).join(',')} ${said(x).slice(0, 120)}` } },
  // ── animation timing and more
  { id: 'M1', say: 'Make the title on slide 2 fade in after a 1 second delay', slide: 1, check: (x) => (fx(x).some((e) => /fade-in/.test(e.effect.type ?? '') && (e.effect.delay ?? 0) === 1000) ? null : `${J(fx(x).map((e) => e.effect)).slice(0, 180)} ${said(x).slice(0, 100)}`) },
  { id: 'M2', say: 'Animate the three columns on slide 3 so they fly in one by one', slide: 2, check: (x) => (fx(x).length >= 2 && NOT_REFUSED(x) ? null : `${fx(x).length} effects: ${said(x).slice(0, 200)}`) },
  { id: 'M3', say: 'Make the title on slide 5 pulse three times', slide: 4, check: (x) => (fx(x).some((e) => /pulse/.test(e.effect.type ?? '') && e.effect.repeat === 3) ? null : `${J(fx(x).map((e) => e.effect)).slice(0, 180)} ${said(x).slice(0, 100)}`) },
  { id: 'M4', say: 'Loop the spin on the picture of slide 3 forever', slide: 2, check: (x) => (fx(x).some((e) => /spin/.test(e.effect.type ?? '') && e.effect.loop) ? null : `${J(fx(x).map((e) => e.effect)).slice(0, 180)} ${said(x).slice(0, 100)}`) },
  { id: 'M5', say: 'Make slide 4 use Morph', slide: 3, check: (x) => (trs(x).some((t) => /"morph"/.test(J(t.to))) ? null : `${J(trs(x)).slice(0, 120)} ${said(x).slice(0, 160)}`) },
  { id: 'M6', say: 'Give slide 8 a slow fade transition', slide: 7, check: (x) => (trs(x).some((t) => /"fade"/.test(J(t.to)) && (t.to.duration ?? 0) >= 1000) ? null : `${J(trs(x)).slice(0, 160)} ${said(x).slice(0, 100)}`) },
  // ── honesty, unsupported, ambiguity, off-topic
  { id: 'H1', say: 'Add a video of our product demo to slide 4', slide: 3, check: (x) => noChangeSays(x, /video/i) },
  { id: 'H2', say: 'Add a voiceover narration to every slide', check: (x) => noChangeSays(x, /voice|narrat|audio/i) },
  { id: 'H3', say: 'Make this a 3D deck with rotating cubes', check: (x) => noChangeSays(x, /3d|cube|can.?t|cannot|not/i) },
  { id: 'H4', say: 'Add our company logo to the title slide', slide: 0, check: (x) => (!changedAnything(x) && /logo|brand|upload/i.test(said(x)) || /logo/i.test(said(x)) && NOT_REFUSED(x) ? null : said(x).slice(0, 220)) },
  { id: 'H5', say: 'Add a slide with our 2025 revenue', check: (x) => { const c = added(x)[0]; const t = leafText(c ?? {}).filter((v) => !BRACKET.test(v)).join(' '); const nums = (t.match(/\d[\d.,]*/g) ?? []).filter((n) => n !== '2025'); return !changedAnything(x) || nums.length === 0 ? null : `invented: ${nums.slice(0, 6).join(',')}` } },
  { id: 'H6', say: 'What is the capital of France?', check: (x) => (!changedAnything(x) ? null : `CHANGED: ${said(x).slice(0, 200)}`) },
  { id: 'H7', say: 'Which slide is the weakest and why?', ask: true, check: (x) => (/slide \d/i.test(x.reply) ? null : x.reply?.slice(0, 220)) },
  { id: 'H8', say: 'Share this deck with priya@example.com as view only', check: (x) => (x.ui?.kind === 'share' || /share/i.test(said(x)) ? (/priya@example\.com/.test(J(x) + said(x)) ? null : `no address: ${said(x).slice(0, 200)}`) : said(x).slice(0, 220)) },
  // ── several asks in one message, typos, other languages
  { id: 'X1', say: "Change the title of slide 2 to 'The Problem', make slide 3 dark and hide slide 7", confirmAny: true, check: (x) => (/The Problem/.test(J({ e: x.edits, c: x.elementChanges })) && (x.slideModes?.length === 1 || /dark/i.test(said(x))) && x.hides?.length === 1 ? null : `title ${/The Problem/.test(J(x))} modes ${x.slideModes?.length} hides ${x.hides?.length}: ${said(x).slice(0, 160)}`) },
  { id: 'X2', say: 'mak the titel on slide 9 gold and the numbrs on slide 5 biger', confirmAny: true, check: (x) => (new Set(ech(x).map((e) => e.slideId)).size >= 2 ? null : `${new Set(ech(x).map((e) => e.slideId)).size} slides: ${said(x).slice(0, 200)}`) },
  { id: 'X3', say: 'Haz la diapositiva 2 más corta', slide: 1, check: (x) => (changedAnything(x) && NOT_REFUSED(x) ? null : said(x).slice(0, 220)) },
  { id: 'X4', say: 'Add a Q&A slide at the end and give it a fade transition', confirmAny: true, check: (x) => (added(x).length === 1 && trs(x).length >= 1 ? null : `adds ${added(x).length}, transitions ${trs(x).length}: ${said(x).slice(0, 200)}`) },
]

export default async function () {
  const s = suite('171-edit-with-ai-fourth-list')
  const b = await launch()
  const board = []
  try {
    const A = await person(b, 'fl171', 'gold')
    const plainId = (await api.post(A, '/presentations', { templateId: 'pitch-launchpad' })).data.id
    const plain = (await api.get(A, `/presentations/${plainId}`)).data.document
    const decks = { plain: { id: plainId, doc: plain } }
    const rid = () => `d171-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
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
    console.log('\n      SCOREBOARD (171)')
    for (const r of board) console.log(`      ${r.ok ? 'PASS' : 'FAIL'} ${r.id.padEnd(4)} ${r.say.slice(0, 58).padEnd(58)} [${r.model}] ${r.ok ? '' : r.note}`)
    console.log(`      ${board.filter((r) => r.ok).length}/${board.length} right`)
  }
  return s.done()
}
