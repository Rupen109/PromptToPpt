import type { SlideContent } from '@prompttoppt/validation'
import { accentOn, chartEl, contentImage, hairline, hug, inkOn, inner, kick, maxCells, mix, n2, onBg, pal, para, picture, seriesStats, shape, solid, stepFill, strong, text, textNeed, tint, W, withUnit, fmt, type Ctx, type Cover } from './kit'
import type { R5Set } from './kit'

/**
 * Round 5, Business & Strategy: the compositions of three templates, none shared with any other template.
 *  · SWISS GRID (light)      sg-*  strict 12-column grid, black rules, one signal red, oversized numerals, flush-left type
 *  · COMMAND CENTER (dark)   cc-*  an operations console: slabs with a status strip, KPI tiles, RAG rows, a risk heat matrix, HUD corner marks
 *  · HORIZON PLAN (dark)     hz-*  a long-range plan: a horizon line and a rising sun, layered strata, a path of waypoints
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
const col = pal
const ink = (c: Ctx) => col(c).textPrimary
const lerpArr = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i))

/** a table with its own text size and column shares (the shared tableEl has neither) */
type Tbl = { fontSize?: number; columnWidths?: number[]; headerFill?: string; headerColor?: string; rowFill?: string; altRowFill?: string; textColor?: string; borderColor?: string; highlights?: { row: number; column: number; fill: string }[] }
function tbl(c: Ctx, s: C<'table'>, x: number, y: number, w: number, h: number, o: Tbl) {
  c.els.push({ type: 'table', id: c.id(), x, y, width: w, height: h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, ...o, animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}
/**
 * Text size and height of a table in `room` pixels: the largest size (up to 44) whose rows, wrapped at their column share, still fit. The renderer lets rows grow with their text
 * (a row is about 2.2 text heights plus extra lines), so `h` is the table's real height, not just the room.
 */
function tableFit(s: C<'table'>, room: number, width = 1728) {
  const shares = s.header.map((_, i) => (i === 0 ? (s.header.length > 2 ? 1.5 : 1.2) : 1))
  const sum = shares.reduce((a, b) => a + b, 0)
  const heightAt = (f: number) => {
    const row = (cells: string[]) => 0.93 * f + 1.3 * f * Math.max(...cells.map((t, i) => Math.max(1, Math.ceil((t.length * 0.56 * f) / Math.max(40, (width * shares[i]!) / sum - 2 * 0.5 * f)))))
    return row(s.header) + s.rows.reduce((a, r) => a + row(r), 0)
  }
  let f = 44
  while (f > 24 && heightAt(f) > room) f -= 2
  return { h: Math.min(room, Math.round(heightAt(f))), fontSize: f, columnWidths: shares }
}

// ═══════════════════════════ SWISS GRID ═══════════════════════════

const red = (c: Ctx) => solid(col(c).accent)
/** a thick black rule with a red tab, then the title flush left: returns where the body starts */
function sgHead(c: Ctx, title: string): number {
  shape(c, ink(c), c.M, c.M, inner(c), 8, { animate: false })
  shape(c, red(c), c.M, c.M, 220, 8, { animate: 'accent' })
  text(c, 'title', [para(title)], c.M, c.M + 28, inner(c) * 0.86, 140, 60, { weight: 800, valign: 'top', min: 34, tracking: -1 })
  return c.M + 28 + 140 + 24
}

/** A strict grid: a thick rule across the top, the subtitle in the first columns, the picture in the right half; the title huge across the foot. */
function coverSg(c: Ctx, s: Cover) {
  const cw = inner(c) / 12
  shape(c, ink(c), c.M, c.M, inner(c), 8, { animate: false })
  shape(c, red(c), c.M, c.M, cw * 2, 8, { animate: 'accent' })
  const px = c.M + cw * 6, py = c.M + 48, pw = cw * 6, ph = c.H * 0.46
  if (c.photo) picture(c, c.photo, px, py, pw, ph)
  else {
    shape(c, red(c), px, py, pw, ph, { animate: 'card' })
    shape(c, 'none', px + pw / 2 - ph * 0.3, py + ph * 0.2, ph * 0.6, ph * 0.6, { shape: 'ellipse', stroke: onBg(c, red(c)), strokeWidth: 8 })
  }
  shape(c, red(c), c.M, py + 8, 28, 28)
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M + 52, py, cw * 5 - 52, c.H * 0.3, 32, { color: 'textSecondary', min: 18 })
  const ty = c.H * 0.6
  text(c, 'title', [para(s.title)], c.M, ty, inner(c), c.H - c.M - ty, 170, { weight: 800, valign: 'bottom', min: 44, tracking: -3, lineHeight: 0.98 })
}

/** The figure on the grid: a column on the left holds the legend (squares in the chart's colours) and the takeaway; the chart fills the other nine columns. */
function chartSg(c: Ctx, s: C<'chart'>) {
  const y = sgHead(c, s.title)
  const cw = inner(c) / 12
  const lw = cw * 3 - 24
  const cx = c.M + cw * 3 + 24
  const pie = s.chartType === 'pie' || s.chartType === 'doughnut'
  const palette = [ink(c), red(c), '#7A7A7A', '#BDBDBD', '#444444', '#E58A8F']
  const colors = lerpArr(pie ? Math.min(12, s.labels.length) : s.series.length, (i) => palette[i % palette.length]!)
  const items = (pie ? s.labels : s.series.map((x) => x.name)).slice(0, 6)
  kick(c, 'Fig. 1', c.M, y, lw, strong(c))
  items.forEach((it, i) => {
    const yy = y + 56 + i * 50
    shape(c, colors[i]!, c.M, yy + 10, 24, 24)
    text(c, 'caption', [para(it)], c.M + 40, yy, lw - 40, 44, 22, { valign: 'middle', min: 16, animate: false })
  })
  const ty = y + 56 + items.length * 50 + 30
  shape(c, ink(c), c.M, ty - 16, lw, 4)
  text(c, 'body', [para(s.takeaway)], c.M, ty, lw, c.bottom - ty, 34, { min: 18 })
  shape(c, hairline(c), cx - 24, y, 2, c.bottom - y)
  chartEl(c, s, cx + 6, y, c.W - c.M - cx - 6, c.bottom - y, { colors, legend: 'none' })
}

/** Rules, not boxes: a heavy black rule above and below, the header in red, hairlines between the rows, the largest figure of each column tinted. */
function tableSg(c: Ctx, s: C<'table'>) {
  const y = sgHead(c, s.title)
  const f = tableFit(s, c.bottom - y - 40)
  shape(c, ink(c), c.M, y + f.h + 14, inner(c), 6)
  tbl(c, s, c.M, y + 8, inner(c), f.h, { fontSize: f.fontSize, columnWidths: f.columnWidths, headerFill: 'none', headerColor: strong(c), rowFill: 'none', altRowFill: 'none', textColor: ink(c), borderColor: mix(ink(c), c.bodyBg, 0.45), highlights: maxCells(s, tint(c, col(c).accent, 0.86)) })
}

/** Oversized figures, one per column, each under its own heavy rule; the first in red. */
function metricsSg(c: Ctx, s: C<'metrics'>) {
  const y = sgHead(c, s.title)
  const n = s.metrics.length
  const cw = inner(c) / n
  s.metrics.forEach((m, i) => {
    const x = c.M + i * cw
    shape(c, i === 0 ? red(c) : ink(c), x, y + 6, cw - 36, 8, { animate: 'accent' })
    text(c, 'metric', [para(m.value)], x, y + 36, cw - 36, 210, 120, { color: i === 0 ? strong(c) : ink(c), weight: 800, min: 54, valign: 'bottom', tracking: -3 })
    text(c, 'heading', [para(m.label)], x, y + 270, cw - 36, 110, 32, { min: 20 })
    if (m.detail) text(c, 'caption', [para(m.detail)], x, y + 392, cw - 36, c.bottom - (y + 392), 22, { color: 'textSecondary', min: 16, animate: false })
    if (i > 0) shape(c, hairline(c), x - 18, y + 36, 2, c.bottom - (y + 36))
  })
}

/** Steps hung from one spine: a square for each, its number huge in red, then the name and the note. */
function stepsSg(c: Ctx, s: C<'process'> | C<'timeline'>) {
  const y = sgHead(c, s.title)
  const n = s.steps.length
  const cw = inner(c) / n
  shape(c, ink(c), c.M, y + 8, inner(c) - 10, 4, { animate: 'accent' })
  shape(c, ink(c), c.W - c.M - 30, y - 6, 30, 30, { shape: 'triangle', rotation: 90 })
  s.steps.forEach((st, i) => {
    const x = c.M + i * cw
    shape(c, i === 0 ? red(c) : ink(c), x, y - 4, 28, 28)
    text(c, 'metric', [para(n2(i))], x, y + 40, cw - 30, 150, 130, { color: strong(c), weight: 800, min: 54, tracking: -3 })
    text(c, 'heading', [para(st.label)], x, y + 206, cw - 36, 110, 34, { min: 20 })
    text(c, 'body', [para(st.detail)], x, y + 330, cw - 36, c.bottom - (y + 330), 30, { color: 'textSecondary', min: 16, animate: false })
    if (i > 0) shape(c, hairline(c), x - 18, y + 44, 2, c.bottom - (y + 44))
  })
}

/** Two columns split by one heavy vertical rule; each side's name over a rule (black and red), its points as ruled rows with a small square. */
function comparisonSg(c: Ctx, s: C<'comparison'>) {
  const y = sgHead(c, s.title)
  const gap = 90
  const cw = (inner(c) - gap) / 2
  shape(c, ink(c), c.W / 2 - 3, y, 6, c.bottom - y)
  ;[s.left, s.right].forEach((side, i) => {
    const x = c.M + i * (cw + gap)
    text(c, 'heading', [para(side.heading)], x, y, cw, 70, 44, { weight: 800, min: 24, valign: 'middle' })
    shape(c, i ? red(c) : ink(c), x, y + 76, cw, 8, { animate: 'accent' })
    const n = side.bullets.length
    const top = y + 100
    const rh = Math.min(150, (c.bottom - top) / n)
    side.bullets.forEach((b, j) => {
      const ry = top + j * rh
      shape(c, i ? red(c) : ink(c), x, ry + rh / 2 - 8, 16, 16)
      text(c, 'body', [para(b)], x + 40, ry, cw - 40, rh, 34, { valign: 'middle', min: 16, animate: false })
      shape(c, hairline(c), x, ry + rh - 1, cw, 2)
    })
  })
}

/** The picture runs off the page on the right (to the top, the foot and the edge); the title and the points on the left, each point under a hairline with its number. */
function splitSg(c: Ctx, s: C<'split-image-text'>) {
  const px = c.W * 0.58
  contentImage(c, s, px, 0, c.W - px, c.H)
  const w = px - c.M - 70
  shape(c, ink(c), c.M, c.M, w, 8, { animate: false })
  shape(c, red(c), c.M, c.M, 200, 8, { animate: 'accent' })
  text(c, 'title', [para(s.title)], c.M, c.M + 28, w, 210, 56, { weight: 800, min: 32, tracking: -1 })
  const top = c.M + 270
  const n = s.bullets.length
  const rh = Math.min(160, (c.bottom - top) / n)
  s.bullets.forEach((b, i) => {
    const ry = top + i * rh
    shape(c, hairline(c), c.M, ry, w, 2)
    text(c, 'metric', [para(n2(i))], c.M, ry, 90, rh, 34, { color: strong(c), valign: 'middle', min: 20, animate: false, weight: 800 })
    text(c, 'body', [para(b)], c.M + 100, ry, w - 100, rh, 36, { valign: 'middle', min: 16, animate: false })
  })
}

// ═══════════════════════════ COMMAND CENTER ═══════════════════════════

const GREEN = '#34D399', AMBER = '#FBBF24', ALERT = '#F87171', SKY = '#38BDF8'
const slabFill = (c: Ctx) => mix(c.bodyBg, '#FFFFFF', 0.07)
const slabEdge = (c: Ctx) => mix(c.bodyBg, '#FFFFFF', 0.18)
/** a raised slab with a fine edge: every console panel */
const slab = (c: Ctx, x: number, y: number, w: number, h: number, fill = slabFill(c), r = 12) => shape(c, fill, x, y, w, h, { radius: r, stroke: slabEdge(c), strokeWidth: 2, animate: 'card' })
/** four L-shaped corner marks round a box */
function brackets(c: Ctx, x: number, y: number, w: number, h: number, color: string, len = 40, t = 5) {
  for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]] as const) {
    shape(c, color, dx > 0 ? cx : cx - len, dy > 0 ? cy : cy - t, len, t, { animate: false })
    shape(c, color, dx > 0 ? cx : cx - t, dy > 0 ? cy : cy - len, t, len, { animate: false })
  }
}
const lights = (c: Ctx, x: number, y: number, d = 22) => [GREEN, AMBER, ALERT].forEach((f, i) => shape(c, f, x + i * (d + 14), y, d, d, { shape: 'ellipse', animate: false }))
/** the title beside a green bar, three status lights at the right, a hairline under */
function ccHead(c: Ctx, title: string): number {
  shape(c, GREEN, c.M, c.M + 22, 10, 92, { animate: 'accent' })
  text(c, 'title', [para(title)], c.M + 36, c.M, inner(c) - 36 - 180, 140, 54, { weight: 700, valign: 'middle', min: 32 })
  lights(c, c.W - c.M - 3 * 22 - 2 * 14, c.M + 59)
  shape(c, slabEdge(c), c.M, c.M + 150, inner(c), 2)
  return c.M + 150 + 30
}
const ccColors = [GREEN, AMBER, SKY, '#FB7185']

/** A console: a status bar across the top with three lights, the title on the left with a status legend at the foot, and a screen on the right (the picture between corner marks, or radar rings). */
function coverCc(c: Ctx, s: Cover) {
  shape(c, slabFill(c), 0, 0, c.W, 72, { animate: false })
  shape(c, GREEN, 0, 72, c.W * 0.22, 4, { animate: 'accent' })
  lights(c, c.M, 25)
  const sx = c.W * 0.56, sy = 72 + c.M, sw = c.W - c.M - sx, sh = c.H - c.M - sy
  slab(c, sx, sy, sw, sh)
  if (c.photo) picture(c, c.photo, sx + 18, sy + 18, sw - 36, sh - 36, { radius: 6 })
  else {
    const cx = sx + sw / 2, cy = sy + sh / 2
    for (const r of [0.44, 0.3, 0.16]) shape(c, 'none', cx - sh * r, cy - sh * r, sh * r * 2, sh * r * 2, { shape: 'ellipse', stroke: mix(GREEN, c.bodyBg, 0.55), strokeWidth: 3 })
    shape(c, mix(GREEN, c.bodyBg, 0.6), sx + 30, cy - 1, sw - 60, 2)
    shape(c, mix(GREEN, c.bodyBg, 0.6), cx - 1, sy + 30, 2, sh - 60)
    shape(c, AMBER, cx + sh * 0.2, cy - sh * 0.24, 26, 26, { shape: 'ellipse' })
  }
  brackets(c, sx - 10, sy - 10, sw + 20, sh + 20, GREEN)
  const tw = sx - c.M - 70
  text(c, 'title', [para(s.title)], c.M, c.H * 0.2, tw, c.H * 0.42, 96, { weight: 700, valign: 'bottom', min: 40 })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, c.H * 0.66, tw, c.H * 0.14, 30, { color: 'textSecondary', min: 18 })
  ;[[GREEN, 'On track'], [AMBER, 'At risk'], [ALERT, 'Off track']].forEach(([f, t], i) => {
    const x = c.M + i * 230
    shape(c, f!, x, c.H - c.M - 38, 22, 22, { shape: 'ellipse', animate: false })
    text(c, 'caption', [para(t!)], x + 36, c.H - c.M - 50, 180, 46, 22, { color: 'textSecondary', valign: 'middle', min: 16, animate: false })
  })
}

/** The chart on a screen with a readout row (the series, the latest value, the change); the takeaway on a status strip under it. */
function chartCc(c: Ctx, s: C<'chart'>) {
  const y = ccHead(c, s.title)
  const stripH = 118, gap = 24
  const ph = c.bottom - y - stripH - gap
  slab(c, c.M, y, inner(c), ph)
  const st = seriesStats(s)
  text(c, 'caption', [para(s.series.map((x) => x.name).slice(0, 2).join(' · '))], c.M + 32, y + 18, inner(c) * 0.42, 60, 22, { color: 'textSecondary', valign: 'middle', min: 16, uppercase: true, tracking: 2, weight: 700, animate: false })
  const chips: [string, string, string][] = []
  if (st.last !== undefined) chips.push(['Latest', withUnit(fmt(st.last), s.unit), GREEN])
  if (st.change !== undefined) chips.push(['Change', `${st.change >= 0 ? '+' : ''}${fmt(st.change)}%`, st.change >= 0 ? GREEN : ALERT])
  chips.forEach(([label, value, f], i) => {
    const w = 330, x = c.W - c.M - 32 - (chips.length - i) * (w + 18) + 18
    const face = mix(c.bodyBg, '#FFFFFF', 0.13)
    shape(c, face, x, y + 18, w, 62, { radius: 10 })
    text(c, 'caption', [para(label)], x + 18, y + 18, 120, 62, 20, { color: 'textSecondary', valign: 'middle', min: 14, uppercase: true, tracking: 2, animate: false })
    text(c, 'metric', [para(value)], x + 130, y + 18, w - 148, 62, 38, { color: f, valign: 'middle', align: 'right', min: 20, animate: false })
  })
  chartEl(c, s, c.M + 24, y + 96, inner(c) - 48, ph - 96 - 14, { colors: ccColors.slice(0, pie(s) ? 4 : s.series.length), legend: s.series.length > 1 ? 'bottom' : 'none' })
  const sy = y + ph + gap
  slab(c, c.M, sy, inner(c), stripH)
  shape(c, GREEN, c.M, sy, 12, stripH, { radius: 6, animate: false })
  text(c, 'heading', [para(s.takeaway)], c.M + 48, sy, inner(c) - 80, stripH, 32, { valign: 'middle', min: 18 })
}
const pie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'

/** The table inside a console slab: a lifted header in green, quiet rows, the largest figure of each column lit. */
function tableCc(c: Ctx, s: C<'table'>) {
  const y = ccHead(c, s.title)
  const pad = 22
  const f = tableFit(s, c.bottom - y - 2 * pad, inner(c) - 2 * pad)
  const h = f.h + 2 * pad
  slab(c, c.M, y, inner(c), h)
  const face = slabFill(c)
  tbl(c, s, c.M + pad, y + pad, inner(c) - 2 * pad, f.h, { fontSize: f.fontSize, columnWidths: f.columnWidths, headerFill: mix(c.bodyBg, '#FFFFFF', 0.16), headerColor: GREEN, rowFill: face, altRowFill: mix(face, '#FFFFFF', 0.06), textColor: ink(c), borderColor: slabEdge(c), highlights: maxCells(s, mix(face, GREEN, 0.3)) })
}

/** KPI tiles: each figure on its own slab under a coloured edge, with its index and corner marks. */
function metricsCc(c: Ctx, s: C<'metrics'>) {
  const y = ccHead(c, s.title)
  const n = s.metrics.length
  const gap = 26
  const tw = (inner(c) - gap * (n - 1)) / n
  const th = Math.min(c.bottom - y, 500)
  const top = y + Math.round((c.bottom - y - th) * 0.3)
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (tw + gap)
    const tone = ccColors[i % 3]!
    slab(c, x, top, tw, th)
    shape(c, tone, x, top, tw, 8, { animate: 'accent' })
    shape(c, tone, x + 30, top + 40, 16, 16, { shape: 'ellipse', animate: false })
    text(c, 'caption', [para(`KPI ${n2(i)}`)], x + 60, top + 28, tw - 90, 40, 20, { color: 'textSecondary', valign: 'middle', min: 14, uppercase: true, tracking: 3, animate: false, weight: 700 })
    text(c, 'metric', [para(m.value)], x + 30, top + 84, tw - 60, 150, 130, { color: tone, min: 40, valign: 'middle' })
    text(c, 'heading', [para(m.label)], x + 30, top + 250, tw - 60, 110, 34, { min: 20 })
    if (m.detail) text(c, 'caption', [para(m.detail)], x + 30, top + 372, tw - 60, th - 372 - 24, 26, { color: 'textSecondary', min: 16, animate: false })
  })
}

/** Status rows: one slab per phase with its label as a pill, its heading and points, and a gauge at the right that fills to how far along the plan it sits. */
function roadmapCc(c: Ctx, s: C<'roadmap'>) {
  const y = ccHead(c, s.title)
  const n = s.phases.length
  const gap = 14
  const rh = Math.min(176, (c.bottom - y - gap * (n - 1)) / n)
  const gw = 230
  s.phases.forEach((p, i) => {
    const ry = y + i * (rh + gap)
    slab(c, c.M, ry, inner(c), rh)
    const pill = solid(stepFill(c, i, n))
    shape(c, pill, c.M + 24, ry + rh / 2 - 27, 190, 54, { radius: 27 })
    text(c, 'caption', [para(p.label)], c.M + 36, ry + rh / 2 - 27, 166, 54, 22, { color: onBg(c, pill), align: 'center', valign: 'middle', min: 13, weight: 800, animate: false })
    const hx = c.M + 244, hw = inner(c) * 0.25
    text(c, 'heading', [para(p.heading)], hx, ry, hw, rh, 36, { valign: 'middle', min: 20, animate: false })
    const bx = hx + hw + 24, bw = c.W - c.M - gw - 60 - bx
    text(c, 'caption', p.bullets.map((b) => para(b, 'bullet')), bx, ry + 8, bw, rh - 16, 28, { color: 'textSecondary', valign: 'middle', min: 15, byParagraph: true, animate: false })
    const gx = c.W - c.M - gw - 28
    shape(c, mix(c.bodyBg, '#FFFFFF', 0.15), gx, ry + rh / 2 - 8, gw, 16, { radius: 8 })
    shape(c, GREEN, gx, ry + rh / 2 - 8, gw * ((i + 1) / n), 16, { radius: 8, animate: 'accent' })
  })
}

/** A risk heat matrix: four cells shaded green to red by position (low effort and low impact cool, high hot), axis names with arrows. */
function matrixCc(c: Ctx, s: C<'matrix'>) {
  const y = ccHead(c, s.title)
  const gap = 18
  const axisW = s.yLabel ? 70 : 0, axisH = s.xLabel ? 60 : 0
  const x0 = c.M + axisW, w = inner(c) - axisW
  const h = c.bottom - y - axisH
  const cw = (w - gap) / 2, ch = (h - gap) / 2
  const heat = [AMBER, ALERT, GREEN, AMBER]
  s.quadrants.forEach((q, i) => {
    const x = x0 + (i % 2) * (cw + gap), cy = y + Math.floor(i / 2) * (ch + gap)
    const tone = heat[i]!
    const face = mix(c.bodyBg, tone, 0.2)
    shape(c, face, x, cy, cw, ch, { radius: 12, stroke: mix(c.bodyBg, tone, 0.6), strokeWidth: 2, animate: 'card' })
    shape(c, tone, x, cy + 14, 10, ch - 28, { radius: 5 })
    text(c, 'heading', [para(q.heading)], x + 36, cy + 14, cw - 66, 64, 40, { color: tone, min: 22, animate: false })
    text(c, 'body', q.bullets.map((b) => para(b, 'bullet')), x + 36, cy + 88, cw - 66, ch - 104, 32, { color: ink(c), min: 15, byParagraph: true })
  })
  if (s.xLabel) {
    text(c, 'caption', [para(s.xLabel)], x0, c.bottom - 48, w - 60, 48, 22, { color: 'textSecondary', align: 'right', valign: 'middle', min: 14, uppercase: true, tracking: 3, weight: 700, animate: false })
    shape(c, col(c).textSecondary, x0 + w - 44, c.bottom - 36, 28, 24, { shape: 'triangle', rotation: 90 })
  }
  if (s.yLabel) {
    text(c, 'caption', [para(s.yLabel)], c.M - (h / 2 - 20) - 6, y + h / 2 - 20, h, 40, 22, { color: 'textSecondary', align: 'center', min: 14, uppercase: true, tracking: 3, weight: 700, rotation: -90, animate: false })
    shape(c, col(c).textSecondary, c.M + 4, y - 2, 28, 24, { shape: 'triangle' })
  }
}

/** The picture on a screen between corner marks (a camera feed); the points as log rows with their index. */
function splitCc(c: Ctx, s: C<'split-image-text'>) {
  const pw = inner(c) * 0.44
  const ph = c.bottom - c.M
  slab(c, c.M, c.M, pw, ph)
  contentImage(c, s, c.M + 16, c.M + 16, pw - 32, ph - 32, 6)
  brackets(c, c.M - 10, c.M - 10, pw + 20, ph + 20, GREEN)
  const x = c.M + pw + 70
  const w = c.W - c.M - x
  text(c, 'title', [para(s.title)], x, c.M, w, 190, 52, { weight: 700, min: 30, valign: 'middle' })
  shape(c, slabEdge(c), x, c.M + 200, w, 2)
  const top = c.M + 236
  const n = s.bullets.length
  const gap = 16
  const rh = Math.min(140, (c.bottom - top - gap * (n - 1)) / n)
  s.bullets.forEach((b, i) => {
    const ry = top + i * (rh + gap)
    slab(c, x, ry, w, rh)
    const chip = mix(c.bodyBg, ccColors[i % 3]!, 0.3)
    shape(c, chip, x + 18, ry + rh / 2 - 26, 80, 52, { radius: 8 })
    text(c, 'caption', [para(n2(i))], x + 18, ry + rh / 2 - 26, 80, 52, 22, { color: ccColors[i % 3]!, align: 'center', valign: 'middle', min: 14, weight: 800, animate: false })
    text(c, 'body', [para(b)], x + 120, ry, w - 144, rh, 34, { valign: 'middle', min: 16, animate: false })
  })
}

// ═══════════════════════════ HORIZON PLAN ═══════════════════════════

const peach = (c: Ctx) => col(c).primary
const rose = (c: Ctx) => col(c).accent
const ground = (c: Ctx) => mix(c.bodyBg, '#000000', 0.38)
/** a hairline that is bright at the left and fades into the page: the horizon */
const horizon = (c: Ctx, x: number, y: number, w: number, t = 4) => shape(c, peach(c), x, y, w, t, { gradient: { from: peach(c), to: c.bodyBg, angle: 90 }, animate: 'accent' })
/** the title, then a horizon line with a small sun on it */
function hzHead(c: Ctx, title: string): number {
  text(c, 'title', [para(title)], c.M, c.M, inner(c) * 0.9, 150, 58, { weight: 600, valign: 'bottom', min: 34 })
  horizon(c, c.M, c.M + 170, inner(c))
  shape(c, peach(c), c.M, c.M + 170 - 8, 20, 20, { shape: 'ellipse', animate: false })
  return c.M + 170 + 4 + 36
}
const hzGlow = (c: Ctx, cx: number, cy: number, R: number) => [1, 0.72, 0.46].forEach((f, i) => shape(c, peach(c), cx - R * f, cy - R * f, 2 * R * f, 2 * R * f, { shape: 'ellipse', opacity: [0.06, 0.09, 0.13][i]!, decorative: true }))
const sunDisc = (c: Ctx, cx: number, cy: number, r: number) => shape(c, peach(c), cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', gradient: { from: peach(c), to: rose(c), angle: 180 }, animate: 'card' })

/** A sunrise: the title centred in the sky over soft rings of light, a half-sunk sun on the horizon, the picture as the land below (a dark ground with ridges when there is none). */
function coverHz(c: Ctx, s: Cover) {
  const hy = c.H * 0.64
  hzGlow(c, c.W / 2, hy, c.H * 0.5)
  sunDisc(c, c.W / 2, hy, 104)
  if (c.photo) picture(c, c.photo, 0, hy, c.W, c.H - hy)
  else {
    shape(c, ground(c), 0, hy, c.W, c.H - hy, { animate: false })
    ;[0.3, 0.55, 0.8].forEach((f) => shape(c, mix(peach(c), c.bodyBg, 0.7 + f * 0.2), c.M, hy + (c.H - hy) * f, inner(c), 3, { animate: false }))
  }
  shape(c, peach(c), 0, hy - 2, c.W, 5, { animate: 'accent', gradient: { from: c.bodyBg, to: peach(c), angle: 90 } })
  const w = inner(c) * 0.78
  text(c, 'title', [para(s.title)], (c.W - w) / 2, c.H * 0.1, w, c.H * 0.3, 120, { weight: 600, align: 'center', valign: 'bottom', min: 36 })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], (c.W - w) / 2, c.H * 0.42, w, c.H * 0.1, 28, { color: 'textSecondary', align: 'center', min: 16 })
}

/** The chart on a lit card on the left; on the right the latest value large, then the takeaway under a short horizon. */
function chartHz(c: Ctx, s: C<'chart'>) {
  const y = hzHead(c, s.title)
  const cw = inner(c) * 0.66
  const face = mix(c.bodyBg, '#FFFFFF', 0.06)
  shape(c, face, c.M, y, cw, c.bottom - y, { radius: 26, animate: 'card' })
  chartEl(c, s, c.M + 28, y + 24, cw - 56, c.bottom - y - 48, { colors: [peach(c), rose(c), '#C4B5FD', '#7DD3FC'].slice(0, pie(s) ? 4 : s.series.length), legend: s.series.length > 1 || pie(s) ? 'bottom' : 'none' })
  const x = c.M + cw + 64, w = c.W - c.M - x
  const st = seriesStats(s)
  let ty = y
  if (st.last !== undefined) {
    kick(c, `${s.labels[s.labels.length - 1] ?? ''}`, x, y, w, strong(c))
    text(c, 'metric', [para(withUnit(fmt(st.last), s.unit))], x, y + 44, w, 150, 110, { color: strong(c), weight: 700, min: 36, valign: 'middle' })
    ty = y + 214
  }
  horizon(c, x, ty, w * 0.7)
  text(c, 'body', [para(s.takeaway)], x, ty + 30, w, c.bottom - ty - 30, 30, { min: 17 })
}

/** One card: a gradient band across its top carries the title; the table below with the first column lit softly. */
function tableHz(c: Ctx, s: C<'table'>) {
  const band = 150, pad = 30
  const f = tableFit(s, c.bottom - c.M - band - 2 * pad, inner(c) - 2 * pad)
  const ch = band + pad + f.h + pad
  const face = mix(c.bodyBg, '#FFFFFF', 0.06)
  shape(c, face, c.M, c.M, inner(c), ch, { radius: 28, animate: 'card' })
  const fill = peach(c)
  shape(c, fill, c.M + 20, c.M + 20, inner(c) - 40, band - 20, { radius: 20, gradient: { from: peach(c), to: rose(c), angle: 90 }, animate: false })
  text(c, 'title', [para(s.title)], c.M + 60, c.M + 20, inner(c) - 120, band - 20, 54, { color: onBg(c, [peach(c), rose(c)]), weight: 700, valign: 'middle', min: 30 })
  tbl(c, s, c.M + pad, c.M + band + pad, inner(c) - 2 * pad, f.h, { fontSize: f.fontSize, columnWidths: f.columnWidths, headerFill: 'none', headerColor: strong(c), rowFill: 'none', altRowFill: 'none', textColor: ink(c), borderColor: mix(face, peach(c), 0.35), highlights: s.rows.map((_, r) => ({ row: r, column: 0, fill: mix(face, peach(c), 0.14) })) })
}

/** The figure rises over a horizon: a sun on the right, the number large on the sky at the left, the meaning above the line and the context on the ground below it. */
function bigNumberHz(c: Ctx, s: C<'big-number'>) {
  const hy = c.H * 0.6
  hzGlow(c, c.W * 0.74, hy, c.H * 0.5)
  sunDisc(c, c.W * 0.74, hy, 210)
  shape(c, ground(c), 0, hy, c.W, c.H - hy, { animate: false })
  shape(c, peach(c), 0, hy - 2, c.W, 5, { animate: 'accent', gradient: { from: c.bodyBg, to: peach(c), angle: 90 } })
  const lw = c.W * 0.5 - c.M
  if (s.title) kick(c, s.title, c.M, c.M + 24, lw, strong(c))
  text(c, 'metric', [para(s.value)], c.M, c.M + 70, lw, hy - c.M - 70 - 150, 230, { color: strong(c), weight: 700, valign: 'bottom', min: 64 })
  text(c, 'title', [para(s.label)], c.M, hy - 146, lw + 60, 128, 44, { min: 22, valign: 'top' })
  const n = Math.max(1, s.context.length)
  const gw = (inner(c) - 50 * (n - 1)) / n
  s.context.forEach((t, i) => {
    const x = c.M + i * (gw + 50)
    shape(c, peach(c), x, hy + 56, 44, 4, { animate: false })
    text(c, 'body', [para(t)], x, hy + 76, gw, c.bottom - (hy + 76), 32, { min: 16, animate: false })
  })
}

/** Strata: layers one under another, the first at the top; each a gradient capsule with its number and name, a soft slab beside it with the detail. A rising arrow on the left. */
function pillarsHz(c: Ctx, s: C<'pillars'>) {
  let y = hzHead(c, s.title)
  if (s.intro) { const h = Math.min(100, textNeed(c, 'body', [para(s.intro)], inner(c), 24) + 8); text(c, 'body', [para(s.intro)], c.M, y, inner(c), h, 24, { color: 'textSecondary', min: 15 }); y += h + 18 }
  const n = s.pillars.length
  const gap = 16
  const lh = (c.bottom - y - gap * (n - 1)) / n
  const ax = c.M + 10
  shape(c, mix(peach(c), c.bodyBg, 0.5), ax + 12, y + 30, 4, c.bottom - y - 30, { animate: false })
  shape(c, peach(c), ax, y, 28, 32, { shape: 'triangle', animate: false })
  const x0 = c.M + 70
  const capW = inner(c) * 0.34
  s.pillars.forEach((p, i) => {
    const ly = y + i * (lh + gap)
    const f = solid(stepFill(c, i, n))
    shape(c, mix(c.bodyBg, '#FFFFFF', 0.06), x0, ly, c.W - c.M - x0, lh, { radius: lh / 2 > 40 ? 40 : lh / 2, animate: 'card' })
    shape(c, f, x0, ly, capW, lh, { radius: lh / 2 > 40 ? 40 : lh / 2 })
    text(c, 'metric', [para(n2(i))], x0 + 28, ly, 80, lh, 40, { color: onBg(c, f), valign: 'middle', min: 18, animate: false, weight: 700 })
    text(c, 'heading', [para(p.heading)], x0 + 112, ly, capW - 136, lh, 34, { color: onBg(c, f), valign: 'middle', min: 16, animate: false })
    text(c, 'body', [para(p.detail)], x0 + capW + 36, ly + 6, c.W - c.M - x0 - capW - 76, lh - 12, 30, { valign: 'middle', min: 15, animate: false })
  })
}

/** A path that climbs from the lower left to the upper right through round waypoints; each waypoint's name and note hang under it. */
function timelineHz(c: Ctx, s: C<'timeline'> | C<'process'>) {
  const y = hzHead(c, s.title)
  const n = s.steps.length
  const cw = inner(c) / n
  const rise = Math.min(90, (c.bottom - y - 300) / Math.max(1, n - 1))
  const pts = s.steps.map((_, i) => ({ x: c.M + cw * (i + 0.5), y: y + 24 + (n - 1 - i) * rise }))
  pts.slice(0, -1).forEach((p, i) => {
    const q = pts[i + 1]!
    const len = Math.hypot(q.x - p.x, q.y - p.y), ang = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI
    shape(c, mix(peach(c), c.bodyBg, 0.25), (p.x + q.x) / 2 - len / 2, (p.y + q.y) / 2 - 3, len, 6, { rotation: ang, decorative: true })
  })
  s.steps.forEach((st, i) => {
    const p = pts[i]!
    const f = solid(stepFill(c, i, n))
    shape(c, c.bodyBg, p.x - 34, p.y - 34, 68, 68, { shape: 'ellipse', animate: false })
    shape(c, f, p.x - 28, p.y - 28, 56, 56, { shape: 'ellipse', animate: 'card' })
    text(c, 'caption', [para(String(i + 1))], p.x - 28, p.y - 28, 56, 56, 24, { color: onBg(c, f), align: 'center', valign: 'middle', min: 14, weight: 800, animate: false })
    const ty = p.y + 48
    text(c, 'heading', [para(st.label)], p.x - cw / 2 + 12, ty, cw - 24, 70, 34, { color: strong(c), align: 'center', min: 16, animate: false })
    text(c, 'body', [para(st.detail)], p.x - cw / 2 + 12, ty + 74, cw - 24, c.bottom - ty - 74, 28, { align: 'center', min: 14, animate: false })
  })
}

/** The picture across the top of the slide like a landscape with a horizon line under it; a large mark and the quote beneath on the plum ground (a sun over the horizon when there is no picture). */
function quoteHz(c: Ctx, s: C<'quote'>) {
  const hy = c.H * 0.38
  if (c.photo) picture(c, c.photo, 0, 0, c.W, hy)
  else {
    hzGlow(c, c.W / 2, hy, c.H * 0.4)
    sunDisc(c, c.W / 2, hy, 120)
    shape(c, c.bodyBg, 0, hy, c.W, c.H - hy, { animate: false })
  }
  shape(c, peach(c), 0, hy - 2, c.W, 5, { animate: 'accent', gradient: { from: c.bodyBg, to: peach(c), angle: 90 } })
  const w = inner(c) * 0.8, x = (c.W - w) / 2
  text(c, 'metric', [para('“')], x - 10, hy + 6, 160, 170, 220, { color: strong(c), min: 80, weight: 700, animate: false })
  const qh = c.bottom - (hy + 150) - (s.attribution ? 90 : 0)
  text(c, 'title', [para(s.quote)], x + 100, hy + 120, w - 100, qh, 64, { weight: 500, min: 26, valign: 'top' })
  if (s.attribution) {
    shape(c, peach(c), x + 100, c.bottom - 70, 60, 4, { animate: false })
    text(c, 'caption', [para(s.attribution)], x + 190, c.bottom - 94, w - 190, 54, 24, { color: 'textSecondary', valign: 'middle', min: 16, uppercase: true, tracking: 2, weight: 700, animate: false })
  }
}

void [accentOn, hug, inkOn]

export const STRATEGY: R5Set = {
  variants: {
    chart: { 'sg-fig': { draw: chartSg, fits: W.fits }, 'cc-scope': { draw: chartCc, fits: W.fits }, 'hz-lit': { draw: chartHz, fits: W.fits } },
    table: { 'sg-rules': { draw: tableSg, fits: W.fits }, 'cc-status': { draw: tableCc, fits: W.fits }, 'hz-terrace': { draw: tableHz, fits: W.fits } },
    metrics: { 'sg-figures': { draw: metricsSg, fits: W.fits }, 'cc-tiles': { draw: metricsCc, fits: W.fits } },
    process: { 'sg-steps': { draw: stepsSg, fits: W.fits } },
    comparison: { 'sg-versus': { draw: comparisonSg, fits: W.fits } },
    'split-image-text': { 'sg-plate': { draw: splitSg, fits: W.fits }, 'cc-feed': { draw: splitCc, fits: W.fits } },
    roadmap: { 'cc-rag': { draw: roadmapCc, fits: W.fits } },
    matrix: { 'cc-heat': { draw: matrixCc, fits: W.fits } },
    'big-number': { 'hz-sunrise': { draw: bigNumberHz, own: true, fits: W.fits } },
    pillars: { 'hz-strata': { draw: pillarsHz, fits: W.fits } },
    timeline: { 'hz-waypoints': { draw: timelineHz, fits: W.fits } },
    quote: { 'hz-quote': { draw: quoteHz, own: true, fits: W.fits } },
  },
  covers: { 'sg-grid': { draw: coverSg, fits: W.fits }, 'cc-console': { draw: coverCc, fits: W.fits }, 'hz-dawn': { draw: coverHz, fits: W.fits } },
}
