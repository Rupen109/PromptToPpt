import type { SlideContent } from '@prompttoppt/validation'
import { accentOn, chartEl, contentImage, fmt, header, hairline, inkOn, initialsOf, inner, kick, maxCells, mix, n2, num, onBg, pal, para, picture, seriesStats, shape, solid, strong, tableEl, text, tint, W, wide, withUnit, emphasised, type Ctx, type Cover, type R5Set } from './kit'

/**
 * Round 5 (pitch): the compositions of this category's three new templates (docs/TEMPLATE_REDESIGN_PLAN.md "Round 5").
 *  · BENTO PITCH (light): everything in a bento grid of rounded modules of different sizes.
 *  · DEEP TECH (dark): a research-lab look: measurement scales, corner marks, schematic diagrams, readouts.
 *  · IMPACT FUND (dark): a climate fund: hills and a sun, stat rings, a stepped ladder, a strip of regions.
 * All need a wide (16:9) canvas; elsewhere the slide type's default is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
const k = pal
const G = 20

/** a table text size that suits the room: rows of comfortable height, never tiny */
const tFont = (rows: number, room: number, max = 50) => Math.max(26, Math.min(max, Math.floor(room / (rows + 1) / 2.15)))
/** the table's height for its rows and the room (a row is about 2.15 times the text size) */
const tHeight = (rows: number, room: number, max = 50) => Math.min(room, Math.round((rows + 1) * tFont(rows, room, max) * 2.15))
/** the first numeric column of a table (the one a reader compares) */
function numericColumn(s: C<'table'>) {
  for (let col = 1; col < s.header.length; col++) if (s.rows.filter((r) => Number.isFinite(num(r[col] ?? ''))).length >= 2 && !s.rows.every((r) => /^(19|20)\d\d$/.test((r[col] ?? '').trim()))) return col
  return -1
}
/** a fraction cell of a region: x and w include the gaps */
const cellOf = (x: number, y: number, w: number, h: number) => (fx: number, fy: number, fw: number, fh: number) => ({ x: x + fx * (w + G), y: y + fy * (h + G), w: fw * (w + G) - G, h: fh * (h + G) - G })

// ═════════════════════════════ BENTO PITCH ═════════════════════════════

const bento = (c: Ctx) => ({ white: '#FFFFFF', purple: solid(k(c).primary), lemon: solid(k(c).accent), wash: mix(k(c).primary, c.bodyBg, 0.86) })
function tile(c: Ctx, x: number, y: number, w: number, h: number, fill: string, r = 32) {
  return shape(c, fill, x, y, w, h, { radius: r, animate: 'card', ...(fill === '#FFFFFF' ? { stroke: mix(k(c).textPrimary, c.bodyBg, 0.9), strokeWidth: 2 } : {}) })
}
const seriesColors = (c: Ctx) => [solid(k(c).primary), mix(k(c).accent, '#9A3412', 0.35)]

/** A bento grid: the title on a white tile, the picture, the subtitle on purple, then a lemon tile and a pale one. */
function bentoCover(c: Ctx, s: Cover) {
  const b = bento(c)
  const x0 = c.M, y0 = Math.round(c.M * 0.8), w = c.W - 2 * c.M, h = c.H - 2 * y0
  const lw = Math.round(w * 0.56)
  tile(c, x0, y0, lw, h, b.white, 40)
  shape(c, b.lemon, x0 + 56, y0 + 56, 36, 36, { shape: 'ellipse' })
  shape(c, b.purple, x0 + 104, y0 + 56, 120, 36, { radius: 18 })
  text(c, 'title', [para(s.title)], x0 + 56, y0 + 130, lw - 112, h - 130 - 56, 104, { weight: 800, valign: 'bottom', min: 36, color: inkOn(c, b.white) })
  const rx = x0 + lw + G, rw = w - lw - G
  const h1 = Math.round(h * 0.5), h2 = Math.round(h * 0.27), h3 = h - h1 - h2 - 2 * G
  if (c.photo) picture(c, c.photo, rx, y0, rw, h1, { radius: 40 })
  else {
    tile(c, rx, y0, rw, h1, b.wash, 40)
    shape(c, b.purple, rx + rw / 2 - 130, y0 + h1 / 2 - 130, 260, 260, { shape: 'ellipse' })
    shape(c, b.lemon, rx + rw / 2 + 60, y0 + h1 / 2 + 40, 110, 110, { shape: 'ellipse' })
  }
  tile(c, rx, y0 + h1 + G, rw, h2, b.purple, 40)
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], rx + 44, y0 + h1 + G + 20, rw - 88, h2 - 40, 30, { color: inkOn(c, b.purple), valign: 'middle', min: 16 })
  const ly = y0 + h1 + h2 + 2 * G, lw2 = Math.round((rw - G) * 0.42)
  tile(c, rx, ly, lw2, h3, b.lemon, 40)
  shape(c, 'none', rx + lw2 / 2 - h3 * 0.3, ly + h3 * 0.2, h3 * 0.6, h3 * 0.6, { shape: 'ellipse', stroke: inkOn(c, b.lemon), strokeWidth: 5 })
  tile(c, rx + lw2 + G, ly, rw - lw2 - G, h3, b.wash, 40)
  for (let i = 0; i < 3; i++) shape(c, i === 1 ? b.purple : mix(k(c).primary, c.bodyBg, 0.55), rx + lw2 + G + 44 + i * 70, ly + h3 / 2 - 24, 48, 48, { radius: i === 2 ? 24 : 10 })
}

/** The title on a purple tile with the takeaway on a lemon one; the chart on a big white tile over three figure tiles. */
function bentoChart(c: Ctx, s: C<'chart'>) {
  const b = bento(c)
  const x0 = c.M, y0 = c.M, h = c.bottom - y0, w = inner(c)
  const lw = Math.round(w * 0.29), th = Math.round(h * 0.52)
  tile(c, x0, y0, lw, th, b.purple)
  text(c, 'title', [para(s.title)], x0 + 36, y0 + 32, lw - 72, th - 64, 52, { color: inkOn(c, b.purple), min: 28 })
  tile(c, x0, y0 + th + G, lw, h - th - G, b.lemon)
  text(c, 'body', [para(s.takeaway)], x0 + 36, y0 + th + G + 24, lw - 72, h - th - G - 48, 28, { color: inkOn(c, b.lemon), valign: 'middle', min: 16 })
  const rx = x0 + lw + G, rw = w - lw - G
  const st = seriesStats(s)
  const cells = [
    st.first !== undefined ? [s.labels[0] ?? '', withUnit(fmt(st.first), s.unit)] : null,
    st.last !== undefined ? [s.labels[s.labels.length - 1] ?? '', withUnit(fmt(st.last), s.unit)] : null,
    st.change !== undefined ? ['Change', `${st.change >= 0 ? '+' : ''}${fmt(st.change)}%`] : null,
  ].filter((x): x is string[] => !!x)
  const sh = cells.length ? 200 : 0
  const ch = h - (sh ? sh + G : 0)
  tile(c, rx, y0, rw, ch, b.white)
  chartEl(c, s, rx + 28, y0 + 24, rw - 56, ch - 48, { colors: seriesColors(c) })
  const fills = [b.wash, b.white, b.purple]
  const cw = (rw - G * (cells.length - 1)) / Math.max(1, cells.length)
  cells.forEach(([label, value], i) => {
    const x = rx + i * (cw + G), fill = cells.length === 3 ? fills[i]! : fills[i % 3]!
    tile(c, x, y0 + ch + G, cw, sh, fill)
    kick(c, label!, x + 32, y0 + ch + G + 28, cw - 64, i === 2 ? accentOn(c, fill) : strong(c))
    text(c, 'metric', [para(value!)], x + 32, y0 + ch + G + 76, cw - 64, sh - 96, 68, { color: inkOn(c, fill), valign: 'middle', min: 26 })
  })
}

/** A title tile with the standout figure on lemon; the table inside one big white tile. */
function bentoTable(c: Ctx, s: C<'table'>) {
  const b = bento(c)
  const x0 = c.M, y0 = c.M, h = c.bottom - y0, w = inner(c)
  const th = 180, tw = Math.round(w * 0.64)
  tile(c, x0, y0, tw, th, b.white)
  text(c, 'title', [para(s.title)], x0 + 44, y0 + 12, tw - 88, th - 24, 54, { color: inkOn(c, b.white), valign: 'middle', min: 28 })
  const col = numericColumn(s)
  const best = col > 0 ? maxCells(s, b.wash).find((m) => m.column === col) : undefined
  tile(c, x0 + tw + G, y0, w - tw - G, th, b.lemon)
  kick(c, best ? (s.header[col] ?? '') : 'Rows', x0 + tw + G + 36, y0 + 26, w - tw - G - 72, inkOn(c, b.lemon))
  text(c, 'metric', [para(best ? (s.rows[best.row]?.[col] ?? '') : String(s.rows.length))], x0 + tw + G + 36, y0 + 66, w - tw - G - 72, th - 80, 72, { color: inkOn(c, b.lemon), valign: 'middle', min: 28 })
  const ty = y0 + th + G, tH = h - th - G
  tile(c, x0, ty, w, tH, b.white)
  const room = tH - 56, th2 = tHeight(s.rows.length, room)
  tableEl(c, s, x0 + 28, ty + 28, w - 56, th2, { headerFill: b.purple, headerColor: inkOn(c, b.purple), rowFill: b.white, altRowFill: b.wash, textColor: inkOn(c, b.wash), borderColor: mix(k(c).textPrimary, '#FFFFFF', 0.9), highlights: maxCells(s, mix(k(c).accent, '#FFFFFF', 0.6)), fontSize: tFont(s.rows.length, room) } as never)
}

/** One big purple tile for the first figure; the others on smaller tiles of different sizes beside a title tile. */
function bentoMetrics(c: Ctx, s: C<'metrics'>) {
  const b = bento(c)
  const x0 = c.M, y0 = c.M, h = c.bottom - y0, w = inner(c)
  const [m0, ...rest] = s.metrics
  const lw = Math.round(w * 0.4)
  tile(c, x0, y0, lw, h, b.purple)
  const fg = inkOn(c, b.purple)
  text(c, 'heading', [para(m0!.label)], x0 + 44, y0 + 44, lw - 88, 130, 36, { color: fg, min: 20 })
  text(c, 'metric', [para(m0!.value)], x0 + 44, y0 + h * 0.3, lw - 88, h * 0.3, 168, { color: fg, valign: 'middle', min: 40, weight: 800 })
  if (m0!.detail) text(c, 'body', [para(m0!.detail)], x0 + 44, y0 + h * 0.66, lw - 88, h * 0.28, 26, { color: fg, min: 15 })
  const rx = x0 + lw + G, rw = w - lw - G
  const th = 190
  tile(c, rx, y0, rw, th, b.white)
  text(c, 'title', [para(s.title)], rx + 44, y0 + 12, rw - 88, th - 24, 52, { color: inkOn(c, b.white), valign: 'middle', min: 28 })
  const by = y0 + th + G, bh = h - th - G
  const cell = cellOf(rx, by, rw, bh)
  const rects = rest.length === 1 ? [cell(0, 0, 1, 1)] : rest.length === 2 ? [cell(0, 0, 1, 0.5), cell(0, 0.5, 1, 0.5)] : [cell(0, 0, 1, 0.46), cell(0, 0.46, 0.5, 0.54), cell(0.5, 0.46, 0.5, 0.54)]
  const fills = [b.lemon, b.white, b.wash]
  rest.forEach((m, i) => {
    const r = rects[i]!, fill = fills[i % 3]!, fg2 = inkOn(c, fill)
    tile(c, r.x, r.y, r.w, r.h, fill)
    if (r.w > r.h * 1.5) {
      text(c, 'metric', [para(m.value)], r.x + 40, r.y, r.w * 0.45, r.h, 96, { color: fg2, valign: 'middle', min: 32, weight: 800 })
      text(c, 'heading', [para(m.label)], r.x + r.w * 0.5, r.y + 24, r.w * 0.5 - 40, r.h * 0.5, 30, { color: fg2, valign: 'bottom', min: 16, animate: false })
      if (m.detail) text(c, 'caption', [para(m.detail)], r.x + r.w * 0.5, r.y + 24 + r.h * 0.5 + 8, r.w * 0.5 - 40, r.h * 0.5 - 40, 22, { color: fg2, min: 14, animate: false })
    } else {
      text(c, 'metric', [para(m.value)], r.x + 36, r.y + 24, r.w - 72, 100, 84, { color: fg2, valign: 'middle', min: 30, weight: 800 })
      text(c, 'heading', [para(m.label)], r.x + 36, r.y + 130, r.w - 72, 80, 28, { color: fg2, min: 16, animate: false })
      if (m.detail) text(c, 'caption', [para(m.detail)], r.x + 36, r.y + 214, r.w - 72, Math.max(40, r.h - 230), 22, { color: fg2, min: 14, animate: false })
    }
  })
}

/** The title on a pale tile and the first side beside it; the second side on one tall purple tile. */
function bentoVersus(c: Ctx, s: C<'comparison'>) {
  const b = bento(c)
  const x0 = c.M, y0 = c.M, h = c.bottom - y0, w = inner(c)
  const lw = Math.round(w * 0.5), th = 250
  tile(c, x0, y0, lw, th, b.white)
  text(c, 'title', [para(s.title)], x0 + 44, y0 + 12, lw - 88, th - 24, 52, { color: inkOn(c, b.white), valign: 'middle', min: 28 })
  tile(c, x0, y0 + th + G, lw, h - th - G, b.wash)
  const fgL = inkOn(c, b.wash)
  text(c, 'heading', [para(s.left.heading)], x0 + 44, y0 + th + G + 32, lw - 88, 70, 38, { color: fgL, min: 20, animate: false })
  text(c, 'body', s.left.bullets.map((x) => para(x, 'bullet')), x0 + 44, y0 + th + G + 110, lw - 88, h - th - G - 140, 36, { color: fgL, min: 15, byParagraph: true, valign: 'middle' })
  const rx = x0 + lw + G, rw = w - lw - G
  tile(c, rx, y0, rw, h, b.purple)
  const fg = inkOn(c, b.purple)
  shape(c, b.lemon, rx + rw - 150, y0 + 40, 90, 90, { shape: 'ellipse' })
  text(c, 'heading', [para(s.right.heading)], rx + 44, y0 + 44, rw - 220, th - 40, 52, { color: fg, valign: 'top', min: 26, animate: false })
  text(c, 'body', s.right.bullets.map((x) => para(x, 'bullet')), rx + 44, y0 + th + G + 110, rw - 88, h - th - G - 140, 38, { color: fg, min: 15, byParagraph: true, valign: 'middle' })
}

/** One person on a big purple tile, the others on tiles of other sizes, beside a title tile. */
function bentoTeam(c: Ctx, s: C<'team'>) {
  const b = bento(c)
  const x0 = c.M, y0 = c.M, h = c.bottom - y0, w = inner(c)
  const lw = Math.round(w * 0.34), th = Math.round(h * 0.3)
  tile(c, x0, y0, lw, th, b.white)
  text(c, 'title', [para(s.title)], x0 + 40, y0 + 12, lw - 80, th - 24, 56, { color: inkOn(c, b.white), valign: 'middle', min: 28 })
  const person = (p: (typeof s.people)[number], x: number, y: number, pw: number, ph: number, fill: string, big: boolean) => {
    tile(c, x, y, pw, ph, fill)
    const fg = inkOn(c, fill)
    const horizontal = pw > ph * 1.5
    const d = big ? 150 : horizontal ? 100 : 90
    const disc = fill === b.purple ? b.lemon : b.purple
    shape(c, disc, x + 36, y + 36, d, d, { shape: 'ellipse' })
    text(c, 'metric', [para(initialsOf(p.name))], x + 36, y + 36, d, d, Math.round(d * 0.38), { color: onBg(c, disc), align: 'center', valign: 'middle', min: 18, animate: false, weight: 800 })
    const tx = horizontal ? x + 36 + d + 32 : x + 36, ty = horizontal ? y + 28 : y + 36 + d + 20, tw = horizontal ? pw - d - 104 : pw - 72
    const nameH = big ? 60 : 48
    text(c, 'heading', [para(p.name)], tx, ty, tw, nameH + 10, big ? 44 : 36, { color: fg, min: 16, animate: false })
    text(c, 'caption', [para(p.role)], tx, ty + nameH + 8, tw, 40, big ? 26 : 24, { color: fill === b.purple ? accentOn(c, fill) : strong(c), min: 14, animate: false, weight: 700 })
    if (p.bio) text(c, 'body', [para(p.bio)], tx, ty + nameH + 56, tw, Math.max(50, y + ph - (ty + nameH + 56) - 24), big ? 30 : 26, { color: fg, min: 14, animate: false })
  }
  const [lead, ...rest] = s.people
  person(lead!, x0, y0 + th + G, lw, h - th - G, b.purple, true)
  const rx = x0 + lw + G, rw = w - lw - G
  const rc = rest.length
  const cols = rc <= 3 ? 1 : 2
  const rows = Math.ceil(rc / cols)
  const cw = (rw - G * (cols - 1)) / cols, rh = (h - G * (rows - 1)) / rows
  const fills = [b.white, b.lemon, b.wash, b.white, b.wash]
  rest.forEach((p, i) => person(p, rx + (i % cols) * (cw + G), y0 + Math.floor(i / cols) * (rh + G), cw, rh, fills[i % 5]!, false))
}

/** The picture on a tall tile; the title on a tile above the points, each on a tile of its own. */
function bentoPhoto(c: Ctx, s: C<'split-image-text'>) {
  const b = bento(c)
  const x0 = c.M, y0 = c.M, h = c.bottom - y0, w = inner(c)
  const pw = Math.round(w * 0.42)
  contentImage(c, s, x0, y0, pw, h, 40)
  const rx = x0 + pw + G, rw = w - pw - G
  const th = 190
  tile(c, rx, y0, rw, th, b.purple)
  text(c, 'title', [para(s.title)], rx + 44, y0 + 12, rw - 88, th - 24, 52, { color: inkOn(c, b.purple), valign: 'middle', min: 28 })
  const n = s.bullets.length, fills = [b.white, b.lemon, b.wash, b.white, b.lemon]
  const bh = (h - th - G - G * n) / n
  s.bullets.forEach((t, i) => {
    const y = y0 + th + G + G * (i + 1 - 1) + i * bh + (i === 0 ? 0 : 0)
    const fill = fills[i % 5]!
    tile(c, rx, y, rw, bh, fill, 28)
    const dot = fill === b.lemon ? b.purple : b.lemon
    shape(c, dot, rx + 36, y + bh / 2 - 28, 56, 56, { shape: 'ellipse' })
    text(c, 'metric', [para(String(i + 1))], rx + 36, y + bh / 2 - 28, 56, 56, 30, { color: onBg(c, dot), align: 'center', valign: 'middle', min: 16, animate: false })
    text(c, 'body', [para(t)], rx + 120, y + 12, rw - 156, bh - 24, 30, { color: inkOn(c, fill), valign: 'middle', min: 16 })
  })
}

// ═════════════════════════════ DEEP TECH ═════════════════════════════

const lab = (c: Ctx) => ({ ice: k(c).primary, hot: k(c).accent, line: mix(k(c).textSecondary, c.bodyBg, 0.55), faint: mix(k(c).primary, c.bodyBg, 0.9) })
/** a row (or column) of fine tick marks, every fifth longer: a measuring scale */
function scale(c: Ctx, x: number, y: number, len: number, step: number, o: { vertical?: boolean; col?: string; long?: number } = {}) {
  const col = o.col ?? lab(c).line
  const long = o.long ?? 26
  const n = Math.floor(len / step)
  for (let i = 0; i <= n; i++) {
    const L = i % 5 === 0 ? long : Math.round(long * 0.55)
    if (o.vertical) shape(c, col, x, y + i * step, L, 2, { decorative: true })
    else shape(c, col, x + i * step, y, 2, L, { decorative: true })
  }
}
/** four corner marks round a box (registration marks) */
function corners(c: Ctx, x: number, y: number, w: number, h: number, col: string, len = 34, t = 3, off = 14) {
  const l = x - off, r = x + w + off, tp = y - off, bt = y + h + off
  const d = (x1: number, y1: number, w1: number, h1: number) => shape(c, col, x1, y1, w1, h1, { decorative: true })
  d(l, tp, len, t); d(l, tp, t, len)
  d(r - len, tp, len, t); d(r - t, tp, t, len)
  d(l, bt - t, len, t); d(l, bt - len, t, len)
  d(r - len, bt - t, len, t); d(r - t, bt - len, t, len)
}

/** A ruler runs down the left edge and along the foot; the picture sits in registration marks; the title is set big beside it. */
function labCover(c: Ctx, s: Cover) {
  const l = lab(c)
  scale(c, c.M * 0.4, c.M, c.H - 2 * c.M, 27, { vertical: true })
  scale(c, c.M * 0.4 + 70, c.H - c.M * 0.7, c.W - c.M - (c.M * 0.4 + 70), 32, { long: 22 })
  shape(c, l.hot, c.M * 0.4 + 70 + (c.W - c.M - c.M * 0.4 - 70) * 0.62 - 8, c.H - c.M * 0.7 - 20, 16, 14, { decorative: true })
  const x = c.M + 70
  const px = Math.round(c.W * 0.64), pw = c.W - c.M - px, ph = Math.round(c.H * 0.6), py = c.M + 40
  if (c.photo) picture(c, c.photo, px, py, pw, ph)
  else {
    for (let i = 0; i < 4; i++) shape(c, 'none', px + pw / 2 - (60 + i * 60), py + ph / 2 - (60 + i * 60), 120 + i * 120, 120 + i * 120, { shape: 'ellipse', stroke: i === 0 ? l.hot : l.line, strokeWidth: i === 0 ? 4 : 2, decorative: true })
    shape(c, l.hot, px + pw / 2 - 9, py + ph / 2 - 9, 18, 18, { shape: 'ellipse', decorative: true })
  }
  corners(c, px, py, pw, ph, l.ice)
  kick(c, 'Fig. 01', px, py + ph + 28, pw, l.hot)
  text(c, 'title', [para(s.title)], x, c.H * 0.16, px - x - 70, c.H * 0.46, 96, { valign: 'bottom', min: 32 })
  shape(c, l.hot, x, c.H * 0.66, 90, 6)
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], x, c.H * 0.66 + 24, px - x - 70, c.H * 0.2, 28, { color: 'textSecondary', min: 15 })
}

/** The chart inside registration marks; the first value, the last and the change as readouts down the right, then the takeaway. */
function labPlot(c: Ctx, s: C<'chart'>) {
  const l = lab(c)
  const y = header(c, s.title)
  const fw = Math.round(inner(c) * 0.66), fy = y + 14, fh = c.bottom - fy - 14
  shape(c, l.faint, c.M, fy, fw, fh, { animate: false })
  corners(c, c.M, fy, fw, fh, l.ice)
  chartEl(c, s, c.M + 24, fy + 20, fw - 48, fh - 40, { colors: [l.ice, l.hot] })
  const st = seriesStats(s)
  const rows = [
    st.first !== undefined ? [s.labels[0] ?? '', withUnit(fmt(st.first), s.unit), l.ice] : null,
    st.last !== undefined ? [s.labels[s.labels.length - 1] ?? '', withUnit(fmt(st.last), s.unit), l.ice] : null,
    st.change !== undefined ? ['Change', `${st.change >= 0 ? '+' : ''}${fmt(st.change)}%`, l.hot] : null,
  ].filter((x): x is string[] => !!x)
  const rx = c.M + fw + 64, rw = c.W - c.M - rx
  rows.forEach(([label, value, col], i) => {
    const ry = fy + i * 110
    shape(c, l.line, rx, ry, rw, 2)
    kick(c, label!, rx, ry + 10, rw, col!)
    text(c, 'metric', [para(value!)], rx, ry + 44, rw, 62, 54, { color: i === 2 ? l.hot : 'textPrimary', min: 24 })
  })
  const ty = fy + rows.length * 110 + 24
  shape(c, l.hot, rx, ty, 6, 90)
  text(c, 'body', [para(s.takeaway)], rx + 28, ty - 6, rw - 28, c.bottom - ty, 26, { color: 'textSecondary', min: 15 })
}

/** A spec sheet: the table in registration marks, the label column and the largest figures lit. */
function labSpec(c: Ctx, s: C<'table'>) {
  const l = lab(c)
  const y = header(c, s.title)
  const fy = y + 20, fh = c.bottom - fy - 14
  const th = tHeight(s.rows.length, fh)
  corners(c, c.M, fy, inner(c), th, l.ice)
  kick(c, `${s.rows.length} entries`, c.W - c.M - 400, y - 56, 400, l.hot, 'right')
  tableEl(c, s, c.M, fy, inner(c), th, { headerFill: mix(k(c).primary, c.bodyBg, 0.8), headerColor: l.ice, rowFill: 'none', altRowFill: 'none', textColor: k(c).textPrimary, borderColor: l.line, highlights: [...s.rows.map((_, r) => ({ row: r, column: 0, fill: l.faint })), ...maxCells(s, mix(k(c).accent, c.bodyBg, 0.72))], fontSize: tFont(s.rows.length, fh) } as never)
}

/** Each figure in its own instrument panel: the reading, and a scale with a marker under it. */
function labReadout(c: Ctx, s: C<'metrics'>) {
  const l = lab(c)
  const y = header(c, s.title)
  const n = s.metrics.length
  const gap = 28
  const cw = (inner(c) - gap * (n - 1)) / n
  const ph = Math.min(c.bottom - y - 20, 500), py = y + Math.round((c.bottom - y - ph) * 0.4)
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + gap)
    shape(c, l.faint, x, py, cw, ph, { animate: 'card' })
    corners(c, x, py, cw, ph, i === 0 ? l.hot : l.ice, 26, 3, 0)
    kick(c, n2(i), x + 28, py + 24, 80, l.hot)
    text(c, 'heading', [para(m.label)], x + 28, py + 62, cw - 56, 90, 32, { color: l.ice, min: 18, animate: false })
    text(c, 'metric', [para(m.value)], x + 28, py + 160, cw - 56, 120, 104, { min: 34, weight: 700 })
    if (m.detail) text(c, 'caption', [para(m.detail)], x + 28, py + 292, cw - 56, ph - 292 - 90, 26, { color: 'textSecondary', min: 14, animate: false })
    const sy = py + ph - 62, sw = cw - 56
    scale(c, x + 28, sy, sw, Math.max(8, Math.floor(sw / 24)), { long: 28 })
    const pct = /%$/.test(m.value.trim()) ? num(m.value) : NaN
    const frac = Number.isFinite(pct) && pct >= 0 && pct <= 100 ? pct / 100 : 0.3 + 0.6 * (1 - i / Math.max(1, n))
    shape(c, l.hot, x + 28 + sw * frac - 12, sy + 32, 24, 18, { shape: 'triangle', animate: false })
  })
}

/** A schematic: boxes on a wire with a port dot at each end; each box's explanation under it. */
function labSchematic(c: Ctx, s: C<'process'> | C<'timeline'>) {
  const l = lab(c)
  const y = header(c, s.title)
  const n = s.steps.length
  const cw = inner(c) / n, bw = cw - 56, bh = 210
  const by = y + Math.max(60, (c.bottom - y - 470) / 2 + 30)
  shape(c, l.line, c.M, by + bh / 2 - 1, inner(c), 3, { animate: false })
  s.steps.forEach((st, i) => {
    const x = c.M + i * cw + 28
    kick(c, n2(i), x, by - 46, bw, l.hot)
    shape(c, c.bodyBg, x, by, bw, bh, { stroke: l.ice, strokeWidth: 3, radius: 6, animate: 'card' })
    shape(c, l.faint, x, by, bw, bh, { radius: 6 })
    shape(c, l.hot, x - 9, by + bh / 2 - 9, 18, 18, { shape: 'ellipse' })
    shape(c, l.hot, x + bw - 9, by + bh / 2 - 9, 18, 18, { shape: 'ellipse' })
    text(c, 'heading', [para(st.label)], x + 22, by + 8, bw - 44, bh - 16, 36, { align: 'center', valign: 'middle', min: 16, animate: false })
    text(c, 'body', [para(st.detail)], x, by + bh + 36, bw, c.bottom - (by + bh + 36), 28, { color: 'textSecondary', min: 14, animate: false })
  })
}

/** A plot: two axes with arrow heads cross at the middle; the four quadrants labelled in the corners, the first one lit. */
function labAxes(c: Ctx, s: C<'matrix'>) {
  const l = lab(c)
  const y = header(c, s.title)
  const ax = c.M + (s.yLabel ? 70 : 0), aw = c.W - c.M - ax
  const ay = y + 8, ah = c.bottom - ay - (s.xLabel ? 50 : 0)
  const cw = aw / 2, ch = ah / 2
  shape(c, l.line, ax, ay + ah / 2 - 1, aw, 3, { animate: false })
  shape(c, l.line, ax + aw / 2 - 1, ay, 3, ah, { animate: false })
  shape(c, l.ice, ax + aw - 18, ay + ah / 2 - 14, 22, 28, { shape: 'triangle', rotation: 90, animate: false })
  shape(c, l.ice, ax + aw / 2 - 14, ay - 10, 28, 22, { shape: 'triangle', animate: false })
  s.quadrants.forEach((q, i) => {
    const x = ax + (i % 2) * cw, qy = ay + Math.floor(i / 2) * ch
    const lit = i === 1
    if (lit) shape(c, mix(k(c).accent, c.bodyBg, 0.86), x + 20, qy + 14, cw - 40, ch - 28, { animate: 'card' })
    text(c, 'heading', [para(q.heading)], x + 44, qy + 22, cw - 88, 56, 34, { color: lit ? l.hot : l.ice, min: 18, animate: false })
    text(c, 'body', q.bullets.map((b) => para(b, 'bullet')), x + 44, qy + 84, cw - 88, ch - 112, 30, { min: 15, byParagraph: true })
  })
  if (s.xLabel) kick(c, s.xLabel, ax, c.bottom - 40, aw, l.ice, 'center')
  if (s.yLabel) text(c, 'caption', [para(s.yLabel)], c.M - (ah / 2 - 20) + 6, ay + ah / 2 - 20, ah, 40, 18, { color: l.ice, align: 'center', min: 12, animate: false, weight: 700, uppercase: true, tracking: 3, rotation: -90 })
}

/** The picture inside registration marks with a caption line; the points as numbered readings between hairlines. */
function labSpecimen(c: Ctx, s: C<'split-image-text'>) {
  const l = lab(c)
  const pw = Math.round(inner(c) * 0.42), py = c.M + 14, ph = c.bottom - py - 70
  contentImage(c, s, c.M, py, pw, ph, 0)
  corners(c, c.M, py, pw, ph, l.ice)
  kick(c, 'Specimen · Fig. 02', c.M, py + ph + 26, pw, l.hot)
  const tx = c.M + pw + 90, tw = c.W - c.M - tx
  const y = header(c, s.title, { x: tx, width: tw })
  const n = s.bullets.length
  const rh = (c.bottom - y) / n
  s.bullets.forEach((b, i) => {
    const ry = y + i * rh
    shape(c, l.line, tx, ry, tw, 2)
    kick(c, `A${i + 1}`, tx, ry + 18, 80, l.hot)
    text(c, 'body', [para(b)], tx + 100, ry + 8, tw - 100, rh - 16, 30, { valign: 'middle', min: 16 })
  })
}

// ═════════════════════════════ IMPACT FUND ═════════════════════════════

const land = (c: Ctx) => ({ sand: k(c).primary, clay: k(c).accent, back: mix(k(c).primary, c.bodyBg, 0.8), mid: mix(k(c).primary, c.bodyBg, 0.9), front: mix('#000000', c.bodyBg, 0.55) })

/** Layers of hills across the foot with a sun rising behind them; the title above, the subtitle on the hills, the picture in a window. */
function impactTerrain(c: Ctx, s: Cover) {
  const t = land(c)
  const ph = c.photo
  const sun = ph ? { cx: c.W * 0.4, cy: c.H * 0.72, r: 150 } : { cx: c.W * 0.74, cy: c.H * 0.62, r: 230 }
  shape(c, solid(t.clay), sun.cx - sun.r, sun.cy - sun.r, sun.r * 2, sun.r * 2, { shape: 'ellipse', animate: false })
  const layer = (fill: string, top: number, pts: [number, number][]) => shape(c, fill, 0, c.H * top, c.W, c.H * (1 - top), { shape: 'polygon', points: [...pts, [1, 1], [0, 1]], animate: false })
  layer(t.back, 0.62, [[0, 0.4], [0.16, 0.12], [0.34, 0.34], [0.55, 0.04], [0.78, 0.3], [1, 0.1]])
  layer(t.mid, 0.72, [[0, 0.3], [0.22, 0.5], [0.46, 0.12], [0.7, 0.42], [1, 0.2]])
  layer(t.front, 0.82, [[0, 0.2], [0.3, 0.45], [0.6, 0.1], [1, 0.4]])
  const tw = ph ? c.W * 0.5 - c.M : c.W * 0.6
  text(c, 'title', [emphasised(s.title, strong(c))], c.M, c.H * 0.14, tw, c.H * 0.42, 92, { valign: 'top', min: 32 })
  if (ph) picture(c, ph, c.W * 0.58, c.M, c.W - c.M - c.W * 0.58, c.H * 0.5, { radius: 20 })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, c.H - c.M - 96, c.W - 2 * c.M, 90, 28, { color: t.sand, valign: 'middle', min: 15 })
}

/** The chart on the left; on the right a ring holding the change from first to last, with the takeaway under it. */
function impactRing(c: Ctx, s: C<'chart'>) {
  const t = land(c)
  const y = header(c, s.title)
  const cw = Math.round(inner(c) * 0.6)
  chartEl(c, s, c.M, y, cw, c.bottom - y, { colors: [t.sand, t.clay] })
  const rx = c.M + cw + 70, rw = c.W - c.M - rx
  const st = seriesStats(s)
  const D = Math.min(rw - 40, 320), cx = rx + (rw - D) / 2
  shape(c, 'none', cx - 22, y + 4 - 22, D + 44, D + 44, { shape: 'ellipse', stroke: mix(t.sand, c.bodyBg, 0.6), strokeWidth: 3, decorative: true })
  shape(c, 'none', cx, y + 4, D, D, { shape: 'ellipse', stroke: solid(t.clay), strokeWidth: 16, animate: 'accent' })
  const val = st.change !== undefined ? `${st.change >= 0 ? '+' : ''}${fmt(st.change)}%` : withUnit(fmt(st.last ?? 0), s.unit)
  text(c, 'metric', [para(val)], cx + 20, y + 4 + D * 0.3, D - 40, D * 0.4, 66, { align: 'center', valign: 'middle', min: 24 })
  kick(c, `${s.labels[0] ?? ''} to ${s.labels[s.labels.length - 1] ?? ''}`, rx, y + D + 30, rw, t.sand, 'center')
  text(c, 'body', [para(s.takeaway)], rx, y + D + 84, rw, c.bottom - (y + D + 84), 28, { color: 'textSecondary', align: 'center', min: 15 })
}

/** A segmented strip shows each row's share of the first figure column; the table, with the row names lit, below it. */
function impactRegions(c: Ctx, s: C<'table'>) {
  const t = land(c)
  const y = header(c, s.title)
  const col0 = numericColumn(s)
  // a share strip only makes sense for plain counts (not money or percentages)
  const col = col0 > 0 && !s.rows.some((r) => /[%$€£]/.test(r[col0] ?? '')) ? col0 : -1
  let ty = y + 4
  if (col > 0) {
    const vals = s.rows.map((r) => Math.max(0, num(r[col] ?? '') || 0))
    const total = vals.reduce((a, b) => a + b, 0) || 1
    kick(c, `Share of ${s.header[col] ?? ''}`, c.M, ty, inner(c), t.sand)
    const sy = ty + 44, sh = 72
    const fills = [solid(t.sand), solid(t.clay), mix(t.sand, c.bodyBg, 0.45), mix(t.clay, c.bodyBg, 0.45), mix(t.sand, c.bodyBg, 0.7), mix(t.clay, c.bodyBg, 0.7)]
    let x = c.M
    s.rows.forEach((r, i) => {
      const w = Math.max(24, (inner(c) * vals[i]!) / total)
      const fill = fills[i % fills.length]!
      shape(c, fill, x, sy, w - 4, sh, { radius: 6, animate: i === 0 ? 'accent' : false })
      const label = r[0] ?? ''
      if (label.length * 13 + 28 <= w - 4) text(c, 'caption', [para(label)], x + 14, sy, w - 32, sh, 22, { color: inkOn(c, fill), valign: 'middle', min: 16, animate: false, weight: 700 })
      x += w
    })
    ty = sy + sh + 36
  }
  const room = c.bottom - ty, th = tHeight(s.rows.length, room, 44)
  tableEl(c, s, c.M, ty, inner(c), th, { headerFill: 'none', headerColor: t.sand, rowFill: 'none', altRowFill: mix(t.sand, c.bodyBg, 0.94), textColor: k(c).textPrimary, borderColor: mix(t.sand, c.bodyBg, 0.8), highlights: s.rows.map((_, r) => ({ row: r, column: 0, fill: mix(t.clay, c.bodyBg, 0.8) })), fontSize: tFont(s.rows.length, room, 44) } as never)
}

/** A staircase rising to the right: every stage a block on its own step, the last one the highest. */
function impactLadder(c: Ctx, s: C<'funnel'>) {
  const t = land(c)
  const y = header(c, s.title)
  const n = s.stages.length
  const room = c.bottom - y - 10
  const cw = inner(c) / n
  const h0 = Math.min(room * 0.52, 320)
  s.stages.forEach((st, i) => {
    const h = n === 1 ? room : h0 + (i * (room - h0)) / (n - 1)
    const x = c.M + i * cw, by = c.bottom - h
    const fill = solid(i === n - 1 ? t.clay : mix(t.sand, c.bodyBg, 0.8 - (0.45 * i) / Math.max(1, n - 1)))
    shape(c, fill, x, by, cw - 8, h, { animate: i === 0 ? 'card' : false })
    shape(c, i === n - 1 ? t.sand : t.clay, x, by, cw - 8, 8, { animate: false })
    const fg = inkOn(c, fill)
    if (st.value) text(c, 'metric', [para(st.value)], x + 28, by + 28, cw - 64, 76, 60, { color: fg, min: 26, animate: false })
    text(c, 'heading', [para(st.label)], x + 28, by + 112, cw - 64, 100, 32, { color: fg, min: 16, animate: false })
    if (st.detail) text(c, 'caption', [para(st.detail)], x + 28, by + 220, cw - 64, Math.max(40, h - 246), 22, { color: fg, min: 14, animate: false })
  })
}

/** Each pillar under a ring that holds its number, the rings strung on one line. */
function impactRings(c: Ctx, s: C<'pillars'>) {
  const t = land(c)
  let y = header(c, s.title)
  if (s.intro) { text(c, 'body', [para(s.intro)], c.M, y - 6, inner(c), 70, 26, { color: 'textSecondary', min: 15, animate: false }); y += 76 }
  const n = s.pillars.length
  const cw = inner(c) / n
  const D = Math.min(260, cw * 0.7, (c.bottom - y) * 0.44)
  const cy = y + 30
  shape(c, mix(t.sand, c.bodyBg, 0.7), c.M + cw / 2, cy + D / 2 - 1, inner(c) - cw, 3, { decorative: true })
  s.pillars.forEach((p, i) => {
    const x = c.M + i * cw, cx = x + cw / 2
    shape(c, c.bodyBg, cx - D / 2, cy, D, D, { shape: 'ellipse', animate: 'card' })
    shape(c, 'none', cx - D / 2, cy, D, D, { shape: 'ellipse', stroke: i % 2 ? solid(t.clay) : t.sand, strokeWidth: 10 })
    text(c, 'metric', [para(n2(i))], cx - D / 2, cy, D, D, Math.round(D * 0.36), { align: 'center', valign: 'middle', min: 24, animate: false })
    const ty = cy + D + 36
    text(c, 'heading', [para(p.heading)], x + 20, ty, cw - 40, 90, 40, { align: 'center', min: 18, animate: false })
    text(c, 'body', [para(p.detail)], x + 24, ty + 104, cw - 48, c.bottom - (ty + 104), 28, { color: 'textSecondary', align: 'center', min: 14, animate: false })
  })
}

/** Rows stepped in like terraces down a hillside, each with its number, its name and what happens. */
function impactTerraces(c: Ctx, s: C<'process'> | C<'timeline'>) {
  const t = land(c)
  const y = header(c, s.title)
  const n = s.steps.length
  const gap = 14
  const rh = Math.min(150, (c.bottom - y - gap * (n - 1)) / n)
  const indent = Math.min(64, (inner(c) * 0.25) / Math.max(1, n - 1))
  s.steps.forEach((st, i) => {
    const x = c.M + i * indent, w = inner(c) - i * indent, ry = y + i * (rh + gap)
    const fill = mix(t.sand, c.bodyBg, 0.9)
    shape(c, fill, x, ry, w, rh, { radius: 10, animate: 'card' })
    shape(c, i % 2 ? solid(t.clay) : t.sand, x, ry, 10, rh, { radius: 5 })
    text(c, 'metric', [para(n2(i))], x + 32, ry, 90, rh, 46, { color: i % 2 ? accentOn(c, fill) : t.sand, valign: 'middle', min: 24, animate: false })
    text(c, 'heading', [para(st.label)], x + 130, ry + 6, w * 0.3, rh - 12, 36, { valign: 'middle', min: 18, animate: false })
    text(c, 'body', [para(st.detail)], x + 130 + w * 0.3 + 24, ry + 6, w - 130 - w * 0.3 - 24 - 36, rh - 12, 30, { color: 'textSecondary', valign: 'middle', min: 15, animate: false })
  })
}

/** The picture in a wide window over a strip of three colours; the points beside it, each with a round marker. */
function impactField(c: Ctx, s: C<'split-image-text'>) {
  const t = land(c)
  const pw = Math.round(inner(c) * 0.46)
  const ph = c.bottom - c.M - 40
  contentImage(c, s, c.M + inner(c) - pw, c.M, pw, ph, 20)
  const sy = c.M + ph + 14, sw = pw / 3
  ;[t.sand, solid(t.clay), mix(t.sand, c.bodyBg, 0.5)].forEach((f, i) => shape(c, f, c.M + inner(c) - pw + i * sw, sy, sw - 4, 14, { animate: false }))
  const tw = inner(c) - pw - 80
  const y = header(c, s.title, { width: tw })
  const n = s.bullets.length
  const rh = (c.bottom - y) / n
  s.bullets.forEach((b, i) => {
    const ry = y + i * rh
    shape(c, i % 2 ? solid(t.clay) : t.sand, c.M, ry + rh / 2 - 16, 32, 32, { shape: 'ellipse', animate: 'accent' })
    text(c, 'body', [para(b)], c.M + 64, ry, tw - 64, rh, 34, { valign: 'middle', min: 16 })
  })
}

void hairline
void tint
void accentOn

const Wd = { fits: (c: Ctx) => wide(c) }
const steps = (n: number) => ({ fits: (c: Ctx, s: { steps: unknown[] }) => wide(c) && s.steps.length <= n })

/** Round 5 (pitch): the compositions of this category's three new templates (docs/TEMPLATE_REDESIGN_PLAN.md "Round 5"). */
export const PITCH: R5Set = {
  variants: {
    chart: { 'bento-chart': { draw: bentoChart, ...Wd }, 'lab-plot': { draw: labPlot, ...Wd }, 'impact-ring': { draw: impactRing, ...Wd } },
    table: { 'bento-table': { draw: bentoTable, ...Wd }, 'lab-spec': { draw: labSpec, ...Wd }, 'impact-regions': { draw: impactRegions, ...Wd } },
    metrics: { 'bento-metrics': { draw: bentoMetrics, ...Wd }, 'lab-readout': { draw: labReadout, ...Wd } },
    funnel: { 'impact-ladder': { draw: impactLadder, ...Wd } },
    comparison: { 'bento-versus': { draw: bentoVersus, ...Wd } },
    team: { 'bento-team': { draw: bentoTeam, fits: (c: Ctx, s: C<'team'>) => wide(c) && s.people.length >= 2 } },
    process: { 'lab-schematic': { draw: labSchematic, ...steps(5) } },
    timeline: { 'impact-terraces': { draw: impactTerraces, ...steps(6) } },
    matrix: { 'lab-axes': { draw: labAxes, ...Wd } },
    pillars: { 'impact-rings': { draw: impactRings, ...Wd } },
    'split-image-text': { 'bento-photo': { draw: bentoPhoto, ...Wd }, 'lab-specimen': { draw: labSpecimen, ...Wd }, 'impact-field': { draw: impactField, ...Wd } },
  },
  covers: { 'bento-tiles': { draw: bentoCover, ...Wd }, 'lab-scale': { draw: labCover, ...Wd }, 'impact-terrain': { draw: impactTerrain, ...Wd } },
}
void W
