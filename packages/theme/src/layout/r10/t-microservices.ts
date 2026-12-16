import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { chartEl, contentImage, contrastRatio, fmt, inkOn, inner, mix, n2, pal, para, picture, seriesStats, shape, solid, text, textNeed, withUnit, type Ctx, type Cover, type R5Set } from './kit'
import { fitTable } from '../table-fit'
import { hexToHsl, hslToHex } from '../../color'
import { textWidth } from '../../text-metrics'

/**
 * Round 10, Technology (docs/TEMPLATE_REDESIGN_PLAN.md "Round 4"–"Round 7" rules): the compositions of one template, none shared with any other.
 *  · MICROSERVICES (light)  msh-*  "Service mesh": a warm cream ground and a colourful mesh of service nodes. Every slide shows part of the mesh: chunky coloured circles and
 *    rounded white tiles with a soft offset shadow, joined by thick curved links with port dots, in violet, orange and teal. The cover puts the picture in a circle as one node
 *    of a cluster linked around the title. Whatever a node writes comes from the slide's own words (numbers, labels); decorative nodes carry no words.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
const wide = (c: Ctx) => c.W >= c.H * 1.6
const W = { fits: wide }
/** the type scale enlarges body, caption and heading text (layout/primitives.ts scaledSize); these compositions give every size as the size it is drawn at */
const unscale = (role: TextElement['role'], px: number) => (role === 'body' ? px / 1.4 : role === 'caption' ? px / 1.25 : role === 'heading' || role === 'subtitle' ? px / 1.2 : px)
const T = (c: Ctx, role: TextElement['role'], ps: Para, x: number, y: number, w: number, h: number, px: number, o: NonNullable<Parameters<typeof text>[8]> = {}) => text(c, role, ps, x, y, w, h, unscale(role, px), o)
const need = (c: Ctx, role: TextElement['role'], ps: Para, w: number, px: number) => textNeed(c, role, ps, w, unscale(role, px))

const ink = (c: Ctx) => pal(c).textPrimary
const isDarkBg = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
const quiet = (c: Ctx) => pal(c).textSecondary
/** the teal of the mesh: the primary's hue turned a quarter of the way round, so a recoloured deck keeps three distinct service colours */
function teal(c: Ctx): string {
  const [h] = hexToHsl(pal(c).primary)
  return hslToHex(h + 272, 0.7, isDarkBg(c) ? 0.56 : 0.37)
}
/** the service colours, in order: violet (primary), orange (accent), teal, and a deep ink */
const hue = (c: Ctx, i: number) => [pal(c).primary, pal(c).accent, teal(c), isDarkBg(c) ? mix(ink(c), c.bodyBg, 0.2) : mix(ink(c), pal(c).primary, 0.25)][((i % 4) + 4) % 4]!
/** the white of the tiles (a lighter step of the ground on a dark design) */
const face = (c: Ctx) => (isDarkBg(c) ? mix(c.bodyBg, '#FFFFFF', 0.09) : '#FFFFFF')
/** the chunky offset shadow under every tile */
const shade = (c: Ctx) => mix(c.bodyBg, isDarkBg(c) ? '#000000' : ink(c), isDarkBg(c) ? 0.35 : 0.085)
const edge = (c: Ctx) => mix(ink(c), face(c), 0.87)
/** the largest size (up to `max`) at which a short figure stays on one line in `w` */
const oneLine = (c: Ctx, t: string, w: number, max: number, min = 30) => { let z = max; while (z > min && textWidth(t, z, { font: c.theme.fonts.heading, weight: 700, tracking: -2 }) > w * 0.8) z -= 2; return z }
/** the parts of a subtitle written with separators ("Platform guild · Q3 review") */
const parts = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)
const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'

// ─────────────────────────── the signature ───────────────────────────

/** A thick curved link between two points (a quadratic curve drawn as one filled polygon band: PowerPoint-safe freeform). `bend` pushes its middle sideways. */
function link(c: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, bend = 0, th = 7) {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1
  const qx = (x1 + x2) / 2 - ((y2 - y1) / len) * bend, qy = (y1 + y2) / 2 + ((x2 - x1) / len) * bend
  const N = 20
  const L: [number, number][] = [], R: [number, number][] = []
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t
    const x = u * u * x1 + 2 * u * t * qx + t * t * x2, y = u * u * y1 + 2 * u * t * qy + t * t * y2
    const dx = 2 * u * (qx - x1) + 2 * t * (x2 - qx), dy = 2 * u * (qy - y1) + 2 * t * (y2 - qy)
    const d = Math.hypot(dx, dy) || 1
    const nx = (-dy / d) * (th / 2), ny = (dx / d) * (th / 2)
    L.push([x + nx, y + ny]); R.push([x - nx, y - ny])
  }
  const pts = [...L, ...R.reverse()]
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
  const minX = Math.min(...xs), minY = Math.min(...ys)
  const w = Math.max(1, Math.max(...xs) - minX), h = Math.max(1, Math.max(...ys) - minY)
  shape(c, color, minX, minY, w, h, { shape: 'polygon', points: pts.map(([x, y]) => [Math.round(((x - minX) / w) * 1000) / 1000, Math.round(((y - minY) / h) * 1000) / 1000]), decorative: true })
}
/** a link in a service colour, softened into the ground */
const wire = (c: Ctx, x1: number, y1: number, x2: number, y2: number, i: number, bend = 0, th = 7) => link(c, x1, y1, x2, y2, mix(hue(c, i), c.bodyBg, 0.3), bend, th)
const disc = (c: Ctx, cx: number, cy: number, r: number, fill: string, o: { ring?: number; decorative?: boolean } = {}) =>
  shape(c, fill, cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', ...(o.ring ? { stroke: c.bodyBg, strokeWidth: o.ring } : {}), decorative: o.decorative ?? true })
/** a port: the small dot where a link meets a tile */
const port = (c: Ctx, x: number, y: number, i: number) => disc(c, x, y, 9, hue(c, i), { ring: 4 })
/**
 * A service node: a chunky coloured circle with a ring of the ground round it. With a label (a number or the slide's own short word) the fill is made solid enough for its
 * text; `dot` puts a small hole of the ground in the middle (an unlabelled node's port).
 */
function node(c: Ctx, cx: number, cy: number, r: number, i: number, o: { label?: string; size?: number; dot?: boolean; hollow?: boolean; animate?: boolean } = {}) {
  const fill = o.label ? solid(hue(c, i)) : hue(c, i)
  const ring = Math.max(4, Math.round(r * 0.12))
  if (o.hollow) shape(c, c.bodyBg, cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', stroke: fill, strokeWidth: Math.max(5, Math.round(r * 0.22)), decorative: true })
  else shape(c, fill, cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', stroke: c.bodyBg, strokeWidth: ring, decorative: !o.label, ...(o.label || o.animate ? { animate: 'card' as const } : {}) })
  if (o.dot && !o.label) disc(c, cx, cy, Math.max(5, r * 0.3), c.bodyBg)
  if (o.label) {
    const size = o.size ?? Math.round(r * (o.label.length > 2 ? 0.62 : 0.78))
    T(c, 'metric', [para(o.label)], cx - r + 4, cy - r + 4, 2 * r - 8, 2 * r - 8, size, { color: inkOn(c, fill), weight: 700, align: 'center', valign: 'middle', min: 18, lineHeight: 1, animate: false })
  }
  return fill
}
/** A rounded tile with a chunky offset shadow: white by default, or a service colour (made solid for text). Returns the face colour. */
function tile(c: Ctx, x: number, y: number, w: number, h: number, o: { i?: number; r?: number; drop?: number } = {}) {
  const r = o.r ?? 28
  shape(c, shade(c), x, y + (o.drop ?? 10), w, h, { radius: r, decorative: true })
  const f = o.i !== undefined ? solid(hue(c, o.i)) : face(c)
  shape(c, f, x, y, w, h, { radius: r, animate: 'card', ...(o.i === undefined ? { stroke: edge(c), strokeWidth: 2 } : {}) })
  return f
}

/** a fragment of the mesh: four or five unlabelled nodes and their links inside a box (each slide shows a different part, by `p`) */
const BITS: { n: [number, number, number, number, boolean?][]; l: [number, number, number][] }[] = [
  { n: [[0.08, 0.66, 0.15, 0], [0.4, 0.26, 0.22, 1, true], [0.7, 0.7, 0.13, 2], [0.94, 0.24, 0.09, 3]], l: [[0, 1, -14], [1, 2, 16], [2, 3, -12], [0, 2, 20]] },
  { n: [[0.1, 0.3, 0.1, 2], [0.36, 0.7, 0.2, 0, true], [0.66, 0.28, 0.15, 1], [0.92, 0.68, 0.12, 3]], l: [[0, 1, 14], [1, 2, -16], [2, 3, 14], [1, 3, 18]] },
  { n: [[0.06, 0.5, 0.09, 1], [0.32, 0.28, 0.16, 2], [0.56, 0.72, 0.21, 0, true], [0.88, 0.32, 0.14, 1]], l: [[0, 1, -10], [1, 2, 14], [2, 3, -16], [1, 3, -20]] },
  { n: [[0.1, 0.7, 0.18, 1, true], [0.38, 0.24, 0.12, 0], [0.62, 0.62, 0.1, 3], [0.9, 0.36, 0.2, 2, true]], l: [[0, 1, 14], [1, 2, -12], [2, 3, 12], [1, 3, -22]] },
]
function bit(c: Ctx, x: number, y: number, w: number, h: number, p: number) {
  const b = BITS[p % BITS.length]!
  const at = (k: number) => ({ cx: x + b.n[k]![0] * w, cy: y + b.n[k]![1] * h, r: b.n[k]![2] * h * 1.25 })
  for (const [a, z, bend] of b.l) { const A = at(a), Z = at(z); wire(c, A.cx, A.cy, Z.cx, Z.cy, b.n[z]![3], bend, 6) }
  b.n.forEach((nd, k) => { const A = at(k); node(c, A.cx, A.cy, A.r, nd[3], { dot: !!nd[4] }) })
}
/** the corner fragment of a content slide: top right, beside the heading */
const cornerBit = (c: Ctx, p: number) => bit(c, c.W - c.M - 300, c.M - 24, 300, 150, p)

/** the small mark over every heading: three nodes (violet, orange, teal) on one curved link */
function mark(c: Ctx, x: number, y: number) {
  link(c, x + 10, y + 12, x + 46, y + 12, mix(hue(c, 0), c.bodyBg, 0.45), -8, 4)
  link(c, x + 46, y + 12, x + 82, y + 12, mix(hue(c, 1), c.bodyBg, 0.45), 8, 4)
  ;[0, 1, 2].forEach((i) => disc(c, x + 10 + i * 36, y + 12, i === 1 ? 11 : 9, hue(c, i)))
}
/** The heading of a content slide: the mark, then the title bold and tight in the deck's ink. Returns the y under the title. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; maxH?: number } = {}): number {
  const size = o.size ?? 60
  const ps = [para(title)]
  const h = Math.round(Math.min(o.maxH ?? size * 2.5, Math.max(size * 1.2, need(c, 'title', ps, w, size) * 1.05 + 6)))
  mark(c, x, y)
  T(c, 'title', ps, x, y + 40, w, h, size, { color: ink(c), weight: 700, uppercase: false, tracking: -1, lineHeight: 1.06, min: 38, valign: 'top' })
  return y + 40 + h
}
/** a bold label */
const label = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; align?: 'left' | 'center'; valign?: 'top' | 'middle' | 'bottom'; color?: string } = {}) =>
  T(c, 'heading', [para(t)], x, y, w, h, o.size ?? 32, { color: o.color ?? ink(c), weight: 700, uppercase: false, tracking: 0, min: 24, lineHeight: 1.1, align: o.align ?? 'left', valign: o.valign ?? 'top', animate: 'body' })
/** quiet supporting text */
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; align?: 'left' | 'center'; valign?: 'top' | 'middle' | 'bottom'; weight?: number; min?: number; byParagraph?: boolean } = {}) =>
  T(c, 'body', ps, x, y, w, h, o.size ?? 26, { color: o.color ?? quiet(c), min: o.min ?? 22, align: o.align ?? 'left', valign: o.valign ?? 'top', animate: o.byParagraph ? undefined : false, ...(o.byParagraph ? { byParagraph: true } : {}), ...(o.weight ? { weight: o.weight } : {}) })
/** a small note (under a figure, inside a tile) */
const note = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; align?: 'left' | 'center'; valign?: 'top' | 'middle' | 'bottom' } = {}) =>
  T(c, 'caption', [para(t)], x, y, w, h, o.size ?? 22, { color: o.color ?? quiet(c), min: 20, align: o.align ?? 'left', valign: o.valign ?? 'top', animate: false })
/** A capsule chip: a white pill with a coloured node at its left and the words in bold (the cover's kicker and foot, the contacts). Returns its width. */
function chip(c: Ctx, t: string, x: number, y: number, i: number, o: { h?: number; size?: number; maxW?: number } = {}) {
  const h = o.h ?? 62, size = o.size ?? 25
  const tw = textWidth(t, size, { font: c.theme.fonts.body, weight: 700 }) + 16
  const w = Math.round(Math.min(o.maxW ?? 900, tw + h + 34))
  shape(c, shade(c), x, y + 5, w, h, { radius: h / 2, decorative: true })
  shape(c, face(c), x, y, w, h, { radius: h / 2, stroke: edge(c), strokeWidth: 2, animate: 'card' })
  disc(c, x + h / 2, y + h / 2, h * 0.2, hue(c, i))
  T(c, 'caption', [para(t)], x + h - 2, y + 2, w - h - 16, h - 4, size, { color: ink(c), weight: 700, min: 18, valign: 'middle', animate: false })
  return w
}

// ═══════════════════════════ COVERS ═══════════════════════════

type Sat = [dx: number, dy: number, r: number, hue: number, kind?: 'dot' | 'hollow']
/** The cover's cluster: the picture in a circle as the main node (a thick violet ring round it), service nodes round it, every node linked to it and some to each other. */
function cluster(c: Ctx, cx: number, cy: number, D: number, sats: Sat[], extra: [number, number, number][], photo: boolean) {
  const at = (k: number) => ({ x: cx + sats[k]![0] * D, y: cy + sats[k]![1] * D })
  sats.forEach((s, k) => { const p = at(k); wire(c, cx, cy, p.x, p.y, s[3], (k % 2 ? -1 : 1) * D * 0.08, 9) })
  for (const [a, z, bend] of extra) { const A = at(a), Z = at(z); wire(c, A.x, A.y, Z.x, Z.y, sats[z]![3], bend * D, 8) }
  disc(c, cx, cy, D / 2 + 22, hue(c, 0))
  if (photo && c.photo) picture(c, c.photo, cx - D / 2, cy - D / 2, D, D, { clip: 'circle' })
  else {
    disc(c, cx, cy, D / 2, mix(c.bodyBg, hue(c, 0), 0.1))
    shape(c, 'none', cx - D * 0.32, cy - D * 0.32, D * 0.64, D * 0.64, { shape: 'ellipse', stroke: mix(hue(c, 0), c.bodyBg, 0.55), strokeWidth: 5, decorative: true })
    node(c, cx, cy, D * 0.13, 1, { dot: true })
    node(c, cx + D * 0.32 * Math.cos(-0.7), cy + D * 0.32 * Math.sin(-0.7), D * 0.06, 2)
    node(c, cx + D * 0.32 * Math.cos(2.3), cy + D * 0.32 * Math.sin(2.3), D * 0.05, 3)
  }
  sats.forEach((s, k) => { const p = at(k); node(c, p.x, p.y, s[2], s[3], { dot: s[4] === 'dot', hollow: s[4] === 'hollow', animate: true }) })
}

/** Title: a kicker chip, the name very large and bold, a quiet line, the rest of the subtitle as chips along the foot; the picture as the main node of a cluster at the right. */
function coverTitle(c: Ctx, s: Cover) {
  const D = Math.round(c.H * 0.5), pcx = Math.round(c.W * 0.735), pcy = Math.round(c.H * 0.47)
  cluster(c, pcx, pcy, D, [[-0.54, -0.42, 64, 1, 'dot'], [0.5, -0.5, 42, 2], [0.68, 0.06, 22, 0], [0.4, 0.64, 74, 0, 'dot'], [-0.46, 0.58, 30, 3], [-0.86, 0.16, 15, 2]], [[0, 1, -0.16], [3, 2, 0.08], [4, 3, 0.1]], true)
  const ps = parts(s.subtitle)
  const kick = ps.length >= 2 && ps[0]!.length <= 44 ? ps[0]! : ''
  const line = ps.length >= 2 ? ps[1]! : (ps[0] ?? '')
  const foot = ps.length >= 3 ? ps.slice(2, 5) : []
  const x = c.M, tw = Math.round(pcx - D / 2 - 140 - x)
  if (kick) chip(c, kick, x, Math.round(c.H * 0.17), 1, { maxW: tw })
  const ty = Math.round(c.H * 0.26), th = Math.round(c.H * 0.32)
  T(c, 'title', [para(s.title)], x, ty, tw, th, 116, { color: ink(c), weight: 700, uppercase: false, tracking: -2, lineHeight: 1.02, valign: 'bottom', min: 52 })
  if (line) body(c, [para(line)], x, ty + th + 28, Math.min(tw, 880), 140, { size: 34, min: 24 })
  let fx = x
  foot.forEach((f, i) => { if (fx < x + tw - 120) fx += chip(c, f, fx, c.bottom - 64, [0, 2, 3][i]!, { maxW: x + tw + 60 - fx }) + 16 })
}

/** Section: the section name large at the left over the heading mark, its line under it; a smaller cluster at the right (the picture as its main node when there is one). */
function coverSection(c: Ctx, s: Cover) {
  const D = Math.round(c.H * 0.44), pcx = Math.round(c.W * 0.76), pcy = Math.round(c.H * 0.5)
  cluster(c, pcx, pcy, D, [[-0.56, -0.5, 46, 2, 'dot'], [0.52, -0.56, 30, 1], [0.6, 0.52, 58, 1, 'dot'], [-0.5, 0.6, 24, 0]], [[0, 1, -0.2], [3, 2, 0.14]], !!c.photo)
  const x = c.M, tw = Math.round(pcx - D / 2 - 150 - x)
  const size = 100
  const th = Math.round(Math.min(size * 3.2, Math.max(size * 1.2, need(c, 'title', [para(s.title)], tw, size) * 1.05 + 6)))
  const sh = s.subtitle ? Math.min(160, need(c, 'body', [para(s.subtitle)], tw * 0.9, 30) + 10) : 0
  const total = 44 + th + (sh ? 30 + sh : 0)
  const y = Math.max(c.M, Math.round(c.H * 0.48 - total / 2))
  mark(c, x, y)
  T(c, 'title', [para(s.title)], x, y + 44, tw, th, size, { color: ink(c), weight: 700, uppercase: false, tracking: -2, lineHeight: 1.04, min: 48, valign: 'top' })
  if (s.subtitle) body(c, [para(s.subtitle)], x, y + 44 + th + 30, tw * 0.9, sh, { size: 30, min: 22 })
}

/** Closing: the closing words very large at the left; the contact lines under them, each on a coloured node, the nodes joined by one curved link; the cluster at the right. */
function coverClosing(c: Ctx, s: Cover) {
  const D = Math.round(c.H * 0.48), pcx = Math.round(c.W * 0.75), pcy = Math.round(c.H * 0.48)
  cluster(c, pcx, pcy, D, [[-0.5, -0.56, 40, 2], [0.56, -0.44, 64, 1, 'dot'], [0.62, 0.5, 26, 3], [-0.36, 0.66, 56, 0, 'dot'], [-0.62, -0.16, 16, 1]], [[1, 2, 0.12], [3, 2, -0.1]], true)
  const x = c.M, tw = Math.round(pcx - D / 2 - 140 - x)
  const ps = parts(s.subtitle).slice(0, 4)
  const rh = 70
  const listH = ps.length * rh
  const ly = c.bottom - listH
  const tBottom = ps.length ? ly - 60 : Math.round(c.H * 0.7)
  const th = Math.round(Math.min(tBottom - c.M - 60, need(c, 'title', [para(s.title)], tw, 124) * 1.04 + 6))
  mark(c, x, tBottom - th - 50)
  T(c, 'title', [para(s.title)], x, tBottom - th, tw, th, 124, { color: ink(c), weight: 700, uppercase: false, tracking: -2, lineHeight: 1.02, valign: 'bottom', min: 52 })
  if (ps.length > 1) link(c, x + 14, ly + rh / 2, x + 14, ly + (ps.length - 1) * rh + rh / 2, mix(hue(c, 0), c.bodyBg, 0.55), 10, 4)
  ps.forEach((p, i) => {
    const y = ly + i * rh
    node(c, x + 14, y + rh / 2, 14, [0, 1, 2, 3][i]!)
    const m = p.match(/^([^:]{2,24}):\s+(.+)$/)
    const runs = m ? [{ text: `${m[1]!}  `, bold: true, color: ink(c) }, { text: m[2]!, color: quiet(c) }] : [{ text: p, color: ink(c) }]
    T(c, 'body', [{ runs }], x + 48, y + 4, tw + 60 - 48, rh - 8, 30, { color: ink(c), min: 22, valign: 'middle', animate: 'body' })
  })
}

function coverMsh(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The contents as a route through the mesh: white tiles in one or two rows, run like a snake, each led by a numbered service node; curved links with ports join each tile to the next. */
function agendaMsh(c: Ctx, s: C<'agenda'>) {
  cornerBit(c, 0)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.66, { maxH: 170 }) + 50
  const n = s.items.length
  const rows = n > 4 ? 2 : 1
  const cols = Math.ceil(n / rows)
  const gx = 84, gy = 64
  const tw = (inner(c) - gx * (cols - 1)) / cols
  const room = c.bottom - 10 - y0
  const th = Math.min(rows === 1 ? 380 : 300, (room - gy * (rows - 1)) / rows)
  const top = y0 + Math.max(0, (room - (th * rows + gy * (rows - 1))) * 0.4)
  const pos = (i: number) => { const r = Math.floor(i / cols), k = i % cols; const col = r % 2 === 0 ? k : cols - 1 - k; return { x: c.M + col * (tw + gx), y: top + r * (th + gy), r } }
  // the links first, under the tiles
  for (let i = 0; i < n - 1; i++) {
    const a = pos(i), b = pos(i + 1)
    if (a.r === b.r) {
      const ltr = b.x > a.x
      const x1 = ltr ? a.x + tw : a.x, x2 = ltr ? b.x : b.x + tw
      wire(c, x1, a.y + th / 2, x2, b.y + th / 2, i + 1, i % 2 ? 18 : -18, 8)
      port(c, x1, a.y + th / 2, i); port(c, x2, b.y + th / 2, i + 1)
    } else {
      wire(c, a.x + tw / 2, a.y + th, b.x + tw / 2, b.y, i + 1, 22, 8)
      port(c, a.x + tw / 2, a.y + th, i); port(c, b.x + tw / 2, b.y, i + 1)
    }
  }
  const r = 32, pad = 28
  const lh = Math.min(rows === 1 ? 130 : 96, Math.max(...s.items.map((it) => need(c, 'heading', [para(it.label)], tw - 2 * pad, 36))) + 8)
  s.items.forEach((it, i) => {
    const p = pos(i)
    tile(c, p.x, p.y, tw, th)
    node(c, p.x + pad + r, p.y + pad + r, r, i, { label: n2(i), size: 26 })
    const ty = p.y + pad + 2 * r + 18
    label(c, it.label, p.x + pad, ty, tw - 2 * pad, lh, { size: 36 })
    if (it.detail) body(c, [para(it.detail)], p.x + pad, ty + lh + 6, tw - 2 * pad, p.y + th - pad + 8 - (ty + lh + 6), { size: 28, min: 20 })
  })
}

/** The figures as coloured service tiles, staggered up and down and joined by curved links with ports: the figure very large, its name, its note. */
function metricsMsh(c: Ctx, s: C<'metrics'>) {
  cornerBit(c, 1)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.66, { maxH: 170 }) + 40
  const n = s.metrics.length
  const gap = n > 3 ? 64 : 90
  const cw = (inner(c) - gap * (n - 1)) / n
  const pad = 36
  const stagger = 56
  const lh = Math.min(100, Math.max(...s.metrics.map((m) => need(c, 'heading', [para(m.label)], cw - 2 * pad, 30))) + 8)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(120, Math.max(...s.metrics.map((m) => (m.detail ? need(c, 'caption', [para(m.detail)], cw - 2 * pad, 24) : 0))) + 8) : 0
  const room = c.bottom - 14 - y0 - stagger
  const ch = Math.min(room, Math.max(pad + 150 + 24 + lh + (dh ? 10 + dh : 0) + pad, room * 0.78))
  const top = y0 + Math.max(0, (room - ch) * 0.4)
  const Y = (i: number) => top + (i % 2 ? stagger : 0)
  for (let i = 0; i < n - 1; i++) {
    const x1 = c.M + i * (cw + gap) + cw, x2 = x1 + gap
    const ya = Y(i) + ch * 0.36, yb = Y(i + 1) + ch * 0.36
    wire(c, x1, ya, x2, yb, i + 1, 0, 9)
    port(c, x1, ya, i); port(c, x2, yb, i + 1)
  }
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + gap), y = Y(i)
    const f = tile(c, x, y, cw, ch, { i })
    const fg = inkOn(c, f)
    disc(c, x + cw - pad - 10, y + pad + 10, 12, mix(f, fg, 0.35))
    T(c, 'metric', [para(m.value)], x + pad, y + pad + 30, cw - 2 * pad, 120, oneLine(c, m.value, cw - 2 * pad, 92), { color: fg, weight: 700, tracking: -2, valign: 'middle', min: 38, lineHeight: 1 })
    const ly = y + ch - pad - (dh ? dh + 10 : 0) - lh
    shape(c, mix(f, fg, 0.4), x + pad, ly - 18, 56, 4, { radius: 2, animate: false })
    label(c, m.label, x + pad, ly, cw - 2 * pad, lh, { size: 30, color: fg })
    if (m.detail) note(c, m.detail, x + pad, ly + lh + 10, cw - 2 * pad, dh, { color: fg, size: 24 })
  })
}

/** The service map: each layer a soft rounded lane with its name on a coloured pill; its services as white capsule nodes; curved links run from every service to the next lane. */
function architectureMsh(c: Ctx, s: C<'architecture'>) {
  cornerBit(c, 2)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.66, { maxH: 150 }) + 36
  const L = s.layers.length
  const nh = s.note ? 44 : 0
  const gap = L > 3 ? 26 : 34
  const lh = Math.min(170, (c.bottom - y0 - (nh ? nh + 16 : 0) - gap * (L - 1)) / L)
  const pw = 270
  const cx0 = c.M + pw + 40, cwAll = c.W - c.M - 24 - cx0
  const capH = Math.min(84, lh - 30)
  const geo = s.layers.map((ly, li) => {
    const k = ly.items.length, g = 22
    const w = Math.min(360, (cwAll - g * (k - 1)) / k)
    const x0 = cx0 + (cwAll - (w * k + g * (k - 1))) / 2
    const y = y0 + li * (lh + gap)
    return { y, w, items: ly.items.map((_, j) => ({ x: x0 + j * (w + g), cy: y + lh / 2 })) }
  })
  // the lanes, then the links between lanes, then the services on top
  s.layers.forEach((_, li) => shape(c, mix(c.bodyBg, hue(c, li), isDarkBg(c) ? 0.14 : 0.08), c.M, geo[li]!.y, inner(c), lh, { radius: lh / 2, decorative: true }))
  for (let li = 0; li < L - 1; li++) {
    const A = geo[li]!, B = geo[li + 1]!
    A.items.forEach((a, j) => {
      const b = B.items[Math.min(B.items.length - 1, Math.round((j * (B.items.length - 1)) / Math.max(1, A.items.length - 1)))]!
      wire(c, a.x + A.w / 2, a.cy + capH / 2, b.x + B.w / 2, b.cy - capH / 2, li + 1, (j % 2 ? 1 : -1) * 14, 6)
    })
  }
  s.layers.forEach((ly, li) => {
    const g = geo[li]!
    const pf = solid(hue(c, li))
    shape(c, pf, c.M + 14, g.y + (lh - capH) / 2, pw, capH, { radius: capH / 2, animate: 'card' })
    T(c, 'heading', [para(ly.name)], c.M + 38, g.y + (lh - capH) / 2, pw - 48, capH, 30, { color: inkOn(c, pf), weight: 700, uppercase: false, tracking: 0, min: 20, valign: 'middle', animate: false })
    ly.items.forEach((it, j) => {
      const p = g.items[j]!
      const y = p.cy - capH / 2
      shape(c, shade(c), p.x, y + 6, g.w, capH, { radius: capH / 2, decorative: true })
      shape(c, face(c), p.x, y, g.w, capH, { radius: capH / 2, stroke: edge(c), strokeWidth: 2, animate: 'card' })
      disc(c, p.x + capH / 2, p.cy, capH * 0.18, hue(c, li))
      T(c, 'body', [para(it)], p.x + capH - 4, y + 2, g.w - capH - 14, capH - 4, 27, { color: ink(c), weight: 600, min: 20, valign: 'middle', animate: false })
    })
  })
  if (s.note) note(c, s.note, c.M + 14, c.bottom - nh, inner(c) - 28, nh, { valign: 'bottom', size: 24 })
}

/** readings from the chart's own figures: the latest and the change when the labels run in time, else the two largest */
function readings(s: C<'chart'>): { label: string; value: string }[] {
  const v = s.series[0]?.values ?? []
  if (!v.length) return []
  const u = (x: number) => withUnit(fmt(x), s.unit)
  const L = (i: number) => s.labels[i] ?? ''
  if (isPie(s)) {
    const total = v.reduce((a, b) => a + Math.max(0, b), 0) || 1
    return v.map((x, i) => ({ i, x })).sort((a, b) => b.x - a.x).slice(0, 2).map(({ i, x }) => ({ label: L(i), value: `${Math.round((Math.max(0, x) / total) * 100)}%` }))
  }
  const last = Math.min(v.length, s.labels.length) - 1
  const name = s.series.length > 1 ? `${s.series[0]!.name} · ` : ''
  if (last < 1) return [{ label: `${name}${L(0)}`, value: u(v[0]!) }]
  const st = seriesStats(s)
  const out = [{ label: `${name}${L(last)}`, value: u(v[last]!) }]
  if (st.change !== undefined && Number.isFinite(st.change)) out.push({ label: `${L(0)} → ${L(last)}`, value: `${st.change >= 0 ? '+' : '−'}${Math.round(Math.abs(st.change))}%` })
  else out.push({ label: `${name}${L(0)}`, value: u(v[0]!) })
  return out
}
/** The chart on a white tile at the left; at the right, linked to it, the takeaway on a violet tile and two readings of the chart's own figures on orange and teal nodes. */
function chartMsh(c: Ctx, s: C<'chart'>) {
  cornerBit(c, 3)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.66, { maxH: 170 }) + 40
  const cw = Math.round(inner(c) * 0.63)
  const h = c.bottom - 12 - y0
  const px = c.M + cw + 76, pw = c.W - c.M - px
  // the link from the chart to the reading column
  wire(c, c.M + cw, y0 + h * 0.3, px, y0 + 90, 0, -16, 8)
  port(c, c.M + cw, y0 + h * 0.3, 2); port(c, px, y0 + 90, 0)
  tile(c, c.M, y0, cw, h)
  const n = isPie(s) ? s.labels.length : s.series.length
  chartEl(c, s, c.M + 36, y0 + 36, cw - 72, h - 72, { colors: Array.from({ length: n }, (_, i) => hue(c, i)), legend: n > 1 ? 'bottom' : 'none' })
  const rs = readings(s)
  const rH = rs.length ? 150 : 0
  const tkNeed = need(c, 'body', [para(s.takeaway)], pw - 72, 32) + 8
  const tkH = Math.min(h - (rH ? rH + 30 : 0), Math.max(200, tkNeed + 72))
  const f = tile(c, px, y0, pw, tkH, { i: 0 })
  body(c, [para(s.takeaway)], px + 36, y0 + 36, pw - 72, tkH - 72, { size: 32, color: inkOn(c, f), weight: 500, min: 20 })
  if (!rs.length) return
  const ry = y0 + h - rH
  const rw = (pw - 24 * (rs.length - 1)) / rs.length
  rs.forEach((rd, i) => {
    const x = px + i * (rw + 24)
    const rf = tile(c, x, ry, rw, rH, { i: i + 1 })
    const fg = inkOn(c, rf)
    T(c, 'metric', [para(rd.value)], x + 26, ry + 18, rw - 52, 70, oneLine(c, rd.value, rw - 52, 56, 26), { color: fg, weight: 700, tracking: -1, valign: 'middle', min: 26, lineHeight: 1 })
    note(c, rd.label, x + 26, ry + 94, rw - 52, rH - 104, { color: fg, size: 22 })
  })
}

/** The registry: the table on a white tile under a solid violet header, soft tinted rows, the tile hung from the mesh by two links with ports. */
function tableMsh(c: Ctx, s: C<'table'>) {
  cornerBit(c, 0)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.66, { maxH: 170 }) + 44
  const pad = 32
  const shares = s.header.map((_, i) => (i === 0 ? 1.3 : 1))
  const t = fitTable(c, s.header, s.rows, inner(c) - 2 * pad, c.bottom - 12 - y0 - 2 * pad, { max: 34, min: 20, weights: shares })
  const h = t.h + 2 * pad
  const y = y0 + Math.round(Math.max(0, c.bottom - 12 - y0 - h) * 0.3)
  const f = tile(c, c.M, y, inner(c), h)
  const hf = solid(hue(c, 0))
  c.els.push({ type: 'table', id: c.id(), x: c.M + pad, y: y + pad, width: inner(c) - 2 * pad, height: t.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: t.f, columnWidths: t.shares, headerFill: hf, headerColor: inkOn(c, hf), rowFill: 'none', altRowFill: mix(f, hue(c, 0), 0.05), textColor: ink(c), borderColor: mix(ink(c), f, 0.88), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** Two ways of talking: two white tiles, each led by a numbered service node and its heading; a curved link between the tiles; every point on a small coloured node. */
function comparisonMsh(c: Ctx, s: C<'comparison'>) {
  cornerBit(c, 1)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.66, { maxH: 170 }) + 44
  const gap = 110, w = (inner(c) - gap) / 2
  const r = 40, pad = 40
  const bw = w - 2 * pad - 40
  const bNeed = (b: string) => need(c, 'body', [para(b)], bw, 30)
  const sideNeed = (bs: string[]) => bs.reduce((a, b) => a + bNeed(b) + 34, 0)
  const room = c.bottom - 12 - y0
  const h = Math.round(Math.min(room, Math.max(room * 0.6, pad + 2 * r + 40 + Math.max(sideNeed(s.left.bullets), sideNeed(s.right.bullets)) + pad)))
  const top = y0 + Math.round((room - h) * 0.35)
  wire(c, c.M + w, top + h * 0.45, c.M + w + gap, top + h * 0.45, 2, 34, 9)
  port(c, c.M + w, top + h * 0.45, 0); port(c, c.M + w + gap, top + h * 0.45, 2)
  ;[s.left, s.right].forEach((sd, i) => {
    const x = c.M + i * (w + gap)
    const hi = i === 0 ? 0 : 2
    tile(c, x, top, w, h)
    node(c, x + pad + r, top + pad + r, r, hi, { label: n2(i), size: 30 })
    label(c, sd.heading, x + pad + 2 * r + 24, top + pad, w - 2 * pad - 2 * r - 24, 2 * r, { size: 38, valign: 'middle' })
    let y = top + pad + 2 * r + 40
    const per = (top + h - pad - y) / Math.max(1, sd.bullets.length)
    sd.bullets.forEach((b) => {
      const bh = Math.min(per - 4, bNeed(b) + 8)
      disc(c, x + pad + 12, y + 22, 10, hue(c, hi))
      body(c, [para(b)], x + pad + 40, y, bw, bh, { size: 30, color: ink(c) })
      y += Math.max(bh + 16, Math.min(per, bh + 34))
    })
  })
}

/** The steps as hops across the mesh: numbered service nodes on a wave, joined by curved links; each step's name and note in a column under its node. */
function processMsh(c: Ctx, s: C<'process'>) {
  cornerBit(c, 2)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.66, { maxH: 170 })
  const n = s.steps.length, gap = 44
  const cw = (inner(c) - gap * (n - 1)) / n
  const r = n > 4 ? 46 : 54
  const wave = 84
  const lh = Math.min(100, Math.max(...s.steps.map((st) => need(c, 'heading', [para(st.label)], cw - 10, 36))) + 8)
  const dh = Math.max(...s.steps.map((st) => need(c, 'body', [para(st.detail)], cw - 10, 29))) + 8
  const block = 2 * r + wave + 36 + lh + 10 + dh
  const room = c.bottom - (y0 + 50)
  const top = Math.round(y0 + 50 + Math.max(0, (room - block) * 0.45))
  const X = (i: number) => c.M + i * (cw + gap) + r + 6
  const Y = (i: number) => top + r + (i % 2 ? wave : 0)
  for (let i = 0; i < n - 1; i++) wire(c, X(i), Y(i), X(i + 1), Y(i + 1), i + 1, i % 2 ? -40 : 40, 10)
  const textTop = top + 2 * r + wave + 36
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gap)
    // a soft drop from the high nodes to the words, so every column reads as one
    if (i % 2 === 0) shape(c, mix(hue(c, i), c.bodyBg, 0.75), X(i) - 2, Y(i) + r + 6, 4, textTop - 20 - (Y(i) + r + 6), { radius: 2, decorative: true })
    node(c, X(i), Y(i), r, i, { label: n2(i), size: Math.round(r * 0.72) })
    label(c, st.label, x, textTop, cw - 10, lh, { size: 36 })
    body(c, [para(st.detail)], x, textTop + lh + 10, cw - 10, c.bottom - (textTop + lh + 10), { size: 29 })
  })
}

/** The rollout as a track through the mesh: a thick rounded rail, a service node per step on it, and white tiles hung from it above and below in turn. */
function timelineMsh(c: Ctx, s: C<'timeline'>) {
  cornerBit(c, 3)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.66, { maxH: 150 }) + 30
  const n = s.steps.length
  const seg = inner(c) / n
  const tw = Math.min(seg * 1.55, (inner(c) - 40 * (Math.ceil(n / 2) - 1)) / Math.ceil(n / 2))
  const pad = 30
  const kh = 46
  const dNeed = Math.max(...s.steps.map((st) => need(c, 'body', [para(st.detail)], tw - 2 * pad, 29))) + 8
  const cardH = Math.min((c.bottom - y0 - 120) / 2, pad + kh + 8 + dNeed + pad)
  const ly = Math.round(y0 + (c.bottom - y0) / 2)
  shape(c, mix(c.bodyBg, ink(c), isDarkBg(c) ? 0.16 : 0.07), c.M - 10, ly - 16, inner(c) + 20, 32, { radius: 16, animate: 'accent' })
  // each card centred on its node, then pushed apart from its neighbour on the same side and kept on the slide
  const xs = s.steps.map((_, i) => c.M + seg * (i + 0.5) - tw / 2)
  for (const side of [0, 1]) {
    const ids = xs.map((_, i) => i).filter((i) => i % 2 === side)
    ids.forEach((i, k) => { xs[i] = Math.max(xs[i]!, c.M, k ? xs[ids[k - 1]!]! + tw + 40 : -Infinity) })
    for (let k = ids.length - 1; k >= 0; k--) xs[ids[k]!] = Math.min(xs[ids[k]!]!, c.W - c.M - tw, k < ids.length - 1 ? xs[ids[k + 1]!]! - tw - 40 : Infinity)
  }
  s.steps.forEach((st, i) => {
    const cx = c.M + seg * (i + 0.5)
    const up = i % 2 === 0
    const x = xs[i]!
    const y = up ? ly - 46 - cardH : ly + 46
    shape(c, mix(hue(c, i), c.bodyBg, 0.25), cx - 3, up ? y + cardH : ly, 6, up ? ly - (y + cardH) : y - ly, { decorative: true })
    tile(c, x, y, tw, cardH, { r: 24, drop: 8 })
    port(c, cx, up ? y + cardH : y, i)
    node(c, cx, ly, 24, i, { animate: true })
    T(c, 'heading', [para(st.label)], x + pad, y + pad - 4, tw - 2 * pad, kh, 32, { color: solid(hue(c, i)) === hue(c, i) && contrastRatio(hue(c, i), face(c)) >= 4.5 ? hue(c, i) : ink(c), weight: 700, uppercase: false, tracking: 0, min: 20, valign: 'middle', animate: false })
    body(c, [para(st.detail)], x + pad, y + pad + kh + 4, tw - 2 * pad, cardH - 2 * pad - kh - 4, { size: 29, min: 20, color: ink(c) })
  })
}

/** The rules as pods: white tiles, each with a big numbered service node on its top edge; the nodes are linked in an arc over the tiles. The intro beside the heading. */
function pillarsMsh(c: Ctx, s: C<'pillars'>) {
  const tw = inner(c) * (s.intro ? 0.52 : 0.66)
  if (!s.intro) cornerBit(c, 1)
  const y0 = head(c, s.title, c.M, c.M + 10, tw, { maxH: 170 })
  if (s.intro) body(c, [para(s.intro)], c.M + inner(c) * 0.6, c.M + 50, inner(c) * 0.4, 170, { size: 28 })
  const n = s.pillars.length, gap = 40
  const cw = (inner(c) - gap * (n - 1)) / n
  const r = 46, pad = 34
  const top = Math.max(y0 + 50 + r, c.M + 250)
  const hh = Math.min(110, Math.max(...s.pillars.map((p) => need(c, 'heading', [para(p.heading)], cw - 2 * pad, 34))) + 8)
  const dh = Math.max(...s.pillars.map((p) => need(c, 'body', [para(p.detail)], cw - 2 * pad, 28))) + 8
  const ph = Math.min(c.bottom - 12 - top, Math.max((c.bottom - 12 - top) * 0.6, r + 30 + hh + 30 + dh + pad))
  for (let i = 0; i < n - 1; i++) wire(c, c.M + i * (cw + gap) + pad + r, top, c.M + (i + 1) * (cw + gap) + pad + r, top, i + 1, -46, 8)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    tile(c, x, top, cw, ph)
    node(c, x + pad + r, top, r, i, { label: n2(i), size: 34 })
    const iy = top + r + 30
    label(c, p.heading, x + pad, iy, cw - 2 * pad, hh, { size: 34 })
    shape(c, hue(c, i), x + pad, iy + hh + 8, 48, 5, { radius: 3, animate: false })
    body(c, [para(p.detail)], x + pad, iy + hh + 30, cw - 2 * pad, top + ph - pad + 6 - (iy + hh + 30), { size: 28 })
  })
}

/** a picture node: the slide's picture in a circle inside a thick coloured ring, smaller service nodes linked round it */
function photoNode(c: Ctx, cx: number, cy: number, D: number, draw: (x: number, y: number, d: number) => void, sats: Sat[]) {
  sats.forEach((s, k) => wire(c, cx, cy, cx + s[0] * D, cy + s[1] * D, s[3], (k % 2 ? -1 : 1) * D * 0.08, 8))
  disc(c, cx, cy, D / 2 + 20, hue(c, 2))
  draw(cx - D / 2, cy - D / 2, D)
  sats.forEach((s) => node(c, cx + s[0] * D, cy + s[1] * D, s[2], s[3], { dot: s[4] === 'dot', hollow: s[4] === 'hollow' }))
}

/** The team slide: the heading and the points at the left, each point on a service node, the nodes threaded on one curved link; the picture as a big node at the right. */
function splitMsh(c: Ctx, s: C<'split-image-text'>) {
  const D = Math.round(Math.min(c.H * 0.6, inner(c) * 0.36))
  const pcx = c.W - c.M - D / 2 - 40, pcy = Math.round(c.H * 0.52)
  photoNode(c, pcx, pcy, D, (x, y, d) => contentImage(c, s, x, y, d, d, 0, { clip: 'circle' }), [[-0.56, -0.44, 52, 1, 'dot'], [0.4, -0.58, 24, 0], [-0.5, 0.56, 34, 0], [0.42, 0.6, 18, 3]])
  const x = c.M, w = pcx - D / 2 - 130 - x
  const y0 = head(c, s.title, x, c.M + 10, w, { size: 58, maxH: 180 }) + 46
  const n = s.bullets.length
  const gap = 18
  const r = 20
  const heights = s.bullets.map((b, i) => need(c, 'body', [para(b)], w - 64, i === 0 ? 34 : 31) + 10)
  const per = (c.bottom - y0 - gap * (n - 1)) / Math.max(1, n)
  const rows = heights.map((h) => Math.min(per, Math.max(h, 2 * r + 8)))
  const total = rows.reduce((a, b) => a + b, 0) + gap * (n - 1)
  let y = y0 + Math.max(0, (c.bottom - y0 - total) * 0.25)
  const ys = rows.map((h) => { const at = y; y += h + gap; return at })
  if (n > 1) link(c, x + r, ys[0]! + r + 2, x + r, ys[n - 1]! + r + 2, mix(hue(c, 0), c.bodyBg, 0.55), 12, 4)
  s.bullets.forEach((b, i) => {
    node(c, x + r, ys[i]! + r + 2, r, i, { dot: i === 0 })
    body(c, [para(b)], x + 64, ys[i]!, w - 64, rows[i]!, { size: i === 0 ? 34 : 31, color: i === 0 ? ink(c) : quiet(c), ...(i === 0 ? { weight: 600 } : {}), min: 22 })
  })
}

/** One figure very large in violet with its name, the context as chips on service nodes; the picture as a big node of the mesh at the right (a cluster without one). */
function bigNumberMsh(c: Ctx, s: C<'big-number'>) {
  const D = Math.round(c.H * 0.5)
  const pcx = c.W - c.M - D / 2 - 50, pcy = Math.round(c.H * 0.48)
  const sats: Sat[] = [[-0.6, -0.36, 46, 1, 'dot'], [0.36, -0.62, 30, 0], [0.5, 0.56, 54, 1], [-0.44, 0.64, 22, 3]]
  if (c.photo) { const ph = c.photo; photoNode(c, pcx, pcy, D, (x, y, d) => picture(c, ph, x, y, d, d, { clip: 'circle' }), sats) }
  else cluster(c, pcx, pcy, D, sats, [[0, 1, -0.16]], false)
  const x = c.M, w = pcx - D / 2 - 140 - x
  let y = s.title ? head(c, s.title, x, c.M + 10, w, { size: 52, maxH: 140 }) + 10 : c.M + 10
  const n = s.context.length
  const rowH = 78
  const ctxH = n ? n * rowH + 20 : 0
  const lh = Math.min(120, need(c, 'body', [para(s.label)], w, 32) + 10)
  const vh = Math.max(160, c.bottom - ctxH - lh - 24 - y)
  const big = contrastRatio(pal(c).primary, c.bodyBg) >= 3 ? pal(c).primary : ink(c)
  T(c, 'metric', [para(s.value)], x - 6, y, w, vh, 230, { color: big, weight: 700, tracking: -5, valign: 'bottom', min: 80, lineHeight: 1 })
  y += vh + 12
  body(c, [para(s.label)], x, y, w, lh, { size: 32, color: ink(c), weight: 500, min: 22 })
  if (!n) return
  const top = c.bottom - n * rowH
  s.context.forEach((t, i) => {
    const ry = top + i * rowH
    node(c, x + 16, ry + rowH / 2 - 4, 14, [2, 1, 0][i]!)
    body(c, [para(t)], x + 48, ry, w - 48, rowH - 8, { size: 28, min: 20, valign: 'middle' })
  })
}

/** A voice from the team: the picture as a node at the left, the words in a big white speech tile whose tail points at it, the speaker under it on a service node. */
function quoteMsh(c: Ctx, s: C<'quote'>) {
  // a quote slide is given the lighter surface as its ground; this design keeps the cream of every other slide
  const ground = pal(c).background
  if (c.bodyBg !== ground) { shape(c, ground, 0, 0, c.W, c.H, { decorative: true, z: -100 }); c.bodyBg = ground }
  const ph = !!c.photo
  const D = Math.round(c.H * 0.46)
  const pcx = c.M + D / 2 + 40, pcy = Math.round(c.H * 0.46)
  if (ph) { const p = c.photo!; photoNode(c, pcx, pcy, D, (x, y, d) => picture(c, p, x, y, d, d, { clip: 'circle' }), [[-0.2, -0.64, 34, 1, 'dot'], [0.5, 0.6, 26, 0], [-0.3, 0.7, 48, 1], [0.58, -0.5, 16, 3]]) }
  else bit(c, c.M, c.M, 360, 170, 2)
  const x = ph ? pcx + D / 2 + 120 : c.M + inner(c) * 0.12
  const w = c.W - c.M - x - (ph ? 0 : inner(c) * 0.12)
  const ah = s.attribution ? 90 : 0
  const pad = 56
  const room = c.bottom - c.M - ah - 40 - 2 * pad
  let size = 52
  while (size > 34 && need(c, 'title', [para(s.quote)], w - 2 * pad, size) * 1.04 > room) size -= 2
  const qh = Math.min(room, need(c, 'title', [para(s.quote)], w - 2 * pad, size) * 1.06 + 10)
  const th = qh + 2 * pad
  const ty = Math.round(Math.max(c.M, (c.H - th - (ah ? ah + 40 : 0)) / 2))
  tile(c, x, ty, w, th, { r: 40, drop: 12 })
  // the tail: a small triangle from the tile's left edge towards the picture
  if (ph) shape(c, face(c), x - 46, ty + Math.min(th * 0.5, 180) - 30, 50, 60, { shape: 'polygon', points: [[0, 0.5], [1, 0], [1, 1]], decorative: true })
  T(c, 'title', [para(s.quote)], x + pad, ty + pad, w - 2 * pad, qh, size, { color: ink(c), weight: 600, uppercase: false, tracking: -0.5, lineHeight: 1.18, min: 32, valign: 'middle' })
  if (!s.attribution) return
  const ay = ty + th + 40
  node(c, x + 22, ay + 22, 18, 1, { dot: true })
  const m = s.attribution.match(/^([^,—–]+)[,—–]\s*(.+)$/)
  const runs = m ? [{ text: m[1]!.trim(), bold: true, color: ink(c) }, { text: `  ·  ${m[2]!.trim()}`, color: quiet(c) }] : [{ text: s.attribution, bold: true, color: ink(c) }]
  T(c, 'body', [{ runs }], x + 60, ay, w - 60, ah - 10, 28, { color: ink(c), min: 20, valign: 'top', animate: 'body' })
}
const quoteFits = (c: Ctx, s: C<'quote'>) => {
  if (!wide(c)) return false
  const D = Math.round(c.H * 0.46)
  const x = c.photo ? c.M + D + 40 + 120 : c.M + inner(c) * 0.12
  const w = c.W - c.M - x - (c.photo ? 0 : inner(c) * 0.12)
  return need(c, 'title', [para(s.quote)], w - 112, 34) * 1.04 <= c.bottom - c.M - (s.attribution ? 90 : 0) - 40 - 112
}

export const SET: R5Set = {
  variants: {
    agenda: { 'msh-route': { draw: agendaMsh, ...W } },
    metrics: { 'msh-hubs': { draw: metricsMsh, ...W } },
    architecture: { 'msh-lanes': { draw: architectureMsh, ...W } },
    chart: { 'msh-trace': { draw: chartMsh, ...W } },
    table: { 'msh-registry': { draw: tableMsh, ...W } },
    comparison: { 'msh-modes': { draw: comparisonMsh, ...W } },
    process: { 'msh-hops': { draw: processMsh, ...W } },
    timeline: { 'msh-track': { draw: timelineMsh, ...W } },
    pillars: { 'msh-pods': { draw: pillarsMsh, ...W } },
    'split-image-text': { 'msh-team': { draw: splitMsh, ...W } },
    'big-number': { 'msh-pulse': { draw: bigNumberMsh, own: true, ...W } },
    quote: { 'msh-voice': { draw: quoteMsh, own: true, fits: quoteFits } },
  } as never,
  covers: { 'msh-cover': { draw: coverMsh, ...W } },
}
