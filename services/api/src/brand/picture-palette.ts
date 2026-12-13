import sharp from 'sharp'

/**
 * The colours OF A PICTURE, read from its pixels (no model, no cost): "use the colours / theme of this picture". The main colour is the hue family that covers the most of the
 * picture with real colour (vivid, neither near-black nor near-white), weighted by how vivid it is; the second colour is the next family that is clearly a different hue.
 * Light or dark follows how bright the picture is overall. A black-and-white picture gives no colours (only the mode), and the caller says so.
 */
export interface PicturePalette {
  primary: string | null
  accent: string | null
  /** the picture has one colour family only: the second colour was made from the first (lighter or darker) */
  accentDerived: boolean
  mode: 'light' | 'dark'
}

const BUCKETS = 24 // 15° of hue each
const toHex = (r: number, g: number, b: number) => `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`.toUpperCase()

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const R = r / 255, G = g / 255, B = b / 255
  const max = Math.max(R, G, B), min = Math.min(R, G, B), l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  const h = max === R ? ((G - B) / d + (G < B ? 6 : 0)) : max === G ? (B - R) / d + 2 : (R - G) / d + 4
  return [h * 60, s, l]
}
function hslToHex(h: number, s: number, l: number): string {
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)) }
  return toHex(f(0) * 255, f(8) * 255, f(4) * 255)
}
const lin = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
const hueGap = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d }

/** The palette of raw RGB pixels (3 bytes each). Pure (tested with built pixels). */
export function paletteOfPixels(px: Uint8Array): PicturePalette {
  const n = Math.floor(px.length / 3)
  const sums = Array.from({ length: BUCKETS }, () => ({ w: 0, r: 0, g: 0, b: 0, h: 0 }))
  let lum = 0
  for (let i = 0; i < n; i++) {
    const r = px[i * 3]!, g = px[i * 3 + 1]!, b = px[i * 3 + 2]!
    lum += 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
    const [h, s, l] = rgbToHsl(r, g, b)
    if (s < 0.28 || l < 0.18 || l > 0.85) continue // greys, shadows and highlights carry no brand of colour
    const w = s * s * (1 - Math.abs(l - 0.5)) // (squared: the vivid pixels of a family set its colour, so skin and haze do not turn a sunset orange into beige)
    const k = sums[Math.floor(h / (360 / BUCKETS)) % BUCKETS]!
    k.w += w; k.r += r * w; k.g += g * w; k.b += b * w; k.h += h * w
  }
  const mode = n && lum / n < 0.2 ? 'dark' : 'light' // (relative luminance: a typical daylight photo averages 0.25-0.45, a night or studio-black one under 0.15)
  // neighbouring buckets of one colour family are summed, so a colour split across a bucket edge still counts as one
  const fam = sums.map((_, k) => ({ k, w: sums[(k + BUCKETS - 1) % BUCKETS]!.w * 0.5 + sums[k]!.w + sums[(k + 1) % BUCKETS]!.w * 0.5 })).filter((x) => sums[x.k]!.w > 0).sort((a, b) => b.w - a.w)
  const total = sums.reduce((t, x) => t + x.w, 0)
  if (!fam.length || total < n * 0.01) return { primary: null, accent: null, accentDerived: false, mode } // (under 1 % of real colour: a black-and-white picture)
  const colourOf = (k: number) => { const x = sums[k]!; return { hex: toHex(x.r / x.w, x.g / x.w, x.b / x.w), hue: x.h / x.w } }
  const main = colourOf(fam[0]!.k)
  const second = fam.slice(1).find((f) => f.w >= fam[0]!.w * 0.12 && hueGap(colourOf(f.k).hue, main.hue) >= 40)
  if (second) return { primary: main.hex, accent: colourOf(second.k).hex, accentDerived: false, mode }
  const [h, s, l] = rgbToHsl(...([1, 3, 5].map((i) => parseInt(main.hex.slice(i, i + 2), 16)) as [number, number, number]))
  return { primary: main.hex, accent: hslToHex(h, Math.min(1, s), l > 0.5 ? l - 0.25 : l + 0.25), accentDerived: true, mode }
}

/** The palette of a JPEG/PNG picture's bytes; null when the bytes are not a picture sharp can read. */
export async function picturePalette(bytes: Uint8Array): Promise<PicturePalette | null> {
  try {
    const { data } = await sharp(bytes, { limitInputPixels: 50_000_000 }).rotate().resize(96, 96, { fit: 'inside', withoutEnlargement: true }).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true })
    return paletteOfPixels(new Uint8Array(data))
  } catch {
    return null
  }
}
