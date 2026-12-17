import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { contentImage, contrastRatio, fmt, inkOn, inner, mix, n2, onBg, pal, para, picture, seriesStats, shape, solid, text, textNeed, withUnit, type Ctx, type Cover, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 11, Technology (2026-12-17, a FREE DOWNLOAD template): the compositions of one template, none shared with any other (docs/TEMPLATE_REDESIGN_PLAN.md "Round 4" to "Round 7").
 *  · CIRCUIT (dark)  cir-*  a printed circuit board: a teal-black ground, copper-teal TRACES that run in right angles from the slide's edges and end in round PADS (a ring
 *    with a drilled hole) as the signature on every slide. Content sits on "chips": dark rounded packages with short pins along their edges. Numbers sit in solid round
 *    pads; exactly one amber "live" signal per slide (a pad, a trace, a figure). Pictures sit in a socket frame that the traces plug into. No grid, no arrows, no words of
 *    its own: every word comes from the slide.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
const wide = (c: Ctx) => c.W >= c.H * 1.6
const W = { fits: wide }
const isDarkBg = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
const P = (c: Ctx) => pal(c).primary
const A = (c: Ctx) => pal(c).accent
const ink = (c: Ctx) => pal(c).textPrimary
/** a colour moved toward the ink until it reads at `need` on `on` (default: the ground) */
function lift(c: Ctx, hex: string, need: number, on?: string): string {
  const bg = on ?? c.bodyBg
  let x = hex
  for (let i = 0; i < 16 && contrastRatio(x, bg) < need; i++) x = mix(x, ink(c), 0.12)
  return x
}
/** the teal of readings and kickers, and the amber of the one live signal */
const teal = (c: Ctx, need = 3, on?: string) => lift(c, P(c), need, on)
const amber = (c: Ctx, need = 3, on?: string) => lift(c, A(c), need, on)
const quiet = (c: Ctx) => mix(ink(c), c.bodyBg, 0.28)
/** the copper of the traces: the teal sunk into the ground */
const copper = (c: Ctx) => mix(c.bodyBg, P(c), isDarkBg(c) ? 0.3 : 0.36)
/** the bright ring of a pad */
const bright = (c: Ctx) => mix(c.bodyBg, P(c), isDarkBg(c) ? 0.64 : 0.7)
/** the face of a chip and its edge */
const chipF = (c: Ctx) => mix(c.bodyBg, P(c), isDarkBg(c) ? 0.075 : 0.05)
const edge = (c: Ctx) => mix(c.bodyBg, P(c), isDarkBg(c) ? 0.4 : 0.45)
/** the parts of a subtitle written with separators ("Technology overview · 46 engineers · Arcline") */
const parts = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)
const isFigure = (p: string) => /^[+−-]?[₹$€£]?\d/.test(p)
const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'

// ═══════════════════════════ THE SIGNATURE ═══════════════════════════

/** The ground: the board itself, a faint teal sheen from the top left into the teal-black. Locked decoration. */
function board(c: Ctx) {
  const g = c.bodyBg
  shape(c, g, 0, 0, c.W, c.H, { decorative: true, z: -95, gradient: { from: mix(g, P(c), isDarkBg(c) ? 0.07 : 0.05), to: g, angle: 150 } })
}
/** a quote or big-number slide is given the lighter surface; this design keeps its board on every slide */
function keepBoard(c: Ctx) {
  const g = pal(c).background
  if (c.bodyBg !== g) { shape(c, g, 0, 0, c.W, c.H, { decorative: true, z: -100 }); c.bodyBg = g }
}

type Pt = readonly [number, number]
/** A trace: straight runs joined at right angles (each leg a filled bar, so PowerPoint keeps it crisp at any size). Locked decoration. */
function trace(c: Ctx, pts: Pt[], o: { color?: string; w?: number } = {}) {
  const col = o.color ?? copper(c), t = o.w ?? 4, h = t / 2
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1]!, [x1, y1] = pts[i]!
    if (Math.round(y0) === Math.round(y1)) { if (Math.round(x0) !== Math.round(x1)) shape(c, col, Math.round(Math.min(x0, x1) - h), Math.round(y0 - h), Math.round(Math.abs(x1 - x0) + t), t, { decorative: true }) }
    else shape(c, col, Math.round(x0 - h), Math.round(Math.min(y0, y1) - h), t, Math.round(Math.abs(y1 - y0) + t), { decorative: true })
  }
}
/** A pad: a round copper ring with its drilled hole (the hole is the colour under it). Locked decoration. */
function pad(c: Ctx, cx: number, cy: number, r: number, o: { color?: string; on?: string; hole?: boolean } = {}) {
  shape(c, o.color ?? bright(c), Math.round(cx - r), Math.round(cy - r), Math.round(2 * r), Math.round(2 * r), { shape: 'ellipse', decorative: true })
  if (o.hole !== false) { const hr = Math.max(3, Math.round(r * 0.42)); shape(c, o.on ?? c.bodyBg, Math.round(cx - hr), Math.round(cy - hr), 2 * hr, 2 * hr, { shape: 'ellipse', decorative: true }) }
}

/** The corner of every content slide: three traces come in from the right edge, turn down in nested right angles and stop in pads (top right, above the content). */
function corner(c: Ctx) {
  const s = 24
  for (let i = 0; i < 3; i++) {
    const y = 38 + i * s, x = c.W - 190 + i * s, e = 152 - i * 22
    trace(c, [[c.W + 4, y], [x, y], [x, e]])
    pad(c, x, e, 10)
  }
  // and two short stubs in the bottom margin, under the content
  for (let i = 0; i < 2; i++) {
    const y = c.H - 58 + i * 24, x = c.W - 250 + i * 70
    trace(c, [[c.W + 4, y], [x, y]])
    pad(c, x, y, 9)
  }
}

/**
 * A bundle of traces plugging into a frame's edge: each comes from the top (or bottom) edge of the slide, turns at a right angle and lands on the frame's edge at
 * (ex, ly0 + i·s) in a pad. `frame`: which side of the traces the frame is. Nested so no two traces cross. `live`: the one trace drawn in amber.
 */
function feed(c: Ctx, ex: number, ly0: number, n: number, o: { from: 'top' | 'bottom'; frame: 'right' | 'left'; run?: number; s?: number; live?: number }) {
  const s = o.s ?? 26, run = o.run ?? 56
  for (let i = 0; i < n; i++) {
    const ly = ly0 + i * s
    const k = o.from === 'top' ? i : n - 1 - i
    const vx = o.frame === 'right' ? ex - run - k * s : ex + run + k * s
    const ye = o.from === 'top' ? -4 : c.H + 4
    const live = i === o.live
    trace(c, [[vx, ye], [vx, ly], [ex, ly]], live ? { color: amber(c, 1.5) } : {})
    pad(c, ex, ly, 10, live ? { color: amber(c, 1.5) } : {})
  }
}

/** pins along a chip's edges ('t' top, 'b' bottom, 'l' left, 'r' right): short bars that stick out of the package */
function pins(c: Ctx, x: number, y: number, w: number, h: number, sides: string, color: string) {
  const pw = 12, pl = 14
  for (const sd of sides) {
    const along = sd === 't' || sd === 'b' ? w : h
    const count = Math.max(2, Math.min(16, Math.floor((along - 70) / 46) + 1))
    const step = (along - 70) / Math.max(1, count - 1)
    for (let k = 0; k < count; k++) {
      const a = Math.round(35 + k * step - pw / 2)
      if (sd === 't') shape(c, color, x + a, y - pl, pw, pl + 4, { decorative: true })
      else if (sd === 'b') shape(c, color, x + a, y + h - 4, pw, pl + 4, { decorative: true })
      else if (sd === 'l') shape(c, color, x - pl, y + a, pl + 4, pw, { decorative: true })
      else shape(c, color, x + w - 4, y + a, pl + 4, pw, { decorative: true })
    }
  }
}
/** A chip: a dark rounded package with a fine teal edge and pins along the named edges; `live` draws its edge and pins in amber. A real shape, so text on it is judged against it. */
function chip(c: Ctx, x: number, y: number, w: number, h: number, o: { pins?: string; live?: boolean; fill?: string; stroke?: string; pinColor?: string; radius?: number } = {}) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h)
  const f = o.fill ?? chipF(c)
  const ec = o.stroke ?? (o.live ? amber(c, 2) : edge(c))
  pins(c, x, y, w, h, o.pins ?? 'tb', o.pinColor ?? (o.live ? amber(c, 1.5) : edge(c)))
  shape(c, f, x, y, w, h, { radius: o.radius ?? 12, stroke: ec, strokeWidth: 2, animate: 'card' })
  return f
}

/** a solid round pad that holds a short text (an index): the fill passed through solid(), the ink chosen against that fill, a copper ring round it */
function badge(c: Ctx, cx: number, cy: number, r: number, color: string, label: string, size = 22) {
  const f = solid(color)
  shape(c, 'none', Math.round(cx - r - 8), Math.round(cy - r - 8), Math.round(2 * r + 16), Math.round(2 * r + 16), { shape: 'ellipse', stroke: mix(f, c.bodyBg, 0.5), strokeWidth: 3, decorative: true })
  shape(c, f, Math.round(cx - r), Math.round(cy - r), Math.round(2 * r), Math.round(2 * r), { shape: 'ellipse', animate: 'card' })
  text(c, 'caption', [para(label)], Math.round(cx - r), Math.round(cy - r), Math.round(2 * r), Math.round(2 * r), size, { color: onBg(c, f), weight: 700, align: 'center', valign: 'middle', min: 14, animate: false, uppercase: false, tracking: 0 })
}

/** small spaced capitals (a kicker, a column name) */
const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], Math.round(x), Math.round(y), Math.round(w), Math.round(h), o.size ?? 17, { uppercase: true, tracking: 3, weight: 700, min: 14, animate: false, color: o.color ?? teal(c, 4.5), align: o.align ?? 'left', valign: o.valign ?? 'top' })

/** The heading of every content slide: bold and tight in the ink, fed by a trace from the slide's left edge that ends in a pad before its first line. Returns the y under it. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; kicker?: string | undefined; maxH?: number } = {}): number {
  let top = y
  if (o.kicker) { caps(c, o.kicker, x, top, w, 32, { valign: 'middle' }); top += 50 }
  const size = o.size ?? 56
  const need = textNeed(c, 'title', [para(title)], w, size) * 1.05 + 6
  const h = Math.round(Math.min(o.maxH ?? size * 2.6, Math.max(size * 1.22, need)))
  text(c, 'title', [para(title)], x, top, w, h, size, { weight: 700, lineHeight: 1.08, min: 36, valign: 'top', color: ink(c), uppercase: false, tracking: -0.5 })
  if (x <= c.M + 4) {
    const ty = Math.round(top + size * 0.62)
    trace(c, [[-4, ty], [x - 40, ty]])
    pad(c, x - 40, ty, 12)
  }
  return top + h
}
/** bold sub-heading */
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string } = {}) =>
  text(c, 'heading', [para(t)], Math.round(x), Math.round(y), Math.round(w), Math.round(h), o.size ?? 26, { weight: 700, uppercase: false, tracking: 0, min: 20, animate: false, valign: o.valign ?? 'top', align: o.align ?? 'left', color: o.color ?? ink(c) })
/** quiet body text */
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, Math.round(x), Math.round(y), Math.round(w), Math.round(h), o.size ?? 18, { min: o.min ?? 18, animate: false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.weight ? { weight: o.weight } : {}) })
/** a small note under a figure inside a chip */
const note = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' } = {}) =>
  text(c, 'caption', [para(t)], Math.round(x), Math.round(y), Math.round(w), Math.round(h), 18, { min: 15, animate: false, color: o.color ?? quiet(c), valign: 'top', align: o.align ?? 'left' })
/** a lead sentence */
const lead = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; weight?: number; valign?: 'top' | 'middle' | 'bottom' } = {}) =>
  text(c, 'subtitle', [para(t)], Math.round(x), Math.round(y), Math.round(w), Math.round(h), o.size ?? 26, { min: 22, animate: false, color: o.color ?? ink(c), weight: o.weight ?? 500, valign: o.valign ?? 'top' })

/** points down a column, each after a pad; heights follow the words and are shared out when they do not all fit */
function padList(c: Ctx, items: string[], x: number, y: number, w: number, room: number, o: { size?: number; color?: string; on?: string; hollow?: boolean; gap?: number } = {}) {
  const size = o.size ?? 18, gap = o.gap ?? 20
  const tx = x + 40, tw = w - 40
  const needs = items.map((t) => textNeed(c, 'body', [para(t)], tw, size) + 6)
  const fixed = gap * Math.max(0, items.length - 1)
  const total = needs.reduce((a, b) => a + b, 0) + fixed
  const scale = total > room ? (room - fixed) / (total - fixed) : 1
  let yy = y
  items.forEach((t, i) => {
    const h = Math.max(32, Math.floor(needs[i]! * scale))
    const cy = yy + Math.round(scaledLine(size) / 2) + 2
    if (o.hollow) shape(c, 'none', x + 3, cy - 9, 18, 18, { shape: 'ellipse', stroke: edge(c), strokeWidth: 3, decorative: true })
    else pad(c, x + 12, cy, 10, { on: o.on ?? c.bodyBg })
    body(c, [para(t)], tx, yy, tw, h, { size, color: o.color ?? ink(c) })
    yy += h + gap
  })
  return yy
}
/** the height of one line of body text at a requested size (the type scale lifts body sizes by 1.4) */
const scaledLine = (size: number) => Math.min(48, Math.max(size, Math.round((size * 1.4) / 2) * 2)) * 1.3

/** The socket: the picture with rounded corners and a dark wash low down, inside an outline frame that the traces plug into. False when the slide has no picture. */
function socket(c: Ctx, x: number, y: number, w: number, h: number, src: { kind: 'photo' } | { kind: 'split'; s: C<'split-image-text'> }) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h)
  if (src.kind === 'photo') { if (!c.photo) return false; picture(c, c.photo, x, y, w, h, { radius: 16 }) }
  else contentImage(c, src.s, x, y, w, h, 16)
  const el = c.els[c.els.length - 1] as { type: string; overlay?: unknown }
  const g = c.bodyBg.slice(0, 7)
  if (el.type === 'image') el.overlay = { from: `${g}00`, to: `${g}8C`, angle: 180, opacity: 1 }
  shape(c, 'none', x - 16, y - 16, w + 32, h + 32, { radius: 28, stroke: edge(c), strokeWidth: 3, decorative: true })
  return true
}

/**
 * The processor: a large square chip with pins on all four sides and traces that leave every pin, step outward at a right angle and end in pads; a die in the middle
 * and an amber pin-one dot. Drawn where there is no picture (and on the section slide). No words.
 */
function processor(c: Ctx, cx: number, cy: number, size: number) {
  const s = Math.round(size), x = Math.round(cx - s / 2), y = Math.round(cy - s / 2)
  const k = 5, step = s / (k + 1), jog = Math.round(step * 0.55)
  // each side as (along, out) → (x, y)
  const sides: ((a: number, o: number) => Pt)[] = [
    (a, o) => [x + a, y - o], (a, o) => [x + s + o, y + a], (a, o) => [x + s - a, y + s + o], (a, o) => [x - o, y + s - a],
  ]
  sides.forEach((at, si) => {
    for (let j = 0; j < k; j++) {
      const a = Math.round(step * (j + 1))
      const mid = (k - 1) / 2
      const dir = j < mid ? -1 : j > mid ? 1 : 0
      const rise = Math.round(dir === 0 ? 24 : 44 + (mid - Math.abs(j - mid)) * 22)
      const reach = Math.round(rise + 40 + ((j + si) % 3) * 26)
      const live = si === 1 && j === 1
      const col = live ? { color: amber(c, 1.5) } : {}
      const pts: Pt[] = dir === 0 ? [at(a, 0), at(a, reach + 40)] : [at(a, 0), at(a, rise), at(a + dir * jog, rise), at(a + dir * jog, reach)]
      trace(c, pts, col)
      const end = pts[pts.length - 1]!
      pad(c, end[0], end[1], 11, live ? { color: amber(c, 1.5) } : {})
    }
  })
  chip(c, x, y, s, s, { pins: 'tblr', radius: 18 })
  const d = Math.round(s * 0.24)
  shape(c, mix(chipF(c), P(c), 0.14), x + d, y + d, s - 2 * d, s - 2 * d, { radius: 10, stroke: edge(c), strokeWidth: 2, decorative: true })
  shape(c, amber(c, 1.5), x + 26, y + 26, 22, 22, { shape: 'ellipse', decorative: true })
}

/** a title with its last word in teal (the cover's "How Arcline is **built**") */
function tealTail(c: Ctx, t: string): Para[number] {
  const w = t.trim().split(/\s+/)
  if (w.length < 2) return { runs: [{ text: t.trim() }] }
  return { runs: [{ text: w.slice(0, -1).join(' ') + ' ' }, { text: w[w.length - 1]!, color: teal(c, 3) }] }
}

/** a capsule that carries one of the deck's own figures, led by a pad: returns its width */
const pillW = (label: string, size: number) => Math.round(label.length * size * 1.25 * 0.54 + 84)
function pill(c: Ctx, label: string, x: number, y: number, o: { size?: number; live?: boolean; maxW?: number } = {}) {
  const size = o.size ?? 20, h = 60, w = Math.min(o.maxW ?? Infinity, pillW(label, size))
  const f = chipF(c)
  shape(c, f, x, y, w, h, { radius: h / 2, stroke: o.live ? amber(c, 2) : edge(c), strokeWidth: 2, animate: 'card' })
  pad(c, x + 30, y + h / 2, 10, { on: f, ...(o.live ? { color: amber(c, 1.5) } : {}) })
  text(c, 'caption', [para(label)], x + 54, y, w - 70, h, size, { weight: 700, color: ink(c), valign: 'middle', min: 15, animate: false, uppercase: false, tracking: 0 })
  return w
}

// ═══════════════════════════ COVERS ═══════════════════════════

/**
 * Title: a large processor on the right with its traces fanning out to pads (no picture: the board is the art, owner 2026-12-17); at the left the kicker after a pad,
 * the title very large with its last word in teal, a sentence, the subtitle's figures as pad capsules and the organisation at the foot, fed by a trace.
 */
function coverTitle(c: Ctx, s: Cover) {
  board(c)
  const ps = parts(s.subtitle)
  const org = ps.length >= 2 ? ps[ps.length - 1] : undefined
  const rest = ps.length >= 2 ? ps.slice(0, -1) : ps
  const figs = rest.filter((p) => isFigure(p) && p.length <= 28).slice(0, 3)
  const others = rest.filter((p) => !figs.includes(p))
  const kicker = others.find((p) => p.length <= 40)
  const sentence = others.filter((p) => p !== kicker).join(' · ')
  const size = 420, pcx = Math.round(c.W * 0.74)
  processor(c, pcx, Math.round(c.H / 2), size)
  const x = c.M, w = pcx - size / 2 - 191 - 80 - x
  const tSize = 104
  const tH = Math.round(Math.min(400, Math.max(140, textNeed(c, 'title', [para(s.title)], w, tSize) * 1.05 + 8)))
  const sH = sentence ? Math.min(140, textNeed(c, 'subtitle', [para(sentence)], w, 24) + 14) : 0
  const pillRows: string[][] = []
  for (const f of figs) { const row = pillRows[pillRows.length - 1]; if (row && row.reduce((a, t) => a + pillW(t, 20) + 18, 0) + pillW(f, 20) <= w + 40) row.push(f); else pillRows.push([f]) }
  const block = (kicker ? 76 : 0) + tH + (sH ? 30 + sH : 0) + (pillRows.length ? 56 + pillRows.length * 78 - 18 : 0)
  let y = Math.max(c.M, Math.round(c.M + (c.bottom - 80 - c.M - block) * 0.45))
  if (kicker) {
    pad(c, x + 10, y + 18, 10, { color: amber(c, 1.5) })
    caps(c, kicker, x + 36, y, w - 36, 36, { valign: 'middle', size: 18 })
    y += 76
  }
  text(c, 'title', [tealTail(c, s.title)], x, y, w, tH, tSize, { weight: 700, lineHeight: 1.04, min: 56, valign: 'top', color: ink(c), uppercase: false, tracking: -1.5 })
  y += tH
  if (sentence) { lead(c, sentence, x, y + 30, w, sH, { size: 24, color: quiet(c), weight: 400 }); y += 30 + sH }
  if (pillRows.length) {
    y += 56
    pillRows.forEach((row, ri) => {
      let cx = x
      row.forEach((f) => { cx += pill(c, f, cx, y + ri * 78, { live: ri === 0 && cx === x, maxW: w + 40 }) + 18 })
    })
  }
  if (org) {
    const oy = c.bottom - 24
    trace(c, [[-4, oy], [x - 40, oy]])
    pad(c, x - 40, oy, 12)
    text(c, 'caption', [{ runs: [{ text: org, bold: true }] }], x, oy - 26, w, 52, 20, { min: 16, animate: false, valign: 'middle', color: ink(c), uppercase: false, tracking: 0 })
  }
}

/** Section: the section name very large at the left, fed by a trace; a processor with its traces fanning out at the right. */
function coverSection(c: Ctx, s: Cover) {
  board(c)
  processor(c, Math.round(c.W * 0.74), Math.round(c.H / 2), 330)
  const x = c.M, w = Math.round(c.W * 0.5) - x
  const size = 96
  const tH = Math.round(Math.min(size * 3.3, Math.max(size * 1.2, textNeed(c, 'title', [para(s.title)], w, size) * 1.05 + 6)))
  const sH = s.subtitle ? Math.min(150, textNeed(c, 'subtitle', [para(s.subtitle)], w, 24) + 12) : 0
  const y = Math.round((c.H - tH - (sH ? 36 + sH : 0)) / 2)
  const ty = Math.round(y + size * 0.6)
  trace(c, [[-4, ty], [x - 40, ty]])
  pad(c, x - 40, ty, 13, { color: amber(c, 1.5) })
  text(c, 'title', [tealTail(c, s.title)], x, y, w, tH, size, { weight: 700, lineHeight: 1.05, min: 48, valign: 'top', color: ink(c), uppercase: false, tracking: -1.5 })
  if (s.subtitle) lead(c, s.subtitle, x, y + tH + 36, w, sH, { size: 24, color: quiet(c), weight: 400 })
}

/** Closing: a processor at the left (no picture, like the cover); the closing words very large at the right, and the contact lines as rows on a bus of traces, the first amber. */
function coverClosing(c: Ctx, s: Cover) {
  board(c)
  const pcx = Math.round(c.M + 340)
  processor(c, pcx, Math.round(c.H / 2), 320)
  const x = pcx + 160 + 191 + 130, w = c.W - c.M - x
  const ps = parts(s.subtitle).slice(0, 4)
  const rowH = 84
  const size = 100
  const tH = Math.round(Math.min(360, Math.max(130, textNeed(c, 'title', [para(s.title)], w, size) * 1.05 + 8)))
  const total = tH + (ps.length ? 70 + ps.length * rowH : 0)
  const y = Math.max(c.M, Math.round((c.H - total) / 2))
  text(c, 'title', [tealTail(c, s.title)], x, y, w, tH, size, { weight: 700, lineHeight: 1.04, min: 52, valign: 'bottom', color: ink(c), uppercase: false, tracking: -1.5 })
  if (!ps.length) return
  const bx = x - 96, row0 = y + tH + 70 + rowH / 2
  // the bus: it comes up from the slide's bottom edge and feeds every contact row
  trace(c, [[bx, c.H + 4], [bx, row0]])
  ps.forEach((p, i) => {
    const cy = y + tH + 70 + i * rowH + rowH / 2
    const live = i === 0
    trace(c, [[bx, cy], [x - 34, cy]], live ? { color: amber(c, 1.5) } : {})
    pad(c, bx, cy, 9)
    pad(c, x - 34, cy, 12, live ? { color: amber(c, 1.5) } : {})
    const m = p.match(/^([^:]{2,22}):\s+(.+)$/)
    const runs = m ? [{ text: `${m[1]}  `, bold: true, color: teal(c, 4.5) }, { text: m[2]! }] : [{ text: p }]
    text(c, 'caption', [{ runs }], x, cy - rowH / 2, w, rowH, 22, { min: 16, animate: false, valign: 'middle', color: ink(c), uppercase: false, tracking: 0 })
  })
}

function coverCir(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The contents as a circuit tree: a trunk trace from the left edge under the heading, a bus down each column and a branch to every part's numbered pad (the first amber). */
function agendaCir(c: Ctx, s: C<'agenda'>) {
  board(c)
  corner(c)
  const trunk = head(c, s.title, c.M, c.M, inner(c) * 0.62) + 56
  const n = s.items.length
  const cols = n > 4 ? 2 : 1
  const per = Math.ceil(n / cols)
  const cg = 80
  const colW = (inner(c) - (cols - 1) * cg) / cols
  const busX = (k: number) => Math.round(c.M + 20 + k * (colW + cg))
  const room = c.bottom - trunk - 30
  const rh = Math.min(196, room / per)
  const top = trunk + 30 + Math.max(0, (room - rh * per) * 0.4)
  trace(c, [[-4, trunk], [busX(cols - 1), trunk]])
  const r = 34
  s.items.forEach((it, i) => {
    const k = Math.floor(i / per), j = i % per
    const bx = busX(k)
    const cy = Math.round(top + rh * (j + 0.5))
    if (j === 0) {
      const last = Math.min(per, n - k * per) - 1
      trace(c, [[bx, trunk], [bx, Math.round(top + rh * (last + 0.5))]])
      pad(c, bx, trunk, 10)
    }
    const bcx = bx + 96
    trace(c, [[bx, cy], [bcx, cy]])
    badge(c, bcx, cy, r, i === 0 ? A(c) : P(c), n2(i), 22)
    const tx = bcx + r + 34, tw = bx - 20 + colW - tx
    if (it.detail) {
      sub(c, it.label, tx, cy - rh / 2 + 6, tw, rh / 2 - 4, { size: 28, valign: 'bottom' })
      body(c, [para(it.detail)], tx, cy + 6, tw, rh / 2 - 12, { size: 19, min: 16 })
    } else sub(c, it.label, tx, cy - rh / 2, tw, rh, { size: 28, valign: 'middle' })
  })
}

/** Figures on chips: a row of packages with pins, the figure large inside (the first one live, in amber), its name and note; a bus under the row joins every chip. */
function metricsCir(c: Ctx, s: C<'metrics'>) {
  board(c)
  corner(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.7)
  const n = s.metrics.length
  const gap = 44
  const cw = (inner(c) - gap * (n - 1)) / n
  const pd = 36
  const lh = Math.min(100, Math.max(...s.metrics.map((m) => textNeed(c, 'heading', [para(m.label)], cw - 2 * pd, 26))) + 8)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(120, Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'caption', [para(m.detail)], cw - 2 * pd, 18) : 0))) + 10) : 0
  const vh = 116
  const need = pd + 30 + vh + 16 + lh + (dh ? 10 + dh : 0) + pd
  const busGap = 70
  const avail = c.bottom - y0 - 70 - busGap
  // a roomy package: at least 420 tall when the slide has the room, the figure at the top, its name and note at the foot
  const chipH = Math.round(Math.max(need, Math.min(420, avail)))
  const room = chipH - need
  const top = Math.round(y0 + 70 + Math.max(0, (avail - chipH) * 0.45))
  const busY = Math.min(c.bottom - 6, top + chipH + busGap)
  // the bus under the row: from the left edge to the last chip, a drop from every chip
  const lastX = Math.round(c.M + (n - 1) * (cw + gap) + cw / 2)
  trace(c, [[-4, busY], [lastX, busY]])
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + gap)
    const live = i === 0
    const cx = Math.round(x + cw / 2)
    trace(c, [[cx, top + chipH], [cx, busY]], live ? { color: amber(c, 1.5) } : {})
    pad(c, cx, busY, 10, live ? { color: amber(c, 1.5) } : {})
    const f = chip(c, x, top, cw, chipH, { pins: 'tb', live })
    // the pin-one dot of the package
    shape(c, live ? amber(c, 1.5) : edge(c), Math.round(x + cw - pd - 14), top + pd - 4, 14, 14, { shape: 'ellipse', decorative: true })
    text(c, 'metric', [para(m.value)], x + pd, top + pd + 22, cw - 2 * pd - 10, vh, 78, { weight: 700, valign: 'middle', min: 34, tracking: -1, color: live ? amber(c, 3, f) : teal(c, 3, f) })
    const ly = top + pd + 22 + room + vh + 16
    sub(c, m.label, x + pd, ly, cw - 2 * pd, lh, { size: 26 })
    if (m.detail) note(c, m.detail, x + pd, ly + lh + 10, cw - 2 * pd, dh)
  })
}

/** a chart figure with its unit: the chart's own, else a short unit in brackets at the end of its title ("(M)" gives "12 M") */
function reading(s: C<'chart'>, x: number): string {
  if (s.unit) return withUnit(fmt(x), s.unit)
  const u = s.title.match(/\(([^(),]{1,10})\)\s*$/)?.[1]?.trim()
  if (!u) return fmt(x)
  const cur = u.match(/^([₹$€£])\s*(.*)$/)
  return cur ? `${cur[1]}${fmt(x)}${cur[2] ? ` ${cur[2]}` : ''}` : `${fmt(x)} ${u}`
}
const timeLike = (s: C<'chart'>) => !isPie(s) && /^(Q[1-4]|H[12]|FY|W\d|Week|Month|Year|(19|20)\d\d|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.test((s.labels[0] ?? '').trim())

/** The chart on a wide chip (teal series, the latest bar in amber); a second, live chip at the right reads out the latest figure, its change and the takeaway; two traces join them. */
function chartCir(c: Ctx, s: C<'chart'>) {
  board(c)
  corner(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.68) + 54
  const cw = Math.round(inner(c) * 0.64)
  const f = chip(c, c.M, y0, cw, c.bottom - y0, { pins: 't' })
  const v = s.series[0]?.values ?? []
  const n = isPie(s) ? s.labels.length : s.series.length
  const cols = [teal(c, 3, f), amber(c, 3, f), mix(ink(c), P(c), 0.35), mix(P(c), f, 0.45), ink(c), mix(A(c), f, 0.4)]
  const single = s.chartType === 'bar' && s.series.length === 1
  const at = isPie(s) ? v.indexOf(Math.max(...v)) : Math.min(v.length, s.labels.length) - 1
  const colors = single ? [mix(P(c), f, 0.3), amber(c, 3, f)] : Array.from({ length: n }, (_, i) => cols[i % cols.length]!)
  c.els.push({ type: 'chart', id: c.id(), x: c.M + 36, y: y0 + 36, width: cw - 72, height: c.bottom - y0 - 72, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), colors, legend: n > 1 ? 'bottom' : 'none', ...(single && at >= 0 ? { highlight: [s.labels[at]!] } : {}), animation: { type: 'zoom', delay: 200, duration: 700 } } as never)
  const px = c.M + cw + 70, pw = c.W - c.M - px
  const my = Math.round(y0 + (c.bottom - y0) / 2)
  for (const d of [-16, 16]) trace(c, [[c.M + cw, my + d], [px, my + d]], d < 0 ? { color: amber(c, 1.5) } : {})
  const g = chip(c, px, y0, pw, c.bottom - y0, { pins: 't', live: true })
  for (const d of [-16, 16]) { pad(c, c.M + cw, my + d, 8, { on: f, ...(d < 0 ? { color: amber(c, 1.5) } : {}) }); pad(c, px, my + d, 8, { on: g, ...(d < 0 ? { color: amber(c, 1.5) } : {}) }) }
  const pd = 40, ix = px + pd, iw = pw - 2 * pd
  let y = y0 + pd
  if (at >= 0 && v[at] !== undefined) {
    const cap = isPie(s) ? (s.labels[at] ?? '') : [s.series.length > 1 ? s.series[0]!.name : '', s.labels[at] ?? ''].filter(Boolean).join(' · ')
    if (cap) { caps(c, cap, ix, y, iw, 34, { color: teal(c, 4.5, g) }); y += 46 }
    text(c, 'metric', [para(reading(s, v[at]!))], ix, y, iw, 116, 96, { weight: 700, tracking: -2, valign: 'middle', min: 40, color: amber(c, 3, g) })
    y += 128
  }
  const st = seriesStats(s)
  if (timeLike(s) && st.change !== undefined && Math.abs(st.change) >= 1) {
    const ch = `${st.change > 0 ? '+' : '−'}${Math.round(Math.abs(st.change))}% · ${s.labels[0]} → ${s.labels[s.labels.length - 1]}`
    pad(c, ix + 10, y + 22, 9, { on: g })
    text(c, 'caption', [para(ch)], ix + 32, y, iw - 32, 44, 18, { weight: 700, color: ink(c), valign: 'middle', min: 15, animate: false })
    y += 66
  }
  shape(c, edge(c), ix, y, iw, 3, { decorative: true })
  y += 30
  body(c, [para(s.takeaway)], ix, y, iw, c.bottom - pd - y, { size: 21, color: ink(c), min: 16 })
}

/** The table on a long board chip with pins top and bottom: a teal header band, faint alternate rows and the Total row lit in amber. */
function tableCir(c: Ctx, s: C<'table'>) {
  board(c)
  corner(c)
  const y = head(c, s.title, c.M, c.M, inner(c) * 0.68) + 56
  const room = c.bottom - y - 60
  const shares = s.header.map((_, i) => (i === 0 ? (s.header.length > 3 ? 1.4 : 1.2) : 1))
  const t = fitTable(c, s.header, s.rows, inner(c) - 72, room, { max: 38, min: 20, weights: shares })
  const f = chip(c, c.M, y, inner(c), t.h + 60, { pins: 'tb' })
  const hf = mix(f, P(c), 0.3)
  const total = s.rows.findIndex((r) => /^(total|overall|all)\b/i.test((r[0] ?? '').trim()))
  const lit = mix(f, A(c), 0.24)
  const hl = total >= 0 ? s.header.map((_, column) => ({ row: total, column, fill: lit })) : []
  c.els.push({ type: 'table', id: c.id(), x: c.M + 36, y: y + 30, width: inner(c) - 72, height: t.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: t.f, columnWidths: t.shares, headerFill: hf, headerColor: inkOn(c, hf), rowFill: 'none', altRowFill: mix(f, P(c), 0.05), textColor: inkOn(c, f), borderColor: edge(c), ...(hl.length ? { highlights: hl } : {}), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** The layers as tall chips in a row, a bus from the left edge under the heading drops a trace into the top of each; a numbered pad crowns each chip (the first amber). */
function pillarsCir(c: Ctx, s: C<'pillars'>) {
  board(c)
  corner(c)
  const tw = inner(c) * 0.7
  let y = head(c, s.title, c.M, c.M, tw)
  if (s.intro) {
    const h = Math.min(120, textNeed(c, 'subtitle', [para(s.intro)], tw, 22) + 10)
    lead(c, s.intro, c.M, y + 18, tw, h, { size: 22, color: quiet(c), weight: 400 })
    y += 18 + h
  }
  const n = s.pillars.length
  const gap = 40
  const cw = (inner(c) - gap * (n - 1)) / n
  const pd = 36, r = 30
  const hh = Math.min(100, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 2 * pd, 26))) + 8)
  const dh = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 2 * pd, 19))) + 12
  const busY = y + 48
  const minTop = busY + 70
  const cardH = Math.min(c.bottom - minTop, Math.max(330, pd + 2 * r + 26 + hh + 12 + dh + pd))
  const top = Math.round(minTop + (c.bottom - minTop - cardH) * 0.35)
  trace(c, [[-4, busY], [Math.round(c.M + (n - 1) * (cw + gap) + cw / 2), busY]])
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    const cx = Math.round(x + cw / 2)
    const live = i === 0
    trace(c, [[cx, busY], [cx, top]], live ? { color: amber(c, 1.5) } : {})
    pad(c, cx, busY, 10, live ? { color: amber(c, 1.5) } : {})
    chip(c, x, top, cw, cardH, { pins: 'tb', live })
    badge(c, x + pd + r, top + pd + r, r, live ? A(c) : P(c), n2(i), 22)
    const ty = top + pd + 2 * r + 26
    sub(c, p.heading, x + pd, ty, cw - 2 * pd, hh, { size: 26 })
    body(c, [para(p.detail)], x + pd, ty + hh + 12, cw - 2 * pd, top + cardH - pd - (ty + hh + 12), { size: 19, min: 16 })
  })
}

/** The steps as numbered pads on a double trace that crosses the slide edge to edge (the last pad amber); each step's name and note under its pad. */
function processCir(c: Ctx, s: C<'process'>) {
  board(c)
  corner(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.72)
  const n = s.steps.length
  const cw = inner(c) / n
  const r = Math.round(Math.min(56, cw * 0.18))
  const lh = Math.min(96, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 36, 28))) + 8)
  const dh = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 44, 20))) + 12
  const block = 2 * r + 16 + 40 + lh + 10 + dh
  const top = Math.round(y0 + 80 + Math.max(0, (c.bottom - y0 - 80 - block) * 0.42))
  const cy = top + r + 8
  for (const d of [-11, 11]) trace(c, [[-4, cy + d], [c.W + 4, cy + d]])
  s.steps.forEach((st, i) => {
    const cx = Math.round(c.M + cw * i + cw / 2)
    const last = i === n - 1
    badge(c, cx, cy, r, last ? A(c) : P(c), n2(i), 32)
    const ty = cy + r + 8 + 40
    sub(c, st.label, cx - cw / 2 + 18, ty, cw - 36, lh, { size: 28, align: 'center' })
    body(c, [para(st.detail)], cx - cw / 2 + 22, ty + lh + 10, cw - 44, c.bottom - ty - lh - 10, { size: 20, align: 'center', min: 16 })
  })
}

/** Before and after: the old way on a dim chip with hollow pads, the new way on a lit chip with solid pads; two traces cross the gap through an amber switch pad that holds a drawn arrow. */
function comparisonCir(c: Ctx, s: C<'comparison'>) {
  board(c)
  corner(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.7) + 60
  const gap = 150, cw = (inner(c) - gap) / 2
  const pd = 44
  const listNeed = (b: string[]) => b.reduce((a, t) => a + textNeed(c, 'body', [para(t)], cw - 2 * pd - 40, 21) + 6 + 30, 0)
  const h = Math.min(c.bottom - y0, Math.max(580, 150 + Math.max(listNeed(s.left.bullets), listNeed(s.right.bullets)) + 40))
  const top = Math.round(y0 + (c.bottom - y0 - h) * 0.4)
  const my = Math.round(top + h / 2)
  const ax = Math.round(c.M + cw + gap / 2)
  for (const d of [-14, 14]) trace(c, [[c.M + cw, my + d], [c.M + cw + gap, my + d]], { color: amber(c, 1.5) })
  const dimF = mix(c.bodyBg, ink(c), isDarkBg(c) ? 0.04 : 0.035), dimE = mix(c.bodyBg, ink(c), 0.2)
  const sides = [
    { side: s.left, x: c.M, fill: dimF, stroke: dimE, hollow: true, color: quiet(c) },
    { side: s.right, x: c.M + cw + gap, fill: chipF(c), stroke: teal(c, 2), hollow: false, color: ink(c) },
  ]
  sides.forEach(({ side, x, fill, stroke, hollow, color }) => {
    const f = chip(c, x, top, cw, h, { pins: 'tb', fill, stroke, pinColor: stroke })
    sub(c, side.heading, x + pd, top + 30, cw - 2 * pd, 76, { size: 28, valign: 'middle', color: hollow ? quiet(c) : ink(c) })
    shape(c, stroke, x + pd, top + 120, cw - 2 * pd, 3, { decorative: true })
    padList(c, side.bullets, x + pd, top + 152, cw - 2 * pd, h - 152 - 32, { size: 21, color, on: f, hollow, gap: 30 })
  })
  // the switch: an amber pad with a drawn arrow (no words)
  const sf = solid(A(c)), sr = 44
  shape(c, 'none', ax - sr - 9, my - sr - 9, 2 * sr + 18, 2 * sr + 18, { shape: 'ellipse', stroke: mix(sf, c.bodyBg, 0.5), strokeWidth: 3, decorative: true })
  shape(c, sf, ax - sr, my - sr, 2 * sr, 2 * sr, { shape: 'ellipse', animate: 'card' })
  const ac = onBg(c, sf)
  shape(c, ac, ax - 22, my - 4, 26, 8, { radius: 3, decorative: true })
  shape(c, ac, ax + 2, my - 14, 22, 28, { shape: 'polygon', points: [[0, 0], [1, 0.5], [0, 1]], decorative: true })
}

/** The picture in a socket on the right, a bundle of traces dropping into its left side; at the left the heading, the first point as a lead, the others after pads. */
function splitCir(c: Ctx, s: C<'split-image-text'>) {
  board(c)
  const x = Math.round(c.W * 0.54), y = 72, w = c.W - 72 - x, h = c.H - 144
  socket(c, x, y, w, h, { kind: 'split', s })
  feed(c, x - 16, 200, 3, { from: 'top', frame: 'right', live: 0 })
  feed(c, x - 16, c.H - 260, 3, { from: 'bottom', frame: 'right' })
  const tx = c.M, tw = x - 16 - 56 - 3 * 26 - 60 - tx
  const y0 = head(c, s.title, tx, c.M, tw) + 44
  const [first, ...more] = s.bullets
  if (!first) return
  const room = c.bottom - y0
  const lh = Math.min(more.length ? room * 0.4 : room, textNeed(c, 'subtitle', [para(first)], tw, 28) + 14)
  lead(c, first, tx, y0, tw, lh, { size: 28 })
  if (more.length) {
    shape(c, edge(c), tx, y0 + lh + 22, 120, 3, { decorative: true })
    padList(c, more, tx, y0 + lh + 60, tw, room - lh - 60, { size: 21, gap: 28 })
  }
}

/** The figure very large in amber with an LED bar of twenty segments lit to it when it is a share, what it is under it, the context on a bus of pads; the picture in a socket at the right. */
function bigNumberCir(c: Ctx, s: C<'big-number'>) {
  keepBoard(c)
  board(c)
  const pw = Math.round(c.W * 0.34), px = c.W - 72 - pw, py = 72
  const has = socket(c, px, py, pw, c.H - 2 * py, { kind: 'photo' })
  if (has) feed(c, px - 16, c.H - 300, 3, { from: 'bottom', frame: 'right' })
  else processor(c, px + pw / 2, c.H / 2, 300)
  const lw = px - 16 - 56 - 3 * 26 - 60 - c.M
  const y0 = s.title ? head(c, s.title, c.M, c.M, lw, { size: 50, maxH: 130 }) : c.M
  const pct = s.value.trim().match(/^(\d+(?:\.\d+)?)\s?%$/)
  const share = pct ? Math.min(100, Number.parseFloat(pct[1]!)) : undefined
  const n = s.context.length
  const rowH = 78
  const listH = n * rowH
  const labelH = Math.min(120, textNeed(c, 'subtitle', [para(s.label)], lw, 26) + 12)
  const gaugeH = share !== undefined ? 34 + 34 : 0
  const vy = y0 + 10
  const vh = Math.max(170, c.bottom - listH - (n ? 40 : 0) - labelH - 18 - gaugeH - vy)
  text(c, 'metric', [para(s.value)], c.M, vy, lw, vh, 220, { weight: 700, valign: 'bottom', min: 80, color: amber(c, 3), tracking: -4, lineHeight: 1 })
  let y = vy + vh + 14
  if (share !== undefined) {
    const segs = 20, sg = 8, sw = (lw - sg * (segs - 1)) / segs
    const lit = Math.round((share / 100) * segs)
    for (let i = 0; i < segs; i++) shape(c, i < lit ? amber(c, 1.5) : mix(c.bodyBg, P(c), 0.16), Math.round(c.M + i * (sw + sg)), y, Math.round(sw), 34, { radius: 4, decorative: true })
    y += 34 + 34
  }
  lead(c, s.label, c.M, y - 14, lw, labelH, { size: 26 })
  if (!n) return
  const ly = c.bottom - listH
  trace(c, [[c.M + 12, ly + rowH / 2], [c.M + 12, ly + listH - rowH / 2]])
  s.context.forEach((t, i) => {
    const yy = ly + i * rowH
    pad(c, c.M + 12, yy + rowH / 2, 11)
    body(c, [para(t)], c.M + 46, yy, lw - 46, rowH, { size: 20, color: ink(c), valign: 'middle', min: 16 })
  })
}
const bigFits = (c: Ctx, s: C<'big-number'>) => wide(c) && s.value.length <= 8

/** Four chips round a cross of traces that meets in one amber pad at the centre; each chip headed by a pad and its name in spaced capitals, its points after pads. */
function swotCir(c: Ctx, s: C<'swot'>) {
  board(c)
  corner(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.7) + 44
  const names = [s.labels?.strengths ?? 'Strengths', s.labels?.weaknesses ?? 'Weaknesses', s.labels?.opportunities ?? 'Opportunities', s.labels?.threats ?? 'Threats']
  const lists = [s.strengths, s.weaknesses, s.opportunities, s.threats]
  const gap = 70
  const w = (inner(c) - gap) / 2, h = (c.bottom - y0 - gap) / 2
  const cx = Math.round(c.M + w + gap / 2), cy = Math.round(y0 + h + gap / 2)
  trace(c, [[-4, cy], [c.W + 4, cy]])
  trace(c, [[cx, y0 - 30], [cx, c.H + 4]])
  lists.forEach((items, i) => {
    const x = c.M + (i % 2) * (w + gap), y = y0 + Math.floor(i / 2) * (h + gap)
    const f = chip(c, x, y, w, h, { pins: i < 2 ? 't' : 'b' })
    const tone = [P(c), mix(ink(c), c.bodyBg, 0.35), A(c), mix(P(c), ink(c), 0.4)][i]!
    pad(c, x + 44, y + 50, 14, { color: tone, on: f })
    caps(c, names[i]!, x + 74, y + 30, w - 110, 40, { valign: 'middle', size: 18, color: ink(c) })
    padList(c, items, x + 32, y + 100, w - 64, h - 100 - 24, { size: 20, on: f, gap: 18 })
  })
  pad(c, cx, cy, 22, { color: amber(c, 1.5) })
}

/** The plan as a staircase trace that climbs from the left edge to the right edge, a pad at the start of every tread (the last amber), each step's chip standing on its tread. */
function timelineCir(c: Ctx, s: C<'timeline'>) {
  board(c)
  corner(c)
  const n = s.steps.length
  const span = `${s.steps[0]!.label} → ${s.steps[n - 1]!.label}`
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.66, { kicker: span.length <= 48 ? span : undefined }) + 30
  const cw = inner(c) / n
  const pd = 28
  const need = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 54 - 2 * pd, 19))) + 52 + 12 + 2 * pd
  const cardH = Math.round(Math.min((c.bottom - y0) * 0.6, Math.max(200, need)))
  const tyLast = y0 + cardH + 40
  const tyFirst = c.bottom - 14
  const stepH = n > 1 ? (tyFirst - tyLast) / (n - 1) : 0
  const ty = (i: number) => Math.round(tyFirst - i * stepH)
  // the staircase
  const pts: Pt[] = [[-4, ty(0)]]
  for (let i = 0; i < n; i++) {
    const xe = i === n - 1 ? c.W + 4 : Math.round(c.M + cw * (i + 1))
    pts.push([xe, ty(i)])
    if (i < n - 1) pts.push([xe, ty(i + 1)])
  }
  trace(c, pts.slice(0, -1))
  trace(c, [pts[pts.length - 2]!, pts[pts.length - 1]!], { color: amber(c, 1.5) })
  s.steps.forEach((st, i) => {
    const last = i === n - 1
    const x = Math.round(c.M + cw * i + 30), w = Math.round(cw - 54)
    const y = ty(i) - 40 - cardH
    const px = x + 40
    trace(c, [[px, ty(i)], [px, y + cardH]], last ? { color: amber(c, 1.5) } : {})
    pad(c, px, ty(i), 13, last ? { color: amber(c, 1.5) } : {})
    const f = chip(c, x, y, w, cardH, { pins: '', live: last })
    sub(c, st.label, x + pd, y + pd, w - 2 * pd, 44, { size: 24, color: last ? amber(c, 3, f) : teal(c, 3, f) })
    body(c, [para(st.detail)], x + pd, y + pd + 52, w - 2 * pd, cardH - 2 * pd - 52, { size: 19, color: ink(c), min: 16 })
  })
}

/** The words large at the right after a drawn amber quotation mark, the speaker fed by a trace; the picture in a socket at the left with traces plugged into its right side. */
function quoteCir(c: Ctx, s: C<'quote'>) {
  keepBoard(c)
  board(c)
  const px = 72, py = 72, pw = Math.round(c.W * 0.34), ph = c.H - 2 * py
  const has = socket(c, px, py, pw, ph, { kind: 'photo' })
  if (has) feed(c, px + pw + 16, 220, 3, { from: 'top', frame: 'left' })
  else processor(c, px + pw / 2, c.H / 2, 300)
  const x = px + pw + 16 + 56 + 3 * 26 + 70, w = c.W - c.M - x
  const aH = s.attribution ? 110 : 0
  const qNeed = Math.min(580, textNeed(c, 'quote', [para(s.quote)], w, 48) * 1.08 + 10)
  const markH = 110
  const block = markH + qNeed + 40 + aH
  const top = Math.max(c.M - 10, Math.round((c.H - block) / 2))
  // the quotation mark, drawn (no glyph): two amber commas, each a round head with a tail
  const qc = amber(c, 1.5)
  for (const dx of [0, 46]) {
    shape(c, qc, x + dx, top + 34, 34, 34, { shape: 'ellipse', decorative: true })
    shape(c, qc, x + dx + 6, top + 6, 22, 38, { shape: 'polygon', points: [[1, 0], [0.9, 1], [0, 1]], decorative: true })
  }
  const qy = top + markH
  const qh = Math.min(qNeed, c.bottom - qy - aH)
  text(c, 'quote', [para(s.quote)], x, qy, w, qh, 48, { weight: 600, lineHeight: 1.22, min: 30, valign: 'top', color: ink(c) })
  if (!s.attribution) return
  const ay = qy + qh + 40
  const m = s.attribution.match(/^([^,]{2,50}),\s*(.+)$/)
  trace(c, [[x - 90, ay + 22], [x + 10, ay + 22]])
  pad(c, x + 10, ay + 22, 11, { color: amber(c, 1.5) })
  sub(c, m ? m[1]!.trim() : s.attribution, x + 40, ay, w - 40, 44, { size: 26, valign: 'middle' })
  if (m) caps(c, m[2]!.trim(), x + 40, ay + 50, w - 40, 34, { color: quiet(c) })
}
const quoteFits = (c: Ctx, s: C<'quote'>) => wide(c) && s.quote.length <= 240

export const SET: R5Set = {
  variants: {
    agenda: { 'cir-bus': { draw: agendaCir, fits: W.fits } },
    metrics: { 'cir-ics': { draw: metricsCir, fits: W.fits } },
    chart: { 'cir-scope': { draw: chartCir, fits: W.fits } },
    table: { 'cir-board': { draw: tableCir, fits: W.fits } },
    pillars: { 'cir-stack': { draw: pillarsCir, fits: W.fits } },
    process: { 'cir-path': { draw: processCir, fits: W.fits } },
    comparison: { 'cir-switch': { draw: comparisonCir, fits: W.fits } },
    'split-image-text': { 'cir-probe': { draw: splitCir, fits: W.fits } },
    'big-number': { 'cir-readout': { draw: bigNumberCir, own: true, fits: bigFits } },
    swot: { 'cir-quad': { draw: swotCir, fits: W.fits } },
    timeline: { 'cir-stair': { draw: timelineCir, fits: W.fits } },
    quote: { 'cir-signal': { draw: quoteCir, own: true, fits: quoteFits } },
  },
  covers: { 'cir-cover': { draw: coverCir, fits: W.fits } },
}
