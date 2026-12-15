import { eq } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { describe, expect, it } from 'vitest'
import { db } from '../db/index.ts'
import { assistantMemory, generationJob, presentation } from '../db/schema.ts'
import { api, json, makeDeck, rid, setPlan, signUp } from '../test-utils.ts'
import { loadMemory } from '../assistant/memory/store.ts'

/**
 * What Edit with AI remembers, through the REAL routes (docs/ASSISTANT_MEMORY.md; the mock model's read step proposes "remember that …" and "forget everything").
 * Each person's notes are their own; the answer says what it remembered; clearing the chat keeps memory; deleting the deck removes its notes.
 */
const assist = async (cookie: string, deckId: string, instruction: string) => json(await api(cookie, 'POST', `/presentations/${deckId}/ai-assist`, { instruction, requestId: `req-${rid()}-${rid()}` }))
const panel = async (cookie: string, deckId: string) => (await json(await api(cookie, 'GET', `/assistant-memory/deck/${deckId}`))).data
async function setup(tag: string) {
  const u = await signUp(tag); await setPlan(u.id, 'pro')
  const { id } = await makeDeck(u.id, 3)
  await api(u.cookie, 'GET', '/me/entitlements')
  return { u, id }
}

describe('the assistant remembers what the person says, and says so', () => {
  it('"remember that …" is kept for this deck, the answer says it, and the next request sees it', async () => {
    const { u, id } = await setup('mem1')
    const r = await assist(u.cookie, id, 'remember that the audience is CFOs')
    expect(r.data.notes.join(' ')).toMatch(/I'll remember for this deck: the audience is CFOs\./)
    expect(r.data.reply).not.toMatch(/^Hi!/)
    const p = await panel(u.cookie, id)
    expect(p.deck.map((n: { text: string }) => n.text)).toEqual(['the audience is CFOs'])
    expect(p.personal).toEqual([])
    const m = await loadMemory(u.id, id)
    expect(m.notes.map((n) => n.text)).toEqual(['the audience is CFOs'])
  })
  it('"… in all my decks" is personal: used in another deck of the same person; off = not used and not saved', async () => {
    const { u, id } = await setup('mem2')
    await assist(u.cookie, id, 'remember that we are a bakery in Pune in all my decks')
    const other = await makeDeck(u.id, 3)
    expect((await panel(u.cookie, other.id)).personal.map((n: { text: string }) => n.text)).toEqual(['we are a bakery in Pune'])
    expect((await api(u.cookie, 'PUT', '/assistant-memory/settings', { personal: false })).status).toBe(200)
    expect((await loadMemory(u.id, other.id)).notes).toEqual([])
    const r = await assist(u.cookie, other.id, 'remember that we sell cakes in all my decks')
    expect(r.data.notes.join(' ')).toMatch(/I'll remember for this deck: we sell cakes/) // (personal is off: kept for this deck only)
  })
  it('"forget everything" takes the notes back, and says so', async () => {
    const { u, id } = await setup('mem3')
    await assist(u.cookie, id, 'remember that the audience is teachers')
    const r = await assist(u.cookie, id, 'forget everything')
    expect(r.data.notes.join(' ')).toMatch(/Forgotten: the audience is teachers\./)
    expect((await panel(u.cookie, id)).deck).toEqual([])
  })
  it('the deck\'s brief comes from the prompt it was made from', async () => {
    const { u, id } = await setup('mem4')
    await db.insert(generationJob).values({ id: nanoid(), userId: u.id, presentationId: id, prompt: 'A seed pitch for our bakery app', options: { analysis: { audience: 'investors', tone: 'confident', facts: ['20 bakeries signed'] } }, idempotencyKey: rid(), status: 'completed' })
    expect((await panel(u.cookie, id)).brief).toMatchObject({ prompt: 'A seed pitch for our bakery app', audience: 'investors', tone: 'confident', facts: ['20 bakeries signed'] })
  })
})

describe('the Memory panel', () => {
  it('a note can be edited and deleted by its owner only; another person gets "not found"', async () => {
    const { u, id } = await setup('mem5')
    await assist(u.cookie, id, 'remember that the audience is CFOs')
    const n = (await panel(u.cookie, id)).deck[0]
    const stranger = await signUp('mem5x')
    expect((await api(stranger.cookie, 'GET', `/assistant-memory/deck/${id}`)).status).toBe(404)
    expect((await api(stranger.cookie, 'PATCH', `/assistant-memory/notes/${n.id}`, { text: 'hacked' })).status).toBe(404)
    expect((await api(stranger.cookie, 'DELETE', `/assistant-memory/notes/${n.id}`)).status).toBe(404)
    expect((await api(u.cookie, 'PATCH', `/assistant-memory/notes/${n.id}`, { text: 'the audience is the board' })).status).toBe(200)
    expect((await panel(u.cookie, id)).deck[0]).toMatchObject({ text: 'the audience is the board' })
    expect((await api(u.cookie, 'DELETE', `/assistant-memory/notes/${n.id}`)).status).toBe(200)
    expect((await panel(u.cookie, id)).deck).toEqual([])
  })
  it('clearing the chat keeps memory; "Forget all" clears it; deleting the deck removes its notes', async () => {
    const { u, id } = await setup('mem6')
    await assist(u.cookie, id, 'remember that the audience is CFOs')
    expect((await api(u.cookie, 'DELETE', `/presentations/${id}/chat`)).status).toBe(200)
    expect((await panel(u.cookie, id)).deck).toHaveLength(1)
    expect((await api(u.cookie, 'DELETE', `/assistant-memory/deck/${id}`)).status).toBe(200)
    expect((await panel(u.cookie, id)).deck).toEqual([])
    await assist(u.cookie, id, 'remember that the audience is CFOs')
    await db.delete(presentation).where(eq(presentation.id, id))
    expect(await db.select().from(assistantMemory).where(eq(assistantMemory.presentationId, id))).toEqual([])
  })
})
