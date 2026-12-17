import { deepen, initialsOf, inner, isDarkBg, isPie, keepGround, keyFigure, labelled, mix, n2, nativeChart, nativeTable, oneLine, onBg, pal, para, parts, reading, shape, slidePicture, solid, speaker, splitPicture, text, textNeed, wide, type C, type Ctx, type Cover, type Para, type R5Set } from './kit'

/**
 * Round 15, Case Studies (FREE DOWNLOAD, 2026-12-18): ABOUT ME (light)  abm-*  a friendly self-introduction for students and job seekers.
 *  · the signature: SPEECH BUBBLES (rounded panels with a little tail) that "say" each part of the story, a round PROFILE FRAME with a marigold ring behind it, and a
 *    DOTTED TRAIL that joins the steps like a doodle; a pair of tiny bubbles marks every heading.
 *  · plum and marigold with a touch of coral on warm cream, a rounded sans; achievements as rosettes, education along a dotted path, goals as stepping stones that climb.
 * Every word and figure comes from the slide's own content; decorations carry no words. All need a wide (16:9) canvas; elsewhere the slide type's default is used.
 */
const ink = (c: Ctx) => pal(c).textPrimary
const plum = (c: Ctx) => deepen(pal(c).primary, 4.5, c.bodyBg)
const gold = (c: Ctx) => pal(c).accent
const mint = (c: Ctx) => pal(c).secondary
const tint = (c: Ctx, color: string, t: number) => mix(c.bodyBg, color, isDarkBg(c) ? t * 1.3 : t)
/** the pastel bubbles, in turn: marigold, plum, mint */
const pastel = (c: Ctx, i: number) => [tint(c, gold(c), 0.24), tint(c, pal(c).primary, 0.11), tint(c, mint(c), 0.22)][i % 3]!
/** a stronger fill of the same three, for discs that hold a number */
const strongOf = (c: Ctx, i: number) => solid([gold(c), pal(c).primary, mint(c)][i % 3]!)
const quiet = (c: Ctx) => deepen(mix(ink(c), c.bodyBg, 0.3), 4.6, pastel(c, 0), ink(c))

// ─────────────────────────── the signature ───────────────────────────

/** A speech bubble: a rounded panel with a small tail at its foot (`tail` = where along the bottom, 0 = left, 1 = right; `up` puts it on the top edge). The panel is a real shape: it holds text. */
function bubble(c: Ctx, x: number, y: number, w: number, h: number, fill: string, o: { tail?: number; up?: boolean; animate?: boolean } = {}) {
  const t = o.tail ?? 0.12
  const tw = 46, th = 36
  const tx = Math.round(x + 30 + (w - 60 - tw) * t)
  if (o.up) shape(c, fill, tx, y - th + 2, tw, th, { shape: 'polygon', points: t > 0.5 ? [[1, 0], [1, 1], [0, 1]] : [[0, 0], [1, 1], [0, 1]], decorative: true })
  else shape(c, fill, tx, y + h - 2, tw, th, { shape: 'polygon', points: t > 0.5 ? [[0, 0], [1, 0], [1, 1]] : [[0, 0], [1, 0], [0, 1]], decorative: true })
  shape(c, fill, x, y, w, h, { radius: Math.min(30, h / 2), ...(o.animate === false ? {} : { animate: 'card' as const }) })
}
/** the mark of every heading: two small overlapping bubbles, plum and marigold */
function hello(c: Ctx, x: number, y: number) {
  shape(c, gold(c), x + 24, y + 14, 46, 34, { radius: 14, decorative: true })
  shape(c, gold(c), x + 54, y + 44, 14, 12, { shape: 'polygon', points: [[0, 0], [1, 0], [1, 1]], decorative: true })
  shape(c, pal(c).primary, x, y, 50, 36, { radius: 14, decorative: true })
  shape(c, pal(c).primary, x + 6, y + 34, 14, 12, { shape: 'polygon', points: [[0, 0], [1, 0], [0, 1]], decorative: true })
}
/** a dotted doodle trail along a gentle wave from a to b */
function trail(c: Ctx, x0: number, y0: number, x1: number, y1: number, o: { amp?: number; step?: number; color?: string; r?: number } = {}) {
  const len = Math.hypot(x1 - x0, y1 - y0)
  const n = Math.max(2, Math.floor(len / (o.step ?? 26)))
  const amp = o.amp ?? 18, r = o.r ?? 5
  const nx = -(y1 - y0) / len, ny = (x1 - x0) / len
  for (let i = 0; i <= n; i++) {
    const t = i / n, w = Math.sin(t * Math.PI * 2) * amp
    shape(c, o.color ?? tint(c, pal(c).primary, 0.45), Math.round(x0 + (x1 - x0) * t + nx * w - r), Math.round(y0 + (y1 - y0) * t + ny * w - r), 2 * r, 2 * r, { shape: 'ellipse', decorative: true })
  }
}
/** The profile frame: a pale plum halo, a marigold disc set off behind, then the picture in a circle (or a drawn head-and-shoulders when there is none). */
function profile(c: Ctx, cx: number, cy: number, d: number, src?: { split?: C<'split-image-text'> }) {
  const r = d / 2
  shape(c, tint(c, pal(c).primary, 0.1), cx - r - 46, cy - r - 46, d + 92, d + 92, { shape: 'ellipse', decorative: true })
  shape(c, gold(c), cx - r + 34, cy - r + 30, d, d, { shape: 'ellipse', decorative: true })
  if (src?.split) splitPicture(c, src.split, cx - r, cy - r, d, d, { clip: 'circle' })
  else if (!slidePicture(c, cx - r, cy - r, d, d, { clip: 'circle' })) {
    const f = solid(pal(c).primary)
    shape(c, f, cx - r, cy - r, d, d, { shape: 'ellipse', decorative: true })
    const hd = d * 0.34
    shape(c, mix(f, '#FFFFFF', 0.82), cx - hd / 2, cy - r * 0.5, hd, hd, { shape: 'ellipse', decorative: true })
    shape(c, mix(f, '#FFFFFF', 0.82), cx - d * 0.3, cy + r * 0.2, d * 0.6, d * 0.5, { radius: d * 0.25, decorative: true })
  }
  shape(c, mint(c), cx + r * 0.62, cy - r * 0.95, 34, 34, { shape: 'ellipse', decorative: true })
  shape(c, gold(c), cx - r * 1.02, cy + r * 0.55, 22, 22, { shape: 'ellipse', decorative: true })
}
/** a disc that holds a short label (a number, initials) */
function disc(c: Ctx, x: number, y: number, d: number, fill: string, label: string, size?: number) {
  const f = solid(fill)
  shape(c, f, x, y, d, d, { shape: 'ellipse', animate: 'card' })
  text(c, 'caption', [para(label)], x, y, d, d, size ?? Math.max(16, Math.round(d * 0.36)), { color: onBg(c, f), weight: 800, align: 'center', valign: 'middle', min: 14, animate: false, uppercase: false, tracking: 0 })
}

const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, o.size ?? 18, { color: o.color ?? plum(c), uppercase: true, tracking: 2, weight: 800, min: 14, animate: false, align: o.align ?? 'left', valign: o.valign ?? 'top' })
/** The heading of a content slide: the two small bubbles, then the title in bold rounded type beside them. Returns the y under it. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; maxH?: number } = {}): number {
  hello(c, x, y + 10)
  const size = o.size ?? 56
  const ps = [para(title)]
  const tx = x + 104, tw = w - 104
  const h = Math.round(Math.min(o.maxH ?? size * 2.5, Math.max(size * 1.2, textNeed(c, 'title', ps, tw, size) * 1.05 + 4)))
  text(c, 'title', ps, tx, y, tw, h, size, { weight: 800, tracking: -0.5, lineHeight: 1.08, min: 36, valign: 'top', color: ink(c), uppercase: false })
  return y + Math.max(h, 70)
}
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 26, { weight: 800, uppercase: false, tracking: 0, min: 18, animate: false, valign: o.valign ?? 'top', align: o.align ?? 'left', color: o.color ?? ink(c) })
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; byParagraph?: boolean; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 22, { min: o.min ?? 16, animate: o.byParagraph ? undefined : false, color: o.color ?? ink(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.byParagraph ? { byParagraph: true } : {}), ...(o.weight ? { weight: o.weight } : {}) })
const note = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { align?: 'left' | 'center'; color?: string } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, 20, { min: 15, animate: false, color: o.color ?? quiet(c), valign: 'top', align: o.align ?? 'left' })
function pair(c: Ctx, hd: string, detail: string | undefined, x: number, y: number, w: number, h: number, o: { hs?: number; ds?: number; align?: 'left' | 'center'; valign?: 'top' | 'middle' } = {}) {
  const hs = o.hs ?? 26, ds = o.ds ?? 21, gap = 6
  const hn = textNeed(c, 'heading', [para(hd)], w, hs) + 6
  if (!detail) { sub(c, hd, x, y, w, h, { size: hs, valign: 'middle', align: o.align ?? 'left' }); return }
  const dn = textNeed(c, 'body', [para(detail)], w, ds) + 6
  const k = Math.min(1, (h - gap) / (hn + dn))
  const hh = Math.max(30, Math.floor(hn * k)), dh = Math.max(30, Math.floor(dn * k))
  const off = o.valign === 'middle' ? Math.max(0, Math.round((h - hh - gap - dh) / 2)) : 0
  sub(c, hd, x, y + off, w, hh, { size: hs, align: o.align ?? 'left' })
  body(c, [para(detail)], x, y + off + hh + gap, w, Math.max(30, h - off - hh - gap), { size: ds, align: o.align ?? 'left', color: quiet(c) })
}

// ═══════════════════════════ COVERS ═══════════════════════════

/** Title: a small kicker pill, then the greeting large inside a plum speech bubble, its line under it and the rest as soft pills; at the right the profile frame (the picture in a circle) with a dotted trail running to it. */
function coverTitle(c: Ctx, s: Cover) {
  const ps = parts(s.subtitle)
  const kicker = ps.length >= 2 && ps[0]!.length <= 40 ? ps[0]! : ''
  const rest = kicker ? ps.slice(1) : ps
  const line = rest[0] ?? ''
  const chips = rest.slice(1, 4)
  const d = Math.round(c.H * 0.56), cx = Math.round(c.W * 0.75), cy = Math.round(c.H * 0.5)
  profile(c, cx, cy, d)
  const x = c.M, w = Math.round(c.W * 0.5) - c.M
  trail(c, x + 40, c.H - 70, cx - d / 2 - 70, c.H - 150, { amp: 22 })
  let y = c.M
  if (kicker) {
    const kw = Math.min(w, Math.round(kicker.length * 13 + 64))
    const kf = pastel(c, 2)
    shape(c, kf, x, y, kw, 50, { radius: 25 })
    caps(c, kicker, x + 24, y, kw - 48, 50, { valign: 'middle', color: deepen(ink(c), 4.5, kf) })
    y += 80
  }
  const tps = [para(s.title)]
  const pad = 48
  const lineH = line ? Math.min(130, textNeed(c, 'subtitle', [para(line)], w, 26) + 10) : 0
  const chipsH = chips.length ? 64 : 0
  const room = c.bottom - 60 - (lineH ? lineH + 70 : 40) - (chipsH ? chipsH + 24 : 0) - y
  const th = Math.round(Math.min(room - 2 * pad, Math.max(120, textNeed(c, 'title', tps, w - 2 * pad, 92) * 1.04 + 8)))
  const bf = solid(pal(c).primary)
  bubble(c, x, y, w, th + 2 * pad, bf, { tail: 0.08 })
  text(c, 'title', tps, x + pad, y + pad, w - 2 * pad, th, 92, { weight: 800, tracking: -1, lineHeight: 1.04, valign: 'middle', min: 44, color: onBg(c, bf), uppercase: false })
  y += th + 2 * pad + 60
  if (line) { text(c, 'subtitle', [para(line)], x, y, w, lineH, 26, { min: 20, animate: false, color: ink(c), weight: 600 }); y += lineH + 24 }
  let cxp = x
  chips.forEach((p, i) => {
    const cw = Math.min(x + w - cxp, Math.round(p.length * 12 + 56))
    if (cw < 120) return
    shape(c, 'none', cxp, y, cw, 52, { radius: 26, stroke: tint(c, pal(c).primary, 0.5), strokeWidth: 2, decorative: true })
    note(c, p, cxp + 22, y + 10, cw - 44, 40, { color: i === 0 ? plum(c) : ink(c) })
    cxp += cw + 14
  })
}

/** Section: a big marigold speech bubble in the middle holding the section's name, a dotted trail running into it from the left, its line under it. */
function coverSection(c: Ctx, s: Cover) {
  const w = Math.round(inner(c) * 0.66), x = Math.round((c.W - w) / 2)
  const pad = 60
  const ps = [para(s.title)]
  const th = Math.round(Math.min(300, Math.max(110, textNeed(c, 'title', ps, w - 2 * pad, 88) * 1.04 + 6)))
  const sh = s.subtitle ? Math.min(140, textNeed(c, 'subtitle', [para(s.subtitle)], w, 26) + 12) : 0
  const y = Math.round((c.H - th - 2 * pad - (sh ? sh + 70 : 0)) / 2)
  trail(c, 40, y + 40, x - 30, y + th / 2 + pad, { amp: 26 })
  const bf = solid(gold(c))
  bubble(c, x, y, w, th + 2 * pad, bf, { tail: 0.85 })
  text(c, 'title', ps, x + pad, y + pad, w - 2 * pad, th, 88, { weight: 800, tracking: -1, lineHeight: 1.04, valign: 'middle', align: 'center', min: 44, color: onBg(c, bf), uppercase: false })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], x, y + th + 2 * pad + 60, w, sh, 26, { min: 20, animate: false, color: ink(c), weight: 600, align: 'center' })
}

/** Closing: the closing words in a big marigold bubble at the left, the contact lines under it as rows with plum labels; the drawn profile frame at the right (no picture: a goodbye needs none). */
function coverClosing(c: Ctx, s: Cover) {
  const d = Math.round(c.H * 0.44), cx = Math.round(c.W * 0.78), cy = Math.round(c.H * 0.46)
  const keep = c.photo
  c.photo = undefined
  profile(c, cx, cy, d)
  c.photo = keep
  trail(c, cx - d / 2 - 20, c.H - 110, c.W - 60, c.H - 80, { amp: 16 })
  const x = c.M, w = Math.round(c.W * 0.56) - c.M
  const ps = parts(s.subtitle).slice(0, 4)
  const rowH = 70
  const fh = ps.length * rowH
  const pad = 50
  const room = c.bottom - (fh ? fh + 80 : 0) - c.M
  const ps2 = [para(s.title)]
  const th = Math.round(Math.min(room - 2 * pad, Math.max(120, textNeed(c, 'title', ps2, w - 2 * pad, 100) * 1.04 + 8)))
  const bf = solid(gold(c))
  bubble(c, x, c.M, w, th + 2 * pad, bf, { tail: 0.1 })
  text(c, 'title', ps2, x + pad, c.M + pad, w - 2 * pad, th, 100, { weight: 800, tracking: -1, lineHeight: 1.04, valign: 'middle', min: 44, color: onBg(c, bf), uppercase: false })
  if (!ps.length) return
  const y0 = c.bottom - fh
  ps.forEach((p, i) => {
    const y = y0 + i * rowH
    const m = labelled(p)
    shape(c, pastel(c, i), x, y + 8, w, rowH - 16, { radius: (rowH - 16) / 2, decorative: true })
    if (m) {
      caps(c, m.label, x + 28, y + 8, 200, rowH - 16, { valign: 'middle', size: 16, color: deepen(plum(c), 4.5, pastel(c, i)) })
      body(c, [para(m.value)], x + 230, y + 8, w - 254, rowH - 16, { size: 22, valign: 'middle', min: 15 })
    } else body(c, [para(p)], x + 28, y + 8, w - 56, rowH - 16, { size: 22, valign: 'middle', min: 15 })
  })
}

function coverAbm(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The topics as a chat: one pastel bubble per item, staggered left and right like a conversation, a numbered disc in each; two columns past five. */
function agendaAbm(c: Ctx, s: C<'agenda'>) {
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.8) + 40
  const n = s.items.length
  const cols = n > 5 ? 2 : 1
  const per = Math.ceil(n / cols)
  const gx = 60, gy = 26
  const colW = (inner(c) - gx * (cols - 1)) / cols
  const bw = cols === 1 ? Math.round(inner(c) * 0.68) : Math.round(colW * 0.9)
  const bh = Math.min(150, (c.bottom - y0 - gy * (per - 1) - 30) / per)
  s.items.forEach((it, i) => {
    const col = Math.floor(i / per), row = i % per
    const right = row % 2 === 1
    const x = c.M + col * (colW + gx) + (right ? colW - bw : 0), y = y0 + row * (bh + gy)
    const fill = pastel(c, i)
    bubble(c, x, y, bw, bh, fill, { tail: right ? 0.95 : 0.04 })
    const d = Math.min(64, bh - 24)
    disc(c, x + 22, y + (bh - d) / 2, d, i === n - 1 ? gold(c) : pal(c).primary, n2(i))
    pair(c, it.label, it.detail, x + 22 + d + 22, y + 10, bw - (22 + d + 22) - 28, bh - 20, { hs: 26, ds: 20, valign: 'middle' })
  })
}

/** The picture in the round profile frame at the left; the heading and the points at the right, each after a tiny speech bubble. */
function splitAbm(c: Ctx, s: C<'split-image-text'>) {
  const d = Math.round(Math.min(c.H - 2 * c.M - 80, c.W * 0.34))
  const cx = c.M + 46 + d / 2, cy = Math.round(c.H / 2)
  profile(c, cx, cy, d, { split: s })
  const x = c.M + d + 190, w = c.W - c.M - x
  const y0 = head(c, s.title, x, c.M + 10, w) + 46
  const n = s.bullets.length
  const needs = s.bullets.map((b) => textNeed(c, 'body', [para(b)], w - 64, 26) + 8)
  const gap = 34
  const total = needs.reduce((a, b) => a + b, 0)
  const k = Math.min(1, (c.bottom - y0 - gap * (n - 1)) / total)
  let y = y0 + Math.round(Math.max(0, c.bottom - y0 - total - gap * (n - 1)) * 0.3)
  s.bullets.forEach((b, i) => {
    const h = Math.max(34, Math.floor(needs[i]! * k))
    const col = [gold(c), pal(c).primary, mint(c)][i % 3]!
    shape(c, col, x, y + 6, 36, 26, { radius: 10, decorative: true })
    shape(c, col, x + 4, y + 28, 10, 9, { shape: 'polygon', points: [[0, 0], [1, 0], [0, 1]], decorative: true })
    body(c, [para(b)], x + 64, y, w - 64, h, { size: 26, weight: i === 0 ? 700 : 400, min: 16 })
    y += h + gap
  })
}

/** The path so far: a dotted trail across the middle with a ringed stop per step (the last in marigold); each step's name and note in a bubble above or below its stop, in turn, the tail pointing at the stop. */
function timelineAbm(c: Ctx, s: C<'timeline'>) {
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.8) + 30
  const n = s.steps.length
  const colW = inner(c) / n
  const mid = Math.round(y0 + (c.bottom - y0) / 2)
  trail(c, c.M - 30, mid, c.W - c.M + 30, mid, { amp: 14, step: 24 })
  const bw = Math.round(Math.min(colW * 1.82, 560))
  const room = (c.bottom - y0) / 2 - 56
  s.steps.forEach((st, i) => {
    const sx = Math.round(c.M + colW * (i + 0.5))
    const last = i === n - 1
    const up = i % 2 === 0
    shape(c, c.bodyBg, sx - 26, mid - 26, 52, 52, { shape: 'ellipse', decorative: true })
    shape(c, last ? gold(c) : pal(c).primary, sx - 18, mid - 18, 36, 36, { shape: 'ellipse', decorative: true })
    shape(c, c.bodyBg, sx - 8, mid - 8, 16, 16, { shape: 'ellipse', decorative: true })
    const x = Math.round(Math.max(c.M - 40, Math.min(c.W - c.M + 40 - bw, sx - bw / 2)))
    const pad = 26
    const need = textNeed(c, 'heading', [para(st.label)], bw - 2 * pad, 26) + textNeed(c, 'body', [para(st.detail)], bw - 2 * pad, 20) + 22
    const h = Math.round(Math.min(room, Math.max(130, need + 2 * pad)))
    const y = up ? mid - 56 - h : mid + 56
    const tail = Math.max(0, Math.min(1, (sx - 23 - x - 30) / (bw - 60 - 46)))
    bubble(c, x, y, bw, h, pastel(c, i), { tail, up: !up })
    pair(c, st.label, st.detail, x + pad, y + pad - 6, bw - 2 * pad, h - 2 * pad + 12, { hs: 26, ds: 20 })
  })
}

/** The chart on a soft white card at the left; at the right the key figure inside a marigold speech bubble and the takeaway under it. */
function chartAbm(c: Ctx, s: C<'chart'>) {
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.86) + 36
  const cw = Math.round(inner(c) * 0.62)
  const card = isDarkBg(c) ? mix(c.bodyBg, '#FFFFFF', 0.06) : mix(c.bodyBg, '#FFFFFF', 0.75)
  shape(c, card, c.M, y0, cw, c.bottom - y0, { radius: 28, decorative: true })
  const v = s.series[0]?.values ?? []
  let colors: string[]
  if (isPie(s)) { const big = v.indexOf(Math.max(...v)); colors = s.labels.map((_, i) => (i === big ? gold(c) : [pal(c).primary, mint(c), tint(c, pal(c).primary, 0.45), tint(c, mint(c), 0.6), tint(c, gold(c), 0.5)][i % 5]!)) }
  else if (s.chartType === 'bar' && s.series.length === 1) colors = [tint(c, pal(c).primary, 0.55), gold(c)]
  else colors = s.series.map((_, i) => [pal(c).primary, gold(c), mint(c), tint(c, pal(c).primary, 0.45)][i % 4]!)
  nativeChart(c, s, c.M + 30, y0 + 30, cw - 60, c.bottom - y0 - 60, colors, { highlightLast: true, horizontal: !isPie(s) && s.labels.length <= 8 && Math.max(...s.labels.map((l) => l.length)) > 9 })
  const px = c.M + cw + 60, pw = c.W - c.M - px
  let y = y0 + 10
  const kf = keyFigure(s)
  if (kf) {
    const bf = solid(gold(c))
    const bh = 230
    bubble(c, px, y, pw, bh, bf, { tail: 0.12 })
    caps(c, kf.label, px + 34, y + 26, pw - 68, 34, { color: onBg(c, bf) })
    text(c, 'metric', [para(reading(s, kf.value))], px + 34, y + 66, pw - 68, 130, oneLine(reading(s, kf.value), pw - 68, 100), { weight: 800, valign: 'middle', min: 34, color: onBg(c, bf) })
    y += bh + 70
  }
  body(c, [para(s.takeaway)], px, y, pw, c.bottom - y, { size: 24, min: 16, weight: 600 })
}

/** The table under a plum header band with soft pastel rows; the heading's bubbles above. */
function tableAbm(c: Ctx, s: C<'table'>) {
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.86) + 44
  const hf = solid(pal(c).primary)
  nativeTable(c, s, c.M, y0, inner(c), c.bottom - y0, { headerFill: hf, headerColor: onBg(c, hf), altRowFill: tint(c, gold(c), 0.14), textColor: ink(c), borderColor: tint(c, pal(c).primary, 0.2), lift: 0.2 })
}

/** A project told in bubbles: at the left the headline figure in a marigold disc with its label, the client on a mint pill and the challenge in a plum-tinted bubble; at the right the steps (numbered discs) and the results (ticked discs) in two columns. */
function caseAbm(c: Ctx, s: C<'case-study'>) {
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.86) + 36
  const lw = Math.round(inner(c) * 0.36)
  const x = c.M
  const D = 210
  const bf = solid(gold(c))
  shape(c, bf, x, y0, D, D, { shape: 'ellipse', animate: 'card' })
  text(c, 'metric', [para(s.headline.value)], x + 18, y0 + D / 2 - 45, D - 36, 90, oneLine(s.headline.value, D - 36, 64), { weight: 800, align: 'center', valign: 'middle', min: 24, color: onBg(c, bf) })
  const lx = x + D + 28
  let ly = y0 + 20
  if (s.client) {
    const pf = pastel(c, 2)
    shape(c, pf, lx, ly, lw - D - 28, 48, { radius: 24 })
    text(c, 'caption', [para(s.client)], lx + 18, ly, lw - D - 64, 48, 18, { weight: 800, valign: 'middle', min: 14, animate: false, color: ink(c) })
    ly += 64
  }
  body(c, [para(s.headline.label)], lx, ly, lw - D - 28, y0 + D - ly, { size: 22, weight: 700, min: 15 })
  const by = y0 + D + 50
  const bh = Math.min(c.bottom - by, Math.max(200, textNeed(c, 'body', [para(s.challenge)], lw - 72, 26) + 80))
  bubble(c, x, by, lw, bh, pastel(c, 1), { tail: 0.12, up: true })
  body(c, [para(s.challenge)], x + 36, by + 30, lw - 72, bh - 60, { size: 26, min: 15, valign: 'middle' })
  const rx = x + lw + 70, rw = c.W - c.M - rx
  const cw = (rw - 50) / 2
  const column = (items: string[], cx0: number, kind: 'step' | 'done') => {
    const needs = items.map((t) => textNeed(c, 'body', [para(t)], cw - 70, 22) + 8)
    const gap = 22
    const k = Math.min(1, (c.bottom - y0 - gap * (items.length - 1)) / needs.reduce((a, b) => a + b, 0))
    let yy = y0
    items.forEach((t, i) => {
      const h = Math.max(40, Math.floor(needs[i]! * k))
      if (kind === 'step') disc(c, cx0, yy, 46, pal(c).primary, String(i + 1), 20)
      else {
        const f = solid(mint(c))
        shape(c, f, cx0, yy, 46, 46, { shape: 'ellipse', decorative: true })
        const tk = onBg(c, f)
        shape(c, tk, cx0 + 11, yy + 22, 14, 5, { rotation: 45, radius: 2, decorative: true })
        shape(c, tk, cx0 + 17, yy + 19, 22, 5, { rotation: -50, radius: 2, decorative: true })
      }
      body(c, [para(t)], cx0 + 66, yy + 4, cw - 66, h, { size: 22, min: 15, weight: kind === 'done' && i === 0 ? 700 : 400 })
      yy += h + gap
    })
  }
  column(s.approach, rx, 'step')
  shape(c, tint(c, pal(c).primary, 0.18), rx + cw + 24, y0, 3, c.bottom - y0, { decorative: true })
  column(s.results, rx + cw + 50, 'done')
}

/** The achievements as rosettes: a ringed disc holding the figure, two ribbon tails under it; the name in bold and the note centred beneath. */
function metricsAbm(c: Ctx, s: C<'metrics'>) {
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.8) + 40
  const n = s.metrics.length
  const gx = 40
  const cw = (inner(c) - gx * (n - 1)) / n
  const D = Math.round(Math.min(260, cw - 60))
  const lh = Math.min(100, Math.max(...s.metrics.map((m) => textNeed(c, 'heading', [para(m.label)], cw - 20, 26))) + 8)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(170, Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'caption', [para(m.detail)], cw - 20, 20) : 0))) + 8) : 0
  const block = D + 70 + lh + (dh ? 8 + dh : 0)
  const top = y0 + Math.round(Math.max(0, (c.bottom - y0 - block) * 0.45))
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + gx), cx = x + cw / 2
    const col = [gold(c), pal(c).primary, mint(c), gold(c)][i % 4]!
    const f = solid(col)
    // ribbon tails
    shape(c, tint(c, col, 0.75), cx - D * 0.32, top + D * 0.7, D * 0.24, D * 0.42, { shape: 'polygon', points: [[0, 0], [1, 0], [1, 1], [0.5, 0.8], [0, 1]], rotation: 12, decorative: true })
    shape(c, tint(c, col, 0.75), cx + D * 0.08, top + D * 0.7, D * 0.24, D * 0.42, { shape: 'polygon', points: [[0, 0], [1, 0], [1, 1], [0.5, 0.8], [0, 1]], rotation: -12, decorative: true })
    shape(c, tint(c, col, 0.35), cx - D / 2 - 14, top - 14, D + 28, D + 28, { shape: 'ellipse', decorative: true })
    shape(c, f, cx - D / 2, top, D, D, { shape: 'ellipse', animate: 'card' })
    shape(c, 'none', cx - D / 2 + 14, top + 14, D - 28, D - 28, { shape: 'ellipse', stroke: mix(f, onBg(c, f), 0.45), strokeWidth: 3, decorative: true })
    text(c, 'metric', [para(m.value)], cx - D / 2 + 30, top, D - 60, D, oneLine(m.value, D - 60, 76), { weight: 800, align: 'center', valign: 'middle', min: 24, color: onBg(c, f) })
    const ly = top + D + 70
    sub(c, m.label, x + 10, ly, cw - 20, lh, { size: 26, align: 'center' })
    if (m.detail) note(c, m.detail, x + 10, ly + lh + 8, cw - 20, Math.max(40, c.bottom - (ly + lh + 8)), { align: 'center' })
  })
}

/** One figure very large inside a marigold speech bubble, what it is beside it, the context as soft pill rows; the picture in the round profile frame at the right. */
function bigNumberAbm(c: Ctx, s: C<'big-number'>) {
  const has = !!c.photo
  const d = has ? Math.round(c.H * 0.46) : 0
  if (has) profile(c, c.W - c.M - d / 2 - 40, Math.round(c.H * 0.52), d)
  const x = c.M, w = c.W - c.M - x - (has ? d + 160 : 0)
  const y0 = s.title ? head(c, s.title, x, c.M, w, { size: 52 }) + 40 : c.M + 20
  const n = s.context.length
  const rowH = 74, gap = 12
  const ctxH = n ? n * (rowH + gap) : 0
  const vh = Math.max(190, Math.min(260, c.bottom - y0 - (n ? ctxH + 60 : 0)))
  const vw = Math.min(w, Math.max(380, Math.round(s.value.length * 88 + 140)))
  const bf = solid(gold(c))
  bubble(c, x, y0, vw, vh, bf, { tail: 0.12 })
  text(c, 'metric', [para(s.value)], x + 50, y0, vw - 100, vh, oneLine(s.value, vw - 100, 150), { weight: 800, tracking: -2, valign: 'middle', min: 48, color: onBg(c, bf), lineHeight: 1 })
  const lx = x + vw + 40, lw = x + w - lx
  if (lw >= 260) body(c, [para(s.label)], lx, y0, lw, vh, { size: 26, valign: 'middle', weight: 700, min: 18 })
  else body(c, [para(s.label)], x, y0 + vh + 46, w, 70, { size: 22, weight: 700, min: 16 })
  if (!n) return
  const top = c.bottom - ctxH + gap
  s.context.forEach((t, i) => {
    const y = top + i * (rowH + gap)
    const f = pastel(c, i + 1)
    shape(c, f, x, y, w, rowH, { radius: rowH / 2 })
    body(c, [para(t)], x + 34, y, w - 68, rowH, { size: 21, valign: 'middle', min: 15 })
  })
}

/** The words inside a big soft speech bubble, its tail pointing down to the speaker: their picture in a small ringed circle (their initials without one), the name and role beside it. */
function quoteAbm(c: Ctx, s: C<'quote'>) {
  keepGround(c)
  const x = c.M + 40, w = inner(c) - 80
  const ah = s.attribution ? 190 : 0
  const bh = c.bottom - c.M - ah - (ah ? 50 : 0)
  const bf = pastel(c, 1)
  bubble(c, x, c.M, w, bh, bf, { tail: 0.06 })
  shape(c, gold(c), x + 60, c.M + 50, 22, 22, { shape: 'ellipse', decorative: true })
  shape(c, mint(c), x + 96, c.M + 50, 22, 22, { shape: 'ellipse', decorative: true })
  text(c, 'title', [para(s.quote)], x + 80, c.M + 100, w - 160, bh - 160, 58, { weight: 700, lineHeight: 1.2, valign: 'middle', min: 28, color: ink(c), uppercase: false, tracking: 0 })
  if (!s.attribution) return
  const y = c.bottom - ah + 30
  const d = 150
  shape(c, gold(c), x + 14, y + 10, d, d, { shape: 'ellipse', decorative: true })
  const sp = speaker(s.attribution)
  if (!slidePicture(c, x, y, d, d, { clip: 'circle' })) disc(c, x, y, d, pal(c).primary, initialsOf(sp.name), 44)
  sub(c, sp.name, x + d + 50, y + 22, w - d - 50, 52, { size: 30 })
  if (sp.rest) caps(c, sp.rest, x + d + 50, y + 82, w - d - 50, 60, { size: 16 })
}

/** The interests as speech bubbles side by side in plum, marigold and mint tints, a numbered disc sitting on each bubble's top edge, the name in bold and its line under it. */
function pillarsAbm(c: Ctx, s: C<'pillars'>) {
  const tw = inner(c) * (s.intro ? 0.52 : 0.8)
  const y1 = head(c, s.title, c.M, c.M, tw)
  if (s.intro) body(c, [para(s.intro)], c.M + inner(c) * 0.57, c.M + 10, inner(c) * 0.43, 200, { size: 21, color: quiet(c), min: 16 })
  const top = Math.max(y1 + 100, c.M + 290)
  const n = s.pillars.length
  const gx = 36
  const cw = (inner(c) - gx * (n - 1)) / n
  const pad = 36
  const hh = Math.min(120, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 2 * pad, 30))) + 8)
  const dh = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 2 * pad, 23))) + 12
  const h = Math.min(c.bottom - 40 - top, Math.max(400, 70 + hh + 14 + dh + pad))
  const y = top + Math.round((c.bottom - 40 - top - h) * 0.3)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gx)
    bubble(c, x, y, cw, h, pastel(c, i), { tail: i % 2 ? 0.85 : 0.12 })
    disc(c, x + pad, y - 44, 88, [gold(c), pal(c).primary, mint(c)][i % 3]!, n2(i), 30)
    sub(c, p.heading, x + pad, y + 64, cw - 2 * pad, hh, { size: 30 })
    body(c, [para(p.detail)], x + pad, y + 64 + hh + 14, cw - 2 * pad, h - (64 + hh + 14) - pad + 10, { size: 23, color: quiet(c) })
  })
}

/** The plan as stepping stones that climb to the right: a disc per step, each bigger and higher than the last (the last marigold), a dotted trail hopping between them; the names and notes in a row underneath. */
function processAbm(c: Ctx, s: C<'process'>) {
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.8) + 30
  const n = s.steps.length
  const gx = 40
  const cw = (inner(c) - gx * (n - 1)) / n
  const lh = Math.min(100, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 10, 28))) + 8)
  const dh = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 10, 22))) + 10
  const textH = lh + 10 + dh
  const textTop = Math.max(c.bottom - textH, y0 + 230)
  const D0 = 100, grow = Math.min(26, (Math.min(cw, 240) - D0) / Math.max(1, n - 1))
  const rise = Math.min(46, (textTop - 30 - y0 - (D0 + grow * (n - 1))) / Math.max(1, n - 1))
  const pts: [number, number][] = []
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gx)
    const D = Math.round(D0 + grow * i)
    const cy = Math.round(textTop - 30 - D / 2 - rise * i)
    const last = i === n - 1
    pts.push([x + D / 2 + 10, cy])
    shape(c, tint(c, last ? gold(c) : pal(c).primary, 0.25), x + 10 - 12, cy - D / 2 - 12, D + 24, D + 24, { shape: 'ellipse', decorative: true })
    disc(c, x + 10, cy - D / 2, D, last ? gold(c) : i % 2 ? mint(c) : pal(c).primary, n2(i), Math.round(D * 0.34))
    sub(c, st.label, x, textTop, cw - 10, lh, { size: 28, ...(last ? { color: plum(c) } : {}) })
    body(c, [para(st.detail)], x, textTop + lh + 10, cw - 10, c.bottom - (textTop + lh + 10), { size: 22, color: quiet(c), min: 15 })
  })
  for (let i = 0; i < pts.length - 1; i++) {
    const D = D0 + grow * i
    trail(c, pts[i]![0] + D / 2 + 26, pts[i]![1] - 10, pts[i + 1]![0] - (D + grow) / 2 - 26, pts[i + 1]![1] - 10, { amp: 10, step: 22, r: 4 })
  }
}

export const SET: R5Set = {
  variants: {
    agenda: { 'abm-chat': { draw: agendaAbm, fits: wide } },
    'split-image-text': { 'abm-portrait': { draw: splitAbm, fits: wide } },
    timeline: { 'abm-path': { draw: timelineAbm, fits: wide } },
    chart: { 'abm-chart': { draw: chartAbm, fits: wide } },
    table: { 'abm-table': { draw: tableAbm, fits: wide } },
    'case-study': { 'abm-project': { draw: caseAbm, fits: wide } },
    metrics: { 'abm-badges': { draw: metricsAbm, fits: wide } },
    'big-number': { 'abm-highlight': { draw: bigNumberAbm, own: true, fits: wide } },
    quote: { 'abm-said': { draw: quoteAbm, own: true, fits: wide } },
    pillars: { 'abm-interests': { draw: pillarsAbm, fits: wide } },
    process: { 'abm-steps': { draw: processAbm, fits: wide } },
  },
  covers: { 'abm-cover': { draw: coverAbm, fits: wide } },
}
