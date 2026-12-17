import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { contentImage, cross, isDark, isPie, keepGround, labelled, lift, mix, n2, onBg, pal, para, parts, picture, polyline, reading, shape, solid, text, textNeed, wideFit, type Ctx, type Cover, type Pt, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 13, Reports (2026-12-18): the compositions of one template, none shared with any other.
 *  · WARD NOTES (light)  wdn-*  a nursing seminar or care plan written on a ward clipboard: every content slide is a NOTES SHEET on warm paper, with faint blue ruled
 *    lines, a rose margin line down its left and a clipboard clip at the top. Lists are checklists (rounded boxes, ticked in rose), the process is the nursing cycle with a
 *    return path, the schedule is a flowsheet grid, takeaways sit on sticky notes held by tape, and one rose highlight per slide (a tick, a highlighter band, a tab).
 *    Every word comes from the slide.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
const Wd = { fits: wideFit }
const P = (c: Ctx) => pal(c).primary
const A = (c: Ctx) => pal(c).accent
const ink = (c: Ctx) => pal(c).textPrimary
const indigo = (c: Ctx, need = 3, on?: string) => lift(c, P(c), need, on)
const rose = (c: Ctx, need = 3, on?: string) => lift(c, A(c), need, on)
const headInk = (c: Ctx) => lift(c, mix(ink(c), P(c), 0.45), 7)
const quiet = (c: Ctx, on?: string) => lift(c, mix(ink(c), on ?? c.bodyBg, 0.3), 5, on)
/** the notes sheet: white on a light design, a lifted ground on a dark one */
const paper = (c: Ctx) => (isDark(c) ? mix(c.bodyBg, ink(c), 0.07) : mix(c.bodyBg, '#FFFFFF', 0.85))
const ruleC = (c: Ctx) => mix(paper(c), P(c), isDark(c) ? 0.2 : 0.11)
/** the clipboard clip */
const clipC = (c: Ctx) => (isDark(c) ? mix(c.bodyBg, ink(c), 0.4) : mix(ink(c), '#8A90A2', 0.45))
/** a pale highlighter band */
const marker = (c: Ctx, on: string) => mix(on, A(c), isDark(c) ? 0.3 : 0.2)
/** the sticky note */
const sticky = (c: Ctx) => (isDark(c) ? mix(c.bodyBg, A(c), 0.2) : mix('#FFFFFF', A(c), 0.12))

// ─────────────────────────── the signature ───────────────────────────

/** the content box of a notes sheet: left of it the margin line, above it the clip */
interface Sheet { L: number; R: number; T: number; B: number; f: string }
/** The clip at the top of a clipboard: a rounded bar with a ring in it. Locked decoration. */
function clip(c: Ctx, cx: number, y: number, w = 260) {
  const col = clipC(c)
  shape(c, col, Math.round(cx - w / 2), y, w, 60, { radius: 18, decorative: true })
  shape(c, mix(col, '#FFFFFF', 0.3), Math.round(cx - w / 2 + 16), y + 10, w - 32, 10, { radius: 5, decorative: true })
  shape(c, c.bodyBg, Math.round(cx - 22), y - 18, 44, 30, { shape: 'ellipse', decorative: true })
  shape(c, 'none', Math.round(cx - 22), y - 18, 44, 30, { shape: 'ellipse', stroke: col, strokeWidth: 6, decorative: true })
}
/** The notes sheet of every content slide: the paper (a real shape, so text on it is judged against it), ruled lines, the rose margin line and the clip. */
function notes(c: Ctx, o: { clipX?: number; lines?: boolean } = {}): Sheet {
  const x = 56, y = 64, w = c.W - 112, h = c.H - 100
  const f = paper(c)
  shape(c, f, x, y, w, h, { radius: 18, stroke: mix(f, ink(c), 0.12), strokeWidth: 2, animate: false })
  if (o.lines !== false) for (let ly = y + 150; ly < y + h - 30; ly += 58) shape(c, ruleC(c), x + 30, ly, w - 60, 2, { decorative: true })
  shape(c, mix(f, A(c), 0.45), 148, y, 3, h, { decorative: true })
  shape(c, mix(f, A(c), 0.45), 156, y, 2, h, { decorative: true })
  clip(c, o.clipX ?? Math.round(c.W / 2), y - 22)
  return { L: 196, R: c.W - 116, T: y + 56, B: y + h - 42, f }
}

const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number; on?: string } = {}) =>
  text(c, 'caption', [para(t)], Math.round(x), Math.round(y), Math.round(w), Math.round(h), o.size ?? 17, { uppercase: true, tracking: 2.5, weight: 800, min: 14, animate: false, color: o.color ?? indigo(c, 4.5, o.on), align: o.align ?? 'left', valign: o.valign ?? 'top' })
/** The heading on the sheet: heavy, in indigo ink. Returns the y under it. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; maxH?: number } = {}): number {
  const size = o.size ?? 56
  const h = Math.round(Math.min(o.maxH ?? size * 2.5, Math.max(size * 1.22, textNeed(c, 'title', [para(title)], w, size) * 1.06 + 6)))
  text(c, 'title', [para(title)], Math.round(x), Math.round(y), Math.round(w), h, size, { weight: 800, lineHeight: 1.1, min: 36, valign: 'top', color: headInk(c), uppercase: false, tracking: -0.3 })
  return y + h
}
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string } = {}) =>
  text(c, 'heading', [para(t)], Math.round(x), Math.round(y), Math.round(w), Math.round(h), o.size ?? 28, { weight: 800, uppercase: false, tracking: 0, min: 20, animate: false, lineHeight: 1.15, valign: o.valign ?? 'top', align: o.align ?? 'left', color: o.color ?? headInk(c) })
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center' | 'right'; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, Math.round(x), Math.round(y), Math.round(w), Math.round(h), o.size ?? 20, { min: o.min ?? 17, animate: false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.weight ? { weight: o.weight } : {}) })
const note = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], Math.round(x), Math.round(y), Math.round(w), Math.round(h), o.size ?? 20, { min: 15, animate: false, color: o.color ?? quiet(c), valign: 'top', align: o.align ?? 'left' })
const figure = (c: Ctx, t: string, x: number, y: number, w: number, h: number, size: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; min?: number } = {}) =>
  text(c, 'metric', [para(t)], Math.round(x), Math.round(y), Math.round(w), Math.round(h), size, { weight: 800, tracking: -1, lineHeight: 1, min: o.min ?? 36, valign: o.valign ?? 'bottom', align: o.align ?? 'left', color: o.color ?? headInk(c) })
function oneLine(c: Ctx, t: string, w: number, max: number, min = 40): number {
  let size = max
  while (size > min && textNeed(c, 'metric', [para(t)], w * 0.88, size) > size * 1.3) size -= 4
  return size
}
/** a checkbox, ticked (a rose or indigo tick) or empty */
function checkbox(c: Ctx, x: number, y: number, s: number, o: { ticked?: boolean; live?: boolean; on?: string } = {}) {
  const col = o.live ? rose(c, 2.4, o.on) : indigo(c, 2.4, o.on)
  shape(c, 'none', Math.round(x), Math.round(y), s, s, { radius: Math.round(s * 0.22), stroke: col, strokeWidth: 3, decorative: true })
  if (o.ticked) polyline(c, [[x + s * 0.2, y + s * 0.52], [x + s * 0.42, y + s * 0.74], [x + s * 0.86, y + s * 0.18]], col, Math.max(4, Math.round(s * 0.14)))
}
/** points down a column, each after a checkbox (the first ticked in rose when `first`) */
function checklist(c: Ctx, items: string[], x: number, y: number, w: number, room: number, o: { size?: number; color?: string; gap?: number; ticked?: boolean; first?: boolean; on?: string } = {}) {
  const size = o.size ?? 21, gap = o.gap ?? 22
  const tx = x + 52, tw = w - 52
  const needs = items.map((t) => textNeed(c, 'body', [para(t)], tw, size) + 6)
  const fixed = gap * Math.max(0, items.length - 1)
  const total = needs.reduce((a, b) => a + b, 0) + fixed
  const scale = total > room ? (room - fixed) / Math.max(1, total - fixed) : 1
  let yy = y
  items.forEach((t, i) => {
    const h = Math.max(36, Math.floor(needs[i]! * scale))
    checkbox(c, x, yy + 4, 30, { ticked: !!o.ticked || (!!o.first && i === 0), live: !!o.first && i === 0, ...(o.on ? { on: o.on } : {}) })
    body(c, [para(t)], tx, yy, tw, h, { size, color: o.color ?? ink(c) })
    yy += h + gap
  })
  return yy
}
/** a strip of tape (a pale, tilted band). Locked decoration. */
const tape = (c: Ctx, cx: number, cy: number, w: number, rot: number) => shape(c, mix(c.bodyBg, P(c), 0.16), Math.round(cx - w / 2), Math.round(cy - 18), w, 36, { rotation: rot, opacity: 0.85, decorative: true })

// ═══════════════════════════ COVERS ═══════════════════════════

function ground(c: Ctx) {
  const g = pal(c).background
  shape(c, g, 0, 0, c.W, c.H, { decorative: true, z: -100 })
  c.bodyBg = g
}
/** a clipboard: a deep board with a white sheet on it, ruled, the clip at the top. Returns the sheet's box. */
function clipboard(c: Ctx, x: number, y: number, w: number, h: number) {
  const bd = solid(isDark(c) ? mix(c.bodyBg, P(c), 0.3) : mix(P(c), '#1B1F3B', 0.35))
  shape(c, bd, x, y, w, h, { radius: 30, animate: 'card' })
  const sx = x + 30, sy = y + 54, sw = w - 60, sh = h - 84
  const f = paper(c)
  shape(c, f, sx, sy, sw, sh, { radius: 10, animate: false })
  for (let ly = sy + 120; ly < sy + sh - 20; ly += 58) shape(c, mix(f, P(c), 0.1), sx + 24, ly, sw - 48, 2, { decorative: true })
  shape(c, mix(f, A(c), 0.45), sx + 70, sy, 3, sh, { decorative: true })
  clip(c, x + w / 2, y + 4, 300)
  return { x: sx + 100, y: sy + 40, w: sw - 130, h: sh - 60, f }
}

/** Title: a clipboard at the left holding the title, its sentence and the details as a filled-in form (a label over each value, on ruled lines); the picture at the right
 *  with rounded corners and tape at the top (or, with none, a large cross in a rose ring). */
function coverTitle(c: Ctx, s: Cover) {
  ground(c)
  const ps = parts(s.subtitle)
  const kicker = ps.length >= 2 && ps[0]!.length <= 40 ? ps[0]! : ''
  const rest = kicker ? ps.slice(1) : ps
  const sentence = rest.length && !labelled(rest[0]!) ? rest[0]! : ''
  const rows = (sentence ? rest.slice(1) : rest).slice(0, 3)
  const bx = c.M - 20, bw = Math.round(c.W * 0.6), by = 50, bh = c.H - 90
  const sh = clipboard(c, bx, by, bw, bh)
  const px = bx + bw + 70, pw = c.W - c.M - px + 20, py = 150, ph = c.H - 300
  if (c.photo) {
    picture(c, c.photo, px, py, pw, ph, { radius: 20 })
    tape(c, px + pw / 2, py, 200, -4)
  } else {
    const r = Math.round(Math.min(pw, ph) * 0.42), cx = px + pw / 2, cy = py + ph / 2
    shape(c, 'none', cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', stroke: rose(c, 2.4), strokeWidth: 10, decorative: true })
    cross(c, cx, cy, r * 1.1, indigo(c, 2.4), 0.3)
  }
  const { x, w, f } = sh
  const rh = 84
  const formH = rows.length * rh
  const tSize = 86
  const tH = Math.round(Math.min(330, Math.max(tSize * 1.15, textNeed(c, 'title', [para(s.title)], w, tSize) * 1.06 + 8)))
  const sH = sentence ? Math.min(120, textNeed(c, 'subtitle', [para(sentence)], w, 24) + 12) : 0
  let y = sh.y
  if (kicker) {
    const kw = Math.min(w, Math.round(kicker.length * 15 + 60))
    shape(c, marker(c, f), x - 12, y, kw, 46, { radius: 6, animate: 'accent' })
    caps(c, kicker, x, y, kw - 24, 46, { valign: 'middle', size: 18, color: rose(c, 4.5, marker(c, f)) })
    y += 78
  }
  text(c, 'title', [para(s.title)], x, y, w, tH, tSize, { weight: 800, lineHeight: 1.05, min: 48, valign: 'top', color: headInk(c), uppercase: false, tracking: -1 })
  y += tH
  if (sentence) { text(c, 'subtitle', [para(sentence)], x, y + 20, w, sH, 24, { min: 20, animate: false, color: quiet(c, f), weight: 600, valign: 'top' }); y += 20 + sH }
  const fy = Math.max(y + 30, sh.y + sh.h - formH)
  rows.forEach((p, i) => {
    const yy = fy + i * rh
    shape(c, mix(f, ink(c), 0.2), x, yy + rh - 10, w, 2, { decorative: true })
    const lv = labelled(p)
    if (lv) {
      caps(c, lv[0], x, yy, Math.min(240, w * 0.34), rh - 12, { valign: 'bottom', size: 15, on: f })
      text(c, 'caption', [para(lv[1])], x + Math.min(250, w * 0.35), yy, w - Math.min(250, w * 0.35), rh - 12, 22, { min: 15, animate: false, color: ink(c), weight: 700, valign: 'bottom' })
    } else text(c, 'caption', [para(p)], x, yy, w, rh - 12, 22, { min: 15, animate: false, color: ink(c), weight: 700, valign: 'bottom' })
  })
}

/** Section: the notes sheet with its clip; the section name very large across it on a rose highlighter band, its line under it, and a column of ticked boxes at the left. */
function coverSection(c: Ctx, s: Cover) {
  ground(c)
  const sh = notes(c)
  const x = sh.L + 40, w = Math.round(c.W * 0.66)
  const size = 92
  const tH = Math.round(Math.min(c.H * 0.46, Math.max(size * 1.2, textNeed(c, 'title', [para(s.title)], w, size) * 1.06 + 8)))
  const sH = s.subtitle ? Math.min(150, textNeed(c, 'subtitle', [para(s.subtitle)], w, 26) + 12) : 0
  const y = Math.round((c.H - tH - (sH ? 36 + sH : 0)) / 2 + 10)
  shape(c, marker(c, sh.f), x - 24, y + Math.round(size * 0.5), Math.round(Math.min(w * 0.8, s.title.length * size * 0.42 + 40)), Math.round(size * 0.62), { radius: 8, animate: 'accent' })
  text(c, 'title', [para(s.title)], x, y, w, tH, size, { weight: 800, lineHeight: 1.06, min: 48, valign: 'top', color: headInk(c), uppercase: false, tracking: -1 })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], x, y + tH + 36, w, sH, 26, { min: 20, animate: false, color: quiet(c, sh.f), weight: 600, valign: 'top' })
  for (let i = 0; i < 3; i++) checkbox(c, c.W - c.M - 150, Math.round(c.H / 2 - 120 + i * 90), 56, { ticked: true, live: i === 0, on: sh.f })
}

/** Closing: the closing words very large at the left on the paper; a clipboard at the right holds the contact lines as a filled-in form. */
function coverClosing(c: Ctx, s: Cover) {
  ground(c)
  const bw = Math.round(c.W * 0.46), bx = c.W - c.M - bw + 20
  const sh = clipboard(c, bx, 50, bw, c.H - 90)
  const ps = parts(s.subtitle).slice(0, 5)
  const x = c.M, w = bx - 90 - x
  const size = 104
  const tH = Math.round(Math.min(c.H * 0.6, Math.max(size * 1.15, textNeed(c, 'title', [para(s.title)], w, size) * 1.06 + 8)))
  const ty = Math.round((c.H - tH) / 2 - 30)
  text(c, 'title', [para(s.title)], x, ty, w, tH, size, { weight: 800, lineHeight: 1.04, min: 52, valign: 'middle', color: headInk(c), uppercase: false, tracking: -1 })
  shape(c, rose(c, 2.4), x, ty + tH + 24, 120, 10, { radius: 5, animate: 'accent' })
  const rh = Math.min(118, sh.h / Math.max(1, ps.length))
  const y1 = sh.y + Math.max(0, sh.h - rh * ps.length) * 0.3
  ps.forEach((p, i) => {
    const yy = y1 + i * rh
    checkbox(c, sh.x - 54, yy + 22, 30, { ticked: true, live: i === 0, on: sh.f })
    const lv = labelled(p)
    if (lv) {
      caps(c, lv[0], sh.x, yy + 8, sh.w, 30, { size: 15, on: sh.f })
      text(c, 'caption', [para(lv[1])], sh.x, yy + 40, sh.w, rh - 50, 23, { min: 15, animate: false, color: ink(c), weight: 700, valign: 'top' })
    } else text(c, 'caption', [para(p)], sh.x, yy, sh.w, rh - 10, 23, { min: 15, animate: false, color: ink(c), weight: 700, valign: 'middle' })
  })
}

function coverWdn(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The seminar plan as a checklist on the sheet: each part on its own ruled row after a checkbox (the first ticked in rose on a highlighter band), its line beside it. */
function agendaWdn(c: Ctx, s: C<'agenda'>) {
  const sh = notes(c)
  const y0 = head(c, s.title, sh.L, sh.T, (sh.R - sh.L) * 0.7) + 40
  const n = s.items.length
  const cols = n > 5 ? 2 : 1
  const per = Math.ceil(n / cols)
  const gap = 70
  const cw = (sh.R - sh.L - gap * (cols - 1)) / cols
  const rh = Math.min(cols === 1 ? 140 : 150, (sh.B - y0) / per)
  s.items.forEach((it, i) => {
    const k = Math.floor(i / per), j = i % per
    const x = sh.L + k * (cw + gap), y = y0 + j * rh
    if (i === 0) shape(c, marker(c, sh.f), x - 14, y + 4, Math.round(cw * (cols === 1 ? 0.4 : 0.9)), Math.round(rh * (it.detail && cols > 1 ? 0.5 : 1) - 8), { radius: 6, animate: 'accent' })
    checkbox(c, x, y + 14, 38, { ticked: i === 0, live: i === 0, on: sh.f })
    const tx = x + 64, tw = cw - 64
    if (cols === 1 && it.detail) {
      sub(c, it.label, tx, y, tw * 0.4 - 20, rh - 10, { size: 30, valign: 'top' })
      note(c, it.detail, tx + tw * 0.4, y + 8, tw * 0.6, rh - 16, { size: 21 })
    } else if (it.detail) {
      sub(c, it.label, tx, y + 6, tw, rh * 0.5 - 6, { size: 28, valign: 'top' })
      note(c, it.detail, tx, y + rh * 0.5, tw, rh * 0.5 - 8, { size: 20 })
    } else sub(c, it.label, tx, y, tw, rh - 10, { size: 30, valign: 'top' })
  })
}

/** The patient profile: the heading and the points as a checklist at the left; the picture taped to the sheet at the right. */
function splitWdn(c: Ctx, s: C<'split-image-text'>) {
  const sh = notes(c, { clipX: Math.round(c.W * 0.36) })
  const pw = Math.round((sh.R - sh.L) * 0.4)
  const px = sh.R - pw, py = sh.T + 10, ph = sh.B - py
  contentImage(c, s, px, py, pw, ph, 14)
  tape(c, px + 60, py + 4, 150, -12)
  tape(c, px + pw - 60, py + 4, 150, 12)
  const x = sh.L, w = px - 80 - x
  const y0 = head(c, s.title, x, sh.T, w, { size: 52 }) + 40
  const need = s.bullets.reduce((a, b) => a + textNeed(c, 'body', [para(b)], w - 52, 22) + 6, 0) + 34 * (s.bullets.length - 1)
  const ly = Math.round(y0 + Math.max(0, sh.B - y0 - need) * 0.3)
  checklist(c, s.bullets, x, ly, w, sh.B - ly, { size: 22, gap: 34, first: true, on: sh.f })
}

/** Assessment scores: columns divided by ruled lines, each with the score's name in small capitals, the figure very large on a highlighter band (the first rose) and
 *  its note. */
function metricsWdn(c: Ctx, s: C<'metrics'>) {
  const sh = notes(c)
  const y0 = head(c, s.title, sh.L, sh.T, (sh.R - sh.L) * 0.72) + 40
  const n = s.metrics.length
  const gap = 60
  const cw = (sh.R - sh.L - gap * (n - 1)) / n
  const fs = Math.min(...s.metrics.map((m) => oneLine(c, m.value, cw - 20, 150, 44)))
  const vh = Math.round(fs * 1.18)
  const lh = Math.min(84, Math.max(...s.metrics.map((m) => textNeed(c, 'caption', [para(m.label.toUpperCase())], cw, 19))) + 8)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(180, Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'caption', [para(m.detail)], cw, 23) : 0))) + 10) : 0
  const block = lh + 20 + vh + 30 + dh
  const T = Math.round(y0 + Math.max(0, sh.B - y0 - block) * 0.4)
  s.metrics.forEach((m, i) => {
    const x = sh.L + i * (cw + gap)
    if (i) shape(c, mix(sh.f, P(c), 0.3), Math.round(x - gap / 2), T, 3, block, { decorative: true })
    caps(c, m.label, x, T, cw, lh, { valign: 'bottom', on: sh.f, size: 19 })
    const bandW = Math.min(cw, m.value.length * fs * 0.56 + 24)
    shape(c, i === 0 ? marker(c, sh.f) : mix(sh.f, P(c), 0.1), x - 8, Math.round(T + lh + 20 + vh * 0.45), Math.round(bandW), Math.round(vh * 0.55), { radius: 6, animate: 'accent' })
    figure(c, m.value, x, T + lh + 20, cw, vh, fs, { color: i === 0 ? rose(c, 3) : headInk(c), valign: 'top', min: 40 })
    if (m.detail) note(c, m.detail, x, T + lh + 20 + vh + 30, cw, dh, { size: 23, color: ink(c) })
  })
}

/** The assessment as tabbed index cards in a row on the sheet: each card with a tab holding its number (the first rose), its heading and its notes; the intro above. */
function pillarsWdn(c: Ctx, s: C<'pillars'>) {
  const sh = notes(c)
  let y = head(c, s.title, sh.L, sh.T, (sh.R - sh.L) * 0.72)
  if (s.intro) {
    const ih = Math.min(130, textNeed(c, 'body', [para(s.intro)], (sh.R - sh.L) * 0.8, 21) + 8)
    body(c, [para(s.intro)], sh.L, y + 14, (sh.R - sh.L) * 0.8, ih, { size: 21 })
    y += 14 + ih
  }
  const n = s.pillars.length
  const gap = 30
  const cw = (sh.R - sh.L - gap * (n - 1)) / n
  const pad = 30
  const hmax = Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 2 * pad, 28))) + 8
  const dmax = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 2 * pad, 20))) + 10
  const T = y + 90
  const ch = Math.min(sh.B - T, Math.max((sh.B - T) * 0.62, 30 + Math.min(130, hmax) + 14 + dmax + 40))
  s.pillars.forEach((p, i) => {
    const x = Math.round(sh.L + i * (cw + gap))
    const tf = solid(i === 0 ? A(c) : P(c))
    shape(c, tf, x, T - 50, 110, 66, { radius: 14, animate: 'card' })
    text(c, 'caption', [para(n2(i))], x, T - 50, 110, 50, 22, { weight: 800, align: 'center', valign: 'middle', color: onBg(c, tf), min: 14, animate: false })
    const cf = isDark(c) ? mix(sh.f, P(c), 0.1) : mix(sh.f, P(c), 0.05)
    shape(c, cf, x, T, Math.round(cw), ch, { radius: 14, stroke: mix(cf, P(c), 0.3), strokeWidth: 2, animate: 'card' })
    const hh = Math.min(130, textNeed(c, 'heading', [para(p.heading)], cw - 2 * pad, 28) + 8)
    sub(c, p.heading, x + pad, T + 30, cw - 2 * pad, hh, { size: 28 })
    body(c, [para(p.detail)], x + pad, T + 30 + hh + 14, cw - 2 * pad, ch - (30 + hh + 14) - 20, { size: 20, color: ink(c) })
  })
}

/** The care plan as a ruled table on the sheet: the header on a pale indigo band, the first cell (the first priority) on a rose highlighter band. */
function tableWdn(c: Ctx, s: C<'table'>) {
  const sh = notes(c, { lines: false })
  const y0 = head(c, s.title, sh.L, sh.T, (sh.R - sh.L) * 0.76) + 40
  const room = sh.B - y0
  const weights = s.header.map((_, i) => (i === 0 ? 1.1 : s.header.length > 3 ? 1.3 : 1))
  const t = fitTable(c, s.header, s.rows, sh.R - sh.L, room, { max: 38, min: 20, weights })
  const y = y0 + Math.round(Math.max(0, room - t.h) * 0.2)
  const hf = solid(mix(sh.f, P(c), isDark(c) ? 0.35 : 0.16))
  c.els.push({ type: 'table', id: c.id(), x: sh.L, y, width: sh.R - sh.L, height: t.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: t.f, columnWidths: t.shares, headerFill: hf, headerColor: onBg(c, hf), rowFill: 'none', altRowFill: mix(sh.f, P(c), 0.04), textColor: ink(c), borderColor: mix(sh.f, P(c), 0.22), highlights: [{ row: 0, column: 0, fill: marker(c, sh.f) }], animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** The nursing cycle: the steps as numbered rings in a row joined by arrows, a return path running under them back to the first, each step's name and note under its ring. */
function processWdn(c: Ctx, s: C<'process'>) {
  const sh = notes(c)
  const y0 = head(c, s.title, sh.L, sh.T, (sh.R - sh.L) * 0.72) + 30
  const n = s.steps.length
  const cw = (sh.R - sh.L) / n
  const r = Math.min(80, cw * 0.24)
  const pad = 14
  const lh = Math.min(100, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 2 * pad, 30))) + 6)
  const dh = Math.min(280, Math.max(...s.steps.map((st) => textNeed(c, 'caption', [para(st.detail)], cw - 2 * pad, 23))) + 10)
  const block = 70 + 2 * r + 24 + lh + 10 + dh
  const T = Math.round(y0 + Math.max(0, sh.B - y0 - block) * 0.4) + 70
  const cy = T + r
  const xs = s.steps.map((_, i) => Math.round(sh.L + cw * (i + 0.5)))
  const ret = cy - r - 46
  const rc = mix(sh.f, P(c), 0.4)
  polyline(c, [[xs[n - 1]!, cy - r - 8], [xs[n - 1]!, ret], [xs[0]!, ret], [xs[0]!, cy - r - 30]], rc, 4, { joints: false })
  shape(c, rc, xs[0]! - 14, cy - r - 32, 28, 24, { shape: 'triangle', rotation: 180, decorative: true })
  s.steps.forEach((st, i) => {
    const cx = xs[i]!
    const f = i === 0 ? solid(A(c)) : solid(P(c))
    shape(c, f, cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', animate: 'card' })
    figure(c, String(i + 1), cx - r, cy - r, 2 * r, 2 * r, Math.round(r * 0.9), { color: onBg(c, f), align: 'center', valign: 'middle', min: 24 })
    if (i < n - 1) shape(c, indigo(c, 2.2, sh.f), Math.round(cx + cw / 2 - 14), cy - 16, 28, 32, { shape: 'chevron', decorative: true })
    const x = sh.L + i * cw + pad, w = cw - 2 * pad
    sub(c, st.label, x, cy + r + 24, w, lh, { size: 30, align: 'center', ...(i === 0 ? { color: rose(c, 4.5, sh.f) } : {}) })
    note(c, st.detail, x, cy + r + 24 + lh + 10, w, Math.min(dh, sh.B - (cy + r + 24 + lh + 10)), { align: 'center', color: ink(c), size: 23 })
  })
}

/** The care schedule as a flowsheet: a grid with the times along a pale indigo header row (the first time on a rose band) and each entry in the cell under its time. */
function timelineWdn(c: Ctx, s: C<'timeline'>) {
  const sh = notes(c, { lines: false })
  const y0 = head(c, s.title, sh.L, sh.T, (sh.R - sh.L) * 0.72) + 40
  const n = s.steps.length
  const cw = (sh.R - sh.L) / n
  const pad = 20
  const lh = Math.min(110, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 2 * pad, 28))) + 24)
  const dh = Math.min(sh.B - y0 - lh - 20, Math.max(...s.steps.map((st) => textNeed(c, 'caption', [para(st.detail)], cw - 2 * pad, 21))) + 40)
  const gh = lh + Math.max(dh, (sh.B - y0 - lh) * 0.6)
  const T = Math.round(y0 + Math.max(0, sh.B - y0 - gh) * 0.3)
  const hf = mix(sh.f, P(c), isDark(c) ? 0.3 : 0.12)
  shape(c, hf, sh.L, T, sh.R - sh.L, lh, { radius: 10, animate: false })
  shape(c, marker(c, sh.f), sh.L, T, Math.round(cw), lh, { radius: 10, animate: 'accent' })
  const lc = mix(sh.f, P(c), 0.28)
  shape(c, 'none', sh.L, T, sh.R - sh.L, Math.round(gh), { radius: 10, stroke: lc, strokeWidth: 2, decorative: true })
  for (let i = 1; i < n; i++) shape(c, lc, Math.round(sh.L + i * cw - 1), T, 2, Math.round(gh), { decorative: true })
  for (let yy = T + lh + 60; yy < T + gh - 20; yy += 60) shape(c, mix(sh.f, P(c), 0.08), sh.L + 4, Math.round(yy), sh.R - sh.L - 8, 2, { decorative: true })
  s.steps.forEach((st, i) => {
    const x = sh.L + i * cw
    sub(c, st.label, x + pad, T, cw - 2 * pad, lh, { size: 28, align: 'center', valign: 'middle', color: i === 0 ? rose(c, 4.5, marker(c, sh.f)) : headInk(c) })
    note(c, st.detail, x + pad, T + lh + 20, cw - 2 * pad, gh - lh - 30, { size: 21, color: ink(c) })
  })
}

/** An observation chart on the sheet, with the takeaway on a sticky note held by tape at the right and the latest reading large on the note. */
function chartWdn(c: Ctx, s: C<'chart'>) {
  const sh = notes(c)
  const y0 = head(c, s.title, sh.L, sh.T, (sh.R - sh.L) * 0.66) + 30
  const nw = Math.round((sh.R - sh.L) * 0.28)
  const cwid = sh.R - sh.L - nw - 60
  const pie = isPie(s)
  const v = s.series[0]?.values ?? []
  const at = Math.min(v.length, s.labels.length) - 1
  const f = sh.f
  const colors = pie ? s.labels.map((_, i) => (i === 0 ? rose(c, 2, f) : mix(indigo(c, 2, f), f, [0, 0.3, 0.5, 0.65, 0.15, 0.42][(i - 1) % 6]!))) : s.series.map((_, i) => (i === 0 ? indigo(c, 2.4, f) : [rose(c, 2, f), mix(ink(c), f, 0.4), mix(indigo(c, 2, f), f, 0.5)][(i - 1) % 3]!))
  const highlight = s.chartType === 'bar' && s.series.length === 1 && at >= 0 ? [s.labels[at]!] : undefined
  c.els.push({ type: 'chart', id: c.id(), x: sh.L, y: y0, width: cwid, height: sh.B - y0, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), colors: highlight ? [colors[0]!, rose(c, 2, f)] : colors, legend: (pie ? s.labels.length > 1 : s.series.length > 1) ? 'bottom' : 'none', ...(highlight ? { highlight } : {}), animation: { type: 'zoom', delay: 200, duration: 700 } } as never)
  // the sticky note
  const nx = sh.R - nw, ny = y0 + 20, nh = Math.min(sh.B - ny, 560)
  const sf = sticky(c)
  shape(c, sf, nx, ny, nw, nh, { radius: 6, animate: 'card' })
  tape(c, nx + nw / 2, ny, 160, -6)
  let yy = ny + 50
  const idx = pie ? v.indexOf(Math.max(...v)) : at
  if (idx >= 0 && v[idx] !== undefined) {
    caps(c, s.labels[idx] ?? '', nx + 30, yy, nw - 60, 32, { color: rose(c, 4.5, sf), on: sf })
    const rd = reading(s, v[idx]!)
    figure(c, rd, nx + 30, yy + 38, nw - 60, 100, oneLine(c, rd, nw - 60, 88, 36), { valign: 'top', color: headInk(c) })
    yy += 160
  }
  body(c, [para(s.takeaway)], nx + 30, yy, nw - 60, ny + nh - yy - 30, { size: 20, color: ink(c) })
}

/** Goals and outcomes: two ruled columns; the left side's points after empty boxes, the right side's after ticked ones (the first tick rose); each heading on a band. */
function comparisonWdn(c: Ctx, s: C<'comparison'>) {
  const sh = notes(c)
  const y0 = head(c, s.title, sh.L, sh.T, (sh.R - sh.L) * 0.72) + 40
  const gap = 90
  const cw = (sh.R - sh.L - gap) / 2
  shape(c, mix(sh.f, P(c), 0.3), Math.round(sh.L + cw + gap / 2 - 1), y0, 3, sh.B - y0, { decorative: true })
  ;[s.left, s.right].forEach((sd, k) => {
    const x = sh.L + k * (cw + gap)
    const hh = Math.min(110, textNeed(c, 'heading', [para(sd.heading)], cw - 30, 30) + 20)
    const band = k === 1 ? marker(c, sh.f) : mix(sh.f, P(c), 0.1)
    shape(c, band, x - 12, y0, Math.round(cw), hh, { radius: 8, animate: 'accent' })
    sub(c, sd.heading, x + 6, y0, cw - 30, hh, { size: 30, valign: 'middle', ...(k === 1 ? { color: rose(c, 4.5, band) } : {}) })
    checklist(c, sd.bullets, x, y0 + hh + 34, cw - 10, sh.B - y0 - hh - 40, { size: 21, gap: 26, ticked: k === 1, ...(k === 1 ? { first: true } : {}), on: sh.f })
  })
}

/** The result in one figure: the number very large in rose inside a hand-drawn ring on the sheet, what it is under it; the context as a ticked checklist at the right. */
function bigNumberWdn(c: Ctx, s: C<'big-number'>) {
  keepGround(c)
  const sh = notes(c)
  const x = sh.L, lw = Math.round((sh.R - sh.L) * 0.5)
  let y = sh.T
  if (s.title) y = head(c, s.title, x, y, sh.R - sh.L, { size: 52 }) + 30
  const fs = oneLine(c, s.value, lw - 120, 230, 80)
  const vh = Math.round(fs * 1.25)
  const lh = Math.min(170, textNeed(c, 'subtitle', [para(s.label)], lw, 26) + 10)
  const T = Math.round(y + Math.max(0, sh.B - y - (vh + 60 + lh)) * 0.4)
  shape(c, 'none', x - 10, T - 20, lw, vh + 40, { shape: 'ellipse', stroke: rose(c, 2.4, sh.f), strokeWidth: 7, decorative: true })
  shape(c, 'none', x + 4, T - 30, lw - 10, vh + 50, { shape: 'ellipse', stroke: mix(sh.f, A(c), 0.4), strokeWidth: 3, decorative: true, rotation: -4 })
  figure(c, s.value, x + 50, T, lw - 100, vh, fs, { color: rose(c, 3, sh.f), align: 'center', valign: 'middle', min: 70 })
  text(c, 'subtitle', [para(s.label)], x, T + vh + 60, lw, lh, 26, { min: 20, animate: false, color: ink(c), weight: 700, valign: 'top' })
  const cx = x + lw + 90, cw = sh.R - cx
  let cy = T + 10
  if (c.photo) {
    // a print taped to the sheet: the picture inside a white border
    const ph = Math.round(Math.min(cw * 0.56, (sh.B - y) * (s.context.length ? 0.46 : 0.9)))
    const py = s.context.length ? y : Math.round(y + (sh.B - y - ph) / 2)
    shape(c, isDark(c) ? mix(sh.f, '#FFFFFF', 0.12) : '#FFFFFF', cx - 14, py - 14, cw + 28, ph + 28, { radius: 6, stroke: mix(sh.f, ink(c), 0.12), strokeWidth: 2, decorative: true })
    picture(c, c.photo, cx, py, cw, ph, { radius: 4 })
    tape(c, cx + cw / 2, py - 10, 170, -5)
    cy = py + ph + 60
  }
  if (s.context.length) checklist(c, s.context, cx, cy, cw, sh.B - cy, { size: 22, gap: 30, ticked: true, on: sh.f })
}

/** A note to the team: the words large on a sticky note held by two strips of tape in the middle of the sheet, the speaker under a rose rule at its foot. */
function quoteWdn(c: Ctx, s: C<'quote'>) {
  keepGround(c)
  notes(c)
  const nw = Math.round(c.W * 0.62), nx = Math.round((c.W - nw) / 2 + 40), ny = 170, nh = c.H - 300
  const sf = sticky(c)
  shape(c, sf, nx, ny, nw, nh, { radius: 6, animate: 'card' })
  tape(c, nx + 70, ny + 6, 180, -14)
  tape(c, nx + nw - 70, ny + 6, 180, 14)
  const ah = s.attribution ? 120 : 0
  text(c, 'quote', [para(s.quote)], nx + 70, ny + 70, nw - 140, nh - 110 - ah, 50, { weight: 700, lineHeight: 1.22, valign: 'middle', min: 28, color: headInk(c) })
  if (!s.attribution) return
  const ay = ny + nh - ah - 10
  shape(c, rose(c, 2.4, sf), nx + 70, ay, 90, 8, { radius: 4, animate: 'accent' })
  const m = s.attribution.match(/^([^,—–]+)[,—–]\s*(.+)$/)
  text(c, 'caption', [para(m ? m[1]!.trim() : s.attribution)], nx + 70, ay + 22, nw - 140, 40, 22, { min: 16, animate: false, color: ink(c), weight: 800, valign: 'top' })
  if (m) note(c, m[2]!.trim(), nx + 70, ay + 64, nw - 140, 40, { color: quiet(c, sf) })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'wdn-checklist': { draw: agendaWdn, ...Wd } },
    'split-image-text': { 'wdn-profile': { draw: splitWdn, ...Wd } },
    metrics: { 'wdn-scores': { draw: metricsWdn, ...Wd } },
    pillars: { 'wdn-cards': { draw: pillarsWdn, ...Wd } },
    table: { 'wdn-careplan': { draw: tableWdn, ...Wd } },
    process: { 'wdn-cycle': { draw: processWdn, ...Wd } },
    timeline: { 'wdn-flowsheet': { draw: timelineWdn, ...Wd } },
    chart: { 'wdn-obs': { draw: chartWdn, ...Wd } },
    comparison: { 'wdn-goals': { draw: comparisonWdn, ...Wd } },
    'big-number': { 'wdn-circled': { draw: bigNumberWdn, own: true, ...Wd } },
    quote: { 'wdn-note': { draw: quoteWdn, own: true, ...Wd } },
  },
  covers: { 'wdn-clipboard': { draw: coverWdn, fits: wideFit } },
}
