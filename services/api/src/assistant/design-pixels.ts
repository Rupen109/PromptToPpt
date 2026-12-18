import sharp from 'sharp'
import type { DesignColours, DesignPlan } from '@prompttoppt/theme'

/**
 * The COLOURS of a slide picture whose design is being copied ("make slide 3 look like this"), read from its pixels: the model that read the layout (design-vision.ts)
 * never names a colour, so none can be invented. For a NORMALISED plan (packages/theme normaliseDesignPlan, so the region indexes match placeIntoDesign's):
 *  · the background: the most common colour of the picture outside every region (a gradient: its two ends, along the plan's angle; a photo: its average);
 *  · per region, `fill`: the colour of the area itself, but only when it differs from the colour just around it (a card, a band behind a title), so text sitting
 *    straight on the background, or on a gradient, does not get a box drawn under it. Shapes always have their fill; a picture area has its photo's average;
 *  · per text region, `ink`: the most common colour inside it that is clearly not its fill (the letters), when there are enough such pixels.
 * Pure over raw pixels (`coloursOfPixels`), with a sharp wrapper for picture bytes, the same library picture-palette.ts reads pictures with.
 */

export interface RawPicture { width: number; height: number; /** RGB, 3 bytes a pixel, row by row */ data: Uint8Array }
type Rgb = [number, number, number]
type Box = { x: number; y: number; w: number; h: number }

const TEXT_ROLES = new Set(['title', 'subtitle', 'body', 'bullets', 'number', 'quote', 'caption'])
const toHex = ([r, g, b]: Rgb) => `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`.toUpperCase()
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb
const dist = (a: Rgb, b: Rgb) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const inside = (b: Box, x: number, y: number) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h

/** the pixels (fractions of the picture as positions) that pass a test */
function pixels(img: RawPicture, keep: (fx: number, fy: number) => boolean): Rgb[] {
  const out: Rgb[] = []
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
    if (!keep((x + 0.5) / img.width, (y + 0.5) / img.height)) continue
    const i = (y * img.width + x) * 3
    out.push([img.data[i]!, img.data[i + 1]!, img.data[i + 2]!])
  }
  return out
}

/** the most common colour: pixels grouped in 16-step boxes of colour, the fullest box's average (an exact colour, not a blend of neighbours like a plain average) */
function dominant(px: Rgb[]): Rgb | null {
  if (!px.length) return null
  const boxes = new Map<number, { n: number; r: number; g: number; b: number }>()
  for (const [r, g, b] of px) {
    const k = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4)
    const s = boxes.get(k) ?? { n: 0, r: 0, g: 0, b: 0 }
    s.n++; s.r += r; s.g += g; s.b += b
    boxes.set(k, s)
  }
  const top = [...boxes.values()].sort((a, b) => b.n - a.n)[0]!
  return [top.r / top.n, top.g / top.n, top.b / top.n]
}
const average = (px: Rgb[]): Rgb | null => (px.length ? px.reduce<Rgb>((s, p) => [s[0] + p[0], s[1] + p[1], s[2] + p[2]], [0, 0, 0]).map((v) => v / px.length) as Rgb : null)

/** two colours this close (RGB distance) are the same colour to the eye, after a picture's compression and resizing */
const SAME = 30
/** letters must be clearly away from their ground, and at least this share of an area, to count as its ink */
const INK_GAP = 60, INK_SHARE = 0.02
/** a text area has a panel of its own only when one colour covers at least this share of its middle */
const PANEL_SHARE = 0.6
/** whether colour c lies (within SAME) on the straight line between a and b: a blend of the two, not a colour of its own */
function onSegment(c: Rgb, a: Rgb, b: Rgb): boolean {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
  const len2 = ab[0]! ** 2 + ab[1]! ** 2 + ab[2]! ** 2
  if (!len2) return dist(c, a) <= SAME
  const t = Math.max(0, Math.min(1, (ac[0]! * ab[0]! + ac[1]! * ab[1]! + ac[2]! * ab[2]!) / len2))
  return dist(c, [a[0] + t * ab[0]!, a[1] + t * ab[1]!, a[2] + t * ab[2]!]) <= SAME
}

export function coloursOfPixels(img: RawPicture, plan: DesignPlan): DesignColours {
  const regions = plan.regions
  const inAny = (fx: number, fy: number) => regions.some((r) => inside(r, fx, fy))
  // ── the background: outside every region (if the regions cover nearly all of it, the picture's outer edge)
  let ground = pixels(img, (fx, fy) => !inAny(fx, fy))
  if (ground.length < img.width * img.height * 0.03) ground = pixels(img, (fx, fy) => fx < 0.03 || fx > 0.97 || fy < 0.03 || fy > 0.97)
  let background: DesignColours['background']
  if (plan.background.kind === 'gradient') {
    // the two ends along the gradient's direction (CSS degrees: 0 = towards the top, 90 = towards the right)
    const a = ((plan.background.angle ?? 135) * Math.PI) / 180, dx = Math.sin(a), dy = -Math.cos(a)
    const along = (fx: number, fy: number) => (fx - 0.5) * dx + (fy - 0.5) * dy
    const reach = (Math.abs(dx) + Math.abs(dy)) / 2
    const from = dominant(pixels(img, (fx, fy) => !inAny(fx, fy) && along(fx, fy) < -reach * 0.5))
    const to = dominant(pixels(img, (fx, fy) => !inAny(fx, fy) && along(fx, fy) > reach * 0.5))
    const mid = dominant(ground)
    if (from && to) background = { from: toHex(from), to: toHex(to) }
    else if (mid) background = { from: toHex(mid) }
  } else {
    const c = plan.background.kind === 'photo' ? average(ground) : dominant(ground)
    if (c) background = { from: toHex(c) }
  }

  // ── each region
  const out: NonNullable<DesignColours['regions']> = {}
  regions.forEach((r, i) => {
    const all = pixels(img, (fx, fy) => inside(r, fx, fy))
    if (!all.length) return
    if (r.role === 'picture') { const c = average(all); if (c) out[i] = { fill: toHex(c) }; return }
    // the fill from the middle of the area (its edges blend with what is around it once the picture is resized)
    const core = { x: r.x + r.w * 0.1, y: r.y + r.h * 0.1, w: r.w * 0.8, h: r.h * 0.8 }
    const corePx = pixels(img, (fx, fy) => inside(core, fx, fy))
    const fill = dominant(corePx) ?? dominant(all)!
    const entry: { fill?: string; ink?: string } = {}
    // a thin line: its box holds mostly the ground around it, so its colour is the colour that stands out from the ground (an accent rule under a title)
    const ground0 = background ? rgb(background.from) : null
    const lineInk = r.role === 'shape' && r.shape === 'line' && ground0 ? dominant(all.filter((p) => dist(p, ground0) > INK_GAP)) : null
    if (r.role === 'shape') entry.fill = toHex(lineInk ?? fill)
    else {
      // only a fill of its own: the ring just around the area, outside every other region, is a different colour
      const m = 0.03, ring = { x: r.x - m, y: r.y - m, w: r.w + 2 * m, h: r.h + 2 * m }
      const around = dominant(pixels(img, (fx, fy) => inside(ring, fx, fy) && !inside(r, fx, fy) && !regions.some((o, k) => k !== i && o.role !== 'shape' && inside(o, fx, fy))))
      // ...and one colour covers most of its middle: in a box drawn tightly around bold letters the commonest colour is the LETTERS' (a kicker read as a coloured panel,
      // copy design QA 2026-12-18), and letters never cover most of their box
      const share = corePx.length ? corePx.filter((p) => dist(p, fill) <= SAME).length / corePx.length : 0
      // ...and it is not just the letters blended into the ground around them (thin letters in a small picture read as one in-between colour: a kicker became a panel)
      const lettersA = around ? dominant(all.filter((p) => dist(p, around) > INK_GAP)) : null
      const blend = !!around && !!lettersA && onSegment(fill, around, lettersA)
      if ((!around || dist(around, fill) > SAME) && share >= PANEL_SHARE && !blend) entry.fill = toHex(fill)
    }
    if (TEXT_ROLES.has(r.role)) {
      const letters = all.filter((p) => dist(p, fill) > INK_GAP)
      const ink = letters.length >= all.length * INK_SHARE ? dominant(letters) : null
      if (ink) entry.ink = toHex(ink)
    }
    if (entry.fill || entry.ink) out[i] = entry
  })
  return { ...(background ? { background } : {}), regions: out }
}

/** the colours of a JPEG/PNG picture's bytes for this plan; null when the bytes are not a picture sharp can read */
export async function designColours(bytes: Uint8Array, plan: DesignPlan): Promise<DesignColours | null> {
  try {
    // 480 px wide: thin letters of a small label stay letters (at 192 px they blurred into one colour); still a few milliseconds
    // a slide inside a photo (plan.crop): only the slide itself is read, so the regions (fractions of the slide) land on its own pixels
    let img = sharp(bytes, { limitInputPixels: 50_000_000 }).rotate()
    if (plan.crop) {
      const meta = await sharp(await img.toBuffer()).metadata()
      const W = meta.width ?? 0, H = meta.height ?? 0
      const left = Math.max(0, Math.floor(plan.crop.x * W)), top = Math.max(0, Math.floor(plan.crop.y * H))
      img = sharp(await img.toBuffer()).extract({ left, top, width: Math.max(1, Math.min(W - left, Math.round(plan.crop.w * W))), height: Math.max(1, Math.min(H - top, Math.round(plan.crop.h * H))) })
    }
    const { data, info } = await img.resize(480, 480, { fit: 'inside', withoutEnlargement: true }).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true })
    return coloursOfPixels({ width: info.width, height: info.height, data: new Uint8Array(data) }, plan)
  } catch {
    return null
  }
}
