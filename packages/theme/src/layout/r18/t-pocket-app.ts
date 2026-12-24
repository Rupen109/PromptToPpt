import { chartInks, dot, figure, heading, ink, inkOf, inner, isPie, keyFigure, labelled, markCell, mix, nativeChart, nativeTable, onBg, oneLine, pal, para, parts, quietOn, reading, rows, shape, slice, slidePicture, small, solid, splitPicture, stack, text, textNeed, titleText, wide, words, type Block, type C, type Ctx, type Cover, type R5Set } from './kit'

/**
 * Round 18, Product & Roadmap (dark, 2026-12-24): POCKET APP  pkt-*  a mobile app presented on the phone it lives on.
 *  · the phone is the frame of everything: the picture is its screen, the user flow is a row of small screens, the problems are three phones rising from the foot, the figures are
 *    home-screen widgets, the plans are app cards.
 *  · near-black green ground, leaf lime, terracotta and bone, large soft corners.
 * The small shapes on the little screens are drawings, never words. Every word and figure comes from the slide's own content. All need a wide (16:9) canvas; elsewhere the default is used.
 */
const lime = (c: Ctx) => solid(pal(c).primary)
const clay = (c: Ctx) => solid(pal(c).accent)
const bone = (c: Ctx) => solid(mix(ink(c), pal(c).primary, 0.08))
const panel = (c: Ctx, f = 0.09) => mix(c.bodyBg, ink(c), f)
const quiet = (c: Ctx) => quietOn(c, panel(c, 0.12), 0.26)
const rule = (c: Ctx) => mix(c.bodyBg, ink(c), 0.22)
const head = (c: Ctx, t: string, w = inner(c), size = 64) => titleText(c, t, c.M, c.M - 14, w, { size, weight: 800, tracking: -1.5 })

/** A phone: body, bezel, screen. Returns the screen's box; `island` and `bar` are drawn by `glass` after the screen is filled. */
function phone(c: Ctx, x: number, y: number, w: number, h: number, screen: string, o: { animate?: boolean } = {}) {
  const r = w * 0.15, b = Math.max(7, w * 0.026)
  shape(c, mix(c.bodyBg, ink(c), 0.42), x, y, w, h, { radius: r, decorative: true })
  shape(c, '#050604', x + 3, y + 3, w - 6, h - 6, { radius: r - 3, decorative: true })
  const s = { x: x + b, y: y + b, w: w - 2 * b, h: h - 2 * b, r: r - b }
  shape(c, screen, s.x, s.y, s.w, s.h, { radius: s.r, ...(o.animate === false ? {} : { animate: 'card' as const }), ...(o.animate === false || y + h > c.H ? { decorative: true } : {}) })
  return s
}
/** the island at the top of the screen and the home bar at its foot */
function glass(c: Ctx, s: { x: number; y: number; w: number; h: number }, on: string, bar = true) {
  shape(c, '#050604', s.x + s.w * 0.34, s.y + s.w * 0.035, s.w * 0.32, s.w * 0.085, { radius: s.w * 0.043, decorative: true })
  if (bar) shape(c, on, s.x + s.w * 0.32, s.y + s.h - s.w * 0.045, s.w * 0.36, Math.max(4, s.w * 0.014), { radius: 4, decorative: true })
}
/** a wordless little screen: `kind` picks one of five drawings (a picture card, a list, a dial, a grid, a big button) */
function ui(c: Ctx, s: { x: number; y: number; w: number; h: number }, kind: number, base: string) {
  const on = onBg(c, base), f = (k: number) => mix(base, on, k), p = s.w * 0.09, x = s.x + p, w = s.w - 2 * p, y = s.y + s.w * 0.2, h = s.h - s.w * 0.34
  const box = (fill: string, bx: number, by: number, bw: number, bh: number, r = 12) => shape(c, fill, bx, by, bw, bh, { radius: r, decorative: true })
  switch (kind % 5) {
    case 0: box(f(0.16), x, y, w, h * 0.5, 18); dot(c, f(0.34), x + w * 0.5, y + h * 0.25, w * 0.16); box(f(0.5), x, y + h * 0.58, w * 0.7, 12, 6); box(f(0.26), x, y + h * 0.58 + 26, w * 0.5, 10, 5); box(on, x, y + h * 0.84, w, h * 0.13, 20); break
    case 1: for (let i = 0; i < 4; i++) { const by = y + (h * i) / 4; box(f(0.12), x, by, w, h / 4 - 10, 14); dot(c, i ? f(0.36) : on, x + h * 0.11, by + h / 8 - 5, h * 0.055); box(f(0.4), x + h * 0.21, by + h / 8 - 10, w * 0.42, 10, 5) } break
    case 2: { const r = w * 0.42, cx = x + w / 2, cy = y + r + 6; slice(c, f(0.18), cx, cy, r, 0, 359.9, { hole: 0.74 }); slice(c, on, cx, cy, r, 0, 250, { hole: 0.74 }); box(f(0.45), cx - w * 0.14, cy - 7, w * 0.28, 14, 7); box(f(0.14), x, cy + r + 24, w * 0.46, h * 0.2, 14); box(f(0.14), x + w * 0.54, cy + r + 24, w * 0.46, h * 0.2, 14); break }
    case 3: for (let i = 0; i < 6; i++) box(i === 1 ? on : f(0.12 + (i % 3) * 0.07), x + (i % 2) * (w * 0.52), y + Math.floor(i / 2) * (h / 3), w * 0.48, h / 3 - 10, 16); break
    default: box(f(0.14), x, y, w, h * 0.3, 18); box(f(0.4), x + 16, y + h * 0.1, w * 0.5, 11, 6); { const bw = w / 7; for (let i = 0; i < 5; i++) { const bh = h * (0.12 + i * 0.06); box(i === 4 ? on : f(0.28), x + i * bw * 1.5, y + h * 0.78 - bh, bw, bh, 6) } } box(f(0.3), x, y + h * 0.86, w, h * 0.09, 14)
  }
}

// ═══ COVERS ═══
function cover(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout, ps = parts(s.subtitle)
  const shot = (x: number, y: number, w: number, h: number, fallback: number) => {
    const scr = phone(c, x, y, w, h, panel(c, 0.16), { animate: false })
    if (!slidePicture(c, scr.x, scr.y, scr.w, scr.h, { radius: scr.r })) ui(c, scr, fallback, panel(c, 0.16))
    glass(c, scr, '#FFFFFF')
  }
  if (kind === 'section-divider') {
    const f = lime(c)
    shape(c, f, 0, 0, c.W, c.H, { decorative: true, z: -90 })
    const base = c.bodyBg, scr = phone(c, 1240, 130, 480, 1020, base, { animate: false })
    ui(c, scr, 2, base); glass(c, scr, ink(c), false)
    stack(c, [{ t: s.title, role: 'title', size: 124, o: { weight: 800, tracking: -4, lineHeight: 1.02 } }, { t: s.subtitle, role: 'subtitle', size: 30, gap: 24, o: { weight: 500 } }], c.M, c.M, 1000, c.H - 2 * c.M, { valign: 'bottom', color: onBg(c, f) })
    return
  }
  if (kind === 'thank-you') {
    shot(c.M + 40, 90, 440, 900, 0)
    const x = 760, w = c.W - c.M - x, rh = 100, fh = ps.length * (rh + 14)
    text(c, 'title', [para(s.title)], x, c.M, w, c.bottom - fh - 40 - c.M, 112, { weight: 800, tracking: -3.5, lineHeight: 1.02, valign: 'middle', min: 46, color: ink(c), uppercase: false })
    ps.forEach((p, i) => {
      const y = c.bottom - fh + i * (rh + 14), m = labelled(p), f = i ? panel(c) : lime(c), on = i ? ink(c) : onBg(c, f)
      shape(c, f, x, y, w, rh, { radius: 34, animate: 'card' })
      if (m) { small(c, m.label, x + 40, y, 230, rh, { size: 21, valign: 'middle', color: i ? quiet(c) : on, weight: 600 }); words(c, m.value, x + 280, y, w - 320, rh, { size: 25, weight: 700, valign: 'middle', color: on, min: 18 }) }
      else words(c, p, x + 40, y, w - 80, rh, { size: 25, weight: 700, valign: 'middle', color: on })
    })
    return
  }
  // three phones: the picture in the front one, a lime and a clay screen behind it
  const f1 = lime(c), f2 = clay(c)
  const a = phone(c, 1010, 330, 400, 860, f1, { animate: false }); ui(c, a, 2, f1); glass(c, a, onBg(c, f1), false)
  const b = phone(c, 1510, 60, 380, 800, f2, { animate: false }); ui(c, b, 1, f2); glass(c, b, onBg(c, f2))
  shot(1240, 104, 456, 940, 0)
  const [lead, ...foot] = ps
  stack(c, [{ t: s.title, role: 'title', size: 128, o: { weight: 800, tracking: -4.5, lineHeight: 1.0 } }, { t: lead, role: 'subtitle', size: 30, gap: 30, o: { color: quiet(c), weight: 500 } }], c.M, c.M, 830, 720)
  if (foot.length) { const f = lime(c); shape(c, f, c.M, c.bottom - 46, 14, 46, { radius: 7, decorative: true }); small(c, foot.join('  ·  '), c.M + 36, c.bottom - 56, 780, 66, { size: 22, weight: 700, valign: 'middle' }) }
}

// ═══ CONTENT ═══
/** the points as notifications landing on a phone that fills the left of the slide, each card a little wider than the phone */
function body(c: Ctx, s: C<'title-body'>) {
  const n = s.bullets.length, y0 = head(c, s.title, 640, 72)
  const sc = phone(c, c.M + 60, Math.max(y0 + 50, 380), 420, 900, panel(c, 0.13), { animate: false })
  ui(c, sc, 0, panel(c, 0.13)); glass(c, sc, ink(c), false)
  const x = 820, w = c.W - c.M - x, g = 20, size = n > 4 ? 23 : 28, H = c.bottom + 30 - c.M
  const need = s.bullets.map((b) => textNeed(c, 'body', [para(b)], (w - 190) * 0.96, size) + 56), tot = need.reduce((a, b) => a + b, 0) + g * (n - 1), extra = Math.min(46, Math.max(0, H - tot) / n), k = Math.min(1, H / tot)
  let y = c.M + Math.max(0, (H - tot * k - extra * n) / 2)
  s.bullets.forEach((b, i) => {
    const h = need[i]! * k + extra, f = i ? panel(c, 0.12) : lime(c), on = i ? ink(c) : onBg(c, f), ic = [lime(c), clay(c), bone(c)][i % 3]!
    shape(c, f, x, y, w, h, { radius: 40, animate: 'card' })
    shape(c, i ? ic : on, x + 36, y + h / 2 - 34, 68, 68, { radius: 20, decorative: true })
    dot(c, i ? c.bodyBg : f, x + 70, y + h / 2, 13)
    words(c, b, x + 140, y + 14, w - 184, h - 28, { size, weight: i ? 500 : 700, color: on, valign: 'middle' })
    y += h + g
  })
}
/** the problems on three phones rising from the foot of the slide, the middle ones higher */
function pillars(c: Ctx, s: C<'pillars'>) {
  const n = s.pillars.length, y1 = head(c, s.title, s.intro ? 900 : inner(c))
  if (s.intro) words(c, s.intro, 1090, c.M - 4, c.W - c.M - 1090, 150, { size: 23, color: quiet(c) })
  const g = 50, w = Math.min(540, (inner(c) - g * (n - 1)) / n), x0 = (c.W - w * n - g * (n - 1)) / 2, y0 = Math.max(y1, s.intro ? 240 : 0) + 50, fills = [lime(c), bone(c), clay(c), panel(c, 0.16)]
  s.pillars.forEach((p, i) => {
    const y = y0 + (i % 2 ? 0 : 64), f = fills[i % 4]!, on = onBg(c, f), sc = phone(c, x0 + i * (w + g), y, w, c.H - y + 120, f)
    glass(c, sc, on, false)
    small(c, String(i + 1), sc.x + 44, sc.y + w * 0.17, 120, 50, { size: 26, weight: 800, color: on })
    const yy = stack(c, [{ t: p.heading, role: 'heading', size: 39, o: { weight: 800 } }, { t: p.detail, size: 26, gap: 14 }], sc.x + 44, sc.y + w * 0.17 + 66, sc.w - 80, c.H - 30 - sc.y - w * 0.17 - 66, { color: on })
    if (c.H - yy > 220) ui(c, { x: sc.x, y: yy - sc.w * 0.1, w: sc.w, h: sc.w * 1.15 }, [2, 0, 1, 4][i % 4]!, f)
  })
}
/** the feature on the phone in the middle of the slide, its points called out on both sides with a thin line to the screen */
function split(c: Ctx, s: C<'split-image-text'>) {
  const pw = 440, px = (c.W - pw) / 2 + 60, py = 70, sc = phone(c, px, py, pw, 940, panel(c), { animate: false })
  splitPicture(c, s, sc.x, sc.y, sc.w, sc.h, { radius: sc.r })
  glass(c, sc, '#FFFFFF')
  const lw = px - 90 - c.M, y1 = titleText(c, s.title, c.M, c.M - 14, lw, { size: 64, weight: 800, tracking: -1.5, maxH: 330 })
  const n = s.bullets.length, left = Math.floor(n / 2), right = n - left, rx = px + pw + 90, rw = c.W - c.M - rx
  const put = (b: string, i: number, x: number, y: number, w: number, h: number, side: -1 | 1) => {
    const col = [lime(c), clay(c), bone(c)][i % 3]!, cy = y + 12
    shape(c, col, side < 0 ? x : px + pw - 60, cy, side < 0 ? px + 60 - x : rx + rw - px - pw + 60, 4, { decorative: true })
    dot(c, col, side < 0 ? px + 60 : px + pw - 60, cy + 2, 11)
    words(c, b, x, y + 30, w, h - 36, { size: 26, weight: 500 })
  }
  const ly = Math.max(y1 + 60, 470), lh = (c.bottom + 20 - ly) / Math.max(1, left), rh = (c.bottom + 20 - 180) / Math.max(1, right)
  s.bullets.forEach((b, i) => (i % 2 && Math.floor(i / 2) < left ? put(b, i, c.M, ly + Math.floor(i / 2) * lh, lw, lh, -1) : put(b, i, rx, 180 + (i - Math.min(left, Math.floor((i + 1) / 2))) * rh, rw, rh, 1)))
}
/** the user flow as a row of small screens, one drawing per step, an arrow between them; what happens under each */
function process(c: Ctx, s: C<'process'>) {
  const n = s.steps.length, y0 = head(c, s.title) + 54, g = n > 4 ? 40 : 60, cw = (inner(c) - g * (n - 1)) / n, pw = Math.min(250, cw * 0.74), ph = Math.min(470, 940 - y0 - 300 + 60), fills = [lime(c), panel(c, 0.15), clay(c), panel(c, 0.15), bone(c)]
  s.steps.forEach((p, i) => {
    const x = c.M + i * (cw + g), f = i === n - 1 ? lime(c) : i === 0 ? panel(c, 0.15) : fills[(i + 1) % 5]!, base = i === n - 1 ? f : panel(c, 0.15), sc = phone(c, x, y0, pw, ph, base)
    ui(c, sc, i, base); glass(c, sc, onBg(c, base), false)
    if (i < n - 1) { const ax = x + pw + (cw + g - pw) / 2; shape(c, clay(c), ax - 17, y0 + ph / 2 - 20, 34, 40, { shape: 'polygon', points: [[0, 0], [1, 0.5], [0, 1]], decorative: true }) }
    stack(c, [{ t: p.label, role: 'heading', size: 33 }, { t: p.detail, size: 24, gap: 6, o: { color: quiet(c) } }], x, y0 + ph + 34, cw - 6, c.bottom + 30 - y0 - ph - 34)
  })
}
/** the figures as home-screen widgets: a wide lime one, squares and a long one, soft corners, uneven sizes */
function metrics(c: Ctx, s: C<'metrics'>) {
  const n = s.metrics.length, y0 = head(c, s.title) + 50, H = c.bottom + 30 - y0, g = 26, w = inner(c), r = 56
  const top = Math.round(H * 0.54), low = H - top - g
  const boxes: [number, number, number, number][] = n === 2 ? [[0, 0, w * 0.58, H], [w * 0.58 + g, 0, w * 0.42 - g, H]] : n === 3 ? [[0, 0, w * 0.58, H], [w * 0.58 + g, 0, w * 0.42 - g, (H - g) / 2], [w * 0.58 + g, (H + g) / 2, w * 0.42 - g, (H - g) / 2]] : [[0, 0, w * 0.58, top], [w * 0.58 + g, 0, w * 0.42 - g, top], [0, top + g, w * 0.36, low], [w * 0.36 + g, top + g, w * 0.64 - g, low]]
  const fills = [lime(c), panel(c, 0.12), clay(c), bone(c)]
  s.metrics.forEach((m, i) => {
    const [bx, by, bw, bh] = boxes[i]!, f = fills[i]!, on = onBg(c, f), x = c.M + bx, y = y0 + by, p = 48
    shape(c, f, x, y, bw, bh, { radius: r, animate: 'card' })
    const flat = bh < 330
    const vs = oneLine(m.value, (flat ? bw * 0.46 : bw) - 2 * p + (flat ? p : 0), i === 0 ? 190 : flat ? 96 : 140)
    const wide2 = flat && bw > 800
    if (wide2) {
      figure(c, m.value, x + p, y, bw * 0.44 - p, bh, { size: vs, color: on, weight: 800, tracking: -3 })
      stack(c, [{ t: m.label, role: 'heading', size: 30 }, { t: m.detail, size: 22, gap: 4 }], x + bw * 0.46, y + 24, bw * 0.54 - p, bh - 48, { color: on, valign: 'middle' })
    } else {
      const fh = flat ? 120 : bh * 0.52
      figure(c, m.value, x + p, y + (flat ? 26 : 34), bw - 2 * p, fh - 20, { size: oneLine(m.value, bw - 2 * p, i === 0 ? 200 : flat ? 92 : 150), color: on, weight: 800, tracking: -4 })
      stack(c, [{ t: m.label, role: 'heading', size: flat ? 28 : 32 }, { t: m.detail, size: flat ? 21 : 23, gap: 4 }], x + p, y + fh + 18, bw - 2 * p, bh - fh - 18 - 36, { color: on, valign: 'bottom' })
    }
  })
}
/** the chart on one large widget; its figure and takeaway on a lime one beside it */
function chart(c: Ctx, s: C<'chart'>) {
  const y0 = head(c, s.title, inner(c), 58) + 44, H = c.bottom + 30 - y0, rw = 460, g = 26, cw = inner(c) - rw - g, base = panel(c, 0.07), kf = keyFigure(s), f = lime(c), on = onBg(c, f), x = c.M + cw + g
  shape(c, base, c.M, y0, cw, H, { radius: 56, decorative: true })
  nativeChart(c, s, c.M + 40, y0 + 40, cw - 80, H - 76, chartInks(c, isPie(s) ? s.labels.length : s.series.length, s.chartType === 'bar' && s.series.length === 1 ? [mix(c.bodyBg, ink(c), 0.4), lime(c)] : [lime(c), clay(c), bone(c)].map((h) => inkOf(h, base, 2))), { highlightLast: true })
  shape(c, f, x, y0, rw, H, { radius: 56, animate: 'card' })
  const vw = rw - 96
  if (kf) { figure(c, reading(s, kf.value), x + 48, y0 + 44, vw, 130, { size: oneLine(reading(s, kf.value), vw, 120), color: on, weight: 800, tracking: -3 }); words(c, kf.label, x + 48, y0 + 184, vw, 44, { size: 23, weight: 700, color: on }) }
  words(c, s.takeaway, x + 48, y0 + 250, vw, H - 250 - 48, { size: 26, color: on, valign: 'bottom', weight: 500 })
}
/** one figure in an activity ring (filled to the figure when it is a percentage), the picture tall at the right */
function big(c: Ctx, s: C<'big-number'>) {
  const pw = c.photo ? 560 : 0
  if (pw) slidePicture(c, c.W - pw, 0, pw, c.H)
  const r = 330, cx = c.M + r, cy = c.H / 2 + 40, m = s.value.replace(/\s/g, '').match(/^(\d+(?:\.\d+)?)%$/), pct = m ? Math.min(100, Number(m[1])) : 100
  slice(c, panel(c, 0.16), cx, cy, r, 0, 359.9, { hole: 0.8 })
  slice(c, lime(c), cx, cy, r, 0, Math.max(6, Math.min(359.9, pct * 3.6)), { hole: 0.8 })
  // (the hole is a disc of the ground's own colour: the figure is read against it, not against the rings)
  dot(c, c.bodyBg, cx, cy, r * 0.79)
  figure(c, s.value, cx - r * 0.66, cy - 100, r * 1.32, 200, { size: oneLine(s.value, r * 1.32, 180), align: 'center', weight: 800, tracking: -4 })
  const x = cx + r + 90, w = c.W - pw - (pw ? 70 : c.M) - x
  const y = s.title ? titleText(c, s.title, c.M, c.M - 14, c.W - pw - 60 - c.M, { size: 58, weight: 800, tracking: -1.5, maxH: 130 }) : c.M
  const top = Math.max(y + 60, cy - r + 10), n = s.context.length
  const yy = stack(c, [{ t: s.label, role: 'subtitle', size: 32, o: { weight: 700, color: inkOf(lime(c), c.bodyBg) } }], x, top, w, 230) + 34
  if (!n) return
  const rs = rows(n, (i) => textNeed(c, 'body', [para(s.context[i]!)], w * 0.95, 23) + 12, yy, c.bottom + 20 - yy, { gap: 24, maxGap: 34 })
  s.context.forEach((t, i) => { shape(c, rule(c), x, rs[i]!.y - 12, w, 2, { decorative: true }); words(c, t, x, rs[i]!.y, w, rs[i]!.h, { size: 23, color: quiet(c) }) })
}
/** the plans as app cards: an icon tile, the name, the price in a pill, the features ticked; the recommended one in lime and taller */
function pricing(c: Ctx, s: C<'pricing'>) {
  const n = s.tiers.length, y0 = head(c, s.title) + 60, g = 30, cw = (inner(c) - g * (n - 1)) / n, nh = s.note ? 64 : 0, bottom = c.bottom + 34 - nh, p = n > 3 ? 32 : 46
  s.tiers.forEach((t, i) => {
    const f = t.featured ? lime(c) : panel(c, 0.1), on = t.featured ? onBg(c, f) : ink(c), x = c.M + i * (cw + g), y = y0 + (t.featured ? 0 : 34), h = bottom - y, ic = t.featured ? on : [clay(c), bone(c), lime(c)][i % 3]!
    shape(c, f, x, y, cw, h, { radius: 56, animate: 'card' })
    shape(c, ic, x + p, y + 42, 84, 84, { radius: 24, decorative: true })
    slice(c, onBg(c, ic), x + p + 42, y + 84, 24, 0, 90 * (i + 1) - 0.1)
    heading(c, t.name, x + p + 108, y + 42, cw - 2 * p - 108, 84, { size: 34, weight: 800, color: on, valign: 'middle' })
    figure(c, t.price, x + p, y + 146, cw - 2 * p, 104, { size: oneLine(t.price, cw - 2 * p, 88), color: on, weight: 800, tracking: -2 })
    if (t.period) small(c, t.period, x + p, y + 252, cw - 2 * p, 38, { size: 21, color: t.featured ? on : quiet(c) })
    const fy = y + 316, m = t.features.length, size = n > 3 ? 20 : 24, rs = rows(m, (k) => textNeed(c, 'body', [para(t.features[k]!)], (cw - 2 * p - 42) * 0.96, size) + 10, fy, y + h - 36 - fy, { gap: 10, maxGap: 22 })
    shape(c, mix(f, on, 0.25), x + p, y + 298, cw - 2 * p, 2, { decorative: true })
    t.features.forEach((q, k) => { dot(c, t.featured ? on : lime(c), x + p + 10, rs[k]!.y + 21, 8); words(c, q, x + p + 42, rs[k]!.y, cw - 2 * p - 42, rs[k]!.h, { size, color: on, min: 15 }) })
  })
  if (s.note) small(c, s.note, c.M, bottom + 14, inner(c), nh - 14, { size: 20, color: quiet(c), valign: 'middle' })
}
/** the table on one soft panel, the header row in lime, our own column (the last) marked when a row is a total */
function table(c: Ctx, s: C<'table'>) {
  const y0 = head(c, s.title) + 50, f = lime(c), mk = markCell(s), last = s.header.length - 1
  nativeTable(c, s, c.M, y0, inner(c), c.bottom + 20 - y0, { headerFill: f, headerColor: onBg(c, f), altRowFill: panel(c, 0.06), textColor: ink(c), borderColor: rule(c), firstWeight: 1.7, max: 36, lift: 0, highlights: mk ? [{ ...mk, fill: mix(c.bodyBg, f, 0.3) }] : last > 1 ? s.rows.slice(0, 8).map((_, row) => ({ row, column: 1, fill: mix(c.bodyBg, f, 0.2) })) : [] })
}
/** how it is built: each layer a rounded sheet set into the one before, its parts as pills */
function architecture(c: Ctx, s: C<'architecture'>) {
  const n = s.layers.length, y0 = head(c, s.title) + 50, nh = s.note ? 66 : 0, g = 18, H = (c.bottom + 30 - nh - y0 - g * (n - 1)) / n, fills = [lime(c), bone(c), clay(c), panel(c, 0.2)]
  s.layers.forEach((l, i) => {
    const inset = i * 0, x = c.M + inset, y = y0 + i * (H + g), f = fills[i % 4]!, on = onBg(c, f), lw = 380, m = l.items.length
    shape(c, panel(c, 0.08), x, y, inner(c), H, { radius: Math.min(56, H / 2), animate: 'card' })
    shape(c, f, x, y, lw, H, { radius: Math.min(56, H / 2) })
    heading(c, l.name, x + 44, y + 8, lw - 80, H - 16, { size: 32, weight: 800, color: on, valign: 'middle' })
    const px = x + lw + 30, pg = 16, pw = (inner(c) - lw - 60 - pg * (m - 1)) / m, ph = Math.min(96, H - 36)
    l.items.forEach((it, k) => { const ix = px + k * (pw + pg), iy = y + (H - ph) / 2, pf = panel(c, 0.17); shape(c, pf, ix, iy, pw, ph, { radius: ph / 2, stroke: f, strokeWidth: 3 }); words(c, it, ix + 20, iy, pw - 40, ph, { size: 22, weight: 600, align: 'center', valign: 'middle', color: ink(c) }) })
  })
  if (s.note) small(c, s.note, c.M, c.bottom + 30 - nh + 16, inner(c), nh - 16, { size: 20, color: quiet(c), valign: 'middle' })
}
/** the releases as cards on a shelf: the version large in its colour, the headline, what it brings; the first one live (filled) */
function roadmap(c: Ctx, s: C<'roadmap'>) {
  const n = s.phases.length, y0 = head(c, s.title) + 60, g = 26, cw = (inner(c) - g * (n - 1)) / n, H = Math.min(590, c.bottom + 30 - y0), cols = [lime(c), clay(c), bone(c)]
  s.phases.forEach((p, i) => {
    const x = c.M + i * (cw + g), col = cols[i % 3]!, f = i ? panel(c, 0.09) : col, on = i ? ink(c) : onBg(c, f), pd = n > 4 ? 30 : 42
    shape(c, f, x, y0, cw, H, { radius: 52, animate: 'card' })
    figure(c, p.label, x + pd, y0 + 34, cw - 2 * pd, 100, { size: oneLine(p.label, cw - 2 * pd, 78), weight: 800, tracking: -2, color: i ? inkOf(col, f) : on, animate: false })
    for (let k = 0; k < n; k++) shape(c, k <= i ? (i ? col : on) : mix(f, on, 0.2), x + pd + k * ((cw - 2 * pd + 8) / n), y0 + 156, (cw - 2 * pd + 8) / n - 8, 10, { radius: 5, decorative: true })
    stack(c, [{ t: p.heading, role: 'heading', size: 34, o: { weight: 800 } }, ...p.bullets.map((b, k): Block => ({ t: b, size: 24, gap: k ? 12 : 18 }))], x + pd, y0 + 200, cw - 2 * pd, H - 236, { color: on })
  })
}
/** two phones side by side in outline: the others' way on a dim screen, ours on a lit one */
function comparison(c: Ctx, s: C<'comparison'>) {
  const y0 = head(c, s.title) + 50, g = 40, cw = (inner(c) - g) / 2
  ;[s.left, s.right].forEach((d, i) => {
    const x = c.M + i * (cw + g), f = i ? lime(c) : panel(c, 0.1), on = i ? onBg(c, f) : ink(c), n = d.bullets.length, size = n > 4 ? 22 : 27, y = y0 + (i ? 0 : 60)
    shape(c, f, x, y, cw, c.H - y + 80, { radius: 80, animate: 'card', decorative: true })
    shape(c, '#050604', x + cw / 2 - 90, y + 26, 180, 40, { radius: 20, decorative: true })
    heading(c, d.heading, x + 64, y + 88, cw - 128, 76, { size: 40, weight: 800, color: on, valign: 'middle' })
    const rs = rows(n, (k) => textNeed(c, 'body', [para(d.bullets[k]!)], (cw - 180) * 0.97, size) + 12, y + 188, c.H - 50 - y - 188, { gap: 14, maxGap: 34 })
    d.bullets.forEach((b, k) => { dot(c, i ? on : clay(c), x + 76, rs[k]!.y + 24, 9); words(c, b, x + 112, rs[k]!.y, cw - 180, rs[k]!.h, { size, color: on }) })
  })
}

export const SET: R5Set = {
  variants: {
    'title-body': { 'pkt-notes': { draw: body, fits: wide } },
    pillars: { 'pkt-rising': { draw: pillars, fits: wide } },
    'split-image-text': { 'pkt-callouts': { draw: split, fits: wide } },
    process: { 'pkt-flow': { draw: process, fits: wide } },
    metrics: { 'pkt-widgets': { draw: metrics, fits: wide } },
    chart: { 'pkt-widget-chart': { draw: chart, fits: wide } },
    'big-number': { 'pkt-ring': { draw: big, own: true, fits: wide } },
    pricing: { 'pkt-app-cards': { draw: pricing, fits: wide } },
    table: { 'pkt-versus': { draw: table, fits: wide } },
    architecture: { 'pkt-sheets': { draw: architecture, fits: wide } },
    roadmap: { 'pkt-releases': { draw: roadmap, fits: wide } },
    comparison: { 'pkt-screens': { draw: comparison, fits: wide } },
  },
  covers: { 'pkt-cover': { draw: cover, fits: wide } },
}
