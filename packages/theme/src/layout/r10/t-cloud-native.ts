import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { contrastRatio, fmt, inner, mix, n2, onBg, pal, para, picture, seriesStats, shape, solid, text, textNeed, withUnit, type Ctx, type Cover, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 10, Technology (2026-12-16): the compositions of one template, none shared with any other (docs/TEMPLATE_REDESIGN_PLAN.md "Round 4" to "Round 7").
 *  · CLOUD NATIVE (light)  cnv-*  a "sky console": a bright white-to-sky ground on every slide, Kubernetes-style clusters of flat-top hexagons (pods and nodes) as the
 *    signature, capsule status chips that carry the deck's own figures, rounded glass cards, sky blue with mint and one warm amber accent, pictures in big rounded windows
 *    (a hexagon window on the split slide).
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
const wide = (c: Ctx) => c.W >= c.H * 1.6
const W = { fits: wide }
const isDarkBg = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
const P = (c: Ctx) => pal(c).primary
const A = (c: Ctx) => pal(c).accent
/** the one warm accent (a status amber), used once a slide at most */
const WARM = '#F59E0B'
/** the ink: a navy so deep it reads as black (made from the primary), else the design's own text colour */
function ink(c: Ctx): string {
  if (isDarkBg(c)) return pal(c).textPrimary
  const d = mix(P(c), '#000000', 0.76)
  return contrastRatio(d, c.bodyBg) >= 10 ? d : pal(c).textPrimary
}
/** the far (sky) end of the ground's gradient: text colours are checked against it, the darker end */
const skyEnd = (c: Ctx) => (isDarkBg(c) ? mix(c.bodyBg, P(c), 0.14) : mix(P(c), '#FFFFFF', 0.88))
/** a colour darkened toward the ink until it reads at `need` on `on` (default: the sky end of the ground) */
function deepen(c: Ctx, hex: string, need: number, on?: string): string {
  const bg = on ?? skyEnd(c)
  let x = hex
  for (let i = 0; i < 16 && contrastRatio(x, bg) < need; i++) x = mix(x, ink(c), 0.12)
  return x
}
const sky = (c: Ctx, need = 4.5, on?: string) => deepen(c, P(c), need, on)
const mint = (c: Ctx, need = 4.5, on?: string) => deepen(c, A(c), need, on)
const quiet = (c: Ctx) => mix(ink(c), c.bodyBg, 0.28)
const rule = (c: Ctx) => mix(P(c), c.bodyBg, 0.7)
const skyT = (c: Ctx, t = 0.84) => mix(P(c), c.bodyBg, t)
const mintT = (c: Ctx, t = 0.82) => mix(A(c), c.bodyBg, t)
/** the face of a glass card: white on the sky ground */
const glassF = (c: Ctx) => (isDarkBg(c) ? mix(c.bodyBg, '#FFFFFF', 0.08) : '#FFFFFF')
/** the parts of a subtitle written with separators ("Platform review 2026 · 3 regions") */
const parts = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)
const isFigure = (p: string) => /^[+−-]?[₹$€£]?\d/.test(p)
const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'

// ═══════════════════════════ THE SIGNATURE ═══════════════════════════

/** The ground of every slide: white at the top left fading to a soft sky at the bottom right, with a faint mint haze low on the left. Locked decoration. */
function ground(c: Ctx) {
  const from = isDarkBg(c) ? c.bodyBg : mix(c.bodyBg, '#FFFFFF', 0.7)
  shape(c, from, 0, 0, c.W, c.H, { decorative: true, z: -95, gradient: { from, to: skyEnd(c), angle: 135 } })
  shape(c, A(c), -c.W * 0.14, c.H * 0.6, c.W * 0.44, c.H * 0.72, { shape: 'ellipse', opacity: 0.06, decorative: true, z: -94 })
}

const SQ3 = Math.sqrt(3)
/** a flat-top hexagon (the same cut as the picture's hexagon clip) */
const HEX: [number, number][] = [[0.25, 0], [0.75, 0], [1, 0.5], [0.75, 1], [0.25, 1], [0, 0.5]]
type HexOpts = { stroke?: string; sw?: number; opacity?: number; deco?: boolean; animate?: 'card' | 'accent' | false }
/** one hexagon centred on (cx, cy) with circumradius r: width 2r, height √3·r */
function hex(c: Ctx, cx: number, cy: number, r: number, fill: string, o: HexOpts = {}) {
  return shape(c, fill, Math.round(cx - r), Math.round(cy - (r * SQ3) / 2), Math.round(2 * r), Math.round(r * SQ3), {
    shape: 'polygon', points: HEX, decorative: o.deco ?? true, animate: o.animate ?? false,
    ...(o.stroke ? { stroke: o.stroke, strokeWidth: o.sw ?? 3 } : {}), ...(o.opacity !== undefined ? { opacity: o.opacity } : {}),
  })
}

/** a pod's look: s sky, m mint, w warm, t sky tint, n mint tint, g white glass with an edge, o an empty outline (a pod still pending) */
type Kind = 's' | 'm' | 'w' | 't' | 'n' | 'g' | 'o'
type Cell = [number, number, Kind]
function pod(c: Ctx, cx: number, cy: number, r: number, k: Kind) {
  if (k === 'o') return hex(c, cx, cy, r, 'none', { stroke: mix(P(c), c.bodyBg, 0.45), sw: Math.max(2, Math.round(r / 14)) })
  if (k === 'g') return hex(c, cx, cy, r, glassF(c), { stroke: rule(c), sw: Math.max(2, Math.round(r / 18)) })
  const fill = { s: P(c), m: A(c), w: WARM, t: skyT(c, 0.66), n: mintT(c, 0.6) }[k]
  return hex(c, cx, cy, r, fill)
}
/** where a cell of a honeycomb sits (axial coordinates, flat-top), with `gap` between neighbours */
const cellAt = (q: number, rr: number, r: number, gap: number): [number, number] => { const s = r + gap / SQ3; return [s * 1.5 * q, s * SQ3 * (rr + q / 2)] }
/** the box a cluster takes, relative to its cell (0, 0) */
function clusterBox(cells: Cell[], r: number, gap: number) {
  const pts = cells.map(([q, rr]) => cellAt(q, rr, r, gap))
  return { x0: Math.min(...pts.map((p) => p[0])) - r, x1: Math.max(...pts.map((p) => p[0])) + r, y0: Math.min(...pts.map((p) => p[1])) - (r * SQ3) / 2, y1: Math.max(...pts.map((p) => p[1])) + (r * SQ3) / 2 }
}
/**
 * A cluster of pods: hexagons laid as a honeycomb. Placed by one corner of its box (`at`: left/right and top/bottom edges) or by its cell (0, 0) (`origin`).
 * Locked decoration; every hexagon is small, so the readability check never mistakes one for the ground behind a text.
 */
function cluster(c: Ctx, cells: Cell[], r: number, at: { left?: number; right?: number; top?: number; bottom?: number; origin?: [number, number] }, gap = Math.max(4, Math.round(r / 6))) {
  const b = clusterBox(cells, r, gap)
  const ox = at.origin ? at.origin[0] : at.left !== undefined ? at.left - b.x0 : (at.right ?? c.W - c.M) - b.x1
  const oy = at.origin ? at.origin[1] : at.top !== undefined ? at.top - b.y0 : (at.bottom ?? c.bottom) - b.y1
  for (const [q, rr, k] of cells) { const [dx, dy] = cellAt(q, rr, r, gap); pod(c, ox + dx, oy + dy, r, k) }
  return { x0: ox + b.x0, x1: ox + b.x1, y0: oy + b.y0, y1: oy + b.y1 }
}
/** the small pod cluster at the top right of every content slide (the deck's mark) */
const CORNER: Cell[] = [[0, 0, 'o'], [1, -1, 't'], [1, 0, 's'], [2, -1, 'g'], [2, 0, 'm'], [3, -2, 'o'], [3, -1, 't']]
const corner = (c: Ctx) => cluster(c, CORNER, 19, { right: c.W - c.M + 6, top: c.M - 30 })

/** a hexagon that holds a short text (a number, an arrow): a real shape filled through solid(), the ink chosen against that fill */
function hexBadge(c: Ctx, cx: number, cy: number, r: number, color: string, label: string, size?: number) {
  const f = solid(color)
  hex(c, cx, cy, r, f, { deco: false, animate: 'card' })
  text(c, 'caption', [para(label)], cx - r * 0.7, cy - (r * SQ3) / 2, r * 1.4, r * SQ3, size ?? Math.round(r * 0.62), { color: onBg(c, f), weight: 800, align: 'center', valign: 'middle', min: 14, animate: false, uppercase: false, tracking: 0 })
}

/** A glass card: a rounded white face with a fine sky edge (a real shape, so the words on it are judged against it). */
function glass(c: Ctx, x: number, y: number, w: number, h: number, o: { radius?: number; fill?: string; edge?: string; animate?: boolean } = {}) {
  return shape(c, o.fill ?? glassF(c), x, y, w, h, { radius: o.radius ?? 28, opacity: 0.92, stroke: o.edge ?? rule(c), strokeWidth: 2, animate: o.animate === false ? false : 'card' })
}

/** a capsule status chip's width for its words */
const chipW = (label: string, size: number, dot: boolean) => Math.round(label.length * size * 0.66 + (dot ? 84 : 56))
/** A capsule status chip: white with a fine edge, a coloured status dot and the words in bold ink. Returns its width. */
function chip(c: Ctx, label: string, x: number, y: number, o: { size?: number; h?: number; dot?: string; fill?: string; color?: string; edge?: string; maxW?: number } = {}): number {
  const size = o.size ?? 20, h = o.h ?? Math.round(size * 2.3), w = Math.min(o.maxW ?? Infinity, chipW(label, size, !!o.dot))
  const f = o.fill ?? glassF(c)
  shape(c, f, x, y, w, h, { radius: Math.round(h / 2), stroke: o.edge ?? rule(c), strokeWidth: 2, animate: 'card' })
  const tx = x + (o.dot ? 48 : 24)
  if (o.dot) {
    shape(c, mix(o.dot, f, 0.7), x + 18, y + h / 2 - 12, 24, 24, { shape: 'ellipse', decorative: true })
    shape(c, o.dot, x + 24, y + h / 2 - 6, 12, 12, { shape: 'ellipse', decorative: true })
  }
  text(c, 'caption', [para(label)], tx, y, x + w - 20 - tx, h, size, { weight: 700, color: o.color ?? deepen(c, ink(c), 4.5, f), valign: 'middle', min: 14, animate: false, uppercase: false, tracking: 0 })
  return w
}

/** small spaced capitals (a kicker, a column name) */
const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, o.size ?? 18, { uppercase: true, tracking: 3, weight: 700, min: 14, animate: false, color: o.color ?? sky(c), align: o.align ?? 'left', valign: o.valign ?? 'top' })

/** The heading of every content slide: an optional kicker after a tiny three-pod mark, then the title in bold navy. Returns the y under the title. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; kicker?: string | undefined; maxH?: number } = {}): number {
  let top = y
  if (o.kicker) {
    cluster(c, [[0, 0, 's'], [1, 0, 'm'], [1, -1, 't']], 9, { left: x, top: top + 2 }, 3)
    caps(c, o.kicker, x + 52, top, w - 52, 32, { valign: 'middle' })
    top += 52
  }
  const size = o.size ?? 58
  const need = textNeed(c, 'title', [para(title)], w, size) * 1.06 + 6
  const h = Math.round(Math.min(o.maxH ?? size * 2.6, Math.max(size * 1.22, need)))
  text(c, 'title', [para(title)], x, top, w, h, size, { weight: 800, lineHeight: 1.06, min: 36, valign: 'top', color: ink(c), uppercase: false, tracking: -0.5 })
  return top + h
}
/** bold sub-heading */
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 26, { weight: 700, uppercase: false, tracking: 0, min: 20, animate: false, valign: o.valign ?? 'top', align: o.align ?? 'left', color: o.color ?? ink(c) })
/** quiet body text */
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 20, { min: o.min ?? 18, animate: false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.weight ? { weight: o.weight } : {}) })
/** a lead sentence (the subtitle role, so the deck's like-text sizing keeps it apart from the smaller body text) */
const lead = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; weight?: number; valign?: 'top' | 'middle' | 'bottom' } = {}) =>
  text(c, 'subtitle', [para(t)], x, y, w, h, o.size ?? 28, { min: 22, animate: false, color: o.color ?? ink(c), weight: o.weight ?? 600, valign: o.valign ?? 'top' })

/** points down a column, each after a small hexagon; heights follow the words and are shared out when they do not all fit */
function hexList(c: Ctx, items: string[], x: number, y: number, w: number, room: number, o: { size?: number; color?: string; kind?: Kind; gap?: number } = {}) {
  const size = o.size ?? 22, gap = o.gap ?? 20
  const tx = x + 40, tw = w - 40
  const needs = items.map((t) => textNeed(c, 'body', [para(t)], tw, size) + 6)
  const fixed = gap * Math.max(0, items.length - 1)
  const total = needs.reduce((a, b) => a + b, 0) + fixed
  const scale = total > room ? (room - fixed) / (total - fixed) : 1
  let yy = y
  items.forEach((t, i) => {
    const h = Math.max(32, Math.floor(needs[i]! * scale))
    pod(c, x + 12, yy + Math.round(size * 0.68), 11, o.kind ?? 'm')
    body(c, [para(t)], tx, yy, tw, h, { size, color: o.color ?? ink(c) })
    yy += h + gap
  })
  return yy
}

/** the slide's picture in a big rounded window with a soft shadow; false when the slide has none */
function windowPic(c: Ctx, x: number, y: number, w: number, h: number, radius = 44) {
  if (!c.photo) return false
  picture(c, c.photo, x, y, w, h, { radius })
  ;(c.els[c.els.length - 1] as { shadow?: string }).shadow = 'soft'
  return true
}
/** the same window with no picture: a sky panel holding a honeycomb of glass pods */
function windowPanel(c: Ctx, x: number, y: number, w: number, h: number, radius = 44) {
  shape(c, skyT(c, 0.5), x, y, w, h, { radius, decorative: true, gradient: { from: skyT(c, 0.4), to: mintT(c, 0.5), angle: 135 } })
  const cells: Cell[] = [[0, 0, 'g'], [1, 0, 'g'], [0, 1, 'o'], [1, -1, 's'], [2, -1, 'g'], [-1, 1, 'g'], [2, 0, 'm'], [-1, 2, 'o'], [0, 2, 'g'], [1, 1, 'o']]
  cluster(c, cells, Math.round(Math.min(w, h) / 9), { origin: [x + w * 0.42, y + h * 0.34] })
}
const photoOrPanel = (c: Ctx, x: number, y: number, w: number, h: number, radius = 44) => windowPic(c, x, y, w, h, radius) || (windowPanel(c, x, y, w, h, radius), false)

/** a title with its last word in sky (the cover's "one year on **Kubernetes**") */
function skyTail(c: Ctx, t: string): Para[number] {
  const w = t.trim().split(/\s+/)
  if (w.length < 2) return { runs: [{ text: t.trim() }] }
  return { runs: [{ text: w.slice(0, -1).join(' ') + ' ' }, { text: w[w.length - 1]!, color: sky(c, 3) }] }
}

// ═══════════════════════════ COVERS ═══════════════════════════

/** the cluster that overlaps a window's corner */
const WINDOW_PODS: Cell[] = [[0, 0, 's'], [1, 0, 'g'], [0, 1, 'm'], [-1, 1, 'g'], [1, -1, 'o'], [-1, 2, 't'], [0, 2, 'o'], [1, 1, 'w']]

/**
 * Title: the reference cover. The picture in a big rounded window on the right half, a honeycomb of pods overlapping its lower-left corner and a status chip on it (the
 * subtitle's share figure, "99.97% uptime"); at the left a kicker chip, the title very large with its last word in sky, the other figures as a row of status chips and the
 * organisation at the foot. The subtitle's parts are sorted by kind: the last is the organisation, ones that start with a figure become chips, a short one the kicker.
 */
function coverTitle(c: Ctx, s: Cover) {
  ground(c)
  const ps = parts(s.subtitle)
  const org = ps.length >= 2 ? ps[ps.length - 1] : undefined
  const rest = ps.length >= 2 ? ps.slice(0, -1) : ps
  const figs = rest.filter((p) => isFigure(p) && p.length <= 26).slice(0, 4)
  const others = rest.filter((p) => !figs.includes(p))
  const kicker = others.find((p) => p.length <= 36)
  const sentence = others.filter((p) => p !== kicker).join(' · ')
  const px = Math.round(c.W * 0.5), py = c.M - 20, pw = c.W - c.M + 20 - px, ph = c.H - 2 * py
  const has = photoOrPanel(c, px, py, pw, ph, 56)
  const onPic = has ? (figs.find((f) => /%/.test(f)) ?? figs[0]) : undefined
  if (onPic) { const cw0 = Math.min(pw - 80, chipW(onPic, 26, true)); chip(c, onPic, px + pw - cw0 - 40, py + 40, { size: 26, dot: A(c), maxW: cw0 }) }
  cluster(c, WINDOW_PODS, 46, { origin: [px - 6, py + ph - 250] })
  const row = figs.filter((f) => f !== onPic)
  const x = c.M, w = px - c.M - 150
  const tSize = 116
  const tH = Math.round(Math.min(380, Math.max(150, textNeed(c, 'title', [para(s.title)], w, tSize) * 1.05 + 8)))
  const sH = sentence ? Math.min(140, textNeed(c, 'subtitle', [para(sentence)], w, 26) + 16) : 0
  const block = (kicker ? 100 : 0) + tH + (sH ? 34 + sH : 0) + (row.length ? 64 + 56 : 0)
  let y = Math.max(c.M + 10, Math.round(c.M + (c.bottom - 90 - c.M - block) * 0.42))
  if (kicker) { chip(c, kicker, x, y, { size: 24, dot: P(c) }); y += 100 }
  text(c, 'title', [skyTail(c, s.title)], x, y, w, tH, tSize, { weight: 800, lineHeight: 1.02, min: 60, valign: 'top', color: ink(c), uppercase: false, tracking: -2 })
  y += tH
  if (sentence) { lead(c, sentence, x, y + 34, w, sH, { size: 26, color: quiet(c), weight: 400 }); y += 34 + sH }
  if (row.length) {
    y += 64
    let cx = x
    row.forEach((f, i) => { if (cx + chipW(f, 24, true) <= x + w + 60) cx += chip(c, f, cx, y, { size: 24, dot: i % 2 ? A(c) : P(c) }) + 18 })
  }
  if (org) {
    cluster(c, [[0, 0, 's'], [1, 0, 'm'], [1, -1, 't']], 10, { left: x, bottom: c.bottom - 8 }, 3)
    text(c, 'caption', [{ runs: [{ text: org, bold: true, color: ink(c) }] }], x + 56, c.bottom - 50, w - 56, 50, 22, { min: 16, animate: false, valign: 'middle', color: ink(c), uppercase: false, tracking: 0 })
  }
}

/** Section: the section name large at the left over its line; a big honeycomb of pods at the right, one of them warm. */
function coverSection(c: Ctx, s: Cover) {
  ground(c)
  const cells: Cell[] = [[0, 0, 's'], [1, 0, 'g'], [0, 1, 'g'], [1, -1, 't'], [2, -1, 'g'], [-1, 1, 'o'], [2, 0, 'm'], [1, 1, 'o'], [-1, 2, 't'], [0, 2, 'w'], [2, 1, 'g'], [3, -1, 'o']]
  const b = cluster(c, cells, 72, { right: c.W - c.M, top: c.M + 40 })
  const x = c.M, w = Math.min(c.W * 0.56, b.x0 - c.M - 60)
  const size = 96
  const tH = Math.round(Math.min(size * 3.2, Math.max(size * 1.2, textNeed(c, 'title', [para(s.title)], w, size) * 1.05 + 6)))
  const sH = s.subtitle ? Math.min(150, textNeed(c, 'subtitle', [para(s.subtitle)], w, 26) + 12) : 0
  const y = Math.round((c.H - tH - (sH ? 36 + sH : 0)) / 2)
  text(c, 'title', [skyTail(c, s.title)], x, y, w, tH, size, { weight: 800, lineHeight: 1.04, min: 48, valign: 'bottom', color: ink(c), uppercase: false, tracking: -1.5 })
  if (s.subtitle) lead(c, s.subtitle, x, y + tH + 36, w, sH, { size: 26, color: quiet(c), weight: 400 })
}

/** Closing: the picture in a rounded window at the left, pods over its upper-right corner; the closing words very large at the right, the contact lines under them as status chips. */
function coverClosing(c: Ctx, s: Cover) {
  ground(c)
  const px = c.M - 20, py = c.M - 20, pw = Math.round(c.W * 0.38), ph = c.H - 2 * py
  photoOrPanel(c, px, py, pw, ph, 56)
  cluster(c, [[0, 0, 'm'], [1, 0, 'g'], [0, 1, 'o'], [1, -1, 's'], [-1, 1, 't'], [1, 1, 'w']], 40, { origin: [px + pw - 10, py + 150] })
  const x = px + pw + 170, w = c.W - c.M - x
  const ps = parts(s.subtitle).slice(0, 4)
  const rowH = 80
  const listH = ps.length * rowH
  const size = 104
  const tH = Math.round(Math.min(360, Math.max(130, textNeed(c, 'title', [para(s.title)], w, size) * 1.05 + 8)))
  const total = tH + (ps.length ? 70 + listH : 0)
  const y = Math.max(c.M, Math.round((c.H - total) / 2))
  text(c, 'title', [skyTail(c, s.title)], x, y, w, tH, size, { weight: 800, lineHeight: 1.03, min: 52, valign: 'bottom', color: ink(c), uppercase: false, tracking: -2 })
  ps.forEach((p, i) => {
    const yy = y + tH + 70 + i * rowH
    const m = p.match(/^([^:]{2,22}):\s+(.+)$/)
    const label = m ? `${m[1]}  ${m[2]}` : p
    const size2 = chipW(label, 24, true) > w ? 20 : 24
    const h = 60, cw = Math.min(w, chipW(label, size2, true))
    const f = glassF(c)
    shape(c, f, x, yy, cw, h, { radius: h / 2, stroke: rule(c), strokeWidth: 2, animate: 'card' })
    shape(c, mix(i === 0 ? A(c) : P(c), f, 0.7), x + 18, yy + h / 2 - 12, 24, 24, { shape: 'ellipse', decorative: true })
    shape(c, i === 0 ? A(c) : P(c), x + 24, yy + h / 2 - 6, 12, 12, { shape: 'ellipse', decorative: true })
    const runs = m ? [{ text: `${m[1]}  `, bold: true, color: sky(c, 4.5, f) }, { text: m[2]!, color: ink(c) }] : [{ text: p, color: ink(c) }]
    text(c, 'caption', [{ runs }], x + 50, yy, cw - 66, h, size2, { min: 16, animate: false, valign: 'middle', color: ink(c), uppercase: false, tracking: 0 })
  })
}

function coverCnv(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The contents as pod rows: each part on a glass capsule led by a numbered hexagon (the last one warm), the heading at the left over a honeycomb of as many pods as parts. */
function agendaCnv(c: Ctx, s: C<'agenda'>) {
  ground(c)
  const lw = Math.round(inner(c) * 0.34)
  head(c, s.title, c.M, c.M, lw, { size: 64, maxH: 320 })
  const n = s.items.length
  const HONEY: Cell[] = [[0, 0, 't'], [1, 0, 'g'], [0, 1, 's'], [1, 1, 'o'], [2, 0, 'm'], [2, 1, 'g'], [0, 2, 'o'], [1, 2, 't']]
  const cells = HONEY.slice(0, Math.max(3, Math.min(8, n))).map((x, i, a) => (i === a.length - 1 ? [x[0], x[1], 'w'] as Cell : x))
  cluster(c, cells, 74, { left: c.M + 10, bottom: c.bottom })
  const x0 = c.M + Math.round(inner(c) * 0.4), rw = c.W - c.M - x0
  const gap = n > 6 ? 14 : 20
  const rh = Math.min(128, (c.bottom - c.M - gap * (n - 1)) / n)
  const y0 = Math.round(c.M + (c.bottom - c.M - (rh * n + gap * (n - 1))) / 2)
  const r = Math.min(40, rh * 0.36)
  s.items.forEach((it, i) => {
    const y = y0 + i * (rh + gap)
    const last = i === n - 1
    glass(c, x0, y, rw, rh, { radius: Math.round(rh / 2) })
    hexBadge(c, x0 + 26 + r, y + rh / 2, r, last ? WARM : P(c), n2(i), 24)
    const tx = x0 + 26 + 2 * r + 30, tw = rw - (tx - x0) - 40
    if (it.detail && rh >= 90) {
      sub(c, it.label, tx, y + 10, tw, rh * 0.5 - 8, { size: 28, valign: 'bottom' })
      body(c, [para(it.detail)], tx, y + rh * 0.5 + 4, tw, rh * 0.5 - 12, { size: 20, min: 16 })
    } else sub(c, it.label, tx, y, tw, rh, { size: 28, valign: 'middle' })
  })
}

/** Figures as nodes: a row of large hexagons joined by small pods, the value inside each (the first node solid sky, the others glass), the name and note under each. */
function metricsCnv(c: Ctx, s: C<'metrics'>) {
  ground(c)
  corner(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.7)
  const n = s.metrics.length
  const cw = inner(c) / n
  const r = Math.round(Math.min(172, (cw - 70) / 2))
  const hh = r * SQ3
  const lh = Math.min(96, Math.max(...s.metrics.map((m) => textNeed(c, 'heading', [para(m.label)], cw - 40, 30))) + 8)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(110, Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'body', [para(m.detail)], cw - 60, 22) : 0))) + 10) : 0
  const block = hh + 40 + lh + (dh ? 10 + dh : 0)
  const top = Math.round(y0 + 50 + Math.max(0, (c.bottom - y0 - 50 - block) * 0.55))
  const cy = top + hh / 2
  // the link the nodes sit on
  shape(c, rule(c), c.M + cw / 2, cy - 2, inner(c) - cw, 4, { radius: 2, decorative: true })
  s.metrics.forEach((m, i) => {
    const cx = c.M + cw * i + cw / 2
    const first = i === 0
    if (i > 0) pod(c, cx - cw / 2, cy, 15, i % 2 ? 'm' : 't')
    const f = first ? solid(P(c)) : glassF(c)
    hex(c, cx, cy, r, f, { deco: false, animate: 'card', ...(first ? {} : { stroke: rule(c), sw: 3 }) })
    text(c, 'metric', [para(m.value)], cx - r * 0.78, cy - 60, r * 1.56, 120, 72, { weight: 800, align: 'center', valign: 'middle', min: 34, tracking: -1, color: first ? onBg(c, f) : sky(c, 3, f) })
    const ly = top + hh + 40
    sub(c, m.label, cx - cw / 2 + 20, ly, cw - 40, lh, { size: 30, align: 'center' })
    if (m.detail) body(c, [para(m.detail)], cx - cw / 2 + 30, ly + lh + 10, cw - 60, dh, { size: 22, align: 'center' })
  })
}

/** a chart figure with its unit: the chart's own, else a short unit in brackets at the end of its title ("(ms)" gives "182 ms") */
function reading(s: C<'chart'>, x: number): string {
  if (s.unit) return withUnit(fmt(x), s.unit)
  const u = s.title.match(/\(([^(),]{1,10})\)\s*$/)?.[1]?.trim()
  if (!u) return fmt(x)
  const cur = u.match(/^([₹$€£])\s*(.*)$/)
  return cur ? `${cur[1]}${fmt(x)}${cur[2] ? ` ${cur[2]}` : ''}` : `${fmt(x)} ${u}`
}
const timeLike = (s: C<'chart'>) => !isPie(s) && /^(Q[1-4]|H[12]|FY|W\d|Week|Month|Year|(19|20)\d\d|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.test((s.labels[0] ?? '').trim())

/** The chart on a wide glass card at the left (sky, mint, then amber series); at the right a glass readout: the latest figure, its change as a status chip, the takeaway. */
function chartCnv(c: Ctx, s: C<'chart'>) {
  ground(c)
  corner(c)
  const range = !isPie(s) && s.labels.length > 1 ? `${s.labels[0]} → ${s.labels[s.labels.length - 1]}` : undefined
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.7, { kicker: range }) + 40
  const cw = Math.round(inner(c) * 0.64)
  glass(c, c.M, y0, cw, c.bottom - y0)
  const v = s.series[0]?.values ?? []
  const n = isPie(s) ? s.labels.length : s.series.length
  const cols = [sky(c, 3, '#FFFFFF'), mint(c, 3, '#FFFFFF'), WARM, mix(P(c), '#FFFFFF', 0.5), ink(c), mix(A(c), '#FFFFFF', 0.4)]
  const single = s.chartType === 'bar' && s.series.length === 1
  const at = isPie(s) ? v.indexOf(Math.max(...v)) : Math.min(v.length, s.labels.length) - 1
  const colors = single ? [mix(P(c), '#FFFFFF', 0.35), WARM] : Array.from({ length: n }, (_, i) => cols[i % cols.length]!)
  c.els.push({ type: 'chart', id: c.id(), x: c.M + 36, y: y0 + 36, width: cw - 72, height: c.bottom - y0 - 72, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), colors, legend: n > 1 ? 'bottom' : 'none', ...(single && at >= 0 ? { highlight: [s.labels[at]!] } : {}), animation: { type: 'zoom', delay: 200, duration: 700 } } as never)
  const px = c.M + cw + 36, pw = c.W - c.M - px
  glass(c, px, y0, pw, c.bottom - y0)
  const pad = 40, ix = px + pad, iw = pw - 2 * pad
  let y = y0 + pad
  const has = at >= 0 && v[at] !== undefined
  if (has) {
    const cap = isPie(s) ? (s.labels[at] ?? '') : [s.series.length > 1 ? s.series[0]!.name : '', s.labels[at] ?? ''].filter(Boolean).join(' · ')
    if (cap) { chip(c, cap, ix, y, { size: 18, dot: P(c), maxW: iw }); y += 70 }
    text(c, 'metric', [para(reading(s, v[at]!))], ix, y, iw, 120, 92, { weight: 800, tracking: -2, valign: 'middle', min: 40, color: sky(c, 3, '#FFFFFF') })
    y += 132
  }
  const st = seriesStats(s)
  if (timeLike(s) && st.change !== undefined && Math.abs(st.change) >= 1) {
    const ch = `${st.change > 0 ? '+' : '−'}${Math.round(Math.abs(st.change))}% · ${s.labels[0]} → ${s.labels[s.labels.length - 1]}`
    chip(c, ch, ix, y, { size: 18, dot: st.change > 0 ? WARM : A(c), fill: mintT(c, 0.88), maxW: iw })
    y += 76
  }
  shape(c, rule(c), ix, y, iw, 2, { decorative: true })
  y += 30
  body(c, [para(s.takeaway)], ix, y, iw, c.bottom - pad - y, { size: 24, color: ink(c), weight: 500, min: 18 })
}

/** status chips made from a table's Total row: each figure with its column's name ("142 nodes", "$94,000 cost / month") */
function totalChips(s: C<'table'>): string[] {
  const row = s.rows.find((r) => /^(total|overall|all)\b/i.test((r[0] ?? '').trim()))
  if (!row) return []
  const lower = (h: string) => (/^[A-Z][a-z]/.test(h) ? h.charAt(0).toLowerCase() + h.slice(1) : h)
  return row.slice(1).map((cell, i) => ({ cell: (cell ?? '').trim(), h: s.header[i + 1] ?? '' })).filter((x) => isFigure(x.cell)).map((x) => (/[A-Za-z]/.test(x.cell) ? x.cell : `${x.cell} ${lower(x.h)}`)).filter((t) => t.length <= 30).slice(0, 5)
}
/** The fleet: the Total row's figures as a row of status chips under the heading, the table on a glass card with a sky header band and the Total row in mint. */
function tableCnv(c: Ctx, s: C<'table'>) {
  ground(c)
  corner(c)
  let y = head(c, s.title, c.M, c.M, inner(c) * 0.66) + 30
  const chips = totalChips(s)
  if (chips.length) {
    let x = c.M
    chips.forEach((t, i) => { const w = chipW(t, 22, true); if (x + w <= c.W - c.M) x += chip(c, t, x, y, { size: 22, dot: [P(c), A(c), P(c), WARM, A(c)][i]! }) + 16 })
    y += 51 + 34
  } else y += 20
  const room = c.bottom - y - 48
  const shares = s.header.map((_, i) => (i === 0 ? (s.header.length > 3 ? 1.4 : 1.2) : 1))
  const t = fitTable(c, s.header, s.rows, inner(c) - 64, room, { max: 40, min: 20, weights: shares })
  glass(c, c.M, y, inner(c), t.h + 48)
  const hf = skyT(c, 0.82)
  const total = s.rows.findIndex((r) => /^(total|overall|all)\b/i.test((r[0] ?? '').trim()))
  const hl = total >= 0 ? s.header.map((_, column) => ({ row: total, column, fill: mintT(c, 0.78) })) : []
  c.els.push({ type: 'table', id: c.id(), x: c.M + 32, y: y + 24, width: inner(c) - 64, height: t.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: t.f, columnWidths: t.shares, headerFill: hf, headerColor: deepen(c, ink(c), 4.5, hf), rowFill: 'none', altRowFill: mix('#FFFFFF', P(c), 0.035), textColor: ink(c), borderColor: rule(c), ...(hl.length ? { highlights: hl } : {}), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** The layers as glass cards, each crowned with a numbered hexagon that shades from sky to mint across the row; a small cluster of pods grows card by card at the foot. */
function pillarsCnv(c: Ctx, s: C<'pillars'>) {
  ground(c)
  corner(c)
  const tw = inner(c) * 0.68
  let y = head(c, s.title, c.M, c.M, tw)
  if (s.intro) {
    const h = Math.min(130, textNeed(c, 'subtitle', [para(s.intro)], tw, 26) + 10)
    lead(c, s.intro, c.M, y + 20, tw, h, { size: 26, color: quiet(c), weight: 400 })
    y += 20 + h
  }
  const n = s.pillars.length
  const gap = 32
  const cw = (inner(c) - gap * (n - 1)) / n
  const r = 50
  const pad = 36
  const hh = Math.min(100, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 2 * pad, 32))) + 8)
  const dh = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 2 * pad, 24))) + 12
  const minTop = Math.round(Math.max(y + 50 + (r * SQ3) / 2, c.M + 330))
  const cardH = Math.min(c.bottom - minTop, Math.max(380, (r * SQ3) / 2 + 26 + hh + 12 + dh + 20 + 70 + 26))
  const top = Math.round(minTop + (c.bottom - minTop - cardH) * 0.5)
  const foot = top + cardH
  const POD: Cell[] = [[0, 0, 's'], [1, 0, 'g'], [1, -1, 'm'], [2, -1, 'o'], [2, 0, 't'], [3, -1, 'g']]
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    const tone = mix(P(c), A(c), n > 1 ? i / (n - 1) : 0)
    glass(c, x, top, cw, cardH)
    hexBadge(c, x + pad + r, top, r, tone, n2(i), 28)
    const ty = top + (r * SQ3) / 2 + 26
    sub(c, p.heading, x + pad, ty, cw - 2 * pad, hh, { size: 32 })
    const by = ty + hh + 12
    const podsH = 70
    body(c, [para(p.detail)], x + pad, by, cw - 2 * pad, foot - by - podsH - 20, { size: 24, min: 18 })
    cluster(c, POD.slice(0, Math.min(POD.length, i + 3)), 15, { left: x + pad, bottom: foot - 26 })
  })
}

/** The rollout as hexagons on a glass pipeline: a capsule track across the slide, a numbered hexagon per step that deepens from sky tint to sky (the last in mint), joined by short links; each step's name and note under it. */
function processCnv(c: Ctx, s: C<'process'>) {
  ground(c)
  corner(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.72)
  const n = s.steps.length
  const cw = inner(c) / n
  const r = Math.round(Math.min(96, cw * 0.28))
  const hh = r * SQ3
  const lh = Math.min(96, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 40, 30))) + 8)
  const dh = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 48, 24))) + 12
  const trackH = hh + 56
  const block = trackH + 36 + lh + 10 + dh
  const top = Math.round(y0 + 50 + Math.max(0, (c.bottom - y0 - 50 - block) * 0.5))
  const cy = top + trackH / 2
  glass(c, c.M, top, inner(c), trackH, { radius: Math.round(trackH / 2) })
  s.steps.forEach((st, i) => {
    const cx = c.M + cw * i + cw / 2
    const last = i === n - 1
    if (i > 0) {
      const x0 = cx - cw + r + 10, x1 = cx - r - 10
      shape(c, rule(c), x0, cy - 3, x1 - x0, 6, { radius: 3, decorative: true })
      pod(c, (x0 + x1) / 2, cy, 11, 'm')
    }
    const tone = last ? A(c) : mix(skyT(c, 0.5), P(c), n > 2 ? i / (n - 2) : 1)
    hexBadge(c, cx, cy, r, tone, n2(i), 40)
    const ty = top + trackH + 36
    sub(c, st.label, cx - cw / 2 + 20, ty, cw - 40, lh, { size: 30, align: 'center' })
    body(c, [para(st.detail)], cx - cw / 2 + 24, ty + lh + 10, cw - 48, c.bottom - ty - lh - 10, { size: 24, align: 'center' })
  })
}

/** Then and now: the old way on a grey panel headed by empty outline pods, the new way on a glass panel headed by a live cluster; a sky hexagon with an arrow between them. */
function comparisonCnv(c: Ctx, s: C<'comparison'>) {
  ground(c)
  corner(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.7) + 44
  const gap = 130, cw = (inner(c) - gap) / 2
  const pad = 48
  const listNeed = (b: string[]) => b.reduce((a, t) => a + textNeed(c, 'body', [para(t)], cw - 2 * pad - 40, 26) + 6 + 30, 0)
  const h = Math.min(c.bottom - y0, Math.max(600, 150 + Math.max(listNeed(s.left.bullets), listNeed(s.right.bullets)) + 40))
  const top = Math.round(y0 + (c.bottom - y0 - h) * 0.3)
  const sides = [
    { side: s.left, f: mix(c.bodyBg, ink(c), 0.05), edge: mix(c.bodyBg, ink(c), 0.16), cells: [[0, 0, 'o'], [1, 0, 'o'], [1, -1, 'o']] as Cell[], kind: 'o' as Kind },
    { side: s.right, f: glassF(c), edge: mix(P(c), c.bodyBg, 0.45), cells: [[0, 0, 's'], [1, 0, 'm'], [1, -1, 't']] as Cell[], kind: 'm' as Kind },
  ]
  sides.forEach(({ side, f, edge, cells, kind }, i) => {
    const x = c.M + i * (cw + gap)
    glass(c, x, top, cw, h, { fill: f, edge })
    cluster(c, cells, 18, { left: x + pad, top: top + 40 }, 4)
    sub(c, side.heading, x + pad + 104, top + 30, cw - 2 * pad - 104, 72, { size: 30, valign: 'middle' })
    shape(c, edge, x + pad, top + 124, cw - 2 * pad, 2, { decorative: true })
    hexList(c, side.bullets, x + pad, top + 156, cw - 2 * pad, h - 156 - 36, { size: 26, color: i === 0 ? quiet(c) : ink(c), kind, gap: 30 })
  })
  // the arrow between the two panels: a sky hexagon holding a drawn arrow (no words)
  const ax = c.M + cw + gap / 2, ay = top + h / 2, af = solid(P(c))
  hex(c, ax, ay, 52, af, { animate: 'card' })
  const ac = onBg(c, af)
  shape(c, ac, ax - 24, ay - 4, 28, 8, { radius: 3, decorative: true })
  shape(c, ac, ax + 2, ay - 14, 22, 28, { shape: 'polygon', points: [[0, 0], [1, 0.5], [0, 1]], decorative: true })
}

/** The picture in a large hexagon window at the right with a few pods nestled along its edges; at the left the heading, the first point as a lead, the others after mint pods. */
function splitCnv(c: Ctx, s: C<'split-image-text'>) {
  ground(c)
  const w = 880, h = Math.round(w * 0.92)
  const x = c.W - w - 40, y = Math.round((c.H - h) / 2)
  c.els.push({ type: 'image', id: c.id(), x, y, width: w, height: h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, alt: s.imageAlt, fit: 'cover', clip: 'hex', shadow: 'soft', prompt: s.imagePrompt, ...(s.imageUrl ? { src: s.imageUrl } : {}), ...(s.imageAttribution ? { attribution: s.imageAttribution } : {}), animation: { type: 'kenburns' as const, delay: 0, duration: 24000 } } as never)
  // pods along the window's upper-left and lower-right edges
  const r = 44
  cluster(c, [[0, 0, 'm'], [1, -1, 'g'], [0, -1, 'o']], r, { origin: [x + w * 0.1, y + h * 0.1] })
  cluster(c, [[0, 0, 'g'], [1, 0, 's'], [0, 1, 'w']], 34, { origin: [x + w * 0.86, y + h * 0.86] })
  const tx = c.M, tw = x - c.M - 70
  const y0 = head(c, s.title, tx, c.M, tw) + 44
  const [first, ...more] = s.bullets
  if (!first) return
  const room = c.bottom - y0
  const lh = Math.min(more.length ? room * 0.4 : room, textNeed(c, 'subtitle', [para(first)], tw - 40, 30) + 14)
  pod(c, tx + 14, y0 + 22, 14, 's')
  lead(c, first, tx + 44, y0, tw - 44, lh, { size: 30 })
  if (more.length) hexList(c, more, tx, y0 + lh + 36, tw, room - lh - 36, { size: 24, gap: 26 })
}

/** The delivery funnel as centred capsules that narrow stage by stage (to scale when every stage has a figure), the figure inside each, the last in mint; the stage and its note at the left, the conversion as a status chip at the right. */
function funnelCnv(c: Ctx, s: C<'funnel'>) {
  ground(c)
  corner(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.72) + 50
  const n = s.stages.length
  const num = (t?: string) => { const m = (t ?? '').replace(/,/g, '').match(/\d+(?:\.\d+)?/); return m ? Number.parseFloat(m[0]) : undefined }
  const vals = s.stages.map((st) => num(st.value))
  const scaled = vals.every((x) => x !== undefined && x > 0)
  const max = scaled ? Math.max(...(vals as number[])) : 1
  const lw = Math.round(inner(c) * 0.3)
  const bx = c.M + lw + 50, bwMax = c.W - c.M - bx - 180
  const mid = bx + bwMax / 2
  const gap = 22
  const rh = Math.min(140, (c.bottom - y0 - gap * (n - 1)) / n)
  s.stages.forEach((st, i) => {
    const last = i === n - 1
    const y = y0 + i * (rh + gap)
    const share = scaled ? Math.max(0.3, (vals[i] as number) / max) : 1 - (0.5 * i) / Math.max(1, n - 1)
    const bw = Math.round(bwMax * share)
    const tone = solid(last ? A(c) : mix(skyT(c, 0.55), P(c), n > 2 ? i / (n - 2) : 1))
    shape(c, tone, mid - bw / 2, y, bw, rh, { radius: Math.round(rh / 2), animate: 'card' })
    if (st.value) text(c, 'metric', [para(st.value)], mid - bw / 2 + 30, y, bw - 60, rh, 48, { weight: 800, align: 'center', valign: 'middle', min: 26, tracking: -1, color: onBg(c, tone), animate: false })
    if (st.detail) {
      const lh = Math.round(rh * 0.5)
      sub(c, st.label, c.M, y, lw, lh, { size: 28, valign: 'bottom' })
      body(c, [para(st.detail)], c.M, y + lh + 4, lw, rh - lh - 4, { size: 20, min: 16 })
    } else sub(c, st.label, c.M, y, lw, rh, { size: 28, valign: 'middle' })
    if (i > 0 && scaled) {
      const conv = `${Math.round(((vals[i] as number) / (vals[i - 1] as number)) * 100)}%`
      chip(c, conv, bx + bwMax + 24, y + rh / 2 - 26, { size: 22, dot: last ? A(c) : P(c) })
    }
  })
}

/** The error budget: the figure very large in sky, a capsule gauge filled to it in mint when it is a share, what it is under it, the context after small pods; the picture in a rounded window at the right with pods over its corner. */
function bigNumberCnv(c: Ctx, s: C<'big-number'>) {
  ground(c)
  const pw = Math.round(c.W * 0.35), px = c.W - c.M + 20 - pw, py = c.M - 20
  photoOrPanel(c, px, py, pw, c.H - 2 * py, 56)
  cluster(c, [[0, 0, 's'], [0, 1, 'g'], [-1, 1, 'm'], [1, 0, 'o']], 36, { origin: [px - 4, c.H - 300] })
  const lw = px - c.M - 150
  const y0 = s.title ? head(c, s.title, c.M, c.M, lw, { size: 52, maxH: 130 }) : c.M
  const pct = s.value.trim().match(/^(\d+(?:\.\d+)?)\s?%$/)
  const share = pct ? Math.min(100, Number.parseFloat(pct[1]!)) : undefined
  const n = s.context.length
  const rowH = 76
  const listH = n * rowH
  const labelH = Math.min(120, textNeed(c, 'subtitle', [para(s.label)], lw, 28) + 12)
  const gaugeH = share !== undefined ? 30 + 36 : 0
  const vy = y0 + 10
  const vh = Math.max(170, c.bottom - listH - (n ? 36 : 0) - labelH - 18 - gaugeH - vy)
  text(c, 'metric', [para(s.value)], c.M, vy, lw, vh, 230, { weight: 800, valign: 'bottom', min: 80, color: sky(c, 3), tracking: -4, lineHeight: 1 })
  let y = vy + vh + 14
  if (share !== undefined) {
    shape(c, skyT(c, 0.78), c.M, y, lw, 30, { radius: 15, decorative: true })
    shape(c, A(c), c.M, y, Math.max(30, Math.round((lw * share) / 100)), 30, { radius: 15, animate: 'accent', decorative: true })
    y += 30 + 36
  }
  lead(c, s.label, c.M, y - 18 + 4, lw, labelH, { size: 28 })
  if (!n) return
  const ly = c.bottom - listH
  s.context.forEach((t, i) => {
    const yy = ly + i * rowH
    pod(c, c.M + 14, yy + rowH / 2, 13, i === 0 ? 's' : i === n - 1 ? 'w' : 'm')
    body(c, [para(t)], c.M + 50, yy, lw - 50, rowH, { size: 22, color: ink(c), valign: 'middle', min: 16 })
  })
}
const bigFits = (c: Ctx, s: C<'big-number'>) => wide(c) && s.value.length <= 8

/** The plan as a capsule track across the slide (sky into mint): a glass hexagon node per step (the last one warm), the steps' cards on glass alternately above and below the track. */
function timelineCnv(c: Ctx, s: C<'timeline'>) {
  ground(c)
  corner(c)
  const n = s.steps.length
  const span = `${s.steps[0]!.label} → ${s.steps[n - 1]!.label}`
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.7, { kicker: span.length <= 48 ? span : undefined }) + 30
  const cw = inner(c) / n
  const pad = 30
  const need = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 24 - 2 * pad, 22))) + 44 + 16 + 2 * pad
  const half = Math.round((c.bottom - y0 - 120) / 2)
  const cardH = Math.min(half, Math.max(200, need))
  const ty = Math.round(y0 + half + 60)
  shape(c, P(c), c.M, ty - 12, inner(c), 24, { radius: 12, decorative: true, gradient: { from: mix(P(c), c.bodyBg, 0.2), to: mix(A(c), c.bodyBg, 0.1), angle: 0 } })
  s.steps.forEach((st, i) => {
    const cx = c.M + cw * i + cw / 2
    const last = i === n - 1
    const up = i % 2 === 0
    const x = cx - cw / 2 + 12, w = cw - 24
    const y = up ? ty - 60 - cardH : ty + 60
    shape(c, rule(c), cx - 2, up ? y + cardH : ty, 4, 60, { decorative: true })
    if (last) hex(c, cx, ty, 34, solid(WARM), { animate: 'accent' })
    else { hex(c, cx, ty, 34, glassF(c), { stroke: P(c), sw: 4, animate: 'accent' }); pod(c, cx, ty, 14, 's') }
    glass(c, x, y, w, cardH)
    sub(c, st.label, x + pad, y + pad, w - 2 * pad, 44, { size: 26, color: last ? deepen(c, WARM, 4.5, glassF(c)) : sky(c, 4.5, glassF(c)), valign: 'top' })
    body(c, [para(st.detail)], x + pad, y + pad + 60, w - 2 * pad, cardH - 2 * pad - 60, { size: 22, color: ink(c) })
  })
}

/** The words large at the right after a sky quotation mark, the speaker on a glass capsule with a small cluster; the picture in a rounded window at the left with pods over its corner. */
function quoteCnv(c: Ctx, s: C<'quote'>) {
  // a quote slide is given the plain surface; this design keeps its sky ground
  c.bodyBg = pal(c).background
  shape(c, pal(c).background, 0, 0, c.W, c.H, { decorative: true, z: -100 })
  ground(c)
  const px = c.M - 20, py = c.M - 20, pw = Math.round(c.W * 0.36), ph = c.H - 2 * py
  photoOrPanel(c, px, py, pw, ph, 56)
  cluster(c, [[0, 0, 'g'], [1, 0, 's'], [1, -1, 'o'], [0, 1, 'm']], 40, { origin: [px + pw - 30, py + 120] })
  const x = px + pw + 150, w = c.W - c.M - x
  const aH = s.attribution ? 120 : 0
  const qNeed = Math.min(560, textNeed(c, 'quote', [para(s.quote)], w, 50) * 1.08 + 10)
  const markH = 130
  const block = markH + qNeed + 40 + aH
  const top = Math.max(c.M - 10, Math.round((c.H - block) / 2))
  // the quotation mark, drawn (no glyph): two white commas, each a round head with a tail, in a sky hexagon
  const qf = solid(P(c)), qc = onBg(c, qf)
  hex(c, x + 56, top + 50, 56, qf, { animate: 'card' })
  for (const dx of [-20, 14]) {
    shape(c, qc, x + 56 + dx - 10, top + 50 - 2, 24, 24, { shape: 'ellipse', decorative: true })
    shape(c, qc, x + 56 + dx - 6, top + 50 - 22, 16, 26, { shape: 'polygon', points: [[1, 0], [0.9, 1], [0, 1]], decorative: true })
  }
  pod(c, x + 56 + 56 * 1.5 + 6, top + 50 - 52, 20, 'm')
  const qy = top + markH
  const qh = Math.min(qNeed, c.bottom - qy - aH)
  text(c, 'quote', [para(s.quote)], x, qy, w, qh, 50, { weight: 700, lineHeight: 1.2, min: 30, valign: 'top', color: ink(c) })
  if (!s.attribution) return
  const ay = qy + qh + 40
  const m = s.attribution.match(/^([^,]{2,50}),\s*(.+)$/)
  cluster(c, [[0, 0, 's'], [1, 0, 'm'], [1, -1, 't']], 11, { left: x, top: ay + 8 }, 3)
  sub(c, m ? m[1]!.trim() : s.attribution, x + 64, ay, w - 64, 44, { size: 28, valign: 'middle' })
  if (m) caps(c, m[2]!.trim(), x + 64, ay + 50, w - 64, 34, { color: quiet(c) })
}
const quoteFits = (c: Ctx, s: C<'quote'>) => wide(c) && s.quote.length <= 240

export const SET: R5Set = {
  variants: {
    agenda: { 'cnv-pods': { draw: agendaCnv, fits: W.fits } },
    metrics: { 'cnv-nodes': { draw: metricsCnv, fits: W.fits } },
    chart: { 'cnv-scope': { draw: chartCnv, fits: W.fits } },
    table: { 'cnv-fleet': { draw: tableCnv, fits: W.fits } },
    pillars: { 'cnv-layers': { draw: pillarsCnv, fits: W.fits } },
    process: { 'cnv-rollout': { draw: processCnv, fits: W.fits } },
    comparison: { 'cnv-shift': { draw: comparisonCnv, fits: W.fits } },
    'split-image-text': { 'cnv-hexview': { draw: splitCnv, fits: W.fits } },
    funnel: { 'cnv-gates': { draw: funnelCnv, fits: W.fits } },
    'big-number': { 'cnv-budget': { draw: bigNumberCnv, own: true, fits: bigFits } },
    timeline: { 'cnv-track': { draw: timelineCnv, fits: W.fits } },
    quote: { 'cnv-voice': { draw: quoteCnv, own: true, fits: quoteFits } },
  },
  covers: { 'cnv-cover': { draw: coverCnv, fits: W.fits } },
}
