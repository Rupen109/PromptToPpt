import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { contentImage, contrastRatio, fmt, inner, mix, pal, para, picture, shape, text, textNeed, withUnit, type Ctx, type Cover, type R5Set } from './kit'
import { LETTERS, reveal } from '../families'
import { fitTable } from '../table-fit'

/**
 * Round 11, Education (free download, 2026-12-17): the compositions of one template, none shared with any other (docs/TEMPLATE_REDESIGN_PLAN.md "Round 4" to "Round 7").
 *  · CHALK TALK (dark)  chk-*  a lesson on a green-black chalkboard: every slide is the board itself, held in a thin walnut frame with a chalk ledge along the foot (chalk sticks
 *    and a felt eraser lying on it) and faint eraser smears on the slate. Everything is "written" on the board: titles in chalk white with a double chalk underline, numbers in
 *    hand-drawn chalk circles, chalk arrows between steps, a number line, a T-chart; pastel chalk in yellow, pink and sky. Key words sit on cream index cards and pictures are
 *    prints held to the board by round magnets. No words or figures are drawn that the slide's own content did not give.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
const wide = (c: Ctx) => c.W >= c.H * 1.6
const W = { fits: wide }
const isDarkBg = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
/** chalk white: the design's own text colour */
const ink = (c: Ctx) => pal(c).textPrimary
/** the third chalk colour (after the design's primary and accent) */
const SKY = '#A5D8FF'
/** the index cards and the photo prints: cream paper, and the dark ink written on it */
const PAPER = '#F6F1E3'
const PAPER_INK = '#1F2A24'
/** the walnut frame and ledge */
const WOOD = '#5B4331', WOOD_D = '#33251B', WOOD_L = '#7B5B41'

/** a colour moved toward the chalk white (or, on a light design, toward its dark ink) until it reads at `need` on `on` */
function chalkTone(c: Ctx, hex: string, need = 4.5, on?: string): string {
  const bg = on ?? c.bodyBg
  let x = hex
  for (let i = 0; i < 20 && contrastRatio(x, bg) < need; i++) x = mix(x, ink(c), 0.14)
  return x
}
const yel = (c: Ctx, need = 4.5, on?: string) => chalkTone(c, pal(c).primary, need, on)
const pink = (c: Ctx, need = 4.5, on?: string) => chalkTone(c, pal(c).accent, need, on)
const sky = (c: Ctx, need = 4.5, on?: string) => chalkTone(c, SKY, need, on)
/** the three chalks in turn: yellow, pink, sky */
const chalk = (c: Ctx, i: number, need = 4.5, on?: string) => [yel, pink, sky][((i % 3) + 3) % 3]!(c, need, on)
/** quiet chalk (supporting words) and the faded chalk of drawn lines */
const quiet = (c: Ctx) => mix(ink(c), c.bodyBg, 0.26)
const line = (c: Ctx) => mix(ink(c), c.bodyBg, 0.22)
const faint = (c: Ctx) => mix(ink(c), c.bodyBg, 0.7)
/** a colour on the cream paper, darkened until it reads */
function onPaper(hex: string, need = 3): string {
  let x = hex
  for (let i = 0; i < 20 && contrastRatio(x, PAPER) < need; i++) x = mix(x, PAPER_INK, 0.14)
  return x
}
/** the parts of a subtitle written with separators ("Year 7 Geography · Lesson 3 of 12") */
const parts = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)
const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
const rad = (d: number) => (d * Math.PI) / 180
/** a point turned round a centre (for what sits on a tilted print) */
const turn = (cx: number, cy: number, x: number, y: number, deg: number): [number, number] => {
  const a = rad(deg), dx = x - cx, dy = y - cy
  return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)]
}

// ═══════════════════════════ THE SIGNATURE ═══════════════════════════

/**
 * The board of every slide: the slate (a faint lighter wash where the board is worn), three eraser smears, a thin walnut frame with an inner shadow, and the chalk ledge along
 * the foot with three chalk sticks and a felt eraser lying on it. Locked decoration, all of it outside the room the words use.
 */
function board(c: Ctx) {
  const g = c.bodyBg, dark = isDarkBg(c)
  const dz = () => -90 + c.els.filter((e) => e.decorative).length
  shape(c, g, 0, 0, c.W, c.H, { decorative: true, z: -96, gradient: { from: mix(g, dark ? '#FFFFFF' : '#000000', dark ? 0.035 : 0.015), to: g, angle: 160 } })
  // eraser smears: long, flat and very faint (small enough that the readability check never takes one for the ground)
  const smear = mix(g, ink(c), dark ? 0.05 : 0.04)
  for (const [x, y, w, h, r] of [[0.5, 0.1, 0.4, 0.075, -5], [0.05, 0.72, 0.34, 0.06, 4], [0.58, 0.8, 0.28, 0.05, -3]] as const) {
    shape(c, smear, Math.round(c.W * x), Math.round(c.H * y), Math.round(c.W * w), Math.round(c.H * h), { shape: 'ellipse', rotation: r, opacity: 0.7, decorative: true, z: dz() })
  }
  // the walnut frame and its inner shadow
  const F = 16, L = 30
  shape(c, WOOD, 0, 0, c.W, F, { decorative: true, z: dz() })
  shape(c, WOOD, 0, 0, F, c.H, { decorative: true, z: dz() })
  shape(c, WOOD, c.W - F, 0, F, c.H, { decorative: true, z: dz() })
  shape(c, WOOD_D, F, F, c.W - 2 * F, 4, { decorative: true, z: dz() })
  shape(c, WOOD_D, F, F, 4, c.H - F - L, { decorative: true, z: dz() })
  shape(c, WOOD_D, c.W - F - 4, F, 4, c.H - F - L, { decorative: true, z: dz() })
  // the ledge: a deeper rail with a shadow over it
  shape(c, '#000000', F, c.H - L - 7, c.W - 2 * F, 7, { opacity: 0.28, decorative: true, z: dz() })
  shape(c, WOOD_L, 0, c.H - L, c.W, L, { decorative: true, z: dz(), gradient: { from: WOOD_L, to: WOOD_D, angle: 180 } })
  // on the ledge: three chalk sticks and a felt eraser
  const ly = c.H - L + 4
  const sticks: [number, number, string][] = [[c.W - 470, 96, pal(c).primary], [c.W - 356, 70, pal(c).accent], [c.W - 270, 44, '#F4F4EE']]
  for (const [x, w, col] of sticks) {
    shape(c, col, x, ly + 6, w, 13, { radius: 6, decorative: true, z: dz() })
    shape(c, '#FFFFFF', x + 6, ly + 7, w - 12, 3, { radius: 2, opacity: 0.35, decorative: true, z: dz() })
  }
  shape(c, '#2C3136', c.W - 200, ly + 6, 140, 14, { radius: 3, decorative: true, z: dz() })
  shape(c, '#B98E61', c.W - 200, ly - 4, 140, 12, { radius: 3, decorative: true, z: dz() })
  // a little chalk dust on the rail
  shape(c, '#FFFFFF', c.W - 520, c.H - 9, 360, 4, { radius: 2, opacity: 0.18, decorative: true, z: dz() })
}

/** A chalk underline: a firm stroke and a lighter second pass just under it, both a touch off level, as written by hand. */
function underline(c: Ctx, x: number, y: number, w: number, color: string, weight = 7) {
  shape(c, color, x, y, w, weight, { radius: Math.ceil(weight / 2), rotation: -0.6, opacity: 0.92, decorative: true })
  shape(c, color, x + Math.round(w * 0.07), y + weight + 5, Math.round(w * 0.8), Math.max(3, weight - 2), { radius: 3, rotation: 0.7, opacity: 0.55, decorative: true })
}

/** A chalk circle drawn round something: an ellipse and a looser second pass that does not quite close on the first. Returns the first stroke (for a reveal). */
function ring(c: Ctx, cx: number, cy: number, rx: number, ry: number, color: string, sw = 5, rot = -4, o: { deco?: boolean } = {}) {
  const deco = o.deco ?? true
  const a = shape(c, 'none', Math.round(cx - rx), Math.round(cy - ry), Math.round(2 * rx), Math.round(2 * ry), { shape: 'ellipse', stroke: color, strokeWidth: sw, rotation: rot, decorative: deco })
  const b = shape(c, 'none', Math.round(cx - rx - 5), Math.round(cy - ry + 4), Math.round(2 * rx + 8), Math.round(2 * ry - 6), { shape: 'ellipse', stroke: color, strokeWidth: Math.max(2, Math.round(sw * 0.55)), rotation: rot + 6, opacity: 0.6, decorative: deco })
  return [a, b]
}

/** A chalk arrow from one point to another: a stroke and two short strokes for its head. Returns its pieces. */
function arrow(c: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, sw = 6, o: { deco?: boolean; head?: number } = {}) {
  const deco = o.deco ?? true
  const len = Math.hypot(x2 - x1, y2 - y1), ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI
  const out = [shape(c, color, Math.round((x1 + x2) / 2 - len / 2), Math.round((y1 + y2) / 2 - sw / 2), Math.round(len), sw, { radius: Math.ceil(sw / 2), rotation: ang, decorative: deco })]
  const hl = o.head ?? 30
  for (const d of [150, -150]) {
    const a = rad(ang + d)
    const hx = x2 + (Math.cos(a) * hl) / 2, hy = y2 + (Math.sin(a) * hl) / 2
    out.push(shape(c, color, Math.round(hx - hl / 2), Math.round(hy - sw / 2), hl, sw, { radius: Math.ceil(sw / 2), rotation: ang + d, decorative: deco }))
  }
  return out
}

/** A chalk tick (two strokes). Returns its pieces. */
function tick(c: Ctx, x: number, y: number, s: number, color: string, o: { deco?: boolean } = {}) {
  const deco = o.deco ?? true, sw = Math.max(6, Math.round(s / 6))
  const a = shape(c, color, Math.round(x - s * 0.08), Math.round(y + s * 0.55), Math.round(s * 0.42), sw, { radius: sw / 2, rotation: 45, decorative: deco })
  const b = shape(c, color, Math.round(x + s * 0.12), Math.round(y + s * 0.38), Math.round(s * 0.8), sw, { radius: sw / 2, rotation: -55, decorative: deco })
  return [a, b]
}

/** a short chalk dash (the bullet of a written list) */
const dash = (c: Ctx, x: number, y: number, color: string) => shape(c, color, x, y, 30, 7, { radius: 4, rotation: -7, decorative: true })

/** a round magnet that holds a card or a print to the board */
function magnet(c: Ctx, cx: number, cy: number, color: string, r = 19) {
  shape(c, '#000000', Math.round(cx - r + 3), Math.round(cy - r + 6), 2 * r, 2 * r, { shape: 'ellipse', opacity: 0.3, decorative: true })
  shape(c, color, Math.round(cx - r), Math.round(cy - r), 2 * r, 2 * r, { shape: 'ellipse', decorative: true })
  shape(c, '#FFFFFF', Math.round(cx - r * 0.5), Math.round(cy - r * 0.6), Math.round(r * 0.62), Math.round(r * 0.44), { shape: 'ellipse', opacity: 0.5, decorative: true })
}

/** A print held to the board: a soft shadow, the cream paper border, the picture (drawn by `draw`, turned by `rot`) and two magnets at its top corners. */
function print(c: Ctx, x: number, y: number, w: number, h: number, rot: number, draw: () => void, colors: [string, string] = [pal(c).accent, SKY]) {
  const pad = 16
  shape(c, '#000000', x - pad + 10, y - pad + 16, w + 2 * pad, h + 2 * pad, { rotation: rot, opacity: 0.32, radius: 4, decorative: true })
  shape(c, PAPER, x - pad, y - pad, w + 2 * pad, h + 2 * pad, { rotation: rot, radius: 4, decorative: true })
  draw()
  const cx = x + w / 2, cy = y + h / 2
  for (const [fx, col] of [[0.16, colors[0]], [0.84, colors[1]]] as const) {
    const [mx, my] = turn(cx, cy, x + w * fx, y - pad + 6, rot)
    magnet(c, mx, my, col)
  }
}
/** the slide's own photo as a print; false when the slide has none */
function photoPrint(c: Ctx, x: number, y: number, w: number, h: number, rot: number) {
  if (!c.photo) return false
  print(c, x, y, w, h, rot, () => picture(c, c.photo!, x, y, w, h, { rotation: rot }))
  return true
}
/**
 * The same place with no picture: a chalk-drawn note on the board (an outline, lines of "writing" as faint strokes, a circled dot and an arrow). No words.
 */
function chalkNote(c: Ctx, x: number, y: number, w: number, h: number, rot: number) {
  shape(c, 'none', x, y, w, h, { radius: 22, stroke: faint(c), strokeWidth: 4, rotation: rot, decorative: true })
  const rows = Math.max(3, Math.min(7, Math.floor((h - 120) / 74)))
  for (let i = 0; i < rows; i++) {
    const lw = Math.round((w - 120) * [0.82, 0.64, 0.74, 0.5, 0.7, 0.58, 0.66][i]!)
    shape(c, i === 0 ? yel(c, 3) : line(c), x + 60, y + 80 + i * 74, lw, i === 0 ? 10 : 7, { radius: 4, rotation: rot, opacity: i === 0 ? 0.85 : 0.4, decorative: true })
  }
  ring(c, x + w - 120, y + h - 110, 54, 46, pink(c, 3), 5, -6)
  shape(c, pink(c, 3), x + w - 132, y + h - 122, 24, 24, { shape: 'ellipse', decorative: true })
  arrow(c, x + 70, y + h - 70, x + w - 196, y + h - 104, line(c), 6)
}
const printOrNote = (c: Ctx, x: number, y: number, w: number, h: number, rot: number) => photoPrint(c, x, y, w, h, rot) || (chalkNote(c, x, y, w, h, rot), false)

/** small spaced capitals (a kicker) */
const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, o.size ?? 18, { uppercase: true, tracking: 3, weight: 700, min: 14, animate: false, color: o.color ?? yel(c), align: o.align ?? 'left', valign: o.valign ?? 'top' })

/** The heading of every content slide: chalk white, written large, with a double chalk underline. Returns the y under the underline. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; maxH?: number; color?: string } = {}): number {
  const size = o.size ?? 58
  const need = textNeed(c, 'title', [para(title)], w, size) * 1.06 + 6
  const h = Math.round(Math.min(o.maxH ?? size * 2.5, Math.max(size * 1.22, need)))
  text(c, 'title', [para(title)], x, y, w, h, size, { weight: 700, lineHeight: 1.08, min: 38, valign: 'top', color: ink(c), uppercase: false, tracking: -0.5 })
  underline(c, x + 2, y + h + 10, Math.round(Math.min(w * 0.5, 300)), o.color ?? yel(c, 3))
  return y + h + 44
}
/** bold sub-heading */
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string; weight?: number } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 28, { weight: o.weight ?? 700, uppercase: false, tracking: 0, min: 20, animate: false, valign: o.valign ?? 'top', align: o.align ?? 'left', color: o.color ?? ink(c) })
/** body text */
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 20, { min: o.min ?? 18, animate: false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.weight ? { weight: o.weight } : {}) })
/** a lead sentence (the subtitle role) */
const lead = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; weight?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center' } = {}) =>
  text(c, 'subtitle', [para(t)], x, y, w, h, o.size ?? 28, { min: 22, animate: false, color: o.color ?? quiet(c), weight: o.weight ?? 400, valign: o.valign ?? 'top', align: o.align ?? 'left' })

/** a number written inside a chalk circle */
function circled(c: Ctx, cx: number, cy: number, r: number, color: string, label: string, size: number) {
  ring(c, cx, cy, r, r * 0.92, color, Math.max(4, Math.round(r / 11)), -5)
  text(c, 'metric', [para(label)], cx - r, cy - r * 0.8, 2 * r, r * 1.6, size, { color, weight: 700, align: 'center', valign: 'middle', min: 18, animate: false, tracking: 0 })
}

/** a written list: a chalk dash before each point; heights follow the words and are shared out when they do not all fit */
function dashList(c: Ctx, items: string[], x: number, y: number, w: number, room: number, o: { size?: number; color?: string; gap?: number; tint?: number } = {}) {
  const size = o.size ?? 22, gap = o.gap ?? 22
  const tx = x + 52, tw = w - 52
  // one height for every point (the tallest one's), so the list keeps an even rhythm
  const one = Math.max(...items.map((t) => textNeed(c, 'body', [para(t)], tw, size) + 6))
  const needs = items.map(() => one)
  const fixed = gap * Math.max(0, items.length - 1)
  const total = needs.reduce((a, b) => a + b, 0) + fixed
  const scale = total > room ? (room - fixed) / (total - fixed) : 1
  let yy = y
  items.forEach((t, i) => {
    const h = Math.max(34, Math.floor(needs[i]! * scale))
    dash(c, x, yy + Math.round(scaledLine(size) * 0.5) - 3, o.tint === undefined ? chalk(c, i, 3) : chalk(c, o.tint, 3))
    body(c, [para(t)], tx, yy, tw, h, { size, color: o.color ?? ink(c) })
    yy += h + gap
  })
  return yy
}
/** the height of one line of body text asked for at `size` (the scale lifts body text by 1.4) */
const scaledLine = (size: number) => Math.min(48, Math.max(size, Math.round(size * 1.4))) * 1.25

// ═══════════════════════════ COVERS ═══════════════════════════

/** what a cover's subtitle holds: a kicker (the short parts up front), a sentence and a foot line (the last part: the teacher, the school) */
function coverParts(subtitle?: string) {
  const ps = parts(subtitle)
  if (ps.length >= 3) {
    const kicker = ps.slice(0, ps.length - 2).join(' · ')
    return kicker.length <= 60 ? { kicker, sentence: ps[ps.length - 2], foot: ps[ps.length - 1] } : { kicker: undefined, sentence: ps.slice(0, -1).join(' · '), foot: ps[ps.length - 1] }
  }
  if (ps.length === 2) return { kicker: undefined, sentence: ps[0], foot: ps[1] }
  return { kicker: undefined, sentence: ps[0], foot: undefined }
}

/**
 * Title and section: the photo as a print held by two magnets at the right (a chalk note when there is none); at the left a yellow kicker after a chalk dash, the title very
 * large in chalk white with a long double underline, the sentence under it, a pink chalk arrow pointing at the print, and the teacher and school at the foot.
 */
function coverBoard(c: Ctx, s: Cover, kind: 'title' | 'section') {
  board(c)
  const { kicker, sentence, foot } = coverParts(s.subtitle)
  const pw = kind === 'title' ? 700 : 640, ph = Math.round(pw * 0.75)
  const px = c.W - c.M - pw - 4, py = Math.round((c.H - ph) / 2) - 24
  printOrNote(c, px, py, pw, ph, 2.5)
  const x = c.M + 8, w = px - x - 170
  const tSize = kind === 'title' ? 112 : 96
  const tH = Math.round(Math.min(tSize * 3.3, Math.max(tSize * 1.15, textNeed(c, 'title', [para(s.title)], w, tSize) * 1.05 + 8)))
  const sH = sentence ? Math.min(170, textNeed(c, 'subtitle', [para(sentence)], w, 30) + 16) : 0
  const block = (kicker ? 76 : 0) + tH + 64 + (sH ? sH + 10 : 0)
  let y = Math.max(c.M, Math.round(c.M + (c.bottom - (foot ? 70 : 0) - c.M - block) * 0.45))
  if (kicker) {
    dash(c, x, y + 15, pink(c, 3))
    caps(c, kicker, x + 48, y, w - 48, 40, { size: 22, valign: 'middle' })
    y += 76
  }
  text(c, 'title', [para(s.title)], x, y, w, tH, tSize, { weight: 800, lineHeight: 1.04, min: 56, valign: 'top', color: ink(c), uppercase: false, tracking: -1.5 })
  y += tH + 14
  underline(c, x, y, Math.round(Math.min(w * 0.72, 520)), yel(c, 3), 9)
  y += 50
  if (sentence) lead(c, sentence, x, y, w, sH, { size: 30 })
  arrow(c, px - 150, py + ph * 0.84, px - 44, py + ph * 0.7, pink(c, 3), 7, { head: 34 })
  if (foot) {
    shape(c, sky(c, 3), x + 2, c.bottom - 33, 16, 16, { shape: 'ellipse', decorative: true })
    text(c, 'caption', [{ runs: [{ text: foot, bold: true }] }], x + 36, c.bottom - 50, w - 36, 50, 22, { min: 16, animate: false, valign: 'middle', color: ink(c), uppercase: false, tracking: 0 })
  }
}

/** Closing: the print at the left, tilted the other way; the closing words very large at the right with a pink double underline, the contact lines under them, each after a chalk tick. */
function coverClosing(c: Ctx, s: Cover) {
  board(c)
  const pw = 600, ph = 450
  const px = c.M + 24, py = Math.round((c.H - ph) / 2) - 24
  printOrNote(c, px, py, pw, ph, -2.5)
  const x = px + pw + 150, w = c.W - c.M - x
  const ps = parts(s.subtitle).slice(0, 4)
  const rowH = 74
  const size = 100
  const tH = Math.round(Math.min(340, Math.max(124, textNeed(c, 'title', [para(s.title)], w, size) * 1.05 + 8)))
  const total = tH + 70 + ps.length * rowH
  const y = Math.max(c.M, Math.round((c.bottom - total) / 2 + 10))
  text(c, 'title', [para(s.title)], x, y, w, tH, size, { weight: 800, lineHeight: 1.04, min: 52, valign: 'bottom', color: ink(c), uppercase: false, tracking: -1.5 })
  underline(c, x, y + tH + 14, Math.round(Math.min(w * 0.6, 440)), pink(c, 3), 9)
  ps.forEach((p, i) => {
    const yy = y + tH + 70 + i * rowH
    tick(c, x, yy + 14, 34, chalk(c, i === 0 ? 0 : i === 1 ? 2 : 1, 3))
    const m = p.match(/^([^:]{2,22}):\s+(.+)$/)
    const runs = m ? [{ text: `${m[1]}: `, bold: true, color: yel(c) }, { text: m[2]! }] : [{ text: p }]
    text(c, 'caption', [{ runs }], x + 56, yy, w - 56, rowH - 8, 24, { min: 16, animate: false, valign: 'middle', color: ink(c), uppercase: false, tracking: 0 })
  })
}

function coverChk(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else coverBoard(c, s, kind === 'section-divider' ? 'section' : 'title')
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** Today's lesson: the parts as a numbered list written on the board, each number in a chalk circle (yellow, pink, sky in turn); two columns split by a dashed chalk line when there are more than four. */
function agendaChk(c: Ctx, s: C<'agenda'>) {
  board(c)
  const y0 = head(c, s.title, c.M, c.M - 12, inner(c) * 0.7, { size: 64 })
  const n = s.items.length
  const cols = n > 4 ? 2 : 1
  const rows = Math.ceil(n / cols)
  const gx = 130
  const cw = cols === 2 ? (inner(c) - gx) / 2 : inner(c) * 0.78
  const rh = Math.min(cols === 2 ? 200 : 180, (c.bottom - y0 - 10) / rows)
  const top = Math.round(y0 + 10 + Math.max(0, (c.bottom - y0 - 10 - rows * rh) * 0.4))
  const r = Math.round(Math.min(54, rh * 0.32))
  if (cols === 2) {
    const lx = c.M + cw + gx / 2 - 3
    for (let yy = top + 10; yy < top + rows * rh - 30; yy += 52) shape(c, faint(c), lx, yy, 6, 30, { radius: 3, decorative: true })
  }
  s.items.forEach((it, i) => {
    const col = cols === 2 ? Math.floor(i / rows) : 0, row = cols === 2 ? i % rows : i
    const x = c.M + col * (cw + gx), y = top + row * rh
    const color = chalk(c, i)
    circled(c, x + r + 8, y + rh / 2, r, color, String(i + 1), Math.round(r * 0.95))
    const tx = x + 2 * r + 46, tw = cw - (tx - x)
    if (it.detail && rh >= 96) {
      sub(c, it.label, tx, y + 6, tw, rh * 0.52 - 6, { size: 34, valign: 'bottom' })
      body(c, [para(it.detail)], tx, y + rh * 0.52 + 6, tw, rh * 0.48 - 14, { size: 22, min: 17 })
    } else sub(c, it.label, tx, y, tw, rh, { size: 34, valign: 'middle' })
  })
}

/** Figures written large in the three chalks, each with a double chalk underline, its name and note under it; dashed chalk lines between them. */
function metricsChk(c: Ctx, s: C<'metrics'>) {
  board(c)
  const y0 = head(c, s.title, c.M, c.M - 12, inner(c) * 0.72)
  const n = s.metrics.length
  const cw = inner(c) / n
  const longest = Math.max(...s.metrics.map((m) => m.value.length))
  const vSize = Math.round(Math.min(n >= 4 ? 96 : 112, (cw - 60) / Math.max(2, longest * 0.62)))
  const vh = Math.round(vSize * 1.3)
  const lh = Math.min(100, Math.max(...s.metrics.map((m) => textNeed(c, 'heading', [para(m.label)], cw - 60, 34))) + 8)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(170, Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'body', [para(m.detail)], cw - 60, 22) : 0))) + 10) : 0
  const block = vh + 56 + lh + (dh ? 12 + dh : 0)
  const top = Math.round(y0 + 20 + Math.max(0, (c.bottom - y0 - 20 - block) * 0.42))
  s.metrics.forEach((m, i) => {
    const x0 = c.M + cw * i
    const color = chalk(c, i)
    if (i > 0) for (let yy = top + 10; yy < top + block - 20; yy += 50) shape(c, faint(c), x0 - 3, yy, 6, 28, { radius: 3, decorative: true })
    text(c, 'metric', [para(m.value)], x0 + 24, top, cw - 48, vh, vSize, { weight: 800, align: 'center', valign: 'bottom', min: 40, tracking: -1, color })
    const uw = Math.round(Math.min(cw - 110, 230))
    underline(c, x0 + (cw - uw) / 2, top + vh + 8, uw, color, 7)
    sub(c, m.label, x0 + 30, top + vh + 56, cw - 60, lh, { size: 34, align: 'center' })
    if (m.detail) body(c, [para(m.detail)], x0 + 30, top + vh + 56 + lh + 12, cw - 60, dh, { size: 22, align: 'center', min: 17 })
  })
}

/** a chart figure with its unit: the chart's own, else a short unit in brackets at the end of its title ("(mm)" gives "212 mm") */
function reading(s: C<'chart'>, x: number): string {
  if (s.unit) return withUnit(fmt(x), s.unit)
  const u = s.title.match(/\(([^(),]{1,10})\)\s*$/)?.[1]?.trim()
  if (!u) return fmt(x)
  const cur = u.match(/^([₹$€£])\s*(.*)$/)
  return cur ? `${cur[1]}${fmt(x)}${cur[2] ? ` ${cur[2]}` : ''}` : `${fmt(x)} ${u}`
}

/**
 * The chart written straight on the board in chalk (one series: chalk-grey bars with the highest in yellow), and at the right the reading the class should notice: the item's
 * name, its figure in yellow inside a pink chalk circle, a chalk arrow pointing back at the chart, and the takeaway under it.
 */
function chartChk(c: Ctx, s: C<'chart'>) {
  board(c)
  const y0 = head(c, s.title, c.M, c.M - 12, inner(c) * 0.72)
  const cw = Math.round(inner(c) * 0.64)
  const v = s.series[0]?.values ?? []
  const single = s.chartType === 'bar' && s.series.length === 1
  const n = isPie(s) ? s.labels.length : s.series.length
  const max = v.length ? v.indexOf(Math.max(...v.slice(0, s.labels.length))) : -1
  const at = isPie(s) || single ? max : Math.min(v.length, s.labels.length) - 1
  const cols = [yel(c, 3), pink(c, 3), sky(c, 3), mix(ink(c), c.bodyBg, 0.15), mix(pal(c).primary, c.bodyBg, 0.45), mix(pal(c).accent, c.bodyBg, 0.45)]
  const colors = single ? [mix(ink(c), c.bodyBg, 0.5), yel(c, 3)] : Array.from({ length: n }, (_, i) => cols[i % cols.length]!)
  const top = y0 + 6
  c.els.push({ type: 'chart', id: c.id(), x: c.M, y: top, width: cw, height: c.bottom - top, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), colors, legend: n > 1 ? 'bottom' : 'none', ...(single && at >= 0 ? { highlight: [s.labels[at]!] } : {}), animation: { type: 'wipe', delay: 200, duration: 700 } } as never)
  const px = c.M + cw + 90, pw = c.W - c.M - px
  const has = at >= 0 && v[at] !== undefined
  const tkH = Math.min(340, textNeed(c, 'body', [para(s.takeaway)], pw, 24) + 12)
  const block = (has ? 60 + 200 + 50 : 0) + tkH
  let y = Math.round(top + Math.max(0, (c.bottom - top - block) * 0.45))
  if (has) {
    const cap = isPie(s) ? (s.labels[at] ?? '') : [s.series.length > 1 ? s.series[0]!.name : '', s.labels[at] ?? ''].filter(Boolean).join(' · ')
    if (cap) caps(c, cap, px, y, pw, 40, { align: 'center', valign: 'bottom', size: 20 })
    y += 60
    const val = reading(s, v[at]!)
    const vSize = Math.min(96, Math.round((pw - 80) / Math.max(3, val.length * 0.6)))
    text(c, 'metric', [para(val)], px + 20, y + 30, pw - 40, 140, vSize, { weight: 800, tracking: -1, align: 'center', valign: 'middle', min: 40, color: yel(c) })
    const rx = Math.min(pw / 2, (val.length * vSize * 0.6) / 2 + 70)
    ring(c, px + pw / 2, y + 100, rx, 98, pink(c, 3), 6, -4)
    arrow(c, px + pw / 2 - rx - 4, y + 150, px - 70, y + 190, line(c), 6)
    y += 250
  }
  body(c, [para(s.takeaway)], px, y, pw, tkH, { size: 24, color: ink(c), min: 18 })
}

/** The table written on the board: a faint yellow chalk band for the header row, chalk-white rules and every other row a shade lighter, under the chalk-underlined heading. */
function tableChk(c: Ctx, s: C<'table'>) {
  board(c)
  const y = head(c, s.title, c.M, c.M - 12, inner(c) * 0.72) + 8
  const room = c.bottom - y
  const weights = s.header.map((_, i) => (i === 0 ? (s.header.length > 3 ? 1.5 : 1.2) : 1))
  const t = fitTable(c, s.header, s.rows, inner(c), room, { max: 40, min: 20, weights })
  const th = Math.round(Math.min(room, t.h * 1.3))
  const hf = mix(yel(c, 3), c.bodyBg, 0.82)
  c.els.push({ type: 'table', id: c.id(), x: c.M, y, width: inner(c), height: th, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: t.f, columnWidths: t.shares, headerFill: hf, headerColor: yel(c, 4.5, hf), rowFill: 'none', altRowFill: mix(c.bodyBg, ink(c), 0.05), textColor: ink(c), borderColor: mix(ink(c), c.bodyBg, 0.68), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** Key words on cream index cards held to the board by magnets: a chalk-coloured strip along each card's top, the word in dark ink over a short coloured rule, what it means under it. */
function pillarsChk(c: Ctx, s: C<'pillars'>) {
  board(c)
  const tw = inner(c) * 0.72
  let y = head(c, s.title, c.M, c.M - 12, tw)
  if (s.intro) {
    const h = Math.min(140, textNeed(c, 'subtitle', [para(s.intro)], tw, 28) + 10)
    lead(c, s.intro, c.M, y - 8, tw, h, { size: 28 })
    y += h - 8
  }
  const n = s.pillars.length
  const gap = 44
  const cw = (inner(c) - gap * (n - 1)) / n
  const pad = 34
  const hh = Math.min(130, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 2 * pad, 36))) + 8)
  const dh = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 2 * pad, 26))) + 12
  const minTop = y + 50
  const cardH = Math.round(Math.min(c.bottom - minTop, Math.max(500, 56 + hh + 34 + dh + 30)))
  const top = Math.round(minTop + (c.bottom - minTop - cardH) * 0.45)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    const tone = [pal(c).primary, pal(c).accent, SKY][i % 3]!
    shape(c, '#000000', x + 8, top + 12, cw, cardH, { radius: 6, opacity: 0.3, decorative: true })
    shape(c, PAPER, x, top, cw, cardH, { radius: 6, animate: 'card' })
    shape(c, tone, x, top, cw, 14, { radius: 6, decorative: true })
    magnet(c, x + cw / 2, top + 4, [pal(c).accent, SKY, pal(c).primary][i % 3]!)
    sub(c, p.heading, x + pad, top + 56, cw - 2 * pad, hh, { size: 36, color: PAPER_INK, weight: 800 })
    shape(c, onPaper(tone), x + pad, top + 56 + hh + 10, 64, 7, { radius: 4, decorative: true })
    body(c, [para(p.detail)], x + pad, top + 56 + hh + 34, cw - 2 * pad, cardH - (56 + hh + 34) - 26, { size: 26, color: '#3A4740', min: 18 })
  })
}

/** The steps in a row of chalk circles joined by chalk arrows, the number in each (the last circled twice: where the steps arrive); each step's name in its chalk and its note under it. */
function processChk(c: Ctx, s: C<'process'>) {
  board(c)
  const y0 = head(c, s.title, c.M, c.M - 12, inner(c) * 0.72)
  const n = s.steps.length
  const cw = inner(c) / n
  const r = Math.round(Math.min(72, cw * 0.2))
  const lh = Math.min(100, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 36, 34))) + 8)
  const dh = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 44, 24))) + 12
  const block = 2 * r + 46 + lh + 10 + dh
  const top = Math.round(y0 + 20 + Math.max(0, (c.bottom - y0 - 20 - block) * 0.42))
  const cy = top + r
  s.steps.forEach((st, i) => {
    const cx = c.M + cw * i + cw / 2
    const color = chalk(c, i)
    circled(c, cx, cy, r, color, String(i + 1), Math.round(r * 0.9))
    if (i === n - 1) ring(c, cx, cy, r + 16, r * 0.92 + 14, color, 3, 8)
    if (i > 0) arrow(c, cx - cw + r + 22, cy + (i % 2 ? 6 : -6), cx - r - 24, cy + (i % 2 ? -4 : 4), line(c), 6)
    const ty = top + 2 * r + 46
    sub(c, st.label, cx - cw / 2 + 18, ty, cw - 36, lh, { size: 34, align: 'center', color: chalk(c, i, 3) })
    body(c, [para(st.detail)], cx - cw / 2 + 22, ty + lh + 10, cw - 44, c.bottom - ty - lh - 10, { size: 24, align: 'center', color: ink(c) })
  })
}

/** A number line across the board: a chalk line with an arrow head, a tick and a coloured dot for each step and small ticks between; the step's name above the line, its note below. */
function timelineChk(c: Ctx, s: C<'timeline'>) {
  board(c)
  const y0 = head(c, s.title, c.M, c.M - 12, inner(c) * 0.72)
  const n = s.steps.length
  const cw = inner(c) / n
  const lh = Math.min(100, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 30, 40))) + 8)
  const dh = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 40, 28))) + 12
  const block = lh + 34 + 52 + dh
  const top = Math.round(y0 + 16 + Math.max(0, (c.bottom - y0 - 16 - block) * 0.45))
  const ly = top + lh + 34
  // the line, written twice, and its arrow head
  const x0 = c.M - 20, x1 = c.W - c.M + 10
  shape(c, line(c), x0, ly - 4, x1 - x0, 8, { radius: 4, rotation: -0.2, decorative: true })
  shape(c, line(c), x0 + 40, ly + 7, x1 - x0 - 120, 3, { radius: 2, rotation: 0.15, opacity: 0.45, decorative: true })
  arrow(c, x1 - 40, ly, x1, ly, line(c), 8, { head: 34 })
  s.steps.forEach((st, i) => {
    const cx = c.M + cw * i + cw / 2
    const color = chalk(c, i)
    shape(c, line(c), cx - 3, ly - 24, 6, 48, { radius: 3, decorative: true })
    if (i < n - 1) shape(c, faint(c), cx + cw / 2 - 2, ly - 12, 4, 24, { radius: 2, decorative: true })
    shape(c, color, cx - 18, ly - 18, 36, 36, { shape: 'ellipse', animate: 'accent', decorative: true })
    sub(c, st.label, cx - cw / 2 + 15, top, cw - 30, lh, { size: 40, align: 'center', valign: 'bottom', color: chalk(c, i, 3) })
    body(c, [para(st.detail)], cx - cw / 2 + 20, ly + 52, cw - 40, c.bottom - ly - 52, { size: 28, align: 'center', color: ink(c) })
  })
}

/** A T-chart drawn on the board: the two headings in yellow and sky over a chalk crossbar, a chalk line down the middle, each side's points after chalk dashes. */
function comparisonChk(c: Ctx, s: C<'comparison'>) {
  board(c)
  const y0 = head(c, s.title, c.M, c.M - 12, inner(c) * 0.72)
  const cw = inner(c) / 2
  const hh = Math.min(120, Math.max(...[s.left.heading, s.right.heading].map((h) => textNeed(c, 'heading', [para(h)], cw - 100, 46))) + 8)
  const hy = y0 + 30
  const by = hy + hh + 24
  const mid = c.M + cw
  // the T: a crossbar and a stem, each with a lighter second pass
  shape(c, line(c), c.M - 10, by - 4, inner(c) + 20, 8, { radius: 4, rotation: -0.25, decorative: true })
  shape(c, line(c), c.M + 60, by + 8, inner(c) - 140, 3, { radius: 2, rotation: 0.2, opacity: 0.45, decorative: true })
  shape(c, line(c), mid - 4, hy - 10, 8, c.bottom - hy + 10, { radius: 4, rotation: 0.25, decorative: true })
  const sides = [{ side: s.left, color: yel(c), tint: 0 }, { side: s.right, color: sky(c), tint: 2 }]
  sides.forEach(({ side, color, tint }, i) => {
    const x = c.M + i * cw
    sub(c, side.heading, x + 50, hy, cw - 100, hh, { size: 46, align: 'center', valign: 'bottom', color, weight: 800 })
    dashList(c, side.bullets, x + (i ? 60 : 20), by + 44, cw - 90, c.bottom - by - 44, { size: 30, gap: 42, tint })
  })
}

/** A quick check: the question written large, the options in chalk-outlined boxes with chalk-circled letters; on the click, a pink chalk box and a tick mark the right one and the explanation appears after a chalk arrow. */
function quizChk(c: Ctx, s: C<'quiz'>) {
  board(c)
  const y0 = head(c, s.title, c.M, c.M - 12, inner(c) * 0.72, { size: 52, maxH: 130 })
  const qH = Math.min(180, textNeed(c, 'subtitle', [para(s.question)], inner(c), 38) + 12)
  const expH = s.explanation ? Math.min(150, textNeed(c, 'body', [para(s.explanation)], inner(c) - 90, 26) + 10) : 0
  const n = s.options.length
  const cols = n === 3 ? 3 : 2
  const rows = Math.ceil(n / cols)
  const gx = 44, gy = 30
  const rh0 = Math.min(190, (c.bottom - (expH ? expH + 44 : 0) - (y0 - 6 + qH + 30) - gy * (rows - 1)) / rows)
  const free = c.bottom - (y0 - 6 + qH + 30 + rows * rh0 + (rows - 1) * gy + (expH ? 44 + expH : 0))
  const qy = y0 - 6 + Math.max(0, Math.round(free * 0.35))
  lead(c, s.question, c.M, qy, inner(c), qH, { size: 38, color: ink(c), weight: 600 })
  const top = qy + qH + 30
  const cw = (inner(c) - gx * (cols - 1)) / cols
  const rh = rh0
  const boxes = s.options.map((o, i) => {
    const x = c.M + (i % cols) * (cw + gx), y = top + Math.floor(i / cols) * (rh + gy)
    shape(c, 'none', x, y, cw, rh, { radius: 18, stroke: faint(c), strokeWidth: 4, animate: 'card' })
    const r = Math.min(38, rh * 0.3)
    circled(c, x + 30 + r, y + rh / 2, r, chalk(c, i), LETTERS[i]!, Math.round(r * 0.95))
    body(c, [para(o)], x + 2 * r + 60, y + 8, cw - 2 * r - 90, rh - 16, { size: 28, color: ink(c), valign: 'middle', min: 16 })
    return { x, y, w: cw, h: rh }
  })
  const ids: string[] = []
  const b = boxes[s.answer]
  if (b) {
    ids.push(shape(c, 'none', b.x - 10, b.y - 10, b.w + 20, b.h + 20, { radius: 22, stroke: pink(c, 3), strokeWidth: 7, rotation: -0.6 }).id)
    ids.push(...tick(c, b.x + b.w - 70, b.y - 34, 64, pink(c, 3), { deco: false }).map((e) => e.id))
  }
  if (s.explanation) {
    const ey = Math.min(c.bottom - expH, top + rows * rh + (rows - 1) * gy + 44)
    ids.push(...arrow(c, c.M + 4, ey + 18, c.M + 62, ey + 18, pink(c, 3), 6, { deco: false, head: 24 }).map((e) => e.id))
    ids.push(body(c, [para(s.explanation)], c.M + 90, ey, inner(c) - 90, expH, { size: 26, color: ink(c), min: 15 }).id)
  }
  reveal(c, ids)
}

/** The picture as a print held by magnets at the right, tilted a little; at the left the heading and the points after chalk dashes, a pink chalk arrow pointing at the print. */
function splitChk(c: Ctx, s: C<'split-image-text'>) {
  board(c)
  const pw = 760, ph = 570
  const px = c.W - c.M - pw - 8, py = Math.round((c.H - ph) / 2) - 18
  print(c, px, py, pw, ph, 2, () => contentImage(c, s, px, py, pw, ph, 0, { rotation: 2 }))
  const x = c.M, w = px - c.M - 130
  const y0 = head(c, s.title, x, c.M - 12, w, { size: 56 })
  dashList(c, s.bullets, x, y0 + 20, w, c.bottom - y0 - 20, { size: 28, gap: 40 })
  arrow(c, px - 104, py + ph - 40, px - 40, py + ph - 96, pink(c, 3), 7, { head: 30 })
}

/** One number to remember: the figure very large in yellow inside a pink chalk circle, what it is under it, the context after chalk dashes; the photo as a print at the right. */
function bigNumberChk(c: Ctx, s: C<'big-number'>) {
  board(c)
  const pw = 560, ph = 700
  const px = c.W - c.M - pw - 6, py = Math.round((c.H - ph) / 2) - 18
  printOrNote(c, px, py, pw, ph, -2)
  const lw = px - c.M - 130
  const y0 = s.title ? head(c, s.title, c.M, c.M - 12, lw, { size: 48, maxH: 130 }) : c.M
  const n = s.context.length
  const labelH = Math.min(124, textNeed(c, 'subtitle', [para(s.label)], lw, 30) + 12)
  const ctxNeed = n ? s.context.reduce((a, t) => a + textNeed(c, 'body', [para(t)], lw - 52, 22) + 6, 0) + 16 * (n - 1) : 0
  const listH = Math.min(ctxNeed, 260)
  const vSize = Math.min(220, Math.round((lw - 160) / Math.max(2.2, s.value.length * 0.6)))
  const vh = Math.round(vSize * 1.15)
  const room = c.bottom - y0
  const block = 40 + vh + 50 + labelH + (n ? 36 + listH : 0)
  let y = Math.round(y0 + Math.max(0, (room - block) * 0.4)) + 30
  const estW = Math.min(lw - 120, s.value.length * vSize * 0.66)
  text(c, 'metric', [para(s.value)], c.M + 50, y, lw - 50, vh, vSize, { weight: 800, valign: 'middle', min: 72, color: yel(c), tracking: -3, lineHeight: 1 })
  ring(c, c.M + 50 + estW / 2, y + vh / 2, estW / 2 + 80, vh / 2 + 30, pink(c, 3), 7, -5)
  y += vh + 50
  lead(c, s.label, c.M, y, lw, labelH, { size: 30, color: ink(c), weight: 600 })
  y += labelH + 36
  if (n) dashList(c, s.context, c.M, y, lw, Math.min(listH + 20, c.bottom - y), { size: 22, gap: 16, color: quiet(c) })
}
const bigFits = (c: Ctx, s: C<'big-number'>) => wide(c) && s.value.length <= 10

/** The words large in chalk white after two pink quotation marks drawn on the board, the speaker after a chalk dash; the photo as a print at the left. */
function quoteChk(c: Ctx, s: C<'quote'>) {
  // a quote slide is given the plain surface; this design keeps its board
  c.bodyBg = pal(c).background
  shape(c, pal(c).background, 0, 0, c.W, c.H, { decorative: true, z: -100 })
  board(c)
  const pw = 520, ph = 660
  const has = !!c.photo
  if (has) photoPrint(c, c.M + 30, Math.round((c.H - ph) / 2) - 18, pw, ph, -2.5)
  const x = has ? c.M + 30 + pw + 150 : c.M + 160, w = c.W - c.M - x - (has ? 0 : 120)
  const aH = s.attribution ? 110 : 0
  const qNeed = Math.min(600, textNeed(c, 'quote', [para(s.quote)], w, 50) * 1.08 + 10)
  const markH = 120
  const block = markH + qNeed + 40 + aH
  const top = Math.max(c.M - 10, Math.round((c.bottom - block) / 2))
  // the quotation marks, drawn: two round heads with tails, in pink chalk
  const qc = pink(c, 3)
  for (const dx of [0, 52]) {
    shape(c, qc, x + dx, top + 40, 40, 40, { shape: 'ellipse', decorative: true })
    shape(c, qc, x + dx + 10, top + 4, 24, 46, { shape: 'polygon', points: [[1, 0], [0.92, 1], [0, 1]], decorative: true })
  }
  underline(c, x + 130, top + 70, 150, yel(c, 3), 6)
  const qy = top + markH
  const qh = Math.min(qNeed, c.bottom - qy - aH)
  text(c, 'quote', [para(s.quote)], x, qy, w, qh, 50, { weight: 600, lineHeight: 1.22, min: 30, valign: 'top', color: ink(c) })
  if (!s.attribution) return
  const ay = qy + qh + 40
  const m = s.attribution.match(/^([^,]{2,50}),\s*(.+)$/)
  dash(c, x, ay + 20, yel(c, 3))
  sub(c, m ? m[1]!.trim() : s.attribution, x + 50, ay, w - 50, 46, { size: 30, valign: 'middle', color: yel(c) })
  if (m) caps(c, m[2]!.trim(), x + 50, ay + 52, w - 50, 34, { color: quiet(c), size: 18 })
}
const quoteFits = (c: Ctx, s: C<'quote'>) => wide(c) && s.quote.length <= 240

export const SET: R5Set = {
  variants: {
    agenda: { 'chk-lesson': { draw: agendaChk, fits: W.fits } },
    metrics: { 'chk-figures': { draw: metricsChk, fits: W.fits } },
    chart: { 'chk-graph': { draw: chartChk, fits: W.fits } },
    table: { 'chk-ruled': { draw: tableChk, fits: W.fits } },
    pillars: { 'chk-cards': { draw: pillarsChk, fits: W.fits } },
    process: { 'chk-steps': { draw: processChk, fits: W.fits } },
    timeline: { 'chk-numberline': { draw: timelineChk, fits: W.fits } },
    comparison: { 'chk-tchart': { draw: comparisonChk, fits: W.fits } },
    quiz: { 'chk-check': { draw: quizChk, fits: W.fits } },
    'split-image-text': { 'chk-pinned': { draw: splitChk, fits: W.fits } },
    'big-number': { 'chk-circled': { draw: bigNumberChk, own: true, fits: bigFits } },
    quote: { 'chk-voice': { draw: quoteChk, own: true, fits: quoteFits } },
  },
  covers: { 'chk-cover': { draw: coverChk, fits: W.fits } },
}
