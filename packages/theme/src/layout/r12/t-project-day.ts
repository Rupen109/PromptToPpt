import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { contentImage, contrastRatio, fmt, inkOn, inner, mix, n2, pal, para, picture, shape, solid, text, textNeed, withUnit, type Ctx, type Cover, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 12, Education (a FREE DOWNLOAD template, 2026-12-18): the compositions of one template, none shared with any other.
 *  · PROJECT DAY (dark)  pjd-*  a final-year project, seminar or internship talk pinned to a dark slate PROJECT BOARD: kanban lanes (tall rounded columns, each with a coloured
 *    header bar and a row of count dots), cards held to the board by translucent tape strips and round pins, small coloured label pills over every heading (the labels of a
 *    kanban card), sticky notes for lessons learned, and the demo shown in a browser-window card. Orange and mint on slate, a sturdy grotesk.
 * Every word and figure a composition writes comes from the slide's own content (card numbers only count the slide's own items); the board, tape, pins and pills are shapes.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
const wide = (c: Ctx) => c.W >= c.H * 1.6
const isDarkBg = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')

/** the design's own text colour (near-white on the slate) */
const ink = (c: Ctx) => pal(c).textPrimary
/** a colour moved toward the ink until it reads at `need` on `on` (the ground by default) */
function tone(c: Ctx, hex: string, need = 4.5, on?: string): string {
  const bg = on ?? c.bodyBg
  let x = hex
  for (let i = 0; i < 20 && contrastRatio(x, bg) < need; i++) x = mix(x, ink(c), 0.14)
  return x
}
const orange = (c: Ctx, need = 4.5, on?: string) => tone(c, pal(c).primary, need, on)
const mint = (c: Ctx, need = 4.5, on?: string) => tone(c, pal(c).accent, need, on)
/** the two colours in turn */
const hue = (c: Ctx, i: number, need = 4.5, on?: string) => (i % 2 ? mint(c, need, on) : orange(c, need, on))
/** quiet text, faint marks */
const quiet = (c: Ctx) => mix(ink(c), c.bodyBg, 0.28)
const faint = (c: Ctx) => mix(ink(c), c.bodyBg, 0.72)
/** a kanban lane (a shade lighter than the board) and a card (lighter again); on a light design, a card is near-white */
const laneFill = (c: Ctx) => mix(c.bodyBg, ink(c), isDarkBg(c) ? 0.05 : 0.04)
const cardFill = (c: Ctx) => (isDarkBg(c) ? mix(c.bodyBg, ink(c), 0.11) : mix(c.bodyBg, '#FFFFFF', 0.75))
/** the pale sticky-note papers and the dark ink written on them */
const NOTE_INK = '#15191F'
const notePaper = (c: Ctx, i: number) => [mix(pal(c).primary, '#FFFFFF', 0.72), mix(pal(c).accent, '#FFFFFF', 0.68), '#F2EEE3'][i % 3]!

// ═══════════════════════════ THE SIGNATURE ═══════════════════════════

/** A strip of translucent tape, a little askew. */
const tape = (c: Ctx, x: number, y: number, w: number, color: string, rot = -3) => {
  shape(c, mix(color, '#FFFFFF', 0.3), Math.round(x), Math.round(y), Math.round(w), 30, { rotation: rot, opacity: 0.82, decorative: true })
  shape(c, '#FFFFFF', Math.round(x + 6), Math.round(y + 5), Math.round(w - 12), 4, { rotation: rot, opacity: 0.25, decorative: true })
}
/** A round push-pin: a shadow, the head and a highlight. */
function pin(c: Ctx, cx: number, cy: number, color: string, r = 14) {
  shape(c, '#000000', Math.round(cx - r + 3), Math.round(cy - r + 6), 2 * r, 2 * r, { shape: 'ellipse', opacity: 0.35, decorative: true })
  shape(c, color, Math.round(cx - r), Math.round(cy - r), 2 * r, 2 * r, { shape: 'ellipse', decorative: true })
  shape(c, '#FFFFFF', Math.round(cx - r * 0.5), Math.round(cy - r * 0.6), Math.round(r * 0.7), Math.round(r * 0.5), { shape: 'ellipse', opacity: 0.55, decorative: true })
}
/** the label pills of a kanban card (no words): orange, mint and grey */
function pills(c: Ctx, x: number, y: number) {
  shape(c, pal(c).primary, x, y, 72, 14, { radius: 7, decorative: true })
  shape(c, pal(c).accent, x + 84, y, 46, 14, { radius: 7, decorative: true })
  shape(c, faint(c), x + 142, y, 28, 14, { radius: 7, decorative: true })
}
/** A card on the board: a soft shadow, the card, and (when asked) a tape strip or a pin at its top. Returns nothing; text goes on it at an inset. */
function card(c: Ctx, x: number, y: number, w: number, h: number, o: { tape?: string; pin?: string; fill?: string; edge?: string; rot?: number } = {}) {
  const f = o.fill ?? cardFill(c)
  shape(c, '#000000', Math.round(x + 6), Math.round(y + 10), Math.round(w), Math.round(h), { radius: 14, opacity: isDarkBg(c) ? 0.32 : 0.08, decorative: true })
  shape(c, f, Math.round(x), Math.round(y), Math.round(w), Math.round(h), { radius: 14, animate: 'card', ...(isDarkBg(c) ? {} : { stroke: mix(ink(c), c.bodyBg, 0.85), strokeWidth: 2 }) })
  if (o.edge) shape(c, o.edge, Math.round(x), Math.round(y + 18), 8, Math.max(10, Math.round(h - 36)), { radius: 4, decorative: true })
  if (o.tape) tape(c, x + w / 2 - Math.min(70, w * 0.22), y - 14, Math.min(140, w * 0.44), o.tape, o.rot ?? -3)
  if (o.pin) pin(c, x + w / 2, y + 6, o.pin)
}
/** A kanban lane: a tall rounded column a shade lighter than the board, a coloured header bar, and a dot for each card it holds. Locked decoration. */
function lane(c: Ctx, x: number, y: number, w: number, h: number, color: string, count = 0) {
  shape(c, laneFill(c), Math.round(x), Math.round(y), Math.round(w), Math.round(h), { radius: 22, decorative: true })
  shape(c, color, Math.round(x + 26), Math.round(y + 22), 64, 8, { radius: 4, decorative: true })
  for (let k = 0; k < Math.min(count, 8); k++) shape(c, faint(c), Math.round(x + w - 40 - k * 22), Math.round(y + 20), 12, 12, { shape: 'ellipse', decorative: true })
}

/** small spaced capitals */
const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, o.size ?? 16, { color: o.color ?? mint(c), uppercase: true, tracking: 2.5, weight: 700, min: 14, animate: false, align: o.align ?? 'left', valign: o.valign ?? 'top' })
/** The heading of every content slide: the kanban label pills, then the title in bold grotesk. Returns the y under it. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; maxH?: number } = {}): number {
  pills(c, x, y)
  const size = o.size ?? 58
  const ps = [para(title)]
  const h = Math.round(Math.min(o.maxH ?? size * 2.4, Math.max(size * 1.2, textNeed(c, 'title', ps, w, size) * 1.05 + 6)))
  text(c, 'title', ps, x, y + 32, w, h, size, { weight: 700, lineHeight: 1.08, min: 38, valign: 'top', color: ink(c), tracking: -0.5, uppercase: false })
  return y + 32 + h + 36
}
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 28, { weight: 700, uppercase: false, tracking: 0, min: 20, animate: false, lineHeight: 1.12, valign: o.valign ?? 'top', align: o.align ?? 'left', color: o.color ?? ink(c) })
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center' | 'right'; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 20, { min: o.min ?? 15, animate: false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.weight ? { weight: o.weight } : {}) })
const figure = (c: Ctx, t: string, x: number, y: number, w: number, h: number, size: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; min?: number } = {}) =>
  text(c, 'metric', [para(t)], x, y, w, h, size, { weight: 700, tracking: -1, lineHeight: 1, min: o.min ?? 32, valign: o.valign ?? 'bottom', align: o.align ?? 'left', color: o.color ?? ink(c) })
function oneLine(c: Ctx, t: string, w: number, max: number, min = 36): number {
  let size = max
  while (size > min && textNeed(c, 'metric', [para(t)], w * 0.9, size) > size * 1.3) size -= 4
  return size
}
/** a numbered chip (01, 02…): a small solid tag with its number in the ink that reads on it */
function chip(c: Ctx, i: number, x: number, y: number, color: string) {
  const f = solid(color)
  shape(c, f, Math.round(x), Math.round(y), 58, 36, { radius: 8, animate: false })
  text(c, 'metric', [para(n2(i))], Math.round(x), Math.round(y), 58, 36, 20, { color: inkOn(c, f), weight: 700, align: 'center', valign: 'middle', min: 16, animate: false, tracking: 0 })
}
/** a list's heights: each item's own need, shared out when they do not all fit */
function share(needs: number[], room: number, gap: number) {
  const total = needs.reduce((a, b) => a + b, 0) + gap * Math.max(0, needs.length - 1)
  const k = total > room ? Math.max(0.2, (room - gap * Math.max(0, needs.length - 1)) / Math.max(1, total - gap * Math.max(0, needs.length - 1))) : 1
  return needs.map((x) => Math.floor(x * k))
}
/** the parts of a subtitle written with separators ("Final Year Project · Team: … · Guide: …") */
const parts = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)
const labelled = (p: string) => p.match(/^([^:]{2,22}):\s+(.+)$/)

/** An abstract card for a board with no picture: a label pill, three bars of "text" and two checkboxes. No words. */
function sketchCard(c: Ctx, x: number, y: number, w: number, h: number, i: number) {
  card(c, x, y, w, h, { tape: i % 2 ? pal(c).primary : pal(c).accent, rot: i % 2 ? 3 : -3 })
  shape(c, hue(c, i, 3, cardFill(c)), x + 28, y + 34, 64, 12, { radius: 6, decorative: true })
  const lines = Math.max(1, Math.min(3, Math.floor((h - 90) / 34)))
  for (let k = 0; k < lines; k++) shape(c, faint(c), x + 28, y + 66 + k * 30, Math.round((w - 56) * [0.86, 0.64, 0.74][k]!), 10, { radius: 5, decorative: true })
  if (h > 190) for (let k = 0; k < 2; k++) shape(c, 'none', x + 28 + k * 40, y + h - 52, 24, 24, { radius: 5, stroke: faint(c), strokeWidth: 3, decorative: true })
}
/** A browser window card: the frame, a top bar with three dots and an address pill; `draw` fills the window. Returns the window's inner box. */
function browser(c: Ctx, x: number, y: number, w: number, h: number) {
  const bar = 48
  card(c, x, y, w, h)
  shape(c, mix(cardFill(c), '#000000', 0.18), x, y, w, bar, { radius: 14, decorative: true })
  const dots = [pal(c).primary, pal(c).accent, faint(c)]
  dots.forEach((d, k) => shape(c, d, x + 24 + k * 28, y + 17, 16, 16, { shape: 'ellipse', decorative: true }))
  shape(c, mix(cardFill(c), ink(c), 0.12), x + 130, y + 12, Math.round(Math.min(420, w * 0.5)), 24, { radius: 12, decorative: true })
  return { ix: x + 12, iy: y + bar + 6, iw: w - 24, ih: h - bar - 18 }
}

// ═══════════════════════════ COVERS ═══════════════════════════

/** what a cover's subtitle holds: a kicker (a short first part), a sentence (a part with no "Label:"), and up to four "Label: value" rows (the team, the guide, the college) */
function coverParts(subtitle?: string) {
  const ps = parts(subtitle)
  const kicker = ps.length >= 2 && ps[0]!.length <= 48 && !labelled(ps[0]!) ? ps[0]! : ''
  let rest = kicker ? ps.slice(1) : ps
  let sentence = ''
  if (rest.length && !labelled(rest[0]!) && (rest[0]!.length > 40 || rest.length === 1)) { sentence = rest[0]!; rest = rest.slice(1) }
  return { kicker, sentence, rows: rest.slice(0, 4) }
}

/**
 * Title, section and closing: at the right, the board itself (one wide lane holding the photo on a taped card and two sketch cards under it; with no photo, a browser card);
 * at the left, the label pills, the kicker in mint capitals, the title very large in bold grotesk, an orange bar, the sentence, and the "Label: value" lines as pinned chips.
 */
function coverPjd(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  const bw = 760, bx = c.W - c.M - bw, by = 70, bh = c.H - 140
  lane(c, bx - 30, by, bw + 60, bh, pal(c).primary, 3)
  const ph = Math.round(bh * 0.56)
  if (c.photo) {
    card(c, bx, by + 70, bw, ph, { tape: pal(c).accent, rot: -2 })
    picture(c, c.photo, bx + 16, by + 86, bw - 32, ph - 32, { kb: false, radius: 6 })
    tape(c, bx + bw - 130, by + 70 + ph - 22, 120, pal(c).primary, 4)
  } else {
    const b = browser(c, bx, by + 70, bw, ph)
    for (let k = 0; k < 3; k++) shape(c, faint(c), b.ix + 40, b.iy + 60 + k * 50, Math.round((b.iw - 80) * [0.7, 0.9, 0.5][k]!), 18, { radius: 9, decorative: true })
  }
  const sy = by + 70 + ph + 50, sh = by + bh - 30 - sy
  sketchCard(c, bx, sy, bw / 2 - 16, sh, 0)
  sketchCard(c, bx + bw / 2 + 16, sy, bw / 2 - 16, sh, 1)
  // the words
  const x = c.M, w = bx - 30 - 90 - x
  const { kicker, sentence, rows } = coverParts(s.subtitle)
  const tSize = kind === 'title' ? 104 : 92
  const tp = [para(s.title)]
  const tH = Math.round(Math.min(rows.length >= 3 ? 330 : 420, Math.max(tSize * 1.12, textNeed(c, 'title', tp, w, tSize) * 1.05 + 8)))
  const sH = sentence ? Math.round(Math.min(150, textNeed(c, 'subtitle', [para(sentence)], w, 26) + 10)) : 0
  const rh = 78
  const block = 40 + (kicker ? 54 : 0) + tH + 50 + (sH ? sH + 24 : 0) + (rows.length ? 20 + rows.length * rh : 0)
  let y = Math.max(c.M - 20, Math.round((c.H - block) / 2))
  pills(c, x, y)
  y += 40
  if (kicker) { caps(c, kicker, x, y, w, 44, { size: 20, valign: 'middle' }); y += 58 }
  text(c, 'title', tp, x, y, w, tH, tSize, { weight: 700, lineHeight: 1.02, min: 50, valign: 'bottom', color: ink(c), tracking: -2, uppercase: false })
  y += tH + 20
  shape(c, orange(c, 3), x, y, 140, 10, { radius: 5, animate: 'accent' })
  y += 30
  if (sentence) { text(c, 'subtitle', [para(sentence)], x, y, w, sH, 26, { min: 20, animate: false, color: quiet(c), valign: 'top' }); y += sH + 24 }
  if (!rows.length) return
  y += 20
  rows.forEach((p, i) => {
    const yy = y + i * rh
    const cf = cardFill(c)
    shape(c, cf, x, yy, w, rh - 14, { radius: 12, animate: false })
    pin(c, x + 28, yy + (rh - 14) / 2, i % 2 ? pal(c).accent : pal(c).primary, 11)
    const m = labelled(p)
    const runs = m ? [{ text: `${m[1]}: `, bold: true, color: hue(c, i, 4.5, cf) }, { text: m[2]! }] : [{ text: p }]
    text(c, 'caption', [{ runs }], x + 56, yy, w - 72, rh - 14, 20, { min: 14, animate: false, valign: 'middle', color: ink(c), uppercase: false, tracking: 0 })
  })
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The agenda as a backlog: the items as taped cards stacked down two or three kanban lanes, each with its numbered chip, its name and its line. */
function agendaPjd(c: Ctx, s: C<'agenda'>) {
  const x = c.M, w = inner(c)
  const y0 = head(c, s.title, x, c.M - 34, w * 0.7)
  const n = s.items.length
  const cols = n <= 3 ? n : n === 4 ? 2 : 3
  const rows = Math.ceil(n / cols)
  const gap = 36
  const lw = (w - gap * (cols - 1)) / cols
  const lt = y0, lh = c.bottom - lt
  const pad = 22
  const cardTop = lt + 62
  const cg = 30
  const ch = Math.min(rows === 1 ? 320 : 300, (lh - 62 - pad - cg * (rows - 1)) / rows)
  for (let k = 0; k < cols; k++) lane(c, x + k * (lw + gap), lt, lw, lh, k % 2 ? pal(c).accent : pal(c).primary, Math.min(rows, n - k * rows))
  s.items.forEach((it, i) => {
    const col = Math.floor(i / rows), row = i % rows
    const cx = x + col * (lw + gap) + pad, cy = cardTop + row * (ch + cg), cw = lw - 2 * pad
    card(c, cx, cy, cw, ch, { tape: i % 2 ? pal(c).accent : pal(c).primary, rot: i % 2 ? 3 : -3 })
    chip(c, i, cx + 24, cy + 28, i % 2 ? pal(c).accent : pal(c).primary)
    const tw = cw - 48
    const lbH = Math.round(Math.min(it.detail ? (ch - 84) * 0.55 : ch - 100, textNeed(c, 'heading', [para(it.label)], tw, 30) + 8))
    sub(c, it.label, cx + 24, cy + 76, tw, lbH, { size: 30 })
    if (it.detail) body(c, [para(it.detail)], cx + 24, cy + 80 + lbH, tw, Math.max(28, ch - 96 - lbH), { size: 21, min: 14 })
  })
}

/**
 * The problem as an issue ticket: a big card with an orange edge, the figure very large in orange, what it is, and the context as a checklist of open boxes; the photo on a
 * taped card at the right.
 */
function bigNumberPjd(c: Ctx, s: C<'big-number'>) {
  const x = c.M, w = inner(c)
  const pw = 600
  const has = !!c.photo
  const lw = has ? w - pw - 70 : w
  const y0 = s.title ? head(c, s.title, x, c.M - 34, lw, { size: 52, maxH: 150 }) : c.M
  if (has) {
    const py = c.M - 10, ph = c.bottom - py
    card(c, x + w - pw, py, pw, ph, { tape: pal(c).accent, rot: 3 })
    picture(c, c.photo!, x + w - pw + 16, py + 16, pw - 32, ph - 32, { kb: false, radius: 6 })
  }
  const top = y0, th = c.bottom - top
  const cf = cardFill(c)
  card(c, x, top, lw, th, { edge: orange(c, 3, cf), pin: pal(c).primary })
  const pad = 54, tx = x + pad, tw = lw - pad - 40
  const n = s.context.length
  const labelH = Math.round(Math.min(120, textNeed(c, 'subtitle', [para(s.label)], tw, 30) + 10))
  const ctxNeed = s.context.map((t) => Math.min(110, textNeed(c, 'body', [para(t)], tw - 50, 21) + 8))
  const room = th - 70
  const ctxH = share(ctxNeed, Math.max(60, room * 0.45), 14)
  const ctxTot = n ? ctxH.reduce((a, b) => a + b, 0) + 14 * (n - 1) : 0
  const vSize = Math.min(oneLine(c, s.value, tw, 190, 72), Math.max(72, Math.round((room - labelH - ctxTot - 70) / 1.1)))
  const vh = Math.round(vSize * 1.08)
  let y = top + 44 + Math.round(Math.max(0, room - vh - 20 - labelH - 30 - ctxTot) * 0.35)
  figure(c, s.value, tx, y, tw, vh, vSize, { color: orange(c, 3, cf), min: 60 })
  y += vh + 20
  text(c, 'subtitle', [para(s.label)], tx, y, tw, labelH, 30, { min: 18, animate: false, color: ink(c), weight: 600, valign: 'top' })
  y += labelH + 30
  s.context.forEach((t, i) => {
    shape(c, 'none', tx, y + 6, 24, 24, { radius: 5, stroke: mint(c, 3, cf), strokeWidth: 3, decorative: true })
    body(c, [para(t)], tx + 46, y, tw - 46, Math.max(30, ctxH[i]!), { size: 21, color: ink(c), min: 14 })
    y += ctxH[i]! + 14
  })
}
const bigFits = (c: Ctx, s: C<'big-number'>) => wide(c) && s.value.length <= 12

/** Objectives as pinned cards in a row: a coloured band at each card's top, an empty checkbox, the objective's name and what it means. */
function pillarsPjd(c: Ctx, s: C<'pillars'>) {
  const x = c.M, w = inner(c)
  let y = head(c, s.title, x, c.M - 34, w * 0.72)
  if (s.intro) {
    const ip = [para(s.intro)]
    const ih = Math.round(Math.min(110, textNeed(c, 'body', ip, w * 0.78, 22) + 8))
    body(c, ip, x, y - 14, w * 0.78, ih, { size: 22, min: 15 })
    y += ih - 4
  }
  const n = s.pillars.length
  const gap = 40
  const cw = (w - gap * (n - 1)) / n
  const pad = 32
  const hh = Math.round(Math.min(130, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 2 * pad, 32))) + 8))
  const dh = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 2 * pad, 22))) + 12
  const minTop = y + 40
  const cardH = Math.round(Math.min(c.bottom - minTop, Math.max(440, 110 + hh + 16 + dh + 30)))
  const top = Math.round(minTop + (c.bottom - minTop - cardH) * 0.4)
  const cf = cardFill(c)
  s.pillars.forEach((p, i) => {
    const cx = x + i * (cw + gap)
    card(c, cx, top, cw, cardH)
    shape(c, i % 2 ? pal(c).accent : pal(c).primary, Math.round(cx), top, Math.round(cw), 12, { radius: 6, decorative: true })
    pin(c, cx + cw / 2, top + 6, i % 2 ? pal(c).primary : pal(c).accent)
    shape(c, 'none', Math.round(cx + pad), top + 48, 38, 38, { radius: 8, stroke: hue(c, i, 3, cf), strokeWidth: 4, decorative: true })
    sub(c, p.heading, cx + pad, top + 108, cw - 2 * pad, hh, { size: 32 })
    body(c, [para(p.detail)], cx + pad, top + 108 + hh + 16, cw - 2 * pad, cardH - (108 + hh + 16) - 24, { size: 22, min: 14 })
  })
}

/** Existing against proposed as two lanes: the old system's points on plain cards in a grey lane, the new system's on cards edged in mint in a mint lane, an orange arrow between. */
function comparisonPjd(c: Ctx, s: C<'comparison'>) {
  const x = c.M, w = inner(c)
  const y0 = head(c, s.title, x, c.M - 34, w * 0.74)
  const gut = 100
  const lw = (w - gut) / 2
  const top = y0, lh = c.bottom - top
  const sides = [s.left, s.right]
  const pad = 24
  const hh = Math.round(Math.min(110, Math.max(...sides.map((sd) => textNeed(c, 'heading', [para(sd.heading)], lw - 2 * pad - 120, 32))) + 8))
  const ax = Math.round(x + lw + gut / 2)
  shape(c, orange(c, 3), ax - 34, Math.round(top + lh / 2 - 34), 68, 68, { shape: 'polygon', points: [[0, 0.3], [0.55, 0.3], [0.55, 0], [1, 0.5], [0.55, 1], [0.55, 0.7], [0, 0.7]], decorative: true })
  sides.forEach((sd, k) => {
    const lx = x + k * (lw + gut)
    lane(c, lx, top, lw, lh, k === 0 ? faint(c) : pal(c).accent, sd.bullets.length)
    const lf = laneFill(c)
    sub(c, sd.heading, lx + pad + 2, top + 46, lw - 2 * pad - 4, hh, { size: 32, color: k === 0 ? ink(c) : mint(c, 4.5, lf) })
    const ly = top + 46 + hh + 20
    const room = c.bottom - 22 - ly
    const needs = sd.bullets.map((b) => textNeed(c, 'body', [para(b)], lw - 2 * pad - 60, 22) + 36)
    const hs = share(needs.map((h) => Math.max(h, Math.min(130, (room - 16 * (needs.length - 1)) / needs.length))), room, 16)
    let y = ly
    sd.bullets.forEach((b, i) => {
      card(c, lx + pad, y, lw - 2 * pad, hs[i]!, { edge: k === 0 ? faint(c) : pal(c).accent })
      body(c, [para(b)], lx + pad + 32, y + 10, lw - 2 * pad - 52, Math.max(28, hs[i]! - 20), { size: 22, color: ink(c), valign: 'middle', min: 14 })
      y += hs[i]! + 16
    })
  })
}

/** The modules as a pipeline: pinned cards in a row on a wire, each with its numbered chip, its name and what it does, orange arrows on the wire between them. */
function processPjd(c: Ctx, s: C<'process'>) {
  const x = c.M, w = inner(c)
  const y0 = head(c, s.title, x, c.M - 34, w * 0.74)
  const n = s.steps.length
  const gap = 64
  const cw = (w - gap * (n - 1)) / n
  const pad = 26
  const lh = Math.round(Math.min(110, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 2 * pad, 28))) + 8))
  const dh = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 2 * pad, 21))) + 12
  const minTop = y0 + 30
  const cardH = Math.round(Math.min(c.bottom - minTop, Math.max(420, 96 + lh + 12 + dh + 26)))
  const top = Math.round(minTop + (c.bottom - minTop - cardH) * 0.4)
  const wy = Math.round(top + cardH / 2)
  shape(c, faint(c), x, wy - 3, w, 6, { radius: 3, decorative: true })
  s.steps.forEach((st, i) => {
    const cx = x + i * (cw + gap)
    card(c, cx, top, cw, cardH, { pin: i % 2 ? pal(c).accent : pal(c).primary })
    chip(c, i, cx + pad, top + 36, i % 2 ? pal(c).accent : pal(c).primary)
    sub(c, st.label, cx + pad, top + 90, cw - 2 * pad, lh, { size: 28 })
    body(c, [para(st.detail)], cx + pad, top + 90 + lh + 12, cw - 2 * pad, cardH - (90 + lh + 12) - 18, { size: 21, min: 14 })
    if (i < n - 1) shape(c, orange(c, 3), Math.round(cx + cw + gap / 2 - 14), wy - 18, 28, 36, { shape: 'polygon', points: [[0, 0], [1, 0.5], [0, 1]], decorative: true })
  })
}

/** The tech stack on one big card taped at two corners: the header row on a solid orange band, rows divided by light rules, every other row a shade lighter. */
function tablePjd(c: Ctx, s: C<'table'>) {
  const x = c.M, w = inner(c)
  const y0 = head(c, s.title, x, c.M - 34, w * 0.76)
  const pad = 36
  const room = c.bottom - y0 - 2 * pad
  const weights = s.header.map((_, i) => (i === 0 ? (s.header.length > 3 ? 1.4 : 1.2) : 1))
  const t = fitTable(c, s.header, s.rows, w - 2 * pad, room, { max: 36, min: 20, weights })
  const ch = Math.round(Math.min(c.bottom - y0, t.h + 2 * pad))
  card(c, x, y0, w, ch)
  tape(c, x - 30, y0 + 6, 130, pal(c).primary, -34)
  tape(c, x + w - 100, y0 + 6, 130, pal(c).accent, 34)
  const cf = cardFill(c)
  const hf = solid(pal(c).primary)
  c.els.push({ type: 'table', id: c.id(), x: x + pad, y: y0 + pad, width: w - 2 * pad, height: t.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: t.f, columnWidths: t.shares, headerFill: hf, headerColor: inkOn(c, hf), rowFill: 'none', altRowFill: mix(cf, ink(c), 0.05), textColor: ink(c), borderColor: mix(ink(c), cf, 0.78), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** The sprints as kanban lanes, one per step: the step's name at the lane's head in orange or mint, its work on a taped card in the lane. */
function timelinePjd(c: Ctx, s: C<'timeline'>) {
  const x = c.M, w = inner(c)
  const y0 = head(c, s.title, x, c.M - 34, w * 0.74)
  const n = s.steps.length
  const gap = 26
  const lw = (w - gap * (n - 1)) / n
  const pad = 20
  const lf = laneFill(c)
  const lh = Math.round(Math.min(110, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], lw - 2 * pad, 30))) + 8))
  // the lanes are as tall as what they hold (one card each, all the same height), and sit in the room a little above the middle
  const need = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], lw - 2 * pad - 44, 24))) + 48
  const room = c.bottom - y0
  const chH = Math.round(Math.min(room - (46 + lh + 34) - 30, Math.max(320, need)))
  const laneH = 46 + lh + 34 + chH + 30
  const top = Math.round(y0 + Math.max(0, room - laneH) * 0.35)
  s.steps.forEach((st, i) => {
    const lx = x + i * (lw + gap)
    lane(c, lx, top, lw, laneH, i % 2 ? pal(c).accent : pal(c).primary, 1)
    sub(c, st.label, lx + pad + 6, top + 46, lw - 2 * pad - 6, lh, { size: 30, color: hue(c, i, 4.5, lf) })
    const cy = top + 46 + lh + 34
    card(c, lx + pad, cy, lw - 2 * pad, chH, { tape: i % 2 ? pal(c).accent : pal(c).primary, rot: i % 2 ? 3 : -3 })
    body(c, [para(st.detail)], lx + pad + 22, cy + 26, lw - 2 * pad - 44, chH - 40, { size: 24, color: ink(c), min: 14 })
  })
}

const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
/** a chart figure with its unit: the chart's own, else a short unit in brackets at the end of its title ("(%)" gives "96%") */
function reading(s: C<'chart'>, v: number): string {
  if (s.unit) return withUnit(fmt(v), s.unit)
  const u = s.title.match(/\(([^(),]{1,10})\)\s*$/)?.[1]?.trim()
  if (!u) return fmt(v)
  const cur = u.match(/^([₹$€£])\s*(.*)$/)
  if (cur) return `${cur[1]}${fmt(v)}${cur[2] ? ` ${cur[2]}` : ''}`
  return u === '%' ? `${fmt(v)}%` : `${fmt(v)} ${u}`
}

/** The results chart on a card pinned at both top corners (the first series or the best bar in orange); at the right, a taped callout card with the figure to notice and the takeaway. */
function chartPjd(c: Ctx, s: C<'chart'>) {
  const x = c.M, w = inner(c)
  const y0 = head(c, s.title, x, c.M - 34, w * 0.74, { size: 54 })
  const cw = Math.round(w * 0.65)
  const top = y0, ch = c.bottom - top
  card(c, x, top, cw, ch)
  pin(c, x + 34, top + 30, pal(c).primary)
  pin(c, x + cw - 34, top + 30, pal(c).accent)
  const cf = cardFill(c)
  const v = s.series[0]?.values ?? []
  const single = s.chartType === 'bar' && s.series.length === 1
  const big = v.length ? v.indexOf(Math.max(...v.slice(0, s.labels.length))) : -1
  const seq = [orange(c, 3, cf), mint(c, 3, cf), mix(ink(c), cf, 0.35), mix(pal(c).primary, cf, 0.5), mix(pal(c).accent, cf, 0.5), mix(ink(c), cf, 0.6)]
  const colors = single ? [mix(ink(c), cf, 0.55), orange(c, 3, cf)] : isPie(s) ? s.labels.map((_, i) => seq[i % seq.length]!) : s.series.map((_, i) => seq[i % seq.length]!)
  const many = isPie(s) ? s.labels.length > 1 : s.series.length > 1
  c.els.push({ type: 'chart', id: c.id(), x: x + 30, y: top + 60, width: cw - 60, height: ch - 84, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), colors, legend: many ? 'bottom' : 'none', ...(single && big >= 0 ? { highlight: [s.labels[big]!] } : {}), animation: { type: 'wipe', delay: 200, duration: 700 } } as never)
  const px = x + cw + 50, pw = x + w - px
  const at = isPie(s) || single ? big : Math.min(v.length, s.labels.length) - 1
  const pad = 32
  card(c, px, top + 20, pw, ch - 20, { tape: pal(c).accent, rot: 3 })
  let y = top + 70
  const iw = pw - 2 * pad
  if (at >= 0 && v[at] !== undefined) {
    const cap = isPie(s) || single ? (s.labels[at] ?? '') : [s.series[0]!.name, s.labels[at] ?? ''].filter(Boolean).join(' · ')
    const capH = Math.round(Math.min(80, textNeed(c, 'caption', [para(cap.toUpperCase())], iw, 16) + 8))
    caps(c, cap, px + pad, y, iw, capH, { color: mint(c, 4.5, cf) })
    y += capH + 10
    const rd = reading(s, v[at]!)
    const fs = oneLine(c, rd, iw, 92, 36)
    figure(c, rd, px + pad, y, iw, Math.round(fs * 1.2), fs, { valign: 'top', min: 32, color: orange(c, 3, cf) })
    y += Math.round(fs * 1.2) + 26
  }
  body(c, [para(s.takeaway)], px + pad, y, iw, Math.max(60, c.bottom - 20 - y), { size: 22, color: ink(c), min: 14 })
}

/** Test results as pinned score cards: the figure very large in orange or mint, its name in bold, its note under a short rule. */
function metricsPjd(c: Ctx, s: C<'metrics'>) {
  const x = c.M, w = inner(c)
  const y0 = head(c, s.title, x, c.M - 34, w * 0.74)
  const n = s.metrics.length
  const gap = 40
  const cw = (w - gap * (n - 1)) / n
  const pad = 32
  const cf = cardFill(c)
  const fs = Math.min(...s.metrics.map((m) => oneLine(c, m.value, cw - 2 * pad, 104, 40)))
  const vh = Math.round(fs * 1.2)
  const lh = Math.round(Math.min(120, Math.max(...s.metrics.map((m) => textNeed(c, 'heading', [para(m.label)], cw - 2 * pad, 30))) + 8))
  const dh = s.metrics.some((m) => m.detail) ? Math.round(Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'caption', [para(m.detail)], cw - 2 * pad, 20) : 0))) + 10) : 0
  const room = c.bottom - y0 - 20
  const cardH = Math.round(Math.min(room, 60 + vh + 24 + lh + (dh ? 26 + dh : 0) + 40))
  const top = Math.round(y0 + 20 + Math.max(0, room - cardH) * 0.4)
  s.metrics.forEach((m, i) => {
    const cx = x + i * (cw + gap)
    card(c, cx, top, cw, cardH, { pin: i % 2 ? pal(c).accent : pal(c).primary })
    figure(c, m.value, cx + pad, top + 56, cw - 2 * pad, vh, fs, { color: hue(c, i, 3, cf), min: 36 })
    sub(c, m.label, cx + pad, top + 56 + vh + 24, cw - 2 * pad, lh, { size: 30 })
    if (m.detail) {
      shape(c, faint(c), Math.round(cx + pad), top + 56 + vh + 24 + lh + 8, 56, 5, { radius: 3, decorative: true })
      text(c, 'caption', [para(m.detail)], cx + pad, top + 56 + vh + 24 + lh + 26, cw - 2 * pad, Math.max(30, cardH - (56 + vh + 24 + lh + 26) - 20), 20, { min: 14, color: quiet(c), animate: false })
    }
  })
}

/** The demo: the screenshot in a browser-window card taped to the board at the left; at the right the heading and the points as numbered chips. */
function splitPjd(c: Ctx, s: C<'split-image-text'>) {
  const x = c.M, w = inner(c)
  const bw = Math.round(w * 0.56)
  const top = c.M - 10, bh = c.bottom - top
  const b = browser(c, x, top, bw, bh)
  contentImage(c, s, b.ix, b.iy, b.iw, b.ih, 6)
  tape(c, x - 28, top - 4, 120, pal(c).primary, -32)
  tape(c, x + bw - 92, top - 4, 120, pal(c).accent, 32)
  const tx = x + bw + 70, tw = x + w - tx
  const y0 = head(c, s.title, tx, c.M - 34, tw, { size: 50, maxH: 200 })
  const needs = s.bullets.map((b2) => Math.min(190, textNeed(c, 'body', [para(b2)], tw - 80, 23) + 8))
  const hs = share(needs.map((h) => Math.max(h, 60)), c.bottom - y0, 30)
  let y = y0
  s.bullets.forEach((b2, i) => {
    chip(c, i, tx, y, i % 2 ? pal(c).accent : pal(c).primary)
    body(c, [para(b2)], tx + 80, y - 2, tw - 80, Math.max(36, hs[i]!), { size: 23, color: ink(c), min: 14 })
    y += hs[i]! + 30
  })
}

/** Challenges and learnings as sticky notes on the board: pale orange, mint and paper notes in a grid, each held by a strip of tape, a folded corner, dark ink. */
function titleBodyPjd(c: Ctx, s: C<'title-body'>) {
  const x = c.M, w = inner(c)
  const y0 = head(c, s.title, x, c.M - 34, w * 0.74)
  const n = s.bullets.length
  const cols = n <= 3 ? n : n === 4 ? 2 : 3
  const rows = Math.ceil(n / cols)
  const gx = 44, gy = 44
  const nw = (w - gx * (cols - 1)) / cols
  const room = c.bottom - y0 - 10
  const nh = Math.min(rows === 1 ? 420 : 330, (room - gy * (rows - 1)) / rows)
  const top = Math.round(y0 + 10 + Math.max(0, room - rows * nh - gy * (rows - 1)) * 0.4)
  const pad = 34
  s.bullets.forEach((b, i) => {
    const nx = Math.round(x + (i % cols) * (nw + gx)), ny = Math.round(top + Math.floor(i / cols) * (nh + gy))
    const paper = notePaper(c, i)
    shape(c, '#000000', nx + 8, ny + 12, Math.round(nw), Math.round(nh), { opacity: isDarkBg(c) ? 0.35 : 0.1, decorative: true })
    shape(c, paper, nx, ny, Math.round(nw), Math.round(nh), { animate: 'card' })
    shape(c, mix(paper, '#000000', 0.12), Math.round(nx + nw - 44), Math.round(ny + nh - 44), 44, 44, { shape: 'polygon', points: [[1, 0], [1, 1], [0, 1]], decorative: true })
    tape(c, nx + nw / 2 - 66, ny - 14, 132, i % 2 ? pal(c).primary : pal(c).accent, i % 2 ? 3 : -3)
    body(c, [para(b)], nx + pad, ny + 44, nw - 2 * pad, nh - 84, { size: 26, color: NOTE_INK, min: 14, valign: 'top', weight: 500 })
  })
}

/** Future scope as a roadmap of lanes: each phase's label on a solid tag at the lane's head, its heading, and its points on small edged cards. */
function roadmapPjd(c: Ctx, s: C<'roadmap'>) {
  const x = c.M, w = inner(c)
  const y0 = head(c, s.title, x, c.M - 34, w * 0.74)
  const n = s.phases.length
  const gap = 30
  const lw = (w - gap * (n - 1)) / n
  const pad = 22
  const hh = Math.round(Math.min(120, Math.max(...s.phases.map((p) => textNeed(c, 'heading', [para(p.heading)], lw - 2 * pad, 30))) + 8))
  // the lanes are as tall as the fullest one, and sit in the room a little above the middle
  const room = c.bottom - y0
  const needsOf = (p: C<'roadmap'>['phases'][number]) => p.bullets.map((b) => Math.max(120, textNeed(c, 'body', [para(b)], lw - 2 * pad - 44, 22) + 34))
  const fullest = Math.max(...s.phases.map((p) => { const ns = needsOf(p); return ns.reduce((a, b) => a + b, 0) + 14 * (ns.length - 1) }))
  const laneH = Math.round(Math.min(room, 112 + hh + 18 + fullest + 30))
  const top = Math.round(y0 + Math.max(0, room - laneH) * 0.35)
  const foot = top + laneH
  s.phases.forEach((p, i) => {
    const lx = x + i * (lw + gap)
    const color = i % 2 ? pal(c).accent : pal(c).primary
    lane(c, lx, top, lw, laneH, color, p.bullets.length)
    const tf = solid(color)
    const tagW = Math.round(Math.min(lw - 2 * pad, Math.max(130, p.label.length * 15 + 56)))
    shape(c, tf, lx + pad, top + 50, tagW, 44, { radius: 22, animate: false })
    text(c, 'caption', [{ runs: [{ text: p.label, bold: true }] }], lx + pad + 14, top + 50, tagW - 28, 44, 17, { min: 13, color: inkOn(c, tf), align: 'center', valign: 'middle', animate: false })
    sub(c, p.heading, lx + pad, top + 112, lw - 2 * pad, hh, { size: 30, color: ink(c) })
    const ly = top + 112 + hh + 18
    const hs = share(needsOf(p), foot - 24 - ly, 14)
    let y = ly
    p.bullets.forEach((b, k) => {
      card(c, lx + pad, y, lw - 2 * pad, hs[k]!, { edge: color })
      body(c, [para(b)], lx + pad + 26, y + 8, lw - 2 * pad - 40, Math.max(26, hs[k]! - 16), { size: 22, color: ink(c), valign: 'middle', min: 13 })
      y += hs[k]! + 14
    })
  })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'pjd-backlog': { draw: agendaPjd, fits: wide } },
    'big-number': { 'pjd-ticket': { draw: bigNumberPjd, own: true, fits: bigFits } },
    pillars: { 'pjd-goals': { draw: pillarsPjd, fits: wide } },
    comparison: { 'pjd-versus': { draw: comparisonPjd, fits: wide } },
    process: { 'pjd-pipeline': { draw: processPjd, fits: wide } },
    table: { 'pjd-stack': { draw: tablePjd, fits: wide } },
    timeline: { 'pjd-sprints': { draw: timelinePjd, fits: wide } },
    chart: { 'pjd-results': { draw: chartPjd, fits: wide } },
    metrics: { 'pjd-scorecards': { draw: metricsPjd, fits: wide } },
    'split-image-text': { 'pjd-demo': { draw: splitPjd, fits: wide } },
    'title-body': { 'pjd-notes': { draw: titleBodyPjd, fits: wide } },
    roadmap: { 'pjd-roadmap': { draw: roadmapPjd, fits: wide } },
  },
  covers: { 'pjd-cover': { draw: coverPjd, fits: wide } },
}
