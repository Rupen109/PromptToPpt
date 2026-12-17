import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { contentImage, cross, inner, isDark, isFigure, isPie, keepGround, labelled, lift, mix, n2, onBg, pal, para, parts, picture, polyline, reading, cellFigure, shape, solid, text, textNeed, wideFit, type Ctx, type Cover, type Pt, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 13, Reports (2026-12-18): the compositions of one template, none shared with any other.
 *  · HEALTH CAMP (dark)  hcp-*  a public-health programme review at night: a DOT-MATRIX OUTREACH MAP is the signature (a field of dim dots with lit camp dots joined by a
 *    mint route, one saffron camp with a halo); a small patch of it sits in the top corner of every content slide and a large one fills the cover. Districts appear as a
 *    map-like grid of tiles, figures stand on rounded "camp sign" boards that carry a mint cross, the process is a route of camp pins, and exactly one saffron highlight
 *    per slide. Every word comes from the slide.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
const W = { fits: wideFit }
const P = (c: Ctx) => pal(c).primary
const A = (c: Ctx) => pal(c).accent
const ink = (c: Ctx) => pal(c).textPrimary
const mint = (c: Ctx, need = 3, on?: string) => lift(c, P(c), need, on)
const saffron = (c: Ctx, need = 3, on?: string) => lift(c, A(c), need, on)
const quiet = (c: Ctx, on?: string) => lift(c, mix(ink(c), on ?? c.bodyBg, 0.26), 5, on)
/** a camp-sign board and its edge */
const board = (c: Ctx) => mix(c.bodyBg, P(c), isDark(c) ? 0.1 : 0.07)
const edge = (c: Ctx) => mix(c.bodyBg, P(c), isDark(c) ? 0.34 : 0.4)
/** the dim dots of the map */
const dim = (c: Ctx) => mix(c.bodyBg, ink(c), isDark(c) ? 0.17 : 0.14)

// ─────────────────────────── the signature ───────────────────────────

/** Paints the design's own ground (covers are given the title background otherwise), with a faint mint glow from the top right. */
function ground(c: Ctx) {
  const g = pal(c).background
  shape(c, g, 0, 0, c.W, c.H, { decorative: true, z: -100, gradient: { from: g, to: mix(g, P(c), isDark(c) ? 0.08 : 0.05), angle: 30 } })
  c.bodyBg = g
}
/** a camp: a lit dot, with a halo ring when it is the live (saffron) one */
function camp(c: Ctx, cx: number, cy: number, r: number, live = false) {
  const col = live ? saffron(c, 2.2) : mint(c, 2.2)
  if (live) shape(c, 'none', Math.round(cx - r * 2.4), Math.round(cy - r * 2.4), Math.round(r * 4.8), Math.round(r * 4.8), { shape: 'ellipse', stroke: mix(c.bodyBg, col, 0.55), strokeWidth: 3, decorative: true })
  shape(c, col, Math.round(cx - r), Math.round(cy - r), Math.round(2 * r), Math.round(2 * r), { shape: 'ellipse', decorative: true })
}
/**
 * The outreach map: a field of dim dots inside a soft, irregular region, with camps lit at `lit` (cell indices into the region, in order) joined by a mint route; the
 * last camp is the live one. Returns the centres of the camps.
 */
function dotMap(c: Ctx, x: number, y: number, w: number, h: number, step: number, lit: Pt[], o: { r?: number; region?: boolean } = {}): Pt[] {
  const cols = Math.max(2, Math.floor(w / step)), rows = Math.max(2, Math.floor(h / step))
  const r = o.r ?? Math.max(3, Math.round(step * 0.13))
  const cells: Pt[] = []
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const u = (i + 0.5) / cols - 0.5, v = (j + 0.5) / rows - 0.5
    const inside = o.region === false || u * u * 3.4 + v * v * 3.2 + 0.09 * Math.sin(i * 1.7 + j * 0.9) + 0.07 * Math.cos(j * 1.3 - i * 0.6) < 1
    if (inside) cells.push([Math.round(x + (i + 0.5) * (w / cols)), Math.round(y + (j + 0.5) * (h / rows))])
  }
  const d = dim(c)
  // each camp: the cell of the region nearest to its place, given as fractions of the map's box
  const near = ([fu, fv]: Pt): Pt | undefined => { const px = x + fu * w, py = y + fv * h; let best: Pt | undefined, bd = Infinity; for (const p of cells) { const d = (p[0] - px) ** 2 + (p[1] - py) ** 2; if (d < bd) { bd = d; best = p } } return best }
  const at = lit.map(near).filter((p): p is Pt => !!p).filter((p, i, a) => a.findIndex((q) => q[0] === p[0] && q[1] === p[1]) === i)
  const litSet = new Set(at.map((p) => `${p[0]},${p[1]}`))
  for (const [cx, cy] of cells) if (!litSet.has(`${cx},${cy}`)) shape(c, d, cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', decorative: true })
  if (at.length > 1) polyline(c, at, mix(c.bodyBg, P(c), 0.55), Math.max(3, Math.round(r * 0.8)), { joints: false })
  at.forEach(([cx, cy], i) => camp(c, cx, cy, Math.round(r * 1.9), i === at.length - 1))
  return at
}
/** the corner patch of every content slide: a small piece of the map with three camps */
const patch = (c: Ctx) => dotMap(c, c.W - c.M - 300, 30, 300, 120, 30, [[0.12, 0.2], [0.42, 0.55], [0.75, 0.8]], { r: 4, region: false })

const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], Math.round(x), Math.round(y), Math.round(w), Math.round(h), o.size ?? 17, { uppercase: true, tracking: 2.5, weight: 700, min: 14, animate: false, color: o.color ?? mint(c, 4.5), align: o.align ?? 'left', valign: o.valign ?? 'top' })
/** The heading of every content slide: bold, in the ink, with a short saffron bar under it. Returns the y under it. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; kicker?: string | undefined; maxH?: number; bar?: boolean } = {}): number {
  let top = y
  if (o.kicker) { caps(c, o.kicker, x, top, w, 30, { valign: 'middle' }); top += 44 }
  const size = o.size ?? 56
  const h = Math.round(Math.min(o.maxH ?? size * 2.5, Math.max(size * 1.22, textNeed(c, 'title', [para(title)], w, size) * 1.06 + 6)))
  text(c, 'title', [para(title)], x, top, w, h, size, { weight: 700, lineHeight: 1.1, min: 36, valign: 'top', color: ink(c), uppercase: false, tracking: -0.5 })
  if (o.bar !== false) shape(c, saffron(c, 2.2), x, top + h + 14, 72, 8, { radius: 4, animate: 'accent' })
  return top + h + (o.bar !== false ? 22 : 0)
}
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string } = {}) =>
  text(c, 'heading', [para(t)], Math.round(x), Math.round(y), Math.round(w), Math.round(h), o.size ?? 28, { weight: 600, uppercase: false, tracking: 0, min: 20, animate: false, lineHeight: 1.15, valign: o.valign ?? 'top', align: o.align ?? 'left', color: o.color ?? ink(c) })
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center' | 'right'; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, Math.round(x), Math.round(y), Math.round(w), Math.round(h), o.size ?? 20, { min: o.min ?? 17, animate: false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.weight ? { weight: o.weight } : {}) })
const note = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' } = {}) =>
  text(c, 'caption', [para(t)], Math.round(x), Math.round(y), Math.round(w), Math.round(h), 19, { min: 15, animate: false, color: o.color ?? quiet(c), valign: 'top', align: o.align ?? 'left' })
const figure = (c: Ctx, t: string, x: number, y: number, w: number, h: number, size: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; min?: number } = {}) =>
  text(c, 'metric', [para(t)], Math.round(x), Math.round(y), Math.round(w), Math.round(h), size, { weight: 700, tracking: -1, lineHeight: 1, min: o.min ?? 36, valign: o.valign ?? 'bottom', align: o.align ?? 'left', color: o.color ?? ink(c) })
function oneLine(c: Ctx, t: string, w: number, max: number, min = 40): number {
  let size = max
  while (size > min && textNeed(c, 'metric', [para(t)], w * 0.88, size) > size * 1.3) size -= 4
  return size
}
/** a camp sign: a rounded board with a fine mint edge */
function sign(c: Ctx, x: number, y: number, w: number, h: number, o: { live?: boolean; fill?: string } = {}) {
  const f = o.fill ?? board(c)
  shape(c, f, Math.round(x), Math.round(y), Math.round(w), Math.round(h), { radius: 22, stroke: o.live ? saffron(c, 2) : edge(c), strokeWidth: 2, animate: 'card' })
  return f
}
/** a round mint (or saffron) badge with a cross in it */
function crossBadge(c: Ctx, cx: number, cy: number, r: number, live = false) {
  const f = solid(live ? A(c) : P(c))
  shape(c, f, Math.round(cx - r), Math.round(cy - r), 2 * r, 2 * r, { shape: 'ellipse', decorative: true })
  cross(c, cx, cy, r * 1.05, onBg(c, f), 0.3)
}
/** a round numbered pin */
function pin(c: Ctx, cx: number, cy: number, r: number, label: string, live = false, size = 22) {
  const f = solid(live ? A(c) : P(c))
  shape(c, mix(c.bodyBg, f, 0.3), Math.round(cx - r - 10), Math.round(cy - r - 10), 2 * r + 20, 2 * r + 20, { shape: 'ellipse', decorative: true })
  shape(c, f, Math.round(cx - r), Math.round(cy - r), 2 * r, 2 * r, { shape: 'ellipse', animate: 'card' })
  text(c, 'caption', [para(label)], Math.round(cx - r), Math.round(cy - r), 2 * r, 2 * r, size, { color: onBg(c, f), weight: 800, align: 'center', valign: 'middle', min: 14, animate: false, uppercase: false, tracking: 0 })
}
/** points down a column after small crosses */
function crossList(c: Ctx, items: string[], x: number, y: number, w: number, room: number, o: { size?: number; color?: string; gap?: number; first?: boolean } = {}) {
  const size = o.size ?? 21, gap = o.gap ?? 24
  const tx = x + 44, tw = w - 44
  const needs = items.map((t) => textNeed(c, 'body', [para(t)], tw, size) + 6)
  const fixed = gap * Math.max(0, items.length - 1)
  const total = needs.reduce((a, b) => a + b, 0) + fixed
  const scale = total > room ? (room - fixed) / Math.max(1, total - fixed) : 1
  let yy = y
  items.forEach((t, i) => {
    const h = Math.max(34, Math.floor(needs[i]! * scale))
    cross(c, x + 13, yy + 20, 22, i === 0 && o.first ? saffron(c, 2.2) : mint(c, 2.2))
    body(c, [para(t)], tx, yy, tw, h, { size, color: o.color ?? ink(c) })
    yy += h + gap
  })
  return yy
}

// ═══════════════════════════ COVERS ═══════════════════════════

const MAP_CAMPS: Pt[] = [[0.24, 0.3], [0.42, 0.42], [0.34, 0.62], [0.56, 0.7], [0.66, 0.5], [0.78, 0.36]]
/**
 * Title: the outreach map fills the right of the slide (camps joined by the route, the last one saffron); the picture, when there is one, sits in a round lens tied to that
 * camp. At the left the kicker, the title large, the subtitle's figures on camp signs and the organisation at the foot after a cross badge.
 */
function coverTitle(c: Ctx, s: Cover) {
  ground(c)
  const ps = parts(s.subtitle)
  const org = ps.length >= 2 && !isFigure(ps[ps.length - 1]!) ? ps[ps.length - 1] : undefined
  const rest = org ? ps.slice(0, -1) : ps
  const figs = rest.filter((p) => isFigure(p) && p.length <= 34).slice(0, 3)
  const others = rest.filter((p) => !figs.includes(p))
  const kicker = others.find((p) => p.length <= 40)
  const sentence = others.filter((p) => p !== kicker).join(' · ')
  const mx = Math.round(c.W * 0.53)
  const camps = dotMap(c, mx, 40, c.W - 40 - mx, c.H - 80, 50, MAP_CAMPS)
  if (c.photo && camps.length) {
    const [lx, ly] = camps[camps.length - 1]!
    const R = 170, ox = Math.min(c.W - c.M - R, lx + 40), oy = Math.min(c.H - R - 50, Math.max(R + 50, ly + 230))
    polyline(c, [[lx, ly], [ox - R * 0.55, oy - R * 0.55]], saffron(c, 2.2), 4, { joints: false })
    shape(c, c.bodyBg, ox - R - 14, oy - R - 14, 2 * R + 28, 2 * R + 28, { shape: 'ellipse', decorative: true })
    shape(c, 'none', ox - R - 14, oy - R - 14, 2 * R + 28, 2 * R + 28, { shape: 'ellipse', stroke: mint(c, 2.2), strokeWidth: 4, decorative: true })
    picture(c, c.photo, ox - R, oy - R, 2 * R, 2 * R, { clip: 'circle' })
  }
  const x = c.M, w = mx - 80 - x
  const tSize = 96
  const tH = Math.round(Math.min(400, Math.max(tSize * 1.15, textNeed(c, 'title', [para(s.title)], w, tSize) * 1.06 + 8)))
  const sH = sentence ? Math.min(130, textNeed(c, 'subtitle', [para(sentence)], w, 24) + 12) : 0
  const fh = 124
  const block = (kicker ? 60 : 0) + tH + (sH ? 26 + sH : 0) + (figs.length ? 50 + fh : 0)
  let y = Math.max(c.M, Math.round(c.M + (c.bottom - 110 - c.M - block) * 0.45))
  if (kicker) { caps(c, kicker, x, y, w, 36, { color: saffron(c, 4.5), size: 19, valign: 'middle' }); y += 60 }
  text(c, 'title', [para(s.title)], x, y, w, tH, tSize, { weight: 700, lineHeight: 1.06, min: 50, valign: 'top', color: ink(c), uppercase: false, tracking: -1.5 })
  y += tH
  if (sentence) { text(c, 'subtitle', [para(sentence)], x, y + 26, w, sH, 24, { min: 20, animate: false, color: quiet(c), weight: 400, valign: 'top' }); y += 26 + sH }
  if (figs.length) {
    y += 50
    const gap = 22, fw = (w - gap * (figs.length - 1)) / figs.length
    figs.forEach((f, i) => {
      const fx = x + i * (fw + gap)
      const bf = sign(c, fx, y, fw, fh, { live: i === 0 })
      const m = f.match(/^([+−-]?[₹$€£]?[\d.,]+\s?(?:%|lakh|crore|k|K|M|B|L)?)\s+(.+)$/)
      if (m) {
        text(c, 'metric', [para(m[1]!)], fx + 24, y + 14, fw - 48, 58, 46, { weight: 700, min: 22, valign: 'bottom', color: i === 0 ? saffron(c, 3, bf) : ink(c), animate: false })
        text(c, 'caption', [para(m[2]!)], fx + 24, y + 74, fw - 48, fh - 78, 18, { min: 14, valign: 'top', color: quiet(c, bf), animate: false })
      } else text(c, 'caption', [para(f)], fx + 24, y, fw - 48, fh, 20, { min: 14, weight: 700, valign: 'middle', color: ink(c), animate: false })
    })
  }
  if (org) {
    crossBadge(c, x + 22, c.bottom - 30, 22)
    text(c, 'caption', [{ runs: [{ text: org, bold: true }] }], x + 60, c.bottom - 60, w - 60, 60, 21, { min: 16, animate: false, valign: 'middle', color: ink(c), uppercase: false, tracking: 0 })
  }
}

/** Section: a large cross badge, the section name large after it, its line under it; a band of the outreach map along the right edge. */
function coverSection(c: Ctx, s: Cover) {
  ground(c)
  dotMap(c, Math.round(c.W * 0.62), 40, Math.round(c.W * 0.38) - 40, c.H - 80, 48, [[0.3, 0.3], [0.5, 0.45], [0.4, 0.66], [0.66, 0.6]])
  const x = c.M + 150, w = Math.round(c.W * 0.56) - x
  const size = 90
  const tH = Math.round(Math.min(c.H * 0.5, Math.max(size * 1.2, textNeed(c, 'title', [para(s.title)], w, size) * 1.06 + 8)))
  const sH = s.subtitle ? Math.min(160, textNeed(c, 'subtitle', [para(s.subtitle)], w, 26) + 12) : 0
  const y = Math.round((c.H - tH - (sH ? 40 + sH : 0)) / 2)
  crossBadge(c, c.M + 52, y + Math.round(size * 0.62), 52, true)
  text(c, 'title', [para(s.title)], x, y, w, tH, size, { weight: 700, lineHeight: 1.06, min: 48, valign: 'top', color: ink(c), uppercase: false, tracking: -1.5 })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], x, y + tH + 40, w, sH, 26, { min: 20, animate: false, color: quiet(c), weight: 400, valign: 'top' })
}

/** Closing: the closing words large at the left, the contact lines as signs in a column (a mint label over each value); the outreach map with every camp lit at the right. */
function coverClosing(c: Ctx, s: Cover) {
  ground(c)
  dotMap(c, Math.round(c.W * 0.56), 40, Math.round(c.W * 0.44) - 40, c.H - 80, 50, [[0.22, 0.34], [0.4, 0.26], [0.52, 0.44], [0.36, 0.6], [0.6, 0.66], [0.76, 0.48]])
  const x = c.M, w = Math.round(c.W * 0.5) - x
  const ps = parts(s.subtitle).slice(0, 4)
  const rh = 96, gap = 16
  const listH = ps.length ? ps.length * rh + (ps.length - 1) * gap : 0
  const size = 100
  const room = c.bottom - c.M - (listH ? listH + 50 : 0)
  const tH = Math.round(Math.min(room, Math.max(size * 1.15, textNeed(c, 'title', [para(s.title)], w, size) * 1.06 + 8)))
  const y0 = Math.round(c.M + Math.max(0, room - tH) * 0.4)
  text(c, 'title', [para(s.title)], x, y0, w, tH, size, { weight: 700, lineHeight: 1.04, min: 52, valign: 'bottom', color: ink(c), uppercase: false, tracking: -1.5 })
  ps.forEach((p, i) => {
    const y = y0 + tH + 50 + i * (rh + gap)
    const f = sign(c, x, y, w, rh, { live: i === 0 })
    const lv = labelled(p)
    if (lv) {
      caps(c, lv[0], x + 30, y + 12, w - 60, 28, { size: 15, color: i === 0 ? saffron(c, 4.5, f) : mint(c, 4.5, f) })
      text(c, 'caption', [para(lv[1])], x + 30, y + 42, w - 60, rh - 48, 23, { min: 15, animate: false, color: ink(c), weight: 600, valign: 'top' })
    } else text(c, 'caption', [para(p)], x + 30, y, w - 60, rh, 23, { min: 15, animate: false, color: ink(c), weight: 600, valign: 'middle' })
  })
}

function coverHcp(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The contents as camp signs in a grid: each board with its number large in mint (the first saffron), the part's name and its line. */
function agendaHcp(c: Ctx, s: C<'agenda'>) {
  patch(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.66) + 44
  const n = s.items.length
  const cols = n <= 4 ? n : Math.ceil(n / 2)
  const rows = Math.ceil(n / cols)
  const gap = 28
  const cw = (inner(c) - gap * (cols - 1)) / cols
  const ch = Math.min(rows === 1 ? 420 : 300, (c.bottom - y0 - gap * (rows - 1)) / rows)
  const T = Math.round(y0 + Math.max(0, c.bottom - y0 - rows * ch - (rows - 1) * gap) * 0.4)
  const pad = 30
  s.items.forEach((it, i) => {
    const x = c.M + (i % cols) * (cw + gap), y = T + Math.floor(i / cols) * (ch + gap)
    const f = sign(c, x, y, cw, ch, { live: i === 0 })
    figure(c, n2(i), x + pad, y + 22, cw - 2 * pad, 74, 64, { valign: 'top', color: i === 0 ? saffron(c, 3, f) : mint(c, 3, f), min: 40 })
    const lh = Math.min(ch * 0.4, textNeed(c, 'heading', [para(it.label)], cw - 2 * pad, 28) + 8)
    sub(c, it.label, x + pad, y + 112, cw - 2 * pad, lh, { size: 28 })
    if (it.detail) note(c, it.detail, x + pad, y + 112 + lh + 10, cw - 2 * pad, Math.max(30, ch - (112 + lh + 10) - 18))
  })
}

/** The year's tally: the figures very large in a row with no boxes, each after a cross badge (the first saffron), its name and note under it, divided by dotted columns. */
function metricsHcp(c: Ctx, s: C<'metrics'>) {
  patch(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.66) + 50
  const n = s.metrics.length
  const gap = 70
  const cw = (inner(c) - gap * (n - 1)) / n
  const fs = Math.min(...s.metrics.map((m) => oneLine(c, m.value, cw, 132, 48)))
  const vh = Math.round(fs * 1.18)
  const lh = Math.min(110, Math.max(...s.metrics.map((m) => textNeed(c, 'heading', [para(m.label)], cw, 26))) + 8)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(170, Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'caption', [para(m.detail)], cw, 19) : 0))) + 10) : 0
  const block = 76 + 30 + vh + 20 + lh + (dh ? 12 + dh : 0)
  const T = Math.round(y0 + Math.max(0, c.bottom - y0 - block) * 0.45)
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + gap)
    if (i) for (let yy = T + 10; yy < T + block; yy += 26) shape(c, dim(c), Math.round(x - gap / 2 - 4), Math.round(yy), 8, 8, { shape: 'ellipse', decorative: true })
    crossBadge(c, x + 34, T + 34, 34, i === 0)
    figure(c, m.value, x, T + 106, cw, vh, fs, { color: i === 0 ? saffron(c, 3) : ink(c), valign: 'top', min: 44 })
    sub(c, m.label, x, T + 106 + vh + 20, cw, lh, { size: 26, color: mint(c, 4.5) })
    if (m.detail) note(c, m.detail, x, T + 106 + vh + 20 + lh + 12, cw, dh)
  })
}

/** a map-like grid of district tiles: [column, row] of each tile; the first ones carry the slide's items */
const TILES: Pt[] = [[1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [3, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [1, 3], [2, 3], [3, 3], [2, 4]]
const LIT = [4, 7, 9, 12]
/** Districts: a tile map at the left (dim tiles, the items' tiles lit with their numbers, the first saffron) and the items at the right, each after its numbered pin. */
function pillarsHcp(c: Ctx, s: C<'pillars'>) {
  patch(c)
  let y = head(c, s.title, c.M, c.M, inner(c) * 0.62)
  if (s.intro) {
    const ih = Math.min(120, textNeed(c, 'body', [para(s.intro)], inner(c) * 0.62, 21) + 8)
    body(c, [para(s.intro)], c.M, y + 18, inner(c) * 0.62, ih, { size: 21 })
    y += 18 + ih
  }
  const top = y + 40
  const mw = Math.round(inner(c) * 0.4)
  const t = Math.min((mw - 4 * 14) / 5, (c.bottom - top - 4 * 14) / 5)
  const mx = c.M, my = Math.round(top + Math.max(0, c.bottom - top - (5 * t + 4 * 14)) * 0.5)
  TILES.forEach(([i, j], k) => {
    const li = LIT.indexOf(k)
    const on = li >= 0 && li < s.pillars.length
    const tx = Math.round(mx + i * (t + 14)), ty = Math.round(my + j * (t + 14))
    if (!on) { shape(c, mix(c.bodyBg, ink(c), 0.08), tx, ty, Math.round(t), Math.round(t), { radius: 14, decorative: true }); return }
    const f = solid(li === 0 ? A(c) : mix(P(c), c.bodyBg, li === 1 ? 0 : li === 2 ? 0.18 : 0.32))
    shape(c, f, tx, ty, Math.round(t), Math.round(t), { radius: 14, animate: 'card' })
    text(c, 'metric', [para(String(li + 1))], tx, ty, Math.round(t), Math.round(t), Math.round(t * 0.42), { weight: 700, align: 'center', valign: 'middle', color: onBg(c, f), min: 20, animate: false })
  })
  const x = c.M + mw + 90, w = c.W - c.M - x
  const n = s.pillars.length
  const rh = (c.bottom - top) / n
  s.pillars.forEach((p, i) => {
    const yy = top + i * rh
    if (i) shape(c, mix(c.bodyBg, ink(c), 0.14), Math.round(x + 80), Math.round(yy - 1), Math.round(w - 80), 2, { decorative: true })
    pin(c, x + 28, yy + 44, 26, String(i + 1), i === 0, 20)
    const hh = Math.min(rh * 0.45, textNeed(c, 'heading', [para(p.heading)], w - 80, 32) + 6)
    sub(c, p.heading, x + 80, yy + 18, w - 80, hh, { size: 32, ...(i === 0 ? { color: saffron(c, 4.5) } : {}) })
    body(c, [para(p.detail)], x + 80, yy + 18 + hh + 6, w - 80, rh - hh - 40, { size: 21 })
  })
}

/** The chart on a camp-sign board at the right; at the left the takeaway large and the latest (or largest) figure on its own in saffron with its label. */
function chartHcp(c: Ctx, s: C<'chart'>) {
  patch(c)
  const lw = Math.round(inner(c) * 0.3)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.66) + 40
  const pie = isPie(s)
  const v = s.series[0]?.values ?? []
  const at = Math.min(v.length, s.labels.length) - 1
  const idx = pie ? v.indexOf(Math.max(...v)) : at
  let y = y0
  if (idx >= 0 && v[idx] !== undefined) {
    const rd = reading(s, v[idx]!)
    const fs = oneLine(c, rd, lw, 110, 44)
    figure(c, rd, c.M, y, lw, Math.round(fs * 1.15), fs, { color: saffron(c, 3), valign: 'top' })
    y += Math.round(fs * 1.15) + 8
    caps(c, pie ? (s.labels[idx] ?? '') : [s.labels[idx] ?? '', s.series.length > 1 ? s.series[0]!.name : ''].filter(Boolean).join(' · '), c.M, y, lw, 60)
    y += 80
  }
  body(c, [para(s.takeaway)], c.M, y, lw, c.bottom - y, { size: 22, color: ink(c) })
  const bx = c.M + lw + 60, bw = c.W - c.M - bx
  const f = sign(c, bx, y0 - 10, bw, c.bottom - y0 + 10)
  const single = s.chartType === 'bar' && s.series.length === 1
  const colors = pie ? s.labels.map((_, i) => (i === idx ? saffron(c, 2, f) : mix(mint(c, 2, f), f, [0, 0.3, 0.5, 0.65, 0.15, 0.42][i % 6]!))) : s.series.map((_, i) => (i === 0 ? mint(c, 2.4, f) : [saffron(c, 2, f), mix(ink(c), f, 0.4), mix(mint(c, 2, f), f, 0.5)][(i - 1) % 3]!))
  const highlight = single && at >= 0 ? [s.labels[at]!] : undefined
  c.els.push({ type: 'chart', id: c.id(), x: bx + 30, y: y0 + 14, width: bw - 60, height: c.bottom - y0 - 40, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), colors: highlight ? [colors[0]!, saffron(c, 2, f)] : colors, legend: (pie ? s.labels.length > 1 : s.series.length > 1) ? 'bottom' : 'none', ...(highlight ? { highlight } : {}), animation: { type: 'zoom', delay: 200, duration: 700 } } as never)
}

/** the cell to light: the largest figure of the first figure column */
function bigCell(s: C<'table'>): { row: number; column: number } | null {
  for (let col = 1; col < s.header.length; col++) {
    const vals = s.rows.map((r) => cellFigure(r[col] ?? '') ?? Number.NaN)
    if (vals.filter(Number.isFinite).length < Math.max(2, s.rows.length - 1)) continue
    const best = vals.reduce((bi, x, i) => (Number.isFinite(x) && (bi < 0 || x > vals[bi]!) ? i : bi), -1)
    return best >= 0 ? { row: best, column: col } : null
  }
  return null
}
/** The register: the table on a camp-sign board, the header on a mint band, the largest figure of the first figure column lit saffron, a cross badge at the board's corner. */
function tableHcp(c: Ctx, s: C<'table'>) {
  patch(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.66) + 40
  const f = sign(c, c.M, y0, inner(c), c.bottom - y0)
  const room = c.bottom - y0 - 60
  const weights = s.header.map((_, i) => (i === 0 ? (s.header.length > 3 ? 1.5 : 1.25) : 1))
  const t = fitTable(c, s.header, s.rows, inner(c) - 60, room, { max: 40, min: 20, weights })
  const y = y0 + 30 + Math.round(Math.max(0, room - t.h) * 0.3)
  const hf = solid(mix(P(c), c.bodyBg, isDark(c) ? 0.25 : 0.1))
  const hl = bigCell(s)
  c.els.push({ type: 'table', id: c.id(), x: c.M + 30, y, width: inner(c) - 60, height: t.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: t.f, columnWidths: t.shares, headerFill: hf, headerColor: onBg(c, hf), rowFill: 'none', altRowFill: mix(f, ink(c), 0.05), textColor: ink(c), borderColor: mix(f, ink(c), 0.16), ...(hl ? { highlights: [{ ...hl, fill: mix(A(c), f, 0.62) }] } : {}), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** A camp day as a route: one mint road across the slide that bends between stops, a numbered pin at every stop (the first saffron), the stop's name and note above or
 *  below it, turn about. */
function processHcp(c: Ctx, s: C<'process'>) {
  patch(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.66) + 30
  const n = s.steps.length
  const cw = inner(c) / n
  const pad = 14
  const lh = Math.min(100, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 2 * pad, 30))) + 6)
  const dh = Math.min(250, Math.max(...s.steps.map((st) => textNeed(c, 'caption', [para(st.detail)], cw - 2 * pad, 22))) + 10)
  const half = lh + 10 + dh
  const mid = Math.round(y0 + (c.bottom - y0) / 2)
  const amp = Math.min(40, Math.max(0, (c.bottom - y0) / 2 - half - 60))
  const pts: Pt[] = s.steps.map((_, i) => [Math.round(c.M + cw * (i + 0.5)), mid + (i % 2 ? amp : -amp)])
  polyline(c, [[-10, pts[0]![1]], ...pts, [c.W + 10, pts[n - 1]![1]]], mix(c.bodyBg, P(c), 0.45), 10)
  s.steps.forEach((st, i) => {
    const [cx, cy] = pts[i]!
    pin(c, cx, cy, 30, String(i + 1), i === 0, 22)
    const x = c.M + i * cw + pad, w = cw - 2 * pad
    if (i % 2 === 0) {
      sub(c, st.label, x, cy - 60 - dh - 10 - lh, w, lh, { size: 30, align: 'center', valign: 'bottom', ...(i === 0 ? { color: saffron(c, 4.5) } : {}) })
      text(c, 'caption', [para(st.detail)], x, cy - 60 - dh, w, dh, 22, { min: 15, animate: false, color: quiet(c), align: 'center', valign: 'bottom' })
    } else {
      sub(c, st.label, x, cy + 60, w, lh, { size: 30, align: 'center' })
      text(c, 'caption', [para(st.detail)], x, cy + 60 + lh + 10, w, dh, 22, { min: 15, animate: false, color: quiet(c), align: 'center', valign: 'top' })
    }
  })
}

/** The plan by season: a row of camp signs joined by a dotted route along their tops, each with its label large in mint (the first saffron) and its note. */
function timelineHcp(c: Ctx, s: C<'timeline'>) {
  patch(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.66) + 60
  const n = s.steps.length
  const gap = 24
  const cw = (inner(c) - gap * (n - 1)) / n
  const pad = 26
  const lh = Math.min(120, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 2 * pad, 36))) + 8)
  const dh = Math.min(420, Math.max(...s.steps.map((st) => textNeed(c, 'caption', [para(st.detail)], cw - 2 * pad, 22))) + 10)
  const ch = Math.min(c.bottom - y0 - 40, Math.max((c.bottom - y0 - 40) * 0.62, 70 + lh + 14 + dh + 30))
  const T = Math.round(y0 + 40 + Math.max(0, c.bottom - y0 - 40 - ch) * 0.35)
  for (let xx = c.M + 40; xx < c.W - c.M - 40; xx += 30) shape(c, dim(c), Math.round(xx), T - 4, 8, 8, { shape: 'ellipse', decorative: true })
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gap)
    const f = sign(c, x, T, cw, ch, { live: i === 0 })
    camp(c, x + cw / 2, T, 12, i === 0)
    sub(c, st.label, x + pad, T + 50, cw - 2 * pad, lh, { size: 36, color: i === 0 ? saffron(c, 4.5, f) : mint(c, 4.5, f) })
    text(c, 'caption', [para(st.detail)], x + pad, T + 50 + lh + 14, cw - 2 * pad, ch - (50 + lh + 14) - 20, 22, { min: 15, animate: false, color: ink(c), valign: 'top' })
  })
}

/** In the field: the picture bleeds from the left edge to near the middle, with a column of dim map dots along its inner edge; the heading and the points after crosses
 *  at the right. */
function splitHcp(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(c.W * 0.44)
  contentImage(c, s, 0, 0, pw, c.H, 0)
  dotMap(c, pw + 14, 40, 40, c.H - 80, 40, [], { r: 4, region: false })
  const x = pw + 110, w = c.W - c.M - x
  const y0 = head(c, s.title, x, c.M, w, { size: 52 }) + 44
  crossList(c, s.bullets, x, y0, w, c.bottom - y0, { size: 22, gap: 30, first: true })
}

/** Then and now: the left side on a dim board in quiet ink, the right on a mint-edged board in full ink, a saffron arrow between them; each with its heading and points. */
function comparisonHcp(c: Ctx, s: C<'comparison'>) {
  patch(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.66) + 44
  const gap = 120
  const cw = (inner(c) - gap) / 2
  const pad = 40
  const need = Math.max(...[s.left, s.right].map((sd) => Math.min(120, textNeed(c, 'heading', [para(sd.heading)], cw - 2 * pad, 32) + 8) + 58 + sd.bullets.reduce((a, t) => a + textNeed(c, 'body', [para(t)], cw - 2 * pad - 44, 21) + 6 + 22, 0) + 30))
  const bh = Math.min(c.bottom - y0, Math.max((c.bottom - y0) * 0.6, need))
  ;[s.left, s.right].forEach((sd, k) => {
    const x = c.M + k * (cw + gap)
    const f = k === 0 ? sign(c, x, y0, cw, bh, { fill: mix(c.bodyBg, ink(c), 0.05) }) : sign(c, x, y0, cw, bh, { live: false })
    if (k === 1) shape(c, mint(c, 2.2), Math.round(x + pad), y0, 120, 8, { radius: 4, animate: false })
    const hh = Math.min(120, textNeed(c, 'heading', [para(sd.heading)], cw - 2 * pad, 32) + 8)
    sub(c, sd.heading, x + pad, y0 + 34, cw - 2 * pad, hh, { size: 32, color: k === 0 ? quiet(c, f) : mint(c, 4.5, f) })
    crossList(c, sd.bullets, x + pad, y0 + 34 + hh + 24, cw - 2 * pad, bh - hh - 90, { size: 21, color: k === 0 ? quiet(c, f) : ink(c), gap: 22 })
  })
  const ax = c.M + cw + gap / 2, ay = Math.round(y0 + bh / 2)
  shape(c, saffron(c, 2.2), Math.round(ax - 34), ay - 34, 68, 68, { shape: 'chevron', animate: 'accent' })
}

/** The headline figure huge in saffron at the left, what it is under it, the context as three short columns on dotted rules; the outreach map at the right. */
function bigNumberHcp(c: Ctx, s: C<'big-number'>) {
  keepGround(c)
  dotMap(c, Math.round(c.W * 0.64), 40, Math.round(c.W * 0.36) - 40, c.H - 80, 46, [[0.3, 0.36], [0.46, 0.52], [0.36, 0.7], [0.66, 0.58]])
  const x = c.M, w = Math.round(c.W * 0.58) - x
  let y = c.M
  if (s.title) y = head(c, s.title, x, y, w, { size: 50 }) + 20
  const n = s.context.length
  const gap = 40
  const ccw = n ? (w - gap * (n - 1)) / n : w
  const ctxH = n ? Math.min(250, Math.max(...s.context.map((t) => textNeed(c, 'caption', [para(t)], ccw, 20))) + 30) : 0
  const lh = Math.min(140, textNeed(c, 'subtitle', [para(s.label)], w, 28) + 10)
  const vh = Math.max(150, c.bottom - (n ? ctxH + 40 : 0) - lh - 20 - y)
  figure(c, s.value, x, y, w, vh, oneLine(c, s.value, w, 260, 90), { color: saffron(c, 3), valign: 'bottom', min: 80 })
  text(c, 'subtitle', [para(s.label)], x, y + vh + 14, w, lh, 28, { min: 22, animate: false, color: ink(c), weight: 500, valign: 'top' })
  if (!n) return
  const ty = c.bottom - ctxH
  s.context.forEach((t, i) => {
    const cx = x + i * (ccw + gap)
    for (let xx = cx; xx < cx + ccw - 4; xx += 22) shape(c, i === 0 ? mint(c, 2) : dim(c), Math.round(xx), ty, 8, 8, { shape: 'ellipse', decorative: true })
    note(c, t, cx, ty + 26, ccw, ctxH - 26, { color: ink(c) })
  })
}

/** A voice from the field: the picture in a large circle with a mint ring at the left, a saffron cross badge on its edge; the words large at the right and the speaker
 *  under a short saffron bar. */
function quoteHcp(c: Ctx, s: C<'quote'>) {
  keepGround(c)
  patch(c)
  const has = !!c.photo
  const R = has ? Math.round(Math.min(c.H * 0.3, inner(c) * 0.18)) : 0
  const cx = c.M + R + 20, cy = Math.round(c.H / 2 + 20)
  if (has) {
    shape(c, 'none', cx - R - 18, cy - R - 18, 2 * R + 36, 2 * R + 36, { shape: 'ellipse', stroke: mint(c, 2.2), strokeWidth: 4, decorative: true })
    picture(c, c.photo!, cx - R, cy - R, 2 * R, 2 * R, { clip: 'circle' })
    crossBadge(c, Math.round(cx + R * 0.72), Math.round(cy - R * 0.72), 38, true)
  } else crossBadge(c, c.M + 40, c.M + 60, 40, true)
  const x = has ? cx + R + 120 : c.M + 140, w = c.W - c.M - x
  const ah = s.attribution ? 130 : 0
  const top = c.M + 60
  text(c, 'quote', [para(s.quote)], x, top, w, c.bottom - top - ah - 20, 52, { weight: 500, lineHeight: 1.22, valign: 'middle', min: 28, color: ink(c) })
  if (!s.attribution) return
  const ay = c.bottom - ah + 20
  shape(c, saffron(c, 2.2), x, ay, 72, 8, { radius: 4, animate: 'accent' })
  const m = s.attribution.match(/^([^,—–]+)[,—–]\s*(.+)$/)
  text(c, 'caption', [para(m ? m[1]!.trim() : s.attribution)], x, ay + 26, w, 44, 23, { min: 16, animate: false, color: ink(c), weight: 700, valign: 'top' })
  if (m) note(c, m[2]!.trim(), x, ay + 72, w, 40, { color: mint(c, 4.5) })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'hcp-signs': { draw: agendaHcp, ...W } },
    metrics: { 'hcp-tally': { draw: metricsHcp, ...W } },
    pillars: { 'hcp-districts': { draw: pillarsHcp, ...W } },
    chart: { 'hcp-board': { draw: chartHcp, ...W } },
    table: { 'hcp-register': { draw: tableHcp, ...W } },
    process: { 'hcp-route': { draw: processHcp, ...W } },
    timeline: { 'hcp-season': { draw: timelineHcp, ...W } },
    'split-image-text': { 'hcp-field': { draw: splitHcp, ...W } },
    comparison: { 'hcp-shift': { draw: comparisonHcp, ...W } },
    'big-number': { 'hcp-headline': { draw: bigNumberHcp, own: true, ...W } },
    quote: { 'hcp-voice': { draw: quoteHcp, own: true, ...W } },
  },
  covers: { 'hcp-camp': { draw: coverHcp, fits: wideFit } },
}
