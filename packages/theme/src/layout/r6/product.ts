import type { SlideContent } from '@prompttoppt/validation'
import { chartEl, contentImage, contrastRatio, emphasised, fmt, hairline, header, hug, inkOn, inner, k, kick, mix, n2, num, onBg, para, picture, shape, solid, strong, strong2, tableEl, text, textNeed, tint, withUnit, type Cover, type Ctx, type R5Set } from './kit'

/**
 * Round 6 (product): the compositions of this category's five new templates (docs/TEMPLATE_REDESIGN_PLAN.md "Round 6"):
 *  · Launch Keynote (kn-): a keynote stage: spotlight beams, a lit stage floor, the product revealed in a circle of light
 *  · Ship Log (sl-): release notes as a changelog: a commit graph, version pills, app windows, diff panes, change chips
 *  · Now Next Later (nn-): the roadmap as a planning board: lanes, sticky notes, pins and tape
 *  · Feature Tour (ft-): a product showcase: a laptop and phone mock-ups, numbered hotspots, callouts
 *  · Cohort Review (cr-): a product-metrics review: a cohort heat map, dashboard tiles, an AARRR funnel, the experiment loop
 * All need a wide (16:9) canvas; elsewhere each slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
const wide = (c: Ctx) => c.W >= c.H * 1.6
const W = { fits: wide }
const dark = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') < 4.5
/** a lighter sheet on the body: white-ish on a light design, a faint lift on a dark one */
const sheet = (c: Ctx, t = 0.6) => mix(c.bodyBg, '#FFFFFF', dark(c) ? t * 0.13 : t)
const lift = (c: Ctx, t = 0.07) => mix(c.bodyBg, '#FFFFFF', t)

// ── shared helpers ───────────────────────────────────────────────────────────

/** a thin line between two points (a rotated bar) */
function seg(c: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, th = 3, opacity = 1) {
  const len = Math.hypot(x2 - x1, y2 - y1)
  const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2
  shape(c, color, cx - len / 2, cy - th / 2, len, th, { rotation: (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI, opacity, decorative: true })
}
const ringAt = (c: Ctx, cx: number, cy: number, r: number, color: string, th = 3, opacity = 1) => shape(c, 'none', cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', stroke: color, strokeWidth: th, opacity, decorative: true })
const dotAt = (c: Ctx, cx: number, cy: number, r: number, fill: string) => shape(c, fill, cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', decorative: true })
/** a table sized to the room: the renderer sets a row's height from its text (about 2.3 times the size), so the size is chosen to fill the room */
const ROW = 2.3
function tblSize(s: C<'table'>, room: number) {
  const rows = s.rows.length + 1
  const cols = s.header.length
   const fontSize = Math.max(26, Math.floor(Math.min(rows <= 5 ? (cols <= 4 ? 50 : 42) : rows <= 6 ? (cols <= 4 ? 44 : 40) : cols <= 3 ? 42 : cols === 4 ? 38 : 34, room / (rows * ROW))))
  return { fontSize, h: Math.round(rows * fontSize * ROW), rh: fontSize * ROW }
}
function tbl(c: Ctx, s: C<'table'>, x: number, y: number, w: number, room: number, o: Record<string, unknown>) {
  const z = tblSize(s, room)
  tableEl(c, s, x, y, w, z.h, { ...o, fontSize: z.fontSize } as never)
  return z
}
/** three readings derived from the chart's own figures: a trend (first, latest, change) for a line or area, else the highest, the lowest and the average */
type Reading = { label: string; value: string; delta?: boolean }
function readings(s: C<'chart'>): { items: Reading[]; dial: number } {
  const v = s.series[0]?.values ?? []
  if (!v.length) return { items: [], dial: 0 }
  const u = (x: number) => withUnit(fmt(x), s.unit)
  const L = (i: number) => s.labels[i] ?? ''
  if ((s.chartType === 'line' || s.chartType === 'area') && v.length > 1) {
    const last = v.length - 1
    const ch = v[0] !== 0 ? ((v[last]! - v[0]!) / Math.abs(v[0]!)) * 100 : undefined
    return { dial: 1, items: [{ label: L(0), value: u(v[0]!) }, { label: L(last), value: u(v[last]!) }, ...(ch !== undefined ? [{ label: `${L(0)} → ${L(last)}`, value: `${ch >= 0 ? '+' : '−'}${Math.abs(Math.round(ch))}%`, delta: true }] : [])] }
  }
  const hi = v.indexOf(Math.max(...v)), lo = v.indexOf(Math.min(...v))
  const avg = v.reduce((a, b) => a + b, 0) / v.length
  return { dial: 0, items: [{ label: L(hi), value: u(hi >= 0 ? v[hi]! : 0) }, { label: L(lo), value: u(lo >= 0 ? v[lo]! : 0) }, { label: 'avg', value: u(avg), delta: true }] }
}
const bulletsNeed = (c: Ctx, items: string[], w: number, size: number) => textNeed(c, 'body', items.map((b) => para(b, 'bullet')), w, size)

// ═══════════════════════════ LAUNCH KEYNOTE (dark) ═══════════════════════════

/** a spotlight beam: narrow at the top, wide at the bottom, fading into the stage */
function beam(c: Ctx, cx: number, top: number, tw: number, bottom: number, bw: number, opacity = 0.3) {
  const a = (bw - tw) / 2 / bw
  shape(c, 'primary', cx - bw / 2, top, bw, bottom - top, { shape: 'polygon', points: [[a, 0], [1 - a, 0], [1, 1], [0, 1]], gradient: { from: k(c).primary, to: c.bodyBg, angle: 180 }, opacity, decorative: true })
}
/** the lit stage floor: a wide flat ellipse of light */
const floor = (c: Ctx, cx: number, cy: number, w: number, h = 90, t = 0.78) => shape(c, mix(k(c).primary, c.bodyBg, t), cx - w / 2, cy - h / 2, w, h, { shape: 'ellipse', opacity: 0.75, decorative: true })

/** a soft light: a disc whose middle is `core` and whose edge is exactly the ground, so no edge shows (a radial fill reaches the box's corners at 1.414 radii, so its end colour lies beyond the rim) */
function glowDisc(c: Ctx, cx: number, cy: number, r: number, core: string, opacity = 1) {
  const ch = (h: string, i: number) => Number.parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16)
  const rim = c.bodyBg
  const to = `#${[0, 1, 2].map((i) => Math.max(0, Math.min(255, Math.round(ch(core, i) + (ch(rim, i) - ch(core, i)) * 1.4142))).toString(16).padStart(2, '0')).join('')}`.toUpperCase()
  const el = shape(c, core, Math.round(cx - r), Math.round(cy - r), Math.round(2 * r), Math.round(2 * r), { shape: 'ellipse', gradient: { from: core, to, angle: 0 }, opacity, decorative: true })
  ;(el as { gradient?: { kind?: string } }).gradient!.kind = 'radial'
}

/**
 * The reveal, as a sunrise: a giant capital title across the top (its last words in the accent), the subtitle under it, and the product rising as a dome from the foot of the slide
 * in an amber light: rays fan out from behind it, a glow round it and two thin rims of light over it.
 */
function coverStage(c: Ctx, s: Cover) {
  const cx = Math.round(c.W / 2)
  const dw = Math.round(c.H * 0.9), dh = Math.round(dw / 2)
  const dx = cx - Math.round(dw / 2), dy = c.H - dh
  glowDisc(c, cx, c.H, Math.round(c.H * 0.86), mix(k(c).primary, c.bodyBg, 0.66))
  // rays from the middle of the dome's foot, fanning up and out
  for (let i = 0; i < 13; i++) {
    const a = ((196 + i * 12) * Math.PI) / 180
    seg(c, cx + Math.cos(a) * dw * 0.5, c.H + Math.sin(a) * dw * 0.5, cx + Math.cos(a) * c.W * 1.1, c.H + Math.sin(a) * c.W * 1.1, k(c).primary, 2, i % 2 ? 0.1 : 0.16)
  }
  // two thin rims of light round the dome
  shape(c, 'none', dx - 26, dy - 26, dw + 52, dh + 26 + dw / 2, { stroke: k(c).primary, strokeWidth: 3, radius: (dw + 52) / 2, opacity: 0.9, decorative: true })
  shape(c, 'none', dx - 60, dy - 60, dw + 120, dh + 60 + dw / 2, { stroke: k(c).primary, strokeWidth: 2, radius: (dw + 120) / 2, opacity: 0.35, decorative: true })
  if (c.photo) picture(c, c.photo, dx, dy, dw, dh, { clip: 'arch' })
  else shape(c, solid(k(c).primary), dx, dy, dw, dh + dw / 2, { radius: dw / 2, animate: 'card', decorative: true }) // (its foot runs off the slide: the dome rises from the bottom edge)
  const x = c.M, w = c.W - 2 * c.M
  const ty = Math.round(c.H * 0.04), th = Math.round(c.H * 0.38)
  // the largest capital size at which the longest word still fits the width on its own line (a word is never broken)
  const size = Math.max(64, Math.min(230, Math.floor(w / (0.6 * Math.max(5, ...s.title.split(/\s+/).map((t) => [...t].length))))))
  text(c, 'title', [emphasised(s.title, strong(c))], x, ty, w, th, size, { align: 'center', valign: 'bottom', uppercase: true, lineHeight: 0.92, min: 56 })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], Math.round(c.W * 0.16), ty + th + 22, Math.round(c.W * 0.68), Math.round(c.H * 0.08), 30, { color: 'textSecondary', align: 'center', valign: 'top', animate: 'body' })
}

/** The one number in a pool of light (a beam falls on it); what it means on the right, each line under a short amber rule. */
function bigNumberSpot(c: Ctx, s: C<'big-number'>) {
  const y = s.title ? header(c, s.title) : c.M
  const room = c.bottom - y
  const R = Math.min(room / 2, 380)
  const cx = c.M + R + 30, cy = y + room / 2
  shape(c, mix(k(c).primary, c.bodyBg, 0.86), cx - R, cy - R, 2 * R, 2 * R, { shape: 'ellipse', animate: 'card' })
  ringAt(c, cx, cy, R, k(c).primary, 3, 0.8)
  text(c, 'metric', [para(s.value)], cx - R * 0.86, cy - R * 0.62, R * 1.72, R * 0.78, 190, { color: strong(c), align: 'center', valign: 'bottom', min: 60 })
  text(c, 'heading', [para(s.label)], cx - R * 0.72, cy + R * 0.2, R * 1.44, R * 0.58, 28, { align: 'center' })
  const x = cx + R + 110, w = c.W - c.M - x
  const n = s.context.length
  if (!n) return
  const rh = Math.min(210, room / n)
  const top = y + (room - rh * n) / 2
  s.context.forEach((t, i) => {
    const ry = top + i * rh
    shape(c, k(c).accent, x, ry + 10, 56, 6, { animate: false })
    text(c, 'body', [para(t)], x, ry + 34, w, rh - 44, 24, { color: 'textSecondary', animate: 'body' })
  })
}

/** The product on its own stage at the right (a beam from above, a lit floor under it); the points on the left with amber diamonds. */
function splitReveal(c: Ctx, s: C<'split-image-text'>) {
  const px = Math.round(c.W * 0.5), pw = c.W - c.M - px
  const py = c.M + 30, ph = c.bottom - py - 50
  beam(c, px + pw / 2, 0, 80, py + ph * 0.5, pw * 1.05, 0.34)
  floor(c, px + pw / 2, py + ph, pw * 1.2, 100)
  contentImage(c, s, px, py, pw, ph, 28)
  const w = px - c.M - 90
  const y = header(c, s.title, { width: w, size: 64 })
  const n = s.bullets.length
  const rh = Math.min(170, (c.bottom - y) / n)
  s.bullets.forEach((b, i) => {
    const ry = y + i * rh
    shape(c, i === 0 ? k(c).primary : k(c).accent, c.M + 4, ry + rh / 2 - 13, 26, 26, { rotation: 45, decorative: true })
    text(c, 'body', [para(b)], c.M + 64, ry, w - 64, rh, 26, { valign: 'middle', animate: 'body' })
  })
}

/** How it works as huge stage numerals over each step; the last step stands in the light. */
function stepsHow(c: Ctx, s: C<'process'>) {
  const y0 = header(c, s.title)
  const n = s.steps.length
  const g = 48, cw = (inner(c) - g * (n - 1)) / n
  const ds = n >= 5 ? 22 : 24
  const need = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw, ds)))
  const y = y0 + Math.max(0, Math.round((c.bottom - y0 - 336 - need) * 0.3))
  const room = c.bottom - y
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + g)
    if (i === n - 1) shape(c, 'primary', x - 18, y0 - 10, cw + 36, c.bottom - y0 + 10, { gradient: { from: mix(k(c).primary, c.bodyBg, 0.78), to: c.bodyBg, angle: 180 }, radius: 18, decorative: true })
    else if (i) shape(c, mix(k(c).textSecondary, c.bodyBg, 0.7), x - g / 2 - 1, y + 20, 2, room - 40, { decorative: true })
    text(c, 'metric', [para(n2(i))], x, y, cw, 170, n >= 5 ? 120 : 150, { color: i === n - 1 ? strong(c) : mix(k(c).primary, c.bodyBg, 0.25), valign: 'bottom', min: 60 })
    shape(c, k(c).accent, x, y + 190, 64, 6, { animate: 'accent' })
    text(c, 'heading', [para(st.label)], x, y + 216, cw, 100, 32, { animate: 'body' })
    text(c, 'body', [para(st.detail)], x, y + 326, cw, c.bottom - y - 326, ds, { color: 'textSecondary', animate: false })
  })
}
const howFits = (c: Ctx, s: C<'process'>) => {
  if (!wide(c)) return false
  const n = s.steps.length, cw = (inner(c) - 48 * (n - 1)) / n
  const room = c.bottom - (c.M + 176) - 326
  return s.steps.every((st) => textNeed(c, 'body', [para(st.detail)], cw, n >= 5 ? 22 : 24) <= room && textNeed(c, 'heading', [para(st.label)], cw, 32) <= 100)
}

/** Availability as stage lights: a beam falls on each date along the stage edge; the date above it, what happens below. */
function timelineDates(c: Ctx, s: C<'timeline'>) {
  const y = header(c, s.title)
  const n = s.steps.length
  const room = c.bottom - y
  const cw = inner(c) / n
  const ly = y + Math.round(room * 0.48)
  const ds = n >= 5 ? 22 : 24
  shape(c, mix(k(c).primary, c.bodyBg, 0.45), c.M, ly - 2, inner(c), 4, { animate: 'accent' })
  s.steps.forEach((st, i) => {
    const cx = c.M + cw * (i + 0.5)
    beam(c, cx, y - 10, 18, ly, cw * 0.62, 0.3)
    ringAt(c, cx, ly, 28, k(c).primary, 3, 0.5)
    dotAt(c, cx, ly, 14, i === n - 1 ? k(c).accent : k(c).primary)
    text(c, 'heading', [para(st.label)], cx - cw / 2 + 8, ly - 150, cw - 16, 110, n >= 6 ? 28 : 36, { color: strong(c), align: 'center', valign: 'bottom', animate: 'body' })
    text(c, 'body', [para(st.detail)], cx - cw / 2 + 12, ly + 54, cw - 24, c.bottom - ly - 54, ds, { color: 'textSecondary', align: 'center', animate: false })
  })
}
const datesFits = (c: Ctx, s: C<'timeline'>) => {
  if (!wide(c)) return false
  const n = s.steps.length, cw = inner(c) / n
  const room = c.bottom - (c.M + 176)
  return s.steps.every((st) => textNeed(c, 'body', [para(st.detail)], cw - 24, n >= 5 ? 22 : 24) <= room * 0.52 - 54 && textNeed(c, 'heading', [para(st.label)], cw - 16, n >= 6 ? 28 : 36) <= 110)
}

/** Before and after on two stages: the old way dim, the new way lit with an amber edge; an arrow between them. */
function comparisonThen(c: Ctx, s: C<'comparison'>) {
  const y = header(c, s.title)
  const g = 130, w = (inner(c) - g) / 2, room = c.bottom - y
  const need = Math.max(bulletsNeed(c, s.left.bullets, w - 100, 24), bulletsNeed(c, s.right.bullets, w - 100, 24))
  const { h, lift: l } = hug(room, 190 + need)
  ;[s.left, s.right].forEach((sd, i) => {
    const x = c.M + i * (w + g), sy = y + l
    const face = i ? mix(k(c).primary, c.bodyBg, 0.86) : lift(c, 0.04)
    shape(c, face, x, sy, w, h, { radius: 22, stroke: i ? k(c).primary : mix(k(c).textSecondary, c.bodyBg, 0.7), strokeWidth: i ? 4 : 2, animate: 'card' })
    text(c, 'heading', [para(sd.heading)], x + 50, sy + 40, w - 100, 100, 38, { color: i ? strong(c) : 'textSecondary', valign: 'middle' })
    text(c, 'body', sd.bullets.map((b) => para(b, 'bullet')), x + 50, sy + 160, w - 100, h - 190, 24, { byParagraph: true, color: i ? 'textPrimary' : 'textSecondary' })
  })
  const D = 92, ax = c.M + w + g / 2 - D / 2, ay = y + l + h / 2 - D / 2
  const f = solid(k(c).primary)
  shape(c, f, ax, ay, D, D, { shape: 'ellipse', animate: 'card' })
  shape(c, onBg(c, f), ax + 30, ay + 26, 36, 40, { shape: 'polygon', points: [[0, 0], [1, 0.5], [0, 1]], decorative: true })
}
const thenFits = (c: Ctx, s: C<'comparison'>) => wide(c) && Math.max(bulletsNeed(c, s.left.bullets, (inner(c) - 130) / 2 - 100, 24), bulletsNeed(c, s.right.bullets, (inner(c) - 130) / 2 - 100, 24)) + 190 <= c.bottom - (c.M + 176)

/** The chart on the stage; to its right, behind a lit divider, the figure that matters in amber, the change, and the takeaway. */
function chartSpot(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  const room = c.bottom - y
  const cw = Math.round(inner(c) * 0.66)
  floor(c, c.M + cw / 2, c.bottom - 10, cw * 1.05, 70, 0.88)
  chartEl(c, s, c.M, y, cw, room - 30)
  const x0 = c.M + cw + 50
  shape(c, 'primary', x0, y, 4, room, { gradient: { from: k(c).primary, to: c.bodyBg, angle: 180 }, decorative: true })
  const x = x0 + 60, w = c.W - c.M - x
  const { items, dial } = readings(s)
  const main = items[dial]
  if (main) {
    kick(c, main.label, x, y, w, k(c).textSecondary)
    text(c, 'metric', [para(main.value)], x, y + 44, w, 150, 120, { color: strong(c), valign: 'middle', min: 48 })
  }
  let ty = y + 220
  const d = items.find((r) => r.delta)
  if (d) {
    text(c, 'metric', [para(d.value)], x, ty, w, 80, 60, { color: strong2(c), animate: false, min: 32 })
    kick(c, d.label, x, ty + 82, w, k(c).textSecondary)
    ty += 150
  }
  text(c, 'body', [para(s.takeaway)], x, ty, w, c.bottom - ty, 22, { animate: 'body' })
}

/** Tech specs: an open sheet with no header fill, amber column names, the spec names lit as one column. */
function tableSpecs(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  shape(c, k(c).primary, c.M, y - 4, 180, 6, { animate: 'accent' })
  const label = mix(k(c).primary, c.bodyBg, 0.86)
  tbl(c, s, c.M, y + 20, inner(c), c.bottom - y - 20, { headerFill: 'none', headerColor: strong(c), rowFill: 'none', altRowFill: lift(c, 0.035), textColor: k(c).textPrimary, borderColor: mix(k(c).textSecondary, c.bodyBg, 0.72), highlights: s.rows.map((_, r) => ({ row: r, column: 0, fill: label })) })
}

/** Plans on pedestals: a card per plan standing on a disc of light; the recommended plan taller, lit and edged in amber. */
function pricingPedestal(c: Ctx, s: C<'pricing'>) {
  const y = header(c, s.title)
  const n = s.tiers.length
  const g = 44, cw = (inner(c) - g * (n - 1)) / n
  const noteH = s.note ? 90 : 0
  const base = c.bottom - noteH - 40
  s.tiers.forEach((t, i) => {
    const x = c.M + i * (cw + g)
    const top = t.featured ? y : y + 46
    const face = t.featured ? mix(k(c).primary, c.bodyBg, 0.84) : lift(c, 0.06)
    floor(c, x + cw / 2, base + 6, cw + 50, 54, t.featured ? 0.55 : 0.84)
    shape(c, face, x, top, cw, base - top, { radius: 20, ...(t.featured ? { stroke: k(c).primary, strokeWidth: 4 } : {}), animate: 'card' })
    text(c, 'heading', [para(t.name)], x + 32, top + 26, cw - 64, 60, 28, { color: t.featured ? strong(c) : 'textPrimary', valign: 'middle' })
    text(c, 'metric', [para(t.price)], x + 32, top + 92, cw - 64, 100, 76, { valign: 'middle', min: 40 })
    if (t.period) text(c, 'caption', [para(t.period)], x + 32, top + 194, cw - 64, 40, 18, { color: 'textSecondary', animate: false })
    shape(c, mix(k(c).textSecondary, face, 0.6), x + 32, top + 248, cw - 64, 2)
    text(c, 'body', t.features.map((f) => para(f, 'bullet')), x + 32, top + 266, cw - 64, base - top - 290, 20, { byParagraph: true, color: 'textSecondary' })
  })
  if (s.note) text(c, 'caption', [para(s.note)], c.M, c.bottom - noteH + 10, inner(c), noteH - 10, 20, { color: 'textSecondary', align: 'center', animate: false })
}
const pedestalFits = (c: Ctx, s: C<'pricing'>) => {
  if (!wide(c)) return false
  const n = s.tiers.length, cw = (inner(c) - 44 * (n - 1)) / n
  const room = c.bottom - (s.note ? 90 : 0) - 40 - (c.M + 176 + 46) - 290
  return s.tiers.every((t) => bulletsNeed(c, t.features, cw - 64, 20) <= room)
}

// ═══════════════════════════ SHIP LOG (light) ═══════════════════════════

/** an app window: a soft shadow, a face with a hairline edge, a title bar with three dots; returns the area under the bar */
function windowFrame(c: Ctx, x: number, y: number, w: number, h: number, bar = 52) {
  shape(c, k(c).textPrimary, x + 10, y + 12, w, h, { opacity: 0.06, radius: 16, decorative: true })
  shape(c, k(c).surface, x, y, w, h, { radius: 16, stroke: hairline(c), strokeWidth: 2, animate: 'card' })
  const barFill = mix(k(c).surface, k(c).textPrimary, 0.06)
  shape(c, barFill, x + 1, y + 1, w - 2, bar, { radius: 15, animate: false })
  shape(c, barFill, x + 1, y + bar - 16, w - 2, 16, { animate: false })
  ;[k(c).accent, k(c).primary, k(c).secondary].forEach((f, i) => dotAt(c, x + 32 + i * 30, y + bar / 2, 8, f))
  return { x, y: y + bar, w, h: h - bar, barFill }
}

/** Release day: the title at the left, the new screen in an app window on the right. (The commit graph that used to run down the left edge is gone.) */
function coverRelease(c: Ctx, s: Cover) {
  const tx = c.M + 40, tw = Math.round(c.W * 0.58) - (c.M + 174) // (the same width as before, so the title breaks where it did)
  const bar = Math.round(c.H * 0.6)
  text(c, 'title', [emphasised(s.title, strong(c))], tx, c.H * 0.14, tw, bar - 34 - c.H * 0.14, 84, { valign: 'bottom' })
  shape(c, solid(k(c).primary), tx, bar, 150, 10, { radius: 5, animate: 'accent' })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], tx, bar + 38, tw, c.H - c.M - bar - 38, 28, { color: 'textSecondary', animate: 'body' })
  const wx = Math.round(c.W * 0.62), ww = c.W - c.M - wx
  const wy = Math.round(c.H * 0.17), wh = Math.round(c.H * 0.64)
  const a = windowFrame(c, wx, wy, ww, wh, 56)
  if (c.photo) picture(c, c.photo, a.x + 16, a.y + 16, a.w - 32, a.h - 32, { radius: 8 })
  else {
    const widths = [0.62, 0.4, 0.78, 0.34, 0.56, 0.7, 0.28, 0.5, 0.66]
    const ind = [0, 1, 1, 2, 1, 0, 1, 1, 0]
    widths.forEach((f, i) => {
      const lx = a.x + 50 + ind[i]! * 50
      shape(c, i % 3 === 0 ? tint(c, k(c).primary, 0.6) : i % 3 === 1 ? tint(c, k(c).accent, 0.6) : hairline(c), lx, a.y + 50 + i * 56, (a.w - 140) * f, 18, { radius: 9, decorative: true })
    })
  }
}

/** The release history as a changelog: a version pill per line, a node on the commit line (the newest filled), what changed beside it. */
function timelineLog(c: Ctx, s: C<'timeline'>) {
  const y = header(c, s.title)
  const n = s.steps.length
  const rh = Math.min(170, (c.bottom - y) / n)
  const pw = 360, lx = c.M + pw + 50
  shape(c, mix(k(c).primary, c.bodyBg, 0.5), lx - 2, y + rh / 2, 4, rh * (n - 1), { decorative: true })
  s.steps.forEach((st, i) => {
    const ry = y + i * rh
    const ph = Math.min(rh - 24, 84)
    const pill = i === 0 ? solid(k(c).primary) : c.bodyBg
    shape(c, pill, c.M, ry + (rh - ph) / 2, pw, ph, { radius: ph / 2, stroke: k(c).primary, strokeWidth: 3, animate: 'card' })
    text(c, 'caption', [para(st.label)], c.M + 20, ry + (rh - ph) / 2, pw - 40, ph, 22, { color: i === 0 ? onBg(c, pill) : strong(c), align: 'center', valign: 'middle', weight: 700, animate: false })
    if (i === 0) { dotAt(c, lx, ry + rh / 2, 16, solid(k(c).primary)); ringAt(c, lx, ry + rh / 2, 28, k(c).primary, 3, 0.5) }
    else shape(c, c.bodyBg, lx - 13, ry + rh / 2 - 13, 26, 26, { shape: 'ellipse', stroke: k(c).primary, strokeWidth: 5, decorative: true })
    const dx = lx + 60
    text(c, 'body', [para(st.detail)], dx, ry + 6, c.W - c.M - dx, rh - 12, 24, { valign: 'middle', animate: 'body' })
    if (i < n - 1) shape(c, hairline(c), dx, ry + rh, c.W - c.M - dx, 2)
  })
}
const logFits = (c: Ctx, s: C<'timeline'>) => {
  if (!wide(c)) return false
  const rh = Math.min(170, (c.bottom - (c.M + 166)) / s.steps.length)
  const dw = c.W - c.M - (c.M + 470)
  return s.steps.every((st) => textNeed(c, 'body', [para(st.detail)], dw, 24) <= rh - 12 && textNeed(c, 'caption', [para(st.label)], 320, 22) <= Math.min(rh - 24, 84))
}

/** The themes of a release as columns, each led by a coloured change chip (#01, #02…), split by dashed rules. */
function pillarsTags(c: Ctx, s: C<'pillars'>) {
  let y = header(c, s.title)
  if (s.intro) {
    text(c, 'body', [para(s.intro)], c.M, y, inner(c), 100, 22, { color: 'textSecondary', animate: 'body' })
    y += 120
  }
  const n = s.pillars.length
  const g = 40, cw = (inner(c) - g * (n - 1)) / n
  const need = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 64, 24)))
  const ch = Math.min(c.bottom - y, Math.max(420, 48 + 286 + need + 40))
  const top = y + Math.round((c.bottom - y - ch) * 0.35)
  const fills = [solid(k(c).primary), solid(k(c).accent), solid(k(c).secondary), solid(mix(k(c).primary, k(c).accent, 0.5))]
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + g)
    const a = windowFrame(c, x, top, cw, ch, 48)
    const f = fills[i % 4]!
    shape(c, f, x + 32, a.y + 32, 160, 62, { radius: 31, animate: 'card' })
    text(c, 'caption', [para(`#${n2(i)}`)], x + 32, a.y + 32, 160, 62, 22, { color: onBg(c, f), align: 'center', valign: 'middle', weight: 700, animate: false })
    text(c, 'heading', [para(p.heading)], x + 32, a.y + 120, cw - 64, 120, 34, { valign: 'top' })
    shape(c, hairline(c), x + 32, a.y + 252, cw - 64, 2)
    text(c, 'body', [para(p.detail)], x + 32, a.y + 274, cw - 64, top + ch - a.y - 290, 24, { color: 'textSecondary', animate: false })
  })
}
const tagsFits = (c: Ctx, s: C<'pillars'>) => {
  if (!wide(c)) return false
  const n = s.pillars.length, cw = (inner(c) - 40 * (n - 1)) / n
  const room = c.bottom - (c.M + 166) - (s.intro ? 120 : 0) - 48 - 290
  return (!s.intro || textNeed(c, 'body', [para(s.intro)], inner(c), 22) <= 100) && s.pillars.every((p) => textNeed(c, 'body', [para(p.detail)], cw - 64, 24) <= room && textNeed(c, 'heading', [para(p.heading)], cw - 64, 34) <= 120)
}

/** Before and after as a diff: two panes, every line of the old way on a removed (−) line, every line of the new way on an added (+) line. */
function diffRows(c: Ctx, items: string[], w: number) {
  return items.map((b) => Math.max(96, textNeed(c, 'body', [para(b)], w - 124, 24) + 32))
}
function comparisonDiff(c: Ctx, s: C<'comparison'>) {
  const y0 = header(c, s.title)
  const g = 44, w = (inner(c) - g) / 2, headH = 84
  const rows = [diffRows(c, s.left.bullets, w), diffRows(c, s.right.bullets, w)]
  const h = Math.min(c.bottom - y0, headH + 24 + Math.max(...rows.map((r) => r.reduce((a, b) => a + b + 10, 0))))
  const y = y0 + Math.max(0, Math.round((c.bottom - y0 - h) * 0.3))
  ;[s.left, s.right].forEach((sd, i) => {
    const x = c.M + i * (w + g)
    const a = windowFrame(c, x, y, w, h, headH)
    text(c, 'heading', [para(sd.heading)], x + 130, y, w - 160, headH, 30, { valign: 'middle', color: strong(c) })
    const hue = i ? k(c).primary : k(c).accent
    let ry = a.y + 12
    sd.bullets.forEach((b, j) => {
      const rh = rows[i]![j]!
      const row = tint(c, hue, 0.9), gut = tint(c, hue, 0.76)
      shape(c, row, x + 2, ry, w - 4, rh, { animate: false })
      shape(c, gut, x + 2, ry, 74, rh, { animate: false })
      text(c, 'heading', [para(i ? '+' : '−')], x + 2, ry, 74, rh, 32, { color: inkOn(c, gut), align: 'center', valign: 'middle', animate: false })
      text(c, 'body', [para(b)], x + 100, ry + 4, w - 124, rh - 8, 24, { color: inkOn(c, row), valign: 'middle', animate: 'body' })
      ry += rh + 10
    })
  })
}
const diffFits = (c: Ctx, s: C<'comparison'>) => {
  if (!wide(c)) return false
  const w = (inner(c) - 44) / 2
  return Math.max(...[s.left.bullets, s.right.bullets].map((b) => diffRows(c, b, w).reduce((a, x) => a + x + 10, 0))) + 108 <= c.bottom - (c.M + 166)
}

/** The release in numbers as a diffstat: the figure, what it counts, and a row of green and orange squares like a commit's +++−−. */
function metricsDiffstat(c: Ctx, s: C<'metrics'>) {
  const y = header(c, s.title)
  const n = s.metrics.length
  const rh = Math.min(200, (c.bottom - y) / n)
  const vw = 400, lx = c.M + vw + 40, sq = 34, sw = 5 * (sq + 8)
  const lw = c.W - c.M - lx - sw - 40
  shape(c, solid(k(c).primary), c.M, y - 2, inner(c), 5, { animate: 'accent' })
  s.metrics.forEach((m, i) => {
    const ry = y + 10 + i * rh
    text(c, 'metric', [para(m.value)], c.M, ry, vw, rh, 84, { color: i % 2 ? strong2(c) : strong(c), valign: 'middle', min: 40 })
    text(c, 'heading', [para(m.label)], lx, ry + 10, lw, m.detail ? rh * 0.42 : rh - 20, 32, { valign: m.detail ? 'bottom' : 'middle', animate: 'body' })
    if (m.detail) text(c, 'body', [para(m.detail)], lx, ry + rh * 0.42 + 16, lw, rh * 0.58 - 24, 22, { color: 'textSecondary', animate: false })
    const plus = [4, 3, 5, 2][i % 4]!
    for (let q = 0; q < 5; q++) shape(c, q < plus ? solid(k(c).primary) : k(c).accent, c.W - c.M - sw + q * (sq + 8), ry + rh / 2 - sq / 2, sq, sq, { radius: 4, decorative: true })
    shape(c, hairline(c), c.M, ry + rh, inner(c), 2)
  })
}
const diffstatFits = (c: Ctx, s: C<'metrics'>) => {
  if (!wide(c)) return false
  const rh = Math.min(200, (c.bottom - (c.M + 166)) / s.metrics.length)
  const lw = c.W - c.M - (c.M + 440) - 5 * 42 - 40
  return s.metrics.every((m) => !m.detail || textNeed(c, 'body', [para(m.detail)], lw, 22) <= rh * 0.58 - 24)
}

/** The chart in an app window (the series named in the title bar); the takeaway below as a commit message in a green strip. */
function chartTerminal(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  const stripH = 130
  const fh = c.bottom - y - stripH - 24
  const a = windowFrame(c, c.M, y, inner(c), fh, 56)
  kick(c, s.series.map((x) => x.name).join('  ·  '), c.M + 140, y + 8, inner(c) - 180, k(c).textSecondary)
  chartEl(c, s, c.M + 30, a.y + 14, inner(c) - 60, a.h - 28)
  const sy = c.bottom - stripH
  const f = tint(c, k(c).primary, 0.88)
  shape(c, f, c.M, sy, inner(c), stripH, { radius: 12, animate: 'card' })
  shape(c, solid(k(c).primary), c.M, sy, 16, stripH, { radius: 8, animate: false })
  text(c, 'body', [para(s.takeaway)], c.M + 50, sy + 8, inner(c) - 80, stripH - 16, 24, { color: inkOn(c, f), valign: 'middle', animate: 'body' })
}

/** what each change is, by the words of its cells: added and new in green, fixed in orange, improved in the third colour */
function statusHi(c: Ctx, s: C<'table'>) {
  const out: { row: number; column: number; fill: string }[] = []
  s.rows.forEach((r, row) => r.forEach((cell, column) => {
    const t = cell.trim()
    const hue = /^(new|added)\b/i.test(t) ? k(c).primary : /^(fix|fixed)\b/i.test(t) ? k(c).accent : /^(improved|updated|changed|faster)\b/i.test(t) ? k(c).secondary : ''
    if (hue && column > 0) out.push({ row, column, fill: tint(c, hue, 0.78) })
  }))
  return out
}
/** The changes as an issue list: an ink header, line numbers in the gutter like a code editor, each status cell tinted by its kind. */
function tableIssues(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const gut = 72
  const ink = solid(k(c).textPrimary)
  const z = tbl(c, s, c.M + gut, y, inner(c) - gut, c.bottom - y, { headerFill: ink, headerColor: inkOn(c, ink), rowFill: k(c).surface, altRowFill: mix(k(c).surface, k(c).textPrimary, 0.035), textColor: inkOn(c, k(c).surface), borderColor: hairline(c), highlights: statusHi(c, s) })
  shape(c, hairline(c), c.M + gut - 14, y + z.rh, 2, z.h - z.rh, { decorative: true })
  s.rows.forEach((_, r) => text(c, 'caption', [para(String(r + 1))], c.M, y + z.rh * (r + 1), gut - 28, z.rh, 20, { color: 'textSecondary', align: 'right', valign: 'middle', animate: false }))
}

/** The new screen in an app window on the left; the points on the right, each led by a green plus chip. */
function splitWindow(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(inner(c) * 0.54)
  const a = windowFrame(c, c.M, c.M, pw, c.bottom - c.M, 56)
  contentImage(c, s, a.x + 16, a.y + 16, a.w - 32, a.h - 32, 8)
  const x = c.M + pw + 80, w = c.W - c.M - x
  const y = header(c, s.title, { x, width: w, size: 56 })
  const n = s.bullets.length
  const rh = Math.min(160, (c.bottom - y) / n)
  s.bullets.forEach((b, i) => {
    const ry = y + i * rh
    const f = solid(k(c).primary)
    shape(c, f, x, ry + rh / 2 - 24, 48, 48, { radius: 10, animate: false })
    text(c, 'heading', [para('+')], x, ry + rh / 2 - 24, 48, 48, 28, { color: onBg(c, f), align: 'center', valign: 'middle', animate: false })
    text(c, 'body', [para(b)], x + 76, ry, w - 76, rh, 24, { valign: 'middle', animate: 'body' })
  })
}

// ═══════════════════════════ NOW NEXT LATER (light) ═══════════════════════════

const sticky = (c: Ctx) => solid(k(c).accent)
/** a push pin: a coloured head with a highlight */
function pin(c: Ctx, cx: number, cy: number) {
  dotAt(c, cx + 3, cy + 4, 14, mix(k(c).textPrimary, c.bodyBg, 0.7))
  dotAt(c, cx, cy, 14, solid(k(c).primary))
  dotAt(c, cx - 4, cy - 4, 4, '#FFFFFF')
}
/** a strip of tape across a corner */
const tape = (c: Ctx, x: number, y: number, rot: number) => shape(c, mix(k(c).accent, '#FFFFFF', 0.55), x, y, 150, 40, { opacity: 0.75, rotation: rot, decorative: true })
/** a note on the board: a soft shadow and the note */
function note(c: Ctx, fill: string, x: number, y: number, w: number, h: number, rot = 0, stroke?: string) {
  shape(c, k(c).textPrimary, x + 6, y + 8, w, h, { opacity: 0.07, rotation: rot, radius: 6, decorative: true })
  return shape(c, fill, x, y, w, h, { rotation: rot, radius: 6, animate: 'card', ...(stroke ? { stroke, strokeWidth: 3 } : {}) })
}

/** A planning board: three lanes of sticky notes on the right (the picture pinned in the middle lane), the title on the board at the left. */
function coverBoard(c: Ctx, s: Cover) {
  const x0 = Math.round(c.W * 0.5), g = 24
  const lw = (c.W - c.M - x0 - 2 * g) / 3
  const ly = Math.round(c.M * 0.7), lh = c.H - 2 * ly
  const colours = [sticky(c), k(c).surface, tint(c, k(c).primary, 0.84)]
  for (let j = 0; j < 3; j++) {
    const x = x0 + j * (lw + g)
    shape(c, sheet(c, 0.45), x, ly, lw, lh, { radius: 18, decorative: true })
    shape(c, j === 0 ? solid(k(c).primary) : mix(k(c).primary, c.bodyBg, 0.35 + 0.2 * j), x + 20, ly + 22, lw - 40, 18, { radius: 9, decorative: true })
    const hs = j === 1 ? [150, 130] : [170, 140, 150, 120]
    let yy = ly + 70 + (j === 1 ? lh * 0.52 : 0)
    hs.forEach((h, q) => {
      if (yy + h > ly + lh - 20) return
      const f = j === 2 ? (q % 2 ? k(c).surface : colours[2]!) : colours[(j + q) % 3]!
      note(c, f, x + 18, yy, lw - 36, h, [-2, 1.5, -1, 2][(j + q) % 4]!)
      shape(c, mix(inkOn(c, f), f, 0.75), x + 40, yy + 34, (lw - 80) * 0.8, 10, { radius: 5, rotation: [-2, 1.5, -1, 2][(j + q) % 4]!, decorative: true })
      shape(c, mix(inkOn(c, f), f, 0.75), x + 40, yy + 60, (lw - 80) * 0.55, 10, { radius: 5, rotation: [-2, 1.5, -1, 2][(j + q) % 4]!, decorative: true })
      yy += h + 22
    })
  }
  const px = x0 + lw + g - 30, pw = lw + 60, py = ly + 80, ph = lh * 0.52 - 40
  note(c, k(c).surface, px, py, pw, ph, 2)
  if (c.photo) picture(c, c.photo, px + 18, py + 18, pw - 36, ph - 70, { rotation: 2 })
  else shape(c, tint(c, k(c).primary, 0.5), px + 18, py + 18, pw - 36, ph - 70, { rotation: 2, decorative: true })
  pin(c, px + pw / 2, py + 4)
  const tw = x0 - c.M - 80
  const bar = Math.round(c.H * 0.62)
  text(c, 'title', [para(s.title)], c.M, c.H * 0.2, tw, bar - 40 - c.H * 0.2, 96, { valign: 'bottom' })
  shape(c, sticky(c), c.M, bar, 170, 14, { radius: 7, animate: 'accent' })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, bar + 44, tw, c.H - c.M - bar - 44, 28, { color: 'textSecondary', animate: 'body' })
}

/** Now, next, later as board lanes: a label chip, the lane's heading, one note per item: the first lane on yellow notes, the middle on white, the last only outlined (not yet committed). */
const lanesSize = (n: number) => (n >= 5 ? 20 : n === 4 ? 22 : 24)
function laneGeo(c: Ctx, s: C<'roadmap'>) {
  const n = s.phases.length, g = 26, cw = (inner(c) - g * (n - 1)) / n
  const size = lanesSize(n)
  const hh = Math.min(140, 12 + Math.max(...s.phases.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 40, 30))))
  const cards = s.phases.map((p) => p.bullets.map((b) => Math.max(n <= 3 ? 110 : 92, textNeed(c, 'body', [para(b)], cw - 76, size) + 40)))
  return { n, g, cw, size, hh, cards }
}
function roadmapLanes(c: Ctx, s: C<'roadmap'>) {
  const y = header(c, s.title)
  const { n, g, cw, size, hh, cards } = laneGeo(c, s)
  s.phases.forEach((p, i) => {
    const x = c.M + i * (cw + g)
    shape(c, sheet(c, 0.55), x, y, cw, c.bottom - y, { radius: 18, stroke: hairline(c), strokeWidth: 2, animate: false })
    const chip = i === 0 ? solid(k(c).primary) : i === n - 1 ? c.bodyBg : tint(c, k(c).primary, 0.75)
    shape(c, chip, x + 18, y + 18, cw - 36, 62, { radius: 31, ...(i === n - 1 ? { stroke: k(c).primary, strokeWidth: 3 } : {}), animate: 'card' })
    text(c, 'heading', [para(p.label)], x + 30, y + 18, cw - 60, 62, 24, { color: inkOn(c, chip), align: 'center', valign: 'middle', animate: false })
    text(c, 'heading', [para(p.heading)], x + 20, y + 98, cw - 40, hh, 30, { valign: 'top', animate: 'body' })
    let cy = y + 120 + hh
    p.bullets.forEach((b, j) => {
      const h = cards[i]![j]!
      const last = i === n - 1 && n >= 3
      const f = i === 0 ? sticky(c) : last ? sheet(c, 0.55) : k(c).surface
      note(c, f, x + 18, cy, cw - 36, h, 0, last ? mix(k(c).textSecondary, c.bodyBg, 0.45) : undefined)
      if (i === 0) pin(c, x + cw - 46, cy + 4)
      text(c, 'body', [para(b)], x + 38, cy + 20, cw - 76, h - 40, size, { color: inkOn(c, f), valign: 'middle', animate: false })
      cy += h + 24
    })
  })
}
const lanesFits = (c: Ctx, s: C<'roadmap'>) => {
  if (!wide(c)) return false
  const { hh, cards } = laneGeo(c, s)
  const room = c.bottom - (c.M + 196) - 120 - hh
  return cards.every((cs) => cs.reduce((a, h) => a + h + 24, 0) <= room)
}

/** Impact and effort as a board: two arrows for axes, four zones, each item a small note in its zone (the first zone on yellow). */
function quadGeo(c: Ctx, top: number) {
  const ax = c.M + 40, ay = c.bottom - 56
  const qx0 = ax + 40, qw = (c.W - c.M - qx0) / 2, qh = (ay - 24 - top) / 2
  return { ax, ay, qx0, qw, qh }
}
function matrixSticky(c: Ctx, s: C<'matrix'>) {
  const y = header(c, s.title)
  const top = y + (s.yLabel ? 40 : 0)
  const { ax, ay, qx0, qw, qh } = quadGeo(c, top)
  const ink = mix(k(c).textPrimary, c.bodyBg, 0.3)
  shape(c, ink, ax - 2, top, 4, ay - top, { decorative: true })
  shape(c, ink, ax - 14, top - 18, 28, 24, { shape: 'triangle', decorative: true })
  shape(c, ink, ax, ay - 2, c.W - c.M - ax - 20, 4, { decorative: true })
  shape(c, ink, c.W - c.M - 26, ay - 14, 24, 28, { shape: 'polygon', points: [[0, 0], [1, 0.5], [0, 1]], decorative: true })
  if (s.yLabel) kick(c, s.yLabel, ax + 30, y - 4, 500, strong(c))
  if (s.xLabel) kick(c, s.xLabel, c.W - c.M - 520, ay + 12, 490, strong(c), 'right')
  s.quadrants.forEach((q, i) => {
    const x = qx0 + (i % 2) * qw, qy = top + Math.floor(i / 2) * qh
    shape(c, sheet(c, i === 0 ? 0.75 : 0.5), x + 8, qy + 8, qw - 16, qh - 16, { radius: 16, stroke: hairline(c), strokeWidth: 2, animate: false })
    text(c, 'heading', [para(q.heading)], x + 34, qy + 20, qw - 68, 60, 30, { color: strong(c), valign: 'middle' })
    let ny = qy + 92
    q.bullets.forEach((b, j) => {
      const h = textNeed(c, 'body', [para(b)], qw - 120, 22) + 28
      const f = i === 0 ? sticky(c) : k(c).surface
      note(c, f, x + 34, ny, qw - 68, h, j % 2 ? 0.6 : -0.6)
      text(c, 'body', [para(b)], x + 52, ny + 14, qw - 104, h - 28, 22, { color: inkOn(c, f), valign: 'middle', animate: false })
      ny += h + 12
    })
  })
}
const stickyFits = (c: Ctx, s: C<'matrix'>) => {
  if (!wide(c)) return false
  const { qw, qh } = quadGeo(c, c.M + 196 + (s.yLabel ? 40 : 0))
  return s.quadrants.every((q) => textNeed(c, 'heading', [para(q.heading)], qw - 68, 30) <= 60 && q.bullets.reduce((a, b) => a + textNeed(c, 'body', [para(b)], qw - 120, 22) + 40, 0) <= qh - 92 - 18)
}

/** The outcomes as big notes pinned to the board, slightly askew: the figure, what it measures, the detail. */
function metricsOutcomes(c: Ctx, s: C<'metrics'>) {
  const y = header(c, s.title)
  const n = s.metrics.length
  const g = 44, cw = (inner(c) - g * (n - 1)) / n
  const room = c.bottom - y
  const ch = Math.min(room - 20, 480)
  const top = y + Math.round((room - ch) * 0.4)
  const fills = [sticky(c), k(c).surface, tint(c, k(c).primary, 0.84), k(c).surface]
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + g)
    const f = fills[i % 4]!
    const rot = [-1.5, 1.2, -0.8, 1.6][i % 4]!
    note(c, f, x, top, cw, ch, rot)
    pin(c, x + cw / 2, top + 20)
    const fg = contrastRatio(k(c).primary, f) >= 4.5 ? k(c).primary : inkOn(c, f)
    text(c, 'metric', [para(m.value)], x + 34, top + 64, cw - 68, 140, n >= 4 ? 76 : 96, { color: fg, valign: 'middle', min: 40 })
    text(c, 'heading', [para(m.label)], x + 34, top + 214, cw - 68, 100, 28, { color: inkOn(c, f), animate: 'body' })
    if (m.detail) text(c, 'body', [para(m.detail)], x + 34, top + 324, cw - 68, ch - 344, 22, { color: inkOn(c, f), animate: false })
  })
}
const outcomesFits = (c: Ctx, s: C<'metrics'>) => {
  if (!wide(c)) return false
  const n = s.metrics.length, cw = (inner(c) - 44 * (n - 1)) / n
  const ch = Math.min(c.bottom - (c.M + 196) - 20, 480)
  return s.metrics.every((m) => (!m.detail || textNeed(c, 'body', [para(m.detail)], cw - 68, 22) <= ch - 344) && textNeed(c, 'heading', [para(m.label)], cw - 68, 28) <= 100)
}

/** The chart on a sheet taped to the board; the figure that matters and the takeaway on a yellow note pinned beside it. */
function chartPinned(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  const room = c.bottom - y
  const cw = Math.round(inner(c) * 0.66)
  note(c, k(c).surface, c.M, y + 10, cw, room - 10)
  tape(c, c.M + 30, y - 6, -6)
  tape(c, c.M + cw - 180, y - 6, 5)
  chartEl(c, s, c.M + 36, y + 50, cw - 72, room - 80)
  const sx = c.M + cw + 64, sw = c.W - c.M - sx
  const { items, dial } = readings(s)
  const main = items[dial]
  const need = textNeed(c, 'body', [para(s.takeaway)], sw - 72, 22)
  const sh = Math.min(room - 20, 250 + need + 40)
  const f = sticky(c)
  note(c, f, sx, y + 20, sw, sh, 1.5)
  pin(c, sx + sw / 2, y + 40)
  if (main) {
    text(c, 'metric', [para(main.value)], sx + 36, y + 70, sw - 72, 110, 80, { color: inkOn(c, f), valign: 'middle', min: 40 })
    kick(c, main.label, sx + 36, y + 186, sw - 72, inkOn(c, f))
  }
  text(c, 'body', [para(s.takeaway)], sx + 36, y + 250, sw - 72, sh - 270, 22, { color: inkOn(c, f), animate: 'body' })
}

/** The backlog on a sheet pinned to the board: an indigo header, the item names on yellow like note titles. */
function tableBacklog(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const pad = 30
  const z = tblSize(s, c.bottom - y - 2 * pad - 10)
  note(c, k(c).surface, c.M, y + 10, inner(c), z.h + 2 * pad)
  pin(c, c.M + 30, y + 22)
  pin(c, c.W - c.M - 30, y + 22)
  const head = solid(k(c).primary)
  const name = mix(sticky(c), k(c).surface, 0.45)
  tbl(c, s, c.M + pad, y + 10 + pad, inner(c) - 2 * pad, c.bottom - y - 2 * pad - 10, { headerFill: head, headerColor: inkOn(c, head), rowFill: k(c).surface, altRowFill: mix(k(c).surface, c.bodyBg, 0.6), textColor: inkOn(c, k(c).surface), borderColor: hairline(c), highlights: s.rows.map((_, r) => ({ row: r, column: 0, fill: name })) })
}

/** Themes as swimlanes across the board: a coloured tab with the theme's name, the lane with what it means, two small notes waiting at its end. */
function pillarsSwim(c: Ctx, s: C<'pillars'>) {
  let y = header(c, s.title)
  if (s.intro) {
    text(c, 'body', [para(s.intro)], c.M, y, inner(c), 90, 22, { color: 'textSecondary', animate: 'body' })
    y += 106
  }
  const n = s.pillars.length
  const g = 18
  const rh = Math.min(200, (c.bottom - y - g * (n - 1)) / n)
  const tw = Math.round(inner(c) * 0.27)
  s.pillars.forEach((p, i) => {
    const ry = y + i * (rh + g)
    shape(c, sheet(c, 0.45), c.M, ry, inner(c), rh, { radius: 16, animate: false })
    const tab = i === 0 ? solid(k(c).primary) : solid(mix(k(c).primary, i % 2 ? k(c).secondary : k(c).accent, 0.3))
    shape(c, tab, c.M, ry, tw, rh, { radius: 16, animate: 'card' })
    text(c, 'heading', [para(p.heading)], c.M + 30, ry, tw - 60, rh, 28, { color: onBg(c, tab), valign: 'middle', animate: false })
    text(c, 'body', [para(p.detail)], c.M + tw + 40, ry + 6, inner(c) - tw - 260, rh - 12, 24, { valign: 'middle', animate: 'body' })
    const nx = c.W - c.M - 170
    note(c, sticky(c), nx, ry + rh / 2 - 46, 64, 64, -4)
    note(c, k(c).surface, nx + 80, ry + rh / 2 - 30, 64, 64, 3)
  })
}
const swimFits = (c: Ctx, s: C<'pillars'>) => {
  if (!wide(c)) return false
  const top = c.M + 196 + (s.intro ? 106 : 0)
  const n = s.pillars.length
  const rh = Math.min(200, (c.bottom - top - 18 * (n - 1)) / n)
  const tw = Math.round(inner(c) * 0.27)
  return (!s.intro || textNeed(c, 'body', [para(s.intro)], inner(c), 22) <= 90) && s.pillars.every((p) => textNeed(c, 'body', [para(p.detail)], inner(c) - tw - 260, 24) <= rh - 12 && textNeed(c, 'heading', [para(p.heading)], tw - 60, 28) <= rh)
}

/** The picture pinned to the board like a print; the points as notes stacked beside it. */
function splitPinboard(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(inner(c) * 0.46)
  const py = c.M, ph = c.bottom - c.M - 10
  note(c, k(c).surface, c.M, py, pw, ph, -1.5)
  contentImage(c, s, c.M + 22, py + 22, pw - 44, ph - 100, 0, { rotation: -1.5 })
  pin(c, c.M + pw / 2, py + 8)
  const x = c.M + pw + 80, w = c.W - c.M - x
  const y = header(c, s.title, { x, width: w, size: 56 })
  const g = 18, n = s.bullets.length
  const even = Math.min(170, (c.bottom - y - g * (n - 1)) / n)
  const needs = s.bullets.map((b) => Math.max(even, textNeed(c, 'body', [para(b)], w - 72, 24) + 44))
  const total = needs.reduce((a, b) => a + b + g, 0) - g
  const scale = total > c.bottom - y ? (c.bottom - y) / total : 1
  let ry = y
  s.bullets.forEach((b, i) => {
    const h = needs[i]! * scale
    const f = i % 2 ? k(c).surface : sticky(c)
    note(c, f, x, ry, w, h, i % 2 ? 0.8 : -0.8)
    text(c, 'body', [para(b)], x + 36, ry + 18, w - 72, h - 36, 24, { color: inkOn(c, f), valign: 'middle', animate: 'body' })
    ry += h + g * scale
  })
}

// ═══════════════════════════ FEATURE TOUR (light) ═══════════════════════════

const HOT: [number, number][] = [[0.26, 0.3], [0.72, 0.24], [0.52, 0.62], [0.2, 0.76], [0.8, 0.72]]
/** a numbered hotspot: a pulse ring, a coral disc, the number */
function hotspot(c: Ctx, cx: number, cy: number, label: string, r = 30) {
  ringAt(c, cx, cy, r + 16, k(c).accent, 3, 0.55)
  const f = solid(k(c).accent)
  shape(c, f, cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', stroke: '#FFFFFF', strokeWidth: 4, animate: 'card' })
  if (label) text(c, 'caption', [para(label)], cx - r, cy - r, 2 * r, 2 * r, 22, { color: onBg(c, f), align: 'center', valign: 'middle', weight: 700, animate: false })
}
const bezel = (c: Ctx) => mix(k(c).primary, '#000000', 0.55)

/** The product on a laptop at the right (three hotspots on its screen); the title in serif on the left. */
function coverDevice(c: Ctx, s: Cover) {
  const lw = Math.round(c.W * 0.5), lx = c.W - c.M - lw + 20
  const lh = Math.round(lw * 0.62), ly = Math.round((c.H - lh - 30) / 2) - 10
  const b = bezel(c)
  shape(c, tint(c, k(c).primary, 0.92), lx - 60, ly + lh * 0.2, lw + 120, lh * 0.95, { shape: 'ellipse', decorative: true })
  shape(c, b, lx, ly, lw, lh, { radius: 24, animate: 'card' })
  const p = 22
  if (c.photo) picture(c, c.photo, lx + p, ly + p, lw - 2 * p, lh - 2 * p - 8, { radius: 6 })
  else {
    shape(c, tint(c, k(c).primary, 0.85), lx + p, ly + p, lw - 2 * p, lh - 2 * p - 8, { radius: 6, decorative: true })
    shape(c, tint(c, k(c).primary, 0.6), lx + p, ly + p, 150, lh - 2 * p - 8, { decorative: true })
    for (let i = 0; i < 3; i++) shape(c, k(c).surface, lx + p + 190 + i * ((lw - 2 * p - 230) / 3), ly + p + 60, (lw - 2 * p - 260) / 3, 180, { radius: 10, decorative: true })
  }
  shape(c, mix(b, '#FFFFFF', 0.3), lx - lw * 0.07, ly + lh, lw * 1.14, 28, { shape: 'polygon', points: [[0, 0], [1, 0], [0.97, 1], [0.03, 1]], decorative: true })
  shape(c, mix(b, '#FFFFFF', 0.12), lx + lw * 0.42, ly + lh, lw * 0.16, 10, { radius: 5, decorative: true })
  ;[[0.3, 0.32], [0.7, 0.5], [0.42, 0.74]].forEach(([fx, fy], i) => hotspot(c, lx + lw * fx!, ly + lh * fy!, String(i + 1), 26))
  const tw = lx - c.M - 110
  const bar = Math.round(c.H * 0.6)
  text(c, 'title', [para(s.title)], c.M, c.H * 0.14, tw, bar - 36 - c.H * 0.14, 96, { valign: 'bottom' })
  shape(c, k(c).accent, c.M, bar, 110, 8, { radius: 4, animate: 'accent' })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, bar + 40, tw, c.H - c.M - bar - 40, 28, { color: 'textSecondary', animate: 'body' })
}

/** A guided look at one screen: the picture large with numbered hotspots; the points on the right carry the same numbers. */
function splitHotspots(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(inner(c) * 0.56)
  const py = c.M, ph = c.bottom - c.M
  shape(c, tint(c, k(c).primary, 0.9), c.M + 24, py + 24, pw, ph, { radius: 28, decorative: true })
  contentImage(c, s, c.M, py, pw, ph, 24)
  s.bullets.forEach((_, i) => hotspot(c, c.M + pw * HOT[i]![0], py + ph * HOT[i]![1], String(i + 1)))
  const x = c.M + pw + 90, w = c.W - c.M - x
  const y = header(c, s.title, { x, width: w, size: 56 })
  const n = s.bullets.length
  const rh = Math.min(170, (c.bottom - y) / n)
  s.bullets.forEach((b, i) => {
    const ry = y + i * rh
    const f = solid(k(c).accent)
    shape(c, f, x, ry + 14, 48, 48, { shape: 'ellipse', animate: false })
    text(c, 'caption', [para(String(i + 1))], x, ry + 14, 48, 48, 20, { color: onBg(c, f), align: 'center', valign: 'middle', weight: 700, animate: false })
    text(c, 'body', [para(b)], x + 72, ry + 8, w - 72, rh - 16, 24, { animate: 'body' })
    if (i < n - 1) shape(c, hairline(c), x + 72, ry + rh - 4, w - 72, 2)
  })
}
const hotspotsFits = (c: Ctx, s: C<'split-image-text'>) => {
  if (!wide(c)) return false
  const w = c.W - c.M - (c.M + Math.round(inner(c) * 0.56) + 90) - 72
  const rh = Math.min(170, (c.bottom - (c.M + 200)) / s.bullets.length)
  return s.bullets.every((b) => textNeed(c, 'body', [para(b)], w, 24) <= rh - 16)
}

/** Features as cards with a small screen at the top of each (a mock of the interface, a coral dot), the name and what it does below. */
function screensGeo(c: Ctx, s: C<'pillars'>) {
  const y = header(c, s.title)
  return { y, top: y + (s.intro ? 110 : 0) }
}
function pillarsScreens(c: Ctx, s: C<'pillars'>) {
  const { y, top: y1 } = screensGeo(c, s)
  if (s.intro) text(c, 'body', [para(s.intro)], c.M, y, inner(c), 90, 22, { color: 'textSecondary', animate: 'body' })
  const n = s.pillars.length
  const g = 36, cw = (inner(c) - g * (n - 1)) / n
  const room = c.bottom - y1
  const sh = Math.min(230, room * 0.36)
  const need = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 60, 24)))
  const ch = Math.min(room, sh + 44 + 116 + need + 44)
  const y0 = y1 + Math.round((room - ch) * 0.3)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + g)
    shape(c, k(c).primary, x + 8, y0 + 12, cw, ch, { opacity: 0.06, radius: 22, decorative: true })
    shape(c, k(c).surface, x, y0, cw, ch, { radius: 22, stroke: hairline(c), strokeWidth: 2, animate: 'card' })
    const scr = tint(c, k(c).primary, 0.88)
    const sx = x + 18, sy = y0 + 18, sw = cw - 36
    shape(c, scr, sx, sy, sw, sh, { radius: 14, animate: false })
    shape(c, tint(c, k(c).primary, 0.7), sx, sy, sw * 0.24, sh, { radius: 14, decorative: true })
    for (let q = 0; q < 3; q++) shape(c, tint(c, k(c).primary, 0.55), sx + 16, sy + 26 + q * 30, sw * 0.24 - 32, 10, { radius: 5, decorative: true })
    shape(c, k(c).surface, sx + sw * 0.24 + 18, sy + 22, sw * 0.76 - 36, sh * 0.34, { radius: 8, decorative: true })
    const bx = sx + sw * 0.24 + 18, bw = sw * 0.76 - 36, by = sy + 22 + sh * 0.34 + 16, bh = sh - (by - sy) - 18
    ;[0.55, 0.85, 0.4, 0.7].forEach((f, q) => shape(c, q === i % 4 ? k(c).accent : tint(c, k(c).primary, 0.5), bx + q * (bw / 4) + 8, by + bh * (1 - f), bw / 4 - 16, bh * f, { radius: 4, decorative: true }))
    hotspot(c, sx + sw - 34, sy + 34, '', 12)
    text(c, 'heading', [para(p.heading)], x + 30, y0 + sh + 44, cw - 60, 110, 32, { valign: 'top' })
    text(c, 'body', [para(p.detail)], x + 30, y0 + sh + 160, cw - 60, ch - sh - 180, 24, { color: 'textSecondary', animate: false })
  })
}
const screensFits = (c: Ctx, s: C<'pillars'>) => {
  if (!wide(c)) return false
  const n = s.pillars.length, cw = (inner(c) - 36 * (n - 1)) / n
  const room = c.bottom - (c.M + 186) - (s.intro ? 110 : 0)
  const sh = Math.min(230, room * 0.36)
  return (!s.intro || textNeed(c, 'body', [para(s.intro)], inner(c), 22) <= 90) && s.pillars.every((p) => textNeed(c, 'body', [para(p.detail)], cw - 60, 24) <= room - sh - 180 && textNeed(c, 'heading', [para(p.heading)], cw - 60, 32) <= 110)
}

/** How it works as a row of phones: each step drawn on a phone screen (a notch at the top), a big serif numeral, the step and its detail. */
function stepsPhones(c: Ctx, s: C<'process'>) {
  const y = header(c, s.title)
  const n = s.steps.length
  const g = 40, cw = (inner(c) - g * (n - 1)) / n
  const pw = Math.min(cw, 400)
  const ph = Math.min(c.bottom - y, Math.round(pw * 2.05))
  const ds = n >= 5 ? 22 : 24
  const b = bezel(c)
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + g) + (cw - pw) / 2
    shape(c, k(c).surface, x, y, pw, ph, { radius: 40, stroke: b, strokeWidth: 8, animate: 'card' })
    shape(c, b, x + pw / 2 - 44, y + 14, 88, 22, { radius: 11, decorative: true })
    if (i < n - 1) shape(c, k(c).accent, x + pw + 6, y + ph / 2 - 3, cw - pw + g - 12, 6, { radius: 3, decorative: true })
    text(c, 'metric', [para(String(i + 1))], x + 30, y + 50, pw - 60, 130, 120, { color: i === n - 1 ? strong2(c) : strong(c), min: 50 })
    text(c, 'heading', [para(st.label)], x + 30, y + 190, pw - 60, 100, 32, { animate: 'body' })
    text(c, 'body', [para(st.detail)], x + 30, y + 300, pw - 60, ph - 410, ds, { color: 'textSecondary', animate: false })
    shape(c, i === n - 1 ? k(c).accent : tint(c, k(c).primary, 0.82), x + 30, y + ph - 86, pw - 60, 44, { radius: 22, decorative: true })
  })
}
const phonesFits = (c: Ctx, s: C<'process'>) => {
  if (!wide(c)) return false
  const n = s.steps.length, cw = (inner(c) - 40 * (n - 1)) / n, pw = Math.min(cw, 400)
  const ph = Math.min(c.bottom - (c.M + 186), Math.round(pw * 2.05))
  return s.steps.every((st) => textNeed(c, 'body', [para(st.detail)], pw - 60, n >= 5 ? 22 : 24) <= ph - 410 && textNeed(c, 'heading', [para(st.label)], pw - 60, 32) <= 100)
}

/** The old way and ours: the old way on a muted card with hollow markers; ours raised on white with a navy edge, coral markers and a coral seal. */
function tourRows(c: Ctx, items: string[], w: number) {
  return items.map((b) => Math.max(84, textNeed(c, 'body', [para(b)], w - 150, 24) + 24))
}
function comparisonTour(c: Ctx, s: C<'comparison'>) {
  const y = header(c, s.title)
  const g = 60, w = (inner(c) - g) / 2, room = c.bottom - y
  const rs = [tourRows(c, s.left.bullets, w), tourRows(c, s.right.bullets, w)]
  const need = Math.max(...rs.map((r) => r.reduce((a, b) => a + b + 10, 0)))
  const { h, lift: l } = hug(room - 20, 160 + need)
  ;[s.left, s.right].forEach((sd, i) => {
    const x = c.M + i * (w + g), sy = y + l + (i ? 0 : 20)
    const face = i ? k(c).surface : mix(c.bodyBg, k(c).textPrimary, 0.04)
    if (i) shape(c, k(c).primary, x + 12, sy + 16, w, h, { opacity: 0.1, radius: 24, decorative: true })
    shape(c, face, x, sy, w, h, { radius: 24, ...(i ? { stroke: k(c).primary, strokeWidth: 4 } : {}), animate: 'card' })
    text(c, 'heading', [para(sd.heading)], x + 48, sy + 36, w - 200, 90, 38, { color: i ? strong(c) : 'textSecondary', valign: 'middle' })
    if (i) hotspot(c, x + w - 70, sy + 80, '', 26)
    let ry = sy + 150
    sd.bullets.forEach((b, j) => {
      const rh = rs[i]![j]!
      if (i) dotAt(c, x + 70, ry + rh / 2, 13, k(c).accent)
      else ringAt(c, x + 70, ry + rh / 2, 12, k(c).textSecondary, 3, 0.7)
      text(c, 'body', [para(b)], x + 110, ry, w - 150, rh, 24, { color: i ? inkOn(c, face) : 'textSecondary', valign: 'middle', animate: 'body' })
      ry += rh + 10
    })
  })
}
const tourFits = (c: Ctx, s: C<'comparison'>) => {
  if (!wide(c)) return false
  const w = (inner(c) - 60) / 2
  const need = Math.max(...[s.left.bullets, s.right.bullets].map((it) => tourRows(c, it, w).reduce((a, b) => a + b + 10, 0)))
  return 160 + need <= c.bottom - (c.M + 186) - 40
}

/** The chart on a white stage; a navy speech bubble points into it with the figure that stands out and the takeaway. */
function chartCallout(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  const room = c.bottom - y
  const cw = Math.round(inner(c) * 0.64)
  shape(c, k(c).surface, c.M, y, cw, room, { radius: 24, stroke: hairline(c), strokeWidth: 2, animate: 'card' })
  chartEl(c, s, c.M + 30, y + 26, cw - 60, room - 52)
  const bx = c.M + cw + 70, bw = c.W - c.M - bx
  const { items, dial } = readings(s)
  const main = items[dial]
  const need = textNeed(c, 'body', [para(s.takeaway)], bw - 80, 22)
  const bh = Math.min(room, (main ? 210 : 60) + need + 50)
  const by = y + Math.round((room - bh) * 0.35)
  const f = solid(k(c).primary)
  shape(c, f, bx - 34, by + 70, 40, 56, { shape: 'polygon', points: [[1, 0], [0, 0.5], [1, 1]], decorative: true })
  shape(c, f, bx, by, bw, bh, { radius: 26, animate: 'card' })
  let ty = by + 40
  if (main) {
    kick(c, main.label, bx + 40, ty, bw - 80, onBg(c, f))
    text(c, 'metric', [para(main.value)], bx + 40, ty + 44, bw - 80, 110, 88, { color: onBg(c, f), valign: 'middle', min: 40 })
    shape(c, k(c).accent, bx + 40, ty + 166, 80, 6, { radius: 3, animate: false })
    ty += 190
  }
  text(c, 'body', [para(s.takeaway)], bx + 40, ty, bw - 80, by + bh - ty - 30, 22, { color: onBg(c, f), animate: 'body' })
}

/** a feature table's included cells (a tick, yes, included, unlimited) in a coral tint */
function ticks(c: Ctx, s: C<'table'>) {
  const out: { row: number; column: number; fill: string }[] = []
  s.rows.forEach((r, row) => r.forEach((cell, column) => { if (column > 0 && /^(✓|✔|yes\b|included\b|unlimited\b|all\b)/i.test(cell.trim())) out.push({ row, column, fill: tint(c, k(c).accent, 0.8) }) }))
  return out
}
/** What each plan includes: a feature matrix on a white sheet, a navy header, every included cell tinted coral. */
function tableFeatures(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const pad = 26
  const z = tblSize(s, c.bottom - y - 2 * pad)
  shape(c, k(c).primary, c.M + 10, y + 14, inner(c), z.h + 2 * pad, { opacity: 0.06, radius: 24, decorative: true })
  shape(c, k(c).surface, c.M, y, inner(c), z.h + 2 * pad, { radius: 24, stroke: hairline(c), strokeWidth: 2, animate: 'card' })
  const head = solid(k(c).primary)
  tbl(c, s, c.M + pad, y + pad, inner(c) - 2 * pad, c.bottom - y - 2 * pad, { headerFill: head, headerColor: inkOn(c, head), rowFill: k(c).surface, altRowFill: tint(c, k(c).primary, 0.95), textColor: inkOn(c, k(c).surface), borderColor: hairline(c), highlights: ticks(c, s) })
}

/** Plans as cards: the recommended plan taller and filled in navy with a coral seal; the price in serif; the features with coral dots. */
function pricingTour(c: Ctx, s: C<'pricing'>) {
  const y = header(c, s.title)
  const n = s.tiers.length
  const g = 36, cw = (inner(c) - g * (n - 1)) / n
  const noteH = s.note ? 86 : 0
  const base = c.bottom - noteH
  s.tiers.forEach((t, i) => {
    const x = c.M + i * (cw + g)
    const top = t.featured ? y : y + 40
    const bot = t.featured ? base : base - 20
    const face = t.featured ? solid(k(c).primary) : k(c).surface
    const fg = inkOn(c, face)
    shape(c, face, x, top, cw, bot - top, { radius: 26, ...(t.featured ? {} : { stroke: hairline(c), strokeWidth: 2 }), animate: 'card' })
    if (t.featured) hotspot(c, x + cw - 50, top + 50, '', 20)
    text(c, 'heading', [para(t.name)], x + 36, top + 30, cw - 120, 60, 28, { color: fg, valign: 'middle' })
    text(c, 'metric', [para(t.price)], x + 36, top + 96, cw - 72, 100, 76, { color: t.featured ? fg : strong(c), valign: 'middle', min: 40 })
    if (t.period) text(c, 'caption', [para(t.period)], x + 36, top + 198, cw - 72, 40, 18, { color: t.featured ? fg : 'textSecondary', animate: false })
    let fy = top + 262
    t.features.forEach((f) => {
      const h = textNeed(c, 'body', [para(f)], cw - 108, 22) + 10
      dotAt(c, x + 46, fy + 20, 8, k(c).accent)
      text(c, 'body', [para(f)], x + 70, fy, cw - 108, h, 22, { color: fg, animate: false })
      fy += h + 4
    })
  })
  if (s.note) text(c, 'caption', [para(s.note)], c.M, base + 14, inner(c), noteH - 14, 20, { color: 'textSecondary', animate: false })
}
const tourPriceFits = (c: Ctx, s: C<'pricing'>) => {
  if (!wide(c)) return false
  const n = s.tiers.length, cw = (inner(c) - 36 * (n - 1)) / n
  const room = c.bottom - (s.note ? 86 : 0) - 20 - (c.M + 186 + 40) - 262
  return s.tiers.every((t) => t.features.reduce((a, f) => a + textNeed(c, 'body', [para(f)], cw - 108, 22) + 14, 0) <= room)
}

// ═══════════════════════════ COHORT REVIEW (dark) ═══════════════════════════

/** a heat colour: the primary from faint (0) to strong (1), kept dark enough for light text */
const heat = (c: Ctx, t: number) => mix(k(c).primary, c.bodyBg, 0.9 - 0.42 * Math.max(0, Math.min(1, t)))
/** a dashboard panel: a lifted face with a thin edge */
const panel = (c: Ctx, x: number, y: number, w: number, h: number, t = 0.06) => shape(c, lift(c, t), x, y, w, h, { radius: 14, stroke: mix(k(c).textSecondary, c.bodyBg, 0.78), strokeWidth: 2, animate: 'card' })

/** A retention triangle on the right (cohorts down, weeks across, fading as they age), the picture in the empty corner; the title on the left. */
function coverHeatmap(c: Ctx, s: Cover) {
  const N = 7, cell = Math.round(c.H * 0.088), g = 8
  const gw = N * cell + (N - 1) * g
  const gx = c.W - c.M - gw, gy = Math.round((c.H - gw) / 2)
  for (let r = 0; r < N; r++) for (let q = 0; q < N - r; q++) {
    const t = Math.max(0, 1 - q / (N - 1) - r * 0.05)
    shape(c, heat(c, 1), gx + q * (cell + g), gy + r * (cell + g), cell, cell, { radius: 6, opacity: 0.18 + 0.82 * t, decorative: true })
  }
  const D = Math.round(gw * 0.46)
  const px = gx + gw - D, py = gy + gw - D
  if (c.photo) picture(c, c.photo, px, py, D, D, { clip: 'circle' })
  else shape(c, solid(k(c).accent), px, py, D, D, { shape: 'ellipse', animate: 'card' })
  ringAt(c, px + D / 2, py + D / 2, D / 2 + 12, k(c).accent, 3, 0.8)
  const tw = gx - c.M - 90
  const bar = Math.round(c.H * 0.6)
  shape(c, solid(k(c).primary), c.M, c.H * 0.14, 64, 10, { radius: 5, animate: 'accent' })
  shape(c, k(c).accent, c.M + 76, c.H * 0.14, 24, 10, { radius: 5, animate: false })
  text(c, 'title', [emphasised(s.title, strong(c))], c.M, c.H * 0.18, tw, bar - 30 - c.H * 0.18, 92, { valign: 'bottom' })
  shape(c, hairline(c), c.M, bar, tw, 2)
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, bar + 34, tw, c.H - c.M - bar - 34, 28, { color: 'textSecondary', animate: 'body' })
}

/** The review's agenda as a dashboard's side navigation: a nav panel of numbered items, the first one active. */
function agendaNav(c: Ctx, s: C<'agenda'>) {
  const y = header(c, s.title)
  const n = s.items.length
  const room = c.bottom - y
  panel(c, c.M, y, inner(c), room, 0.04)
  const rh = Math.min(140, (room - 30) / n)
  const top = y + 15
  s.items.forEach((it, i) => {
    const ry = top + i * rh
    if (i === 0) {
      shape(c, mix(k(c).primary, c.bodyBg, 0.8), c.M + 14, ry + 4, inner(c) - 28, rh - 8, { radius: 10, animate: false })
      shape(c, k(c).primary, c.M + 14, ry + 4, 8, rh - 8, { radius: 4, animate: false })
    } else shape(c, mix(k(c).textSecondary, c.bodyBg, 0.82), c.M + 40, ry, inner(c) - 80, 2, { decorative: true })
    const sq = Math.min(56, rh - 24)
    const f = i === 0 ? solid(k(c).primary) : lift(c, 0.14)
    shape(c, f, c.M + 50, ry + (rh - sq) / 2, sq, sq, { radius: 10, animate: false })
    text(c, 'caption', [para(n2(i))], c.M + 50, ry + (rh - sq) / 2, sq, sq, 20, { color: onBg(c, f), align: 'center', valign: 'middle', weight: 700, animate: false })
    const lw = it.detail ? inner(c) * 0.42 : inner(c) - 200
    text(c, 'heading', [para(it.label)], c.M + 50 + sq + 32, ry + 4, lw, rh - 8, n > 6 ? 24 : 28, { valign: 'middle', animate: 'body' })
    if (it.detail) text(c, 'body', [para(it.detail)], c.M + 50 + sq + 32 + lw + 40, ry + 4, inner(c) - (50 + sq + 32 + lw + 40) - 40, rh - 8, n > 6 ? 20 : 22, { color: 'textSecondary', valign: 'middle', animate: false })
  })
}
const navFits = (c: Ctx, s: C<'agenda'>) => {
  if (!wide(c)) return false
  const n = s.items.length
  const rh = Math.min(140, (c.bottom - (c.M + 176) - 30) / n) - 8
  const lw = inner(c) * 0.42
  return s.items.every((it) => textNeed(c, 'heading', [para(it.label)], it.detail ? lw : inner(c) - 200, n > 6 ? 24 : 28) <= rh && (!it.detail || textNeed(c, 'body', [para(it.detail)], inner(c) - lw - 230, n > 6 ? 20 : 22) <= rh))
}

/** The headline figures as dashboard tiles: a live dot, what it measures, the figure, the detail, a glowing base line. */
function metricsTiles(c: Ctx, s: C<'metrics'>) {
  const y = header(c, s.title)
  const n = s.metrics.length
  const g = 28, cw = (inner(c) - g * (n - 1)) / n
  const room = c.bottom - y
  const need = Math.max(0, ...s.metrics.map((m) => (m.detail ? textNeed(c, 'body', [para(m.detail)], cw - 68, 22) : 0)))
  const ch = Math.min(room, Math.max(400, 316 + need + 24))
  const top = y + Math.round((room - ch) * 0.3)
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + g)
    panel(c, x, top, cw, ch)
    dotAt(c, x + 40, top + 50, 10, i % 2 ? k(c).accent : k(c).primary)
    text(c, 'heading', [para(m.label)], x + 66, top + 24, cw - 96, 110, 26, { color: 'textSecondary', animate: 'body' })
    text(c, 'metric', [para(m.value)], x + 34, top + 140, cw - 68, 130, n >= 4 ? 84 : 100, { color: i % 2 ? strong2(c) : strong(c), valign: 'middle', min: 40 })
    if (m.detail) text(c, 'body', [para(m.detail)], x + 34, top + 286, cw - 68, ch - 316, 22, { color: 'textSecondary', animate: false })
    shape(c, 'primary', x + 20, top + ch - 14, cw - 40, 6, { gradient: { from: i % 2 ? k(c).accent : k(c).primary, to: c.bodyBg, angle: 90 }, radius: 3, decorative: true })
  })
}
const tilesFits = (c: Ctx, s: C<'metrics'>) => {
  if (!wide(c)) return false
  const n = s.metrics.length, cw = (inner(c) - 28 * (n - 1)) / n
  const ch = c.bottom - (c.M + 176)
  return s.metrics.every((m) => textNeed(c, 'heading', [para(m.label)], cw - 96, 26) <= 110 && (!m.detail || textNeed(c, 'body', [para(m.detail)], cw - 68, 22) <= ch - 316))
}

/** The north-star metric: a four-point star of light beside the figure; what it means in panels on the right. */
const STAR4: [number, number][] = [[0.5, 0], [0.6, 0.4], [1, 0.5], [0.6, 0.6], [0.5, 1], [0.4, 0.6], [0, 0.5], [0.4, 0.4]]
function bigNumberNorth(c: Ctx, s: C<'big-number'>) {
  const y1 = s.title ? header(c, s.title) : c.M
  const room = c.bottom - y1
  const lw = Math.round(inner(c) * 0.54)
  const S = Math.round(Math.min(room * 0.28, 180))
  const vh0 = Math.min(240, room - S - 150)
  const y = y1 + Math.max(0, Math.round((room - S - 46 - vh0 - textNeed(c, 'heading', [para(s.label)], lw, 32)) * 0.4))
  shape(c, mix(k(c).primary, c.bodyBg, 0.45), c.M, y, S, S, { shape: 'polygon', points: STAR4, decorative: true })
  shape(c, k(c).accent, c.M + S * 0.36, y + S * 0.36, S * 0.28, S * 0.28, { shape: 'polygon', points: STAR4, decorative: true })
  ringAt(c, c.M + S / 2, y + S / 2, S * 0.62, k(c).primary, 2, 0.35)
  seg(c, c.M + S + 40, y + S / 2, c.M + lw, y + S / 2, mix(k(c).primary, c.bodyBg, 0.6), 2, 1)
  const vh = vh0
  text(c, 'metric', [para(s.value)], c.M, y + S + 16, lw, vh, 200, { color: strong(c), valign: 'middle', min: 60 })
  text(c, 'heading', [para(s.label)], c.M, y + S + 30 + vh, lw, c.bottom - (y + S + 30 + vh), 32, { animate: 'body' })
  const x = c.M + lw + 60, w = c.W - c.M - x
  const n = s.context.length
  if (!n) return
  const g = 20, rh = Math.min(200, (room - g * (n - 1)) / n)
  const top = y1 + (room - (rh * n + g * (n - 1))) / 2
  s.context.forEach((t, i) => {
    const ry = top + i * (rh + g)
    panel(c, x, ry, w, rh)
    shape(c, i ? k(c).accent : k(c).primary, x, ry + 20, 6, rh - 40, { radius: 3, animate: false })
    text(c, 'body', [para(t)], x + 40, ry + 10, w - 70, rh - 20, 24, { valign: 'middle', animate: 'body' })
  })
}

/** From visit to habit: one bar per stage (as wide as its share of the first), the figure on the bar, the conversion between stages in a chip. */
function funnelAarrr(c: Ctx, s: C<'funnel'>) {
  const y = header(c, s.title)
  const n = s.stages.length
  const room = c.bottom - y
  const rh = room / n
  const lw = Math.round(inner(c) * 0.28)
  const bx = c.M + lw + 30, bwMax = c.W - c.M - bx - 170
  const vals = s.stages.map((st) => (st.value ? num(st.value) : NaN))
  const ok = vals.every((v) => Number.isFinite(v) && v > 0)
  s.stages.forEach((st, i) => {
    const ry = y + i * rh
    const bh = Math.min(96, rh * 0.62)
    const frac = ok ? Math.max(0.12, vals[i]! / vals[0]!) : 1 - (i * 0.72) / Math.max(1, n - 1)
    const bw = Math.max(140, bwMax * frac)
    text(c, 'heading', [para(st.label)], c.M, ry + 4, lw, st.detail ? rh * 0.44 : rh - 8, 26, { valign: st.detail ? 'bottom' : 'middle', animate: 'body' })
    if (st.detail) text(c, 'caption', [para(st.detail)], c.M, ry + rh * 0.44 + 8, lw, rh * 0.56 - 12, 20, { color: 'textSecondary', animate: false })
    const f = heat(c, 1 - i / Math.max(1, n))
    shape(c, f, bx, ry + (rh - bh) / 2, bw, bh, { radius: 10, animate: 'card' })
    shape(c, k(c).primary, bx, ry + (rh - bh) / 2, 8, bh, { radius: 4, animate: false })
    if (st.value) text(c, 'metric', [para(st.value)], bx + 26, ry + (rh - bh) / 2, Math.max(110, bw - 40), bh, 48, { color: inkOn(c, f), valign: 'middle', min: 26 })
    if (ok && i > 0) {
      const pct = Math.round((vals[i]! / vals[i - 1]!) * 100)
      const chip = lift(c, 0.12)
      shape(c, chip, c.W - c.M - 150, ry - 26, 150, 52, { radius: 26, animate: false })
      text(c, 'caption', [para(`↓ ${pct}%`)], c.W - c.M - 150, ry - 26, 150, 52, 20, { color: strong2(c), align: 'center', valign: 'middle', weight: 700, animate: false })
    }
  })
}
const aarrrFits = (c: Ctx, s: C<'funnel'>) => {
  if (!wide(c)) return false
  const rh = (c.bottom - (c.M + 176)) / s.stages.length
  const lw = Math.round(inner(c) * 0.28)
  return s.stages.every((st) => textNeed(c, 'heading', [para(st.label)], lw, 26) <= (st.detail ? rh * 0.44 : rh) - 8 && (!st.detail || textNeed(c, 'caption', [para(st.detail)], lw, 20) <= rh * 0.56 - 12))
}

/** A cohort table as a heat map: every figure's cell coloured by its size; under it the scale from the smallest to the largest figure. */
function tableCohort(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const legend = 70
  const cells: { row: number; column: number; v: number }[] = []
  s.rows.forEach((r, row) => r.forEach((cell, column) => { const v = num(cell); if (column > 0 && Number.isFinite(v) && /\d/.test(cell)) cells.push({ row, column, v }) }))
  const lo = Math.min(...cells.map((x) => x.v)), hi = Math.max(...cells.map((x) => x.v))
  const head = solid(mix(k(c).primary, c.bodyBg, 0.5))
  const highlights = cells.length >= 2 && hi > lo ? cells.map((x) => ({ row: x.row, column: x.column, fill: heat(c, (x.v - lo) / (hi - lo)) })) : []
  const z = tbl(c, s, c.M, y, inner(c), c.bottom - y - legend, { headerFill: head, headerColor: inkOn(c, head), rowFill: lift(c, 0.04), altRowFill: lift(c, 0.04), textColor: k(c).textPrimary, borderColor: c.bodyBg, highlights })
  if (!highlights.length) return
  const ly = y + z.h + 28, lw = 420, lx = c.W - c.M - lw - 140
  text(c, 'caption', [para(fmt(lo))], lx - 150, ly - 8, 136, 40, 20, { color: 'textSecondary', align: 'right', valign: 'middle', animate: false })
  for (let i = 0; i < 6; i++) shape(c, heat(c, i / 5), lx + i * (lw / 6), ly, lw / 6 - 4, 24, { radius: 4, decorative: true })
  text(c, 'caption', [para(fmt(hi))], lx + lw + 14, ly - 8, 136, 40, 20, { color: 'textSecondary', valign: 'middle', animate: false })
}

/** The chart in a dashboard panel with its three readings as tiles above it; the takeaway in a footer strip. */
function chartPanel(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  const { items } = readings(s)
  const th = 130, g = 24
  const tw = (inner(c) - g * 2) / 3
  items.slice(0, 3).forEach((r, i) => {
    const x = c.M + i * (tw + g)
    panel(c, x, y, tw, th)
    shape(c, r.delta ? k(c).accent : k(c).primary, x, y + 24, 6, th - 48, { radius: 3, animate: false })
    kick(c, r.label, x + 32, y + 18, tw * 0.5 - 40, k(c).textSecondary)
    text(c, 'metric', [para(r.value)], x + tw * 0.45, y + 10, tw * 0.55 - 30, th - 20, 64, { color: r.delta ? strong2(c) : strong(c), align: 'right', valign: 'middle', min: 32 })
  })
  const py = y + th + 22, foot = 110
  const ph = c.bottom - py - foot - 16
  panel(c, c.M, py, inner(c), ph, 0.04)
  chartEl(c, s, c.M + 30, py + 20, inner(c) - 60, ph - 40)
  const fy = c.bottom - foot
  const f = mix(k(c).primary, c.bodyBg, 0.84)
  shape(c, f, c.M, fy, inner(c), foot, { radius: 14, animate: 'card' })
  text(c, 'body', [para(s.takeaway)], c.M + 36, fy + 6, inner(c) - 72, foot - 12, 24, { color: inkOn(c, f), valign: 'middle', animate: 'body' })
}

/** Impact and confidence as a plot: the axes cross in the middle with ticks; each quadrant's name in a chip, its points below. */
function matrixPlot(c: Ctx, s: C<'matrix'>) {
  const y = header(c, s.title)
  const room = c.bottom - y
  const cx = c.W / 2, cy = y + room / 2
  const ax = mix(k(c).textSecondary, c.bodyBg, 0.4)
  shape(c, ax, c.M, cy - 1, inner(c), 3, { decorative: true })
  shape(c, ax, cx - 1, y, 3, room, { decorative: true })
  for (let x = c.M; x <= c.W - c.M; x += 96) shape(c, ax, x, cy - 8, 2, 16, { decorative: true })
  for (let yy = y; yy <= c.bottom; yy += 72) shape(c, ax, cx - 8, yy, 16, 2, { decorative: true })
  const qw = inner(c) / 2 - 70, qh = room / 2 - 84
  s.quadrants.forEach((q, i) => {
    const x = i % 2 === 0 ? c.M : cx + 50
    const qy = i < 2 ? y + 50 : cy + 30
    const f = i === 0 ? solid(k(c).primary) : i === 3 ? lift(c, 0.12) : mix(k(c).primary, c.bodyBg, 0.72)
    const hw = Math.min(qw, textNeed(c, 'heading', [para(q.heading)], qw, 26) > 52 ? qw : q.heading.length * 20 + 100)
    shape(c, f, x, qy, hw, 60, { radius: 30, animate: 'card' })
    text(c, 'heading', [para(q.heading)], x + 28, qy, hw - 56, 60, 26, { color: onBg(c, f), valign: 'middle', animate: false })
    text(c, 'body', q.bullets.map((b) => para(b, 'bullet')), x + 8, qy + 80, qw - 8, qh - 50, 24, { byParagraph: true, color: 'textSecondary' })
  })
  if (s.xLabel) kick(c, s.xLabel, c.W - c.M - 420, cy + 14, 420, strong(c), 'right')
  if (s.yLabel) kick(c, s.yLabel, cx + 16, y - 4, 420, strong(c))
}
const plotFits = (c: Ctx, s: C<'matrix'>) => {
  if (!wide(c)) return false
  const room = c.bottom - (c.M + 176)
  const qw = inner(c) / 2 - 70, qh = room / 2 - 84
  return s.quadrants.every((q) => textNeed(c, 'heading', [para(q.heading)], qw - 56, 26) <= 60 && bulletsNeed(c, q.bullets, qw - 8, 24) <= qh - 50)
}

/** The experiment loop: the steps as tiles in a row joined by arrows, and a return line under them back to the first step. */
function stepsLoop(c: Ctx, s: C<'process'>) {
  const y0 = header(c, s.title)
  const n = s.steps.length
  const g = 60, cw = (inner(c) - g * (n - 1)) / n
  const loopH = 90
  const need = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 56, n >= 5 ? 22 : 24)))
  const th = Math.min(c.bottom - y0 - loopH, Math.max(340, 236 + need + 50))
  const y = y0 + Math.round((c.bottom - y0 - loopH - th) * 0.35)
  const lc = mix(k(c).primary, c.bodyBg, 0.3)
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + g)
    panel(c, x, y, cw, th)
    const D = 64
    const f = i === 0 ? solid(k(c).primary) : lift(c, 0.16)
    shape(c, f, x + 28, y + 28, D, D, { shape: 'ellipse', animate: false })
    text(c, 'caption', [para(String(i + 1))], x + 28, y + 28, D, D, 22, { color: onBg(c, f), align: 'center', valign: 'middle', weight: 700, animate: false })
    text(c, 'heading', [para(st.label)], x + 28, y + 110, cw - 56, 96, 30, { animate: 'body' })
    text(c, 'body', [para(st.detail)], x + 28, y + 214, cw - 56, th - 236, n >= 5 ? 22 : 24, { color: 'textSecondary', animate: false })
    if (i < n - 1) {
      shape(c, lc, x + cw + 8, y + th / 2 - 2, g - 26, 4, { decorative: true })
      shape(c, lc, x + cw + g - 22, y + th / 2 - 12, 16, 24, { shape: 'polygon', points: [[0, 0], [1, 0.5], [0, 1]], decorative: true })
    }
  })
  const first = c.M + cw / 2, last = c.M + (n - 1) * (cw + g) + cw / 2
  const ly = y + th + loopH / 2
  shape(c, k(c).accent, last - 2, y + th, 4, ly - y - th, { decorative: true })
  shape(c, k(c).accent, first, ly - 2, last - first, 4, { decorative: true })
  shape(c, k(c).accent, first - 2, y + th + 18, 4, ly - y - th - 18, { decorative: true })
  shape(c, k(c).accent, first - 13, y + th + 2, 26, 20, { shape: 'triangle', decorative: true })
}
const loopFits = (c: Ctx, s: C<'process'>) => {
  if (!wide(c)) return false
  const n = s.steps.length, cw = (inner(c) - 60 * (n - 1)) / n
  const th = c.bottom - (c.M + 176) - 90
  return s.steps.every((st) => textNeed(c, 'heading', [para(st.label)], cw - 56, 30) <= 96 && textNeed(c, 'body', [para(st.detail)], cw - 56, n >= 5 ? 22 : 24) <= th - 236)
}

/** The picture in a dashboard panel (a header bar with a status line); the findings on the right as numbered insight rows. */
function splitScreen(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(inner(c) * 0.5)
  const py = c.M, ph = c.bottom - c.M
  panel(c, c.M, py, pw, ph)
  dotAt(c, c.M + 36, py + 34, 8, k(c).primary)
  dotAt(c, c.M + 62, py + 34, 8, k(c).accent)
  shape(c, 'primary', c.M + 90, py + 32, pw * 0.4, 4, { gradient: { from: k(c).primary, to: c.bodyBg, angle: 90 }, decorative: true })
  contentImage(c, s, c.M + 20, py + 68, pw - 40, ph - 88, 10)
  const x = c.M + pw + 80, w = c.W - c.M - x
  const y = header(c, s.title, { x, width: w, size: 56 })
  const n = s.bullets.length
  const g = 16
  const rh = Math.min(170, (c.bottom - y - g * (n - 1)) / n)
  s.bullets.forEach((b, i) => {
    const ry = y + i * (rh + g)
    panel(c, x, ry, w, rh, 0.05)
    const f = i === 0 ? solid(k(c).primary) : lift(c, 0.16)
    shape(c, f, x + 22, ry + rh / 2 - 26, 52, 52, { radius: 10, animate: false })
    text(c, 'caption', [para(n2(i))], x + 22, ry + rh / 2 - 26, 52, 52, 20, { color: onBg(c, f), align: 'center', valign: 'middle', weight: 700, animate: false })
    text(c, 'body', [para(b)], x + 100, ry + 6, w - 124, rh - 12, 22, { valign: 'middle', animate: 'body' })
  })
}

// ── registry ─────────────────────────────────────────────────────────────────

export const PRODUCT: R5Set = {
  variants: {
    chart: { 'kn-beam': { draw: chartSpot, ...W }, 'sl-terminal': { draw: chartTerminal, ...W }, 'nn-pinned': { draw: chartPinned, ...W }, 'ft-callout': { draw: chartCallout, ...W }, 'cr-panel': { draw: chartPanel, ...W } },
    table: { 'kn-specs': { draw: tableSpecs, ...W }, 'sl-issues': { draw: tableIssues, ...W }, 'nn-backlog': { draw: tableBacklog, ...W }, 'ft-features': { draw: tableFeatures, ...W }, 'cr-cohort': { draw: tableCohort, ...W } },
    'big-number': { 'kn-spot': { draw: bigNumberSpot, own: true, ...W }, 'cr-north': { draw: bigNumberNorth, own: true, ...W } },
    pricing: { 'kn-plans': { draw: pricingPedestal, fits: pedestalFits }, 'ft-plans': { draw: pricingTour, fits: tourPriceFits } },
    metrics: { 'sl-diffstat': { draw: metricsDiffstat, fits: diffstatFits }, 'nn-outcomes': { draw: metricsOutcomes, fits: outcomesFits }, 'cr-tiles': { draw: metricsTiles, fits: tilesFits } },
    funnel: { 'cr-aarrr': { draw: funnelAarrr, fits: aarrrFits } },
    process: { 'kn-how': { draw: stepsHow, fits: howFits }, 'ft-phones': { draw: stepsPhones, fits: phonesFits }, 'cr-loop': { draw: stepsLoop, fits: loopFits } },
    timeline: { 'kn-dates': { draw: timelineDates, fits: datesFits }, 'sl-log': { draw: timelineLog, fits: logFits } },
    comparison: { 'kn-then': { draw: comparisonThen, fits: thenFits }, 'sl-diff': { draw: comparisonDiff, fits: diffFits }, 'ft-versus': { draw: comparisonTour, fits: tourFits } },
    pillars: { 'sl-tags': { draw: pillarsTags, fits: tagsFits }, 'nn-swim': { draw: pillarsSwim, fits: swimFits }, 'ft-screens': { draw: pillarsScreens, fits: screensFits } },
    roadmap: { 'nn-lanes': { draw: roadmapLanes, fits: lanesFits } },
    matrix: { 'nn-sticky': { draw: matrixSticky, fits: stickyFits }, 'cr-plot': { draw: matrixPlot, fits: plotFits } },
    agenda: { 'cr-nav': { draw: agendaNav, fits: navFits } },
    'split-image-text': { 'kn-reveal': { draw: splitReveal, ...W }, 'sl-window': { draw: splitWindow, ...W }, 'nn-pinboard': { draw: splitPinboard, ...W }, 'ft-hotspots': { draw: splitHotspots, fits: hotspotsFits }, 'cr-screen': { draw: splitScreen, ...W } },
  } as never,
  covers: { 'kn-stage': { draw: coverStage, ...W }, 'sl-release': { draw: coverRelease, ...W }, 'nn-board': { draw: coverBoard, ...W }, 'ft-device': { draw: coverDevice, ...W }, 'cr-heatmap': { draw: coverHeatmap, ...W } },
}
