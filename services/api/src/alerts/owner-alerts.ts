import { eq, sql } from 'drizzle-orm'
import { db } from '../db/index.ts'
import { ownerAlertState, user } from '../db/schema.ts'
import { env } from '../env.ts'
import { sendMail } from '../lib/mailer.ts'

/**
 * E-mail to the owner when something needs a person: Gemini credit nearly used up or refused, the spend alert, the backup AI source answering, a burst of server errors,
 * a nearly full disk. One mail per kind of problem per cooldown (kept in the database, so a restart or a deploy does not repeat it). The address is OWNER_ALERT_EMAIL, else the
 * first admin account. Never throws: an alert must not break the work that raised it. Mail never contains a customer's words, a key or an address of a customer.
 */
export type AlertResult = 'sent' | 'cooling' | 'no-address' | 'failed'

export async function ownerAddress(): Promise<string | null> {
  if (env.OWNER_ALERT_EMAIL) return env.OWNER_ALERT_EMAIL.trim()
  const [a] = await db.select({ email: user.email }).from(user).where(eq(user.role, 'admin')).orderBy(user.createdAt).limit(1)
  return a?.email ?? null
}

export async function alertOwner(key: string, subject: string, lines: string[], cooldownMs: number): Promise<AlertResult> {
  try {
    const to = await ownerAddress()
    if (!to) { console.error(`[alert] ${key}: no owner address (set OWNER_ALERT_EMAIL or make one account an admin)`); return 'no-address' }
    // claim the slot first (one atomic statement), so two processes never both send
    const claimed = await db.execute(sql`
      INSERT INTO owner_alert_state (key, last_sent_at, send_count) VALUES (${key}, now(), 1)
      ON CONFLICT (key) DO UPDATE SET last_sent_at = now(), send_count = owner_alert_state.send_count + 1
        WHERE owner_alert_state.last_sent_at < now() - ${Math.round(cooldownMs / 1000)} * interval '1 second'
      RETURNING key`)
    if (claimed.rows.length === 0) return 'cooling'
    const text = [...lines, '', `This is an automatic alert from SlidesDone (${key}). The next one of this kind is held back for ${cooldownMs >= 3600_000 ? `${Math.round(cooldownMs / 3600_000)} hour(s)` : `${Math.round(cooldownMs / 60_000)} minutes`}.`, `Owner dashboard: ${env.EDITOR_URL}/admin`].join('\n')
    await sendMail({ to, subject: `SlidesDone alert: ${subject}`, text })
    console.error(`[alert] sent "${subject}" to the owner`)
    return 'sent'
  } catch (e) {
    console.error(`[alert] could not send "${subject}":`, (e as Error).message)
    // give the slot back, so the next try is not held back by a mail that never left
    await db.delete(ownerAlertState).where(eq(ownerAlertState.key, key)).catch(() => {})
    return 'failed'
  }
}
