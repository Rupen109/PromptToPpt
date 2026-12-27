import type { Presentation } from '@prompttoppt/validation'
import { describe, expect, it } from 'vitest'
import { oneWriter, theRestIsTheDeck, titleWordIsTheTitle } from './pipeline.ts'
import { APP_REQUESTS, appRequest, appRequests } from './app-requests.ts'
import { unsupportedLabels } from './not-supported.ts'
import { aboutMyChanges } from './deck-question.ts'
import { heldToTheWords, slidesSaid, takenBack } from './said.ts'
import { namedColour } from './resolve.ts'
import type { Task } from './understand.ts'

/**
 * The word readers (said.ts) and the requests the app answers elsewhere (app-requests.ts), on ORDINARY messages: a reader that takes a message it does not understand is worse than none. What they do when
 * they should act is proved on real decks by the scenarios (apps/editor/tests/assist-scenarios.test.ts, ids n9-…).
 */
const table = { id: 't', type: 'table', header: ['Plan', 'Price'], rows: [['Basic', '10'], ['Pro', '25']] }
const doc = { slides: Array.from({ length: 10 }, (_, i) => ({ id: `s${i + 1}`, locked: false, elements: i === 5 ? [table] : [] })) } as unknown as Presentation
const task = (family: string, targets: unknown[] = [], values: Record<string, unknown> = {}) => ({ family, targets, values }) as unknown as Task
const at = (n: number) => ({ by: 'number', n })
const read = (t: string, tasks: Task[], current = 2) => heldToTheWords({ tasks, unsupported: [] as string[] }, t, { doc, current, selected: 0, attached: 0 }).tasks

describe('which slides a message means', () => {
  const said = (t: string) => slidesSaid(t, 10).map((m) => [m.as, ...m.n])
  it.each([
    ['make slide 3 and 5 darker', [['target', 3, 5]]],
    ['slides 4 to 6 shorter', [['target', 4, 5, 6]]],
    ['put slide 2 before slide 5', [['target', 2], ['before', 5]]],
    ['slide 7 ko slide 5 se pehle le jao', [['target', 7], ['before', 5]]],
    ['make slide 3 2 columns', [['target', 3]]],
    ['change the title to "Slide 3 recap"', []],
    ['the first and last slide', [['target', 1, 10]]],
  ])('%s', (t, want) => expect(said(t)).toEqual(want))
})

describe('a plan the words do not contradict stays as it is', () => {
  it.each<[string, Task[]]>([
    ['change the title to "Slide 3 recap"', [task('element', [at(2)])]],
    ['this slide says the same as slide 5, rewrite it', [task('text', [at(2)])]],
    ['this slide and slide 5 say the same, rewrite this slide', [task('text', [at(2)])]],
    ['make all slides light, keep only slide 3 dark', [task('slide_mode', [{ by: 'all' }])]],
    ['remove all animations, keep only slide 1', [task('motion', [{ by: 'all' }])]],
    ['use the deck colours on the chart', [task('element', [at(2)])]],
    ['remove the note at the bottom of slide 4', [task('element', [at(4)])]],
    ['remove the notes about pricing on slide 4', [task('element', [at(4)])]],
    ['cut the first point down a bit', [task('text', [at(2)])]],
    ['remove the words at the bottom', [task('element', [at(2)])]],
    ['add a slide about pricing and another about the team', [task('add_slide', [], { count: 2, where: 'end' })]],
    ['make the pro plan bold and 10% bigger on slide 6', [task('element', [at(6)], { ops: [{ op: 'text_style', bold: true }] })]],
    ['rewrite slide 5 using the numbers from slide 6', [task('text', [at(5)])]],
    ['make the total row bold on slide 6', [task('element', [at(6)], { ops: [{ op: 'table_style', bold: true }] })]],
    ['swap slide 2 and 3', [task('move_slide', [at(2)], { where: 'after', after: at(3) })]],
  ])('%s', (t, tasks) => expect(read(t, tasks)).toEqual(tasks))
})

describe('a plan that lost what the words say is put right', () => {
  it('the slide named, not the one on screen', () => expect(read('make slide 4 shorter', [task('text', [])])[0]!.targets).toEqual([at(4)]))
  it('the slides to leave out', () => expect(read('make all titles blue except slide 1 and 10', [task('element', [{ by: 'all' }])])[0]!.targets).toEqual([2, 3, 4, 5, 6, 7, 8, 9].map(at)))
  it('a price change is an operation on the column, never typed figures', () => expect(read('increase all prices by 10% on slide 6', [task('text', [at(6)])])[0]!.values).toMatchObject({ ops: [{ op: 'table_math', column: 'Price', percent: 10 }] }))
  it('several changes: the numbers stay with the plan', () => {
    const tasks = [task('text', [at(3)]), task('remove_slide', [at(5)])]
    expect(read('make slide 3 shorter and delete slide 5', tasks)).toEqual(tasks)
  })
})

describe('one request the model split into pieces is one task again; a separate request stays', () => {
  const add = (about: string, more: Record<string, unknown> = {}) => task('add_slide', [], { count: 1, where: 'end', about, ...more })
  const ph = (t: Task, phrase: string) => ({ ...t, phrase }) as Task
  it('three slides of one list are written together', () => expect(read('make 3 slides at the end: pricing, team, contact', [add('pricing'), add('team'), add('contact')])).toMatchObject([{ family: 'add_slide', values: { count: 3, about: 'pricing; team; contact' } }]))
  it('slides with layouts of their own, or in different places, stay apart', () => {
    const own = [add('agenda', { layout: 'agenda' }), add('thank you', { layout: 'thank-you' })], places = [add('pricing'), add('team', { where: 'after', after: at(2) })]
    expect(read('add an agenda and a thank you slide', own)).toEqual(own)
    expect(read('add a slide on pricing at the end and one on the team after slide 2', places)).toHaveLength(2)
  })
  it('a reversed order planned as moves', () => expect(read('reverse the order of slides 2 to 4', [task('move_slide', [at(4)], { where: 'after', after: at(1) }), task('move_slide', [at(2)], { where: 'after', after: at(4) })])).toMatchObject([{ family: 'move_slide', targets: [2, 3, 4].map(at), values: { where: 'reverse' } }]))
  it('two photos exchanged, and the other change of the message is kept', () => {
    const out = read('swap the pictures of slide 2 and 3 and make slide 5 shorter', [ph(task('picture', [at(2)]), 'swap the pictures'), ph(task('picture', [at(3)]), 'swap the pictures'), ph(task('text', [at(5)]), 'make slide 5 shorter')])
    expect(out.map((x) => x.family)).toEqual(['picture', 'text'])
    expect(out[0]!.values).toEqual({ exchange: true })
  })
  it('copies for things that are not named: copied, and nothing is made up for them', () => {
    const out = heldToTheWords({ tasks: [task('duplicate_slide', [at(4)]), task('text', [{ by: 'added_by_task', task: 0 }], { request: 'update for each region' })], unsupported: [] as string[], say: [] as string[] }, 'make 4 copies of slide 4, one per region', { doc, current: 2, selected: 0, attached: 0 })
    expect(out.tasks).toMatchObject([{ family: 'duplicate_slide', values: { count: 4 } }])
    expect(out.say?.[0]).toMatch(/region/)
  })
  it('a slide that is not there is never made by adding slides; a new slide asked for is', () => {
    expect(read('put a photo of a shop on slide 14', [add('shop', { count: 4 }), task('picture', [{ by: 'last', count: 1 }])])).toMatchObject([{ family: 'picture', targets: [at(14)] }])
    const both = [add('shop'), task('picture', [{ by: 'last', count: 1 }])]
    expect(read('add a new slide 11 with a photo of a shop', both)).toHaveLength(2)
  })
})

describe('requests the app answers elsewhere', () => {
  it.each([
    'add a point about password policy to slide 3', 'make the text about strong passwords bold', 'add that prices are updated daily', 'mention that our data refreshes every hour',
    'on slide number 5 add a row with the total', 'the link on slide 5 stopped working, change it to example.com', 'slides 4 and 6 repeat the same points, fix it', 'make the continuous improvement slide shorter',
    'change the feedback loop slide title to Loop 2', 'make the chart start from 2020', 'compress the text in this deck', 'change 50 MB to 100 MB in this deck', 'add notes on slide 3 from the pdf i attached',
    'make a new deck design', 'i need the logo as an image on slide 3, add it', 'our shared values slide should stop using red', 'repeat the logo on all slides', 'write a slide on how to print notes',
    'reply rate went up, add that to the comments slide', 'the company template looks boring, pick another', 'duplicate the whole presentation title on slide 2', 'bring the title back to the left',
  ])('is about the slides: %s', (t) => expect(appRequest(t)?.id).toBeUndefined())
  it.each([
    ['can i lock this file with a password', 'password'], ['print handouts with my notes under each slide', 'notes_pdf'], ['please disable the share link i sent', 'stop_link'],
    ['open this in canva', 'other_app'], ['slideshow should run in a loop at our stall', 'loop'], ['this ppt is too heavy to email', 'file_size'], ['restore the version from last week', 'older_version'],
    ['number the slides like 1/10', 'page_of_total'], ['start the y axis at zero', 'axis_start'],
    ['clone the whole deck for another client', 'copy_deck'], ['show the live stock price on slide 2', 'live_data'],
  ])('in other words: %s', (t, id) => expect(appRequest(t)?.id).toBe(id))
  it('the other parts of the message are kept', () => {
    const plan = { tasks: [{ ...task('text', [at(3)]), phrase: 'make slide 3 shorter' }, { ...task('lock_slide', [{ by: 'all' }]), phrase: 'put a password on this ppt' }] as Task[], unsupported: [] as string[] }
    const out = appRequests(plan, 'make slide 3 shorter and put a password on this ppt', { slides: [3], current: 1 })
    expect(out.tasks.map((x) => x.family)).toEqual(['text', 'workflow'])
    expect(out.unsupported).toEqual(['password'])
  })
  it('a row the MODEL named gets the same answer and button, in words no rule knows, and its other tasks stay', () => {
    const plan = { tasks: [{ ...task('text', [at(3)]), phrase: 'make slide 3 shorter' }] as Task[], unsupported: ['password'] }
    const out = appRequests(plan, 'make slide 3 shorter, and I need a pin so nobody else can open the file', { slides: [3], current: 1 })
    expect(out.tasks.map((x) => x.family)).toEqual(['text', 'workflow'])
    expect(out.unsupported).toEqual(['password'])
  })
  it('a row that CAN be had is information, never a refusal', () => {
    const out = appRequests({ tasks: [] as Task[], unsupported: ['presenter_view'], say: undefined as string[] | undefined }, 'can only I read what I wrote?', { slides: [], current: 1 })
    expect(out.unsupported).toEqual([])
    expect(out.say).toHaveLength(1)
  })
  it('any language: the model names it', () => expect(appRequests({ tasks: [] as Task[], unsupported: ['loop'] }, 'प्रेजेंटेशन अपने आप दोबारा शुरू हो', { slides: [], current: 1 }).tasks).toHaveLength(1))
  it('every row is told to the model in one of the two steps', () => { for (const r of APP_REQUESTS) expect(unsupportedLabels('deck') + unsupportedLabels('all')).toContain(`${r.id} = `) })
})

describe('one writer for the words of a slide ("make the title on slide 8 shorter and bold", 2026-12-24)', () => {
  const words = (values: Record<string, unknown>) => ({ family: 'text', targets: [{ by: 'number', n: 8 }], values }) as unknown as Task
  const object = (n: number, ...ops: Record<string, unknown>[]) => ({ family: 'element', targets: [{ by: 'number', n }], values: { elements: [{ by: 'role', role: 'title' }], ops } }) as unknown as Task
  const rewrite = { op: 'rewrite_text', request: 'shorter' }, bold = { op: 'text_style', bold: true }
  const ops = (x: Task[]) => x.map((t) => (t.values as { ops?: { op: string }[] }).ops?.map((o) => o.op) ?? t.family)
  it('the second writing goes, the style stays', () => expect(ops(oneWriter({ tasks: [words({ request: 'shorten title' }), object(8, rewrite, bold)] }).tasks)).toEqual(['text', ['text_style']]))
  it('a task that was only the second writing goes', () => expect(ops(oneWriter({ tasks: [words({ request: 'shorten title' }), object(8, rewrite)] }).tasks)).toEqual(['text']))
  it('words the person typed, another slide, and speaker notes are not a second writing', () => {
    expect(ops(oneWriter({ tasks: [words({ request: 'simpler' }), object(8, { ...rewrite, text: 'Hello' })] }).tasks)).toEqual(['text', ['rewrite_text']])
    expect(ops(oneWriter({ tasks: [words({ request: 'simpler' }), object(3, rewrite)] }).tasks)).toEqual(['text', ['rewrite_text']])
    expect(ops(oneWriter({ tasks: [words({ request: 'notes', notesOnly: true }), object(8, rewrite)] }).tasks)).toEqual(['text', ['rewrite_text']])
  })
})

describe('the rest of the deck, and "the heading" (fresh prompts with the real model, 2026-12-24)', () => {
  const t = (family: string, targets: unknown[], values: Record<string, unknown>) => ({ family, targets, values }) as unknown as Task
  const dark6 = t('background', [{ by: 'number', n: 6 }], { color: '#333333' }), restLight = t('slide_mode', [{ by: 'all' }], { mode: 'light' })
  it('"slide 6 dark, keep the rest light" on a light deck changes slide 6 only', () => expect(theRestIsTheDeck({ tasks: [dark6, restLight] }, 'light').tasks).toEqual([dark6]))
  it('on a dark deck the rest becoming light is the deck\'s mode', () => expect(theRestIsTheDeck({ tasks: [dark6, restLight] }, 'dark').tasks).toEqual([dark6, expect.objectContaining({ family: 'palette', values: { mode: 'light' } })]))
  it('a mode for named slides stays theirs', () => { const plan = { tasks: [t('slide_mode', [{ by: 'number', n: 4 }], { mode: 'dark' })] }; expect(theRestIsTheDeck(plan, 'light')).toBe(plan) })
  it('"the heading on slide 5" is the slide\'s title; "the headings" are the small ones', () => {
    const head = { tasks: [t('element', [{ by: 'number', n: 5 }], { elements: [{ by: 'role', role: 'heading' }], ops: [] })] }
    expect(titleWordIsTheTitle(head, 'make the heading on slide 5 blue').tasks[0]!.values).toMatchObject({ elements: [{ role: 'title' }] })
    expect(titleWordIsTheTitle(head, 'make the headings on slide 5 blue')).toBe(head)
  })
})

describe('an item of a slide, and what only looks like one', () => {
  const people = { layout: 'team', title: 'Team', people: [{ name: 'Rosa Delgado', role: 'CEO' }, { name: 'Kwame Mensah', role: 'CTO' }] }
  const teamDeck = { slides: [{ id: 's1', layoutId: 'team', content: people, locked: false, elements: [] }, { id: 's2', layoutId: 'team', content: people, manual: true, locked: false, elements: [] }] } as unknown as Presentation
  const plan = (t: string, tasks: Task[], selected = 0) => heldToTheWords({ tasks, unsupported: ['music'] as string[] }, t, { doc: teamDeck, current: 1, selected, attached: 0 })
  const del = (n = 1) => task('element', [at(n)], { elements: [{ by: 'text', text: 'Kwame Mensah' }], ops: [{ op: 'delete' }] })
  it('a person removed is a change of the slide, and a part that cannot be done is still said', () => expect(plan('remove Kwame', [del()])).toMatchObject({ unsupported: ['music'], tasks: [{ family: 'text', targets: [at(1)], values: { request: 'remove Kwame' } }] }))
  it.each<[string, Task[], number?]>([
    ["remove Kwame's photo", [task('element', [at(1)], { ops: [{ op: 'delete' }] })]],
    ['make Kwame bold', [task('element', [at(1)], { ops: [{ op: 'text_style', bold: true }] })]],
    ['move Kwame to the left', [task('element', [at(1)], { ops: [{ op: 'move', to: 'left' }] })]],
    ['remove Kwame', [del()], 1], // (selected: that object)
    ['remove Kwame on slide 2', [del(2)]], // (arranged by hand: its boxes are all there is)
    ['delete the line at the bottom', [task('element', [at(1)], { ops: [{ op: 'delete' }] })]],
  ])('%s: the plan stays', (t, tasks, selected) => expect(plan(t, tasks, selected).tasks).toEqual(tasks))
  it('two words tasks for one slide are written together; for two slides, apart', () => {
    const a = task('text', [at(1)], { request: 'shorter title' }), b = task('text', [at(1)], { request: 'warmer tone' }), c = task('text', [at(2)], { request: 'warmer tone' })
    expect(plan('shorter title and warmer tone', [a, b]).tasks).toEqual([task('text', [at(1)], { request: 'shorter title; warmer tone' })])
    expect(plan('x', [a, c]).tasks).toEqual([a, c])
    expect((a.values as { request: string }).request).toBe('shorter title') // (the plan given is not changed)
  })
})

describe('what was taken back, and what the assistant did', () => {
  it.each([
    ['compress slide 10 numbers', 'round and compress slide 10 numbers? no wait just hide the axis', true],
    ['hide the axis', 'round and compress slide 10 numbers? no wait just hide the axis', false],
    ['add music', 'add music and make slide 3 shorter', false],
    ['add music', 'make it red, no wait, blue, and add music', false],
  ])('%s, of "%s"', (part, t, want) => expect(takenBack(part, t)).toBe(want))
  it('"why did you change my slide?" with no change made is answered with that fact, never a made-up reason', () => {
    expect(aboutMyChanges('why did you change my slide?', 0)).toMatch(/not changed anything/)
    expect(aboutMyChanges('what did you do to slide 3?', 0)).toMatch(/not changed anything/)
    expect(aboutMyChanges('why did you change my slide?', 1)).toBeNull()
    for (const t of ['what can you change?', 'which slide has the most text?', 'how do you add a chart?']) expect(aboutMyChanges(t, 0)).toBeNull()
  })
})

describe('found on unseen prompts, 2026-12-24', () => {
  const words = (id: string, ...lines: string[]) => ({ id, type: 'text', role: 'body', paragraphs: lines.map((text) => ({ runs: [{ text }] })) })
  const deck = { slides: [
    { id: 'a', layoutId: 'metrics', locked: false, content: { layout: 'metrics' }, elements: [words('m', '9 in 10')] },
    { id: 'b', layoutId: 'roadmap', locked: false, content: { layout: 'roadmap', phases: [{ label: 'Q1', heading: 'Beta' }, { label: 'Q2', heading: 'Launch' }, { label: 'Q3', heading: 'Grow' }] }, elements: [] },
    { id: 'c', layoutId: 'team', locked: false, content: { layout: 'team', people: [{ name: 'Rosa Delgado', role: 'CEO' }, { name: 'Kwame Mensah', role: 'CTO' }] }, elements: [] },
    { id: 'd', layoutId: 'chart', locked: false, content: { layout: 'chart' }, elements: [{ id: 'ch', type: 'chart', labels: ['Jan', 'Feb'], series: [{ name: 'S', values: [120, 150] }] }, words('t', 'It was 120 in January')] },
  ] } as unknown as Presentation
  const say = (t: string, x: Task, current = 1) => heldToTheWords({ tasks: [x], unsupported: [] as string[] }, t, { doc: deck, current, selected: 0, attached: 0, titled: (w) => (/roadmap/.test(w) ? [2] : []) }).tasks[0]!
  it('two items named change places; a quarter stays where it is', () => {
    const el = task('element', [{ by: 'title', text: 'roadmap' }], { elements: [], ops: [] })
    expect(say('swap q2 and q3 on the roadmap', el)).toMatchObject({ family: 'text', targets: [at(2)], values: { exact: [{ do: 'swap', path: 'phases[1]', with: 'phases[2]', keep: 'label' }] } })
    expect(say('swap launch and grow', task('element', [at(2)]))).toMatchObject({ values: { exact: [{ path: 'phases[1]', with: 'phases[2]' }] } })
    const team = say('switch rosa and kwame', task('element', [at(3)]))
    expect(team.values).toMatchObject({ exact: [{ path: 'people[0]', with: 'people[1]' }] })
    for (const t of ['swap slides 2 and 3', 'swap the colours and the fonts', 'swap rosa and meera', 'swap beta and beta']) expect(say(t, task('element', [at(2)]))).toMatchObject({ family: 'element' })
  })
  it('a figure written on a slide is exchanged as typed; the figures of a chart are left to the data rules', () => {
    expect(say('change 9 in 10 to 87%', task('element', [at(4)], { ops: [{ op: 'chart_value', label: '9', value: 87 }] }))).toMatchObject({ targets: [at(1)], values: { ops: [{ op: 'replace_words', find: '9 in 10', with: '87%' }] } })
    for (const t of ['change 120 to 130', 'change slide 9 to 10', 'change 8 in 10 to 87%', 'change 9 in 10 to 3 points']) expect((say(t, task('text', [at(4)], { request: t }))).family).toBe('text')
  })
  it('a slide named by its title is converted itself, not joined by a new one', () => {
    expect(say('convert the roadmap into a table', task('visual', [{ by: 'title', text: 'roadmap' }], { make: ['table'], from: 'slides' }))).toMatchObject({ family: 'layout', targets: [at(2)], values: { layout: 'table' } })
  })
  it('the heading of a slide is its title, never the first card the plan picked; a card named by its words stays the card', () => {
    const cards = { slides: [{ id: 'x', layoutId: 'comparison', locked: false, content: {}, elements: [{ ...words('t', 'What traders use today'), role: 'title' }, { ...words('h', 'Paper and spreadsheets'), role: 'heading' }] }] } as unknown as Presentation
    const aim = (t: string) => heldToTheWords({ tasks: [task('element', [at(1)], { elements: [{ by: 'text', text: 'Paper and spreadsheets' }], ops: [{ op: 'rewrite_text', text: 'Why traders switch' }] })], unsupported: [] as string[] }, t, { doc: cards, current: 1, selected: 0, attached: 0 }).tasks[0]!.values as { elements: unknown[] }
    expect(aim('the heading on slide 1 should be: Why traders switch').elements).toEqual([{ by: 'role', role: 'title' }])
    for (const t of ['change the heading paper and spreadsheets to Why traders switch', 'the heading of the left card should be Why traders switch', 'the first box should say Why traders switch']) expect(aim(t).elements).toEqual([{ by: 'text', text: 'Paper and spreadsheets' }])
  })
  it('words typed for the slide reach the writer whole, whatever the plan made of them', () => {
    const ask = (t: string, request: string) => (say(t, task('text', [at(3)], { request })).values as { request: string }).request
    expect(ask('add a founder: Lena Ortiz, head of design', 'add Lena Ortiz as a founder')).toBe('add a founder: Lena Ortiz, head of design')
    expect(ask('make the team slide shorter', 'shorten the words')).toBe('shorten the words')
  })
  it('sixth list: a point cut to five words is written shorter, not taken out; a point cut out still goes', () => {
    const list = { slides: [{ id: 'l', layoutId: 'title-body', locked: false, content: { layout: 'title-body', bullets: ['a', 'b', 'c'] }, elements: [] }] } as unknown as Presentation
    const v = (t: string) => heldToTheWords({ tasks: [task('element', [at(1)], { elements: [], ops: [{ op: 'rewrite_text' }] })], unsupported: [] as string[] }, t, { doc: list, current: 1, selected: 0, attached: 0 }).tasks[0]! as { family: string; values: { points?: unknown; request?: string } }
    expect(v('the last bullet is too long, cut it to five words')).toMatchObject({ family: 'text', values: { request: 'the last bullet is too long, cut it to five words' } })
    expect(v('the last bullet is too long, cut it to five words').values.points).toBeUndefined()
    expect(v('cut the last bullet').values.points).toEqual({ do: 'remove', at: [-1] })
  })
  it('sixth list: an item is moved, not a slide nobody named; a slide named is still the slide', () => {
    const nums = { slides: [{ id: 'm', layoutId: 'metrics', locked: false, content: { layout: 'metrics', metrics: [{ value: '1,400', label: 'Traders on the waitlist' }, { value: '120', label: 'Weekly testers' }] }, elements: [] }, { id: 'n', layoutId: 'big-number', locked: false, content: { layout: 'big-number' }, elements: [] }] } as unknown as Presentation
    const v = (t: string) => heldToTheWords({ tasks: [task('move_slide', [at(2)], { where: 'end' })], unsupported: [] as string[] }, t, { doc: nums, current: 1, selected: 0, attached: 0 }).tasks[0]!
    expect(v('move the waitlist number to the end')).toMatchObject({ family: 'text', targets: [at(1)] })
    for (const t of ['move the waitlist slide to the end', 'move the funding number to the end']) expect(v(t).family).toBe('move_slide')
  })
  it('sixth list: what is to stay is no change; a shade is that shade', () => {
    const two = heldToTheWords({ tasks: [{ ...task('element', [{ by: 'all' }], { elements: [{ by: 'role', role: 'title' }], ops: [{ op: 'text_style', color: '#0B3DD0' }] }), phrase: 'titles in dark blue' }, { ...task('element', [{ by: 'all' }], { elements: [{ by: 'all_text' }], ops: [{ op: 'text_style', color: 'text' }] }), phrase: 'everything else stays black' }] as Task[], unsupported: [] as string[] }, 'titles in dark blue, everything else stays black', { doc: deck, current: 1, selected: 0, attached: 0 }).tasks
    expect(two).toHaveLength(1)
    expect(two[0]!.values).toMatchObject({ ops: [{ op: 'text_style', color: namedColour('dark blue') }] })
  })
  it('sixth list: the months a chart shows, and every number drawn on the steps', () => {
    const d = { slides: [{ id: 'c', layoutId: 'chart', locked: false, content: { layout: 'chart', labels: ['Jan', 'Feb', 'Mar', 'Apr'], series: [{ name: 'S', values: [1, 2, 3, 4] }] }, elements: [{ id: 'e', type: 'chart', labels: ['Jan', 'Feb', 'Mar', 'Apr'], series: [{ name: 'S', values: [1, 2, 3, 4] }] }] }, { id: 'p', layoutId: 'process', locked: false, content: { layout: 'process', steps: [] }, elements: [words('1', '01'), words('2', '02'), words('3', '03')] }] } as unknown as Presentation
    const v = (t: string, n: number) => heldToTheWords({ tasks: [task('element', [at(n)], { elements: [], ops: [] })], unsupported: [] as string[] }, t, { doc: d, current: n, selected: 0, attached: 0 }).tasks[0]!.values as { exact?: { path: string }[]; elements?: unknown[] }
    expect(v('the chart should start from february', 1).exact?.map((x) => x.path)).toEqual(['labels[0]', 'series[0].values[0]'])
    expect(v('only show feb to mar', 1).exact?.map((x) => x.path)).toEqual(['labels[0]', 'series[0].values[0]', 'labels[3]', 'series[0].values[3]'])
    for (const t of ['the chart should start at zero', 'the chart should start from june', 'make the feb bar orange']) expect(v(t, 1).exact, t).toBeUndefined()
    expect(v('remove the numbers 01 02 03 from the steps', 2).elements).toHaveLength(3)
  })
  it('seventh list: picture and words trade sides; the words are not aligned', () => {
    const d = { slides: [{ id: 'x', layoutId: 'split-image-text', manual: true, locked: false, content: {}, elements: [words('b', 'one'), { id: 'i', type: 'image', src: 'x' }] }] } as unknown as Presentation
    const v = (t: string) => heldToTheWords({ tasks: [task('element', [at(1)], { elements: [{ by: 'type', type: 'image' }], ops: [{ op: 'align', to: 'left' }] }), task('element', [at(1)], { elements: [{ by: 'role', role: 'body' }], ops: [{ op: 'align', to: 'right' }] })], unsupported: [] as string[] }, t, { doc: d, current: 1, selected: 0, attached: 0 }).tasks
    expect(v('move the picture to the left side and the text to the right')).toMatchObject([{ values: { ops: [{ op: 'move', to: 'left' }] } }])
    expect(v('text on the left, photo on the right please')).toMatchObject([{ values: { ops: [{ op: 'move', to: 'right' }] } }])
    expect(v('align the picture left and the text right')).toHaveLength(2)
  })
  it('seventh list: figures typed for a chart are all read, wherever the chart goes', async () => {
    const { pairsFromMessage } = await import('./capabilities/visual.ts')
    for (const place of ['after slide 5', 'on a new slide', 'at the end', 'before the last slide', '']) expect(pairsFromMessage(`add a line chart of testers: Jan 40, Feb 75, Mar 120 ${place}`)?.rows, place).toEqual([['Jan', '40'], ['Feb', '75'], ['Mar', '120']])
  })
  it('sixth list: one word is looked up in the whole deck, with its other spellings', async () => {
    const { wordSpelling } = await import('./deck-question.ts')
    const d = (...t: string[]) => ({ slides: t.map((x, i) => ({ id: String(i), elements: [words(String(i), x)] })) }) as unknown as Presentation
    expect(wordSpelling('is the word larkspur spelled the same everywhere?', d('Larkspur helps', 'With Larkspur'))).toMatch(/^Yes\. "Larkspur" .* 2 times, on slides 1 and 2/)
    expect(wordSpelling('is the word larkspur spelled the same everywhere?', d('Larkspur helps', 'With Larkspur', 'A Larkspurr day', 'larkspur'))).toMatch(/3 spellings/)
    for (const q of ['is the word banana spelled the same everywhere?', 'check the spelling', 'who has written this?']) expect(wordSpelling(q, d('Larkspur'))).toBeNull()
  })
  it('sixth list: a photo for a cover goes behind its words unless a place is said', async () => {
    const { picturePlace } = await import('./capabilities/look.ts')
    const cover = { layoutId: 'title', content: {} }
    expect(picturePlace(cover, 'floating', 'put a photo of a street market on the title slide')).toBe('background')
    expect(picturePlace(cover, 'floating', 'put a small photo in the corner')).toBe('floating')
    expect(picturePlace({ layoutId: 'process', content: {} }, 'floating', 'add a photo')).toBe('floating')
  })
  it('the numbers a design draws on its steps are objects, not items of the list', () => {
    const steps = { slides: [{ id: 'p', layoutId: 'process', locked: false, content: { layout: 'process', steps: [{ heading: 'Scan' }, { heading: 'Check' }] }, elements: [] }] } as unknown as Presentation
    const fam = (t: string) => heldToTheWords({ tasks: [task('element', [at(1)], { elements: [], ops: [] })], unsupported: [] as string[] }, t, { doc: steps, current: 1, selected: 0, attached: 0 }).tasks[0]!.family
    expect(fam('remove the numbers 01 02 from the steps')).toBe('element')
    expect(fam('remove the scan step')).toBe('text')
  })
  it('a passage typed in quotation marks is on the new slide as typed, with who said it', async () => {
    const { asTyped } = await import('./grounding.ts')
    const made = (quote: string, attribution?: string) => ({ layout: 'quote', quote, ...(attribution ? { attribution } : {}), speakerNotes: '', sources: [] }) as never
    const msg = 'insert a quote slide after slide 6: "I finally close my books on time" by Amina, fruit seller'
    expect(asTyped(made('I finally close my books on time every single day.', 'Amina, Market Trader'), msg)).toMatchObject({ quote: 'I finally close my books on time', attribution: 'Amina, fruit seller' })
    expect(asTyped(made('Something else entirely', 'Amina'), 'add a quote slide about trust')).toMatchObject({ quote: 'Something else entirely', attribution: 'Amina' })
    const body = { layout: 'title-body', title: 'Our promise', bullets: ['We always answer within one working day', 'Fair prices'], speakerNotes: '', sources: [] } as never
    expect(asTyped(body, 'add a slide with "we answer within one working day" on it')).toMatchObject({ bullets: ['we answer within one working day', 'Fair prices'] })
    // single marks (round 8): who said it runs on past "in", and an apostrophe inside the words never ends the quote
    expect(asTyped(made('I finally close on time.', 'Market trader, Leeds'), "add a quote slide after slide 6: 'I finally close on time' - a trader in Leeds")).toMatchObject({ quote: 'I finally close on time', attribution: 'A trader in Leeds' })
    expect(asTyped(made("We can't keep up with paper.", 'Ravi'), "add a quote: 'We can't keep up with paper' said Ravi on slide 4")).toMatchObject({ quote: "We can't keep up with paper", attribution: 'Ravi' })
    expect(asTyped(made('A trader day with Larkspur', 'X'), "change the trader's day slide and the team's photos")).toMatchObject({ quote: 'A trader day with Larkspur', attribution: 'X' })
  })
  it('an answer numbered from 1 goes to the task it is for', async () => {
    const { answersToTheirTasks } = await import('./pipeline.ts')
    const a = [{ index: 1, for: 'bullets' }, { index: 2, for: 'table' }]
    expect(answersToTheirTasks(a, [1], 2)).toEqual([{ index: 1, for: 'table' }])
    expect(answersToTheirTasks([{ index: 0 }, { index: 1 }], [1], 2)).toEqual([{ index: 1 }]) // from 0, as asked
    expect(answersToTheirTasks([{ index: 1 }], [1], 3)).toEqual([{ index: 1 }])
  })
  it('a figure the person gave, about what they gave it for, needs no audit; a claim added to it does', async () => {
    const { figureTheyGave } = await import('./grounding.ts')
    const r = 'add a slide after 9 about how we will use the money: 50% product, 30% marketing, 20% hiring'
    for (const s of ['50% dedicated to product development', '30% allocated to marketing efforts', '20% focused on team hiring']) expect(figureTheyGave(s, r)).toBe(true)
    for (const s of ['50% marketing', '40% product', 'Product development', '50% product growth driven by strong repeat sales']) expect(figureTheyGave(s, r)).toBe(false)
  })
  it('"say X instead of Y" and "Y ki jagah X" are the exact replace; other uses of instead are not', async () => {
    const { replaceWords } = await import('./pipeline.ts')
    const op = (m: string) => (replaceWords({ tasks: [] } as never, m) as { tasks: { values: { ops: { find: string; with: string }[] } }[] }).tasks[0]?.values.ops[0]
    expect(op('say small shops instead of market traders everywhere')).toMatchObject({ find: 'market traders', with: 'small shops' })
    expect(op('use "clients" instead of "customers" throughout')).toMatchObject({ find: 'customers', with: 'clients' })
    expect(op('har jagah traders ki jagah shopkeepers likho')).toMatchObject({ find: 'traders', with: 'shopkeepers' })
    expect(op('use a chart instead of the table')).toBeUndefined()
    expect(op('use blue instead of red colour everywhere')).toBeUndefined()
  })
  it('listed items with nothing said about them are points, not blanks to fill in', async () => {
    const { listedWithoutBlanks } = await import('./grounding.ts')
    const slide = (detail: string) => ({ content: { layout: 'pillars', title: 'Use of funds', pillars: [{ heading: '50% Product', detail: '[what it pays for]' }, { heading: '30% Marketing', detail: '[where]' }, { heading: '20% Hiring', detail }], speakerNotes: '', sources: [] }, blanks: ['[what it pays for]', '[where]'] }) as never
    expect(listedWithoutBlanks(slide('[who]'))).toMatchObject({ content: { layout: 'title-body', bullets: ['50% Product', '30% Marketing', '20% Hiring'] }, blanks: [] })
    expect(listedWithoutBlanks(slide('Two engineers'))).toMatchObject({ content: { layout: 'pillars' } })
  })
  it('one task the objects step took apart is done whole', async () => {
    const { answersToTheirTasks } = await import('./pipeline.ts')
    expect(answersToTheirTasks([{ index: 0, q: 'Q1' }, { index: 1, q: 'Q2' }, { index: 2, q: 'Q3' }], [0], 1)).toEqual([{ index: 0, q: 'Q1' }, { index: 0, q: 'Q2' }, { index: 0, q: 'Q3' }])
  })
  it('a new slide is written once: a words task for it joins it, and later tasks still point at the right slide', async () => {
    const { newSlideWrittenOnce } = await import('./pipeline.ts')
    const add = { family: 'add_slide', targets: [], values: { count: 1, about: 'Risks' } }, on0 = [{ by: 'added_by_task', task: 0 }]
    const words = { family: 'text', targets: on0, values: { request: 'List slow hiring, low retention', totalPoints: 2 } }, second = { family: 'add_slide', targets: [], values: { count: 1 } }
    expect(newSlideWrittenOnce({ tasks: [add, words, second, { family: 'background', targets: [{ by: 'added_by_task', task: 2 }], values: {} }] } as never)).toMatchObject({ tasks: [{ family: 'add_slide', values: { about: 'Risks. List slow hiring, low retention' } }, { family: 'add_slide' }, { family: 'background', targets: [{ task: 1 }] }] })
    const notes = { tasks: [add, { ...words, values: { request: 'notes', notesOnly: true } }] }
    expect((newSlideWrittenOnce(notes as never) as { tasks: unknown[] }).tasks).toHaveLength(2)
  })
  it('a claim added to a listed item goes, the item stays', async () => {
    const { listedIn } = await import('./grounding.ts')
    const listed = ['slow hiring', 'low retention', '50% product']
    expect(listedIn('Slow hiring delays key product launches', listed)).toBe('Slow hiring')
    expect(listedIn('50% dedicated to product development', listed)).toBe('50% product')
    expect(listedIn('Hiring is hard', listed)).toBeUndefined()
  })
})
