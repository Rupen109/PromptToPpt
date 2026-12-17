import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { contentImage, cross, inner, isDark, isPie, keepGround, labelled, lift, mix, n2, onBg, pal, para, parts, picture, polyline, reading, shape, solid, text, textNeed, wideFit, type Ctx, type Cover, type Pt, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 13, Reports (2026-12-18, a FREE DOWNLOAD template): the compositions of one template, none shared with any other.
 *  · CASE ROUNDS (light)  crd-*  a clinical case presentation on clean white: a teal ECG PULSE LINE runs across the top of every slide and beats beside the content (on
 *    the cover it runs along the foot, on the section slide it splits the page, on the timeline each step is a heartbeat), ending in a coral "monitor" dot. Findings sit
 *    on pale-teal case-sheet cards with a teal edge, small medical crosses mark points, vital signs sit in deep-teal monitor tiles, and exactly one coral highlight per
 *    slide (the first finding, the flagged lab value, the cursor). No words of its own: every word comes from the slide.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
const W = { fits: wideFit }
const P = (c: Ctx) => pal(c).primary
const A = (c: Ctx) => pal(c).accent
const ink = (c: Ctx) => pal(c).textPrimary
/** the teal and the coral, lifted until they read on the ground (3:1 for marks and large type, 4.5:1 for small type) */
const teal = (c: Ctx, need = 3, on?: string) => lift(c, P(c), need, on)
const coral = (c: Ctx, need = 3, on?: string) => lift(c, A(c), need, on)
/** headings: the ink with a little teal in it */
const headInk = (c: Ctx) => lift(c, mix(ink(c), P(c), 0.3), 7)
const quiet = (c: Ctx, on?: string) => lift(c, mix(ink(c), on ?? c.bodyBg, 0.3), 5, on)
/** the case sheet: a pale teal card and its edge */
const sheet = (c: Ctx) => mix(c.bodyBg, P(c), isDark(c) ? 0.12 : 0.06)
const rule = (c: Ctx) => mix(ink(c), c.bodyBg, 0.86)
/** the monitor: a deep teal panel (a light design) or a lifted teal panel (a dark one) that white or near-black text reads on */
const deep = (c: Ctx) => solid(isDark(c) ? mix(c.bodyBg, P(c), 0.26) : mix(P(c), '#021614', 0.5))
/** the trace colour on a monitor panel */
const glow = (c: Ctx, fill: string) => mix(fill, onBg(c, fill), 0.55)

// ─────────────────────────── the signature ───────────────────────────

/** one heartbeat (P wave, QRS spike, T wave) with its R peak at x, on a baseline at y */
function beat(x: number, y: number, a: number): Pt[] {
  return [[x - 96, y], [x - 82, y - a * 0.16], [x - 66, y], [x - 30, y], [x - 20, y + a * 0.2], [x - 2, y - a], [x + 14, y + a * 0.44], [x + 26, y], [x + 54, y], [x + 76, y - a * 0.26], [x + 100, y]]
}
/** A pulse line from x0 to x1 on a baseline at y, beating at each of `at`; a coral monitor dot (with a pale halo) at its end when `dot`. Locked decoration. */
function pulse(c: Ctx, x0: number, x1: number, y: number, at: number[], o: { amp?: number; t?: number; color?: string; dot?: boolean; dotColor?: string; on?: string } = {}) {
  const pts: Pt[] = [[x0, y]]
  for (const bx of [...at].sort((a, b) => a - b)) pts.push(...beat(bx, y, o.amp ?? 40))
  pts.push([x1, y])
  polyline(c, pts, o.color ?? teal(c, 2), o.t ?? 5)
  if (o.dot) {
    const dc = o.dotColor ?? coral(c, 2.4, o.on)
    shape(c, mix(o.on ?? c.bodyBg, dc, 0.25), x1 - 20, y - 20, 40, 40, { shape: 'ellipse', decorative: true })
    shape(c, dc, x1 - 10, y - 10, 20, 20, { shape: 'ellipse', decorative: true })
  }
}
/** the pulse across the top of every content slide, beating near the right edge */
const monitor = (c: Ctx) => pulse(c, -12, c.W - c.M, 50, [c.W - c.M - 330], { amp: 32, t: 5, dot: true })

/** small spaced capitals */
const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], Math.round(x), Math.round(y), Math.round(w), Math.round(h), o.size ?? 17, { uppercase: true, tracking: 2.5, weight: 700, min: 14, animate: false, color: o.color ?? teal(c, 4.5), align: o.align ?? 'left', valign: o.valign ?? 'top' })
/** The heading of every content slide: bold, the ink tinted teal, a small teal cross in the margin beside its first line. Returns the y under it. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; kicker?: string | undefined; maxH?: number } = {}): number {
  let top = y
  if (o.kicker) { caps(c, o.kicker, x, top, w, 30, { valign: 'middle' }); top += 44 }
  const size = o.size ?? 58
  const h = Math.round(Math.min(o.maxH ?? size * 2.5, Math.max(size * 1.2, textNeed(c, 'title', [para(title)], w, size) * 1.05 + 6)))
  text(c, 'title', [para(title)], x, top, w, h, size, { weight: 800, lineHeight: 1.08, min: 38, valign: 'top', color: headInk(c), uppercase: false, tracking: -0.5 })
  if (x <= c.M + 4) cross(c, x - 46, top + Math.round(size * 0.62), 26, teal(c, 2))
  return top + h
}
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string } = {}) =>
  text(c, 'heading', [para(t)], Math.round(x), Math.round(y), Math.round(w), Math.round(h), o.size ?? 26, { weight: 700, uppercase: false, tracking: 0, min: 20, animate: false, lineHeight: 1.15, valign: o.valign ?? 'top', align: o.align ?? 'left', color: o.color ?? headInk(c) })
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center' | 'right'; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, Math.round(x), Math.round(y), Math.round(w), Math.round(h), o.size ?? 18, { min: o.min ?? 17, animate: false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.weight ? { weight: o.weight } : {}) })
const note = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' } = {}) =>
  text(c, 'caption', [para(t)], Math.round(x), Math.round(y), Math.round(w), Math.round(h), 18, { min: 15, animate: false, color: o.color ?? quiet(c), valign: 'top', align: o.align ?? 'left' })
const figure = (c: Ctx, t: string, x: number, y: number, w: number, h: number, size: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; min?: number } = {}) =>
  text(c, 'metric', [para(t)], Math.round(x), Math.round(y), Math.round(w), Math.round(h), size, { weight: 800, tracking: -1, lineHeight: 1, min: o.min ?? 36, valign: o.valign ?? 'bottom', align: o.align ?? 'left', color: o.color ?? headInk(c) })
/** the largest size (up to `max`) at which a figure stays on one line in `w` */
function oneLine(c: Ctx, t: string, w: number, max: number, min = 40): number {
  let size = max
  while (size > min && textNeed(c, 'metric', [para(t)], w * 0.88, size) > size * 1.3) size -= 4
  return size
}
/** a round index disc: the fill passed through solid(), its number in the ink that reads on it */
function disc(c: Ctx, cx: number, cy: number, r: number, color: string, label: string, size = 22) {
  const f = solid(color)
  shape(c, f, Math.round(cx - r), Math.round(cy - r), 2 * r, 2 * r, { shape: 'ellipse', animate: 'card' })
  text(c, 'caption', [para(label)], Math.round(cx - r), Math.round(cy - r), 2 * r, 2 * r, size, { color: onBg(c, f), weight: 800, align: 'center', valign: 'middle', min: 14, animate: false, uppercase: false, tracking: 0 })
}
/** a case-sheet card: pale teal, rounded, with a coloured edge at the left (or the top) */
function card(c: Ctx, x: number, y: number, w: number, h: number, edge: string, side: 'left' | 'top' = 'left') {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h)
  const f = sheet(c)
  shape(c, f, x, y, w, h, { radius: 16, animate: 'card' })
  if (side === 'left') shape(c, edge, x, y + 14, 8, h - 28, { radius: 4, animate: false })
  else shape(c, edge, x + 24, y, w - 48, 8, { radius: 4, animate: false })
  return f
}
/** points down a column, each after a small cross; heights follow the words and are shared out when they do not all fit */
function crossList(c: Ctx, items: string[], x: number, y: number, w: number, room: number, o: { size?: number; color?: string; first?: string; gap?: number } = {}) {
  const size = o.size ?? 20, gap = o.gap ?? 22
  const tx = x + 40, tw = w - 40
  const needs = items.map((t) => textNeed(c, 'body', [para(t)], tw, size) + 6)
  const fixed = gap * Math.max(0, items.length - 1)
  const total = needs.reduce((a, b) => a + b, 0) + fixed
  const scale = total > room ? (room - fixed) / Math.max(1, total - fixed) : 1
  let yy = y
  items.forEach((t, i) => {
    const h = Math.max(34, Math.floor(needs[i]! * scale))
    cross(c, x + 12, yy + 19, 20, i === 0 && o.first ? o.first : teal(c, 2))
    body(c, [para(t)], tx, yy, tw, h, { size, color: o.color ?? ink(c) })
    yy += h + gap
  })
  return yy
}
/** a monitor panel: the deep fill, rounded, with a faint grid of lines in it. Returns its fill. */
function screen(c: Ctx, x: number, y: number, w: number, h: number, o: { grid?: number } = {}) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h)
  const f = deep(c)
  shape(c, f, x, y, w, h, { radius: 28, animate: 'card' })
  const g = mix(f, onBg(c, f), 0.1), step = o.grid ?? 60
  for (let gx = x + step; gx < x + w - 20; gx += step) shape(c, g, gx, y + 18, 2, h - 36, { decorative: true })
  for (let gy = y + step; gy < y + h - 20; gy += step) shape(c, g, x + 18, gy, w - 36, 2, { decorative: true })
  return f
}

// ═══════════════════════════ COVERS ═══════════════════════════

/** paints the design's own white ground under a cover (the cover is given the title background otherwise) */
function ground(c: Ctx) {
  const g = pal(c).background
  shape(c, g, 0, 0, c.W, c.H, { decorative: true, z: -100 })
  c.bodyBg = g
}

/**
 * Title: a case file. At the left a kicker tab with a cross, the title very large, its sentence, and the case details as an ID band of labelled cells; at the right the
 * picture in a rounded frame (or, with none, a monitor panel with its trace); the pulse line runs along the foot of the slide, beating under both, to the coral dot.
 */
function coverTitle(c: Ctx, s: Cover) {
  ground(c)
  const ps = parts(s.subtitle)
  const kicker = ps.length >= 2 && ps[0]!.length <= 40 ? ps[0]! : ''
  const rest = kicker ? ps.slice(1) : ps
  const sentence = rest.length && !labelled(rest[0]!) ? rest[0]! : ''
  const cells = (sentence ? rest.slice(1) : rest).slice(0, 4)
  const x = c.M, lw = Math.round(c.W * 0.54)
  const px = Math.round(c.W * 0.62), pw = c.W - c.M - px, py = c.M - 10, ph = c.H - 190 - py
  if (c.photo) {
    shape(c, sheet(c), px - 18, py - 18, pw + 36, ph + 36, { radius: 40, decorative: true })
    picture(c, c.photo, px, py, pw, ph, { radius: 28 })
  } else {
    const f = screen(c, px, py, pw, ph)
    cross(c, px + pw / 2, py + ph * 0.38, Math.min(pw, ph) * 0.34, mix(f, onBg(c, f), 0.85))
    pulse(c, px + 30, px + pw - 50, Math.round(py + ph * 0.78), [px + pw * 0.5], { amp: 70, t: 6, color: glow(c, f), dot: true, on: f })
  }
  // the pulse along the foot
  const fy = c.H - 96
  pulse(c, -12, c.W - c.M, fy, [Math.round(c.W * 0.36), Math.round(c.W * 0.79)], { amp: 46, t: 6, dot: true })
  // the words
  const cellH = cells.length ? 96 : 0
  const tSize = 92
  const tH = Math.round(Math.min(380, Math.max(tSize * 1.15, textNeed(c, 'title', [para(s.title)], lw, tSize) * 1.05 + 8)))
  const sH = sentence ? Math.min(150, textNeed(c, 'subtitle', [para(sentence)], lw, 26) + 12) : 0
  const kH = kicker ? 64 + 34 : 0
  const room = fy - 70 - cellH - (cellH ? 40 : 0) - c.M
  const block = kH + tH + (sH ? 28 + sH : 0)
  let y = Math.round(c.M + Math.max(0, room - block) * 0.4)
  if (kicker) {
    const kw = Math.min(lw, Math.round(kicker.length * 15 + 110))
    const kf = mix(c.bodyBg, P(c), isDark(c) ? 0.2 : 0.1)
    shape(c, kf, x, y, kw, 58, { radius: 29, animate: 'card' })
    cross(c, x + 32, y + 29, 22, coral(c, 2.4, kf))
    caps(c, kicker, x + 58, y, kw - 70, 58, { valign: 'middle', size: 18, color: teal(c, 4.5, kf) })
    y += kH
  }
  text(c, 'title', [para(s.title)], x, y, lw, tH, tSize, { weight: 800, lineHeight: 1.04, min: 52, valign: 'top', color: headInk(c), uppercase: false, tracking: -1.5 })
  y += tH
  if (sentence) text(c, 'subtitle', [para(sentence)], x, y + 28, lw, sH, 26, { min: 20, animate: false, color: quiet(c), weight: 500, valign: 'top' })
  // the ID band
  if (cells.length) {
    const by = fy - 70 - cellH
    const cw = lw / cells.length
    cells.forEach((p, i) => {
      const cx = x + i * cw
      if (i) shape(c, rule(c), Math.round(cx - 1), by + 8, 2, cellH - 16, { decorative: true })
      const lv = labelled(p)
      const ix = cx + (i ? 24 : 0), iw = cw - (i ? 24 : 0) - 12
      if (lv) {
        caps(c, lv[0], ix, by + 4, iw, 30, { size: 16 })
        text(c, 'caption', [para(lv[1])], ix, by + 38, iw, cellH - 40, 20, { min: 15, animate: false, color: ink(c), weight: 600, valign: 'top' })
      } else text(c, 'caption', [para(p)], ix, by, iw, cellH, 20, { min: 15, animate: false, color: ink(c), weight: 600, valign: 'middle' })
    })
  }
}

/** Section: the pulse line splits the page, beating once large at the right; the section name very large above it after a teal cross, its line under it. */
function coverSection(c: Ctx, s: Cover) {
  ground(c)
  const ly = Math.round(c.H * 0.6)
  pulse(c, -12, c.W - c.M, ly, [Math.round(c.W * 0.74)], { amp: 150, t: 7, dot: true })
  const x = c.M + 70, w = Math.round(c.W * 0.56) - x
  const size = 92
  const tH = Math.round(Math.min(ly - 70 - c.M, Math.max(size * 1.15, textNeed(c, 'title', [para(s.title)], w, size) * 1.05 + 8)))
  const ty = ly - 56 - tH
  cross(c, c.M + 20, ty + Math.round(size * 0.6), 40, coral(c, 2.4))
  text(c, 'title', [para(s.title)], x, ty, w, tH, size, { weight: 800, lineHeight: 1.04, min: 48, valign: 'bottom', color: headInk(c), uppercase: false, tracking: -1.5 })
  if (s.subtitle) {
    const sh = Math.min(c.H - ly - 60 - c.M + 20, textNeed(c, 'subtitle', [para(s.subtitle)], w, 26) + 12)
    text(c, 'subtitle', [para(s.subtitle)], x, ly + 56, w, sh, 26, { min: 20, animate: false, color: quiet(c), weight: 500, valign: 'top' })
  }
}

/** Closing: the closing words very large at the left, the contact lines on a case-sheet card (a teal label over each value); a monitor panel at the right with a large
 *  cross and its trace (no picture: the monitor is the art); the pulse along the foot. */
function coverClosing(c: Ctx, s: Cover) {
  ground(c)
  const fy = c.H - 96
  pulse(c, -12, c.W - c.M, fy, [Math.round(c.W * 0.3)], { amp: 46, t: 6, dot: true })
  const px = Math.round(c.W * 0.62), pw = c.W - c.M - px, py = c.M - 10, ph = fy - 90 - py
  const f = screen(c, px, py, pw, ph)
  cross(c, px + pw / 2, py + ph * 0.4, Math.min(pw, ph) * 0.36, mix(f, onBg(c, f), 0.85))
  pulse(c, px + 30, px + pw - 50, Math.round(py + ph * 0.8), [px + pw * 0.5], { amp: 64, t: 6, color: glow(c, f), dot: true, on: f })
  const x = c.M, w = px - 90 - x
  const ps = parts(s.subtitle).slice(0, 4)
  const rh = 100
  const cardH = ps.length ? ps.length * rh + 36 : 0
  const size = 104
  const room = fy - 80 - c.M - (cardH ? cardH + 50 : 0)
  const tH = Math.round(Math.min(room, Math.max(size * 1.15, textNeed(c, 'title', [para(s.title)], w, size) * 1.05 + 8)))
  const ty = Math.round(c.M + Math.max(0, room - tH) * 0.45)
  text(c, 'title', [para(s.title)], x, ty, w, tH, size, { weight: 800, lineHeight: 1.04, min: 52, valign: 'bottom', color: headInk(c), uppercase: false, tracking: -1.5 })
  if (!ps.length) return
  const cy = ty + tH + 50
  const cf = card(c, x, cy, w, cardH, coral(c, 2.4))
  ps.forEach((p, i) => {
    const y = cy + 18 + i * rh
    if (i) shape(c, mix(cf, ink(c), 0.12), x + 40, y, w - 80, 2, { decorative: true })
    const lv = labelled(p)
    if (lv) {
      caps(c, lv[0], x + 40, y + 10, w - 80, 28, { size: 15, color: teal(c, 4.5, cf) })
      text(c, 'caption', [para(lv[1])], x + 40, y + 40, w - 80, rh - 46, 24, { min: 15, animate: false, color: ink(c), weight: 600, valign: 'top' })
    } else text(c, 'caption', [para(p)], x + 40, y, w - 80, rh, 21, { min: 15, animate: false, color: ink(c), weight: 600, valign: 'middle' })
  })
}

function coverCrd(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The case outline: numbered discs threaded on a teal line down each column (a care pathway), each part's name in bold and its line under it, on thin row rules; the
 *  first disc coral. Up to four parts run as full-width rows with the line beside the name. */
function agendaCrd(c: Ctx, s: C<'agenda'>) {
  monitor(c)
  const y0 = head(c, s.title, c.M, c.M + 20, inner(c) * 0.7) + 44
  const n = s.items.length
  const cols = n > 4 ? 2 : 1
  const per = Math.ceil(n / cols)
  const gap = 100
  const cw = (inner(c) - gap * (cols - 1)) / cols
  const room = c.bottom - y0
  const rh = Math.min(cols === 1 ? 190 : 200, room / per)
  const top = Math.round(y0 + Math.max(0, room - rh * per) * 0.3)
  const r = 34
  for (let k = 0; k < cols; k++) {
    const cnt = Math.min(per, n - k * per)
    if (cnt > 1) shape(c, mix(c.bodyBg, P(c), 0.3), Math.round(c.M + k * (cw + gap) + r - 2), Math.round(top + rh / 2), 4, Math.round(rh * (cnt - 1)), { decorative: true })
  }
  s.items.forEach((it, i) => {
    const k = Math.floor(i / per), j = i % per
    const x = c.M + k * (cw + gap), y = top + j * rh
    disc(c, x + r, y + rh / 2, r, i === 0 ? A(c) : P(c), n2(i), 22)
    const tx = x + 2 * r + 34, tw = x + cw - tx
    if (j < Math.min(per, n - k * per) - 1) shape(c, rule(c), Math.round(tx), Math.round(y + rh), Math.round(tw), 2, { decorative: true })
    if (cols === 1 && it.detail) {
      const lw = tw * 0.42
      sub(c, it.label, tx, y + 8, lw - 30, rh - 16, { size: 32, valign: 'middle' })
      body(c, [para(it.detail)], tx + lw, y + 8, tw - lw, rh - 16, { size: 21, valign: 'middle' })
    } else if (it.detail) {
      sub(c, it.label, tx, y + 10, tw, rh / 2 - 6, { size: 32, valign: 'bottom' })
      body(c, [para(it.detail)], tx, y + rh / 2 + 8, tw, rh / 2 - 16, { size: 20, min: 16 })
    } else sub(c, it.label, tx, y, tw, rh, { size: 28, valign: 'middle' })
  })
}

/** History as case-sheet cards in a row: each with a coloured top edge (the first coral), a small cross, its heading and its notes; the intro under the heading. */
function pillarsCrd(c: Ctx, s: C<'pillars'>) {
  monitor(c)
  let y = head(c, s.title, c.M, c.M + 20, inner(c) * 0.72)
  if (s.intro) {
    const ih = Math.min(130, textNeed(c, 'body', [para(s.intro)], inner(c) * 0.78, 22) + 8)
    body(c, [para(s.intro)], c.M, y + 16, inner(c) * 0.78, ih, { size: 22 })
    y += 14 + ih
  }
  const n = s.pillars.length
  const gap = 36
  const cw = (inner(c) - gap * (n - 1)) / n
  const pad = 34
  const hh = Math.min(140, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 2 * pad, 30))) + 8)
  const dh = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 2 * pad, 20))) + 10
  const room = c.bottom - (y + 40)
  const ch = Math.min(room, Math.max(room * 0.6, 40 + 50 + 26 + hh + 16 + dh + 36))
  const T = Math.round(y + 40 + (room - ch) * 0.4)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    const f = card(c, x, T, cw, ch, i === 0 ? coral(c, 2.4) : teal(c, 2), 'top')
    const ring = mix(f, P(c), 0.22)
    shape(c, ring, Math.round(x + pad), T + 40, 50, 50, { shape: 'ellipse', decorative: true })
    cross(c, x + pad + 25, T + 65, 24, i === 0 ? coral(c, 2.4, ring) : teal(c, 2.4, ring))
    sub(c, p.heading, x + pad, T + 116, cw - 2 * pad, hh, { size: 30 })
    body(c, [para(p.detail)], x + pad, T + 116 + hh + 16, cw - 2 * pad, ch - (116 + hh + 16) - 28, { size: 20, color: ink(c) })
  })
}

/** Vital signs on monitor tiles: a row of deep-teal panels, each with the reading's name in small capitals, the figure very large (the first coral), a short trace and
 *  its note. */
function metricsCrd(c: Ctx, s: C<'metrics'>) {
  monitor(c)
  const y0 = head(c, s.title, c.M, c.M + 20, inner(c) * 0.72) + 44
  const n = s.metrics.length
  const gap = 32
  const cw = (inner(c) - gap * (n - 1)) / n
  const pad = 32
  const f = deep(c)
  const on = onBg(c, f)
  const fs = Math.min(...s.metrics.map((m) => oneLine(c, m.value, cw - 2 * pad, 120, 44)))
  const lh = Math.min(80, Math.max(...s.metrics.map((m) => textNeed(c, 'caption', [para(m.label.toUpperCase())], cw - 2 * pad, 17))) + 8)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(170, Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'caption', [para(m.detail)], cw - 2 * pad, 20) : 0))) + 10) : 0
  const vh = Math.round(fs * 1.2)
  const ch = Math.min(c.bottom - y0, Math.max((c.bottom - y0) * 0.72, 34 + lh + 20 + vh + 30 + 60 + (dh ? 20 + dh : 0) + 30))
  const T = Math.round(y0 + Math.max(0, c.bottom - y0 - ch) * 0.4)
  s.metrics.forEach((m, i) => {
    const x = Math.round(c.M + i * (cw + gap))
    screen(c, x, T, cw, ch, { grid: 48 })
    caps(c, m.label, x + pad, T + 34, cw - 2 * pad, lh, { color: mix(on, f, 0.18), size: 17 })
    const vy = T + 34 + lh + 20
    figure(c, m.value, x + pad, vy, cw - 2 * pad, vh, fs, { color: i === 0 ? coral(c, 3, f) : on, valign: 'top', min: 40 })
    const py = Math.max(vy + vh + 40, T + ch - 30 - (dh ? dh + 46 : 0) - 26)
    pulse(c, x + pad, x + cw - pad, py, [x + cw * 0.55], { amp: 26, t: 4, color: i === 0 ? coral(c, 2, f) : glow(c, f) })
    if (m.detail) text(c, 'caption', [para(m.detail)], x + pad, py + 46, cw - 2 * pad, Math.max(30, T + ch - (py + 46) - 24), 20, { min: 15, animate: false, color: mix(on, f, 0.12), valign: 'top' })
  })
}

/** a lab value flagged as out of range: an arrow (↑ ↓), or (H) / (L) */
const flagged = (t: string) => /[↑↓▲▼]|\((?:H|L|high|low)\)/i.test(t)
/** Investigations: the results table on white, the header on a teal band, rows banded in pale teal, and every flagged value (↑ ↓ (H) (L)) lit in pale coral. */
function tableCrd(c: Ctx, s: C<'table'>) {
  monitor(c)
  const y0 = head(c, s.title, c.M, c.M + 20, inner(c) * 0.76) + 48
  const room = c.bottom - y0 - 10
  const weights = s.header.map((_, i) => (i === 0 ? (s.header.length > 3 ? 1.5 : 1.25) : 1))
  const t = fitTable(c, s.header, s.rows, inner(c), room, { max: 40, min: 20, weights })
  const y = y0 + Math.round(Math.max(0, room - t.h) * 0.25)
  const hf = solid(mix(P(c), '#062E2B', isDark(c) ? 0 : 0.25))
  const hl = s.rows.flatMap((r, ri) => r.map((cell, ci) => (ci > 0 && flagged(cell) ? { row: ri, column: ci, fill: mix(A(c), c.bodyBg, isDark(c) ? 0.7 : 0.8) } : null))).filter((x): x is { row: number; column: number; fill: string } => !!x).slice(0, 12)
  c.els.push({ type: 'table', id: c.id(), x: c.M, y, width: inner(c), height: t.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: t.f, columnWidths: t.shares, headerFill: hf, headerColor: onBg(c, hf), rowFill: 'none', altRowFill: sheet(c), textColor: ink(c), borderColor: rule(c), ...(hl.length ? { highlights: hl } : {}), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** A trend on the chart sheet: the takeaway under the heading, the chart on a pale-teal sheet, and a reading column at the right: the latest figure very large, then the
 *  lowest and the highest with their labels after small triangles (the lowest coral). */
function chartCrd(c: Ctx, s: C<'chart'>) {
  monitor(c)
  let y = head(c, s.title, c.M, c.M + 20, inner(c) * 0.76, { size: 54 })
  const tw = inner(c) * 0.72
  const tkh = Math.min(112, textNeed(c, 'body', [para(s.takeaway)], tw, 21) + 8)
  body(c, [para(s.takeaway)], c.M, y + 14, tw, tkh, { size: 21 })
  y += 14 + tkh + 30
  const cw = Math.round(inner(c) * 0.7)
  const f = card(c, c.M, y, cw, c.bottom - y, teal(c, 2))
  const pie = isPie(s)
  const v = s.series[0]?.values ?? []
  const single = s.series.length === 1
  const colors = pie ? s.labels.map((_, i) => (i === 0 ? coral(c, 2) : mix(teal(c, 2), f, [0, 0.3, 0.5, 0.65, 0.15, 0.42][(i - 1) % 6]!))) : s.series.map((_, i) => (i === 0 ? teal(c, 2.4, f) : [coral(c, 2, f), mix(ink(c), f, 0.35), mix(teal(c, 2), f, 0.5)][(i - 1) % 3]!))
  const at = Math.min(v.length, s.labels.length) - 1
  const highlight = single && s.chartType === 'bar' && at >= 0 ? [s.labels[at]!] : undefined
  c.els.push({ type: 'chart', id: c.id(), x: c.M + 36, y: y + 24, width: cw - 60, height: c.bottom - y - 44, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), colors: highlight ? [colors[0]!, coral(c, 2, f)] : colors, legend: (pie ? s.labels.length > 1 : s.series.length > 1) ? 'bottom' : 'none', ...(highlight ? { highlight } : {}), animation: { type: 'zoom', delay: 200, duration: 700 } } as never)
  // the reading column
  const px = c.M + cw + 56, pw = c.W - c.M - px
  if (at < 0 || v[at] === undefined) return
  const idx = pie ? v.indexOf(Math.max(...v)) : at
  let ry = y + 8
  caps(c, pie ? (s.labels[idx] ?? '') : [s.labels[idx] ?? '', s.series.length > 1 ? s.series[0]!.name : ''].filter(Boolean).join(' · '), px, ry, pw, 56, { valign: 'bottom' })
  ry += 66
  const rd = reading(s, v[idx]!)
  figure(c, rd, px, ry, pw, 112, oneLine(c, rd, pw, 92, 40), { valign: 'top' })
  ry += 140
  if (pie || v.length < 3) return
  const lo = v.slice(0, at + 1).indexOf(Math.min(...v.slice(0, at + 1)))
  const hi = v.slice(0, at + 1).indexOf(Math.max(...v.slice(0, at + 1)))
  const rows: [number, boolean][] = [[lo, true], ...(hi !== at && hi !== lo ? [[hi, false] as [number, boolean]] : [])]
  rows.forEach(([k, low], j) => {
    const yy = ry + j * 120
    shape(c, rule(c), px, yy, pw, 2, { decorative: true })
    shape(c, low ? coral(c, 2.4) : teal(c, 2.4), px, yy + 30, 26, 22, { shape: 'triangle', rotation: low ? 180 : 0, decorative: true })
    caps(c, s.labels[k] ?? '', px + 44, yy + 18, pw - 44, 40, { valign: 'middle', color: quiet(c) })
    const rk = reading(s, v[k]!)
    figure(c, rk, px + 44, yy + 58, pw - 44, 54, oneLine(c, rk, pw - 44, 44, 30), { valign: 'top', min: 28, ...(low ? { color: coral(c, 3) } : {}) })
  })
}

/** The differential: four case-sheet cards in a two-by-two grid, each with a numbered disc (the first coral: the leading diagnosis), its name and its points after small
 *  crosses; the axis names, when given, in small capitals beside the grid. */
function matrixCrd(c: Ctx, s: C<'matrix'>) {
  monitor(c)
  const y0 = head(c, s.title, c.M, c.M + 20, inner(c) * 0.76) + 36
  const axisY = s.yLabel ? 40 : 0, axisX = s.xLabel ? 44 : 0
  if (s.yLabel) {
    shape(c, teal(c, 2.4), c.M, y0 + 6, 20, 18, { shape: 'triangle', decorative: true })
    caps(c, s.yLabel, c.M + 32, y0 - 4, inner(c) * 0.5, 36, { valign: 'middle' })
  }
  const gy = y0 + axisY
  const gap = 28
  const cw = (inner(c) - gap) / 2, ch = (c.bottom - axisX - gy - gap) / 2
  const pad = 30
  s.quadrants.slice(0, 4).forEach((q, i) => {
    const x = c.M + (i % 2) * (cw + gap), y = gy + Math.floor(i / 2) * (ch + gap)
    const f = card(c, x, y, cw, ch, i === 0 ? coral(c, 2.4) : mix(c.bodyBg, P(c), 0.45))
    disc(c, x + pad + 26, y + pad + 26, 26, i === 0 ? A(c) : P(c), String(i + 1), 20)
    sub(c, q.heading, x + pad + 72, y + pad - 2, cw - 2 * pad - 72, 58, { size: 30, valign: 'middle' })
    const ly = y + pad + 74
    crossList(c, q.bullets, x + pad, ly, cw - 2 * pad, y + ch - ly - 20, { size: 20, gap: 12 })
    void f
  })
  if (s.xLabel) {
    caps(c, s.xLabel, c.W - c.M - inner(c) * 0.5 - 40, c.bottom - 36, inner(c) * 0.5, 36, { align: 'right', valign: 'middle' })
    shape(c, teal(c, 2.4), c.W - c.M - 20, c.bottom - 27, 20, 18, { shape: 'triangle', rotation: 90, decorative: true })
  }
}

/** The hospital course as a heartbeat: one pulse line across the slide that beats once at every step (the first beat's peak coral), each step's name above its beat and
 *  its note in a column under the line. */
function timelineCrd(c: Ctx, s: C<'timeline'>) {
  const y0 = head(c, s.title, c.M, c.M + 20, inner(c) * 0.72) + 30
  const n = s.steps.length
  const cw = inner(c) / n
  const pad = 16
  const lh = Math.min(110, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 2 * pad, 32))) + 8)
  const dh = Math.min(380, Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 2 * pad, 19))) + 10)
  const amp = 64
  const block = lh + 24 + amp + 34 + 40 + dh
  const T = Math.round(y0 + Math.max(0, c.bottom - y0 - block) * 0.4)
  const ly = T + lh + 24 + amp
  const xs = s.steps.map((_, i) => Math.round(c.M + cw * (i + 0.5)))
  pulse(c, -12, c.W - c.M + 40, ly, xs, { amp, t: 6, dot: false })
  s.steps.forEach((st, i) => {
    const x = c.M + i * cw
    if (i === 0) shape(c, coral(c, 2.4), xs[0]! - 2 - 14, ly - amp - 14, 28, 28, { shape: 'ellipse', animate: 'accent' })
    sub(c, st.label, x + pad, T, cw - 2 * pad, lh, { size: 32, valign: 'bottom', align: 'center', ...(i === 0 ? { color: coral(c, 3) } : {}) })
    body(c, [para(st.detail)], x + pad, ly + 34 + 40, cw - 2 * pad, Math.min(dh, c.bottom - (ly + 74)), { size: 19, align: 'center', min: 16, color: ink(c) })
    if (i) shape(c, rule(c), Math.round(x - 1), ly + 74, 2, Math.max(40, Math.min(dh, c.bottom - ly - 74)), { decorative: true })
  })
}

/** The outcome on the monitor: at the left the heading, what the figure is and the context after small crosses; at the right a monitor panel holding the figure very large
 *  over its trace, ending in the coral dot. */
function bigNumberCrd(c: Ctx, s: C<'big-number'>) {
  keepGround(c)
  monitor(c)
  const px = Math.round(c.W * 0.55), pw = c.W - c.M - px, py = c.M + 20, ph = c.bottom - py
  const f = screen(c, px, py, pw, ph)
  const on = onBg(c, f)
  const fs = oneLine(c, s.value, pw - 100, 220, 80)
  figure(c, s.value, px + 50, py + 60, pw - 100, Math.round(ph * 0.56), fs, { color: on, valign: 'middle', align: 'center', min: 70 })
  pulse(c, px + 40, px + pw - 60, Math.round(py + ph * 0.78), [px + pw * 0.3, px + pw * 0.68], { amp: 54, t: 6, color: glow(c, f), dot: true, on: f })
  const x = c.M, w = px - 80 - x
  let y = s.title ? head(c, s.title, x, c.M + 20, w, { size: 54 }) + 24 : c.M + 20
  const lh = Math.min(170, textNeed(c, 'subtitle', [para(s.label)], w, 28) + 10)
  text(c, 'subtitle', [para(s.label)], x, y, w, lh, 28, { min: 22, animate: false, color: ink(c), weight: 600, valign: 'top' })
  y += lh + 30
  if (s.context.length) {
    shape(c, coral(c, 2.4), x, y, 90, 6, { radius: 3, animate: 'accent' })
    crossList(c, s.context, x, y + 34, w, c.bottom - y - 34, { size: 22, color: quiet(c), gap: 28 })
  }
}

/** Orders: two case-sheet columns, each under a solid header band (the left teal, the right coral) that carries its heading, the points after small crosses. */
function comparisonCrd(c: Ctx, s: C<'comparison'>) {
  monitor(c)
  const y0 = head(c, s.title, c.M, c.M + 20, inner(c) * 0.74) + 44
  const gap = 40
  const cw = (inner(c) - gap) / 2
  const bh = Math.min(120, Math.max(...[s.left, s.right].map((sd) => textNeed(c, 'heading', [para(sd.heading)], cw - 80, 28))) + 40)
  const need = bh + 40 + Math.max(...[s.left, s.right].map((sd) => sd.bullets.reduce((a, t) => a + textNeed(c, 'body', [para(t)], cw - 120, 22) + 6 + 30, 0))) + 20
  const ch = Math.round(Math.min(c.bottom - y0, Math.max((c.bottom - y0) * 0.62, need)))
  ;[s.left, s.right].forEach((sd, k) => {
    const x = Math.round(c.M + k * (cw + gap))
    const f = sheet(c)
    shape(c, f, x, y0, Math.round(cw), ch, { radius: 18, animate: 'card' })
    const band = solid(k === 0 ? mix(P(c), '#062E2B', isDark(c) ? 0 : 0.2) : A(c))
    shape(c, band, x, y0, Math.round(cw), bh, { radius: 18, animate: false })
    shape(c, band, x, y0 + bh - 20, Math.round(cw), 20, { decorative: true })
    cross(c, x + 46, y0 + bh / 2, 26, mix(band, onBg(c, band), 0.9))
    sub(c, sd.heading, x + 80, y0, cw - 110, bh, { size: 28, valign: 'middle', color: onBg(c, band) })
    crossList(c, sd.bullets, x + 40, y0 + bh + 40, cw - 80, ch - bh - 60, { size: 22, gap: 30, ...(k === 1 ? { first: coral(c, 2.4) } : {}) })
  })
}

/** Rounds: the heading and the points at the left (each after a numbered disc, the first coral); the picture at the right in a rounded frame inside a pale-teal bezel. */
function splitCrd(c: Ctx, s: C<'split-image-text'>) {
  monitor(c)
  const pw = Math.round(inner(c) * 0.42)
  const px = c.W - c.M - pw, py = c.M + 20
  shape(c, sheet(c), px - 18, py - 18, pw + 36, c.bottom - py + 36, { radius: 40, decorative: true })
  contentImage(c, s, px, py, pw, c.bottom - py, 26)
  const x = c.M, w = px - 90 - x
  const y0 = head(c, s.title, x, c.M + 20, w, { size: 54 }) + 40
  const n = s.bullets.length
  const needs = s.bullets.map((b) => textNeed(c, 'body', [para(b)], w - 70, 22) + 10)
  const total = needs.reduce((a, b) => a + b, 0) + 26 * (n - 1)
  const room = c.bottom - y0
  const scale = total > room ? (room - 26 * (n - 1)) / Math.max(1, total - 26 * (n - 1)) : 1
  let y = y0 + Math.max(0, room - total) * 0.25
  s.bullets.forEach((b, i) => {
    const h = Math.max(40, Math.floor(needs[i]! * scale))
    disc(c, x + 24, y + 26, 24, i === 0 ? A(c) : P(c), String(i + 1), 18)
    body(c, [para(b)], x + 70, y, w - 70, h, { size: 22, color: i === 0 ? ink(c) : quiet(c), weight: i === 0 ? 600 : 400 })
    y += h + 26
  })
}

/** A consultant's words: the picture tall at the left in a rounded frame, then a large coral quote mark, the words large on a case-sheet card with a teal edge, and the
 *  speaker after a cross under it. */
function quoteCrd(c: Ctx, s: C<'quote'>) {
  keepGround(c)
  monitor(c)
  const top = c.M + 20
  const has = !!c.photo
  const pw = has ? Math.round(inner(c) * 0.32) : 0
  if (has) {
    shape(c, sheet(c), c.M - 18, top - 18, pw + 36, c.bottom - top + 36, { radius: 40, decorative: true })
    picture(c, c.photo!, c.M, top, pw, c.bottom - top, { radius: 26 })
  } else cross(c, c.W - c.M - 150, c.H * 0.52, 260, mix(c.bodyBg, P(c), 0.1))
  const x = has ? c.M + pw + 90 : c.M + 70, w = c.W - c.M - x - (has ? 0 : 260)
  figure(c, '“', x - 6, top - 10, 150, 150, 200, { color: coral(c, 3), valign: 'top', min: 120 })
  const ah = s.attribution ? 120 : 0
  const qy = top + 150
  const qh = c.bottom - qy - ah - 20
  const f = card(c, x - 30, qy - 20, w + 30, qh + 40, teal(c, 2))
  text(c, 'quote', [para(s.quote)], x + 20, qy + 10, w - 50, qh - 20, 48, { weight: 600, lineHeight: 1.2, valign: 'middle', min: 28, color: headInk(c) })
  void f
  if (!s.attribution) return
  const ay = c.bottom - ah + 30
  cross(c, x + 13, ay + 22, 24, teal(c, 2.4))
  const m = s.attribution.match(/^([^,—–]+)[,—–]\s*(.+)$/)
  if (m) {
    text(c, 'caption', [para(m[1]!.trim())], x + 44, ay, w - 44, 44, 22, { min: 16, animate: false, color: ink(c), weight: 800, valign: 'middle' })
    note(c, m[2]!.trim(), x + 44, ay + 46, w - 44, 44)
  } else text(c, 'caption', [para(s.attribution)], x + 44, ay, w - 44, 80, 22, { min: 16, animate: false, color: ink(c), weight: 800, valign: 'top' })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'crd-outline': { draw: agendaCrd, ...W } },
    pillars: { 'crd-history': { draw: pillarsCrd, ...W } },
    metrics: { 'crd-vitals': { draw: metricsCrd, ...W } },
    table: { 'crd-labs': { draw: tableCrd, ...W } },
    chart: { 'crd-trend': { draw: chartCrd, ...W } },
    matrix: { 'crd-differential': { draw: matrixCrd, ...W } },
    timeline: { 'crd-course': { draw: timelineCrd, ...W } },
    'big-number': { 'crd-reading': { draw: bigNumberCrd, own: true, ...W } },
    comparison: { 'crd-orders': { draw: comparisonCrd, ...W } },
    'split-image-text': { 'crd-rounds': { draw: splitCrd, ...W } },
    quote: { 'crd-consult': { draw: quoteCrd, own: true, ...W } },
  },
  covers: { 'crd-chart': { draw: coverCrd, fits: wideFit } },
}
