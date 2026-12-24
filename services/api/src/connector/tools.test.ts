import { SAMPLES, at as words, DESIGNS } from '@prompttoppt/theme'
import { and, eq } from 'drizzle-orm'
import { strFromU8, unzipSync } from 'fflate'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db/index.ts'
import { creditLedger, aiUsageEvent, exportEvent, featureFlag, oauthConsent, presentation, presentationVersion } from '../db/schema.ts'
import { env } from '../env.ts'
import { invalidateFlags } from '../flags/flags.ts'
import { api, makeDeck, setPlan, signUp } from '../test-utils.ts'
import { downloadUrl } from './download.ts'
import { DECKS_READ, DECKS_WRITE } from './sign-in.ts'
import { appSlideSchema, toContent, type AppSlide } from './slides.ts'
import { answer, at, callTool, connect, makeApp, rpc, setFlag } from './test-app.ts'

const BOTH = `${DECKS_READ} ${DECKS_WRITE} offline_access`
async function person(plan: 'starter' | 'pro' = 'starter', scope = BOTH) {
  const u = await signUp('ct'); await setPlan(u.id, plan)
  const clientId = await makeApp()
  return { ...u, clientId, token: (await connect(u.cookie, clientId, scope)).tokens.access_token }
}
const SLIDES: AppSlide[] = [
  { layout: 'title', title: 'Warehouse safety', subtitle: 'Induction for new starters' },
  { layout: 'title-body', title: 'Before you begin', bullets: ['Wear your vest', 'Check the floor'], speakerNotes: 'Ask who has worked in a warehouse before.' },
  { layout: 'chart', title: 'Incidents by quarter', chartType: 'bar', labels: ['Q1', 'Q2'], series: [{ name: 'Incidents', values: [7, 3] }], takeaway: 'Fewer after the new layout' },
  { layout: 'thank-you', title: 'Work safely' },
]
const DECK = { title: 'Warehouse safety', about: 'warehouse safety training', category: 'education', slides: SLIDES }
const decksOf = (userId: string) => db.select().from(presentation).where(eq(presentation.userId, userId))
const docOf = async (id: string) => (await db.select().from(presentationVersion).where(eq(presentationVersion.presentationId, id)))[0]!.document

beforeEach(() => setFlag(true))
afterEach(async () => { await db.delete(featureFlag); invalidateFlags() })

describe('which tools an app sees', () => {
  it('every tool when allowed to change, each labelled honestly; only the reading ones otherwise', async () => {
    const tools = async (token: string) => (await answer(await rpc(token, 'tools/list'))).result.tools as { name: string; title: string; description: string; annotations: Record<string, boolean>; inputSchema: any }[]
    const all = await tools((await person()).token)
const kinds = Object.fromEntries(all.map((t) => [t.name, `${t.annotations['readOnlyHint'] ? 'reads' : t.annotations['destructiveHint'] ? 'replaces' : 'adds'}${t.annotations['openWorldHint'] ? ', public' : ''}`]))
    expect(kinds).toEqual({
      list_presentations: 'reads', get_presentation: 'reads', show_presentation: 'reads', find_designs: 'reads', list_brand_kits: 'reads', download_presentation: 'reads', draw_presentation: 'reads',
      create_presentation: 'adds', update_slides: 'replaces', change_design: 'replaces', copy_presentation: 'adds', share_presentation: 'adds, public', stop_sharing: 'replaces, public',
    })
    for (const t of all) { expect(t.title, t.name).toBeTruthy(); expect(t.name.length).toBeLessThanOrEqual(64); expect(t.description, t.name).not.toMatch(/upgrade|price|credits/i) }
    // the limits the app must keep to are in what it is told, not only in the refusal
    const create = JSON.stringify(all.find((t) => t.name === 'create_presentation')!.inputSchema)
    for (const x of ['"maxLength":90', '"split-image-text"'].map((k, i) => [k, i === 0] as const)) expect(create.includes(x[0]), x[0]).toBe(x[1])
    for (const ours of ['imageUrl', 'imageAttribution', '"icons"', '"sources"']) expect(create).not.toContain(ours)
    const reader = await person('starter', `${DECKS_READ} offline_access`)
    expect((await tools(reader.token)).every((t) => t.annotations['readOnlyHint'])).toBe(true)
    expect((await callTool(reader.token, 'create_presentation', DECK)).refused).toBeTruthy()
    expect(await decksOf(reader.id)).toHaveLength(0)
  })
})

describe('create_presentation', () => {
  it('makes a designed deck that opens in the editor, with no credits and no AI call', async () => {
    const u = await person()
    const { out, refused } = await callTool(u.token, 'create_presentation', DECK)
    expect(refused).toBeNull()
    expect(out).toMatchObject({ title: 'Warehouse safety', slides: 4, url: `${env.EDITOR_URL}/edit/${out.id}` })
    const got = await (await api(u.cookie, 'GET', `/presentations/${out.id}`)).json() as any
    const doc = got.data.document
    expect(doc.slides.map((s: any) => s.layoutId)).toEqual(['title', 'title-body', 'chart', 'thank-you'])
    expect(doc.slides[1].speakerNotes).toContain('Ask who')
    expect(doc.slides[2].content.series[0].values).toEqual([7, 3])
    expect(doc.slides.every((s: any) => s.elements.length > 0 && s.validation.status !== 'failed')).toBe(true)
    expect(await db.select().from(aiUsageEvent).where(eq(aiUsageEvent.userId, u.id))).toHaveLength(0)
    expect((await db.select().from(creditLedger).where(eq(creditLedger.userId, u.id))).filter((x) => x.delta < 0)).toHaveLength(0)
  })
  it('the same call again (a lost answer) is the same deck, also at the same moment; a deleted one is made anew', async () => {
    const u = await person()
    const both = await Promise.all([callTool(u.token, 'create_presentation', DECK), callTool(u.token, 'create_presentation', DECK)])
    const first = both.find((x) => x.out)!.out.id
    expect((await callTool(u.token, 'create_presentation', DECK)).out.id).toBe(first)
    expect(await decksOf(u.id)).toHaveLength(1)
    await db.update(presentation).set({ deletedAt: new Date() }).where(eq(presentation.id, first))
    const again = await callTool(u.token, 'create_presentation', DECK)
    expect(again.out.id).not.toBe(first)
  })
  it('says which slide is wrong, counting from one, and saves nothing; the corrected call works', async () => {
    const u = await person()
    const long = await callTool(u.token, 'create_presentation', { ...DECK, slides: [SLIDES[0], { layout: 'title-body', title: 'x'.repeat(120), bullets: ['ok', 'y'.repeat(300)] }] })
    expect(long.refused).toContain('Slide 2, title')
    expect(long.refused).toContain('Slide 2, bullets 2')
    const chart = await callTool(u.token, 'create_presentation', { ...DECK, slides: [SLIDES[0], { ...SLIDES[2], labels: ['Q1', 'Q2', 'Q3'] }, { layout: 'table', title: 'T', header: ['a', 'b'], rows: [['1', '2'], ['1']] }] })
    expect(chart.refused).toContain('Slide 2: "Incidents" has 2 values for 3 labels')
    expect(chart.refused).toContain('Slide 3: row 2 has 1 cells')
    const sneaky = await callTool(u.token, 'create_presentation', { ...DECK, slides: [{ layout: 'picture', title: 'T', bullets: ['a'], picture: 'cat', imageUrl: 'https://evil.example/x.png' }] })
    expect(sneaky.refused).toContain('imageUrl')
    expect((await callTool(u.token, 'create_presentation', { ...DECK, designId: 'nope' })).refused).toContain('find_designs')
    expect(await decksOf(u.id)).toHaveLength(0)
    expect((await callTool(u.token, 'create_presentation', DECK)).out.slides).toBe(4)
  })
  it('keeps the plan\'s limits, and says so without offering anything', async () => {
    const u = await person()
    const many = await callTool(u.token, 'create_presentation', { ...DECK, slides: Array.from({ length: 60 }, () => SLIDES[1]) })
    expect(many.refused).toMatch(/allows up to \d+ slides/)
    const premium = await callTool(u.token, 'create_presentation', { ...DECK, designId: DESIGNS.find((d) => d.premium)!.id })
    expect(premium.refused).toContain('not part of')
    for (const r of [many.refused, premium.refused]) expect(r).not.toMatch(/upgrade|\bPro\b|Gold|₹|\$/i)
    expect(await decksOf(u.id)).toHaveLength(0)
  })
  it('a character no database or PowerPoint file can hold is dropped, and the deck is made', async () => {
    const u = await person()
    const { out } = await callTool(u.token, 'create_presentation', { ...DECK, title: 'a\u0000b' })
    expect(out.title).toBe('ab')
  })
  it('every layout, filled to its limits, fits in light and dark designs', async () => {
    const u = await person('pro')
    const full: AppSlide[] = [
      { layout: 'title', title: words(90), subtitle: words(160) }, { layout: 'agenda', title: words(60), items: Array.from({ length: 8 }, () => ({ label: words(60), detail: words(90) })) },
      { layout: 'section-divider', title: words(80), subtitle: words(140) }, { layout: 'title-body', title: words(90), bullets: Array.from({ length: 6 }, () => words(180)) },
      { layout: 'picture', title: words(90), bullets: Array.from({ length: 5 }, () => words(180)), picture: 'warehouse worker' },
      ...(['comparison', 'process', 'timeline', 'table', 'chart', 'metrics', 'big-number', 'quote', 'team', 'thank-you'] as const).map((l) => { const { sources: _s, icons: _i, ...c } = SAMPLES.find((x) => x.layout === l)!; return c as AppSlide }),
    ]
    expect(new Set(full.map((s) => s.layout)).size).toBe(appSlideSchema.options.length)
    for (const mode of ['light', 'dark']) {
      const { out: found } = await callTool(u.token, 'find_designs', { about: 'business report', category: 'reports', mode, limit: 1 })
      const { out, refused } = await callTool(u.token, 'create_presentation', { ...DECK, title: mode, designId: found.designs[0].id, slides: full })
      expect(refused).toBeNull()
      expect((await docOf(out.id)).slides).toHaveLength(full.length)
    }
  })
  it('a picture slide carries the search words, never an address', () => {
    expect(toContent({ layout: 'picture', title: 'T', bullets: ['a'], picture: 'solar roof' })).toMatchObject({ layout: 'split-image-text', imagePrompt: 'solar roof', imageAlt: 'solar roof' })
  })
})

describe('reading', () => {
  it('get_presentation reads your own deck and nobody else\'s', async () => {
    const u = await person(); const other = await signUp('co')
    const mine = await makeDeck(u.id, 3), theirs = await makeDeck(other.id, 3)
    const { out } = await callTool(u.token, 'get_presentation', { presentationId: mine.id })
    expect(out.slides).toHaveLength(3)
    expect(out.slides[1].text).toContain('Alpha | Beta | Gamma')
    for (const name of ['get_presentation', 'download_presentation']) expect((await callTool(u.token, name, { presentationId: theirs.id })).refused).toContain('no presentation with that id')
  })
  it('find_designs returns what the plan may use, the fitting ones first', async () => {
    const free = await person(), pro = await person('pro')
    const get = async (t: string, a: object) => (await callTool(t, 'find_designs', a)).out.designs as { id: string; mode: string; category: string }[]
    const premium = new Set(DESIGNS.filter((d) => d.premium).map((d) => d.id))
    expect((await get(free.token, { about: 'board report', category: 'reports', limit: 20 })).some((d) => premium.has(d.id))).toBe(false)
    expect((await get(pro.token, { about: 'board report', category: 'reports', limit: 20 })).some((d) => premium.has(d.id))).toBe(true)
    expect((await get(pro.token, { about: 'investors', mode: 'dark', category: 'pitch' })).every((d) => d.mode === 'dark' && d.category === 'pitch')).toBe(true)
    // a rare word decides, a common one ("clean", "new") does not; without a telling word, different subjects get different designs
    const first = async (about: string) => (await get(pro.token, { about, category: 'education', limit: 1 }))[0]!.id
    expect(await first('clean new lesson with a chalkboard feel')).toContain('chalk')
    expect(new Set(await Promise.all(['photosynthesis', 'french verbs', 'algebra', 'volcanoes', 'poetry'].map(first))).size).toBeGreaterThan(2)
  })
})

describe('download_presentation', () => {
  const open = (url: string) => at(url.slice(env.API_URL.length))
  it('gives a paid plan a link that downloads the real file, once connected, for a short time', async () => {
    const u = await person('pro'); const deck = await makeDeck(u.id, 3)
    const { out } = await callTool(u.token, 'download_presentation', { presentationId: deck.id })
    const r = await open(out.downloadUrl)
    expect([r.status, r.headers.get('cache-control')]).toEqual([200, 'no-store'])
    expect(r.headers.get('content-disposition')).toContain('Test-deck.pptx')
    const files = unzipSync(new Uint8Array(await r.arrayBuffer()))
    expect(Object.keys(files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f))).toHaveLength(3)
    expect(strFromU8(files['ppt/slides/slide2.xml']!)).toContain('Alpha')
    expect(await db.select().from(exportEvent).where(and(eq(exportEvent.userId, u.id), eq(exportEvent.status, 'success')))).toHaveLength(1)
    // changed by one letter, for another deck, or too old: refused
    const other = await makeDeck((await signUp('cz')).id)
    expect((await open(out.downloadUrl.slice(0, -2) + (out.downloadUrl.endsWith('AA') ? 'BB' : 'AA'))).status).toBe(410)
    expect((await open(downloadUrl(deck.id, u.clientId, Date.now() - 16 * 60_000).url)).status).toBe(410)
    expect((await open(downloadUrl(other.id, u.clientId).url)).status).toBe(410) // (that deck's owner never connected this app)
    expect((await at('/connector/files/nonsense')).status).toBe(410)
    // disconnecting stops links already given out
    await db.delete(oauthConsent).where(eq(oauthConsent.userId, u.id))
    expect((await open(out.downloadUrl)).status).toBe(410)
  })
  it('a plan without PowerPoint is told so with no offer, and a link made before the plan ended does not work', async () => {
    const u = await person('pro'); const deck = await makeDeck(u.id, 3)
    const { out } = await callTool(u.token, 'download_presentation', { presentationId: deck.id })
    await setPlan(u.id, 'starter')
    const { refused } = await callTool(u.token, 'download_presentation', { presentationId: deck.id })
    expect(refused).toContain('not part of')
    expect(refused).not.toMatch(/upgrade|\bPro\b/i)
    expect((await open(out.downloadUrl)).status).toBe(403)
  })
  it('does not exist while the feature is off', async () => {
    const u = await person('pro'); const deck = await makeDeck(u.id)
    const { url } = downloadUrl(deck.id, u.clientId)
    await setFlag(false)
    expect((await open(url)).status).toBe(404)
  })
})
