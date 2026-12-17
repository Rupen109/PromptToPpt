import { deepen, oneLine, initialsOf, inner, isDarkBg, isPie, keepGround, keyFigure, labelled, mix, n2, nativeChart, nativeTable, onBg, pal, para, parts, reading, shape, slidePicture, solid, speaker, splitPicture, text, textNeed, wide, type C, type Ctx, type Cover, type Para, type R5Set } from './kit'

/**
 * Round 15, Business & Strategy (2026-12-18): COMPANY PROFILE (dark)  cpf-*  an engineering company's profile drawn like a machinist's drawing sheet on gunmetal.
 *  · the signature: MACHINED PLATES (cards with chamfered corners and a screw head at each corner), DIMENSION LINES (a line with end ticks and arrowheads) that measure every
 *    heading and the key figure, copper HEX NUTS as markers and step badges, a thin DRAWING-SHEET border with zone ticks round every slide, and a bolted flange on the covers.
 *  · condensed industrial capitals for headings, steel-blue lines, one copper accent; the journey runs along a measuring scale, the contacts sit in a drawing title block.
 * Every word and figure comes from the slide's own content; decorations carry no words. All need a wide (16:9) canvas; elsewhere the slide type's default is used.
 */
const ink = (c: Ctx) => pal(c).textPrimary
/** text measured as if its box were narrower: the condensed heading face may fall back to a wider one (no Oswald installed), so boxes keep room for that */
const tn = (c: Ctx, role: Parameters<typeof textNeed>[1], ps: Para, w: number, size: number) => textNeed(c, role, ps, w * 0.8, size)
/** steel blue: the design's primary as words */
const steel = (c: Ctx) => deepen(pal(c).primary, 4.5, c.bodyBg)
/** copper: the accent as decoration, and as words deepened until they read on `on` */
const copper = (c: Ctx) => pal(c).accent
const copperInk = (c: Ctx, on = c.bodyBg, need = 4.5) => deepen(pal(c).accent, need, on)
/** the plate: a step of steel into the ground */
const plateFill = (c: Ctx) => mix(c.bodyBg, pal(c).primary, isDarkBg(c) ? 0.1 : 0.07)
const quiet = (c: Ctx) => deepen(mix(ink(c), c.bodyBg, 0.28), 4.6, plateFill(c), ink(c))
/** drawing lines */
const lineC = (c: Ctx) => mix(c.bodyBg, pal(c).primary, 0.42)
const faint = (c: Ctx) => mix(c.bodyBg, pal(c).primary, 0.2)

// ─────────────────────────── the signature ───────────────────────────

/** The drawing-sheet border: a thin steel frame inset from the edge, with zone ticks along its top and bottom. Locked decoration. */
function sheet(c: Ctx) {
  const i = 36, col = faint(c)
  shape(c, col, i, i, c.W - 2 * i, 2, { decorative: true })
  shape(c, col, i, c.H - i - 2, c.W - 2 * i, 2, { decorative: true })
  shape(c, col, i, i, 2, c.H - 2 * i, { decorative: true })
  shape(c, col, c.W - i - 2, i, 2, c.H - 2 * i, { decorative: true })
  for (let k = 1; k < 8; k++) {
    const x = Math.round(i + ((c.W - 2 * i) * k) / 8)
    shape(c, col, x, i, 2, 14, { decorative: true })
    shape(c, col, x, c.H - i - 14, 2, 14, { decorative: true })
  }
}
/** a hexagon's corners in its box (flat top) */
const HEX: [number, number][] = [[0.25, 0], [0.75, 0], [1, 0.5], [0.75, 1], [0.25, 1], [0, 0.5]]
/** a hex nut: the hexagon with a round hole (decoration) */
function nut(c: Ctx, cx: number, cy: number, r: number, color: string) {
  const h = Math.round(r * 1.732)
  shape(c, color, Math.round(cx - r), Math.round(cy - h / 2), 2 * r, h, { shape: 'polygon', points: HEX, decorative: true })
  const hr = Math.round(r * 0.42)
  shape(c, c.bodyBg, Math.round(cx - hr), Math.round(cy - hr), 2 * hr, 2 * hr, { shape: 'ellipse', decorative: true })
}
/** a hex badge holding a short label (a number, initials): a real filled hexagon, the label in the ink that reads on it */
function badge(c: Ctx, cx: number, cy: number, r: number, color: string, label: string) {
  const f = solid(color)
  const h = Math.round(r * 1.732)
  shape(c, f, Math.round(cx - r), Math.round(cy - h / 2), 2 * r, h, { shape: 'polygon', points: HEX, animate: 'card' })
  text(c, 'caption', [para(label)], Math.round(cx - r), Math.round(cy - h / 2), 2 * r, h, Math.max(16, Math.round(r * 0.6)), { color: onBg(c, f), weight: 700, align: 'center', valign: 'middle', min: 14, animate: false, uppercase: false, tracking: 0 })
}
/** A machined plate: a panel with chamfered corners and a screw head near each corner. It holds text, so it is a real shape. */
function plate(c: Ctx, x: number, y: number, w: number, h: number, o: { fill?: string; screws?: boolean; stroke?: string } = {}) {
  const k = 22
  const fill = o.fill ?? plateFill(c)
  shape(c, fill, x, y, w, h, { shape: 'polygon', points: [[k / w, 0], [1 - k / w, 0], [1, k / h], [1, 1 - k / h], [1 - k / w, 1], [k / w, 1], [0, 1 - k / h], [0, k / h]], animate: 'card' })
  if (o.screws === false) return
  const sc = mix(fill, ink(c), 0.3)
  for (const [sx, sy] of [[x + 30, y + 30], [x + w - 30, y + 30], [x + 30, y + h - 30], [x + w - 30, y + h - 30]] as const) {
    shape(c, sc, sx - 7, sy - 7, 14, 14, { shape: 'ellipse', decorative: true })
    shape(c, fill, sx - 6, sy - 1, 12, 3, { rotation: 45, decorative: true })
  }
}
/** A dimension line: a line with end ticks and an arrowhead at each end pointing out to the ticks (decoration, no figures). */
function dim(c: Ctx, x: number, y: number, w: number, color?: string) {
  const col = color ?? copper(c)
  shape(c, col, x, y - 1, w, 2, { decorative: true })
  shape(c, col, x - 1, y - 14, 2, 28, { decorative: true })
  shape(c, col, x + w - 1, y - 14, 2, 28, { decorative: true })
  shape(c, col, x + 2, y - 7, 18, 14, { shape: 'polygon', points: [[0, 0.5], [1, 0], [1, 1]], decorative: true })
  shape(c, col, x + w - 20, y - 7, 18, 14, { shape: 'polygon', points: [[0, 0], [1, 0.5], [0, 1]], decorative: true })
}
/** the same, standing up */
function dimV(c: Ctx, x: number, y: number, h: number, color?: string) {
  const col = color ?? lineC(c)
  shape(c, col, x - 1, y, 2, h, { decorative: true })
  shape(c, col, x - 14, y - 1, 28, 2, { decorative: true })
  shape(c, col, x - 14, y + h - 1, 28, 2, { decorative: true })
  shape(c, col, x - 7, y + 2, 14, 18, { shape: 'polygon', points: [[0.5, 0], [1, 1], [0, 1]], decorative: true })
  shape(c, col, x - 7, y + h - 20, 14, 18, { shape: 'polygon', points: [[0, 0], [1, 0], [0.5, 1]], decorative: true })
}
/** corner brackets round a picture (a viewfinder of copper L-shapes) */
function brackets(c: Ctx, x: number, y: number, w: number, h: number) {
  const L = 60, t = 5, o = 16, col = copper(c)
  for (const [cx, cy, sx, sy] of [[x - o, y - o, 1, 1], [x + w + o, y - o, -1, 1], [x - o, y + h + o, 1, -1], [x + w + o, y + h + o, -1, -1]] as const) {
    shape(c, col, sx > 0 ? cx : cx - L, sy > 0 ? cy : cy - t, L, t, { decorative: true })
    shape(c, col, sx > 0 ? cx : cx - t, sy > 0 ? cy : cy - L, t, L, { decorative: true })
  }
}
/** a bolted flange (drawing only): rings, eight bolt holes on a circle, a hex boss in the middle and two centre lines */
function flange(c: Ctx, cx: number, cy: number, r: number) {
  const st = lineC(c)
  shape(c, faint(c), cx - r - 60, cy - 1, 2 * r + 120, 2, { decorative: true })
  shape(c, faint(c), cx - 1, cy - r - 60, 2, 2 * r + 120, { decorative: true })
  shape(c, 'none', cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', stroke: st, strokeWidth: 4, decorative: true })
  shape(c, 'none', cx - r * 0.56, cy - r * 0.56, r * 1.12, r * 1.12, { shape: 'ellipse', stroke: st, strokeWidth: 3, decorative: true })
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8 + Math.PI / 8
    const bx = cx + Math.cos(a) * r * 0.78, by = cy + Math.sin(a) * r * 0.78
    shape(c, 'none', bx - r * 0.08, by - r * 0.08, r * 0.16, r * 0.16, { shape: 'ellipse', stroke: copper(c), strokeWidth: 3, decorative: true })
  }
  nut(c, cx, cy, Math.round(r * 0.3), copper(c))
}

const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, o.size ?? 18, { color: o.color ?? copperInk(c), uppercase: true, tracking: 3, weight: 700, min: 14, animate: false, align: o.align ?? 'left', valign: o.valign ?? 'top' })
/** rough width a line of condensed capitals takes */
const widthOf = (t: string, size: number) => t.length * size * 0.5
/** The heading of a content slide: a copper nut (and the kicker beside it), the title in condensed capitals, a dimension line measuring it. Returns the y under it. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; kicker?: string | undefined; maxH?: number } = {}): number {
  nut(c, x + 16, y + 16, 16, copper(c))
  if (o.kicker) caps(c, o.kicker, x + 50, y, w - 50, 32, { valign: 'middle' })
  const top = y + 48
  const size = o.size ?? 58
  const ps = [para(title)]
  const need = tn(c, 'title', ps, w, size)
  const h = Math.round(Math.min(o.maxH ?? size * 2.6, Math.max(size * 1.2, need * 1.06 + 4)))
  text(c, 'title', ps, x, top, w, h, size, { weight: 600, tracking: 1, lineHeight: 1.08, min: 36, valign: 'top', color: ink(c), uppercase: true })
  const lines = Math.max(1, Math.round(need / (size * 1.25)))
  dim(c, x, top + h + 22, Math.round(Math.max(160, Math.min(w, lines > 1 ? w : widthOf(title, size) * 1.05))))
  return top + h + 40
}
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string; upper?: boolean } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 26, { weight: 600, uppercase: o.upper ?? true, tracking: o.upper === false ? 0 : 1, min: 18, animate: false, valign: o.valign ?? 'top', align: o.align ?? 'left', color: o.color ?? ink(c) })
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; byParagraph?: boolean; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 20, { min: o.min ?? 16, animate: o.byParagraph ? undefined : false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.byParagraph ? { byParagraph: true } : {}), ...(o.weight ? { weight: o.weight } : {}) })
const note = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { align?: 'left' | 'center'; color?: string } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, 20, { min: 15, animate: false, color: o.color ?? quiet(c), valign: 'top', align: o.align ?? 'left' })
function pair(c: Ctx, hd: string, detail: string | undefined, x: number, y: number, w: number, h: number, o: { hs?: number; ds?: number; color?: string } = {}) {
  const hs = o.hs ?? 26, ds = o.ds ?? 20, gap = 8
  const hn = tn(c, 'heading', [para(hd)], w, hs) + 6
  if (!detail) { sub(c, hd, x, y, w, h, { size: hs, valign: 'middle', ...(o.color ? { color: o.color } : {}) }); return }
  const dn = tn(c, 'body', [para(detail)], w, ds) + 6
  const k = Math.min(1, (h - gap) / (hn + dn))
  const hh = Math.max(30, Math.floor(hn * k))
  sub(c, hd, x, y, w, hh, { size: hs, ...(o.color ? { color: o.color } : {}) })
  body(c, [para(detail)], x, y + hh + gap, w, Math.max(30, h - hh - gap), { size: ds })
}
const hair = (c: Ctx, x: number, y: number, w: number) => shape(c, faint(c), x, y, w, 2, { decorative: true })
/** points down a column, each after a small copper nut; heights follow the words */
function nutList(c: Ctx, items: string[], x: number, y: number, w: number, room: number, o: { size?: number; color?: string; gap?: number } = {}) {
  const size = o.size ?? 22, gap = o.gap ?? 20
  const needs = items.map((t) => tn(c, 'body', [para(t)], w - 44, size) + 6)
  const fixed = gap * Math.max(0, items.length - 1)
  const k = Math.min(1, (room - fixed) / Math.max(1, needs.reduce((a, b) => a + b, 0)))
  let yy = y
  items.forEach((t, i) => {
    const h = Math.max(30, Math.floor(needs[i]! * k))
    nut(c, x + 12, yy + Math.round(size * 0.75), 11, i === 0 ? copper(c) : lineC(c))
    body(c, [para(t)], x + 44, yy, w - 44, h, { size, color: o.color ?? ink(c) })
    yy += h + gap
  })
}

// ═══════════════════════════ COVERS ═══════════════════════════

/** a drawing title block: a ruled box of cells, one per part ("Label: value" gives a copper label over the value) */
function titleBlock(c: Ctx, ps: string[], x: number, y: number, w: number, h: number) {
  if (!ps.length) return
  shape(c, 'none', x, y, w, h, { stroke: lineC(c), strokeWidth: 2, decorative: true })
  const cw = w / ps.length
  ps.forEach((p, i) => {
    const cx = x + i * cw
    if (i) shape(c, lineC(c), Math.round(cx), y, 2, h, { decorative: true })
    const m = labelled(p)
    if (m) {
      caps(c, m.label, cx + 22, y + 12, cw - 44, 30, { size: 16 })
      body(c, [para(m.value)], cx + 22, y + 44, cw - 44, h - 54, { size: 20, color: ink(c), min: 14 })
    } else body(c, [para(p)], cx + 22, y + 10, cw - 44, h - 20, { size: 20, color: ink(c), valign: 'middle', min: 14, weight: i === 0 ? 600 : 400 })
  })
}

/** Title: the picture fills the right half and fades into the gunmetal; at the left a nut and the kicker, the name very large in condensed capitals measured by a dimension line, its line, and a title block at the foot. With no picture a bolted flange is drawn instead. */
function coverTitle(c: Ctx, s: Cover) {
  sheet(c)
  const ps = parts(s.subtitle)
  const kicker = ps.length >= 2 && ps[0]!.length <= 44 ? ps[0]! : ''
  const rest = kicker ? ps.slice(1) : ps
  const line = rest[0] ?? ''
  const foot = rest.slice(1, 4)
  const px = Math.round(c.W * 0.52)
  const g = c.bodyBg.slice(0, 7)
  if (!slidePicture(c, px, 38, c.W - px - 38, c.H - 76, { overlay: { from: `${g}FF`, to: `${g}10`, angle: 90, opacity: 1 } })) flange(c, Math.round(c.W * 0.76), Math.round(c.H * 0.5), 300)
  else brackets(c, px + 60, 100, c.W - px - 200, c.H - 200)
  const x = c.M + 10, w = px - x - 40
  let y = c.M + 20
  if (kicker) { nut(c, x + 16, y + 17, 16, copper(c)); caps(c, kicker, x + 50, y, w - 50, 34, { size: 20, valign: 'middle' }) }
  y += 80
  const footH = foot.length ? 120 : 0
  const lineH = line ? Math.min(140, tn(c, 'subtitle', [para(line)], w, 26) + 12) : 0
  const tps = [para(s.title)]
  const th = Math.round(Math.min(c.bottom - footH - 40 - (lineH ? lineH + 70 : 40) - y, Math.max(140, tn(c, 'title', tps, w, 112) * 1.04 + 8)))
  text(c, 'title', tps, x, y, w, th, 112, { weight: 600, tracking: 1, lineHeight: 1.02, valign: 'bottom', min: 52, color: ink(c), uppercase: true })
  dim(c, x, y + th + 28, Math.round(w * 0.8))
  if (line) text(c, 'subtitle', [para(line)], x, y + th + 64, w, lineH, 26, { min: 20, animate: false, color: quiet(c), weight: 400, uppercase: false })
  if (foot.length) titleBlock(c, foot, x, c.bottom - footH + 10, w, footH - 10)
}

/** Section: a big bolted flange at the left, the section's name in condensed capitals at the right over a dimension line, its line under it. */
function coverSection(c: Ctx, s: Cover) {
  sheet(c)
  flange(c, Math.round(c.W * 0.24), Math.round(c.H / 2), 270)
  const x = Math.round(c.W * 0.48), w = c.W - c.M - x
  const ps = [para(s.title)]
  const th = Math.round(Math.min(380, Math.max(120, tn(c, 'title', ps, w, 92) * 1.04 + 6)))
  const sh = s.subtitle ? Math.min(160, tn(c, 'subtitle', [para(s.subtitle)], w, 26) + 12) : 0
  const ty = Math.round((c.H - th - 60 - sh) / 2)
  text(c, 'title', ps, x, ty, w, th, 92, { weight: 600, tracking: 1, lineHeight: 1.04, valign: 'bottom', min: 44, color: ink(c), uppercase: true })
  dim(c, x, ty + th + 30, Math.round(w * 0.7))
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], x, ty + th + 60, w, sh, 26, { min: 20, animate: false, color: quiet(c), weight: 400, uppercase: false })
}

/** Closing: the picture at the left fading into the gunmetal (a flange without one); the closing words large at the right, the contacts as the rows of a drawing title block. */
function coverClosing(c: Ctx, s: Cover) {
  sheet(c)
  const pw = Math.round(c.W * 0.38)
  const g = c.bodyBg.slice(0, 7)
  if (!slidePicture(c, 38, 38, pw, c.H - 76, { overlay: { from: `${g}10`, to: `${g}FF`, angle: 90, opacity: 1 } })) flange(c, Math.round(38 + pw / 2), Math.round(c.H / 2), 240)
  const x = 38 + pw + 90, w = c.W - c.M - x
  const ps = parts(s.subtitle).slice(0, 4)
  const rowH = 74
  const fh = ps.length * rowH
  const ty = c.M + 20
  nut(c, x + 16, ty + 16, 16, copper(c))
  const room = c.bottom - (fh ? fh + 70 : 0) - ty - 60
  text(c, 'title', [para(s.title)], x, ty + 50, w, room, 120, { weight: 600, tracking: 1, lineHeight: 1.02, valign: 'middle', min: 48, color: ink(c), uppercase: true })
  if (!ps.length) return
  const y0 = c.bottom - fh
  dim(c, x, y0 - 36, Math.round(w * 0.6))
  shape(c, 'none', x, y0, w, fh, { stroke: lineC(c), strokeWidth: 2, decorative: true })
  ps.forEach((p, i) => {
    const y = y0 + i * rowH
    if (i) shape(c, lineC(c), x, y, w, 2, { decorative: true })
    const m = labelled(p)
    if (m) {
      shape(c, lineC(c), x + 220, y, 2, rowH, { decorative: true })
      caps(c, m.label, x + 22, y, 186, rowH, { valign: 'middle', size: 16 })
      body(c, [para(m.value)], x + 244, y, w - 264, rowH, { size: 22, color: ink(c), valign: 'middle', min: 15 })
    } else body(c, [para(p)], x + 22, y, w - 44, rowH, { size: 22, color: ink(c), valign: 'middle', min: 15 })
  })
}

function coverCpf(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The contents as a parts schedule: one row per item, a copper hex badge with its number, the name in capitals and its note, ruled like a drawing's parts list; two columns past five. */
function agendaCpf(c: Ctx, s: C<'agenda'>) {
  sheet(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.7) + 30
  const n = s.items.length
  const cols = n > 5 ? 2 : 1
  const per = Math.ceil(n / cols)
  const gx = 70
  const cw = (inner(c) - gx * (cols - 1)) / cols
  const rh = Math.min(cols === 1 ? 134 : 168, (c.bottom - y0) / per)
  s.items.forEach((it, i) => {
    const col = Math.floor(i / per), row = i % per
    const x = c.M + col * (cw + gx), y = y0 + row * rh
    hair(c, x, y, cw)
    badge(c, x + 38, y + rh / 2, 34, i === n - 1 ? copper(c) : mix(c.bodyBg, pal(c).primary, 0.3), n2(i))
    pair(c, it.label, it.detail, x + 100, y + 10, cw - 100, rh - 18, { hs: cols === 1 ? 30 : 26, ds: 20 })
  })
  hair(c, c.M, y0 + per * rh, cols === 1 ? inner(c) : inner(c))
}

/** The picture at the right inside copper corner brackets, measured by dimension lines along its foot and its side; the heading and the points at the left after copper nuts. */
function splitCpf(c: Ctx, s: C<'split-image-text'>) {
  sheet(c)
  const pw = Math.round(c.W * 0.4), px = c.W - c.M - pw - 40, py = c.M + 20, ph = c.H - 2 * c.M - 90
  splitPicture(c, s, px, py, pw, ph, { radius: 4 })
  brackets(c, px, py, pw, ph)
  dim(c, px, py + ph + 52, pw, lineC(c))
  dimV(c, px + pw + 50, py, ph)
  const x = c.M, w = px - 110 - x
  const y0 = head(c, s.title, x, c.M + 10, w) + 30
  nutList(c, s.bullets, x, y0, w, c.bottom - y0, { size: 24, gap: 26 })
}

/** The ideas on machined plates side by side, a hex badge with the number on each (the first in copper), the name in capitals, the line under it; the intro beside the heading. */
function pillarsCpf(c: Ctx, s: C<'pillars'>) {
  sheet(c)
  const tw = inner(c) * (s.intro ? 0.5 : 0.72)
  const y1 = head(c, s.title, c.M, c.M, tw)
  if (s.intro) body(c, [para(s.intro)], c.M + inner(c) * 0.56, c.M + 60, inner(c) * 0.44, 190, { size: 21, min: 16 })
  const top = Math.max(y1 + 40, c.M + 300)
  const n = s.pillars.length
  const gx = 30
  const cw = (inner(c) - gx * (n - 1)) / n
  const pad = 44
  const hh = Math.min(120, Math.max(...s.pillars.map((p) => tn(c, 'heading', [para(p.heading)], cw - 2 * pad, 28))) + 8)
  const dh = Math.max(...s.pillars.map((p) => tn(c, 'body', [para(p.detail)], cw - 2 * pad, 23))) + 12
  const h = Math.min(c.bottom - top, Math.max(440, 140 + hh + 16 + dh + pad))
  const y = top + Math.round((c.bottom - top - h) * 0.4)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gx)
    plate(c, x, y, cw, h)
    badge(c, x + pad + 34, y + 76, 34, i === 0 ? copper(c) : mix(c.bodyBg, pal(c).primary, 0.32), n2(i))
    sub(c, p.heading, x + pad, y + 130, cw - 2 * pad, hh, { size: 28, ...(i === 0 ? { color: copperInk(c, plateFill(c), 3) } : {}) })
    body(c, [para(p.detail)], x + pad, y + 130 + hh + 16, cw - 2 * pad, h - (130 + hh + 16) - pad + 8, { size: 23 })
  })
}

/** Four plates in a two-by-two grid; the axes, when named, as dimension lines along the grid's left side and foot with their names in copper capitals. */
function matrixCpf(c: Ctx, s: C<'matrix'>) {
  sheet(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.74) + 10
  const ax = s.yLabel ? 70 : 0, ay = s.xLabel ? 70 : 0
  const gx = 28, gy = 28
  const x0 = c.M + ax
  const cw = (c.W - c.M - x0 - gx) / 2
  const ch = (c.bottom - ay - y0 - gy) / 2
  if (s.yLabel) {
    dimV(c, c.M + 20, y0, 2 * ch + gy)
    caps(c, s.yLabel, c.M - 40, y0 - 44, 360, 34, { size: 16 })
  }
  if (s.xLabel) {
    dim(c, x0, c.bottom - 30, 2 * cw + gx, lineC(c))
    caps(c, s.xLabel, x0 + cw + gx / 2 - 200, c.bottom - 22, 400, 24, { size: 16, align: 'center' })
  }
  const pad = 40
  s.quadrants.forEach((q, i) => {
    const x = x0 + (i % 2) * (cw + gx), y = y0 + Math.floor(i / 2) * (ch + gy)
    plate(c, x, y, cw, ch, { screws: false })
    nut(c, x + pad + 12, y + pad + 16, 13, i === 0 ? copper(c) : lineC(c))
    const hh = Math.min(70, tn(c, 'heading', [para(q.heading)], cw - 2 * pad - 40, 26) + 6)
    sub(c, q.heading, x + pad + 40, y + pad - 4, cw - 2 * pad - 40, hh, { size: 26 })
    body(c, q.bullets.map((b) => para(b, q.bullets.length > 1 ? 'bullet' : undefined)), x + pad, y + pad + hh + 8, cw - 2 * pad, ch - (pad + hh + 8) - 24, { size: 21, color: ink(c), byParagraph: true, min: 14 })
  })
}

/** The chart at the left in steel tones with one copper mark (the biggest slice, the latest bar); at the right a plate with the key figure in copper over a measuring scale and the takeaway. */
function chartCpf(c: Ctx, s: C<'chart'>) {
  sheet(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.8) + 20
  const cw = Math.round(inner(c) * 0.6)
  const v = s.series[0]?.values ?? []
  const shade = (t: number) => mix(c.bodyBg, pal(c).primary, t)
  let colors: string[]
  if (isPie(s)) { const big = v.indexOf(Math.max(...v)); let k = 0; colors = s.labels.map((_, i) => (i === big ? copper(c) : shade([0.85, 0.62, 0.45, 0.32, 0.72, 0.52][k++ % 6]!))) }
  else if (s.chartType === 'bar' && s.series.length === 1) colors = [shade(0.6), copper(c)]
  else colors = s.series.map((_, i) => (i === 0 ? copper(c) : shade([0.85, 0.55, 0.35][(i - 1) % 3]!)))
  nativeChart(c, s, c.M, y0, cw, c.bottom - y0, colors, { highlightLast: true })
  const px = c.M + cw + 60, pw = c.W - c.M - px, py = y0 + 10
  const ph = c.bottom - py
  plate(c, px, py, pw, ph)
  const pad = 52, ix = px + pad, iw = pw - 2 * pad
  let y = py + pad + 10
  const kf = keyFigure(s)
  if (kf) {
    caps(c, kf.label, ix, y, iw, 32, { color: quiet(c) })
    text(c, 'metric', [para(reading(s, kf.value))], ix, y + 36, iw, 120, oneLine(reading(s, kf.value), iw, 96), { weight: 600, valign: 'middle', min: 40, color: copperInk(c, plateFill(c), 3) })
    y += 36 + 120 + 18
    for (let t = 0; t <= 20; t++) shape(c, lineC(c), ix + Math.round((iw * t) / 20), y, 2, t % 5 ? 12 : 24, { decorative: true })
    shape(c, lineC(c), ix, y, iw, 2, { decorative: true })
    y += 50
  }
  body(c, [para(s.takeaway)], ix, y, iw, py + ph - pad - y, { size: 22, color: ink(c), min: 16 })
}

/** The figures as instrument readouts: a plate each, the figure large (the first in copper), the name in capitals, the note under it, a vernier scale along the plate's foot. */
function metricsCpf(c: Ctx, s: C<'metrics'>) {
  sheet(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.72) + 40
  const n = s.metrics.length
  const gx = 28
  const cw = (inner(c) - gx * (n - 1)) / n
  const pad = 44
  const lh = Math.min(100, Math.max(...s.metrics.map((m) => tn(c, 'heading', [para(m.label)], cw - 2 * pad, 26))) + 8)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(200, Math.max(...s.metrics.map((m) => (m.detail ? tn(c, 'caption', [para(m.detail)], cw - 2 * pad, 20) : 0))) + 8) : 0
  const h = Math.min(c.bottom - y0, Math.max(460, pad + 140 + 24 + lh + (dh ? 10 + dh : 0) + 90))
  const top = y0 + Math.round((c.bottom - y0 - h) * 0.4)
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + gx)
    plate(c, x, top, cw, h)
    text(c, 'metric', [para(m.value)], x + pad, top + pad + 16, cw - 2 * pad, 140, oneLine(m.value, cw - 2 * pad, 96), { weight: 600, valign: 'middle', min: 40, color: i === 0 ? copperInk(c, plateFill(c), 3) : ink(c) })
    const ly = top + pad + 180
    sub(c, m.label, x + pad, ly, cw - 2 * pad, lh, { size: 26 })
    if (m.detail) note(c, m.detail, x + pad, ly + lh + 10, cw - 2 * pad, Math.max(40, top + h - 80 - (ly + lh + 10)))
    const sy = top + h - 52, sw = cw - 2 * pad
    shape(c, lineC(c), x + pad, sy, sw, 2, { decorative: true })
    for (let t = 0; t <= 16; t++) shape(c, t === 0 || i === 0 && t <= 10 ? copper(c) : lineC(c), x + pad + Math.round((sw * t) / 16), sy - (t % 4 ? 10 : 20), 2, t % 4 ? 10 : 20, { decorative: true })
  })
}

/** The journey along a measuring scale: one long ruler with minor ticks, a copper nut at each step (the last larger), the step's name large above the scale and its note below. */
function timelineCpf(c: Ctx, s: C<'timeline'>) {
  sheet(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.72)
  const n = s.steps.length
  const gx = 30
  const cw = (inner(c) - gx * (n - 1)) / n
  const lh = Math.min(120, Math.max(...s.steps.map((st) => tn(c, 'heading', [para(st.label)], cw - 10, 34))) + 8)
  const dh = Math.max(...s.steps.map((st) => tn(c, 'body', [para(st.detail)], cw - 10, 22))) + 10
  const block = lh + 40 + 60 + dh
  const top = y0 + 20 + Math.round(Math.max(0, (c.bottom - y0 - 20 - block) * 0.45))
  const railY = top + lh + 40
  shape(c, lineC(c), c.M, railY - 2, inner(c), 4, { decorative: true, animate: 'accent' })
  for (let t = 0; t <= 64; t++) { const x = c.M + Math.round((inner(c) * t) / 64); shape(c, faint(c), x - 1, railY - (t % 4 ? 12 : 22), 2, t % 4 ? 12 : 22, { decorative: true }) }
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gx)
    const last = i === n - 1
    sub(c, st.label, x, top, cw - 10, lh, { size: 34, valign: 'bottom', color: last ? copperInk(c, c.bodyBg, 3) : ink(c) })
    nut(c, x + 22, railY, last ? 22 : 16, last ? copper(c) : steel(c))
    body(c, [para(st.detail)], x, railY + 50, cw - 10, Math.min(dh, c.bottom - railY - 50), { size: 22, min: 15 })
  })
}

/** The steps as plates hung under one drive shaft: a thick steel shaft with a copper arrowhead, a hex badge with the number where each plate meets it, the name and note on the plate. */
function processCpf(c: Ctx, s: C<'process'>) {
  sheet(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.72) + 50
  const n = s.steps.length
  const gx = 32
  const cw = (inner(c) - gx * (n - 1)) / n
  const pad = 36
  const lh = Math.min(110, Math.max(...s.steps.map((st) => tn(c, 'heading', [para(st.label)], cw - 2 * pad, 26))) + 8)
  const dh = Math.max(...s.steps.map((st) => tn(c, 'body', [para(st.detail)], cw - 2 * pad, 22))) + 12
  const h = Math.min(c.bottom - y0 - 60, Math.max(380, 70 + lh + 12 + dh + pad))
  const sy = y0 + Math.round(Math.max(0, (c.bottom - y0 - 60 - h) * 0.4)) + 20
  shape(c, mix(c.bodyBg, pal(c).primary, 0.35), c.M, sy - 8, inner(c) - 30, 16, { radius: 8, decorative: true })
  shape(c, copper(c), c.W - c.M - 40, sy - 20, 40, 40, { shape: 'polygon', points: [[0, 0], [1, 0.5], [0, 1]], decorative: true })
  const top = sy + 50
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gx)
    shape(c, lineC(c), x + cw / 2 - 2, sy, 4, 50, { decorative: true })
    plate(c, x, top, cw, h, { screws: false })
    badge(c, x + cw / 2, sy, 32, i === n - 1 ? copper(c) : mix(c.bodyBg, pal(c).primary, 0.55), n2(i))
    sub(c, st.label, x + pad, top + 40, cw - 2 * pad, lh, { size: 26 })
    body(c, [para(st.detail)], x + pad, top + 40 + lh + 12, cw - 2 * pad, h - (40 + lh + 12) - pad + 10, { size: 22 })
  })
}

/** The table as a specification sheet: a steel header band with copper capitals, quiet ruled rows, a total row's last figure on a copper plate. */
function tableCpf(c: Ctx, s: C<'table'>) {
  sheet(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.78) + 30
  const hf = mix(c.bodyBg, pal(c).primary, 0.18)
  const mk = (() => { const tot = s.rows.findIndex((r) => /^(total|overall|all|net)\b/i.test((r[0] ?? '').trim())); return tot >= 0 && s.header.length > 1 ? { row: tot, column: s.header.length - 1 } : null })()
  nativeTable(c, s, c.M, y0, inner(c), c.bottom - y0, { headerFill: hf, headerColor: copperInk(c, hf), altRowFill: mix(c.bodyBg, pal(c).primary, 0.06), textColor: ink(c), borderColor: faint(c), ...(mk ? { highlights: [{ ...mk, fill: mix(c.bodyBg, copper(c), 0.4) }] } : {}), lift: 0.2 })
}

/** The leaders on plates: the initials on a hex badge, the name in capitals, the role in copper, a line of background. */
function teamCpf(c: Ctx, s: C<'team'>) {
  sheet(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.72) + 30
  const n = s.people.length
  const cols = n <= 4 ? n : 3
  const rows = Math.ceil(n / cols)
  const gx = 28, gy = 28
  const cw = (inner(c) - gx * (cols - 1)) / cols
  const ch = Math.min(rows === 1 ? 500 : 400, (c.bottom - y0 - gy * (rows - 1)) / rows)
  const pad = 40
  const r = rows === 1 ? 56 : 42
  s.people.forEach((p, i) => {
    const col = i % cols, row = Math.floor(i / cols)
    const x = c.M + col * (cw + gx), y = y0 + row * (ch + gy) + (rows === 1 ? Math.round((c.bottom - y0 - ch) * 0.35) : 0)
    plate(c, x, y, cw, ch, { screws: false })
    badge(c, x + pad + r, y + pad + r * 0.87, r, i === 0 ? copper(c) : mix(c.bodyBg, pal(c).primary, 0.5), initialsOf(p.name))
    const ty = y + pad + Math.round(r * 1.74) + 22
    const nh = Math.min(80, tn(c, 'heading', [para(p.name)], cw - 2 * pad, 26) + 6)
    sub(c, p.name, x + pad, ty, cw - 2 * pad, nh, { size: 26 })
    caps(c, p.role, x + pad, ty + nh + 4, cw - 2 * pad, 50, { size: 16 })
    if (p.bio) body(c, [para(p.bio)], x + pad, ty + nh + 60, cw - 2 * pad, y + ch - pad - (ty + nh + 60) + 12, { size: 21, min: 14 })
  })
}

/** One figure very large in condensed capitals with a copper dimension line measuring it from above, what it is under it, the context as rows after nuts; the picture at the right in corner brackets. */
function bigNumberCpf(c: Ctx, s: C<'big-number'>) {
  sheet(c)
  const pw = c.photo ? Math.round(c.W * 0.3) : 0
  const x = c.M, w = c.W - c.M - x - (pw ? pw + 110 : 0)
  if (pw) {
    const px = c.W - c.M - pw - 20, py = c.M + 30, ph = c.H - 2 * c.M - 60
    slidePicture(c, px, py, pw, ph)
    brackets(c, px, py, pw, ph)
  }
  const y0 = s.title ? head(c, s.title, x, c.M, w, { size: 52 }) + 20 : c.M + 30
  const n = s.context.length
  const rowH = 74
  const ctxH = n * rowH
  const labelH = Math.min(110, tn(c, 'body', [para(s.label)], w, 26) + 12)
  const vh = Math.max(170, Math.min(260, c.bottom - y0 - 60 - labelH - (n ? ctxH + 30 : 0)))
  const vw = Math.min(w, Math.round(Math.max(200, s.value.length * 230 * 0.55)))
  dim(c, x, y0 + 30, vw)
  text(c, 'metric', [para(s.value)], x, y0 + 50, w, vh, 230, { weight: 600, valign: 'middle', min: 80, color: copperInk(c, c.bodyBg, 3), lineHeight: 1 })
  body(c, [para(s.label)], x, y0 + 60 + vh, w, labelH, { size: 26, color: ink(c), min: 18 })
  if (!n) return
  const top = c.bottom - ctxH
  s.context.forEach((t, i) => {
    const y = top + i * rowH
    hair(c, x, y, w)
    nut(c, x + 12, y + rowH / 2 + 1, 11, i === 0 ? copper(c) : lineC(c))
    body(c, [para(t)], x + 44, y + 4, w - 44, rowH - 6, { size: 21, color: ink(c), valign: 'middle', min: 15 })
  })
}

/** The words large under two slanted copper bars (the quote marks, drawn), the speaker over a short dimension line; the picture at the left fading into the gunmetal. */
function quoteCpf(c: Ctx, s: C<'quote'>) {
  keepGround(c)
  sheet(c)
  const pw = c.photo ? Math.round(c.W * 0.36) : 0
  const g = c.bodyBg.slice(0, 7)
  if (pw) slidePicture(c, 38, 38, pw, c.H - 76, { overlay: { from: `${g}10`, to: `${g}FF`, angle: 90, opacity: 1 } })
  const x = pw ? 38 + pw + 90 : c.M + inner(c) * 0.08, w = c.W - c.M - x - (pw ? 0 : inner(c) * 0.08)
  for (const k of [0, 1]) shape(c, copper(c), x + k * 46, c.M + 20, 30, 70, { shape: 'polygon', points: [[0.45, 0], [1, 0], [0.55, 1], [0, 1]], decorative: true })
  const ah = s.attribution ? 120 : 0
  text(c, 'title', [para(s.quote)], x, c.M + 130, w, c.bottom - c.M - 130 - ah - 20, 52, { weight: 400, lineHeight: 1.2, valign: 'middle', min: 28, color: ink(c), uppercase: false, tracking: 0 })
  if (!s.attribution) return
  const y = c.bottom - ah
  dim(c, x, y + 10, 160)
  const sp = speaker(s.attribution)
  sub(c, sp.name, x, y + 34, w, 44, { size: 28 })
  if (sp.rest) caps(c, sp.rest, x, y + 82, w, 36, { size: 16 })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'cpf-schedule': { draw: agendaCpf, fits: wide } },
    'split-image-text': { 'cpf-bay': { draw: splitCpf, fits: wide } },
    pillars: { 'cpf-plates': { draw: pillarsCpf, fits: wide } },
    matrix: { 'cpf-quadrants': { draw: matrixCpf, fits: wide } },
    chart: { 'cpf-gauge': { draw: chartCpf, fits: wide } },
    metrics: { 'cpf-readouts': { draw: metricsCpf, fits: wide } },
    timeline: { 'cpf-scale': { draw: timelineCpf, fits: wide } },
    process: { 'cpf-shaft': { draw: processCpf, fits: wide } },
    table: { 'cpf-spec': { draw: tableCpf, fits: wide } },
    team: { 'cpf-crew': { draw: teamCpf, fits: wide } },
    'big-number': { 'cpf-tolerance': { draw: bigNumberCpf, own: true, fits: wide } },
    quote: { 'cpf-quote': { draw: quoteCpf, own: true, fits: wide } },
  },
  covers: { 'cpf-cover': { draw: coverCpf, fits: wide } },
}
