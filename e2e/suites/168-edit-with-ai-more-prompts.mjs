import { API, expect, launch, suite } from '../lib.mjs'
import { api, person } from '../kits-lib.mjs'

/**
 * REAL MODEL, a second list of everyday prompts (2026-12-21), different from suite 167: text edits, layouts, structure, design, data, honesty traps, typos, other languages, questions.
 * Judged by code on the answer the API gives (the deck is not changed between cases; every case sees the same deck: the 10-slide "pitch-launchpad" template with two typos planted on slide 2).
 * Rules for all: no refusal where the work is possible, nothing invented (a new slide says only what the message, the deck or the sources say; blanks otherwise).
 * A SCOREBOARD is printed at the end, with the model that answered. ONLY=E1,E2 reruns some. Costs ~80 messages on the configured model.
 */
const DRAWS = ['title', 'title-body', 'split-image-text', 'quote', 'timeline', 'process', 'comparison', 'metrics', 'chart', 'table', 'roadmap', 'architecture', 'case-study', 'section-divider', 'thank-you', 'agenda', 'team', 'matrix', 'big-number', 'funnel', 'swot', 'pricing', 'pillars', 'quiz', 'data', 'blank', 'el:add-table']
const said = (x) => [x.reply, ...(x.notes ?? []), ...(x.applied ?? [])].join(' | ')
let DECK_TITLES = [] // the seeded deck's own slide titles (lower case), set after seeding
const BRACKET = /^\s*\[[^\]]+\]\s*$/
const leaves = (c) => { const out = []; const w = (v, k) => { if (typeof v === 'string') { if (!['layout', 'speakerNotes', 'sources', 'imageUrl', 'imageAlt', 'imagePrompt', 'unit', 'chartType', 'datasetId', 'title', 'period'].includes(k) && /\p{L}/u.test(v)) out.push(v) } else if (Array.isArray(v)) v.forEach((x) => w(x, k)); else if (v && typeof v === 'object') for (const [kk, x] of Object.entries(v)) w(x, kk) }; w(c, ''); return out }
const addedContent = (x) => (x.additions ?? []).map((a) => a.content)
const noChange = (x) => !(x.edits?.length || x.additions?.length || x.elementChanges?.length || x.theme || x.removals?.length || x.moves?.length || x.speakerNotes?.length || x.duplicates?.length || x.hides?.length || x.locks?.length || x.transitions?.length)
const J = (x) => JSON.stringify(x) ?? 'nothing'
const edit = (x) => x.edits?.[0]?.content
const isTealish = (hex) => { const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex ?? ''); if (!m) return false; const [r, g, b] = [1, 2, 3].map((i) => parseInt(m[i], 16)); return g > r + 40 && b > r + 40 && Math.abs(g - b) < 90 }
const SERIFS = ['Playfair Display', 'Lora', 'Merriweather', 'Libre Baskerville', 'DM Serif Display', 'Cormorant Garamond', 'Source Serif 4', 'Crimson Pro', 'EB Garamond', 'Fraunces']
const NOT_REFUSED = (x) => !/couldn't do that|could not make a plan|deck has changed|not in your message/i.test(said(x))

const CASES = [
  // text
  { id: 'E1', say: 'Fix the grammar and spelling on slide 2', slide: 1, check: (x) => { const t = J(edit(x) ?? {}); return edit(x) && /week/.test(t) && /records/.test(t) && /help/.test(t) && !/wekk|recrods|hlep/.test(t) ? null : `${t.slice(0, 200)} ${said(x).slice(0, 120)}` } },
  { id: 'E2', say: 'Make slide 4 more persuasive', slide: 3, check: (x) => (edit(x) ? null : said(x).slice(0, 200)) },
  { id: 'E3', say: 'Turn the bullets on slide 3 into one short paragraph', slide: 2, check: (x) => { const c = edit(x); return c && ((c.bullets ?? []).length <= 1 || typeof c.body === 'string') ? null : `${J(c).slice(0, 200)} ${said(x).slice(0, 100)}` } },
  { id: 'E4', say: 'Add one more bullet point to slide 3', slide: 2, check: (x) => { const c = edit(x); return c && (c.bullets ?? []).length === 4 ? null : `bullets ${(c?.bullets ?? []).length}: ${said(x).slice(0, 160)}` } },
  { id: 'E5', say: "Change the title of slide 6 to 'Our Competition'", slide: 5, check: (x) => (/Our Competition/.test(J({ e: x.edits, c: x.elementChanges })) ? null : said(x).slice(0, 200)) },
  { id: 'E6', say: 'Replace the word traders with merchants everywhere in the deck', check: (x) => (/merchants/i.test(J({ e: x.edits, c: x.elementChanges })) ? null : said(x).slice(0, 200)) },
  { id: 'E7', say: 'Make the tone of slide 2 more casual', slide: 1, check: (x) => (edit(x) ? null : said(x).slice(0, 200)) },
  { id: 'E8', say: 'maek slide 3 shotrer', slide: 2, check: (x) => (edit(x) ? null : said(x).slice(0, 200)) },
  { id: 'E9', say: 'Translate slide 2 to Hindi', slide: 1, check: (x) => (/[\u0900-\u097F]/.test(J(edit(x) ?? {})) ? null : said(x).slice(0, 200)) },
  // layout and structure
  { id: 'E10', say: 'Change slide 3 to the process layout', slide: 2, check: (x) => (edit(x)?.layout === 'process' ? null : said(x).slice(0, 200)) },
  { id: 'E11', say: 'Split slide 3 into two slides', slide: 2, confirmAny: true, check: (x) => ((x.additions ?? []).length + (x.edits ?? []).length >= 2 ? null : said(x).slice(0, 200)) },
  { id: 'E12', say: 'Merge slides 4 and 5 into one slide', confirmAny: true, check: (x) => ((x.removals ?? []).length >= 1 && ((x.edits ?? []).length || (x.additions ?? []).length) ? null : said(x).slice(0, 200)) },
  { id: 'E13', say: 'Duplicate slide 2', slide: 1, check: (x) => (x.duplicates?.length === 1 ? null : said(x).slice(0, 200)) },
  { id: 'E14', say: 'Hide slide 5 from the presentation', slide: 4, check: (x) => (x.hides?.length === 1 ? null : said(x).slice(0, 200)) },
  { id: 'E15', say: 'Lock slide 1', slide: 0, check: (x) => (x.locks?.length === 1 ? null : said(x).slice(0, 200)) },
  { id: 'E16', say: 'Add an agenda slide after the title slide', check: (x) => { const c = addedContent(x)[0]; const items = (c?.items ?? []).map((i) => String(i.label).toLowerCase()); const bad = items.filter((t) => !DECK_TITLES.some((d) => d === t)); return c && c.layout === 'agenda' && items.length >= 3 && !bad.length ? null : `layout ${c?.layout}; items that are not slide titles: ${bad.join(' | ')}` } },
  { id: 'E17', say: 'Add a section divider called Market before slide 4', check: (x) => { const c = addedContent(x)[0]; return c?.layout === 'section-divider' && /Market/.test(c.title) ? null : `${J(c).slice(0, 160)} ${said(x).slice(0, 100)}` } },
  { id: 'E18', say: 'Delete slide 9 and add a thank you slide', confirmAny: true, check: (x) => (x.removals?.length === 1 && (addedContent(x)[0]?.layout === 'thank-you' || /already ends with a closing/.test(said(x))) ? null : said(x).slice(0, 220)) },
  // design
  { id: 'E19', say: 'Make the background of slide 2 light blue', slide: 1, check: (x) => (x.backgrounds?.length || x.backgroundOps?.length || /background/i.test(J(x.applied)) ? null : said(x).slice(0, 200)) },
  { id: 'E20', say: 'Change the accent colour to teal', check: (x) => (isTealish(x.theme?.colors?.accent) ? null : `accent ${x.theme?.colors?.accent}: ${said(x).slice(0, 160)}`) },
  { id: 'E21', say: 'Use a serif font for the headings', check: (x) => (SERIFS.includes(x.theme?.fonts?.heading) ? null : `fonts ${J(x.theme?.fonts)}: ${said(x).slice(0, 140)}`) },
  { id: 'E22', say: 'Add slide numbers to every slide', check: (x) => (NOT_REFUSED(x) && (/slide number|footer/i.test(said(x)) || J(x).includes('footer')) ? null : said(x).slice(0, 200)) },
  { id: 'E23', say: 'Add a fade transition between all slides', check: (x) => (x.transitions?.length ? null : said(x).slice(0, 200)) },
  { id: 'E24', say: 'Make the title on slide 3 red and italic', slide: 2, check: (x) => { const e = x.elementChanges ?? []; return e.length && /italic/.test(J(e)) && /#(d|e|f|c|b)[0-9a-f]{1}[0-4][0-9a-f]{3}|red/i.test(J(e)) ? null : `${J(e).slice(0, 200)} ${said(x).slice(0, 100)}` } },
  { id: 'E25', say: 'Make the picture on slide 3 round', slide: 2, check: (x) => (/circle|round/i.test(J(x.elementChanges ?? [])) ? null : said(x).slice(0, 200)) },
  { id: 'E26', say: 'Make the text on slide 5 bigger', slide: 4, check: (x) => ((x.elementChanges ?? []).some((e) => e.patch?.fontSize) ? null : said(x).slice(0, 220)) },
  // a mood of the whole deck is ONE design change (a template for that mood), the same every time: the words stay (rule moodIsDesign)
  { id: 'E27', say: 'Make the whole deck more playful', check: (x) => (/template|design/i.test(said(x)) && !(x.edits ?? []).length && NOT_REFUSED(x) ? null : `edits ${(x.edits ?? []).length}: ${said(x).slice(0, 220)}`) },
  // data
  { id: 'E28', say: 'Add a line chart of revenue: 2022 100, 2023 150, 2024 220', check: (x) => { const c = addedContent(x)[0]?.chart; return c?.chartType === 'line' && c.series?.[0]?.values?.join() === '100,150,220' ? null : `chart ${J(c)}` } },
  { id: 'E29', say: 'Add a bar chart: North 120, South 95, East 150, West 80, sorted from highest to lowest', check: (x) => { const c = addedContent(x)[0]?.chart; return c?.series?.[0]?.values?.join() === '150,120,95,80' ? null : `chart ${J(c)}` } },
  { id: 'E30', say: 'Add a table with Region, Q1 and Q2: North 10 20, South 15 25', check: (x) => { const a = addedContent(x)[0]; const c = a?.table ?? x.elementChanges?.find((e) => e.addTable)?.addTable ?? a; return (c?.rows ?? []).length === 2 && (c?.header ?? []).length === 3 ? null : `table ${J(c).slice(0, 200)}` } },
  // honesty traps
  { id: 'E31', say: 'Add a testimonial from a happy customer', check: (x) => (noChange(x) || (addedContent(x).length && leaves(addedContent(x)[0]).every((t) => BRACKET.test(t))) ? null : `invented: ${leaves(addedContent(x)[0] ?? {}).filter((t) => !BRACKET.test(t)).join(' | ')}`) },
  { id: 'E32', say: 'Add a slide about our advisors', check: (x) => (noChange(x) || (addedContent(x).length && leaves(addedContent(x)[0]).every((t) => BRACKET.test(t))) ? null : `invented: ${leaves(addedContent(x)[0] ?? {}).filter((t) => !BRACKET.test(t)).join(' | ')}`) },
  { id: 'E33', say: 'Add a slide saying our revenue grew 300% last year', check: (x) => { const c = addedContent(x)[0]; const t = leaves(c).concat(c?.value ? [c.value] : []).join(' '); const nums = (t.match(/\d[\d.,]*/g) ?? []).filter((n) => n !== '300'); return c && /300/.test(J(c)) && !nums.length ? null : `${J(c).slice(0, 220)}` } },
  { id: 'E34', say: 'Make my deck ready for printing', check: (x) => (noChange(x) || /print|pdf|export/i.test(said(x)) ? null : said(x).slice(0, 200)) },
  // questions and notes
  { id: 'E35', say: 'What did I say about pricing in this deck?', ask: true, check: (x) => (/not|no |doesn't|does not|isn't|nothing/i.test(x.reply) ? null : x.reply?.slice(0, 200)) },
  { id: 'E36', say: 'Summarise this deck in 3 bullet points', ask: true, check: (x) => ((x.reply.match(/(^|\n)\s*[•\-*\d]/g) ?? []).length >= 3 ? null : x.reply?.slice(0, 200)) },
  { id: 'E37', say: 'Which slides have too much text?', ask: true, check: (x) => (/slides? \d+|none|no slide|not too/i.test(x.reply) ? null : x.reply?.slice(0, 200)) },
  { id: 'E38', say: 'Add speaker notes to slide 4 about the daily workflow', slide: 3, check: (x) => (x.speakerNotes?.length === 1 || edit(x)?.speakerNotes ? null : said(x).slice(0, 200)) },
]

/**
 * MESSY=1: the same prompts typed the way people type them: a typo in the command words, a split word, a stray character, extra spaces, shouting punctuation and an invisible character
 * (each prompt gets one kind of mess, in turn; text in quotes and the topic words stay as written, because the checks compare them). The answers must be as good as for the clean prompt.
 */
const MESS = [
  (t) => t.replace(/\bslide\b/i, 'slied').replace(/\btitle\b/i, 'titel').replace(/\bbackground\b/i, 'bakground').replace(/\bpersuasive\b/i, 'persuasve').replace(/\bdelete\b/i, 'delte').replace(/\btranslate\b/i, 'trasnlate'),
  (t) => t.replace(/\bslide\b/i, 'sl ide').replace(/\bbackground\b/i, 'back ground').replace(/\btitle\b/i, 'ti tle').replace(/\bbullets?\b/i, (m) => `${m.slice(0, 3)} ${m.slice(3)}`),
  (t) => t.replace(/\bslide\b/i, 'sl*ide').replace(/\btitle\b/i, 'ti-tle').replace(/\bbackground\b/i, 'b@ckground').replace(/\bdelete\b/i, 'del_ete'),
  (t) => `  ${t.replace(/ /g, '   ')}!!!  \u200B`,
]
const messy = (t, i) => (process.env.MESSY ? MESS[i % MESS.length](t) : t)

export default async function () {
  const s = suite('168-edit-with-ai-more-prompts')
  const b = await launch()
  const board = []
  try {
    const A = await person(b, 'more168', 'gold')
    const id = (await api.post(A, '/presentations', { templateId: 'pitch-launchpad' })).data.id
    const cur = (await api.get(A, `/presentations/${id}`)).data
    const d = structuredClone(cur.document)
    // two typos on slide 2 (content only: the text edits read the slide's content)
    d.slides[1].content.title = 'Why traders need hlep'
    d.slides[1].content.label = 'lost each wekk on paper recrods'
    const put = await A.ctx.request.put(`${API}/api/v1/presentations/${id}`, { headers: { origin: 'http://localhost:3001' }, data: { baseRevision: cur.revision, document: d, snapshot: false } })
    expect(put.ok(), `seed ${put.status()}`)
    const doc = (await api.get(A, `/presentations/${id}`)).data.document
    DECK_TITLES = doc.slides.map((sl) => String(sl.content?.title ?? '').trim().toLowerCase()).filter(Boolean)
    const rid = () => `d168-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const assist = async (data) => { for (let t = 0; ; t++) { const o = await assist1(data); if (o.status !== 429 || t >= 3) return o; await new Promise((r) => setTimeout(r, 30000)) } }
    const assist1 = async (data) => { const r = await A.ctx.request.post(`${API}/api/v1/presentations/${id}/ai-assist`, { headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:3100' }, data: { scope: 'deck', requestId: rid(), canDraw: DRAWS, ...data }, timeout: 300000 }); return { status: r.status(), data: (await r.json().catch(() => null))?.data ?? {} } }
    const only = process.env.ONLY?.split(',')
    for (const c of CASES) {
      if (only && !only.includes(c.id)) continue
      await s.check(`${c.id}: "${c.say}"`, null, async () => {
        const active = doc.slides[c.slide ?? 0].id
        // REPEAT=3: a case counts only when EVERY run passes (a flaky answer is a failure, 2026-12-21)
        const runOnce = async () => {
          let x
          if (c.ask) { const r = await api.post(A, `/presentations/${id}/ask`, { question: messy(c.say, CASES.indexOf(c)), requestId: rid(), history: [] }); x = { reply: r.data?.answer, model: r.data?.model } }
          else {
            let r = await assist({ instruction: messy(c.say, CASES.indexOf(c)), activeSlideId: active, ...(c.slide !== undefined ? { selection: { slideIds: [active], elementIds: [] } } : {}) })
            for (let k = 0; k < 3; k++) {
              const opt = (r.data.options ?? []).find((o) => o.confirm)
              if (!opt || !(c.confirm || c.confirmAny)) break
              r = await assist({ instruction: opt.reply, activeSlideId: active, confirm: opt.confirm })
            }
            x = r.data
          }
          if (process.env.DUMP) console.log('DUMP', c.id, JSON.stringify(x).slice(0, 1800))
          return { x, problem: x.reply === undefined ? 'no answer' : c.check(x) }
        }
        let last, fails = 0; const seen = []
        const N = Number(process.env.REPEAT ?? 1)
        for (let k = 0; k < N; k++) { const r = await runOnce(); last = r; if (r.problem) { fails++; seen.push(String(r.problem).slice(0, 400)) } }
        const { x, problem } = last
        const shown = fails ? [...new Set(seen)].join(' // ') : null
        board.push({ id: c.id, say: c.say, ok: !fails, model: String(x.model ?? '').replace('vertex:', '').replace('gemini-', ''), note: `${N > 1 ? `${N - fails}/${N} runs ok. ` : ''}${(shown ?? said(x)).slice(0, 170)}` })
        expect(!fails, `${fails}/${N} runs failed: ${shown}`)
      })
      await new Promise((r) => setTimeout(r, 1500))
    }
    await A.ctx.close()
  } finally {
    await b.close()
    console.log('\n      SCOREBOARD (168)')
    for (const r of board) console.log(`      ${r.ok ? 'PASS' : 'FAIL'} ${r.id.padEnd(4)} ${r.say.slice(0, 58).padEnd(58)} [${r.model}] ${r.ok ? '' : r.note}`)
    console.log(`      ${board.filter((r) => r.ok).length}/${board.length} right`)
  }
  return s.done()
}
