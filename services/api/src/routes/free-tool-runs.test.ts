import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { FREE_TOOL_IDS } from '@prompttoppt/validation/free-tool-runs'
import { app } from '../app.ts'
import { db } from '../db/index.ts'
import { freeToolRun, user } from '../db/schema.ts'
import { freeToolUse } from '../admin/free-tool-runs.ts'
import { api, json, origin, signUp } from '../test-utils.ts'

const count = (body: unknown) => app.request('/api/v1/free-tools/runs', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify(body) })
const rows = (tool: string) => db.select().from(freeToolRun).where(eq(freeToolRun.tool, tool))

describe('free tool run counter (2026-12-21)', () => {
  it('counts a run and a use per tool and day, adding to the same row, and stores nothing about the visitor', async () => {
    await db.delete(freeToolRun)
    for (const step of ['run', 'run', 'run', 'use']) expect((await count({ tool: 'pdf-to-ppt', step })).status).toBe(200)
    expect((await count({ tool: 'merge-pdf', step: 'run' })).status).toBe(200)
    const r = await rows('pdf-to-ppt')
    expect(r).toHaveLength(2)
    expect(Object.fromEntries(r.map((x) => [x.step, x.n]))).toEqual({ run: 3, use: 1 })
    expect(r[0]!.day).toBe(new Date().toISOString().slice(0, 10))
    // the table has no column that could hold a person, a file or text
    expect(Object.keys(r[0]!).sort()).toEqual(['day', 'n', 'step', 'tool'])
  })

  it('writes nothing for a tool or step that is not on the list', async () => {
    for (const body of [{ tool: 'made-up-tool', step: 'run' }, { tool: 'pdf-to-ppt', step: 'delete' }, { tool: 'pdf-to-ppt' }, {}, { tool: '../x', step: 'run' }]) expect((await count(body)).status).toBe(400)
    expect((await rows('made-up-tool')).length).toBe(0)
  })

  it('every tool on the list can be counted', async () => {
    for (const tool of FREE_TOOL_IDS) expect((await count({ tool, step: 'run' })).status).toBe(200)
  })

  it('the owner section lists every tool (0 when unused), busiest first, and only an admin can read it', async () => {
    await db.delete(freeToolRun)
    await count({ tool: 'sitemap-generator', step: 'run' })
    for (let i = 0; i < 3; i++) await count({ tool: 'pdf-to-ppt', step: 'run' })
    await count({ tool: 'pdf-to-ppt', step: 'use' })
    const d = await freeToolUse({})
    expect(d.byTool).toHaveLength(FREE_TOOL_IDS.length)
    expect(d.byTool.slice(0, 2).map((t) => t.tool)).toEqual(['pdf-to-ppt', 'sitemap-generator'])
    expect(d.byTool[0]).toEqual({ tool: 'pdf-to-ppt', run: 3, use: 1 })
    expect(d.byTool.find((t) => t.tool === 'merge-pdf')).toEqual({ tool: 'merge-pdf', run: 0, use: 0 })
    expect(d.totals).toEqual({ run: 4, use: 1 })
    expect(d.byDay).toEqual([{ day: new Date().toISOString().slice(0, 10), run: 4, use: 1 }])

    const plain = await signUp('ftr')
    expect((await api(plain.cookie, 'GET', '/admin/free-tools')).status).toBe(403)
    expect((await app.request('/api/v1/admin/free-tools')).status).toBe(401)
    const admin = await signUp('ftradm')
    await db.update(user).set({ role: 'admin' }).where(eq(user.id, admin.id))
    const r = await api(admin.cookie, 'GET', '/admin/free-tools')
    expect(r.status).toBe(200)
    expect((await json(r)).data.totals).toEqual({ run: 4, use: 1 })
  })
})
