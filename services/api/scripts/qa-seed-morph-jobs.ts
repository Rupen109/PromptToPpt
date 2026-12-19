/**
 * QA only — record N finished Morph decks for a test user this billing period, so the monthly Morph allowance (Gold 10, Premium 30) can be tested without building
 * them for real:  tsx scripts/qa-seed-morph-jobs.ts <email> <n>   (refuses in production). The rows are completed generation jobs with `options.morph = true`,
 * exactly what billing/entitlements.ts `morphDecksUsed` counts; no deck, no credits.
 */
import { eq } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { db, pool } from '../src/db/index.ts'
import { isProd } from '../src/env.ts'
import { generationJob, user } from '../src/db/schema.ts'

const [email, nRaw] = [process.argv[2]?.trim().toLowerCase(), process.argv[3]]
if (isProd) { console.error('Refusing to run in production'); process.exit(1) }
const n = Number(nRaw)
if (!email || !Number.isInteger(n) || n < 1 || n > 100) { console.error('Usage: qa-seed-morph-jobs <email> <n 1-100>'); process.exit(1) }
const [u] = await db.select({ id: user.id }).from(user).where(eq(user.email, email))
if (!u) { console.error(`No user ${email}`); process.exit(1) }
await db.insert(generationJob).values(Array.from({ length: n }, (_, i) => ({ id: nanoid(), userId: u.id, status: 'completed' as const, progress: 100, prompt: `QA seeded Morph deck ${i + 1}`, options: { morph: true, qaSeeded: true }, idempotencyKey: `qa-morph-${nanoid()}` })))
console.log(`✅ ${email}: ${n} Morph decks recorded this period`)
await pool.end()
