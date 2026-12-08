/**
 * QA only — helper for e2e suite 10 (owner dashboard: total revenue across currencies). Refuses in production.
 *   tsx scripts/qa-revenue-seed.ts add    two captured payments, ₹8,400 and US$50, paid now (provider "qa")
 *   tsx scripts/qa-revenue-seed.ts del    removes every payment of provider "qa"
 */
import { eq } from 'drizzle-orm'
import { db, pool } from '../src/db/index.ts'
import { isProd } from '../src/env.ts'
import { payment } from '../src/db/schema.ts'

if (isProd) { console.error('Refusing to run in production'); process.exit(1) }
const cmd = process.argv[2]
if (cmd === 'add') {
  const stamp = Date.now()
  await db.insert(payment).values([
    { id: `qa-rev-inr-${stamp}`, userId: 'qa-revenue-india', provider: 'qa', providerPaymentId: `inr-${stamp}`, planId: 'pro', interval: 'month', currency: 'INR', amountMinor: 840000, status: 'captured', method: 'upi' },
    { id: `qa-rev-usd-${stamp}`, userId: 'qa-revenue-abroad', provider: 'qa', providerPaymentId: `usd-${stamp}`, planId: 'pro', interval: 'month', currency: 'USD', amountMinor: 5000, status: 'captured', method: 'card' },
  ])
  console.log('added')
} else if (cmd === 'del') {
  await db.delete(payment).where(eq(payment.provider, 'qa')); console.log('deleted')
} else { console.error('Usage: qa-revenue-seed <add|del>'); process.exit(1) }
await pool.end()
