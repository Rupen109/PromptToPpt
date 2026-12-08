import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { chartEl, fmt, inkOn, inner, maxCells, mix, n2, pal, para, shape, solid, strong, strong2, text, textNeed, withUnit, type Cover, type Ctx, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 7, Product (docs/TEMPLATE_REDESIGN_PLAN.md "Round 7"): the compositions of one template, none shared with any other.
 *  · AUBERGINE (light)  aub-*  a product brand strategy in three purples on white: deep aubergine panels that fill half a slide or all of it, mid-purple number squares,
 *    lilac boxes, wide heavy capital headings, photographs under a purple wash, a thick purple bar beside or under the headings, and a small square "tab" on the
 *    corner of every dark card.
 *  · the cover: the photograph under an aubergine wash with the title in giant capitals beside a white bar and the subtitle in a thin outlined box; a white strip down
 *    the left edge carries the mark and the brand, set sideways. The section: a washed photograph on the left third of an aubergine slide. The closing: a photograph
 *    set into an aubergine slide with a purple band crossing it from the right.
 * Colours come from the design (its accent is the aubergine, its primary the mid purple), so every composition also reads in any other template.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
type Align = 'left' | 'center' | 'right'
type VAlign = 'top' | 'middle' | 'bottom'
const wide = (c: Ctx) => c.W >= c.H * 1.6
const WIDE = { fits: wide }

// ── the three purples, and the pieces every slide is built from ───────────────

/** the deep aubergine of the panels (the design's accent, made a fill words can sit on) */
const DEEP = (c: Ctx) => solid(pal(c).accent)
/** the mid purple of the number squares, bars and tiles (the design's primary) */
const MID = (c: Ctx) => solid(pal(c).primary)
/** the lilac of the boxes inside a deep panel */
const LIL = (c: Ctx) => mix(MID(c), '#FFFFFF', 0.52)
/** a pale wash of the mid purple on the slide body (quiet table rows) */
const pale = (c: Ctx, t = 0.9) => mix(MID(c), c.bodyBg, t)
/** the words on a fill */
const on = (c: Ctx, fill: string) => inkOn(c, fill)
/** quieter words on a fill (supporting lines) */
const quiet = (c: Ctx, fill: string) => mix(on(c, fill), fill, 0.2)
/** heading ink and body ink on the slide body */
const ink = (c: Ctx) => strong(c)
const ink2 = (c: Ctx) => strong2(c)
const hexa = (hex: string, a: number) => `${hex}${Math.round(a * 255).toString(16).padStart(2, '0')}`
const paras = (t: string | string[], list?: 'bullet'): Para => (Array.isArray(t) ? t : [t]).map((x) => para(x, list))
const need = (c: Ctx, role: TextElement['role'], t: string | string[], w: number, size: number, list?: 'bullet') => textNeed(c, role, paras(t, list), w, size)
/** the height of bold body words (a little wider than regular ones) */
const boldNeed = (c: Ctx, t: string, w: number, size: number) => need(c, 'body', t, w * 0.92, size)
/** the largest text size of a list that passes a test (the last one when none does): words are set as large as their room allows, never one fixed small size */
const pick = <T>(sizes: T[], ok: (f: T) => boolean): T => sizes.find(ok) ?? sizes[sizes.length - 1]!
const BODY = [26, 24, 22, 20, 18, 17, 16]

/** a wide, heavy capital heading */
function head(c: Ctx, t: string, x: number, y: number, w: number, h: number, size: number, o: { color?: string; align?: Align; valign?: VAlign; min?: number } = {}) {
  return text(c, 'title', [para(t)], x, y, w, h, size, { color: o.color ?? ink(c), lineHeight: 1.12, min: o.min ?? 36, valign: o.valign ?? 'top', align: o.align ?? 'left' })
}
const headNeed = (c: Ctx, t: string, w: number, size: number) => Math.round((need(c, 'title', t, w, size) * 1.12) / 1.3) + 10
/** a small wide capital sub-heading */
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, color: string, o: { size?: number; align?: Align; valign?: VAlign; rotation?: number } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 20, { color, min: 18, align: o.align ?? 'left', valign: o.valign ?? 'top', animate: false, ...(o.rotation ? { rotation: o.rotation } : {}) })
/** a bold sentence-case label in the body face (a box's or a row's name) */
const label = (c: Ctx, t: string, x: number, y: number, w: number, h: number, color: string, o: { size?: number; align?: Align; valign?: VAlign } = {}) =>
  text(c, 'body', [para(t)], x, y, w, h, o.size ?? 18, { color, weight: 700, min: 22, align: o.align ?? 'left', valign: o.valign ?? 'top', animate: false })
/** body words */
const words = (c: Ctx, t: string | string[], x: number, y: number, w: number, h: number, color: string, o: { size?: number; align?: Align; valign?: VAlign; list?: 'bullet'; min?: number; animate?: boolean } = {}) =>
  text(c, 'body', paras(t, o.list), x, y, w, h, o.size ?? 17, { color, min: o.min ?? 22, align: o.align ?? 'left', valign: o.valign ?? 'top', ...(o.list ? { byParagraph: true } : {}), ...(o.animate ? {} : { animate: false }) })
/** a filled panel that is part of the slide's ground (locked, behind the words) */
const ground = (c: Ctx, fill: string, x: number, y: number, w: number, h: number, opacity = 1) => shape(c, fill, x, y, w, h, { decorative: true, opacity })
/** a thick bar */
const bar = (c: Ctx, fill: string, x: number, y: number, w: number, h: number) => shape(c, fill, x, y, w, h, { decorative: true })
/** a number square: a filled square with a wide heavy numeral */
function chip(c: Ctx, t: string, x: number, y: number, s: number, fill = MID(c)) {
  shape(c, fill, x, y, s, s, { animate: 'card' })
  text(c, 'metric', [para(t)], x + 4, y, s - 8, s, Math.round(s * 0.42), { color: on(c, fill), align: 'center', valign: 'middle', min: 20, weight: 800, animate: false })
}
/** a dark card with the small square tab on its top right corner */
function card(c: Ctx, x: number, y: number, w: number, h: number, fill: string, tab: string, t = 44) {
  shape(c, fill, x, y, w, h, { animate: 'card' })
  shape(c, tab, x + w - Math.round(t * 0.6), y - Math.round(t * 0.4), t, t, { decorative: true })
}
/** the mark in a corner of every slide: four small squares, two and two */
function mark(c: Ctx, x: number, y: number, a: string, b: string, s = 20) {
  const g = 6
  shape(c, a, x, y, s, s, { decorative: true })
  shape(c, b, x + s + g, y, s, s, { decorative: true })
  shape(c, b, x, y + s + g, s, s, { decorative: true })
  shape(c, a, x + s + g, y + s + g, s, s, { decorative: true })
}
const MARK = 46
/** the mark at the top right of a white slide / of a deep one */
const markOnBody = (c: Ctx) => mark(c, c.W - c.M - MARK, Math.round(c.M * 0.62), MID(c), LIL(c))
const markOnDeep = (c: Ctx, x = c.W - c.M - MARK, y = Math.round(c.M * 0.62)) => mark(c, x, y, on(c, DEEP(c)), mix(on(c, DEEP(c)), DEEP(c), 0.45))

/** a photograph, sharp-cornered, optionally under a wash of one of the purples */
type Pic = { src?: string | undefined; alt: string; prompt?: string | undefined; attribution?: { source: string; license: string; url?: string | undefined } | undefined }
function photo(c: Ctx, p: Pic, x: number, y: number, w: number, h: number, o: { wash?: { hex: string; from: number; to: number; angle?: number }; focus?: { x: number; y: number }; delay?: number } = {}) {
  c.els.push({
    type: 'image', id: c.id(), x, y, width: w, height: h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, alt: p.alt, fit: 'cover', clip: 'none', radius: 0,
    ...(p.src ? { src: p.src } : {}), ...(p.prompt ? { prompt: p.prompt } : {}), ...(p.attribution ? { attribution: p.attribution } : {}),
    ...(o.focus ? { focus: o.focus } : {}),
    ...(o.wash ? { overlay: { from: hexa(o.wash.hex, o.wash.from), to: hexa(o.wash.hex, o.wash.to), angle: o.wash.angle ?? 90, opacity: 1 } } : {}),
    animation: { type: 'fade', delay: o.delay ?? 0, duration: 800 },
  } as never)
}
/** a subtitle's parts: "Brand · what it is · date" */
const partsOf = (sub?: string) => (sub ?? '').split(/\s+[·|•]\s+|\n/).map((t) => t.trim()).filter(Boolean)
/** the largest capital size at which the longest word of a title still fits the width on its own line (a word is never broken) */
const capFor = (t: string, w: number, max: number) => Math.max(56, Math.min(max, Math.floor(w / (0.86 * Math.max(4, ...t.split(/\s+/).map((x) => [...x].length))))))

// ═══════════════════════════ COVERS ═══════════════════════════

/**
 * The cover: a white strip down the left edge with the mark and the brand set sideways; the photograph fills the rest under an aubergine wash; the title in giant
 * capitals beside a white bar, the subtitle in a thin outlined box under it, the date at the top right.
 */
function coverTitle(c: Ctx, s: Cover) {
  const deep = DEEP(c), fg = on(c, deep)
  const sw = Math.round(c.W * 0.115)
  ground(c, deep, sw, 0, c.W - sw, c.H)
  if (c.photo) photo(c, c.photo, sw, 0, c.W - sw, c.H, { wash: { hex: deep, from: 0.8, to: 0.52 } })
  else ground(c, MID(c), Math.round(c.W * 0.74), 0, c.W - Math.round(c.W * 0.74), c.H)
  mark(c, Math.round(sw / 2 - MARK / 2), Math.round(c.M * 0.62), MID(c), LIL(c))
  const parts = partsOf(s.subtitle)
  const brand = parts.length >= 2 && parts[0]!.length <= 30 ? parts[0] : undefined
  const date = parts.length >= 3 && parts.at(-1)!.length <= 30 ? parts.at(-1) : undefined
  const rest = parts.slice(brand ? 1 : 0, date ? -1 : undefined)
  // the brand, sideways up the strip
  if (brand) {
    const len = Math.round(c.H * 0.5), th = 56
    sub(c, brand, sw / 2 - len / 2, c.H - c.M - len / 2 - th / 2, len, th, ink(c), { size: 20, valign: 'middle', rotation: -90 })
  }
  if (date) sub(c, date, c.W - c.M - 420, Math.round(c.M * 0.62), 420, 50, fg, { size: 20, align: 'right', valign: 'middle' })
  const bx = sw + 110, tx = bx + 54, tw = c.W - c.M - tx
  const size = capFor(s.title, tw, 150)
  const boxH = rest.length ? 96 : 0
  const maxH = Math.round(c.H * 0.56) - boxH
  const th = Math.min(maxH, Math.round(textNeed(c, 'title', [para(s.title)], tw, size) * (1.04 / 1.3)) + 12)
  const ty = Math.round((c.H - th - (boxH ? boxH + 44 : 0)) / 2)
  text(c, 'title', [para(s.title)], tx, ty, tw, th, size, { color: fg, lineHeight: 1.04, valign: 'middle', min: 56 })
  shape(c, fg, bx, ty + 6, 12, th - 12, { decorative: true, animate: 'accent' })
  if (rest.length) {
    const line = rest.join(' · ')
    const bw = Math.min(tw, Math.max(420, Math.round(line.length * 17.5) + 72))
    const bh = Math.max(boxH - 16, Math.min(190, need(c, 'subtitle', line, bw - 56, 24) + 30))
    const by = ty + th + 44
    shape(c, 'none', tx, by, bw, bh, { stroke: fg, strokeWidth: 3, animate: 'card' })
    text(c, 'subtitle', [para(line)], tx + 28, by + 6, bw - 56, bh - 12, 24, { color: fg, valign: 'middle', min: 22, weight: 600, animate: false })
  }
}

/** A section: an aubergine slide; the photograph on the left third under a purple wash; the title in large capitals on the right over a thick bar, the subtitle under it. */
function coverSection(c: Ctx, s: Cover) {
  const deep = DEEP(c), mid = MID(c), fg = on(c, deep)
  ground(c, deep, 0, 0, c.W, c.H)
  const pw = Math.round(c.W * 0.36)
  ground(c, mid, 0, 0, pw, c.H)
  if (c.photo) photo(c, c.photo, 0, 0, pw, c.H, { wash: { hex: mid, from: 0.62, to: 0.5, angle: 180 } })
  mark(c, Math.round(c.M * 0.62), Math.round(c.M * 0.62), on(c, mid), mix(on(c, mid), mid, 0.4))
  // the tab where the picture meets the panel
  shape(c, LIL(c), pw - 36, Math.round(c.H * 0.5) - 36, 72, 72, { decorative: true })
  const tx = pw + 120, tw = c.W - c.M - tx
  const sh = s.subtitle ? Math.min(220, need(c, 'body', s.subtitle, tw, 22) + 8) : 0
  const size = capFor(s.title, tw, 104)
  const th = Math.min(Math.round(c.H * 0.5), Math.round(textNeed(c, 'title', [para(s.title)], tw, size) * (1.06 / 1.3)) + 12)
  const block = th + 40 + 12 + (sh ? 36 + sh : 0)
  const ty = Math.round((c.H - block) / 2)
  text(c, 'title', [para(s.title)], tx, ty, tw, th, size, { color: fg, lineHeight: 1.06, valign: 'bottom', min: 48 })
  shape(c, mid === deep ? fg : LIL(c), tx, ty + th + 40, 220, 12, { decorative: true, animate: 'accent' })
  if (s.subtitle) words(c, s.subtitle, tx, ty + th + 40 + 12 + 36, tw, sh, quiet(c, deep), { size: 22, animate: true })
}

/** The closing: an aubergine slide with the photograph set into its left; a mid-purple band crosses the picture from the right edge with the words, a white rule and the contact lines. */
function coverClosing(c: Ctx, s: Cover) {
  const deep = DEEP(c), mid = MID(c)
  ground(c, deep, 0, 0, c.W, c.H)
  const py = Math.round(c.H * 0.1), pw = Math.round(c.W * 0.6)
  if (c.photo) photo(c, c.photo, c.M, py, pw, c.H - 2 * py)
  else ground(c, LIL(c), c.M, py, Math.round(pw * 0.5), c.H - 2 * py)
  markOnDeep(c)
  const lines = partsOf(s.subtitle)
  const bx = Math.round(c.W * 0.5), tx = bx + 72, tw = c.W - c.M - tx
  const fg = on(c, mid)
  const size = capFor(s.title, tw, 92)
  const th = Math.min(Math.round(c.H * 0.34), Math.round(textNeed(c, 'title', [para(s.title)], tw, size) * (1.06 / 1.3)) + 12)
  const lh = lines.length ? Math.min(230, textNeed(c, 'body', lines.map((x) => para(x)), tw, 18) + 8) : 0
  const bh = 64 + th + 30 + 10 + (lh ? 30 + lh : 0) + 64
  const by = Math.round((c.H - bh) / 2)
  shape(c, mid, bx, by, c.W - bx, bh, { opacity: 0.93, animate: 'card' })
  text(c, 'title', [para(s.title)], tx, by + 64, tw, th, size, { color: fg, lineHeight: 1.06, valign: 'bottom', min: 48 })
  shape(c, fg, tx, by + 64 + th + 30, Math.min(tw, 380), 10, { decorative: true, animate: 'accent' })
  if (lines.length) { const el = text(c, 'body', lines.map((x) => para(x)), tx, by + 64 + th + 30 + 10 + 30, tw, lh, 18, { color: fg, weight: 600, min: 22 }); el.paraGap = 0.25 }
}

function coverAub(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/**
 * What the deck covers: an aubergine slide; the heading at the top left over a thick bar and the number of topics huge at the foot; the topics on the right as rows with
 * number squares that alternate purple and white, each name over a thin rule.
 */
function agendaAub(c: Ctx, s: C<'agenda'>) {
  const deep = DEEP(c), fg = on(c, deep), mid = MID(c)
  ground(c, deep, 0, 0, c.W, c.H)
  markOnDeep(c)
  const lw = Math.round(inner(c) * 0.32)
  const hh = Math.min(330, headNeed(c, s.title, lw, 56))
  head(c, s.title, c.M, c.M, lw, hh, 56, { color: fg })
  bar(c, LIL(c), c.M, c.M + hh + 30, 180, 12)
  text(c, 'metric', [para(n2(s.items.length - 1))], c.M - 6, c.bottom - 250, lw, 250, 230, { color: mix(LIL(c), deep, 0.35), valign: 'bottom', min: 120, weight: 800, lineHeight: 0.9, animate: false })
  const n = s.items.length
  const cols = n > 5 ? 2 : 1, per = Math.ceil(n / cols)
  const x0 = c.M + lw + 110, top = c.M + 76, rw = c.W - c.M - x0, cg = 60
  const cw = (rw - cg * (cols - 1)) / cols
  const rh = Math.min(220, (c.bottom - top) / per)
  const sq = cols === 2 ? 76 : 92
  const tw = cw - sq - 34
  const y0 = top + Math.round((c.bottom - top - rh * per) / 2)
  const dsz = (f: number) => Math.max(16, f - 4)
  const rowNeed = (f: number) => Math.max(...s.items.map((it) => boldNeed(c, it.label, tw, f) + 4 + (it.detail ? 24 + need(c, 'body', it.detail, tw, dsz(f)) : 8)))
  const f = pick([24, 22, 20, 18], (z) => rowNeed(z) <= rh - 30)
  s.items.forEach((it, i) => {
    const col = Math.floor(i / per), row = i % per
    const x = x0 + col * (cw + cg), y = y0 + row * rh
    chip(c, String(i + 1), x, y, sq, i % 2 ? fg : mid)
    const lh = Math.min(rh - 40, boldNeed(c, it.label, tw, f) + 4)
    label(c, it.label, x + sq + 34, y - 4, tw, lh, fg, { size: f })
    shape(c, quiet(c, deep), x + sq + 34, y + lh + 8, tw, 2, { decorative: true })
    if (it.detail) words(c, it.detail, x + sq + 34, y + lh + 22, tw, rh - lh - 30, quiet(c, deep), { size: dsz(f) })
  })
}

/**
 * The market: the photograph at the top left with a purple tab on its corner; the heading and the first point as a paragraph beside it; the other points as a row
 * of numbered purple tiles across the foot.
 */
function splitAub(c: Ctx, s: C<'split-image-text'>) {
  const mid = MID(c)
  const rest = s.bullets.slice(1), lead = s.bullets[0] ?? ''
  const n = rest.length
  const gap = 24, tw = n ? (inner(c) - gap * (n - 1)) / n : 0, pad = 28
  const tileAt = (f: number) => Math.max(...rest.map((b) => need(c, 'body', b, tw - 2 * pad, f))) + 104 + pad
  const tf = n ? pick([21, 19, 17], (f) => tileAt(f) <= Math.round((c.bottom - c.M) * 0.4)) : 17
  const tileH = n ? Math.min(Math.round((c.bottom - c.M) * 0.42), Math.max(230, tileAt(tf))) : 0
  const ph = c.bottom - c.M - (n ? tileH + 44 : 0)
  const pw = Math.round(inner(c) * 0.37)
  photo(c, { src: s.imageUrl, alt: s.imageAlt, prompt: s.imagePrompt, attribution: s.imageAttribution }, c.M, c.M, pw, ph)
  shape(c, mid, c.M + pw - 48, c.M + ph - 48, 96, 96, { decorative: true })
  shape(c, LIL(c), c.M + pw + 48, c.M + ph - 48, 30, 30, { decorative: true })
  markOnBody(c)
  const x = c.M + pw + 100, w = c.W - c.M - x
  const hh = Math.min(Math.round(ph * 0.55), headNeed(c, s.title, w - MARK - 40, 56))
  head(c, s.title, x, c.M, w - MARK - 40, hh, 56)
  bar(c, mid, x, c.M + hh + 26, 140, 10)
  const ly = c.M + hh + 26 + 10 + 30
  const lroom = c.M + ph - 30 - ly
  words(c, lead, x, ly, w, lroom, ink2(c), { size: pick(BODY, (f) => need(c, 'body', lead, w, f) <= lroom), animate: true })
  rest.forEach((b, i) => {
    const tx = c.M + i * (tw + gap), ty = c.bottom - tileH
    const fill = i % 2 ? DEEP(c) : mid
    shape(c, fill, tx, ty, tw, tileH, { animate: 'card' })
    text(c, 'metric', [para(String(i + 1))], tx + pad, ty + 24, tw - 2 * pad, 70, 56, { color: on(c, fill), align: 'center', valign: 'middle', min: 28, weight: 800, animate: false })
    words(c, b, tx + pad, ty + 104, tw - 2 * pad, tileH - 104 - pad + 8, on(c, fill), { align: 'center', size: tf })
  })
}

/** the chart's colours: the mid purple, the aubergine, the lilac, then a paler lilac */
const purples = (c: Ctx, n: number) => [MID(c), DEEP(c), LIL(c), mix(DEEP(c), c.bodyBg, 0.45), pale(c, 0.7), mix(MID(c), DEEP(c), 0.5)].slice(0, Math.max(1, n)).concat(Array.from({ length: Math.max(0, n - 6) }, (_, i) => mix(MID(c), c.bodyBg, 0.15 + (i % 5) * 0.15)))
/**
 * A chart: an aubergine panel fills the left of the slide with the heading, a bar, the takeaway and the latest figure large at its foot; the chart stands on white
 * at the right in the purples; a small square tab sits on the panel's corner.
 */
function chartAub(c: Ctx, s: C<'chart'>) {
  const deep = DEEP(c), fg = on(c, deep)
  const pw = Math.round(c.W * 0.4)
  ground(c, deep, 0, 0, pw, c.H)
  shape(c, MID(c), pw - 32, c.M - 16, 64, 64, { decorative: true })
  markOnBody(c)
  const w = pw - c.M - 80
  const hh = Math.min(360, headNeed(c, s.title, w, 46))
  head(c, s.title, c.M, c.M, w, hh, 46, { color: fg, min: 34 })
  bar(c, LIL(c), c.M, c.M + hh + 28, 150, 10)
  const ty = c.M + hh + 28 + 10 + 32
  const tf = pick([22, 20, 18], (f) => need(c, 'body', s.takeaway, w, f) + 8 <= c.bottom - ty - 300)
  const th = Math.min(c.bottom - ty, need(c, 'body', s.takeaway, w, tf) + 8)
  words(c, s.takeaway, c.M, ty, w, th, quiet(c, deep), { size: tf, animate: true })
  // the latest figure of the first series, when there is room for it under the takeaway
  const pie = s.chartType === 'pie' || s.chartType === 'doughnut'
  const v = s.series[0]?.values ?? []
  const idx = pie ? (v.length ? v.indexOf(Math.max(...v)) : -1) : v.length - 1
  const lab = idx >= 0 ? (s.labels[idx] ?? '') : ''
  const figH = 150, labH = Math.min(80, need(c, 'heading', lab, w, 20) + 4)
  if (idx >= 0 && v[idx] !== undefined && s.chartType !== 'scatter' && c.bottom - (ty + th) >= figH + labH + 60) {
    text(c, 'metric', [para(withUnit(fmt(v[idx]!), s.unit))], c.M - 4, c.bottom - labH - 8 - figH, w, figH, 124, { color: LIL(c), valign: 'bottom', min: 56, weight: 800, lineHeight: 0.95 })
    if (lab) sub(c, lab, c.M, c.bottom - labH, w, labH, fg, { valign: 'bottom' })
  }
  const nCol = pie ? s.labels.length : s.series.length
  const cx = pw + 70, cy = c.M + MARK + 30
  chartEl(c, s, cx, cy, c.W - c.M - cx, c.bottom - cy, { colors: purples(c, nCol), legend: pie ? 'right' : nCol > 1 ? 'bottom' : 'none' })
}

/**
 * Two groups side by side in meaning, stacked on the slide: the heading on white at the top; an aubergine panel runs off the right and the foot of the slide with a
 * lilac box for each group; each group's name is set sideways in the white gutter at the panel's left.
 */
function comparisonGeo(c: Ctx, s: C<'comparison'>) {
  const hw = Math.round(inner(c) * 0.74)
  const hh = Math.min(210, headNeed(c, s.title, hw, 54))
  const py = c.M + hh + 46
  const gut = 104, px = c.M + gut
  const inPad = 44
  const bx = px + inPad, bw = c.W - c.M - bx
  const half = (c.H - py - inPad * 2 - 30) / 2
  const pad = 34
  const at = (f: number) => [s.left, s.right].map((sd) => need(c, 'body', sd.bullets, bw - 2 * pad, f, 'bullet') + 2 * pad)
  const f = pick(BODY, (z) => at(z).every((x) => x <= half))
  return { hw, hh, py, gut, px, inPad, bx, bw, half, pad, f, needs: at(f) }
}
function comparisonAub(c: Ctx, s: C<'comparison'>) {
  const g = comparisonGeo(c, s)
  const deep = DEEP(c), lil = LIL(c)
  head(c, s.title, c.M, c.M, g.hw, g.hh, 54)
  markOnBody(c)
  ground(c, deep, g.px, g.py, c.W - g.px, c.H - g.py)
  shape(c, MID(c), g.px - 22, g.py - 22, 44, 44, { decorative: true })
  ;[s.left, s.right].forEach((sd, i) => {
    const y = g.py + g.inPad + i * (g.half + 30)
    // the group's name, sideways in the gutter
    const th = g.gut - 26
    sub(c, sd.heading, c.M + (g.gut - 14) / 2 - g.half / 2 - 6, y + g.half / 2 - th / 2, g.half, th, ink2(c), { size: 19, align: 'center', valign: 'middle', rotation: -90 })
    const bh = Math.min(g.half, Math.max(g.needs[i]!, Math.round(g.half * 0.62)))
    const by = y + Math.round((g.half - bh) / 2)
    shape(c, lil, g.bx, by, g.bw, bh, { animate: 'card' })
    words(c, sd.bullets, g.bx + g.pad, by + g.pad - 4, g.bw - 2 * g.pad, bh - 2 * g.pad + 8, on(c, lil), { list: 'bullet', valign: 'middle', animate: true, size: g.f })
  })
}

/**
 * Where the brand stands: the heading on the left with a stack of purple squares under it; a thick bar down the slide; the four lists on the right, two by two, each
 * under a number square and its name.
 */
function swotAub(c: Ctx, s: C<'swot'>) {
  const mid = MID(c), deep = DEEP(c)
  const lw = Math.round(inner(c) * 0.3)
  const hh = Math.min(420, headNeed(c, s.title, lw, 52))
  head(c, s.title, c.M, c.M, lw, hh, 52)
  // the squares at the foot of the left column: a deep card with its tab, a lilac one behind
  const sq = Math.min(250, c.bottom - (c.M + hh + 50))
  if (sq >= 140) {
    shape(c, LIL(c), c.M + Math.round(sq * 0.42), c.bottom - sq, Math.round(sq * 0.8), Math.round(sq * 0.8), { decorative: true })
    shape(c, deep, c.M, c.bottom - Math.round(sq * 0.72), Math.round(sq * 0.72), Math.round(sq * 0.72), { decorative: true })
    shape(c, mid, c.M + Math.round(sq * 0.72) - 26, c.bottom - Math.round(sq * 0.72) - 18, 44, 44, { decorative: true })
  }
  const bx = c.M + lw + 56
  bar(c, mid, bx, c.M, 10, c.bottom - c.M)
  markOnBody(c)
  const x0 = bx + 10 + 70, gap = 56, top = c.M + 40
  const cw = (c.W - c.M - x0 - gap) / 2, ch = (c.bottom - top - 40) / 2
  const L = s.labels ?? { strengths: 'Strengths', weaknesses: 'Weaknesses', opportunities: 'Opportunities', threats: 'Threats' }
  const cells: [string, string[]][] = [[L.strengths, s.strengths], [L.weaknesses, s.weaknesses], [L.opportunities, s.opportunities], [L.threats, s.threats]]
  const sqc = 76
  const f = pick([22, 20, 18, 17, 16], (z) => cells.every(([, items]) => need(c, 'body', items, cw, z, 'bullet') <= ch - sqc - 26))
  cells.forEach(([name, items], i) => {
    const x = x0 + (i % 2) * (cw + gap), y = top + Math.floor(i / 2) * (ch + 40)
    chip(c, String(i + 1), x, y, sqc, i === 0 || i === 3 ? mid : deep)
    label(c, name, x + sqc + 24, y, cw - sqc - 24, sqc, ink(c), { size: 24, valign: 'middle' })
    words(c, items, x, y + sqc + 24, cw, ch - sqc - 24, ink2(c), { size: f, list: 'bullet', animate: true })
  })
}

/**
 * The positioning: the heading and its paragraph on white at the top left; a thick bar runs off the top right; the pillars as aubergine cards that step down and up
 * across the foot, each with a small purple tab on its corner.
 */
function pillarsGeo(c: Ctx, s: C<'pillars'>) {
  const n = s.pillars.length
  const hw = Math.round(inner(c) * 0.6)
  const hh = Math.min(200, headNeed(c, s.title, hw, 54))
  const inf = s.intro ? pick([22, 20, 18], (f) => need(c, 'body', s.intro!, hw, f) + 8 <= 150) : 18
  const ih = s.intro ? Math.min(150, need(c, 'body', s.intro, hw, inf) + 8) : 0
  const top = c.M + hh + (ih ? 22 + ih : 0) + 60
  const gap = 34, cw = (inner(c) - gap * (n - 1)) / n, pad = 34, step = 44
  const room = c.bottom - top - step
  const at = ([hf, df]: [number, number]) => Math.max(...s.pillars.map((p) => boldNeed(c, p.heading, cw - 2 * pad, hf) + 4 + 16 + need(c, 'body', p.detail, cw - 2 * pad, df) + 2 * pad + 8))
  const f = pick<[number, number]>([[26, 21], [24, 20], [22, 19], [20, 18], [19, 17]], (z) => at(z) <= room)
  const ch = Math.min(room, Math.max(at(f), Math.round(room * 0.86)))
  return { n, hw, hh, ih, inf, top, gap, cw, pad, step, ch, room, hf: f[0], df: f[1] }
}
function pillarsAub(c: Ctx, s: C<'pillars'>) {
  const g = pillarsGeo(c, s)
  const deep = DEEP(c), fg = on(c, deep)
  head(c, s.title, c.M, c.M, g.hw, g.hh, 54)
  if (s.intro) words(c, s.intro, c.M, c.M + g.hh + 22, g.hw, g.ih, ink2(c), { size: g.inf, animate: true })
  const rx = c.M + g.hw + 90
  bar(c, LIL(c), rx, c.M + 18, c.W - rx, 12)
  mark(c, c.W - c.M - MARK, c.M + 18 + 12 + 40, MID(c), LIL(c))
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (g.cw + g.gap), y = c.bottom - g.ch - (i % 2 ? 0 : g.step)
    card(c, x, y, g.cw, g.ch, deep, MID(c))
    const w = g.cw - 2 * g.pad
    const lh = boldNeed(c, p.heading, w, g.hf) + 4
    const block = lh + 16 + need(c, 'body', p.detail, w, g.df)
    const ty = y + Math.max(g.pad, Math.round((g.ch - block) / 2))
    label(c, p.heading, x + g.pad, ty, w, lh, fg, { size: g.hf, valign: 'bottom' })
    words(c, p.detail, x + g.pad, ty + lh + 16, w, y + g.ch - g.pad + 8 - (ty + lh + 16), quiet(c, deep), { size: g.df })
  })
}

/**
 * One number: the slide's photograph as a band across the top under a purple wash with the heading on it; the rest of the slide aubergine, the figure huge at the
 * left with what it counts, the context on the right in rows under thin rules, each led by a small purple square.
 */
function bigNumberAub(c: Ctx, s: C<'big-number'>) {
  const deep = DEEP(c), mid = MID(c), fg = on(c, deep)
  const bh = Math.round(c.H * 0.36)
  ground(c, deep, 0, 0, c.W, c.H)
  ground(c, mid, 0, 0, c.W, bh)
  if (c.photo) photo(c, c.photo, 0, 0, c.W, bh, { wash: { hex: mid, from: 0.78, to: 0.42 }, focus: { x: 0.5, y: 0.4 } })
  mark(c, c.W - c.M - MARK, Math.round(c.M * 0.62), on(c, mid), mix(on(c, mid), mid, 0.4))
  shape(c, LIL(c), c.M, bh - 30, 60, 60, { decorative: true })
  if (s.title) head(c, s.title, c.M + 92, c.M * 0.6, Math.round(inner(c) * 0.72), bh - c.M * 0.6 - 38, 50, { color: on(c, mid), valign: 'bottom' })
  const top = bh + 64
  const n = s.context.length
  const lw = n ? Math.round(inner(c) * 0.44) : inner(c)
  const lf = pick([26, 24, 22, 20], (f) => boldNeed(c, s.label, lw, f) + 6 <= 190)
  const lh = Math.min(190, boldNeed(c, s.label, lw, lf) + 6)
  const vh = Math.min(290, c.bottom - top - lh - 20)
  const block = vh + 20 + lh
  const vy = top + Math.round((c.bottom - top - block) / 2)
  text(c, 'metric', [para(s.value)], c.M - 6, vy, lw, vh, 230, { color: fg, valign: 'bottom', min: 80, weight: 800, lineHeight: 0.92 })
  label(c, s.label, c.M, vy + vh + 20, lw, lh, LIL(c), { size: lf })
  if (!n) return
  const x = c.M + lw + 90, w = c.W - c.M - x
  const cf = pick([22, 20, 18, 17], (f) => s.context.reduce((a, t) => a + need(c, 'body', t, w - 54, f) + 44, 0) <= c.bottom - top)
  const rows = s.context.map((t) => need(c, 'body', t, w - 54, cf) + 44)
  const total = rows.reduce((a, b) => a + b, 0)
  const even = (c.bottom - top) / n
  const spread = rows.every((r) => r <= even)
  let y = spread ? top : top + Math.max(0, Math.round((c.bottom - top - total) / 2))
  s.context.forEach((t, i) => {
    const rh = spread ? even : rows[i]!
    shape(c, quiet(c, deep), x, y, w, 2, { decorative: true, opacity: 0.6 })
    shape(c, i % 2 ? LIL(c) : mid, x, y + rh / 2 - 12, 24, 24, { decorative: true })
    words(c, t, x + 54, y + 12, w - 54, rh - 20, fg, { valign: 'middle', animate: true, size: cf })
    y += rh
  })
}

/**
 * The values, in order: a mid-purple panel on the left with the heading; an aubergine panel fills the rest; each step is a white bar on it with a number square
 * on its left end, the step's name in wide capitals and its words under it.
 */
function processAub(c: Ctx, s: C<'process'>) {
  const deep = DEEP(c), mid = MID(c)
  const pw = Math.round(c.W * 0.3)
  ground(c, deep, pw, 0, c.W - pw, c.H)
  ground(c, mid, 0, 0, pw, c.H)
  mark(c, c.M, Math.round(c.M * 0.62), on(c, mid), mix(on(c, mid), mid, 0.4))
  const hw = pw - c.M - 70
  const hh = Math.min(c.bottom - c.M - 130, headNeed(c, s.title, hw, 50))
  head(c, s.title, c.M, c.bottom - hh, hw, hh, 50, { color: on(c, mid), valign: 'bottom', min: 34 })
  bar(c, on(c, mid), c.M, c.bottom - hh - 40, 110, 10)
  const n = s.steps.length
  const sq = 88, gap = 26
  const x = pw + 110, w = c.W - c.M - x
  const bh = Math.min(190, (c.bottom - c.M - gap * (n - 1)) / n)
  const y0 = c.M + Math.round((c.bottom - c.M - (n * bh + (n - 1) * gap)) / 2)
  const white = on(c, deep)
  const tx = x + sq / 2 + 40, tw = x + w - 40 - tx
  const hf = n >= 5 ? 22 : 24
  const df = pick([21, 19, 17, 16], (f) => s.steps.every((st) => need(c, 'heading', st.label, tw, hf) + 10 + need(c, 'body', st.detail, tw, f) <= bh - 28))
  s.steps.forEach((st, i) => {
    const y = y0 + i * (bh + gap)
    shape(c, white, x, y, w, bh, { animate: 'card' })
    chip(c, String(i + 1), x - sq / 2, y + Math.round((bh - sq) / 2), sq, i % 2 ? mid : deep)
    // on a dark design the bars are light and the squares would vanish into the panel without an outline
    shape(c, 'none', x - sq / 2, y + Math.round((bh - sq) / 2), sq, sq, { stroke: white, strokeWidth: 3, decorative: true })
    const lh = Math.min(bh * 0.45, need(c, 'heading', st.label, tw, hf) + 2)
    const dh = need(c, 'body', st.detail, tw, df)
    const block = lh + 8 + dh
    const ty = y + Math.max(10, Math.round((bh - block) / 2))
    sub(c, st.label, tx, ty, tw, lh, on(c, white), { size: hf })
    words(c, st.detail, tx, ty + lh + 8, tw, y + bh - 8 - (ty + lh + 8), mix(on(c, white), white, 0.18), { size: df })
  })
}

/**
 * The figures: the heading at the top left; cards that step up from left to right along the foot, aubergine and mid purple in turn, each with its figure large,
 * its name and its note; a small tab on every card's corner.
 */
function metricsGeo(c: Ctx, s: C<'metrics'>) {
  const n = s.metrics.length
  const hw = Math.round(inner(c) * 0.62)
  const hh = Math.min(210, headNeed(c, s.title, hw, 54))
  const gap = 28, cw = (inner(c) - gap * (n - 1)) / n, pad = 32
  const vh = 140
  const maxH = c.bottom - (c.M + hh + 56)
  const partsAt = ([lf, df]: [number, number]) => s.metrics.map((m) => ({ lh: boldNeed(c, m.label, cw - 2 * pad, lf) + 4, dh: m.detail ? need(c, 'body', m.detail, cw - 2 * pad, df) + 4 : 0 }))
  const needAt = (z: [number, number]) => Math.max(...partsAt(z).map((p) => 2 * pad + vh + 14 + p.lh + (p.dh ? 10 + p.dh : 0)))
  const f = pick<[number, number]>([[24, 19], [22, 18], [20, 17], [18, 16]], (z) => needAt(z) <= maxH - 60)
  const parts = partsAt(f), needMax = needAt(f)
  const stepUp = Math.max(0, Math.min(64, Math.floor((maxH - Math.max(needMax, 300)) / Math.max(1, n - 1))))
  const h0 = Math.min(maxH, Math.max(needMax, maxH - stepUp * (n - 1) - 60))
  return { n, hw, hh, gap, cw, pad, vh, parts, stepUp, h0, lf: f[0], df: f[1] }
}
function metricsAub(c: Ctx, s: C<'metrics'>) {
  const g = metricsGeo(c, s)
  head(c, s.title, c.M, c.M, g.hw, g.hh, 54)
  bar(c, MID(c), c.M, c.M + g.hh + 24, 150, 10)
  markOnBody(c)
  s.metrics.forEach((m, i) => {
    const fill = i % 2 ? MID(c) : DEEP(c)
    const fg = on(c, fill)
    const h = g.h0 + i * g.stepUp
    const x = c.M + i * (g.cw + g.gap), y = c.bottom - h
    card(c, x, y, g.cw, h, fill, i % 2 ? DEEP(c) : MID(c))
    const w = g.cw - 2 * g.pad
    const p = g.parts[i]!
    // the words sit at the foot of the card, the figure right above them
    const ly = y + h - g.pad - p.lh - (p.dh ? 10 + p.dh : 0)
    text(c, 'metric', [para(m.value)], x + g.pad - 2, ly - 14 - g.vh, w, g.vh, 112, { color: fg, valign: 'bottom', min: 44, weight: 800, lineHeight: 0.95 })
    label(c, m.label, x + g.pad, ly, w, p.lh, fg, { size: g.lf })
    if (m.detail) words(c, m.detail, x + g.pad, ly + p.lh + 10, w, p.dh + 6, quiet(c, fill), { size: g.df })
  })
}

/** a table with its own text size and column shares: the largest size (up to `max`) at which its rows, wrapped at their column share, fit the room */
function tableFit(c: Ctx, s: C<'table'>, room: number, width: number, max = 44) {
  // this design's own column proportions; the size, the widths that hold every word and the real height come from the shared measure (layout/table-fit.ts)
  const shares = s.header.map((_, i) => Math.pow(Math.min(40, Math.max(11, ...[s.header, ...s.rows].map((r) => (r[i] ?? '').length))), 0.85))
  const t = fitTable(c, s.header, s.rows, width, room, { max: max, min: 24, weights: shares })
  return { h: t.h, fontSize: t.f, columnWidths: t.shares }
}
/**
 * The table: the heading at the top left over a thick bar; the table under it beside a thick purple rail that runs to the foot of the slide, its header row aubergine, its rows white and pale lilac
 * in turn, the largest figure of each column on lilac.
 */
function tableAub(c: Ctx, s: C<'table'>) {
  const deep = DEEP(c)
  const hw = Math.round(inner(c) * 0.74)
  const hh = Math.min(200, headNeed(c, s.title, hw, 54))
  head(c, s.title, c.M, c.M, hw, hh, 54)
  markOnBody(c)
  const y = c.M + hh + 50
  const x = c.M + 40, w = c.W - c.M - x
  const f = tableFit(c, s, c.bottom - y, w)
  // the rail runs to the foot of the slide whatever the table's height (a renderer may draw the rows a little shorter than estimated)
  bar(c, MID(c), c.M, y, 12, c.bottom - y)
  shape(c, LIL(c), c.M - 16, c.bottom - 28, 44, 44, { decorative: true })
  c.els.push({
    type: 'table', id: c.id(), x, y, width: w, height: f.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows,
    fontSize: f.fontSize, columnWidths: f.columnWidths, headerFill: deep, headerColor: on(c, deep), rowFill: c.bodyBg, altRowFill: pale(c, 0.9), textColor: inkOn(c, pale(c, 0.9)), borderColor: pale(c, 0.72),
    highlights: maxCells(s, pale(c, 0.68)), animation: { type: 'fade-up', delay: 150, duration: 600 },
  } as never)
}

/**
 * The plan in time: the heading at the top left; a thick purple line runs across the whole slide with a number square on it for every step; under each square the
 * step's name in wide capitals and its words, open on the white.
 */
function timelineGeo(c: Ctx, s: C<'timeline'>) {
  const n = s.steps.length
  const hw = Math.round(inner(c) * 0.7)
  const hh = Math.min(210, headNeed(c, s.title, hw, 54))
  const gap = n >= 6 ? 26 : 36, cw = (inner(c) - gap * (n - 1)) / n
  const sq = 96
  const hf = n >= 6 ? 19 : 22
  const lhs = s.steps.map((st) => need(c, 'heading', st.label, cw, hf) + 4)
  const lh = Math.max(...lhs)
  const room = c.bottom - (c.M + hh + 50)
  const dAt = (f: number) => Math.max(...s.steps.map((st) => need(c, 'body', st.detail, cw, f))) + 6
  const df = pick([24, 22, 20, 18, 17, 16], (f) => sq + 40 + lh + 14 + dAt(f) <= room * 0.86)
  const dh = dAt(df)
  const blockH = sq + 40 + lh + 14 + dh
  return { n, hw, hh, gap, cw, sq, lh, dh, blockH, room, hf, df }
}
function timelineAub(c: Ctx, s: C<'timeline'>) {
  const g = timelineGeo(c, s)
  const mid = MID(c), deep = DEEP(c)
  head(c, s.title, c.M, c.M, g.hw, g.hh, 54)
  markOnBody(c)
  const y0 = c.M + g.hh + 50 + Math.max(0, Math.round((g.room - g.blockH) * 0.5))
  bar(c, LIL(c), 0, y0 + g.sq / 2 - 6, c.W, 12)
  s.steps.forEach((st, i) => {
    const x = c.M + i * (g.cw + g.gap)
    chip(c, n2(i), x, y0, g.sq, i % 2 ? deep : mid)
    const ty = y0 + g.sq + 40
    sub(c, st.label, x, ty, g.cw, g.lh, ink(c), { size: g.hf })
    words(c, st.detail, x, ty + g.lh + 14, g.cw, Math.max(g.dh, c.bottom - (ty + g.lh + 14)), ink2(c), { size: g.df, animate: true })
  })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'aub-contents': { draw: agendaAub, ...WIDE } },
    'split-image-text': { 'aub-overview': { draw: splitAub, ...WIDE } },
    chart: { 'aub-chart': { draw: chartAub, ...WIDE } },
    comparison: { 'aub-audiences': { draw: comparisonAub, ...WIDE } },
    swot: { 'aub-findings': { draw: swotAub, ...WIDE } },
    pillars: { 'aub-positioning': { draw: pillarsAub, ...WIDE } },
    'big-number': { 'aub-vision': { draw: bigNumberAub, own: true, ...WIDE } },
    process: { 'aub-values': { draw: processAub, ...WIDE } },
    metrics: { 'aub-health': { draw: metricsAub, ...WIDE } },
    table: { 'aub-range': { draw: tableAub, ...WIDE } },
    timeline: { 'aub-launch': { draw: timelineAub, ...WIDE } },
  },
  covers: { 'aub-cover': { draw: coverAub, fits: wide } },
}
