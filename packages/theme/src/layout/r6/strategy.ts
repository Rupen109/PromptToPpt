import type { SlideContent } from '@prompttoppt/validation'
import { accentOn, chartEl, contentImage, contrastRatio, fmt, hairline, inkOn, inkPanel, inner, kick, maxCells, mix, n2, onBg, pal, para, picture, seriesStats, shape, solid, strong, text, textNeed, tint, withUnit, type Ctx, type Cover, type R5Set } from './kit'

/**
 * Round 6, Business & Strategy: the compositions of three templates, none shared with any other template (docs/TEMPLATE_REDESIGN_PLAN.md "Round 6").
 *  · BULLSEYE (light)     bull-*  an annual strategy and OKR plan: target rings, one coral arrow, a goal tree, key results as capsules, a target quadrant
 *  · PRE-READ (light)     prer-*  a quarterly board pre-read: a binder page with index tabs down its right edge and punch holes, answer-first charts, a scorecard, decisions with tick boxes
 *  · TRANSIT MAP (dark)   tmap-*  a transformation plan drawn as a metro map: coloured lines, stations, interchanges, a departures board, hanging platform signs
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
const wide = (c: Ctx) => c.W >= c.H * 1.6
const W = { fits: wide }
const ink = (c: Ctx) => pal(c).textPrimary
const P = (c: Ctx) => pal(c).primary
const A = (c: Ctx) => pal(c).accent
const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
const isDarkBg = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
/** a slightly raised face on the slide body (lighter on a dark slide, darker on a light one) */
const raise = (c: Ctx, t: number) => mix(c.bodyBg, isDarkBg(c) ? '#FFFFFF' : '#000000', t)
/** a chart's labels read as time (quarters, years, months, weeks): only then are "latest" and "change" meaningful */
const timeLike = (s: C<'chart'>) => !isPie(s) && /^(Q[1-4]|H[12]|FY|W\d|Week|Month|(19|20)\d\d|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.test((s.labels[0] ?? '').trim())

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
const disc = (c: Ctx, cx: number, cy: number, r: number, fill: string, decorative = true) => shape(c, fill, cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', ...(decorative ? { decorative: true } : { animate: 'card' as const }) })

// ═══════════════════════════ BULLSEYE (light) ═══════════════════════════

/** a small target: two rings and a coral centre */
function target(c: Ctx, cx: number, cy: number, r: number) {
  ring(c, cx, cy, r, P(c), Math.max(3, Math.round(r * 0.14)))
  ring(c, cx, cy, r * 0.58, P(c), Math.max(3, Math.round(r * 0.14)))
  disc(c, cx, cy, r * 0.24, A(c))
}
/** a target icon, the title beside it, a hairline with a short coral run under both: returns where the body starts */
function bullHead(c: Ctx, title: string): number {
  target(c, c.M + 30, c.M + 62, 30)
  text(c, 'title', [para(title)], c.M + 86, c.M, inner(c) - 86, 124, 56, { weight: 700, valign: 'middle', min: 32 })
  shape(c, hairline(c), c.M, c.M + 146, inner(c), 2, { animate: false })
  shape(c, A(c), c.M, c.M + 143, 132, 8, { radius: 4, animate: 'accent' })
  return c.M + 146 + 36
}
const bullColors = (c: Ctx, n: number) => {
  const base = [P(c), A(c), mix(P(c), A(c), 0.5), mix(P(c), c.bodyBg, 0.5), mix(A(c), c.bodyBg, 0.45), ink(c)]
  return Array.from({ length: n }, (_, i) => base[i % base.length]!)
}

/** A target: rings of tint bleeding off the right edge, the picture in the bull (a solid centre when there is none), a coral arrow struck into it; the title on the left. */
function coverBull(c: Ctx, s: Cover) {
  const R = c.H * 0.27
  const cx = c.W * 0.73, cy = c.H * 0.5
  ;[2.5, 2.05, 1.62, 1.24].forEach((f, i) => disc(c, cx, cy, R * f, i % 2 ? c.bodyBg : tint(c, P(c), i === 0 ? 0.95 : 0.9)))
  ring(c, cx, cy, R * 1.62, mix(P(c), c.bodyBg, 0.55), 3)
  ring(c, cx, cy, R * 2.5, mix(P(c), c.bodyBg, 0.7), 3)
  if (c.photo) {
    disc(c, cx, cy, R + 14, solid(P(c)))
    picture(c, c.photo, cx - R, cy - R, 2 * R, 2 * R, { clip: 'circle' })
  } else {
    disc(c, cx, cy, R, solid(P(c)))
    disc(c, cx, cy, R * 0.62, c.bodyBg)
    disc(c, cx, cy, R * 0.3, A(c))
  }
  // the arrow: from the upper right into the edge of the bull
  const ux = -0.64, uy = 0.77
  const hx = cx - ux * R * 1.02, hy = cy - uy * R * 1.02
  const tx = cx - ux * R * 2.25, ty = Math.max(30, cy - uy * R * 2.25)
  seg(c, tx, ty, hx - ux * 30, hy - uy * 30, A(c), 12)
  const ang = (Math.atan2(uy, ux) * 180) / Math.PI
  shape(c, A(c), hx - ux * 30 - 30, hy - uy * 30 - 30, 60, 60, { shape: 'triangle', rotation: ang + 90, decorative: true })
  for (const d of [-1, 1]) seg(c, tx, ty, tx + (ux * Math.cos(0.6) - d * uy * Math.sin(0.6)) * -50, ty + (uy * Math.cos(0.6) + d * ux * Math.sin(0.6)) * -50, A(c), 8)
  const w = c.W * 0.5 - c.M
  text(c, 'title', [para(s.title)], c.M, c.H * 0.12, w, c.H * 0.52, 104, { weight: 700, valign: 'bottom', min: 44, lineHeight: 1.02 })
  shape(c, A(c), c.M, c.H * 0.67, 150, 10, { radius: 5, animate: 'accent' })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, c.H * 0.7, w, c.bottom - c.H * 0.7, 30, { color: 'textSecondary', min: 18 })
}

/** The goal in the bull: the figure inside a solid centre ringed by targets on the right; the meaning on the left, the context as rows marked with small targets. */
function bigNumberBull(c: Ctx, s: C<'big-number'>) {
  const r = Math.min(270, (c.bottom - c.M) * 0.33)
  const cx = c.W - c.M - r - 60, cy = (c.M + c.bottom) / 2 + 10
  ;[r * 1.78, r * 1.48, r * 1.22].forEach((rr, i) => ring(c, cx, cy, rr, mix(P(c), c.bodyBg, 0.45 + i * 0.12), i === 2 ? 10 : 4))
  const face = solid(P(c))
  disc(c, cx, cy, r, face, false)
  ring(c, cx, cy, r * 0.84, mix(onBg(c, face), face, 0.7), 3)
  text(c, 'metric', [para(s.value)], cx - r * 0.78, cy - r * 0.42, r * 1.56, r * 0.84, 150, { color: onBg(c, face), align: 'center', valign: 'middle', min: 48, weight: 800 })
  const lw = cx - r * 1.3 - c.M - 30
  let y = c.M
  if (s.title) { kick(c, s.title, c.M, y + 6, lw, strong(c)); y += 56 }
  const n = s.context.length
  const lh = n ? Math.min(330, (c.bottom - y) * 0.48) : c.bottom - y - 40
  text(c, 'title', [para(s.label)], c.M, y, lw, lh, 60, { valign: 'bottom', min: 26, weight: 700 })
  shape(c, A(c), c.M, y + lh + 22, 120, 8, { radius: 4, animate: 'accent' })
  if (!n) return
  const top = y + lh + 60
  const rh = Math.min(150, (c.bottom - top) / n)
  s.context.forEach((t, i) => {
    const ry = top + i * rh
    target(c, c.M + 20, ry + Math.min(rh / 2, 34), 18)
    text(c, 'body', [para(t)], c.M + 64, ry, lw - 64, rh, 30, { valign: rh > 90 ? 'top' : 'middle', min: 16, animate: false })
  })
}

/** Key results as capsules: a target at the start, the figure, then what it measures and its detail. */
function metricsBull(c: Ctx, s: C<'metrics'>) {
  const y = bullHead(c, s.title)
  const n = s.metrics.length
  const gap = 20
  const rh = Math.min(190, (c.bottom - y - gap * (n - 1)) / n)
  const top = y + Math.round((c.bottom - y - (rh * n + gap * (n - 1))) * 0.35)
  const face = tint(c, P(c), 0.93)
  s.metrics.forEach((m, i) => {
    const ry = top + i * (rh + gap)
    shape(c, face, c.M, ry, inner(c), rh, { radius: rh / 2, animate: 'card' })
    const tr = Math.min(rh * 0.34, 50)
    target(c, c.M + rh / 2, ry + rh / 2, tr)
    const vx = c.M + rh + 6, vw = inner(c) * 0.25
    text(c, 'metric', [para(m.value)], vx, ry + 6, vw, rh - 12, 84, { color: strong(c), valign: 'middle', min: 34, weight: 800, animate: 'metric' })
    shape(c, mix(P(c), face, 0.7), vx + vw + 14, ry + rh * 0.22, 3, rh * 0.56, { animate: false })
    const lx = vx + vw + 50, lw = c.W - c.M - lx - rh * 0.4
    if (m.detail) {
      text(c, 'heading', [para(m.label)], lx, ry + 10, lw, rh * 0.5 - 10, 34, { valign: 'bottom', min: 18, animate: false })
      text(c, 'caption', [para(m.detail)], lx, ry + rh * 0.5 + 4, lw, rh * 0.5 - 14, 24, { color: 'textSecondary', min: 14, animate: false })
    } else text(c, 'heading', [para(m.label)], lx, ry + 8, lw, rh - 16, 34, { valign: 'middle', min: 18, animate: false })
  })
}

/** A goal tree: a target at the top, a trunk and a bus, one objective card hanging from each drop. */
function pillarsBull(c: Ctx, s: C<'pillars'>) {
  let y = bullHead(c, s.title)
  if (s.intro) {
    const h = Math.min(110, textNeed(c, 'body', [para(s.intro)], inner(c) * 0.8, 26) + 8)
    text(c, 'body', [para(s.intro)], c.M + inner(c) * 0.1, y - 6, inner(c) * 0.8, h, 26, { color: 'textSecondary', align: 'center', min: 15 })
    y += h + 4
  }
  const n = s.pillars.length
  const gap = 30
  const cw = (inner(c) - gap * (n - 1)) / n
  const rr = 30, rx = c.W / 2, ry = y + rr
  target(c, rx, ry, rr)
  const busY = ry + rr + 30
  const xs = s.pillars.map((_, i) => c.M + i * (cw + gap) + cw / 2)
  shape(c, P(c), rx - 3, ry + rr, 6, busY - ry - rr, { animate: false })
  shape(c, P(c), xs[0]! - 3, busY - 3, xs[n - 1]! - xs[0]! + 6, 6, { animate: 'accent' })
  const cy = busY + 34
  xs.forEach((x) => shape(c, P(c), x - 3, busY, 6, cy - busY, { animate: false }))
  const ch = c.bottom - cy
  const face = tint(c, P(c), 0.94)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    shape(c, face, x, cy, cw, ch, { radius: 26, stroke: mix(P(c), face, 0.55), strokeWidth: 3, animate: 'card' })
    const chip = i === 0 ? solid(A(c)) : solid(P(c))
    disc(c, x + 34 + 30, cy + 34 + 30, 30, chip, false)
    text(c, 'caption', [para(n2(i))], x + 34, cy + 34, 60, 60, 22, { color: onBg(c, chip), align: 'center', valign: 'middle', min: 14, weight: 800, animate: false })
    text(c, 'heading', [para(p.heading)], x + 30, cy + 112, cw - 60, 120, 36, { min: 18, valign: 'top', animate: false })
    text(c, 'body', [para(p.detail)], x + 30, cy + 240, cw - 60, ch - 264, 28, { color: 'textSecondary', min: 14, animate: false })
  })
}

/** The takeaway in a coral-tinted capsule under the title (a target at its start); the chart beneath it, across the slide. */
function chartBull(c: Ctx, s: C<'chart'>) {
  const y = bullHead(c, s.title)
  const tw = inner(c) - 170
  const bh = Math.round(Math.min(170, Math.max(110, textNeed(c, 'heading', [para(s.takeaway)], tw, 32) + 40)))
  const face = tint(c, A(c), 0.86)
  shape(c, face, c.M, y, inner(c), bh, { radius: bh / 2, animate: 'card' })
  target(c, c.M + bh / 2 + 6, y + bh / 2, Math.min(36, bh * 0.3))
  text(c, 'heading', [para(s.takeaway)], c.M + bh + 20, y + 6, tw - 40, bh - 12, 32, { valign: 'middle', min: 18 })
  const cy = y + bh + 30
  const n = isPie(s) ? s.labels.length : s.series.length
  chartEl(c, s, c.M, cy, inner(c), c.bottom - cy, { colors: bullColors(c, n), legend: n > 1 ? (isPie(s) ? 'right' : 'bottom') : 'none' })
}

/** The table on a rounded tinted panel: a solid header in the primary, quiet zebra rows, the largest figure of each column ringed in coral tint. */
function tableBull(c: Ctx, s: C<'table'>) {
  const y = bullHead(c, s.title)
  const pad = 26
  const f = tableFit(s, c.bottom - y - 2 * pad, inner(c) - 2 * pad)
  const face = tint(c, P(c), 0.94)
  shape(c, face, c.M, y, inner(c), f.h + 2 * pad, { radius: 30, animate: 'card' })
  const hf = solid(P(c))
  tbl(c, s, c.M + pad, y + pad, inner(c) - 2 * pad, f.h, { fontSize: f.fontSize, columnWidths: f.columnWidths, headerFill: hf, headerColor: onBg(c, hf), rowFill: 'none', altRowFill: mix(face, P(c), 0.07), textColor: inkOn(c, face), borderColor: mix(face, P(c), 0.25), highlights: maxCells(s, mix(face, A(c), 0.3)) })
}

/** A track across the slide that ends in an arrowhead; each step is a target on it (the last one, the goal, solid coral), its name and note beneath. */
function timelineBull(c: Ctx, s: C<'timeline'> | C<'process'>) {
  const y = bullHead(c, s.title)
  const n = s.steps.length
  const cw = inner(c) / n
  const ty = y + 52
  shape(c, tint(c, P(c), 0.78), c.M, ty - 7, inner(c) - 34, 14, { radius: 7, animate: 'accent' })
  shape(c, A(c), c.W - c.M - 40, ty - 22, 40, 44, { shape: 'triangle', rotation: 90, decorative: true })
  s.steps.forEach((st, i) => {
    const x = c.M + cw * (i + 0.5)
    const last = i === n - 1
    disc(c, x, ty, last ? 46 : 36, c.bodyBg)
    if (last) { disc(c, x, ty, 40, solid(A(c))); ring(c, x, ty, 24, c.bodyBg, 5); disc(c, x, ty, 9, c.bodyBg) } else target(c, x, ty, 32)
    text(c, 'heading', [para(st.label)], x - cw / 2 + 12, ty + 66, cw - 24, 84, 36, { color: last ? strong(c) : 'textPrimary', align: 'center', valign: 'top', min: 16, animate: false, weight: 700 })
    text(c, 'body', [para(st.detail)], x - cw / 2 + 14, ty + 158, cw - 28, c.bottom - ty - 158, 28, { color: 'textSecondary', align: 'center', min: 14, animate: false })
    if (i > 0) shape(c, hairline(c), c.M + cw * i, ty + 70, 2, c.bottom - ty - 70, { animate: false })
  })
}

/** Four rounded quarters meeting at a target; the top-right one (the best on both axes) in solid primary. Axis names with arrows. */
function matrixBull(c: Ctx, s: C<'matrix'>) {
  const y = bullHead(c, s.title)
  const axL = s.yLabel ? 64 : 0, axB = s.xLabel ? 58 : 0
  const x0 = c.M + axL, w = inner(c) - axL, h = c.bottom - y - axB
  const gap = 22
  const cw = (w - gap) / 2, ch = (h - gap) / 2
  const cx = x0 + w / 2, cy = y + h / 2
  const R = Math.min(96, ch * 0.4)
  const cells = s.quadrants.map((q, i) => {
    const col = i % 2, row = Math.floor(i / 2)
    const face = i === 1 ? solid(P(c)) : tint(c, P(c), row === 0 ? 0.9 : 0.95)
    const x = x0 + col * (cw + gap), qy = y + row * (ch + gap)
    shape(c, face, x, qy, cw, ch, { radius: 30, animate: 'card' })
    return { q, i, col, x, qy, face }
  })
  disc(c, cx, cy, R + 18, c.bodyBg)
  target(c, cx, cy, R)
  cells.forEach(({ q, i, col, x, qy, face }) => {
    const inset = R + 6
    const tx = x + 40 + (col === 1 ? inset : 0), tw = cw - 80 - inset
    text(c, 'heading', [para(q.heading)], tx, qy + 26, tw, 70, 38, { color: i === 1 ? onBg(c, face) : strong(c), min: 18, animate: false, weight: 700 })
    text(c, 'body', q.bullets.map((b) => para(b, 'bullet')), tx, qy + 104, tw, ch - 124, 28, { color: onBg(c, face), min: 14, byParagraph: true })
  })
  if (s.xLabel) {
    text(c, 'caption', [para(s.xLabel)], x0, c.bottom - 50, w - 64, 50, 22, { color: 'textSecondary', align: 'right', valign: 'middle', min: 14, uppercase: true, tracking: 3, weight: 700, animate: false })
    shape(c, A(c), x0 + w - 44, c.bottom - 38, 30, 26, { shape: 'triangle', rotation: 90, decorative: true })
  }
  if (s.yLabel) {
    text(c, 'caption', [para(s.yLabel)], c.M - h / 2 + 20, y + h / 2 - 20, h, 40, 22, { color: 'textSecondary', align: 'center', min: 14, uppercase: true, tracking: 3, weight: 700, rotation: -90, animate: false })
    shape(c, A(c), c.M + 5, y, 30, 26, { shape: 'triangle', decorative: true })
  }
}

/** The picture in a circle ringed like a target on the right; the title and points on the left, each point marked with a small target. */
function splitBull(c: Ctx, s: C<'split-image-text'>) {
  const d = Math.min(c.H * 0.74, c.W * 0.4)
  const cx = c.W - c.M - d / 2 + 20, cy = c.H / 2
  ;[d / 2 + 150, d / 2 + 90, d / 2 + 36].forEach((r, i) => ring(c, cx, cy, r, mix(P(c), c.bodyBg, 0.5 + i * 0.12), i === 2 ? 12 : 4))
  contentImage(c, s, cx - d / 2, cy - d / 2, d, d, 0, { clip: 'circle' })
  disc(c, cx - d / 2 - 36, cy, 16, A(c))
  const w = cx - d / 2 - 140 - c.M
  text(c, 'title', [para(s.title)], c.M, c.M, w, 240, 60, { weight: 700, valign: 'bottom', min: 32 })
  shape(c, A(c), c.M, c.M + 266, 120, 8, { radius: 4, animate: 'accent' })
  const top = c.M + 320
  const n = s.bullets.length
  const rh = Math.min(150, (c.bottom - top) / n)
  s.bullets.forEach((b, i) => {
    const ry = top + i * rh
    target(c, c.M + 20, ry + Math.min(rh / 2, 36), 18)
    text(c, 'body', [para(b)], c.M + 66, ry, w - 66, rh, 32, { valign: rh > 100 ? 'top' : 'middle', min: 16, animate: false })
  })
}

// ═══════════════════════════ PRE-READ (light) ═══════════════════════════

const TAB_W = 74
/** where the binder page ends on the right (the index tabs stand out beyond it) */
const pageRight = (c: Ctx) => c.W - TAB_W - 30
const prerTabs = (c: Ctx) => [solid(P(c)), A(c), '#2A9D8F', '#E76F51', '#8D99AE']
const sheetOf = (c: Ctx) => (isDarkBg(c) ? mix(c.bodyBg, '#FFFFFF', 0.07) : mix(c.bodyBg, '#FFFFFF', 0.82))
/** the index tabs down the right edge: the slide's own tab standing furthest out in full colour, the rest shorter and muted */
function tabs(c: Ctx, active: number, full = false) {
  const t = prerTabs(c)
  const top = c.M * 0.55, th = (c.H - 2 * top) / t.length
  t.forEach((f, i) => {
    const on = full || i === active
    shape(c, on ? f : mix(f, c.bodyBg, 0.55), pageRight(c) - 30, top + i * th + 6, TAB_W + 30 - (on ? 0 : 22), th - 12, { radius: 12, decorative: true })
  })
}
/** a binder page: the sheet from the left edge to the tabs, three punch holes down its left margin */
function prerPage(c: Ctx, active: number) {
  tabs(c, active)
  shape(c, sheetOf(c), 0, 0, pageRight(c), c.H, { decorative: true })
  shape(c, hairline(c), pageRight(c) - 2, 0, 2, c.H, { decorative: true })
  for (const f of [0.2, 0.5, 0.8]) { disc(c, 40, c.H * f, 15, c.bodyBg); ring(c, 40, c.H * f, 15, hairline(c), 2) }
}
const L = (c: Ctx) => c.M + 24
const Rt = (c: Ctx) => pageRight(c) - 64
const cw6 = (c: Ctx) => Rt(c) - L(c)
/** the title on the page with a short bar in the slide's tab colour and a hairline: returns where the body starts */
function prerHead(c: Ctx, title: string, active: number): number {
  prerPage(c, active)
  const y = c.M - 16
  text(c, 'title', [para(title)], L(c), y, cw6(c) * 0.92, 128, 54, { weight: 700, valign: 'bottom', min: 30 })
  shape(c, hairline(c), L(c), y + 146, cw6(c), 2, { animate: false })
  shape(c, prerTabs(c)[active]!, L(c), y + 142, 96, 10, { animate: 'accent' })
  return y + 148 + 34
}

/** The binder's front cover: a dark board over the index tabs, a white label holding the title, the subtitle under it, the picture in a window on the right. */
function coverPrer(c: Ctx, s: Cover) {
  tabs(c, 0, true)
  const board = inkPanel(c)
  shape(c, board, 0, 0, pageRight(c), c.H, { decorative: true })
  shape(c, mix(board, '#000000', 0.25), 0, 0, 88, c.H, { decorative: true })
  for (const f of [0.2, 0.5, 0.8]) disc(c, 44, c.H * f, 14, mix(board, '#000000', 0.5))
  const px = pageRight(c) * 0.62, pw = pageRight(c) - 70 - px
  if (c.photo) {
    shape(c, A(c), px - 12, c.M - 12, pw + 24, c.H - 2 * c.M + 24, { radius: 14, decorative: true })
    picture(c, c.photo, px, c.M, pw, c.H - 2 * c.M, { radius: 6 })
  } else {
    ring(c, px + pw / 2, c.H / 2, pw * 0.4, A(c), 18)
    ring(c, px + pw / 2, c.H / 2, pw * 0.25, mix(A(c), board, 0.5), 6)
  }
  const lx = 168, lw = px - 80 - lx
  const label = mix('#FFFFFF', c.bodyBg, 0.06)
  const lh = Math.round(Math.min(c.H * 0.5, Math.max(c.H * 0.3, textNeed(c, 'title', [para(s.title)], lw - 96, 92) + 130)))
  const ly = Math.round(c.H * 0.42 - lh / 2)
  shape(c, label, lx, ly, lw, lh, { radius: 10, animate: 'card' })
  shape(c, A(c), lx, ly, lw, 14, { radius: 6, animate: false })
  text(c, 'title', [para(s.title)], lx + 48, ly + 50, lw - 96, lh - 90, 92, { color: inkOn(c, label, 7), valign: 'bottom', min: 36, weight: 700, lineHeight: 1.02 })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], lx, ly + lh + 44, lw, c.H - ly - lh - 44 - c.M, 30, { color: onBg(c, board), min: 18 })
}

/** The binder's index: each item behind a coloured tab chip with its number, its name and note, ruled; two columns when there are many. */
function agendaPrer(c: Ctx, s: C<'agenda'>) {
  const y = prerHead(c, s.title, 0)
  const n = s.items.length
  const cols = n > 5 ? 2 : 1
  const per = Math.ceil(n / cols)
  const gap = 70
  const colW = (cw6(c) - gap * (cols - 1)) / cols
  const rh = Math.min(150, (c.bottom - y) / per)
  const t = prerTabs(c)
  s.items.forEach((it, i) => {
    const col = Math.floor(i / per), row = i % per
    const x = L(c) + col * (colW + gap), ry = y + row * rh
    const f = t[i % t.length]!
    const chipH = Math.min(78, rh - 24)
    shape(c, f, x, ry + (rh - chipH) / 2, 104, chipH, { radius: 12, animate: 'card' })
    text(c, 'metric', [para(n2(i))], x, ry + (rh - chipH) / 2, 92, chipH, 34, { color: onBg(c, f), align: 'center', valign: 'middle', min: 16, animate: false })
    const tx = x + 136, tw = colW - 136
    if (it.detail) {
      text(c, 'heading', [para(it.label)], tx, ry + 8, tw, rh * 0.52 - 8, 36, { valign: 'bottom', min: 18, animate: false })
      text(c, 'caption', [para(it.detail)], tx, ry + rh * 0.52 + 2, tw, rh * 0.48 - 12, 24, { color: 'textSecondary', min: 14, animate: false })
    } else text(c, 'heading', [para(it.label)], tx, ry, tw, rh, 36, { valign: 'middle', min: 18, animate: false })
    shape(c, hairline(c), x, ry + rh - 1, colW, 2, { animate: false })
  })
}

/** A scorecard: one ruled row per measure, a tab-coloured edge, the figure large, what it measures, and its comparison in a chip with an arrow that follows the sign. */
function metricsPrer(c: Ctx, s: C<'metrics'>) {
  const y = prerHead(c, s.title, 1)
  const n = s.metrics.length
  const rh = Math.min(184, (c.bottom - y) / n)
  const t = prerTabs(c)
  const chipFace = tint(c, P(c), 0.9)
  s.metrics.forEach((m, i) => {
    const ry = y + i * rh
    shape(c, t[i % t.length]!, L(c), ry + 14, 12, rh - 28, { radius: 6, animate: 'accent' })
    const vw = cw6(c) * 0.27
    text(c, 'metric', [para(m.value)], L(c) + 40, ry + 8, vw, rh - 16, 80, { color: strong(c), valign: 'middle', min: 32, weight: 800 })
    const lx = L(c) + 40 + vw + 30
    const lw = m.detail ? cw6(c) * 0.32 : Rt(c) - lx
    text(c, 'heading', [para(m.label)], lx, ry + 8, lw, rh - 16, 36, { valign: 'middle', min: 18, animate: false })
    if (m.detail) {
      const cx = lx + lw + 40, cwid = Rt(c) - cx
      const ch = rh - 44
      shape(c, chipFace, cx, ry + 22, cwid, ch, { radius: 16, animate: 'card' })
      const sign = /^\s*[+▲↑]/.test(m.detail) ? 1 : /^\s*[-−–▼↓]/.test(m.detail) ? -1 : 0
      const ax = sign ? 64 : 0
      if (sign) shape(c, solid(P(c)), cx + 26, ry + 22 + ch / 2 - 13, 30, 26, { shape: 'triangle', rotation: sign > 0 ? 0 : 180, decorative: true })
      text(c, 'body', [para(m.detail)], cx + 24 + ax, ry + 26, cwid - 48 - ax, ch - 8, 28, { valign: 'middle', min: 14, animate: false })
    }
    shape(c, hairline(c), L(c), ry + rh - 1, cw6(c), 2, { animate: false })
  })
}

/** Answer first: the chart on the page at the left; at the right a dark panel with the reading (latest value and change, when the labels are times) and the takeaway. */
function chartPrer(c: Ctx, s: C<'chart'>) {
  const y = prerHead(c, s.title, 2)
  const pw = cw6(c) * 0.32
  const px = Rt(c) - pw
  const n = isPie(s) ? s.labels.length : s.series.length
  const colors = Array.from({ length: n }, (_, i) => [solid(P(c)), A(c), '#2A9D8F', '#E76F51', '#8D99AE', mix(P(c), c.bodyBg, 0.5)][i % 6]!)
  chartEl(c, s, L(c), y, px - L(c) - 50, c.bottom - y, { colors, legend: n > 1 ? 'bottom' : 'none' })
  const panel = inkPanel(c)
  const st = seriesStats(s)
  const reading = timeLike(s) && st.last !== undefined
  const tNeed = textNeed(c, 'body', [para(s.takeaway)], pw - 80, 32)
  const ph = reading ? c.bottom - y : Math.min(c.bottom - y, Math.max(320, tNeed + 120))
  shape(c, panel, px, y, pw, ph, { radius: 14, animate: 'card' })
  shape(c, A(c), px, y, pw, 12, { radius: 6, animate: false })
  const fg = onBg(c, panel)
  let ty = y + 44
  if (reading && st.last !== undefined) {
    kick(c, s.labels[s.labels.length - 1] ?? '', px + 40, ty, pw - 80, accentOn(c, panel))
    text(c, 'metric', [para(withUnit(fmt(st.last), s.unit))], px + 40, ty + 40, pw - 80, 120, 96, { color: fg, valign: 'middle', min: 36, weight: 800 })
    ty += 170
    if (st.change !== undefined) {
      text(c, 'caption', [para(`${st.change >= 0 ? '+' : '−'}${fmt(Math.abs(st.change))}% since ${s.labels[0] ?? ''}`)], px + 40, ty, pw - 80, 44, 24, { color: fg, min: 14, animate: false })
      ty += 56
    }
    shape(c, mix(fg, panel, 0.6), px + 40, ty + 6, pw - 80, 2, { animate: false })
    ty += 34
  }
  text(c, 'body', [para(s.takeaway)], px + 40, ty, pw - 80, y + ph - ty - 36, 32, { color: fg, min: 16, valign: 'top' })
}

/** The board's table: a solid header band, zebra rows on the page, the largest figure of each column marked in the accent. */
function tablePrer(c: Ctx, s: C<'table'>) {
  const y = prerHead(c, s.title, 3)
  const f = tableFit(s, c.bottom - y, cw6(c))
  const hf = solid(P(c))
  const page = sheetOf(c)
  tbl(c, s, L(c), y, cw6(c), f.h, { fontSize: f.fontSize, columnWidths: f.columnWidths, headerFill: hf, headerColor: onBg(c, hf), rowFill: 'none', altRowFill: mix(page, P(c), 0.05), textColor: inkOn(c, page), borderColor: hairline(c), highlights: maxCells(s, mix(page, A(c), 0.35)) })
}

/** Two options for the board: each a ruled card under a letter badge (A in the primary, B in the accent), its points as rows with an empty tick box. */
function comparisonPrer(c: Ctx, s: C<'comparison'>) {
  const y = prerHead(c, s.title, 4)
  const gap = 90
  const w = (cw6(c) - gap) / 2
  const h = c.bottom - y
  ;[s.left, s.right].forEach((side, i) => {
    const x = L(c) + i * (w + gap)
    const f = i ? A(c) : solid(P(c))
    shape(c, 'none', x, y, w, h, { radius: 14, stroke: hairline(c), strokeWidth: 3, animate: 'card' })
    shape(c, f, x + 30, y + 30, 84, 84, { radius: 12, animate: false })
    text(c, 'metric', [para(i ? 'B' : 'A')], x + 30, y + 30, 84, 84, 50, { color: onBg(c, f), align: 'center', valign: 'middle', min: 30, animate: false })
    text(c, 'heading', [para(side.heading)], x + 140, y + 26, w - 170, 92, 40, { valign: 'middle', min: 20, weight: 700, animate: false })
    shape(c, hairline(c), x + 30, y + 142, w - 60, 2, { animate: false })
    const top = y + 164
    const n = side.bullets.length
    const rh = Math.min(130, (y + h - 20 - top) / n)
    side.bullets.forEach((b, j) => {
      const ry = top + j * rh
      shape(c, 'none', x + 36, ry + Math.min(rh / 2, 40) - 15, 30, 30, { radius: 4, stroke: f, strokeWidth: 4, decorative: true })
      text(c, 'body', [para(b)], x + 92, ry, w - 122, rh, 30, { valign: rh > 90 ? 'top' : 'middle', min: 14, animate: false })
    })
  })
  shape(c, hairline(c), L(c) + w + gap / 2 - 1, y + 40, 2, h - 80, { animate: false })
  shape(c, A(c), L(c) + w + gap / 2 - 13, y + h / 2 - 13, 26, 26, { rotation: 45, decorative: true })
}

/** Decisions asked of the board: one ruled row each with a large empty tick box, its number, the decision and its note; the intro above. */
function pillarsPrer(c: Ctx, s: C<'pillars'>) {
  let y = prerHead(c, s.title, 4)
  if (s.intro) {
    const h = Math.min(100, textNeed(c, 'body', [para(s.intro)], cw6(c), 26) + 8)
    text(c, 'body', [para(s.intro)], L(c), y - 8, cw6(c), h, 26, { color: 'textSecondary', min: 15 })
    y += h + 10
  }
  const n = s.pillars.length
  const rh = Math.min(190, (c.bottom - y) / n)
  const t = prerTabs(c)
  s.pillars.forEach((p, i) => {
    const ry = y + i * rh
    const bs = Math.min(64, rh - 40)
    shape(c, 'none', L(c), ry + rh / 2 - bs / 2, bs, bs, { radius: 8, stroke: solid(P(c)), strokeWidth: 5, animate: 'card' })
    kick(c, n2(i), L(c) + bs + 30, ry + rh / 2 - 20, 60, strong(c))
    const hx = L(c) + bs + 100, hw = cw6(c) * 0.34
    text(c, 'heading', [para(p.heading)], hx, ry + 8, hw, rh - 16, 38, { valign: 'middle', min: 18, weight: 700, animate: false })
    shape(c, t[i % t.length]!, hx + hw + 30, ry + rh * 0.25, 6, rh * 0.5, { animate: false })
    text(c, 'body', [para(p.detail)], hx + hw + 66, ry + 8, Rt(c) - hx - hw - 66, rh - 16, 30, { color: 'textSecondary', valign: 'middle', min: 15, animate: false })
    shape(c, hairline(c), L(c), ry + rh - 1, cw6(c), 2, { animate: false })
  })
}

/** An exhibit: the picture on the page at the left with a tab-coloured edge; the title and numbered points at the right. */
function splitPrer(c: Ctx, s: C<'split-image-text'>) {
  prerPage(c, 2)
  const pw = cw6(c) * 0.47
  const y = c.M - 16
  shape(c, prerTabs(c)[2]!, L(c), y, 12, c.bottom - y, { animate: 'accent' })
  contentImage(c, s, L(c) + 12, y, pw - 12, c.bottom - y, 0)
  const x = L(c) + pw + 70, w = Rt(c) - x
  text(c, 'title', [para(s.title)], x, y, w, 250, 56, { weight: 700, valign: 'bottom', min: 30 })
  shape(c, A(c), x, y + 270, 96, 10, { animate: 'accent' })
  const top = y + 320
  const n = s.bullets.length
  const rh = Math.min(150, (c.bottom - top) / n)
  const t = prerTabs(c)
  s.bullets.forEach((b, i) => {
    const ry = top + i * rh
    const f = t[i % t.length]!
    shape(c, f, x, ry + 8, 56, 48, { radius: 8, animate: false })
    text(c, 'caption', [para(String(i + 1))], x, ry + 8, 56, 48, 22, { color: onBg(c, f), align: 'center', valign: 'middle', min: 14, weight: 800, animate: false })
    text(c, 'body', [para(b)], x + 80, ry, w - 80, rh - 10, 32, { min: 15, animate: false })
  })
}

// ═══════════════════════════ TRANSIT MAP (dark) ═══════════════════════════

/** the colours of the lines: the design's two, then blue, green and violet */
const lines = (c: Ctx) => [P(c), A(c), '#5BC0EB', '#7BD389', '#C77DFF']
const lineOf = (c: Ctx, i: number) => lines(c)[i % 5]!
/** a station: a ring in the line's colour on the slide body */
const station = (c: Ctx, cx: number, cy: number, r: number, color: string, th = Math.max(5, r * 0.36)) => { disc(c, cx, cy, r, c.bodyBg); ring(c, cx, cy, r - th / 2, color, th) }
/** an interchange: a white capsule with a dark edge */
const interchange = (c: Ctx, x: number, y: number, w: number, h: number) => shape(c, isDarkBg(c) ? '#FFFFFF' : c.bodyBg, x, y, w, h, { radius: Math.min(w, h) / 2, stroke: isDarkBg(c) ? mix(c.bodyBg, '#000000', 0.3) : ink(c), strokeWidth: 6, decorative: true })
/** the title, then a short run of line ending at a station, a hairline beyond: returns where the body starts */
function tmapHead(c: Ctx, title: string, li = 0): number {
  text(c, 'title', [para(title)], c.M, c.M - 10, inner(c) * 0.9, 130, 56, { weight: 700, valign: 'bottom', min: 32 })
  const ly = c.M + 150
  shape(c, hairline(c), c.M + 280, ly - 1, inner(c) - 280, 2, { animate: false })
  shape(c, lineOf(c, li), c.M, ly - 7, 270, 14, { radius: 7, animate: 'accent' })
  station(c, c.M + 270, ly, 18, lineOf(c, li))
  return ly + 44
}

/** A network: three parallel lines across the lower third that bend 45° together, ticks for stations, two interchanges; the title above, the picture top right. */
function coverTmap(c: Ctx, s: Cover) {
  const y0 = c.H * 0.72, sp = 34, d = c.H * 0.12, xb = c.W * 0.42
  const th = 16
  for (let i = 0; i < 3; i++) {
    const yi = y0 + i * sp, bx = xb + (2 - i) * 14
    path(c, [[-30, yi], [bx, yi], [bx + d, yi + d], [c.W + 30, yi + d]], lineOf(c, i), th)
    // station ticks: above the top line, below the bottom one
    if (i !== 1) for (const tx of i === 0 ? [c.W * 0.1, c.W * 0.32, c.W * 0.66, c.W * 0.9] : [c.W * 0.06, c.W * 0.28, c.W * 0.58, c.W * 0.84]) {
      const yy = tx < bx ? yi : yi + d
      shape(c, lineOf(c, i), tx - 5, i === 0 ? yy - 26 : yy + 4, 10, 22, { decorative: true })
    }
  }
  interchange(c, c.W * 0.2 - 26, y0 - 26, 52, 2 * sp + 52)
  interchange(c, c.W * 0.76 - 26, y0 + d - 26, 52, 2 * sp + 52)
  const px = c.W * 0.62, pw = c.W - c.M - px, ph = y0 - 90 - c.M
  if (c.photo) {
    picture(c, c.photo, px, c.M, pw, ph, { radius: 26 })
    shape(c, lineOf(c, 0), px + 40, c.M + ph - 8, 16, y0 - (c.M + ph) + 8, { radius: 8, decorative: true })
  } else {
    shape(c, raise(c, 0.08), px, c.M, pw, ph, { radius: 26, decorative: true })
    path(c, [[px + 60, c.M + ph * 0.75], [px + pw * 0.45, c.M + ph * 0.75], [px + pw * 0.45 + ph * 0.4, c.M + ph * 0.35], [px + pw - 60, c.M + ph * 0.35]], lineOf(c, 1), 14)
    station(c, px + 60, c.M + ph * 0.75, 22, lineOf(c, 1))
    station(c, px + pw - 60, c.M + ph * 0.35, 22, lineOf(c, 1))
  }
  const w = px - c.M - 60
  text(c, 'title', [para(s.title)], c.M, c.M - 10, w, c.H * 0.46, 104, { weight: 700, valign: 'bottom', min: 40, lineHeight: 1.02 })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, c.M + c.H * 0.46 + 10, w, y0 - 60 - (c.M + c.H * 0.46 + 10), 30, { color: 'textSecondary', min: 18 })
}

/** The figure in a terminus ring at the left; the line runs on from it across the slide, the meaning above it, the context as stations below. */
function bigNumberTmap(c: Ctx, s: C<'big-number'>) {
  const R = Math.min(280, (c.bottom - c.M) * 0.34)
  const cx = c.M + R, cy = c.M + (c.bottom - c.M) * 0.5
  shape(c, lineOf(c, 0), cx, cy - 9, c.W - c.M - cx, 18, { radius: 9, animate: 'accent' })
  disc(c, cx, cy, R, c.bodyBg)
  ring(c, cx, cy, R - 27, lineOf(c, 1), 54)
  text(c, 'metric', [para(s.value)], cx - R * 0.7, cy - R * 0.4, R * 1.4, R * 0.8, 130, { align: 'center', valign: 'middle', min: 40, weight: 800 })
  const x = cx + R + 70, w = c.W - c.M - x
  if (s.title) kick(c, s.title, x, c.M, w, strong(c))
  text(c, 'title', [para(s.label)], x, c.M + (s.title ? 50 : 0), w, cy - 50 - c.M - (s.title ? 50 : 0), 54, { valign: 'bottom', min: 26, weight: 700 })
  const n = s.context.length
  station(c, c.W - c.M - 22, cy, 22, lineOf(c, 0))
  if (!n) return
  const gw = (w - 40 * (n - 1)) / n
  s.context.forEach((t, i) => {
    const gx = x + i * (gw + 40)
    station(c, gx + 18, cy, 18, lineOf(c, 0))
    text(c, 'body', [para(t)], gx, cy + 46, gw, c.bottom - cy - 46, 28, { min: 15, animate: false })
  })
}

/** From one terminus to the other: today in grey at the left, the target in the line colour at the right, joined by a line with an arrow; each side's points as stations down its own branch. */
function comparisonTmap(c: Ctx, s: C<'comparison'>) {
  const y = tmapHead(c, s.title, 1)
  const gap = 110
  const w = (inner(c) - gap) / 2
  const ty = y + 40
  const grey = mix(ink(c), c.bodyBg, 0.5)
  const cols = [grey, lineOf(c, 0)]
  const x1 = c.M + 40, x2 = c.M + w + gap + 40
  shape(c, grey, x1, ty - 8, (x2 - x1) / 2, 16, { decorative: true })
  shape(c, cols[1]!, x1 + (x2 - x1) / 2, ty - 8, (x2 - x1) / 2, 16, { decorative: true })
  shape(c, cols[1]!, x1 + (x2 - x1) / 2 - 22, ty - 24, 44, 48, { shape: 'triangle', rotation: 90, decorative: true })
  ;[s.left, s.right].forEach((side, i) => {
    const x = c.M + i * (w + gap)
    const col = cols[i]!
    const top = ty + 150
    const n = side.bullets.length
    const rh = Math.min(180, (c.bottom - top) / n)
    shape(c, col, x + 40 - 6, ty, 12, top + (n - 1) * rh + Math.min(rh / 2, 36) - ty, { radius: 6, decorative: true })
    station(c, x + 40, ty, 36, col, 14)
    text(c, 'heading', [para(side.heading)], x + 100, ty + 32, w - 110, 84, 42, { valign: 'middle', min: 20, weight: 700, color: i ? strong(c) : 'textPrimary', animate: false })
    side.bullets.forEach((b, j) => {
      const ry = top + j * rh
      station(c, x + 40, ry + Math.min(rh / 2, 36), 15, col, 7)
      text(c, 'body', [para(b)], x + 100, ry, w - 110, rh, 34, { valign: rh > 90 ? 'top' : 'middle', min: 14, animate: false })
    })
  })
}

/** Workstreams as lines: each row a numbered roundel on its own coloured line that runs to a station at the right edge; the name and the note above the line. */
function pillarsTmap(c: Ctx, s: C<'pillars'>) {
  let y = tmapHead(c, s.title, 2)
  if (s.intro) {
    const h = Math.min(100, textNeed(c, 'body', [para(s.intro)], inner(c), 26) + 8)
    text(c, 'body', [para(s.intro)], c.M, y - 10, inner(c), h, 26, { color: 'textSecondary', min: 15 })
    y += h + 6
  }
  const n = s.pillars.length
  const gap = 18
  const lh = Math.min(200, (c.bottom - y - gap * (n - 1)) / n)
  s.pillars.forEach((p, i) => {
    const ry = y + i * (lh + gap)
    const col = lineOf(c, i)
    const ly = ry + lh - 14
    const r = Math.min(40, lh * 0.3)
    shape(c, col, c.M + r, ly - 6, inner(c) - r - 20, 12, { radius: 6, animate: 'accent' })
    station(c, c.W - c.M - 18, ly, 18, col)
    const f = solid(col)
    disc(c, c.M + r, ly - r + 6, r, f, false)
    text(c, 'caption', [para(n2(i))], c.M, ly - 2 * r + 6, 2 * r, 2 * r, 22, { color: onBg(c, f), align: 'center', valign: 'middle', min: 13, weight: 800, animate: false })
    const tx = c.M + 2 * r + 34, hw = inner(c) * 0.3
    text(c, 'heading', [para(p.heading)], tx, ry, hw, lh - 34, 36, { valign: 'bottom', min: 17, weight: 700, animate: false })
    text(c, 'body', [para(p.detail)], tx + hw + 40, ry, c.W - c.M - tx - hw - 40, lh - 34, 28, { color: 'textSecondary', valign: 'bottom', min: 14, animate: false })
  })
}

/** The route: one line across the middle, each phase a station name box on it; the phases' headings and points alternate above and below the line. */
function roadmapTmap(c: Ctx, s: C<'roadmap'>) {
  const y = tmapHead(c, s.title, 0)
  const n = s.phases.length
  const cw = inner(c) / n
  const my = y + (c.bottom - y) / 2
  shape(c, lineOf(c, 0), c.M, my - 9, inner(c), 18, { radius: 9, animate: 'accent' })
  const bw = Math.min(cw * 1.5, inner(c) / 2 - 40)
  const half = (c.bottom - y) / 2 - 52
  s.phases.forEach((p, i) => {
    const x = c.M + cw * (i + 0.5)
    const pw = Math.min(cw - 24, 250)
    const face = i === n - 1 ? solid(lineOf(c, 1)) : c.bodyBg
    shape(c, face, x - pw / 2, my - 30, pw, 60, { radius: 30, stroke: i === n - 1 ? solid(lineOf(c, 1)) : ink(c), strokeWidth: 5, animate: 'card' })
    text(c, 'caption', [para(p.label)], x - pw / 2 + 14, my - 30, pw - 28, 60, 24, { color: onBg(c, face), align: 'center', valign: 'middle', min: 13, weight: 700, animate: false })
    const bx = Math.max(c.M, Math.min(c.W - c.M - bw, x - bw / 2))
    const up = i % 2 === 0
    const by = up ? y : my + 52
    shape(c, mix(ink(c), c.bodyBg, 0.6), x - 1, up ? my - 30 - 22 : my + 30, 2, 22, { animate: false })
    const hh = Math.min(96, half * 0.34)
    if (up) {
      const need = Math.min(half - hh, textNeed(c, 'body', p.bullets.map((b) => para(b, 'bullet')), bw, 26) + 6)
      text(c, 'heading', [para(p.heading)], bx, by + half - need - hh, bw, hh, 38, { valign: 'bottom', min: 16, weight: 700, color: strong(c), align: 'center', animate: false })
      text(c, 'body', p.bullets.map((b) => para(b, 'bullet')), bx, by + half - need, bw, need, 26, { color: 'textSecondary', min: 13, byParagraph: true, animate: false })
    } else {
      text(c, 'heading', [para(p.heading)], bx, by, bw, hh, 38, { valign: 'top', min: 16, weight: 700, color: strong(c), align: 'center', animate: false })
      text(c, 'body', p.bullets.map((b) => para(b, 'bullet')), bx, by + hh, bw, half - hh, 26, { color: 'textSecondary', min: 13, byParagraph: true, animate: false })
    }
  })
}

/** The chart on a raised screen with a key drawn as lines and stations; the takeaway at the foot as the next stop on a short line. */
function chartTmap(c: Ctx, s: C<'chart'>) {
  const y = tmapHead(c, s.title, 0)
  const tw = inner(c) - 140
  const th = Math.round(Math.min(150, Math.max(84, textNeed(c, 'heading', [para(s.takeaway)], tw, 30) + 20)))
  const ty = c.bottom - th
  const ph = ty - 26 - y
  shape(c, raise(c, 0.06), c.M, y, inner(c), ph, { radius: 22, animate: 'card' })
  const keys = (isPie(s) ? s.labels : s.series.map((x) => x.name)).slice(0, 6)
  const colors = Array.from({ length: isPie(s) ? s.labels.length : s.series.length }, (_, i) => lineOf(c, i))
  const kw = Math.min(380, (inner(c) - 80) / Math.max(1, keys.length))
  keys.forEach((k, i) => {
    const kx = c.M + 40 + i * kw
    shape(c, colors[i]!, kx, y + 40, 56, 12, { radius: 6, decorative: true })
    station(c, kx + 56, y + 46, 12, colors[i]!, 5)
    text(c, 'caption', [para(k)], kx + 80, y + 24, kw - 96, 44, 22, { valign: 'middle', min: 13, animate: false })
  })
  chartEl(c, s, c.M + 24, y + 84, inner(c) - 48, ph - 100, { colors, legend: 'none' })
  shape(c, lineOf(c, 1), c.M, ty + th / 2 - 6, 70, 12, { radius: 6, animate: 'accent' })
  station(c, c.M + 84, ty + th / 2, 22, lineOf(c, 1))
  text(c, 'heading', [para(s.takeaway)], c.M + 130, ty, tw, th, 30, { valign: 'middle', min: 17 })
}

/** A departures board: the table on a near-black board under a line-coloured edge, the header in the line colour, faint rules. */
function tableTmap(c: Ctx, s: C<'table'>) {
  const y = tmapHead(c, s.title, 1)
  const pad = 28
  const f = tableFit(s, c.bottom - y - 2 * pad - 10, inner(c) - 2 * pad)
  const board = isDarkBg(c) ? mix(c.bodyBg, '#000000', 0.45) : mix(ink(c), '#000000', 0.25)
  shape(c, board, c.M, y, inner(c), f.h + 2 * pad + 10, { radius: 16, animate: 'card' })
  shape(c, lineOf(c, 0), c.M, y, inner(c), 10, { radius: 5, animate: false })
  const fg = inkOn(c, board, 7)
  tbl(c, s, c.M + pad, y + pad + 10, inner(c) - 2 * pad, f.h, { fontSize: f.fontSize, columnWidths: f.columnWidths, headerFill: 'none', headerColor: accentOn(c, board), rowFill: 'none', altRowFill: mix(board, '#FFFFFF', 0.04), textColor: fg, borderColor: mix(board, '#FFFFFF', 0.14), highlights: maxCells(s, mix(board, lineOf(c, 0), 0.25)) })
}

/** Platform signs hanging from a rail: each figure on a sign in its line's colour, two short posts above it. */
function metricsTmap(c: Ctx, s: C<'metrics'>) {
  const y = tmapHead(c, s.title, 3)
  const n = s.metrics.length
  const gap = 30
  const sw = (inner(c) - gap * (n - 1)) / n
  const railY = y + 10
  shape(c, mix(ink(c), c.bodyBg, 0.55), c.M - 20, railY, inner(c) + 40, 10, { radius: 5, animate: false })
  const sy = railY + 70
  const sh = Math.min(c.bottom - sy, 560)
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (sw + gap)
    const f = solid(lineOf(c, i))
    for (const px of [x + sw * 0.22, x + sw * 0.78]) shape(c, mix(ink(c), c.bodyBg, 0.55), px - 4, railY + 8, 8, sy - railY - 8, { decorative: true })
    shape(c, f, x, sy, sw, sh, { radius: 20, animate: 'card' })
    const fg = onBg(c, f)
    ring(c, x + 56, sy + 58, 24, fg, 9)
    shape(c, fg, x + 22, sy + 52, 68, 12, { radius: 6, decorative: true })
    text(c, 'metric', [para(m.value)], x + 30, sy + 110, sw - 60, 150, 104, { color: fg, valign: 'middle', min: 34, weight: 800 })
    text(c, 'heading', [para(m.label)], x + 30, sy + 276, sw - 60, 108, 32, { color: fg, min: 16, animate: false })
    if (m.detail) {
      shape(c, mix(fg, f, 0.65), x + 30, sy + 394, sw - 60, 2, { animate: false })
      text(c, 'caption', [para(m.detail)], x + 30, sy + 410, sw - 60, sh - 410 - 22, 24, { color: fg, min: 13, animate: false })
    }
  })
}

/** The platform: the picture fills the right of the slide behind three line stripes; the title and the points as stations down a line at the left. */
function splitTmap(c: Ctx, s: C<'split-image-text'>) {
  const px = c.W * 0.54
  contentImage(c, s, px, 0, c.W - px, c.H, 0)
  ;[0, 1, 2].forEach((i) => shape(c, lineOf(c, i), px - 20 - (2 - i) * 22 - 14, 0, 14, c.H, { decorative: true }))
  const w = px - 120 - c.M
  text(c, 'title', [para(s.title)], c.M, c.M, w, 250, 58, { weight: 700, valign: 'bottom', min: 30 })
  const top = c.M + 300
  const n = s.bullets.length
  const rh = Math.min(160, (c.bottom - top) / n)
  const lx = c.M + 22
  shape(c, lineOf(c, 0), lx - 7, top + Math.min(rh / 2, 36), 14, (n - 1) * rh + 1, { radius: 7, decorative: true })
  s.bullets.forEach((b, i) => {
    const ry = top + i * rh
    station(c, lx, ry + Math.min(rh / 2, 36), 22, lineOf(c, 0))
    text(c, 'body', [para(b)], c.M + 74, ry, w - 74, rh, 32, { valign: rh > 100 ? 'top' : 'middle', min: 15, animate: false })
  })
}

export const STRATEGY: R5Set = {
  variants: {
    'big-number': { 'bull-aim': { draw: bigNumberBull, own: true, fits: W.fits }, 'tmap-terminus': { draw: bigNumberTmap, own: true, fits: W.fits } },
    metrics: { 'bull-tracks': { draw: metricsBull, fits: W.fits }, 'prer-scorecard': { draw: metricsPrer, fits: W.fits }, 'tmap-signs': { draw: metricsTmap, fits: W.fits } },
    pillars: { 'bull-tree': { draw: pillarsBull, fits: W.fits }, 'prer-decisions': { draw: pillarsPrer, fits: W.fits }, 'tmap-lanes': { draw: pillarsTmap, fits: W.fits } },
    chart: { 'bull-band': { draw: chartBull, fits: W.fits }, 'prer-answer': { draw: chartPrer, fits: W.fits }, 'tmap-screen': { draw: chartTmap, fits: W.fits } },
    table: { 'bull-panel': { draw: tableBull, fits: W.fits }, 'prer-ledger': { draw: tablePrer, fits: W.fits }, 'tmap-departures': { draw: tableTmap, fits: W.fits } },
    timeline: { 'bull-track': { draw: timelineBull, fits: W.fits } },
    matrix: { 'bull-quadrant': { draw: matrixBull, fits: W.fits } },
    'split-image-text': { 'bull-ringed': { draw: splitBull, fits: W.fits }, 'prer-exhibit': { draw: splitPrer, fits: W.fits }, 'tmap-platform': { draw: splitTmap, fits: W.fits } },
    agenda: { 'prer-index': { draw: agendaPrer, fits: W.fits } },
    comparison: { 'prer-options': { draw: comparisonPrer, fits: W.fits }, 'tmap-fromto': { draw: comparisonTmap, fits: W.fits } },
    roadmap: { 'tmap-route': { draw: roadmapTmap, fits: W.fits } },
  },
  covers: { 'bull-target': { draw: coverBull, fits: W.fits }, 'prer-binder': { draw: coverPrer, fits: W.fits }, 'tmap-network': { draw: coverTmap, fits: W.fits } },
}
