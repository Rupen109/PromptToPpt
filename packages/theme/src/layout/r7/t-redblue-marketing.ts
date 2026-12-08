import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { chartEl, inkOn, inner, mix, n2, pal, para, shape, text, textNeed, type Cover, type Ctx, type R5Set } from './kit'
import { swotParts } from '../families'
import { fitTable } from '../table-fit'
import { readableOn } from '../../color'
import { estimateLines, textWidth } from '../../text-metrics'

/**
 * Round 7, Marketing (docs/TEMPLATE_REDESIGN_PLAN.md "Round 7"): the compositions of one template, none shared with any other.
 *  · RED AND BLUE (light)  swl-*  a marketing strategy on warm cream: enormous heavy capitals in two colours (the first line red, the second navy, set tight), a huge pale-grey brush
 *    swirl behind every slide (a different run of it on each), a small dark tag tilted across the heading, open text in dark grey with no boxes, rounded photographs.
 *  · the cover: the two-colour title centred over the swirl, the tag across its two lines, the organisation and the presenter in the corners; the section: the same, calmer;
 *    the closing: the words on one line, navy then red, with the contact lines under them.
 * Every colour is taken from the design and checked against what is really behind it (`pick`, `inkOn`), so each composition also reads in any other template. All need a wide
 * (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
const wide = (c: Ctx) => c.W >= c.H * 1.6
const R = Math.round
const even = (x: number) => Math.round(x / 2) * 2

// ── colours ─────────────

const CREAM = (c: Ctx) => c.bodyBg
/** the first of the design's colours that reads at `need` on `bg` (else the nearest readable colour) */
const pick = (c: Ctx, order: string[], bg: string, need: number) => order.find((x) => mixOk(x, bg, need)) ?? readableOn(bg, [...order, pal(c).textPrimary, '#FFFFFF', '#0B0F1A'], need)
const mixOk = (x: string, bg: string, need: number) => readableOn(bg, [x], need) === x
const RED = (c: Ctx, bg = CREAM(c), need = 3) => pick(c, [pal(c).accent, pal(c).secondary, pal(c).primary], bg, need)
const NAVY = (c: Ctx, bg = CREAM(c), need = 3) => pick(c, [pal(c).primary, pal(c).accent, pal(c).secondary], bg, need)
/** the swirl: barely different from the ground */
const SWIRL = (c: Ctx) => mix(CREAM(c), pal(c).textPrimary, 0.055)
/** a soft navy wash for panels and tiles */
const WASH = (c: Ctx) => mix(CREAM(c), NAVY(c), 0.1)
const TAG = (c: Ctx) => mix(pal(c).textSecondary, pal(c).textPrimary, 0.45)
const GREY = (c: Ctx) => mix(CREAM(c), pal(c).textPrimary, 0.16)

// ── the swirl: a thick brush stroke along a smooth curve, drawn as one polygon ─────────────

type Pt = [number, number]
const SWIRLS: Record<number, { pts: Pt[]; t: number }> = {
  // a big loop that climbs from the lower left, folds over and runs off to the right
  0: { pts: [[-0.08, 0.62], [0.06, 0.44], [0.17, 0.3], [0.26, 0.42], [0.27, 0.62], [0.2, 0.8], [0.12, 0.9], [0.14, 1.08]], t: 190 },
  1: { pts: [[0.28, -0.1], [0.3, 0.14], [0.4, 0.28], [0.52, 0.22], [0.55, 0.06], [0.64, -0.04], [0.78, 0.08], [0.84, 0.3], [0.96, 0.4], [1.1, 0.34]], t: 170 },
  2: { pts: [[-0.1, 0.2], [0.08, 0.1], [0.2, 0.2], [0.18, 0.4], [0.08, 0.55], [0.12, 0.78], [0.3, 0.9], [0.5, 0.84], [0.62, 0.66], [0.8, 0.62], [1.1, 0.7]], t: 180 },
  3: { pts: [[0.78, -0.1], [0.74, 0.14], [0.88, 0.3], [0.98, 0.44], [0.8, 0.56], [0.64, 0.7], [0.7, 0.9], [0.84, 1.1]], t: 200 },
}
/** a Catmull-Rom curve through the points, sampled evenly */
function curve(pts: Pt[], n: number): Pt[] {
  const g = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))]!
  const out: Pt[] = []
  const segs = pts.length - 1
  for (let k = 0; k < n; k++) {
    const u = (k / (n - 1)) * segs
    const i = Math.min(segs - 1, Math.floor(u)), f = u - i
    const [p0, p1, p2, p3] = [g(i - 1), g(i), g(i + 1), g(i + 2)]
    const at = (a: number, b: number, d: number, e: number) => 0.5 * (2 * b + (-a + d) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (-a + 3 * b - 3 * d + e) * f * f * f)
    out.push([at(p0[0], p1[0], p2[0], p3[0]), at(p0[1], p1[1], p2[1], p3[1])])
  }
  return out
}
function swirl(c: Ctx, which: number) {
  const s = SWIRLS[which % 4]!
  const mid = curve(s.pts, 31).map(([x, y]) => [x * c.W, y * c.H] as Pt)
  const left: Pt[] = [], right: Pt[] = []
  mid.forEach(([x, y], i) => {
    const a = mid[Math.max(0, i - 1)]!, b = mid[Math.min(mid.length - 1, i + 1)]!
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1
    const nx = -dy / len, ny = dx / len, h = s.t / 2
    left.push([x + nx * h, y + ny * h])
    right.push([x - nx * h, y - ny * h])
  })
  const cl = (v: number) => Math.max(0, Math.min(1, v))
  const points = [...left, ...right.reverse()].map(([x, y]) => [cl(x / c.W), cl(y / c.H)] as Pt)
  shape(c, SWIRL(c), 0, 0, c.W, c.H, { shape: 'polygon', points, decorative: true })
}

// ── words ─────────────

const paras = (t: string | string[], list?: 'bullet') => (Array.isArray(t) ? t : [t]).map((x) => para(x, list))
const BODY = 'textSecondary'
type WOpts = { color?: string; list?: 'bullet'; weight?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center' | 'right'; gap?: number }
const words = (c: Ctx, t: string | string[], x: number, y: number, w: number, h: number, size: number, o: WOpts = {}) => {
  const el = text(c, 'body', paras(t, o.list), x, y, w, h, size, { color: o.color ?? BODY, min: 20, valign: o.valign ?? 'top', align: o.align ?? 'left', animate: false, ...(o.weight ? { weight: o.weight } : {}), ...(o.list ? { byParagraph: true } : {}) })
  if (o.gap !== undefined) el.paraGap = o.gap
  return el
}
const wordsNeed = (c: Ctx, t: string | string[], w: number, size: number, list?: 'bullet') => textNeed(c, 'body', paras(t, list), w, size) + 4
/** a bold name (a step, a figure, a column) in the dark text colour */
const label = (c: Ctx, t: string, x: number, y: number, w: number, h: number, size: number, color: string, align: 'left' | 'center' | 'right' = 'left', valign: 'top' | 'middle' = 'top') =>
  text(c, 'heading', [para(t)], x, y, w, h, size, { color, min: 20, align, valign, animate: false, uppercase: false, tracking: 0, weight: 700 })
const labelNeed = (c: Ctx, t: string, w: number, size: number) => textNeed(c, 'heading', [para(t)], w, size) + 6
/** a small spaced capital line */
const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, size: number, o: { align?: 'left' | 'center' | 'right'; weight?: number; color?: string; valign?: 'top' | 'middle' | 'bottom' } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, size, { color: o.color ?? BODY, uppercase: true, tracking: 2, weight: o.weight ?? 500, min: 18, align: o.align ?? 'left', valign: o.valign ?? 'top', animate: false })
const capsSize = (size: number) => Math.min(32, Math.max(size, even(size * 1.25)))
const partsOf = (sub: string | undefined) => (sub ?? '').split(/\s+[·|•]\s+/).map((t) => t.trim()).filter(Boolean)

// ── the heading: heavy capitals, the first line red and the second navy ─────────────

const LH = 0.94
const SIZES = [236, 204, 176, 152, 132, 116, 100, 88, 76, 66, 58, 50, 44]
const upTo = (max: number) => SIZES.filter((f) => f <= max)
/** the capitals' metric options (the design's heading font, as the slide draws it) */
const hopts = (c: Ctx) => ({ font: c.theme.fonts.heading, uppercase: true, tracking: c.style.headingTracking, weight: c.style.headingWeight })
interface Head { lines: string[]; size: number; h: number; w: number; lineW: number[] }
/** the title cut into one or two lines of about the same length (one line for `one`) */
function cutLines(t: string, one: boolean): string[] {
  const w = t.trim().split(/\s+/)
  if (one || w.length < 2) return [w.join(' ')]
  let best = 1, gap = Infinity
  for (let i = 1; i < w.length; i++) {
    const a = w.slice(0, i).join(' ').length, b = w.slice(i).join(' ').length
    const d = Math.abs(a - b) + (a > b ? 1 : 0)
    if (d < gap) { gap = d; best = i }
  }
  return [w.slice(0, best).join(' '), w.slice(best).join(' ')]
}
/** the largest of `sizes` at which the lines fit the width and `maxH` */
function headGeo(c: Ctx, t: string, w: number, maxH: number, sizes: number[], one = false): Head {
  const lines = cutLines(t, one)
  const o = hopts(c)
  const longest = Math.max(...t.split(/\s+/).map((x) => textWidth(x, 100, o) / 100))
  const at = (size: number): Head => {
    const rows = lines.map((l) => Math.max(1, estimateLines(l, size, w, o)))
    return { lines, size, h: R(rows.reduce((a, b) => a + b, 0) * size * LH) + 8, w, lineW: lines.map((l) => Math.min(w, textWidth(l, size, o))) }
  }
  const size = sizes.find((f) => longest * f <= w && at(f).h <= maxH) ?? sizes[sizes.length - 1]!
  return at(size)
}
/** draws the heading on `bg`; a one-word or single-line heading is navy (or navy then red on one line), a two-line heading red over navy */
function head(c: Ctx, g: Head, x: number, y: number, bg: string, align: 'left' | 'center' = 'left', one = false) {
  const red = RED(c, bg), navy = NAVY(c, bg)
  const ps: Para = one && g.lines.length === 1
    ? (() => {
        const w = g.lines[0]!.split(' ')
        const k = w.length < 2 ? w.length : Math.ceil(w.length / 2)
        return [{ runs: [{ text: w.slice(0, k).join(' ') + (k < w.length ? ' ' : ''), color: navy }, ...(k < w.length ? [{ text: w.slice(k).join(' '), color: red }] : [])] }]
      })()
    : g.lines.map((l, i) => ({ runs: [{ text: l, color: g.lines.length > 1 && i === 0 ? red : navy }] }))
  const el = text(c, 'title', ps, x, y, g.w, g.h, g.size, { color: navy, lineHeight: LH, valign: 'top', align, min: g.size, uppercase: true, tracking: c.style.headingTracking, weight: c.style.headingWeight })
  el.paraGap = 0
  return el
}
/** the x of a heading line's left edge */
const lineX = (g: Head, i: number, x: number, align: 'left' | 'center') => (align === 'center' ? x + R((g.w - g.lineW[i]!) / 2) : x)

// ── the tilted tag ─────────────

/** a small dark tag turned a few degrees, centred on (cx, cy) */
function tag(c: Ctx, t: string, cx: number, cy: number, size = 26, rot = -4) {
  const fs = capsSize(size)
  const w = R(textWidth(t, fs, { font: c.theme.fonts.heading, uppercase: true, tracking: 2, weight: 800 }) + 2 * 34 + 8)
  const h = R(fs * 2.1)
  const fill = TAG(c)
  shape(c, fill, R(cx - w / 2), R(cy - h / 2), w, h, { radius: 6, rotation: rot, animate: false })
  text(c, 'caption', [para(t)], R(cx - w / 2), R(cy - h / 2), w, h, size, { color: inkOn(c, fill, 7), uppercase: true, tracking: 2, weight: 800, align: 'center', valign: 'middle', min: 18, rotation: rot, animate: false })
}

/** the tag over the end of the heading's first line, just above the capitals */
const headTag = (c: Ctx, g: Head, x: number, y: number, t: string, rot = -4, size = 24) => tag(c, t, x + Math.min(g.w - 160, R(g.lineW[0]! * 0.9)), y - 48, size, rot)

// ── pictures ─────────────

type Pic = { src?: string | undefined; alt: string; prompt?: string | undefined; attribution?: { source: string; license: string; url?: string | undefined } | undefined }
function pic(c: Ctx, p: Pic, x: number, y: number, w: number, h: number, o: { radius?: number; focus?: { x: number; y: number }; zoom?: number; border?: number; delay?: number } = {}) {
  c.els.push({
    type: 'image', id: c.id(), x, y, width: w, height: h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, alt: p.alt, fit: 'cover', clip: 'none', radius: o.radius ?? 26,
    ...(p.src ? { src: p.src } : {}), ...(p.prompt ? { prompt: p.prompt } : {}), ...(p.attribution ? { attribution: p.attribution } : {}),
    ...(o.focus ? { focus: o.focus } : {}), ...(o.zoom ? { zoom: o.zoom } : {}), ...(o.border ? { border: { color: CREAM(c), width: o.border } } : {}),
    animation: { type: 'fade-up', delay: o.delay ?? 0, duration: 800 },
  } as never)
}
const contentPic = (s: C<'split-image-text'>): Pic => ({ src: s.imageUrl, alt: s.imageAlt, prompt: s.imagePrompt, attribution: s.imageAttribution })

// ═══════════════════════════ COVERS ═══════════════════════════

/** The cover: the swirl; the title in two colours centred, the tag across its two lines; the organisation and the presenter in the corners, the tagline over the title and a line under it. */
function coverSwl(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  const bg = CREAM(c)
  const closing = kind === 'thank-you'
  const section = kind === 'section-divider'
  swirl(c, closing ? 2 : section ? 3 : 0)
  const parts = partsOf(s.subtitle)
  const org = !closing && parts.length >= 2 ? parts[0] : undefined
  const tagline = !closing && parts.length >= 3 ? parts[1] : undefined
  const under: string | string[] | undefined = closing ? (parts.length ? parts : undefined) : parts.length === 0 ? undefined : parts.length === 1 ? parts[0] : parts.length === 2 ? parts[1] : parts[2]
  const foot = closing ? [] : parts.slice(3)
  const tw = c.W - 2 * 150
  const lineSize = 30
  const underW = Math.min(tw, 1300)
  const uh = under ? wordsNeed(c, under, underW, closing ? 26 : 24) + 6 : 0
  const th = tagline ? capsSize(26) + 14 : 0
  const TAGROW = 92
  const room = c.H - 2 * 150 - TAGROW - (uh ? uh + 40 : 0) - (th ? th + 36 : 0)
  const g = headGeo(c, s.title, tw, Math.max(260, room), upTo(closing ? 220 : section ? 200 : 236), closing)
  const total = th + (th ? 36 : 0) + TAGROW + g.h + (uh ? 40 + uh : 0)
  let y = R((c.H - total) / 2)
  if (org) caps(c, org, c.M, 64, R(c.W * 0.4), 40, 22)
  if (tagline) { caps(c, tagline, 150, y, tw, th, 26, { align: 'center', weight: 500 }); y += th + 36 }
  const hx = 150
  const mid = c.W / 2
  // the tag sits on its own row above the title, clear of the letters
  tag(c, closing ? 'GET IN TOUCH' : section ? 'UP NEXT' : 'THE PLAN', mid, y + 34, lineSize, -4)
  y += TAGROW
  head(c, g, hx, y, bg, 'center', closing)
  if (under) words(c, under, mid - underW / 2, y + g.h + 40, underW, uh, closing ? 26 : 24, { align: 'center', color: inkOn(c, bg, 7) })
  if (foot.length) {
    const left = foot[0]!, right = foot.length > 1 ? foot.slice(1).join(' · ') : ''
    const ww = R(c.W * 0.4)
    text(c, 'caption', [para(left)], c.M, c.H - 64 - 50, ww, 50, 24, { color: 'textPrimary', weight: 700, min: 18, valign: 'bottom', animate: false })
    if (right) text(c, 'caption', [para(right)], c.W - c.M - ww, c.H - 64 - 50, ww, 50, 24, { color: 'textPrimary', weight: 700, align: 'right', min: 18, valign: 'bottom', animate: false })
  }
}
const coversWide = wide

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The feature (picture slide): short text gets the big heading, the words and a framed picture at the right; longer text puts a lead paragraph at the top right, the rest under the heading and a big and a small picture below. */
function featureGeo(c: Ctx, s: C<'split-image-text'>) {
  const rich = s.bullets.length >= 4
  const top = c.M + 50
  if (!rich) {
    const lw = R(c.W * 0.5) - c.M - 20
    const g = headGeo(c, s.title, lw, 330, upTo(170))
    const room = c.H - 2 * c.M - g.h - 40
    const size = [30, 28, 26, 24, 22, 20, 18, 16].find((f) => wordsNeed(c, s.bullets, lw, f) <= room) ?? 16
    return { rich, lw, g, top, size, need: wordsNeed(c, s.bullets, lw, size), room, ok: wordsNeed(c, s.bullets, lw, 16) <= room }
  }
  const lw = 900
  const g = headGeo(c, s.title, lw, 250, upTo(130))
  const lead = s.bullets[0]!, rest = s.bullets.slice(1)
  const rx = 1000, rw = c.W - c.M - rx
  const leadSize = [28, 26, 24, 22, 20, 18, 16].find((f) => wordsNeed(c, lead, rw, f) <= 180) ?? 16
  const restTop = top + g.h + 30
  const room = 706 - restTop
  const size = [28, 26, 24, 22, 20, 18, 16].find((f) => wordsNeed(c, rest, lw, f) <= room) ?? 16
  return { rich, lw, g, top, lead, rest, rx, rw, leadSize, restTop, size, need: wordsNeed(c, rest, lw, size), room, ok: wordsNeed(c, rest, lw, 16) <= room && wordsNeed(c, lead, rw, 16) <= 200 }
}
function featureSwl(c: Ctx, s: C<'split-image-text'>) {
  const g = featureGeo(c, s)
  const bg = CREAM(c)
  const p = contentPic(s)
  if (!g.rich) {
    swirl(c, 1)
    const fx = R(c.W * 0.58), fy = c.M + 10, fw = c.W - c.M - fx, fh = c.H - 2 * c.M - 20
    pic(c, p, fx, fy, fw, fh, { radius: 8, border: 10, focus: { x: 0.5, y: 0.45 } })
    const total = g.g.h + 40 + g.need
    let y = c.M + R(Math.max(0, c.H - 2 * c.M - total) * 0.5)
    head(c, g.g, c.M, y, bg)
    headTag(c, g.g, c.M, y, 'IN FOCUS')
    y += g.g.h + 40
    words(c, s.bullets, c.M, y, g.lw, g.need, g.size, { color: inkOn(c, bg, 7), gap: 0.6 })
    return
  }
  swirl(c, 0)
  const geo = g as Extract<typeof g, { rich: true }>
  const bx = 1000, by = 330, bw = c.W - c.M - bx, bh = c.H - 60 - by
  pic(c, p, bx, by, bw, bh, { radius: 30, focus: { x: 0.5, y: 0.45 } })
  pic(c, p, 700, 726, 270, 254, { radius: 30, zoom: 2.2, focus: { x: 0.25, y: 0.6 }, border: 10, delay: 200 })
  head(c, geo.g, c.M, geo.top, bg)
  headTag(c, geo.g, c.M, geo.top, 'IN FOCUS', -5)
  words(c, geo.lead, geo.rx, geo.top + 20, geo.rw, wordsNeed(c, geo.lead, geo.rw, geo.leadSize), geo.leadSize, { color: inkOn(c, bg, 7) })
  words(c, geo.rest, c.M, geo.restTop, geo.lw, geo.need, geo.size, { color: inkOn(c, bg, 7), gap: 0.6 })
}
const featureFits = (c: Ctx, s: C<'split-image-text'>) => wide(c) && featureGeo(c, s).ok

/** The objectives: the heading centred in one colour; each pillar a soft navy tile with a big number, its name bold under it and its words centred. */
function objectivesGeo(c: Ctx, s: C<'pillars'>) {
  const g = headGeo(c, s.title, c.W - 2 * 200, 200, upTo(176))
  const ih = s.intro ? wordsNeed(c, s.intro, 1200, 24) : 0
  const n = s.pillars.length, gap = 56
  const cw = (inner(c) - gap * (n - 1)) / n, pad = 20
  const y0 = c.M + g.h + (ih ? 14 + ih : 0) + 50
  const room = c.H - c.M * 0.7 - y0
  const tile = Math.min(250, R(cw * 0.7))
  const col = (p: C<'pillars'>['pillars'][number], f: number) => tile + 24 + labelNeed(c, p.heading, cw - 2 * pad, f + 10) + 8 + wordsNeed(c, p.detail, cw - 2 * pad, f)
  const size = [28, 26, 24, 22, 20, 18, 16].find((f) => s.pillars.every((p) => col(p, f) <= room)) ?? 16
  return { g, ih, n, gap, cw, pad, y0, room, tile, col, size, ok: s.pillars.every((p) => col(p, 16) <= room) }
}
function objectivesSwl(c: Ctx, s: C<'pillars'>) {
  const g = objectivesGeo(c, s)
  const bg = CREAM(c)
  swirl(c, 2)
  head(c, g.g, 200, c.M, bg, 'center')
  if (s.intro) words(c, s.intro, R(c.W / 2 - 600), c.M + g.g.h + 14, 1200, g.ih, 24, { align: 'center', color: inkOn(c, bg, 7) })
  const tallest = Math.max(...s.pillars.map((p) => g.col(p, g.size)))
  const y = g.y0 + R(Math.max(0, g.room - tallest) * 0.3)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (g.cw + g.gap), cx = x + R((g.cw - g.tile) / 2)
    const wash = WASH(c)
    shape(c, wash, cx, y, g.tile, g.tile, { radius: 26, animate: 'card' })
    text(c, 'metric', [para(n2(i))], cx, y, g.tile, g.tile, R(g.tile * 0.46), { color: i % 2 ? RED(c, wash) : NAVY(c, wash), align: 'center', valign: 'middle', min: 40, animate: false, lineHeight: 1.0 })
    const w = g.cw - 2 * g.pad
    const hh = labelNeed(c, p.heading, w, g.size + 10)
    label(c, p.heading, x + g.pad, y + g.tile + 24, w, hh, g.size + 10, inkOn(c, bg, 7), 'center')
    words(c, p.detail, x + g.pad, y + g.tile + 24 + hh + 8, w, wordsNeed(c, p.detail, w, g.size), g.size, { align: 'center', color: inkOn(c, bg, 7) })
  })
}
const objectivesFits = (c: Ctx, s: C<'pillars'>) => wide(c) && objectivesGeo(c, s).ok

/** a "Key: value" line splits at its first colon */
const splitKV = (t: string): [string, string] | null => {
  const m = /^([^:]{1,26}):\s*(.+)$/.exec(t)
  return m ? [m[1]!.trim(), m[2]!.trim()] : null
}
/** The comparison (target market): the heading at the top left with the tag; the left side bold with its lines (a key and its value in two columns), the right side on a soft navy panel. */
function targetGeo(c: Ctx, s: C<'comparison'>) {
  const lw = 960
  const g = headGeo(c, s.title, lw, 280, upTo(130))
  const px = 1040, pw = c.W - c.M - px
  const lx = c.M, lcw = 900
  const y0 = c.M + 40 + g.h + 30
  const room = c.H - c.M - y0
  const kv = s.left.bullets.map(splitKV)
  const allKv = kv.every((x) => x)
  const keyW = allKv ? Math.min(360, Math.max(...kv.map((x) => textWidth(x![0], 48, { font: c.theme.fonts.body, weight: 600 }))) + 30) : 0
  const GAP = 20
  const rowNeed = (f: number) => (allKv
    ? kv.reduce((a, x) => a + Math.max(wordsNeed(c, x![0], keyW, f), wordsNeed(c, ': ' + x![1], lcw - keyW, f)) + GAP, 0)
    : wordsNeed(c, s.left.bullets, lcw, f, 'bullet'))
  const lh = labelNeed(c, s.left.heading, lcw, 40)
  const SZ = [36, 34, 32, 30, 28, 26, 24, 22, 20, 18, 16]
  const lsize = SZ.find((f) => lh + 22 + rowNeed(f) <= room) ?? 16
  const prh = labelNeed(c, s.right.heading, pw - 120, 40)
  const pRoom = c.H - 2 * c.M - 160 - prh - 22
  const rsize = SZ.find((f) => wordsNeed(c, s.right.bullets, pw - 120, f, 'bullet') <= pRoom) ?? 16
  return { g, px, pw, lx, lcw, y0, room, kv, allKv, keyW, rowNeed, lh, lsize, prh, rsize, GAP, ok: lh + 22 + rowNeed(16) <= room && wordsNeed(c, s.right.bullets, pw - 120, 16, 'bullet') <= pRoom }
}
function targetSwl(c: Ctx, s: C<'comparison'>) {
  const g = targetGeo(c, s)
  const bg = CREAM(c)
  swirl(c, 3)
  const wash = WASH(c)
  // the soft panel runs the full height at the right; its words sit in the middle of it, and the left side's words in the middle of the room under the heading
  shape(c, wash, g.px, c.M, g.pw, c.H - 2 * c.M, { radius: 30, animate: 'card' })
  head(c, g.g, c.M, c.M + 40, bg)
  headTag(c, g.g, c.M, c.M + 40, 'WHO IT IS FOR', -5)
  const ink = inkOn(c, bg, 7)
  const leftH = g.lh + 22 + g.rowNeed(g.lsize)
  let y = g.y0 + R(Math.max(0, g.room - leftH) * 0.5)
  label(c, s.left.heading, g.lx, y, g.lcw, g.lh, 40, NAVY(c, bg, 4.5))
  y += g.lh + 22
  if (g.allKv) {
    g.kv.forEach((x) => {
      const h = Math.max(wordsNeed(c, x![0], g.keyW, g.lsize), wordsNeed(c, ': ' + x![1], g.lcw - g.keyW, g.lsize))
      words(c, x![0], g.lx, y, g.keyW, h, g.lsize, { color: ink, weight: 600 })
      words(c, ': ' + x![1], g.lx + g.keyW, y, g.lcw - g.keyW, h, g.lsize, { color: ink })
      y += h + g.GAP
    })
  } else words(c, s.left.bullets, g.lx, y, g.lcw, wordsNeed(c, s.left.bullets, g.lcw, g.lsize, 'bullet'), g.lsize, { list: 'bullet', color: ink, gap: 0.5 })
  const ink2 = inkOn(c, wash, 7)
  const need = g.prh + 22 + wordsNeed(c, s.right.bullets, g.pw - 120, g.rsize, 'bullet')
  let py = c.M + R((c.H - 2 * c.M - need) / 2)
  label(c, s.right.heading, g.px + 60, py, g.pw - 120, g.prh, 40, RED(c, wash, 4.5))
  py += g.prh + 22
  words(c, s.right.bullets, g.px + 60, py, g.pw - 120, wordsNeed(c, s.right.bullets, g.pw - 120, g.rsize, 'bullet'), g.rsize, { list: 'bullet', color: ink2, gap: 0.5 })
}
const targetFits = (c: Ctx, s: C<'comparison'>) => wide(c) && targetGeo(c, s).ok

/** The review (SWOT): the heading with the tag at the top left; four open blocks in two rows, each with a letter in a navy or red disc, its name in bold and its lines. */
function reviewGeo(c: Ctx, s: C<'swot'>) {
  const g = headGeo(c, s.title, 1400, 240, upTo(120))
  const y0 = c.M + 40 + g.h + 40
  const gap = 70, cw = (inner(c) - gap) / 2
  const rowH = (c.bottom - y0 - 30) / 2
  const parts = swotParts(s)
  const tw = cw - 150
  const need = (p: (typeof parts)[number], f: number) => labelNeed(c, p.heading, tw, 34) + 8 + wordsNeed(c, p.bullets, tw, f, 'bullet')
  const size = [28, 26, 24, 22, 20, 18, 16].find((f) => parts.every((p) => need(p, f) <= rowH)) ?? 16
  return { g, y0, gap, cw, rowH, parts, tw, need, size, ok: parts.every((p) => need(p, 16) <= rowH) }
}
function reviewSwl(c: Ctx, s: C<'swot'>) {
  const g = reviewGeo(c, s)
  const bg = CREAM(c)
  swirl(c, 1)
  head(c, g.g, c.M, c.M + 40, bg)
  headTag(c, g.g, c.M, c.M + 40, 'THE LANDSCAPE')
  g.parts.forEach((p, i) => {
    const col = i % 2, row = Math.floor(i / 2)
    const x = c.M + col * (g.cw + g.gap), y = g.y0 + row * (g.rowH + 30)
    const fill = i % 2 === 0 ? NAVY(c, bg, 4.5) : RED(c, bg, 4.5)
    shape(c, fill, x, y, 110, 110, { shape: 'ellipse', animate: 'card' })
    text(c, 'metric', [para(String.fromCodePoint(p.heading.codePointAt(0) ?? 83).toUpperCase())], x, y, 110, 110, 56, { color: inkOn(c, fill, 4.5), align: 'center', valign: 'middle', min: 36, animate: false, lineHeight: 1.0 })
    const hh = labelNeed(c, p.heading, g.tw, 34)
    label(c, p.heading, x + 150, y, g.tw, hh, 34, fill)
    words(c, p.bullets, x + 150, y + hh + 8, g.tw, wordsNeed(c, p.bullets, g.tw, g.size, 'bullet'), g.size, { list: 'bullet', color: inkOn(c, bg, 7), gap: 0.35 })
  })
}
const reviewFits = (c: Ctx, s: C<'swot'>) => wide(c) && reviewGeo(c, s).ok

/** The figures: the heading at the top left with the tag; each figure huge in red or navy, its name bold and its words under it, columns split by thin lines. */
function figuresGeo(c: Ctx, s: C<'metrics'>) {
  const g = headGeo(c, s.title, 1400, 300, upTo(150))
  const n = s.metrics.length, gap = 60
  const cw = (inner(c) - gap * (n - 1)) / n
  const y0 = c.M + 40 + g.h + 60
  const vh = n >= 4 ? 150 : 190
  const vsize = (m: C<'metrics'>['metrics'][number]) => Math.max(44, Math.min(n >= 4 ? 130 : 170, Math.floor((cw - 20) / (0.74 * Math.max(3, [...m.value].length)))))
  const col = (m: C<'metrics'>['metrics'][number], f: number) => vh + 18 + labelNeed(c, m.label, cw - 20, f + 10) + (m.detail ? 8 + wordsNeed(c, m.detail, cw - 20, f) : 0)
  const room = c.bottom - y0
  const size = [28, 26, 24, 22, 20, 18, 16].find((f) => s.metrics.every((m) => col(m, f) <= room)) ?? 16
  return { g, n, gap, cw, y0, vh, vsize, col, room, size, ok: s.metrics.every((m) => col(m, 16) <= room) }
}
function figuresSwl(c: Ctx, s: C<'metrics'>) {
  const g = figuresGeo(c, s)
  const bg = CREAM(c)
  swirl(c, 0)
  head(c, g.g, c.M, c.M + 40, bg)
  headTag(c, g.g, c.M, c.M + 40, 'BY THE NUMBERS')
  const tall = Math.max(...s.metrics.map((m) => g.col(m, g.size)))
  const y = g.y0 + R(Math.max(0, g.room - tall) * 0.5)
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (g.cw + g.gap)
    if (i > 0) shape(c, GREY(c), x - g.gap / 2 - 1, y, 3, tall, { decorative: true })
    text(c, 'metric', [para(m.value)], x, y, g.cw - 20, g.vh, g.vsize(m), { color: i % 2 ? NAVY(c, bg) : RED(c, bg), valign: 'bottom', min: 40, lineHeight: 1.0, weight: 800 })
    const lh = labelNeed(c, m.label, g.cw - 20, g.size + 10)
    label(c, m.label, x, y + g.vh + 18, g.cw - 20, lh, g.size + 10, inkOn(c, bg, 7))
    if (m.detail) words(c, m.detail, x, y + g.vh + 18 + lh + 8, g.cw - 20, wordsNeed(c, m.detail, g.cw - 20, g.size), g.size, { color: inkOn(c, bg, 7) })
  })
}
const figuresFits = (c: Ctx, s: C<'metrics'>) => wide(c) && figuresGeo(c, s).ok

/** chart colours: red, navy, a mid grey-blue, a soft red, a soft navy */
const chartColors = (c: Ctx, n: number) => [RED(c), NAVY(c), mix(NAVY(c), CREAM(c), 0.45), mix(RED(c), CREAM(c), 0.5), mix(NAVY(c), CREAM(c), 0.7), pal(c).textSecondary].slice(0, Math.max(1, n))
const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
/** The chart: the heading at the top left with the tag; the chart on the cream at the left; the takeaway on a navy panel at the right. */
function chartGeo(c: Ctx, s: C<'chart'>) {
  const g = headGeo(c, s.title, 1500, 200, upTo(96), true)
  const lw = R(c.W * 0.66) - c.M
  const rx = R(c.W * 0.72), rw = c.W - c.M - rx, pad = 40
  const y0 = c.M + 30 + g.h + 24
  const panel = NAVY(c, CREAM(c), 4.5)
  const note = (f: number) => wordsNeed(c, s.takeaway, rw - 2 * pad, f) + 2 * pad
  const room = c.bottom - y0
  const size = [28, 26, 24, 22, 20, 18].find((f) => note(f) <= room) ?? 18
  return { g, lw, rx, rw, pad, y0, panel, note, room, size, ok: note(18) <= room }
}
function chartSwl(c: Ctx, s: C<'chart'>) {
  const g = chartGeo(c, s)
  const bg = CREAM(c)
  swirl(c, 2)
  head(c, g.g, c.M, c.M + 30, bg, 'left', true)
  headTag(c, g.g, c.M, c.M + 30, 'THE DATA')
  const n = isPie(s) ? s.labels.length : s.series.length
  chartEl(c, s, c.M, g.y0, g.lw, c.bottom - g.y0, { colors: chartColors(c, n), legend: isPie(s) ? 'right' : n > 1 ? 'bottom' : 'none' })
  const nh = Math.min(g.room, Math.max(g.note(g.size), 320))
  const ny = g.y0 + R((g.room - nh) / 2)
  shape(c, g.panel, g.rx, ny, g.rw, nh, { radius: 30, animate: 'card' })
  words(c, s.takeaway, g.rx + g.pad, ny + g.pad, g.rw - 2 * g.pad, nh - 2 * g.pad, g.size, { color: inkOn(c, g.panel, 7), weight: 600, valign: 'middle' })
}
const chartFits = (c: Ctx, s: C<'chart'>) => wide(c) && chartGeo(c, s).ok

/** the table's own text size and column widths (the shared measure, layout/table-fit.ts) */
function tableFit(c: Ctx, s: C<'table'>, room: number, width: number) {
  const shares = s.header.map((_, i) => Math.pow(Math.min(40, Math.max(8, ...[s.header, ...s.rows].map((r) => (r[i] ?? '').length))), 0.8))
  const t = fitTable(c, s.header, s.rows, width, room, { max: 38, min: 18, weights: shares })
  return { h: t.h, fontSize: t.f, columnWidths: t.shares }
}
/** The table: the heading at the top left with the tag; a navy-tinted header row, thin light lines, no fills. */
function tableSwl(c: Ctx, s: C<'table'>) {
  const bg = CREAM(c)
  swirl(c, 3)
  const g = headGeo(c, s.title, 1500, 240, upTo(120))
  head(c, g, c.M, c.M + 30, bg)
  headTag(c, g, c.M, c.M + 30, 'IN DETAIL')
  const y = c.M + 30 + g.h + 40
  const room = c.bottom - y
  const f = tableFit(c, s, room, inner(c))
  const wash = WASH(c)
  c.els.push({
    type: 'table', id: c.id(), x: c.M, y: y + R(Math.max(0, room - f.h) * 0.25), width: inner(c), height: f.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: f.fontSize, columnWidths: f.columnWidths,
    headerFill: wash, headerColor: NAVY(c, wash, 4.5), rowFill: 'none', altRowFill: 'none', textColor: inkOn(c, bg, 7), borderColor: GREY(c),
    animation: { type: 'fade-up', delay: 150, duration: 600 },
  } as never)
}

/** The steps: the heading at the top left with the tag; each step a small dark tag tilted a little (its number), its name bold in navy and its words under it. */
function stepsGeo(c: Ctx, s: C<'process'>) {
  const g = headGeo(c, s.title, 1500, 280, upTo(130))
  const n = s.steps.length
  const cw = inner(c) / n, tw = cw - 50
  const y0 = c.M + 30 + g.h + 70
  const col = (st: C<'process'>['steps'][number], f: number) => 90 + 28 + labelNeed(c, st.label, tw, f + 12) + 8 + wordsNeed(c, st.detail, tw, f)
  const room = c.bottom - y0
  const size = [28, 26, 24, 22, 20, 18, 16].find((f) => s.steps.every((st) => col(st, f) <= room)) ?? 16
  return { g, n, cw, tw, y0, col, room, size, ok: s.steps.every((st) => col(st, 16) <= room) }
}
function stepsSwl(c: Ctx, s: C<'process'>) {
  const g = stepsGeo(c, s)
  const bg = CREAM(c)
  swirl(c, 1)
  head(c, g.g, c.M, c.M + 30, bg)
  headTag(c, g.g, c.M, c.M + 30, 'THE APPROACH')
  const tall = Math.max(...s.steps.map((st) => g.col(st, g.size)))
  const y = g.y0 + R(Math.max(0, g.room - tall) * 0.3)
  const line = GREY(c)
  shape(c, line, c.M, y + 44, inner(c), 4, { decorative: true })
  s.steps.forEach((st, i) => {
    const x = c.M + i * g.cw
    tag(c, 'STEP ' + (i + 1), x + 92, y + 46, 24, i % 2 ? 3 : -3)
    const lh = labelNeed(c, st.label, g.tw, g.size + 12)
    label(c, st.label, x, y + 118, g.tw, lh, g.size + 12, i % 2 ? RED(c, bg, 4.5) : NAVY(c, bg, 4.5))
    words(c, st.detail, x, y + 118 + lh + 8, g.tw, wordsNeed(c, st.detail, g.tw, g.size), g.size, { color: inkOn(c, bg, 7) })
  })
}
const stepsFits = (c: Ctx, s: C<'process'>) => wide(c) && stepsGeo(c, s).ok

/** The plan (timeline): the heading at the left over a soft navy panel; the steps as full-width rows at the right, a red dot, the date in bold navy, its words beside it, thin lines between. */
function planGeo(c: Ctx, s: C<'timeline'>) {
  const px = R(c.W * 0.38)
  const g = headGeo(c, s.title, px - c.M - 40, c.H - 2 * 220, upTo(130))
  const dx = px + 90, lw = 300
  const tx = dx + lw + 30, tw = c.W - c.M - tx
  const n = s.steps.length
  const rowH = (c.H - 2 * c.M + 20) / n
  const row = (st: C<'timeline'>['steps'][number], f: number) => Math.max(labelNeed(c, st.label, lw, f + 8), wordsNeed(c, st.detail, tw, f))
  const size = [30, 28, 26, 24, 22, 20, 18, 16].find((f) => s.steps.every((st) => row(st, f) <= rowH - 24)) ?? 16
  return { px, g, dx, lw, tx, tw, n, rowH, row, size, ok: s.steps.every((st) => row(st, 16) <= rowH - 24) && g.h <= c.H - 2 * 200 }
}
function planSwl(c: Ctx, s: C<'timeline'>) {
  const g = planGeo(c, s)
  const bg = CREAM(c)
  const wash = WASH(c)
  swirl(c, 0)
  shape(c, wash, 0, 0, g.px, c.H, { animate: 'card' })
  head(c, g.g, c.M, R((c.H - g.g.h) / 2), wash)
  headTag(c, g.g, c.M, R((c.H - g.g.h) / 2), 'THE ROAD AHEAD')
  const y0 = c.M - 10
  s.steps.forEach((st, i) => {
    const y = y0 + i * g.rowH
    if (i > 0) shape(c, GREY(c), g.dx, R(y) - 1, c.W - c.M - g.dx, 3, { decorative: true })
    shape(c, RED(c, bg), g.dx - 40, R(y + g.rowH / 2) - 11, 22, 22, { shape: 'ellipse', decorative: true })
    const lh = Math.min(g.rowH - 12, labelNeed(c, st.label, g.lw, g.size + 8))
    label(c, st.label, g.dx, R(y + (g.rowH - lh) / 2), g.lw, lh, g.size + 8, NAVY(c, bg, 4.5), 'left', 'middle')
    const dh = Math.min(g.rowH - 12, wordsNeed(c, st.detail, g.tw, g.size))
    words(c, st.detail, g.tx, R(y + (g.rowH - dh) / 2), g.tw, dh, g.size, { valign: 'middle', color: inkOn(c, bg, 7) })
  })
}
const planFits = (c: Ctx, s: C<'timeline'>) => wide(c) && planGeo(c, s).ok

/** The one number: the figure enormous in red, what it counts in bold navy under it, the context in the right half beside red dots; the picture rounded at the top right (a navy tile without one). */
function numberGeo(c: Ctx, s: C<'big-number'>) {
  const lw = R(c.W * 0.54) - c.M
  const th = s.title ? capsSize(26) + 10 : 0
  const lab = labelNeed(c, s.label, lw, 40)
  const room = c.H - 2 * c.M - (th ? th + 24 : 0) - 30 - lab
  const vs = Math.max(80, Math.min(330, Math.floor(lw / (0.7 * Math.max(2, [...s.value].length))), R(room * 0.8)))
  const rx = R(c.W * 0.6), rw = c.W - c.M - rx
  const top = c.photo ? 560 : c.M + 380
  const ctx = (f: number) => s.context.reduce((a, t) => a + wordsNeed(c, t, rw - 50, f) + 24, 0)
  const size = [30, 28, 26, 24, 22, 20, 18, 16].find((f) => ctx(f) <= c.bottom - top) ?? 16
  return { lw, th, lab, vs, rx, rw, top, ctx, size, ok: ctx(16) <= c.bottom - top && room >= 120 }
}
function numberSwl(c: Ctx, s: C<'big-number'>) {
  const g = numberGeo(c, s)
  const bg = CREAM(c)
  swirl(c, 1)
  const vh = R(g.vs * 1.05)
  const total = (g.th ? g.th + 24 : 0) + vh + 20 + g.lab
  let y = R((c.H - total) / 2)
  if (s.title) { caps(c, s.title, c.M, y, g.lw, g.th, 26, { color: inkOn(c, bg, 7), weight: 600 }); y += g.th + 24 }
  text(c, 'metric', [para(s.value)], c.M, y, g.lw, vh, g.vs, { color: RED(c, bg), valign: 'middle', min: 60, lineHeight: 1.0, weight: 800 })
  tag(c, 'THE BIG ONE', c.M + Math.min(g.lw - 120, g.vs * 1.7), y - 16, 24, -4)
  label(c, s.label, c.M, y + vh + 20, g.lw, g.lab, 40, NAVY(c, bg, 4.5))
  const navy = NAVY(c, bg, 4.5)
  if (c.photo) pic(c, { src: c.photo.src, alt: c.photo.alt, attribution: c.photo.attribution }, g.rx, c.M, g.rw, 440, { radius: 28, focus: { x: 0.5, y: 0.4 } })
  else shape(c, navy, g.rx, c.M, g.rw, 330, { radius: 30, animate: 'card' })
  let cy = g.top + R(Math.max(0, c.bottom - g.top - g.ctx(g.size)) * 0.3)
  if (!c.photo) cy = Math.max(cy, c.M + 330 + 50)
  s.context.forEach((t) => {
    const h = wordsNeed(c, t, g.rw - 50, g.size)
    shape(c, RED(c, bg), g.rx, cy + R(g.size * 0.7), 20, 20, { shape: 'ellipse', decorative: true })
    words(c, t, g.rx + 50, cy, g.rw - 50, h, g.size, { color: inkOn(c, bg, 7) })
    cy += h + 24
  })
}
const numberFits = (c: Ctx, s: C<'big-number'>) => wide(c) && numberGeo(c, s).ok

/** The quote: a huge red quotation mark; the words in bold navy, the name under them in grey capitals; the picture rounded at the right (a navy panel with a big mark without one). */
function sayingGeo(c: Ctx, s: C<'quote'>) {
  const lw = R(c.W * (c.photo ? 0.5 : 0.56)) - c.M
  const ah = s.attribution ? capsSize(24) + 10 : 0
  const q = (f: number) => textNeed(c, 'quote', [para(s.quote)], lw, f) + 8
  const room = c.H - 2 * c.M - 170 - (ah ? ah + 36 : 0)
  const size = [60, 54, 48, 44, 40, 36, 32, 28].find((f) => q(f) <= room) ?? 28
  return { lw, ah, q, room, size, ok: q(28) <= room }
}
function sayingSwl(c: Ctx, s: C<'quote'>) {
  const g = sayingGeo(c, s)
  const bg = CREAM(c)
  swirl(c, 2)
  const total = 170 + g.q(g.size) + (g.ah ? g.ah + 36 : 0)
  let y = R((c.H - total) / 2)
  text(c, 'metric', [para('“')], c.M, y, 220, 220, 300, { color: RED(c, bg), valign: 'top', min: 120, lineHeight: 0.8, weight: 800, animate: false })
  y += 170
  text(c, 'quote', [para(s.quote)], c.M, y, g.lw, g.q(g.size), g.size, { color: NAVY(c, bg, 4.5), weight: 700, min: 28, lineHeight: 1.18 })
  y += g.q(g.size) + 36
  if (s.attribution) caps(c, s.attribution, c.M, y, g.lw, g.ah, 24, { weight: 600, color: inkOn(c, bg, 7) })
  const fx = R(c.W * 0.58), fw = c.W - c.M - fx
  if (c.photo) {
    pic(c, { src: c.photo.src, alt: c.photo.alt, attribution: c.photo.attribution }, fx, c.M + 20, fw, c.H - 2 * c.M - 40, { radius: 28, border: 10, focus: { x: 0.5, y: 0.35 } })
    tag(c, 'IN THEIR WORDS', fx + 120, c.M + 20, 22, -5)
  } else {
    const panel = NAVY(c, bg, 4.5)
    shape(c, panel, fx, c.M + 20, fw, c.H - 2 * c.M - 40, { radius: 30, animate: 'card' })
    text(c, 'metric', [para('”')], fx, c.M + 20, fw, c.H - 2 * c.M - 40, 520, { color: inkOn(c, panel, 4.5), align: 'center', valign: 'middle', min: 200, lineHeight: 1.0, weight: 800, animate: false })
    tag(c, 'IN THEIR WORDS', fx + 120, c.M + 20, 22, -5)
  }
}
const sayingFits = (c: Ctx, s: C<'quote'>) => wide(c) && sayingGeo(c, s).ok

export const SET: R5Set = {
  variants: {
    'split-image-text': { 'swl-feature': { draw: featureSwl, fits: featureFits } },
    pillars: { 'swl-objectives': { draw: objectivesSwl, fits: objectivesFits } },
    comparison: { 'swl-target': { draw: targetSwl, fits: targetFits } },
    swot: { 'swl-review': { draw: reviewSwl, fits: reviewFits } },
    metrics: { 'swl-figures': { draw: figuresSwl, fits: figuresFits } },
    chart: { 'swl-chart': { draw: chartSwl, fits: chartFits } },
    table: { 'swl-table': { draw: tableSwl, fits: wide } },
    process: { 'swl-steps': { draw: stepsSwl, fits: stepsFits } },
    timeline: { 'swl-plan': { draw: planSwl, fits: planFits } },
    'big-number': { 'swl-number': { draw: numberSwl, own: true, fits: numberFits } },
    quote: { 'swl-saying': { draw: sayingSwl, own: true, fits: sayingFits } },
  },
  covers: { 'swl-cover': { draw: coverSwl, fits: coversWide } },
}
