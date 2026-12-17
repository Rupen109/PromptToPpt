import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { cellFigure, contentImage, isDark, isFigure, isPie, keepGround, labelled, lift, mix, n2, onBg, pal, para, parts, picture, polyline, reading, shape, solid, text, textNeed, wideFit, type Ctx, type Cover, type Pt, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 13, Reports (2026-12-18): the compositions of one template, none shared with any other.
 *  · CLINICAL TRIAL (dark)  ctr-*  a clinical research presentation on graphite: the signature is the RANDOMISATION FORK, one line that splits into two parallel ARMS
 *    (a violet lane and a lime lane) carrying two-tone CAPSULES. A small fork runs along the top of every content slide; the cover is a large one, the process follows
 *    both arms through every step, the comparison stacks the two arms as lanes, figures sit in capsule-shaped read-outs and the pictures in tall capsule frames. One lime
 *    highlight per slide. Every word comes from the slide.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
const Wd = { fits: wideFit }
const P = (c: Ctx) => pal(c).primary
const A = (c: Ctx) => pal(c).accent
const ink = (c: Ctx) => pal(c).textPrimary
const inner = (c: Ctx) => c.W - 2 * c.M
const violet = (c: Ctx, need = 3, on?: string) => lift(c, P(c), need, on)
const lime = (c: Ctx, need = 3, on?: string) => lift(c, A(c), need, on)
const quiet = (c: Ctx, on?: string) => lift(c, mix(ink(c), on ?? c.bodyBg, 0.28), 5, on)
/** a lab panel and its edge */
const panel = (c: Ctx) => mix(c.bodyBg, ink(c), isDark(c) ? 0.06 : 0.035)
const edge = (c: Ctx) => mix(c.bodyBg, P(c), isDark(c) ? 0.3 : 0.35)
/** the two arms' lane colours, and the shared trunk */
const laneV = (c: Ctx) => mix(c.bodyBg, P(c), 0.72)
const laneL = (c: Ctx) => mix(c.bodyBg, A(c), 0.72)
const trunk = (c: Ctx) => mix(c.bodyBg, ink(c), 0.4)

// ─────────────────────────── the signature ───────────────────────────

function ground(c: Ctx) {
  const g = pal(c).background
  shape(c, g, 0, 0, c.W, c.H, { decorative: true, z: -100 })
  c.bodyBg = g
}
/** A two-tone capsule lying flat: the left half in `a`, the right half in `b`, with a rounded seam. Locked decoration. */
function capsule(c: Ctx, x: number, y: number, w: number, h: number, a: string, b: string) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h)
  shape(c, a, x, y, w, h, { radius: Math.round(h / 2), decorative: true })
  shape(c, b, Math.round(x + w / 2 - h / 4), y, Math.round(w / 2 + h / 4), h, { radius: Math.round(h / 2), decorative: true })
}
/** a fork node: a ring on the trunk */
function node(c: Ctx, cx: number, cy: number, r: number, color?: string) {
  shape(c, c.bodyBg, Math.round(cx - r), Math.round(cy - r), 2 * r, 2 * r, { shape: 'ellipse', decorative: true })
  shape(c, 'none', Math.round(cx - r), Math.round(cy - r), 2 * r, 2 * r, { shape: 'ellipse', stroke: color ?? ink(c), strokeWidth: Math.max(3, Math.round(r / 4)), decorative: true })
}
/**
 * The fork: a trunk from x0 at y that splits at fx into two parallel arms `gap` apart running on to x1, with capsules along each arm. Locked decoration.
 * Returns the arms' y.
 */
function fork(c: Ctx, x0: number, fx: number, x1: number, y: number, gap: number, o: { t?: number; caps?: number; capW?: number; capH?: number } = {}) {
  const t = o.t ?? 4, yv = y - gap / 2, yl = y + gap / 2, bend = Math.max(20, Math.min(gap * 0.9, 150))
  polyline(c, [[x0, y], [fx, y]], trunk(c), t)
  polyline(c, [[fx, y], [fx + bend, yv], [x1, yv]], laneV(c), t)
  polyline(c, [[fx, y], [fx + bend, yl], [x1, yl]], laneL(c), t)
  node(c, fx, y, Math.round(t * 2.6), ink(c))
  const k = o.caps ?? 2, cw = o.capW ?? 64, ch = o.capH ?? 26
  for (let i = 0; i < k; i++) {
    const span = x1 - fx - bend - cw - 40
    const cxv = fx + bend + 30 + span * ((i + 0.3) / k), cxl = fx + bend + 30 + span * ((i + 0.75) / k)
    capsule(c, cxv, yv - ch / 2, cw, ch, violet(c, 2), mix(c.bodyBg, ink(c), 0.85))
    capsule(c, cxl, yl - ch / 2, cw, ch, lime(c, 2), mix(c.bodyBg, ink(c), 0.85))
  }
  return { yv, yl }
}
/** the small fork along the top of every content slide */
const arms = (c: Ctx) => fork(c, c.W - c.M - 560, c.W - c.M - 330, c.W + 12, 52, 30, { t: 4, caps: 2, capW: 52, capH: 22 })

const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number; on?: string } = {}) =>
  text(c, 'caption', [para(t)], Math.round(x), Math.round(y), Math.round(w), Math.round(h), o.size ?? 17, { uppercase: true, tracking: 2.5, weight: 700, min: 14, animate: false, color: o.color ?? violet(c, 4.5, o.on), align: o.align ?? 'left', valign: o.valign ?? 'top' })
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; maxH?: number } = {}): number {
  const size = o.size ?? 54
  const h = Math.round(Math.min(o.maxH ?? size * 2.5, Math.max(size * 1.22, textNeed(c, 'title', [para(title)], w, size) * 1.06 + 6)))
  text(c, 'title', [para(title)], Math.round(x), Math.round(y), Math.round(w), h, size, { weight: 600, lineHeight: 1.1, min: 36, valign: 'top', color: ink(c), uppercase: false, tracking: -0.8 })
  return y + h
}
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string } = {}) =>
  text(c, 'heading', [para(t)], Math.round(x), Math.round(y), Math.round(w), Math.round(h), o.size ?? 26, { weight: 600, uppercase: false, tracking: 0, min: 20, animate: false, lineHeight: 1.15, valign: o.valign ?? 'top', align: o.align ?? 'left', color: o.color ?? ink(c) })
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center' | 'right'; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, Math.round(x), Math.round(y), Math.round(w), Math.round(h), o.size ?? 20, { min: o.min ?? 17, animate: false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.weight ? { weight: o.weight } : {}) })
const note = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center'; size?: number; valign?: 'top' | 'middle' } = {}) =>
  text(c, 'caption', [para(t)], Math.round(x), Math.round(y), Math.round(w), Math.round(h), o.size ?? 19, { min: 15, animate: false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left' })
const figure = (c: Ctx, t: string, x: number, y: number, w: number, h: number, size: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; min?: number } = {}) =>
  text(c, 'metric', [para(t)], Math.round(x), Math.round(y), Math.round(w), Math.round(h), size, { weight: 600, tracking: -1.5, lineHeight: 1, min: o.min ?? 36, valign: o.valign ?? 'bottom', align: o.align ?? 'left', color: o.color ?? ink(c) })
function oneLine(c: Ctx, t: string, w: number, max: number, min = 40): number {
  let size = max
  while (size > min && textNeed(c, 'metric', [para(t)], w * 0.88, size) > size * 1.3) size -= 4
  return size
}
/** a lab panel: rounded, with a fine edge */
function lab(c: Ctx, x: number, y: number, w: number, h: number, o: { live?: boolean; radius?: number } = {}) {
  const f = panel(c)
  shape(c, f, Math.round(x), Math.round(y), Math.round(w), Math.round(h), { radius: o.radius ?? 20, stroke: o.live ? lime(c, 2) : edge(c), strokeWidth: 2, animate: 'card' })
  return f
}
/** a solid capsule tag that holds a short text (an index) */
function tag(c: Ctx, x: number, y: number, w: number, h: number, label: string, live = false, size = 20) {
  const f = solid(live ? A(c) : P(c))
  shape(c, f, Math.round(x), Math.round(y), Math.round(w), Math.round(h), { radius: Math.round(h / 2), animate: 'card' })
  text(c, 'caption', [para(label)], Math.round(x), Math.round(y), Math.round(w), Math.round(h), size, { color: onBg(c, f), weight: 800, align: 'center', valign: 'middle', min: 14, animate: false, uppercase: false, tracking: 0 })
}
/** points down a column, each after a small capsule */
function capList(c: Ctx, items: string[], x: number, y: number, w: number, room: number, o: { size?: number; color?: string; gap?: number; first?: boolean; arm?: 'v' | 'l' } = {}) {
  const size = o.size ?? 21, gap = o.gap ?? 24
  const tx = x + 56, tw = w - 56
  const needs = items.map((t) => textNeed(c, 'body', [para(t)], tw, size) + 6)
  const fixed = gap * Math.max(0, items.length - 1)
  const total = needs.reduce((a, b) => a + b, 0) + fixed
  const scale = total > room ? (room - fixed) / Math.max(1, total - fixed) : 1
  let yy = y
  items.forEach((t, i) => {
    const h = Math.max(34, Math.floor(needs[i]! * scale))
    const col = o.arm === 'l' || (o.first && i === 0) ? lime(c, 2.2) : violet(c, 2.2)
    capsule(c, x, yy + 10, 38, 18, col, mix(c.bodyBg, ink(c), 0.7))
    body(c, [para(t)], tx, yy, tw, h, { size, color: o.color ?? ink(c) })
    yy += h + gap
  })
  return yy
}

// ═══════════════════════════ COVERS ═══════════════════════════

/** Title: the large randomisation fork across the right of the slide (the trunk, the node, two arms carrying capsules); at the left the kicker in lime, the title, its
 *  sentence, the subtitle's figures in outlined capsules and the organisation at the foot. */
function coverTitle(c: Ctx, s: Cover) {
  ground(c)
  const ps = parts(s.subtitle)
  const org = ps.length >= 2 && !isFigure(ps[ps.length - 1]!) && ps[ps.length - 1]!.length <= 60 ? ps[ps.length - 1] : undefined
  const rest = org ? ps.slice(0, -1) : ps
  const figs = rest.filter((p) => isFigure(p) && p.length <= 30).slice(0, 3)
  const others = rest.filter((p) => !figs.includes(p))
  const kicker = others.find((p) => p.length <= 40)
  const sentence = others.filter((p) => p !== kicker).join(' · ')
  const fy = Math.round(c.H * 0.5)
  fork(c, Math.round(c.W * 0.58), Math.round(c.W * 0.64), c.W + 12, fy, 340, { t: 8, caps: 2, capW: 130, capH: 52 })
  polyline(c, [[Math.round(c.W * 0.58), fy], [Math.round(c.W * 0.58), c.H + 12]], trunk(c), 8, { joints: false })
  const x = c.M, w = Math.round(c.W * 0.54) - x
  const tSize = 100
  const tH = Math.round(Math.min(400, Math.max(tSize * 1.15, textNeed(c, 'title', [para(s.title)], w, tSize) * 1.06 + 8)))
  const sH = sentence ? Math.min(130, textNeed(c, 'subtitle', [para(sentence)], w, 24) + 12) : 0
  const block = (kicker ? 64 : 0) + tH + (sH ? 26 + sH : 0) + (figs.length ? 50 + 70 : 0)
  let y = Math.max(c.M, Math.round(c.M + (c.bottom - 90 - c.M - block) * 0.45))
  if (kicker) { caps(c, kicker, x, y, w, 36, { color: lime(c, 4.5), size: 19, valign: 'middle' }); y += 64 }
  text(c, 'title', [para(s.title)], x, y, w, tH, tSize, { weight: 600, lineHeight: 1.06, min: 50, valign: 'top', color: ink(c), uppercase: false, tracking: -2 })
  y += tH
  if (sentence) { text(c, 'subtitle', [para(sentence)], x, y + 26, w, sH, 24, { min: 20, animate: false, color: quiet(c), weight: 400, valign: 'top' }); y += 26 + sH }
  if (figs.length) {
    y += 50
    let fx = x
    figs.forEach((f, i) => {
      const fw = Math.min(w - (fx - x), Math.round(f.length * 15 + 70))
      if (fw < 120) return
      shape(c, 'none', fx, y, fw, 66, { radius: 33, stroke: i === 0 ? lime(c, 2.2) : edge(c), strokeWidth: 3, animate: 'card' })
      text(c, 'caption', [para(f)], fx + 20, y, fw - 40, 66, 21, { min: 14, weight: 700, valign: 'middle', align: 'center', color: i === 0 ? lime(c, 4.5) : ink(c), animate: false })
      fx += fw + 18
    })
  }
  if (org) {
    capsule(c, x, c.bottom - 40, 44, 20, violet(c, 2), lime(c, 2))
    text(c, 'caption', [{ runs: [{ text: org, bold: true }] }], x + 64, c.bottom - 60, w - 64, 60, 21, { min: 16, animate: false, valign: 'middle', color: ink(c), uppercase: false, tracking: 0 })
  }
}

/** Section: a fork across the whole slide, splitting under the section name; the name large above the trunk and its line under the lower arm. */
function coverSection(c: Ctx, s: Cover) {
  ground(c)
  const y = Math.round(c.H * 0.56)
  fork(c, -12, Math.round(c.W * 0.62), c.W + 12, y, 140, { t: 7, caps: 2, capW: 110, capH: 44 })
  const x = c.M, w = Math.round(c.W * 0.56)
  const size = 92
  const tH = Math.round(Math.min(y - 60 - c.M, Math.max(size * 1.15, textNeed(c, 'title', [para(s.title)], w, size) * 1.06 + 8)))
  text(c, 'title', [para(s.title)], x, y - 50 - tH, w, tH, size, { weight: 600, lineHeight: 1.05, min: 48, valign: 'bottom', color: ink(c), uppercase: false, tracking: -2 })
  if (s.subtitle) {
    const sh = Math.min(c.H - y - 60 - 40, textNeed(c, 'subtitle', [para(s.subtitle)], w, 26) + 12)
    text(c, 'subtitle', [para(s.subtitle)], x, y + 50, w, sh, 26, { min: 20, animate: false, color: quiet(c), weight: 400, valign: 'top' })
  }
}

/** Closing: the closing words large at the left with the contact lines as capsule rows; at the right the picture in a tall capsule frame on the end of a fork (or the
 *  fork's arms alone). */
function coverClosing(c: Ctx, s: Cover) {
  ground(c)
  const pw = Math.round(c.W * 0.26), px = c.W - c.M - pw, py = c.M - 20, ph = c.H - 2 * c.M + 40
  if (c.photo) {
    fork(c, Math.round(c.W * 0.5), Math.round(c.W * 0.56), px - 30, Math.round(c.H / 2), 220, { t: 6, caps: 1, capW: 90, capH: 36 })
    shape(c, 'none', px - 14, py - 14, pw + 28, ph + 28, { radius: Math.round(pw / 2 + 14), stroke: lime(c, 2.2), strokeWidth: 3, decorative: true })
    picture(c, c.photo, px, py, pw, ph, { radius: Math.round(pw / 2) })
  } else fork(c, Math.round(c.W * 0.5), Math.round(c.W * 0.58), c.W + 12, Math.round(c.H / 2), 260, { t: 7, caps: 2, capW: 120, capH: 48 })
  const x = c.M, w = Math.round(c.W * 0.44) - x
  const ps = parts(s.subtitle).slice(0, 4)
  const rh = 92, gap = 14
  const listH = ps.length ? ps.length * (rh + gap) - gap : 0
  const size = 100
  const room = c.bottom - c.M - (listH ? listH + 50 : 0)
  const tH = Math.round(Math.min(room, Math.max(size * 1.15, textNeed(c, 'title', [para(s.title)], w, size) * 1.06 + 8)))
  const y0 = Math.round(c.M + Math.max(0, room - tH) * 0.4)
  text(c, 'title', [para(s.title)], x, y0, w, tH, size, { weight: 600, lineHeight: 1.04, min: 52, valign: 'bottom', color: ink(c), uppercase: false, tracking: -2 })
  ps.forEach((p, i) => {
    const y = y0 + tH + 50 + i * (rh + gap)
    const f = panel(c)
    shape(c, f, x, y, w, rh, { radius: rh / 2, stroke: i === 0 ? lime(c, 2) : edge(c), strokeWidth: 2, animate: 'card' })
    const lv = labelled(p)
    if (lv) {
      caps(c, lv[0], x + 44, y + 12, w - 88, 28, { size: 15, color: i === 0 ? lime(c, 4.5, f) : violet(c, 4.5, f), on: f })
      text(c, 'caption', [para(lv[1])], x + 44, y + 42, w - 88, rh - 48, 22, { min: 15, animate: false, color: ink(c), weight: 600, valign: 'top' })
    } else text(c, 'caption', [para(p)], x + 44, y, w - 88, rh, 22, { min: 15, animate: false, color: ink(c), weight: 600, valign: 'middle' })
  })
}

function coverCtr(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The contents as lanes: one row per part across the slide on a thin lane, its number in a capsule tag at the left (the first lime), the name and its line along the lane. */
function agendaCtr(c: Ctx, s: C<'agenda'>) {
  arms(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.62) + 40
  const n = s.items.length
  const rh = Math.min(130, (c.bottom - y0) / n)
  const T = Math.round(y0 + Math.max(0, c.bottom - y0 - rh * n) * 0.35)
  s.items.forEach((it, i) => {
    const y = T + i * rh
    shape(c, i === 0 ? lime(c, 2) : mix(c.bodyBg, ink(c), 0.16), c.M + 150, Math.round(y + rh - 2), inner(c) - 150, 2, { decorative: true })
    tag(c, c.M, y + rh / 2 - 26, 110, 52, n2(i), i === 0, 21)
    const lw = it.detail ? inner(c) * 0.38 : inner(c) - 150
    sub(c, it.label, c.M + 150, y, lw, rh - 6, { size: Math.min(30, rh * 0.36), valign: 'middle', ...(i === 0 ? { color: lime(c, 4.5) } : {}) })
    if (it.detail) note(c, it.detail, c.M + 150 + lw + 40, y, inner(c) - 150 - lw - 40, rh - 6, { size: 21, valign: 'middle' })
  })
}

/** The rationale as lab panels in a row: each with a capsule (the first lime), its heading and its text; the intro above. */
function pillarsCtr(c: Ctx, s: C<'pillars'>) {
  arms(c)
  let y = head(c, s.title, c.M, c.M, inner(c) * 0.62)
  if (s.intro) {
    const ih = Math.min(130, textNeed(c, 'body', [para(s.intro)], inner(c) * 0.72, 21) + 8)
    body(c, [para(s.intro)], c.M, y + 16, inner(c) * 0.72, ih, { size: 21 })
    y += 16 + ih
  }
  const n = s.pillars.length
  const gap = 32
  const cw = (inner(c) - gap * (n - 1)) / n
  const pad = 36
  const hh = Math.min(140, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 2 * pad, 28))) + 8)
  const dh = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 2 * pad, 20))) + 10
  const room = c.bottom - (y + 44)
  const ch = Math.min(room, Math.max(room * 0.62, 40 + 44 + 34 + hh + 14 + dh + 36))
  const T = Math.round(y + 44 + (room - ch) * 0.4)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    lab(c, x, T, cw, ch, { live: i === 0 })
    capsule(c, x + pad, T + 40, 84, 36, i === 0 ? lime(c, 2) : violet(c, 2), mix(c.bodyBg, ink(c), 0.8))
    sub(c, p.heading, x + pad, T + 40 + 36 + 34, cw - 2 * pad, hh, { size: 28 })
    body(c, [para(p.detail)], x + pad, T + 110 + hh + 14, cw - 2 * pad, ch - (110 + hh + 14) - 24, { size: 20, color: ink(c) })
  })
}

/** The design followed through both arms: a node for every step on one line, the stretch between two nodes run as two parallel arms (violet and lime), each step's name
 *  above its node and its note under it; the first node lime. */
function processCtr(c: Ctx, s: C<'process'>) {
  arms(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.62) + 30
  const n = s.steps.length
  const cw = inner(c) / n
  const pad = 14
  const lh = Math.min(110, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 2 * pad, 32))) + 8)
  const dh = Math.min(320, Math.max(...s.steps.map((st) => textNeed(c, 'caption', [para(st.detail)], cw - 2 * pad, 23))) + 10)
  const block = lh + 30 + 60 + 30 + dh
  const T = Math.round(y0 + Math.max(0, c.bottom - y0 - block) * 0.4)
  const ly = T + lh + 30 + 30
  const xs = s.steps.map((_, i) => Math.round(c.M + cw * (i + 0.5)))
  polyline(c, [[-12, ly], [xs[0]!, ly]], trunk(c), 5)
  for (let i = 0; i < n - 1; i++) {
    const a = xs[i]!, b = xs[i + 1]!, d = 16
    polyline(c, [[a, ly], [a + 30, ly - d], [b - 30, ly - d], [b, ly]], laneV(c), 5)
    polyline(c, [[a, ly], [a + 30, ly + d], [b - 30, ly + d], [b, ly]], laneL(c), 5)
  }
  polyline(c, [[xs[n - 1]!, ly], [c.W + 12, ly]], trunk(c), 5)
  s.steps.forEach((st, i) => {
    const x = c.M + i * cw + pad, w = cw - 2 * pad
    const f = solid(i === 0 ? A(c) : P(c))
    shape(c, f, xs[i]! - 30, ly - 30, 60, 60, { shape: 'ellipse', animate: 'card' })
    text(c, 'caption', [para(String(i + 1))], xs[i]! - 30, ly - 30, 60, 60, 22, { color: onBg(c, f), weight: 800, align: 'center', valign: 'middle', min: 14, animate: false })
    sub(c, st.label, x, T, w, lh, { size: 32, align: 'center', valign: 'bottom', ...(i === 0 ? { color: lime(c, 4.5) } : {}) })
    note(c, st.detail, x, ly + 60, w, Math.min(dh, c.bottom - ly - 60), { align: 'center', size: 23 })
  })
}

/** The two arms as two lanes stacked: each a lab panel with its arm's lane line and capsule at the left, its heading, and its points in two columns (the lower arm lime). */
function comparisonCtr(c: Ctx, s: C<'comparison'>) {
  arms(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.62) + 40
  const gap = 30
  const lh = (c.bottom - y0 - gap) / 2
  ;[s.left, s.right].forEach((sd, k) => {
    const y = y0 + k * (lh + gap)
    lab(c, c.M, y, inner(c), lh, { live: k === 1 })
    const col = k === 0 ? violet(c, 2) : lime(c, 2)
    shape(c, col, c.M + 28, Math.round(y + 28), 8, Math.round(lh - 56), { radius: 4, animate: false })
    const hw = Math.round(inner(c) * 0.26)
    capsule(c, c.M + 64, y + 34, 74, 30, col, mix(c.bodyBg, ink(c), 0.8))
    sub(c, sd.heading, c.M + 64, y + 82, hw - 70, lh - 110, { size: 30, color: k === 0 ? violet(c, 4.5) : lime(c, 4.5) })
    const bx = c.M + hw + 30, bw = inner(c) - hw - 60
    const cols = sd.bullets.length > 3 ? 2 : 1
    const per = Math.ceil(sd.bullets.length / cols)
    const colW = (bw - 40 * (cols - 1)) / cols
    for (let j = 0; j < cols; j++) capList(c, sd.bullets.slice(j * per, (j + 1) * per), bx + j * (colW + 40), y + 34, colW, lh - 60, { size: 20, gap: 18, arm: k === 0 ? 'v' : 'l' })
  })
}

/** the cell to light: the last figure column's total row, else its largest figure */
function limeCell(s: C<'table'>): { row: number; column: number } | null {
  const cols = s.header.map((_, i) => i).filter((i) => i > 0 && s.rows.filter((r) => cellFigure(r[i] ?? '') !== null).length >= Math.max(2, s.rows.length - 1))
  if (!cols.length) return null
  const col = cols[cols.length - 1]!
  const total = s.rows.findIndex((r) => /^(total|overall|all)\b/i.test((r[0] ?? '').trim()))
  if (total >= 0) return { row: total, column: col }
  const vals = s.rows.map((r) => cellFigure(r[col] ?? '') ?? Number.NaN)
  const best = vals.reduce((bi, x, i) => (Number.isFinite(x) && (bi < 0 || x > vals[bi]!) ? i : bi), -1)
  return best >= 0 ? { row: best, column: col } : null
}
/** A results table on a lab panel: the header on a violet band, quiet banded rows, one lime cell (a total, or the largest figure of the last figure column). */
function tableCtr(c: Ctx, s: C<'table'>) {
  arms(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.66) + 40
  const f = lab(c, c.M, y0, inner(c), c.bottom - y0)
  const room = c.bottom - y0 - 60
  const weights = s.header.map((_, i) => (i === 0 ? (s.header.length > 3 ? 1.5 : 1.3) : 1))
  const t = fitTable(c, s.header, s.rows, inner(c) - 60, room, { max: 38, min: 20, weights })
  const y = y0 + 30 + Math.round(Math.max(0, room - t.h) * 0.3)
  const hf = solid(mix(P(c), c.bodyBg, isDark(c) ? 0.45 : 0.15))
  const hl = limeCell(s)
  c.els.push({ type: 'table', id: c.id(), x: c.M + 30, y, width: inner(c) - 60, height: t.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: t.f, columnWidths: t.shares, headerFill: hf, headerColor: onBg(c, hf), rowFill: 'none', altRowFill: mix(f, ink(c), 0.05), textColor: ink(c), borderColor: mix(f, ink(c), 0.14), ...(hl ? { highlights: [{ ...hl, fill: mix(A(c), f, 0.6) }] } : {}), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** Read-outs: the figures in capsule-shaped panels in a two-by-two grid (a row when there are fewer), the figure at the left, its name and note at the right; the first
 *  capsule lime-edged with its figure in lime. */
function metricsCtr(c: Ctx, s: C<'metrics'>) {
  arms(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.62) + 50
  const n = s.metrics.length
  const cols = n === 3 ? 3 : 2, rows = Math.ceil(n / cols)
  const gx = 36, gy = 32
  const cw = (inner(c) - gx * (cols - 1)) / cols
  const ch = Math.min(cols === 3 ? 360 : 240, (c.bottom - y0 - gy * (rows - 1)) / rows)
  const T = Math.round(y0 + Math.max(0, c.bottom - y0 - rows * ch - (rows - 1) * gy) * 0.4)
  const vw = cols === 3 ? cw - 100 : cw * 0.42
  const fs = Math.min(...s.metrics.map((m) => oneLine(c, m.value, vw, cols === 3 ? 104 : 96, 40)))
  s.metrics.forEach((m, i) => {
    const x = c.M + (i % cols) * (cw + gx), y = T + Math.floor(i / cols) * (ch + gy)
    const f = lab(c, x, y, cw, ch, { live: i === 0, radius: Math.round(Math.min(ch, 200) / 2) })
    if (cols === 3) {
      figure(c, m.value, x + 50, y + 40, cw - 100, Math.round(fs * 1.2), fs, { valign: 'top', align: 'center', color: i === 0 ? lime(c, 3, f) : ink(c) })
      sub(c, m.label, x + 50, y + 50 + fs * 1.2, cw - 100, 70, { size: 24, align: 'center', color: violet(c, 4.5, f) })
      if (m.detail) note(c, m.detail, x + 50, y + 130 + fs * 1.2, cw - 100, ch - 150 - fs * 1.2, { align: 'center' })
      return
    }
    figure(c, m.value, x + 70, y, vw, ch, fs, { valign: 'middle', color: i === 0 ? lime(c, 3, f) : ink(c) })
    const tx = x + 70 + vw + 30, tw = cw - (tx - x) - 70
    const lh = Math.min(ch * 0.45, textNeed(c, 'heading', [para(m.label)], tw, 26) + 6)
    const dh = m.detail ? Math.min(ch - lh - 50, textNeed(c, 'caption', [para(m.detail)], tw, 19) + 6) : 0
    const ty = y + Math.max(20, (ch - lh - (dh ? dh + 8 : 0)) / 2)
    sub(c, m.label, tx, ty, tw, lh, { size: 26, color: violet(c, 4.5, f) })
    if (m.detail) note(c, m.detail, tx, ty + lh + 8, tw, dh)
  })
}

/** Results: the chart on a lab panel at the left; at the right the final reading of each arm (series) in a capsule read-out in its colour, the first lime. */
function chartCtr(c: Ctx, s: C<'chart'>) {
  arms(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.62)
  const tkh = Math.min(110, textNeed(c, 'body', [para(s.takeaway)], inner(c) * 0.66, 21) + 8)
  body(c, [para(s.takeaway)], c.M, y0 + 14, inner(c) * 0.66, tkh, { size: 21 })
  const y = y0 + 14 + tkh + 30
  const rw = Math.round(inner(c) * 0.26)
  const cw = inner(c) - rw - 40
  const f = lab(c, c.M, y, cw, c.bottom - y)
  const pie = isPie(s)
  const colors = pie ? s.labels.map((_, i) => (i === 0 ? lime(c, 2, f) : mix(violet(c, 2, f), f, [0, 0.3, 0.5, 0.65, 0.15, 0.42][(i - 1) % 6]!))) : s.series.map((_, i) => [lime(c, 2.4, f), violet(c, 2.4, f), mix(ink(c), f, 0.4), mix(violet(c, 2, f), f, 0.5)][i % 4]!)
  c.els.push({ type: 'chart', id: c.id(), x: c.M + 30, y: y + 24, width: cw - 60, height: c.bottom - y - 44, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), colors, legend: (pie ? s.labels.length > 1 : s.series.length > 1) ? 'bottom' : 'none', animation: { type: 'zoom', delay: 200, duration: 700 } } as never)
  const rx = c.W - c.M - rw
  const rows = pie ? s.labels.slice(0, 4).map((l, i) => ({ name: l, v: s.series[0]?.values[i] })) : s.series.slice(0, 4).map((sr) => ({ name: sr.name, v: sr.values[Math.min(sr.values.length, s.labels.length) - 1] }))
  const at = Math.min(s.series[0]?.values.length ?? 0, s.labels.length) - 1
  if (!pie && at >= 0) caps(c, s.labels[at] ?? '', rx, y, rw, 40, { valign: 'middle' })
  const rh = Math.min(170, (c.bottom - y - 60) / Math.max(1, rows.length))
  rows.forEach((r, i) => {
    if (r.v === undefined) return
    const yy = y + 60 + i * rh
    const pf = panel(c)
    shape(c, pf, rx, yy, rw, rh - 20, { radius: Math.round((rh - 20) / 2), stroke: i === 0 ? lime(c, 2) : edge(c), strokeWidth: 2, animate: 'card' })
    capsule(c, rx + 30, yy + (rh - 20) / 2 - 11, 44, 22, colors[i] ?? violet(c, 2), mix(c.bodyBg, ink(c), 0.75))
    const rd = reading(s, r.v)
    figure(c, rd, rx + 92, yy + 14, rw - 130, (rh - 20) * 0.55, oneLine(c, rd, rw - 130, 52, 28), { valign: 'bottom', min: 26, color: i === 0 ? lime(c, 3, pf) : ink(c) })
    text(c, 'caption', [para(r.name)], rx + 92, yy + 14 + (rh - 20) * 0.55, rw - 130, (rh - 20) * 0.45 - 20, 17, { min: 14, animate: false, color: quiet(c, pf), valign: 'top' })
  })
}

/** The primary endpoint: the figure very large in lime inside an outlined capsule, what it is under it, the context as three short lanes at the right after small capsules. */
function bigNumberCtr(c: Ctx, s: C<'big-number'>) {
  keepGround(c)
  arms(c)
  const x = c.M
  let y = c.M
  if (s.title) y = head(c, s.title, x, y, inner(c) * 0.62, { size: 50 }) + 40
  const lw = Math.round(inner(c) * (s.context.length ? 0.55 : 1))
  const fs = oneLine(c, s.value, lw - 140, 210, 80)
  const ch = Math.round(fs * 1.4)
  const lh = Math.min(170, textNeed(c, 'subtitle', [para(s.label)], lw, 26) + 10)
  const T = Math.round(y + Math.max(0, c.bottom - y - ch - 40 - lh) * 0.4)
  shape(c, 'none', x, T, lw, ch, { radius: Math.round(ch / 2), stroke: lime(c, 2.2), strokeWidth: 5, animate: 'card' })
  figure(c, s.value, x + 70, T, lw - 140, ch, fs, { color: lime(c, 3), align: 'center', valign: 'middle', min: 70 })
  text(c, 'subtitle', [para(s.label)], x, T + ch + 40, lw, lh, 26, { min: 20, animate: false, color: ink(c), weight: 500, valign: 'top' })
  if (!s.context.length) return
  const cx = x + lw + 90
  capList(c, s.context, cx, T + 10, c.W - c.M - cx, c.bottom - T - 10, { size: 22, gap: 40 })
}

/** Milestones on the two arms: the arms run across the slide; the milestones sit on them by turns (violet above, lime below) as capsule tags with their names, their
 *  notes beside the tags. */
function timelineCtr(c: Ctx, s: C<'timeline'>) {
  arms(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.62) + 40
  const n = s.steps.length
  const cw = inner(c) / n
  const pad = 14
  const dh = Math.min(230, Math.max(...s.steps.map((st) => textNeed(c, 'caption', [para(st.detail)], cw * 1.6 - 2 * pad, 19))) + 10)
  const mid = Math.round(y0 + (c.bottom - y0) / 2)
  const gap = 90
  const yv = mid - gap / 2, yl = mid + gap / 2
  polyline(c, [[-12, mid], [c.M, mid], [c.M + 40, yv], [c.W + 12, yv]], laneV(c), 6)
  polyline(c, [[c.M, mid], [c.M + 40, yl], [c.W + 12, yl]], laneL(c), 6)
  node(c, c.M, mid, 16)
  s.steps.forEach((st, i) => {
    const up = i % 2 === 0
    const cx = Math.round(c.M + 80 + ((inner(c) - 80) * (i + 0.5)) / n)
    const tw = Math.min(cw * 0.95, Math.max(140, st.label.length * 15 + 60))
    tag(c, cx - tw / 2, (up ? yv : yl) - 26, tw, 52, st.label, i === 0, 19)
    const w = Math.min(cw * 1.6, 2 * Math.min(cx - c.M, c.W - c.M - cx)) - 2 * pad
    if (up) note(c, st.detail, cx - w / 2, yv - 46 - dh, w, dh, { align: 'center', color: ink(c), size: 19 })
    else note(c, st.detail, cx - w / 2, yl + 46, w, dh, { align: 'center', color: ink(c), size: 19 })
  })
}

/** At the sites: the heading and the points after small capsules at the left; the picture in a tall capsule frame at the right, with a lime ring round it. */
function splitCtr(c: Ctx, s: C<'split-image-text'>) {
  arms(c)
  const pw = Math.round(inner(c) * 0.32)
  const px = c.W - c.M - pw, py = c.M + 40, ph = c.bottom - py
  shape(c, 'none', px - 14, py - 14, pw + 28, ph + 28, { radius: Math.round(pw / 2 + 14), stroke: edge(c), strokeWidth: 3, decorative: true })
  contentImage(c, s, px, py, pw, ph, Math.round(pw / 2))
  const x = c.M, w = px - 100 - x
  const y0 = head(c, s.title, x, c.M, w, { size: 52 }) + 44
  const need = s.bullets.reduce((a, b) => a + textNeed(c, 'body', [para(b)], w - 56, 22) + 6, 0) + 30 * (s.bullets.length - 1)
  capList(c, s.bullets, x, Math.round(y0 + Math.max(0, c.bottom - y0 - need) * 0.3), w, c.bottom - y0, { size: 22, gap: 30, first: true })
}

/** The investigator's words: the picture in a tall capsule frame at the left (a lime ring), the words large at the right after a two-tone capsule, the speaker under them. */
function quoteCtr(c: Ctx, s: C<'quote'>) {
  keepGround(c)
  arms(c)
  const has = !!c.photo
  const pw = has ? Math.round(inner(c) * 0.26) : 0
  const py = c.M + 20, ph = c.bottom - py
  if (has) {
    shape(c, 'none', c.M - 14, py - 14, pw + 28, ph + 28, { radius: Math.round(pw / 2 + 14), stroke: lime(c, 2.2), strokeWidth: 3, decorative: true })
    picture(c, c.photo!, c.M, py, pw, ph, { radius: Math.round(pw / 2) })
  }
  const x = has ? c.M + pw + 120 : c.M + 60, w = c.W - c.M - x
  capsule(c, x, py + 40, 120, 48, violet(c, 2), lime(c, 2))
  const ah = s.attribution ? 120 : 0
  text(c, 'quote', [para(s.quote)], x, py + 130, w, c.bottom - py - 130 - ah - 20, 52, { weight: 500, lineHeight: 1.2, valign: 'middle', min: 28, color: ink(c) })
  if (!s.attribution) return
  const ay = c.bottom - ah + 20
  const m = s.attribution.match(/^([^,—–]+)[,—–]\s*(.+)$/)
  text(c, 'caption', [para(m ? m[1]!.trim() : s.attribution)], x, ay, w, 44, 23, { min: 16, animate: false, color: ink(c), weight: 700, valign: 'top' })
  if (m) note(c, m[2]!.trim(), x, ay + 46, w, 44, { color: lime(c, 4.5) })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'ctr-protocol': { draw: agendaCtr, ...Wd } },
    pillars: { 'ctr-rationale': { draw: pillarsCtr, ...Wd } },
    process: { 'ctr-design': { draw: processCtr, ...Wd } },
    comparison: { 'ctr-arms': { draw: comparisonCtr, ...Wd } },
    table: { 'ctr-results': { draw: tableCtr, ...Wd } },
    metrics: { 'ctr-readout': { draw: metricsCtr, ...Wd } },
    chart: { 'ctr-plot': { draw: chartCtr, ...Wd } },
    'big-number': { 'ctr-endpoint': { draw: bigNumberCtr, own: true, ...Wd } },
    timeline: { 'ctr-milestones': { draw: timelineCtr, ...Wd } },
    'split-image-text': { 'ctr-site': { draw: splitCtr, ...Wd } },
    quote: { 'ctr-investigator': { draw: quoteCtr, own: true, ...Wd } },
  },
  covers: { 'ctr-fork': { draw: coverCtr, fits: wideFit } },
}
