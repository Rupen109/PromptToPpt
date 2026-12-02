import { describe, expect, it } from 'vitest'
import { and, eq } from 'drizzle-orm'
import { db } from '../db/index.ts'
import { presentationVersion, sourceChunk, sourceDocument, sourceTable } from '../db/schema.ts'
import { canSentence, missingPagesOf } from './registry.ts'
import { api, json, makeDeck, signUp } from '../test-utils.ts'

describe('the deck\'s source registry (GET /presentations/:id/sources)', () => {
  it('lists every cited source with its status, what can be taken from it and what was made from it; another person\'s or a deleted source is "missing", never described', async () => {
    const owner = await signUp('reg1'); const other = await signUp('reg2')
    const { id, doc } = await makeDeck(owner.id, 3)
    await db.insert(sourceDocument).values([
      { id: 'regSrcXlsx1', userId: owner.id, type: 'xlsx', title: 'Sales.xlsx', status: 'ready', tablesVersion: 1 },
      { id: 'regSrcPdf001', userId: owner.id, type: 'pdf', title: 'Report.pdf', status: 'ready', tablesVersion: 1, pagesTotal: 4, pagesRead: 2 },
      { id: 'regSrcFail01', userId: owner.id, type: 'pdf', title: 'Broken.pdf', status: 'failed', error: 'no text', tablesVersion: 1 },
      { id: 'regSrcOther1', userId: other.id, type: 'xlsx', title: 'Private.xlsx', status: 'ready', tablesVersion: 1 },
    ])
    await db.insert(sourceChunk).values([{ id: 'regC1', sourceId: 'regSrcXlsx1', ordinal: 0, locator: 'Sheet1', text: 'a' }, { id: 'regC2', sourceId: 'regSrcPdf001', ordinal: 0, locator: 'p. 1', text: 'b' }, { id: 'regC3', sourceId: 'regSrcPdf001', ordinal: 1, locator: 'p. 2', text: 'c' }])
    const cols = [{ name: 'A', kind: 'text' as const }, { name: 'B', kind: 'number' as const }]
    await db.insert(sourceTable).values([
      { id: 'regT1', sourceId: 'regSrcXlsx1', ordinal: 0, locator: 'Sheet1', title: 'T1', header: ['A', 'B'], rows: [['x', '1']], columns: cols, origin: 'file' },
      { id: 'regT2', sourceId: 'regSrcXlsx1', ordinal: 1, locator: 'slide 4 (chart)', title: 'T2', header: ['A', 'B'], rows: [['x', '1']], columns: cols, origin: 'file' },
    ])
    const sources = ['regSrcXlsx1', 'regSrcPdf001', 'regSrcFail01', 'regSrcOther1', 'regSrcGone01'].map((s, i) => ({ id: s, type: i < 1 ? 'xlsx' : 'pdf', title: `S${i}` }))
    const saved = { ...doc, sources, datasets: [{ id: 'ds1', title: 'x', columns: cols, rows: [['x', 1]], origin: 'sources', sources: [{ sourceId: 'regSrcXlsx1', locator: 'Sheet1' }] }], slides: doc.slides.map((s, i) => (i === 1 ? { ...s, elements: [...s.elements, { id: 'chartx', type: 'chart', datasetId: 'ds1' }] } : s)) }
    await db.update(presentationVersion).set({ document: saved as never }).where(and(eq(presentationVersion.presentationId, id), eq(presentationVersion.version, 1)))
    const res = await json(await api(owner.cookie, 'GET', `/presentations/${id}/sources`))
    const by = Object.fromEntries(res.data.map((s: any) => [s.id, s]))
    expect(by['regSrcXlsx1']).toMatchObject({ status: 'ready', kind: 'file', title: 'Sales.xlsx', parts: 1, tables: 2, charts: 1, usedOn: [2] })
    expect(by['regSrcXlsx1'].can).toBe('1 table and 1 chart found, 1 part of text')
    expect(by['regSrcPdf001']).toMatchObject({ status: 'partial', parts: 2, tables: 0, missingPages: [3, 4] })
    expect(by['regSrcPdf001'].can).toMatch(/no tables of figures were found.*No text was found on pages 3, 4 \(scans or pictures\): read them as pictures/)
    expect(by['regSrcFail01']).toMatchObject({ status: 'failed', error: 'no text' })
    expect(by['regSrcOther1']).toMatchObject({ status: 'missing', title: 'S3' }) // (the deck's own title for it, never the other person's)
    expect(JSON.stringify(res)).not.toMatch(/Private\.xlsx/)
    expect(by['regSrcGone01'].status).toBe('missing')
    // a stranger learns nothing
    expect((await api(other.cookie, 'GET', `/presentations/${id}/sources`)).status).toBe(404)
  })
  it('the sentences', () => {
    expect(canSentence('xlsx', 3, 0, 3)).toBe('3 tables found, 3 parts of text')
    expect(canSentence('image', 0, 0, 1)).toMatch(/no table found/)
  })
  it('pages still unread: no text kept and no picture reading; unpaged files have none', () => {
    expect(missingPagesOf(5, ['p. 1', 'p. 2', 'p. 2', 'p. 5', 'section'], ['p. 4 (chart picture)', 'table 1'])).toEqual([3])
    expect(missingPagesOf(null, [], [])).toEqual([])
    expect(missingPagesOf(3, [], [])).toEqual([1, 2, 3])
  })
})
