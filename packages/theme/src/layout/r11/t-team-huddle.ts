import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { contrastRatio, fmt, initialsOf, inner, mix, n2, pal, para, picture, seriesStats, shape, solid, text, textNeed, withUnit, type Ctx, type Cover, type R5Set } from './kit'
import { fitTable } from '../table-fit'
import { hexToHsl, hslToHex, readableOn } from '../../color'
import { textWidth } from '../../text-metrics'

/**
 * Round 11, Team & HR (the free-download templates, 2026-12-17): the compositions of one template, none shared with any other.
 *  · TEAM HUDDLE (dark)  thd-*  an onboarding / team intro / all-hands deck on warm aubergine. The signature is the HUDDLE: people as avatar circles gathered round a big
 *    round photo (the cover, the closing, the picture slides), avatar stacks that overlap with a cut-out ring of the ground (the deck's mark at the top right of every
 *    content slide), abstract head-and-shoulders avatars drawn from plain shapes, a "typing" capsule and two dots under every heading, and chat-style speech bubbles.
 *    Peach with rose, lilac and butter tones (made from the design's two colours, so a brand's own colours carry through), friendly rounded type.
 * Everything is a plain PowerPoint shape (ellipses, rounded rectangles, polygons), a picture in a circle, a native chart or a native table. Every word and figure comes
 * from the slide's own content (initials come from the people's own names).
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
type Pt = [number, number]
const wide = (c: Ctx) => c.W >= c.H * 1.6
const isDarkOn = (bg: string) => contrastRatio(bg, '#FFFFFF') > contrastRatio(bg, '#000000')
const isDarkBg = (c: Ctx) => isDarkOn(c.bodyBg)
const r0 = Math.round

// ─────────────────────────── colours ───────────────────────────

const ink = (c: Ctx) => pal(c).textPrimary
const P = (c: Ctx) => pal(c).primary
const A = (c: Ctx) => pal(c).accent
const ground = (c: Ctx) => c.bodyBg.slice(0, 7)
/** a colour pushed towards white (on a dark fill) or black (on a light one) until it reads at `need` on `on` */
function deepen(hex: string, need: number, on: string): string {
  const to = isDarkOn(on) ? '#FFFFFF' : '#000000'
  let x = hex
  for (let i = 0; i < 24 && contrastRatio(x, on) < need; i++) x = mix(x, to, 0.08)
  return x
}
/** the face of a card: the ground a step lighter and a touch warmer (a dark design), else white warmed by the peach */
const cardF = (c: Ctx) => (isDarkBg(c) ? mix(ground(c), mix('#FFFFFF', P(c), 0.35), 0.085) : mix('#FFFFFF', P(c), 0.07))
/** quiet supporting text: readable on the ground and on the cards */
const quiet = (c: Ctx) => deepen(mix(ink(c), ground(c), 0.3), 4.6, cardF(c))
/** the four avatar tones: peach, rose, lilac and butter on the reference design; each is made from the design's primary or accent */
function tones(c: Ctx): string[] {
  const p = P(c), a = A(c)
  const [hp] = hexToHsl(p), [ha, sa] = hexToHsl(a)
  const L = isDarkBg(c) ? 0.8 : 0.62
  return [p, a, hslToHex(ha - 80, Math.min(0.72, Math.max(0.45, sa)), L), hslToHex(hp + 24, 0.9, L + 0.02)]
}
const tone = (c: Ctx, i: number) => tones(c)[((i % 4) + 4) % 4]!
/** a tone as a fill that holds words (dark or white text reads on it at 4.5:1) */
const fillOf = (c: Ctx, i: number) => solid(tone(c, i))
/** the words on a tone fill: the aubergine ground itself on a dark design, else the ink */
const onFill = (c: Ctx, f: string) => readableOn(f, [isDarkBg(c) ? ground(c) : ink(c), '#0B0F1A', '#FFFFFF'], 4.5)
/** the peach as text on the ground (or on a card) */
const peach = (c: Ctx, need = 3, on?: string) => deepen(P(c), need, on ?? cardF(c))
const toneInk = (c: Ctx, i: number, need = 3, on?: string) => deepen(tone(c, i), need, on ?? cardF(c))

/** the parts of a subtitle written with separators ("New joiner onboarding · January 2027 · Brightloom") */
const parts = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)

// ═══════════════════════════ THE SIGNATURE ═══════════════════════════

/** The ground of every slide: the aubergine with a soft peach glow off the top right and a faint lilac one low on the left. Locked decoration. */
function glow(c: Ctx) {
  const d1 = r0(c.W * 0.6), d2 = r0(c.W * 0.4)
  shape(c, P(c), r0(c.W * 0.6), r0(-c.H * 0.55), d1, d1, { shape: 'ellipse', opacity: isDarkBg(c) ? 0.07 : 0.1, decorative: true, z: -95 })
  shape(c, tone(c, 2), r0(-c.W * 0.17), r0(c.H * 0.62), d2, d2, { shape: 'ellipse', opacity: isDarkBg(c) ? 0.06 : 0.1, decorative: true, z: -94 })
}

/** head and shoulders inside a unit circle: the shoulders are the part of a wide ellipse that lies inside the circle (a convex polygon), in their own box */
const SHOULDERS = (() => {
  const ex = 0, ey = 0.8, rx = 0.64, ry = 0.5
  const pts: Pt[] = []
  for (let k = 0; k < 40; k++) { const t = (2 * Math.PI * k) / 40; const x = ex + rx * Math.cos(t), y = ey + ry * Math.sin(t); if (x * x + y * y <= 1) pts.push([x, y]) }
  for (let k = 0; k < 80; k++) { const t = (2 * Math.PI * k) / 80; const x = Math.cos(t), y = Math.sin(t); if (((x - ex) / rx) ** 2 + ((y - ey) / ry) ** 2 <= 1) pts.push([x, y]) }
  pts.sort((p, q) => Math.atan2(p[1] - ey, p[0] - ex) - Math.atan2(q[1] - ey, q[0] - ex))
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
  return { box: [x0, y0, x1, y1] as const, pts: pts.map(([x, y]) => [Math.round(((x - x0) / (x1 - x0)) * 1000) / 1000, Math.round(((y - y0) / (y1 - y0)) * 1000) / 1000] as Pt) }
})()

type Av = { person?: boolean; ring?: boolean; outline?: boolean; anim?: boolean }
/**
 * One avatar: a circle in a tone with a cut-out ring of the ground (so overlapping avatars read as a stack), an abstract head and shoulders in a deeper shade of the tone
 * when `person`, or an empty outline (a seat still open). Locked decoration: it never carries words.
 */
function avatar(c: Ctx, cx: number, cy: number, d: number, fill: string, o: Av = {}) {
  const r = d / 2
  if (o.outline) {
    shape(c, 'none', r0(cx - r), r0(cy - r), r0(d), r0(d), { shape: 'ellipse', stroke: mix(P(c), ground(c), 0.35), strokeWidth: Math.max(3, r0(d / 26)), decorative: true })
    return
  }
  shape(c, fill, r0(cx - r), r0(cy - r), r0(d), r0(d), { shape: 'ellipse', decorative: true, ...(o.ring !== false ? { stroke: ground(c), strokeWidth: Math.max(4, r0(d / 20)) } : {}), ...(o.anim ? { animate: 'card' as const } : {}) })
  if (!o.person) return
  const fg = mix(fill, ground(c), 0.42)
  const R = r * 0.9
  const hd = R * 0.56
  shape(c, fg, r0(cx - hd / 2), r0(cy - R * 0.16 - hd / 2), r0(hd), r0(hd), { shape: 'ellipse', decorative: true })
  const [x0, y0, x1, y1] = SHOULDERS.box
  shape(c, fg, r0(cx + x0 * R), r0(cy + y0 * R), r0((x1 - x0) * R), r0((y1 - y0) * R), { shape: 'polygon', points: SHOULDERS.pts, decorative: true })
}

/** The deck's mark at the top right of every content slide: an avatar stack of three people and one open seat. */
function stack(c: Ctx, right = c.W - c.M, top = c.M + 6, d = 50) {
  const step = r0(d * 0.66)
  const kinds: (number | 'o')[] = [0, 1, 2, 'o']
  kinds.forEach((k, i) => {
    const cx = right - d / 2 - (kinds.length - 1 - i) * step
    if (k === 'o') avatar(c, cx, top + d / 2, d, 'none', { outline: true })
    else avatar(c, cx, top + d / 2, d, tone(c, k), { person: true })
  })
}

/** a rounded card on the ground (a real shape, so the words on it are judged against it) */
const card = (c: Ctx, x: number, y: number, w: number, h: number, o: { radius?: number; fill?: string; animate?: boolean } = {}) =>
  shape(c, o.fill ?? cardF(c), r0(x), r0(y), r0(w), r0(h), { radius: o.radius ?? 32, animate: o.animate === false ? false : 'card' })

/** small spaced capitals */
const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, o.size ?? 18, { uppercase: true, tracking: 2, weight: 700, min: 14, animate: false, color: o.color ?? peach(c, 4.5), align: o.align ?? 'left', valign: o.valign ?? 'top' })
/** bold sub-heading */
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 28, { weight: 700, uppercase: false, tracking: 0, min: 20, animate: false, valign: o.valign ?? 'top', align: o.align ?? 'left', color: o.color ?? ink(c) })
/** quiet body text */
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 22, { min: o.min ?? 18, animate: false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.weight ? { weight: o.weight } : {}) })
/** a lead sentence (the subtitle role) */
const lead = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; weight?: number; valign?: 'top' | 'middle' | 'bottom' } = {}) =>
  text(c, 'subtitle', [para(t)], x, y, w, h, o.size ?? 28, { min: 22, animate: false, color: o.color ?? ink(c), weight: o.weight ?? 500, valign: o.valign ?? 'top' })

/** The heading of every content slide: bold rounded type, then the "typing" mark under it (a peach capsule and two dots). Returns the y under the mark. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; maxH?: number } = {}): number {
  const size = o.size ?? 60
  const need = textNeed(c, 'title', [para(title)], w, size) * 1.06 + 6
  const h = r0(Math.min(o.maxH ?? size * 2.6, Math.max(size * 1.22, need)))
  text(c, 'title', [para(title)], x, y, w, h, size, { weight: 700, lineHeight: 1.08, min: 36, valign: 'top', color: ink(c), uppercase: false, tracking: -0.5 })
  const ly = y + h + 16
  typing(c, x, ly)
  return ly + 12
}
/** the "typing" mark: a peach capsule and two small dots */
function typing(c: Ctx, x: number, y: number, s = 12) {
  shape(c, P(c), x, y, s * 5, s, { radius: s / 2, decorative: true })
  shape(c, tone(c, 1), x + s * 6, y, s, s, { shape: 'ellipse', decorative: true })
  shape(c, tone(c, 2), x + s * 8, y, s, s, { shape: 'ellipse', decorative: true })
}

/** a pill's width for its words (measured in the body face, with room for a face that runs wider) */
const pillW = (c: Ctx, label: string, size: number, pad: number) => r0(textWidth(label, size, { font: c.theme.fonts.body, weight: 700 }) * 1.12 + 2 * pad)
/** A pill: a capsule in a fill with its words in the ink that reads on it. Returns its width. */
function pill(c: Ctx, label: string, x: number, y: number, o: { size?: number; h?: number; fill?: string; color?: string; maxW?: number; dot?: string } = {}): number {
  const size = o.size ?? 22, h = o.h ?? r0(size * 2.4), dotW = o.dot ? 30 : 0
  const w = Math.min(o.maxW ?? Infinity, pillW(c, label, size, 26) + dotW)
  const f = o.fill ?? solid(P(c))
  shape(c, f, r0(x), r0(y), w, h, { radius: r0(h / 2), animate: 'card' })
  if (o.dot) shape(c, o.dot, r0(x + 22), r0(y + h / 2 - 8), 16, 16, { shape: 'ellipse', decorative: true })
  text(c, 'caption', [para(label)], x + 12 + dotW, y, w - 24 - dotW, h, size, { weight: 700, color: o.color ?? onFill(c, f), valign: 'middle', align: o.dot ? 'left' : 'center', min: 14, animate: false, uppercase: false, tracking: 0 })
  return w
}

/** a title with its last word in peach (the cover's "Welcome to the **team**") */
function peachTail(c: Ctx, t: string): Para[number] {
  const w = t.trim().split(/\s+/)
  if (w.length < 2) return { runs: [{ text: t.trim() }] }
  return { runs: [{ text: w.slice(0, -1).join(' ') + ' ' }, { text: w[w.length - 1]!, color: peach(c, 3, ground(c)) }] }
}

/** the slide's photo in a circle; without one, the circle holds three people on a card */
function roundPhoto(c: Ctx, cx: number, cy: number, d: number): boolean {
  const x = r0(cx - d / 2), y = r0(cy - d / 2)
  if (c.photo) {
    picture(c, c.photo, x, y, r0(d), r0(d), { clip: 'circle' })
    ;(c.els[c.els.length - 1] as { shadow?: string }).shadow = 'soft'
    return true
  }
  shape(c, cardF(c), x, y, r0(d), r0(d), { shape: 'ellipse', decorative: true })
  const a = d * 0.36
  avatar(c, cx - a * 0.78, cy + a * 0.12, a, tone(c, 1), { person: true })
  avatar(c, cx + a * 0.78, cy + a * 0.12, a, tone(c, 2), { person: true })
  avatar(c, cx, cy - a * 0.02, a * 1.12, tone(c, 0), { person: true })
  return false
}

/** a seat in a huddle: where it sits round the circle (degrees, 0 = right, 90 = down), its size, its tone (or an open seat) and whether it shows a person */
type Seat = [angle: number, d: number, kind: number | 'o', person: boolean]
/** THE HUDDLE: the photo in a big circle inside a fine peach ring, avatars of every size gathered round its edge. */
function huddle(c: Ctx, cx: number, cy: number, R: number, seats: Seat[]) {
  const rr = R + 22
  shape(c, 'none', r0(cx - rr), r0(cy - rr), r0(2 * rr), r0(2 * rr), { shape: 'ellipse', stroke: mix(P(c), ground(c), 0.25), strokeWidth: 5, decorative: true })
  roundPhoto(c, cx, cy, 2 * R)
  for (const [ang, d, k, person] of seats) {
    const t = (ang * Math.PI) / 180, dist = R + d * 0.16
    const x = cx + Math.cos(t) * dist, y = cy + Math.sin(t) * dist
    if (k === 'o') avatar(c, x, y, d, 'none', { outline: true })
    else avatar(c, x, y, d, tone(c, k), { person, anim: true })
  }
}

// ═══════════════════════════ COVERS ═══════════════════════════

const COVER_SEATS: Seat[] = [[205, 170, 0, true], [150, 122, 1, true], [116, 78, 2, false], [62, 140, 3, true], [318, 112, 2, true], [350, 62, 'o', false], [250, 72, 1, false]]

/**
 * Title: the huddle on the right (the photo in a big circle, avatars gathered round it); at the left a peach pill with the subtitle's first short part, the title very
 * large with its last word in peach, the rest of the subtitle under it, the organisation at the foot after an avatar stack.
 */
function coverTitle(c: Ctx, s: Cover) {
  glow(c)
  const ps = parts(s.subtitle)
  const org = ps.length >= 2 ? ps[ps.length - 1] : undefined
  const rest = ps.length >= 2 ? ps.slice(0, -1) : ps
  const kicker = rest.length >= 2 && rest[0]!.length <= 34 ? rest[0] : undefined
  const sentence = rest.filter((p) => p !== kicker).join(' · ')
  const R = 300, cx = r0(c.W * 0.73), cy = r0(c.H * 0.5)
  huddle(c, cx, cy, R, COVER_SEATS)
  const x = c.M, w = cx - R - 150 - c.M
  const tSize = 112
  const tH = r0(Math.min(390, Math.max(150, textNeed(c, 'title', [para(s.title)], w, tSize) * 1.05 + 10)))
  const sH = sentence ? r0(Math.min(150, textNeed(c, 'subtitle', [para(sentence)], w, 28) + 16)) : 0
  const block = (kicker ? 100 : 0) + tH + (sH ? 36 + sH : 0)
  let y = Math.max(c.M + 10, r0(c.M + (c.bottom - 110 - c.M - block) * 0.45))
  if (kicker) { pill(c, kicker, x, y, { size: 24, maxW: w }); y += 100 }
  text(c, 'title', [peachTail(c, s.title)], x, y, w, tH, tSize, { weight: 700, lineHeight: 1.04, min: 60, valign: 'top', color: ink(c), uppercase: false, tracking: -1.5 })
  y += tH
  if (sentence) lead(c, sentence, x, y + 36, w, sH, { size: 28, color: quiet(c), weight: 400 })
  if (org) {
    stack(c, x + 50 + 3 * 33, c.bottom - 52, 50)
    text(c, 'caption', [{ runs: [{ text: org, bold: true, color: ink(c) }] }], x + 190, c.bottom - 54, w - 190, 54, 24, { min: 16, animate: false, valign: 'middle', color: ink(c), uppercase: false, tracking: 0 })
  }
}

/** Section: the section name very large at the left with its last word in peach, its line under it; a smaller huddle on the right. */
function coverSection(c: Ctx, s: Cover) {
  glow(c)
  const R = 250, cx = r0(c.W * 0.74), cy = r0(c.H * 0.5)
  huddle(c, cx, cy, R, [[200, 140, 0, true], [140, 96, 3, true], [40, 120, 1, true], [320, 80, 2, false], [345, 54, 'o', false]])
  const x = c.M, w = cx - R - 150 - c.M
  const size = 96
  const tH = r0(Math.min(size * 3.2, Math.max(size * 1.2, textNeed(c, 'title', [para(s.title)], w, size) * 1.05 + 8)))
  const sH = s.subtitle ? r0(Math.min(150, textNeed(c, 'subtitle', [para(s.subtitle)], w, 28) + 14)) : 0
  const y = r0((c.H - tH - (sH ? 40 + sH : 0)) / 2)
  typing(c, x, y - 44, 14)
  text(c, 'title', [peachTail(c, s.title)], x, y, w, tH, size, { weight: 700, lineHeight: 1.05, min: 48, valign: 'bottom', color: ink(c), uppercase: false, tracking: -1 })
  if (s.subtitle) lead(c, s.subtitle, x, y + tH + 40, w, sH, { size: 28, color: quiet(c), weight: 400 })
}

/** Closing: the huddle on the left; the closing words very large at the right with the last word in peach, each contact line under them on a card pill after a tone dot. */
function coverClosing(c: Ctx, s: Cover) {
  glow(c)
  const R = 290, cx = r0(c.W * 0.27), cy = r0(c.H * 0.5)
  huddle(c, cx, cy, R, [[330, 160, 0, true], [25, 118, 1, true], [62, 76, 2, false], [118, 140, 3, true], [215, 96, 2, true], [250, 60, 'o', false]])
  const x = cx + R + 190, w = c.W - c.M - x
  const ps = parts(s.subtitle).slice(0, 4)
  const rowH = 82
  const size = 104
  const tH = r0(Math.min(360, Math.max(130, textNeed(c, 'title', [para(s.title)], w, size) * 1.05 + 10)))
  const total = tH + (ps.length ? 64 + ps.length * rowH : 0)
  const y = Math.max(c.M, r0((c.H - total) / 2))
  text(c, 'title', [peachTail(c, s.title)], x, y, w, tH, size, { weight: 700, lineHeight: 1.04, min: 52, valign: 'bottom', color: ink(c), uppercase: false, tracking: -1.5 })
  ps.forEach((p, i) => {
    const yy = y + tH + 64 + i * rowH
    const m = p.match(/^([^:]{2,22}):\s+(.+)$/)
    const label = m ? `${m[1]}  ${m[2]}` : p
    const size2 = pillW(c, label, 26, 26) + 40 > w ? 22 : 26
    const h = 66, pw = Math.min(w, pillW(c, label, size2, 26) + 40)
    const f = cardF(c)
    shape(c, f, x, yy, pw, h, { radius: h / 2, animate: 'card' })
    shape(c, tone(c, i), x + 22, yy + h / 2 - 9, 18, 18, { shape: 'ellipse', decorative: true })
    const runs = m ? [{ text: `${m[1]}  `, bold: true, color: peach(c, 4.5, f) }, { text: m[2]!, color: ink(c) }] : [{ text: p, color: ink(c) }]
    text(c, 'caption', [{ runs }], x + 54, yy, pw - 70, h, size2, { min: 16, animate: false, valign: 'middle', color: ink(c), uppercase: false, tracking: 0 })
  })
}

function coverThd(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The contents as a roll call: rounded cards in one or two columns, each led by a numbered avatar circle that overlaps the card's left edge, the tones taking turns. */
function agendaThd(c: Ctx, s: C<'agenda'>) {
  glow(c)
  stack(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.66) + 52
  const n = s.items.length
  const cols = n <= 3 ? 1 : 2
  const rows = Math.ceil(n / cols)
  const gx = 56, gy = n > 6 ? 22 : 28
  const cw = (inner(c) - gx * (cols - 1)) / cols
  const rh = Math.min(170, (c.bottom - y0 - gy * (rows - 1)) / rows)
  const d = Math.min(100, rh - 24)
  s.items.forEach((it, i) => {
    const col = Math.floor(i / rows), row = i % rows
    const x = c.M + col * (cw + gx), y = y0 + row * (rh + gy)
    card(c, x + d / 2, y, cw - d / 2, rh, { radius: 28 })
    const f = fillOf(c, i)
    shape(c, f, r0(x), r0(y + rh / 2 - d / 2), r0(d), r0(d), { shape: 'ellipse', stroke: ground(c), strokeWidth: 6, animate: 'card' })
    text(c, 'heading', [para(n2(i))], x, y + rh / 2 - d / 2, d, d, 30, { weight: 700, align: 'center', valign: 'middle', color: onFill(c, f), min: 18, animate: false, uppercase: false, tracking: 0 })
    const tx = x + d + 30, tw = x + cw - tx - 30
    if (it.detail && rh >= 100) {
      sub(c, it.label, tx, y + 12, tw, rh * 0.5 - 10, { size: 28, valign: 'bottom' })
      body(c, [para(it.detail)], tx, y + rh * 0.5 + 6, tw, rh * 0.5 - 16, { size: 21, min: 16 })
    } else sub(c, it.label, tx, y, tw, rh, { size: 28, valign: 'middle' })
  })
}

/** The people in a huddle: big avatar circles in a gentle arc, each person's initials inside and a status dot on the edge; the name, the role in peach capitals and the line under each. */
function teamThd(c: Ctx, s: C<'team'>) {
  glow(c)
  stack(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.66) + 56
  const n = s.people.length
  const cw = inner(c) / n
  const d = r0(Math.min(260, cw - 64))
  const arc = n >= 3 ? 34 : 0
  const nameH = Math.min(84, Math.max(...s.people.map((p) => textNeed(c, 'heading', [para(p.name)], cw - 36, 30))) + 8)
  const roleH = Math.min(70, Math.max(...s.people.map((p) => textNeed(c, 'caption', [para(p.role.toUpperCase())], cw - 36, 18))) + 8)
  const bioH = s.people.some((p) => p.bio) ? Math.min(150, Math.max(...s.people.map((p) => (p.bio ? textNeed(c, 'body', [para(p.bio)], cw - 44, 22) : 0))) + 10) : 0
  const block = arc + d + 30 + nameH + 6 + roleH + (bioH ? 12 + bioH : 0)
  const top = r0(y0 + Math.max(0, (c.bottom - y0 - block) * 0.45))
  s.people.forEach((p, i) => {
    const cx = c.M + cw * i + cw / 2
    const dy = r0(arc * Math.sin((Math.PI * (i + 0.5)) / n))
    const cy = top + dy + d / 2
    const f = fillOf(c, i)
    shape(c, f, r0(cx - d / 2), r0(cy - d / 2), d, d, { shape: 'ellipse', stroke: ground(c), strokeWidth: 8, animate: 'card' })
    text(c, 'metric', [para(initialsOf(p.name))], cx - d * 0.4, cy - d * 0.3, d * 0.8, d * 0.6, r0(d * 0.34), { weight: 700, align: 'center', valign: 'middle', color: onFill(c, f), min: 24, animate: false, tracking: 0 })
    // the status dot on the edge (the deck's other tone)
    const sd = r0(d * 0.2), sx = cx + (d / 2) * Math.cos(Math.PI / 4), sy = cy + (d / 2) * Math.sin(Math.PI / 4)
    shape(c, tone(c, i + 1), r0(sx - sd / 2), r0(sy - sd / 2), sd, sd, { shape: 'ellipse', stroke: ground(c), strokeWidth: 6, decorative: true })
    let y = cy + d / 2 + 30
    sub(c, p.name, cx - cw / 2 + 18, y, cw - 36, nameH, { size: 30, align: 'center' })
    y += nameH + 6
    caps(c, p.role, cx - cw / 2 + 18, y, cw - 36, roleH, { align: 'center', color: toneInk(c, i, 4.5, ground(c)) })
    y += roleH + 12
    if (p.bio) body(c, [para(p.bio)], cx - cw / 2 + 22, y, cw - 44, c.bottom - y, { size: 22, align: 'center' })
  })
}

/** Figures in rings: a big card-faced circle per figure inside a thick ring in its tone, the value large in that tone, a small person sitting on the ring; the name and note under each. */
function metricsThd(c: Ctx, s: C<'metrics'>) {
  glow(c)
  stack(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.66)
  const n = s.metrics.length
  const cw = inner(c) / n
  const d = r0(Math.min(330, cw - 70))
  const lh = Math.min(96, Math.max(...s.metrics.map((m) => textNeed(c, 'heading', [para(m.label)], cw - 40, 30))) + 8)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(120, Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'body', [para(m.detail)], cw - 56, 22) : 0))) + 10) : 0
  const block = d + 40 + lh + (dh ? 8 + dh : 0)
  const top = r0(y0 + 50 + Math.max(0, (c.bottom - y0 - 50 - block) * 0.5))
  const cy = top + d / 2
  const face = cardF(c)
  s.metrics.forEach((m, i) => {
    const cx = c.M + cw * i + cw / 2
    shape(c, face, r0(cx - d / 2), top, d, d, { shape: 'ellipse', stroke: tone(c, i), strokeWidth: 16, animate: 'card' })
    text(c, 'metric', [para(m.value)], cx - d * 0.38, cy - 66, d * 0.76, 132, 76, { weight: 700, align: 'center', valign: 'middle', min: 34, tracking: -1, color: toneInk(c, i, 3, face) })
    const a = Math.max(56, r0(d * 0.2)), t = -Math.PI / 4
    avatar(c, cx + (d / 2) * Math.cos(t), cy + (d / 2) * Math.sin(t), a, tone(c, i), { person: true })
    const ly = top + d + 40
    sub(c, m.label, cx - cw / 2 + 20, ly, cw - 40, lh, { size: 30, align: 'center' })
    if (m.detail) body(c, [para(m.detail)], cx - cw / 2 + 28, ly + lh + 8, cw - 56, dh, { size: 22, align: 'center' })
  })
}

const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
const timeLike = (s: C<'chart'>) => !isPie(s) && /^(Q[1-4]|H[12]|FY|W\d|Week|Month|Year|(19|20)\d\d|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.test((s.labels[0] ?? '').trim())
/** a chart figure with its unit: the chart's own, else a short unit in brackets at the end of its title ("(people)" gives "148 people") */
function reading(s: C<'chart'>, x: number): string {
  if (s.unit) return withUnit(fmt(x), s.unit)
  const u = s.title.match(/\(([^(),]{1,10})\)\s*$/)?.[1]?.trim()
  if (!u) return fmt(x)
  const cur = u.match(/^([₹$€£])\s*(.*)$/)
  return cur ? `${cur[1]}${fmt(x)}${cur[2] ? ` ${cur[2]}` : ''}` : `${fmt(x)} ${u}`
}

/** The chart on a big rounded card; at the right a chat: a peach speech bubble pointing at the chart with the latest figure, then the takeaway as a message from an avatar. */
function chartThd(c: Ctx, s: C<'chart'>) {
  glow(c)
  stack(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.66) + 44
  const cw = r0(inner(c) * 0.62)
  const face = cardF(c)
  card(c, c.M, y0, cw, c.bottom - y0)
  const v = s.series[0]?.values ?? []
  const single = s.chartType === 'bar' && s.series.length === 1
  const at = isPie(s) ? v.indexOf(Math.max(...v)) : Math.min(v.length, s.labels.length) - 1
  const n = isPie(s) ? s.labels.length : s.series.length
  const colors = single ? [mix(P(c), face, 0.55), P(c)] : Array.from({ length: n }, (_, i) => tone(c, i))
  c.els.push({ type: 'chart', id: c.id(), x: c.M + 36, y: y0 + 32, width: cw - 72, height: c.bottom - y0 - 64, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), colors, legend: n > 1 ? 'bottom' : 'none', ...(single && at >= 0 ? { highlight: [s.labels[at]!] } : {}), animation: { type: 'zoom', delay: 200, duration: 700 } } as never)
  const px = c.M + cw + 76, pw = c.W - c.M - px
  let y = y0
  const has = at >= 0 && v[at] !== undefined
  if (has) {
    const cap = isPie(s) ? (s.labels[at] ?? '') : [s.labels[at] ?? '', s.series.length > 1 ? s.series[0]!.name : ''].filter(Boolean).join(' · ')
    const st = seriesStats(s)
    const change = timeLike(s) && st.change !== undefined && Math.abs(st.change) >= 1 ? `${st.change > 0 ? '+' : '−'}${Math.round(Math.abs(st.change))}% · ${s.labels[0]} → ${s.labels[s.labels.length - 1]}` : ''
    const bh = 40 + (cap ? 40 : 0) + 120 + (change ? 56 : 0) + 30
    const f = solid(P(c)), on = onFill(c, f)
    shape(c, f, px, y, pw, bh, { radius: 40, animate: 'card' })
    shape(c, f, px - 36, y + 54, 44, 52, { shape: 'polygon', points: [[1, 0], [1, 1], [0, 0.3]], decorative: true })
    let iy = y + 40
    if (cap) { caps(c, cap, px + 44, iy, pw - 88, 32, { color: on }); iy += 40 }
    text(c, 'metric', [para(reading(s, v[at]!))], px + 44, iy, pw - 88, 120, 92, { weight: 700, tracking: -2, valign: 'middle', min: 40, color: on })
    iy += 120
    if (change) body(c, [para(change)], px + 44, iy, pw - 88, 48, { size: 22, color: on, weight: 600, min: 16, valign: 'middle' })
    y += bh + 48
  }
  // the takeaway as a message from an avatar
  const a = 72
  avatar(c, px + a / 2, y + a / 2, a, tone(c, 2), { person: true })
  body(c, [para(s.takeaway)], px + a + 26, y + 4, pw - a - 26, c.bottom - y - 4, { size: 26, color: ink(c), weight: 500, min: 18 })
}

/** The table on a big rounded card with a peach header band, soft banding and fine rules; the Total row (when there is one) in a pale tone. */
function tableThd(c: Ctx, s: C<'table'>) {
  glow(c)
  stack(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.66) + 48
  const room = c.bottom - y0 - 56
  const shares = s.header.map((_, i) => (i === 0 ? (s.header.length > 3 ? 1.3 : 1.15) : 1))
  const t = fitTable(c, s.header, s.rows, inner(c) - 64, room, { max: 40, min: 20, weights: shares })
  const face = cardF(c)
  card(c, c.M, y0, inner(c), t.h + 56)
  const hf = solid(P(c))
  const total = s.rows.findIndex((r) => /^(total|overall|all)\b/i.test((r[0] ?? '').trim()))
  const hl = total >= 0 ? s.header.map((_, column) => ({ row: total, column, fill: mix(tone(c, 2), face, 0.78) })) : []
  c.els.push({ type: 'table', id: c.id(), x: c.M + 32, y: y0 + 28, width: inner(c) - 64, height: t.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: t.f, columnWidths: t.shares, headerFill: hf, headerColor: onFill(c, hf), rowFill: 'none', altRowFill: mix(face, isDarkBg(c) ? '#FFFFFF' : P(c), 0.04), textColor: ink(c), borderColor: mix(face, ink(c), 0.16), ...(hl.length ? { highlights: hl } : {}), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** The values as profile cards: each card crowned by a numbered avatar circle in its tone (a ring of the ground cut round it), the value's name and line centred, a tone capsule at the foot. */
function pillarsThd(c: Ctx, s: C<'pillars'>) {
  glow(c)
  stack(c)
  const tw = inner(c) * 0.66
  let y = head(c, s.title, c.M, c.M, tw)
  if (s.intro) {
    const h = Math.min(130, textNeed(c, 'subtitle', [para(s.intro)], tw, 26) + 10)
    lead(c, s.intro, c.M, y + 24, tw, h, { size: 26, color: quiet(c), weight: 400 })
    y += 24 + h
  }
  const n = s.pillars.length
  const gap = 36
  const cw = (inner(c) - gap * (n - 1)) / n
  const d = 124, pad = 34
  const hh = Math.min(100, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 2 * pad, 32))) + 8)
  const dh = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 2 * pad, 23))) + 12
  const minTop = r0(y + 50 + d / 2)
  const need = d / 2 + 30 + hh + 12 + dh + 70
  const cardH = Math.min(c.bottom - minTop, Math.max(340, need))
  const top = r0(minTop + (c.bottom - minTop - cardH) * 0.45)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    card(c, x, top, cw, cardH)
    const f = fillOf(c, i)
    shape(c, f, r0(x + cw / 2 - d / 2), r0(top - d / 2), d, d, { shape: 'ellipse', stroke: ground(c), strokeWidth: 10, animate: 'card' })
    text(c, 'heading', [para(n2(i))], x + cw / 2 - d / 2, top - d / 2, d, d, 40, { weight: 700, align: 'center', valign: 'middle', color: onFill(c, f), min: 22, animate: false, uppercase: false, tracking: 0 })
    const ty = top + d / 2 + 30
    sub(c, p.heading, x + pad, ty, cw - 2 * pad, hh, { size: 32, align: 'center' })
    body(c, [para(p.detail)], x + pad, ty + hh + 12, cw - 2 * pad, top + cardH - 60 - (ty + hh + 12), { size: 23, align: 'center' })
    shape(c, tone(c, i), r0(x + cw / 2 - 34), r0(top + cardH - 36), 68, 10, { radius: 5, decorative: true })
  })
}

/** The steps as stepping stones: numbered circles in a gentle wave joined by a dotted path, each step's name and line under its stone. */
function processThd(c: Ctx, s: C<'process'>) {
  glow(c)
  stack(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.66) + 44
  const n = s.steps.length
  const cw = inner(c) / n
  const d = r0(Math.min(168, cw * 0.46))
  const wave = 64
  const lh = Math.min(96, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 40, 30))) + 8)
  const dh = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 48, 23))) + 12
  const block = d + wave + 30 + lh + 10 + dh
  const top = r0(y0 + 30 + Math.max(0, (c.bottom - y0 - 30 - block) * 0.4))
  const centre = (i: number): Pt => [c.M + cw * i + cw / 2, top + d / 2 + (i % 2 ? wave : 0)]
  // the dotted path between stones
  const dotC = mix(P(c), ground(c), 0.4)
  for (let i = 0; i < n - 1; i++) {
    const [ax, ay] = centre(i), [bx, by] = centre(i + 1)
    const len = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / len, uy = (by - ay) / len
    for (let t = d / 2 + 22; t <= len - d / 2 - 22; t += 28) shape(c, dotC, r0(ax + ux * t - 6), r0(ay + uy * t - 6), 12, 12, { shape: 'ellipse', decorative: true })
  }
  s.steps.forEach((st, i) => {
    const [cx, cy] = centre(i)
    const f = fillOf(c, i)
    shape(c, f, r0(cx - d / 2), r0(cy - d / 2), d, d, { shape: 'ellipse', stroke: ground(c), strokeWidth: 8, animate: 'card' })
    text(c, 'heading', [para(n2(i))], cx - d / 2, cy - d / 2, d, d, r0(d * 0.3), { weight: 700, align: 'center', valign: 'middle', color: onFill(c, f), min: 22, animate: false, uppercase: false, tracking: 0 })
    const ty = cy + d / 2 + 30
    sub(c, st.label, cx - cw / 2 + 20, ty, cw - 40, lh, { size: 30, align: 'center' })
    body(c, [para(st.detail)], cx - cw / 2 + 24, ty + lh + 10, cw - 48, c.bottom - ty - lh - 10, { size: 23, align: 'center' })
  })
}

/** The days ahead: each step's label on a tone pill over a soft track, an avatar node on the track, and the step's line on a card hung under its node. */
function timelineThd(c: Ctx, s: C<'timeline'>) {
  glow(c)
  stack(c)
  const h0 = head(c, s.title, c.M, c.M, inner(c) * 0.66) + 52
  const n = s.steps.length
  const cw = inner(c) / n
  const pillH = 62
  const pad = 30
  const need = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 24 - 2 * pad, 26))) + 2 * pad + 10
  const cardH0 = Math.max(260, need)
  const y0 = r0(h0 + Math.max(0, (c.bottom - h0 - (pillH + 64 + 80 + cardH0)) * 0.4))
  const ty = y0 + pillH + 64
  shape(c, mix(P(c), ground(c), 0.62), c.M, ty - 8, inner(c), 16, { radius: 8, decorative: true })
  const cy = ty + 80
  const cardH = Math.min(c.bottom - cy, cardH0)
  s.steps.forEach((st, i) => {
    const cx = c.M + cw * i + cw / 2
    const f = fillOf(c, i)
    const pw = Math.min(cw - 28, pillW(c, st.label, 26, 30))
    shape(c, tone(c, i), r0(cx - 2), y0 + pillH, 4, ty - y0 - pillH, { decorative: true })
    pill(c, st.label, cx - pw / 2, y0, { size: 26, h: pillH, fill: f, maxW: pw })
    avatar(c, cx, ty, 60, tone(c, i), { person: true, anim: true })
    shape(c, mix(tone(c, i), ground(c), 0.5), r0(cx - 2), ty + 30, 4, cy - ty - 30, { decorative: true })
    const x = cx - cw / 2 + 12, w = cw - 24
    card(c, x, cy, w, cardH, { radius: 26 })
    body(c, [para(st.detail)], x + pad, cy + pad, w - 2 * pad, cardH - 2 * pad, { size: 26, color: ink(c) })
  })
}

/**
 * The hiring funnel as a line of people who get fewer and smaller: a circle per stage standing on one baseline (to scale by area when the smallest is still big enough to
 * read, else stepping down by rank), the figure inside, the stage and its note under it, the conversion between neighbours on a small card pill at the baseline.
 */
function funnelThd(c: Ctx, s: C<'funnel'>) {
  glow(c)
  stack(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.66) + 40
  const n = s.stages.length
  const num = (t?: string) => { const m = (t ?? '').replace(/,/g, '').match(/\d+(?:\.\d+)?/); return m ? Number.parseFloat(m[0]) : undefined }
  const vals = s.stages.map((st) => num(st.value))
  const known = vals.every((x) => x !== undefined && x > 0)
  const max = known ? Math.max(...(vals as number[])) : 1
  const areaShares = known ? (vals as number[]).map((x) => Math.sqrt(x / max)) : []
  const toScale = known && Math.min(...areaShares) >= 0.3
  const cw = inner(c) / n
  const lh = Math.min(90, Math.max(...s.stages.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 40, 30))) + 8)
  const dh = s.stages.some((st) => st.detail) ? Math.min(110, Math.max(...s.stages.map((st) => (st.detail ? textNeed(c, 'body', [para(st.detail)], cw - 48, 22) : 0))) + 10) : 0
  const D = r0(Math.min(cw - 16, c.bottom - y0 - 40 - 34 - lh - (dh ? 8 + dh : 0)))
  const base = y0 + 20 + D
  shape(c, mix(P(c), ground(c), 0.7), c.M, base - 3, inner(c), 6, { radius: 3, decorative: true })
  s.stages.forEach((st, i) => {
    const share = toScale ? areaShares[i]! : 1 - (0.62 * i) / Math.max(1, n - 1)
    const d = r0(D * share)
    const cx = c.M + cw * i + cw / 2
    const f = fillOf(c, i)
    shape(c, f, r0(cx - d / 2), base - d, d, d, { shape: 'ellipse', stroke: ground(c), strokeWidth: 8, animate: 'card' })
    if (st.value) text(c, 'metric', [para(st.value)], cx - d * 0.4, base - d / 2 - d * 0.3, d * 0.8, d * 0.6, r0(Math.min(76, d * 0.3)), { weight: 700, align: 'center', valign: 'middle', min: 26, tracking: -1, color: onFill(c, f) })
    const ly = base + 34
    sub(c, st.label, cx - cw / 2 + 20, ly, cw - 40, lh, { size: 30, align: 'center' })
    if (st.detail) body(c, [para(st.detail)], cx - cw / 2 + 24, ly + lh + 8, cw - 48, dh, { size: 22, align: 'center' })
    if (i > 0 && known) {
      const conv = `${Math.round(((vals[i] as number) / (vals[i - 1] as number)) * 100)}%`
      const pw = pillW(c, conv, 22, 26)
      pill(c, conv, c.M + cw * i - pw / 2, base - 74, { size: 22, h: 50, fill: cardF(c), color: ink(c) })
    }
  })
}

/** The picture in a big circle on the right inside a peach ring, a few avatars gathered at its edge; the heading, the first point as a lead and the others after tone dots at the left. */
function splitThd(c: Ctx, s: C<'split-image-text'>) {
  glow(c)
  const d = 800, R = d / 2
  const cx = c.W - c.M - R + 30, cy = r0(c.H / 2)
  const rr = R + 22
  shape(c, 'none', r0(cx - rr), r0(cy - rr), 2 * rr, 2 * rr, { shape: 'ellipse', stroke: mix(P(c), ground(c), 0.25), strokeWidth: 5, decorative: true })
  c.els.push({ type: 'image', id: c.id(), x: r0(cx - R), y: r0(cy - R), width: d, height: d, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, alt: s.imageAlt, fit: 'cover', clip: 'circle', shadow: 'soft', prompt: s.imagePrompt, ...(s.imageUrl ? { src: s.imageUrl } : {}), ...(s.imageAttribution ? { attribution: s.imageAttribution } : {}), animation: { type: 'kenburns' as const, delay: 0, duration: 24000 } } as never)
  for (const [ang, ad, k, person] of [[208, 150, 0, true], [150, 104, 1, true], [118, 66, 'o', false], [58, 92, 3, true]] as Seat[]) {
    const t = (ang * Math.PI) / 180, dist = R + ad * 0.16
    const x = cx + Math.cos(t) * dist, y = cy + Math.sin(t) * dist
    if (k === 'o') avatar(c, x, y, ad, 'none', { outline: true })
    else avatar(c, x, y, ad, tone(c, k), { person, anim: true })
  }
  const tx = c.M, tw = r0(cx - R - 170 - c.M)
  const y0 = head(c, s.title, tx, c.M, tw) + 48
  const [first, ...more] = s.bullets
  if (!first) return
  const room = c.bottom - y0
  const lh = Math.min(more.length ? room * 0.36 : room, textNeed(c, 'subtitle', [para(first)], tw, 30) + 14)
  lead(c, first, tx, y0, tw, lh, { size: 30, weight: 600 })
  if (!more.length) return
  let y = y0 + lh + 36
  const gap = 22
  const needs = more.map((t) => textNeed(c, 'body', [para(t)], tw - 52, 24) + 8)
  const avail = c.bottom - y - gap * (more.length - 1)
  const total = needs.reduce((a, b) => a + b, 0)
  const scale = total > avail ? avail / total : 1
  more.forEach((t, i) => {
    const h = Math.max(34, Math.floor(needs[i]! * scale))
    shape(c, tone(c, i + 1), tx + 4, y + 10, 20, 20, { shape: 'ellipse', decorative: true })
    body(c, [para(t)], tx + 52, y, tw - 52, h, { size: 24, color: ink(c) })
    y += h + gap
  })
}

/** One figure very large in peach, what it is under it, the context lines each after a small avatar; the photo in a big circle on the right with the huddle round it. */
function bigNumberThd(c: Ctx, s: C<'big-number'>) {
  glow(c)
  const R = 280, cx = c.W - c.M - R - 10, cy = r0(c.H / 2)
  huddle(c, cx, cy, R, [[205, 140, 1, true], [150, 90, 3, false], [118, 120, 0, true], [330, 76, 2, true], [355, 50, 'o', false]])
  const x = c.M, w = r0(cx - R - 170 - c.M)
  const y0 = s.title ? head(c, s.title, x, c.M, w, { size: 52, maxH: 140 }) + 10 : c.M
  const n = s.context.length
  const rowH = 82
  const listH = n * rowH
  const labelH = Math.min(124, textNeed(c, 'subtitle', [para(s.label)], w, 30) + 12)
  const vh = Math.max(170, c.bottom - listH - (n ? 40 : 0) - labelH - 14 - y0)
  text(c, 'metric', [para(s.value)], x, y0, w, vh, 230, { weight: 700, valign: 'bottom', min: 80, color: peach(c, 3, ground(c)), tracking: -4, lineHeight: 1 })
  lead(c, s.label, x, y0 + vh + 14, w, labelH, { size: 30 })
  if (!n) return
  const ly = c.bottom - listH
  s.context.forEach((t, i) => {
    const yy = ly + i * rowH
    avatar(c, x + 26, yy + rowH / 2, 52, tone(c, i + 1), { person: true })
    body(c, [para(t)], x + 76, yy, w - 76, rowH, { size: 23, color: ink(c), valign: 'middle', min: 16 })
  })
}
const bigFits = (c: Ctx, s: C<'big-number'>) => wide(c) && s.value.length <= 8

/** The words large on the right after a drawn peach quotation mark, the speaker's initials in an avatar beside the name; the photo in a circle on the left with the huddle round it. */
function quoteThd(c: Ctx, s: C<'quote'>) {
  // a quote slide is given the plain surface; this design keeps its aubergine ground
  const g = pal(c).background
  if (c.bodyBg !== g) { shape(c, g, 0, 0, c.W, c.H, { decorative: true, z: -100 }); c.bodyBg = g }
  glow(c)
  const R = 280, cx = c.M + R + 20, cy = r0(c.H / 2)
  huddle(c, cx, cy, R, [[330, 140, 0, true], [30, 90, 2, false], [62, 116, 3, true], [235, 70, 1, true], [255, 46, 'o', false]])
  const x = cx + R + 170, w = c.W - c.M - x
  const aH = s.attribution ? 110 : 0
  const qNeed = Math.min(560, textNeed(c, 'quote', [para(s.quote)], w, 50) * 1.08 + 10)
  const markH = 120
  const block = markH + qNeed + 44 + aH
  const top = Math.max(c.M - 10, r0((c.H - block) / 2))
  // the quotation mark, drawn: two peach commas, each a round head with a tail
  for (const dx of [0, 56]) {
    shape(c, P(c), x + dx, top + 34, 44, 44, { shape: 'ellipse', decorative: true })
    shape(c, P(c), x + dx + 4, top + 62, 26, 40, { shape: 'polygon', points: [[0.3, 0], [1, 0], [0, 1]], decorative: true })
  }
  const qy = top + markH
  const qh = Math.min(qNeed, c.bottom - qy - aH)
  text(c, 'quote', [para(s.quote)], x, qy, w, qh, 50, { weight: 600, lineHeight: 1.2, min: 30, valign: 'top', color: ink(c) })
  if (!s.attribution) return
  const ay = qy + qh + 44
  const m = s.attribution.match(/^([^,—–]{2,50})[,—–]\s*(.+)$/)
  const name = m ? m[1]!.trim() : s.attribution
  const a = 84
  const f = fillOf(c, 1)
  shape(c, f, x, ay, a, a, { shape: 'ellipse', stroke: ground(c), strokeWidth: 5, animate: 'card' })
  text(c, 'heading', [para(initialsOf(name))], x, ay, a, a, 28, { weight: 700, align: 'center', valign: 'middle', color: onFill(c, f), min: 18, animate: false, uppercase: false, tracking: 0 })
  sub(c, name, x + a + 26, ay + (m ? 2 : 0), w - a - 26, m ? 42 : a, { size: 28, valign: m ? 'top' : 'middle' })
  if (m) caps(c, m[2]!.trim(), x + a + 26, ay + 48, w - a - 26, 34, { color: quiet(c) })
}
const quoteFits = (c: Ctx, s: C<'quote'>) => wide(c) && s.quote.length <= 240

export const SET: R5Set = {
  variants: {
    agenda: { 'thd-rollcall': { draw: agendaThd, fits: wide } },
    team: { 'thd-huddle': { draw: teamThd, fits: wide } },
    metrics: { 'thd-rings': { draw: metricsThd, fits: wide } },
    chart: { 'thd-chat': { draw: chartThd, fits: wide } },
    table: { 'thd-roster': { draw: tableThd, fits: wide } },
    pillars: { 'thd-values': { draw: pillarsThd, fits: wide } },
    process: { 'thd-stones': { draw: processThd, fits: wide } },
    timeline: { 'thd-days': { draw: timelineThd, fits: wide } },
    funnel: { 'thd-lineup': { draw: funnelThd, fits: wide } },
    'split-image-text': { 'thd-porthole': { draw: splitThd, fits: wide } },
    'big-number': { 'thd-cheer': { draw: bigNumberThd, own: true, fits: bigFits } },
    quote: { 'thd-voice': { draw: quoteThd, own: true, fits: quoteFits } },
  },
  covers: { 'thd-cover': { draw: coverThd, fits: wide } },
}
