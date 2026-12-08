import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { chartEl, contrastRatio, fmt, initialsOf, inner, maxCells, mix, n2, pal, para, seriesStats, shape, solid, text, textNeed, withUnit, type Cover, type Ctx, type R5Set } from './kit'
import { legible } from '../ink'
import { fitTable } from '../table-fit'

/**
 * Round 7 (pitch): BLUE HAZE (bhz-), a startup's investor deck in the visual language of a modern grey-and-blue pitch deck
 * (docs/TEMPLATE_REDESIGN_PLAN.md "Round 7"): a cool grey ground with a soft pale-blue haze, charcoal ink, very heavy and tightly set
 * headings, thin outlined panels with large round corners and hairline dividers, pale-blue gradient pills and dots, charcoal slides
 * that alternate with the grey ones, black-and-white photographs.
 *  · the cover and the closing: a dot and a hairline across the top, the title giant at the lower left, small words beside it;
 *    the section: a black-and-white picture across the top of a charcoal slide, a large round panel over its lower edge with the title.
 *  · every slide type its deck uses has its own composition here; all need a wide (16:9) canvas, elsewhere the default is used.
 * Colours come from the design (its primary is the charcoal, its accent the blue), so every composition also reads in any other template.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
type Align = 'left' | 'center' | 'right'
type VAlign = 'top' | 'middle' | 'bottom'
const wide = (c: Ctx) => c.W >= c.H * 1.6

// ── the charcoal, the pale blue, and the pieces every slide is built from ─────

/** the first colour that reads on every one of the grounds (else the one that reads best) */
function pickInk(bg: string[], cands: string[], need = 4.5) {
  const worst = (f: string) => Math.min(...bg.map((b) => contrastRatio(f, b)))
  return cands.find((f) => worst(f) >= need) ?? cands.reduce((best, f) => (worst(f) > worst(best) ? f : best))
}
/** the charcoal ink on the grey ground (the design's primary when it is that strong, else its text colour) */
const INK = (c: Ctx) => (contrastRatio(pal(c).primary, c.bodyBg) >= 7 ? pal(c).primary : pal(c).textPrimary)
/** the charcoal slide and panel */
const DARK = (c: Ctx) => solid(INK(c))
/** the words on the charcoal */
const onD = (c: Ctx) => pickInk([DARK(c)], ['#FFFFFF', pal(c).background, pal(c).textPrimary, '#0B0F1A'])
/** thin lines on the charcoal */
const lineD = (c: Ctx) => mix(onD(c), DARK(c), 0.3)
/** the pale blue of the pills and dots: a gradient from blue to almost white */
const PALE = (c: Ctx) => mix(pal(c).accent, '#FFFFFF', 0.5)
const PALE2 = (c: Ctx) => mix(pal(c).accent, '#FFFFFF', 0.85)
const paleGrad = (c: Ctx) => ({ from: PALE(c), to: PALE2(c), angle: 90 })
/** the words on a pale-blue pill */
const onPale = (c: Ctx) => pickInk([PALE(c), PALE2(c)], [INK(c), pal(c).textPrimary, '#0B0F1A', '#FFFFFF'])
/** a thin line on the grey ground */
const soft = (c: Ctx, t = 0.62) => mix(INK(c), c.bodyBg, t)

const RAD = 72
const paras = (t: string | string[], list?: 'bullet') => (Array.isArray(t) ? t : [t]).map((x) => para(x, list))
const need = (c: Ctx, role: TextElement['role'], t: string | string[], w: number, size: number, list?: 'bullet') => textNeed(c, role, paras(t, list), w, size)
const pick = (sizes: number[], ok: (f: number) => boolean) => sizes.find(ok) ?? sizes[sizes.length - 1]!
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
/** a text box whose colour is checked against what is really behind it */
const tx = (c: Ctx, role: TextElement['role'], p: Para, x: number, y: number, w: number, h: number, size: number, o: Parameters<typeof text>[8] = {}) => legible(c, text(c, role, p, x, y, w, h, size, o))

/** the heavy, tightly set heading (charcoal on grey; white on charcoal) */
function head(c: Ctx, t: string, x: number, y: number, w: number, h: number, size: number, o: { dark?: boolean; valign?: VAlign; align?: Align; min?: number; lineHeight?: number; tracking?: number } = {}) {
  return tx(c, 'title', [para(t)], x, y, w, h, size, { color: o.dark ? onD(c) : INK(c), lineHeight: o.lineHeight ?? 0.98, tracking: o.tracking ?? -2, uppercase: false, min: o.min ?? 44, valign: o.valign ?? 'top', align: o.align ?? 'left' })
}
const headNeed = (c: Ctx, t: string, w: number, size: number) => need(c, 'title', t, w, size)
/** the largest size (from `max` down) at which a heading fits its room without breaking a word */
function fitHead(c: Ctx, t: string, w: number, room: number, max: number, min = 64) {
  const longest = t.split(/\s+/).reduce((a, b) => ([...b].length > [...a].length ? b : a), '')
  for (let f = max; f > min; f -= 10) {
    const line = textNeed(c, 'title', [para('Mg')], 6000, f)
    if (headNeed(c, longest, w, f) > line * 1.4) continue
    if (headNeed(c, t, w, f) <= room) return f
  }
  return min
}
/** body words */
function words(c: Ctx, t: string | string[], x: number, y: number, w: number, h: number, size: number, o: { dark?: boolean; color?: string; list?: 'bullet'; bold?: boolean; valign?: VAlign; align?: Align; animate?: boolean } = {}) {
  return tx(c, 'body', paras(t, o.list), x, y, w, h, size, { color: o.color ?? (o.dark ? onD(c) : INK(c)), min: 20, valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.bold ? { weight: 700 } : {}), ...(o.list ? { byParagraph: true } : {}), ...(o.animate ? {} : { animate: false }) })
}
/** a bold label (a column's or a card's name) */
const label = (c: Ctx, t: string, x: number, y: number, w: number, h: number, size: number, o: { dark?: boolean; color?: string; align?: Align; valign?: VAlign; caps?: boolean } = {}) =>
  tx(c, 'heading', [para(t)], x, y, w, h, size, { color: o.color ?? (o.dark ? onD(c) : INK(c)), min: 22, align: o.align ?? 'left', valign: o.valign ?? 'top', uppercase: !!o.caps, tracking: o.caps ? 0 : -0.5, weight: 800, animate: false })
const labelNeed = (c: Ctx, t: string, w: number, size: number, caps = false) => need(c, 'heading', caps ? t.toUpperCase() : t, w, size)

/** the charcoal ground of a dark slide */
const ground = (c: Ctx) => shape(c, DARK(c), 0, 0, c.W, c.H, { decorative: true })
/** a thin outlined panel with large round corners: the deck's one container */
const panel = (c: Ctx, x: number, y: number, w: number, h: number, o: { dark?: boolean; fill?: string; r?: number } = {}) =>
  shape(c, o.fill ?? 'none', x, y, w, h, { radius: Math.min(o.r ?? RAD, h / 2, w / 2), stroke: o.dark ? lineD(c) : INK(c), strokeWidth: 2, animate: 'card' })
/** a hairline, upright or level */
const vline = (c: Ctx, x: number, y: number, h: number, dark = false) => shape(c, dark ? lineD(c) : soft(c, 0.25), x, y, 2, h, { decorative: true })
const hline = (c: Ctx, x: number, y: number, w: number, dark = false) => shape(c, dark ? lineD(c) : INK(c), x, y, w, 2, { decorative: true })
/** the pale-blue dot */
const dot = (c: Ctx, x: number, y: number, d: number, dark = false) => shape(c, PALE(c), x, y, d, d, { shape: 'ellipse', gradient: paleGrad(c), stroke: dark ? lineD(c) : PALE2(c), strokeWidth: 2, decorative: true })
/** a pale-blue pill (or an outlined one) */
const pill = (c: Ctx, x: number, y: number, w: number, h: number, filled: boolean, dark = false) =>
  filled ? shape(c, PALE(c), x, y, w, h, { radius: h / 2, gradient: paleGrad(c), stroke: dark ? PALE2(c) : INK(c), strokeWidth: 2, animate: 'card' }) : shape(c, 'none', x, y, w, h, { radius: h / 2, stroke: dark ? lineD(c) : INK(c), strokeWidth: 2, animate: 'card' })
/** the colour a round glow must fade towards so that it is exactly the ground at its rim (a radial fill ends at the box's corners, 1.41 radii out) */
function beyond(from: string, bg: string) {
  const ch = (h: string, i: number) => Number.parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16)
  return `#${[0, 1, 2].map((i) => Math.max(0, Math.min(255, Math.round(ch(bg, i) + 0.4142 * (ch(bg, i) - ch(from, i))))).toString(16).padStart(2, '0')).join('')}`.toUpperCase()
}
/** a round glow: `color` at its middle fading to `rim` at its edge */
function disc(c: Ctx, color: string, rim: string, cx: number, cy: number, r: number) {
  const el = shape(c, color, cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', gradient: { from: color, to: beyond(color, rim), angle: 0 }, decorative: true })
  ;(el as { gradient?: { kind?: string } }).gradient!.kind = 'radial'
}
/** a soft glow of `color` on `bg`: a wide faint disc and a smaller one inside it that starts at the wide one's colour there, so the glow rises gently from its rim */
function glow(c: Ctx, color: string, bg: string, cx: number, cy: number, r: number) {
  disc(c, mix(color, bg, 0.5), bg, cx, cy, r)
  disc(c, color, mix(color, bg, 0.8), cx, cy, r * 0.6)
}
/** the soft pale-blue haze behind a grey slide */
const haze = (c: Ctx, cx: number, cy: number, r: number, strength = 1) => glow(c, mix(pal(c).accent, c.bodyBg, 1 - 0.5 * strength), c.bodyBg, cx, cy, r)
/** the same haze on a charcoal slide: fainter */
const hazeD = (c: Ctx, cx: number, cy: number, r: number) => glow(c, mix(PALE(c), DARK(c), 0.76), DARK(c), cx, cy, r)

/** a picture in black and white (the deck's photo treatment) */
type Pic = { src?: string | undefined; alt: string; prompt?: string | undefined; attribution?: { source: string; license: string; url?: string | undefined } | undefined }
function bw(c: Ctx, p: Pic, x: number, y: number, w: number, h: number, o: { radius?: number; focus?: { x: number; y: number } } = {}) {
  c.els.push({
    type: 'image', id: c.id(), x, y, width: w, height: h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, alt: p.alt, fit: 'cover', clip: 'none', radius: o.radius ?? 0,
    ...(p.src ? { src: p.src } : {}), ...(p.prompt ? { prompt: p.prompt } : {}), ...(p.attribution ? { attribution: p.attribution } : {}), ...(o.focus ? { focus: o.focus } : {}),
    filter: { grayscale: 1, contrast: 1.1, brightness: 1.02 },
    animation: { type: 'fade', delay: 0, duration: 800 },
  } as never)
}

/** a subtitle's parts: "Organisation · what it is · date" */
const partsOf = (sub: string | undefined) => (sub ?? '').split(/\s+[·|•]\s+/).map((t) => t.trim()).filter(Boolean)
const short = (t: string | undefined): t is string => !!t && t.length <= 40

/** the row across the top of the cover and the closing: a pale-blue dot, a name beside it, a few words at the right, a hairline under all */
function topRow(c: Ctx, left?: string, right?: string) {
  const y = Math.round(c.M * 0.5), d = 46, h = 60
  dot(c, c.M, y + (h - d) / 2, d)
  if (left) label(c, left, c.M + d + 20, y, Math.round(inner(c) * 0.55), h, 26, { valign: 'middle' })
  if (right) words(c, right, c.W - c.M - Math.round(inner(c) * 0.34), y, Math.round(inner(c) * 0.34), h, 17, { align: 'right', valign: 'middle' })
  hline(c, c.M, y + h + 22, inner(c))
}

// ═══════════════════════════ COVERS ═══════════════════════════

/** The cover: the haze at the right; the top row; the title giant at the lower left and the rest of the subtitle in light words at its right, on the same foot. */
function coverTitle(c: Ctx, s: Cover) {
  haze(c, c.W * 0.74, c.H * 0.44, c.H * 0.72)
  haze(c, c.W * 0.04, c.H * 0.06, c.H * 0.26, 0.7)
  const parts = partsOf(s.subtitle)
  let left: string | undefined, right: string | undefined, mid = parts
  if (parts.length >= 3 && short(parts[0]) && short(parts.at(-1))) { left = parts[0]; right = parts.at(-1); mid = parts.slice(1, -1) }
  else if (parts.length === 2 && short(parts[0])) { left = parts[0]; mid = [parts[1]!] }
  topRow(c, left, right)
  const desc = mid.join(' · ')
  const dw = desc ? Math.round(inner(c) * 0.23) : 0
  const tw = inner(c) - (desc ? dw + 60 : 0)
  const top = Math.round(c.H * 0.24), bot = c.H - Math.round(c.M * 0.72)
  const el = head(c, s.title, c.M - 6, top, tw, bot - top, fitHead(c, s.title, tw, bot - top, 400), { valign: 'bottom', lineHeight: 0.92, tracking: -4, min: 56 })
  if (desc) tx(c, 'subtitle', [para(desc)], c.W - c.M - dw, top, dw, bot - top - Math.round(el.fontSize * 0.1), 34, { color: INK(c), valign: 'bottom', weight: 400, min: 26, lineHeight: 1.12, animate: false })
}

/** A section: a charcoal slide with the black-and-white picture across its top; a large round charcoal panel over the picture's lower edge, the title huge inside it, the subtitle at its foot, a pale-blue dot in its corner. */
function coverSection(c: Ctx, s: Cover) {
  ground(c)
  const bandH = Math.round(c.H * 0.44)
  if (c.photo) bw(c, c.photo, 0, 0, c.W, bandH)
  else hazeD(c, c.W * 0.7, c.H * 0.1, c.H * 0.6)
  const px = Math.round(c.M * 0.7), py = Math.round(c.H * 0.27), pw = c.W - 2 * px, ph = c.H - py - Math.round(c.M * 0.8)
  shape(c, DARK(c), px, py, pw, ph, { radius: RAD, stroke: lineD(c), strokeWidth: 2, animate: 'card' })
  dot(c, px + pw - 110, py + 40, 50, true)
  const pad = 78, tw = pw - 2 * pad - 90
  const sh = s.subtitle ? Math.min(220, need(c, 'body', s.subtitle, Math.round(tw * 0.62), 22) + 8) : 0
  const room = ph - 2 * pad - (sh ? sh + 40 : 0) + 20
  head(c, s.title, px + pad, py + pad - 20, tw, room, fitHead(c, s.title, tw, room, 240), { dark: true, min: 52 })
  if (s.subtitle) words(c, s.subtitle, px + pad, py + ph - pad - sh, Math.round(tw * 0.62), sh, 22, { dark: true, valign: 'bottom' })
}

/** The closing: the cover's haze and top row; the title giant at the lower left; the subtitle's parts as a short list at the lower right, each after a small charcoal dot; the slide's picture, black and white, in a ringed disc above the list. */
function coverClosing(c: Ctx, s: Cover) {
  haze(c, c.W * 0.74, c.H * 0.44, c.H * 0.72)
  haze(c, c.W * 0.04, c.H * 0.06, c.H * 0.26, 0.7)
  topRow(c)
  const parts = partsOf(s.subtitle)
  const lw = parts.length || c.photo ? Math.round(inner(c) * 0.3) : 0
  const tw = inner(c) - (lw ? lw + 70 : 0)
  const top = Math.round(c.H * 0.24), bot = c.H - Math.round(c.M * 0.72)
  const el = head(c, s.title, c.M - 6, top, tw, bot - top, fitHead(c, s.title, tw, bot - top, 380), { valign: 'bottom', lineHeight: 0.92, tracking: -4, min: 56 })
  const x = c.W - c.M - lw, d = 34
  const hs = parts.map((p) => Math.max(d, need(c, 'body', p, lw - d - 22, 20) + 4))
  const foot = bot - Math.round(el.fontSize * 0.1)
  let y = foot - sum(hs) - 26 * Math.max(0, parts.length - 1)
  if (c.photo) {
    // the disc sits between the top row and the list, as large as that room allows
    const dTop = Math.round(c.M * 0.5) + 82 + 50
    const pd = Math.min(Math.round(c.H * 0.42), 800, (parts.length ? y - 56 : foot) - dTop)
    if (pd >= 220) {
      const px = c.W - c.M - pd - 8
      shape(c, 'none', px - 12, dTop - 12, pd + 24, pd + 24, { shape: 'ellipse', stroke: INK(c), strokeWidth: 2, decorative: true })
      bw(c, c.photo, px, dTop, pd, pd, { radius: pd / 2 })
    }
  }
  parts.forEach((p, i) => {
    shape(c, INK(c), x, y + (hs[i]! - d) / 2, d, d, { shape: 'ellipse', decorative: true })
    words(c, p, x + d + 22, y, lw - d - 22, hs[i]!, 20, { valign: 'middle' })
    y += hs[i]! + 26
  })
}

function coverBhz(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ SLIDES ═══════════════════════════

/** The agenda: the title huge at the lower left over the haze; the items numbered in a tall column between two hairlines that run the height of the slide. */
function agendaGeo(c: Ctx, s: C<'agenda'>) {
  const l1 = Math.round(c.W * 0.5), l2 = c.W - Math.round(c.M * 0.66)
  const numW = 100, x = l1 + 100, w = l2 - 80 - x - numW
  const rowsAt = (f: number) => s.items.map((it) => Math.max(44, need(c, 'body', it.label, w, f)) + (it.detail ? 4 + need(c, 'caption', it.detail, w, 17) : 0))
  const room = c.H - 2 * Math.round(c.M * 0.8)
  const gap = 20
  const ok = (f: number) => sum(rowsAt(f)) + gap * (s.items.length - 1) <= room
  const size = pick([26, 24, 22, 20, 18], ok)
  return { l1, l2, numW, x, w, rows: rowsAt(size), room, size, ok: ok(18) }
}
function agendaBhz(c: Ctx, s: C<'agenda'>) {
  const g = agendaGeo(c, s)
  haze(c, c.W * 0.16, c.H * 0.7, c.H * 0.46)
  vline(c, g.l1, 0, c.H)
  vline(c, g.l2, 0, c.H)
  const tw = g.l1 - 70 - c.M, top = Math.round(c.H * 0.3), bot = c.H - Math.round(c.M * 0.8)
  head(c, s.title, c.M, top, tw, bot - top, fitHead(c, s.title, tw, bot - top, 170), { valign: 'bottom' })
  const n = s.items.length
  const slot = Math.min(g.room / n, Math.max(Math.max(...g.rows) + 56, 118))
  let y = Math.round((c.H - slot * n) / 2)
  s.items.forEach((it, i) => {
    const rh = g.rows[i]!
    const ry = y + (slot - rh) / 2
    label(c, n2(i), g.x, ry, g.numW - 10, 50, 28)
    const lh = Math.max(44, need(c, 'body', it.label, g.w, g.size))
    words(c, it.label, g.x + g.numW, ry, g.w, lh, g.size, { animate: true })
    if (it.detail) tx(c, 'caption', [para(it.detail)], g.x + g.numW, ry + lh + 4, g.w, rh - lh - 4, 17, { color: soft(c, 0.2), min: 20, animate: false })
    y += slot
  })
}
const agendaFits = (c: Ctx, s: C<'agenda'>) => wide(c) && agendaGeo(c, s).ok

/** The problem: a charcoal slide, the title huge in white; under it one outlined round panel cut into columns by hairlines, each column a pale-blue dot, its name in capitals and its words. */
function pillarsGeo(c: Ctx, s: C<'pillars'>) {
  const n = s.pillars.length
  const px = Math.round(c.M * 0.7), pw = c.W - 2 * px, pad = 52
  const cw = pw / n, tw = cw - 2 * pad, d = 44
  const hh = Math.max(...s.pillars.map((p) => Math.max(d, labelNeed(c, p.heading, tw - d - 24, 24, true))))
  const dAt = (f: number) => Math.max(...s.pillars.map((p) => need(c, 'body', p.detail, tw, f)))
  const top = Math.round(c.M * 0.8), foot = c.H - Math.round(c.M * 0.66)
  const phAt = (f: number) => 56 + hh + 40 + dAt(f) + 56
  const maxPh = foot - top - 150 - 50
  const size = pick([20, 18, 17, 16], (f) => phAt(f) <= maxPh)
  const ph = Math.min(maxPh, Math.max(phAt(size), Math.round(c.H * 0.4)))
  const titleW = s.intro ? Math.round(inner(c) * 0.58) : inner(c)
  const th = foot - ph - 50 - top
  return { n, px, pw, pad, cw, tw, d, hh, size, ph, titleW, th, top, foot, ok: phAt(16) <= maxPh }
}
function pillarsBhz(c: Ctx, s: C<'pillars'>) {
  const g = pillarsGeo(c, s)
  ground(c)
  hazeD(c, c.W * 0.82, c.H * 0.2, c.H * 0.6)
  head(c, s.title, c.M, g.top, g.titleW, g.th, fitHead(c, s.title, g.titleW, g.th, 170), { dark: true, valign: 'bottom' })
  if (s.intro) {
    const ix = c.M + g.titleW + 60, iw = c.W - c.M - ix
    words(c, s.intro, ix, g.top, iw, g.th - 8, 17, { dark: true, valign: 'bottom' })
  }
  const py = g.foot - g.ph
  panel(c, g.px, py, g.pw, g.ph, { dark: true, fill: DARK(c) })
  s.pillars.forEach((p, i) => {
    const x = g.px + i * g.cw + g.pad
    if (i > 0) vline(c, g.px + i * g.cw, py + 44, g.ph - 88, true)
    dot(c, x, py + 56 + (g.hh - g.d) / 2, g.d, true)
    label(c, p.heading, x + g.d + 24, py + 56, g.tw - g.d - 24, g.hh, 24, { dark: true, caps: true, valign: 'middle' })
    words(c, p.detail, x, py + 56 + g.hh + 40, g.tw, g.ph - 56 - g.hh - 40 - 40, g.size, { dark: true, animate: true })
  })
}
const pillarsFits = (c: Ctx, s: C<'pillars'>) => wide(c) && pillarsGeo(c, s).ok && (!s.intro || need(c, 'body', s.intro, c.W - c.M - (c.M + Math.round(inner(c) * 0.58) + 60), 17) <= pillarsGeo(c, s).th - 8)

/** The solution: the title huge at the lower left over the haze; the steps stacked in one tall outlined round panel on the right, each with its number in a pale-blue disc, its name and its words. */
function stepsGeo(c: Ctx, s: C<'process'>) {
  const n = s.steps.length
  const py = Math.round(c.M * 0.66), px = Math.round(c.W * 0.46), pw = c.W - py - px, ph = c.H - 2 * py
  const pad = 64, d = n <= 3 ? 150 : n === 4 ? 124 : 104
  const tx0 = px + pad + d + 48, tw = px + pw - pad - tx0
  const lhs = s.steps.map((st) => Math.max(40, labelNeed(c, st.label, tw, 30)))
  const rowsAt = (f: number) => s.steps.map((st, i) => Math.max(d, lhs[i]! + 8 + need(c, 'body', st.detail, tw, f)))
  const room = ph - 2 * 52
  const gap = 24
  const ok = (f: number) => sum(rowsAt(f)) + gap * (n - 1) <= room
  const size = pick([20, 18, 17, 16], ok)
  return { n, px, py, pw, ph, pad, d, tx0, tw, lhs, rows: rowsAt(size), room, size, ok: ok(16) }
}
function processBhz(c: Ctx, s: C<'process'>) {
  const g = stepsGeo(c, s)
  haze(c, c.W * 0.1, c.H * 0.78, c.H * 0.42)
  const tw = g.px - 70 - c.M, top = Math.round(c.H * 0.26), bot = c.H - Math.round(c.M * 0.8)
  head(c, s.title, c.M, top, tw, bot - top, fitHead(c, s.title, tw, bot - top, 150), { valign: 'bottom' })
  panel(c, g.px, g.py, g.pw, g.ph)
  const slot = g.room / g.n
  s.steps.forEach((st, i) => {
    const rh = g.rows[i]!
    const y = g.py + 52 + i * slot + (slot - rh) / 2
    const dy = y + (rh - g.d) / 2
    shape(c, PALE(c), g.px + g.pad, dy, g.d, g.d, { shape: 'ellipse', gradient: paleGrad(c), stroke: INK(c), strokeWidth: 2, animate: 'card' })
    tx(c, 'metric', [para(n2(i))], g.px + g.pad, dy, g.d, g.d, Math.round(g.d * 0.4), { color: onPale(c), align: 'center', valign: 'middle', min: 30, animate: false })
    const block = g.lhs[i]! + 8 + need(c, 'body', st.detail, g.tw, g.size)
    const ty = y + (rh - block) / 2
    label(c, st.label, g.tx0, ty, g.tw, g.lhs[i]!, 30)
    words(c, st.detail, g.tx0, ty + g.lhs[i]! + 8, g.tw, block - g.lhs[i]! - 8 + 6, g.size, { animate: true })
  })
}
const processFits = (c: Ctx, s: C<'process'>) => wide(c) && stepsGeo(c, s).ok

/** The edge: a black-and-white picture fills the right of the slide; the title huge at the top left; one grey round panel across the foot, over the picture's edge, its points in numbered columns between hairlines. */
function edgeGeo(c: Ctx, s: C<'split-image-text'>) {
  const n = Math.max(1, s.bullets.length)
  const phx = Math.round(c.W * 0.55)
  const px = Math.round(c.M * 0.7), pw = c.W - 2 * px, pad = 54
  const cw = pw / n, tw = cw - 2 * pad
  const dAt = (f: number) => Math.max(0, ...s.bullets.map((b) => need(c, 'body', b, tw, f)))
  const phAt = (f: number) => 48 + 56 + 18 + dAt(f) + 50
  const maxPh = Math.round(c.H * 0.54)
  const size = pick([22, 20, 18, 17, 16], (f) => phAt(f) <= maxPh)
  const ph = Math.min(maxPh, Math.max(phAt(size), Math.round(c.H * 0.3)))
  const foot = c.H - Math.round(c.M * 0.6)
  const top = Math.round(c.M * 0.75)
  const titleW = phx - 70 - c.M, th = foot - ph - 44 - top
  return { n, phx, px, pw, pad, cw, tw, size, ph, foot, top, titleW, th, ok: phAt(16) <= maxPh }
}
function splitBhz(c: Ctx, s: C<'split-image-text'>) {
  const g = edgeGeo(c, s)
  haze(c, c.W * 0.1, c.H * 0.9, c.H * 0.36)
  bw(c, { src: s.imageUrl, alt: s.imageAlt, prompt: s.imagePrompt, attribution: s.imageAttribution }, g.phx, 0, c.W - g.phx, c.H)
  head(c, s.title, c.M, g.top, g.titleW, g.th, fitHead(c, s.title, g.titleW, g.th, 150))
  const py = g.foot - g.ph
  panel(c, g.px, py, g.pw, g.ph, { fill: c.bodyBg })
  s.bullets.forEach((b, i) => {
    const x = g.px + i * g.cw + g.pad
    if (i > 0) vline(c, g.px + i * g.cw, py + 40, g.ph - 80)
    label(c, n2(i), x, py + 48, g.tw, 56, 32)
    words(c, b, x, py + 48 + 56 + 18, g.tw, g.ph - 48 - 56 - 18 - 36, g.size, { animate: true })
  })
}
const splitFits = (c: Ctx, s: C<'split-image-text'>) => wide(c) && edgeGeo(c, s).ok && edgeGeo(c, s).th >= 150

/** The figures: the title across the top; each figure in a round card with the number in a white pill, its name beside the pill and its note under the name. Four cards make two rows, the lower one stepped to the right; the first and last cards are pale blue. */
function cardsGeo(c: Ctx, s: C<'metrics'>) {
  const n = s.metrics.length
  const two = n === 4
  const cols = two ? 2 : n
  const x0 = Math.round(c.M * 0.66), shift = two ? 130 : 0, gap = 40
  const cw = (c.W - 2 * x0 - shift - gap * (cols - 1)) / cols
  const pad = 32, pillH = 88
  const pw = Math.max(...s.metrics.map((m) => Math.min(cw - 2 * pad, Math.max(140, Math.round([...m.value].length * 29 + 64)))))
  const side = pw <= cw * 0.34
  const tw = side ? cw - 2 * pad - pw - 30 : cw - 2 * pad
  const lh = Math.max(...s.metrics.map((m) => labelNeed(c, m.label, tw, 32)))
  const dAt = (f: number) => Math.max(0, ...s.metrics.map((m) => (m.detail ? need(c, 'body', m.detail, tw, f) : 0)))
  const needAt = (f: number) => (side ? pad + Math.max(pillH, lh) + (dAt(f) ? 12 + dAt(f) : 0) + pad : pad + pillH + 22 + lh + (dAt(f) ? 10 + dAt(f) : 0) + pad) + 8
  const top = Math.round(c.M * 0.7)
  const th = Math.min(280, headNeed(c, s.title, inner(c), 130) + 6)
  const y0 = top + th + 44, foot = c.H - Math.round(c.M * 0.6)
  const drop = two ? 0 : 44
  const room = two ? (foot - y0 - gap) / 2 : foot - y0 - drop
  const size = pick([22, 20, 18, 17, 16], (f) => needAt(f) <= room)
  const ch = two ? room : Math.min(room, Math.max(needAt(size), Math.round(room * 0.52)))
  return { n, two, cols, x0, shift, gap, cw, pad, pillH, pw, side, tw, lh, size, top, th, y0, foot, drop, ch, ok: needAt(16) <= room }
}
function metricsBhz(c: Ctx, s: C<'metrics'>) {
  const g = cardsGeo(c, s)
  haze(c, c.W * 0.94, c.H * 0.2, c.H * 0.5)
  head(c, s.title, c.M, g.top, inner(c), g.th, 130, { valign: 'bottom' })
  s.metrics.forEach((m, i) => {
    const row = g.two ? Math.floor(i / 2) : 0, col = g.two ? i % 2 : i
    const x = g.x0 + (row ? g.shift : 0) + col * (g.cw + g.gap)
    const y = g.two ? g.y0 + row * (g.ch + g.gap) : g.y0 + (i % 2 ? g.drop : 0) + (g.foot - g.y0 - g.drop - g.ch) / 2
    const blue = g.two ? i === 0 || i === 3 : i % 2 === 0
    if (blue) shape(c, PALE(c), x, y, g.cw, g.ch, { radius: Math.min(RAD, g.ch / 2), gradient: paleGrad(c), stroke: INK(c), strokeWidth: 2, animate: 'card' })
    else panel(c, x, y, g.cw, g.ch)
    const ink = blue ? onPale(c) : INK(c)
    const white = mix(c.bodyBg, '#FFFFFF', blue ? 1 : 0.7)
    shape(c, white, x + g.pad - 8, y + g.pad - 6, g.pw, g.pillH, { radius: g.pillH / 2, stroke: INK(c), strokeWidth: 2 })
    tx(c, 'metric', [para(m.value)], x + g.pad + 10, y + g.pad - 6, g.pw - 36, g.pillH, 48, { color: pickInk([white], [INK(c), pal(c).textPrimary, '#0B0F1A', '#FFFFFF']), align: 'center', valign: 'middle', min: 26 })
    const tx0 = g.side ? x + g.pad + g.pw + 22 : x + g.pad
    const ly = g.side ? y + g.pad - 6 : y + g.pad + g.pillH + 16
    const lh = g.side ? Math.max(g.pillH, g.lh) : g.lh
    label(c, m.label, tx0, ly, g.tw, lh, 32, { color: ink, valign: g.side ? 'middle' : 'top' })
    if (m.detail) words(c, m.detail, tx0, ly + lh + 10, g.tw, y + g.ch - g.pad - (ly + lh + 10) + 14, g.size, { color: ink })
  })
}
const metricsFits = (c: Ctx, s: C<'metrics'>) => wide(c) && cardsGeo(c, s).ok

/** the pills of a chart slide: the latest figure of each series, or for one series its first figure, its last and the change between them */
function chartFacts(s: C<'chart'>): string[] {
  if (s.series.length > 1) return s.series.slice(0, 3).flatMap((se) => { const v = se.values[se.values.length - 1]; return v === undefined ? [] : [`${se.name}: ${withUnit(fmt(v), s.unit)}`] })
  const st = seriesStats(s), k = (s.series[0]?.values.length ?? 1) - 1
  return [
    ...(st.first !== undefined ? [`${s.labels[0] ?? ''}: ${withUnit(fmt(st.first), s.unit)}`] : []),
    ...(st.last !== undefined && k > 0 ? [`${s.labels[k] ?? ''}: ${withUnit(fmt(st.last), s.unit)}`] : []),
    ...(st.change !== undefined && k > 0 ? [`${st.change >= 0 ? '+' : '−'}${fmt(Math.abs(st.change))}%`] : []),
  ]
}
/** the colours of a line or bar chart: charcoal, blue, pale blue, grey */
const seriesColors = (c: Ctx) => [INK(c), mix(pal(c).accent, INK(c), 0.28), mix(pal(c).accent, '#FFFFFF', 0.3), mix(INK(c), c.bodyBg, 0.5)]
/** the slices of a pie on charcoal: from almost white through the blues */
const sliceColors = (c: Ctx, n: number) => Array.from({ length: n }, (_, i) => { const t = n <= 1 ? 0 : i / (n - 1); return t < 0.5 ? mix(mix(c.bodyBg, '#FFFFFF', 0.4), PALE(c), t * 2) : mix(PALE(c), mix(pal(c).accent, '#10233F', 0.45), (t - 0.5) * 2) })

function tractionGeo(c: Ctx, s: C<'chart'>) {
  const lw = Math.round(inner(c) * 0.4)
  const py = Math.round(c.M * 0.66), px = c.M + lw + 70, pw = c.W - py - px, ph = c.H - 2 * py
  const top = Math.round(c.M * 0.8), foot = c.H - py
  const tk = need(c, 'body', s.takeaway, lw, 20) + 8
  const facts = chartFacts(s)
  const fh = facts.map((f) => Math.max(76, need(c, 'caption', f, lw - 80, 19) + 30))
  const pillsH = facts.length ? sum(fh) + 20 * (facts.length - 1) : 0
  const room = foot - top
  const minTitle = Math.min(headNeed(c, s.title, lw, 64) + 6, 300)
  const withPills = minTitle + 30 + tk + 40 + pillsH <= room
  const th = room - 30 - tk - (withPills ? 40 + pillsH : 0)
  return { lw, px, py, pw, ph, top, foot, tk, facts, fh, pillsH, withPills, th, ok: minTitle + 30 + tk <= room }
}
/** The traction: the title huge at the top left, the takeaway under it and the chart's own figures in pills at the foot (the middle one pale blue); the chart in a tall outlined round panel on the right. */
function chartBhz(c: Ctx, s: C<'chart'>) {
  if (s.chartType === 'pie' || s.chartType === 'doughnut') return fundsBhz(c, s)
  const g = tractionGeo(c, s)
  haze(c, c.W * 0.95, c.H * 0.35, c.H * 0.5)
  const f = fitHead(c, s.title, g.lw, Math.min(g.th, 420), 120)
  const th = Math.min(g.th, headNeed(c, s.title, g.lw, f) + 6)
  head(c, s.title, c.M, g.top, g.lw, th, f)
  words(c, s.takeaway, c.M, g.top + th + 30, g.lw, g.tk, 20, { animate: true })
  if (g.withPills) {
    let y = g.foot - g.pillsH
    const hi = g.facts.length >= 3 ? 1 : g.facts.length - 1
    g.facts.forEach((t, i) => {
      pill(c, c.M - 12, y, g.lw + 12, g.fh[i]!, i === hi)
      tx(c, 'caption', [para(t)], c.M + 28, y, g.lw - 68, g.fh[i]!, 19, { color: i === hi ? onPale(c) : INK(c), weight: 700, align: 'center', valign: 'middle', min: 20, animate: false })
      y += g.fh[i]! + 20
    })
  }
  panel(c, g.px, g.py, g.pw, g.ph)
  chartEl(c, s, g.px + 44, g.py + 44, g.pw - 88, g.ph - 88, { colors: seriesColors(c), legend: s.series.length > 1 ? 'bottom' : 'none' })
}
const LEG = { d: 34, gap: 18 }
function fundsGeo(c: Ctx, s: C<'chart'>) {
  const top = Math.round(c.M * 0.7), foot = c.H - Math.round(c.M * 0.66)
  const th = Math.min(270, headNeed(c, s.title, inner(c), 130) + 6)
  const y = top + th + 50
  const px = Math.round(c.W * 0.5) + 30, pw = c.W - Math.round(c.M * 0.66) - px
  const lw = px - 80 - c.M
  const tk = need(c, 'body', s.takeaway, lw, 20) + 8
  const v = s.series[0]?.values ?? []
  const lines = s.labels.map((l, i) => `${l}: ${v[i] === undefined ? '–' : withUnit(fmt(v[i]!), s.unit)}`)
  const hs = lines.map((t) => Math.max(LEG.d + 8, need(c, 'body', t, lw - LEG.d - 20, 20) + 4))
  const lh = sum(hs) + LEG.gap * (lines.length - 1)
  const room = foot - y
  return { top, foot, th, y, px, pw, lw, tk, lines, hs, lh, room, ok: tk + 40 + lh <= room && room >= 420 }
}
/** A pie or doughnut (the use of funds): a charcoal slide, the title huge and centred; the takeaway at the left and under it every slice with its figure after a dot of its colour; the chart in an outlined round panel at the right. */
function fundsBhz(c: Ctx, s: C<'chart'>) {
  const g = fundsGeo(c, s)
  ground(c)
  hazeD(c, c.W * 0.6, c.H * 0.12, c.H * 0.6)
  head(c, s.title, c.M, g.top, inner(c), g.th, 130, { dark: true, align: 'center', valign: 'bottom' })
  const colors = sliceColors(c, s.labels.length)
  let y = g.y + Math.max(0, Math.round((g.room - (g.tk + 40 + g.lh)) * 0.4))
  words(c, s.takeaway, c.M, y, g.lw, g.tk, 20, { dark: true, animate: true })
  y += g.tk + 40
  g.lines.forEach((t, i) => {
    shape(c, colors[i]!, c.M, y + (g.hs[i]! - LEG.d) / 2, LEG.d, LEG.d, { shape: 'ellipse', stroke: lineD(c), strokeWidth: 2, decorative: true })
    words(c, t, c.M + LEG.d + 20, y, g.lw - LEG.d - 20, g.hs[i]!, 20, { dark: true, valign: 'middle' })
    y += g.hs[i]! + LEG.gap
  })
  panel(c, g.px, g.y, g.pw, g.room, { dark: true, fill: DARK(c) })
  chartEl(c, s, g.px + 50, g.y + 40, g.pw - 100, g.room - 80, { colors, legend: 'none', dataLabels: false })
}
const chartFits = (c: Ctx, s: C<'chart'>) => wide(c) && (s.chartType === 'pie' || s.chartType === 'doughnut' ? fundsGeo(c, s).ok : tractionGeo(c, s).ok)

/** One number: a charcoal slide; the number huge in a great blue-grey disc at the right with what it counts under it, a small pale disc over its lower edge holding the first note; the title and the other notes at the left. */
function orbGeo(c: Ctx, s: C<'big-number'>) {
  const d = Math.round(c.H * 0.8), cx = Math.round(c.W * 0.755), cy = Math.round(c.H * 0.47)
  const ds = Math.round(d * 0.36), sx = cx - Math.round(d * 0.44) - ds / 2, sy = cy + Math.round(d * 0.31) - ds / 2
  const first = s.context[0]
  const inDisc = !!first && need(c, 'caption', first, ds * 0.74, 17) <= ds * 0.6
  const rest = inDisc ? s.context.slice(1) : s.context
  const lw = Math.min(760, sx - 50 - c.M)
  const top = Math.round(c.M * 0.8), foot = c.H - Math.round(c.M * 0.8)
  const ch = rest.length ? sum(rest.map((t) => need(c, 'body', t, lw, 20) + 4)) + 16 * (rest.length - 1) : 0
  const th = s.title ? foot - top - (ch ? ch + 50 : 0) : 0
  return { d, cx, cy, ds, sx, sy, first, inDisc, rest, lw, top, foot, ch, th, ok: ch <= foot - top - (s.title ? 200 : 0) }
}
function bigNumberBhz(c: Ctx, s: C<'big-number'>) {
  const g = orbGeo(c, s)
  ground(c)
  hazeD(c, c.W * 0.3, c.H * 0.85, c.H * 0.5)
  const o1 = mix(PALE(c), DARK(c), 0.52), o2 = mix(PALE(c), DARK(c), 0.7)
  shape(c, o1, g.cx - g.d / 2, g.cy - g.d / 2, g.d, g.d, { shape: 'ellipse', gradient: { from: o1, to: o2, angle: 135 }, stroke: lineD(c), strokeWidth: 2, animate: 'card' })
  const onOrb = pickInk([o1, o2], ['#FFFFFF', onD(c), INK(c), '#0B0F1A'], 3)
  tx(c, 'metric', [para(s.value)], g.cx - g.d * 0.43, g.cy - g.d * 0.3, g.d * 0.86, g.d * 0.36, 230, { color: onOrb, align: 'center', valign: 'bottom', min: 70, lineHeight: 0.95, weight: 800 })
  tx(c, 'body', [para(s.label)], g.cx - g.d * 0.3, g.cy + g.d * 0.1, g.d * 0.6, g.d * 0.24, 22, { color: pickInk([o1, o2], ['#FFFFFF', onD(c), INK(c), '#0B0F1A']), weight: 700, align: 'center', min: 22, animate: false })
  const p1 = PALE2(c), p2 = mix(PALE2(c), '#FFFFFF', 0.6)
  const ds = g.inDisc ? g.ds : Math.round(g.ds * 0.6)
  shape(c, p1, g.sx + (g.ds - ds) / 2, g.sy + (g.ds - ds) / 2, ds, ds, { shape: 'ellipse', gradient: { from: p1, to: p2, angle: 135 }, stroke: lineD(c), strokeWidth: 2, ...(g.inDisc ? { animate: 'card' as const } : { decorative: true }) })
  if (g.inDisc) tx(c, 'caption', [para(g.first!)], g.sx + g.ds * 0.13, g.sy + g.ds * 0.18, g.ds * 0.74, g.ds * 0.64, 17, { color: pickInk([p1, p2], [INK(c), pal(c).textPrimary, '#0B0F1A', '#FFFFFF']), weight: 700, align: 'center', valign: 'middle', min: 20, animate: false })
  if (s.title) head(c, s.title, c.M, g.top, g.lw, g.th, fitHead(c, s.title, g.lw, Math.min(g.th, 520), 130), { dark: true })
  if (g.rest.length) {
    let y = g.foot - g.ch
    g.rest.forEach((t) => {
      const h = need(c, 'body', t, g.lw, 20) + 4
      words(c, t, c.M, y, g.lw, h, 20, { dark: true, animate: true })
      y += h + 16
    })
  }
}
const bigNumberFits = (c: Ctx, s: C<'big-number'>) => wide(c) && orbGeo(c, s).ok

/** The competition: a charcoal slide, the title in white across the top; one outlined round panel cut in two by a hairline, each half a huge white name over a rule and its points. */
function versusGeo(c: Ctx, s: C<'comparison'>) {
  const top = Math.round(c.M * 0.62), foot = c.H - Math.round(c.M * 0.62)
  const th = Math.min(150, headNeed(c, s.title, inner(c), 60) + 6)
  const px = Math.round(c.M * 0.7), pw = c.W - 2 * px, py = top + th + 34, ph = foot - py
  const pad = 70, w = pw / 2 - 2 * pad
  const hf = pick([84, 72, 60, 52], (f) => [s.left, s.right].every((sd) => headNeed(c, sd.heading, w, f) <= 240 && fitHead(c, sd.heading, w, 4000, f, f - 1) === f))
  const hh = Math.max(...[s.left, s.right].map((sd) => Math.min(250, headNeed(c, sd.heading, w, hf) + 6)))
  const room = ph - 56 - hh - 30 - 40 - 50
  const ok = (f: number) => [s.left, s.right].every((sd) => need(c, 'body', sd.bullets, w, f, 'bullet') <= room)
  const size = pick([26, 24, 22, 20, 18, 17, 16, 15, 14], ok)
  return { top, foot, th, px, pw, py, ph, pad, w, hf, hh, room, size, ok: ok(14) }
}
function comparisonBhz(c: Ctx, s: C<'comparison'>) {
  const g = versusGeo(c, s)
  ground(c)
  hazeD(c, c.W * 0.75, c.H * 0.05, c.H * 0.55)
  head(c, s.title, c.M, g.top, inner(c), g.th, 60, { dark: true, valign: 'bottom' })
  panel(c, g.px, g.py, g.pw, g.ph, { dark: true, fill: DARK(c) })
  vline(c, c.W / 2 - 1, g.py + 44, g.ph - 88, true)
  ;[s.left, s.right].forEach((sd, i) => {
    const x = g.px + i * (g.pw / 2) + g.pad
    head(c, sd.heading, x, g.py + 56, g.w, g.hh, g.hf, { dark: true, valign: 'bottom', min: 40 })
    hline(c, x - 20, g.py + 56 + g.hh + 30, g.w + 40, true)
    words(c, sd.bullets, x, g.py + 56 + g.hh + 30 + 40, g.w, g.room + 20, g.size, { dark: true, list: 'bullet', animate: true })
  })
}
const comparisonFits = (c: Ctx, s: C<'comparison'>) => wide(c) && versusGeo(c, s).ok

/** a table with its own text size and column shares: the largest size (up to `max`) at which its rows, wrapped at their column share, fit the room */
function tableFit(c: Ctx, s: C<'table'>, room: number, width: number, max = 40) {
  // this design's own column proportions; the size, the widths that hold every word and the real height come from the shared measure (layout/table-fit.ts)
  const shares = s.header.map((_, i) => Math.pow(Math.min(40, Math.max(7, ...[s.header, ...s.rows].map((r) => (r[i] ?? '').length))), 0.85))
  const t = fitTable(c, s.header, s.rows, width, room, { max: max, min: 24, weights: shares })
  return { h: t.h, fontSize: t.f, columnWidths: t.shares }
}
/** The numbers: the title huge at the top left; the table in one outlined round panel, its header row pale blue, charcoal words between thin rules, the largest figure of each column on a paler blue. */
function tableBhz(c: Ctx, s: C<'table'>) {
  haze(c, c.W * 0.92, c.H * 0.12, c.H * 0.42)
  const top = Math.round(c.M * 0.7), foot = c.H - Math.round(c.M * 0.6)
  const tw = Math.round(inner(c) * 0.86)
  const th = Math.min(250, headNeed(c, s.title, tw, 110) + 6)
  head(c, s.title, c.M, top, tw, th, 110, { valign: 'bottom' })
  const px = Math.round(c.M * 0.66), pw = c.W - 2 * px, y = top + th + 40
  const padX = 40, padY = 36
  const f = tableFit(c, s, foot - y - 2 * padY, pw - 2 * padX, 44)
  const ph = f.h + 2 * padY
  const py = y + Math.round((foot - y - ph) * 0.4)
  panel(c, px, py, pw, ph, { r: 56 })
  const headFill = mix(PALE(c), c.bodyBg, 0.25)
  c.els.push({
    type: 'table', id: c.id(), x: px + padX, y: py + padY, width: pw - 2 * padX, height: f.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows,
    fontSize: f.fontSize, columnWidths: f.columnWidths, headerFill: headFill, headerColor: pickInk([headFill], [INK(c), pal(c).textPrimary, '#0B0F1A', '#FFFFFF']), rowFill: 'none', altRowFill: 'none', textColor: INK(c), borderColor: soft(c, 0.72),
    highlights: maxCells(s, mix(PALE(c), c.bodyBg, 0.62)), animation: { type: 'fade-up', delay: 150, duration: 600 },
  } as never)
}

/** The milestones: a charcoal slide, the title huge in white; a row of pale-blue pills strung on a dashed line that runs off the slide, each pill a date; under them one outlined round panel cut into columns by hairlines with what happened. */
function datesGeo(c: Ctx, s: C<'timeline'>) {
  const n = s.steps.length
  const x0 = Math.round(c.M * 0.7), cw = (c.W - 2 * x0) / n
  const top = Math.round(c.M * 0.7), foot = c.H - Math.round(c.M * 0.62)
  const th = Math.min(270, headNeed(c, s.title, inner(c), 130) + 6)
  const pw = Math.min(cw - 40, 400)
  const big = s.steps.every((st) => [...st.label].length <= Math.floor(pw / 34))
  const lf = big ? 38 : 22
  const lh = Math.max(...s.steps.map((st) => labelNeed(c, st.label, pw - 44, lf)))
  const pillH = Math.max(88, lh + 26)
  const pad = 40, tw = cw - 2 * pad
  const dAt = (f: number) => Math.max(...s.steps.map((st) => need(c, 'body', st.detail, tw, f)))
  const pillY = top + th + 50
  const py = pillY + pillH + 34
  const room = foot - py - 2 * 46
  const size = pick([24, 22, 20, 18, 17, 16], (f) => dAt(f) <= room)
  return { n, x0, cw, top, foot, th, pw, lf, lh, pillH, pad, tw, pillY, py, room, size, d: dAt(size), ok: dAt(16) <= room && lh <= 110 }
}
function timelineBhz(c: Ctx, s: C<'timeline'>) {
  const g = datesGeo(c, s)
  ground(c)
  hazeD(c, c.W * 0.7, c.H * 0.15, c.H * 0.6)
  head(c, s.title, c.M, g.top, inner(c), g.th, 130, { dark: true, valign: 'bottom' })
  const dash = shape(c, lineD(c), g.x0 + 20, g.pillY + g.pillH / 2 - 2, c.W - g.x0 - 20, 4, { shape: 'line', decorative: true })
  ;(dash as { strokeDash?: string }).strokeDash = 'dash'
  const ph = g.foot - g.py
  panel(c, g.x0, g.py, c.W - 2 * g.x0, ph, { dark: true, fill: DARK(c) })
  s.steps.forEach((st, i) => {
    const x = g.x0 + i * g.cw
    shape(c, PALE(c), x + 6, g.pillY, g.pw, g.pillH, { radius: g.pillH / 2, gradient: paleGrad(c), stroke: PALE2(c), strokeWidth: 2, animate: 'card' })
    label(c, st.label, x + 6 + 22, g.pillY, g.pw - 44, g.pillH, g.lf, { color: onPale(c), align: 'center', valign: 'middle' })
    if (i > 0) vline(c, x, g.py + 40, ph - 80, true)
    words(c, st.detail, x + g.pad, g.py + 46, g.tw, ph - 2 * 46 + 12, g.size, { dark: true, animate: true })
  })
}
const timelineFits = (c: Ctx, s: C<'timeline'>) => wide(c) && datesGeo(c, s).ok

/** The team: the title huge at the left over the haze; each person in an outlined round card on the right, their initials in a pale-blue round tile, their name in capitals, their role and a line about them. */
function teamGeo(c: Ctx, s: C<'team'>) {
  const n = s.people.length
  const cols = n <= 4 ? 2 : 3, rows = Math.ceil(n / cols)
  const gx = Math.round(c.W * (cols === 2 ? 0.47 : 0.4)), gy = Math.round(c.M * 0.5)
  const gap = 34
  const gw = c.W - Math.round(c.M * 0.66) - gx, gh = c.H - 2 * gy
  const cw = (gw - gap * (cols - 1)) / cols, ch = Math.min((gh - gap * (rows - 1)) / rows, Math.round(cw * 1.3))
  const y0 = gy + Math.round((gh - rows * ch - gap * (rows - 1)) / 2)
  const pad = 22, tw = cw - 2 * pad - 12
  const parts = s.people.map((p) => {
    const nh = labelNeed(c, p.name, tw * 0.94, 24, true)
    const rh = need(c, 'caption', p.role, tw, 20)
    const bh = p.bio ? need(c, 'body', p.bio, tw, 15) : 0
    return { nh, rh, bh, total: nh + 4 + rh + (bh ? 8 + bh : 0) }
  })
  const textH = Math.max(...parts.map((p) => p.total))
  const tile = ch - pad - 20 - textH - 26
  return { n, cols, rows, gx, gy, y0, gap, cw, ch, pad, tw, parts, textH, tile, ok: tile >= 110 }
}
function teamBhz(c: Ctx, s: C<'team'>) {
  const g = teamGeo(c, s)
  haze(c, c.W * 0.14, c.H * 0.62, c.H * 0.46)
  const tw = g.gx - 70 - c.M, top = Math.round(c.M * 0.9), bot = c.H - Math.round(c.M * 0.9)
  head(c, s.title, c.M, top, tw, bot - top, fitHead(c, s.title, tw, bot - top, 150), { valign: 'middle' })
  s.people.forEach((p, i) => {
    const col = i % g.cols, row = Math.floor(i / g.cols)
    const x = g.gx + col * (g.cw + g.gap), y = g.y0 + row * (g.ch + g.gap)
    panel(c, x, y, g.cw, g.ch)
    const tile = Math.min(g.tile, Math.round(g.ch * 0.56))
    const spare = g.tile - tile
    shape(c, PALE(c), x + g.pad, y + g.pad, g.cw - 2 * g.pad, tile, { radius: Math.min(RAD - g.pad, tile / 2), gradient: paleGrad(c), stroke: INK(c), strokeWidth: 2 })
    tx(c, 'metric', [para(initialsOf(p.name))], x + g.pad, y + g.pad, g.cw - 2 * g.pad, tile, Math.min(120, Math.round(tile * 0.5)), { color: onPale(c), align: 'center', valign: 'middle', min: 40, animate: false })
    const part = g.parts[i]!
    let ty = y + g.pad + tile + 20 + Math.round(spare / 2) + Math.round((g.textH - part.total) / 2)
    const lx = x + g.pad + 6
    label(c, p.name, lx, ty, g.tw, part.nh, 24, { caps: true, align: 'center' })
    ty += part.nh + 4
    tx(c, 'caption', [para(p.role)], lx, ty, g.tw, part.rh + 4, 20, { color: INK(c), align: 'center', min: 20, animate: false })
    ty += part.rh + 8
    if (p.bio) words(c, p.bio, lx, ty, g.tw, part.bh + 6, 15, { align: 'center' })
  })
}
const teamFits = (c: Ctx, s: C<'team'>) => wide(c) && teamGeo(c, s).ok

export const SET: R5Set = {
  variants: {
    agenda: { 'bhz-agenda': { draw: agendaBhz, fits: agendaFits } },
    pillars: { 'bhz-problem': { draw: pillarsBhz, fits: pillarsFits } },
    process: { 'bhz-steps': { draw: processBhz, fits: processFits } },
    'split-image-text': { 'bhz-edge': { draw: splitBhz, fits: splitFits } },
    metrics: { 'bhz-cards': { draw: metricsBhz, fits: metricsFits } },
    chart: { 'bhz-traction': { draw: chartBhz, fits: chartFits } },
    'big-number': { 'bhz-orb': { draw: bigNumberBhz, own: true, fits: bigNumberFits } },
    comparison: { 'bhz-versus': { draw: comparisonBhz, fits: comparisonFits } },
    table: { 'bhz-ledger': { draw: tableBhz, fits: wide } },
    timeline: { 'bhz-dates': { draw: timelineBhz, fits: timelineFits } },
    team: { 'bhz-team': { draw: teamBhz, fits: teamFits } },
  },
  covers: { 'bhz-cover': { draw: coverBhz, fits: wide } },
}
