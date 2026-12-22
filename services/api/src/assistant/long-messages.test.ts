import { describe, expect, it } from 'vitest'
import { composeSlide, getTheme } from '@prompttoppt/theme'
import { ASSIST_LIMITS } from '@prompttoppt/validation'
import { aiAssistInput } from '../ai/ai-assist.ts'
import { MAX_READ_PARTS, readBudget, readingSchema } from './reading.ts'
import { intentSchema } from './understand.ts'
import { runAssistant } from './pipeline.ts'

/**
 * Long messages (owner 2026-12-15): too long = a plain message to shorten it or attach the text; within the limit = every request is read, the first ten are done and the
 * rest is offered as the next step. A long message must never lose its reading, its parts check or its plan just for being long.
 */
describe('a message over the limit', () => {
  it('is refused with a plain sentence that says what to do (shorten it, or attach the long text)', () => {
    const r = aiAssistInput.safeParse({ instruction: 'x'.repeat(ASSIST_LIMITS.instruction + 1), requestId: 'r1' })
    expect(r.success).toBe(false)
    expect(JSON.stringify(r.error?.issues)).toMatch(/longer than 4,000 characters\. Attach long text as/)
  })
})

describe('a long message within the limit keeps its reading and its plan', () => {
  it('a long restatement and many parts are clipped, never a reason to drop the reading', () => {
    const r = readingSchema.parse({ request: 'Restated. '.repeat(400), parts: Array.from({ length: 40 }, (_, i) => `request ${i + 1}`) })
    expect(r.request.length).toBe(2000)
    expect(r.parts).toHaveLength(MAX_READ_PARTS)
  })
  it('the read step gets more room and time for a long message, the usual for a short one', () => {
    expect(readBudget(40)).toEqual({ tokens: 464, extraMs: 100 })
    expect(readBudget(4000)).toEqual({ tokens: 1784, extraMs: 10_000 })
  })
  it('more tasks than one step does are kept (the rest is the next step), never a failed answer', () => {
    const tasks = Array.from({ length: 22 }, (_, i) => ({ family: 'lock_slide', targets: [{ by: 'number', n: (i % 3) + 1 }], values: { locked: i % 2 === 0 } }))
    expect(intentSchema.parse({ kind: 'edit', clarity: 'act', tasks }).tasks).toHaveLength(22)
  })
  it('15 requests: the first ten are done, the other five are named and offered as the next step', async () => {
    const theme = getTheme('cobalt')
    const tb = (t: string) => ({ layout: 'title-body', title: t, bullets: ['First point here', 'Second point here'], speakerNotes: '', sources: [] })
    const doc = { schemaVersion: 1, id: 'd', title: 'X', aspectRatio: '16:9', language: 'en', theme, sources: [], slides: Array.from({ length: 16 }, (_, i) => ({ id: `s${i + 1}`, locked: false, validation: { status: 'passed', issues: [] }, ...composeSlide(tb(`Slide ${i + 1}`) as never, theme, '16:9', () => `e${i}${Math.random().toString(36).slice(2, 7)}`) })) } as never
    const tasks = Array.from({ length: 15 }, (_, i) => ({ family: 'lock_slide', targets: [{ by: 'number', n: i + 1 }], values: { locked: true }, phrase: `lock slide ${i + 1}` }))
    const out = await runAssistant({ doc, ent: { features: {} } as never, instruction: tasks.map((t) => t.phrase).join(', '), activeSlideId: 's1' } as never, { understand: async () => intentSchema.parse({ kind: 'edit', clarity: 'act', tasks }), write: async () => { throw new Error('x') }, authorize: async () => {}, newId: () => 'n' } as never)
    const o = out as { kind: string; ask?: unknown; question?: { text: string }; later?: string[]; notes?: string[] }
    // (ten or more changes are shown as a plan first: the plan says what is done now and what comes next)
    const text = o.kind === 'ask' ? o.question!.text : (o.notes ?? []).join(' ')
    expect(text).toMatch(/lock slide 11; lock slide 12; lock slide 13; lock slide 14; lock slide 15/)
  })
})

describe('items the person lists for a new slide are all on it (P06, 2026-12-15)', async () => {
  const { listedItems } = await import('./capabilities/writing.ts')
  it('a short list after a colon is read; a sentence after a colon is not', () => {
    expect(listedItems('Add a timeline slide after this one: Q1 beta, Q2 launch, Q3 scale')).toEqual(['Q1 beta', 'Q2 launch', 'Q3 scale'])
    expect(listedItems('Add a pricing slide with three plans: Basic ₹999, Pro ₹2,499, Enterprise custom')).toEqual(['Basic ₹999', 'Pro ₹2,499', 'Enterprise custom'])
    expect(listedItems('Rewrite slide 3: make it clear and short for the board members who will read it')).toEqual([])
  })
  it('an item is shown when all its words are on the slide, in any order (P06, 2026-12-16)', async () => {
    const { isShown } = await import('./capabilities/writing.ts')
    const c = { layout: 'timeline', title: 'Milestones', steps: [{ label: 'Q1', detail: 'Execute beta testing phase.' }, { label: 'Q2', detail: 'Official product launch.' }], speakerNotes: '', sources: [] } as never
    expect(isShown(c, 'Q1 beta')).toBe(true)
    expect(isShown(c, 'Q3 scale')).toBe(false)
  })
})

describe('a big-number layout on a slide with no number (P02, 2026-12-16)', () => {
  const theme = getTheme('cobalt')
  const doc = { schemaVersion: 1, id: 'd', title: 'X', aspectRatio: '16:9', language: 'en', theme, sources: [], slides: [{ id: 's1', locked: false, validation: { status: 'passed', issues: [] }, ...composeSlide({ layout: 'title-body', title: 'Why motion continues', bullets: ['Friction slows things down', 'Rest and motion are alike'], speakerNotes: '', sources: [] } as never, theme, '16:9', () => `e${Math.random().toString(36).slice(2, 7)}`) }] } as never
  const run = (instruction: string) => {
    let wrote = 0
    const task = { family: 'layout', targets: [{ by: 'number', n: 1 }], values: { layout: 'big-number' } }
    return runAssistant({ doc, ent: { features: {} } as never, instruction, activeSlideId: 's1' } as never, { understand: async () => intentSchema.parse({ kind: 'edit', clarity: 'act', tasks: [task] }), write: async () => { wrote++; return { slides: [] } }, authorize: async () => {}, newId: () => 'n' } as never).then((out) => ({ out: out as { kind: string; question?: { text: string } }, wrote }))
  }
  it('asks which number to show (never makes one up), nothing written', async () => {
    const { out, wrote } = await run('Turn slide 1 into one big number with a short line under it')
    expect(out.kind).toBe('ask')
    expect(out.question!.text).toMatch(/no number to show big, and I never make one up/)
    expect(wrote).toBe(0)
  })
  it('a number given in the message is used: the writer is asked', async () => {
    const { wrote } = await run('Turn slide 1 into one big number: 40% faster')
    expect(wrote).toBeGreaterThan(0)
  })
})

describe('a layout named for one slide shows the items the person listed (P05, 2026-12-16)', () => {
  it('the writer gets the items, and an answer that leaves one out is sent back', async () => {
    const theme = getTheme('cobalt')
    const doc = { schemaVersion: 1, id: 'd', title: 'X', aspectRatio: '16:9', language: 'en', theme, sources: [], slides: [{ id: 's1', locked: false, validation: { status: 'passed', issues: [] }, ...composeSlide({ layout: 'title-body', title: 'Our system', bullets: ['Open the app', 'Sell and count'], speakerNotes: '', sources: [] } as never, theme, '16:9', () => `e${Math.random().toString(36).slice(2, 7)}`) }] } as never
    const seen: string[] = []
    const write = async (p: { prompt: string }) => { seen.push(p.prompt); return { slides: [{ slideId: 's1', content: { layout: 'agenda', title: 'Our system', items: [{ label: 'Web app' }, { label: 'API' }, { label: 'Open the app' }], speakerNotes: '', sources: [] } }] } }
    const task = { family: 'layout', targets: [{ by: 'number', n: 1 }], values: { layout: 'agenda' } }
    await runAssistant({ doc, ent: { features: {} } as never, instruction: 'Make slide 1 an agenda: web app, API, database, queue', activeSlideId: 's1' } as never, { understand: async () => intentSchema.parse({ kind: 'edit', clarity: 'act', tasks: [task] }), write, authorize: async () => {}, newId: () => 'n' } as never)
    expect(seen[0]).toContain('"items":["web app","API","database","queue"]')
    expect(seen[1]).toMatch(/leaves out \\"database\\", \\"queue\\"/)
  })
})

describe('"shorter" means clearly shorter (L01, 2026-12-15)', async () => {
  const { lengthProblem } = await import('@prompttoppt/validation')
  it('one measure under its cut and the other within 5% of its own is shorter; neither is not', () => {
    expect(lengthProblem({ words: 33, chars: 207 }, { words: 25, chars: 191 }, 'shorter')).toBeNull() // (29 words / 186 letters allowed: 25 words, 191 letters)
    expect(lengthProblem({ words: 33, chars: 207 }, { words: 32, chars: 200 }, 'shorter')).toMatch(/it needs at most 28 words and 175 letters/) // (the writer is told the TARGET, 15% under; the check keeps its 10% line)
  })
})

describe('an object named loosely by the model is read, never a failed answer (W117 on the paid model, 2026-12-16)', () => {
  const task = (on: unknown) => intentSchema.parse({ kind: 'edit', clarity: 'act', tasks: [{ family: 'comment', targets: [{ by: 'number', n: 10 }], values: { action: 'add', text: 'check these figures', on } }] }).tasks[0]!.values as { on?: unknown }
  it('"table" and {"by":"table"} are the table; "title" is the title', () => {
    expect(task('table').on).toEqual({ by: 'type', type: 'table' })
    expect(task({ by: 'table' }).on).toEqual({ by: 'type', type: 'table' })
    expect(task('the title').on).toEqual({ by: 'role', role: 'title' })
  })
  it('what reads as no object is dropped (the comment goes by the words), the answer is kept', () => {
    expect(task({ by: 'comment' }).on).toBeUndefined()
    expect(task({ by: 'type', type: 'chart' }).on).toEqual({ by: 'type', type: 'chart' })
  })
})

describe('one unreadable part never sinks the whole message (salvage after the repair, 2026-12-16)', async () => {
  const { intentSalvage, elementOpsSalvage } = await import('./understand.ts')
  it('the plan: valid tasks kept, the broken one named in its own words', () => {
    const out = intentSalvage.parse({ kind: 'edit', clarity: 'act', tasks: [
      { family: 'lock_slide', targets: [{ by: 'number', n: 1 }], values: { locked: true }, phrase: 'lock slide 1' },
      { family: 'make_magic', targets: [], values: {}, phrase: 'make it sparkle' },
      { family: 'motion', targets: [], values: { preset: 'wiggle' }, phrase: 'make it wiggle' },
    ] })
    expect(out.tasks.map((t) => t.family)).toEqual(['lock_slide'])
    // (a family made up = nothing does it: said as not possible; a known family with a bad detail: said as not worked out)
    expect(out.unsupported).toEqual(['make it sparkle'])
    expect(out.unread).toEqual(['make it wiggle'])
  })
  it('the objects answer: valid operations kept, loose object names read, a task with nothing valid marked unread', () => {
    const out = elementOpsSalvage.parse({ tasks: [
      { index: 0, elements: ['table'], ops: [{ op: 'nonsense' }, { op: 'delete' }] },
      { index: 1, elements: [{ by: 'thing' }], ops: [{ op: 'nonsense' }], said: 'make it wobble' },
    ] }) as { tasks: { index: number; elements: unknown[]; ops: { op: string }[]; unread?: string }[] }
    expect(out.tasks[0]!.elements).toEqual([{ by: 'type', type: 'table' }])
    expect(out.tasks[0]!.ops.map((o) => o.op)).toEqual(['delete'])
    expect(out.tasks[1]!.unread).toBe('make it wobble')
  })
  it('end to end: the readable part is done, the unread one is said as not done', async () => {
    const theme = getTheme('cobalt')
    const doc = { schemaVersion: 1, id: 'd', title: 'X', aspectRatio: '16:9', language: 'en', theme, sources: [], slides: [{ id: 's1', locked: false, validation: { status: 'passed', issues: [] }, ...composeSlide({ layout: 'title-body', title: 'A', bullets: ['One point', 'Two points'], speakerNotes: '', sources: [] } as never, theme, '16:9', () => `e${Math.random().toString(36).slice(2, 7)}`) }] } as never
    const intent = { ...intentSchema.parse({ kind: 'edit', clarity: 'act', tasks: [{ family: 'lock_slide', targets: [{ by: 'number', n: 1 }], values: { locked: true }, phrase: 'lock slide 1' }] }), unread: ['make it sparkle'] }
    const out = await runAssistant({ doc, ent: { features: {} } as never, instruction: 'lock slide 1 and make it sparkle', activeSlideId: 's1' } as never, { understand: async () => intent, write: async () => ({ slides: [] }), authorize: async () => {}, newId: () => 'n' } as never) as { kind: string; notes?: string[]; slideOps?: { locks: unknown[] } }
    expect(out.kind).toBe('done')
    expect(out.slideOps!.locks).toHaveLength(1)
    expect((out.notes ?? []).join(' ')).toMatch(/couldn't work out how to do "make it sparkle", so nothing was changed for it/)
  })
})

describe('find and replace is exact, by code, and honest (HN45, 2026-12-16: every text box became "crew")', async () => {
  const { replaceWords } = await import('./pipeline.ts')
  it('reads the words to find and to put, the whole deck unless slides are named; leaves other requests alone', () => {
    const one = (m: string) => (replaceWords({ tasks: [] } as never, m) as { tasks: { targets: unknown[]; values: { ops: { find: string; with: string }[] } }[] }).tasks[0]
    expect(one('replace the word team with crew everywhere in the deck')!.values.ops[0]).toEqual({ op: 'replace_words', find: 'team', with: 'crew' })
    expect(one('replace "Acme Corp" with "Zentora" on slides 2 to 4')!.targets).toEqual([{ by: 'range', from: 2, to: 4 }])
    expect(one('change every Q3 to Q4')!.values.ops[0]).toMatchObject({ find: 'Q3', with: 'Q4' })
    expect(one('replace the picture with a better one')).toBeUndefined()
    expect(one('change the background to blue')).toBeUndefined()
    // a typed wording for one box, or an object named, is never a find and replace
    expect(one('change it to "Same words"')).toBeUndefined()
    expect(one('change the title to Q3 results')).toBeUndefined()
    expect(one('replace the title with "Q3 results"')).toBeUndefined()
  })
  it('end to end: the word is replaced in place (case kept), and a word that is not there is said, nothing changed', async () => {
    const theme = getTheme('cobalt')
    const doc = { schemaVersion: 1, id: 'd', title: 'X', aspectRatio: '16:9', language: 'en', theme, sources: [], slides: [{ id: 's1', locked: false, validation: { status: 'passed', issues: [] }, ...composeSlide({ layout: 'title-body', title: 'Our Team', bullets: ['The team ships weekly', 'Teamwork matters'], speakerNotes: '', sources: [] } as never, theme, '16:9', () => `e${Math.random().toString(36).slice(2, 7)}`) }] } as never
    // the model's broken plan: one exact wording into every box
    const broken = intentSchema.parse({ kind: 'edit', clarity: 'act', tasks: [{ family: 'element', targets: [{ by: 'all' }], values: { elements: [{ by: 'all_text' }], ops: [{ op: 'rewrite_text', request: 'replace team with crew', text: 'crew' }] } }] })
    const go = (instruction: string) => runAssistant({ doc, ent: { features: { advancedEditor: true } } as never, instruction, activeSlideId: 's1' } as never, { understand: async () => broken, write: async () => ({ objects: [] }), authorize: async () => {}, newId: () => 'n' } as never) as Promise<{ kind: string; notes?: string[]; slideOps?: { elementChanges: { patch: { paragraphs?: { runs: { text: string }[] }[] } }[] } }>
    const out = await go('replace the word team with crew everywhere in the deck')
    const words = out.slideOps!.elementChanges.map((c) => (c.patch.paragraphs ?? []).map((p) => p.runs.map((r) => r.text).join('')).join(' / '))
    expect(words.join(' | ')).toMatch(/Our Crew/)
    expect(words.join(' | ')).toMatch(/The crew ships weekly/)
    expect(words.join(' | ')).toMatch(/Teamwork matters|^((?!Crewwork).)*$/) // ("Teamwork" is another word: kept)
    expect(words.join(' | ')).not.toMatch(/^crew$/m)
    const none = await go('replace the word pizza with cake everywhere in the deck')
    expect((none.notes ?? []).join(' ')).toMatch(/The word "pizza" is not in/)
  })
})

describe('"improve the hierarchy" is the hierarchy tidy, never a shape arrangement (R29, 2026-12-16)', async () => {
  const { hierarchyFocus } = await import('./pipeline.ts')
  type T = { family: string; targets: unknown[]; values: Record<string, unknown> }
  const plan = (ops: string[]) => ({ tasks: [{ family: 'element', targets: [{ by: 'number', n: 7 }], values: { elements: [{ by: 'type', type: 'shape' }], ops: ops.map((op) => ({ op })) } }] as unknown as never[] })
  it('an align-and-distribute plan becomes the hierarchy tidy of the same slide', () => {
    const out = hierarchyFocus(plan(['distribute', 'align']), 'Improve hierarchy slide 7') as unknown as { tasks: T[] }
    expect(out.tasks).toEqual([{ family: 'polish', targets: [{ by: 'number', n: 7 }], values: { focus: 'hierarchy' } }])
  })
  it('a plan that changes a size or a look is kept as planned', () => {
    const out = hierarchyFocus(plan(['font_size']), 'make the title 48 pt to improve the hierarchy on slide 7') as unknown as { tasks: T[] }
    expect(out.tasks[0]!.family).toBe('element')
  })
  it('without the word hierarchy, arranging stays arranging', () => {
    const out = hierarchyFocus(plan(['align']), 'make the title stand out and align the shapes on slide 7') as unknown as { tasks: T[] }
    expect(out.tasks[0]!.family).toBe('element')
  })
})

describe('"make the title italic" is a text style on the title, never another kind of object (BR26, 2026-12-16)', async () => {
  const { textStyleSaid } = await import('./pipeline.ts')
  type T = { family: string; targets: unknown[]; values: { elements: unknown[]; ops: Record<string, unknown>[] } }
  const part = (phrase: string, ops: Record<string, unknown>[], elements: unknown[] = [{ by: 'all_objects' }]) => ({ tasks: [
    { family: 'brand', targets: [{ by: 'all' }], values: { colors: true, fonts: true, logo: true }, phrase: 'apply my brand' },
    { family: 'element', targets: [{ by: 'current' }], values: { elements, ops }, phrase },
  ] as unknown as never[] })
  const el = (i: { tasks: unknown[] }) => (i.tasks as T[])[1]!.values
  it('a chart step for "make the title italic" becomes italic on the title', () => {
    const out = textStyleSaid(part('make the title on this slide italic', [{ op: 'chart_style', colors: 'deck' }]), 'apply my brand and make the title on this slide italic')
    expect(el(out)).toEqual({ elements: [{ by: 'role', role: 'title' }], ops: [{ op: 'text_style', italic: true }] })
  })
  it('a right answer is left as it is', () => {
    const ops = [{ op: 'text_style', italic: true }]
    const out = textStyleSaid(part('make the title italic', ops, [{ by: 'role', role: 'title' }]), 'make the title italic')
    expect(el(out)).toEqual({ elements: [{ by: 'role', role: 'title' }], ops })
  })
  it('the style is added to the text step the model already planned', () => {
    const out = textStyleSaid(part('make the title red and bold', [{ op: 'text_style', color: '#FF0000' }], [{ by: 'role', role: 'title' }]), 'make the title red and bold')
    expect(el(out).ops).toEqual([{ op: 'text_style', color: '#FF0000', bold: true }])
  })
  it('a part about a chart, a table or a shape, a "not bold" and a bolder look stay the model\'s', () => {
    for (const phrase of ['make the chart title bold', 'make the table header row bold', 'remove the bold from the title', 'make the slide look bolder']) {
      const ops = [{ op: 'chart_style', colors: 'deck' }]
      expect(el(textStyleSaid(part(phrase, ops), phrase)).ops).toEqual(ops)
    }
  })
})

describe('"do not change the numbers, make slide 5 shorter" never locks the slide it edits (P09, 2026-12-17)', async () => {
  const { lockOnlyWhenSaid } = await import('./pipeline.ts')
  const plan = (lock: Record<string, unknown> = { locked: true }) => ({ tasks: [
    { family: 'lock_slide', targets: [{ by: 'number', n: 5 }], values: lock, phrase: 'Do not change any of the numbers' },
    { family: 'text', targets: [{ by: 'number', n: 5 }], values: { request: 'Make the content shorter', length: 'shorter' }, phrase: 'Make slide 5 shorter' },
  ] as unknown as never[] })
  const families = (i: { tasks: unknown[] }) => (i.tasks as { family: string }[]).map((x) => x.family)
  it('the lock planned on the slide the message edits is dropped, the edit stays', () => {
    expect(families(lockOnlyWhenSaid(plan(), 'Do not change any of the numbers. Make slide 5 shorter'))).toEqual(['text'])
  })
  it('a lock asked for by name stays', () => {
    expect(families(lockOnlyWhenSaid(plan(), 'Lock slide 5 and make it shorter first'))).toEqual(['lock_slide', 'text'])
  })
  it('a lock on another slide, or an unlock, stays', () => {
    const other = { tasks: [{ family: 'lock_slide', targets: [{ by: 'number', n: 2 }], values: { locked: true } }, { family: 'text', targets: [{ by: 'number', n: 5 }], values: { request: 'shorter' } }] as unknown as never[] }
    expect(families(lockOnlyWhenSaid(other, 'keep slide 2 as it is and make slide 5 shorter'))).toEqual(['lock_slide', 'text'])
    expect(families(lockOnlyWhenSaid(plan({ locked: false }), 'make slide 5 editable again and shorter'))).toEqual(['lock_slide', 'text'])
  })
})
