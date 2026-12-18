/**
 * QA only — act as if a test user had used the app: spend credits and/or age their plan (refuses in production).
 *   tsx scripts/qa-spend-credits.ts <email> <credits> [daysAgo]
 * `daysAgo` moves the running plan's start back that many days, so an upgrade is not in the plan's first second and a yearly plan can be in a later month. A monthly plan
 * keeps its end (it must still be running); a yearly plan moves its end back too, so it stays a real year.
 * Credits are spent AFTER the ageing (ageing starts a new allowance window).
 */
import { eq } from 'drizzle-orm'
import { db, pool } from '../src/db/index.ts'
import { isProd } from '../src/env.ts'
import { subscription, user } from '../src/db/schema.ts'
import { reserveCredits } from '../src/billing/credits.ts'
import { getEntitlements } from '../src/billing/entitlements.ts'

const [email, credits, days] = [process.argv[2]?.trim().toLowerCase(), Number(process.argv[3] ?? 0), Number(process.argv[4] ?? 0)]
if (isProd) { console.error('Refusing to run in production'); process.exit(1) }
const [u] = email ? await db.select({ id: user.id }).from(user).where(eq(user.email, email)) : []
if (!u || !Number.isFinite(credits)) { console.error('Usage: qa-spend-credits <email> <credits> [daysAgo]'); process.exit(1) }
if (days > 0) {
  const [s] = await db.select().from(subscription).where(eq(subscription.userId, u.id))
  const back = (d: Date) => new Date(d.getTime() - days * 864e5)
  if (s) await db.update(subscription).set({ currentPeriodStart: back(s.currentPeriodStart), ...(s.interval === 'year' ? { currentPeriodEnd: back(s.currentPeriodEnd) } : {}) }).where(eq(subscription.id, s.id))
}
await getEntitlements(u.id) // the (new) window's allowance first
const left = credits > 0 ? await reserveCredits(u.id, credits, 'qa_spend', `qa-${Date.now()}`) : (await getEntitlements(u.id)).credits.balance
console.log(left)
await pool.end()
