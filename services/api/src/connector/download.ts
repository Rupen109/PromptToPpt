import { createHmac, timingSafeEqual } from 'node:crypto'
import { Hono } from 'hono'
import { eq } from 'drizzle-orm'
import { assertExport, getEntitlements } from '../billing/entitlements.ts'
import { GateError } from '../billing/errors.ts'
import { ownDeck } from '../decks/read.ts'
import { db } from '../db/index.ts'
import { presentation } from '../db/schema.ts'
import { env } from '../env.ts'
import { exportPptx } from '../export/export-deck.ts'
import { isFlagOn } from '../flags/flags.ts'
import { windowCounter } from '../middleware/rate-limit.ts'
import { callerOf } from './access.ts'

export const DOWNLOAD_MINUTES = 15
export const DOWNLOAD_PATH = '/connector/files'

const sign = (body: string) => createHmac('sha256', env.AUTH_SECRET).update(`connector-download|${body}`).digest('base64url')

/** A link to ONE deck's PowerPoint file, for the browser of the person who asked (it has no login of ours there): signed, and over after a few minutes. */
export function downloadUrl(deckId: string, clientId: string, now = Date.now()): { url: string; expiresAt: Date } {
  const expiresAt = new Date(now + DOWNLOAD_MINUTES * 60_000)
  const body = Buffer.from(JSON.stringify([deckId, clientId, expiresAt.getTime()])).toString('base64url')
  return { url: `${env.API_URL.replace(/\/$/, '')}${DOWNLOAD_PATH}/${body}.${sign(body)}`, expiresAt }
}

function readLink(token: string, now = Date.now()): { deckId: string; clientId: string } | null {
  const [body = '', mac = ''] = token.split('.')
  const want = Buffer.from(sign(body)), got = Buffer.from(mac)
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null
  const [deckId, clientId, until] = JSON.parse(Buffer.from(body, 'base64url').toString()) as [string, string, number]
  return until > now ? { deckId, clientId } : null
}

/** This person's own deck, when their plan and the export switch allow the file; null when there is no such deck. Asked when the link is made AND when it is opened. */
export async function mayDownload(deckId: string, userId: string, format: 'pptx' | 'pdf' = 'pptx') {
  const [deck] = await db.select().from(presentation).where(ownDeck(deckId, userId))
  if (!deck) return null
  assertExport(await getEntitlements(userId), format)
  if (!(await isFlagOn('exports', { userId }))) throw new GateError('UPGRADE_REQUIRED', 'Exporting is switched off right now.', 403, { feature: 'export' })
  return deck
}

const filesBy = windowCounter({ windowMs: 60_000, max: 10 })

/** Opened by a person in a browser, so every answer that is not the file is a plain sentence. */
export const downloads = new Hono()
downloads.get(`${DOWNLOAD_PATH}/:token`, async (c) => {
  c.header('Cache-Control', 'no-store')
  c.header('Referrer-Policy', 'no-referrer')
  const gone = () => c.text('This download link has expired or is not valid. Ask for a new one in your chat, or open the presentation in SlidesDone.', 410)
  const link = readLink(c.req.param('token'))
  if (!link) return gone()
  const [owner] = await db.select({ userId: presentation.userId }).from(presentation).where(eq(presentation.id, link.deckId))
  // the app must still be connected: after "Disconnect" the links it was given stop working too
  if (!owner || !(await callerOf({ sub: owner.userId, azp: link.clientId }))) return gone()
  const wait = filesBy(owner.userId)
  if (wait) return c.text('Too many downloads. Please wait a moment and try again.', 429, { 'Retry-After': String(wait) })
  try {
    const deck = await mayDownload(link.deckId, owner.userId)
    if (!deck) return gone()
    const r = await exportPptx(deck, owner.userId)
    return r.ok ? c.body(r.file, 200, r.headers) : c.text(r.message, r.status)
  } catch (e) {
    if (e instanceof GateError) return c.text('Downloading as PowerPoint is not available for this account right now. The presentation can still be opened in SlidesDone.', 403)
    throw e
  }
})
