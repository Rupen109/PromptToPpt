import { describe, expect, it } from 'vitest'
import { BULLET_MAX, runSourceText, splitVerbatim } from './capabilities/source-text.ts'

const norm = (s: string) => s.replace(/\s+/g, ' ').trim()
let n = 0
const ctxOf = (pieces: { sourceId: string; title: string; locator: string; text: string }[], over: Record<string, unknown> = {}) => ({
  virtual: { sources: [{ id: 's1', type: 'pdf', title: 'Report' }, { id: 's2', type: 'pdf', title: 'Other' }], slides: [{ id: 'a', layoutId: 'blank', locked: false, elements: [] }] }, state: { focus: { current: 'a' } },
  newId: () => `n${++n}`, resolveAnchor: () => ({ ok: true, ids: ['a'] }), sourcePieces: async (q: { page?: number; sourceId?: string }) => pieces.filter((p) => !q.sourceId || p.sourceId === q.sourceId), ...over,
}) as never

describe('the exact words of a source', () => {
  it('bullets rebuild the text exactly: a sentence per bullet; a sentence longer than a bullet continues at a word boundary; nothing added, nothing dropped', () => {
    const text = 'Revenue grew 18.5% to $12.45 million. Operating profit was $2.30 million!\nIs that all? ' + 'word '.repeat(70).trim() + '.'
    const bullets = splitVerbatim(text)
    expect(bullets.every((b) => b.length <= BULLET_MAX)).toBe(true)
    expect(bullets.slice(0, 3)).toEqual(['Revenue grew 18.5% to $12.45 million.', 'Operating profit was $2.30 million!', 'Is that all?'])
    expect(norm(bullets.join(' '))).toBe(norm(text)) // (numbers, signs and units untouched)
    expect(norm(splitVerbatim('x'.repeat(400)).join(''))).toBe('x'.repeat(400)) // (a word longer than a bullet is cut where it stands)
  })
  it('the page of one source becomes slides that name the page and cite the source; the words are the source\'s own', async () => {
    const step = await runSourceText(ctxOf([{ sourceId: 's1', title: 'Report', locator: 'p. 12', text: 'The board approved the plan. Borrowing is capped at 250 crore.' }]), { page: 12 })
    expect(step.ops).toHaveLength(1)
    const c = (step.ops[0] as { content: { title: string; bullets: string[]; sources: unknown[] } }).content
    expect(c.title).toBe('Page 12: Report'); expect(c.bullets).toEqual(['The board approved the plan.', 'Borrowing is capped at 250 crore.']); expect(c.sources).toEqual([{ sourceId: 's1', locator: 'p. 12' }])
    expect(step.traced![0]).toContain('250 crore') // (the figure check sees the source's own text)
  })
  it('the same page in two sources: asked which (a structured answer for each), never mixed; no text: said', async () => {
    const two = await runSourceText(ctxOf([{ sourceId: 's1', title: 'Report', locator: 'p. 3', text: 'First.' }, { sourceId: 's2', title: 'Other', locator: 'p. 3', text: 'Second.' }]), { page: 3 })
    expect(two.ops).toEqual([]); expect(two.ask!.text).toMatch(/Page 3 is in more than one source: "Report" and "Other"/)
    expect(two.ask!.options[1]!.confirm).toMatchObject({ kind: 'proceed', tasks: [{ family: 'source_text', values: { page: 3, sourceId: 's2' } }] })
    const none = await runSourceText(ctxOf([]), { page: 9 })
    expect(none.refused![0]).toMatch(/found no text for page 9/)
    expect((await runSourceText(ctxOf([]), {})).refused![0]).toMatch(/which page, slide or section/)
  })
  it('a long page is added in parts of 5 slides with a button for the rest (the continuation follows what was added)', async () => {
    const text = Array.from({ length: 40 }, (_, i) => `Sentence number ${i + 1} of a very long page.`).join(' ')
    const first = await runSourceText(ctxOf([{ sourceId: 's1', title: 'Report', locator: 'p. 7', text }]), { page: 7 })
    expect(first.ops).toHaveLength(5)
    expect(first.continuation).toMatchObject({ total: 40, done: 30, remaining: 10, label: 'Add the rest of p. 7' })
    const rest = await runSourceText(ctxOf([{ sourceId: 's1', title: 'Report', locator: 'p. 7', text }]), first.continuation!.task.values as never)
    expect(rest.ops).toHaveLength(2); expect(rest.continuation).toBeUndefined()
    const bullets = [...first.ops, ...rest.ops].flatMap((o) => (o as { content: { bullets: string[] } }).content.bullets)
    expect(norm(bullets.join(' '))).toBe(norm(text)) // every sentence, once, in order
  })
  it('the plan\'s slide limit holds for text too', async () => {
    const c = ctxOf([{ sourceId: 's1', title: 'Report', locator: 'p. 7', text: Array.from({ length: 40 }, (_, i) => `Sentence number ${i + 1} of a very long page.`).join(' ') }]) as any
    c.virtual.slides = Array.from({ length: 14 }, (_, i) => ({ id: `s${i}`, layoutId: 'blank', locked: false, elements: [] })); c.maxSlides = 15
    expect((await runSourceText(c, { page: 7 })).ops).toHaveLength(1)
    c.virtual.slides.push({ id: 'z', layoutId: 'blank', locked: false, elements: [] })
    expect((await runSourceText(c, { page: 7 })).refused![0]).toMatch(/plan allows up to 15 slides/)
  })
})
