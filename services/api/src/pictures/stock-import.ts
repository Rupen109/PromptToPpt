import { UPLOAD_MAX_BYTES } from '@prompttoppt/validation/source-limits'
import { and, count, eq, isNull } from 'drizzle-orm'
import { assetUrl, checkRaster, storeAsset } from '../brand/assets.ts'
import { fetchLimited } from '../brand/find.ts'
import { db } from '../db/index.ts'
import { generatedAsset } from '../db/schema.ts'
import type { PhotoCredit } from '@prompttoppt/validation'
import { pingStockUse, type EditorStockPhoto } from './pick.ts'

/** The editor's picture storage rules, shared by the Media library (uploads, stock) and the assistant (free photos). */
export const MAX_PICTURE_BYTES = UPLOAD_MAX_BYTES.picture // packages/validation/src/source-limits.ts
export const MAX_KEPT_PICTURES = 300

/** The deck owner can still store another picture (uploads and stock photos count; deleted ones do not). */
export async function hasPictureRoom(ownerId: string): Promise<boolean> {
  const [held] = await db.select({ n: count() }).from(generatedAsset).where(and(eq(generatedAsset.userId, ownerId), eq(generatedAsset.kind, 'brand'), isNull(generatedAsset.deletedAt)))
  return (held?.n ?? 0) < MAX_KEPT_PICTURES
}
const STOCK_HOSTS = { unsplash: /^images\.unsplash\.com$/, pexels: /^images\.pexels\.com$/ } as const

/** `assetId` is null for an Unsplash photo: it is never copied, the slide keeps Unsplash's own address (their API guidelines: hotlink the returned URLs) */
export interface ImportedPhoto { assetId: string | null; url: string; mime: 'image/png' | 'image/jpeg'; aspect: number; alt: string; attribution: PhotoCredit }

/** A stock photo is only ever fetched from its provider's own picture host (never an address a person typed). */
export const isStockHost = (provider: keyof typeof STOCK_HOSTS, imageUrl: string): boolean => {
  try { return STOCK_HOSTS[provider].test(new URL(imageUrl).hostname) } catch { return false }
}

const credit = (p: { provider: EditorStockPhoto['provider']; author: string; authorUrl?: string | undefined; pageUrl?: string | undefined }): PhotoCredit => {
  const unsplash = p.provider === 'unsplash'
  const source = unsplash ? `Photo by ${p.author || 'an Unsplash photographer'} on Unsplash` : `Photo by ${p.author || 'a Pexels photographer'} on Pexels`
  const url = (unsplash ? p.authorUrl : undefined) ?? p.pageUrl
  return { source, license: unsplash ? 'Unsplash License' : 'Pexels License', provider: p.provider, ...(p.author ? { author: p.author } : {}), ...(unsplash && p.authorUrl ? { authorUrl: p.authorUrl } : {}), ...(url ? { url } : {}) }
}

/**
 * Uses one stock photo, and tells Unsplash it was used (their API terms).
 *  · Unsplash: NOT copied. The slide keeps Unsplash's own picture address (`full`, with its tracking parameter), as their API guidelines require ("must directly use or embed the
 *    related image URLs returned by the API"), so they can count the views. Nothing is stored, so no storage room is needed. The photo's shape comes from the search result (`aspect`).
 *  · Pexels: copied into OUR storage under the deck owner (a slide must keep working when the other site moves the file).
 * Used by the Media library AND by the assistant, so both behave the same. Throws InvalidImageError / BrandReadError / BlockedUrlError for a picture that cannot be used; returns null when it cannot be downloaded.
 */
export async function importStockPhoto(ownerId: string, p: { provider: EditorStockPhoto['provider']; full: string; trackUrl?: string | undefined; alt: string; author: string; authorUrl?: string | undefined; pageUrl?: string | undefined; aspect?: number | undefined }): Promise<ImportedPhoto | null> {
  if (!isStockHost(p.provider, p.full)) return null
  if (p.provider === 'unsplash') {
    void pingStockUse(p.trackUrl)
    const aspect = typeof p.aspect === 'number' && p.aspect >= 0.05 && p.aspect <= 20 ? p.aspect : 1.5
    return { assetId: null, url: p.full, mime: 'image/jpeg', aspect, alt: p.alt, attribution: credit(p) }
  }
  const got = await fetchLimited(p.full, { accept: /^(image\/(png|jpe?g)|application\/octet-stream|binary\/octet-stream)$/, maxBytes: MAX_PICTURE_BYTES, timeoutMs: 15_000, headerAccept: 'image/jpeg,image/png,*/*;q=0.5' })
  if (!got) return null
  const { mime, aspect } = checkRaster(got.bytes, { maxBytes: MAX_PICTURE_BYTES, minSide: 16, maxAspect: 20 })
  const id = await storeAsset(ownerId, 'brand', got.bytes, mime, `${p.provider} photo by ${p.author || 'unknown'}`.slice(0, 200))
  void pingStockUse(p.trackUrl)
  return { assetId: id, url: assetUrl(id), mime, aspect, alt: p.alt, attribution: credit(p) }
}
