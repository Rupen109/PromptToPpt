import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { chartEl, contentImage, contrastRatio, fmt, inner, mix, n2, pal, para, picture, shape, text, textNeed, withUnit, type Cover, type Ctx, type R5Set } from './kit'
import { legible } from '../ink'
import { fitTable } from '../table-fit'

/**
 * Round 9, Sales (docs/TEMPLATE_REDESIGN_PLAN.md "Round 7" rules): the compositions of one template, none shared with any other.
 *  · PRODUCT SHOWCASE (dark)  psw-*  a product sales pitch on near-black: two soft glows on every slide (magenta from the upper left, orange from the lower right), heavy
 *    sentence-case headings that fade from light to pink word by word, pill shapes everywhere (the photo in a tall rounded pill with a thin light edge and a halo, outlined
 *    pill kickers, pill rows), frosted glass cards with a hairline edge, and magenta-to-orange gradient chips for the key numbers.
 *  · The glows are stacks of see-through ellipses (a real blur that PowerPoint opens: no seam, no ring). Every text box is checked against the colour really behind it.
 * Colours come from the design (its primary is the magenta, its accent the orange), so every composition also reads in any other template.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
type Run = Para[number]['runs'][number]
type Align = 'left' | 'center' | 'right'
type VAlign = 'top' | 'middle' | 'bottom'
type Pic = { src?: string | undefined; alt: string; attribution?: { source: string; license: string; url?: string | undefined } | undefined }
const wide = (c: Ctx) => c.W >= c.H * 1.6
const W = { fits: wide }

// ── colours ──────────────────────────────────────────────────────────────────

const INK = (c: Ctx) => pal(c).textPrimary
const isDark = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
const MAG = (c: Ctx) => pal(c).primary
const ORA = (c: Ctx) => pal(c).accent
/** supporting text: the ink pulled a little into the ground */
const QUIET = (c: Ctx) => mix(INK(c), c.bodyBg, isDark(c) ? 0.24 : 0.28)
/** hairlines and card edges */
const LINE = (c: Ctx) => mix(INK(c), c.bodyBg, isDark(c) ? 0.8 : 0.78)
/** the brighter edge of a pill or the photo */
const EDGE = (c: Ctx) => mix(INK(c), c.bodyBg, isDark(c) ? 0.55 : 0.6)
/** the pink headings fade into: the primary pulled towards the ink until it reads as text */
const ROSE = (c: Ctx) => {
  for (const t of [0.42, 0.55, 0.7, 0.85]) { const x = mix(MAG(c), INK(c), t); if (contrastRatio(x, c.bodyBg) >= 4.6) return x }
  return INK(c)
}
/** the magenta-to-orange of the chips, deepened only as far as white figures on it still read (3:1 for large bold type, judged at its middle as the checks do) */
function chip(c: Ctx): { from: string; to: string; ink: string } {
  for (let t = 0; t <= 0.7; t += 0.05) {
    const from = mix(MAG(c), '#000000', t), to = mix(ORA(c), '#000000', t)
    if (contrastRatio('#FFFFFF', mix(from, to, 0.5)) >= 3.4) return { from, to, ink: '#FFFFFF' }
  }
  return { from: MAG(c), to: ORA(c), ink: '#0B0B12' }
}
const chipFill = (c: Ctx, angle = 90) => { const g = chip(c); return { from: g.from, to: g.to, angle } }

// ── the glows ────────────────────────────────────────────────────────────────

/**
 * One soft glow: many see-through ellipses round one middle, each a little smaller than the last, so the colour piles up towards the middle and fades to nothing at the rim.
 * Its brightest point reaches `share` of the colour, held back until the slide's ink still reads clearly there.
 */
function glow(c: Ctx, cx: number, cy: number, rx: number, ry: number, color: string, share: number) {
  const N = 30
  let t = share
  while (t > 0.05 && (contrastRatio(mix(c.bodyBg, color, t), INK(c)) < 7 || contrastRatio(mix(c.bodyBg, color, t), QUIET(c)) < 4.9)) t -= 0.03
  const each = 1 - (1 - t) ** (1 / N)
  for (let i = 0; i < N; i++) {
    const p = 1 - (i / N) * 0.92
    shape(c, color, Math.round(cx - rx * p), Math.round(cy - ry * p), Math.round(2 * rx * p), Math.round(2 * ry * p), { shape: 'ellipse', opacity: each, decorative: true })
  }
}
/** the pair every slide carries: magenta at (mx, my), orange at (ox, oy), as fractions of the slide; `s` scales both */
function glows(c: Ctx, mx: number, my: number, ox: number, oy: number, s = 1) {
  const dark = isDark(c)
  glow(c, c.W * mx, c.H * my, c.W * 0.3 * s, c.H * 0.5 * s, MAG(c), dark ? 0.5 : 0.22)
  glow(c, c.W * ox, c.H * oy, c.W * 0.25 * s, c.H * 0.42 * s, ORA(c), dark ? 0.44 : 0.2)
}

// ── text building blocks ─────────────────────────────────────────────────────

/** a text box whose colour is checked against what is really behind it */
const tx = (c: Ctx, role: TextElement['role'], p: Para, x: number, y: number, w: number, h: number, size: number, o: Parameters<typeof text>[8] = {}) => legible(c, text(c, role, p, x, y, w, h, size, o))
const paras = (t: string | string[], list?: 'bullet') => (Array.isArray(t) ? t : [t]).map((x) => para(x, list))
/** words that fade from the ink to the rose, one colour per word (a gradient the slide can hold and PowerPoint can open) */
function fade(c: Ctx, t: string): Para[number] {
  const words = t.split(/(\s+)/).filter((w) => w.length)
  const real = words.filter((w) => /\S/.test(w)).length
  if (real < 2) return { runs: [{ text: t, color: real ? ROSE(c) : INK(c) }] }
  const runs: Run[] = []
  let i = 0
  for (const w of words) {
    if (!/\S/.test(w)) { if (runs.length) runs[runs.length - 1]!.text += w; continue }
    runs.push({ text: w, color: mix(INK(c), ROSE(c), Math.min(1, (i++ / (real - 1)) * 1.1)) })
  }
  return { runs }
}
/** the heavy heading of every slide (light fading to pink). Returns the y under it. */
function head(c: Ctx, t: string, x: number, y: number, w: number, o: { size?: number; maxH?: number; align?: Align } = {}): number {
  const size = o.size ?? 64
  const ps = [fade(c, t)]
  const h = Math.round(Math.min(o.maxH ?? size * 3.4, Math.max(size * 1.2, textNeed(c, 'title', [para(t)], w, size) * 1.06 + 6)))
  tx(c, 'title', ps, x, y, w, h, size, { weight: 800, uppercase: false, tracking: -1, lineHeight: 1.06, min: 40, align: o.align ?? 'left', valign: 'top' })
  return y + h
}
/** quiet body words */
function body(c: Ctx, t: string | string[], x: number, y: number, w: number, h: number, size = 20, o: { color?: string; list?: 'bullet'; align?: Align; valign?: VAlign; weight?: number; min?: number; animate?: boolean } = {}) {
  return tx(c, 'body', paras(t, o.list), x, y, w, h, size, { color: o.color ?? QUIET(c), min: o.min ?? 24, align: o.align ?? 'left', valign: o.valign ?? 'top', ...(o.weight ? { weight: o.weight } : {}), ...(o.list ? { byParagraph: true } : {}), ...(o.animate ? {} : { animate: false }) })
}
/** a lead sentence in the ink, a step above the body (its own type level, so the deck-wide sizing keeps it larger than the points under it) */
const lead = (c: Ctx, t: string, x: number, y: number, w: number, h: number, size = 26) =>
  tx(c, 'subtitle', [para(t)], x, y, w, h, size, { color: INK(c), weight: 500, min: 26, valign: 'top', lineHeight: 1.25, animate: 'body' })
const leadNeed = (c: Ctx, t: string, w: number, size = 26) => textNeed(c, 'subtitle', [para(t)], w, size) * 1.04 + 8
const bodyNeed = (c: Ctx, t: string | string[], w: number, size = 20) => textNeed(c, 'body', paras(t), w, size) + 6
/** a bold sentence-case sub-heading */
function sub(c: Ctx, t: string, x: number, y: number, w: number, h: number, size = 26, o: { color?: string; align?: Align; valign?: VAlign } = {}) {
  return tx(c, 'heading', [para(t)], x, y, w, h, size, { color: o.color ?? INK(c), weight: 700, uppercase: false, tracking: 0, min: 24, align: o.align ?? 'left', valign: o.valign ?? 'top', animate: false })
}
const subNeed = (c: Ctx, t: string, w: number, size = 26) => textNeed(c, 'heading', [para(t)], w * 0.96, size) + 6
/** a bold figure */
function figure(c: Ctx, t: string, x: number, y: number, w: number, h: number, size: number, o: { color?: string; align?: Align; valign?: VAlign; min?: number } = {}) {
  return tx(c, 'metric', [para(t)], x, y, w, h, size, { color: o.color ?? INK(c), weight: 800, tracking: -1, lineHeight: 1, align: o.align ?? 'left', valign: o.valign ?? 'middle', min: o.min ?? Math.min(size, 30) })
}
/** how wide `t` runs on one line at `size` (searching the narrowest box that still holds it on one line), with a little room for heavier weights */
function lineW(c: Ctx, role: TextElement['role'], t: string, size: number, max = 3000): number {
  const one = textNeed(c, role, [para('Mg')], 6000, size) * 1.3
  if (textNeed(c, role, [para(t)], max, size) > one) return max
  let lo = 10, hi = max
  while (hi - lo > 4) { const m = (lo + hi) / 2; if (textNeed(c, role, [para(t)], m, size) > one) lo = m; else hi = m }
  return Math.ceil(hi * 1.08)
}

// ── the pieces every slide is built from ─────────────────────────────────────

/** a frosted glass card: a faint wash and a hairline edge, large round corners */
function glass(c: Ctx, x: number, y: number, w: number, h: number, r = 36, edge?: string) {
  const rr = Math.min(r, Math.round(Math.min(w, h) / 2))
  shape(c, isDark(c) ? '#FFFFFF' : MAG(c), Math.round(x), Math.round(y), Math.round(w), Math.round(h), { radius: rr, opacity: isDark(c) ? 0.05 : 0.05 })
  shape(c, 'none', Math.round(x), Math.round(y), Math.round(w), Math.round(h), { radius: rr, stroke: edge ?? LINE(c), strokeWidth: 2, animate: 'card' })
}
/** a gradient chip (the key-number signature) */
const gchip = (c: Ctx, x: number, y: number, w: number, h: number, r: number, angle = 90) =>
  shape(c, chip(c).from, Math.round(x), Math.round(y), Math.round(w), Math.round(h), { radius: Math.min(r, Math.round(Math.min(w, h) / 2)), gradient: chipFill(c, angle), animate: 'card' })
/** a numbered gradient disc ("01") */
function numDisc(c: Ctx, i: number, x: number, y: number, d: number) {
  shape(c, chip(c).from, Math.round(x), Math.round(y), d, d, { shape: 'ellipse', gradient: chipFill(c, 45), animate: 'card' })
  figure(c, n2(i), x, y, d, d, Math.round(d * 0.4), { color: chip(c).ink, align: 'center', min: 24 })
}
/** a small gradient pill used as a bullet */
const mark = (c: Ctx, x: number, y: number, w = 30, h = 12) => shape(c, chip(c).from, Math.round(x), Math.round(y), w, h, { radius: h / 2, gradient: chipFill(c), decorative: true })
/** an outlined pill with small spaced capitals (a kicker); returns its width */
function kicker(c: Ctx, t: string, x: number, y: number, maxW: number, h = 60): number {
  const caps = t.length <= 34
  const size = 20
  const shown = caps ? t.toUpperCase() : t
  const w = Math.min(maxW, lineW(c, 'caption', shown, size) + (caps ? shown.length * 3 : 0) + 64)
  shape(c, 'none', x, y, w, h, { radius: h / 2, stroke: EDGE(c), strokeWidth: 2, animate: 'card' })
  tx(c, 'caption', [para(t)], x + 30, y, w - 60, h, size, { color: ROSE(c), weight: 700, uppercase: caps, tracking: caps ? 3 : 0, min: 20, valign: 'middle', align: 'center', animate: false })
  return w
}
/** the photo in a tall rounded pill: a halo of the two glows behind it and a thin light edge */
function photoPill(c: Ctx, ph: Pic | null, x: number, y: number, w: number, h: number, o: { split?: C<'split-image-text'>; circle?: boolean } = {}) {
  const dark = isDark(c)
  glow(c, x + w * 0.78, y + h * 0.84, w * 0.95, h * 0.5, ORA(c), dark ? 0.46 : 0.2)
  glow(c, x + w * 0.18, y + h * 0.14, w * 0.85, h * 0.42, MAG(c), dark ? 0.46 : 0.2)
  const r = Math.min(400, Math.round(Math.min(w, h) / 2))
  if (o.split) contentImage(c, o.split, x, y, w, h, r)
  else if (ph) picture(c, ph as Parameters<typeof picture>[1], x, y, w, h, { radius: r, kb: false })
  const el = c.els[c.els.length - 1] as { type: string; border?: unknown; radius?: number; filter?: unknown }
  if (el.type === 'image') {
    el.border = { color: EDGE(c), width: 3 }
    el.radius = r
    if (dark) el.filter = { brightness: 0.96, contrast: 1.05, grayscale: 0 }
  }
}
/** "Label: rest" → [label, rest] */
const labelled = (p: string) => { const m = p.match(/^([^:]{2,22}):\s+(.+)$/); return m ? [m[1]!, m[2]!] as const : null }
/** the parts of a subtitle written with separators */
const partsOf = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)
const MONTHS = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i
/** a part that reads as a key figure ("From ₹24,999", "120 cities"), not a date */
const isFigure = (p: string) => p.length <= 30 && /\d/.test(p) && !MONTHS.test(p) && !/\b(19|20)\d\d\b/.test(p) && !/@|www\.|\.\w{2,}$/.test(p) && !/^\+?\d[\d\s-]{6,}$/.test(p)
/** "From ₹24,999" → label "From", value "₹24,999"; "120 cities" → value only */
function splitFigure(p: string): { label: string; value: string } {
  const m = p.match(/^(.*?)\s*((?:[₹$€£¥+−-]\s?)?\d[\s\S]*)$/)
  return m && m[1] ? { label: m[1].trim(), value: m[2]!.trim() } : { label: '', value: p }
}
const num = (v: string) => { const n = Number.parseFloat(v.replace(/[^0-9.-]/g, '')); return Number.isFinite(n) ? n : NaN }

// ═══════════════════════════ COVERS ═══════════════════════════

/**
 * Title: the two glows; at the left an outlined pill kicker, the name huge and fading to pink, the tagline, then the key figures of the subtitle as a gradient chip and an outlined
 * box; the organisation small at the foot. The picture stands at the right in a tall rounded pill with a halo.
 */
function coverTitle(c: Ctx, s: Cover) {
  glows(c, 0.2, 0.3, 0.84, 0.94, 1.05)
  const parts = partsOf(s.subtitle)
  const figs = parts.filter(isFigure).slice(0, 2)
  const rest = parts.filter((p) => !figs.includes(p))
  let kick: string | undefined, tag: string | undefined, foot: string[] = []
  if (rest.length >= 3) { kick = rest[0]!.length <= 40 ? rest[0] : undefined; tag = kick ? rest[1] : rest[0]; foot = rest.slice(kick ? 2 : 1) } else if (rest.length === 2) { tag = rest[0]; foot = [rest[1]!] } else tag = rest[0]

  const ph = c.photo
  const pw = ph ? Math.round(c.W * 0.31) : 0, phh = ph ? Math.round(c.H * 0.78) : 0
  const px = c.W - c.M - pw - 20, py = Math.round((c.H - phh) / 2)
  if (ph) photoPill(c, ph, px, py, pw, phh)
  const x = c.M + 20, w = (ph ? px - 110 : c.W - c.M) - x

  const footH = foot.length ? 44 : 0
  const footY = c.H - Math.round(c.M * 0.9) - footH
  const kickH = kick ? 60 + 44 : 0
  const tagSize = 26
  const tagH = tag ? Math.min(170, textNeed(c, 'subtitle', [para(tag)], w * 0.88, tagSize) + 8) : 0
  const chipsH = figs.length ? 150 : 0
  const room = footY - 50 - c.M - kickH - (tagH ? tagH + 40 : 0) - (chipsH ? chipsH + 64 : 0)
  // the largest title size at which it stands in at most three lines within the room
  let size = 64, th = 0
  for (const f of [156, 140, 124, 112, 100, 90, 80, 72, 64]) {
    const need = textNeed(c, 'title', [para(s.title)], w, f) * 1.04 + 6
    if (need <= f * 1.06 * 3 + 8 && need <= room) { size = f; th = Math.round(need); break }
  }
  if (!th) th = Math.round(Math.min(room, textNeed(c, 'title', [para(s.title)], w, size) * 1.04 + 6))
  const total = kickH + th + (tagH ? tagH + 40 : 0) + (chipsH ? chipsH + 64 : 0)
  let y = Math.round(c.M + Math.max(0, (footY - 50 - c.M - total) * 0.45))
  if (kick) { kicker(c, kick, x, y, w); y += kickH }
  tx(c, 'title', [fade(c, s.title)], x - 4, y, w, th, size, { weight: 800, uppercase: false, tracking: -2, lineHeight: 1.02, min: 44, valign: 'top' })
  y += th
  if (tag) { y += 40; tx(c, 'subtitle', [para(tag)], x, y, w * 0.88, tagH, tagSize, { color: QUIET(c), weight: 400, min: 24, valign: 'top', animate: 'body' }); y += tagH }
  if (figs.length) {
    y += 64
    let cx = x
    figs.forEach((p, i) => {
      const f = splitFigure(p)
      const avail = x + w - cx
      let vs = 60
      while (vs > 34 && lineW(c, 'metric', f.value, vs) + 64 > avail * (figs.length === 2 && i === 0 ? 0.55 : 1)) vs -= 4
      const cw = Math.min(avail, Math.max(lineW(c, 'metric', f.value, vs), f.label ? lineW(c, 'caption', f.label, 20) : 0) + 64)
      if (i === 0) gchip(c, cx, y, cw, chipsH, 24)
      else glass(c, cx, y, cw, chipsH, 24, EDGE(c))
      const ink = i === 0 ? chip(c).ink : INK(c)
      if (f.label) {
        tx(c, 'caption', [para(f.label)], cx + 32, y + 20, cw - 64, 40, 20, { color: i === 0 ? ink : QUIET(c), weight: 700, min: 20, valign: 'middle', animate: false })
        figure(c, f.value, cx + 32, y + 62, cw - 64, chipsH - 62 - 18, vs, { color: ink, min: 30 })
      } else figure(c, f.value, cx + 32, y, cw - 64, chipsH, vs, { color: ink, min: 30 })
      cx += cw + 22
    })
  }
  if (foot.length) {
    const runs: Run[] = [{ text: foot[0]!, bold: true }, ...(foot.length > 1 ? [{ text: `  ·  ${foot.slice(1).join(' · ')}`, color: QUIET(c) }] : [])]
    tx(c, 'caption', [{ runs }], x, footY, w, footH, 20, { color: INK(c), weight: 500, min: 20, valign: 'bottom', animate: false })
  }
}

/** Section: the glows meet in the middle; the picture (if any) in a wide pill above; the section name huge and centred, fading to pink; a gradient pill under it; the subtitle quiet. */
function coverSection(c: Ctx, s: Cover) {
  glows(c, 0.3, 0.42, 0.72, 0.7, 1)
  const w = c.W * 0.72, x = (c.W - w) / 2
  const size = 96
  const th = Math.round(Math.min(size * 3.3, Math.max(size * 1.2, textNeed(c, 'title', [para(s.title)], w, size) * 1.05 + 6)))
  const sh = s.subtitle ? Math.min(150, bodyNeed(c, s.subtitle, w * 0.8, 22)) : 0
  const pH = c.photo ? 220 : 0
  const total = (pH ? pH + 56 : 0) + th + 46 + (sh ? sh : 0)
  let y = Math.max(Math.round(c.M * 0.8), Math.round((c.H - total) / 2))
  if (c.photo) {
    const pw = 600
    photoPill(c, c.photo, (c.W - pw) / 2, y, pw, pH)
    y += pH + 56
  }
  tx(c, 'title', [fade(c, s.title)], x, y, w, th, size, { weight: 800, uppercase: false, tracking: -2, lineHeight: 1.04, align: 'center', valign: 'top', min: 44 })
  mark(c, c.W / 2 - 36, y + th + 16, 72, 14)
  if (s.subtitle) body(c, s.subtitle, x + w * 0.1, y + th + 46, w * 0.8, sh, 22, { align: 'center' })
}

/** Closing: the closing words huge at the left over the glow; the contact lines as outlined pills under them; the picture in the tall pill at the right. */
function coverClosing(c: Ctx, s: Cover) {
  glows(c, 0.18, 0.28, 0.86, 0.9, 1.05)
  const ph = c.photo
  const pw = ph ? Math.round(c.W * 0.29) : 0, phh = ph ? Math.round(c.H * 0.74) : 0
  const px = c.W - c.M - pw - 20, py = Math.round((c.H - phh) / 2)
  if (ph) photoPill(c, ph, px, py, pw, phh)
  const x = c.M + 20, w = (ph ? px - 110 : c.W - c.M) - x
  const parts = partsOf(s.subtitle).slice(0, 4)
  const rowH = 74, gap = 18
  const listH = parts.length ? parts.length * rowH + (parts.length - 1) * gap : 0
  const room = c.H - 2 * c.M - (listH ? listH + 70 : 0)
  let size = 64, th = 0
  for (const f of [168, 148, 130, 114, 100, 88, 76, 64]) {
    const need = textNeed(c, 'title', [para(s.title)], w, f) * 1.04 + 6
    if (need <= f * 1.06 * 3 + 8 && need <= room) { size = f; th = Math.round(need); break }
  }
  if (!th) th = Math.round(Math.min(room, textNeed(c, 'title', [para(s.title)], w, size) * 1.04 + 6))
  let y = Math.round(c.M + Math.max(0, (c.H - 2 * c.M - th - (listH ? listH + 70 : 0)) * 0.5))
  tx(c, 'title', [fade(c, s.title)], x - 4, y, w, th, size, { weight: 800, uppercase: false, tracking: -2, lineHeight: 1.02, min: 44, valign: 'top' })
  y += th + 70
  parts.forEach((p, i) => {
    const lp = labelled(p)
    const words = lp ? `${lp[0]}: ${lp[1]}` : p
    const pwid = Math.min(w, lineW(c, 'body', words, 18) + 104)
    shape(c, 'none', x, y, pwid, rowH, { radius: rowH / 2, stroke: i === 0 ? EDGE(c) : LINE(c), strokeWidth: 2, animate: 'card' })
    mark(c, x + 28, y + rowH / 2 - 6, 24, 12)
    const runs: Run[] = lp ? [{ text: `${lp[0]}: `, bold: true, color: INK(c) }, { text: lp[1] }] : [{ text: p }]
    tx(c, 'body', [{ runs }], x + 68, y, pwid - 96, rowH, 18, { color: i === 0 ? INK(c) : QUIET(c), weight: i === 0 ? 600 : 400, min: 22, valign: 'middle', animate: false })
    y += rowH + gap
  })
}

function coverPsw(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The agenda: the heading at the left over the magenta glow; the items as glass pills, each led by a numbered gradient disc (two columns of pills from six items on). */
function agendaPsw(c: Ctx, s: C<'agenda'>) {
  glows(c, 0.12, 0.2, 0.92, 0.96, 0.95)
  const n = s.items.length
  const grid = n >= 6
  let x0: number, top: number, cols: number, colW: number
  if (grid) {
    const y1 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.7, { size: 68 })
    top = y1 + 60; x0 = c.M; cols = 2; colW = (inner(c) - 40) / 2
  } else {
    const lw = inner(c) * 0.34
    head(c, s.title, c.M, c.M + 30, lw, { size: 76, maxH: c.H * 0.6 })
    top = c.M + 20; x0 = c.M + inner(c) * 0.4; cols = 1; colW = c.W - c.M - x0
  }
  const per = Math.ceil(n / cols)
  const rh = Math.min(grid ? 190 : 170, (c.bottom - top) / per)
  const ph = rh - 22
  const d = Math.min(76, ph - 28)
  s.items.forEach((it, i) => {
    const x = x0 + Math.floor(i / per) * (colW + 40), y = top + (i % per) * rh
    glass(c, x, y, colW, ph, ph / 2)
    numDisc(c, i, x + (ph - d) / 2, y + (ph - d) / 2, d)
    const tX = x + (ph - d) / 2 + d + 28, tW = colW - (tX - x) - ph * 0.4
    if (it.detail) {
      const lh = Math.min(ph * 0.5, subNeed(c, it.label, tW, 26))
      const dh = Math.min(ph - 24 - lh, bodyNeed(c, it.detail, tW, 18))
      const y0 = y + (ph - lh - dh - 4) / 2
      sub(c, it.label, tX, y0, tW, lh, 26, { valign: 'bottom' })
      body(c, it.detail, tX, y0 + lh + 4, tW, dh, 18)
    } else sub(c, it.label, tX, y + 12, tW, ph - 24, 28, { valign: 'middle' })
  })
}

/** The funnel: gradient pills that narrow round one axis, the stage's figure inside; a hairline runs from each pill to its name and note at the right, the share kept from the stage before on it. */
function funnelPsw(c: Ctx, s: C<'funnel'>) {
  glows(c, 0.16, 0.66, 0.9, 0.1, 1)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.72, { size: 60 }) + 60
  const n = s.stages.length
  const maxW = inner(c) * 0.46
  const ax = c.M + maxW / 2
  const rh = (c.bottom - y0) / n
  const bh = Math.min(116, rh - 24)
  const lx = c.M + maxW + 150, lw = c.W - c.M - lx
  const vals = s.stages.map((st) => (st.value ? num(st.value) : NaN))
  s.stages.forEach((st, i) => {
    const bw = maxW * (1 - (i * 0.52) / Math.max(1, n - 1))
    const y = y0 + i * rh + (rh - bh) / 2
    const bx = ax - bw / 2
    shape(c, chip(c).from, Math.round(bx), Math.round(y), Math.round(bw), Math.round(bh), { radius: bh / 2, gradient: { ...chipFill(c, 0) }, animate: 'card' })
    figure(c, st.value ?? n2(i), bx + bh * 0.4, y, bw - bh * 0.8, bh, Math.min(58, Math.round(bh * 0.5)), { color: chip(c).ink, align: 'center', min: 26 })
    // the hairline to the stage's name, with the share kept from the stage before
    const ly = Math.round(y + bh / 2)
    shape(c, LINE(c), Math.round(bx + bw + 18), ly - 1, Math.round(lx - 26 - (bx + bw + 18)), 2, { decorative: true })
    const prev = vals[i - 1], cur = vals[i]
    if (i > 0 && prev !== undefined && cur !== undefined && Number.isFinite(prev) && Number.isFinite(cur) && prev > 0 && cur <= prev) {
      const pct = `${Math.round((cur / prev) * 100)}%`
      const pw = 104, phh = 44
      const pxx = Math.round(lx - 26 - pw - 14)
      if (pxx > bx + bw + 30) {
        shape(c, c.bodyBg, pxx, ly - phh / 2, pw, phh, { radius: phh / 2, stroke: EDGE(c), strokeWidth: 2, animate: 'card' })
        tx(c, 'caption', [para(pct)], pxx, ly - phh / 2, pw, phh, 20, { color: ROSE(c), weight: 700, min: 20, align: 'center', valign: 'middle', animate: false })
      }
    }
    const lh = subNeed(c, st.label, lw, 28)
    const dh = st.detail ? Math.min(rh - lh - 10, bodyNeed(c, st.detail, lw, 18)) : 0
    const ty = y + bh / 2 - (lh + (dh ? dh + 4 : 0)) / 2
    sub(c, st.label, lx, ty, lw, lh, 28)
    if (st.detail) body(c, st.detail, lx, ty + lh + 4, lw, dh, 18)
  })
}

/** Split: the heading and the first point large at the left, the other points as rows behind small gradient pills; the picture in the tall rounded pill at the right. */
function splitPsw(c: Ctx, s: C<'split-image-text'>) {
  glows(c, 0.1, 0.14, 0.8, 0.86, 0.9)
  const pw = Math.round(c.W * 0.3), phh = c.H - Math.round(c.M * 1.6)
  const px = c.W - c.M - pw, py = Math.round((c.H - phh) / 2)
  photoPill(c, null, px, py, pw, phh, { split: s })
  const x = c.M, w = px - 120 - x
  const y0 = head(c, s.title, x, c.M + 20, w, { size: 68 }) + 50
  const [first, ...rest] = s.bullets
  if (!first) return
  const room = c.bottom - y0
  const leadH = Math.min(room * 0.42, leadNeed(c, first, w, 26))
  lead(c, first, x, y0, w, leadH, 26)
  if (!rest.length) return
  // the other points as glass pill rows that share the rest of the column
  let y = y0 + leadH + 40
  const tw = w - 120
  const hs = rest.map((t) => bodyNeed(c, t, tw, 21))
  const gap = 16
  const even = (c.bottom - y - gap * (rest.length - 1)) / rest.length
  rest.forEach((t, i) => {
    const rh = Math.round(Math.min(c.bottom - y, Math.max(hs[i]! + 30, Math.min(112, even))))
    glass(c, x, y, w, rh, rh / 2)
    mark(c, x + 34, y + rh / 2 - 6, 30, 12)
    body(c, t, x + 88, y + 4, tw, rh - 8, 21, { valign: 'middle' })
    y += rh + gap
  })
}

/** Pillars: the heading at the left, the intro at the right; the pillars as tall glass cards, each led by a numbered gradient pill, its name and its line under it. */
function pillarsPsw(c: Ctx, s: C<'pillars'>) {
  glows(c, 0.08, 0.86, 0.92, 0.12, 1)
  const tw = inner(c) * (s.intro ? 0.52 : 0.74)
  const y1 = head(c, s.title, c.M, c.M + 10, tw, { size: 60 })
  if (s.intro) body(c, s.intro, c.M + inner(c) * 0.6, c.M + 20, inner(c) * 0.4, Math.max(120, y1 - c.M - 20), 20)
  const n = s.pillars.length, gap = 32
  const cw = (inner(c) - gap * (n - 1)) / n
  const pad = 36
  const hh = Math.min(130, Math.max(...s.pillars.map((p) => subNeed(c, p.heading, cw - 2 * pad, 28))))
  const room0 = c.bottom - Math.max(y1 + 64, Math.round(c.H * 0.36))
  const need = pad + 52 + 34 + hh + 12 + Math.max(...s.pillars.map((p) => bodyNeed(c, p.detail, cw - 2 * pad, 20))) + pad + 10
  const ch = Math.round(Math.min(room0, Math.max(room0 * 0.8, need)))
  const top = c.bottom - ch
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    glass(c, x, top, cw, ch, 40)
    gchip(c, x + pad, top + pad, 96, 52, 26)
    figure(c, n2(i), x + pad, top + pad, 96, 52, 26, { color: chip(c).ink, align: 'center', min: 24 })
    const hy = top + pad + 52 + 34
    sub(c, p.heading, x + pad, hy, cw - 2 * pad, hh, 28)
    body(c, p.detail, x + pad, hy + hh + 12, cw - 2 * pad, top + ch - pad - (hy + hh + 12), 20)
  })
}

/** Process: one long glass capsule across the slide holds the steps in order (a numbered gradient disc and the step's name, a small chevron between); each step's note hangs below it. */
function processPsw(c: Ctx, s: C<'process'>) {
  glows(c, 0.86, 0.16, 0.14, 0.92, 1)
  const y1 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.72, { size: 60 })
  const n = s.steps.length
  const gap = 44
  const cw = (inner(c) - gap * (n - 1)) / n
  const capH = 150
  const noteNeed = Math.max(...s.steps.map((st) => bodyNeed(c, st.detail, cw, 22)))
  const block = capH + 68 + noteNeed
  const top = Math.round(Math.max(y1 + 70, y1 + 70 + (c.bottom - y1 - 70 - block) * 0.45))
  glass(c, c.M - 10, top, inner(c) + 20, capH, capH / 2)
  const d = 80
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gap)
    const dx = i === 0 ? x + (capH - d) / 2 - 10 : x
    numDisc(c, i, dx, top + (capH - d) / 2, d)
    const lx = dx + d + 22, lw = x + cw - lx - (i < n - 1 ? 10 : 30)
    sub(c, st.label, lx, top + 14, lw, capH - 28, 26, { valign: 'middle' })
    if (i < n - 1) shape(c, ROSE(c), Math.round(x + cw + gap / 2 - 9), Math.round(top + capH / 2 - 14), 18, 28, { shape: 'chevron', decorative: true })
    const by = top + capH + 44
    shape(c, LINE(c), x, by - 2, cw, 2, { decorative: true })
    body(c, st.detail, x, by + 24, cw, c.bottom - by - 24, 22)
  })
}

/** Metrics: a bento: the first figure huge on a tall gradient tile at the left; the others in glass rows at the right, the figure in rose, its name and note beside it. */
function metricsPsw(c: Ctx, s: C<'metrics'>) {
  glows(c, 0.9, 0.12, 0.2, 0.96, 1)
  const y1 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.72, { size: 60 })
  const top = y1 + 56, h = c.bottom - top
  const [hero, ...others] = s.metrics
  if (!hero) return
  const hw = Math.round(inner(c) * 0.38)
  gchip(c, c.M, top, hw, h, 44, 135)
  const ink = chip(c).ink, pad = 48
  sub(c, hero.label, c.M + pad, top + pad - 6, hw - 2 * pad, 90, 26, { color: ink })
  const dh = hero.detail ? Math.min(h * 0.34, textNeed(c, 'body', [para(hero.detail)], hw - 2 * pad, 20) + 10) : 0
  figure(c, hero.value, c.M + pad, top + 100, hw - 2 * pad, h - 100 - pad - (dh ? dh + 16 : 0), 168, { color: ink, valign: 'bottom', min: 56 })
  // bold, so the white words on the chip read at the large-type contrast
  if (hero.detail) body(c, hero.detail, c.M + pad, top + h - pad - dh, hw - 2 * pad, dh, 20, { color: ink, weight: 700, min: 24 })
  if (!others.length) return
  const rx = c.M + hw + 32, rw = c.W - c.M - rx
  const gap = 24
  const rh = (h - gap * (others.length - 1)) / others.length
  others.forEach((m, i) => {
    const y = top + i * (rh + gap)
    glass(c, rx, y, rw, rh, Math.min(44, rh / 2))
    const vw = Math.round(rw * 0.36)
    figure(c, m.value, rx + 44, y + 10, vw - 44, rh - 20, Math.min(88, Math.round(rh * 0.5)), { color: ROSE(c), min: 34 })
    shape(c, LINE(c), rx + vw + 8, y + 30, 2, rh - 60, { decorative: true })
    const tX = rx + vw + 44, tW = rw - vw - 44 - 40
    const lh = Math.min(rh * 0.5, subNeed(c, m.label, tW, 26))
    const ddh = m.detail ? Math.min(rh - lh - 30, bodyNeed(c, m.detail, tW, 18)) : 0
    const ty = y + (rh - lh - (ddh ? ddh + 4 : 0)) / 2
    sub(c, m.label, tX, ty, tW, lh, 26)
    if (m.detail) body(c, m.detail, tX, ty + lh + 4, tW, ddh, 18)
  })
}

const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
/** the chart's key figure, worked out from its own numbers: the gap between the first two series at the last point, else the change of the one series, else the largest slice */
function keyFigure(s: C<'chart'>): { value: string; label: string } | null {
  const a = s.series[0]?.values ?? [], b = s.series[1]?.values ?? []
  const last = Math.min(a.length, s.labels.length) - 1
  if (last < 0) return null
  if (isPie(s)) { const at = a.indexOf(Math.max(...a)); return at >= 0 ? { value: withUnit(fmt(a[at]!), s.unit), label: s.labels[at] ?? '' } : null }
  const pct = (x: number) => `${x >= 0 ? '+' : '−'}${Math.round(Math.abs(x))}%`
  if (s.series.length > 1 && b[last] !== undefined && b[last]! > 0 && a[last] !== undefined) return { value: pct(((a[last]! - b[last]!) / b[last]!) * 100), label: `${s.labels[last]}: ${s.series[0]!.name} against ${s.series[1]!.name}` }
  if (a[0] !== undefined && a[0] > 0 && last > 0) return { value: pct(((a[last]! - a[0]) / a[0]) * 100), label: `${s.labels[0]} to ${s.labels[last]}` }
  return null
}
/** Chart: the heading, the takeaway and the chart's key figure on a gradient chip at the left; the chart on a glass panel at the right in magenta, orange and grey. */
function chartPsw(c: Ctx, s: C<'chart'>) {
  glows(c, 0.08, 0.2, 0.86, 0.94, 1)
  const lw = Math.round(inner(c) * 0.33)
  const y1 = head(c, s.title, c.M, c.M + 10, lw, { size: 54, maxH: c.H * 0.4 })
  const fig = keyFigure(s)
  const capH = fig ? Math.min(200, textNeed(c, 'caption', [para(fig.label)], lw - 72, 20) + 8) : 0
  const fh = fig ? 136 + capH : 0
  const fy = c.bottom - fh
  body(c, s.takeaway, c.M, y1 + 40, lw, fy - (y1 + 40) - (fig ? 36 : 0), 22, { color: INK(c), weight: 500, min: 24 })
  if (fig) {
    gchip(c, c.M, fy, lw, fh, 36, 90)
    figure(c, fig.value, c.M + 36, fy + 18, lw - 72, 100, 80, { color: chip(c).ink, min: 40 })
    tx(c, 'caption', [para(fig.label)], c.M + 36, fy + 118, lw - 72, capH, 20, { color: chip(c).ink, weight: 700, min: 24, valign: 'top', animate: false })
  }
  const px = c.M + lw + 64, pw = c.W - c.M - px
  glass(c, px, c.M, pw, c.bottom - c.M, 40)
  const n = isPie(s) ? s.labels.length : s.series.length
  const dark = isDark(c)
  const cols = [dark ? mix(MAG(c), '#FFFFFF', 0.08) : MAG(c), ORA(c), mix(INK(c), c.bodyBg, 0.45), mix(MAG(c), ORA(c), 0.5), mix(MAG(c), c.bodyBg, 0.45), mix(ORA(c), c.bodyBg, 0.45)]
  chartEl(c, s, px + 40, c.M + 36, pw - 80, c.bottom - c.M - 72, { colors: Array.from({ length: n }, (_, i) => cols[i % cols.length]!), legend: n > 1 ? 'bottom' : 'none' })
}

/** Pricing: the plans as tall glass cards; each opens with its name and price, the recommended plan on a gradient chip, raised and lit by both glows; features behind small gradient pills. */
function pricingPsw(c: Ctx, s: C<'pricing'>) {
  const n = s.tiers.length
  const fi = Math.max(0, s.tiers.findIndex((t) => t.featured))
  const featured = s.tiers.some((t) => t.featured)
  const gap = 32
  const cw = Math.min(520, (inner(c) - gap * (n - 1)) / n)
  const x0 = (c.W - (cw * n + gap * (n - 1))) / 2
  const fx = x0 + fi * (cw + gap)
  glow(c, fx + cw * 0.2, c.H * 0.4, cw * 1.1, c.H * 0.5, MAG(c), isDark(c) ? 0.5 : 0.22)
  glow(c, fx + cw * 0.9, c.H * 0.9, cw * 1.0, c.H * 0.42, ORA(c), isDark(c) ? 0.42 : 0.2)
  const y1 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.7, { size: 60 })
  const noteH = s.note ? Math.min(90, bodyNeed(c, s.note, inner(c), 17)) : 0
  const pad = 24, bandH = 196
  const fwAll = cw - 2 * pad - 50
  const featNeed = Math.max(...s.tiers.map((t) => t.features.reduce((a, f) => a + bodyNeed(c, f, fwAll, 19) + 18, 0)))
  const room = c.bottom - (noteH ? noteH + 30 : 0) - (y1 + 80)
  const cardH = Math.round(Math.min(room, Math.max(room * 0.7, pad + bandH + 34 + featNeed + pad + 20)))
  const top = Math.round(y1 + 80 + (room - cardH) * 0.5), bot = top + cardH
  s.tiers.forEach((t, i) => {
    const hot = featured && i === fi
    const x = x0 + i * (cw + gap)
    const y = hot ? top - 26 : top, h = bot - y
    glass(c, x, y, cw, h, 40, hot ? EDGE(c) : LINE(c))
    const bx = x + pad, by = y + pad, bw = cw - 2 * pad
    if (hot) gchip(c, bx, by, bw, bandH, 28, 90)
    else shape(c, 'none', bx, by, bw, bandH, { radius: 28, stroke: LINE(c), strokeWidth: 2, animate: 'card' })
    const ink = hot ? chip(c).ink : INK(c)
    sub(c, t.name, bx + 28, by + 18, bw - 56, 44, 24, { color: hot ? ink : ROSE(c) })
    figure(c, t.price, bx + 28, by + 66, bw - 56, 78, 64, { color: ink, min: 32 })
    if (t.period) tx(c, 'caption', [para(t.period)], bx + 28, by + 146, bw - 56, 38, 20, { color: hot ? ink : QUIET(c), weight: hot ? 700 : 500, min: 20, valign: 'top', animate: false })
    let fy = by + bandH + 34
    const fw = bw - 50
    const hs = t.features.map((f) => bodyNeed(c, f, fw, 19))
    const fgap = Math.max(10, Math.min(18, (y + h - pad - fy - hs.reduce((a, b) => a + b, 0)) / Math.max(1, t.features.length)))
    t.features.forEach((f, k) => {
      const fh = Math.min(hs[k]!, y + h - pad - fy)
      if (fh < 24) return
      mark(c, bx + 4, fy + 15, 24, 10)
      body(c, f, bx + 46, fy, fw, fh, 19, { color: k === 0 && hot ? INK(c) : QUIET(c) })
      fy += fh + fgap
    })
  })
  if (s.note) body(c, s.note, c.M, c.bottom - noteH, inner(c), noteH, 17, { align: 'center' })
}

/** Table: an open table on the ground, the column names in rose, hairlines between rows; the last column (the answer) stands in a tall magenta pill, lit by the glow behind it. */
function tablePsw(c: Ctx, s: C<'table'>) {
  glows(c, 0.86, 0.3, 0.1, 0.96, 1)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.72, { size: 60 }) + 56
  const room = c.bottom - y0 - 20
  const tw = inner(c) - 24
  const weights = s.header.map((_, i) => (i === 0 ? 1.25 : 1))
  const f = fitTable(c, s.header, s.rows, tw, room, { max: 34, min: 22, weights })
  const tx0 = c.M + 12
  const y = Math.round(y0 + 10 + Math.max(0, (room - f.h) * 0.3))
  const k = s.header.length - 1
  if (k >= 1) {
    const before = f.shares.slice(0, k).reduce((a, b) => a + b, 0)
    const cx = tx0 + (tw * before) / 100, cw = (tw * (f.shares[k] ?? 0)) / 100
    shape(c, MAG(c), Math.round(cx - 8), y - 16, Math.round(cw + 16), Math.round(f.h + 32), { radius: 30, opacity: isDark(c) ? 0.16 : 0.1, animate: 'card' })
    shape(c, 'none', Math.round(cx - 8), y - 16, Math.round(cw + 16), Math.round(f.h + 32), { radius: 30, stroke: mix(MAG(c), c.bodyBg, 0.35), strokeWidth: 2, decorative: true })
  }
  c.els.push({ type: 'table', id: c.id(), x: tx0, y, width: tw, height: f.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: f.f, columnWidths: f.shares, headerFill: 'none', headerColor: ROSE(c), rowFill: 'none', altRowFill: 'none', textColor: INK(c), borderColor: LINE(c), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** Big number: the figure huge on a gradient pill, what it is under it, the context as rows behind small gradient pills; the picture (when there is one) in the tall pill at the left. */
function bigNumberPsw(c: Ctx, s: C<'big-number'>) {
  const ph = c.photo
  glows(c, ph ? 0.5 : 0.24, 0.2, 0.9, 0.92, 1)
  const pw = ph ? Math.round(c.W * 0.27) : 0, phh = ph ? c.H - Math.round(c.M * 1.6) : 0
  if (ph) photoPill(c, ph, c.M, Math.round((c.H - phh) / 2), pw, phh)
  const x = ph ? c.M + pw + 110 : c.M, w = c.W - c.M - x
  let y = s.title ? head(c, s.title, x, c.M + 10, w, { size: 56, maxH: 200 }) + 48 : c.M + 20
  const n = s.context.length
  const lh = Math.min(150, leadNeed(c, s.label, w, 24))
  const cw = w - 56
  const chs = s.context.map((t) => bodyNeed(c, t, cw, 19))
  const ctxH = n ? chs.reduce((a, b) => a + b, 0) + 22 * (n - 1) + 44 : 0
  const chipH = Math.max(150, Math.min(280, c.bottom - y - lh - 34 - ctxH))
  let vs = 200
  while (vs > 72 && (lineW(c, 'metric', s.value, vs) + 120 > w || vs * 1.06 > chipH - 30)) vs -= 8
  const chipW = Math.min(w, lineW(c, 'metric', s.value, vs) + 140)
  gchip(c, x, y, chipW, chipH, chipH / 2, 90)
  figure(c, s.value, x + 60, y + 10, chipW - 120, chipH - 20, vs, { color: chip(c).ink, align: 'center', min: 60 })
  y += chipH + 34
  lead(c, s.label, x, y, w, lh, 24)
  y += lh + 44
  if (!n) return
  shape(c, LINE(c), x, y - 22, w, 2, { decorative: true })
  s.context.forEach((t, i) => {
    const h = Math.min(chs[i]!, c.bottom - y)
    mark(c, x, y + 15, 30, 12)
    body(c, t, x + 56, y, cw, h, 19)
    y += h + 22
  })
}

/** Quote: the picture in a circle inside a magenta-to-orange ring at the left; a large rose quotation mark, the words large, the speaker on an outlined pill. */
function quotePsw(c: Ctx, s: C<'quote'>) {
  // a quote is set on the design's surface colour; this deck keeps its own near-black ground
  shape(c, pal(c).background, 0, 0, c.W, c.H, { decorative: true })
  c.bodyBg = pal(c).background
  const ph = c.photo
  glows(c, 0.2, 0.3, 0.88, 0.9, 1)
  const d = ph ? Math.round(c.H * 0.5) : 0
  const cx = c.M + 40, cy = Math.round((c.H - d) / 2)
  if (ph) {
    glow(c, cx + d * 0.7, cy + d * 0.9, d * 0.8, d * 0.6, ORA(c), isDark(c) ? 0.46 : 0.2)
    const ring = 14
    shape(c, chip(c).from, cx - ring, cy - ring, d + 2 * ring, d + 2 * ring, { shape: 'ellipse', gradient: chipFill(c, 45), decorative: true })
    shape(c, c.bodyBg, cx - 4, cy - 4, d + 8, d + 8, { shape: 'ellipse', decorative: true })
    picture(c, ph as Parameters<typeof picture>[1], cx, cy, d, d, { clip: 'circle', kb: false })
  }
  const x = ph ? cx + d + 140 : c.M + inner(c) * 0.1, w = (ph ? c.W - c.M : c.W - c.M - inner(c) * 0.1) - x
  const attrH = s.attribution ? 76 : 0
  const markH = 150
  let size = 56, qh = 0
  for (const f of [60, 54, 48, 44, 40, 36]) {
    const need = textNeed(c, 'quote', [para(s.quote)], w, f) * 1.05 + 6
    if (need <= c.H - 2 * c.M - markH - (attrH ? attrH + 50 : 0)) { size = f; qh = Math.round(need); break }
  }
  if (!qh) qh = Math.round(c.H - 2 * c.M - markH - (attrH ? attrH + 50 : 0))
  let y = Math.round((c.H - (markH + qh + (attrH ? attrH + 50 : 0))) / 2)
  tx(c, 'metric', [para('“')], x - 8, y, 200, markH + 40, 220, { color: ROSE(c), weight: 800, lineHeight: 1, min: 120, valign: 'top', animate: false })
  y += markH
  tx(c, 'quote', [para(s.quote)], x, y, w, qh, size, { color: INK(c), weight: 500, lineHeight: 1.22, min: 32, valign: 'top' })
  y += qh + 50
  if (s.attribution) {
    const [name, ...role] = s.attribution.split(/,\s*/)
    const runs: Run[] = [{ text: name!, bold: true, color: INK(c) }, ...(role.length ? [{ text: `  ·  ${role.join(', ')}` }] : [])]
    const aw = Math.min(w, lineW(c, 'body', s.attribution + '   ', 18) + 110)
    shape(c, 'none', x, y, aw, attrH, { radius: attrH / 2, stroke: EDGE(c), strokeWidth: 2, animate: 'card' })
    mark(c, x + 30, y + attrH / 2 - 6, 26, 12)
    tx(c, 'body', [{ runs }], x + 74, y, aw - 100, attrH, 18, { color: QUIET(c), min: 22, valign: 'middle', animate: false })
  }
}

/** Timeline: the heading at the left with the span from first to last; at the right the steps down one hairline, each on a pill (the first a gradient chip, the rest outlined) with its note beside it. */
function timelinePsw(c: Ctx, s: C<'timeline'>) {
  glows(c, 0.14, 0.3, 0.92, 0.86, 1)
  const lw = Math.round(inner(c) * 0.32)
  const y1 = head(c, s.title, c.M, c.M + 30, lw, { size: 68, maxH: c.H * 0.5 })
  const first = s.steps[0]!.label, last = s.steps[s.steps.length - 1]!.label
  const span = `${first} → ${last}`
  sub(c, span, c.M, y1 + 40, lw, Math.min(160, subNeed(c, span, lw, 26)), 26, { color: ROSE(c) })
  const rx = c.M + lw + 110, rw = c.W - c.M - rx
  const n = s.steps.length
  const top = c.M + 10
  const pillH = Math.min(76, (c.bottom - top) / n - 26)
  const rh = n > 1 ? (c.bottom - top - pillH - 60) / (n - 1) : c.bottom - top
  const pw = Math.min(Math.round(rw * 0.38), Math.max(220, ...s.steps.map((st) => lineW(c, 'caption', st.label, 22) + 80)))
  shape(c, LINE(c), Math.round(rx + pw / 2 - 1), Math.round(top + pillH / 2), 2, Math.round(rh * (n - 1)), { decorative: true })
  s.steps.forEach((st, i) => {
    const y = top + i * rh
    if (i === 0) gchip(c, rx, y, pw, pillH, pillH / 2)
    else shape(c, c.bodyBg, rx, y, pw, pillH, { radius: pillH / 2, stroke: EDGE(c), strokeWidth: 2, animate: 'card' })
    tx(c, 'caption', [para(st.label)], rx + 24, y, pw - 48, pillH, 22, { color: i === 0 ? chip(c).ink : INK(c), weight: 700, min: 20, align: 'center', valign: 'middle', animate: false })
    const dx = rx + pw + 44, dw = c.W - c.M - dx
    body(c, st.detail, dx, y + Math.max(0, (pillH - 50) / 2), dw, Math.min(rh - 20, c.bottom - y - Math.max(0, (pillH - 50) / 2)), 25, { color: i === 0 ? INK(c) : QUIET(c) })
  })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'psw-agenda': { draw: agendaPsw, fits: W.fits } },
    funnel: { 'psw-leak': { draw: funnelPsw, fits: W.fits } },
    'split-image-text': { 'psw-meet': { draw: splitPsw, fits: W.fits } },
    pillars: { 'psw-features': { draw: pillarsPsw, fits: W.fits } },
    process: { 'psw-flow': { draw: processPsw, fits: W.fits } },
    metrics: { 'psw-results': { draw: metricsPsw, fits: W.fits } },
    chart: { 'psw-lift': { draw: chartPsw, fits: W.fits } },
    pricing: { 'psw-plans': { draw: pricingPsw, fits: W.fits } },
    table: { 'psw-versus': { draw: tablePsw, fits: W.fits } },
    'big-number': { 'psw-payback': { draw: bigNumberPsw, own: true, fits: W.fits } },
    quote: { 'psw-voice': { draw: quotePsw, own: true, fits: W.fits } },
    timeline: { 'psw-steps': { draw: timelinePsw, fits: W.fits } },
  },
  covers: { 'psw-cover': { draw: coverPsw, fits: W.fits } },
}
