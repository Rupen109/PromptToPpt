import { describe, expect, it } from 'vitest'
import { applyContentChanges, contentDifferences, type ContentChange, type SlideContent } from '@prompttoppt/validation'

const base = { sources: [], speakerNotes: '' }
const team = { ...base, layout: 'team', title: 'Two founders, one market', people: [{ name: 'Rosa Delgado', role: 'CEO' }, { name: 'Kwame Mensah', role: 'CTO' }] } as unknown as SlideContent
const process = { ...base, layout: 'process', title: 'A day', steps: [{ label: 'Open', detail: 'Start the day' }, { label: 'Sell', detail: 'Take card or cash' }, { label: 'Snap', detail: 'Photograph receipts' }, { label: 'Close', detail: 'See the total' }] } as unknown as SlideContent
const metrics = { ...base, layout: 'metrics', title: 'Signs', metrics: [{ value: '1,400', label: 'Waitlist' }, { value: '120', label: 'Testers' }, { value: '9 in 10', label: 'Come back' }] } as unknown as SlideContent
const chart = { ...base, layout: 'chart', title: 'Signups', chartType: 'bar', labels: ['Jan', 'Feb'], series: [{ name: 'Signups', values: [120, 150] }], takeaway: 'Up' } as unknown as SlideContent
const roadmap = { ...base, layout: 'roadmap', title: 'Year', phases: [{ label: 'Q1', heading: 'Beta', bullets: ['a'] }, { label: 'Q2', heading: 'Launch', bullets: ['b'] }, { label: 'Q3', heading: 'Grow', bullets: ['c'] }] } as unknown as SlideContent
const run = (c: SlideContent, ...changes: ContentChange[]) => { const r = applyContentChanges(c, changes); if (!r.ok) throw new Error(r.why); return { ...r, c: r.content as any } }
const why = (c: SlideContent, ...changes: ContentChange[]) => { const r = applyContentChanges(c, changes); return r.ok ? null : r.why }

describe('exact changes to a slide', () => {
  it('a role changed and a person added: both done, the title and the other person untouched', () => {
    const r = run(team, { do: 'set', path: 'people[0].role', to: 'Chief Executive' }, { do: 'add', path: 'people', item: { name: 'Meera Shah', role: 'Head of Design' } })
    expect(r.c.people).toEqual([{ name: 'Rosa Delgado', role: 'Chief Executive' }, { name: 'Kwame Mensah', role: 'CTO' }, { name: 'Meera Shah', role: 'Head of Design' }])
    expect(r.c.title).toBe('Two founders, one market')
    expect(r.lists).toEqual(['people'])
    expect(contentDifferences(team, r.content)).toEqual(['changed "CEO" to "Chief Executive"', 'added "Meera Shah"'])
  })
  it('places are read on the slide as it was, whatever the order of the changes', () => {
    const r = run(metrics, { do: 'add', path: 'metrics', item: { value: '4', label: 'Cities' }, at: 0 }, { do: 'set', path: 'metrics[1].value', to: '130' }, { do: 'remove', path: 'metrics[2]' })
    expect(r.c.metrics.map((m: any) => m.value)).toEqual(['4', '1,400', '130'])
  })
  it('an item moved keeps its words; a move and a removal together', () => {
    expect(run(process, { do: 'move', path: 'steps[0]', to: 3 }).c.steps.map((s: any) => s.label)).toEqual(['Sell', 'Snap', 'Close', 'Open'])
    expect(run(process, { do: 'move', path: 'steps[3]', to: 0 }, { do: 'remove', path: 'steps[1]' }).c.steps.map((s: any) => s.label)).toEqual(['Close', 'Open', 'Snap'])
  })
  it('two bars added to a chart, their figures with them; a figure given as words is a number', () => {
    const r = run(chart, { do: 'add', path: 'labels', item: 'May' }, { do: 'add', path: 'series[0].values', item: 260 }, { do: 'set', path: 'series[0].values[1]', to: '155' })
    expect([r.c.labels, r.c.series[0].values]).toEqual([['Jan', 'Feb', 'May'], [120, 155, 260]])
  })
  it('an optional field the slide did not have can be added, and taken off', () => {
    const r = run(team, { do: 'set', path: 'people[0].bio', to: 'Ran a stall for ten years' })
    expect(r.c.people[0].bio).toBe('Ran a stall for ten years')
    expect(run(r.content, { do: 'set', path: 'people[0].bio', to: null }).c.people[0]).not.toHaveProperty('bio')
  })
  it('an icon goes where its item goes', () => {
    const icon = (name: string) => ({ kind: 'line', name })
    const with3 = { ...metrics, icons: { items: [icon('a'), icon('b'), icon('c')] } } as unknown as SlideContent
    expect(run(with3, { do: 'remove', path: 'metrics[0]' }, { do: 'add', path: 'metrics', item: { value: '1', label: 'x' } }).c.icons.items.map((i: any) => i?.name ?? null)).toEqual(['b', 'c', null])
  })
  it('what does not fit is a plain reason, and nothing is changed', () => {
    expect(why(team, { do: 'remove', path: 'people[0]' }, { do: 'remove', path: 'people[1]' })).toBe('this team slide needs at least one of its people')
    // a role taken off (the team layout shows one for every person): said in words, never as the checker's own message (real run 2026-12-25)
    expect(why(team, { do: 'set', path: 'people[1].role', to: '' })).toBe('this team slide needs words for every "role", so it cannot be left empty')
    // one item given two places (read on the slide as it was) is refused, never that item twice and another gone (fresh round 3, 2026-12-25)
    expect(why(metrics, { do: 'move', path: 'metrics[2]', to: 0 }, { do: 'move', path: 'metrics[2]', to: 1 })).toBe('"9 in 10 Come back" was moved twice: give each item its new place once')
    expect(run(metrics, { do: 'move', path: 'metrics[0]', to: 2 }, { do: 'move', path: 'metrics[2]', to: 0 }).c.metrics.map((m: { value: string }) => m.value)).toEqual(['9 in 10', '120', '1,400'])
    expect(why(process, { do: 'remove', path: 'steps[0]' }, { do: 'remove', path: 'steps[1]' }, { do: 'remove', path: 'steps[2]' })).toBe('this process slide needs at least 2 steps')
    expect(why(process, ...Array.from({ length: 2 }, (): ContentChange => ({ do: 'add', path: 'steps', item: { label: 'x', detail: 'y' } })))).toBe('this process slide holds at most 5 steps')
    expect(why(team, { do: 'set', path: 'people[5].role', to: 'x' })).toMatch(/there is no/)
    expect(why(team, { do: 'set', path: 'people', to: [] })).toMatch(/is a list/)
    expect(why(team, { do: 'set', path: 'title', to: 'Two founders, one market' })).toBe('the slide already is like that')
  })
  it('the design, the picture and the icons are never words', () => {
    for (const path of ['layout', 'imageUrl', 'icons.items[0]', '__proto__.x', 'people[0].constructor']) expect(why(team, { do: 'set', path, to: 'x' })).toMatch(/not something on this slide/)
  })
})

describe('what is different, in words', () => {
  it('a new title, an item gone, an item moved to another label', () => {
    expect(contentDifferences(team, { ...team, title: 'Our founders' } as SlideContent)).toEqual(['changed the title to "Our founders"'])
    expect(contentDifferences(metrics, run(metrics, { do: 'remove', path: 'metrics[2]' }).content)).toEqual(['removed "9 in 10 Come back"'])
    expect(contentDifferences(roadmap, run(roadmap, { do: 'move', path: 'phases[0]', to: 2 }, { do: 'set', path: 'phases[0].label', to: 'Q4' }).content)).toEqual(['changed "Q1" to "Q4"', 'changed the order to Q2 Launch, Q3 Grow, Q4 Beta'])
  })
  it('a rewrite of most of the slide, another layout and changed notes are not listed', () => {
    expect(contentDifferences(process, { ...process, steps: (process as any).steps.map((s: any) => ({ label: `${s.label}!`, detail: `${s.detail}!` })) } as SlideContent)).toBeNull()
    expect(contentDifferences(team, { ...team, speakerNotes: 'new' } as SlideContent)).toBeNull()
  })
})

describe('two parts change places', () => {
  const two = { layout: 'comparison', title: 'Before and after', left: { heading: 'Paper', bullets: ['Slow'] }, right: { heading: 'App', bullets: ['Fast', 'Safe'] }, speakerNotes: '', sources: [] } as unknown as SlideContent
  it('with everything in them, said as one change; a change inside a side goes with it', () => {
    const r = applyContentChanges(two, [{ do: 'swap', path: 'left', with: 'right' }])
    expect(r).toMatchObject({ ok: true, content: { title: 'Before and after', left: { heading: 'App', bullets: ['Fast', 'Safe'] }, right: { heading: 'Paper', bullets: ['Slow'] } } })
    expect(r.ok && contentDifferences(two, r.content)).toEqual(['swapped "Paper" and "App"'])
    expect(applyContentChanges(two, [{ do: 'set', path: 'left.heading', to: 'Notebooks' }, { do: 'swap', path: 'left', with: 'right' }])).toMatchObject({ ok: true, content: { right: { heading: 'Notebooks' } } })
  })
  it('a part that is not there is a reason', () => {
    const road = { layout: 'roadmap', title: 'Year', phases: [['Q1', 'Beta'], ['Q2', 'Launch'], ['Q3', 'Grow']].map(([label, heading]) => ({ label, heading, bullets: [`${heading} work`] })), speakerNotes: '', sources: [] } as never
    const moved = applyContentChanges(road, [{ do: 'swap', path: 'phases[1]', with: 'phases[2]', keep: 'label' }])
    if (!moved.ok) throw new Error(moved.why)
    expect((moved.content as unknown as { phases: { label: string; heading: string }[] }).phases.map((p) => `${p.label} ${p.heading}`)).toEqual(['Q1 Beta', 'Q2 Grow', 'Q3 Launch'])
    expect(moved.said).toEqual(['swapped "Launch" and "Grow"'])
    expect(applyContentChanges(two, [{ do: 'swap', path: 'left', with: 'middle' }])).toMatchObject({ ok: false, why: 'there is no "middle" on this slide' })
  })
})
