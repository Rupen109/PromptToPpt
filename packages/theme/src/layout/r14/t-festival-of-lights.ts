import { contrastRatio, deepen, fitTable, ground, hexToHsl, hslToHex, initialsOf, inner, isDarkBg, isPie, mix, n2, pal, para, parts, picture, r0, readableOn, reading, seriesStats, shape, solid, splitAttribution, text, textNeed, textWidth, timeLike, wide, type C, type Ctx, type Cover, type Para, type Pt, type R5Set } from './kit'

/**
 * Round 14, Team (festivals and celebrations, 2026-12-18): the compositions of one template, none shared with any other.
 *  · FESTIVAL OF LIGHTS (dark, a FREE DOWNLOAD template)  fol-*  a festival celebration at an office or a school, on a deep indigo night. The signature is LAMPLIGHT:
 *    clay lamps (diyas) drawn from plain shapes, each with a gold flame and a soft glow; rangoli flowers made of petal rings (a quarter of one in the corner of every
 *    content slide, whole ones holding the numbers and the people); a marigold garland (toran) with hanging strands on the cover; arched niches that each hold a lamp;
 *    and a "lamp rule" (a flame between two short lines) under every heading. Marigold and rani pink with gold and peacock teal (made from the design's two colours, so a
 *    brand's own colours carry through), a refined serif heading face.
 * Every word and figure comes from the slide's own content: the festival lives in the sample deck's words and in the colours and shapes, so the template works for any
 * festival or celebration. Everything is a plain PowerPoint shape (ellipses, rounded rectangles, polygons), a picture, a native chart or a native table.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */

// ─────────────────────────── colours ───────────────────────────

const ink = (c: Ctx) => pal(c).textPrimary
const P = (c: Ctx) => pal(c).primary
const A = (c: Ctx) => pal(c).accent
/** the face of a card: the night a step lighter (a dark design), else white warmed by the marigold */
const cardF = (c: Ctx) => (isDarkBg(c) ? mix(ground(c), mix('#FFFFFF', P(c), 0.25), 0.08) : mix('#FFFFFF', P(c), 0.07))
const quiet = (c: Ctx) => deepen(mix(ink(c), ground(c), 0.28), 4.6, cardF(c))
/** marigold, rani pink, gold and peacock teal: each made from the design's primary or accent */
function tones(c: Ctx): string[] {
  const [hp] = hexToHsl(P(c)), [ha, sa] = hexToHsl(A(c))
  const dark = isDarkBg(c)
  return [P(c), A(c), hslToHex(hp + 14, 0.95, dark ? 0.66 : 0.5), hslToHex(ha + 165, Math.min(0.7, Math.max(0.45, sa)), dark ? 0.55 : 0.38)]
}
const tone = (c: Ctx, i: number) => tones(c)[((i % 4) + 4) % 4]!
const gold = (c: Ctx) => tone(c, 2)
/** the flame's bright heart */
const flameCore = (c: Ctx) => mix(gold(c), '#FFFFFF', 0.55)
/** the clay of a lamp: the marigold burnt towards terracotta */
const clay = (c: Ctx) => mix(P(c), '#5A1E0A', 0.42)
const fillOf = (c: Ctx, i: number) => solid(tone(c, i))
const onFill = (c: Ctx, f: string) => readableOn(f, [isDarkBg(c) ? ground(c) : ink(c), '#0B0F1A', '#FFFFFF'], 4.5)
const toneInk = (c: Ctx, i: number, need = 3, on?: string) => deepen(tone(c, i), need, on ?? cardF(c))

// ═══════════════════════════ THE SIGNATURE ═══════════════════════════

/** a flame: a teardrop with its tip up (fractions of its box) */
const FLAME: Pt[] = [[0.5, 0], [0.62, 0.18], [0.78, 0.42], [0.9, 0.64], [0.86, 0.84], [0.7, 0.97], [0.5, 1], [0.3, 0.97], [0.14, 0.84], [0.1, 0.64], [0.22, 0.42], [0.38, 0.18]]
/** a lamp's bowl: the lower half of an ellipse with a pointed spout at the right */
const BOWL: Pt[] = (() => {
  const pts: Pt[] = [[1, 0]]
  for (let k = 1; k < 12; k++) { const t = (Math.PI * k) / 12; pts.push([r0((0.46 + 0.46 * Math.cos(t)) * 1000) / 1000, r0(Math.sin(t) * 1000) / 1000]) }
  pts.push([0, 0])
  return pts
})()
/** a four-point sparkle */
const SPARK: Pt[] = [[0.5, 0], [0.6, 0.4], [1, 0.5], [0.6, 0.6], [0.5, 1], [0.4, 0.6], [0, 0.5], [0.4, 0.4]]

/** A clay lamp (diya), `w` wide, standing on `baseY`: a soft glow, a gold flame with a bright heart, the bowl with a marigold rim and three gold dots. Locked decoration. */
function diya(c: Ctx, cx: number, baseY: number, w: number, o: { glow?: boolean; anim?: boolean } = {}) {
  const bh = w * 0.42, by = baseY - bh
  const fw = w * 0.3, fh = w * 0.56
  const fx = cx - w * 0.04, fy = by - fh + w * 0.05
  if (o.glow !== false) for (const [k, op] of (w >= 120 ? [[2.4, 0.05], [1.6, 0.08], [1.05, 0.12]] : [[1.5, 0.07]]) as [number, number][]) { const d = w * k; shape(c, gold(c), r0(fx - d / 2), r0(fy + fh * 0.45 - d / 2), r0(d), r0(d), { shape: 'ellipse', opacity: op, decorative: true }) }
  shape(c, gold(c), r0(fx - fw / 2), r0(fy), r0(fw), r0(fh), { shape: 'polygon', points: FLAME, decorative: true, ...(o.anim ? { animate: 'accent' as const } : {}) })
  shape(c, flameCore(c), r0(fx - fw * 0.25), r0(fy + fh * 0.42), r0(fw * 0.5), r0(fh * 0.55), { shape: 'polygon', points: FLAME, decorative: true })
  shape(c, clay(c), r0(cx - w / 2), r0(by), r0(w), r0(bh), { shape: 'polygon', points: BOWL, decorative: true })
  shape(c, P(c), r0(cx - w / 2), r0(by - w * 0.04), r0(w * 0.92), r0(Math.max(4, w * 0.08)), { radius: r0(w * 0.04), decorative: true })
  const dd = Math.max(4, r0(w * 0.07))
  for (const f of [0.28, 0.46, 0.64]) shape(c, gold(c), r0(cx - w / 2 + w * f - dd / 2), r0(by + bh * 0.38), dd, dd, { shape: 'ellipse', decorative: true })
}
/** a row of lamps standing on one line */
function lampRow(c: Ctx, x: number, baseY: number, n: number, w: number, gap: number) {
  for (let i = 0; i < n; i++) diya(c, x + w / 2 + i * (w + gap), baseY, w)
}

/**
 * A rangoli flower: rings of petals and dots round a centre, in the four tones. Shapes that would sit wholly off the slide are not drawn. With `hub`, the centre is a
 * solid disc `hub` across (for a number or initials) and the flower is drawn round it. Locked decoration.
 */
function rangoli(c: Ctx, cx: number, cy: number, R: number, o: { opacity?: number; hub?: number; shift?: number; lite?: boolean } = {}) {
  const op = o.opacity ?? 1, sh = o.shift ?? 0
  const put = (fill: string, x: number, y: number, w: number, h: number, rot: number) => {
    if (x + w < -40 || y + h < -40 || x > c.W + 40 || y > c.H + 40) return
    shape(c, fill, r0(x), r0(y), r0(w), r0(h), { shape: 'ellipse', rotation: r0(rot), opacity: op, decorative: true })
  }
  const ring = (r: number, n: number, w: number, h: number, fill: string, off = 0) => {
    for (let k = 0; k < n; k++) {
      const a = (2 * Math.PI * k) / n + off
      put(fill, cx + r * Math.cos(a) - w / 2, cy + r * Math.sin(a) - h / 2, w, h, (a * 180) / Math.PI + 90)
    }
  }
  if (!o.lite) ring(R * 0.95, 24, R * 0.06, R * 0.06, tone(c, 2 + sh))
  ring(R * 0.72, 12, R * 0.15, R * 0.32, tone(c, 0 + sh))
  ring(R * 0.72, 12, R * 0.06, R * 0.06, tone(c, 1 + sh), Math.PI / 12)
  if (o.hub) return
  ring(R * 0.42, 8, R * 0.14, R * 0.3, tone(c, 1 + sh), Math.PI / 8)
  put(tone(c, 3 + sh), cx - R * 0.17, cy - R * 0.17, R * 0.34, R * 0.34, 0)
  put(tone(c, 2 + sh), cx - R * 0.07, cy - R * 0.07, R * 0.14, R * 0.14, 0)
}

/** The night every content slide sits in: a warm glow low in the middle and a quarter rangoli in the top right corner. */
function night(c: Ctx, o: { corner?: boolean } = {}) {
  const d = r0(c.W * 0.7)
  shape(c, P(c), r0(c.W / 2 - d / 2), r0(c.H * 0.78), d, d, { shape: 'ellipse', opacity: isDarkBg(c) ? 0.06 : 0.07, decorative: true, z: -95 })
  if (o.corner !== false) rangoli(c, c.W + 20, -30, 250, { opacity: isDarkBg(c) ? 0.5 : 0.35 })
  for (const [fx, fy, s] of [[0.62, 0.07, 22], [0.7, 0.16, 14], [0.55, 0.13, 12]] as const) shape(c, gold(c), r0(c.W * fx), r0(c.H * fy), s, s, { shape: 'polygon', points: SPARK, opacity: 0.7, decorative: true })
}

/** small spaced capitals */
const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, o.size ?? 18, { uppercase: true, tracking: 2, weight: 700, min: 14, animate: false, color: o.color ?? toneInk(c, 0, 4.5, ground(c)), align: o.align ?? 'left', valign: o.valign ?? 'top' })
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string; min?: number } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 28, { weight: 700, uppercase: false, tracking: 0, min: o.min ?? 20, animate: false, valign: o.valign ?? 'top', align: o.align ?? 'left', color: o.color ?? ink(c) })
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 22, { min: o.min ?? 16, animate: false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.weight ? { weight: o.weight } : {}) })
/** a small note (caption role: deck-wide sizing keeps it apart from the body text) */
const note = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; weight?: number; min?: number } = {}) =>
  text(c, 'caption', ps, x, y, w, h, o.size ?? 18, { min: o.min ?? 14, animate: false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', uppercase: false, tracking: 0, ...(o.weight ? { weight: o.weight } : {}) })
const lead = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; weight?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center' } = {}) =>
  text(c, 'subtitle', [para(t)], x, y, w, h, o.size ?? 28, { min: 20, animate: false, color: o.color ?? ink(c), weight: o.weight ?? 400, valign: o.valign ?? 'top', align: o.align ?? 'left' })

/** the lamp rule: a gold flame between two short marigold lines */
function lampRule(c: Ctx, x: number, y: number, centre = false) {
  const lw = 64, fw = 20, fh = 30
  const x0 = centre ? x - lw - fw / 2 - 14 : x
  shape(c, P(c), x0, y + fh * 0.62, lw, 4, { radius: 2, decorative: true })
  shape(c, gold(c), x0 + lw + 14, y, fw, fh, { shape: 'polygon', points: FLAME, decorative: true })
  shape(c, P(c), x0 + lw + 28 + fw, y + fh * 0.62, lw, 4, { radius: 2, decorative: true })
}
/** The heading of every content slide: the serif title, then the lamp rule. Returns the y under the rule. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; maxH?: number } = {}): number {
  const size = o.size ?? 60
  const need = textNeed(c, 'title', [para(title)], w, size) * 1.06 + 6
  const h = r0(Math.min(o.maxH ?? size * 2.6, Math.max(size * 1.22, need)))
  text(c, 'title', [para(title)], x, y, w, h, size, { lineHeight: 1.08, min: 36, valign: 'top', color: ink(c), uppercase: false, tracking: 0 })
  lampRule(c, x, y + h + 14)
  return y + h + 14 + 30
}

/** a rounded card (a real shape, so the words on it are judged against it) */
const card = (c: Ctx, x: number, y: number, w: number, h: number, o: { fill?: string; radius?: number; stroke?: string } = {}) =>
  shape(c, o.fill ?? cardF(c), r0(x), r0(y), r0(w), r0(h), { radius: o.radius ?? 22, animate: 'card', ...(o.stroke ? { stroke: o.stroke, strokeWidth: 3 } : {}) })

/** a niche with a round-arched top (fractions of its box), for a box `w` wide and `h` tall */
function archPts(w: number, h: number): Pt[] {
  const a = Math.min(1, w / 2 / h)
  const pts: Pt[] = []
  for (let k = 0; k <= 18; k++) { const t = Math.PI + (Math.PI * k) / 18; pts.push([r0((0.5 + 0.5 * Math.cos(t)) * 1000) / 1000, r0(a * (1 + Math.sin(t)) * 1000) / 1000]) }
  pts.push([1, 1], [0, 1])
  return pts
}
const niche = (c: Ctx, x: number, y: number, w: number, h: number, o: { fill?: string; stroke?: string; animate?: boolean } = {}) =>
  shape(c, o.fill ?? cardF(c), r0(x), r0(y), r0(w), r0(h), { shape: 'polygon', points: archPts(w, h), ...(o.stroke ? { stroke: o.stroke, strokeWidth: 4 } : {}), ...(o.animate === false ? { decorative: true } : { animate: 'card' as const }) })

/** a flame as a bullet */
const flameDot = (c: Ctx, x: number, y: number, i = 0, s = 18) => shape(c, tone(c, i === 0 ? 2 : i), r0(x), r0(y), s, r0(s * 1.45), { shape: 'polygon', points: FLAME, decorative: true })

/** the size at which a figure fits on one line in `w` (never above `max`) */
const oneLine = (c: Ctx, t: string, w: number, max: number) => Math.max(28, Math.min(max, Math.floor((max * w * 0.92) / Math.max(1, textWidth(t, max, { font: c.theme.fonts.heading, weight: 700 })))))
/** a pill's width for its words */
const pillW = (c: Ctx, label: string, size: number, pad: number) => r0(textWidth(label, size, { font: c.theme.fonts.body, weight: 700 }) * 1.12 + 2 * pad)
function pill(c: Ctx, label: string, x: number, y: number, o: { size?: number; h?: number; fill?: string; maxW?: number } = {}): number {
  const size = o.size ?? 22, h = o.h ?? r0(size * 2.4)
  const w = Math.min(o.maxW ?? Infinity, pillW(c, label.toUpperCase(), size, 26) + label.length * 3)
  const f = o.fill ?? solid(P(c))
  shape(c, f, r0(x), r0(y), w, h, { radius: r0(h / 2), animate: 'card' })
  text(c, 'caption', [para(label)], x + 12, y, w - 24, h, size, { weight: 700, color: onFill(c, f), valign: 'middle', align: 'center', min: 14, animate: false, uppercase: true, tracking: 1.5 })
  return w
}

/** a marigold garland (toran) along the top edge: a cord, strands of marigolds that hang to different lengths, a leaf between strands */
function toran(c: Ctx, x0: number, x1: number) {
  const leaf = isDarkBg(c) ? hslToHex(135, 0.45, 0.42) : hslToHex(135, 0.5, 0.32)
  shape(c, mix(P(c), clay(c), 0.4), r0(x0), 14, r0(x1 - x0), 8, { radius: 4, decorative: true })
  const step = 132
  const n = Math.floor((x1 - x0) / step)
  for (let i = 0; i <= n; i++) {
    const x = x0 + 40 + i * step
    if (x > x1 - 20) break
    const len = [5, 3, 4, 3][i % 4]!
    for (let k = 0; k < len; k++) shape(c, k % 2 ? gold(c) : P(c), r0(x - 15), r0(24 + k * 26), 30, 30, { shape: 'ellipse', decorative: true })
    shape(c, tone(c, 1), r0(x - 7), r0(24 + len * 26 + 2), 14, 20, { shape: 'polygon', points: FLAME.map(([a, b]) => [a, 1 - b] as Pt), decorative: true })
    shape(c, leaf, r0(x + step / 2 - 14), 20, 28, 54, { shape: 'polygon', points: [[0, 0], [1, 0], [0.5, 1]], decorative: true })
  }
}

/** the slide's photo in an arch window with a marigold outline; without one, the window holds a rangoli. Returns nothing. */
function archWindow(c: Ctx, x: number, y: number, w: number, h: number, photo?: { src: string; alt: string; attribution?: { source: string; license: string; url?: string } }) {
  const o = 18
  shape(c, 'none', r0(x - o), r0(y - o), r0(w + 2 * o), r0(h + 2 * o), { shape: 'polygon', points: archPts(w + 2 * o, h + 2 * o), stroke: mix(P(c), ground(c), 0.15), strokeWidth: 4, decorative: true })
  if (photo) { picture(c, photo, r0(x), r0(y), r0(w), r0(h), { clip: 'arch' }); return }
  niche(c, x, y, w, h, { animate: false })
  rangoli(c, x + w / 2, y + h * 0.55, Math.min(w, h) * 0.42)
}

// ═══════════════════════════ COVERS ═══════════════════════════

/**
 * Title: the marigold garland along the top, the photo in a tall arch window on the right, a row of lit lamps at the foot of the left column. At the left a marigold
 * pill with the subtitle's first short part, the title very large in the serif, the rest of the subtitle under it, the organisation in gold capitals.
 */
function coverTitle(c: Ctx, s: Cover) {
  night(c, { corner: false })
  toran(c, 0, c.W)
  const ps = parts(s.subtitle)
  const org = ps.length >= 2 ? ps[ps.length - 1] : undefined
  const rest = ps.length >= 2 ? ps.slice(0, -1) : ps
  const kicker = rest.length >= 2 && rest[0]!.length <= 30 ? rest[0] : undefined
  const sentence = rest.filter((p) => p !== kicker).join(' · ')
  const aw = 640, ax = c.W - c.M - aw, ay = 230, ah = c.H - ay - 70
  archWindow(c, ax, ay, aw, ah, c.photo)
  rangoli(c, ax - 10, c.H + 40, 190, { opacity: 0.9 })
  const x = c.M, w = ax - 120 - c.M
  const tSize = 108
  const tH = r0(Math.min(380, Math.max(140, textNeed(c, 'title', [para(s.title)], w, tSize) * 1.05 + 10)))
  const sH = sentence ? r0(Math.min(140, textNeed(c, 'subtitle', [para(sentence)], w, 28) + 16)) : 0
  const lampsY = c.H - 70
  const top = 210, room = lampsY - 150 - top
  const block = (kicker ? 92 : 0) + tH + (sH ? 30 + sH : 0) + (org ? 70 : 0)
  let y = r0(top + Math.max(0, (room - block) * 0.45))
  if (kicker) { pill(c, kicker, x, y, { size: 22, maxW: w }); y += 92 }
  text(c, 'title', [para(s.title)], x, y, w, tH, tSize, { lineHeight: 1.04, min: 56, valign: 'top', color: ink(c), uppercase: false, tracking: -0.5 })
  y += tH
  if (sentence) { lead(c, sentence, x, y + 30, w, sH, { size: 28, color: quiet(c) }); y += 30 + sH }
  if (org) caps(c, org, x, y + 34, w, 40, { size: 20, color: deepen(gold(c), 4.5, ground(c)) })
  lampRow(c, x, lampsY, 5, 84, 46)
}

/** Section: a great rangoli on the right half; the section name very large at the left above the lamp rule. */
function coverSection(c: Ctx, s: Cover) {
  night(c, { corner: false })
  rangoli(c, r0(c.W * 0.76), r0(c.H * 0.5), 400)
  const x = c.M, w = r0(c.W * 0.5) - c.M
  const size = 96
  const tH = r0(Math.min(size * 3.2, Math.max(size * 1.2, textNeed(c, 'title', [para(s.title)], w, size) * 1.05 + 8)))
  const sH = s.subtitle ? r0(Math.min(150, textNeed(c, 'subtitle', [para(s.subtitle)], w, 28) + 14)) : 0
  const y = r0((c.H - tH - (sH ? 70 + sH : 0)) / 2)
  text(c, 'title', [para(s.title)], x, y, w, tH, size, { lineHeight: 1.05, min: 48, valign: 'bottom', color: ink(c), uppercase: false, tracking: -0.5 })
  lampRule(c, x, y + tH + 18)
  if (s.subtitle) lead(c, s.subtitle, x, y + tH + 70, w, sH, { size: 28, color: quiet(c) })
  lampRow(c, x, c.H - 70, 4, 76, 44)
}

/** Closing: the photo in a circle wreathed by a rangoli on the left; the closing words very large at the right, each contact line after a small flame, lamps at the foot. */
function coverClosing(c: Ctx, s: Cover) {
  night(c, { corner: false })
  const R = 300, cx = c.M + R + 40, cy = r0(c.H / 2)
  rangoli(c, cx, cy, R * 1.42, { hub: 1 })
  if (c.photo) picture(c, c.photo, cx - R, cy - R, 2 * R, 2 * R, { clip: 'circle' })
  else { shape(c, cardF(c), cx - R, cy - R, 2 * R, 2 * R, { shape: 'ellipse', decorative: true }); diya(c, cx, cy + 110, 220) }
  const x = cx + R * 1.42 + 90, w = c.W - c.M - x
  const ps = parts(s.subtitle).slice(0, 4)
  const size = 100
  const tH = r0(Math.min(340, Math.max(124, textNeed(c, 'title', [para(s.title)], w, size) * 1.05 + 10)))
  const rows = ps.map((p) => Math.min(96, textNeed(c, 'body', [para(p)], w - 50, 24) + 14))
  const total = tH + 70 + rows.reduce((a, b) => a + b + 14, 0)
  let y = Math.max(c.M, r0((c.H - 150 - total) / 2 + 20))
  text(c, 'title', [para(s.title)], x, y, w, tH, size, { lineHeight: 1.04, min: 50, valign: 'bottom', color: ink(c), uppercase: false, tracking: -0.5 })
  lampRule(c, x, y + tH + 16)
  y += tH + 70
  ps.forEach((p, i) => {
    const m = p.match(/^([^:]{2,22}):\s+(.+)$/)
    const runs = m ? [{ text: `${m[1]}: `, bold: true, color: deepen(gold(c), 4.5, ground(c)) }, { text: m[2]! }] : [{ text: p }]
    flameDot(c, x, y + 4, i)
    text(c, 'body', [{ runs }], x + 40, y, w - 40, rows[i]!, 24, { min: 16, animate: false, color: ink(c) })
    y += rows[i]! + 14
  })
  lampRow(c, x, c.H - 60, 4, 70, 40)
}

function coverFol(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The programme as lit rows: each item a card led by a lamp, the number large and faint at the card's right end; two columns past four items. */
function agendaFol(c: Ctx, s: C<'agenda'>) {
  night(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.66) + 36
  const n = s.items.length
  const cols = n <= 5 ? 1 : 2
  const rows = Math.ceil(n / cols)
  const gx = 48, gy = 24
  const cw = (inner(c) - gx * (cols - 1)) / cols
  const rh = Math.min(cols === 1 ? 130 : 170, (c.bottom - y0 - gy * (rows - 1)) / rows)
  const lw = Math.min(80, rh * 0.6)
  const yb = r0(y0 + Math.max(0, (c.bottom - y0 - rows * rh - gy * (rows - 1)) * 0.35))
  s.items.forEach((it, i) => {
    const col = Math.floor(i / rows), row = i % rows
    const x = c.M + col * (cw + gx), y = yb + row * (rh + gy)
    card(c, x, y, cw, rh, { radius: r0(rh / 2) })
    diya(c, x + 30 + lw / 2, y + rh / 2 + lw * 0.42, lw, { glow: false })
    const numW = 96
    text(c, 'metric', [para(n2(i))], x + cw - numW - 26, y, numW, rh, 44, { align: 'right', valign: 'middle', min: 28, animate: false, tracking: 0, color: toneInk(c, i, 3, cardF(c)) })
    const tx = x + 60 + lw, tw = cw - (tx - x) - numW - 40
    if (it.detail && rh >= 96) {
      sub(c, it.label, tx, y + 10, tw, rh * 0.54 - 10, { size: 30, valign: 'bottom', min: 18 })
      body(c, [para(it.detail)], tx, y + rh * 0.54 + 4, tw, rh * 0.46 - 14, { size: 22, min: 15 })
    } else sub(c, it.label, tx, y, tw, rh, { size: 26, valign: 'middle', min: 18 })
  })
}

/** The days as a row of arched niches, each holding a lit lamp, the step's name in a tone and its line under it, all standing on one ledge. */
function timelineFol(c: Ctx, s: C<'timeline'>) {
  night(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.66) + 40
  const n = s.steps.length
  const gap = n > 5 ? 20 : 30
  const nw = (inner(c) - gap * (n - 1)) / n
  const top = y0, nh = c.bottom - 16 - top
  shape(c, mix(P(c), ground(c), 0.45), c.M - 20, c.bottom - 16, inner(c) + 40, 12, { radius: 6, decorative: true })
  const lw = Math.min(96, nw * 0.4)
  const lh = Math.min(96, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], nw - 36, 28))) + 8)
  s.steps.forEach((st, i) => {
    const x = c.M + i * (nw + gap)
    niche(c, x, top, nw, nh, { stroke: mix(tone(c, i), ground(c), 0.35) })
    diya(c, x + nw / 2, top + nw * 0.5 + lw * 0.1, lw)
    const ty = top + nw * 0.5 + lw * 0.1 + 26
    sub(c, st.label, x + 18, ty, nw - 36, lh, { size: 28, align: 'center', color: toneInk(c, i, 4.5, cardF(c)), min: 18 })
    body(c, [para(st.detail)], x + 20, ty + lh + 8, nw - 40, top + nh - (ty + lh + 8) - 20, { size: 23, align: 'center', min: 14 })
  })
}

/** The ideas as rangoli flowers on a garland: a numbered flower each, strung on a dotted cord, the heading and line under each (no cards). */
function pillarsFol(c: Ctx, s: C<'pillars'>) {
  night(c)
  const tw = inner(c) * 0.66
  let y = head(c, s.title, c.M, c.M, tw)
  if (s.intro) {
    const h = Math.min(120, textNeed(c, 'subtitle', [para(s.intro)], tw, 26) + 10)
    lead(c, s.intro, c.M, y + 18, tw, h, { size: 26, color: quiet(c) })
    y += 18 + h
  }
  const n = s.pillars.length
  const cw = inner(c) / n
  const R = r0(Math.min(120, cw * 0.32))
  const hh = Math.min(96, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 50, 28))) + 8)
  const dh = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 60, 22))) + 10
  const block = 2 * R + 30 + hh + 10 + dh
  const cy = r0(y + 30 + R + Math.max(0, (c.bottom - y - 30 - block) * 0.4))
  // the cord between the flowers
  const dotC = mix(gold(c), ground(c), 0.35)
  for (let x = c.M + cw / 2; x <= c.M + inner(c) - cw / 2; x += 26) shape(c, dotC, r0(x - 5), cy - 5, 10, 10, { shape: 'ellipse', decorative: true })
  s.pillars.forEach((p, i) => {
    const cx = c.M + cw * i + cw / 2
    const hub = r0(R * 0.78)
    rangoli(c, cx, cy, R * 1.15, { hub, shift: i })
    const f = fillOf(c, i)
    shape(c, f, cx - hub / 2, cy - hub / 2, hub, hub, { shape: 'ellipse', stroke: ground(c), strokeWidth: 5, animate: 'card' })
    text(c, 'metric', [para(n2(i))], cx - hub / 2, cy - hub / 2, hub, hub, 32, { weight: 700, align: 'center', valign: 'middle', color: onFill(c, f), min: 20, animate: false, uppercase: false, tracking: 0 })
    const ty = cy + R * 1.15 + 26
    sub(c, p.heading, cx - cw / 2 + 25, ty, cw - 50, hh, { size: 28, align: 'center' })
    body(c, [para(p.detail)], cx - cw / 2 + 30, ty + hh + 10, cw - 60, c.bottom - (ty + hh + 10), { size: 22, align: 'center' })
  })
}

/** The table on a card with a marigold header band, fine rules and soft banding, a lamp standing on the card's top edge at the right. */
function tableFol(c: Ctx, s: C<'table'>) {
  night(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.66) + 40
  const room = c.bottom - y0 - 56
  const shares = s.header.map((_, i) => (i === 0 ? 0.85 : 1))
  const t = fitTable(c, s.header, s.rows, inner(c) - 64, room, { max: 36, min: 18, weights: shares })
  const face = cardF(c)
  card(c, c.M, y0, inner(c), t.h + 56)
  const hf = solid(P(c))
  c.els.push({ type: 'table', id: c.id(), x: c.M + 32, y: y0 + 28, width: inner(c) - 64, height: t.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: t.f, columnWidths: t.shares, headerFill: hf, headerColor: onFill(c, hf), rowFill: 'none', altRowFill: mix(face, isDarkBg(c) ? '#FFFFFF' : P(c), 0.05), textColor: ink(c), borderColor: mix(face, ink(c), 0.16), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** Figures in lamplight: each value large in its tone inside a soft round glow with a small lamp under it, the name and note under the glow. */
function metricsFol(c: Ctx, s: C<'metrics'>) {
  night(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.66)
  const n = s.metrics.length
  const cw = inner(c) / n
  const d = r0(Math.min(330, cw - 60))
  const lh = Math.min(96, Math.max(...s.metrics.map((m) => textNeed(c, 'heading', [para(m.label)], cw - 40, 28))) + 8)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(150, Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'body', [para(m.detail)], cw - 56, 21) : 0))) + 10) : 0
  const block = d + 30 + lh + (dh ? 8 + dh : 0)
  const top = r0(y0 + 40 + Math.max(0, (c.bottom - y0 - 40 - block) * 0.5))
  const cy = top + d / 2
  s.metrics.forEach((m, i) => {
    const cx = c.M + cw * i + cw / 2
    const face = mix(cardF(c), tone(c, i), isDarkBg(c) ? 0.1 : 0.08)
    shape(c, tone(c, i), r0(cx - d / 2 - 18), r0(cy - d / 2 - 18), d + 36, d + 36, { shape: 'ellipse', opacity: 0.12, decorative: true })
    shape(c, face, r0(cx - d / 2), top, d, d, { shape: 'ellipse', animate: 'card' })
    text(c, 'metric', [para(m.value)], cx - d * 0.4, cy - d * 0.3, d * 0.8, d * 0.4, oneLine(c, m.value, d * 0.8, 76), { weight: 700, align: 'center', valign: 'middle', min: 32, tracking: -1, color: toneInk(c, i, 3, face) })
    diya(c, cx, cy + d * 0.34, r0(d * 0.24), { glow: false })
    const ly = top + d + 30
    sub(c, m.label, cx - cw / 2 + 20, ly, cw - 40, lh, { size: 28, align: 'center' })
    if (m.detail) body(c, [para(m.detail)], cx - cw / 2 + 28, ly + lh + 8, cw - 56, dh, { size: 21, align: 'center', min: 14 })
  })
}

/** The chart on a card at the left; at the right an arched niche with a lamp at its crown holding the latest figure, then the takeaway after a flame. */
function chartFol(c: Ctx, s: C<'chart'>) {
  night(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.62) + 36
  const cw = r0(inner(c) * 0.62)
  const face = cardF(c)
  card(c, c.M, y0, cw, c.bottom - y0)
  const v = s.series[0]?.values ?? []
  const single = s.chartType === 'bar' && s.series.length === 1
  const at = isPie(s) ? v.indexOf(Math.max(...v)) : Math.min(v.length, s.labels.length) - 1
  const n = isPie(s) ? s.labels.length : s.series.length
  const colors = single ? [mix(P(c), face, 0.5), P(c)] : Array.from({ length: n }, (_, i) => tone(c, i))
  c.els.push({ type: 'chart', id: c.id(), x: c.M + 32, y: y0 + 28, width: cw - 64, height: c.bottom - y0 - 56, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), colors, legend: n > 1 ? 'bottom' : 'none', ...(single && at >= 0 ? { highlight: [s.labels[at]!] } : {}), animation: { type: 'zoom', delay: 200, duration: 700 } } as never)
  const px = c.M + cw + 64, pw = c.W - c.M - px
  let y = y0
  if (at >= 0 && v[at] !== undefined) {
    const cap = isPie(s) ? (s.labels[at] ?? '') : [s.labels[at] ?? '', s.series.length > 1 ? s.series[0]!.name : ''].filter(Boolean).join(' · ')
    const st = seriesStats(s)
    const change = timeLike(s) && st.change !== undefined && Math.abs(st.change) >= 1 ? `${st.change > 0 ? '+' : '−'}${Math.round(Math.abs(st.change))}% · ${s.labels[0]} → ${s.labels[s.labels.length - 1]}` : ''
    const nh = 360 + (change ? 50 : 0)
    niche(c, px, y, pw, nh)
    diya(c, px + pw / 2, y + 128, 84)
    let iy = y + 142
    if (cap) { caps(c, cap, px + 50, iy, pw - 100, 32, { align: 'center', color: toneInk(c, 0, 4.5, face) }); iy += 38 }
    const val = reading(s, v[at]!)
    text(c, 'metric', [para(val)], px + 40, iy, pw - 80, 104, oneLine(c, val, pw - 80, 80), { weight: 700, align: 'center', valign: 'middle', tracking: -1, min: 28, color: deepen(gold(c), 3, face) })
    iy += 108
    if (change) note(c, [para(change)], px + 40, iy, pw - 80, 44, { size: 20, align: 'center', color: ink(c), weight: 600, min: 15, valign: 'middle' })
    y += nh + 40
  }
  flameDot(c, px, y + 8, 0, 22)
  body(c, [para(s.takeaway)], px + 44, y, pw - 44, c.bottom - y, { size: 26, color: ink(c), min: 16 })
}

/** One figure very large in gold beside the photo in an arch window: what it is under it, the context lines after small flames. */
function bigNumberFol(c: Ctx, s: C<'big-number'>) {
  const g = pal(c).background
  if (c.bodyBg !== g) { shape(c, g, 0, 0, c.W, c.H, { decorative: true, z: -100 }); c.bodyBg = g }
  night(c, { corner: false })
  const aw = 600, ax = c.W - c.M - aw, ay = c.M + 30, ah = c.bottom - ay
  archWindow(c, ax, ay, aw, ah, c.photo)
  const x = c.M, w = ax - 110 - c.M
  const y0 = s.title ? head(c, s.title, x, c.M, w, { size: 52, maxH: 140 }) + 10 : c.M
  const n = s.context.length
  const rows = s.context.map((t) => Math.min(110, textNeed(c, 'body', [para(t)], w - 44, 22) + 12))
  const listH = rows.reduce((a, b) => a + b + 10, 0)
  const labelH = Math.min(124, textNeed(c, 'subtitle', [para(s.label)], w, 30) + 12)
  const vh = Math.max(160, c.bottom - listH - (n ? 36 : 0) - labelH - 14 - y0)
  text(c, 'metric', [para(s.value)], x, y0, w, vh, 220, { weight: 400, valign: 'bottom', min: 80, color: deepen(gold(c), 3, ground(c)), tracking: -2, lineHeight: 1 })
  lead(c, s.label, x, y0 + vh + 14, w, labelH, { size: 30 })
  let y = c.bottom - listH + 10
  s.context.forEach((t, i) => {
    flameDot(c, x, y + 4, i + 1)
    body(c, [para(t)], x + 44, y, w - 44, rows[i]!, { size: 22, color: ink(c), min: 15 })
    y += rows[i]! + 10
  })
}
const bigFits = (c: Ctx, s: C<'big-number'>) => wide(c) && s.value.length <= 9

/** The picture in a tall arch window at the left under a short garland; the heading, the first point as a lead and the others after flames at the right. */
function splitFol(c: Ctx, s: C<'split-image-text'>) {
  night(c, { corner: false })
  const aw = 680, ax = c.M, ay = c.M + 20, ah = c.H - ay - 70
  shape(c, 'none', ax - 18, ay - 18, aw + 36, ah + 36, { shape: 'polygon', points: archPts(aw + 36, ah + 36), stroke: mix(P(c), ground(c), 0.15), strokeWidth: 4, decorative: true })
  c.els.push({ type: 'image', id: c.id(), x: ax, y: ay, width: aw, height: ah, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, alt: s.imageAlt, fit: 'cover', clip: 'arch', prompt: s.imagePrompt, ...(s.imageUrl ? { src: s.imageUrl } : {}), ...(s.imageAttribution ? { attribution: s.imageAttribution } : {}), animation: { type: 'kenburns' as const, delay: 0, duration: 24000 } } as never)
  rangoli(c, c.W + 20, -30, 250, { opacity: isDarkBg(c) ? 0.5 : 0.35 })
  const tx = ax + aw + 110, tw = c.W - c.M - tx
  const y0 = head(c, s.title, tx, c.M, tw - 120) + 40
  const [first, ...more] = s.bullets
  if (!first) return
  const room = c.bottom - y0
  const lh = Math.min(more.length ? room * 0.36 : room, textNeed(c, 'subtitle', [para(first)], tw, 32) + 14)
  lead(c, first, tx, y0, tw, lh, { size: 32 })
  if (!more.length) return
  let y = y0 + lh + 30
  const gap = 20
  const needs = more.map((t) => textNeed(c, 'body', [para(t)], tw - 48, 25) + 8)
  const avail = c.bottom - y - gap * (more.length - 1)
  const total = needs.reduce((a, b) => a + b, 0)
  const scale = total > avail ? avail / total : 1
  more.forEach((t, i) => {
    const h = Math.max(34, Math.floor(needs[i]! * scale))
    flameDot(c, tx, y + 6, i + 1)
    body(c, [para(t)], tx + 48, y, tw - 48, h, { size: 25, color: ink(c) })
    y += h + gap
  })
}

/** Two sides as two cards, each under a tone band with its heading and a lamp on the band's edge, flames as bullets; a marigold strand hangs between them. */
function comparisonFol(c: Ctx, s: C<'comparison'>) {
  night(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.66) + 40
  const gap = 110, cw = (inner(c) - gap) / 2
  const pad = 40, bandH = 104
  const listNeed = (b: string[]) => b.reduce((a, t) => a + textNeed(c, 'body', [para(t)], cw - 2 * pad - 44, 25) + 24, 0)
  const h = Math.min(c.bottom - y0, Math.max(520, bandH + 40 + Math.max(listNeed(s.left.bullets), listNeed(s.right.bullets)) + 30))
  const top = r0(y0 + (c.bottom - y0 - h) * 0.4)
  ;[s.left, s.right].forEach((side, i) => {
    const x = c.M + i * (cw + gap)
    card(c, x, top, cw, h)
    const f = fillOf(c, i)
    shape(c, f, r0(x), top, r0(cw), bandH, { radius: 22, animate: 'card' })
    shape(c, f, r0(x), top + bandH - 24, r0(cw), 24, { decorative: true })
    sub(c, side.heading, x + pad, top, cw - 2 * pad - 90, bandH, { size: 32, valign: 'middle', color: onFill(c, f) })
    diya(c, x + cw - 70, top + bandH - 14, 70, { glow: false })
    const room = h - bandH - 60
    const needs = side.bullets.map((t) => textNeed(c, 'body', [para(t)], cw - 2 * pad - 44, 25) + 6)
    const tot = needs.reduce((a, b) => a + b, 0) + 24 * (needs.length - 1)
    const scale = tot > room ? (room - 24 * (needs.length - 1)) / (tot - 24 * (needs.length - 1)) : 1
    let y = top + bandH + 34
    side.bullets.forEach((t, j) => {
      const hh = Math.max(30, Math.floor(needs[j]! * scale))
      flameDot(c, x + pad, y + 6, i === 0 ? 0 : 1, 16)
      body(c, [para(t)], x + pad + 40, y, cw - 2 * pad - 40, hh, { size: 25, color: ink(c), min: 14 })
      y += hh + 24
    })
  })
  // the strand between the cards
  const sx = c.M + cw + gap / 2
  const k = Math.max(3, Math.floor((h - 40) / 52))
  for (let j = 0; j < k; j++) shape(c, j % 2 ? gold(c) : P(c), r0(sx - 16), r0(top + 20 + j * 52), 32, 32, { shape: 'ellipse', decorative: true })
}

/** The people as rangoli wreaths: initials on a solid disc inside a ring of petals, the name, the role in tone capitals and the line under each. */
function teamFol(c: Ctx, s: C<'team'>) {
  night(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.66) + 40
  const n = s.people.length
  const cw = inner(c) / n
  const d = r0(Math.min(200, cw - 110))
  const R = d / 2 + d * 0.32
  const nameH = Math.min(84, Math.max(...s.people.map((p) => textNeed(c, 'heading', [para(p.name)], cw - 30, 28))) + 8)
  const roleH = Math.min(70, Math.max(...s.people.map((p) => textNeed(c, 'caption', [para(p.role.toUpperCase())], cw - 30, 17))) + 8)
  const bioH = s.people.some((p) => p.bio) ? Math.min(170, Math.max(...s.people.map((p) => (p.bio ? textNeed(c, 'body', [para(p.bio)], cw - 40, 21) : 0))) + 10) : 0
  const block = 2 * R + 24 + nameH + 4 + roleH + (bioH ? 10 + bioH : 0)
  const top = r0(y0 + Math.max(0, (c.bottom - y0 - block) * 0.4))
  s.people.forEach((p, i) => {
    const cx = c.M + cw * i + cw / 2, cy = top + R
    rangoli(c, cx, cy, R / 0.95 * 0.98, { hub: d, shift: i, lite: n > 3 })
    const f = fillOf(c, i)
    shape(c, f, r0(cx - d / 2), r0(cy - d / 2), d, d, { shape: 'ellipse', stroke: ground(c), strokeWidth: 6, animate: 'card' })
    text(c, 'metric', [para(initialsOf(p.name))], cx - d * 0.4, cy - d * 0.3, d * 0.8, d * 0.6, r0(d * 0.32), { weight: 700, align: 'center', valign: 'middle', color: onFill(c, f), min: 22, animate: false, tracking: 0 })
    let y = cy + R + 24
    sub(c, p.name, cx - cw / 2 + 15, y, cw - 30, nameH, { size: 28, align: 'center' })
    y += nameH + 4
    caps(c, p.role, cx - cw / 2 + 15, y, cw - 30, roleH, { align: 'center', size: 17, color: toneInk(c, i, 4.5, ground(c)) })
    y += roleH + 10
    if (p.bio) body(c, [para(p.bio)], cx - cw / 2 + 20, y, cw - 40, c.bottom - y, { size: 21, align: 'center', min: 14 })
  })
}

/** The words large at the right after a drawn flame, the speaker in gold under a lamp rule; the photo in a circle wreathed by a rangoli on the left. */
function quoteFol(c: Ctx, s: C<'quote'>) {
  const g = pal(c).background
  if (c.bodyBg !== g) { shape(c, g, 0, 0, c.W, c.H, { decorative: true, z: -100 }); c.bodyBg = g }
  night(c, { corner: false })
  const R = 250, cx = c.M + R * 1.4 + 10, cy = r0(c.H / 2)
  rangoli(c, cx, cy, R * 1.4, { hub: 1, shift: 1 })
  if (c.photo) picture(c, c.photo, cx - R, cy - R, 2 * R, 2 * R, { clip: 'circle' })
  else { shape(c, cardF(c), cx - R, cy - R, 2 * R, 2 * R, { shape: 'ellipse', decorative: true }); diya(c, cx, cy + 90, 190) }
  const x = cx + R * 1.4 + 90, w = c.W - c.M - x
  const aH = s.attribution ? 100 : 0
  const qNeed = Math.min(600, textNeed(c, 'quote', [para(s.quote)], w, 46) * 1.08 + 10)
  const markH = 110
  const block = markH + qNeed + 40 + aH
  const top = Math.max(c.M - 10, r0((c.H - block) / 2))
  diya(c, x + 50, top + 86, 100, { glow: true })
  const qy = top + markH
  const qh = Math.min(qNeed, c.bottom - qy - aH)
  text(c, 'quote', [para(s.quote)], x, qy, w, qh, 46, { lineHeight: 1.22, min: 28, valign: 'top', color: ink(c) })
  if (!s.attribution) return
  const [name, role] = splitAttribution(s.attribution)
  const ay = qy + qh + 30
  lampRule(c, x, ay)
  sub(c, name, x, ay + 44, w, 42, { size: 28, color: deepen(gold(c), 4.5, ground(c)) })
  if (role) caps(c, role, x, ay + 88, w, 32, { color: quiet(c) })
}
const quoteFits = (c: Ctx, s: C<'quote'>) => wide(c) && s.quote.length <= 240

export const SET: R5Set = {
  variants: {
    agenda: { 'fol-lamps': { draw: agendaFol, fits: wide } },
    timeline: { 'fol-niches': { draw: timelineFol, fits: wide } },
    pillars: { 'fol-garland': { draw: pillarsFol, fits: wide } },
    table: { 'fol-ledger': { draw: tableFol, fits: wide } },
    metrics: { 'fol-glow': { draw: metricsFol, fits: wide } },
    chart: { 'fol-niche-chart': { draw: chartFol, fits: wide } },
    'big-number': { 'fol-beacon': { draw: bigNumberFol, own: true, fits: bigFits } },
    'split-image-text': { 'fol-window': { draw: splitFol, fits: wide } },
    comparison: { 'fol-twin': { draw: comparisonFol, fits: wide } },
    team: { 'fol-wreaths': { draw: teamFol, fits: wide } },
    quote: { 'fol-blessing': { draw: quoteFol, own: true, fits: quoteFits } },
  },
  covers: { 'fol-cover': { draw: coverFol, fits: wide } },
}
