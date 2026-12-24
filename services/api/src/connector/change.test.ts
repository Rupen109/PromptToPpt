import { produce } from 'immer'
import { asc, eq } from 'drizzle-orm'
import { addDesignedSlide } from '@prompttoppt/deck-edit'
import { DESIGNS } from '@prompttoppt/theme'
import type { Presentation, SlideContent } from '@prompttoppt/validation'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db/index.ts'
import { aiUsageEvent, creditLedger, featureFlag, presentation, presentationVersion } from '../db/schema.ts'
import { changeSlides } from '../decks/change.ts'
import { ownLatest } from '../decks/read.ts'
import { saveDeck } from '../decks/save.ts'
import { invalidateFlags } from '../flags/flags.ts'
import { api, setPlan, signUp } from '../test-utils.ts'
import { DECKS_READ, DECKS_WRITE } from './sign-in.ts'
import { callTool, connect, makeApp, setFlag } from './test-app.ts'

const SLIDES = [
  { layout: 'title', title: 'Warehouse safety', subtitle: 'Induction' },
  { layout: 'title-body', title: 'Before you begin', bullets: ['Wear your vest', 'Check the floor'], speakerNotes: 'Ask who has done this before.' },
  { layout: 'chart', title: 'Incidents', chartType: 'bar', labels: ['Q1', 'Q2'], series: [{ name: 'Incidents', values: [7, 3] }], takeaway: 'Fewer' },
  { layout: 'thank-you', title: 'Work safely' },
]
const bullets = (title: string) => ({ layout: 'title-body', title, bullets: ['One thing', 'Another thing'] })
const versions = (id: string) => db.select().from(presentationVersion).where(eq(presentationVersion.presentationId, id)).orderBy(asc(presentationVersion.version))

/** Someone with a four-slide deck made through the connector, and the calls an app makes on it. */
async function withDeck(plan: 'starter' | 'pro' = 'starter') {
  const u = await signUp('ch'); await setPlan(u.id, plan)
  const token = (await connect(u.cookie, await makeApp(), `${DECKS_READ} ${DECKS_WRITE} offline_access`)).tokens.access_token
  const { out: made } = await callTool(token, 'create_presentation', { title: 'Safety', about: 'warehouse safety', category: 'education', slides: SLIDES })
  const id = made.id as string
  const read = async () => (await callTool(token, 'get_presentation', { presentationId: id })).out as { revision: number; title: string; slides: { slide: number; id: string; text: string; locked?: true; arrangedByHand?: true; picture?: string }[] }
  const doc = async () => ((await ownLatest(id, u.id)) as { doc: Presentation }).doc
  const update = async (changes: object[], extra: object = {}) => callTool(token, 'update_slides', { presentationId: id, revision: (await read()).revision, changes, ...extra })
  /** the person's own edit in the editor */
  const edit = async (fn: (d: Presentation) => void) => { const now = (await ownLatest(id, u.id)) as { doc: Presentation; revision: number }; return saveDeck({ deckId: id, ownerId: u.id, actorId: u.id, doc: produce(now.doc, fn as never), baseRevision: now.revision, by: 'user' }) }
  return { ...u, token, deckId: id, read, doc, update, edit }
}

beforeEach(() => setFlag(true))
afterEach(async () => { await db.delete(featureFlag); invalidateFlags() })

describe('update_slides', () => {
  it('rewrites, adds, moves and removes in one go; every other slide stays exactly as it was; no credits, no AI', async () => {
    const u = await withDeck(); const [cover, start, chart, end] = (await u.read()).slides.map((s) => s.id) as [string, string, string, string]
    const was = await u.doc()
    const { out, refused } = await u.update([
      { do: 'rewrite', slideId: start, slide: { layout: 'process', title: 'Three checks', steps: [{ label: 'Vest', detail: 'Put it on' }, { label: 'Floor', detail: 'Look for spills' }, { label: 'Exit', detail: 'Know the way out' }] } },
      { do: 'add', after: chart, slide: bullets('First new') }, { do: 'add', after: chart, slide: bullets('Second new') },
      { do: 'move', slideId: chart, after: cover },
      { do: 'remove', slideId: end },
    ], { title: 'Safety 2027' })
    expect(refused).toBeNull()
    const now = await u.doc()
    expect(now.slides.map((s) => (s.content as { title: string }).title)).toEqual(['Warehouse safety', 'Incidents', 'Three checks', 'First new', 'Second new'])
    expect(now.title).toBe('Safety 2027')
    expect(now.slides[0]).toEqual(was.slides[0])
    expect(now.slides[1]).toEqual(was.slides[2])
    expect([now.slides[2]!.id, now.slides[2]!.layoutId, now.slides[2]!.speakerNotes]).toEqual([start, 'process', 'Ask who has done this before.'])
    expect(out).toMatchObject({ title: 'Safety 2027', slides: 5, revision: (await u.read()).revision })
    expect(out.added).toEqual([{ id: now.slides[3]!.id, slide: 4 }, { id: now.slides[4]!.id, slide: 5 }])
    expect(await db.select().from(aiUsageEvent).where(eq(aiUsageEvent.userId, u.id))).toHaveLength(0)
    expect((await db.select().from(creditLedger).where(eq(creditLedger.userId, u.id))).filter((x) => x.delta < 0)).toHaveLength(0)
  })
  it('each change is a version of its own that the person can go back from, also right after their own edit', async () => {
    const u = await withDeck(); const ids = (await u.read()).slides.map((s) => s.id)
    await u.edit((d) => { d.title = 'My own title' })
    await u.update([{ do: 'remove', slideId: ids[1] }])
    await u.update([{ do: 'remove', slideId: ids[2] }])
    await u.edit((d) => { d.title = 'After' })
    const all = await versions(u.deckId)
    expect(all.map((v) => [v.createdBy, v.document.slides.length])).toEqual([['generation', 4], ['user', 4], ['app', 3], ['app', 2], ['user', 2]])
    const back = await api(u.cookie, 'POST', `/presentations/${u.deckId}/versions/2/restore`, { baseRevision: (await u.read()).revision })
    expect(back.status).toBe(200)
    expect([(await u.doc()).title, (await u.doc()).slides.length]).toEqual(['My own title', 4])
  })
  it('a deck changed since it was read is left alone, and the app is told to read it again', async () => {
    const u = await withDeck(); const { revision, slides } = await u.read()
    await u.edit((d) => { d.title = 'Mine' })
    const { refused } = await callTool(u.token, 'update_slides', { presentationId: u.deckId, revision, changes: [{ do: 'remove', slideId: slides[1]!.id }] })
    expect(refused).toContain('get_presentation')
    expect([(await u.doc()).title, (await u.doc()).slides.length]).toEqual(['Mine', 4])
  })
  it('the same call again (a lost answer) changes nothing twice', async () => {
    const u = await withDeck(); const { revision } = await u.read()
    const call = { presentationId: u.deckId, revision, changes: [{ do: 'add', after: null, slide: bullets('New') }] }
    const first = await callTool(u.token, 'update_slides', call), again = await callTool(u.token, 'update_slides', call)
    expect(again.out).toEqual(first.out)
    expect((await u.doc()).slides).toHaveLength(5)
  })
  it('names each change that cannot be done, and then does none of them', async () => {
    const u = await withDeck(); const [cover, start, chart, end] = (await u.read()).slides.map((s) => s.id) as [string, string, string, string]
    await u.edit((d) => { d.slides[1]!.locked = true })
    expect((await u.read()).slides[1]).toMatchObject({ locked: true })
    const { refused } = await u.update([
      { do: 'rewrite', slideId: start, slide: bullets('x') }, { do: 'remove', slideId: start }, { do: 'remove', slideId: 'nope' }, { do: 'remove', slideId: end }, { do: 'add', after: end, slide: bullets('y') },
      { do: 'move', slideId: cover, after: cover }, { do: 'rewrite', slideId: chart, slide: { ...SLIDES[2], labels: ['Q1', 'Q2', 'Q3'] } },
    ])
    for (const x of ['Change 1: the person locked', 'Change 2: This slide is locked', 'Change 3: there is no slide', 'Change 5: there is no slide', 'Change 6', 'Change 7: "Incidents" has 2 values for 3']) expect(refused).toContain(x)
    expect(refused).not.toContain('Change 4')
    const all = await u.update([cover, chart, end].map((slideId) => ({ do: 'remove', slideId })))
    expect(all.refused).toBeNull() // (the locked one is left)
    expect((await u.update([{ do: 'remove', slideId: start }])).refused).toContain('locked')
    await u.edit((d) => { d.slides[0]!.locked = false })
    expect((await u.update([{ do: 'remove', slideId: start }])).refused).toContain('at least one slide')
  })
  it('a slide arranged by hand is marked, and its rewrite is reported', async () => {
    const u = await withDeck()
    await u.edit((d) => { d.slides[1]!.manual = true })
    const s = (await u.read()).slides[1]!
    expect(s.arrangedByHand).toBe(true)
    const { out } = await u.update([{ do: 'rewrite', slideId: s.id, slide: bullets('Neat') }])
    expect(out.notes.join()).toContain('Slide 2: the person had arranged this slide by hand')
    expect((await u.read()).slides[1]!.arrangedByHand).toBeUndefined()
  })
  it('keeps the plan\'s slide limit, and does not touch anyone else\'s deck', async () => {
    const u = await withDeck(), other = await withDeck()
    const many = await u.update(Array.from({ length: 60 }, (_, i) => ({ do: 'add', after: null, slide: bullets(`n${i}`) })))
    expect(many.refused).toMatch(/allows up to \d+ slides/)
    expect(many.refused).not.toMatch(/upgrade|\bPro\b/i)
    const theirs = (await db.select().from(presentation).where(eq(presentation.id, other.deckId)))[0]!
    for (const [name, rest] of [['update_slides', { changes: [{ do: 'add', after: null, slide: bullets('x') }] }], ['change_design', { designId: DESIGNS[0]!.id }]] as const) {
      expect((await callTool(u.token, name, { presentationId: theirs.id, revision: theirs.revision, ...rest })).refused).toContain('no presentation with that id')
    }
    expect((await versions(theirs.id))).toHaveLength(1)
  })
  it('a photo stays when only the words change; a new one is looked for when asked, and its credit goes with it', async () => {
    const u = await withDeck()
    const PHOTO = { source: 'Unsplash: A. Person', license: 'Unsplash License', url: 'https://unsplash.com/photos/x' }
    const split = { layout: 'split-image-text', title: 'Lifting', bullets: ['Bend your knees'], imagePrompt: 'worker lifting box', imageAlt: 'A worker', imageUrl: 'https://images.unsplash.com/photo-1', imageAttribution: PHOTO, speakerNotes: '', sources: [] } as unknown as SlideContent
    await u.edit((d) => addDesignedSlide(d as never, 1, split, 'photo'))
    expect((await u.read()).slides[1]).toMatchObject({ id: 'photo', picture: 'A worker' })
    await u.update([{ do: 'rewrite', slideId: 'photo', slide: { layout: 'picture', title: 'Lifting safely', bullets: ['Bend your knees', 'Keep it close'] } }])
    expect((await u.doc()).slides[1]!.content).toMatchObject({ title: 'Lifting safely', imageUrl: 'https://images.unsplash.com/photo-1', imageAttribution: PHOTO })
    // asked for another photo, but the libraries have none that fits: the old one stays, and that is said
    const now = (await ownLatest(u.deckId, u.id)) as { doc: Presentation; revision: number }
    const none = { fetch: (async () => new Response('{}')) as unknown as typeof fetch, config: { webUrl: 'http://localhost:3100', stockLimits: { total: 0, perUser: 0 } } }
    const r = await changeSlides({ id: now.doc.id, userId: u.id, ...now }, [{ do: 'rewrite', slideId: 'photo', content: { ...split, imagePrompt: 'zzqx nothing' } as SlideContent }], { pictures: none })
    expect(r!.notes.join()).toContain('it keeps the one it had')
    expect((await u.doc()).slides[1]!.content).toMatchObject({ imageUrl: 'https://images.unsplash.com/photo-1', imageAttribution: PHOTO })
  })
  it('a deck still being written is not changed', async () => {
    const u = await withDeck(); const [first] = (await u.read()).slides
    await u.edit((d) => { d.slides[2]!.writing = { title: 'Soon' } })
    expect((await u.update([{ do: 'remove', slideId: first!.id }])).refused).toContain('still being written')
  })
})

describe('change_design', () => {
  const free = DESIGNS.filter((d) => !d.premium)
  it('every word stays, the look is the new design\'s, in one version', async () => {
    const u = await withDeck(); const was = await u.doc()
    const target = free.find((d) => d.id !== was.theme.templateId && d.look.mode !== DESIGNS.find((x) => x.id === was.theme.templateId)!.look.mode)!
    const { out, refused } = await callTool(u.token, 'change_design', { presentationId: u.deckId, revision: (await u.read()).revision, designId: target.id })
    expect(refused).toBeNull()
    expect(out).toMatchObject({ design: target.name, slides: 4 })
    const now = await u.doc()
    expect(now.theme.templateId).toBe(target.id)
    expect(now.slides.map((s) => s.content)).toEqual(was.slides.map((s) => s.content))
    expect(now.slides.map((s) => s.id)).toEqual(was.slides.map((s) => s.id))
    expect((await versions(u.deckId)).map((v) => v.createdBy)).toEqual(['generation', 'app'])
  })
  it('a design outside the plan or one that does not exist is refused, without an offer', async () => {
    const u = await withDeck(); const { revision } = await u.read()
    const ask = (designId: string) => callTool(u.token, 'change_design', { presentationId: u.deckId, revision, designId })
    const premium = await ask(DESIGNS.find((d) => d.premium)!.id)
    expect(premium.refused).toContain('not part of')
    expect(premium.refused).not.toMatch(/upgrade|\bPro\b|Gold|₹|\$/i)
    expect((await ask('nope')).refused).toContain('find_designs')
    expect(await versions(u.deckId)).toHaveLength(1)
  })
})
