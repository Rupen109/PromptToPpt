import type { SlideContent } from '@prompttoppt/validation'
import { chartEl, contentImage, contrastRatio, fmt, hairline, hug, inkOn, inner, kick, mix, n2, num, onBg, pal, para, picture, shape, solid, text, textNeed, tint, withUnit, type Ctx, type Cover, type R5Set } from './kit'

/**
 * Round 6, Sales: the compositions of three templates, none shared with any other template (docs/TEMPLATE_REDESIGN_PLAN.md "Round 6").
 *  · BUSINESS CASE (light) payb-*  a buyer-centric proposal: the payback curve (cost below the line, return above), the double rule of a ledger total, the customer's words in speech cards,
 *                                   goals mapped to what is delivered, options as a staircase, a mutual action plan with dates and tick boxes
 *  · QUOTA LINE (light)    qtl-*   a quarterly sales review drawn with bullet graphs: grey bands, a graphite bar, a magenta target tick; pipeline bars with stage conversion, a league table
 *                                   whose attainment cells are coloured by band, a quarter laid out as a Gantt staircase
 *  · BATTLECARD (dark)     bcd-*   competitive enablement as a hand of playing cards: gold-framed cards with diamond pips, a fanned hand, a crossed-swords "versus" medallion,
 *                                   four suits for four objections, a talk track dealt as a cascade of cards
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
const wide = (c: Ctx) => c.W >= c.H * 1.6
const W = { fits: wide }
const P = (c: Ctx) => pal(c).primary
const A = (c: Ctx) => pal(c).accent
const ink = (c: Ctx) => pal(c).textPrimary
const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
const isDarkBg = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
/** a slightly raised face on the slide body (lighter on a dark slide, darker on a light one) */
const raise = (c: Ctx, t: number) => mix(c.bodyBg, isDarkBg(c) ? '#FFFFFF' : '#000000', t)
/** the first of the colours that is visible on the slide body (3:1), else the text colour */
const visible = (c: Ctx, ...xs: string[]) => xs.find((x) => contrastRatio(x, c.bodyBg) >= 3) ?? ink(c)
const timeLike = (s: C<'chart'>) => !isPie(s) && /^(Q[1-4]|H[12]|FY|W\d|Week|Month|(19|20)\d\d|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.test((s.labels[0] ?? '').trim())
/** a percentage figure ("94%", "-3.5 %"), else undefined */
const pct = (v: string) => { const m = v.trim().match(/^([-+−]?\d+(?:\.\d+)?)\s?%$/); return m ? Number(m[1]!.replace('−', '-')) : undefined }

// ── shared helpers ───────────────────────────────────────────────────────────

/** a straight bar between two points (a rotated rectangle with round ends) */
function seg(c: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, th: number) {
  const len = Math.hypot(x2 - x1, y2 - y1)
  shape(c, color, (x1 + x2) / 2 - len / 2, (y1 + y2) / 2 - th / 2, len, th, { rotation: (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI, radius: th / 2, decorative: true })
}
const ring = (c: Ctx, cx: number, cy: number, r: number, color: string, th: number) => shape(c, 'none', cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', stroke: color, strokeWidth: th, decorative: true })
const disc = (c: Ctx, cx: number, cy: number, r: number, fill: string) => shape(c, fill, cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', decorative: true })
const DIAMOND: [number, number][] = [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]]
const CHECK: [number, number][] = [[0.16, 0.52], [0.27, 0.41], [0.42, 0.56], [0.74, 0.24], [0.85, 0.35], [0.42, 0.78]]
const ARROW: [number, number][] = [[0, 0.36], [0.56, 0.36], [0.56, 0.12], [1, 0.5], [0.56, 0.88], [0.56, 0.64], [0, 0.64]]

/** a table with its own text size and column shares */
type Tbl = { fontSize?: number; columnWidths?: number[]; headerFill?: string; headerColor?: string; rowFill?: string; altRowFill?: string; textColor?: string; borderColor?: string; highlights?: { row: number; column: number; fill: string }[] }
function tbl(c: Ctx, s: C<'table'>, x: number, y: number, w: number, h: number, o: Tbl) {
  c.els.push({ type: 'table', id: c.id(), x, y, width: w, height: h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, ...o, animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}
/** the largest text size (up to `max`) at which the table's rows, wrapped at their column share, fit in `room`; the renderer grows a row with its text, so `h` is the real height */
function tableFit(s: C<'table'>, room: number, width: number, max = 42) {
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

/** three readings derived from the chart's own figures: a trend (first, latest, change) when the labels run in time, else the highest, the lowest and the average */
type Reading = { label: string; value: string; raw: number; delta?: boolean }
function readings(s: C<'chart'>): Reading[] {
  const v = s.series[0]?.values ?? []
  if (!v.length) return []
  const u = (x: number) => withUnit(fmt(x), s.unit)
  const L = (i: number) => s.labels[i] ?? ''
  if (isPie(s)) {
    const total = v.reduce((a, b) => a + Math.max(0, b), 0) || 1
    return v.map((x, i) => ({ i, x })).sort((a, b) => b.x - a.x).slice(0, 3).map(({ i, x }) => ({ label: L(i), value: `${Math.round((Math.max(0, x) / total) * 100)}%`, raw: x }))
  }
  if ((s.chartType === 'line' || s.chartType === 'area' || timeLike(s)) && v.length > 1) {
    const last = v.length - 1
    const lab = `${L(0)} → ${L(last)}`
    // a series that starts at or below zero (a payback line) changes by an amount, not by a percentage
    if (v[0]! <= 0) { const d = v[last]! - v[0]!; return [{ label: L(0), value: u(v[0]!), raw: v[0]! }, { label: L(last), value: u(v[last]!), raw: v[last]! }, { label: lab, value: `${d >= 0 ? '+' : '−'}${withUnit(fmt(Math.abs(d)), s.unit)}`, raw: d, delta: true }] }
    const ch = ((v[last]! - v[0]!) / v[0]!) * 100
    return [{ label: L(0), value: u(v[0]!), raw: v[0]! }, { label: L(last), value: u(v[last]!), raw: v[last]! }, { label: lab, value: `${ch >= 0 ? '+' : '−'}${Math.abs(Math.round(ch))}%`, raw: ch, delta: true }]
  }
  const hi = v.indexOf(Math.max(...v)), lo = v.indexOf(Math.min(...v))
  const avg = v.reduce((a, b) => a + b, 0) / v.length
  return [{ label: L(hi), value: u(v[hi]!), raw: v[hi]! }, { label: L(lo), value: u(v[lo]!), raw: v[lo]! }, { label: 'avg', value: u(avg), raw: avg, delta: true }]
}

// ═══════════════════════════ BUSINESS CASE (light) ═══════════════════════════

/** the cost colour (the design's primary, claret in Business Case) and the return colour (its accent, green) as they read on the body */
const cost = (c: Ctx) => visible(c, P(c), A(c))
const gain = (c: Ctx) => visible(c, A(c), P(c))

/** the title, then the double rule of a ledger total under it: returns where the body starts */
function paybHead(c: Ctx, title: string, o: { x?: number; w?: number } = {}): number {
  const x = o.x ?? c.M, w = o.w ?? inner(c)
  text(c, 'title', [para(title)], x, c.M - 16, w, 140, 58, { valign: 'bottom', min: 34 })
  shape(c, cost(c), x, c.M + 134, 150, 5, { animate: 'accent' })
  shape(c, cost(c), x, c.M + 145, 150, 5, { animate: false })
  return c.M + 150 + 34
}

/** the payback curve: value falls below the break-even line (the cost, shaded), crosses it (a ring marks the moment) and climbs above it (the return, shaded) */
function payback(c: Ctx, x: number, y: number, w: number, h: number, below: string, above: string, line: string, base: string) {
  const pts: [number, number][] = [[0, 0.55], [0.13, 0.76], [0.28, 0.92], [0.44, 0.78], [0.6, 0.55], [0.75, 0.33], [0.89, 0.17], [1, 0.06]]
  shape(c, below, x, y, w, h, { shape: 'polygon', points: [...pts.slice(0, 5)], decorative: true })
  shape(c, above, x, y, w, h, { shape: 'polygon', points: [...pts.slice(4), [1, 0.55]], decorative: true })
  shape(c, base, x, y + h * 0.55 - 1.5, w, 3, { decorative: true })
  pts.slice(0, -1).forEach((p, i) => seg(c, x + p[0] * w, y + p[1] * h, x + pts[i + 1]![0] * w, y + pts[i + 1]![1] * h, line, 7))
  disc(c, x + 0.6 * w, y + 0.55 * h, 20, c.bodyBg)
  ring(c, x + 0.6 * w, y + 0.55 * h, 20, line, 6)
}

/** The title on ivory over a ledger double rule; under it the payback curve; the picture as a tall rounded panel on the right (without one, the panel in the cost colour with the curve in light lines). */
function coverPayb(c: Ctx, s: Cover) {
  const pw = Math.round(inner(c) * 0.36), px = c.W - c.M - pw
  if (c.photo) {
    picture(c, c.photo, px, c.M, pw, c.H - 2 * c.M, { radius: 28 })
    shape(c, gain(c), px - 14, c.M + 70, 14, 150, { radius: 4, decorative: true })
  } else {
    const f = solid(P(c))
    shape(c, f, px, c.M, pw, c.H - 2 * c.M, { radius: 28, animate: 'card' })
    const fg = onBg(c, f)
    payback(c, px + 56, c.H * 0.3, pw - 112, c.H * 0.42, mix(f, fg, 0.12), mix(f, fg, 0.22), fg, mix(f, fg, 0.5))
  }
  const tw = px - c.M - 100
  const tb = Math.round(c.H * 0.56)
  text(c, 'title', [para(s.title)], c.M, c.H * 0.1, tw, tb - c.H * 0.1, 92, { valign: 'bottom', min: 44 })
  shape(c, cost(c), c.M, tb + 22, 190, 6, { animate: 'accent' })
  shape(c, cost(c), c.M, tb + 35, 190, 6, { animate: false })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, tb + 66, tw, 120, 28, { color: 'textSecondary', animate: 'body' })
  const cy = tb + 200, ch = c.H - c.M - cy
  if (ch > 90) payback(c, c.M, cy, Math.min(tw, 760), ch, tint(c, cost(c), 0.86), tint(c, gain(c), 0.84), cost(c), hairline(c))
}

/** What the customer told us, in their words: the picture on the left; each point as a speech card with a quotation mark and a tail. */
function splitPayb(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(inner(c) * 0.38)
  contentImage(c, s, c.M, c.M, pw, c.bottom - c.M, 24)
  shape(c, gain(c), c.M + 48, c.M - 12, 130, 24, { radius: 12, decorative: true })
  const x = c.M + pw + 72, w = c.W - c.M - x
  const y = paybHead(c, s.title, { x, w })
  const n = s.bullets.length, g = 18
  const rh = Math.min(210, (c.bottom - y - g * (n - 1)) / n)
  const face = pal(c).surface
  s.bullets.forEach((b, i) => {
    const ry = y + i * (rh + g), bh = rh - 18
    shape(c, face, x + 46, ry + bh - 6, 30, 24, { shape: 'polygon', points: [[0, 0], [1, 0], [0.1, 1]], stroke: hairline(c), strokeWidth: 2, decorative: true })
    shape(c, face, x, ry, w, bh, { radius: 18, stroke: hairline(c), strokeWidth: 2, animate: 'card' })
    shape(c, face, x + 48, ry + bh - 6, 26, 8, { decorative: true })
    text(c, 'metric', [para('“')], x + 18, ry + 2, 64, Math.min(90, bh - 4), 80, { color: cost(c), animate: false })
    text(c, 'body', [{ runs: [{ text: b, italic: true }] }], x + 86, ry + 8, w - 112, bh - 16, 24, { color: inkOn(c, face), valign: 'middle', animate: 'body', min: 20 })
  })
}

/** The cost of doing nothing: the figure on a tall panel of the cost colour with a falling arrow; what makes it up as ledger lines on the right, closed by a double rule. */
function bigPayb(c: Ctx, s: C<'big-number'>) {
  const y = s.title ? paybHead(c, s.title) : c.M
  const lw = Math.round(inner(c) * 0.46), ph = c.bottom - y
  const fill = solid(P(c))
  const fg = onBg(c, fill)
  shape(c, fill, c.M, y, lw, ph, { radius: 24, animate: 'card' })
  shape(c, mix(fill, fg, 0.16), c.M + lw - 150, y + 36, 100, 120, { shape: 'polygon', points: [[0.3, 0], [0.7, 0], [0.7, 0.55], [1, 0.55], [0.5, 1], [0, 0.55], [0.3, 0.55]], decorative: true })
  text(c, 'metric', [para(s.value)], c.M + 48, y + 40, lw - 96, ph * 0.5 - 40, 180, { color: fg, valign: 'bottom', min: 64 })
  shape(c, mix(fill, fg, 0.45), c.M + 48, y + ph * 0.5 + 18, 120, 4, { decorative: true })
  text(c, 'heading', [para(s.label)], c.M + 48, y + ph * 0.5 + 44, lw - 96, ph * 0.5 - 80, 30, { color: fg, animate: 'body' })
  const n = s.context.length
  if (!n) return
  const x = c.M + lw + 64, w = c.W - c.M - x
  const rh = Math.min(200, (ph - 30) / n)
  s.context.forEach((t, i) => {
    const ry = y + i * rh
    const tile = tint(c, cost(c), 0.88)
    shape(c, tile, x, ry + 20, 64, 64, { radius: 8, animate: false })
    text(c, 'caption', [para(n2(i))], x, ry + 20, 64, 64, 20, { color: inkOn(c, tile), align: 'center', valign: 'middle', weight: 700, animate: false })
    text(c, 'body', [para(t)], x + 92, ry + 10, w - 92, rh - 26, 24, { valign: 'top', animate: 'body', min: 20 })
    if (i < n - 1) shape(c, hairline(c), x, ry + rh - 8, w, 2)
  })
  const ly = y + n * rh
  shape(c, cost(c), x, ly, w, 4)
  shape(c, cost(c), x, ly + 10, w, 4)
}

/** Today against the change: two tinted panels (the cost colour, the return colour) joined by a round bridge with an arrow. */
function compPayb(c: Ctx, s: C<'comparison'>) {
  const y = paybHead(c, s.title)
  const g = 130, w = (inner(c) - g) / 2, room = c.bottom - y
  const need = Math.max(...[s.left, s.right].map((sd) => textNeed(c, 'body', sd.bullets.map((b) => para(b, 'bullet')), w - 96, 26)))
  const h = Math.round(Math.min(room, Math.max(room * 0.74, 190 + need))), lift = Math.round((room - h) * 0.35)
  ;[s.left, s.right].forEach((sd, i) => {
    const x = c.M + i * (w + g), top = y + lift
    const col = i ? gain(c) : cost(c)
    const face = tint(c, col, 0.9)
    shape(c, face, x, top, w, h, { radius: 22, animate: 'card' })
    shape(c, col, x + 48, top + 40, 64, 6, { radius: 3, decorative: true })
    text(c, 'heading', [para(sd.heading)], x + 48, top + 56, w - 96, 84, 34, { color: col, valign: 'middle' })
    shape(c, mix(col, face, 0.7), x + 48, top + 146, w - 96, 2)
    text(c, 'body', sd.bullets.map((b) => para(b, 'bullet')), x + 48, top + 172, w - 96, h - 196, 26, { byParagraph: true, color: inkOn(c, face), min: 22 })
  })
  const bx = c.M + w + g / 2, by = y + lift + h / 2
  shape(c, mix(gain(c), c.bodyBg, 0.5), c.M + w - 4, by - 4, g + 8, 8, { decorative: true })
  const f = solid(P(c))
  shape(c, f, bx - 52, by - 52, 104, 104, { shape: 'ellipse', animate: 'accent' })
  shape(c, onBg(c, f), bx - 26, by - 22, 52, 44, { shape: 'polygon', points: ARROW, decorative: true })
}

/** Their goals on top as outlined pills; a line drops from each to a card with a green tick: how the solution delivers it. */
function pillarsPayb(c: Ctx, s: C<'pillars'>) {
  let y = paybHead(c, s.title)
  if (s.intro) {
    const ih = Math.min(110, textNeed(c, 'caption', [para(s.intro)], inner(c) * 0.82, 22) + 8)
    text(c, 'caption', [para(s.intro)], c.M, y - 8, inner(c) * 0.82, ih, 22, { color: 'textSecondary', animate: 'body', min: 20 })
    y += ih + 8
  }
  const n = s.pillars.length, g = 34, cw = (inner(c) - g * (n - 1)) / n
  const pillH = 132, drop = 56
  const room = c.bottom - (y + pillH + drop)
  const need = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 64, 24)))
  const ch = Math.round(Math.min(room, Math.max(room * 0.82, need + 110)))
  const face = pal(c).surface
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + g)
    shape(c, face, x, y, cw, pillH, { radius: 60, stroke: cost(c), strokeWidth: 3, animate: 'card' })
    text(c, 'heading', [para(p.heading)], x + 34, y + 6, cw - 68, pillH - 12, 26, { align: 'center', valign: 'middle', color: inkOn(c, face), min: 22 })
    const lx = x + cw / 2
    shape(c, gain(c), lx - 2, y + pillH, 4, drop, { decorative: true })
    const top = y + pillH + drop
    shape(c, face, x, top, cw, ch, { radius: 18, stroke: hairline(c), strokeWidth: 2, animate: 'card' })
    const f = solid(A(c))
    shape(c, f, lx - 28, top - 28, 56, 56, { shape: 'ellipse', animate: false })
    shape(c, onBg(c, f), lx - 22, top - 22, 44, 44, { shape: 'polygon', points: CHECK, decorative: true })
    text(c, 'body', [para(p.detail)], x + 32, top + 56, cw - 64, ch - 76, 24, { color: inkOn(c, face), align: 'center', valign: 'middle', animate: 'body', min: 20 })
  })
}

/** The chart on a white sheet; under it the ledger double rule, then the readings from the chart's own figures and the takeaway. */
function chartPayb(c: Ctx, s: C<'chart'>) {
  const y = paybHead(c, s.title)
  const stripH = 190
  const ch = c.bottom - y - stripH - 26
  shape(c, pal(c).surface, c.M, y, inner(c), ch, { radius: 18, stroke: hairline(c), strokeWidth: 2, animate: 'card' })
  chartEl(c, s, c.M + 32, y + 22, inner(c) - 64, ch - 44)
  const sy = y + ch + 26
  shape(c, cost(c), c.M, sy, inner(c), 4)
  shape(c, cost(c), c.M, sy + 10, inner(c), 4)
  const items = readings(s)
  const cw = 330
  items.forEach((r, i) => {
    const x = c.M + i * cw
    kick(c, r.label, x, sy + 36, cw - 30, 'textSecondary')
    text(c, 'metric', [para(r.value)], x, sy + 78, cw - 30, stripH - 82, 54, { color: r.delta ? gain(c) : ink(c), valign: 'top', animate: false, min: 30 })
    shape(c, hairline(c), x + cw - 16, sy + 40, 2, stripH - 54)
  })
  const tx = c.M + items.length * cw + 10
  text(c, 'heading', [para(s.takeaway)], tx, sy + 30, c.W - c.M - tx, stripH - 36, 28, { valign: 'middle', min: 22 })
}

/** The business case as a ledger: the last column (the year it pays back, the total) tinted in the return colour under a tab, a double rule under the table. */
function tablePayb(c: Ctx, s: C<'table'>) {
  const y = paybHead(c, s.title)
  const fit = tableFit(s, c.bottom - y - 40, inner(c))
  const last = s.header.length - 1
  const head = solid(P(c))
  const face = pal(c).surface
  const hl = tint(c, gain(c), 0.8)
  tbl(c, s, c.M, y, inner(c), fit.h, { fontSize: fit.fontSize, columnWidths: fit.columnWidths, headerFill: head, headerColor: inkOn(c, head), rowFill: face, altRowFill: mix(face, P(c), 0.04), textColor: inkOn(c, face), borderColor: hairline(c), highlights: s.rows.map((_, row) => ({ row, column: last, fill: hl })) })
  const sum = fit.columnWidths.reduce((a, b) => a + b, 0)
  const lw = (inner(c) * fit.columnWidths[last]!) / sum
  shape(c, gain(c), c.M + inner(c) - lw, y - 14, lw, 14, { decorative: true })
  const ly = Math.min(y + fit.h + 16, c.bottom - 14)
  shape(c, cost(c), c.M, ly, inner(c), 4)
  shape(c, cost(c), c.M, ly + 10, inner(c), 4)
}

/** Pricing options as a staircase: columns rise from left to right, a green line steps along their tops, the recommended one filled in the cost colour. */
const pricingPaybFits = (c: Ctx, s: C<'pricing'>) => {
  if (!wide(c)) return false
  const n = s.tiers.length, cw = (inner(c) - 28 * (n - 1)) / n
  const room = c.bottom - (c.M + 184) - (s.note ? 70 : 0) - 30
  return s.tiers.every((t, i) => 262 + textNeed(c, 'body', t.features.map((f) => para(f, 'bullet')), cw - 64, 15) <= room * (n > 1 ? 0.72 + (0.28 * i) / (n - 1) : 1))
}
function pricingPayb(c: Ctx, s: C<'pricing'>) {
  const y = paybHead(c, s.title)
  const noteH = s.note ? 70 : 0
  const n = s.tiers.length, g = 28, cw = (inner(c) - g * (n - 1)) / n
  const room = c.bottom - y - noteH - 30
  const base = y + 30 + room
  const tops: [number, number][] = []
  s.tiers.forEach((t, i) => {
    const h = room * (n > 1 ? 0.72 + (0.28 * i) / (n - 1) : 1)
    const x = c.M + i * (cw + g), top = base - h
    tops.push([x, top])
    const face = t.featured ? solid(P(c)) : pal(c).surface
    const fg = inkOn(c, face)
    shape(c, face, x, top, cw, h, { radius: 18, ...(t.featured ? {} : { stroke: hairline(c), strokeWidth: 2 }), animate: 'card' })
    text(c, 'heading', [para(t.name)], x + 32, top + 24, cw - 64, 60, 30, { color: fg, valign: 'middle', min: 22 })
    text(c, 'metric', [para(t.price)], x + 32, top + 88, cw - 64, 80, 66, { color: t.featured ? fg : cost(c), valign: 'middle', animate: false, min: 32 })
    if (t.period) text(c, 'caption', [para(t.period)], x + 32, top + 170, cw - 64, 40, 20, { color: fg, animate: false, min: 20 })
    shape(c, t.featured ? mix(face, fg, 0.35) : hairline(c), x + 32, top + 224, cw - 64, 2)
    text(c, 'body', t.features.map((f) => para(f, 'bullet')), x + 32, top + 244, cw - 64, h - 262, 20, { color: fg, byParagraph: true, animate: 'body', min: 21 })
  })
  tops.forEach(([x, top], i) => {
    shape(c, gain(c), x, top - 18, cw, 6, { decorative: true })
    if (i < n - 1) shape(c, gain(c), x + cw, tops[i + 1]![1] - 18, 6, top - tops[i + 1]![1] + 6, { decorative: true })
  })
  if (s.note) text(c, 'body', [para(s.note)], c.M, base + 16, inner(c), noteH - 10, 18, { color: 'textSecondary', animate: 'body', min: 16 })
}

/** A mutual action plan: a calendar tile with each date, the action beside it, an empty tick box at the right, tiles joined by a line. */
function timelinePayb(c: Ctx, s: C<'timeline'>) {
  const y = paybHead(c, s.title)
  const n = s.steps.length
  const rh = Math.min(150, (c.bottom - y) / n)
  const tw = 320, th = rh - 22
  shape(c, tint(c, cost(c), 0.7), c.M + tw / 2 - 2, y + th / 2, 4, (n - 1) * rh, { decorative: true })
  const face = pal(c).surface
  s.steps.forEach((st, i) => {
    const ry = y + i * rh
    shape(c, face, c.M, ry, tw, th, { radius: 6, stroke: hairline(c), strokeWidth: 2, animate: 'card' })
    shape(c, cost(c), c.M, ry, tw, 12, { animate: false })
    text(c, 'heading', [para(st.label)], c.M + 16, ry + 14, tw - 32, th - 16, 26, { align: 'center', valign: 'middle', color: inkOn(c, face), min: 20 })
    const dx = c.M + tw + 48, bx = c.W - c.M - 52
    text(c, 'body', [para(st.detail)], dx, ry, bx - dx - 40, th, 24, { valign: 'middle', animate: 'body', min: 22 })
    shape(c, face, bx, ry + (th - 52) / 2, 52, 52, { radius: 6, stroke: gain(c), strokeWidth: 4, animate: false })
    if (i < n - 1) shape(c, hairline(c), dx, ry + rh - 11, c.W - c.M - dx, 2)
  })
}

// ═══════════════════════════ QUOTA LINE (light) ═══════════════════════════

/** the graphite of the bars (the design's primary) and the magenta of the target tick (its accent), as they read on the body */
const qBar = (c: Ctx) => visible(c, P(c), ink(c))
const qMark = (c: Ctx) => visible(c, A(c), P(c))

/** the title over a full rule, crossed near its end by the target tick: returns where the body starts */
function qtlHead(c: Ctx, title: string, o: { x?: number; w?: number } = {}): number {
  const x = o.x ?? c.M, w = o.w ?? inner(c)
  text(c, 'title', [para(title)], x, c.M - 12, w - 40, 134, 54, { valign: 'bottom', min: 32 })
  shape(c, hairline(c), x, c.M + 136, w, 3)
  shape(c, qMark(c), x + w * 0.84, c.M + 120, 8, 36, { animate: 'accent' })
  return c.M + 136 + 40
}
/** a bullet graph: three grey bands, the figure as a graphite bar (when there is one) and the target as a magenta tick */
function bulletGraph(c: Ctx, x: number, y: number, w: number, h: number, frac: number | undefined, target: number | undefined, anim = true) {
  ;[[0, 0.6, 0.8], [0.6, 0.9, 0.87], [0.9, 1, 0.93]].forEach(([a, b, t]) => shape(c, mix(qBar(c), c.bodyBg, t!), x + w * a!, y, w * (b! - a!), h, { decorative: true }))
  if (frac !== undefined) shape(c, qBar(c), x, y + h * 0.3, Math.max(6, w * Math.min(1, Math.max(0, frac))), h * 0.4, { animate: anim ? 'card' : false })
  if (target !== undefined) shape(c, qMark(c), x + w * target - 4, y - 10, 8, h + 20, { animate: false })
}

/** A quarter's verdict: the title big on cool grey, the picture as a square top right, a full-width bullet graph along the foot with its scale. */
function coverQtl(c: Ctx, s: Cover) {
  const ph = c.photo
  const pw = Math.round(c.W * 0.27)
  if (ph) {
    picture(c, ph, c.W - c.M - pw, c.M, pw, c.H * 0.5, { radius: 0 })
    shape(c, qMark(c), c.W - c.M - pw - 12, c.M, 12, 120, { decorative: true })
  }
  const tw = ph ? inner(c) - pw - 80 : inner(c) * 0.86
  text(c, 'title', [para(s.title)], c.M, c.M, tw, c.H * 0.47 - c.M, 92, { valign: 'bottom', weight: 700, min: 44 })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, c.H * 0.5, tw, 120, 28, { color: 'textSecondary', animate: 'body' })
  const gy = c.H * 0.7, gh = 120
  bulletGraph(c, c.M, gy, inner(c), gh, 0.83, 0.78)
  for (let i = 0; i <= 20; i++) shape(c, hairline(c), c.M + (inner(c) * i) / 20 - 1, gy + gh + 18, 2, i % 5 ? 14 : 28, { decorative: true })
}

/** The agenda as a scored index: big numbers in graphite, a magenta tick, the item and its detail, in one or two columns. */
function agendaQtl(c: Ctx, s: C<'agenda'>) {
  const y = qtlHead(c, s.title)
  const n = s.items.length
  const cols = n > 5 ? 2 : 1, per = Math.ceil(n / cols)
  const g = 64, cw = (inner(c) - g * (cols - 1)) / cols
  const rh = Math.min(170, (c.bottom - y) / per)
  s.items.forEach((it, i) => {
    const x = c.M + Math.floor(i / per) * (cw + g), ry = y + (i % per) * rh
    text(c, 'metric', [para(n2(i))], x, ry, 130, rh - 18, 56, { color: qBar(c), valign: 'middle', animate: false })
    shape(c, qMark(c), x + 140, ry + 16, 6, rh - 50, { animate: false })
    const lx = x + 172, lw = cw - 172
    if (it.detail) {
      text(c, 'heading', [para(it.label)], lx, ry + 4, lw, rh * 0.52, 28, { valign: 'bottom', animate: 'body', min: 22 })
      text(c, 'caption', [para(it.detail)], lx, ry + rh * 0.52 + 8, lw, rh * 0.48 - 24, 20, { color: 'textSecondary', animate: false, min: 20 })
    } else text(c, 'heading', [para(it.label)], lx, ry, lw, rh - 18, 26, { valign: 'middle', animate: 'body', min: 20 })
    shape(c, hairline(c), x, ry + rh - 8, cw, 2)
  })
}

/** The figures as rows of a scorecard: the label, a bullet graph for every percentage (target at 100%, scale to 150%), the figure large at the right. */
function metricsQtl(c: Ctx, s: C<'metrics'>) {
  const y = qtlHead(c, s.title)
  const n = s.metrics.length
  const rh = Math.min(200, (c.bottom - y) / n)
  const lw = Math.round(inner(c) * 0.34), vw = 340
  const bx = c.M + lw + 48, bw = c.W - c.M - vw - 40 - bx
  s.metrics.forEach((m, i) => {
    const ry = y + i * rh, h = rh - 18
    const p = pct(m.value)
    if (p !== undefined && m.detail) {
      text(c, 'heading', [para(m.label)], c.M, ry, lw, h * 0.5, 30, { valign: 'bottom', animate: 'body', min: 22 })
      text(c, 'caption', [para(m.detail)], c.M, ry + h * 0.5 + 6, lw, h * 0.5 - 6, 20, { color: 'textSecondary', animate: false, min: 20 })
    } else text(c, 'heading', [para(m.label)], c.M, ry, lw, h, 30, { valign: 'middle', animate: 'body', min: 22 })
    if (p !== undefined) bulletGraph(c, bx, ry + h / 2 - 32, bw, 64, p / 150, 100 / 150)
    else if (m.detail) text(c, 'body', [para(m.detail)], bx, ry, bw, h, 22, { color: 'textSecondary', valign: 'middle', animate: false, min: 20 })
    text(c, 'metric', [para(m.value)], c.W - c.M - vw, ry, vw, h, 80, { color: i === 0 ? qMark(c) : ink(c), align: 'right', valign: 'middle', animate: false, min: 40 })
    shape(c, hairline(c), c.M, ry + rh - 8, inner(c), 2)
  })
}

/** The chart beside a scorecard panel: the first series against the second as a percentage with its bullet graph (else the chart's own readings), the takeaway at the foot. */
function chartQtl(c: Ctx, s: C<'chart'>) {
  const y = qtlHead(c, s.title)
  const pw = 480, cw = inner(c) - pw - 44
  chartEl(c, s, c.M, y, cw, c.bottom - y)
  const x = c.M + cw + 44, h = c.bottom - y
  const face = pal(c).surface
  shape(c, face, x, y, pw, h, { stroke: hairline(c), strokeWidth: 2, animate: 'card' })
  shape(c, qMark(c), x, y, 8, 90, { animate: false })
  const ix = x + 40, iw = pw - 80
  const s0 = s.series[0], s1 = s.series[1]
  const sum = (v: number[]) => v.reduce((a, b) => a + b, 0)
  const ratio = !isPie(s) && s0 && s1 && sum(s1.values) > 0 ? sum(s0.values) / sum(s1.values) : undefined
  let ty = y + 36
  if (ratio !== undefined) {
    text(c, 'caption', [para(`${s0!.name} ÷ ${s1!.name}`)], ix, ty, iw, 64, 18, { color: inkOn(c, face), weight: 700, animate: false, min: 16 })
    text(c, 'metric', [para(`${Math.round(ratio * 100)}%`)], ix, ty + 68, iw, 110, 100, { color: qMark(c), animate: false, min: 48 })
    bulletGraph(c, ix, ty + 196, iw, 46, ratio / 1.5, 1 / 1.5)
    ty += 290
  } else {
    readings(s).slice(0, 3).forEach((r, i) => {
      kick(c, r.label, ix, ty, iw, inkOn(c, face))
      text(c, 'metric', [para(r.value)], ix, ty + 40, iw, 70, 56, { color: r.delta ? qMark(c) : inkOn(c, face), animate: false, min: 30 })
      ty += 122
      if (i < 2) shape(c, hairline(c), ix, ty - 12, iw, 2)
    })
    ty += 6
  }
  if (c.bottom - ty > 60) text(c, 'body', [para(s.takeaway)], ix, ty, iw, c.bottom - ty - 28, 20, { color: inkOn(c, face), animate: 'body', min: 16 })
}

/** A league table: graphite header, and the attainment column (the last one made of percentages) coloured by band: at or over 100%, 90-99%, under 90%; a key under it. */
function tableQtl(c: Ctx, s: C<'table'>) {
  const y = qtlHead(c, s.title)
  const cols = [...s.header.keys()].reverse()
  const pc = cols.find((col) => col > 0 && s.rows.every((r) => pct(r[col] ?? '') !== undefined))
  const keyH = pc !== undefined ? 70 : 0
  const fit = tableFit(s, c.bottom - y - keyH, inner(c))
  const head = solid(P(c))
  const face = pal(c).surface
  const band = [tint(c, qBar(c), 0.62), tint(c, qBar(c), 0.86), tint(c, qMark(c), 0.78)]
  const which = (v: number) => (v >= 100 ? 0 : v >= 90 ? 1 : 2)
  const highlights = pc !== undefined ? s.rows.map((r, row) => ({ row, column: pc, fill: band[which(pct(r[pc]!)!)]! })) : []
  tbl(c, s, c.M, y, inner(c), fit.h, { fontSize: fit.fontSize, columnWidths: fit.columnWidths, headerFill: head, headerColor: inkOn(c, head), rowFill: face, altRowFill: mix(face, qBar(c), 0.05), textColor: inkOn(c, face), borderColor: hairline(c), highlights })
  if (pc === undefined) return
  const ky = Math.min(y + fit.h + 26, c.bottom - 40)
  ;['≥ 100%', '90–99%', '< 90%'].forEach((lab, i) => {
    const kx = c.M + i * 260
    shape(c, band[i]!, kx, ky + 4, 32, 32, { radius: 4, stroke: hairline(c), strokeWidth: 2, animate: false })
    text(c, 'caption', [para(lab)], kx + 46, ky, 200, 40, 18, { color: 'textSecondary', valign: 'middle', animate: false, min: 16 })
  })
}

/** Pipeline by stage as bars over a grey track, each as long as its figure against the first stage; the conversion from the stage before on the right, the detail under the bar. */
function funnelQtl(c: Ctx, s: C<'funnel'>) {
  const y = qtlHead(c, s.title)
  const n = s.stages.length
  const vals = s.stages.map((st) => (st.value ? num(st.value) : NaN))
  const ok = vals.every((v) => Number.isFinite(v) && v >= 0) && vals[0]! > 0
  const fr = ok ? vals.map((v) => Math.max(0.05, v / vals[0]!)) : s.stages.map((_, i) => 1 - (i * 0.7) / Math.max(1, n - 1))
  const lw = 440, convW = 150
  const bx = c.M + lw + 30, bw = inner(c) - lw - 30 - convW - 20
  const rh = Math.min(170, (c.bottom - y) / n)
  s.stages.forEach((st, i) => {
    const ry = y + i * rh
    const barH = Math.round(rh * 0.42)
    text(c, 'heading', [para(st.label)], c.M, ry, lw, rh - 16, 28, { valign: 'middle', animate: 'body', min: 20 })
    shape(c, mix(qBar(c), c.bodyBg, 0.9), bx, ry + 6, bw, barH, { decorative: true })
    const fill = solid(i === n - 1 ? qMark(c) : qBar(c))
    const fw = Math.max(12, bw * Math.min(1, fr[i]!))
    shape(c, fill, bx, ry + 6, fw, barH, { animate: 'card' })
    if (st.value) {
      const need = st.value.length * 0.62 * 40 + 40
      const inside = fw >= need
      text(c, 'metric', [para(st.value)], inside ? bx + 20 : bx + fw + 16, ry + 6, inside ? fw - 30 : Math.max(120, bw - fw - 20), barH, 40, { color: inside ? onBg(c, fill) : ink(c), valign: 'middle', animate: false, min: 20 })
    }
    if (st.detail) text(c, 'caption', [para(st.detail)], bx, ry + barH + 12, bw, rh - barH - 24, 20, { color: 'textSecondary', animate: false, min: 18 })
    if (ok && i > 0 && vals[i - 1]! > 0) {
      shape(c, qMark(c), c.W - c.M - convW, ry + 6, 6, barH, { decorative: true })
      text(c, 'metric', [para(`${Math.round((vals[i]! / vals[i - 1]!) * 100)}%`)], c.W - c.M - convW + 18, ry + 6, convW - 18, barH, 36, { color: qMark(c), valign: 'middle', animate: false, min: 20 })
    }
  })
}

/** Why we won and why we lost: two ledgers under thick rules (graphite, magenta), each reason on its own ruled line led by a filled or an open square. */
const compQtlFits = (c: Ctx, s: C<'comparison'>) => {
  if (!wide(c)) return false
  const w = (inner(c) - 64) / 2 - 62
  const room = c.bottom - (c.M + 176) - 120
  return [s.left, s.right].every((sd) => sd.bullets.reduce((a, b) => a + textNeed(c, 'body', [para(b)], w, 17) + 22, 0) <= room)
}
function compQtl(c: Ctx, s: C<'comparison'>) {
  const y = qtlHead(c, s.title)
  const g = 64, w = (inner(c) - g) / 2
  const m = Math.max(s.left.bullets.length, s.right.bullets.length)
  const rh = Math.min(140, (c.bottom - y - 120) / m)
  ;[s.left, s.right].forEach((sd, i) => {
    const x = c.M + i * (w + g)
    const col = i ? qMark(c) : qBar(c)
    shape(c, col, x, y, w, 12, { animate: 'accent' })
    text(c, 'heading', [para(sd.heading)], x, y + 24, w, 80, 32, { color: col, valign: 'middle' })
    sd.bullets.forEach((b, j) => {
      const ry = y + 120 + j * rh
      shape(c, i ? c.bodyBg : col, x + 4, ry + 22, 26, 26, { stroke: col, strokeWidth: 4, animate: false })
      text(c, 'body', [para(b)], x + 62, ry + 8, w - 62, rh - 18, 22, { valign: 'top', animate: 'body', min: 18 })
      shape(c, hairline(c), x, ry + rh - 6, w, 2)
    })
  })
}

/** The quarter as a Gantt staircase: a ruled grid, one bar per step moving right, the bar holding the step, its detail beside it (right of the bar early on, left of it later). */
function timelineQtl(c: Ctx, s: C<'timeline'>) {
  const y = qtlHead(c, s.title)
  const n = s.steps.length
  const colW = inner(c) / n
  const barW = Math.min(inner(c), Math.max(colW * 1.2, 340))
  const top = y + 30
  const rh = (c.bottom - top) / n
  for (let i = 0; i <= n; i++) shape(c, hairline(c), c.M + i * colW - 1, y, 2, c.bottom - y, { decorative: true })
  for (let i = 0; i <= n * 4; i++) shape(c, mix(qBar(c), c.bodyBg, 0.6), c.M + (i * colW) / 4 - 1, y, 2, i % 4 ? 10 : 20, { decorative: true })
  s.steps.forEach((st, i) => {
    const ry = top + i * rh
    const bh = Math.min(76, rh - 16)
    const x = Math.min(c.M + i * colW, c.W - c.M - barW)
    const fill = solid(i === n - 1 ? qMark(c) : qBar(c))
    shape(c, fill, x, ry + (rh - bh) / 2, barW, bh, { radius: 6, animate: 'card' })
    text(c, 'heading', [para(st.label)], x + 20, ry + (rh - bh) / 2, barW - 40, bh, 24, { color: onBg(c, fill), valign: 'middle', min: 18 })
    const right = c.W - c.M - (x + barW) >= x - c.M
    const dx = right ? x + barW + 24 : c.M, dw = right ? c.W - c.M - dx : x - 24 - c.M
    text(c, 'body', [para(st.detail)], dx, ry + 4, dw, rh - 8, 20, { color: 'textSecondary', align: right ? 'left' : 'right', valign: 'middle', animate: false, min: 18 })
  })
}

/** The picture bleeds off the right edge with the target tick on its edge; the points as numbered lines with a mini bullet graph each. */
function splitQtl(c: Ctx, s: C<'split-image-text'>) {
  const px = Math.round(c.W * 0.57)
  contentImage(c, s, px, 0, c.W - px, c.H, 0)
  shape(c, qMark(c), px - 6, c.H * 0.18, 12, 150, { decorative: true })
  const w = px - c.M - 70
  const y = qtlHead(c, s.title, { w })
  const n = s.bullets.length
  const rh = Math.min(160, (c.bottom - y) / n)
  s.bullets.forEach((b, i) => {
    const ry = y + i * rh
    text(c, 'metric', [para(n2(i))], c.M, ry, 90, 56, 34, { color: qBar(c), animate: false })
    bulletGraph(c, c.M, ry + 62, 80, 22, undefined, 0.75, false)
    text(c, 'body', [para(b)], c.M + 120, ry, w - 120, rh - 18, 26, { valign: 'middle', animate: 'body', min: 20 })
    shape(c, hairline(c), c.M + 120, ry + rh - 8, w - 120, 2)
  })
}

// ═══════════════════════════ BATTLECARD (dark) ═══════════════════════════

/** the gold of the card frames (the design's primary) and the red of the pips (its accent), as they read on the body */
const gold = (c: Ctx) => visible(c, P(c), A(c))
const red = (c: Ctx) => visible(c, A(c), P(c))
const pip = (c: Ctx, cx: number, cy: number, r: number, fill: string) => shape(c, fill, cx - r, cy - r, 2 * r, 2 * r, { shape: 'polygon', points: DIAMOND, decorative: true })
/** a playing card: a raised face, a gold frame and a thin inner frame, a red diamond pip in two corners */
function bcdCard(c: Ctx, x: number, y: number, w: number, h: number, o: { edge?: string; face?: string; pips?: boolean } = {}) {
  const face = o.face ?? raise(c, 0.07)
  shape(c, face, x, y, w, h, { radius: 22, stroke: o.edge ?? mix(gold(c), c.bodyBg, 0.4), strokeWidth: 3, animate: 'card' })
  shape(c, 'none', x + 12, y + 12, w - 24, h - 24, { radius: 14, stroke: mix(gold(c), face, 0.72), strokeWidth: 2, decorative: true })
  if (o.pips !== false) {
    pip(c, x + 30, y + 30, 14, red(c))
    pip(c, x + w - 30, y + h - 30, 14, red(c))
  }
  return face
}
/** a red diamond, the title, a gold rule with a short heavy run: returns where the body starts */
function bcdHead(c: Ctx, title: string, o: { x?: number; w?: number } = {}): number {
  const x = o.x ?? c.M, w = o.w ?? inner(c)
  pip(c, x + 16, c.M + 70, 16, red(c))
  text(c, 'title', [para(title)], x + 52, c.M - 10, w - 52, 140, 58, { valign: 'middle', min: 32 })
  shape(c, mix(gold(c), c.bodyBg, 0.55), x, c.M + 142, w, 2)
  shape(c, gold(c), x, c.M + 139, 120, 8, { animate: 'accent' })
  return c.M + 142 + 38
}
/** four suits for four cards: diamond, disc, spade-like triangle, square */
function suit(c: Ctx, i: number, cx: number, cy: number, r: number, fill: string) {
  const o = { decorative: true as const }
  if (i % 4 === 0) shape(c, fill, cx - r, cy - r, 2 * r, 2 * r, { shape: 'polygon', points: DIAMOND, ...o })
  else if (i % 4 === 1) shape(c, fill, cx - r * 0.85, cy - r * 0.85, 1.7 * r, 1.7 * r, { shape: 'ellipse', ...o })
  else if (i % 4 === 2) shape(c, fill, cx - r, cy - r, 2 * r, 2 * r, { shape: 'polygon', points: [[0.5, 0], [1, 0.86], [0, 0.86]], ...o })
  else shape(c, fill, cx - r * 0.78, cy - r * 0.78, 1.56 * r, 1.56 * r, { radius: 4, ...o })
}

/** A fanned hand of three cards on the right, the front one holding the picture (without one, a large red diamond in a gold ring); the title on the left. */
function coverBcd(c: Ctx, s: Cover) {
  const cw = 430, ch = 620
  const fx = c.W - c.M - cw - 160, fy = c.H / 2 - ch / 2 + 10
  shape(c, raise(c, 0.05), fx - 170, fy + 20, cw, ch, { radius: 22, rotation: -14, stroke: mix(gold(c), c.bodyBg, 0.5), strokeWidth: 3, decorative: true })
  shape(c, raise(c, 0.09), fx + 160, fy + 10, cw, ch, { radius: 22, rotation: 12, stroke: mix(gold(c), c.bodyBg, 0.5), strokeWidth: 3, decorative: true })
  const face = bcdCard(c, fx, fy, cw, ch, { edge: gold(c) })
  if (c.photo) picture(c, c.photo, fx + 50, fy + 56, cw - 100, ch - 112, { radius: 12 })
  else {
    ring(c, fx + cw / 2, fy + ch / 2, 120, gold(c), 4)
    shape(c, solid(red(c)), fx + cw / 2 - 90, fy + ch / 2 - 90, 180, 180, { shape: 'polygon', points: DIAMOND, animate: 'accent' })
  }
  void face
  const tw = fx - 250 - c.M - 30
  const bar = Math.round(c.H * 0.6)
  pip(c, c.M + 20, c.H * 0.16, 20, red(c))
  text(c, 'title', [para(s.title)], c.M, c.H * 0.2, tw, bar - 30 - c.H * 0.2, 84, { valign: 'bottom', min: 44 })
  shape(c, gold(c), c.M, bar, 150, 8, { animate: 'accent' })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, bar + 36, tw, 150, 28, { color: 'textSecondary', animate: 'body' })
}

/** How to spot them: the picture as the art of a tall card; the signs on the right, each led by a red pip over a gold hairline. */
function splitBcd(c: Ctx, s: C<'split-image-text'>) {
  const cw = Math.round(inner(c) * 0.36), ch = c.bottom - c.M
  bcdCard(c, c.M, c.M, cw, ch)
  contentImage(c, s, c.M + 52, c.M + 52, cw - 104, ch - 104, 12)
  const x = c.M + cw + 72, w = c.W - c.M - x
  const y = bcdHead(c, s.title, { x, w })
  const n = s.bullets.length
  const rh = Math.min(160, (c.bottom - y) / n)
  s.bullets.forEach((b, i) => {
    const ry = y + i * rh
    pip(c, x + 14, ry + Math.min(rh / 2, 40), 12, red(c))
    text(c, 'body', [para(b)], x + 50, ry, w - 50, rh - 14, 24, { valign: rh > 120 ? 'top' : 'middle', animate: 'body', min: 18 })
    if (i < n - 1) shape(c, mix(gold(c), c.bodyBg, 0.7), x + 50, ry + rh - 6, w - 50, 2)
  })
}

/** Where we win, where they win: two cards face to face, a red medallion with crossed swords between them. */
function compBcd(c: Ctx, s: C<'comparison'>) {
  const y = bcdHead(c, s.title)
  const g = 150, w = (inner(c) - g) / 2, room = c.bottom - y
  const need = Math.max(...[s.left, s.right].map((sd) => textNeed(c, 'body', sd.bullets.map((b) => para(b, 'bullet')), w - 112, 26)))
  const h = Math.round(Math.min(room, Math.max(room * 0.74, 200 + need))), lift = Math.round((room - h) * 0.35)
  ;[s.left, s.right].forEach((sd, i) => {
    const x = c.M + i * (w + g), top = y + lift
    const face = bcdCard(c, x, top, w, h, i ? {} : { edge: gold(c) })
    text(c, 'heading', [para(sd.heading)], x + 60, top + 44, w - 120, 84, 34, { color: i ? red(c) : gold(c), valign: 'middle' })
    shape(c, mix(gold(c), face, 0.65), x + 60, top + 140, w - 120, 2)
    text(c, 'body', sd.bullets.map((b) => para(b, 'bullet')), x + 56, top + 166, w - 112, h - 214, 26, { byParagraph: true, color: inkOn(c, face), min: 20 })
  })
  const mx = c.M + w + g / 2, my = y + lift + h / 2
  const f = solid(red(c))
  shape(c, f, mx - 62, my - 62, 124, 124, { shape: 'ellipse', stroke: gold(c), strokeWidth: 4, animate: 'accent' })
  const fg = onBg(c, f)
  seg(c, mx - 30, my - 30, mx + 30, my + 30, fg, 9)
  seg(c, mx + 30, my - 30, mx - 30, my + 30, fg, 9)
  shape(c, fg, mx - 34, my + 18, 22, 8, { rotation: 45, decorative: true })
  shape(c, fg, mx + 12, my + 18, 22, 8, { rotation: -45, decorative: true })
}

/** Head to head: the table inside a gold-framed card, a gold header row, the second column (ours) tinted gold. */
function tableBcd(c: Ctx, s: C<'table'>) {
  const y = bcdHead(c, s.title)
  const px = 60, py = 50
  const fit = tableFit(s, c.bottom - y - 2 * py, inner(c) - 2 * px)
  const face = bcdCard(c, c.M, y, inner(c), fit.h + 2 * py)
  const head = solid(gold(c))
  const ours = mix(gold(c), face, 0.8)
  const highlights = s.header.length > 2 ? s.rows.map((_, row) => ({ row, column: 1, fill: ours })) : []
  tbl(c, s, c.M + px, y + py, inner(c) - 2 * px, fit.h, { fontSize: fit.fontSize, columnWidths: fit.columnWidths, headerFill: head, headerColor: inkOn(c, head), rowFill: face, altRowFill: mix(face, '#FFFFFF', 0.04), textColor: inkOn(c, face), borderColor: mix(gold(c), face, 0.8), highlights })
}

/** The record: the chart on a card; beside it a stat block like the back of a trading card, each reading with a gold bar (as long as the figure against the largest), the takeaway in italics. */
function chartBcd(c: Ctx, s: C<'chart'>) {
  const y = bcdHead(c, s.title)
  const cw = Math.round(inner(c) * 0.62), h = c.bottom - y
  bcdCard(c, c.M, y, cw, h)
  chartEl(c, s, c.M + 56, y + 48, cw - 112, h - 96)
  const x = c.M + cw + 60, w = c.W - c.M - x
  const items = readings(s)
  const top = Math.max(1, ...items.filter((r) => !r.delta).map((r) => Math.abs(r.raw)))
  let ty = y + 6
  items.forEach((r) => {
    kick(c, r.label, x, ty, w * 0.6, 'textSecondary')
    text(c, 'metric', [para(r.value)], x + w * 0.4, ty - 8, w * 0.6, 56, 48, { color: r.delta ? red(c) : gold(c), align: 'right', animate: false, min: 26 })
    shape(c, raise(c, 0.12), x, ty + 60, w, 14, { radius: 7, decorative: true })
    if (!r.delta) shape(c, gold(c), x, ty + 60, Math.max(14, (w * Math.abs(r.raw)) / top), 14, { radius: 7, animate: 'card' })
    else shape(c, red(c), x, ty + 60, Math.max(14, Math.min(w, (w * Math.abs(r.raw)) / 100)), 14, { radius: 7, animate: 'card' })
    ty += 118
  })
  if (c.bottom - ty > 70) text(c, 'body', [{ runs: [{ text: s.takeaway, italic: true }] }], x, ty + 10, w, c.bottom - ty - 10, 22, { animate: 'body', min: 18 })
}

/** The figures as cards dealt in a row: an index number in the corner, the figure large in gold (the first card's frame in gold too), a red rule, the label and the detail. */
function metricsBcd(c: Ctx, s: C<'metrics'>) {
  const y = bcdHead(c, s.title)
  const n = s.metrics.length, g = 30, cw = (inner(c) - g * (n - 1)) / n
  const room = c.bottom - y
  const need = Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'body', [para(m.detail)], cw - 96, 20) : 0)))
  const h = Math.round(Math.min(room, Math.max(room * 0.8, 400 + need))), lift = Math.round((room - h) * 0.35)
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + g), top = y + lift
    const face = bcdCard(c, x, top, cw, h, i === 0 ? { edge: gold(c) } : {})
    text(c, 'caption', [para(n2(i))], x + cw - 110, top + 22, 80, 40, 18, { color: gold(c), align: 'right', weight: 700, animate: false })
    text(c, 'metric', [para(m.value)], x + 40, top + 80, cw - 80, 150, 120, { color: i === 0 ? gold(c) : inkOn(c, face), align: 'center', valign: 'middle', animate: false, min: 40 })
    shape(c, red(c), x + cw / 2 - 40, top + 250, 80, 6, { animate: false })
    text(c, 'heading', [para(m.label)], x + 40, top + 276, cw - 80, 96, 28, { align: 'center', valign: 'top', color: inkOn(c, face), animate: 'body', min: 20 })
    if (m.detail) text(c, 'body', [para(m.detail)], x + 48, top + 380, cw - 96, h - 420, 20, { align: 'center', color: 'textSecondary', animate: false, min: 20 })
  })
}

/** Four objections as four cards in two rows, each marked by its own suit; the heading in gold, the answers under it; the axes (when given) above the grid. */
const matrixBcdFits = (c: Ctx, s: C<'matrix'>) => {
  if (!wide(c)) return false
  const qw = (inner(c) - 28) / 2, qh = (c.bottom - (c.M + 180) - 28 - (s.xLabel || s.yLabel ? 44 : 0)) / 2
  return s.quadrants.every((q) => textNeed(c, 'body', q.bullets.map((b) => para(b, 'bullet')), qw - 136, 17) <= qh - 120)
}
function matrixBcd(c: Ctx, s: C<'matrix'>) {
  let y = bcdHead(c, s.title)
  const axes = [s.yLabel, s.xLabel].filter(Boolean).join('  ×  ')
  if (axes) { kick(c, axes, c.M, y - 22, inner(c), gold(c), 'right'); y += 44 }
  const g = 28, qw = (inner(c) - g) / 2, qh = (c.bottom - y - g) / 2
  s.quadrants.forEach((q, i) => {
    const x = c.M + (i % 2) * (qw + g), top = y + Math.floor(i / 2) * (qh + g)
    const face = bcdCard(c, x, top, qw, qh, { pips: false })
    suit(c, i, x + 54, top + 58, 24, i % 2 ? gold(c) : red(c))
    text(c, 'heading', [para(q.heading)], x + 100, top + 26, qw - 136, 64, 28, { color: gold(c), valign: 'middle', min: 20 })
    text(c, 'body', q.bullets.map((b) => para(b, 'bullet')), x + 100, top + 100, qw - 136, qh - 120, 22, { byParagraph: true, color: inkOn(c, face), min: 20 })
  })
}

/** The talk track dealt as a cascade: one card per step, each a little lower than the last, a big gold index, the step and what to say. */
function processBcd(c: Ctx, s: C<'process'>) {
  const y = bcdHead(c, s.title)
  const n = s.steps.length, g = 24, cw = (inner(c) - g * (n - 1)) / n
  const drop = 30
  const ch = c.bottom - y - drop * (n - 1)
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + g), top = y + i * drop
    const face = bcdCard(c, x, top, cw, ch, { pips: false, ...(i === n - 1 ? { edge: gold(c) } : {}) })
    pip(c, x + cw - 34, top + ch - 34, 14, red(c))
    text(c, 'metric', [para(String(i + 1))], x + 34, top + 24, 110, 96, 80, { color: gold(c), animate: false })
    text(c, 'heading', [para(st.label)], x + 36, top + 128, cw - 72, 110, 24, { valign: 'top', color: inkOn(c, face), animate: 'body', min: 18 })
    shape(c, mix(gold(c), face, 0.6), x + 36, top + 246, 60, 3)
    text(c, 'body', [para(st.detail)], x + 36, top + 266, cw - 72, ch - 310, 20, { color: inkOn(c, face), animate: false, min: 16 })
  })
}

// ── registry ─────────────────────────────────────────────────────────────────
export const SALES: R5Set = {
  variants: {
    'split-image-text': { 'payb-voice': { draw: splitPayb, ...W }, 'qtl-field': { draw: splitQtl, ...W }, 'bcd-scout': { draw: splitBcd, ...W } },
    'big-number': { 'payb-cost': { draw: bigPayb, own: true, ...W } },
    comparison: { 'payb-bridge': { draw: compPayb, ...W }, 'qtl-winloss': { draw: compQtl, fits: compQtlFits }, 'bcd-versus': { draw: compBcd, ...W } },
    pillars: { 'payb-goals': { draw: pillarsPayb, ...W } },
    chart: { 'payb-breakeven': { draw: chartPayb, ...W }, 'qtl-vsquota': { draw: chartQtl, ...W }, 'bcd-record': { draw: chartBcd, ...W } },
    table: { 'payb-roi': { draw: tablePayb, ...W }, 'qtl-league': { draw: tableQtl, ...W }, 'bcd-matchup': { draw: tableBcd, ...W } },
    pricing: { 'payb-steps': { draw: pricingPayb, fits: pricingPaybFits } },
    timeline: { 'payb-map': { draw: timelinePayb, ...W }, 'qtl-weeks': { draw: timelineQtl, ...W } },
    agenda: { 'qtl-index': { draw: agendaQtl, ...W } },
    metrics: { 'qtl-bullets': { draw: metricsQtl, ...W }, 'bcd-tally': { draw: metricsBcd, ...W } },
    funnel: { 'qtl-stages': { draw: funnelQtl, ...W } },
    matrix: { 'bcd-objections': { draw: matrixBcd, fits: matrixBcdFits } },
    process: { 'bcd-deal': { draw: processBcd, ...W } },
  } as never,
  covers: { 'payb-curve': { draw: coverPayb, ...W }, 'qtl-gauge': { draw: coverQtl, ...W }, 'bcd-hand': { draw: coverBcd, ...W } },
}
