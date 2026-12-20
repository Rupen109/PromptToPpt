import { and, gte, lte, sql } from 'drizzle-orm'
import { db } from '../db/index.ts'
import { freeToolRun } from '../db/schema.ts'
import { FREE_TOOL_IDS } from '@prompttoppt/validation/free-tool-runs'
import { rangeOf, type RangeQuery } from './range.ts'

export interface FreeToolRow { tool: string; run: number; use: number }
export interface FreeToolDay { day: string; run: number; use: number }

/** Owner section "Free tools": how often each free tool produced a result (`run`) and how often the visitor took it (`use`), in the range. Every listed tool appears, with 0 when unused. */
export async function freeToolUse(q: RangeQuery): Promise<{ byTool: FreeToolRow[]; byDay: FreeToolDay[]; totals: { run: number; use: number } }> {
  const { from, to } = rangeOf(q)
  // days are whole days: today counts when the range ends today (a day is in the range from its first to its last moment)
  const inRange = and(gte(freeToolRun.day, from.toISOString().slice(0, 10)), lte(freeToolRun.day, to.toISOString().slice(0, 10)))
  const tools = await db
    .select({ tool: freeToolRun.tool, run: sql<number>`coalesce(sum(${freeToolRun.n}) filter (where ${freeToolRun.step} = 'run'), 0)::int`, use: sql<number>`coalesce(sum(${freeToolRun.n}) filter (where ${freeToolRun.step} = 'use'), 0)::int` })
    .from(freeToolRun).where(inRange).groupBy(freeToolRun.tool)
  const days = await db
    .select({ day: sql<string>`${freeToolRun.day}::text`, run: sql<number>`coalesce(sum(${freeToolRun.n}) filter (where ${freeToolRun.step} = 'run'), 0)::int`, use: sql<number>`coalesce(sum(${freeToolRun.n}) filter (where ${freeToolRun.step} = 'use'), 0)::int` })
    .from(freeToolRun).where(inRange).groupBy(freeToolRun.day).orderBy(freeToolRun.day)
  const seen = new Map(tools.map((t) => [t.tool, t]))
  const byTool = [...FREE_TOOL_IDS.map((tool) => seen.get(tool) ?? { tool, run: 0, use: 0 }), ...tools.filter((t) => !(FREE_TOOL_IDS as readonly string[]).includes(t.tool))]
    .sort((a, b) => b.run + b.use - (a.run + a.use) || a.tool.localeCompare(b.tool))
  return { byTool, byDay: days, totals: { run: byTool.reduce((s, t) => s + t.run, 0), use: byTool.reduce((s, t) => s + t.use, 0) } }
}
