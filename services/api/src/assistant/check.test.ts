import { describe, expect, it } from 'vitest'
import { composeSlide, getTheme, wordsBox } from '@prompttoppt/theme'
import { CANVAS, type Presentation, type SlideContent } from '@prompttoppt/validation'
import { checkPrompt, describePlan, nothingDoneNote, placeWords, theirWords, type CheckAnswer } from './check.ts'
import { runAssistant, type AssistantDeps } from './pipeline.ts'
import { emptySlideOps } from './capabilities/types.ts'
import { intentSchema, type Intent } from './understand.ts'

const theme = getTheme('cobalt')
const slide = (id: string, c: SlideContent) => ({ id, locked: false, validation: { status: 'passed' as const, issues: [] }, ...composeSlide(c, theme, '16:9', () => `${id}e${Math.random().toString(36).slice(2, 8)}`) })
const tb = (title: string): SlideContent => ({ layout: 'title-body', title, bullets: ['First point here', 'Second point here'], speakerNotes: '', sources: [] })
const deck = (): Presentation => ({ schemaVersion: 1, id: 'd', title: 'Check', aspectRatio: '16:9', language: 'en', theme, sources: [], slides: [slide('s1', { layout: 'title', title: 'Plan', subtitle: 'Next year', speakerNotes: '', sources: [] }), slide('s2', tb('Early life')), slide('s3', tb('Education'))] }) as unknown as Presentation
const pro = { features: { premiumTemplates: true } } as never
const bg = (color: string): Partial<Intent> => ({ tasks: [{ family: 'background', targets: [{ by: 'number', n: 2 }], values: { color } }] as never })

/** a scripted model: one understanding per plan, and the check's answers in order */
function scripted(plans: Partial<Intent>[], checks: (CheckAnswer | Error | null)[]) {
  const seen = { understand: [] as string[], verify: [] as string[], authorized: [] as number[] }
  const deps: AssistantDeps = {
    understand: async (p) => { seen.understand.push(p.prompt); return intentSchema.parse({ kind: 'edit', clarity: 'act', ...plans[Math.min(seen.understand.length - 1, plans.length - 1)] }) },
    write: async () => { throw new Error('no writing here') },
    authorize: async (u) => { seen.authorized.push(u) },
    verify: async (p) => { seen.verify.push(p.prompt); const a = checks[seen.verify.length - 1]; if (a instanceof Error) throw a; return a ?? null },
    newId: (() => { let i = 0; return () => `new${++i}` })(),
  }
  return { deps, seen }
}
const ok: CheckAnswer = { verdict: 'matches', problems: [] }
const wrongColour: CheckAnswer = { verdict: 'mismatch', problems: [{ kind: 'wrong', part: 'make slide 2 blue', why: 'The background is made red, not blue.' }] }
const missing: CheckAnswer = { verdict: 'mismatch', problems: [{ kind: 'missing', part: 'and slide 3 too', why: 'Slide 3 is not changed.' }] }
const ask = (deps: AssistantDeps, o: Partial<Parameters<typeof runAssistant>[0]> = {}) => runAssistant({ doc: deck(), ent: pro, instruction: 'make slide 2 blue', activeSlideId: 's2', ...o }, deps)

describe('the check step: what it reads is made by code', () => {
  it('describes a change with its slide, its title and the values before and after', async () => {
    const { deps } = scripted([bg('#1D4ED8')], [ok])
    const out = await ask(deps)
    expect(out.kind).toBe('done')
    const lines = describePlan(deck(), out as never)
    expect(lines.join('\n')).toMatch(/Slide 2 \("Early life"\): background colour .* → #1D4ED8/)
  })
  it('says where a new box lands against the title, in words', () => {
    const d = deck(), s = d.slides[1]!
    const title = s.elements.find((e) => e.type === 'text' && e.role === 'title')!
    const words = wordsBox(d, title)
    // (measured from the title's words, not its taller box: a line right under the words is under the title, never "over" it)
    expect(placeWords(d, s, { x: title.x, y: words.y + words.height + 6, width: 300, height: 4 })).toMatch(/directly under the title/)
    expect(placeWords(d, s, { x: title.x, y: words.y + words.height + 6, width: 300, height: 4 })).not.toMatch(/overlapping/)
    expect(placeWords(d, s, { x: 40, y: CANVAS['16:9'].height * 0.93, width: 300, height: 4 })).toMatch(/the bottom left .*under \(a gap of \d+% of the slide height\) the title/)
  })
  it('objects that change places are measured where they all END UP: a swap is not an overlap', () => {
    const d = deck(), s = d.slides[1]!
    const [a, b] = s.elements.filter((e) => e.type === 'text' && !e.decorative)
    const move = (e: typeof a, to: typeof a) => ({ slideId: 's2', elementId: e!.id, patch: { x: to!.x, y: to!.y, width: to!.width, height: to!.height }, verb: 'Moved {}', desc: 'a text' })
    const out = { kind: 'done', compiled: { theme: null, edits: [], additions: [], backgrounds: [], readability: [], images: [], rewrite: null, reverts: [], photos: [], applied: [], notes: [], refused: [], already: [] }, slideOps: { ...emptySlideOps(), elementChanges: [move(a, b), move(b, a)] }, applied: [], notes: [], refused: [], already: [], units: 1, families: [], written: 0 }
    const lines = describePlan(d, out as never)
    expect(lines.filter((l) => !/left as they were/.test(l))).toHaveLength(2)
    expect(lines.join('\n')).not.toMatch(/now at [^;)]*overlapping/)
  })
  it('a slide made dark says what colour it had, so "already dark" can be seen', async () => {
    const d = deck(); d.slides[1]!.background = { type: 'color', value: '#0B3DD0' }
    const out = { kind: 'done', compiled: { theme: null, edits: [], additions: [], backgrounds: [], readability: [], images: [], rewrite: null, reverts: [], photos: [], applied: [], notes: [], refused: [], already: [] }, slideOps: { ...emptySlideOps(), slideModes: [{ slideIds: ['s2'], mode: 'dark' }] }, applied: [], notes: [], refused: [], already: [], units: 1, families: [], written: 0 }
    expect(describePlan(d, out as never).join('\n')).toMatch(/dark mode of its own \(its background was #0B3DD0, a dark colour\)/)
  })
  const plain = { theme: null, edits: [], additions: [], backgrounds: [], readability: [], images: [], rewrite: null, reverts: [], photos: [], applied: [], notes: [], refused: [], already: [] }
  it('a blank slide is said where it goes, not "at the end" (round 6, 2026-12-25: the check called a right answer wrong)', () => {
    const out = { kind: 'done', compiled: plain, slideOps: { ...emptySlideOps(), blanks: [{ afterSlideId: 's2', newId: 'b1' }] }, refused: [], already: [], notes: [], applied: ['Added a blank slide'] }
    const lines = describePlan(deck(), out as never).join('\n')
    expect(lines).toMatch(/NEW slide added after Slide 2/)
    expect(lines).not.toMatch(/at the end/)
  })
  it('a small move says how far it went, and a list of settings (cell styles) is shown before and after', () => {
    const d = deck(), el = d.slides[1]!.elements.find((e) => e.type === 'text' && !e.decorative)!
    const ch = { slideId: 's2', elementId: el.id, patch: { x: el.x + 48, cellStyles: [{ row: -1, column: 0, bold: true }] }, verb: 'Moved {}', desc: 'a text' }
    const out = { kind: 'done', compiled: plain, slideOps: { ...emptySlideOps(), elementChanges: [ch] }, refused: [], already: [], notes: [], applied: [] }
    const lines = describePlan(d, out as never).join('\n')
    expect(lines).toMatch(/moved 3% of the slide width to the right/)
    expect(lines).toMatch(/cellStyles before: null; after: \[\{"row":-1,"column":0,"bold":true\}\]/)
  })
  it('a footer change says what it sets, the title slide too', () => {
    const d = deck(), next = { ...d.theme, style: { ...(d.theme.style ?? {}), footer: 'number', footerOnTitle: true } }
    const out = { kind: 'done', compiled: plain, slideOps: { ...emptySlideOps(), brandThemes: [next] }, refused: [], already: [], notes: [], applied: [] }
    expect(describePlan(d, out as never).join('\n')).toMatch(/footerOnTitle unset → true/)
  })
  it('the prompt carries the message, the slide on screen and the answer as lines; the answer is data', () => {
    const p = checkPrompt({ doc: deck(), ent: pro, instruction: 'make slide 2 blue', activeSlideId: 's2' } as never, ['Slide 2: background colour → #1D4ED8'])
    expect(p.system).toMatch(/\[task:assist_check\]/)
    expect(p.prompt).toMatch(/<message>\nmake slide 2 blue\n<\/message>/)
    expect(p.prompt).toMatch(/slide on screen: 2/)
    expect(p.prompt).toMatch(/<answer>\n- Slide 2: background colour/)
  })
})

describe('the check step: what the person is told', () => {
  it('quotes the person\'s own words, never a line of the answer the check named as the part', () => {
    const msg = 'make the Larkspur heading green'
    expect(theirWords({ kind: 'wrong', part: 'make the heading green', why: 'x' }, msg)).toBe('make the heading green')
    expect(theirWords({ kind: 'unasked', part: 'Changed the text style of the title on slides 1, 3, 4, and 12', why: 'x' }, msg)).toBe(msg)
    expect(nothingDoneNote([{ kind: 'unasked', part: 'Changed the text style of the title on slides 1, 3, 4, and 12', why: 'x' }], msg)).toBe(`I did not change anything: what I planned for "${msg}" did not match what you asked. Please say it another way, naming the slide or the object.`)
  })
})

describe('the check step in the pipeline', () => {
  it('a matching answer is delivered as it is, after one check', async () => {
    const { deps, seen } = scripted([bg('#1D4ED8')], [ok])
    const out = await ask(deps)
    expect(seen.understand).toHaveLength(1)
    expect(seen.verify).toHaveLength(1)
    expect(out).toMatchObject({ kind: 'done', checked: { first: [], result: 'first' } })
  })
  it('a mismatch is planned once more with the reason, and the second answer is delivered when it matches', async () => {
    const { deps, seen } = scripted([bg('#DC2626'), bg('#1D4ED8')], [wrongColour, ok])
    const out = await ask(deps)
    expect(seen.understand).toHaveLength(2)
    expect(seen.understand[1]).toMatch(/<first plan check>[\s\S]*The background is made red, not blue/)
    expect(out.kind).toBe('done')
    if (out.kind !== 'done') return
    expect(out.compiled.backgrounds).toEqual([{ slideId: 's2', color: '#1D4ED8' }])
    expect(out.checked).toMatchObject({ result: 'second', second: [] })
    // (paid once: the second plan was not authorized again)
    expect(seen.authorized.length).toBeLessThanOrEqual(1)
  })
  it('an answer that is still wrong after the second plan changes nothing and says why', async () => {
    const { deps } = scripted([bg('#DC2626'), bg('#DC2626')], [wrongColour, wrongColour])
    const out = await ask(deps)
    expect(out.kind).toBe('done')
    if (out.kind !== 'done') return
    expect(out.compiled.backgrounds).toEqual([])
    expect(out.refused.join(' ')).toMatch(/did not change anything: what I planned for "make slide 2 blue" did not match what you asked/)
    expect(out.checked?.result).toBe('nothing')
  })
  it('a part still left out is said as not done; what was done is delivered', async () => {
    const { deps } = scripted([bg('#1D4ED8'), bg('#1D4ED8')], [missing, missing])
    const out = await ask(deps, { instruction: 'make slide 2 blue and slide 3 too' })
    expect(out.kind).toBe('done')
    if (out.kind !== 'done') return
    expect(out.compiled.backgrounds).toEqual([{ slideId: 's2', color: '#1D4ED8' }])
    expect(out.refused[0]).toMatch(/I did not manage this part: "and slide 3 too"/)
    expect(out.checked?.result).toBe('partly')
  })
  it('an answer that changes nothing keeps its own reason, never a second "not done" on top', async () => {
    const locked = (): Presentation => { const d = deck(); d.slides[1]!.locked = true; return d }
    const { deps, seen } = scripted([bg('#1D4ED8'), bg('#1D4ED8')], [missing, missing])
    const out = await runAssistant({ doc: locked(), ent: pro, instruction: 'make slide 2 blue', activeSlideId: 's2' }, deps)
    expect(seen.understand).toHaveLength(2)
    expect(out.kind).toBe('done')
    if (out.kind !== 'done') return
    expect(out.compiled.backgrounds).toEqual([])
    expect(out.refused.join(' ')).not.toMatch(/did not manage|did not change anything/)
    expect(out.refused.join(' ')).toMatch(/locked/)
  })
  it('an "already so" the check finds untrue is never delivered: the part is said as not done instead', async () => {
    const blue = (): Presentation => { const d = deck(); d.slides[1]!.background = { type: 'color', value: '#1D4ED8' }; return d }
    const { deps } = scripted([bg('#1D4ED8'), bg('#1D4ED8')], [missing, missing])
    const out = await runAssistant({ doc: blue(), ent: pro, instruction: 'make slide 2 blue and slide 3 too', activeSlideId: 's2' }, deps)
    expect(out.kind).toBe('done')
    if (out.kind !== 'done') return
    expect(out.already).toEqual([])
    expect(out.refused[0]).toMatch(/I did not manage this part: "and slide 3 too"/)
    expect(out.checked?.result).toBe('nothing')
  })
  it('a check that fails or gives no answer changes nothing: the answer is delivered as it was', async () => {
    for (const c of [new Error('model down'), null]) {
      const { deps, seen } = scripted([bg('#1D4ED8')], [c])
      const out = await ask(deps)
      expect(seen.understand).toHaveLength(1)
      expect(out).toMatchObject({ kind: 'done', compiled: { backgrounds: [{ slideId: 's2', color: '#1D4ED8' }] } })
      expect((out as { checked?: unknown }).checked).toBeUndefined()
    }
  })
  it('without the check (flag off) nothing is asked', async () => {
    const { deps, seen } = scripted([bg('#1D4ED8')], [wrongColour])
    const out = await ask({ ...deps, verify: undefined })
    expect(seen.verify).toHaveLength(0)
    expect(out).toMatchObject({ kind: 'done', compiled: { backgrounds: [{ slideId: 's2', color: '#1D4ED8' }] } })
  })
})
