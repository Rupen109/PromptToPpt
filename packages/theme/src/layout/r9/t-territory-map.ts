import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { chartEl, contentImage, contrastRatio, fmt, inner, mix, n2, onBg, pal, para, picture, shape, solid, text, textNeed, withUnit, type Ctx, type Cover, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 9, Sales (2026-12-16): the compositions of one template, none shared with any other (docs/TEMPLATE_REDESIGN_PLAN.md "Round 4" to "Round 7").
 *  · TERRITORY MAP (light)  trm-*  a sales territory and coverage plan drawn as a map on warm paper: a faint map grid behind every slide, dotted routes in teal and orange that
 *    run between ringed pins, pictures in tall arch windows or rounded windows, small white "pin cards" that hold one figure, bold ink headings under a little route marker.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
type Pt = [number, number]
const wide = (c: Ctx) => c.W >= c.H * 1.6
const W = { fits: wide }
const isDarkBg = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
const P = (c: Ctx) => pal(c).primary
const A = (c: Ctx) => pal(c).accent
/** the ink: a teal so deep it reads as black (made from the primary), else the design's own text colour */
function ink(c: Ctx): string {
  if (isDarkBg(c)) return pal(c).textPrimary
  const d = mix(P(c), '#000000', 0.62)
  return contrastRatio(d, c.bodyBg) >= 10 ? d : pal(c).textPrimary
}
/** a colour darkened toward the ink until it reads at `need` on the slide body */
function deepen(c: Ctx, hex: string, need: number): string {
  let x = hex
  for (let i = 0; i < 14 && contrastRatio(x, c.bodyBg) < need; i++) x = mix(x, ink(c), 0.12)
  return x
}
const teal = (c: Ctx, need = 4.5) => deepen(c, P(c), need)
const orange = (c: Ctx, need = 3) => deepen(c, A(c), need)
const quiet = (c: Ctx) => mix(ink(c), c.bodyBg, 0.28)
const rule = (c: Ctx) => mix(ink(c), c.bodyBg, 0.84)
const gridC = (c: Ctx) => mix(ink(c), c.bodyBg, 0.95)
/** the face of a pin card or a table card: near-white on paper */
const cardF = (c: Ctx) => (isDarkBg(c) ? mix(c.bodyBg, '#FFFFFF', 0.08) : mix(c.bodyBg, '#FFFFFF', 0.86))
/** the tint of a map window */
const tintP = (c: Ctx, t = 0.88) => mix(P(c), c.bodyBg, t)
const tintA = (c: Ctx, t = 0.84) => mix(A(c), c.bodyBg, t)
/** the parts of a subtitle written with separators ("Board review · March 2027") */
const parts = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'

// ═══════════════════════════ THE SIGNATURE ═══════════════════════════

/** the faint map grid over the whole slide (or one window) */
function mapGrid(c: Ctx, o: { x?: number; y?: number; w?: number; h?: number; step?: number; color?: string } = {}) {
  const x0 = o.x ?? 0, y0 = o.y ?? 0, w = o.w ?? c.W, h = o.h ?? c.H, step = o.step ?? 96
  const col = o.color ?? gridC(c)
  for (let x = x0 + step; x < x0 + w - 4; x += step) shape(c, col, x - 1, y0, 2, h, { decorative: true })
  for (let y = y0 + step; y < y0 + h - 4; y += step) shape(c, col, x0, y - 1, w, 2, { decorative: true })
}

/** a smooth line through the points (Catmull-Rom), sampled finely */
function curve(pts: Pt[], steps = 28): Pt[] {
  if (pts.length < 2) return pts
  const out: Pt[] = []
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]!, p1 = pts[i]!, p2 = pts[i + 1]!, p3 = pts[i + 2] ?? pts[i + 1]!
    for (let k = 0; k < steps; k++) {
      const t = k / steps, t2 = t * t, t3 = t2 * t
      const f = (a: number, b: number, cc: number, d: number) => 0.5 * (2 * b + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - d) * t2 + (-a + 3 * b - 3 * cc + d) * t3)
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])])
    }
  }
  out.push(pts[pts.length - 1]!)
  return out
}

/** The dotted route: round dots at an even pace along a smooth line through the points. Decoration. */
function route(c: Ctx, pts: Pt[], color: string, o: { dot?: number; gap?: number } = {}) {
  const d = o.dot ?? 9, gap = o.gap ?? 26
  const path = curve(pts)
  const dots: Pt[] = [path[0]!]
  let carry = 0
  for (let i = 1; i < path.length; i++) {
    const [x0, y0] = path[i - 1]!, [x1, y1] = path[i]!
    const len = Math.hypot(x1 - x0, y1 - y0)
    let at = gap - carry
    while (at <= len) { const t = at / len; dots.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]); at += gap }
    carry = len - (at - gap)
  }
  for (const [x, y] of dots) shape(c, color, x - d / 2, y - d / 2, d, d, { shape: 'ellipse', decorative: true })
}

/** A pin: a dot, or (ringed) a dot inside a ring on a disc of paper, as on the cover. */
function pin(c: Ctx, x: number, y: number, color: string, o: { r?: number; ringed?: boolean; ground?: string } = {}) {
  const r = o.r ?? 14
  if (o.ringed) {
    const R = Math.round(r * 2)
    shape(c, o.ground ?? c.bodyBg, x - R, y - R, 2 * R, 2 * R, { shape: 'ellipse', decorative: true })
    shape(c, 'none', x - R, y - R, 2 * R, 2 * R, { shape: 'ellipse', stroke: color, strokeWidth: Math.max(3, Math.round(r * 0.28)), decorative: true })
  }
  shape(c, color, x - r, y - r, 2 * r, 2 * r, { shape: 'ellipse', decorative: true, animate: o.ringed ? 'accent' : false })
}

/** a numbered pin: a solid disc holding its two-digit number (the disc is drawn as a real shape so the number is judged against it) */
function numPin(c: Ctx, x: number, y: number, i: number, color: string, r = 28) {
  const f = solid(color)
  shape(c, f, x - r, y - r, 2 * r, 2 * r, { shape: 'ellipse', animate: 'card' })
  text(c, 'caption', [para(n2(i))], x - r, y - r, 2 * r, 2 * r, Math.round(r * 0.72), { color: onBg(c, f), weight: 800, align: 'center', valign: 'middle', min: 14, animate: false, uppercase: false, tracking: 0 })
}

/** a picture of the slide (cover or quote) in a window: an arch, or a rounded rectangle; with a soft shadow */
function windowPic(c: Ctx, x: number, y: number, w: number, h: number, o: { arch?: boolean; radius?: number } = {}) {
  if (!c.photo) return false
  picture(c, c.photo, x, y, w, h, o.arch ? { clip: 'arch' } : { radius: o.radius ?? 44 })
  const el = c.els[c.els.length - 1] as { shadow?: string }
  el.shadow = 'soft'
  return true
}
/** the same window with no picture: a deep teal arch (or rounded panel) holding a little map of its own */
function windowPanel(c: Ctx, x: number, y: number, w: number, h: number, o: { arch?: boolean; radius?: number } = {}) {
  const f = solid(P(c))
  if (o.arch) {
    const dome = Math.round(w / 2)
    shape(c, f, x, y, w, dome + 4, { shape: 'semicircle' as never, decorative: true })
    shape(c, f, x, y + dome, w, h - dome, { radius: 0, decorative: true })
  } else shape(c, f, x, y, w, h, { radius: o.radius ?? 44, decorative: true })
  const fg = mix(f, '#FFFFFF', 0.16)
  const top = o.arch ? y + w / 2 : y + 60
  for (let gx = x + 80; gx < x + w - 40; gx += 80) shape(c, fg, gx - 1, top, 2, y + h - top - 30, { decorative: true })
  for (let gy = top + 40; gy < y + h - 40; gy += 80) shape(c, fg, x + 30, gy - 1, w - 60, 2, { decorative: true })
  route(c, [[x + w * 0.12, y + h * 0.86], [x + w * 0.38, y + h * 0.7], [x + w * 0.56, y + h * 0.76], [x + w * 0.82, y + h * 0.5]], mix(f, '#FFFFFF', 0.7), { dot: 10 })
  route(c, [[x + w * 0.2, y + h * 0.52], [x + w * 0.42, y + h * 0.58], [x + w * 0.7, y + h * 0.34]], A(c), { dot: 10 })
  pin(c, x + w * 0.82, y + h * 0.5, '#FFFFFF', { r: 14, ringed: true, ground: f })
  pin(c, x + w * 0.7, y + h * 0.34, A(c), { r: 14 })
}
const photoOrPanel = (c: Ctx, x: number, y: number, w: number, h: number, o: { arch?: boolean; radius?: number } = {}) => windowPic(c, x, y, w, h, o) || windowPanel(c, x, y, w, h, o)

/** a white pin card (a real shape, so its words are judged against it) */
function pinCard(c: Ctx, x: number, y: number, w: number, h: number) {
  const el = shape(c, cardF(c), x, y, w, h, { radius: 18, animate: 'card' }) as { shadow?: string }
  el.shadow = 'soft'
}

/** The heading of every slide: a little route marker (a ringed pin and five orange dots), then the title in bold ink. Returns the y under the title. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; maxH?: number } = {}): number {
  const size = o.size ?? 60
  pin(c, x + 11, y + 12, P(c), { r: 6, ringed: true })
  for (let i = 0; i < 5; i++) shape(c, A(c), x + 38 + i * 17 - 4, y + 8, 8, 8, { shape: 'ellipse', decorative: true })
  const ty = y + 44
  const need = textNeed(c, 'title', [para(title)], w, size) * 1.08 + 6
  const h = Math.round(Math.min(o.maxH ?? size * 3.4, Math.max(size * 1.25, need)))
  text(c, 'title', [para(title)], x, ty, w, h, size, { weight: 800, lineHeight: 1.08, min: 36, valign: 'top', color: ink(c), uppercase: false, tracking: 0 })
  return ty + h
}
/** bold sub-heading */
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 26, { weight: 700, uppercase: false, tracking: 0, min: 20, animate: false, valign: o.valign ?? 'top', align: o.align ?? 'left', color: o.color ?? ink(c) })
/** small spaced capitals (a kicker) */
const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center'; valign?: 'top' | 'middle' | 'bottom' } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, 18, { uppercase: true, tracking: 3, weight: 700, min: 14, animate: false, color: o.color ?? teal(c), align: o.align ?? 'left', valign: o.valign ?? 'top' })
/** quiet body text */
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 20, { min: o.min ?? 18, animate: false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.weight ? { weight: o.weight } : {}) })

/** a lead sentence (the subtitle role, so the deck's like-text sizing keeps it apart from the smaller body text: layout/harmonize.ts) */
const lead = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; weight?: number; valign?: 'top' | 'middle' | 'bottom' } = {}) =>
  text(c, 'subtitle', [para(t)], x, y, w, h, o.size ?? 28, { min: 22, animate: false, color: o.color ?? ink(c), weight: o.weight ?? 600, valign: o.valign ?? 'top' })

/** points stacked down a column, each with a small route dot before it; the heights follow the words, shared out when they do not all fit */
function dotList(c: Ctx, items: string[], x: number, y: number, w: number, room: number, o: { size?: number; color?: string; dot?: string; gap?: number } = {}) {
  const size = o.size ?? 20, gap = o.gap ?? 18
  const tx = x + 34, tw = w - 34
  const needs = items.map((t) => textNeed(c, 'body', [para(t)], tw, size) + 6)
  const total = needs.reduce((a, b) => a + b, 0) + gap * Math.max(0, items.length - 1)
  const scale = total > room ? (room - gap * Math.max(0, items.length - 1)) / (total - gap * Math.max(0, items.length - 1)) : 1
  let yy = y
  items.forEach((t, i) => {
    const h = Math.max(30, Math.floor(needs[i]! * scale))
    shape(c, o.dot ?? A(c), x + 4, yy + Math.round(size * 0.7) - 5, 12, 12, { shape: 'ellipse', decorative: true })
    body(c, [para(t)], tx, yy, tw, h, { size, color: o.color ?? quiet(c) })
    yy += h + gap
  })
  return yy
}

// ═══════════════════════════ COVERS ═══════════════════════════

/**
 * Title: the reference cover. Warm paper and the map grid; the picture in a tall arch window at the right, a white pin card with the subtitle's figure overlapping its edge;
 * a small spaced-capital kicker, the title big and bold, a quiet sentence, the organisation at the foot; an orange route ending in a pin and a teal route through a ringed pin
 * running into the window. The subtitle's parts are sorted by kind: the last is the organisation, one that starts with a figure goes on the pin card, short ones make the kicker
 * and long ones the sentence.
 */
function coverTitle(c: Ctx, s: Cover) {
  mapGrid(c)
  const ps = parts(s.subtitle)
  const org = ps.length >= 2 ? ps[ps.length - 1] : undefined
  const rest = ps.length >= 2 ? ps.slice(0, -1) : ps
  const si = rest.findIndex((p) => /^[₹$€£]?\d/.test(p))
  const stat = si >= 0 ? rest[si] : undefined
  const others = rest.filter((_, i) => i !== si)
  const kicker = others.filter((p) => p.length <= 32).join(' · ')
  const sentence = others.filter((p) => p.length > 32).join(' ')
  const pw = Math.round(c.W * 0.394), px = c.W - c.M - pw, py = 84, ph = c.H - 2 * py
  // the routes first, so the window covers the teal one where it runs in
  const tx = c.M + 12, tw = px - tx - 80
  route(c, [[tx - 4, 672], [tx + 220, 684], [tx + 420, 662], [tx + 650, 690]], A(c))
  pin(c, tx + 662, 692, A(c), { r: 15 })
  route(c, [[36, 912], [200, 862], [380, 872], [560, 846], [tx + 560, 836], [px - 210, 740], [px + 30, 676]], P(c))
  pin(c, tx + 560, 836, P(c), { r: 14, ringed: true })
  photoOrPanel(c, px, py, pw, ph, { arch: true })
  if (stat) {
    const [main, ...more] = stat.split(/,\s*/)
    const cw = 410, chh = more.length ? 116 : 92, cx = px - 150, cy = py + Math.round(ph * 0.6)
    pinCard(c, cx, cy, cw, chh)
    pin(c, cx + 36, cy + chh / 2, P(c), { r: 9, ringed: true, ground: cardF(c) })
    text(c, 'heading', [para(main!)], cx + 70, cy + 14, cw - 90, more.length ? 50 : chh - 28, 28, { weight: 800, color: ink(c), valign: more.length ? 'bottom' : 'middle', min: 20, animate: false, uppercase: false, tracking: 0 })
    // the card's note under its figure is a caption (small on purpose; a body line this small would be flagged as hard to read after an edit)
    if (more.length) text(c, 'caption', [para(more.join(' · '))], cx + 70, cy + 64, cw - 90, chh - 72, 15, { min: 14, color: quiet(c), animate: false, uppercase: false, tracking: 0, valign: 'top' })
  }
  let y = 110
  if (kicker) { caps(c, kicker, tx, y, tw, 40); y += 62 }
  const subH = sentence ? Math.min(150, textNeed(c, 'subtitle', [para(sentence)], Math.min(tw, 700), 26) + 24) : 0
  const room = 620 - y - (subH ? subH + 46 : 0)
  const tH = Math.round(Math.min(room, Math.max(150, textNeed(c, 'title', [para(s.title)], tw, 124) * 1.06 + 8)))
  text(c, 'title', [para(s.title)], tx, y, tw, tH, 124, { weight: 800, lineHeight: 1.02, min: 60, valign: 'top', color: ink(c), uppercase: false, tracking: 0 })
  if (sentence) lead(c, sentence, tx, y + tH + 40, Math.min(tw, 700), subH, { size: 26, color: quiet(c), weight: 400 })
  if (org) {
    const m = org.match(/^([^,]{2,40}),\s*(.+)$/)
    const ps2: Para = m ? [{ runs: [{ text: m[1]!, bold: true, color: ink(c) }, { text: ` · ${cap(m[2]!)}`, color: quiet(c) }] }] : [{ runs: [{ text: org, bold: true, color: ink(c) }] }]
    text(c, 'caption', ps2, tx, c.H - 150, tw, 44, 18, { min: 16, animate: false, valign: 'bottom', color: ink(c), uppercase: false, tracking: 0 })
  }
}

/** Section: the title large at the left over a quiet line; one long route crosses the slide under it from a ringed pin to an orange destination pin. */
function coverSection(c: Ctx, s: Cover) {
  mapGrid(c)
  const tx = c.M + 12, tw = c.W * 0.62
  route(c, [[-10, 820], [300, 760], [620, 800], [960, 700], [1300, 742], [1620, 600]], P(c))
  pin(c, 620, 800, P(c), { r: 14, ringed: true })
  route(c, [[1300, 742], [1500, 820], [1700, 790], [c.W + 10, 860]], A(c))
  pin(c, 1620, 600, A(c), { r: 22, ringed: true })
  const sh = s.subtitle ? Math.min(130, textNeed(c, 'body', [para(s.subtitle)], tw * 0.8, 22) + 12) : 0
  const tH = Math.round(Math.min(330, Math.max(130, textNeed(c, 'title', [para(s.title)], tw, 100) * 1.06 + 8)))
  const y = Math.max(140, 560 - tH - (sh ? sh + 36 : 0))
  head(c, s.title, tx, y - 44, tw, { size: 100, maxH: tH })
  if (s.subtitle) body(c, [para(s.subtitle)], tx, y + tH + 36, tw * 0.8, sh, { size: 22 })
}

/** Closing: the picture in an arch window at the left; the closing words big at the right, the contact lines under them as stops on a short dotted route. */
function coverClosing(c: Ctx, s: Cover) {
  mapGrid(c)
  const pw = Math.round(c.W * 0.33), px = c.M, py = 84, ph = c.H - 2 * py
  const tx = px + pw + 130, tw = c.W - c.M - tx
  route(c, [[px + pw - 40, 900], [px + pw + 200, 940], [1300, 900], [1600, 950], [c.W + 10, 905]], A(c))
  photoOrPanel(c, px, py, pw, ph, { arch: true })
  pin(c, px + pw, 896, P(c), { r: 14, ringed: true })
  const ps = parts(s.subtitle).slice(0, 4)
  const rowH = 74
  const listH = ps.length * rowH
  const tH = Math.round(Math.min(360, Math.max(140, textNeed(c, 'title', [para(s.title)], tw, 104) * 1.06 + 8)))
  const total = tH + (ps.length ? 70 + listH : 0)
  const y = Math.max(130, Math.round((830 - total) / 2) + 40)
  text(c, 'title', [para(s.title)], tx, y, tw, tH, 104, { weight: 800, lineHeight: 1.04, min: 52, valign: 'bottom', color: ink(c), uppercase: false, tracking: 0 })
  if (!ps.length) return
  const ly = y + tH + 70
  if (ps.length > 1) route(c, [[tx + 14, ly + rowH / 2], [tx + 14, ly + listH - rowH / 2]], rule(c), { dot: 7, gap: 18 })
  ps.forEach((p, i) => {
    const yy = ly + i * rowH
    pin(c, tx + 14, yy + rowH / 2, i === 0 ? P(c) : A(c), { r: 9, ringed: i === 0 })
    const m = p.match(/^([^:]{2,22}):\s+(.+)$/)
    const runs = m ? [{ text: `${m[1]}  `, bold: true, color: teal(c) }, { text: m[2]!, color: ink(c) }] : [{ text: p, color: ink(c) }]
    text(c, 'body', [{ runs }], tx + 56, yy, tw - 56, rowH, 20, { min: 18, animate: false, valign: 'middle', color: ink(c) })
  })
}

function coverTrm(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The contents as a map legend: numbered pins down the left with each part's name and line; at the right a rounded map window where the same numbers are stops on one route. */
function agendaTrm(c: Ctx, s: C<'agenda'>) {
  mapGrid(c)
  const pw = 620, px = c.W - c.M - pw, py = c.M, ph = c.bottom - c.M
  shape(c, tintP(c), px, py, pw, ph, { radius: 40, decorative: true })
  const gl = mix(P(c), c.bodyBg, 0.78)
  for (let gx = px + 80; gx < px + pw - 40; gx += 80) shape(c, gl, gx - 1, py + 2, 2, ph - 4, { decorative: true })
  for (let gy = py + 80; gy < py + ph - 40; gy += 80) shape(c, gl, px + 2, gy - 1, pw - 4, 2, { decorative: true })
  const n = s.items.length
  const XS = [0.26, 0.72, 0.44, 0.8, 0.3, 0.66, 0.4, 0.76]
  const stops: Pt[] = s.items.map((_, i) => [px + pw * XS[i % XS.length]!, py + 110 + (i * (ph - 220)) / Math.max(1, n - 1)])
  route(c, stops.slice(0, -1), P(c))
  route(c, stops.slice(-2), A(c))
  stops.forEach(([x, y], i) => {
    if (i === n - 1) pin(c, x, y, A(c), { r: 22, ringed: true, ground: tintP(c) })
    else numPin(c, x, y, i, P(c), 26)
  })
  const lw = px - c.M - 90
  const y0 = head(c, s.title, c.M, c.M, lw) + 46
  const rh = Math.min(150, (c.bottom - y0) / n)
  s.items.forEach((it, i) => {
    const y = y0 + i * rh
    if (i === n - 1) pin(c, c.M + 24, y + 30, A(c), { r: 10, ringed: true })
    else numPin(c, c.M + 24, y + 30, i, P(c), 24)
    const tx = c.M + 80, tw = lw - 80
    if (it.detail) {
      sub(c, it.label, tx, y + 6, tw, 46, { size: 26, valign: 'middle' })
      body(c, [para(it.detail)], tx, y + 54, tw, rh - 62, { size: 18, min: 16 })
    } else sub(c, it.label, tx, y, tw, 60, { size: 28, valign: 'middle' })
    if (i < n - 1) shape(c, rule(c), tx, y + rh - 10, tw, 2, { decorative: true })
  })
}

/** The picture in a tall rounded window at the left, a ringed pin on its edge and a route leaving it along the foot; at the right the heading, the first point bold, the others with route dots. */
function splitTrm(c: Ctx, s: C<'split-image-text'>) {
  mapGrid(c)
  const pw = Math.round(c.W * 0.4), px = c.M, py = c.M, ph = c.bottom - c.M
  route(c, [[px + pw, py + ph * 0.78], [px + pw + 240, 930], [1340, 900], [1620, 950], [c.W + 10, 910]], P(c))
  contentImage(c, s, px, py, pw, ph, 44)
  ;(c.els[c.els.length - 1] as { shadow?: string }).shadow = 'soft'
  pin(c, px + pw, py + ph * 0.78, P(c), { r: 14, ringed: true })
  pin(c, 1620, 950, A(c), { r: 13 })
  const x = px + pw + 120, w = c.W - c.M - x
  const y0 = head(c, s.title, x, c.M, w) + 44
  const [first, ...more] = s.bullets
  if (!first) return
  const room = 840 - y0
  const lh = Math.min(more.length ? room * 0.42 : room, textNeed(c, 'subtitle', [para(first)], w, 30) + 14)
  lead(c, first, x, y0, w, lh, { size: 30 })
  if (more.length) dotList(c, more, x, y0 + lh + 36, w, room - lh - 36, { size: 22, gap: 26 })
}

/** Four regions on one map: a tinted map window of its own grid, quartered by a teal route across and an orange route down that meet at a ringed pin; each quarter holds a region. */
function matrixTrm(c: Ctx, s: C<'matrix'>) {
  mapGrid(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.72) + 36
  const x = c.M, w = inner(c), h = c.bottom - y0
  const f = tintP(c, 0.9)
  shape(c, f, x, y0, w, h, { radius: 36 })
  const gl = mix(P(c), c.bodyBg, 0.8)
  for (let gx = x + 72; gx < x + w - 36; gx += 72) shape(c, gl, gx - 1, y0 + 2, 2, h - 4, { decorative: true })
  for (let gy = y0 + 72; gy < y0 + h - 36; gy += 72) shape(c, gl, x + 2, gy - 1, w - 4, 2, { decorative: true })
  const cx = x + w / 2, cy = y0 + h / 2
  route(c, [[x + 30, cy + 14], [x + w * 0.25, cy - 12], [cx, cy], [x + w * 0.75, cy + 12], [x + w - 30, cy - 10]], P(c))
  route(c, [[cx - 10, y0 + 26], [cx + 12, y0 + h * 0.25], [cx, cy], [cx - 12, y0 + h * 0.75], [cx + 8, y0 + h - 26]], A(c))
  pin(c, cx, cy, P(c), { r: 14, ringed: true, ground: f })
  const qw = w / 2 - 120, qh = h / 2 - 70
  s.quadrants.forEach((q, i) => {
    const qx = x + (i % 2) * (w / 2) + 60, qy = y0 + Math.floor(i / 2) * (h / 2) + 40
    pin(c, qx + 12, qy + 24, i % 2 ? A(c) : P(c), { r: 10, ringed: i % 3 === 0, ground: f })
    sub(c, q.heading, qx + 46, qy, qw - 46, 50, { size: 28, valign: 'middle' })
    dotList(c, q.bullets, qx + 46, qy + 70, qw - 46, qh - 70, { size: 20, color: ink(c), dot: i % 2 ? A(c) : P(c), gap: 12 })
  })
  if (s.xLabel) caps(c, s.xLabel, x + w - 420, cy - 58, 380, 36, { align: 'left', color: teal(c) })
  if (s.yLabel) caps(c, s.yLabel, cx + 40, y0 + 16, 380, 36, { color: deepen(c, A(c), 4.5) })
}

/** The tiers as arch-topped cards on the map, each crowned with a numbered pin; one orange route joins the pins from card to card. */
function pillarsTrm(c: Ctx, s: C<'pillars'>) {
  mapGrid(c)
  const tw = inner(c) * (s.intro ? 0.52 : 0.72)
  const y0 = head(c, s.title, c.M, c.M, tw)
  if (s.intro) body(c, [para(s.intro)], c.M + inner(c) * 0.6, c.M + 44, inner(c) * 0.4, 190, { size: 20 })
  const n = s.pillars.length
  const gap = 56
  const cw = (inner(c) - gap * (n - 1)) / n
  const dome = 120
  const f = cardF(c)
  const hh = Math.min(100, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 80, 30))) + 12)
  const dh = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 80, 22))) + 16
  const minTop = Math.max(y0 + 60, s.intro ? c.M + 250 : 0)
  const cardH = Math.min(c.bottom - minTop, Math.max(380, 140 + hh + 16 + dh + 60))
  const top = Math.round(Math.max(minTop, c.bottom - cardH - (c.bottom - minTop - cardH) * 0.15))
  const pinY = top + 64
  s.pillars.forEach((_, i) => {
    const x = c.M + i * (cw + gap)
    shape(c, f, x, top + dome - 30, cw, cardH - dome + 30, { radius: 28 })
    shape(c, f, x, top, cw, dome + 2, { shape: 'semicircle' as never })
  })
  route(c, [[c.M - 60, pinY + 40], ...s.pillars.map((_, i) => [c.M + i * (cw + gap) + cw / 2, pinY] as Pt), [c.W + 20, pinY - 30]], A(c))
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    numPin(c, x + cw / 2, pinY, i, P(c), 30)
    sub(c, p.heading, x + 40, top + 136, cw - 80, hh, { size: 30, align: 'center' })
    body(c, [para(p.detail)], x + 40, top + 136 + hh + 16, cw - 80, top + cardH - (top + 136 + hh + 16) - 30, { size: 22, align: 'center' })
  })
}

/** The reading at the left (heading, takeaway, and one figure from the chart on a pin card); the chart in a white rounded window at the right, a route running between them. */
function chartTrm(c: Ctx, s: C<'chart'>) {
  mapGrid(c)
  const lw = 660
  const y0 = head(c, s.title, c.M, c.M, lw, { size: 52 })
  const cx = c.M + lw + 90, cw = c.W - c.M - cx
  const card = shape(c, cardF(c), cx, c.M, cw, c.bottom - c.M, { radius: 36, animate: 'card' }) as { shadow?: string }
  card.shadow = 'soft'
  const n = isPie(s) ? s.labels.length : s.series.length
  const cols = [P(c), A(c), mix(P(c), c.bodyBg, 0.5), mix(A(c), c.bodyBg, 0.45), ink(c), mix(ink(c), c.bodyBg, 0.5)]
  chartEl(c, s, cx + 44, c.M + 40, cw - 88, c.bottom - c.M - 80, { colors: Array.from({ length: n }, (_, i) => cols[i % cols.length]!), legend: n > 1 ? 'bottom' : 'none' })
  const v = s.series[0]?.values ?? []
  const at = v.length ? v.indexOf(Math.max(...v)) : -1
  const has = at >= 0 && v[at] !== undefined
  const ch = has ? 180 : 0
  const cy = c.bottom - ch
  lead(c, s.takeaway, c.M, y0 + 46, lw - 20, cy - (y0 + 46) - (has ? 40 : 0), { size: 28, weight: 500 })
  if (!has) return
  route(c, [[c.M + lw - 60, cy + ch / 2], [c.M + lw + 20, cy + ch / 2 - 30], [cx, cy + ch / 2 - 50]], A(c), { dot: 8, gap: 22 })
  pin(c, cx, cy + ch / 2 - 50, P(c), { r: 11, ringed: true })
  pinCard(c, c.M, cy, lw - 60, ch)
  pin(c, c.M + 40, cy + 52, A(c), { r: 10 })
  text(c, 'metric', [para(withUnit(fmt(v[at]!), s.unit))], c.M + 70, cy + 14, lw - 160, 80, 60, { weight: 800, min: 32, valign: 'middle', color: teal(c, 3) })
  const label = isPie(s) ? (s.labels[at] ?? '') : [s.labels[at] ?? '', s.series.length > 1 ? s.series[0]!.name : ''].filter(Boolean).join(' · ')
  body(c, [para(label)], c.M + 70, cy + 100, lw - 160, ch - 112, { size: 18, min: 16 })
}

/** The table on a white card, the column names in teal over hairlines, alternate rows faintly teal; a route with its pins at the upper right beside the heading. */
function tableTrm(c: Ctx, s: C<'table'>) {
  mapGrid(c)
  const tw = inner(c) * 0.66
  const y0 = head(c, s.title, c.M, c.M, tw) + 36
  const rx = c.M + tw + 80
  route(c, [[rx, c.M + 120], [rx + 160, c.M + 70], [rx + 300, c.M + 110], [c.W - c.M - 40, c.M + 50]], P(c))
  pin(c, rx + 300, c.M + 110, A(c), { r: 11 })
  pin(c, c.W - c.M - 40, c.M + 50, P(c), { r: 13, ringed: true })
  const room = c.bottom - y0 - 48
  const shares = s.header.map((_, i) => (i === 0 ? (s.header.length > 2 ? 1.5 : 1.2) : 1))
  const t = fitTable(c, s.header, s.rows, inner(c) - 80, room, { max: 32, min: 22, weights: shares })
  const ch = t.h + 48
  const card = shape(c, cardF(c), c.M, y0, inner(c), ch, { radius: 28, animate: 'card' }) as { shadow?: string }
  card.shadow = 'soft'
  c.els.push({ type: 'table', id: c.id(), x: c.M + 40, y: y0 + 24, width: inner(c) - 80, height: t.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: t.f, columnWidths: t.shares, headerFill: 'none', headerColor: teal(c), rowFill: 'none', altRowFill: mix(cardF(c), P(c), 0.06), textColor: ink(c), borderColor: rule(c), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** Two coverage models as two tinted map windows (teal and orange), each headed by its pin; a dotted route bridges them over the gap. */
function comparisonTrm(c: Ctx, s: C<'comparison'>) {
  mapGrid(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.72) + 44
  const gap = 140, cw = (inner(c) - gap) / 2
  const listNeed = (b: string[]) => b.reduce((a, t) => a + textNeed(c, 'body', [para(t)], cw - 96 - 34, 24) + 6 + 26, 0)
  const h = Math.min(c.bottom - y0, Math.max(420, 170 + Math.max(listNeed(s.left.bullets), listNeed(s.right.bullets)) + 50))
  const sides = [{ side: s.left, f: tintP(c), col: P(c) }, { side: s.right, f: tintA(c), col: A(c) }]
  const spare = c.bottom - (y0 + h)
  if (spare > 110) {
    const ry = y0 + h + Math.min(110, spare * 0.6)
    route(c, [[-20, ry + 20], [c.M + cw * 0.5, ry - 10], [c.M + cw + gap / 2, ry + 12], [c.M + cw * 1.6 + gap, ry - 14], [c.W + 20, ry + 10]], P(c))
    pin(c, c.M + cw + gap / 2, ry + 12, A(c), { r: 13, ringed: true })
  }
  sides.forEach(({ f }, i) => shape(c, f, c.M + i * (cw + gap), y0, cw, h, { radius: 36, animate: 'card' }))
  route(c, [[c.M + cw - 40, y0 + 70], [c.M + cw + gap / 2, y0 + 30], [c.M + cw + gap + 40, y0 + 70]], ink(c), { dot: 8, gap: 20 })
  sides.forEach(({ side, f, col }, i) => {
    const x = c.M + i * (cw + gap)
    pin(c, x + 64, y0 + 70, col, { r: 12, ringed: true, ground: f })
    sub(c, side.heading, x + 110, y0 + 36, cw - 150, 68, { size: 30, valign: 'middle' })
    shape(c, mix(col, f, 0.6), x + 48, y0 + 128, cw - 96, 3, { decorative: true })
    dotList(c, side.bullets, x + 48, y0 + 166, cw - 96, h - 166 - 40, { size: 24, color: ink(c), dot: col, gap: 26 })
  })
}

/** Rep capacity as pin cards on one route: the route waves across the middle of the slide, each figure's card hangs above or below its pin, joined by a short dotted stem. */
function metricsTrm(c: Ctx, s: C<'metrics'>) {
  mapGrid(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.72) + 40
  const n = s.metrics.length
  const gap = 36, cw = (inner(c) - gap * (n - 1)) / n
  const ry = Math.round((y0 + c.bottom) / 2)
  const band = ry - 50 - y0
  const dNeed = Math.max(0, ...s.metrics.map((m) => (m.detail ? textNeed(c, 'body', [para(m.detail)], cw - 68, 16) + 10 : 0)))
  const chh = Math.min(band, Math.max(220, 176 + dNeed + 30))
  const xs = s.metrics.map((_, i) => c.M + i * (cw + gap) + cw / 2)
  route(c, [[-20, ry + 30], ...xs.map((x, i) => [x, ry + (i % 2 ? 16 : -16)] as Pt), [c.W + 20, ry - 30]], P(c))
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + gap), up = i % 2 === 0
    const py = ry + (i % 2 ? 16 : -16)
    const cy = up ? ry - 50 - chh : ry + 50
    route(c, up ? [[xs[i]!, cy + chh + 6], [xs[i]!, py - 30]] : [[xs[i]!, py + 30], [xs[i]!, cy - 6]], rule(c), { dot: 6, gap: 14 })
    pin(c, xs[i]!, py, up ? P(c) : A(c), { r: 11, ringed: up })
    pinCard(c, x, cy, cw, chh)
    text(c, 'metric', [para(m.value)], x + 34, cy + 24, cw - 68, 92, 72, { weight: 800, min: 36, valign: 'middle', color: up ? teal(c, 3) : orange(c, 3) })
    sub(c, m.label, x + 34, cy + 124, cw - 68, 46, { size: 22, valign: 'top' })
    if (m.detail) body(c, [para(m.detail)], x + 34, cy + 176, cw - 68, chh - 176 - 20, { size: 16, min: 15 })
  })
}

/** Key cities as stops on one route across the slide: a ringed pin at each city, the last an orange destination; the city and its line under its pin. */
function processTrm(c: Ctx, s: C<'process'>) {
  mapGrid(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.72)
  const n = s.steps.length
  const cw = inner(c) / n
  const lh = Math.min(100, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 48, 30))) + 12)
  const dh = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 48, 24))) + 16
  const block = 80 + lh + 12 + dh
  const py = Math.round(Math.max(y0 + 150, Math.min(c.bottom - block, y0 + 150 + (c.bottom - block - y0 - 150) * 0.6)))
  const pts: Pt[] = s.steps.map((_, i) => [c.M + cw * i + cw / 2, py + (i % 2 ? 22 : -22)])
  route(c, [[-20, py + 60], ...pts.slice(0, -1)], P(c))
  route(c, [...pts.slice(-2), [c.W + 20, py - 70]], A(c))
  s.steps.forEach((st, i) => {
    const [x, y] = pts[i]!
    const last = i === n - 1
    pin(c, x, y, last ? A(c) : P(c), { r: last ? 18 : 14, ringed: true })
    caps(c, n2(i), x - 60, y - 96, 120, 36, { align: 'center', color: last ? orange(c, 4.5) : teal(c) })
    const tx = c.M + cw * i + 24, tw = cw - 48
    const ty = py + 80
    sub(c, st.label, tx, ty, tw, lh, { size: 30, align: 'center', valign: 'top' })
    body(c, [para(st.detail)], tx, ty + lh + 12, tw, c.bottom - ty - lh - 12, { size: 24, align: 'center' })
  })
}

/** The quarters down one dotted route at the left of centre: a ringed pin at each, its name on a teal tag, its plan beside it; the heading and the span at the left. */
function timelineTrm(c: Ctx, s: C<'timeline'>) {
  mapGrid(c)
  const lw = 560
  const y1 = head(c, s.title, c.M, c.M, lw)
  const first = s.steps[0]!.label, last = s.steps[s.steps.length - 1]!.label
  sub(c, `${first} → ${last}`, c.M, y1 + 40, lw, 110, { size: 26, color: teal(c) })
  const n = s.steps.length
  const lx = c.M + lw + 140
  const top = c.M + 40, rh = (c.bottom - top) / n
  route(c, [[lx, top - 20], ...s.steps.map((_, i) => [lx + (i % 2 ? 10 : -10), top + i * rh + 34] as Pt), [lx, c.bottom + 40]], P(c))
  const tagF = solid(P(c))
  s.steps.forEach((st, i) => {
    const y = top + i * rh
    const px = lx + (i % 2 ? 10 : -10)
    pin(c, px, y + 34, i === n - 1 ? A(c) : P(c), { r: 12, ringed: true })
    const tx = lx + 70
    const tagW = Math.min(400, Math.max(200, st.label.length * 19 + 70))
    shape(c, i === n - 1 ? solid(orange(c, 3)) : tagF, tx, y + 12, tagW, 46, { radius: 23 })
    caps(c, st.label, tx + 20, y + 12, tagW - 40, 46, { color: onBg(c, i === n - 1 ? solid(orange(c, 3)) : tagF), valign: 'middle' })
    body(c, [para(st.detail)], tx + tagW + 36, y + 8, c.W - c.M - (tx + tagW + 36), rh - 20, { size: 22, color: ink(c), valign: 'top' })
  })
}

/** Strengths, weaknesses, opportunities and threats as the four quarters of a compass: a teal route across and an orange one down, a compass of rings where they meet. */
function swotTrm(c: Ctx, s: C<'swot'>) {
  mapGrid(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.72) + 40
  const cx = c.W / 2, cy = Math.round((y0 + c.bottom) / 2)
  route(c, [[c.M, cy], [cx - 90, cy]], P(c))
  route(c, [[cx + 90, cy], [c.W - c.M, cy]], P(c))
  route(c, [[cx, y0 - 10], [cx, cy - 90]], A(c))
  route(c, [[cx, cy + 90], [cx, c.bottom + 10]], A(c))
  shape(c, c.bodyBg, cx - 76, cy - 76, 152, 152, { shape: 'ellipse', decorative: true })
  shape(c, 'none', cx - 76, cy - 76, 152, 152, { shape: 'ellipse', stroke: rule(c), strokeWidth: 3, decorative: true })
  shape(c, 'none', cx - 50, cy - 50, 100, 100, { shape: 'ellipse', stroke: P(c), strokeWidth: 4, decorative: true })
  shape(c, A(c), cx - 7, cy - 44, 14, 30, { shape: 'triangle', decorative: true })
  pin(c, cx, cy, P(c), { r: 12 })
  const names = [s.labels?.strengths ?? 'Strengths', s.labels?.weaknesses ?? 'Weaknesses', s.labels?.opportunities ?? 'Opportunities', s.labels?.threats ?? 'Threats']
  const lists = [s.strengths, s.weaknesses, s.opportunities, s.threats]
  const qw = inner(c) / 2 - 140, qh = (c.bottom - y0) / 2 - 50
  lists.forEach((items, i) => {
    const right = i % 2 === 1, low = i > 1
    const x = right ? cx + 140 : c.M, y = low ? cy + 50 : y0
    const col = i === 0 || i === 2 ? P(c) : A(c)
    pin(c, x + 12, y + 22, col, { r: 10, ringed: i === 0 || i === 3 })
    sub(c, names[i]!, x + 46, y - 4, qw - 46, 52, { size: 28, valign: 'middle', color: i === 0 || i === 2 ? teal(c) : orange(c, 3) })
    dotList(c, items, x + 46, y + 66, qw - 46, qh - 66, { size: 22, color: ink(c), dot: col, gap: 16 })
  })
}

/** The target: the figure very large and bold in teal at the left, what it is under it, its context as stops on a short dotted route; the picture in a rounded window at the right. */
function bigNumberTrm(c: Ctx, s: C<'big-number'>) {
  mapGrid(c)
  const pw = 600, px = c.W - c.M - pw
  // a meridian: one route down the gap between the words and the window, a pin where it touches the window
  const mx = px - 62
  route(c, [[mx + 10, -10], [mx - 14, c.H * 0.24], [mx + 12, c.H * 0.46], [px, c.H * 0.6]], A(c))
  route(c, [[px, c.H * 0.6], [mx - 10, c.H * 0.76], [mx + 8, c.H + 10]], P(c))
  photoOrPanel(c, px, c.M, pw, c.bottom - c.M, { radius: 300 })
  pin(c, px, c.H * 0.6, P(c), { r: 14, ringed: true })
  const lw = px - c.M - 120
  const y0 = s.title ? head(c, s.title, c.M, c.M, lw, { size: 52, maxH: 130 }) : c.M
  const n = s.context.length
  const listH = n ? n * 96 : 0
  const labelH = Math.min(120, textNeed(c, 'subtitle', [para(s.label)], lw, 28) + 12)
  const vy = y0 + 10, vh = Math.max(160, c.bottom - listH - (n ? 40 : 0) - labelH - 16 - vy)
  text(c, 'metric', [para(s.value)], c.M, vy, lw, vh, 220, { weight: 800, valign: 'middle', min: 80, color: teal(c, 3), tracking: -2 })
  lead(c, s.label, c.M, vy + vh + 4, lw, labelH, { size: 28 })
  if (!n) return
  const ly = c.bottom - listH
  if (n > 1) route(c, [[c.M + 14, ly + 30], [c.M + 14, ly + listH - 66]], rule(c), { dot: 7, gap: 18 })
  s.context.forEach((t, i) => {
    const y = ly + i * 96
    pin(c, c.M + 14, y + 30, i === 0 ? P(c) : A(c), { r: 9, ringed: i === 0 })
    body(c, [para(t)], c.M + 56, y + 6, lw - 56, 84, { size: 22, color: ink(c), min: 16 })
  })
}
const bigFits = (c: Ctx, s: C<'big-number'>) => wide(c) && s.value.length <= 9

/** The sales head's words: the picture in an arch window at the left; an orange quotation mark, the words large and bold at the right, the name on a short route with a pin. */
function quoteTrm(c: Ctx, s: C<'quote'>) {
  // a quote slide sits on the plain surface; this design keeps its warm paper
  shape(c, pal(c).background, 0, 0, c.W, c.H, { decorative: true })
  c.bodyBg = pal(c).background
  mapGrid(c)
  const pw = 600, px = c.M, py = c.M + 20, ph = c.bottom - py
  route(c, [[px + pw - 30, 930], [px + pw + 260, 900], [1300, 950], [1600, 910], [c.W + 10, 950]], A(c))
  photoOrPanel(c, px, py, pw, ph, { arch: true })
  const x = px + pw + 130, w = c.W - c.M - x
  const aH = s.attribution ? 100 : 0
  const qNeed = Math.min(600, textNeed(c, 'quote', [para(s.quote)], w, 50) * 1.08 + 10)
  const markH = 96
  const block = markH + 40 + qNeed + aH
  const top = Math.max(c.M, Math.round((870 - block) / 2) + 20)
  // the quotation mark: two orange teardrops leaning right (drawn, so it is the same in PowerPoint and on screen)
  for (const dx of [0, 74]) shape(c, A(c), x + dx, top, 58, markH, { shape: 'teardrop' as never, rotation: 24, decorative: true })
  const qy = top + markH + 40
  text(c, 'quote', [para(s.quote)], x, qy, w, Math.min(qNeed, 870 - qy - aH), 50, { weight: 700, lineHeight: 1.22, min: 30, valign: 'top', color: ink(c) })
  if (!s.attribution) return
  const ay = qy + Math.min(qNeed, 870 - qy - aH) + 30
  pin(c, x + 14, ay + 30, P(c), { r: 10, ringed: true })
  route(c, [[x + 52, ay + 30], [x + 120, ay + 30]], A(c), { dot: 7, gap: 17 })
  const m = s.attribution.match(/^([^,]{2,50}),\s*(.+)$/)
  const runs = m ? [{ text: m[1]!, bold: true, color: ink(c) }, { text: ` · ${m[2]}`, color: quiet(c) }] : [{ text: s.attribution, bold: true, color: ink(c) }]
  text(c, 'body', [{ runs }], x + 150, ay, w - 150, 60, 20, { min: 18, animate: false, valign: 'middle', color: ink(c) })
}
const quoteFits = (c: Ctx, s: C<'quote'>) => wide(c) && s.quote.length <= 240

export const SET: R5Set = {
  variants: {
    agenda: { 'trm-legend': { draw: agendaTrm, fits: W.fits } },
    'split-image-text': { 'trm-window': { draw: splitTrm, fits: W.fits } },
    matrix: { 'trm-regions': { draw: matrixTrm, fits: W.fits } },
    pillars: { 'trm-tiers': { draw: pillarsTrm, fits: W.fits } },
    chart: { 'trm-quota': { draw: chartTrm, fits: W.fits } },
    table: { 'trm-ledger': { draw: tableTrm, fits: W.fits } },
    comparison: { 'trm-coverage': { draw: comparisonTrm, fits: W.fits } },
    metrics: { 'trm-capacity': { draw: metricsTrm, fits: W.fits } },
    process: { 'trm-cities': { draw: processTrm, fits: W.fits } },
    timeline: { 'trm-quarters': { draw: timelineTrm, fits: W.fits } },
    swot: { 'trm-compass': { draw: swotTrm, fits: W.fits } },
    'big-number': { 'trm-target': { draw: bigNumberTrm, own: true, fits: bigFits } },
    quote: { 'trm-voice': { draw: quoteTrm, own: true, fits: quoteFits } },
  },
  covers: { 'trm-cover': { draw: coverTrm, fits: W.fits } },
}
