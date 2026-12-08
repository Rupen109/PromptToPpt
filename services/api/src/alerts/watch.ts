import { statfsSync } from 'node:fs'
import { reconcile } from '../admin/reconcile.ts'
import { env } from '../env.ts'
import { alertOwner } from './owner-alerts.ts'

/**
 * Checks that run in the background every 10 minutes and e-mail the owner (src/alerts/owner-alerts.ts):
 *  · the Gemini credit, estimated from the last balance typed into the dashboard (Cost & margin → Google bill check) minus what the usage ledger spent since, at the measured coverage
 *  · the server's disk
 *  · a burst of server errors (5xx)
 * The provider's own refusals (credit used up, key refused) are mailed at once from the AI gateway (ai/gateway.ts), not waited for here.
 */
const HOUR = 3600_000

// ── server errors: counted where the API answers 500 (app.ts), looked at here ──
const errors: number[] = []
export function noteServerError(now = Date.now()) { errors.push(now); if (errors.length > 500) errors.splice(0, errors.length - 500) }
export const serverErrorsSince = (ms: number, now = Date.now()) => errors.filter((t) => now - t <= ms).length

/** The credit that is probably left, in rupees, or null when there is no usable balance reading (only a "credit remaining" reading can be counted down). */
export function estimatedCreditInr(since: { kind: string; estimatedNow: number; estimatedNowAtCoverage?: number | null } | null | undefined): number | null {
  if (!since || since.kind !== 'credit_remaining') return null
  const v = since.estimatedNowAtCoverage ?? since.estimatedNow
  return Number.isFinite(v) ? v : null
}

export async function checkGeminiCredit(min = env.ALERT_GEMINI_MIN_INR): Promise<'low' | 'ok' | 'no-reading'> {
  const r = await reconcile()
  const left = estimatedCreditInr(r.sinceLast as never)
  if (left === null) return 'no-reading'
  if (left >= min) return 'ok'
  await alertOwner('gemini-credit-low', `Gemini credit is about ₹${Math.max(0, Math.round(left))} (below ₹${min})`, [
    `The estimated Gemini (Google AI Studio) credit left is about ₹${Math.max(0, Math.round(left))}.`,
    `Your last balance reading was ₹${Math.round(r.sinceLast!.amount)} on ${new Date(r.sinceLast!.readAt).toISOString().slice(0, 10)}; since then the usage ledger shows about ₹${Math.round(r.sinceLast!.ledgerInr)} used.`,
    '',
    'When the credit reaches zero every AI request on the site fails. Please add credit in Google AI Studio (Billing), then type the new balance into the dashboard (Cost & margin → Google bill check) so the estimate starts from the real number.',
  ], 24 * HOUR)
  return 'low'
}

export async function checkDisk(path = '/', limit = env.ALERT_DISK_PCT): Promise<number | null> {
  try {
    const s = statfsSync(path)
    const total = s.blocks * s.bsize, free = s.bavail * s.bsize
    const used = total > 0 ? Math.round(((total - free) / total) * 100) : 0
    if (used >= limit) await alertOwner('disk-full', `the server's disk is ${used}% full`, [`The server's disk is ${used}% full (the alert level is ${limit}%).`, `${Math.round(free / 1e9 * 10) / 10} GB are free of ${Math.round(total / 1e9 * 10) / 10} GB.`, 'Old Docker images, logs and database dumps are the usual causes. If it fills up the site stops saving.'], 12 * HOUR)
    return used
  } catch { return null }
}

export async function checkServerErrors(threshold = 20): Promise<number> {
  const n = serverErrorsSince(5 * 60_000)
  if (n >= threshold) await alertOwner('server-errors', `${n} server errors in the last 5 minutes`, [`The API answered with a server error (5xx) ${n} times in the last 5 minutes.`, 'Look at the API log on the server (or the owner dashboard, Health) for the cause.'], 30 * 60_000)
  return n
}

/** Starts the background checks; returns a stop function. The first run is two minutes after start, so a deploy does not alert while it is still warming up. */
export function startOwnerWatch(): () => void {
  const run = () => { void Promise.allSettled([checkGeminiCredit(), checkDisk(), checkServerErrors()]).then((rs) => { for (const r of rs) if (r.status === 'rejected') console.error('[alert watch]', r.reason) }) }
  const first = setTimeout(run, 2 * 60_000); first.unref()
  const every = setInterval(run, 10 * 60_000); every.unref()
  return () => { clearTimeout(first); clearInterval(every) }
}
