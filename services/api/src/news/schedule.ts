import { desc } from 'drizzle-orm'
import { db } from '../db/index.ts'
import { newsRun } from '../db/schema.ts'
import { runNewsDesk } from './desk.ts'
import { indiaMinutes } from './india-time.ts'

/** 8:00 am India time (owner's choice, 2026-12-10; it was 10:00): the news item of the India day goes out from then on (a server that starts later in the day posts it at once) */
export const POST_AT_INDIA_MINUTES = 8 * 60
export const isTime = (d: Date) => indiaMinutes(d) >= POST_AT_INDIA_MINUTES

/** Checks every 10 minutes; the desk itself decides (by the day's row in news_run) whether today's item is still to do, so this can run on every start without double posting. */
export function startNewsDesk(): () => void {
  const tick = async () => {
    if (!isTime(new Date())) return
    try {
      const r = await runNewsDesk()
      if (r.status === 'published') console.log(`[news desk] posted: ${r.headline}`)
      else if (r.status === 'failed') console.warn(`[news desk] failed: ${r.error}`)
    } catch (e) { console.error('[news desk]', (e as Error).message) }
  }
  const first = setTimeout(() => void tick(), 3 * 60_000)
  const every = setInterval(() => void tick(), 10 * 60_000)
  first.unref(); every.unref()
  return () => { clearTimeout(first); clearInterval(every) }
}

/** the last runs, newest first (for the dashboard) */
export const recentRuns = (limit = 14) => db.select().from(newsRun).orderBy(desc(newsRun.createdAt)).limit(limit)
