import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { estimateLines, estimateTextHeight, metricOptsFor, textWidth } from '../../text-metrics'
import { scaledSize } from '../primitives'
import { chartEl, contentImage, contrastRatio, fmt, inkOn, mix, n2, pal, para, picture, shape, text, withUnit, type Cover, type Ctx, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 7, Business & Strategy (docs/TEMPLATE_REDESIGN_PLAN.md "Round 7"): the compositions of one template, none shared with any other.
 *  · VIOLET STAR (dark)  vst-*  a board business case in white on deep violet-blue. Heavy sentence-case headings in two tight lines, small medium-weight
 *    paragraphs under outlined pill labels (a filled white pill marks the pair that leads), sharp-cornered colour photographs, thin white rules, a short white
 *    bar at the top right of every slide, and one ornament: an eight-armed star of fading bars that bleeds off an edge.
 * Colours come from the design (the ink is its text colour), so every composition also reads in any other template.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
const wide = (c: Ctx) => c.W >= c.H * 1.6
const W = { fits: wide }
const ink = (c: Ctx) => pal(c).textPrimary
const isDarkBg = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
/** the quiet lines between columns */
const faint = (c: Ctx) => mix(ink(c), c.bodyBg, 0.6)

// ── the page: wide side margins, a bar at the top right, headings that start under its line ─────────────
const MX = (c: Ctx) => Math.round(c.W * 0.073)
const X1 = (c: Ctx) => c.W - MX(c)
const IW = (c: Ctx) => c.W - 2 * MX(c)
/** where a slide's heading starts */
const HY = (c: Ctx) => c.M + 50
const pick = (sizes: number[], ok: (f: number) => boolean) => sizes.find(ok)
/** body sizes a composition may step down through (asked sizes: drawn from 34 down to 24) */
const BODY = [24, 22, 20, 18, 17]

type Style = { weight?: number; uppercase?: boolean; lineHeight?: number; tracking?: number; paraGap?: number }
const optsOf = (c: Ctx, role: TextElement['role'], o: Style) => metricOptsFor({ role, uppercase: o.uppercase, letterSpacing: o.tracking ?? 0, lineHeight: o.lineHeight, paraGap: o.paraGap, bullet: c.style.bullet, weight: o.weight } as never, c.theme)
/** the height words need, measured exactly as they are drawn (weight, leading, paragraph gap) */
const need = (c: Ctx, role: TextElement['role'], p: Para, w: number, size: number, o: Style = {}) => Math.ceil(estimateTextHeight(p, scaledSize(role, size), w, optsOf(c, role, o))) + 4

/** the short white bar at the top right of every slide */
const bar = (c: Ctx) => shape(c, ink(c), X1(c) - 150, c.M, 150, 8, { animate: 'accent' })
/** a thin white rule */
const rule = (c: Ctx, x: number, y: number, w: number, animate = true) => shape(c, ink(c), x, y, w, 3, animate ? { animate: 'accent' } : { decorative: true })

/**
 * The ornament: an eight-armed star. Each arm is a bar that is pale at its tip and fades into the ground towards the middle, so the arms overlap like a pinwheel.
 * It always bleeds off an edge of the slide or sits behind a photograph. Decoration: locked, behind everything.
 */
function star(c: Ctx, cx: number, cy: number, R: number) {
  const bg = c.bodyBg
  const tip = isDarkBg(c) ? mix(bg, '#FFFFFF', 0.86) : mix(bg, pal(c).primary, 0.42)
  const aw = Math.round(R * 0.4)
  for (let i = 0; i < 8; i++) {
    const a = i * 45, rad = (a * Math.PI) / 180
    const mx = cx + (R / 2) * Math.sin(rad), my = cy - (R / 2) * Math.cos(rad)
    shape(c, tip, Math.round(mx - aw / 2), Math.round(my - R / 2), aw, R, { rotation: a, gradient: { from: tip, to: bg, angle: 180 }, decorative: true, z: -40 + i })
  }
}

// ── type ─────────────────────────────────────────────────────────────────
/** the heading: heavy, sentence case, tightly led (never heavier than the design's own heading weight, so no family is faked) */
const titleStyle = (c: Ctx): Style => ({ weight: Math.min(700, c.style.headingWeight || 700), uppercase: false, lineHeight: 1.0, tracking: -1 })
/** the largest heading size (from `max` down to 44) at which no word is broken and the lines fit `maxH` */
function titleSize(c: Ctx, t: string, w: number, maxH: number, max: number): number {
  const o = optsOf(c, 'title', titleStyle(c))
  const words = t.trim().split(/\s+/)
  for (let s = max; s > 44; s -= 4) if (words.every((x) => estimateLines(x, s, w, o) === 1) && estimateTextHeight([para(t)], s, w, o) <= maxH) return s
  return 44
}
const titleNeed = (c: Ctx, t: string, w: number, size: number) => Math.ceil(estimateTextHeight([para(t)], size, w, optsOf(c, 'title', titleStyle(c)))) + 8
const headH = (c: Ctx, t: string, w: number, maxH: number, max = 96) => Math.min(maxH, titleNeed(c, t, w, titleSize(c, t, w, maxH, max)))
/** draws the heading; returns its height */
function head(c: Ctx, t: string, x: number, y: number, w: number, maxH: number, max = 96, o: { align?: 'left' | 'center'; lineHeight?: number } = {}): number {
  const s = titleSize(c, t, w, maxH, max)
  const h = Math.min(maxH, titleNeed(c, t, w, s))
  text(c, 'title', [para(t)], x, y, w, h, s, { ...titleStyle(c), ...(o.lineHeight ? { lineHeight: o.lineHeight } : {}), min: 44, align: o.align ?? 'left', valign: 'top' })
  return h
}

/** body words: medium weight in the ink, paragraphs with air between them */
const PG = 0.6
const BW = 500
const bodyNeed = (c: Ctx, p: Para, w: number, size: number, weight = BW) => need(c, 'body', p, w, size, { paraGap: PG, weight })
function body(c: Ctx, p: Para, x: number, y: number, w: number, h: number, size: number, o: { align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; weight?: number; animate?: boolean } = {}) {
  const el = text(c, 'body', p, x, y, w, h, size, { weight: o.weight ?? BW, align: o.align ?? 'left', valign: o.valign ?? 'top', ...(o.animate ? { byParagraph: p.length > 1 } : { animate: false }) })
  el.paraGap = PG
  return el
}
const paras = (t: string[], list = false): Para => t.map((x) => para(x, list && t.length > 1 ? 'bullet' : undefined))

/** a medium sentence-case sub-heading (a row's name, a long label that is no pill) */
const SUB: Style = { weight: 600, uppercase: false, tracking: 0 }
const subNeed = (c: Ctx, t: string, w: number, size = 24, role: 'heading' | 'subtitle' = 'heading') => need(c, role, [para(t)], w, size, SUB)
/** (`role`: the deck's type pass gives every text of one role on one slide type the same size, so a name that must stay larger than the pills beside it is a 'subtitle') */
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, size = 24, o: { align?: 'left' | 'center'; valign?: 'top' | 'middle' | 'bottom'; role?: 'heading' | 'subtitle' } = {}) =>
  text(c, o.role ?? 'heading', [para(t)], x, y, w, h, size, { ...SUB, min: 26, animate: false, align: o.align ?? 'left', valign: o.valign ?? 'top' })

// ── the pill label ───────────────────────────────────────────────────────────
const PILL_H = 64
const PILL_F = 24
const PILL: Style = { weight: 500, uppercase: false, tracking: 0 }
/** the width of a one-line pill for these words, or 0 when they do not fit `maxW` on one line */
function pillW(c: Ctx, t: string, maxW: number): number {
  const w = Math.ceil(textWidth(t, scaledSize('heading', PILL_F), optsOf(c, 'heading', PILL)) * 1.06) + 84
  return w <= maxW ? Math.max(150, w) : 0
}
/** the height a label takes: a pill when it fits on one line, else plain medium words */
const labelH = (c: Ctx, t: string, maxW: number) => (pillW(c, t, maxW) ? PILL_H : subNeed(c, t, maxW))
/**
 * A label in a pill: outlined, or filled with the ink (`filled`), or outlined over the ground's own colour so a rule can pass behind it (`mask`).
 * Words too long for one line are set as a plain sub-heading instead (a pill of three lines is no pill). Returns the height used.
 */
function pill(c: Ctx, t: string, x: number, y: number, maxW: number, o: { filled?: boolean; mask?: boolean; h?: number } = {}): number {
  const w = pillW(c, t, maxW)
  if (!w) { const h = o.h ?? subNeed(c, t, maxW); sub(c, t, x, y, maxW, h); return h }
  const fill = o.filled ? ink(c) : o.mask ? c.bodyBg : 'none'
  shape(c, fill, x, y, w, PILL_H, { radius: PILL_H / 2, stroke: ink(c), strokeWidth: 3, animate: 'card' })
  text(c, 'heading', [para(t)], x + 14, y, w - 28, PILL_H, PILL_F, { ...PILL, min: 26, align: 'center', valign: 'middle', animate: false, color: o.filled ? inkOn(c, ink(c)) : ink(c) })
  return PILL_H
}
/** a two-digit number in a small pill ("01") */
const NUM_W = 104
function numPill(c: Ctx, i: number, x: number, y: number) {
  shape(c, 'none', x, y, NUM_W, PILL_H, { radius: PILL_H / 2, stroke: ink(c), strokeWidth: 3, animate: 'card' })
  text(c, 'heading', [para(n2(i))], x + 8, y, NUM_W - 16, PILL_H, PILL_F, { ...PILL, min: 26, align: 'center', valign: 'middle', animate: false })
}

// ═══════════════════════════ COVERS ═══════════════════════════

/** a subtitle's parts: "Organisation · what it is · address" */
const partsOf = (t: string | undefined) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((x) => x.trim()).filter(Boolean)
const isUrl = (t: string) => /^\S+\.\S+$/.test(t) && !t.includes('@')
/** a small label of the cover (the organisation, the address) */
const tagW = (c: Ctx, t: string, max: number) => Math.min(max, Math.ceil(textWidth(t, scaledSize('caption', 22), optsOf(c, 'caption', { weight: 600 })) * 1.06) + 12)
const tag = (c: Ctx, t: string, x: number, y: number, w: number, align: 'left' | 'right' = 'left') => text(c, 'caption', [para(t)], x, y, w, 44, 22, { weight: 600, valign: 'middle', align, min: 22, animate: false })

/**
 * Title: the name giant in two tight lines at the left, what the deck is in a pill under it; a photograph bleeding off the right edge, the star hanging from the top
 * (no picture: the star large, bleeding off the right). The organisation top left, the bar top right; the address at the foot, a rule running on from it.
 */
function coverTitle(c: Ctx, s: Cover) {
  const parts = partsOf(s.subtitle)
  const url = parts.find(isUrl)
  let rest = parts.filter((p) => p !== url)
  let org: string | undefined
  if (rest.length >= 2 && rest[0]!.length <= 32) { org = rest[0]; rest = rest.slice(1) }
  const line = rest.join(' · ')
  bar(c)
  if (org) tag(c, org, MX(c), c.M - 18, Math.round(IW(c) * 0.3))
  const px = c.photo ? Math.round(c.W * 0.62) : c.W
  const py = Math.round(c.H * 0.25), ph = Math.round(c.H * 0.52)
  if (c.photo) { star(c, Math.round(c.W * 0.5), -6, 236); picture(c, c.photo, px, py, c.W - px, ph, { kb: false }) }
  else star(c, c.W - 70, Math.round(c.H * 0.52), 340)
  const x = MX(c), w = (c.photo ? px - 90 : MX(c) + Math.round(IW(c) * 0.68)) - x
  const footY = c.bottom - 26
  const top = c.M + 150, room = footY - 60 - top
  const lh = line ? labelH(c, line, w) : 0
  const th = headH(c, s.title, w, room - (lh ? lh + 44 : 0), c.photo ? 150 : 164)
  let y = top + Math.max(0, Math.round((room - th - (lh ? lh + 44 : 0)) * 0.45))
  head(c, s.title, x, y, w, th, c.photo ? 150 : 164)
  y += th
  if (line) pill(c, line, x, y + 44, w)
  const end = c.photo ? px - 90 : X1(c)
  if (url) {
    const uw = tagW(c, url, Math.round(IW(c) * 0.4))
    tag(c, url, x, footY - 22, uw)
    rule(c, x + uw + 20, footY - 1, end - (x + uw + 20))
  } else rule(c, x, footY - 1, end - x)
}

/**
 * Section: the section's name giant at the left, its line under it, a rule along the foot. With a picture: a wide photograph at the right, the star rising from behind
 * its corner; without: the star large, bleeding off the right edge.
 */
function coverSection(c: Ctx, s: Cover) {
  bar(c)
  const tw = Math.round(IW(c) * (c.photo ? 0.5 : 0.62))
  if (c.photo) {
    const px = MX(c) + Math.round(IW(c) * 0.57), pw = X1(c) - px, ph = Math.round(c.H * 0.42), py = Math.round((c.H - ph) / 2)
    star(c, px + 40, py - 6, 236)
    picture(c, c.photo, px, py, pw, ph, { kb: false })
  } else star(c, c.W - 60, Math.round(c.H * 0.5), 350)
  const footY = c.bottom - 26
  const top = HY(c) + 30, room = footY - 50 - top
  const size = s.subtitle ? pick(BODY, (f) => bodyNeed(c, [para(s.subtitle!)], tw, f) <= room * 0.34) ?? 17 : 20
  const sh = s.subtitle ? Math.min(Math.round(room * 0.4), bodyNeed(c, [para(s.subtitle)], tw, size)) : 0
  const th = headH(c, s.title, tw, room - (sh ? sh + 40 : 0), 128)
  const y = top + Math.max(0, Math.round((room - th - (sh ? sh + 40 : 0)) * 0.45))
  head(c, s.title, MX(c), y, tw, th, 128)
  if (s.subtitle) body(c, [para(s.subtitle)], MX(c), y + th + 40, tw, sh, size, { animate: true })
  rule(c, MX(c), footY - 1, IW(c))
}

/** Closing: the closing words centred in the middle of the slide, the contact lines under them; along the foot a rule that ends at the address. */
function coverClosing(c: Ctx, s: Cover) {
  bar(c)
  const parts = partsOf(s.subtitle)
  const foot = parts.find(isUrl) ?? (parts.length >= 2 ? parts[parts.length - 1] : undefined)
  const lines = paras(parts.filter((p) => p !== foot))
  const footY = c.bottom - 26
  const w = Math.round(IW(c) * 0.7), x = Math.round((c.W - w) / 2)
  const top = HY(c) + 20, room = footY - 60 - top
  const size = lines.length ? pick(BODY, (f) => bodyNeed(c, lines, w, f) <= room * 0.34) ?? 17 : 20
  const lh = lines.length ? Math.min(Math.round(room * 0.4), bodyNeed(c, lines, w, size)) : 0
  const o = { lineHeight: 1.12 }
  const fit = (max: number) => { const st = optsOf(c, 'title', { ...titleStyle(c), ...o }); for (let f = max; f > 44; f -= 4) if (estimateTextHeight([para(s.title)], f, w, st) <= room - (lh ? lh + 44 : 0) - 8) return f; return 44 }
  const f = fit(s.title.length > 28 ? 76 : 120)
  const th = Math.min(room - (lh ? lh + 44 : 0), Math.ceil(estimateTextHeight([para(s.title)], f, w, optsOf(c, 'title', { ...titleStyle(c), ...o }))) + 8)
  const y = top + Math.max(0, Math.round((room - th - (lh ? lh + 44 : 0)) * 0.46))
  text(c, 'title', [para(s.title)], x, y, w, th, f, { ...titleStyle(c), ...o, min: 44, align: 'center', valign: 'top' })
  if (lines.length) body(c, lines, x, y + th + 44, w, lh, size, { align: 'center', animate: true })
  if (foot) {
    const fw = tagW(c, foot, Math.round(IW(c) * 0.45))
    rule(c, MX(c), footY - 1, IW(c) - fw - 20)
    tag(c, foot, X1(c) - fw, footY - 22, fw, 'right')
  } else rule(c, MX(c), footY - 1, IW(c))
}

function coverVst(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/**
 * The contents: each item behind a numbered pill, its name in medium weight and its note under it. Up to four: the heading at the left over the star, the list down
 * the right; more: the heading across the top and the list in two columns.
 */
function agendaVst(c: Ctx, s: C<'agenda'>) {
  bar(c)
  const n = s.items.length
  const side = n <= 4
  const any = s.items.some((it) => it.detail)
  let x0: number, y0: number, cols: number, cw: number
  const gap = 70
  if (side) {
    head(c, s.title, MX(c), HY(c), Math.round(IW(c) * 0.38), 400, 100)
    star(c, MX(c) + 190, c.H + 40, 250)
    x0 = MX(c) + Math.round(IW(c) * 0.48); y0 = HY(c) + 8; cols = 1; cw = X1(c) - x0
  } else {
    const th = head(c, s.title, MX(c), HY(c), Math.round(IW(c) * 0.8), 110, 92)
    x0 = MX(c); y0 = HY(c) + th + 56; cols = 2; cw = (IW(c) - gap) / 2
  }
  const per = Math.ceil(n / cols)
  const room = c.bottom - y0
  const tx = NUM_W + 28, tw = cw - tx
  const LBL = 28
  const rowNeed = (f: number) => Math.max(...s.items.map((it) => Math.max(PILL_H, 10 + subNeed(c, it.label, tw, LBL, 'subtitle') + (it.detail ? 6 + bodyNeed(c, [para(it.detail)], tw, f) : 0)))) + 26
  const size = pick(BODY, (f) => rowNeed(f) * per <= room) ?? 17
  const rh = Math.min(room / per, Math.max(rowNeed(size) * (side ? 1.12 : 1.3), any ? 150 : 110))
  const top = y0 + (side ? Math.round((room - rh * per) * 0.4) : 0)
  s.items.forEach((it, i) => {
    const x = x0 + Math.floor(i / per) * (cw + gap), y = top + (i % per) * rh
    numPill(c, i, x, y)
    const lh = Math.min(rh - 26 - 10, subNeed(c, it.label, tw, LBL, 'subtitle'))
    sub(c, it.label, x + tx, y + 10, tw, it.detail ? lh : Math.max(lh, PILL_H - 10), LBL, { role: 'subtitle' })
    if (it.detail) body(c, [para(it.detail)], x + tx, y + 10 + lh + 6, tw, Math.max(40, rh - 26 - 10 - lh - 6), size)
  })
}

/**
 * The picture slide, two ways. Up to three points: the heading and a wide photograph at the left, the star under it; the points at the right, each a paragraph
 * under a numbered pill. More points: the heading and the paragraphs at the left, the photograph at the right under the star.
 */
function splitVst(c: Ctx, s: C<'split-image-text'>) {
  bar(c)
  const n = s.bullets.length
  if (n <= 3) {
    const lw = Math.round(IW(c) * 0.44)
    const th = head(c, s.title, MX(c), HY(c), lw, 300, 100)
    const py = HY(c) + th + 46
    const ph = Math.min(c.bottom - py, Math.round(lw * 0.56))
    star(c, MX(c) + Math.round(lw * 0.7), c.H + 60, 250)
    contentImage(c, s, MX(c), py, lw, ph, 0)
    const x = MX(c) + Math.round(IW(c) * 0.55), w = X1(c) - x
    const y0 = HY(c) + 8, room = c.bottom - y0
    const each = (f: number) => Math.max(...s.bullets.map((b) => bodyNeed(c, [para(b)], w, f))) + PILL_H + 18 + 44
    const size = pick(BODY, (f) => each(f) * n <= room + 44) ?? 17
    const rh = Math.min((room + 44) / n, each(size) + 16)
    const top = y0 + Math.round((room + 44 - rh * n) * 0.35)
    s.bullets.forEach((b, i) => {
      const y = top + i * rh
      numPill(c, i, x, y)
      body(c, [para(b)], x, y + PILL_H + 18, w, rh - PILL_H - 18 - 40, size, { animate: true })
    })
    return
  }
  const fitsAt = (lw: number, f: number, th: number) => bodyNeed(c, paras(s.bullets), lw, f) <= c.bottom - (HY(c) + th + 40)
  let share = 0.5
  let lw = Math.round(IW(c) * share)
  let th = headH(c, s.title, lw, 300, 100)
  let size = pick(BODY, (f) => fitsAt(lw, f, th))
  if (!size) { share = 0.58; lw = Math.round(IW(c) * share); th = headH(c, s.title, lw, 200, 84); size = pick(BODY, (f) => fitsAt(lw, f, th)) ?? 17 }
  head(c, s.title, MX(c), HY(c), lw, th, share > 0.5 ? 84 : 100)
  const y = HY(c) + th + 40
  body(c, paras(s.bullets), MX(c), y, lw, c.bottom - y, size, { animate: true })
  const px = MX(c) + Math.round(IW(c) * (share + 0.08)), pw = X1(c) - px
  const py = Math.round(c.H * 0.27), ph = Math.min(c.bottom - py, Math.round(pw * 0.86))
  star(c, px + 50, -10, 232)
  contentImage(c, s, px, py, pw, ph, 0)
}

/** The goals: the heading and its introduction at the left over the star; at the right each goal as a paragraph under its pill. */
function pillarsVst(c: Ctx, s: C<'pillars'>) {
  bar(c)
  const lw = Math.round(IW(c) * 0.4)
  const th = head(c, s.title, MX(c), HY(c), lw, 360, 100)
  if (s.intro) {
    const f = pick(BODY, (z) => bodyNeed(c, [para(s.intro!)], lw, z) <= 250) ?? 17
    body(c, [para(s.intro)], MX(c), HY(c) + th + 36, lw, Math.min(260, bodyNeed(c, [para(s.intro)], lw, f)), f)
  }
  star(c, MX(c) + Math.round(lw * 0.5), c.H + 70, 250)
  const x = MX(c) + Math.round(IW(c) * 0.5), w = X1(c) - x
  const n = s.pillars.length
  const y0 = HY(c) + 8, room = c.bottom - y0 + 30
  const each = (f: number) => Math.max(...s.pillars.map((p) => labelH(c, p.heading, w) + 16 + bodyNeed(c, [para(p.detail)], w, f))) + 30
  const size = pick(BODY, (f) => each(f) * n <= room) ?? 17
  const rh = Math.min(room / n, each(size) + 26)
  const top = y0 + Math.round((room - rh * n) * 0.35)
  s.pillars.forEach((p, i) => {
    const y = top + i * rh
    const lh = pill(c, p.heading, x, y, w)
    body(c, [para(p.detail)], x, y + lh + 16, w, rh - lh - 16 - 26, size)
  })
}

const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
/** the series colours: the design's own where they show on the ground, a pale ink between them (the reference's blue, lavender and sand) */
function chartColors(c: Ctx, n: number): string[] {
  const k = pal(c), bg = c.bodyBg
  const shows = (x: string) => contrastRatio(x, bg) >= 2.6
  const base = [k.primary, mix(bg, ink(c), 0.62), k.accent, mix(bg, ink(c), 0.92), mix(k.primary, bg, 0.4), mix(k.accent, bg, 0.4)].map((x, i) => (shows(x) ? x : mix(bg, ink(c), 0.9 - i * 0.12)))
  return Array.from({ length: n }, (_, i) => base[i % base.length]!)
}
/** The heading in one line across the top; the chart at the left; at the right one figure taken from the chart under a pill that names it, and the takeaway. */
function chartVst(c: Ctx, s: C<'chart'>) {
  bar(c)
  const th = head(c, s.title, MX(c), HY(c), Math.round(IW(c) * 0.84), 200, 92)
  const y = HY(c) + th + 44
  const cw = Math.round(IW(c) * 0.6)
  const n = isPie(s) ? s.labels.length : s.series.length
  chartEl(c, s, MX(c), y, cw, c.bottom - y, { colors: chartColors(c, n), legend: n > 1 ? 'bottom' : 'none' })
  const x = MX(c) + cw + 84, w = X1(c) - x
  // the one figure: the largest slice of a pie; else the first series' latest value
  const v = s.series[0]?.values ?? []
  const at = isPie(s) ? v.indexOf(Math.max(...v)) : Math.min(v.length, s.labels.length) - 1
  const has = at >= 0 && v[at] !== undefined
  const room = c.bottom - y
  const cap = !has ? '' : isPie(s) ? (s.labels[at] ?? '') : [s.series.length > 1 ? s.series[0]!.name : '', s.labels[at] ?? ''].filter(Boolean).join(' · ')
  const lh = cap ? labelH(c, cap, w) : 0
  const fig = has ? lh + 150 + 30 : 0
  const size = pick(BODY, (f) => bodyNeed(c, [para(s.takeaway)], w, f) <= room - fig) ?? 17
  const tn = Math.min(room - fig, bodyNeed(c, [para(s.takeaway)], w, size))
  let yy = y + Math.round((room - fig - tn) * 0.3)
  if (has) {
    if (cap) pill(c, cap, x, yy, w, { h: lh })
    text(c, 'metric', [para(withUnit(fmt(v[at]!), s.unit))], x, yy + lh + 14, w, 136, 104, { weight: titleStyle(c).weight, min: 40, valign: 'middle' })
    yy += fig
  }
  body(c, [para(s.takeaway)], x, yy, w, tn, size)
}

/** the largest text size (up to `max`) at which the table's rows, wrapped at their column share, fit in `room`; the renderer grows a row with its text, so `h` is the real height */
function tableFit(c: Ctx, s: C<'table'>, room: number, width: number, max = 36) {
  // this design's own column proportions; the size, the widths that hold every word and the real height come from the shared measure (layout/table-fit.ts)
  const shares = s.header.map((_, i) => (i === 0 ? (s.header.length > 2 ? 1.4 : 1.2) : 1))
  const t = fitTable(c, s.header, s.rows, width, room, { max: max, min: 22, weights: shares })
  return { h: t.h, fontSize: t.f, columnWidths: t.shares }
}
/** The heading across the top; the table under it: the column names on a filled white band (the filled pill, stretched), the rows open with thin rules. */
function tableVst(c: Ctx, s: C<'table'>) {
  bar(c)
  const th = head(c, s.title, MX(c), HY(c), Math.round(IW(c) * 0.84), 200, 92)
  const y0 = HY(c) + th + 48
  const room = c.bottom - y0
  const f = tableFit(c, s, room, IW(c))
  const y = y0 + Math.round((room - f.h) * 0.25)
  c.els.push({ type: 'table', id: c.id(), x: MX(c), y, width: IW(c), height: f.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: f.fontSize, columnWidths: f.columnWidths, headerFill: ink(c), headerColor: inkOn(c, ink(c)), rowFill: 'none', altRowFill: 'none', textColor: ink(c), borderColor: faint(c), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** Figures in a row: each value very large and heavy, its name in a pill under it, the note below; thin lines between the columns. The heading top left. */
function metricsVst(c: Ctx, s: C<'metrics'>) {
  bar(c)
  const th = head(c, s.title, MX(c), HY(c), Math.round(IW(c) * 0.72), 200, 92)
  const n = s.metrics.length
  const gap = n > 3 ? 64 : 96
  const cw = Math.round((IW(c) - gap * (n - 1)) / n)
  const y0 = HY(c) + th + 50, room = c.bottom - y0
  const vh = 150
  const pills = s.metrics.every((m) => pillW(c, m.label, cw) > 0)
  const lh = pills ? PILL_H : Math.max(...s.metrics.map((m) => subNeed(c, m.label, cw)))
  const any = s.metrics.some((m) => m.detail)
  const dNeed = (f: number) => Math.max(...s.metrics.map((m) => (m.detail ? bodyNeed(c, [para(m.detail)], cw, f) : 0)))
  const size = pick(BODY, (f) => vh + 20 + lh + (any ? 20 + dNeed(f) : 0) <= room) ?? 17
  const dh = any ? Math.max(40, Math.min(room - vh - 20 - lh - 20, dNeed(size))) : 0
  const block = vh + 20 + lh + (dh ? 20 + dh : 0)
  const top = y0 + Math.round(Math.max(0, room - block) * 0.42)
  s.metrics.forEach((m, i) => {
    const x = MX(c) + i * (cw + gap)
    if (i) shape(c, faint(c), x - gap / 2 - 1, top + 10, 2, block - 10, { animate: false })
    text(c, 'metric', [para(m.value)], x, top, cw, vh, 124, { weight: titleStyle(c).weight, min: 44, valign: 'middle' })
    if (pills) pill(c, m.label, x, top + vh + 20, cw)
    else sub(c, m.label, x, top + vh + 20, cw, lh)
    if (m.detail) body(c, [para(m.detail)], x, top + vh + 20 + lh + 20, cw, dh, size)
  })
}

/**
 * The plan along a white rule: each step's name in a pill that sits on the rule, its note under it (names too long for a pill: a dot on the rule, the name below).
 * Up to four steps in one row under the heading; more in two rows.
 */
function timelineVst(c: Ctx, s: C<'timeline'>) {
  bar(c)
  const n = s.steps.length
  const rows = n > 4 ? 2 : 1
  const th = head(c, s.title, MX(c), HY(c), Math.round(IW(c) * (rows === 2 ? 0.84 : 0.66)), rows === 2 ? 190 : 200, rows === 2 ? 76 : 92)
  const per = Math.ceil(n / rows)
  const gap = 56
  const cw = Math.round((IW(c) - gap * (per - 1)) / per)
  const pills = s.steps.every((st) => pillW(c, st.label, cw - 16) > 0)
  const y0 = rows === 2 ? HY(c) + th + 54 : Math.max(HY(c) + th + 70, Math.round(c.H * 0.46))
  const rh = (c.bottom - y0) / rows
  const lh = pills ? 0 : Math.max(...s.steps.map((st) => subNeed(c, st.label, cw - 16)))
  const headPart = pills ? PILL_H + 22 : 22 + 20 + lh + 10
  const size = pick(BODY, (f) => Math.max(...s.steps.map((st) => bodyNeed(c, [para(st.detail)], cw - 16, f))) <= rh - headPart - (rows === 2 ? 30 : 0)) ?? 17
  for (let r = 0; r < rows; r++) {
    const ly = Math.round(y0 + r * rh + (pills ? PILL_H / 2 : 11))
    const count = Math.min(per, n - r * per)
    rule(c, MX(c), ly - 1, r === rows - 1 && count < per ? count * (cw + gap) - gap : IW(c))
    for (let j = 0; j < count; j++) {
      const st = s.steps[r * per + j]!
      const x = MX(c) + j * (cw + gap)
      const top = y0 + r * rh
      if (pills) pill(c, st.label, x, top, cw - 16, { mask: true })
      else {
        shape(c, ink(c), x, ly - 11, 22, 22, { shape: 'ellipse', animate: 'card' })
        sub(c, st.label, x, top + 22 + 20, cw - 16, lh)
      }
      body(c, [para(st.detail)], x, top + headPart, cw - 16, rh - headPart - (rows === 2 ? 30 : 0), size)
    }
  }
}

/**
 * One number: the heading small at the top left, the figure giant under it and what it counts in medium weight; the context in columns along the foot under a rule.
 * At the right the slide's picture under the star, or (no picture) the star large, bleeding off the edge.
 */
function numberVst(c: Ctx, s: C<'big-number'>) {
  bar(c)
  const n = s.context.length
  const lw = Math.round(IW(c) * (c.photo ? 0.54 : 0.6))
  const th = s.title ? head(c, s.title, MX(c), HY(c), lw, 150, 72) : 0
  const cgap = 70
  const cw = n > 1 ? Math.round((IW(c) - cgap * (n - 1)) / n) : Math.round(IW(c) * 0.62)
  const size = n ? pick(BODY, (f) => Math.max(...s.context.map((t) => bodyNeed(c, [para(t)], cw, f))) <= 190) ?? 17 : 20
  const ch = n ? Math.min(200, Math.max(...s.context.map((t) => bodyNeed(c, [para(t)], cw, size)))) : 0
  const lineY = n ? c.bottom - ch - 34 : c.bottom
  if (n) {
    rule(c, MX(c), lineY, IW(c))
    s.context.forEach((t, i) => body(c, [para(t)], MX(c) + i * (cw + cgap), c.bottom - ch, cw, ch, size))
  }
  const floor = n ? lineY - 40 : c.bottom
  const labH = Math.min(120, bodyNeed(c, [para(s.label)], lw, 22, 600))
  const vy = HY(c) + th + (th ? 16 : 0), vh = floor - labH - 12 - vy
  text(c, 'metric', [para(s.value)], MX(c), vy, lw, vh, 250, { weight: titleStyle(c).weight, valign: 'bottom', min: 72, lineHeight: 1.0 })
  body(c, [para(s.label)], MX(c), floor - labH, lw, labH, 22, { weight: 600 })
  if (c.photo) {
    const px = MX(c) + Math.round(IW(c) * 0.62), pw = X1(c) - px
    const py = Math.round(c.H * 0.25), ph = Math.min(floor - py, Math.round(pw * 0.62))
    star(c, px + 50, -10, 228)
    picture(c, c.photo, px, py, pw, ph, { kb: false })
  } else star(c, c.W - 40, Math.round(c.H * 0.42), 330)
}

/** The four lists as a grid of pills: the two that lead (strengths, weaknesses) in filled white pills, the other two outlined. The heading at the left over the star; when the lists run long, across the top. */
function swotVst(c: Ctx, s: C<'swot'>) {
  bar(c)
  const names = [s.labels?.strengths ?? 'Strengths', s.labels?.weaknesses ?? 'Weaknesses', s.labels?.opportunities ?? 'Opportunities', s.labels?.threats ?? 'Threats']
  const lists = [s.strengths, s.weaknesses, s.opportunities, s.threats]
  const gap = 64, vgap = 40
  const cellNeed = (cw: number, f: number, row: number) => Math.max(...[0, 1].map((j) => labelH(c, names[row * 2 + j]!, cw) + 18 + bodyNeed(c, paras(lists[row * 2 + j]!, true), cw, f)))
  const fitsAt = (cw: number, room: number, f: number) => cellNeed(cw, f, 0) + vgap + cellNeed(cw, f, 1) <= room
  // the heading at the left, the grid at the right
  let x = MX(c) + Math.round(IW(c) * 0.4), y = HY(c) + 8
  let cw = Math.round((X1(c) - x - gap) / 2)
  let size = pick(BODY, (f) => fitsAt(cw, c.bottom - y, f))
  if (size) {
    head(c, s.title, MX(c), HY(c), Math.round(IW(c) * 0.34), 400, 100)
    star(c, MX(c) + 190, c.H + 50, 250)
  } else {
    const th = head(c, s.title, MX(c), HY(c), Math.round(IW(c) * 0.84), 110, 92)
    x = MX(c); y = HY(c) + th + 50; cw = Math.round((IW(c) - gap) / 2)
    size = pick(BODY, (f) => fitsAt(cw, c.bottom - y, f)) ?? 17
  }
  const room = c.bottom - y
  const r0 = cellNeed(cw, size, 0), r1 = cellNeed(cw, size, 1)
  const spare = Math.max(0, room - r0 - vgap - r1)
  const top = y + Math.round(spare * 0.2), rowGap = vgap + Math.round(spare * 0.3)
  lists.forEach((items, i) => {
    const cx = x + (i % 2) * (cw + gap), cy = i < 2 ? top : top + r0 + rowGap
    const lh = pill(c, names[i]!, cx, cy, cw, { filled: i < 2 })
    const rest = (i < 2 ? r0 : Math.min(r1, c.bottom - cy)) - lh - 18
    body(c, paras(items, true), cx, cy + lh + 18, cw, Math.max(40, rest), size, { animate: true })
  })
}

/** Two sides: the heading top left, the star hanging from the top; under it the two lists side by side with a thin line between, the first under an outlined pill, the second under a filled one. */
function scopeVst(c: Ctx, s: C<'comparison'>) {
  bar(c)
  const th = head(c, s.title, MX(c), HY(c), Math.round(IW(c) * 0.56), 200, 92)
  star(c, MX(c) + Math.round(IW(c) * 0.72), -14, 214)
  const gap = 120
  const cw = Math.round((IW(c) - gap) / 2)
  const y0 = Math.max(HY(c) + th + 54, 300)
  const room = c.bottom - y0
  const sides = [s.left, s.right]
  const lh = Math.max(...sides.map((d) => labelH(c, d.heading, cw)))
  const size = pick(BODY, (f) => Math.max(...sides.map((d) => bodyNeed(c, paras(d.bullets, true), cw, f))) <= room - lh - 22) ?? 17
  const bh = Math.min(room - lh - 22, Math.max(...sides.map((d) => bodyNeed(c, paras(d.bullets, true), cw, size))))
  const top = y0 + Math.round((room - lh - 22 - bh) * 0.32)
  shape(c, faint(c), MX(c) + cw + gap / 2 - 1, top, 2, lh + 22 + bh, { animate: false })
  sides.forEach((d, i) => {
    const x = MX(c) + i * (cw + gap)
    pill(c, d.heading, x, top, cw, { filled: i === 1, h: lh })
    body(c, paras(d.bullets, true), x, top + lh + 22, cw, bh, size, { animate: true })
  })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'vst-contents': { draw: agendaVst, fits: W.fits } },
    'split-image-text': { 'vst-brief': { draw: splitVst, fits: W.fits } },
    pillars: { 'vst-goals': { draw: pillarsVst, fits: W.fits } },
    chart: { 'vst-reading': { draw: chartVst, fits: W.fits } },
    table: { 'vst-band': { draw: tableVst, fits: W.fits } },
    metrics: { 'vst-figures': { draw: metricsVst, fits: W.fits } },
    timeline: { 'vst-rail': { draw: timelineVst, fits: W.fits } },
    'big-number': { 'vst-number': { draw: numberVst, own: true, fits: W.fits } },
    swot: { 'vst-grid': { draw: swotVst, fits: W.fits } },
    comparison: { 'vst-sides': { draw: scopeVst, fits: W.fits } },
  },
  covers: { 'vst-cover': { draw: coverVst, fits: W.fits } },
}
