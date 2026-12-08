import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { chartEl, contentImage, contrastRatio, fmt, inner, mix, pal, para, picture, shape, text, textNeed, withUnit, type Cover, type Ctx, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 7, Education (docs/TEMPLATE_REDESIGN_PLAN.md "Round 7"): the compositions of one template, none shared with any other.
 *  · CAPSTONE (light)  cps-*  a student team's final project on cream: thin, large, tightly set titles in dark brown, khaki sub-headings and small spaced capitals,
 *    open text with no boxes at all (structure comes from alignment, white space and a few thin rules), photographs full-bleed to the slide's edges as a half, a band or a strip.
 *  · the only solid shapes: the band of chevrons in fading khaki tints (the process) and the one thick line with an arrowhead (the timeline);
 *    the findings sit on cream that ends in a wide, shallow point over a white ground.
 * Colours come from the design (its primary is the khaki, its accent the dark brown ink), so every composition also reads in any other template.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
type Align = 'left' | 'center' | 'right'
const wide = (c: Ctx) => c.W >= c.H * 1.6

// ── the khaki, the ink, and the pieces every slide is built from ─────────────

/** the khaki of sub-headings, labels and lines: the design's primary, darkened towards the text colour until small words in it read on the slide */
function KH(c: Ctx): string {
  const k = pal(c)
  for (let t = 0; t <= 10; t++) { const f = mix(k.primary, k.textPrimary, t / 10); if (contrastRatio(f, c.bodyBg) >= 4.6) return f }
  return k.textPrimary
}
/** the dark brown of titles and body words (the design's accent where it is a real ink, else the text colour) */
const INK = (c: Ctx) => (contrastRatio(pal(c).accent, c.bodyBg) >= 10 ? pal(c).accent : pal(c).textPrimary)
/** a tint of the khaki: 0 = the khaki itself, towards 1 = the slide's ground; below 0 = deepened towards the ink */
const tintOf = (c: Ctx, t: number) => (t < 0 ? mix(KH(c), INK(c), -t) : mix(KH(c), c.bodyBg, t))
/** the thin rules */
const RULE = (c: Ctx) => mix(KH(c), c.bodyBg, 0.55)
/** the second ground under the cream (white on a light design) */
function second(c: Ctx): string {
  const w = contrastRatio(c.bodyBg, '#000000') > 10 ? '#FFFFFF' : pal(c).surface
  return contrastRatio(w, c.bodyBg) >= 1.06 ? w : mix(c.bodyBg, pal(c).textPrimary, 0.1)
}
/** the words on a filled shape: the ground's colour where it reads, else the ink */
const onFill = (c: Ctx, f: string) => [c.bodyBg, INK(c), pal(c).textPrimary, '#FFFFFF', '#0B0F1A'].find((x) => contrastRatio(x, f) >= 4.5) ?? INK(c)

const paras = (t: string | string[], list?: 'bullet') => (Array.isArray(t) ? t : [t]).map((x) => para(x, list))
const pick = (sizes: number[], ok: (f: number) => boolean) => sizes.find(ok) ?? sizes[sizes.length - 1]!
const BODY = [28, 26, 24, 22, 20, 18, 16]
const SMALL = BODY[BODY.length - 1]!

/** the thin title */
function title(c: Ctx, t: string, x: number, y: number, w: number, h: number, size = 68, o: { valign?: 'top' | 'middle' | 'bottom'; min?: number } = {}) {
  return text(c, 'title', [para(t)], x, y, w, h, size, { color: INK(c), min: o.min ?? 44, valign: o.valign ?? 'top', uppercase: false })
}
const titleNeed = (c: Ctx, t: string, w: number, size = 68) => textNeed(c, 'title', [para(t)], w, size) + 8
/** a khaki sub-heading (regular weight; bold where the slide's parts are named) */
function sub(c: Ctx, t: string, x: number, y: number, w: number, h: number, size = 26, o: { bold?: boolean; align?: Align; color?: string } = {}) {
  return text(c, 'heading', [para(t)], x, y, w, h, size, { color: o.color ?? KH(c), weight: o.bold ? 700 : 400, min: 22, align: o.align ?? 'left', valign: 'top', uppercase: false, tracking: 0, animate: false })
}
const subNeed = (c: Ctx, t: string, w: number, size = 26) => textNeed(c, 'heading', [para(t)], w * 0.93, size) + 6
/** body words in the ink */
function body(c: Ctx, t: string | string[], x: number, y: number, w: number, h: number, size: number, o: { list?: 'bullet'; align?: Align; valign?: 'top' | 'middle' | 'bottom'; italic?: boolean } = {}) {
  const p: Para = o.italic ? (Array.isArray(t) ? t : [t]).map((x) => ({ runs: [{ text: x, italic: true }] })) : paras(t, o.list)
  return text(c, 'body', p, x, y, w, h, size, { color: INK(c), min: 20, align: o.align ?? 'left', valign: o.valign ?? 'top', ...(o.list ? { byParagraph: true } : {}) })
}
const bodyNeed = (c: Ctx, t: string | string[], w: number, size: number, list?: 'bullet') => textNeed(c, 'body', paras(t, list), w, size) + 6
/** small bold khaki capitals, widely spaced (the running labels) */
function caps(c: Ctx, t: string, x: number, y: number, w: number, h: number, align: Align = 'left') {
  return text(c, 'caption', [para(t)], x, y, w, h, 16, { color: KH(c), uppercase: true, tracking: 3, weight: 700, min: 16, align, valign: 'top', animate: false })
}
const capsNeed = (c: Ctx, t: string, w: number) => textNeed(c, 'caption', [para(t.toUpperCase())], w * 0.8, 16) + 6
/** a thin rule */
const rule = (c: Ctx, x: number, y: number, w: number, h = 2) => shape(c, RULE(c), x, y, w, h, { decorative: true })

const labelY = (c: Ctx) => Math.round(c.M * 0.6)
const topY = (c: Ctx) => Math.round(c.M * 1.12)
/** the head of a slide: an optional running label in small capitals, the thin title under it; returns where the title ends */
function head(c: Ctx, t: string, o: { label?: string | undefined; x?: number; w?: number; max?: number } = {}) {
  const x = o.x ?? c.M, w = o.w ?? Math.round(c.W * 0.64)
  if (o.label && o.label.length <= 64 && capsNeed(c, o.label, w) <= 36) caps(c, o.label, x, labelY(c), w, 36)
  const th = headH(c, t, w, o.max)
  title(c, t, x, topY(c), w, th)
  return topY(c) + th
}
const headH = (c: Ctx, t: string, w: number, max = 170) => Math.min(max, titleNeed(c, t, w))
const headW = (c: Ctx) => Math.round(c.W * 0.64)

/** a subtitle's parts: "Course · Team · names" */
const partsOf = (sub: string | undefined) => (sub ?? '').split(/\s+[·|•]\s+/).map((t) => t.trim()).filter(Boolean)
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

/**
 * The band of chevrons in fading tints, edge to edge: the first deepest, the last palest. `cuts` are where one segment ends and the next begins.
 * Returns each segment's fill (the words on it are chosen against it).
 */
function chevronBand(c: Ctx, y: number, h: number, cuts: number[], animate: false | 'card' = 'card') {
  const n = cuts.length + 1
  const notch = Math.round(h * 0.3)
  const stops = n <= 3 ? [0, 0.4, 0.7] : n === 4 ? [-0.35, 0, 0.4, 0.7] : [-0.35, 0, 0.4, 0.55, 0.7, 0.8]
  const fills: string[] = []
  for (let i = 0; i < n; i++) {
    const x0 = i === 0 ? 0 : cuts[i - 1]!, x1 = i === n - 1 ? c.W : cuts[i]! + notch
    const w = x1 - x0, a = notch / w
    const pts: [number, number][] = [[0, 0], ...(i === n - 1 ? [[1, 0], [1, 1]] : [[1 - a, 0], [1, 0.5], [1 - a, 1]]) as [number, number][], [0, 1], ...(i === 0 ? [] : [[a, 0.5]]) as [number, number][]]
    const f = tintOf(c, stops[Math.min(i, stops.length - 1)]!)
    fills.push(f)
    shape(c, f, x0, y, w, h, { shape: 'polygon', points: pts, animate, ...(animate ? {} : { decorative: true }) })
  }
  return { fills, notch }
}

// ═══════════════════════════ COVERS ═══════════════════════════

/** the giant thin title: two balanced lines when it is short, never larger than its longest word allows */
function giant(c: Ctx, t: string, x: number, y: number, w: number, h: number, max: number, valign: 'top' | 'middle' | 'bottom') {
  const s = t.trim()
  const words = s.split(/\s+/)
  const two = words.length >= 2 && words.length <= 5 && s.length <= 34 ? twoLines(s) : undefined
  const longest = Math.max(4, ...(two ?? words).map((x) => [...x].length))
  const size = Math.max(64, Math.min(max, Math.floor(w / (0.6 * longest))))
  const el = text(c, 'title', two ? [para(two[0]), para(two[1])] : [para(s)], x, y, w, h, size, { color: INK(c), lineHeight: 1.02, tracking: -4, min: 56, valign, uppercase: false })
  el.paraGap = 0
  return el
}
/** the label and the lines under it at the lower right (the team and its people; the contact); returns the block's height */
function corner(c: Ctx, label: string | undefined, lines: string[]) {
  const w = Math.round(c.W * 0.36), x = c.W - c.M - w
  const lh = lines.length ? Math.min(Math.round(c.H * 0.3), textNeed(c, 'body', lines.map((t) => para(t)), w, 22) + 8) : 0
  const ch = label ? Math.min(80, capsNeed(c, label, w)) : 0
  const h = lh + ch + (lh && ch ? 14 : 0)
  const y = c.H - c.M - h
  if (label) caps(c, label, x, y, w, ch, 'right')
  if (lines.length) text(c, 'body', lines.map((t) => para(t)), x, y + (ch ? ch + 14 : 0), w, lh, 22, { color: INK(c), align: 'right', min: 20, animate: 'body' })
  return h
}

/** The cover: cream and type only. A running label at the top left, the title giant and thin in two lines at the left, the team in khaki capitals with its people under it at the lower right. */
function coverTitle(c: Ctx, s: Cover) {
  const parts = partsOf(s.subtitle)
  const many = parts.length >= 3
  if (many) caps(c, parts[0]!, c.M, labelY(c), Math.round(c.W * 0.6), Math.min(80, capsNeed(c, parts[0]!, c.W * 0.6)))
  const bh = corner(c, many ? parts[1] : undefined, many ? parts.slice(2) : parts)
  const ty = Math.round(c.H * 0.17), tb = c.H - c.M - (bh ? bh + 44 : 0)
  giant(c, s.title, c.M - 6, ty, Math.round(c.W * 0.82), tb - ty, 240, 'middle')
}

/** The section: the title large and thin on cream, what the part covers in khaki beside it; the picture as a strip along the whole foot of the slide (without one: the chevron band). */
function coverSection(c: Ctx, s: Cover) {
  const sy = Math.round(c.H * (c.photo ? 0.66 : 0.8))
  if (c.photo) picture(c, c.photo, 0, sy, c.W, c.H - sy)
  else chevronBand(c, sy, Math.round(c.H * 0.1), [0.25, 0.5, 0.75].map((f) => Math.round(c.W * f)), false)
  const bot = sy - Math.round(c.M * 0.75)
  const rx = Math.round(c.W * 0.68), rw = c.W - c.M - rx
  const tw = s.subtitle ? rx - 90 - c.M : Math.round(c.W * 0.8)
  giant(c, s.title, c.M - 4, c.M, tw, bot - c.M, 140, 'bottom')
  if (s.subtitle) {
    const sh = Math.min(bot - c.M, subNeed(c, s.subtitle, rw, 26))
    rule(c, rx, bot - sh - 24, 80, 3)
    sub(c, s.subtitle, rx, bot - sh - 4, rw, sh, 26)
  }
}

/** The closing: the cover again with a short giant title; the first part of the contact in khaki capitals at the lower right, the rest under it. */
function coverClosing(c: Ctx, s: Cover) {
  const parts = partsOf(s.subtitle)
  const many = parts.length >= 2
  const bh = corner(c, many ? parts[0] : undefined, many ? parts.slice(1) : parts)
  const ty = Math.round(c.H * 0.17), tb = c.H - c.M - (bh ? bh + 44 : 0)
  giant(c, s.title, c.M - 6, ty, Math.round(c.W * 0.82), tb - ty, 250, 'middle')
}

function coverCps(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** Two open columns low on the slide, a lot of air above them: each side's name thin and large over a thin rule, its points under it. */
function columnsGeo(c: Ctx, s: C<'comparison'>) {
  const gap = 150, cw = (inner(c) - gap) / 2
  const th = headH(c, s.title, headW(c))
  const y0 = topY(c) + th + 50
  const hh = (sd: C<'comparison'>['left']) => Math.min(150, titleNeed(c, sd.heading, cw, 60))
  const list = (sd: C<'comparison'>['left']) => (sd.bullets.length > 1 ? 'bullet' as const : undefined)
  const side = (sd: C<'comparison'>['left'], f: number) => hh(sd) + 44 + bodyNeed(c, sd.bullets, cw, f, list(sd))
  const fitsAt = (f: number) => Math.max(side(s.left, f), side(s.right, f)) <= c.bottom - y0
  return { gap, cw, y0, hh, list, side, size: pick(BODY, fitsAt), ok: fitsAt(SMALL) && titleNeed(c, s.left.heading, cw, 36) <= 150 && titleNeed(c, s.right.heading, cw, 36) <= 150 }
}
function comparisonCps(c: Ctx, s: C<'comparison'>) {
  const g = columnsGeo(c, s)
  head(c, s.title)
  const tallest = Math.max(g.side(s.left, g.size), g.side(s.right, g.size))
  const y = g.y0 + Math.round((c.bottom - g.y0 - tallest) * 0.8)
  const hh = Math.max(g.hh(s.left), g.hh(s.right))
  ;[s.left, s.right].forEach((sd, i) => {
    const x = c.M + i * (g.cw + g.gap)
    title(c, sd.heading, x, y, g.cw, hh, 60, { valign: 'bottom', min: 36 })
    shape(c, KH(c), x, y + hh + 18, g.cw, 2, { animate: 'accent' })
    body(c, sd.bullets, x, y + hh + 44, g.cw, c.bottom - (y + hh + 44), g.size, { ...(g.list(sd) ? { list: 'bullet' as const } : {}) })
  })
}
const comparisonFits = (c: Ctx, s: C<'comparison'>) => wide(c) && columnsGeo(c, s).ok

/** a point that names itself ("Main goal: …") is drawn as a khaki sub-heading over its words */
function blocksOf(bullets: string[]): { head?: string; body: string[]; list?: boolean }[] {
  const named = bullets.map((b) => /^([^:.!?]{2,30}):\s+(\S.*)$/.exec(b)).map((m) => (m && m[1]!.trim().split(/\s+/).length <= 4 ? { head: m[1]!.trim(), body: [m[2]!] } : undefined))
  if (named.filter(Boolean).length >= 2) return bullets.map((b, i) => named[i] ?? { body: [b] })
  if (bullets.length <= 2) return bullets.map((b) => ({ body: [b] }))
  return [{ body: [bullets[0]!] }, { body: bullets.slice(1), list: true }]
}
/**
 * The picture as one full half of the slide, edge to edge; the title and the words on cream in the other half. Three or more points: the first is the lead paragraph, the rest a list,
 * picture on the right. One or two: paragraphs, picture on the left. Points that name themselves get khaki sub-headings.
 */
function halfGeo(c: Ctx, s: C<'split-image-text'>) {
  const flip = s.bullets.length <= 2
  const half = Math.round(c.W / 2)
  const tx = flip ? half + 100 : c.M, tw = half - 100 - c.M
  const blocks = blocksOf(s.bullets)
  const th = headH(c, s.title, tw, 250)
  const blockH = (b: (typeof blocks)[number], f: number) => (b.head ? subNeed(c, b.head, tw) + 8 : 0) + bodyNeed(c, b.body, tw, f, b.list ? 'bullet' : undefined)
  const total = (f: number) => blocks.reduce((a, b) => a + blockH(b, f), 0) + 36 * (blocks.length - 1)
  const room = c.bottom - (topY(c) + th + 56)
  return { flip, half, tx, tw, blocks, th, blockH, total, room, size: pick(BODY, (f) => total(f) <= room), ok: total(SMALL) <= room && titleNeed(c, s.title, tw, 44) <= 250 }
}
function splitCps(c: Ctx, s: C<'split-image-text'>) {
  const g = halfGeo(c, s)
  contentImage(c, s, g.flip ? 0 : g.half, 0, g.half, c.H)
  title(c, s.title, g.tx, topY(c), g.tw, g.th)
  let y = topY(c) + g.th + 56 + Math.round((g.room - g.total(g.size)) * 0.3)
  for (const b of g.blocks) {
    if (b.head) { const hh = subNeed(c, b.head, g.tw); sub(c, b.head, g.tx, y, g.tw, hh); y += hh + 8 }
    const bh = bodyNeed(c, b.body, g.tw, g.size, b.list ? 'bullet' : undefined)
    body(c, b.body, g.tx, y, g.tw, bh, g.size, { ...(b.list ? { list: 'bullet' as const } : {}) })
    y += bh + 36
  }
}
const splitFits = (c: Ctx, s: C<'split-image-text'>) => wide(c) && halfGeo(c, s).ok

/** The process: a band of chevrons in fading khaki tints from edge to edge with the steps' names in it; a thin arrow drops from each to its words below. */
function bandGeo(c: Ctx, s: C<'process'>) {
  const n = s.steps.length
  const bandH = 150, notch = Math.round(bandH * 0.3)
  const cuts = Array.from({ length: n - 1 }, (_, i) => Math.round(c.M + ((i + 1) * inner(c)) / n))
  const x = (i: number) => (i === 0 ? c.M : cuts[i - 1]! + notch + 22)
  const w = (i: number) => (i === n - 1 ? c.W - c.M : cuts[i]! - 12) - x(i)
  const th = headH(c, s.title, headW(c))
  const y0 = topY(c) + th + 56
  const drop = 92
  const room = c.bottom - y0 - bandH - drop
  const fitsAt = (f: number) => s.steps.every((st, i) => bodyNeed(c, st.detail, w(i), f) <= room)
  const labelOk = s.steps.every((st, i) => textNeed(c, 'heading', [para(st.label)], w(i) * 0.93, 22) <= bandH - 24)
  return { n, bandH, cuts, x, w, y0, drop, room, size: pick(BODY, fitsAt), ok: fitsAt(SMALL) && labelOk }
}
function processCps(c: Ctx, s: C<'process'>) {
  const g = bandGeo(c, s)
  head(c, s.title)
  const tallest = Math.max(...s.steps.map((st, i) => bodyNeed(c, st.detail, g.w(i), g.size)))
  const by = g.y0 + Math.round((g.room - tallest) * 0.4)
  const { fills } = chevronBand(c, by, g.bandH, g.cuts)
  s.steps.forEach((st, i) => {
    const x = g.x(i), w = g.w(i)
    text(c, 'heading', [para(st.label)], x, by + 12, w, g.bandH - 24, 28, { color: onFill(c, fills[i]!), min: 26, valign: 'middle', uppercase: false, tracking: 0, weight: 600, animate: false })
    shape(c, KH(c), x + 6, by + g.bandH + 14, 2, 44, { decorative: true })
    shape(c, KH(c), x, by + g.bandH + 56, 14, 12, { shape: 'triangle', rotation: 180, decorative: true })
    body(c, st.detail, x, by + g.bandH + g.drop, w, c.bottom - (by + g.bandH + g.drop), g.size)
  })
}
const processFits = (c: Ctx, s: C<'process'>) => wide(c) && bandGeo(c, s).ok

/** The timeline: one thick khaki line with an arrowhead across the slide; the milestones hang from it in turn above and below, each on a thin tick with a ring where it meets the line. */
function lineGeo(c: Ctx, s: C<'timeline'>) {
  const n = s.steps.length
  const x0 = c.M, x1 = c.W - c.M
  const wLast = n >= 5 ? 400 : 500
  const step = (x1 - x0 - 34 - wLast) / (n - 1)
  const x = (i: number) => Math.round(x0 + i * step)
  const tw = (i: number) => (i === n - 1 ? wLast : Math.min(560, Math.round(2 * step - 70), x1 - x(i) - 34))
  const label = `${s.steps[0]!.label} — ${s.steps[n - 1]!.label}`
  const th = headH(c, s.title, headW(c))
  const y0 = topY(c) + th + 30
  const half = (c.bottom - y0) / 2 - 36
  const block = (i: number, f: number) => subNeed(c, s.steps[i]!.label, tw(i)) + 6 + bodyNeed(c, s.steps[i]!.detail, tw(i), f)
  const fitsAt = (f: number) => s.steps.every((_, i) => block(i, f) <= half)
  return { n, x0, x1, x, tw, label, y0, half, block, size: pick(BODY, fitsAt), ok: fitsAt(SMALL) }
}
function timelineCps(c: Ctx, s: C<'timeline'>) {
  const g = lineGeo(c, s)
  head(c, s.title, { label: g.label })
  const up = Math.max(0, ...s.steps.map((_, i) => (i % 2 === 0 ? g.block(i, g.size) : 0)))
  const down = Math.max(0, ...s.steps.map((_, i) => (i % 2 === 1 ? g.block(i, g.size) : 0)))
  // the line sits so that what hangs above and below it is centred in the room
  const ly = Math.round(g.y0 + (c.bottom - g.y0 - (up + down + 72)) / 2 + up + 36)
  shape(c, KH(c), g.x0, ly - 6, g.x1 - g.x0 - 26, 12, { animate: 'accent' })
  shape(c, KH(c), g.x1 - 40, ly - 22, 38, 44, { shape: 'triangle', rotation: 90, decorative: true })
  s.steps.forEach((st, i) => {
    const x = g.x(i), w = g.tw(i), above = i % 2 === 0
    const bh = g.block(i, g.size)
    const ty = above ? ly - 36 - bh : ly + 36
    shape(c, KH(c), x + 10, above ? ty : ly, 2, bh + 36, { decorative: true })
    shape(c, c.bodyBg, x - 2, ly - 13, 26, 26, { shape: 'ellipse', stroke: KH(c), strokeWidth: 5, decorative: true })
    const hh = subNeed(c, st.label, w)
    sub(c, st.label, x + 34, ty, w, hh)
    body(c, st.detail, x + 34, ty + hh + 6, w, bh - hh - 6, g.size)
  })
}
const timelineFits = (c: Ctx, s: C<'timeline'>) => wide(c) && lineGeo(c, s).ok

/** chart colours: the khaki, the ink, then tints of the khaki */
const chartColors = (c: Ctx, n: number) => [KH(c), INK(c), tintOf(c, 0.45), tintOf(c, -0.5), tintOf(c, 0.68), pal(c).textSecondary].slice(0, Math.max(1, n))
const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
/** the one figure a chart is read for: the highest point of the first series (the largest slice of a pie), and what it is */
function keyFigure(s: C<'chart'>): { value: string; label: string } | undefined {
  const v = (s.series[0]?.values ?? []).slice(0, s.labels.length)
  if (!v.length) return undefined
  const i = v.indexOf(Math.max(...v))
  return { value: withUnit(fmt(v[i]!), s.unit), label: s.series.length > 1 && !isPie(s) ? `${s.series[0]!.name} · ${s.labels[i]}` : (s.labels[i] ?? '') }
}
/** The chart: the title across the top; at the left the chart's key figure thin and large in khaki, what it is in small capitals, a thin rule and the takeaway; the chart open on cream at the right. */
function figureGeo(c: Ctx, s: C<'chart'>) {
  const lw = Math.round(c.W * 0.31) - c.M
  const th = headH(c, s.title, inner(c))
  const y0 = topY(c) + th + 56
  const kf = keyFigure(s)
  const kh = kf ? 150 + 10 + Math.min(110, capsNeed(c, kf.label, lw)) + 26 : 0
  const left = (f: number) => kh + 30 + bodyNeed(c, s.takeaway, lw, f)
  const fitsAt = (f: number) => left(f) <= c.bottom - y0
  return { lw, y0, kf, kh, size: pick([24, 22, 20, 18, 16], fitsAt), ok: fitsAt(16) }
}
function chartCps(c: Ctx, s: C<'chart'>) {
  const g = figureGeo(c, s)
  head(c, s.title, { w: inner(c) })
  let y = g.y0
  if (g.kf) {
    text(c, 'metric', [para(g.kf.value)], c.M - 4, y, g.lw, 150, 124, { color: KH(c), weight: c.style.headingWeight, valign: 'bottom', min: 48, lineHeight: 1 })
    caps(c, g.kf.label, c.M, y + 160, g.lw, g.kh - 186)
    y += g.kh
  }
  shape(c, KH(c), c.M, y, 80, 3, { animate: 'accent' })
  body(c, s.takeaway, c.M, y + 30, g.lw, c.bottom - (y + 30), g.size)
  const cx = Math.round(c.W * 0.37)
  const n = isPie(s) ? s.labels.length : s.series.length
  chartEl(c, s, cx, g.y0, c.W - c.M - cx, c.bottom - g.y0, { colors: chartColors(c, n), legend: isPie(s) ? 'right' : n > 1 ? 'bottom' : 'none' })
}
const chartFits = (c: Ctx, s: C<'chart'>) => wide(c) && figureGeo(c, s).ok

/** the largest text size (up to `max`) at which the table's rows, wrapped at their column share, fit the room; short columns take less width */
function tableFit(c: Ctx, s: C<'table'>, room: number, width: number, max = 44) {
  // this design's own column proportions; the size, the widths that hold every word and the real height come from the shared measure (layout/table-fit.ts)
  const shares = s.header.map((_, i) => Math.pow(Math.min(40, Math.max(8, ...[s.header, ...s.rows].map((r) => (r[i] ?? '').length))), 0.8))
  const t = fitTable(c, s.header, s.rows, width, room, { max: max, min: 22, weights: shares })
  return { h: t.h, fontSize: t.f, columnWidths: t.shares }
}
const NUMERIC = /^[-+−–~≈]?\s?[€$£₹]?\s?\d[\d.,:]*\s?[%a-zA-Z€$£₹°]{0,5}$/
/** The table: the title, a khaki line, and the table open on cream: no fills, khaki column names, thin khaki rules, figures set to the right. */
function tableCps(c: Ctx, s: C<'table'>) {
  const y = head(c, s.title, { w: inner(c) }) + 44
  shape(c, KH(c), c.M, y, inner(c), 4, { animate: 'accent' })
  const room = c.bottom - (y + 14)
  const f = tableFit(c, s, room, inner(c))
  const numeric = s.header.map((_, col) => col > 0 && s.rows.every((r) => NUMERIC.test((r[col] ?? '').trim())))
  const aligns: { row: number; column: number; h: 'left' | 'right' }[] = []
  for (let row = -1; row < s.rows.length; row++) for (let col = 0; col < s.header.length; col++) aligns.push({ row, column: col, h: numeric[col] ? 'right' : 'left' })
  c.els.push({
    type: 'table', id: c.id(), x: c.M, y: y + 14, width: inner(c), height: f.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: f.fontSize, columnWidths: f.columnWidths,
    headerFill: 'none', headerColor: KH(c), rowFill: 'none', altRowFill: 'none', textColor: INK(c), borderColor: mix(KH(c), c.bodyBg, 0.72), aligns,
    animation: { type: 'fade-up', delay: 150, duration: 600 },
  } as never)
}

/** The figures: a row of open columns between two thin rules, hairlines between them; each figure thin and large in the ink, its name in khaki, a line about it. */
function tallyGeo(c: Ctx, s: C<'metrics'>) {
  const n = s.metrics.length, gap = 80
  const cw = (inner(c) - gap * (n - 1)) / n
  const vh = n >= 4 ? 130 : 190, vs = n >= 4 ? 104 : 160
  const th = headH(c, s.title, headW(c))
  const y0 = topY(c) + th + 50
  const room = c.bottom - y0 - 2 * 44
  const col = (m: C<'metrics'>['metrics'][number], f: number) => vh + 22 + subNeed(c, m.label, cw) + (m.detail ? 8 + bodyNeed(c, m.detail, cw, f) : 0)
  const fitsAt = (f: number) => s.metrics.every((m) => col(m, f) <= room)
  return { n, gap, cw, vh, vs, y0, room, col, size: pick([24, 22, 20, 18, 16], fitsAt), ok: fitsAt(16) }
}
function metricsCps(c: Ctx, s: C<'metrics'>) {
  const g = tallyGeo(c, s)
  head(c, s.title)
  const tallest = Math.max(...s.metrics.map((m) => g.col(m, g.size)))
  const top = g.y0 + 44 + Math.round((g.room - tallest) * 0.45)
  shape(c, KH(c), c.M, top - 44, inner(c), 2, { animate: 'accent' })
  rule(c, c.M, top + tallest + 42, inner(c))
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (g.cw + g.gap)
    if (i > 0) rule(c, x - g.gap / 2, top, 2, tallest)
    text(c, 'metric', [para(m.value)], x - 4, top, g.cw, g.vh, g.vs, { color: INK(c), weight: c.style.headingWeight, valign: 'bottom', min: 44, lineHeight: 1 })
    const lh = subNeed(c, m.label, g.cw)
    sub(c, m.label, x, top + g.vh + 22, g.cw, lh)
    if (m.detail) body(c, m.detail, x, top + g.vh + 22 + lh + 8, g.cw, bodyNeed(c, m.detail, g.cw, g.size), g.size)
  })
}
const metricsFits = (c: Ctx, s: C<'metrics'>) => wide(c) && tallyGeo(c, s).ok

/**
 * The findings: three or four centred columns on cream, each under a big bold khaki numeral; the cream ends in a wide, shallow point over a white ground,
 * where the slide's one-line insight stands in italics.
 */
/** an intro that names itself ("Key insight: …") gives its name as a khaki label over the sentence */
function insightOf(intro: string | undefined): { label?: string; text: string } | undefined {
  if (!intro) return undefined
  const m = /^([^:.!?]{2,28}):\s+(\S.*)$/.exec(intro)
  if (!m) return { text: intro }
  const t = m[2]!
  return { label: m[1]!.trim(), text: t.charAt(0).toUpperCase() + t.slice(1) }
}
function findingsGeo(c: Ctx, s: C<'pillars'>) {
  const n = s.pillars.length, gap = n >= 4 ? 64 : 100
  const cw = (inner(c) - gap * (n - 1)) / n
  const depth = 110
  const iw = Math.round(c.W * 0.66)
  const ins = insightOf(s.intro)
  const ih = ins ? (ins.label ? 44 : 0) + bodyNeed(c, ins.text, iw, 24) : 0
  const wh = ins ? depth + 22 + ih + 56 : depth + Math.round(c.H * 0.05)
  const yB = c.H - wh
  const th = headH(c, s.title, headW(c))
  const y0 = topY(c) + th + 36
  const room = yB - 36 - y0
  const col = (p: C<'pillars'>['pillars'][number], f: number) => 112 + 12 + subNeed(c, p.heading, cw, 26) + 8 + bodyNeed(c, p.detail, cw, f)
  const fitsAt = (f: number) => s.pillars.every((p) => col(p, f) <= room)
  return { n, gap, cw, depth, iw, ih, ins, wh, yB, y0, room, col, size: pick(BODY, fitsAt), ok: fitsAt(SMALL) && ih <= c.H * 0.2 }
}
function pillarsCps(c: Ctx, s: C<'pillars'>) {
  const g = findingsGeo(c, s)
  const white = second(c)
  shape(c, white, 0, g.yB, c.W, g.wh, { decorative: true })
  shape(c, c.bodyBg, 0, g.yB - 1, c.W, g.depth, { shape: 'polygon', points: [[0, 0], [1, 0], [0.5, 1]], decorative: true })
  head(c, s.title)
  const tallest = Math.max(...s.pillars.map((p) => g.col(p, g.size)))
  const top = g.y0 + Math.round((g.room - tallest) * 0.5)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (g.cw + g.gap)
    text(c, 'metric', [para(String(i + 1))], x, top, g.cw, 112, 96, { color: KH(c), weight: 700, align: 'center', valign: 'middle', min: 56, lineHeight: 1, animate: 'body' })
    const hh = subNeed(c, p.heading, g.cw, 26)
    sub(c, p.heading, x, top + 124, g.cw, hh, 26, { align: 'center', color: INK(c), bold: true })
    body(c, p.detail, x, top + 124 + hh + 8, g.cw, bodyNeed(c, p.detail, g.cw, g.size), g.size, { align: 'center' })
  })
  if (g.ins) {
    const ix = Math.round((c.W - g.iw) / 2)
    let iy = g.yB + g.depth + 22
    if (g.ins.label) {
      text(c, 'body', [{ runs: [{ text: g.ins.label, italic: true }] }], ix, iy, g.iw, 40, 20, { color: KH(c), align: 'center', min: 20, animate: false })
      iy += 44
    }
    body(c, g.ins.text, ix, iy, g.iw, g.yB + g.wh - 40 - iy, 24, { align: 'center', italic: true })
  }
}
const pillarsFits = (c: Ctx, s: C<'pillars'>) => wide(c) && findingsGeo(c, s).ok

/**
 * One number: the slide's picture as a band across the whole top (without one: the chevron band); under it on cream the slide's title in small capitals,
 * the figure thin and very large with what it counts in khaki, and the context as short statements in columns under thin rules.
 */
function bandNumberGeo(c: Ctx, s: C<'big-number'>) {
  const bandH = c.photo ? Math.round(c.H * 0.42) : Math.round(c.H * 0.11)
  const bandY = c.photo ? 0 : c.M
  const lw = Math.round(c.W * 0.4) - c.M
  const rx = Math.round(c.W * 0.47), rw = c.W - c.M - rx
  const n = s.context.length, gap = 56
  const cw = n ? (rw - gap * (n - 1)) / n : 0
  const capH = s.title ? Math.min(70, capsNeed(c, s.title, inner(c))) + 20 : 0
  const y0 = bandY + bandH + 56
  const vh = 190
  const labH = subNeed(c, s.label, lw)
  const left = capH + vh + 14 + labH
  const right = (f: number) => (n ? capH + 30 + 26 + Math.max(...s.context.map((t) => bodyNeed(c, t, cw, f))) : 0)
  const room = c.bottom - y0
  const fitsAt = (f: number) => right(f) <= room
  return { bandH, bandY, lw, rx, rw, n, gap, cw, capH, y0, vh, labH, left, right, room, size: pick([24, 22, 20, 18, 16], fitsAt), ok: fitsAt(16) && left <= room && (!s.title || capsNeed(c, s.title, inner(c)) <= 70) }
}
function bigNumberCps(c: Ctx, s: C<'big-number'>) {
  const g = bandNumberGeo(c, s)
  if (c.photo) picture(c, c.photo, 0, 0, c.W, g.bandH)
  else chevronBand(c, g.bandY, g.bandH, [0.25, 0.5, 0.75].map((f) => Math.round(c.W * f)), false)
  const y = g.y0 + Math.round((g.room - Math.max(g.left, g.right(g.size))) * 0.4)
  if (s.title) caps(c, s.title, c.M, y, inner(c), g.capH - 20)
  text(c, 'metric', [para(s.value)], c.M - 6, y + g.capH, g.lw, g.vh, 170, { color: INK(c), weight: c.style.headingWeight, valign: 'bottom', min: 64, lineHeight: 1 })
  sub(c, s.label, c.M, y + g.capH + g.vh + 14, g.lw, g.labH)
  s.context.forEach((t, i) => {
    const x = g.rx + i * (g.cw + g.gap)
    const cy = y + g.capH + 30
    shape(c, KH(c), x, cy, g.cw, 2, { animate: 'accent' })
    body(c, t, x, cy + 26, g.cw, bodyNeed(c, t, g.cw, g.size), g.size)
  })
}
const bigNumberFits = (c: Ctx, s: C<'big-number'>) => wide(c) && bandNumberGeo(c, s).ok

/** The matrix: the title thin in a narrow column at the left; the four parts as an open two-by-two of bold khaki sub-headings and their points, a thin cross between them. */
function gridGeo(c: Ctx, s: C<'matrix'>) {
  const lw = Math.round(c.W * 0.31) - c.M
  const gx = Math.round(c.W * 0.39), gw = c.W - c.M - gx
  const gapX = 100, gapY = 80
  const cw = (gw - gapX) / 2
  const gy = topY(c) + 10, ch = (c.bottom - gy - gapY) / 2
  const list = (q: C<'matrix'>['quadrants'][number]) => (q.bullets.length > 1 ? 'bullet' as const : undefined)
  const cell = (q: C<'matrix'>['quadrants'][number], f: number) => subNeed(c, q.heading, cw, 24) + 10 + bodyNeed(c, q.bullets, cw, f, list(q))
  const fitsAt = (f: number) => s.quadrants.every((q) => cell(q, f) <= ch)
  const label = [s.yLabel, s.xLabel].filter(Boolean).join(' × ')
  return { lw, gx, gw, gapX, gapY, cw, gy, ch, list, cell, label, size: pick(BODY, fitsAt), ok: fitsAt(SMALL) && titleNeed(c, s.title, lw, 44) <= c.bottom - topY(c) }
}
function matrixCps(c: Ctx, s: C<'matrix'>) {
  const g = gridGeo(c, s)
  if (g.label && g.label.length <= 64 && capsNeed(c, g.label, g.lw) <= 70) caps(c, g.label, c.M, labelY(c), g.lw, Math.min(36, capsNeed(c, g.label, g.lw)))
  title(c, s.title, c.M, topY(c), g.lw, c.bottom - topY(c))
  rule(c, g.gx + g.cw + g.gapX / 2 - 1, g.gy, 2, c.bottom - g.gy)
  rule(c, g.gx, g.gy + g.ch + g.gapY / 2 - 1, g.gw, 2)
  s.quadrants.forEach((q, i) => {
    const x = g.gx + (i % 2) * (g.cw + g.gapX), y = g.gy + Math.floor(i / 2) * (g.ch + g.gapY)
    const hh = subNeed(c, q.heading, g.cw, 24)
    sub(c, q.heading, x, y, g.cw, hh, 24, { bold: true })
    body(c, q.bullets, x, y + hh + 10, g.cw, g.ch - hh - 10, g.size, { ...(g.list(q) ? { list: 'bullet' as const } : {}) })
  })
}
const matrixFits = (c: Ctx, s: C<'matrix'>) => wide(c) && gridGeo(c, s).ok

export const EDUCATION: R5Set = {
  variants: {
    comparison: { 'cps-columns': { draw: comparisonCps, fits: comparisonFits } },
    'split-image-text': { 'cps-half': { draw: splitCps, fits: splitFits } },
    process: { 'cps-band': { draw: processCps, fits: processFits } },
    timeline: { 'cps-line': { draw: timelineCps, fits: timelineFits } },
    chart: { 'cps-figure': { draw: chartCps, fits: chartFits } },
    table: { 'cps-ledger': { draw: tableCps, fits: wide } },
    metrics: { 'cps-tally': { draw: metricsCps, fits: metricsFits } },
    pillars: { 'cps-findings': { draw: pillarsCps, fits: pillarsFits } },
    'big-number': { 'cps-number': { draw: bigNumberCps, own: true, fits: bigNumberFits } },
    matrix: { 'cps-grid': { draw: matrixCps, fits: matrixFits } },
  },
  covers: { 'cps-cover': { draw: coverCps, fits: wide } },
}
