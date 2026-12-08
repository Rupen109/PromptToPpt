import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { estimateLines, estimateTextHeight, metricOptsFor } from '../../text-metrics'
import { scaledSize } from '../primitives'
import { chartEl, contentImage, contrastRatio, inkOn, mix, n2, pal, para, picture, shape, text, type Cover, type Ctx, type R5Set } from './kit'

/**
 * Round 7, Pitch (docs/TEMPLATE_REDESIGN_PLAN.md "Round 7"): the compositions of one template, none shared with any other.
 *  · IVORY EDGE (dark)  ivo-*  an investor business case in one ivory ink on warm charcoal. Every slide sits in the same frame: the rounded edge of an ivory page
 *    bleeding off the right, four dots at the top right and a hairline along the bottom. Giant, very heavy capital titles (two lines at the left; one centred line over
 *    a grid), rounded colour photographs, ivory bars, tables and grids with light-grey header cells over bordered dark cells; everything else flat.
 * Colours come from the design (the ink is its text colour), so every composition also reads in any other template.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
const wide = (c: Ctx) => c.W >= c.H * 1.6

// ── the frame and the pieces every slide is built from ─────────────────────────

/** the visible sliver of the ivory page at the right edge, and the radius of its corners */
const PANEL = 60, RAD = 50
/** the one ink: titles, words, rules, dots, bars and the page edge */
const ink = (c: Ctx) => pal(c).textPrimary
/** the warm light grey of the header cells */
const grey = (c: Ctx) => mix(ink(c), c.bodyBg, 0.2)
/** the right end of the content (clear of the page edge) and the width between the margins */
const X1 = (c: Ctx) => c.W - PANEL - 76
const IW = (c: Ctx) => X1(c) - c.M
const room = (c: Ctx) => c.bottom - c.M
const pick = (sizes: number[], ok: (f: number) => boolean) => sizes.find(ok)
/** body sizes a composition may step down through (asked sizes: drawn at 28, 26 and 24) */
const BODY = [20, 18, 17]
const GAP = 14

type Style = { weight?: number; uppercase?: boolean; lineHeight?: number; tracking?: number; paraGap?: number }
const optsOf = (c: Ctx, role: TextElement['role'], o: Style) => metricOptsFor({ role, uppercase: o.uppercase, letterSpacing: o.tracking ?? 0, lineHeight: o.lineHeight, paraGap: o.paraGap, bullet: c.style.bullet, weight: o.weight } as never, c.theme)
/** the height words need, measured exactly as they are drawn (weight, capitals, leading, paragraph gap) */
const need = (c: Ctx, role: TextElement['role'], p: Para, w: number, size: number, o: Style = {}) => Math.ceil(estimateTextHeight(p, scaledSize(role, size), w, optsOf(c, role, o))) + 4

/** the title's weight: the design's own (900 here), so a family without a black cut is never faked */
const titleStyle = (c: Ctx): Style => ({ weight: c.style.headingWeight, uppercase: true, lineHeight: 1.0, tracking: 0 })
/** the largest title size (from `max` down to 44) at which no word is broken and the lines fit `maxH` */
function titleSize(c: Ctx, t: string, w: number, maxH: number, max: number): number {
  const o = optsOf(c, 'title', titleStyle(c))
  const words = t.trim().split(/\s+/)
  for (let s = max; s > 44; s -= 4) if (words.every((x) => estimateLines(x, s, w, o) === 1) && estimateTextHeight([para(t)], s, w, o) <= maxH) return s
  return 44
}
const titleNeed = (c: Ctx, t: string, w: number, size: number) => Math.ceil(estimateTextHeight([para(t)], size, w, optsOf(c, 'title', titleStyle(c)))) + 6
/** the giant capital title; returns its height */
function head(c: Ctx, t: string, x: number, y: number, w: number, maxH: number, max = 100, o: { align?: 'left' | 'center'; valign?: 'top' | 'middle' | 'bottom' } = {}): number {
  const s = titleSize(c, t, w, maxH, max)
  const h = Math.min(maxH, titleNeed(c, t, w, s))
  text(c, 'title', [para(t)], x, y, w, h, s, { ...titleStyle(c), min: 44, align: o.align ?? 'left', valign: o.valign ?? 'top' })
  return h
}
const headH = (c: Ctx, t: string, w: number, maxH: number, max = 100) => Math.min(maxH, titleNeed(c, t, w, titleSize(c, t, w, maxH, max)))

/** a bold capital sub-heading ("GOAL", a column's name) */
const subStyle = (c: Ctx, caps = true): Style => ({ weight: Math.max(600, c.style.headingWeight - 100), uppercase: caps, tracking: 0 })
const subNeed = (c: Ctx, t: string, w: number, size = 22, caps = true) => need(c, 'heading', [para(t)], w, size, subStyle(c, caps))
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; align?: 'left' | 'center'; valign?: 'top' | 'middle' | 'bottom'; caps?: boolean } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 22, { ...subStyle(c, o.caps ?? true), min: 26, animate: false, align: o.align ?? 'left', valign: o.valign ?? 'top', ...(o.color ? { color: o.color } : {}) })

/** body words: paragraphs with air between them */
const PG = 0.7
const bodyNeed = (c: Ctx, p: Para, w: number, size: number) => need(c, 'body', p, w, size, { paraGap: PG })
function body(c: Ctx, p: Para, x: number, y: number, w: number, h: number, size: number, o: { color?: string; align?: 'left' | 'center'; valign?: 'top' | 'middle' | 'bottom'; weight?: number; animate?: boolean } = {}) {
  const el = text(c, 'body', p, x, y, w, h, size, { align: o.align ?? 'left', valign: o.valign ?? 'top', ...(o.color ? { color: o.color } : {}), ...(o.weight ? { weight: o.weight } : {}), ...(o.animate ? { byParagraph: p.length > 1 } : { animate: false }) })
  el.paraGap = PG
  return el
}
const paras = (t: string[], list = false): Para => t.map((x) => para(x, list && t.length > 1 ? 'bullet' : undefined))
/** a hairline in the ink */
const rule = (c: Ctx, x: number, y: number, w: number, o: { opacity?: number; animate?: boolean } = {}) => shape(c, ink(c), x, y, w, 2, { ...(o.animate ? { animate: 'accent' as const } : { decorative: true }), ...(o.opacity ? { opacity: o.opacity } : {}) })
/** a small label of the frame (the organisation at the top left, the address at the bottom left) */
const tag = (c: Ctx, t: string, x: number, y: number, w: number) => text(c, 'caption', [para(t)], x, y, w, 40, 16, { weight: 500, valign: 'middle', min: 20, animate: false })
const tagW = (c: Ctx, t: string) => Math.min(Math.round(c.W * 0.3), Math.round(t.length * 20 * 0.62) + 24)

/**
 * The frame of every slide: the rounded edge of an ivory page bleeding off the right, four dots at the top right, a hairline along the bottom (it starts after the address
 * label or the brand's logo and runs to the right margin); the organisation's name at the top left when the slide or the brand gives one.
 */
function frame(c: Ctx, o: { org?: string | undefined; url?: string | undefined } = {}) {
  const px = c.W - PANEL
  shape(c, ink(c), px, 0, PANEL + 2 * RAD, c.H, { radius: RAD, decorative: true })
  const d = 14, end = px - 50
  for (let i = 0; i < 4; i++) shape(c, ink(c), end - d - i * (d + 14), Math.round(c.M / 2) - d / 2, d, d, { shape: 'ellipse', decorative: true })
  const org = o.org ?? c.theme.brand?.name
  if (org) tag(c, org, c.M, Math.round(c.M / 2) - 20, Math.min(Math.round(c.W * 0.4), tagW(c, org) + 40))
  // the hairline sits on the centre line of the bottom margin, where the brand's logo is drawn too: it stops short of the logo
  const y = c.H - Math.round(c.M / 2)
  let x0 = c.M
  const segs: [number, number][] = []
  const logo = c.theme.brand?.logo
  if (logo) {
    let lh = Math.round(c.M * 0.6), lw = Math.round(lh * logo.aspect)
    if (lw > Math.round(c.W * 0.14)) { lw = Math.round(c.W * 0.14); lh = Math.round(lw / logo.aspect) }
    const lx = logo.align === 'right' ? c.W - c.M - lw : logo.align === 'center' ? Math.round((c.W - lw) / 2) : c.M
    if (lx - 24 > x0) segs.push([x0, Math.min(end, lx - 24)])
    if (lx + lw + 24 < end) segs.push([Math.max(x0, lx + lw + 24), end])
  } else {
    if (o.url) { const w = tagW(c, o.url); tag(c, o.url, c.M, y - 20, w); x0 = c.M + w + 16 }
    segs.push([x0, end])
  }
  for (const [a, b] of segs) if (b - a > 40) shape(c, ink(c), a, y - 1, b - a, 2, { decorative: true })
}

// ═══════════════════════════ COVERS ═══════════════════════════

/** a subtitle's parts: "Organisation · what it is · Presented by … · address" */
const partsOf = (t: string | undefined) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((x) => x.trim()).filter(Boolean)
const isUrl = (t: string) => /^\S+\.\S+$/.test(t) && !t.includes('@')

/**
 * The cover and the closing: a wide rounded photograph bleeding off the left edge, vertically centred; at its right the title giant in two lines, a paragraph behind a thin
 * vertical bar and the presenter's line under it (the closing lists its contact lines behind the bar). The organisation sits at the top left, the address at the bottom left.
 */
function coverSide(c: Ctx, s: Cover, closing: boolean) {
  const parts = partsOf(s.subtitle)
  const url = parts.find(isUrl)
  let rest = parts.filter((p) => p !== url)
  let org: string | undefined, presenter: string | undefined
  if (!closing && rest.length >= 2 && rest[0]!.length <= 32) { org = rest[0]; rest = rest.slice(1) }
  if (!closing && rest.length >= 2) presenter = rest.pop()
  const lines: Para = closing ? rest.map((t) => para(t)) : rest.length ? [para(rest.join(' · '))] : []
  frame(c, { org, url })
  const pw = c.photo ? Math.round(c.W * 0.4) : 0
  const ph = Math.round(c.H * 0.58)
  if (c.photo) picture(c, c.photo, 0, Math.round((c.H - ph) / 2), pw, ph, { kb: false, radius: 18 })
  const x = c.photo ? pw + 100 : c.M, w = c.photo ? X1(c) - x : Math.round(IW(c) * 0.76)
  const size = pick(BODY, (f) => (lines.length ? bodyNeed(c, lines, w - 30, f) : 0) <= room(c) * 0.4) ?? 17
  const lh = lines.length ? bodyNeed(c, lines, w - 30, size) : 0
  const prh = presenter ? need(c, 'body', [para(presenter)], w, 20, { weight: 600 }) : 0
  const under = (lh ? 48 + lh : 0) + (prh ? 30 + prh : 0)
  const th = head(c, s.title, x, 0, w, Math.max(120, room(c) - under), c.photo ? 124 : 150)
  const title = c.els[c.els.length - 1]!
  let y = c.M + Math.max(0, Math.round((room(c) - th - under) / 2))
  title.y = y
  y += th
  if (lh) {
    y += 48
    shape(c, ink(c), x, y + 4, 4, lh - 8, { animate: 'accent' })
    body(c, lines, x + 30, y, w - 30, lh, size, { animate: true })
    y += lh
  }
  if (presenter) body(c, [para(presenter)], x, y + 30, w, prh, 20, { weight: 600 })
}

/** The section: a short, wide rounded photograph across the top; the section's name giant under it at the left, its line behind a thin bar at the right (no picture: the name alone, larger). */
function coverSection(c: Ctx, s: Cover) {
  frame(c)
  if (!c.photo) {
    const w = Math.round(IW(c) * 0.8)
    const sh = s.subtitle ? bodyNeed(c, [para(s.subtitle)], w - 30, 20) : 0
    const th = headH(c, s.title, w, room(c) - (sh ? sh + 48 : 0), 150)
    const y = c.M + Math.max(0, Math.round((room(c) - th - (sh ? sh + 48 : 0)) / 2))
    head(c, s.title, c.M, y, w, th, 150)
    if (s.subtitle) { shape(c, ink(c), c.M, y + th + 52, 4, sh - 8, { animate: 'accent' }); body(c, [para(s.subtitle)], c.M + 30, y + th + 48, w - 30, sh, 20) }
    return
  }
  const ph = Math.round(c.H * 0.36)
  picture(c, c.photo, c.M, c.M, IW(c), ph, { kb: false, radius: 18 })
  const y = c.M + ph + 56
  const tw = Math.round(IW(c) * (s.subtitle ? 0.6 : 1))
  head(c, s.title, c.M, y, tw, c.bottom - y, 112)
  if (s.subtitle) {
    const sx = c.M + tw + 70, sw = X1(c) - sx - 30
    const sh = Math.min(c.bottom - y - 8, bodyNeed(c, [para(s.subtitle)], sw, 20))
    shape(c, ink(c), sx, y + 12, 4, sh - 8, { animate: 'accent' })
    body(c, [para(s.subtitle)], sx + 30, y + 8, sw, sh, 20)
  }
}

function coverIvo(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'section-divider') coverSection(c, s)
  else coverSide(c, s, kind === 'thank-you')
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The agenda: the title at the left; the items in two columns at the right, read down the first and then the second, each under a hairline with its number. */
function agendaGeo(c: Ctx, s: C<'agenda'>) {
  const lw = Math.round(IW(c) * 0.4)
  const gx = c.M + Math.round(IW(c) * 0.46), gap = 60
  const cw = (X1(c) - gx - gap) / 2, nw = 70, tw = cw - nw
  const rows = Math.ceil(s.items.length / 2)
  const item = (it: C<'agenda'>['items'][number], f: number) => 24 + subNeed(c, it.label, tw, 22, false) + (it.detail ? 4 + bodyNeed(c, [para(it.detail)], tw, f) : 0) + 20
  const rowsAt = (f: number) => Array.from({ length: rows }, (_, r) => Math.max(item(s.items[r]!, f), s.items[rows + r] ? item(s.items[rows + r]!, f) : 0))
  const size = pick(BODY, (f) => rowsAt(f).reduce((a, b) => a + b, 0) <= room(c))
  return { lw, gx, gap, cw, nw, tw, rows, heights: rowsAt(size ?? 17), size: size ?? 17, ok: size !== undefined }
}
function agendaIvo(c: Ctx, s: C<'agenda'>) {
  const g = agendaGeo(c, s)
  frame(c)
  head(c, s.title, c.M, c.M, g.lw, room(c), 124)
  // short lists are given air: every row grows a little, never past a comfortable height
  const total = g.heights.reduce((a, b) => a + b, 0)
  const grow = Math.max(0, Math.min(120, (room(c) - total) / g.rows))
  s.items.forEach((it, i) => {
    const col = Math.floor(i / g.rows), row = i % g.rows
    const x = g.gx + col * (g.cw + g.gap)
    const y = c.M + 8 + g.heights.slice(0, row).reduce((a, b) => a + b + grow, 0)
    rule(c, x, y, g.cw, { animate: true })
    const lh = subNeed(c, it.label, g.tw, 22, false)
    sub(c, n2(i), x, y + 24, g.nw - 10, lh, { caps: false, color: 'textSecondary' })
    sub(c, it.label, x + g.nw, y + 24, g.tw, lh, { caps: false })
    if (it.detail) body(c, [para(it.detail)], x + g.nw, y + 24 + lh + 4, g.tw, g.heights[row]! + grow - 24 - lh - 4 - 12, g.size, { color: 'textSecondary' })
  })
}
const agendaFits = (c: Ctx, s: C<'agenda'>) => wide(c) && agendaGeo(c, s).ok

/** Words and a picture: a rounded photograph card at the left, vertically centred; the title in two lines and the points as paragraphs at its right. */
function storyGeo(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(c.W * 0.29), ph = Math.round(c.H * 0.6)
  const x = c.M + pw + 90, w = X1(c) - x
  const p = paras(s.bullets)
  const at = (f: number) => { const bh = bodyNeed(c, p, w, f); const th = headH(c, s.title, w, Math.max(60, Math.min(330, room(c) - bh - 44)), 100); return { bh, th, total: th + 44 + bh } }
  const size = pick(BODY, (f) => at(f).total <= room(c))
  return { pw, ph, x, w, p, ...at(size ?? 17), size: size ?? 17, ok: size !== undefined }
}
function splitIvo(c: Ctx, s: C<'split-image-text'>) {
  const g = storyGeo(c, s)
  frame(c)
  contentImage(c, s, c.M, c.M + Math.round((room(c) - g.ph) / 2), g.pw, g.ph, 18)
  const y = c.M + Math.max(0, Math.round((room(c) - g.total) / 2))
  head(c, s.title, g.x, y, g.w, g.th, 100)
  body(c, g.p, g.x, y + g.th + 44, g.w, g.bh, g.size, { animate: true })
}
const splitFits = (c: Ctx, s: C<'split-image-text'>) => wide(c) && storyGeo(c, s).ok

/** Two labelled blocks: the title giant at the top left; under it the first side on the dark ground under a hairline, the second on a rounded ivory card (the page edge, turned into the slide). */
function blocksGeo(c: Ctx, s: C<'comparison'>) {
  const gap = 60, pad = 44
  const cw = (IW(c) - gap) / 2
  const th = headH(c, s.title, Math.round(IW(c) * 0.62), 260, 104)
  const y0 = c.M + th + 50
  const side = (sd: C<'comparison'>['left'], f: number) => subNeed(c, sd.heading, cw - 2 * pad, 26) + 18 + bodyNeed(c, paras(sd.bullets, true), cw - 2 * pad, f)
  const size = pick([24, 22, ...BODY], (f) => Math.max(side(s.left, f), side(s.right, f)) + 2 * pad <= (f > 20 ? (c.bottom - y0) * 0.8 : c.bottom - y0))
  const f = size ?? 17
  const h = Math.round(Math.min(c.bottom - y0, Math.max((c.bottom - y0) * 0.5, Math.max(side(s.left, f), side(s.right, f)) + 2 * pad)))
  return { gap, pad, cw, th, y0, h, size: f, ok: size !== undefined }
}
function comparisonIvo(c: Ctx, s: C<'comparison'>) {
  const g = blocksGeo(c, s)
  frame(c)
  head(c, s.title, c.M, c.M, Math.round(IW(c) * 0.62), g.th, 104)
  const y = g.y0 + Math.round((c.bottom - g.y0 - g.h) * 0.3)
  const draw = (sd: C<'comparison'>['left'], x: number, card: boolean) => {
    const fg = card ? inkOn(c, ink(c), 7) : undefined
    if (card) shape(c, ink(c), x, y, g.cw, g.h, { radius: 24, animate: 'card' })
    else rule(c, x, y, g.cw, { animate: true })
    const tx = x + (card ? g.pad : 0), tw = g.cw - 2 * g.pad
    const hh = subNeed(c, sd.heading, tw, 26)
    sub(c, sd.heading, tx, y + g.pad, tw, hh, { size: 26, ...(fg ? { color: fg } : {}) })
    body(c, paras(sd.bullets, true), tx, y + g.pad + hh + 18, tw, g.h - 2 * g.pad - hh - 18 + 8, g.size, { ...(fg ? { color: fg } : {}), animate: true })
  }
  draw(s.left, c.M, false)
  draw(s.right, c.M + g.cw + g.gap, true)
}
const comparisonFits = (c: Ctx, s: C<'comparison'>) => wide(c) && blocksGeo(c, s).ok

/** the chart's colours: the ink first; a soft lilac and a soft apricot only for a second and third series (where they show on the ground), then shades of the ink */
function chartColors(c: Ctx, n: number) {
  const soft = (hex: string, alt: number) => (contrastRatio(hex, c.bodyBg) >= 3 ? hex : mix(ink(c), c.bodyBg, alt))
  return [ink(c), soft('#A78BFA', 0.45), soft('#F5B36B', 0.65), mix(ink(c), c.bodyBg, 0.3), mix(ink(c), c.bodyBg, 0.55), mix(ink(c), c.bodyBg, 0.75)].slice(0, Math.max(1, n))
}
const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
const isCurve = (s: C<'chart'>) => s.chartType === 'line' || s.chartType === 'area' || s.chartType === 'scatter'

/** A chart and its reading side by side: bars (and pies) at the left with the title and the takeaway at the right; lines mirrored, the chart at the right. */
function chartGeo(c: Ctx, s: C<'chart'>) {
  const cw = Math.round(IW(c) * 0.54), tw = IW(c) - cw - 90
  const at = (f: number) => { const bh = bodyNeed(c, [para(s.takeaway)], tw, f); const th = headH(c, s.title, tw, Math.max(60, Math.min(420, room(c) - bh - 44)), 84); return { bh, th, total: th + 44 + bh } }
  const size = pick(BODY, (f) => at(f).total <= room(c))
  return { cw, tw, ...at(size ?? 17), size: size ?? 17, ok: size !== undefined }
}
function chartIvo(c: Ctx, s: C<'chart'>) {
  const g = chartGeo(c, s)
  frame(c)
  const mirror = isCurve(s)
  const n = isPie(s) ? s.labels.length : s.series.length
  chartEl(c, s, mirror ? X1(c) - g.cw : c.M, c.M, g.cw, room(c), { colors: chartColors(c, n), legend: n > 1 ? 'bottom' : 'none' })
  const tx = mirror ? c.M : c.M + g.cw + 90
  const y = c.M + Math.max(0, Math.round((room(c) - g.total) * 0.42))
  head(c, s.title, tx, y, g.tw, g.th, 84)
  body(c, [para(s.takeaway)], tx, y + g.th + 44, g.tw, g.bh, g.size)
}
const chartFits = (c: Ctx, s: C<'chart'>) => wide(c) && chartGeo(c, s).ok

/** a light-grey header cell with bold dark capitals */
function headCell(c: Ctx, t: string, x: number, y: number, w: number, h: number) {
  const f = grey(c)
  shape(c, f, x, y, w, h, { animate: 'card' })
  sub(c, t, x + 20, y + 8, w - 40, h - 16, { color: inkOn(c, f, 7), align: 'center', valign: 'middle' })
}
/** a dark body cell with a hairline border */
const bodyCell = (c: Ctx, x: number, y: number, w: number, h: number) => shape(c, 'none', x, y, w, h, { stroke: ink(c), strokeWidth: 2, animate: 'card' })

/** The four lists as a four-column grid: the title in one centred line; a row of light-grey header cells; under each one tall bordered cell with its points centred. */
function swotGeo(c: Ctx, s: C<'swot'>) {
  const names = [s.labels?.strengths ?? 'Strengths', s.labels?.weaknesses ?? 'Weaknesses', s.labels?.opportunities ?? 'Opportunities', s.labels?.threats ?? 'Threats']
  const lists = [s.strengths, s.weaknesses, s.opportunities, s.threats]
  const cw = (IW(c) - 3 * GAP) / 4, pad = 28
  const th = headH(c, s.title, IW(c), 160, 76)
  const y0 = c.M + th + 48
  const hh = Math.max(84, ...names.map((t) => subNeed(c, t, cw - 40, 22) + 24))
  const by = y0 + hh + GAP
  const size = pick(BODY, (f) => lists.every((l) => bodyNeed(c, paras(l), cw - 2 * pad, f) <= c.bottom - by - 2 * pad + 8))
  return { names, lists, cw, pad, th, y0, hh, by, size: size ?? 17, ok: size !== undefined }
}
function swotIvo(c: Ctx, s: C<'swot'>) {
  const g = swotGeo(c, s)
  frame(c)
  head(c, s.title, c.M, c.M, IW(c), g.th, 76, { align: 'center' })
  g.lists.forEach((l, i) => {
    const x = c.M + i * (g.cw + GAP)
    headCell(c, g.names[i]!, x, g.y0, g.cw, g.hh)
    bodyCell(c, x, g.by, g.cw, c.bottom - g.by)
    body(c, paras(l), x + g.pad, g.by + g.pad - 4, g.cw - 2 * g.pad, c.bottom - g.by - 2 * g.pad + 8, g.size, { align: 'center', valign: 'middle' })
  })
}
const swotFits = (c: Ctx, s: C<'swot'>) => wide(c) && swotGeo(c, s).ok

/** the largest text size (up to `max`) at which the table's rows, wrapped at their column share, fit the room; short columns take less width */
function tableFit(s: C<'table'>, avail: number, width: number, max = 38) {
  const shares = s.header.map((_, i) => Math.pow(Math.min(40, Math.max(10, ...[s.header, ...s.rows].map((r) => (r[i] ?? '').length))), 0.7))
  const sum = shares.reduce((a, b) => a + b, 0)
  const heightAt = (f: number) => {
    const row = (cells: string[], k = 0.56) => 1.3 * f + 1.3 * f * Math.max(...cells.map((t, i) => Math.max(1, Math.ceil((t.length * k * f) / Math.max(40, (width * shares[i]!) / sum - f)))))
    return row(s.header.map((t) => t.toUpperCase()), 0.66) + s.rows.reduce((a, r) => a + row(r), 0)
  }
  let f = max
  while (f > 22 && heightAt(f) > avail) f -= 2
  return { h: Math.min(avail, Math.max(Math.round(heightAt(f)), (s.rows.length + 1) * 104)), fontSize: f, columnWidths: shares }
}
/** The table: the title in one centred line; a real table under it with a light-grey header row in dark capitals, dark body cells behind ivory hairlines, every cell centred. */
function tableIvo(c: Ctx, s: C<'table'>) {
  frame(c)
  const th = head(c, s.title, c.M, c.M, IW(c), 160, 76, { align: 'center' })
  const y0 = c.M + th + 48
  const f = tableFit(s, c.bottom - y0, IW(c))
  const hf = grey(c)
  const aligns: { row: number; column: number; h: 'center'; v: 'middle' }[] = []
  for (let row = -1; row < s.rows.length; row++) for (let col = 0; col < s.header.length; col++) aligns.push({ row, column: col, h: 'center', v: 'middle' })
  c.els.push({
    type: 'table', id: c.id(), x: c.M, y: y0 + Math.round((c.bottom - y0 - f.h) * 0.35), width: IW(c), height: f.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1,
    header: s.header.map((t) => t.toUpperCase()), rows: s.rows, fontSize: f.fontSize, columnWidths: f.columnWidths,
    headerFill: hf, headerColor: inkOn(c, hf, 7), rowFill: 'none', altRowFill: 'none', textColor: inkOn(c, c.bodyBg, 7), borderColor: ink(c), aligns,
    animation: { type: 'fade-up', delay: 150, duration: 600 },
  } as never)
}

/** The figures: the title at the top left; a hairline across the slide and the figures hanging from it in columns, each giant in the ink over its name in bold capitals, thin rules between the columns. */
function figuresGeo(c: Ctx, s: C<'metrics'>) {
  const n = s.metrics.length, gap = 64
  const cw = (IW(c) - gap * (n - 1)) / n
  const th = headH(c, s.title, Math.round(IW(c) * 0.62), 260, 104)
  const vh = n >= 4 ? 130 : 160
  const col = (m: C<'metrics'>['metrics'][number], f: number) => 40 + vh + 20 + subNeed(c, m.label, cw, 22) + (m.detail ? 10 + bodyNeed(c, [para(m.detail)], cw, f) : 0)
  const avail = c.bottom - (c.M + th + 50)
  const size = pick(BODY, (f) => s.metrics.every((m) => col(m, f) <= avail))
  const f = size ?? 17
  return { n, gap, cw, th, vh, col, tallest: Math.max(...s.metrics.map((m) => col(m, f))), size: f, ok: size !== undefined }
}
function metricsIvo(c: Ctx, s: C<'metrics'>) {
  const g = figuresGeo(c, s)
  frame(c)
  head(c, s.title, c.M, c.M, Math.round(IW(c) * 0.62), g.th, 104)
  const y = c.bottom - g.tallest - Math.round((c.bottom - (c.M + g.th + 50) - g.tallest) * 0.4)
  rule(c, c.M, y, IW(c), { animate: true })
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (g.cw + g.gap)
    if (i > 0) shape(c, ink(c), x - g.gap / 2 - 1, y + 40, 2, g.tallest - 40, { decorative: true, opacity: 0.35 })
    text(c, 'metric', [para(m.value)], x, y + 40, g.cw, g.vh, g.n >= 4 ? 104 : 132, { valign: 'bottom', min: 48, lineHeight: 1, weight: c.style.headingWeight })
    const lh = subNeed(c, m.label, g.cw, 22)
    sub(c, m.label, x, y + 40 + g.vh + 20, g.cw, lh)
    if (m.detail) body(c, [para(m.detail)], x, y + 40 + g.vh + 20 + lh + 10, g.cw, bodyNeed(c, [para(m.detail)], g.cw, g.size), g.size, { color: 'textSecondary' })
  })
}
const metricsFits = (c: Ctx, s: C<'metrics'>) => wide(c) && figuresGeo(c, s).ok

/**
 * One number: the title small at the top left, the figure giant under it and what it counts in bold capitals. With the slide's picture: a rounded photograph card at the right and
 * the context under the figure beside small dots; without one: the context down the right, each line under a hairline.
 */
function askGeo(c: Ctx, s: C<'big-number'>, photo: boolean) {
  const pw = Math.round(c.W * 0.27), ph = Math.round(c.H * 0.6)
  const lw = photo ? IW(c) - pw - 90 : Math.round(IW(c) * (s.context.length ? 0.54 : 0.8))
  const rx = c.M + lw + 90, rw = X1(c) - rx
  const th = s.title ? headH(c, s.title, lw, 150, 64) : 0
  const lab = subNeed(c, s.label, lw, 24)
  const vh = 230
  const ctxW = photo ? lw - 40 : rw
  const ctx = (f: number) => s.context.reduce((a, t) => a + bodyNeed(c, [para(t)], ctxW, f) + (photo ? 14 : 44), 0)
  const left = (f: number) => (th ? th + 24 : 0) + vh + 16 + lab + (photo && s.context.length ? 36 + ctx(f) : 0)
  const size = pick(BODY, (f) => left(f) <= room(c) && (photo || ctx(f) <= room(c)))
  const f = size ?? 17
  return { pw, ph, lw, rx, rw, th, lab, vh, ctxW, ctx: ctx(f), left: left(f), size: f, ok: size !== undefined }
}
function bigNumberIvo(c: Ctx, s: C<'big-number'>) {
  const g = askGeo(c, s, !!c.photo)
  frame(c)
  if (c.photo) picture(c, c.photo, X1(c) - g.pw, c.M + Math.round((room(c) - g.ph) / 2), g.pw, g.ph, { kb: false, radius: 18 })
  let y = c.M + Math.max(0, Math.round((room(c) - g.left) / 2))
  if (s.title) { head(c, s.title, c.M, y, g.lw, g.th, 64); y += g.th + 24 }
  text(c, 'metric', [para(s.value)], c.M - 4, y, g.lw, g.vh, 220, { valign: 'bottom', min: 72, lineHeight: 1, weight: c.style.headingWeight })
  y += g.vh + 16
  sub(c, s.label, c.M, y, g.lw, g.lab, { size: 24 })
  y += g.lab + 36
  if (c.photo) {
    s.context.forEach((t) => {
      const h = bodyNeed(c, [para(t)], g.ctxW, g.size)
      shape(c, ink(c), c.M, y + 12, 12, 12, { shape: 'ellipse', decorative: true })
      body(c, [para(t)], c.M + 40, y, g.ctxW, h, g.size)
      y += h + 14
    })
    return
  }
  let cy = c.M + Math.max(0, Math.round((room(c) - g.ctx) / 2))
  s.context.forEach((t) => {
    const h = bodyNeed(c, [para(t)], g.ctxW, g.size)
    rule(c, g.rx, cy, g.rw, { animate: true })
    body(c, [para(t)], g.rx, cy + 22, g.ctxW, h, g.size)
    cy += h + 44
  })
}
const bigNumberFits = (c: Ctx, s: C<'big-number'>) => wide(c) && askGeo(c, s, true).ok && askGeo(c, s, false).ok

/** The milestones: the title at the top left; one hairline across the slide with an ivory dot per step, the step's name in bold capitals above the line and its words below. */
function pathGeo(c: Ctx, s: C<'timeline'>) {
  const n = s.steps.length
  const cw = IW(c) / n, tw = cw - 40
  const th = headH(c, s.title, Math.round(IW(c) * 0.62), 230, 104)
  const labH = Math.max(...s.steps.map((st) => subNeed(c, st.label, tw, 22)))
  const det = (f: number) => Math.max(...s.steps.map((st) => bodyNeed(c, [para(st.detail)], tw, f)))
  const avail = c.bottom - (c.M + th + 50)
  const size = pick(BODY, (f) => labH + 36 + 22 + 36 + det(f) <= avail)
  const f = size ?? 17
  return { n, cw, tw, th, labH, detH: det(f), avail, total: labH + 36 + 22 + 36 + det(f), size: f, ok: size !== undefined }
}
function timelineIvo(c: Ctx, s: C<'timeline'>) {
  const g = pathGeo(c, s)
  frame(c)
  head(c, s.title, c.M, c.M, Math.round(IW(c) * 0.62), g.th, 104)
  const top = c.bottom - g.avail + Math.round((g.avail - g.total) * 0.5)
  const ly = top + g.labH + 36 + 11
  rule(c, c.M, ly - 1, IW(c), { animate: true })
  s.steps.forEach((st, i) => {
    const x = c.M + i * g.cw
    shape(c, ink(c), x, ly - 11, 22, 22, { shape: 'ellipse', animate: 'card' })
    sub(c, st.label, x, top, g.tw, g.labH, { valign: 'bottom' })
    body(c, [para(st.detail)], x, ly + 11 + 36, g.tw, g.detH, g.size)
  })
}
const timelineFits = (c: Ctx, s: C<'timeline'>) => wide(c) && pathGeo(c, s).ok

export const PITCH: R5Set = {
  variants: {
    agenda: { 'ivo-agenda': { draw: agendaIvo, fits: agendaFits } },
    'split-image-text': { 'ivo-story': { draw: splitIvo, fits: splitFits } },
    comparison: { 'ivo-blocks': { draw: comparisonIvo, fits: comparisonFits } },
    chart: { 'ivo-chart': { draw: chartIvo, fits: chartFits } },
    swot: { 'ivo-swot': { draw: swotIvo, fits: swotFits } },
    table: { 'ivo-table': { draw: tableIvo, fits: wide } },
    metrics: { 'ivo-figures': { draw: metricsIvo, fits: metricsFits } },
    'big-number': { 'ivo-ask': { draw: bigNumberIvo, own: true, fits: bigNumberFits } },
    timeline: { 'ivo-path': { draw: timelineIvo, fits: timelineFits } },
  },
  covers: { 'ivo-cover': { draw: coverIvo, fits: wide } },
}
