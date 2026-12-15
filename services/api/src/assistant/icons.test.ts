import { describe, expect, it } from 'vitest'
import { composeSlide, evaluateAll, expectationsFromChanges, getTheme } from '@prompttoppt/theme'
import type { Presentation, SlideContent } from '@prompttoppt/validation'
import { runAssistant, type AssistantDeps } from './pipeline.ts'
import { intentSchema, type Intent } from './understand.ts'

/**
 * Icons and stickers in Edit with AI (docs/ICONS.md): the model only names what an icon shows; code picks it from our sets, places it, and says what it could not do.
 * The model's answer is given (fake), as in assistant.test.ts.
 */
const theme = getTheme('cobalt')
const slide = (id: string, c: SlideContent) => ({ id, locked: false, validation: { status: 'passed' as const, issues: [] }, ...composeSlide(c, theme, '16:9', () => `${id}e${Math.random().toString(36).slice(2, 8)}`) })
const n = { speakerNotes: '', sources: [] }
const agenda: SlideContent = { layout: 'agenda', title: 'Agenda', items: [{ label: 'Market opportunity' }, { label: 'Our product' }, { label: 'Business model' }, { label: 'Team' }], ...n } as SlideContent
const pillars: SlideContent = { layout: 'pillars', title: 'Pillars', pillars: [{ heading: 'Security', detail: 'Encryption everywhere' }, { heading: 'Speed', detail: 'Filed in seconds' }, { heading: 'Support', detail: 'Humans on call' }], ...n } as SlideContent
function deck(): Presentation {
  return { schemaVersion: 1, id: 'd', title: 'Acme', aspectRatio: '16:9', language: 'en', sources: [], theme, slides: [slide('s1', { layout: 'title', title: 'Acme', subtitle: 'Our year', ...n } as SlideContent), slide('s2', agenda), slide('s3', pillars), slide('s4', { layout: 'quote', quote: 'Make it simple', ...n } as SlideContent)] } as unknown as Presentation
}
const starter = { features: { premiumTemplates: false, brandKit: false, advancedEditor: true } } as never
const fake = (intent: Partial<Intent>): AssistantDeps => ({ understand: async () => intentSchema.parse({ kind: 'edit', clarity: 'act', ...intent }), write: async () => { throw new Error('no writing expected') }, authorize: async () => {}, newId: (() => { let i = 0; return () => `new${++i}` })() })
const done = (o: Awaited<ReturnType<typeof runAssistant>>) => { if (o.kind !== 'done') throw new Error(`expected done, got ${o.kind}: ${JSON.stringify(o).slice(0, 300)}`); return o }
const ask = (values: Record<string, unknown>, o: { doc?: Presentation; instruction?: string; slide?: string; selection?: string[] } = {}) =>
  runAssistant({ doc: o.doc ?? deck(), ent: starter, instruction: o.instruction ?? 'x', activeSlideId: o.slide ?? 's2', ...(o.selection ? { selection: { slideIds: [o.slide ?? 's2'], elementIds: o.selection } } : {}), brand: null } as never, fake({ tasks: [{ family: 'icons', targets: [], values }] as never }))

describe('an icon on each point of a designed slide', () => {
  it('"add icons to each point" (a free plan too): the content gets one icon per point, picked by meaning; checked as an icon change; drawn on every point', async () => {
    const r = done(await ask({ action: 'each' }, { instruction: 'add icons to each point' }))
    const e = r.compiled.edits.find((x) => x.slideId === 's2')!
    expect(e.content.icons?.items).toHaveLength(4)
    expect(e.content.icons!.items.map((x: { name: string } | null) => x?.name)).toEqual(['chart-pie', 'package', 'briefcase', 'users'])
    const before = deck()
    const ex = expectationsFromChanges(before, { ...r.compiled, edits: r.compiled.edits } as never).find((x) => x.kind === 'edit')!
    expect(ex.kind === 'edit' && ex.change).toBe('icons')
    // the editor draws it: the slide composed from the new content shows the four icons, and the check holds
    const after = { ...before, slides: before.slides.map((s) => (s.id === 's2' ? { ...s, ...composeSlide(e.content, theme, '16:9', () => Math.random().toString(36).slice(2)) } : s)) } as Presentation
    expect(after.slides[1]!.elements.filter((x) => x.type === 'icon')).toHaveLength(4)
    expect(evaluateAll([ex], after, before)[0]!.status).toBe('done')
  })
  it('"make them 3D stickers / 3D icons": the content icons change kind, same subjects where the set has them', async () => {
    const doc = deck()
    const first = done(await ask({ action: 'each' }, { doc, instruction: 'add icons to each point', slide: 's3' }))
    const c = first.compiled.edits[0]!.content
    doc.slides[2] = { ...doc.slides[2]!, content: c, ...composeSlide(c, theme, '16:9', () => Math.random().toString(36).slice(2)) } as never
    const r = done(await ask({ action: 'style', kind: '3d', look: 'clay' }, { doc, slide: 's3', instruction: 'make the icons clay 3D icons' }))
    const items = r.compiled.edits[0]!.content.icons!.items
    expect(items.every((x) => x?.kind === '3d' && x.look === 'clay' && /icons3d\/.+-clay\.webp/.test(x.src ?? ''))).toBe(true)
  })
  it('a slide with no points (a quote) is said, never forced', async () => {
    const r = done(await ask({ action: 'each' }, { slide: 's4', instruction: 'add icons to each point' }))
    expect(r.compiled.edits).toHaveLength(0)
    expect(r.refused.join(' ')).toMatch(/no list of points/)
  })
})

describe('one icon, and the icons already there', () => {
  it('"put a rocket icon top right": a rocket, in the corner, as a new object checked like one', async () => {
    const r = done(await ask({ action: 'add', subject: 'rocket', at: 'top-right' }, { instruction: 'put a rocket icon in the top right corner' }))
    const c = r.slideOps.elementChanges[0]!
    expect(c.addIcon).toMatchObject({ kind: 'line', name: 'rocket', color: 'primary' })
    expect(c.addIcon!.x).toBeGreaterThan(1500); expect(c.addIcon!.y).toBeLessThan(120)
  })
  it('"add a party emoji": a sticker (a picture on our site), never the typed emoji', async () => {
    const r = done(await ask({ action: 'add', subject: 'party' }, { instruction: 'add a party emoji here' }))
    expect(r.slideOps.elementChanges[0]!.addIcon).toMatchObject({ kind: 'sticker', name: 'party-popper' })
    expect(r.slideOps.elementChanges[0]!.addIcon!.src).toMatch(/\/stickers\/party-popper\.webp/)
  })
  it('a 3D icon nobody drew ("a 3D blockchain icon"): a line icon if one fits, else said with the way forward', async () => {
    const r = done(await ask({ action: 'add', subject: 'guitar', kind: '3d' }, { instruction: 'add a 3D guitar icon' }))
    expect(r.slideOps.elementChanges[0]!.addIcon!.kind).toBe('line')
    expect(r.notes.join(' ')).toMatch(/no 3D icon for "guitar", so I used a line icon/)
    const none = done(await ask({ action: 'add', subject: 'blockchain', kind: '3d' }, { instruction: 'add a 3D blockchain icon' }))
    expect(none.slideOps.elementChanges).toHaveLength(0)
    expect(none.refused.join(' ')).toMatch(/I have no icon for "blockchain"/)
  })
  it('"change this icon to a light bulb" (selected): that icon only, in its place; with several and none selected, asked which', async () => {
    const doc = deck()
    const ic = (id: string, x: number) => ({ type: 'icon', id, kind: 'line', name: 'rocket', alt: 'rocket', color: 'primary', draw: [['circle', { cx: 12, cy: 12, r: 9 }]], x, y: 300, width: 120, height: 120, rotation: 0, locked: false, zIndex: 9, opacity: 1 })
    doc.slides[3] = { ...doc.slides[3]!, manual: true, elements: [...doc.slides[3]!.elements, ic('i1', 100), ic('i2', 400)] } as never
    const r = done(await ask({ action: 'change', subject: 'light bulb' }, { doc, slide: 's4', selection: ['i2'], instruction: 'change this icon to a light bulb' }))
    expect(r.slideOps.elementChanges).toHaveLength(1)
    expect(r.slideOps.elementChanges[0]).toMatchObject({ elementId: 'i2', icon: { name: 'lightbulb', kind: 'line' } })
    const which = done(await ask({ action: 'change', subject: 'light bulb' }, { doc, slide: 's4', instruction: 'change the icon to a light bulb' }))
    expect(which.slideOps.elementChanges).toHaveLength(0)
    expect(which.refused.join(' ')).toMatch(/has 2 icons\. Select the one/)
  })
  it('"take the icons off": a designed slide\'s icons leave its content; free icons are removed', async () => {
    const doc = deck()
    const c = { ...agenda, icons: { items: [{ kind: 'line', name: 'rocket', draw: [['circle', { cx: 12, cy: 12, r: 9 }]], alt: 'rocket' }, null, null, null] } } as SlideContent
    doc.slides[1] = { ...doc.slides[1]!, content: c, ...composeSlide(c, theme, '16:9', () => Math.random().toString(36).slice(2)) } as never
    const r = done(await ask({ action: 'remove' }, { doc, instruction: 'take the icons off this slide' }))
    expect('icons' in r.compiled.edits[0]!.content).toBe(false)
  })
})

describe('"animate the icons one after another" (found in the real-model QA, IC12)', () => {
  it('new animations on each icon, starting one after the other; asking to move an animation that is being added now is not a refusal', async () => {
    const doc = deck()
    const c = { ...pillars, icons: { items: [0, 1, 2].map((i) => ({ kind: 'line', name: `p${i}`, draw: [['circle', { cx: 12, cy: 12, r: 9 }]], alt: `p${i}` })) } } as SlideContent
    doc.slides[2] = { ...doc.slides[2]!, content: c, ...composeSlide(c, theme, '16:9', () => Math.random().toString(36).slice(2)) } as never
    const r = done(await runAssistant({ doc, ent: starter, instruction: 'animate the icons one after another', activeSlideId: 's3', brand: null } as never, fake({ tasks: [{ family: 'element', targets: [], values: { elements: [{ by: 'type', type: 'icon' }], ops: [{ op: 'animate', effect: 'fade-in' }, { op: 'animate_order', to: 'later' }, { op: 'animate_start', start: 'after' }, { op: 'animate_sequence', order: [{ by: 'type', type: 'icon' }] }] } }] as never })))
    const fx = r.slideOps.elementChanges.filter((x) => x.effect && 'type' in x.effect)
    expect(fx).toHaveLength(3)
    expect(fx.every((x) => (x.effect as { start?: string }).start === 'after')).toBe(true)
    expect(r.refused.join(' ')).not.toMatch(/no animation to move|effect planner/)
  })
})

describe('a slide number the person never said (real QA IC02: "replace the numbers with 3D icons" went to slide 3 with slide 2 on screen)', () => {
  it('a number nowhere in the conversation becomes the slide on screen; a said one stands', async () => {
    const { withoutInventedNumbers } = await import('./pipeline.ts')
    expect(withoutInventedNumbers([{ by: 'number', n: 3 }], 'replace the numbers with 3D icons', true)).toEqual([{ by: 'current' }])
    expect(withoutInventedNumbers([{ by: 'number', n: 3 }], 'add icons on slide 3', true)).toEqual([{ by: 'number', n: 3 }])
    expect(withoutInventedNumbers([{ by: 'number', n: 1 }], 'icons on the first slide', true)).toEqual([{ by: 'number', n: 1 }])
    expect(withoutInventedNumbers([{ by: 'all' }], 'add icons everywhere', true)).toEqual([{ by: 'all' }])
    const r = done(await runAssistant({ doc: deck(), ent: starter, instruction: 'replace the numbers with 3D icons', activeSlideId: 's2', brand: null } as never, fake({ tasks: [{ family: 'icons', targets: [{ by: 'number', n: 3 }], values: { action: 'each', kind: '3d' } }] as never })))
    expect(r.compiled.edits.map((e) => e.slideId)).toEqual(['s2'])
  })
})

describe('a target that is only "it" / "that" / "the other one" (owner QA 2026-12-15: "delete that" deleted slide 4)', () => {
  it('asks, before anything is moved, deleted or swapped; a named thing, a selection or an earlier message gives it a meaning', async () => {
    const { vagueTarget } = await import('./pipeline.ts')
    expect(vagueTarget({ instruction: 'delete that' }, [{ family: 'remove_slide' }])).toMatch(/Delete what\?/)
    expect(vagueTarget({ instruction: 'move it to the left' }, [{ family: 'element' }])).toMatch(/Which object do you mean\?/)
    expect(vagueTarget({ instruction: 'make it like the other one' }, [{ family: 'layout' }])).toMatch(/Which object/)
    expect(vagueTarget({ instruction: 'move the picture to the left' }, [{ family: 'element' }])).toBeNull()
    expect(vagueTarget({ instruction: 'delete this slide' }, [{ family: 'remove_slide' }])).toBeNull()
    expect(vagueTarget({ instruction: 'move it to the left', selection: { elementIds: ['e1'] } }, [{ family: 'element' }])).toBeNull()
    expect(vagueTarget({ instruction: 'make it shorter' }, [{ family: 'text' }])).toBeNull()
    expect(vagueTarget({ instruction: 'move it to the left', conversation: [{ role: 'user', text: 'add a picture of a rocket' }] } as never, [{ family: 'element' }])).toBeNull()
  })
})

describe('"this <thing>" names a thing (owner QA HN54: "make the left side of this comparison red" was asked "which object?")', () => {
  it('a determiner with a noun is a name; a bare one is not', async () => {
    const { vagueTarget } = await import('./pipeline.ts')
    expect(vagueTarget({ instruction: 'make the left side of this comparison red and the right side green' }, [{ family: 'element' }])).toBeNull()
    expect(vagueTarget({ instruction: 'move this to the left' }, [{ family: 'element' }])).toMatch(/Which object/)
    expect(vagueTarget({ instruction: 'delete that' }, [{ family: 'remove_slide' }])).toMatch(/Delete what/)
  })
})

describe('a colour nobody said (owner QA HN21: "change the color" changed a background to a colour the model picked)', () => {
  it('asks which colour; a named colour, a code, dark/light/brand, or another language goes ahead', async () => {
    const { colourNotSaid } = await import('./pipeline.ts')
    const bg = [{ family: 'background', values: { color: '#123456' } }]
    expect(colourNotSaid({ instruction: 'change the color' }, bg)).toMatch(/Which colour would you like/)
    expect(colourNotSaid({ instruction: 'make the background navy' }, bg)).toBeNull()
    expect(colourNotSaid({ instruction: 'use #FF0000 for the background' }, bg)).toBeNull()
    expect(colourNotSaid({ instruction: 'make it dark' }, bg)).toBeNull()
    expect(colourNotSaid({ instruction: 'बैकग्राउंड का रंग बदलो' }, bg)).toBeNull()
    expect(colourNotSaid({ instruction: 'change the color' }, [{ family: 'element', values: {} }])).toBeNull()
  })
})

describe('a shape nobody said (R21, 2026-12-15: "update the shape of this image" was refused as "the picture is not a shape")', () => {
  it('asks which shape; a named shape goes ahead', async () => {
    const { shapeNotSaid } = await import('./pipeline.ts')
    const pic = [{ family: 'element', values: { ops: [{ op: 'shape_kind', to: 'ellipse' }] } }]
    expect(shapeNotSaid({ instruction: 'update the shape of the this image' }, pic)).toMatch(/Which shape would you like\? A picture can be a circle/)
    expect(shapeNotSaid({ instruction: 'make the shape of this image a circle' }, pic)).toBeNull()
    expect(shapeNotSaid({ instruction: 'change the shape to a hexagon' }, pic)).toBeNull()
    expect(shapeNotSaid({ instruction: 'move this shape left' }, [{ family: 'element', values: { ops: [{ op: 'move', dx: -50 }] } }])).toBeNull()
  })
  it('a shape named for a picture becomes its own cut shape', async () => {
    const { planElementChange } = await import('@prompttoppt/theme')
    const doc = { theme: { colors: {} }, aspectRatio: '16:9', slides: [] } as never
    const img = { id: 'p', type: 'image', src: 'https://x.test/a.jpg', x: 0, y: 0, width: 400, height: 300, zIndex: 1, rotation: 0, clip: 'none' } as never
    const slide = { id: 's', elements: [img] } as never
    const r = planElementChange(doc, slide, img, { op: 'shape_kind', to: 'hexagon' } as never)
    expect(r.ok && r.change.patch).toMatchObject({ clip: 'hex' })
    const no = planElementChange(doc, slide, img, { op: 'shape_kind', to: 'star5' } as never)
    expect(!no.ok && no.why).toMatch(/a picture cannot be a star: it can be a circle/)
  })
})

describe('"update the text color to red": all the text of the deck (R02, 2026-12-15: it changed the title of slide 1 only)', () => {
  it('a general text colour request goes to every slide and all text; a named slide, object or selection keeps its own scope', async () => {
    const { wholeDeckText } = await import('./pipeline.ts')
    const narrow = { tasks: [{ family: 'element', targets: [], values: { elements: [{ by: 'role', role: 'title' }], ops: [{ op: 'text_style', color: '#FF0000' }] } }] } as never
    const wide = (instruction: string, extra: object = {}) => (wholeDeckText(narrow, { instruction, ...extra }) as { tasks: { targets: unknown[]; values: { elements: unknown[] } }[] }).tasks[0]!
    expect(wide('update the text color to red')).toMatchObject({ targets: [{ by: 'all' }], values: { elements: [{ by: 'all_text' }] } })
    expect(wide('make all the text white')).toMatchObject({ targets: [{ by: 'all' }] })
    expect(wide('change the text colour of the title to red').targets).toEqual([])
    expect(wide('update the text color on slide 2 to red').targets).toEqual([])
    expect(wide('make this text red').targets).toEqual([])
    expect(wide('update the text color to red', { selection: { slideIds: [], elementIds: ['e1'] } }).targets).toEqual([])
  })
})
