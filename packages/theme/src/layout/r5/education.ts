import type { SlideContent } from '@prompttoppt/validation'
import { W, accentOn, chartEl, contentImage, emphasised, fmt, header, hairline, hug, inkOn, inkPanel, inner, k, kick, mix, n2, num, onBg, panelTitle, para, picture, seriesStats, shape, solid, strong, strong2, text, textNeed, tint, withUnit, type Cover, type Ctx, type R5Set } from './kit'

/**
 * Round 5, EDUCATION: three templates, each built its own way (docs/TEMPLATE_REDESIGN_PLAN.md "Round 5").
 *  · SYLLABUS (light, cream): a course syllabus: week grid cover, binder-sheet chart, bookmark table, index-card figures, zig-zag term rail, contents list, checklist picture slide.
 *  · OBSERVATORY (dark, deep indigo): orbit rings, star dots, plate-style chart, instrument log table, one huge reading, orbit steps, lab-log timeline, observation window.
 *  · ART ROOM (dark, charcoal): paint swatches, canvas-framed chart, rubric table, paint-tube funnel, studio-wall tiles, critique comparison, gallery picture.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
const ink = (c: Ctx) => inkPanel(c)

/**
 * A table with its own text size: the column shares follow what each column holds, and the size is the largest (30 to 44) at which every row, wrapped, fits the room
 * (a row is the text lines it needs at that size plus the cell padding the renderer adds).
 */
function tblPlan(s: C<'table'>, w: number, room: number) {
  const lens = s.header.map((hd, ci) => Math.max(8, Math.min(40, Math.max(hd.length, ...s.rows.map((r) => (r[ci] ?? '').length)))))
  const sum = lens.reduce((a, b) => a + b, 0)
  const shares = lens.map((l) => Math.max(6, Math.round((l / sum) * 100)))
  const tot = shares.reduce((a, b) => a + b, 0)
  const height = (fs: number) => {
    const pad = (40 * fs) / 30
    const lines = (row: string[], bold: number) => Math.max(...row.map((v, ci) => Math.max(1, Math.ceil((v.length * 0.56 * fs * bold) / Math.max(40, (shares[ci]! / tot) * w - pad)))))
    return (lines(s.header, 1.12) * 1.25 * fs + 1.07 * fs) + s.rows.reduce((acc, r) => acc + lines(r, 1) * 1.25 * fs + 0.93 * fs, 0)
  }
  let fs = 44
  while (fs > 30 && height(fs) > room * 0.97) fs -= 2
  return { fontSize: fs, shares, h: Math.min(room, Math.round(height(fs) * 1.04)), tot }
}
function tbl(c: Ctx, s: C<'table'>, x: number, y: number, w: number, room: number, o: Record<string, unknown> = {}) {
  const p = tblPlan(s, w, room)
  c.els.push({ type: 'table', id: c.id(), x, y, width: w, height: p.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: p.fontSize, columnWidths: p.shares, ...o, animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
  return p.h
}
/** the colours of a design's two brand colours as fills that carry text */
const duo2 = (c: Ctx) => [solid(k(c).primary), solid(k(c).accent)] as const
const star = (c: Ctx, x: number, y: number, d: number, fill: string, opacity = 1) => shape(c, fill, x, y, d, d, { shape: 'ellipse', opacity, decorative: true })

// ═══════════════════════════════ SYLLABUS ═══════════════════════════════

/** A week grid (twelve numbered squares) on the right with the picture under it; the title with its closing words in colour on the left. */
function coverSyTerm(c: Ctx, s: Cover) {
  const ph = c.photo
  const gx = Math.round(c.W * 0.6), gw = c.W - c.M - gx, g = 14
  const gridH = ph ? Math.round(c.H * 0.4) : c.H - 2 * c.M
  const cw = (gw - 3 * g) / 4, ch = (gridH - 2 * g) / 3
  const [p, a] = duo2(c)
  const fills = [tint(c, k(c).primary, 0.82), tint(c, k(c).primary, 0.82), tint(c, k(c).primary, 0.82), a, tint(c, k(c).primary, 0.82), tint(c, k(c).primary, 0.82), p, tint(c, k(c).accent, 0.7), tint(c, k(c).primary, 0.82), tint(c, k(c).primary, 0.82), a, tint(c, k(c).primary, 0.82)]
  fills.forEach((f, i) => {
    const x = gx + (i % 4) * (cw + g), y = c.M + Math.floor(i / 4) * (ch + g)
    shape(c, f, x, y, cw, ch, { radius: 10, animate: i === 3 ? 'card' : false })
    text(c, 'caption', [para(String(i + 1))], x + 18, y + 10, cw - 36, 44, 26, { color: inkOn(c, f), weight: 800, min: 20, animate: false })
  })
  if (ph) picture(c, ph, gx, c.M + gridH + 30, gw, c.H - 2 * c.M - gridH - 30, { radius: 10 })
  shape(c, hairline(c), c.M, c.M, gx - c.M - 60, 2)
  shape(c, p, c.M, c.M - 14, 28, 28, { radius: 4 })
  const tw = gx - c.M - 70
  text(c, 'title', [emphasised(s.title, strong(c))], c.M, c.H * 0.2, tw, c.H * 0.44, 96, { valign: 'bottom', min: 36 })
  shape(c, a, c.M, c.H * 0.67, 130, 10, { animate: 'accent' })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, c.H * 0.7, tw, c.H * 0.16, 30, { color: 'textSecondary', min: 20 })
}

/** The chart on a sheet of paper with three binder holes; the takeaway on a tilted marigold sticky note. */
function chartSyReport(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  const sh = c.bottom - y
  const face = k(c).surface
  shape(c, 'text', c.M + 8, y + 12, inner(c), sh, { radius: 10, opacity: 0.08 })
  shape(c, face, c.M, y, inner(c), sh, { radius: 10, stroke: hairline(c), strokeWidth: 2, animate: 'card' })
  ;[0.2, 0.5, 0.8].forEach((f) => shape(c, c.bodyBg, c.M + 26, y + sh * f - 16, 32, 32, { shape: 'ellipse', stroke: hairline(c), strokeWidth: 2 }))
  const noteW = Math.round(inner(c) * 0.27)
  chartEl(c, s, c.M + 96, y + 24, inner(c) - 96 - noteW - 90, sh - 48)
  const note = solid(k(c).accent)
  const nx = c.M + inner(c) - noteW - 36
  const nh = Math.min(sh - 80, textNeed(c, 'body', [para(s.takeaway)], noteW - 56, 26) + 150)
  shape(c, 'text', nx + 8, y + 52, noteW, nh, { opacity: 0.1, rotation: -2 })
  shape(c, note, nx, y + 40, noteW, nh, { rotation: -2, animate: 'card' })
  text(c, 'caption', [para(s.series[0]?.name ?? '')], nx + 28, y + 64, noteW - 56, 40, 20, { color: inkOn(c, note), uppercase: true, tracking: 2, weight: 800, min: 14, animate: false, rotation: -2 })
  text(c, 'body', [para(s.takeaway)], nx + 28, y + 112, noteW - 56, nh - 100, 26, { color: inkOn(c, note), min: 16, rotation: -2 })
}

/** A table in sheet-style: a heavy sage rule on top, the row names on a tint, a bookmark ribbon hanging over the header. */
function tableSyWeek(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const head = solid(k(c).primary)
  const lab = tint(c, k(c).primary, 0.88)
  const h = tbl(c, s, c.M, y + 8, inner(c), c.bottom - y - 8, { headerFill: head, headerColor: inkOn(c, head), rowFill: 'none', altRowFill: 'none', textColor: inkOn(c, c.bodyBg), borderColor: hairline(c), highlights: s.rows.map((_, r) => ({ row: r, column: 0, fill: lab })) })
  shape(c, strong2(c), c.M, y, inner(c), 8)
  const rb = solid(k(c).accent)
  shape(c, rb, c.W - c.M - 70, y, 54, 96, { shape: 'polygon', points: [[0, 0], [1, 0], [1, 1], [0.5, 0.78], [0, 1]], decorative: true })
  void h
}

/** Index cards: each figure on a card with a coloured tab on top carrying its label. */
function metricsSyGlance(c: Ctx, s: C<'metrics'>) {
  const y = header(c, s.title)
  const n = s.metrics.length
  const gap = 32
  const cw = (inner(c) - gap * (n - 1)) / n
  const face = k(c).surface
  const need = Math.max(...s.metrics.map((m) => 112 + 170 + (m.detail ? textNeed(c, 'caption', [para(m.detail)], cw - 64, 26) + 36 : 0) + 40))
  const fit = hug(c.bottom - y, need)
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + gap), top = y + fit.lift
    const tab = solid(i % 2 ? k(c).accent : k(c).primary)
    shape(c, 'text', x + 8, top + 10, cw, fit.h, { radius: 12, opacity: 0.08 })
    shape(c, face, x, top, cw, fit.h, { radius: 12, stroke: hairline(c), strokeWidth: 2, animate: 'card' })
    shape(c, tab, x, top, cw, 112, { radius: 12 })
    shape(c, tab, x, top + 70, cw, 42)
    text(c, 'heading', [para(m.label)], x + 32, top, cw - 64, 112, 30, { color: inkOn(c, tab), valign: 'middle', min: 18, animate: false })
    text(c, 'metric', [para(m.value)], x + 32, top + 128, cw - 64, 150, 120, { color: accentOn(c, face), min: 40 })
    shape(c, hairline(c), x + 32, top + 296, cw - 64, 2)
    if (m.detail) text(c, 'caption', [para(m.detail)], x + 32, top + 316, cw - 64, fit.h - 336, 26, { color: 'textSecondary', min: 16, animate: false })
  })
}

/** A zig-zag rail: the steps sit on a line through the middle, their cards alternately above and below. */
function timelineSyWeeks(c: Ctx, s: C<'timeline'> | C<'process'>) {
  const y = header(c, s.title)
  const n = s.steps.length
  const mid = y + (c.bottom - y) / 2
  const slot = inner(c) / n
  const span = inner(c) / Math.ceil(n / 2)
  const cw = span - 28
  const face = k(c).surface
  const room = (c.bottom - y) / 2 - 56
  shape(c, strong2(c), c.M, mid - 3, inner(c), 6, { animate: 'accent' })
  s.steps.forEach((st, i) => {
    const cx = c.M + slot * (i + 0.5)
    const x = c.M + Math.floor(i / 2) * span
    const up = i % 2 === 0
    const fill = solid(i % 2 ? k(c).accent : k(c).primary)
    const need = textNeed(c, 'heading', [para(st.label)], cw - 48, 30) + textNeed(c, 'caption', [para(st.detail)], cw - 48, 24) + 50
    const ch = Math.min(room, Math.max(160, need))
    const cy = up ? mid - 56 - ch : mid + 56
    shape(c, face, x, cy, cw, ch, { radius: 10, stroke: hairline(c), strokeWidth: 2, animate: 'card' })
    shape(c, fill, x, up ? cy + ch - 8 : cy, cw, 8)
    text(c, 'heading', [para(st.label)], x + 24, cy + 14, cw - 48, 52, 30, { color: inkOn(c, face), min: 18, animate: false })
    text(c, 'caption', [para(st.detail)], x + 24, cy + 70, cw - 48, ch - 84, 24, { color: 'textSecondary', min: 14, animate: false })
    shape(c, fill, cx - 1.5, up ? cy + ch : mid + 24, 3, 32)
    shape(c, fill, cx - 24, mid - 24, 48, 48, { shape: 'ellipse', stroke: c.bodyBg, strokeWidth: 5 })
    text(c, 'caption', [para(String(i + 1))], cx - 24, mid - 24, 48, 48, 22, { color: inkOn(c, fill), align: 'center', valign: 'middle', weight: 800, min: 16, animate: false })
  })
}

/** A contents page: a tinted column carries the title; the items run down the right with big marigold numerals and the detail at the end of the line. */
function agendaSyUnits(c: Ctx, s: C<'agenda'>) {
  const pw = Math.round(c.W * 0.32)
  const panel = tint(c, k(c).primary, 0.86)
  shape(c, panel, 0, 0, pw, c.H, { animate: false })
  shape(c, solid(k(c).accent), c.M, c.M + 4, 90, 10)
  panelTitle(c, s.title, c.M, c.M + 40, pw - c.M - 40, c.H * 0.5, inkOn(c, panel), 60)
  const x = pw + 70, w = c.W - c.M - x
  const n = s.items.length
  const rh = Math.min(128, (c.bottom - c.M) / n)
  const top = c.M + Math.round((c.bottom - c.M - rh * n) / 2)
  s.items.forEach((it, i) => {
    const ry = top + i * rh
    text(c, 'metric', [para(n2(i))], x, ry, 120, rh, 52, { color: strong(c), valign: 'middle', min: 26, animate: false, weight: 700 })
    text(c, 'heading', [para(it.label)], x + 140, ry, w * (it.detail ? 0.5 : 0.9) - 140, rh, 34, { valign: 'middle', min: 18 })
    if (it.detail) text(c, 'caption', [para(it.detail)], x + w * 0.54, ry, w * 0.46, rh, 26, { color: 'textSecondary', align: 'right', valign: 'middle', min: 14, animate: false })
    shape(c, hairline(c), x, ry + rh - 2, w, 2)
  })
}

/** The picture runs the full height on the left with a marigold tab at its foot; the points sit on the right as a checklist. */
function splitSyDesk(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(c.W * 0.38)
  contentImage(c, s, 0, 0, pw, c.H, 0)
  shape(c, solid(k(c).accent), 0, c.H - 150, pw * 0.55, 150, { animate: false })
  text(c, 'metric', [para(n2(s.bullets.length - 1))], 40, c.H - 150, pw * 0.55 - 40, 150, 72, { color: inkOn(c, solid(k(c).accent)), valign: 'middle', min: 30, animate: false })
  const x = pw + 80, w = c.W - c.M - x
  const y = header(c, s.title, { x, width: w })
  const n = s.bullets.length
  const gap = 20
  const rh = Math.min(150, (c.bottom - y - gap * (n - 1)) / n)
  s.bullets.forEach((b, i) => {
    const ry = y + i * (rh + gap)
    shape(c, 'none', x, ry + rh / 2 - 22, 44, 44, { radius: 8, stroke: strong(c), strokeWidth: 4 })
    shape(c, strong(c), x + 12, ry + rh / 2 - 10, 20, 20, { radius: 3 })
    text(c, 'body', [para(b)], x + 76, ry, w - 76, rh, 30, { valign: 'middle', min: 18 })
    shape(c, hairline(c), x, ry + rh + gap / 2 - 1, w, 2)
  })
}


// ═══════════════════════════════ OBSERVATORY ═══════════════════════════════

/** Rings round a centre on the right with satellites on them and the picture as the planet; stars on the left; an instrument scale along the foot. */
function coverObOrbit(c: Ctx, s: Cover) {
  const cx = c.W * 0.79, cy = c.H * 0.46
  const rings = [c.H * 0.24, c.H * 0.37, c.H * 0.5]
  const line = mix(k(c).textSecondary, c.bodyBg, 0.55)
  rings.forEach((r) => shape(c, 'none', cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', stroke: line, strokeWidth: 2, decorative: true }))
  const sats: [number, number, string, number][] = [[0, -0.8, solid(k(c).primary), 22], [1, 0.5, solid(k(c).accent), 30], [2, -2.55, '#FFFFFF', 16], [1, 2.6, solid(k(c).primary), 14], [0, 2.2, '#FFFFFF', 12]]
  sats.forEach(([ri, ang, f, d]) => shape(c, f, cx + Math.cos(ang) * rings[ri]! - d / 2, cy + Math.sin(ang) * rings[ri]! - d / 2, d, d, { shape: 'ellipse', decorative: true }))
  const D = c.H * 0.36
  if (c.photo) {
    shape(c, 'none', cx - D / 2 - 14, cy - D / 2 - 14, D + 28, D + 28, { shape: 'ellipse', stroke: solid(k(c).primary), strokeWidth: 5, decorative: true })
    picture(c, c.photo, cx - D / 2, cy - D / 2, D, D, { clip: 'circle' })
  } else shape(c, solid(k(c).primary), cx - D / 2, cy - D / 2, D, D, { shape: 'ellipse', animate: 'card' })
  const dots: [number, number, number, number][] = [[0.06, 0.12, 6, 0.9], [0.14, 0.28, 4, 0.6], [0.3, 0.1, 5, 0.7], [0.4, 0.22, 3, 0.5], [0.5, 0.08, 4, 0.8], [0.08, 0.5, 3, 0.5], [0.46, 0.4, 5, 0.6], [0.22, 0.06, 3, 0.6], [0.55, 0.3, 3, 0.5]]
  dots.forEach(([fx, fy, d, o]) => star(c, c.W * fx, c.H * fy, d, '#FFFFFF', o))
  const base = c.H - c.M * 0.9
  for (let i = 0, x = c.M; x < c.W - c.M; i++, x += 36) shape(c, line, x, base - (i % 5 === 0 ? 30 : 16), 2, i % 5 === 0 ? 30 : 16, { decorative: true })
  const tw = c.W * 0.5
  text(c, 'title', [para(s.title)], c.M, c.H * 0.2, tw, c.H * 0.4, 100, { valign: 'bottom', min: 38, weight: 700 })
  shape(c, strong(c), c.M, c.H * 0.64, 90, 6, { animate: 'accent' })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, c.H * 0.67, tw, c.H * 0.16, 30, { color: 'textSecondary', min: 20 })
}

/** The chart in a plate with corner brackets; on the right the instrument readouts (first, last, change) in large figures, the takeaway under them. */
function chartObPlate(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  const pw = Math.round(inner(c) * 0.66), ph = c.bottom - y
  const plate = mix(c.bodyBg, k(c).textPrimary, 0.06)
  shape(c, plate, c.M, y, pw, ph, { radius: 6, animate: 'card' })
  const t = 44, bw = 4, col = solid(k(c).primary)
  for (const [x, yy, w, h] of [[c.M, y, t, bw], [c.M, y, bw, t], [c.M + pw - t, y, t, bw], [c.M + pw - bw, y, bw, t], [c.M, y + ph - bw, t, bw], [c.M, y + ph - t, bw, t], [c.M + pw - t, y + ph - bw, t, bw], [c.M + pw - bw, y + ph - t, bw, t]] as const) shape(c, col, x, yy, w, h, { decorative: true })
  chartEl(c, s, c.M + 30, y + 30, pw - 60, ph - 60)
  const x = c.M + pw + 56, w = c.W - c.M - x
  const st = seriesStats(s)
  const last = s.labels[(s.series[0]?.values.length ?? 1) - 1] ?? ''
  const cells = [
    st.first !== undefined ? [`Start · ${s.labels[0] ?? ''}`, withUnit(fmt(st.first), s.unit)] : null,
    st.last !== undefined ? [`Latest · ${last}`, withUnit(fmt(st.last), s.unit)] : null,
    st.change !== undefined ? ['Change', `${st.change >= 0 ? '+' : ''}${fmt(st.change)}%`] : null,
  ].filter((v): v is string[] => !!v)
  const rh = 128
  cells.forEach(([label, value], i) => {
    const ry = y + i * rh
    kick(c, label!, x, ry, w, i === 2 ? strong2(c) : strong(c))
    text(c, 'metric', [para(value!)], x, ry + 36, w, 80, 60, { min: 26, animate: 'metric' })
    shape(c, hairline(c), x, ry + rh - 6, w, 2)
  })
  const ty = y + cells.length * rh + 14
  text(c, 'body', [para(s.takeaway)], x, ty, w, c.bottom - ty, 26, { color: 'textSecondary', min: 16 })
}

/** An instrument console: a window with a title bar of three lights; the log table inside with the largest readings picked out. */
function tableObLog(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const room = c.bottom - y
  const bar = 60
  const win = mix(c.bodyBg, k(c).textPrimary, 0.05)
  const h0 = Math.min(room, tblPlan(s, inner(c) - 48, room - bar - 28).h + bar + 56)
  shape(c, win, c.M, y, inner(c), h0, { radius: 14, stroke: hairline(c), strokeWidth: 2, animate: 'card' })
  ;[solid(k(c).accent), solid(k(c).primary), mix(k(c).textSecondary, c.bodyBg, 0.5)].forEach((f, i) => shape(c, f, c.M + 28 + i * 34, y + 20, 20, 20, { shape: 'ellipse' }))
  shape(c, hairline(c), c.M, y + bar, inner(c), 2)
  const alt = mix(win, k(c).textPrimary, 0.07)
  tbl(c, s, c.M + 24, y + bar + 14, inner(c) - 48, h0 - bar - 28, { headerFill: 'none', headerColor: accentOn(c, win), rowFill: 'none', altRowFill: alt, textColor: inkOn(c, win), borderColor: win, highlights: s.rows.map((_, r) => ({ row: r, column: 0, fill: mix(win, k(c).primary, 0.2) })) })
}

/** One huge reading inside a ring on the left; what it means and the notes as three readout lines on the right. */
function bigNumberObReading(c: Ctx, s: C<'big-number'>) {
  const D = Math.min(c.H - 2 * c.M, c.W * 0.42)
  const x = c.M + 20, y = (c.H - D) / 2
  shape(c, 'none', x - 28, y - 28, D + 56, D + 56, { shape: 'ellipse', stroke: mix(k(c).textSecondary, c.bodyBg, 0.55), strokeWidth: 2, decorative: true })
  shape(c, 'none', x, y, D, D, { shape: 'ellipse', stroke: solid(k(c).primary), strokeWidth: 12, animate: 'card' })
  star(c, x + D * 0.86, y + D * 0.14, 26, solid(k(c).accent))
  const size = s.value.length <= 4 ? 190 : s.value.length <= 7 ? 130 : 90
  text(c, 'metric', [para(s.value)], x + D * 0.12, y + D * 0.3, D * 0.76, D * 0.4, size, { align: 'center', valign: 'middle', min: 34, weight: 700, color: strong2(c) })
  const tx = x + D + 110, tw = c.W - c.M - tx
  const lh = Math.min(c.H * 0.34, textNeed(c, 'title', [para(s.label)], tw, 50) + 10)
  const block = 70 + lh + 30 + s.context.length * 130
  const ly = Math.max(c.M + 60, (c.H - block) / 2 + 60)
  if (s.title) kick(c, s.title, tx, ly - 60, tw, strong(c))
  text(c, 'title', [para(s.label)], tx, ly, tw, lh, 50, { min: 24, valign: 'top' })
  const rows = s.context
  const ry0 = ly + lh + 30
  const rh = Math.min(130, rows.length ? (c.bottom - ry0) / rows.length : 0)
  rows.forEach((t, i) => {
    const ry = ry0 + i * rh
    shape(c, hairline(c), tx, ry, tw, 2)
    star(c, tx, ry + rh / 2 - 7, 14, i % 2 ? solid(k(c).accent) : solid(k(c).primary))
    text(c, 'body', [para(t)], tx + 40, ry, tw - 40, rh, 30, { color: 'textSecondary', valign: 'middle', min: 16, animate: false })
  })
}

/** Planets along an arch of dots: each step a planet with its number, its name and its note under it. */
function stepsObOrbits(c: Ctx, s: C<'process'> | C<'timeline'>) {
  const y = header(c, s.title)
  const n = s.steps.length
  const R = 54
  const slot = inner(c) / n
  const x0 = c.M + slot / 2, x1 = c.W - c.M - slot / 2
  const span = x1 - x0
  const room = c.bottom - y
  const A = Math.min(190, room * 0.28)
  const base = y + (room - (A + 330)) * 0.4 + A + R
  const at = (t: number) => ({ x: x0 + span * t, y: base - A * Math.sin(Math.PI * t) })
  const line = mix(k(c).textSecondary, c.bodyBg, 0.5)
  for (let i = 0; i <= 100; i++) { const p = at(i / 100); star(c, p.x - 4, p.y - 4, 8, line) }
  s.steps.forEach((st, i) => {
    const p = at(n === 1 ? 0.5 : i / (n - 1))
    const fill = solid([k(c).primary, k(c).accent][i % 2]!)
    shape(c, c.bodyBg, p.x - R - 8, p.y - R - 8, 2 * R + 16, 2 * R + 16, { shape: 'ellipse', decorative: true })
    shape(c, fill, p.x - R, p.y - R, 2 * R, 2 * R, { shape: 'ellipse', animate: 'card' })
    text(c, 'metric', [para(n2(i))], p.x - R, p.y - R, 2 * R, 2 * R, 40, { color: inkOn(c, fill), align: 'center', valign: 'middle', min: 20, animate: false })
    const tx = p.x - slot / 2 + 8, ty = p.y + R + 26
    text(c, 'heading', [para(st.label)], tx, ty, slot - 16, 56, 32, { align: 'center', min: 18, animate: false })
    text(c, 'caption', [para(st.detail)], tx, ty + 60, slot - 16, Math.max(60, c.bottom - ty - 60), 26, { color: 'textSecondary', align: 'center', min: 16, animate: false })
  })
}

/** A lab log: the time in a column on the left, a vertical line with a node for each entry, the entry on a lifted line. */
function timelineObLog(c: Ctx, s: C<'timeline'> | C<'process'>) {
  const y = header(c, s.title)
  const n = s.steps.length
  const rh = Math.min(150, (c.bottom - y) / n)
  const lx = c.M + inner(c) * 0.2
  const row = mix(c.bodyBg, k(c).textPrimary, 0.06)
  shape(c, mix(k(c).textSecondary, c.bodyBg, 0.5), lx - 1.5, y + rh / 2, 3, rh * (n - 1), { decorative: true })
  s.steps.forEach((st, i) => {
    const ry = y + i * rh
    const f = solid(i % 2 ? k(c).accent : k(c).primary)
    text(c, 'heading', [para(st.label)], c.M, ry, lx - c.M - 40, rh, 32, { color: accentOn(c, c.bodyBg), align: 'right', valign: 'middle', min: 18, animate: false, weight: 700 })
    shape(c, f, lx - 14, ry + rh / 2 - 14, 28, 28, { shape: 'ellipse', stroke: c.bodyBg, strokeWidth: 4, animate: false })
    shape(c, row, lx + 50, ry + 8, c.W - c.M - lx - 50, rh - 16, { radius: 8, animate: 'card' })
    shape(c, f, lx + 50, ry + 8, 8, rh - 16)
    text(c, 'body', [para(st.detail)], lx + 80, ry + 8, c.W - c.M - lx - 110, rh - 16, 28, { color: inkOn(c, row), valign: 'middle', min: 16, animate: false })
  })
}

/** The picture in a porthole: a thick ring round a circle, tick marks at the four points; the words on the left with star bullets. */
function splitObWindow(c: Ctx, s: C<'split-image-text'>) {
  const D = Math.min(c.H - 2 * c.M - 40, c.W * 0.42)
  const x = c.W - c.M - D - 10, y = (c.H - D) / 2
  const ring = solid(k(c).primary)
  shape(c, 'none', x - 26, y - 26, D + 52, D + 52, { shape: 'ellipse', stroke: ring, strokeWidth: 10, animate: 'card' })
  shape(c, 'none', x - 56, y - 56, D + 112, D + 112, { shape: 'ellipse', stroke: mix(k(c).textSecondary, c.bodyBg, 0.55), strokeWidth: 2, decorative: true })
  contentImage(c, s, x, y, D, D, 0, { clip: 'circle' })
  const mc = x + D / 2, my = y + D / 2
  ;[[mc - 2, y - 70, 4, 28], [mc - 2, y + D + 42, 4, 28], [x - 70, my - 2, 28, 4], [x + D + 42, my - 2, 28, 4]].forEach(([a, b, w, h]) => shape(c, solid(k(c).accent), a!, b!, w!, h!, { decorative: true }))
  const tw = x - 120 - c.M
  const ty = header(c, s.title, { width: tw })
  const n = s.bullets.length
  const rh = Math.min(140, (c.bottom - ty) / n)
  const off = Math.round((c.bottom - ty - rh * n) * 0.35)
  s.bullets.forEach((b, i) => {
    const ry = ty + off + i * rh
    star(c, c.M, ry + rh / 2 - 9, 18, i % 2 ? solid(k(c).accent) : solid(k(c).primary))
    text(c, 'body', [para(b)], c.M + 46, ry, tw - 46, rh, 30, { valign: 'middle', min: 18 })
  })
}

// ═══════════════════════════════ ART ROOM ═══════════════════════════════

/** the paints of the room: bright, in a fixed order */
const PAINT = ['#F2542D', '#FFC53D', '#22D3C5', '#8B5CF6', '#60A5FA', '#4ADE80']
const paint = (i: number) => solid(PAINT[i % PAINT.length]!)

/** Paint swatches rise from the foot of the slide like bars of different heights; the title in heavy capitals above; the picture as a rounded plate top right. */
function coverArSwatch(c: Ctx, s: Cover) {
  const hs = [190, 270, 160, 340, 230, 290, 200]
  const bw = (c.W - 2 * c.M) / hs.length
  hs.forEach((h, i) => shape(c, paint(i), c.M + i * bw + 6, c.H - h, bw - 12, h + 40, { radius: 30, decorative: true }))
  const pw = c.W * 0.34
  if (c.photo) picture(c, c.photo, c.W - c.M - pw, c.M, pw, c.H * 0.5, { radius: 24 })
  else shape(c, tint(c, k(c).primary, 0.3), c.W - c.M - pw, c.M, pw, c.H * 0.5, { radius: 24, animate: 'card' })
  const tw = c.W - 2 * c.M - pw - 70
  const tH = Math.min(c.H * 0.36, textNeed(c, 'title', [para(s.title.toUpperCase())], tw, 124) + 20)
  text(c, 'title', [para(s.title)], c.M, c.M, tw, c.H * 0.36, 124, { uppercase: true, weight: 900, valign: 'top', min: 40, lineHeight: 1 })
  shape(c, strong(c), c.M, c.M + tH + 24, 120, 12, { radius: 6, animate: 'accent' })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, c.M + tH + 60, tw, 96, 32, { color: 'textSecondary', min: 20 })
}

/** The chart on a canvas in a thick frame in the brand colour, painted in the room's colours; the takeaway on a swatch card beside it. */
function chartArCanvas(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  const fw = Math.round(inner(c) * 0.68), fh = c.bottom - y
  const frame = solid(k(c).primary)
  shape(c, frame, c.M, y, fw, fh, { radius: 8, animate: 'card' })
  const face = k(c).surface
  shape(c, face, c.M + 18, y + 18, fw - 36, fh - 36, { radius: 2 })
  chartEl(c, s, c.M + 40, y + 36, fw - 80, fh - 72, { colors: PAINT })
  const x = c.M + fw + 48, w = c.W - c.M - x
  const card = mix(c.bodyBg, k(c).textPrimary, 0.08)
  const need = textNeed(c, 'body', [para(s.takeaway)], w - 64, 28) + 190
  const ch = Math.min(fh, Math.max(280, need))
  shape(c, card, x, y, w, ch, { radius: 14, animate: 'card' })
  PAINT.slice(0, 4).forEach((_, i) => shape(c, paint(i), x + i * (w / 4), y, w / 4, 26, { radius: i === 0 || i === 3 ? 14 : 0 }))
  shape(c, card, x, y + 14, w, 12)
  kick(c, s.series[0]?.name ?? '', x + 32, y + 56, w - 64, accentOn(c, card))
  text(c, 'body', [para(s.takeaway)], x + 32, y + 108, w - 64, ch - 130, 28, { color: inkOn(c, card), min: 16 })
}

/** A critique rubric: a bar of paint above every column, the table below it with the first column picked out. */
function tableArRubric(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const x = c.M, w = inner(c)
  const { shares, tot } = tblPlan(s, w, c.bottom - y - 30)
  let cx = x
  shares.forEach((sh, i) => {
    const cw = (sh / tot) * w
    shape(c, paint(i), cx + 3, y, cw - 6, 18, { radius: 9 })
    cx += cw
  })
  const row = mix(c.bodyBg, k(c).textPrimary, 0.06), alt = mix(c.bodyBg, k(c).textPrimary, 0.11)
  tbl(c, s, x, y + 30, w, c.bottom - y - 30, { headerFill: 'none', headerColor: inkOn(c, c.bodyBg), rowFill: row, altRowFill: alt, textColor: inkOn(c, alt), borderColor: c.bodyBg, highlights: s.rows.map((_, r) => ({ row: r, column: 0, fill: mix(c.bodyBg, k(c).primary, 0.3) })) })
}

/** Paint tubes: each stage a tube in its own colour, shorter than the one before; the cap at the left, the figure at the right end, the note under it. */
function funnelArTubes(c: Ctx, s: C<'funnel'>) {
  const y = header(c, s.title)
  const n = s.stages.length
  const rh = Math.min(170, (c.bottom - y) / n)
  const th = Math.min(100, rh - 52)
  const off = Math.round((c.bottom - y - rh * n) * 0.3)
  s.stages.forEach((st, i) => {
    const ry = y + off + i * rh
    const wFrac = 1 - i * (0.5 / Math.max(1, n - 1))
    const tw = inner(c) * wFrac
    const fill = paint(i)
    const cap = mix(fill, '#000000', 0.3)
    shape(c, cap, c.M, ry, 70, th, { radius: th / 2, animate: false })
    shape(c, fill, c.M + 50, ry, tw - 50, th, { radius: th / 2, animate: 'card' })
    shape(c, fill, c.M + 50, ry, th / 2, th)
    text(c, 'heading', [para(st.label)], c.M + 100, ry, tw * 0.55, th, 36, { color: inkOn(c, fill), valign: 'middle', min: 18, animate: false, weight: 800 })
    if (st.value) text(c, 'metric', [para(st.value)], c.M + tw - 330, ry, 290, th, 56, { color: inkOn(c, fill), align: 'right', valign: 'middle', min: 18, animate: false })
    if (st.detail) text(c, 'caption', [para(st.detail)], c.M + 100, ry + th + 6, inner(c) - 100, rh - th - 8, 26, { color: 'textSecondary', min: 15, animate: false })
  })
}

/** A studio wall: tiles of paint of different heights with a pin at the top, each carrying a big number, a name and a line. */
function pillarsArWall(c: Ctx, s: C<'pillars'>) {
  const y = header(c, s.title)
  const n = s.pillars.length
  const gap = 28
  const cw = (inner(c) - gap * (n - 1)) / n
  const room = c.bottom - y - 56
  const need = 300 + Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 64, 28))) + 36
  const fit = hug(room, need)
  s.pillars.forEach((p, i) => {
    const fill = paint(i + 1)
    const fg = inkOn(c, fill)
    const top = y + fit.lift + (i % 2 ? 56 : 0), ch = fit.h
    const x = c.M + i * (cw + gap)
    shape(c, fill, x, top, cw, ch, { radius: 20, animate: 'card' })
    shape(c, c.bodyBg, x + cw / 2 - 14, top + 18, 28, 28, { shape: 'ellipse', animate: false })
    text(c, 'metric', [para(n2(i))], x + 32, top + 60, cw - 64, 110, 96, { color: fg, min: 36, animate: false, weight: 900 })
    text(c, 'heading', [para(p.heading)], x + 32, top + 190, cw - 64, 90, 36, { color: fg, min: 20, animate: 'body', weight: 800 })
    text(c, 'body', [para(p.detail)], x + 32, top + 292, cw - 64, ch - 310, 28, { color: fg, min: 16, animate: false })
  })
}

/** Two columns of critique: a wide brush stroke of paint carries each heading, the points below as chips with a dot of the same colour. */
function comparisonArCritique(c: Ctx, s: C<'comparison'>) {
  const y = header(c, s.title)
  const gap = 56
  const cw = (inner(c) - gap) / 2
  ;[s.left, s.right].forEach((col, ci) => {
    const x = c.M + ci * (cw + gap)
    const fill = paint(ci === 0 ? 2 : 0)
    shape(c, fill, x, y, cw, 90, { radius: 45, animate: 'card' })
    text(c, 'heading', [para(col.heading)], x + 44, y, cw - 88, 90, 34, { color: inkOn(c, fill), valign: 'middle', min: 18, animate: false, weight: 800 })
    const chip = mix(c.bodyBg, k(c).textPrimary, 0.08)
    const n = col.bullets.length
    const rh = Math.min(150, (c.bottom - y - 120) / n)
    col.bullets.forEach((b, i) => {
      const ry = y + 120 + i * rh
      shape(c, chip, x, ry, cw, rh - 14, { radius: 16, animate: false })
      shape(c, fill, x + 26, ry + (rh - 14) / 2 - 12, 24, 24, { shape: 'ellipse' })
      text(c, 'body', [para(b)], x + 70, ry, cw - 90, rh - 14, 30, { color: inkOn(c, chip), valign: 'middle', min: 16, animate: false })
    })
  })
}

/** The picture hung on a wall in a thin frame under a spotlight; the points on the right as numbered paint dots. */
function splitArGallery(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(c.W * 0.4), ph = c.bottom - c.M - 60
  const x = c.M + 30, y = c.M + 50
  shape(c, hairline(c), x + pw / 2 - 1.5, 0, 3, y - 26, { decorative: true })
  shape(c, mix(k(c).textSecondary, c.bodyBg, 0.4), x + pw / 2 - pw * 0.15, y - 30, pw * 0.3, 14, { radius: 7, decorative: true })
  const frame = solid(k(c).primary)
  shape(c, frame, x, y, pw, ph, { radius: 6, animate: 'card' })
  contentImage(c, s, x + 16, y + 16, pw - 32, ph - 32, 2)
  const tx = x + pw + 90, tw = c.W - c.M - tx
  const ty = header(c, s.title, { x: tx, width: tw })
  const n = s.bullets.length
  const rh = Math.min(140, (c.bottom - ty) / n)
  const off = Math.round((c.bottom - ty - rh * n) * 0.35)
  s.bullets.forEach((b, i) => {
    const ry = ty + off + i * rh
    const f = paint(i)
    shape(c, f, tx, ry + rh / 2 - 26, 52, 52, { shape: 'ellipse', animate: false })
    text(c, 'caption', [para(String(i + 1))], tx, ry + rh / 2 - 26, 52, 52, 24, { color: inkOn(c, f), align: 'center', valign: 'middle', weight: 800, min: 16, animate: false })
    text(c, 'body', [para(b)], tx + 80, ry, tw - 80, rh, 30, { valign: 'middle', min: 18 })
  })
}

export const EDUCATION: R5Set = {
  variants: {
    chart: { 'sy-report': { draw: chartSyReport as never, ...W }, 'ob-plate': { draw: chartObPlate as never, ...W }, 'ar-canvas': { draw: chartArCanvas as never, ...W } },
    table: { 'sy-week': { draw: tableSyWeek as never, ...W }, 'ob-log': { draw: tableObLog as never, ...W }, 'ar-rubric': { draw: tableArRubric as never, ...W } },
    metrics: { 'sy-glance': { draw: metricsSyGlance as never, ...W } },
    'big-number': { 'ob-reading': { draw: bigNumberObReading as never, own: true, ...W } },
    funnel: { 'ar-tubes': { draw: funnelArTubes as never, ...W } },
    process: { 'ob-orbits': { draw: stepsObOrbits as never, ...W } },
    timeline: { 'sy-weeks': { draw: timelineSyWeeks as never, ...W }, 'ob-log': { draw: timelineObLog as never, ...W } },
    agenda: { 'sy-units': { draw: agendaSyUnits as never, ...W } },
    pillars: { 'ar-wall': { draw: pillarsArWall as never, ...W } },
    comparison: { 'ar-critique': { draw: comparisonArCritique as never, ...W } },
    'split-image-text': { 'sy-desk': { draw: splitSyDesk as never, ...W }, 'ob-window': { draw: splitObWindow as never, ...W }, 'ar-gallery': { draw: splitArGallery as never, ...W } },
  },
  covers: { 'sy-term': { draw: coverSyTerm, ...W }, 'ob-orbit': { draw: coverObOrbit, ...W }, 'ar-swatch': { draw: coverArSwatch, ...W } },
}
void [ink, kick, onBg, num]
