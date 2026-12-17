import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { contrastRatio, fmt, inner, mix, n2, onBg, pal, para, picture, seriesStats, shape, solid, text, textNeed, withUnit, type Ctx, type Cover, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 11, Sales (2026-12-17, a FREE DOWNLOAD template): the compositions of one template, none shared with any other (docs/TEMPLATE_REDESIGN_PLAN.md "Round 4" to "Round 7").
 *  · DEAL FLOW (dark)  dfl-*  a sales pipeline / QBR on deep navy: wide curved RIBBON bands that flow left to right like a pipeline (each ribbon a run of PowerPoint
 *    free-form slices whose colour steps from electric cyan to magenta), a thin flow of ribbons along the foot of every content slide, a pipeline that narrows to
 *    scale, stage chevrons, fan-out agenda lanes and bold grotesk headings.
 * Every ribbon is decoration drawn WITHOUT words; every word and figure on a slide comes from the slide's own content.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
type Pt = [number, number]
const wide = (c: Ctx) => c.W >= c.H * 1.6
const isDarkBg = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
const ink = (c: Ctx) => pal(c).textPrimary
/** electric cyan and magenta: the design's primary and accent */
const CY = (c: Ctx) => pal(c).primary
const MG = (c: Ctx) => pal(c).accent
/** the colour of the flow at a point along it (0 = cyan, 1 = magenta) */
const flow = (c: Ctx, u: number) => mix(CY(c), MG(c), Math.max(0, Math.min(1, u)))
/** a colour pushed toward white (dark ground) or black (light ground) until it reads at `need` on `on` */
function reach(hex: string, need: number, on: string): string {
  const to = contrastRatio('#FFFFFF', on) >= contrastRatio('#000000', on) ? '#FFFFFF' : '#000000'
  let x = hex
  for (let i = 0; i < 30 && contrastRatio(x, on) < need; i++) x = mix(x, to, 0.08)
  return x
}
/** the quiet grey-blue of supporting text, readable where it sits */
const quiet = (c: Ctx, on = c.bodyBg) => reach(mix(ink(c), on, 0.3), 4.6, on)
/** the panel of cards and tiles: a step lighter than the navy (darker than a light ground) */
const panel = (c: Ctx) => (isDarkBg(c) ? mix(c.bodyBg, '#FFFFFF', 0.065) : mix(c.bodyBg, CY(c), 0.07))
/** the thin rules */
const rule = (c: Ctx, on = c.bodyBg) => mix(ink(c), on, 0.78)
/** cyan / magenta as text on `on` */
const cyT = (c: Ctx, need = 3, on = c.bodyBg) => reach(CY(c), need, on)
const mgT = (c: Ctx, need = 3, on = c.bodyBg) => reach(MG(c), need, on)
/** the parts of a subtitle written with separators ("Quarterly review · Q3 FY2027 · Tidewell") */
const parts = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)
const isFigure = (p: string) => /^[+−–-]?[₹$€£]?\d/.test(p)

// ═══════════════════════════ THE SIGNATURE: RIBBONS ═══════════════════════════

/** a smooth value through evenly spaced control values (cosine ease between neighbours) */
function along(v: readonly number[], u: number): number {
  if (v.length === 1) return v[0]!
  const p = Math.max(0, Math.min(v.length - 1, u * (v.length - 1)))
  const i = Math.min(v.length - 2, Math.floor(p)), f = p - i
  const s = (1 - Math.cos(Math.PI * f)) / 2
  return v[i]! + (v[i + 1]! - v[i]!) * s
}
interface RibbonOpts { from: string; to?: string; alpha?: number; vertical?: boolean; on?: string; maxSlice?: number }
/**
 * A flowing ribbon band. Its centre line runs from `a` to `b` along the main axis (x; y when vertical) through the cross-axis positions `mid` (evenly spaced control
 * values), its thickness through `thick`. It is cut into slices whose colour steps from `from` to `to`; each slice is one opaque PowerPoint free-form (the colour is
 * pre-mixed with the ground at `alpha`, so PowerPoint shows exactly what the screen shows), overlapping its neighbour by 2 px so no seam shows, and small enough that the
 * readability check reads it as an ornament, never as a panel. Locked decoration.
 */
function ribbon(c: Ctx, a: number, b: number, mid: readonly number[], thick: readonly number[], o: RibbonOpts) {
  const on = o.on ?? c.bodyBg, alpha = o.alpha ?? 1, to = o.to ?? o.from
  const len = b - a
  const build = (k: number) => {
    const out: { x: number; y: number; w: number; h: number; pts: Pt[]; u: number }[] = []
    for (let j = 0; j < k; j++) {
      const ua = j / k, ub = (j + 1) / k, m = 8
      const top: Pt[] = [], bot: Pt[] = []
      for (let q = 0; q <= m; q++) {
        const u = ua + ((ub - ua) * q) / m
        const p = a + len * u + (q === m && j < k - 1 ? 2 : 0)
        const cm = along(mid, u), t = Math.max(1, along(thick, u)) / 2
        top.push([p, cm - t]); bot.push([p, cm + t])
      }
      const pts = [...top, ...bot.reverse()].map(([p, q]) => (o.vertical ? [q, p] : [p, q]) as Pt)
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
      const x = Math.floor(Math.min(...xs)), y = Math.floor(Math.min(...ys))
      const w = Math.max(2, Math.ceil(Math.max(...xs)) - x), h = Math.max(2, Math.ceil(Math.max(...ys)) - y)
      out.push({ x, y, w, h, pts: pts.map(([px, py]) => [Math.round(((px - x) / w) * 10000) / 10000, Math.round(((py - y) / h) * 10000) / 10000] as Pt), u: k === 1 ? 0.5 : j / (k - 1) })
    }
    return out
  }
  let k = Math.max(2, Math.round(Math.abs(len) / (o.maxSlice ?? 120)))
  let sl = build(k)
  for (let i = 0; i < 6 && sl.some((s) => s.w * s.h >= 86_000); i++) sl = build((k = Math.ceil(k * 1.6)))
  for (const s of sl) shape(c, mix(on, mix(o.from, to, s.u), alpha), s.x, s.y, s.w, s.h, { shape: 'polygon', points: s.pts, decorative: true })
}

/** The flow along the foot of every content slide: three slim ribbons that weave left to right under the margin, cyan into magenta. */
function footFlow(c: Ctx, o: { from?: number; to?: number } = {}) {
  const H = c.H, x0 = o.from ?? 0, x1 = o.to ?? c.W
  const base = Math.min(H - 40, c.bottom + 50)
  ribbon(c, x0, x1, [base + 6, base - 10, base + 12, base - 4, base + 8], [20, 34, 18, 30, 16], { from: CY(c), to: MG(c), alpha: 0.28 })
  ribbon(c, x0, x1, [base - 4, base + 12, base - 8, base + 10, base - 2], [8, 14, 22, 12, 6], { from: CY(c), to: MG(c), alpha: 0.95 })
  ribbon(c, x0, x1, [base + 14, base - 2, base + 4, base - 12, base + 6], [4, 8, 6, 10, 4], { from: MG(c), to: CY(c), alpha: 0.7 })
}

/**
 * The cover's bundle: five ribbons that rise from the lower left and sweep up across the slide (over the picture, when there is one) like deals moving through a
 * pipeline. `lift` moves the whole bundle up or down; `mirror` sends it from the lower right instead.
 */
function bundle(c: Ctx, o: { lift?: number; low?: number; high?: number; mirror?: boolean } = {}) {
  const lift = o.lift ?? 0, low = (o.low ?? c.H * 0.97) - lift, high = (o.high ?? c.H * 0.46) - lift
  const ys = (d: number, s: number) => [low + d, low - (low - high) * 0.08 + d * 0.8, low - (low - high) * 0.32 + d * s, low - (low - high) * 0.7 + d * s * 1.2, high + d * s * 1.4]
  const set: [number[], number[], number, number][] = [
    [ys(30, 1), [80, 130, 190, 170, 120], 0.22, 0],
    [ys(10, 1.4), [26, 50, 80, 96, 70], 0.88, 0],
    [ys(56, 0.2), [16, 30, 46, 40, 26], 0.7, 1],
    [ys(-26, 2.2), [10, 20, 32, 40, 30], 0.92, 0],
    [ys(84, -0.6), [6, 12, 18, 22, 14], 0.8, 1],
  ]
  for (const [mid, th, alpha, flip] of set) {
    const m = o.mirror ? mid : mid
    if (o.mirror) ribbon(c, c.W, 0, m, th, { from: flip ? MG(c) : CY(c), to: flip ? CY(c) : MG(c), alpha })
    else ribbon(c, 0, c.W, m, th, { from: flip ? MG(c) : CY(c), to: flip ? CY(c) : MG(c), alpha })
  }
}

/** the small flow mark: three short capsules stepping cyan → magenta (before kickers and lists) */
function dash(c: Ctx, x: number, y: number, s = 1) {
  ;[0, 0.5, 1].forEach((u, i) => shape(c, flow(c, u), x + i * Math.round(22 * s), y, Math.round(16 * s), Math.round(8 * s), { radius: Math.round(4 * s), decorative: true }))
  return x + Math.round(66 * s) + 8
}

/** small spaced capitals (kickers, labels, column names) */
const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, o.size ?? 16, { uppercase: true, tracking: 2.5, weight: 700, min: 14, animate: false, color: o.color ?? cyT(c, 4.5), align: o.align ?? 'left', valign: o.valign ?? 'top' })

/** The heading of every content slide: an optional flow-marked kicker, then the title in heavy grotesk. Returns the y under it. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; kicker?: string | undefined; maxH?: number } = {}): number {
  let top = y
  if (o.kicker) {
    const kx = dash(c, x, top + 11)
    caps(c, o.kicker, kx + 6, top, w - (kx + 6 - x), 30, { valign: 'middle' })
    top += 50
  }
  const size = o.size ?? 58
  const need = textNeed(c, 'title', [para(title)], w, size) * 1.05 + 6
  const h = Math.round(Math.min(o.maxH ?? size * 2.6, Math.max(size * 1.2, need)))
  text(c, 'title', [para(title)], x, top, w, h, size, { weight: 800, tracking: -1, lineHeight: 1.06, min: 38, valign: 'top', uppercase: false, color: ink(c) })
  return top + h
}
/** a bold sub-heading */
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center' | 'right'; color?: string } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 26, { weight: 700, uppercase: false, tracking: 0, min: 20, animate: false, valign: o.valign ?? 'top', align: o.align ?? 'left', color: o.color ?? ink(c) })
/** body text (quiet by default) */
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center' | 'right'; weight?: number; min?: number; on?: string } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 20, { min: o.min ?? 18, animate: false, color: o.color ?? quiet(c, o.on), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.weight ? { weight: o.weight } : {}) })
/** a small note under a figure or inside a card */
const note = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; on?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, o.size ?? 17, { min: 15, animate: false, color: o.color ?? quiet(c, o.on), align: o.align ?? 'left', valign: o.valign ?? 'top', uppercase: false, tracking: 0 })
/** a lead sentence (the subtitle role) */
const lead = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; weight?: number; valign?: 'top' | 'middle' | 'bottom' } = {}) =>
  text(c, 'subtitle', [para(t)], x, y, w, h, o.size ?? 26, { min: 22, animate: false, color: o.color ?? ink(c), weight: o.weight ?? 500, valign: o.valign ?? 'top' })
/** a card: a rounded panel a step off the ground (a real shape, so the words on it are judged against it) */
const card = (c: Ctx, x: number, y: number, w: number, h: number, o: { fill?: string; radius?: number; edge?: string } = {}) =>
  shape(c, o.fill ?? panel(c), x, y, w, h, { radius: o.radius ?? 18, animate: 'card', ...(o.edge ? { stroke: o.edge, strokeWidth: 2 } : {}) })
/** a square-ish badge that holds a short index or figure: filled through solid(), its ink picked against that fill */
function badge(c: Ctx, label: string, x: number, y: number, w: number, h: number, color: string, size = 22) {
  const f = solid(color)
  shape(c, f, x, y, w, h, { radius: Math.round(Math.min(w, h) * 0.28), animate: 'card' })
  text(c, 'caption', [para(label)], x, y, w, h, size, { color: onBg(c, f), weight: 800, align: 'center', valign: 'middle', min: 14, animate: false, uppercase: false, tracking: 0 })
}
/** a capsule chip with words (from the content) */
const chipW = (label: string, size: number) => Math.round(label.length * size * 0.6 + 64)
function chip(c: Ctx, label: string, x: number, y: number, o: { size?: number; color?: string; maxW?: number; h?: number } = {}): number {
  const size = o.size ?? 20, h = o.h ?? Math.round(size * 2.4), w = Math.min(o.maxW ?? Infinity, chipW(label, size))
  const col = o.color ?? CY(c)
  const f = mix(c.bodyBg, col, isDarkBg(c) ? 0.16 : 0.12)
  shape(c, f, x, y, w, h, { radius: Math.round(h / 2), stroke: mix(col, c.bodyBg, 0.25), strokeWidth: 2, animate: 'card' })
  shape(c, col, x + 18, y + h / 2 - 6, 12, 12, { shape: 'ellipse', decorative: true })
  text(c, 'caption', [para(label)], x + 40, y, w - 56, h, size, { weight: 700, color: reach(ink(c), 4.5, f), valign: 'middle', min: 14, animate: false, uppercase: false, tracking: 0 })
  return w
}

/** the slide's picture on one side, washed into the navy toward the text side */
function sidePhoto(c: Ctx, x: number, w: number, side: 'left' | 'right'): boolean {
  if (!c.photo) return false
  picture(c, c.photo, x, 0, w, c.H, { kb: false, radius: 0 })
  const g = c.bodyBg.slice(0, 7)
  const el = c.els[c.els.length - 1] as { type: string; overlay?: unknown }
  if (el.type === 'image') el.overlay = side === 'right' ? { from: `${g}FF`, to: `${g}40`, angle: 90, opacity: 1 } : { from: `${g}40`, to: `${g}FF`, angle: 90, opacity: 1 }
  // the washed edge meets the ground with no seam
  shape(c, c.bodyBg, side === 'right' ? x - 4 : x + w - 4, 0, 8, c.H, { decorative: true })
  return true
}

/** a title with its last word in the flow's cyan ("Q3 pipeline **review**") */
function tail(c: Ctx, t: string, on = c.bodyBg): Para[number] {
  const w = t.trim().split(/\s+/)
  if (w.length < 2) return { runs: [{ text: t.trim() }] }
  return { runs: [{ text: w.slice(0, -1).join(' ') + ' ' }, { text: w[w.length - 1]!, color: cyT(c, 3, on) }] }
}

// ═══════════════════════════ COVERS ═══════════════════════════

/**
 * Title: the organisation at the top after the flow mark, a cyan kicker, the title very large with its last word in cyan, the line under it and the subtitle's figures
 * as capsule chips; the picture on the right, washed into the navy; the ribbon bundle rising from the lower left across it.
 * The subtitle's parts are sorted by kind: the last is the organisation, ones that start with a figure become chips, a short one the kicker.
 */
function coverTitle(c: Ctx, s: Cover) {
  const px = Math.round(c.W * 0.55)
  const has = sidePhoto(c, px, c.W - px, 'right')
  bundle(c, { low: c.H * 1.0, high: c.H * 0.42 })
  const ps = parts(s.subtitle)
  const org = ps.length >= 2 ? ps[ps.length - 1] : undefined
  const rest = ps.length >= 2 ? ps.slice(0, -1) : ps
  const figs = rest.filter((p) => isFigure(p) && p.length <= 26).slice(0, 3)
  const others = rest.filter((p) => !figs.includes(p))
  const kicker = others.find((p) => p.length <= 40)
  const sentence = others.filter((p) => p !== kicker).join(' · ')
  const x = c.M, w = (has ? px : Math.round(c.W * 0.66)) - c.M - 40
  if (org) {
    const ox = dash(c, x, c.M + 11)
    text(c, 'caption', [para(org)], ox + 6, c.M, w - (ox + 6 - x), 30, 18, { weight: 700, color: ink(c), valign: 'middle', min: 14, animate: false, uppercase: false, tracking: 0.5 })
  }
  // the ribbons clear the text column above this line
  const floor = Math.round(c.H * 0.76)
  const tSize = 132
  const tH = Math.round(Math.min(380, Math.max(140, textNeed(c, 'title', [para(s.title)], w, tSize) * 1.04 + 8)))
  const sH = sentence ? Math.min(110, textNeed(c, 'subtitle', [para(sentence)], w, 24) + 10) : 0
  const blockH = (kicker ? 52 : 0) + tH + (sH ? 26 + sH : 0) + (figs.length ? 40 + 54 : 0)
  let y = Math.max(c.M + 80, Math.round(c.M + 60 + (floor - c.M - 60 - blockH) * 0.45))
  if (kicker) { caps(c, kicker, x, y, w, 32, { size: 18, valign: 'middle' }); y += 52 }
  text(c, 'title', [tail(c, s.title)], x, y, w, tH, tSize, { weight: 800, lineHeight: 1.02, min: 56, valign: 'top', color: ink(c), uppercase: false, tracking: -2 })
  y += tH
  if (sentence) { lead(c, sentence, x, y + 26, w, sH, { size: 24, color: quiet(c), weight: 400 }); y += 26 + sH }
  if (figs.length) {
    y += 40
    let cx = x
    figs.forEach((f, i) => { if (cx + chipW(f, 22) <= x + w) cx += chip(c, f, cx, y, { size: 22, color: flow(c, figs.length > 1 ? i / (figs.length - 1) : 0) }) + 16 })
  }
}

/** Section: the section name large at the left over its line; the picture on the right third; the ribbons flowing level across the lower third. */
function coverSection(c: Ctx, s: Cover) {
  const pw = Math.round(c.W * 0.34)
  const has = sidePhoto(c, c.W - pw, pw, 'right')
  const base = c.H * 0.84
  ribbon(c, 0, c.W, [base, base - 50, base + 20, base - 70, base - 20], [90, 150, 120, 170, 110], { from: CY(c), to: MG(c), alpha: 0.2 })
  ribbon(c, 0, c.W, [base + 20, base - 30, base + 10, base - 50, base - 10], [30, 50, 70, 56, 40], { from: CY(c), to: MG(c), alpha: 0.9 })
  ribbon(c, 0, c.W, [base - 10, base + 30, base - 20, base + 20, base - 40], [12, 22, 30, 24, 16], { from: MG(c), to: CY(c), alpha: 0.75 })
  const x = c.M, w = c.W - (has ? pw + 60 : c.M) - c.M
  const size = 96
  const tH = Math.round(Math.min(size * 3.2, Math.max(size * 1.2, textNeed(c, 'title', [para(s.title)], w, size) * 1.05 + 6)))
  const sH = s.subtitle ? Math.min(140, textNeed(c, 'subtitle', [para(s.subtitle)], w * 0.9, 24) + 12) : 0
  const y = Math.max(c.M + 40, Math.round((c.H * 0.7 - tH - (sH ? 30 + sH : 0)) / 2 + 20))
  dash(c, x, y - 40, 1.3)
  text(c, 'title', [tail(c, s.title)], x, y, w, tH, size, { weight: 800, lineHeight: 1.04, min: 48, valign: 'top', color: ink(c), uppercase: false, tracking: -1.5 })
  if (s.subtitle) lead(c, s.subtitle, x, y + tH + 30, w * 0.9, sH, { size: 24, color: quiet(c), weight: 400 })
}

/** Closing: the picture on the left, washed into the navy; the closing words very large at the right; the contact lines as labelled rows; the ribbons flowing out of the picture and closing to a point at the right edge. */
function coverClosing(c: Ctx, s: Cover) {
  const pw = Math.round(c.W * 0.36)
  const has = sidePhoto(c, 0, pw, 'left')
  const yb = c.H * 0.9
  ribbon(c, 0, c.W, [yb + 40, yb - 10, yb - 40, yb - 60, yb - 70], [120, 160, 110, 50, 6], { from: CY(c), to: MG(c), alpha: 0.2 })
  ribbon(c, 0, c.W, [yb + 10, yb + 30, yb - 30, yb - 50, yb - 70], [50, 70, 60, 30, 4], { from: CY(c), to: MG(c), alpha: 0.9 })
  ribbon(c, 0, c.W, [yb - 30, yb + 40, yb, yb - 40, yb - 70], [18, 30, 26, 16, 2], { from: MG(c), to: CY(c), alpha: 0.75 })
  const x = has ? pw + 110 : c.M, w = c.W - c.M - x
  const ps = parts(s.subtitle).slice(0, 4)
  const rowH = 74
  const listH = ps.length * rowH
  const size = 120
  const tH = Math.round(Math.min(380, Math.max(150, textNeed(c, 'title', [para(s.title)], w, size) * 1.04 + 8)))
  const room = c.H * 0.76 - c.M
  const total = tH + (ps.length ? 56 + listH : 0)
  const y = Math.max(c.M, Math.round(c.M + (room - total) * 0.45))
  text(c, 'title', [tail(c, s.title)], x, y, w, tH, size, { weight: 800, lineHeight: 1.02, min: 56, valign: 'bottom', color: ink(c), uppercase: false, tracking: -2 })
  ps.forEach((p, i) => {
    const yy = y + tH + 56 + i * rowH
    const m = p.match(/^([^:]{2,22}):\s+(.+)$/)
    shape(c, flow(c, ps.length > 1 ? i / (ps.length - 1) : 0), x, yy + 14, 6, rowH - 28, { radius: 3, decorative: true })
    if (m) {
      caps(c, m[1]!, x + 28, yy, 200, rowH, { valign: 'middle', size: 16 })
      body(c, [para(m[2]!)], x + 240, yy, w - 240, rowH, { size: 20, color: ink(c), valign: 'middle', weight: 500, min: 16 })
    } else body(c, [para(p)], x + 28, yy, w - 28, rowH, { size: 20, color: ink(c), valign: 'middle', weight: 500, min: 16 })
  })
}

function coverDfl(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The contents as lanes: ribbons fan out from one source point at the left, each flowing into its own card (index badge, part, note), cyan stepping to magenta down the list. */
function agendaDfl(c: Ctx, s: C<'agenda'>) {
  footFlow(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.62) + 40
  const n = s.items.length
  const rx = c.M + Math.round(inner(c) * 0.34), rw = c.W - c.M - rx
  const gap = n > 6 ? 12 : 18
  const rh = Math.min(118, (c.bottom - y0 - gap * (n - 1)) / n)
  const top = Math.round(y0 + (c.bottom - y0 - (rh * n + gap * (n - 1))) * 0.5)
  const sx = c.M + 24, sy = Math.round(top + (rh * n + gap * (n - 1)) * 0.6)
  const col = (i: number) => flow(c, n > 1 ? i / (n - 1) : 0)
  s.items.forEach((_, i) => {
    const yc = top + i * (rh + gap) + rh / 2
    ribbon(c, sx, rx + 4, [sy, sy, (sy + yc) / 2, yc, yc], [6, 10, rh * 0.22, rh * 0.42, rh * 0.5], { from: col(i), alpha: 0.72 })
  })
  // the source: a ring with a dot, where every lane starts
  shape(c, c.bodyBg, sx - 30, sy - 30, 60, 60, { shape: 'ellipse', decorative: true })
  shape(c, 'none', sx - 30, sy - 30, 60, 60, { shape: 'ring', stroke: CY(c), strokeWidth: 5, decorative: true })
  shape(c, CY(c), sx - 12, sy - 12, 24, 24, { shape: 'ellipse', decorative: true })
  s.items.forEach((it, i) => {
    const y = top + i * (rh + gap)
    card(c, rx, y, rw, rh, { radius: 16 })
    shape(c, col(i), rx, y + 14, 6, rh - 28, { radius: 3, decorative: true })
    const bs = Math.min(64, rh - 28)
    badge(c, n2(i), rx + 30, y + (rh - bs) / 2, bs, bs, col(i), 22)
    const tx = rx + 30 + bs + 28, tw = rw - (tx - rx) - 32
    const on = panel(c)
    if (it.detail && rh >= 92) {
      sub(c, it.label, tx, y + 8, tw, rh * 0.52 - 8, { size: 26, valign: 'bottom' })
      note(c, it.detail, tx, y + rh * 0.52 + 2, tw, rh * 0.48 - 10, { on, size: 17 })
    } else sub(c, it.label, tx, y, tw, rh, { size: 26, valign: 'middle' })
  })
}

/** Figures on tiles in a row: a coloured bar and index at the top of each, the value very large (the first in cyan), its name and note; one ribbon wave runs through the foot of all the tiles. */
function metricsDfl(c: Ctx, s: C<'metrics'>) {
  footFlow(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.7) + 50
  const n = s.metrics.length
  const gap = 28
  const cw = (inner(c) - gap * (n - 1)) / n
  const pad = 40
  const on = panel(c)
  const lh = Math.min(100, Math.max(...s.metrics.map((m) => textNeed(c, 'heading', [para(m.label)], cw - 2 * pad, 26))) + 8)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(130, Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'caption', [para(m.detail)], cw - 2 * pad, 17) : 0))) + 10) : 0
  const waveH = 110
  const need = pad + 30 + 24 + 130 + 18 + lh + (dh ? 10 + dh : 0) + waveH
  const ch = Math.min(c.bottom - y0, Math.max(need + 40, Math.round((c.bottom - y0) * 0.72)))
  const top = Math.round(y0 + (c.bottom - y0 - ch) * 0.45)
  // one wave across the row: the tiles cut it into pieces
  const wave = (x: number) => { const u = (x - c.M) / inner(c); return top + ch - 58 + Math.sin(u * Math.PI * 2.2 + 0.6) * 18 }
  const thick = (x: number) => { const u = (x - c.M) / inner(c); return 22 + 16 * Math.sin(u * Math.PI * 1.4) }
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + gap)
    card(c, x, top, cw, ch, { radius: 20 })
    const samples = [0, 0.25, 0.5, 0.75, 1].map((u) => x + 2 + (cw - 4) * u)
    ribbon(c, x + 2, x + cw - 2, samples.map((sx) => wave(sx) + 16), samples.map((sx) => thick(sx) * 1.9), { from: flow(c, (x - c.M) / inner(c)), to: flow(c, (x + cw - c.M) / inner(c)), alpha: 0.22, on })
    ribbon(c, x + 2, x + cw - 2, samples.map(wave), samples.map(thick), { from: flow(c, (x - c.M) / inner(c)), to: flow(c, (x + cw - c.M) / inner(c)), alpha: 0.9, on })
    shape(c, flow(c, n > 1 ? i / (n - 1) : 0), x + pad, top + pad, 44, 8, { radius: 4, decorative: true })
    caps(c, n2(i), x + pad + 60, top + pad - 11, 80, 30, { color: quiet(c, on), valign: 'middle' })
    const vy = top + pad + 30
    text(c, 'metric', [para(m.value)], x + pad, vy, cw - 2 * pad, 130, 100, { weight: 800, tracking: -2, valign: 'middle', min: 40, color: i === 0 ? cyT(c, 3, on) : ink(c) })
    const ly = vy + 130 + 18
    sub(c, m.label, x + pad, ly, cw - 2 * pad, lh, { size: 26 })
    if (m.detail) note(c, m.detail, x + pad, ly + lh + 10, cw - 2 * pad, Math.max(30, Math.min(dh, top + ch - waveH - (ly + lh + 10))), { on })
  })
}

const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
const timeLike = (s: C<'chart'>) => !isPie(s) && /^(Q[1-4]|H[12]|FY|W\d|Week|Month|Year|(19|20)\d\d|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.test((s.labels[0] ?? '').trim())
/** a chart figure with its unit: the chart's own, else a short unit in brackets at the end of its title ("($M)" gives "$4.2M") */
function reading(s: C<'chart'>, x: number): string {
  if (s.unit) return withUnit(fmt(x), s.unit)
  const u = s.title.match(/\(([^(),]{1,10})\)\s*$/)?.[1]?.trim()
  if (!u) return fmt(x)
  const cur = u.match(/^([₹$€£])\s*(.*)$/)
  return cur ? `${cur[1]}${fmt(x)}${cur[2] ? (cur[2].length <= 2 ? cur[2] : ` ${cur[2]}`) : ''}` : `${fmt(x)} ${u}`
}
/** The chart on a wide panel (cyan, magenta, then the flow's mixes); at the right a readout: a vertical ribbon down its edge, the latest figure, its change as a chip, the takeaway. */
function chartDfl(c: Ctx, s: C<'chart'>) {
  footFlow(c)
  const range = !isPie(s) && s.labels.length > 1 ? `${s.labels[0]} → ${s.labels[s.labels.length - 1]}` : undefined
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.72, { kicker: range }) + 40
  const cw = Math.round(inner(c) * 0.63)
  const on = panel(c)
  card(c, c.M, y0, cw, c.bottom - y0, { radius: 20 })
  const v = s.series[0]?.values ?? []
  const n = isPie(s) ? s.labels.length : s.series.length
  const single = s.chartType === 'bar' && s.series.length === 1
  const at = isPie(s) ? v.indexOf(Math.max(...v)) : Math.min(v.length, s.labels.length) - 1
  const series = [CY(c), MG(c), flow(c, 0.5), mix(ink(c), on, 0.35), mix(CY(c), on, 0.45), mix(MG(c), on, 0.45)]
  const colors = single ? [mix(CY(c), on, 0.42), MG(c)] : Array.from({ length: n }, (_, i) => series[i % series.length]!)
  c.els.push({ type: 'chart', id: c.id(), x: c.M + 32, y: y0 + 32, width: cw - 64, height: c.bottom - y0 - 64, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), colors, legend: n > 1 ? 'bottom' : 'none', ...(single && at >= 0 ? { highlight: [s.labels[at]!] } : {}), animation: { type: 'zoom', delay: 200, duration: 700 } } as never)
  const px = c.M + cw + 64, pw = c.W - c.M - px
  ribbon(c, y0, c.bottom, [px - 30, px - 22, px - 34, px - 26], [6, 14, 10, 18], { from: CY(c), to: MG(c), alpha: 0.95, vertical: true })
  let y = y0 + 6
  if (at >= 0 && v[at] !== undefined) {
    const cap = isPie(s) ? (s.labels[at] ?? '') : [s.labels[at] ?? '', s.series.length > 1 ? s.series[0]!.name : ''].filter(Boolean).join(' · ')
    caps(c, cap, px, y, pw, 30, { color: quiet(c) })
    text(c, 'metric', [para(reading(s, v[at]!))], px, y + 36, pw, 120, 96, { weight: 800, tracking: -2, valign: 'middle', min: 40, color: cyT(c, 3) })
    y += 36 + 120 + 24
  }
  const st = seriesStats(s)
  if (timeLike(s) && st.change !== undefined && Math.abs(st.change) >= 1) {
    const ch = `${st.change > 0 ? '+' : '−'}${Math.round(Math.abs(st.change))}% since ${s.labels[0]}`
    chip(c, ch, px, y, { size: 18, color: MG(c), maxW: pw })
    y += 43 + 30
  }
  shape(c, rule(c), px, y, pw, 2, { decorative: true })
  y += 28
  body(c, [para(s.takeaway)], px, y, pw, c.bottom - y, { size: 22, color: ink(c), weight: 500, min: 18 })
}

/** a figure written in words ("$13.8M", "1,240", "31%"): its value; null when there is none */
function figureOf(t?: string): number | null {
  const m = (t ?? '').replace(/(\d),(\d{3})/g, '$1$2').match(/\d+(?:\.\d+)?/)
  if (!m) return null
  const v = Number.parseFloat(m[0])
  return Number.isFinite(v) ? v : null
}
/**
 * The pipeline as one stream: a ribbon that runs through every stage and narrows to scale (to the stage's figure when every stage has one), its colour flowing cyan →
 * magenta; each stage's name and figure above the stream, its note under it, and the conversion from the stage before as a chip sitting on the stream between stages.
 */
function funnelDfl(c: Ctx, s: C<'funnel'>) {
  footFlow(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.74)
  const n = s.stages.length
  const vals = s.stages.map((st) => figureOf(st.value))
  const scaled = vals.every((x) => x !== null && x > 0)
  const max = scaled ? Math.max(...(vals as number[])) : 1
  const cw = inner(c) / n
  const maxT = 310, minT = 36
  const share = (i: number) => (scaled ? Math.max(0.13, (vals[i] as number) / max) : 1 - (0.75 * i) / Math.max(1, n - 1))
  const th = s.stages.map((_, i) => Math.max(minT, Math.round(maxT * share(i))))
  const labH = 40, valH = s.stages.some((st) => st.value) ? 90 : 0
  const detH = Math.min(150, Math.max(0, ...s.stages.map((st) => (st.detail ? textNeed(c, 'caption', [para(st.detail)], cw - 32, 20) + 8 : 0))))
  const block = labH + valH + 26 + maxT + 34 + detH
  const lift = Math.max(0, Math.round((c.bottom - (y0 + 50) - block) * 0.42))
  const yc = Math.round(y0 + 50 + lift + labH + valH + 26 + maxT / 2)
  const lt = y0 + 50 + lift
  const dTop = yc + maxT / 2 + 34
  // the stream: control values at the slide's edges and at each stage's centre
  const xs = [c.M, ...s.stages.map((_, i) => c.M + cw * i + cw / 2), c.W - c.M]
  const ts = [th[0]!, ...th, Math.max(minT * 0.6, th[n - 1]! * 0.7)]
  const evenTs = Array.from({ length: 2 * n + 1 }, (_, k) => {
    const x = c.M + (inner(c) * k) / (2 * n)
    // thickness at evenly spaced points, interpolated between the stage centres
    let j = xs.findIndex((xx) => xx >= x)
    if (j <= 0) return ts[0]!
    const f = (x - xs[j - 1]!) / (xs[j]! - xs[j - 1]!)
    return ts[j - 1]! + (ts[j]! - ts[j - 1]!) * f
  })
  ribbon(c, c.M, c.W - c.M, [yc], evenTs.map((t) => t + 40), { from: CY(c), to: MG(c), alpha: 0.16, maxSlice: 90 })
  ribbon(c, c.M, c.W - c.M, [yc], evenTs, { from: CY(c), to: MG(c), alpha: 0.9, maxSlice: 60 })
  s.stages.forEach((st, i) => {
    const cx = c.M + cw * i + cw / 2
    const x = c.M + cw * i + 16, w = cw - 32
    caps(c, st.label, x, lt, w, labH, { align: 'center', valign: 'bottom', color: quiet(c), size: 18 })
    if (st.value) text(c, 'metric', [para(st.value)], x, lt + labH + 4, w, valH - 4, 66, { weight: 800, tracking: -1, align: 'center', valign: 'top', min: 30, color: i === n - 1 ? mgT(c, 3) : i === 0 ? cyT(c, 3) : ink(c) })
    if (st.detail) note(c, st.detail, x, dTop, w, c.bottom - dTop, { align: 'center', size: 20 })
    // the stage's mark on the stream: a slim divider across it between stages, and the conversion chip on it
    if (i > 0) {
      const bx = c.M + cw * i
      const tt = Math.round((th[i - 1]! + th[i]!) / 2) + 16
      shape(c, c.bodyBg, bx - 2, yc - tt / 2, 4, tt, { decorative: true })
      if (scaled) {
        const conv = `${Math.round(((vals[i] as number) / (vals[i - 1] as number)) * 100)}%`
        const w2 = Math.max(96, chipW(conv, 20) - 10), h2 = 46
        const f = c.bodyBg
        shape(c, f, bx - w2 / 2, yc - h2 / 2, w2, h2, { radius: h2 / 2, stroke: flow(c, i / Math.max(1, n - 1)), strokeWidth: 3, animate: 'card' })
        text(c, 'caption', [para(conv)], bx - w2 / 2, yc - h2 / 2, w2, h2, 20, { weight: 800, color: ink(c), align: 'center', valign: 'middle', min: 14, animate: false, uppercase: false, tracking: 0 })
      }
    }
    void cx
  })
}

/** the rows to highlight: a "Total" row, else none */
const totalRow = (s: C<'table'>) => s.rows.findIndex((r) => /^(total|overall|all)\b/i.test((r[0] ?? '').trim()))
/** The ledger: the table open on the navy, a cyan header band, faint alternate rows and the Total row on a magenta wash; a stepped flow strip across its top edge. */
function tableDfl(c: Ctx, s: C<'table'>) {
  footFlow(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.74) + 60
  const room = c.bottom - y0 - 20
  const shares = s.header.map((_, i) => (i === 0 ? (s.header.length > 3 ? 1.5 : 1.25) : 1))
  const t = fitTable(c, s.header, s.rows, inner(c), room, { max: 38, min: 20, weights: shares })
  const y = Math.round(y0 + Math.max(0, room - t.h) * 0.3)
  // the flow strip: short steps from cyan to magenta
  const k = 16, sw = inner(c) / k
  for (let i = 0; i < k; i++) shape(c, flow(c, i / (k - 1)), Math.round(c.M + i * sw), y - 18, Math.ceil(sw) + 1, 8, { decorative: true })
  const hf = solid(CY(c))
  const tr = totalRow(s)
  let wash = mix(c.bodyBg, MG(c), isDarkBg(c) ? 0.26 : 0.16)
  for (let i = 0; i < 10 && contrastRatio(ink(c), wash) < 4.6; i++) wash = mix(wash, c.bodyBg, 0.2)
  const hl = tr >= 0 ? s.header.map((_, column) => ({ row: tr, column, fill: wash })) : []
  c.els.push({ type: 'table', id: c.id(), x: c.M, y, width: inner(c), height: t.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: t.f, columnWidths: t.shares, headerFill: hf, headerColor: onBg(c, hf), rowFill: 'none', altRowFill: mix(c.bodyBg, ink(c), isDarkBg(c) ? 0.05 : 0.035), textColor: ink(c), borderColor: rule(c), ...(hl.length ? { highlights: hl } : {}), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** Then and now: the left side on a dim panel with hollow rings, the right side on a brighter panel with a cyan-to-magenta edge and filled dots; a magenta node with a drawn arrow between them. */
function comparisonDfl(c: Ctx, s: C<'comparison'>) {
  footFlow(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.72) + 44
  const gap = 120, cw = (inner(c) - gap) / 2
  const pad = 44
  const listNeed = (b: string[]) => b.reduce((a, t) => a + textNeed(c, 'body', [para(t)], cw - 2 * pad - 44, 24) + 24, 0)
  const h = Math.min(c.bottom - y0, Math.max(440, 140 + Math.max(listNeed(s.left.bullets), listNeed(s.right.bullets)) + 40))
  const top = Math.round(y0 + (c.bottom - y0 - h) * 0.5)
  const dim = isDarkBg(c) ? mix(c.bodyBg, '#000000', 0.25) : mix(c.bodyBg, ink(c), 0.04)
  const sides = [
    { side: s.left, f: dim, edge: rule(c), bright: false },
    { side: s.right, f: panel(c), edge: undefined, bright: true },
  ]
  sides.forEach(({ side, f, edge, bright }, i) => {
    const x = c.M + i * (cw + gap)
    card(c, x, top, cw, h, { fill: f, radius: 20, ...(edge ? { edge } : {}) })
    if (bright) { const k = 10, sw = (cw - 40) / k; for (let j = 0; j < k; j++) shape(c, flow(c, j / (k - 1)), Math.round(x + 20 + j * sw), top, Math.ceil(sw) + 1, 8, { decorative: true }) }
    sub(c, side.heading, x + pad, top + 36, cw - 2 * pad, 80, { size: 32, valign: 'middle', color: bright ? ink(c) : quiet(c, f) })
    shape(c, rule(c, f), x + pad, top + 128, cw - 2 * pad, 2, { decorative: true })
    const items = side.bullets
    const room = h - 160 - 30
    const needs = items.map((t) => textNeed(c, 'body', [para(t)], cw - 2 * pad - 44, 24) + 6)
    const tot = needs.reduce((a, b) => a + b, 0) + 22 * (items.length - 1)
    const scale = tot > room ? (room - 22 * (items.length - 1)) / (tot - 22 * (items.length - 1)) : 1
    let yy = top + 160
    items.forEach((t, j) => {
      const hh = Math.max(34, Math.floor(needs[j]! * scale))
      if (bright) shape(c, flow(c, items.length > 1 ? j / (items.length - 1) : 0), x + pad, yy + 11, 20, 20, { shape: 'ellipse', decorative: true })
      else shape(c, 'none', x + pad, yy + 11, 20, 20, { shape: 'ring', stroke: quiet(c, f), strokeWidth: 3, decorative: true })
      body(c, [para(t)], x + pad + 44, yy, cw - 2 * pad - 44, hh, { size: 24, color: bright ? ink(c) : quiet(c, f), on: f })
      yy += hh + 22
    })
  })
  // the node between the panels: a magenta disc holding a drawn arrow (no words)
  const ax = c.M + cw + gap / 2, ay = top + h / 2, af = solid(MG(c))
  shape(c, c.bodyBg, ax - 52, ay - 52, 104, 104, { shape: 'ellipse', decorative: true })
  shape(c, af, ax - 44, ay - 44, 88, 88, { shape: 'ellipse', animate: 'card' })
  const ac = onBg(c, af)
  shape(c, ac, ax - 22, ay - 4, 26, 8, { radius: 3, decorative: true })
  shape(c, ac, ax + 2, ay - 15, 22, 30, { shape: 'polygon', points: [[0, 0], [1, 0.5], [0, 1]], decorative: true })
}

/** The sales stages as one band of chevrons that steps cyan → magenta, the stage number in each; the stage's name and its exit rule under it. */
function processDfl(c: Ctx, s: C<'process'>) {
  footFlow(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.72) + 60
  const n = s.steps.length
  const notch = 44, gap = 10
  const cw = (inner(c) + (n - 1) * (notch - gap)) / n
  const bh = 170
  const lh = Math.min(100, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - notch - 16, 30))) + 8)
  const dh = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - notch - 16, 22))) + 12
  const block = bh + 40 + lh + 12 + dh
  const top = Math.round(y0 + Math.max(0, (c.bottom - y0 - block) * 0.5))
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gap - notch)
    const first = i === 0, last = i === n - 1
    const a = notch / cw
    const pts: Pt[] = first ? [[0, 0], [1 - a, 0], [1, 0.5], [1 - a, 1], [0, 1]] : last ? [[0, 0], [1, 0], [1, 1], [0, 1], [a, 0.5]] : [[0, 0], [1 - a, 0], [1, 0.5], [1 - a, 1], [0, 1], [a, 0.5]]
    const f = solid(flow(c, n > 1 ? i / (n - 1) : 0))
    shape(c, f, x, top, cw, bh, { shape: 'polygon', points: pts, animate: 'card' })
    const tx = x + (first ? 32 : notch + 22)
    text(c, 'metric', [para(n2(i))], tx, top, 130, bh, 60, { weight: 800, tracking: -1, valign: 'middle', min: 30, color: onBg(c, f), animate: false })
    const lx = x + (first ? 4 : notch - 6), lw = cw - notch - 16
    sub(c, st.label, lx, top + bh + 40, lw, lh, { size: 30 })
    body(c, [para(st.detail)], lx, top + bh + 40 + lh + 12, lw, c.bottom - (top + bh + 40 + lh + 12), { size: 22, min: 16 })
  })
}

/** points round a rounded top corner pair, for a cap that sits on a rounded card */
function capPoints(w: number, h: number, r: number, wave: (u: number) => number): Pt[] {
  const pts: Pt[] = []
  const arc = (cx: number, cy: number, a0: number, a1: number) => { for (let i = 0; i <= 4; i++) { const t = a0 + ((a1 - a0) * i) / 4; pts.push([(cx + r * Math.cos(t)) / w, (cy + r * Math.sin(t)) / h]) } }
  arc(r, r, Math.PI, Math.PI * 1.5)
  arc(w - r, r, Math.PI * 1.5, Math.PI * 2)
  for (let i = 0; i <= 16; i++) { const u = 1 - i / 16; pts.push([u, wave(u) / h]) }
  return pts.map(([x, y]) => [Math.round(Math.max(0, Math.min(1, x)) * 10000) / 10000, Math.round(Math.max(0, Math.min(1, y)) * 10000) / 10000] as Pt)
}
/** The plays as cards, each crowned with a coloured cap whose lower edge is one wave running across all the cards (so the caps read as one ribbon); the index in the cap, the play and its line under it. */
function pillarsDfl(c: Ctx, s: C<'pillars'>) {
  footFlow(c)
  const tw = inner(c) * (s.intro ? 0.52 : 0.72)
  const y0 = head(c, s.title, c.M, c.M, tw)
  if (s.intro) body(c, [para(s.intro)], c.M + inner(c) * 0.58, c.M + 6, inner(c) * 0.42, Math.min(220, Math.max(120, y0 - c.M + 40)), { size: 20 })
  const n = s.pillars.length
  const gap = 28
  const cw = (inner(c) - gap * (n - 1)) / n
  const top0 = Math.max(y0 + 50, c.M + 230)
  const pad = 40
  const capH = 150
  const on = panel(c)
  const hh = Math.min(110, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 2 * pad, 30))) + 8)
  const dh = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 2 * pad, 23))) + 10
  const hNeed = capH + 30 + hh + 14 + dh + pad + 30
  const room = c.bottom - top0
  const h = Math.min(room, Math.max(hNeed, Math.round(room * 0.8)))
  const top = Math.round(top0 + (room - h) * 0.4)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    card(c, x, top, cw, h, { radius: 20 })
    const wave = (u: number) => { const gx = (x + u * cw - c.M) / inner(c); return capH - 30 + Math.sin(gx * Math.PI * 2.4 + 0.4) * 22 }
    const f = solid(flow(c, n > 1 ? i / (n - 1) : 0))
    shape(c, f, x, top, cw, capH, { shape: 'polygon', points: capPoints(cw, capH, 20, wave), animate: 'card' })
    text(c, 'metric', [para(n2(i))], x + pad, top + 22, 160, 80, 60, { weight: 800, tracking: -1, valign: 'top', min: 32, color: onBg(c, f), animate: false })
    const ty = top + capH + 30
    sub(c, p.heading, x + pad, ty, cw - 2 * pad, hh, { size: 30 })
    body(c, [para(p.detail)], x + pad, ty + hh + 14, cw - 2 * pad, top + h - pad - (ty + hh + 14), { size: 23, min: 17, on })
  })
}

/** The plan along one ribbon wave across the slide: a ringed node per step on the wave (the last in magenta), each step's name and note alternately above and below it on a thin stem. */
function timelineDfl(c: Ctx, s: C<'timeline'>) {
  footFlow(c)
  const n = s.steps.length
  const span = `${s.steps[0]!.label} → ${s.steps[n - 1]!.label}`
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.72, { kicker: span.length <= 54 ? span : undefined }) + 30
  const cw = inner(c) / n
  const mid = Math.round(y0 + (c.bottom - y0) / 2)
  const amp = 26
  const wy = (x: number) => mid + Math.sin(((x - c.M) / inner(c)) * Math.PI * 2 + 0.3) * amp
  const ctrl = Array.from({ length: 9 }, (_, k) => wy(c.M + (inner(c) * k) / 8))
  ribbon(c, 0, c.W, [mid, ...ctrl, mid], [24, 40, 56, 44, 60, 48, 56, 40, 52, 36, 24].map((t) => t * 1.3), { from: CY(c), to: MG(c), alpha: 0.18 })
  ribbon(c, 0, c.W, [mid, ...ctrl, mid], [10, 14, 20, 16, 22, 18, 20, 14, 18, 12, 8], { from: CY(c), to: MG(c), alpha: 0.95 })
  const bw = Math.min(2 * cw - 40, 560)
  const half = mid - y0 - amp - 70
  s.steps.forEach((st, i) => {
    const cx = c.M + cw * i + cw / 2
    const cy = wy(cx)
    const up = i % 2 === 0
    const last = i === n - 1
    const col = last ? MG(c) : flow(c, n > 1 ? i / (n - 1) : 0)
    const x = Math.max(c.M, Math.min(c.W - c.M - bw, cx - bw / 2))
    const lh = Math.min(90, textNeed(c, 'heading', [para(st.label)], bw, 30) + 6)
    const dh = Math.min(half - lh - 8, textNeed(c, 'body', [para(st.detail)], bw, 22) + 8)
    const blockH = lh + 8 + dh
    const by = up ? Math.round(cy - 56 - blockH) : Math.round(cy + 56)
    shape(c, rule(c), cx - 1, up ? by + blockH + 6 : cy + 26, 2, up ? cy - 26 - (by + blockH + 6) : by - 6 - (cy + 26), { decorative: true })
    shape(c, c.bodyBg, cx - 24, cy - 24, 48, 48, { shape: 'ellipse', decorative: true })
    shape(c, 'none', cx - 24, cy - 24, 48, 48, { shape: 'ring', stroke: col, strokeWidth: 5, decorative: true })
    shape(c, col, cx - 10, cy - 10, 20, 20, { shape: 'ellipse', animate: 'accent', decorative: true })
    const align = x === cx - bw / 2 ? 'center' : x <= c.M ? 'left' : 'right'
    sub(c, st.label, x, by, bw, lh, { size: 30, align, valign: 'bottom', color: last ? mgT(c, 3) : cyT(c, 3) })
    body(c, [para(st.detail)], x, by + lh + 8, bw, dh, { size: 22, min: 16, align, color: ink(c) })
  })
}

/** One figure very large in cyan, what it is under it, the context as rows after flow marks; the picture on the right washed into the navy, the foot flow running under both. */
function bigNumberDfl(c: Ctx, s: C<'big-number'>) {
  const pw = c.photo ? Math.round(c.W * 0.36) : 0
  const has = sidePhoto(c, c.W - pw, pw, 'right')
  if (!has) {
    const b = c.W * 0.66
    ribbon(c, b, c.W, [c.H * 0.95, c.H * 0.7, c.H * 0.45, c.H * 0.2], [40, 120, 160, 90], { from: CY(c), to: MG(c), alpha: 0.22 })
    ribbon(c, b, c.W, [c.H * 0.98, c.H * 0.74, c.H * 0.4, c.H * 0.12], [14, 40, 60, 30], { from: CY(c), to: MG(c), alpha: 0.9 })
  }
  footFlow(c)
  const x = c.M, w = (has ? c.W - pw - 80 : c.W * 0.62) - c.M
  const y0 = s.title ? head(c, s.title, x, c.M, w, { size: 52, maxH: 140 }) + 10 : c.M
  const n = s.context.length
  const rowH = 74
  const ctxH = n * rowH
  const labelH = Math.min(120, textNeed(c, 'subtitle', [para(s.label)], w, 26) + 12)
  const vh = Math.max(160, c.bottom - ctxH - (n ? 36 : 0) - labelH - 16 - y0)
  text(c, 'metric', [para(s.value)], x, y0, w, vh, 230, { weight: 800, tracking: -4, valign: 'bottom', min: 80, color: cyT(c, 3), lineHeight: 1 })
  lead(c, s.label, x, y0 + vh + 8, w, labelH, { size: 26, weight: 500 })
  if (!n) return
  const top = c.bottom - ctxH
  s.context.forEach((t, i) => {
    const y = top + i * rowH
    shape(c, rule(c), x, y, w, 2, { decorative: true })
    dash(c, x, y + rowH / 2 - 3, 0.8)
    body(c, [para(t)], x + 72, y + 6, w - 72, rowH - 8, { size: 20, color: ink(c), valign: 'middle', min: 16 })
  })
}

/** The words large at the right after a drawn magenta quotation mark, the speaker under a flow mark; the picture on the left washed into the navy. */
function quoteDfl(c: Ctx, s: C<'quote'>) {
  // a quote slide is given the lighter surface as its ground; this design keeps the navy of every other slide
  const ground = pal(c).background
  if (c.bodyBg !== ground) { shape(c, ground, 0, 0, c.W, c.H, { decorative: true, z: -100 }); c.bodyBg = ground }
  const pw = c.photo ? Math.round(c.W * 0.36) : 0
  const has = sidePhoto(c, 0, pw, 'left')
  footFlow(c)
  const x = has ? pw + 100 : c.M + inner(c) * 0.08, w = c.W - c.M - x - (has ? 0 : inner(c) * 0.08)
  const aH = s.attribution ? 120 : 0
  const qNeed = Math.min(560, textNeed(c, 'quote', [para(s.quote)], w, 50) * 1.08 + 10)
  const markH = 120
  const block = markH + qNeed + 40 + aH
  const top = Math.max(c.M - 10, Math.round((c.bottom - block) / 2 + 10))
  // the quotation mark, drawn: two magenta commas, each a round head with a tail
  const qc = MG(c)
  for (const dx of [0, 50]) {
    shape(c, qc, x + dx, top + 24, 40, 40, { shape: 'ellipse', decorative: true })
    shape(c, qc, x + dx + 6, top + 50, 30, 40, { shape: 'polygon', points: [[0.35, 0], [1, 0], [0.1, 1], [0, 0.9]], decorative: true })
  }
  const qy = top + markH
  const qh = Math.min(qNeed, c.bottom - qy - aH)
  text(c, 'quote', [para(s.quote)], x, qy, w, qh, 50, { weight: 700, lineHeight: 1.2, min: 30, valign: 'top', color: ink(c) })
  if (!s.attribution) return
  const ay = qy + qh + 40
  const m = s.attribution.match(/^([^,]{2,50}),\s*(.+)$/)
  const tx = dash(c, x, ay + 20)
  sub(c, m ? m[1]!.trim() : s.attribution, tx + 6, ay, w - (tx + 6 - x), 48, { size: 28, valign: 'middle' })
  if (m) caps(c, m[2]!.trim(), tx + 6, ay + 54, w - (tx + 6 - x), 34)
}
const quoteFits = (c: Ctx, s: C<'quote'>) => wide(c) && s.quote.length <= 240

/** The picture on the right with a wavy left edge traced by a vertical ribbon; at the left the heading and the points as rows with index badges (the first in cyan) on rules. */
function splitDfl(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(c.W * 0.42), px = c.W - pw
  c.els.push({ type: 'image', id: c.id(), x: px, y: 0, width: pw, height: c.H, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, alt: s.imageAlt, fit: 'cover', clip: 'none', prompt: s.imagePrompt, ...(s.imageUrl ? { src: s.imageUrl } : {}), ...(s.imageAttribution ? { attribution: s.imageAttribution } : {}), animation: { type: 'kenburns' as const, delay: 0, duration: 24000 } } as never)
  // the wavy edge: the ground drawn over the picture's left side, then the ribbon along it
  const edge = (u: number) => 70 + Math.sin(u * Math.PI * 1.6 + 0.3) * 50
  const ew = 140
  const pts: Pt[] = [[0, 0], ...Array.from({ length: 21 }, (_, i) => [edge(i / 20) / ew, i / 20] as Pt), [0, 1]]
  shape(c, c.bodyBg, px - 2, 0, ew, c.H, { shape: 'polygon', points: pts.map(([a, b]) => [Math.round(Math.min(1, a) * 10000) / 10000, b]), decorative: true })
  const ctrl = Array.from({ length: 9 }, (_, k) => px - 2 + edge(k / 8))
  ribbon(c, 0, c.H, ctrl, [10, 18, 26, 20, 30, 22, 26, 16, 10], { from: CY(c), to: MG(c), alpha: 0.95, vertical: true })
  ribbon(c, 0, c.H, ctrl.map((v) => v + 26), [4, 8, 12, 10, 14, 10, 12, 8, 4], { from: MG(c), to: CY(c), alpha: 0.7, vertical: true })
  footFlow(c, { to: px })
  const x = c.M, w = px - c.M - 90
  const y0 = head(c, s.title, x, c.M, w) + 50
  const n = s.bullets.length
  const gap = 16
  const rh = Math.min(150, (c.bottom - y0 - gap * (n - 1)) / Math.max(1, n))
  s.bullets.forEach((b, i) => {
    const y = y0 + i * (rh + gap)
    const first = i === 0
    badge(c, n2(i), x, y + 4, 56, 56, first ? CY(c) : mix(c.bodyBg, CY(c), 0.22), 20)
    body(c, [para(b)], x + 80, y, w - 80, rh - 14, { size: first ? 26 : 24, color: first ? ink(c) : mix(ink(c), c.bodyBg, 0.14), weight: first ? 600 : 400, min: 18, valign: 'top' })
    if (i < n - 1) shape(c, rule(c), x + 80, Math.round(y + rh + gap / 2 - 1), w - 80, 2, { decorative: true })
  })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'dfl-lanes': { draw: agendaDfl, fits: wide } },
    metrics: { 'dfl-tiles': { draw: metricsDfl, fits: wide } },
    chart: { 'dfl-current': { draw: chartDfl, fits: wide } },
    funnel: { 'dfl-stream': { draw: funnelDfl, fits: wide } },
    table: { 'dfl-ledger': { draw: tableDfl, fits: wide } },
    comparison: { 'dfl-crossover': { draw: comparisonDfl, fits: wide } },
    process: { 'dfl-chevrons': { draw: processDfl, fits: wide } },
    pillars: { 'dfl-plays': { draw: pillarsDfl, fits: wide } },
    timeline: { 'dfl-wave': { draw: timelineDfl, fits: wide } },
    'big-number': { 'dfl-target': { draw: bigNumberDfl, own: true, fits: wide } },
    quote: { 'dfl-voice': { draw: quoteDfl, own: true, fits: quoteFits } },
    'split-image-text': { 'dfl-brief': { draw: splitDfl, fits: wide } },
  },
  covers: { 'dfl-cover': { draw: coverDfl, fits: wide } },
}
