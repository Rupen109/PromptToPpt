import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { chartEl, inkOn, inner, mix, n2, pal, para, shape, strong, text, textNeed, type Cover, type Ctx, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 7, Marketing (docs/TEMPLATE_REDESIGN_PLAN.md "Round 7"): the compositions of one template, none shared with any other.
 *  · STICKER SHEET (light)  stk-*  a social media portfolio on cream, with whole slides in pink, pale blue, coral and yellow: very heavy black headings whose last word sits
 *    in a tilted yellow oval (lighter and italic), die-cut stickers (a shape with a black line and a wide halo of its own colour) in the corners, a thin black frame
 *    round every picture, cream pills for numbers and a thin black line wherever two colours meet.
 *  · the cover: a cream sheet with a black line on pink, the title centred, a sticker on each corner; the section: the title centred on blue between two framed crops
 *    of the picture; the closing: the words and the contact lines as cream pills on pink, the picture framed at the right.
 * The four slide colours are the design's own colours pulled towards the sheet's pastels, and every word takes the ink that reads on the colour behind it,
 * so each composition also reads in any other template. All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
const wide = (c: Ctx) => c.W >= c.H * 1.6

// ── the colours, the words and the pieces every slide is built from ─────────────

const CREAM = (c: Ctx) => c.bodyBg
const YEL = (c: Ctx) => mix(pal(c).accent, '#ECE88B', 0.5)
const CORAL = (c: Ctx) => mix(pal(c).primary, '#EE8168', 0.86)
const PINK = (c: Ctx) => mix(pal(c).secondary, '#E8A9D0', 0.92)
const BLUE = (c: Ctx) => mix(pal(c).textSecondary, '#B1C9E3', 0.95)
/** the ink (words and lines) that reads on a fill */
const on = (c: Ctx, fill: string) => inkOn(c, fill, 7)
const paras = (t: string | string[], list?: 'bullet') => (Array.isArray(t) ? t : [t]).map((x) => para(x, list))
const need = (c: Ctx, role: TextElement['role'], p: Para, w: number, size: number) => textNeed(c, role, p, w, size)
const pick = (sizes: number[], ok: (f: number) => boolean) => sizes.find(ok) ?? sizes[sizes.length - 1]!
const R = Math.round

/** a whole slide in one colour */
const ground = (c: Ctx, fill: string) => shape(c, fill, 0, 0, c.W, c.H)
/** a thin line where two colours meet */
const rule = (c: Ctx, x: number, y: number, w: number, h: number, bg: string) => shape(c, on(c, bg), x, y, w, h, { decorative: true })
/** a rounded sheet with a thin line round it */
const sheet = (c: Ctx, fill: string, x: number, y: number, w: number, h: number, bg: string, radius = 28, animate: false | 'card' = 'card') =>
  shape(c, fill, x, y, w, h, { radius, stroke: on(c, bg), strokeWidth: 4, animate })

/** body words */
type WOpts = { color?: string; list?: 'bullet'; weight?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center' | 'right' }
const words = (c: Ctx, t: string | string[], x: number, y: number, w: number, h: number, size: number, o: WOpts = {}) =>
  text(c, 'body', paras(t, o.list), x, y, w, h, size, { color: o.color ?? 'textPrimary', min: 20, valign: o.valign ?? 'top', align: o.align ?? 'left', animate: false, ...(o.weight ? { weight: o.weight } : {}), ...(o.list ? { byParagraph: true } : {}) })
const wordsNeed = (c: Ctx, t: string | string[], w: number, size: number, list?: 'bullet') => need(c, 'body', paras(t, list), w, size)
/** a bold name (a step, a figure, a card) */
const label = (c: Ctx, t: string, x: number, y: number, w: number, h: number, size: number, color: string, align: 'left' | 'center' = 'left', valign: 'top' | 'middle' = 'top') =>
  text(c, 'heading', [para(t)], x, y, w, h, size, { color, min: 20, align, valign, animate: false, uppercase: false, tracking: 0, weight: 800 })
const labelNeed = (c: Ctx, t: string, w: number, size: number) => need(c, 'heading', [para(t)], w, size) + 6

// ── the heading: heavy words, the last one in a tilted oval ─────────────

/** the heading's last word goes in the oval when the heading is short and that word is a plain word */
function cut(t: string): { main: string; word: string } {
  const w = t.trim().split(/\s+/)
  const last = w[w.length - 1] ?? ''
  if (w.length < 2 || w.length > 5 || !/^[\p{L}][\p{L}'’-]{1,11}[!?]?$/u.test(last)) return { main: t.trim(), word: '' }
  return { main: w.slice(0, -1).join(' '), word: last }
}
interface Head { main: string; word: string; size: number; mainH: number; ew: number; eh: number; wf: number; h: number }
/** the heading at the largest of `sizes` at which it is no taller than `maxH` and its longest word fits the width */
function headGeo(c: Ctx, t: string, w: number, sizes: number[], maxH: number): Head {
  const { main, word } = cut(t)
  const longest = Math.max(...main.split(/\s+/).map((x) => [...x].length))
  const at = (size: number): Head => {
    const mainH = need(c, 'title', [para(main)], w, size) + 4
    const wf = R(size * 0.74), eh = R(size * 1.02)
    const ew = Math.min(w, R([...word].length * wf * 0.6 + size * 1.3))
    return { main, word, size, mainH, ew, eh, wf, h: word ? mainH - R(size * 0.12) + eh + 10 : mainH + 44 }
  }
  const size = sizes.find((f) => longest * f * 0.64 <= w && at(f).h <= maxH) ?? sizes[sizes.length - 1]!
  return at(size)
}
/** draws the heading; `bg` is the colour behind it, `oval` the oval's own colour */
function head(c: Ctx, g: Head, x: number, y: number, w: number, bg: string, oval: string, align: 'left' | 'center' = 'left') {
  const ex = align === 'center' ? x + R((w - g.ew) / 2) : x + Math.min(R(g.size * 0.4), w - g.ew)
  const ey = y + g.mainH - R(g.size * 0.12)
  if (g.word) shape(c, oval, ex, ey, g.ew, g.eh, { shape: 'ellipse', stroke: on(c, bg), strokeWidth: 4, rotation: -4, animate: 'accent' })
  else shape(c, oval, align === 'center' ? x + R((w - 150) / 2) : x, y + g.mainH + 14, 150, 24, { radius: 12, stroke: on(c, bg), strokeWidth: 3, decorative: true })
  const el = text(c, 'title', [para(g.main)], x, y, w, g.mainH, g.size, { color: on(c, bg), lineHeight: 1.0, valign: 'bottom', align, min: g.size, uppercase: false, tracking: -1 })
  el.paraGap = 0
  if (g.word) text(c, 'title', [{ runs: [{ text: g.word, italic: true }] }], ex, ey, g.ew, g.eh, g.wf, { color: on(c, oval), weight: 500, align: 'center', valign: 'middle', lineHeight: 1.0, min: 24, rotation: -4, uppercase: false, tracking: 0, animate: false })
}

// ── stickers and pictures ─────────────

type Kind = 'heart' | 'star' | 'bolt' | 'arrow' | 'bubble' | 'badge' | 'smile' | 'play' | 'cloud'
const OUTLINE: Record<Kind, string> = { heart: 'heart', star: 'star4', bolt: 'lightning', arrow: 'arrowCurved', bubble: 'speechRound', badge: 'badge', smile: 'ellipse', play: 'roundRect', cloud: 'cloud' }
/** a die-cut sticker centred on (cx, cy): the outline in its colour with a thin dark line, a wide halo of the same colour round it, and its small marks inside */
function sticker(c: Ctx, kind: Kind, cx: number, cy: number, s: number, fill: string, rot = 0) {
  const line = on(c, fill)
  const h = kind === 'play' || kind === 'cloud' ? R(s * 0.74) : s
  const x = R(cx - s / 2), y = R(cy - h / 2)
  const o = { shape: OUTLINE[kind] as never, rotation: rot, decorative: true }
  shape(c, fill, x, y, s, h, { ...o, stroke: fill, strokeWidth: R(s * 0.2) })
  shape(c, fill, x, y, s, h, { ...o, stroke: line, strokeWidth: Math.max(4, R(s * 0.03)) })
  const a = (rot * Math.PI) / 180
  /** a mark inside the sticker, placed from the sticker's centre (in parts of its size) and turned with it */
  const mark = (sh: string, dx: number, dy: number, w: number, hh: number, turn = 0, flip = false) => {
    const px = cx + (dx * Math.cos(a) - dy * Math.sin(a)) * s, py = cy + (dx * Math.sin(a) + dy * Math.cos(a)) * s
    const el = shape(c, line, R(px - (w * s) / 2), R(py - (hh * s) / 2), Math.max(4, R(w * s)), Math.max(4, R(hh * s)), { shape: sh as never, rotation: rot + turn, decorative: true })
    if (flip) (el as { flipV?: boolean }).flipV = true
  }
  if (kind === 'bubble') [-0.2, 0, 0.2].forEach((dx) => mark('ellipse', dx, -0.12, 0.09, 0.09))
  if (kind === 'badge') mark('check', 0, 0.01, 0.4, 0.36)
  if (kind === 'smile') { mark('ellipse', -0.17, -0.1, 0.09, 0.12); mark('ellipse', 0.17, -0.1, 0.09, 0.12); mark('semicircle', 0, 0.17, 0.36, 0.17, 0, true) }
  if (kind === 'play') mark('triangle', 0.02, 0, 0.26, 0.26, 90)
}

/** a photograph in a thin dark frame, optionally pointed at part of the picture */
type Pic = { src?: string | undefined; alt: string; prompt?: string | undefined; attribution?: { source: string; license: string; url?: string | undefined } | undefined }
function frame(c: Ctx, p: Pic, x: number, y: number, w: number, h: number, bg: string, o: { focus?: { x: number; y: number }; delay?: number } = {}) {
  c.els.push({
    type: 'image', id: c.id(), x, y, width: w, height: h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, alt: p.alt, fit: 'cover', clip: 'none', radius: 0,
    ...(p.src ? { src: p.src } : {}), ...(p.prompt ? { prompt: p.prompt } : {}), ...(p.attribution ? { attribution: p.attribution } : {}),
    ...(o.focus ? { focus: o.focus } : {}), border: { color: on(c, bg), width: 5 },
    animation: { type: 'fade-up', delay: o.delay ?? 0, duration: 800 },
  } as never)
}
const contentPic = (s: C<'split-image-text'>): Pic => ({ src: s.imageUrl, alt: s.imageAlt, prompt: s.imagePrompt, attribution: s.imageAttribution })
const partsOf = (sub: string | undefined) => (sub ?? '').split(/\s+[·|•]\s+/).map((t) => t.trim()).filter(Boolean)
const HEADS = [150, 130, 112, 96, 84, 72, 60, 52, 44]
const upTo = (max: number) => HEADS.filter((f) => f <= max)

// ═══════════════════════════ COVERS ═══════════════════════════

/** The cover: a cream sheet with a thin line on pink; the title centred on it, its last word in the yellow oval, the subtitle under it; a sticker over each corner of the sheet. */
function coverTitle(c: Ctx, s: Cover) {
  const bg = PINK(c)
  ground(c, bg)
  const px = 116, py = 116, pw = c.W - 2 * px, ph = c.H - 2 * py
  sheet(c, CREAM(c), px, py, pw, ph, bg, 44, false)
  const tw = pw - 2 * 240, tx = px + 240
  const sh = s.subtitle ? wordsNeed(c, s.subtitle, tw, 26) + 8 : 0
  const g = headGeo(c, s.title, tw, upTo(160), ph - 150 - (sh ? sh + 40 : 0))
  const total = g.h + (sh ? 40 + sh : 0)
  const y = py + R((ph - total) / 2)
  head(c, g, tx, y, tw, CREAM(c), YEL(c), 'center')
  if (s.subtitle) words(c, s.subtitle, tx, y + g.h + 40, tw, sh, 26, { align: 'center', color: on(c, CREAM(c)) })
  sticker(c, 'heart', px + 50, py + 70, 250, CORAL(c), -14)
  sticker(c, 'bubble', px + pw - 70, py + 60, 240, BLUE(c), 10)
  sticker(c, 'bolt', px + 40, py + ph - 70, 230, YEL(c), 12)
  sticker(c, 'badge', px + pw - 60, py + ph - 60, 230, CORAL(c), -8)
}

/** The section: the title centred on pale blue, its last word in the oval; two framed crops of the picture at the left and the right, a sticker in each free corner. */
function coverSection(c: Ctx, s: Cover) {
  const bg = BLUE(c)
  ground(c, bg)
  const side = c.photo ? 560 : 330
  const tx = side, tw = c.W - 2 * side
  if (c.photo) {
    frame(c, c.photo, c.M, 150, 380, 500, bg, { focus: { x: 0.3, y: 0.4 } })
    frame(c, c.photo, c.W - c.M - 380, c.H - 150 - 500, 380, 500, bg, { focus: { x: 0.75, y: 0.6 }, delay: 150 })
    sticker(c, 'star', c.M + 370, 160, 150, YEL(c), -10)
    sticker(c, 'heart', c.W - c.M - 370, c.H - 170, 160, CORAL(c), 12)
    sticker(c, 'play', c.W - c.M - 150, 190, 220, PINK(c), 10)
    sticker(c, 'smile', c.M + 140, c.H - 190, 200, YEL(c), -10)
  } else {
    sticker(c, 'play', c.M + 110, 210, 240, PINK(c), -10)
    sticker(c, 'star', c.W - c.M - 110, 220, 230, YEL(c), 10)
    sticker(c, 'smile', c.M + 130, c.H - 220, 230, YEL(c), -8)
    sticker(c, 'heart', c.W - c.M - 120, c.H - 220, 240, CORAL(c), 12)
  }
  const sh = s.subtitle ? wordsNeed(c, s.subtitle, tw, 26) + 8 : 0
  const g = headGeo(c, s.title, tw, upTo(c.photo ? 120 : 150), c.H - 2 * c.M - 60 - (sh ? sh + 40 : 0))
  const total = g.h + (sh ? 40 + sh : 0)
  const y = R((c.H - total) / 2)
  head(c, g, tx, y, tw, bg, YEL(c), 'center')
  if (s.subtitle) words(c, s.subtitle, tx, y + g.h + 40, tw, sh, 26, { align: 'center', color: on(c, bg) })
}

/** The closing: the words on pink at the left, the last one in the oval; each contact line in its own cream pill with a yellow dot; the picture framed at the right with stickers on its corners. */
function coverClosing(c: Ctx, s: Cover) {
  const bg = PINK(c)
  ground(c, bg)
  const lw = R(c.W * 0.52) - c.M
  const all = partsOf(s.subtitle)
  const parts = all.length > 4 ? [...all.slice(0, 3), all.slice(3).join(' · ')] : all
  const pw = lw - 108
  const pillH = (t: string) => Math.max(80, wordsNeed(c, t, pw, 24) + 32)
  const pills = parts.reduce((a, t) => a + pillH(t) + 18, 0)
  const g = headGeo(c, s.title, lw, upTo(150), c.H - 2 * c.M - (pills ? pills + 50 : 0))
  const total = g.h + (pills ? 50 + pills - 18 : 0)
  let y = c.M + R(Math.max(0, c.H - 2 * c.M - total) * 0.42)
  head(c, g, c.M, y, lw, bg, YEL(c))
  y += g.h + 50
  parts.forEach((t) => {
    const h = pillH(t)
    sheet(c, CREAM(c), c.M, y, lw, h, bg, 36)
    shape(c, YEL(c), c.M + 26, y + R(h / 2) - 14, 28, 28, { shape: 'ellipse', stroke: on(c, CREAM(c)), strokeWidth: 3, decorative: true })
    words(c, t, c.M + 78, y + 12, pw, h - 24, 24, { valign: 'middle', color: on(c, CREAM(c)), weight: 600 })
    y += h + 18
  })
  const fx = R(c.W * 0.6), fy = c.M + 40, fw = c.W - c.M - 30 - fx, fh = c.H - 2 * c.M - 80
  if (c.photo) {
    frame(c, c.photo, fx, fy, fw, fh, bg, { focus: { x: 0.5, y: 0.4 } })
    sticker(c, 'bubble', fx + 10, fy + 30, 210, BLUE(c), -10)
    sticker(c, 'heart', fx + fw - 10, fy + fh - 40, 200, CORAL(c), 12)
    sticker(c, 'star', fx + fw - 30, fy + 20, 130, YEL(c), 8)
  } else {
    sticker(c, 'heart', fx + R(fw * 0.42), fy + R(fh * 0.3), 380, CORAL(c), -10)
    sticker(c, 'bubble', fx + R(fw * 0.2), fy + R(fh * 0.78), 280, BLUE(c), 8)
    sticker(c, 'star', fx + R(fw * 0.82), fy + R(fh * 0.72), 250, YEL(c), 10)
    sticker(c, 'smile', fx + R(fw * 0.88), fy + R(fh * 0.12), 170, YEL(c), 12)
  }
}

function coverStk(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The contents: the numbered list on cream at the left (coral numbers, bold names); a pink panel down the right behind a thin line, the heading centred on it between stickers. */
function contentsGeo(c: Ctx, s: C<'agenda'>) {
  const px = R(c.W * 0.62)
  const nw = 124, tw = px - 80 - c.M - nw
  const n = s.items.length
  const gap = n >= 7 ? 16 : n >= 5 ? 28 : 40
  const row = (it: C<'agenda'>['items'][number], L: number, D: number) => Math.max(56, labelNeed(c, it.label, tw, L) + (it.detail ? wordsNeed(c, it.detail, tw, D) + 4 : 0))
  const total = (L: number, D: number) => s.items.reduce((a, it) => a + row(it, L, D), 0) + gap * (n - 1)
  const PAIRS: [number, number][] = [[38, 26], [34, 24], [32, 22], [28, 20], [26, 18], [24, 16], [22, 16]]
  const room = c.H - 2 * c.M
  const [L, D] = PAIRS.find(([l, d]) => total(l, d) <= room) ?? PAIRS[PAIRS.length - 1]!
  const hw = c.W - px - 2 * 76
  const g = headGeo(c, s.title, hw, upTo(112), c.H - 2 * 270)
  return { px, nw, tw, n, gap, row, L, D, room, hw, g, sum: total(L, D), ok: total(22, 16) <= room && g.h <= c.H - 2 * 250 }
}
function agendaStk(c: Ctx, s: C<'agenda'>) {
  const g = contentsGeo(c, s)
  const bg = PINK(c)
  shape(c, bg, g.px, 0, c.W - g.px, c.H, { animate: 'card' })
  rule(c, g.px - 2, 0, 4, c.H, bg)
  sticker(c, 'bolt', g.px + 150, 150, 190, YEL(c), -12)
  sticker(c, 'bubble', c.W - 170, c.H - 160, 220, BLUE(c), 8)
  sticker(c, 'star', c.W - 150, 170, 130, CORAL(c), 10)
  sticker(c, 'heart', g.px + 140, c.H - 150, 150, CORAL(c), -10)
  head(c, g.g, g.px + 76, R((c.H - g.g.h) / 2), g.hw, bg, YEL(c), 'center')
  let y = c.M + R((g.room - g.sum) / 2)
  s.items.forEach((it, i) => {
    const h = g.row(it, g.L, g.D)
    text(c, 'metric', [para(n2(i))], c.M, y - 4, g.nw - 20, 60, g.L + 12, { color: strong(c), min: 32, animate: false, lineHeight: 1.0 })
    const lh = labelNeed(c, it.label, g.tw, g.L)
    label(c, it.label, c.M + g.nw, y, g.tw, lh, g.L, on(c, CREAM(c)))
    if (it.detail) words(c, it.detail, c.M + g.nw, y + lh, g.tw, h - lh, g.D, { color: 'textSecondary' })
    y += h + g.gap
  })
}
const agendaFits = (c: Ctx, s: C<'agenda'>) => wide(c) && contentsGeo(c, s).ok

/** The profile: the whole slide coral; the heading, a yellow name tag, one bold statement and the points at the left; the picture in a thin frame at the right with a sticker on two corners. */
function profileGeo(c: Ctx, s: C<'split-image-text'>) {
  const lw = R(c.W * 0.5) - c.M - 30
  const tagged = s.bullets.length >= 3 && s.bullets[0]!.length <= 36
  const tag = tagged ? s.bullets[0]! : ''
  const lead = (tagged ? s.bullets[1] : s.bullets[0]) ?? ''
  const rest = s.bullets.slice(tagged ? 2 : 1)
  const g = headGeo(c, s.title, lw, upTo(120), 330)
  const left = (f: number) => g.h + 44 + (tag ? 56 + 26 : 0) + (lead ? labelNeed(c, lead, lw, f + 8) + 22 : 0) + (rest.length ? wordsNeed(c, rest, lw, f, 'bullet') + 6 : 0)
  const room = c.H - 2 * c.M
  const size = pick([26, 24, 22, 20, 18, 16], (f) => left(f) <= room)
  return { lw, tag, lead, rest, g, left, room, size, ok: left(16) <= room }
}
function splitStk(c: Ctx, s: C<'split-image-text'>) {
  const g = profileGeo(c, s)
  const bg = CORAL(c)
  ground(c, bg)
  const fx = R(c.W * 0.54), fy = c.M + 20, fw = c.W - c.M - 30 - fx, fh = c.H - 2 * c.M - 40
  frame(c, contentPic(s), fx, fy, fw, fh, bg, { focus: { x: 0.5, y: 0.4 } })
  sticker(c, 'star', fx + 6, fy + 16, 160, YEL(c), -10)
  sticker(c, 'bubble', fx + fw - 10, fy + fh - 30, 190, BLUE(c), 10)
  let y = c.M + R(Math.max(0, g.room - g.left(g.size)) * 0.4)
  head(c, g.g, c.M, y, g.lw, bg, YEL(c))
  y += g.g.h + 44
  if (g.tag) {
    const w = Math.min(g.lw, R([...g.tag].length * 17) + 56)
    shape(c, YEL(c), c.M, y, w, 56, { animate: 'card' })
    text(c, 'caption', [para(g.tag)], c.M + 8, y, w - 16, 56, 20, { color: on(c, YEL(c)), weight: 700, align: 'center', valign: 'middle', min: 16, animate: false })
    y += 56 + 26
  }
  if (g.lead) {
    const lh = labelNeed(c, g.lead, g.lw, g.size + 8)
    label(c, g.lead, c.M, y, g.lw, lh, g.size + 8, on(c, bg))
    y += lh + 22
  }
  if (g.rest.length) words(c, g.rest, c.M, y, g.lw, wordsNeed(c, g.rest, g.lw, g.size, 'bullet') + 6, g.size, { list: 'bullet', color: on(c, bg) })
}
const splitFits = (c: Ctx, s: C<'split-image-text'>) => wide(c) && profileGeo(c, s).ok

/** The skills: the whole slide yellow; the heading centred between two stickers, its last word in a cream oval; each pillar a cream card with a thin line, its number in a coral pill over the card's top edge. */
function skillsGeo(c: Ctx, s: C<'pillars'>) {
  const tw = c.W - 2 * (c.M + 260)
  const g = headGeo(c, s.title, tw, upTo(112), 270)
  const ih = s.intro ? wordsNeed(c, s.intro, tw, 24) + 6 : 0
  const y0 = c.M + g.h + (ih ? 18 + ih : 0) + 74
  const n = s.pillars.length, gap = 36
  const cw = (inner(c) - gap * (n - 1)) / n, pad = n >= 4 ? 34 : 44
  const card = (p: C<'pillars'>['pillars'][number], f: number) => 58 + labelNeed(c, p.heading, cw - 2 * pad, f + 6) + 12 + wordsNeed(c, p.detail, cw - 2 * pad, f) + pad
  const room = c.H - c.M * 0.8 - y0
  const size = pick([26, 24, 22, 20, 18, 16], (f) => s.pillars.every((p) => card(p, f) <= room))
  return { tw, g, ih, y0, n, gap, cw, pad, card, room, size, ok: s.pillars.every((p) => card(p, 16) <= room) }
}
function pillarsStk(c: Ctx, s: C<'pillars'>) {
  const g = skillsGeo(c, s)
  const bg = YEL(c)
  ground(c, bg)
  sticker(c, 'bolt', c.M + 110, c.M + 100, 200, CORAL(c), -12)
  sticker(c, 'bubble', c.W - c.M - 110, c.M + 110, 210, BLUE(c), 10)
  head(c, g.g, c.M + 260, c.M, g.tw, bg, CREAM(c), 'center')
  if (s.intro) words(c, s.intro, c.M + 260, c.M + g.g.h + 18, g.tw, g.ih, 24, { align: 'center', color: on(c, bg) })
  const ch = Math.max(Math.min(g.room, 400), ...s.pillars.map((p) => g.card(p, g.size)))
  const y = g.y0 + R((g.room - ch) * 0.4)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (g.cw + g.gap), w = g.cw - 2 * g.pad
    sheet(c, CREAM(c), x, y, g.cw, ch, bg)
    const pf = [CORAL(c), PINK(c), BLUE(c), CORAL(c)][i % 4]!
    shape(c, pf, x + g.pad, y - 32, 108, 64, { radius: 32, stroke: on(c, bg), strokeWidth: 4 })
    text(c, 'metric', [para(n2(i))], x + g.pad, y - 32, 108, 64, 34, { color: on(c, pf), align: 'center', valign: 'middle', min: 28, animate: false, lineHeight: 1.0 })
    const hh = labelNeed(c, p.heading, w, g.size + 6)
    label(c, p.heading, x + g.pad, y + 58, w, hh, g.size + 6, on(c, CREAM(c)))
    words(c, p.detail, x + g.pad, y + 58 + hh + 12, w, ch - g.pad - (58 + hh + 12), g.size, { color: on(c, CREAM(c)) })
  })
}
const pillarsFits = (c: Ctx, s: C<'pillars'>) => wide(c) && skillsGeo(c, s).ok

/** The results: the heading at the top left on cream, stickers at the top right; each figure on its own tile (pink, blue, yellow, coral) with a thin line: the figure huge, its name bold, the detail under it. */
function resultsGeo(c: Ctx, s: C<'metrics'>) {
  const g = headGeo(c, s.title, R(c.W * 0.62), upTo(112), 260)
  const y0 = c.M + g.h + 60
  const n = s.metrics.length, gap = 32
  const cw = (inner(c) - gap * (n - 1)) / n, pad = n >= 4 ? 32 : 44
  const vh = n >= 4 ? 150 : n === 3 ? 180 : 200
  const vsize = (m: C<'metrics'>['metrics'][number]) => Math.max(36, Math.min(n >= 4 ? 124 : n === 3 ? 150 : 170, Math.floor((cw - 2 * pad) / (0.62 * Math.max(3, [...m.value].length)))))
  const tile = (m: C<'metrics'>['metrics'][number], f: number) => pad + vh + 14 + labelNeed(c, m.label, cw - 2 * pad, f + 6) + (m.detail ? 8 + wordsNeed(c, m.detail, cw - 2 * pad, f) + 4 : 0) + pad
  const room = c.bottom - y0
  const size = pick([24, 22, 20, 18, 16], (f) => s.metrics.every((m) => tile(m, f) <= room))
  return { g, y0, n, gap, cw, pad, vh, vsize, tile, room, size, ok: s.metrics.every((m) => tile(m, 16) <= room) }
}
function metricsStk(c: Ctx, s: C<'metrics'>) {
  const g = resultsGeo(c, s)
  const bg = CREAM(c)
  head(c, g.g, c.M, c.M, R(c.W * 0.62), bg, YEL(c))
  sticker(c, 'arrow', c.W - c.M - 120, c.M + 110, 200, CORAL(c), -8)
  sticker(c, 'star', c.W - c.M - 330, c.M + 80, 120, YEL(c), 10)
  const th = Math.max(Math.min(g.room, 440), ...s.metrics.map((m) => g.tile(m, g.size)))
  const y = g.y0 + R((g.room - th) * 0.4)
  const fills = [PINK(c), BLUE(c), YEL(c), CORAL(c)]
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (g.cw + g.gap), w = g.cw - 2 * g.pad, f = fills[i % 4]!
    sheet(c, f, x, y, g.cw, th, bg)
    text(c, 'metric', [para(m.value)], x + g.pad, y + g.pad, w, g.vh, g.vsize(m), { color: on(c, f), valign: 'bottom', min: 32, lineHeight: 1.0 })
    const lh = labelNeed(c, m.label, w, g.size + 6)
    label(c, m.label, x + g.pad, y + g.pad + g.vh + 14, w, lh, g.size + 6, on(c, f))
    if (m.detail) words(c, m.detail, x + g.pad, y + g.pad + g.vh + 14 + lh + 8, w, th - g.pad - (g.pad + g.vh + 14 + lh + 8), g.size, { color: on(c, f) })
  })
}
const metricsFits = (c: Ctx, s: C<'metrics'>) => wide(c) && resultsGeo(c, s).ok

/** chart colours: coral, a deeper blue, pink, a deeper yellow, the ink, a soft coral (`deep` darkens the four for thin lines and points) */
const chartColors = (c: Ctx, n: number, deep = 0) => [CORAL(c), mix(BLUE(c), on(c, BLUE(c)), 0.28), PINK(c), mix(YEL(c), on(c, YEL(c)), 0.22)].map((x) => mix(x, on(c, x), deep)).concat([on(c, CREAM(c)), mix(CORAL(c), CREAM(c), 0.5)]).slice(0, Math.max(1, n))
const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'

/** The chart: the heading over the chart on cream at the left; the takeaway on a pale blue note with a thin line at the lower right, stickers above it. */
function chartGeo(c: Ctx, s: C<'chart'>) {
  const lw = R(c.W * 0.62) - c.M
  const g = headGeo(c, s.title, lw, upTo(96), 240)
  const rx = R(c.W * 0.68), rw = c.W - c.M - rx, pad = 40
  const note = (f: number) => wordsNeed(c, s.takeaway, rw - 2 * pad, f) + 6 + 2 * pad
  const room = c.bottom - c.M
  const size = pick([28, 26, 24, 22, 20, 18], (f) => note(f) <= room - 320)
  return { lw, g, rx, rw, pad, note, room, size, ok: note(18) <= room }
}
function chartStk(c: Ctx, s: C<'chart'>) {
  const g = chartGeo(c, s)
  const bg = CREAM(c)
  head(c, g.g, c.M, c.M, g.lw, bg, YEL(c))
  const cy = c.M + g.g.h + 36
  const n = isPie(s) ? s.labels.length : s.series.length
  chartEl(c, s, c.M, cy, g.lw, c.bottom - cy, { colors: chartColors(c, n, s.chartType === 'line' || s.chartType === 'scatter' ? 0.2 : 0), legend: isPie(s) ? 'right' : n > 1 ? 'bottom' : 'none' })
  const nh = g.note(g.size)
  const ny = c.bottom - nh
  const f = BLUE(c)
  sheet(c, f, g.rx, ny, g.rw, nh, bg)
  words(c, s.takeaway, g.rx + g.pad, ny + g.pad, g.rw - 2 * g.pad, nh - 2 * g.pad, g.size, { color: on(c, f), weight: 600 })
  const free = ny - c.M
  if (free >= 300) {
    const cyy = c.M + R(free / 2) - 10
    sticker(c, 'arrow', g.rx + R(g.rw * 0.4), cyy, Math.min(250, free - 110), CORAL(c), -8)
    sticker(c, 'star', g.rx + R(g.rw * 0.86), cyy - 60, 120, YEL(c), 10)
  }
}
const chartFits = (c: Ctx, s: C<'chart'>) => wide(c) && chartGeo(c, s).ok

/** the largest text size (up to `max`) at which the table's rows, wrapped at their column share, fit the room; short columns take less width */
function tableFit(c: Ctx, s: C<'table'>, room: number, width: number, max = 40) {
  // this design's own column proportions; the size, the widths that hold every word and the real height come from the shared measure (layout/table-fit.ts)
  const shares = s.header.map((_, i) => Math.pow(Math.min(40, Math.max(8, ...[s.header, ...s.rows].map((r) => (r[i] ?? '').length))), 0.8))
  const t = fitTable(c, s.header, s.rows, width, room, { max: max, min: 18, weights: shares })
  return { h: t.h, fontSize: t.f, columnWidths: t.shares }
}
/** The table: the heading at the top left on cream, a sticker at the top right; the table across the slide: a yellow header row, thin dark lines round every cell, no fills. */
function tableStk(c: Ctx, s: C<'table'>) {
  const bg = CREAM(c)
  const tw = R(c.W * 0.68)
  const g = headGeo(c, s.title, tw, upTo(96), 230)
  head(c, g, c.M, c.M, tw, bg, YEL(c))
  sticker(c, 'badge', c.W - c.M - 110, c.M + 100, 190, BLUE(c), 10)
  sticker(c, 'heart', c.W - c.M - 300, c.M + 70, 110, CORAL(c), -12)
  const y = c.M + g.h + 44
  const room = c.bottom - y
  const f = tableFit(c, s, room, inner(c))
  c.els.push({
    type: 'table', id: c.id(), x: c.M, y: y + R((room - f.h) * 0.3), width: inner(c), height: f.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: f.fontSize, columnWidths: f.columnWidths,
    headerFill: YEL(c), headerColor: on(c, YEL(c)), rowFill: 'none', altRowFill: 'none', textColor: on(c, bg), borderColor: on(c, bg),
    animation: { type: 'fade-up', delay: 150, duration: 600 },
  } as never)
}

/** The feedback: the whole slide pink; the quote on a cream sheet with a thin line, five yellow stars over it and the name in coral under it; the picture framed over the sheet's right edge (stickers without one). */
function feedbackGeo(c: Ctx, s: C<'quote'>) {
  const pw = R(c.W * (c.photo ? 0.64 : 0.7)), pad = 70
  const tw = pw - pad - (c.photo ? 150 : pad)
  const ah = s.attribution ? labelNeed(c, s.attribution, tw, 28) : 0
  const q = (f: number) => need(c, 'quote', [para(s.quote)], tw, f) + 8
  const room = c.H - 2 * c.M - 2 * pad
  const all = (f: number) => 60 + 34 + q(f) + (ah ? 30 + ah : 0)
  const size = pick([56, 50, 44, 40, 36, 32, 28], (f) => all(f) <= room)
  return { pw, pad, tw, ah, q, room, all, size, ok: all(28) <= room }
}
function quoteStk(c: Ctx, s: C<'quote'>) {
  const g = feedbackGeo(c, s)
  const bg = PINK(c)
  ground(c, bg)
  const h = g.all(g.size) + 2 * g.pad
  const y = R((c.H - h) / 2)
  sheet(c, CREAM(c), c.M, y, g.pw, h, bg, 40)
  for (let i = 0; i < 5; i++) shape(c, YEL(c), c.M + g.pad + i * 70, y + g.pad, 60, 60, { shape: 'star4' as never, stroke: on(c, CREAM(c)), strokeWidth: 3, decorative: true })
  const qy = y + g.pad + 60 + 34, qh = g.q(g.size)
  text(c, 'quote', [para(s.quote)], c.M + g.pad, qy, g.tw, qh, g.size, { color: on(c, CREAM(c)), weight: 700, min: 28, lineHeight: 1.2 })
  if (s.attribution) label(c, s.attribution, c.M + g.pad, qy + qh + 30, g.tw, g.ah, 28, inkOn(c, CREAM(c), 4.5) === on(c, CREAM(c)) ? strong(c) : on(c, CREAM(c)))
  const rx = c.M + g.pw
  if (c.photo) {
    const fs = Math.min(480, c.W - c.M - rx + 90)
    const fx = rx - 90, fy = R((c.H - fs) / 2) - 20
    frame(c, c.photo, fx, fy, fs, fs, bg, { focus: { x: 0.5, y: 0.35 } })
    sticker(c, 'heart', fx + fs - 10, fy + fs - 10, 170, CORAL(c), 12)
    sticker(c, 'bubble', fx + fs - 30, fy - 10, 170, BLUE(c), 8)
  } else {
    const mid = rx + R((c.W - rx) / 2)
    sticker(c, 'bubble', mid, R(c.H * 0.32), Math.min(300, c.W - rx - 150), BLUE(c), 8)
    sticker(c, 'heart', mid + 20, R(c.H * 0.68), Math.min(250, c.W - rx - 190), CORAL(c), -10)
  }
}
const quoteFits = (c: Ctx, s: C<'quote'>) => wide(c) && feedbackGeo(c, s).ok

/** The process: the whole slide pale blue; the heading at the top left, stickers at the top right; the steps in a row, each number in a cream pill strung on a dashed line, its name and words under it. */
function processGeo(c: Ctx, s: C<'process'>) {
  const g = headGeo(c, s.title, R(c.W * 0.6), upTo(112), 260)
  const n = s.steps.length
  const cw = inner(c) / n, tw = cw - 48
  const sy0 = c.M + g.h + 70
  const col = (st: C<'process'>['steps'][number], f: number) => 76 + 34 + labelNeed(c, st.label, tw, f + 6) + 10 + wordsNeed(c, st.detail, tw, f) + 4
  const room = c.bottom - sy0
  const size = pick([26, 24, 22, 20, 18, 16], (f) => s.steps.every((st) => col(st, f) <= room))
  return { g, n, cw, tw, sy0, col, room, size, ok: s.steps.every((st) => col(st, 16) <= room) }
}
function processStk(c: Ctx, s: C<'process'>) {
  const g = processGeo(c, s)
  const bg = BLUE(c)
  ground(c, bg)
  head(c, g.g, c.M, c.M, R(c.W * 0.6), bg, YEL(c))
  sticker(c, 'bolt', c.W - c.M - 110, c.M + 110, 210, CORAL(c), 10)
  sticker(c, 'smile', c.W - c.M - 330, c.M + 90, 150, YEL(c), -10)
  const tallest = Math.max(...s.steps.map((st) => g.col(st, g.size)))
  const sy = g.sy0 + R((g.room - tallest) * 0.4)
  const dash = shape(c, on(c, bg), c.M + 70, sy + 36, R(g.cw * (g.n - 1)), 4, { shape: 'line', decorative: true })
  ;(dash as { strokeDash?: string }).strokeDash = 'dash'
  s.steps.forEach((st, i) => {
    const x = c.M + i * g.cw
    shape(c, CREAM(c), x, sy, 140, 76, { radius: 38, stroke: on(c, bg), strokeWidth: 4, animate: 'card' })
    text(c, 'metric', [para(n2(i))], x, sy, 140, 76, 40, { color: on(c, CREAM(c)), align: 'center', valign: 'middle', min: 30, animate: false, lineHeight: 1.0 })
    const ly = sy + 76 + 34
    const lh = labelNeed(c, st.label, g.tw, g.size + 6)
    label(c, st.label, x, ly, g.tw, lh, g.size + 6, on(c, bg))
    words(c, st.detail, x, ly + lh + 10, g.tw, wordsNeed(c, st.detail, g.tw, g.size) + 4, g.size, { color: on(c, bg) })
  })
}
const processFits = (c: Ctx, s: C<'process'>) => wide(c) && processGeo(c, s).ok

/** The timeline: a coral panel down the left behind a thin line, the heading centred on it between stickers; the steps as full-width rows on cream with thin lines between, each date in a coloured pill, its words beside it. */
function timelineGeo(c: Ctx, s: C<'timeline'>) {
  const px = R(c.W * 0.36)
  const tx = px + 70, pillW = 290
  const dx = tx + pillW + 40, dw = c.W - c.M - dx
  const n = s.steps.length
  const rowH = c.H / n
  const pill = (st: C<'timeline'>['steps'][number]) => Math.max(84, labelNeed(c, st.label, pillW - 44, 26) + 24)
  const row = (st: C<'timeline'>['steps'][number], f: number) => Math.max(pill(st), wordsNeed(c, st.detail, dw, f) + 4)
  const size = pick([28, 26, 24, 22, 20, 18, 16], (f) => s.steps.every((st) => row(st, f) <= rowH - 40))
  const hw = px - 2 * 70
  const g = headGeo(c, s.title, hw, upTo(112), c.H - 2 * 270)
  return { px, tx, pillW, dx, dw, n, rowH, pill, row, size, hw, g, ok: s.steps.every((st) => row(st, 16) <= rowH - 40) && g.h <= c.H - 2 * 250 }
}
function timelineStk(c: Ctx, s: C<'timeline'>) {
  const g = timelineGeo(c, s)
  const bg = CORAL(c)
  shape(c, bg, 0, 0, g.px, c.H, { animate: 'card' })
  rule(c, g.px - 2, 0, 4, c.H, bg)
  sticker(c, 'star', 160, 160, 180, YEL(c), -10)
  sticker(c, 'smile', g.px - 170, c.H - 165, 200, BLUE(c), 10)
  sticker(c, 'heart', g.px - 140, 150, 120, PINK(c), 12)
  head(c, g.g, 70, R((c.H - g.g.h) / 2), g.hw, bg, YEL(c), 'center')
  const fills = [PINK(c), BLUE(c), YEL(c)]
  s.steps.forEach((st, i) => {
    const y = i * g.rowH
    if (i > 0) rule(c, g.px, R(y) - 2, c.W - g.px, 4, CREAM(c))
    const f = fills[i % 3]!
    const ph = g.pill(st)
    const py = R(y + (g.rowH - ph) / 2)
    shape(c, f, g.tx, py, g.pillW, ph, { radius: Math.min(42, R(ph / 2)), stroke: on(c, CREAM(c)), strokeWidth: 4, animate: 'card' })
    label(c, st.label, g.tx + 22, py + 8, g.pillW - 44, ph - 16, 26, on(c, f), 'center', 'middle')
    const dh = Math.min(g.rowH - 24, wordsNeed(c, st.detail, g.dw, g.size) + 8)
    words(c, st.detail, g.dx, R(y + (g.rowH - dh) / 2), g.dw, dh, g.size, { valign: 'middle' })
  })
}
const timelineFits = (c: Ctx, s: C<'timeline'>) => wide(c) && timelineGeo(c, s).ok

/** One number: the whole slide yellow; the figure huge in a tilted cream oval with a thin line, what it counts bold under it; the picture framed at the top right (stickers without one), the context under it beside small pink stars. */
function numberGeo(c: Ctx, s: C<'big-number'>) {
  const lw = R(c.W * 0.56) - c.M
  const th = s.title ? need(c, 'title', [para(s.title)], lw, 52) + 8 : 0
  const lab = labelNeed(c, s.label, lw, 28)
  const room = c.H - 2 * c.M
  const eh = Math.min(430, room - (th ? th + 34 : 0) - 34 - lab)
  const rx = R(c.W * 0.62), rw = c.W - c.M - rx
  const top = c.M + 440
  const ctx = (f: number) => s.context.reduce((a, t) => a + wordsNeed(c, t, rw - 60, f) + 26, 0)
  const size = pick([24, 22, 20, 18, 16], (f) => ctx(f) <= c.bottom - top)
  return { lw, th, lab, room, eh, rx, rw, top, ctx, size, ok: eh >= 250 && ctx(16) <= c.bottom - top }
}
function bigNumberStk(c: Ctx, s: C<'big-number'>) {
  const g = numberGeo(c, s)
  const bg = YEL(c)
  ground(c, bg)
  const total = (g.th ? g.th + 34 : 0) + g.eh + 34 + g.lab
  let y = c.M + R((g.room - total) / 2)
  if (s.title) { text(c, 'title', [para(s.title)], c.M, y, g.lw, g.th, 52, { color: on(c, bg), min: 44, uppercase: false, tracking: -1, lineHeight: 1.05 }); y += g.th + 34 }
  const ew = g.lw - 30
  shape(c, CREAM(c), c.M, y, ew, g.eh, { shape: 'ellipse', stroke: on(c, bg), strokeWidth: 5, rotation: -3, animate: 'card' })
  const vw = R(ew * 0.76)
  const vs = Math.max(48, Math.min(R(g.eh * 0.52), Math.floor(vw / (0.62 * Math.max(2, [...s.value].length)))))
  text(c, 'metric', [para(s.value)], c.M + R((ew - vw) / 2), y + R(g.eh * 0.14), vw, R(g.eh * 0.72), vs, { color: on(c, CREAM(c)), align: 'center', valign: 'middle', min: 40, lineHeight: 1.0, rotation: -3 })
  label(c, s.label, c.M, y + g.eh + 34, g.lw, g.lab, 28, on(c, bg))
  if (c.photo) {
    frame(c, c.photo, g.rx, c.M, g.rw, 390, bg, { focus: { x: 0.5, y: 0.4 } })
    sticker(c, 'arrow', g.rx + 10, c.M + 380, 150, CORAL(c), -8)
  } else {
    sticker(c, 'arrow', g.rx + R(g.rw * 0.3), c.M + 190, 280, CORAL(c), -8)
    sticker(c, 'bubble', g.rx + R(g.rw * 0.8), c.M + 250, 200, BLUE(c), 10)
  }
  let cy = g.top + R(Math.max(0, c.bottom - g.top - g.ctx(g.size)) * 0.35) + 20
  s.context.forEach((t) => {
    const h = wordsNeed(c, t, g.rw - 60, g.size) + 4
    shape(c, PINK(c), g.rx, cy + 2, 36, 36, { shape: 'star4' as never, stroke: on(c, bg), strokeWidth: 3, decorative: true })
    words(c, t, g.rx + 60, cy, g.rw - 60, h, g.size, { color: on(c, bg) })
    cy += h + 22
  })
}
const bigNumberFits = (c: Ctx, s: C<'big-number'>) => wide(c) && numberGeo(c, s).ok

export const SET: R5Set = {
  variants: {
    agenda: { 'stk-contents': { draw: agendaStk, fits: agendaFits } },
    'split-image-text': { 'stk-profile': { draw: splitStk, fits: splitFits } },
    pillars: { 'stk-skills': { draw: pillarsStk, fits: pillarsFits } },
    metrics: { 'stk-results': { draw: metricsStk, fits: metricsFits } },
    chart: { 'stk-chart': { draw: chartStk, fits: chartFits } },
    table: { 'stk-table': { draw: tableStk, fits: wide } },
    quote: { 'stk-feedback': { draw: quoteStk, own: true, fits: quoteFits } },
    process: { 'stk-process': { draw: processStk, fits: processFits } },
    timeline: { 'stk-timeline': { draw: timelineStk, fits: timelineFits } },
    'big-number': { 'stk-number': { draw: bigNumberStk, own: true, fits: bigNumberFits } },
  },
  covers: { 'stk-cover': { draw: coverStk, fits: wide } },
}
