import { describe, expect, it } from 'vitest'
import { AIUnavailableError } from '@prompttoppt/ai'
import { composeSlide, getTheme } from '@prompttoppt/theme'
import type { Presentation, SlideContent } from '@prompttoppt/validation'
import { CAPABILITIES } from './capabilities/index.ts'
import { creditsFor, creditsLine, priceUnits, retargetToSelection, runAssistant, uncoveredParts, type AssistantDeps } from './pipeline.ts'
import { insertionPoints, resolveTargets } from './resolve.ts'
import { buildState, slideIndexText } from './state.ts'
import { elementOpsAnswer, intentSchema, objectsPrompt, understandPrompt, type Intent } from './understand.ts'
import { readingSchema } from './reading.ts'

/** The customer's deck: a cover, four slides in a row with the SAME picture + text layout (7-10), a pricing slide, a thank-you page. */
const theme = getTheme('cobalt')
const slide = (id: string, c: SlideContent, extra: Record<string, unknown> = {}) => ({ id, locked: false, validation: { status: 'passed' as const, issues: [] }, ...composeSlide(c, theme, '16:9', () => `${id}e${Math.random().toString(36).slice(2, 8)}`), ...extra })
const tb = (title: string): SlideContent => ({ layout: 'title-body', title, bullets: ['First point here', 'Second point here', 'Third point here'], speakerNotes: '', sources: [] })
const split = (title: string): SlideContent => ({ layout: 'split-image-text', title, bullets: ['One idea', 'Another idea', 'A third idea'], imagePrompt: 'scene', imageAlt: title, speakerNotes: '', sources: [] })
function deck(): Presentation {
  return {
    schemaVersion: 1, id: 'd', title: 'Kalam', aspectRatio: '16:9', language: 'en', theme, sources: [],
    slides: [
      slide('s1', { layout: 'title', title: 'A P J Abdul Kalam', subtitle: 'A life of service', speakerNotes: '', sources: [] }),
      slide('s2', tb('Early life')), slide('s3', tb('Education')), slide('s4', tb('Market size')), slide('s5', tb('Market trends')), slide('s6', tb('Rocket science')),
      slide('s7', split('Architect of Pokhran-II')), slide('s8', split('Scientific leadership')), slide('s9', split('Missile programme')), slide('s10', split('Presidency and legacy')),
      slide('s11', tb('Pricing plans'), { locked: true }),
      slide('s12', { layout: 'thank-you', title: 'Thank you', speakerNotes: '', sources: [] }),
    ],
  } as unknown as Presentation
}
const free = { features: { premiumTemplates: false } } as never
const pro = { features: { premiumTemplates: true } } as never

/** fake model calls: the understanding is given, writing answers are made by the test */
function fake(intent: Partial<Intent>, writer: (card: string, input: any, problems: boolean) => unknown = () => ({ slides: [] })) {
  const calls = { understand: 0, write: 0, cards: [] as string[], authorized: [] as number[] }
  const deps: AssistantDeps = {
    understand: async () => { calls.understand++; return intentSchema.parse({ kind: 'edit', clarity: 'act', ...intent }) },
    write: async (p, schema, _route, card) => {
      calls.write++; calls.cards.push(card)
      const input = JSON.parse(p.prompt.match(/<input>([\s\S]*?)<\/input>/)![1]!)
      return schema.parse(writer(card, input, Array.isArray(input.problems)))
    },
    authorize: async (u) => { calls.authorized.push(u) },
    newId: (() => { let i = 0; return () => `new${++i}` })(),
  }
  return { deps, calls }
}
const run = (intent: Partial<Intent>, writer?: Parameters<typeof fake>[1], o: Partial<Parameters<typeof runAssistant>[0]> = {}) => {
  const f = fake(intent, writer)
  return runAssistant({ doc: deck(), ent: pro, instruction: 'x', activeSlideId: 's2', ...o }, f.deps).then((out) => ({ out, calls: f.calls }))
}
/** a partly blocked request (a locked slide among the targets): the FIRST answer asks "do the rest?" with nothing written or charged; the result is the answer to "Yes, do the rest" (the same tasks, no model) */
const runProceed = async (intent: Partial<Intent>, writer?: Parameters<typeof fake>[1], o: Partial<Parameters<typeof runAssistant>[0]> = {}) => {
  const first = await run(intent, writer, o)
  if (first.out.kind !== 'ask') throw new Error(`expected the do-the-rest question first, got ${first.out.kind}`)
  expect(first.calls).toMatchObject({ write: 0, authorized: [] })
  const yes = first.out.question.options.find((x) => x.confirm?.kind === 'proceed')
  if (!yes) throw new Error('no do-the-rest option')
  const second = await run({}, writer, { ...o, confirm: yes.confirm as never })
  return { ...second, asked: first.out.question.text }
}
const done = (o: Awaited<ReturnType<typeof runAssistant>>) => { if (o.kind !== 'done') throw new Error(`expected done, got ${o.kind}`); return o }

describe('stage 1: the deck state is facts, not guesses', () => {
  it('focus: the slide on screen, and what the last answer changed', () => {
    const s = buildState(deck(), { activeSlideId: 's3', recent: [{ theme: false, slideIds: ['s12'], summary: ['Added a new slide at the end'] }] })
    expect(s.focus).toMatchObject({ current: 's3', lastChanged: ['s12'], lastChangeKind: 'slides', lastSummary: ['Added a new slide at the end'] })
    expect(slideIndexText(s).split('\n')[10]).toBe('11 | title-body | Pricing plans | bg #FFFFFF | locked')
  })
  it('the understanding prompt carries the slide index and focus, never the slides\' words, and stays small', () => {
    const s = buildState(deck(), { activeSlideId: 's7' })
    const p = understandPrompt(s, 'update layout of slides 7-10', [], { examples: false }) // the ALWAYS-sent part (the per-message examples have their own bound below and in catalogue.test.ts)
    const withExamples = understandPrompt(s, 'update layout of slides 7-10')
    expect(withExamples.prompt).toContain('<examples>')
    expect((withExamples.system.length + withExamples.prompt.length) / 4).toBeLessThan(3900 + 880) // (+20 on 2026-12-25: a third side on a comparison, app-requests.ts) (+70 on 2026-12-24: the items of a slide are its words, never objects) (+270 on 2026-12-24: the requests the app answers elsewhere are named to the model, app-requests.ts) (+30 on 2026-12-22: Morph text by word and the side an effect comes from, suite 174) (+40 on 2026-12-21: transform maxSlides and the fonts' heading/body names, docs/EDIT_WITH_AI_PROMPT_COVERAGE.md §7) (+40 on 2026-12-15: the hide_slide and qr_code family lines; +30 on 2026-12-18: slide_mode; owner-approved features)
    expect(p.prompt).toContain('7 | split-image-text | Architect of Pokhran-II')
    expect(p.prompt).not.toContain('One idea') // no slide text
    expect((p.system.length + p.prompt.length) / 4).toBeLessThan(4530) // (4510 until 2026-12-25: +20, a third side on a comparison, app-requests.ts) (4440 until 2026-12-24: +70, the items of a slide are its words, never objects) (4170 until 2026-12-24: +270 for the requests the app answers elsewhere, named to the model, app-requests.ts) (4140 until 2026-12-22: +30 for Morph text by word and the side an effect comes from, suite 174) (4095 until 2026-12-21: +45 for transform maxSlides and the fonts' heading/body names, docs/EDIT_WITH_AI_PROMPT_COVERAGE.md §7) (4070 until 2026-12-18: +25 for the slide_mode family line, owner-approved feature, docs/EDIT_WITH_AI_DESIGN_COPY_AND_SLIDE_MODE.md; the object-guide split below is still the next step) (4030 until 2026-12-15 late: +40 for the hide_slide and qr_code family lines, owner-approved features, docs/EDIT_WITH_AI_NEXT_FEATURES.md)  (4020 until 2026-12-15 evening: the element line's TEXT COLOUR hint "every slide = targets all" put BACK: trimming it on 2026-12-14 made "update the text color to red" change slide 1 only and say Done (real QA R02): do not trim it again; 4000 until 2026-12-15: four honest "cannot do" items (sound, live audience, 3D transitions, glowing text: owner QA, each was "done" as something nearby) added about 30, with other labels trimmed; 3950 until 2026-12-14: the icons family (icons and stickers, docs/ICONS.md) added about 48, after trimming a repeated phrase of the element line; 3900 until 2026-12-09: the palette family's exact "background" value ("use the dark green" could not be said before) added about 21, raised on purpose and only for that; 3850 until 2026-12-03 evening: the polish family (one slide made tidier, pass F) added about 48; 3780 until 2026-12-03: the background engine's values (overlay and its strength, darker/lighter, a gradient's direction, a picture's fit and position, reset) added about 60; 3730 until 2026-12-02 evening: the source_text family (the exact words of a page) added about 26; 3700 until 2026-12-02: the visual task's "all" value, for every chart / table of a source, added about 15; 3500 until 2026-11-26: the transform family's guide line added about 130) ≈ tokens: the cheap call stays cheap (the guide is the STATIC part of the prompt, which providers cache when it repeats; 4500 with timing, paths and picture shapes). NEXT TIME do not raise this: split the object-operations guide into a second call used only when the model picks the object family (docs/AI_EDIT_HONESTY_AND_SCENARIOS.md section 24). Every capability's guide text is sent with EVERY message (2600 before the object and brand families, 3000 before shapes/tables/charts, 3500 with transitions): raise this deliberately, per family, never silently. (2600 before the object and brand families, which add the closed list of object operations)
  })
})

describe('rule 12: a chart\'s LOOK vs its FIGURES, told only when a chart is in focus (P5)', () => {
  const chartOn = (dataset: boolean) => { const d = deck(); d.slides[6]!.elements.push({ type: 'chart', id: 'ch', x: 100, y: 100, width: 800, height: 500, rotation: 0, locked: false, zIndex: 9, opacity: 1, chartType: 'bar', labels: ['A', 'B'], series: [{ name: 'S', values: [1, 2] }], ...(dataset ? { datasetId: 'd1' } : {}) } as never); return d }
  it('a selected chart, or the one chart made from data on screen, adds rule 12 (and "made from data" in the selection); any other message gets the same short prompt as before', () => {
    const sel = understandPrompt(buildState(chartOn(true), { activeSlideId: 's7', selection: { slideIds: ['s7'], elementIds: ['ch'] } }), 'add the expenses too', [], { examples: false })
    expect(sel.system).toMatch(/12\. A CHART is selected: its LOOK .* NEVER palette; its FIGURES .* where "update"/)
    expect(sel.prompt).toMatch(/made from data; bar/)
    expect(understandPrompt(buildState(chartOn(true), { activeSlideId: 's7' }), 'add the expenses too', [], { examples: false }).system).toMatch(/12\. A CHART made from data is on the slide on screen/)
    // a plain chart on screen, nothing selected: no rule 12 (the chart is not what every message there is about)
    expect(understandPrompt(buildState(chartOn(false), { activeSlideId: 's7' }), 'make slide 7 shorter', [], { examples: false }).system).not.toMatch(/^12\./m)
    expect(understandPrompt(buildState(deck(), { activeSlideId: 's7' }), 'make slide 7 shorter', [], { examples: false }).system).not.toMatch(/^12\./m)
  })
})

describe('stage 3: references become real slides by code', () => {
  const s = buildState(deck(), { activeSlideId: 's2', recent: [{ theme: false, slideIds: ['s12'], summary: ['Added a new slide at the end'] }] })
  const r = (refs: any[], defaultToCurrent?: boolean) => resolveTargets(s, refs, { instruction: 'make it blue', defaultToCurrent })
  it('numbers, ranges, last N, current, what was just changed, all', () => {
    expect(r([{ by: 'range', from: 7, to: 10 }])).toMatchObject({ ok: true, ids: ['s7', 's8', 's9', 's10'] })
    expect(r([{ by: 'number', n: 3 }, { by: 'number', n: 5 }])).toMatchObject({ ids: ['s3', 's5'] })
    expect(r([{ by: 'last', count: 2 }])).toMatchObject({ ids: ['s11', 's12'] })
    expect(r([{ by: 'current' }])).toMatchObject({ ids: ['s2'] })
    expect(r([{ by: 'just_changed' }])).toMatchObject({ ids: ['s12'] })
    expect((r([{ by: 'all' }]) as { ids: string[] }).ids).toHaveLength(12)
  })
  it('a title: one match is that slide; several are a question with buttons; none is said plainly', () => {
    expect(r([{ by: 'title', text: 'thank you page' }])).toMatchObject({ ids: ['s12'] })
    expect(r([{ by: 'title', text: 'pokhran' }])).toMatchObject({ ids: ['s7'] })
    const ask = r([{ by: 'title', text: 'the market slide' }])
    expect(ask).toMatchObject({ ok: false, ask: { text: 'Which slide do you mean — slide 4 or slide 5?' } })
    expect((ask as any).ask.options.map((o: any) => o.label)).toEqual(['Slide 4 — Market size', 'Slide 5 — Market trends', 'All of them'])
    expect((ask as any).ask.options[0].reply).toBe('make it blue (slide 4)')
    expect(r([{ by: 'title', text: 'quantum physics' }])).toMatchObject({ ok: false, refuse: expect.stringMatching(/couldn't find a slide about "quantum physics"/) })
  })
  it('a slide number past the end is refused with the real count; no target means the slide on screen', () => {
    expect(r([{ by: 'number', n: 40 }])).toMatchObject({ ok: false, refuse: 'There is no slide 40 — this deck has 12 slides.' })
    expect(r([])).toMatchObject({ ids: ['s2'] })
    expect(r([], false)).toMatchObject({ ids: [] })
  })
  it('"This slide" mode: the selected slide is the target; a request naming ANOTHER slide is refused, never moved onto this one', () => {
    const one = buildState(deck(), { activeSlideId: 's3', onlySlideId: 's3' })
    expect(resolveTargets(one, [], { instruction: 'x' })).toMatchObject({ ok: true, ids: ['s3'] })
    expect(resolveTargets(one, [{ by: 'number', n: 3 }], { instruction: 'x' })).toMatchObject({ ok: true, ids: ['s3'] })
    expect(resolveTargets(one, [{ by: 'number', n: 9 }], { instruction: 'x' })).toMatchObject({ ok: false, refuse: expect.stringMatching(/Only the selected slide/) })
  })
  it('a position ("after slide 3") is resolved exactly, even in "This slide" mode, and never falls back to the slide on screen', () => {
    const one = buildState(deck(), { activeSlideId: 's3', onlySlideId: 's3' })
    expect(resolveTargets(one, [{ by: 'number', n: 6 }], { instruction: 'x', anchor: true })).toMatchObject({ ok: true, ids: ['s6'] })
    expect(resolveTargets(one, [{ by: 'added_by_task', task: 0 }], { instruction: 'x', anchor: true })).toMatchObject({ ok: false })
  })
  it('new slides go at the end, the start, after a slide, or spread through the middle in order', () => {
    expect(insertionPoints(s, 1, 'end')).toEqual(['s11']) // before the thank-you page (R18)
    expect(insertionPoints(s, 1, 'end', undefined, true)).toEqual(['s12']) // a closing slide asked for goes last
    expect(insertionPoints(s, 2, 'start')).toEqual([null, null])
    expect(insertionPoints(s, 1, 'after', 's3')).toEqual(['s3'])
    const spread = insertionPoints(s, 4, 'spread')
    expect(spread).toHaveLength(4)
    expect(spread).not.toContain('s12') // never after the closing slide
    expect(spread).not.toContain(null)
  })
})

describe('the pipeline: the real chats that went wrong', () => {
  it('"update layout of slides 7-10": four different layouts, the slides\' own words, one writing call', async () => {
    const { out, calls } = await run({ tasks: [{ family: 'layout', targets: [{ by: 'range', from: 7, to: 10 }], values: {} }] }, (card, input) => ({
      slides: input.slides.map((s: any, i: number) => ({ slideId: s.slideId, content: { layout: ['process', 'timeline', 'agenda', 'process'][i], title: s.content.title, ...(i === 2 ? { items: s.content.bullets.map((b: string) => ({ label: b })) } : { steps: s.content.bullets.map((b: string) => ({ label: b.slice(0, 20), detail: b })) }) } })),
    }))
    const r = done(out)
    expect(calls).toMatchObject({ understand: 1, write: 1, cards: ['layout'] })
    expect(r.compiled.edits.map((e) => [e.slideId, e.content.layout])).toEqual([['s7', 'process'], ['s8', 'timeline'], ['s9', 'agenda'], ['s10', 'process']])
    expect(r.compiled.applied).toContain('Changed slide 9 to the agenda layout')
    expect(r.units).toBe(4) // four slides written: the base edit + three more slides
  })
  it('the check catches "all the same layout" and retries ONCE naming the problem; still wrong = NOTHING is applied and the person is told why (never a claimed change that misses the request)', async () => {
    const same = (_c: string, input: any, problems: boolean) => ({ slides: input.slides.map((s: any, i: number) => ({ slideId: s.slideId, content: { layout: problems && i % 2 ? 'timeline' : 'process', title: s.content.title, steps: s.content.bullets.map((b: string) => ({ label: b, detail: b })) } })) })
    const fixed = await run({ tasks: [{ family: 'layout', targets: [{ by: 'range', from: 7, to: 10 }], values: {} }] }, same)
    expect(fixed.calls.write).toBe(2)
    expect(new Set(done(fixed.out).compiled.edits.map((e) => e.content.layout)).size).toBe(2)
    const never = await run({ tasks: [{ family: 'layout', targets: [{ by: 'range', from: 7, to: 10 }], values: {} }] }, (_c, input) => same(_c, input, false))
    expect(never.calls.write).toBe(2)
    const r = done(never.out)
    expect(r.compiled.edits).toEqual([]); expect(r.compiled.applied).toEqual([])
    expect(r.notes.join(' ')).toMatch(/^I couldn't do that \(all 4 slides came back with the same layout \(process\).*\), so nothing was changed for it\./)
  })
  it('"add thank you page" then "color should be brown": the colour goes on THAT page (focus), the deck palette is untouched', async () => {
    const recent = [{ theme: false, slideIds: ['s12'], summary: ['Added a new slide at the end'] }]
    const { out, calls } = await run({ tasks: [{ family: 'background', targets: [{ by: 'just_changed' }], values: { color: '#7C2D12' } }] }, undefined, { recent })
    const r = done(out)
    expect(calls.write).toBe(0) // done by code, no second model call
    expect(r.compiled.backgrounds).toEqual([{ slideId: 's12', color: '#7C2D12' }])
    expect(r.compiled.theme).toBeNull()
    expect(r.units).toBe(1)
  })
  it('one message, two tasks: "add a thank you page and make it brown" targets the slide the first task adds', async () => {
    const { out } = await run({ tasks: [
      { family: 'add_slide', targets: [], values: { count: 1, where: 'end', about: 'thank you' } },
      { family: 'background', targets: [{ by: 'added_by_task', task: 0 }], values: { color: '#7C2D12' } },
    ] }, () => ({ slides: [{ content: { layout: 'thank-you', title: 'Thank you', subtitle: 'Questions?' } }] }))
    const r = done(out)
    expect(r.compiled.additions).toMatchObject([{ id: 'new1', afterSlideId: 's12', content: { layout: 'thank-you' } }])
    expect(r.compiled.backgrounds).toEqual([{ slideId: 'new1', color: '#7C2D12' }])
  })
  it('"add 2 more slides" on a deck that ends with a thank-you page: content slides BEFORE it, and a second thank-you is written again as content (R18, 2026-12-15)', async () => {
    const { out } = await run({ tasks: [{ family: 'add_slide', targets: [], values: { count: 2, where: 'end' } }] }, (_c, _input, problems) => (problems
      ? { slides: [{ content: tb('Next steps') }] }
      : { slides: [{ content: tb('Outlook') }, { content: { layout: 'thank-you', title: 'Thank You', subtitle: 'Questions' } }] }))
    const r = done(out)
    expect(r.compiled.additions.map((a) => [a.afterSlideId, a.content.layout])).toEqual([['s11', 'title-body'], ['new1', 'title-body']])
  })
  it('a new slide with a figure found nowhere is written again once without it, not dropped (R27, 2026-12-15)', async () => {
    const asks: string[][] = []
    const { out } = await run({ tasks: [{ family: 'add_slide', targets: [], values: { count: 1, where: 'end', about: 'history' } }] }, (_c, input, problems) => { asks.push(input.problems ?? []); return problems
      ? { slides: [{ content: tb('Our history') }] }
      : { slides: [{ content: { ...tb('Our history'), bullets: ['Grew 45% a year', 'Grew fast'] } }] } })
    const r = done(out)
    expect(asks[1]?.join(' ')).toMatch(/figures \(45\) that are not in input\.deck/)
    expect(r.compiled.additions).toHaveLength(1)
  })
  it('a thank-you slide asked for ONLY IF MISSING when the deck already ends with one: said, not a second (LM05, 2026-12-15); asked plainly, it is added', async () => {
    const said = await run({ tasks: [{ family: 'add_slide', targets: [], values: { count: 1, where: 'end', about: 'thank you' } }] }, () => ({ slides: [{ content: { layout: 'thank-you', title: 'Thank you', subtitle: 'Questions?' } }] }), { instruction: 'add a thank you slide at the end if there is not one already' })
    expect(JSON.stringify(said.out)).toMatch(/already ends with a closing slide \(slide 12/)
    const again = await run({ tasks: [{ family: 'add_slide', targets: [], values: { count: 1, where: 'end', about: 'thank you' } }] }, () => ({ slides: [{ content: { layout: 'thank-you', title: 'Thank you', subtitle: 'Questions?' } }] }), { instruction: 'add a thank you slide at the end' })
    expect(done(again.out).compiled.additions).toHaveLength(1)
  })
  it('"add 2 slides after slide 3": both go after slide 3 in order (the second follows the first)', async () => {
    const { out } = await run({ tasks: [{ family: 'add_slide', targets: [], values: { count: 2, where: 'after', after: { by: 'number', n: 3 } } }] }, () => ({ slides: [{ content: tb('One') }, { content: tb('Two') }] }))
    expect(done(out).compiled.additions.map((a) => [a.id, a.afterSlideId])).toEqual([['new1', 's3'], ['new2', 'new1']])
  })
  it('text: "add 2 more points" that only rewords is retried once with the exact count; a locked slide among the targets is asked about FIRST, then left alone and said so', async () => {
    const { out, calls, asked } = await runProceed({ tasks: [{ family: 'text', targets: [{ by: 'number', n: 2 }, { by: 'number', n: 11 }], values: { request: 'add 2 more points', addPoints: 2 } }] }, (_c, input, problems) => ({
      slides: input.slides.map((s: any) => ({ slideId: s.slideId, content: { ...s.content, bullets: problems ? [...s.content.bullets, 'Four', 'Five'] : s.content.bullets.map((b: string) => `${b}!`) } })),
    }))
    const r = done(out)
    expect(calls.write).toBe(2)
    expect((r.compiled.edits[0]!.content as { bullets: string[] }).bullets).toHaveLength(5)
    expect(r.notes).toContain('Slide 11 is locked, so I left it alone.')
    expect(asked).toBe('I can do that for 1 slide, but not on slide 11 (locked). Nothing was changed yet. Shall I do the rest?')
  })
})

describe('the pipeline: questions, chat and refusals cost nothing', () => {
  it('chat, off-topic, a question about the deck, and a question back to the person run no task', async () => {
    expect((await run({ kind: 'chat' })).out).toEqual({ kind: 'chat' })
    expect((await run({ kind: 'off_topic' })).out).toEqual({ kind: 'off_topic' })
    expect((await run({ kind: 'question', answer: 'It has 12 slides.' })).out).toEqual({ kind: 'answer', text: 'It has 12 slides.' })
    const ask = await run({ clarity: 'ask', question: 'The whole deck, or only this slide?' })
    expect(ask.out).toEqual({ kind: 'ask', question: { text: 'The whole deck, or only this slide?', options: [] } })
    expect(ask.calls.authorized).toEqual([])
  })
  it('an ambiguous title asks BEFORE anything is charged or written', async () => {
    const { out, calls } = await run({ tasks: [{ family: 'text', targets: [{ by: 'title', text: 'market' }], values: { request: 'shorten it' } }] })
    expect(out.kind).toBe('ask')
    expect(calls).toMatchObject({ write: 0, authorized: [] })
  })
  it('price units (docs/MARGIN_POLICY.md): undo is free, code-only work and the first written slide are the base edit, each further written slide one more', () => {
    const c = (f: keyof typeof CAPABILITIES, estimate: number) => ({ cap: CAPABILITIES[f], estimate })
    expect(priceUnits([c('undo', 0)])).toBe(0)
    expect(priceUnits([c('palette', 0), c('background', 3)])).toBe(1) // code only, however many slides
    expect(priceUnits([c('text', 1)])).toBe(1)
    expect(priceUnits([c('text', 1), c('add_slide', 1)])).toBe(2)
    expect(priceUnits([c('text', 15)])).toBe(15) // a whole 15-slide rewrite: base + 14 further slides, never the flat price of one edit
    expect(priceUnits([c('palette', 0), c('text', 3)])).toBe(3)
  })
  it('credits for a message: one AI edit, then the slide price for each further written slide; said in the plan preview', async () => {
    expect(creditsFor(0, { edit: 4, slide: 3 })).toBe(0)
    expect(creditsFor(1, { edit: 4, slide: 3 })).toBe(4)
    expect(creditsFor(15, { edit: 4, slide: 3 })).toBe(46)
    expect(creditsFor(3, undefined)).toBeNull()
    expect(creditsLine(2, { edit: 4, slide: 3 })).toBe(' It uses 7 credits.')
  })
  it('credits are authorised once, after planning and before the writing call', async () => {
    const { calls } = await run({ tasks: [{ family: 'text', targets: [{ by: 'range', from: 2, to: 3 }], values: { request: 'shorter' } }] }, (_c, input) => ({ slides: input.slides.map((s: any) => ({ slideId: s.slideId, content: { ...s.content, title: 'Short' } })) }))
    expect(calls.authorized).toEqual([2])
  })
})

describe('one task failing never loses the others (docs/EDIT_WITH_AI_AUDIT.md, pass A)', () => {
  const down = () => new AIUnavailableError('All models failed', ['timeout'])
  const shorter = (fail: string) => (_c: string, input: any) => { if (input.slides.some((x: any) => x.slideId === fail)) throw down(); return { slides: input.slides.map((x: any) => ({ slideId: x.slideId, content: { ...x.content, title: 'Short' } })) } }
  const twoSlides = { tasks: [
    { family: 'text' as const, targets: [{ by: 'number' as const, n: 2 }], values: { request: 'shorter' }, phrase: 'shorten slide 2' },
    { family: 'text' as const, targets: [{ by: 'number' as const, n: 3 }], values: { request: 'shorter' }, phrase: 'shorten slide 3' },
  ] }
  it('two rewrites at once, the AI fails on one: the other is kept, the failed one is named and not charged', async () => {
    const { out, calls } = await run(twoSlides, shorter('s3'))
    const r = done(out)
    expect(r.compiled.edits.map((e) => e.slideId)).toEqual(['s2'])
    expect(r.refused.join(' ')).toMatch(/couldn't do "shorten slide 3": the AI service did not answer in time.*not charged/)
    expect(calls.authorized).toEqual([2]) // reserved for both before writing
    expect(r.units).toBe(1) // charged for what ran; the route gives the second slide's credits back
  })
  it('pass E: the failed part comes back to try again on its own, with its own words and the slide it was for (by id, so a moved slide is still found)', async () => {
    const { out } = await run(twoSlides, shorter('s3'))
    const r = done(out)
    expect(r.retry).toEqual([{ text: 'shorten slide 3', slideId: 's3' }])
    expect(r.refused.join(' ')).toMatch(/press Try again to run just that part/)
    // nothing failed: nothing to try again
    expect(done((await run(twoSlides, shorter('none'))).out).retry).toBeUndefined()
  })
  it('pass F: "make slide 2 more professional" tidies it by code (no model, no words changed) and offers the words as the next step, never rewriting them unasked', async () => {
    const d = deck()
    const s2 = d.slides[1]!
    s2.manual = true
    const base = s2.elements.find((e) => e.type === 'text')!
    s2.elements = [['pt', 'title', 104, 80, 34], ['pa', 'body', 118, 260, 30], ['pb', 'body', 96, 380, 32]].map(([id, role, x, y, fs]) => ({ ...base, id, role, x, y, width: 900, height: 90, fontSize: fs, locked: false, rotation: 0, paragraphs: [{ runs: [{ text: `words of ${id}` }] }] })) as never
    const { out, calls } = await run({ tasks: [{ family: 'polish', targets: [{ by: 'number', n: 2 }], values: {} }] }, undefined, { doc: d })
    const r = done(out)
    expect(calls.write).toBe(0)
    expect(r.applied).toEqual(['Tidied slide 2']) // without a line the route would answer "I couldn't do that"
    expect(r.slideOps.elementChanges.length).toBeGreaterThan(0)
    expect(r.slideOps.elementChanges.every((c) => c.slideId === 's2' && !('paragraphs' in (c.patch ?? {})))).toBe(true)
    expect(r.notes.join(' ')).toMatch(/Slide 2: lined up 2 boxes.*Every word is kept/)
    expect(r.later).toEqual(['Rewrite the words of slide 2 so they read more professionally'])
    expect(r.notes.join(' ')).not.toMatch(/a lot for one message/)
  })
  it('pass F: two sources that disagree on a figure are asked about before anything changes; the answer settles it; one source is never asked about', async () => {
    const material = [
      { id: 'src1', title: 'Annual report 2024', text: 'Revenue for 2024 was ₹4.2 cr, up from the year before.' },
      { id: 'src2', title: 'Investor update', text: 'In 2024 revenue reached ₹3.9 cr.' },
    ]
    const conflicts = [{ what: 'revenue in 2024', values: [{ value: '₹4.2 cr', source: 'src1' }, { value: '₹3.9 cr', source: 'src2' }] }]
    const writer = (_c: string, input: any) => ({ slides: input.slides.map((x: any) => ({ slideId: x.slideId, content: { ...x.content, title: 'Revenue in 2024' } })), conflicts })
    const task = { tasks: [{ family: 'text' as const, targets: [{ by: 'number' as const, n: 2 }], values: { request: 'add the 2024 revenue from my sources' }, phrase: 'add the 2024 revenue to slide 2' }] }
    const first = await run(task, writer, { material, instruction: 'add the 2024 revenue to slide 2' })
    if (first.out.kind !== 'ask') throw new Error(`expected the which-value question, got ${first.out.kind}`)
    expect(first.out.question.text).toBe('Your sources disagree on revenue in 2024: ₹4.2 cr in "Annual report 2024", but ₹3.9 cr in "Investor update". Which should I use? Nothing was changed yet.')
    const use = first.out.question.options[0]!
    expect(use.label).toBe('Use ₹4.2 cr')
    // the answer is the person's request with their choice: the writer is told, the same report is no longer a question, and the slide is written
    const second = await run(task, writer, { material, instruction: use.reply })
    expect(done(second.out).compiled.edits.map((e) => e.slideId)).toEqual(['s2'])
    // one source: no disagreement is possible, the report is ignored
    expect(done((await run(task, writer, { material: material.slice(0, 1), instruction: 'add the 2024 revenue to slide 2' })).out).compiled.edits.map((e) => e.slideId)).toEqual(['s2'])
  })
  it('every task fails: the message fails as before (the route says the AI is busy and charges nothing)', async () => {
    await expect(run(twoSlides, () => { throw down() })).rejects.toBeInstanceOf(AIUnavailableError)
  })
  it('an error that is not the AI service (a bug, a plan limit) still stops the whole message, as before', async () => {
    await expect(run(twoSlides, (_c, input) => { if (input.slides.some((x: any) => x.slideId === 's3')) throw new Error('bug'); return { slides: [] } })).rejects.toThrow('bug')
  })
  it('"add a thank you page and make it brown", the new slide could not be written: the colour is NOT put on the slide on screen', async () => {
    const { out } = await run({ tasks: [
      { family: 'add_slide', targets: [], values: { count: 1, where: 'end', about: 'thank you' } },
      { family: 'background', targets: [{ by: 'added_by_task', task: 0 }], values: { color: '#7C2D12' } },
      { family: 'text', targets: [{ by: 'number', n: 2 }], values: { request: 'shorter' } },
    ] }, (card, input) => { if (card !== 'text') throw down(); return { slides: input.slides.map((x: any) => ({ slideId: x.slideId, content: { ...x.content, title: 'Short' } })) } }, { confirm: undefined })
    // three changes are shown as a plan first; the answer to "Yes, go ahead" is what runs
    const plan = out.kind === 'ask' ? out.question.options.find((o) => o.confirm) : undefined
    const second = plan ? (await run({}, (card, input) => { if (card !== 'text') throw down(); return { slides: input.slides.map((x: any) => ({ slideId: x.slideId, content: { ...x.content, title: 'Short' } })) } }, { confirm: plan.confirm as never })).out : out
    const r = done(second)
    expect(r.compiled.backgrounds).toEqual([])
    expect(r.compiled.additions).toEqual([])
    expect(r.compiled.edits.map((e) => e.slideId)).toEqual(['s2'])
    expect(r.refused.join(' ')).toMatch(/new slide that part was meant for was not added/)
  })
})

describe('"Yes, go ahead" answers the deck as it was when asked (docs/EDIT_WITH_AI_AUDIT.md, pass A)', () => {
  const short = (_c: string, input: any) => ({ slides: input.slides.map((x: any) => ({ slideId: x.slideId, content: { ...x.content, title: 'Short' } })) })
  const ask = async () => {
    const first = await run({ tasks: [{ family: 'text', targets: [{ by: 'number', n: 2 }, { by: 'number', n: 11 }], values: { request: 'shorter' } }] }, short)
    if (first.out.kind !== 'ask') throw new Error('expected a question')
    return first.out.question.options.find((o) => o.confirm?.kind === 'proceed')!.confirm as any
  }
  it('the question carries the slide order and the slide on screen', async () => {
    const confirm = await ask()
    expect(confirm.at).toEqual({ slides: deck().slides.map((x) => x.id), current: 's2' })
  })
  it('a slide deleted before "Yes": nothing is done, nothing written, and the person is told why', async () => {
    const confirm = await ask()
    const d = deck(); d.slides.splice(0, 1) // slide 2 is now another slide
    const { out, calls } = await run({}, short, { confirm, doc: d })
    const r = done(out)
    expect(r.compiled.edits).toEqual([])
    expect(calls.write).toBe(0)
    expect(r.refused.join(' ')).toMatch(/added, moved or deleted since I asked/)
  })
  it('the same slides, words changed meanwhile: it goes ahead', async () => {
    const confirm = await ask()
    const { out } = await run({}, short, { confirm })
    expect(done(out).compiled.edits.map((e) => e.slideId)).toEqual(['s2'])
  })
  it('"this slide" is the slide the question was about, even if the person moved to another one before "Yes"', async () => {
    const confirm = { kind: 'proceed', tasks: [{ family: 'text', targets: [{ by: 'current' }], values: { request: 'shorter' } }], at: { slides: deck().slides.map((x) => x.id), current: 's3' } }
    const { out } = await run({}, short, { confirm: confirm as never, activeSlideId: 's5' })
    expect(done(out).compiled.edits.map((e) => e.slideId)).toEqual(['s3'])
  })
  it('an older page (no stamp) runs as before, numbers read on the deck as it is now (the reason for the stamp)', async () => {
    const { at: _at, ...confirm } = await ask()
    const d = deck(); d.slides.splice(0, 1)
    const { out } = await run({}, short, { confirm, doc: d })
    expect(done(out).compiled.edits.map((e) => e.slideId)).toEqual(['s3', 's12']) // "slides 2 and 11" are now other slides
  })
})

describe('the pipeline: slide management and looks, done by code', () => {
  it('delete, move, duplicate and lock produce exact editor changes; a locked slide is never deleted; the last slide never goes', async () => {
    const del = done((await runProceed({ tasks: [{ family: 'remove_slide', targets: [{ by: 'number', n: 4 }, { by: 'number', n: 11 }], values: {} }] })).out)
    expect(del.slideOps.removals).toEqual(['s4'])
    expect(del.notes).toContain('Slide 11 is locked, so I kept it.')
    expect(del.applied).toEqual(['Deleted slide 4'])
    const all = done((await run({ tasks: [{ family: 'remove_slide', targets: [{ by: 'all' }], values: {} }] }, undefined, { doc: { ...deck(), slides: deck().slides.filter((s) => !s.locked) } as Presentation })).out)
    expect(all.slideOps.removals).toEqual([])
    const mv = done((await run({ tasks: [{ family: 'move_slide', targets: [{ by: 'number', n: 6 }, { by: 'number', n: 7 }], values: { where: 'start' } }] })).out)
    expect(mv.slideOps.moves).toEqual([{ slideId: 's6', afterSlideId: null }, { slideId: 's7', afterSlideId: 's6' }])
    const dup = done((await run({ tasks: [{ family: 'duplicate_slide', targets: [{ by: 'number', n: 3 }], values: {} }] })).out)
    expect(dup.slideOps.duplicates).toEqual([{ slideId: 's3', newId: 'new1' }])
    const lock = done((await run({ tasks: [{ family: 'lock_slide', targets: [{ by: 'number', n: 2 }], values: { locked: true } }] })).out)
    expect(lock.slideOps.locks).toEqual([{ slideId: 's2', locked: true }])
  })
  it('deck look: a named template is found by code; a mood is chosen from the templates this plan allows; palette keeps what was not asked', async () => {
    const t = await run({ tasks: [{ family: 'template', targets: [], values: { mood: 'modern and dark' } }] }, (card, input) => ({ templateId: input.templates.find((x: string) => x.includes('|dark|'))!.split('|')[0] }), { ent: free })
    expect(t.calls.cards).toEqual(['template'])
    expect(done(t.out).compiled.theme).not.toBeNull()
    const dark = done((await run({ tasks: [{ family: 'palette', targets: [], values: { mode: 'dark' } }] })).out)
    expect(dark.compiled.applied[0]).toMatch(/New dark colour scheme/)
    // "use the dark green": the exact colour becomes the background of the deck; and a very dark colour given as the MAIN colour is said to have been lightened, never silently changed
    const green = done((await run({ tasks: [{ family: 'palette', targets: [], values: { background: '#023020', primary: '#4FF8BD' } }] })).out)
    expect(green.compiled.theme?.colors.background.toUpperCase()).toBe('#023020')
    expect(green.compiled.applied[0]).toMatch(/dark colour scheme with the background #023020/)
    const asText = done((await run({ tasks: [{ family: 'palette', targets: [], values: { primary: '#023020', mode: 'dark' } }] })).out)
    expect(asText.notes.join(' ')).toMatch(/#023020 is too dark to read as a headline colour on a dark slide.*ask for it as the background/)
  })
  it('"This slide" mode: "delete slide 5" deletes nothing (the selected slide is never taken instead)', async () => {
    const r = done((await run({ tasks: [{ family: 'remove_slide', targets: [{ by: 'number', n: 5 }], values: {} }] }, undefined, { onlySlideId: 's3' })).out)
    expect(r.slideOps.removals).toEqual([])
    expect(r.notes[0]).toMatch(/Only the selected slide/)
  })
  it('removing the pictures of a locked slide is skipped and said so, never reported as done', async () => {
    const r = done((await run({ tasks: [{ family: 'picture', targets: [{ by: 'number', n: 11 }], values: { remove: true } }] })).out)
    expect(r.slideOps.clearPictures).toEqual([])
    expect(r.applied).toEqual([])
    expect(r.notes).toContain('Slide 11 is locked; skipped.')
  })
  it('whole-deck changes are refused in "This slide" mode, with a note', async () => {
    const r = done((await run({ tasks: [{ family: 'palette', targets: [], values: { mode: 'dark' } }] }, undefined, { onlySlideId: 's3' })).out)
    expect(r.compiled.theme).toBeNull()
    expect(r.notes[0]).toMatch(/Only the selected slide/)
  })
  it('pictures: a free photo by default, a paid proposal only when asked for AI; removing the picture of a picture + text slide keeps its words', async () => {
    const photo = done((await run({ tasks: [{ family: 'picture', targets: [{ by: 'number', n: 2 }], values: { source: 'photo', placement: 'background', subject: 'city skyline' } }] })).out)
    expect(photo.compiled.photos).toMatchObject([{ slideId: 's2', placement: 'background', query: 'city skyline' }])
    const ai = done((await run({ tasks: [{ family: 'picture', targets: [{ by: 'number', n: 2 }], values: { source: 'ai', placement: 'floating' } }] })).out)
    expect(ai.compiled.images).toHaveLength(1)
    const rm = done((await run({ tasks: [{ family: 'picture', targets: [{ by: 'number', n: 7 }], values: { remove: true } }] })).out)
    expect(rm.compiled.edits[0]).toMatchObject({ slideId: 's7', content: { layout: 'title-body', title: 'Architect of Pokhran-II' } })
    expect(rm.slideOps.clearPictures).toEqual([]) // (the layout switch alone takes the picture off: one promise, one check, no "had no picture" note)
  })
  it('"remove the background of this image" is never taken for removing the image: the picture is KEPT and asked to be cut out; a slide with no picture says so', async () => {
    const doc = deck() as unknown as { slides: { elements: unknown[] }[] }
    const img = (id: string, w: number, h: number, extra: object = {}) => ({ type: 'image', id, x: 0, y: 0, width: w, height: h, rotation: 0, locked: false, zIndex: 1, opacity: 1, src: `https://example.test/${id}.jpg`, alt: '', ...extra })
    doc.slides[1]!.elements = [img('small', 100, 100), img('big', 800, 600), img('decor', 900, 900, { decorative: true }), img('hidden', 500, 500, { opacity: 0 })]
    const f = fake({ tasks: [{ family: 'picture', targets: [{ by: 'number', n: 2 }], values: { cutout: true } }] })
    const r = done(await runAssistant({ doc: doc as never, ent: pro, instruction: 'x', activeSlideId: 's2' }, f.deps))
    expect(r.slideOps.clearPictures).toEqual([])
    expect(r.compiled.edits).toEqual([])
    expect(r.slideOps.cutouts.map((c) => c.elementId)).toEqual(['big', 'small']) // the main pictures, biggest first; never the decoration or a hidden copy
    expect(r.slideOps.cutouts[0]).toMatchObject({ slideId: 's2', url: 'https://example.test/big.jpg' })
    const none = done((await run({ tasks: [{ family: 'picture', targets: [{ by: 'number', n: 7 }], values: { cutout: true } }] })).out)
    expect(none.slideOps.cutouts).toEqual([])
    expect(none.notes.join(' ')).toMatch(/no picture to remove the background of/)
  })
  it('"remove the picture" on a Morph template slide is never reported as done (its pictures belong to the template design)', async () => {
    const doc = deck() as unknown as { slides: { layoutId: string }[] }
    doc.slides[1]!.layoutId = 'morph-template'
    const f = fake({ tasks: [{ family: 'picture', targets: [{ by: 'number', n: 2 }], values: { remove: true } }] })
    const r = done(await runAssistant({ doc: doc as never, ent: pro, instruction: 'x', activeSlideId: 's2' }, f.deps))
    expect(r.slideOps.clearPictures).toEqual([])
    expect(r.applied).toEqual([])
    expect(r.notes.join(' ')).toMatch(/Morph design/)
  })
  it('"undo that" after a MOVE or a DELETE works even when the model scopes it to "that slide" (the dead end seen in the 1,500-user test)', async () => {
    for (const summary of ['Moved slide 3 to the end', 'Deleted slide 4']) {
      const r = done((await run({ tasks: [{ family: 'undo', targets: [{ by: 'just_changed' }], values: { part: 'slide' } }] }, undefined, { recent: [{ theme: false, slideIds: ['s3'], summary: [summary] }] })).out)
      expect(r.compiled.reverts, summary).toEqual([{ change: 0, part: 'all' }])
      expect(r.notes, summary).toEqual([])
    }
  })
  it('undo with nothing to put back says so; with a recorded change it is a free revert', async () => {
    const none = done((await run({ tasks: [{ family: 'undo', targets: [], values: {} }] })).out)
    expect(none.notes[0]).toMatch(/no earlier change of mine/)
    const back = done((await run({ tasks: [{ family: 'undo', targets: [], values: {} }] }, undefined, { recent: [{ theme: true, slideIds: [], summary: ['New dark colour scheme'] }] })).out)
    expect(back.compiled.reverts).toEqual([{ change: 0, part: 'all' }])
    expect(back.units).toBe(0)
  })
})

describe('writer answers are accepted slide by slide', () => {
  const steps = (s: any) => ({ layout: Number(String(s.slideId).slice(1)) % 2 ? 'timeline' : 'process', title: s.content.title, steps: s.content.bullets.map((b: string) => ({ label: b.slice(0, 20), detail: b })) })
  const broken = { layout: 'comparison', title: 'x', left: { heading: 'a', bullets: ['b'] } } // the "right" side is missing
  const layoutTask: Partial<Intent> = { tasks: [{ family: 'layout', targets: [{ by: 'range', from: 7, to: 10 }], values: {} }] }

  it('one invalid slide of four does not throw the others away: only that one is asked again, with the reason, and then all four are applied', async () => {
    const seen: any[] = []
    const { out, calls } = await run(layoutTask, (_c, input, problems) => {
      seen.push(input)
      return { slides: input.slides.map((s: any, i: number) => ({ slideId: s.slideId, content: !problems && s.slideId === 's9' ? broken : steps(s) })) }
    })
    expect(calls.write).toBe(2)
    expect(seen[0].slides).toHaveLength(4)
    expect(seen[1].slides.map((s: any) => s.slideId)).toEqual(['s9'])
    expect(seen[1].problems[0]).toMatch(/^Slide 9 was rejected: right: /)
    expect(done(out).compiled.edits.map((e) => e.slideId)).toEqual(['s7', 's8', 's9', 's10'])
  })
  it('a slide that stays invalid is named and left as it was; the other three are still applied (it used to fail the whole answer as "AI busy")', async () => {
    const { out, calls } = await run(layoutTask, (_c, input) => ({ slides: input.slides.map((s: any) => ({ slideId: s.slideId, content: s.slideId === 's8' ? broken : steps(s) })) }))
    const r = done(out)
    expect(calls.write).toBe(3) // (the first try and two more for the slide that stays broken)
    expect(r.compiled.edits.map((e) => e.slideId)).toEqual(['s7', 's9', 's10'])
    expect(r.notes.join(' ')).toMatch(/Slide 8: I couldn't do that \(.+\), so I left it as it was\./) // (with the reason, so a person can act on it)
  })
  it('a slide that was not returned at all, or came back without its layout change, is asked for again like an invalid one', async () => {
    const { out, calls } = await run(layoutTask, (_c, input, problems) => ({ slides: input.slides.filter((s: any) => problems || s.slideId !== 's10').map((s: any) => ({ slideId: s.slideId, content: !problems && s.slideId === 's7' ? s.content : steps(s) })) }))
    expect(calls.write).toBe(2)
    expect(done(out).compiled.edits).toHaveLength(4)
  })
  it('a text edit that changes the slide\'s layout is refused and asked again; the writer is told each slide\'s exact point limit', async () => {
    const seen: any[] = []
    const { out, calls } = await run({ tasks: [{ family: 'text', targets: [{ by: 'number', n: 2 }], values: { request: 'rewrite' } }] }, (_c, input, problems) => {
      seen.push(input)
      return { slides: input.slides.map((s: any) => ({ slideId: s.slideId, content: problems ? { ...s.content, title: 'New title' } : { layout: 'quote', quote: 'q' } })) }
    })
    expect(calls.write).toBe(2)
    expect(seen[0].slides[0].limits).toEqual({ maxPointsPerList: 6 })
    expect(seen[1].problems[0]).toMatch(/must keep the title-body layout \(you returned quote\)/)
    expect(done(out).compiled.edits[0]!.content).toMatchObject({ layout: 'title-body', title: 'New title' })
  })
  it('new slides: the invalid ones are asked for again (only those), the valid ones are kept, and a shortfall is said plainly', async () => {
    const asked: number[] = []
    const good = (i: number) => ({ content: tb(`Slide ${i}`) })
    const { out } = await run({ tasks: [{ family: 'add_slide', targets: [], values: { count: 3, where: 'end', about: 'more' } }] }, (c, input) => { if (c === 'ground_audit') return { unsupported: [] }; asked.push(input.count); return { slides: input.count === 3 ? [good(1), { content: broken }, good(3)] : [good(2)] } })
    expect(asked).toEqual([3, 1])
    expect(done(out).compiled.additions).toHaveLength(3)
    const stuck = await run({ tasks: [{ family: 'add_slide', targets: [], values: { count: 2, where: 'end', about: 'more' } }] }, (_c, input) => ({ slides: input.count === 2 ? [good(1), { content: broken }] : [{ content: broken }] }))
    expect(done(stuck.out).compiled.additions).toHaveLength(1)
    expect(done(stuck.out).notes).toContain('I could only make 1 of the 2 slides you asked for.')
  })
  it('figures are traced against the deck AS IT IS and the person\'s own words: a chart whose numbers appear only in the slide being added is refused; typed figures pass', async () => {
    const chartOf = (values: number[]) => ({ layout: 'chart', title: 'Market share', chartType: 'pie', labels: ['A', 'B', 'C', 'D'], series: [{ name: 'Share', values }], unit: '%', takeaway: 'We lead the market', speakerNotes: '', sources: [] })
    const mk = (instruction: string) => runAssistant({ doc: deck(), ent: pro, instruction, activeSlideId: 's2' }, fake({ tasks: [{ family: 'add_slide', targets: [], values: { count: 1, where: 'end', about: 'market share', layout: 'chart' } }] }, () => ({ slides: [{ content: chartOf([17, 31, 23, 29]) }] })).deps)
    const invented = done(await mk('add a pie chart of our market share'))
    expect(invented.compiled.additions).toEqual([])
    expect(invented.notes.join(' ')).toMatch(/figures .* are not in your message, your deck or your sources/)
    const given = done(await mk('add a pie chart: 17% A, 31% B, 23% C and 29% D'))
    expect(given.compiled.additions).toHaveLength(1)
  })
  it('a slide built from the person\'s OWN uploaded template keeps its design: a layout change is refused with the reason, and nothing is reported as done', async () => {
    const doc = deck() as unknown as { slides: { fromFile?: boolean }[] }
    doc.slides[1]!.fromFile = true
    const f = fake({ tasks: [{ family: 'layout', targets: [{ by: 'number', n: 2 }], values: { layout: 'timeline' } }] })
    const r = done(await runAssistant({ doc: doc as never, ent: pro, instruction: 'x', activeSlideId: 's2' }, f.deps))
    expect(r.applied).toEqual([])
    expect(r.compiled.edits).toEqual([])
    expect(r.notes.join(' ')).toMatch(/your own template/)
  })
  it('"use my coffee photo" when the model only says "latest": the upload the person NAMED is used, not the newest; with no name said, the newest', async () => {
    const mk = (instruction: string) => {
      const doc = deck() as unknown as { slides: { elements: unknown[] }[] }
      doc.slides[1]!.elements = [{ type: 'image', id: 'only', x: 0, y: 0, width: 600, height: 400, rotation: 0, locked: false, zIndex: 1, opacity: 1, src: 'https://example.test/old.jpg', alt: 'old' }]
      const f = fake({ tasks: [{ family: 'picture', targets: [{ by: 'number', n: 2 }], values: { replace: 'latest' } }] })
      return runAssistant({ doc: doc as never, ent: pro, instruction, activeSlideId: 's2', uploads: [{ id: 'u1', url: 'https://x.test/tea.png', name: 'tea leaves' }, { id: 'u2', url: 'https://x.test/coffee.png', name: 'coffee beans' }] } as never, f.deps)
    }
    expect(done(await mk('use my coffee photo here')).slideOps.swaps[0]?.url).toBe('https://x.test/coffee.png')
    const newest = done(await mk('use my latest upload'))
    expect(newest.slideOps.swaps[0]?.url).toBe('https://x.test/tea.png')
  })
  it('addressIsInMessage: the website the model passes must be written in the person\'s own message', async () => {
    const { addressIsInMessage } = await import('./capabilities/look.ts')
    expect(addressIsInMessage('acme.com', 'match the brand of acme.com')).toBe(true)
    expect(addressIsInMessage('https://www.acme.com/about', 'use https://acme.com for the style')).toBe(true)
    expect(addressIsInMessage('www.Acme.com', 'make it look like WWW.ACME.COM please')).toBe(true)
    expect(addressIsInMessage('acme.com', 'match the brand of my company website')).toBe(false) // invented by the model
    expect(addressIsInMessage('acme', 'match acme')).toBe(false) // not an address
    expect(addressIsInMessage('acme.com', 'match the brand of notacme.org')).toBe(false)
    expect(addressIsInMessage('acme.com', 'match the brand of notacme.com')).toBe(false)
    expect(addressIsInMessage('acme.com', 'match the brand of mail.acme.com.')).toBe(true)
  })

  describe('"I can\'t do that yet" is never a mistake: a second look at what CAN be done', () => {
    const answers = (list: Partial<Intent>[]) => { let n = 0; const seen: string[] = []; const base = fake({}); const deps: AssistantDeps = { ...base.deps, understand: async (p) => { seen.push(p.prompt); return intentSchema.parse({ kind: 'edit', clarity: 'act', ...list[Math.min(n++, list.length - 1)] }) } }; return { deps, seen, calls: () => n } }
    it('only unsupported parts: the model is asked once more with the real capability list, and a task it finds is used', async () => {
      const a = answers([{ unsupported: ['lock slide 2'] }, { tasks: [{ family: 'lock_slide', targets: [{ by: 'number', n: 2 }], values: { locked: true } }] }])
      const r = done(await runAssistant({ doc: deck(), ent: pro, instruction: 'protect slide 2', activeSlideId: 's1' }, a.deps))
      expect(a.calls()).toBe(2)
      expect(a.seen[1]).toMatch(/<second look>[\s\S]*lock or unlock slides[\s\S]*<\/second look>/)
      expect(r.slideOps.locks).toHaveLength(1)
      expect(r.notes.join(' ')).not.toMatch(/can't do that yet/)
    })
    it('when nothing fits it stays unsupported, said by code', async () => {
      const a = answers([{ unsupported: ['play music'] }])
      const r = done(await runAssistant({ doc: deck(), ent: pro, instruction: 'play music', activeSlideId: 's1' }, a.deps))
      expect(a.calls()).toBe(3) // the plan, the second look, and the third look a refusal with no task at all gets (suite 168 E30, 2026-12-22)
      expect(r.notes.join(' ')).toMatch(/I can't do that yet: play music/)
      expect(r.applied).toEqual([])
    })
    it('a task found BESIDE an "I can\'t" part also gets the second look (a false "I can\'t" next to real work is still false); the second look only replaces the answer when it keeps every task and refuses less; nothing unsupported = never asked again', async () => {
      const lock = { family: 'lock_slide' as const, targets: [{ by: 'number' as const, n: 2 }], values: { locked: true } }
      const a = answers([{ tasks: [lock], unsupported: ['play music'] }, { tasks: [lock], unsupported: ['play music'] }])
      const out = await runAssistant({ doc: deck(), ent: pro, instruction: 'lock slide 2 and play music', activeSlideId: 's1' }, a.deps)
      expect(a.calls()).toBe(2)
      expect(out.kind === 'done' && out.refused.join(' ')).toMatch(/music/) // still said, as it really is not possible
      const c = answers([{ tasks: [lock], unsupported: ['make a chart from my sheet'] }, { tasks: [lock, { family: 'visual' as const, targets: [], values: { make: ['chart'] } }], unsupported: [] }])
      const out2 = await runAssistant({ doc: deck(), ent: pro, instruction: 'lock slide 2 and make a chart from my sheet', activeSlideId: 's1' }, c.deps)
      expect(out2.kind === 'done' && out2.refused.join(' ')).not.toMatch(/can.t do that yet/)
      const b = answers([{ kind: 'chat' }])
      await runAssistant({ doc: deck(), ent: pro, instruction: 'hi', activeSlideId: 's1' }, b.deps)
      expect(b.calls()).toBe(1)
    })
  })

  describe('a big message is done step by step', () => {
    it('does the first parts, names the rest in the person\'s words, and offers them as the next step', async () => {
      const t = (n: number, phrase: string) => ({ family: 'background' as const, targets: [{ by: 'number' as const, n }], values: { color: '#112233' }, phrase })
      // (three or more changes are shown as a plan first: the plan names the first ten and the rest for the next step; "Go ahead" does the ten and still offers the rest)
      const { out, asked } = await runProceed({ tasks: Array.from({ length: 12 }, (_, i) => t(1 + (i % 10), `slide ${i + 1} dark`)) })
      expect(asked).toMatch(/^I'll make these 10 changes:\n1\. slide 1 dark\n(.*\n){8}10\. slide 10 dark\nThen, in the next step: slide 11 dark; slide 12 dark\.\nNothing has changed yet\. Go ahead\?$/)
      const r = done(out)
      expect(r.later).toEqual(['slide 11 dark', 'slide 12 dark'])
      expect(r.notes.join(' ')).toMatch(/step by step: the first 10 parts are done here. Still to do: slide 11 dark; slide 12 dark\./)
      expect(r.compiled.backgrounds).toHaveLength(10) // only ten were done
    })
    it('two changes in one message are done at once; three or more are shown as a plan first and nothing runs or is charged before Go ahead', async () => {
      const t = (n: number) => ({ family: 'background' as const, targets: [{ by: 'number' as const, n }], values: { color: '#112233' }, phrase: `slide ${n} dark` })
      expect(done((await run({ tasks: [t(1), t(2)] })).out).compiled.backgrounds).toHaveLength(2)
      const three = await run({ tasks: [t(1), t(2), t(3)] })
      expect(three.out.kind).toBe('ask'); expect(three.calls).toMatchObject({ write: 0, authorized: [] })
    })
    it('a message within the limit has nothing left over', async () => {
      const { out } = await run({ tasks: [{ family: 'background', targets: [{ by: 'number', n: 1 }], values: { color: '#112233' } }] })
      expect(done(out).later).toBeUndefined()
    })
  })

  describe('object tasks are decided in a second step', () => {
    const picDeck = () => { const d = deck() as unknown as { slides: { elements: unknown[] }[] }; d.slides[1]!.elements = [{ type: 'image', id: 'only', x: 100, y: 100, width: 600, height: 400, rotation: 0, locked: false, zIndex: 1, opacity: 1, src: 'https://example.test/a.jpg', alt: 'a', fit: 'cover', clip: 'none' }]; return d as never }
    const twoStep = (stage1: Partial<Intent>, stage2: unknown) => { const seen = { one: [] as string[], two: [] as string[] }; const base = fake({}); const deps: AssistantDeps = { ...base.deps, understand: async (p) => { seen.one.push(p.system); return intentSchema.parse({ kind: 'edit', clarity: 'act', ...stage1 }) }, understandOps: async (p) => { seen.two.push(p.system + '\n' + p.prompt); return elementOpsAnswer.parse(stage2) as never } }; return { deps, seen } }
    it('step 1 only says "objects"; step 2 (with the full operation list) says which and what, and the change is made', async () => {
      const a = twoStep({ tasks: [{ family: 'element', targets: [{ by: 'number', n: 2 }], values: {} }] }, { tasks: [{ index: 0, elements: [{ by: 'type', type: 'image' }], ops: [{ op: 'picture_style', clip: 'circle' }] }] })
      const r = done(await runAssistant({ doc: picDeck(), ent: { features: { advancedEditor: true } } as never, instruction: 'make the picture a circle', activeSlideId: 's2' }, a.deps))
      expect(a.seen.two).toHaveLength(1)
      expect(a.seen.two[0]).toMatch(/picture_style/); expect(a.seen.two[0]).toMatch(/"index":0/)
      expect(a.seen.one[0]).not.toMatch(/picture_style|table_order|chart_value|add_shape/) // the long operation list is NOT in the first prompt
      expect(r.slideOps.elementChanges).toHaveLength(1)
      expect(r.slideOps.elementChanges[0]!.patch).toMatchObject({ clip: 'circle' })
    })
    it('a plan limit is refused with the reason AND the upgrade offer; a rule or a switch is not an upgrade', async () => {
      const mk = () => twoStep({ tasks: [{ family: 'element', targets: [{ by: 'number', n: 2 }], values: {} }] }, { tasks: [{ index: 0, elements: [{ by: 'type', type: 'image' }], ops: [{ op: 'picture_style', clip: 'circle' }] }] })
      const a = mk()
      const r = await runAssistant({ doc: picDeck(), ent: { features: { advancedEditor: false } } as never, instruction: 'make the picture a circle', activeSlideId: 's2' }, a.deps)
      expect(r).toMatchObject({ kind: 'done' })
      expect((r as { notes: string[] }).notes.join(' ')).toMatch(/advanced editor, which your plan does not include/)
      expect((r as { upgrade?: string }).upgrade).toMatch(/advanced editor/)
      const b = mk()
      const ok = await runAssistant({ doc: picDeck(), ent: { features: { advancedEditor: true } } as never, instruction: 'make the picture a circle', activeSlideId: 's2' }, b.deps)
      expect((ok as { upgrade?: string }).upgrade).toBeUndefined()
    })
    it('a listed id becomes its sentence with the way forward; free words keep the plain sentence', async () => {
      const a = twoStep({ tasks: [{ family: 'element', targets: [{ by: 'number', n: 2 }], values: {} }] }, { tasks: [{ index: 0, unsupported: 'hand_path' }] }) // (chart styling is supported now: a still-unsupported listed id)
      const r = await runAssistant({ doc: picDeck(), ent: { features: { advancedEditor: true } } as never, instruction: 'draw a path for the box by hand', activeSlideId: 's2' }, a.deps)
      const text = (r as { notes: string[] }).notes.join(' ')
      expect(text).toMatch(/draw a motion path by hand/)
      expect(text).toMatch(/Draw it in the Animation pane/)
      const b = twoStep({ tasks: [{ family: 'element', targets: [{ by: 'number', n: 2 }], values: {} }] }, { tasks: [{ index: 0, unsupported: 'other', said: 'spin the slide in 3D' }] })
      const r2 = await runAssistant({ doc: picDeck(), ent: { features: { advancedEditor: true } } as never, instruction: 'spin the slide in 3D', activeSlideId: 's2' }, b.deps)
      expect((r2 as { notes: string[] }).notes.join(' ')).toMatch(/I can't do that yet: spin the slide in 3D\./)
    })
    it('an id that is not on the list is not an error: it becomes "other" with the model\'s own words', () => {
      const bad = elementOpsAnswer.parse({ tasks: [{ index: 0, unsupported: 'chart_legend' }] }).tasks[0]!
      expect(bad).toMatchObject({ unsupported: 'other', said: 'chart_legend' })
      expect(elementOpsAnswer.parse({ tasks: [{ index: 0, unsupported: 'hand_path' }] }).tasks[0]).toMatchObject({ unsupported: 'hand_path' })
    })
    it('a question from step 2 is asked as it is, and nothing is changed', async () => {
      const a = twoStep({ tasks: [{ family: 'element', targets: [{ by: 'number', n: 2 }], values: {} }] }, { tasks: [{ index: 0, ask: 'Which picture do you mean?' }] })
      const out = await runAssistant({ doc: picDeck(), ent: { features: { advancedEditor: true } } as never, instruction: 'make it a circle', activeSlideId: 's2' }, a.deps)
      expect(out).toMatchObject({ kind: 'ask', question: { text: 'Which picture do you mean?' } })
    })
    it('step 2 is not asked for anything that is not an object task, or when step 1 already gave operations', async () => {
      const a = twoStep({ tasks: [{ family: 'lock_slide', targets: [{ by: 'number', n: 2 }], values: { locked: true } }] }, { tasks: [{ index: 0, ops: [{ op: 'delete' }] }] })
      await runAssistant({ doc: deck(), ent: pro, instruction: 'lock slide 2', activeSlideId: 's1' }, a.deps)
      expect(a.seen.two).toHaveLength(0)
      const b = twoStep({ tasks: [{ family: 'element', targets: [{ by: 'number', n: 2 }], values: { elements: [{ by: 'type', type: 'image' }], ops: [{ op: 'delete' }] } }] }, { tasks: [{ index: 0, ops: [{ op: 'delete' }] }] })
      await runAssistant({ doc: picDeck(), ent: { features: { advancedEditor: true } } as never, instruction: 'delete the picture', activeSlideId: 's2' }, b.deps)
      expect(b.seen.two).toHaveLength(0)
    })
    it('the object prompt carries the selection and counts, and the first prompt is a fraction of what it was', () => {
      const st = buildState(deck(), { activeSlideId: 's2' })
      const one = understandPrompt(st, 'x'), two = objectsPrompt(st, 'x', [{ index: 0, targets: [] }])
      const tokens = (p: { system: string; prompt: string }) => (p.system.length + p.prompt.length) / 4
      expect(tokens(one)).toBeLessThan(4520) // (+20 on 2026-12-25: a third side on a comparison, app-requests.ts; +70 on 2026-12-24: the items of a slide are its words, never objects; +270 on 2026-12-24: the requests the app answers elsewhere, app-requests.ts, named to the model so any wording and language is understood; the same bound as stage 1's prompt test: +40 on 2026-12-15 for the hide_slide and qr_code lines, +25 on 2026-12-18 for slide_mode)
      expect(two.prompt).toMatch(/"selected"/); expect(two.prompt).toMatch(/objectsOnCurrentSlide/)
    })
  })
})

describe('W0 slice 1: "done" means the REQUEST is met (real chats: "5 points total in timeline", "add more content", "add 2 more in both side")', () => {
  const timeline = (n: number): SlideContent => ({ layout: 'timeline', title: 'Academic Pursuits', steps: Array.from({ length: n }, (_, i) => ({ label: `Step ${i + 1}`, detail: `What happened in step ${i + 1}` })), speakerNotes: '', sources: [] } as unknown as SlideContent)
  const withTimeline = () => { const d = deck(); d.slides[2] = slide('s3', timeline(4)) as never; return d }
  const textTask = (values: Record<string, unknown>, n = 3): Partial<Intent> => ({ tasks: [{ family: 'text', targets: [{ by: 'number', n }], values: { request: 'change the text', ...values } }] })
  const editOf = (r: ReturnType<typeof done>, id: string) => r.compiled.edits.find((e) => e.slideId === id)?.content as any

  it('"also add 5 points total in timeline": the writer is told exactly 5; 4 steps is NOT accepted (retried with the reason), 5 is applied', async () => {
    const seen: any[] = []
    const { out, calls } = await run(textTask({ totalPoints: 5 }), (_c, input, problems) => { seen.push(input); return { slides: [{ slideId: 's3', content: problems ? timeline(5) : { ...timeline(4), title: 'Reworded' } }] } }, { doc: withTimeline() })
    expect(seen[0].slides[0].goal).toEqual({ points: { steps: 5 } })
    expect(seen[1].problems[0]).toMatch(/Slide 3 was rejected: it has 4 points; it needs exactly 5/)
    expect(calls.write).toBe(2)
    expect(editOf(done(out), 's3').steps).toHaveLength(5)
  })
  it('a writer that never reaches the goal: the slide is NOT changed and the reply says why (it used to say "Done — rewrote slide 4")', async () => {
    const { out } = await run(textTask({ totalPoints: 5 }), () => ({ slides: [{ slideId: 's3', content: { ...timeline(4), title: 'Reworded' } }] }), { doc: withTimeline() })
    const r = done(out)
    expect(r.compiled.edits).toEqual([]); expect(r.compiled.applied).toEqual([])
    expect(r.notes.join(' ')).toMatch(/Slide 3: I couldn't do that \(it has 4 points; it needs exactly 5\), so I left it as it was\./)
  })
  it('more than the layout holds ("8 points" on a timeline that holds 6): asked BEFORE writing, nothing written, nothing charged', async () => {
    const { out, calls } = await run(textTask({ totalPoints: 8 }), undefined, { doc: withTimeline() })
    expect(out.kind).toBe('ask')
    expect(calls.write).toBe(0); expect(calls.authorized).toEqual([1]) // (the route gives the reservation back for a question)
    if (out.kind === 'ask') { expect(out.question.text).toMatch(/slide 3: this timeline slide holds at most 6 points\. Nothing was changed/); expect(out.question.options.map((o) => o.label)).toEqual(['Yes, 6 points', 'No, leave it']) }
  })
  it('"add more content in the 2nd slide": the writer gets a word target; the same amount of words reworded is NOT done', async () => {
    const seen: any[] = []
    const same = { layout: 'title-body', title: 'Early life', bullets: ['First idea here', 'Second idea here', 'Third idea here'], speakerNotes: '', sources: [] }
    const longer = { ...same, bullets: ['First idea here, with the detail of what happened and why it mattered', 'Second idea here, with an example from the period', 'Third idea here, and what it led to later'] }
    const { out } = await run(textTask({ length: 'longer' }, 2), (_c, input, problems) => { seen.push(input); return { slides: [{ slideId: 's2', content: problems ? longer : same }] } })
    expect(seen[0].slides[0].goal.words.atLeast).toBeGreaterThan(10)
    expect(seen[1].problems[0]).toMatch(/it needs at least \d+ words and \d+ letters \(more detail/)
    expect(editOf(done(out), 's2').bullets[0]).toMatch(/what happened/)
  })
  it('"add 2 more in both side" on a comparison: each side ends with exactly +2', async () => {
    const d = deck(); d.slides[2] = slide('s3', { layout: 'comparison', title: 'Balance', left: { heading: 'State', bullets: ['a1', 'a2', 'a3'] }, right: { heading: 'Person', bullets: ['b1', 'b2', 'b3'] }, speakerNotes: '', sources: [] } as unknown as SlideContent) as never
    const side = (n: number, p: string) => Array.from({ length: n }, (_, i) => `${p}${i + 1}`)
    const { out, calls } = await run(textTask({ addPoints: 2 }), (_c, input, problems) => ({ slides: [{ slideId: 's3', content: { layout: 'comparison', title: 'Balance', left: { heading: 'State', bullets: side(problems ? 5 : 6, 'a') }, right: { heading: 'Person', bullets: side(problems ? 5 : 6, 'b') }, speakerNotes: '', sources: [] } }] }), { doc: d })
    expect(calls.write).toBe(2) // 6 per side (one too many each) was refused
    const c = editOf(done(out), 's3')
    expect([c.left.bullets.length, c.right.bullets.length]).toEqual([5, 5])
  })
  it('speaker notes only: code takes ONLY the notes from the writer, so a writer that also rewords the title cannot change the slide (one call, no retry)', async () => {
    const base = { layout: 'title-body', title: 'Early life', bullets: ['First point here', 'Second point here', 'Third point here'], sources: [] }
    const { out, calls } = await run(textTask({ notesOnly: true }, 2), () => ({ slides: [{ slideId: 's2', content: { ...base, title: 'Early years', bullets: ['changed'], speakerNotes: 'Talk about the early years.' } }] }))
    expect(calls.write).toBe(1)
    const c = editOf(done(out), 's2')
    expect(c.title).toBe('Early life'); expect(c.bullets).toEqual(['First point here', 'Second point here', 'Third point here']); expect(c.speakerNotes).toBe('Talk about the early years.')
  })
  it('"add more content" may also add points to lists with room (the writer is told which, and the result keeps the new item)', async () => {
    const seen: any[] = []
    const { out } = await run(textTask({ length: 'longer' }, 2), (_c, input) => { seen.push(input); return { slides: [{ slideId: 's2', content: { layout: 'title-body', title: 'Early life', bullets: ['First point here, told in more detail', 'Second point here, with an example', 'Third point here', 'A fourth point that adds real detail'], speakerNotes: '', sources: [] } }] } })
    expect(seen[0].slides[0].goal.mayAddPoints).toEqual({ bullets: 6 })
    expect(editOf(done(out), 's2').bullets).toHaveLength(4)
  })
  it('"4 slides after slide 6" with one withheld (an invented figure, again on the one retry): the other three still go right after slide 6, never to the end', async () => {
    let i = 0
    const fig = ['Revenue grew 42% to $9.7 million', 'b point', 'c point'], plain = ['a point', 'b point', 'c point']
    // the slide with the invented figure is sent back once (R27); this writer invents it again, so the final check withholds it and says so
    const { out } = await run({ tasks: [{ family: 'add_slide', targets: [], values: { count: 4, where: 'after', after: { by: 'number', n: 6 }, about: 'more' } }] }, (_c, input) => ({ slides: Array.from({ length: input.count }, () => ({ content: { layout: 'title-body', title: `New ${++i}`, bullets: i === 2 || i === 5 ? fig : plain, speakerNotes: '', sources: [] } })) }), { instruction: 'add 4 more slides after slide 6' })
    const r = done(out)
    expect(r.compiled.additions).toHaveLength(3)
    // the retried slide (new4) was withheld: nothing falls to the end, the three others follow slide 6 in order
    expect(r.compiled.additions.map((a) => [a.id, a.afterSlideId])).toEqual([['new1', 's6'], ['new2', 'new1'], ['new3', 'new2']])
    expect(r.notes.join(' ')).toMatch(/I never make up numbers/)
  })
  it('the same, when the retry comes back without the figure: all four are added, in order after slide 6', async () => {
    let i = 0
    const { out } = await run({ tasks: [{ family: 'add_slide', targets: [], values: { count: 4, where: 'after', after: { by: 'number', n: 6 }, about: 'more' } }] }, (_c, input) => ({ slides: Array.from({ length: input.count }, () => ({ content: { layout: 'title-body', title: `New ${++i}`, bullets: i === 2 ? ['Revenue grew 42% to $9.7 million', 'b point', 'c point'] : ['a point', 'b point', 'c point'], speakerNotes: '', sources: [] } })) }), { instruction: 'add 4 more slides after slide 6' })
    const r = done(out)
    expect(r.compiled.additions.map((a) => a.afterSlideId)).toEqual(['s6', 'new1', 'new2', 'new3'])
    expect(r.notes.join(' ')).not.toMatch(/I never make up numbers/)
  })
  it('W1: a timed script ("30 seconds") is the notes at a normal speaking pace: too short is sent back once with the exact gap, the reply calls the length an estimate', async () => {
    const base = { layout: 'title-body', title: 'Early life', bullets: ['First point here', 'Second point here', 'Third point here'], sources: [] }
    const words = (n: number) => Array.from({ length: n }, (_, i) => `word${i}`).join(' ')
    const seen: any[] = []
    let i = 0
    const { out, calls } = await run(textTask({ notesOnly: true, notesSeconds: 30 }, 2), (_c, input) => { seen.push(input); return { slides: [{ slideId: 's2', content: { ...base, speakerNotes: words(++i === 1 ? 20 : 70) } }] } })
    expect(seen[0].speakerNotesWords).toEqual({ about: 70, atLeast: 56, atMost: 84 })
    expect(calls.write).toBe(2) // (20 words was refused: the exact gap went back)
    expect(seen[1].problems.join(' ')).toMatch(/must be 56-84 words \(about 30 seconds spoken\); they have 20/)
    const r = done(out)
    expect(editOf(r, 's2').speakerNotes.split(' ')).toHaveLength(70)
    expect(r.notes.join(' ')).toMatch(/Slide 2: about 30 seconds spoken at a normal pace \(70 words; your own pace may differ\)/)
  })
  it('W1: a timed script for many slides keeps its timing through the confirm', async () => {
    const { out } = await runProceed({ tasks: [{ family: 'text', targets: [{ by: 'all' }], values: { request: 'write a 1 minute script', notesOnly: true, notesSeconds: 60 } }] })
    if (out.kind === 'ask') expect(out.question.options[0]!.confirm).toMatchObject({ kind: 'text_bulk', notesOnly: true, notesSeconds: 60 })
    else throw new Error('expected the confirm')
  })
  it('notes for many slides: the confirm says it writes the SPEAKER NOTES (it used to say "rewrites the words")', async () => {
    const { out } = await runProceed({ tasks: [{ family: 'text', targets: [{ by: 'all' }], values: { request: 'add speaker notes', notesOnly: true } }] })
    expect(out.kind).toBe('ask')
    if (out.kind === 'ask') { expect(out.question.text).toMatch(/^This writes the speaker notes of 11 of the 12 slides/); expect(out.question.options[0]!.confirm).toMatchObject({ kind: 'text_bulk', notesOnly: true }) }
  })
  it('"make these 4 different": a picture layout is refused for slides without a picture (no empty picture boxes)', async () => {
    const d = deck(); for (const i of [6, 7, 8, 9]) d.slides[i] = slide(d.slides[i]!.id, tb(`Topic ${i}`)) as never
    const { out } = await run({ tasks: [{ family: 'layout', targets: [{ by: 'range', from: 7, to: 10 }], values: {} }] }, (_c, input, problems) => ({ slides: input.slides.map((s: any, i: number) => ({ slideId: s.slideId, content: !problems && i === 0 ? { layout: 'split-image-text', title: s.content.title, bullets: s.content.bullets, imagePrompt: 'x', imageAlt: 'x', speakerNotes: '', sources: [] } : { layout: i % 2 ? 'process' : 'timeline', title: s.content.title, steps: s.content.bullets.map((b: string) => ({ label: b.slice(0, 20), detail: b })) } })) }), { doc: d })
    const r = done(out)
    expect(r.compiled.edits.map((e) => e.content.layout)).not.toContain('split-image-text')
    expect(r.compiled.edits).toHaveLength(4)
  })
})

describe('W0 slice 2: check BEFORE changing (real chat: "update the text color to red" left slides 9-10 and said Done)', () => {
  const big = (slides: number) => { const d = deck(); const extra = Array.from({ length: slides }, (_, i) => slide(`b${i}`, tb(`Topic ${i}`))); d.slides = [...d.slides.filter((s) => !s.locked), ...extra] as never; return d }
  const textCount = (d: Presentation) => d.slides.reduce((n, s) => n + s.elements.filter((e) => e.type === 'text' && !e.decorative && !(e as { brand?: boolean }).brand).length, 0)
  const editor = { features: { premiumTemplates: true, advancedEditor: true } } as never
  const red = { tasks: [{ family: 'element' as const, targets: [{ by: 'all' as const }], values: { elements: [{ by: 'all_text' }], ops: [{ op: 'text_style', color: '#FF0000' }] } }] }

  it('more than 60 text objects: EVERY one is changed (the first 60 used to be kept silently)', async () => {
    const d = big(30)
    expect(textCount(d)).toBeGreaterThan(60)
    const r = done((await run(red, undefined, { doc: d, ent: editor })).out)
    expect(r.slideOps.elementChanges).toHaveLength(textCount(d))
    expect(new Set(r.slideOps.elementChanges.map((c) => c.slideId)).size).toBe(d.slides.length)
  })
  it('more than the request limit: refused BEFORE anything changes, with the count and what to do instead (never a silent cut)', async () => {
    const d = big(160)
    const r = done((await run(red, undefined, { doc: d, ent: editor })).out)
    expect(r.slideOps.elementChanges).toEqual([])
    expect(r.notes.join(' ')).toMatch(/That is \d+ objects, more than the 400 I can change in one request, so nothing was changed\./)
  })
  it('some slides locked: asked first ("do the rest?"), nothing charged; "Yes" changes every unlocked text and names the locked slide', async () => {
    const { out, asked } = await runProceed(red, undefined, { ent: editor })
    const r = done(out)
    expect(asked).toMatch(/^I can do that for \d+ objects, but not on slide 11 \(locked\)\. Nothing was changed yet\. Shall I do the rest\?$/)
    expect(r.slideOps.elementChanges.some((c) => c.slideId === 's11')).toBe(false)
    expect(r.slideOps.elementChanges.length).toBeGreaterThan(10)
  })
  it('EVERYTHING asked is blocked (only the locked slide): no pointless question, a plain reason, nothing charged', async () => {
    const { out, calls } = await run({ tasks: [{ family: 'remove_slide', targets: [{ by: 'number', n: 11 }], values: {} }] })
    const r = done(out)
    expect(r.slideOps.removals).toEqual([])
    expect(r.notes).toContain('Slide 11 is locked, so I kept it.')
    expect(calls.authorized).toEqual([1]) // (code-only work; the route refunds a request that changed nothing)
  })
  it('the "do the rest" answer re-checks every task: a forged task value is refused like any new request', async () => {
    const { out } = await run({}, undefined, { confirm: { kind: 'proceed', tasks: [{ family: 'transition', targets: [{ by: 'all' }], values: { type: 'teleport' } }] } as never })
    const r = done(out)
    expect(r.compiled.applied).toEqual([]); expect(r.notes).toEqual(['That confirmation does not match what I can do any more, so nothing was changed. Please ask again.'])
  })
})

describe('a background change made through slide ops says what it did (the route answers "nothing changed" to an empty applied list)', () => {
  it('pattern, pattern off, and a picture blur each come back with an applied line', async () => {
    const withPicture = () => { const d = deck(); (d.slides[1] as { background?: unknown }).background = { type: 'image', value: 'https://images.example/p.jpg' }; return d }
    for (const [values, doc] of [[{ pattern: 'dots' }, deck()], [{ pattern: 'none' }, deck()], [{ blur: 'soft' }, withPicture()]] as const) {
      const { out } = await run({ tasks: [{ family: 'background', targets: [{ by: 'number', n: 2 }], values } as never] }, undefined, { doc: doc as never })
      expect(out.kind).toBe('done')
      if (out.kind === 'done') expect(out.applied.length, JSON.stringify(values)).toBeGreaterThan(0)
    }
  })
})

describe('reading the message first (reading.ts)', () => {
  const reading = { request: 'Add a thank-you slide at the end of the deck.', relation: 'new' as const, assumptions: ['one slide, at the end'] }
  const withRead = (read: AssistantDeps['read']) => {
    const seen = { read: [] as string[], understand: [] as string[] }
    const base = fake({ kind: 'chat' })
    const deps: AssistantDeps = { ...base.deps, read: async (p) => { seen.read.push(p.system + '\n' + p.prompt); return read!(p) }, understand: async (p) => { seen.understand.push(p.system + '\n' + p.prompt); return intentSchema.parse({ kind: 'chat' }) } }
    return { deps, seen }
  }
  it('reads the message with the conversation, then understands it with the reading next to the person\'s own words', async () => {
    const { deps, seen } = withRead(async () => readingSchema.parse(reading))
    await runAssistant({ doc: deck(), ent: pro, instruction: 'add the thank you pafe at lat', conversation: [{ role: 'user', text: 'make theme light' }, { role: 'assistant', text: 'Done.' }] }, deps)
    expect(seen.read[0]).toContain('[task:assist_read]')
    expect(seen.read[0]).toMatch(/<conversation>\nuser: make theme light/)
    expect(seen.read[0]).toContain('add the thank you pafe at lat')
    const u = seen.understand[0]!
    expect(u).toContain('<reading relation="new">\nAdd a thank-you slide at the end of the deck.\nDefaults chosen: one slide, at the end\n</reading>')
    expect(u.lastIndexOf('<reading relation')).toBeLessThan(u.lastIndexOf('<message>'))
    expect(u).toContain('add the thank you pafe at lat') // the person's own words are still there, the source of anything exact
  })
  it('a reading that fails, or comes back empty, is skipped: the message is understood on its own, as before', async () => {
    for (const read of [async () => { throw new Error('timeout') }, async () => readingSchema.parse({ request: ' ' })]) {
      const { deps, seen } = withRead(read as never)
      const out = await runAssistant({ doc: deck(), ent: pro, instruction: 'hello there' }, deps)
      expect(out.kind).toBe('chat')
      expect(seen.understand).toHaveLength(1)
      expect(seen.understand[0]).not.toContain('<reading')
      expect(seen.understand[0]).not.toContain('<reading> (when present)')
    }
  })
  it('a confirmed plan is not read again (the model is not asked anything)', async () => {
    const { deps, seen } = withRead(async () => readingSchema.parse(reading))
    await runAssistant({ doc: deck(), ent: pro, instruction: 'Yes, go ahead', confirm: { kind: 'proceed', tasks: [{ family: 'motion', targets: [], values: { preset: 'zoom' } }] } as never }, deps)
    expect(seen.read).toHaveLength(0)
  })
  it('the reading keeps quoted words exactly and drops nulls the model sends', () => {
    expect(readingSchema.parse({ request: 'Put "Confidential" in the footer.', relation: null, assumptions: null })).toEqual({ request: 'Put "Confidential" in the footer.', relation: 'new', assumptions: [], parts: [], remember: [], forget: [] })
  })
})

describe('a long message: every part is accounted for, the parts run in a sensible order, and the writing runs in waves', () => {
  const rewrite = (_c: string, input: any) => ({ slides: input.slides.map((s: any) => ({ slideId: s.slideId, content: { ...s.content, title: `New ${s.slideId}` } })) })
  const T = (family: string, targets: unknown[], values: object, phrase: string) => ({ family, targets, values, phrase })
  it('uncoveredParts: names a part only when the count says one is missing, and only the parts no task or refusal shares words with', () => {
    const parts = ['make slide 3 shorter', 'dark theme', 'add a thank-you slide at the end']
    const two = intentSchema.parse({ kind: 'edit', clarity: 'act', tasks: [T('text', [{ by: 'number', n: 3 }], { request: 'shorter', length: 'shorter' }, 'make slide 3 shorter'), T('palette', [], { mode: 'dark' }, 'dark theme')] })
    expect(uncoveredParts(parts, two)).toEqual(['add a thank-you slide at the end'])
    const three = intentSchema.parse({ ...two, tasks: [...two.tasks, T('add_slide', [], { count: 1, where: 'end', about: 'thank you' }, 'thank-you slide at the end')] })
    expect(uncoveredParts(parts, three)).toEqual([]) // nothing missing: nothing named, however the phrases are worded
    const refused = intentSchema.parse({ ...two, unsupported: ['add a video'] })
    expect(uncoveredParts(['make slide 3 shorter', 'dark theme', 'add a video'], refused)).toEqual([])
  })
  it('the understanding is asked ONCE more when it covers fewer parts than the reading found, and the answer names what is still missing', async () => {
    const parts = ['make slide 2 shorter', 'dark theme', 'add a thank-you slide at the end']
    const short = { kind: 'edit', clarity: 'act', tasks: [T('text', [{ by: 'number', n: 2 }], { request: 'make it shorter' }, 'make slide 2 shorter')] }
    const prompts: string[] = []
    let answers = [short, { ...short, tasks: [...short.tasks, T('palette', [], { mode: 'dark' }, 'dark theme')] }]
    const base = fake({}, rewrite)
    const deps: AssistantDeps = { ...base.deps, read: async () => readingSchema.parse({ request: 'x', parts }), understand: async (p) => { prompts.push(p.prompt); return intentSchema.parse(answers.shift() ?? short) } }
    const out = await runAssistant({ doc: deck(), ent: pro, instruction: 'make slide 2 shorter, dark theme, and add a thank you slide at the end' }, deps)
    expect(prompts).toHaveLength(2)
    expect(prompts[1]).toMatch(/<every part>[\s\S]*1\. make slide 2 shorter[\s\S]*3\. add a thank-you slide at the end[\s\S]*covered only 1 of them/)
    expect(out.kind).toBe('done')
    if (out.kind !== 'done') return
    expect(out.refused.join(' ')).toMatch(/I didn't do this part of your message: add a thank-you slide at the end/)
    expect(out.compiled.edits.map((e) => e.slideId)).toEqual(['s2']) // the two parts it covered were done
    expect(out.compiled.theme).not.toBeNull() // the dark palette was set too
  })
  it('runs in phases: the slide is ADDED before the text and the colours, whatever order the message said', async () => {
    const seen: string[] = []
    const tasks = [T('text', [{ by: 'number', n: 2 }], { request: 'shorter' }, 'shorten slide 2'), T('palette', [], { mode: 'dark' }, 'make it dark'), T('add_slide', [], { count: 1, where: 'end', about: 'thanks' }, 'add a thank you slide')]
    const f = fake({}, (card, input) => card === 'add_slide' ? { slides: [{ content: { layout: 'thank-you', title: 'Thank you' } }] } : rewrite(card, input))
    const out = await runAssistant({ doc: deck(), ent: pro, instruction: 'x', confirm: { kind: 'proceed', tasks } as never }, { ...f.deps, progress: (t) => { seen.push(t) } })
    expect(out.kind).toBe('done')
    expect(seen[0]).toBe('Planning 3 changes')
    // each change said in a few words as it starts, in the order they RUN (the text capability reports its own writing too); a whole-deck change is never "this slide"
    expect(seen.filter((t) => t.startsWith('Working on'))).toEqual(['Working on change 1 of 3: add a slide about thanks at the end', 'Working on change 2 of 3: shorter (slide 2)', 'Working on change 3 of 3: change the colours of the whole deck'])
    expect(f.calls.cards).toEqual(['add_slide', 'text'])
  })
  it('writing tasks on DIFFERENT slides run at the same time (one wave); on the SAME slide one after the other', async () => {
    const timed = (same: boolean) => {
      let running = 0, most = 0
      const tasks = [T('text', [{ by: 'number', n: 2 }], { request: 'shorter' }, 'shorten slide 2'), T('text', [{ by: 'number', n: same ? 2 : 3 }], { request: 'bolder' }, `make slide ${same ? 2 : 3} bolder`)]
      const f = fake({ tasks } as never, rewrite)
      const write = f.deps.write
      const deps: AssistantDeps = { ...f.deps, write: async (...a) => { running++; most = Math.max(most, running); await new Promise((ok) => setTimeout(ok, 60)); running--; return write(...a) } }
      return runAssistant({ doc: deck(), ent: pro, instruction: 'x' }, deps).then((out) => ({ out, most, calls: f.calls }))
    }
    const apart = await timed(false)
    expect(apart.out.kind).toBe('done'); expect(apart.most).toBe(2); expect(apart.calls.write).toBe(2)
    if (apart.out.kind === 'done') expect(apart.out.compiled.edits.map((e) => e.slideId)).toEqual(['s2', 's3'])
    const together = await timed(true)
    expect(together.out.kind).toBe('done'); expect(together.most).toBe(1)
  })
  it('ten changes in one message run in one go; the eleventh is offered as the next step', async () => {
    const tasks = Array.from({ length: 11 }, (_, i) => T('text', [{ by: 'number', n: 1 + (i % 10) }], { request: `change ${i}` }, `change number ${i + 1} please`))
    const f = fake({ tasks } as never, rewrite)
    const out = await runAssistant({ doc: deck(), ent: pro, instruction: 'x' }, f.deps)
    expect(out.kind).toBe('ask') // the plan preview (ten changes)
    if (out.kind !== 'ask') return
    expect(out.question.text).toMatch(/I'll make these 10 changes/)
    expect(out.question.text).toMatch(/Then, in the next step: change number 11 please/)
  })
})

describe('the deck lane (transform): a whole-deck goal is planned, checked, shown with its price, confirmed, then written in waves that keep every figure', () => {
  const withFigure = () => { const d = deck(); (d.slides[3]!.content as SlideContent & { bullets: string[] }).bullets = ['Revenue grew 40% to 2.5M in 2025', 'Second point here', 'Third point here']; return d }
  const goal = 'make the whole deck more professional for senior executives'
  const plans = (s: any[]) => s
  it('plans with one quality call, re-asks ONCE when the plan touches a locked slide, and shows the plan with its price (keep slides are free)', async () => {
    const seen: any[] = []
    const f = fake({ tasks: [{ family: 'transform', targets: [], values: { goal, audience: 'senior executives' } }] }, (card, input) => {
      if (card !== 'transform_plan') throw new Error(card)
      seen.push(input)
      const ids = input.deck.slides.map((x: any) => x.id)
      const bad = !input.problems // the first plan rewrites the locked slide 11
      return { goal: input.goal, brief: 'Confident, concise, led by results. Keep every figure.', actions: ids.map((id: string) => id === 's2' ? { slideId: id, action: 'rewrite', note: 'lead with the result' } : id === 's4' ? { slideId: id, action: 'shorten' } : id === 's11' && bad ? { slideId: id, action: 'rewrite' } : { slideId: id, action: 'keep' }), add: [] }
    })
    const out = await runAssistant({ doc: withFigure(), ent: pro, instruction: goal, price: { edit: 4, slide: 3 } }, f.deps)
    expect(f.calls.cards).toEqual(['transform_plan', 'transform_plan'])
    expect(seen[1].problems[0]).toMatch(/slide 11 is locked: it must be "keep"/)
    expect(seen[0].deck.slides[3]).toMatchObject({ id: 's4', figures: ['40', '2.5', '2025'] }) // the facts ledger the planner sees
    expect(seen[0].deck.slides[10]).toMatchObject({ id: 's11', locked: true })
    expect(out.kind).toBe('ask')
    if (out.kind !== 'ask') return
    expect(out.question.text).toMatch(/Here is my plan for "make the whole deck more professional for senior executives":\n• Keep slides 1, 3, 5, 6, 7, 8, 9, 10, 11 and 12 as they are\n• Rewrite slide 2: 2 — lead with the result\n• Shorten slide 4\n/)
    expect(out.question.text).toMatch(/It uses 7 credits \(2 slides written\)\. Go ahead\?$/)
    const yes = out.question.options[0]!
    expect(yes.confirm).toMatchObject({ kind: 'transform', plan: { goal, actions: expect.any(Array) } })
    expect(f.calls.authorized).toEqual([1]) // the planning call: one unit, which the route gives back for a question
  })
  it('on "Go ahead": writes only the planned slides (in waves), keeps every figure (a slide that drops one is asked again, then left as it was), adds and reorders; keep slides cost nothing', async () => {
    const plan = { goal, brief: 'Confident and concise. Keep every figure.', actions: [{ slideId: 's2', action: 'rewrite', note: 'lead with the result' }, { slideId: 's4', action: 'shorten' }, { slideId: 's6', action: 'layout' }, { slideId: 's9', action: 'delete', reason: 'repeats slide 8' }], add: [{ afterSlideId: 's3', title: 'Why now', about: 'the timing, from the deck' }], order: ['s1', 's3', 's2', 's4', 's5', 's6', 's7', 's8', 's10', 's11', 's12'] }
    let s4Tries = 0
    const f = fake({}, (card, input) => {
      if (card === 'transform_text') return { slides: input.slides.map((s: any) => {
        if (s.slideId === 's4') { s4Tries++; return { slideId: 's4', content: { ...s.content, title: 'Market', bullets: s4Tries === 1 ? ['Revenue grew a lot', 'Second'] : ['Revenue grew 40% to 2.5M in 2025', 'Second'] } } } // the first try drops the figures
        return { slideId: s.slideId, content: { ...s.content, title: `${s.content.title} for executives` } }
      }) }
      if (card === 'transform_layout') return { slides: input.slides.map((s: any) => ({ slideId: s.slideId, content: { layout: 'process', title: s.content.title, steps: s.content.bullets.map((b: string) => ({ label: b.slice(0, 12), detail: b })), speakerNotes: '', sources: [] } })) }
      if (card === 'transform_add') return { slides: input.adds.map((a: any) => ({ content: { layout: 'title-body', title: a.title, bullets: ['From the deck', 'Also from the deck'], speakerNotes: '', sources: [] } })) }
      throw new Error(card)
    })
    const out = done(await runAssistant({ doc: withFigure(), ent: pro, instruction: 'Yes, go ahead with that plan', confirm: { kind: 'transform', plan } as never, price: { edit: 4, slide: 3 } }, f.deps))
    expect(f.calls.cards.sort()).toEqual(['ground_audit', 'ground_audit', 'transform_add', 'transform_layout', 'transform_text', 'transform_text', 'transform_text'].sort()) // s2, s4, s4 again, the layout, the new slide, and the new slide's facts checked (twice: two independent audits)
    expect(out.compiled.edits.map((e) => [e.slideId, (e.content as { title: string }).title])).toEqual([['s2', 'Early life for executives'], ['s4', 'Market'], ['s6', 'Rocket science']]) // (the new layout for slide 6 is an edit too)
    expect((out.compiled.edits.find((e) => e.slideId === 's4')!.content as { bullets: string[] }).bullets[0]).toContain('40%')
    expect(out.compiled.additions.map((a) => (a.content as { title: string }).title)).toEqual(['Why now'])
    expect(out.slideOps.removals).toEqual(['s9'])
    expect(out.slideOps.moves).toEqual([{ slideId: 's3', afterSlideId: 's1' }, { slideId: 'new1', afterSlideId: 's3' }]) // the fewest moves for the new order (the editor adds slides before it moves any: the new slide follows slide 3 to its new place)
    expect(out.applied).toEqual(['Deleted slide 9', 'Put the slides in the new order'])
    expect(out.units).toBe(4) // 4 slides written (s2, s4, s6, the new one): the base edit + 3; the 7 kept slides cost nothing
    expect(out.notes.join(' ')).toMatch(/8 slides already did their job, so I left them exactly as they were \(and did not charge for them\)/)
    expect(f.calls.authorized).toEqual([4])
  })
  it('a slide that keeps dropping its figures is left as it was and said plainly; a plan that no longer fits the deck changes nothing', async () => {
    const plan = { goal, brief: 'Confident and concise. Keep every figure.', actions: [{ slideId: 's4', action: 'rewrite' }], add: [] }
    const f = fake({}, (card, input) => ({ slides: input.slides.map((s: any) => ({ slideId: s.slideId, content: { ...s.content, title: 'Market', bullets: ['Revenue grew a lot', 'Second'] } })) }))
    const out = done(await runAssistant({ doc: withFigure(), ent: pro, instruction: 'Yes', confirm: { kind: 'transform', plan } as never }, f.deps))
    expect(out.compiled.edits).toEqual([])
    expect(out.refused.join(' ')).toMatch(/Slide 4: I couldn't do that \(it dropped the figures 40, 2.5, 2025: keep every figure exactly\), so I left it as it was/)
    const stale = done(await runAssistant({ doc: withFigure(), ent: pro, instruction: 'Yes', confirm: { kind: 'transform', plan: { ...plan, actions: [{ slideId: 'gone', action: 'rewrite' }] } } as never }, fake({}).deps))
    expect(stale.refused.join(' ')).toMatch(/The deck has changed since I suggested this plan \(there is no slide with id gone\), so nothing was changed/)
    expect(stale.compiled.edits).toEqual([])
  })
  it('a plan made under a talk length is confirmed under the SAME limits: "Yes, go ahead" never says the deck changed when it did not (2026-12-21, the owner\'s "board-ready, max 12 slides")', async () => {
    // 12 slides, a 10-minute talk: up to 8 may go (6/10 of the deck); without a talk length only 5 may. The plan was fine when it was made, so it is fine when it is confirmed.
    const planF = fake({ tasks: [{ family: 'transform', targets: [], values: { goal: 'board-ready, max 10 minutes', minutes: 10 } }] }, (_c, input) => ({ goal: input.goal, brief: 'A brief long enough to pass.', actions: input.deck.slides.map((x: any, i: number) => ({ slideId: x.id, action: i >= 1 && i <= 6 ? 'delete' : 'keep', reason: 'x' })), add: [] }))
    const asked = await runAssistant({ doc: deck(), ent: pro, instruction: 'board-ready, max 10 minutes' }, planF.deps)
    expect(asked.kind).toBe('ask')
    const plan = (asked as { question: { options: { confirm?: { plan: unknown } }[] } }).question.options[0]!.confirm!.plan
    const out = done(await runAssistant({ doc: deck(), ent: pro, instruction: 'Yes, go ahead with that plan', confirm: { kind: 'transform', plan } as never }, fake({}).deps))
    expect(out.refused.join(' ')).not.toMatch(/deck has changed/)
    expect(out.slideOps.removals.length).toBe(6)
  })
  it('when one part of a message asks a question first, the parts after it are NAMED in the question, never dropped in silence ("board-ready, max 12 slides": the tidy asks, the rewrite waits)', async () => {
    const f = fake({ tasks: [{ family: 'restructure', targets: [], values: { action: 'empty' }, phrase: 'bring it down to 12 slides' }, { family: 'transform', targets: [], values: { goal: 'board-ready' }, phrase: 'make it board-ready' }] })
    const d = deck(); d.slides[2]!.elements = []
    const out = await runAssistant({ doc: d, ent: pro, instruction: 'make it board-ready, max 12 slides' }, f.deps)
    expect(out.kind).toBe('ask')
    if (out.kind !== 'ask') return
    expect(out.question.text).toMatch(/Your message also said "make it board-ready"\. I am not doing that part in this step: if this does not already cover it, ask for it after this one\./)
  })
  it('the figures a rewrite may keep include the chart and table objects on a slide, not only its layout content (a translation of a slide with its own chart was refused: "120 and 150 are not in your deck")', async () => {
    const { figureCorpus } = await import('../ai/ai-assist.ts')
    const d = deck()
    d.slides[4]!.elements.push({ type: 'chart', id: 'c1', chartType: 'bar', labels: ['Jan', 'Feb'], series: [{ name: 'Leads', values: [120, 150] }] } as never, { type: 'table', id: 't1', header: ['Month', 'Leads'], rows: [['Mar', '210']] } as never)
    const corpus = figureCorpus(d, 'translate it')
    for (const n of ['120', '150', '210']) expect(corpus).toContain(n)
  })
  it('a size limit said with the goal ("board-ready, max 6 slides") is a limit on the plan, not a second task: the planner is told, may delete enough to reach it, and a plan over it is sent back', async () => {
    const seen: any[] = []
    const f = fake({ tasks: [{ family: 'transform', targets: [], values: { goal: 'board-ready', maxSlides: 6 } }] }, (_c, input) => {
      seen.push(input); const ids = input.deck.slides.map((x: any) => x.id)
      // first answer deletes only 3 of 12 (9 left, over the limit of 6); the second deletes 6 (and the deck's locked s11 stays)
      const del = input.problems ? 6 : 3
      return { goal: input.goal, brief: 'A brief long enough to pass.', actions: ids.map((id: string, i: number) => ({ slideId: id, action: i >= 1 && i <= del ? 'delete' : 'keep', reason: 'repeats another slide' })), add: [] }
    })
    const out = await runAssistant({ doc: deck(), ent: pro, instruction: 'board-ready, max 6 slides' }, f.deps)
    expect(seen[0].limits).toMatchObject({ maxSlides: 6, maxDelete: 6 }) // (12 slides to 6 needs 6 deletes: more than the usual 40%)
    expect(seen).toHaveLength(2)
    expect(seen[1].problems[0]).toMatch(/the deck would have 9 slides; the limit asked for is 6/)
    expect(out.kind).toBe('ask')
  })
  it('a delete without a reason is never a reason to refuse the plan: code states a true one (an exact repeat of another slide, else that the plan leaves it out), and a bad layout name is refused by the plan\'s shape', async () => {
    const { transformPlanSchema } = await import('./transform-plan.ts')
    const base = { goal: 'tidy it', brief: 'A brief long enough to pass.', add: [] }
    expect(transformPlanSchema.safeParse({ ...base, actions: [{ slideId: 's1', action: 'layout', layout: 'nonsense' }] }).success).toBe(false)
    const d = deck(); d.slides[9] = { ...structuredClone(d.slides[2]!), id: 's10' } as never // (slide 10 is a copy of slide 3)
    const f = fake({ tasks: [{ family: 'transform', targets: [], values: { goal: 'tidy it' } }] }, (_c, input) => ({ goal: input.goal, brief: 'A brief long enough to pass.', actions: input.deck.slides.map((x: any, i: number) => ({ slideId: x.id, action: i === 9 || i === 4 ? 'delete' : 'keep' })), add: [] }))
    const out = await runAssistant({ doc: d, ent: pro, instruction: 'tidy it' }, f.deps)
    expect(out.kind).toBe('ask')
    if (out.kind !== 'ask') return
    expect(out.question.text).toMatch(/Delete slide 5 \(the plan leaves it out to keep the deck tight\)/)
    expect(out.question.text).toMatch(/Delete slide 10 \(repeats slide 3\)/)
  })
  it('"the title" of a slide is ONE definition: a big-number slide\'s title box (role "heading") is its title, so "titles bold and blue" and "fade in the title" reach it (2026-12-21: "slide 2 has no title")', async () => {
    const { titleBoxOf } = await import('./state.ts')
    const { composeSlide } = await import('@prompttoppt/theme')
    const d = deck()
    const f = composeSlide({ layout: 'big-number', title: 'Why traders need help', value: '6 hours', label: 'lost each week', context: ['a', 'b'], speakerNotes: '', sources: [] } as never, d.theme, d.aspectRatio, () => `bn-${Math.random().toString(36).slice(2, 8)}`)
    const slide = { ...d.slides[1]!, ...f } as never as (typeof d.slides)[number]
    // (some designs draw a big-number slide's title as a "heading" box, as the live template does)
    for (const e of slide.elements) if (e.type === 'text' && e.role === 'title') e.role = 'heading'
    expect(slide.elements.some((e) => e.type === 'text' && e.role === 'title')).toBe(false)
    const box = titleBoxOf(slide)
    expect(box && box.paragraphs.map((p) => p.runs.map((r) => r.text).join('')).join(' ')).toBe('Why traders need help')
    // an ordinary slide: the role wins; a slide with content and no box for its title has none
    expect(titleBoxOf(d.slides[1]!)?.role).toBe('title')
  })
  it('"board-ready, max 12 slides": the size limit joins the whole-deck plan (maxSlides) and the separate "reduce" task is dropped; a lone "bring it down to 8 slides" stays a tidy', async () => {
    const { limitIsPartOfGoal } = await import('./pipeline.ts')
    const T = (family: string, values: object): any => ({ family, targets: [], values })
    const both = limitIsPartOfGoal({ tasks: [T('transform', { goal: 'board-ready' }), T('restructure', { action: 'reduce', target: 12 })] })
    expect(both.tasks).toEqual([T('transform', { goal: 'board-ready', maxSlides: 12 })])
    expect(limitIsPartOfGoal({ tasks: [T('transform', { goal: 'g', maxSlides: 10 }), T('restructure', { action: 'reduce', target: 12 })] }).tasks[0]!.values).toMatchObject({ maxSlides: 10 })
    const alone = { tasks: [T('restructure', { action: 'reduce', target: 8 })] }
    expect(limitIsPartOfGoal(alone)).toBe(alone)
    const dupes = { tasks: [T('transform', { goal: 'g' }), T('restructure', { action: 'duplicates' })] }
    expect(limitIsPartOfGoal(dupes)).toBe(dupes) // (a different tidy is its own task)
  })
  it('"bigger and centre it" on slide 1: one task with both changes, and "centre" is the text even though the message names a slide number', async () => {
    const { centreIsText, oneObjectOneTask } = await import('./pipeline.ts')
    const el = (op: object, phrase: string): any => ({ family: 'element', targets: [{ by: 'number', n: 1 }], phrase, values: { elements: [{ by: 'role', role: 'title' }], ops: [op] } })
    const plan = { tasks: [el({ op: 'font_size', change: 'bigger' }, 'make the title bigger'), el({ op: 'move', to: 'center_h' }, 'centre it')] }
    const merged = oneObjectOneTask(plan)
    expect(merged.tasks).toHaveLength(1)
    const fixed = centreIsText(merged, 'Make the title on slide 1 bigger and centre it')
    expect((fixed.tasks[0]!.values as { ops: unknown[] }).ops).toEqual([{ op: 'font_size', change: 'bigger' }, { op: 'align', to: 'center' }])
    // different objects stay different tasks; "on the slide" is still a move of the box
    const other = { tasks: [plan.tasks[0]!, { ...plan.tasks[1]!, values: { elements: [{ by: 'role', role: 'subtitle' }], ops: [{ op: 'move', to: 'center_h' }] } }] }
    expect(oneObjectOneTask(other).tasks).toHaveLength(2)
    expect((centreIsText({ tasks: [plan.tasks[1]!] }, 'centre the title on the slide').tasks[0]!.values as { ops: { op: string }[] }).ops[0]!.op).toBe('move')
  })
  it('grounding: a new slide may only say what the person, the deck or the sources say; what nothing supports becomes a visible blank, never a guess, and the answer says where', async () => {
    const claims = { layout: 'title-body', title: 'Growing user base', bullets: ['Paying customers are substantial', 'Consistent growth in monthly subscriptions', 'Strong adoption among traders', 'Positive feedback from early adopters'], speakerNotes: '', sources: [] }
    const audited: any[] = []
    const f = fake({ tasks: [{ family: 'add_slide', targets: [], values: { count: 1, where: 'end', about: 'our number of paying customers' } }] }, (card, input) => {
      if (card === 'ground_audit') { audited.push(input); return { unsupported: [{ id: 0, blank: '[your paying customers]' }, { id: 1, blank: '[your growth]' }, { id: 2, blank: '[your growth]' }, { id: 3, blank: 'there are 40 of them' }] } }
      return { slides: [{ content: claims }] }
    })
    const out = done(await runAssistant({ doc: deck(), ent: pro, instruction: 'Add a slide with our number of paying customers' }, f.deps))
    expect(audited).toHaveLength(2) // (two independent audits of the same statements; a statement stays only when both find it supported)
    expect(audited[0].ledger.deck).toMatch(/Kalam/) // (the deck's own words are the ledger, with the person's message)
    expect(audited[0].ledger.request).toMatch(/paying customers/)
    expect(audited[0].statements.map((s: any) => s.text)).toEqual(claims.bullets) // (the title only frames: it is not audited)
    const c = out.compiled.additions[0]!.content as unknown as typeof claims
    expect(c.title).toBe('Growing user base')
    expect(c.bullets).toEqual(['[your paying customers]', '[your growth]', '[add your own detail]']) // (a repeated blank once; a blank with a figure in it is never used)
    expect(out.notes.join(' ')).toMatch(/I had no facts from you for 3 things, so I left blanks to fill in instead of making something up: \[your paying customers\], \[your growth\], \[add your own detail\]/)
  })
  it('grounding never blocks: when the check cannot run the slide stays as written and the answer says it was not double-checked', async () => {
    const f = fake({ tasks: [{ family: 'add_slide', targets: [], values: { count: 1, where: 'end', about: 'goals' } }] }, (card) => { if (card === 'ground_audit') throw new Error('The AI service is busy or unavailable'); return { slides: [{ content: { layout: 'title-body', title: 'Goals', bullets: ['One', 'Two'], speakerNotes: '', sources: [] } }] } })
    const out = done(await runAssistant({ doc: deck(), ent: pro, instruction: 'add a goals slide' }, f.deps))
    expect(out.compiled.additions).toHaveLength(1)
    expect(out.notes.join(' ')).toMatch(/could not double-check the facts on the new slide/)
  })
  it('code refuses a plan that deletes too much, adds the wrong number of slides, or lists a wrong order (the planner is told and tries once more)', async () => {
    const seen: any[] = []
    const mk = (first: (ids: string[]) => object) => fake({ tasks: [{ family: 'transform', targets: [], values: { goal: 'add 2 slides that fit', addSlides: 2 } }] }, (_c, input) => { seen.push(input); const ids = input.deck.slides.map((x: any) => x.id); return input.problems ? { goal: input.goal, brief: 'A brief long enough to pass.', actions: ids.map((id: string) => ({ slideId: id, action: 'keep' })), add: [{ afterSlideId: 's3', title: 'A', about: 'a' }, { afterSlideId: 's5', title: 'B', about: 'b' }] } : { goal: input.goal, brief: 'A brief long enough to pass.', actions: ids.map((id: string) => ({ slideId: id, action: 'keep' })), add: [], ...first(ids) } })
    for (const [first, why] of [
      [(ids: string[]) => ({ actions: ids.map((id, i) => ({ slideId: id, action: i > 0 && i < 8 ? 'delete' : 'keep', reason: 'x' })) }), /deletes 7 slides; at most 5 may go/],
      [() => ({ add: [{ afterSlideId: 's3', title: 'A', about: 'a' }] }), /"add" must have exactly 2 new slides \(it has 1\)/],
      [(ids: string[]) => ({ add: [{ afterSlideId: 's3', title: 'A', about: 'a' }, { afterSlideId: 's5', title: 'B', about: 'b' }], order: ids.slice(0, 3) }), /"order" must list each of the 12 surviving slides exactly once/],
    ] as const) {
      seen.length = 0
      const out = await runAssistant({ doc: deck(), ent: pro, instruction: 'add 2 slides that fit' }, mk(first).deps)
      expect(seen).toHaveLength(2)
      expect(seen[1].problems[0]).toMatch(why)
      expect(out.kind).toBe('ask')
    }
  })
  it('minimalMoves: only the slides whose predecessor changes move, one after another', async () => {
    const { minimalMoves } = await import('./capabilities/transform.ts')
    expect(minimalMoves(['a', 'b', 'c', 'd'], ['a', 'c', 'b', 'd'])).toEqual([{ slideId: 'c', afterSlideId: 'a' }])
    expect(minimalMoves(['a', 'b', 'c', 'd'], ['d', 'a', 'b', 'c'])).toEqual([{ slideId: 'd', afterSlideId: null }])
    expect(minimalMoves(['a', 'b', 'c'], ['a', 'b', 'c'])).toEqual([])
  })
  it('pass B: an imported slide is rewritten IN PLACE on "Go ahead" (its text boxes, its layout kept), and the planner sees its real words', async () => {
    const d = withFigure(); d.slides[4]!.manual = true; delete (d.slides[4] as { content?: unknown }).content // slide 5: imported (no layout content)
    const seen: any[] = []
    const planF = fake({ tasks: [{ family: 'transform', targets: [], values: { goal } }] }, (_c, input) => { seen.push(input); return { goal: input.goal, brief: 'Confident and concise. Keep every figure.', actions: input.deck.slides.map((x: any) => ({ slideId: x.id, action: x.id === 's5' ? 'rewrite' : 'keep' })), add: [] } })
    const asked = await runAssistant({ doc: d, ent: pro, instruction: goal }, planF.deps)
    expect(asked.kind).toBe('ask')
    expect(seen[0].deck.slides[4]).toMatchObject({ id: 's5', keepLayout: true, title: 'Market trends' })
    expect(seen[0].deck.slides[4].text).toMatch(/First point here/)
    const plan = (asked as { question: { options: { confirm?: { plan: unknown } }[] } }).question.options[0]!.confirm!.plan
    const f = fake({}, (card, input) => { expect(card).toBe('element_text'); expect(input.request).toMatch(/Confident and concise/); return { objects: input.objects.map((o: any) => ({ id: o.id, lines: o.lines.map((l: string) => `${l} (executive)`) })) } })
    const out = done(await runAssistant({ doc: d, ent: pro, instruction: 'Yes', confirm: { kind: 'transform', plan } as never }, f.deps))
    expect(out.compiled.edits).toEqual([])
    expect(out.slideOps.elementChanges.length).toBeGreaterThan(0)
    expect(out.slideOps.elementChanges.every((c) => c.slideId === 's5')).toBe(true)
    expect(out.notes.join(' ')).toMatch(/I changed the words of slide 5 where they are/)
    expect(out.refused).toEqual([])
    expect(out.applied).toContain('Rewrote slide 5') // (an answer with only in-place changes once had no applied line and read "I couldn't do that")
  })
  it('pass B: a planner that gives a hand-arranged slide a new layout is told no and plans again', async () => {
    const d = deck(); d.slides[5]!.manual = true
    const seen: any[] = []
    const f = fake({ tasks: [{ family: 'transform', targets: [], values: { goal } }] }, (_c, input) => { seen.push(input); return { goal: input.goal, brief: 'Confident and concise. Keep every figure.', actions: input.deck.slides.map((x: any) => ({ slideId: x.id, action: x.id === 's6' ? (input.problems ? 'rewrite' : 'layout') : 'keep' })), add: [] } })
    const out = await runAssistant({ doc: d, ent: pro, instruction: goal }, f.deps)
    expect(seen).toHaveLength(2)
    expect(seen[1].problems[0]).toMatch(/slide 6 was arranged by hand: its words may change, its layout may not/)
    expect(out.kind).toBe('ask')
  })
  void plans
})

describe('the deck lane: what the real model taught (2026-11-26)', () => {
  it('notes on every slide are part of a talk-length goal only: a planner that adds notesSeconds on its own does not get them priced; a confirmed plan keeps what it carries', async () => {
    const f = fake({ tasks: [{ family: 'transform', targets: [], values: { goal: 'make it more professional' } }] }, (_c, input) => ({ goal: input.goal, brief: 'A brief long enough for the check.', actions: input.deck.slides.map((x: any, i: number) => ({ slideId: x.id, action: i === 1 ? 'rewrite' : 'keep' })), add: [], notesSeconds: 45 }))
    const out = await runAssistant({ doc: deck(), ent: pro, instruction: 'make it more professional', price: { edit: 4, slide: 3 } }, f.deps)
    expect(out.kind).toBe('ask')
    if (out.kind !== 'ask') return
    expect(out.question.text).toMatch(/It uses 4 credits \(1 slide written\)/)
    expect((out.question.options[0]!.confirm as { plan: { notesSeconds?: number } }).plan.notesSeconds).toBeUndefined()
  })
  it('a writing call that fails outright loses only its own slides; the rest still land and the lost ones are named', async () => {
    const plan = { goal: 'more professional', brief: 'A brief long enough for the check.', actions: [{ slideId: 's2', action: 'rewrite' }, { slideId: 's4', action: 'shorten' }], add: [] }
    const f = fake({}, (card, input) => { if (input.slides.some((s: any) => s.slideId === 's4')) throw new Error('The AI service is busy or unavailable'); return { slides: input.slides.map((s: any) => ({ slideId: s.slideId, content: { ...s.content, title: `${s.content.title} for executives` } })) } })
    const out = done(await runAssistant({ doc: deck(), ent: pro, instruction: 'Yes', confirm: { kind: 'transform', plan } as never }, f.deps))
    expect(out.compiled.edits.map((e) => e.slideId)).toEqual(['s2'])
    expect(out.refused.join(' ')).toMatch(/Slide 4: I couldn't do that \(the AI service was busy; ask again for this slide\)/)
    expect(out.units).toBe(1) // the work done: one slide written (s4's call failed, not charged); settlement would have come to the same (the second unit needs two written slides)
  })
})

describe('pass B: the words of a slide arranged by hand or imported change WHERE THEY ARE (they used to be refused)', () => {
  const textTask = (n: number | number[], values: Record<string, unknown>) => ({ tasks: [{ family: 'text' as const, targets: [n].flat().map((k) => ({ by: 'number' as const, n: k })), values: { request: 'make it more professional', ...values } }] })
  /** slide 3 moved by hand (it keeps its content), slide 4 imported (no content at all) */
  const handDeck = () => { const d = deck(); d.slides[2]!.manual = true; d.slides[3]!.manual = true; delete (d.slides[3] as { content?: unknown }).content; return d }
  const textOf = (d: Presentation, i: number) => d.slides[i]!.elements.filter((e) => e.type === 'text').map((e) => (e as { paragraphs: { runs: { text: string }[] }[] }).paragraphs.map((p) => p.runs.map((r) => r.text).join('')))
  const polish = (input: any) => ({ objects: input.objects.map((o: any) => ({ id: o.id, lines: o.lines.map((l: string) => `${l} (refined)`) })) })

  it('the request reader sees an imported slide by its own title, marked "words only" (it once read "blank | (no title)" and guessed a new layout for "more professional")', () => {
    const d = handDeck()
    const rows = slideIndexText(buildState(d, {})).split('\n')
    const t = textOf(d, 3)[0]![0]!
    expect(rows[3]).toBe(`4 | ${d.slides[3]!.layoutId} | ${t} | bg ${rows[3]!.split(' | bg ')[1]!.split(' | ')[0]} | words only (from a file: no layout)`)
    expect(rows[2]).toMatch(/\| hand-edited$/) // moved by hand, still has its layout
  })

  it('a hand-moved slide: one call for its text boxes, each box keeps its place and styling, no layout rewrite, and it is said', async () => {
    const d = handDeck()
    const { out, calls } = await run(textTask(3, {}), (card, input) => { expect(card).toBe('element_text'); return polish(input) }, { doc: d })
    const r = done(out)
    expect(calls.cards).toEqual(['element_text'])
    expect(r.compiled.edits).toEqual([]) // no layout content rewritten
    const ch = r.slideOps.elementChanges
    expect(ch.length).toBe(textOf(d, 2).length) // every text box of the slide
    expect(ch.every((c) => c.slideId === 's3' && Object.keys(c.patch!).join() === 'paragraphs')).toBe(true)
    expect(r.notes.join(' ')).toMatch(/I changed the words of slide 3 where they are, so its layout stays as you made it/)
    expect(r.applied).toEqual(['Rewrote slide 3']) // the route reads an answer with no applied line as "I couldn't do that" (what the real run showed)
    expect(r.refused).toEqual([])
  })

  it('an imported slide (no layout content) is changed the same way; a normal slide in the same request still gets its layout rewrite', async () => {
    const d = handDeck()
    const { out, calls } = await run(textTask([2, 4], {}), (card, input) => (card === 'element_text' ? polish(input) : { slides: input.slides.map((x: any) => ({ slideId: x.slideId, content: { ...x.content, title: `${x.content.title} (refined)` } })) }), { doc: d })
    const r = done(out)
    expect(calls.cards.sort()).toEqual(['element_text', 'text'])
    expect(r.compiled.edits.map((e) => e.slideId)).toEqual(['s2'])
    expect(new Set(r.slideOps.elementChanges.map((c) => c.slideId))).toEqual(new Set(['s4']))
  })

  it('"shorter" is checked over the whole slide: an answer that is not shorter is asked again once, then refused with the reason (nothing changed)', async () => {
    const d = handDeck()
    let asks = 0
    const { out } = await run(textTask(3, { request: 'make it shorter', length: 'shorter' }), (_c, input) => { asks++; expect(input.words.atMost).toBeGreaterThan(0); return polish(input) }, { doc: d })
    const r = done(out)
    expect(asks).toBe(2)
    expect(r.slideOps.elementChanges).toEqual([])
    expect(r.refused.join(' ')).toMatch(/Slide 3: I couldn't do that \(it has \d+ words \(\d+ letters\); it needs at most \d+ words and \d+ letters/)
  })

  it('"add 2 points" goes to the box that holds the points, which must come back with exactly that many', async () => {
    const d = handDeck()
    // one list box of three lines (as an imported PowerPoint slide has), not one box per point
    const body = d.slides[2]!.elements.find((e) => e.type === 'text' && (e as { role?: string }).role === 'body') as { paragraphs: { runs: { text: string }[] }[] }
    body.paragraphs = ['First point here', 'Second point here', 'Third point here'].map((text) => ({ runs: [{ text }] }))
    d.slides[2]!.elements = d.slides[2]!.elements.filter((e) => e.type !== 'text' || e === (body as unknown) || (e as { role?: string }).role === 'title')
    const { out } = await run(textTask(3, { request: 'add 2 more points', addPoints: 2 }), (_c, input) => ({ objects: input.objects.map((o: any) => ({ id: o.id, lines: o.wantLines ? [...o.lines, 'Fourth point here', 'Fifth point here'] : o.lines })) }), { doc: d })
    const r = done(out)
    expect(r.slideOps.elementChanges).toHaveLength(1) // only the list box changed (the title came back the same and stays)
    expect((r.slideOps.elementChanges[0]!.patch!.paragraphs as unknown[]).length).toBe(5)
  })
  it('points that are separate boxes the person placed: no points squeezed into some box; it says a new layout would do it', async () => {
    const { out, calls } = await run(textTask(3, { request: 'add 2 more points', addPoints: 2 }), () => { throw new Error('no writing call') }, { doc: handDeck() })
    const r = done(out)
    expect(calls.write).toBe(0)
    expect(r.slideOps.elementChanges).toEqual([])
    expect(r.refused.join(' ')).toMatch(/Slide 3 was arranged by hand and its points are not one list, so I can't add points without re-arranging it\. Nothing was changed\. Say "give slide 3 a new layout"/)
  })

  it('speaker notes of a hand-moved slide: written as a slide change of their own, checked (not empty, changed)', async () => {
    const d = handDeck()
    const { out, calls } = await run(textTask(3, { request: 'write speaker notes', notesOnly: true }), (card, input) => { expect(card).toBe('slide_notes'); expect(input.slide.boxes.length).toBeGreaterThan(0); return { speakerNotes: 'Here we cover what the slide says, point by point.' } }, { doc: d })
    const r = done(out)
    expect(calls.cards).toEqual(['slide_notes'])
    expect(r.slideOps.speakerNotes).toEqual([{ slideId: 's3', text: 'Here we cover what the slide says, point by point.' }])
    expect(r.applied).toEqual(['Wrote the speaker notes of slide 3'])
    expect(r.slideOps.elementChanges).toEqual([])
  })

  it('a hand-made slide with no text, and a locked slide, are still left alone, with the reason', async () => {
    const d = handDeck()
    d.slides[2]!.elements = d.slides[2]!.elements.filter((e) => e.type !== 'text')
    const { out, asked } = await runProceed(textTask([2, 3, 11], {}), (card, input) => (card === 'element_text' ? polish(input) : { slides: input.slides.map((x: any) => ({ slideId: x.slideId, content: { ...x.content, title: `${x.content.title} (refined)` } })) }), { doc: d })
    expect(asked).toMatch(/not on slide 3 \(it has no text I can change\) and slide 11 \(it is locked\)|slide 3.*no text I can change/)
    const r = done(out)
    expect(r.compiled.edits.map((e) => e.slideId)).toEqual(['s2'])
  })
})

describe('pass B: a new layout for a slide arranged by hand is asked first, never refused silently', () => {
  const layoutTask = (n: number, values: Record<string, unknown> = {}) => ({ tasks: [{ family: 'layout' as const, targets: [{ by: 'number' as const, n }], values }] })
  const asProcess = (input: any) => ({ slides: input.slides.map((x: any) => ({ slideId: x.slideId, content: { layout: 'process', title: x.content.title, steps: x.content.bullets.map((b: string) => ({ label: b.slice(0, 12), detail: b })), speakerNotes: '', sources: [] } })) })
  it('asks (nothing written or charged), and on "Yes" re-lays it out: the change carries the confirmation, so the server check lets it through', async () => {
    const d = deck(); d.slides[2]!.manual = true
    const first = await run(layoutTask(3, { layout: 'process' }), () => { throw new Error('no writing before the person agrees') }, { doc: d })
    expect(first.out.kind).toBe('ask')
    if (first.out.kind !== 'ask') return
    expect(first.out.question.text).toMatch(/^Slide 3 was arranged by hand\. A new layout re-places everything on it from its words, so your own placement and sizes go \(Undo brings them back\)\. Nothing was changed yet\. Go ahead\?$/)
    expect(first.calls.write).toBe(0)
    const yes = first.out.question.options[0]!.confirm
    expect(yes).toEqual({ kind: 'relayout', slideIds: ['s3'], layout: 'process' })
    const second = await run({}, (_c, input) => asProcess(input), { doc: d, confirm: yes as never })
    const r = done(second.out)
    expect(r.compiled.edits.map((e) => [e.slideId, e.content.layout])).toEqual([['s3', 'process']])
    expect(r.refused).toEqual([])
  })
  it('"make slide 3 more professional" read as new words AND a new layout on an imported slide (what the real model did): no "do the rest?" question, the words change in place, the layout part is left out unpriced and said', async () => {
    const d = deck(); d.slides[2]!.manual = true; delete (d.slides[2] as { content?: unknown }).content
    const f = fake({ tasks: [{ family: 'text', targets: [{ by: 'number', n: 3 }], values: { request: 'make it more professional' } }, { family: 'layout', targets: [{ by: 'number', n: 3 }], values: {} }] }, (card, input) => { expect(card).toBe('element_text'); return { objects: input.objects.map((o: any) => ({ id: o.id, lines: o.lines.map((l: string) => `${l} (refined)`) })) } })
    const out = await runAssistant({ doc: d, ent: pro, instruction: 'make slide 3 more professional', activeSlideId: 's3' }, f.deps)
    const r = done(out)
    expect(f.calls.cards).toEqual(['element_text'])
    expect(r.slideOps.elementChanges.length).toBeGreaterThan(0)
    expect(r.notes.join(' ')).toMatch(/Slide 3 came from a file or was built by hand, so I kept its layout\./)
    expect(r.refused).toEqual([])
    expect(f.calls.authorized).toEqual([1]) // only the words were priced
  })
  it('a slide imported from a file has no layout to change: a NAMED layout is refused with what can be done instead; nothing is written', async () => {
    const d = deck(); d.slides[2]!.manual = true; delete (d.slides[2] as { content?: unknown }).content
    const { out, calls } = await run(layoutTask(3, { layout: 'process' }), () => { throw new Error('no writing') }, { doc: d })
    const r = done(out)
    expect(calls.write).toBe(0)
    expect(r.refused.join(' ')).toMatch(/Slide 3 came from a file or was built by hand, so it has no layout I can change\. I can still change its words where they are \("rewrite the words of slide 3"\)/)
  })
  it('"make slide 3 more professional" read as ONLY a new layout on an imported slide (what the real model did): the words are offered, never guessed; "Yes" rewrites them in place with the person\'s own request', async () => {
    const d = deck(); d.slides[2]!.manual = true; delete (d.slides[2] as { content?: unknown }).content
    const f = fake({ tasks: [{ family: 'layout', targets: [{ by: 'number', n: 3 }], values: {} }] }, () => { throw new Error('no writing before the person agrees') })
    const out = await runAssistant({ doc: d, ent: pro, instruction: 'make slide 3 more professional', activeSlideId: 's3' }, f.deps)
    expect(out.kind).toBe('ask')
    if (out.kind !== 'ask') return
    expect(out.question.text).toBe('Slide 3 came from a file or was built by hand, so it has no layout I can change. I can tidy how it looks (line up, space and size what is there, every word kept), or make its words more polished where they are. Nothing was changed yet. Which would you like?')
    expect(f.calls.write).toBe(0) // (the reservation made before a question is given back by the route, as for every question)
    expect(out.question.options.map((o) => o.label)).toEqual(['Tidy how it looks', 'Change the words', 'No, leave it'])
    // pass F: "Tidy how it looks" runs the polish on that slide, by code (no model)
    const tidy = out.question.options[0]!.confirm as { kind: string; tasks: { family: string }[] }
    expect(tidy).toMatchObject({ kind: 'proceed', tasks: [{ family: 'polish', targets: [{ by: 'number', n: 3 }] }] })
    const tidied = done((await run({}, () => { throw new Error('no writing for a tidy') }, { doc: d, confirm: tidy as never })).out)
    expect(tidied.families).toEqual(['polish'])
    const yes = out.question.options[1]!.confirm
    expect(yes).toEqual({ kind: 'text_bulk', request: 'make slide 3 more professional', slideIds: ['s3'] })
    const second = await run({}, (card, input) => { expect(card).toBe('element_text'); return { objects: input.objects.map((o: any) => ({ id: o.id, lines: o.lines.map((l: string) => `${l} (refined)`) })) } }, { doc: d, confirm: yes as never })
    const r = done(second.out)
    expect(r.slideOps.elementChanges.length).toBeGreaterThan(0)
    expect(r.compiled.edits).toEqual([])
    expect(r.notes.join(' ')).toMatch(/I changed the words of slide 3 where they are/)
  })
  it('the compile check refuses a new layout on a hand-edited slide unless the change carries the person\'s confirmation (set by code from it)', async () => {
    const { compileAssist } = await import('../ai/ai-assist.ts')
    const d = deck(); d.slides[2]!.manual = true
    const c = { layout: 'process', title: 'Education', steps: [{ label: 'One', detail: 'One' }, { label: 'Two', detail: 'Two' }, { label: 'Three', detail: 'Three' }], speakerNotes: '', sources: [] }
    const out = (ops: unknown[]) => ({ reply: 'ok', operations: ops, unsupported: [], onTopic: true }) as never
    const without = compileAssist(d, out([{ op: 'restructure_slide', slideId: 's3', content: c }]), { features: { premiumTemplates: true } } as never, 'deck')
    expect(without.edits).toEqual([])
    expect(without.refused.join(' ')).toMatch(/Slide 3 was edited by hand/)
    const confirmed = compileAssist(d, out([{ op: 'restructure_slide', slideId: 's3', content: c, overHand: true }]), { features: { premiumTemplates: true } } as never, 'deck')
    expect(confirmed.edits.map((e) => e.slideId)).toEqual(['s3'])
  })
})

describe('context: the words of a SELECTED text box (and nothing else)', () => {
  const proAdv = { features: { premiumTemplates: true, advancedEditor: true } } as never // (changing objects is part of the advanced editor)
  const pick = (d: Presentation, slideN: number, role = 'body') => d.slides[slideN - 1]!.elements.find((e) => e.type === 'text' && (e as { role?: string }).role === role)!
  const runOn = async (d: Presentation, elId: string, slideId: string, request: string, writer: (input: any) => unknown) => {
    const f = fake({ tasks: [{ family: 'element', targets: [], values: { elements: [{ by: 'selected' }], ops: [{ op: 'rewrite_text', request }] } }] }, (card, input) => { expect(card).toBe('element_text'); return writer(input) })
    const out = await runAssistant({ doc: d, ent: proAdv, instruction: request, activeSlideId: slideId, selection: { slideIds: [slideId], elementIds: [elId] } }, f.deps)
    return { out, calls: f.calls }
  }
  it('rewrites only that box: its place, size and styling stay, the other objects are untouched, and the call carries the box\'s words and the slide around it', async () => {
    const d = deck()
    const el = pick(d, 2) as { id: string; paragraphs: { runs: { text: string; bold?: boolean; color?: string }[] }[]; fontSize: number; x: number }
    el.paragraphs = [{ runs: [{ text: 'Teams compete through a regular league season.', bold: true, color: 'accent' }] }]
    let seen: any = null
    const { out, calls } = await runOn(d, el.id, 's2', 'make this more detailed and professional', (input) => { seen = input; return { objects: input.objects.map((o: any) => ({ id: o.id, lines: ['Teams compete across a full league season, each playing every rival.'] })) } })
    expect(calls.write).toBe(1)
    expect(seen.request).toBe('make this more detailed and professional')
    expect(seen.objects[0].lines).toEqual(['Teams compete through a regular league season.'])
    expect(seen.slide.title).toBe('Early life') // the slide it sits on, for context
    const r = done(out)
    expect(r.compiled.edits).toEqual([]) // the SLIDE's words were not rewritten
    expect(r.slideOps.elementChanges).toHaveLength(1)
    const ch = r.slideOps.elementChanges[0]!
    expect(ch.elementId).toBe(el.id)
    expect(ch.patch!.paragraphs).toEqual([{ runs: [{ text: 'Teams compete across a full league season, each playing every rival.', bold: true, color: 'accent' }] }]) // the styling stays
    expect(Object.keys(ch.patch!)).toEqual(['paragraphs']) // nothing else about the box is touched
    expect(ch.verb).toBe('Rewrote the words of {}') // (the wording the editor builds its "Done" line from)
  })
  describe('the words the person TYPED ("change the title to Q3 results") go in exactly, by code (suite 132 found a writer turning "Trust check title" into "Trust Check")', () => {
    const typed = async (d: Presentation, elId: string, text: string, say = `change it to "${text}"`) => {
      const f = fake({ tasks: [{ family: 'element', targets: [], values: { elements: [{ by: 'selected' }], ops: [{ op: 'rewrite_text', request: say, text }] } }] }, () => { throw new Error('no writing call for words the person typed') })
      const out = await runAssistant({ doc: d, ent: proAdv, instruction: say, activeSlideId: 's2', selection: { slideIds: ['s2'], elementIds: [elId] } }, f.deps)
      return { r: done(out), calls: f.calls }
    }
    it('letter for letter, the box keeps its styling, no writing call and nothing counted as written by a model', async () => {
      const d = deck()
      const el = pick(d, 2) as { id: string; paragraphs: { runs: { text: string; bold?: boolean; color?: string }[] }[] }
      el.paragraphs = [{ runs: [{ text: 'Untitled presentation', bold: true, color: 'accent' }] }]
      const { r, calls } = await typed(d, el.id, 'Trust check title')
      expect(calls.write).toBe(0)
      expect(r.slideOps.elementChanges).toHaveLength(1)
      expect(r.slideOps.elementChanges[0]!.patch!.paragraphs).toEqual([{ runs: [{ text: 'Trust check title', bold: true, color: 'accent' }] }])
      expect(r.slideOps.elementChanges[0]!.verb).toBe('Changed the words of {}')
      expect(r.written).toBe(0)
    })
    it('their own figures replace the old ones (no "dropped the figure" refusal), and a new line makes a new line', async () => {
      const d = deck()
      const el = pick(d, 2) as { id: string; paragraphs: { runs: { text: string }[] }[] }
      el.paragraphs = [{ runs: [{ text: 'Revenue grew 40% in 2025' }] }]
      const { r } = await typed(d, el.id, 'Growth ahead\nQ3 plan')
      expect(r.refused).toEqual([])
      expect(r.slideOps.elementChanges[0]!.patch!.paragraphs!.map((p: { runs: { text: string }[] }) => p.runs.map((x) => x.text).join(''))).toEqual(['Growth ahead', 'Q3 plan'])
    })
    it('words it already has: nothing changed, said as already so', async () => {
      const d = deck()
      const el = pick(d, 2) as { id: string; paragraphs: { runs: { text: string }[] }[] }
      el.paragraphs = [{ runs: [{ text: 'Same words' }] }]
      const { r } = await typed(d, el.id, 'Same words')
      expect(r.slideOps.elementChanges).toEqual([])
      expect(r.already.join(' ')).toMatch(/already says that/)
    })
  })
  it('keeps every figure: an answer that drops one leaves the box exactly as it was and says so', async () => {
    const d = deck()
    const el = pick(d, 2) as { id: string; paragraphs: { runs: { text: string }[] }[] }
    el.paragraphs = [{ runs: [{ text: 'Revenue grew 40% to 2.5M in 2025.' }] }]
    const { out } = await runOn(d, el.id, 's2', 'make it shorter', (input) => ({ objects: input.objects.map((o: any) => ({ id: o.id, lines: ['Revenue grew a lot.'] })) }))
    const r = done(out)
    expect(r.slideOps.elementChanges).toEqual([])
    expect(r.refused.join(' ')).toMatch(/I couldn't rewrite .* \(it dropped the figures 40, 2.5, 2025\), so I left it exactly as it was/)
  })
  it('a figure the person names is a change they asked for: "update the 25 to 21" may drop the old figure, but a rewrite that does not carry the new one is still refused', async () => {
    const d = deck()
    const el = pick(d, 2) as { id: string; paragraphs: { runs: { text: string }[] }[] }
    el.paragraphs = [{ runs: [{ text: 'Revenue and profit FY25-FY26 (INR crore)' }] }]
    const ok = await runOn(d, el.id, 's2', 'i am telling you man update the 25 to 21', (input) => ({ objects: input.objects.map((o: any) => ({ id: o.id, lines: ['Revenue and profit FY21-FY26 (INR crore)'] })) }))
    expect(done(ok.out).slideOps.elementChanges).toHaveLength(1)
    const bad = await runOn(d, el.id, 's2', 'update the 25 to 21', (input) => ({ objects: input.objects.map((o: any) => ({ id: o.id, lines: ['Revenue and profit over the years'] })) }))
    expect(done(bad.out).slideOps.elementChanges).toEqual([])
  })
  it('an answer that comes back the same, or empty, changes nothing and says so', async () => {
    for (const [lines, why] of [[['First point here'], /came back with the same words/], [[], /came back empty/]] as const) {
      const d = deck()
      const el = pick(d, 2) as { id: string; paragraphs: { runs: { text: string }[] }[] }
      el.paragraphs = [{ runs: [{ text: 'First point here' }] }]
      const { out } = await runOn(d, el.id, 's2', 'rewrite this', (input) => ({ objects: input.objects.map((o: any) => ({ id: o.id, lines })) }))
      const r = done(out)
      expect(r.slideOps.elementChanges).toEqual([])
      expect(r.refused.join(' ')).toMatch(why)
    }
  })
  it('a selected object that is not text is said plainly, and nothing is written', async () => {
    const d = deck()
    const pic = { id: 'pic1', type: 'image', src: 'https://x.test/a.png', alt: 'cup', x: 0, y: 0, width: 300, height: 200, rotation: 0, locked: false, zIndex: 9, opacity: 1, fit: 'cover', clip: 'none' }
    ;(d.slides[1]!.elements as unknown[]).push(pic)
    const f = fake({ tasks: [{ family: 'element', targets: [], values: { elements: [{ by: 'selected' }], ops: [{ op: 'rewrite_text', request: 'rewrite this' }] } }] })
    const out = await runAssistant({ doc: d, ent: proAdv, instruction: 'rewrite this', activeSlideId: 's2', selection: { slideIds: ['s2'], elementIds: ['pic1'] } }, f.deps)
    const r = done(out)
    expect(f.calls.write).toBe(0)
    expect(r.refused.join(' ')).toMatch(/picture is not text, so I could not rewrite its words/)
  })
  it('rebuiltParagraphs: a line that changed takes its paragraph\'s styling; a line that did not is kept exactly (mixed styling and all); extra lines follow the first', async () => {
    const { rebuiltParagraphs } = await import('./capabilities/elements.ts')
    const old = [
      { runs: [{ text: 'Revenue grew ' }, { text: '40%', bold: true, color: 'accent' }], list: 'bullet' as const },
      { runs: [{ text: 'Costs fell', italic: true }] },
    ]
    const out = rebuiltParagraphs(old as never, ['Revenue grew 40%', 'Costs fell sharply', 'And margins rose'])
    expect(out[0]).toEqual(old[0]) // unchanged words: the mixed styling survives untouched
    expect(out[1]).toEqual({ runs: [{ text: 'Costs fell sharply', italic: true }] })
    expect(out[2]).toEqual({ runs: [{ text: 'And margins rose' }], list: 'bullet' }) // an extra line follows the first paragraph
  })
  it('what is selected reaches the understanding step with enough of it to decide: the words, a table\'s headers, a chart\'s series', async () => {
    const d = deck()
    const el = pick(d, 2) as { id: string; paragraphs: { runs: { text: string }[] }[] }
    el.paragraphs = [{ runs: [{ text: 'Teams compete through a regular league season.' }] }]
    ;(d.slides[1]!.elements as unknown[]).push(
      { id: 'tb1', type: 'table', header: ['Plan', 'Price'], rows: [['Basic', '$12']], x: 0, y: 0, width: 300, height: 200, rotation: 0, locked: false, zIndex: 8, opacity: 1 },
      { id: 'ch1', type: 'chart', chartType: 'bar', labels: ['Q1', 'Q2'], series: [{ name: 'Revenue', values: [1, 2] }], x: 0, y: 0, width: 300, height: 200, rotation: 0, locked: false, zIndex: 7, opacity: 1 },
    )
    const state = buildState(d, { activeSlideId: 's2', selection: { slideIds: ['s2'], elementIds: [el.id, 'tb1', 'ch1'] } })
    const p = understandPrompt(state, 'make this more professional', [])
    const focus = JSON.parse(p.prompt.match(/<focus>(.*?)<\/focus>/)![1]!)
    expect(focus.selected).toHaveLength(3)
    expect(focus.selected[0].text).toBe('Teams compete through a regular league season.')
    expect(focus.selected[1]).toMatchObject({ slide: 2, what: 'the table', table: '2 rows × 2 columns; headers: Plan, Price' })
    expect(focus.selected[2]).toMatchObject({ slide: 2, what: 'the chart', chart: 'bar; 1 series (Revenue); 2 labels' })
    expect(JSON.stringify(focus.selected)).not.toContain('$12') // the cells themselves are not sent: the capability reads the real table
  })
})

describe('the selection decides, in code (retargetToSelection)', () => {
  const T = (values: object, targets: unknown[] = []) => ({ family: 'text', targets, values })
  const withSel = (d: Presentation, elId: string) => buildState(d, { activeSlideId: 's2', selection: { slideIds: ['s2'], elementIds: [elId] } })
  const textEl = (d: Presentation) => d.slides[1]!.elements.find((e) => e.type === 'text')!
  const parse = (tasks: unknown[]) => intentSchema.parse({ kind: 'edit', clarity: 'act', tasks })
  it('a words change aimed at the slide on screen, with text selected, becomes a rewrite of THAT box (the model still says what the change is)', () => {
    const d = deck(); const el = textEl(d)
    for (const targets of [[], [{ by: 'current' }], [{ by: 'number', n: 2 }]]) {
      const out = retargetToSelection(parse([T({ request: 'make it more professional' }, targets)]), withSel(d, el.id), 'make this more professional')
      expect(out.tasks[0]).toMatchObject({ family: 'element', targets: [], values: { elements: [{ by: 'selected' }], ops: [{ op: 'rewrite_text', request: 'make it more professional' }] } })
    }
  })
  it('an explicit scope always wins: a message that names a slide, the deck or every slide is left exactly as the understanding read it', () => {
    const d = deck(); const el = textEl(d)
    for (const say of ['make the whole slide shorter', 'improve the entire presentation', 'shorten every slide', 'make slide 3 shorter']) {
      const out = retargetToSelection(parse([T({ request: 'shorten it' })]), withSel(d, el.id), say)
      expect(out.tasks[0]!.family, say).toBe('text')
    }
  })
  it('left alone when it is not a words change on the slide on screen, when the notes are the subject, or when what is selected is not text', () => {
    const d = deck(); const el = textEl(d)
    const sel = withSel(d, el.id)
    expect(retargetToSelection(parse([T({ request: 'write notes', notesOnly: true })]), sel, 'write the notes').tasks[0]!.family).toBe('text')
    expect(retargetToSelection(parse([T({ request: 'shorten' }, [{ by: 'all' }])]), sel, 'shorten').tasks[0]!.family).toBe('text')
    expect(retargetToSelection(parse([{ family: 'palette', targets: [], values: { mode: 'dark' } }]), sel, 'dark').tasks[0]!.family).toBe('palette')
    const pic = { id: 'pic9', type: 'image', src: 'https://x.test/a.png', alt: 'x', x: 0, y: 0, width: 10, height: 10, rotation: 0, locked: false, zIndex: 1, opacity: 1, fit: 'cover', clip: 'none' }
    ;(d.slides[1]!.elements as unknown[]).push(pic)
    expect(retargetToSelection(parse([T({ request: 'shorten' })]), withSel(d, 'pic9'), 'shorten').tasks[0]!.family).toBe('text') // a picture is not text: the normal path says so
    expect(retargetToSelection(parse([T({ request: 'shorten' })]), buildState(d, { activeSlideId: 's2' }), 'shorten').tasks[0]!.family).toBe('text') // nothing selected: the slide
  })
  it('end to end: with text selected, "rewrite this" writes only that box', async () => {
    const d = deck()
    const el = d.slides[1]!.elements.find((e) => e.type === 'text') as { id: string; paragraphs: { runs: { text: string }[] }[] }
    el.paragraphs = [{ runs: [{ text: 'Teams compete through a regular league season.' }] }]
    const f = fake({ tasks: [{ family: 'text', targets: [{ by: 'current' }], values: { request: 'make it more professional' } }] }, (card, input) => { expect(card).toBe('element_text'); return { objects: input.objects.map((o: any) => ({ id: o.id, lines: ['Teams play a full league season against every rival.'] })) } })
    const out = done(await runAssistant({ doc: d, ent: { features: { premiumTemplates: true, advancedEditor: true } } as never, instruction: 'rewrite this more professionally', activeSlideId: 's2', selection: { slideIds: ['s2'], elementIds: [el.id] } }, f.deps))
    expect(out.compiled.edits).toEqual([])
    expect(out.slideOps.elementChanges.map((c) => c.elementId)).toEqual([el.id])
  })

  // ── 2026-12-21 second real-model list (suite 168): one structure per cause, never a patch
  it('a KIND of font ("a serif font") is code\'s pick: styleFromWords reads the words, pairForStyle picks a pair and moves on when the deck already has it', async () => {
    const { styleFromWords, pairForStyle } = await import('./font-styles.ts')
    expect(styleFromWords('Use a serif font for the headings')).toBe('serif')
    expect(styleFromWords('use a sans-serif font')).toBe('sans')
    expect(styleFromWords('something rounded and friendly')).toBe('rounded')
    expect(styleFromWords('monospace headings')).toBe('mono')
    expect(styleFromWords('make the fonts look better')).toBeNull()
    expect(pairForStyle('serif', 'Inter')).toBe('playfair')
    expect(pairForStyle('serif', 'Playfair Display')).toBe('dmserif')
    expect(pairForStyle('mono', 'Space Mono')).toBe('mono') // (only one pair of that kind: kept)
  })
  it('an agenda lists the deck\'s OWN slide titles (code), frame slides never, the section dividers when there are three or more, and a person\'s own list is left alone', async () => {
    const { agendaFromDeck, agendaTitles } = await import('./deck-derived.ts')
    const rows = [{ layout: 'title', title: 'Larkspur' }, { layout: 'title-body', title: 'Why traders need help' }, { layout: 'process', title: 'A trader day' }, { layout: 'metrics', title: 'Early signs' }, { layout: 'thank-you', title: 'Thank you' }]
    expect(agendaTitles(rows).titles).toEqual(['Why traders need help', 'A trader day', 'Early signs'])
    const writer: SlideContent = { layout: 'agenda', title: "Today's Agenda", items: [{ label: 'The Market Challenge', detail: 'made up' }, { label: 'x', detail: 'y' }, { label: 'z' }], speakerNotes: '', sources: [] } as never
    const r = agendaFromDeck(writer, rows, false)
    expect((r.content as { items: { label: string }[] }).items.map((i) => i.label)).toEqual(['Why traders need help', 'A trader day', 'Early signs'])
    expect(agendaFromDeck(writer, rows, true).content).toBe(writer)
    const sections = [...rows.slice(0, 1), ...['One', 'Two', 'Three'].map((t) => ({ layout: 'section-divider', title: t })), ...rows.slice(1)]
    expect(agendaTitles(sections).titles).toEqual(['One', 'Two', 'Three'])
    const many = Array.from({ length: 12 }, (_, i) => ({ layout: 'title-body', title: `Slide ${i}` }))
    expect(agendaFromDeck(writer, many, false).note).toMatch(/first 8 of the 12/)
    expect(agendaFromDeck(writer, rows.slice(0, 2), false).content).toBe(writer) // (fewer than three titles: the writer's stays)
  })
  it('"more persuasive / casual" is a rewrite of the words, not a tidy; "more professional" and look words stay a tidy', async () => {
    const { voiceIsText } = await import('./pipeline.ts')
    const T = (family: string): any => ({ family, targets: [{ by: 'number', n: 4 }], values: {} })
    const fixed = voiceIsText({ tasks: [T('polish')] }, 'Make slide 4 more persuasive')
    expect(fixed.tasks).toHaveLength(1)
    expect(fixed.tasks[0]).toMatchObject({ family: 'text', targets: [{ by: 'number', n: 4 }], values: { request: 'Make slide 4 more persuasive' } })
    const plan = { tasks: [T('polish')] }
    expect(voiceIsText(plan, 'make slide 4 more professional')).toBe(plan)
    expect(voiceIsText(plan, 'make slide 4 more casual with a new layout')).toBe(plan)
    const withText = { tasks: [T('polish'), T('text')] }
    expect(voiceIsText(withText, 'make slide 4 more persuasive')).toBe(withText)
  })
  it('"ready for printing" is said as not an edit (no tasks, "print" listed); "add a slide about printing" is untouched', async () => {
    const { printIsNotAnEdit } = await import('./pipeline.ts')
    const plan: any = { tasks: [{ family: 'element', targets: [], values: {} }], unsupported: [] }
    expect(printIsNotAnEdit(plan, 'Make my deck ready for printing')).toMatchObject({ tasks: [], unsupported: ['print'] })
    expect(printIsNotAnEdit(plan, 'make it print friendly')).toMatchObject({ tasks: [], unsupported: ['print'] })
    expect(printIsNotAnEdit(plan, 'add a slide about printing')).toBe(plan)
  })
  it('"animate every slide" is the deck\'s motion, never a plain transition; a message that says transition, between, arrive or a named effect keeps the plan; one slide keeps the plan', async () => {
    const { animateIsMotion } = await import('./pipeline.ts')
    const tr: any = { family: 'transition', targets: [{ by: 'all' }], values: { type: 'fade' } }
    const plan: any = { tasks: [tr] }
    expect(animateIsMotion(plan, 'Animate every slide').tasks).toEqual([{ family: 'motion', targets: [], values: { preset: 'rise' } }])
    expect(animateIsMotion(plan, 'please add animation to the whole deck').tasks[0].family).toBe('motion')
    for (const say of ['Add a fade transition between all slides', 'animate every slide with a fade', 'animate slide 3', 'animate how every slide arrives']) expect(animateIsMotion(plan, say)).toBe(plan)
    const every: any = { tasks: [{ family: 'element', targets: [{ by: 'all' }], values: { elements: [{ by: 'all_objects' }], ops: [{ op: 'animate', effect: 'fade-in' }] } }] }
    expect(animateIsMotion(every, 'Animate every slide').tasks[0].family).toBe('motion')
    expect(animateIsMotion(every, 'Animate every title on every slide')).toBe(every)
    const both: any = { tasks: [tr, { family: 'motion', targets: [], values: { preset: 'zoom' } }] }
    expect(animateIsMotion(both, 'Animate every slide')).toBe(both)
  })
  it('"change every mention of A to B": the words to find are the message\'s own; a different replacement or an unreadable pair keeps the plan', async () => {
    const { replaceFromWords } = await import('./pipeline.ts')
    const T = (find: string, to: string): any => ({ tasks: [{ family: 'element', targets: [{ by: 'all' }], values: { elements: [{ by: 'all_text' }], ops: [{ op: 'replace_words', find, with: to }] } }] })
    const op = (i: any) => i.tasks[0].values.ops[0]
    expect(op(replaceFromWords(T('mention of Larkspur', 'Fieldnote'), 'Change every mention of Larkspur to Fieldnote')).find).toBe('Larkspur')
    expect(op(replaceFromWords(T('Acme Corp', 'Fieldnote'), 'replace the name Acme Corp with Fieldnote everywhere')).find).toBe('Acme Corp')
    expect(op(replaceFromWords(T('traders', 'merchants'), 'Replace the word traders with merchants everywhere in the deck')).find).toBe('traders')
    expect(op(replaceFromWords(T('x', 'Other'), 'Change every mention of Larkspur to Fieldnote')).find).toBe('x')
    const none = T('foo', 'bar')
    expect(replaceFromWords(none, 'make the deck better')).toBe(none)
  })
  it('"add a text box that says …": the model\'s guesses (a rectangle, words on the selection, nothing) become one add_text with the person\'s own words; a shape asked for by name is untouched', async () => {
    const { textBoxIsAdd, wordsOfTextBox } = await import('./pipeline.ts')
    const T = (ops: object[]): any => ({ family: 'element', targets: [{ by: 'number', n: 9 }], values: { elements: [{ by: 'selected' }], ops } })
    const say = "Add a text box on slide 9 that says 'Limited seats'"
    for (const plan of [{ tasks: [T([{ op: 'add_shape', shape: 'rect' }])], unsupported: [] }, { tasks: [T([{ op: 'rewrite_text', request: 'x', text: 'Limited seats' }])], unsupported: [] }]) {
      const out: any = textBoxIsAdd(plan as any, say)
      expect(out.tasks[0].values.ops).toEqual([{ op: 'add_text', text: 'Limited seats' }])
      expect(out.tasks[0].values.elements).toEqual([])
      expect(out.tasks[0].targets).toEqual([{ by: 'number', n: 9 }])
    }
    const nothing: any = textBoxIsAdd({ tasks: [], unsupported: [] } as any, 'Add a text box on slide 4 saying Welcome home')
    expect(nothing.tasks[0]).toMatchObject({ family: 'element', targets: [{ by: 'number', n: 4 }], values: { ops: [{ op: 'add_text', text: 'Welcome home' }] } })
    expect((textBoxIsAdd({ tasks: [], unsupported: [] } as any, 'insert a text box') as any).tasks[0].values.ops).toEqual([{ op: 'add_text' }])
    const shape: any = { tasks: [T([{ op: 'add_shape', shape: 'rect' }])], unsupported: [] }
    expect(textBoxIsAdd(shape, 'add a rectangle behind the text box')).toBe(shape)
    expect(textBoxIsAdd(shape, 'add a shape on slide 9')).toBe(shape)
    const resize: any = { tasks: [T([{ op: 'resize', scale: 1.3 }])], unsupported: [] }
    expect(textBoxIsAdd(resize, 'make the text box bigger')).toBe(resize)
    expect(wordsOfTextBox('add a text box with the words "Hello there"')).toBe('Hello there')
    expect(wordsOfTextBox('add a text box')).toBeUndefined()
    // a description the model typed as if it were the words ("with a catchy slogan") is dropped: the box waits empty
    const slogan: any = textBoxIsAdd({ tasks: [T([{ op: 'add_text', text: 'Catchy slogan' }])], unsupported: [] } as any, 'add a text box on slide 4 with a catchy slogan')
    expect(slogan.tasks[0].values.ops).toEqual([{ op: 'add_text' }])
    const low: any = textBoxIsAdd({ tasks: [T([{ op: 'add_text' }])], unsupported: [] } as any, 'add an empty text box at the bottom of slide 3')
    expect(low.tasks[0].values.ops).toEqual([{ op: 'add_text', at: 'bottom' }])
  })
  it('"a 3D deck with rotating cubes" drops the animation the model guessed and says so; a 3D chart keeps the plan', async () => {
    const { threeDIsNotYet } = await import('./pipeline.ts')
    const plan: any = { tasks: [{ family: 'motion', targets: [], values: { preset: 'zoom' } }, { family: 'palette', targets: [], values: { mode: 'dark' } }], unsupported: [] }
    const out: any = threeDIsNotYet(plan, 'Make this a 3D deck with rotating cubes and make it dark')
    expect(out.tasks.map((t: any) => t.family)).toEqual(['palette'])
    expect(out.unsupported).toEqual(['three_d'])
    expect(threeDIsNotYet(plan, 'add a 3D pie chart')).toBe(plan)
    expect(threeDIsNotYet(plan, 'make the chart 3D')).toBe(plan)
    expect(threeDIsNotYet(plan, 'make this deck 3D').unsupported).toEqual(['three_d'])
  })
  it('a glow on a PICTURE is said as not available (code, never listed); a glow on words, and the rest of the message, are untouched', async () => {
    const { pictureGlowIsNotYet } = await import('./pipeline.ts')
    const T = (ops: object[]): any => ({ family: 'element', targets: [{ by: 'number', n: 3 }], values: { elements: [{ by: 'type', type: 'image' }], ops } })
    const glowy: any = { tasks: [T([{ op: 'picture_style', shadow: 'none' }, { op: 'text_style', shadow: 'glow', glowColor: '#FF00FF' }])], unsupported: [] }
    expect(pictureGlowIsNotYet(glowy, 'Make the picture on slide 3 glow neon pink')).toMatchObject({ tasks: [], unsupported: ['picture_glow'] })
    const mixed: any = { tasks: [T([{ op: 'picture_style', shadow: 'strong' }, { op: 'picture_style', corners: 'round' }])], unsupported: [] }
    const out: any = pictureGlowIsNotYet(mixed, 'make the picture round and glow')
    expect(out.tasks[0].values.ops).toEqual([{ op: 'picture_style', corners: 'round' }])
    expect(out.unsupported).toEqual(['picture_glow'])
    const bordery: any = { tasks: [T([{ op: 'picture_style', border: 'pink' }])], unsupported: [] }
    expect(pictureGlowIsNotYet(bordery, 'Make the picture on slide 3 glow neon pink')).toMatchObject({ tasks: [], unsupported: ['picture_glow'] })
    const shapey: any = { tasks: [T([{ op: 'shape_style', outline: 'pink' }])], unsupported: [] }
    expect(pictureGlowIsNotYet(shapey, 'Make the picture on slide 3 glow neon pink')).toMatchObject({ tasks: [], unsupported: ['picture_glow'] })
    expect(pictureGlowIsNotYet(glowy, 'make the title glow')).toBe(glowy)
    expect(pictureGlowIsNotYet(glowy, 'make the picture caption text glow')).toBe(glowy)
    expect(pictureGlowIsNotYet(glowy, 'give the picture a shadow')).toBe(glowy)
  })
  it('suite 174 rules: a font is the deck\'s, an effect\'s kind follows the words, "between 3 and 4" is slide 4, the side is where it comes FROM, "the title" is the title, glitter is not an effect', async () => {
    const m = await import('./pipeline.ts')
    const el = (ops: object[], elements: object[] = [{ by: 'role', role: 'title' }], targets: object[] = [{ by: 'number', n: 1 }]): any => ({ family: 'element', targets, values: { elements, ops } })
    // a font for one slide or object: said; a deck font (no place named), a styled title and other asks stay
    const font: any = { tasks: [el([{ op: 'text_style' }])], unsupported: [] }
    expect(m.fontIsDeckWide(font, 'Change the font of the title on slide 1 to Georgia')).toMatchObject({ tasks: [], unsupported: ['font_per_object'] })
    const both: any = { tasks: [el([{ op: 'text_style', bold: true }, { op: 'text_style' }])], unsupported: [] }
    const kept: any = m.fontIsDeckWide(both, 'make the title on slide 1 bold and in Georgia font')
    expect(kept.tasks[0].values.ops).toEqual([{ op: 'text_style', bold: true }])
    expect(kept.unsupported).toEqual(['font_per_object'])
    expect(m.fontIsDeckWide(font, 'Change the heading font to Georgia')).toBe(font)
    expect(m.fontIsDeckWide(font, 'change the font of every slide to Georgia')).toBe(font)
    expect(m.fontIsDeckWide({ tasks: [{ family: 'fonts', targets: [], values: { font: 'Georgia' } }], unsupported: [] } as any, 'use the Georgia font on slide 3')).toMatchObject({ tasks: [], unsupported: ['font_per_object'] })
    // the effect's kind follows when it plays
    const spin: any = { tasks: [el([{ op: 'animate', effect: 'spin' }])] }
    expect(m.effectKindFollowsWords(spin, 'Let the picture spin as it comes in').tasks[0]!.values).toMatchObject({ ops: [{ op: 'animate', effect: 'spin-in' }] })
    expect(m.effectKindFollowsWords(spin, 'make it spin as it leaves').tasks[0]!.values).toMatchObject({ ops: [{ effect: 'spin-out' }] })
    expect(m.effectKindFollowsWords(spin, 'make the picture spin')).toBe(spin)
    expect(m.effectKindFollowsWords(spin, 'spin to draw attention when it appears')).toBe(spin)
    // between 3 and 4 = slide 4
    const tr: any = { tasks: [{ family: 'transition', targets: [{ by: 'number', n: 3 }], values: { type: 'morph' } }] }
    expect(m.transitionBetweenIsTheLaterSlide(tr, 'make the Morph between slide 3 and slide 4 word by word').tasks[0]!.targets).toEqual([{ by: 'number', n: 4 }])
    expect(m.transitionBetweenIsTheLaterSlide(tr, 'a fade between slides 3 and 5')).toBe(tr)
    // from the bottom = down
    const wipe: any = { tasks: [el([{ op: 'animate', effect: 'wipe-in', direction: 'up' }])] }
    expect(m.animationSideIsWhereItComesFrom(wipe, 'wipe in from the bottom').tasks[0]!.values).toMatchObject({ ops: [{ direction: 'down' }] })
    expect(m.animationSideIsWhereItComesFrom(wipe, 'fly in from the top and from the left')).toBe(wipe)
    expect(m.animationSideIsWhereItComesFrom({ tasks: [el([{ op: 'animate', effect: 'fade-in' }])] } as any, 'fade in from the bottom').tasks[0]!.values).toMatchObject({ ops: [{ effect: 'fade-in' }] })
    // the title is role title
    const head: any = { tasks: [el([{ op: 'move' }], [{ by: 'role', role: 'heading' }])] }
    expect(m.titleWordIsTheTitle(head, 'Move the title on slide 2 to the bottom').tasks[0]!.values).toMatchObject({ elements: [{ role: 'title' }] })
    expect(m.titleWordIsTheTitle(head, 'make the card title bigger')).toBe(head)
    expect(m.titleWordIsTheTitle(head, 'make the headings bigger')).toBe(head)
    // glitter
    const glit: any = { tasks: [el([{ op: 'animate', effect: 'pop-in' }])], unsupported: [] }
    expect(m.particlesAreNotYet(glit, 'Make the title sparkle with glitter')).toMatchObject({ tasks: [], unsupported: ['particles'] })
    expect(m.particlesAreNotYet(glit, 'add a confetti picture to the title')).toBe(glit)
    expect(m.particlesAreNotYet({ tasks: [el([{ op: 'text_style', bold: true }])], unsupported: [] } as any, 'make the title sparkle')).toMatchObject({ unsupported: [] })
  })
  it('a question asserts no fact: the audit never sees an FAQ question (suite 175 E7)', async () => {
    const { statementsOf } = await import('./grounding.ts')
    const c = { layout: 'title-body', title: 'FAQ', bullets: ['Is there a free trial?', 'Our plan costs less than rivals'], speakerNotes: '', sources: [] } as never
    expect(statementsOf(c).map((x) => x.text)).toEqual(['Our plan costs less than rivals'])
  })

  it('suite 175 rules: the words or figure given for a named layout are shown, a companion task does not fight the layout, path words mean a path, word by word is a text animation', async () => {
    const m = await import('./pipeline.ts')
    const { givenForLayout } = await import('./capabilities/writing.ts')
    expect(givenForLayout('big-number', 'Turn slide 4 into a big number slide that shows 85%')).toBe('85%')
    expect(givenForLayout('big-number', 'make slide 4 one big number')).toBe('')
    expect(givenForLayout('big-number', 'make slide 2 a big number: ₹2,499 per month')).toBe('₹2,499')
    expect(givenForLayout('quote', "Make slide 8 a quote slide with the quote 'Less typing, more selling'")).toBe('Less typing, more selling')
    expect(givenForLayout('quote', 'make slide 8 a quote slide')).toBe('')
    expect(givenForLayout('timeline', 'make slide 3 a timeline of 2020, 2021')).toBe('')
    const lay: any = { family: 'layout', targets: [{ by: 'number', n: 4 }], values: { layout: 'big-number' } }
    const txt: any = { family: 'text', targets: [{ by: 'number', n: 4 }], values: { request: 'Display 85%' } }
    const box: any = { family: 'element', targets: [{ by: 'number', n: 4 }], values: { elements: [{ by: 'selected' }], ops: [{ op: 'add_text', text: '85%' }] } }
    expect(m.layoutOwnsItsWords({ tasks: [lay, txt] }, 'Turn slide 4 into a big number slide that shows 85%').tasks).toEqual([lay])
    expect(m.layoutOwnsItsWords({ tasks: [lay, box] }, 'Turn slide 4 into a big number slide that shows 85%').tasks).toEqual([lay])
    const two = { tasks: [lay, txt] }
    expect(m.layoutOwnsItsWords(two, 'Turn slide 4 into a big number slide and make the text shorter')).toBe(two)
    expect(m.layoutOwnsItsWords({ tasks: [lay, { ...txt, targets: [{ by: 'number', n: 5 }] }] }, 'Turn slide 4 into a big number slide that shows 85%').tasks).toHaveLength(2)
    const fly: any = { tasks: [{ family: 'element', targets: [], values: { elements: [{ by: 'role', role: 'title' }], ops: [{ op: 'animate', effect: 'fly-in' }] } }] }
    expect((m.pathWordsMeanAPath(fly, 'Make the title slide along a straight line').tasks[0]!.values as any).ops[0].effect).toBe('path-line')
    expect((m.pathWordsMeanAPath(fly, 'send the picture around in a circle').tasks[0]!.values as any).ops[0].effect).toBe('path-circle')
    expect((m.pathWordsMeanAPath(fly, 'move it along a curved path').tasks[0]!.values as any).ops[0].effect).toBe('path-arc')
    expect(m.pathWordsMeanAPath(fly, 'make the title fly in')).toBe(fly)
    const tr: any = { tasks: [{ family: 'transition', targets: [{ by: 'number', n: 4 }], values: { by: 'word' } }] }
    expect((m.textByIsATextAnimation(tr, 'Animate the text on slide 4 word by word').tasks[0] as any)).toMatchObject({ family: 'element', values: { ops: [{ op: 'animate', by: 'word' }] } })
    expect(m.textByIsATextAnimation(tr, 'make the Morph on slide 4 word by word')).toBe(tr)
  })
  it('suite 176 rules: text by needs its words, "for a moment" is an effect, spin and fade is a spin-in, a flip transition is said, drift is a path', async () => {
    const m = await import('./pipeline.ts')
    const el = (ops: object[]): any => ({ tasks: [{ family: 'element', targets: [], values: { elements: [{ by: 'role', role: 'title' }], ops } }], unsupported: [] })
    const ops = (i: any) => (i.tasks[0].values as any).ops
    expect(ops(m.textByNeedsItsWords(el([{ op: 'animate', effect: 'spin', by: 'letter' }]), 'spin and fade in'))[0]).toEqual({ op: 'animate', effect: 'spin' })
    expect(ops(m.textByNeedsItsWords(el([{ op: 'animate', effect: 'fade-in', by: 'letter' }]), 'type it out letter by letter'))[0].by).toBe('letter')
    expect(ops(m.textByNeedsItsWords(el([{ op: 'animate', effect: 'fade-in', by: 'paragraph' }]), 'bullets one at a time'))[0].by).toBe('paragraph')
    expect(ops(m.emphasisForAMoment(el([{ op: 'shape_style', opacity: 0.5 }]), 'make it half see-through for a moment'))[0]).toMatchObject({ op: 'animate', effect: 'transparency' })
    const kept = el([{ op: 'shape_style', opacity: 0.5 }])
    expect(m.emphasisForAMoment(kept, 'make the picture half see-through')).toBe(kept)
    expect(ops(m.spinAndFadeIsSpinIn(el([{ op: 'animate', effect: 'spin', start: 'click' }, { op: 'animate', effect: 'fade-in', start: 'with' }]), 'make the title spin and fade in at the same time'))).toEqual([{ op: 'animate', effect: 'spin-in', start: 'click' }])
    const tr: any = { tasks: [{ family: 'transition', targets: [{ by: 'number', n: 5 }], values: { type: 'none' } }], unsupported: [] }
    expect(m.flipIsNotATransition(tr, 'Use a flip transition on slide 5')).toMatchObject({ tasks: [], unsupported: ['transition_3d'] })
    expect(m.flipIsNotATransition(tr, 'Use a flip or fade transition on slide 5')).toBe(tr)
    expect(m.flipIsNotATransition(tr, 'flip the picture on slide 5')).toBe(tr)
    const fontTask: any = { tasks: [{ family: 'element', targets: [{ by: 'number', n: 1 }], values: { elements: [{ by: 'role', role: 'title' }], ops: [{ op: 'text_style', words: 'Larkspur' }] } }], unsupported: [] }
    expect(m.fontIsDeckWide(fontTask, 'Change the font of the title on slide 1 to Georgia')).toEqual({ tasks: [], unsupported: ['font_per_object'] })
    const tbl: any = { tasks: [{ family: 'element', targets: [{ by: 'number', n: 1 }], values: { elements: [{ by: 'type', type: 'table' }], ops: [{ op: 'add_chart', chartType: 'bar', labels: ['North'], series: [] }] }, phrase: 'p' }] }
    expect((m.tableIsNotAChart(tbl, 'Add a table with Region, Q1 and Q2: North 10 20, South 15 25').tasks[0] as any)).toMatchObject({ family: 'visual', values: { make: ['table'], where: 'this_slide' } })
    expect(m.tableIsNotAChart(tbl, 'Turn this table into a bar chart')).toBe(tbl)
    const para: any = { tasks: [{ family: 'text', targets: [{ by: 'number', n: 3 }], values: { request: 'into a paragraph', length: 'shorter' } }] }
    expect((m.formatIsNotALengthGoal(para, 'Turn the bullets on slide 3 into one short paragraph').tasks[0] as any).values.length).toBeUndefined()
    expect(m.formatIsNotALengthGoal(para, 'Shorten the bullets on slide 3 into one paragraph')).toBe(para)
    const mv: any = { tasks: [{ family: 'element', targets: [{ by: 'current' }], values: { elements: [{ by: 'type', type: 'image' }], ops: [] } }] }
    expect((m.morphMoveNeedsItsMove(mv, 'Morph the picture on slide 3 to the right').tasks[0] as any).values.ops).toEqual([{ op: 'move', to: 'right' }])
    expect(m.morphMoveNeedsItsMove(mv, 'make the picture bigger')).toBe(mv)
    const rocket: any = { tasks: [{ family: 'icons', targets: [{ by: 'number', n: 2 }], values: { action: 'add', subject: 'rocket', kind: '3d' } }], unsupported: ['3D model rotation'] }
    expect(m.threeDModelIsNotYet(rocket, 'Add a 3D model of a rocket that I can rotate on slide 2')).toEqual({ tasks: [], unsupported: ['three_d'] })
    expect(m.threeDModelIsNotYet(rocket, 'Make the icons clay 3D')).toBe(rocket)
    const pic: any = { tasks: [{ family: 'picture', targets: [{ by: 'number', n: 3 }], values: { source: 'photo', placement: 'background' } }] }
    expect((m.pictureThereFillsTheSlide(pic, 'Make the picture on slide 3 fill the whole slide').tasks[0] as any)).toMatchObject({ family: 'element', values: { ops: [{ op: 'resize', fill: 'slide' }] } })
    expect(m.pictureThereFillsTheSlide(pic, 'Use a photo of a bakery as the background')).toBe(pic)
    expect(m.pictureThereFillsTheSlide(pic, 'Put a new picture that fills the slide')).toBe(pic)
    const fly = el([{ op: 'animate', effect: 'float-in', direction: 'left' }])
    expect(ops(m.pathWordsMeanAPath(fly, 'make the picture slowly drift to the left'))[0]).toMatchObject({ effect: 'path-line', direction: 'left' })
    expect(m.pathWordsMeanAPath(fly, 'make the title float in')).toBe(fly)
  })
  it('"make the whole deck more playful": a mood with no word about the text is ONE template task whatever the model planned (rewrite, palette + fonts, template); words, colours and single slides keep their plan', async () => {
    const { moodIsDesign } = await import('./pipeline.ts')
    const T = (family: string, values: object = {}): any => ({ family, targets: [], values })
    for (const plan of [[T('transform', { goal: 'playful' })], [T('palette', { primary: '#FF6B6B' }), T('fonts', { style: 'rounded' })], [T('polish')]]) {
      const r = moodIsDesign({ tasks: plan }, 'Make the whole deck more playful')
      expect(r.tasks).toHaveLength(1)
      expect(r.tasks[0]).toMatchObject({ family: 'template', values: { mood: 'Make the whole deck more playful' } })
    }
    const lone = { tasks: [T('template', { mood: 'playful' })] }
    expect(moodIsDesign(lone, 'Make the whole deck more playful')).toBe(lone)
    const words = { tasks: [T('transform')] }
    expect(moodIsDesign(words, 'make the whole deck more playful and rewrite the text')).toBe(words)
    expect(moodIsDesign(words, 'make the deck bold with blue colours')).toBe(words)
    expect(moodIsDesign(words, 'make slide 3 more playful')).toBe(words)
  })
  it('a table typed with its column names is read as that grid (columns, rows, figures), and anything that is not a grid is left to the other readers', async () => {
    const { gridFromMessage } = await import('./capabilities/visual.ts')
    const g = gridFromMessage('Add a table with Region, Q1 and Q2: North 10 20, South 15 25')
    expect(g?.header).toEqual(['Region', 'Q1', 'Q2'])
    expect(g?.rows).toEqual([['North', '10', '20'], ['South', '15', '25']])
    expect(gridFromMessage('a table of Product, Price: Pens 1,200 and Ink 3.5')?.rows).toEqual([['Pens', '1,200'], ['Ink', '3.5']])
    expect(gridFromMessage('Add a table with Region, Q1 and Q2: North 10, South 15 25')).toBeNull() // (a row short of a figure is not a grid)
    expect(gridFromMessage('Add a bar chart: North 120, South 95')).toBeNull()
    expect(gridFromMessage('Note: Q1 40, Q2 60')).toBeNull()
  })
  it('who said a quote is checked by code: an attribution nobody gave is not allowed, one written in the message, deck or sources is', async () => {
    const { whoIsUnsupported } = await import('./grounding.ts')
    const ledger = { request: 'Add a quote from Priya Shah, CEO of Acme', deck: 'Larkspur helps traders', sources: '' }
    expect(whoIsUnsupported('Satisfied Larkspur User', ledger)).toBe(true)
    expect(whoIsUnsupported('Priya Shah, CEO of Acme', ledger)).toBe(false)
    expect(whoIsUnsupported('priya shah', ledger)).toBe(false)
    const { whoGiven, theirOwnWords } = await import('./grounding.ts')
    const ravi = { request: 'put a quote from our customer Ravi: "I close my shop on time now"', deck: '', sources: '' }
    expect(whoGiven('Ravi, Market Trader', ravi)).toBe('Ravi') // (the name was given, the job was made up)
    expect(whoGiven('Happy Trader', ravi)).toBeNull()
    expect(whoGiven('Meena, customer', ravi)).toBeNull() // (the name is what counts: a made-up name is never kept for its role)
    expect(theirOwnWords('I close my shop on time now.', ravi)).toBe(true)
    expect(theirOwnWords('I close my shop two hours earlier', ravi)).toBe(false)
    expect(theirOwnWords('on time', ravi)).toBe(false) // (two words are not a statement of theirs)
  })
  it('a rejected slide is sent back with its layout\'s exact shape (from the writer\'s own guide), so "one paragraph" cannot come back as a field the layout does not have', async () => {
    const { shapeOf } = await import('./capabilities/writing.ts')
    expect(shapeOf('split-image-text')).toBe('{layout,title,bullets[1-5],imagePrompt,imageAlt}')
    expect(shapeOf('section-divider')).toBe('{layout,title,subtitle?}')
    expect(shapeOf('comparison')).toBe('{layout,title,left:{heading,bullets[1-4]},right:{heading,bullets[1-4]}}')
    expect(shapeOf('nonsense')).toBeNull()
  })
  it('a multiplier ("3x") on a data slide is a figure of its own: not the person\'s unless "3x" is written in their words', async () => {
    const { figuresNotInSources } = await import('../generation/policy.ts')
    const card = (v: string): SlideContent => ({ layout: 'metrics', title: 'Growth', metrics: [{ value: '300%', label: 'growth' }, { value: v, label: 'scale' }], speakerNotes: '', sources: [] } as never)
    expect(figuresNotInSources(card('3x'), 'revenue grew 300% last year, 3 weeks of data')).toContain('3x')
    expect(figuresNotInSources(card('3x'), 'we grew 3x and 300%')).toEqual([])
  })
  it('team members nobody named are blank with their roles and backgrounds; chart series and pricing tiers named "name" are never treated as people', async () => {
    const { groundSlides } = await import('./grounding.ts')
    const team: SlideContent = { layout: 'team', title: 'Advisors', people: [{ name: 'Domain Advisor', role: 'Retail Expert', bio: 'Deep expertise' }, { name: 'Priya Shah', role: 'CEO', bio: 'Built Acme' }], speakerNotes: '', sources: [] } as never
    const chart: SlideContent = { layout: 'chart', title: 'Sales', chartType: 'bar', labels: ['A', 'B'], series: [{ name: 'Revenue', values: [1, 2] }], takeaway: 'x', speakerNotes: '', sources: [] } as never
    const ctx: any = { instruction: 'Add a slide about our advisors: Priya Shah', memory: undefined, material: [], virtual: { title: 'D', slides: [], theme: {} }, write: async () => ({ unsupported: [] }) }
    const r = await groundSlides(ctx, [team, chart])
    const people = (r.slides[0]!.content as any).people
    expect(people[0]).toMatchObject({ name: '[their name]', role: '[their role]', bio: '[their background]' })
    expect(people[1]).toMatchObject({ name: 'Priya Shah' })
    expect((r.slides[1]!.content as any).series[0].name).toBe('Revenue')
  })
  it('one whole-deck setting is one task: split fonts and palette tasks merge into the first of their family; slide-targeted ones are left alone', async () => {
    const { oneSettingOneTask } = await import('./pipeline.ts')
    const T = (family: string, values: object, targets: object[] = []): any => ({ family, targets, values })
    const r = oneSettingOneTask({ tasks: [T('fonts', { font: 'Playfair Display' }), T('fonts', { bodyFont: 'Inter' }), T('palette', { primary: '#1E3A8A' }), T('palette', { accent: '#EAB308' })] })
    expect(r.tasks).toEqual([T('fonts', { font: 'Playfair Display', bodyFont: 'Inter' }), T('palette', { primary: '#1E3A8A', accent: '#EAB308' })])
    const one = { tasks: [T('fonts', { font: 'A' }), T('palette', { primary: '#111111' })] }
    expect(oneSettingOneTask(one)).toBe(one)
    const targeted = { tasks: [T('palette', { primary: '#111111' }, [{ by: 'number', n: 2 }]), T('palette', { primary: '#222222' }, [{ by: 'number', n: 3 }])] }
    expect(oneSettingOneTask(targeted)).toBe(targeted)
  })
  it('a comparison side that is a company only the message names is blank unless its points are in the message; "Before / After" sides and companies in the deck are untouched', async () => {
    const { outsiderSides, supportedByRequest } = await import('./grounding.ts')
    const cmp = (r: string): SlideContent => ({ layout: 'comparison', title: 'Us vs them', left: { heading: 'Larkspur', bullets: ['Fast'] }, right: { heading: r, bullets: ['Manual entry'] }, speakerNotes: '', sources: [] } as never)
    const ledger = { request: 'Add a slide comparing us with a competitor called PaperBooks', deck: 'Larkspur helps market traders', sources: '' }
    expect([...outsiderSides(cmp('PaperBooks'), ledger).values()]).toEqual(['PaperBooks'])
    expect(outsiderSides(cmp('Larkspur'), ledger).size).toBe(0)
    expect(outsiderSides(cmp('Before'), { ...ledger, request: 'compare before and after' }).size).toBe(0)
    expect(outsiderSides(cmp('PaperBooks'), { ...ledger, deck: ledger.deck + ' PaperBooks is a rival' }).size).toBe(0)
    expect(supportedByRequest('Generic accounting for traditional small business', ledger.request)).toBe(false)
    expect(supportedByRequest('No mobile app', 'compare us with PaperBooks: they have no mobile app')).toBe(true)
  })
  it('the planner and the rules read the REPAIRED message (typos, split words, stray characters), and quoted text arrives as typed', async () => {
    let prompt = ''
    const f = fake({ tasks: [] })
    const deps: AssistantDeps = { ...f.deps, understand: async (p) => { prompt = p.prompt; return intentSchema.parse({ kind: 'edit', clarity: 'act', tasks: [] }) } }
    await runAssistant({ doc: deck(), ent: pro, instruction: 'maek   sl ide 3 more persuasve and chnage the titel to "Teh Futre"', activeSlideId: 's2' }, deps)
    expect(prompt).toMatch(/slide 3 more persuasive and change the title to "Teh Futre"/)
    expect(prompt).not.toMatch(/persuasve|sl ide/)
  })
  it('typed figures survive the way people end a message: "…2024 220!", "…220?!", "…220 :)"', async () => {
    const { pairsFromMessage } = await import('./capabilities/visual.ts')
    for (const end of ['', '.', '!', '?', ' !']) expect(pairsFromMessage(`Add a line chart of revenue: 2022 100, 2023 150, 2024 220${end}`)?.rows).toEqual([['2022', '100'], ['2023', '150'], ['2024', '220']])
  })
  it('the order asked for ("sorted from highest to lowest") is applied by code to labels and every series together', async () => {
    const { sortFromWords, chartOrder } = await import('./capabilities/visual.ts')
    expect(sortFromWords('a bar chart: North 120, South 95, sorted from highest to lowest')).toBe('high-to-low')
    expect(sortFromWords('rank them descending')).toBe('high-to-low')
    expect(sortFromWords('from lowest to highest')).toBe('low-to-high')
    expect(sortFromWords('a bar chart of sales')).toBeUndefined()
    const chart = { chartType: 'bar', labels: ['North', 'South', 'East', 'West'], series: [{ name: 'A', values: [120, 95, 150, 80] }, { name: 'B', values: [1, 2, 3, 4] }] }
    const notes: string[] = []
    chartOrder(chart, 'high-to-low', notes)
    expect(chart.labels).toEqual(['East', 'North', 'South', 'West'])
    expect(chart.series[0]!.values).toEqual([150, 120, 95, 80])
    expect(chart.series[1]!.values).toEqual([3, 1, 2, 4])
    expect(notes[0]).toMatch(/highest to lowest/)
  })
})

describe('suite 177 rules (eighth list, 2026-12-24)', () => {
  const d0 = deck()
  const sel = (ids: string[], on = 's2') => buildState(d0, { activeSlideId: on, selection: { slideIds: [on], elementIds: ids } })
  const ofKind = (d: Presentation, id: string, k: string) => d.slides.find((s) => s.id === id)!.elements.filter((e) => e.type === k).map((e) => e.id)
  it('"delete this" / "make these green" with objects selected is about the selection, never the slide; a message that names the slide keeps the plan', async () => {
    const { selectionIsThis } = await import('./pipeline.ts')
    const texts = ofKind(d0, 's2', 'text')
    const del: Intent = { kind: 'edit', clarity: 'act', tasks: [{ family: 'remove_slide', targets: [{ by: 'current' }], values: {} }], unsupported: [] } as never
    expect(selectionIsThis(del, sel(texts.slice(0, 1)), 'delete this').tasks[0]).toMatchObject({ family: 'element', targets: [], values: { elements: [{ by: 'selected' }], ops: [{ op: 'delete' }] } })
    expect(selectionIsThis(del, sel(texts.slice(0, 1)), 'delete this slide')).toBe(del)
    expect(selectionIsThis(del, sel([]), 'delete this').tasks[0]!.family).toBe('remove_slide')
    const green: Intent = { kind: 'edit', clarity: 'act', tasks: [{ family: 'background', targets: [{ by: 'number', n: 2 }], values: { color: '#22C55E' } }], unsupported: [] } as never
    expect(selectionIsThis(green, sel(texts), 'make these green').tasks[0]).toMatchObject({ family: 'element', values: { elements: [{ by: 'selected' }], ops: [{ op: 'text_style', color: '#22C55E' }] } })
    expect(selectionIsThis(green, sel(texts), 'make the background green')).toBe(green)
    const other: Intent = { ...green, tasks: [{ ...green.tasks[0]!, targets: [{ by: 'number', n: 5 }] }] } as never
    expect(selectionIsThis(other, sel(texts), 'make these green')).toEqual(other) // (a plan aimed at another slide is not the selection)
    const scheme: Intent = { kind: 'edit', clarity: 'act', tasks: [{ family: 'palette', targets: [], values: { mode: 'dark', background: '#008000' } }], unsupported: [] } as never
    expect(selectionIsThis(scheme, sel(texts), 'make these green').tasks[0]).toMatchObject({ family: 'element', values: { elements: [{ by: 'selected' }], ops: [{ op: 'text_style', color: '#16A34A' }] } })
    expect(selectionIsThis(scheme, sel(texts), 'make these dark blue').tasks[0]).toMatchObject({ values: { ops: [{ op: 'text_style', color: '#0D47A1' }] } })
    expect(selectionIsThis(scheme, sel(texts), 'make these blue and gold').tasks[0]!.family).toBe('palette') // (two colours: the plan stays)
  })
  it('"make slide 5 look like this picture" with no picture sent is the design copy (which asks for the picture), never a layout the model picked; a picture ON a slide is not "this picture"', async () => {
    const { likeThisPictureNeedsIt } = await import('./pipeline.ts')
    const lay: any = { tasks: [{ family: 'layout', targets: [{ by: 'number', n: 5 }], values: { layout: 'split-image-text' } }] }
    expect(likeThisPictureNeedsIt(lay, 'Make slide 5 look like this picture', 0).tasks).toEqual([{ family: 'copy_design', targets: [{ by: 'number', n: 5 }], values: {}, phrase: 'lay the slide out like your picture' }])
    expect(likeThisPictureNeedsIt(lay, 'Make slide 5 look like this picture', 1)).toBe(lay)
    expect(likeThisPictureNeedsIt(lay, 'Make slide 5 look like the picture on slide 3', 0)).toBe(lay)
    expect(likeThisPictureNeedsIt(lay, 'make it like this image on slide 3', 0)).toBe(lay)
    expect(likeThisPictureNeedsIt({ tasks: [{ family: 'picture', targets: [], values: {} }] } as any, "use this screenshot's layout", 0).tasks[0]).toMatchObject({ family: 'copy_design', targets: [{ by: 'current' }] })
    const imgEl: any = { tasks: [{ family: 'element', targets: [{ by: 'number', n: 5 }], values: { elements: [{ by: 'type', type: 'image' }], ops: [{ op: 'picture_style', blackAndWhite: true }] } }] }
    expect(likeThisPictureNeedsIt(imgEl, 'Make slide 5 look like this picture', 0).tasks[0]).toMatchObject({ family: 'copy_design', targets: [{ by: 'number', n: 5 }] })
    const titleEl: any = { tasks: [{ family: 'element', targets: [{ by: 'number', n: 5 }], values: { elements: [{ by: 'role', role: 'title' }], ops: [{ op: 'text_style', bold: true }] } }] }
    expect(likeThisPictureNeedsIt(titleEl, 'make the title bold like this picture', 0)).toBe(titleEl)
    const asked: any = { kind: 'edit', clarity: 'ask', question: 'Which design reference do you mean?', tasks: [], unsupported: [] }
    expect(likeThisPictureNeedsIt(asked, 'Make slide 5 look like this picture', 0)).toMatchObject({ clarity: 'act', question: undefined, tasks: [{ family: 'copy_design', targets: [{ by: 'number', n: 5 }] }] })
    expect(likeThisPictureNeedsIt(asked, 'Make slide 5 look like this picture', 1)).toBe(asked)
  })
  it('"the pricing slide" picks a slide that carries the topic: another slide about it is offered, a topic no slide carries is asked about, a number in the message is never second-guessed', async () => {
    const { topicNotInDeck } = await import('./resolve.ts')
    const s = buildState(deck(), { activeSlideId: 's2' })
    const other = topicNotInDeck(s, 'Make the pricing slide blue', ['s4'])
    expect(other?.text).toMatch(/Which slide do you mean by the pricing slide\? Slide 11 .*Nothing was changed yet/)
    expect(other?.options.map((o) => o.reply)).toEqual(['Make the pricing slide blue (slide 11)'])
    const none = topicNotInDeck(s, 'Make the traction slide blue', ['s4'])
    expect(none?.text).toMatch(/couldn't find a slide about "traction".*Did you mean slide 4/)
    expect(none?.options.map((o) => o.reply)).toEqual(['Make the traction slide blue (slide 4)'])
    expect(topicNotInDeck(s, 'Make the pricing slide blue', ['s11'])).toBeNull()
    expect(topicNotInDeck(s, 'Make the education slide blue', ['s3'])).toBeNull()
    expect(topicNotInDeck(s, 'Make the traction slide blue (slide 4)', ['s4'])).toBeNull()
    expect(topicNotInDeck(s, 'Make the second slide blue', ['s2'])).toBeNull()
    // a PLACE on the slide is never a topic: none of these asks "which slide do you mean?"
    for (const say of ['move the title to the middle of the slide', 'put the logo at the top of the slide', 'move the picture to the left side of the slide', 'centre the text on the page', 'put it in the bottom corner of the slide', 'move the chart to the right half of the slide', 'put the title in the centre slide area', 'make the background of the slide blue'])
      expect(topicNotInDeck(s, say, ['s4']), say).toBeNull()
    expect(topicNotInDeck(s, 'move the pricing slide to the end', ['s4'])?.options.map((o) => o.reply)).toEqual(['move the pricing slide to the end (slide 11)'])
  })
  it('"put X before the Y slide" planned as after Y goes before Y; a move that leaves every slide where it is says so and moves nothing', async () => {
    const before = done((await run({ tasks: [{ family: 'move_slide', targets: [{ by: 'number', n: 9 }], values: { where: 'after', after: { by: 'title', text: 'Market size' } } }] }, undefined, { instruction: 'Put the missile slide before the market size slide' })).out)
    expect(before.slideOps.moves).toEqual([{ slideId: 's9', afterSlideId: 's3' }])
    const after = done((await run({ tasks: [{ family: 'move_slide', targets: [{ by: 'number', n: 9 }], values: { where: 'after', after: { by: 'title', text: 'Market size' } } }] }, undefined, { instruction: 'Put the missile slide after the market size slide' })).out)
    expect(after.slideOps.moves).toEqual([{ slideId: 's9', afterSlideId: 's4' }])
    const still = await run({ tasks: [{ family: 'move_slide', targets: [{ by: 'number', n: 9 }], values: { where: 'after', after: { by: 'number', n: 8 } } }] }, undefined, { instruction: 'move slide 9 after slide 8' })
    expect(JSON.stringify(still.out)).toMatch(/Slide 9 is already right after slide 8, so nothing was moved/)
    expect((still.out as any).slideOps?.moves ?? []).toEqual([])
  })
  it('"not that picture, the one on slide 3" is the earlier message\'s change moved: the objects step is told what the earlier message asked for', async () => {
    const { movedChange } = await import('./pipeline.ts')
    const conv = [{ role: 'user', text: 'Make the picture on slide 2 black and white' }, { role: 'assistant', text: 'Done. Changes made: Made the picture on slide 2 black and white' }]
    expect(movedChange('not that picture, the one on slide 3', conv)).toMatch(/"Make the picture on slide 2 black and white"/)
    expect(movedChange('wrong one, I meant the title on slide 5', conv)).toMatch(/earlier message asked for/)
    expect(movedChange('not that picture, the one on slide 3', [])).toBeNull()
    expect(movedChange('make the picture on slide 3 black and white', conv)).toBeNull()
    expect(movedChange('not that bright, tone it down', conv)).toBeNull()
  })
  it('"make it better" on a slide its design laid out asks what would make it better (free, with one-click options); "tidy it" still says it is tidy', async () => {
    const better = await run({ tasks: [{ family: 'polish', targets: [{ by: 'number', n: 2 }], values: {} }] }, undefined, { instruction: 'make it better' })
    if (better.out.kind !== 'ask') throw new Error(`expected a question, got ${better.out.kind}`)
    expect(better.out.question.text).toMatch(/Slide 2 already follows its design.*What would make it better for you\?/)
    expect(better.out.question.options.map((o) => o.label)).toEqual(['A different layout', 'Livelier words', 'Icons on its points', 'A photo'])
    expect(better.calls.write).toBe(0) // (a question back is refunded by the route: free within the daily allowance)
    const pictured = await run({ tasks: [{ family: 'polish', targets: [{ by: 'number', n: 7 }], values: {} }] }, undefined, { instruction: 'it looks boring', activeSlideId: 's7' })
    if (pictured.out.kind === 'ask' && deck().slides[6]!.elements.some((e) => e.type === 'image' && !(e as any).decorative)) expect(pictured.out.question.options.map((o) => o.label)).not.toContain('A photo')
    const tidy = await run({ tasks: [{ family: 'polish', targets: [{ by: 'number', n: 2 }], values: {} }] }, undefined, { instruction: 'tidy slide 2' })
    expect(tidy.out.kind).not.toBe('ask')
  })
  it('"how long will this take to present?" has an answer worked out by code: the talk line ends the digest (notes, or three times the slide words, at least 45 s a slide, hidden slides not counted)', async () => {
    const { talkTime, deckDigest, SPEAK_WPM } = await import('../ai/ask-deck.ts')
    expect(SPEAK_WPM).toBe(140)
    const d = deck()
    const t = talkTime(d)
    expect(t.slides).toBe(12)
    expect(t.low).toBeGreaterThanOrEqual(Math.floor((12 * 45 * 0.85) / 60))
    expect(t.high).toBeGreaterThan(t.low)
    ;(d.slides[2]!.content as { speakerNotes: string }).speakerNotes = 'word '.repeat(700)
    expect(talkTime(d).low).toBeGreaterThanOrEqual(t.low + 3) // (700 words of notes = 5 minutes on that slide)
    d.slides[2]!.hidden = true
    expect(talkTime(d).slides).toBe(11)
    expect(deckDigest(deck()).text.split('\n').at(-1)).toMatch(/^\[talk: about \d+ to \d+ minutes to present the 12 slides shown/)
    expect(deckDigest({ ...deck(), slides: deck().slides.slice(0, 1) } as Presentation).text).not.toMatch(/\[talk:/)
  })
})
