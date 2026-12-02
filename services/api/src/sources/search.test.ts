import { describe, expect, it } from 'vitest'
import { db } from '../db/index.ts'
import { sourceChunk, sourceDocument } from '../db/schema.ts'
import { searchChunks, searchPassages, searchWords } from './search.ts'
import { signUp } from '../test-utils.ts'

describe('retrieval from large sources (full-text search over every piece)', () => {
  it('the words of a request: short and filler words are dropped, figures and names are kept', () => {
    expect(searchWords('please add the chart of Zorvex revenue 4,200 from the FY2025 report')).toEqual(['zorvex', 'revenue', '200', 'fy2025', 'report'])
  })
  it('finds the piece deep in a long source that the loaded text would never reach; only the person\'s own sources are searched; what is already loaded is not repeated', async () => {
    const u = await signUp('srch1'); const other = await signUp('srch2')
    await db.insert(sourceDocument).values([{ id: 'srchSrc00000001', userId: u.id, type: 'pdf', title: 'Big report', status: 'ready', tablesVersion: 1 }, { id: 'srchSrc00000002', userId: other.id, type: 'pdf', title: 'Theirs', status: 'ready', tablesVersion: 1 }])
    const filler = (k: number) => `Page ${k} discusses general market conditions, customers and operations in some detail without any special figure.`
    await db.insert(sourceChunk).values([
      ...Array.from({ length: 80 }, (_, k) => ({ id: `srchC${k}`, sourceId: 'srchSrc00000001', ordinal: k, locator: `p. ${k + 1}`, text: k === 71 ? 'The Zorvex electric bicycle division sold 4,200 units in 2025 and earned a margin of 18.5%.' : filler(k + 1) })),
      { id: 'srchCx', sourceId: 'srchSrc00000002', ordinal: 0, locator: 'p. 1', text: 'Zorvex secret units 9,999 belonging to someone else.' },
    ])
    const hits = await searchChunks(u.id, ['srchSrc00000001', 'srchSrc00000002'], 'chart the Zorvex units sold in 2025', 5)
    expect(hits.map((h) => h.locator)).toEqual(['p. 72']) // (the other person's source is never searched; the filler pages share no word with the request)
    expect(hits[0]!.text).toContain('4,200 units')
    const titles = new Map([['srchSrc00000001', 'Big report']])
    const found = await searchPassages(u.id, ['srchSrc00000001'], 'Zorvex units sold in 2025', titles, new Set(['srchSrc00000001']), [])
    expect(found).toHaveLength(1)
    expect(found[0]).toMatchObject({ origin: 'source', sourceId: 'srchSrc00000001', where: 'Big report — p. 72', attached: true })
    expect(await searchPassages(u.id, ['srchSrc00000001'], 'Zorvex units sold in 2025', titles, new Set(), found)).toEqual([]) // already among the passages
    // a piece inside a longer loaded passage (several pieces joined) is not offered a second time
    const joined = [{ ...found[0]!, id: 'x', text: `Earlier text. ${found[0]!.text} Later text.` }]
    expect(await searchPassages(u.id, ['srchSrc00000001'], 'Zorvex units sold in 2025', titles, new Set(), joined)).toEqual([])
    expect(await searchChunks(u.id, ['srchSrc00000001'], 'the and for', 5)).toEqual([]) // nothing to search for
  })
})
