import type { SlideContent } from '@prompttoppt/validation'
import { accentOn, chartEl, contentImage, contrastRatio, fmt, hairline, hug, initialsOf, inkOn, inner, k, maxCells, mix, n2, onBg, para, picture, shape, solid, strong, strong2, text, textNeed, tint, withUnit, type Ctx, type Cover, type R5Set } from './kit'

/**
 * Round 6, Pitch & Investors: the compositions of three templates, none shared with any other template (docs/TEMPLATE_REDESIGN_PLAN.md "Round 6").
 *  · HOCKEY STICK (light)     hk-*   a Series A investor deck: the hockey-stick curve (flat, then the climb) under every title, nested TAM/SAM/SOM circles, traction columns that climb
 *  · COUNTDOWN (dark)         cdn-*  a demo-day pitch: a stage clock, one huge number per slide inside a dial, tick rulers, split times
 *  · CLIMATE STRIPES (light)  cls-*  a climate-tech pitch: warming stripes from deep blue to red, impact figures beside revenue, a cooling path
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
const wide = (c: Ctx) => c.W >= c.H * 1.6
const W = { fits: wide }
const P = (c: Ctx) => k(c).primary
const A = (c: Ctx) => k(c).accent
const ink = (c: Ctx) => k(c).textPrimary
const isDarkBg = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
/** a slightly raised face on the slide body (lighter on a dark slide, darker on a light one) */
const raise = (c: Ctx, t: number) => mix(c.bodyBg, isDarkBg(c) ? '#FFFFFF' : '#000000', t)
const faint = (c: Ctx, t = 0.75) => mix(ink(c), c.bodyBg, t)

// ── shared helpers ───────────────────────────────────────────────────────────

/** a straight bar between two points (a rotated rectangle with round ends) */
function seg(c: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, th: number) {
  const len = Math.hypot(x2 - x1, y2 - y1)
  shape(c, color, (x1 + x2) / 2 - len / 2, (y1 + y2) / 2 - th / 2, len, th, { rotation: (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI, radius: th / 2, decorative: true })
}
/** a polyline of bars, with a round joint at every bend */
function path(c: Ctx, pts: [number, number][], color: string, th: number) {
  pts.slice(0, -1).forEach((p, i) => seg(c, p[0], p[1], pts[i + 1]![0], pts[i + 1]![1], color, th))
  pts.slice(1, -1).forEach((p) => shape(c, color, p[0] - th / 2, p[1] - th / 2, th, th, { shape: 'ellipse', decorative: true }))
}
const ring = (c: Ctx, cx: number, cy: number, r: number, color: string, th: number) => shape(c, 'none', cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', stroke: color, strokeWidth: th, decorative: true })
const disc = (c: Ctx, cx: number, cy: number, r: number, fill: string) => shape(c, fill, cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', decorative: true })

/** a table with its own text size and column shares */
type Tbl = { fontSize?: number; columnWidths?: number[]; headerFill?: string; headerColor?: string; rowFill?: string; altRowFill?: string; textColor?: string; borderColor?: string; highlights?: { row: number; column: number; fill: string }[] }
function tbl(c: Ctx, s: C<'table'>, x: number, y: number, w: number, h: number, o: Tbl) {
  c.els.push({ type: 'table', id: c.id(), x, y, width: w, height: h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, ...o, animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}
/** the largest text size (up to `max`) at which the table's rows, wrapped at their column share, fit in `room`; the renderer grows a row with its text, so `h` is the real height */
function tableFit(s: C<'table'>, room: number, width: number, max = 44) {
  const shares = s.header.map((_, i) => (i === 0 ? (s.header.length > 2 ? 1.5 : 1.2) : 1))
  const sum = shares.reduce((a, b) => a + b, 0)
  const heightAt = (f: number) => {
    const row = (cells: string[]) => 0.93 * f + 1.3 * f * Math.max(...cells.map((t, i) => Math.max(1, Math.ceil((t.length * 0.56 * f) / Math.max(40, (width * shares[i]!) / sum - f)))))
    return row(s.header) + s.rows.reduce((a, r) => a + row(r), 0)
  }
  let f = max
  while (f > 24 && heightAt(f) > room) f -= 2
  return { h: Math.min(room, Math.round(heightAt(f))), fontSize: f, columnWidths: shares }
}

/** three readings taken from the chart's own figures: for a trend (line, area, or bars over time) the first, the latest and the change; otherwise the highest, the lowest and the average */
const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
const timeLike = (s: C<'chart'>) => !isPie(s) && /^(Q[1-4]|H[12]|FY|W\d|Week|Month|(19|20)\d\d|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.test((s.labels[0] ?? '').trim())
type Reading = { label: string; value: string; delta?: boolean }
function readings(s: C<'chart'>): { items: Reading[]; key: number } {
  const v = s.series[0]?.values ?? []
  if (!v.length) return { items: [], key: 0 }
  const u = (x: number) => withUnit(fmt(x), s.unit)
  const L = (i: number) => s.labels[i] ?? ''
  if ((s.chartType === 'line' || s.chartType === 'area' || timeLike(s)) && v.length > 1) {
    const last = v.length - 1
    const ch = v[0] !== 0 ? ((v[last]! - v[0]!) / Math.abs(v[0]!)) * 100 : undefined
    return { key: 1, items: [{ label: L(0), value: u(v[0]!) }, { label: L(last), value: u(v[last]!) }, ...(ch !== undefined ? [{ label: `${L(0)} → ${L(last)}`, value: `${ch >= 0 ? '+' : '−'}${Math.abs(Math.round(ch)).toLocaleString('en-US')}%`, delta: true }] : [])] }
  }
  const hi = v.indexOf(Math.max(...v)), lo = v.indexOf(Math.min(...v))
  const avg = v.reduce((a, b) => a + b, 0) / v.length
  return { key: 0, items: [{ label: L(hi), value: u(v[hi]!) }, { label: L(lo), value: u(v[lo]!) }, { label: 'Average', value: u(avg), delta: true }] }
}
/** the size at which a figure stays on one line in `w` (wide figures wrap otherwise, digits and all) */
const vSize = (t: string, w: number, max: number) => Math.max(40, Math.min(max, Math.floor(w / (Math.max(2, [...t].length) * 0.6))))
/** a small label in the secondary colour (readable size, never squeezed below the caption floor) */
const label = (c: Ctx, t: string, x: number, y: number, w: number, h = 40, align: 'left' | 'center' | 'right' = 'left', color = 'textSecondary') =>
  text(c, 'caption', [para(t)], x, y, w, h, 18, { color, align, weight: 700, animate: false })

// ═══════════════════════════ HOCKEY STICK (light) ═══════════════════════════

/** the hockey stick: a flat run near the foot, then the climb (0 → 1 of the box's height) */
const lift = (t: number, p = 3, base = 0.12) => base + (1 - base) * Math.pow(Math.max(0, Math.min(1, t)), p)
const stickPts = (x: number, y: number, w: number, h: number, p = 3, base = 0.12, n = 24): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => [x + (w * i) / n, y + h * (1 - lift(i / n, p, base))] as [number, number])
/** the area under the curve, and the curve itself on top */
function stickArea(c: Ctx, x: number, y: number, w: number, h: number, fill: string, line: string, th: number, p = 3, base = 0.12) {
  const pts: [number, number][] = [[0, 1], ...Array.from({ length: 25 }, (_, i) => [i / 24, 1 - lift(i / 24, p, base)] as [number, number]), [1, 1]]
  shape(c, fill, x, y, w, h, { shape: 'polygon', points: pts, decorative: true })
  path(c, stickPts(x, y, w, h, p, base), line, th)
}
/** a little hockey stick: a flat run, then a steep rise ending in a dot */
function glyph(c: Ctx, x: number, y: number, w: number, color: string, th = 6) {
  seg(c, x, y, x + w * 0.5, y, color, th)
  seg(c, x + w * 0.5, y, x + w, y - w * 0.62, color, th)
  disc(c, x + w, y - w * 0.62, th * 1.5, color)
}

/** The title over a hairline whose right end kinks up into a hockey stick: returns where the body starts. */
function hkHead(c: Ctx, title: string, o: { x?: number; w?: number } = {}): number {
  const x = o.x ?? c.M, w = o.w ?? inner(c)
  text(c, 'title', [para(title)], x, c.M - 6, w - 150, 150, 64, { valign: 'bottom', min: 34 })
  const ry = c.M + 160
  shape(c, faint(c, 0.7), x, ry - 2, w - 118, 4, { animate: 'accent' })
  seg(c, x + w - 120, ry, x + w - 14, ry - 74, A(c), 7)
  disc(c, x + w - 14, ry - 74, 11, A(c))
  return ry + 40
}

/**
 * The curve runs in flat from the left edge along the foot of the slide, then climbs off the TOP edge (its box reaches above the slide, so the line leaves through the
 * top, never through the corner, and the area under it fills the right edge to the top: no hard edge anywhere); the picture in a ringed circle above the flat run; the title on the left.
 */
function coverCurve(c: Ctx, s: Cover) {
  const top = -Math.round(c.H * 0.14), h = c.H - top
  stickArea(c, 0, top, c.W, h, tint(c, P(c), 0.86), A(c), 12, 3.6, Math.round(c.H * 0.085) / h)
  const D = Math.round(c.H * 0.4), px = Math.round(c.W * 0.52), py = Math.round(c.H * 0.13)
  ring(c, px + D / 2, py + D / 2, D / 2 + 20, P(c), 4)
  if (c.photo) picture(c, c.photo, px, py, D, D, { clip: 'circle' })
  else {
    const f = solid(P(c))
    shape(c, f, px, py, D, D, { shape: 'ellipse', animate: 'card' })
    glyph(c, px + D * 0.22, py + D * 0.66, D * 0.56, onBg(c, f), 12)
  }
  const tw = px - c.M - 80
  glyph(c, c.M, c.H * 0.17, 64, A(c), 7)
  text(c, 'title', [para(s.title)], c.M, c.H * 0.21, tw, c.H * 0.42, 84, { valign: 'bottom' })
  shape(c, P(c), c.M, c.H * 0.63 + 22, 120, 8, { radius: 4, animate: 'accent' })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, c.H * 0.63 + 56, tw, 180, 28, { color: 'textSecondary', animate: 'body' })
}

/** The chart on the left; on the right a tall card in the brand colour with the latest figure, the change since the start and the takeaway, a hockey stick at its foot. */
function chartTip(c: Ctx, s: C<'chart'>) {
  const y = hkHead(c, s.title)
  const cw = Math.round(inner(c) * 0.66), h = c.bottom - y
  chartEl(c, s, c.M, y, cw - 40, h)
  const x = c.M + cw + 20, w = c.W - c.M - x
  const fill = solid(P(c)), fg = inkOn(c, fill)
  shape(c, fill, x, y, w, h, { radius: 18, animate: 'card' })
  const { items, key } = readings(s)
  const main = items[key]
  let ty = y + 34
  if (main) {
    label(c, main.label, x + 40, ty, w - 80, 40, 'left', fg)
    text(c, 'metric', [para(main.value)], x + 40, ty + 40, w - 80, 120, 92, { color: fg, valign: 'middle', animate: false })
    ty += 170
  }
  const d = items.find((r) => r.delta)
  if (d) {
    text(c, 'metric', [para(d.value)], x + 40, ty, w - 80, 76, 56, { color: accentOn(c, fill), valign: 'middle', animate: false })
    label(c, d.label, x + 40, ty + 76, w - 80, 40, 'left', fg)
    ty += 136
  }
  text(c, 'body', [para(s.takeaway)], x + 40, ty, w - 80, y + h - 130 - ty, 22, { color: fg, animate: 'body' })
  glyph(c, x + 40, y + h - 46, 120, mix(fg, fill, 0.35), 7)
}

/** The table on a white sheet with rounded corners: a header in the brand colour, banded rows, the best figure of each column marked. */
function tableSheet(c: Ctx, s: C<'table'>) {
  const y = hkHead(c, s.title)
  const pad = 28, room = c.bottom - y
  const f = tableFit(s, room - 2 * pad, inner(c) - 2 * pad)
  const sh = f.h + 2 * pad
  const top = y + Math.round((room - sh) * 0.25)
  shape(c, k(c).surface, c.M, top, inner(c), sh, { radius: 18, stroke: hairline(c), strokeWidth: 2, animate: 'card' })
  const head = solid(P(c)), alt = tint(c, P(c), 0.94)
  tbl(c, s, c.M + pad, top + pad, inner(c) - 2 * pad, f.h, { fontSize: f.fontSize, columnWidths: f.columnWidths, headerFill: head, headerColor: inkOn(c, head), rowFill: k(c).surface, altRowFill: alt, textColor: inkOn(c, alt), borderColor: hairline(c), highlights: maxCells(s, tint(c, A(c), 0.74)) })
}

/** The figures as columns that climb from left to right, each a step higher; the last and tallest in the brand colour. */
function metricsClimb(c: Ctx, s: C<'metrics'>) {
  const y = hkHead(c, s.title)
  const n = s.metrics.length, g = 28, cw = (inner(c) - g * (n - 1)) / n, tw = cw - 64
  const room = c.bottom - y
  const parts = s.metrics.map((m) => {
    const lh = Math.min(150, textNeed(c, 'heading', [para(m.label)], tw, 26) + 6)
    const dh = m.detail ? Math.min(170, textNeed(c, 'caption', [para(m.detail)], tw, 20) + 6) : 0
    return { lh, dh, need: 30 + 116 + 10 + lh + dh + 28 }
  })
  const base = Math.min(room, Math.max(room * 0.52, ...parts.map((p) => p.need)))
  s.metrics.forEach((m, i) => {
    const p = parts[i]!
    const h = base + (room - base) * (n === 1 ? 1 : i / (n - 1))
    const x = c.M + i * (cw + g), top = c.bottom - h
    const last = i === n - 1
    const fill = last ? solid(P(c)) : tint(c, P(c), 0.92 - 0.06 * i)
    const fg = inkOn(c, fill)
    shape(c, fill, x, top, cw, h, { radius: 16, animate: 'card' })
    seg(c, x + cw - 90, top + 44, x + cw - 40, top + 44 - 30, last ? accentOn(c, fill) : A(c), 6)
    let ty = top + 30
    text(c, 'metric', [para(m.value)], x + 32, ty, tw - 60, 116, 88, { color: last ? fg : strong(c), valign: 'middle', animate: false })
    ty += 126
    text(c, 'heading', [para(m.label)], x + 32, ty, tw, p.lh, 26, { color: fg, animate: 'body' })
    ty += p.lh
    if (m.detail) text(c, 'caption', [para(m.detail)], x + 32, ty, tw, Math.max(p.dh, top + h - ty - 24), 20, { color: last ? fg : 'textSecondary', animate: false })
  })
}

/** only when every stage's words fit its row at the smallest readable size */
const marketFits = (c: Ctx, s: C<'funnel'>) => {
  if (!wide(c)) return false
  const room = c.bottom - (c.M + 200), rh = room / s.stages.length
  const lw = c.W - c.M - (c.M + 10 + 2 * Math.min(room / 2, inner(c) * 0.21) + 150)
  const vw = s.stages.some((st) => st.value) ? Math.min(320, lw * 0.36) : 0
  return s.stages.every((st) => Math.max(56, textNeed(c, 'heading', [para(st.label)], lw - vw, 22) + 2) + 8 + (st.detail ? textNeed(c, 'caption', [para(st.detail)], lw, 16) : 0) <= rh)
}
/** The market as nested circles in the lower left corner (TAM holds SAM holds SOM), the innermost in the brand colour; each joined to its figure and words on the right. */
function funnelMarket(c: Ctx, s: C<'funnel'>) {
  const y = hkHead(c, s.title)
  const n = s.stages.length, room = c.bottom - y
  const R = Math.min(room / 2, inner(c) * 0.21)
  const x0 = c.M + 10, base = c.bottom
  const radii = s.stages.map((_, i) => R * (1 - (i * 0.7) / Math.max(1, n - 1)))
  radii.forEach((r, i) => {
    const last = i === n - 1
    const fill = last ? solid(P(c)) : tint(c, P(c), 0.88 - (0.42 * i) / Math.max(1, n - 1))
    shape(c, fill, x0, base - 2 * r, 2 * r, 2 * r, { shape: 'ellipse', stroke: c.bodyBg, strokeWidth: 3, animate: 'card' })
  })
  const lx = x0 + 2 * R + 150, lw = c.W - c.M - lx
  const rh = room / n
  const vw = s.stages.some((st) => st.value) ? Math.min(320, lw * 0.36) : 0
  s.stages.forEach((st, i) => {
    const r = radii[i]!
    const ry = y + i * rh
    const dNeed = st.detail ? textNeed(c, 'caption', [para(st.detail)], lw, 16) : 0
    const top = Math.max(56, textNeed(c, 'heading', [para(st.label)], lw - vw, 22) + 2, Math.min(96, rh * 0.56, rh - 10 - dNeed))
    const my = ry + top / 2
    seg(c, x0 + r, base - 2 * r + 4, lx - 30, my, faint(c, 0.45), 3)
    disc(c, x0 + r, base - 2 * r + 4, 9, A(c))
    disc(c, lx - 30, my, 7, A(c))
    if (st.value) text(c, 'metric', [para(st.value)], lx, ry, vw - 20, top, 60, { color: strong(c), valign: 'middle', animate: false })
    text(c, 'heading', [para(st.label)], lx + vw, ry, lw - vw, top, 30, { valign: 'middle', animate: 'body' })
    if (st.detail) text(c, 'caption', [para(st.detail)], lx, ry + top + 2, lw, rh - top - 8, 20, { color: 'textSecondary', animate: false })
    if (i < n - 1) shape(c, hairline(c), lx, ry + rh - 3, lw, 2)
  })
}

/** The steps along a hockey-stick curve: slow at first, then the climb; each node drops a line to its column of words; the last node is the big one. */
function processRamp(c: Ctx, s: C<'process'>) {
  const y = hkHead(c, s.title)
  const n = s.steps.length, cw = inner(c) / n
  const bandH = 210, p = 2.4, base = 0.1
  stickArea(c, c.M, y, inner(c), bandH, tint(c, P(c), 0.93), A(c), 6, p, base)
  const colTop = y + bandH + 40
  s.steps.forEach((st, i) => {
    const t = (i + 0.5) / n
    const nx = c.M + cw * (i + 0.5), ny = y + bandH * (1 - lift(t, p, base))
    seg(c, nx, ny, nx, colTop - 10, faint(c, 0.55), 2)
    const last = i === n - 1
    const D = last ? 74 : 58
    const f = last ? solid(P(c)) : k(c).surface
    shape(c, f, nx - D / 2, ny - D / 2, D, D, { shape: 'ellipse', ...(last ? {} : { stroke: P(c), strokeWidth: 4 }), animate: 'card' })
    text(c, 'caption', [para(n2(i))], nx - D / 2, ny - D / 2, D, D, 20, { color: last ? inkOn(c, f) : strong(c), align: 'center', valign: 'middle', weight: 800, animate: false })
    const x = c.M + cw * i + 16, w = cw - 32
    const lh = Math.min(140, textNeed(c, 'heading', [para(st.label)], w, 30) + 6)
    if (last) shape(c, tint(c, P(c), 0.9), x - 12, colTop - 16, w + 24, c.bottom - colTop + 16, { radius: 12, animate: false })
    text(c, 'heading', [para(st.label)], x, colTop, w, lh, 30, { color: last ? strong(c) : 'textPrimary', animate: 'body' })
    text(c, 'body', [para(st.detail)], x, colTop + lh + 8, w, c.bottom - colTop - lh - 16, 26, { color: 'textSecondary', animate: false })
  })
}

const fieldGeo = (c: Ctx) => {
  const y = c.M + 200
  const ax = c.M + 60
  const gw = c.W - c.M - ax, gh = c.bottom - y - 66
  return { y, ax, gw, gh, qw: (gw - 20) / 2, qh: (gh - 20) / 2 }
}
const fieldFits = (c: Ctx, s: C<'matrix'>) => {
  if (!wide(c)) return false
  const { qw, qh } = fieldGeo(c)
  return s.quadrants.every((q) => textNeed(c, 'heading', [para(q.heading)], qw - 64, 28) + textNeed(c, 'body', q.bullets.map((b) => para(b, 'bullet')), qw - 64, 18) <= qh - 60)
}
/** The competitive map: two arrows for the axes, four quadrants; the top right one (where the company wants to be) in the brand colour with a hockey stick. */
function matrixField(c: Ctx, s: C<'matrix'>) {
  const y = hkHead(c, s.title)
  const { ax, gw, qw } = fieldGeo(c)
  const gh = c.bottom - y - 66, qh = (gh - 20) / 2
  const axis = faint(c, 0.4)
  shape(c, axis, c.M + 22, y + 10, 4, gh + 10, { decorative: true })
  shape(c, axis, c.M + 10, y - 8, 28, 24, { shape: 'triangle', decorative: true })
  shape(c, axis, ax, y + gh + 18, gw - 16, 4, { decorative: true })
  shape(c, axis, c.W - c.M - 22, y + gh + 8, 24, 24, { shape: 'triangle', rotation: 90, decorative: true })
  if (s.yLabel) text(c, 'caption', [para(s.yLabel)], c.M + 24 - gh / 4, y + gh / 2 - 22, gh / 2, 40, 18, { color: 'textSecondary', align: 'center', weight: 700, rotation: -90, animate: false })
  if (s.xLabel) label(c, s.xLabel, c.W - c.M - 500, y + gh + 28, 470, 40, 'right')
  s.quadrants.forEach((q, i) => {
    const x = ax + (i % 2) * (qw + 20), qy = y + (i < 2 ? 0 : qh + 20)
    const win = i === 1
    const fill = win ? solid(P(c)) : i === 2 ? raise(c, 0.04) : k(c).surface
    shape(c, fill, x, qy, qw, qh, { radius: 14, ...(win ? {} : { stroke: hairline(c), strokeWidth: 2 }), animate: 'card' })
    const fg = inkOn(c, fill)
    if (win) glyph(c, x + qw - 110, qy + 64, 70, accentOn(c, fill), 6)
    const hh = Math.min(100, textNeed(c, 'heading', [para(q.heading)], qw - 64 - (win ? 110 : 0), 32) + 6)
    text(c, 'heading', [para(q.heading)], x + 32, qy + 26, qw - 64 - (win ? 110 : 0), hh, 32, { color: win ? fg : strong(c), animate: 'body' })
    text(c, 'body', q.bullets.map((b) => para(b, 'bullet')), x + 32, qy + 40 + hh, qw - 64, qh - 60 - hh, 26, { color: fg, byParagraph: true, animate: false })
  })
}

/** The team as cards that climb a step from left to right, an initials disc in the brand colour on each. */
function teamBench(c: Ctx, s: C<'team'>) {
  const y = hkHead(c, s.title)
  const n = s.people.length
  const cols = n <= 4 ? n : 3, rows = Math.ceil(n / cols)
  const g = 24, step = rows === 1 ? 34 : 18
  const cw = (inner(c) - g * (cols - 1)) / cols
  const room = c.bottom - y - step * (cols - 1)
  const avail = (room - g * (rows - 1)) / rows
  const stacked = rows === 1
  const D = stacked ? 104 : 88
  const tw = stacked ? cw - 64 : cw - D - 76
  const nameS = stacked ? 34 : 30, bioS = stacked ? 26 : 22
  const needs = s.people.map((p) => textNeed(c, 'heading', [para(p.name)], tw, nameS) + textNeed(c, 'caption', [para(p.role)], tw, 20) + (p.bio ? textNeed(c, 'body', [para(p.bio)], tw, bioS) + 12 : 0) + 24)
  const ch = stacked ? Math.min(avail, Math.max(avail * 0.78, 36 + D + 20 + Math.max(...needs) + 28)) : avail
  s.people.forEach((p, i) => {
    const col = i % cols, row = Math.floor(i / cols)
    const x = c.M + col * (cw + g), cy = y + step * (cols - 1 - col) + row * (ch + g) + (stacked ? Math.round((avail - ch) * 0.4) : 0)
    shape(c, k(c).surface, x, cy, cw, ch, { radius: 16, stroke: hairline(c), strokeWidth: 2, animate: 'card' })
    shape(c, A(c), x + 32, cy, 64, 8, { animate: false })
    const f = solid(P(c))
    const dx = x + 32, dy = cy + 30
    shape(c, f, dx, dy, D, D, { shape: 'ellipse', animate: false })
    text(c, 'heading', [para(initialsOf(p.name))], dx, dy, D, D, 30, { color: onBg(c, f), align: 'center', valign: 'middle', animate: false })
    const tx = stacked ? x + 32 : x + 32 + D + 28
    let ty = stacked ? dy + D + 20 : cy + 30
    const bottom = cy + ch - 24
    const nh = Math.min(textNeed(c, 'heading', [para(p.name)], tw, nameS) + 4, (bottom - ty) * 0.4)
    text(c, 'heading', [para(p.name)], tx, ty, tw, nh, nameS, { animate: 'body' })
    ty += nh
    const rh = Math.min(textNeed(c, 'caption', [para(p.role)], tw, 20) + 4, (bottom - ty) * 0.4)
    text(c, 'caption', [para(p.role)], tx, ty, tw, rh, 20, { color: strong(c), weight: 700, animate: false })
    ty += rh + 10
    if (p.bio) text(c, 'body', [para(p.bio)], tx, ty, tw, bottom - ty, bioS, { color: 'textSecondary', animate: false })
  })
}

/** The ask: the sum huge on the left over a hockey-stick curve, what it is for under it; where the money goes on the right, each line led by a rising mark. */
function bigAsk(c: Ctx, s: C<'big-number'>) {
  const y = s.title ? hkHead(c, s.title) : c.M + 40
  // the curve rises to a dot; the area under it fades out towards its rising end, so it never stops at a hard vertical edge in the middle of the slide
  const ay = c.H * 0.72, aw = c.W * 0.5, ah = c.H * 0.28, under = tint(c, P(c), 0.88)
  shape(c, under, 0, ay, aw, ah, { shape: 'polygon', points: [[0, 1], ...Array.from({ length: 25 }, (_, i) => [i / 24, 1 - lift(i / 24, 3, 0.1)] as [number, number]), [1, 1]], gradient: { from: under, to: c.bodyBg, angle: 90 }, decorative: true })
  const line = stickPts(0, ay, aw, ah, 3, 0.1)
  path(c, line, A(c), 8)
  const end = line[line.length - 1]!
  disc(c, end[0], end[1], 12, A(c))
  const has = s.context.length > 0
  const lw = has ? inner(c) * 0.5 : inner(c)
  const vh = Math.min(280, c.H * 0.72 - y - 200)
  text(c, 'metric', [para(s.value)], c.M, y, lw, vh, vSize(s.value, lw, 240), { color: strong(c), valign: 'bottom', animate: false })
  text(c, 'heading', [para(s.label)], c.M, y + vh + 14, lw - 40, c.H * 0.72 - y - vh - 30, 36, { animate: 'body' })
  if (!has) return
  const x = c.M + lw + 90, w = c.W - c.M - x
  const n = s.context.length
  const room = c.bottom - y
  const rh = Math.min(190, room / n)
  const top = y + (room - rh * n) * 0.35
  s.context.forEach((t, i) => {
    const ry = top + i * rh
    shape(c, hairline(c), x, ry, w, 2)
    glyph(c, x, ry + rh / 2 + 12, 44, A(c), 6)
    text(c, 'body', [para(t)], x + 80, ry + 10, w - 80, rh - 20, 26, { valign: 'middle', animate: 'body' })
  })
  shape(c, hairline(c), x, top + n * rh, w, 2)
}

/** The picture runs off the right edge with its left side cut on a rising slant, an accent line along the cut; the points on the left, each led by a small hockey stick. */
function splitSlope(c: Ctx, s: C<'split-image-text'>) {
  const px = Math.round(c.W * 0.55), pw = c.W - px
  contentImage(c, s, px, 0, pw, c.H, 0)
  const cut = Math.round(pw * 0.24)
  shape(c, c.bodyBg, px - 2, -2, cut + 4, c.H + 4, { shape: 'polygon', points: [[0, 0], [1, 0], [0, 1]], decorative: true })
  seg(c, px + cut, 0, px, c.H, A(c), 9)
  const w = px - c.M - 70
  const y = hkHead(c, s.title, { w })
  const n = s.bullets.length
  const rh = Math.min(160, (c.bottom - y) / n)
  s.bullets.forEach((b, i) => {
    const ry = y + i * rh
    glyph(c, c.M, ry + rh / 2 + 10, 40, A(c), 6)
    text(c, 'body', [para(b)], c.M + 70, ry + 4, w - 70, rh - 8, 26, { valign: 'middle', animate: 'body' })
    if (i < n - 1) shape(c, hairline(c), c.M + 70, ry + rh, w - 70, 2)
  })
}

/** only when every pillar's words fit its column at the smallest readable size (else the usual pillars slide) */
const forcesFits = (c: Ctx, s: C<'pillars'>) => {
  if (!wide(c)) return false
  const n = s.pillars.length, cw = (inner(c) - 28 * (n - 1)) / n, tw = cw - 64
  const y = c.M + 200 + (s.intro ? Math.min(124, textNeed(c, 'body', [para(s.intro)], inner(c) * 0.75, 22) + 4) + 18 : 0)
  const room = c.bottom - (y + 34 * (n - 1)) - 140 - 24 - 12
  return s.pillars.every((p) => textNeed(c, 'heading', [para(p.heading)], tw, 22) + textNeed(c, 'body', [para(p.detail)], tw, 17) <= room)
}
/** The forces as columns with slanted tops, each starting a step higher than the one before; the last in the brand colour. */
function pillarsForces(c: Ctx, s: C<'pillars'>) {
  let y = hkHead(c, s.title)
  if (s.intro) {
    const ih = Math.min(124, textNeed(c, 'body', [para(s.intro)], inner(c) * 0.75, 22) + 4)
    text(c, 'body', [para(s.intro)], c.M, y - 6, inner(c) * 0.75, ih, 22, { color: 'textSecondary', animate: 'body' })
    y += ih + 18
  }
  const n = s.pillars.length, g = 28, cw = (inner(c) - g * (n - 1)) / n, tw = cw - 64
  const rise = 34
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + g)
    const top = y + rise * (n - 1 - i)
    const h = c.bottom - top
    const last = i === n - 1
    const fill = last ? solid(P(c)) : k(c).surface
    const fg = inkOn(c, fill)
    shape(c, fill, x, top, cw, h, { shape: 'polygon', points: [[0, 50 / h], [1, 0], [1, 1], [0, 1]], ...(last ? {} : { stroke: hairline(c), strokeWidth: 2 }), animate: 'card' })
    text(c, 'metric', [para(n2(i))], x + 32, top + 62, 140, 64, 48, { color: last ? accentOn(c, fill) : strong(c), valign: 'middle', animate: false })
    const bottom = c.bottom - 24
    let ty = top + 140
    const hh = Math.min(textNeed(c, 'heading', [para(p.heading)], tw, 32) + 6, Math.max(textNeed(c, 'heading', [para(p.heading)], tw, 22) + 6, bottom - ty - 12 - textNeed(c, 'body', [para(p.detail)], tw, 17)))
    text(c, 'heading', [para(p.heading)], x + 32, ty, tw, hh, 32, { color: fg, animate: 'body' })
    ty += hh + 12
    text(c, 'body', [para(p.detail)], x + 32, ty, tw, bottom - ty, 26, { color: last ? fg : 'textSecondary', animate: false })
  })
}

// ═══════════════════════════ COUNTDOWN (dark) ═══════════════════════════

/** the signal colour for the big figures: the brand colour when it reads on the slide, else the strongest that does */
const sig = (c: Ctx) => (contrastRatio(P(c), c.bodyBg) >= 4.5 ? P(c) : strong(c))

/** a stopwatch dial: tick marks round a circle (every fifth longer), the first `lit` share of them in the brand colour */
function tickRing(c: Ctx, cx: number, cy: number, r: number, lit: number, o: { n?: number; len?: number; th?: number } = {}) {
  const n = o.n ?? 60, len = o.len ?? Math.max(10, r * 0.09), th = o.th ?? Math.max(3, Math.round(r * 0.016))
  const off = faint(c, 0.72)
  for (let i = 0; i < n; i++) {
    const a = -90 + (i * 360) / n
    const L = i % 5 === 0 ? len * 1.7 : len
    const rr = r - L / 2
    const x = cx + rr * Math.cos((a * Math.PI) / 180), y = cy + rr * Math.sin((a * Math.PI) / 180)
    shape(c, i < lit * n ? P(c) : off, x - th / 2, y - L / 2, th, L, { rotation: a - 90, decorative: true })
  }
}
/** a timer ruler: a row of ticks (every fifth taller), the first `lit` share lit */
function ruler(c: Ctx, x: number, y: number, w: number, lit = 0.25) {
  const step = 24, n = Math.floor(w / step)
  for (let i = 0; i <= n; i++) {
    const tall = i % 5 === 0
    shape(c, i / n <= lit ? P(c) : faint(c, 0.72), x + i * step, y + (tall ? 0 : 12), 4, tall ? 26 : 14, { decorative: true })
  }
}
/** The title in tall capitals over a timer ruler: returns where the body starts. */
function cdnHead(c: Ctx, title: string, o: { x?: number; w?: number } = {}): number {
  const x = o.x ?? c.M, w = o.w ?? inner(c)
  text(c, 'title', [para(title)], x, c.M - 10, w, 140, 76, { valign: 'bottom', min: 40 })
  ruler(c, x, c.M + 140, w)
  return c.M + 140 + 26 + 34
}

/** A stage clock: the picture fills the right side, a stopwatch straddles its edge (ticks lit three quarters of the way round, a coral hand); the title huge on the left. */
function coverClock(c: Ctx, s: Cover) {
  const px = Math.round(c.W * 0.6)
  if (c.photo) picture(c, c.photo, px, 0, c.W - px, c.H)
  else shape(c, solid(mix(P(c), c.bodyBg, 0.8)), px, 0, c.W - px, c.H, { animate: 'card' })
  const r = Math.round(c.H * 0.29), cx = px, cy = Math.round(c.H * 0.6)
  shape(c, P(c), cx - 34, cy - r - 96, 68, 32, { radius: 6, decorative: true })
  shape(c, P(c), cx - 12, cy - r - 66, 24, 30, { decorative: true })
  disc(c, cx, cy, r + 36, c.bodyBg)
  ring(c, cx, cy, r + 36, P(c), 6)
  tickRing(c, cx, cy, r, 0.8)
  const a = ((-90 + 0.8 * 360) * Math.PI) / 180
  seg(c, cx, cy, cx + (r - 50) * Math.cos(a), cy + (r - 50) * Math.sin(a), A(c), 9)
  disc(c, cx, cy, 18, A(c))
  const tw = cx - r - 36 - 70 - c.M
  text(c, 'title', [para(s.title)], c.M, c.H * 0.1, tw, c.H * 0.48, 110, { valign: 'bottom' })
  ruler(c, c.M, c.H * 0.58 + 10, Math.min(tw, 480), 0.6)
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, c.H * 0.58 + 64, tw, c.H * 0.3, 30, { color: 'textSecondary', animate: 'body' })
}

/** One number inside a stopwatch dial, what it means under it; the context on the right, each line led by a lit tick. */
function bigDial(c: Ctx, s: C<'big-number'>) {
  const y = s.title ? cdnHead(c, s.title) : c.M
  const room = c.bottom - y
  const has = s.context.length > 0
  const r = Math.min(room / 2 - 6, inner(c) * 0.2)
  const cx = has ? c.M + r + 20 : c.W / 2, cy = y + room / 2
  tickRing(c, cx, cy, r, 0.82)
  ring(c, cx, cy, r * 0.8, faint(c, 0.85), 2)
  text(c, 'metric', [para(s.value)], cx - r * 0.72, cy - r * 0.56, r * 1.44, r * 0.74, vSize(s.value, r * 1.44, 250), { color: sig(c), align: 'center', valign: 'bottom', animate: false })
  text(c, 'heading', [para(s.label)], cx - r * 0.62, cy + r * 0.22, r * 1.24, r * 0.5, 28, { align: 'center', animate: 'body' })
  if (!has) return
  const x = cx + r + 110, w = c.W - c.M - x
  const n = s.context.length
  const rh = Math.min(200, room / n)
  const top = y + (room - rh * n) / 2
  s.context.forEach((t, i) => {
    const ry = top + i * rh
    shape(c, i === 0 ? A(c) : P(c), x, ry + rh / 2 - 28, 8, 56, { animate: false })
    text(c, 'body', [para(t)], x + 44, ry + 8, w - 44, rh - 16, 28, { valign: 'middle', animate: 'body' })
  })
}

/** The picture fills the left side up to a yellow edge; the points on the right, each led by a big numeral. */
function splitStage(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(c.W * 0.44)
  contentImage(c, s, 0, 0, pw, c.H, 0)
  shape(c, P(c), pw, 0, 14, c.H, { animate: false })
  const x = pw + 14 + 90, w = c.W - c.M - x
  const y = cdnHead(c, s.title, { x, w })
  const n = s.bullets.length
  const rh = Math.min(170, (c.bottom - y) / n)
  s.bullets.forEach((b, i) => {
    const ry = y + i * rh
    text(c, 'metric', [para(n2(i))], x, ry, 110, rh, 72, { color: sig(c), valign: 'middle', animate: false })
    text(c, 'body', [para(b)], x + 130, ry + 6, w - 130, rh - 12, 30, { valign: 'middle', animate: 'body' })
    if (i < n - 1) shape(c, faint(c, 0.82), x + 130, ry + rh, w - 130, 2)
  })
}

/** The chart on the left; a column of ticks; on the right the latest figure huge, the change in coral, the takeaway. */
function chartScore(c: Ctx, s: C<'chart'>) {
  const y = cdnHead(c, s.title)
  const cw = Math.round(inner(c) * 0.64), h = c.bottom - y
  chartEl(c, s, c.M, y, cw, h)
  const x = c.M + cw + 80, w = c.W - c.M - x
  for (let ty = y; ty <= c.bottom - 4; ty += 24) shape(c, faint(c, 0.75), x - 46, ty, (ty - y) % 120 === 0 ? 26 : 14, 4, { decorative: true })
  const { items, key } = readings(s)
  const main = items[key]
  let ty = y
  if (main) {
    label(c, main.label, x, ty, w)
    text(c, 'metric', [para(main.value)], x, ty + 40, w, 190, vSize(main.value, w, 170), { color: sig(c), valign: 'middle', animate: false })
    ty += 250
  }
  const d = items.find((r) => r.delta)
  if (d) {
    text(c, 'metric', [para(d.value)], x, ty, w, 96, 84, { color: strong(c), valign: 'middle', animate: false })
    label(c, d.label, x, ty + 96, w)
    ty += 160
  }
  text(c, 'body', [para(s.takeaway)], x, ty, w, c.bottom - ty, 24, { color: 'textSecondary', animate: 'body' })
}

/** Each figure huge in its own lane, the lanes divided by columns of ticks; the first figure in the signal colour. */
function metricsSplits(c: Ctx, s: C<'metrics'>) {
  let y = cdnHead(c, s.title)
  const n = s.metrics.length, cw = inner(c) / n
  const room = c.bottom - y
  const vh = Math.round(room * 0.42)
  const tw0 = cw - 70
  const words = Math.max(...s.metrics.map((m) => Math.min(textNeed(c, 'heading', [para(m.label)], tw0, 34) + 6, 190) + 8 + (m.detail ? textNeed(c, 'body', [para(m.detail)], tw0, 22) : 0)))
  const y0 = y
  y += Math.max(0, Math.round((room - (vh + 66 + words)) * 0.4))
  s.metrics.forEach((m, i) => {
    const x = c.M + i * cw
    if (i) for (let ty = y0; ty <= c.bottom - 4; ty += 24) shape(c, faint(c, 0.78), x - 7, ty, 14, 4, { decorative: true })
    const tx = x + (i ? 40 : 0), tw = cw - (i ? 40 : 0) - 30
    text(c, 'metric', [para(m.value)], tx, y + 10, tw, vh, vSize(m.value, tw, 200), { color: i === 0 ? sig(c) : 'textPrimary', valign: 'bottom', animate: false })
    shape(c, i === 0 ? P(c) : A(c), tx, y + vh + 26, 64, 8, { animate: 'accent' })
    let ty = y + vh + 56
    const lh = Math.min(textNeed(c, 'heading', [para(m.label)], tw, 34) + 6, 190)
    text(c, 'heading', [para(m.label)], tx, ty, tw, lh, 34, { animate: 'body' })
    ty += lh + 8
    if (m.detail) text(c, 'body', [para(m.detail)], tx, ty, tw, c.bottom - ty, 22, { color: 'textSecondary', animate: false })
  })
}

/** Split times: one row per step, a big lap number, the step, its words, and a bar that grows with every lap (the last in coral). */
function timelineLaps(c: Ctx, s: C<'timeline'>) {
  const y = cdnHead(c, s.title)
  const n = s.steps.length, room = c.bottom - y
  const rh = Math.min(150, room / n)
  const top = y + (room - rh * n) * 0.3
  const nw = 130, lw = Math.round(inner(c) * 0.24), bw = Math.round(inner(c) * 0.18)
  const lx = c.M + nw, dx = lx + lw + 30, bx = c.W - c.M - bw, dw = bx - 50 - dx
  s.steps.forEach((st, i) => {
    const ry = top + i * rh
    if (i) shape(c, faint(c, 0.85), c.M, ry, inner(c), 2)
    text(c, 'metric', [para(n2(i))], c.M, ry, nw - 20, rh, 72, { color: sig(c), valign: 'middle', animate: false })
    text(c, 'heading', [para(st.label)], lx, ry + 4, lw, rh - 8, 34, { valign: 'middle', animate: 'body' })
    text(c, 'body', [para(st.detail)], dx, ry + 6, dw, rh - 12, 26, { color: 'textSecondary', valign: 'middle', animate: false })
    shape(c, faint(c, 0.85), bx, ry + rh / 2 - 7, bw, 14, { radius: 7, decorative: true })
    shape(c, i === n - 1 ? A(c) : P(c), bx, ry + rh / 2 - 7, Math.max(14, (bw * (i + 1)) / n), 14, { radius: 7, animate: 'accent' })
  })
}

/** Two panels face to face: the old way on a dim panel, the new way on the signal colour; a small stopwatch between them. */
function comparisonVersus(c: Ctx, s: C<'comparison'>) {
  const top = cdnHead(c, s.title)
  const g = 130, w = (inner(c) - g) / 2
  const need = Math.max(...[s.left, s.right].map((sd) => textNeed(c, 'body', sd.bullets.map((b) => para(b, 'bullet')), w - 88, 32)))
  const { h, lift: down } = hug(c.bottom - top, 230 + need)
  const y = top + down
  ;[s.left, s.right].forEach((sd, i) => {
    const x = c.M + i * (w + g)
    const fill = i ? solid(P(c)) : raise(c, 0.07)
    const fg = inkOn(c, fill)
    shape(c, fill, x, y, w, h, { radius: 18, animate: 'card' })
    text(c, 'title', [para(sd.heading)], x + 44, y + 30, w - 88, 96, 60, { color: fg, valign: 'middle', min: 34 })
    shape(c, i ? accentOn(c, fill) : P(c), x + 44, y + 136, 90, 8, { animate: false })
    text(c, 'body', sd.bullets.map((b) => para(b, 'bullet')), x + 44, y + 172, w - 88, h - 200, 32, { color: fg, byParagraph: true, animate: 'body' })
  })
  const cx = c.W / 2, cy = y + h / 2
  disc(c, cx, cy, 58, c.bodyBg)
  tickRing(c, cx, cy, 52, 0.5, { n: 30, len: 9, th: 4 })
  disc(c, cx, cy, 10, A(c))
}

/** The table on the dark stage: a header in the signal colour, dim banded rows, the best figure of each column in coral. */
function tableBoard(c: Ctx, s: C<'table'>) {
  const y = cdnHead(c, s.title)
  const f = tableFit(s, c.bottom - y - 10, inner(c))
  const head = solid(P(c)), row = raise(c, 0.05), alt = raise(c, 0.1)
  tbl(c, s, c.M, y, inner(c), f.h, { fontSize: f.fontSize, columnWidths: f.columnWidths, headerFill: head, headerColor: inkOn(c, head), rowFill: row, altRowFill: alt, textColor: inkOn(c, alt), borderColor: c.bodyBg, highlights: maxCells(s, mix(A(c), c.bodyBg, 0.55)) })
}

/** the dial size that leaves the words room (at the smallest readable size), and the words' height at the full size */
function dialsGeo(c: Ctx, s: C<'pillars'>, y: number) {
  const n = s.pillars.length, cw = inner(c) / n, tw = cw - 48
  const head = (p: { heading: string }) => Math.min(textNeed(c, 'heading', [para(p.heading)], tw, 36) + 6, 130) + 8
  const least = Math.max(...s.pillars.map((p) => head(p) + textNeed(c, 'body', [para(p.detail)], tw, 17)))
  const words = Math.max(...s.pillars.map((p) => head(p) + textNeed(c, 'body', [para(p.detail)], tw, 26)))
  return { cw, r: Math.min(150, cw * 0.27, (c.bottom - y - 40 - least) / 2), words }
}
const dialsFits = (c: Ctx, s: C<'pillars'>) => wide(c) && dialsGeo(c, s, c.M + 200 + (s.intro ? Math.min(124, textNeed(c, 'body', [para(s.intro)], inner(c) * 0.75, 22) + 4) + 18 : 0)).r >= 44
/** Each pillar a stopwatch dial with its number, lit a little further round each time; the heading and words under it. */
function pillarsDials(c: Ctx, s: C<'pillars'>) {
  let y = cdnHead(c, s.title)
  if (s.intro) {
    const ih = Math.min(124, textNeed(c, 'body', [para(s.intro)], inner(c) * 0.75, 22) + 4)
    text(c, 'body', [para(s.intro)], c.M, y - 6, inner(c) * 0.75, ih, 22, { color: 'textSecondary', animate: 'body' })
    y += ih + 18
  }
  const g = dialsGeo(c, s, y)
  const n = s.pillars.length, cw = g.cw, r = g.r
  const block = 2 * r + 30 + g.words
  y += Math.max(0, Math.round((c.bottom - y - block) * 0.35))
  s.pillars.forEach((p, i) => {
    const x = c.M + cw * i
    const cx = x + cw / 2, cy = y + r + 6
    tickRing(c, cx, cy, r, (i + 1) / n, { n: 40 })
    text(c, 'metric', [para(String(i + 1))], cx - r * 0.7, cy - r * 0.62, r * 1.4, r * 1.24, Math.round(r * 1.05), { color: i === n - 1 ? sig(c) : 'textPrimary', align: 'center', valign: 'middle', animate: false })
    let ty = cy + r + 30
    const tw = cw - 48
    const hh = Math.min(textNeed(c, 'heading', [para(p.heading)], tw, 36) + 6, 130)
    text(c, 'heading', [para(p.heading)], x + 24, ty, tw, hh, 36, { align: 'center', animate: 'body' })
    ty += hh + 8
    text(c, 'body', [para(p.detail)], x + 24, ty, tw, c.bottom - ty, 26, { color: 'textSecondary', align: 'center', animate: false })
    if (i) shape(c, faint(c, 0.85), x, cy + r + 30, 2, c.bottom - cy - r - 30, { decorative: true })
  })
}

// ═══════════════════════════ CLIMATE STRIPES (light) ═══════════════════════════

/** a fixed wobble so the stripes read like a real record, not a smooth gradient */
const JIT = [0, 0.05, -0.04, 0.07, -0.06, 0.03, 0.08, -0.03, 0.04, -0.07, 0.06, 0.02, -0.05, 0.09, -0.02, 0.05]
/** the colour of a warming stripe: the brand's deep colour (cool, t = 0) through a pale middle to the accent (warm, t = 1) */
function stripeCol(c: Ctx, t: number) {
  const pale = mix(c.bodyBg, '#FFFFFF', 0.45)
  const v = Math.max(0, Math.min(1, t)) - 0.5
  const u = 0.5 + Math.sign(v) * Math.pow(Math.abs(v) * 2, 0.6) / 2
  return u < 0.5 ? mix(P(c), pale, (u / 0.5) * 0.92) : mix(pale, A(c), 0.08 + ((u - 0.5) / 0.5) * 0.92)
}
/** warming stripes: `n` vertical bars across a box, from t = `from` to t = `to` */
function stripes(c: Ctx, x: number, y: number, w: number, h: number, n: number, from = 0, to = 1, jit = true) {
  const bw = w / n
  for (let i = 0; i < n; i++) {
    const t = from + (to - from) * (n === 1 ? 0.5 : i / (n - 1)) + (jit ? JIT[(i * 7) % JIT.length]! * 1.4 : 0)
    shape(c, stripeCol(c, t), x + i * bw, y, bw + 0.6, h, { decorative: true })
  }
}
/** the same stripes stacked down a narrow rail (warm at the top) */
function rail(c: Ctx, x: number, y: number, w: number, h: number, n: number) {
  const bh = h / n
  for (let i = 0; i < n; i++) shape(c, stripeCol(c, 1 - i / Math.max(1, n - 1) + JIT[(i * 5) % JIT.length]!), x, y + i * bh, w, bh + 0.6, { decorative: true })
}
/** A strip of warming stripes along the top edge, the title under it, a hairline: returns where the body starts. */
function clsHead(c: Ctx, title: string, o: { x?: number; w?: number } = {}): number {
  const x = o.x ?? c.M, w = o.w ?? inner(c)
  if (o.x === undefined) stripes(c, 0, 0, c.W, 18, 48)
  else stripes(c, x, 0, w, 18, Math.max(12, Math.round(w / 40)))
  text(c, 'title', [para(title)], x, c.M - 4, w, 150, 62, { valign: 'bottom', min: 34 })
  shape(c, hairline(c), x, c.M + 162, w, 2)
  return c.M + 162 + 34
}

/** The warming stripes as a band across the foot of the slide (deep blue to red), the picture standing on it at the right, the title on the left above a small swatch of stripes. */
function coverStripes(c: Ctx, s: Cover) {
  const by = Math.round(c.H * 0.76)
  stripes(c, 0, by, c.W, c.H - by, 40)
  const px = Math.round(c.W * 0.6), py = Math.round(c.H * 0.09), pw = c.W - c.M - px, ph = by - py - 36
  if (c.photo) picture(c, c.photo, px, py, pw, ph, { radius: 6 })
  else {
    shape(c, tint(c, P(c), 0.93), px, py, pw, ph, { radius: 6, animate: 'card' })
    const n = 12, bw = (pw - 80) / n
    for (let i = 0; i < n; i++) { const bh = (ph - 80) * (0.18 + (0.75 * i) / (n - 1)); shape(c, stripeCol(c, i / (n - 1)), px + 40 + i * bw, py + ph - 40 - bh, bw - 6, bh, { decorative: true }) }
  }
  const tw = px - c.M - 90
  text(c, 'title', [para(s.title)], c.M, py, tw, c.H * 0.5 - py, 84, { valign: 'bottom' })
  stripes(c, c.M, c.H * 0.5 + 28, 220, 14, 12)
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, c.H * 0.5 + 66, tw, by - 36 - (c.H * 0.5 + 66), 28, { color: 'textSecondary', animate: 'body' })
}

/** The picture on the left with a rail of stripes beside it, like a thermometer; the points on the right, each with a swatch from warm to cool. */
function splitWindow(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(inner(c) * 0.4), px = c.M, py = c.M, ph = c.bottom - c.M
  contentImage(c, s, px, py, pw, ph, 6)
  rail(c, px + pw + 18, py, 22, ph, 24)
  const x = px + pw + 100, w = c.W - c.M - x
  const y = clsHead(c, s.title, { x, w })
  const n = s.bullets.length
  const rh = Math.min(160, (c.bottom - y) / n)
  s.bullets.forEach((b, i) => {
    const ry = y + i * rh
    shape(c, mix(A(c), P(c), i / Math.max(1, n - 1)), x, ry + rh / 2 - 15, 30, 30, { radius: 4, decorative: true })
    text(c, 'body', [para(b)], x + 60, ry + 4, w - 60, rh - 8, 30, { valign: 'middle', animate: 'body' })
  })
}

/** Two cards: the old way capped with warm stripes, the new way with cool ones; an arrow between them. */
function comparisonShift(c: Ctx, s: C<'comparison'>) {
  const y = clsHead(c, s.title)
  const g = 110, w = (inner(c) - g) / 2
  const need = Math.max(...[s.left, s.right].map((sd) => textNeed(c, 'body', sd.bullets.map((b) => para(b, 'bullet')), w - 88, 28)))
  const { h, lift: down } = hug(c.bottom - y, 200 + need)
  ;[s.left, s.right].forEach((sd, i) => {
    const x = c.M + i * (w + g), sy = y + down
    shape(c, k(c).surface, x, sy, w, h, { stroke: hairline(c), strokeWidth: 2, animate: 'card' })
    stripes(c, x, sy, w, 34, 16, i ? 0 : 1, i ? 0.3 : 0.7)
    text(c, 'heading', [para(sd.heading)], x + 44, sy + 62, w - 88, 84, 40, { color: i ? strong2(c) : strong(c), valign: 'middle', animate: 'body' })
    text(c, 'body', sd.bullets.map((b) => para(b, 'bullet')), x + 44, sy + 166, w - 88, h - 190, 28, { byParagraph: true, color: inkOn(c, k(c).surface), animate: false })
  })
  const cx = c.M + w + g / 2, cy = y + down + h / 2
  shape(c, P(c), cx - 36, cy - 32, 72, 64, { shape: 'polygon', points: [[0, 0.3], [0.55, 0.3], [0.55, 0], [1, 0.5], [0.55, 1], [0.55, 0.7], [0, 0.7]], decorative: true })
}

/** The chart across the slide on a strip of stripes; under it the takeaway in italics beside three readings. */
function chartRecord(c: Ctx, s: C<'chart'>) {
  const y = clsHead(c, s.title)
  const footH = 190
  chartEl(c, s, c.M, y, inner(c), c.bottom - y - footH - 30)
  const sy = c.bottom - footH - 14
  stripes(c, c.M, sy, inner(c), 12, 60)
  const fy = sy + 40
  const { items, key } = readings(s)
  const rw = 290, rx = c.W - c.M - items.length * rw
  text(c, 'heading', [{ runs: [{ text: s.takeaway, italic: true }] }], c.M, fy, rx - c.M - 50, c.bottom - fy, 28, { valign: 'top', animate: 'body' })
  items.forEach((r, i) => {
    const x = rx + i * rw
    shape(c, stripeCol(c, i === key ? 1 : 0.1), x, fy + 6, 6, 104, { decorative: true })
    text(c, 'metric', [para(r.value)], x + 24, fy, rw - 40, 72, 56, { color: r.delta ? strong(c) : 'textPrimary', valign: 'middle', animate: false })
    label(c, r.label, x + 24, fy + 74, rw - 40, 40)
  })
}

/** The figures as ledger cards, each with a stripe-coloured edge (cool to warm): impact figures and revenue side by side, two by two when there are four. */
function metricsLedger(c: Ctx, s: C<'metrics'>) {
  const y = clsHead(c, s.title)
  const n = s.metrics.length
  const grid = n === 4
  const cols = grid ? 2 : n, rows = grid ? 2 : 1
  const g = 28, cw = (inner(c) - g * (cols - 1)) / cols, room = c.bottom - y
  const vw = grid ? 340 : cw - 96
  const tw = grid ? cw - vw - 110 : cw - 96
  const needs = s.metrics.map((m) => textNeed(c, 'heading', [para(m.label)], tw, 30) + (m.detail ? textNeed(c, 'body', [para(m.detail)], tw, 24) + 10 : 0))
  const ch = grid ? (room - g) / 2 : hug(room, 60 + 120 + Math.max(...needs) + 50).h
  const top = grid ? y : y + Math.round((room - ch) * 0.3)
  s.metrics.forEach((m, i) => {
    const col = i % cols, row = Math.floor(i / cols)
    const x = c.M + col * (cw + g), cy = top + row * (ch + g)
    shape(c, k(c).surface, x, cy, cw, ch, { stroke: hairline(c), strokeWidth: 2, animate: 'card' })
    shape(c, stripeCol(c, n === 1 ? 0 : i / (n - 1)), x, cy, 18, ch, { animate: false })
    const vx = x + 50
    if (grid) {
      text(c, 'metric', [para(m.value)], vx, cy + 20, vw, ch - 40, vSize(m.value, vw, 84), { color: sig(c), valign: 'middle', animate: false })
      const tx = vx + vw + 30
      const lh = Math.min(textNeed(c, 'heading', [para(m.label)], tw, 30) + 6, (ch - 48) * 0.5)
      const body = lh + (m.detail ? Math.min(textNeed(c, 'body', [para(m.detail)], tw, 24) + 10, ch - 48 - lh) : 0)
      const ty = cy + Math.max(24, (ch - body) / 2)
      text(c, 'heading', [para(m.label)], tx, ty, tw, lh, 30, { animate: 'body' })
      if (m.detail) text(c, 'body', [para(m.detail)], tx, ty + lh + 6, tw, cy + ch - 24 - (ty + lh + 6), 24, { color: 'textSecondary', animate: false })
    } else {
      text(c, 'metric', [para(m.value)], vx, cy + 40, vw, 120, vSize(m.value, vw, 92), { color: sig(c), valign: 'middle', animate: false })
      let ty = cy + 180
      const lh = Math.min(textNeed(c, 'heading', [para(m.label)], tw, 30) + 6, (cy + ch - 30 - ty) * 0.5)
      text(c, 'heading', [para(m.label)], vx, ty, tw, lh, 30, { animate: 'body' })
      ty += lh + 6
      if (m.detail) text(c, 'body', [para(m.detail)], vx, ty, tw, cy + ch - 30 - ty, 24, { color: 'textSecondary', animate: false })
    }
  })
}

/** The table beside a rail of stripes: a deep header, banded rows, the best figure of each column in a warm tint. */
function tableRegister(c: Ctx, s: C<'table'>) {
  const y = clsHead(c, s.title)
  const f = tableFit(s, c.bottom - y - 30, inner(c))
  stripes(c, c.M, y, inner(c), 16, 48)
  const head = solid(P(c)), alt = tint(c, P(c), 0.93)
  tbl(c, s, c.M, y + 16, inner(c), f.h, { fontSize: f.fontSize, columnWidths: f.columnWidths, headerFill: head, headerColor: inkOn(c, head), rowFill: k(c).surface, altRowFill: alt, textColor: inkOn(c, alt), borderColor: hairline(c), highlights: maxCells(s, tint(c, A(c), 0.78)) })
}

/** The steps along a band of stripes that cools from left to right (today's warming to the goal); a numbered marker on each part, the step above, its words below. */
function timelinePath(c: Ctx, s: C<'timeline'>) {
  const y = clsHead(c, s.title)
  const n = s.steps.length, cw = inner(c) / n
  const room = c.bottom - y
  const bh = 64, tw = cw - 24
  const labH = Math.min(room * 0.34, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], tw, 34))) + 10)
  const detH = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], tw, 26)))
  const off = Math.max(0, Math.round((room - (labH + 24 + bh + 30 + detH)) * 0.4))
  const by = y + off + labH + 24
  s.steps.forEach((st, i) => {
    const x = c.M + i * cw
    stripes(c, x + 4, by, cw - 8, bh, 6, 1 - i / n, 1 - (i + 1) / n, false)
    const f = k(c).surface
    shape(c, f, x + 10, by + bh / 2 - 28, 56, 56, { shape: 'ellipse', stroke: ink(c), strokeWidth: 3, animate: 'card' })
    text(c, 'caption', [para(n2(i))], x + 10, by + bh / 2 - 28, 56, 56, 18, { color: inkOn(c, f), align: 'center', valign: 'middle', weight: 700, animate: false })
    text(c, 'heading', [para(st.label)], x + 10, by - 24 - labH, tw, labH, 34, { valign: 'bottom', animate: 'body' })
    text(c, 'body', [para(st.detail)], x + 10, by + bh + 30, cw - 24, c.bottom - (by + bh + 30), 26, { color: 'textSecondary', animate: false })
  })
}

/** Each pillar under its own patch of stripes, the spectrum running from warm (the problem) to cool (the answer); hairlines between the columns. */
function pillarsColumns(c: Ctx, s: C<'pillars'>) {
  let y = clsHead(c, s.title)
  if (s.intro) {
    const ih = Math.min(124, textNeed(c, 'body', [para(s.intro)], inner(c) * 0.75, 22) + 4)
    text(c, 'body', [para(s.intro)], c.M, y - 6, inner(c) * 0.75, ih, 22, { color: 'textSecondary', animate: 'body' })
    y += ih + 18
  }
  const n = s.pillars.length, g = 56, cw = (inner(c) - g * (n - 1)) / n
  const ph = Math.min(150, (c.bottom - y) * 0.26)
  const block = ph + 30 + Math.max(...s.pillars.map((p) => Math.min(textNeed(c, 'heading', [para(p.heading)], cw, 36) + 6, 150) + 12 + textNeed(c, 'body', [para(p.detail)], cw, 26)))
  y += Math.max(0, Math.round((c.bottom - y - block) * 0.3))
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + g)
    stripes(c, x, y, cw, ph, 8, 1 - i / n, 1 - (i + 1) / n, false)
    if (i) shape(c, hairline(c), x - g / 2, y, 2, Math.min(c.bottom - y, block), { decorative: true })
    let ty = y + ph + 30
    const hh = Math.min(textNeed(c, 'heading', [para(p.heading)], cw, 36) + 6, 150)
    text(c, 'heading', [para(p.heading)], x, ty, cw, hh, 36, { animate: 'body' })
    ty += hh + 12
    text(c, 'body', [para(p.detail)], x, ty, cw, c.bottom - ty, 26, { color: 'textSecondary', animate: false })
  })
}

/** The market as stacked bars that narrow towards the target, each in a stripe colour, the figure inside; the words on the right of a guide line. */
function funnelNarrow(c: Ctx, s: C<'funnel'>) {
  const y = clsHead(c, s.title)
  const n = s.stages.length, room = c.bottom - y, g = 14
  const rh = Math.min(170, (room - g * (n - 1)) / n)
  const top = y + (room - (rh * n + g * (n - 1))) * 0.3
  const lw = inner(c) * 0.48, lcx = c.M + lw / 2
  const tx = c.M + lw + 70, tw = c.W - c.M - tx
  s.stages.forEach((st, i) => {
    const ry = top + i * (rh + g)
    const bw = lw * (1 - (i * 0.6) / Math.max(1, n - 1))
    const fill = solid(stripeCol(c, 1 - i / Math.max(1, n - 1)))
    shape(c, fill, lcx - bw / 2, ry, bw, rh, { radius: 6, animate: 'card' })
    if (st.value) text(c, 'metric', [para(st.value)], lcx - bw / 2 + 16, ry + 4, bw - 32, rh - 8, 56, { color: inkOn(c, fill), align: 'center', valign: 'middle', animate: false })
    shape(c, hairline(c), lcx + bw / 2 + 14, ry + rh / 2 - 1, tx - (lcx + bw / 2) - 28, 2, { decorative: true })
    const lh = st.detail ? Math.min(rh * 0.5, textNeed(c, 'heading', [para(st.label)], tw, 30) + 4) : rh
    text(c, 'heading', [para(st.label)], tx, ry, tw, lh, 30, { valign: st.detail ? 'bottom' : 'middle', animate: 'body' })
    if (st.detail) text(c, 'caption', [para(st.detail)], tx, ry + lh + 4, tw, rh - lh - 4, 20, { color: 'textSecondary', animate: false })
  })
}

// ── registry ─────────────────────────────────────────────────────────────────

export const PITCH: R5Set = {
  variants: {
    chart: { 'hk-tip': { draw: chartTip, ...W }, 'cdn-score': { draw: chartScore, ...W }, 'cls-record': { draw: chartRecord, ...W } },
    table: { 'hk-sheet': { draw: tableSheet, ...W }, 'cdn-board': { draw: tableBoard, ...W }, 'cls-register': { draw: tableRegister, ...W } },
    metrics: { 'hk-climb': { draw: metricsClimb, ...W }, 'cdn-splits': { draw: metricsSplits, ...W }, 'cls-ledger': { draw: metricsLedger, ...W } },
    funnel: { 'hk-market': { draw: funnelMarket, fits: marketFits }, 'cls-narrow': { draw: funnelNarrow, ...W } },
    process: { 'hk-ramp': { draw: processRamp, ...W } },
    timeline: { 'cdn-laps': { draw: timelineLaps, ...W }, 'cls-path': { draw: timelinePath, ...W } },
    matrix: { 'hk-field': { draw: matrixField, fits: fieldFits } },
    team: { 'hk-bench': { draw: teamBench, ...W } },
    'big-number': { 'hk-ask': { draw: bigAsk, own: true, ...W }, 'cdn-dial': { draw: bigDial, own: true, ...W } },
    pillars: { 'hk-forces': { draw: pillarsForces, fits: forcesFits }, 'cdn-dials': { draw: pillarsDials, fits: dialsFits }, 'cls-columns': { draw: pillarsColumns, ...W } },
    comparison: { 'cdn-versus': { draw: comparisonVersus, ...W }, 'cls-shift': { draw: comparisonShift, ...W } },
    'split-image-text': { 'hk-slope': { draw: splitSlope, ...W }, 'cdn-stage': { draw: splitStage, ...W }, 'cls-window': { draw: splitWindow, ...W } },
  } as never,
  covers: { 'hk-curve': { draw: coverCurve, ...W }, 'cdn-clock': { draw: coverClock, ...W }, 'cls-stripes': { draw: coverStripes, ...W } },
}
