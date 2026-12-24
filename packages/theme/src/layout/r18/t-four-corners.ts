import { chartInks, dot, figure, heading, ink, inkOf, inner, isDarkBg, isPie, keyFigure, labelled, markCell, mix, nativeChart, nativeTable, onBg, oneLine, pal, para, parts, quietOn, reading, rows, shape, slice, slidePicture, small, solid, splitPicture, stack, text, textNeed, titleText, wide, words, type Block, type C, type Ctx, type Cover, type R5Set } from './kit'

/**
 * Round 18, Business & Strategy (FREE, 2026-12-24): FOUR CORNERS (light)  fcn-*  a SWOT analysis built from one figure: a disc cut in four.
 *  · the four colours always mean the same thing (first, second, third, fourth quarter), so a reader follows an idea from the SWOT itself to the plan that answers it.
 *  · the cover is a round picture on four flat tiles; the SWOT is the whole slide; the roadmap fills the disc a quarter at a time.
 * Every word and figure comes from the slide's own content. All need a wide (16:9) canvas; elsewhere the slide type's default is used.
 */
/** the four quarters: green, ochre, blue, vermilion, all taken from the design's two colours so a brand change moves them together */
const quarters = (c: Ctx): [string, string, string, string] => [pal(c).primary, mix(pal(c).accent, '#FFD24A', 0.72), mix(pal(c).primary, '#2F6BFF', 0.75), pal(c).accent]
const tint = (c: Ctx, hex: string, f = 0.12) => mix(c.bodyBg, hex, isDarkBg(c) ? f + 0.08 : f)
const quiet = (c: Ctx) => quietOn(c, tint(c, quarters(c)[2]))
const rule = (c: Ctx) => mix(c.bodyBg, ink(c), 0.16)
/** quarter i as a slice of a disc: 0 top left, 1 top right, 2 bottom left, 3 bottom right (the order a SWOT is read in) */
const FROM = [270, 0, 180, 90] as const
const quarter = (c: Ctx, fill: string, i: number, cx: number, cy: number, r: number, ground = false) => slice(c, fill, cx, cy, r, FROM[i]!, FROM[i]! + 90, { ground })
/** the mark in the top right corner: the disc in four, the slide's own quarter in colour */
function mark(c: Ctx, on: number | 'all') {
  const q = quarters(c), r = 38, g = 4, cx = c.W - c.M - r, cy = c.M + r - 6
  q.forEach((hex, i) => quarter(c, on === 'all' || on === i ? hex : mix(c.bodyBg, ink(c), 0.13), i, cx + (i % 2 ? g : -g), cy + (i > 1 ? g : -g), r))
}
const head = (c: Ctx, t: string, on: number | 'all', w = inner(c) - 170, size = 64) => { mark(c, on); return titleText(c, t, c.M, c.M - 10, w, { size }) }

// ═══ COVERS ═══
/** four flat tiles meeting in the middle, a round picture (or a disc in four) over them, cut by a cross in the ground colour */
function tiles(c: Ctx, x: number, y: number, s: number) {
  const q = quarters(c), h = s / 2
  q.forEach((hex, i) => shape(c, hex, x + (i % 2) * h, y + (i > 1 ? h : 0), h, h, { decorative: true }))
  const d = s * 0.86, o = (s - d) / 2
  if (slidePicture(c, x + o, y + o, d, d, { clip: 'circle' })) {
    shape(c, c.bodyBg, x + h - 5, y, 10, s, { decorative: true })
    shape(c, c.bodyBg, x, y + h - 5, s, 10, { decorative: true })
  } else q.forEach((_, i) => quarter(c, q[3 - i]!, i, x + h, y + h, d / 2))
}
function cover(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  const flip = kind === 'thank-you'
  const side = kind === 'section-divider' ? Math.round(c.H * 0.62) : c.H
  const tx = flip ? 0 : c.W - side, ty = kind === 'section-divider' ? 0 : 0
  tiles(c, tx, ty, side)
  const x = flip ? side + 96 : c.M, w = (flip ? c.W - c.M : tx - 84) - x
  const ps = parts(s.subtitle)
  if (kind === 'section-divider') {
    stack(c, [{ t: s.title, role: 'title', size: 96, o: { weight: 800, tracking: -2, lineHeight: 1.04, min: 40 } }, { t: s.subtitle, role: 'subtitle', size: 26, gap: 26, o: { color: quiet(c), min: 20 } }], x, c.M, w, c.H - 2 * c.M, { valign: 'bottom' })
    return
  }
  if (kind === 'thank-you') {
    const rh = 84, fh = ps.length * rh
    text(c, 'title', [para(s.title)], x, c.M, w, c.bottom - c.M - fh - 50, 96, { weight: 800, tracking: -2, lineHeight: 1.02, valign: 'middle', min: 44, color: ink(c), uppercase: false })
    ps.forEach((p, i) => {
      const y = c.bottom - fh + i * rh, m = labelled(p)
      quarter(c, quarters(c)[i % 4]!, i % 4, x + (i % 2 ? 0 : 32), y + rh / 2 + (i % 4 > 1 ? -16 : 16), 32)
      if (m) { small(c, m.label, x + 56, y, 170, rh, { valign: 'middle', color: quiet(c), weight: 600 }); words(c, m.value, x + 226, y, w - 226, rh, { size: 20, valign: 'middle', weight: 600, min: 18 }) }
      else words(c, p, x + 56, y, w - 56, rh, { size: 22, valign: 'middle', weight: 600 })
    })
    return
  }
  const [line, ...foot] = ps
  const footH = foot.length ? 84 : 0
  stack(c, [{ t: s.title, role: 'title', size: 104, o: { weight: 800, tracking: -3, lineHeight: 1.0, min: 44 } }, { t: line, role: 'subtitle', size: 28, gap: 34, o: { color: quiet(c), min: 20, weight: 500 } }], x, c.M, w, c.bottom - c.M - footH - 40, { valign: 'middle' })
  if (foot.length) { shape(c, ink(c), x, c.bottom - footH, 72, 6, { decorative: true }); small(c, foot.join('  ·  '), x, c.bottom - footH + 24, w, 60, { size: 20, weight: 600, valign: 'middle' }) }
}

// ═══ CONTENT ═══
/** contents in two columns either side of a tall rule: a large number in the quarter's colour, the item, its note */
function agenda(c: Ctx, s: C<'agenda'>) {
  const y0 = Math.max(head(c, s.title, 'all') + 60, 280), n = s.items.length, per = Math.ceil(n / 2), g = 110
  const cw = (inner(c) - g) / 2, rh = Math.min(236, (c.bottom + 20 - y0) / per)
  shape(c, ink(c), c.W / 2 - 1.5, y0, 3, rh * per, { decorative: true })
  s.items.forEach((it, i) => {
    const x = c.M + Math.floor(i / per) * (cw + g), y = y0 + (i % per) * rh, hex = quarters(c)[i % 4]!
    figure(c, String(i + 1), x, y, 130, Math.min(rh, 140), { size: 120, color: inkOf(hex, c.bodyBg, 3), weight: 800, valign: 'top', animate: false })
    stack(c, [{ t: it.label, role: 'heading', size: 34 }, { t: it.detail, size: 24, gap: 6, o: { color: quiet(c) } }], x + 150, y + 8, cw - 150, rh - 24)
  })
}
/** the short version: the heading alone in the left third, the points at the right after a turning quarter each, the first one larger */
function body(c: Ctx, s: C<'title-body'>) {
  mark(c, 'all')
  const lw = Math.round(inner(c) * 0.33)
  titleText(c, s.title, c.M, c.M - 10, lw, { size: 64, maxH: 520 })
  const x = c.M + lw + 100, w = c.W - c.M - 130 - x, n = s.bullets.length
  const size = (i: number) => (n > 4 ? 22 : i === 0 ? 34 : 27)
  const rs = rows(n, (i) => textNeed(c, 'body', [para(s.bullets[i]!)], (w - 80) * 0.97, size(i)) * 1.04 + 12, c.M, c.bottom - c.M, { gap: 18, maxGap: 84 })
  s.bullets.forEach((b, i) => {
    const r = rs[i]!, k = i % 4, qr = 44
    quarter(c, quarters(c)[k]!, k, x + (k % 2 ? 0 : qr), r.y + 4 + (k > 1 ? 0 : qr), qr)
    words(c, b, x + 80, r.y, w - 80, r.h, { size: size(i), weight: i === 0 ? 600 : 400 })
  })
}
/** the SWOT as the whole slide: four full-bleed fields meeting at a disc that carries the four initials */
function swot(c: Ctx, s: C<'swot'>) {
  const q = quarters(c)
  const l = s.labels
  const names = [l?.strengths ?? 'Strengths', l?.weaknesses ?? 'Weaknesses', l?.opportunities ?? 'Opportunities', l?.threats ?? 'Threats']
  const lists = [s.strengths, s.weaknesses, s.opportunities, s.threats]
  const top = 176, cw = c.W / 2, ch = (c.H - top) / 2, r = 150, pad = 70
  text(c, 'title', [para(s.title)], c.M, 34, inner(c), 110, 52, { weight: 800, tracking: -0.5, valign: 'middle', min: 32, uppercase: false, color: ink(c), lineHeight: 1.05 })
  names.forEach((name, i) => {
    const rt = i % 2, dn = i > 1 ? 1 : 0, fill = solid(q[i]!), on = onBg(c, fill)
    const x = rt * cw, y = top + dn * ch
    shape(c, fill, x + (rt ? 4 : 0), y + (dn ? 4 : 0), cw - 4, ch - 4, { animate: 'card' })
    const tx = rt ? x + r + 40 : c.M, tw = cw - r - 40 - (rt ? c.M : c.M)
    heading(c, name, tx, y + pad - 34, tw, 56, { size: 40, weight: 800, color: on, valign: 'middle', min: 22 })
    words(c, lists[i]!.map((t) => para(t, 'bullet')), tx, y + pad + 42, tw, ch - pad - 42 - 40, { size: 24, color: on })
  })
  const cy = top + ch
  dot(c, c.bodyBg, cw, cy, r)
  names.forEach((name, i) => {
    const fill = solid(q[i]!), g = 5, sx = i % 2 ? 1 : -1, sy = i > 1 ? 1 : -1
    quarter(c, fill, i, cw + sx * g, cy + sy * g, r - 20, true)
    text(c, 'metric', [para([...name.trim()][0] ?? '')], cw + sx * 52 - 40, cy + sy * 52 - 40, 80, 80, 60, { weight: 800, align: 'center', valign: 'middle', color: onBg(c, fill), min: 30, animate: false, lineHeight: 1 })
  })
}
/** the figures in a ruled row: the first in a solid field twice as wide, the others on the ground under a quarter each */
function metrics(c: Ctx, s: C<'metrics'>) {
  const q = quarters(c), y0 = head(c, s.title, 0) + 80, n = s.metrics.length, h = Math.min(680, c.bottom + 20 - y0), y = y0 + (c.bottom - y0 - h) / 2
  const fw = Math.round(inner(c) * (n === 2 ? 0.55 : 0.4)), ow = (inner(c) - fw) / (n - 1)
  s.metrics.forEach((m, i) => {
    const first = i === 0, x = first ? c.M : c.M + fw + (i - 1) * ow, w = first ? fw : ow, pad = 44
    const fill = first ? solid(q[0]) : c.bodyBg, on = first ? onBg(c, fill) : ink(c)
    if (first) { shape(c, fill, x, y, w, h, { animate: 'card' }); quarter(c, mix(fill, on, 0.16), 2, x + w, y, 230) }
    else { shape(c, inkOf(q[i]!, c.bodyBg, 1.4), x + pad, y, w - pad, 10, { decorative: true }) }
    const ix = x + pad, iw = w - pad - (first ? pad : 0)
    figure(c, m.value, ix, y + h * 0.3, iw, 150, { size: oneLine(m.value, iw, first ? 190 : 100), color: first ? on : inkOf(q[i]!, c.bodyBg), weight: 800, valign: 'bottom' })
    stack(c, [{ t: m.label, role: 'heading', size: first ? 34 : 28 }, { t: m.detail, role: 'caption', size: 22, gap: 6, o: { color: first ? on : quiet(c) } }], ix, y + h * 0.3 + 172, iw, h * 0.7 - 172 - 24, { color: on })
  })
}
/** the picture as a great disc running off the left edge, two flat quarters behind it; the points at the right between hairlines */
function split(c: Ctx, s: C<'split-image-text'>) {
  const q = quarters(c), d = 980, cx = 330, cy = c.H / 2
  shape(c, q[1], 0, 0, cx + 60, c.H / 2, { decorative: true })
  shape(c, q[2], 0, c.H / 2, cx + 60, c.H / 2, { decorative: true })
  const bx = Math.max(0, cx - d / 2)
  splitPicture(c, s, bx, cy - d / 2 + 40, d - 80, d - 80, { clip: 'circle' })
  const x = bx + d - 80 + 90, w = c.W - c.M - x
  mark(c, 0)
  const y0 = titleText(c, s.title, x, c.M - 10, w - 130, { size: 54, maxH: 240 }) + 50
  const n = s.bullets.length, rs = rows(n, (i) => textNeed(c, 'body', [para(s.bullets[i]!)], w * 0.97, 28) * 1.04 + 10, y0 + 24, c.bottom - y0 - 24, { gap: 34, maxGap: 80 })
  s.bullets.forEach((b, i) => { const r = rs[i]!; shape(c, i ? rule(c) : ink(c), x, r.y - (i ? r.gap / 2 : 24) - 1, w, i ? 2 : 4, { decorative: true }); words(c, b, x, r.y, w, r.h, { size: 28, weight: i ? 400 : 600 }) })
}
/** the scorecard: plain ruled rows, the header in ink, a total marked in the second colour; a quarter-disc at the table's corner */
function table(c: Ctx, s: C<'table'>) {
  const q = quarters(c), y0 = head(c, s.title, 1) + 56, mk = markCell(s), hf = ink(c)
  nativeTable(c, s, c.M, y0, inner(c), c.bottom - y0, { headerFill: hf, headerColor: onBg(c, hf), altRowFill: tint(c, q[1], 0.13), textColor: ink(c), borderColor: rule(c), firstWeight: 2.1, lift: 0.12, ...(mk ? { highlights: [{ ...mk, fill: mix(c.bodyBg, q[1], 0.6) }] } : {}) })
}
/** the takeaway and its figure on a blue field at the left that runs off the slide; the chart on the ground at the right */
function chart(c: Ctx, s: C<'chart'>) {
  const q = quarters(c), pw = Math.round(c.W * 0.31), fill = solid(q[2]), on = onBg(c, fill)
  shape(c, fill, 0, 0, pw, c.H, { decorative: true })
  quarter(c, mix(fill, on, 0.14), 1, 0, c.H, 340)
  const kf = keyFigure(s), x = pw + 80, w = c.W - c.M - x
  const pad = c.M, iw = pw - pad - 56
  const blocks: Block[] = kf ? [{ t: reading(s, kf.value), role: 'metric', size: oneLine(reading(s, kf.value), iw, 96), o: { weight: 800 } }, { t: kf.label, role: 'heading', size: 22, gap: 8 }, { t: s.takeaway, size: 23, gap: 34 }] : [{ t: s.takeaway, size: 26 }]
  stack(c, blocks, pad, c.M + 40, iw, c.H - 2 * c.M - 240, { color: on, valign: 'middle' })
  mark(c, 2)
  const y0 = titleText(c, s.title, x, c.M - 10, w - 130, { size: 50, maxH: 190 }) + 40
  const series = isPie(s) ? s.labels.length : s.series.length
  const lead = s.chartType === 'bar' && s.series.length === 1 ? [mix(c.bodyBg, q[2], 0.42), q[2]] : [q[2], q[1], q[0], q[3]]
  nativeChart(c, s, x, y0, w, c.bottom - y0, chartInks(c, series, lead.map((h) => inkOf(h, c.bodyBg, 1.6))), { highlightLast: true })
}
/** the threats (or pillars) as ruled columns of uneven start, each led by a large quarter that turns column by column */
function pillars(c: Ctx, s: C<'pillars'>) {
  const q = quarters(c), y1 = head(c, s.title, 3)
  if (s.intro) words(c, s.intro, c.M, y1 + 22, inner(c) * 0.62, 100, { size: 21, color: quiet(c) })
  const n = s.pillars.length, g = 56, cw = (inner(c) - g * (n - 1)) / n, y0 = Math.max(400, y1 + (s.intro ? 160 : 90))
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + g), r = 150
    quarter(c, i % 2 ? inkOf(q[3], c.bodyBg, 1.3) : q[3], 3, x, y0, r)
    slice(c, mix(c.bodyBg, q[3], 0.3), x, y0, r, 90, 90 + 90 * ((n - i) / n) * 0.999)
    slice(c, q[3], x, y0, r * 0.62, 90, 180)
    shape(c, ink(c), x, y0 - 4, cw, 4, { decorative: true })
    stack(c, [{ t: p.heading, role: 'heading', size: 34 }, { t: p.detail, size: 26, gap: 14, o: { color: quiet(c) } }], x, y0 + r + 36, cw, c.bottom - y0 - r - 36)
  })
}
/** the answers in four cells round a cross: each cell tinted with its own quarter, a solid quarter in the outer corner; the axes named on the cross */
function matrix(c: Ctx, s: C<'matrix'>) {
  const q = quarters(c), y0 = head(c, s.title, 'all', undefined, 50) + 34
  const lx = s.yLabel ? 56 : 0, by = s.xLabel ? 46 : 0, x0 = c.M + lx, w = c.W - c.M - x0, h = c.bottom + 34 - by - y0, g = 12
  const cw = (w - g) / 2, ch = (h - g) / 2
  s.quadrants.forEach((d, i) => {
    const rt = i % 2, dn = i > 1 ? 1 : 0, x = x0 + rt * (cw + g), y = y0 + dn * (ch + g), t = tint(c, q[i]!, 0.15)
    shape(c, t, x, y, cw, ch, { animate: 'card' })
    const r = 104
    quarter(c, q[i]!, 3 - i, rt ? x + cw : x, dn ? y + ch : y, r)
    const tx = rt ? x + 44 : x + r + 40, tw = cw - r - 84
    stack(c, [{ t: d.heading, role: 'heading', size: 32, o: { weight: 800 } }, ...d.bullets.map((b, k): Block => ({ t: b, size: d.bullets.length > 2 ? 20 : 24, gap: k ? 6 : 12 }))], tx, y + 26, tw, ch - 52, { valign: 'middle' })
  })
  if (s.xLabel) small(c, s.xLabel, x0, c.bottom - 4, w, 38, { align: 'center', valign: 'middle', weight: 600, color: quiet(c) })
  if (s.yLabel) small(c, s.yLabel, c.M + 20 - h / 2, y0 + h / 2 - 20, h, 40, { align: 'center', valign: 'middle', weight: 600, rotation: -90, color: quiet(c) })
}
/** one figure across the slide on the green field, its reasons in a ruled row under it; the picture as a disc at the right */
function big(c: Ctx, s: C<'big-number'>) {
  const q = quarters(c), fh = 640, fill = solid(q[0]), on = onBg(c, fill)
  shape(c, fill, 0, 0, c.W, fh, { decorative: true })
  const d = c.photo ? 760 : 0, dx = c.W - d + 90
  if (d) { quarter(c, q[1], 0, c.W, fh, 640); slidePicture(c, dx, 60, d - 180, d - 180, { clip: 'circle' }) }
  else quarter(c, mix(fill, on, 0.14), 0, c.W, fh, 560)
  const w = (d ? dx - 60 : c.W - 600) - c.M
  let y = c.M - 10
  if (s.title) y = titleText(c, s.title, c.M, y, w, { size: 42, color: on, maxH: 116 })
  figure(c, s.value, c.M - 6, y + 10, w, 270, { size: oneLine(s.value, w, 260), color: on, weight: 800, tracking: -6 })
  words(c, s.label, c.M, y + 296, Math.min(w, 860), Math.max(60, fh - y - 330), { size: 26, color: on, weight: 600 })
  const n = s.context.length
  if (!n) return
  const g = 60, cw = (inner(c) - g * (n - 1)) / n
  s.context.forEach((t, i) => { const x = c.M + i * (cw + g); shape(c, q[(i + 1) % 4]!, x, fh + 60, 72, 10, { decorative: true }); words(c, t, x, fh + 96, cw, c.bottom + 20 - fh - 96, { size: 23 }) })
}
/** the plan as a disc that fills: one more quarter of it in each phase (the last phase completes it), the phase under it */
function roadmap(c: Ctx, s: C<'roadmap'>) {
  const q = quarters(c), y0 = head(c, s.title, 'all') + 60, n = s.phases.length, g = 48, cw = (inner(c) - g * (n - 1)) / n, r = n > 4 ? 90 : 130
  const cy = y0 + r
  shape(c, rule(c), c.M, cy - 1.5, inner(c), 3, { decorative: true })
  s.phases.forEach((p, i) => {
    const x = c.M + i * (cw + g), cx = x + r
    dot(c, c.bodyBg, cx, cy, r + 14)
    dot(c, mix(c.bodyBg, ink(c), 0.1), cx, cy, r)
    const part = 360 / n
    for (let k = 0; k <= i; k++) slice(c, q[k % 4]!, cx, cy, r, k * part, (k + 1) * part)
    small(c, p.label, x, cy + r + 34, cw, 34, { weight: 700, color: inkOf(q[i % 4]!, c.bodyBg), size: 20 })
    stack(c, [{ t: p.heading, role: 'heading', size: 34 }, ...p.bullets.map((b, k): Block => ({ t: b, size: 23, gap: k ? 10 : 16, o: { color: quiet(c) } }))], x, cy + r + 76, cw, c.bottom - cy - r - 76)
  })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'fcn-halves': { draw: agenda, fits: wide } },
    'title-body': { 'fcn-turning': { draw: body, fits: wide } },
    swot: { 'fcn-fields': { draw: swot, fits: wide } },
    metrics: { 'fcn-lead': { draw: metrics, fits: wide } },
    'split-image-text': { 'fcn-disc': { draw: split, fits: wide } },
    table: { 'fcn-score': { draw: table, fits: wide } },
    chart: { 'fcn-field': { draw: chart, fits: wide } },
    pillars: { 'fcn-columns': { draw: pillars, fits: wide } },
    matrix: { 'fcn-answers': { draw: matrix, fits: wide } },
    'big-number': { 'fcn-sum': { draw: big, own: true, fits: wide } },
    roadmap: { 'fcn-filling': { draw: roadmap, fits: wide } },
  },
  covers: { 'fcn-cover': { draw: cover, fits: wide } },
}
