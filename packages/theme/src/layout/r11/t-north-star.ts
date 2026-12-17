import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { contrastRatio, fmt, inner, mix, n2, pal, para, picture, shape, solid, text, textNeed, withUnit, type Ctx, type Cover, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 11, Strategy (free download, 2026-12-17): NORTH STAR (dark)  nst-*  a strategy and vision deck on midnight indigo.
 *  · the signature: a warm-gold FOUR-POINT STAR (the north star) that marks every heading and crowns the key figure, and CONSTELLATION LINES (thin lines joining small star
 *    nodes) that tie the goals of each slide together: the agenda is a route of stars, the figures hang from a constellation, the roadmap climbs to the gold star.
 *  · a sparse star field in the empty sky of each slide, an elegant serif for headings, indigo cards capped by a star, pictures that fade into the night.
 * Every word and figure comes from the slide's own content; decorations carry no words. All need a wide (16:9) canvas; elsewhere the slide type's default is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
type Pt = readonly [number, number]
const wide = (c: Ctx) => c.W >= c.H * 1.6
const ink = (c: Ctx) => pal(c).textPrimary
const isDarkBg = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
/** the warm gold of the north star: the design's accent when it shows on the ground, else its other colours, else the ink */
const gold = (c: Ctx) => [pal(c).accent, pal(c).secondary, pal(c).primary].find((x) => contrastRatio(x, c.bodyBg) >= 3) ?? ink(c)
/** the cool starlight of the small stars and nodes */
const starlight = (c: Ctx) => (contrastRatio(pal(c).primary, c.bodyBg) >= 3 ? pal(c).primary : ink(c))
/** supporting text: readable on the ground and on the indigo cards */
const quiet = (c: Ctx) => mix(ink(c), c.bodyBg, 0.28)
/** the indigo of the cards: a step of starlight into the ground */
const panel = (c: Ctx) => mix(c.bodyBg, starlight(c), isDarkBg(c) ? 0.1 : 0.08)
/** constellation lines */
const lineC = (c: Ctx) => mix(c.bodyBg, starlight(c), 0.45)
/** quiet rules */
const rule = (c: Ctx) => mix(c.bodyBg, starlight(c), 0.24)
/** the gold as a fill that holds text */
const goldFill = (c: Ctx) => solid(gold(c))
const onGold = (c: Ctx) => { const f = goldFill(c); return ['#0B0F1A', mix(c.bodyBg, '#000000', 0.2), '#FFFFFF'].find((x) => contrastRatio(x, f) >= 4.5) ?? (contrastRatio('#0B0F1A', f) >= contrastRatio('#FFFFFF', f) ? '#0B0F1A' : '#FFFFFF') }
/** the parts of a subtitle written with separators ("Strategy 2027–2030 · Meridian Learning") */
const parts = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)

// ─────────────────────────── the signature ───────────────────────────

/** a small deterministic random stream (the star field is the same every time a slide is drawn) */
function rng(seed: string) {
  let h = 2166136261
  for (const ch of seed) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10007) / 10007 }
}
/** z for decorations: behind everything else on the slide */
const dz = (c: Ctx) => -80 + c.els.filter((e) => e.decorative).length

/** The four-point star: long vertical rays, slim waist. A real PowerPoint shape (a free polygon). With `glow`, soft see-through circles behind it. */
const STAR: [number, number][] = [[0.5, 0], [0.565, 0.435], [1, 0.5], [0.565, 0.565], [0.5, 1], [0.435, 0.565], [0, 0.5], [0.435, 0.435]]
function star(c: Ctx, cx: number, cy: number, r: number, color: string, o: { glow?: boolean; opacity?: number; animate?: boolean; back?: boolean } = {}) {
  if (o.glow) for (const [k, a] of [[2.3, 0.07], [1.45, 0.11], [0.85, 0.17]] as const) shape(c, color, cx - r * k, cy - r * k, 2 * r * k, 2 * r * k, { shape: 'ellipse', opacity: a, decorative: true, ...(o.back ? { z: dz(c) } : {}) })
  const hr = r * 1.3
  shape(c, color, cx - r, cy - hr, 2 * r, 2 * hr, { shape: 'polygon', points: STAR, opacity: o.opacity ?? 1, decorative: true, ...(o.back ? { z: dz(c) } : {}), ...(o.animate ? { animate: 'accent' as const } : {}) })
}
/** a constellation node: a small round star with a faint halo */
function node(c: Ctx, cx: number, cy: number, color: string, r = 7) {
  shape(c, color, cx - r * 2.4, cy - r * 2.4, r * 4.8, r * 4.8, { shape: 'ellipse', opacity: 0.16, decorative: true })
  shape(c, color, cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', decorative: true })
}
/** a constellation line from one point to another (a thin turned bar: PowerPoint keeps it as one editable shape) */
function seg(c: Ctx, a: Pt, b: Pt, color: string, th = 3, opacity = 1) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  if (len < 2) return
  shape(c, color, (a[0] + b[0]) / 2 - len / 2, (a[1] + b[1]) / 2 - th / 2, len, th, { rotation: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, radius: th / 2, opacity, decorative: true })
}
/** a path of constellation lines */
const path = (c: Ctx, pts: readonly Pt[], color: string, th = 3, opacity = 1) => { for (let i = 0; i < pts.length - 1; i++) seg(c, pts[i]!, pts[i + 1]!, color, th, opacity) }
/** The star field: small dots of starlight (a few as tiny four-point stars) scattered in the given empty zones of the slide, behind everything. */
function field(c: Ctx, seed: string, zones: readonly (readonly [number, number, number, number])[], density = 1) {
  const r = rng(seed)
  const col = ink(c)
  for (const [x, y, w, h] of zones) {
    if (w < 40 || h < 40) continue
    const n = Math.max(3, Math.round(((w * h) / 30000) * density))
    for (let i = 0; i < n; i++) {
      const s = 4 + Math.round(r() * 4)
      const px = Math.round(x + r() * Math.max(1, w - s)), py = Math.round(y + r() * Math.max(1, h - s))
      if (r() < 0.1) star(c, px, py, 7 + Math.round(r() * 4), col, { opacity: 0.5, back: true })
      else shape(c, col, px, py, s, s, { shape: 'ellipse', opacity: Math.round((0.2 + r() * 0.42) * 100) / 100, decorative: true, z: dz(c) })
    }
  }
}

/** small spaced capitals (a kicker, a column name) */
const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, o.size ?? 16, { color: o.color ?? quiet(c), uppercase: true, tracking: 3, weight: 700, min: 14, animate: false, align: o.align ?? 'left', valign: o.valign ?? 'top' })

/** The heading of every content slide: the gold north star (and the kicker beside it, when the content gives one), then the title in the serif. Returns the y under it. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; kicker?: string | undefined; maxH?: number } = {}): number {
  star(c, x + 14, y + 16, 13, gold(c), { glow: true, animate: true })
  if (o.kicker) caps(c, o.kicker, x + 46, y, w - 46, 32, { color: gold(c), valign: 'middle', size: 17 })
  const top = y + 54
  const size = o.size ?? 60
  const ps = [para(title)]
  const h = Math.round(Math.min(o.maxH ?? size * 2.5, Math.max(size * 1.2, textNeed(c, 'title', ps, w, size) * 1.05 + 4)))
  text(c, 'title', ps, x, top, w, h, size, { weight: 500, tracking: 0, lineHeight: 1.1, min: 40, valign: 'top' })
  return top + h
}
/** a sub-heading in the serif */
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 26, { weight: 600, uppercase: false, tracking: 0, min: 20, animate: false, valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.color ? { color: o.color } : {}) })
/** body text */
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center' | 'right'; byParagraph?: boolean; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 20, { min: o.min ?? 18, animate: o.byParagraph ? undefined : false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.byParagraph ? { byParagraph: true } : {}), ...(o.weight ? { weight: o.weight } : {}) })
/** a small note (under a figure, inside a card) */
const note = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { align?: 'left' | 'center'; color?: string } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, 20, { min: 16, animate: false, color: o.color ?? quiet(c), valign: 'top', align: o.align ?? 'left' })
const hair = (c: Ctx, x: number, y: number, w: number, color?: string) => shape(c, color ?? rule(c), x, y, w, 2, { animate: false })

/** the slide's picture fading into the night at its inner edge (`side` is where it sits); a split slide passes its own picture */
function nightPhoto(c: Ctx, x: number, y: number, w: number, h: number, side: 'left' | 'right', split?: C<'split-image-text'>, radius = 0) {
  const g = c.bodyBg.slice(0, 7)
  const overlay = side === 'right' ? { from: `${g}FF`, to: `${g}14`, angle: 90, opacity: 1 } : { from: `${g}14`, to: `${g}FF`, angle: 90, opacity: 1 }
  if (split) {
    c.els.push({ type: 'image', id: c.id(), x, y, width: w, height: h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, alt: split.imageAlt, fit: 'cover', clip: 'none', prompt: split.imagePrompt, ...(radius ? { radius } : {}), ...(split.imageUrl ? { src: split.imageUrl } : {}), ...(split.imageAttribution ? { attribution: split.imageAttribution } : {}), animation: { type: 'zoom' as const, delay: 0, duration: 700 } } as never)
    return true
  }
  if (!c.photo) return false
  picture(c, c.photo, x, y, w, h, { kb: false, radius, overlay })
  // the faded edge meets the ground with no seam
  shape(c, c.bodyBg, side === 'right' ? x - 4 : x + w - 4, y, 8, h, { decorative: true })
  return true
}

// ═══════════════════════════ COVERS ═══════════════════════════

/** the little dipper over the picture: six starlight stars on lines, ending in the big gold north star (decoration only: no words) */
function dipper(c: Ctx, x: number, y: number, w: number, h: number) {
  const P = (fx: number, fy: number): Pt => [Math.round(x + fx * w), Math.round(y + fy * h)]
  const polaris = P(0.16, 0.12)
  const handle = [P(0.36, 0.26), P(0.52, 0.3), P(0.66, 0.44)]
  const bowl = [P(0.68, 0.68), P(0.9, 0.74), P(0.88, 0.5)]
  const col = ink(c)
  path(c, [polaris, ...handle, ...bowl, handle[2]!], col, 3, 0.5)
  ;[...handle, ...bowl].forEach((p, i) => star(c, p[0], p[1], [10, 8, 11, 12, 9, 10][i]!, col, { opacity: 0.92 }))
  star(c, polaris[0], polaris[1], 52, gold(c), { glow: true, animate: true })
}

/** Title: the gold kicker by a small star, the name very large in the serif, the line under it, the organisation at the foot over a short gold rule; the picture on the right
 *  fading into the night with the little dipper and its gold north star drawn over the sky. */
function coverTitle(c: Ctx, s: Cover) {
  const pw = c.photo ? Math.round(c.W * 0.46) : 0
  const has = nightPhoto(c, c.W - pw, 0, pw, c.H, 'right')
  const x = c.M, w = c.W - (has ? pw : Math.round(c.W * 0.4)) - c.M - 40
  field(c, s.title, [[x + w * 0.55, 24, w * 0.45, c.M + 10], [x, c.H - c.M + 20, w, c.M - 40]], 0.9)
  dipper(c, c.W - (has ? pw : Math.round(c.W * 0.4)) + 20, c.M + 20, (has ? pw : Math.round(c.W * 0.4)) - c.M - 20, c.H * 0.55)
  const ps = parts(s.subtitle)
  const kicker = ps.length >= 2 && ps[0]!.length <= 48 ? ps[0]! : ''
  const line = ps.length >= 2 ? ps[1]! : ps[0] ?? ''
  const foot = ps.length >= 3 ? ps.slice(2) : []
  let y = c.M + 40
  if (kicker) { star(c, x + 14, y + 17, 14, gold(c), { glow: true }); caps(c, kicker, x + 48, y, w - 48, 34, { color: gold(c), size: 18, valign: 'middle' }) }
  y += 84
  const tps = [para(s.title)]
  const th = Math.round(Math.min(420, Math.max(150, textNeed(c, 'title', tps, w, 112) * 1.04 + 6)))
  text(c, 'title', tps, x, y, w, th, 112, { weight: 500, tracking: -1, lineHeight: 1.04, valign: 'top', min: 56 })
  if (line) body(c, [para(line)], x, y + th + 26, w * 0.92, 130, { size: 22, color: quiet(c), min: 20 })
  if (foot.length) {
    shape(c, gold(c), x, c.bottom - 74, 72, 4, { radius: 2, animate: 'accent' })
    const [first, ...rest] = foot
    text(c, 'caption', [{ runs: [{ text: first!, bold: true, color: ink(c) }, ...(rest.length ? [{ text: ` · ${rest.join(' · ')}`, color: quiet(c) }] : [])] }], x, c.bottom - 50, w, 50, 20, { min: 16, valign: 'bottom', animate: false })
  }
}

/** Section: the gold star large in the middle with a short constellation either side, the section name centred under it in the serif, its line under that. */
function coverSection(c: Ctx, s: Cover) {
  field(c, s.title, [[c.M, 30, c.W - 2 * c.M, c.H * 0.2], [c.M, c.H * 0.8, c.W - 2 * c.M, c.H * 0.18]], 0.8)
  const cx = c.W / 2, cy = Math.round(c.H * 0.27)
  const L: Pt[] = [[cx - 520, cy + 40], [cx - 330, cy - 30], [cx - 150, cy + 10]]
  const R: Pt[] = [[cx + 150, cy + 10], [cx + 340, cy + 60], [cx + 540, cy - 10]]
  path(c, [...L, [cx, cy]], lineC(c))
  path(c, [[cx, cy], ...R], lineC(c))
  ;[...L, ...R].forEach((p) => node(c, p[0], p[1], starlight(c), 7))
  star(c, cx, cy, 62, gold(c), { glow: true, animate: true })
  const w = inner(c) * 0.8, x = (c.W - w) / 2
  const ps = [para(s.title)]
  const th = Math.round(Math.min(300, Math.max(120, textNeed(c, 'title', ps, w, 96) * 1.04 + 6)))
  const ty = cy + 140
  text(c, 'title', ps, x, ty, w, th, 96, { weight: 500, lineHeight: 1.06, align: 'center', valign: 'top', min: 48 })
  if (s.subtitle) body(c, [para(s.subtitle)], x + w * 0.1, ty + th + 24, w * 0.8, Math.max(60, c.bottom - (ty + th + 24)), { size: 24, align: 'center' })
}

/** Closing: the picture on the left fading into the night; on the right the gold star with a trail of stars, the closing words large in the serif, the contact lines as rows
 *  (a gold label over each value when it has one) under a rule. */
function coverClosing(c: Ctx, s: Cover) {
  const pw = c.photo ? Math.round(c.W * 0.38) : 0
  const has = nightPhoto(c, 0, 0, pw, c.H, 'left')
  const x = has ? pw + 96 : c.M + inner(c) * 0.08, w = c.W - c.M - x
  field(c, s.title, [[x + 360, 20, w - 360, c.M + 30]], 0.9)
  const sx = x + 46, sy = c.M + 70
  const trail: Pt[] = [[sx, sy], [x + 250, c.M + 30], [x + 420, c.M + 100], [x + 620, c.M + 46]]
  path(c, trail, lineC(c))
  trail.slice(1).forEach((p, i) => star(c, p[0], p[1], [9, 11, 8][i]!, starlight(c)))
  star(c, sx, sy, 44, gold(c), { glow: true, animate: true })
  const ps = parts(s.subtitle).slice(0, 4)
  const rowH = 76
  const fh = ps.length * rowH
  const ty = c.M + 180
  const room = c.bottom - (fh ? fh + 50 : 0) - ty
  text(c, 'title', [para(s.title)], x, ty, w, room, 120, { weight: 500, tracking: -1, lineHeight: 1.04, valign: 'middle', min: 56 })
  if (!ps.length) return
  const y0 = c.bottom - fh
  hair(c, x, y0 - 26, w)
  ps.forEach((p, i) => {
    const y = y0 + i * rowH
    const m = p.match(/^([^:]{2,22}):\s+(.+)$/)
    if (m) {
      caps(c, m[1]!, x, y, 260, rowH, { color: gold(c), valign: 'middle' })
      body(c, [para(m[2]!)], x + 280, y, w - 280, rowH, { size: 22, color: ink(c), valign: 'middle', min: 18 })
    } else body(c, [para(p)], x, y, w, rowH, { size: 22, color: ink(c), valign: 'middle', min: 18 })
  })
}

function coverNst(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The agenda as a route of stars: a zigzag constellation down the right, one node per item with its name in the serif and its note under it, ending in the gold star. The heading on the left over a patch of sky. */
function agendaNst(c: Ctx, s: C<'agenda'>) {
  const lw = inner(c) * 0.34
  const y1 = head(c, s.title, c.M, c.M + 10, lw, { size: 64, maxH: 330 })
  field(c, s.title, [[c.M, y1 + 70, lw - 60, c.bottom - y1 - 70]], 0.8)
  const n = s.items.length
  const bx = c.M + inner(c) * 0.42, right = c.W - c.M
  const top = c.M + 10
  const rh = Math.min(136, (c.bottom - top) / n)
  const y0 = Math.round(top + (c.bottom - top - rh * n) / 2)
  const hasDetail = s.items.some((it) => it.detail) && rh >= 96
  const pts: Pt[] = s.items.map((_, i) => [bx + 22 + (i % 2 ? 48 : 0), Math.round(y0 + i * rh + (hasDetail ? rh * 0.34 : rh / 2))])
  path(c, pts, lineC(c))
  const tx = bx + 140, tw = right - tx
  s.items.forEach((it, i) => {
    const [nx, ny] = pts[i]!
    const last = i === n - 1
    if (last) star(c, nx, ny, 22, gold(c), { glow: true, animate: true })
    else node(c, nx, ny, starlight(c), 8)
    const y = y0 + i * rh
    if (hasDetail) {
      const lh = Math.round(rh * 0.58)
      sub(c, it.label, tx, y, tw, lh, { size: 30, valign: 'middle', ...(last ? { color: gold(c) } : {}) })
      if (it.detail) body(c, [para(it.detail)], tx, y + lh - 4, tw, rh - lh, { size: 18, min: 16 })
    } else sub(c, it.label, tx, y, tw, rh, { size: 30, valign: 'middle', ...(last ? { color: gold(c) } : {}) })
  })
}

/** The figures hang from a constellation: a star over each indigo card at a different height, joined by lines, a thread down to the card; the value large in the serif (the first in gold), its name and note at the card's foot. */
function metricsNst(c: Ctx, s: C<'metrics'>) {
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.72)
  field(c, s.title, [[c.M + inner(c) * 0.76, c.M - 30, inner(c) * 0.24, 150]])
  const n = s.metrics.length
  const gap = 28
  const cw = (inner(c) - gap * (n - 1)) / n
  const pad = 36
  const lh = Math.min(100, Math.max(...s.metrics.map((m) => textNeed(c, 'heading', [para(m.label)], cw - 2 * pad, 28))) + 8)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(130, Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'caption', [para(m.detail)], cw - 2 * pad, 20) : 0))) + 8) : 0
  const need = pad + 120 + 40 + lh + (dh ? 10 + dh : 0) + pad
  const ch = Math.min(c.bottom - y0 - 170, Math.max(need, 400))
  const top = c.bottom - ch
  const lift = [80, 140, 60, 118]
  const stars: Pt[] = s.metrics.map((_, i) => [Math.round(c.M + i * (cw + gap) + cw / 2), top - Math.min(lift[i % 4]!, top - y0 - 30)])
  path(c, stars, lineC(c))
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + gap)
    const [sx, sy] = stars[i]!
    shape(c, rule(c), sx - 1, sy, 2, top - sy, { decorative: true })
    shape(c, panel(c), x, top, cw, ch, { radius: 14, animate: 'card' })
    if (i === 0) star(c, sx, sy, 20, gold(c), { glow: true, animate: true })
    else star(c, sx, sy, 12, starlight(c))
    text(c, 'metric', [para(m.value)], x + pad, top + pad, cw - 2 * pad, 120, 84, { weight: 600, tracking: -1, valign: 'middle', min: 40, ...(i === 0 ? { color: gold(c) } : {}) })
    const ly = top + ch - pad - (dh ? dh + 10 : 0) - lh
    hair(c, x + pad, ly - 20, Math.min(90, cw - 2 * pad), mix(panel(c), gold(c), 0.6))
    sub(c, m.label, x + pad, ly, cw - 2 * pad, lh, { size: 28 })
    if (m.detail) note(c, m.detail, x + pad, ly + lh + 10, cw - 2 * pad, dh)
  })
}

const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
/** a chart figure with its unit: the chart's own, else a short unit in brackets at the end of its title ("(M)" gives "5 M") */
function reading(s: C<'chart'>, x: number): string {
  if (s.unit) return withUnit(fmt(x), s.unit)
  const u = s.title.match(/\(([^(),]{1,10})\)\s*$/)?.[1]?.trim()
  if (!u) return fmt(x)
  const cur = u.match(/^([₹$€£])\s*(.*)$/)
  return cur ? `${cur[1]}${fmt(x)}${cur[2] ? ` ${cur[2]}` : ''}` : `${fmt(x)} ${u}`
}
/** The chart on the left in starlight with its one gold mark (the last bar: the goal); at the right an indigo card capped by the gold star, with the goal's figure and the takeaway. */
function chartNst(c: Ctx, s: C<'chart'>) {
  const range = !isPie(s) && s.labels.length > 1 ? `${s.labels[0]} → ${s.labels[s.labels.length - 1]}` : undefined
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.86, { kicker: range && range.length <= 48 ? range : undefined }) + 40
  field(c, s.title, [[c.M + inner(c) * 0.6, c.M - 40, inner(c) * 0.4, 90]])
  const cw = Math.round(inner(c) * 0.62)
  const single = (s.chartType === 'bar' || s.chartType === 'line' || s.chartType === 'area') && s.series.length === 1
  const v = s.series[0]?.values ?? []
  const soft = mix(c.bodyBg, starlight(c), 0.55)
  let colors: string[]
  let highlight: string[] | undefined
  if (single && s.chartType === 'bar') { colors = [soft, gold(c)]; const at = Math.min(v.length, s.labels.length) - 1; highlight = at >= 0 ? [s.labels[at]!] : undefined }
  else if (isPie(s)) { const big = v.indexOf(Math.max(...v)); colors = s.labels.map((_, i) => (i === big ? gold(c) : mix(c.bodyBg, starlight(c), [0.75, 0.5, 0.35, 0.62, 0.42, 0.28][i % 6]!))) }
  else colors = s.series.map((_, i) => (i === 0 ? gold(c) : mix(c.bodyBg, starlight(c), [0.75, 0.5, 0.35][(i - 1) % 3]!)))
  const n = isPie(s) ? s.labels.length : s.series.length
  c.els.push({ type: 'chart', id: c.id(), x: c.M, y: y0, width: cw, height: c.bottom - y0, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), colors, legend: n > 1 ? 'bottom' : 'none', ...(highlight ? { highlight } : {}), animation: { type: 'zoom', delay: 200, duration: 700 } } as never)
  // the card: the reading of the chart, under the star
  const px = c.M + cw + 60, pw = c.W - c.M - px, py = y0 + 24
  shape(c, panel(c), px, py, pw, c.bottom - py, { radius: 16, animate: 'card' })
  star(c, px + pw / 2, py, 24, gold(c), { glow: true, animate: true })
  const pad = 40, ix = px + pad, iw = pw - 2 * pad
  const at = isPie(s) ? v.indexOf(Math.max(...v)) : Math.min(v.length, s.labels.length) - 1
  let y = py + 70
  if (at >= 0 && v[at] !== undefined) {
    const cap = isPie(s) ? (s.labels[at] ?? '') : [s.labels[at] ?? '', s.series.length > 1 ? s.series[0]!.name : ''].filter(Boolean).join(' · ')
    caps(c, cap, ix, y, iw, 32, { align: 'center' })
    text(c, 'metric', [para(reading(s, v[at]!))], ix, y + 38, iw, 120, 96, { weight: 600, tracking: -1, valign: 'middle', align: 'center', min: 40, color: gold(c) })
    y += 38 + 120 + 28
    hair(c, ix + iw / 2 - 45, y, 90, mix(panel(c), gold(c), 0.6))
    y += 34
  }
  body(c, [para(s.takeaway)], ix, y, iw, c.bottom - pad - y, { size: 22, color: ink(c), align: 'center', min: 18 })
}

/** the cell in gold: the goal column (a header with a year, "goal", "target" or "plan") of the total row, else of the first row */
function goldCell(s: C<'table'>): { row: number; column: number } | null {
  if (s.header.length < 2 || !s.rows.length) return null
  const cols = s.header.map((h, i) => ({ h, i })).filter(({ i }) => i > 0)
  const col = [...cols].reverse().find(({ h }) => /goal|target|plan|forecast|ambition/i.test(h)) ?? [...cols].reverse().find(({ h }) => /\b(19|20)\d\d\b/.test(h))
  if (!col) return null
  const total = s.rows.findIndex((r) => /^(total|overall|all)\b/i.test((r[0] ?? '').trim()))
  const row = total >= 0 ? total : 0
  return (s.rows[row]?.[col.i] ?? '').trim() ? { row, column: col.i } : null
}
/** A star chart's legend: the table on open rows under an indigo header band with gold column names, one gold cell (the goal), the heading's star above. */
function tableNst(c: Ctx, s: C<'table'>) {
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.74) + 48
  field(c, s.title, [[c.M + inner(c) * 0.78, c.M - 30, inner(c) * 0.22, 150]])
  const room = c.bottom - y0
  const shares = s.header.map((_, i) => (i === 0 ? (s.header.length > 3 ? 1.6 : 1.25) : 1))
  const t = fitTable(c, s.header, s.rows, inner(c), room, { max: 36, min: 20, weights: shares })
  const y = y0 + Math.round(Math.max(0, room - t.h) * 0.3)
  const hl = goldCell(s)
  c.els.push({ type: 'table', id: c.id(), x: c.M, y, width: inner(c), height: t.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: t.f, columnWidths: t.shares, headerFill: panel(c), headerColor: gold(c), rowFill: 'none', altRowFill: mix(c.bodyBg, starlight(c), 0.045), textColor: ink(c), borderColor: rule(c), ...(hl ? { highlights: [{ ...hl, fill: goldFill(c) }] } : {}), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** The roadmap climbs to the north star: one star per step on a rising constellation, a dotted thread from each down to its column (a rule, the step's name in the serif, its note); the last step is the gold star. */
function timelineNst(c: Ctx, s: C<'timeline'>) {
  const n = s.steps.length
  const kicker = `${s.steps[0]!.label.split(/\s+[·|–-]\s+/)[0]} → ${s.steps[n - 1]!.label.split(/\s+[·|–-]\s+/)[0]}`
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.72, { kicker: kicker.length <= 40 ? kicker : undefined })
  field(c, s.title, [[c.M + inner(c) * 0.76, c.M - 30, inner(c) * 0.24, 150]])
  const gap = 36
  const cw = (inner(c) - gap * (n - 1)) / n
  const lh = Math.min(96, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 8, 26))) + 8)
  const dh = Math.min(240, Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 8, 22))) + 10)
  const colTop = c.bottom - (24 + lh + 12 + dh)
  const bandTop = y0 + 70, bandBot = Math.max(bandTop + 120, colTop - 80)
  const pts: Pt[] = s.steps.map((_, i) => [Math.round(c.M + i * (cw + gap) + 30), Math.round(bandBot - ((bandBot - bandTop) * i) / Math.max(1, n - 1))])
  path(c, pts, lineC(c))
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gap)
    const [nx, ny] = pts[i]!
    const last = i === n - 1
    // the dotted thread down to the column
    for (let dy = ny + (last ? 50 : 22); dy < colTop - 14; dy += 18) shape(c, rule(c), nx - 1, dy, 3, 8, { decorative: true })
    if (last) star(c, nx, ny, 28, gold(c), { glow: true, animate: true })
    else star(c, nx, ny, 12, starlight(c))
    hair(c, x, colTop, cw, last ? mix(c.bodyBg, gold(c), 0.7) : rule(c))
    sub(c, st.label, x, colTop + 24, cw - 8, lh, { size: 26, ...(last ? { color: gold(c) } : {}) })
    body(c, [para(st.detail)], x, colTop + 24 + lh + 12, cw - 8, dh, { size: 22, min: 16 })
  })
}

/** The steps as a row of starlit rings joined by constellation lines (a small star midway), a serif numeral in each ring, the last ring filled gold; the step's name and note centred under it. */
function processNst(c: Ctx, s: C<'process'>) {
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.72)
  field(c, s.title, [[c.M + inner(c) * 0.76, c.M - 30, inner(c) * 0.24, 150]])
  const n = s.steps.length
  const gap = 40
  const cw = (inner(c) - gap * (n - 1)) / n
  const D = 150
  const lh = Math.min(96, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 20, 30))) + 8)
  const dh = Math.min(260, Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 20, 22))) + 10)
  const blockH = D + 44 + lh + 10 + dh
  const ry = Math.round(y0 + 60 + Math.max(0, (c.bottom - y0 - 60 - blockH) * 0.4))
  const cy = ry + D / 2
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gap)
    const cx = x + cw / 2
    const last = i === n - 1
    if (i < n - 1) {
      const a: Pt = [cx + D / 2 + 14, cy], b: Pt = [cx + cw + gap - D / 2 - 14, cy]
      seg(c, a, b, lineC(c))
      star(c, (a[0] + b[0]) / 2, cy, 9, starlight(c))
    }
    if (last) {
      shape(c, gold(c), cx - D / 2 - 26, cy - D / 2 - 26, D + 52, D + 52, { shape: 'ellipse', opacity: 0.12, decorative: true })
      shape(c, goldFill(c), cx - D / 2, ry, D, D, { shape: 'ellipse', animate: 'card' })
    } else shape(c, starlight(c), cx - D / 2, ry, D, D, { shape: 'ring', strokeWidth: 3, animate: 'card' })
    text(c, 'metric', [para(n2(i))], cx - D / 2, ry, D, D, 52, { weight: 500, align: 'center', valign: 'middle', min: 32, animate: false, color: last ? onGold(c) : ink(c) })
    sub(c, st.label, x + 10, ry + D + 44, cw - 20, lh, { size: 30, align: 'center', ...(last ? { color: gold(c) } : {}) })
    body(c, [para(st.detail)], x + 10, ry + D + 44 + lh + 10, cw - 20, dh, { size: 22, align: 'center', min: 16 })
  })
}

/** One figure very large in gold beside the big north star, what it is under it, the context as lines each led by a small star; the picture on the right fading into the night. */
function bigNumberNst(c: Ctx, s: C<'big-number'>) {
  const pw = c.photo ? Math.round(c.W * 0.36) : 0
  const has = nightPhoto(c, c.W - pw, 0, pw, c.H, 'right')
  const x = c.M, w = c.W - (has ? pw + 70 : c.M) - c.M
  const y0 = s.title ? head(c, s.title, x, c.M + 10, w * 0.92, { size: 52 }) + 6 : c.M + 30
  field(c, s.value, [[x + w * 0.62, c.M - 30, w * 0.38, 140]])
  const n = s.context.length
  const rowH = 78
  const ctxH = n ? n * rowH : 0
  const labelH = Math.min(120, textNeed(c, 'body', [para(s.label)], w * 0.92, 24) + 12)
  const vh = Math.max(160, c.bottom - ctxH - (n ? 34 : 0) - labelH - 14 - y0)
  star(c, x + 62, y0 + vh * 0.55, 54, gold(c), { glow: true, animate: true })
  text(c, 'metric', [para(s.value)], x + 160, y0, w - 160, vh, 220, { weight: 600, tracking: -3, valign: 'middle', min: 80, color: gold(c), lineHeight: 1 })
  body(c, [para(s.label)], x, y0 + vh + 14, w * 0.92, labelH, { size: 24, color: ink(c), min: 20 })
  if (!n) return
  const top = c.bottom - ctxH
  s.context.forEach((t, i) => {
    const y = top + i * rowH
    hair(c, x, y, w)
    star(c, x + 12, y + rowH / 2 + 2, 9, starlight(c))
    body(c, [para(t)], x + 44, y + 6, w - 44, rowH - 8, { size: 20, color: ink(c), valign: 'middle', min: 16 })
  })
}

/** The pillars as indigo cards threaded on one constellation line, each crowned by a star sitting on its top edge (the first in gold): a serif numeral, the name, its line. The intro beside the heading. */
function pillarsNst(c: Ctx, s: C<'pillars'>) {
  const tw = inner(c) * (s.intro ? 0.52 : 0.72)
  const y0 = head(c, s.title, c.M, c.M + 10, tw)
  if (s.intro) body(c, [para(s.intro)], c.M + inner(c) * 0.58, c.M + 64, inner(c) * 0.42, 190, { size: 20 })
  else field(c, s.title, [[c.M + inner(c) * 0.76, c.M - 30, inner(c) * 0.24, 150]])
  const n = s.pillars.length
  const gap = 36
  const cw = (inner(c) - gap * (n - 1)) / n
  const pad = 40
  const hh = Math.min(110, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 2 * pad, 30))) + 8)
  const dh = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 2 * pad, 22))) + 12
  const minTop = Math.max(y0 + 90, c.M + 300)
  const h = Math.min(c.bottom - minTop, Math.max(380, 136 + hh + 14 + dh + pad + 20))
  const top = Math.round(minTop + (c.bottom - minTop - h) * 0.45)
  // the thread through the stars, behind the cards (it shows in the gaps)
  seg(c, [c.M + cw / 2, top], [c.M + (n - 1) * (cw + gap) + cw / 2, top], lineC(c))
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    shape(c, panel(c), x, top, cw, h, { radius: 16, animate: 'card' })
    if (i === 0) star(c, x + cw / 2, top, 24, gold(c), { glow: true, animate: true })
    else star(c, x + cw / 2, top, 15, starlight(c))
    text(c, 'metric', [para(n2(i))], x + pad, top + 52, 140, 70, 52, { weight: 500, align: 'left', valign: 'top', min: 30, animate: false, color: i === 0 ? gold(c) : mix(ink(c), panel(c), 0.45) })
    sub(c, p.heading, x + pad, top + 136, cw - 2 * pad, hh, { size: 30 })
    body(c, [para(p.detail)], x + pad, top + 136 + hh + 14, cw - 2 * pad, h - (136 + hh + 14) - pad, { size: 22 })
  })
}

/** From → to: the left side open on a quiet outline, the right side an indigo card capped by the gold star, a gold bearing arrow between them; each side's name in spaced capitals over its points. */
function comparisonNst(c: Ctx, s: C<'comparison'>) {
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.74) + 56
  field(c, s.title, [[c.M + inner(c) * 0.78, c.M - 30, inner(c) * 0.22, 150]])
  const mid = 170
  const cw = (inner(c) - mid) / 2
  const pad = 48
  const need = Math.max(...[s.left.bullets, s.right.bullets].map((b) => textNeed(c, 'body', b.map((t) => para(t, 'bullet')), cw - 2 * pad, 26)))
  const h = Math.min(c.bottom - y0, Math.max(400, 126 + need + pad + 30))
  const avail = c.bottom - y0
  const top = Math.round(y0 + (avail - h) * 0.4)
  const lx = c.M, rx = c.M + cw + mid
  shape(c, 'none', lx, top, cw, h, { radius: 16, stroke: rule(c), strokeWidth: 2, animate: 'card' })
  shape(c, panel(c), rx, top, cw, h, { radius: 16, animate: 'card' })
  star(c, rx + pad + 12, top, 24, gold(c), { glow: true, animate: true })
  // the bearing arrow
  const ay = top + h / 2
  seg(c, [lx + cw + 30, ay], [rx - 44, ay], gold(c), 5)
  shape(c, gold(c), rx - 52, ay - 20, 34, 40, { shape: 'polygon', points: [[0, 0], [1, 0.5], [0, 1]], decorative: true })
  node(c, lx + cw + 30, ay, gold(c), 8)
  const side = (x: number, hd: string, bullets: string[], strong: boolean) => {
    caps(c, hd, x + pad, top + 44, cw - 2 * pad, 40, { color: strong ? gold(c) : quiet(c), size: 20, valign: 'middle' })
    hair(c, x + pad, top + 100, cw - 2 * pad, strong ? mix(panel(c), gold(c), 0.5) : rule(c))
    body(c, bullets.map((t) => para(t, 'bullet')), x + pad, top + 126, cw - 2 * pad, h - 126 - pad, { size: 26, byParagraph: true, color: strong ? ink(c) : quiet(c), min: 18 })
  }
  side(lx, s.left.heading, s.left.bullets, false)
  side(rx, s.right.heading, s.right.bullets, true)
}

/** The four lists in the quarters of a compass: two constellation lines cross at the gold north star, a node at each end; each quarter's name in gold capitals over its points. */
function swotNst(c: Ctx, s: C<'swot'>) {
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.74) + 40
  field(c, s.title, [[c.M + inner(c) * 0.78, c.M - 30, inner(c) * 0.22, 150]])
  const names = [s.labels?.strengths ?? 'Strengths', s.labels?.weaknesses ?? 'Weaknesses', s.labels?.opportunities ?? 'Opportunities', s.labels?.threats ?? 'Threats']
  const lists = [s.strengths, s.weaknesses, s.opportunities, s.threats]
  const cx = Math.round(c.M + inner(c) / 2), cy = Math.round(y0 + (c.bottom - y0) / 2)
  seg(c, [cx, y0], [cx, c.bottom], lineC(c))
  seg(c, [c.M, cy], [c.W - c.M, cy], lineC(c))
  for (const p of [[cx, y0], [cx, c.bottom], [c.M, cy], [c.W - c.M, cy]] as const) node(c, p[0], p[1], starlight(c), 6)
  star(c, cx, cy, 30, gold(c), { glow: true, animate: true })
  const gx = 64, gy = 36
  lists.forEach((items, i) => {
    const right = i % 2 === 1, lower = i >= 2
    const x = right ? cx + gx : c.M + 12
    const w = right ? c.W - c.M - x : cx - gx - x
    const y = lower ? cy + gy : y0 + 4
    const h = lower ? c.bottom - y - 8 : cy - gy - y
    star(c, x + 10, y + 20, 9, gold(c))
    caps(c, names[i]!, x + 34, y, w - 34, 40, { color: gold(c), size: 18, valign: 'middle' })
    body(c, items.map((t) => para(t, items.length > 1 ? 'bullet' : undefined)), x, y + 56, w, h - 56, { size: 24, byParagraph: true, color: ink(c), min: 18 })
  })
}

/** The words large in the serif under the gold star, the speaker under a short gold rule; the picture on the left fading into the night. */
function quoteNst(c: Ctx, s: C<'quote'>) {
  // a quote slide is given the lighter surface as its ground; this design keeps the night of every other slide (a locked full-bleed ground under everything)
  const ground = pal(c).background
  if (c.bodyBg !== ground) { shape(c, ground, 0, 0, c.W, c.H, { decorative: true, z: -100 }); c.bodyBg = ground }
  const pw = c.photo ? Math.round(c.W * 0.4) : 0
  const has = nightPhoto(c, 0, 0, pw, c.H, 'left')
  const x = has ? pw + 96 : c.M + inner(c) * 0.1, w = c.W - c.M - x - (has ? 0 : inner(c) * 0.1)
  field(c, s.quote, [[x + 200, 20, w - 200, c.M + 40]], 0.8)
  star(c, x + 40, c.M + 70, 40, gold(c), { glow: true, animate: true })
  const ah = s.attribution ? 120 : 0
  text(c, 'title', [para(s.quote)], x, c.M + 160, w, c.bottom - c.M - 160 - ah - 30, 54, { weight: 500, lineHeight: 1.2, valign: 'top', min: 30 })
  if (!s.attribution) return
  const y = c.bottom - ah
  shape(c, gold(c), x, y, 72, 4, { radius: 2, animate: 'accent' })
  const m = s.attribution.match(/^([^,—–]+)[,—–]\s*(.+)$/)
  if (m) {
    sub(c, m[1]!.trim(), x, y + 26, w, 44, { size: 28 })
    caps(c, m[2]!.trim(), x, y + 78, w, 36)
  } else sub(c, s.attribution, x, y + 26, w, 80, { size: 28 })
}

/** The heading and the points on a constellation line down the left (a star at each point, the first in gold); the picture on the right in a rounded window with an offset gold frame and a gold star on its corner. */
function splitNst(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(c.W * 0.36)
  const px = c.W - c.M - pw, py = c.M, ph = c.H - 2 * c.M
  shape(c, 'none', px - 22, py + 22, pw, ph, { radius: 20, stroke: mix(c.bodyBg, gold(c), 0.75), strokeWidth: 3, decorative: true })
  nightPhoto(c, px, py, pw, ph, 'right', s, 20)
  star(c, px - 22, py + 22, 26, gold(c), { glow: true, animate: true })
  const x = c.M, w = px - 22 - 80 - c.M
  const y0 = head(c, s.title, x, c.M + 10, w) + 46
  const n = s.bullets.length
  const rh = Math.min(150, (c.bottom - y0) / Math.max(1, n))
  const pts: Pt[] = s.bullets.map((_, i) => [x + 14, Math.round(y0 + i * rh + 22)])
  path(c, pts, lineC(c))
  s.bullets.forEach((b, i) => {
    const [nx, ny] = pts[i]!
    if (i === 0) star(c, nx, ny, 14, gold(c), { glow: true })
    else star(c, nx, ny, 10, starlight(c))
    body(c, [para(b)], x + 56, ny - 24, w - 56, rh - 12, { size: 26, color: ink(c), weight: i === 0 ? 600 : 400, min: 18 })
  })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'nst-route': { draw: agendaNst, fits: wide } },
    metrics: { 'nst-magnitudes': { draw: metricsNst, fits: wide } },
    chart: { 'nst-trajectory': { draw: chartNst, fits: wide } },
    table: { 'nst-ledger': { draw: tableNst, fits: wide } },
    timeline: { 'nst-ascent': { draw: timelineNst, fits: wide } },
    process: { 'nst-rhythm': { draw: processNst, fits: wide } },
    'big-number': { 'nst-polaris': { draw: bigNumberNst, own: true, fits: wide } },
    pillars: { 'nst-constellation': { draw: pillarsNst, fits: wide } },
    comparison: { 'nst-bearing': { draw: comparisonNst, fits: wide } },
    swot: { 'nst-compass': { draw: swotNst, fits: wide } },
    quote: { 'nst-guiding': { draw: quoteNst, own: true, fits: wide } },
    'split-image-text': { 'nst-wayfinding': { draw: splitNst, fits: wide } },
  },
  covers: { 'nst-cover': { draw: coverNst, fits: wide } },
}
