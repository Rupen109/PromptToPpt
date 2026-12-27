import { sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../db/index.ts'
import { num, rangeOf, rangeSchema } from './range.ts'

/**
 * Owner "Sign-ups" section: each day's new accounts and what those people went on to do (made a presentation, came back another day).
 * Days are the owner's own calendar days (the browser sends its time zone), not UTC days. Our own and test accounts are left out:
 * `user.internal` (the owner's list on the same page) or a staff role.
 */

const isZone = (tz: string) => { try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true } catch { return false } }
export const tzSchema = z.string().max(64).refine(isZone, 'Unknown time zone').default('UTC')
export const dailySchema = rangeSchema.extend({ tz: tzSchema })
export const peopleSchema = z.object({ day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), tz: tzSchema })
export const internalSchema = z.object({ email: z.string().trim().toLowerCase().email().max(200), internal: z.boolean() })

const rows = async (q: ReturnType<typeof sql>) => (await db.execute(q)).rows as Record<string, unknown>[]
/** stored timestamps are UTC without a zone: this turns one into the owner's local calendar day */
const dayOf = (col: ReturnType<typeof sql>, tz: string) => sql`((${col} AT TIME ZONE 'UTC') AT TIME ZONE ${tz})::date`
/** a real customer, not one of ours */
const CUSTOMER = sql`NOT u.internal AND u.role NOT IN ('admin', 'support')`

export interface Day { day: string; accounts: number; madeDeck: number; decks: number; cameBack: number; decksThatDay: number }

/** One row per day in the range (days with nothing included, newest first) plus the totals of those rows. */
export async function daily(q: z.infer<typeof dailySchema>) {
  const { from, to } = rangeOf(q)
  const tz = q.tz
  const U = dayOf(sql`u.created_at`, tz)
  // whole local days only: a range that starts mid-day would show half a day as if it were the whole of it
  const span = daysBetween(from, to, tz)
  const first = span[0]!, last = span[span.length - 1]!
  const [cohorts, made, ours] = await Promise.all([
    rows(sql`
      SELECT ${U}::text AS day, count(*)::int AS accounts,
             count(*) FILTER (WHERE EXISTS (SELECT 1 FROM presentation p WHERE p.user_id = u.id))::int AS made_deck,
             coalesce(sum((SELECT count(*) FROM presentation p WHERE p.user_id = u.id)), 0)::int AS decks,
             count(*) FILTER (WHERE EXISTS (SELECT 1 FROM session s WHERE s.user_id = u.id AND ${dayOf(sql`s.created_at`, tz)} > ${U}))::int AS came_back
      FROM "user" u WHERE ${U} BETWEEN ${first}::date AND ${last}::date AND ${CUSTOMER} GROUP BY 1`),
    // every presentation customers made on the day, whenever they signed up (deleted ones count: they were made)
    rows(sql`
      SELECT ${dayOf(sql`p.created_at`, tz)}::text AS day, count(*)::int AS n
      FROM presentation p JOIN "user" u ON u.id = p.user_id
      WHERE ${dayOf(sql`p.created_at`, tz)} BETWEEN ${first}::date AND ${last}::date AND ${CUSTOMER} GROUP BY 1`),
    rows(sql`SELECT count(*)::int AS n FROM "user" u WHERE NOT (${CUSTOMER})`),
  ])
  const byDay = new Map<string, Day>()
  const at = (day: string) => byDay.get(day) ?? byDay.set(day, { day, accounts: 0, madeDeck: 0, decks: 0, cameBack: 0, decksThatDay: 0 }).get(day)!
  for (const r of cohorts) Object.assign(at(String(r['day'])), { accounts: num(r['accounts']), madeDeck: num(r['made_deck']), decks: num(r['decks']), cameBack: num(r['came_back']) })
  for (const r of made) at(String(r['day'])).decksThatDay = num(r['n'])
  // fill the quiet days too, so a 0 shows as a 0 and not as a missing row
  for (const d of span) at(d)
  const days = [...byDay.values()].sort((a, b) => b.day.localeCompare(a.day))
  const total = days.reduce((t, d) => ({ accounts: t.accounts + d.accounts, madeDeck: t.madeDeck + d.madeDeck, decks: t.decks + d.decks, cameBack: t.cameBack + d.cameBack, decksThatDay: t.decksThatDay + d.decksThatDay }), { accounts: 0, madeDeck: 0, decks: 0, cameBack: 0, decksThatDay: 0 })
  return { tz, days, total, leftOut: num(ours[0]?.['n']) }
}

/** the local calendar days touched by [from, to) in `tz`, oldest first */
export function daysBetween(from: Date, to: Date, tz: string): string[] {
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' })
  const out: string[] = []
  const last = fmt.format(new Date(to.getTime() - 1))
  for (let t = from.getTime(); ; t += 12 * 36e5) { // half-day steps: never skips a day, even across a clock change
    const d = fmt.format(new Date(t))
    if (out[out.length - 1] !== d) out.push(d)
    if (d >= last) break
  }
  if (out[out.length - 1] !== last) out.push(last)
  return out
}

/** The people who signed up on one local day, with what they did: the detail behind a row of the table. */
export async function people(q: z.infer<typeof peopleSchema>) {
  const U = dayOf(sql`u.created_at`, q.tz)
  const out = await rows(sql`
    SELECT u.email, u.created_at, u.country, u.signup_source, u.email_verified,
           (SELECT count(*) FROM presentation p WHERE p.user_id = u.id)::int AS decks,
           EXISTS (SELECT 1 FROM session s WHERE s.user_id = u.id AND ${dayOf(sql`s.created_at`, q.tz)} > ${U}) AS came_back
    FROM "user" u WHERE ${U} = ${q.day}::date AND ${CUSTOMER} ORDER BY u.created_at DESC LIMIT 500`)
  return out.map((r) => ({
    email: String(r['email']), createdAt: new Date(r['created_at'] as string).toISOString(), country: (r['country'] as string | null) ?? null,
    source: (r['signup_source'] as string | null) ?? null, emailVerified: !!r['email_verified'], decks: num(r['decks']), cameBack: !!r['came_back'],
  }))
}

/** The accounts left out of the counts: the owner's list plus staff roles (those cannot be taken off here). */
export async function internalList() {
  const out = await rows(sql`SELECT u.email, u.role, u.internal, u.created_at FROM "user" u WHERE NOT (${CUSTOMER}) ORDER BY u.created_at`)
  return out.map((r) => ({ email: String(r['email']), staff: r['role'] === 'admin' || r['role'] === 'support', listed: !!r['internal'], createdAt: new Date(r['created_at'] as string).toISOString() }))
}

/** Put an account on (or take it off) the left-out list. Returns false when no account has that address. */
export async function setInternal({ email, internal }: z.infer<typeof internalSchema>) {
  const out = await rows(sql`UPDATE "user" SET internal = ${internal}, updated_at = now() WHERE lower(email) = ${email} RETURNING id`)
  return out.length > 0
}
