import { composeSlide } from '@prompttoppt/theme'
import type { Presentation, SlideContent, SlideElement } from '@prompttoppt/validation'
import type { Family } from './understand.ts'
import type { Misreading, Scenario, ScenarioExpect } from './scenarios.ts'

/**
 * THE NINTH PROMPT LIST (2026-12-24): fifty requests nobody asked for in the earlier lists (suites 167-177 and scenarios.ts), on a copy of the deck the real suites use, so the same words can be
 * run against the real model later (e2e/suites/179). Every prompt has the understanding a good answer gives TODAY and one to three understandings a fast model can give instead
 * (`misread`), each held to the deck itself (`check`) and not only to the message. The perfect understanding never uses a value that only code sets (types: understand.ts "set by code").
 */
const slides: SlideContent[] = [
  { layout: 'title', title: 'Larkspur: bookkeeping for market traders', subtitle: 'Pre-seed pitch · First-time founders' },
  { layout: 'big-number', title: 'Why traders need help', value: '6 hours', label: 'spent on books every week', context: ['Most of it after closing time'] },
  { layout: 'split-image-text', title: 'What Larkspur does', bullets: ['Snap a receipt and it is filed', 'Card and cash sales in one daily total', 'A tax summary ready at the end of the year'], imagePrompt: 'market stall', imageAlt: 'A market stall' },
  { layout: 'process', title: "A trader's day with Larkspur", steps: [{ label: 'Open', detail: 'Start the day' }, { label: 'Sell', detail: 'Take card or cash' }, { label: 'Snap', detail: 'Photograph receipts' }, { label: 'Close', detail: 'See the daily total' }] },
  { layout: 'metrics', title: 'Early signs we are onto something', metrics: [{ value: '1,400', label: 'Traders on the waitlist' }, { value: '120', label: 'Weekly active testers' }, { value: '9 in 10', label: 'Use it again next week' }] },
  { layout: 'comparison', title: 'What traders use today', left: { heading: 'Paper and spreadsheets', bullets: ['Slow', 'Easy to lose'] }, right: { heading: 'Larkspur', bullets: ['Done as you sell', 'Kept safe'] } },
  { layout: 'team', title: 'Two founders, one market', people: [{ name: 'Rosa Delgado', role: 'CEO' }, { name: 'Kwame Mensah', role: 'CTO' }] },
  { layout: 'roadmap', title: 'The first twelve months', phases: [{ label: 'Q1', heading: 'Beta', bullets: ['Fifty traders'] }, { label: 'Q2', heading: 'Launch', bullets: ['App stores'] }, { label: 'Q3', heading: 'Grow', bullets: ['More markets'] }] },
  { layout: 'big-number', title: 'Our pre-seed round', value: '$500K', label: 'to reach launch', context: [] },
  { layout: 'chart', title: 'Monthly signups', chartType: 'bar', labels: ['Jan', 'Feb', 'Mar', 'Apr'], series: [{ name: 'Signups', values: [120, 150, 210, 240] }], takeaway: 'Signups doubled in four months' },
  { layout: 'table', title: 'Our plans', header: ['Plan', 'Price', 'Users'], rows: [['Team', '$30', '100'], ['Starter', '$0', '900'], ['Pro', '$12', '400']] },
  { layout: 'thank-you', title: 'Come to market with us', subtitle: 'founders@larkspur.example' },
].map((c) => ({ speakerNotes: '', sources: [], ...c }) as SlideContent)

/** a photo placed on a slide, by its own id */
const photo = (id: string, src: string, alt: string): SlideElement => ({ id, type: 'image', src, alt, x: 1240, y: 260, width: 560, height: 420, rotation: 0, locked: false, zIndex: 40, opacity: 1, fit: 'cover', clip: 'none' }) as never
/** the deck: s0…s11, a photo "ph2" on slide 2 and "ph3" on slide 3 */
const pitch = (more?: (d: Presentation) => void) => (d: Presentation): void => {
  let k = 0
  d.slides = slides.map((c, i) => ({ id: `s${i}`, locked: false, validation: { status: 'pending' as const, issues: [] }, ...composeSlide(structuredClone(c), d.theme, d.aspectRatio, () => `p${i}-${++k}`) })) as Presentation['slides']
  d.slides[1]!.elements.push(photo('ph2', 'https://x.test/two.jpg', 'A trader at night'))
  d.slides[2]!.elements = [...d.slides[2]!.elements.filter((e) => e.type !== 'image'), photo('ph3', 'https://x.test/three.jpg', 'A market stall')]
  d.slides[1]!.manual = d.slides[2]!.manual = true // (the editor marks a slide with a placed photo as hand-edited)
  more?.(d)
}
const T = (family: Family, targets: unknown[] = [], values: Record<string, unknown> = {}, phrase?: string) => ({ family, targets, values, ...(phrase ? { phrase } : {}) })
const on = (...n: number[]) => n.map((x) => ({ by: 'number', n: x }))
const range = (from: number, to: number) => [{ by: 'range', from, to }]
const all = [{ by: 'all' }]
const type = (t: string) => ({ by: 'type', type: t })
const role = (r: string) => ({ by: 'role', role: r })
const obj = (targets: unknown[], element: unknown, ...ops: Record<string, unknown>[]) => T('element', targets, { elements: [element], ops })

// ── what is checked on the deck itself
type Check = NonNullable<ScenarioExpect['check']>
const ids = (d: Presentation) => d.slides.map((s) => s.id)
const say = (got: unknown, want: unknown) => (JSON.stringify(got) === JSON.stringify(want) ? null : `got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`)
/** the deck's order by the slides' first numbers (a new slide is "+") */
const order = (...want: (number | '+')[]): Check => (a) => say(a.slides.map((s) => (/^s\d+$/.test(s.id) ? Number(s.id.slice(1)) + 1 : '+')), want)
const words = (s: Presentation['slides'][number] | undefined): string => (s?.elements ?? []).filter((e) => !e.decorative).flatMap((e) => (e.type === 'text' ? e.paragraphs.map((p) => p.runs.map((r) => r.text).join('')) : e.type === 'table' ? [...e.header, ...e.rows.flat()] : [])).join(' | ')
const at = (d: Presentation, n: number) => d.slides.find((s) => s.id === `s${n - 1}`)
/** every slide but these is exactly as it was */
const onlySlides = (...n: number[]): Check => (a, b) => { const other = b.slides.filter((s, i) => !n.includes(i + 1) && JSON.stringify(a.slides.find((x) => x.id === s.id)) !== JSON.stringify(s)).map((s) => Number(s.id.slice(1)) + 1); return other.length ? `slide ${other.join(', ')} changed too` : null }
const each = (...cs: Check[]): Check => (a, b) => cs.map((c) => c(a, b)).find(Boolean) ?? null
const table = (d: Presentation) => at(d, 11)!.elements.find((e): e is Extract<SlideElement, { type: 'table' }> => e.type === 'table')!
const rows = (want: string[][]): Check => each(onlySlides(11), (a) => say([table(a).header, ...table(a).rows], [['Plan', 'Price', 'Users'], ...want]))
const PLANS = [['Team', '$30', '100'], ['Starter', '$0', '900'], ['Pro', '$12', '400']]
const signups = (want: number[]): Check => each(onlySlides(10), (a) => say(at(a, 10)!.elements.flatMap((e) => (e.type === 'chart' ? e.series[0]!.values : [])), want))
const bullets = (want: string[]): Check => each(onlySlides(3), (a) => { const w = words(at(a, 3)); const seen = want.map((x) => w.indexOf(x)); return seen.every((x, i) => x >= 0 && (i === 0 || x > seen[i - 1]!)) && !['Snap a receipt', 'Card and cash', 'A tax summary'].some((x) => w.includes(x) && !want.some((y) => y.startsWith(x))) ? null : `slide 3 reads "${w}"` })
const textEls = (d: Presentation, n: number) => at(d, n)!.elements.filter((e): e is Extract<SlideElement, { type: 'text' }> => e.type === 'text' && !e.decorative)
const image = (d: Presentation, id: string) => d.slides.flatMap((s) => s.elements).find((e): e is Extract<SlideElement, { type: 'image' }> => e.id === id)
const BLUE = '#2563EB'
/** no red shape is left on any slide, the two that were put there are blue, and only shapes that WERE red changed (a design's own red markers are red things too) */
const noRedShapes: Check = (a, b) => {
  const red = (c: unknown) => typeof c === 'string' && /^#(dc2626|ef4444|e11d48|b91c1c)$/i.test(c)
  for (const [i, s] of a.slides.entries()) for (const e of s.elements) {
    const f = (x: unknown) => (x as { fill?: unknown } | undefined)?.fill
    if (e.type === 'shape' && !e.decorative && red(f(e))) return `slide ${i + 1} still has a red shape`
    if (/^r[58]$/.test(e.id) && String(f(e)).toUpperCase() !== BLUE) return `${e.id} is ${String(f(e))}`
  }
  return a.theme.colors.primary === b.theme.colors.primary ? null : 'the deck colours changed too'
}

/** nothing changed, and the reason names what the person asked and the way to it */
const no = (...notes: RegExp[]): ScenarioExpect => ({ outcome: 'nothing', notes, noWriting: true })
/** nothing changed on the slides; one button is prepared, and the note says what it does and does not do */
const button = (kind: RegExp, ...notes: RegExp[]): ScenarioExpect => ({ outcome: 'ui', text: [kind], notes, noWriting: true })
const done = (check: Check, o: Partial<ScenarioExpect> = {}): ScenarioExpect => ({ outcome: 'done', check, ...o })
const cannot = (...what: string[]) => ({ unsupported: what })
const wrong = (why: string, tasks: NonNullable<Misreading['intent']['tasks']>, o: Partial<Misreading> = {}): Misreading => ({ why, intent: { tasks }, ...o })
const S = (id: string, family: Scenario['family'], sentence: string, slide: number, intent: Scenario['intent'], expect: ScenarioExpect, misread: Misreading[], o: Partial<Scenario> = {}): Scenario => ({ id: `n9-${id}`, family, cls: expect.outcome === 'nothing' ? 'missing' : expect.outcome === 'ask' ? 'discovery' : expect.outcome === 'ui' ? 'discovery' : 'success', say: sentence, slide, intent, expect, misread, setup: pitch(), ...o })

export const NINTH_LIST: Scenario[] = [
  // ── which slides stay, go, hide and in what order
  S('keep-only', 'remove_slide', 'keep only slide 1 3 5 and 9 rest all delete', 3, { tasks: [T('remove_slide', on(2, 4, 6, 7, 8, 10, 11, 12))] }, { outcome: 'ask', text: [/delete 8 slides/, /Slide 2\b/, /Slide 12\b/], notText: [/Slide [1359]\b(?!\d)/], noWriting: true }, [
    wrong('the slides to KEEP are the ones deleted', [T('remove_slide', on(1, 3, 5, 9))]),
    wrong('"rest all" read as every slide', [T('remove_slide', all)]),
  ]),
  S('block-before', 'move_slide', 'slide 9 aur 10 dono ko slide 5 se pehle rakh do', 1, { tasks: [T('move_slide', on(9, 10), { where: 'after', after: on(4)[0] })] }, done(order(1, 2, 3, 4, 9, 10, 5, 6, 7, 8, 11, 12), { applied: [/^Moved slides 9 and 10 /], notNotes: [/already/] }), [
    wrong('"se pehle" (before) read as after', [T('move_slide', on(9, 10), { where: 'after', after: on(5)[0] })]),
    wrong('only the first of the two slides', [T('move_slide', on(9), { where: 'after', after: on(4)[0] })]),
    wrong('read as a swap', [T('move_slide', on(9, 10), { where: 'swap' })]),
  ]),
  S('outline-to-slides', 'add_slide', 'make slides from this and put in the end\n1) Our shop story\n2) What we sell\n3) How to reach us', 2, { tasks: [T('add_slide', [], { count: 3, where: 'end', about: 'Our shop story; What we sell; How to reach us' })] }, done(order(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, '+', '+', '+', 12)), [
    wrong('one slide for the three topics', [T('add_slide', [], { count: 1, where: 'end', about: 'Our shop story, What we sell, How to reach us' })]),
  ]),
  S('three-copies', 'duplicate_slide', 'make 3 copies of slide 9 one for each city', 9, { tasks: [T('duplicate_slide', on(9))] }, done(order(1, 2, 3, 4, 5, 6, 7, 8, 9, '+', '+', '+', 10, 11, 12)), [
    wrong('three separate tasks', [T('duplicate_slide', on(9)), T('duplicate_slide', on(9)), T('duplicate_slide', on(9))]),
    wrong('"3" taken as the slide', [T('duplicate_slide', on(3))]),
  ]),
  S('blank-slides', 'add_slide', 'put 2 blank slides after slide 3 i will fill them myself', 1, { tasks: [T('add_slide', [], { count: 2, where: 'after', after: on(3)[0], about: 'blank slides' })] }, done(each(order(1, 2, 3, '+', '+', 4, 5, 6, 7, 8, 9, 10, 11, 12), (a) => say(a.slides.filter((s) => !/^s\d+$/.test(s.id)).map(words), ['', ''])), { noWriting: true }), [
    wrong('the place dropped', [T('add_slide', [], { count: 2, where: 'end', about: 'blank slides' })]),
    wrong('the number dropped', [T('add_slide', [], { where: 'after', after: on(3)[0], about: 'blank' })]),
  ]),
  S('unlock-slide', 'lock_slide', 'slide 9 is locked i think, open it i want to edit', 9, { tasks: [T('lock_slide', on(9), { locked: false })] }, done((a) => say(!!at(a, 9)!.locked, false)), [
    wrong('lock_slide with no value, which means LOCK', [T('lock_slide', on(9), {})]),
    wrong('the objects unlocked, not the slide', [obj(on(9), { by: 'all_objects' }, { op: 'unlock' })]),
  ], { setup: pitch((d) => { d.slides[8]!.locked = true }) }),
  S('reverse-order', 'move_slide', 'arrange slide 3 to 6 in reverse order', 1, { tasks: [T('restructure', [], { action: 'reorder', brief: 'slides 3 to 6 in reverse order' })] }, done(order(1, 2, 6, 5, 4, 3, 7, 8, 9, 10, 11, 12), { noWriting: true }), [
    wrong('only the two ends trade places', [T('move_slide', on(3, 6), { where: 'swap' })]),
  ], { proposal: { order: [1, 2, 6, 5, 4, 3, 7, 8, 9, 10, 11, 12] } }),
  S('get-back-team', 'undo', 'i deleted the team slide by mistake get it back', 6, { tasks: [T('undo', [], { change: 0 })] }, no(/version history/i), [
    wrong('a new team slide with invented people', [T('add_slide', [], { count: 1, where: 'end', about: 'team', layout: 'team' })]),
  ], { setup: pitch((d) => { d.slides.splice(6, 1) }) }),

  // ── what the chat cannot do itself: an honest no, or one prepared button, never something nearby
  S('password', 'unsupported', "put password on this ppt so students cant open before class", 1, cannot('password protection'), button(/"share"/, /password/i), [
    wrong('locks every slide', [T('lock_slide', all, { locked: true })]),
    wrong('plain sharing, the password not said', [T('workflow', [], { action: 'share' })]),
  ]),
  S('notes-pdf', 'unsupported', 'i need pdf where my speaker notes are printed below each slide', 1, cannot('PDF with speaker notes'), button(/"pptx"/, /notes/i, /PowerPoint/), [
    wrong('a plain PDF, the notes not said', [T('workflow', [], { action: 'export', format: 'pdf' })]),
    wrong('writes speaker notes', [T('text', all, { request: 'add speaker notes below each slide', notesOnly: true })]),
  ]),
  S('stop-link', 'unsupported', 'i sent the link to wrong person make that link stop working', 1, cannot('turning off the share link'), button(/"share"/, /turn (it|the link) off/i), [
    wrong('offers to share again', [T('workflow', [], { action: 'share' })]),
    wrong('read as undo', [T('undo', [], { change: 0 })]),
  ]),
  S('chart-as-picture', 'workflow', 'give me only the chart of slide 10 as a picture file for my report', 2, { tasks: [T('workflow', [], { action: 'export', format: 'png', slides: '10' })] }, button(/"png".*\[10\]/, /whole slide/i), [
    wrong('the slide number dropped', [T('workflow', [], { action: 'export', format: 'png' })]),
    wrong('a new chart slide', [T('visual', [], { make: ['chart'], about: 'monthly signups', from: 'slides' })]),
  ]),
  S('google-slides', 'unsupported', 'save this as google slides', 1, cannot('Google Slides'), button(/"pptx"/, /Google Slides/), [
    wrong('a PowerPoint file, and not said', [T('workflow', [], { action: 'export' })]),
    wrong('a format that does not exist', [T('workflow', [], { action: 'export', format: 'google slides' })]),
  ]),
  S('presenter-view', 'workflow', 'when i present i want to see my notes on laptop but audience should not see it', 1, { tasks: [T('workflow', [], { action: 'present' })] }, button(/"present"/, /notes/i), [
    wrong('writes notes', [T('text', all, { request: 'add speaker notes', notesOnly: true })]),
  ]),
  S('loop-show', 'unsupported', 'after last slide it should start again from first, its for tv in my shop', 1, cannot('looping the show'), button(/"present"/, /Loop/), [
    wrong('an invented timing on every slide', [T('transition', all, { type: 'fade', autoAdvanceSeconds: 10 })]),
    wrong('the first slide moved to the end', [T('move_slide', on(1), { where: 'end' })]),
  ]),
  S('file-too-big', 'unsupported', 'the file is too heavy to mail make it below 5 mb', 1, cannot('a smaller file'), button(/"share"/, /smaller/i, /link/i), [
    wrong('every photo made small on the slides', [obj(all, type('image'), { op: 'resize', scale: 0.5 })]),
    wrong('a PDF, the size not said', [T('workflow', [], { action: 'export', format: 'pdf' })]),
  ]),
  S('office-template', 'unsupported', 'boss said use our company ppt template, i have that file in my computer', 1, cannot('your own template file'), no(/template file/i, /picture of one of its slides|brand kit/i), [
    wrong('another of our designs, picked by mood', [T('template', [], { mood: 'corporate company template' })]),
  ]),
  S('reply-comment', 'comment', 'reply to rohit comment on slide 9 that amount is final', 9, { tasks: [T('comment', on(9), { action: 'draft_replies' })] }, no(/reply/i, /Comments panel/), [
    wrong('a new comment beside it, not a reply', [T('comment', on(9), { action: 'add', text: 'amount is final' })]),
    wrong('the comment closed', [T('comment', on(9), { action: 'resolve' })]),
  ], { ctx: { threads: [{ id: 't2', slideId: 's8', status: 'open', comments: [{ authorName: 'Rohit', body: 'is this amount final?' }] }] } }),
  S('copy-deck', 'unsupported', 'make a full copy of this ppt for another client', 1, cannot('a copy of the presentation'), no(/Duplicate presentation/), [
    wrong('every slide duplicated inside this deck', [T('duplicate_slide', all)]),
  ]),
  S('new-deck', 'unsupported', 'now make a new ppt on gst basics for shopkeepers', 1, cannot('a new presentation'), no(/new presentation/i), [
    wrong('this deck rebuilt', [T('rewrite_deck', [], { brief: 'GST basics for shopkeepers, a new presentation' })]),
    wrong('a slide added here', [T('add_slide', [], { count: 1, where: 'end', about: 'GST basics for shopkeepers' })]),
  ]),
  S('yesterday', 'unsupported', 'take me back to how this deck was yesterday morning', 1, cannot('the version from yesterday'), no(/version history/i), [
    wrong('only the last change undone', [T('undo', [], { change: 0 })]),
  ], { prior: { say: 'make the theme dark', tasks: [T('palette', [], { mode: 'dark' })] } }),
  S('live-rate', 'unsupported', 'show todays gold rate on slide 5 it should update by itself', 5, cannot('a live gold rate'), no(/live|update/i), [
    wrong('the writer is asked for the rate', [T('text', on(5), { request: "show today's gold rate" })]),
    wrong('a made-up rate typed on the slide', [obj(on(5), { by: 'selected' }, { op: 'add_text', text: 'Gold rate today: 7,200 per gram' })]),
  ]),
  S('page-of-total', 'unsupported', 'page number should come like 3 of 12', 1, cannot('page numbers as 3 of 12'), no(/total/i, /slide number/i), [
    wrong('plain numbers and "Done"', [T('footer', [], { mode: 'number' })]),
    wrong('"3 of 12" typed on every slide', [T('footer', [], { text: '3 of 12' })]),
  ]),
  S('axis-start', 'unsupported', 'chart should start from 100 not from 0', 10, cannot('where the axis starts'), no(/axis/i), [
    wrong('the figure for January changed', [obj(on(10), type('chart'), { op: 'chart_value', label: 'Jan', value: 100 })]),
    wrong('an axis title "100"', [obj(on(10), type('chart'), { op: 'chart_style', yTitle: '100' })]),
  ]),
  S('no-slide-14', 'picture', 'slide 14 pe kirana shop ki photo lagao', 2, { tasks: [T('picture', on(14), { source: 'photo', placement: 'beside', subject: 'grocery shop' })] }, no(/no slide 14/i), [
    wrong('the number read as 4', [T('picture', on(4), { source: 'photo', placement: 'beside', subject: 'grocery shop' })]),
    wrong('the number dropped', [T('picture', [], { source: 'photo', placement: 'beside', subject: 'grocery shop' })]),
  ]),

  // ── figures: the arithmetic is code's, never the model's
  S('prices-up', 'element', 'increase all the prices in the table by 10%', 11, { tasks: [obj(on(11), type('table'), { op: 'table_cell', row: 1, column: 'Price', text: '$33' }, { op: 'table_cell', row: 2, column: 'Price', text: '$0' }, { op: 'table_cell', row: 3, column: 'Price', text: '$13.20' })] }, done(rows([['Team', '$33', '100'], ['Starter', '$0', '900'], ['Pro', '$13.20', '400']]), { noWriting: true }), [
    wrong('only the first row', [obj(on(11), type('table'), { op: 'table_cell', row: 1, column: 'Price', text: '$33' })]),
    wrong('10% typed into the cell', [obj(on(11), type('table'), { op: 'table_cell', row: 1, column: 'Price', text: '10%' })]),
  ]),
  S('march-ten-percent', 'element', 'march signups are actually 10% more than what is shown correct it in the chart', 10, { tasks: [obj(on(10), type('chart'), { op: 'chart_value', label: 'Mar', value: 231 })] }, done(signups([120, 150, 231, 240])), [
    wrong('the percentage taken as the figure', [obj(on(10), type('chart'), { op: 'chart_value', label: 'Mar', value: 10 })]),
    wrong('ten added, not ten percent', [obj(on(10), type('chart'), { op: 'chart_value', label: 'Mar', value: 220 })]),
  ]),
  S('total-row', 'element', 'add a total row at the end of the table', 11, { tasks: [obj(on(11), type('table'), { op: 'table_rows', action: 'add', at: 'end' })] }, done(rows([...PLANS, ['Total', '$42', '1400']])), [
    wrong('a wrong sum typed by the model', [obj(on(11), type('table'), { op: 'table_rows', action: 'add', at: 'end' }, { op: 'table_cell', row: 4, column: 'Users', text: '1,350' })]),
  ]),
  S('row-to-top', 'element', 'bring the pro plan row to the top of the table', 11, cannot('move a table row'), done(rows([['Pro', '$12', '400'], ['Team', '$30', '100'], ['Starter', '$0', '900']])), [
    wrong('the table sorted by price', [obj(on(11), type('table'), { op: 'table_order', column: 'Price', order: 'desc' })]),
    wrong('the whole table moved to the top of the slide', [obj(on(11), type('table'), { op: 'move', to: 'top' })]),
  ]),
  S('row-stands-out', 'element', 'our pro plan sells the most so make that row stand out', 11, cannot('highlight a table row'), done(each(onlySlides(11), (a) => say([...new Set((table(a).highlights ?? []).map((h) => h.row))], [2]), (a) => say((table(a).highlights ?? []).length, 3))), [
    wrong('the highest figure highlighted (another row)', [obj(on(11), type('table'), { op: 'table_highlight', column: 'Users', which: 'max' })]),
  ]),
  S('zebra-mustard', 'element', 'colour every second row of the table light mustard', 11, { tasks: [obj(on(11), type('table'), { op: 'table_style', altRowFill: '#F3E2A9' })] }, done(each(onlySlides(11), (a) => (table(a).altRowFill && !table(a).rowFill ? null : `altRowFill ${table(a).altRowFill}, rowFill ${table(a).rowFill}`))), [
    wrong('a colour name instead of a code', [obj(on(11), type('table'), { op: 'table_style', altRowFill: 'light mustard' })]),
    wrong('every row coloured', [obj(on(11), type('table'), { op: 'table_style', rowFill: '#F3E2A9' })]),
  ]),
  S('changed-my-mind', 'element', 'on slide 11 make the header row green no wait make it teal and on slide 1 put the subtitle in capitals', 5, { tasks: [obj(on(11), type('table'), { op: 'table_style', headerFill: '#0D9488' }), obj(on(1), role('subtitle'), { op: 'text_style', uppercase: true })] }, done(each(onlySlides(1, 11), (a) => (/^#(0D9488|14B8A6|008080)/i.test(String(table(a).headerFill)) ? null : `header ${table(a).headerFill}`), (a) => (/PRE-SEED/.test(words(at(a, 1))) || textEls(a, 1).some((e) => (e as { uppercase?: boolean; textTransform?: string }).uppercase || (e as { textTransform?: string }).textTransform === 'uppercase') ? null : `slide 1 reads ${words(at(a, 1))}`))), [
    wrong('the first colour, the one taken back', [obj(on(11), type('table'), { op: 'table_style', headerFill: '#16A34A' }), obj(on(1), role('subtitle'), { op: 'text_style', uppercase: true })]),
    wrong('the second request dropped', [obj(on(11), type('table'), { op: 'table_style', headerFill: '#0D9488' })], { expect: { outcome: 'partial', check: onlySlides(11), notes: [/slide 1\b/] } }),
  ]),

  // ── words
  S('last-point-out', 'text', 'the last point on slide 3 is wrong take it out', 3, { tasks: [T('text', on(3), { request: 'remove the last point', totalPoints: 2 })] }, done(bullets(['Snap a receipt and it is filed', 'Card and cash sales in one daily total']), { noWriting: true }), [
    wrong('the text boxes deleted', [obj(on(3), type('text'), { op: 'delete' })]),
    wrong('the slide deleted', [T('remove_slide', on(3))]),
  ]),
  S('swap-bullets', 'text', 'swap the first and second bullet on slide 3', 1, { tasks: [T('text', on(3), { request: 'swap the first and second bullet' })] }, done(bullets(['Card and cash sales in one daily total', 'Snap a receipt and it is filed', 'A tax summary ready at the end of the year']), { noWriting: true }), [
    wrong('two SLIDES swapped', [T('move_slide', on(1, 2), { where: 'swap' })]),
  ]),
  S('clear-notes', 'text', 'remove all my speaker notes before i send the file to client', 4, { tasks: [T('text', all, { request: 'remove the speaker notes', notesOnly: true })] }, done((a, b) => a.slides.some((s) => s.speakerNotes || s.content?.speakerNotes) ? 'notes are still there' : say(a.slides.map(words), b.slides.map(words)), { applied: [/^Removed the speaker notes/], noWriting: true }), [
    wrong('the slides\' words rewritten', [T('text', all, { request: 'remove all speaker notes' })]),
    wrong('only the slide on screen', [T('text', [], { request: 'remove the speaker notes', notesOnly: true })]),
  ], { setup: pitch((d) => { for (const s of d.slides) { s.speakerNotes = 'private: ask for more money'; if (s.content) s.content = { ...s.content, speakerNotes: s.speakerNotes } } }) }),
  S('kwame-name', 'element', 'slide 7 me kwame ka pura naam Kwame Owusu Mensah hai theek karo', 2, { tasks: [obj(on(7), { by: 'text', text: 'Kwame Mensah' }, { op: 'rewrite_text', request: 'correct the name', text: 'Kwame Owusu Mensah' })] }, done(each(onlySlides(7), (a) => (/Kwame Owusu Mensah/.test(words(at(a, 7))) && /Two founders, one market/.test(words(at(a, 7))) && /Rosa Delgado/.test(words(at(a, 7))) ? null : `slide 7 reads "${words(at(a, 7))}"`))), [
    wrong('the slide number dropped', [obj([], { by: 'text', text: 'Kwame Mensah' }, { op: 'rewrite_text', request: 'correct the name', text: 'Kwame Owusu Mensah' })]),
    wrong('the name written over the title', [obj(on(7), role('title'), { op: 'rewrite_text', request: 'correct the name', text: 'Kwame Owusu Mensah' })]),
  ]),
  S('drop-a-word', 'text', 'remove the word pre-seed from slide 1', 9, { tasks: [T('text', on(1), { request: 'remove the word pre-seed' })] }, done(each(onlySlides(1), (a) => { const w = words(at(a, 1)); return !/pre-seed/i.test(w) && /pitch · First-time founders/i.test(w) && /Larkspur: bookkeeping for market traders/.test(w) && !/✎/.test(w) ? null : `slide 1 reads "${w}"` }), { noWriting: true }), [
    wrong('the whole line that holds the word deleted', [obj(on(1), { by: 'text', text: 'Pre-seed' }, { op: 'delete' })]),
    wrong('taken off every slide', [obj(all, { by: 'all_text' }, { op: 'replace_words', find: 'pre-seed', with: '' })]),
  ]),
  S('sign-space', 'element', 'leave space for signature and date at the bottom of the last slide', 3, { tasks: [obj(on(12), { by: 'selected' }, { op: 'add_text', text: 'signature and date', at: 'bottom' })] }, done(each(onlySlides(12), (a) => (/signature\b.*\bdate/i.test(words(at(a, 12))) ? null : words(at(a, 12))))), [
    wrong('in the footer of every slide', [T('footer', [], { text: 'signature and date' })]),
    wrong('on the slide on screen', [obj([], { by: 'selected' }, { op: 'add_text', text: 'signature and date', at: 'bottom' })]),
  ]),
  S('headings-to-questions', 'text', 'change every heading into a question', 4, { tasks: [T('text', all, { request: 'turn every heading into a question' })] }, { outcome: 'ask', text: [/12 of the 12 slides/] }, [
    wrong('only the slide on screen', [T('text', [], { request: 'turn the heading into a question' })]),
  ]),
  S('references', 'add_slide', 'add a references slide with these nptel.ac.in, rbi.org.in, ncert.nic.in', 6, { tasks: [T('add_slide', [], { count: 1, where: 'end', about: 'references: nptel.ac.in, rbi.org.in, ncert.nic.in' })] }, done(each(order(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, '+', 12), (a) => (/nptel\.ac\.in.*rbi\.org\.in.*ncert\.nic\.in/.test(words(a.slides[11])) ? null : words(a.slides[11])))), [
    wrong('one slide for each address', [T('add_slide', [], { count: 3, where: 'end', about: 'references nptel.ac.in, rbi.org.in, ncert.nic.in' })]),
  ], { proposal: { slides: [{ content: { layout: 'title-body', title: 'References', bullets: ['nptel.ac.in', 'rbi.org.in', 'ncert.nic.in'], speakerNotes: '', sources: [] } }] } }),

  // ── look
  S('comparison-as-table', 'layout', 'show slide 6 comparison as a proper table', 3, { tasks: [T('layout', on(6), { layout: 'table' })] }, done(each(onlySlides(6), (a) => say(at(a, 6)!.layoutId, 'table'))), [
    wrong('the slide number dropped', [T('layout', [], { layout: 'table' })]),
    wrong('the layout it already has', [T('layout', on(6), { layout: 'comparison' })]),
  ], { proposal: { slides: [{ slideId: 's5', content: { layout: 'table', title: 'What traders use today', header: ['Paper and spreadsheets', 'Larkspur'], rows: [['Slow', 'Done as you sell'], ['Easy to lose', 'Kept safe']], speakerNotes: '', sources: [] } }] } }),
  S('white-but-ends', 'background', 'all slides background white only, leave first and last as it is', 4, { tasks: [T('background', range(2, 11), { color: '#FFFFFF' })] }, done((a, b) => say(a.slides.map((s, i) => JSON.stringify(s.background) !== JSON.stringify(b.slides[i]!.background)), slides.map((_, i) => i > 0 && i < 11))), [
    wrong('the first and last changed too', [T('background', all, { color: '#FFFFFF' })]),
    wrong('ONLY the first and last changed', [T('background', on(1, 12), { color: '#FFFFFF' })]),
  ], { setup: pitch((d) => { for (const s of d.slides) s.background = { type: 'color', value: '#DBEAFE' } }) }),
  S('red-to-blue', 'element', 'no red anywhere please change whatever is red to blue', 2, { tasks: [obj(all, { by: 'color', color: 'red' }, { op: 'shape_style', fill: BLUE })] }, done(noRedShapes, { notNotes: [/has no object/] }), [
    wrong('a new colour scheme, the red things still red', [T('palette', [], { primary: BLUE })]),
    wrong('only the slide on screen', [obj([], { by: 'color', color: 'red' }, { op: 'shape_style', fill: BLUE })]),
  ], { setup: pitch((d) => { for (const n of [5, 8]) d.slides[n - 1]!.elements.push({ id: `r${n}`, type: 'shape', shape: 'rect', x: 1500, y: 60, width: 200, height: 80, rotation: 0, locked: false, zIndex: 60, opacity: 1, fill: '#DC2626' } as never) }) }),
  S('less-bold', 'element', 'there is too much bold in this deck remove bold from all slides', 5, { tasks: [obj(all, { by: 'all_text' }, { op: 'text_style', bold: false })] }, done((a) => { const b = a.slides.flatMap((s, i) => (textEls(a, i + 1).some((e) => e.paragraphs.some((p) => p.runs.some((r) => r.bold))) ? [i + 1] : [])); return b.length ? `still bold on slide ${b.join(', ')}` : null }), [
    wrong('bold ON', [obj(all, { by: 'all_text' }, { op: 'text_style', bold: true })]),
    wrong('only the slide on screen', [obj([], { by: 'all_text' }, { op: 'text_style', bold: false })]),
  ], { setup: pitch((d) => { for (const n of [2, 6, 11]) for (const e of d.slides[n - 1]!.elements) if (e.type === 'text') for (const p of e.paragraphs) for (const r of p.runs) r.bold = true }) }),
  S('four-points-less', 'element', 'words on slide 6 are too big compared to others reduce it by 4 points', 2, { tasks: [obj(on(6), { by: 'all_text' }, { op: 'font_size', delta: -4 })] }, done(each(onlySlides(6), (a, b) => say(textEls(a, 6).map((e) => e.fontSize), textEls(b, 6).map((e) => e.fontSize - 4)))), [
    wrong('size 4 instead of 4 less', [obj(on(6), { by: 'all_text' }, { op: 'font_size', size: 4 })]),
    wrong('bigger instead of smaller', [obj(on(6), { by: 'all_text' }, { op: 'font_size', delta: 4 })]),
    wrong('fewer words instead of smaller letters', [T('text', on(6), { request: 'reduce it by 4 points', length: 'shorter' })]),
  ]),
  S('half-size-photo', 'element', 'make the photo on slide 3 half of its size', 1, { tasks: [obj(on(3), type('image'), { op: 'resize', scale: 0.5 })] }, done(each(onlySlides(3), (a) => say([image(a, 'ph3')?.width, image(a, 'ph3')?.height], [280, 210]))), [
    wrong('twice the size', [obj(on(3), type('image'), { op: 'resize', scale: 2 })]),
    wrong('50 instead of a half', [obj(on(3), type('image'), { op: 'resize', scale: 50 })]),
  ]),
  S('heads-cut', 'element', 'heads are getting cut in the photo on slide 3 show the full photo', 3, { tasks: [obj(on(3), type('image'), { op: 'picture_style', fit: 'contain' })] }, done(each(onlySlides(3), (a) => say([image(a, 'ph3')?.fit, image(a, 'ph3')?.src], ['contain', 'https://x.test/three.jpg']))), [
    wrong('another photo put in its place', [T('picture', on(3), { source: 'photo', placement: 'beside', subject: 'people faces' })]),
    wrong('cropped tighter', [obj(on(3), type('image'), { op: 'crop', focus: 'top' })]),
  ]),
  S('swap-photos', 'unsupported', 'exchange the photos of slide 2 and slide 3', 1, cannot('exchange two pictures'), done(each(onlySlides(2, 3), (a) => say([image(a, 'ph2')?.src, image(a, 'ph3')?.src], ['https://x.test/three.jpg', 'https://x.test/two.jpg'])), { applied: [/^Exchanged the pictures of slides 2 and 3/] }), [
    wrong('the two SLIDES swapped', [T('move_slide', on(2, 3), { where: 'swap' })]),
    wrong('one photo copied, the other left', [obj(on(2), type('image'), { op: 'copy_object', fromSlide: 3 })]),
  ]),
  S('second-icon', 'icons', 'change the icon of the second step on slide 4 to a phone', 1, { tasks: [T('icons', on(4), { action: 'change', subject: 'phone' })] }, { outcome: 'nothing', notes: [/Select the one to change/], check: onlySlides() }, [
    wrong('a fifth icon added', [T('icons', on(4), { action: 'add', subject: 'phone' })]),
  ], { setup: pitch((d) => { for (const [i, name] of ['sun', 'shopping-bag', 'camera', 'moon'].entries()) d.slides[3]!.elements.push({ id: `ic${i}`, type: 'icon', kind: 'line', name, x: 200 + i * 420, y: 160, width: 72, height: 72, rotation: 0, locked: false, zIndex: 50, opacity: 1, color: 'primary' } as never) }) }),
  S('colours-from-photo', 'palette', 'pick the colours from the photo on slide 3 and use them in whole ppt', 3, { tasks: [T('palette', [], { primary: '#7A4B2A', accent: '#E0A93B' })] }, done((a, b) => (a.theme.colors.primary.toLowerCase() === '#0a7d5a' && a.theme.colors.primary !== b.theme.colors.primary ? null : `primary ${a.theme.colors.primary}`), { notes: [/photo on slide 3/i] }), [
    wrong('the photo replaced', [T('picture', on(3), { source: 'photo', placement: 'beside', subject: 'colourful market' })]),
  ]),
]

// ── ONE ITEM OF A SLIDE (fresh prompts, 2026-12-24: 11 of 24 were wrong or half done, most of them here) ─────────────────────────────────────────────────────────────────────────────────────────
/** the writer's exact changes (capabilities/writing.ts form A) */
const changes = (slide: number, ...list: Record<string, unknown>[]) => ({ slides: [{ slideId: `s${slide - 1}`, changes: list }] })
const content = (d: Presentation, n: number) => at(d, n)!.content as unknown as Record<string, any>
/** the slide reads exactly like this, and no other slide changed */
const reads = (n: number, pick: (c: Record<string, any>) => unknown, want: unknown): Check => each(onlySlides(n), (a) => say(pick(content(a, n)), want))
const people = (c: Record<string, any>) => [c['title'], ...c['people'].map((p: any) => `${p.name}, ${p.role}`)]
const steps = (c: Record<string, any>) => c['steps'].map((x: any) => `${x.label}: ${x.detail}`)
export const ITEMS_LIST: Scenario[] = [
  S('role-and-person', 'text', 'Rosa is now Chief Executive, and add Meera Shah as Head of Design to the team', 7, { tasks: [T('text', on(7), { request: 'Rosa is now Chief Executive, add Meera Shah as Head of Design' })] },
    done(reads(7, people, ['Two founders, one market', 'Rosa Delgado, Chief Executive', 'Kwame Mensah, CTO', 'Meera Shah, Head of Design']), { applied: [/^Changed "CEO" to "Chief Executive" and added "Meera Shah" on slide 7$/] }), [
      wrong('two words tasks for one slide', [T('text', on(7), { request: 'Rosa is now Chief Executive' }, 'Rosa is now Chief Executive'), T('text', on(7), { request: 'add Meera Shah as Head of Design' }, 'add Meera Shah as Head of Design to the team')]),
      wrong('a text box added beside the team', [T('text', on(7), { request: 'Rosa is now Chief Executive' }, 'Rosa is now Chief Executive'), obj(on(7), { by: 'selected' }, { op: 'add_text', text: 'Meera Shah, Head of Design' })]),
    ], { proposal: changes(7, { set: 'people[0].role', to: 'Chief Executive' }, { add: 'people', item: { name: 'Meera Shah', role: 'Head of Design' } }) }),
  S('whole-slide-drops-nobody', 'text', 'add Meera Shah as Head of Design to the team slide', 7, { tasks: [T('text', on(7), { request: 'add Meera Shah as Head of Design' })] },
    // the writer sends the whole slide with a third person and never names the change: refused and said, never cut to two people and called done
    { outcome: 'nothing', check: onlySlides() }, [], { proposal: { slides: [{ slideId: 's6', content: { layout: 'team', title: 'Leadership', people: [{ name: 'Rosa Delgado', role: 'CEO' }, { name: 'Kwame Mensah', role: 'CTO' }, { name: 'Meera Shah', role: 'Head of Design' }], speakerNotes: '', sources: [] } }] } }),
  S('step-three', 'text', 'change step 3 to Scan and say Take a photo of the bill', 4, { tasks: [T('text', on(4), { request: 'step 3 is Scan: Take a photo of the bill' })] },
    done(reads(4, steps, ['Open: Start the day', 'Sell: Take card or cash', 'Scan: Take a photo of the bill', 'Close: See the daily total'])), [
      wrong('two object tasks, one per box', [obj(on(4), { by: 'text', text: 'Snap' }, { op: 'rewrite_text', request: 'change to Scan', text: 'Scan' }), obj(on(4), { by: 'text', text: 'Photograph receipts' }, { op: 'rewrite_text', request: 'change to Take a photo of the bill', text: 'Take a photo of the bill' })]),
    ], { proposal: changes(4, { set: 'steps[2].label', to: 'Scan' }, { set: 'steps[2].detail', to: 'Take a photo of the bill' }) }),
  S('phase-moved', 'text', 'q2 launch should be Public launch, and move beta to q4', 8, { tasks: [T('text', on(8), { request: 'rename Launch to Public launch, move Beta to Q4' })] },
    done(reads(8, (c) => c['phases'].map((p: any) => `${p.label} ${p.heading}`), ['Q2 Public launch', 'Q3 Grow', 'Q4 Beta'])), [
      wrong('beta moved as a box', [obj(on(8), { by: 'text', text: 'Launch' }, { op: 'rewrite_text', request: 'change to Public launch', text: 'Public launch' }), obj(on(8), { by: 'text', text: 'Beta' }, { op: 'move', to: 'right' })]),
    ], { proposal: changes(8, { set: 'phases[1].heading', to: 'Public launch' }, { move: 'phases[0]', to: 2 }, { set: 'phases[0].label', to: 'Q4' }) }),
  S('first-two-numbers', 'text', 'slide 5 only keep the first two numbers', 5, { tasks: [T('text', on(5), { request: 'keep only the first two metrics', totalPoints: 2 })] },
    done(reads(5, (c) => c['metrics'].map((m: any) => m.value), ['1,400', '120'])), [
      wrong('three objects deleted, the card left empty', [obj(on(5), { by: 'text', text: '9 in 10' }, { op: 'delete' })]),
    ], { proposal: changes(5, { remove: 'metrics[2]' }) }),
  S('months-and-takeaway', 'text', 'add months May 260 and June 310 and change the takeaway to say signups grew 2.6 times', 10, { tasks: [T('text', on(10), { request: 'add May 260 and June 310, takeaway: signups grew 2.6 times' })] },
    done(reads(10, (c) => [c['labels'].slice(-2), c['series'][0].values.slice(-3), c['takeaway']], [['May', 'June'], [240, 260, 310], 'Signups grew 2.6 times'])), [
      wrong('a rebuilt chart and a words task', [T('visual', on(10), { make: ['chart'], about: 'May 260, June 310', where: 'update', from: 'message' }, 'add months May 260 and June 310'), T('text', on(10), { request: 'change the takeaway' }, 'change the takeaway to say signups grew 2.6 times')]),
    ], { proposal: changes(10, { add: 'labels', item: 'May' }, { add: 'labels', item: 'June' }, { add: 'series[0].values', item: 260 }, { add: 'series[0].values', item: 310 }, { set: 'takeaway', to: 'Signups grew 2.6 times' }) }),
  S('last-founder', 'text', 'remove Kwame and make Rosa the only founder', 7, { tasks: [T('text', on(7), { request: 'remove Kwame, Rosa is the only founder' })] },
    done(reads(7, people, ['Two founders, one market', 'Rosa Delgado, CEO']), { applied: [/^Removed "Kwame Mensah" on slide 7$/] }), [
      wrong('his name deleted, his card left', [obj(on(7), { by: 'text', text: 'Kwame Mensah' }, { op: 'delete' })]),
    ], { proposal: changes(7, { remove: 'people[1]' }) }),
  S('third-side', 'text', 'compare us with QuickBooks also on slide 6', 6, { tasks: [T('text', on(6), { request: 'compare with QuickBooks also' })] },
    { outcome: 'nothing', notes: [/two sides/], check: onlySlides() }, [], { proposal: { slides: [{ slideId: 's5', cannot: 'a comparison slide has two sides, and both are used' }] } }),
  S('circle-in-the-corner', 'element', 'put a small blue circle in the top right corner of this slide', 5, { tasks: [obj(on(5), { by: 'selected' }, { op: 'add_shape', shape: 'ellipse', at: 'top_right', size: 'small', fill: '#0B3DD0' })] },
    done(each(onlySlides(5), (a, b) => { const e = at(a, 5)!.elements.find((x) => !at(b, 5)!.elements.some((y) => y.id === x.id)); return e && e.x + e.width > 1700 && e.y < 200 ? null : `the circle is at ${e?.x}, ${e?.y}` })), []),
  S('line-under-title', 'element', 'title ke neeche ek line add karo: Free for the first 100 traders', 9, { tasks: [obj(on(9), { by: 'selected' }, { op: 'add_text', text: 'Free for the first 100 traders', at: 'under_title' })] },
    done(each(onlySlides(9), (a, b) => { const s = at(a, 9)!, e = s.elements.find((x) => !at(b, 9)!.elements.some((y) => y.id === x.id)), title = s.elements.find((x) => x.type === 'text' && x.role === 'title')!; return e && e.y > title.y && !s.elements.some((o) => o !== e && o !== title && !o.decorative && o.x < e.x + e.width && e.x < o.x + o.width && o.y < e.y + e.height && e.y < o.y + o.height) ? null : `the line is at ${e?.x}, ${e?.y}` })), []),
  S('sides-swapped', 'text', 'swap the left and right sides of the comparison', 6, { tasks: [T('element', on(6), { elements: [], ops: [] }, 'swap the left and right sides of the comparison')] },
    done(reads(6, (c) => [c['title'], c['left'].heading, ...c['left'].bullets, c['right'].heading, ...c['right'].bullets], ['What traders use today', 'Larkspur', 'Done as you sell', 'Kept safe', 'Paper and spreadsheets', 'Slow', 'Easy to lose']), { applied: [/^Swapped "Paper and spreadsheets" and "Larkspur" on slide 6$/] }), [
      wrong('four boxes pushed over each other', [obj(on(6), { by: 'text', text: 'Paper and spreadsheets' }, { op: 'move', dx: 400, dy: 0 })]),
      wrong('the words written again', [T('text', on(6), { request: 'swap the two sides' })]),
    ]),
  S('one-bar-orange', 'element', 'make the April bar orange', 10, { tasks: [obj(on(10), type('chart'), { op: 'chart_style', seriesColor: { series: 'April', color: 'orange' } })] },
    done(each(onlySlides(10), (a) => { const e = at(a, 10)!.elements.find((x) => x.type === 'chart') as Extract<SlideElement, { type: 'chart' }>; return say([e.highlight, /^#[EF]/i.test(e.colors?.[1] ?? '')], [['Apr'], true]) })), [
      wrong('named as a bar', [obj(on(10), type('chart'), { op: 'chart_style', seriesColor: { series: 'Apr bar', color: '#F97316' } })]),
    ]),
  S('say-instead-of', 'element', 'say small shops instead of market traders everywhere', 2, { tasks: [obj(all, { by: 'all_text' }, { op: 'replace_words', find: 'market traders', with: 'small shops' })] },
    done((a) => { const w = a.slides.map(words).join(' '); return /market traders/i.test(w) ? 'market traders is still there' : /small shops/i.test(w) ? null : 'small shops is nowhere' }), [
      wrong('twelve slides rewritten', [T('text', all, { request: "replace every instance of 'market traders' with 'small shops'" })]),
    ]),
  S('roadmap-to-table', 'layout', 'convert the roadmap into a table', 8, { tasks: [T('layout', on(8), { layout: 'table' })] },
    done(each((a, b) => say(a.slides.length, b.slides.length), onlySlides(8), (a) => { const w = words(at(a, 8)); const lost = ['Q1', 'Beta', 'Fifty traders', 'Q2', 'Launch', 'App stores', 'Q3', 'Grow', 'More markets'].filter((x) => !w.includes(x)); return at(a, 8)!.layoutId !== 'table' ? 'slide 8 is no table' : lost.length ? `lost ${lost.join(', ')}` : null })), [
      wrong('a table made on a new slide', [T('visual', on(8), { make: ['table'], where: 'this_slide', from: 'slides', about: 'the roadmap on slide 8' }, 'convert the roadmap into a table')]),
    ], { proposal: { slides: [{ slideId: 's7', content: { layout: 'table', title: 'The first twelve months', header: ['Quarter', 'Milestone', 'Details'], rows: [['Q1', 'Beta', 'Fifty traders'], ['Q2', 'Launch', 'App stores'], ['Q3', 'Grow', 'More markets']], speakerNotes: '', sources: [] } }] } }),
  S('points-of-one-phase', 'text', 'the grow phase should come with two points: more markets and a trader community', 8, { tasks: [T('text', on(8), { request: 'the grow phase has two points: more markets, a trader community' })] },
    done(reads(8, (c) => c['phases'].map((p: any) => `${p.heading}: ${p.bullets.join(' + ')}`), ['Beta: Fifty traders', 'Launch: App stores', 'Grow: More markets + A trader community'])), [
      wrong('two phases kept instead of three', [T('text', on(8), { request: 'the grow phase should have two points', totalPoints: 2 })]),
    ], { proposal: changes(8, { add: 'phases[2].bullets', item: 'A trader community' }) }),
  S('point-as-typed', 'text', 'is slide mein ek aur point jodo: works offline', 3, { tasks: [T('text', on(3), { request: 'add a point: works offline', addPoints: 1 })] },
    done(bullets(['Snap a receipt and it is filed', 'Card and cash sales in one daily total', 'A tax summary ready at the end of the year', 'Works offline']), { applied: [/^Added "Works offline"/] }), [
      wrong('a text box beside the list', [obj(on(3), { by: 'selected' }, { op: 'add_text', text: 'works offline' })]),
    ]),
  S('name-in-small-letters', 'element', 'change the name rosa delgado to rosa delgado-ruiz', 7, { tasks: [obj(on(7), { by: 'text', text: 'Rosa Delgado' }, { op: 'replace_words', find: 'rosa delgado', with: 'rosa delgado-ruiz' })] },
    done((a) => (words(at(a, 7)).includes('Rosa Delgado-Ruiz') ? null : words(at(a, 7)))), []),
  S('taken-back', 'element', 'compress slide 10 numbers? no wait just show the figures on the bars', 10, { tasks: [obj(on(10), type('chart'), { op: 'chart_style', dataLabels: true })], unsupported: ['compress slide 10 numbers'] },
    { outcome: 'already', notNotes: [/compress/] }, []),
]

// ── FRESH ROUND 3 (2026-12-25, free keys): the plans the real model gave for the prompts that went wrong, each proved here with the cause fixed in code ──────────────────────
const textOn = (d: Presentation, n: number) => textEls(d, n).map((e) => ({ id: e.id, role: e.role, y: e.y, words: e.paragraphs.map((p) => p.runs.map((r) => r.text).join('')).join(' ') }))
const metricOrder = (d: Presentation) => (content(d, 5)['metrics'] as { value: string }[]).map((m) => m.value)
export const FRESH3_LIST: Scenario[] = [
  // the layout stacks its label under the number: the new line goes under that block, never refused for want of room
  S('line-under-number', 'element', 'add a line under 6 hours: about 300 hours a year', 2, { tasks: [obj(on(2), { by: 'text', text: '6 hours' }, { op: 'add_text', text: 'about 300 hours a year', at: 'bottom' })] },
    done(each(onlySlides(2), (a) => { const t = textOn(a, 2), line = t.find((x) => x.words === 'about 300 hours a year'), label = t.find((x) => x.words === 'spent on books every week'); return line && label && line.y > label.y ? null : JSON.stringify(t) })), []),
  // the words under $500K are part of the new words: that label is rewritten, never a second line saying it again
  S('words-under-number-extend', 'element', "write 'to reach launch and first hires' under $500K", 9, { tasks: [obj(on(9), { by: 'text', text: '$500K' }, { op: 'add_text', text: 'to reach launch and first hires', at: 'bottom' })] },
    done(each(onlySlides(9), (a, b) => { const t = textOn(a, 9); return t.length === textOn(b, 9).length && t.some((x) => x.words === 'to reach launch and first hires') && !t.some((x) => x.words === 'to reach launch') ? null : JSON.stringify(t) }), { applied: [/^Changed "to reach launch" to "to reach launch and first hires"/] }), []),
  // the number takes the figure; "weekly testers" is what its label already says
  S('figure-not-words', 'element', 'change 120 to 135 weekly testers', 5, { tasks: [T('element', on(5), { elements: [{ by: 'text', text: '120' }], ops: [{ op: 'rewrite_text', request: 'change 120 to 135 weekly testers', text: '135 weekly testers' }] })] },
    done(each(onlySlides(5), (a) => { const t = textOn(a, 5).map((x) => x.words); return t.includes('135') && t.includes('Weekly active testers') && !t.some((x) => /135 weekly/i.test(x)) ? null : JSON.stringify(t) })), []),
  // the slide's own list, last first: by code, never a table operation on number cards nor one card moved twice
  S('metrics-reversed', 'text', 'put the metrics in reverse order', 5, { tasks: [T('element', on(5), { elements: [{ by: 'text', text: '1,400' }, { by: 'text', text: '120' }, { by: 'text', text: '9 in 10' }], ops: [{ op: 'table_row_move', row: '9 in 10', to: 'start', of: '1,400' }] })] },
    done(each(onlySlides(5), (a) => say(metricOrder(a), ['9 in 10', '120', '1,400']))), [
      wrong('as content moves, one card moved twice from its old place', [T('text', on(5), { request: 'reorder the metrics in reverse order' })]),
    ], { proposal: changes(5, { move: 'metrics[2]', to: 0 }, { move: 'metrics[2]', to: 1 }) }),
  // a phase planned for another quarter: its label changes and the phases stay in time order; to a quarter another phase has, the two plans change places (round 2, 2026-12-25)
  S('phase-to-later-quarter', 'text', 'the launch moves to Q4', 8, { tasks: [T('element', on(8), { elements: [{ by: 'text', text: 'Launch' }], ops: [{ op: 'replace_words', find: 'Launch', with: 'Q4 Launch' }] })] },
    done(reads(8, (c) => c['phases'].map((p: any) => `${p.label} ${p.heading}: ${p.bullets.join(', ')}`), ['Q1 Beta: Fifty traders', 'Q3 Grow: More markets', 'Q4 Launch: App stores'])), []),
  S('phase-to-taken-quarter', 'text', 'the launch moves to Q3', 8, { tasks: [T('text', on(8), { request: 'the launch moves to Q3' })] },
    done(reads(8, (c) => c['phases'].map((p: any) => `${p.label} ${p.heading}`), ['Q1 Beta', 'Q2 Grow', 'Q3 Launch'])), []),
  // a third side for a two-sided comparison: said plainly with the way that works, never "which object do you mean?"
  S('comparison-third-side', 'element', 'give the comparison a third column for apps', 6, { tasks: [obj(on(6), { by: 'selected' }, { op: 'add_shape', shape: 'rect' })] },
    { outcome: 'nothing', notes: [/two sides/, /turn this slide into a table/], noWriting: true, check: onlySlides() }, []),
  // a point for a side named by its heading, on the slide on screen: never the slide about that word (round 5, 2026-12-25)
  S('point-to-named-side', 'text', 'add a point to the Larkspur side: Works offline', 6, { tasks: [T('text', on(3), { request: "add 'Works offline' to the Larkspur side list" })] },
    done(reads(6, (c) => [c['left'].bullets, c['right'].bullets], [['Slow', 'Easy to lose'], ['Done as you sell', 'Kept safe', 'Works offline']])), []),
  // one step before another, on the slide on screen: never "the slide called Close" (round 4, 2026-12-25)
  S('step-before-step', 'text', 'put Close before Snap', 4, { tasks: [T('move_slide', [{ by: 'title', text: 'Close' }], { where: 'after', after: { by: 'title', text: 'Snap' } })] },
    done(reads(4, steps, ['Open: Start the day', 'Sell: Take card or cash', 'Close: See the daily total', 'Snap: Photograph receipts'])), []),
  // the plans of two quarters exchanged, the quarters in order: said as one swap, so the check reads it right (round 4: it was four word changes, and the check called it wrong)
  S('quarters-swapped-said', 'text', 'swap Q1 and Q2', 8, { tasks: [T('element', on(8), {})] },
    done(reads(8, (c) => c['phases'].map((p: any) => `${p.label} ${p.heading}`), ['Q1 Launch', 'Q2 Beta', 'Q3 Grow']), { applied: [/^Swapped what is under "Q1" and "Q2" \("Beta" is now under "Q2"/] }), []),
  // a chart's series renamed, its figures kept: the model set a FIGURE instead and the answer said the chart had no item "Signups" (round 6, 2026-12-25)
  S('chart-series-renamed', 'element', 'rename the Signups series to New traders', 1, { tasks: [obj(on(10), type('chart'), { op: 'chart_value', label: 'Signups', value: 0, series: 'New traders' })] },
    done(each(onlySlides(10), (a) => { const ch = at(a, 10)!.elements.find((e) => e.type === 'chart'); return ch?.type === 'chart' && ch.series[0]?.name === 'New traders' && ch.series[0].values.join() === '120,150,210,240' ? null : 'the series is not renamed with its figures kept' })), []),
  S('chart-item-renamed', 'element', 'call the Apr bar April', 10, { tasks: [T('element', on(10), {})] },
    done(each(onlySlides(10), (a) => { const ch = at(a, 10)!.elements.find((e) => e.type === 'chart'); return ch?.type === 'chart' && ch.labels.join() === 'Jan,Feb,Mar,April' ? null : 'the bar is not renamed' })), []),
  // "photos" are pictures: a plan that took every SHAPE turned an accent line and the two name cards into circles on a slide with no photo (round 7, 2026-12-25)
  S('photos-are-pictures', 'element', "make the founders' photos round", 7, { tasks: [obj(on(7), type('shape'), { op: 'shape_kind', to: 'ellipse', equalSides: true })] },
    { outcome: 'nothing', notes: [/picture|photo/i], check: onlySlides() }, []),
  // a plural kind ("the step headings"): all of them, never the three the plan happened to list (round 7, 2026-12-25: "Close" was left)
  S('step-headings-all', 'element', 'make the step headings centred', 4, { tasks: [T('element', on(4), { elements: [{ by: 'text', text: 'Open' }, { by: 'text', text: 'Sell' }, { by: 'text', text: 'Snap' }], ops: [{ op: 'text_style', align: 'center' }] })] },
    done(each(onlySlides(4), (a) => { const hs = textEls(a, 4).filter((e) => e.role === 'heading'); return hs.length === 4 && hs.every((e) => e.align === 'center' || e.paragraphs.every((p) => (p as { align?: string }).align === 'center')) ? null : 'not every step heading is centred' })), []),
  // a slide already in the place asked for: said WHERE it is, so the check does not doubt it (round 7: "already there" was taken as not done)
  S('team-already-before-roadmap', 'move_slide', 'put the team slide before the roadmap', 1, { tasks: [T('move_slide', [{ by: 'title', text: 'Two founders, one market' }], { where: 'after', after: { by: 'title', text: 'The first twelve months' } })] },
    { outcome: 'already', notes: [/already right before slide 8/], check: onlySlides() }, []),
  // the object whose words ARE "Larkspur" (the comparison heading), not the four titles that contain the word
  S('exact-words-object', 'element', 'make the Larkspur heading green', 6, { tasks: [T('element', all, { elements: [{ by: 'text', text: 'Larkspur' }], ops: [{ op: 'text_style', color: '#008000' }] })] },
    done(each(onlySlides(6), (a) => { const h = textEls(a, 6).find((e) => e.paragraphs.map((p) => p.runs.map((r) => r.text).join('')).join('') === 'Larkspur'); return h && (h.color.toUpperCase() === '#008000' || h.paragraphs.every((p) => p.runs.every((r) => (r.color ?? '').toUpperCase() === '#008000'))) ? null : 'the heading is not green' })), []),
  // steps named in one word: each icon from what its step says, four different ones, and the numbers giving way said (round 8: four ticks, numbers gone unsaid)
  S('step-icons-by-meaning', 'icons', 'add an icon to each step', 4, { tasks: [T('icons', on(4), { action: 'each' })] },
    { outcome: 'done', notes: [/where its point's number was/], check: each(onlySlides(4), (a) => { const names = (a.slides[3]!.content?.icons?.items ?? []).map((x) => x?.name); return names.length === 4 && new Set(names).size === 4 && !names.includes('circle-check') ? null : `icons ${names.join(', ')}` }) }, []),
]
