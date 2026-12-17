import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { contrastRatio, fmt, initialsOf, inkOn, inner, mix, n2, pal, para, picture, seriesStats, shape, solid, text, textNeed, withUnit, type Ctx, type Cover, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 11, Pitch (the free-download templates, 2026-12-17): the compositions of one template, none shared with any other.
 *  · SEEDLING (light)  sdl-*  a seed-stage startup pitch on warm cream paper. The signature is a growth STEM: one smooth line that rises from the left to the right of the
 *    slide, with leaves where the deck's milestones are and a coral bud at its tip (the agenda grows up it, the figures stand on it, the roadmap runs along it). Forest green
 *    and coral, a friendly serif heading face, pictures in soft organic arches over a tinted arch.
 * Everything is a plain PowerPoint shape (rounded bars, free-form leaves and arches), a native chart or a native table. Every word comes from the slide's own content.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
type Pt = [number, number]
const wide = (c: Ctx) => c.W >= c.H * 1.6
const isDarkOn = (bg: string) => contrastRatio(bg, '#FFFFFF') > contrastRatio(bg, '#000000')
const isDarkBg = (c: Ctx) => isDarkOn(c.bodyBg)
const P = (c: Ctx) => pal(c).primary
const A = (c: Ctx) => pal(c).accent

// ─────────────────────────── colours ───────────────────────────

/** a colour pushed towards black (or white, on a dark ground) until it reads at `need` on `on` */
function deepen(hex: string, need: number, on: string): string {
  const to = isDarkOn(on) ? '#FFFFFF' : '#000000'
  let x = hex
  for (let i = 0; i < 24 && contrastRatio(x, on) < need; i++) x = mix(x, to, 0.08)
  return x
}
/** the ink: a green so deep it reads as black (made from the primary), else the design's own text colour */
function ink(c: Ctx): string {
  if (isDarkBg(c)) return pal(c).textPrimary
  const d = mix(P(c), '#000000', 0.6)
  return contrastRatio(d, c.bodyBg) >= 10 ? d : pal(c).textPrimary
}
const forest = (c: Ctx, need = 4.5, on?: string) => deepen(P(c), need, on ?? c.bodyBg)
const coral = (c: Ctx, need = 4.5, on?: string) => deepen(A(c), need, on ?? c.bodyBg)
const quiet = (c: Ctx) => mix(ink(c), c.bodyBg, 0.3)
/** the soft sage of the cards and arches */
const sage = (c: Ctx, t = 0.86) => mix(P(c), c.bodyBg, t)
/** the soft coral of the second arch */
const blush = (c: Ctx, t = 0.82) => mix(A(c), c.bodyBg, t)
/** the stem and the darker leaves */
const stemCol = (c: Ctx) => forest(c, 3)
/** the lighter leaves */
const leafLight = (c: Ctx) => mix(stemCol(c), c.bodyBg, 0.42)

/** the parts of a subtitle written with separators ("Seed round · $2.5M · Tendril") */
const parts = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)
const isFigure = (p: string) => /^[+−-]?[₹$€£]?\d/.test(p)
const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'

// ═══════════════════════════ THE SIGNATURE ═══════════════════════════

/** a smooth line through the points (Catmull-Rom), sampled every `step` px */
function spline(pts: Pt[], step = 48): Pt[] {
  const out: Pt[] = [pts[0]!]
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]!, p1 = pts[i]!, p2 = pts[i + 1]!, p3 = pts[i + 2] ?? pts[i + 1]!
    const k = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step))
    for (let j = 1; j <= k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t
      const f = (a: number, b: number, cc: number, d: number) => 0.5 * (2 * b + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - d) * t2 + (-a + 3 * b - 3 * cc + d) * t3)
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])])
    }
  }
  return out
}
/** where a point sits a share `f` of the way along a sampled line, and the line's direction there (degrees) */
function along(s: Pt[], f: number): { x: number; y: number; a: number } {
  const lens = s.slice(1).map((p, i) => Math.hypot(p[0] - s[i]![0], p[1] - s[i]![1]))
  const total = lens.reduce((a, b) => a + b, 0)
  let d = Math.max(0, Math.min(1, f)) * total
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i]! || i === lens.length - 1) {
      const t = lens[i]! ? Math.min(1, d / lens[i]!) : 0
      const [x1, y1] = s[i]!, [x2, y2] = s[i + 1]!
      return { x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t, a: (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI }
    }
    d -= lens[i]!
  }
  const [x, y] = s[s.length - 1]!
  return { x, y, a: 0 }
}

/**
 * The stem: the smooth line drawn as a chain of short rounded bars (round joints, so it reads as one line in PowerPoint and on the screen). Locked decoration; each piece is
 * small, so the readability check never takes one for the ground behind a text.
 */
function stem(c: Ctx, pts: Pt[], o: { width?: number; color?: string } = {}): Pt[] {
  const s = spline(pts)
  const t = o.width ?? 9, col = o.color ?? stemCol(c)
  for (let k = 0; k < s.length - 1; k++) {
    const [x1, y1] = s[k]!, [x2, y2] = s[k + 1]!
    const L = Math.hypot(x2 - x1, y2 - y1)
    if (L < 0.5) continue
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2
    shape(c, col, Math.round((mx - (L + t) / 2) * 10) / 10, Math.round((my - t / 2) * 10) / 10, Math.round((L + t) * 10) / 10, t, { radius: t / 2, rotation: Math.round((Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI * 10) / 10, decorative: true })
  }
  return s
}

/** a leaf: a pointed oval, fuller near its base (fractions of its box, base at the left, tip at the right) */
const LEAF: Pt[] = (() => {
  const bulge = (t: number) => 0.5 * Math.sin(Math.PI * Math.pow(t, 0.72))
  const r3 = (x: number) => Math.round(x * 1000) / 1000
  const top: Pt[] = [], bot: Pt[] = []
  for (let i = 0; i <= 10; i++) top.push([r3(i / 10), r3(0.5 - bulge(i / 10))])
  for (let i = 9; i >= 1; i--) bot.push([r3(i / 10), r3(0.5 + bulge(i / 10) * 0.86)])
  return [...top, ...bot]
})()
/** one leaf growing from (bx, by) in the direction `deg` (0 = right, −90 = up) */
function leaf(c: Ctx, bx: number, by: number, len: number, deg: number, color: string) {
  const wd = Math.round(len * 0.44)
  const r = (deg * Math.PI) / 180
  const cx = bx + (Math.cos(r) * len) / 2, cy = by + (Math.sin(r) * len) / 2
  shape(c, color, Math.round(cx - len / 2), Math.round(cy - wd / 2), Math.round(len), wd, { shape: 'polygon', points: LEAF, rotation: Math.round(deg), decorative: true })
}
/** the coral bud at a stem's tip */
function bud(c: Ctx, x: number, y: number, r = 15) {
  shape(c, A(c), Math.round(x - r), Math.round(y - r), 2 * r, 2 * r, { shape: 'ellipse', decorative: true })
}
/**
 * A sprig: a stem through the points with `n` leaves along it, on alternate sides, smaller towards the tip, and a coral bud at the tip.
 * `from`/`to` limit where along the stem the leaves grow (shares of its length).
 */
function sprig(c: Ctx, pts: Pt[], n: number, o: { len?: number; width?: number; bud?: boolean; from?: number; to?: number; side?: 1 | -1 } = {}) {
  const s = stem(c, pts, o.width ? { width: o.width } : {})
  const L = o.len ?? 64, from = o.from ?? 0.18, to = o.to ?? 0.86
  for (let i = 0; i < n; i++) {
    const f = n === 1 ? (from + to) / 2 : from + ((to - from) * i) / (n - 1)
    const p = along(s, f)
    const side = (i % 2 === 0 ? 1 : -1) * (o.side ?? 1)
    leaf(c, p.x, p.y, L * (1 - 0.3 * f), p.a - 52 * side, i % 2 === 0 ? stemCol(c) : leafLight(c))
  }
  if (o.bud !== false) { const e = s[s.length - 1]!; bud(c, e[0], e[1], Math.round((o.width ?? 9) * 1.7)) }
  return s
}

/** the sprig at the top right of a content slide (the deck's mark): it rises from a seed at its left to a bud at the top-right corner */
function crown(c: Ctx) {
  const x1 = c.W - c.M - 8, y1 = c.M - 34
  const x0 = x1 - 380, y0 = c.M + 70
  shape(c, stemCol(c), x0 - 12, y0 - 2, 22, 22, { shape: 'ellipse', decorative: true })
  sprig(c, [[x0, y0 + 9], [x0 + 130, y0 + 4], [x0 + 260, y0 - 44], [x1, y1]], 4, { len: 56, width: 7, from: 0.3, to: 0.84 })
}

/** an arch: a box with a rounded top of height `cap` (one free-form shape, so a card stays one object) */
function archPoints(cap: number): Pt[] {
  const N = 40
  const r3 = (x: number) => Math.round(x * 10000) / 10000
  const pts: Pt[] = [[0, 1], [0, r3(cap)]]
  for (let k = 1; k < N; k++) { const th = Math.PI - (Math.PI * k) / N; pts.push([r3(0.5 + 0.5 * Math.cos(th)), r3(cap - cap * Math.sin(th))]) }
  pts.push([1, r3(cap)], [1, 1])
  return pts
}
function arch(c: Ctx, x: number, y: number, w: number, h: number, fill: string, o: { cap?: number; decorative?: boolean; animate?: boolean } = {}) {
  const cap = Math.min(h, o.cap ?? w / 2)
  return shape(c, fill, Math.round(x), Math.round(y), Math.round(w), Math.round(h), { shape: 'polygon', points: archPoints(cap / h), ...(o.decorative ? { decorative: true } : {}), ...(o.animate ? { animate: 'card' } : {}) })
}

/**
 * The picture in a soft arch over a second, tinted arch set behind it (to the upper left or right); without a picture, a sage arch with a tall sprig growing in it.
 * The arch stands on the slide's foot (it runs off the bottom edge). Returns whether a picture was placed.
 */
function photoArch(c: Ctx, x: number, y: number, w: number, h: number, o: { back?: 'left' | 'right'; src?: C<'split-image-text'>; tint?: 'sage' | 'blush' } = {}): boolean {
  const dx = (o.back ?? 'left') === 'left' ? -38 : 38
  const back = o.tint === 'blush' ? blush(c, 0.74) : sage(c, 0.78)
  arch(c, x + dx, y - 38, w, h + 38, back, { decorative: true })
  if (o.src) {
    const s = o.src
    c.els.push({ type: 'image', id: c.id(), x, y, width: w, height: h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, alt: s.imageAlt, fit: 'cover', clip: 'arch', prompt: s.imagePrompt, ...(s.imageUrl ? { src: s.imageUrl } : {}), ...(s.imageAttribution ? { attribution: s.imageAttribution } : {}), animation: { type: 'kenburns' as const, delay: 0, duration: 24000 } } as never)
    return true
  }
  if (c.photo) { picture(c, c.photo, x, y, w, h, { clip: 'arch', kb: false }); return true }
  // no picture: the arch in sage with a tall sprig rising in it
  arch(c, x, y, w, h, sage(c, 0.62), { decorative: true })
  const cx = x + w / 2, top = y + Math.min(w * 0.42, h * 0.3)
  const foot = Math.min(c.H, y + h)
  sprig(c, [[cx - w * 0.05, foot + 10], [cx + w * 0.06, foot - (foot - top) * 0.35], [cx - w * 0.04, foot - (foot - top) * 0.7], [cx + w * 0.03, top]], 6, { len: Math.min(150, w * 0.26), width: 12, from: 0.12, to: 0.82 })
  return false
}

// ─────────────────────────── type ───────────────────────────

/** small spaced capitals (a kicker, an index, a role) */
const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, o.size ?? 16, { uppercase: true, tracking: 2.5, weight: 700, min: 14, animate: false, color: o.color ?? coral(c), align: o.align ?? 'left', valign: o.valign ?? 'top' })

/** The heading of every content slide: the friendly serif, sentence case, with an optional coral kicker over it. Returns the y under it. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; kicker?: string | undefined; maxH?: number } = {}): number {
  let top = y
  if (o.kicker) { caps(c, o.kicker, x, top, w, 30); top += 44 }
  const size = o.size ?? 60
  const need = textNeed(c, 'title', [para(title)], w, size) * 1.05 + 6
  const h = Math.round(Math.min(o.maxH ?? size * 2.6, Math.max(size * 1.22, need)))
  text(c, 'title', [para(title)], x, top, w, h, size, { weight: 600, lineHeight: 1.08, min: 38, valign: 'top', color: ink(c), uppercase: false, tracking: -0.5 })
  return top + h
}
/** a sub-heading in the serif */
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 26, { weight: 600, uppercase: false, tracking: 0, min: 20, animate: false, valign: o.valign ?? 'top', align: o.align ?? 'left', color: o.color ?? ink(c) })
/** quiet body text */
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 18, { min: o.min ?? 16, animate: false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.weight ? { weight: o.weight } : {}) })
/** a small note inside a card */
const note = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center'; valign?: 'top' | 'middle' | 'bottom' } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, 16, { min: 14, animate: false, color: o.color ?? quiet(c), align: o.align ?? 'left', valign: o.valign ?? 'top', uppercase: false, tracking: 0 })
/** a title with its last word in coral italics (the cover's "fresh stock, less *waste*") */
function coralTail(c: Ctx, t: string): Para[number] {
  const w = t.trim().split(/\s+/)
  if (w.length < 2) return { runs: [{ text: t.trim() }] }
  return { runs: [{ text: w.slice(0, -1).join(' ') + ' ' }, { text: w[w.length - 1]!, color: coral(c, 3), italic: true }] }
}
/** a pill: a rounded sage capsule with a small leaf and the words in bold. Returns its width. */
function pill(c: Ctx, label: string, x: number, y: number, o: { size?: number; maxW?: number } = {}): number {
  const size = o.size ?? 20, shown = Math.round(size * 1.25), h = Math.round(shown * 2.3)
  const w = Math.min(o.maxW ?? Infinity, Math.round(label.length * shown * 0.6 + 96))
  const f = sage(c, 0.8)
  shape(c, f, x, y, w, h, { radius: Math.round(h / 2), animate: 'card' })
  leaf(c, x + 22, y + h / 2 + 8, 34, -40, stemCol(c))
  text(c, 'caption', [para(label)], x + 64, y, w - 84, h, size, { weight: 700, color: deepen(ink(c), 4.5, f), valign: 'middle', min: 14, animate: false, uppercase: false, tracking: 0 })
  return w
}

// ═══════════════════════════ COVERS ═══════════════════════════

/**
 * Title: the picture in a tall arch on the right (a sage arch behind it), a sprig climbing beside it to a coral bud; at the left a coral kicker, the name very large in the
 * serif with its last word in coral italics, the sentence under it, the subtitle's figures as leaf pills and the organisation at the foot. The subtitle's parts are sorted
 * by kind: the last is the organisation, ones that start with a figure become pills, a short one the kicker.
 */
function coverTitle(c: Ctx, s: Cover) {
  const ps = parts(s.subtitle)
  const org = ps.length >= 2 ? ps[ps.length - 1] : undefined
  const rest = ps.length >= 2 ? ps.slice(0, -1) : ps
  const figs = rest.filter((p) => isFigure(p) && p.length <= 26).slice(0, 3)
  const others = rest.filter((p) => !figs.includes(p))
  const kicker = others.find((p) => p.length <= 40)
  const sentence = others.filter((p) => p !== kicker).join(' · ')
  const ax = Math.round(c.W * 0.585), aw = c.W - c.M - ax, ay = c.M + 6
  photoArch(c, ax, ay, aw, c.H - ay, { back: 'left' })
  // the sprig climbing beside the arch
  const sx = ax - 92
  sprig(c, [[sx + 30, c.H + 12], [sx - 18, c.H * 0.8], [sx + 16, c.H * 0.62], [sx - 6, c.H * 0.44]], 5, { len: 74, width: 10, from: 0.14, to: 0.84 })
  const x = c.M, w = sx - 90 - c.M
  const tSize = 104
  const tH = Math.round(Math.min(400, Math.max(140, textNeed(c, 'title', [para(s.title)], w, tSize) * 1.06 + 8)))
  const sH = sentence ? Math.min(150, textNeed(c, 'subtitle', [para(sentence)], w, 26) + 14) : 0
  const block = (kicker ? 64 : 0) + tH + (sH ? 30 + sH : 0) + (figs.length ? 56 + 60 : 0)
  let y = Math.max(c.M + 10, Math.round(c.M + 10 + (c.bottom - 90 - c.M - block) * 0.4))
  if (kicker) { caps(c, kicker, x, y, w, 34, { size: 18 }); y += 64 }
  text(c, 'title', [coralTail(c, s.title)], x, y, w, tH, tSize, { weight: 600, lineHeight: 1.04, min: 56, valign: 'top', color: ink(c), uppercase: false, tracking: -1.5 })
  y += tH
  if (sentence) { text(c, 'subtitle', [para(sentence)], x, y + 30, w, sH, 26, { min: 22, animate: false, color: quiet(c), weight: 400, valign: 'top' }); y += 30 + sH }
  if (figs.length) {
    y += 56
    let px = x
    figs.forEach((f) => { const pw = Math.round(f.length * 26 * 0.6 + 96); if (px + pw <= x + w + 20) px += pill(c, f, px, y) + 16 })
  }
  if (org) {
    shape(c, stemCol(c), x, c.bottom - 30, 16, 16, { shape: 'ellipse', decorative: true })
    leaf(c, x + 8, c.bottom - 30, 30, -60, leafLight(c))
    text(c, 'caption', [{ runs: [{ text: org, bold: true }] }], x + 44, c.bottom - 50, w - 44, 50, 20, { min: 16, animate: false, valign: 'middle', color: ink(c), uppercase: false, tracking: 0 })
  }
}

/** Section: the section name large at the left over its line; at the right an arch (the picture when there is one) with a sprig rising beside it. */
function coverSection(c: Ctx, s: Cover) {
  const aw = Math.round(c.W * 0.3), ax = c.W - c.M - aw, ay = Math.round(c.H * 0.22)
  photoArch(c, ax, ay, aw, c.H - ay, { back: 'left', tint: 'blush' })
  const sx = ax - 80
  sprig(c, [[sx + 20, c.H + 12], [sx - 14, c.H * 0.78], [sx + 10, c.H * 0.56], [sx - 8, c.H * 0.36]], 5, { len: 68, width: 10 })
  const x = c.M, w = sx - 110 - c.M
  const size = 96
  const tH = Math.round(Math.min(size * 3.3, Math.max(size * 1.2, textNeed(c, 'title', [para(s.title)], w, size) * 1.06 + 6)))
  const sH = s.subtitle ? Math.min(160, textNeed(c, 'subtitle', [para(s.subtitle)], w, 26) + 12) : 0
  const y = Math.round((c.H - tH - (sH ? 36 + sH : 0)) / 2)
  text(c, 'title', [coralTail(c, s.title)], x, y, w, tH, size, { weight: 600, lineHeight: 1.05, min: 48, valign: 'bottom', color: ink(c), uppercase: false, tracking: -1 })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], x, y + tH + 36, w, sH, 26, { min: 22, animate: false, color: quiet(c), weight: 400, valign: 'top' })
}

/** Closing: the picture in an arch at the left with a sprig rising beside it; the closing words very large at the right, the contact lines under them, each after a leaf. */
function coverClosing(c: Ctx, s: Cover) {
  const ax = c.M, aw = Math.round(c.W * 0.33), ay = c.M + 6
  photoArch(c, ax, ay, aw, c.H - ay, { back: 'right', tint: 'blush' })
  const sx = ax + aw + 92
  sprig(c, [[sx - 30, c.H + 12], [sx + 16, c.H * 0.8], [sx - 14, c.H * 0.62], [sx + 6, c.H * 0.46]], 5, { len: 70, width: 10, side: -1 })
  const x = sx + 96, w = c.W - c.M - x
  const ps = parts(s.subtitle).slice(0, 4)
  const rowH = 84
  const size = 110
  const tH = Math.round(Math.min(380, Math.max(140, textNeed(c, 'title', [para(s.title)], w, size) * 1.06 + 8)))
  const total = tH + (ps.length ? 70 + ps.length * rowH : 0)
  const y = Math.max(c.M, Math.round((c.H - total) / 2 - 20))
  text(c, 'title', [coralTail(c, s.title)], x, y, w, tH, size, { weight: 600, lineHeight: 1.03, min: 52, valign: 'bottom', color: ink(c), uppercase: false, tracking: -1.5 })
  ps.forEach((p, i) => {
    const yy = y + tH + 70 + i * rowH
    leaf(c, x + 2, yy + rowH / 2 - 4, 36, -38, i % 2 ? leafLight(c) : stemCol(c))
    const m = p.match(/^([^:]{2,22}):\s+(.+)$/)
    const runs = m ? [{ text: `${m[1]}  `, bold: true, color: coral(c) }, { text: m[2]!, color: ink(c) }] : [{ text: p, color: ink(c) }]
    text(c, 'caption', [{ runs }], x + 56, yy, w - 56, rowH - 8, 24, { min: 16, animate: false, valign: 'middle', color: ink(c), uppercase: false, tracking: 0 })
  })
}

function coverSdl(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/**
 * The contents grow up the stem: it sweeps in from the bottom-left corner and climbs a column, each part a numbered node on it (the last one coral) with its name and line
 * beside it, leaves between the nodes. The heading at the top left.
 */
function agendaSdl(c: Ctx, s: C<'agenda'>) {
  const lw = Math.round(inner(c) * 0.36)
  head(c, s.title, c.M, c.M + 10, lw, { size: 72, maxH: 420 })
  const n = s.items.length
  const sx = c.M + Math.round(inner(c) * 0.44)
  const tx = sx + 76, tw = c.W - c.M - tx
  const gap = n > 6 ? 10 : 18
  const top = c.M + 10
  const rh = Math.min(124, (c.bottom - top - gap * (n - 1)) / n)
  const y0 = Math.round(top + (c.bottom - top - (rh * n + gap * (n - 1))) * 0.5)
  const yOf = (i: number) => y0 + i * (rh + gap) + rh / 2
  const yl = yOf(n - 1), yf = yOf(0)
  // the stem: in from the bottom-left corner, round the corner and up through every node to a bud over the first
  const pts: Pt[] = [[c.M + 30, c.H + 14], [c.M + 150, c.H - 190], [c.M + 400, c.H - 240], [sx - 130, Math.min(c.H - 90, yl + 40)], [sx, yl]]
  for (let i = n - 2; i >= 0; i--) pts.push([sx + (i % 2 ? 7 : -7), yOf(i)])
  pts.push([sx + 4, yf - rh / 2 - 26])
  const st = stem(c, pts, { width: 9 })
  bud(c, st[st.length - 1]![0], st[st.length - 1]![1], 14)
  // two leaves on the sweep, and one between each pair of nodes (on the open left side)
  ;[0.05, 0.12, 0.19, 0.26, 0.33].forEach((f, i) => { const p = along(st, f); leaf(c, p.x, p.y, 104 - i * 8, p.a - (i % 2 ? -54 : 54), i % 2 ? leafLight(c) : stemCol(c)) })
  for (let i = 0; i < n - 1; i++) leaf(c, sx - 2, (yOf(i) + yOf(i + 1)) / 2, Math.min(56, rh * 0.5), i % 2 ? -150 : -128, i % 2 ? stemCol(c) : leafLight(c))
  const r = Math.min(30, rh * 0.32)
  s.items.forEach((it, i) => {
    const y = yOf(i)
    const last = i === n - 1
    const f = solid(last ? A(c) : P(c))
    shape(c, f, sx - r, y - r, 2 * r, 2 * r, { shape: 'ellipse', animate: 'card' })
    text(c, 'caption', [para(n2(i))], sx - r, y - r, 2 * r, 2 * r, 16, { weight: 700, align: 'center', valign: 'middle', min: 14, animate: false, color: inkOn(c, f), uppercase: false, tracking: 0 })
    const ry = y - rh / 2
    if (it.detail && rh >= 84) {
      const lh = Math.round(rh * 0.52)
      sub(c, it.label, tx, ry, tw, lh, { size: 30, valign: 'bottom' })
      body(c, [para(it.detail)], tx, ry + lh + 2, tw, rh - lh - 2, { size: 18, min: 15 })
    } else sub(c, it.label, tx, ry, tw, rh, { size: 28, valign: 'middle' })
  })
}

/**
 * Figures that grow: a row of sage cards rising in height from left to right (the last one solid forest), the stem running over their tops with a pair of leaves at each
 * card and a bud past the last. Each card: its index, the value large in the serif, its name and note at the foot.
 */
function metricsSdl(c: Ctx, s: C<'metrics'>) {
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.7)
  const n = s.metrics.length
  const gap = 28
  const cw = (inner(c) - gap * (n - 1)) / n
  const pad = 34
  const lh = Math.min(96, Math.max(...s.metrics.map((m) => textNeed(c, 'heading', [para(m.label)], cw - 2 * pad, 24))) + 6)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(120, Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'caption', [para(m.detail)], cw - 2 * pad, 16) : 0))) + 8) : 0
  const vH = 108
  const need = pad + 30 + 18 + vH + 10 + lh + (dh ? 8 + dh : 0) + pad
  const room = c.bottom - (y0 + 130)
  const hLast = Math.max(need, room)
  const step = Math.max(0, Math.min(100, (hLast - need) / Math.max(1, n - 1)))
  const tops = s.metrics.map((_, i) => c.bottom - (hLast - step * (n - 1 - i)))
  // the stem over the card tops
  const pts: Pt[] = [[c.M - 60, tops[0]! - 20]]
  s.metrics.forEach((_, i) => pts.push([c.M + i * (cw + gap) + cw * 0.5, tops[i]! - 52]))
  pts.push([c.W - c.M - 30, tops[n - 1]! - 120])
  const st = stem(c, pts, { width: 9 })
  const tip = st[st.length - 1]!
  bud(c, tip[0], tip[1], 15)
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + gap), top = tops[i]!, h = c.bottom - top
    const last = i === n - 1
    // the pair of leaves where the stem passes over the card
    const nx = x + cw * 0.5, ny = top - 52
    leaf(c, nx, ny, 62, -132, i % 2 ? leafLight(c) : stemCol(c))
    leaf(c, nx, ny, 54, -42, i % 2 ? stemCol(c) : leafLight(c))
    shape(c, stemCol(c), nx - 9, ny - 9, 18, 18, { shape: 'ellipse', decorative: true })
    const f = last ? solid(P(c)) : sage(c, 0.84)
    shape(c, f, x, top, cw, h, { radius: 26, animate: 'card' })
    const fg = last ? inkOn(c, f) : ink(c)
    caps(c, n2(i), x + pad, top + pad - 6, 120, 30, { color: last ? inkOn(c, f) : coral(c, 4.5, f) })
    const ly = c.bottom - pad - (dh ? dh + 8 : 0) - lh
    text(c, 'metric', [para(m.value)], x + pad, ly - 10 - vH, cw - 2 * pad, vH, 84, { weight: 600, tracking: -1.5, valign: 'bottom', min: 40, color: fg })
    sub(c, m.label, x + pad, ly, cw - 2 * pad, lh, { size: 24, color: fg })
    if (m.detail) note(c, m.detail, x + pad, ly + lh + 8, cw - 2 * pad, dh, { color: last ? inkOn(c, f) : quiet(c) })
  })
}

const timeLike = (s: C<'chart'>) => !isPie(s) && /^(Q[1-4]|H[12]|FY|W\d|Week|Month|Year|(19|20)\d\d|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.test((s.labels[0] ?? '').trim())
/** a chart figure with its unit: the chart's own, else a short unit written in brackets at the end of its title ("($k)" gives "$38k") */
function reading(s: C<'chart'>, x: number): string {
  if (s.unit) return withUnit(fmt(x), s.unit)
  const u = s.title.match(/\(([^(),]{1,10})\)\s*$/)?.[1]?.trim()
  if (!u) return fmt(x)
  const cur = u.match(/^([₹$€£])\s*(.*)$/)
  if (cur) return `${cur[1]}${fmt(x)}${cur[2] ? (cur[2].length <= 2 ? cur[2] : ` ${cur[2]}`) : ''}`
  return u === '%' ? `${fmt(x)}%` : `${fmt(x)} ${u}`
}
/**
 * The chart on the left in forest, its one coral mark (the latest bar, the first line, the largest slice); at the right a sage arch holding the latest figure and the
 * takeaway, a sprig growing from its top.
 */
function chartSdl(c: Ctx, s: C<'chart'>) {
  const range = !isPie(s) && s.labels.length > 1 ? `${s.labels[0]} – ${s.labels[s.labels.length - 1]}` : undefined
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.6, { kicker: range && range.length <= 40 ? range : undefined }) + 40
  const cw = Math.round(inner(c) * 0.62)
  const single = s.chartType === 'bar' && s.series.length === 1
  const v = s.series[0]?.values ?? []
  const tones = [forest(c, 3), A(c), leafLight(c), mix(A(c), c.bodyBg, 0.5), mix(P(c), c.bodyBg, 0.65), mix(stemCol(c), '#000000', 0.3)]
  let colors: string[]
  let highlight: string[] | undefined
  if (single) { colors = [forest(c, 3), A(c)]; const at = Math.min(v.length, s.labels.length) - 1; highlight = at >= 0 ? [s.labels[at]!] : undefined }
  else if (isPie(s)) colors = s.labels.map((_, i) => tones[i % tones.length]!)
  else colors = s.series.map((_, i) => tones[i % tones.length]!)
  const nKeys = isPie(s) ? s.labels.length : s.series.length
  c.els.push({ type: 'chart', id: c.id(), x: c.M, y: y0, width: cw, height: c.bottom - y0, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), colors, legend: nKeys > 1 ? 'bottom' : 'none', ...(highlight ? { highlight } : {}), animation: { type: 'zoom', delay: 200, duration: 700 } } as never)
  // the arch that reads the chart
  const px = c.M + cw + 64, pw = c.W - c.M - px
  const py = Math.max(y0 + 40, c.M + 170), ph = c.bottom - py
  const cap = Math.round(pw * 0.3)
  const f = sage(c, 0.84)
  arch(c, px, py, pw, ph, f, { cap, animate: true })
  const mx = px + pw / 2
  sprig(c, [[mx, py + 6], [mx + 10, py - 50], [mx - 12, py - 100], [mx + 14, py - 150]], 3, { len: 58, width: 8, from: 0.2, to: 0.8 })
  const pad = 40, ix = px + pad, iw = pw - 2 * pad
  const at = isPie(s) ? v.indexOf(Math.max(...v)) : Math.min(v.length, s.labels.length) - 1
  const has = at >= 0 && v[at] !== undefined
  let y = py + Math.round(cap * 0.7)
  if (has) {
    const capT = isPie(s) ? (s.labels[at] ?? '') : [s.labels[at] ?? '', s.series.length > 1 ? s.series[0]!.name : ''].filter(Boolean).join(' · ')
    caps(c, capT, ix, y, iw, 30, { align: 'center', color: coral(c, 4.5, f) })
    text(c, 'metric', [para(reading(s, v[at]!))], ix, y + 36, iw, 110, 88, { weight: 600, tracking: -2, valign: 'middle', align: 'center', min: 40, color: ink(c) })
    y += 36 + 110 + 22
    leaf(c, mx - 30, y, 30, -160, leafLight(c)); leaf(c, mx + 30, y, 30, -20, stemCol(c))
    shape(c, stemCol(c), mx - 30, y - 2, 60, 4, { radius: 2, decorative: true })
    y += 30
  }
  const st = seriesStats(s)
  const change = timeLike(s) && st.change !== undefined && Math.abs(st.change) >= 1 ? `${st.change > 0 ? '+' : '−'}${Math.round(Math.abs(st.change))}% since ${s.labels[0]}` : ''
  const chH = change ? 56 : 0
  body(c, [para(s.takeaway)], ix, y, iw, c.bottom - pad - chH - y, { size: 20, color: ink(c), min: 16, align: 'center' })
  if (change) caps(c, change, ix, c.bottom - pad - 30, iw, 30, { align: 'center', color: forest(c, 4.5, f) })
}

/** the one cell to mark: the last column of a "Total" row, else the largest figure of a plan / target column */
function markCell(s: C<'table'>): { row: number; column: number } | null {
  if (s.header.length < 2) return null
  const num = (t: string) => { const m = t.replace(/,/g, '').match(/-?\d+(?:\.\d+)?/); return m ? Number.parseFloat(m[0]) : Number.NaN }
  const numeric = (i: number) => s.rows.filter((r) => Number.isFinite(num(r[i] ?? ''))).length >= Math.max(2, s.rows.length - 1)
  const cols = s.header.map((_, i) => i).filter((i) => i > 0 && numeric(i))
  if (!cols.length) return null
  const col = cols.find((i) => /target|goal|plan|total|margin|ltv/i.test(s.header[i] ?? '')) ?? cols[cols.length - 1]!
  const total = s.rows.findIndex((r) => /^(total|overall|all|blended)\b/i.test((r[0] ?? '').trim()))
  if (total >= 0 && Number.isFinite(num(s.rows[total]![col] ?? ''))) return { row: total, column: col }
  const vals = s.rows.map((r) => num(r[col] ?? ''))
  const best = vals.reduce((bi, x, i) => (Number.isFinite(x) && (bi < 0 || x > vals[bi]!) ? i : bi), -1)
  return best >= 0 ? { row: best, column: col } : null
}
/** A planting table: a forest header band, open rows with a soft sage stripe, one cell in soft coral; the crown sprig at the top right. */
function tableSdl(c: Ctx, s: C<'table'>) {
  crown(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.68) + 48
  const room = c.bottom - y0
  const shares = s.header.map((_, i) => (i === 0 ? (s.header.length > 3 ? 1.5 : 1.25) : 1))
  const t = fitTable(c, s.header, s.rows, inner(c), room, { max: 40, min: 20, weights: shares })
  const y = y0 + Math.round(Math.max(0, room - t.h) * 0.4)
  const hl = markCell(s)
  const hf = solid(P(c))
  c.els.push({ type: 'table', id: c.id(), x: c.M, y, width: inner(c), height: t.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: t.f, columnWidths: t.shares, headerFill: hf, headerColor: inkOn(c, hf), rowFill: 'none', altRowFill: sage(c, 0.9), textColor: ink(c), borderColor: sage(c, 0.62), ...(hl ? { highlights: [{ ...hl, fill: blush(c, 0.7) }] } : {}), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/**
 * The market as rings of seed: one circle inside the next, standing on one baseline (the outermost the widest stage, the innermost coral), each stage's figure in its band;
 * at the right each stage's name and line, joined to its ring by a tendril. The crown sprig at the top right.
 */
function funnelSdl(c: Ctx, s: C<'funnel'>) {
  crown(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.68) + 40
  const n = s.stages.length
  const R = Math.round(Math.min((c.bottom - y0) / 2, inner(c) * 0.22))
  const cx = c.M + R + 10, base = c.bottom
  const step = Math.min(0.22, 0.72 / n)
  const radii = s.stages.map((_, i) => Math.round(R * (1 - step * i)))
  const tones = s.stages.map((_, i) => (i === n - 1 ? solid(A(c)) : mix(P(c), c.bodyBg, 0.86 - (0.6 * i) / Math.max(1, n - 2))))
  const fills = tones.map((t, i) => (i === n - 1 ? t : i >= n - 2 && n > 2 ? solid(t) : t))
  const bandY = (i: number) => (i === n - 1 ? base - radii[i]! : base - 2 * radii[i]! + (radii[i]! - radii[i + 1]!))
  s.stages.forEach((_, i) => { const r = radii[i]!; shape(c, fills[i]!, cx - r, base - 2 * r, 2 * r, 2 * r, { shape: 'ellipse', animate: 'card' }) })
  // the rows at the right
  const rx = cx + R + 120, rw = c.W - c.M - rx
  const top = base - 2 * R
  const rowH = (base - top) / n
  s.stages.forEach((st, i) => {
    const r = radii[i]!
    const by = bandY(i)
    const bandH = i === n - 1 ? 2 * r : 2 * (r - radii[i + 1]!)
    // the figure in its band
    if (st.value) {
      const vh = Math.min(i === n - 1 ? r * 0.9 : bandH - 14, 90)
      const vw = i === n - 1 ? r * 1.6 : Math.min(2 * Math.sqrt(Math.max(0, (bandH / 2) * (2 * r - bandH / 2))) - 40, R * 1.2)
      text(c, 'metric', [para(st.value)], cx - vw / 2, by - vh / 2, vw, vh, Math.min(60, Math.round(vh * 0.7)), { weight: 600, align: 'center', valign: 'middle', min: 26, tracking: -1, color: inkOn(c, fills[i]!) })
    }
    // the tendril from the band to the row
    const ry = top + i * rowH + rowH / 2
    const sx = i === n - 1 ? cx + r * 0.62 : cx + Math.min(R * 0.62, Math.sqrt(Math.max(0, (bandH / 2) * (2 * r - bandH / 2))) - 6)
    stem(c, [[sx, by], [sx + (rx - 40 - sx) * 0.55, by + (ry - by) * 0.2], [rx - 40, ry]], { width: 4 })
    shape(c, stemCol(c), sx - 8, by - 8, 16, 16, { shape: 'ellipse', decorative: true })
    leaf(c, rx - 40, ry, 30, -20, i === n - 1 ? A(c) : stemCol(c))
    const yy = top + i * rowH
    if (st.detail) {
      const lh = Math.min(70, Math.round(rowH * 0.42))
      sub(c, st.label, rx, yy + rowH / 2 - lh, rw, lh, { size: 28, valign: 'bottom' })
      body(c, [para(st.detail)], rx, yy + rowH / 2 + 2, rw, rowH / 2 - 6, { size: 17, min: 15 })
    } else sub(c, st.label, rx, yy, rw, rowH, { size: 28, valign: 'middle' })
  })
}

/**
 * The roadmap along the stem: it rises gently from the left across the slide, a bud at each milestone (the last one coral) with a leaf; under each a sage card with the
 * step's name and line, the cards growing taller to the right as the stem climbs.
 */
function timelineSdl(c: Ctx, s: C<'timeline'>) {
  const n = s.steps.length
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.7)
  const gap = 22
  const cw = (inner(c) - gap * (n - 1)) / n
  const pad = 28
  const lh = Math.min(96, Math.max(...s.steps.map((x) => textNeed(c, 'heading', [para(x.label)], cw - 2 * pad, 26))) + 6)
  const bh = Math.max(...s.steps.map((x) => textNeed(c, 'body', [para(x.detail)], cw - 2 * pad, 18))) + 8
  const cardH = Math.max(240, pad + 32 + lh + 10 + bh + pad + 20)
  const yLow0 = c.bottom - cardH - 56
  const yHigh = y0 + 90
  const rise = Math.max(0, Math.min(130, (yLow0 - yHigh) / Math.max(1, n - 1)))
  const yLow = yHigh + rise * (n - 1)
  const xs = s.steps.map((_, i) => c.M + i * (cw + gap) + cw / 2)
  const ys = s.steps.map((_, i) => yLow - rise * i)
  const pts: Pt[] = [[-20, yLow + 70], ...xs.map((x, i): Pt => [x, ys[i]!]), [c.W + 20, yHigh - rise - 10]]
  const st = stem(c, pts, { width: 10 })
  void st
  s.steps.forEach((x, i) => {
    const last = i === n - 1
    const px = xs[i]!, py = ys[i]!
    leaf(c, px, py, 64, i % 2 ? -50 : -130, i % 2 ? leafLight(c) : stemCol(c))
    const f = solid(last ? A(c) : P(c))
    shape(c, f, px - 22, py - 22, 44, 44, { shape: 'ellipse', animate: 'card' })
    const cy = py + 56, ch = Math.min(c.bottom - cy, cardH + (i === n - 1 ? 0 : 0))
    const cf = sage(c, 0.86)
    shape(c, cf, px - cw / 2, cy, cw, ch, { radius: 24, animate: 'card' })
    caps(c, n2(i), px - cw / 2 + pad, cy + pad - 4, cw - 2 * pad, 28, { color: coral(c, 4.5, cf) })
    const li = Math.min(lh, textNeed(c, 'heading', [para(x.label)], cw - 2 * pad, 26) + 6)
    sub(c, x.label, px - cw / 2 + pad, cy + pad + 32, cw - 2 * pad, li, { size: 26 })
    body(c, [para(x.detail)], px - cw / 2 + pad, cy + pad + 32 + li + 10, cw - 2 * pad, ch - (pad + 32 + li + 10) - pad, { size: 18, min: 15, color: mix(ink(c), cf, 0.18) })
  })
}

/**
 * Ideas as arches: sage arches standing on one line, a little taller each to the right, a sprig on each crown with one more leaf than the one before; in each the index in
 * coral, the idea in the serif and its line. The intro under the heading.
 */
function pillarsSdl(c: Ctx, s: C<'pillars'>) {
  let y = head(c, s.title, c.M, c.M + 10, inner(c) * 0.7)
  if (s.intro) {
    const ih = Math.min(120, textNeed(c, 'body', [para(s.intro)], inner(c) * 0.62, 18) + 8)
    body(c, [para(s.intro)], c.M, y + 14, inner(c) * 0.62, ih, { size: 18 })
    y += 14 + ih
  }
  const n = s.pillars.length
  const gap = 30
  const cw = (inner(c) - gap * (n - 1)) / n
  const pad = 34
  const cap = Math.round(cw * 0.32)
  const hh = Math.min(120, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 2 * pad, 28))) + 6)
  const dh = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 2 * pad, 19))) + 8
  const need = Math.round(cap * 0.62) + 34 + hh + 12 + dh + pad
  const sprout = 150
  const rise = 26
  const tallest = Math.max(need + rise * (n - 1), Math.min(c.bottom - (y + sprout + 20), need + rise * (n - 1) + 50))
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    const h = tallest - rise * (n - 1 - i)
    const top = c.bottom - h
    const f = i === n - 1 ? blush(c, 0.8) : sage(c, 0.84)
    arch(c, x, top, cw, h, f, { cap, animate: true })
    const mx = x + cw / 2, sh = Math.max(70, Math.min(top - y - 40, 100 + 36 * i))
    sprig(c, [[mx, top + 4], [mx + 8, top - sh * 0.4], [mx - 8, top - sh * 0.75], [mx + 4, top - sh]], i + 1, { len: 50, width: 7, from: 0.3, to: 0.75 })
    const free = h - need
    let yy = top + Math.round(cap * 0.62) + Math.max(0, Math.round(free * 0.5))
    caps(c, n2(i), x + pad, yy, cw - 2 * pad, 28, { color: coral(c, 4.5, f), align: 'center', size: 18 })
    yy += 34
    sub(c, p.heading, x + pad, yy, cw - 2 * pad, hh, { size: 28, align: 'center' })
    yy += hh + 12
    body(c, [para(p.detail)], x + pad, yy, cw - 2 * pad, c.bottom - pad - yy, { size: 19, min: 15, align: 'center', color: mix(ink(c), f, 0.16) })
  })
}

/** The team in arch portraits: each person's initials large in the serif inside a soft arch (sage and coral by turns), the name, the role in coral capitals and a short line. */
function teamSdl(c: Ctx, s: C<'team'>) {
  crown(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.66) + 40
  const n = s.people.length
  const gap = n > 4 ? 26 : 40
  const cw = Math.min(400, (inner(c) - gap * (n - 1)) / n)
  const total = cw * n + gap * (n - 1)
  const x0 = c.M + (inner(c) - total) / 2
  const nh = Math.min(84, Math.max(...s.people.map((p) => textNeed(c, 'heading', [para(p.name)], cw, 24))) + 4)
  const rh = Math.min(70, Math.max(...s.people.map((p) => textNeed(c, 'caption', [para(p.role.toUpperCase())], cw, 15))) + 4)
  const bh = s.people.some((p) => p.bio) ? Math.min(150, Math.max(...s.people.map((p) => (p.bio ? textNeed(c, 'body', [para(p.bio)], cw, 16) : 0))) + 6) : 0
  const textH = 20 + nh + 6 + rh + (bh ? 10 + bh : 0)
  const ah = Math.max(150, Math.min(cw * 1.02, c.bottom - y0 - textH))
  const blockH = ah + textH
  const yA = y0 + Math.max(0, (c.bottom - y0 - blockH) * 0.4)
  s.people.forEach((p, i) => {
    const x = x0 + i * (cw + gap)
    const f = i % 2 ? blush(c, 0.74) : sage(c, 0.78)
    arch(c, x, yA, cw, ah, f, { cap: Math.min(cw / 2, ah * 0.6), animate: true })
    leaf(c, x + cw - 40, yA + ah - 26, 44, -120, i % 2 ? stemCol(c) : A(c))
    text(c, 'metric', [para(initialsOf(p.name))], x, yA + ah * 0.22, cw, ah * 0.7, Math.round(Math.min(110, cw * 0.32)), { weight: 600, align: 'center', valign: 'middle', min: 40, color: forest(c, 4.5, f), tracking: 0 })
    let y = yA + ah + 20
    sub(c, p.name, x, y, cw, nh, { size: 24, align: 'center' })
    y += nh + 6
    caps(c, p.role, x, y, cw, rh, { size: 15, align: 'center' })
    y += rh
    if (p.bio) body(c, [para(p.bio)], x, y + 10, cw, bh, { size: 16, min: 14, align: 'center' })
  })
}

/**
 * One figure very large in coral, what it is under it, the context as lines each after a leaf; the picture in an arch at the left with a sprig climbing beside it (without
 * a picture, the sage arch with a tall sprig in it).
 */
function bigNumberSdl(c: Ctx, s: C<'big-number'>) {
  const ax = c.M, aw = Math.round(c.W * 0.3), ay = c.M + 30
  photoArch(c, ax, ay, aw, c.H - ay, { back: 'right' })
  const sx = ax + aw + 80
  sprig(c, [[sx - 20, c.H + 12], [sx + 12, c.H * 0.82], [sx - 10, c.H * 0.66], [sx + 6, c.H * 0.52]], 4, { len: 62, width: 9, side: -1 })
  const x = sx + 90, w = c.W - c.M - x
  const y0 = s.title ? head(c, s.title, x, c.M + 10, w, { size: 48, maxH: 140 }) + 6 : c.M
  const n = s.context.length
  const rowGap = 14
  const ctxH = n ? s.context.map((t) => Math.max(56, textNeed(c, 'body', [para(t)], w - 70, 18) + 8)).reduce((a, b) => a + b + rowGap, -rowGap) : 0
  const labelH = Math.min(120, textNeed(c, 'subtitle', [para(s.label)], w, 24) + 10)
  const vh = Math.max(150, c.bottom - ctxH - (n ? 44 : 0) - labelH - 14 - y0)
  text(c, 'metric', [para(s.value)], x, y0, w, vh, 210, { weight: 600, tracking: -4, valign: 'bottom', min: 80, color: coral(c, 3), lineHeight: 1 })
  text(c, 'subtitle', [para(s.label)], x, y0 + vh + 14, w, labelH, 24, { min: 20, animate: false, color: ink(c), weight: 500, valign: 'top' })
  if (!n) return
  let y = c.bottom - ctxH
  shape(c, sage(c, 0.6), x, y - 24, w, 3, { radius: 1, decorative: true })
  s.context.forEach((t, i) => {
    const h = Math.max(56, textNeed(c, 'body', [para(t)], w - 70, 18) + 8)
    leaf(c, x + 2, y + 22, 38, -32, i % 2 ? leafLight(c) : stemCol(c))
    body(c, [para(t)], x + 70, y, w - 70, h, { size: 18, color: ink(c), min: 15 })
    y += h + rowGap
  })
}

/** The words large in the serif's italic beside the speaker's picture in a tall arch on the right; a coral opening mark over them, the speaker under a short leafy stem. */
function quoteSdl(c: Ctx, s: C<'quote'>) {
  // a quote slide is given the plain surface as its ground; this design keeps the cream paper of every other slide (a locked full-bleed ground under everything)
  const ground = pal(c).background
  if (c.bodyBg !== ground) { shape(c, ground, 0, 0, c.W, c.H, { decorative: true, z: -100 }); c.bodyBg = ground }
  const aw = Math.round(c.W * 0.27), ax = c.W - c.M - aw, ay = c.M + 40
  const has = !!c.photo
  if (has) photoArch(c, ax, ay, aw, c.H - ay, { back: 'left', tint: 'blush' })
  const x = has ? c.M + 40 : c.M + inner(c) * 0.1, w = (has ? ax - 140 : c.W - c.M - inner(c) * 0.1) - x
  if (!has) sprig(c, [[c.M - 30, c.H + 10], [c.M + 20, c.H * 0.7], [c.M - 6, c.H * 0.45], [c.M + 18, c.H * 0.28]], 5, { len: 66, width: 9 })
  text(c, 'metric', [para('“')], x - 8, c.M - 20, 180, 180, 220, { weight: 600, color: coral(c, 3), valign: 'top', min: 120, animate: false, lineHeight: 1 })
  const ah = s.attribution ? 130 : 0
  text(c, 'title', [{ runs: [{ text: s.quote, italic: true }] }], x, c.M + 150, w, c.bottom - c.M - 150 - ah - 40, 64, { weight: 500, tracking: -0.5, lineHeight: 1.18, valign: 'middle', min: 30, color: ink(c), uppercase: false })
  if (!s.attribution) return
  const y = c.bottom - ah
  const st = stem(c, [[x, y + 10], [x + 120, y + 4], [x + 230, y - 10]], { width: 7 })
  const p = along(st, 0.55)
  leaf(c, p.x, p.y, 40, p.a - 55, stemCol(c))
  leaf(c, p.x + 50, p.y - 4, 34, p.a + 40, leafLight(c))
  bud(c, x + 230, y - 10, 11)
  const m = s.attribution.match(/^([^,—–]+)[,—–]\s*(.+)$/)
  if (m) {
    sub(c, m[1]!.trim(), x, y + 30, w, 44, { size: 26 })
    caps(c, m[2]!.trim(), x, y + 80, w, 44)
  } else sub(c, s.attribution, x, y + 30, w, 80, { size: 26 })
}

/** The heading and the points at the left, each point after a leaf (the first coral); the slide's own picture in a tall arch on the right, a sprig climbing beside it. */
function splitSdl(c: Ctx, s: C<'split-image-text'>) {
  const aw = Math.round(c.W * 0.32), ax = c.W - c.M - aw, ay = c.M + 6
  photoArch(c, ax, ay, aw, c.H - ay, { back: 'left', src: s })
  const sx = ax - 84
  sprig(c, [[sx + 20, c.H + 12], [sx - 12, c.H * 0.82], [sx + 10, c.H * 0.66], [sx - 6, c.H * 0.5]], 4, { len: 62, width: 9 })
  const x = c.M, w = sx - 80 - c.M
  const y0 = head(c, s.title, x, c.M + 10, w) + 46
  const n = s.bullets.length
  const gap = Math.min(56, Math.max(22, (c.bottom - y0 - s.bullets.map((b, i) => textNeed(c, 'body', [para(b)], w - 76, i === 0 ? 24 : 22) + 10).reduce((a, b) => a + b, 0)) / Math.max(1, n) * 0.6))
  const needs = s.bullets.map((b, i) => textNeed(c, 'body', [para(b)], w - 76, i === 0 ? 24 : 22) + 10)
  const room = c.bottom - y0 - gap * Math.max(0, n - 1)
  const total = needs.reduce((a, b) => a + b, 0)
  const scale = total > room ? room / total : 1
  let y = y0
  s.bullets.forEach((b, i) => {
    const h = Math.max(40, Math.floor(needs[i]! * scale))
    const first = i === 0
    leaf(c, x + 2, y + 26, 50, -30, first ? A(c) : i % 2 ? leafLight(c) : stemCol(c))
    body(c, [para(b)], x + 76, y, w - 76, h, { size: first ? 24 : 22, color: first ? ink(c) : mix(ink(c), c.bodyBg, 0.14), weight: first ? 600 : 400, min: 15 })
    y += h + gap
  })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'sdl-stem': { draw: agendaSdl, fits: wide } },
    metrics: { 'sdl-growth': { draw: metricsSdl, fits: wide } },
    chart: { 'sdl-harvest': { draw: chartSdl, fits: wide } },
    table: { 'sdl-planting': { draw: tableSdl, fits: wide } },
    funnel: { 'sdl-rings': { draw: funnelSdl, fits: wide } },
    timeline: { 'sdl-season': { draw: timelineSdl, fits: wide } },
    pillars: { 'sdl-arches': { draw: pillarsSdl, fits: wide } },
    team: { 'sdl-portraits': { draw: teamSdl, fits: wide } },
    'big-number': { 'sdl-yield': { draw: bigNumberSdl, own: true, fits: wide } },
    quote: { 'sdl-voice': { draw: quoteSdl, own: true, fits: wide } },
    'split-image-text': { 'sdl-window': { draw: splitSdl, fits: wide } },
  },
  covers: { 'sdl-cover': { draw: coverSdl, fits: wide } },
}
