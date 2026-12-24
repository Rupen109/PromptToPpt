import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { chartEl, contentImage, contrastRatio, initialsOf, inner, mix, n2, onBg, pal, para, picture, shape, text, textNeed, type Ctx, type Cover, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 7, Business & Strategy (docs/TEMPLATE_REDESIGN_PLAN.md "Round 7"): the compositions of one template, none shared with any other.
 *  · FIELDWORK (dark)  fw-*  a research proposal on deep forest green: very large light capital headings set tight, soft-cornered outlined panels with thin pale lines, solid mid-green tiles
 *    (one always bleeds off a corner of the slide), round white figures and staggered tall cards that climb to the right; pictures in rounded frames.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
const wide = (c: Ctx) => c.W >= c.H * 1.6
const W = { fits: wide }
const ink = (c: Ctx) => pal(c).textPrimary
const isDarkBg = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
/** the solid mid-green of tiles and filled pills (the design's primary) */
const tile = (c: Ctx) => {
  // the design's primary eased into the ground, held back until some ink reads on it with room to spare (a mid colour of another palette would pass at 4.4 only)
  let t = isDarkBg(c) ? 0.4 : 0.92
  const best = (bg: string) => Math.max(...[pal(c).onPrimary, '#FFFFFF', pal(c).textPrimary, '#0B0F1A'].map((f) => contrastRatio(f, bg)))
  while (t > 0.12 && best(mix(c.bodyBg, pal(c).primary, t)) < 5) t -= 0.04
  return mix(c.bodyBg, pal(c).primary, t)
}
/** the soft light green of small accents (an accent that really shows on the ground) */
const mint = (c: Ctx) => [pal(c).accent, pal(c).secondary, ink(c)].find((x) => contrastRatio(x, c.bodyBg) >= 3) ?? ink(c)
/** the thin pale line of every outlined panel */
const edge = (c: Ctx) => mix(ink(c), c.bodyBg, isDarkBg(c) ? 0.5 : 0.45)
const R = 40
const hex7 = (h: string) => h.slice(0, 7)

/** a soft-cornered outlined panel */
const panel = (c: Ctx, x: number, y: number, w: number, h: number, radius = R) => shape(c, 'none', x, y, w, h, { stroke: edge(c), strokeWidth: 2, radius, animate: 'card' })
/** a solid mid-green tile; `bleed` lets it run off the slide's corners (the slide shows only its inner rounded corner) */
const solidTile = (c: Ctx, x: number, y: number, w: number, h: number, o: { radius?: number; decorative?: boolean } = {}) => shape(c, tile(c), x, y, w, h, { radius: o.radius ?? R, ...(o.decorative ? { decorative: true } : { animate: 'card' as const }) })
const onTile = (c: Ctx) => onBg(c, tile(c))

/** The heading of every slide: very large light capitals, tight. Returns the y under it. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; maxH?: number } = {}): number {
  const longest = Math.max(1, ...title.split(/\s+/).map((w) => w.length))
  const size = Math.min(o.size ?? 104, Math.floor(w / (longest * 0.66)))
  const ps = [para(title)]
  const h = Math.round(Math.min(o.maxH ?? size * 3.1, Math.max(size * 1.1, textNeed(c, 'title', ps, w, size) * 1.02 + 6)))
  text(c, 'title', ps, x, y, w, h, size, { weight: 400, uppercase: true, tracking: -2, lineHeight: 1, valign: 'top', min: 48 })
  return y + h
}
/** a condensed capital sub-heading (the reference's "SCOPE OF THE STUDY") */
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string; caps?: boolean } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 28, { weight: 500, uppercase: o.caps ?? true, tracking: o.caps === false ? 0 : -1, lineHeight: 1.05, min: 22, animate: false, valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.color ? { color: o.color } : {}) })
/** body text in the ink colour */
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center' | 'right'; byParagraph?: boolean; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 20, { min: o.min ?? 22, animate: o.byParagraph ? undefined : false, color: o.color ?? 'textPrimary', valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.byParagraph ? { byParagraph: true } : {}), ...(o.weight ? { weight: o.weight } : {}) })
/** a two-digit number */
const numeral = (c: Ctx, i: number, x: number, y: number, w: number, h: number, size = 44, o: { align?: 'left' | 'right' | 'center'; valign?: 'top' | 'middle' | 'bottom'; color?: string } = {}) =>
  text(c, 'metric', [para(n2(i))], x, y, w, h, size, { weight: 400, uppercase: false, tracking: -1, min: 26, valign: o.valign ?? 'top', align: o.align ?? 'left', animate: false, ...(o.color ? { color: o.color } : {}) })
const paras = (t: string[], list?: 'bullet') => t.map((x) => para(x, list))
/** the parts of a subtitle written with separators ("Fernhill Research · Presented by Maya") */
const parts = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)
/** a solid tile with a lighter edge of the same green on a light ground, so it never vanishes */
const tintOver = (c: Ctx, h = '2E') => `${hex7(tile(c))}${h}`

// ═══════════════════════════ COVERS ═══════════════════════════

/** a rounded picture frame with a faint green wash; without a picture, a quiet tile */
function frameOf(c: Ctx, x: number, y: number, w: number, h: number, radius: number) {
  if (c.photo) picture(c, c.photo, x, y, w, h, { radius, overlay: { from: tintOver(c, '26'), to: tintOver(c, '38'), angle: 180, opacity: 1 } })
  else shape(c, mix(tile(c), c.bodyBg, 0.5), x, y, w, h, { radius })
}

const ARTICLE = /^(a|an|the|our|your|my|un|una|une|el|la|le|les|los|las|il|der|die|das|ein|eine|o|os|as|um|uma)$/i
/** Title and closing: a mid-green tile bleeding off the top right corner (the first words of the subtitle on it), a wide rounded picture beside it, the first word of the title very large across the
 *  slide, the rest bold under it; at the foot a filled pill and an outlined pill carry the last parts of the subtitle. */
function coverMain(c: Ctx, s: Cover) {
  const ps = parts(s.subtitle)
  const tx = Math.round(c.W * 0.731), th = 496
  solidTile(c, tx, -140, c.W - tx + 140, th + 140, { radius: 56, decorative: true })
  const org = ps[0], who = ps[1]
  if (org) text(c, 'caption', [para(org)], c.M, 100, tx - c.M - 60, 56, 22, { weight: 500, valign: 'middle', min: 20, animate: false })
  if (who) text(c, 'caption', [para(who)], tx + 64, 100, c.W - tx - 64 - c.M, 56, 22, { weight: 500, valign: 'middle', min: 20, animate: false, color: onTile(c) })
  frameOf(c, c.M, 188, tx - c.M - 64, th - 188, 64)
  const words = s.title.trim().split(/\s+/)
  // an article alone says nothing at this size: it stays with the word it belongs to ("A greener | town centre")
  const big = words.length > 1 && ARTICLE.test(words[0]!) ? 2 : 1
  const first = words.slice(0, big).join(' '), rest = words.slice(big).join(' ')
  text(c, 'metric', [para(first)], c.M - 6, 520, inner(c) + 12, 350, 360, { weight: 400, uppercase: true, tracking: -8, lineHeight: 0.9, valign: 'middle', min: 120 })
  if (rest) text(c, 'title', [para(rest)], c.M, 876, 620, 108, 64, { weight: 700, uppercase: true, tracking: -1, lineHeight: 1, valign: 'top', min: 36 })
  const tag = ps[2], extra = ps[3]
  if (!tag && !extra) return
  const py = 888, ph = 84
  const wide2 = tag && extra
  const labelW = (t: string) => Math.max(220, Math.min(420, t.length * 17 + 80))
  let x = c.W - c.M
  if (tag) {
    const w = extra ? c.W - c.M - 1030 : Math.min(900, Math.max(360, tag.length * 18 + 90))
    x -= w
    shape(c, 'none', x, py, w, ph, { stroke: edge(c), strokeWidth: 2, radius: ph / 2, animate: 'card' })
    text(c, 'caption', [para(tag)], x + 36, py + 4, w - 72, ph - 8, 22, { weight: 500, valign: 'middle', align: 'center', min: 20, animate: false })
  }
  if (extra) {
    const w = labelW(extra)
    const ex = wide2 ? 1030 - 16 - w : x - 16 - w
    shape(c, tile(c), ex, py, w, ph, { radius: ph / 2, animate: 'card' })
    text(c, 'caption', [para(extra)], ex + 28, py + 4, w - 56, ph - 8, 22, { weight: 500, valign: 'middle', align: 'center', min: 20, animate: false, color: onTile(c) })
  }
}

/** Section: a tall rounded picture at the right; at the left the name very large in light capitals under a tile bleeding off the top left corner, its line in an outlined panel. */
function coverSection(c: Ctx, s: Cover) {
  const px = Math.round(c.W * 0.575)
  solidTile(c, -140, -140, Math.round(c.W * 0.36) + 140, 290, { radius: 56, decorative: true })
  frameOf(c, px, c.M, c.W - c.M - px, c.H - 2 * c.M, 56)
  const x = c.M, w = px - c.M - 80
  const size = 132
  const th = Math.round(Math.min(size * 3.1, Math.max(size * 1.1, textNeed(c, 'title', [para(s.title)], w, size) * 1.02 + 6)))
  const pad = 36
  const sh = s.subtitle ? Math.min(250, textNeed(c, 'body', [para(s.subtitle)], w - 2 * pad, 23) + 2 * pad) : 0
  const total = th + (sh ? 44 + sh : 0)
  const y = Math.max(210, Math.round((c.H + 150 - total) / 2))
  text(c, 'title', [para(s.title)], x, y, w, th, size, { weight: 400, uppercase: true, tracking: -3, lineHeight: 1, valign: 'top', min: 56 })
  if (!s.subtitle) return
  panel(c, x, y + th + 44, w, sh)
  body(c, [para(s.subtitle)], x + pad, y + th + 44 + pad, w - 2 * pad, sh - 2 * pad, { size: 23 })
}

function coverFw(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'section-divider') coverSection(c, s)
  else coverMain(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The picture fills the right of the slide edge to edge; at the left the heading, the first point in an outlined panel as the lead, the others as plain text under it. */
function splitFw(c: Ctx, s: C<'split-image-text'>) {
  const px = Math.round(c.W * 0.575)
  contentImage(c, s, px, 0, c.W - px, c.H, 0)
  const el = c.els[c.els.length - 1] as { type: string; overlay?: unknown }
  if (el.type === 'image') el.overlay = { from: tintOver(c, '22'), to: tintOver(c, '3A'), angle: 180, opacity: 1 }
  const x = c.M, w = px - c.M - 72
  const y0 = head(c, s.title, x, c.M + 40, w, { size: 112, maxH: 270 }) + 44
  const [lead, ...rest] = s.bullets
  if (!lead) return
  const pad = 36
  const room = c.bottom - y0
  const leadNeed = textNeed(c, 'body', [para(lead)], w - 2 * pad, 26) + 2 * pad
  const lh = rest.length ? Math.min(room * 0.55, leadNeed) : Math.min(room, leadNeed + 20)
  panel(c, x, y0, w, lh)
  body(c, [para(lead)], x + pad, y0 + pad, w - 2 * pad, lh - 2 * pad, { size: 26, weight: 500, valign: 'middle' })
  if (rest.length) body(c, paras(rest, rest.length > 1 ? 'bullet' : undefined), x + 6, y0 + lh + 40, w - 6, room - lh - 40, { size: 23, byParagraph: true })
}

/** The contents: the heading and a tile bleeding off the lower left; at the right one tall outlined panel, each part on its own line with its number at the end. */
function agendaFw(c: Ctx, s: C<'agenda'>) {
  solidTile(c, -140, c.H - 330, Math.round(c.W * 0.26) + 140, 330 + 140, { radius: 56, decorative: true })
  head(c, s.title, c.M, c.M + 40, c.W * 0.4, { size: 108, maxH: 330 })
  const n = s.items.length
  const px = Math.round(c.W * 0.445), pw = c.W - c.M - px
  const pad = 48
  const area = c.bottom - c.M
  const anyDetail = s.items.some((i) => i.detail)
  const rh = Math.min(anyDetail ? 138 : 112, (area - 2 * pad) / n)
  const ph = Math.round(rh * n + 2 * pad)
  const py = Math.round(c.M + (area - ph) / 2)
  panel(c, px, py, pw, ph)
  s.items.forEach((it, i) => {
    const y = py + pad + i * rh
    const lw = pw - 2 * pad - 130
    if (it.detail) {
      const lh = Math.round(rh * 0.5)
      text(c, 'heading', [para(it.label)], px + pad, y, lw, lh, 28, { weight: 500, uppercase: false, tracking: -0.5, min: 22, animate: false, valign: 'bottom' })
      body(c, [para(it.detail)], px + pad, y + lh + 2, lw, rh - lh - 6, { size: 20, min: 22, color: mix(ink(c), c.bodyBg, 0.2) })
    } else text(c, 'heading', [para(it.label)], px + pad, y, lw, rh, 28, { weight: 500, uppercase: false, tracking: -0.5, min: 22, animate: false, valign: 'middle' })
    text(c, 'metric', [para(`${n2(i)}.`)], px + pw - pad - 120, y, 120, it.detail ? Math.round(rh * 0.5) + 6 : rh, 34, { weight: 600, uppercase: false, tracking: 0, min: 24, valign: it.detail ? 'bottom' : 'middle', align: 'right', animate: false })
  })
}

/** Three or four ideas around the heading: the heading top left, an idea top right, one bottom left, one in an outlined panel bottom right, and a mid-green tile in the middle holding the intro. */
function pillarsFw(c: Ctx, s: C<'pillars'>) {
  const n = s.pillars.length
  const gap = 64
  const cw = (inner(c) - 2 * gap) / 3
  const col = (i: number) => c.M + i * (cw + gap)
  const y1 = c.M + 40
  const y2 = Math.round(c.H * 0.545)
  const h2 = c.bottom - y2
  head(c, s.title, c.M, y1, n === 4 ? 2 * cw + gap : 1.45 * cw + gap, { size: 108, maxH: 300 })
  const block = (i: number, x: number, y: number, h: number, boxed: boolean) => {
    const p = s.pillars[i]!
    const pad = boxed ? 36 : 0
    if (boxed) panel(c, x, y, cw, h)
    const hh = Math.min(110, textNeed(c, 'heading', [para(p.heading)], cw - 2 * pad, 28) + 8)
    sub(c, p.heading, x + pad, y + pad, cw - 2 * pad, hh, { size: 28 })
    body(c, [para(p.detail)], x + pad, y + pad + hh + 16, cw - 2 * pad, h - 2 * pad - hh - 16, { size: 21 })
  }
  const topH = 330
  block(0, col(2), y1 + 26, topH, false)
  block(1, col(0), y2 + 10, h2 - 10, false)
  if (n === 3) {
    solidTile(c, col(1), y2, cw, h2)
    if (s.intro) body(c, [para(s.intro)], col(1) + 40, y2 + 36, cw - 80, h2 - 72, { size: 26, weight: 500, valign: 'middle', color: onTile(c) })
    else text(c, 'metric', [para(n2(n - 1))], col(1), y2, cw, h2, 190, { weight: 400, uppercase: false, tracking: -4, min: 80, align: 'center', valign: 'middle', color: onTile(c), animate: false })
    block(2, col(2), y2, h2, true)
  } else {
    block(2, col(1), y2 + 10, h2 - 10, false)
    block(3, col(2), y2, h2, true)
  }
}

/** Two methods side by side under the heading: the first on a solid mid-green panel, the second in an outlined panel, each with a condensed capital heading. */
function comparisonFw(c: Ctx, s: C<'comparison'>) {
  const y0 = head(c, s.title, c.M, c.M + 40, inner(c) * 0.86, { size: 112, maxH: 250 }) + 56
  const gap = 56
  const pw = (inner(c) - gap) / 2
  const pad = 52
  const sides = [s.left, s.right]
  const need = Math.max(...sides.map((p) => textNeed(c, 'heading', [para(p.heading)], pw - 2 * pad, 34) + 24 + textNeed(c, 'body', paras(p.bullets, p.bullets.length > 1 ? 'bullet' : undefined), pw - 2 * pad, 23) + 2 * pad))
  const room = c.bottom - y0
  const h = Math.round(Math.min(room, Math.max(room * 0.6, need)))
  const y = y0 + Math.round((room - h) * 0.3)
  sides.forEach((p, i) => {
    const x = c.M + i * (pw + gap)
    if (i === 0) solidTile(c, x, y, pw, h)
    else panel(c, x, y, pw, h)
    const col = i === 0 ? onTile(c) : undefined
    const hh = Math.min(120, textNeed(c, 'heading', [para(p.heading)], pw - 2 * pad, 34) + 8)
    sub(c, p.heading, x + pad, y + pad, pw - 2 * pad, hh, { size: 34, ...(col ? { color: col } : {}) })
    body(c, paras(p.bullets, p.bullets.length > 1 ? 'bullet' : undefined), x + pad, y + pad + hh + 20, pw - 2 * pad, h - 2 * pad - hh - 20, { size: 23, byParagraph: true, ...(col ? { color: col } : {}) })
  })
}

/** The steps as tall rounded cards that climb to the right, each with its number; the last one solid mid-green, the others outlined. */
function processFw(c: Ctx, s: C<'process'>) {
  const n = s.steps.length
  const yh = head(c, s.title, c.M, c.M + 40, inner(c) * 0.55, { size: 108, maxH: 250 })
  const gap = n > 4 ? 28 : 40
  const cw = (inner(c) - gap * (n - 1)) / n
  const d = n > 4 ? 30 : n === 4 ? 46 : 64
  const base = yh + 44
  const pad = n > 4 ? 28 : 40
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gap)
    const top = base + (n - 1 - i) * d
    const h = c.bottom - top
    const last = i === n - 1
    if (last) solidTile(c, x, top, cw, h); else panel(c, x, top, cw, h)
    const col = last ? onTile(c) : undefined
    numeral(c, i, x + pad, top + pad - 4, cw - 2 * pad, 64, 52, col ? { color: col } : {})
    const lh = Math.min(130, textNeed(c, 'heading', [para(st.label)], cw - 2 * pad, 28) + 8)
    const ly = top + pad + 80
    sub(c, st.label, x + pad, ly, cw - 2 * pad, lh, { size: 28, caps: false, ...(col ? { color: col } : {}) })
    body(c, [para(st.detail)], x + pad, ly + lh + 12, cw - 2 * pad, top + h - pad - (ly + lh + 12), { size: 23, min: 22, ...(col ? { color: col } : {}) })
  })
}

const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
/** The heading and the takeaway at the left; the chart at the right in white, light green and mid-green. */
function chartFw(c: Ctx, s: C<'chart'>) {
  const lw = inner(c) * 0.4
  const y0 = head(c, s.title, c.M, c.M + 40, lw, { size: 108, maxH: 340 })
  const n = isPie(s) ? s.labels.length : s.series.length
  const dark = isDarkBg(c)
  const cols = [ink(c), mint(c), mix(tile(c), ink(c), 0.35), mix(ink(c), c.bodyBg, 0.5), mix(mint(c), c.bodyBg, 0.5), mix(tile(c), c.bodyBg, 0.2)]
  const cx = c.M + lw + 110
  chartEl(c, s, cx, c.M + 24, c.W - c.M - cx, c.bottom - c.M - 24, { colors: Array.from({ length: Math.max(n, 1) }, (_, i) => (dark ? cols : cols.map((x) => mix(x, ink(c), 0.1)))[i % cols.length]!), legend: n > 1 ? 'bottom' : 'none' })
  body(c, [para(s.takeaway)], c.M, y0 + 56, lw, c.bottom - (y0 + 56), { size: 26, weight: 500 })
}

/** The steps as outlined pill rows: the step's name in a solid mid-green pill at the left, its note at the right. */
function timelineFw(c: Ctx, s: C<'timeline'>) {
  const y0 = head(c, s.title, c.M, c.M + 40, inner(c) * 0.86, { size: 108, maxH: 250 }) + 52
  const n = s.steps.length
  const gap = 20
  const rh = Math.min(168, Math.floor((c.bottom - y0 - gap * (n - 1)) / n))
  const lw = Math.round(inner(c) * 0.3)
  const labelSize = rh >= 130 ? 40 : rh >= 100 ? 32 : 26
  s.steps.forEach((st, i) => {
    const y = y0 + i * (rh + gap)
    shape(c, 'none', c.M, y, inner(c), rh, { stroke: edge(c), strokeWidth: 2, radius: Math.min(R + 8, rh / 2), animate: 'card' })
    const ih = rh - 20
    shape(c, tile(c), c.M + 10, y + 10, lw, ih, { radius: ih / 2 > 44 ? 44 : ih / 2, animate: 'card' })
    text(c, 'heading', [para(st.label)], c.M + 10 + 36, y + 10, lw - 72, ih, labelSize, { weight: 500, uppercase: false, tracking: -0.5, min: 22, valign: 'middle', animate: false, color: onTile(c) })
    body(c, [para(st.detail)], c.M + lw + 80, y + 8, inner(c) - lw - 80 - 48, rh - 16, { size: 21, min: 22, valign: 'middle' })
  })
}

/** An open table inside one rounded outlined panel: no fills, the column names in light green, a pale line under every row. */
function tableFw(c: Ctx, s: C<'table'>) {
  const y0 = head(c, s.title, c.M, c.M + 40, inner(c) * 0.86, { size: 108, maxH: 250 }) + 44
  const pad = 40
  const room = c.bottom - y0 - 2 * pad
  const shares = s.header.map((_, i) => (i === 0 ? (s.header.length > 2 ? 1.4 : 1.2) : 1))
  const f = fitTable(c, s.header, s.rows, inner(c) - 2 * pad, room, { max: 34, min: 22, weights: shares })
  const ph = Math.round(f.h + 2 * pad)
  panel(c, c.M, y0, inner(c), ph)
  c.els.push({ type: 'table', id: c.id(), x: c.M + pad, y: y0 + pad, width: inner(c) - 2 * pad, height: f.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: f.f, columnWidths: f.shares, headerFill: 'none', headerColor: mint(c), rowFill: 'none', altRowFill: 'none', textColor: ink(c), borderColor: edge(c), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** Figures in round white discs of different sizes, packed in a cluster at the right; at the left the heading with what each figure is, in words. */
function metricsFw(c: Ctx, s: C<'metrics'>) {
  const n = s.metrics.length
  const lw = inner(c) * 0.4
  const y0 = head(c, s.title, c.M, c.M + 40, lw, { size: 108, maxH: 340 })
  // the details at the left: the figure's name in condensed capitals, its note under it
  const top = y0 + 52
  const room = c.bottom - top
  const rh = Math.min(190, Math.floor(room / n))
  s.metrics.forEach((m, i) => {
    const y = top + i * rh
    const hh = Math.min(70, textNeed(c, 'heading', [para(m.label)], lw, 26) + 6)
    sub(c, m.label, c.M, y, lw, hh, { size: 26, color: mint(c) })
    if (m.detail) body(c, [para(m.detail)], c.M, y + hh + 4, lw, rh - hh - 14, { size: 20, min: 22 })
  })
  const rx = Math.round(c.W * 0.47), rw = c.W - c.M - rx
  const cy = c.M + (c.bottom - c.M) / 2
  const set: Record<number, { d: number; x: number; y: number }[]> = {
    1: [{ d: 560, x: 0.5, y: 0 }],
    2: [{ d: 540, x: 0.28, y: -20 }, { d: 400, x: 0.78, y: 60 }],
    3: [{ d: 470, x: 0.26, y: -50 }, { d: 380, x: 0.8, y: -110 }, { d: 250, x: 0.66, y: 190 }],
    4: [{ d: 430, x: 0.24, y: -110 }, { d: 350, x: 0.8, y: -150 }, { d: 280, x: 0.46, y: 250 }, { d: 220, x: 0.84, y: 160 }],
  }
  const cells = set[Math.min(4, Math.max(1, n))]!
  s.metrics.slice(0, 4).forEach((m, i) => {
    const { d, x: fx, y: dy } = cells[i]!
    const bx = Math.round(rx + rw * fx - d / 2), by = Math.round(cy + dy - d / 2)
    const readsOn = (bg: string) => Math.max(...[pal(c).onPrimary, '#FFFFFF', pal(c).textPrimary, '#0B0F1A'].map((f) => contrastRatio(f, bg)))
    const fill = i === 1 && readsOn(mint(c)) >= 5 ? mint(c) : ink(c)
    shape(c, fill, bx, by, d, d, { shape: 'ellipse', animate: 'card' })
    const tc = onBg(c, fill)
    const vh = Math.round(d * 0.34)
    text(c, 'metric', [para(m.value)], bx + d * 0.14, by + d * 0.5 - vh - 2, d * 0.72, vh, Math.round(d * 0.23), { weight: 400, uppercase: false, tracking: -1, min: 30, valign: 'bottom', align: 'center', color: tc })
    text(c, 'caption', [para(m.label)], bx + d * 0.17, by + d * 0.5 + 6, d * 0.66, Math.round(d * 0.26), 20, { weight: 500, min: 18, valign: 'top', align: 'center', color: tc, animate: false })
  })
}

/** The four quadrants as soft-cornered boxes in a grid (one solid mid-green); the heading at the left, the axes named along the grid. */
function matrixFw(c: Ctx, s: C<'matrix'>) {
  const lw = inner(c) * 0.27
  solidTile(c, -140, c.H - 330, Math.round(c.W * 0.2) + 140, 330 + 140, { radius: 56, decorative: true })
  head(c, s.title, c.M, c.M + 40, lw, { size: 88, maxH: 560 })
  const gx = c.M + lw + 80
  const axisW = s.yLabel ? 56 : 0
  const axisH = s.xLabel ? 56 : 0
  const x0 = gx + axisW, w0 = c.W - c.M - x0
  const y0 = c.M, h0 = c.bottom - c.M - axisH
  const gap = 28
  const cw = (w0 - gap) / 2, ch = (h0 - gap) / 2
  const pad = 36
  s.quadrants.forEach((q, i) => {
    const x = x0 + (i % 2) * (cw + gap), y = y0 + Math.floor(i / 2) * (ch + gap)
    const solid = i === 1
    if (solid) solidTile(c, x, y, cw, ch); else panel(c, x, y, cw, ch)
    const col = solid ? onTile(c) : undefined
    const hh = Math.min(90, textNeed(c, 'heading', [para(q.heading)], cw - 2 * pad, 28) + 6)
    sub(c, q.heading, x + pad, y + pad, cw - 2 * pad, hh, { size: 28, ...(col ? { color: col } : {}) })
    body(c, paras(q.bullets, q.bullets.length > 1 ? 'bullet' : undefined), x + pad, y + pad + hh + 10, cw - 2 * pad, ch - 2 * pad - hh - 10, { size: 23, min: 22, byParagraph: true, ...(col ? { color: col } : {}) })
  })
  if (s.xLabel) text(c, 'caption', [para(s.xLabel)], x0, c.bottom - axisH + 8, w0, axisH - 8, 20, { weight: 500, min: 18, align: 'center', valign: 'middle', animate: false, color: mint(c) })
  if (s.yLabel) {
    const len = h0
    text(c, 'caption', [para(s.yLabel)], gx + axisW / 2 - len / 2 - 6, y0 + len / 2 - 24, len, 48, 20, { weight: 500, min: 18, align: 'center', valign: 'middle', rotation: -90, animate: false, color: mint(c) })
  }
}

/** Tall rounded cards that climb to the right, each carrying the person's initials; the name, role and a line about them under every card. */
function teamFw(c: Ctx, s: C<'team'>) {
  const n = s.people.length
  const tw = n > 4 ? inner(c) * 0.5 : inner(c) * 0.55
  const yh = head(c, s.title, c.M, c.M + 40, tw, { size: 108, maxH: 270 })
  const gap = n > 4 ? 28 : 44
  const cw = (inner(c) - gap * (n - 1)) / n
  const anyBio = s.people.some((p) => p.bio)
  const textH = anyBio ? 230 : 140
  const tb = c.bottom - textH
  const tops = (i: number, x: number) => {
    const target = tb - (0.52 + 0.48 * (n === 1 ? 1 : i / (n - 1))) * (tb - c.M)
    const floor = x < c.M + tw ? yh + 40 : c.M
    return Math.round(Math.max(target, floor))
  }
  s.people.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    const top = tops(i, x)
    const fill = [tile(c), mix(tile(c), ink(c), 0.22), mix(tile(c), c.bodyBg, 0.45)][i % 3]!
    shape(c, fill, x, top, cw, tb - top, { radius: R, animate: 'card' })
    const tc = onBg(c, fill)
    text(c, 'metric', [para(initialsOf(p.name))], x, top, cw, tb - top, Math.min(150, Math.round(cw * 0.42)), { weight: 400, uppercase: false, tracking: -2, min: 48, align: 'center', valign: 'middle', color: tc, animate: false })
    const nh = Math.min(80, textNeed(c, 'heading', [para(p.name)], cw, 30) + 6)
    text(c, 'heading', [para(p.name)], x, tb + 22, cw, nh, 30, { weight: 400, uppercase: false, tracking: -0.5, min: 24, valign: 'top', animate: false })
    const rh = Math.min(70, textNeed(c, 'body', [para(p.role)], cw, 20) + 4)
    body(c, [para(p.role)], x, tb + 22 + nh + 4, cw, rh, { size: 20, min: 22, weight: 600, color: mint(c) })
    if (p.bio) body(c, [para(p.bio)], x, tb + 22 + nh + 8 + rh, cw, c.bottom - (tb + 22 + nh + 8 + rh), { size: 19, min: 22, color: mix(ink(c), c.bodyBg, 0.2) })
  })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'fw-contents': { draw: agendaFw, fits: W.fits } },
    'split-image-text': { 'fw-intro': { draw: splitFw, fits: W.fits } },
    pillars: { 'fw-problem': { draw: pillarsFw, fits: W.fits } },
    comparison: { 'fw-methods': { draw: comparisonFw, fits: W.fits } },
    process: { 'fw-steps': { draw: processFw, fits: W.fits } },
    chart: { 'fw-chart': { draw: chartFw, fits: W.fits } },
    timeline: { 'fw-rows': { draw: timelineFw, fits: W.fits } },
    table: { 'fw-table': { draw: tableFw, fits: W.fits } },
    metrics: { 'fw-discs': { draw: metricsFw, fits: W.fits } },
    matrix: { 'fw-quad': { draw: matrixFw, fits: W.fits } },
    team: { 'fw-people': { draw: teamFw, fits: W.fits } },
  },
  covers: { 'fw-cover': { draw: coverFw, fits: W.fits } },
}
