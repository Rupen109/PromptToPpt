/** Round 18 (2026-12-24): the drawing parts of the later rounds; anything shared by this round's templates is added here */
export * from '../r15/kit'
import { deepen, mix, pal, para, shape, solid, text, textNeed, type Ctx, type Para, type Pt } from '../r15/kit'
import { scaledSize, type TextOpts } from '../primitives'

/** Only measuring, text blocks and geometry live here: every composition and cover stays its own template's. */
export const asPara = (t: string | Para): Para => (typeof t === 'string' ? [para(t)] : t)
export const ink = (c: Ctx) => pal(c).textPrimary
/** supporting words: the ink softened, still readable (4.6:1) on every ground given */
export const quietOn = (c: Ctx, on: string, soft = 0.28) => deepen(mix(ink(c), on, soft), 4.6, on, ink(c))
/** a colour as words on `on` */
export const inkOf = (hex: string, on: string, need = 4.5) => deepen(hex, need, on)

export interface BlockOpts extends TextOpts { size?: number }
export const heading = (c: Ctx, t: string | Para, x: number, y: number, w: number, h: number, o: BlockOpts = {}) =>
  text(c, 'heading', asPara(t), x, y, w, h, o.size ?? 26, { weight: 700, uppercase: false, tracking: 0, min: 18, animate: false, color: ink(c), ...o })
export const words = (c: Ctx, t: string | Para, x: number, y: number, w: number, h: number, o: BlockOpts = {}) =>
  text(c, 'body', asPara(t), x, y, w, h, o.size ?? 20, { min: 16, animate: false, color: ink(c), ...o })
export const small = (c: Ctx, t: string | Para, x: number, y: number, w: number, h: number, o: BlockOpts = {}) =>
  text(c, 'caption', asPara(t), x, y, w, h, o.size ?? 18, { min: 15, animate: false, color: ink(c), ...o })
export const figure = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: BlockOpts = {}) =>
  text(c, 'metric', asPara(t), x, y, w, h, o.size ?? 80, { tracking: -1, valign: 'middle', min: 26, lineHeight: 1, color: ink(c), ...o })
/** a slide's title in its own room (as tall as its words need, up to `maxH`); returns the y under it */
export function titleText(c: Ctx, t: string, x: number, y: number, w: number, o: BlockOpts & { maxH?: number } = {}): number {
  const size = o.size ?? 56
  const h = Math.round(Math.min(o.maxH ?? size * 2.5, Math.max(size * 1.2, textNeed(c, 'title', asPara(t), w, size) * 1.05 + 4)))
  text(c, 'title', asPara(t), x, y, w, h, size, { tracking: -0.5, lineHeight: 1.08, min: 34, valign: 'top', color: ink(c), uppercase: false, ...o })
  return y + h
}

export interface Block { t?: string | undefined; role?: 'title' | 'heading' | 'body' | 'caption' | 'metric' | 'subtitle'; size?: number; gap?: number; o?: TextOpts }
const blockNeed = (c: Ctx, b: Block, w: number) => {
  const role = b.role ?? 'body', size = b.size ?? 20
  if (role === 'metric') return Math.round(scaledSize(role, size) * 1.16)
  // boxes keep a little slack: a fallback font is a touch wider than the measured one
  return Math.round(textNeed(c, role, asPara(b.t!), w * 0.97, size) * 1.04) + 8
}
/** the height a column of text blocks wants at full size */
export const stackNeed = (c: Ctx, blocks: Block[], w: number) => blocks.filter((b) => b.t).reduce((s, b, i) => s + blockNeed(c, b, w) + (i ? (b.gap ?? 8) : 0), 0)
/** Text blocks one under another in a column: each gets the room its words need; when the column is short of room all give way in the same proportion. Returns the y under the last. */
export function stack(c: Ctx, blocks: Block[], x: number, y: number, w: number, h: number, o: { valign?: 'top' | 'middle' | 'bottom'; color?: string; align?: 'left' | 'center' | 'right' } = {}): number {
  const list = blocks.filter((b) => b.t)
  if (!list.length) return y
  const gaps = list.reduce((s, b, i) => s + (i ? (b.gap ?? 8) : 0), 0)
  const needs = list.map((b) => blockNeed(c, b, w))
  const total = needs.reduce((a, b) => a + b, 0)
  const f = Math.min(1, Math.max(0.2, (h - gaps) / total))
  const used = Math.min(h, total * f + gaps)
  let cy = y + (o.valign === 'middle' ? (h - used) / 2 : o.valign === 'bottom' ? h - used : 0)
  list.forEach((b, i) => {
    if (i) cy += b.gap ?? 8
    const bh = Math.max(24, Math.floor(needs[i]! * f))
    const role = b.role ?? 'body'
    const min = role === 'body' ? 16 : role === 'caption' ? 15 : role === 'metric' ? 26 : role === 'title' ? 40 : 18
    text(c, role, asPara(b.t!), x, Math.round(cy), w, bh, b.size ?? 20, { min, animate: role === 'metric' ? 'metric' : false, uppercase: false, tracking: 0, align: o.align ?? 'left', color: o.color ?? ink(c), ...(role === 'metric' ? { lineHeight: 1, tracking: -1 } : {}), ...(role === 'heading' ? { weight: 700 } : {}), ...b.o })
    cy += bh
  })
  return Math.round(cy)
}
/** Rows of text in a column: each row as tall as its words, the spare room shared between them (up to `maxGap`); `draw` places one row */
export function rows(n: number, need: (i: number) => number, y: number, h: number, o: { gap?: number; maxGap?: number } = {}): { y: number; h: number; gap: number }[] {
  const gap0 = o.gap ?? 16
  const needs = Array.from({ length: n }, (_, i) => need(i))
  const total = needs.reduce((a, b) => a + b, 0)
  const f = Math.min(1, (h - gap0 * (n - 1)) / total)
  const gap = n > 1 ? Math.min(o.maxGap ?? 44, Math.max(gap0, (h - total * f) / (n - 1))) : 0
  let cy = y
  return needs.map((x) => { const r = { y: Math.round(cy), h: Math.floor(x * f), gap }; cy += x * f + gap; return r })
}

/** a slice of a disc (or of a ring, with `hole`: its inner radius as a share of `r`), angles in degrees clockwise from twelve o'clock: one polygon, so it stays one editable shape */
export function slice(c: Ctx, fill: string, cx: number, cy: number, r: number, a0: number, a1: number, o: { hole?: number; opacity?: number; z?: number; animate?: 'card' | 'accent'; /** words sit on it: it counts as their ground */ ground?: boolean } = {}) {
  const steps = Math.max(4, Math.min(o.hole ? 30 : 60, Math.round(Math.abs(a1 - a0) / 5)))
  const at = (deg: number, f: number): [number, number] => { const a = ((deg - 90) * Math.PI) / 180; return [0.5 + (Math.cos(a) * f) / 2, 0.5 + (Math.sin(a) * f) / 2] }
  const outer = Array.from({ length: steps + 1 }, (_, i) => at(a0 + ((a1 - a0) * i) / steps, 1))
  const inner: [number, number][] = o.hole ? Array.from({ length: steps + 1 }, (_, i) => at(a1 - ((a1 - a0) * i) / steps, o.hole!)) : [[0.5, 0.5]]
  // the box is the slice's own extent (a full-disc box would cover its neighbours when it is selected)
  const all = [...outer, ...inner]
  const x0 = Math.min(...all.map((p) => p[0])), x1 = Math.max(...all.map((p) => p[0])), y0 = Math.min(...all.map((p) => p[1])), y1 = Math.max(...all.map((p) => p[1]))
  const pts = all.map(([x, y]): [number, number] => [(x - x0) / (x1 - x0), (y - y0) / (y1 - y0)])
  shape(c, fill, cx - r + x0 * 2 * r, cy - r + y0 * 2 * r, (x1 - x0) * 2 * r, (y1 - y0) * 2 * r, { shape: 'polygon', points: pts, ...(o.ground ? {} : { decorative: true }), opacity: o.opacity, ...(o.z !== undefined ? { z: o.z } : {}), ...(o.animate ? { animate: o.animate } : {}) })
}
/** a point on a smooth curve through `pts` (Catmull-Rom), t from 0 to 1 over the whole curve */
export function onCurve(pts: readonly Pt[], t: number): Pt {
  const n = pts.length - 1
  const u = Math.max(0, Math.min(n - 1e-6, t * n)), i = Math.floor(u), f = u - i
  const p = (k: number) => pts[Math.max(0, Math.min(n, k))]!
  const g = (a: number, b: number, d: number, e: number) => 0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f * f * f)
  const [a, b, d, e] = [p(i - 1), p(i), p(i + 1), p(i + 2)]
  return [g(a[0], b[0], d[0], e[0]), g(a[1], b[1], d[1], e[1])]
}
/** a smooth line of even thickness through the points, drawn as a few ribbon shapes; `from`/`to` draw part of it */
export function curve(c: Ctx, pts: readonly Pt[], color: string, th: number, o: { from?: number; to?: number; z?: number; opacity?: number } = {}) {
  const from = o.from ?? 0, to = o.to ?? 1
  let pieces = Math.max(1, Math.ceil((pts.length - 1) * (to - from) / 1.5))
  // a piece's box must stay small (< 90,000 px²): a larger one would count as the ground of the words beside the line
  const big = (n: number) => Array.from({ length: n }, (_, k) => k).some((k) => { const q = Array.from({ length: 13 }, (_, i) => onCurve(pts, from + ((to - from) * (k + i / 12)) / n)), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]); return (Math.max(...xs) - Math.min(...xs) + th) * (Math.max(...ys) - Math.min(...ys) + th) > 86000 })
  while (pieces < 48 && big(pieces)) pieces++
  const m = 24
  for (let k = 0; k < pieces; k++) {
    const a = from + ((to - from) * k) / pieces, b = from + ((to - from) * (k + 1)) / pieces + (k < pieces - 1 ? 0.002 : 0)
    const mid = Array.from({ length: m + 1 }, (_, i) => a + ((b - a) * i) / m)
    const side = (s: 1 | -1) => mid.map((t): Pt => { const [x, y] = onCurve(pts, t); const [x1, y1] = onCurve(pts, t - 0.004), [x2, y2] = onCurve(pts, t + 0.004); const l = Math.hypot(x2 - x1, y2 - y1) || 1; return [x + (s * (y2 - y1) * th) / 2 / l, y - (s * (x2 - x1) * th) / 2 / l] })
    const poly = [...side(1), ...side(-1).reverse()]
    const x0 = Math.min(...poly.map((p) => p[0])), x1 = Math.max(...poly.map((p) => p[0])), y0 = Math.min(...poly.map((p) => p[1])), y1 = Math.max(...poly.map((p) => p[1]))
    shape(c, color, x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0), { shape: 'polygon', points: poly.map(([x, y]): [number, number] => [(x - x0) / Math.max(1, x1 - x0), (y - y0) / Math.max(1, y1 - y0)]), decorative: true, ...(o.z !== undefined ? { z: o.z } : {}), ...(o.opacity !== undefined ? { opacity: o.opacity } : {}) })
  }
}
/** a filled dot */
export const dot = (c: Ctx, fill: string, cx: number, cy: number, r: number, o: { stroke?: string; strokeWidth?: number; z?: number } = {}) => shape(c, fill, cx - r, cy - r, r * 2, r * 2, { shape: 'ellipse', decorative: true, ...o })
/** colours for a chart's series (or a pie's slices): the first ones given, then paler steps of the first */
export const chartInks = (c: Ctx, n: number, lead: string[]) => Array.from({ length: Math.max(n, 2) }, (_, i) => lead[i] ?? mix(lead[0]!, c.bodyBg, [0.35, 0.55, 0.2, 0.7][(i - lead.length) % 4]!))
export { solid }
