import { deepen, initialsOf, inner, isDarkBg, isPie, keepGround, labelled, mix, n2, nativeChart, nativeTable, oneLine, onBg, pal, para, parts, reading, rng, shape, slidePicture, solid, speaker, splitPicture, text, textNeed, wide, type C, type Ctx, type Cover, type Para, type R5Set } from './kit'

/**
 * Round 15, Case Studies (2026-12-18): RESUME DECK (dark)  rsm-*  a visual résumé for an interview, on charcoal.
 *  · the signature: YELLOW HIGHLIGHTER STROKES (slanted marker bands) under every heading and behind the figures that matter, SEGMENTED METERS (ten small bars) that
 *    show levels and join the steps, a MONOGRAM tile of the person's initials, and an abstract résumé sheet (lines of text drawn as bars) on the covers.
 *  · a clean geometric sans, white words, one marker yellow and a cool blue; the career runs down a dashed rail, references sit on monogram cards.
 * Every word and figure comes from the slide's own content; decorations carry no words. All need a wide (16:9) canvas; elsewhere the slide type's default is used.
 */
const ink = (c: Ctx) => pal(c).textPrimary
/** the highlighter yellow: decoration, a fill that holds text, and words deepened until they read */
const hi = (c: Ctx) => pal(c).primary
const hiFill = (c: Ctx) => solid(pal(c).primary)
const hiInk = (c: Ctx, on = c.bodyBg, need = 4.5) => deepen(pal(c).primary, need, on)
const blue = (c: Ctx) => pal(c).accent
const blueInk = (c: Ctx, on = c.bodyBg) => deepen(pal(c).accent, 4.5, on)
const panel = (c: Ctx) => mix(c.bodyBg, ink(c), isDarkBg(c) ? 0.07 : 0.045)
const quiet = (c: Ctx) => deepen(mix(ink(c), c.bodyBg, 0.32), 4.6, panel(c), ink(c))
const rule = (c: Ctx) => mix(c.bodyBg, ink(c), 0.16)

// ─────────────────────────── the signature ───────────────────────────

/** a highlighter band: a slightly slanted, rough-ended marker stroke (holds text when `holds`, else a locked decoration) */
const MARK: [number, number][] = [[0.012, 0.16], [0.4, 0.06], [0.985, 0], [1, 0.8], [0.6, 0.94], [0.02, 1], [0, 0.55]]
function marker(c: Ctx, x: number, y: number, w: number, h: number, o: { holds?: boolean; color?: string; opacity?: number } = {}) {
  shape(c, o.holds ? solid(o.color ?? hi(c)) : (o.color ?? hi(c)), x, y, w, h, { shape: 'polygon', points: MARK, opacity: o.opacity ?? 1, ...(o.holds ? { animate: 'card' as const } : { decorative: true, animate: 'accent' as const }) })
}
/** a segmented meter: ten small bars, `of` of them lit in yellow (rounded to whole bars) */
function meter(c: Ctx, x: number, y: number, w: number, frac: number, o: { h?: number; segs?: number } = {}) {
  const n = o.segs ?? 10, gap = 6, h = o.h ?? 14
  const sw = (w - gap * (n - 1)) / n
  const lit = Math.max(0, Math.min(n, Math.round(frac * n)))
  for (let i = 0; i < n; i++) shape(c, i < lit ? hi(c) : rule(c), Math.round(x + i * (sw + gap)), y, Math.round(sw), h, { radius: 3, decorative: true })
}
/** a monogram tile: the initials on a yellow rounded square */
function mono(c: Ctx, x: number, y: number, d: number, label: string, fill?: string) {
  const f = solid(fill ?? hi(c))
  shape(c, f, x, y, d, d, { radius: Math.round(d * 0.18), animate: 'card' })
  text(c, 'caption', [para(label)], x, y, d, d, Math.max(16, Math.round(d * 0.36)), { color: onBg(c, f), weight: 800, align: 'center', valign: 'middle', min: 14, animate: false, uppercase: false, tracking: 0 })
}
/** The abstract résumé sheet: a panel with lines of text drawn as bars, two of them under marker strokes, and three meters at the foot. No words. */
function resumeSheet(c: Ctx, x: number, y: number, w: number, h: number, seed: string) {
  shape(c, panel(c), x, y, w, h, { radius: 18, decorative: true })
  const r = rng(seed)
  const pad = 46
  shape(c, mix(panel(c), ink(c), 0.22), x + pad, y + pad, 90, 90, { radius: 16, decorative: true })
  shape(c, mix(panel(c), ink(c), 0.3), x + pad + 120, y + pad + 16, (w - 2 * pad - 120) * 0.7, 18, { radius: 9, decorative: true })
  shape(c, mix(panel(c), ink(c), 0.18), x + pad + 120, y + pad + 54, (w - 2 * pad - 120) * 0.5, 14, { radius: 7, decorative: true })
  let yy = y + pad + 140
  const bottomRoom = 3 * 44 + 30
  let k = 0
  while (yy < y + h - pad - bottomRoom) {
    const lw = (w - 2 * pad) * (0.55 + r() * 0.45)
    if (k === 1 || k === 5) marker(c, x + pad - 8, yy - 8, lw * 0.6 + 16, 28, { opacity: 0.85 })
    shape(c, mix(panel(c), ink(c), k === 1 || k === 5 ? 0.55 : 0.2), x + pad, yy, lw, 12, { radius: 6, decorative: true })
    yy += k % 4 === 3 ? 58 : 34
    k++
  }
  for (let i = 0; i < 3; i++) {
    const my = y + h - pad - (3 - i) * 44 + 14
    shape(c, mix(panel(c), ink(c), 0.2), x + pad, my, 110, 12, { radius: 6, decorative: true })
    meter(c, x + pad + 140, my - 1, w - 2 * pad - 140, [0.9, 0.7, 0.8][i]!, { h: 14 })
  }
}

const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, o.size ?? 18, { color: o.color ?? quiet(c), uppercase: true, tracking: 3, weight: 700, min: 14, animate: false, align: o.align ?? 'left', valign: o.valign ?? 'top' })
/** rough width of a line of this sans */
const widthOf = (t: string, size: number) => t.length * size * 0.56
/** The heading of a content slide: the title in white, a yellow marker stroke drawn under its words. Returns the y under it. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; kicker?: string | undefined; maxH?: number } = {}): number {
  let top = y
  if (o.kicker) { caps(c, o.kicker, x, top, w, 30, { color: blueInk(c), valign: 'middle' }); top += 42 }
  const size = o.size ?? 54
  const ps = [para(title)]
  const need = textNeed(c, 'title', ps, w, size)
  const h = Math.round(Math.min(o.maxH ?? size * 2.5, Math.max(size * 1.2, need * 1.05 + 4)))
  const lines = Math.max(1, Math.round(need / (size * 1.2)))
  marker(c, x - 10, top + h - 2, Math.round(Math.min(w * 0.6, Math.max(180, (lines > 1 ? w * 0.45 : widthOf(title, size) * 0.55)))), 16)
  text(c, 'title', ps, x, top, w, h, size, { weight: 700, tracking: -0.5, lineHeight: 1.1, min: 36, valign: 'top', color: ink(c), uppercase: false })
  return top + h + 16
}
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center' | 'right'; color?: string } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 26, { weight: 700, uppercase: false, tracking: 0, min: 18, animate: false, valign: o.valign ?? 'top', align: o.align ?? 'left', color: o.color ?? ink(c) })
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; byParagraph?: boolean; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 21, { min: o.min ?? 16, animate: o.byParagraph ? undefined : false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.byParagraph ? { byParagraph: true } : {}), ...(o.weight ? { weight: o.weight } : {}) })
const note = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { align?: 'left' | 'center'; color?: string } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, 20, { min: 15, animate: false, color: o.color ?? quiet(c), valign: 'top', align: o.align ?? 'left' })
const hair = (c: Ctx, x: number, y: number, w: number) => shape(c, rule(c), x, y, w, 2, { decorative: true })
/** a short yellow dash (a list's marker) */
const dash = (c: Ctx, x: number, cy: number, color?: string) => shape(c, color ?? hi(c), x, Math.round(cy - 4), 26, 8, { radius: 4, decorative: true })
/** points down a column, each after a dash; heights follow the words */
function dashList(c: Ctx, items: string[], x: number, y: number, w: number, room: number, o: { size?: number; gap?: number; lead?: boolean } = {}) {
  const size = o.size ?? 22, gap = o.gap ?? 20
  const needs = items.map((t) => textNeed(c, 'body', [para(t)], w - 50, size) + 6)
  const k = Math.min(1, (room - gap * (items.length - 1)) / Math.max(1, needs.reduce((a, b) => a + b, 0)))
  let yy = y
  items.forEach((t, i) => {
    const h = Math.max(30, Math.floor(needs[i]! * k))
    dash(c, x, yy + Math.round(size * 0.78), i === 0 || !o.lead ? hi(c) : blue(c))
    body(c, [para(t)], x + 50, yy, w - 50, h, { size, color: ink(c), weight: o.lead && i === 0 ? 700 : 400 })
    yy += h + gap
  })
}

// ═══════════════════════════ COVERS ═══════════════════════════

/** Title: the monogram of the name and the kicker beside it, the name very large with a marker stroke under it, the role in yellow, the rest as outlined tags; the abstract résumé sheet at the right. */
function coverTitle(c: Ctx, s: Cover) {
  const ps = parts(s.subtitle)
  const kicker = ps.length >= 3 && ps[0]!.length <= 40 ? ps[0]! : ''
  const rest = kicker ? ps.slice(1) : ps
  const role = rest[0] ?? ''
  const tags = rest.slice(1, 5)
  const sx = Math.round(c.W * 0.66)
  resumeSheet(c, sx, c.M - 20, c.W - c.M - sx, c.H - 2 * c.M + 40, s.title)
  const x = c.M, w = sx - x - 90
  mono(c, x, c.M, 120, initialsOf(s.title))
  if (kicker) caps(c, kicker, x + 150, c.M, w - 150, 120, { color: blueInk(c), valign: 'middle', size: 20 })
  const tps = [para(s.title)]
  const roleH = role ? Math.min(120, textNeed(c, 'subtitle', [para(role)], w, 34) + 10) : 0
  const tagsH = tags.length ? 130 : 0
  const room = c.bottom - (c.M + 170)
  const th = Math.round(Math.min(room - tagsH - (roleH ? roleH + 50 : 0), Math.max(140, textNeed(c, 'title', tps, w, 124) * 1.04 + 8)))
  let y = c.M + 170 + Math.round(Math.max(0, room - th - (roleH ? roleH + 50 : 0) - tagsH) * 0.45)
  const lines = Math.max(1, Math.round(textNeed(c, 'title', tps, w, 124) / 140))
  marker(c, x - 14, y + th - 16, Math.round(Math.min(w, lines > 1 ? w * 0.7 : widthOf(s.title, 124) * 0.9)), 32, { opacity: 0.9 })
  text(c, 'title', tps, x, y, w, th, 124, { weight: 700, tracking: -2, lineHeight: 1.02, valign: 'bottom', min: 56, color: ink(c), uppercase: false })
  y += th + 40
  if (role) { text(c, 'subtitle', [para(role)], x, y, w, roleH, 34, { min: 22, animate: false, color: hiInk(c), weight: 600 }); y += roleH + 30 }
  let tx = x, ty = y + 10
  for (const t of tags) {
    const tw = Math.min(w, Math.round(t.length * 12.5 + 56))
    if (tx + tw > x + w) { tx = x; ty += 62 }
    if (ty + 50 > c.bottom + 10) break
    shape(c, 'none', tx, ty, tw, 50, { radius: 25, stroke: mix(c.bodyBg, blue(c), 0.7), strokeWidth: 2, decorative: true })
    note(c, t, tx + 24, ty + 9, tw - 48, 40, { color: ink(c) })
    tx += tw + 14
  }
}

/** Section: the section's name very large with a long marker stroke under it, its line under that; a strip of segmented meters climbing at the right. */
function coverSection(c: Ctx, s: Cover) {
  const x = c.M, w = Math.round(inner(c) * 0.66)
  const ps = [para(s.title)]
  const th = Math.round(Math.min(360, Math.max(120, textNeed(c, 'title', ps, w, 100) * 1.04 + 6)))
  const sh = s.subtitle ? Math.min(150, textNeed(c, 'subtitle', [para(s.subtitle)], w, 28) + 12) : 0
  const ty = Math.round((c.H - th - (sh ? sh + 40 : 0)) / 2)
  marker(c, x - 14, ty + th - 14, Math.round(w * 0.6), 30, { opacity: 0.9 })
  text(c, 'title', ps, x, ty, w, th, 100, { weight: 700, tracking: -1.5, lineHeight: 1.04, valign: 'bottom', min: 48, color: ink(c), uppercase: false })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], x, ty + th + 40, w, sh, 28, { min: 20, animate: false, color: quiet(c), weight: 400 })
  const mx = c.M + Math.round(inner(c) * 0.74), mw = c.W - c.M - mx
  for (let i = 0; i < 6; i++) meter(c, mx, Math.round(c.H * 0.25 + i * 90), mw, (i + 4) / 10, { h: 22 })
}

/** Closing: the closing words very large over a marker stroke, the contact lines as rows (a yellow label, the value in white); the abstract résumé sheet at the right. */
function coverClosing(c: Ctx, s: Cover) {
  const sx = Math.round(c.W * 0.66)
  resumeSheet(c, sx, c.M - 20, c.W - c.M - sx, c.H - 2 * c.M + 40, s.title + 'end')
  const x = c.M, w = sx - x - 90
  const ps = parts(s.subtitle).slice(0, 4)
  const rowH = 76
  const fh = ps.length * rowH
  const room = c.bottom - (fh ? fh + 70 : 0) - c.M
  const tps = [para(s.title)]
  const th = Math.round(Math.min(room, Math.max(130, textNeed(c, 'title', tps, w, 120) * 1.04 + 8)))
  const ty = c.M + Math.round((room - th) * 0.5)
  marker(c, x - 14, ty + th - 16, Math.round(Math.min(w * 0.8, Math.max(240, widthOf(s.title, 120) * 0.9))), 32, { opacity: 0.9 })
  text(c, 'title', tps, x, ty, w, th, 120, { weight: 700, tracking: -2, lineHeight: 1.02, valign: 'bottom', min: 52, color: ink(c), uppercase: false })
  if (!ps.length) return
  const y0 = c.bottom - fh
  ps.forEach((p, i) => {
    const y = y0 + i * rowH
    hair(c, x, y, w)
    const m = labelled(p)
    if (m) {
      caps(c, m.label, x, y + 4, 210, rowH - 4, { color: hiInk(c), valign: 'middle', size: 16 })
      body(c, [para(m.value)], x + 230, y + 4, w - 230, rowH - 4, { size: 22, color: ink(c), valign: 'middle', min: 15 })
    } else body(c, [para(p)], x, y + 4, w, rowH - 4, { size: 22, color: ink(c), valign: 'middle', min: 15 })
  })
}

function coverRsm(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The career at a glance: four columns between thin rules, each figure large (the first on a yellow marker band, dark ink on it), its name in blue capitals and its note. */
function metricsRsm(c: Ctx, s: C<'metrics'>) {
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.8) + 60
  const n = s.metrics.length
  const cw = inner(c) / n
  const pad = 36
  const lh = Math.min(90, Math.max(...s.metrics.map((m) => textNeed(c, 'caption', [para(m.label)], cw - 2 * pad, 20))) + 8)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(220, Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'body', [para(m.detail)], cw - 2 * pad, 21) : 0))) + 8) : 0
  const block = 170 + 30 + lh + (dh ? 14 + dh : 0)
  const top = y0 + Math.round(Math.max(0, (c.bottom - y0 - block) * 0.4))
  s.metrics.forEach((m, i) => {
    const x = c.M + i * cw
    if (i) shape(c, rule(c), x, top, 2, Math.min(c.bottom - top, block), { decorative: true })
    const vw = cw - 2 * pad
    const size = oneLine(m.value, vw - 30, 96)
    if (i === 0) {
      marker(c, x + pad - 12, top + 18, Math.min(vw + 12, Math.round(widthOf(m.value, size) * 1.05 + 50)), 140, { holds: true })
      text(c, 'metric', [para(m.value)], x + pad + 6, top + 18, vw - 20, 140, size, { weight: 700, tracking: -1.5, valign: 'middle', min: 32, color: onBg(c, hiFill(c)) })
    } else {
      text(c, 'metric', [para(m.value)], x + pad, top + 18, vw, 140, size, { weight: 700, tracking: -1.5, valign: 'middle', min: 32, color: ink(c) })
      shape(c, hi(c), x + pad, top + 166, 60, 6, { radius: 3, decorative: true })
    }
    caps(c, m.label, x + pad, top + 200, vw, lh, { color: blueInk(c), size: 20 })
    if (m.detail) body(c, [para(m.detail)], x + pad, top + 200 + lh + 14, vw, Math.max(40, c.bottom - (top + 200 + lh + 14)), { size: 21, min: 15 })
  })
}

/** The picture at the left with a yellow outline frame offset behind it; the heading and the points at the right after yellow dashes, the first point in bold as the lead. */
function splitRsm(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(c.W * 0.38), px = c.M, py = c.M + 10, ph = c.H - 2 * c.M - 30
  shape(c, 'none', px + 28, py + 28, pw, ph, { radius: 12, stroke: hi(c), strokeWidth: 4, decorative: true })
  splitPicture(c, s, px, py, pw, ph, { radius: 12 })
  const x = px + pw + 120, w = c.W - c.M - x
  const y0 = head(c, s.title, x, c.M + 20, w) + 50
  dashList(c, s.bullets, x, y0, w, c.bottom - y0, { size: 25, gap: 30, lead: true })
}

/** The career down a dashed rail: the dates at the left, a dot on the rail per step (the latest a yellow ring), the role in bold and its note at the right. A label written "2023 · Product manager" splits into the date and the role. */
function timelineRsm(c: Ctx, s: C<'timeline'>) {
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.8) + 40
  const n = s.steps.length
  const lw = 300, rx = c.M + lw + 40, tx = rx + 70, tw = c.W - c.M - tx
  const split = s.steps.map((st) => { const m = st.label.split(/\s+[·|–]\s+/); return m.length > 1 ? { date: m[0]!, role: m.slice(1).join(' · ') } : { date: st.label, role: '' } })
  const needs = s.steps.map((st, i) => (split[i]!.role ? textNeed(c, 'heading', [para(split[i]!.role)], tw, 30) + 6 : 0) + textNeed(c, 'body', [para(st.detail)], tw, 24) + 30)
  const gap = 22
  const k = Math.min(1, (c.bottom - y0 - gap * (n - 1)) / needs.reduce((a, b) => a + b, 0))
  const rows = needs.map((h) => Math.max(70, Math.floor(h * k)))
  const total = rows.reduce((a, b) => a + b, 0) + gap * (n - 1)
  let y = y0 + Math.round(Math.max(0, c.bottom - y0 - total) * 0.35)
  for (let yy = y; yy < y + total; yy += 26) shape(c, rule(c), rx - 2, yy, 4, 14, { radius: 2, decorative: true })
  s.steps.forEach((st, i) => {
    const h = rows[i]!
    const last = i === n - 1
    if (last) { shape(c, hi(c), rx - 20, y + 4, 40, 40, { shape: 'ellipse', decorative: true }); shape(c, c.bodyBg, rx - 9, y + 15, 18, 18, { shape: 'ellipse', decorative: true }) }
    else shape(c, blue(c), rx - 11, y + 13, 22, 22, { shape: 'ellipse', decorative: true })
    sub(c, split[i]!.date, c.M, y, lw, 50, { size: 30, align: 'right', color: last ? hiInk(c) : ink(c) })
    let ty = y
    if (split[i]!.role) {
      const rh = Math.min(h - 30, textNeed(c, 'heading', [para(split[i]!.role)], tw, 30) + 6)
      sub(c, split[i]!.role, tx, ty, tw, rh, { size: 30 })
      ty += rh + 4
    }
    body(c, [para(st.detail)], tx, ty, tw, Math.max(30, y + h - ty), { size: 24, min: 15 })
    y += h + gap
  })
}

/** The skills chart at the left (one series: yellow for the top value, blue-grey for the rest); at the right each item as a segmented meter lit to its share of the top value, and the takeaway. */
function chartRsm(c: Ctx, s: C<'chart'>) {
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.86) + 40
  const cw = Math.round(inner(c) * 0.56)
  const v = s.series[0]?.values ?? []
  const soft = mix(c.bodyBg, blue(c), 0.6)
  let colors: string[]
  if (isPie(s)) { const big = v.indexOf(Math.max(...v)); colors = s.labels.map((_, i) => (i === big ? hi(c) : mix(c.bodyBg, blue(c), [0.85, 0.6, 0.42, 0.3, 0.72, 0.5][i % 6]!))) }
  else if (s.chartType === 'bar' && s.series.length === 1) colors = [soft, hi(c)]
  else colors = s.series.map((_, i) => (i === 0 ? hi(c) : mix(c.bodyBg, blue(c), [0.85, 0.55, 0.35][(i - 1) % 3]!)))
  nativeChart(c, s, c.M, y0, cw, c.bottom - y0, colors, { highlightMax: true, horizontal: !isPie(s) && Math.max(...s.labels.map((l) => l.length)) > 7 && s.labels.length <= 8 })
  const px = c.M + cw + 80, pw = c.W - c.M - px
  const max = Math.max(...v.map((x) => Math.abs(x)), 1)
  const items = s.labels.map((l, i) => ({ l, x: v[i] ?? 0 })).sort((a, b) => b.x - a.x).slice(0, 4)
  const takeH = Math.min(240, textNeed(c, 'body', [para(s.takeaway)], pw, 22) + 12)
  const rowH = Math.min(96, (c.bottom - y0 - takeH - 40) / Math.max(1, items.length))
  items.forEach((it, i) => {
    const y = y0 + i * rowH
    sub(c, it.l, px, y, pw - 160, 40, { size: 22, valign: 'middle' })
    text(c, 'caption', [para(reading(s, it.x))], px + pw - 160, y, 160, 40, 20, { align: 'right', valign: 'middle', weight: 700, min: 14, animate: false, color: hiInk(c) })
    meter(c, px, y + 48, pw, Math.abs(it.x) / max)
  })
  hair(c, px, c.bottom - takeH - 20, pw)
  body(c, [para(s.takeaway)], px, c.bottom - takeH, pw, takeH, { size: 22, color: ink(c), min: 16 })
}

/** The selected work as a table: a soft header band with yellow column names, quiet rows. */
function tableRsm(c: Ctx, s: C<'table'>) {
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.86) + 50
  const hf = mix(c.bodyBg, ink(c), 0.1)
  nativeTable(c, s, c.M, y0, inner(c), c.bottom - y0, { headerFill: hf, headerColor: hiInk(c, hf), altRowFill: mix(c.bodyBg, ink(c), 0.04), textColor: ink(c), borderColor: rule(c), lift: 0.2 })
}

/** One project in three columns divided by dashed rules: the challenge as the lead, the steps with yellow numbers, the results after yellow dashes; the headline figure on a marker band at the top right with its label. */
function caseRsm(c: Ctx, s: C<'case-study'>) {
  const hw = 470
  const y0 = head(c, s.title, c.M, c.M, inner(c) - hw - 40, { kicker: s.client }) + 50
  const hx = c.W - c.M - hw
  const size = oneLine(s.headline.value, hw - 80, 90)
  marker(c, hx, c.M, hw, 130, { holds: true })
  text(c, 'metric', [para(s.headline.value)], hx + 30, c.M, hw - 60, 130, size, { weight: 700, tracking: -1, valign: 'middle', align: 'center', min: 28, color: onBg(c, hiFill(c)) })
  note(c, s.headline.label, hx, c.M + 146, hw, 70, { align: 'center', color: ink(c) })
  const top = Math.max(y0, c.M + 240)
  const gx = 60
  const cw = (inner(c) - 2 * gx) / 3
  for (const k of [1, 2]) for (let yy = top; yy < c.bottom; yy += 24) shape(c, rule(c), c.M + k * cw + (k - 0.5) * gx - 1, yy, 3, 12, { decorative: true })
  body(c, [para(s.challenge)], c.M, top, cw, c.bottom - top, { size: 30, color: ink(c), weight: 600, min: 16 })
  const col = (items: string[], x: number, numbered: boolean) => {
    const needs = items.map((t) => textNeed(c, 'body', [para(t)], cw - 60, 24) + 6)
    const gap = 30
    const k = Math.min(1, (c.bottom - top - gap * (items.length - 1)) / needs.reduce((a, b) => a + b, 0))
    let yy = top
    items.forEach((t, i) => {
      const h = Math.max(30, Math.floor(needs[i]! * k))
      if (numbered) text(c, 'caption', [para(n2(i))], x, yy, 50, 36, 20, { weight: 800, color: hiInk(c), min: 14, animate: false, uppercase: false, tracking: 0 })
      else dash(c, x, yy + 16)
      body(c, [para(t)], x + 60, yy, cw - 60, h, { size: 24, color: numbered ? quiet(c) : ink(c), min: 15 })
      yy += h + gap
    })
  }
  col(s.approach, c.M + cw + gx, true)
  col(s.results, c.M + 2 * (cw + gx), false)
}

/** What the role needs against what I bring: the left points on quiet outlined rows, the right ones on soft panels led by a yellow tick tile, a yellow arrow joining each pair; the right heading on a marker band. */
function comparisonRsm(c: Ctx, s: C<'comparison'>) {
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.86) + 40
  const mid = 120
  const cw = (inner(c) - mid) / 2
  const lx = c.M, rx = c.M + cw + mid
  caps(c, s.left.heading, lx, y0, cw, 56, { valign: 'middle', size: 20 })
  const hw = Math.min(cw, Math.round(s.right.heading.length * 14 + 80))
  marker(c, rx - 10, y0, hw, 56, { holds: true })
  caps(c, s.right.heading, rx + 14, y0, hw - 40, 56, { valign: 'middle', size: 20, color: onBg(c, hiFill(c)) })
  const top = y0 + 86
  const n = Math.max(s.left.bullets.length, s.right.bullets.length)
  const gap = 18
  const rh = Math.min(140, (c.bottom - top - gap * (n - 1)) / n)
  for (let i = 0; i < n; i++) {
    const y = top + i * (rh + gap)
    const l = s.left.bullets[i], r = s.right.bullets[i]
    if (l) {
      shape(c, 'none', lx, y, cw, rh, { radius: 12, stroke: rule(c), strokeWidth: 2, decorative: true })
      body(c, [para(l)], lx + 28, y + 8, cw - 56, rh - 16, { size: 22, valign: 'middle', min: 15 })
    }
    if (r) {
      shape(c, panel(c), rx, y, cw, rh, { radius: 12, animate: 'card' })
      shape(c, hi(c), rx + 24, y + rh / 2 - 15, 30, 30, { radius: 7, decorative: true })
      const tk = onBg(c, hiFill(c))
      shape(c, tk, rx + 30, y + rh / 2 + 1, 10, 4, { rotation: 45, radius: 2, decorative: true })
      shape(c, tk, rx + 34, y + rh / 2 - 2, 16, 4, { rotation: -50, radius: 2, decorative: true })
      body(c, [para(r)], rx + 74, y + 8, cw - 100, rh - 16, { size: 22, valign: 'middle', color: ink(c), min: 15 })
    }
    if (l && r) {
      shape(c, hi(c), lx + cw + 18, y + rh / 2 - 2, mid - 56, 4, { decorative: true })
      shape(c, hi(c), rx - 36, y + rh / 2 - 12, 20, 24, { shape: 'polygon', points: [[0, 0], [1, 0.5], [0, 1]], decorative: true })
    }
  }
}

/** One figure very large on a yellow marker band (dark ink on it), what it is under it, the context after yellow dashes; the picture at the right with an offset yellow frame. */
function bigNumberRsm(c: Ctx, s: C<'big-number'>) {
  const pw = c.photo ? Math.round(c.W * 0.3) : 0
  const x = c.M, w = c.W - c.M - x - (pw ? pw + 110 : 0)
  if (pw) {
    const px = c.W - c.M - pw - 28, py = c.M, ph = c.H - 2 * c.M - 28
    shape(c, 'none', px + 28, py + 28, pw, ph, { radius: 12, stroke: hi(c), strokeWidth: 4, decorative: true })
    slidePicture(c, px, py, pw, ph, { radius: 12 })
  }
  const y0 = s.title ? head(c, s.title, x, c.M, w, { size: 50 }) + 40 : c.M + 20
  const n = s.context.length
  const rowH = 70
  const labelH = Math.min(110, textNeed(c, 'body', [para(s.label)], w, 26) + 12)
  const vh = Math.max(170, Math.min(240, c.bottom - y0 - labelH - 40 - (n ? n * rowH + 30 : 0)))
  const size = oneLine(s.value, w - 120, 170)
  const vw = Math.min(w, Math.round(widthOf(s.value, size) * 1.1 + 120))
  marker(c, x - 10, y0, vw, vh, { holds: true })
  text(c, 'metric', [para(s.value)], x + 40, y0, vw - 80, vh, size, { weight: 700, tracking: -3, valign: 'middle', min: 48, color: onBg(c, hiFill(c)), lineHeight: 1 })
  body(c, [para(s.label)], x, y0 + vh + 24, w, labelH, { size: 26, color: ink(c), weight: 600, min: 18 })
  if (!n) return
  dashList(c, s.context, x, c.bottom - n * rowH, w, n * rowH, { size: 21, gap: 14 })
}

/** The way I work as steps: a yellow number tile per step joined by segmented bars, the name in bold and its note under each tile; the last tile blue. */
function processRsm(c: Ctx, s: C<'process'>) {
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.86) + 50
  const n = s.steps.length
  const gx = 40
  const cw = (inner(c) - gx * (n - 1)) / n
  const T = 120
  const lh = Math.min(110, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 10, 32))) + 8)
  const dh = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 10, 25))) + 10
  const block = T + 40 + lh + 12 + dh
  const top = y0 + Math.round(Math.max(0, (c.bottom - y0 - block) * 0.4))
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gx)
    const last = i === n - 1
    mono(c, x, top, T, n2(i), last ? blue(c) : hi(c))
    if (!last) meter(c, x + T + 20, top + T / 2 - 7, cw + gx - T - 40, 1, { segs: 6, h: 14 })
    sub(c, st.label, x, top + T + 40, cw - 10, lh, { size: 32 })
    body(c, [para(st.detail)], x, top + T + 40 + lh + 12, cw - 10, Math.max(40, c.bottom - (top + T + 40 + lh + 12)), { size: 25, min: 15 })
  })
}

/** The references as cards: a monogram tile with the person's initials (the first yellow, the rest blue), the name in bold, the role in yellow, how they know me under it. */
function teamRsm(c: Ctx, s: C<'team'>) {
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.86) + 50
  const n = s.people.length
  const cols = n <= 3 ? n : n === 4 ? 2 : 3
  const rows = Math.ceil(n / cols)
  const gx = 30, gy = 30
  const cw = (inner(c) - gx * (cols - 1)) / cols
  const ch = Math.min(rows === 1 ? 460 : 340, (c.bottom - y0 - gy * (rows - 1)) / rows)
  const pad = 36
  const T = rows === 1 ? 110 : 80
  const top = y0 + Math.round(Math.max(0, c.bottom - y0 - rows * ch - gy * (rows - 1)) * 0.35)
  s.people.forEach((p, i) => {
    const col = i % cols, row = Math.floor(i / cols)
    const x = c.M + col * (cw + gx), y = top + row * (ch + gy)
    shape(c, panel(c), x, y, cw, ch, { radius: 16, animate: 'card' })
    mono(c, x + pad, y + pad, T, initialsOf(p.name), i === 0 ? hi(c) : blue(c))
    const tx = x + pad + T + 26, tw = cw - (pad + T + 26) - pad
    sub(c, p.name, tx, y + pad, tw, Math.round(T * 0.55), { size: 26, valign: 'bottom' })
    caps(c, p.role, tx, y + pad + Math.round(T * 0.55) + 6, tw, Math.round(T * 0.6), { color: hiInk(c, panel(c)), size: 16 })
    if (p.bio) body(c, [para(p.bio)], x + pad, y + pad + T + 26, cw - 2 * pad, ch - (pad + T + 26) - pad + 10, { size: 23, min: 15 })
  })
}

/** The words large in white under two yellow marker dabs (the quote marks, drawn), the speaker's name over a marker stroke and their role in capitals; the picture at the left fading into the charcoal. */
function quoteRsm(c: Ctx, s: C<'quote'>) {
  keepGround(c)
  const pw = c.photo ? Math.round(c.W * 0.36) : 0
  const g = c.bodyBg.slice(0, 7)
  if (pw) slidePicture(c, 0, 0, pw, c.H, { overlay: { from: `${g}10`, to: `${g}FF`, angle: 90, opacity: 1 } })
  const x = pw ? pw + 90 : c.M + inner(c) * 0.08, w = c.W - c.M - x - (pw ? 0 : inner(c) * 0.08)
  marker(c, x, c.M + 20, 46, 70)
  marker(c, x + 60, c.M + 20, 46, 70)
  const ah = s.attribution ? 130 : 0
  text(c, 'title', [para(s.quote)], x, c.M + 130, w, c.bottom - c.M - 130 - ah - 30, 54, { weight: 600, lineHeight: 1.18, valign: 'middle', min: 28, color: ink(c), uppercase: false, tracking: -0.5 })
  if (!s.attribution) return
  const sp = speaker(s.attribution)
  const y = c.bottom - ah
  marker(c, x - 8, y + 32, Math.round(Math.min(w * 0.6, Math.max(160, widthOf(sp.name, 30) * 0.9))), 18)
  sub(c, sp.name, x, y, w, 50, { size: 30 })
  if (sp.rest) caps(c, sp.rest, x, y + 66, w, 50, { size: 16 })
}

export const SET: R5Set = {
  variants: {
    metrics: { 'rsm-glance': { draw: metricsRsm, fits: wide } },
    'split-image-text': { 'rsm-profile': { draw: splitRsm, fits: wide } },
    timeline: { 'rsm-career': { draw: timelineRsm, fits: wide } },
    chart: { 'rsm-skills': { draw: chartRsm, fits: wide } },
    table: { 'rsm-work': { draw: tableRsm, fits: wide } },
    'case-study': { 'rsm-spotlight': { draw: caseRsm, fits: wide } },
    comparison: { 'rsm-fit': { draw: comparisonRsm, fits: wide } },
    'big-number': { 'rsm-impact': { draw: bigNumberRsm, own: true, fits: wide } },
    process: { 'rsm-method': { draw: processRsm, fits: wide } },
    team: { 'rsm-references': { draw: teamRsm, fits: wide } },
    quote: { 'rsm-endorse': { draw: quoteRsm, own: true, fits: wide } },
  },
  covers: { 'rsm-cover': { draw: coverRsm, fits: wide } },
}
