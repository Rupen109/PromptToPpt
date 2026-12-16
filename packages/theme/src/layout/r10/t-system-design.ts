import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { contentImage, contrastRatio, fmt, inner, mix, n2, pal, para, picture, shape, solid, text, textNeed, withUnit, type Ctx, type Cover, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 10, Technology (docs/TEMPLATE_REDESIGN_PLAN.md "Round 10"): System Design, redesigned. Its compositions, none shared with any other template.
 *  · SYSTEM DESIGN (dark)  sdz-*  "whiteboard blueprint": deep ink-blue drawing paper with a fine cyan grid inside a sheet frame with corner marks. Every slide is drawn
 *    like an architecture diagram: outlined boxes with port dots, orthogonal connectors with arrowheads, dashed trust boundaries and small monospace readings. White and
 *    cyan lines, with exactly ONE coral highlight per slide (the hot path, the slowest hop, the store, the figure that matters). Pictures sit in framed panels.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
const wide = (c: Ctx) => c.W >= c.H * 1.6
const ink = (c: Ctx) => pal(c).textPrimary
const isDarkBg = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
/** the cyan of the wires and readings: the design's primary when it shows on the paper, else the ink */
const cyan = (c: Ctx) => (contrastRatio(pal(c).primary, c.bodyBg) >= 3 ? pal(c).primary : ink(c))
/** the one coral highlight: the design's accent when it shows on the paper (and is not the cyan), else its secondary, else the ink */
const coral = (c: Ctx) => [pal(c).accent, pal(c).secondary].find((x) => contrastRatio(x, c.bodyBg) >= 3 && x.toLowerCase() !== cyan(c).toLowerCase()) ?? ink(c)
/** the white pen of the box outlines */
const pen = (c: Ctx) => mix(ink(c), c.bodyBg, 0.25)
/** quiet supporting text */
const quiet = (c: Ctx) => mix(ink(c), c.bodyBg, 0.3)
/** the faint line of boundaries and rules */
const faint = (c: Ctx) => mix(c.bodyBg, cyan(c), 0.42)
/** the fill of a box: the paper with a breath of cyan */
const boxFill = (c: Ctx) => mix(c.bodyBg, cyan(c), isDarkBg(c) ? 0.08 : 0.06)
/** the fill of the hot box: a breath of coral */
const hotFill = (c: Ctx) => mix(c.bodyBg, coral(c), isDarkBg(c) ? 0.12 : 0.08)
/** coral as a fill that holds text, and the ink on it */
const coralSolid = (c: Ctx) => solid(coral(c))
const onCoral = (c: Ctx) => { const f = coralSolid(c); return ['#0B0F1A', '#FFFFFF'].sort((a, b) => contrastRatio(b, f) - contrastRatio(a, f))[0]! }

// ─────────────────────────── the signature ───────────────────────────

/** The drawing paper behind everything: a fine cyan grid (every fourth line stronger), a sheet frame inset from the edge and L-shaped corner marks. Locked decoration. */
function paper(c: Ctx) {
  const step = Math.round(c.W / 40)
  const minor = mix(c.bodyBg, cyan(c), isDarkBg(c) ? 0.07 : 0.08), major = mix(c.bodyBg, cyan(c), isDarkBg(c) ? 0.15 : 0.16)
  const dz = () => -80 + c.els.filter((e) => e.decorative).length
  for (let x = step, i = 1; x < c.W; x += step, i++) shape(c, i % 4 === 0 ? major : minor, x, 0, 1, c.H, { decorative: true, z: dz() })
  for (let y = step, i = 1; y < c.H; y += step, i++) shape(c, i % 4 === 0 ? major : minor, 0, y, c.W, 1, { decorative: true, z: dz() })
  const f = Math.round(c.M * 0.3)
  shape(c, 'none', f, f, c.W - 2 * f, c.H - 2 * f, { stroke: mix(c.bodyBg, cyan(c), 0.3), strokeWidth: 2, decorative: true, z: dz() })
  const mark = mix(c.bodyBg, cyan(c), 0.7), L = 40, t = 4
  for (const [x, y, sx, sy] of [[f, f, 1, 1], [c.W - f, f, -1, 1], [f, c.H - f, 1, -1], [c.W - f, c.H - f, -1, -1]] as const) {
    shape(c, mark, sx > 0 ? x : x - L, sy > 0 ? y : y - t, L, t, { decorative: true, z: dz() })
    shape(c, mark, sx > 0 ? x : x - t, sy > 0 ? y : y - L, t, L, { decorative: true, z: dz() })
  }
}

/** a port dot: a small ring on a box's edge */
function port(c: Ctx, cx: number, cy: number, hot = false) {
  const r = 8
  shape(c, c.bodyBg, Math.round(cx - r), Math.round(cy - r), 2 * r, 2 * r, { shape: 'ellipse', stroke: hot ? coral(c) : cyan(c), strokeWidth: 3, decorative: true })
}

/** A diagram box: outlined in the white pen (coral when it is the hot one), the paper with a breath of colour inside, port dots on the named edges (l, r, t, b). */
function box(c: Ctx, x: number, y: number, w: number, h: number, o: { hot?: boolean; ports?: string; animate?: false } = {}) {
  shape(c, o.hot ? hotFill(c) : boxFill(c), Math.round(x), Math.round(y), Math.round(w), Math.round(h), { radius: 4, stroke: o.hot ? coral(c) : pen(c), strokeWidth: 2, animate: o.animate === false ? false : 'card' })
  for (const p of o.ports ?? '') port(c, p === 'l' ? x : p === 'r' ? x + w : x + w / 2, p === 't' ? y : p === 'b' ? y + h : y + h / 2, o.hot)
}

/** a dashed boundary (a trust boundary, a zone, a group) */
function boundary(c: Ctx, x: number, y: number, w: number, h: number, color?: string) {
  const b = shape(c, 'none', Math.round(x), Math.round(y), Math.round(w), Math.round(h), { radius: 8, stroke: color ?? faint(c), strokeWidth: 2, decorative: true })
  ;(b as { strokeDash?: string }).strokeDash = 'dash'
}

type Pt = readonly [number, number]
/** An orthogonal connector through the given points (each leg horizontal or vertical), with an arrowhead at the end unless told otherwise. Locked decoration. */
function wire(c: Ctx, pts: Pt[], o: { arrow?: boolean; color?: string; w?: number; dashed?: boolean } = {}) {
  const col = o.color ?? cyan(c), t = o.w ?? 3, arrow = o.arrow ?? true, A = 16
  const p = pts.map(([x, y]) => [Math.round(x), Math.round(y)] as [number, number])
  if (p.length < 2) return
  // the arrowhead sits on the end point: pull the last leg back so the line does not poke through its tip
  const [ax, ay] = p[p.length - 2]!, [bx, by] = p[p.length - 1]!
  const dir = bx > ax ? 'r' : bx < ax ? 'l' : by > ay ? 'd' : 'u'
  if (arrow) p[p.length - 1] = [bx - (dir === 'r' ? A - 2 : dir === 'l' ? 2 - A : 0), by - (dir === 'd' ? A - 2 : dir === 'u' ? 2 - A : 0)]
  for (let i = 1; i < p.length; i++) {
    const [x0, y0] = p[i - 1]!, [x1, y1] = p[i]!
    if (y0 === y1) {
      if (x0 === x1) continue
      const l = shape(c, col, Math.min(x0, x1) - (i > 1 ? t / 2 : 0), y0 - t / 2, Math.abs(x1 - x0) + (i > 1 ? t / 2 : 0), t, o.dashed ? { shape: 'line', decorative: true } : { decorative: true })
      if (o.dashed) (l as { strokeDash?: string }).strokeDash = 'dash'
    } else {
      const len = Math.abs(y1 - y0) + (i > 1 ? t / 2 : 0), top = Math.min(y0, y1) - (i > 1 && y1 > y0 ? t / 2 : 0)
      if (o.dashed) { const l = shape(c, col, x0 - len / 2, top + len / 2 - t / 2, len, t, { shape: 'line', rotation: 90, decorative: true }); (l as { strokeDash?: string }).strokeDash = 'dash' }
      else shape(c, col, x0 - t / 2, top, t, len, { decorative: true })
    }
  }
  if (arrow) shape(c, col, bx - A / 2 - (dir === 'r' ? A / 2 : dir === 'l' ? -A / 2 : 0), by - A / 2 - (dir === 'd' ? A / 2 : dir === 'u' ? -A / 2 : 0), A, A, { shape: 'triangle', rotation: dir === 'r' ? 90 : dir === 'd' ? 180 : dir === 'l' ? 270 : 0, decorative: true })
}

/** a small monospace reading ("01", "12 ms", "L2"): the heading face, never animated */
const tag = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number; weight?: number; min?: number } = {}) =>
  text(c, 'metric', [para(t)], Math.round(x), Math.round(y), Math.round(w), Math.round(h), o.size ?? 22, { weight: o.weight ?? 400, color: o.color ?? cyan(c), align: o.align ?? 'left', valign: o.valign ?? 'middle', min: o.min ?? 16, animate: false, tracking: 0, lineHeight: 1.1 })
/** a reading on a chip that straddles a box edge (a latency, a count): the chip is the paper colour so the line never runs through the words */
function chip(c: Ctx, t: string, x: number, y: number, w: number, h: number, hot = false) {
  shape(c, c.bodyBg, Math.round(x), Math.round(y), Math.round(w), Math.round(h), { radius: 4, stroke: hot ? coral(c) : faint(c), strokeWidth: 2, animate: false })
  tag(c, t, x + 4, y, w - 8, h, { align: 'center', size: 20, color: hot ? coral(c) : cyan(c), weight: hot ? 700 : 400 })
}

/** The heading of every content slide in the mono face, bold and tight; a wire leaves it from a port dot under its first letter. Returns the y under it. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; maxH?: number; stub?: boolean } = {}): number {
  const size = o.size ?? 54
  const ps = [para(title)]
  const h = Math.round(Math.min(o.maxH ?? size * 2.5, Math.max(size * 1.2, textNeed(c, 'title', ps, w, size) * 1.04 + 4)))
  text(c, 'title', ps, x, y, w, h, size, { weight: 700, tracking: -1, lineHeight: 1.1, min: 36, valign: 'top' })
  port(c, x + 8, y + h + 18)
  if (o.stub !== false) wire(c, [[x + 16, y + h + 18], [x + 150, y + h + 18]])
  return y + h + 36
}
/** a box label in the mono face */
const label = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; align?: 'left' | 'center'; valign?: 'top' | 'middle' | 'bottom'; color?: string; min?: number } = {}) =>
  text(c, 'heading', [para(t)], Math.round(x), Math.round(y), Math.round(w), Math.round(h), o.size ?? 22, { weight: 700, uppercase: false, tracking: -0.5, min: o.min ?? 22, animate: false, align: o.align ?? 'left', valign: o.valign ?? 'top', lineHeight: 1.12, ...(o.color ? { color: o.color } : {}) })
/** body text in the sans face */
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; weight?: number; byParagraph?: boolean } = {}) =>
  text(c, 'body', ps, Math.round(x), Math.round(y), Math.round(w), Math.round(h), o.size ?? 17, { min: 22, animate: o.byParagraph ? undefined : false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.byParagraph ? { byParagraph: true } : {}), ...(o.weight ? { weight: o.weight } : {}) })
/** a small note under a figure inside a box */
const note = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center' } = {}) =>
  text(c, 'caption', [para(t)], Math.round(x), Math.round(y), Math.round(w), Math.round(h), 18, { min: 16, animate: false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left' })

/** the parts of a subtitle written with separators ("Design review · Larkspur Engineering") */
const parts = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)
/** a latency written in words ("8 ms", "1.5 s"): its value in ms and its text; null when there is none */
function latency(t: string): { ms: number; text: string } | null {
  const m = t.match(/(\d+(?:\.\d+)?)\s?(ms|s)\b/)
  if (!m) return null
  const v = Number.parseFloat(m[1]!)
  return Number.isFinite(v) ? { ms: m[2] === 's' ? v * 1000 : v, text: m[0] } : null
}

/**
 * A picture in a framed panel: a hairline frame, the picture inset in it with a faint wash of the paper, cyan corner marks just outside the frame and a port on the named
 * edge. `src`: the slide's photo, or the split slide's own picture.
 */
function framed(c: Ctx, x: number, y: number, w: number, h: number, src: { kind: 'photo' } | { kind: 'split'; s: C<'split-image-text'> }, portAt?: 'l' | 'r' | 'b' | 't') {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h)
  const inset = 14
  shape(c, 'none', x, y, w, h, { stroke: pen(c), strokeWidth: 2, decorative: true })
  if (src.kind === 'photo') { if (!c.photo) return false; picture(c, c.photo, x + inset, y + inset, w - 2 * inset, h - 2 * inset, { kb: false, radius: 2 }) }
  else contentImage(c, src.s, x + inset, y + inset, w - 2 * inset, h - 2 * inset, 2)
  const el = c.els[c.els.length - 1] as { type: string; overlay?: unknown }
  const g = c.bodyBg.slice(0, 7)
  if (el.type === 'image') el.overlay = { from: `${g}00`, to: `${g}8C`, angle: 180, opacity: 1 }
  const mark = cyan(c), L = 34, t = 4, o = 10
  for (const [cx, cy, sx, sy] of [[x - o, y - o, 1, 1], [x + w + o, y - o, -1, 1], [x - o, y + h + o, 1, -1], [x + w + o, y + h + o, -1, -1]] as const) {
    shape(c, mark, sx > 0 ? cx : cx - L, sy > 0 ? cy : cy - t, L, t, { decorative: true })
    shape(c, mark, sx > 0 ? cx : cx - t, sy > 0 ? cy : cy - L, t, L, { decorative: true })
  }
  if (portAt) port(c, portAt === 'l' ? x : portAt === 'r' ? x + w : x + w / 2, portAt === 't' ? y : portAt === 'b' ? y + h : y + h / 2)
  return true
}

/** a quote or big-number slide is given the lighter surface as its ground; this design keeps its paper on every slide (a locked full-bleed ground under everything) */
function keepPaper(c: Ctx) {
  const ground = pal(c).background
  if (c.bodyBg !== ground) { shape(c, ground, 0, 0, c.W, c.H, { decorative: true, z: -100 }); c.bodyBg = ground }
}

// ═══════════════════════════ COVERS ═══════════════════════════

/**
 * The request path of the cover: four boxes joined by arrows (a client, a gateway, a service and the store, drawn, never written: the cover holds no words of its own),
 * each with its index and two faint lines standing for its contents; the last one in coral, a dashed boundary round the two inner ones.
 */
function requestPath(c: Ctx, x: number, y: number, w: number, h: number) {
  const gap = Math.round(w * 0.06)
  const bw = (w - gap * 3) / 4
  boundary(c, x + bw + gap - 22, y - 22, 2 * bw + gap + 44, h + 44)
  for (let i = 0; i < 4; i++) {
    const bx = x + i * (bw + gap), hot = i === 3
    box(c, bx, y, bw, h, { hot, ports: i === 0 ? 'r' : i === 3 ? 'lt' : 'lr' })
    tag(c, n2(i), bx + 20, y, 56, h, { size: 22, weight: 700, color: hot ? coral(c) : cyan(c) })
    const lx = bx + 92, lw = bw - 92 - 28, bar = hot ? mix(hotFill(c), coral(c), 0.45) : faint(c)
    shape(c, bar, lx, y + h / 2 - 14, lw, 6, { radius: 3, decorative: true })
    shape(c, bar, lx, y + h / 2 + 8, Math.round(lw * 0.6), 6, { radius: 3, decorative: true })
    if (i < 3) wire(c, [[bx + bw + 9, y + h / 2], [bx + bw + gap - 9, y + h / 2]])
  }
  return { storeX: x + 3 * (bw + gap) + bw / 2 }
}

/** Title: the deck's kicker in cyan mono, the title very large, its line under it; the request path along the foot, and the picture in a framed panel at the right, wired to the store. */
function coverTitle(c: Ctx, s: Cover) {
  paper(c)
  const has = !!c.photo
  const pathH = 100, pathY = c.bottom - pathH - 18
  const pw = has ? Math.round(c.W * 0.33) : 0
  const px = c.W - c.M - pw, ph = pathY - 80 - c.M
  if (has) framed(c, px, c.M, pw, ph, { kind: 'photo' }, 'b')
  const x = c.M, w = (has ? px - 80 : c.W - c.M) - x
  const ps = parts(s.subtitle)
  const kicker = ps.length >= 2 && ps[0]!.length <= 48 ? ps[0]! : ''
  const line = ps.length >= 2 ? ps[1]! : ps[0] ?? ''
  const foot = ps.length >= 3 ? ps.slice(2) : []
  let y = c.M + 4
  if (kicker) { tag(c, `// ${kicker}`, x, y, w, 40, { size: 28, valign: 'top' }); y += 64 }
  const room = pathY - 70 - y - (line ? 110 : 0) - (foot.length ? 56 : 0)
  const size = 92
  const th = Math.round(Math.min(room, Math.max(size * 1.15, textNeed(c, 'title', [para(s.title)], w, size) * 1.04 + 6)))
  text(c, 'title', [para(s.title)], x, y, w, th, size, { weight: 700, tracking: -2, lineHeight: 1.06, valign: 'top', min: 48 })
  y += th + 24
  if (line) { body(c, [para(line)], x, y, w * 0.94, 96, { size: 20, color: ink(c) }); y += 110 }
  if (foot.length) tag(c, foot.join('  ·  '), x, y, w, 40, { size: 22, color: quiet(c), valign: 'top' })
  const { storeX } = requestPath(c, c.M, pathY, inner(c), pathH)
  if (has) wire(c, [[storeX, pathY - 9], [storeX, c.M + ph + 9]], { arrow: false, dashed: true, color: faint(c) })
}

/** Section: the section name large inside a dashed boundary with a port, its line under it; the picture in a framed panel at the right, wired to the boundary. */
function coverSection(c: Ctx, s: Cover) {
  paper(c)
  const has = !!c.photo
  const pw = has ? Math.round(c.W * 0.32) : 0
  const px = c.W - c.M - pw
  if (has) framed(c, px, c.M, pw, c.bottom - c.M, { kind: 'photo' }, 'l')
  const x = c.M + 40, w = (has ? px - 140 : c.W - c.M - 40) - x
  const size = 88
  const th = Math.round(Math.min(c.H * 0.42, Math.max(size * 1.15, textNeed(c, 'title', [para(s.title)], w, size) * 1.04 + 6)))
  const sh = s.subtitle ? Math.min(150, textNeed(c, 'body', [para(s.subtitle)], w, 18) + 12) : 0
  const blockH = th + (sh ? 30 + sh : 0)
  const y = Math.round((c.H - blockH) / 2)
  boundary(c, x - 40, y - 50, w + 80, blockH + 100)
  port(c, x - 40, y + blockH / 2)
  text(c, 'title', [para(s.title)], x, y, w, th, size, { weight: 700, tracking: -2, lineHeight: 1.06, valign: 'bottom', min: 44 })
  if (s.subtitle) body(c, [para(s.subtitle)], x, y + th + 30, w, sh, { size: 18 })
  if (has) wire(c, [[x + w + 40 + 9, y + blockH / 2], [px - 9, y + blockH / 2]])
}

/**
 * Closing: a pure whiteboard slide with no picture (the board is the picture): the closing words very large inside a dashed boundary, wired down to the contact lines drawn
 * as endpoint boxes along the foot and joined by a bus, the first one in coral.
 */
function coverClosing(c: Ctx, s: Cover) {
  paper(c)
  const ps = parts(s.subtitle).slice(0, 3)
  const fh = ps.length ? 150 : 0
  const footY = c.bottom - fh
  const x = c.M + 50, w = c.W - c.M - 50 - x
  const room = (ps.length ? footY - 120 : c.bottom - 40) - (c.M + 40)
  const size = 128
  const th = Math.round(Math.min(room, Math.max(size * 1.15, textNeed(c, 'title', [para(s.title)], w, size) * 1.04 + 6)))
  const ty = Math.round(c.M + 40 + (room - th) * 0.5)
  boundary(c, c.M, ty - 40, inner(c), th + 80)
  text(c, 'title', [para(s.title)], x, ty, w, th, size, { weight: 700, tracking: -2, lineHeight: 1.04, valign: 'middle', min: 48 })
  if (!ps.length) return
  port(c, c.M + inner(c) / 2, ty + th + 40)
  const n = ps.length, gap = 70
  const bw = (inner(c) - gap * (n - 1)) / n
  const busY = footY - 40
  wire(c, [[c.M + inner(c) / 2, ty + th + 48], [c.M + inner(c) / 2, busY]], { arrow: false })
  ps.forEach((p, i) => {
    const bx = c.M + i * (bw + gap), hot = i === 0
    wire(c, [[c.M + inner(c) / 2, busY], [bx + bw / 2, busY], [bx + bw / 2, footY - 9]], hot ? { color: coral(c) } : {})
    box(c, bx, footY, bw, fh, { hot, ports: 't' })
    const m = p.match(/^([^:]{2,22}):\s+(.+)$/)
    if (m) {
      tag(c, m[1]!.toLowerCase(), bx + 28, footY + 20, bw - 56, 34, { size: 20, color: hot ? coral(c) : cyan(c), valign: 'top' })
      body(c, [para(m[2]!)], bx + 28, footY + 60, bw - 56, fh - 76, { size: 18, color: ink(c), weight: 500 })
    } else body(c, [para(p)], bx + 28, footY + 20, bw - 56, fh - 40, { size: 18, color: ink(c), weight: 500, valign: 'middle' })
  })
}

function coverSdz(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The contents as a service registry: a cyan bus down the middle, each item a box wired off it (its name at the left, its line at the right), its index on the bus; the last item in coral. */
function agendaSdz(c: Ctx, s: C<'agenda'>) {
  paper(c)
  const lw = Math.round(inner(c) * 0.3)
  const yh = head(c, s.title, c.M, c.M + 10, lw, { size: 60, maxH: 340, stub: false }) - 18
  const n = s.items.length
  const busX = c.M + lw + 130, bx = busX + 70, bw = c.W - c.M - bx
  const gap = n > 6 ? 14 : 22
  const top = c.M + 10
  const rh = Math.min(118, (c.bottom - top - gap * (n - 1)) / n)
  const y0 = Math.round(top + (c.bottom - top - (rh * n + gap * (n - 1))) * 0.5)
  const firstY = y0 + rh / 2, lastY = y0 + (n - 1) * (rh + gap) + rh / 2
  wire(c, [[busX, Math.min(firstY, yh)], [busX, Math.max(lastY, yh)]], { arrow: false })
  wire(c, [[c.M + 16, yh], [busX - 8, yh]], { arrow: false })
  const anyDetail = s.items.some((it) => it.detail)
  const nameW = anyDetail ? Math.round(bw * 0.42) : bw - 56
  s.items.forEach((it, i) => {
    const y = y0 + i * (rh + gap), hot = i === n - 1, cy = y + rh / 2
    shape(c, hot ? coral(c) : cyan(c), busX - 6, cy - 6, 12, 12, { decorative: true })
    tag(c, n2(i), busX - 96, cy - 18, 76, 36, { align: 'right', size: 22, color: hot ? coral(c) : quiet(c), weight: 700 })
    wire(c, [[busX + 6, cy], [bx - 9, cy]], hot ? { color: coral(c) } : {})
    box(c, bx, y, bw, rh, { hot, ports: 'l' })
    label(c, it.label, bx + 30, y + 6, nameW - 30, rh - 12, { size: 26, valign: 'middle', ...(hot ? { color: coral(c) } : {}) })
    if (it.detail) body(c, [para(it.detail)], bx + nameW + 24, y + 6, bw - nameW - 24 - 28, rh - 12, { size: 18, valign: 'middle' })
  })
}

/** One figure very large in coral, what it is under it, and the context as callout boxes hanging off a bus under the figure (a small tree); the picture in a framed panel at the right. */
function bigNumberSdz(c: Ctx, s: C<'big-number'>) {
  keepPaper(c)
  paper(c)
  const pw = c.photo ? Math.round(c.W * 0.32) : 0
  const has = pw > 0 && framed(c, c.W - c.M - pw, c.M, pw, c.bottom - c.M, { kind: 'photo' }, 'l')
  const x = c.M, w = (has ? c.W - c.M - pw - 90 : c.W - c.M) - x
  const y0 = s.title ? head(c, s.title, x, c.M + 10, w, { size: 48 }) + 4 : c.M
  const n = s.context.length
  const cw = n ? (w - 40 * (n - 1)) / n : 0
  const ch = n ? Math.min(230, Math.max(120, Math.max(...s.context.map((t) => textNeed(c, 'body', [para(t)], cw - 48, 16))) + 66)) : 0
  const ctxTop = c.bottom - ch
  const busY = ctxTop - 46
  const labelH = Math.min(120, textNeed(c, 'body', [para(s.label)], w * 0.92, 22) + 10)
  const vh = Math.max(120, (n ? busY - 40 : c.bottom) - labelH - 16 - y0)
  const v = text(c, 'metric', [para(s.value)], x, y0, w, vh, 300, { weight: 700, tracking: -6, valign: 'bottom', min: 80, color: coral(c), lineHeight: 1 })
  body(c, [para(s.label)], x, y0 + vh + 10, w * 0.92, labelH, { size: 22, color: ink(c), weight: 500 })
  if (has) wire(c, [[Math.min(x + w, x + v.fontSize * 0.62 * s.value.length + 40), y0 + vh - v.fontSize * 0.42], [c.W - c.M - pw - 9, y0 + vh - v.fontSize * 0.42]], { dashed: true, arrow: false, color: faint(c) })
  if (!n) return
  const centres = s.context.map((_, i) => x + i * (cw + 40) + cw / 2)
  wire(c, [[x + 8, y0 + vh + labelH + 18], [x + 8, busY], [centres[n - 1]!, busY]], { arrow: false })
  port(c, x + 8, y0 + vh + labelH + 18)
  s.context.forEach((t, i) => {
    const bx = x + i * (cw + 40)
    wire(c, [[centres[i]!, busY], [centres[i]!, ctxTop - 9]])
    box(c, bx, ctxTop, cw, ch, { ports: 't' })
    tag(c, n2(i), bx + 20, ctxTop + 12, 60, 26, { size: 18, color: quiet(c), valign: 'top' })
    body(c, [para(t)], bx + 24, ctxTop + 44, cw - 48, ch - 56, { size: 16, color: ink(c) })
  })
}

/**
 * The architecture as a topology: each layer a lane inside a dashed trust boundary, its name in mono at the left; its parts as boxes with ports, every part wired to the
 * nearest part of the next layer by an orthogonal connector. One part (the first of the layer above the last) is the hot one, in coral.
 */
function architectureSdz(c: Ctx, s: C<'architecture'>) {
  paper(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.8) + 10
  const n = s.layers.length
  const noteH = s.note ? 46 : 0
  const gap = 46
  const laneH = Math.min(190, (c.bottom - noteH - y0 - gap * (n - 1)) / n)
  const total = laneH * n + gap * (n - 1)
  const top = Math.round(y0 + (c.bottom - noteH - y0 - total) * 0.3)
  const lw = 250
  const ix = c.M + lw, iw = c.W - c.M - 28 - ix
  const maxN = Math.max(...s.layers.map((l) => l.items.length))
  const igap = 28
  const bw = Math.min(330, (iw - igap * (maxN - 1)) / maxN)
  const pad = 20, bh = laneH - 2 * pad
  const hotLayer = Math.max(0, n - 2)
  const xsOf = (k: number) => { const m = s.layers[k]!.items.length, rowW = m * bw + (m - 1) * igap, x0 = ix + (iw - rowW) / 2; return s.layers[k]!.items.map((_, j) => x0 + j * (bw + igap)) }
  // the connectors first, so the boxes sit over their ends
  for (let k = 0; k < n - 1; k++) {
    const a = xsOf(k).map((x) => x + bw / 2), b = xsOf(k + 1).map((x) => x + bw / 2)
    const yA = top + k * (laneH + gap) + pad + bh, yB = top + (k + 1) * (laneH + gap) + pad, mid = Math.round((yA + yB) / 2)
    const near = (x: number, list: number[]) => list.reduce((best, v) => (Math.abs(v - x) < Math.abs(best - x) ? v : best), list[0]!)
    const edges = new Set<string>()
    a.forEach((xa) => edges.add(`${xa}|${near(xa, b)}`))
    b.forEach((xb) => edges.add(`${near(xb, a)}|${xb}`))
    for (const e of edges) {
      const [xa, xb] = e.split('|').map(Number) as [number, number]
      const hot = k + 1 === hotLayer && Math.abs(xb - b[0]!) < 1 && Math.abs(xa - near(b[0]!, a)) < 1
      wire(c, Math.abs(xa - xb) < 2 ? [[xa, yA + 9], [xb, yB - 9]] : [[xa, yA + 9], [xa, mid], [xb, mid], [xb, yB - 9]], hot ? { color: coral(c) } : {})
    }
  }
  s.layers.forEach((layer, k) => {
    const y = top + k * (laneH + gap)
    boundary(c, c.M, y, inner(c), laneH)
    tag(c, n2(k), c.M + 24, y + 14, 80, 28, { size: 18, color: quiet(c), valign: 'top' })
    label(c, layer.name, c.M + 24, y + 44, lw - 48, laneH - 58, { size: 22, color: cyan(c), valign: 'top' })
    xsOf(k).forEach((bx, j) => {
      const hot = k === hotLayer && j === 0
      box(c, bx, y + pad, bw, bh, { hot, ports: `${k > 0 ? 't' : ''}${k < n - 1 ? 'b' : ''}` })
      label(c, layer.items[j]!, bx + 14, y + pad + 6, bw - 28, bh - 12, { size: 22, align: 'center', valign: 'middle', ...(hot ? { color: coral(c) } : {}) })
    })
  })
  if (s.note) note(c, s.note, c.M, c.bottom - 36, inner(c), 36, { valign: 'bottom' })
}

/**
 * The path of one request: each step a box on one line, joined by arrows; the step's latency on a chip over its box and its line under it. When every step names its
 * latency, a latency budget runs along the foot: one segment per step to scale, the slowest in coral, the total at the end of a dimension line.
 */
function processSdz(c: Ctx, s: C<'process'>) {
  paper(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.8) + 30
  const n = s.steps.length
  const lat = s.steps.map((st) => latency(st.detail) ?? latency(st.label))
  // the latency is on the chip: the line under the box drops it (and the separator before it) when it ends the line
  const details = s.steps.map((st, i) => { const l = lat[i]; if (!l) return st.detail; const t = st.detail.replace(new RegExp(`\\s*[·,;:–—-]?\\s*${l.text.replace(/[.]/g, '\\.')}\\s*$`), '').trim(); return t || st.detail })
  const budget = lat.every((l) => l !== null) && n >= 2
  const slow = budget ? lat.reduce((bi, l, i) => (l!.ms > lat[bi]!.ms ? i : bi), 0) : -1
  const gap = 80
  const bw = (inner(c) - gap * (n - 1)) / n
  const bh = 140
  const barH = budget ? 170 : 0
  const dNeed = Math.max(...details.map((t) => textNeed(c, 'body', [para(t)], bw, 18))) + 12
  const roomAll = c.bottom - y0 - 26
  const dH = Math.min(roomAll - bh - 32 - barH, Math.max(dNeed, 120))
  const by = y0 + 26 + Math.round((roomAll - (bh + 32 + dH + barH)) * 0.55)
  const dTop = by + bh + 32
  s.steps.forEach((st, i) => {
    const x = c.M + i * (bw + gap), hot = i === slow
    box(c, x, by, bw, bh, { hot, ports: `${i > 0 ? 'l' : ''}${i < n - 1 ? 'r' : ''}` })
    tag(c, n2(i), x + 16, by + 10, 60, 28, { size: 18, color: quiet(c), valign: 'top' })
    label(c, st.label, x + 14, by + 30, bw - 28, bh - 40, { size: 26, align: 'center', valign: 'middle', ...(hot ? { color: coral(c) } : {}) })
    if (lat[i]) chip(c, lat[i]!.text, x + bw - 120, by - 18, 104, 36, hot)
    if (i < n - 1) wire(c, [[x + bw + 9, by + bh / 2], [x + bw + gap - 9, by + bh / 2]])
    body(c, [para(details[i]!)], x, dTop, bw, dH, { size: 18 })
  })
  if (!budget) return
  const sum = lat.reduce((a, l) => a + l!.ms, 0)
  const barY = dTop + dH + barH - 70, bx0 = c.M, bW = inner(c) - 200
  dimension(c, bx0, barY - 40, bW)
  tag(c, `Σ ${fmt(sum)} ms`, bx0 + bW + 24, barY - 4, 176, 56, { size: 30, weight: 700, color: ink(c) })
  let x = bx0
  lat.forEach((l, i) => {
    const w = (l!.ms / sum) * bW, hot = i === slow
    shape(c, hot ? coralSolid(c) : boxFill(c), Math.round(x), barY, Math.max(4, Math.round(w) - 4), 48, { radius: 3, stroke: hot ? coralSolid(c) : pen(c), strokeWidth: 2, animate: 'card' })
    if (w > 84) tag(c, n2(i), x + 6, barY, w - 16, 48, { size: 18, align: 'center', color: hot ? onCoral(c) : quiet(c), weight: 700 })
    x += w
  })
}
/** an engineering dimension line: a hairline with end ticks */
function dimension(c: Ctx, x: number, y: number, w: number) {
  const col = faint(c)
  shape(c, col, Math.round(x), Math.round(y), Math.round(w), 2, { decorative: true })
  shape(c, col, Math.round(x), Math.round(y) - 10, 2, 22, { decorative: true })
  shape(c, col, Math.round(x + w) - 2, Math.round(y) - 10, 2, 22, { decorative: true })
}

/** The figures as probes on a monitoring bus: a bus leaves a root port and drops an arrow into each box; in each box an index, the value very large, its name and its note. The first probe in coral. */
function metricsSdz(c: Ctx, s: C<'metrics'>) {
  paper(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.8)
  const n = s.metrics.length
  const gap = 40
  const cw = (inner(c) - gap * (n - 1)) / n
  const pad = 32
  const lh = Math.min(96, Math.max(...s.metrics.map((m) => textNeed(c, 'heading', [para(m.label)], cw - 2 * pad, 22))) + 8)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(130, Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'caption', [para(m.detail)], cw - 2 * pad, 18) : 0))) + 8) : 0
  const need = pad + 34 + 130 + 24 + lh + (dh ? 10 + dh : 0) + pad
  const busY = y0 + 70
  const room = c.bottom - (busY + 60)
  const ch = Math.min(room, Math.max(need, Math.round(room * 0.78)))
  const top = busY + 60 + Math.round((room - ch) * 0.4)
  const centres = s.metrics.map((_, i) => c.M + i * (cw + gap) + cw / 2)
  wire(c, [[c.M + 8, busY], [centres[n - 1]!, busY]], { arrow: false })
  port(c, c.M, busY)
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + gap), hot = i === 0
    wire(c, [[centres[i]!, busY], [centres[i]!, top - 9]], hot ? { color: coral(c) } : {})
    box(c, x, top, cw, ch, { hot, ports: 't' })
    tag(c, n2(i), x + pad, top + pad - 10, 120, 30, { size: 20, color: quiet(c), valign: 'top' })
    text(c, 'metric', [para(m.value)], x + pad, top + pad + 30, cw - 2 * pad, 130, 84, { weight: 700, tracking: -3, valign: 'middle', min: 36, ...(hot ? { color: coral(c) } : {}) })
    const ly = top + ch - pad - (dh ? dh + 10 : 0) - lh
    shape(c, faint(c), x + pad, ly - 16, cw - 2 * pad, 2, { decorative: true })
    label(c, m.label, x + pad, ly, cw - 2 * pad, lh, { size: 22 })
    if (m.detail) note(c, m.detail, x + pad, ly + lh + 10, cw - 2 * pad, dh)
  })
}

const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
/** a chart figure with its unit: the chart's own, else a short unit written in brackets at the end of its title ("(ms)" gives "168 ms") */
function reading(s: C<'chart'>, x: number): string {
  if (s.unit) return withUnit(fmt(x), s.unit)
  const u = s.title.match(/\(([^(),]{1,10})\)\s*$/)?.[1]?.trim()
  if (!u) return fmt(x)
  const cur = u.match(/^([₹$€£])\s*(.*)$/)
  return cur ? `${cur[1]}${fmt(x)}${cur[2] ? ` ${cur[2]}` : ''}` : `${fmt(x)} ${u}`
}
/**
 * The chart in a scope panel: a framed box with a header strip (the series in mono at the left, the range at the right) and the chart inside, cyan and white with ONE coral
 * series or bar; at the right, a readout box per series wired from the panel (the coral one last), the takeaway under them.
 */
function chartSdz(c: Ctx, s: C<'chart'>) {
  paper(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.8) + 14
  const pw = Math.round(inner(c) * 0.64)
  const px = c.M, py = y0, ph = c.bottom - y0
  const v0 = s.series[0]?.values ?? []
  const single = s.series.length === 1 && !isPie(s)
  const tints = [cyan(c), pen(c), mix(cyan(c), ink(c), 0.5), mix(cyan(c), c.bodyBg, 0.4)]
  let colors: string[]
  let highlight: string[] | undefined
  let hotIdx: number
  if (isPie(s)) { hotIdx = v0.indexOf(Math.max(...v0)); colors = s.labels.map((_, i) => (i === hotIdx ? coral(c) : mix(cyan(c), c.bodyBg, [0, 0.3, 0.5, 0.15, 0.4, 0.6][i % 6]!))) }
  else if (single && s.chartType === 'bar') { colors = [cyan(c), coral(c)]; const at = Math.min(v0.length, s.labels.length) - 1; highlight = at >= 0 ? [s.labels[at]!] : undefined; hotIdx = 0 }
  else { hotIdx = s.series.length - 1; colors = s.series.map((_, i) => (i === hotIdx ? coral(c) : tints[i % 4]!)) }
  box(c, px, py, pw, ph, { animate: false })
  const stripH = 52
  shape(c, faint(c), px + 2, py + stripH, pw - 4, 2, { decorative: true })
  const names = isPie(s) ? s.labels.slice(0, 3).join(' · ') : s.series.map((x) => x.name).join(' · ')
  const range = !isPie(s) && s.labels.length > 1 ? `${s.labels[0]} → ${s.labels[s.labels.length - 1]}` : ''
  const rw = range ? Math.min(pw * 0.4, 30 + range.length * 13) : 0
  tag(c, names, px + 24, py, pw - 48 - rw, stripH, { size: 20, color: quiet(c) })
  if (range) tag(c, range, px + pw - 24 - rw, py, rw, stripH, { size: 20, color: cyan(c), align: 'right' })
  const n = isPie(s) ? s.labels.length : s.series.length
  c.els.push({ type: 'chart', id: c.id(), x: px + 24, y: py + stripH + 18, width: pw - 48, height: ph - stripH - 36, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), colors, legend: n > 1 ? 'bottom' : 'none', ...(highlight ? { highlight } : {}), animation: { type: 'zoom', delay: 200, duration: 700 } } as never)
  // the readouts: the latest value of each series (the largest slice of a pie), wired from the panel
  const rx = px + pw + 90, rW = c.W - c.M - rx
  const outs: { cap: string; val: string; hot: boolean }[] = isPie(s)
    ? [{ cap: s.labels[hotIdx] ?? '', val: reading(s, v0[hotIdx] ?? 0), hot: true }]
    : s.series.slice(0, 3).map((se, i) => { const at = Math.min(se.values.length, s.labels.length) - 1; return { cap: [se.name, s.labels[at] ?? ''].filter(Boolean).join(' · '), val: reading(s, se.values[at] ?? 0), hot: i === hotIdx || single } })
  const oh = 118, og = 26
  const oTop = py
  const portY = oTop + (outs.length * (oh + og) - og) / 2
  port(c, px + pw, portY)
  outs.forEach((o, i) => {
    const y = oTop + i * (oh + og), cy = y + oh / 2
    wire(c, [[px + pw + 9, portY], [px + pw + 45, portY], [px + pw + 45, cy], [rx - 9, cy]], o.hot ? { color: coral(c) } : {})
    box(c, rx, y, rW, oh, { hot: o.hot, ports: 'l' })
    tag(c, o.cap, rx + 24, y + 12, rW - 48, 30, { size: 20, color: quiet(c), valign: 'top' })
    text(c, 'metric', [para(o.val)], rx + 24, y + 42, rW - 48, oh - 52, 56, { weight: 700, tracking: -2, valign: 'middle', min: 30, animate: false, ...(o.hot ? { color: coral(c) } : {}) })
  })
  const ty = oTop + outs.length * (oh + og) + 14
  body(c, [para(s.takeaway)], rx, ty, rW, c.bottom - ty, { size: 17, color: ink(c), weight: 500 })
}

/** a figure in a table cell ("$6,900", "120 ms", "24"): its value; null when there is none */
function cellFigure(t: string): number | null {
  const m = t.match(/(?<![A-Za-z\d.,])[₹$€£]?\s?(\d+(?:,\d{3})*(?:\.\d+)?)/)
  if (!m) return null
  const v = Number.parseFloat(m[1]!.replace(/,/g, ''))
  return Number.isFinite(v) ? v : null
}
/** the one cell in coral: the last column of a "Total" row, else the largest figure of the last numeric column */
function hotCell(s: C<'table'>): { row: number; column: number } | null {
  if (s.header.length < 2) return null
  const numeric = (i: number) => s.rows.filter((r) => cellFigure(r[i] ?? '') !== null).length >= Math.max(2, s.rows.length - 1)
  const cols = s.header.map((_, i) => i).filter((i) => i > 0 && numeric(i))
  if (!cols.length) return null
  const col = cols[cols.length - 1]!
  const total = s.rows.findIndex((r) => /^(total|overall|all|sum)\b/i.test((r[0] ?? '').trim()))
  if (total >= 0 && cellFigure(s.rows[total]![col] ?? '') !== null) return { row: total, column: col }
  const vals = s.rows.map((r) => cellFigure(r[col] ?? '') ?? Number.NaN)
  const best = vals.reduce((bi, x, i) => (Number.isFinite(x) && (bi < 0 || x > vals[bi]!) ? i : bi), -1)
  return best >= 0 ? { row: best, column: col } : null
}
/** A component spec: the table inside a dashed boundary with a mono dimension tab (rows × columns), ports on both sides wired out to the sheet; a cyan header and one coral cell. */
function tableSdz(c: Ctx, s: C<'table'>) {
  paper(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.8) + 60
  const room = c.bottom - y0 - 24
  const shares = s.header.map((_, i) => (i === 0 ? (s.header.length > 3 ? 1.6 : 1.3) : 1))
  const f = fitTable(c, s.header, s.rows, inner(c) - 48, room, { max: 34, min: 20, weights: shares })
  const y = y0 + Math.round(Math.max(0, room - f.h) * 0.3)
  const hl = hotCell(s)
  boundary(c, c.M, y - 24, inner(c), f.h + 48)
  const tab = `${s.rows.length} × ${s.header.length}`
  shape(c, c.bodyBg, c.M + 30, y - 42, 130, 36, { radius: 4, stroke: faint(c), strokeWidth: 2, animate: false })
  tag(c, tab, c.M + 34, y - 42, 122, 36, { size: 20, align: 'center' })
  const midY = y + f.h / 2
  port(c, c.M, midY); port(c, c.W - c.M, midY)
  wire(c, [[c.M - 8, midY], [Math.round(c.M * 0.3) + 2, midY]], { arrow: false, color: faint(c) })
  wire(c, [[c.W - c.M + 8, midY], [c.W - Math.round(c.M * 0.3) - 2, midY]], { arrow: false, color: faint(c) })
  c.els.push({ type: 'table', id: c.id(), x: c.M + 24, y, width: inner(c) - 48, height: f.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: f.f, columnWidths: f.shares, headerFill: solid(mix(c.bodyBg, cyan(c), isDarkBg(c) ? 0.18 : 0.14)), headerColor: cyan(c), rowFill: 'none', altRowFill: mix(c.bodyBg, cyan(c), 0.05), textColor: ink(c), borderColor: faint(c), ...(hl ? { highlights: [{ ...hl, fill: coralSolid(c) }] } : {}), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** The trade-off as a decision: a decision diamond in the middle (a drawn mark, no words), wired out to the two sides; each side a box with its heading over a rule and its points; the chosen side (left) in coral. */
function comparisonSdz(c: Ctx, s: C<'comparison'>) {
  paper(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.8) + 24
  const d = 150, gap = 70
  const bw = (inner(c) - d - 2 * gap) / 2
  const need = 124 + Math.max(...[s.left, s.right].map((sd) => textNeed(c, 'body', sd.bullets.map((b) => para(b, 'bullet')), bw - 56, 20))) + 40
  const room = c.bottom - y0
  const bh = Math.round(Math.min(room, Math.max(need, room * 0.62)))
  const by = y0 + Math.round((room - bh) * 0.35)
  const dx = c.M + bw + gap, dy = by + bh / 2 - d / 2
  shape(c, boxFill(c), dx, dy, d, d, { shape: 'polygon', points: [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]], stroke: cyan(c), strokeWidth: 3, animate: 'accent' })
  shape(c, cyan(c), dx + d / 2 - 20, dy + d / 2 - 20, 40, 40, { shape: 'polygon', points: [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]], decorative: true })
  wire(c, [[dx - 2, dy + d / 2], [c.M + bw + 9, dy + d / 2]], { color: coral(c) })
  wire(c, [[dx + d + 2, dy + d / 2], [c.W - c.M - bw - 9, dy + d / 2]])
  ;[s.left, s.right].forEach((side, i) => {
    const x = i === 0 ? c.M : c.W - c.M - bw, hot = i === 0
    box(c, x, by, bw, bh, { hot, ports: i === 0 ? 'r' : 'l' })
    tag(c, n2(i), x + 28, by + 22, 48, 40, { size: 24, weight: 700, color: hot ? coral(c) : cyan(c), valign: 'top' })
    label(c, side.heading, x + 76, by + 20, bw - 104, 70, { size: 28, valign: 'top', ...(hot ? { color: coral(c) } : {}) })
    shape(c, hot ? coral(c) : faint(c), x + 28, by + 100, bw - 56, 2, { decorative: true })
    body(c, side.bullets.map((b) => para(b, 'bullet')), x + 28, by + 124, bw - 56, bh - 144, { size: 20, color: ink(c), byParagraph: true })
  })
}

/** The risks on a likelihood × impact plane: two axes drawn as arrows with mono labels, four dashed zones; the high-high zone (top right) drawn solid in coral. */
function matrixSdz(c: Ctx, s: C<'matrix'>) {
  paper(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.8) + 30
  const ax = c.M + 60, ay = c.bottom - 50
  wire(c, [[ax, ay], [ax, y0 - 6]])
  wire(c, [[ax, ay], [c.W - c.M, ay]])
  if (s.yLabel) tag(c, s.yLabel, ax + 24, y0 - 26, 520, 36, { size: 22, color: cyan(c), weight: 700 })
  if (s.xLabel) tag(c, s.xLabel, c.W - c.M - 540, ay + 6, 520, 36, { size: 22, color: cyan(c), align: 'right', weight: 700 })
  const gx = ax + 36, gy = y0 + 30, gw = c.W - c.M - gx, gh = ay - 30 - gy
  const gap = 24
  const qw = (gw - gap) / 2, qh = (gh - gap) / 2
  s.quadrants.forEach((q, i) => {
    const x = gx + (i % 2) * (qw + gap), y = gy + Math.floor(i / 2) * (qh + gap), hot = i === 1
    if (hot) box(c, x, y, qw, qh, { hot: true })
    else boundary(c, x, y, qw, qh)
    tag(c, n2(i), x + 26, y + 18, 60, 30, { size: 20, color: hot ? coral(c) : quiet(c), weight: 700, valign: 'top' })
    label(c, q.heading, x + 80, y + 14, qw - 106, 44, { size: 26, valign: 'top', ...(hot ? { color: coral(c) } : {}) })
    body(c, q.bullets.map((b) => para(b, q.bullets.length > 1 ? 'bullet' : undefined)), x + 26, y + 74, qw - 52, qh - 90, { size: 19, color: ink(c), byParagraph: true })
  })
}

/** The rollout as a release bus: a cyan line with an arrow runs across, each phase a box on it (its label in mono, its heading); under each, its steps as small boxes on a dependency tree. The last phase in coral. */
function roadmapSdz(c: Ctx, s: C<'roadmap'>) {
  paper(c)
  const yT = head(c, s.title, c.M, c.M + 10, inner(c) * 0.8) + 20
  const n = s.phases.length
  const gap = 40
  const cw = (inner(c) - gap * (n - 1)) / n
  const hh = 146
  const maxB = Math.max(...s.phases.map((p) => p.bullets.length))
  const th = Math.min(180, (c.bottom - yT - hh - 40 - 20 * (maxB - 1)) / maxB)
  const used = hh + 40 + maxB * th + (maxB - 1) * 20
  const y0 = yT + Math.round((c.bottom - yT - used) * 0.4)
  const busY = y0 + hh / 2
  wire(c, [[c.M - 30, busY], [c.W - c.M + 34, busY]])
  const tTop = y0 + hh + 40
  s.phases.forEach((p, i) => {
    const x = c.M + i * (cw + gap), hot = i === n - 1
    box(c, x, y0, cw, hh, { hot, ports: 'b' })
    tag(c, p.label, x + 24, y0 + 16, cw - 48, 32, { size: 22, color: hot ? coral(c) : cyan(c), weight: 700, valign: 'top' })
    label(c, p.heading, x + 24, y0 + 56, cw - 48, hh - 68, { size: 26, valign: 'top' })
    const tx = x + 36
    const lastY = tTop + (p.bullets.length - 1) * (th + 20) + th / 2
    wire(c, [[x + cw / 2, y0 + hh + 9], [x + cw / 2, y0 + hh + 22], [tx, y0 + hh + 22], [tx, lastY]], { arrow: false, color: hot ? coral(c) : cyan(c) })
    p.bullets.forEach((b, j) => {
      const y = tTop + j * (th + 20)
      wire(c, [[tx, y + th / 2], [tx + 40, y + th / 2]], hot ? { color: coral(c) } : {})
      box(c, tx + 40, y, x + cw - tx - 40, th, { ports: 'l', animate: false })
      body(c, [para(b)], tx + 62, y + 10, x + cw - tx - 84, th - 20, { size: 19, color: ink(c), valign: 'middle' })
    })
  })
}

/** The points as boxes on a bus wired from a framed picture at the left: each box an index and its point, the first one in coral. The heading over them. */
function splitSdz(c: Ctx, s: C<'split-image-text'>) {
  paper(c)
  const pw = Math.round(c.W * 0.36)
  framed(c, c.M, c.M, pw, c.bottom - c.M, { kind: 'split', s }, 'r')
  const busX = c.M + pw + 70
  const x = busX + 50, w = c.W - c.M - x
  const y0 = head(c, s.title, x, c.M + 10, w) + 30
  const n = s.bullets.length
  const gap = 20
  const rh = Math.min(150, (c.bottom - y0 - gap * (n - 1)) / Math.max(1, n))
  const cys = s.bullets.map((_, i) => y0 + i * (rh + gap) + rh / 2)
  const midY = c.M + (c.bottom - c.M) / 2
  wire(c, [[c.M + pw + 9, midY], [busX, midY]], { arrow: false })
  wire(c, [[busX, Math.min(cys[0]!, midY)], [busX, Math.max(cys[n - 1]!, midY)]], { arrow: false })
  s.bullets.forEach((b, i) => {
    const y = y0 + i * (rh + gap), hot = i === 0
    wire(c, [[busX, cys[i]!], [x - 9, cys[i]!]], hot ? { color: coral(c) } : {})
    box(c, x, y, w, rh, { hot, ports: 'l' })
    tag(c, n2(i), x + 24, y, 50, rh, { size: 22, weight: 700, color: hot ? coral(c) : quiet(c) })
    body(c, [para(b)], x + 90, y + 8, w - 114, rh - 16, { size: 19, color: ink(c), weight: hot ? 600 : 400, valign: 'middle' })
  })
}

/** The words in a large note box with a coral opening mark, the speaker under it on a leader from a port; the picture in a framed panel at the left. */
function quoteSdz(c: Ctx, s: C<'quote'>) {
  keepPaper(c)
  paper(c)
  const pw = c.photo ? Math.round(c.W * 0.3) : 0
  const has = pw > 0 && framed(c, c.M, c.M, pw, c.bottom - c.M, { kind: 'photo' })
  const x = has ? c.M + pw + 90 : c.M + inner(c) * 0.08, w = c.W - c.M - x - (has ? 0 : inner(c) * 0.08)
  const ah = s.attribution ? 120 : 0
  const qs = 64
  const avail = c.bottom - ah - c.M
  const bh = Math.round(Math.min(avail, Math.max(avail * 0.62, textNeed(c, 'title', [para(s.quote)], w - 112, qs) * 1.05 + 160 + 60)))
  const by = c.M + Math.round((avail - bh) * (s.attribution ? 0.62 : 0.5))
  box(c, x, by, w, bh, { ports: 'l' })
  if (has) { port(c, c.M + pw, by + bh / 2); wire(c, [[c.M + pw + 9, by + bh / 2], [x - 9, by + bh / 2]], { arrow: false }) }
  text(c, 'metric', [para('“')], x + 40, by + 20, 140, 150, 200, { weight: 700, color: coral(c), valign: 'top', min: 100, animate: false, lineHeight: 1 })
  text(c, 'title', [para(s.quote)], x + 56, by + 160, w - 112, bh - 160 - 40, qs, { weight: 400, tracking: -1, lineHeight: 1.2, valign: 'top', min: 30 })
  if (!s.attribution) return
  const ly = by + bh + 44
  port(c, x + 70, by + bh)
  wire(c, [[x + 70, by + bh + 9], [x + 70, ly + 14], [x + 110, ly + 14]])
  const m = s.attribution.match(/^([^,—–]+)[,—–]\s*(.+)$/)
  const tx = x + 126, tw = c.W - c.M - tx
  if (m) {
    label(c, m[1]!.trim(), tx, ly - 8, tw, 40, { size: 24 })
    tag(c, m[2]!.trim(), tx, ly + 36, tw, 50, { size: 20, color: quiet(c), valign: 'top' })
  } else label(c, s.attribution, tx, ly - 8, tw, 80, { size: 24 })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'sdz-registry': { draw: agendaSdz, fits: wide } },
    'big-number': { 'sdz-load': { draw: bigNumberSdz, own: true, fits: wide } },
    architecture: { 'sdz-topology': { draw: architectureSdz, fits: wide } },
    process: { 'sdz-hops': { draw: processSdz, fits: wide } },
    metrics: { 'sdz-probes': { draw: metricsSdz, fits: wide } },
    chart: { 'sdz-scope': { draw: chartSdz, fits: wide } },
    table: { 'sdz-spec': { draw: tableSdz, fits: wide } },
    comparison: { 'sdz-tradeoff': { draw: comparisonSdz, fits: wide } },
    matrix: { 'sdz-risk': { draw: matrixSdz, fits: wide } },
    roadmap: { 'sdz-rollout': { draw: roadmapSdz, fits: wide } },
    'split-image-text': { 'sdz-brief': { draw: splitSdz, fits: wide } },
    quote: { 'sdz-note': { draw: quoteSdz, own: true, fits: wide } },
  },
  covers: { 'sdz-cover': { draw: coverSdz, fits: wide } },
}
