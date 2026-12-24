import { chartInks, dot, figure, heading, ink, inkOf, inner, isPie, keyFigure, labelled, markCell, mix, nativeChart, nativeTable, onBg, oneLine, pal, para, parts, quietOn, reading, rows, seg, shape, slice, slidePicture, small, solid, splitPicture, stack, text, textNeed, titleText, wide, words, type Block, type C, type Ctx, type Cover, type Pt, type R5Set } from './kit'

/**
 * Round 18, Technology & Architecture (dark, 2026-12-24): AGENT LOOP  agl-*  AI agents explained by the thing that makes them agents: the loop.
 *  · a ring broken into arcs with arrowheads: whole on the process slide with a step on each arc, cropped by the edge on the cover, a thin orbit on the quiet slides; the system is drawn
 *    as connected nodes, guardrails as rings inside rings, growing autonomy as growing discs.
 *  · deep petrol ground, ice blue for what the machine does, apricot for what people do.
 * Every word and figure comes from the slide's own content. All need a wide (16:9) canvas; elsewhere the slide type's default is used.
 */
const ice = (c: Ctx) => solid(pal(c).primary)
const warm = (c: Ctx) => solid(pal(c).accent)
const panel = (c: Ctx, f = 0.08) => mix(c.bodyBg, pal(c).primary, f)
const quiet = (c: Ctx) => quietOn(c, panel(c, 0.14), 0.26)
const rule = (c: Ctx) => mix(c.bodyBg, pal(c).primary, 0.3)
/** one arc of the loop with its arrowhead: from a0 to a1 (degrees clockwise from twelve) */
function arc(c: Ctx, cx: number, cy: number, r: number, a0: number, a1: number, th: number, color: string, z?: number) {
  const head = (th * 2.1 * 180) / (Math.PI * r)
  slice(c, color, cx, cy, r, a0, a1 - head * 0.9, { hole: (r - th) / r, ...(z !== undefined ? { z } : {}) })
  const at = (deg: number, rr: number): Pt => { const a = ((deg - 90) * Math.PI) / 180; return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr] }
  const m = r - th / 2, pts = [at(a1 - head, m - th * 1.45), at(a1, m), at(a1 - head, m + th * 1.45)]
  const x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0])), y0 = Math.min(...pts.map((p) => p[1])), y1 = Math.max(...pts.map((p) => p[1]))
  shape(c, color, x0, y0, x1 - x0, y1 - y0, { shape: 'polygon', points: pts.map(([x, y]): [number, number] => [(x - x0) / (x1 - x0), (y - y0) / (y1 - y0)]), decorative: true, ...(z !== undefined ? { z } : {}) })
}
/** the loop: n arcs with gaps between them, `lit` one in apricot */
function loop(c: Ctx, cx: number, cy: number, r: number, th: number, n: number, lit = -1, z?: number, from = 0) {
  const gap = Math.max(5, (th * 1.5 * 180) / (Math.PI * r))
  for (let i = 0; i < n; i++) arc(c, cx, cy, r, from + (360 / n) * i + gap / 2, from + (360 / n) * (i + 1) - gap / 2, th, i === lit ? warm(c) : ice(c), z)
}
/** a thin orbit with one body on it, cropped by the top right corner of a quiet slide */
function orbit(c: Ctx, at = 225) {
  const cx = c.W - 40, cy = -20, r = 210
  shape(c, 'none', cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', stroke: rule(c), strokeWidth: 3, decorative: true })
  const a = ((at - 90) * Math.PI) / 180
  dot(c, warm(c), cx + Math.cos(a) * r, cy + Math.sin(a) * r, 15)
}
const head = (c: Ctx, t: string, w = inner(c) - 240, size = 60) => titleText(c, t, c.M, c.M - 14, w, { size, weight: 700, tracking: -1 })

// ═══ COVERS ═══
function cover(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout, ps = parts(s.subtitle), end = kind === 'thank-you'
  if (kind === 'section-divider') {
    loop(c, c.W - 260, c.H / 2, 640, 46, 4, 1)
    dot(c, warm(c), c.W - 260, c.H / 2, 60)
    stack(c, [{ t: s.title, role: 'title', size: 116, o: { weight: 700, tracking: -3, lineHeight: 1.04 } }, { t: s.subtitle, role: 'subtitle', size: 30, gap: 24, o: { color: quiet(c), weight: 400 } }], c.M, c.M, 900, c.H - 2 * c.M, { valign: 'middle' })
    return
  }
  // the picture inside the loop: a round window, the ring of arcs round it running off the slide
  const cx = end ? 446 : 1446, cy = end ? c.H / 2 : 556, r = end ? 566 : 592, pr = r - 126
  if (!slidePicture(c, cx - pr, cy - pr, 2 * pr, 2 * pr, { clip: 'circle' })) { dot(c, panel(c, 0.16), cx, cy, pr); dot(c, panel(c, 0.3), cx, cy, pr * 0.6); dot(c, ice(c), cx, cy, pr * 0.2) }
  loop(c, cx, cy, r, 44, 4, end ? 0 : 3, undefined, end ? 20 : 12)
  if (end) {
    const x = cx + r + 96, w = c.W - c.M - x, rh = 92, fh = ps.length * rh
    text(c, 'title', [para(s.title)], x, c.M, w, c.bottom + 10 - fh - 50 - c.M, 92, { weight: 700, tracking: -2.5, lineHeight: 1.05, valign: 'middle', min: 44, color: ink(c), uppercase: false })
    ps.forEach((p, i) => { const y = c.bottom + 10 - fh + i * rh, m = labelled(p); shape(c, rule(c), x, y, w, 2, { decorative: true }); if (m) { small(c, m.label, x, y, 190, rh, { size: 20, valign: 'middle', weight: 600, color: inkOf(warm(c), c.bodyBg) }); words(c, m.value, x + 200, y, w - 200, rh, { size: 23, valign: 'middle', weight: 600, min: 18 }) } else words(c, p, x, y, w, rh, { size: 23, valign: 'middle', weight: 600 }) })
    return
  }
  const [lead, ...foot] = ps, w = cx - r - c.M - 48
  stack(c, [{ t: s.title, role: 'title', size: 112, o: { weight: 700, tracking: -3.5, lineHeight: 1.03 } }, { t: lead, role: 'subtitle', size: 28, gap: 28, o: { color: quiet(c), weight: 400 } }], c.M, c.M, Math.max(660, w), 740)
  if (foot.length) { dot(c, warm(c), c.M + 10, c.bottom - 24, 10); small(c, foot.join('  ·  '), c.M + 38, c.bottom - 60, 700, 72, { size: 21, weight: 600, valign: 'middle' }) }
}

// ═══ CONTENT ═══
/** the short version: the points down an open bracket of the loop, the first one large */
function body(c: Ctx, s: C<'title-body'>) {
  const n = s.bullets.length, cx = -250, cy = c.H / 2, r = 900
  slice(c, ice(c), cx, cy, r, 48, 132, { hole: 0.955 })
  titleText(c, s.title, c.M, 330, 450, { size: 66, weight: 700, tracking: -1.5, maxH: 440 })
  const size = n > 4 ? 23 : 28, y0 = 90, H = c.H - 180
  const need = s.bullets.map((b) => textNeed(c, 'body', [para(b)], 1000, size) + 20), tot = need.reduce((a, b) => a + b, 0), k = Math.min(1, H / tot), ex = Math.max(0, (H - tot) / n)
  let y = y0
  s.bullets.forEach((b, i) => {
    const h = need[i]! * k + ex, my = y + h / 2, dy = my - cy, rx = cx + Math.sqrt(Math.max(0, (r - 20) ** 2 - dy * dy))
    dot(c, i ? c.bodyBg : warm(c), rx, my, 24, { stroke: i ? ice(c) : c.bodyBg, strokeWidth: 8 })
    words(c, b, rx + 70, y, c.W - c.M - rx - 70, h, { size, weight: i ? 400 : 700, valign: 'middle' })
    y += h
  })
}
/** what it was and what it is now: a straight line that stops over the left column, the loop over the right one */
function comparison(c: Ctx, s: C<'comparison'>) {
  const y0 = head(c, s.title, inner(c)) + 50, g = 60, cw = (inner(c) - g) / 2, H = c.bottom + 26 - y0, gh = 170
  ;[s.left, s.right].forEach((d, i) => {
    const x = c.M + i * (cw + g), f = i ? panel(c, 0.16) : panel(c, 0.05), n = d.bullets.length, size = n > 4 ? 21 : 30, my = y0 + 40 + gh / 2
    shape(c, f, x, y0, cw, H, { radius: 14, animate: 'card', ...(i ? {} : { stroke: rule(c), strokeWidth: 2 }) })
    if (i) { loop(c, x + 136, my, 82, 15, 3, 1) } else { const col = mix(f, ink(c), 0.5); dot(c, col, x + 66, my, 16); seg(c, [x + 66, my], [x + 196, my], col, 8); shape(c, col, x + 196, my - 22, 32, 44, { shape: 'polygon', points: [[0, 0], [1, 0.5], [0, 1]], decorative: true }) }
    heading(c, d.heading, x + 270, y0 + 40, cw - 310, gh, { size: 42, weight: 700, valign: 'middle' })
    const top = y0 + gh + 70, rs = rows(n, (k) => textNeed(c, 'body', [para(d.bullets[k]!)], (cw - 130) * 0.97, size) + 12, top, y0 + H - 34 - top, { gap: 12, maxGap: 54 })
    d.bullets.forEach((b, k) => { dot(c, i ? warm(c) : rule(c), x + 60, rs[k]!.y + 23, 9); words(c, b, x + 92, rs[k]!.y, cw - 130, rs[k]!.h, { size }) })
  })
}
/** THE loop: the ring in the middle, an arc per step, each step's words beside its own arc */
function process(c: Ctx, s: C<'process'>) {
  const n = s.steps.length, y1 = titleText(c, s.title, c.M, c.M - 14, 560, { size: 56, weight: 700, tracking: -1, maxH: 250 })
  const cx = c.W / 2, cy = c.H / 2 + 20, r = 330, th = 56, from = 0
  loop(c, cx, cy, r, th, n, n - 1, undefined, from)
  dot(c, panel(c, 0.12), cx, cy, r - th - 46)
  slice(c, warm(c), cx, cy, 70, 0, 359.9, { hole: 0.72 })
  dot(c, ice(c), cx, cy, 26)
  const mid = (i: number) => from + (360 / n) * (i + 0.5), side = (i: number) => (mid(i) < 180 ? 1 : -1)
  const right = s.steps.map((_, i) => i).filter((i) => side(i) > 0), left = s.steps.map((_, i) => i).filter((i) => side(i) < 0).reverse()
  const place = (list: number[], sd: 1 | -1) => {
    const top = sd < 0 ? Math.max(150, y1 + 40) : 110, H = c.bottom + 40 - top, h = H / Math.max(1, list.length)
    list.forEach((i, k) => {
      const p = s.steps[i]!, a = ((mid(i) - 90) * Math.PI) / 180, px = cx + Math.cos(a) * (r - th / 2), py = cy + Math.sin(a) * (r - th / 2), x = sd > 0 ? cx + r + 110 : c.M, w = sd > 0 ? c.W - c.M - x : cx - r - 110 - c.M
      const f = i === n - 1 ? warm(c) : ice(c)
      const bl: Block[] = [{ t: p.label, role: 'heading', size: 38, o: { weight: 700, color: inkOf(f, c.bodyBg) } }, { t: p.detail, size: 25, gap: 6 }]
      const y = Math.max(top, Math.min(top + H - h, top + k * h))
      const ny = Math.max(y + 40, Math.min(y + h - 60, py)), nx = sd > 0 ? x - 34 : x + w + 34
      seg(c, [px, py], [nx, ny], rule(c), 3)
      shape(c, f, px - 32, py - 32, 64, 64, { shape: 'ellipse', stroke: c.bodyBg, strokeWidth: 8 })
      text(c, 'metric', [para(String(i + 1))], px - 32, py - 32, 64, 64, 30, { align: 'center', valign: 'middle', weight: 700, color: onBg(c, f), min: 20, animate: false, lineHeight: 1 })
      const sy = Math.max(y, Math.min(y + h - 230, ny - 36))
      stack(c, bl, x, sy, w, y + h - sy - 10)
    })
  }
  place(right, 1); place(left, -1)
}
/** the system as connected nodes: a row per layer, every node tied to the layer above through one junction; the first layer in ice blue */
function architecture(c: Ctx, s: C<'architecture'>) {
  const n = s.layers.length, y0 = head(c, s.title, inner(c)) + 44, nh = s.note ? 70 : 0, H = c.bottom + 26 - nh - y0, lw = 290, x0 = c.M + lw, w = c.W - c.M - x0, rh = H / n, bh = Math.min(118, rh - 56), cx = x0 + w / 2
  const cyOf = (i: number) => y0 + rh * i + bh / 2, line = rule(c)
  s.layers.forEach((l, i) => {
    const m = l.items.length, g = 26, bw = Math.min(430, (w - g * (m - 1)) / m), xs = l.items.map((_, k) => cx - (m * bw + (m - 1) * g) / 2 + k * (bw + g)), cy = cyOf(i)
    if (i) {
      const jy = (cyOf(i - 1) + cy) / 2
      shape(c, line, Math.min(cx, xs[0]! + bw / 2) - 2, jy - 2, Math.max(4, Math.abs(xs[m - 1]! - xs[0]!) + 4), 4, { decorative: true, z: -30 })
      xs.forEach((x) => shape(c, line, x + bw / 2 - 2, jy, 4, cy - jy, { decorative: true, z: -30 }))
      const p = s.layers[i - 1]!.items.length, pg = 26, pw = Math.min(430, (w - pg * (p - 1)) / p), px0 = cx - (p * pw + (p - 1) * pg) / 2
      for (let k = 0; k < p; k++) shape(c, line, px0 + k * (pw + pg) + pw / 2 - 2, cyOf(i - 1), 4, jy - cyOf(i - 1), { decorative: true, z: -30 })
      const lo = Math.min(px0 + pw / 2, xs[0]! + bw / 2), hi = Math.max(px0 + (p - 1) * (pw + pg) + pw / 2, xs[m - 1]! + bw / 2)
      shape(c, line, lo - 2, jy - 2, hi - lo + 4, 4, { decorative: true, z: -30 })
      dot(c, warm(c), cx, jy, 10)
    }
    heading(c, l.name, c.M, cy - bh / 2, lw - 30, bh, { size: 28, valign: 'middle', weight: 600, color: i ? ink(c) : inkOf(ice(c), c.bodyBg) })
    l.items.forEach((it, k) => { const f = i ? panel(c, 0.16) : ice(c); shape(c, f, xs[k]!, cy - bh / 2, bw, bh, { radius: 14, animate: 'card', ...(i ? { stroke: line, strokeWidth: 2 } : {}) }); words(c, it, xs[k]! + 22, cy - bh / 2, bw - 44, bh, { size: 25, weight: 600, align: 'center', valign: 'middle', color: i ? ink(c) : onBg(c, f) }) })
  })
  if (s.note) small(c, s.note, c.M, c.bottom + 26 - nh + 16, inner(c), nh - 16, { size: 21, color: quiet(c), valign: 'middle' })
}
/** the picture in a round window at the right, whole, inside the loop; the points at the left, each on a thin rule */
function split(c: Ctx, s: C<'split-image-text'>) {
  const d = 800, px = c.W - 30 - d, cy = c.H / 2
  splitPicture(c, s, px, cy - d / 2, d, d, { clip: 'circle' })
  arc(c, px + d / 2, cy, d / 2 + 62, 196, 316, 30, warm(c)); arc(c, px + d / 2, cy, d / 2 + 62, 324, 436, 30, ice(c)); arc(c, px + d / 2, cy, d / 2 + 62, 84, 188, 30, ice(c))
  const w = 900, y1 = titleText(c, s.title, c.M, c.M - 14, w, { size: 62, weight: 700, tracking: -1.5, maxH: 230 }) + 60, n = s.bullets.length
  const rs = rows(n, (i) => textNeed(c, 'body', [para(s.bullets[i]!)], (w - 20) * 0.97, 28) + 12, y1, c.bottom + 20 - y1, { gap: 34, maxGap: 64 })
  s.bullets.forEach((b, i) => { shape(c, i ? rule(c) : warm(c), c.M, rs[i]!.y - (i ? rs[i]!.gap / 2 : 26), i ? w - 60 : 90, i ? 2 : 6, { decorative: true }); words(c, b, c.M, rs[i]!.y, w - 60, rs[i]!.h, { size: 28, weight: i ? 400 : 600 }) })
}
/** the share a figure stands for, when it is a percentage */
const share = (v: string) => { const m = v.replace(/\s/g, '').match(/^(\d+(?:\.\d+)?)%$/); return m ? Math.min(100, Number(m[1])) / 100 : undefined }
/** the figures in open rings side by side: a percentage fills its ring, any other figure gets the whole ring as an outline */
function metrics(c: Ctx, s: C<'metrics'>) {
  orbit(c)
  const n = s.metrics.length, y0 = head(c, s.title) + 60, g = 50, cw = (inner(c) - g * (n - 1)) / n, r = Math.min(cw / 2 - 8, 245), th = 24
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + g), cx = x + r, cy = y0 + r, p = share(m.value), col = i ? ice(c) : warm(c)
    slice(c, panel(c, 0.22), cx, cy, r, 0, 359.9, { hole: (r - th) / r })
    if (p !== undefined) slice(c, col, cx, cy, r, 0, Math.max(4, Math.min(359.9, p * 360)), { hole: (r - th) / r })
    else shape(c, 'none', cx - r + 1, cy - r + 1, 2 * r - 2, 2 * r - 2, { shape: 'ellipse', stroke: col, strokeWidth: 5, decorative: true })
    dot(c, c.bodyBg, cx, cy, r - th - 6)
    figure(c, m.value, cx - r + 44, cy - 70, 2 * r - 88, 140, { size: oneLine(m.value, 2 * r - 100, 124), align: 'center', weight: 700, tracking: -2 })
    stack(c, [{ t: m.label, role: 'heading', size: 32 }, { t: m.detail, size: 24, gap: 6, o: { color: quiet(c) } }], x, y0 + 2 * r + 44, cw, c.bottom + 20 - y0 - 2 * r - 44)
  })
}
/** the chart on the open ground; the figure and the takeaway in a column at the left, tied to it by a rule */
function chart(c: Ctx, s: C<'chart'>) {
  const y0 = head(c, s.title, inner(c), 56) + 50, H = c.bottom + 26 - y0, lw = 470, x = c.M + lw + 70, kf = keyFigure(s)
  shape(c, warm(c), c.M, y0 + 8, 6, H - 16, { decorative: true })
  const bl: Block[] = kf ? [{ t: reading(s, kf.value), role: 'metric', size: oneLine(reading(s, kf.value), lw - 50, 130), o: { weight: 700 } }, { t: kf.label, role: 'heading', size: 26, gap: 4, o: { color: inkOf(warm(c), c.bodyBg), weight: 600 } }, { t: s.takeaway, size: 27, gap: 40 }] : [{ t: s.takeaway, size: 28 }]
  stack(c, bl, c.M + 44, y0 + 10, lw - 44, H - 20)
  nativeChart(c, s, x, y0, c.W - c.M - x, H, chartInks(c, isPie(s) ? s.labels.length : s.series.length, s.chartType === 'bar' && s.series.length === 1 ? [mix(c.bodyBg, ice(c), 0.42), warm(c)] : [ice(c), warm(c), mix(ice(c), ink(c), 0.6)]), { highlightLast: true })
}
/** the guardrails as rings inside rings at the left, the innermost lit; each ring named at the right on its own line */
function pillars(c: Ctx, s: C<'pillars'>) {
  const n = s.pillars.length, R = 400, cx = c.M + R, cy = c.H / 2 + 60, y1 = head(c, s.title, inner(c))
  const rad = (i: number) => R * (1 - (i * 0.78) / n), x = cx + R + 130, w = c.W - c.M - x, top = y1 + (s.intro ? 0 : 30)
  s.pillars.forEach((_, i) => dot(c, i === n - 1 ? warm(c) : mix(c.bodyBg, pal(c).primary, 0.1 + (i * 0.3) / Math.max(1, n - 1)), cx, cy, rad(i), { stroke: i === n - 1 ? c.bodyBg : rule(c), strokeWidth: i === n - 1 ? 0.5 : 3 }))
  let y = top + 20
  if (s.intro) { const h = Math.min(120, textNeed(c, 'body', [para(s.intro)], w, 24) + 10); words(c, s.intro, x, y, w, h, { size: 24, color: quiet(c) }); y += h + 30 }
  const rh = (c.bottom + 26 - y) / n
  s.pillars.forEach((p, i) => {
    const ry = y + i * rh, ly = ry + 32, k = (rad(i) + (i < n - 1 ? rad(i + 1) : 0)) / 2
    const dy = Math.max(-k * 0.9, Math.min(k * 0.9, ly - cy)), px = i < n - 1 ? cx + Math.sqrt(k * k - dy * dy) : cx
    const col = i === n - 1 ? warm(c) : ice(c), py = i < n - 1 ? cy + dy : cy
    dot(c, i === n - 1 ? c.bodyBg : col, px, py, 9)
    if (i < n - 1) seg(c, [px, py], [x - 60, ly], mix(c.bodyBg, ink(c), 0.55), 3)
    dot(c, col, x - 46, ly, 14)
    stack(c, [{ t: p.heading, role: 'heading', size: 36 }, { t: p.detail, size: 25, gap: 6, o: { color: quiet(c) } }], x, ry + 6, w, rh - 16)
  })
}
/** the permissions: ruled rows on the ground, the header in ice blue, the last column (who decides) warmed */
function table(c: Ctx, s: C<'table'>) {
  orbit(c, 205)
  const y0 = head(c, s.title) + 60, f = panel(c, 0.26), mk = markCell(s), last = s.header.length - 1
  nativeTable(c, s, c.M, y0, inner(c), c.bottom + 20 - y0, { headerFill: f, headerColor: onBg(c, f), altRowFill: panel(c, 0.05), textColor: ink(c), borderColor: rule(c), firstWeight: 1.7, max: 36, lift: 0.1, highlights: mk ? [{ ...mk, fill: mix(c.bodyBg, warm(c), 0.3) }] : s.rows.map((_, row) => ({ row, column: last, fill: mix(c.bodyBg, warm(c), 0.16) })) })
}
/** the four cases round an axis cross with a disc in the middle: the first case lit, the axes named at their ends */
function matrix(c: Ctx, s: C<'matrix'>) {
  const y0 = head(c, s.title, inner(c), 54) + 40, by = s.xLabel ? 50 : 0, lx = s.yLabel ? 56 : 0, x0 = c.M + lx, w = c.W - c.M - x0, h = c.bottom + 34 - by - y0, cw = w / 2, ch = h / 2, line = mix(c.bodyBg, ink(c), 0.5)
  s.quadrants.forEach((q, i) => {
    const x = x0 + (i % 2) * cw, y = y0 + (i > 1 ? ch : 0), lit = i === 0, f = lit ? ice(c) : panel(c, [0, 0.12, 0.12, 0.05][i]!), on = lit ? onBg(c, f) : ink(c)
    shape(c, f, x + (i % 2 ? 6 : 0), y + (i > 1 ? 6 : 0), cw - 6, ch - 6, { radius: 14, animate: 'card' })
    const inR = i % 2 ? 90 : 44
    stack(c, [{ t: q.heading, role: 'heading', size: 33, o: { weight: 700 } }, ...q.bullets.map((b, k): Block => ({ t: b, size: q.bullets.length > 2 ? 21 : 25, gap: k ? 6 : 12 }))], x + inR, y + (i > 1 ? 44 : 34), cw - inR - (i % 2 ? 40 : 90), ch - 80, { color: on, valign: 'middle' })
  })
  dot(c, c.bodyBg, x0 + cw, y0 + ch, 56); loop(c, x0 + cw, y0 + ch, 40, 8, 3, 1)
  if (s.xLabel) { small(c, s.xLabel, x0, c.bottom - 6, w, 40, { size: 20, align: 'center', valign: 'middle', weight: 600, color: quiet(c) }); shape(c, line, x0, c.bottom + 40, w, 2, { decorative: true }); shape(c, line, x0 + w - 12, c.bottom + 32, 14, 18, { shape: 'polygon', points: [[0, 0], [1, 0.5], [0, 1]], decorative: true }) }
  if (s.yLabel) { small(c, s.yLabel, c.M + 14 - h / 2, y0 + h / 2 - 20, h, 40, { size: 20, align: 'center', valign: 'middle', weight: 600, rotation: -90, color: quiet(c) }); shape(c, line, c.M + 42, y0, 2, h, { decorative: true }); shape(c, line, c.M + 34, y0 - 2, 18, 14, { shape: 'polygon', points: [[0, 1], [0.5, 0], [1, 1]], decorative: true }) }
}
/** one figure at the left over the ground, the picture full height at the right behind a cropped loop */
function big(c: Ctx, s: C<'big-number'>) {
  const has = !!c.photo, px = 1200
  if (has) slidePicture(c, px, 0, c.W - px, c.H)
  loop(c, has ? px : c.W - 300, c.H + 40, has ? 330 : 560, 40, 4, 0, undefined, 30)
  const w = has ? px - c.M - 90 : 1050
  const y = s.title ? titleText(c, s.title, c.M, c.M - 14, w, { size: 54, weight: 700, tracking: -1, maxH: 130 }) : c.M
  figure(c, s.value, c.M - 6, y + 24, w, 290, { size: oneLine(s.value, w, 290), weight: 700, tracking: -8, color: inkOf(warm(c), c.bodyBg) })
  const yy = stack(c, [{ t: s.label, role: 'subtitle', size: 32, o: { weight: 600 } }], c.M, y + 336, w, 130) + 36, n = s.context.length, tw = has ? 700 : w - 200
  const rs = rows(n, (i) => textNeed(c, 'body', [para(s.context[i]!)], (tw - 40) * 0.96, 25) + 10, yy, c.bottom + 30 - yy, { gap: 14, maxGap: 30 })
  s.context.forEach((t, i) => { dot(c, ice(c), c.M + 9, rs[i]!.y + 23, 8); words(c, t, c.M + 40, rs[i]!.y, tw - 40, rs[i]!.h, { size: 25 }) })
}
/** growing autonomy: a disc per phase, each larger than the last, standing on one line; what changes under each */
function roadmap(c: Ctx, s: C<'roadmap'>) {
  const n = s.phases.length, y0 = head(c, s.title, n > 4 ? inner(c) : 1200), g = 36, cw = (inner(c) - g * (n - 1)) / n, R = Math.min(cw / 2, 190), base = y0 + 40 + 2 * R
  shape(c, rule(c), c.M, base, inner(c), 3, { decorative: true })
  s.phases.forEach((p, i) => {
    const x = c.M + i * (cw + g), r = R * (0.42 + (0.58 * i) / Math.max(1, n - 1)), last = i === n - 1, f = last ? warm(c) : solid(mix(c.bodyBg, pal(c).primary, 0.3 + (0.6 * i) / n)), cx = x + r
    shape(c, f, cx - r, base - 2 * r, 2 * r, 2 * r, { shape: 'ellipse', animate: 'card' })
    dot(c, onBg(c, f), cx, base - r, Math.max(7, r * 0.09))
    stack(c, [{ t: p.label, role: 'caption', size: 22, o: { weight: 700, color: inkOf(last ? warm(c) : ice(c), c.bodyBg) } }, { t: p.heading, role: 'heading', size: 35, gap: 2 }, ...p.bullets.map((b, k): Block => ({ t: b, size: 24, gap: k ? 8 : 12, o: { color: quiet(c) } }))], x, base + 32, cw - 6, c.bottom + 30 - base - 32)
  })
}

export const SET: R5Set = {
  variants: {
    'title-body': { 'agl-bracket': { draw: body, fits: wide } },
    comparison: { 'agl-line-loop': { draw: comparison, fits: wide } },
    process: { 'agl-loop': { draw: process, fits: wide } },
    architecture: { 'agl-nodes': { draw: architecture, fits: wide } },
    'split-image-text': { 'agl-window': { draw: split, fits: wide } },
    metrics: { 'agl-rings': { draw: metrics, fits: wide } },
    chart: { 'agl-tied': { draw: chart, fits: wide } },
    pillars: { 'agl-shells': { draw: pillars, fits: wide } },
    table: { 'agl-rights': { draw: table, fits: wide } },
    matrix: { 'agl-cases': { draw: matrix, fits: wide } },
    'big-number': { 'agl-figure': { draw: big, own: true, fits: wide } },
    roadmap: { 'agl-growing': { draw: roadmap, fits: wide } },
  },
  covers: { 'agl-cover': { draw: cover, fits: wide } },
}
