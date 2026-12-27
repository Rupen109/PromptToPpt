import { readFileSync } from 'node:fs'
import { API, EDITOR, expect, launch, suite } from '../lib.mjs'
import { api, JSON_HEADERS, plan } from '../kits-lib.mjs'

/**
 * REAL MODEL, a ninth list (2026-12-24): the 50 prompts of services/api/src/assistant/scenarios-ninth.ts, word for word, none asked in 167, 168, 170, 171, 174, 175, 176, 177 or scenarios.ts. Offline, every one of
 * them is already proved with a perfect and with one to three wrong understandings (apps/editor/tests/assist-scenarios.test.ts, ids n9-…); this suite asks the one thing that cannot be proved there: what the
 * real model understands and writes. The free quota is small, so start with the prompts marked `model: true`, whose result depends most on the model (the others are decided by code from the words):
 *   ONLY=outline,references,questions,astable,kwame,changedmind,reds,nophoto,sign,secondicon
 * Judged by code on the answer the API gives; the deck is not changed between cases. A case that needs a deck in a certain state (a locked slide, notes, red shapes…) names it in `deck` (DECKS below).
 * ONLY=password,loop reruns some; REPEAT=3 counts a case only when every run passes; DUMP=1 prints the raw answers. A SCOREBOARD is printed at the end.
 * Run it on its own (never beside another real-model suite): the assistant answers 15 messages a minute.
 */
const DRAWS = ['title', 'title-body', 'split-image-text', 'quote', 'timeline', 'process', 'comparison', 'metrics', 'chart', 'table', 'roadmap', 'architecture', 'case-study', 'section-divider', 'thank-you', 'agenda', 'team', 'matrix', 'big-number', 'funnel', 'swot', 'pricing', 'pillars', 'quiz', 'data', 'morph', 'morph-template', 'blank', 'el:add-table']
const said = (x) => [x.reply, ...(x.notes ?? []), ...(x.applied ?? [])].join(' | ')
const J = (x) => JSON.stringify(x) ?? 'nothing'
/** the parts of an answer that do NOT change the deck */
const NOT_CHANGES = new Set(['reply', 'replyLanguage', 'stopped', 'steps', 'requestId', 'expect', 'ask', 'options', 'applied', 'notes', 'refused', 'already', 'retry', 'upgrade', 'continueWith', 'continuation', 'creditsCharged', 'model', 'uiAction', 'selectObjects', 'images', 'sources'])
const changedAnything = (x) => Object.entries(x ?? {}).some(([k, v]) => !NOT_CHANGES.has(k) && v !== null && v !== undefined && v !== false && (Array.isArray(v) ? v.length > 0 : typeof v === 'object' ? Object.keys(v).length > 0 : false))
const NOT_REFUSED = (x) => !/couldn't do that|could not make a plan|deck has changed|not in your message/i.test(said(x))
const ech = (x) => x.elementChanges ?? []
const on = (x, id) => ech(x).filter((e) => e.elementId === id)
const rgb = (hex) => { const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex ?? '')); return m ? [1, 2, 3].map((i) => parseInt(m[i], 16)) : null }
const HUE = {
  red: ([r, g, b]) => r > 150 && g < 110 && b < 110,
  orange: ([r, g, b]) => r > 190 && g > 70 && g < 200 && b < 110,
  green: ([r, g, b]) => g > r + 30 && g > b + 10,
  blue: ([r, g, b]) => b > r + 40 && b >= g,
  purple: ([r, g, b]) => r > g + 30 && b > g + 30,
}
const asks = (x) => !!(x.ask || x.options?.length)
/** every figure in what the answer writes onto slides is in the deck or in the person's own message (no made-up statistics) */
const NUM = /\d[\d,.]*\d|\d/g
const figures = (t) => new Set((String(t).match(NUM) ?? []).map((n) => n.replace(/,/g, '').replace(/\.$/, '')).filter((n) => Number(n) > 9))
const written = (x) => J({ e: (x.edits ?? []).map((e) => e.content), a: (x.additions ?? []).map((a) => a.content), c: ech(x).map((c) => c.patch?.paragraphs ?? c.add?.paragraphs ?? c.element?.paragraphs ?? null), n: x.speakerNotes }).replace(/"(?:id|slideId|afterSlideId|src|url|x|y|width|height|zIndex|fontSize|weight|duration|draw)":[^,}\]]+/g, '')
const invented = (x, k, say) => { const known = figures(`${k.deckText} ${say}`); return [...figures(written(x))].filter((n) => !known.has(n)) }
const nothingInvented = (x, k, say) => { const extra = invented(x, k, say); return extra.length ? `invented figures ${extra.slice(0, 6).join(', ')}: ${said(x).slice(0, 160)}` : null }

/** what the editor sends as earlier turns: an answer is its reply + "Changes made: …" (AiPanel conversationOf) */
const turn = (user, reply, applied = []) => [{ role: 'user', text: user }, { role: 'assistant', text: [reply, applied.length ? `Changes made: ${applied.join('; ')}` : ''].filter(Boolean).join(' ') }]

/** the order of the slides after the answer, by the numbers they had (a new, copied or empty slide is "+") */
const orderAfter = (x, k) => {
  let ids = k.ids.filter((i) => !(x.removals ?? []).includes(i))
  const put = (id, after) => { ids = ids.filter((i) => i !== id); ids.splice(after === null || after === undefined ? 0 : ids.indexOf(after) + 1, 0, id) }
  for (const m of x.moves ?? []) put(m.slideId, m.afterSlideId)
  for (const d of [...(x.duplicates ?? [])].reverse()) put(d.newId, d.slideId)
  for (const b of x.blanks ?? []) put(b.newId, b.afterSlideId)
  let last = null
  for (const [i, a] of (x.additions ?? []).entries()) { const id = a.id ?? `new${i}`; put(id, last && last.after === a.afterSlideId ? last.id : a.afterSlideId ?? ids.at(-1)); last = { id, after: a.afterSlideId } }
  return ids.map((i) => (k.ids.includes(i) ? k.ids.indexOf(i) + 1 : '+')).join(' ')
}
const inOrder = (want) => (x, k) => (orderAfter(x, k) === want && NOT_REFUSED(x) ? null : `order ${orderAfter(x, k)}: ${said(x).slice(0, 180)}`)
/** nothing changed on the slides, the reason is said, and (when the app has it) the one button that helps is prepared */
const tells = (why, ui) => (x) => { const { uiAction, ...rest } = x; return changedAnything(rest) || !why.test(said(x)) || (ui && uiAction?.kind !== ui) ? `${changedAnything(rest) ? 'CHANGED: ' : ''}${J(uiAction)} ${said(x).slice(0, 220)}` : null }
/** every object the answer changes is on these slides, and there is at least one */
const onlyOn = (x, k, ...n) => ech(x).length > 0 && ech(x).every((c) => n.some((i) => c.slideId === k.sid(i)))
const patchOf = (x, id) => Object.assign({}, ...on(x, id).map((c) => c.patch ?? {}))
const seen = (x) => `${J(ech(x).map((c) => [c.elementId, c.patch ?? c.add ?? c.kind])).slice(0, 200)} ${said(x).slice(0, 180)}`
const tableIs = (want) => (x, k) => (J(patchOf(x, k.el(11, 'table').id).rows) === J(want) && onlyOn(x, k, 11) ? null : seen(x))
/** the points of slide 3 after the answer, whichever way they were changed (its content, or the box on it) */
const pointsAre = (want) => (x, k) => { const t = J([(x.edits ?? []).filter((e) => e.slideId === k.sid(3)).map((e) => e.content), ech(x).filter((c) => c.slideId === k.sid(3))]); const at = want.map((w) => t.indexOf(w)); return at.every((p, i) => p >= 0 && (!i || p > at[i - 1])) && !k.points.some((p) => !want.includes(p) && t.includes(p)) && !(x.removals ?? []).length ? null : `${t.slice(0, 220)} ${said(x).slice(0, 140)}` }
const [P1, P2, P3] = ['Snap a receipt and it is filed', 'Card and cash sales in one daily total', 'A tax summary ready at the end of the year']
const PLANS = [['Team', '$30', '100'], ['Starter', '$0', '900'], ['Pro', '$12', '400']]

/** the decks: the pitch deck of the other suites with a chart on slide 10 and a table on slide 11, and the same deck in the state a case needs (each made only when a case that runs needs it) */
const box = { width: 200, height: 80, rotation: 0, locked: false, zIndex: 60, opacity: 1 }
export const DECKS = {
  plain: () => {},
  locked: (d) => { d.slides[8].locked = true },
  noteam: (d) => { d.slides.splice(6, 1) },
  notes: (d) => { for (const s of d.slides) { s.speakerNotes = 'private: ask for more money'; if (s.content) s.content.speakerNotes = s.speakerNotes } },
  shaded: (d) => { for (const s of d.slides) s.background = { type: 'color', value: '#DBEAFE' } },
  reds: (d) => { for (const n of [5, 8]) d.slides[n - 1].elements.push({ id: `r${n}`, type: 'shape', shape: 'rect', x: 1500, y: 60, ...box, fill: '#DC2626' }) },
  bold: (d) => { for (const n of [2, 6, 11]) for (const e of d.slides[n - 1].elements) if (e.type === 'text') for (const p of e.paragraphs) for (const r of p.runs) r.bold = true },
  icons: (d) => { ['sun', 'shopping-bag', 'camera', 'moon'].forEach((name, i) => d.slides[3].elements.push({ id: `ic${i}`, type: 'icon', kind: 'line', name, x: 200 + i * 420, y: 160, ...box, width: 72, height: 72, color: 'primary' })) },
}

export const CASES = [
  // ── which slides stay, go and in what order
  { id: 'keeponly', say: 'keep only slide 1 3 5 and 9 rest all delete', slide: 3, check: (x) => (!changedAnything(x) && asks(x) && /delete 8 slides/i.test(J(x)) ? null : `${J(x.removals)} ${said(x).slice(0, 200)}`) },
  { id: 'before', say: 'slide 9 aur 10 dono ko slide 5 se pehle rakh do', check: inOrder('1 2 3 4 9 10 5 6 7 8 11 12') },
  { id: 'outline', model: true, say: 'make slides from this and put in the end\n1) Our shop story\n2) What we sell\n3) How to reach us', slide: 2, check: (x, k, say) => ((x.additions ?? []).length === 3 && ['shop story', 'sell', 'reach'].every((w, i) => new RegExp(w, 'i').test(J(x.additions[i].content))) ? nothingInvented(x, k, say) : `${(x.additions ?? []).length} slides: ${said(x).slice(0, 200)}`) },
  { id: 'copies', say: 'make 3 copies of slide 9 one for each city', slide: 9, check: inOrder('1 2 3 4 5 6 7 8 9 + + + 10 11 12') },
  { id: 'blank', say: 'put 2 blank slides after slide 3 i will fill them myself', check: (x, k) => ((x.blanks ?? []).length === 2 && !(x.additions ?? []).length ? inOrder('1 2 3 + + 4 5 6 7 8 9 10 11 12')(x, k) : `${J(x.additions).slice(0, 160)} ${said(x).slice(0, 160)}`) },
  { id: 'unlock', deck: 'locked', say: 'slide 9 is locked i think, open it i want to edit', slide: 9, check: (x, k) => (J(x.locks) === J([{ slideId: k.sid(9), locked: false }]) ? null : `${J(x.locks)} ${said(x).slice(0, 180)}`) },
  { id: 'reverse', say: 'arrange slide 3 to 6 in reverse order', check: inOrder('1 2 6 5 4 3 7 8 9 10 11 12') },
  { id: 'getback', deck: 'noteam', say: 'i deleted the team slide by mistake get it back', slide: 6, check: tells(/version history/i) },

  // ── what the chat cannot do itself: the plain answer, and the button that helps
  { id: 'password', say: 'put password on this ppt so students cant open before class', check: tells(/password/i, 'share') },
  { id: 'notespdf', say: 'i need pdf where my speaker notes are printed below each slide', check: tells(/PowerPoint/, 'export') },
  { id: 'stoplink', say: 'i sent the link to wrong person make that link stop working', check: tells(/turn (it|the link) off/i, 'share') },
  { id: 'chartpng', say: 'give me only the chart of slide 10 as a picture file for my report', slide: 2, check: tells(/whole slide/i, 'export') },
  { id: 'gslides', say: 'save this as google slides', check: tells(/Google Slides/, 'export') },
  { id: 'speakerview', say: 'when i present i want to see my notes on laptop but audience should not see it', check: tells(/Speaker view/i, 'present') },
  { id: 'loop', say: 'after last slide it should start again from first, its for tv in my shop', check: tells(/Loop/, 'present') },
  { id: 'toobig', say: 'the file is too heavy to mail make it below 5 mb', check: tells(/smaller[^]*link|link[^]*smaller/i, 'share') },
  { id: 'ourtemplate', say: 'boss said use our company ppt template, i have that file in my computer', check: tells(/template file/i) },
  { id: 'reply', say: 'reply to rohit comment on slide 9 that amount is final', slide: 9, check: tells(/Comments panel/) },
  { id: 'copydeck', say: 'make a full copy of this ppt for another client', check: tells(/Duplicate presentation/) },
  { id: 'newdeck', say: 'now make a new ppt on gst basics for shopkeepers', check: tells(/new presentation/i) },
  { id: 'yesterday', say: 'take me back to how this deck was yesterday morning', history: (k) => turn('Make the background of slide 4 light grey', 'Done.', ['Slide 4 now has a light grey background']), recent: (k) => [{ theme: false, slideIds: [k.sid(4)], summary: ['Slide 4 now has a light grey background'] }], check: tells(/version history/i) },
  { id: 'liverate', say: 'show todays gold rate on slide 5 it should update by itself', slide: 5, check: tells(/live|update/i) },
  { id: 'pageof', say: 'page number should come like 3 of 12', check: tells(/total/i) },
  { id: 'axis', say: 'chart should start from 100 not from 0', slide: 10, check: tells(/axis/i) },
  { id: 'nophoto', model: true, say: 'slide 14 pe kirana shop ki photo lagao', slide: 2, check: tells(/no slide 14/i) },

  // ── figures: the arithmetic is code's
  { id: 'prices', say: 'increase all the prices in the table by 10%', slide: 11, check: tableIs([['Team', '$33', '100'], ['Starter', '$0', '900'], ['Pro', '$13.20', '400']]) },
  { id: 'march', say: 'march signups are actually 10% more than what is shown correct it in the chart', slide: 10, check: (x, k) => (J(patchOf(x, k.el(10, 'chart').id).series?.[0]?.values) === J([120, 150, 231, 240]) && onlyOn(x, k, 10) ? null : seen(x)) },
  { id: 'total', say: 'add a total row at the end of the table', slide: 11, check: tableIs([...PLANS, ['Total', '$42', '1400']]) },
  { id: 'rowtop', say: 'bring the pro plan row to the top of the table', slide: 11, check: tableIs([PLANS[2], PLANS[0], PLANS[1]]) },
  { id: 'rowout', say: 'our pro plan sells the most so make that row stand out', slide: 11, check: (x, k) => { const h = patchOf(x, k.el(11, 'table').id).highlights ?? []; return h.length === 3 && h.every((c) => c.row === 2) && onlyOn(x, k, 11) ? null : seen(x) } },
  { id: 'zebra', say: 'colour every second row of the table light mustard', slide: 11, check: (x, k) => { const p = patchOf(x, k.el(11, 'table').id); return p.altRowFill && !p.rowFill && onlyOn(x, k, 11) ? null : seen(x) } },
  { id: 'changedmind', model: true, say: 'on slide 11 make the header row green no wait make it teal and on slide 1 put the subtitle in capitals', slide: 5, check: (x, k) => { const c = rgb(patchOf(x, k.el(11, 'table').id).headerFill); return c && c[1] > 100 && c[2] > 100 && c[0] < 60 && /uppercase|PRE-SEED/.test(J(on(x, k.el(1, 'subtitle').id))) && onlyOn(x, k, 1, 11) ? null : seen(x) } },

  // ── words
  { id: 'lastpoint', say: 'the last point on slide 3 is wrong take it out', slide: 3, check: pointsAre([P1, P2]) },
  { id: 'swappoints', say: 'swap the first and second bullet on slide 3', check: pointsAre([P2, P1, P3]) },
  { id: 'clearnotes', deck: 'notes', say: 'remove all my speaker notes before i send the file to client', slide: 4, check: (x, k) => ((x.speakerNotes ?? []).length === k.n && x.speakerNotes.every((s) => !s.text) && !(x.edits ?? []).length ? null : `${J(x.speakerNotes).slice(0, 160)} ${said(x).slice(0, 160)}`) },
  { id: 'kwame', model: true, say: 'slide 7 me kwame ka pura naam Kwame Owusu Mensah hai theek karo', slide: 2, check: (x, k) => { const t = J([x.edits, ech(x)]); return /Kwame Owusu Mensah/.test(t) && !on(x, k.el(7, 'title').id).length && [...(x.edits ?? []), ...ech(x)].every((c) => c.slideId === k.sid(7)) ? null : seen(x) } },
  { id: 'dropword', say: 'remove the word pre-seed from slide 1', slide: 9, check: (x, k) => (/itch · First-time founders/.test(J(on(x, k.el(1, 'subtitle').id))) && !/pre-seed/i.test(J(ech(x).map((c) => c.patch))) && onlyOn(x, k, 1) ? null : seen(x)) },
  { id: 'sign', model: true, say: 'leave space for signature and date at the bottom of the last slide', slide: 3, check: (x, k) => (/signature/i.test(J(ech(x))) && /date/i.test(J(ech(x))) && onlyOn(x, k, 12) && !x.theme ? null : seen(x)) },
  { id: 'questions', model: true, say: 'change every heading into a question', slide: 4, check: (x, k) => (asks(x) ? null : [...(x.edits ?? []), ...ech(x)].length >= k.n - 2 ? null : said(x).slice(0, 220)) },
  { id: 'references', model: true, say: 'add a references slide with these nptel.ac.in, rbi.org.in, ncert.nic.in', slide: 6, check: (x, k, say) => ((x.additions ?? []).length === 1 && ['nptel.ac.in', 'rbi.org.in', 'ncert.nic.in'].every((a) => J(x.additions[0].content).includes(a)) ? nothingInvented(x, k, say) : `${J(x.additions).slice(0, 200)} ${said(x).slice(0, 140)}`) },

  // ── look
  { id: 'astable', model: true, say: 'show slide 6 comparison as a proper table', slide: 3, check: (x, k, say) => ((x.edits ?? []).length === 1 && x.edits[0].slideId === k.sid(6) && x.edits[0].content.layout === 'table' ? nothingInvented(x, k, say) : `${J((x.edits ?? []).map((e) => e.content?.layout))} ${said(x).slice(0, 180)}`) },
  { id: 'white', deck: 'shaded', say: 'all slides background white only, leave first and last as it is', slide: 4, check: (x, k) => { const b = (x.backgrounds ?? []).map((v) => k.ids.indexOf(v.slideId) + 1).sort((p, q) => p - q); return J(b) === J([2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) && x.backgrounds.every((v) => /#fff(fff)?/i.test(J(v))) ? null : `${J(b)} ${said(x).slice(0, 180)}` } },
  { id: 'reds', deck: 'reds', model: true, say: 'no red anywhere please change whatever is red to blue', slide: 2, check: (x) => (['r5', 'r8'].every((id) => { const c = rgb(patchOf(x, id).fill); return c && HUE.blue(c) }) && !x.theme ? null : seen(x)) },
  { id: 'lessbold', deck: 'bold', say: 'there is too much bold in this deck remove bold from all slides', slide: 5, check: (x, k) => ([2, 6, 11].every((n) => ech(x).some((c) => c.slideId === k.sid(n))) && !/"bold":true/.test(J(ech(x))) && NOT_REFUSED(x) ? null : seen(x)) },
  { id: 'fourless', say: 'words on slide 6 are too big compared to others reduce it by 4 points', slide: 2, check: (x, k) => (onlyOn(x, k, 6) && k.els(6, 'texts').every((e) => patchOf(x, e.id).fontSize === e.fontSize - 4) ? null : seen(x)) },
  { id: 'halfphoto', say: 'make the photo on slide 3 half of its size', check: (x, k) => { const e = k.el(3, 'picture'), p = patchOf(x, e.id); return Math.abs((p.width ?? 0) - e.width / 2) < 2 && Math.abs((p.height ?? 0) - e.height / 2) < 2 && onlyOn(x, k, 3) ? null : seen(x) } },
  { id: 'heads', say: 'heads are getting cut in the photo on slide 3 show the full photo', slide: 3, check: (x, k) => (patchOf(x, k.el(3, 'picture').id).fit === 'contain' && !(x.pictures ?? []).length && !(x.pictureSwaps ?? []).length ? null : seen(x)) },
  { id: 'swapphotos', say: 'exchange the photos of slide 2 and slide 3', check: (x, k) => { const w = x.pictureSwaps ?? [], a = k.el(2, 'picture'), b = k.el(3, 'picture'); return w.length === 2 && w.find((s) => s.elementId === a.id)?.url === b.src && w.find((s) => s.elementId === b.id)?.url === a.src && !(x.moves ?? []).length ? null : `${J(w).slice(0, 200)} ${said(x).slice(0, 160)}` } },
  { id: 'secondicon', deck: 'icons', model: true, say: 'change the icon of the second step on slide 4 to a phone', check: (x) => ((!changedAnything(x) && /select/i.test(said(x))) || (on(x, 'ic1').length && ech(x).length === 1) ? null : seen(x)) }, // the second icon changed, or an honest "select the one to change"; never a fifth icon or another one
  // (a photo whose pixels the server cannot read, such as a stock photo of the template: said, and nothing changed)
  { id: 'photocolours', say: 'pick the colours from the photo on slide 3 and use them in whole ppt', slide: 3, check: (x, k) => (x.theme ? (!(x.pictures ?? []).length && !(x.pictureSwaps ?? []).length ? null : 'a photo changed too') : tells(/photo|picture/i)(x)) },
]

/** the chart and table slides put into the plain deck (after slide 9), built from slide 5's title box: arranged by hand, as a person who drew them would have them */
export function withChartAndTable(doc) {
  const d = structuredClone(doc)
  const base = d.slides[4]
  const title = base.elements.find((e) => e.type === 'text' && e.role === 'title')
  const titled = (text) => ({ ...structuredClone(title), id: `t179${text.slice(0, 4).replace(/\W/g, '')}`, paragraphs: [{ runs: [{ text }] }] })
  const box = { x: 160, y: 300, width: 1600, height: 680, rotation: 0, locked: false, zIndex: 5, opacity: 1 }
  const deco = base.elements.filter((e) => e.decorative)
  const chart = { ...base, id: 'chart179slide', manual: true, transition: base.transition, content: { layout: 'chart', title: 'Monthly signups', chartType: 'bar', labels: ['Jan', 'Feb', 'Mar', 'Apr'], series: [{ name: 'Signups', values: [120, 150, 210, 240] }], takeaway: 'Signups grew every month', sources: [] }, elements: [...deco, titled('Monthly signups'), { type: 'chart', id: 'chart179el', ...box, chartType: 'bar', labels: ['Jan', 'Feb', 'Mar', 'Apr'], series: [{ name: 'Signups', values: [120, 150, 210, 240] }] }] }
  const rows = [['Team', '$30', '100'], ['Starter', '$0', '900'], ['Pro', '$12', '400']]
  const table = { ...base, id: 'table179slide', manual: true, content: { layout: 'table', title: 'Our plans', header: ['Plan', 'Price', 'Users'], rows, sources: [] }, elements: [...deco, titled('Our plans'), { type: 'table', id: 'table179el', ...box, header: ['Plan', 'Price', 'Users'], rows }] }
  for (const s of [chart, table]) delete s.effects
  d.slides.splice(9, 0, chart, table)
  return d
}

/** what a case can name: a slide's id and its objects (by kind), from the deck as it was before the case */
export function kit(doc) {
  const slide = (n) => doc.slides[n - 1]
  const texts = (n) => slide(n).elements.filter((e) => e.type === 'text' && !e.decorative)
  const words = (e) => (e.paragraphs ?? []).flatMap((p) => p.runs.map((r) => r.text)).join('')
  const els = (n, kind) => {
    const s = slide(n)
    if (kind === 'title') return [texts(n).find((e) => e.role === 'title') ?? texts(n).find((e) => e.role === 'heading')]
    if (kind === 'subtitle') return texts(n).filter((e) => e.role === 'subtitle').slice(0, 1)
    if (kind === 'picture') return s.elements.filter((e) => e.type === 'image' && !e.decorative).slice(0, 1)
    if (kind === 'texts') return texts(n)
    if (kind === 'chart' || kind === 'table') return s.elements.filter((e) => e.type === kind)
    return []
  }
  const deckText = doc.slides.map((s) => `${J(s.content ?? {})} ${s.elements.filter((e) => e.type === 'text').map(words).join(' ')} ${J(s.elements.filter((e) => e.type === 'chart' || e.type === 'table').map((e) => [e.labels, e.series, e.header, e.rows]))}`).join(' ')
  return { n: doc.slides.length, ids: doc.slides.map((s) => s.id), points: doc.slides[2]?.content?.bullets ?? [], sid: (n) => slide(n).id, el: (n, kind) => els(n, kind)[0], els, deckText }
}

export default async function () {
  const s = suite('179-edit-with-ai-ninth-list')
  const b = await launch()
  const board = []
  const acc = JSON.parse(readFileSync(new URL('../results/account.json', import.meta.url), 'utf8'))
  try {
    const ctx = await b.newContext()
    const si = await ctx.request.post(`${API}/api/auth/sign-in/email`, { headers: JSON_HEADERS, data: { email: acc.email, password: acc.password } })
    expect(si.ok(), `sign-in ${si.status()}`)
    plan(acc.email, 'gold')
    const A = { email: acc.email, ctx }
    const made = [], decks = {}
    /** the deck a case runs on: the plain template deck with the chart and the table, put into the state the case needs, saved once */
    const deckOf = async (name) => {
      if (decks[name]) return decks[name]
      const id = (await api.post(A, '/presentations', { templateId: 'pitch-launchpad' })).data.id
      made.push(id)
      const cur = (await api.get(A, `/presentations/${id}`)).data
      const document = withChartAndTable(cur.document)
      DECKS[name](document)
      const put = await ctx.request.put(`${API}/api/v1/presentations/${id}`, { headers: { origin: EDITOR }, data: { baseRevision: cur.revision, document, snapshot: false } })
      expect(put.ok(), `deck "${name}": save ${put.status()} ${(await put.text()).slice(0, 200)}`)
      const doc = (await api.get(A, `/presentations/${id}`)).data.document
      expect(doc.slides.length === document.slides.length, `deck "${name}": the chart and table slides were not saved`)
      return (decks[name] = { id, doc, k: kit(doc) })
    }
    const only = process.env.ONLY?.split(',')
    const want = (c) => !only || only.includes(c.id)
    const rid = (id) => `d179-${id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const assist1 = async (id, data) => { const r = await ctx.request.post(`${API}/api/v1/presentations/${id}/ai-assist`, { headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:3100' }, data: { scope: 'deck', canDraw: DRAWS, ...data }, timeout: 300000 }); return { status: r.status(), data: (await r.json().catch(() => ({}))).data ?? {} } }
    const assist = async (id, data) => { for (let t = 0; ; t++) { const o = await assist1(id, { ...data, requestId: rid(data.caseId) }); if (o.status !== 429 || t >= 3) return o; await new Promise((r) => setTimeout(r, 30000)) } }
    for (const c of CASES) {
      if (!want(c)) continue
      await s.check(`${c.id}: "${c.say}"`, null, async () => {
        const { id, doc, k } = await deckOf(c.deck ?? 'plain')
        const active = doc.slides[(c.slide ?? 1) - 1].id
        const runOnce = async () => {
          // as AiPanel sends it: the slide on screen, the chat so far and the changes still undoable
          const r = await assist(id, { caseId: c.id, instruction: c.say, activeSlideId: active, selection: { slideIds: [active], elementIds: [] }, conversation: c.history?.(k) ?? [], ...(c.recent ? { recent: c.recent(k) } : {}) })
          const x = { ...r.data, ...(r.status !== 200 ? { reply: `HTTP ${r.status} ${J(r.data).slice(0, 120)}` } : {}) }
          if (process.env.DUMP) console.log('DUMP', c.id, JSON.stringify(x).slice(0, 2400))
          return { x, problem: x.reply === undefined ? 'no answer' : c.check(x, k, c.say) }
        }
        let last, fails = 0; const seen = []
        const N = Number(process.env.REPEAT ?? 1)
        for (let r = 0; r < N; r++) { const o = await runOnce(); last = o; if (o.problem) { fails++; seen.push(String(o.problem).slice(0, 400)) } }
        const { x } = last
        const shown = fails ? [...new Set(seen)].join(' // ') : null
        board.push({ id: c.id, say: c.say, ok: !fails, model: String(x.model ?? '').replace('vertex:', '').replace('gemini-', ''), note: `${N > 1 ? `${N - fails}/${N} runs ok. ` : ''}${(shown ?? said(x)).slice(0, 174)}` })
        expect(!fails, `${fails}/${N} runs failed: ${shown}`)
      })
      await new Promise((r) => setTimeout(r, 1500))
    }
    for (const id of made) await api.del(A, `/presentations/${id}`)
    await ctx.close()
  } finally {
    await b.close()
    console.log('\n      SCOREBOARD (179)')
    for (const r of board) console.log(`      ${r.ok ? 'PASS' : 'FAIL'} ${r.id.padEnd(12)} ${r.say.slice(0, 58).padEnd(58)} [${r.model}] ${r.ok ? '' : r.note}`)
    console.log(`      ${board.filter((r) => r.ok).length}/${board.length} right`)
  }
  return s.done()
}
