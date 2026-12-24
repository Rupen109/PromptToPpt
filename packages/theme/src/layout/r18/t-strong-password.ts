import { reveal } from '../families'
import { chartInks, contrastRatio, dot, figure, heading, ink, inkOf, inner, isPie, keyFigure, labelled, markCell, mix, nativeChart, nativeTable, onBg, oneLine, pal, para, parts, quietOn, reading, rows, seg, shape, slidePicture, small, solid, splitPicture, stack, text, textNeed, titleText, wide, words, type C, type Ctx, type Cover, type R5Set } from './kit'

/**
 * Round 18, Technology & Architecture (FREE, 2026-12-24): STRONG PASSWORD (light)  spw-*  cyber security for people who do not work in security.
 *  · everything is a sign-in form: figures sit in input fields, steps in one-time-code boxes, habits hang on keys, two e-mails open side by side, and a password strength bar
 *    (red, amber, blue, green) fills as the talk goes on and becomes the training plan.
 *  · cool paper white, near-black ink, one clear blue; red and green only ever mean unsafe and safe.
 * Dots, keys and bars are drawings, never words. Every word and figure comes from the slide's own content. All need a wide (16:9) canvas; elsewhere the default is used.
 */
const blue = (c: Ctx) => solid(pal(c).primary)
const red = (c: Ctx) => pal(c).accent
const amber = (c: Ctx) => mix(pal(c).accent, '#FFC61A', 0.88)
const green = (c: Ctx) => mix(pal(c).primary, '#0FA968', 0.95)
const paper = (c: Ctx) => mix(c.bodyBg, '#FFFFFF', 0.95)
const quiet = (c: Ctx) => quietOn(c, c.bodyBg, 0.26)
const edge = (c: Ctx) => mix(c.bodyBg, ink(c), 0.26)
const ramp = (c: Ctx) => [red(c), amber(c), pal(c).primary, green(c)]
/** the strength bar: four segments, the first `level` lit in the colour of that level */
function meter(c: Ctx, x: number, y: number, w: number, level: number, h = 12) {
  const g = Math.max(6, w * 0.02), sw = (w - 3 * g) / 4, col = ramp(c)[level - 1]!
  for (let i = 0; i < 4; i++) shape(c, i < level ? col : mix(c.bodyBg, ink(c), 0.15), x + i * (sw + g), y, sw, h, { radius: h / 2, decorative: true })
}
/** an input field; `focus` draws it as the one being typed in */
const field = (c: Ctx, x: number, y: number, w: number, h: number, o: { focus?: boolean; fill?: string; stroke?: string } = {}) =>
  shape(c, o.fill ?? paper(c), x, y, w, h, { radius: Math.min(24, h * 0.24), stroke: o.stroke ?? (o.focus ? pal(c).primary : edge(c)), strokeWidth: o.focus ? 6 : 3, animate: 'card' })
/** the dots of a hidden password and the cursor after them */
function secret(c: Ctx, x: number, cy: number, n: number, r: number, color: string, cursor = true) {
  for (let i = 0; i < n; i++) dot(c, color, x + r + i * r * 3.1, cy, r)
  if (cursor) shape(c, pal(c).primary, x + n * r * 3.1 + r * 0.6, cy - r * 2.2, Math.max(4, r * 0.4), r * 4.4, { decorative: true })
}
/** the stroke of a tick or a cross: white where it shows, else the dark */
const glyph = (c: Ctx, on: string) => (contrastRatio('#FFFFFF', on) >= 2.6 ? '#FFFFFF' : onBg(c, on))
const tick = (c: Ctx, cx: number, cy: number, r: number, fill: string) => { dot(c, fill, cx, cy, r); const o = glyph(c, fill); seg(c, [cx - r * 0.42, cy + r * 0.04], [cx - r * 0.1, cy + r * 0.36], o, r * 0.2); seg(c, [cx - r * 0.12, cy + r * 0.36], [cx + r * 0.46, cy - r * 0.34], o, r * 0.2) }
const cross = (c: Ctx, cx: number, cy: number, r: number, fill: string) => { dot(c, fill, cx, cy, r); const o = glyph(c, fill), k = r * 0.36; seg(c, [cx - k, cy - k], [cx + k, cy + k], o, r * 0.2); seg(c, [cx - k, cy + k], [cx + k, cy - k], o, r * 0.2) }
/** a slide's title with the talk's strength bar at the far right */
const head = (c: Ctx, t: string, level: number, w = inner(c) - 320, size = 62) => { meter(c, c.W - c.M - 250, c.M + 12, 250, level); return titleText(c, t, c.M, c.M - 14, w, { size, weight: 700, tracking: -1.5 }) }
/** a padlock drawn from three shapes */
function padlock(c: Ctx, x: number, y: number, w: number, fill: string) {
  const bh = w * 0.78, sh = w * 0.62
  shape(c, 'none', x + w * 0.2, y, w * 0.6, sh * 1.7, { radius: w * 0.3, stroke: mix(c.bodyBg, ink(c), 0.62), strokeWidth: w * 0.1, decorative: true })
  shape(c, fill, x, y + sh, w, bh, { radius: w * 0.13, decorative: true })
  const o = onBg(c, fill)
  dot(c, o, x + w / 2, y + sh + bh * 0.4, w * 0.085); shape(c, o, x + w / 2 - w * 0.032, y + sh + bh * 0.42, w * 0.064, bh * 0.28, { radius: w * 0.03, decorative: true })
}
/** a key lying to the right: ring, shaft and teeth cut by `cut` */
function key(c: Ctx, x: number, y: number, r: number, len: number, color: string, cut: number) {
  shape(c, 'none', x, y, 2 * r, 2 * r, { shape: 'ellipse', stroke: color, strokeWidth: r * 0.42, decorative: true })
  const th = r * 0.4, cy = y + r - th / 2
  shape(c, color, x + 2 * r, cy, len, th, { radius: 3, decorative: true })
  const teeth = [[0.52, 0.66, 0.82], [0.6, 0.86], [0.5, 0.7, 0.9], [0.64, 0.8]][cut % 4]!, tall = [[0.7, 0.45, 0.8], [0.8, 0.5], [0.45, 0.8, 0.6], [0.55, 0.85]][cut % 4]!
  teeth.forEach((t, i) => shape(c, color, x + 2 * r + len * t, cy + th - 2, len * 0.085, r * tall[i]!, { radius: 3, decorative: true }))
}

// ═══ COVERS ═══
function cover(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout, ps = parts(s.subtitle)
  if (kind === 'section-divider') {
    const f = blue(c), on = onBg(c, f)
    shape(c, f, 0, 0, c.W, c.H, { decorative: true, z: -90 })
    padlock(c, 1300, 210, 460, mix(f, on, 0.92))
    stack(c, [{ t: s.title, role: 'title', size: 116, o: { weight: 700, tracking: -3.5, lineHeight: 1.03 } }, { t: s.subtitle, role: 'subtitle', size: 30, gap: 24, o: { weight: 500 } }], c.M, c.M, 1060, c.H - 2 * c.M, { valign: 'bottom', color: on })
    return
  }
  const end = kind === 'thank-you', px = end ? 0 : 1090, pw = end ? 720 : c.W - 1090
  if (!slidePicture(c, px, 0, pw, c.H)) { const f = blue(c); shape(c, f, px, 0, pw, c.H, { decorative: true }); padlock(c, px + pw / 2 - 170, 330, 340, mix(f, onBg(c, f), 0.9)) }
  if (end) {
    const x = pw + 100, w = c.W - c.M - x, g = 18, rh = 108, fh = ps.length * (rh + g)
    text(c, 'title', [para(s.title)], x, c.M, w, c.bottom + 20 - fh - 80 - c.M, 100, { weight: 700, tracking: -3, lineHeight: 1.03, valign: 'middle', min: 44, color: ink(c), uppercase: false })
    ps.forEach((p, i) => {
      const y = c.bottom + 20 - fh + i * (rh + g), m = labelled(p)
      field(c, x, y, w, rh, { focus: !i })
      if (m) stack(c, [{ t: m.label, role: 'caption', size: 17, o: { weight: 700, color: inkOf(pal(c).primary, paper(c)) } }, { t: m.value, size: 24, gap: 0, o: { weight: 600 } }], x + 36, y + 10, w - 120, rh - 20, { valign: 'middle' })
      else words(c, p, x + 36, y, w - 120, rh, { size: 24, weight: 600, valign: 'middle' })
      if (i) tick(c, x + w - 52, y + rh / 2, 22, green(c)); else shape(c, pal(c).primary, x + w - 56, y + 30, 5, rh - 60, { decorative: true })
    })
    return
  }
  const [lead, ...foot] = ps
  const fy = 590, fh = 156, fw = 1160
  stack(c, [{ t: s.title, role: 'title', size: 124, o: { weight: 700, tracking: -4.5, lineHeight: 1.0 } }], c.M, c.M, px - c.M - 80, fy - c.M - 60, { valign: 'bottom' })
  field(c, c.M, fy, fw, fh, { focus: true })
  secret(c, c.M + 48, fy + fh / 2, 13, 20, ink(c))
  tick(c, c.M + fw - 84, fy + fh / 2, 34, green(c))
  meter(c, c.M, fy + fh + 26, 860, 4, 14)
  stack(c, [{ t: lead, role: 'subtitle', size: 28, o: { color: quiet(c), weight: 500 } }, { t: foot.join('  ·  '), role: 'caption', size: 20, gap: 8, o: { weight: 700 } }], c.M, fy + fh + 82, px - c.M - 70, c.H - 40 - fy - fh - 82)
}

// ═══ CONTENT ═══
/** the points as completed form fields, each ticked; a padlock beside the title */
function body(c: Ctx, s: C<'title-body'>) {
  const lw = 520
  titleText(c, s.title, c.M, c.M - 14, lw, { size: 70, weight: 700, tracking: -2, maxH: 420 })
  padlock(c, c.M + 6, 590, 270, blue(c))
  const x = c.M + lw + 80, w = c.W - c.M - x, n = s.bullets.length, g = 20, size = n > 4 ? 23 : 27, H = c.bottom + 24 - c.M + 4
  const need = s.bullets.map((b) => textNeed(c, 'body', [para(b)], (w - 170) * 0.96, size) + 40), tot = need.reduce((a, b) => a + b, 0) + g * (n - 1), k = Math.min(1, H / tot), ex = Math.max(0, (H - tot) / n)
  let y = c.M - 4
  s.bullets.forEach((b, i) => { const h = need[i]! * k + ex; field(c, x, y, w, h); words(c, b, x + 40, y + 10, w - 170, h - 20, { size, weight: i ? 400 : 700, valign: 'middle' }); tick(c, x + w - 66, y + h / 2, 28, i ? mix(green(c), paper(c), 0) : pal(c).primary); y += h + g })
}
/** the figures as a filled-in form: one long field each, the figure typed large, what it means beside it */
function metrics(c: Ctx, s: C<'metrics'>) {
  const n = s.metrics.length, y0 = head(c, s.title, 1) + 50, g = 22, h = Math.min(230, (c.bottom + 24 - y0 - g * (n - 1)) / n), vw = 560
  const size = Math.min(...s.metrics.map((m) => oneLine(m.value, vw - 60, h * 0.62)))
  s.metrics.forEach((m, i) => {
    const y = y0 + i * (h + g), f = i ? paper(c) : blue(c), on = i ? ink(c) : onBg(c, f)
    field(c, c.M, y, inner(c), h, { fill: f, stroke: i ? edge(c) : f })
    figure(c, m.value, c.M + 44, y, vw - 44, h, { size, weight: 700, tracking: -3, color: i ? inkOf(pal(c).primary, f) : on })
    shape(c, i ? edge(c) : mix(f, on, 0.35), c.M + vw + 10, y + 34, 3, h - 68, { decorative: true })
    stack(c, [{ t: m.label, role: 'heading', size: 33 }, { t: m.detail, size: 23, gap: 4, o: { color: i ? quiet(c) : on } }], c.M + vw + 60, y + 14, inner(c) - vw - 110, h - 28, { color: on, valign: 'middle' })
  })
}
/** the chart in an open white field; the figure in a focused field beside it with the takeaway under it */
function chart(c: Ctx, s: C<'chart'>) {
  const y0 = head(c, s.title, 2, undefined, 56) + 44, H = c.bottom + 24 - y0, rw = 470, cw = inner(c) - rw - 60, kf = keyFigure(s), x = c.M + cw + 60
  field(c, c.M, y0, cw, H)
  nativeChart(c, s, c.M + 34, y0 + 34, cw - 68, H - 62, chartInks(c, isPie(s) ? s.labels.length : s.series.length, (s.chartType === 'bar' && s.series.length === 1 ? [mix(c.bodyBg, pal(c).primary, 0.38), pal(c).primary] : [pal(c).primary, red(c), green(c), amber(c)]).map((h) => inkOf(h, paper(c), 1.8))), { highlightLast: true })
  let y = y0
  if (kf) { field(c, x, y, rw, 170, { focus: true }); figure(c, reading(s, kf.value), x + 36, y, rw - 90, 170, { size: oneLine(reading(s, kf.value), rw - 90, 104), weight: 700, tracking: -3 }); shape(c, pal(c).primary, x + rw - 46, y + 42, 6, 86, { decorative: true }); small(c, kf.label, x + 4, y + 186, rw, 40, { size: 21, weight: 700, color: inkOf(pal(c).primary, c.bodyBg) }); y += 262 }
  words(c, s.takeaway, x + 4, y, rw - 4, y0 + H - y, { size: 28, weight: 500 })
}
/** two e-mail windows side by side: the unsafe one under a red bar with crosses, the safe one under a green bar with ticks */
function comparison(c: Ctx, s: C<'comparison'>) {
  const y0 = head(c, s.title, 2) + 50, g = 44, cw = (inner(c) - g) / 2, H = c.bottom + 24 - y0
  ;[s.left, s.right].forEach((d, i) => {
    const x = c.M + i * (cw + g), col = i ? green(c) : red(c), n = d.bullets.length, size = n > 4 ? 22 : 26
    shape(c, paper(c), x, y0, cw, H, { radius: 24, stroke: edge(c), strokeWidth: 3, animate: 'card' })
    shape(c, col, x, y0, cw, 66, { radius: 24, decorative: true }); shape(c, col, x, y0 + 34, cw, 32, { decorative: true })
    for (let k = 0; k < 3; k++) dot(c, mix(col, '#FFFFFF', 0.75), x + 42 + k * 34, y0 + 33, 9)
    heading(c, d.heading, x + 44, y0 + 86, cw - 88, 84, { size: 37, weight: 700, valign: 'middle' })
    shape(c, edge(c), x + 44, y0 + 180, cw - 88, 2, { decorative: true })
    const rs = rows(n, (k) => textNeed(c, 'body', [para(d.bullets[k]!)], (cw - 180) * 0.97, size) + 12, y0 + 210, H - 240, { gap: 14, maxGap: 40 })
    d.bullets.forEach((b, k) => { (i ? tick : cross)(c, x + 66, rs[k]!.y + 23, 19, col); words(c, b, x + 110, rs[k]!.y, cw - 160, rs[k]!.h, { size }) })
  })
}
/** the question as the message on the left; the answers as radio rows on the right, the right one ringed (and explained) on the presenter's click */
function quiz(c: Ctx, s: C<'quiz'>) {
  const lw = 760, f = blue(c), on = onBg(c, f), n = s.options.length, eh = s.explanation ? 150 : 0
  shape(c, f, 0, 0, lw, c.H, { decorative: true })
  small(c, s.title, c.M, c.M - 6, lw - c.M - 70, 80, { size: 24, weight: 700, color: on })
  text(c, 'title', [para(s.question)], c.M, 200, lw - c.M - 70, c.H - 400, 68, { weight: 700, tracking: -2, lineHeight: 1.1, min: 32, valign: 'middle', color: on, uppercase: false })
  secret(c, c.M, c.H - 110, 9, 13, on, false)
  const x = lw + 80, w = c.W - c.M - x, g = 22, H = c.H - 2 * c.M + 30 - (eh ? eh + 30 : 0), h = Math.min(180, (H - g * (n - 1)) / n), top = c.M - 15 + (H - h * n - g * (n - 1)) / 2
  s.options.forEach((o, i) => { const y = top + i * (h + g); field(c, x, y, w, h); shape(c, 'none', x + 40, y + h / 2 - 22, 44, 44, { shape: 'ellipse', stroke: edge(c), strokeWidth: 5, decorative: true }); words(c, o, x + 116, y + 8, w - 156, h - 16, { size: 28, weight: 600, valign: 'middle' }) })
  const ids: string[] = [], a = s.options[s.answer] ? top + s.answer * (h + g) : undefined, ok = inkOf(green(c), c.bodyBg, 3)
  if (a !== undefined) { ids.push(shape(c, 'none', x - 5, a - 5, w + 10, h + 10, { radius: 28, stroke: ok, strokeWidth: 9 }).id); ids.push(shape(c, ok, x + 50, a + h / 2 - 12, 24, 24, { shape: 'ellipse' }).id) }
  if (s.explanation && eh) ids.push(words(c, s.explanation, x + 4, top + n * (h + g) + 14, w - 8, eh, { size: 25, weight: 500 }).id)
  if (ids.length) reveal(c, ids)
}
/** the habits (or pillars) as keys of different cut on one rail, each with its heading and line under it */
function pillars(c: Ctx, s: C<'pillars'>) {
  const n = s.pillars.length, y1 = head(c, s.title, 3)
  if (s.intro) words(c, s.intro, c.M, y1 + 18, inner(c) * 0.66, 100, { size: 24, color: quiet(c) })
  const g = 56, cw = (inner(c) - g * (n - 1)) / n, y0 = Math.max(400, y1 + (s.intro ? 170 : 110)), cols = [blue(c), inkOf(green(c), c.bodyBg, 2.4), inkOf(amber(c), c.bodyBg, 1.6), ink(c)]
  s.pillars.forEach((p, i) => { const x = c.M + i * (cw + g), r = 62; key(c, x + 14, y0, r, Math.min(cw - 2 * r - 30, 250), cols[i % 4]!, i); shape(c, edge(c), x, y0 + 2 * r + 60, cw, 3, { decorative: true }); stack(c, [{ t: p.heading, role: 'heading', size: 38 }, { t: p.detail, size: 27, gap: 14, o: { color: quiet(c) } }], x, y0 + 2 * r + 92, cw, c.bottom + 20 - y0 - 2 * r - 92) })
}
/** the picture with a password field lying over its foot; the points at the right on a ruled form */
function split(c: Ctx, s: C<'split-image-text'>) {
  const pw = 860, w0 = 560
  splitPicture(c, s, 0, 0, pw, c.H)
  field(c, pw - w0 + 90, c.H - 220, w0, 116, { focus: true }); secret(c, pw - w0 + 130, c.H - 162, 9, 15, ink(c)); 
  const x = pw + 100, w = c.W - c.M - x, y1 = titleText(c, s.title, x, c.M - 14, w, { size: 62, weight: 700, tracking: -1.5, maxH: 280 }) + 44, n = s.bullets.length, bottom = c.H - 250
  const rs = rows(n, (i) => textNeed(c, 'body', [para(s.bullets[i]!)], (w - 62) * 0.97, 27) + 12, y1, bottom - y1, { gap: 20, maxGap: 46 })
  s.bullets.forEach((b, i) => { tick(c, x + 20, rs[i]!.y + 24, 20, i ? green(c) : pal(c).primary); words(c, b, x + 62, rs[i]!.y, w - 62, rs[i]!.h, { size: 27 }) })
}
/** the table as a plain form, ink header; the last column (the answer) picked out in pale blue */
function table(c: Ctx, s: C<'table'>) {
  const y0 = head(c, s.title, 3) + 54, f = solid(ink(c)), mk = markCell(s), last = s.header.length - 1
  nativeTable(c, s, c.M, y0, inner(c), c.bottom + 20 - y0, { headerFill: f, headerColor: onBg(c, f), rowFill: paper(c), altRowFill: paper(c), textColor: ink(c), borderColor: edge(c), firstWeight: 1.15, max: 38, lift: 0.1, highlights: mk ? [{ ...mk, fill: mix(paper(c), pal(c).primary, 0.2) }] : s.rows.map((_, row) => ({ row, column: last, fill: mix(paper(c), pal(c).primary, 0.14) })) })
}
/** the steps as the boxes of a one-time code: one big digit each, the first box in focus, what to do under it */
function process(c: Ctx, s: C<'process'>) {
  const n = s.steps.length, y0 = head(c, s.title, 4) + 90, g = 40, cw = (inner(c) - g * (n - 1)) / n, bh = 330, bw = Math.min(cw, 310)
  s.steps.forEach((p, i) => {
    const x = c.M + i * (cw + g)
    field(c, x, y0, bw, bh, { focus: !i })
    figure(c, String(i + 1), x, y0, bw, bh, { size: 200, align: 'center', weight: 700, color: i ? ink(c) : inkOf(pal(c).primary, paper(c)), animate: false })
    if (i < n - 1) shape(c, edge(c), x + bw + (cw + g - bw) / 2 - 16, y0 + bh / 2 - 4, 32, 8, { radius: 4, decorative: true })
    stack(c, [{ t: p.label, role: 'heading', size: 35 }, { t: p.detail, size: 25, gap: 8, o: { color: quiet(c) } }], x, y0 + bh + 38, cw - 8, c.bottom + 20 - y0 - bh - 38)
  })
}
/** one figure typed into a field as wide as the slide, the picture behind its right end; the reasons in a row under it */
function big(c: Ctx, s: C<'big-number'>) {
  const f = blue(c), on = onBg(c, f), top = 740
  shape(c, f, 0, 0, c.W, top, { decorative: true })
  if (c.photo) slidePicture(c, 1210, 0, c.W - 1210, top)
  const w = 1010
  const y = s.title ? titleText(c, s.title, c.M, c.M - 14, w, { size: 54, weight: 700, tracking: -1.5, color: on, maxH: 130 }) + 34 : c.M + 40
  const fh = 330, fw = 1240
  field(c, c.M, y, fw, fh, { focus: true })
  figure(c, s.value, c.M + 56, y, fw - 160, fh, { size: oneLine(s.value, fw - 160, 250), weight: 700, tracking: -8 })
  shape(c, pal(c).primary, c.M + fw - 84, y + 60, 10, fh - 120, { decorative: true })
  words(c, s.label, c.M, y + fh + 34, w, top - y - fh - 54, { size: 30, weight: 600, color: on })
  const n = s.context.length, g = 56, cw = (inner(c) - g * (n - 1)) / Math.max(1, n)
  s.context.forEach((t, i) => { const x = c.M + i * (cw + g); tick(c, x + 20, top + 78, 20, green(c)); words(c, t, x + 62, top + 54, cw - 62, c.bottom + 30 - top - 54, { size: 26 }) })
}
/** the plan as one long strength bar: a segment per step in red, amber, blue, green; the date over it and the work under it */
function timeline(c: Ctx, s: C<'timeline'>) {
  const n = s.steps.length, y0 = head(c, s.title, 4) + 180, g = 18, cw = (inner(c) - g * (n - 1)) / n, bh = 110, r = ramp(c)
  s.steps.forEach((p, i) => {
    const x = c.M + i * (cw + g), t = (i * 3) / Math.max(1, n - 1), k = Math.min(2, Math.floor(t)), col = mix(r[k]!, r[k + 1]!, t - k)
    shape(c, col, x, y0, cw, bh, { radius: bh / 2, animate: 'card' })
    if (i === n - 1) tick(c, x + cw - bh / 2, y0 + bh / 2, 32, paper(c))
    stack(c, [{ t: p.label, role: 'heading', size: 38 }, { t: p.detail, size: 26, gap: 10, o: { color: quiet(c) } }], x + 8, y0 + bh + 44, cw - 24, c.bottom + 20 - y0 - bh - 44)
  })
}

export const SET: R5Set = {
  variants: {
    'title-body': { 'spw-form': { draw: body, fits: wide } },
    metrics: { 'spw-fields': { draw: metrics, fits: wide } },
    chart: { 'spw-open-field': { draw: chart, fits: wide } },
    comparison: { 'spw-mails': { draw: comparison, fits: wide } },
    quiz: { 'spw-radio': { draw: quiz, fits: wide } },
    pillars: { 'spw-keys': { draw: pillars, fits: wide } },
    'split-image-text': { 'spw-sign-in': { draw: split, fits: wide } },
    table: { 'spw-sheet': { draw: table, fits: wide } },
    process: { 'spw-code': { draw: process, fits: wide } },
    'big-number': { 'spw-typed': { draw: big, own: true, fits: wide } },
    timeline: { 'spw-strength': { draw: timeline, fits: wide } },
  },
  covers: { 'spw-cover': { draw: cover, fits: wide } },
}
