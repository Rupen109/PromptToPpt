import type { SlideContent } from '@prompttoppt/validation'
import { accentOn, chartEl, contentImage, emphasised, header, hairline, initialsOf, inkOn, inkPanel, inner, k, kick, lineRule, mix, n2, num, onBg, para, picture, shape, solid, strong, strong2, T, tableEl, text, textNeed, tint, withUnit, fmt, hug, type Cover, type Ctx, type R5Set } from './kit'

/**
 * Round 5 (sales): the compositions of this category's three new templates (docs/TEMPLATE_REDESIGN_PLAN.md "Round 5"):
 *  · Quote Pad (qp-): an estimate on linen: paper sheets, ruled lines, a total block, a signature line
 *  · Deal Radar (dr-): the pipeline as a radar: concentric rings, a sweep, blips, crosshairs
 *  · Leaderboard (lb-): the sales-floor scoreboard: podium, ranked rows, hexagon badges
 * All need a wide (16:9) canvas; elsewhere each slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
const wide = (c: Ctx) => c.W >= c.H * 1.6
const W = { fits: wide }
const body = (c: Ctx) => inkOn(c, c.bodyBg)

// ── shared helpers ───────────────────────────────────────────────────────────

/** a thin line between two points (a rotated bar) */
function seg(c: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, th = 3, opacity = 1) {
  const len = Math.hypot(x2 - x1, y2 - y1)
  const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2
  shape(c, color, cx - len / 2, cy - th / 2, len, th, { rotation: (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI, opacity, decorative: true })
}
/** a ring (outline only) */
const ringAt = (c: Ctx, cx: number, cy: number, r: number, color: string, th = 3, opacity = 1) => shape(c, 'none', cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', stroke: color, strokeWidth: th, opacity, decorative: true })
const dotAt = (c: Ctx, cx: number, cy: number, r: number, fill: string) => shape(c, fill, cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', decorative: true })
/** a table sized to the room: the renderer sets a row's height from its text (about 2.3 times the size), so the size is chosen to fill the room, at 30-46 */
const ROW = 2.3
function tbl(c: Ctx, s: C<'table'>, x: number, y: number, w: number, room: number, o: Record<string, unknown>) {
  const rows = s.rows.length + 1
  const cols = s.header.length
  const fontSize = Math.max(26, Math.floor(Math.min(rows <= 5 ? (cols <= 4 ? 52 : 40) : cols <= 3 ? 46 : cols === 4 ? 42 : 36, room / (rows * ROW))))
  const h = Math.round(rows * fontSize * ROW)
  tableEl(c, s, x, y, w, h, { ...o, fontSize } as never)
  return { rh: h / rows, h }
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
const rowsOf = (s: C<'table'>) => s.rows.length + 1

// ═══════════════════════════ QUOTE PAD (light) ═══════════════════════════

/** a sheet of paper: a soft offset shadow, a white face with a hairline edge */
function paper(c: Ctx, x: number, y: number, w: number, h: number) {
  shape(c, k(c).textPrimary, x + 10, y + 12, w, h, { opacity: 0.07, radius: 4, decorative: true })
  return shape(c, k(c).surface, x, y, w, h, { radius: 4, stroke: hairline(c), strokeWidth: 2, animate: 'card' })
}

/** An estimate form: the title on a sheet of paper with a numbered header, ruled lines and a blank signature line; the picture mounted beside it with a round stamp. */
function coverEstimate(c: Ctx, s: Cover) {
  const sx = c.M, sy = Math.round(c.M * 0.8), sw = Math.round(c.W * 0.6), sh = c.H - 2 * sy
  paper(c, sx, sy, sw, sh)
  shape(c, solid(k(c).primary), sx, sy, sw, 20, { animate: false })
  const px = sx + 72, pw = sw - 144
  kick(c, 'No. 0427', px, sy + 66, pw * 0.5, strong(c))
  text(c, 'caption', [para('01 · 02 · 03')], px + pw * 0.5, sy + 70, pw * 0.5, 36, 20, { color: 'textSecondary', align: 'right', animate: false })
  lineRule(c, px, sy + 124, pw)
  const tb = sy + sh * 0.56
  text(c, 'title', [para(s.title)], px, sy + 150, pw, tb - sy - 150, 88, { valign: 'bottom' })
  shape(c, solid(k(c).accent), px, tb + 26, 120, 8, { animate: 'accent' })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], px, tb + 60, pw, 130, 28, { color: 'textSecondary', animate: 'body' })
  const ly = sy + sh - 100
  shape(c, mix(k(c).textPrimary, k(c).surface, 0.45), px, ly, pw * 0.55, 3)
  shape(c, mix(k(c).textPrimary, k(c).surface, 0.45), px + pw * 0.66, ly, pw * 0.34, 3)
  text(c, 'caption', [para('×')], px, ly - 52, 60, 48, 36, { color: strong(c), animate: false })
  const bx = sx + sw + 60, bw = c.W - c.M - bx, by = sy + 40, bh = Math.round(sh * 0.74)
  if (c.photo) {
    shape(c, '#FFFFFF', bx - 16, by - 16, bw + 32, bh + 32, { radius: 4, stroke: hairline(c), strokeWidth: 2, animate: 'card' })
    picture(c, c.photo, bx, by, bw, bh, { radius: 2 })
  } else {
    const f = solid(k(c).accent)
    shape(c, f, bx, by, bw, bh, { radius: 4, animate: 'card' })
    for (let i = 1; i < 6; i++) shape(c, mix(f, '#FFFFFF', 0.2), bx + 40, by + (bh / 6) * i, bw - 80, 3)
  }
  const D = 210, sx2 = bx - 60, sy2 = by + bh - D * 0.55
  const stamp = solid(k(c).primary)
  shape(c, stamp, sx2, sy2, D, D, { shape: 'ellipse', animate: 'card' })
  shape(c, 'none', sx2 + 14, sy2 + 14, D - 28, D - 28, { shape: 'ellipse', stroke: onBg(c, stamp), strokeWidth: 3 })
  text(c, 'metric', [para(initialsOf(s.title))], sx2, sy2, D, D, 76, { color: onBg(c, stamp), align: 'center', valign: 'middle', animate: false, rotation: -10 })
}

/** The chart on a sheet of paper; a ledger on the right: first figure, last figure, change, and the takeaway as the total block. */
function chartSubtotal(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  const sw = Math.round(inner(c) * 0.63), sh = c.bottom - y
  paper(c, c.M, y, sw, sh)
  shape(c, solid(k(c).primary), c.M, y, 14, sh, { animate: false })
  chartEl(c, s, c.M + 46, y + 28, sw - 80, sh - 56)
  const x = c.M + sw + 48, w = c.W - c.M - x
  const lines = readings(s).items
  const rh = 128
  lines.forEach(({ label: lab, value: val, delta }, i) => {
    const ry = y + i * rh
    text(c, 'caption', [para(lab)], x, ry + 8, w, 40, 20, { color: 'textSecondary', animate: false })
    text(c, 'metric', [para(val)], x, ry + 44, w, 76, 60, { color: delta ? strong(c) : body(c), animate: false })
    lineRule(c, x, ry + rh - 4, w)
  })
  const ty = y + lines.length * rh + 20
  const fill = solid(k(c).accent)
  shape(c, fill, x, ty, w, c.bottom - ty, { radius: 4, animate: 'card' })
  kick(c, s.series[0]?.name ?? '', x + 32, ty + 28, w - 64, inkOn(c, fill))
  text(c, 'heading', [para(s.takeaway)], x + 32, ty + 76, w - 64, c.bottom - ty - 104, 28, { color: inkOn(c, fill) })
}

/** An invoice: the table on a sheet, a header row in the brand colour, rules between lines, the last row as the total, a signature line at the foot. */
function tableInvoice(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const pad = 40, sig = 96
  const room = c.bottom - y - 2 * pad - sig
  const fs = Math.max(26, Math.floor(Math.min(rowsOf(s) <= 5 ? 52 : s.header.length <= 3 ? 46 : 42, room / (rowsOf(s) * ROW))))
  const t = rowsOf(s) * fs * ROW
  const sheetH = t + 2 * pad + sig
  paper(c, c.M, y, inner(c), sheetH)
  const head = solid(k(c).primary)
  const total = tint(c, k(c).accent, 0.82)
  const o = tbl(c, s, c.M + pad, y + pad, inner(c) - 2 * pad, t, { headerFill: head, headerColor: inkOn(c, head), rowFill: 'none', altRowFill: 'none', textColor: inkOn(c, k(c).surface), borderColor: hairline(c), highlights: s.header.map((_, col) => ({ row: s.rows.length - 1, column: col, fill: total })) })
  const ly = y + pad + o.h + sig * 0.6
  shape(c, mix(k(c).textPrimary, k(c).surface, 0.45), c.M + inner(c) * 0.58, ly, inner(c) * 0.36 - pad, 3)
  text(c, 'caption', [para('×')], c.M + inner(c) * 0.58, ly - 50, 60, 46, 36, { color: strong(c), animate: false })
}

const pricingGeo = (c: Ctx) => { const nameW = inner(c) * 0.2, priceW = 330, featX = c.M + 130 + nameW + 24; return { nameW, priceW, featX, featW: c.W - c.M - featX - priceW - 60 } }
/** only when every plan's features fit on its line (otherwise the usual pricing slide) */
const pricingFits = (c: Ctx, s: C<'pricing'>) => {
  if (!wide(c)) return false
  const room = c.bottom - (c.M + 200) - (s.note ? 96 : 0) - 20
  const need = Math.max(...s.tiers.map((t) => textNeed(c, 'body', [para(t.features.join('  ·  '))], pricingGeo(c).featW, 24)))
  return need + 12 <= Math.min(220, room / s.tiers.length)
}
/** Pricing as an itemised estimate: one line per plan on a sheet, the price at the right, the recommended plan on a tinted line. */
function pricingItemised(c: Ctx, s: C<'pricing'>) {
  const y = header(c, s.title)
  const n = s.tiers.length
  const noteH = s.note ? 96 : 0
  const rh = Math.min(220, (c.bottom - y - noteH - 20) / n)
  const sheetH = rh * n + 20
  paper(c, c.M, y, inner(c), sheetH)
  const { nameW, featX, priceW, featW } = pricingGeo(c)
  s.tiers.forEach((t, i) => {
    const ry = y + 10 + i * rh
    if (t.featured) {
      shape(c, tint(c, k(c).accent, 0.86), c.M + 4, ry, inner(c) - 8, rh, { animate: false })
      shape(c, solid(k(c).accent), c.M + 4, ry, 14, rh, { animate: false })
    } else if (i) lineRule(c, c.M + 40, ry, inner(c) - 80)
    text(c, 'caption', [para(n2(i))], c.M + 44, ry, 70, rh, 24, { color: strong(c), valign: 'middle', animate: false })
    text(c, 'heading', [para(t.name)], c.M + 130, ry, nameW, rh, 34, { valign: 'middle' })
    text(c, 'body', [para(t.features.join('  ·  '))], featX, ry + 6, featW, rh - 12, 22, { color: 'textSecondary', valign: 'middle', animate: false })
    const pr = t.period ? rh * 0.62 : rh
    text(c, 'metric', [para(t.price)], c.W - c.M - priceW - 40, ry + 6, priceW, pr - 6, 60, { align: 'right', valign: t.period ? 'bottom' : 'middle', color: t.featured ? strong(c) : body(c), animate: false })
    if (t.period) text(c, 'caption', [para(t.period)], c.W - c.M - priceW - 40, ry + pr, priceW, rh - pr - 6, 20, { color: 'textSecondary', align: 'right', animate: false })
  })
  if (s.note) text(c, 'body', [para(s.note)], c.M, y + sheetH + 24, inner(c), noteH - 24, 22, { color: 'textSecondary', animate: 'body' })
}

/** Steps as the lines of an estimate: double rule on top, a numbered tab, the item, the explanation, a closing rule. */
function stepsLines(c: Ctx, s: C<'process'> | C<'timeline'>) {
  const y = header(c, s.title)
  const n = s.steps.length
  const rh = Math.min(190, (c.bottom - y - 30) / n)
  shape(c, solid(k(c).primary), c.M, y, inner(c), 6, { animate: 'accent' })
  shape(c, hairline(c), c.M, y + 12, inner(c), 2)
  const lx = c.M + 130, lw = inner(c) * 0.3, dx = lx + lw + 40
  s.steps.forEach((st, i) => {
    const ry = y + 24 + i * rh
    const fill = solid(i % 2 ? k(c).accent : k(c).primary)
    const D = Math.min(84, rh - 24)
    shape(c, fill, c.M + 16, ry + (rh - D) / 2, D, D, { radius: 6, animate: 'card' })
    text(c, 'metric', [para(n2(i))], c.M + 16, ry + (rh - D) / 2, D, D, 36, { color: onBg(c, fill), align: 'center', valign: 'middle', animate: false })
    text(c, 'heading', [para(st.label)], lx, ry, lw, rh, 32, { valign: 'middle' })
    text(c, 'body', [para(st.detail)], dx, ry, c.W - c.M - dx - 10, rh, 26, { color: 'textSecondary', valign: 'middle', animate: false })
    if (i < n - 1) lineRule(c, c.M, ry + rh, inner(c))
  })
  shape(c, solid(k(c).accent), c.M, y + 24 + n * rh + 4, inner(c), 6, { animate: false })
}

/** Two options as two sheets of paper side by side; the second carries a pennant and a tinted face: the one we recommend. */
function comparisonOptions(c: Ctx, s: C<'comparison'>) {
  const y = header(c, s.title)
  const g = 56, w = (inner(c) - g) / 2, room = c.bottom - y
  const need = Math.max(...[s.left, s.right].map((sd) => textNeed(c, 'body', sd.bullets.map((b) => para(b, 'bullet')), w - 100, 28)))
  const { h, lift } = hug(room, 230 + need)
  ;[s.left, s.right].forEach((sd, i) => {
    const x = c.M + i * (w + g), sy = y + lift
    const face = i ? tint(c, k(c).accent, 0.92) : k(c).surface
    shape(c, k(c).textPrimary, x + 10, sy + 12, w, h, { opacity: 0.07, radius: 4, decorative: true })
    shape(c, face, x, sy, w, h, { radius: 4, stroke: i ? k(c).accent : hairline(c), strokeWidth: i ? 4 : 2, animate: 'card' })
    shape(c, solid(i ? k(c).accent : k(c).primary), x, sy, w, 16, { animate: false })
    text(c, 'heading', [para(sd.heading)], x + 48, sy + 50, w - 200, 90, 36, { valign: 'middle' })
    lineRule(c, x + 48, sy + 156, w - 96)
    text(c, 'body', sd.bullets.map((b) => para(b, 'bullet')), x + 48, sy + 184, w - 96, h - 214, 28, { byParagraph: true, color: inkOn(c, face) })
    if (i) shape(c, solid(k(c).primary), x + w - 130, sy - 14, 74, 112, { shape: 'polygon', points: [[0, 0], [1, 0], [1, 1], [0.5, 0.78], [0, 1]], animate: 'card' })
  })
}

/** The picture mounted on a card with a hanging tag; the points as ruled lines with numbers. */
function splitSwatch(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(inner(c) * 0.42)
  const ph = c.bottom - c.M * 1.2 - 40
  const px = c.M, py = Math.round(c.M * 0.8)
  shape(c, k(c).textPrimary, px + 12, py + 14, pw, ph, { opacity: 0.08, radius: 4, decorative: true })
  shape(c, '#FFFFFF', px, py, pw, ph, { radius: 4, stroke: hairline(c), strokeWidth: 2, animate: 'card' })
  contentImage(c, s, px + 28, py + 28, pw - 56, ph - 56, 2)
  const tag = solid(k(c).primary)
  shape(c, tag, px + pw - 120, py - 24, 190, 76, { radius: 8, rotation: 8, animate: 'card' })
  shape(c, c.bodyBg, px + pw - 108, py - 2, 22, 22, { shape: 'ellipse', rotation: 8 })
  const x = px + pw + 80, w = c.W - c.M - x
  const y = header(c, s.title, { x, width: w, size: 60 })
  const n = s.bullets.length
  const rh = Math.min(150, (c.bottom - y) / n)
  s.bullets.forEach((b, i) => {
    const ry = y + i * rh
    lineRule(c, x, ry, w)
    text(c, 'caption', [para(n2(i))], x, ry, 80, rh, 24, { color: strong(c), valign: 'middle', animate: false })
    text(c, 'body', [para(b)], x + 90, ry + 6, w - 90, rh - 12, 24, { valign: 'middle', animate: 'body' })
  })
  lineRule(c, x, y + n * rh, w)
}

// ═══════════════════════════ DEAL RADAR (dark) ═══════════════════════════

const ringC = (c: Ctx) => mix(k(c).primary, c.bodyBg, 0.35)
/** a slice of radar sweep: a wedge fading from the centre */
function sweep(c: Ctx, cx: number, cy: number, r: number, from: number, to: number, opacity = 0.5) {
  const pts: [number, number][] = [[0.5, 0.5]]
  for (let i = 0; i <= 8; i++) { const a = ((from + ((to - from) * i) / 8) * Math.PI) / 180; pts.push([0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)]) }
  shape(c, 'primary', cx - r, cy - r, 2 * r, 2 * r, { shape: 'polygon', points: pts, gradient: { from: k(c).primary, to: c.bodyBg, angle: 90 }, opacity, decorative: true })
}
/** four small corner brackets round a box */
function brackets(c: Ctx, x: number, y: number, w: number, h: number, color: string, len = 34, th = 5) {
  for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]] as const) {
    shape(c, color, dx > 0 ? cx : cx - len, dy > 0 ? cy : cy - th, len, th, { decorative: true })
    shape(c, color, dx > 0 ? cx : cx - th, dy > 0 ? cy : cy - len, th, len, { decorative: true })
  }
}

/** The pipeline as a radar: concentric rings, a sweep and amber blips on the right, the picture in the middle ring; the title on the left. */
function coverRadar(c: Ctx, s: Cover) {
  const cx = c.W * 0.73, cy = c.H * 0.5
  const R = c.H * 0.58
  for (const [i, r] of [R, R * 0.76, R * 0.52, R * 0.3].entries()) ringAt(c, cx, cy, r, k(c).primary, 3, 0.55 - i * 0.08)
  seg(c, cx - R, cy, cx + R, cy, ringC(c), 2, 0.7)
  seg(c, cx, cy - R, cx, cy + R, ringC(c), 2, 0.7)
  sweep(c, cx, cy, R * 0.95, -78, -18, 0.55)
  const D = R * 0.5
  if (c.photo) picture(c, c.photo, cx - D / 2, cy - D / 2, D, D, { clip: 'circle' })
  else shape(c, solid(k(c).primary), cx - D / 2, cy - D / 2, D, D, { shape: 'ellipse', animate: 'card' })
  ringAt(c, cx, cy, D / 2 + 10, k(c).accent, 4, 0.9)
  for (const [a, rr] of [[-48, 0.76], [20, 0.52], [150, 0.76], [-130, 0.52], [78, 1.0]] as const) {
    const bx = cx + R * rr * Math.cos((a * Math.PI) / 180), by = cy + R * rr * Math.sin((a * Math.PI) / 180)
    ringAt(c, bx, by, 24, k(c).accent, 3, 0.45)
    dotAt(c, bx, by, 11, k(c).accent)
  }
  const tw = c.W * 0.4
  const bar = c.H * 0.58
  text(c, 'title', [emphasised(s.title, strong(c))], c.M, c.H * 0.14, tw, bar - 30 - c.H * 0.14, 84, { valign: 'bottom' })
  shape(c, k(c).accent, c.M, bar, 90, 8, { animate: 'accent' })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, bar + 34, tw, 150, 26, { color: 'textSecondary', animate: 'body' })
}

/** The chart in a frame with corner brackets; on the right a dial with the latest figure, the change in amber and the takeaway under it. */
function chartSweep(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  const fw = Math.round(inner(c) * 0.64), fh = c.bottom - y
  shape(c, mix(c.bodyBg, '#FFFFFF', 0.05), c.M, y, fw, fh, { radius: 6, stroke: mix(k(c).primary, c.bodyBg, 0.55), strokeWidth: 2, animate: 'card' })
  brackets(c, c.M - 8, y - 8, fw + 16, fh + 16, k(c).accent)
  chartEl(c, s, c.M + 30, y + 26, fw - 60, fh - 52)
  const x = c.M + fw + 56, w = c.W - c.M - x
  const { items, dial } = readings(s)
  const D = Math.min(w, 300, fh * 0.42)
  const dx = x + (w - D) / 2
  ringAt(c, dx + D / 2, y + D / 2, D / 2, k(c).primary, 10, 1)
  ringAt(c, dx + D / 2, y + D / 2, D / 2 - 26, k(c).primary, 2, 0.4)
  if (items[dial]) text(c, 'metric', [para(items[dial]!.value)], dx + 28, y + D / 2 - 50, D - 56, 100, 64, { align: 'center', valign: 'middle', animate: false })
  kick(c, items[dial]?.label ?? '', x, y + D + 20, w, strong(c), 'center')
  let ty = y + D + 70
  const d = items.find((r) => r.delta)
  if (d) {
    text(c, 'metric', [para(d.value)], x, ty, w, 70, 52, { color: strong2(c), align: 'center', animate: false })
    kick(c, d.label, x, ty + 70, w, k(c).textSecondary, 'center')
    ty += 124
  }
  text(c, 'body', [para(s.takeaway)], x, ty, w, c.bottom - ty, 22, { color: 'textSecondary', align: 'center', animate: 'body' })
}

/** A bordered grid in blue lines on the dark page, the largest figure of each column lit in amber, brackets at the corners. */
function tableGrid(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const head = solid(mix(k(c).primary, c.bodyBg, 0.45))
  const rowF = mix(c.bodyBg, '#FFFFFF', 0.04), alt = mix(c.bodyBg, '#FFFFFF', 0.09)
  const o = tbl(c, s, c.M, y, inner(c), c.bottom - y - 10, { headerFill: head, headerColor: inkOn(c, head), rowFill: rowF, altRowFill: alt, textColor: inkOn(c, alt), borderColor: mix(k(c).primary, c.bodyBg, 0.5), highlights: maxHi(s, mix(k(c).accent, c.bodyBg, 0.62)) })
  brackets(c, c.M - 10, y - 10, inner(c) + 20, o.h + 20, k(c).accent)
}
const maxHi = (s: C<'table'>, fill: string) => {
  const out: { row: number; column: number; fill: string }[] = []
  for (let col = 1; col < s.header.length; col++) {
    const vals = s.rows.map((r) => (/^[-+$€£]?\d[\d,.]*\s?[%KMBkx]?$/.test((r[col] ?? '').trim()) ? num(r[col] ?? '') : NaN))
    if (vals.filter(Number.isFinite).length < 2 || s.rows.every((r) => /^(19|20)\d\d$/.test((r[col] ?? '').trim()))) continue
    const best = vals.reduce((bi, v, i) => (Number.isFinite(v) && (bi < 0 || v > vals[bi]!) ? i : bi), -1)
    if (best >= 0) out.push({ row: best, column: col, fill })
  }
  return out
}

/** The stages as concentric rings (the first stage the outer one); a blip on each ring is joined to its figure and note on the right. */
function funnelRings(c: Ctx, s: C<'funnel'>) {
  const y = header(c, s.title)
  const n = s.stages.length
  const room = c.bottom - y
  const R = Math.min(room / 2, inner(c) * 0.27)
  const cx = c.M + R + 90, cy = y + room / 2
  const radii = s.stages.map((_, i) => R * (1 - (i * 0.78) / n))
  radii.forEach((r, i) => {
    shape(c, mix(k(c).primary, c.bodyBg, 0.9 - (0.5 * i) / n), cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', stroke: k(c).primary, strokeWidth: 3, animate: 'card' })
  })
  seg(c, cx - R, cy, cx + R, cy, ringC(c), 2, 0.6)
  seg(c, cx, cy - R, cx, cy + R, ringC(c), 2, 0.6)
  const lx = cx + R + 120, lw = c.W - c.M - lx
  const rh = Math.min(200, room / n)
  const top = cy - (rh * n) / 2
  s.stages.forEach((st, i) => {
    const ry = top + i * rh
    const a = ((-58 + (i * 116) / Math.max(1, n - 1)) * Math.PI) / 180
    const bx = cx + radii[i]! * Math.cos(a), by = cy + radii[i]! * Math.sin(a)
    seg(c, bx, by, lx - 24, ry + rh / 2, mix(k(c).accent, c.bodyBg, 0.35), 3, 0.9)
    ringAt(c, bx, by, 18, k(c).accent, 3, 0.5)
    dotAt(c, bx, by, 9, k(c).accent)
    dotAt(c, lx - 24, ry + rh / 2, 7, k(c).accent)
    if (st.value) text(c, 'metric', [para(st.value)], lx, ry + 6, 220, rh * 0.5, 52, { color: strong(c), valign: 'bottom', animate: false })
    text(c, 'heading', [para(st.label)], lx + (st.value ? 230 : 0), ry + 6, lw - (st.value ? 230 : 0), rh * 0.5, 28, { valign: 'bottom', animate: 'body' })
    if (st.detail) text(c, 'caption', [para(st.detail)], lx, ry + rh * 0.52, lw, rh * 0.46, 20, { color: 'textSecondary', animate: false })
  })
}

const matrixFits = (c: Ctx, s: C<'matrix'>) => {
  if (!wide(c)) return false
  const room = c.bottom - (c.M + 200)
  const qw = inner(c) / 2 - 110, qh = room / 2 - 60
  return s.quadrants.every((q) => textNeed(c, 'body', q.bullets.map((b) => para(b, 'bullet')), qw - 62, 22) <= qh - 54)
}
/** A crosshair over the slide: rings from the centre, the four quadrants in the corners, each with an amber blip and number. */
function matrixScope(c: Ctx, s: C<'matrix'>) {
  const y = header(c, s.title)
  const room = c.bottom - y
  const cx = c.W / 2, cy = y + room / 2
  seg(c, c.M, cy, c.W - c.M, cy, ringC(c), 3, 0.8)
  seg(c, cx, y, cx, c.bottom, ringC(c), 3, 0.8)
  ringAt(c, cx, cy, room * 0.22, k(c).primary, 2, 0.35)
  ringAt(c, cx, cy, room * 0.4, k(c).primary, 2, 0.22)
  dotAt(c, cx, cy, 9, k(c).accent)
  const qw = inner(c) / 2 - 110, qh = room / 2 - 60
  s.quadrants.forEach((q, i) => {
    const left = i % 2 === 0, top = i < 2
    const x = left ? c.M + 10 : cx + 90
    const qy = top ? y + 44 : cy + 40
    dotAt(c, x + 22, qy + 28, 22, k(c).accent)
    text(c, 'caption', [para(String(i + 1))], x, qy + 6, 44, 44, 22, { color: onBg(c, k(c).accent), align: 'center', valign: 'middle', animate: false })
    text(c, 'heading', [para(q.heading)], x + 62, qy, qw - 62, 50, 28, { valign: 'middle', color: strong(c) })
    text(c, 'body', q.bullets.map((b) => para(b, 'bullet')), x + 62, qy + 54, qw - 62, qh - 54, 22, { byParagraph: true, animate: 'body' })
  })
  if (s.xLabel) kick(c, s.xLabel, c.W - c.M - 300, cy - 44, 300, strong2(c), 'right')
  if (s.yLabel) kick(c, s.yLabel, cx + 16, y - 14, 300, strong2(c))
}

/** A baseline with a ruler of ticks; an amber ping for every step, the words alternating above and below. */
function stepsPing(c: Ctx, s: C<'process'> | C<'timeline'>) {
  const y = header(c, s.title)
  const n = s.steps.length
  const room = c.bottom - y
  const ly = y + room / 2
  const cw = inner(c) / n
  shape(c, k(c).primary, c.M, ly - 2, inner(c), 4, { animate: 'accent' })
  for (let x = c.M; x <= c.W - c.M; x += 30) shape(c, ringC(c), x, ly + 10, 2, x % 150 === c.M % 150 ? 22 : 12, { decorative: true })
  const tw = Math.min(cw * 1.7, 480)
  s.steps.forEach((st, i) => {
    const cx = c.M + cw * (i + 0.5)
    const up = i % 2 === 0
    ringAt(c, cx, ly, 26, k(c).accent, 3, 0.5)
    dotAt(c, cx, ly, 13, k(c).accent)
    const th = room / 2 - 70
    const ty = up ? ly - 70 - th : ly + 70
    seg(c, cx, up ? ly - 28 : ly + 28, cx, up ? ly - 60 : ly + 60, k(c).accent, 3, 0.8)
    const x = Math.max(c.M, Math.min(c.W - c.M - tw, cx - tw / 2))
    text(c, 'caption', [para(n2(i))], x, up ? ty : ty, tw, 40, 22, { color: strong(c), align: 'center', valign: up ? 'bottom' : 'top', animate: false })
    text(c, 'heading', [para(st.label)], x, up ? ty + 40 : ty + 40, tw, 56, 28, { align: 'center', valign: 'middle', animate: false })
    text(c, 'body', [para(st.detail)], x, ty + 100, tw, th - 100, 22, { color: 'textSecondary', align: 'center', animate: false })
  })
}

/** The picture in a round lens with rings and a crosshair round it; the points on the right, each led by an amber blip. */
function splitLens(c: Ctx, s: C<'split-image-text'>) {
  const room = c.bottom - c.M
  const D = Math.min(room * 0.74, inner(c) * 0.36)
  const cx = c.M + D / 2 + 130, cy = c.H / 2
  ringAt(c, cx, cy, D / 2 + 50, k(c).primary, 3, 0.5)
  ringAt(c, cx, cy, D / 2 + 110, k(c).primary, 2, 0.3)
  seg(c, cx - D / 2 - 130, cy, cx + D / 2 + 130, cy, ringC(c), 2, 0.6)
  seg(c, cx, cy - D / 2 - 130, cx, cy + D / 2 + 130, ringC(c), 2, 0.6)
  contentImage(c, s, cx - D / 2, cy - D / 2, D, D, 0, { clip: 'circle' })
  ringAt(c, cx, cy, D / 2 + 8, k(c).accent, 4, 0.95)
  dotAt(c, cx + (D / 2 + 50) * 0.7, cy - (D / 2 + 50) * 0.7, 12, k(c).accent)
  const x = cx + D / 2 + 190, w = c.W - c.M - x
  const y = header(c, s.title, { x, width: w, size: 60 })
  const n = s.bullets.length
  const rh = Math.min(150, (c.bottom - y) / n)
  s.bullets.forEach((b, i) => {
    const ry = y + i * rh
    ringAt(c, x + 20, ry + rh / 2, 17, k(c).accent, 3, 0.5)
    dotAt(c, x + 20, ry + rh / 2, 8, k(c).accent)
    text(c, 'body', [para(b)], x + 60, ry, w - 60, rh, 24, { valign: 'middle', animate: 'body' })
  })
}

// ═══════════════════════════ LEADERBOARD (dark) ═══════════════════════════

const lift = (c: Ctx, t = 0.07) => mix(c.bodyBg, '#FFFFFF', t)
const HEX: [number, number][] = [[0.25, 0.04], [0.75, 0.04], [1, 0.5], [0.75, 0.96], [0.25, 0.96], [0, 0.5]]
const STAR: [number, number][] = [[0.5, 0], [0.62, 0.36], [1, 0.38], [0.7, 0.6], [0.81, 1], [0.5, 0.77], [0.19, 1], [0.3, 0.6], [0, 0.38], [0.38, 0.36]]

/** A winners' podium on the right (three blocks, the middle one tallest, the picture standing on it), confetti, and the title in capitals on the left. */
function coverPodium(c: Ctx, s: Cover) {
  const bw = Math.round(c.W * 0.115), g = 14
  const x0 = c.W - c.M - 3 * bw - 2 * g
  const base = c.H
  const blocks: [number, number, number][] = [[1, 0.3, 1], [0, 0.46, 0], [2, 0.2, 2]]
  blocks.forEach(([rank, hh, pos]) => {
    const x = x0 + pos * (bw + g), h = c.H * hh, top = base - h
    const fill = rank === 0 ? solid(k(c).primary) : solid(mix(k(c).primary, c.bodyBg, 0.55))
    shape(c, fill, x, top, bw, h, { radius: 6, animate: 'card' })
    text(c, 'metric', [para(String(rank + 1))], x, top + 14, bw, 140, 110, { color: onBg(c, fill), align: 'center', animate: false })
    if (rank === 0) {
      const D = bw * 1.08
      if (c.photo) picture(c, c.photo, x + (bw - D) / 2, top - D - 20, D, D, { clip: 'circle' })
      else shape(c, solid(k(c).accent), x + (bw - D) / 2, top - D - 20, D, D, { shape: 'polygon', points: STAR, animate: 'card' })
    }
  })
  const conf = [[0.52, 0.12, 22, 20], [0.62, 0.3, 16, -30], [0.9, 0.1, 26, 40], [0.74, 0.04, 18, 10], [0.56, 0.5, 20, 60], [0.95, 0.3, 16, -15], [0.66, 0.18, 14, 25], [0.84, 0.22, 20, -45]]
  conf.forEach(([fx, fy, sz, rot], i) => shape(c, i % 2 ? k(c).accent : k(c).primary, c.W * fx!, c.H * fy!, sz!, sz!, { rotation: rot!, opacity: 0.85, decorative: true }))
  const tw = x0 - c.M - 90
  const bar = c.H * 0.6
  text(c, 'title', [emphasised(s.title, strong(c))], c.M, c.H * 0.12, tw, bar - 36 - c.H * 0.12, 110, { valign: 'bottom' })
  shape(c, k(c).accent, c.M, bar, 150, 12, { animate: 'accent' })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, bar + 40, tw, 140, 28, { color: 'textSecondary', animate: 'body' })
}

/** The chart across the top; under it a ticker of scores (first, latest, change) and the takeaway on a band of the bright colour. */
function chartTicker(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  const bandH = 180
  chartEl(c, s, c.M, y, inner(c), c.bottom - y - bandH - 24)
  const by = c.bottom - bandH
  const cells = readings(s).items
  const cw = 270
  cells.forEach(({ label: lab, value: val, delta }, i) => {
    const x = c.M + i * cw
    shape(c, lift(c), x, by, cw - 12, bandH, { radius: 10, animate: 'card' })
    if (lab) kick(c, lab, x + 24, by + 18, cw - 60, k(c).textSecondary)
    text(c, 'metric', [para(val)], x + 24, by + 56, cw - 60, bandH - 70, 64, { color: delta ? strong2(c) : strong(c), valign: 'middle', animate: false })
  })
  const tx = c.M + cells.length * cw + 12
  const fill = solid(k(c).primary)
  shape(c, fill, tx, by, c.W - c.M - tx, bandH, { radius: 10, animate: 'card' })
  text(c, 'heading', [para(s.takeaway)], tx + 36, by, c.W - c.M - tx - 72, bandH, 28, { color: inkOn(c, fill), valign: 'middle' })
}

/** A league table: the rows ranked with a numbered disc beside each, the top row lit in the bright colour. */
function tableBoard(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const dx = c.M + 100
  const head = solid(mix(k(c).primary, c.bodyBg, 0.5))
  const top = mix(k(c).primary, c.bodyBg, 0.68)
  const { rh } = tbl(c, s, dx, y, c.W - c.M - dx, c.bottom - y, { headerFill: head, headerColor: inkOn(c, head), rowFill: lift(c, 0.05), altRowFill: lift(c, 0.1), textColor: inkOn(c, lift(c, 0.1)), borderColor: c.bodyBg, highlights: s.header.map((_, col) => ({ row: 0, column: col, fill: top })) })
  const D = Math.min(72, rh * 0.74)
  s.rows.forEach((_, i) => {
    const cy = y + rh * (i + 1) + (rh - D) / 2
    const fill = i === 0 ? solid(k(c).primary) : lift(c, 0.14)
    shape(c, fill, c.M + 8, cy, D, D, { shape: 'ellipse', animate: false })
    text(c, 'metric', [para(String(i + 1))], c.M + 8, cy, D, D, 36, { color: onBg(c, fill), align: 'center', valign: 'middle', animate: false })
  })
}

/** The figures on a podium: the first in the middle on the tallest block, the second on its left, the third on its right; the figure above each block. */
function metricsPodium(c: Ctx, s: C<'metrics'>) {
  const y = header(c, s.title)
  const n = s.metrics.length
  const order = n === 2 ? [1, 0] : n === 3 ? [1, 0, 2] : [1, 0, 2, 3]
  const g = 18, bw = (inner(c) - g * (n - 1)) / n
  const valH = 120
  const hmax = c.bottom - y - valH
  order.forEach((mi, pos) => {
    const m = s.metrics[mi]!
    const h = hmax * (1 - 0.15 * mi)
    const x = c.M + pos * (bw + g), top = c.bottom - h
    const fill = mi === 0 ? solid(k(c).primary) : solid(mix(k(c).primary, c.bodyBg, 0.3 + 0.12 * mi))
    shape(c, fill, x, top, bw, h, { radius: 10, animate: 'card' })
    const fg = onBg(c, fill)
    text(c, 'metric', [para(m.value)], x, top - valH, bw, valH, 76, { color: strong(c), align: 'center', valign: 'bottom', animate: false })
    text(c, 'metric', [para(String(mi + 1))], x + 24, top + 10, 90, 90, 60, { color: fg, animate: false })
    text(c, 'heading', [para(m.label)], x + 28, top + 100, bw - 56, 100, 26, { color: fg, animate: 'body' })
    if (m.detail) text(c, 'caption', [para(m.detail)], x + 28, top + 206, bw - 56, Math.max(60, h - 226), 20, { color: fg, animate: false })
  })
}

/** Ranked rows, one per person: a number, an initials disc, the name and role, the bio at the right; the first row lit. */
function teamRoster(c: Ctx, s: C<'team'>) {
  const y = header(c, s.title)
  const n = s.people.length
  const g = 14
  const rh = Math.min(165, (c.bottom - y - g * (n - 1)) / n)
  s.people.forEach((p, i) => {
    const ry = y + i * (rh + g)
    const first = i === 0
    const face = first ? mix(k(c).primary, c.bodyBg, 0.72) : lift(c)
    shape(c, face, c.M, ry, inner(c), rh, { radius: 14, animate: 'card' })
    shape(c, solid(first ? k(c).primary : k(c).accent), c.M, ry, 12, rh, { radius: 6, animate: false })
    text(c, 'metric', [para(String(i + 1))], c.M + 36, ry, 90, rh, 52, { color: strong(c), valign: 'middle', animate: false })
    const D = Math.min(rh - 32, 88)
    const disc = solid(k(c).primary)
    shape(c, disc, c.M + 140, ry + (rh - D) / 2, D, D, { shape: 'ellipse', animate: false })
    text(c, 'caption', [para(initialsOf(p.name))], c.M + 140, ry + (rh - D) / 2, D, D, 28, { color: onBg(c, disc), align: 'center', valign: 'middle', animate: false })
    const nx = c.M + 140 + D + 36, nw = p.bio ? inner(c) * 0.3 : inner(c) * 0.6
    text(c, 'heading', [para(p.name)], nx, ry + 6, nw, rh * 0.5, 30, { valign: 'bottom', animate: 'body' })
    text(c, 'caption', [para(p.role)], nx, ry + rh * 0.52, nw, rh * 0.44, 20, { color: 'textSecondary', animate: false })
    if (p.bio) text(c, 'body', [para(p.bio)], nx + nw + 30, ry + 6, c.W - c.M - (nx + nw + 30) - 30, rh - 12, 22, { color: 'textSecondary', valign: 'middle', animate: false })
  })
}

/** Steps as tall cards with a hexagon badge across the top edge, like streak badges; the last card in the bright colour: the goal. */
function stepsStreak(c: Ctx, s: C<'process'> | C<'timeline'>) {
  const y = header(c, s.title)
  const n = s.steps.length
  const g = 24, cw = (inner(c) - g * (n - 1)) / n
  const hexD = 130
  const ch = Math.min(c.bottom - y - hexD / 2, 400)
  const cy0 = y + hexD / 2 + Math.round((c.bottom - y - hexD / 2 - ch) * 0.3)
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + g)
    const goal = i === n - 1
    const face = goal ? mix(k(c).primary, c.bodyBg, 0.72) : lift(c)
    shape(c, face, x, cy0, cw, ch, { radius: 16, stroke: goal ? k(c).primary : mix(c.bodyBg, '#FFFFFF', 0.12), strokeWidth: goal ? 4 : 2, animate: 'card' })
    const hf = solid(goal ? k(c).primary : k(c).accent)
    shape(c, hf, x + cw / 2 - hexD / 2, cy0 - hexD / 2, hexD, hexD, { shape: 'polygon', points: HEX, animate: 'card' })
    text(c, 'metric', [para(n2(i))], x + cw / 2 - hexD / 2, cy0 - hexD / 2, hexD, hexD, 48, { color: onBg(c, hf), align: 'center', valign: 'middle', animate: false })
    text(c, 'heading', [para(st.label)], x + 24, cy0 + hexD / 2 + 14, cw - 48, 90, 28, { align: 'center', valign: 'middle', animate: 'body' })
    text(c, 'body', [para(st.detail)], x + 24, cy0 + hexD / 2 + 112, cw - 48, ch - hexD / 2 - 140, 22, { color: 'textSecondary', align: 'center', animate: false })
  })
}

/** The picture runs off the right edge of the slide behind a slanted bar of the bright colour; the points as scoreboard rows with a rank block. */
function splitHero(c: Ctx, s: C<'split-image-text'>) {
  const px = Math.round(c.W * 0.56)
  contentImage(c, s, px, 0, c.W - px, c.H, 0)
  shape(c, solid(k(c).primary), px - 16, 0, 16, c.H, { animate: false })
  shape(c, k(c).accent, px - 16, c.H - 150, 16 + 220, 18, { animate: 'accent' })
  const w = px - c.M - 70
  const y = header(c, s.title, { width: w, size: 60 })
  const n = s.bullets.length
  const g = 14
  const rh = Math.min(130, (c.bottom - y - g * (n - 1)) / n)
  s.bullets.forEach((b, i) => {
    const ry = y + i * (rh + g)
    shape(c, lift(c), c.M, ry, w, rh, { radius: 12, animate: 'card' })
    const f = solid(i === 0 ? k(c).primary : k(c).accent)
    shape(c, f, c.M, ry, rh, rh, { radius: 12, animate: false })
    text(c, 'metric', [para(String(i + 1))], c.M, ry, rh, rh, 44, { color: onBg(c, f), align: 'center', valign: 'middle', animate: false })
    text(c, 'body', [para(b)], c.M + rh + 28, ry + 6, w - rh - 48, rh - 12, 24, { valign: 'middle', animate: 'body' })
  })
}

// ── registry ─────────────────────────────────────────────────────────────────
void accentOn; void inkPanel; void T; void textNeed; void strong2; void emphasised

export const SALES: R5Set = {
  variants: {
    chart: { 'qp-subtotal': { draw: chartSubtotal, ...W }, 'dr-sweep': { draw: chartSweep, ...W }, 'lb-ticker': { draw: chartTicker, ...W } },
    table: { 'qp-invoice': { draw: tableInvoice, ...W }, 'dr-grid': { draw: tableGrid, ...W }, 'lb-board': { draw: tableBoard, ...W } },
    pricing: { 'qp-itemised': { draw: pricingItemised, fits: pricingFits } },
    funnel: { 'dr-rings': { draw: funnelRings, ...W } },
    metrics: { 'lb-podium': { draw: metricsPodium, ...W } },
    process: { 'qp-lines': { draw: stepsLines, ...W }, 'lb-streak': { draw: stepsStreak, ...W } },
    timeline: { 'dr-ping': { draw: stepsPing, ...W } },
    comparison: { 'qp-options': { draw: comparisonOptions, ...W } },
    matrix: { 'dr-scope': { draw: matrixScope, fits: matrixFits } },
    team: { 'lb-roster': { draw: teamRoster, ...W } },
    'split-image-text': { 'qp-swatch': { draw: splitSwatch, ...W }, 'dr-lens': { draw: splitLens, ...W }, 'lb-hero': { draw: splitHero, ...W } },
  } as never,
  covers: { 'qp-estimate': { draw: coverEstimate, ...W }, 'dr-radar': { draw: coverRadar, ...W }, 'lb-podium': { draw: coverPodium, ...W } },
}
