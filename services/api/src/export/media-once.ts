import { createHash } from 'node:crypto'
import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate'

/**
 * EVERY PICTURE IS IN THE FILE ONCE (2026-12-24). The library writes a picture again for each slide that shows it, so a Morph deck, whose objects are on every slide, held each one 13 times (158 MB; PowerPoint
 * could not open it in 40 seconds). Slides may point at one shared picture part, which is what PowerPoint itself saves: the copies go, and the slides' links lead to the one that stays. Nothing is
 * re-encoded, so every slide looks exactly the same. It runs first, right after the library, so the passes after it work on the small file.
 */
export function mediaOnce(file: Buffer): Buffer {
  const files = unzipSync(new Uint8Array(file))
  const kept = new Map<string, string>() // the bytes (and kind) of a picture -> the name that stays
  const moved = new Map<string, string>() // a copy's name -> the name that stays
  for (const [path, bytes] of Object.entries(files)) {
    if (!path.startsWith('ppt/media/') || !bytes.length) continue
    const name = path.slice('ppt/media/'.length)
    const key = `${createHash('sha256').update(bytes).digest('hex')}${name.slice(name.lastIndexOf('.')).toLowerCase()}` // (the kind is read from the ending: a .png and a .jpg stay two parts)
    const first = kept.get(key)
    if (first) moved.set(name, first)
    else kept.set(key, name)
  }
  if (!moved.size) return file
  const out: Zippable = {}
  for (const [path, bytes] of Object.entries(files)) {
    if (path.startsWith('ppt/media/')) { if (!moved.has(path.slice('ppt/media/'.length))) out[path] = [bytes, { level: 0 }]; continue } // (already compressed)
    out[path] = path.endsWith('.rels') ? strToU8(strFromU8(bytes).replace(/(Target="[^"]*\/media\/)([^"/]+)"/g, (all, lead: string, name: string) => (moved.has(name) ? `${lead}${moved.get(name)}"` : all))) : bytes
  }
  return Buffer.from(zipSync(out))
}
