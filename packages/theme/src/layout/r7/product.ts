import type { SlideContent } from '@prompttoppt/validation'
import { chartEl, fmt, initialsOf, inner, maxCells, mix, n2, para, shape, strong, text, textNeed, withUnit, type Cover, type Ctx, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 7 (product): RED LABEL (rlb-), a product brand-strategy deck in the visual language of a bold editorial brand book
 * (docs/TEMPLATE_REDESIGN_PLAN.md "Round 7"): ONE crimson on warm beige for every heading, word, line and outline; huge heavy
 * geometric headings with tight leading; thin outlined rounded boxes (never filled); black-and-white photographs.
 *  · the cover: a giant two-line capital title filling the width, a thin row of small words above it (from the subtitle), and
 *    black-and-white photographs in arch windows rising from the foot of the slide over the lower edge of the title
 *  · every slide type its deck uses has its own composition here; all need a wide (16:9) canvas, elsewhere the default is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
const wide = (c: Ctx) => c.W >= c.H * 1.6

// ── the one red, and the pieces every slide is built from ─────────────────────

/** the deck's one ink: the brand colour that reads on the slide body (in another design, its own strong colour) */
const R = (c: Ctx) => strong(c)
/** the red faded into the slide body (rules, tints) */
const soft = (c: Ctx, t: number) => mix(R(c), c.bodyBg, t)
const paras = (t: string | string[], list?: 'bullet') => (Array.isArray(t) ? t : [t]).map((x) => para(x, list))
const need = (c: Ctx, role: 'title' | 'heading' | 'body' | 'caption', t: string | string[], w: number, size: number, list?: 'bullet') => textNeed(c, role, paras(t, list), w, size)

/** a heavy, tightly led heading in the red */
function head(c: Ctx, t: string, x: number, y: number, w: number, h: number, size: number, o: { align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; min?: number } = {}) {
  return text(c, 'title', [para(t)], x, y, w, h, size, { color: R(c), lineHeight: 1.02, min: o.min ?? 40, valign: o.valign ?? 'top', align: o.align ?? 'left' })
}
/** small body words in the red */
function words(c: Ctx, t: string | string[], x: number, y: number, w: number, h: number, size = 18, o: { align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; list?: 'bullet'; animate?: false } = {}) {
  return text(c, 'body', paras(t, o.list), x, y, w, h, size, { color: R(c), min: 16, align: o.align ?? 'left', valign: o.valign ?? 'top', ...(o.list ? { byParagraph: true } : {}), ...(o.animate === false ? { animate: false } : {}) })
}
/** a small bold label (a box's name) */
const label = (c: Ctx, t: string, x: number, y: number, w: number, h: number, size = 22, align: 'left' | 'center' | 'right' = 'left') =>
  text(c, 'heading', [para(t)], x, y, w, h, size, { color: R(c), min: 18, align, valign: 'top', animate: false })
/** tiny spaced capitals (the thin rows of small words) */
const tiny = (c: Ctx, t: string, x: number, y: number, w: number, h: number, align: 'left' | 'center' | 'right' = 'left') =>
  text(c, 'caption', [para(t)], x, y, w, h, 18, { color: R(c), uppercase: true, tracking: 2, weight: 600, min: 16, align, animate: false })
/** a thin outlined rounded box: the reference's one container */
const obox = (c: Ctx, x: number, y: number, w: number, h: number, r = 26) => shape(c, 'none', x, y, w, h, { stroke: R(c), strokeWidth: 3, radius: r, animate: 'card' })
/** a thin red line */
const rule = (c: Ctx, x: number, y: number, w: number, th = 3) => shape(c, R(c), x, y, w, th, { decorative: true })

/** a picture in black and white (the reference's photo treatment), optionally cut as an arch and pointed at part of the picture */
type Pic = { src?: string | undefined; alt: string; prompt?: string | undefined; attribution?: { source: string; license: string; url?: string | undefined } | undefined }
function bw(c: Ctx, p: Pic, x: number, y: number, w: number, h: number, o: { clip?: 'none' | 'arch'; radius?: number; focus?: { x: number; y: number }; delay?: number; colour?: boolean } = {}) {
  c.els.push({
    type: 'image', id: c.id(), x, y, width: w, height: h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, alt: p.alt, fit: 'cover', clip: o.clip ?? 'none',
    ...(p.src ? { src: p.src } : {}), ...(p.prompt ? { prompt: p.prompt } : {}), ...(p.attribution ? { attribution: p.attribution } : {}),
    ...(o.radius !== undefined ? { radius: o.radius } : {}), ...(o.focus ? { focus: o.focus } : {}),
    ...(o.colour ? {} : { filter: { grayscale: 1, contrast: 1.12, brightness: 1.04 } }),
    animation: { type: 'fade-up', delay: o.delay ?? 0, duration: 800 },
  } as never)
}
/** an empty arch window outlined in red (where a picture would stand when there is none); its foot runs off the slide */
const archLine = (c: Ctx, x: number, y: number, w: number, h: number) => shape(c, 'none', x, y, w, h + w / 2, { stroke: R(c), strokeWidth: 3, radius: w / 2, decorative: true })

/** the subtitle split into the small words of the cover's top row: "Brand · what it is · date" → left, middle, right */
function topRow(c: Ctx, sub: string | undefined) {
  const parts = (sub ?? '').split(/\s+[·|•]\s+/).map((t) => t.trim()).filter(Boolean)
  if (!parts.length) return
  const short = (t: string | undefined) => !!t && t.length <= 34
  let left: string | undefined, right: string | undefined, mid: string[] = parts
  if (parts.length >= 3 && short(parts[0]) && short(parts.at(-1))) { left = parts[0]; right = parts.at(-1); mid = parts.slice(1, -1) }
  else if (parts.length === 2 && short(parts[0])) { left = parts[0]; mid = [parts[1]!] }
  const y = Math.round(c.M * 0.6), sw = Math.round(inner(c) * 0.22)
  if (left) tiny(c, left, c.M, y, sw, 64)
  if (right) tiny(c, right, c.W - c.M - sw, y, sw, 64, 'right')
  const mx = c.M + sw + 50, mw = inner(c) - 2 * sw - 100
  words(c, mid.join(' · '), mx, y - 2, mw, 128, 18, { align: 'center' })
}

// ═══════════════════════════ COVER ═══════════════════════════

/**
 * The label: a giant capital title in two tight lines filling the width; the subtitle as a thin row of small red words above it;
 * black-and-white photographs in five arch windows rising from the foot of the slide over the lower edge of the title
 * (one picture, each window looking at its own part of it). The section slide: the title huge at the lower left and one tall arch on the right.
 */
/**
 * The five arch windows of the cover and the closing slide, left to right: the label's own product pictures (apps/web/public/template-assets/red-label-a…d.jpg, with their w768 and w1280 copies: the website draws the pictures from those folders), in colour.
 * Four pictures exist; the fifth window shows the first one again, from lower down. A fifth picture replaces that entry (add red-label-e.jpg, make its w768 and w1280 copies, and name it here).
 */
const LABEL_SHOTS: { file: string; alt: string; focus: { x: number; y: number } }[] = [
  { file: 'red-label-a.jpg', alt: 'A pink pump bottle in foam and soap bubbles', focus: { x: 0.5, y: 0.45 } },
  { file: 'red-label-c.jpg', alt: 'A pink dropper bottle in a pool of clear gel', focus: { x: 0.5, y: 0.5 } },
  { file: 'red-label-b.jpg', alt: 'A purple pump bottle in foam and soap bubbles', focus: { x: 0.5, y: 0.5 } },
  { file: 'red-label-d.jpg', alt: 'A pink gel bottle covered in foam on a crimson ground', focus: { x: 0.5, y: 0.5 } },
  { file: 'red-label-a.jpg', alt: 'Foam and soap bubbles around a pink bottle', focus: { x: 0.5, y: 0.8 } },
]
/** The label's pictures by file letter. */
const SHOT_BY_LETTER: Record<string, { file: string; alt: string }> = {
  a: { file: 'red-label-a.jpg', alt: 'A pink pump bottle in foam and soap bubbles' },
  b: { file: 'red-label-b.jpg', alt: 'A purple pump bottle in foam and soap bubbles' },
  c: { file: 'red-label-c.jpg', alt: 'A pink dropper bottle in a pool of clear gel' },
  d: { file: 'red-label-d.jpg', alt: 'A pink gel bottle covered in foam on a crimson ground' },
}
const LIBRARY = /\/template-assets\//
/**
 * A single-picture slide (the insight, the section, the big number): when its picture is one of the catalogue's library photos, the label shows one of its own product
 * pictures instead (each kind of slide has its own: the insight slide the dropper bottle, the section the foam bottle on crimson, the big number the pump bottle, so one deck shows three different ones); a picture the person
 * chose (an upload, a stock photo) stays theirs, in the label's black and white.
 */
function labelPic(src: string | undefined, theirs: Pic, letter: string): { pic: Pic; colour: boolean } {
  if (!src || !LIBRARY.test(src)) return { pic: theirs, colour: false }
  const own = SHOT_BY_LETTER[letter]!
  return { pic: { src: `${src.slice(0, src.lastIndexOf('/'))}/${own.file}`, alt: own.alt }, colour: true }
}

/** the largest capital size at which the longest word of a title still fits the width on its own line (a word is never broken) */
const capFor = (t: string, w: number, max: number) => Math.max(56, Math.min(max, Math.floor(w / (0.8 * Math.max(4, ...t.split(/\s+/).map((x) => [...x].length))))))
function coverLabel(c: Ctx, s: Cover) {
  const kind = (s as Cover & { layout?: string }).layout
  if (kind === 'section-divider') return sectionLabel(c, s)
  topRow(c, s.subtitle)
  const tx = Math.round(c.M * 0.5), tw = c.W - 2 * tx
  const tTop = Math.round(c.H * 0.17), tBot = Math.round(c.H * 0.7)
  const el = text(c, 'title', [para(s.title)], tx, tTop, tw, tBot - tTop, capFor(s.title, tw, 290), { color: R(c), uppercase: true, align: 'center', valign: 'bottom', lineHeight: 0.88, tracking: -4, min: 56 })
  const n = 5
  const aw = Math.round(inner(c) * 0.15)
  const g = (inner(c) - n * aw) / (n - 1)
  const top0 = tBot - Math.round(el.fontSize * 0.22)
  const lift = [34, 0, 46, 10, 26]
  const base = c.photo ? c.photo.src.slice(0, c.photo.src.lastIndexOf('/')) : '' // the website's template-assets address, taken from the slide's own catalogue picture
  for (let i = 0; i < n; i++) {
    const x = Math.round(c.M + i * (aw + g)), y = top0 + lift[i]!
    const own = LABEL_SHOTS[i]!
    const mine = c.photo && LIBRARY.test(c.photo.src) // a library photo gives way to the label's own; a picture the person chose stays theirs (one picture, five windows, black and white)
    if (c.photo && mine) bw(c, { src: `${base}/${own.file}`, alt: own.alt }, x, y, aw, c.H - y, { clip: 'arch', focus: own.focus, delay: 200 + i * 120, colour: true })
    else if (c.photo) bw(c, c.photo, x, y, aw, c.H - y, { clip: 'arch', focus: { x: Math.min(0.95, Math.max(0.05, (x + aw / 2) / c.W)), y: 0.5 }, delay: 200 + i * 120 })
    else archLine(c, x, y, aw, c.H - y)
  }
}

/** A section: a thin red rule and the subtitle at the top, the title huge at the lower left, one tall black-and-white arch on the right. */
function sectionLabel(c: Ctx, s: Cover) {
  const aw = Math.round(c.W * 0.25), ax = c.W - c.M - aw, ay = Math.round(c.H * 0.14)
  const tw = ax - 80 - c.M
  rule(c, c.M, Math.round(c.M * 0.6), tw)
  if (s.subtitle) words(c, s.subtitle, c.M, Math.round(c.M * 0.6) + 30, Math.round(tw * 0.72), 150, 18)
  if (c.photo) { const l = labelPic(c.photo.src, c.photo, 'd'); bw(c, l.pic, ax, ay, aw, c.H - ay, { clip: 'arch', colour: l.colour }) }
  else archLine(c, ax, ay, aw, c.H - ay)
  const top = Math.round(c.H * 0.34)
  text(c, 'title', [para(s.title)], c.M, top, tw, c.bottom - top, capFor(s.title, tw, 180), { color: R(c), uppercase: true, valign: 'bottom', lineHeight: 0.9, tracking: -3, min: 52 })
}

// ═══════════════════════════ SLIDES ═══════════════════════════

/** What comes first: the heading as a question on the right with its paragraph under it; the priorities stacked on the left in thin outlined boxes, each numbered. */
const PIL = { pad: 30, num: 74, gap: 22 }
function pillarsGeo(c: Ctx, s: C<'pillars'>) {
  const lw = Math.round(inner(c) * 0.46)
  const tw = lw - 2 * PIL.pad - PIL.num
  const needs = s.pillars.map((p) => Math.max(40, need(c, 'heading', p.heading, tw, 24)) + 10 + need(c, 'body', p.detail, tw, 18))
  const room = c.bottom - c.M
  const bh = Math.min((room - PIL.gap * (s.pillars.length - 1)) / s.pillars.length, Math.max(...needs) + 2 * PIL.pad + 40)
  return { lw, tw, needs, bh, room }
}
function pillarsRlb(c: Ctx, s: C<'pillars'>) {
  const { lw, tw, bh } = pillarsGeo(c, s)
  const rx = c.M + lw + 90, rw = c.W - c.M - rx
  const n = s.pillars.length
  const block = n * bh + (n - 1) * PIL.gap
  const top = c.M + Math.round((c.bottom - c.M - block) * 0.5)
  s.pillars.forEach((p, i) => {
    const y = top + i * (bh + PIL.gap)
    obox(c, c.M, y, lw, bh)
    tiny(c, n2(i), c.M + PIL.pad, y + PIL.pad + 4, PIL.num - 10, 40)
    const hh = Math.max(40, need(c, 'heading', p.heading, tw, 24))
    label(c, p.heading, c.M + PIL.pad + PIL.num, y + PIL.pad, tw, hh, 24)
    words(c, p.detail, c.M + PIL.pad + PIL.num, y + PIL.pad + hh + 10, tw, bh - 2 * PIL.pad - hh - 10, 18, { animate: false })
  })
  const introH = s.intro ? Math.min(260, need(c, 'body', s.intro, rw, 20) + 8) : 0
  const hh = Math.min(c.bottom - c.M - introH - 40, need(c, 'title', s.title, rw, 96) + 12)
  head(c, s.title, rx, top, rw, hh, 96, { valign: 'bottom' })
  if (s.intro) words(c, s.intro, rx, top + hh + 30, rw, introH, 20)
}
const pillarsFits = (c: Ctx, s: C<'pillars'>) => {
  if (!wide(c)) return false
  const g = pillarsGeo(c, s)
  return g.needs.every((x) => x + 2 * PIL.pad <= g.bh) && (!s.intro || need(c, 'body', s.intro, c.W - c.M - (c.M + g.lw + 90), 20) <= 260)
}

/** Why we do it: the heading centred and huge; the two sides in thin outlined boxes side by side under it, each with its small bold name. */
const VSIZES = [26, 24, 22, 20]
function valuesGeo(c: Ctx, s: C<'comparison'>) {
  const tw = Math.min(inner(c), 1500)
  const hh = Math.min(300, need(c, 'title', s.title, tw, 120) + 10)
  const bw2 = Math.min(inner(c), 1500), gap = 48, w = (bw2 - gap) / 2, pad = 40
  const y = c.M + hh + 60, bh = c.bottom - y
  const lhs = [s.left, s.right].map((sd) => Math.max(48, need(c, 'heading', sd.heading, w - 2 * pad, 30)))
  const room = bh - 2 * pad - Math.max(...lhs) - 30
  // the largest text size at which every point of both sides, one row each, fits the box
  const rowsAt = (f: number) => [s.left, s.right].map((sd) => sd.bullets.map((b) => need(c, 'body', b, w - 2 * pad, f) + 28))
  const fits = (f: number) => rowsAt(f).every((r) => r.reduce((a, x) => a + x, 0) <= room)
  const size = VSIZES.find(fits) ?? 20
  return { tw, hh, bw2, gap, w, pad, y, bh, lhs, room, size, rows: rowsAt(size), ok: fits(20) }
}
/** Why we do it: the heading centred and huge; the two sides as tall thin outlined boxes filling the slide under it, each with its bold name over a rule and its points spread down the box between thin rules. */
function comparisonRlb(c: Ctx, s: C<'comparison'>) {
  const g = valuesGeo(c, s)
  head(c, s.title, (c.W - g.tw) / 2, c.M, g.tw, g.hh, 120, { align: 'center', valign: 'bottom' })
  const x0 = (c.W - g.bw2) / 2
  const lh = Math.max(...g.lhs)
  ;[s.left, s.right].forEach((sd, i) => {
    const x = x0 + i * (g.w + g.gap)
    obox(c, x, g.y, g.w, g.bh)
    label(c, sd.heading, x + g.pad, g.y + g.pad, g.w - 2 * g.pad, lh, 30)
    rule(c, x + g.pad, g.y + g.pad + lh + 14, g.w - 2 * g.pad, 3)
    const top = g.y + g.pad + lh + 30
    const rows = g.rows[i]!
    // the points share the box's height evenly when they fit that way, else they stack
    const even = g.room / rows.length
    const spread = rows.every((r) => r <= even)
    let ry = top
    sd.bullets.forEach((b, j) => {
      const rh = spread ? even : rows[j]!
      if (j > 0) rule(c, x + g.pad, ry, g.w - 2 * g.pad, 1.5)
      words(c, b, x + g.pad, ry + 14, g.w - 2 * g.pad, rh - 14, g.size, { valign: spread ? 'middle' : 'top', animate: false })
      ry += rh
    })
  })
}
const comparisonFits = (c: Ctx, s: C<'comparison'>) => wide(c) && valuesGeo(c, s).ok

/** The insight: a black-and-white picture fills the left of the slide; the heading at the top right, the first point as its paragraph, the rest in two small columns under thin rules. */
function insightGeo(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(c.W * 0.42)
  const x = pw + 90, w = c.W - c.M - x
  const th = Math.min(320, need(c, 'title', s.title, w, 88) + 10)
  const lead = s.bullets[0] ?? ''
  const leadH = need(c, 'body', lead, w, 22) + 6
  const rest = s.bullets.slice(1)
  const cols = rest.length >= 2 ? 2 : 1
  const cw = cols === 2 ? (w - 50) / 2 : w
  const per = Math.ceil(rest.length / cols)
  const colH = (k: number) => rest.slice(k * per, (k + 1) * per).reduce((a, b) => a + 22 + need(c, 'body', b, cw, 18) + 22, 0)
  const restH = rest.length ? Math.max(colH(0), cols === 2 ? colH(1) : 0) : 0
  return { pw, x, w, th, lead, leadH, rest, cols, cw, per, restH, total: th + 34 + leadH + (rest.length ? 46 + restH : 0) }
}
function splitRlb(c: Ctx, s: C<'split-image-text'>) {
  const g = insightGeo(c, s)
  const l = labelPic(s.imageUrl, { src: s.imageUrl, alt: s.imageAlt, prompt: s.imagePrompt, attribution: s.imageAttribution }, 'c')
  bw(c, l.pic, 0, 0, g.pw, c.H, { colour: l.colour })
  let y = c.M + Math.max(0, Math.round((c.bottom - c.M - g.total) * 0.2))
  head(c, s.title, g.x, y, g.w, g.th, 88, { valign: 'bottom' })
  y += g.th + 34
  words(c, g.lead, g.x, y, g.w, g.leadH, 22)
  if (!g.rest.length) return
  y += g.leadH + 46
  for (let k = 0; k < g.cols; k++) {
    let ry = y
    const cx = g.x + k * (g.cw + 50)
    g.rest.slice(k * g.per, (k + 1) * g.per).forEach((b) => {
      rule(c, cx, ry, g.cw, 2)
      const h = need(c, 'body', b, g.cw, 18) + 6
      words(c, b, cx, ry + 20, g.cw, h, 18, { animate: false })
      ry += 22 + h + 22
    })
  }
}
const splitFits = (c: Ctx, s: C<'split-image-text'>) => wide(c) && insightGeo(c, s).total <= c.bottom - c.M

/** Who we speak to: an outlined capsule per person across the top with their initials, their columns of words under it, the heading huge at the lower right. */
function personaGeo(c: Ctx, s: C<'team'>) {
  const n = s.people.length
  const gap = n >= 5 ? 30 : 48
  const cw = (inner(c) - gap * (n - 1)) / n
  const aw = Math.min(cw, n >= 5 ? 170 : 210), ah = n >= 5 ? 230 : 290
  const hw = Math.round(inner(c) * 0.62)
  const hh = Math.min(260, need(c, 'title', s.title, hw, 92) + 10)
  const colTop = c.M + ah + 34
  const cols = s.people.map((p) => {
    const nh = Math.max(40, need(c, 'heading', p.name, cw, 24))
    const rh = need(c, 'caption', p.role, cw, 18) + 4
    const bh = p.bio ? need(c, 'body', p.bio, cw, 20) + 4 : 0
    return { nh, rh, bh, total: nh + 10 + rh + (p.bio ? 14 + bh : 0) }
  })
  return { n, gap, cw, aw, ah, hw, hh, colTop, cols, room: c.bottom - hh - 40 - colTop }
}
function teamRlb(c: Ctx, s: C<'team'>) {
  const g = personaGeo(c, s)
  s.people.forEach((p, i) => {
    const x = c.M + i * (g.cw + g.gap)
    obox(c, x, c.M, g.aw, g.ah, g.aw / 2)
    text(c, 'metric', [para(initialsOf(p.name))], x + 10, c.M + g.ah * 0.22, g.aw - 20, g.ah * 0.56, 96, { color: R(c), align: 'center', valign: 'middle', min: 40, animate: false })
    const col = g.cols[i]!
    let y = g.colTop
    label(c, p.name, x, y, g.cw, col.nh, 24)
    y += col.nh + 10
    text(c, 'caption', [para(p.role)], x, y, g.cw, col.rh, 18, { color: R(c), uppercase: true, tracking: 1, weight: 600, min: 16, animate: false })
    y += col.rh + 14
    if (p.bio) words(c, p.bio, x, y, g.cw, col.bh, 20, { animate: false })
  })
  head(c, s.title, c.W - c.M - g.hw, c.bottom - g.hh, g.hw, g.hh, 92, { align: 'right', valign: 'bottom' })
}
const teamFits = (c: Ctx, s: C<'team'>) => {
  if (!wide(c)) return false
  const g = personaGeo(c, s)
  return g.cols.every((x) => x.total <= g.room) && g.hh >= need(c, 'title', s.title, g.hw, 92) * 0.7
}

/** Where we sit: the heading on the left; the market as four thin outlined quarters on red cross-hair axes, the axis names at the ends. */
function positionGeo(c: Ctx, s: C<'matrix'>) {
  const lw = Math.round(inner(c) * 0.28)
  const axL = s.yLabel ? 56 : 0, axB = s.xLabel ? 56 : 0
  const gx = c.M + lw + 70 + axL, gw = c.W - c.M - gx
  const gy = c.M, gh = c.bottom - c.M - axB
  const gap = 40, cw = (gw - gap) / 2, ch = (gh - gap) / 2, pad = 30
  const needs = s.quadrants.map((q) => Math.max(40, need(c, 'heading', q.heading, cw - 2 * pad, 24)) + 12 + need(c, 'body', q.bullets, cw - 2 * pad, 18, 'bullet'))
  return { lw, axL, axB, gx, gw, gy, gh, gap, cw, ch, pad, needs }
}
function matrixRlb(c: Ctx, s: C<'matrix'>) {
  const g = positionGeo(c, s)
  head(c, s.title, c.M, c.M, g.lw, c.bottom - c.M, 84, { min: 40 })
  const mx = g.gx + g.cw + g.gap / 2, my = g.gy + g.ch + g.gap / 2
  shape(c, R(c), mx - 1.5, g.gy - 10, 3, g.gh + 20, { decorative: true })
  shape(c, R(c), g.gx - 10, my - 1.5, g.gw + 20, 3, { decorative: true })
  s.quadrants.forEach((q, i) => {
    const col = i % 2, row = Math.floor(i / 2)
    const x = g.gx + col * (g.cw + g.gap), y = g.gy + row * (g.ch + g.gap)
    obox(c, x, y, g.cw, g.ch, 22)
    const hh = Math.max(40, need(c, 'heading', q.heading, g.cw - 2 * g.pad, 24))
    label(c, q.heading, x + g.pad, y + g.pad, g.cw - 2 * g.pad, hh, 24)
    words(c, q.bullets, x + g.pad, y + g.pad + hh + 12, g.cw - 2 * g.pad, g.ch - 2 * g.pad - hh - 12, 18, { list: 'bullet' })
  })
  if (s.xLabel) tiny(c, `${s.xLabel} →`, g.gx, c.bottom - 44, g.gw, 44, 'right')
  if (s.yLabel) text(c, 'caption', [para(`${s.yLabel} →`)], g.gx - g.axL - g.gh / 2 + 22, g.gy + g.gh / 2 - 22, g.gh, 44, 18, { color: R(c), uppercase: true, tracking: 2, weight: 600, min: 16, align: 'right', rotation: -90, animate: false })
}
const matrixFits = (c: Ctx, s: C<'matrix'>) => wide(c) && positionGeo(c, s).needs.every((x) => x + 2 * positionGeo(c, s).pad <= positionGeo(c, s).ch) && need(c, 'title', s.title, Math.round(inner(c) * 0.28), 64) <= c.bottom - c.M

/** a table with its own text size and column shares: the largest size (up to `max`) at which its rows, wrapped at their column share, fit the room */
function tableFit(c: Ctx, s: C<'table'>, room: number, width: number, max = 44) {
  // this design's own column proportions; the size, the widths that hold every word and the real height come from the shared measure (layout/table-fit.ts)
  const shares = s.header.map((_, i) => Math.pow(Math.min(40, Math.max(7, ...[s.header, ...s.rows].map((r) => (r[i] ?? '').length))), 0.85))
  const t = fitTable(c, s.header, s.rows, width, room, { max: max, min: 24, weights: shares })
  return { h: t.h, fontSize: t.f, columnWidths: t.shares }
}
/** The range: the heading at the top left; the table inside one thin outlined box, red words on the beige, thin red rules, the largest figure of each column on a pale red. */
function tableRlb(c: Ctx, s: C<'table'>) {
  const hw = Math.round(inner(c) * 0.7)
  const hh = Math.min(230, need(c, 'title', s.title, hw, 88) + 10)
  head(c, s.title, c.M, c.M, hw, hh, 88, { valign: 'bottom' })
  const y = c.M + hh + 44
  const pad = 26
  const f = tableFit(c, s, c.bottom - y - 2 * pad, inner(c) - 2 * pad)
  obox(c, c.M, y, inner(c), f.h + 2 * pad, 24)
  c.els.push({
    type: 'table', id: c.id(), x: c.M + pad, y: y + pad, width: inner(c) - 2 * pad, height: f.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows,
    fontSize: f.fontSize, columnWidths: f.columnWidths, headerFill: 'none', headerColor: R(c), rowFill: 'none', altRowFill: 'none', textColor: R(c), borderColor: soft(c, 0.55),
    highlights: maxCells(s, soft(c, 0.86)), animation: { type: 'fade-up', delay: 150, duration: 600 },
  } as never)
}

/** The figures: the heading at the top left; a row of thin outlined boxes along the foot, each with a huge red figure over a thin rule, its name and note under it. */
function figuresGeo(c: Ctx, s: C<'metrics'>) {
  const n = s.metrics.length
  const gap = 28, cw = (inner(c) - gap * (n - 1)) / n, pad = 30
  const hh = Math.min(260, need(c, 'title', s.title, inner(c) * 0.62, 92) + 10)
  const vh = n >= 4 ? 150 : 180
  const parts = s.metrics.map((m) => ({ lh: Math.max(40, need(c, 'heading', m.label, cw - 2 * pad, 24)), dh: m.detail ? need(c, 'body', m.detail, cw - 2 * pad, 18) : 0 }))
  const inside = 2 * pad + vh + 30 + Math.max(...parts.map((p) => p.lh + (p.dh ? 12 + p.dh : 0)))
  return { n, gap, cw, pad, hh, vh, parts, inside, room: c.bottom - (c.M + hh + 50) }
}
function metricsRlb(c: Ctx, s: C<'metrics'>) {
  const g = figuresGeo(c, s)
  head(c, s.title, c.M, c.M, Math.round(inner(c) * 0.62), g.hh, 92)
  const bh = Math.min(g.room, Math.max(g.inside, Math.round(g.room * 0.75)))
  const y = c.bottom - bh
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (g.cw + g.gap)
    obox(c, x, y, g.cw, bh)
    text(c, 'metric', [para(m.value)], x + g.pad, y + g.pad, g.cw - 2 * g.pad, g.vh, 130, { color: R(c), valign: 'bottom', min: 48, lineHeight: 0.95 })
    rule(c, x + g.pad, y + g.pad + g.vh + 14, g.cw - 2 * g.pad, 2)
    const p = g.parts[i]!
    const ly = y + g.pad + g.vh + 30
    label(c, m.label, x + g.pad, ly, g.cw - 2 * g.pad, p.lh, 24)
    if (m.detail) words(c, m.detail, x + g.pad, ly + p.lh + 12, g.cw - 2 * g.pad, y + bh - g.pad - (ly + p.lh + 12), 18, { animate: false })
  })
}
const metricsFits = (c: Ctx, s: C<'metrics'>) => wide(c) && figuresGeo(c, s).inside <= figuresGeo(c, s).room

/** colours for a chart in the one red: the red, then the red faded towards the beige (slices of a pie step down the same way) */
const reds = (c: Ctx, n: number) => Array.from({ length: n }, (_, i) => (i === 0 ? R(c) : soft(c, Math.min(0.8, 0.18 + i * (0.62 / Math.max(1, n - 1))))))
/** The chart: the heading at the top left and the takeaway beside it as a short red paragraph; the chart in one thin outlined box under both, in the red alone. */
function chartRlb(c: Ctx, s: C<'chart'>) {
  const pie = s.chartType === 'pie' || s.chartType === 'doughnut'
  const n = pie ? s.labels.length : s.series.length
  if (pie) return pieRlb(c, s, n)
  const hw = Math.round(inner(c) * 0.55), px = c.M + hw + 70, pw = c.W - c.M - px
  const hh = Math.min(250, need(c, 'title', s.title, hw, 84) + 10)
  const th = Math.min(250, need(c, 'body', s.takeaway, pw, 20) + 8)
  const top = Math.max(hh, th)
  head(c, s.title, c.M, c.M, hw, top, 84, { valign: 'bottom' })
  words(c, s.takeaway, px, c.M, pw, top, 20, { valign: 'bottom' })
  const y = c.M + top + 40
  obox(c, c.M, y, inner(c), c.bottom - y, 24)
  chartEl(c, s, c.M + 36, y + 28, inner(c) - 72, c.bottom - y - 56, { colors: reds(c, n), legend: n > 1 ? 'bottom' : 'none' })
}
/** A pie or doughnut: the heading across the top; in the outlined box the chart and its legend fill the left, and the right holds the largest share huge in red, its name, a rule and the takeaway. */
function pieGeo(c: Ctx, s: C<'chart'>) {
  const hh = Math.min(250, need(c, 'title', s.title, inner(c) * 0.8, 84) + 10)
  const y = c.M + hh + 40
  const cw = Math.round(inner(c) * 0.56)
  const rx = c.M + cw + 40, rw = c.W - c.M - 50 - rx
  return { hh, y, cw, rx, rw, th: need(c, 'body', s.takeaway, rw, 22) + 8 }
}
function pieRlb(c: Ctx, s: C<'chart'>, n: number) {
  const g = pieGeo(c, s)
  head(c, s.title, c.M, c.M, Math.round(inner(c) * 0.8), g.hh, 84, { valign: 'bottom' })
  const bh = c.bottom - g.y
  obox(c, c.M, g.y, inner(c), bh, 24)
  chartEl(c, s, c.M + 30, g.y + 26, g.cw, bh - 52, { colors: reds(c, n), legend: 'right' })
  shape(c, soft(c, 0.6), g.rx - 20, g.y + 40, 2, bh - 80, { decorative: true })
  const v = s.series[0]?.values ?? []
  const best = v.length ? v.indexOf(Math.max(...v)) : -1
  const figH = 170, labH = 60
  const block = (best >= 0 ? figH + labH + 40 : 0) + g.th
  let ty = g.y + Math.max(30, Math.round((bh - block) / 2))
  if (best >= 0) {
    text(c, 'metric', [para(withUnit(fmt(v[best]!), s.unit))], g.rx + 20, ty, g.rw, figH, 150, { color: R(c), valign: 'bottom', min: 60, lineHeight: 0.95 })
    ty += figH
    text(c, 'heading', [para(s.labels[best] ?? '')], g.rx + 20, ty + 6, g.rw, labH, 26, { color: R(c), min: 18, animate: false })
    ty += labH + 10
    rule(c, g.rx + 20, ty, g.rw * 0.5, 3)
    ty += 30
  }
  words(c, s.takeaway, g.rx + 20, ty, g.rw, Math.min(g.th, g.y + bh - 30 - ty), 22)
}
const chartFits = (c: Ctx, s: C<'chart'>) => {
  if (!wide(c)) return false
  if (s.chartType !== 'pie' && s.chartType !== 'doughnut') return need(c, 'body', s.takeaway, inner(c) - Math.round(inner(c) * 0.55) - 70, 20) <= 250
  const g = pieGeo(c, s)
  return g.th + 300 <= c.bottom - g.y - 60
}

/** One number: a giant red figure, what it counts under it, the context in small columns under thin rules; the slide's picture in a tall black-and-white arch on the right. */
function headlineGeo(c: Ctx, s: C<'big-number'>) {
  const aw = c.photo ? Math.round(c.W * 0.27) : 0
  const lw = (c.photo ? c.W - c.M - aw - 90 : c.W - c.M) - c.M
  const n = s.context.length
  const cw = n ? (lw - 40 * (n - 1)) / n : lw
  const ch = n ? Math.max(...s.context.map((t) => need(c, 'body', t, cw, 18))) + 30 : 0
  const lh = Math.min(200, need(c, 'heading', s.label, lw, 36) + 6)
  return { aw, lw, n, cw, ch, lh }
}
function bigNumberRlb(c: Ctx, s: C<'big-number'>) {
  const g = headlineGeo(c, s)
  if (c.photo) { const l = labelPic(c.photo.src, c.photo, 'a'); bw(c, l.pic, c.W - c.M - g.aw, c.M, g.aw, c.H - c.M, { clip: 'arch', colour: l.colour }) }
  let y = c.M
  if (s.title) { tiny(c, s.title, c.M, y, g.lw, 64); y += 80 }
  const foot = c.bottom - (g.n ? g.ch : 0)
  const vh = Math.min(400, foot - y - g.lh - (g.n ? 70 : 20))
  text(c, 'metric', [para(s.value)], c.M - 8, y, g.lw, vh, 330, { color: R(c), valign: 'bottom', min: 90, lineHeight: 0.9, weight: 800 })
  y += vh + 16
  text(c, 'heading', [para(s.label)], c.M, y, g.lw, g.lh, 36, { color: R(c), min: 24 })
  s.context.forEach((t, i) => {
    const x = c.M + i * (g.cw + 40)
    rule(c, x, foot, g.cw, 2)
    words(c, t, x, foot + 22, g.cw, g.ch - 22, 18, { animate: false })
  })
}
const bigNumberFits = (c: Ctx, s: C<'big-number'>) => {
  if (!wide(c)) return false
  const g = headlineGeo(c, s)
  return c.bottom - c.M - (s.title ? 80 : 0) - g.ch - g.lh - 70 >= 200 && (!s.title || need(c, 'caption', s.title, g.lw, 18) <= 64)
}

function launchGeo(c: Ctx, s: C<'timeline'>) {
  const n = s.steps.length
  const cw = inner(c) / n
  const hh = Math.min(250, need(c, 'title', s.title, inner(c) * 0.62, 92) + 10)
  const ph = 76, nh = 120
  const dh = Math.max(...s.steps.map((st) => need(c, 'body', st.detail, cw - 36, 20)))
  const labelOk = s.steps.every((st) => need(c, 'caption', st.label, cw - 56, 18) <= ph - 12)
  return { n, cw, hh, ph, nh, dh, labelOk, room: c.bottom - (c.M + hh + 50 + nh + ph + 30) }
}
/** The launch: each step's number huge in red over an outlined pill holding its name, the pills strung on a thin red line across the slide, the step's words under each; the heading at the top left. */
function timelineRlb(c: Ctx, s: C<'timeline'>) {
  const g = launchGeo(c, s)
  head(c, s.title, c.M, c.M, Math.round(inner(c) * 0.62), g.hh, 92)
  const ny = c.M + g.hh + 50 + Math.round(Math.max(0, g.room - g.dh - 20) * 0.45)
  const ly = ny + g.nh
  rule(c, c.M - 20, ly + g.ph / 2 - 1.5, inner(c) + 40)
  shape(c, R(c), c.W - c.M + 4, ly + g.ph / 2 - 13, 22, 26, { shape: 'triangle', rotation: 90, decorative: true })
  s.steps.forEach((st, i) => {
    const x = c.M + i * g.cw
    const pw = g.cw - 28
    text(c, 'metric', [para(n2(i))], x + 14, ny, pw, g.nh - 10, 110, { color: R(c), align: 'center', valign: 'bottom', min: 48, lineHeight: 0.9, animate: false })
    shape(c, c.bodyBg, x + 14, ly, pw, g.ph, { radius: g.ph / 2, stroke: R(c), strokeWidth: 3, animate: 'card' })
    text(c, 'caption', [para(st.label)], x + 28, ly + 6, pw - 28, g.ph - 12, 18, { color: R(c), uppercase: true, tracking: 1, weight: 700, min: 16, align: 'center', valign: 'middle', animate: false })
    words(c, st.detail, x + 18, ly + g.ph + 30, g.cw - 36, c.bottom - (ly + g.ph + 30), 20, { align: 'center' })
  })
}
const timelineFits = (c: Ctx, s: C<'timeline'>) => wide(c) && launchGeo(c, s).labelOk && launchGeo(c, s).dh <= launchGeo(c, s).room

export const PRODUCT: R5Set = {
  variants: {
    pillars: { 'rlb-priorities': { draw: pillarsRlb, fits: pillarsFits } },
    comparison: { 'rlb-values': { draw: comparisonRlb, fits: comparisonFits } },
    'split-image-text': { 'rlb-insight': { draw: splitRlb, fits: splitFits } },
    team: { 'rlb-personas': { draw: teamRlb, fits: teamFits } },
    matrix: { 'rlb-position': { draw: matrixRlb, fits: matrixFits } },
    table: { 'rlb-range': { draw: tableRlb, fits: wide } },
    metrics: { 'rlb-figures': { draw: metricsRlb, fits: metricsFits } },
    chart: { 'rlb-chart': { draw: chartRlb, fits: chartFits } },
    'big-number': { 'rlb-headline': { draw: bigNumberRlb, own: true, fits: bigNumberFits } },
    timeline: { 'rlb-launch': { draw: timelineRlb, fits: timelineFits } },
  },
  covers: { 'rlb-label': { draw: coverLabel, fits: wide } },
}
