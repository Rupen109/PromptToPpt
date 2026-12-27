import { and, eq, isNull } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { assertLivePreview, getEntitlements } from '../billing/entitlements.ts'
import { GateError } from '../billing/errors.ts'
import { db } from '../db/index.ts'
import { shareLink } from '../db/schema.ts'
import { env } from '../env.ts'
import { audit } from '../lib/audit.ts'
import { hashSharePassword } from '../security/passwords.ts'

/**
 * The view-only link of a deck: one live link per deck, whoever asks for it (the Share window or an app the person connected). The caller has already checked that the deck
 * is this person's own (decks/read.ts `ownDeck`).
 */
export type ShareLink = typeof shareLink.$inferSelect
export const EXPIRY_CHOICES = [1, 7, 30, 90] as const
export type ExpiryDays = (typeof EXPIRY_CHOICES)[number]
export interface ShareView { url: string | null; hasPassword: boolean; /** visitors give their email address before it opens */ asksEmail: boolean; expiresAt: string | null }

export const shareUrl = (token: string) => `${env.EDITOR_URL.replace(/\/+$/, '')}/s/${token}`
export const linkView = (l: ShareLink | undefined): ShareView => ({ url: l ? shareUrl(l.token) : null, hasPassword: !!l?.passwordHash, asksEmail: !!l?.asksEmail, expiresAt: l?.expiresAt ? l.expiresAt.toISOString() : null })
/** Its time is over: the address opens nothing any more. */
export const expired = (l: Pick<ShareLink, 'expiresAt'>) => !!l.expiresAt && l.expiresAt.getTime() <= Date.now()

/** the deck's ordinary link; the links made for customers (src/customers) are their own */
const live = (deckId: string) => and(eq(shareLink.presentationId, deckId), isNull(shareLink.revokedAt), isNull(shareLink.customerRowId))
export const liveLink = async (deckId: string): Promise<ShareLink | undefined> => (await db.select().from(shareLink).where(live(deckId)))[0]

/** Password, expiry and asking for an email are Pro / Gold features (`advancedSharing`); a plain view-only link is on every plan. */
export async function assertAdvancedSharing(userId: string) {
  const ent = await getEntitlements(userId)
  if (!ent.features.advancedSharing) throw new GateError('UPGRADE_REQUIRED', 'Links with a password, an end date or an email question are available on Pro, Gold and Premium.', 403, { feature: 'advancedSharing' })
}
export const until = (days: ExpiryDays) => new Date(Date.now() + days * 86_400_000)

/** The live link, made when there is none. One that is already there is given back as it is. */
export async function makeLink(deckId: string, userId: string, o: { password?: string | undefined; expiresInDays?: ExpiryDays | null | undefined; asksEmail?: boolean | undefined } = {}, ip?: string | null): Promise<{ link: ShareLink; made: boolean }> {
  const there = await liveLink(deckId)
  if (there) return { link: there, made: false }
  assertLivePreview(await getEntitlements(userId)) // a plan without live preview cannot make a new link
  if (o.password || o.expiresInDays || o.asksEmail) await assertAdvancedSharing(userId)
  const [made] = await db.insert(shareLink).values({
    id: nanoid(), presentationId: deckId, createdBy: userId, token: nanoid(32),
    ...(o.password ? { passwordHash: hashSharePassword(o.password) } : {}),
    ...(o.expiresInDays ? { expiresAt: until(o.expiresInDays) } : {}),
    ...(o.asksEmail ? { asksEmail: true } : {}),
  }).onConflictDoNothing().returning()
  void audit(userId, 'share.created', { presentationId: deckId, protected: !!o.password, expires: !!o.expiresInDays, asksEmail: !!o.asksEmail }, ip ?? undefined)
  return { link: made ?? (await liveLink(deckId))!, made: !!made }
}

/** Changes the live link's protection: sets / removes the password, sets / clears the expiry, asks for an email or stops asking. The address stays the same. Null = there is no live link. */
export async function protectLink(deckId: string, userId: string, o: { password?: string | null | undefined; expiresInDays?: ExpiryDays | null | undefined; asksEmail?: boolean | undefined }, ip?: string | null): Promise<ShareLink | null> {
  const there = await liveLink(deckId)
  if (!there) return null
  // turning protection ON needs the plan; turning it OFF never does (a downgraded owner must be able to open their own link up)
  if (typeof o.password === 'string' || typeof o.expiresInDays === 'number' || o.asksEmail) await assertAdvancedSharing(userId)
  const set: Partial<typeof shareLink.$inferInsert> = {}
  if (o.password !== undefined) set.passwordHash = o.password === null ? null : hashSharePassword(o.password)
  if (o.expiresInDays !== undefined) set.expiresAt = o.expiresInDays === null ? null : until(o.expiresInDays)
  if (o.asksEmail !== undefined) set.asksEmail = o.asksEmail
  if (Object.keys(set).length === 0) return there
  const [row] = await db.update(shareLink).set(set).where(eq(shareLink.id, there.id)).returning()
  void audit(userId, 'share.updated', { presentationId: deckId, password: o.password === undefined ? 'unchanged' : o.password === null ? 'removed' : 'set', expiry: o.expiresInDays === undefined ? 'unchanged' : o.expiresInDays, email: o.asksEmail ?? 'unchanged' }, ip ?? undefined)
  return row ?? null
}

/** Ends the live link: its address stops working at once. False when there was none. */
export async function endLink(deckId: string, userId: string, ip?: string | null): Promise<boolean> {
  const gone = await db.update(shareLink).set({ revokedAt: new Date() }).where(live(deckId)).returning({ id: shareLink.id })
  void audit(userId, 'share.revoked', { presentationId: deckId }, ip ?? undefined)
  return gone.length > 0
}
