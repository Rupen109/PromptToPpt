import type { SlideContent } from '@prompttoppt/validation'
import { chartEl, contentImage, fmt, header, hairline, inkOn, inner, k, kick, mix, n2, onBg, para, picture, seriesStats, hug, shape, solid, strong, strong2, text, textNeed, tint, W, withUnit, maxCells } from './kit'
import type { Ctx, Cover } from './kit'
import type { R5Set } from './kit'

/**
 * Round 5 (marketing): three new templates, each with its own cover and its own composition for every slide type of its deck.
 *  · MEDIA KIT (light): a magazine media kit: thick column rules, giant numerals, stat strips, a rate card.
 *  · STUDIO REEL (dark): a film campaign: clapper slate, viewfinder corners, film strip frames, storyboard, call sheet.
 *  · MOODBOARD (dark): a creative-direction collage: tilted tiles, tape, sticker notes, swatch chips, pinned cards.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>

// ── helpers shared by the three sets ─────────────────────────────────────────

/** the table, with the text size and height worked out from the room (a row is about 2.3 times the text size tall) */
type Tbl = { headerFill?: string; headerColor?: string; rowFill?: string; altRowFill?: string; textColor?: string; borderColor?: string; highlights?: { row: number; column: number; fill: string }[]; columnWidths?: number[] }
function tblSize(s: C<'table'>, room: number, maxFs = 40) {
  const rows = s.rows.length + 1
  const fs = Math.max(26, Math.min(maxFs, Math.floor(room / (rows * 2.3))))
  return { fs, h: Math.min(room, Math.round(2.3 * fs * rows)) }
}
function tbl(c: Ctx, s: C<'table'>, x: number, y: number, w: number, room: number, o: Tbl, maxFs = 40) {
  const { fs, h } = tblSize(s, room, maxFs)
  c.els.push({ type: 'table', id: c.id(), x, y, width: w, height: h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows.map((r) => s.header.map((_, i) => r[i] ?? '')), fontSize: fs, ...o, animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
  return h
}
/** columns: the first wider than the others */
const cols = (n: number, first = 1.5) => [first, ...Array.from({ length: n - 1 }, () => 1)]
/** where the centre of a box lands when it is turned with a card about the card's centre (so text turns with its card) */
function turned(cx: number, cy: number, deg: number, x: number, y: number, w: number, h: number) {
  const r = (deg * Math.PI) / 180
  const dx = x + w / 2 - cx, dy = y + h / 2 - cy
  return { x: cx + dx * Math.cos(r) - dy * Math.sin(r) - w / 2, y: cy + dx * Math.sin(r) + dy * Math.cos(r) - h / 2 }
}
/** the page colour with a little of the text colour in it: t = how much (0 = the page, 1 = the text colour) */
const panel = (c: Ctx, t: number) => mix(k(c).textPrimary, c.bodyBg, 1 - t)
const dim = (c: Ctx) => (c.theme.colors.textSecondary)

// ═══════════════════════════════ MEDIA KIT (light) ═══════════════════════════════

/** a magazine page head: a thick rule across the page, the title under it; returns where the body starts */
function mkHead(c: Ctx, title: string) {
  shape(c, k(c).textPrimary, c.M, c.M, inner(c), 12, { animate: false })
  text(c, 'title', [para(title)], c.M, c.M + 28, inner(c), 120, 64, { valign: 'middle', min: 34 })
  return c.M + 28 + 120 + 24
}

/** Magazine cover: a thick bar over a giant title in the left two columns; a column rule; the picture (or a saffron panel) in the right column with the subtitle in a block under it. */
function coverMkMasthead(c: Ctx, s: Cover) {
  const ph = c.photo
  const split = c.M + inner(c) * 0.62
  shape(c, solid(k(c).primary), c.M, c.M, inner(c), 18, { animate: false })
  shape(c, k(c).textPrimary, split, c.M + 18, 6, c.H - 2 * c.M - 18, { animate: false })
  const rx = split + 36, rw = c.W - c.M - rx
  const accent = solid(k(c).accent)
  if (ph) {
    const ph2 = c.H - 2 * c.M - 60 - (s.subtitle ? 230 : 0)
    picture(c, ph, rx, c.M + 60, rw, ph2)
    if (s.subtitle) {
      shape(c, accent, rx, c.M + 60 + ph2, rw, 230, { animate: 'card' })
      text(c, 'subtitle', [para(s.subtitle)], rx + 28, c.M + 60 + ph2, rw - 56, 230, 30, { color: inkOn(c, accent), valign: 'middle', min: 16 })
    }
  } else {
    shape(c, accent, rx, c.M + 60, rw, c.H - 2 * c.M - 60, { animate: 'card' })
    if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], rx + 28, c.M + 100, rw - 56, c.H - 2 * c.M - 140, 34, { color: inkOn(c, accent), valign: 'bottom', min: 16 })
  }
  const lw = split - c.M - 50
  text(c, 'title', [para(s.title)], c.M, c.M + 60, lw, c.H - 2 * c.M - 150, 136, { weight: 800, valign: 'middle', min: 46, lineHeight: 1.0 })
  const bw = (lw - 40) / 3
  ;[solid(k(c).primary), accent, k(c).textPrimary].forEach((f, i) => shape(c, f, c.M + i * (bw + 20), c.H - c.M - 36, bw, 14, { animate: false }))
}

/** A giant numeral (the last figure of the chart) in a narrow column with a thick saffron rule; the chart in the wide column beside a column rule. */
function chartMkColumn(c: Ctx, s: C<'chart'>) {
  const y = mkHead(c, s.title)
  const lw = inner(c) * 0.28
  const st = seriesStats(s)
  const vals = s.series[0]?.values ?? []
  const trend = s.chartType === 'line' || s.chartType === 'area'
  const bi = trend ? vals.length - 1 : vals.reduce((b, v, i) => (v > (vals[b] ?? -Infinity) ? i : b), 0)
  const big = vals[bi] ?? st.last
  shape(c, solid(k(c).accent), c.M, y, lw, 14, { animate: 'accent' })
  kick(c, s.series[0]?.name ?? '', c.M, y + 34, lw, strong(c))
  if (big !== undefined) {
    text(c, 'metric', [para(withUnit(fmt(big), s.unit))], c.M, y + 76, lw, 150, 120, { color: strong(c), weight: 900, min: 40, valign: 'middle' })
    text(c, 'caption', [para(s.labels[bi] ?? '')], c.M, y + 228, lw, 44, 24, { color: 'textSecondary', min: 14, animate: false })
  }
  text(c, 'body', [para(s.takeaway)], c.M, y + 290, lw, c.bottom - y - 290, 26, { min: 15 })
  const x = c.M + lw + 40
  shape(c, k(c).textPrimary, x, y, 4, c.bottom - y, { animate: false })
  chartEl(c, s, x + 44, y, c.W - c.M - x - 44, c.bottom - y, { dataLabels: true, ...(s.series.length > 1 ? { legend: 'bottom' as const } : {}) })
}

/** A rate card: a saffron tab down the left edge, thick rules above and below, the header with no fill, the largest figures picked out in saffron. */
function tableMkRatecard(c: Ctx, s: C<'table'>) {
  const y = mkHead(c, s.title)
  const x = c.M + 44
  const h = tbl(c, s, x, y + 14, inner(c) - 44, c.bottom - y - 30, { headerFill: 'none', headerColor: k(c).textPrimary, rowFill: 'none', altRowFill: tint(c, k(c).accent, 0.85), textColor: k(c).textPrimary, borderColor: hairline(c), highlights: maxCells(s, tint(c, k(c).accent, 0.45)), columnWidths: cols(s.header.length, 1.7) }, 46)
  shape(c, solid(k(c).accent), c.M, y + 14, 20, h, { animate: 'accent' })
  shape(c, k(c).textPrimary, x, y + 8, inner(c) - 44, 6, { animate: false })
  shape(c, k(c).textPrimary, x, y + 14 + h + 6, inner(c) - 44, 6, { animate: false })
}

/** Stat strips: every figure a full-width strip between thick rules; the numeral giant on the left, what it counts in the middle, the note on the right. */
function metricsMkStrip(c: Ctx, s: C<'metrics'>) {
  const y = mkHead(c, s.title)
  const n = s.metrics.length
  const rh = (c.bottom - y) / n
  s.metrics.forEach((m, i) => {
    const ry = y + i * rh
    shape(c, i === 0 ? solid(k(c).primary) : k(c).textPrimary, c.M, ry, inner(c), i === 0 ? 10 : 4, { animate: false })
    text(c, 'metric', [para(m.value)], c.M, ry + 8, inner(c) * 0.32, rh - 16, Math.min(150, rh * 0.78), { color: strong(c), weight: 900, valign: 'middle', min: 40 })
    text(c, 'heading', [para(m.label)], c.M + inner(c) * 0.34, ry + 8, inner(c) * (m.detail ? 0.3 : 0.6), rh - 16, 40, { valign: 'middle', min: 18, animate: false })
    if (m.detail) text(c, 'body', [para(m.detail)], c.M + inner(c) * 0.66, ry + 8, inner(c) * 0.34, rh - 16, 24, { color: 'textSecondary', valign: 'middle', min: 14, animate: false })
  })
  shape(c, k(c).textPrimary, c.M, c.bottom, inner(c), 4, { animate: false })
}

/** Columns under thick rules like a magazine page: a giant numeral, the heading, the words; hairline column rules between. */
function pillarsMkColumns(c: Ctx, s: C<'pillars'>) {
  const y = mkHead(c, s.title)
  const n = s.pillars.length
  const gap = 56
  const cw = (inner(c) - gap * (n - 1)) / n
  const need = 300 + Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw, 28)))
  const { h, lift } = hug(c.bottom - y, need)
  const top = y + lift
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    shape(c, i % 2 ? solid(k(c).accent) : solid(k(c).primary), x, top, cw, 14, { animate: 'accent' })
    text(c, 'metric', [para(n2(i))], x, top + 30, cw, 150, 130, { color: strong(c), weight: 900, min: 40, valign: 'middle' })
    text(c, 'heading', [para(p.heading)], x, top + 196, cw, 90, 44, { min: 20 })
    text(c, 'body', [para(p.detail)], x, top + 300, cw, h - 300, 28, { color: 'textSecondary', min: 15, animate: false })
    if (i > 0) shape(c, hairline(c), x - gap / 2, top + 30, 2, h - 30, { animate: false })
  })
}

/** A thick line across the middle with a square for every date; the notes alternate above and below it, each on a short rule. */
function timelineMkIssues(c: Ctx, s: C<'process'> | C<'timeline'>) {
  const y = mkHead(c, s.title)
  const n = s.steps.length
  const cw = inner(c) / n
  const mid = y + (c.bottom - y) / 2
  shape(c, k(c).textPrimary, c.M, mid - 5, inner(c), 10, { animate: 'accent' })
  const room = (c.bottom - y) / 2 - 56
  s.steps.forEach((st, i) => {
    const x = c.M + i * cw
    const up = i % 2 === 0
    shape(c, i % 2 ? solid(k(c).accent) : solid(k(c).primary), x, mid - 20, 40, 40, { animate: 'card' })
    const tw = Math.min(cw * 1.85, inner(c) - i * cw)
    if (up) {
      shape(c, hairline(c), x + 18, mid - 20 - room, 4, room, { animate: false })
      text(c, 'heading', [para(st.label)], x + 40, mid - 20 - room, tw - 50, 64, 44, { color: strong(c), min: 18, valign: 'middle' })
      text(c, 'body', [para(st.detail)], x + 40, mid - 20 - room + 68, tw - 50, room - 68, 30, { min: 15, animate: false })
    } else {
      shape(c, hairline(c), x + 18, mid + 20, 4, room, { animate: false })
      text(c, 'heading', [para(st.label)], x + 40, mid + 20, tw - 50, 64, 44, { color: strong(c), min: 18, valign: 'middle' })
      text(c, 'body', [para(st.detail)], x + 40, mid + 88, tw - 50, room - 68, 30, { min: 15, animate: false })
    }
  })
}

/** The picture bleeds off the left edge over almost half the slide; the title under a thick rule, the points as a numbered list between rules. */
function splitMkStory(c: Ctx, s: C<'split-image-text'>) {
  const pw = c.W * 0.42
  contentImage(c, s, 0, 0, pw, c.H)
  shape(c, solid(k(c).accent), pw, 0, 22, c.H, { animate: false })
  const x = pw + 22 + 64, w = c.W - c.M - x
  shape(c, k(c).textPrimary, x, c.M, w, 12, { animate: false })
  text(c, 'title', [para(s.title)], x, c.M + 28, w, 200, 64, { valign: 'middle', min: 34 })
  const y0 = c.M + 250
  const n = s.bullets.length
  const rh = (c.bottom - y0) / n
  s.bullets.forEach((b, i) => {
    const ry = y0 + i * rh
    shape(c, hairline(c), x, ry, w, 3, { animate: false })
    text(c, 'metric', [para(String(i + 1))], x, ry + 8, 90, rh - 16, 72, { color: strong(c), weight: 900, valign: 'middle', min: 30 })
    text(c, 'body', [para(b)], x + 110, ry + 8, w - 110, rh - 16, 30, { valign: 'middle', min: 16, animate: i === 0 ? 'body' : false })
  })
}

// ═══════════════════════════════ STUDIO REEL (dark) ═══════════════════════════════

/** a row of film perforations (small rounded squares) */
function sprockets(c: Ctx, x: number, y: number, w: number, h = 22, step = 56) {
  const f = panel(c, 0.2)
  for (let px = x; px + 28 <= x + w; px += step) shape(c, f, px, y, 28, h, { radius: 5, decorative: true })
}
/** viewfinder corners round a box */
function corners(c: Ctx, x: number, y: number, w: number, h: number, col: string, L = 64, t = 7) {
  shape(c, col, x, y, L, t); shape(c, col, x, y, t, L)
  shape(c, col, x + w - L, y, L, t); shape(c, col, x + w - t, y, t, L)
  shape(c, col, x, y + h - t, L, t); shape(c, col, x, y + h - L, t, L)
  shape(c, col, x + w - L, y + h - t, L, t); shape(c, col, x + w - t, y + h - L, t, L)
}
const stripes = (c: Ctx, x: number, y: number, w: number, h: number, lean: 'l' | 'r') => {
  const n = 10, sw = w / n
  for (let i = 0; i < n; i++) {
    const pts: [number, number][] = lean === 'l' ? [[0.45, 0], [1, 0], [0.55, 1], [0, 1]] : [[0, 0], [0.55, 0], [1, 1], [0.45, 1]]
    shape(c, i % 2 ? panel(c, 0.16) : strong(c), x + i * sw - sw * 0.2, y, sw * 1.45, h, { shape: 'polygon', points: pts, decorative: true, animate: false })
  }
}

/** A clapperboard: two striped clapper arms over a slate drawn in lines; the title in the large field, the subtitle in the field under it, the picture in the box on the right. */
function coverSrSlate(c: Ctx, s: Cover) {
  const x = c.M, w = inner(c)
  const ay = c.M * 0.7
  stripes(c, x, ay, w, 84, 'l')
  stripes(c, x, ay + 96, w, 84, 'r')
  const by = ay + 200, bh = c.H - by - c.M * 0.8
  const line = strong(c)
  shape(c, 'none', x, by, w, bh, { stroke: line, strokeWidth: 5, animate: 'card' })
  const sx = x + w * 0.66
  shape(c, line, sx, by, 5, bh * 0.76, { animate: false })
  shape(c, line, x, by + bh * 0.76, w, 5, { animate: false })
  text(c, 'title', [para(s.title)], x + 44, by + 24, sx - x - 80, bh * 0.76 - 48, 100, { uppercase: true, weight: 800, valign: 'middle', min: 40, lineHeight: 1.0 })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], x + 44, by + bh * 0.76 + 5, w - 88, bh * 0.24 - 5, 30, { color: 'textSecondary', valign: 'middle', min: 16 })
  const bx = sx + 5 + 24, bw = x + w - bx - 24
  if (c.photo) picture(c, c.photo, bx, by + 24, bw, bh * 0.76 - 48)
  else shape(c, solid(k(c).primary), bx, by + 24, bw, bh * 0.76 - 48, { animate: 'card' })
  shape(c, solid(k(c).primary), x + w - 62, by + bh * 0.76 + (bh * 0.24) / 2 - 17, 34, 34, { shape: 'ellipse', animate: false })
}

/** The chart in a viewfinder: corner brackets round it; on the right a red record dot, the series name, the last figure big and the takeaway under a vermilion rule. */
function chartSrScope(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  const cw = inner(c) * 0.66
  const h = c.bottom - y
  shape(c, panel(c, 0.07), c.M, y, cw, h, { animate: 'card' })
  corners(c, c.M, y, cw, h, strong(c))
  chartEl(c, s, c.M + 36, y + 30, cw - 72, h - 60, { dataLabels: true, ...(s.series.length > 1 ? { legend: 'bottom' as const } : {}) })
  const rx = c.M + cw + 56, rw = c.W - c.M - rx
  const st = seriesStats(s)
  shape(c, solid(k(c).primary), rx, y + 8, 26, 26, { shape: 'ellipse', animate: 'accent' })
  kick(c, s.series[0]?.name ?? '', rx + 44, y, rw - 44, strong(c))
  const sv = s.series[0]?.values ?? []
  const showMax = s.chartType !== 'line' && s.chartType !== 'area'
  const big = showMax && sv.length ? Math.max(...sv) : st.last
  if (big !== undefined) text(c, 'metric', [para(withUnit(fmt(big), s.unit))], rx, y + 60, rw, 140, 110, { color: strong(c), weight: 800, min: 40, valign: 'middle' })
  shape(c, solid(k(c).primary), rx, y + 220, rw, 6, { animate: 'accent' })
  text(c, 'body', [para(s.takeaway)], rx, y + 248, rw, h - 248, 28, { min: 15 })
}

/** A call sheet: sprocket holes along the top of the slide, a header of vermilion, dark rows alternating by a shade, the first column in cream. */
function tableSrCallsheet(c: Ctx, s: C<'table'>) {
  sprockets(c, 0, 20, c.W)
  const y = header(c, s.title)
  const head = solid(k(c).primary)
  const row = panel(c, 0.07), alt = panel(c, 0.13)
  tbl(c, s, c.M, y + 6, inner(c), c.bottom - y - 6, { headerFill: head, headerColor: inkOn(c, head), rowFill: row, altRowFill: alt, textColor: inkOn(c, alt), borderColor: panel(c, 0.2), highlights: s.rows.map((_, r) => ({ row: r, column: 0, fill: mix(panel(c, 0.18), strong(c), 0.82) })), columnWidths: cols(s.header.length, 1.5) }, 46)
}

/** Film reels: every figure inside a reel (a disc with six holes and a ring); the label and note under it. */
function metricsSrReels(c: Ctx, s: C<'metrics'>) {
  const y = header(c, s.title)
  const n = s.metrics.length
  const cw = inner(c) / n
  const D = Math.min(cw - 50, c.bottom - y - 190)
  const lift = Math.max(0, (c.bottom - y - D - 190) * 0.3)
  s.metrics.forEach((m, i) => {
    const cx = c.M + cw * (i + 0.5), cy = y + lift + D / 2 + 6
    const x = cx - D / 2
    shape(c, panel(c, 0.1), x, cy - D / 2, D, D, { shape: 'ellipse', animate: 'card' })
    shape(c, 'none', x + 10, cy - D / 2 + 10, D - 20, D - 20, { shape: 'ellipse', stroke: i % 2 ? strong(c) : solid(k(c).primary), strokeWidth: 8 })
    const hr = D * 0.055
    for (let a = 0; a < 6; a++) {
      const ang = (a * Math.PI) / 3 + Math.PI / 6
      shape(c, c.bodyBg, cx + Math.cos(ang) * D * 0.41 - hr, cy + Math.sin(ang) * D * 0.41 - hr, 2 * hr, 2 * hr, { shape: 'ellipse', decorative: true })
    }
    text(c, 'metric', [para(m.value)], cx - D * 0.31, cy - D * 0.16, D * 0.62, D * 0.32, 96, { color: strong(c), align: 'center', valign: 'middle', min: 26, weight: 800 })
    text(c, 'heading', [para(m.label)], x - 10, cy + D / 2 + 20, D + 20, 60, 30, { align: 'center', min: 15, animate: false })
    if (m.detail) text(c, 'caption', [para(m.detail)], x - 10, cy + D / 2 + 82, D + 20, c.bottom - (cy + D / 2 + 82), 20, { color: 'textSecondary', align: 'center', min: 12, animate: false })
  })
}

/** A strip of film: perforations top and bottom, a frame for every day with its number in vermilion, the day and the plan inside it. */
function timelineSrShoot(c: Ctx, s: C<'process'> | C<'timeline'>) {
  const y = header(c, s.title)
  const n = s.steps.length
  const gap = 18
  const sh = Math.min(c.bottom - y - 10, 560)
  const top = y + ((c.bottom - y) - sh) / 2
  shape(c, panel(c, 0.05), 0, top, c.W, sh, { animate: false })
  sprockets(c, 0, top + 14, c.W, 24, 60)
  sprockets(c, 0, top + sh - 38, c.W, 24, 60)
  const fw = (inner(c) - gap * (n - 1)) / n
  const fy = top + 56, fh = sh - 112
  s.steps.forEach((st, i) => {
    const x = c.M + i * (fw + gap)
    shape(c, panel(c, 0.14), x, fy, fw, fh, { radius: 6, animate: 'card' })
    text(c, 'metric', [para(n2(i))], x + 26, fy + 14, fw - 52, 80, 64, { color: k(c).primary, weight: 800, min: 30, valign: 'middle' })
    text(c, 'heading', [para(st.label)], x + 26, fy + 100, fw - 52, 70, 38, { color: strong(c), min: 16 })
    text(c, 'body', [para(st.detail)], x + 26, fy + 184, fw - 52, fh - 200, 28, { min: 14, animate: false })
  })
}

/** Storyboard frames: each step a 16:9 frame with a rough sketch (sun and hill), its number in a vermilion tag, the caption under it; arrows between frames. */
function stepsSrStoryboard(c: Ctx, s: C<'process'> | C<'timeline'>) {
  const y = header(c, s.title)
  const n = s.steps.length
  const gap = 56
  const cw = (inner(c) - gap * (n - 1)) / n
  const fh = Math.min(cw * 0.74, (c.bottom - y) * 0.52)
  const capNeed = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw, 28)))
  const top = y + Math.max(0, (c.bottom - y - (fh + 150 + capNeed)) * 0.3)
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gap)
    shape(c, panel(c, 0.09), x, top, cw, fh, { animate: 'card' })
    shape(c, 'none', x, top, cw, fh, { stroke: strong(c), strokeWidth: 4 })
    shape(c, panel(c, 0.2), x + 8, top + fh * 0.5, cw - 16, fh * 0.5 - 8, { shape: 'triangle', decorative: true })
    shape(c, panel(c, 0.22), x + cw * 0.62, top + fh * 0.16, fh * 0.24, fh * 0.24, { shape: 'ellipse', decorative: true })
    const tag = solid(k(c).primary)
    shape(c, tag, x, top, 64, 56, { animate: false })
    text(c, 'caption', [para(String(i + 1))], x, top, 64, 56, 24, { color: onBg(c, tag), align: 'center', valign: 'middle', weight: 800, min: 14, animate: false })
    if (i < n - 1) shape(c, strong(c), x + cw + 12, top + fh / 2 - 22, gap - 24, 44, { shape: 'chevron', animate: false })
    text(c, 'heading', [para(st.label)], x, top + fh + 22, cw, 70, 38, { color: strong(c), min: 16 })
    text(c, 'body', [para(st.detail)], x, top + fh + 96, cw, c.bottom - (top + fh + 96), 28, { min: 14, animate: false })
  })
}

/** The picture in a viewfinder with a record dot, the corner brackets and a cross hair; the words on the right under a vermilion bar. */
function splitSrViewfinder(c: Ctx, s: C<'split-image-text'>) {
  const pw = inner(c) * 0.54, ph = c.H - 2 * c.M - 40
  const px = c.M + 24, py = c.M + 20
  contentImage(c, s, px, py, pw - 48, ph - 40)
  corners(c, c.M, c.M - 4, pw, ph + 8, strong(c))
  shape(c, solid(k(c).primary), px + 28, py + 28, 30, 30, { shape: 'ellipse', animate: false })
  shape(c, '#FFFFFF', px + (pw - 48) / 2 - 30, py + (ph - 40) / 2 - 2, 60, 4, { opacity: 0.7, decorative: true })
  shape(c, '#FFFFFF', px + (pw - 48) / 2 - 2, py + (ph - 40) / 2 - 30, 4, 60, { opacity: 0.7, decorative: true })
  const tx = c.M + pw + 70, tw = c.W - c.M - tx
  shape(c, solid(k(c).primary), tx, c.M + 10, tw, 10, { animate: 'accent' })
  text(c, 'title', [para(s.title)], tx, c.M + 40, tw, 190, 60, { valign: 'middle', min: 34 })
  text(c, 'body', s.bullets.map((b) => para(b, 'bullet')), tx, c.M + 250, tw, c.bottom - c.M - 250, 30, { min: 16, byParagraph: true })
}

// ═══════════════════════════════ MOODBOARD (dark) ═══════════════════════════════

/** a strip of tape: a pale translucent bar, a little turned */
const tape = (c: Ctx, x: number, y: number, w = 170, rot = -7) => shape(c, '#F3E9D0', x, y, w, 46, { rotation: rot, opacity: 0.72, decorative: true, animate: false })
/** a twelve-point burst, as polygon corners in fractions of its box */
const burst = (pts = 14): [number, number][] => Array.from({ length: pts * 2 }, (_, i) => { const a = (i * Math.PI) / pts - Math.PI / 2, r = i % 2 ? 0.42 : 0.5; return [0.5 + Math.cos(a) * r, 0.5 + Math.sin(a) * r] as [number, number] })

/** A collage: three tiles turned at different angles (the picture, a marigold and a sky tile) held with tape; the title large on the left; the subtitle on a sticker. */
function coverMbCollage(c: Ctx, s: Cover) {
  const gold = solid(k(c).primary), sky = solid(k(c).accent)
  shape(c, gold, c.W * 0.5, c.H * 0.3, c.W * 0.2, c.H * 0.46, { radius: 14, rotation: -7, animate: 'card' })
  shape(c, sky, c.W * 0.78, c.H * 0.46, c.W * 0.15, c.H * 0.36, { radius: 14, rotation: 8, animate: 'card' })
  const px = c.W * 0.56, py = c.H * 0.12, pw = c.W * 0.3, ph = c.H * 0.6
  if (c.photo) picture(c, c.photo, px, py, pw, ph, { rotation: 4, radius: 14 })
  else shape(c, panel(c, 0.16), px, py, pw, ph, { radius: 14, rotation: 4, animate: 'card' })
  tape(c, px + pw * 0.3, py - 26, 180, -6)
  tape(c, c.W * 0.5 - 30, c.H * 0.3 + 10, 140, 38)
  ;[gold, sky, '#F3E9D0', mix(gold, sky, 0.5)].forEach((f, i) => shape(c, f, c.W * 0.58 + i * 96, c.H * 0.84, 72, 72, { shape: 'ellipse', animate: false }))
  const tw = c.W * 0.46 - c.M
  text(c, 'title', [para(s.title)], c.M, c.H * 0.14, tw, c.H * 0.52, 112, { weight: 800, valign: 'middle', min: 44, lineHeight: 1.0 })
  if (s.subtitle) {
    shape(c, sky, c.M, c.H * 0.74, tw, 120, { radius: 60, rotation: -2, animate: 'card' })
    const t = turned(c.M + tw / 2, c.H * 0.74 + 60, -2, c.M + 48, c.H * 0.74, tw - 96, 120)
    text(c, 'subtitle', [para(s.subtitle)], t.x, t.y, tw - 96, 120, 28, { color: inkOn(c, sky), valign: 'middle', min: 16, rotation: -2 })
  }
}

/** The chart on a dark board with tape at its corners; a marigold sticky note on the right says what it shows, a sky note beneath names the series. */
function chartMbSticker(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  const bw = inner(c) * 0.66, h = c.bottom - y
  shape(c, panel(c, 0.09), c.M, y + 20, bw, h - 20, { radius: 16, animate: 'card' })
  tape(c, c.M + 40, y + 2, 160, -5)
  tape(c, c.M + bw - 190, y + 2, 160, 5)
  chartEl(c, s, c.M + 32, y + 56, bw - 64, h - 92, { dataLabels: true, ...(s.series.length > 1 ? { legend: 'bottom' as const } : {}) })
  const rx = c.M + bw + 70, rw = c.W - c.M - rx
  const gold = solid(k(c).primary), sky = solid(k(c).accent)
  const nh = Math.min(h * 0.62, 520)
  shape(c, gold, rx, y + 20, rw, nh, { radius: 10, rotation: 2.5, animate: 'card' })
  const t = turned(rx + rw / 2, y + 20 + nh / 2, 2.5, rx + 34, y + 54, rw - 68, nh - 68)
  text(c, 'heading', [para(s.takeaway)], t.x, t.y, rw - 68, nh - 68, 32, { color: inkOn(c, gold), min: 16, rotation: 2.5 })
  const sy = y + 20 + nh + 40
  if (sy + 100 < c.bottom) {
    shape(c, sky, rx + 30, sy, rw - 60, 96, { radius: 48, rotation: -2.5, animate: 'card' })
    const t2 = turned(rx + rw / 2, sy + 48, -2.5, rx + 70, sy, rw - 140, 96)
    text(c, 'caption', [para(s.series[0]?.name ?? '')], t2.x, t2.y, rw - 140, 96, 22, { color: inkOn(c, sky), align: 'center', valign: 'middle', weight: 700, min: 12, rotation: -2.5, animate: false })
  }
}

/** The table pinned on a board: tape on top, swatch dots beside the title, a header in marigold on the board, the first column tinted sky like a colour column. */
function tableMbSwatch(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  ;[solid(k(c).primary), solid(k(c).accent), '#F3E9D0', mix(k(c).primary, k(c).accent, 0.5)].forEach((f, i) => shape(c, f, c.W - c.M - 4 * 70 + i * 70, c.M + 40, 54, 54, { shape: 'ellipse', animate: false }))
  const board = panel(c, 0.1)
  const sz = tblSize(s, c.bottom - y - 90, 44)
  shape(c, board, c.M, y + 10, inner(c), sz.h + 80, { radius: 18, animate: 'card' })
  tape(c, c.M + inner(c) * 0.5 - 90, y - 12, 180, -3)
  tbl(c, s, c.M + 30, y + 40, inner(c) - 60, c.bottom - y - 90, { headerFill: 'none', headerColor: k(c).primary, rowFill: 'none', altRowFill: panel(c, 0.16), textColor: k(c).textPrimary, borderColor: panel(c, 0.28), highlights: s.rows.map((_, r) => ({ row: r, column: 0, fill: mix(k(c).accent, board, 0.78) })), columnWidths: cols(s.header.length, 1.4) }, 44)
}

/** The figure in a burst (a many-pointed star) of marigold turned a little; what it means beside it, the facts as sky tags. */
function bigNumberMbBurst(c: Ctx, s: C<'big-number'>) {
  const D = Math.min(c.H * 0.78, inner(c) * 0.44)
  const dx = c.W - c.M - D, dy = (c.H - D) / 2
  const gold = solid(k(c).primary)
  shape(c, mix(c.bodyBg, k(c).accent, 0.7), dx + 26, dy + 24, D, D, { shape: 'polygon', points: burst(), rotation: 12, animate: false })
  shape(c, gold, dx, dy, D, D, { shape: 'polygon', points: burst(), rotation: 8, animate: 'card' })
  const t = turned(dx + D / 2, dy + D / 2, 8, dx + D * 0.17, dy + D * 0.3, D * 0.66, D * 0.4)
  text(c, 'metric', [para(s.value)], t.x, t.y, D * 0.66, D * 0.4, s.value.length <= 4 ? 170 : 110, { color: inkOn(c, gold), align: 'center', valign: 'middle', min: 40, weight: 900, rotation: 8 })
  const lw = dx - c.M - 50
  if (s.title) kick(c, s.title, c.M, c.M + 20, lw, strong(c))
  text(c, 'title', [para(s.label)], c.M, c.M + 70, lw, c.H * 0.38, 60, { valign: 'top', min: 26 })
  const sky = solid(k(c).accent)
  const y0 = c.M + 90 + c.H * 0.38
  s.context.slice(0, 3).forEach((t2, i) => {
    const hh = 84, yy = y0 + i * (hh + 22)
    if (yy + hh > c.bottom) return
    const w = Math.min(lw, 120 + t2.length * 17)
    shape(c, i % 2 ? sky : 'none', c.M + (i % 2) * 40, yy, w, hh, { radius: hh / 2, stroke: sky, strokeWidth: 4, animate: 'card' })
    text(c, 'caption', [para(t2)], c.M + (i % 2) * 40 + 36, yy, w - 72, hh, 24, { color: i % 2 ? inkOn(c, sky) : 'textPrimary', valign: 'middle', min: 13, animate: false })
  })
}

/** Paint chips: a card for each pillar with a block of colour on top holding its number, the heading and the words on the card under it. */
function pillarsMbSwatches(c: Ctx, s: C<'pillars'>) {
  const y = header(c, s.title)
  const n = s.pillars.length
  const gap = 32
  const cw = (inner(c) - gap * (n - 1)) / n
  const need = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 56, 28)))
  const ch = Math.min(c.bottom - y, Math.max(640, 400 + need + 60))
  const top = y + (c.bottom - y - ch) * 0.3
  const cardF = panel(c, 0.1)
  const bh = Math.min(ch * 0.4, 280)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    const f = [solid(k(c).primary), solid(k(c).accent), '#F3E9D0', '#F28B82', '#A7D8B8'][i % 5]!
    shape(c, cardF, x, top, cw, ch, { radius: 18, animate: 'card' })
    shape(c, f, x + 14, top + 14, cw - 28, bh, { radius: 12 })
    text(c, 'metric', [para(n2(i))], x + 40, top + 14, cw - 80, bh, 96, { color: onBg(c, f), weight: 900, valign: 'middle', min: 36, animate: false })
    text(c, 'heading', [para(p.heading)], x + 28, top + bh + 36, cw - 56, 84, 40, { color: strong2(c), min: 18 })
    text(c, 'body', [para(p.detail)], x + 28, top + bh + 128, cw - 56, ch - bh - 144, 28, { min: 14, animate: false })
  })
}

/** Cards pinned to a string: each turned a little, a marigold pin at its top; the heading in marigold, the detail beneath. */
function stepsMbPinned(c: Ctx, s: C<'process'> | C<'timeline'>) {
  const y = header(c, s.title)
  const n = s.steps.length
  const gap = 30
  const cw = (inner(c) - gap * (n - 1)) / n
  const angles = [-2, 1.6, -1.2, 2, -1.8, 1.2]
  const need = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 60, 28)))
  const ch = Math.min(c.bottom - y - 70, 150 + need + 110)
  const sy = y + 20 + Math.max(0, (c.bottom - y - 70 - ch) * 0.3)
  shape(c, strong(c), c.M - 30, sy + 4, inner(c) + 60, 4, { decorative: true, animate: false })
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gap), top = sy + 50, a = angles[i % angles.length]!
    const f = panel(c, 0.11)
    shape(c, f, x, top, cw, ch, { radius: 14, rotation: a, animate: 'card' })
    const cx = x + cw / 2, cy = top + ch / 2
    const t1 = turned(cx, cy, a, x + 30, top + 40, cw - 60, 76)
    text(c, 'heading', [para(st.label)], t1.x, t1.y, cw - 60, 76, 40, { color: k(c).primary, min: 16, rotation: a })
    const t2 = turned(cx, cy, a, x + 30, top + 124, cw - 60, ch - 150)
    text(c, 'body', [para(st.detail)], t2.x, t2.y, cw - 60, ch - 150, 28, { min: 14, animate: false, rotation: a })
    const pin = turned(cx, cy, a, cx - 17, top - 17, 34, 34)
    shape(c, solid(k(c).primary), pin.x, pin.y, 34, 34, { shape: 'ellipse', animate: false })
    shape(c, solid(k(c).accent), pin.x + 9, pin.y + 9, 16, 16, { shape: 'ellipse', animate: false })
    void i
  })
}

/** The picture turned a few degrees on top of a sky tile, held with tape and a marigold dot; the title and the points on the left, each point on its own rounded line. */
function splitMbTiles(c: Ctx, s: C<'split-image-text'>) {
  const pw = c.W * 0.3, ph = c.H * 0.7
  const px = c.W - c.M - pw - 30, py = (c.H - ph) / 2
  shape(c, solid(k(c).accent), px - 50, py + 40, pw, ph, { radius: 16, rotation: -6, animate: 'card' })
  contentImage(c, s, px, py, pw, ph, 16, { rotation: 3 })
  tape(c, px + pw * 0.28, py - 24, 190, -5)
  shape(c, solid(k(c).primary), px - 62, py + ph - 70, 130, 130, { shape: 'ellipse', animate: 'card' })
  const tw = px - 120 - c.M
  const y = header(c, s.title, { width: tw })
  const n = s.bullets.length
  const rh = Math.min(150, (c.bottom - y) / n)
  s.bullets.forEach((b, i) => {
    const ry = y + i * rh
    shape(c, 'none', c.M, ry + 8, tw, rh - 24, { radius: (rh - 24) / 2, stroke: i % 2 ? solid(k(c).accent) : solid(k(c).primary), strokeWidth: 4, animate: 'card' })
    text(c, 'body', [para(b)], c.M + 40, ry + 8, tw - 80, rh - 24, 26, { valign: 'middle', min: 14, animate: false })
  })
}

void dim

export const MARKETING: R5Set = {
  variants: {
    chart: { 'mk-column': { draw: chartMkColumn, ...W }, 'sr-scope': { draw: chartSrScope, ...W }, 'mb-sticker': { draw: chartMbSticker, ...W } },
    table: { 'mk-ratecard': { draw: tableMkRatecard, ...W }, 'sr-callsheet': { draw: tableSrCallsheet, ...W }, 'mb-swatch': { draw: tableMbSwatch, ...W } },
    metrics: { 'mk-strip': { draw: metricsMkStrip, ...W }, 'sr-reels': { draw: metricsSrReels, ...W } },
    'big-number': { 'mb-burst': { draw: bigNumberMbBurst, own: true, ...W } },
    pillars: { 'mk-columns': { draw: pillarsMkColumns, ...W }, 'mb-swatches': { draw: pillarsMbSwatches, ...W } },
    timeline: { 'mk-issues': { draw: timelineMkIssues, ...W }, 'sr-shoot': { draw: timelineSrShoot, ...W } },
    process: { 'sr-storyboard': { draw: stepsSrStoryboard, ...W }, 'mb-pinned': { draw: stepsMbPinned, ...W } },
    'split-image-text': { 'mk-story': { draw: splitMkStory, ...W }, 'sr-viewfinder': { draw: splitSrViewfinder, ...W }, 'mb-tiles': { draw: splitMbTiles, ...W } },
  },
  covers: { 'mk-masthead': { draw: coverMkMasthead, ...W }, 'sr-slate': { draw: coverSrSlate, ...W }, 'mb-collage': { draw: coverMbCollage, ...W } },
}
