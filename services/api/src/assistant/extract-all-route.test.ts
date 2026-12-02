import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { db } from '../db/index.ts'
import { sourceChunk, sourceDocument, sourceTable } from '../db/schema.ts'
import { api, json, makeDeck, rid, setPlan, signUp } from '../test-utils.ts'

/** "Add every chart and table of a source" through the real route: part by part, the deck saved in between (the deck is the progress), a repeated click adds nothing twice. No model is called. */
const CAN_DRAW = ['title', 'title-body', 'chart', 'table', 'data', 'metrics', 'big-number']
const ask = async (cookie: string, deckId: string, instruction: string, extra: object = {}) => {
  const res = await api(cookie, 'POST', `/presentations/${deckId}/ai-assist`, { instruction, requestId: `req-${rid()}-${rid()}`, canDraw: CAN_DRAW, ...extra })
  return { status: res.status, body: await json(res) }
}
const TASK = { family: 'visual', targets: [], values: { make: ['table'], all: true, from: 'sources', sourceId: 'srcAllRoute1' } }
const PART2 = { confirm: { kind: 'proceed', tasks: [TASK], later: [] } }

describe('POST /ai-assist: every table of a source, in parts', () => {
  it('part 1 adds five tables with the button; the saved deck is the progress, so part 2 adds the rest and a third click adds nothing', async () => {
    const u = await signUp('xall'); await setPlan(u.id, 'pro')
    const { id, doc } = await makeDeck(u.id, 3)
    await db.insert(sourceDocument).values({ id: 'srcAllRoute1', userId: u.id, type: 'xlsx', title: 'Report.xlsx', status: 'ready', tablesVersion: 1 })
    await db.insert(sourceChunk).values({ id: 'srcAllRoute1c1', sourceId: 'srcAllRoute1', ordinal: 0, locator: 'Sheet1', text: 'Item | Amount' })
    await db.insert(sourceTable).values(Array.from({ length: 8 }, (_, k) => ({ id: `srcAllRoute1t${k}`, sourceId: 'srcAllRoute1', ordinal: k, locator: `Sheet${k + 1}`, title: `Table ${k + 1}`, header: ['Item', 'Amount (₹ crore)'], rows: [['A', '10'], ['B', '20.5'], ['C', '30']], columns: [{ name: 'Item', kind: 'text' as const }, { name: 'Amount (₹ crore)', kind: 'number' as const, unit: '₹ crore' }], origin: 'file' })))
    const withSource = { ...doc, sources: [{ id: 'srcAllRoute1', type: 'xlsx', title: 'Report.xlsx' }] }
    expect((await api(u.cookie, 'PUT', `/presentations/${id}`, { baseRevision: 1, document: withSource })).status).toBe(200)

    const first = await ask(u.cookie, id, 'Add all the tables from "Report.xlsx"', { activeSlideId: doc.slides[0]!.id, ...PART2 })
    expect(first.status).toBe(200)
    expect(first.body.data.additions).toHaveLength(5)
    expect(first.body.data.datasets).toHaveLength(5)
    expect(first.body.data.continuation).toMatchObject({ part: 1, parts: 2, total: 8, done: 5, remaining: 3, tables: 5, label: 'Part 2 – Add more tables' })
    expect(first.body.data.continuation.confirm.tasks[0].values).toMatchObject({ all: true, sourceId: 'srcAllRoute1' })
    // exact: every cell as the source has it
    expect(first.body.data.additions[0].content.table.rows).toEqual([['A', '10'], ['B', '20.5'], ['C', '30']])

    // the client applies the answer and the deck is saved: here, the datasets that cite the tables
    const saved = { ...withSource, datasets: first.body.data.datasets }
    expect((await api(u.cookie, 'PUT', `/presentations/${id}`, { baseRevision: 2, document: saved })).status).toBe(200)
    const second = await ask(u.cookie, id, 'Continue with part 2', { activeSlideId: doc.slides[0]!.id, ...PART2 })
    expect(second.body.data.additions).toHaveLength(3)
    expect(second.body.data.continuation).toMatchObject({ finished: true, remaining: 0, done: 8, total: 8 })
    expect(second.body.data.notes.join(' ')).toMatch(/8 of 8 are in the deck: that is all of them/)

    const savedAll = { ...saved, datasets: [...first.body.data.datasets, ...second.body.data.datasets] }
    expect((await api(u.cookie, 'PUT', `/presentations/${id}`, { baseRevision: 3, document: savedAll })).status).toBe(200)
    const third = await ask(u.cookie, id, 'Continue with part 3', { activeSlideId: doc.slides[0]!.id, ...PART2 })
    expect(third.body.data.additions).toEqual([])
    expect((third.body.data.already ?? []).join(' ')).toMatch(/already in this deck/)
    expect(await db.select().from(sourceTable).where(eq(sourceTable.sourceId, 'srcAllRoute1'))).toHaveLength(8) // the source's own records are never changed
  })

  it('another person\'s source is not reachable: the tables of a source you do not own are never read', async () => {
    const owner = await signUp('xallowner'); const thief = await signUp('xallthief'); await setPlan(thief.id, 'pro')
    await db.insert(sourceDocument).values({ id: 'srcAllRoute2', userId: owner.id, type: 'xlsx', title: 'Secret.xlsx', status: 'ready', tablesVersion: 1 })
    await db.insert(sourceTable).values({ id: 'srcAllRoute2t0', sourceId: 'srcAllRoute2', ordinal: 0, locator: 'Sheet1', title: 'Secret', header: ['Item', 'Amount'], rows: [['A', '1'], ['B', '2']], columns: [{ name: 'Item', kind: 'text' as const }, { name: 'Amount', kind: 'number' as const }], origin: 'file' })
    const { id, doc } = await makeDeck(thief.id, 3)
    const r = await ask(thief.cookie, id, 'add all the tables', { activeSlideId: doc.slides[0]!.id, sourceIds: ['srcAllRoute2'], confirm: { kind: 'proceed', tasks: [{ ...TASK, values: { ...TASK.values, sourceId: 'srcAllRoute2' } }], later: [] } })
    expect(r.body.data.additions ?? []).toEqual([])
    expect(JSON.stringify(r.body)).not.toMatch(/Secret/)
  })
})
