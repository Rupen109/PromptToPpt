import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { chartEl, contrastRatio, inner, mix, n2, pal, para, shape, strong, text, textNeed, type Cover, type Ctx, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 7, Education (docs/TEMPLATE_REDESIGN_PLAN.md "Round 7"): the compositions of one template, none shared with any other.
 *  · VIVA (light)  viv-*  a thesis defence in white, near-black and one red: bold, quiet titles, small body words, pale grey-blue cards with square corners,
 *    thin red numerals, hairlines and thin outlined boxes joined by lines; photographs in black and white.
 *  · the one ornament is a soft glow of red, coral and lilac that fades into the white: a ribbon on the cover and the closing, a whole field behind the section
 *    title and the picture slide's white card, a panel behind the statement, and a faint corner on a few inner slides.
 *    (A glow is a stack of see-through ellipses, each a radial gradient from the colour to the ground, so it has no edge.)
 * Colours come from the design (its primary is the red, its accent the coral, its secondary the pink), so every composition also reads in any other template.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
type Align = 'left' | 'center' | 'right'
const wide = (c: Ctx) => c.W >= c.H * 1.6

// ── the red, the ink, the pale card, the glow ────────────────────────────────

/** the red of numerals, labels and arrows (the design's primary where it reads on the slide) */
const RED = (c: Ctx) => strong(c)
const INK = (c: Ctx) => pal(c).textPrimary
/** the pale grey-blue of the cards */
const PALE = (c: Ctx) => mix(c.bodyBg, '#64748B', 0.09)
/** hairlines and the thin outlines of boxes */
const HAIR = (c: Ctx) => mix(c.bodyBg, '#64748B', 0.3)
const LINE = (c: Ctx) => mix(c.bodyBg, INK(c), 0.72)
/** the glow's three colours */
const CORAL = (c: Ctx) => mix(pal(c).primary, pal(c).accent, 0.6)
const LILAC = (c: Ctx) => mix(pal(c).secondary, '#DDA6F0', 0.6)

const paras = (t: string | string[], list?: 'bullet') => (Array.isArray(t) ? t : [t]).map((x) => para(x, list))
const pick = (sizes: number[], ok: (f: number) => boolean) => sizes.find(ok) ?? sizes[sizes.length - 1]!
const BODY = [24, 22, 20, 18, 16]
const SMALL = BODY[BODY.length - 1]!

/**
 * A soft ribbon of colour across the slide, with no edge: long thin bars side by side, each a gradient from one colour to the next, the outermost ending in the ground.
 * `keys` are the colours across the ribbon (position 0 to 1, colour); between them the colour eases, so no crease shows. Nothing is see-through, so two ribbons
 * must not cross; make it long enough for both ends to leave the slide.
 */
function ribbon(c: Ctx, cx: number, cy: number, len: number, width: number, deg: number, keys: [number, string][], bars = 14) {
  const rad = (deg * Math.PI) / 180, nx = -Math.sin(rad), ny = Math.cos(rad)
  const at = (p: number) => {
    const j = Math.max(1, keys.findIndex(([q]) => q >= p))
    const [p0, c0] = keys[j - 1]!, [p1, c1] = keys[j] ?? keys[keys.length - 1]!
    const t = p1 > p0 ? Math.min(1, Math.max(0, (p - p0) / (p1 - p0))) : 1
    return mix(c0, c1, (1 - Math.cos(Math.PI * t)) / 2)
  }
  const w = width / bars
  for (let i = 0; i < bars; i++) {
    const mid = -width / 2 + (i + 0.5) * w
    // (a little taller than its share, so no hairline of the ground shows between two bars)
    shape(c, at(i / bars), Math.round(cx + nx * mid - len / 2), Math.round(cy + ny * mid - w / 2) - 1, Math.round(len), Math.round(w) + 3, { rotation: deg, decorative: true, gradient: { from: at(i / bars), to: at((i + 1) / bars), angle: 180 } })
  }
}
/** a colour of the glow at a strength: 0 = the ground, 1 = the colour itself */
const G = (c: Ctx, hue: string, s: number) => mix(c.bodyBg, hue, s)
const ORANGE = (c: Ctx) => mix(pal(c).accent, '#FFB36B', 0.4)
/** a faint glow across one corner of an inner slide */
function corner(c: Ctx, where: 'tl' | 'tr' | 'bl' | 'br', hue: string, core: string) {
  const right = where === 'tr' || where === 'br', low = where === 'bl' || where === 'br'
  ribbon(c, right ? c.W : 0, low ? c.H : 0, c.W * 1.2, c.H * 0.8, right === low ? -40 : 40, [[0, c.bodyBg], [0.3, G(c, hue, 0.3)], [0.5, G(c, core, 0.5)], [0.7, G(c, hue, 0.3)], [1, c.bodyBg]], 10)
}
/** the whole slide as a field of the glow's colours (the section, the picture slide's frame): three gradients over each other, each across the whole slide */
function field(c: Ctx, flip = false) {
  const a = mix(c.bodyBg, CORAL(c), 0.74), b = mix(c.bodyBg, LILAC(c), 0.55), o = mix(c.bodyBg, mix(pal(c).accent, '#FFB36B', 0.45), 0.7)
  shape(c, a, 0, 0, c.W, c.H, { decorative: true, gradient: { from: a, to: b, angle: flip ? 70 : 125 } })
  shape(c, o, 0, 0, c.W, c.H, { decorative: true, opacity: 0.5, gradient: { from: o, to: b, angle: flip ? 330 : 215 } })
  shape(c, c.bodyBg, 0, 0, c.W, c.H, { decorative: true, opacity: 0.32, gradient: { from: c.bodyBg, to: a, angle: flip ? 150 : 20 } })
}
/** the bold title */
function title(c: Ctx, t: string, x: number, y: number, w: number, h: number, size = 72, o: { valign?: 'top' | 'middle' | 'bottom'; align?: Align; min?: number } = {}) {
  return text(c, 'title', [para(t)], x, y, w, h, size, { color: INK(c), min: o.min ?? 40, valign: o.valign ?? 'top', align: o.align ?? 'left', uppercase: false })
}
const titleNeed = (c: Ctx, t: string, w: number, size = 72) => textNeed(c, 'title', [para(t)], w, size) + 8
/** a bold sub-heading (ink; red where it names a step) */
function sub(c: Ctx, t: string, x: number, y: number, w: number, h: number, size = 30, o: { color?: string; align?: Align; valign?: 'top' | 'middle' | 'bottom' } = {}) {
  return text(c, 'heading', [para(t)], x, y, w, h, size, { color: o.color ?? INK(c), min: 22, align: o.align ?? 'left', valign: o.valign ?? 'top', uppercase: false, tracking: 0, animate: false })
}
const subNeed = (c: Ctx, t: string, w: number, size = 30) => textNeed(c, 'heading', [para(t)], w * 0.95, size) + 6
function body(c: Ctx, t: string | string[], x: number, y: number, w: number, h: number, size: number, o: { list?: 'bullet'; align?: Align; valign?: 'top' | 'middle' | 'bottom'; color?: string } = {}) {
  return text(c, 'body', paras(t, o.list), x, y, w, h, size, { color: o.color ?? INK(c), min: 20, align: o.align ?? 'left', valign: o.valign ?? 'top', ...(o.list ? { byParagraph: true } : {}) })
}
const bodyNeed = (c: Ctx, t: string | string[], w: number, size: number, list?: 'bullet') => textNeed(c, 'body', paras(t, list), w, size) + 6
/** a thin red numeral ("01") */
function numeral(c: Ctx, t: string, x: number, y: number, w: number, h: number, size: number, o: { weight?: number; align?: Align; valign?: 'top' | 'middle' | 'bottom' } = {}) {
  return text(c, 'metric', [para(t)], x, y, w, h, size, { color: RED(c), weight: o.weight ?? 300, align: o.align ?? 'left', valign: o.valign ?? 'middle', min: Math.min(size, 28), lineHeight: 1, animate: false })
}
const card = (c: Ctx, x: number, y: number, w: number, h: number) => shape(c, PALE(c), x, y, w, h, { animate: 'card' })
const outline = (c: Ctx, x: number, y: number, w: number, h: number, r = 18) => shape(c, 'none', x, y, w, h, { stroke: LINE(c), strokeWidth: 2, radius: r, animate: 'card' })
const rule = (c: Ctx, x: number, y: number, w: number, h = 2, color = HAIR(c)) => shape(c, color, x, y, w, h, { decorative: true })
/** a small red arrow pointing right, centred on (x, y) */
function arrow(c: Ctx, x: number, y: number, len = 34) {
  shape(c, RED(c), x - len / 2, y - 2, len - 8, 4, { decorative: true })
  shape(c, RED(c), x + len / 2 - 16, y - 9, 18, 16, { shape: 'triangle', rotation: 90, decorative: true })
}

const topY = (c: Ctx) => Math.round(c.M * 0.85)
const headW = (c: Ctx) => Math.round(c.W * 0.7)
const headH = (c: Ctx, t: string, w: number, max = 170) => Math.min(max, titleNeed(c, t, w))
/** the head of an inner slide: the bold title at the top left; returns where it ends */
function head(c: Ctx, t: string, o: { x?: number; w?: number; align?: Align } = {}) {
  const x = o.x ?? c.M, w = o.w ?? headW(c)
  const h = headH(c, t, w)
  title(c, t, x, topY(c), w, h, 72, { ...(o.align ? { align: o.align } : {}) })
  return topY(c) + h
}

const partsOf = (s: string | undefined) => (s ?? '').split(/\s+[·|•]\s+/).map((t) => t.trim()).filter(Boolean)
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

// ═══════════════════════════ COVERS ═══════════════════════════

/** the cover's big bold title: two balanced lines when it is short, never larger than its longest word allows */
function big(c: Ctx, t: string, x: number, y: number, w: number, h: number, max: number, o: { valign?: 'top' | 'middle' | 'bottom'; align?: Align; weight?: number } = {}) {
  const s = t.trim()
  const words = s.split(/\s+/)
  const two = words.length >= 2 && words.length <= 4 && s.length <= 28 ? twoLines(s) : undefined
  const longest = Math.max(5, ...(two ?? words).map((x) => [...x].length))
  const size = Math.max(60, Math.min(max, Math.floor(w / (0.62 * longest))))
  const el = text(c, 'title', two ? [para(two[0]), para(two[1])] : [para(s)], x, y, w, h, size, { color: INK(c), lineHeight: 1.08, min: 52, valign: o.valign ?? 'bottom', align: o.align ?? 'left', uppercase: false, ...(o.weight ? { weight: o.weight } : {}) })
  el.paraGap = 0
  return el
}
/** the organisation at the top left, after a small red mark */
function organisation(c: Ctx, name: string) {
  const w = Math.round(c.W * 0.4)
  shape(c, 'none', c.M, c.M - 6, 44, 44, { shape: 'ellipse', stroke: RED(c), strokeWidth: 7, decorative: true })
  shape(c, RED(c), c.M + 15, c.M + 9, 14, 14, { shape: 'ellipse', decorative: true })
  text(c, 'heading', [para(name)], c.M + 62, c.M - 12, w, 56, 24, { color: INK(c), min: 20, valign: 'middle', uppercase: false, tracking: 0, animate: false })
}
/** the small lines at the foot (who wrote it, the degree, the date): the first in bold; returns the block's height */
function foot(c: Ctx, lines: string[]) {
  if (!lines.length) return 0
  const w = Math.round(c.W * 0.5)
  const p: Para = lines.map((t, i) => ({ runs: [{ text: t, ...(i === 0 && lines.length > 1 ? { bold: true } : {}) }] }))
  const h = Math.min(Math.round(c.H * 0.2), textNeed(c, 'caption', p, w * 0.95, 20) + 8)
  text(c, 'caption', p, c.M, c.H - c.M - h + 10, w, h, 20, { color: INK(c), min: 20, valign: 'bottom', animate: 'body' })
  return h
}

/** The cover: white, a ribbon of glow down the right side, the organisation at the top left, the title big and bold at the lower left, who wrote it at the foot. */
function coverTitle(c: Ctx, s: Cover) {
  ribbon(c, c.W * 0.78, c.H * 0.5, c.W * 1.6, c.W * 0.7, 58, [[0, c.bodyBg], [0.3, G(c, RED(c), 0.32)], [0.47, G(c, CORAL(c), 0.74)], [0.6, G(c, LILAC(c), 0.62)], [0.78, G(c, CORAL(c), 0.42)], [1, c.bodyBg]], 16)
  const parts = partsOf(s.subtitle)
  const many = parts.length >= 2
  if (many) organisation(c, parts[0]!)
  const fh = foot(c, many ? parts.slice(1) : parts)
  const tb = c.H - c.M - (fh ? fh + 50 : 0)
  big(c, s.title, c.M, Math.round(c.H * 0.2), Math.round(c.W * 0.5), tb - Math.round(c.H * 0.2), 150)
}

/** The section: the whole slide a field of glow, two pale see-through circles overlapping in the middle, the part's name large and lighter across them, what it covers under it. */
function coverSection(c: Ctx, s: Cover) {
  field(c)
  const d = Math.round(c.H * 0.74), cy = Math.round(c.H / 2)
  for (const fx of [0.36, 0.64]) shape(c, c.bodyBg, Math.round(c.W * fx - d / 2), cy - d / 2, d, d, { shape: 'ellipse', opacity: 0.4, decorative: true })
  const w = Math.round(c.W * 0.56), x = Math.round((c.W - w) / 2)
  const subH = s.subtitle ? Math.min(Math.round(c.H * 0.2), bodyNeed(c, s.subtitle, w * 0.8, 20)) : 0
  const size = pick([92, 80, 68, 56], (f) => textNeed(c, 'title', [para(s.title)], w, f) <= c.H * 0.5 - subH)
  const th = Math.min(Math.round(c.H * 0.56) - subH, textNeed(c, 'title', [para(s.title)], w, size) + 12)
  const y = Math.round((c.H - th - (subH ? subH + 28 : 0)) / 2)
  text(c, 'title', [para(s.title)], x, y, w, th, size, { color: INK(c), weight: 500, align: 'center', valign: 'middle', min: 44, uppercase: false })
  if (s.subtitle) body(c, s.subtitle, Math.round(x + w * 0.1), y + th + 28, Math.round(w * 0.8), subH, 20, { align: 'center' })
}

/** The closing: the cover again, the glow now lilac and coral at the top right, the words big at the lower left, the contact at the foot. */
function coverClosing(c: Ctx, s: Cover) {
  ribbon(c, c.W * 0.76, c.H * 0.36, c.W * 1.6, c.W * 0.56, 34, [[0, c.bodyBg], [0.25, G(c, ORANGE(c), 0.5)], [0.42, G(c, CORAL(c), 0.78)], [0.6, G(c, LILAC(c), 0.8)], [0.8, G(c, LILAC(c), 0.32)], [1, c.bodyBg]], 16)
  const parts = partsOf(s.subtitle)
  if (parts.length >= 3) organisation(c, parts[0]!)
  const fh = foot(c, parts.length >= 3 ? parts.slice(1) : parts)
  const tb = c.H - c.M - (fh ? fh + 60 : 0)
  big(c, s.title, c.M, Math.round(c.H * 0.3), Math.round(c.W * 0.56), tb - Math.round(c.H * 0.3), 160)
}

function coverViv(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The overview: the title alone at the middle left; at the right the parts as rows, each a thin red numeral, its name in bold and a hairline under it. Six or more: two columns. */
function overviewGeo(c: Ctx, s: C<'agenda'>) {
  const n = s.items.length
  const cols = n > 5 ? 2 : 1
  const per = Math.ceil(n / cols)
  const x0 = Math.round(c.W * (cols === 2 ? 0.4 : 0.6))
  const gap = 70
  const cw = (c.W - c.M - x0 - gap * (cols - 1)) / cols
  const numW = per > 4 ? 124 : 150, numS = per > 4 ? 64 : 80
  const tw = cw - numW
  const y0 = c.M, room = c.bottom - y0
  const rowNeed = (it: C<'agenda'>['items'][number], f: number) => subNeed(c, it.label, tw, 30) + (it.detail ? 4 + bodyNeed(c, it.detail, tw, f) : 0)
  const rowH = (f: number) => Math.max(numS + 16, ...s.items.map((it) => rowNeed(it, f))) + 44
  const fitsAt = (f: number) => rowH(f) * per <= room
  const lw = x0 - 90 - c.M
  return { n, cols, per, x0, gap, cw, numW, numS, tw, y0, room, rowNeed, rowH, lw, size: pick(BODY, fitsAt), ok: fitsAt(SMALL) && titleNeed(c, s.title, lw, 44) <= room }
}
function agendaViv(c: Ctx, s: C<'agenda'>) {
  const g = overviewGeo(c, s)
  title(c, s.title, c.M, g.y0, g.lw, g.room, 88, { valign: 'middle' })
  const rh = Math.min(g.rowH(g.size), Math.round(g.room / g.per))
  const top = g.y0 + Math.round((g.room - rh * g.per) / 2)
  s.items.forEach((it, i) => {
    const col = Math.floor(i / g.per), r = i % g.per
    const x = g.x0 + col * (g.cw + g.gap), y = top + r * rh
    numeral(c, n2(i), x, y, g.numW, rh - 28, g.numS)
    const need = g.rowNeed(it, g.size)
    const ty = y + Math.round((rh - 28 - need) / 2)
    const lh = subNeed(c, it.label, g.tw, 30)
    sub(c, it.label, x + g.numW, ty, g.tw, lh, 30)
    if (it.detail) body(c, it.detail, x + g.numW, ty + lh + 4, g.tw, need - lh - 4, g.size)
    if (r < g.per - 1 && i < g.n - 1) rule(c, x + g.numW, y + rh - 15, g.tw, 2)
  })
}
const agendaFits = (c: Ctx, s: C<'agenda'>) => wide(c) && overviewGeo(c, s).ok

/** black and white (the template's picture treatment) for the picture just drawn */
function bw(c: Ctx) {
  const el = c.els[c.els.length - 1]
  if (el?.type === 'image') el.filter = { grayscale: 1, contrast: 1.12, brightness: 1.02 }
}
/**
 * The picture slide: the slide a field of glow; on it a white card that holds the picture in black and white at the left and, beside it, the title,
 * the first point as a bold lead and the rest under it.
 */
function frameGeo(c: Ctx, s: C<'split-image-text'>) {
  const cx = Math.round(c.W * 0.055), cy = Math.round(c.H * 0.085), cw = c.W - 2 * cx, ch = c.H - 2 * cy
  const pad = 76
  const pw = Math.round(cw * 0.36)
  const tx = cx + pad + pw + 76, tw = cx + cw - pad - tx
  const th = Math.min(210, titleNeed(c, s.title, tw))
  const lead = s.bullets.length >= 2 && s.bullets[0]!.length <= 110 ? s.bullets[0]! : undefined
  const rest = lead ? s.bullets.slice(1) : s.bullets
  const list = rest.length >= 3 ? 'bullet' as const : undefined
  const leadH = lead ? subNeed(c, lead, tw, 30) + 14 : 0
  const y0 = cy + pad + th + 40
  const room = cy + ch - pad - y0
  const fitsAt = (f: number) => leadH + bodyNeed(c, rest, tw, f, list) <= room
  return { cx, cy, cw, ch, pad, pw, tx, tw, th, lead, rest, list, leadH, y0, room, size: pick(BODY, fitsAt), ok: fitsAt(SMALL) && titleNeed(c, s.title, tw, 44) <= 210 }
}
function splitViv(c: Ctx, s: C<'split-image-text'>) {
  const g = frameGeo(c, s)
  field(c, true)
  shape(c, c.bodyBg, g.cx, g.cy, g.cw, g.ch, { animate: 'card' })
  const imgY = g.cy + g.pad, imgH = g.ch - 2 * g.pad
  c.els.push({ type: 'image', id: c.id(), x: g.cx + g.pad, y: imgY, width: g.pw, height: imgH, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, alt: s.imageAlt, fit: 'cover', clip: 'none', prompt: s.imagePrompt, ...(s.imageUrl ? { src: s.imageUrl } : {}), ...(s.imageAttribution ? { attribution: s.imageAttribution } : {}), animation: { type: 'fade-up', delay: 0, duration: 800 } } as never)
  bw(c)
  title(c, s.title, g.tx, g.cy + g.pad, g.tw, g.th)
  const used = g.leadH + bodyNeed(c, g.rest, g.tw, g.size, g.list)
  let y = g.y0 + Math.round((g.room - used) * 0.35)
  if (g.lead) { sub(c, g.lead, g.tx, y, g.tw, g.leadH - 14, 30); y += g.leadH }
  body(c, g.rest, g.tx, y, g.tw, g.cy + g.ch - g.pad - y, g.size, { ...(g.list ? { list: g.list } : {}) })
}
const splitFits = (c: Ctx, s: C<'split-image-text'>) => wide(c) && frameGeo(c, s).ok

/** Two pale cards side by side over a faint corner of glow: in each a short red bar, the side's name in bold and its points. */
function pairGeo(c: Ctx, s: C<'comparison'>) {
  const gap = 24, cw = (inner(c) - gap) / 2, pad = 60
  const tw = cw - 2 * pad
  const y0 = topY(c) + headH(c, s.title, headW(c)) + 54
  const room = c.bottom - y0
  const list = (sd: C<'comparison'>['left']) => (sd.bullets.length > 1 ? 'bullet' as const : undefined)
  const hh = (sd: C<'comparison'>['left']) => subNeed(c, sd.heading, tw, 32)
  const side = (sd: C<'comparison'>['left'], f: number) => pad + 8 + 40 + hh(sd) + 26 + bodyNeed(c, sd.bullets, tw, f, list(sd)) + pad
  const fitsAt = (f: number) => Math.max(side(s.left, f), side(s.right, f)) <= room
  return { gap, cw, pad, tw, y0, room, list, hh, side, size: pick(BODY, fitsAt), ok: fitsAt(SMALL) }
}
function comparisonViv(c: Ctx, s: C<'comparison'>) {
  const g = pairGeo(c, s)
  corner(c, 'br', ORANGE(c), LILAC(c))
  head(c, s.title)
  const tallest = Math.max(g.side(s.left, g.size), g.side(s.right, g.size))
  const h = Math.round(Math.min(g.room, Math.max(g.room * 0.72, tallest)))
  const y = g.y0 + Math.round((g.room - h) * 0.3)
  const hh = Math.max(g.hh(s.left), g.hh(s.right))
  ;[s.left, s.right].forEach((sd, i) => {
    const x = c.M + i * (g.cw + g.gap)
    card(c, x, y, g.cw, h)
    shape(c, RED(c), x + g.pad, y + g.pad, 64, 8, { animate: 'accent' })
    sub(c, sd.heading, x + g.pad, y + g.pad + 48, g.tw, hh, 32)
    const by = y + g.pad + 48 + hh + 26
    body(c, sd.bullets, x + g.pad, by, g.tw, y + h - g.pad - by, g.size, { ...(g.list(sd) ? { list: 'bullet' as const } : {}) })
  })
}
const comparisonFits = (c: Ctx, s: C<'comparison'>) => wide(c) && pairGeo(c, s).ok

/** a red ring with the point's number in it (where the reference has a line icon) */
function ringNo(c: Ctx, i: number, x: number, y: number, d: number) {
  shape(c, 'none', x, y, d, d, { shape: 'ellipse', stroke: RED(c), strokeWidth: 3, decorative: true })
  numeral(c, n2(i), x, y, d, d, Math.round(d * 0.36), { weight: 600, align: 'center' })
}
/**
 * The objectives: pale cards, in each a red ring with the point's number, its name in bold and a line about it. Four: two rows of two, the ring at the left of the words.
 * Three: one row of three, the ring above the words. The slide's intro, when it has one, stands under the title.
 */
function objectivesGeo(c: Ctx, s: C<'pillars'>) {
  const n = s.pillars.length
  const four = n === 4
  const gap = 24, cols = four ? 2 : 3
  const cw = (inner(c) - gap * (cols - 1)) / cols
  const pad = four ? 48 : 52, d = four ? 104 : 96
  const tw = four ? cw - 2 * pad - d - 40 : cw - 2 * pad
  const th = headH(c, s.title, headW(c))
  const iw = Math.round(c.W * 0.62)
  const ih = s.intro ? bodyNeed(c, s.intro, iw, 18) : 0
  const y0 = topY(c) + th + (ih ? 14 + ih : 0) + 46
  const room = c.bottom - y0
  const rows = four ? 2 : 1
  const words = (p: C<'pillars'>['pillars'][number], f: number) => subNeed(c, p.heading, tw, 30) + 8 + bodyNeed(c, p.detail, tw, f)
  const cell = (p: C<'pillars'>['pillars'][number], f: number) => (four ? Math.max(d, words(p, f)) : d + 36 + words(p, f)) + 2 * pad
  const fitsAt = (f: number) => Math.max(...s.pillars.map((p) => cell(p, f))) * rows + gap * (rows - 1) <= room
  return { n, four, gap, cols, cw, pad, d, tw, th, iw, ih, y0, room, rows, words, cell, size: pick(BODY, fitsAt), ok: fitsAt(SMALL) && ih <= c.H * 0.14 }
}
function pillarsViv(c: Ctx, s: C<'pillars'>) {
  const g = objectivesGeo(c, s)
  const bottom = head(c, s.title)
  if (s.intro) body(c, s.intro, c.M, bottom + 14, g.iw, g.ih, 18)
  const tallest = Math.max(...s.pillars.map((p) => g.cell(p, g.size)))
  const avail = (g.room - g.gap * (g.rows - 1)) / g.rows
  const h = Math.round(Math.min(avail, Math.max(avail * (g.four ? 0.8 : 0.7), tallest)))
  const top = g.y0 + Math.round((g.room - (h * g.rows + g.gap * (g.rows - 1))) * 0.3)
  s.pillars.forEach((p, i) => {
    const x = c.M + (i % g.cols) * (g.cw + g.gap), y = top + Math.floor(i / g.cols) * (h + g.gap)
    card(c, x, y, g.cw, h)
    const hh = subNeed(c, p.heading, g.tw, 30)
    if (g.four) {
      const wh = g.words(p, g.size)
      ringNo(c, i, x + g.pad, y + Math.round((h - g.d) / 2), g.d)
      const ty = y + Math.round((h - wh) / 2)
      sub(c, p.heading, x + g.pad + g.d + 40, ty, g.tw, hh, 30)
      body(c, p.detail, x + g.pad + g.d + 40, ty + hh + 8, g.tw, wh - hh - 8, g.size)
    } else {
      ringNo(c, i, x + g.pad, y + g.pad, g.d)
      const ty = y + g.pad + g.d + 36
      sub(c, p.heading, x + g.pad, ty, g.tw, hh, 30)
      body(c, p.detail, x + g.pad, ty + hh + 8, g.tw, y + h - g.pad - (ty + hh + 8), g.size)
    }
  })
}
const pillarsFits = (c: Ctx, s: C<'pillars'>) => wide(c) && objectivesGeo(c, s).ok

/** The method: thin outlined boxes with rounded corners in a row, a thin line joining each to the next; in each a small red number, the step's name in red and what happens in it. */
function methodGeo(c: Ctx, s: C<'process'>) {
  const n = s.steps.length
  const gap = n >= 5 ? 44 : n === 4 ? 64 : 110
  const bw2 = (inner(c) - gap * (n - 1)) / n
  const pad = n >= 5 ? 30 : 40
  const tw = bw2 - 2 * pad
  const y0 = topY(c) + headH(c, s.title, headW(c)) + 56
  const room = c.bottom - y0
  const nameS = n >= 5 ? 28 : 32
  const name = (st: C<'process'>['steps'][number]) => subNeed(c, st.label, tw, nameS)
  const box = (st: C<'process'>['steps'][number], f: number) => pad + 44 + 26 + name(st) + 18 + bodyNeed(c, st.detail, tw, f) + pad
  const fitsAt = (f: number) => s.steps.every((st) => box(st, f) <= room)
  return { n, gap, bw: bw2, pad, tw, y0, room, nameS, name, box, size: pick(BODY, fitsAt), ok: fitsAt(SMALL) }
}
function processViv(c: Ctx, s: C<'process'>) {
  const g = methodGeo(c, s)
  head(c, s.title)
  const tallest = Math.max(...s.steps.map((st) => g.box(st, g.size)))
  const h = Math.round(Math.min(g.room, Math.max(g.room * 0.56, tallest)))
  const y = g.y0 + Math.round((g.room - h) * 0.32)
  const nh = Math.max(...s.steps.map((st) => g.name(st)))
  s.steps.forEach((st, i) => {
    const x = Math.round(c.M + i * (g.bw + g.gap))
    if (i > 0) shape(c, LINE(c), x - g.gap, y + g.pad + 21, g.gap, 2, { decorative: true })
    outline(c, x, y, g.bw, h)
    numeral(c, n2(i), x + g.pad, y + g.pad, g.tw, 44, 26, { weight: 700 })
    sub(c, st.label, x + g.pad, y + g.pad + 70, g.tw, nh, g.nameS, { color: RED(c) })
    const by = y + g.pad + 70 + nh + 18
    body(c, st.detail, x + g.pad, by, g.tw, y + h - g.pad - by, g.size)
  })
}
const processFits = (c: Ctx, s: C<'process'>) => wide(c) && methodGeo(c, s).ok

/** The timeline: a row of pale tiles, a thin red numeral in each and a red arrow from one to the next; over each tile its date in small red words, under it what happened. */
function lineGeo(c: Ctx, s: C<'timeline'>) {
  const n = s.steps.length
  const gap = n >= 6 ? 50 : 64
  const cw = (inner(c) - gap * (n - 1)) / n
  const tileH = n >= 5 ? 170 : 200
  const y0 = topY(c) + headH(c, s.title, headW(c)) + 56
  const room = c.bottom - y0
  const lab = (st: C<'timeline'>['steps'][number]) => subNeed(c, st.label, cw, 26)
  const labH = Math.max(...s.steps.map(lab))
  const col = (st: C<'timeline'>['steps'][number], f: number) => labH + 14 + tileH + 26 + bodyNeed(c, st.detail, cw, f)
  const fitsAt = (f: number) => s.steps.every((st) => col(st, f) <= room)
  return { n, gap, cw, tileH, y0, room, labH, col, size: pick(BODY, fitsAt), ok: fitsAt(SMALL) && labH <= 110 }
}
function timelineViv(c: Ctx, s: C<'timeline'>) {
  const g = lineGeo(c, s)
  corner(c, 'tr', CORAL(c), LILAC(c))
  head(c, s.title)
  const tallest = Math.max(...s.steps.map((st) => g.col(st, g.size)))
  const y = g.y0 + Math.round((g.room - tallest) * 0.42)
  const ty = y + g.labH + 14
  s.steps.forEach((st, i) => {
    const x = Math.round(c.M + i * (g.cw + g.gap))
    sub(c, st.label, x, y, g.cw, g.labH, 26, { color: RED(c), valign: 'bottom' })
    card(c, x, ty, g.cw, g.tileH)
    numeral(c, n2(i), x + 26, ty, g.cw - 52, g.tileH, g.n >= 5 ? 76 : 92)
    if (i < g.n - 1) arrow(c, x + g.cw + g.gap / 2, ty + g.tileH / 2, Math.min(38, g.gap - 20))
    body(c, st.detail, x, ty + g.tileH + 26, g.cw, c.bottom - (ty + g.tileH + 26), g.size)
  })
}
const timelineFits = (c: Ctx, s: C<'timeline'>) => wide(c) && lineGeo(c, s).ok

/** chart colours: a pale grey-blue beside the red (one series: the red alone), then the coral, the ink and the lilac */
function chartColors(c: Ctx, n: number, pie: boolean) {
  const grey = mix(c.bodyBg, '#64748B', 0.38)
  const all = pie ? [RED(c), grey, CORAL(c), mix(c.bodyBg, INK(c), 0.8), LILAC(c), mix(c.bodyBg, RED(c), 0.45)] : n <= 1 ? [RED(c)] : [grey, RED(c), mix(c.bodyBg, INK(c), 0.8), CORAL(c)]
  return Array.from({ length: Math.max(1, n) }, (_, i) => all[i % all.length]!)
}
const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
/** The results: the title in bold at the middle left with the takeaway under it in small words; the chart open on white at the right, a pale series beside the red one. */
function resultsGeo(c: Ctx, s: C<'chart'>) {
  const lw = Math.round(c.W * 0.33)
  const room = c.bottom - c.M
  const size = pick([72, 60, 52, 44], (f) => titleNeed(c, s.title, lw, f) <= room * 0.5)
  const th = Math.min(Math.round(room * 0.56), titleNeed(c, s.title, lw, size))
  const fitsAt = (f: number) => th + 30 + bodyNeed(c, s.takeaway, lw, f) <= room
  return { lw, room, size, th, body: pick(BODY, fitsAt), ok: fitsAt(SMALL) }
}
function chartViv(c: Ctx, s: C<'chart'>) {
  const g = resultsGeo(c, s)
  const bh = bodyNeed(c, s.takeaway, g.lw, g.body)
  const y = c.M + Math.round((g.room - (g.th + 30 + bh)) / 2)
  title(c, s.title, c.M, y, g.lw, g.th, g.size, { valign: 'bottom' })
  body(c, s.takeaway, c.M, y + g.th + 30, g.lw, bh, g.body)
  const cx = c.M + g.lw + 110
  const n = isPie(s) ? s.labels.length : s.series.length
  const top = c.M + 30
  chartEl(c, s, cx, top, c.W - c.M - cx, c.bottom - 20 - top, { colors: chartColors(c, n, isPie(s)), legend: isPie(s) ? 'right' : n > 1 ? 'bottom' : 'none', ...(n > 1 && !isPie(s) ? { dataLabels: false } : {}) })
}
const chartFits = (c: Ctx, s: C<'chart'>) => wide(c) && resultsGeo(c, s).ok

/** the largest text size (up to `max`) at which the table's rows, wrapped at their column share, fit the room; short columns take less width */
function tableFit(c: Ctx, s: C<'table'>, room: number, width: number, max = 32) {
  // this design's own column proportions; the size, the widths that hold every word and the real height come from the shared measure (layout/table-fit.ts)
  const shares = s.header.map((_, i) => Math.pow(Math.min(40, Math.max(8, ...[s.header, ...s.rows].map((r) => (r[i] ?? '').length))), 0.8))
  const t = fitTable(c, s.header, s.rows, width, room, { max: max, min: 22, weights: shares })
  return { h: t.h, fontSize: t.f, columnWidths: t.shares }
}
/** The table: the title, then the table as one pale card: column names in red over a red line, thin hairlines between the rows, no other fills. */
function tableViv(c: Ctx, s: C<'table'>) {
  const y = head(c, s.title, { w: inner(c) }) + 50
  const room = c.bottom - y
  const f = tableFit(c, s, room, inner(c))
  const ty = y + Math.round((room - f.h) * 0.3)
  shape(c, RED(c), c.M, ty - 6, inner(c), 6, { animate: 'accent' })
  c.els.push({
    type: 'table', id: c.id(), x: c.M, y: ty, width: inner(c), height: f.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: f.fontSize, columnWidths: f.columnWidths,
    headerFill: PALE(c), headerColor: contrastRatio(RED(c), PALE(c)) >= 4.5 ? RED(c) : INK(c), rowFill: PALE(c), altRowFill: PALE(c), textColor: contrastRatio(INK(c), PALE(c)) >= 7 ? INK(c) : pal(c).textPrimary, borderColor: HAIR(c),
    animation: { type: 'fade-up', delay: 150, duration: 600 },
  } as never)
}

/** The figures: a row of pale cards over a faint corner of glow; in each the figure large and bold in red, a short red bar, its name in bold and a line about it. */
function figuresGeo(c: Ctx, s: C<'metrics'>) {
  const n = s.metrics.length, gap = 24
  const cw = (inner(c) - gap * (n - 1)) / n
  const pad = n >= 4 ? 40 : 56
  const tw = cw - 2 * pad
  const vs = n >= 4 ? 84 : n === 3 ? 104 : 124, vh = Math.round(vs * 1.2)
  const y0 = topY(c) + headH(c, s.title, headW(c)) + 54
  const room = c.bottom - y0
  const cell = (m: C<'metrics'>['metrics'][number], f: number) => pad + vh + 26 + 6 + 26 + subNeed(c, m.label, tw, 30) + (m.detail ? 8 + bodyNeed(c, m.detail, tw, f) : 0) + pad
  const fitsAt = (f: number) => s.metrics.every((m) => cell(m, f) <= room)
  return { n, gap, cw, pad, tw, vs, vh, y0, room, cell, size: pick(BODY, fitsAt), ok: fitsAt(SMALL) }
}
function metricsViv(c: Ctx, s: C<'metrics'>) {
  const g = figuresGeo(c, s)
  corner(c, 'bl', CORAL(c), LILAC(c))
  head(c, s.title)
  const tallest = Math.max(...s.metrics.map((m) => g.cell(m, g.size)))
  const h = Math.round(Math.min(g.room, Math.max(g.room * 0.6, tallest)))
  const y = g.y0 + Math.round((g.room - h) * 0.3)
  const lh = Math.max(...s.metrics.map((m) => subNeed(c, m.label, g.tw, 30)))
  s.metrics.forEach((m, i) => {
    const x = Math.round(c.M + i * (g.cw + g.gap))
    card(c, x, y, g.cw, h)
    text(c, 'metric', [para(m.value)], x + g.pad, y + g.pad, g.tw, g.vh, g.vs, { color: RED(c), weight: 700, valign: 'bottom', min: 44, lineHeight: 1 })
    shape(c, RED(c), x + g.pad, y + g.pad + g.vh + 26, 64, 6, { animate: 'accent' })
    const ly = y + g.pad + g.vh + 58
    sub(c, m.label, x + g.pad, ly, g.tw, lh, 30)
    if (m.detail) body(c, m.detail, x + g.pad, ly + lh + 8, g.tw, y + h - g.pad - (ly + lh + 8), g.size)
  })
}
const metricsFits = (c: Ctx, s: C<'metrics'>) => wide(c) && figuresGeo(c, s).ok

/**
 * The framework: the title centred, the axes named under it; four thin outlined boxes with rounded corners, two by two, joined by thin lines;
 * each part's name in a pale pill on the box's upper edge, its points inside.
 */
function frameworkGeo(c: Ctx, s: C<'matrix'>) {
  const gapX = 90, gapY = 74
  const gw = Math.round(c.W * 0.84), gx = Math.round((c.W - gw) / 2)
  const cw = (gw - gapX) / 2
  const pad = 40
  const tw = cw - 2 * pad
  const th = headH(c, s.title, headW(c), 140)
  const axes = [s.yLabel ? `↑ ${s.yLabel}` : '', s.xLabel ? `${s.xLabel} →` : ''].filter(Boolean).join('   ·   ')
  const ah = axes ? 44 : 0
  const y0 = topY(c) + th + ah + 60
  const ch = (c.bottom - y0 - gapY) / 2
  const list = (q: C<'matrix'>['quadrants'][number]) => (q.bullets.length > 1 ? 'bullet' as const : undefined)
  const cell = (q: C<'matrix'>['quadrants'][number], f: number) => 46 + bodyNeed(c, q.bullets, tw, f, list(q)) + 26
  const fitsAt = (f: number) => s.quadrants.every((q) => cell(q, f) <= ch)
  const pillOk = s.quadrants.every((q) => subNeed(c, q.heading, cw - 150, 20) <= 46)
  return { gapX, gapY, gw, gx, cw, pad, tw, th, axes, ah, y0, ch, list, cell, size: pick(BODY, fitsAt), ok: fitsAt(SMALL) && pillOk }
}
function matrixViv(c: Ctx, s: C<'matrix'>) {
  const g = frameworkGeo(c, s)
  corner(c, 'tl', CORAL(c), LILAC(c))
  corner(c, 'br', RED(c), LILAC(c))
  const hx = Math.round((c.W - headW(c)) / 2)
  title(c, s.title, hx, topY(c), headW(c), g.th, 72, { align: 'center' })
  if (g.axes) text(c, 'caption', [para(g.axes)], hx, topY(c) + g.th + 4, headW(c), g.ah, 20, { color: pal(c).textSecondary, align: 'center', min: 20, animate: false })
  const mx = g.gx + g.cw, my = g.y0 + g.ch
  shape(c, LINE(c), mx, g.y0 + Math.round(g.ch / 2), g.gapX, 2, { decorative: true })
  shape(c, LINE(c), mx, my + g.gapY + Math.round(g.ch / 2), g.gapX, 2, { decorative: true })
  shape(c, LINE(c), g.gx + Math.round(g.cw / 2), my, 2, g.gapY, { decorative: true })
  shape(c, LINE(c), mx + g.gapX + Math.round(g.cw / 2), my, 2, g.gapY, { decorative: true })
  s.quadrants.forEach((q, i) => {
    const x = Math.round(g.gx + (i % 2) * (g.cw + g.gapX)), y = Math.round(g.y0 + Math.floor(i / 2) * (g.ch + g.gapY))
    outline(c, x, y, g.cw, g.ch)
    const pw = Math.min(g.cw - 80, Math.round(textNeedWidth(c, q.heading)) + 72)
    shape(c, PALE(c), x + g.pad - 8, y - 29, pw, 58, { radius: 29, stroke: LINE(c), strokeWidth: 2 })
    sub(c, q.heading, x + g.pad - 8, y - 29, pw, 58, 20, { align: 'center', valign: 'middle' })
    body(c, q.bullets, x + g.pad, y + 46, g.tw, g.ch - 46 - 20, g.size, { valign: 'middle', ...(g.list(q) ? { list: 'bullet' as const } : {}) })
  })
}
/** about how wide a pill's words are at the sub-heading size (bold, 24 px) */
const textNeedWidth = (_c: Ctx, t: string) => [...t].length * 24 * 0.6
const matrixFits = (c: Ctx, s: C<'matrix'>) => wide(c) && frameworkGeo(c, s).ok

/** The statement: on white, one large panel of glow that fades into the slide at two corners; the words large, light and centred on it, who said them under a short line. */
function statementGeo(c: Ctx, s: C<'quote'>) {
  const px = Math.round(c.W * 0.06), py = Math.round(c.H * 0.1), pw = c.W - 2 * px, ph = c.H - 2 * py
  const w = Math.round(pw * 0.76)
  const ah = s.attribution ? 76 : 0
  const room = ph - 150 - ah
  // two short sentences stand on a line each; other short statements break into two lines of about the same length
  const two = /^(.{8,44}[.!?])\s+(.{8,44})$/.exec(s.quote.trim())
  const short = !two && s.quote.length <= 64 && s.quote.length > 30 && s.quote.trim().split(/\s+/).length >= 4 ? twoLines(s.quote) : undefined
  const lines: Para = two ? [para(two[1]!), para(two[2]!)] : short ? [para(short[0]), para(short[1])] : [para(s.quote)]
  const size = pick([76, 66, 56, 48, 40, 34], (f) => textNeed(c, 'title', lines, w, f) + 10 <= room)
  return { px, py, pw, ph, w, ah, room, size, lines, ok: textNeed(c, 'title', lines, w, 34) + 10 <= room }
}
function quoteViv(c: Ctx, s: C<'quote'>) {
  const g = statementGeo(c, s)
  const a = mix(c.bodyBg, CORAL(c), 0.78), b = mix(c.bodyBg, LILAC(c), 0.62)
  shape(c, a, g.px, g.py, g.pw, g.ph, { decorative: true, gradient: { from: b, to: a, angle: 100 } })
  shape(c, c.bodyBg, g.px, g.py, g.pw, g.ph, { decorative: true, opacity: 0.6, gradient: { from: c.bodyBg, to: a, angle: 62 } })
  shape(c, c.bodyBg, g.px, g.py, g.pw, g.ph, { decorative: true, opacity: 0.45, gradient: { from: c.bodyBg, to: b, angle: 242 } })
  const qh = Math.min(g.room, textNeed(c, 'title', g.lines, g.w, g.size) + 10)
  const x = Math.round((c.W - g.w) / 2)
  const y = g.py + Math.round((g.ph - qh - g.ah) / 2)
  const el = text(c, 'title', g.lines, x, y, g.w, qh, g.size, { color: INK(c), weight: 400, align: 'center', valign: 'middle', min: 30, uppercase: false, tracking: 0 })
  el.paraGap = 0
  if (s.attribution) {
    shape(c, INK(c), Math.round(c.W / 2 - 40), y + qh + 22, 80, 3, { decorative: true })
    text(c, 'caption', [para(s.attribution)], x, y + qh + 36, g.w, g.ah - 30, 20, { color: INK(c), align: 'center', min: 24, weight: 700, animate: 'body' })
  }
}
const quoteFits = (c: Ctx, s: C<'quote'>) => wide(c) && statementGeo(c, s).ok

/** a point that names itself ("Method: …") gives its name as a bold line over its words */
function named(b: string): { head?: string; text: string } {
  const m = /^([^:.!?]{2,32}):\s+(\S.*)$/.exec(b)
  if (!m || m[1]!.trim().split(/\s+/).length > 4) return { text: b }
  const t = m[2]!
  return { head: m[1]!.trim(), text: t.charAt(0).toUpperCase() + t.slice(1) }
}
/** The conclusion: the title, then one pale card across the slide; the points are its rows, each a bold red number at the left, the point's name in bold and its words. */
function conclusionGeo(c: Ctx, s: C<'title-body'>) {
  const rows = s.bullets.map(named)
  const n = rows.length
  const padX = 64, padY = n >= 5 ? 30 : 44
  const numW = 150
  const tw = inner(c) - 2 * padX - numW - 40
  const y0 = topY(c) + headH(c, s.title, headW(c)) + 50
  const room = c.bottom - y0
  const numS = n >= 5 ? 44 : 60
  const gap = n >= 5 ? 20 : 32
  const row = (r: (typeof rows)[number], f: number) => Math.max(numS + 8, (r.head ? subNeed(c, r.head, tw, 26) + 4 : 0) + bodyNeed(c, r.text, tw, f))
  const total = (f: number) => rows.reduce((a, r) => a + row(r, f), 0) + gap * (n - 1) + 2 * padY
  const fitsAt = (f: number) => total(f) <= room
  return { rows, n, padX, padY, numW, tw, y0, room, numS, gap, row, total, size: pick(BODY, fitsAt), ok: fitsAt(SMALL) }
}
function titleBodyViv(c: Ctx, s: C<'title-body'>) {
  const g = conclusionGeo(c, s)
  head(c, s.title)
  const need = g.total(g.size)
  const h = Math.round(Math.min(g.room, Math.max(g.room * 0.6, need)))
  const y = g.y0 + Math.round((g.room - h) * 0.3)
  card(c, c.M, y, inner(c), h)
  const extra = g.n > 1 ? Math.min(40, (h - need) / (g.n - 1)) : 0
  let ry = y + g.padY + Math.round((h - need - extra * (g.n - 1)) / 2)
  g.rows.forEach((r, i) => {
    const rh = g.row(r, g.size)
    numeral(c, n2(i), c.M + g.padX, ry, g.numW, rh, g.numS, { weight: 700, align: 'center' })
    const tx = c.M + g.padX + g.numW + 40
    const wh = (r.head ? subNeed(c, r.head, g.tw, 26) + 4 : 0) + bodyNeed(c, r.text, g.tw, g.size)
    let ty = ry + Math.round((rh - wh) / 2)
    if (r.head) { const hh = subNeed(c, r.head, g.tw, 26); sub(c, r.head, tx, ty, g.tw, hh, 26); ty += hh + 4 }
    body(c, r.text, tx, ty, g.tw, bodyNeed(c, r.text, g.tw, g.size), g.size)
    ry += rh + g.gap + extra
  })
}
const titleBodyFits = (c: Ctx, s: C<'title-body'>) => wide(c) && conclusionGeo(c, s).ok

export const SET: R5Set = {
  variants: {
    agenda: { 'viv-overview': { draw: agendaViv, fits: agendaFits } },
    'split-image-text': { 'viv-frame': { draw: splitViv, fits: splitFits } },
    comparison: { 'viv-pair': { draw: comparisonViv, fits: comparisonFits } },
    pillars: { 'viv-objectives': { draw: pillarsViv, fits: pillarsFits } },
    process: { 'viv-method': { draw: processViv, fits: processFits } },
    timeline: { 'viv-steps': { draw: timelineViv, fits: timelineFits } },
    chart: { 'viv-results': { draw: chartViv, fits: chartFits } },
    table: { 'viv-table': { draw: tableViv, fits: wide } },
    metrics: { 'viv-figures': { draw: metricsViv, fits: metricsFits } },
    matrix: { 'viv-framework': { draw: matrixViv, fits: matrixFits } },
    quote: { 'viv-statement': { draw: quoteViv, own: true, fits: quoteFits } },
    'title-body': { 'viv-conclusion': { draw: titleBodyViv, fits: titleBodyFits } },
  },
  covers: { 'viv-cover': { draw: coverViv, fits: wide } },
}
