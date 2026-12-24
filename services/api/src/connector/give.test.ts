import { eq } from 'drizzle-orm'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createKit } from '../brand/kits.ts'
import { getEntitlements } from '../billing/entitlements.ts'
import { db } from '../db/index.ts'
import { featureFlag, shareLink } from '../db/schema.ts'
import { ownLatest } from '../decks/read.ts'
import { invalidateFlags } from '../flags/flags.ts'
import { api, setPlan, signUp } from '../test-utils.ts'
import { CARD_URI } from './card.ts'
import { DECKS_READ, DECKS_WRITE } from './sign-in.ts'
import { answer, callTool, connect, makeApp, rpc, setFlag } from './test-app.ts'

const bullets = (title: string, n = 2, long = '') => ({ layout: 'title-body', title, bullets: Array.from({ length: n }, (_, i) => `Point ${i + 1}${long}`) })
const DECK = { title: 'Harbour plan 2027', about: 'harbour planning', category: 'strategy', slides: [{ layout: 'title', title: 'Harbour plan' }, bullets('Where we are'), bullets('Where we go'), { layout: 'thank-you', title: 'Thank you' }] }

async function person(plan: 'starter' | 'pro' | 'gold' = 'starter') {
  const u = await signUp('gv'); await setPlan(u.id, plan)
  const { tokens } = await connect(u.cookie, await makeApp(), `${DECKS_READ} ${DECKS_WRITE} offline_access`)
  const call = (name: string, args: object = {}) => callTool(tokens.access_token, name, args)
  return { ...u, token: tokens.access_token, call }
}
const withDeck = async (plan: 'starter' | 'pro' | 'gold' = 'starter') => { const p = await person(plan); return { ...p, deckId: (await p.call('create_presentation', DECK)).out.id as string } }
const publicView = async (url: string) => (await api('', 'GET', `/public/share/${url.split('/s/')[1]}`)).status

beforeEach(() => setFlag(true))
afterEach(async () => { await db.delete(featureFlag); invalidateFlags() })

describe('finding and reading', () => {
  it('finds a deck by words of its title, page by page, and % is only a character', async () => {
    const p = await withDeck()
    await p.call('create_presentation', { ...DECK, title: 'Budget 2027' })
    const titles = async (args: object) => { const { out } = await p.call('list_presentations', args); return [out.presentations.map((x: any) => x.title), out.total, out.nextPage] }
    expect(await titles({ search: 'plan harbour' })).toEqual([['Harbour plan 2027'], 1, undefined])
    expect(await titles({ search: '%' })).toEqual([[], 0, undefined])
    expect(await titles({ limit: 1 })).toEqual([['Budget 2027'], 2, 2])
    expect(await titles({ limit: 1, page: 2 })).toEqual([['Harbour plan 2027'], 2, undefined])
  })
  it('a long deck comes in parts that join up without a gap', async () => {
    const p = await person('gold')
    const notes = 'What to say here. '.repeat(80)
    const { out: made, refused } = await p.call('create_presentation', { ...DECK, slides: Array.from({ length: 25 }, (_, i) => ({ ...bullets(`Slide ${i + 1}`, 6, " with a few more words on this line"), speakerNotes: notes })) })
    expect(refused).toBeNull()
    const got: number[] = []
    let from: number | undefined = 1, parts = 0
    while (from) { const { out }: { out: any } = await p.call('get_presentation', { presentationId: made.id, fromSlide: from }); expect(JSON.stringify(out).length).toBeLessThan(60_000); expect(out.slideCount).toBe(25); got.push(...out.slides.map((s: any) => s.slide)); from = out.nextSlide; parts++ }
    expect(parts).toBeGreaterThan(1)
    expect(got).toEqual(Array.from({ length: 25 }, (_, i) => i + 1))
    // the notes come whole: an app that rewrites a slide would otherwise lose the end of them
    expect((await p.call('get_presentation', { presentationId: made.id })).out.slides[0].text).toContain(notes.trim())
  })
})

describe('the preview card', () => {
  it('the tools that make or show a deck name the card, the card is one page with a closed list of addresses, and only the card draws', async () => {
    const p = await withDeck()
    const tools = (await answer(await rpc(p.token, 'tools/list'))).result.tools as any[]
    expect(tools.filter((t) => t._meta?.ui?.resourceUri === CARD_URI).map((t) => t.name).sort()).toEqual(['change_design', 'create_presentation', 'show_presentation', 'update_slides'])
    expect(tools.filter((t) => String(t._meta?.ui?.visibility) === 'app').map((t) => t.name)).toEqual(['draw_presentation'])
    const { result } = await answer(await rpc(p.token, 'resources/read', { uri: CARD_URI }))
    const [page] = result.contents
    expect(page.mimeType).toBe('text/html;profile=mcp-app')
    expect(page.text).toMatch(/^<!DOCTYPE html>/)
    for (const from of page._meta.ui.csp.resourceDomains) expect(from).toMatch(/^https?:\/\/[^/*]+$/)
    expect(page._meta.ui.csp.connectDomains).toBeUndefined()
  }, 30_000)
  it('draws the saved slides without the words only we work with, and nobody else\'s', async () => {
    const p = await withDeck(), other = await person()
    const { out } = await p.call('draw_presentation', { presentationId: p.deckId })
    expect([out.slideCount, out.slides.length, out.watermark]).toEqual([4, 4, (await getEntitlements(p.id)).features.watermark])
    expect(out.slides[0].elements.length).toBeGreaterThan(0)
    for (const s of out.slides) for (const k of ['content', 'speakerNotes', 'sources', 'validation']) expect(s).not.toHaveProperty(k)
    expect((await other.call('draw_presentation', { presentationId: p.deckId })).refused).toMatch(/no presentation with that id/)
    expect((await other.call('show_presentation', { presentationId: p.deckId })).refused).toMatch(/no presentation with that id/)
  })
})

describe('brand kits', () => {
  it('a new deck and an existing one take the person\'s own colours, fonts and logo', async () => {
    const p = await person('gold')
    const kit = await createKit(p.id, await getEntitlements(p.id), { name: 'Northwind', primary: '#7a1fa2', accent: '#ff8f00', headingFont: 'Poppins', bodyFont: 'Lato' })
    const { out: list } = await p.call('list_brand_kits')
    expect(list.brandKits).toMatchObject([{ id: kit.id, name: 'Northwind', headingFont: 'Poppins', logo: false }])
    const { out: made } = await p.call('create_presentation', { ...DECK, brandKitId: kit.id })
    const theme = async (id: string) => ((await ownLatest(id, p.id)) as { doc: any }).doc.theme
    expect((await theme(made.id)).fonts).toMatchObject({ heading: 'Poppins', body: 'Lato' })
    const { out: plain } = await p.call('create_presentation', { ...DECK, title: 'Plain' })
    expect((await theme(plain.id)).fonts.heading === 'Poppins' && (await theme(plain.id)).fonts.body === 'Lato').toBe(false)
    const { revision } = (await p.call('get_presentation', { presentationId: plain.id })).out
    const { out: changed, refused } = await p.call('change_design', { presentationId: plain.id, revision, brandKitId: kit.id })
    expect(refused).toBeNull()
    expect(changed.slides).toBe(4)
    expect((await theme(plain.id)).fonts).toMatchObject({ heading: 'Poppins', body: 'Lato' })
  })
  it('someone else\'s kit is not there; without the plan it is refused plainly, with no offer', async () => {
    const p = await person('gold'), q = await person('gold'), s = await person()
    const kit = await createKit(q.id, await getEntitlements(q.id), { name: 'Theirs', primary: '#112233', accent: '#445566' })
    expect((await p.call('create_presentation', { ...DECK, brandKitId: kit.id })).refused).toMatch(/no brand kit/)
    const { refused } = await s.call('create_presentation', { ...DECK, brandKitId: kit.id })
    expect(refused).toMatch(/not part of this person's SlidesDone plan/)
    expect(refused).not.toMatch(/upgrade|gold|premium|price/i)
    expect((await s.call('list_brand_kits')).out).toMatchObject({ brandKits: [], note: expect.stringMatching(/not part of/) })
  })
  it('a change of design names something to change to', async () => {
    const p = await withDeck()
    expect((await p.call('change_design', { presentationId: p.deckId, revision: 1 })).refused).toMatch(/designId, a brandKitId/)
  })
})

describe('a new title', () => {
  it('needs no slide change, and an empty change is refused', async () => {
    const p = await withDeck()
    const { out } = await p.call('update_slides', { presentationId: p.deckId, revision: 1, title: 'Harbour 2028' })
    expect([out.title, out.slides]).toEqual(['Harbour 2028', 4])
    expect((await p.call('update_slides', { presentationId: p.deckId, revision: out.revision })).refused).toMatch(/at least one change/)
  })
})

describe('copying', () => {
  it('makes a new deck, once for one request, and leaves the original alone', async () => {
    const p = await withDeck()
    const [a, b] = [await p.call('copy_presentation', { presentationId: p.deckId }), await p.call('copy_presentation', { presentationId: p.deckId })]
    expect([a.out.title, a.out.slides, a.out.id === p.deckId, a.out.id === b.out.id]).toEqual(['Copy of Harbour plan 2027', 4, false, true])
    expect((await p.call('list_presentations')).out.total).toBe(2)
    expect((await (await person()).call('copy_presentation', { presentationId: p.deckId })).refused).toMatch(/no presentation/)
  })
})

describe('sharing', () => {
  it('makes one public link, the same one again, and turning it off closes it at once', async () => {
    const p = await withDeck('pro')
    const { out: one } = await p.call('share_presentation', { presentationId: p.deckId })
    const { out: two } = await p.call('share_presentation', { presentationId: p.deckId })
    expect(two.shareUrl).toBe(one.shareUrl)
    expect(one).toMatchObject({ expiresAt: null, needsPassword: false })
    expect(await publicView(one.shareUrl)).toBe(200)
    expect((await p.call('stop_sharing', { presentationId: p.deckId })).out.wasShared).toBe(true)
    expect(await publicView(one.shareUrl)).toBe(404)
    expect((await p.call('stop_sharing', { presentationId: p.deckId })).out.wasShared).toBe(false)
    expect((await p.call('share_presentation', { presentationId: p.deckId })).out.shareUrl).not.toBe(one.shareUrl)
  })
  it('a plan without share links is refused without an offer; an end date can be set later; a link that is over is not handed out', async () => {
    const s = await withDeck()
    const { refused } = await s.call('share_presentation', { presentationId: s.deckId })
    expect(refused).toMatch(/Sharing with a link is not part of this person's SlidesDone plan/)
    expect(refused).not.toMatch(/upgrade|gold|premium/i)
    expect(await db.select().from(shareLink).where(eq(shareLink.presentationId, s.deckId))).toHaveLength(0)
    const p = await withDeck('pro')
    await p.call('share_presentation', { presentationId: p.deckId })
    const { out } = await p.call('share_presentation', { presentationId: p.deckId, expiresInDays: 7 })
    expect(Math.round((Date.parse(out.expiresAt) - Date.now()) / 86_400_000)).toBe(7)
    await db.update(shareLink).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(shareLink.presentationId, p.deckId))
    expect((await p.call('share_presentation', { presentationId: p.deckId })).refused).toMatch(/time is over/)
  })
  it('nobody else\'s deck can be shared or closed', async () => {
    const p = await withDeck('pro'), other = await person('pro')
    for (const t of ['share_presentation', 'stop_sharing']) expect((await other.call(t, { presentationId: p.deckId })).refused).toMatch(/no presentation/)
  })
})

describe('PDF', () => {
  it('is a link into the editor that makes it, under the same plan rule as PowerPoint', async () => {
    const p = await withDeck('pro'), s = await withDeck()
    const { out } = await p.call('download_presentation', { presentationId: p.deckId, format: 'pdf' })
    expect(out.downloadUrl).toMatch(new RegExp(`/edit/${p.deckId}\\?open=pdf$`))
    expect((await s.call('download_presentation', { presentationId: s.deckId, format: 'pdf' })).refused).toMatch(/not part of/)
  })
})
