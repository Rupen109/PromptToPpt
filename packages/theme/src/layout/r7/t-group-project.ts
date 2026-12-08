import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { chartEl, contentImage, contrastRatio, mix, n2, pal, para, picture, inkOn, shape, text, textNeed, type Cover, type Ctx, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 7, Education (docs/TEMPLATE_REDESIGN_PLAN.md "Round 7"): the compositions of one template, none shared with any other.
 *  · GROUP PROJECT (dark)  gpj-*  a group project on deep indigo-black: a slim lilac-to-blue strip down the right edge of every slide (a menu mark at the top, a ringed arrow at the foot),
 *    a soft cluster of blurred blue, pink and teal lights behind the title, enormous light capitals, thin outlined boxes with rounded corners that hold a light number and a few small words.
 *  · (The blurred lights are stacks of ellipses, each a radial gradient from the colour to the ground, nested exactly so that no edge shows.)
 * Colours come from the design (its primary is the blue, its accent the pink), so every composition also reads in any other template.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
type Align = 'left' | 'center' | 'right'
type VAlign = 'top' | 'middle' | 'bottom'
const wide = (c: Ctx) => c.W >= c.H * 1.6

// ── geometry: the strip at the right, the room beside it ─────────────────────

const STRIP = (c: Ctx) => Math.round(c.W * 0.056)
const LM = (c: Ctx) => Math.round(c.W * 0.075)
const RM = (c: Ctx) => c.W - STRIP(c) - Math.round(c.W * 0.04)
const CW = (c: Ctx) => RM(c) - LM(c)
const TOP = (c: Ctx) => Math.round(c.H * 0.13)

// ── colours ──────────────────────────────────────────────────────────────────

const INK = (c: Ctx) => pal(c).textPrimary
/** the lilac-blue of outlines, marks and small labels */
const PERI = (c: Ctx) => mix(pal(c).primary, pal(c).accent, 0.3)
/** the thin outline of a box: the lilac-blue pulled into the ground */
const STROKE = (c: Ctx) => mix(c.bodyBg, PERI(c), 0.62)
/** the lilac-blue as TEXT: light enough to read on the ground */
const PERI_T = (c: Ctx) => {
  for (const t of [0.3, 0.5, 0.7, 1]) { const x = mix(PERI(c), INK(c), t); if (contrastRatio(x, c.bodyBg) >= 4.5) return x }
  return INK(c)
}
const QUIET = (c: Ctx) => mix(INK(c), c.bodyBg, 0.12)
const BLUE = (c: Ctx) => pal(c).primary
const PINK = (c: Ctx) => pal(c).accent
const TEAL = (c: Ctx) => mix(pal(c).primary, '#5FD6C4', 0.62)
const LILAC = (c: Ctx) => mix(pal(c).primary, pal(c).accent, 0.45)

// ── the lights: blurred clouds of colour ──────────────────────────────────────

const chan = (h: string, i: number) => Number.parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16)
const hexOf = (r: number, g: number, b: number) => `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`.toUpperCase()
const lerp = (a: string, b: string, t: number) => hexOf(chan(a, 0) + (chan(b, 0) - chan(a, 0)) * t, chan(a, 1) + (chan(b, 1) - chan(a, 1)) * t, chan(a, 2) + (chan(b, 2) - chan(a, 2)) * t)
/** how much of a colour a light may reach at its brightest point: held back until the slide's ink still reads there */
function glowShare(c: Ctx, hex: string, share: number) {
  let t = share
  while (t > 0.05 && contrastRatio(mix(c.bodyBg, hex, t), INK(c)) < 4.2) t -= 0.03
  return t
}
/**
 * One blurred light: many thin see-through ellipses round one middle, each a little smaller than the last, so the colour piles up softly towards the middle and fades to nothing at the
 * edge (a blur: no ring, no seam, and where two lights overlap their colours simply add). The outer ellipses are the edge colour, the inner ones drift to the core colour; the
 * brightest point reaches `share` of the colour.
 */
function light(c: Ctx, cx: number, cy: number, rx: number, ry: number, edge: string, core: string, share: number) {
  const N = 20
  const t = glowShare(c, core, share)
  const each = 1 - (1 - t) ** (1 / N) // the opacity of one ellipse, so that N of them stacked reach t
  for (let i = 0; i < N; i++) {
    const p = 1 - (i / N) * 0.94
    const col = lerp(edge, core, i / (N - 1))
    shape(c, col, Math.round(cx - rx * p), Math.round(cy - ry * p), Math.round(2 * rx * p), Math.round(2 * ry * p), { shape: 'ellipse', opacity: each, decorative: true })
  }
}
/** the cluster behind a title: a large blue light, a pink one at its lower left, a teal point above it; `s` scales it (1 = about a fifth of the slide's width) */
function lights(c: Ctx, cx: number, cy: number, s = 1) {
  const r = c.W * 0.085 * s
  light(c, cx, cy, r * 1.9, r * 1.4, BLUE(c), mix(BLUE(c), LILAC(c), 0.55), 0.95)
  light(c, cx - r * 0.7, cy + r * 0.35, r * 1.2, r * 0.95, PINK(c), mix(PINK(c), INK(c), 0.15), 0.85)
  light(c, cx + r * 0.85, cy - r * 0.55, r * 0.75, r * 0.6, TEAL(c), TEAL(c), 0.8)
}

// ── the strip ────────────────────────────────────────────────────────────────

/** the slim strip down the right edge: lilac at the top, blue at the foot; a menu mark at the top, a ringed arrow at the foot; drawn first on every slide */
function chrome(c: Ctx) {
  const s = STRIP(c), x = c.W - s
  const top = mix(mix(c.bodyBg, PINK(c), 0.18), LILAC(c), 0.7), bottom = mix(c.bodyBg, BLUE(c), 0.72)
  shape(c, top, x, 0, s, c.H, { decorative: true, gradient: { from: top, to: bottom, angle: 180 } })
  const mark = inkOn(c, mix(top, bottom, 0.5), 3)
  const cx = x + s / 2
  for (let i = 0; i < 3; i++) shape(c, mark, cx - 19, Math.round(c.H * 0.045) + i * 13, 38, 3, { decorative: true })
  const d = 54, cy = Math.round(c.H * 0.93)
  shape(c, 'none', cx - d / 2, cy - d / 2, d, d, { shape: 'ellipse', stroke: mark, strokeWidth: 3, decorative: true })
  shape(c, mark, cx - 13, cy - 1.5, 26, 3, { decorative: true })
  shape(c, mark, cx + 1, cy - 8, 13, 3, { decorative: true, rotation: 45 })
  shape(c, mark, cx + 1, cy + 5, 13, 3, { decorative: true, rotation: -45 })
}

// ── text building blocks ─────────────────────────────────────────────────────

const paras = (t: string | string[], list?: 'bullet') => (Array.isArray(t) ? t : [t]).map((x) => para(x, list))
const pick = (sizes: number[], ok: (f: number) => boolean) => sizes.find(ok) ?? sizes[sizes.length - 1]!
const BODY = [26, 24, 22, 20]
const SMALL = BODY[BODY.length - 1]!
const partsOf = (s: string | undefined) => (s ?? '').split(/\s+[·|•]\s+/).map((t) => t.trim()).filter(Boolean)

function body(c: Ctx, t: string | string[], x: number, y: number, w: number, h: number, size: number, o: { list?: 'bullet'; align?: Align; valign?: VAlign; color?: string; weight?: number } = {}) {
  return text(c, 'body', paras(t, o.list), x, y, w, h, size, { color: o.color ?? INK(c), min: 20, align: o.align ?? 'left', valign: o.valign ?? 'top', weight: o.weight ?? 500, ...(o.list ? { byParagraph: true } : {}) })
}
const bodyNeed = (c: Ctx, t: string | string[], w: number, size: number, list?: 'bullet') => textNeed(c, 'body', paras(t, list), w, size) + 6
/** a bold sub-heading in sentence case */
function sub(c: Ctx, t: string, x: number, y: number, w: number, h: number, size = 30, o: { color?: string; align?: Align; valign?: VAlign } = {}) {
  return text(c, 'heading', [para(t)], x, y, w, h, size, { color: o.color ?? INK(c), min: 22, align: o.align ?? 'left', valign: o.valign ?? 'top', uppercase: false, tracking: 0, weight: 700, animate: false })
}
const subNeed = (c: Ctx, t: string, w: number, size = 30) => textNeed(c, 'heading', [para(t)], w * 0.95, size) + 6
/** a light number ("01") */
function numeral(c: Ctx, t: string, x: number, y: number, w: number, h: number, size: number, o: { align?: Align; valign?: VAlign; color?: string } = {}) {
  return text(c, 'metric', [para(t)], x, y, w, h, size, { color: o.color ?? INK(c), weight: 400, align: o.align ?? 'left', valign: o.valign ?? 'middle', min: Math.min(size, 28), lineHeight: 1, animate: false })
}
/** the template's one card: a frosted-glass box with a thin light edge and rounded corners */
const box = (c: Ctx, x: number, y: number, w: number, h: number, r = 44) => {
  const rr = Math.min(r, Math.round(Math.min(w, h) / 2.6))
  // frosted glass: a faint white wash over the lights behind it, and the thin light edge
  shape(c, '#FFFFFF', Math.round(x), Math.round(y), Math.round(w), Math.round(h), { radius: rr, opacity: 0.07, animate: 'card' })
  return shape(c, 'none', Math.round(x), Math.round(y), Math.round(w), Math.round(h), { stroke: STROKE(c), strokeWidth: 3, radius: rr, animate: 'card' })
}
/** a thin line that fades from lilac to blue */
const streak = (c: Ctx, x: number, y: number, w: number, h = 4) => shape(c, PERI(c), x, y, w, h, { decorative: true, gradient: { from: mix(PINK(c), LILAC(c), 0.4), to: mix(c.bodyBg, BLUE(c), 0.7), angle: 90 } })

// ── the title ────────────────────────────────────────────────────────────────

const SIZES: [number, number][] = [[150, 1], [132, 1], [116, 1], [104, 2], [92, 2], [80, 2], [70, 2], [62, 3]]
/** the largest light capitals at which the title stands on one line (the biggest sizes) or two or three, within `maxH` */
function titleFit(c: Ctx, t: string, w: number, maxH = 440) {
  for (const [size, lines] of SIZES) {
    const need = textNeed(c, 'title', [para(t)], w, size) + 6
    if (need <= size * 1.16 * lines + 6 && need <= maxH) return { size, h: Math.round(need) }
  }
  const [size] = SIZES[SIZES.length - 1]!
  return { size, h: Math.round(Math.min(maxH, textNeed(c, 'title', [para(t)], w, size) + 6)) }
}
function title(c: Ctx, t: string, x: number, y: number, w: number, h: number, size: number, o: { valign?: VAlign; align?: Align } = {}) {
  return text(c, 'title', [para(t)], x, y, w, h, size, { color: INK(c), weight: 400, uppercase: true, tracking: 0, min: 52, valign: o.valign ?? 'top', align: o.align ?? 'left' })
}
/** the head of an inner slide: the cluster of lights behind the title's first word, the title in light capitals at the top left; returns where it ends */
function head(c: Ctx, t: string, o: { w?: number; maxH?: number; light?: number } = {}) {
  chrome(c)
  const w = o.w ?? Math.round(CW(c) * 0.86)
  const f = titleFit(c, t, w, o.maxH ?? 330)
  lights(c, LM(c) + c.W * 0.045, TOP(c) + Math.min(f.h, 230) * 0.5, o.light ?? 0.78)
  title(c, t, LM(c), TOP(c), w, f.h, f.size)
  return TOP(c) + f.h
}
/** a title in two lines of about the same length */
function twoLines(t: string): [string, string] {
  const w = t.trim().split(/\s+/)
  let best = 1, score = Infinity
  for (let k = 1; k < w.length; k++) {
    const a = w.slice(0, k).join(' ').length, b = w.slice(k).join(' ').length
    const sc = Math.abs(a - b) + (a > b ? 1 : 0)
    if (sc < score) { score = sc; best = k }
  }
  return [w.slice(0, best).join(' '), w.slice(best).join(' ')]
}

// ═══════════════════════════ COVERS ═══════════════════════════

/** the enormous capitals of a cover: two balanced lines when the title is short, as large as the width allows */
function giant(c: Ctx, t: string, x: number, y: number, w: number, h: number, max: number, valign: VAlign) {
  const s = t.trim()
  const words = s.split(/\s+/)
  const two = words.length >= 2 && words.length <= 4 && s.length <= 28 ? twoLines(s) : undefined
  const lines = two ? [two[0], two[1]] : [s]
  const longest = Math.max(4, ...lines.map((l) => [...l].length))
  const size = Math.max(64, Math.min(max, Math.floor(w / (0.74 * longest))))
  const el = text(c, 'title', lines.map((l) => para(l)), x, y, w, h, size, { color: INK(c), weight: 400, uppercase: true, tracking: 0, lineHeight: 1.02, min: 56, valign })
  el.paraGap = 0
  return el
}
/** a few small lines in a row along the top (the reference's contact line): the subtitle's parts */
function topRow(c: Ctx, ps: string[]) {
  const n = Math.min(4, ps.length)
  const gap = 48, w = Math.round((Math.round(CW(c) * 0.8) - gap * (n - 1)) / n)
  ps.slice(0, n).forEach((t, i) => text(c, 'caption', [para(t)], c.M + i * (w + gap), Math.round(c.H * 0.06), w, 84, 24, { color: INK(c), weight: 500, min: 20, valign: 'top', animate: false }))
}

/** The cover: the large cluster of lights behind the title, the contact line small along the top, the title enormous in two lines at the lower left. */
function coverTitle(c: Ctx, s: Cover) {
  chrome(c)
  lights(c, c.W * 0.25, c.H * 0.5, 1.4)
  const ps = partsOf(s.subtitle)
  if (ps.length >= 2) topRow(c, ps)
  else if (ps.length === 1) body(c, ps[0]!, Math.round(c.W * 0.5), Math.round(c.H * 0.2), Math.round(c.W * 0.34), Math.round(c.H * 0.16), 24)
  const x = Math.round(c.W * 0.17)
  giant(c, s.title, x, Math.round(c.H * 0.26), RM(c) - x, Math.round(c.H * 0.64), 290, 'bottom')
}

/** the picture of a title-style slide (the catalogue's, when the slide has one): a rounded picture in a thin outlined frame at the right */
function sidePicture(c: Ctx) {
  if (!c.photo) return 0
  const px = LM(c) + Math.round(CW(c) * 0.64), pw = RM(c) - px
  const py = Math.round(c.H * 0.1), ph = Math.round(c.H * 0.8)
  box(c, px - 22, py - 22, pw + 44, ph + 44, 72)
  picture(c, c.photo, px, py, pw, ph, { radius: 52 })
  return px
}
/** The section: the cluster behind the name in giant capitals at the top left, what it covers as a small paragraph at the lower right (a picture, when it has one, takes the right side and the paragraph moves to the left). */
function coverSection(c: Ctx, s: Cover) {
  chrome(c)
  lights(c, c.W * 0.2, c.H * 0.3, 1.3)
  const px = sidePicture(c)
  const x = Math.round(c.W * 0.1), w = (px ? px - 80 : RM(c)) - x
  const pw = px ? w : Math.round(c.W * 0.33)
  const sh = s.subtitle ? Math.min(Math.round(c.H * 0.22), bodyNeed(c, s.subtitle, pw, 26)) : 0
  const room = Math.round(c.H * 0.84) - Math.round(c.H * 0.12) - (sh ? sh + 50 : 0)
  giant(c, s.title, x, Math.round(c.H * 0.12), w, room, px ? 190 : 230, 'top')
  if (s.subtitle) body(c, s.subtitle, px ? x : Math.round(c.W * 0.5), Math.round(c.H * 0.86) - sh, pw, sh, 26, { valign: 'bottom' })
}

/** The closing: the cover again with the cluster behind the words, the contact in a small paragraph at the lower right. */
function coverClosing(c: Ctx, s: Cover) {
  chrome(c)
  lights(c, c.W * 0.27, c.H * 0.46, 1.4)
  const ps = partsOf(s.subtitle)
  const x = Math.round(c.W * 0.17)
  const ph = ps.length ? Math.min(Math.round(c.H * 0.26), bodyNeed(c, ps, Math.round(c.W * 0.32), 24)) : 0
  giant(c, s.title, x, Math.round(c.H * 0.1), RM(c) - x, Math.round(c.H * 0.84) - Math.round(c.H * 0.1) - (ph ? ph + 40 : 0), 280, 'top')
  if (ps.length) body(c, ps, Math.round(c.W * 0.48), Math.round(c.H * 0.9) - ph, Math.round(c.W * 0.34), ph, 24, { valign: 'bottom' })
}

function coverGpj(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The contents: the title at the left; at the right the parts as stacked outlined boxes, each a light number and the part's name in bold (its line under it). From six parts: two columns of boxes. */
function contentsGeo(c: Ctx, s: C<'agenda'>) {
  const n = s.items.length
  const cols = n > 5 ? 2 : 1
  const per = Math.ceil(n / cols)
  const x0 = LM(c) + Math.round(CW(c) * (cols === 2 ? 0.31 : 0.43))
  const gap = 26, cgap = 30
  const bw = (RM(c) - x0 - cgap * (cols - 1)) / cols
  const numW = per > 4 ? 84 : 112, pad = 30
  const tw = bw - numW - 2 * pad
  const y0 = Math.round(c.H * 0.1), room = c.bottom - y0
  const need = (it: C<'agenda'>['items'][number], f: number) => subNeed(c, it.label, tw, 30) + (it.detail ? 4 + bodyNeed(c, it.detail, tw, f) : 0) + 2 * 22
  const fitsAt = (f: number) => s.items.every((it) => need(it, f) <= (room - gap * (per - 1)) / per)
  const lw = x0 - LM(c) - 70
  return { n, cols, per, x0, gap, cgap, bw, numW, pad, tw, y0, room, need, lw, size: pick(BODY, fitsAt), ok: fitsAt(SMALL) && textNeed(c, 'title', [para(s.title)], lw, 62) < c.H * 0.7 }
}
function agendaGpj(c: Ctx, s: C<'agenda'>) {
  const g = contentsGeo(c, s)
  chrome(c)
  lights(c, LM(c) + c.W * 0.045, Math.round(c.H * 0.2), 0.78)
  const f = titleFit(c, s.title, g.lw, Math.round(c.H * 0.7))
  title(c, s.title, LM(c), TOP(c), g.lw, f.h, Math.min(f.size, 110))
  const bh = Math.min(210, Math.round((g.room - g.gap * (g.per - 1)) / g.per))
  const top = g.y0 + Math.round((g.room - (bh * g.per + g.gap * (g.per - 1))) / 2)
  s.items.forEach((it, i) => {
    const col = Math.floor(i / g.per), r = i % g.per
    const x = g.x0 + col * (g.bw + g.cgap), y = top + r * (bh + g.gap)
    box(c, x, y, g.bw, bh)
    numeral(c, n2(i), x + g.pad, y, g.numW, bh, g.per > 4 ? 52 : 64)
    const lh = subNeed(c, it.label, g.tw, 30), dh = it.detail ? bodyNeed(c, it.detail, g.tw, g.size) : 0
    const ty = y + Math.round((bh - lh - (dh ? 4 + dh : 0)) / 2)
    sub(c, it.label, x + g.pad + g.numW, ty, g.tw, lh, 30)
    if (it.detail) body(c, it.detail, x + g.pad + g.numW, ty + lh + 4, g.tw, dh, g.size)
  })
}
const agendaFits = (c: Ctx, s: C<'agenda'>) => wide(c) && contentsGeo(c, s).ok

/** The picture slide: the title and its words at the left over the lights; at the right the picture with rounded corners inside a thin outlined frame. */
function briefGeo(c: Ctx, s: C<'split-image-text'>) {
  const px = LM(c) + Math.round(CW(c) * 0.6), pw = RM(c) - px
  const tw = px - LM(c) - 80
  const f = titleFit(c, s.title, tw, 300)
  const lead = s.bullets.length >= 2 && s.bullets[0]!.length <= 120 ? s.bullets[0]! : undefined
  const rest = lead ? s.bullets.slice(1) : s.bullets
  const list = rest.length >= 2 ? 'bullet' as const : undefined
  const y0 = TOP(c) + f.h + 40
  const room = c.bottom - y0
  const leadNeed = lead ? bodyNeed(c, lead, tw, 28) + 18 : 0
  const fitsAt = (z: number) => leadNeed + bodyNeed(c, rest, tw, z, list) <= room
  return { px, pw, tw, f, lead, rest, list, y0, room, leadNeed, size: pick(BODY, fitsAt), ok: fitsAt(SMALL) }
}
function splitGpj(c: Ctx, s: C<'split-image-text'>) {
  const g = briefGeo(c, s)
  chrome(c)
  lights(c, LM(c) + c.W * 0.04, TOP(c) + Math.min(g.f.h, 220) * 0.5, 0.78)
  title(c, s.title, LM(c), TOP(c), g.tw, g.f.h, g.f.size)
  let y = g.y0
  if (g.lead) { body(c, g.lead, LM(c), y, g.tw, g.leadNeed - 18, 28, { weight: 600 }); y += g.leadNeed }
  body(c, g.rest, LM(c), y, g.tw, c.bottom - y, g.size, { ...(g.list ? { list: g.list } : {}) })
  const py = Math.round(c.H * 0.1), ph = c.bottom - py
  box(c, g.px - 22, py - 22, g.pw + 44, ph + 44, 72)
  contentImage(c, s, g.px, py, g.pw, ph, 52)
  const el = c.els[c.els.length - 1] as { type: string; filter?: unknown }
  if (el.type === 'image') el.filter = { brightness: 0.92, contrast: 1.06, grayscale: 0 }
}
const splitFits = (c: Ctx, s: C<'split-image-text'>) => wide(c) && briefGeo(c, s).ok

/** Two wide outlined boxes side by side under the title: in each a light number at the left, the side's name in bold and its points. */
function twinGeo(c: Ctx, s: C<'comparison'>) {
  const gap = 36, bw = (CW(c) - gap) / 2, pad = 44, numW = 120
  const tw = bw - numW - 2 * pad
  const f = titleFit(c, s.title, Math.round(CW(c) * 0.86), 330)
  const y0 = TOP(c) + f.h + 56
  const room = c.bottom - y0
  const list = (sd: C<'comparison'>['left']) => (sd.bullets.length > 1 ? 'bullet' as const : undefined)
  const hh = (sd: C<'comparison'>['left']) => subNeed(c, sd.heading, tw, 32)
  const side = (sd: C<'comparison'>['left'], z: number) => hh(sd) + 16 + bodyNeed(c, sd.bullets, tw, z, list(sd)) + 2 * pad
  const fitsAt = (z: number) => Math.max(side(s.left, z), side(s.right, z)) <= room
  return { gap, bw, pad, numW, tw, f, y0, room, list, hh, side, size: pick(BODY, fitsAt), ok: fitsAt(SMALL) }
}
function comparisonGpj(c: Ctx, s: C<'comparison'>) {
  const g = twinGeo(c, s)
  head(c, s.title)
  const tallest = Math.max(g.side(s.left, g.size), g.side(s.right, g.size))
  const h = Math.round(Math.min(g.room, Math.max(g.room * 0.66, tallest)))
  const y = g.y0 + Math.round((g.room - h) * 0.45)
  const hh = Math.max(g.hh(s.left), g.hh(s.right))
  ;[s.left, s.right].forEach((sd, i) => {
    const x = LM(c) + i * (g.bw + g.gap)
    box(c, x, y, g.bw, h)
    numeral(c, n2(i), x + g.pad, y + g.pad - 6, g.numW, 92, 68, { valign: 'top' })
    sub(c, sd.heading, x + g.pad + g.numW, y + g.pad, g.tw, hh, 32)
    body(c, sd.bullets, x + g.pad + g.numW, y + g.pad + hh + 16, g.tw, h - 2 * g.pad - hh - 16, g.size, { ...(g.list(sd) ? { list: 'bullet' as const } : {}) })
  })
}
const comparisonFits = (c: Ctx, s: C<'comparison'>) => wide(c) && twinGeo(c, s).ok

/**
 * The parts: outlined boxes in a row (the reference's three services), pushed to the right under the title; in each a light number, then the part's name in bold and its line.
 * Two or four parts: the number sits at the left of the words and the boxes are wide (two columns). Five or six: three columns over two rows. The intro stands at the right of the title.
 */
function trioGeo(c: Ctx, s: C<'pillars'>) {
  const n = s.pillars.length
  const cols = n <= 3 ? n : n === 4 ? 2 : 3
  const side = cols === 2
  const rows = Math.ceil(n / cols)
  const gap = 32
  const x0 = LM(c) + Math.round(CW(c) * (side ? 0.08 : n <= 3 ? 0.06 : 0.03))
  const bw = (RM(c) - x0 - gap * (cols - 1)) / cols
  const pad = 40, numW = side ? 116 : 0
  const tw = bw - 2 * pad - numW
  const iw = Math.round(CW(c) * 0.34)
  const th = Math.round(CW(c) * (s.intro ? 0.6 : 0.86))
  const f = titleFit(c, s.title, th, 330)
  const ih = s.intro ? bodyNeed(c, s.intro, iw, 22) : 0
  const y0 = Math.max(TOP(c) + f.h, TOP(c) + ih) + 54
  const room = c.bottom - y0
  const nh = side ? 0 : 86
  const words = (p: C<'pillars'>['pillars'][number], z: number) => subNeed(c, p.heading, tw, 30) + 10 + bodyNeed(c, p.detail, tw, z)
  const cell = (p: C<'pillars'>['pillars'][number], z: number) => nh + words(p, z) + 2 * pad
  const fitsAt = (z: number) => s.pillars.every((p) => cell(p, z) <= (room - gap * (rows - 1)) / rows)
  return { n, cols, side, rows, gap, x0, bw, pad, numW, tw, iw, th, f, ih, y0, room, nh, words, cell, size: pick(BODY, fitsAt), ok: fitsAt(SMALL) && ih <= c.H * 0.3 }
}
function pillarsGpj(c: Ctx, s: C<'pillars'>) {
  const g = trioGeo(c, s)
  chrome(c)
  lights(c, LM(c) + c.W * 0.045, TOP(c) + Math.min(g.f.h, 230) * 0.5, 0.78)
  title(c, s.title, LM(c), TOP(c), g.th, g.f.h, g.f.size)
  if (s.intro) body(c, s.intro, RM(c) - g.iw, TOP(c) + 8, g.iw, g.ih, 22)
  const tallest = Math.max(...s.pillars.map((p) => g.cell(p, g.size)))
  const avail = (g.room - g.gap * (g.rows - 1)) / g.rows
  const h = Math.round(Math.min(avail, Math.max(avail * (g.rows > 1 ? 0.8 : 0.78), tallest)))
  const top = g.y0 + Math.round((g.room - (h * g.rows + g.gap * (g.rows - 1))) * 0.45)
  s.pillars.forEach((p, i) => {
    const x = g.x0 + (i % g.cols) * (g.bw + g.gap), y = top + Math.floor(i / g.cols) * (h + g.gap)
    box(c, x, y, g.bw, h)
    const hh = subNeed(c, p.heading, g.tw, 30)
    if (g.side) {
      const wh = g.words(p, g.size)
      numeral(c, n2(i), x + g.pad, y, g.numW, h, 66)
      const ty = y + Math.round((h - wh) / 2)
      sub(c, p.heading, x + g.pad + g.numW, ty, g.tw, hh, 30)
      body(c, p.detail, x + g.pad + g.numW, ty + hh + 10, g.tw, wh - hh - 10, g.size)
    } else {
      numeral(c, n2(i), x + g.pad, y + g.pad - 4, g.tw, 70, 64, { valign: 'top' })
      const ty = y + g.pad + g.nh
      sub(c, p.heading, x + g.pad, ty, g.tw, hh, 30)
      body(c, p.detail, x + g.pad, ty + hh + 10, g.tw, y + h - g.pad - (ty + hh + 10), g.size)
    }
  })
}
const pillarsFits = (c: Ctx, s: C<'pillars'>) => wide(c) && trioGeo(c, s).ok

/** The process: a line from lilac to blue runs across the slide with a round numbered node on it for each step; the step's name in bold and its line hang under its node. */
function flowGeo(c: Ctx, s: C<'process'>) {
  const n = s.steps.length
  const gap = n >= 5 ? 36 : 56
  const cw = (CW(c) - gap * (n - 1)) / n
  const d = n >= 5 ? 92 : 108
  const f = titleFit(c, s.title, Math.round(CW(c) * 0.86), 330)
  const y0 = TOP(c) + f.h + 70
  const room = c.bottom - y0
  const nameS = n >= 5 ? 28 : 30
  const name = (st: C<'process'>['steps'][number]) => subNeed(c, st.label, cw, nameS)
  const col = (st: C<'process'>['steps'][number], z: number) => d + 36 + name(st) + 12 + bodyNeed(c, st.detail, cw, z)
  const fitsAt = (z: number) => s.steps.every((st) => col(st, z) <= room)
  return { n, gap, cw, d, f, y0, room, nameS, name, col, size: pick(BODY, fitsAt), ok: fitsAt(SMALL) }
}
function processGpj(c: Ctx, s: C<'process'>) {
  const g = flowGeo(c, s)
  head(c, s.title)
  const tallest = Math.max(...s.steps.map((st) => g.col(st, g.size)))
  const y = g.y0 + Math.round((g.room - tallest) * 0.42)
  const nh = Math.max(...s.steps.map((st) => g.name(st)))
  streak(c, LM(c), y + Math.round(g.d / 2) - 2, CW(c), 4)
  s.steps.forEach((st, i) => {
    const x = Math.round(LM(c) + i * (g.cw + g.gap))
    const from = mix(PINK(c), LILAC(c), 0.4 + 0.1 * i), to = mix(c.bodyBg, BLUE(c), 0.72)
    shape(c, c.bodyBg, x, y, g.d, g.d, { shape: 'ellipse', stroke: STROKE(c), strokeWidth: 3, animate: 'card' })
    shape(c, mix(c.bodyBg, BLUE(c), 0.5), x + 8, y + 8, g.d - 16, g.d - 16, { shape: 'ellipse', gradient: { from: mix(from, c.bodyBg, 0.45), to, angle: 135 }, decorative: true })
    numeral(c, n2(i), x, y, g.d, g.d, Math.round(g.d * 0.4), { align: 'center' })
    sub(c, st.label, x, y + g.d + 36, g.cw, nh, g.nameS)
    const by = y + g.d + 36 + nh + 12
    body(c, st.detail, x, by, g.cw, c.bottom - by, g.size)
  })
}
const processFits = (c: Ctx, s: C<'process'>) => wide(c) && flowGeo(c, s).ok

/** The timeline: the title at the left; at the right one thin line runs down the slide with a ringed dot for each step; the step's name in bold and what happened beside the dot. */
function routeGeo(c: Ctx, s: C<'timeline'>) {
  const n = s.steps.length
  const lw = Math.round(CW(c) * 0.36)
  const x0 = LM(c) + Math.round(CW(c) * 0.44)
  const tx = x0 + 70, tw = RM(c) - tx
  const y0 = Math.round(c.H * 0.11), room = c.bottom - y0
  const rh = room / n
  const row = (st: C<'timeline'>['steps'][number], z: number) => subNeed(c, st.label, tw, 30) + 6 + bodyNeed(c, st.detail, tw, z)
  const fitsAt = (z: number) => s.steps.every((st) => row(st, z) <= rh - 10)
  return { n, lw, x0, tx, tw, y0, room, rh, row, size: pick(BODY, fitsAt), ok: fitsAt(SMALL) && textNeed(c, 'title', [para(s.title)], lw, 62) < c.H * 0.66 }
}
function timelineGpj(c: Ctx, s: C<'timeline'>) {
  const g = routeGeo(c, s)
  chrome(c)
  lights(c, LM(c) + c.W * 0.045, Math.round(c.H * 0.22), 0.78)
  const f = titleFit(c, s.title, g.lw, Math.round(c.H * 0.66))
  title(c, s.title, LM(c), TOP(c), g.lw, f.h, Math.min(f.size, 110))
  shape(c, STROKE(c), g.x0 - 1, g.y0 + Math.round(g.rh / 2), 3, Math.round(g.rh * (g.n - 1)), { decorative: true })
  s.steps.forEach((st, i) => {
    const y = g.y0 + i * g.rh
    const need = g.row(st, g.size)
    const ty = y + Math.round((g.rh - need) / 2)
    const cy = y + Math.round(g.rh / 2)
    shape(c, c.bodyBg, g.x0 - 15, cy - 15, 30, 30, { shape: 'ellipse', stroke: PERI(c), strokeWidth: 3, animate: 'card' })
    shape(c, PERI(c), g.x0 - 6, cy - 6, 12, 12, { shape: 'ellipse', decorative: true })
    const lh = subNeed(c, st.label, g.tw, 30)
    sub(c, st.label, g.tx, ty, g.tw, lh, 30)
    body(c, st.detail, g.tx, ty + lh + 6, g.tw, need - lh - 6, g.size)
  })
}
const timelineFits = (c: Ctx, s: C<'timeline'>) => wide(c) && routeGeo(c, s).ok

/** chart colours: the lilac-blue, the pink, the teal and a pale grey, lit enough to show on the dark ground */
function chartColors(c: Ctx, n: number, pie: boolean) {
  const lift = (h: string) => { for (const t of [0, 0.15, 0.3, 0.5]) { const x = mix(h, INK(c), t); if (contrastRatio(x, c.bodyBg) >= 3) return x } return INK(c) }
  const all = [lift(mix(BLUE(c), LILAC(c), 0.3)), lift(PINK(c)), lift(TEAL(c)), mix(INK(c), c.bodyBg, 0.3), lift(LILAC(c)), lift(mix(PINK(c), BLUE(c), 0.6))]
  return Array.from({ length: Math.max(1, pie ? n : Math.min(n, 4)) }, (_, i) => all[i % all.length]!)
}
const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
/** The chart: the title across the top; under it at the left the takeaway as a short paragraph, at the right the chart inside one large outlined box. */
function chartGeo(c: Ctx, s: C<'chart'>) {
  const f = titleFit(c, s.title, Math.round(CW(c) * 0.86), 300)
  const y0 = TOP(c) + f.h + 50
  const room = c.bottom - y0
  const lw = Math.round(CW(c) * 0.27)
  const fitsAt = (z: number) => bodyNeed(c, s.takeaway, lw, z) <= room
  return { f, y0, room, lw, size: pick(BODY, fitsAt), ok: fitsAt(SMALL) }
}
function chartGpj(c: Ctx, s: C<'chart'>) {
  const g = chartGeo(c, s)
  head(c, s.title)
  body(c, s.takeaway, LM(c), g.y0, g.lw, g.room, g.size)
  const bx = LM(c) + g.lw + 56, bw = RM(c) - bx
  box(c, bx, g.y0, bw, g.room, 40)
  const n = isPie(s) ? s.labels.length : s.series.length
  chartEl(c, s, bx + 26, g.y0 + 24, bw - 52, g.room - 48, { colors: chartColors(c, n, isPie(s)), legend: isPie(s) ? 'right' : n > 1 ? 'bottom' : 'none' })
}
const chartFits = (c: Ctx, s: C<'chart'>) => wide(c) && chartGeo(c, s).ok

function tableFit(c: Ctx, s: C<'table'>, room: number, width: number, max = 32) {
  const shares = s.header.map((_, i) => (i === 0 ? 1.35 : 1))
  const t = fitTable(c, s.header, s.rows, width, room, { max, min: 22, weights: shares })
  return { h: t.h, fontSize: t.f, columnWidths: t.shares }
}
/** The table: inside one large outlined box, the column names in lilac, a thin line under every row, no fills. */
function tableGpj(c: Ctx, s: C<'table'>) {
  const f0 = titleFit(c, s.title, Math.round(CW(c) * 0.86), 300)
  const y0 = TOP(c) + f0.h + 50
  head(c, s.title)
  const pad = 36
  const room = c.bottom - y0 - 2 * pad
  const f = tableFit(c, s, room, CW(c) - 2 * pad)
  const bh = Math.min(c.bottom - y0, f.h + 2 * pad)
  const by = y0 + Math.round((c.bottom - y0 - bh) * 0.3)
  box(c, LM(c), by, CW(c), bh, 40)
  c.els.push({
    type: 'table', id: c.id(), x: LM(c) + pad, y: by + pad, width: CW(c) - 2 * pad, height: f.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: f.fontSize, columnWidths: f.columnWidths,
    headerFill: 'none', headerColor: PERI_T(c), rowFill: 'none', altRowFill: 'none', textColor: INK(c), borderColor: STROKE(c),
    animation: { type: 'fade-up', delay: 150, duration: 600 },
  } as never)
}

/** The figures: open columns under the title, each over a thin line from lilac to blue; the figure large and light, its name in bold under it and a line about it. */
function numbersGeo(c: Ctx, s: C<'metrics'>) {
  const n = s.metrics.length
  const gap = 44
  const x0 = LM(c) + (n <= 3 ? Math.round(CW(c) * 0.05) : 0)
  const cw = (RM(c) - x0 - gap * (n - 1)) / n
  const f = titleFit(c, s.title, Math.round(CW(c) * 0.86), 330)
  const y0 = TOP(c) + f.h + 70
  const room = c.bottom - y0
  const vs = pick([128, 112, 96, 84, 72, 60], (z) => s.metrics.every((m) => textNeed(c, 'metric', [para(m.value)], cw, z) <= z * 1.25))
  const vh = Math.round(vs * 1.2)
  const cell = (m: C<'metrics'>['metrics'][number], z: number) => 30 + vh + 20 + subNeed(c, m.label, cw, 30) + (m.detail ? 10 + bodyNeed(c, m.detail, cw, z) : 0)
  const fitsAt = (z: number) => s.metrics.every((m) => cell(m, z) <= room)
  return { n, gap, x0, cw, f, y0, room, vs, vh, cell, size: pick(BODY, fitsAt), ok: fitsAt(SMALL) }
}
function metricsGpj(c: Ctx, s: C<'metrics'>) {
  const g = numbersGeo(c, s)
  head(c, s.title)
  const tallest = Math.max(...s.metrics.map((m) => g.cell(m, g.size)))
  const y = g.y0 + Math.round((g.room - tallest) * 0.4)
  const lh = Math.max(...s.metrics.map((m) => subNeed(c, m.label, g.cw, 30)))
  s.metrics.forEach((m, i) => {
    const x = Math.round(g.x0 + i * (g.cw + g.gap))
    streak(c, x, y, g.cw, 4)
    text(c, 'metric', [para(m.value)], x, y + 30, g.cw, g.vh, g.vs, { color: INK(c), weight: 400, valign: 'middle', min: 44, lineHeight: 1 })
    sub(c, m.label, x, y + 30 + g.vh + 20, g.cw, lh, 30, { color: PERI_T(c) })
    if (m.detail) body(c, m.detail, x, y + 30 + g.vh + 20 + lh + 10, g.cw, c.bottom - (y + 30 + g.vh + 20 + lh + 10), g.size)
  })
}
const metricsFits = (c: Ctx, s: C<'metrics'>) => wide(c) && numbersGeo(c, s).ok

/** The quadrants: the title at the left with the two axes named under it; at the right a thin cross of two lines and the four parts open in it, each its name in bold over its points. */
function quadGeo(c: Ctx, s: C<'matrix'>) {
  const lw = Math.round(CW(c) * 0.27)
  const x0 = LM(c) + Math.round(CW(c) * 0.33)
  const gap = 72
  const cw = (RM(c) - x0 - gap) / 2
  const y0 = Math.round(c.H * 0.1), room = c.bottom - y0
  const ch = (room - 56) / 2
  const list = (q: C<'matrix'>['quadrants'][number]) => (q.bullets.length > 1 ? 'bullet' as const : undefined)
  const cell = (q: C<'matrix'>['quadrants'][number], z: number) => subNeed(c, q.heading, cw - 20, 30) + 10 + bodyNeed(c, q.bullets, cw - 20, z, list(q))
  const fitsAt = (z: number) => s.quadrants.every((q) => cell(q, z) <= ch - 20)
  return { lw, x0, gap, cw, y0, room, ch, list, cell, size: pick(BODY, fitsAt), ok: fitsAt(SMALL) && textNeed(c, 'title', [para(s.title)], lw, 62) < c.H * 0.6 }
}
function matrixGpj(c: Ctx, s: C<'matrix'>) {
  const g = quadGeo(c, s)
  chrome(c)
  lights(c, LM(c) + c.W * 0.04, Math.round(c.H * 0.22), 0.78)
  const f = titleFit(c, s.title, g.lw, Math.round(c.H * 0.6))
  title(c, s.title, LM(c), TOP(c), g.lw, f.h, Math.min(f.size, 104))
  const axes = [s.yLabel ? `↑ ${s.yLabel}` : '', s.xLabel ? `${s.xLabel} →` : ''].filter(Boolean)
  if (axes.length) text(c, 'caption', axes.map((a) => para(a)), LM(c), c.bottom - 130, g.lw, 130, 22, { color: PERI_T(c), min: 20, valign: 'bottom', weight: 500, animate: false })
  const mx = g.x0 + g.cw + g.gap / 2, my = g.y0 + g.ch + 28
  shape(c, STROKE(c), mx - 1, g.y0, 3, g.room, { decorative: true })
  shape(c, STROKE(c), g.x0, my - 1, 2 * g.cw + g.gap, 3, { decorative: true })
  s.quadrants.forEach((q, i) => {
    const x = Math.round(g.x0 + (i % 2) * (g.cw + g.gap)), y = Math.round(g.y0 + Math.floor(i / 2) * (g.ch + 56))
    const need = g.cell(q, g.size)
    const ty = y + Math.round((g.ch - need) / 2)
    const hh = subNeed(c, q.heading, g.cw - 20, 30)
    sub(c, q.heading, x, ty, g.cw - 20, hh, 30, { color: PERI_T(c) })
    body(c, q.bullets, x, ty + hh + 10, g.cw - 20, need - hh - 10, g.size, { ...(g.list(q) ? { list: 'bullet' as const } : {}) })
  })
}
const matrixFits = (c: Ctx, s: C<'matrix'>) => wide(c) && quadGeo(c, s).ok

/** The voice: a large cluster of lights; the words in large light type, left, under a short lilac line; who said them in small spaced capitals. */
function voiceGeo(c: Ctx, s: C<'quote'>) {
  const w = Math.round(CW(c) * (c.photo ? 0.5 : 0.78))
  const ah = s.attribution ? 70 : 0
  const room = Math.round(c.H * 0.72) - ah
  const size = pick([84, 74, 66, 58, 50, 44, 38], (f) => textNeed(c, 'title', [para(s.quote)], w, f) + 8 <= room)
  return { w, ah, room, size, ok: textNeed(c, 'title', [para(s.quote)], w, 38) + 8 <= room }
}
function quoteGpj(c: Ctx, s: C<'quote'>) {
  const g = voiceGeo(c, s)
  chrome(c)
  lights(c, c.W * 0.3, c.H * 0.46, 1.5)
  const qh = Math.min(g.room, textNeed(c, 'title', [para(s.quote)], g.w, g.size) + 8)
  const total = qh + 40 + g.ah
  const y = Math.round((c.H - total) / 2)
  sidePicture(c)
  const x = LM(c) + Math.round(CW(c) * 0.08)
  streak(c, x, y - 8, 120, 5)
  text(c, 'title', [para(s.quote)], x, y + 20, g.w, qh, g.size, { color: INK(c), weight: 400, uppercase: false, tracking: 0, min: 34, valign: 'top' })
  if (s.attribution) text(c, 'caption', [para(s.attribution)], x, y + 20 + qh + 30, g.w, g.ah, 24, { color: PERI_T(c), weight: 600, uppercase: true, tracking: 2, min: 20, valign: 'top', animate: 'body' })
}
const quoteFits = (c: Ctx, s: C<'quote'>) => wide(c) && voiceGeo(c, s).ok

/** The statement: the title huge at the top left over the lights; the points as small paragraphs in columns at the lower right, a bold lead-in over each when the point names itself. */
function named(b: string): { head?: string; text: string } {
  const m = /^([^:.!?]{2,32}):\s+(\S.*)$/.exec(b)
  if (!m || m[1]!.trim().split(/\s+/).length > 4) return { text: b }
  const t = m[2]!
  return { head: m[1]!.trim(), text: t.charAt(0).toUpperCase() + t.slice(1) }
}
function textGeo(c: Ctx, s: C<'title-body'>) {
  const rows = s.bullets.map(named)
  const n = rows.length
  const cols = n >= 2 ? 2 : 1
  const gap = 56
  const x0 = LM(c) + Math.round(CW(c) * (cols === 2 ? 0.26 : 0.4))
  const cw = (RM(c) - x0 - gap * (cols - 1)) / cols
  const f = titleFit(c, s.title, Math.round(CW(c) * 0.86), 420)
  const y0 = TOP(c) + f.h + 50
  const room = c.bottom - y0
  const per = Math.ceil(n / cols)
  const hsz = 28
  const one = (r: (typeof rows)[number], z: number) => (r.head ? subNeed(c, r.head, cw, hsz) + 4 : 0) + bodyNeed(c, r.text, cw, z)
  const colNeed = (z: number) => Math.max(...Array.from({ length: cols }, (_, k) => rows.slice(k * per, (k + 1) * per).reduce((a, r) => a + one(r, z), 0) + 34 * Math.max(0, Math.min(per, n - k * per) - 1)))
  const fitsAt = (z: number) => colNeed(z) <= room
  return { rows, n, cols, per, gap, x0, cw, f, y0, room, hsz, one, size: pick(BODY, fitsAt), ok: fitsAt(SMALL) }
}
function titleBodyGpj(c: Ctx, s: C<'title-body'>) {
  const g = textGeo(c, s)
  chrome(c)
  lights(c, LM(c) + c.W * 0.07, TOP(c) + Math.min(g.f.h, 300) * 0.5, 1.2)
  title(c, s.title, LM(c), TOP(c), Math.round(CW(c) * 0.86), g.f.h, g.f.size)
  for (let k = 0; k < g.cols; k++) {
    let y = g.y0 + Math.round(Math.max(0, g.room - Math.max(...Array.from({ length: g.cols }, (_, j) => g.rows.slice(j * g.per, (j + 1) * g.per).reduce((a, r) => a + g.one(r, g.size), 0) + 34 * Math.max(0, Math.min(g.per, g.n - j * g.per) - 1)))) * 0.3)
    const x = g.x0 + k * (g.cw + g.gap)
    g.rows.slice(k * g.per, (k + 1) * g.per).forEach((r) => {
      if (r.head) { const hh = subNeed(c, r.head, g.cw, g.hsz); sub(c, r.head, x, y, g.cw, hh, g.hsz, { color: PERI_T(c) }); y += hh + 4 }
      const bh = bodyNeed(c, r.text, g.cw, g.size)
      body(c, r.text, x, y, g.cw, bh, g.size)
      y += bh + 34
    })
  }
}
const titleBodyFits = (c: Ctx, s: C<'title-body'>) => wide(c) && textGeo(c, s).ok

export const SET: R5Set = {
  variants: {
    agenda: { 'gpj-contents': { draw: agendaGpj, fits: agendaFits } },
    'split-image-text': { 'gpj-brief': { draw: splitGpj, fits: splitFits } },
    comparison: { 'gpj-twin': { draw: comparisonGpj, fits: comparisonFits } },
    pillars: { 'gpj-trio': { draw: pillarsGpj, fits: pillarsFits } },
    process: { 'gpj-flow': { draw: processGpj, fits: processFits } },
    timeline: { 'gpj-route': { draw: timelineGpj, fits: timelineFits } },
    chart: { 'gpj-chart': { draw: chartGpj, fits: chartFits } },
    table: { 'gpj-table': { draw: tableGpj, fits: wide } },
    metrics: { 'gpj-numbers': { draw: metricsGpj, fits: metricsFits } },
    matrix: { 'gpj-quadrants': { draw: matrixGpj, fits: matrixFits } },
    quote: { 'gpj-voice': { draw: quoteGpj, own: true, fits: quoteFits } },
    'title-body': { 'gpj-text': { draw: titleBodyGpj, fits: titleBodyFits } },
  },
  covers: { 'gpj-cover': { draw: coverGpj, fits: wide } },
}
