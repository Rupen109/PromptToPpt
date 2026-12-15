import { describe, expect, it } from 'vitest'
import { composeSlide, getTheme, isDark } from '@prompttoppt/theme'
import type { Presentation, SlideContent } from '@prompttoppt/validation'
import { runAssistant, type AssistantDeps } from './pipeline.ts'
import { refusalNote } from './not-supported.ts'
import { intentSchema, type Intent } from './understand.ts'

/**
 * Brand requests in Edit with AI (owner QA 2026-12-13, e2e/ai-full-qa-cases.mjs BR01-BR25): each one is done, or said plainly as not done. Found live and fixed here:
 * the company logo had no way on or off (the model moved a photo, or re-applied the colours, instead), and a font the person named was swapped for another without a word.
 * The model's answer is given (fake), as in assistant.test.ts.
 */
const theme = getTheme('cobalt')
const slide = (id: string, c: SlideContent) => ({ id, locked: false, validation: { status: 'passed' as const, issues: [] }, ...composeSlide(c, theme, '16:9', () => `${id}e${Math.random().toString(36).slice(2, 8)}`) })
const tb = (title: string): SlideContent => ({ layout: 'title-body', title, bullets: ['First point here', 'Second point here'], speakerNotes: '', sources: [] })
const LOGO = { src: 'https://x.test/logo.png', aspect: 3 }
function deck(withLogo = false): Presentation {
  return {
    schemaVersion: 1, id: 'd', title: 'Acme', aspectRatio: '16:9', language: 'en', sources: [],
    theme: withLogo ? { ...theme, brand: { name: 'Acme', logo: LOGO } } : theme,
    slides: [slide('s1', { layout: 'title', title: 'Acme', subtitle: 'Our year', speakerNotes: '', sources: [] }), slide('s2', tb('Results')), slide('s3', tb('Plans'))],
  } as unknown as Presentation
}
const gold = { features: { premiumTemplates: true, brandKit: true, advancedEditor: true } } as never
const pro = { features: { premiumTemplates: true, brandKit: false, advancedEditor: true } } as never
const kit = { name: 'Acme', primary: '#E4572E', accent: '#17BEBB', headingFont: 'Playfair Display', bodyFont: 'Inter', logo: { url: 'https://x.test/kit-logo.png', aspect: 2.5 } }
const fake = (intent: Partial<Intent>): AssistantDeps => ({
  understand: async () => intentSchema.parse({ kind: 'edit', clarity: 'act', ...intent }),
  write: async () => { throw new Error('no writing expected') },
  authorize: async () => {},
  newId: (() => { let i = 0; return () => `new${++i}` })(),
})
const done = (o: Awaited<ReturnType<typeof runAssistant>>) => { if (o.kind !== 'done') throw new Error(`expected done, got ${o.kind}: ${JSON.stringify(o).slice(0, 300)}`); return o }
const newTheme = (r: ReturnType<typeof done>) => r.slideOps.brandThemes[0] ?? r.compiled.theme
const ask = (values: Record<string, unknown>, o: { doc?: Presentation; ent?: never; brand?: typeof kit | null; instruction?: string; family?: string } = {}) =>
  runAssistant({ doc: o.doc ?? deck(), ent: o.ent ?? gold, instruction: o.instruction ?? 'x', activeSlideId: 's1', brand: o.brand === undefined ? kit : o.brand } as never, fake({ tasks: [{ family: o.family ?? 'footer', targets: [], values }] as never }))

describe('the company logo is part of the deck: put on, moved along the bottom, or taken off (never an object, never a nearby change)', () => {
  it('"remove the logo": the logo goes, the rest of the brand and the colours stay', async () => {
    const r = done(await ask({ logo: 'none' }, { doc: deck(true), instruction: 'remove the logo from all slides' }))
    const t = newTheme(r)!
    expect(t.brand?.logo).toBeUndefined()
    expect(t.brand).toEqual({ name: 'Acme' }) // kept (even empty) so the editor does not keep the old logo
    expect(t.colors).toEqual(theme.colors)
    expect(r.applied.join(' ')).toMatch(/Took the company logo off every slide/)
  })
  it('"remove the logo" on a deck with none: nothing needed, said as such', async () => {
    const r = await ask({ logo: 'none' }, { instruction: 'remove the logo' })
    expect(JSON.stringify(r)).toMatch(/shows no company logo/)
  })
  it('"add our logo" on a deck with none puts the SAVED brand logo on (Gold), where asked', async () => {
    const r = done(await ask({ logo: 'left' }, { instruction: 'add our company logo to all the slides' }))
    expect(newTheme(r)?.brand?.logo).toEqual({ src: 'https://x.test/kit-logo.png', aspect: 2.5, align: 'left' })
    expect(r.applied.join(' ')).toMatch(/Put your logo at the bottom left of every slide/)
  })
  it('on a plan without brand, or with no saved logo, the reason is said and nothing changes', async () => {
    expect(JSON.stringify(await ask({ logo: 'left' }, { ent: pro }))).toMatch(/part of brand, on the Gold and Premium plans/)
    expect(JSON.stringify(await ask({ logo: 'left' }, { brand: { ...kit, logo: null } as never }))).toMatch(/your saved brand has none/)
  })
  it('a move says where the logo really goes: along the BOTTOM', async () => {
    const r = done(await ask({ logo: 'right' }, { doc: deck(true), instruction: 'move the logo to the top right' }))
    expect(newTheme(r)?.brand?.logo?.align).toBe('right')
    expect(r.applied.join(' ')).toMatch(/Moved the logo to the bottom right/)
  })
  it('its size, a place at the top, a second version and animation are on the "cannot do" list, with the way forward', () => {
    expect(refusalNote('logo')).toMatch(/logo bigger, smaller, at the top, animated or a 2nd version\. The logo is one picture along the bottom of every slide/)
  })
})

describe('a font the person NAMES is used, or the closest one is used AND said (never swapped silently)', () => {
  it('a font we have (Montserrat): its own pair', async () => {
    const r = done(await ask({ font: 'Montserrat' }, { family: 'fonts', instruction: 'change the font to our brand font Montserrat' }))
    expect(newTheme(r)?.fonts).toEqual({ heading: 'Montserrat', body: 'Lato' })
    expect(r.notes.join(' ')).not.toMatch(/don't have/)
  })
  it('a font we do not have (Circular Std): the closest one, and that is said', async () => {
    const r = done(await ask({ font: 'Circular Std' }, { family: 'fonts', instruction: 'use our brand font circular std' }))
    expect(newTheme(r)?.fonts).toEqual({ heading: 'Inter', body: 'Inter' })
    expect(r.notes.join(' ')).toMatch(/I don't have the font "Circular Std", so I used the closest one I have, Inter/)
  })
  it('a font name the person never typed (the model\'s "uploaded") is not used: nothing changes, and the font\'s name is asked for', async () => {
    const r = await ask({ font: 'uploaded' }, { family: 'fonts', instruction: 'upload our brand font file and use it' })
    expect(JSON.stringify(r)).toMatch(/tell me the name of the font you want/)
    expect(r.kind === 'done' ? r.slideOps.brandThemes : []).toEqual([])
  })
  it('a kind of font ("a serif font") still picks a pair', async () => {
    const r = done(await ask({ pair: 'playfair' }, { family: 'fonts' }))
    expect(JSON.stringify(r.compiled)).toMatch(/Playfair Display/)
  })
  it('"change the fonts" when the pair picked is the deck\'s own: another pair, and that is said (R06: it said Done and nothing changed)', async () => {
    const own = deck(); own.theme = { ...own.theme, fonts: { body: 'Lora', heading: 'Playfair Display' } }
    const r = done(await ask({ pair: 'playfair' }, { doc: own, family: 'fonts', instruction: 'change the fonts style' }))
    expect(JSON.stringify(r.compiled)).toMatch(/Plus Jakarta Sans/)
    expect(r.notes.join(' ')).toMatch(/already used Playfair Display, so I changed it to Plus Jakarta Sans/)
    // naming the deck's own font keeps it: the check then says it is already so
    const named = done(await ask({ pair: 'playfair' }, { doc: own, family: 'fonts', instruction: 'use Playfair for the fonts' }))
    expect(JSON.stringify(named.compiled)).toMatch(/Playfair Display/)
  })
})

describe('"make the theme light": only slides that really keep their own background are said to (R14: "every slide keeps its colour" and every slide turned white)', () => {
  it('designed slides follow the new colours: no "own background" note', async () => {
    const r = done(await ask({ mode: 'light' }, { family: 'palette', instruction: 'change theme to light', doc: { ...deck(), theme: getTheme('midnight') } as Presentation }))
    expect(r.notes.join(' ')).not.toMatch(/its own background colour/)
  })
  it('a hand-made slide with a colour of its own is named, the others are not', async () => {
    const d = { ...deck(), theme: getTheme('midnight') } as Presentation
    d.slides[1] = { ...d.slides[1]!, manual: true, background: { type: 'color', value: '#123456' } } as never
    const r = done(await ask({ mode: 'light' }, { family: 'palette', instruction: 'change theme to light', doc: d }))
    expect(r.notes.join(' ')).toMatch(/1 slide has its own background colour/)
  })
})

describe('"green color is not good": no deck colour stays green (R26: the accent stayed green and it said Done)', () => {
  it('the model changes only the main colour: the green accent goes too, and that is said', async () => {
    const { familyOf } = await import('./capabilities/unwanted-colour.ts')
    const d = deck(); d.theme = { ...d.theme, colors: { ...d.theme.colors, primary: '#0B6E2E', accent: '#138808' } }
    const r = done(await ask({ primary: '#1D4ED8' }, { doc: d, family: 'palette', instruction: 'green color is not good, update it' }))
    const colors = (r.compiled.theme ?? newTheme(r))!.colors as Record<string, string>
    expect(Object.entries(colors).filter(([, v]) => familyOf(v) === 'green')).toEqual([])
    expect(r.notes.join(' ')).toMatch(/No green is left in the deck colours: the second colour is now #/)
  })
  it('the model gives no colour at all: still done by code, never "tell me which colours"', async () => {
    const d = deck(); d.theme = { ...d.theme, colors: { ...d.theme.colors, primary: '#0B6E2E', accent: '#138808' } }
    const r = done(await ask({}, { doc: d, family: 'palette', instruction: 'I dont like the green' }))
    expect(JSON.stringify(r.compiled.theme?.colors)).not.toMatch(/#0B6E2E|#138808/i)
  })
})

describe('a message that mixes a design change and an object change', () => {
  it('the object step is told which part of the message each object task is for (it put "my brand" on the title as a shape colour)', async () => {
    const { objectsPrompt } = await import('./understand.ts')
    const { buildState } = await import('./state.ts')
    const p = objectsPrompt(buildState(deck(), { activeSlideId: 's1' }), 'apply my brand and make the title italic', [{ index: 1, targets: [], about: 'make the title italic' }])
    expect(p.prompt).toContain('"about":"make the title italic"')
  })
  it('never "I can\'t do X" beside the task that does X; what really cannot be done is still said', async () => {
    const { doneByATask } = await import('./pipeline.ts')
    const intent = intentSchema.parse({ kind: 'edit', tasks: [{ family: 'brand', targets: [], values: {}, phrase: 'apply my brand' }], unsupported: ['apply my brand theme', 'animated logo', 'logo'] })
    expect(intent.unsupported.filter((u) => !doneByATask(u, intent))).toEqual(['animated logo', 'logo'])
  })
})

describe('a model call that only improves an answer already in hand', () => {
  it('a failed "second look" keeps the first answer: the brand is applied and the refusal said, never "the AI service is busy" (BR21 live)', async () => {
    let calls = 0
    const deps: AssistantDeps = {
      understand: async () => { calls++; if (calls === 1) return intentSchema.parse({ kind: 'edit', clarity: 'act', tasks: [{ family: 'footer', targets: [], values: { logo: 'right' }, phrase: 'move the logo' }], unsupported: ['put it at the top'] }); throw new Error('invalid_output') },
      write: async () => { throw new Error('no writing expected') },
      authorize: async () => {},
      newId: (() => { let i = 0; return () => `new${++i}` })(),
    }
    const r = done(await runAssistant({ doc: deck(true), ent: gold, instruction: 'move the logo to the top right', activeSlideId: 's1', brand: kit } as never, deps))
    expect(calls).toBe(2)
    expect(r.applied.join(' ')).toMatch(/Moved the logo to the bottom right/)
    expect(r.notes.join(' ')).toMatch(/put it at the top/)
  })
})

describe('"our brand colour" is the saved brand\'s colour', () => {
  it('even when the model wrote the deck\'s own "primary" for it', async () => {
    const f = fake({ tasks: [{ family: 'element', targets: [], values: { elements: [{ by: 'role', role: 'title' }], ops: [{ op: 'text_style', color: 'primary' }] } }] as never })
    const r = done(await runAssistant({ doc: deck(), ent: gold, instruction: 'make the title on this slide our brand colour', activeSlideId: 's1', brand: kit } as never, f))
    expect(JSON.stringify(r.slideOps.elementChanges)).toContain('#E4572E')
  })
})

describe('slides past the end are said, even when the model trimmed the range', () => {
  it('"put my brand on slides 3 to 99" on a 3-slide deck: nothing changed, the deck size said', async () => {
    const f = fake({ tasks: [{ family: 'brand', targets: [], values: { slides: '3-3' } }] as never })
    const r = await runAssistant({ doc: deck(), ent: gold, instruction: 'put my brand on slides 3 to 99', activeSlideId: 's1', brand: kit } as never, f)
    expect(JSON.stringify(r)).toMatch(/no slide 99|has 3 slides/)
    expect(r.kind === 'done' ? r.slideOps.slideBrands : []).toEqual([])
  })
})

describe('a refusal by its listed id is final (no second look turns it into a nearby action)', () => {
  it('"use the white version of our logo": refused with the way forward, the model is asked once, nothing changes', async () => {
    let calls = 0
    const deps: AssistantDeps = { ...fake({}), understand: async () => { calls++; return intentSchema.parse(calls === 1 ? { kind: 'edit', clarity: 'act', unsupported: ['logo'] } : { kind: 'edit', clarity: 'act', tasks: [{ family: 'brand', targets: [], values: { colors: false, fonts: false, logo: true } }] }) } }
    const r = await runAssistant({ doc: deck(true), ent: gold, instruction: 'use the white version of our logo on the dark slides', activeSlideId: 's1', brand: kit } as never, deps)
    expect(calls).toBe(1)
    expect(JSON.stringify(r)).toMatch(/one picture along the bottom/)
    expect(r.kind === 'done' ? r.slideOps.brandThemes : []).toEqual([])
  })
})

describe('Edit with AI "match the brand of raycast.com": the site\'s light/dark and corners too, said (owner 2026-12-13)', () => {
  const raycast = { host: 'raycast.com', name: 'Raycast', primary: '#FF6363', accent: '#5E5CE6', accentDerived: false, heading: { family: 'Inter', original: 'Inter', exact: true }, body: { family: 'Inter', original: 'Inter', exact: true }, logo: null, confidence: 'high' as const, look: { mode: 'dark' as const, radius: 10 } }
  const siteBrand = async () => ({ ok: true as const, brand: raycast })
  const ask2 = (instruction: string, values: Record<string, unknown> = { site: 'raycast.com' }) => runAssistant({ doc: deck(), ent: gold, instruction, activeSlideId: 's1', brand: kit, siteBrand } as never, fake({ tasks: [{ family: 'brand', targets: [], values }] as never }))
  it('a light deck turns dark with the site\'s corners, and both are said', async () => {
    const r = done(await ask2('match the brand of raycast.com'))
    const t = newTheme(r)!
    expect(t.colors.background).not.toBe(theme.colors.background)
    expect(t.radius).toBe(10)
    expect(r.notes.join(' ')).toMatch(/raycast\.com has a dark page, so the presentation is dark now/)
    expect(r.notes.join(' ')).toMatch(/Corners are rounded like raycast\.com's buttons \(10 px\)/)
  })
  it('a light or dark the person names stands over the site\'s ("… but keep it light")', async () => {
    const r = done(await ask2('match the brand of raycast.com but keep it light'))
    expect(newTheme(r)!.colors.background).toBe(theme.colors.background)
    expect(r.notes.join(' ')).not.toMatch(/dark page/)
  })
  it('"only the fonts" leaves the look alone; on some slides only, the look is said as whole-deck only', async () => {
    const f = done(await ask2('use only the fonts of raycast.com', { site: 'raycast.com', colors: false, fonts: true, logo: false }))
    expect(newTheme(f)!.radius).toBe(theme.radius)
    const s = await ask2('match the brand of raycast.com on slides 2 to 3', { site: 'raycast.com', slides: '2-3' })
    expect(JSON.stringify(s)).toMatch(/belong to the whole presentation/)
  })
})

describe('Edit with AI: a site with no brand changes nothing, not even light/dark', () => {
  it('example.com: refused parts said, the deck untouched', async () => {
    const bare = { host: 'example.com', name: null, primary: null, accent: null, accentDerived: false, heading: null, body: null, logo: null, confidence: 'low' as const, look: { mode: 'dark' as const, radius: 8 } }
    const r = await runAssistant({ doc: deck(), ent: gold, instruction: 'match the brand of example.com', activeSlideId: 's1', brand: kit, siteBrand: async () => ({ ok: true as const, brand: bare }) } as never, fake({ tasks: [{ family: 'brand', targets: [], values: { site: 'example.com' } }] as never }))
    expect(r.kind === 'done' ? r.slideOps.brandThemes : []).toEqual([])
    expect(JSON.stringify(r)).toMatch(/could not find brand colours on example\.com/)
  })
})

describe('a saved kit\'s look in Edit with AI (owner 2026-12-13)', () => {
  const darkKit = { ...kit, look: { mode: 'dark' as const, radius: 12 } }
  const run3 = (instruction: string, values: Record<string, unknown> = {}, brand: unknown = darkKit) => runAssistant({ doc: deck(), ent: gold, instruction, activeSlideId: 's1', brand } as never, fake({ tasks: [{ family: 'brand', targets: [], values }] as never }))
  it('"apply my brand": the kit\'s dark look and corners come too, said', async () => {
    const r = done(await run3('apply my brand'))
    expect(newTheme(r)!.radius).toBe(12)
    expect(newTheme(r)!.colors.background).not.toBe(theme.colors.background)
    expect(r.notes.join(' ')).toMatch(/Your brand is dark, so the presentation is dark now/)
    expect(r.notes.join(' ')).toMatch(/Corners are rounded as in your brand \(12 px\)/)
  })
  it('"apply my brand but keep it light" and "only our fonts" leave the light/dark; a kit without a look changes neither', async () => {
    expect(newTheme(done(await run3('apply my brand but keep it light')))!.colors.background).toBe(theme.colors.background)
    expect(newTheme(done(await run3('use only our brand fonts', { colors: false, fonts: true, logo: false })))!.radius).toBe(theme.radius)
    expect(newTheme(done(await run3('apply my brand', {}, kit)))!.radius).toBe(theme.radius)
  })
  it('a kit saved FROM the deck keeps the deck\'s look, said in the question', async () => {
    const made: Record<string, unknown>[] = []
    const kits = { create: async (i: Record<string, unknown>) => { made.push(i); return { ok: true as const } }, update: async () => ({ ok: true as const }), remove: async () => ({ ok: true as const }), createTheme: async () => ({ ok: true as const }) }
    const task = { family: 'brand_kit', targets: [], values: { action: 'create', name: 'Deck QA', fromDeck: true } }
    const first = await runAssistant({ doc: deck(), ent: gold, instruction: 'save this deck as a brand kit called Deck QA', activeSlideId: 's1', brand: kit, brandKits: [], kits } as never, fake({ tasks: [task] as never }))
    expect(JSON.stringify(first)).toMatch(/its light look with \d+ px corners/)
    const yes = first.kind === 'ask' ? first.question.options[0]!.confirm : undefined
    await runAssistant({ doc: deck(), ent: gold, instruction: 'Yes, go ahead', activeSlideId: 's1', brand: kit, brandKits: [], kits, confirm: yes, conversation: [{ role: 'user', text: 'save this deck as a brand kit called Deck QA' }] } as never, fake({}))
    expect(made[0]).toMatchObject({ name: 'Deck QA', lookMode: 'light', lookRadius: theme.radius })
  })
})

describe('design changes in one message STACK in order (BR19, 2026-12-15: "apply my brand, make it dark" lost the brand\'s fonts)', () => {
  it('brand, then dark, then slide numbers: the final design has all three', async () => {
    const d = deck(); d.theme = { ...d.theme, fonts: { heading: 'Playfair Display', body: 'Lora' } }
    const tasks = [{ family: 'brand', targets: [], values: {} }, { family: 'palette', targets: [], values: { mode: 'dark' } }, { family: 'footer', targets: [], values: { mode: 'number' } }]
    const r = done(await runAssistant({ doc: d, ent: gold, instruction: 'Yes, go ahead', conversation: [{ role: 'user', text: 'apply my brand, make it dark and add slide numbers' }], confirm: { kind: 'proceed', tasks }, activeSlideId: 's1', brand: kit } as never, fake({ tasks: [] as never })))
    const t = r.compiled.theme!
    expect(t.fonts).toEqual({ heading: 'Playfair Display', body: 'Inter' }) // the brand's fonts
    expect(isDark(t.colors.background)).toBe(true) // dark
    expect(t.style?.footer).toBe('number') // slide numbers
  })
})

describe('every planned part is accounted for (W65, 2026-12-15: "Done — 2 changes" for a 3-part plan, the third dropped in silence)', () => {
  it('an object part with no operation but a direction in its words is a move; one with nothing to go on is named as not done', async () => {
    const d = deck()
    const moved = await runAssistant({ doc: d, ent: gold, instruction: 'x', activeSlideId: 's2' } as never, fake({ tasks: [{ family: 'element', targets: [{ by: 'number', n: 2 }], values: { elements: [{ by: 'role', role: 'title' }], ops: [] }, phrase: 'move the title to the left' }] as never }))
    expect(JSON.stringify(moved)).toMatch(/already is like that|Moved/) // (a move to the left was made: the title is already there)
    const empty = await runAssistant({ doc: d, ent: gold, instruction: 'x', activeSlideId: 's2' } as never, fake({ tasks: [{ family: 'element', targets: [{ by: 'number', n: 2 }], values: { elements: [{ by: 'role', role: 'title' }], ops: [] }, phrase: 'make it nicer' }] as never }))
    expect(JSON.stringify(empty)).toMatch(/I couldn't do \\"make it nicer\\"|could not work out|not told/)
  })
})
