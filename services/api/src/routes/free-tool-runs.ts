import { Hono } from 'hono'
import { sql } from 'drizzle-orm'
import { z } from 'zod'
import { FREE_TOOL_IDS, FREE_TOOL_STEPS } from '@prompttoppt/validation/free-tool-runs'
import { zValidator } from '../lib/validate.ts'
import { db } from '../db/index.ts'
import { freeToolRun } from '../db/schema.ts'
import { rateLimit } from '../middleware/rate-limit.ts'
import type { AppEnv } from '../middleware/session.ts'

/**
 * Public, no login: the free tools tell us a run happened (2026-12-21), so the owner can see which tools people really use before building more.
 * Mounted at /api/v1/free-tools/runs. A count per tool, day and step and nothing else: no IP, cookie, user, file or text is stored (the IP is only the key of the rate limit,
 * which lives in memory). The tool and step must be on the list in packages/validation, so nothing else can be written. The page ignores any answer from here: a tool never waits
 * for it and never shows an error because of it.
 */
export const freeToolRuns = new Hono<AppEnv>().post(
  '/',
  // a person who converts a dozen files in an hour is normal; this bounds a script that tries to inflate the numbers
  rateLimit({ windowMs: 3_600_000, max: 240, message: 'Too many tool runs counted from here.' }),
  zValidator('json', z.object({ tool: z.enum(FREE_TOOL_IDS), step: z.enum(FREE_TOOL_STEPS) })),
  async (c) => {
    const { tool, step } = c.req.valid('json')
    await db
      .insert(freeToolRun)
      .values({ tool, step, day: sql`(now() at time zone 'utc')::date`, n: 1 })
      .onConflictDoUpdate({ target: [freeToolRun.tool, freeToolRun.day, freeToolRun.step], set: { n: sql`${freeToolRun.n} + 1` } })
    return c.json({ success: true })
  },
)
