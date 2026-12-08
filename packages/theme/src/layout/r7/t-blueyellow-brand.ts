import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { accentOn, chartEl, fmt, inkOn, inner, maxCells, mix, n2, pal, para, shape, solid, strong, text, textNeed, withUnit, type Cover, type Ctx, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 7, Product (docs/TEMPLATE_REDESIGN_PLAN.md "Round 7"): HARBOUR GOLD (hgd-), a corporate brand-strategy deck in navy, mustard and white.
 *  · white inner slides; deep navy blocks are the main graphic device (a block that sits half on one thing and half on another is the signature); mustard is a highlight
 *    only: a full stop after a heading, a bar behind a block, a number square, the header row of a table; no rounded corners, no shadows, no icons
 *  · very heavy geometric headings in title case, stacked on two lines where the title is short; a lead line in bold before the body words
 *  · the cover and the closing are the only dark slides: the photograph under a navy wash (strong behind the words on the left, light on the right so the picture shows), a giant two-line capital title (first line mustard, second white,
 *    ending in a mustard full stop) / "thank you." in lower case with the last word mustard
 * Colours come from the design (its primary is the navy, its accent the mustard), so every composition also reads in any other template.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
type Align = 'left' | 'center' | 'right'
type VAlign = 'top' | 'middle' | 'bottom'
const wide = (c: Ctx) => c.W >= c.H * 1.6
const WIDE = { fits: wide }

// ── the two colours, and the pieces every slide is built from ─────────────────

/** the navy of the blocks (the design's primary, made a fill words can sit on) */
const NAVY = (c: Ctx) => solid(pal(c).primary)
/** the mustard (the design's accent), used as a fill; words on it take the readable ink */
const YEL = (c: Ctx) => solid(pal(c).accent)
/** the pale tint of the navy on the slide body (quiet cells, rows) */
const pale = (c: Ctx, t = 0.92) => mix(NAVY(c), c.bodyBg, t)
const on = (c: Ctx, fill: string) => inkOn(c, fill)
/** quieter words on a fill */
const quiet = (c: Ctx, fill: string) => mix(on(c, fill), fill, 0.08)
/** the mustard as a word colour on a fill (the nearest colour of the design that reads there) */
const gold = (c: Ctx, fill: string) => accentOn(c, fill)
/** heading ink and body ink on the slide body */
const INK = (c: Ctx) => strong(c)
const INK2 = (c: Ctx) => mix(strong(c), c.bodyBg, 0.1)
const hexa = (hex: string, a: number) => `${hex}${Math.round(a * 255).toString(16).padStart(2, '0')}`
const paras = (t: string | string[], list?: 'bullet'): Para => (Array.isArray(t) ? t : [t]).map((x) => para(x, list))
const need = (c: Ctx, role: TextElement['role'], t: string | string[], w: number, size: number, list?: 'bullet') => textNeed(c, role, paras(t, list), w, size)
/** the height of bold body words (a little wider than regular ones) */
const boldNeed = (c: Ctx, t: string, w: number, size: number) => need(c, 'body', t, w * 0.92, size)
/** the largest value of a list that passes a test (the last one when none does): words are set as large as their room allows */
const pick = <T>(sizes: T[], ok: (f: T) => boolean): T => sizes.find(ok) ?? sizes[sizes.length - 1]!
const BODY = [26, 24, 22, 20, 18, 17, 16]

/** the lines a short title is stacked on ("Brand / Identity"): 2 to 4 short words go on two lines, anything longer wraps on its own */
function stack(t: string): string[] {
  const w = t.trim().split(/\s+/)
  if (w.length < 2 || w.length > 4 || t.length > 28) return [t.trim()]
  const half = t.length / 2
  let best = 1, bd = Infinity, run = 0
  for (let i = 0; i < w.length - 1; i++) {
    run += w[i]!.length + (i ? 1 : 0)
    if (Math.abs(run - half) < bd) { bd = Math.abs(run - half); best = i + 1 }
  }
  return [w.slice(0, best).join(' '), w.slice(best).join(' ')]
}
const ENDS = /[.!?…:]$/
/** a heading's paragraphs: the stacked lines, the last ending in a mustard full stop (the reference's mark) */
function headParas(c: Ctx, t: string, dot: string | false): Para {
  const lines = stack(t)
  return lines.map((l, i) => ({ runs: i === lines.length - 1 && dot && !ENDS.test(l) ? [{ text: l }, { text: '.', color: dot }] : [{ text: l }] })) as Para
}
/**
 * A heavy heading in the largest size that fits (never breaking a word); returns the height it took. `dot` is the colour of the full stop (false = none).
 */
function head(c: Ctx, t: string, x: number, y: number, w: number, maxH: number, o: { color?: string; max?: number; min?: number; dot?: string | false; align?: Align; valign?: VAlign } = {}) {
  const dot = o.dot === undefined ? YEL(c) : o.dot
  const ps = headParas(c, t, dot)
  const longest = Math.max(4, ...t.split(/\s+/).map((x) => [...x].length))
  const sizes = [92, 84, 76, 68, 62, 56, 52, 48, 44].filter((s) => s <= (o.max ?? 92))
  const need = (s: number) => ps.reduce((a, p) => a + textNeed(c, 'title', [p], w, s), 0) * (1.08 / 1.3)
  const f = pick(sizes, (s) => s * 0.7 * longest <= w && need(s) <= maxH)
  const h = Math.min(maxH, Math.round(need(f)) + 10)
  const el = text(c, 'title', ps, x, y, w, h, f, { color: o.color ?? INK(c), lineHeight: 1.08, min: o.min ?? 40, valign: o.valign ?? 'top', align: o.align ?? 'left' })
  el.paraGap = 0
  return h
}
/** a bold lead line / label in the body face */
const label = (c: Ctx, t: string, x: number, y: number, w: number, h: number, color: string, o: { size?: number; align?: Align; valign?: VAlign } = {}) =>
  text(c, 'body', [para(t)], x, y, w, h, o.size ?? 20, { color, weight: 700, min: 20, align: o.align ?? 'left', valign: o.valign ?? 'top', animate: false })
/** body words */
const words = (c: Ctx, t: string | string[], x: number, y: number, w: number, h: number, color: string, o: { size?: number; align?: Align; valign?: VAlign; list?: 'bullet'; min?: number; animate?: boolean; weight?: number } = {}) =>
  text(c, 'body', paras(t, o.list), x, y, w, h, o.size ?? 17, { color, min: o.min ?? 22, align: o.align ?? 'left', valign: o.valign ?? 'top', ...(o.weight ? { weight: o.weight } : {}), ...(o.list ? { byParagraph: true } : {}), ...(o.animate ? {} : { animate: false }) })
/** a filled block that is part of the slide's ground (locked, behind the words) */
const ground = (c: Ctx, fill: string, x: number, y: number, w: number, h: number, opacity = 1) => shape(c, fill, x, y, w, h, { decorative: true, opacity })
/** a block that is a card (it animates in) */
const block = (c: Ctx, fill: string, x: number, y: number, w: number, h: number) => shape(c, fill, x, y, w, h, { animate: 'card' })
/** the small mark at the top left of every slide (where the reference has its running brand label): a mustard square and a navy one */
function mark(c: Ctx, onNavy = false) {
  const x = c.M, y = 44, s = 16
  shape(c, YEL(c), x, y, s, s, { decorative: true })
  shape(c, onNavy ? on(c, NAVY(c)) : NAVY(c), x + s + 6, y, s, s, { decorative: true })
}
/** a short mustard bar under a heading */
const bar = (c: Ctx, x: number, y: number, w = 120) => shape(c, YEL(c), x, y, w, 12, { decorative: true })

/** a photograph, sharp-cornered, optionally under a wash of the navy */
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

// ═══════════════════════════ COVERS ═══════════════════════════

/** the lines of a giant cover title: two lines (the second one the longer or equal), words never broken */
function capLines(t: string): string[] {
  const w = t.trim().split(/\s+/)
  if (w.length < 2) return [t.trim()]
  const half = t.length / 2
  let best = 1, bd = Infinity, run = 0
  for (let i = 0; i < w.length - 1; i++) {
    run += w[i]!.length + (i ? 1 : 0)
    if (Math.abs(run - half) < bd) { bd = Math.abs(run - half); best = i + 1 }
  }
  return [w.slice(0, best).join(' '), w.slice(best).join(' ')]
}
/** the largest size at which every line of a giant title stays on one line (and the block is not taller than `maxH`) */
function giantSize(c: Ctx, lines: string[], w: number, maxH: number, max: number) {
  return pick([max, 136, 124, 112, 100, 92, 84, 76, 68, 60, 52], (s) => s <= max && lines.every((l) => textNeed(c, 'title', [para(l)], w, s) <= s * 1.3 * 1.02) && lines.length * s * 1.04 <= maxH)
}

/**
 * The cover: the photograph under a navy wash (strong behind the words on the left, light on the right so the picture shows); the title in giant capitals on two lines (the first mustard, the second white, ending in a mustard full stop);
 * a short line at the top right; the paragraph under the title; a capital label at the foot right over a short white rule.
 */
function coverTitle(c: Ctx, s: Cover) {
  const navy = NAVY(c), fg = on(c, navy), yel = gold(c, navy)
  ground(c, navy, 0, 0, c.W, c.H)
  if (c.photo) photo(c, c.photo, 0, 0, c.W, c.H, { wash: { hex: navy, from: 0.7, to: 0.34, angle: 90 } })
  mark(c, true)
  const parts = partsOf(s.subtitle)
  const brand = parts.length >= 2 && parts[0]!.length <= 34 ? parts[0] : undefined
  const date = parts.length >= 3 && parts.at(-1)!.length <= 30 ? parts.at(-1) : undefined
  const rest = parts.slice(brand ? 1 : 0, date ? -1 : undefined).join(' · ')
  if (date) text(c, 'caption', [para(date.toUpperCase())], c.W - c.M - 520, 36, 520, 44, 18, { color: yel, align: 'right', valign: 'middle', weight: 700, tracking: 3, min: 18, animate: false } as never)
  const tx = Math.round(c.W * 0.075), tw = Math.round(c.W * 0.7)
  const lines = capLines(s.title.toUpperCase())
  const rh = rest ? Math.min(210, need(c, 'subtitle', rest, Math.round(tw * 0.62), 24) + 10) : 0
  const maxH = Math.round(c.H * 0.56)
  const size = giantSize(c, lines, tw, maxH, 150)
  const th = Math.round(lines.length * size * 1.04) + 14
  const total = th + (rest ? 44 + rh : 0)
  const ty = Math.round((c.H - total) / 2) - 10
  const ps = lines.map((l, i) => ({ runs: i === lines.length - 1 ? [{ text: l, color: lines.length > 1 ? fg : yel }, { text: '.', color: YEL(c) }] : [{ text: l, color: yel }] })) as Para
  text(c, 'title', ps, tx, ty, tw, th, size, { color: fg, lineHeight: 1.04, valign: 'middle', min: 52 }).paraGap = 0
  if (rest) words(c, rest, tx + 4, ty + th + 44, Math.round(tw * 0.62), rh, quiet(c, navy), { size: 24, animate: true, weight: 400 })
  if (brand) {
    shape(c, fg, c.W - c.M - 140, c.H - c.M - 66, 140, 3, { decorative: true })
    text(c, 'caption', [para(brand.toUpperCase())], c.W - c.M - 620, c.H - c.M - 52, 620, 48, 20, { color: fg, align: 'right', valign: 'middle', weight: 700, tracking: 3, min: 18, animate: false } as never)
  }
}

/** A section: a navy slide; a tall mustard bar and the photograph down the right; the title large over a mustard full stop, the line under it. */
function coverSection(c: Ctx, s: Cover) {
  const navy = NAVY(c), fg = on(c, navy)
  ground(c, navy, 0, 0, c.W, c.H)
  const px = Math.round(c.W * 0.64)
  const bw = Math.round(c.W * 0.03)
  ground(c, YEL(c), px - bw, 0, bw, Math.round(c.H * 0.76))
  if (c.photo) photo(c, c.photo, px, 0, c.W - px, c.H, { wash: { hex: navy, from: 0.18, to: 0.08, angle: 90 } })
  else ground(c, mix(navy, fg, 0.14), px, 0, c.W - px, c.H)
  mark(c, true)
  const tx = Math.round(c.W * 0.075), tw = px - bw - tx - 70
  const sh = s.subtitle ? Math.min(260, need(c, 'body', s.subtitle, tw, 24) + 10) : 0
  const maxH = Math.round(c.H * 0.5)
  const hh = head(c, s.title, tx, 0, tw, maxH, { color: fg, max: 100, dot: YEL(c), valign: 'bottom' })
  const total = hh + 44 + 12 + (sh ? 40 + sh : 0)
  const ty = Math.round((c.H - total) / 2)
  // the heading was drawn at y = 0: move it (and nothing else) to its place
  const el = c.els.at(-1)!
  el.y = ty
  bar(c, tx + 4, ty + hh + 44)
  if (s.subtitle) words(c, s.subtitle, tx + 4, ty + hh + 44 + 12 + 40, tw, sh, quiet(c, navy), { size: 24, animate: true })
}

/** The closing: the photograph under the navy wash as on the cover; "thank you." in lower case, its last word mustard; the lines under it; a capital label at the foot. */
function coverClosing(c: Ctx, s: Cover) {
  const navy = NAVY(c), fg = on(c, navy), yel = gold(c, navy)
  ground(c, navy, 0, 0, c.W, c.H)
  if (c.photo) photo(c, c.photo, 0, 0, c.W, c.H, { wash: { hex: navy, from: 0.8, to: 0.52, angle: 90 } })
  mark(c, true)
  const tx = Math.round(c.W * 0.075), tw = Math.round(c.W * 0.78)
  const t = s.title.trim().toLowerCase().replace(/[.!]+$/, '')
  const ws = t.split(/\s+/)
  const last = ws.pop() ?? t
  const lines = partsOf(s.subtitle)
  const lh = lines.length ? Math.min(250, textNeed(c, 'body', lines.map((x) => para(x)), Math.round(tw * 0.6), 24) + 10) : 0
  const ps = [{ runs: [...(ws.length ? [{ text: ws.join(' ') + ' ', color: fg }] : []), { text: last, color: yel }, { text: '.', color: YEL(c) }] }] as Para
  const size = pick([190, 170, 150, 130, 112, 96, 84, 72, 60], (z) => textNeed(c, 'title', ps, tw, z) <= z * 1.3 * 1.02)
  const th = Math.round(size * 1.12)
  const total = th + (lh ? 50 + 10 + 40 + lh : 0)
  const ty = Math.round((c.H - total) / 2) - 10
  text(c, 'title', ps, tx, ty, tw, th, size, { color: fg, lineHeight: 1.04, valign: 'middle', min: 52 })
  if (lh) {
    bar(c, tx + 6, ty + th + 50, 110)
    const el = words(c, lines, tx + 6, ty + th + 50 + 10 + 40, Math.round(tw * 0.6), lh, quiet(c, navy), { size: 24, animate: true })
    el.paraGap = 0.3
  }
}

function coverHgd(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/**
 * What the deck covers: a navy panel down the left holds the heading over a mustard bar and, tall at its foot, the number of topics; a mustard bar runs down its edge;
 * the topics stand on the white at the right in rows, each led by a mustard square with its number, the name in bold over its words, a thin navy rule under each.
 */
function agendaHgd(c: Ctx, s: C<'agenda'>) {
  const navy = NAVY(c), fg = on(c, navy)
  const pw = Math.round(c.W * 0.36), yb = 18
  ground(c, navy, 0, 0, pw, c.H)
  ground(c, YEL(c), pw, 0, yb, c.H)
  mark(c, true)
  const w = pw - c.M - 70
  const hh = head(c, s.title, c.M, c.M, w, Math.round(c.H * 0.42), { color: fg, max: 80 })
  bar(c, c.M, c.M + hh + 34)
  text(c, 'metric', [para(n2(s.items.length - 1))], c.M - 6, c.bottom - 260, w, 260, 240, { color: mix(gold(c, navy), navy, 0.3), valign: 'bottom', min: 120, weight: 800, lineHeight: 0.9, animate: false })
  const n = s.items.length
  const x0 = pw + yb + 100, top = c.M + 20, rw = c.W - c.M - x0
  const rh = Math.min(190, (c.bottom - top) / n)
  const y0 = top + Math.round((c.bottom - top - rh * n) / 2)
  const sq = Math.min(84, rh - 30), tw = rw - sq - 40
  const dsz = (f: number) => Math.max(16, f - 4)
  const rowNeed = (f: number) => Math.max(...s.items.map((it) => boldNeed(c, it.label, tw, f) + 4 + (it.detail ? 12 + need(c, 'body', it.detail, tw, dsz(f)) : 0)))
  const f = pick([26, 24, 22, 20, 18, 16], (z) => rowNeed(z) <= rh - 34)
  s.items.forEach((it, i) => {
    const y = y0 + i * rh
    shape(c, YEL(c), x0, y + 12, sq, sq, { animate: 'card' })
    text(c, 'metric', [para(String(i + 1))], x0, y + 12, sq, sq, Math.round(sq * 0.5), { color: on(c, YEL(c)), align: 'center', valign: 'middle', min: 20, weight: 800, animate: false })
    const lh = Math.min(rh - 40, boldNeed(c, it.label, tw, f) + 4)
    label(c, it.label, x0 + sq + 40, y + 8, tw, lh, INK(c), { size: f })
    if (it.detail) words(c, it.detail, x0 + sq + 40, y + 8 + lh + 10, tw, rh - lh - 40, INK2(c), { size: dsz(f) })
    shape(c, mix(INK(c), c.bodyBg, 0.8), x0, y + rh - 4, rw, 2, { decorative: true })
  })
}

/**
 * The picture slide: the heading, a bold lead and the points on white at the left; at the right a tall mustard bar hangs from the top and a tall navy bar rises from the foot,
 * the photograph lies across both (sharp, no frame).
 */
function splitHgd(c: Ctx, s: C<'split-image-text'>) {
  const navy = NAVY(c)
  const lead = s.bullets[0] ?? '', rest = s.bullets.slice(1)
  const lw = Math.round(c.W * 0.45) - c.M
  mark(c)
  const hh = head(c, s.title, c.M, c.M, lw, Math.round(c.H * 0.3), { max: 84 })
  bar(c, c.M + 4, c.M + hh + 26, 100)
  const y = c.M + hh + 26 + 12 + 34, room = c.bottom - y
  // the lead (bold) and the points under it, in the largest size that holds them
  const f = pick([30, 28, ...BODY], (z) => boldNeed(c, lead, lw, z) + 26 + (rest.length ? need(c, 'body', rest, lw, Math.max(16, z - 2), 'bullet') : 0) <= room)
  const lh = Math.min(room, boldNeed(c, lead, lw, f) + 8)
  words(c, lead, c.M, y, lw, lh, INK(c), { size: f, weight: 700, animate: true })
  if (rest.length) words(c, rest, c.M, y + lh + 22, lw, c.bottom - (y + lh + 22), INK2(c), { size: Math.max(16, f - 2), list: 'bullet', animate: true })
  // the bars and the photograph
  const px = Math.round(c.W * 0.555), pw = Math.round(c.W * 0.385), py = Math.round(c.H * 0.14), ph = Math.round(c.H * 0.72)
  ground(c, YEL(c), px - Math.round(c.W * 0.05), 0, Math.round(c.W * 0.075), Math.round(c.H * 0.64))
  ground(c, navy, px + pw - Math.round(c.W * 0.07), Math.round(c.H * 0.3), c.W - (px + pw - Math.round(c.W * 0.07)), c.H - Math.round(c.H * 0.3))
  photo(c, { src: s.imageUrl, alt: s.imageAlt, prompt: s.imagePrompt, attribution: s.imageAttribution }, px, py, pw, ph, { focus: { x: 0.5, y: 0.45 } })
}

/**
 * Two statements: the heading and the first (its name over a mustard bar, its points) on white at the left; a navy block runs off the right and the foot of the slide with
 * the second inside it, its upper left corner lying over a mustard square.
 */
function comparisonHgd(c: Ctx, s: C<'comparison'>) {
  const navy = NAVY(c), fg = on(c, navy)
  const nx = Math.round(c.W * 0.53), ny = Math.round(c.H * 0.2)
  ground(c, YEL(c), nx - 64, ny - 64, 170, 170)
  ground(c, navy, nx, ny, c.W - nx, c.H - ny)
  mark(c)
  const lw = nx - 90 - c.M
  const hh = head(c, s.title, c.M, c.M, Math.round(c.W * 0.4), Math.round(c.H * 0.3), { max: 84 })
  const iw = c.W - c.M - (nx + 80)
  const top = c.M + hh + 40
  const lroom = c.bottom - top - 100 - 40, rroom = c.bottom - (ny + 70) - 100 - 40
  const f = pick([36, 34, 32, 30, 28, ...BODY], (z) => need(c, 'body', s.left.bullets, lw, z, 'bullet') <= lroom && need(c, 'body', s.right.bullets, iw, z, 'bullet') <= rroom)
  // each statement is centred in its own room: the left one between the heading and the foot, the right one in the navy block
  const lblock = 100 + need(c, 'body', s.left.bullets, lw, f, 'bullet') + 8
  const ly = top + Math.max(0, Math.round((c.bottom - top - lblock) / 2))
  label(c, s.left.heading, c.M, ly, lw, 44, INK(c), { size: 26 })
  bar(c, c.M + 2, ly + 62, 90)
  words(c, s.left.bullets, c.M, ly + 100, lw, c.bottom - (ly + 100), INK2(c), { size: f, list: 'bullet', animate: true })
  const rblock = 100 + need(c, 'body', s.right.bullets, iw, f, 'bullet') + 8
  const ry = ny + Math.max(70, Math.round((c.bottom - ny - rblock) / 2))
  label(c, s.right.heading, nx + 80, ry, iw, 44, gold(c, navy), { size: 26 })
  shape(c, fg, nx + 82, ry + 62, 90, 6, { decorative: true })
  words(c, s.right.bullets, nx + 80, ry + 100, iw, c.bottom - (ry + 100), fg, { size: f, list: 'bullet', animate: true })
}

/**
 * Where the brand stands: the heading at the top left; the four lists in a checkerboard of navy and pale cells that runs off the right and the foot of the slide, each cell
 * with its name over a mustard bar.
 */
function swotHgd(c: Ctx, s: C<'swot'>) {
  const navy = NAVY(c)
  const x0 = Math.round(c.W * 0.35), cw = (c.W - x0) / 2, ch = c.H / 2
  const hw = x0 - c.M - 50
  mark(c)
  // the heading and its bar sit in the middle of the left column (the cells fill the other side)
  const probe = c.els.length
  const hh = head(c, s.title, c.M, c.M, hw, Math.round(c.H * 0.6), { max: 88 })
  const hy = Math.round((c.H - (hh + 30 + 12)) / 2) - 20
  for (const e of c.els.slice(probe)) e.y += hy - c.M
  bar(c, c.M + 4, hy + hh + 30)
  const L = s.labels ?? { strengths: 'Strengths', weaknesses: 'Weaknesses', opportunities: 'Opportunities', threats: 'Threats' }
  const cells: [string, string[]][] = [[L.strengths, s.strengths], [L.weaknesses, s.weaknesses], [L.opportunities, s.opportunities], [L.threats, s.threats]]
  const pad = 54, tw = cw - 2 * pad, top = 48
  const f = pick([22, 20, 18, 17, 16], (z) => cells.every(([, items]) => need(c, 'body', items, tw, z, 'bullet') <= ch - pad - top - 80 - 20))
  cells.forEach(([name, items], i) => {
    const col = i % 2, row = Math.floor(i / 2)
    const x = Math.round(x0 + col * cw), y = Math.round(row * ch)
    const dark = (col + row) % 2 === 0
    const fill = dark ? navy : pale(c, 0.9)
    // cells overlap by a pixel so no seam shows between them
    ground(c, fill, x, y, Math.round(cw) + 1, Math.round(ch) + 1)
    const fg = on(c, fill)
    const ly = y + top + (row === 0 ? 20 : 0)
    label(c, name, x + pad, ly, tw, 44, dark ? gold(c, fill) : INK(c), { size: 24 })
    shape(c, dark ? YEL(c) : navy, x + pad + 2, ly + 58, 70, 8, { decorative: true })
    words(c, items, x + pad, ly + 92, tw, y + ch - pad - (ly + 92) + 20, dark ? fg : INK2(c), { size: f, list: 'bullet', animate: true })
  })
}

/**
 * The architecture: the heading at the top left; a navy block runs off the top right with the intro in it; the ideas stand as pale cards across the foot, each under a mustard
 * bar, and their upper edge lies over the block's lower edge.
 */
function pillarsHgd(c: Ctx, s: C<'pillars'>) {
  const navy = NAVY(c), fg = on(c, navy)
  const n = s.pillars.length
  const hw = Math.round(c.W * 0.42) - c.M
  mark(c)
  const hh = head(c, s.title, c.M, c.M, hw, 270, { max: 80 })
  const ct = Math.max(Math.round(c.H * 0.5), c.M + hh + 60)
  const lap = 74
  const px = Math.round(c.W * 0.5), pyb = ct + lap
  ground(c, navy, px, 0, c.W - px, pyb)
  ground(c, YEL(c), px - 18, 0, 18, Math.round(pyb * 0.7))
  if (s.intro) {
    const iw = c.W - c.M - (px + 70), room = ct - 48 - 30
    const f = pick([30, 28, 26, 24, 22, 20, 18, 17], (z) => boldNeed(c, s.intro!, iw, z) <= room)
    words(c, s.intro, px + 70, 48, iw, Math.min(room, boldNeed(c, s.intro, iw, f) + 8), fg, { size: f, weight: 700, animate: true })
  }
  const gap = 28, cw = (inner(c) - gap * (n - 1)) / n, pad = 34, tabH = 14
  const room = c.bottom - ct
  const at = ([hf, df]: [number, number]) => Math.max(...s.pillars.map((p) => boldNeed(c, p.heading, cw - 2 * pad, hf) + 4 + 16 + need(c, 'body', p.detail, cw - 2 * pad, df) + 2 * pad + tabH + 8))
  const f = pick<[number, number]>([[30, 26], [28, 24], [26, 22], [24, 21], [22, 20], [20, 19], [19, 18], [18, 17]], (z) => at(z) <= room)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    const fill = c.bodyBg
    shape(c, pale(c, 0.94), x, ct, cw, room, { animate: 'card' })
    shape(c, i === n - 1 && n > 2 ? YEL(c) : navy, x, ct, cw, tabH, { decorative: true })
    const w = cw - 2 * pad
    const lh = boldNeed(c, p.heading, w, f[0]) + 4
    const ty = ct + tabH + pad
    label(c, p.heading, x + pad, ty, w, lh, INK(c), { size: f[0] })
    words(c, p.detail, x + pad, ty + lh + 16, w, ct + room - pad + 8 - (ty + lh + 16), INK2(c), { size: f[1] })
    void fill
  })
}

/** the chart's colours: the navy, the mustard, a near-black, then paler steps of the navy */
const brandColours = (c: Ctx, n: number) => [NAVY(c), YEL(c), mix(NAVY(c), '#000000', 0.75), mix(NAVY(c), c.bodyBg, 0.5), mix(YEL(c), c.bodyBg, 0.45), mix(NAVY(c), c.bodyBg, 0.25)].slice(0, Math.max(1, n)).concat(Array.from({ length: Math.max(0, n - 6) }, (_, i) => mix(NAVY(c), c.bodyBg, 0.2 + (i % 5) * 0.14)))
/**
 * A chart: the heading and the takeaway (a bold lead) on white at the left; the chart at the right; a navy strip runs across the foot with the latest figure large in mustard
 * and what it counts beside it.
 */
function chartHgd(c: Ctx, s: C<'chart'>) {
  const navy = NAVY(c), fg = on(c, navy)
  const sh = Math.round(c.H * 0.15)
  const stripY = c.H - sh
  mark(c)
  const lw = Math.round(c.W * 0.3)
  const hh = head(c, s.title, c.M, c.M, lw, Math.round(c.H * 0.4), { max: 68 })
  bar(c, c.M + 4, c.M + hh + 28, 100)
  const ty = c.M + hh + 28 + 12 + 30, room = stripY - 40 - ty
  const f = pick([26, 24, 22, 20, 18, 17, 16], (z) => boldNeed(c, s.takeaway, lw, z) <= room)
  words(c, s.takeaway, c.M, ty, lw, Math.min(room, boldNeed(c, s.takeaway, lw, f) + 8), INK(c), { size: f, weight: 700, animate: true })
  const pie = s.chartType === 'pie' || s.chartType === 'doughnut'
  const nCol = pie ? s.labels.length : s.series.length
  const cx = c.M + lw + 80, cy = c.M + 16
  chartEl(c, s, cx, cy, c.W - c.M - cx, stripY - 36 - cy, { colors: brandColours(c, nCol), legend: pie ? 'right' : nCol > 1 ? 'bottom' : 'none' })
  ground(c, navy, 0, stripY, c.W, sh)
  ground(c, YEL(c), 0, stripY, Math.round(c.W * 0.04), 10)
  const v = s.series[0]?.values ?? []
  const idx = pie ? (v.length ? v.indexOf(Math.max(...v)) : -1) : v.length - 1
  if (idx >= 0 && v[idx] !== undefined && s.chartType !== 'scatter') {
    const fig = withUnit(fmt(v[idx]!), s.unit)
    const fw = Math.min(Math.round(c.W * 0.34), Math.round(fig.length * 66) + 30)
    text(c, 'metric', [para(fig)], c.M, stripY + 12, fw, sh - 24, 96, { color: gold(c, navy), valign: 'middle', min: 48, weight: 800, lineHeight: 1 })
    const lab = `${s.series[0]?.name ?? ''}${s.labels[idx] ? ` · ${s.labels[idx]}` : ''}`.replace(/^ · /, '')
    const lx = c.M + fw + 40
    label(c, lab, lx, stripY + 12, c.W - c.M - lx, sh - 24, fg, { size: 22, valign: 'middle' })
  }
}

/**
 * One number: the photograph runs down the right of the slide; a navy block lies half on it and half on the white with the figure large in mustard over what it counts;
 * the heading and the context stand on the white at the left, each context line led by a mustard square.
 */
function bigNumberHgd(c: Ctx, s: C<'big-number'>) {
  const navy = NAVY(c), fg = on(c, navy)
  const px = Math.round(c.W * 0.64)
  if (c.photo) photo(c, c.photo, px, 0, c.W - px, c.H, { focus: { x: 0.5, y: 0.5 } })
  else { ground(c, pale(c, 0.85), px, 0, c.W - px, c.H); ground(c, YEL(c), px, 0, Math.round(c.W * 0.03), c.H) }
  mark(c)
  const bx = Math.round(c.W * 0.4), bw = Math.round(c.W * 0.4), by = Math.round(c.H * 0.3), bh = Math.round(c.H * 0.52)
  ground(c, YEL(c), bx - 40, by + bh - 110, 40, 150)
  block(c, navy, bx, by, bw, bh)
  const lw = bx - c.M - 70
  let y = c.M
  if (s.title) { const hh = head(c, s.title, c.M, y, lw, Math.round(c.H * 0.4), { max: 76 }); bar(c, c.M + 4, y + hh + 26, 100); y += hh + 26 + 12 + 36 }
  const n = s.context.length
  if (n) {
    const room = c.bottom - y
    const f = pick([24, 22, 20, 18, 17, 16], (z) => s.context.reduce((a, t) => a + need(c, 'body', t, lw - 50, z) + 26, 0) <= room)
    let cy = y
    s.context.forEach((t, i) => {
      const th = need(c, 'body', t, lw - 50, f) + 6
      shape(c, i % 2 ? navy : YEL(c), c.M, cy + 10, 20, 20, { decorative: true })
      words(c, t, c.M + 50, cy, lw - 50, th, INK2(c), { size: f, animate: true })
      cy += th + 26
    })
  }
  const pad = 56, iw = bw - 2 * pad
  const lf = pick([26, 24, 22, 20, 18], (z) => boldNeed(c, s.label, iw, z) + 6 <= 170)
  const lh = Math.min(170, boldNeed(c, s.label, iw, lf) + 6)
  const vh = Math.min(230, bh - 2 * pad - lh - 20)
  const vy = by + Math.round((bh - (vh + 20 + lh)) / 2)
  const vf = pick([200, 180, 160, 140, 120, 100, 84, 72], (z) => textNeed(c, 'metric', [para(s.value)], iw, z) <= z * 1.3 * 1.02 && z * 1.0 <= vh)
  text(c, 'metric', [para(s.value)], bx + pad - 4, vy, iw + 8, vh, vf, { color: gold(c, navy), valign: 'bottom', min: 60, weight: 800, lineHeight: 0.95 })
  label(c, s.label, bx + pad, vy + vh + 20, iw, lh, fg, { size: lf })
}

/**
 * The steps in order: the heading at the top left; navy blocks stand side by side from the foot of the slide and rise from left to right, each with its number in mustard,
 * its name in bold and its words; the last block is mustard.
 */
function processHgd(c: Ctx, s: C<'process'>) {
  const navy = NAVY(c)
  const n = s.steps.length
  mark(c)
  const hh = head(c, s.title, c.M, c.M, Math.round(c.W * 0.6), 250, { max: 80 })
  const top = c.M + hh + 60
  const hmax = c.H - top
  const gap = 10, cw = (c.W - gap * (n - 1)) / n, pad = 36
  const tw = cw - 2 * pad
  const hf = n >= 5 ? 22 : 24
  const fit = (f: number) => Math.max(...s.steps.map((st) => 24 + 80 + boldNeed(c, st.label, tw, hf) + 14 + need(c, 'body', st.detail, tw, f) + 70))
  const f = pick([22, 20, 18, 17, 16], (z) => fit(z) <= hmax)
  const hmin = Math.min(hmax, Math.max(fit(f), Math.round(hmax * 0.6)))
  const step = n > 1 ? Math.min(90, Math.floor((hmax - hmin) / (n - 1))) : 0
  s.steps.forEach((st, i) => {
    const h = hmin + i * step, y = c.H - h
    const fill = i === n - 1 && n > 2 ? YEL(c) : navy
    const x = Math.round(i * (cw + gap))
    block(c, fill, x, y, Math.min(Math.round(cw), c.W - x), h)
    const fg = on(c, fill)
    const left = i === 0 ? Math.max(pad, c.M) : pad
    const w = cw - left - pad
    text(c, 'metric', [para(n2(i))], x + left - 4, y + 30, w, 90, 72, { color: fill === navy ? gold(c, fill) : fg, valign: 'middle', min: 40, weight: 800, lineHeight: 1, animate: false })
    const ly = y + 30 + 90 + 14
    const lh = boldNeed(c, st.label, w, hf) + 4
    label(c, st.label, x + left, ly, w, lh, fg, { size: hf })
    words(c, st.detail, x + left, ly + lh + 12, w, y + h - 24 - (ly + lh + 12), quiet(c, fill), { size: f })
  })
}

/**
 * The figures: the heading at the top left with a mustard bar running down from the top right; a navy band runs across the lower slide with the figures in columns, each
 * large in mustard over its name in bold and its note, thin white rules between.
 */
function metricsHgd(c: Ctx, s: C<'metrics'>) {
  const navy = NAVY(c), fg = on(c, navy)
  const n = s.metrics.length
  const by = Math.round(c.H * 0.42)
  mark(c)
  ground(c, YEL(c), c.W - Math.round(c.W * 0.09), 0, Math.round(c.W * 0.05), by)
  const hh = head(c, s.title, c.M, c.M, Math.round(c.W * 0.62), by - c.M - 70, { max: 84 })
  void hh
  ground(c, navy, 0, by, c.W, c.H - by)
  const gap = 30, cw = (inner(c) - gap * (n - 1)) / n, pad = 8
  const vf = pick([128, 112, 100, 88, 76, 64], (z) => s.metrics.every((m) => textNeed(c, 'metric', [para(m.value)], cw - pad, z) <= z * 1.3 * 1.02))
  const room = c.H - by - 70 - c.M
  const f = pick<[number, number]>([[30, 26], [28, 24], [26, 22], [24, 21], [22, 20], [20, 19], [18, 17]], (z) => Math.max(...s.metrics.map((m) => vf + 16 + boldNeed(c, m.label, cw - pad, z[0]) + 4 + (m.detail ? 10 + need(c, 'body', m.detail, cw - pad, z[1]) : 0))) <= room)
  const blockH = Math.max(...s.metrics.map((m) => vf + 16 + boldNeed(c, m.label, cw - pad, f[0]) + 4 + (m.detail ? 10 + need(c, 'body', m.detail, cw - pad, f[1]) : 0)))
  const top = by + Math.round((c.H - by - blockH) / 2) - 10
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + gap)
    if (i) shape(c, quiet(c, navy), x - gap / 2, top + 10, 2, blockH - 10, { decorative: true, opacity: 0.5 })
    text(c, 'metric', [para(m.value)], x - 2, top, cw, vf + 16, vf, { color: gold(c, navy), valign: 'middle', min: 44, weight: 800, lineHeight: 1 })
    const lh = boldNeed(c, m.label, cw - pad, f[0]) + 4
    label(c, m.label, x, top + vf + 16, cw - pad, lh, fg, { size: f[0] })
    if (m.detail) words(c, m.detail, x, top + vf + 16 + lh + 10, cw - pad, c.H - c.M - (top + vf + 16 + lh + 10), quiet(c, navy), { size: f[1] })
  })
}

/** a table with its own text size and column shares */
function tableFit(c: Ctx, s: C<'table'>, room: number, width: number, max = 52) {
  const shares = s.header.map((_, i) => Math.pow(Math.min(40, Math.max(11, ...[s.header, ...s.rows].map((r) => (r[i] ?? '').length))), 0.85))
  const t = fitTable(c, s.header, s.rows, width, room, { max, min: 24, weights: shares })
  return { h: t.h, fontSize: t.f, columnWidths: t.shares }
}
/**
 * The table: the heading at the top left; a navy block hangs from the top right with a mustard square on its corner; the table runs the width of the slide under them, its header
 * row mustard with bold navy words, its rows white between thin navy lines, every cell centred.
 */
function tableHgd(c: Ctx, s: C<'table'>) {
  const navy = NAVY(c)
  mark(c)
  const hw = Math.round(c.W * 0.64)
  const hh = head(c, s.title, c.M, c.M, hw, 250, { max: 80 })
  const y0 = c.M + hh + 56
  const f = tableFit(c, s, c.bottom - y0, inner(c))
  // the table sits in the middle of the room under the heading
  const y = y0 + Math.max(0, Math.round((c.bottom - y0 - f.h) / 2) - 10)
  const bx = Math.round(c.W * 0.78), bh = Math.max(y0 - 30, 190)
  ground(c, navy, bx, 0, c.W - bx, bh)
  ground(c, YEL(c), bx - 34, bh - 34, 68, 68)
  const aligns: { row: number; column: number; h: 'center' }[] = []
  for (let r = -1; r < s.rows.length; r++) for (let col = 0; col < s.header.length; col++) aligns.push({ row: r, column: col, h: 'center' })
  const yel = YEL(c)
  c.els.push({
    type: 'table', id: c.id(), x: c.M, y, width: inner(c), height: f.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows,
    fontSize: f.fontSize, columnWidths: f.columnWidths, headerFill: yel, headerColor: on(c, yel), rowFill: c.bodyBg, altRowFill: c.bodyBg, textColor: INK(c), borderColor: mix(navy, c.bodyBg, 0.55),
    highlights: maxCells(s, pale(c, 0.86)), aligns: aligns.length <= 200 ? aligns : undefined, animation: { type: 'fade-up', delay: 150, duration: 600 },
  } as never)
}

/**
 * The plan in time: the heading at the top left; a navy strip runs across the whole slide with each step's name in it in bold white, a mustard tab on the strip over every
 * step; the step's words stand on the white under the strip.
 */
function timelineHgd(c: Ctx, s: C<'timeline'>) {
  const navy = NAVY(c), fg = on(c, navy)
  const n = s.steps.length
  mark(c)
  const hh = head(c, s.title, c.M, c.M, Math.round(c.W * 0.7), 250, { max: 80 })
  const gap = n >= 6 ? 26 : 36, cw = (inner(c) - gap * (n - 1)) / n
  const hf = n >= 6 ? 24 : 30
  const lhs = Math.max(...s.steps.map((st) => boldNeed(c, st.label, cw - 8, hf) + 4))
  const sh = Math.max(130, lhs + 76)
  const room = c.bottom - (c.M + hh + 60 + sh + 40)
  const dAt = (f: number) => Math.max(...s.steps.map((st) => need(c, 'body', st.detail, cw, f))) + 6
  const f = pick([36, 34, 32, 30, 28, 26, 24, 22, 20, 18, 17, 16], (z) => dAt(z) <= room * 0.9)
  const blockH = sh + 40 + dAt(f)
  const y0 = c.M + hh + 60 + Math.max(0, Math.round((c.bottom - (c.M + hh + 60) - blockH) * 0.5))
  ground(c, navy, 0, y0, c.W, sh)
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gap)
    ground(c, YEL(c), x, y0 - 14, cw, 14)
    label(c, st.label, x + 2, y0, cw - 4, sh, fg, { size: hf, valign: 'middle' })
    if (i) shape(c, quiet(c, navy), x - gap / 2, y0 + 22, 2, sh - 44, { decorative: true, opacity: 0.45 })
    words(c, st.detail, x, y0 + sh + 36, cw, Math.max(dAt(f), c.bottom - (y0 + sh + 36)), INK2(c), { size: f, animate: true })
  })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'hgd-contents': { draw: agendaHgd, fits: (c: Ctx) => wide(c) } },
    'split-image-text': { 'hgd-overview': { draw: splitHgd, ...WIDE } },
    chart: { 'hgd-chart': { draw: chartHgd, ...WIDE } },
    comparison: { 'hgd-vision': { draw: comparisonHgd, ...WIDE } },
    swot: { 'hgd-standing': { draw: swotHgd, ...WIDE } },
    pillars: { 'hgd-architecture': { draw: pillarsHgd, ...WIDE } },
    'big-number': { 'hgd-headline': { draw: bigNumberHgd, own: true, ...WIDE } },
    process: { 'hgd-journey': { draw: processHgd, ...WIDE } },
    metrics: { 'hgd-health': { draw: metricsHgd, ...WIDE } },
    table: { 'hgd-landscape': { draw: tableHgd, ...WIDE } },
    timeline: { 'hgd-rollout': { draw: timelineHgd, ...WIDE } },
  },
  covers: { 'hgd-cover': { draw: coverHgd, fits: wide } },
}
