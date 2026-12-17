import { deepen, oneLine, initialsOf, inner, isDarkBg, isPie, keyFigure, labelled, markCell, mix, n2, nativeChart, nativeTable, onBg, pal, para, parts, reading, shape, slidePicture, solid, splitPicture, text, textNeed, wide, type C, type Ctx, type Cover, type Para, type R5Set } from './kit'

/**
 * Round 15, Business & Strategy (FREE DOWNLOAD, 2026-12-18): BUSINESS PLAN (light)  bpl-*  a business plan told like a well-kept plan binder.
 *  · the signature: the binder's INDEX TABS down the right edge of every slide (five stepped indigo tabs, the section's own tab in tangerine and pulled out further), and
 *    FOLDER CARDS: every card carries a tab on its top edge, the tab holding the item's number; the tabs step across the cards like the dividers of a real binder.
 *  · the market as nested sheets, the plans as tabbed folders, the milestones as flags on one rail, the ask on a tangerine tab; indigo ink on clean white, a friendly geometric sans.
 * Every word and figure comes from the slide's own content; decorations carry no words. All need a wide (16:9) canvas; elsewhere the slide type's default is used.
 */
const ink = (c: Ctx) => pal(c).textPrimary
/** the indigo of the plan: the design's primary when it reads as text, else pushed until it does */
const ind = (c: Ctx) => deepen(pal(c).primary, 4.5, c.bodyBg)
/** the tangerine of the active tab (decoration) and as a fill that holds text */
const tang = (c: Ctx) => pal(c).accent
const tangFill = (c: Ctx) => solid(pal(c).accent)
/** tangerine words: deepened until they read on `on` */
const tangInk = (c: Ctx, on = c.bodyBg, need = 4.5) => deepen(pal(c).accent, need, on)
/** the paper of the cards: a whisper of indigo on the ground */
const paper = (c: Ctx) => mix(c.bodyBg, pal(c).primary, isDarkBg(c) ? 0.14 : 0.055)
/** supporting words that read on the ground and on the paper */
const quiet = (c: Ctx) => deepen(mix(ink(c), c.bodyBg, 0.3), 4.6, paper(c), ink(c))
/** the tab ramp: pale indigo (t = 0) to deep indigo (t = 1) */
const ramp = (c: Ctx, t: number) => mix(c.bodyBg, pal(c).primary, 0.2 + 0.65 * Math.max(0, Math.min(1, t)))
const rule = (c: Ctx) => mix(c.bodyBg, pal(c).primary, 0.2)

// ─────────────────────────── the signature ───────────────────────────

/** the section a slide type belongs to: which index tab is pulled out */
const SECTION: Record<string, number> = { agenda: 0, 'title-body': 0, pillars: 1, 'split-image-text': 1, funnel: 2, pricing: 2, process: 3, metrics: 3, team: 3, chart: 4, table: 4, 'big-number': 4, timeline: 4 }
/** The binder's index tabs down the right edge: five stepped indigo tabs, the active one tangerine and pulled out further. Locked decoration, no words. */
function binder(c: Ctx, layout: string) {
  const active = SECTION[layout] ?? 0
  const n = 5, th = 118, gap = 14
  const y0 = Math.round((c.H - (n * th + (n - 1) * gap)) / 2)
  for (let i = 0; i < n; i++) {
    const on = i === active
    const w = on ? 56 : 30
    shape(c, on ? tang(c) : ramp(c, i / (n - 1)), c.W - w, y0 + i * (th + gap), w + 24, th, { radius: 12, decorative: true, ...(on ? { animate: 'accent' as const } : {}) })
  }
}
/** the right edge content may reach on a slide with the binder tabs */
const right = (c: Ctx) => c.W - c.M - 20

/** A folder card: the body, and a tab on its top edge at `tabX` (holding a short label, such as the item's number, when given). The tab is drawn first so the body covers its foot. */
function folder(c: Ctx, x: number, y: number, w: number, h: number, o: { fill?: string; tabFill?: string; tabX?: number; tabW?: number; label?: string; stroke?: string } = {}) {
  const tabW = o.tabW ?? 96, tabH = 46, tx = x + (o.tabX ?? 24)
  const tf = o.label ? solid(o.tabFill ?? pal(c).primary) : (o.tabFill ?? ramp(c, 0.5))
  shape(c, tf, tx, y - tabH, tabW, tabH + 20, { radius: 12, ...(o.label ? {} : { decorative: true }) })
  if (o.label) text(c, 'caption', [para(o.label)], tx, y - tabH, tabW, tabH, 20, { color: onBg(c, tf), weight: 800, align: 'center', valign: 'middle', min: 16, animate: false, uppercase: false, tracking: 0 })
  shape(c, o.fill ?? paper(c), x, y, w, h, { radius: 16, animate: 'card', ...(o.stroke ? { stroke: o.stroke, strokeWidth: 2 } : {}) })
}

/** small spaced capitals */
const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, o.size ?? 18, { color: o.color ?? quiet(c), uppercase: true, tracking: 2, weight: 800, min: 14, animate: false, align: o.align ?? 'left', valign: o.valign ?? 'top' })
/** The heading of a content slide: a short tangerine tab bar (and the kicker beside it, when given), then the title in bold indigo-black. Returns the y under it. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; kicker?: string | undefined; maxH?: number } = {}): number {
  shape(c, tang(c), x, y + 8, 72, 14, { radius: 7, decorative: true, animate: 'accent' })
  if (o.kicker) caps(c, o.kicker, x + 96, y, w - 96, 30, { color: tangInk(c), valign: 'middle' })
  const top = y + 44
  const size = o.size ?? 56
  const ps = [para(title)]
  const h = Math.round(Math.min(o.maxH ?? size * 2.5, Math.max(size * 1.2, textNeed(c, 'title', ps, w, size) * 1.05 + 4)))
  text(c, 'title', ps, x, top, w, h, size, { weight: 800, tracking: -0.5, lineHeight: 1.08, min: 36, valign: 'top', color: ink(c), uppercase: false })
  return top + h
}
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 26, { weight: 700, uppercase: false, tracking: 0, min: 18, animate: false, valign: o.valign ?? 'top', align: o.align ?? 'left', color: o.color ?? ink(c) })
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; byParagraph?: boolean; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 20, { min: o.min ?? 16, animate: o.byParagraph ? undefined : false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.byParagraph ? { byParagraph: true } : {}), ...(o.weight ? { weight: o.weight } : {}) })
const note = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { align?: 'left' | 'center'; color?: string } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, 18, { min: 15, animate: false, color: o.color ?? quiet(c), valign: 'top', align: o.align ?? 'left' })
/** a heading over a line of detail in one box: the room shared by what each needs */
function pair(c: Ctx, hd: string, detail: string | undefined, x: number, y: number, w: number, h: number, o: { hs?: number; ds?: number; color?: string; dColor?: string; align?: 'left' | 'center' } = {}) {
  const hs = o.hs ?? 26, ds = o.ds ?? 20, gap = 8
  const hn = textNeed(c, 'heading', [para(hd)], w, hs) + 6
  if (!detail) { sub(c, hd, x, y, w, h, { size: hs, align: o.align ?? 'left', ...(o.color ? { color: o.color } : {}) }); return }
  const dn = textNeed(c, 'body', [para(detail)], w, ds) + 6
  const k = Math.min(1, (h - gap) / (hn + dn))
  const hh = Math.max(30, Math.floor(hn * k))
  sub(c, hd, x, y, w, hh, { size: hs, align: o.align ?? 'left', ...(o.color ? { color: o.color } : {}) })
  body(c, [para(detail)], x, y + hh + gap, w, Math.max(30, h - hh - gap), { size: ds, align: o.align ?? 'left', ...(o.dColor ? { color: o.dColor } : {}) })
}
const hair = (c: Ctx, x: number, y: number, w: number, color?: string) => shape(c, color ?? rule(c), x, y, w, 2, { decorative: true })
/** a small tangerine square marker (a list's bullet) */
const tick = (c: Ctx, x: number, cy: number, color?: string) => shape(c, color ?? tang(c), x, Math.round(cy - 7), 14, 14, { radius: 4, decorative: true })

// ═══════════════════════════ COVERS ═══════════════════════════

/** the cover's big binder: the picture (or an indigo panel) in a rounded frame, five index tabs standing out of its right edge, the first in tangerine */
function binderFrame(c: Ctx, x: number, y: number, w: number, h: number, side: 'right' | 'left' = 'right') {
  const n = 5, th = Math.round((h - 80) / n) - 14
  for (let i = 0; i < n; i++) {
    const ty = y + 40 + i * (th + 14)
    const tw = i === 0 ? 70 : 46
    shape(c, i === 0 ? tang(c) : ramp(c, 0.25 + i / (n * 1.4)), side === 'right' ? x + w - 30 : x - tw, ty, tw + 30, th, { radius: 14, decorative: true })
  }
  if (!slidePicture(c, x, y, w, h, { radius: 28 })) {
    shape(c, solid(pal(c).primary), x, y, w, h, { radius: 28, decorative: true })
    // three sheets of the plan, fanned inside the panel (no words)
    for (let i = 0; i < 3; i++) shape(c, mix(solid(pal(c).primary), '#FFFFFF', 0.12 + i * 0.1), x + w * (0.16 + i * 0.08), y + h * (0.2 + i * 0.07), w * 0.56, h * 0.6, { radius: 18, decorative: true })
  }
}

/** Title: the kicker on a tangerine tab, the plan's name very large, its line, the organisation at the foot under a rule; the picture at the right in a binder frame with its index tabs. */
function coverTitle(c: Ctx, s: Cover) {
  const ps = parts(s.subtitle)
  const kicker = ps.length >= 2 && ps[0]!.length <= 40 ? ps[0]! : ''
  const rest = kicker ? ps.slice(1) : ps
  const line = rest[0] ?? ''
  const foot = rest.slice(1)
  const fx = Math.round(c.W * 0.53), fw = c.W - fx - 96
  binderFrame(c, fx, c.M - 20, fw, c.H - 2 * c.M + 40)
  const x = c.M, w = fx - c.M - 80
  let y = c.M + 20
  if (kicker) {
    const kw = Math.min(w, Math.round(kicker.length * 13 + 70))
    const kf = tangFill(c)
    shape(c, kf, x, y, kw, 50, { radius: 12 })
    caps(c, kicker, x + 20, y, kw - 40, 50, { color: onBg(c, kf), valign: 'middle', size: 18 })
  }
  y += 96
  const tps = [para(s.title)]
  const footH = foot.length ? 110 : 0
  const lineH = line ? Math.min(150, textNeed(c, 'subtitle', [para(line)], w, 26) + 12) : 0
  const th = Math.round(Math.min(c.bottom - footH - (lineH ? lineH + 30 : 0) - y, Math.max(140, textNeed(c, 'title', tps, w, 100) * 1.04 + 8)))
  text(c, 'title', tps, x, y, w, th, 100, { weight: 800, tracking: -2, lineHeight: 1.02, valign: 'top', min: 52, color: ink(c), uppercase: false })
  if (line) text(c, 'subtitle', [para(line)], x, y + th + 30, w, lineH, 26, { min: 20, animate: false, color: quiet(c), weight: 500 })
  if (foot.length) {
    hair(c, x, c.bottom - 84, w)
    const [first, ...more] = foot
    text(c, 'caption', [{ runs: [{ text: first!, bold: true, color: ink(c) }, ...(more.length ? [{ text: `  ·  ${more.join('  ·  ')}`, color: quiet(c) }] : [])] }], x, c.bottom - 64, w, 64, 22, { min: 16, valign: 'middle', animate: false, color: ink(c) })
  }
}

/** Section: five big tabs fanned at the left (the section's own in tangerine), the section's name large at the right with its line under it. */
function coverSection(c: Ctx, s: Cover) {
  const n = 5, tw = Math.round(c.W * 0.34), th = 112
  const y0 = Math.round((c.H - n * (th + 18)) / 2)
  for (let i = 0; i < n; i++) shape(c, i === 2 ? tang(c) : ramp(c, i / (n - 1)), -40, y0 + i * (th + 18), tw + (i === 2 ? 120 : 40) + i * 22, th, { radius: 18, decorative: true })
  const x = Math.round(c.W * 0.46), w = right(c) - x
  const ps = [para(s.title)]
  const th2 = Math.round(Math.min(380, Math.max(120, textNeed(c, 'title', ps, w, 88) * 1.04 + 6)))
  const sh = s.subtitle ? Math.min(160, textNeed(c, 'subtitle', [para(s.subtitle)], w, 26) + 12) : 0
  const ty = Math.round((c.H - th2 - (sh ? sh + 28 : 0)) / 2)
  shape(c, tang(c), x, ty - 40, 72, 14, { radius: 7, decorative: true })
  text(c, 'title', ps, x, ty, w, th2, 88, { weight: 800, tracking: -1, lineHeight: 1.04, valign: 'top', min: 44, color: ink(c), uppercase: false })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], x, ty + th2 + 28, w, sh, 26, { min: 20, animate: false, color: quiet(c), weight: 500 })
}

/** Closing: the picture at the left in the binder frame (its tabs standing out of its left edge); the closing words large at the right, the contact lines as rows with tangerine labels. */
function coverClosing(c: Ctx, s: Cover) {
  const fw = Math.round(c.W * 0.36)
  binderFrame(c, 86, c.M - 20, fw, c.H - 2 * c.M + 40, 'left')
  const x = 86 + fw + 110, w = right(c) - x
  const ps = parts(s.subtitle).slice(0, 4)
  const rowH = 78
  const fh = ps.length * rowH
  const ty = c.M + 30
  shape(c, tang(c), x, ty, 72, 14, { radius: 7, decorative: true })
  const room = c.bottom - (fh ? fh + 60 : 0) - ty - 40
  text(c, 'title', [para(s.title)], x, ty + 40, w, room, 104, { weight: 800, tracking: -2, lineHeight: 1.02, valign: 'middle', min: 48, color: ink(c), uppercase: false })
  if (!ps.length) return
  const y0 = c.bottom - fh
  ps.forEach((p, i) => {
    const y = y0 + i * rowH
    hair(c, x, y, w)
    const m = labelled(p)
    if (m) {
      caps(c, m.label, x, y + 4, 230, rowH - 4, { color: tangInk(c), valign: 'middle' })
      body(c, [para(m.value)], x + 250, y + 4, w - 250, rowH - 4, { size: 22, color: ink(c), valign: 'middle', min: 16 })
    } else body(c, [para(p)], x, y + 4, w, rowH - 4, { size: 22, color: ink(c), valign: 'middle', min: 16 })
  })
}

function coverBpl(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The binder's index page: one row per item, its number on an indigo tab (the last in tangerine), the name and its note beside it over a rule; two columns past five items. */
function agendaBpl(c: Ctx, s: C<'agenda'>) {
  binder(c, 'agenda')
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.7) + 44
  const n = s.items.length
  const cols = n > 5 ? 2 : 1
  const per = Math.ceil(n / cols)
  const gx = 70
  const cw = (right(c) - c.M - gx * (cols - 1)) / cols
  const rh = Math.min(cols === 1 ? 140 : 168, (c.bottom - y0) / per)
  s.items.forEach((it, i) => {
    const col = Math.floor(i / per), row = i % per
    const x = c.M + col * (cw + gx), y = y0 + row * rh
    const last = i === n - 1
    const tf = solid(last ? tang(c) : pal(c).primary)
    shape(c, tf, x, y + 14, 84, 54, { radius: 12, animate: 'card' })
    text(c, 'caption', [para(n2(i))], x, y + 14, 84, 54, 22, { color: onBg(c, tf), weight: 800, align: 'center', valign: 'middle', min: 16, animate: false, uppercase: false, tracking: 0 })
    pair(c, it.label, it.detail, x + 112, y + 10, cw - 112, rh - 24, { hs: cols === 1 ? 30 : 26, ds: 20 })
    hair(c, x + 112, y + rh - 8, cw - 112)
  })
}

/** The executive summary as tabbed sheets: one folder card per point, its number on the tab, the tabs stepping across the cards like a binder's dividers. */
function summaryBpl(c: Ctx, s: C<'title-body'>) {
  binder(c, 'title-body')
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.74) + 90
  const n = s.bullets.length
  const cols = n <= 2 ? n : n === 4 ? 2 : 3
  const rows = Math.ceil(n / cols)
  const gx = 32, gy = 76
  const cw = (right(c) - c.M - gx * (cols - 1)) / cols
  const ch = (c.bottom - y0 - gy * (rows - 1)) / rows
  const pad = 30
  s.bullets.forEach((b, i) => {
    const col = i % cols, row = Math.floor(i / cols)
    const x = c.M + col * (cw + gx), y = y0 + row * (ch + gy)
    const step = cols > 1 ? Math.round(((cw - 120) * col) / (cols - 1)) : 24
    folder(c, x, y, cw, ch, { label: n2(i), tabX: Math.max(16, Math.min(cw - 112, step)), tabFill: i === 0 ? tang(c) : pal(c).primary })
    body(c, [para(b)], x + pad, y + pad - 4, cw - 2 * pad, ch - 2 * pad + 8, { size: n > 4 ? 22 : 26, color: ink(c), min: 16, weight: i === 0 ? 600 : 400 })
  })
}

/** The problems (or pillars) as folders side by side: the number on each tab (the first tab tangerine), the name in bold, its line under it; the intro beside the heading. */
function pillarsBpl(c: Ctx, s: C<'pillars'>) {
  binder(c, 'pillars')
  const tw = inner(c) * (s.intro ? 0.5 : 0.72)
  const y1 = head(c, s.title, c.M, c.M, tw)
  if (s.intro) body(c, [para(s.intro)], c.M + inner(c) * 0.55, c.M + 52, right(c) - c.M - inner(c) * 0.55, 200, { size: 20, min: 16 })
  const top = Math.max(y1 + 96, c.M + 330)
  const n = s.pillars.length
  const gx = 30
  const cw = (right(c) - c.M - gx * (n - 1)) / n
  const pad = 34
  const hh = Math.min(120, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 2 * pad, 30))) + 8)
  const dh = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 2 * pad, 24))) + 12
  const h = Math.min(c.bottom - top, Math.max(440, pad + 70 + hh + 14 + dh + pad))
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gx)
    folder(c, x, top, cw, h, { label: n2(i), tabFill: i === 0 ? tang(c) : pal(c).primary, tabX: 22 })
    shape(c, i === 0 ? tang(c) : ramp(c, 0.55), x + pad, top + pad + 20, 46, 8, { radius: 4, decorative: true })
    sub(c, p.heading, x + pad, top + pad + 52, cw - 2 * pad, hh, { size: 30 })
    body(c, [para(p.detail)], x + pad, top + pad + 52 + hh + 14, cw - 2 * pad, h - (pad + 52 + hh + 14) - pad + 6, { size: 24 })
  })
}

/** The picture at the left as a clipped sheet (an indigo paper clip drawn over its top edge); the heading and the points at the right, each after a tangerine square. */
function splitBpl(c: Ctx, s: C<'split-image-text'>) {
  binder(c, 'split-image-text')
  const pw = Math.round(c.W * 0.4), px = c.M, py = c.M + 10, ph = c.H - 2 * c.M - 10
  shape(c, ramp(c, 0.12), px + 24, py + 24, pw, ph, { radius: 22, decorative: true })
  splitPicture(c, s, px, py, pw, ph, { radius: 22 })
  // the paper clip: two nested rounded outlines over the top edge
  const cx = px + pw - 150
  shape(c, 'none', cx, py - 40, 56, 150, { radius: 28, stroke: ind(c), strokeWidth: 7, decorative: true })
  shape(c, 'none', cx + 13, py - 18, 30, 96, { radius: 15, stroke: ind(c), strokeWidth: 6, decorative: true })
  const x = px + pw + 100, w = right(c) - x
  const y0 = head(c, s.title, x, c.M + 10, w) + 46
  const n = s.bullets.length
  const sizes = s.bullets.map((b) => textNeed(c, 'body', [para(b)], w - 50, 24) + 10)
  const gap = 26
  const k = Math.min(1, (c.bottom - y0 - gap * (n - 1)) / sizes.reduce((a, b) => a + b, 0))
  let y = y0
  s.bullets.forEach((b, i) => {
    const h = Math.max(36, Math.floor(sizes[i]! * k))
    tick(c, x, y + 20, i === 0 ? tang(c) : ind(c))
    body(c, [para(b)], x + 40, y, w - 40, h, { size: 24, color: ink(c), weight: i === 0 ? 600 : 400, min: 16 })
    if (i < n - 1) hair(c, x + 40, y + h + gap / 2 - 1, w - 40)
    y += h + gap
  })
}

/** The market as nested sheets: one rounded sheet per stage, each inside the last and sharing its lower left corner (the innermost tangerine); at the right the stages as rows: a colour tab, the figure, its name and note. */
function funnelBpl(c: Ctx, s: C<'funnel'>) {
  binder(c, 'funnel')
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.72) + 50
  const n = s.stages.length
  const dw = Math.round(inner(c) * 0.36), dh = c.bottom - y0
  const size = Math.min(dw, dh)
  const bx = c.M, by = c.bottom
  const colors = s.stages.map((_, i) => (i === n - 1 ? tang(c) : ramp(c, 0.05 + (0.7 * i) / Math.max(1, n - 1))))
  s.stages.forEach((_, i) => {
    const f = 1 - (0.78 * i) / Math.max(1, n - 1)
    const w = Math.round(size * f * (dw / size)), h = Math.round(size * f)
    shape(c, colors[i]!, bx, by - h, w, h, { radius: 26, decorative: i > 0 ? false : true, animate: 'card' })
  })
  const x = c.M + dw + 80, w = right(c) - x
  const rh = (c.bottom - y0) / n
  s.stages.forEach((st, i) => {
    const y = y0 + i * rh
    shape(c, colors[i]!, x, y + 16, 18, Math.min(rh - 32, 70), { radius: 9, decorative: true })
    const vw = st.value ? 260 : 0
    if (st.value) text(c, 'metric', [para(st.value)], x + 44, y, vw, Math.min(rh - 8, 110), 54, { weight: 800, tracking: -1, valign: 'top', min: 28, color: i === n - 1 ? tangInk(c, c.bodyBg, 3) : ind(c), animate: 'metric' })
    pair(c, st.label, st.detail, x + 44 + (vw ? vw + 30 : 0), y + 4, w - 44 - (vw ? vw + 30 : 0), rh - 18, { hs: 26, ds: 20 })
    if (i < n - 1) hair(c, x + 44, y + rh - 6, w - 44)
  })
}

/** The plans as tabbed folders side by side: the plan's name on its tab, the price large, its period, the features after small squares; the featured plan in solid indigo on a tangerine tab, raised. */
function pricingBpl(c: Ctx, s: C<'pricing'>) {
  binder(c, 'pricing')
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.74) + 76
  const noteH = s.note ? Math.min(70, textNeed(c, 'caption', [para(s.note)], right(c) - c.M, 18) + 8) : 0
  const n = s.tiers.length
  const gx = 30
  const cw = (right(c) - c.M - gx * (n - 1)) / n
  const pad = 30
  const bottom = c.bottom - (noteH ? noteH + 16 : 0)
  s.tiers.forEach((t, i) => {
    const x = c.M + i * (cw + gx)
    const feat = !!t.featured
    const y = y0 + (feat ? 0 : 24)
    const h = bottom - y
    const fill = feat ? solid(pal(c).primary) : paper(c)
    const onF = feat ? onBg(c, fill) : ink(c)
    const tf = solid(feat ? tang(c) : ramp(c, 0.85))
    const tw = Math.min(cw - 40, Math.max(150, t.name.length * 15 + 50))
    shape(c, tf, x + 20, y - 50, tw, 70, { radius: 12 })
    text(c, 'caption', [para(t.name)], x + 34, y - 50, tw - 28, 50, 20, { color: onBg(c, tf), weight: 800, valign: 'middle', min: 14, animate: false, uppercase: false, tracking: 0 })
    shape(c, fill, x, y, cw, h, { radius: 16, animate: 'card' })
    text(c, 'metric', [para(t.price)], x + pad, y + 24, cw - 2 * pad, 84, 60, { weight: 800, tracking: -1, valign: 'middle', min: 30, color: onF, animate: 'metric' })
    let fy = y + 112
    if (t.period) { note(c, t.period, x + pad, fy, cw - 2 * pad, 40, { color: feat ? onF : quiet(c) }); fy += 46 }
    shape(c, feat ? mix(fill, onF, 0.3) : rule(c), x + pad, fy + 4, cw - 2 * pad, 2, { decorative: true })
    fy += 22
    const fs = t.features
    const needs = fs.map((f) => textNeed(c, 'body', [para(f)], cw - 2 * pad - 30, 19) + 8)
    const k = Math.min(1, (y + h - pad - fy - 10 * (fs.length - 1)) / needs.reduce((a, b) => a + b, 0))
    fs.forEach((f, j) => {
      const fh = Math.max(28, Math.floor(needs[j]! * k))
      shape(c, feat ? tang(c) : ind(c), x + pad, fy + 11, 12, 12, { radius: 3, decorative: true })
      body(c, [para(f)], x + pad + 28, fy, cw - 2 * pad - 28, fh, { size: 19, color: feat ? onF : ink(c), min: 14 })
      fy += fh + 10
    })
  })
  if (s.note) note(c, s.note, c.M, c.bottom - noteH, right(c) - c.M, noteH)
}

/** The plan in steps as folders in a row whose tabs climb across them like staggered dividers (step 1's tab at the left, the last step's at the right, in tangerine), joined by an indigo rail with arrowheads. */
function processBpl(c: Ctx, s: C<'process'>) {
  binder(c, 'process')
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.72) + 110
  const n = s.steps.length
  const gx = 46
  const cw = (right(c) - c.M - gx * (n - 1)) / n
  const pad = 28
  const lh = Math.min(110, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 2 * pad, 28))) + 8)
  const dh = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 2 * pad, 23))) + 12
  const h = Math.min(c.bottom - y0, Math.max(420, pad + 40 + lh + 12 + dh + pad))
  const top = y0 + Math.round((c.bottom - y0 - h) * 0.35)
  // the rail behind the cards (it shows in the gaps)
  shape(c, ind(c), c.M + 20, top + h / 2 - 3, right(c) - c.M - 40, 6, { radius: 3, decorative: true })
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gx)
    const last = i === n - 1
    const tabX = Math.round(16 + ((cw - 128) * i) / Math.max(1, n - 1))
    folder(c, x, top, cw, h, { label: n2(i), tabX, tabFill: last ? tang(c) : pal(c).primary, fill: last ? mix(c.bodyBg, tang(c), 0.12) : paper(c) })
    if (i < n - 1) shape(c, ind(c), x + cw + gx / 2 - 10, top + h / 2 - 14, 22, 28, { shape: 'polygon', points: [[0, 0], [1, 0.5], [0, 1]], decorative: true })
    sub(c, st.label, x + pad, top + pad + 14, cw - 2 * pad, lh, { size: 28 })
    body(c, [para(st.detail)], x + pad, top + pad + 14 + lh + 12, cw - 2 * pad, h - (pad + 14 + lh + 12) - pad + 8, { size: 23 })
  })
}

/** The figures on tabbed sheets: the first sheet solid indigo, the others paper; the figure large, its name in bold, its note under it; each sheet's tab steps a little further right. */
function metricsBpl(c: Ctx, s: C<'metrics'>) {
  binder(c, 'metrics')
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.72) + 100
  const n = s.metrics.length
  const gx = 30
  const cw = (right(c) - c.M - gx * (n - 1)) / n
  const pad = 34
  const lh = Math.min(100, Math.max(...s.metrics.map((m) => textNeed(c, 'heading', [para(m.label)], cw - 2 * pad, 26))) + 8)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(200, Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'caption', [para(m.detail)], cw - 2 * pad, 20) : 0))) + 8) : 0
  const h = Math.min(c.bottom - y0, Math.max(470, pad + 160 + 20 + lh + (dh ? 10 + dh : 0) + pad))
  const top = y0 + Math.round((c.bottom - y0 - h) * 0.4)
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + gx)
    const first = i === 0
    const fill = first ? solid(pal(c).primary) : paper(c)
    const on = first ? onBg(c, fill) : ink(c)
    folder(c, x, top, cw, h, { fill, tabFill: first ? tang(c) : ramp(c, 0.35 + i * 0.12), tabX: 20 + i * 26, tabW: 110 })
    text(c, 'metric', [para(m.value)], x + pad, top + pad + 20, cw - 2 * pad, 130, oneLine(m.value, cw - 2 * pad, 88), { weight: 800, tracking: -1.5, valign: 'middle', min: 36, color: first ? on : ind(c) })
    const ly = top + pad + 180
    sub(c, m.label, x + pad, ly, cw - 2 * pad, lh, { size: 26, color: on })
    if (m.detail) note(c, m.detail, x + pad, ly + lh + 10, cw - 2 * pad, Math.max(40, top + h - pad - (ly + lh + 10) + 6), { color: first ? on : quiet(c) })
  })
}

/** The team as folder cards: the person's initials on an indigo disc set into the tab edge, the name in bold, the role in tangerine capitals, a line of background under it. */
function teamBpl(c: Ctx, s: C<'team'>) {
  binder(c, 'team')
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.72) + 70
  const n = s.people.length
  const cols = n <= 4 ? n : 3
  const rows = Math.ceil(n / cols)
  const gx = 30, gy = 70
  const cw = (right(c) - c.M - gx * (cols - 1)) / cols
  const ch = Math.min(rows === 1 ? 460 : 400, (c.bottom - y0 - gy * (rows - 1)) / rows)
  const pad = 28
  s.people.forEach((p, i) => {
    const col = i % cols, row = Math.floor(i / cols)
    const x = c.M + col * (cw + gx), y = y0 + row * (ch + gy) + (rows === 1 ? Math.round((c.bottom - y0 - ch) * 0.3) : 0)
    folder(c, x, y, cw, ch, { tabFill: i === 0 ? tang(c) : ramp(c, 0.4), tabX: 20, tabW: 120 })
    const d = rows === 1 ? 104 : 84
    const df = solid(i === 0 ? tang(c) : pal(c).primary)
    shape(c, df, x + pad, y + pad, d, d, { shape: 'ellipse', animate: 'card' })
    text(c, 'caption', [para(initialsOf(p.name))], x + pad, y + pad, d, d, Math.round(d * 0.32), { color: onBg(c, df), weight: 800, align: 'center', valign: 'middle', min: 16, animate: false, uppercase: false, tracking: 0 })
    const tx = x + pad + d + 22, tw = cw - (pad + d + 22) - pad
    sub(c, p.name, tx, y + pad, tw, Math.round(d * 0.55), { size: 26, valign: 'bottom' })
    caps(c, p.role, tx, y + pad + Math.round(d * 0.55) + 4, tw, Math.round(d * 0.45), { color: tangInk(c, paper(c)), size: 16 })
    if (p.bio) body(c, [para(p.bio)], x + pad, y + pad + d + 18, cw - 2 * pad, ch - (pad + d + 18) - pad + 8, { size: 22, min: 15 })
  })
}

/** The chart at the left (indigo, the latest bar tangerine); at the right a folder card holding the key figure large and the takeaway. */
function chartBpl(c: Ctx, s: C<'chart'>) {
  binder(c, 'chart')
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.8) + 40
  const cw = Math.round((right(c) - c.M) * 0.62)
  const v = s.series[0]?.values ?? []
  const soft = ramp(c, 0.55)
  let colors: string[]
  if (isPie(s)) { const big = v.indexOf(Math.max(...v)); colors = s.labels.map((_, i) => (i === big ? tang(c) : ramp(c, [0.9, 0.62, 0.42, 0.75, 0.3, 0.52][i % 6]!))) }
  else if (s.chartType === 'bar' && s.series.length === 1) colors = [soft, tang(c)]
  else colors = s.series.map((_, i) => (i === 0 ? ind(c) : i === 1 ? tang(c) : ramp(c, [0.5, 0.3][(i - 2) % 2]!)))
  nativeChart(c, s, c.M, y0, cw, c.bottom - y0, colors, { highlightLast: true })
  const px = c.M + cw + 56, pw = right(c) - px, py = y0 + 60
  folder(c, px, py, pw, c.bottom - py, { tabFill: tang(c), tabX: 26, tabW: 120 })
  const pad = 36, ix = px + pad, iw = pw - 2 * pad
  let y = py + pad
  const kf = keyFigure(s)
  if (kf) {
    caps(c, kf.label, ix, y, iw, 34, { color: quiet(c) })
    text(c, 'metric', [para(reading(s, kf.value))], ix, y + 40, iw, 110, oneLine(reading(s, kf.value), iw, 80), { weight: 800, tracking: -1.5, valign: 'middle', min: 34, color: ind(c) })
    y += 40 + 110 + 20
    shape(c, tang(c), ix, y, 60, 8, { radius: 4, decorative: true })
    y += 30
  }
  body(c, [para(s.takeaway)], ix, y, iw, py + (c.bottom - py) - pad - y, { size: 22, color: ink(c), min: 16 })
}

/** The table as a sheet: a tangerine tab over its top left corner, an indigo header band, paper rows; a total row's last figure on tangerine. */
function tableBpl(c: Ctx, s: C<'table'>) {
  binder(c, 'table')
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.78) + 70
  const w = right(c) - c.M
  const hf = solid(pal(c).primary)
  const mk = markCell(s)
  const t = nativeTable(c, s, c.M, y0, w, c.bottom - y0, { headerFill: hf, headerColor: onBg(c, hf), altRowFill: paper(c), textColor: ink(c), borderColor: rule(c), ...(mk ? { highlights: [{ ...mk, fill: mix(c.bodyBg, tang(c), 0.3) }] } : {}), lift: 0.2 })
  shape(c, tang(c), c.M + 24, t.y - 34, 120, 50, { radius: 12, decorative: true, z: -5 })
}

/** The ask: the figure very large on a tangerine tab-shaped panel, what it is beside it; the uses of the money as rows after tangerine squares; the picture at the right as a tabbed sheet. */
function bigNumberBpl(c: Ctx, s: C<'big-number'>) {
  binder(c, 'big-number')
  const pw = c.photo ? Math.round(c.W * 0.3) : 0
  const x = c.M, w = right(c) - x - (pw ? pw + 70 : 0)
  if (pw) {
    const px = right(c) - pw, py = c.M + 40, ph = c.bottom - py
    shape(c, ramp(c, 0.4), px + 26, py - 30, 120, 60, { radius: 12, decorative: true })
    slidePicture(c, px, py, pw, ph, { radius: 20 })
  }
  const y0 = s.title ? head(c, s.title, x, c.M, w, { size: 52 }) + 40 : c.M + 20
  const n = s.context.length
  const rowH = 76
  const ctxH = n * rowH
  const vf = tangFill(c)
  const vh = Math.max(170, Math.min(240, c.bottom - y0 - (n ? ctxH + 40 : 0)))
  const vw = Math.min(w, Math.max(360, Math.round(s.value.length * 92 + 120)))
  shape(c, vf, x, y0, vw, vh, { radius: 22, animate: 'card' })
  text(c, 'metric', [para(s.value)], x + 40, y0, vw - 80, vh, 150, { weight: 800, tracking: -3, valign: 'middle', min: 60, color: onBg(c, vf), lineHeight: 1 })
  const lx = x + vw + 40, lw = x + w - lx
  if (lw >= 260) body(c, [para(s.label)], lx, y0, lw, vh, { size: 26, color: ink(c), valign: 'middle', weight: 600, min: 18 })
  else body(c, [para(s.label)], x, y0 + vh + 10, w, 70, { size: 22, color: ink(c), weight: 600, min: 16 })
  if (!n) return
  const top = Math.min(c.bottom - ctxH, y0 + vh + (lw >= 260 ? 70 : 100))
  s.context.forEach((t, i) => {
    const y = top + i * rowH
    hair(c, x, y, w)
    tick(c, x, y + rowH / 2 + 1, i === 0 ? tang(c) : ind(c))
    body(c, [para(t)], x + 40, y + 6, w - 40, rowH - 8, { size: 23, color: ink(c), valign: 'middle', min: 15 })
  })
}

/** The milestones as flags on one indigo rail: a small flag (a tab on a pole) at each step, the last flag tangerine and taller; each step's name and note in a column under the rail. */
function timelineBpl(c: Ctx, s: C<'timeline'>) {
  binder(c, 'timeline')
  const n = s.steps.length
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.72)
  const gx = 30
  const cw = (right(c) - c.M - gx * (n - 1)) / n
  const lh0 = Math.min(110, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 8, 28))) + 8)
  const dh0 = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 8, 23))) + 10
  const block = 110 + 46 + lh0 + 10 + dh0
  const railY = Math.round(y0 + 110 + Math.max(0, (c.bottom - y0 - block) * 0.4))
  shape(c, ind(c), c.M, railY, right(c) - c.M, 8, { radius: 4, decorative: true, animate: 'accent' })
  const lh = lh0
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gx)
    const last = i === n - 1
    const fh = last ? 96 : 70
    shape(c, ind(c), x + 4, railY - fh, 6, fh, { decorative: true })
    shape(c, last ? tang(c) : ramp(c, 0.3 + (0.5 * i) / Math.max(1, n - 1)), x + 10, railY - fh, last ? 76 : 56, 38, { radius: 8, decorative: true })
    shape(c, last ? tang(c) : ind(c), x - 6, railY - 9, 26, 26, { shape: 'ellipse', decorative: true })
    sub(c, st.label, x, railY + 46, cw - 8, lh, { size: 28, ...(last ? { color: tangInk(c) } : {}) })
    body(c, [para(st.detail)], x, railY + 46 + lh + 10, cw - 8, c.bottom - (railY + 46 + lh + 10), { size: 23, min: 15 })
  })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'bpl-index': { draw: agendaBpl, fits: wide } },
    'title-body': { 'bpl-summary': { draw: summaryBpl, fits: wide } },
    pillars: { 'bpl-folders': { draw: pillarsBpl, fits: wide } },
    'split-image-text': { 'bpl-clip': { draw: splitBpl, fits: wide } },
    funnel: { 'bpl-market': { draw: funnelBpl, fits: wide } },
    pricing: { 'bpl-plans': { draw: pricingBpl, fits: wide } },
    process: { 'bpl-steps': { draw: processBpl, fits: wide } },
    metrics: { 'bpl-figures': { draw: metricsBpl, fits: wide } },
    team: { 'bpl-people': { draw: teamBpl, fits: wide } },
    chart: { 'bpl-chart': { draw: chartBpl, fits: wide } },
    table: { 'bpl-sheet': { draw: tableBpl, fits: wide } },
    'big-number': { 'bpl-ask': { draw: bigNumberBpl, own: true, fits: wide } },
    timeline: { 'bpl-milestones': { draw: timelineBpl, fits: wide } },
  },
  covers: { 'bpl-cover': { draw: coverBpl, fits: wide } },
}
