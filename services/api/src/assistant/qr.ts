import qrcode from 'qrcode-generator'
import sharp from 'sharp'

/**
 * A QR CODE from a web address the person typed (docs/EDIT_WITH_AI_NEXT_FEATURES.md §2): made by code, never a model's picture. A crisp image (the deck's text colour on
 * white, a quiet zone round it), so any phone camera reads it. Only a safe web address (http / https, or a plain domain made https) is ever encoded.
 */
export const QR_PX = 640

/** the address to encode, or null when it is not a safe web address */
export function qrAddress(raw: string): string | null {
  const t = raw.trim().replace(/[).,;!?]+$/, '')
  if (!t || t.length > 500 || /\s/.test(t)) return null
  const withScheme = /^https?:\/\//i.test(t) ? t : /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(t) ? `https://${t}` : null
  if (!withScheme) return null
  try {
    const u = new URL(withScheme)
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null
  } catch {
    return null
  }
}

/** the QR code of `address` as a PNG: dark modules in `dark` (#RRGGBB) on white, error correction M, four modules of quiet zone */
export async function qrPng(address: string, dark = '#111111'): Promise<Buffer> {
  const q = qrcode(0, 'M')
  q.addData(address, 'Byte')
  q.make()
  const n = q.getModuleCount(), quiet = 4, size = n + quiet * 2
  let rects = ''
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) rects += `<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1"/>`
  const fill = /^#[0-9a-f]{6}$/i.test(dark) ? dark : '#111111'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${QR_PX}" height="${QR_PX}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#FFFFFF"/><g fill="${fill}">${rects}</g></svg>`
  return sharp(Buffer.from(svg)).png().toBuffer()
}
