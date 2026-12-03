import type { SlideContent } from '@prompttoppt/validation'
import { accentOn, chartEl, contentImage, emphasised, header, hairline, hug, initialsOf, inkOn, inkPanel, inner, k, kick, mix, n2, onBg, para, picture, shape, solid, strong, tableEl, text, textNeed, tint, withUnit, fmt, type Cover, type Ctx, type R5Set } from './kit'

/**
 * Round 6 (marketing): the compositions of this category's three new templates (docs/TEMPLATE_REDESIGN_PLAN.md "Round 6"):
 *  · Flight Plan (fp-): a campaign plan as a boarding pass: ticket stubs with perforations and notches, barcodes, a departure board, luggage tags, a flight route, an aircraft window
 *  · Feed Report (fd-): a social and content report built like a feed: story rings, post cards with reactions, a comment thread, reels, a phone
 *  · Mixdown (mx-): a channel-mix review on a mixing desk: rack panels with screws, faders, knobs, LED meters, tape-label scribble strips, a signal chain, DAW tracks
 * All need a wide (16:9) canvas; elsewhere each slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type P = ReturnType<typeof para>
const wide = (c: Ctx) => c.W >= c.H * 1.6
const W = { fits: wide }
const bullets = (b: string[]) => b.map((x) => para(x, 'bullet'))
/** the height a block of body text needs at the smallest size the fitter may use (24 px), so a composition only takes a slide whose words it can hold */
const need24 = (c: Ctx, ps: P[], w: number) => textNeed(c, 'body', ps, w, 17)
const need20 = (c: Ctx, ps: P[], w: number) => textNeed(c, 'caption', ps, w, 16)
/** where header() leaves the body to start, by the design's header style (the fits checks run before anything is drawn) */
const HEAD: Record<string, number> = { underline: 196, rule: 187, side: 176, dot: 166, accent: 178, duo: 178, italic: 194, none: 176 }
const hy = (c: Ctx) => c.M + (HEAD[c.style.header] ?? 210)

// ── shared helpers ───────────────────────────────────────────────────────────

/** a thin line between two points (a rotated bar) */
function seg(c: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, th = 3, opacity = 1) {
  const len = Math.hypot(x2 - x1, y2 - y1)
  const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2
  shape(c, color, cx - len / 2, cy - th / 2, len, th, { rotation: (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI, opacity, decorative: true })
}
const ringAt = (c: Ctx, cx: number, cy: number, r: number, color: string, th = 3, opacity = 1) => shape(c, 'none', cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', stroke: color, strokeWidth: th, opacity, decorative: true })
const dotAt = (c: Ctx, cx: number, cy: number, r: number, fill: string, opacity = 1) => shape(c, fill, cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', opacity, decorative: true })

/** a table's text size chosen to fill the room (the renderer sets a row's height from its text, about 2.3 times the size), at 26-52 */
const ROW = 2.3
function tblSize(s: C<'table'>, room: number) {
  const rows = s.rows.length + 1, cols = s.header.length
  const fontSize = Math.max(26, Math.floor(Math.min(rows <= 5 ? (cols <= 4 ? 50 : 40) : cols <= 3 ? 44 : cols === 4 ? 40 : 34, room / (rows * ROW))))
  const h = Math.round(rows * fontSize * ROW)
  return { fontSize, h, rh: h / rows }
}
/** the largest figure of each numeric column (a column of years has no largest) */
function maxHi(s: C<'table'>, fill: string) {
  const out: { row: number; column: number; fill: string }[] = []
  for (let col = 1; col < s.header.length; col++) {
    const vals = s.rows.map((r) => (/^[-+$€£₹]?\d[\d,.]*\s?[%KMBkx]?$/.test((r[col] ?? '').trim()) ? qty(r[col] ?? '') : NaN))
    if (vals.filter(Number.isFinite).length < 2 || s.rows.every((r) => /^(19|20)\d\d$/.test((r[col] ?? '').trim()))) continue
    const best = vals.reduce((bi, v, i) => (Number.isFinite(v) && (bi < 0 || v > vals[bi]!) ? i : bi), -1)
    if (best >= 0) out.push({ row: best, column: col, fill })
  }
  return out
}
/** three readings from the chart's own figures: a trend (first, latest, change) for a line or area, else the highest, the lowest and the average */
type Reading = { label: string; value: string; delta?: boolean }
function readings(s: C<'chart'>): Reading[] {
  const v = s.series[0]?.values ?? []
  if (!v.length) return []
  const u = (x: number) => withUnit(fmt(x), s.unit)
  const L = (i: number) => s.labels[i] ?? ''
  if ((s.chartType === 'line' || s.chartType === 'area') && v.length > 1) {
    const last = v.length - 1
    const ch = v[0] !== 0 ? ((v[last]! - v[0]!) / Math.abs(v[0]!)) * 100 : undefined
    return [{ label: L(0), value: u(v[0]!) }, { label: L(last), value: u(v[last]!) }, ...(ch !== undefined ? [{ label: `${L(0)} → ${L(last)}`, value: `${ch >= 0 ? '+' : '−'}${Math.abs(Math.round(ch))}%`, delta: true }] : [])]
  }
  const hi = v.indexOf(Math.max(...v)), lo = v.indexOf(Math.min(...v))
  const avg = v.reduce((a, b) => a + b, 0) / v.length
  const parts = s.chartType === 'pie' || s.chartType === 'doughnut' // shares of a whole: the largest and the smallest slice (an average of shares says nothing)
  return [{ label: L(hi), value: u(v[hi]!) }, { label: L(lo), value: u(v[lo]!), delta: parts }, ...(parts ? [] : [{ label: 'avg', value: u(avg), delta: true }])]
}
/** a figure with its size word or letter ("42M", "164K", "$1.2bn", "2,400") as a number, for comparing stages; NaN when it is not one */
function qty(v: string) {
  const m = v.replace(/,/g, '').match(/(-?\d+(?:\.\d+)?)\s*(k|m|b|bn|thousand|million|billion)?\b/i)
  if (!m) return NaN
  const u = (m[2] ?? '').toLowerCase()
  return Number(m[1]) * (u === 'k' || u === 'thousand' ? 1e3 : u === 'm' || u === 'million' ? 1e6 : u === 'b' || u === 'bn' || u === 'billion' ? 1e9 : 1)
}
/** a barcode: bars of a fixed rhythm across the box */
function barcode(c: Ctx, x: number, y: number, w: number, h: number, color: string) {
  const R = [3, 7, 2, 4, 9, 2, 5, 3, 8, 2, 4, 6, 2, 10, 3, 5, 2, 7, 3, 4]
  let xx = x, i = 0
  while (xx < x + w - 4) {
    const bw = Math.min(R[i % R.length]!, x + w - xx)
    if (i % 2 === 0) shape(c, color, xx, y, bw, h, { decorative: true })
    xx += bw + 4
    i++
  }
}

// ═══════════════════════════ FLIGHT PLAN (light) ═══════════════════════════

const PLANE: [number, number][] = [[0, 0.42], [0.36, 0.42], [0.16, 0], [0.32, 0], [0.62, 0.42], [0.9, 0.42], [1, 0.5], [0.9, 0.58], [0.62, 0.58], [0.32, 1], [0.16, 1], [0.36, 0.58], [0, 0.58]]
const plane = (c: Ctx, cx: number, cy: number, size: number, color: string, rotation = 0) => shape(c, color, cx - size / 2, cy - size / 2, size, size, { shape: 'polygon', points: PLANE, rotation, decorative: true })
const perf = (c: Ctx) => mix(k(c).textSecondary, k(c).surface, 0.55)

/** A ticket: a soft shadow, a white face, a stub on the right behind a row of perforations, with round notches cut at both ends of the tear line. Returns the tear line's x. */
function ticket(c: Ctx, x: number, y: number, w: number, h: number, stubW: number, stubFill?: string) {
  shape(c, k(c).textPrimary, x + 8, y + 12, w, h, { opacity: 0.08, radius: 18, decorative: true })
  shape(c, k(c).surface, x, y, w, h, { radius: 18, stroke: hairline(c), strokeWidth: 2, animate: 'card' })
  const px = x + w - stubW
  if (stubFill) {
    shape(c, stubFill, px, y, stubW, h, { radius: 18, animate: false })
    shape(c, stubFill, px, y, 36, h, { animate: false })
  }
  for (let yy = y + 34; yy < y + h - 34; yy += 24) shape(c, stubFill ? c.bodyBg : perf(c), px - 3, yy, 6, 12, { radius: 3, decorative: true })
  shape(c, c.bodyBg, px - 22, y - 22, 44, 44, { shape: 'ellipse', decorative: true })
  shape(c, c.bodyBg, px - 22, y + h - 22, 44, 44, { shape: 'ellipse', decorative: true })
  return px
}

/** A boarding pass across the slide: a route line with a plane over the title, a barcode at the foot; the stub holds the picture, the initials as the gate code and a second barcode. */
function coverBoarding(c: Ctx, s: Cover) {
  const x = c.M, y = Math.round(c.M * 1.1), w = inner(c), h = c.H - 2 * y
  const stubW = Math.round(w * 0.3)
  const stub = solid(k(c).primary)
  const px = ticket(c, x, y, w, h, stubW, stub)
  const ry = y + 92, rx0 = x + 80, rx1 = px - 80
  dotAt(c, rx0 + 12, ry, 12, strong(c))
  for (let xx = rx0 + 42; xx < rx1 - 100; xx += 34) shape(c, perf(c), xx, ry - 2, 18, 4, { radius: 2, decorative: true })
  plane(c, rx1 - 66, ry, 52, k(c).accent)
  ringAt(c, rx1 - 12, ry, 12, strong(c), 4)
  const tw = px - x - 160
  text(c, 'title', [emphasised(s.title, strong(c))], x + 80, y + 150, tw, Math.round(h * 0.5), 88, { valign: 'bottom' })
  const ty = y + 150 + Math.round(h * 0.5)
  shape(c, solid(k(c).accent), x + 80, ty + 24, 120, 8, { animate: 'accent' })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], x + 80, ty + 54, tw, 100, 28, { color: 'textSecondary', animate: 'body' })
  barcode(c, x + 80, y + h - 96, Math.min(460, tw), 52, k(c).textPrimary)
  const sx = px + 44, sw = stubW - 88, fg = onBg(c, stub)
  const phH = Math.round(h * 0.56)
  if (c.photo) picture(c, c.photo, sx, y + 44, sw, phH, { radius: 12 })
  else {
    ringAt(c, sx + sw / 2, y + 44 + phH / 2, Math.min(sw, phH) * 0.42, fg, 4, 0.5)
    plane(c, sx + sw / 2, y + 44 + phH / 2, Math.min(sw, phH) * 0.5, fg, -20)
  }
  text(c, 'metric', [para(initialsOf(s.title))], sx, y + 64 + phH, sw, 130, 110, { color: fg, animate: false })
  barcode(c, sx, y + h - 96, sw, 52, fg)
}

/** The chart on a ticket; the stub carries the readings (from the chart's own figures) and the takeaway. */
function chartStub(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  const h = c.bottom - y
  const stubW = Math.round(inner(c) * 0.3)
  const stub = solid(k(c).primary)
  const px = ticket(c, c.M, y, inner(c), h, stubW, stub)
  chartEl(c, s, c.M + 40, y + 36, px - c.M - 80, h - 72)
  const x = px + 44, w = stubW - 88, fg = onBg(c, stub)
  const its = readings(s)
  its.forEach((r, i) => {
    const ry = y + 34 + i * 118
    kick(c, r.label, x, ry, w, fg)
    text(c, 'metric', [para(r.value)], x, ry + 38, w, 70, 56, { color: r.delta ? accentOn(c, stub) : fg, animate: false })
  })
  const ty = y + 34 + its.length * 118 + 8
  shape(c, mix(fg, stub, 0.6), x, ty, w, 2)
  text(c, 'body', [para(s.takeaway)], x, ty + 22, w, c.bottom - ty - 50, 22, { color: fg, animate: 'body' })
}

/** A departure board: the table on a dark panel, the header in the signal colour, each row a tile, a row of lamps across the top. */
function tableBoard(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const pad = 30, top = 52
  const t = tblSize(s, c.bottom - y - top - pad)
  const ink = inkPanel(c)
  shape(c, ink, c.M, y, inner(c), top + t.h + pad, { radius: 16, animate: 'card' })
  for (let i = 0; i < 9; i++) dotAt(c, c.M + pad + 8 + i * 28, y + 26, 7, i === 0 ? k(c).accent : mix(ink, '#FFFFFF', 0.25))
  plane(c, c.W - c.M - pad - 24, y + 26, 34, accentOn(c, ink))
  const row = mix(ink, '#FFFFFF', 0.07), alt = mix(ink, '#FFFFFF', 0.13)
  tableEl(c, s, c.M + pad, y + top, inner(c) - 2 * pad, t.h, { headerFill: 'none', headerColor: accentOn(c, ink), rowFill: row, altRowFill: alt, textColor: inkOn(c, alt), borderColor: ink, fontSize: t.fontSize } as never)
}

const TAG: [number, number][] = [[0.18, 0], [0.82, 0], [1, 0.09], [1, 1], [0, 1], [0, 0.09]]
/** The figures as luggage tags hanging from a rail at two lengths of string: the first tag in the signal colour. */
function metricsTags(c: Ctx, s: C<'metrics'>) {
  const y = header(c, s.title)
  const n = s.metrics.length, g = 44
  const tw = (inner(c) - g * (n - 1)) / n
  shape(c, solid(k(c).primary), c.M - 20, y, inner(c) + 40, 10, { radius: 5, animate: 'accent' })
  s.metrics.forEach((m, i) => {
    const drop = i % 2 ? 64 : 28
    const x = c.M + i * (tw + g), ty = y + 10 + drop, th = c.bottom - ty
    const fill = i === 0 ? solid(k(c).accent) : k(c).surface
    seg(c, x + tw / 2, y + 8, x + tw / 2, ty + 44, k(c).textSecondary, 3)
    if (i) shape(c, k(c).textPrimary, x + 8, ty + 12, tw, th, { shape: 'polygon', points: TAG, opacity: 0.07, decorative: true })
    shape(c, fill, x, ty, tw, th, { shape: 'polygon', points: TAG, stroke: i ? hairline(c) : fill, strokeWidth: 2, animate: 'card' })
    shape(c, c.bodyBg, x + tw / 2 - 14, ty + 30, 28, 28, { shape: 'ellipse', stroke: i ? hairline(c) : mix(fill, '#000000', 0.2), strokeWidth: 3, decorative: true })
    const fg = onBg(c, fill)
    text(c, 'metric', [para(m.value)], x + 28, ty + 84, tw - 56, 110, 80, { color: i ? strong(c) : fg, animate: false })
    shape(c, i ? hairline(c) : mix(fg, fill, 0.6), x + 28, ty + 206, tw - 56, 2)
    text(c, 'heading', [para(m.label)], x + 28, ty + 222, tw - 56, 96, 26, { color: fg, animate: 'body' })
    if (m.detail) text(c, 'caption', [para(m.detail)], x + 28, ty + 326, tw - 56, th - 350, 22, { color: i ? 'textSecondary' : fg, animate: false })
  })
}
const tagsFits = (c: Ctx, s: C<'metrics'>) => {
  if (!wide(c)) return false
  const tw = (inner(c) - 44 * (s.metrics.length - 1)) / s.metrics.length
  const room = c.bottom - hy(c) - 74 - 350
  return s.metrics.every((m) => !m.detail || need20(c, [para(m.detail)], tw - 56) <= room)
}

/** The steps as stops on a flight route: a dotted arc rising over the slide from the origin ring to the plane, each stop dropping a line to its column of words. */
function stepsRoute(c: Ctx, s: C<'process'> | C<'timeline'>) {
  const y = header(c, s.title)
  const n = s.steps.length, cw = inner(c) / n
  const top = y + 8, arcH = Math.max(150, Math.round((c.bottom - y) * 0.34))
  const P = (t: number): [number, number] => [c.M + t * inner(c), top + arcH - arcH * Math.sin(Math.PI * t)]
  for (let t = 0.015; t < 0.95; t += 0.013) { const [px, py] = P(t); dotAt(c, px, py, 3.5, perf(c)) }
  const [ox, oy] = P(0)
  ringAt(c, ox + 6, oy, 12, strong(c), 4)
  const [ex, ey] = P(0.975)
  plane(c, ex - 10, ey - 6, 54, k(c).accent, (Math.atan((arcH * Math.PI) / inner(c)) * 180) / Math.PI)
  const colY = top + arcH + 76
  s.steps.forEach((st, i) => {
    const [sx, sy] = P((i + 0.5) / n)
    const last = i === n - 1
    seg(c, sx, sy + 26, sx, colY - 12, perf(c), 3)
    const f = last ? solid(k(c).accent) : solid(k(c).primary)
    shape(c, f, sx - 26, sy - 26, 52, 52, { shape: 'ellipse', animate: 'card' })
    text(c, 'caption', [para(n2(i))], sx - 26, sy - 26, 52, 52, 18, { color: onBg(c, f), align: 'center', valign: 'middle', weight: 700, animate: false })
    const x = c.M + i * cw + 10, w = cw - 24
    text(c, 'heading', [para(st.label)], x, colY, w, 96, 30, { color: last ? strong(c) : 'textPrimary', valign: 'bottom', animate: 'body' })
    shape(c, last ? k(c).accent : hairline(c), x, colY + 106, Math.min(80, w), 4, { animate: false })
    text(c, 'body', [para(st.detail)], x, colY + 124, w, c.bottom - colY - 124, 24, { color: 'textSecondary', animate: false })
  })
}
const routeFits = (c: Ctx, s: C<'process'> | C<'timeline'>) => {
  if (!wide(c)) return false
  const w = inner(c) / s.steps.length - 24
  const room = c.bottom - (hy(c) + 8 + Math.max(150, Math.round((c.bottom - hy(c)) * 0.34)) + 76 + 124)
  return s.steps.every((st) => need24(c, [para(st.detail)], w) <= room)
}

/** "From" and "to" as two tickets joined by a route with a plane: where the audience stands today, where the campaign takes them. */
function comparisonFromTo(c: Ctx, s: C<'comparison'>) {
  const y = header(c, s.title)
  const gap = 150, w = (inner(c) - gap) / 2, room = c.bottom - y
  const need = Math.max(...[s.left, s.right].map((sd) => need24(c, bullets(sd.bullets), w - 96)))
  const { h, lift } = hug(room, 190 + Math.max(...[s.left, s.right].map((sd) => textNeed(c, 'body', bullets(sd.bullets), w - 96, 26))))
  void need
  ;[s.left, s.right].forEach((sd, i) => {
    const x = c.M + i * (w + gap), ty = y + lift
    const face = i ? tint(c, k(c).primary, 0.9) : k(c).surface
    shape(c, k(c).textPrimary, x + 8, ty + 12, w, h, { opacity: 0.07, radius: 18, decorative: true })
    shape(c, face, x, ty, w, h, { radius: 18, stroke: i ? mix(k(c).primary, c.bodyBg, 0.5) : hairline(c), strokeWidth: 2, animate: 'card' })
    const band = solid(i ? k(c).primary : mix(k(c).textSecondary, k(c).surface, 0.15))
    shape(c, band, x, ty, w, 110, { radius: 18, animate: false })
    shape(c, band, x, ty + 70, w, 40, { animate: false })
    shape(c, c.bodyBg, x - 20, ty + 90, 40, 40, { shape: 'ellipse', decorative: true })
    shape(c, c.bodyBg, x + w - 20, ty + 90, 40, 40, { shape: 'ellipse', decorative: true })
    text(c, 'heading', [para(sd.heading)], x + 48, ty, w - 96, 110, 32, { color: onBg(c, band), valign: 'middle', animate: 'body' })
    text(c, 'body', bullets(sd.bullets), x + 48, ty + 140, w - 96, h - 165, 26, { byParagraph: true, color: inkOn(c, face) })
  })
  const my = y + lift + Math.min(h / 2, 260), x0 = c.M + w + 22, x1 = c.M + w + gap - 22
  for (let xx = x0; xx < x1 - 50; xx += 22) shape(c, perf(c), xx, my - 2, 12, 4, { radius: 2, decorative: true })
  plane(c, x1 - 22, my, 44, k(c).accent)
}
const fromToFits = (c: Ctx, s: C<'comparison'>) => wide(c) && Math.max(...[s.left, s.right].map((sd) => need24(c, bullets(sd.bullets), (inner(c) - 150) / 2 - 96))) + 190 <= c.bottom - hy(c)

/** The audiences as passenger cards: an initials disc, the name and the description, then a tear line and a stub with a barcode and the seat number. */
function pillarsPersonas(c: Ctx, s: C<'pillars'>) {
  let y = header(c, s.title)
  if (s.intro) { text(c, 'body', [para(s.intro)], c.M, y - 8, inner(c) * 0.82, 84, 20, { color: 'textSecondary', animate: 'body' }); y += 92 }
  const n = s.pillars.length, g = 40
  const cw = (inner(c) - g * (n - 1)) / n, h = c.bottom - y
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + g)
    shape(c, k(c).textPrimary, x + 8, y + 12, cw, h, { opacity: 0.07, radius: 18, decorative: true })
    shape(c, k(c).surface, x, y, cw, h, { radius: 18, stroke: hairline(c), strokeWidth: 2, animate: 'card' })
    const disc = solid(i % 2 ? k(c).accent : k(c).primary)
    shape(c, disc, x + 32, y + 32, 96, 96, { shape: 'ellipse', animate: false })
    text(c, 'caption', [para(initialsOf(p.heading))], x + 32, y + 32, 96, 96, 26, { color: onBg(c, disc), align: 'center', valign: 'middle', weight: 700, animate: false })
    text(c, 'heading', [para(p.heading)], x + 32, y + 144, cw - 64, 100, 30, { valign: 'top', animate: 'body' })
    const sy = y + h - 104
    text(c, 'body', [para(p.detail)], x + 32, y + 250, cw - 64, sy - y - 266, 24, { color: 'textSecondary', animate: false })
    for (let xx = x + 30; xx < x + cw - 30; xx += 24) shape(c, perf(c), xx, sy - 2, 12, 5, { radius: 2, decorative: true })
    shape(c, c.bodyBg, x - 18, sy - 18, 36, 36, { shape: 'ellipse', decorative: true })
    shape(c, c.bodyBg, x + cw - 18, sy - 18, 36, 36, { shape: 'ellipse', decorative: true })
    barcode(c, x + 32, sy + 30, Math.min(170, cw * 0.45), 46, k(c).textPrimary)
    text(c, 'metric', [para(n2(i))], x + cw - 140, sy + 16, 108, 72, 52, { color: strong(c), align: 'right', valign: 'middle', animate: false })
  })
}
const personasFits = (c: Ctx, s: C<'pillars'>) => {
  if (!wide(c)) return false
  const cw = (inner(c) - 40 * (s.pillars.length - 1)) / s.pillars.length
  const room = c.bottom - hy(c) - (s.intro ? 92 : 0) - 104 - 266
  return s.pillars.every((p) => need24(c, [para(p.detail)], cw - 64) <= room) && (!s.intro || need24(c, [para(s.intro)], inner(c) * 0.82) <= 84)
}

/** The picture through an aircraft window (a deep frame with round corners and a blind pull); the points as a boarding checklist. */
function splitWindow(c: Ctx, s: C<'split-image-text'>) {
  const wh = Math.round(c.H - 2 * c.M * 0.95), ww = Math.round(wh * 0.64)
  const wx = c.M + 40, wy = Math.round((c.H - wh) / 2)
  const frame = mix(k(c).primary, k(c).surface, 0.86)
  shape(c, k(c).textPrimary, wx - 30 + 10, wy - 30 + 14, ww + 60, wh + 60, { radius: ww * 0.46, opacity: 0.08, decorative: true })
  shape(c, frame, wx - 30, wy - 30, ww + 60, wh + 60, { radius: ww * 0.46, stroke: mix(k(c).primary, k(c).surface, 0.6), strokeWidth: 3, animate: 'card' })
  shape(c, k(c).surface, wx - 8, wy - 8, ww + 16, wh + 16, { radius: ww * 0.42, animate: false })
  contentImage(c, s, wx, wy, ww, wh, Math.round(ww * 0.4))
  shape(c, mix(k(c).primary, k(c).surface, 0.6), wx + ww / 2 - 50, wy - 24, 100, 14, { radius: 7, decorative: true })
  const x = wx + ww + 130, w = c.W - c.M - x
  const y = header(c, s.title, { x, width: w, size: 60 })
  const n = s.bullets.length
  const rh = Math.min(200, (c.bottom - y) / n)
  s.bullets.forEach((b, i) => {
    const ry = y + i * rh
    const bx = solid(i === 0 ? k(c).accent : k(c).primary)
    shape(c, i === 0 ? bx : 'none', x, ry + 14, 40, 40, { radius: 8, stroke: bx, strokeWidth: 4, animate: false })
    if (i === 0) shape(c, onBg(c, bx), x + 9, ry + 22, 22, 24, { shape: 'polygon', points: [[0, 0.55], [0.18, 0.38], [0.4, 0.62], [0.82, 0], [1, 0.18], [0.4, 1]], decorative: true })
    text(c, 'body', [para(b)], x + 66, ry + 6, w - 66, rh - 22, 26, { animate: 'body' })
    if (i < n - 1) for (let xx = x + 66; xx < x + w; xx += 22) shape(c, perf(c), xx, ry + rh - 8, 10, 3, { decorative: true })
  })
}
const windowFits = (c: Ctx, s: C<'split-image-text'>) => {
  if (!wide(c)) return false
  const ww = Math.round(Math.round(c.H - 2 * c.M * 0.95) * 0.64)
  const w = c.W - c.M - (c.M + 40 + ww + 130) - 66
  const rh = Math.min(200, (c.bottom - hy(c)) / s.bullets.length)
  return s.bullets.every((b) => need24(c, [para(b)], w) <= rh - 22)
}

// ═══════════════════════════ FEED REPORT (light) ═══════════════════════════

const grad = (c: Ctx, angle = 45) => ({ from: k(c).primary, to: k(c).accent, angle })
/** a story ring: a gradient ring round a disc of `fill`; returns the inner disc's diameter */
function storyRing(c: Ctx, cx: number, cy: number, D: number, fill: string, animate = true) {
  shape(c, k(c).primary, cx - D / 2, cy - D / 2, D, D, { shape: 'ellipse', gradient: grad(c), animate: animate ? 'card' : false })
  const t = Math.max(5, Math.round(D * 0.045))
  shape(c, k(c).surface, cx - D / 2 + t, cy - D / 2 + t, D - 2 * t, D - 2 * t, { shape: 'ellipse', animate: false })
  const t2 = t + Math.max(3, Math.round(D * 0.025))
  shape(c, fill, cx - D / 2 + t2, cy - D / 2 + t2, D - 2 * t2, D - 2 * t2, { shape: 'ellipse', animate: false })
  return D - 2 * t2
}
const HEART: [number, number][] = [[0.5, 1], [0.1, 0.58], [0, 0.32], [0.08, 0.1], [0.28, 0], [0.5, 0.14], [0.72, 0], [0.92, 0.1], [1, 0.32], [0.9, 0.58]]
const SEND: [number, number][] = [[0, 0.42], [1, 0], [0.62, 1], [0.46, 0.56]]
function icon(c: Ctx, kind: number, x: number, y: number, s: number, color: string) {
  if (kind === 0) shape(c, color, x, y, s, s * 0.9, { shape: 'polygon', points: HEART, decorative: true })
  else if (kind === 1) {
    shape(c, 'none', x, y, s, s * 0.86, { shape: 'ellipse', stroke: color, strokeWidth: 5, decorative: true })
    shape(c, color, x + 2, y + s * 0.62, s * 0.34, s * 0.36, { shape: 'polygon', points: [[0.3, 0], [1, 0.4], [0, 1]], decorative: true })
  } else shape(c, color, x, y, s, s, { shape: 'polygon', points: SEND, decorative: true })
}
const card = (c: Ctx, x: number, y: number, w: number, h: number, fill = k(c).surface, r = 28) => {
  shape(c, k(c).primary, x + 6, y + 12, w, h, { radius: r, opacity: 0.07, decorative: true })
  return shape(c, fill, x, y, w, h, { radius: r, stroke: mix(k(c).primary, k(c).surface, 0.85), strokeWidth: 2, animate: 'card' })
}

/** A profile page: a big story ring with the initials, three highlight rings, the title as the profile name and the subtitle as the bio; a 3×3 grid of posts on the right, the picture filling the first four. */
function coverProfile(c: Ctx, s: Cover) {
  const G = 12, side = c.H - 2 * c.M
  const tile = (side - 2 * G) / 3
  const gx = c.W - c.M - side, gy = c.M
  const fills = [solid(k(c).primary), tint(c, k(c).accent, 0.72), solid(k(c).accent), tint(c, k(c).primary, 0.78), solid(mix(k(c).primary, k(c).accent, 0.5)), tint(c, k(c).primary, 0.88), tint(c, k(c).accent, 0.86), solid(k(c).primary), tint(c, k(c).accent, 0.6)]
  for (let i = 0; i < 9; i++) {
    const r = Math.floor(i / 3), col = i % 3
    if (c.photo && r < 2 && col < 2) continue
    const x = gx + col * (tile + G), y = gy + r * (tile + G)
    shape(c, fills[i]!, x, y, tile, tile, { radius: 14, animate: 'card' })
    const ic = mix(onBg(c, fills[i]!), fills[i]!, 0.15)
    if (i % 3 === 0) shape(c, ic, x + tile / 2 - 30, y + tile / 2 - 34, 60, 68, { shape: 'polygon', points: [[0, 0], [1, 0.5], [0, 1]], opacity: 0.85, decorative: true })
    else if (i % 3 === 1) icon(c, 0, x + tile / 2 - 34, y + tile / 2 - 30, 68, ic)
    else icon(c, 2, x + tile / 2 - 30, y + tile / 2 - 30, 60, ic)
  }
  if (c.photo) picture(c, c.photo, gx, gy, 2 * tile + G, 2 * tile + G, { radius: 14 })
  const lw = gx - c.M - 90
  const D = 210
  const id = storyRing(c, c.M + D / 2, c.M + 20 + D / 2, D, tint(c, k(c).primary, 0.86))
  text(c, 'metric', [para(initialsOf(s.title))], c.M + (D - id) / 2, c.M + 20 + (D - id) / 2, id, id, 64, { color: strong(c), align: 'center', valign: 'middle', animate: false })
  for (let i = 0; i < 3; i++) {
    const cx = c.M + D + 70 + i * 104, cy = c.M + 20 + D / 2
    if (cx + 44 > c.M + lw) break
    storyRing(c, cx, cy, 84, i === 1 ? tint(c, k(c).accent, 0.7) : tint(c, k(c).primary, 0.8 - i * 0.1), false)
  }
  const ty = c.M + 20 + D + 50
  text(c, 'title', [emphasised(s.title, strong(c))], c.M, ty, lw, 390, 84, { valign: 'top' })
  shape(c, k(c).primary, c.M, ty + 410, 220, 14, { radius: 7, gradient: grad(c, 0), animate: 'accent' })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, ty + 450, lw, c.H - c.M - ty - 450, 28, { color: 'textSecondary', animate: 'body' })
}

/** The chart as a post: a card with the series as the handle, the chart as the picture, reactions along the foot carrying the readings; the takeaway as a comment beside it. */
function chartPost(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  const pw = Math.round(inner(c) * 0.63), ph = c.bottom - y
  card(c, c.M, y, pw, ph)
  storyRing(c, c.M + 58, y + 54, 60, tint(c, k(c).accent, 0.7), false)
  text(c, 'heading', [para(s.series[0]?.name ?? '')], c.M + 110, y + 22, pw - 240, 64, 24, { valign: 'middle', animate: false })
  for (let i = 0; i < 3; i++) dotAt(c, c.M + pw - 90 + i * 20, y + 54, 5, k(c).textSecondary)
  const fh = 104
  chartEl(c, s, c.M + 28, y + 100, pw - 56, ph - 100 - fh - 10)
  const fy = y + ph - fh
  shape(c, mix(k(c).primary, k(c).surface, 0.88), c.M + 28, fy, pw - 56, 2)
  const its = readings(s)
  const gw = (pw - 56) / Math.max(1, its.length)
  its.forEach((r, i) => {
    const gx = c.M + 28 + i * gw
    icon(c, i, gx + 4, fy + 30, 44, i === 0 ? k(c).accent : k(c).primary)
    text(c, 'metric', [para(r.value)], gx + 66, fy + 12, gw - 76, 50, 40, { color: r.delta ? strong(c) : 'textPrimary', animate: false })
    text(c, 'caption', [para(r.label)], gx + 66, fy + 60, gw - 76, 34, 16, { color: 'textSecondary', animate: false })
  })
  const x = c.M + pw + 56, w = c.W - c.M - x
  storyRing(c, x + 34, y + 34, 68, tint(c, k(c).primary, 0.8), false)
  const bx = x + 84, bw = w - 84
  const need = textNeed(c, 'heading', [para(s.takeaway)], bw - 64, 30) + 64
  const bh = Math.min(ph, Math.max(160, need))
  const bubble = tint(c, k(c).primary, 0.9)
  shape(c, bubble, bx, y, bw, bh, { radius: 28, animate: 'card' })
  shape(c, bubble, bx - 16, y + 18, 34, 30, { shape: 'polygon', points: [[0, 0], [1, 0], [1, 1]], decorative: true })
  text(c, 'heading', [para(s.takeaway)], bx + 32, y + 30, bw - 64, bh - 60, 30, { color: inkOn(c, bubble), animate: 'body' })
  if (y + bh + 80 < c.bottom) {
    icon(c, 0, bx + 8, y + bh + 30, 40, k(c).accent)
    for (let i = 0; i < 3; i++) dotAt(c, bx + 80 + i * 18, y + bh + 48, 5, mix(k(c).textSecondary, c.bodyBg, 0.4))
  }
}

/** The table in an app card: a search pill and filter chips on top, a story ring with the initials of each row's first cell, the best figure of each column lit. */
function tableCreators(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const top = 96, pad = 28, av = 104
  const t = tblSize(s, c.bottom - y - top - pad)
  card(c, c.M, y, inner(c), top + t.h + pad)
  const pill = tint(c, k(c).primary, 0.93)
  shape(c, pill, c.M + pad, y + 24, 440, 52, { radius: 26, decorative: true })
  ringAt(c, c.M + pad + 34, y + 47, 11, k(c).textSecondary, 4)
  seg(c, c.M + pad + 42, y + 55, c.M + pad + 52, y + 65, k(c).textSecondary, 4)
  for (let i = 0; i < 3; i++) shape(c, i === 0 ? k(c).primary : pill, c.W - c.M - pad - 130 * (3 - i) + 10, y + 28, 110, 44, { radius: 22, gradient: i === 0 ? grad(c, 0) : undefined, decorative: true })
  const alt = tint(c, k(c).primary, 0.95)
  tableEl(c, s, c.M + pad + av, y + top, inner(c) - 2 * pad - av, t.h, { headerFill: 'none', headerColor: accentOn(c, k(c).surface), rowFill: 'none', altRowFill: alt, textColor: inkOn(c, alt), borderColor: k(c).surface, highlights: maxHi(s, tint(c, k(c).accent, 0.8)), fontSize: t.fontSize } as never)
  const D = Math.min(84, t.rh * 0.86)
  s.rows.forEach((r, i) => {
    const cy = y + top + t.rh * (i + 1.5)
    const id = storyRing(c, c.M + pad + av / 2 - 6, cy, D, tint(c, i % 2 ? k(c).accent : k(c).primary, 0.8), false)
    text(c, 'caption', [para(initialsOf(r[0] ?? ''))], c.M + pad + av / 2 - 6 - id / 2, cy - id / 2, id, id, Math.min(22, Math.round(id * 0.36)), { color: k(c).textPrimary, align: 'center', valign: 'middle', weight: 700, min: 12, animate: false })
  })
}

/** The figures as stories: a row of story progress bars, then each figure inside a story ring, its label and note below. */
function metricsStories(c: Ctx, s: C<'metrics'>) {
  const y = header(c, s.title)
  const n = s.metrics.length, g = 40
  const cw = (inner(c) - g * (n - 1)) / n
  s.metrics.forEach((_, i) => shape(c, i === 0 ? k(c).primary : mix(k(c).textSecondary, c.bodyBg, 0.75), c.M + i * (cw + g), y, cw, 8, { radius: 4, gradient: i === 0 ? grad(c, 0) : undefined, decorative: true }))
  const D = Math.min(cw - 40, (c.bottom - y) * 0.5, 360)
  const tail = Math.max(0, ...s.metrics.map((m) => (m.detail ? textNeed(c, 'caption', [para(m.detail)], cw - 20, 24) : 0)))
  const lift = Math.max(0, Math.round((c.bottom - y - (44 + D + 26 + 98 + tail)) * 0.4))
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + g), cx = x + cw / 2, cy = y + lift + 44 + D / 2
    const id = storyRing(c, cx, cy, D, i === 0 ? tint(c, k(c).primary, 0.88) : k(c).surface)
    text(c, 'metric', [para(m.value)], cx - id * 0.43, cy - id * 0.3, id * 0.86, id * 0.6, 72, { color: i === 0 ? strong(c) : 'textPrimary', align: 'center', valign: 'middle', animate: false })
    const ly = y + lift + 44 + D + 26
    text(c, 'heading', [para(m.label)], x, ly, cw, 92, 30, { align: 'center', animate: 'body' })
    if (m.detail) text(c, 'caption', [para(m.detail)], x + 10, ly + 98, cw - 20, c.bottom - ly - 98, 24, { color: 'textSecondary', align: 'center', animate: false })
  })
}
const storiesFits = (c: Ctx, s: C<'metrics'>) => {
  if (!wide(c)) return false
  const n = s.metrics.length, cw = (inner(c) - 40 * (n - 1)) / n
  const y = hy(c), D = Math.min(cw - 40, (c.bottom - y) * 0.5, 360)
  const room = c.bottom - (y + 44 + D + 26 + 98)
  return s.metrics.every((m) => !m.detail || need20(c, [para(m.detail)], cw - 20) <= room)
}

/** The steps as a comment thread: a line joins the avatars, every second step a reply set in; each comment bubble holds the step and its explanation side by side. */
function stepsThread(c: Ctx, s: C<'process'> | C<'timeline'>) {
  const y = header(c, s.title)
  const n = s.steps.length
  const rh = Math.min(170, (c.bottom - y) / n)
  const x0 = c.M + 40, D = Math.min(76, rh - 30)
  shape(c, mix(k(c).primary, c.bodyBg, 0.7), x0 - 2, y + rh / 2, 4, rh * (n - 1), { decorative: true })
  s.steps.forEach((st, i) => {
    const ry = y + i * rh, cy = ry + rh / 2
    const ind = i % 2 ? 96 : 0
    if (ind) seg(c, x0, cy, x0 + ind - D / 2, cy, mix(k(c).primary, c.bodyBg, 0.7), 4)
    const id = storyRing(c, x0 + ind, cy, D, i % 2 ? tint(c, k(c).accent, 0.75) : tint(c, k(c).primary, 0.82), false)
    text(c, 'caption', [para(n2(i))], x0 + ind - id / 2, cy - id / 2, id, id, 18, { color: k(c).textPrimary, align: 'center', valign: 'middle', weight: 700, min: 14, animate: false })
    const bx = x0 + ind + D / 2 + 28, bw = c.W - c.M - bx, bh = rh - 20
    const face = i % 2 ? tint(c, k(c).primary, 0.92) : k(c).surface
    shape(c, face, bx, ry + 10, bw, bh, { radius: 26, stroke: mix(k(c).primary, k(c).surface, 0.82), strokeWidth: 2, animate: 'card' })
    const lw = Math.min(400, bw * 0.32)
    text(c, 'heading', [para(st.label)], bx + 30, ry + 14, lw, bh - 8, 30, { valign: 'middle', color: i % 2 ? 'textPrimary' : strong(c), animate: false })
    text(c, 'body', [para(st.detail)], bx + 50 + lw, ry + 14, bw - lw - 80, bh - 8, 24, { color: inkOn(c, face), valign: 'middle', animate: 'body' })
  })
}
const threadFits = (c: Ctx, s: C<'process'> | C<'timeline'>) => {
  if (!wide(c)) return false
  const rh = Math.min(170, (c.bottom - hy(c)) / s.steps.length)
  const D = Math.min(76, rh - 30)
  const bw = c.W - c.M - (c.M + 40 + 96 + D / 2 + 28)
  const lw = Math.min(400, bw * 0.32)
  return s.steps.every((st) => need24(c, [para(st.detail)], bw - lw - 80) <= rh - 28 && textNeed(c, 'heading', [para(st.label)], lw, 22) <= rh - 28)
}

/** The pillars as reels: tall gradient cards with a play button and the number, the words on a white panel in the lower part. */
function pillarsReels(c: Ctx, s: C<'pillars'>) {
  let y = header(c, s.title)
  if (s.intro) { text(c, 'body', [para(s.intro)], c.M, y - 6, inner(c) * 0.8, 84, 20, { color: 'textSecondary', animate: 'body' }); y += 92 }
  const n = s.pillars.length, g = 36
  const cw = (inner(c) - g * (n - 1)) / n, h = c.bottom - y
  const mh = Math.round(h * 0.36)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + g)
    shape(c, k(c).primary, x, y, cw, h, { radius: 32, gradient: grad(c, i % 2 ? 135 : 60), animate: 'card' })
    shape(c, k(c).surface, x + 24, y + 24, 76, 40, { radius: 20, animate: false })
    text(c, 'caption', [para(n2(i))], x + 24, y + 24, 76, 40, 16, { color: strong(c), weight: 700, align: 'center', valign: 'middle', min: 14, animate: false })
    shape(c, '#FFFFFF', x + cw / 2 - 44, y + mh / 2 - 34, 88, 88, { shape: 'ellipse', opacity: 0.92, decorative: true })
    shape(c, k(c).primary, x + cw / 2 - 12, y + mh / 2 - 8, 34, 36, { shape: 'polygon', points: [[0, 0], [1, 0.5], [0, 1]], decorative: true })
    const py = y + mh
    shape(c, k(c).surface, x + 14, py, cw - 28, h - mh - 14, { radius: 22, animate: false })
    text(c, 'heading', [para(p.heading)], x + 40, py + 24, cw - 80, 112, 30, { animate: 'body' })
    text(c, 'body', [para(p.detail)], x + 40, py + 144, cw - 80, h - mh - 14 - 166, 24, { color: 'textSecondary', animate: false })
  })
}
const reelsFits = (c: Ctx, s: C<'pillars'>) => {
  if (!wide(c)) return false
  const n = s.pillars.length, cw = (inner(c) - 36 * (n - 1)) / n
  const h = c.bottom - hy(c) - (s.intro ? 92 : 0)
  const room = h - Math.round(h * 0.36) - 180
  return s.pillars.every((p) => need24(c, [para(p.detail)], cw - 80) <= room && textNeed(c, 'heading', [para(p.heading)], cw - 80, 22) <= 112) && (!s.intro || need24(c, [para(s.intro)], inner(c) * 0.8) <= 84)
}

/** A content audit: four post cards round a gradient hub, each led by a numbered story ring; the axis names at the corners. */
function matrixAudit(c: Ctx, s: C<'matrix'>) {
  let y = header(c, s.title)
  if (s.yLabel) { kick(c, `↑ ${s.yLabel}`, c.M, y - 12, inner(c) / 2, strong(c)); y += 36 }
  const bottom = c.bottom - (s.xLabel ? 44 : 0)
  if (s.xLabel) kick(c, `${s.xLabel} →`, c.W - c.M - inner(c) / 2, bottom + 8, inner(c) / 2, strong(c), 'right')
  const g = 28, qw = (inner(c) - g) / 2, qh = (bottom - y - g) / 2
  s.quadrants.forEach((q, i) => {
    const x = c.M + (i % 2) * (qw + g), qy = y + Math.floor(i / 2) * (qh + g)
    const face = i === 1 ? tint(c, k(c).primary, 0.92) : k(c).surface
    card(c, x, qy, qw, qh, face, 24)
    const id = storyRing(c, x + 54, qy + 48, 60, i === 1 ? tint(c, k(c).accent, 0.75) : tint(c, k(c).primary, 0.85), false)
    text(c, 'caption', [para(String(i + 1))], x + 54 - id / 2, qy + 48 - id / 2, id, id, 18, { color: k(c).textPrimary, align: 'center', valign: 'middle', weight: 700, animate: false })
    text(c, 'heading', [para(q.heading)], x + 100, qy + 16, qw - 130, 64, 28, { valign: 'middle', color: strong(c), animate: false })
    text(c, 'body', bullets(q.bullets), x + 32, qy + 92, qw - 64, qh - 108, 24, { byParagraph: true, color: inkOn(c, face) })
  })
  const cx = c.M + qw + g / 2, cy = y + qh + g / 2
  shape(c, k(c).primary, cx - 36, cy - 36, 72, 72, { shape: 'ellipse', gradient: grad(c), decorative: true })
  shape(c, '#FFFFFF', cx - 16, cy - 3, 32, 6, { decorative: true })
  shape(c, '#FFFFFF', cx - 3, cy - 16, 6, 32, { decorative: true })
}
const auditFits = (c: Ctx, s: C<'matrix'>) => {
  if (!wide(c)) return false
  const qw = (inner(c) - 28) / 2
  const qh = (c.bottom - (s.xLabel ? 44 : 0) - (hy(c) + (s.yLabel ? 36 : 0)) - 28) / 2
  return s.quadrants.every((q) => need24(c, bullets(q.bullets), qw - 64) <= qh - 108)
}

/** The picture on a phone screen over a soft gradient glow, a reaction bubble on its edge; the points beside it, each led by a heart. */
function splitPhone(c: Ctx, s: C<'split-image-text'>) {
  const ph = Math.round(c.H - 2 * c.M * 0.8), pw = Math.round(ph * 0.49)
  const px = c.M + 110, py = Math.round((c.H - ph) / 2)
  shape(c, k(c).primary, px - 170, c.H * 0.14, ph * 0.86, ph * 0.86, { shape: 'ellipse', gradient: grad(c), opacity: 0.16, decorative: true })
  const bez = inkPanel(c)
  shape(c, bez, px, py, pw, ph, { radius: 64, animate: 'card' })
  contentImage(c, s, px + 16, py + 16, pw - 32, ph - 32, 50)
  shape(c, bez, px + pw / 2 - 70, py + 30, 140, 32, { radius: 16, decorative: true })
  const bx = px + pw - 60, by = py + ph * 0.62
  shape(c, k(c).accent, bx, by, 120, 120, { shape: 'ellipse', gradient: grad(c, 300), decorative: true })
  icon(c, 0, bx + 30, by + 34, 60, '#FFFFFF')
  const x = px + pw + 150, w = c.W - c.M - x
  const y = header(c, s.title, { x, width: w, size: 60 })
  const n = s.bullets.length
  const rh = Math.min(200, (c.bottom - y) / n)
  s.bullets.forEach((b, i) => {
    const ry = y + i * rh
    icon(c, 0, x, ry + 14, 38, i === 0 ? k(c).accent : mix(k(c).primary, c.bodyBg, 0.35))
    text(c, 'body', [para(b)], x + 64, ry + 4, w - 64, rh - 20, 26, { animate: 'body' })
  })
}
const phoneFits = (c: Ctx, s: C<'split-image-text'>) => {
  if (!wide(c)) return false
  const pw = Math.round(Math.round(c.H - 2 * c.M * 0.8) * 0.49)
  const w = c.W - c.M - (c.M + 110 + pw + 150) - 64
  const rh = Math.min(200, (c.bottom - hy(c)) / s.bullets.length)
  return s.bullets.every((b) => need24(c, [para(b)], w) <= rh - 20)
}

// ═══════════════════════════ MIXDOWN (dark) ═══════════════════════════

const plate = (c: Ctx, t = 0.06) => mix(c.bodyBg, '#FFFFFF', t)
const well = (c: Ctx) => mix(c.bodyBg, '#000000', 0.45)
const TAPE = '#EEE6D0'
const RED = '#FF5A4E'
/** a rack panel: a lifted plate with a fine edge and a screw in each corner */
function rack(c: Ctx, x: number, y: number, w: number, h: number) {
  shape(c, plate(c), x, y, w, h, { radius: 10, stroke: plate(c, 0.16), strokeWidth: 2, animate: 'card' })
  for (const [sx, sy] of [[x + 18, y + 18], [x + w - 18, y + 18], [x + 18, y + h - 18], [x + w - 18, y + h - 18]] as const) {
    dotAt(c, sx, sy, 8, plate(c, 0.2))
    seg(c, sx - 5, sy + 5, sx + 5, sy - 5, well(c), 2)
  }
}
/** a knob: a ring, a cap and a pointer turned 0-1 of its travel */
function knob(c: Ctx, cx: number, cy: number, r: number, turn: number) {
  ringAt(c, cx, cy, r + 7, plate(c, 0.22), 2)
  dotAt(c, cx, cy, r, plate(c, 0.16))
  const a = ((-225 + 270 * turn) * Math.PI) / 180
  seg(c, cx, cy, cx + r * 0.8 * Math.cos(a), cy + r * 0.8 * Math.sin(a), k(c).primary, 4)
}
/** an LED meter: segments lit up to `frac`, green then amber then red; vertical when `up` */
function leds(c: Ctx, x: number, y: number, w: number, h: number, frac: number, segs: number, up = false) {
  const g = 4, len = up ? h : w, sz = (len - g * (segs - 1)) / segs
  const lit = Math.round(Math.max(0, Math.min(1, frac)) * segs)
  for (let i = 0; i < segs; i++) {
    const p = i / segs
    const col = i < lit ? (p < 0.66 ? k(c).accent : p < 0.88 ? k(c).primary : RED) : plate(c, 0.1)
    if (up) shape(c, col, x, y + h - (i + 1) * sz - i * g, w, sz, { radius: 2, decorative: true })
    else shape(c, col, x + i * (sz + g), y, sz, h, { radius: 2, decorative: true })
  }
}
/** a fader: a slot with ticks and a cap at `frac` of its travel */
function fader(c: Ctx, cx: number, top: number, bottom: number, frac: number, ticks = 10) {
  shape(c, well(c), cx - 5, top, 10, bottom - top, { radius: 5, decorative: true })
  for (let i = 0; i <= ticks; i++) shape(c, plate(c, 0.22), cx - (i % 5 === 0 ? 34 : 26), top + ((bottom - top) * i) / ticks - 1, i % 5 === 0 ? 18 : 10, 2, { decorative: true })
  const capY = top + (bottom - top - 36) * (1 - frac)
  shape(c, plate(c, 0.34), cx - 32, capY, 64, 36, { radius: 5, decorative: true })
  shape(c, k(c).primary, cx - 26, capY + 16, 52, 4, { decorative: true })
}

/** A mixing desk: the title over a row of channel strips (knob, fader, meter), the picture on the desk's monitor at the top right. */
function coverConsole(c: Ctx, s: Cover) {
  const mx = Math.round(c.W * 0.6), mw = c.W - c.M - mx, my = c.M, mh = Math.round(c.H * 0.44)
  shape(c, plate(c, 0.1), mx - 18, my - 18, mw + 36, mh + 36, { radius: 14, stroke: plate(c, 0.18), strokeWidth: 2, animate: 'card' })
  if (c.photo) picture(c, c.photo, mx, my, mw, mh, { radius: 6 })
  else {
    shape(c, well(c), mx, my, mw, mh, { radius: 6, animate: false })
    for (let i = 0; i < 36; i++) { const bh = mh * (0.12 + 0.6 * Math.abs(Math.sin(i * 0.7) * Math.cos(i * 0.23))); shape(c, k(c).accent, mx + 24 + (i * (mw - 48)) / 36, my + mh / 2 - bh / 2, (mw - 48) / 36 - 6, bh, { radius: 2, opacity: 0.8, decorative: true }) }
  }
  const tw = mx - c.M - 90
  text(c, 'title', [emphasised(s.title, strong(c))], c.M, c.M - 10, tw, 380, 80, { valign: 'bottom' })
  leds(c, c.M, c.M + 396, 300, 14, 0.8, 16)
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, c.M + 432, tw, 130, 26, { color: 'textSecondary', animate: 'body' })
  const cy0 = Math.round(c.H * 0.62), ch = c.H - cy0 - Math.round(c.M * 0.5)
  shape(c, plate(c, 0.05), c.M, cy0, inner(c), ch, { radius: 12, stroke: plate(c, 0.14), strokeWidth: 2, decorative: true })
  const nS = 9, sw = inner(c) / nS
  const fr = [0.7, 0.45, 0.82, 0.6, 0.35, 0.9, 0.55, 0.72, 0.4]
  for (let i = 0; i < nS; i++) {
    const x = c.M + i * sw
    if (i) shape(c, plate(c, 0.12), x, cy0 + 20, 2, ch - 40, { decorative: true })
    knob(c, x + sw / 2, cy0 + 52, 20, fr[(i + 3) % nS]!)
    fader(c, x + sw / 2 - 10, cy0 + 104, cy0 + ch - 26, fr[i]!, 6)
    leds(c, x + sw - 44, cy0 + 104, 12, ch - 130, fr[i]! * 0.95, 10, true)
  }
}

/** The chart on a rack panel; beside it LED read-outs (from the chart's own figures) in recessed displays, and the takeaway. */
function chartRack(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  const h = c.bottom - y, fw = Math.round(inner(c) * 0.66)
  rack(c, c.M, y, fw, h)
  chartEl(c, s, c.M + 44, y + 40, fw - 88, h - 80)
  const x = c.M + fw + 48, w = c.W - c.M - x
  const its = readings(s)
  its.forEach((r, i) => {
    const ry = y + i * 148
    dotAt(c, x + 8, ry + 18, 7, r.delta ? k(c).accent : k(c).primary)
    kick(c, r.label, x + 26, ry, w - 26, k(c).textSecondary)
    shape(c, well(c), x, ry + 42, w, 92, { radius: 6, stroke: plate(c, 0.12), strokeWidth: 2, animate: false })
    text(c, 'metric', [para(r.value)], x + 20, ry + 46, w - 40, 84, 54, { color: r.delta ? k(c).accent : k(c).primary, align: 'right', valign: 'middle', animate: false })
  })
  const ty = y + its.length * 148 + 10
  text(c, 'body', [para(s.takeaway)], x, ty, w, c.bottom - ty, 22, { color: 'textSecondary', animate: 'body' })
}

/** The table on a rack panel with a tape scribble strip for its header, a meter along the top and the best figure of each column lit in amber. */
function tableStrip(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const pad = 36, top = 50
  const t = tblSize(s, c.bottom - y - top - pad)
  rack(c, c.M, y, inner(c), top + t.h + pad)
  leds(c, c.M + 48, y + 18, 280, 12, 0.72, 18)
  for (let i = 0; i < 3; i++) dotAt(c, c.W - c.M - 60 - i * 26, y + 24, 6, i === 0 ? k(c).accent : plate(c, 0.2))
  const alt = plate(c, 0.1)
  tableEl(c, s, c.M + pad, y + top, inner(c) - 2 * pad, t.h, { headerFill: TAPE, headerColor: inkOn(c, TAPE), rowFill: 'none', altRowFill: alt, textColor: inkOn(c, alt), borderColor: plate(c, 0.16), highlights: maxHi(s, mix(k(c).primary, c.bodyBg, 0.7)), fontSize: t.fontSize } as never)
}

/** The figures as channel strips: an LED display with the figure, a fader, the label on a strip of tape and the note beside it. */
function metricsFaders(c: Ctx, s: C<'metrics'>) {
  const y = header(c, s.title)
  const n = s.metrics.length, g = 32
  const sw = (inner(c) - g * (n - 1)) / n, room = c.bottom - y
  const fr = [0.8, 0.6, 0.9, 0.68]
  const rw0 = sw - 134 - 36
  const tallest = Math.max(...s.metrics.map((m) => 206 + Math.max(72, Math.min(190, textNeed(c, 'heading', [para(m.label)], rw0 - 28, 24) + 24)) + 18 + (m.detail ? textNeed(c, 'body', [para(m.detail)], rw0, 20) : 0) + 50))
  const h = Math.round(Math.min(room, Math.max(room * 0.8, tallest)))
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (sw + g)
    rack(c, x, y, sw, h)
    leds(c, x + sw - 44, y + 206, 14, h - 246, fr[i]! * 0.9, 14, true)
    shape(c, well(c), x + 22, y + 36, sw - 44, 130, { radius: 6, stroke: plate(c, 0.12), strokeWidth: 2, animate: false })
    text(c, 'metric', [para(m.value)], x + 36, y + 40, sw - 72, 122, 72, { color: i === 0 ? k(c).primary : k(c).accent, align: 'center', valign: 'middle', animate: false })
    fader(c, x + 66, y + 206, y + h - 40, fr[i]!)
    const rx = x + 112, rw = sw - 134 - 36
    const lh = Math.max(72, Math.min(190, textNeed(c, 'heading', [para(m.label)], rw - 28, 24) + 24))
    shape(c, TAPE, rx, y + 206, rw, lh, { radius: 3, rotation: i % 2 ? 0.8 : -0.8, animate: false })
    text(c, 'heading', [para(m.label)], rx + 14, y + 206, rw - 28, lh, 24, { color: inkOn(c, TAPE), valign: 'middle', animate: 'body' })
    if (m.detail) text(c, 'body', [para(m.detail)], rx, y + 206 + lh + 18, rw, h - 206 - lh - 18 - 40, 20, { color: 'textSecondary', animate: false })
  })
}
const fadersFits = (c: Ctx, s: C<'metrics'>) => {
  if (!wide(c)) return false
  const n = s.metrics.length, sw = (inner(c) - 32 * (n - 1)) / n, rw = sw - 134 - 36
  const h = c.bottom - hy(c)
  return rw >= 180 && s.metrics.every((m) => {
    const lh = Math.max(72, Math.min(190, textNeed(c, 'heading', [para(m.label)], rw - 28, 22) + 24))
    return textNeed(c, 'heading', [para(m.label)], rw - 28, 22) <= lh && (!m.detail || need24(c, [para(m.detail)], rw) <= h - 206 - lh - 58)
  })
}

/** The funnel as a bank of LED meters: each stage's figure lights its meter (on a log scale, so the small stages still show), the step from the stage before in green. */
function funnelMeters(c: Ctx, s: C<'funnel'>) {
  const y = header(c, s.title)
  const n = s.stages.length
  const rh = Math.min(170, (c.bottom - y) / n)
  const vals = s.stages.map((st) => qty(st.value ?? ''))
  const ok = vals.every((v) => Number.isFinite(v) && v > 0)
  const max = Math.max(...vals.filter(Number.isFinite), 1)
  const lw = 440, vw = 240, cvw = 150
  const mx = c.M + lw + vw + 30, mw = c.W - c.M - cvw - 20 - mx
  s.stages.forEach((st, i) => {
    const ry = y + i * rh
    if (i) shape(c, plate(c, 0.12), c.M, ry, inner(c), 2, { animate: false })
    text(c, 'heading', [para(st.label)], c.M, ry + 8, lw - 20, 70, 24, { valign: 'middle', animate: 'body' })
    if (st.value) text(c, 'metric', [para(st.value)], c.M + lw, ry + 8, vw, 70, 48, { color: k(c).primary, valign: 'middle', animate: false })
    const frac = ok ? Math.max(0.08, Math.log(vals[i]! + 1) / Math.log(max + 1)) : 1 - (i * 0.8) / n
    leds(c, mx, ry + 26, mw, 34, frac, 30)
    if (i && ok) {
      shape(c, k(c).accent, c.W - c.M - cvw + 4, ry + 34, 22, 18, { shape: 'polygon', points: [[0, 0], [1, 0], [0.5, 1]], decorative: true })
      text(c, 'metric', [para(`${Math.round((vals[i]! / vals[i - 1]!) * 1000) / 10}%`)], c.W - c.M - cvw + 30, ry + 14, cvw - 30, 56, 30, { color: k(c).accent, align: 'right', valign: 'middle', animate: false })
    }
    if (st.detail) text(c, 'caption', [para(st.detail)], c.M, ry + 80, inner(c) - cvw, rh - 88, 20, { color: 'textSecondary', animate: false })
  })
}
const metersFits = (c: Ctx, s: C<'funnel'>) => {
  if (!wide(c)) return false
  const rh = Math.min(170, (c.bottom - hy(c)) / s.stages.length)
  return s.stages.every((st) => textNeed(c, 'heading', [para(st.label)], 420, 22) <= 70 && (!st.detail || need20(c, [para(st.detail)], inner(c) - 150) <= rh - 88))
}

/** A/B: two rack panels, each led by a lit channel button (A in amber, B in green); a crossfader below sits between them. */
function comparisonAB(c: Ctx, s: C<'comparison'>) {
  const y = header(c, s.title)
  const gap = 64, w = (inner(c) - gap) / 2, room = c.bottom - y - 84
  const need = Math.max(...[s.left, s.right].map((sd) => need24(c, bullets(sd.bullets), w - 88)))
  const { h, lift } = hug(room, 200 + Math.max(need, ...[s.left, s.right].map((sd) => textNeed(c, 'body', bullets(sd.bullets), w - 88, 26))))
  ;[s.left, s.right].forEach((sd, i) => {
    const x = c.M + i * (w + gap), ty = y + lift
    rack(c, x, ty, w, h)
    const b = solid(i ? k(c).accent : k(c).primary)
    shape(c, b, x + 36, ty + 36, 96, 96, { radius: 10, animate: 'accent' })
    ringAt(c, x + 84, ty + 84, 60, b, 3, 0.35)
    text(c, 'metric', [para(i ? 'B' : 'A')], x + 36, ty + 36, 96, 96, 56, { color: onBg(c, b), align: 'center', valign: 'middle', animate: false })
    text(c, 'heading', [para(sd.heading)], x + 160, ty + 30, w - 196, 108, 34, { valign: 'middle', animate: 'body' })
    shape(c, plate(c, 0.14), x + 36, ty + 160, w - 72, 2, { animate: false })
    text(c, 'body', bullets(sd.bullets), x + 44, ty + 180, w - 88, h - 200, 26, { byParagraph: true, color: 'textPrimary' })
  })
  const fy = c.bottom - 34, fx0 = c.M + inner(c) * 0.32, fx1 = c.M + inner(c) * 0.68
  text(c, 'caption', [para('A')], fx0 - 70, fy - 26, 44, 52, 22, { color: k(c).primary, weight: 700, align: 'center', valign: 'middle', animate: false })
  text(c, 'caption', [para('B')], fx1 + 26, fy - 26, 44, 52, 22, { color: k(c).accent, weight: 700, align: 'center', valign: 'middle', animate: false })
  shape(c, well(c), fx0, fy - 6, fx1 - fx0, 12, { radius: 6, decorative: true })
  for (let i = 0; i <= 8; i++) shape(c, plate(c, 0.22), fx0 + ((fx1 - fx0) * i) / 8 - 1, fy - 22, 2, i % 4 === 0 ? 14 : 8, { decorative: true })
  shape(c, plate(c, 0.34), (fx0 + fx1) / 2 - 22, fy - 26, 44, 52, { radius: 5, decorative: true })
  shape(c, k(c).primary, (fx0 + fx1) / 2 - 2, fy - 20, 4, 40, { decorative: true })
}
const abFits = (c: Ctx, s: C<'comparison'>) => wide(c) && Math.max(...[s.left, s.right].map((sd) => need24(c, bullets(sd.bullets), (inner(c) - 64) / 2 - 88))) + 200 <= c.bottom - hy(c) - 84

/** A signal chain: each step a module with a knob and a lamp, patched to the next by a cable with jack plugs. */
function stepsSignal(c: Ctx, s: C<'process'> | C<'timeline'>) {
  const y = header(c, s.title)
  const n = s.steps.length, g = 72
  const mw = (inner(c) - g * (n - 1)) / n, room = c.bottom - y
  const need = Math.max(...s.steps.map((st) => need24(c, [para(st.detail)], mw - 56)))
  const { h, lift } = hug(room, Math.max(260 + need, room * 0.78))
  const my = y + lift
  s.steps.forEach((st, i) => {
    const x = c.M + i * (mw + g)
    const last = i === n - 1
    rack(c, x, my, mw, h)
    dotAt(c, x + 44, my + 50, 9, last ? k(c).accent : k(c).primary)
    text(c, 'caption', [para(n2(i))], x + 62, my + 30, 80, 40, 20, { color: 'textSecondary', weight: 700, valign: 'middle', animate: false })
    knob(c, x + mw - 62, my + 56, 26, 0.3 + (i * 0.5) / Math.max(1, n - 1))
    text(c, 'heading', [para(st.label)], x + 28, my + 110, mw - 56, 110, 30, { color: last ? k(c).accent : 'textPrimary', animate: 'body' })
    text(c, 'body', [para(st.detail)], x + 28, my + 226, mw - 56, h - 250, 24, { color: 'textSecondary', animate: false })
    if (!last) {
      const cy = my + 56, x1 = x + mw, x2 = x + mw + g
      shape(c, plate(c, 0.3), x1 - 4, cy - 10, 18, 20, { radius: 3, decorative: true })
      shape(c, plate(c, 0.3), x2 - 14, cy - 10, 18, 20, { radius: 3, decorative: true })
      seg(c, x1 + 14, cy, x2 - 14, cy, k(c).primary, 6)
    }
  })
}
const signalFits = (c: Ctx, s: C<'process'> | C<'timeline'>) => {
  if (!wide(c)) return false
  const n = s.steps.length, mw = (inner(c) - 72 * (n - 1)) / n
  return s.steps.every((st) => need24(c, [para(st.detail)], mw - 56) + 260 <= c.bottom - hy(c) && textNeed(c, 'heading', [para(st.label)], mw - 56, 22) <= 110)
}

/** The steps as clips on DAW tracks: a ruler with a playhead, one lane per step, each clip starting a little later than the one before. */
function stepsTracks(c: Ctx, s: C<'process'> | C<'timeline'>) {
  const y = header(c, s.title)
  const n = s.steps.length, rulerH = 48
  const rh = Math.min(150, (c.bottom - y - rulerH - 8) / n)
  const clipW = Math.round(inner(c) * 0.56)
  const step = n > 1 ? (inner(c) - clipW) / (n - 1) : 0
  shape(c, plate(c, 0.08), c.M, y, inner(c), rulerH - 8, { radius: 6, decorative: true })
  for (let i = 0; i <= 32; i++) shape(c, plate(c, 0.26), c.M + (inner(c) * i) / 32, y + (i % 4 === 0 ? 8 : 22), 2, i % 4 === 0 ? 24 : 10, { decorative: true })
  shape(c, k(c).primary, c.M - 12, y - 4, 26, 22, { shape: 'polygon', points: [[0, 0], [1, 0], [0.5, 1]], decorative: true })
  s.steps.forEach((st, i) => {
    const ly = y + rulerH + i * rh
    shape(c, plate(c, i % 2 ? 0.03 : 0.06), c.M, ly, inner(c), rh, { decorative: true })
    const x = c.M + i * step, col = i % 2 ? k(c).accent : k(c).primary
    const face = mix(col, c.bodyBg, 0.8)
    shape(c, face, x, ly + 6, clipW, rh - 12, { radius: 10, stroke: col, strokeWidth: 2, animate: 'card' })
    shape(c, col, x, ly + 6, 12, rh - 12, { radius: 4, animate: false })
    text(c, 'caption', [para(n2(i))], x + 28, ly + 10, 60, 36, 16, { color: col, weight: 700, animate: false })
    const lw = Math.round(clipW * 0.3)
    text(c, 'heading', [para(st.label)], x + 28, ly + 40, lw, rh - 52, 26, { valign: 'top', color: inkOn(c, face), animate: 'body' })
    text(c, 'body', [para(st.detail)], x + 44 + lw, ly + 12, clipW - lw - 64, rh - 24, 20, { color: inkOn(c, face), valign: 'middle', animate: false })
  })
}
const tracksFits = (c: Ctx, s: C<'process'> | C<'timeline'>) => {
  if (!wide(c)) return false
  const rh = Math.min(150, (c.bottom - hy(c) - 56) / s.steps.length)
  const clipW = Math.round(inner(c) * 0.56), lw = Math.round(clipW * 0.3)
  return s.steps.every((st) => need24(c, [para(st.detail)], clipW - lw - 64) <= rh - 24 && textNeed(c, 'heading', [para(st.label)], lw, 22) <= rh - 52)
}

/** The picture on a studio monitor with meters and two knobs under the screen; the points as tape-labelled channels. */
function splitMonitor(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(inner(c) * 0.46), bh = c.bottom - c.M
  const px = c.M, py = c.M, sh = bh - 110
  shape(c, plate(c, 0.09), px, py, pw, bh, { radius: 14, stroke: plate(c, 0.18), strokeWidth: 2, animate: 'card' })
  contentImage(c, s, px + 22, py + 22, pw - 44, sh - 22, 6)
  leds(c, px + 30, py + sh + 26, pw - 240, 14, 0.74, 26)
  leds(c, px + 30, py + sh + 58, pw - 240, 14, 0.6, 26)
  knob(c, px + pw - 150, py + sh + 54, 24, 0.4)
  knob(c, px + pw - 66, py + sh + 54, 24, 0.75)
  const x = px + pw + 80, w = c.W - c.M - x
  const y = header(c, s.title, { x, width: w, size: 56 })
  const n = s.bullets.length
  const rh = Math.min(200, (c.bottom - y) / n)
  s.bullets.forEach((b, i) => {
    const ry = y + i * rh
    shape(c, TAPE, x, ry + 10, 72, 44, { radius: 3, rotation: i % 2 ? 1.5 : -1.5, animate: false })
    text(c, 'caption', [para(n2(i))], x, ry + 10, 72, 44, 18, { color: inkOn(c, TAPE), weight: 700, align: 'center', valign: 'middle', animate: false })
    dotAt(c, x + 36, ry + 74, 6, i === 0 ? k(c).accent : plate(c, 0.25))
    text(c, 'body', [para(b)], x + 100, ry + 4, w - 100, rh - 16, 26, { animate: 'body' })
  })
}
const monitorFits = (c: Ctx, s: C<'split-image-text'>) => {
  if (!wide(c)) return false
  const w = c.W - c.M - (c.M + Math.round(inner(c) * 0.46) + 80) - 100
  const rh = Math.min(200, (c.bottom - hy(c)) / s.bullets.length)
  return s.bullets.every((b) => need24(c, [para(b)], w) <= rh - 16)
}

// ── registry ─────────────────────────────────────────────────────────────────

export const MARKETING: R5Set = {
  variants: {
    chart: { 'fp-stub': { draw: chartStub, ...W }, 'fd-post': { draw: chartPost, ...W }, 'mx-rack': { draw: chartRack, ...W } },
    table: { 'fp-board': { draw: tableBoard, ...W }, 'fd-creators': { draw: tableCreators, ...W }, 'mx-strip': { draw: tableStrip, ...W } },
    metrics: { 'fp-tags': { draw: metricsTags, fits: tagsFits }, 'fd-stories': { draw: metricsStories, fits: storiesFits }, 'mx-faders': { draw: metricsFaders, fits: fadersFits } },
    funnel: { 'mx-meters': { draw: funnelMeters, fits: metersFits } },
    timeline: { 'fp-route': { draw: stepsRoute, fits: routeFits }, 'mx-tracks': { draw: stepsTracks, fits: tracksFits } },
    process: { 'fd-thread': { draw: stepsThread, fits: threadFits }, 'mx-signal': { draw: stepsSignal, fits: signalFits } },
    comparison: { 'fp-from-to': { draw: comparisonFromTo, fits: fromToFits }, 'mx-ab': { draw: comparisonAB, fits: abFits } },
    pillars: { 'fp-personas': { draw: pillarsPersonas, fits: personasFits }, 'fd-reels': { draw: pillarsReels, fits: reelsFits } },
    matrix: { 'fd-audit': { draw: matrixAudit, fits: auditFits } },
    'split-image-text': { 'fp-window': { draw: splitWindow, fits: windowFits }, 'fd-phone': { draw: splitPhone, fits: phoneFits }, 'mx-monitor': { draw: splitMonitor, fits: monitorFits } },
  } as never,
  covers: { 'fp-boarding': { draw: coverBoarding, ...W }, 'fd-profile': { draw: coverProfile, ...W }, 'mx-console': { draw: coverConsole, ...W } },
}
