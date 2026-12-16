import type { SlideContent } from '@prompttoppt/validation'
import { chartEl, contentImage, contrastRatio, fmt, inner, mix, n2, num, onBg, pal, para, picture, shape, text, textNeed, withUnit, type Ctx, type Cover, type R5Set } from './kit'
import { fitTable } from '../table-fit'
import { hexToHsl, hslToHex, isDark, readableOn } from '../../color'

/**
 * Round 9, Sales (2026-12-16): the compositions of one template, none shared with any other (docs/TEMPLATE_REDESIGN_PLAN.md "Round 4" to "Round 7").
 *  · MONTHLY PULSE (light)  mpl-*  a monthly sales report as a dashboard: a corporate-blue gradient band across the top of every slide with a faint rising line in it, a white bold
 *    heading on the band, and crisp white cards with soft shadows sitting on the band's lower edge; figures in the cards carry green delta chips and small sparklines.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Pt = [number, number]
const wide = (c: Ctx) => c.W >= c.H * 1.6
const W = { fits: wide }
const ink = (c: Ctx) => pal(c).textPrimary
const isDarkBg = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
/** the white of the cards (a raised face on a dark slide) */
const face = (c: Ctx) => (isDarkBg(c) ? mix(c.bodyBg, '#FFFFFF', 0.09) : '#FFFFFF')
/** the quiet grey of labels and supporting lines on a card */
const quiet = (c: Ctx, on: string) => readableOn(on, [mix(ink(c), on, 0.36), mix(ink(c), on, 0.2), ink(c)], 4.6)
/** the same colour made darker (on a light ground) or lighter (on a dark one) until it reads at `need` */
function toward(fg: string, bg: string, need: number): string {
  const [h, s, l0] = hexToHsl(fg)
  let l = l0
  const d = isDark(bg) ? 0.02 : -0.02
  for (let i = 0; i < 50 && contrastRatio(hslToHex(h, s, l), bg) < need; i++) l = Math.max(0, Math.min(1, l + d))
  return hslToHex(h, s, l)
}

/** The band's two blues: a deep one (where it starts) and a brighter one (where it ends), both deep enough for white words. */
function bandCols(c: Ctx) {
  const [h, s] = hexToHsl(pal(c).primary)
  const sat = s < 0.12 ? s : Math.max(0.62, s)
  const s2 = s < 0.12 ? s : Math.min(1, sat + 0.2)
  let l1 = 0.5
  while (l1 > 0.08 && contrastRatio('#FFFFFF', hslToHex(h + 3, sat, l1)) < 6.4) l1 -= 0.01
  let l2 = 0.64
  while (l2 > 0.08 && contrastRatio('#FFFFFF', hslToHex(h - 7, s2, l2)) < 4.8) l2 -= 0.01
  return { from: hslToHex(h + 3, sat, l1), to: hslToHex(h - 7, s2, l2) }
}
const bandStops = (c: Ctx) => { const b = bandCols(c); return [b.from, mix(b.from, b.to, 0.5), b.to] }
/** the words on the band (white on these blues) */
const onBand = (c: Ctx) => onBg(c, bandStops(c))
/** the blue that reads on a card (bars, sparklines, numbers) */
const blue = (c: Ctx) => toward(pal(c).primary, face(c), 3.2)
/** the signal green as a mark on a card */
const green = (c: Ctx) => toward(pal(c).accent, face(c), 2.4)
/** the mint of small marks on the band */
const mint = (c: Ctx) => mix(pal(c).accent, '#FFFFFF', 0.5)

// ── drawing helpers ────────────────────────────────────────────────────────────

/** a straight stroke between two points (a rotated rectangle with round ends) */
function seg(c: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, th: number, opacity = 1) {
  const len = Math.hypot(x2 - x1, y2 - y1)
  shape(c, color, (x1 + x2) / 2 - len / 2, (y1 + y2) / 2 - th / 2, len, th, { rotation: (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI, radius: th / 2, opacity, decorative: true })
}
const disc = (c: Ctx, cx: number, cy: number, r: number, fill: string) => shape(c, fill, cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', decorative: true })
/** a polyline through points given as fractions of a box */
function polyline(c: Ctx, pts: Pt[], x: number, y: number, w: number, h: number, color: string, th: number, opacity = 1) {
  pts.slice(0, -1).forEach((p, i) => seg(c, x + p[0] * w, y + p[1] * h, x + pts[i + 1]![0] * w, y + pts[i + 1]![1] * h, color, th, opacity))
}

/** the faint rising line of the band (a month that climbs) */
const RISE: Pt[] = [[0, 0.84], [0.14, 0.76], [0.26, 0.8], [0.42, 0.58], [0.55, 0.64], [0.7, 0.38], [0.8, 0.44], [1, 0.16]]
/** The signature band: a blue gradient, deep at the left and brighter at the right, with the faint rising line across it. Decoration: locked, behind everything. */
function band(c: Ctx, x: number, y: number, w: number, h: number, o: { radius?: number; line?: boolean } = {}) {
  const b = bandCols(c)
  shape(c, b.from, x, y, w, h, { gradient: { from: b.from, to: b.to, angle: 110 }, radius: o.radius ?? 0, decorative: true })
  if (o.line !== false) polyline(c, RISE, x + w * 0.02, y + h * 0.12, w * 0.98, h * 0.7, mix(b.to, '#FFFFFF', 0.32), 4, 0.8)
}

/** A crisp card: a soft shadow (three faint layers) under a white face with a hairline edge. Returns the face colour. */
function card(c: Ctx, x: number, y: number, w: number, h: number, o: { r?: number; animate?: boolean } = {}): string {
  const r = o.r ?? 24
  const sh = isDarkBg(c) ? '#000000' : mix(ink(c), '#000000', 0.25)
  ;([[22, 18, 0.035], [11, 10, 0.05], [3, 4, 0.06]] as const).forEach(([sp, dy, op]) => shape(c, sh, x - sp, y - sp + dy, w + 2 * sp, h + 2 * sp, { radius: r + sp, opacity: op, decorative: true }))
  const f = face(c)
  shape(c, f, x, y, w, h, { radius: r, stroke: mix(ink(c), f, 0.9), strokeWidth: 1, animate: o.animate === false ? false : 'card' })
  return f
}

/** A delta read from the start of a line ("+18% on October", "−6 days"): the figure for the chip and what is left of the line. */
const DELTA = /^\s*([+\-−–]\s?[₹$€£]?\d[\d.,]*\s?(?:%|pts?|points?|x|days?|Cr|L|K|M|bn)?)(?=\s|$|[·,;:])\s*[·,;:]?\s*/i
function deltaOf(t?: string): { chip?: string; up?: boolean; rest: string } {
  if (!t) return { rest: '' }
  const m = t.match(DELTA)
  if (!m) return { rest: t }
  const chip = m[1]!.replace(/\s+/g, ' ').trim()
  return { chip, up: chip.startsWith('+'), rest: t.slice(m[0].length).trim() }
}

type Tone = 'up' | 'down' | 'info'
/** a rounded chip with a small arrow: green for a rise, blue for anything else (a fall is not always bad news: a shorter sales cycle is good). Returns its width. */
function chip(c: Ctx, t: string, x: number, y: number, tone: Tone, o: { align?: 'left' | 'right'; on?: string } = {}): number {
  const on = o.on ?? face(c)
  const col = tone === 'up' ? pal(c).accent : pal(c).primary
  // the tint, pushed further toward the card until the chip's colour (or failing that white / near-black) reads on it at 4.6:1
  let share = isDark(on) ? 0.72 : 0.86, fill = mix(col, on, share), fg = toward(col, fill, 4.6)
  for (let i = 0; i < 12 && contrastRatio(fg, fill) < 4.6; i++) {
    const alt = readableOn(fill, [fg, '#FFFFFF', '#0B0F1A'], 4.6)
    if (contrastRatio(alt, fill) >= 4.6) { fg = alt; break }
    share = Math.min(1, share + 0.04); fill = mix(col, on, share); fg = toward(col, fill, 4.6)
  }
  const size = 22, h = 40, arrow = tone === 'info' ? 0 : 20
  const w = Math.round(t.length * size * 0.6 + 36 + arrow)
  const cx = o.align === 'right' ? x - w : x
  shape(c, fill, cx, y, w, h, { radius: h / 2, animate: false })
  if (arrow) shape(c, fg, cx + 16, y + 13, 14, 13, { shape: 'polygon', points: tone === 'up' ? [[0.5, 0], [1, 1], [0, 1]] : [[0, 0], [1, 0], [0.5, 1]], decorative: true })
  text(c, 'caption', [para(t)], cx + 14 + arrow, y, w - 22 - arrow, h, 18, { color: fg, weight: 700, valign: 'middle', align: 'center', min: 16, animate: false })
  return w
}

/** a small sparkline with a faint area under it, rising, falling or level */
const UP: Pt[] = [[0, 0.82], [0.17, 0.66], [0.33, 0.72], [0.5, 0.46], [0.66, 0.54], [0.83, 0.3], [1, 0.12]]
function spark(c: Ctx, x: number, y: number, w: number, h: number, dir: 1 | -1 | 0, color: string, area?: string) {
  const pts: Pt[] = dir > 0 ? UP : dir < 0 ? UP.map(([px, py]) => [px, 1 - py] as Pt) : UP.map(([px], i) => [px, 0.5 + (i % 2 ? -0.14 : 0.14)] as Pt)
  if (area) shape(c, area, x, y, w, h, { shape: 'polygon', points: [...pts, [1, 1], [0, 1]], decorative: true })
  polyline(c, pts, x, y, w, h, color, 4)
  const e = pts[pts.length - 1]!
  disc(c, x + e[0] * w, y + e[1] * h, 8, color)
}

/** the heading of a content slide: a short mint mark and the title in white bold on the band. Returns the y under the title. */
function bandTitle(c: Ctx, title: string, x: number, w: number, o: { size?: number; maxH?: number } = {}): number {
  const size = o.size ?? 56
  const h = Math.round(Math.min(o.maxH ?? 150, Math.max(size * 1.25, textNeed(c, 'title', [para(title)], w, size) + 6)))
  shape(c, mint(c), x, c.M - 34, 56, 8, { radius: 4, animate: 'accent' })
  text(c, 'title', [para(title)], x, c.M - 6, w, h, size, { color: onBand(c), weight: 800, valign: 'top', min: 34, lineHeight: 1.1 })
  return c.M - 6 + h
}
const need = (c: Ctx, role: 'body' | 'caption' | 'heading' | 'title', t: string, w: number, size: number) => textNeed(c, role, [para(t)], w, size)
/** the parts of a subtitle written with separators ("Board review · March 2027") */
const parts = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)

// ═══════════════════════════ COVER ═══════════════════════════

/** without a picture: a white tile of the dashboard (columns that rise, a line over them) where the photo would be */
function dashTile(c: Ctx, x: number, y: number, w: number, h: number) {
  const f = card(c, x, y, w, h, { r: 28 })
  const n = 7, g = 22, bx = x + 56, bw = w - 112, cw = (bw - g * (n - 1)) / n, base = y + h - 70
  const hs = [0.34, 0.46, 0.4, 0.58, 0.54, 0.74, 0.92]
  hs.forEach((t, i) => shape(c, i === n - 1 ? green(c) : mix(blue(c), f, 0.25 + (n - 1 - i) * 0.08), bx + i * (cw + g), base - (h - 200) * t, cw, (h - 200) * t, { radius: 10, decorative: true }))
  spark(c, bx, y + 70, bw, (h - 200) * 0.5, 1, blue(c))
}

/** three small white tiles on the band's edge, each a different glance at the month (a rising line, rising columns, progress bars): the cover's figure cards, without invented figures */
function glanceTiles(c: Ctx, x: number, y: number, w: number, h: number) {
  const g = 28, tw = (w - 2 * g) / 3
  for (let i = 0; i < 3; i++) {
    const tx = x + i * (tw + g)
    const f = card(c, tx, y, tw, h, { r: 22 })
    const ix = tx + 30, iw = tw - 60, vy = y + 30, vh = h - 60
    if (i === 0) {
      const tint = mix(pal(c).accent, f, 0.86)
      shape(c, tint, ix, vy, 64, 34, { radius: 17, decorative: true })
      shape(c, toward(pal(c).accent, tint, 3), ix + 25, vy + 10, 14, 13, { shape: 'polygon', points: [[0.5, 0], [1, 1], [0, 1]], decorative: true })
      spark(c, ix, vy + 54, iw - 10, vh - 60, 1, blue(c), mix(blue(c), f, 0.9))
    } else if (i === 1) {
      const n = 6, bg = 14, bw = (iw - bg * (n - 1)) / n
      ;[0.36, 0.5, 0.44, 0.66, 0.78, 1].forEach((t, j) => shape(c, j === n - 1 ? green(c) : mix(blue(c), f, 0.55 - j * 0.07), ix + j * (bw + bg), vy + vh - vh * t, bw, vh * t, { radius: 6, decorative: true }))
    } else {
      const rg = (vh - 3 * 16) / 2
      ;[0.86, 0.64, 0.42].forEach((t, j) => {
        const by = vy + 6 + j * (16 + rg)
        shape(c, mix(blue(c), f, 0.88), ix, by, iw, 16, { radius: 8, decorative: true })
        shape(c, j === 0 ? green(c) : blue(c), ix, by, iw * t, 16, { radius: 8, decorative: true })
        disc(c, ix + iw * t, by + 8, 11, j === 0 ? green(c) : blue(c))
      })
    }
  }
}

/**
 * Title: the blue band over the top 60% with its rising line; a mint dot and the report's kicker, the title huge in white bold, its line under it; three white glance tiles on the
 * band's lower edge; the picture as a rounded card on the right overlapping the edge; the organisation at the foot. Section: the same band, no tiles, the subtitle under the band.
 * Closing: the closing words on the band, each contact line as a white card on its edge ("Email: …" gives the card a label).
 */
function coverMpl(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  const closing = kind === 'thank-you', section = kind === 'section-divider'
  const bandH = Math.round(c.H * (section ? 0.62 : 0.6))
  band(c, 0, 0, c.W, bandH)
  const pw = Math.round(c.W * 0.325), px = c.W - c.M - pw, py = c.M, phH = Math.round(c.H * 0.67)
  if (c.photo) {
    card(c, px, py, pw, phH, { r: 28, animate: false })
    picture(c, c.photo, px, py, pw, phH, { radius: 28 })
  } else dashTile(c, px, py, pw, phH)
  const fg = onBand(c)
  const tw = px - c.M - 90
  const ps = parts(s.subtitle)

  if (closing || section) {
    // the closing words (or the section's name) on the band, bottom-aligned to sit over its edge
    const top = c.M + 20, bottom = bandH - (closing && ps.length ? 120 : 70)
    shape(c, mint(c), c.M, top, 56, 8, { radius: 4, animate: 'accent' })
    text(c, 'title', [para(s.title)], c.M, top + 30, tw, bottom - top - 30, 112, { color: fg, weight: 800, valign: 'bottom', min: 48, lineHeight: 1.05 })
    if (section) {
      if (s.subtitle) text(c, 'body', [para(s.subtitle)], c.M, bandH + 56, tw, c.bottom - bandH - 56, 22, { color: quiet(c, c.bodyBg), min: 20 })
      return
    }
    const list = ps.slice(0, 3)
    if (!list.length) return
    const g = 28, n = list.length, ch = 170, cy = bandH - 70
    // each card as wide as its longest word line needs (an e-mail address stays on one line), shared out over the row
    const est = list.map((p) => { const m = p.match(/^([^:]{2,22}):\s+(.+)$/); return Math.max((m?.[2] ?? p).length * 13.4, m ? m[1]!.length * 12 : 0) + 64 })
    const avail = tw + 40 - g * (n - 1)
    const sum = est.reduce((x, y) => x + y, 0)
    const ws = est.map((e) => (sum <= avail ? e + (avail - sum) / n : (avail * e) / sum))
    let cx = c.M
    list.forEach((p, i) => {
      const cw = ws[i]!, x = cx
      cx += cw + g
      const f = card(c, x, cy, cw, ch, { r: 22 })
      const m = p.match(/^([^:]{2,22}):\s+(.+)$/)
      if (m) {
        text(c, 'caption', [para(m[1]!)], x + 30, cy + 26, cw - 60, 36, 18, { color: quiet(c, f), weight: 600, min: 16, animate: false })
        text(c, 'body', [para(m[2]!)], x + 30, cy + 66, cw - 60, ch - 88, 16, { color: ink(c), weight: 700, min: 18 })
      } else text(c, 'body', [para(p)], x + 30, cy + 22, cw - 60, ch - 44, 16, { color: ink(c), weight: 700, valign: 'middle', min: 18 })
    })
    return
  }

  // title: kicker (the short parts at the front), the title, a line, and the organisation (the last part) at the foot
  let k = 0
  while (k < Math.min(2, ps.length - 1) && ps[k]!.length <= 30) k++
  if (ps.length === 1 && ps[0]!.length <= 30) k = 1
  const kicker = ps.slice(0, k).join(' · ')
  const rest = ps.slice(k)
  const foot = rest.length >= 2 ? rest[rest.length - 1]! : ''
  const line = (foot ? rest.slice(0, -1) : rest).join(' · ')
  const tilesY = bandH - 40, tilesH = 230
  let y = c.M + 14
  if (kicker) {
    disc(c, c.M + 12, y + 20, 13, mix(pal(c).accent, bandCols(c).from, 0.35))
    disc(c, c.M + 12, y + 20, 8, mint(c))
    text(c, 'caption', [para(kicker)], c.M + 40, y, tw - 40, 40, 18, { color: fg, uppercase: true, tracking: 3, weight: 700, valign: 'middle', min: 16, animate: false })
    y += 64
  }
  const lineH = line ? Math.min(110, need(c, 'body', line, tw, 22) + 8) : 0
  const lineY = tilesY - 50 - lineH
  text(c, 'title', [para(s.title)], c.M, y, tw, lineY - 28 - y, 116, { color: fg, weight: 800, valign: 'bottom', min: 48, lineHeight: 1.04 })
  if (line) text(c, 'body', [para(line)], c.M, lineY, tw, lineH, 22, { color: fg, min: 20 })
  glanceTiles(c, c.M, tilesY, tw + 40, tilesH)
  if (foot) {
    const m = foot.match(/^(.{2,40}?)(,\s+|\s+[–—-]\s+)(.+)$/)
    const runs = m ? [{ text: m[1]!, bold: true }, { text: ` · ${m[3]!}`, color: quiet(c, c.bodyBg) }] : [{ text: foot, bold: true }]
    text(c, 'caption', [{ runs }], c.M, tilesY + tilesH + 34, tw + 40, c.bottom - (tilesY + tilesH + 34), 18, { color: ink(c), valign: 'top', min: 16, animate: false })
  }
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The agenda: a tall blue band on the left holding the heading; the items as white row cards on the right, a blue numbered disc on each, the detail beside or under the label. */
function agendaMpl(c: Ctx, s: C<'agenda'>) {
  const lw = Math.round(c.W * 0.33)
  band(c, 0, 0, lw, c.H)
  shape(c, mint(c), c.M, c.M + 20, 56, 8, { radius: 4, animate: 'accent' })
  text(c, 'title', [para(s.title)], c.M, c.M + 50, lw - c.M - 60, Math.round(c.H * 0.42), 84, { color: onBand(c), weight: 800, valign: 'top', min: 40, lineHeight: 1.05 })
  const n = s.items.length
  const x0 = lw + 72, w = c.W - c.M - x0
  const g = n > 6 ? 16 : 22
  const anyDetail = s.items.some((it) => it.detail)
  const stack = anyDetail && n <= 5
  const rh = Math.min(stack ? 150 : 116, (c.bottom - c.M - g * (n - 1)) / n)
  const y0 = c.M + Math.max(0, (c.bottom - c.M - (rh * n + g * (n - 1))) / 2)
  const b = bandCols(c)
  s.items.forEach((it, i) => {
    const y = y0 + i * (rh + g)
    const f = card(c, x0, y, w, rh, { r: 20 })
    const d = Math.min(58, rh - 28)
    shape(c, b.from, x0 + 26, y + (rh - d) / 2, d, d, { shape: 'ellipse', gradient: { from: b.from, to: b.to, angle: 110 }, animate: false })
    text(c, 'caption', [para(n2(i))], x0 + 26, y + (rh - d) / 2, d, d, 18, { color: onBand(c), weight: 700, align: 'center', valign: 'middle', min: 16, animate: false })
    const tx = x0 + 26 + d + 28, tw = x0 + w - 32 - tx
    if (it.detail && stack) {
      text(c, 'heading', [para(it.label)], tx, y + 14, tw, rh * 0.48 - 10, 24, { color: ink(c), valign: 'bottom', min: 20, animate: 'body' })
      text(c, 'body', [para(it.detail)], tx, y + rh * 0.48 + 6, tw, rh * 0.52 - 18, 16, { color: quiet(c, f), valign: 'top', min: 18, animate: false })
    } else if (it.detail) {
      const lw2 = Math.round(tw * 0.46)
      text(c, 'heading', [para(it.label)], tx, y + 8, lw2, rh - 16, 24, { color: ink(c), valign: 'middle', min: 20, animate: 'body' })
      text(c, 'body', [para(it.detail)], tx + lw2 + 28, y + 8, tw - lw2 - 28, rh - 16, 16, { color: quiet(c, f), valign: 'middle', min: 18, animate: false })
    } else text(c, 'heading', [para(it.label)], tx, y + 8, tw, rh - 16, 26, { color: ink(c), valign: 'middle', min: 20, animate: 'body' })
  })
}

/** The headline figures: the band over the top half, a white scorecard per figure hanging from it: the name, the figure large, a delta chip and a sparkline, the rest of the line under a hairline. */
function metricsMpl(c: Ctx, s: C<'metrics'>) {
  const n = s.metrics.length
  const g = 32, cw = (inner(c) - g * (n - 1)) / n
  const top = Math.round(c.H * 0.27)
  const pad = 36, iw = cw - 2 * pad
  const rows = s.metrics.map((m) => deltaOf(m.detail))
  const labelH = Math.min(96, Math.max(...s.metrics.map((m) => need(c, 'caption', m.label, iw, 18))) + 6)
  const restH = Math.max(0, ...rows.map((r) => (r.rest ? need(c, 'body', r.rest, iw, 16) : 0)))
  const body = pad + labelH + 8 + 112 + 24 + 40 + 22 + 84 + (restH ? 26 + Math.min(150, restH + 8) : 0) + pad
  const ch = Math.round(Math.min(c.bottom - top, Math.max(560, body)))
  const sparkH = 84 + Math.max(0, Math.min(120, ch - body))
  band(c, 0, 0, c.W, Math.round(top + ch * 0.5))
  bandTitle(c, s.title, c.M, inner(c) * 0.8, { maxH: top - c.M - 20 })
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + g)
    const f = card(c, x, top, cw, ch)
    const r = rows[i]!
    let y = top + pad
    text(c, 'caption', [para(m.label)], x + pad, y, iw, labelH, 18, { color: quiet(c, f), weight: 600, min: 16, animate: false })
    y += labelH + 8
    text(c, 'metric', [para(m.value)], x + pad, y, iw, 112, 84, { color: ink(c), valign: 'middle', min: 36 })
    y += 112 + 24
    if (r.chip) chip(c, r.chip, x + pad, y, r.up ? 'up' : 'down', { on: f })
    y += 40 + 22
    spark(c, x + pad, y, iw, sparkH, r.chip ? (r.up ? 1 : -1) : 0, blue(c), mix(blue(c), f, 0.9))
    y += sparkH
    if (r.rest) {
      shape(c, mix(ink(c), f, 0.88), x + pad, y + 12, iw, 2, { animate: false })
      text(c, 'body', [para(r.rest)], x + pad, y + 26, iw, top + ch - pad - (y + 26), 16, { color: quiet(c, f), min: 18, animate: false })
    }
  })
}

/** three readings from the chart's own figures (never invented): totals and target attainment for two series, the largest shares of a pie, else the latest figure and its change */
type Reading = { label: string; value: string; chip?: string; up?: boolean }
function readings(s: C<'chart'>): Reading[] {
  const v = s.series[0]?.values ?? []
  if (!v.length) return []
  const u = (x: number) => withUnit(fmt(x), s.unit)
  const L = (i: number) => s.labels[i] ?? ''
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
  if (isPie(s)) {
    const total = sum(v.map((x) => Math.max(0, x))) || 1
    return v.map((x, i) => ({ i, x })).sort((a, b) => b.x - a.x).slice(0, 2).map(({ i, x }) => ({ label: L(i), value: `${Math.round((Math.max(0, x) / total) * 100)}%` }))
  }
  const s0 = s.series[0]!, s1 = s.series[1]
  if (s1 && sum(s1.values) > 0) {
    const ratio = Math.round((sum(s0.values) / sum(s1.values)) * 100)
    const d = ratio - 100
    return [{ label: s0.name, value: u(sum(s0.values)) }, { label: `${s0.name} / ${s1.name}`, value: `${ratio}%`, chip: `${d >= 0 ? '+' : '−'}${Math.abs(d)}%`, up: d >= 0 }]
  }
  const last = Math.min(v.length, s.labels.length) - 1
  if (last >= 1 && v[0]! !== 0) {
    const ch = Math.round(((v[last]! - v[0]!) / Math.abs(v[0]!)) * 100)
    return [{ label: L(last), value: u(v[last]!), chip: `${ch >= 0 ? '+' : '−'}${Math.abs(ch)}%`, up: ch >= 0 }, { label: L(0), value: u(v[0]!) }]
  }
  const hi = v.indexOf(Math.max(...v)), lo = v.indexOf(Math.min(...v))
  return [{ label: L(hi), value: u(v[hi]!) }, { label: L(lo), value: u(v[lo]!) }]
}

/** The chart: the band with the heading; the chart on a large white card hanging from it; at the right two figure cards read from the chart (a chip for a change), the takeaway under them by a green bar. */
function chartMpl(c: Ctx, s: C<'chart'>) {
  const top = Math.round(c.H * 0.25)
  band(c, 0, 0, c.W, Math.round(c.H * 0.42))
  bandTitle(c, s.title, c.M, inner(c) * 0.8, { maxH: top - c.M - 16 })
  const cw = Math.round(inner(c) * 0.66), h = c.bottom - top
  const f = card(c, c.M, top, cw, h)
  const n = isPie(s) ? s.labels.length : s.series.length
  const b = bandCols(c)
  const cols = isPie(s)
    ? [blue(c), b.to, green(c), mix(blue(c), f, 0.55), mix(pal(c).accent, f, 0.45), mix(ink(c), f, 0.55)]
    : [blue(c), mix(blue(c), f, 0.68), green(c), mix(ink(c), f, 0.45)]
  chartEl(c, s, c.M + 36, top + 32, cw - 72, h - 64, { colors: Array.from({ length: n }, (_, i) => cols[i % cols.length]!), legend: n > 1 ? (isPie(s) ? 'right' : 'bottom') : 'none' })
  const x = c.M + cw + 32, w = c.W - c.M - x
  const rs = readings(s)
  const rh = 176, g = 24
  rs.forEach((r, i) => {
    const y = top + i * (rh + g)
    const rf = card(c, x, y, w, rh, { r: 22 })
    const chipW = r.chip ? Math.round(r.chip.length * 22 * 0.6 + 56) : 0
    text(c, 'caption', [para(r.label)], x + 30, y + 24, w - 60 - (chipW ? chipW + 12 : 0), 40, 18, { color: quiet(c, rf), weight: 600, valign: 'middle', min: 16, animate: false })
    if (r.chip) chip(c, r.chip, x + w - 28, y + 24, r.up ? 'up' : 'down', { align: 'right', on: rf })
    text(c, 'metric', [para(r.value)], x + 30, y + 72, w - 60, 84, 64, { color: ink(c), valign: 'middle', min: 32 })
  })
  const ty = top + rs.length * (rh + g) + 12
  if (c.bottom - ty < 80) return
  shape(c, green(c), x, ty + 6, 8, Math.min(120, c.bottom - ty - 12), { radius: 4, animate: 'accent' })
  text(c, 'body', [para(s.takeaway)], x + 30, ty, w - 30, c.bottom - ty, 20, { color: ink(c), weight: 600, min: 20 })
}

/** Pipeline by stage: one white card hanging from the band; a row per stage: its name, a bar as long as its figure against the first (the last one green), the detail under the bar, and the conversion from the stage before as a chip. */
function funnelMpl(c: Ctx, s: C<'funnel'>) {
  const top = Math.round(c.H * 0.25)
  band(c, 0, 0, c.W, Math.round(c.H * 0.4))
  bandTitle(c, s.title, c.M, inner(c) * 0.8, { maxH: top - c.M - 16 })
  const h = c.bottom - top
  const f = card(c, c.M, top, inner(c), h)
  const n = s.stages.length
  const vals = s.stages.map((st) => (st.value ? num(st.value) : NaN))
  const ok = vals.every((v) => Number.isFinite(v) && v >= 0) && vals[0]! > 0
  const fr = ok ? vals.map((v) => Math.max(0.06, Math.min(1, v / vals[0]!))) : s.stages.map((_, i) => 1 - (i * 0.7) / Math.max(1, n - 1))
  const pad = 44, lw = 400, convW = ok ? 170 : 0
  const bx = c.M + pad + lw + 36, bw = c.W - c.M - pad - convW - bx - (ok ? 24 : 0)
  const rh = (h - 2 * pad) / n
  const barH = Math.min(56, Math.round(rh * 0.42))
  const b = bandCols(c)
  s.stages.forEach((st, i) => {
    const y = top + pad + i * rh
    if (i) shape(c, mix(ink(c), f, 0.9), c.M + pad, y - 1, inner(c) - 2 * pad, 2, { animate: false })
    text(c, 'heading', [para(st.label)], c.M + pad, y + 8, lw, rh - 16, 24, { color: ink(c), valign: 'middle', min: 20, animate: 'body' })
    const by = y + Math.max(10, Math.round((rh - barH - (st.detail ? 34 : 0)) / 2) - 6)
    shape(c, mix(blue(c), f, 0.92), bx, by, bw, barH, { radius: barH / 2, decorative: true })
    const fw = Math.max(barH, bw * fr[i]!)
    const last = i === n - 1
    const fill = last ? pal(c).accent : b.from
    shape(c, fill, bx, by, fw, barH, { radius: barH / 2, ...(last ? {} : { gradient: { from: b.from, to: b.to, angle: 90 } }), animate: 'card' })
    if (st.value) {
      const inside = fw >= st.value.length * 30 * 0.62 + 48
      text(c, 'metric', [para(st.value)], inside ? bx + 22 : bx + fw + 16, by, inside ? fw - 36 : Math.max(120, bw - fw - 20), barH, 30, { color: inside ? onBg(c, last ? fill : bandStops(c)) : ink(c), valign: 'middle', min: 20, animate: false })
    }
    if (st.detail) text(c, 'caption', [para(st.detail)], bx, by + barH + 6, bw, y + rh - 6 - (by + barH + 6), 16, { color: quiet(c, f), min: 16, animate: false })
    if (ok && i > 0 && vals[i - 1]! > 0) chip(c, `${Math.round((vals[i]! / vals[i - 1]!) * 100)}%`, c.W - c.M - pad, by + (barH - 40) / 2, 'info', { align: 'right', on: f })
  })
}

/** a percentage cell ("94%"), else undefined */
const pct = (v: string) => { const m = v.trim().match(/^([-+−]?\d+(?:\.\d+)?)\s?%$/); return m ? Number(m[1]!.replace('−', '-')) : undefined }
/** A table on a white card hanging from the band: a blue header row, faint blue banding; a column of percentages (attainment) is marked green at 100% or more and blue under 90%. */
function tableMpl(c: Ctx, s: C<'table'>) {
  const top = Math.round(c.H * 0.24)
  band(c, 0, 0, c.W, Math.round(c.H * 0.38))
  bandTitle(c, s.title, c.M, inner(c) * 0.8, { maxH: top - c.M - 16 })
  const pad = 36
  const shares = s.header.map((_, i) => (i === 0 ? (s.header.length > 2 ? 1.4 : 1.2) : 1))
  const t = fitTable(c, s.header, s.rows, inner(c) - 2 * pad, c.bottom - top - 2 * pad, { max: 30, min: 20, weights: shares })
  const f = card(c, c.M, top, inner(c), t.h + 2 * pad)
  const b = bandCols(c)
  const cols = [...s.header.keys()].reverse()
  const pc = cols.find((col) => col > 0 && s.rows.every((r) => pct(r[col] ?? '') !== undefined))
  const hiFill = mix(pal(c).accent, f, 0.8), loFill = mix(pal(c).primary, f, 0.84)
  const highlights = pc === undefined ? [] : s.rows.flatMap((r, row) => { const v = pct(r[pc]!)!; return v >= 100 ? [{ row, column: pc, fill: hiFill }] : v < 90 ? [{ row, column: pc, fill: loFill }] : [] })
  c.els.push({ type: 'table', id: c.id(), x: c.M + pad, y: top + pad, width: inner(c) - 2 * pad, height: t.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: t.f, columnWidths: t.shares, headerFill: b.from, headerColor: onBg(c, b.from), rowFill: f, altRowFill: mix(pal(c).primary, f, 0.95), textColor: readableOn(f, [ink(c), '#0B0F1A', '#FFFFFF'], 4.5), borderColor: mix(ink(c), f, 0.88), highlights, animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** Two sides on two white cards hanging from the band: a tinted header strip (green on the left, blue on the right) with the side's name, then the points on hairlines, each led by a dot of the side's colour. */
function comparisonMpl(c: Ctx, s: C<'comparison'>) {
  const top = Math.round(c.H * 0.25)
  band(c, 0, 0, c.W, Math.round(c.H * 0.44))
  bandTitle(c, s.title, c.M, inner(c) * 0.8, { maxH: top - c.M - 16 })
  const g = 40, w = (inner(c) - g) / 2, pad = 32
  const tw = w - 2 * pad - 36
  const bh = (b: string) => need(c, 'body', b, tw, 20) + 34
  const needOf = (sd: C<'comparison'>['left']) => 24 + 84 + 18 + sd.bullets.reduce((a, b) => a + bh(b), 0) + pad
  const room = c.bottom - top
  const h = Math.round(Math.min(room, Math.max(room * 0.74, ...[s.left, s.right].map(needOf))))
  ;[s.left, s.right].forEach((sd, i) => {
    const x = c.M + i * (w + g)
    const f = card(c, x, top, w, h)
    const col = i ? pal(c).primary : pal(c).accent
    const tint = mix(col, f, isDarkBg(c) ? 0.74 : 0.87)
    shape(c, tint, x + 20, top + 20, w - 40, 84, { radius: 16, animate: false })
    shape(c, toward(col, tint, 3), x + 44, top + 52, 20, 20, { shape: 'ellipse', decorative: true })
    text(c, 'heading', [para(sd.heading)], x + 80, top + 20, w - 120, 84, 26, { color: toward(col, tint, 4.6), valign: 'middle', min: 20, animate: 'body' })
    let y = top + 24 + 84 + 18
    const rows = sd.bullets.map(bh)
    const spare = Math.max(0, (top + h - pad - y) - rows.reduce((a, b) => a + b, 0))
    const per = Math.min(40, spare / Math.max(1, rows.length))
    sd.bullets.forEach((bt, j) => {
      const rh = rows[j]! + per
      if (j) shape(c, mix(ink(c), f, 0.9), x + pad, y, w - 2 * pad, 2, { animate: false })
      disc(c, x + pad + 8, y + 17 + 19, 8, toward(col, f, 2.4))
      text(c, 'body', [para(bt)], x + pad + 36, y + 17, tw, rh - 24, 20, { color: ink(c), min: 18, animate: false })
      y += rh
    })
  })
}

/** One number as the hero: a tall blue card on the left (the band turned into a panel, its rising line inside) with the heading, the figure huge in white and what it is; the picture as a white-edged card at the right; the context as small white cards under it. */
function bigNumberMpl(c: Ctx, s: C<'big-number'>) {
  const bw = Math.round(inner(c) * 0.55), y0 = c.M, h = c.bottom - c.M
  card(c, c.M, y0, bw, h, { r: 32, animate: false })
  band(c, c.M, y0, bw, h, { radius: 32 })
  const fg = onBand(c)
  const ix = c.M + 60, iw = bw - 120
  let ty = y0 + 60
  shape(c, mint(c), ix, ty, 56, 8, { radius: 4, animate: 'accent' })
  ty += 34
  if (s.title) {
    const th = Math.min(150, need(c, 'heading', s.title, iw, 30) + 8)
    text(c, 'heading', [para(s.title)], ix, ty, iw, th, 30, { color: fg, weight: 700, min: 22, animate: 'body' })
  }
  const lh = Math.min(170, need(c, 'body', s.label, iw, 22) + 10)
  const ly = y0 + h - 60 - lh
  text(c, 'metric', [para(s.value)], ix, ty + 150, iw, ly - 24 - (ty + 150), 210, { color: fg, valign: 'bottom', min: 72 })
  text(c, 'body', [para(s.label)], ix, ly, iw, lh, 22, { color: fg, weight: 600, min: 20 })
  const x = c.M + bw + 40, w = c.W - c.M - x
  const n = s.context.length
  const ph = c.photo ? (n ? Math.round(h * 0.4) : h) : 0
  if (c.photo) {
    card(c, x, y0, w, ph, { r: 28, animate: false })
    picture(c, c.photo, x, y0, w, ph, { radius: 28 })
  }
  if (!n) return
  const top = c.photo ? y0 + ph + 32 : y0
  const g = 22, ch = Math.min(220, (c.bottom - top - g * (n - 1)) / n)
  s.context.forEach((t, i) => {
    const y = top + i * (ch + g)
    const f = card(c, x, y, w, ch, { r: 22 })
    const tint = mix(pal(c).accent, f, 0.85)
    shape(c, tint, x + 26, y + 26, 48, 48, { shape: 'ellipse', animate: false })
    shape(c, toward(pal(c).accent, tint, 3), x + 39, y + 41, 22, 18, { shape: 'polygon', points: [[0, 0.5], [0.36, 0.86], [1, 0.1], [0.88, 0], [0.36, 0.6], [0.12, 0.36]], decorative: true })
    text(c, 'body', [para(t)], x + 96, y + 20, w - 96 - 28, ch - 40, 16, { color: ink(c), valign: ch > 140 ? 'top' : 'middle', min: 20, animate: 'body' })
  })
}

/** The customer's words: the band over the top 60%, the picture as a tall rounded card on the left overlapping its edge, a mint quotation mark and the quote in white on the band, the speaker under the band by a green bar. */
function quoteMpl(c: Ctx, s: C<'quote'>) {
  const bandH = Math.round(c.H * 0.6)
  band(c, 0, 0, c.W, bandH)
  const pw = c.photo ? Math.round(c.W * 0.29) : 0
  if (c.photo) {
    card(c, c.M, c.M, pw, c.bottom - c.M, { r: 28, animate: false })
    picture(c, c.photo, c.M, c.M, pw, c.bottom - c.M, { radius: 28 })
  }
  const x = c.photo ? c.M + pw + 90 : c.M + 40, w = c.W - c.M - x
  text(c, 'metric', [para('“')], x - 8, c.M - 40, 160, 150, 180, { color: mint(c), weight: 800, animate: false })
  const qy = c.M + 96
  text(c, 'title', [para(s.quote)], x, qy, w, bandH - 50 - qy, 50, { color: onBand(c), weight: 600, uppercase: false, tracking: 0, lineHeight: 1.22, valign: 'top', min: 30 })
  if (!s.attribution) return
  const m = s.attribution.match(/^(.{2,48}?)(\s+[·|–—-]\s+|,\s+)(.+)$/)
  const ay = bandH + 60
  shape(c, green(c), x, ay + 4, 8, m ? 92 : 48, { radius: 4, animate: 'accent' })
  text(c, 'heading', [para(m ? m[1]! : s.attribution)], x + 32, ay, w - 32, m ? 46 : 56, 26, { color: ink(c), valign: 'top', min: 20, animate: 'body' })
  if (m) text(c, 'body', [para(m[3]!)], x + 32, ay + 50, w - 32, c.bottom - ay - 50, 18, { color: quiet(c, c.bodyBg), min: 18, animate: false })
}

/** The picture and the points: the band across the top, the picture as a tall rounded card at the right overlapping its edge; the points on one white card hanging from the band, a numbered blue chip on each. */
function splitMpl(c: Ctx, s: C<'split-image-text'>) {
  const bandH = Math.round(c.H * 0.42)
  band(c, 0, 0, c.W, bandH)
  const pw = Math.round(c.W * 0.33), px = c.W - c.M - pw
  card(c, px, c.M, pw, c.bottom - c.M, { r: 28, animate: false })
  contentImage(c, s, px, c.M, pw, c.bottom - c.M, 28)
  const w = px - c.M - 56
  const top = Math.round(c.H * 0.27)
  bandTitle(c, s.title, c.M, w, { maxH: top - c.M - 16 })
  const pad = 32, tw = w - 2 * pad - 76
  const rows = s.bullets.map((b) => need(c, 'body', b, tw, 20) + 38)
  const room = c.bottom - top
  const h = Math.round(Math.min(room, Math.max(room * 0.8, rows.reduce((a, b) => a + b, 0) + 2 * pad)))
  const f = card(c, c.M, top, w, h)
  const spare = Math.max(0, h - 2 * pad - rows.reduce((a, b) => a + b, 0))
  const per = spare / Math.max(1, rows.length)
  const tint = mix(pal(c).primary, f, 0.88)
  let y = top + pad
  s.bullets.forEach((b, i) => {
    const rh = rows[i]! + per
    if (i) shape(c, mix(ink(c), f, 0.9), c.M + pad, y, w - 2 * pad, 2, { animate: false })
    const cy = y + Math.min(rh / 2, 44)
    shape(c, tint, c.M + pad, cy - 24, 48, 48, { shape: 'ellipse', animate: false })
    text(c, 'caption', [para(String(i + 1))], c.M + pad, cy - 24, 48, 48, 18, { color: toward(pal(c).primary, tint, 4.6), weight: 700, align: 'center', valign: 'middle', min: 16, animate: false })
    text(c, 'body', [para(b)], c.M + pad + 76, y + 19, tw, rh - 32, 20, { color: ink(c), valign: rh > 120 ? 'top' : 'middle', min: 18, animate: 'body' })
    y += rh
  })
}

/** The pillars as white cards hanging from the band: a blue numbered tab and a green rule at the top of each, the heading in bold, the detail in grey; the intro on the band beside the heading. */
function pillarsMpl(c: Ctx, s: C<'pillars'>) {
  const n = s.pillars.length
  const g = 32, cw = (inner(c) - g * (n - 1)) / n, pad = 34, iw = cw - 2 * pad
  const top = Math.round(c.H * 0.33)
  const hh = Math.min(120, Math.max(...s.pillars.map((p) => need(c, 'heading', p.heading, iw, 26))) + 6)
  const dh = Math.max(...s.pillars.map((p) => need(c, 'body', p.detail, iw, 18))) + 8
  const room = c.bottom - top
  const ch = Math.round(Math.min(room, Math.max(room * 0.72, pad + 48 + 30 + hh + 16 + dh + pad)))
  band(c, 0, 0, c.W, Math.round(top + ch * 0.42))
  const tw = s.intro ? inner(c) * 0.52 : inner(c) * 0.8
  bandTitle(c, s.title, c.M, tw, { maxH: top - c.M - 24 })
  if (s.intro) text(c, 'body', [para(s.intro)], c.M + inner(c) * 0.58, c.M - 6, inner(c) * 0.42, top - c.M - 24, 18, { color: onBand(c), min: 18 })
  const b = bandCols(c)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + g)
    const f = card(c, x, top, cw, ch)
    shape(c, b.from, x + pad, top + pad, 72, 48, { radius: 14, gradient: { from: b.from, to: b.to, angle: 110 }, animate: false })
    text(c, 'caption', [para(n2(i))], x + pad, top + pad, 72, 48, 18, { color: onBand(c), weight: 700, align: 'center', valign: 'middle', min: 16, animate: false })
    shape(c, green(c), x + pad + 88, top + pad + 21, 44, 6, { radius: 3, decorative: true })
    const hy = top + pad + 48 + 30
    text(c, 'heading', [para(p.heading)], x + pad, hy, iw, hh, 26, { color: ink(c), min: 20, animate: 'body' })
    text(c, 'body', [para(p.detail)], x + pad, hy + hh + 16, iw, top + ch - pad - (hy + hh + 16), 18, { color: quiet(c, f), min: 18, animate: false })
  })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'mpl-agenda': { draw: agendaMpl, ...W } },
    metrics: { 'mpl-scorecards': { draw: metricsMpl, ...W } },
    chart: { 'mpl-trend': { draw: chartMpl, ...W } },
    funnel: { 'mpl-pipeline': { draw: funnelMpl, ...W } },
    table: { 'mpl-ledger': { draw: tableMpl, ...W } },
    comparison: { 'mpl-winloss': { draw: comparisonMpl, ...W } },
    'big-number': { 'mpl-highlight': { draw: bigNumberMpl, own: true, ...W } },
    quote: { 'mpl-voice': { draw: quoteMpl, own: true, ...W } },
    'split-image-text': { 'mpl-story': { draw: splitMpl, ...W } },
    pillars: { 'mpl-focus': { draw: pillarsMpl, ...W } },
  },
  covers: { 'mpl-cover': { draw: coverMpl, ...W } },
}
