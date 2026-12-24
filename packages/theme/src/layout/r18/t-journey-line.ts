import { chartInks, curve, dot, figure, heading, ink, inkOf, inner, initialsOf, isPie, keepGround, labelled, mix, nativeChart, nativeTable, onBg, oneLine, pal, para, parts, quietOn, reading, rows, shape, slidePicture, small, solid, speaker, splitPicture, stack, text, textNeed, titleText, wide, words, type Block, type C, type Ctx, type Cover, type Pt, type R5Set } from './kit'

/**
 * Round 18, Product & Roadmap (FREE, 2026-12-24): JOURNEY LINE (light)  jln-*  a customer journey told along one unbroken line.
 *  · the line enters every slide at the same height at the left edge and leaves at the same height at the right edge, so from slide to slide it is one line: it loops round the picture,
 *    becomes the stops of the journey, narrows into the funnel and carries the personas.
 *  · a rounded friendly sans, deep teal words, a coral line, soft mint paper, one warm yellow for the good moments.
 * Every word and figure comes from the slide's own content; the line's shape is decoration (the scores are in the chart). All need a wide (16:9) canvas; elsewhere the default is used.
 */
const line = (c: Ctx) => pal(c).accent
const teal = (c: Ctx) => solid(pal(c).primary)
const sun = (c: Ctx) => mix(pal(c).accent, '#FFD54A', 0.86)
const card = (c: Ctx) => mix(c.bodyBg, '#FFFFFF', 0.92)
const wash = (c: Ctx, f = 0.12) => mix(c.bodyBg, pal(c).primary, f)
const quiet = (c: Ctx) => quietOn(c, wash(c), 0.26)
const rule = (c: Ctx) => mix(c.bodyBg, pal(c).primary, 0.24)
/** the height at which the line crosses from one slide to the next */
const EDGE = 1000
const TH = 12
/** the line through the points given, from edge to edge */
const run = (c: Ctx, pts: Pt[], o: { z?: number } = {}) => curve(c, [[-30, EDGE], ...pts, [c.W + 30, EDGE]], line(c), TH, o)
/** a stop on the line */
const stop = (c: Ctx, x: number, y: number, r = 17, fill?: string) => dot(c, fill ?? c.bodyBg, x, y, r, { stroke: fill ? c.bodyBg : line(c), strokeWidth: fill ? 6 : 8 })
const head = (c: Ctx, t: string, w = inner(c), size = 62) => titleText(c, t, c.M, c.M - 14, w, { size, weight: 800, tracking: -1 })
/** a flat closing run along the foot, for the slides where the words need the room */
const along = (c: Ctx, at = 0.8) => { run(c, [...(at > 0.5 ? [[c.W * 0.3, EDGE] as Pt] : []), [c.W * (at - 0.1), EDGE], [c.W * at, EDGE - 26], [c.W * (at + 0.1), EDGE], ...(at < 0.6 ? [[c.W * 0.8, EDGE] as Pt] : [])]); stop(c, c.W * at, EDGE - 26, 15) }

// ═══ COVERS ═══
function cover(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout, ps = parts(s.subtitle)
  if (kind === 'section-divider') {
    run(c, [[300, 960], [620, 700], [980, 560], [1250, 700], [1130, 880], [960, 740], [1180, 420], [1520, 380], [1700, 720]])
    stop(c, 620, 700, 22); stop(c, 1520, 380, 34, sun(c))
    stack(c, [{ t: s.title, role: 'title', size: 104, o: { weight: 800, tracking: -3, lineHeight: 1.04 } }, { t: s.subtitle, role: 'subtitle', size: 28, gap: 20, o: { color: quiet(c), weight: 500 } }], c.M, c.M, 860, 480)
    return
  }
  const end = kind === 'thank-you'
  // the picture in a tall arch, the line going round behind it and out in front
  const d = 780, px = end ? c.M : c.W - c.M - d, py = 110, ph = 810
  if (end) curve(c, [[-30, EDGE], [40, 700], [60, 200], [430, 40], [900, 130], [960, 500], [930, 860], [1100, EDGE], [1500, EDGE], [c.W + 30, EDGE]], line(c), TH, { z: -20 })
  else curve(c, [[-30, EDGE], [380, EDGE], [760, 1010], [960, 860], [900, 420], [1060, 100], [1440, 40], [1830, 200], [1880, 640], [1850, 900], [c.W + 30, EDGE]], line(c), TH, { z: -20 })
  if (!slidePicture(c, px, py, d, ph, { radius: 390 })) { shape(c, wash(c, 0.22), px, py, d, ph, { radius: 390, decorative: true }); dot(c, sun(c), px + d * 0.62, py + 260, 130) }
  if (end) { stop(c, 930, 860, 26, sun(c)); stop(c, 960, 500, 17) } else { stop(c, 900, 420, 17); stop(c, 960, 860, 26, sun(c)); stop(c, 1830, 200, 17) }
  if (end) {
    const x = px + d + 160, w = c.W - c.M - x, rh = 80, fh = ps.length * rh, y1 = 940 - fh
    text(c, 'title', [para(s.title)], x, c.M, w, y1 - c.M - 40, 92, { weight: 800, tracking: -2.5, lineHeight: 1.05, valign: 'middle', min: 44, color: ink(c), uppercase: false })
    ps.forEach((p, i) => {
      const y = y1 + i * rh, m = labelled(p)
      shape(c, rule(c), x, y, w, 2, { decorative: true })
      if (m) { small(c, m.label, x, y, 180, rh, { size: 19, valign: 'middle', color: inkOf(line(c), c.bodyBg), weight: 700 }); words(c, m.value, x + 190, y, w - 190, rh, { size: 22, valign: 'middle', weight: 600, min: 18 }) }
      else words(c, p, x, y, w, rh, { size: 22, valign: 'middle', weight: 600 })
    })
    return
  }
  const [lead, ...foot] = ps, w = 740
  stack(c, [{ t: s.title, role: 'title', size: 112, o: { weight: 800, tracking: -3.5, lineHeight: 1.02 } }, { t: lead, role: 'subtitle', size: 28, gap: 26, o: { color: quiet(c), weight: 500 } }, { t: foot.join('  ·  '), role: 'caption', size: 20, gap: 34, o: { weight: 700, color: inkOf(teal(c), c.bodyBg) } }], c.M, c.M, w, 840 - c.M, { valign: 'middle' })
}

// ═══ CONTENT ═══
/** the contents as stops: two gentle runs of the line, a stop beside each item */
function agenda(c: Ctx, s: C<'agenda'>) {
  const y0 = head(c, s.title) + 50, n = s.items.length, per = Math.ceil(n / 2), g = 90, cw = (inner(c) - g) / 2, rh = Math.min(200, (900 - y0) / per)
  const at = (i: number): Pt => [c.M + 40 + Math.floor(i / per) * (cw + g) + (i % 2 ? 26 : -6), y0 + (i % per) * rh + 36]
  const first = Array.from({ length: per }, (_, i) => at(i)), second = Array.from({ length: n - per }, (_, i) => at(per + i)).reverse()
  run(c, [...first.slice().reverse().map(([x, y]): Pt => [x, y]), [c.M + 220, y0 - 26], [c.M + cw - 60, y0 - 20], [c.M + cw + 6, y0 + per * rh * 0.55], [c.M + cw + 50, y0 + per * rh - 10], ...second, [c.M + cw + g + 330, y0 - 24], [c.W - 30, y0 + 40], [c.W - 36, 760]])
  s.items.forEach((it, i) => { const [x, y] = at(i), tx = c.M + 110 + Math.floor(i / per) * (cw + g); stop(c, x, y); stack(c, [{ t: it.label, role: 'heading', size: 31 }, { t: it.detail, size: 23, gap: 2, o: { color: quiet(c) } }], tx, y - 28, cw - 130, rh - 14) })
}
/** the points in two columns of quiet cards over the line, the first one on teal and twice as wide */
function body(c: Ctx, s: C<'title-body'>) {
  along(c, 0.14)
  const y0 = head(c, s.title) + 50, n = s.bullets.length, g = 26, H = 920 - y0, rest = n - 1, cols = Math.min(rest, rest === 4 ? 2 : 3), rws = Math.ceil(rest / Math.max(1, cols)), fh = rest ? H * (rws > 1 ? 0.3 : 0.42) : H * 0.6
  s.bullets.forEach((b, i) => {
    const k = i - 1, cw = i ? (inner(c) - g * (cols - 1)) / cols : inner(c), ch = i ? (H - fh - g * rws) / rws : fh
    const x = i ? c.M + (k % cols) * (cw + g) : c.M, y = i ? y0 + fh + g + Math.floor(k / cols) * (ch + g) : y0, fill = i ? card(c) : teal(c)
    shape(c, fill, x, y, cw, ch, { radius: 32, animate: 'card' })
    if (i) words(c, b, x + 44, y + 22, cw - 88, ch - 44, { size: rws > 1 ? 23 : 26, valign: 'middle' })
    else heading(c, b, x + 54, y + 22, cw - 108, ch - 44, { size: 43, weight: 800, color: onBg(c, fill), valign: 'middle', tracking: -0.5 })
  })
}
/** a customer's words very large, the line passing under them; the picture in a round window at the right */
function quote(c: Ctx, s: C<'quote'>) {
  keepGround(c)
  const has = !!c.photo, w = has ? 1080 : inner(c) - 200
  run(c, has ? [[420, EDGE], [900, 985], [1230, 900], [1330, 640], [1420, 240], [1700, 120], [1880, 420], [1840, 860]] : [[600, EDGE], [1200, 960], [1560, 780], [1700, 860]], { z: -20 })
  if (has) { slidePicture(c, 1290, 210, 600, 600, { clip: 'circle' }); stop(c, 1330, 700, 26, sun(c)) }
  const sp = s.attribution ? speaker(s.attribution) : undefined
  for (const k of [0, 1]) { dot(c, line(c), c.M + 26 + k * 72, c.M + 72, 26); curve(c, [[c.M + 5 + k * 72, c.M + 72], [c.M + 9 + k * 72, c.M + 32], [c.M + 39 + k * 72, c.M + 10]], line(c), 11) }
  text(c, 'quote', [para(s.quote)], c.M, c.M + 140, w, sp ? 560 : 660, 68, { weight: 700, tracking: -1.5, lineHeight: 1.16, min: 34, valign: 'top', uppercase: false, color: ink(c) })
  if (sp) stack(c, [{ t: sp.name, role: 'heading', size: 28 }, { t: sp.rest, size: 21, gap: 0, o: { color: quiet(c) } }], c.M, 830, w, 116)
}
/** the people on the line: a large disc of initials for each, set on the line at its own height; who they are under it */
function team(c: Ctx, s: C<'team'>) {
  const n = s.people.length, y0 = head(c, s.title), g = 40, cw = (inner(c) - g * (n - 1)) / n, r = n > 4 ? 82 : 140
  const cy = (i: number) => y0 + 60 + r + (i % 2 ? 56 : 0), fills = [teal(c), solid(sun(c)), solid(line(c))]
  run(c, [[-10, y0 + 420], [40, cy(0) + 60], ...s.people.map((_, i): Pt => [c.M + i * (cw + g) + r + 10, cy(i)]), [c.W - 60, cy(n) - 20], [c.W - 40, 780]])
  s.people.forEach((p, i) => {
    const x = c.M + i * (cw + g), f = fills[i % 3]!, cx = x + r + 10
    shape(c, f, cx - r, cy(i) - r, 2 * r, 2 * r, { shape: 'ellipse', stroke: c.bodyBg, strokeWidth: 12, animate: 'card' })
    text(c, 'metric', [para(initialsOf(p.name))], cx - r, cy(i) - r, 2 * r, 2 * r, r * 0.8, { align: 'center', valign: 'middle', weight: 800, color: onBg(c, f), min: 26, animate: false, lineHeight: 1 })
    const ty = y0 + 60 + 2 * r + 56 + 40
    stack(c, [{ t: p.name, role: 'heading', size: 36 }, { t: p.role, role: 'caption', size: 24, gap: 2, o: { weight: 700, color: inkOf(line(c), c.bodyBg) } }, { t: p.bio, size: 26, gap: 12, o: { color: quiet(c) } }], x + 6, ty, cw - 20, 930 - ty)
  })
}
/** THE journey: the line rises and falls across the slide, one stop per step, the words hung from the stops, above the line and under it in turn */
function timeline(c: Ctx, s: C<'timeline'>) {
  const n = s.steps.length, y0 = head(c, s.title), g = 24, cw = (inner(c) - g * (n - 1)) / n, mid = Math.round((y0 + 960) / 2) + 10, amp = 56
  const px = (i: number) => c.M + i * (cw + g) + 26
  // two columns wide when every other step is on the other side of the line
  const pts = s.steps.map((_, i): Pt => [px(i), mid + (i % 2 ? amp : -amp)])
  curve(c, [[-30, EDGE], [c.M - 70, mid + 190], ...pts, [c.W - 60, mid - 30], [c.W + 30, EDGE]], line(c), TH + 4)
  const w = n > 1 ? cw * 1.72 : cw
  s.steps.forEach((p, i) => {
    const up = i % 2 === 0, x = px(i) - 26, tw = Math.min(w, c.W - c.M - x), [, y] = pts[i]!
    const block: Block[] = [{ t: p.label, role: 'heading', size: 37 }, { t: p.detail, size: 25, gap: 6, o: { color: quiet(c) } }]
    if (up) stack(c, block, x, y0 + 40, tw, y - 44 - y0 - 40, { valign: 'bottom' })
    else stack(c, block, x, y + 44, tw, 940 - y - 44)
    stop(c, px(i), y, 24, i === n - 1 ? sun(c) : undefined)
  })
}
/** the score at each stage as a chart the width of the slide; its highest and lowest points called out beside the takeaway */
function chart(c: Ctx, s: C<'chart'>) {
  along(c, 0.92)
  const y0 = head(c, s.title, inner(c), 58) + 34, rw = 430, cw = inner(c) - rw - 60, v = (s.series[0]?.values ?? []).slice(0, s.labels.length)
  shape(c, card(c), c.M, y0, cw, 930 - y0, { radius: 36, decorative: true })
  nativeChart(c, s, c.M + 30, y0 + 30, cw - 60, 930 - y0 - 60, chartInks(c, isPie(s) ? s.labels.length : s.series.length, [line(c), teal(c), sun(c)].map((h) => inkOf(h, card(c), 1.6))), { highlightLast: true })
  const hi = v.indexOf(Math.max(...v)), lo = v.indexOf(Math.min(...v)), x = c.M + cw + 60
  let y = y0
  if (v.length > 2 && hi !== lo) for (const [k, up] of [[hi, true], [lo, false]] as const) {
    const f = up ? solid(sun(c)) : solid(line(c)), on = onBg(c, f)
    shape(c, f, x, y, rw, 150, { radius: 30, animate: 'card' })
    shape(c, on, x + 34, y + 62, 34, 26, { shape: 'polygon', points: up ? [[0, 1], [0.5, 0], [1, 1]] : [[0, 0], [1, 0], [0.5, 1]], decorative: true })
    figure(c, reading(s, v[k]!), x + 88, y, 150, 150, { size: oneLine(reading(s, v[k]!), 150, 62), color: on, weight: 800, animate: false })
    words(c, s.labels[k]!, x + 244, y, rw - 264, 150, { size: 23, color: on, weight: 700, valign: 'middle' })
    y += 172
  }
  words(c, s.takeaway, x + 6, y + 16, rw - 10, 930 - y - 16, { size: 27, weight: 600 })
}
/** the journey map: the stages across the top on teal, one row per question, the row names in the line's colour */
function table(c: Ctx, s: C<'table'>) {
  along(c, 0.5)
  const y0 = head(c, s.title) + 46, f = teal(c)
  nativeTable(c, s, c.M, y0, inner(c), 930 - y0, { headerFill: f, headerColor: onBg(c, f), rowFill: card(c), altRowFill: wash(c, 0.08), textColor: ink(c), borderColor: rule(c), firstWeight: 0.95, max: 32, lift: 0 })
}
/** the numbers behind a value ("1,840" → 1840), when every stage has one that can be read */
const amount = (v?: string) => { const m = v?.replace(/[,\s]/g, '').match(/^[^\d]*(\d+(?:\.\d+)?)(k|m)?/i); return m ? Number(m[1]) * (/k/i.test(m[2] ?? '') ? 1e3 : /m/i.test(m[2] ?? '') ? 1e6 : 1) : NaN }
/** the drop-off as a stream that narrows stage by stage (its width is each stage's own figure), the figures on it, the names and notes under it */
function funnel(c: Ctx, s: C<'funnel'>) {
  const n = s.stages.length, y0 = head(c, s.title), H = 330, cy = y0 + 60 + H / 2, cw = inner(c) / n, vals = s.stages.map((x) => amount(x.value))
  const ok = vals.every((x) => x > 0) && vals.every((x, i) => !i || x <= vals[i - 1]!), top = Math.max(...vals)
  const hs = s.stages.map((_, i) => Math.max(96, H * (ok ? vals[i]! / top : 1 - (0.68 * i) / Math.max(1, n - 1))))
  const tone = (i: number) => solid(i === n - 1 ? sun(c) : mix(pal(c).primary, c.bodyBg, i * 0.24))
  s.stages.forEach((st, i) => {
    const x = c.M + i * cw, a = hs[i]!, b = hs[Math.min(n - 1, i + 1)]!, f = tone(i), m = 16
    const edge = (sg: 1 | -1) => Array.from({ length: m + 1 }, (_, k): [number, number] => { const t = k / m, u = Math.max(0, (t - 0.55) / 0.45), e = u * u * (3 - 2 * u); return [t, 0.5 + (sg * (a + (b - a) * e)) / 2 / a] })
    shape(c, f, x, cy - a / 2, cw + 1, a, { shape: 'polygon', points: [...edge(-1), ...edge(1).reverse()], animate: 'card' })
    if (st.value) figure(c, st.value, x + 24, cy - 48, cw * 0.72, 96, { size: oneLine(st.value, cw * 0.72, 68), color: onBg(c, f), weight: 800 })
    stack(c, [{ t: st.label, role: 'heading', size: 30 }, { t: st.detail, size: 22, gap: 6, o: { color: quiet(c) } }], x + 6, cy + H / 2 + 44, cw - 36, 930 - cy - H / 2 - 44)
  })
  run(c, [[600, EDGE], [1300, EDGE], [1660, 970], [1800, 940]])
}
/** the picture in a soft square with the line going round it; the points at the right, each beside its own stop */
function split(c: Ctx, s: C<'split-image-text'>) {
  const px = 170, py = 120, pw = 720, ph = 740, x = 1090, w = c.W - c.M - x
  curve(c, [[-30, EDGE], [30, 700], [80, 160], [480, 50], [940, 100], [985, 480], [960, 900], [1200, EDGE], [1600, EDGE], [c.W + 30, EDGE]], line(c), TH, { z: -20 })
  splitPicture(c, s, px, py, pw, ph, { radius: 90 })
  const y1 = titleText(c, s.title, x, c.M - 14, w, { size: 58, weight: 800, tracking: -1, maxH: 270 }) + 40, n = s.bullets.length
  const rs = rows(n, (i) => textNeed(c, 'body', [para(s.bullets[i]!)], (w - 56) * 0.97, 27) + 14, y1, 930 - y1, { gap: 22, maxGap: 52 })
  s.bullets.forEach((b, i) => { stop(c, x + 14, rs[i]!.y + 26, 13, i ? undefined : sun(c)); words(c, b, x + 56, rs[i]!.y, w - 56, rs[i]!.h, { size: 27, weight: i ? 400 : 600 }) })
}
/** the moments that matter as cards hung from the line, each from its own stop, at uneven heights */
function pillars(c: Ctx, s: C<'pillars'>) {
  const n = s.pillars.length, y1 = head(c, s.title, s.intro ? 900 : inner(c))
  if (s.intro) words(c, s.intro, 1080, c.M - 6, c.W - c.M - 1080, 150, { size: 23, color: quiet(c) })
  const g = 34, cw = (inner(c) - g * (n - 1)) / n, y0 = Math.max(y1, s.intro ? 240 : 0) + 90, dy = (i: number) => (i % 2 ? 100 : 0)
  const need = Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 88, 34) + textNeed(c, 'body', [para(p.detail)], cw - 88, 25))) + 210, h = Math.min(need, 970 - y0 - 100)
  const pts = s.pillars.map((_, i): Pt => [c.M + i * (cw + g) + cw / 2, y0 + dy(i)])
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + g), y = y0 + dy(i), f = i === n - 1 ? teal(c) : card(c), on = i === n - 1 ? onBg(c, f) : ink(c)
    shape(c, f, x, y, cw, h, { radius: 36, animate: 'card' })
    stack(c, [{ t: p.heading, role: 'heading', size: 34 }, { t: p.detail, size: 25, gap: 14, o: { color: i === n - 1 ? on : quiet(c) } }], x + 44, y + 76, cw - 88, h - 110, { color: on })
  })
  curve(c, [[-30, EDGE], [40, y0 + 260], [c.M + 60, y0 - 10], ...pts, [c.W - 90, y0 + 10], [c.W - 30, y0 + 300], [c.W + 30, EDGE]], line(c), TH)
  pts.forEach(([x, y]) => stop(c, x, y, 20))
}
/** before and after: a pale card and a teal one, the line running from the first into the second */
function comparison(c: Ctx, s: C<'comparison'>) {
  const y0 = head(c, s.title) + 46, g = 100, cw = (inner(c) - g) / 2, h = 930 - y0
  curve(c, [[-30, EDGE], [30, y0 + h * 0.6], [c.M + cw * 0.5, y0 + 60], [c.M + cw + g * 0.5, y0 + 76], [c.W - c.M - cw * 0.4, y0 + 40], [c.W - 30, y0 + h * 0.5], [c.W + 30, EDGE]], line(c), TH, { z: -20 })
  ;[s.left, s.right].forEach((d, i) => {
    const x = c.M + i * (cw + g), f = i ? teal(c) : card(c), on = i ? onBg(c, f) : ink(c), n = d.bullets.length, size = n > 4 ? 22 : 27
    shape(c, f, x, y0, cw, h, { radius: 44, animate: 'card' })
    heading(c, d.heading, x + 54, y0 + 34, cw - 108, 80, { size: 38, weight: 800, color: on, valign: 'middle' })
    const rs = rows(n, (k) => textNeed(c, 'body', [para(d.bullets[k]!)], (cw - 160) * 0.97, size) + 12, y0 + 142, h - 184, { gap: 14, maxGap: 46 })
    d.bullets.forEach((b, k) => { dot(c, i ? sun(c) : line(c), x + 66, rs[k]!.y + 24, 10); words(c, b, x + 104, rs[k]!.y, cw - 160, rs[k]!.h, { size, color: on }) })
  })
  stop(c, c.M + cw + g / 2, y0 + 76, 18)
}
/** the fixes as pills laid along the time they take, each starting where the last one ended, the work under each */
function roadmap(c: Ctx, s: C<'roadmap'>) {
  along(c, 0.94)
  const n = s.phases.length, y0 = head(c, s.title) + 60, g = 30, cw = (inner(c) - g * (n - 1)) / n, ph = 104, step = n > 4 ? 26 : 92
  s.phases.forEach((p, i) => {
    const x = c.M + i * (cw + g), y = y0 + i * step, f = [solid(sun(c)), solid(line(c)), teal(c)][i % 3]!, on = onBg(c, f)
    shape(c, f, x, y, cw, ph, { radius: ph / 2, animate: 'card' })
    words(c, p.label, x + 44, y, cw - 70, ph, { size: 26, weight: 800, color: on, valign: 'middle' })
    stack(c, [{ t: p.heading, role: 'heading', size: 33 }, ...p.bullets.map((b, k): Block => ({ t: b, size: 24, gap: k ? 10 : 14, o: { color: quiet(c) } }))], x + 20, y + ph + 34, cw - 34, 930 - y - ph - 34)
  })
}
/** the targets as stops on a climbing line: the figure over its stop, what it measures under it */
function metrics(c: Ctx, s: C<'metrics'>) {
  const n = s.metrics.length, y0 = head(c, s.title), g = 40, cw = (inner(c) - g * (n - 1)) / n, ly = (i: number) => 690 - (i * 170) / Math.max(1, n - 1)
  const pts = s.metrics.map((_, i): Pt => [c.M + i * (cw + g) + 26, ly(i)])
  curve(c, [[-30, EDGE], [30, 800], ...pts, [c.W - 70, 560], [c.W + 30, EDGE]], line(c), TH + 4)
  s.metrics.forEach((m, i) => {
    const [px, y] = pts[i]!, x = px - 26
    figure(c, m.value, x, Math.max(y0 + 14, y - 224), cw, 160, { size: oneLine(m.value, cw, 160), weight: 800, tracking: -4, valign: 'bottom', color: inkOf(teal(c), c.bodyBg) })
    stop(c, px, y, 22, i === n - 1 ? sun(c) : undefined)
    stack(c, [{ t: m.label, role: 'heading', size: 34 }, { t: m.detail, size: 25, gap: 4, o: { color: quiet(c) } }], x, y + 46, cw - 10, 950 - y - 46)
  })
}
/** one figure in a sun disc on the line, the reasons at the right (or the picture, when there is one) */
function big(c: Ctx, s: C<'big-number'>) {
  const r = 330, cx = c.M + r + 20, cy = 540
  curve(c, [[-30, EDGE], [60, 820], [cx - r, cy - 100], [cx, cy - r], [cx + r, cy - 60], [cx + r + 60, 900], [1300, EDGE], [c.W + 30, EDGE]], line(c), TH, { z: -20 })
  const f = solid(sun(c)), on = onBg(c, f)
  shape(c, f, cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', animate: 'card' })
  figure(c, s.value, cx - r + 50, cy - 130, 2 * r - 100, 260, { size: oneLine(s.value, 2 * r - 100, 200), color: on, weight: 800, align: 'center', tracking: -4 })
  const x = cx + r + 130, w = c.W - c.M - x
  let y = s.title ? titleText(c, s.title, x, c.M + 20, w, { size: 58, weight: 800, tracking: -1, maxH: 220 }) + 24 : c.M + 60
  y = stack(c, [{ t: s.label, role: 'subtitle', size: 30, o: { weight: 600, color: inkOf(line(c), c.bodyBg) } }], x, y, w, 150) + 34
  const n = s.context.length
  if (!n) return
  const rs = rows(n, (i) => textNeed(c, 'body', [para(s.context[i]!)], (w - 50) * 0.97, 25) + 12, y, 930 - y, { gap: 16, maxGap: 34 })
  s.context.forEach((t, i) => { stop(c, x + 14, rs[i]!.y + 25, 12); words(c, t, x + 50, rs[i]!.y, w - 50, rs[i]!.h, { size: 25 }) })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'jln-stops': { draw: agenda, fits: wide } },
    'title-body': { 'jln-cards': { draw: body, fits: wide } },
    quote: { 'jln-voice': { draw: quote, own: true, fits: wide } },
    team: { 'jln-personas': { draw: team, fits: wide } },
    timeline: { 'jln-journey': { draw: timeline, fits: wide } },
    chart: { 'jln-feeling': { draw: chart, fits: wide } },
    table: { 'jln-map': { draw: table, fits: wide } },
    funnel: { 'jln-stream': { draw: funnel, fits: wide } },
    'split-image-text': { 'jln-round': { draw: split, fits: wide } },
    pillars: { 'jln-hung': { draw: pillars, fits: wide } },
    comparison: { 'jln-into': { draw: comparison, fits: wide } },
    roadmap: { 'jln-pills': { draw: roadmap, fits: wide } },
    metrics: { 'jln-climb': { draw: metrics, fits: wide } },
    'big-number': { 'jln-sun': { draw: big, own: true, fits: wide } },
  },
  covers: { 'jln-cover': { draw: cover, fits: wide } },
}
