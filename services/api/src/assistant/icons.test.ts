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
  it('steps named in one word ("Open", "Snap") get icons from what each step says, each a different one; the numbers giving way to the icons is said (round 8)', async () => {
    const steps = { layout: 'process', title: "A trader's day", steps: [{ label: 'Open', detail: 'Start the day' }, { label: 'Sell', detail: 'Take card or cash' }, { label: 'Snap', detail: 'Photograph receipts' }, { label: 'Close', detail: 'See the daily total' }], ...n } as SlideContent
    const doc = deck(); doc.slides[1] = slide('s2', steps) as never
    const r = done(await ask({ action: 'each' }, { doc, instruction: 'add an icon to each step' }))
    const names = r.compiled.edits[0]!.content.icons!.items.map((x: { name: string } | null) => x?.name)
    expect(new Set(names).size).toBe(4)
    expect(names).not.toContain('circle-check')
    // the design draws the step numbers ('01'): the icons take their place, and the answer says so
    expect(r.notes.join(' ')).toMatch(/where its point's number was/)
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
    expect(colourNotSaid({ instruction: "use this slide's background on the rest of this section" }, bg)).toBeNull() // (the colour IS said: this slide's; W119)
    expect(colourNotSaid({ instruction: "give slide 4 the background of slide 2" }, bg)).toBeNull()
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

describe('"center the title" centres its text (C14, 2026-12-15: a move of the box was planned and refused)', () => {
  it('a move to the centre becomes text alignment unless the words say move / middle of the slide', async () => {
    const { centreIsText } = await import('./pipeline.ts')
    const t = (ops: object[]) => ({ tasks: [{ family: 'element', targets: [], values: { elements: [{ by: 'role', role: 'title' }], ops } }] }) as never
    const opsOf = (r: unknown) => (r as { tasks: { values: { ops: unknown[] } }[] }).tasks[0]!.values.ops
    expect(opsOf(centreIsText(t([{ op: 'move', to: 'center_h' }]), 'center the title'))).toEqual([{ op: 'align', to: 'center' }])
    expect(opsOf(centreIsText(t([{ op: 'move', to: 'center' }]), 'move the title to the middle of the slide'))).toEqual([{ op: 'move', to: 'center' }])
    expect(opsOf(centreIsText(t([{ op: 'move', to: 'center' }]), 'center the picture'))).toEqual([{ op: 'move', to: 'center' }])
  })
})

describe('object operations the words decide (W13 "hide" deleted the subtitle; W11 the layer was the other way round)', () => {
  it('"hide" is hide, never delete; "delete" stays delete', async () => {
    const { objectWords } = await import('./pipeline.ts')
    const t = (ops: object[], elements: object[] = [{ by: 'role', role: 'subtitle' }]) => ({ tasks: [{ family: 'element', targets: [], values: { elements, ops } }] }) as never
    const v = (r: unknown) => (r as { tasks: { values: { elements: unknown[]; ops: unknown[] } }[] }).tasks[0]!.values
    expect(v(objectWords(t([{ op: 'delete' }]), 'hide the subtitle on slide 1')).ops).toEqual([{ op: 'hide' }])
    expect(v(objectWords(t([{ op: 'delete' }]), 'delete the subtitle on slide 1')).ops).toEqual([{ op: 'delete' }])
    // "send the picture behind the text": planned as the text behind the picture → turned round
    const inverted = t([{ op: 'layer', to: 'behind', of: { by: 'type', type: 'image' } }], [{ by: 'role', role: 'title' }])
    expect(v(objectWords(inverted, 'send the picture behind the text on slide 3'))).toEqual({ elements: [{ by: 'type', type: 'image' }], ops: [{ op: 'layer', to: 'behind', of: { by: 'role', role: 'title' } }] })
    // already the right way round: unchanged
    const right = t([{ op: 'layer', to: 'behind', of: { by: 'role', role: 'title' } }], [{ by: 'type', type: 'image' }])
    expect(v(objectWords(right, 'send the picture behind the text on slide 3'))).toEqual({ elements: [{ by: 'type', type: 'image' }], ops: [{ op: 'layer', to: 'behind', of: { by: 'role', role: 'title' } }] })
  })
})

describe('"replace all the pictures with better ones" is the deck-wide refresh (C37, 2026-12-15: two pictures were added instead)', () => {
  it('picture tasks become one refresh; a numbered slide or no picture task is left alone', async () => {
    const { allPictures } = await import('./pipeline.ts')
    const t = (family: string) => ({ tasks: [{ family, targets: [], values: {} }] }) as never
    const fams = (r: unknown) => (r as { tasks: { family: string }[] }).tasks.map((x) => x.family)
    expect(fams(allPictures(t('picture'), 'replace all pictures with better ones'))).toEqual(['refresh_pictures'])
    expect(fams(allPictures(t('picture'), 'replace the picture on slide 3 with a better one'))).toEqual(['picture'])
    expect(fams(allPictures(t('palette'), 'replace all pictures with better ones'))).toEqual(['palette'])
  })
})

describe('a delete nobody asked for never happens (W65 "morph the picture to the left" deleted it)', () => {
  it('a direction makes it a move; anything else is asked first', async () => {
    const { objectWords, unaskedDelete } = await import('./pipeline.ts')
    const t = { tasks: [{ family: 'element', targets: [], values: { elements: [{ by: 'type', type: 'image' }], ops: [{ op: 'delete' }] } }] } as never
    const ops = (r: unknown) => (r as { tasks: { values: { ops: unknown[] } }[] }).tasks[0]!.values.ops
    expect(ops(objectWords(t, 'morph the picture on slide 3 to the left on the next slide'))).toEqual([{ op: 'move', to: 'left' }])
    expect(unaskedDelete({ instruction: 'make the picture nicer' }, (t as { tasks: never[] }).tasks)).toMatch(/^Should I delete it\?/)
    expect(unaskedDelete({ instruction: 'remove the picture' }, (t as { tasks: never[] }).tasks)).toBeNull()
    expect(unaskedDelete({ instruction: 'take the logo off' }, (t as { tasks: never[] }).tasks)).toBeNull()
  })
})

describe('"mirror the title" is a flip of the object, never a rewrite of its words (W93, 2026-12-15)', () => {
  it('a text task becomes a flip of the title (which is then refused with the reason); a wording request stays a text task', async () => {
    const { flipIsObject } = await import('./pipeline.ts')
    const t = { tasks: [{ family: 'text', targets: [{ by: 'number', n: 2 }], values: { request: 'mirror the title' } }] } as never
    expect((flipIsObject(t, 'mirror the title on slide 2') as { tasks: unknown[] }).tasks).toEqual([{ family: 'element', targets: [{ by: 'number', n: 2 }], values: { elements: [{ by: 'role', role: 'title' }], ops: [{ op: 'flip', axis: 'horizontal' }] } }])
    expect((flipIsObject(t, 'rewrite the title so it mirrors the subtitle') as { tasks: { family: string }[] }).tasks[0]!.family).toBe('text')
    const obj = { tasks: [{ family: 'element', targets: [], values: { elements: [{ by: 'role', role: 'title' }], ops: [{ op: 'rewrite_text', request: 'mirror it' }] } }] } as never
    expect((flipIsObject(obj, 'mirror the title on slide 2') as { tasks: { values: { ops: unknown[] } }[] }).tasks[0]!.values.ops).toEqual([{ op: 'flip', axis: 'horizontal' }])
  })
})

describe('"take the brand off slide 2" is the slide\'s own brand (W115, 2026-12-15)', () => {
  it('a logo removal becomes the brand removal for the slides said; "remove the logo" stays the logo', async () => {
    const { brandOff } = await import('./pipeline.ts')
    const t = { tasks: [{ family: 'footer', targets: [], values: { logo: 'none' } }] } as never
    expect((brandOff(t, 'take the brand off slide 2') as { tasks: unknown[] }).tasks).toEqual([{ family: 'brand', targets: [], values: { remove: true, slides: '2' } }])
    expect((brandOff(t, 'remove the branding from slides 2 to 4') as { tasks: { values: { slides: string } }[] }).tasks[0]!.values.slides).toBe('2-4')
    expect((brandOff(t, 'remove the logo') as { tasks: { family: string }[] }).tasks[0]!.family).toBe('footer')
  })
})

describe('which parts of a brand the words ask for (BR02, 2026-12-15: "only our brand fonts, keep the colours" changed the colours)', () => {
  it('"only X" = X alone; "keep X" = not X; nothing said = all of the brand', async () => {
    const { brandParts } = await import('./pipeline.ts')
    const t = { tasks: [{ family: 'brand', targets: [], values: { colors: true, fonts: false, logo: true } }] } as never
    const v = (r: unknown) => (r as { tasks: { values: Record<string, unknown> }[] }).tasks[0]!.values
    expect(v(brandParts(t, 'use only our brand fonts, keep the colours as they are'))).toMatchObject({ colors: false, fonts: true, logo: false })
    expect(v(brandParts(t, 'apply my brand but keep the logo off, do not change the fonts'))).toMatchObject({ fonts: false })
    // (nothing said = ALL of the brand, never parts the plan turned off on its own: BR19, 2026-12-16)
    expect(v(brandParts(t, 'apply my brand'))).toMatchObject({ colors: true, fonts: true, logo: true })
    // a website's brand, matched, is all of it too (154 B4, 2026-12-20: the plan said logo false); a part named still keeps its own scope
    const site = { tasks: [{ family: 'brand', targets: [], values: { colors: true, fonts: true, logo: false, site: 'stripe.com' } }] } as never
    expect(v(brandParts(site, 'match the brand of stripe.com'))).toMatchObject({ colors: true, fonts: true, logo: true, site: 'stripe.com' })
    expect(v(brandParts(site, 'match the brand colours of stripe.com'))).toMatchObject({ logo: false })
  })
})

describe('a kit named in the message is the kit used (BR08 "use my Acme Live kit" made a theme; BR09 a missing "Nova" kit applied the default)', () => {
  it('apply = the brand step with that kit; managing kits only when asked', async () => {
    const { kitNamed } = await import('./pipeline.ts')
    const fam = (r: unknown) => (r as { tasks: { family: string; values: Record<string, unknown> }[] }).tasks
    expect(fam(kitNamed({ tasks: [{ family: 'brand_kit', targets: [], values: {} }] } as never, 'use my Acme Live kit on this deck'))).toEqual([{ family: 'brand', targets: [], values: { kit: 'Acme Live', colors: true, fonts: true, logo: true } }])
    expect(fam(kitNamed({ tasks: [{ family: 'brand', targets: [], values: { colors: true } }, { family: 'brand_kit', targets: [], values: {} }] } as never, 'apply my Nova brand kit'))).toEqual([{ family: 'brand', targets: [], values: { colors: true, kit: 'Nova' } }])
    expect(fam(kitNamed({ tasks: [{ family: 'brand_kit', targets: [], values: {} }] } as never, 'make a dark theme from my Acme kit')).map((x) => x.family)).toEqual(['brand_kit'])
  })
})

describe('"make this slide less crowded" is fewer words (C33, 2026-12-15: "nothing needed changing")', () => {
  it('a tidy or a new layout becomes a shorter text on the same slide; layout words keep the plan', async () => {
    const { crowdedIsShorter } = await import('./pipeline.ts')
    const t = { tasks: [{ family: 'polish', targets: [{ by: 'current' }], values: {} }] } as never
    expect((crowdedIsShorter(t, 'make this slide less crowded') as { tasks: unknown[] }).tasks).toEqual([{ family: 'text', targets: [{ by: 'current' }], values: { request: 'make this slide less crowded', length: 'shorter' } }])
    expect((crowdedIsShorter(t, 'this slide is too crowded, give it a two-column layout') as { tasks: { family: string }[] }).tasks[0]!.family).toBe('polish')
  })
})

describe('"the rest of this section" is the section of the slide on screen (W119, 2026-12-15)', () => {
  it('counted slide numbers become the section; a typed number keeps them', async () => {
    const { thisSection } = await import('./pipeline.ts')
    const t = { tasks: [{ family: 'background', targets: [{ by: 'number', n: 6 }, { by: 'number', n: 7 }], values: {} }] } as never
    expect((thisSection(t, "use this slide's background on the rest of this section") as { tasks: { targets: unknown[] }[] }).tasks[0]!.targets).toEqual([{ by: 'section' }])
    expect((thisSection(t, 'use it on slides 6 and 7 of this section') as { tasks: { targets: unknown[] }[] }).tasks[0]!.targets).toEqual([{ by: 'number', n: 6 }, { by: 'number', n: 7 }])
  })
})

describe('"the selected object" with nothing selected is the one object the message names (W65, 2026-12-15)', () => {
  it('one kind named: that kind; a selection, or two kinds named: the plan stays', async () => {
    const { namedObject } = await import('./pipeline.ts')
    const t = { tasks: [{ family: 'element', targets: [], values: { elements: [{ by: 'selected' }], ops: [{ op: 'move', to: 'left' }] } }] } as never
    const els = (r: unknown) => (r as { tasks: { values: { elements: unknown[] } }[] }).tasks[0]!.values.elements
    expect(els(namedObject(t, 'morph the picture on slide 3 to the left on the next slide', 0))).toEqual([{ by: 'type', type: 'image' }])
    expect(els(namedObject(t, 'morph the picture on slide 3 to the left on the next slide', 1))).toEqual([{ by: 'selected' }])
    expect(els(namedObject(t, 'move the picture and the title to the left', 0))).toEqual([{ by: 'selected' }])
  })
})

describe('"make the deck look more premium" is a design, not a rewrite (C34, 2026-12-15)', () => {
  it('a look request becomes a template for that mood; a words goal keeps the transform', async () => {
    const { lookIsDesign } = await import('./pipeline.ts')
    const t = { tasks: [{ family: 'transform', targets: [], values: { goal: 'premium' } }] } as never
    expect((lookIsDesign(t, 'make the deck look more premium') as { tasks: unknown[] }).tasks).toEqual([{ family: 'template', targets: [], values: { mood: 'make the deck look more premium' } }])
    expect((lookIsDesign(t, 'make the deck more premium for investors') as { tasks: { family: string }[] }).tasks[0]!.family).toBe('transform')
    expect((lookIsDesign(t, 'make the words and the look more professional') as { tasks: { family: string }[] }).tasks[0]!.family).toBe('transform')
    expect((lookIsDesign(t, 'change the fonts style') as { tasks: { family: string }[] }).tasks[0]!.family).toBe('transform') // (fonts are not a template mood)
  })
})

describe('a reason the person reads, never a schema message (C34, 2026-12-15)', () => {
  it('validation text becomes plain words; a check\'s own sentence stays', async () => {
    const { plainWhy } = await import('./pipeline.ts')
    expect(plainWhy('imagePrompt: Invalid input: expected string, received undefined')).toBe("the new version did not fit this slide's layout")
    expect(plainWhy('it has 40 words and the slide had 20.')).toBe('it has 40 words and the slide had 20')
  })
})

describe('a layout named in the message is the layout used (P02, 2026-12-15)', () => {
  it('"one big number" = big-number; two kinds named, or one already chosen, keep the plan', async () => {
    const { namedLayout } = await import('./pipeline.ts')
    const t = (values: object) => ({ tasks: [{ family: 'layout', targets: [{ by: 'number', n: 5 }], values }] }) as never
    const v = (r: unknown) => (r as { tasks: { values: { layout?: string } }[] }).tasks[0]!.values
    expect(v(namedLayout(t({}), 'Turn slide 5 into one big number with a short line under it')).layout).toBe('big-number')
    expect(v(namedLayout(t({}), 'make slide 4 a timeline')).layout).toBe('timeline')
    expect(v(namedLayout(t({}), 'make it a timeline or a roadmap')).layout).toBeUndefined()
    expect(v(namedLayout(t({ layout: 'title-body' }), 'Turn slide 5 into one big number')).layout).toBe('big-number') // (the words win over the model's own pick)
    expect(v(namedLayout(t({ like: 2 }), 'make it look like slide 2, a timeline')).layout).toBeUndefined()
  })
})

describe('numbers after a move, and the theme mode said (MX03 / MX04, 2026-12-15)', () => {
  it('"swap 3 and 5, then make the new slide 3 a timeline" changes the slide that is 3rd after the swap (old 5)', async () => {
    const { numbersAfterMove } = await import('./pipeline.ts')
    const t = { tasks: [{ family: 'move_slide', targets: [{ by: 'number', n: 3 }, { by: 'number', n: 5 }], values: { where: 'swap' } }, { family: 'layout', targets: [{ by: 'number', n: 3 }], values: { layout: 'timeline' } }] } as never
    expect((numbersAfterMove(t, 'Swap slides 3 and 5, then make the new slide 3 a timeline', 11) as { tasks: { targets: unknown[] }[] }).tasks[1]!.targets).toEqual([{ by: 'number', n: 5 }])
    expect((numbersAfterMove(t, 'Swap slides 3 and 5 and make slide 3 a timeline', 11) as { tasks: { targets: unknown[] }[] }).tasks[1]!.targets).toEqual([{ by: 'number', n: 3 }])
  })
  it('"change the theme to dark, keep slide 1 light" = dark mode on the palette task', async () => {
    const { themeMode } = await import('./pipeline.ts')
    const t = { tasks: [{ family: 'palette', targets: [], values: { primary: '#123456' } }] } as never
    expect((themeMode(t, 'Change the theme to dark, keep slide 1 light, and make the logo bigger') as { tasks: { values: { mode?: string } }[] }).tasks[0]!.values.mode).toBe('dark')
    expect((themeMode(t, 'use navy and gold') as { tasks: { values: { mode?: string } }[] }).tasks[0]!.values.mode).toBeUndefined()
  })
  it('"make the logo bigger" never resizes the slides\' photos: the logo answer is given instead (MX04)', async () => {
    const { logoIsNotAPhoto } = await import('./pipeline.ts')
    const photos = { family: 'element', targets: [{ by: 'number', n: 3 }], values: { elements: [{ by: 'type', type: 'image' }], size: 'bigger' } }
    const t = { tasks: [{ family: 'palette', targets: [], values: { mode: 'dark' } }, photos], unsupported: [] as string[] } as never
    const out = logoIsNotAPhoto(t, 'Change the theme to dark, keep slide 1 light, and make the logo bigger') as { tasks: { family: string }[]; unsupported: string[] }
    expect(out.tasks.map((x) => x.family)).toEqual(['palette'])
    expect(out.unsupported).toContain('logo')
    // the person names pictures too: their picture change stays
    expect((logoIsNotAPhoto(t, 'make the logo and the pictures bigger') as { tasks: unknown[] }).tasks).toHaveLength(2)
  })
  it('fourth round (2026-12-16): ₹ never switches a word rule off (P01); the copy gets its title (HN41); the whole deck looking professional is a design (HN56)', async () => {
    const { latinWords, listedWordsAreText, copyGetsTitle, lookIsDesign } = await import('./pipeline.ts')
    expect(latinWords('Put the three numbers on the cover: revenue ₹48 Cr, 32% growth')).toBe(true)
    expect(latinWords('स्लाइड 4 का शीर्षक')).toBe(false)
    const shape = { tasks: [{ family: 'element', targets: [{ by: 'number', n: 1 }], values: { elements: [{ by: 'selected' }], ops: [{ op: 'add_shape', shape: 'rect' }] } }] } as never
    expect((listedWordsAreText(shape, 'Put the three numbers that matter on the cover: revenue ₹48 Cr, 32% growth, 120 clients') as { tasks: { family: string }[] }).tasks[0]!.family).toBe('text')
    const dup = { tasks: [{ family: 'duplicate_slide', targets: [{ by: 'number', n: 4 }], values: {} }] } as never
    const d = copyGetsTitle(dup, 'duplicate this slide and change the title of the copy to Q4 plan') as { tasks: { family: string; targets: unknown[]; values: { ops?: { text?: string }[] } }[] }
    expect(d.tasks[1]!.targets).toEqual([{ by: 'added_by_task', task: 0 }])
    expect(d.tasks[1]!.values.ops![0]!.text).toBe('Q4 plan')
    const pol = { tasks: [{ family: 'polish', targets: [{ by: 'all' }], values: {} }] } as never
    expect((lookIsDesign(pol, 'make the deck look more professional') as { tasks: { family: string }[] }).tasks[0]!.family).toBe('template')
    expect((lookIsDesign(pol, 'make this slide look more professional') as { tasks: { family: string }[] }).tasks[0]!.family).toBe('polish')
  })
  it('"make the icons clay 3D icons" restyles the icons (IC06)', async () => {
    const { iconsStyleAll } = await import('./pipeline.ts')
    const t = { tasks: [{ family: 'icons', targets: [{ by: 'number', n: 3 }], values: { action: 'change', kind: '3d', look: 'clay' } }] } as never
    expect((iconsStyleAll(t, 'make the icons clay 3D icons', 0) as { tasks: { values: { action: string } }[] }).tasks[0]!.values.action).toBe('style')
    expect((iconsStyleAll(t, 'make this icon a clay one', 1) as { tasks: { values: { action: string } }[] }).tasks[0]!.values.action).toBe('change')
  })
  it('"export this deck as a PDF" is every slide (W70)', async () => {
    const { deckExportIsAll } = await import('./pipeline.ts')
    const t = { tasks: [{ family: 'workflow', targets: [], values: { action: 'export', format: 'pdf', slides: 'current' } }] } as never
    expect((deckExportIsAll(t, 'export this deck as a PDF') as { tasks: { values: Record<string, unknown> }[] }).tasks[0]!.values).toEqual({ action: 'export', format: 'pdf' })
    expect((deckExportIsAll(t, 'export this slide as a PDF') as { tasks: { values: Record<string, unknown> }[] }).tasks[0]!.values['slides']).toBe('current')
    const whole = { tasks: [{ family: 'workflow', targets: [], values: { action: 'export', format: 'pdf' } }] } as never
    expect((deckExportIsAll(whole, 'download just this slide as a pdf') as { tasks: { values: Record<string, unknown> }[] }).tasks[0]!.values['slides']).toBe('current') // (W88)
  })
  it('"apply my brand" is all of it unless a part is named (BR19); a logo task is answered before any objects question (BR22)', async () => {
    const { brandParts, logoBeforeObjects } = await import('./pipeline.ts')
    const b = { tasks: [{ family: 'brand', targets: [], values: { colors: true, fonts: false, logo: false } }] } as never
    expect((brandParts(b, 'apply my brand, make it dark and add slide numbers') as { tasks: { values: Record<string, unknown> }[] }).tasks[0]!.values).toMatchObject({ colors: true, fonts: true, logo: true })
    expect((brandParts(b, 'apply my brand and make the logo spin on every slide') as { tasks: { values: Record<string, unknown> }[] }).tasks[0]!.values).toMatchObject({ fonts: true, logo: true })
    expect((brandParts(b, 'add our company logo to all the slides') as { tasks: { values: Record<string, unknown> }[] }).tasks[0]!.values).toMatchObject({ fonts: false })
    const l = { tasks: [{ family: 'brand', targets: [], values: {} }, { family: 'element', targets: [{ by: 'all' }], values: { elements: [], ops: [] }, phrase: 'make the logo spin on every slide' }], unsupported: [] } as never
    const out = logoBeforeObjects(l, 'apply my brand and make the logo spin on every slide') as { tasks: { family: string }[]; unsupported: string[] }
    expect(out.tasks.map((x) => x.family)).toEqual(['brand'])
    expect(out.unsupported).toEqual(['logo'])
  })
  it('a delete of every object for a named thing is asked, never done (R16)', async () => {
    const { deleteNotEverything } = await import('./pipeline.ts')
    const t = [{ family: 'element', values: { elements: [{ by: 'all_objects' }], ops: [{ op: 'delete' }] } }]
    expect(deleteNotEverything({ instruction: 'remove the party popper from background of the all slides' }, t)).toMatch(/I couldn't find "party popper" on your slides, so nothing was changed/)
    expect(deleteNotEverything({ instruction: 'delete everything on slide 3' }, t)).toBeNull()
  })
  it('third QA round (2026-12-16): the text of a slide is all its text (W01); listed words are text, not shapes (P20)', async () => {
    const { slideAllText, listedWordsAreText } = await import('./pipeline.ts')
    const sp = { tasks: [{ family: 'element', targets: [{ by: 'number', n: 4 }], values: { elements: [{ by: 'role', role: 'body' }], ops: [{ op: 'text_style', lineSpacing: 1.5 }] } }] } as never
    expect((slideAllText(sp, 'increase the line spacing of the text on slide 4', 0) as { tasks: { values: { elements: unknown[] } }[] }).tasks[0]!.values.elements).toEqual([{ by: 'all_text' }])
    expect((slideAllText(sp, 'increase the line spacing of the body text on slide 4', 0) as { tasks: { values: { elements: unknown[] } }[] }).tasks[0]!.values.elements).toEqual([{ by: 'role', role: 'body' }])
    const shape = { tasks: [{ family: 'element', targets: [{ by: 'number', n: 1 }], values: { elements: [], ops: [{ op: 'add_shape', shape: 'rect' }] } }] } as never
    const t = listedWordsAreText(shape, 'Add my name, roll number and college on the first slide: Riya Shah, 21CE045, LD College') as { tasks: { family: string; values: { request?: string } }[] }
    expect(t.tasks[0]!.family).toBe('text')
    expect(t.tasks[0]!.values.request).toMatch(/Riya Shah, 21CE045/)
    expect((listedWordsAreText(shape, 'add a box on slide 1: blue') as { tasks: { family: string }[] }).tasks[0]!.family).toBe('element')
  })
  it('a number of points is the person\'s to say: "add detailed info here" = longer points (R24)', async () => {
    const { pointsSaid } = await import('./pipeline.ts')
    const t = { tasks: [{ family: 'text', targets: [{ by: 'current' }], values: { request: 'add detail', totalPoints: 8 } }] } as never
    expect((pointsSaid(t, 'add detailed info here in academemic pursuits') as { tasks: { values: Record<string, unknown> }[] }).tasks[0]!.values).toEqual({ request: 'add detail', length: 'longer' })
    expect((pointsSaid(t, 'make it 8 points in total') as { tasks: { values: Record<string, unknown> }[] }).tasks[0]!.values['totalPoints']).toBe(8)
  })
  it('second QA round (2026-12-16): stacked = a style of the chart there; the brand fonts win; a GIF is said', async () => {
    const { stackedIsStyle, brandFontsWin, gifIsStill } = await import('./pipeline.ts')
    const vis = { tasks: [{ family: 'visual', targets: [{ by: 'number', n: 10 }], values: { make: ['chart'], where: 'update', chartType: 'bar', stack: 'percent' } }], unsupported: [] } as never
    const st = stackedIsStyle(vis, 'make the chart on slide 10 a 100% stacked bar chart') as { tasks: { family: string; values: { ops?: unknown[] } }[] }
    expect(st.tasks[0]!.family).toBe('element')
    expect(st.tasks[0]!.values.ops).toEqual([{ op: 'chart_style', stack: 'percent' }])
    expect((stackedIsStyle(vis, 'add a stacked bar chart from my sheet') as { tasks: { family: string }[] }).tasks[0]!.family).toBe('visual')
    const br = { tasks: [{ family: 'brand', targets: [], values: { colors: true, fonts: true, logo: true } }, { family: 'fonts', targets: [], values: { pair: 'playfair' } }, { family: 'palette', targets: [], values: { mode: 'dark' } }] } as never
    expect((brandFontsWin(br, 'apply my brand, make it dark and add slide numbers') as { tasks: { family: string }[] }).tasks.map((x) => x.family)).toEqual(['brand', 'palette'])
    expect((brandFontsWin(br, 'apply my brand but use Playfair fonts') as { tasks: unknown[] }).tasks).toHaveLength(3)
    const gif = { tasks: [{ family: 'picture', targets: [{ by: 'number', n: 2 }], values: {} }], unsupported: [] } as never
    const g = gifIsStill(gif, 'add an animated GIF of a dancing cat') as { tasks: unknown[]; unsupported: string[] }
    expect(g.tasks).toHaveLength(0)
    expect(g.unsupported).toEqual(['gif'])
  })
  it('a new layout redraws the slide: deletes planned with it are dropped, not asked about (P05)', async () => {
    const { layoutRedraws, unaskedDelete } = await import('./pipeline.ts')
    const msg = 'Make slide 4 an architecture diagram: web app, API, database, queue'
    const t = { tasks: [{ family: 'layout', targets: [{ by: 'number', n: 4 }], values: { layout: 'architecture' } }, { family: 'element', targets: [{ by: 'number', n: 4 }], values: { elements: [{ by: 'type', type: 'shape' }], ops: [{ op: 'delete' }] } }] } as never
    const out = layoutRedraws(t, msg) as { tasks: { family: string }[] }
    expect(out.tasks.map((x) => x.family)).toEqual(['layout'])
    expect(unaskedDelete({ instruction: msg }, out.tasks)).toBeNull()
    // asked to delete: kept
    expect((layoutRedraws(t, 'make slide 4 a timeline and delete the shapes') as { tasks: unknown[] }).tasks).toHaveLength(2)
    // shapes planned to draw the diagram by hand: dropped; shapes the person asks for: kept
    const withShapes = { tasks: [{ family: 'layout', targets: [{ by: 'number', n: 4 }], values: { layout: 'architecture' } }, { family: 'element', targets: [{ by: 'number', n: 4 }], values: { elements: [], ops: [{ op: 'add_shape', shape: 'rectangle', count: 4 }] } }] } as never
    expect((layoutRedraws(withShapes, msg) as { tasks: unknown[] }).tasks).toHaveLength(1)
    expect((layoutRedraws(withShapes, 'make slide 4 an architecture diagram and add 4 boxes') as { tasks: unknown[] }).tasks).toHaveLength(2)
  })
  it('the model\'s own words for the logo get the logo\'s answer; "keep slide 1 light" after a dark theme gives slide 1 a light mode of its own, never dropped (MX04)', async () => {
    const { logoIsNotAPhoto, keepSlideMode } = await import('./pipeline.ts')
    const msg = 'Change the theme to dark, keep slide 1 light, and make the logo bigger'
    const t = { tasks: [{ family: 'palette', targets: [], values: { mode: 'dark' } }], unsupported: ['make the logo bigger'] } as never
    const out = keepSlideMode(logoIsNotAPhoto(t, msg), msg) as { unsupported: string[]; tasks: { family: string; targets: unknown[]; values: unknown }[] }
    expect(out.unsupported).toEqual(['logo'])
    expect(out.tasks[1]).toEqual({ family: 'slide_mode', targets: [{ by: 'number', n: 1 }], values: { mode: 'light' } })
    // "slides 1 and 4 stay dark": both, dark
    const two = keepSlideMode({ tasks: [{ family: 'palette', targets: [], values: { mode: 'light' } }], unsupported: [] } as never, 'make it light, slides 1 and 4 stay dark') as { tasks: { targets: unknown[]; values: unknown }[] }
    expect(two.tasks[1]).toMatchObject({ targets: [{ by: 'number', n: 1 }, { by: 'number', n: 4 }], values: { mode: 'dark' } })
    // the model planned it already: left as it is; no change of the deck's mode: nothing added
    const planned = { tasks: [{ family: 'palette', targets: [], values: { mode: 'dark' } }, { family: 'slide_mode', targets: [{ by: 'number', n: 1 }], values: { mode: 'light' } }], unsupported: [] } as never
    expect((keepSlideMode(planned, msg) as { tasks: unknown[] }).tasks).toHaveLength(2)
    expect((keepSlideMode({ tasks: [], unsupported: [] } as never, 'keep slide 1 light') as { tasks: unknown[] }).tasks).toEqual([])
  })
})
