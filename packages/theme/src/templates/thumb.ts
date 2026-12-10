import { designById } from './build'
import { templateContents } from './deck'
import { AVAILABLE_PHOTOS } from './photos.generated'

/**
 * COVER PICTURES OF THE TEMPLATES. A gallery card shows a template's cover as a small picture (apps/web/public/template-thumbs/<id>.webp) instead of drawing it live in the visitor's
 * browser: the live drawing needs the whole template engine (about 600 KB compressed) just to show a few cards. The pictures are made by `pnpm templates:thumbs` from the real drawing code.
 *
 * `thumbKey` says what a picture was made from. It changes when the design, its cover slide or the pool of photos changes, or when THUMB_VERSION is raised (do that whenever the slide
 * drawing code or the slide renderer changes in a way that alters how a cover looks: every picture is then out of date). thumbs.test.ts fails for a template whose picture is missing or
 * made from something else, and says to run `pnpm templates:thumbs`.
 */
export const THUMB_VERSION = 1
/** the size the pictures are made at (16:9): a card shows them at about 320-400 px wide, so this is sharp on a 2x screen */
export const THUMB_SIZE = { width: 640, height: 360 } as const

/** a small, stable text hash (FNV-1a, two lanes): enough to tell "same input" from "changed", not a security hash */
function hash(text: string): string {
  let a = 0x811c9dc5, b = 0x01000193 ^ text.length
  for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193) >>> 0; b = Math.imul(b + c, 0x85ebca6b) >>> 0; b ^= b >>> 13 }
  return a.toString(36) + b.toString(36)
}

/** what the cover picture of this design is made from, or null for a design that does not exist */
export function thumbKey(designId: string): string | null {
  const d = designById(designId)
  const cover = templateContents(designId)?.[0]
  if (!d || !cover) return null
  return hash(JSON.stringify([THUMB_VERSION, d, cover, AVAILABLE_PHOTOS]))
}
