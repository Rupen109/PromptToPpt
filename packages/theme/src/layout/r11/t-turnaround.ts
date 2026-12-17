import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { contrastRatio, fmt, inner, mix, n2, onBg, pal, para, picture, seriesStats, shape, solid, text, textNeed, withUnit, type Ctx, type Cover, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 11, Case Studies (FREE DOWNLOAD, 2026-12-17): the compositions of one template, none shared with any other (docs/TEMPLATE_REDESIGN_PLAN.md "Round 4" to "Round 7").
 *  · TURNAROUND (light)  trn-*  a client case study told in two halves: a muted grey "before" side meets a bright teal "after" side, and a round teal arrow (the
 *    "turn") sits on the seam between them. The cover shows one picture twice over (black and white on the left, colour on the right); comparisons, the case at a glance,
 *    the big result and the client's quote are split panels; processes, timelines and agendas shade from grey into teal; charts draw the past in grey and the latest in
 *    teal. Charcoal type on a clean white ground. Every object is a plain PowerPoint shape, picture, text box, native chart or native table.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
type Mut = { focus?: unknown; animation?: unknown; filter?: unknown; overlay?: unknown }
const wide = (c: Ctx) => c.W >= c.H * 1.6
const isDarkBg = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
const P = (c: Ctx) => pal(c).primary
/** the charcoal ink: the design's accent when it is that dark, else its text colour */
function ink(c: Ctx): string {
  if (isDarkBg(c)) return pal(c).textPrimary
  const a = pal(c).accent
  return contrastRatio(a, c.bodyBg) >= 10 ? a : pal(c).textPrimary
}
/** the greys of the "before" side: a pale panel, a mid grey for ornaments, a darker stone (the grey end of every grey → teal ramp) */
const fog = (c: Ctx) => mix(c.bodyBg, ink(c), isDarkBg(c) ? 0.1 : 0.065)
const fog2 = (c: Ctx) => mix(c.bodyBg, ink(c), 0.14)
const ash = (c: Ctx) => mix(c.bodyBg, ink(c), 0.3)
const stone = (c: Ctx) => mix(c.bodyBg, ink(c), 0.52)
/** a colour pushed toward the ink until it reads at `need` on `on` */
function deepen(c: Ctx, hex: string, need: number, on: string): string {
  let x = hex
  for (let i = 0; i < 20 && contrastRatio(x, on) < need; i++) x = mix(x, ink(c), 0.12)
  return x
}
/** muted grey words (the "before" voice) */
const mute = (c: Ctx, on = c.bodyBg) => deepen(c, mix(ink(c), c.bodyBg, 0.4), 4.5, on)
/** teal words */
const teal = (c: Ctx, need = 4.5, on = c.bodyBg) => deepen(c, P(c), need, on)
const tealT = (c: Ctx, t: number) => mix(P(c), c.bodyBg, t)
/** the turnaround ramp: stone grey at 0, teal at 1 */
const ramp = (c: Ctx, t: number) => mix(stone(c), P(c), Math.max(0, Math.min(1, t)))
/** the parts of a subtitle written with separators ("Client case study · Harbor Lane · 2026") */
const parts = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)
const isFigure = (p: string) => /^[+−-]?[₹$€£]?\d/.test(p)
const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
const FIG = String.raw`[+−-]?[₹$€£]?\d[\d.,]*(?:\s?(?:%|Cr|L|M|K|k|bn|h|d|x|pts)(?![A-Za-z]))?`
/** "96.1% → 99.6% order accuracy": a before → after pair of figures, and the words after them */
function pairOf(p: string): { from: string; to: string; rest: string } | undefined {
  const m = p.match(new RegExp(`^(${FIG})\\s*(?:→|->|➝|⟶)\\s*(${FIG})(?:\\s+(.*))?$`))
  return m ? { from: m[1]!.trim(), to: m[2]!.trim(), rest: (m[3] ?? '').trim() } : undefined
}

// ═══════════════════════════ THE SIGNATURE ═══════════════════════════

/**
 * The turn: a round teal arrow on a seam (grey side to teal side), ringed in the ground colour so it reads on both panels. Drawn arrow, no glyph; locked decoration.
 */
function turn(c: Ctx, cx: number, cy: number, r: number, o: { dir?: 'right' | 'down'; halo?: string | false; fill?: string } = {}) {
  const f = solid(o.fill ?? P(c))
  const hw = Math.max(6, Math.round(r * 0.18))
  if (o.halo !== false) shape(c, o.halo ?? c.bodyBg, Math.round(cx - r - hw), Math.round(cy - r - hw), 2 * (r + hw), 2 * (r + hw), { shape: 'ellipse', decorative: true })
  shape(c, f, Math.round(cx - r), Math.round(cy - r), 2 * r, 2 * r, { shape: 'ellipse', decorative: true, animate: 'accent' })
  const a = onBg(c, f)
  const L = Math.round(r * 1.04), th = Math.max(6, Math.round(r * 0.22)), hl = Math.round(r * 0.5), hh = Math.round(r * 0.84)
  if ((o.dir ?? 'right') === 'right') {
    const x0 = Math.round(cx - L / 2)
    shape(c, a, x0, Math.round(cy - th / 2), L - hl + 4, th, { radius: Math.round(th / 2), decorative: true })
    shape(c, a, x0 + L - hl, Math.round(cy - hh / 2), hl, hh, { shape: 'polygon', points: [[0, 0], [1, 0.5], [0, 1]], decorative: true })
  } else {
    const y0 = Math.round(cy - L / 2)
    shape(c, a, Math.round(cx - th / 2), y0, th, L - hl + 4, { radius: Math.round(th / 2), decorative: true })
    shape(c, a, Math.round(cx - hh / 2), y0 + L - hl, hh, hl, { shape: 'polygon', points: [[0, 0], [1, 0], [0.5, 1]], decorative: true })
  }
}

/** The deck's mark at the top right of a content slide: a grey capsule and a teal capsule meeting at a small turn. */
function mark(c: Ctx) {
  const h = 30, w = 104, x = c.W - c.M - (2 * w - 24), y = c.M + 10
  shape(c, fog2(c), x, y, w, h, { radius: h / 2, decorative: true })
  shape(c, P(c), x + w - 24, y, w, h, { radius: h / 2, decorative: true })
  turn(c, x + w - 12, y + h / 2, 22)
}

/** a row of bars, falling (grey: the before) or rising (grey into teal: the after), standing on y = base; locked decoration */
function bars(c: Ctx, x: number, base: number, o: { n?: number; w?: number; gap?: number; h0: number; h1: number; rising: boolean; on?: string; light?: boolean }) {
  const n = o.n ?? 4, w = o.w ?? 26, gap = o.gap ?? 12
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 1
    const h = Math.round(o.rising ? o.h0 + (o.h1 - o.h0) * t : o.h1 - (o.h1 - o.h0) * t)
    const fill = o.light ? mix(o.on ?? P(c), '#FFFFFF', 0.3 + 0.5 * t) : o.rising ? ramp(c, t) : ash(c)
    shape(c, fill, x + i * (w + gap), base - h, w, h, { radius: Math.round(w / 3), decorative: true })
  }
  return n * w + (n - 1) * gap
}

/** small spaced capitals (a kicker, a client name) */
const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, o.size ?? 18, { uppercase: true, tracking: 3, weight: 700, min: 14, animate: false, color: o.color ?? teal(c), align: o.align ?? 'left', valign: o.valign ?? 'top' })

/** the tiny grey + teal split before a kicker or a name */
function splitDot(c: Ctx, x: number, cy: number) {
  shape(c, ash(c), x, Math.round(cy - 5), 22, 10, { radius: 5, decorative: true })
  shape(c, P(c), x + 26, Math.round(cy - 5), 22, 10, { radius: 5, decorative: true })
}

/** The heading of a content slide: an optional kicker after the small split, then the title in bold charcoal. Returns the y under the title. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; kicker?: string | undefined; maxH?: number; color?: string } = {}): number {
  let top = y
  if (o.kicker) {
    splitDot(c, x, top + 16)
    caps(c, o.kicker, x + 62, top, w - 62, 32, { valign: 'middle' })
    top += 50
  }
  const size = o.size ?? 56
  const need = textNeed(c, 'title', [para(title)], w, size) * 1.06 + 6
  const h = Math.round(Math.min(o.maxH ?? size * 2.6, Math.max(size * 1.22, need)))
  text(c, 'title', [para(title)], x, top, w, h, size, { weight: 800, lineHeight: 1.08, min: 36, valign: 'top', color: o.color ?? ink(c), uppercase: false, tracking: -0.5 })
  return top + h
}
/** bold sub-heading */
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 26, { weight: 700, uppercase: false, tracking: 0, min: 20, animate: false, valign: o.valign ?? 'top', align: o.align ?? 'left', color: o.color ?? ink(c) })
/** body text */
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 20, { min: o.min ?? 18, animate: false, color: o.color ?? ink(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.weight ? { weight: o.weight } : {}) })
/** a lead sentence (the subtitle role) */
const lead = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; weight?: number; valign?: 'top' | 'middle' | 'bottom' } = {}) =>
  text(c, 'subtitle', [para(t)], x, y, w, h, o.size ?? 26, { min: 22, animate: false, color: o.color ?? ink(c), weight: o.weight ?? 500, valign: o.valign ?? 'top' })

/** a title with its last word in teal */
function tealTail(c: Ctx, t: string, on = c.bodyBg): Para[number] {
  const w = t.trim().split(/\s+/)
  if (w.length < 2) return { runs: [{ text: t.trim() }] }
  return { runs: [{ text: w.slice(0, -1).join(' ') + ' ' }, { text: w[w.length - 1]!, color: teal(c, 3, on) }] }
}

/** a numbered disc: a real shape filled through solid(), the digits in the ink that reads on it */
function disc(c: Ctx, cx: number, cy: number, r: number, color: string, label: string, size?: number) {
  const f = solid(color)
  shape(c, f, Math.round(cx - r), Math.round(cy - r), 2 * r, 2 * r, { shape: 'ellipse', animate: 'card' })
  text(c, 'caption', [para(label)], Math.round(cx - r), Math.round(cy - r), 2 * r, 2 * r, size ?? Math.round(r * 0.62), { color: onBg(c, f), weight: 800, align: 'center', valign: 'middle', min: 14, animate: false, uppercase: false, tracking: 0 })
}

/** points down a column, each after a marker; heights follow the words and are shared out when they do not all fit */
function list(c: Ctx, items: string[], x: number, y: number, w: number, room: number, o: { size?: number; color?: string; marker: (i: number, x: number, cy: number) => void; gap?: number; indent?: number }) {
  const size = o.size ?? 22, gap = o.gap ?? 22, ind = o.indent ?? 40
  const tx = x + ind, tw = w - ind
  const needs = items.map((t) => textNeed(c, 'body', [para(t)], tw, size) + 6)
  const fixed = gap * Math.max(0, items.length - 1)
  const total = needs.reduce((a, b) => a + b, 0) + fixed
  const scale = total > room ? (room - fixed) / (total - fixed) : 1
  let yy = y
  items.forEach((t, i) => {
    const h = Math.max(32, Math.floor(needs[i]! * scale))
    o.marker(i, x, yy + Math.round(size * 0.72))
    body(c, [para(t)], tx, yy, tw, h, { size, color: o.color ?? ink(c) })
    yy += h + gap
  })
  return yy
}

/**
 * One picture shown twice on a seam: black and white (a little washed) on the left, colour on the right, cut so the two halves join into one view on a 16:9 picture.
 * With no picture: a grey panel with falling bars and a teal panel with rising bars. Then the turn on the seam.
 */
function splitPhoto(c: Ctx, x: number, y: number, w: number, h: number, o: { strips?: boolean; turnAt?: number } = {}) {
  const hw = Math.round(w / 2), sx = x + hw
  if (c.photo) {
    // how much of a 16:9 picture each half shows across, and where each half's window sits so the two meet in the middle of the picture
    const f = Math.min(0.49, hw / h / (16 / 9))
    const fx = [(0.5 - f) / (1 - f), 0.5 / (1 - f)]
    ;[0, 1].forEach((i) => {
      picture(c, c.photo!, i ? sx : x, y, i ? w - hw : hw, h, { kb: false })
      const el = c.els[c.els.length - 1] as unknown as Mut
      el.focus = { x: Math.min(1, fx[i]!), y: 0.5 }
      delete el.animation
      if (!i) {
        el.filter = { grayscale: 1, contrast: 0.92, brightness: 1.08 }
        el.overlay = { from: '#FFFFFF', to: '#FFFFFF', angle: 180, opacity: 0.22 }
      }
    })
  } else {
    shape(c, fog2(c), x, y, hw, h, { decorative: true })
    shape(c, solid(P(c)), sx, y, w - hw, h, { decorative: true })
    bars(c, x + 70, y + h - 90, { h0: 60, h1: 200, rising: false, w: 40, gap: 18 })
    bars(c, sx + 90, y + h - 90, { h0: 60, h1: 200, rising: true, light: true, on: solid(P(c)), w: 40, gap: 18 })
  }
  if (o.strips !== false) {
    shape(c, stone(c), x, y + h - 16, hw, 16, { decorative: true })
    shape(c, P(c), sx, y + h - 16, w - hw, 16, { decorative: true })
  }
  turn(c, sx, o.turnAt ?? y + h / 2, 62, { halo: '#FFFFFF' })
}

/** a before → after pair of figures: the old one on a grey tile, the new one on a teal tile, the turn between; the words after them beside or under. Returns its height. */
function pairTiles(c: Ctx, pr: { from: string; to: string; rest: string }, x: number, y: number, w: number, o: { size?: number; h?: number } = {}): number {
  const size = o.size ?? 40, bh = o.h ?? 92, gap = 70
  const tw = (t: string) => Math.max(160, Math.round(t.length * size * 0.6 + 60))
  const wf = tw(pr.from), wt = tw(pr.to)
  const gf = fog2(c)
  shape(c, gf, x, y, wf, bh, { radius: 16, animate: 'card' })
  text(c, 'metric', [para(pr.from)], x + 10, y, wf - 20, bh, size, { weight: 800, align: 'center', valign: 'middle', min: 24, color: mute(c, gf), animate: false, tracking: -0.5 })
  const tf = solid(P(c))
  shape(c, tf, x + wf + gap, y, wt, bh, { radius: 16, animate: 'card' })
  text(c, 'metric', [para(pr.to)], x + wf + gap + 10, y, wt - 20, bh, size, { weight: 800, align: 'center', valign: 'middle', min: 24, color: onBg(c, tf), animate: false, tracking: -0.5 })
  turn(c, x + wf + gap / 2, y + bh / 2, 26)
  if (!pr.rest) return bh
  const rx = x + wf + gap + wt + 30, rw = x + w - rx
  if (rw >= 240) {
    body(c, [para(pr.rest)], rx, y - 10, rw, bh + 20, { size: 20, valign: 'middle', color: ink(c), weight: 600 })
    return bh
  }
  const rh = Math.min(110, textNeed(c, 'body', [para(pr.rest)], w, 20) + 8)
  body(c, [para(pr.rest)], x, y + bh + 18, w, rh, { size: 20, color: ink(c), weight: 600 })
  return bh + 18 + rh
}

// ═══════════════════════════ COVERS ═══════════════════════════

/**
 * Title: the reference cover. The picture fills the right half, black and white on its left half and colour on its right, the turn on the seam and a grey | teal strip
 * at its foot. At the left: a kicker, the title very large with its last word in teal, the sentence, a before → after pair of figures as grey and teal tiles, the
 * organisation at the foot. The subtitle's parts are sorted by kind: the last is the organisation, "A → B words" becomes the tiles, a short one the kicker.
 */
function coverTitle(c: Ctx, s: Cover) {
  const ps = parts(s.subtitle)
  const org = ps.length >= 2 ? ps[ps.length - 1] : undefined
  const rest = ps.length >= 2 ? ps.slice(0, -1) : ps
  const pairPart = rest.find((p) => pairOf(p))
  const pr = pairPart ? pairOf(pairPart) : undefined
  const others = rest.filter((p) => p !== pairPart)
  const kicker = others.find((p) => p.length <= 36 && !isFigure(p))
  const sentence = others.filter((p) => p !== kicker).join(' · ')
  const px = Math.round(c.W * 0.47)
  splitPhoto(c, px, 0, c.W - px, c.H)
  const x = c.M, w = px - c.M - 100
  const tSize = 100
  const tH = Math.round(Math.min(360, Math.max(130, textNeed(c, 'title', [para(s.title)], w, tSize) * 1.05 + 8)))
  const sH = sentence ? Math.min(140, textNeed(c, 'subtitle', [para(sentence)], w, 24) + 12) : 0
  const pH = pr ? 92 + (pr.rest && w - (Math.max(160, pr.from.length * 24 + 60) + 70 + Math.max(160, pr.to.length * 24 + 60) + 30) < 240 ? 130 : 0) : 0
  const block = (kicker ? 70 : 0) + tH + (sH ? 30 + sH : 0) + (pH ? 60 + pH : 0)
  let y = Math.max(c.M + 10, Math.round(c.M + (c.bottom - 80 - c.M - block) * 0.45))
  if (kicker) { splitDot(c, x, y + 16); caps(c, kicker, x + 62, y, w - 62, 32, { valign: 'middle', size: 20 }); y += 70 }
  text(c, 'title', [tealTail(c, s.title)], x, y, w, tH, tSize, { weight: 800, lineHeight: 1.02, min: 56, valign: 'top', color: ink(c), uppercase: false, tracking: -2 })
  y += tH
  if (sentence) { lead(c, sentence, x, y + 30, w, sH, { size: 24, color: mute(c), weight: 400 }); y += 30 + sH }
  if (pr) pairTiles(c, pr, x, y + 60, w)
  if (org) {
    shape(c, fog2(c), x, c.bottom - 74, w, 3, { decorative: true })
    text(c, 'caption', [{ runs: [{ text: org, bold: true, color: ink(c) }] }], x, c.bottom - 56, w, 56, 22, { min: 16, animate: false, valign: 'middle', color: ink(c), uppercase: false, tracking: 0 })
  }
}

/** Section: a grey panel down the left (the picture in black and white when there is one), the turn on its edge; the section name large at the right. */
function coverSection(c: Ctx, s: Cover) {
  const pw = Math.round(c.W * 0.36)
  if (c.photo) {
    picture(c, c.photo, 0, 0, pw, c.H, { kb: false })
    const el = c.els[c.els.length - 1] as unknown as Mut
    el.filter = { grayscale: 1, contrast: 0.92, brightness: 1.08 }
    el.overlay = { from: '#FFFFFF', to: '#FFFFFF', angle: 180, opacity: 0.22 }
  } else {
    shape(c, fog(c), 0, 0, pw, c.H, { decorative: true })
    bars(c, c.M, c.bottom, { h0: 70, h1: 240, rising: false, w: 44, gap: 20 })
  }
  shape(c, P(c), pw, 0, 16, c.H, { decorative: true })
  turn(c, pw + 8, c.H / 2, 62)
  const x = pw + 170, w = c.W - c.M - x
  const size = 92
  const tH = Math.round(Math.min(size * 3.2, Math.max(size * 1.2, textNeed(c, 'title', [para(s.title)], w, size) * 1.05 + 6)))
  const sH = s.subtitle ? Math.min(150, textNeed(c, 'subtitle', [para(s.subtitle)], w, 26) + 12) : 0
  const y = Math.round((c.H - tH - (sH ? 36 + sH : 0)) / 2)
  splitDot(c, x, y - 40)
  text(c, 'title', [tealTail(c, s.title)], x, y, w, tH, size, { weight: 800, lineHeight: 1.04, min: 48, valign: 'bottom', color: ink(c), uppercase: false, tracking: -1.5 })
  if (s.subtitle) lead(c, s.subtitle, x, y + tH + 36, w, sH, { size: 26, color: mute(c), weight: 400 })
}

/** Closing: the picture in colour on the left with a teal edge and the turn on it; the closing words very large at the right, the contact lines under them as label | value rows. */
function coverClosing(c: Ctx, s: Cover) {
  const pw = Math.round(c.W * 0.4)
  if (c.photo) picture(c, c.photo, 0, 0, pw, c.H, { kb: false })
  else {
    shape(c, solid(P(c)), 0, 0, pw, c.H, { decorative: true })
    bars(c, c.M, c.bottom, { h0: 70, h1: 260, rising: true, light: true, on: solid(P(c)), w: 48, gap: 22 })
  }
  shape(c, fog2(c), pw, 0, 16, c.H, { decorative: true })
  turn(c, pw + 8, c.H / 2, 62)
  const x = pw + 170, w = c.W - c.M - x
  const ps = parts(s.subtitle).slice(0, 4)
  const rowH = 84
  const size = 100
  const tH = Math.round(Math.min(340, Math.max(130, textNeed(c, 'title', [para(s.title)], w, size) * 1.05 + 8)))
  const total = tH + (ps.length ? 70 + ps.length * rowH : 0)
  const y = Math.max(c.M, Math.round((c.H - total) / 2))
  text(c, 'title', [tealTail(c, s.title)], x, y, w, tH, size, { weight: 800, lineHeight: 1.03, min: 52, valign: 'bottom', color: ink(c), uppercase: false, tracking: -2 })
  ps.forEach((p, i) => {
    const yy = y + tH + 70 + i * rowH
    const m = p.match(/^([^:]{2,22}):\s+(.+)$/)
    shape(c, i === 0 ? P(c) : fog2(c), x, yy, w, 3, { decorative: true })
    if (m) {
      caps(c, m[1]!, x, yy + 3, 230, rowH - 3, { valign: 'middle', color: teal(c), size: 18 })
      text(c, 'caption', [para(m[2]!)], x + 240, yy + 3, w - 240, rowH - 3, 24, { min: 16, animate: false, valign: 'middle', color: ink(c), uppercase: false, tracking: 0, weight: 600 })
    } else text(c, 'caption', [para(p)], x, yy + 3, w, rowH - 3, 24, { min: 16, animate: false, valign: 'middle', color: ink(c), uppercase: false, tracking: 0, weight: 600 })
  })
}

function coverTrn(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The contents: a grey panel down the left with the heading and bars that rise from grey into teal, the turn on its edge; the parts as numbered rows whose discs shade from grey into teal. */
function agendaTrn(c: Ctx, s: C<'agenda'>) {
  const lw = Math.round(c.W * 0.35)
  shape(c, fog(c), 0, 0, lw, c.H, { decorative: true })
  head(c, s.title, c.M, c.M, lw - c.M - 70, { size: 64, maxH: 420 })
  const n = s.items.length
  bars(c, c.M, c.bottom, { n: Math.max(3, Math.min(8, n)), h0: 50, h1: 200, rising: true, w: 34, gap: 14 })
  turn(c, lw, c.H / 2, 48)
  const x0 = lw + 130, rw = c.W - c.M - x0
  const rh = Math.min(136, (c.bottom - c.M) / n)
  const y0 = Math.round(c.M + (c.bottom - c.M - rh * n) / 2)
  const r = Math.round(Math.min(34, rh * 0.3))
  s.items.forEach((it, i) => {
    const y = y0 + i * rh
    disc(c, x0 + r, y + rh / 2, r, ramp(c, n > 1 ? i / (n - 1) : 1), n2(i), 22)
    const tx = x0 + 2 * r + 36, tw = rw - (tx - x0)
    if (it.detail && rh >= 96) {
      sub(c, it.label, tx, y + 8, tw, rh * 0.5 - 6, { size: 28, valign: 'bottom' })
      body(c, [para(it.detail)], tx, y + rh * 0.5 + 4, tw, rh * 0.5 - 10, { size: 18, color: mute(c), min: 16 })
    } else sub(c, it.label, tx, y, tw, rh, { size: 28, valign: 'middle' })
    if (i < n - 1) shape(c, fog2(c), tx, y + rh - 2, c.W - c.M - tx, 3, { decorative: true })
  })
}

/** The case at a glance: the challenge on a grey panel (falling bars), the approach as numbered steps, the results on a teal panel led by the headline figure (rising bars), a turn between each. */
function glanceTrn(c: Ctx, s: C<'case-study'>) {
  mark(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.74, { kicker: s.client }) + 44
  const gap = 84, avail = inner(c) - 2 * gap
  const w1 = Math.round(avail * 0.29), w2 = Math.round(avail * 0.33), w3 = avail - w1 - w2
  const h = c.bottom - y0, pad = 40
  const x1 = c.M, x2 = x1 + w1 + gap, x3 = x2 + w2 + gap
  // the before: the challenge on grey
  const gf = fog(c)
  shape(c, gf, x1, y0, w1, h, { radius: 22, animate: 'card' })
  bars(c, x1 + pad, y0 + pad + 70, { n: 4, h0: 24, h1: 70, rising: false, w: 20, gap: 10 })
  text(c, 'subtitle', [para(s.challenge)], x1 + pad, y0 + pad + 100, w1 - 2 * pad, h - 2 * pad - 100, 26, { min: 20, animate: false, weight: 500, lineHeight: 1.3, color: deepen(c, ink(c), 7, gf) })
  // the approach: numbered steps shading from grey into teal, spread down the panel
  shape(c, c.bodyBg, x2, y0, w2, h, { radius: 22, stroke: fog2(c), strokeWidth: 3, animate: 'card' })
  const na = s.approach.length
  const aNeed = s.approach.reduce((a, t) => a + textNeed(c, 'body', [para(t)], w2 - 2 * pad - 64, 20) + 6, 0)
  const aGap = Math.max(26, Math.min(70, (h - 2 * pad - aNeed) / Math.max(1, na - 1)))
  list(c, s.approach, x2 + pad, y0 + pad + 6, w2 - 2 * pad, h - 2 * pad, { size: 20, gap: aGap, indent: 64, marker: (i, x, cy) => disc(c, x + 22, cy, 22, ramp(c, na > 1 ? i / (na - 1) : 1), String(i + 1), 18) })
  // the after: the results on teal, the headline figure first
  const tf = solid(P(c)), on = onBg(c, tf)
  shape(c, tf, x3, y0, w3, h, { radius: 22, animate: 'card' })
  bars(c, x3 + w3 - pad - 110, y0 + pad + 70, { n: 4, h0: 24, h1: 70, rising: true, light: true, on: tf, w: 20, gap: 10 })
  text(c, 'metric', [para(s.headline.value)], x3 + pad, y0 + pad - 6, w3 - 2 * pad - 130, 110, 88, { weight: 800, valign: 'middle', min: 44, color: on, tracking: -2 })
  const lh = Math.min(90, textNeed(c, 'caption', [para(s.headline.label)], w3 - 2 * pad, 20) + 6)
  text(c, 'caption', [para(s.headline.label)], x3 + pad, y0 + pad + 110, w3 - 2 * pad, lh, 20, { weight: 600, min: 16, color: on, animate: false, uppercase: false, tracking: 0 })
  const ry = y0 + pad + 110 + lh + 24
  shape(c, mix(tf, '#FFFFFF', 0.4), x3 + pad, ry, w3 - 2 * pad, 3, { decorative: true })
  list(c, s.results, x3 + pad, ry + 28, w3 - 2 * pad, y0 + h - pad - ry - 28, { size: 20, gap: 20, indent: 34, color: on, marker: (_i, x, cy) => { shape(c, on, x + 2, Math.round(cy - 8), 16, 16, { shape: 'ellipse', decorative: true }) } })
  turn(c, x1 + w1 + gap / 2, y0 + h / 2, 30)
  turn(c, x2 + w2 + gap / 2, y0 + h / 2, 30)
}

const FACT = new RegExp(`^(${FIG}(?:\\s(?:million|billion|lakh|crore|thousand|sq ft))?)\\s+(.+)$`)
/** About the client: the picture fills the left side to the edge with a teal edge; at the right the heading, the first point as a lead, then the points as a fact sheet (a leading figure large in teal). */
function profileTrn(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(c.W * 0.42)
  c.els.push({ type: 'image', id: c.id(), x: 0, y: 0, width: pw, height: c.H, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, alt: s.imageAlt, fit: 'cover', clip: 'none', prompt: s.imagePrompt, ...(s.imageUrl ? { src: s.imageUrl } : {}), ...(s.imageAttribution ? { attribution: s.imageAttribution } : {}), animation: { type: 'kenburns' as const, delay: 0, duration: 24000 } } as never)
  shape(c, P(c), pw, 0, 16, c.H, { decorative: true })
  turn(c, pw + 8, c.H / 2, 48)
  mark(c)
  const x = pw + 130, w = c.W - c.M - x
  const y0 = head(c, s.title, x, c.M + 60, w) + 40
  const [first, ...more] = s.bullets
  if (!first) return
  const room = c.bottom - y0
  const lh = Math.min(more.length ? room * 0.36 : room, textNeed(c, 'subtitle', [para(first)], w, 26) + 12)
  lead(c, first, x, y0, w, lh, { size: 26, color: ink(c), weight: 500 })
  if (!more.length) return
  const fy = y0 + lh + 34
  const rh = Math.min(130, (c.bottom - fy) / more.length)
  const fw = Math.min(300, Math.max(...more.map((b) => { const m = b.match(FACT); return m ? m[1]!.length * 26 + 20 : 0 })))
  more.forEach((b, i) => {
    const y = fy + i * rh
    shape(c, fog2(c), x, y, w, 3, { decorative: true })
    const m = b.match(FACT)
    if (m && fw > 0) {
      text(c, 'metric', [para(m[1]!)], x, y + 3, fw, rh - 3, 48, { weight: 800, valign: 'middle', min: 26, color: teal(c, 3), tracking: -1, animate: false })
      body(c, [para(m[2]!)], x + fw + 20, y + 3, w - fw - 20, rh - 3, { size: 20, valign: 'middle', min: 16 })
    } else {
      shape(c, P(c), x + 4, Math.round(y + rh / 2 - 8), 16, 16, { radius: 4, decorative: true })
      body(c, [para(b)], x + (fw > 0 ? fw + 20 : 40), y + 3, w - (fw > 0 ? fw + 20 : 40), rh - 3, { size: 20, valign: 'middle', min: 16 })
    }
  })
}
const profileFits = (c: Ctx, s: C<'split-image-text'>) => wide(c) && s.bullets.length <= 5

/** The ideas (or the problems) as grey cards in a row: a big teal number, a short bar that shades from grey into teal card by card, the heading and the words. */
function pillarsTrn(c: Ctx, s: C<'pillars'>) {
  mark(c)
  const tw = inner(c) * 0.74
  let y = head(c, s.title, c.M, c.M, tw)
  if (s.intro) {
    const h = Math.min(130, textNeed(c, 'subtitle', [para(s.intro)], tw, 24) + 10)
    lead(c, s.intro, c.M, y + 18, tw, h, { size: 24, color: mute(c), weight: 400 })
    y += 18 + h
  }
  const n = s.pillars.length
  const gap = 36
  const cw = (inner(c) - gap * (n - 1)) / n
  const pad = 44
  const hh = Math.min(110, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 2 * pad, 28))) + 8)
  const dh = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 2 * pad, 20))) + 12
  const need = pad + 80 + 30 + 34 + hh + 16 + dh + pad
  const top0 = y + 56
  const cardH = Math.min(c.bottom - top0, Math.max(420, need))
  const top = Math.round(top0 + (c.bottom - top0 - cardH) * 0.5)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    const gf = fog(c)
    shape(c, gf, x, top, cw, cardH, { radius: 22, animate: 'card' })
    text(c, 'metric', [para(n2(i))], x + pad, top + pad - 8, cw - 2 * pad, 80, 64, { weight: 800, valign: 'top', min: 40, color: teal(c, 3, gf), tracking: -1, animate: false })
    shape(c, ramp(c, n > 1 ? i / (n - 1) : 1), x + pad, top + pad + 92, 90, 10, { radius: 5, decorative: true })
    const ty = top + pad + 92 + 10 + 30
    sub(c, p.heading, x + pad, ty, cw - 2 * pad, hh, { size: 28 })
    body(c, [para(p.detail)], x + pad, ty + hh + 16, cw - 2 * pad, top + cardH - pad - (ty + hh + 16), { size: 20, color: deepen(c, mute(c, gf), 5, gf), min: 16 })
  })
}

/** The approach as a row of arrow blocks that shade from grey into teal, the step number and name inside each, its words under it. */
function processTrn(c: Ctx, s: C<'process'>) {
  mark(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.74)
  const n = s.steps.length
  const gap = 12, notch = 54
  const cw = Math.round((inner(c) - gap * (n - 1) + notch * (n - 1)) / n)
  const bh = 220
  const tw = cw - notch * 2 - 24
  const dh = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - notch - 40, 22))) + 12
  const block = bh + 64 + dh
  const top = Math.round(y0 + 60 + Math.max(0, (c.bottom - y0 - 60 - block) * 0.5))
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw - notch + gap)
    const d = notch / cw
    const pts: [number, number][] = i === 0 ? [[0, 0], [1 - d, 0], [1, 0.5], [1 - d, 1], [0, 1]] : [[0, 0], [1 - d, 0], [1, 0.5], [1 - d, 1], [0, 1], [d, 0.5]]
    const f = solid(ramp(c, n > 1 ? i / (n - 1) : 1))
    shape(c, f, x, top, cw, bh, { shape: 'polygon', points: pts, animate: 'card' })
    const tx = x + (i === 0 ? 40 : notch + 22)
    const on = onBg(c, f)
    text(c, 'metric', [para(n2(i))], tx, top + 28, tw, 64, 52, { weight: 800, color: on, min: 30, animate: false, tracking: -1 })
    sub(c, st.label, tx, top + 104, tw + (i === 0 ? notch - 18 : 0), bh - 104 - 22, { size: 28, color: on, valign: 'top' })
    shape(c, ramp(c, n > 1 ? i / (n - 1) : 1), tx, top + bh + 36, 60, 8, { radius: 4, decorative: true })
    body(c, [para(st.detail)], tx, top + bh + 64, cw - (tx - x) - 20, c.bottom - top - bh - 64, { size: 22, color: deepen(c, ink(c), 7, c.bodyBg), min: 16 })
  })
}

/** The weeks on one track that runs from grey into teal and ends in an arrow head; a disc per step (shading along), its name above and its words on a card below that warms from grey to teal tint. */
function timelineTrn(c: Ctx, s: C<'timeline'>) {
  mark(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.74)
  const n = s.steps.length
  const cw = inner(c) / n
  const pad = 26
  const lh = Math.min(100, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 24, 24))) + 6)
  const dh = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 24 - 2 * pad, 20))) + 2 * pad + 8
  // the whole block (labels, track, cards) sits a little below the middle of the room; the cards take at least half of it
  const room = c.bottom - y0 - 60
  const cardH0 = Math.max(dh, Math.round(room * 0.4))
  const blockH = lh + 40 + 60 + cardH0
  const lt = Math.round(y0 + 60 + Math.max(0, (room - blockH) * 0.45))
  const ty = lt + lh + 40
  const cardTop = ty + 60
  const cardH = Math.min(c.bottom - cardTop, cardH0)
  // the track: grey into teal, an arrow head at the end
  shape(c, P(c), c.M, ty - 10, inner(c) - 40, 20, { radius: 10, decorative: true, gradient: { from: ash(c), to: P(c), angle: 90 } })
  shape(c, P(c), c.W - c.M - 52, ty - 28, 52, 56, { shape: 'polygon', points: [[0, 0], [1, 0.5], [0, 1]], decorative: true })
  s.steps.forEach((st, i) => {
    const t = n > 1 ? i / (n - 1) : 1
    const cx = c.M + cw * i + cw / 2
    const x = cx - cw / 2 + 12, w = cw - 24
    shape(c, c.bodyBg, cx - 34, ty - 34, 68, 68, { shape: 'ellipse', decorative: true })
    shape(c, solid(ramp(c, t)), cx - 24, ty - 24, 48, 48, { shape: 'ellipse', decorative: true, animate: 'accent' })
    sub(c, st.label, x, lt, w, lh, { size: 24, align: 'center', valign: 'bottom', color: deepen(c, ramp(c, t), 4.5, c.bodyBg) })
    const cf = mix(fog(c), tealT(c, 0.88), t)
    shape(c, cf, x, cardTop, w, cardH, { radius: 18, animate: 'card' })
    shape(c, cf, cx - 14, cardTop - 14, 28, 28, { shape: 'polygon', points: [[0.5, 0], [1, 1], [0, 1]], decorative: true })
    body(c, [para(st.detail)], x + pad, cardTop + pad, w - 2 * pad, cardH - 2 * pad, { size: 20, color: deepen(c, ink(c), 7, cf), min: 16 })
  })
}

/** Before and after: the slide splits under the heading into a grey half and a teal half to the bottom edge, the turn on the seam; muted points with grey dashes on the left, white points with white dots on the right. */
function comparisonTrn(c: Ctx, s: C<'comparison'>) {
  mark(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.74) + 50
  const mid = Math.round(c.W / 2)
  const gf = fog(c), tf = solid(P(c)), on = onBg(c, tf)
  shape(c, gf, 0, y0, mid, c.H - y0, { decorative: true })
  shape(c, tf, mid, y0, c.W - mid, c.H - y0, { decorative: true })
  const pad = 70
  const sides = [
    { side: s.left, x: c.M, w: mid - c.M - 110, head: deepen(c, mute(c, gf), 5, gf), txt: deepen(c, ink(c), 7, gf), rule: ash(c), marker: (x: number, cy: number) => { shape(c, stone(c), x, Math.round(cy - 4), 24, 8, { radius: 4, decorative: true }) } },
    { side: s.right, x: mid + 110, w: c.W - c.M - mid - 110, head: on, txt: on, rule: mix(tf, '#FFFFFF', 0.4), marker: (x: number, cy: number) => { shape(c, on, x + 2, Math.round(cy - 10), 20, 20, { shape: 'ellipse', decorative: true }) } },
  ]
  sides.forEach(({ side, x, w, head: hc, txt, rule, marker }) => {
    const hy = y0 + pad - 10
    sub(c, side.heading, x, hy, w, 64, { size: 32, color: hc, valign: 'middle' })
    shape(c, rule, x, hy + 82, w, 4, { decorative: true })
    list(c, side.bullets, x, hy + 120, w, c.bottom - hy - 120, { size: 22, color: txt, gap: 26, indent: 46, marker: (_i, mx, cy) => marker(mx, cy) })
  })
  turn(c, mid, y0 + (c.H - y0) / 2, 60, { halo: '#FFFFFF' })
}

/** The results as cards: the figure in white on a teal tile at the top of each, what it is under it, the note (the old figure) on a grey band at the foot. */
function metricsTrn(c: Ctx, s: C<'metrics'>) {
  mark(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.74)
  const n = s.metrics.length
  const gap = 36
  const cw = (inner(c) - gap * (n - 1)) / n
  const pad = 32, tile = 200
  const lh = Math.min(110, Math.max(...s.metrics.map((m) => textNeed(c, 'heading', [para(m.label)], cw - 2 * pad, 26))) + 8)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(140, Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'caption', [para(m.detail)], cw - 2 * pad - 24, 18) : 0))) + 36) : 0
  const cardH = 14 + tile + 28 + lh + 24 + (dh ? dh + 14 : 14)
  const top = Math.round(y0 + 60 + Math.max(0, (c.bottom - y0 - 60 - cardH) * 0.45))
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + gap)
    shape(c, c.bodyBg, x, top, cw, cardH, { radius: 22, stroke: fog2(c), strokeWidth: 3, animate: 'card' })
    const tf = solid(P(c))
    shape(c, tf, x + 14, top + 14, cw - 28, tile, { radius: 14 })
    bars(c, x + cw - 14 - 24 - 3 * 18 - 2 * 8, top + 14 + 46, { n: 3, w: 18, gap: 8, h0: 10, h1: 26, rising: true, light: true, on: tf })
    text(c, 'metric', [para(m.value)], x + 34, top + 14 + 40, cw - 68, tile - 60, 80, { weight: 800, align: 'left', valign: 'bottom', min: 38, color: onBg(c, tf), tracking: -2 })
    sub(c, m.label, x + pad, top + 14 + tile + 28, cw - 2 * pad, lh, { size: 26 })
    if (m.detail) {
      const gf = fog(c)
      const by = top + cardH - 14 - dh
      shape(c, gf, x + 14, by, cw - 28, dh, { radius: 14 })
      text(c, 'caption', [para(m.detail)], x + 14 + 22, by, cw - 28 - 44, dh, 18, { color: deepen(c, mute(c, gf), 5, gf), valign: 'middle', min: 14, animate: false, uppercase: false, tracking: 0, weight: 500 })
    }
  })
}

/** a chart figure with its unit: the chart's own, else a short unit in brackets at the end of its title */
function reading(s: C<'chart'>, x: number): string {
  if (s.unit) return withUnit(fmt(x), s.unit)
  const u = s.title.match(/\(([^(),]{1,10})\)\s*$/)?.[1]?.trim()
  if (!u || /^\d{4}$/.test(u)) return fmt(x)
  const cur = u.match(/^([₹$€£])\s*(.*)$/)
  return cur ? `${cur[1]}${fmt(x)}${cur[2] ? ` ${cur[2]}` : ''}` : u === '%' ? `${fmt(x)}%` : `${fmt(x)} ${u}`
}

/** The chart at the left (the past in grey, the latest in teal); at the right the first reading on a grey tile, the turn pointing down, the latest on a teal tile, the change and the takeaway. */
function chartTrn(c: Ctx, s: C<'chart'>) {
  mark(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.74) + 40
  const cw = Math.round(inner(c) * 0.63)
  const v = s.series[0]?.values ?? []
  const n = isPie(s) ? s.labels.length : s.series.length
  const single = (s.chartType === 'bar' || s.chartType === 'area' || s.chartType === 'line') && s.series.length === 1
  const last = Math.min(v.length, s.labels.length) - 1
  const pieCols = [P(c), stone(c), tealT(c, 0.45), ash(c), ink(c), tealT(c, 0.7)]
  const multi = [ash(c), P(c), ink(c), tealT(c, 0.5)]
  const colors = isPie(s) ? pieCols.slice(0, n) : single ? (s.chartType === 'bar' ? [ash(c), P(c)] : [P(c)]) : multi.slice(0, n)
  const hl = single && s.chartType === 'bar' && last >= 0
  c.els.push({ type: 'chart', id: c.id(), x: c.M, y: y0, width: cw, height: c.bottom - y0, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), colors, legend: n > 1 ? 'bottom' : 'none', ...(hl ? { highlight: [s.labels[last]!] } : {}), animation: { type: 'zoom', delay: 200, duration: 700 } } as never)
  const px = c.M + cw + 70, pw = c.W - c.M - px
  let y = y0 + 10
  const tileH = 150
  const tileText = (label: string, value: string, fill: string, yy: number) => {
    shape(c, fill, px, yy, pw, tileH, { radius: 18, animate: 'card' })
    const on = fill === fog2(c) ? mute(c, fill) : onBg(c, fill)
    caps(c, label, px + 32, yy + 18, pw - 64, 30, { color: on, size: 16 })
    text(c, 'metric', [para(value)], px + 32, yy + 50, pw - 64, tileH - 62, 64, { weight: 800, valign: 'middle', min: 32, color: on, tracking: -1.5 })
  }
  if (isPie(s)) {
    const at = v.indexOf(Math.max(...v))
    if (at >= 0) { tileText(s.labels[at] ?? '', reading(s, v[at]!), solid(P(c)), y); y += tileH + 40 }
  } else if (last >= 1 && v[0] !== undefined && v[last] !== undefined) {
    const nm = s.series.length > 1 ? ` · ${s.series[0]!.name}` : ''
    tileText(`${s.labels[0]}${nm}`, reading(s, v[0]), fog2(c), y)
    y += tileH + 56
    tileText(`${s.labels[last]}${nm}`, reading(s, v[last]), solid(P(c)), y)
    turn(c, px + pw / 2, y - 28, 30, { dir: 'down' })
    y += tileH + 30
    const st = seriesStats(s)
    if (st.change !== undefined && Math.abs(st.change) >= 1) {
      text(c, 'caption', [{ runs: [{ text: `${st.change > 0 ? '+' : '−'}${Math.round(Math.abs(st.change))}%`, bold: true, color: teal(c) }] }], px, y, pw, 40, 22, { min: 16, animate: false, valign: 'middle', color: teal(c), uppercase: false, tracking: 0 })
      y += 50
    }
  }
  shape(c, fog2(c), px, y, pw, 3, { decorative: true })
  y += 26
  body(c, [para(s.takeaway)], px, y, pw, c.bottom - y, { size: 20, color: ink(c), weight: 500, min: 16 })
}

const BEFORE = /\b(before|baseline|was|old|then|start|previous|prior|last year|from)\b/i
const AFTER = /\b(after|now|new|result|today|current|this year|to|target)\b/i
/** The measures: a charcoal header, the "before" column on grey and the "after" column on teal tint (found by the column names), quiet rows between. */
function tableTrn(c: Ctx, s: C<'table'>) {
  mark(c)
  const y = head(c, s.title, c.M, c.M, inner(c) * 0.74) + 44
  const room = c.bottom - y
  const shares = s.header.map((_, i) => (i === 0 ? (s.header.length > 3 ? 1.5 : 1.2) : 1))
  const t = fitTable(c, s.header, s.rows, inner(c), room, { max: 40, min: 20, weights: shares })
  const hf = solid(ink(c))
  const bi = s.header.findIndex((h, i) => i > 0 && BEFORE.test(h))
  const ai = s.header.findIndex((h, i) => i > 0 && i !== bi && AFTER.test(h))
  const hl = [
    ...(bi > 0 ? s.rows.map((_, row) => ({ row, column: bi, fill: fog2(c) })) : []),
    ...(ai > 0 ? s.rows.map((_, row) => ({ row, column: ai, fill: tealT(c, 0.8) })) : []),
  ]
  c.els.push({ type: 'table', id: c.id(), x: c.M, y, width: inner(c), height: t.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: t.f, columnWidths: t.shares, headerFill: hf, headerColor: onBg(c, hf), rowFill: 'none', altRowFill: mix(c.bodyBg, ink(c), 0.025), textColor: ink(c), borderColor: fog2(c), ...(hl.length ? { highlights: hl } : {}), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** The big result: the heading and the context on white at the left as grey rows; the right half of the slide teal to its edges with the figure very large in white; the turn on the seam. */
function bigNumberTrn(c: Ctx, s: C<'big-number'>) {
  const mid = Math.round(c.W * 0.5)
  const tf = solid(P(c)), on = onBg(c, tf)
  shape(c, tf, mid, 0, c.W - mid, c.H, { decorative: true })
  bars(c, c.W - c.M - 4 * 44 - 3 * 18, c.bottom, { n: 4, w: 44, gap: 18, h0: 60, h1: 200, rising: true, light: true, on: tf })
  const lw = mid - c.M - 110
  const y0 = s.title ? head(c, s.title, c.M, c.M, lw, { size: 56, maxH: 220 }) + 50 : c.M
  // the figure and what it is
  const rx = mid + 110, rw = c.W - c.M - rx
  const labelH = Math.min(170, textNeed(c, 'subtitle', [para(s.label)], rw, 28) + 12)
  const vh = 250
  const vy = Math.round((c.H - vh - 30 - labelH) / 2) - 40
  text(c, 'metric', [para(s.value)], rx, vy, rw, vh, 220, { weight: 800, valign: 'bottom', min: 90, color: on, tracking: -5, lineHeight: 1 })
  lead(c, s.label, rx, vy + vh + 30, rw, labelH, { size: 28, color: on, weight: 600 })
  turn(c, mid, c.H / 2, 60, { halo: '#FFFFFF' })
  const n = s.context.length
  if (!n) return
  const gap = 22
  const rowH = Math.min(150, (c.bottom - y0 - gap * (n - 1)) / n)
  s.context.forEach((t, i) => {
    const yy = y0 + i * (rowH + gap)
    const gf = fog(c)
    shape(c, gf, c.M, yy, lw, rowH, { radius: 18, animate: 'card' })
    disc(c, c.M + 30 + 24, yy + rowH / 2, 24, ramp(c, n > 1 ? i / (n - 1) : 1), String(i + 1), 18)
    body(c, [para(t)], c.M + 30 + 48 + 26, yy, lw - (30 + 48 + 26) - 26, rowH, { size: 20, valign: 'middle', min: 16, color: deepen(c, ink(c), 7, gf) })
  })
}
const bigFits = (c: Ctx, s: C<'big-number'>) => wide(c) && s.value.length <= 8

/** The client's words on a grey panel that runs to the left edge after a teal quotation mark, the speaker under them; the picture in colour to the right edge; the turn on the seam. */
function quoteTrn(c: Ctx, s: C<'quote'>) {
  // a quote slide is given the plain surface; this design keeps its white ground
  c.bodyBg = pal(c).background
  shape(c, pal(c).background, 0, 0, c.W, c.H, { decorative: true, z: -100 })
  const mid = Math.round(c.W * 0.62)
  const gf = fog(c)
  shape(c, gf, 0, 0, mid, c.H, { decorative: true })
  if (c.photo) picture(c, c.photo, mid, 0, c.W - mid, c.H, { kb: false })
  else {
    shape(c, solid(P(c)), mid, 0, c.W - mid, c.H, { decorative: true })
    bars(c, mid + 100, c.bottom, { n: 4, w: 44, gap: 18, h0: 60, h1: 220, rising: true, light: true, on: solid(P(c)) })
  }
  shape(c, P(c), mid - 8, 0, 16, c.H, { decorative: true })
  turn(c, mid, c.H / 2, 56)
  const x = c.M + 30, w = mid - x - 140
  const aH = s.attribution ? 110 : 0
  const qNeed = Math.min(560, textNeed(c, 'quote', [para(s.quote)], w, 48) * 1.08 + 10)
  const markH = 120
  const block = markH + qNeed + 40 + aH
  const top = Math.max(c.M - 10, Math.round((c.H - block) / 2))
  // the quotation mark, drawn: two teal commas (a disc with a tail)
  const qf = solid(P(c))
  for (const dx of [0, 70]) {
    shape(c, qf, x + dx, top + 20, 56, 56, { shape: 'ellipse', decorative: true })
    shape(c, qf, x + dx + 4, top + 54, 34, 50, { shape: 'polygon', points: [[0.35, 0], [1, 0], [0, 1]], decorative: true })
  }
  const qy = top + markH
  const qh = Math.min(qNeed, c.bottom - qy - aH)
  text(c, 'quote', [para(s.quote)], x, qy, w, qh, 48, { weight: 700, lineHeight: 1.2, min: 30, valign: 'top', color: deepen(c, ink(c), 9, gf) })
  if (!s.attribution) return
  const ay = qy + qh + 40
  const m = s.attribution.match(/^([^,]{2,50}),\s*(.+)$/)
  shape(c, P(c), x, ay + 6, 60, 6, { radius: 3, decorative: true })
  sub(c, m ? m[1]!.trim() : s.attribution, x + 84, ay - 14, w - 84, 44, { size: 28, valign: 'middle', color: teal(c, 4.5, gf) })
  if (m) caps(c, m[2]!.trim(), x + 84, ay + 34, w - 84, 34, { color: mute(c, gf) })
}
const quoteFits = (c: Ctx, s: C<'quote'>) => wide(c) && s.quote.length <= 240

/** Points as lessons: outlined cards in a grid, each with a teal edge, a big number and the words; the edges shade from grey into teal across the set. */
function titleBodyTrn(c: Ctx, s: C<'title-body'>) {
  mark(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.74) + 54
  const n = s.bullets.length
  const cols = n <= 3 ? n : n === 4 ? 2 : 3
  const rows = Math.ceil(n / cols)
  const gap = 32
  const cw = (inner(c) - gap * (cols - 1)) / cols
  // one row of cards: the number on top, the words under it, the cards tall; more rows: the number beside the words
  const stacked = rows === 1
  const pad = stacked ? 48 : 40, numW = stacked ? 0 : 110, numH = stacked ? 120 : 0
  const tw = cw - 2 * pad - numW - 10
  const need = Math.max(...s.bullets.map((b) => textNeed(c, 'body', [para(b)], tw, stacked ? 24 : 22))) + 2 * pad + numH
  const room = c.bottom - y0 - gap * (rows - 1)
  const ch = Math.min(room / rows, Math.max(stacked ? room * 0.62 : 180, need))
  const top = Math.round(y0 + Math.max(0, (c.bottom - y0 - (ch * rows + gap * (rows - 1))) * 0.35))
  s.bullets.forEach((b, i) => {
    const x = c.M + (i % cols) * (cw + gap), y = top + Math.floor(i / cols) * (ch + gap)
    const t = n > 1 ? i / (n - 1) : 1
    shape(c, c.bodyBg, x, y, cw, ch, { radius: 18, stroke: fog2(c), strokeWidth: 3, animate: 'card' })
    shape(c, ramp(c, t), x + 10, y + 24, 10, ch - 48, { radius: 5, decorative: true })
    text(c, 'metric', [para(n2(i))], x + pad + 10, y + pad - 10, stacked ? cw - 2 * pad : numW - 10, stacked ? 90 : 70, stacked ? 72 : 52, { weight: 800, valign: 'top', min: 32, color: deepen(c, ramp(c, t), 3, c.bodyBg), tracking: -1, animate: false })
    if (stacked) shape(c, fog2(c), x + pad + 10, y + pad + numH - 24, cw - 2 * pad - 10, 3, { decorative: true })
    body(c, [para(b)], x + pad + 10 + numW, y + pad + numH, tw, ch - 2 * pad - numH, { size: stacked ? 24 : 22, color: ink(c), min: 16, valign: stacked ? 'top' : 'middle' })
  })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'trn-chapters': { draw: agendaTrn, fits: wide } },
    'case-study': { 'trn-glance': { draw: glanceTrn, fits: wide } },
    'split-image-text': { 'trn-profile': { draw: profileTrn, fits: profileFits } },
    pillars: { 'trn-problems': { draw: pillarsTrn, fits: wide } },
    process: { 'trn-steps': { draw: processTrn, fits: wide } },
    timeline: { 'trn-weeks': { draw: timelineTrn, fits: wide } },
    comparison: { 'trn-split': { draw: comparisonTrn, fits: wide } },
    metrics: { 'trn-results': { draw: metricsTrn, fits: wide } },
    chart: { 'trn-trend': { draw: chartTrn, fits: wide } },
    table: { 'trn-ledger': { draw: tableTrn, fits: wide } },
    'big-number': { 'trn-impact': { draw: bigNumberTrn, own: true, fits: bigFits } },
    quote: { 'trn-voice': { draw: quoteTrn, own: true, fits: quoteFits } },
    'title-body': { 'trn-lessons': { draw: titleBodyTrn, fits: (c: Ctx, s: C<'title-body'>) => wide(c) && s.bullets.length <= 6 } },
  },
  covers: { 'trn-cover': { draw: coverTrn, fits: wide } },
}
