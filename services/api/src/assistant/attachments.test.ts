import { describe, expect, it } from 'vitest'
import { composeSlide, getTheme } from '@prompttoppt/theme'
import type { Presentation, SlideContent } from '@prompttoppt/validation'
import type { AttachmentItem } from '../attachments/roles.ts'
import { buildState } from './state.ts'
import { runAssistant, type AssistantDeps } from './pipeline.ts'
import { intentSchema, understandPrompt, type Intent } from './understand.ts'

/**
 * Pictures and files sent WITH a message (docs/ATTACHMENTS_AND_BRAND_QA_FLOWS.md, flows E1-E3): what the person wants each one for decides the task, in code.
 * The model's answer is given (fake), as in assistant.test.ts.
 */
const theme = getTheme('cobalt')
const slide = (id: string, c: SlideContent, extra: Record<string, unknown> = {}) => ({ id, locked: false, validation: { status: 'passed' as const, issues: [] }, ...composeSlide(c, theme, '16:9', () => `${id}e${Math.random().toString(36).slice(2, 8)}`), ...extra })
const tb = (title: string): SlideContent => ({ layout: 'title-body', title, bullets: ['First point here', 'Second point here', 'Third point here'], speakerNotes: '', sources: [] })
const split = (title: string): SlideContent => ({ layout: 'split-image-text', title, bullets: ['One idea', 'Another idea'], imagePrompt: 'scene', imageAlt: title, imageUrl: 'https://example.test/old.jpg', speakerNotes: '', sources: [] }) as SlideContent
function deck(): Presentation {
  return {
    schemaVersion: 1, id: 'd', title: 'Crumb & Co', aspectRatio: '16:9', language: 'en', theme, sources: [],
    slides: [
      slide('s1', { layout: 'title', title: 'Crumb & Co', subtitle: 'A neighbourhood bakery', speakerNotes: '', sources: [] }),
      slide('s2', tb('Our story')), slide('s3', split('Our breads')), slide('s4', tb('Our team')), slide('s5', tb('Visit us')),
    ],
  } as unknown as Presentation
}
const gold = { features: { premiumTemplates: true, brandKit: true } } as never
const photo = (n: number, title: string): AttachmentItem => ({ id: `p${n}`, ref: `A${n}`, type: 'image', pictureKind: 'photo', title, url: `https://x.test/own-${n}.jpg` })
const fake = (intent: Partial<Intent>) => {
  const seen: string[] = []
  const deps: AssistantDeps = {
    understand: async (p) => { seen.push(p.system + p.prompt); return intentSchema.parse({ kind: 'edit', clarity: 'act', ...intent }) },
    write: async () => { throw new Error('no writing expected') },
    authorize: async () => {},
    newId: (() => { let i = 0; return () => `new${++i}` })(),
  }
  return { deps, seen }
}
const done = (o: Awaited<ReturnType<typeof runAssistant>>) => { if (o.kind !== 'done') throw new Error(`expected done, got ${o.kind}: ${JSON.stringify(o).slice(0, 300)}`); return o }
const urls = (r: ReturnType<typeof done>) => [...r.slideOps.uploads.map((u) => u.url), ...r.slideOps.swaps.map((u) => u.url)]

describe('pictures attached to a message are THE pictures that go on the slides', () => {
  it('E1 "use this picture on slide 2": the attached photo is put on slide 2; the stock photo the model would have searched for is not', async () => {
    const f = fake({ tasks: [{ family: 'picture', targets: [{ by: 'number', n: 2 }], values: { subject: 'Our story' } }] as never, attachments: [{ ref: 'A1', use: 'show' }] })
    const r = done(await runAssistant({ doc: deck(), ent: gold, instruction: 'use this picture on slide 2', activeSlideId: 's1', attached: [photo(1, 'Team meeting')] }, f.deps))
    expect(urls(r)).toEqual(['https://x.test/own-1.jpg'])
    expect(r.slideOps.uploads[0]?.slideId).toBe('s2')
    expect(r.compiled.images ?? []).toEqual([])
    expect(JSON.stringify(r.compiled)).not.toMatch(/add_photo|unsplash/i)
    expect(r.applied.join(' ')).toMatch(/your picture Team meeting on slide 2/)
  })
  it('E2 three photos + "use these images in the deck": all three placed, each on its own slide, no "at most 2" and no AI picture offered', async () => {
    const f = fake({ tasks: [{ family: 'picture', targets: [{ by: 'number', n: 1 }], values: { source: 'ai' } }] as never, attachments: [{ ref: 'A1', use: 'show' }, { ref: 'A2', use: 'show' }, { ref: 'A3', use: 'show' }] })
    const r = done(await runAssistant({ doc: deck(), ent: gold, instruction: 'use these images in the deck', activeSlideId: 's1', attached: [photo(1, 'Ovens'), photo(2, 'Bread'), photo(3, 'Counter')] }, f.deps))
    expect(urls(r).sort()).toEqual(['https://x.test/own-1.jpg', 'https://x.test/own-2.jpg', 'https://x.test/own-3.jpg'])
    const slides = [...r.slideOps.uploads, ...r.slideOps.swaps].map((x) => x.slideId)
    expect(new Set(slides).size).toBe(3)
    expect(r.notes.join(' ')).not.toMatch(/At most 2|generated picture/)
    expect(r.compiled.images ?? []).toEqual([])
  })
  it('a slide that already shows a picture gets it REPLACED by the attached one (not a second picture on top)', async () => {
    const f = fake({ tasks: [{ family: 'picture', targets: [{ by: 'number', n: 3 }], values: {} }] as never, attachments: [{ ref: 'A1', use: 'show' }] })
    const r = done(await runAssistant({ doc: deck(), ent: gold, instruction: 'put my photo on the breads slide', activeSlideId: 's3', attached: [photo(1, 'Sourdough')] }, f.deps))
    expect(r.slideOps.swaps).toHaveLength(1)
    expect(r.slideOps.swaps[0]).toMatchObject({ slideId: 's3', url: 'https://x.test/own-1.jpg' })
  })
  it('a photo the message says nothing about, and no picture task: it still goes on the slide on screen (a photo is attached to be seen)', async () => {
    const f = fake({ tasks: [] })
    const r = done(await runAssistant({ doc: deck(), ent: gold, instruction: 'here you go', activeSlideId: 's4', attached: [photo(1, 'Bakers at work')] }, f.deps))
    expect(r.slideOps.uploads[0]).toMatchObject({ slideId: 's4', url: 'https://x.test/own-1.jpg' })
  })
  it('a picture of a TABLE the message says nothing about is material, not a photo to show', async () => {
    const f = fake({ tasks: [] })
    const table: AttachmentItem = { ...photo(1, 'Sales table'), pictureKind: 'table' }
    const r = await runAssistant({ doc: deck(), ent: gold, instruction: 'thanks', activeSlideId: 's4', attached: [table] }, f.deps)
    expect(r.kind === 'done' ? urls(r) : []).toEqual([])
  })
  it('a PDF asked to be "shown" is refused in plain words (only a JPG or PNG can be shown)', async () => {
    const pdf: AttachmentItem = { id: 'd1', ref: 'A1', type: 'pdf', pictureKind: null, title: 'Report.pdf', url: null }
    const f = fake({ tasks: [{ family: 'picture', targets: [{ by: 'number', n: 2 }], values: {} }] as never, attachments: [{ ref: 'A1', use: 'show' }] })
    const r = await runAssistant({ doc: deck(), ent: gold, instruction: 'show this on slide 2', activeSlideId: 's2', attached: [pdf] }, f.deps)
    expect(JSON.stringify(r)).toMatch(/Report\.pdf cannot be shown on a slide: only a JPG or PNG picture can/)
  })
})

describe('"use the colours of this picture": the colours are READ from the picture', () => {
  const colours = async () => ({ primary: '#D69570', accent: '#1D5473', accentDerived: false, mode: 'light' as const })
  it('E3 the palette task takes the picture\'s colours, not the ones the model picked for the topic, and says where they came from', async () => {
    const f = fake({ tasks: [{ family: 'palette', targets: [], values: { primary: '#8B4513', accent: '#D2B48C', mode: 'light' } }] as never, attachments: [{ ref: 'A1', use: 'look' }] })
    const r = done(await runAssistant({ doc: deck(), ent: gold, instruction: 'use the colours of this image for the deck', activeSlideId: 's1', attached: [photo(1, 'Sunset rooftop')], pictureColors: colours }, f.deps))
    expect(JSON.stringify(r.compiled.theme?.colors)).not.toMatch(/8B4513/i)
    expect(r.notes.join(' ')).toMatch(/Took the colours from Sunset rooftop: #D69570 and #1D5473/)
    expect(urls(r)).toEqual([]) // its look was asked for, not the picture itself
  })
  it('the model aimed a brand "logo from my upload" at the picture although its LOOK was asked: it becomes the colour change, the picture is not made the logo', async () => {
    const f = fake({ tasks: [{ family: 'brand', targets: [], values: { logoFile: 'latest' } }] as never, attachments: [{ ref: 'A1', use: 'look' }] })
    const r = done(await runAssistant({ doc: deck(), ent: gold, instruction: 'use the theme from this picture', activeSlideId: 's1', attached: [photo(1, 'Sunset rooftop')], pictureColors: colours }, f.deps))
    expect(JSON.stringify(r.slideOps.brandThemes)).not.toContain('own-1.jpg')
    expect(r.notes.join(' ')).toMatch(/Took the colours from Sunset rooftop/)
  })
  it('a black-and-white picture: the colours stay, and that is said', async () => {
    const f = fake({ tasks: [], attachments: [{ ref: 'A1', use: 'look' }] })
    const r = await runAssistant({ doc: deck(), ent: gold, instruction: 'colours from this', activeSlideId: 's1', attached: [photo(1, 'Old photo')], pictureColors: async () => ({ primary: null, accent: null, accentDerived: false, mode: 'light' }) }, f.deps)
    expect(JSON.stringify(r)).toMatch(/Old photo has no colours to take \(it is black and white\)/)
  })
})

describe('an attached picture that IS the logo, and a file whose design is asked', () => {
  it('logo: the brand step uses THAT picture (not the newest upload)', async () => {
    const f = fake({ tasks: [], attachments: [{ ref: 'A1', use: 'logo' }] })
    const r = done(await runAssistant({ doc: deck(), ent: gold, instruction: 'this is our logo', activeSlideId: 's1', attached: [photo(1, 'Crumb logo')], uploads: [{ id: 'u9', url: 'https://x.test/newest.png', name: 'newest' }], logoBrand: async () => ({ ok: true as const, primary: '#AA3311', accent: null, aspect: 2 }) } as never, f.deps))
    expect(JSON.stringify(r.slideOps.brandThemes[0] ?? r.compiled.theme)).toContain('"src":"https://x.test/own-1.jpg"')
  })
  it('a PowerPoint\'s design asked from the chat: said plainly where it is done, nothing changed', async () => {
    const pptx: AttachmentItem = { id: 'f1', ref: 'A1', type: 'pptx', pictureKind: null, title: 'Brand deck.pptx', url: null }
    const f = fake({ tasks: [], attachments: [{ ref: 'A1', use: 'look' }] })
    const r = await runAssistant({ doc: deck(), ent: gold, instruction: 'use the design of this file', activeSlideId: 's1', attached: [pptx] }, f.deps)
    expect(JSON.stringify(r)).toMatch(/design of Brand deck\.pptx[\s\S]*Use its design too/)
  })
})

describe('the understanding prompt', () => {
  it('lists the attachments and the rule ONLY when something is attached (every other message keeps its short prompt)', () => {
    const s = buildState(deck(), { activeSlideId: 's1' })
    const plain = understandPrompt(s, 'make it blue')
    expect(plain.prompt).not.toMatch(/<attached>/)
    expect(plain.system).not.toMatch(/"attachments"/)
    const with1 = understandPrompt(s, 'use this', [], { attached: [photo(1, 'Bread | basket')] })
    expect(with1.prompt).toMatch(/<attached>\nA1 \| photo \| Bread basket\n<\/attached>/)
    expect(with1.system).toMatch(/"attachments": \[\{"ref":"A1"/)
  })
})

describe('round-2 fixes (found by the real-AI suite 154)', () => {
  it('E2: the model split "use these images" into three picture tasks (which asked for a confirm): they become ONE task placing all three, no question asked', async () => {
    const f = fake({ tasks: [2, 3, 4].map((n) => ({ family: 'picture', targets: [{ by: 'number', n }], values: {} })) as never, attachments: [{ ref: 'A1', use: 'show' }, { ref: 'A2', use: 'show' }, { ref: 'A3', use: 'show' }] })
    const r = done(await runAssistant({ doc: deck(), ent: gold, instruction: 'use these images in the deck', activeSlideId: 's1', attached: [photo(1, 'Ovens'), photo(2, 'Bread'), photo(3, 'Counter')] }, f.deps))
    expect(urls(r).sort()).toEqual(['https://x.test/own-1.jpg', 'https://x.test/own-2.jpg', 'https://x.test/own-3.jpg'])
    expect([...r.slideOps.uploads, ...r.slideOps.swaps].map((x) => x.slideId).sort()).toEqual(['s2', 's3', 's4'])
  })
  it('a pasted document or a Word file is only ever read: it is not listed for the model (the prompt of a source chat stays as it was)', () => {
    const s = buildState(deck(), { activeSlideId: 's1' })
    const text: AttachmentItem = { id: 't1', ref: 'A1', type: 'text', pictureKind: null, title: 'Zebrafish protocol', url: null }
    const p = understandPrompt(s, 'add content from my document', [], { attached: [text] })
    expect(p.prompt).not.toMatch(/<attached>/); expect(p.system).not.toMatch(/"attachments"/)
  })
})

/** "Copy a design from a picture" (docs/EDIT_WITH_AI_DESIGN_COPY_AND_SLIDE_MODE.md, part B): an attached picture of a slide, read into a plan (given here), the slides laid out by code */
describe('a picture of a slide attached to copy its DESIGN', () => {
  const pic: AttachmentItem = { id: 'ref1', ref: 'A1', type: 'image', pictureKind: 'slide', title: 'their-slide.png', url: 'https://x.test/their-slide.png' }
  const plan = { background: { kind: 'color' as const }, regions: [
    { role: 'title' as const, x: 0.06, y: 0.08, w: 0.88, h: 0.14, align: 'left' as const, size: 'l' as const, order: 0 },
    { role: 'bullets' as const, x: 0.06, y: 0.3, w: 0.44, h: 0.6, align: 'left' as const, size: 's' as const, order: 1 },
    { role: 'picture' as const, x: 0.56, y: 0.3, w: 0.38, h: 0.6, shape: 'rounded' as const, order: 2 },
  ] }
  const goldDesign = { features: { premiumTemplates: true, brandKit: true, referenceDesign: true } } as never
  const reader = () => { const calls: string[] = []; return { calls, readDesign: async (i: AttachmentItem) => { calls.push(i.id); return { plan, colours: { background: { from: '#F4EFE6' }, regions: {} } } } } }
  const words = (els: { type: string; paragraphs?: { runs: { text: string }[] }[] }[]) => els.filter((e) => e.type === 'text').flatMap((e) => e.paragraphs!.map((p) => p.runs.map((r) => r.text).join(''))).join('\n')

  it('"make slide 4 look like this": slide 4 is laid out like the picture with ALL its own words; the picture is not also placed as a photo; one read', async () => {
    const f = fake({ tasks: [{ family: 'copy_design', targets: [{ by: 'number', n: 4 }], values: {} }, { family: 'picture', targets: [{ by: 'number', n: 4 }], values: { attached: ['ref1'] } }] as never, attachments: [{ ref: 'A1', use: 'design' }] })
    const rd = reader()
    const r = done(await runAssistant({ doc: deck(), ent: goldDesign, instruction: 'make slide 4 look like this', activeSlideId: 's1', attached: [pic], readDesign: rd.readDesign }, f.deps))
    expect(rd.calls).toEqual(['ref1'])
    expect(r.slideOps.designCopies.map((g) => g.slideId)).toEqual(['s4'])
    const text = words(r.slideOps.designCopies[0]!.elements as never)
    for (const w of ['Our team', 'First point here', 'Second point here', 'Third point here']) expect(text).toContain(w)
    expect(r.slideOps.uploads).toEqual([])
    expect(r.applied.join(' ')).toMatch(/Laid out slide 4 like your picture, with its own words/)
  })
  it('the model said the picture is a design but planned no task: the slide on screen is laid out like it', async () => {
    const f = fake({ tasks: [] as never, attachments: [{ ref: 'A1', use: 'design' }] })
    const r = done(await runAssistant({ doc: deck(), ent: goldDesign, instruction: 'copy this design', activeSlideId: 's2', attached: [pic], readDesign: reader().readDesign }, f.deps))
    expect(r.slideOps.designCopies.map((g) => g.slideId)).toEqual(['s2'])
  })
  it('"make slide 3 look like this" planned as a layout change of slide 3 with no layout of its own: it is the copy, on slide 3 (not the slide on screen)', async () => {
    const f = fake({ tasks: [{ family: 'layout', targets: [{ by: 'number', n: 3 }], values: {} }] as never, attachments: [{ ref: 'A1', use: 'design' }] })
    const r = done(await runAssistant({ doc: deck(), ent: goldDesign, instruction: 'make slide 3 look like this', activeSlideId: 's1', attached: [pic], readDesign: reader().readDesign }, f.deps))
    expect(r.slideOps.designCopies.map((g) => g.slideId)).toEqual(['s3'])
  })
  it('a later message with nothing attached: "do the same for slide 4", planned as "like slide 3" where slide 3 was laid out like the picture, copies that picture again', async () => {
    const d = deck(); d.slides[2]!.manual = true; d.slides[2]!.designFrom = 'ref1'
    const f = fake({ tasks: [{ family: 'layout', targets: [{ by: 'number', n: 4 }], values: { like: 3 } }] as never })
    const rd = reader()
    const r = done(await runAssistant({ doc: d, ent: goldDesign, instruction: 'do the same for slide 4', activeSlideId: 's1', attached: [], designPictures: [pic], readDesign: rd.readDesign }, f.deps))
    expect(rd.calls).toEqual(['ref1'])
    expect(r.slideOps.designCopies.map((g) => [g.slideId, g.sourceId])).toEqual([['s4', 'ref1']])
    expect(r.applied.join(' ')).toMatch(/Laid out slide 4 like the picture you sent before/)
  })
  it('over the whole deck, the title slide is left alone and named (the picture shows a content slide)', async () => {
    const f = fake({ tasks: [{ family: 'copy_design', targets: [{ by: 'all' }], values: {} }] as never, attachments: [{ ref: 'A1', use: 'design' }] })
    const r = done(await runAssistant({ doc: deck(), ent: goldDesign, instruction: 'use this layout for all my slides', activeSlideId: 's1', attached: [pic], readDesign: reader().readDesign }, f.deps))
    expect(r.slideOps.designCopies.map((g) => g.slideId)).toEqual(['s2', 's3', 's4', 's5'])
    expect(r.notes.join(' ')).toMatch(/Slide 1 is a title slide and your picture shows a content slide/)
    // the price is the work done: 4 slides laid out = the AI edit + 3 further slides (5 slides were aimed at; the cover was left alone, not charged)
    expect(r.units).toBe(4)
  })
  it('"make slide 4 look like this" with a photo the model gave no use for: the photo is the design to copy, never put on the slide on screen', async () => {
    const f = fake({ tasks: [{ family: 'copy_design', targets: [{ by: 'number', n: 4 }], values: {} }] as never })
    const rd = reader()
    const r = done(await runAssistant({ doc: deck(), ent: goldDesign, instruction: 'make slide 4 look like this', activeSlideId: 's1', attached: [photo(1, 'Product shot')], readDesign: rd.readDesign }, f.deps))
    expect(rd.calls).toEqual(['p1'])
    expect(r.slideOps.uploads).toEqual([])
    expect(r.slideOps.designCopies.map((g) => g.slideId)).toEqual(['s4'])
  })
  it('a plan without the feature (Pro): refused with the upgrade, the picture is never read, nothing changes', async () => {
    const f = fake({ tasks: [{ family: 'copy_design', targets: [{ by: 'number', n: 2 }], values: {} }] as never, attachments: [{ ref: 'A1', use: 'design' }] })
    const rd = reader()
    const r = await runAssistant({ doc: deck(), ent: gold, instruction: 'make slide 2 look like this', activeSlideId: 's1', attached: [pic], readDesign: rd.readDesign }, f.deps)
    expect(rd.calls).toEqual([])
    expect(JSON.stringify(r)).toMatch(/Copying a design from a picture is on the Gold and Premium plans/)
    expect(r.kind === 'done' ? r.slideOps.designCopies : []).toEqual([])
  })
})
