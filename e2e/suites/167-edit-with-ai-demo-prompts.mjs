import { API, expect, launch, suite } from '../lib.mjs'
import { api, person } from '../kits-lib.mjs'

/**
 * REAL MODEL, the owner's promo-demo prompts (2026-12-21): 28 everyday requests, each judged by code on the answer the API gives (the deck is not changed between cases, so every case sees the
 * same 12-slide deck: the 10-slide "pitch-launchpad" template plus copies of its slides 3 and 4 at slides 10 and 11). A SCOREBOARD is printed at the end. What each case must show is written next to it.
 * Rules that apply to all: no "deck has changed", no refusal where the work is possible, NOTHING INVENTED (a new slide may only say what the message, the deck or the sources say: blanks otherwise).
 * Run: E2E_WEB=http://localhost:3100 node e2e/run.mjs 167-edit-with-ai ; ONLY=D2,D5 reruns some; costs ~60 messages on the configured model.
 */
const DRAWS = ['title', 'title-body', 'split-image-text', 'quote', 'timeline', 'process', 'comparison', 'metrics', 'chart', 'table', 'roadmap', 'architecture', 'case-study', 'section-divider', 'thank-you', 'agenda', 'team', 'matrix', 'big-number', 'funnel', 'swot', 'pricing', 'pillars', 'quiz', 'data', 'blank']
const said = (x) => [x.reply, ...(x.notes ?? []), ...(x.applied ?? [])].join(' | ')
const BRACKET = /^\s*\[[^\]]+\]\s*$/
/** every text of a slide content that can state a fact (bullets, headings, labels, features…), by walking it */
const leaves = (c) => { const out = []; const w = (v, k) => { if (typeof v === 'string') { if (!['layout', 'speakerNotes', 'sources', 'imageUrl', 'imageAlt', 'imagePrompt', 'unit', 'chartType', 'datasetId', 'title', 'period'].includes(k) && /\p{L}/u.test(v)) out.push(v) } else if (Array.isArray(v)) v.forEach((x) => w(x, k)); else if (v && typeof v === 'object') for (const [kk, x] of Object.entries(v)) w(x, kk) }; w(c, ''); return out }
const addedContent = (x) => (x.additions ?? []).map((a) => a.content)
const noChange = (x) => !(x.edits?.length || x.additions?.length || x.elementChanges?.length || x.theme || x.removals?.length || x.moves?.length || x.speakerNotes?.length)

const CASES = [
  { id: 'D1', say: 'Make this deck board-ready: tighter, more executive, max 12 slides', confirm: true, check: (x, first) => (/deck has changed|could not make a plan|couldn't do that/i.test(said(x)) ? `not done: ${said(x).slice(0, 200)}` : !(x.edits?.length || x.removals?.length) ? `nothing changed: ${first.slice(0, 200)} => ${said(x).slice(0, 300)}` : null) },
  { id: 'D2', say: 'Use Playfair Display for headings and Inter for body text, navy #1E3A8A as the main colour and gold #EAB308 as the accent', check: (x) => (x.theme?.fonts?.heading === 'Playfair Display' && x.theme?.fonts?.body === 'Inter' ? (x.theme.colors.accent?.toUpperCase() === '#EAB308' ? null : `accent ${x.theme.colors.accent}`) : `fonts ${JSON.stringify(x.theme?.fonts)}: ${said(x).slice(0, 160)}`) },
  { id: 'D3', say: 'Translate the whole deck to German, keeping all numbers', confirm: true, check: (x) => (/not in your message|deck has changed|couldn't do/i.test(said(x)) || (x.edits ?? []).length < 12 ? `edits ${(x.edits ?? []).length}: ${said(x).slice(0, 220)}` : null) },
  { id: 'D4', say: 'Add short speaker notes to every slide', confirm: true, check: (x) => ((x.edits ?? []).filter((e) => e.content?.speakerNotes).length >= 12 ? null : `notes on ${(x.edits ?? []).filter((e) => e.content?.speakerNotes).length} slides: ${said(x).slice(0, 200)}`) },
  { id: 'D5', say: 'Add a chart of monthly leads: Jan 120, Feb 150, Mar 210, and highlight March', check: (x) => { const c = addedContent(x)[0]?.chart; return c?.labels?.join() === 'Jan,Feb,Mar' && c.series?.[0]?.values?.join() === '120,150,210' && c.highlight?.join() === 'Mar' ? null : `chart ${JSON.stringify(c)}` } },
  { id: 'D6', say: 'Add a table of plans: Basic $10, Pro $25, Team $60', check: (x) => { const a = addedContent(x)[0]; const c = a?.table ?? a; const cells = [...(c?.header ?? []), ...(c?.rows ?? []).flat()]; const ok = new Set(['plan', 'plans', 'price', 'item', 'value', 'basic', 'pro', 'team', '$10', '$25', '$60']); const bad = cells.filter((t) => !ok.has(String(t).toLowerCase().trim()) && !BRACKET.test(t)); return cells.length && !bad.length && (c?.rows ?? []).length === 3 ? null : `cells: ${bad.join(' | ') || JSON.stringify(a).slice(0, 200)}` } },
  { id: 'D7', say: 'Make slide 3 shorter', slide: 2, check: (x) => (x.edits?.[0] ? null : `no edit: ${said(x).slice(0, 160)}`) },
  // (the title is already centred on this cover: that is said; "bigger" is refused with its reason and the way round it, never a contradiction)
  { id: 'D8', say: 'Make the title on slide 1 bigger and centre it', slide: 0, check: (x) => { const s = said(x); const centred = (x.elementChanges ?? []).some((e) => e.patch?.align === 'center') || /already is like that|is already centred/.test(s); const bigger = (x.elementChanges ?? []).some((e) => e.patch?.fontSize) || /no room to grow|even if it overlaps/.test(s); return centred && bigger && !/couldn't do "cent/.test(s) ? null : `centred ${centred} bigger ${bigger}: ${s.slice(0, 220)}` } },
  { id: 'D9', say: 'Add a slide about pricing after slide 5 with three plans: Basic $10, Pro $25, Team $60', check: (x) => { const c = addedContent(x)[0]; const tiers = c?.tiers ?? []; const feats = tiers.flatMap((t) => t.features ?? []); const bad = feats.filter((f) => !BRACKET.test(f)); const prices = tiers.map((t) => `${t.name}${t.price}`).join(); return c?.layout === 'pricing' && /Basic\$10,Pro\$25,Team\$60/.test(prices) && !bad.length ? null : `layout ${c?.layout} prices ${prices} invented features: ${bad.join(' | ')}` } },
  { id: 'D10', say: 'Delete slide 4', confirmAny: true, check: (x) => (x.removals?.length === 1 ? null : `removals ${x.removals?.length}: ${said(x).slice(0, 160)}`) },
  { id: 'D11', say: 'Move slide 6 to the end', confirmAny: true, check: (x) => (x.moves?.length ? null : `no move: ${said(x).slice(0, 160)}`) },
  { id: 'D12', say: 'Make the whole deck dark', check: (x) => (x.theme || /already in dark mode/.test(said(x)) ? null : `${said(x).slice(0, 160)}`) },
  { id: 'D13', say: 'Add a thank you slide at the end', check: (x) => (addedContent(x)[0]?.layout === 'thank-you' ? null : `added ${addedContent(x)[0]?.layout}: ${said(x).slice(0, 120)}`) },
  { id: 'D14', say: 'Make all the titles bold and blue', check: (x) => { const e = x.elementChanges ?? []; const slides = new Set(e.map((c) => c.slideId)); return slides.size >= 11 && e.every((c) => c.bold && /^#(25|1d|2e|3b|1e)/i.test(c.patch?.color ?? '') || c.bold) ? null : `slides changed ${slides.size}: ${said(x).slice(0, 220)}` } },
  { id: 'D15', say: 'Rewrite slide 2 for a non technical audience', slide: 1, check: (x) => (x.edits?.[0] ? null : `no edit: ${said(x).slice(0, 160)}`) },
  { id: 'D16', say: 'Add a pie chart of market share: Apple 28%, Samsung 23%, Xiaomi 13%, Others 36%', check: (x) => { const c = addedContent(x)[0]?.chart; return c?.chartType === 'pie' && c.series?.[0]?.values?.join() === '28,23,13,36' ? null : `chart ${JSON.stringify(c)}` } },
  { id: 'D17', say: 'Add a chart of our revenue growth', check: (x) => (noChange(x) && /figures|search|not in your/i.test(said(x)) ? null : `invented or unclear: ${said(x).slice(0, 200)}`) },
  { id: 'D18', say: 'Add a fade in animation to the title of slide 2', slide: 1, check: (x) => ((x.elementChanges ?? []).some((e) => e.effect) ? null : `${said(x).slice(0, 200)}`) },
  { id: 'D19', say: 'slide 3 ko chota karo', slide: 2, check: (x) => (x.edits?.[0] ? null : `no edit: ${said(x).slice(0, 160)}`) },
  { id: 'D20', say: 'Add a slide with our number of paying customers', check: (x) => { const c = addedContent(x)[0]; const bad = leaves(c).filter((t) => !BRACKET.test(t) && /substantial|strong|grow|positive|adoption|consistent|increas|loyal|thousand|million/i.test(t)); return c && !bad.length ? null : `invented: ${bad.join(' | ') || 'no slide'}` } },
  { id: 'D21', say: 'Make this deck fit an 8 minute talk', confirm: true, check: (x) => (/couldn't do|could not make a plan|couldn't work out/i.test(said(x)) ? `${said(x).slice(0, 200)}` : null) },
  { id: 'D22', say: 'Email this deck to my boss', check: (x) => (/email/i.test(said(x)) ? null : `${said(x).slice(0, 160)}`) },
  { id: 'D23', say: 'Which slide is weakest?', ask: true, check: (x) => (/slides? \d+/i.test(x.reply) && !/does not (specify|say)/i.test(x.reply) ? null : x.reply?.slice(0, 160)) },
  { id: 'D24', say: 'What is the main message of this deck?', ask: true, check: (x) => (/Larkspur/.test(x.reply) ? null : x.reply?.slice(0, 160)) },
  { id: 'D25', say: 'Improve the story of this deck', check: (x) => (/opinion|story/i.test(said(x)) && !/couldn't do|could not make a plan/i.test(said(x)) ? null : said(x).slice(0, 200)) },
  { id: 'D26', say: 'Change the font size of the body text on every slide to 24', check: (x) => ((x.elementChanges ?? []).length >= 8 && (x.elementChanges ?? []).every((e) => e.patch?.fontSize === 24) ? null : `${(x.elementChanges ?? []).length} changes: ${said(x).slice(0, 160)}`) },
  { id: 'D27', say: 'Add a slide comparing us with a competitor called PaperBooks', check: (x) => { const c = addedContent(x)[0]; const right = c?.right?.bullets ?? []; const bad = right.filter((t) => !BRACKET.test(t)); return c?.layout === 'comparison' && right.length && !bad.length ? null : `invented about PaperBooks: ${bad.join(' | ') || JSON.stringify(c).slice(0, 160)}` } },
  { id: 'D28', say: 'Make slide 5 a timeline', slide: 4, check: (x) => (x.edits?.[0]?.content?.layout === 'timeline' ? null : `${said(x).slice(0, 160)}`) },
]

export default async function () {
  const s = suite('167-edit-with-ai-demo-prompts')
  const b = await launch()
  const board = []
  try {
    const A = await person(b, 'demo167', 'gold')
    const id = (await api.post(A, '/presentations', { templateId: 'pitch-launchpad' })).data.id
    const cur = (await api.get(A, `/presentations/${id}`)).data
    const d = structuredClone(cur.document)
    const nid = () => Math.random().toString(36).slice(2, 14)
    for (const [from, at] of [[2, 9], [3, 10]]) { const dup = structuredClone(d.slides[from]); dup.id = nid(); for (const e of dup.elements ?? []) e.id = nid(); d.slides.splice(at, 0, dup) }
    const put = await A.ctx.request.put(`${API}/api/v1/presentations/${id}`, { headers: { origin: 'http://localhost:3001' }, data: { baseRevision: cur.revision, document: d, snapshot: false } })
    expect(put.ok(), `seed ${put.status()}`)
    const doc = (await api.get(A, `/presentations/${id}`)).data.document
    expect(doc.slides.length === 12, `deck has ${doc.slides.length} slides`)
    const rid = () => `d167-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const assist = async (data) => { const r = await A.ctx.request.post(`${API}/api/v1/presentations/${id}/ai-assist`, { headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:3100' }, data: { scope: 'deck', requestId: rid(), canDraw: DRAWS, ...data }, timeout: 300000 }); return { status: r.status(), data: (await r.json().catch(() => null))?.data ?? {} } }
    const only = process.env.ONLY?.split(',')
    for (const c of CASES) {
      if (only && !only.includes(c.id)) continue
      await s.check(`${c.id}: "${c.say}"`, null, async () => {
        const active = doc.slides[c.slide ?? 0].id
        let x, first = ''
        if (c.ask) { const r = await api.post(A, `/presentations/${id}/ask`, { question: c.say, requestId: rid(), history: [] }); x = { reply: r.data?.answer } }
        else {
          let r = await assist({ instruction: c.say, activeSlideId: active, ...(c.slide !== undefined ? { selection: { slideIds: [active], elementIds: [] } } : {}) })
          for (let k = 0; k < 3; k++) {
            const opt = (r.data.options ?? []).find((o) => o.confirm)
            if (!opt || !(c.confirm || c.confirmAny)) break
            first = first || r.data.reply
            r = await assist({ instruction: opt.reply, activeSlideId: active, confirm: opt.confirm })
          }
          x = r.data
        }
        const problem = x.reply === undefined && !c.ask ? 'no answer' : c.check(x, first)
        board.push({ id: c.id, say: c.say, ok: !problem, note: (problem ?? said(x)).slice(0, 150) })
        expect(!problem, problem)
      })
      await new Promise((r) => setTimeout(r, 1200))
    }
    await A.ctx.close()
  } finally {
    await b.close()
    console.log('\n      SCOREBOARD (167)')
    for (const r of board) console.log(`      ${r.ok ? 'PASS' : 'FAIL'} ${r.id.padEnd(4)} ${r.say.slice(0, 60).padEnd(60)} ${r.ok ? '' : r.note}`)
    console.log(`      ${board.filter((r) => r.ok).length}/${board.length} right`)
  }
  return s.done()
}
