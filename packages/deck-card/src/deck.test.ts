import { describe, expect, it } from 'vitest'
import { buildCard } from '../build.mjs'
import { deckOf, readDeck, slideWidth, type Deck } from './deck'

const part = (revision: number, ids: string[], nextSlide?: number) => ({ structuredContent: { id: 'd', title: 'T', url: 'u', revision, slideCount: 4, aspectRatio: '16:9', theme: {}, watermark: false, slides: ids.map((id) => ({ id })), ...(nextSlide ? { nextSlide } : {}) } })
const reader = (answers: object[]) => { const asked: unknown[] = []; return { asked, call: async (_: string, a: Record<string, unknown>) => { asked.push(a['fromSlide']); return answers.shift() as never } } }

describe('reading a deck for the card', () => {
  it('shows each part as it comes and asks for the next one', async () => {
    const seen: string[][] = [], r = reader([part(1, ['a', 'b'], 3), part(1, ['c', 'd'])])
    await readDeck(r.call, 'd', (d: Deck) => seen.push(d.slides.map((s) => s.id)), () => true)
    expect(seen).toEqual([['a', 'b'], ['a', 'b', 'c', 'd']])
    expect(r.asked).toEqual([1, 3])
  })
  it('starts again when the deck was saved in between, so two versions are never mixed', async () => {
    let last: string[] = []
    const r = reader([part(1, ['a'], 2), part(2, ['X'], 3), part(2, ['a2', 'b2'], 3), part(2, ['c2'])])
    await readDeck(r.call, 'd', (d) => { last = d.slides.map((s) => s.id) }, () => true)
    expect(last).toEqual(['a2', 'b2', 'c2'])
  })
  it('a refusal is a problem, and an answer nobody waits for is dropped', async () => {
    await expect(readDeck(reader([{ isError: true }]).call, 'd', () => undefined, () => true)).rejects.toThrow()
    await readDeck(reader([part(1, ['a'])]).call, 'd', () => { throw new Error('shown') }, () => false)
  })
  it('knows which answers have a presentation', () => {
    expect(deckOf({ structuredContent: { id: 'x' } })).toBe('x')
    expect(deckOf({ isError: true, structuredContent: { id: 'x' } })).toBeNull()
    expect(deckOf({})).toBeNull()
  })
  it('a slide is as wide as the card, and an upright one is not taller than the chat shows', () => {
    expect(slideWidth({ width: 700 }, { width: 1280, height: 720 })).toBe(700)
    expect(slideWidth({ width: 700, height: 500 }, { width: 720, height: 1280 })).toBe(281)
  })
})

it('the page is one file: no script, style or picture from an address, and a size a chat loads at once', async () => {
  const page = await buildCard()
  expect(page.match(/<\/script/g)).toHaveLength(1) // (the code itself holds the text "<script>": only a closing one would end it early)
  expect(page).not.toContain('<!--')
  expect(page.slice(0, page.indexOf('<script>'))).not.toMatch(/<link|src=|href=/)
  expect(page.length).toBeLessThan(800_000)
}, 30_000)
