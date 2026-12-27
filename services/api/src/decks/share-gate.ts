import { and, count, eq, lt, sql } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { db } from '../db/index.ts'
import { presentationMember, shareViewer } from '../db/schema.ts'
import { canonicalEmail } from '../security/email.ts'
import { issueShareAccess, readShareAccess } from '../security/passwords.ts'
import type { ShareLink } from './share.ts'

/**
 * THE DOOR OF A SHARED LINK: what a visitor must give before the deck opens (a password, their email address, both or nothing), and the proof that they gave it.
 * One place decides, so the page, the unlock form and the view reports can never disagree about who is let in.
 */
type Gated = Pick<ShareLink, 'token' | 'passwordHash' | 'asksEmail'>
export interface Asks { password: boolean; email: boolean }
export const asksOf = (l: Pick<ShareLink, 'passwordHash' | 'asksEmail'>): Asks => ({ password: !!l.passwordHash, email: l.asksEmail })

/** in place of a viewer in the proof: let in, and not on the owner's list (the owner and the people on the deck; a list that is full) */
export const UNLISTED = 'none'

/** is the visitor in? `viewerId` = who they said they are (null when the link does not ask, or they are not listed) */
export function entered(link: Gated, proof: string | undefined): { viewerId: string | null } | null {
  const asks = asksOf(link)
  const p = readShareAccess(proof, link.token, link.passwordHash)
  if ((asks.password || asks.email) && !p) return null
  if (asks.email && !p!.viewerId) return null
  return { viewerId: asks.email && p!.viewerId !== UNLISTED ? p!.viewerId : null }
}
export const letIn = (link: Gated, viewerId: string | null): string => issueShareAccess(link.token, link.passwordHash, viewerId ?? '')

/** The owner and the people who work on the deck are looking at their own work: they are neither listed nor counted. */
export async function isInsider(userId: string | undefined, presentationId: string, ownerId: string): Promise<boolean> {
  if (!userId) return false
  if (userId === ownerId) return true
  const [m] = await db.select({ id: presentationMember.id }).from(presentationMember).where(and(eq(presentationMember.presentationId, presentationId), eq(presentationMember.userId, userId), eq(presentationMember.status, 'active')))
  return !!m
}

/** most people one deck lists; past it visitors still get in, unlisted (a list nobody could read, or somebody filling it on purpose) */
export const MAX_VIEWERS_PER_DECK = 5000

/** The visitor, by the address they typed: one row per address and link, however often they come back. */
export async function signIn(link: Pick<ShareLink, 'id' | 'presentationId'>, email: string): Promise<string> {
  const canonical = canonicalEmail(email), now = new Date()
  const [back] = await db.update(shareViewer).set({ lastAt: now, opens: sql`${shareViewer.opens} + 1` }).where(and(eq(shareViewer.linkId, link.id), eq(shareViewer.emailCanonical, canonical))).returning({ id: shareViewer.id })
  if (back) return back.id
  const [{ n } = { n: 0 }] = await db.select({ n: count() }).from(shareViewer).where(eq(shareViewer.presentationId, link.presentationId))
  if (n >= MAX_VIEWERS_PER_DECK) return UNLISTED
  const [row] = await db.insert(shareViewer).values({ id: nanoid(24), presentationId: link.presentationId, linkId: link.id, email: email.trim(), emailCanonical: canonical, firstAt: now, lastAt: now })
    .onConflictDoUpdate({ target: [shareViewer.linkId, shareViewer.emailCanonical], set: { lastAt: now, opens: sql`${shareViewer.opens} + 1` } }).returning({ id: shareViewer.id })
  return row!.id
}

export const forgetViewers = (presentationId: string) => db.delete(shareViewer).where(eq(shareViewer.presentationId, presentationId)).returning({ id: shareViewer.id })
export const purgeViewersBefore = (when: Date) => db.delete(shareViewer).where(lt(shareViewer.lastAt, when))
