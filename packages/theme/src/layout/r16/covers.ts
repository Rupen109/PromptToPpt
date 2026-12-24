import { inner, labelled, mix, pal, parts, shape, slidePicture, type Cover } from '../r15/kit'
import { acc, box, hair, ink, line, mainFill, need, onFill, oneSize, plate, pri, put, quiet, shade, statusFill } from './kit'
import type { Ctx } from '../primitives'

type S = Cover & { layout?: string }
const isTitle = (s: S) => s.layout !== 'section-divider' && s.layout !== 'thank-you'
/** a picture in a plain rectangular frame; false when the slide has none */
/** (a frame much wider than tall keeps the upper part of its photo, where a head is: the middle cut it off, 2026-12-24) */
const framed = (c: Ctx, x: number, y: number, w: number, h: number) => { if (!slidePicture(c, x, y, w, h, w > h * 1.6 ? { focus: { x: 0.5, y: 0.15 } } : {})) return false; shape(c, 'none', x, y, w, h, { stroke: hair(c), strokeWidth: 2, decorative: true }); return true }
/** the title at the largest size (up to max) that fits its room; returns its height */
const titleIn = (c: Ctx, t: string, x: number, y: number, w: number, h: number, max: number, o: { color?: string; align?: 'left' | 'center'; valign?: 'top' | 'bottom' | 'middle' } = {}) => {
  const px = oneSize(c, 'title', [{ t, w, h }], max, 34), th = need(c, 'title', t, w, px)
  put(c, 'title', t, x, o.valign === 'bottom' ? y + h - th : o.valign === 'middle' ? y + (h - th) / 2 : y, w, th, px, { color: o.color ?? ink(c), align: o.align ?? 'left' })
  return th
}
/** "Label: value" lines, or plain ones, as ruled rows with the label in a column of its own */
const facts = (c: Ctx, ps: string[], x: number, y: number, w: number, o: { rowH?: number; max?: number; ruleTop?: boolean } = {}) => {
  const rowH = o.rowH ?? 62, two = ps.some((p) => labelled(p)), lw = two ? Math.round(w * 0.3) : 0
  const px = oneSize(c, 'body', ps.map((p) => ({ t: labelled(p)?.value ?? p, w: w - (labelled(p) ? lw : 0), h: rowH - 10 })), o.max ?? 28, 16)
  if (o.ruleTop !== false) line(c, x, y, w)
  ps.forEach((p, i) => {
    const m = labelled(p), by = y + i * rowH
    if (m) put(c, 'heading', m.label, x, by + 4, lw - 12, rowH - 8, oneSize(c, 'heading', ps.map((q) => ({ t: labelled(q)?.label ?? '', w: lw - 12, h: rowH - 8 })), px, 15), { color: pri(c), valign: 'middle' })
    put(c, 'body', m?.value ?? p, x + (m ? lw : 0), by + 4, w - (m ? lw : 0), rowH - 8, px, { valign: 'middle', color: m ? ink(c) : quiet(c) })
    line(c, x, by + rowH - 1, w)
  })
  return ps.length * rowH
}
const doubleRule = (c: Ctx, x: number, y: number, w: number) => { shape(c, pal(c).primary, x, y, w, 8, { decorative: true }); shape(c, pal(c).primary, x, y + 14, w, 2, { decorative: true }) }

/** Board Paper: the words in a column between double rules, the picture beside them in a plain frame */
export function boardCover(c: Ctx, s: S) {
  const ps = parts(s.subtitle), M = c.M, pic = isTitle(s) && !!c.photo, pw = pic ? Math.round(inner(c) * 0.36) : 0, w = inner(c) - (pw ? pw + 88 : 0), top = M + 24, bottom = c.H - M - 40
  if (pic) framed(c, c.W - M - pw, top, pw, bottom - top)
  doubleRule(c, M, top, w)
  if (s.layout === 'section-divider') { titleIn(c, s.title, M, c.H * 0.3, w * 0.8, c.H * 0.24, 84, { valign: 'bottom', color: pri(c) }); if (s.subtitle) put(c, 'subtitle', s.subtitle, M, c.H * 0.54 + 36, w * 0.7, c.H * 0.22, oneSize(c, 'subtitle', [{ t: s.subtitle, w: w * 0.7, h: c.H * 0.22 }], 34, 20), { color: quiet(c) }); line(c, M, bottom, w); return }
  const kicker = ps.length > 1 && isTitle(s) ? ps[0]! : '', rest = kicker ? ps.slice(1) : ps
  if (kicker) put(c, 'heading', kicker, M, top + 44, w, 44, oneSize(c, 'heading', [{ t: kicker, w, h: 44 }], 30, 18), { color: acc(c), valign: 'middle' })
  const fh = Math.min(rest.length, 5) * 66, room = bottom - fh - 48 - (top + 110)
  titleIn(c, s.title, M, top + 110, w, room, 92, { color: pri(c), valign: 'middle' })
  if (rest.length) facts(c, rest.slice(0, 5), M, bottom - fh, w, { rowH: 66 })
}
/** Management Report: the picture as a strip across the head of the page, the title under it, the facts in columns at the foot */
export function reportCover(c: Ctx, s: S) {
  const ps = parts(s.subtitle).slice(0, 4), M = c.M, W = inner(c)
  if (s.layout === 'section-divider') {
    const b = Math.round(c.H * 0.34), y = b + 12 + 64, h = Math.round(c.H * 0.24)
    shape(c, mainFill(c), 0, 0, c.W, b, { decorative: true }); shape(c, pal(c).accent, 0, b, c.W, 12, { decorative: true })
    const th = titleIn(c, s.title, M, y, W * 0.86, h, 80)
    if (s.subtitle) put(c, 'subtitle', s.subtitle, M, y + th + 28, W * 0.8, c.H * 0.16, oneSize(c, 'subtitle', [{ t: s.subtitle, w: W * 0.8, h: c.H * 0.16 }], 34, 20), { color: quiet(c) })
    return
  }
  const strip = isTitle(s) ? Math.round(c.H * 0.4) : 40, pic = isTitle(s) && slidePicture(c, 0, 0, c.W, strip)
  if (!pic) shape(c, mainFill(c), 0, 0, c.W, isTitle(s) ? 40 : strip, { decorative: true })
  const top = pic ? strip : 40
  if (pic) shape(c, pal(c).primary, 0, strip, c.W, 12, { decorative: true })
  const colsH = ps.length ? 128 : 0, footY = c.H - M - 40 - colsH, ty = top + 60, room = footY - 44 - ty
  titleIn(c, s.title, M, ty, W * 0.86, room, 78, { valign: 'middle' })
  if (!ps.length) return
  line(c, M, footY, W); shape(c, pal(c).accent, M, footY - 2, 120, 6, { decorative: true })
  const g = 40, w = (W - g * (ps.length - 1)) / ps.length, px = oneSize(c, 'body', ps.map((p) => ({ t: labelled(p)?.value ?? p, w, h: 68 })), 28, 16), any = ps.some((p) => labelled(p))
  ps.forEach((p, i) => { const m = labelled(p), x = M + i * (w + g); if (m) put(c, 'caption', m.label, x, footY + 24, w, 32, 23, { color: quiet(c) }); put(c, 'body', m?.value ?? p, x, footY + (any ? 58 : 26), w, 70, px, { weight: 600 }) })
}
/** Audit Committee: a solid panel with the title, and the document-control box of a formal report beside it */
export function auditCover(c: Ctx, s: S) {
  const ps = parts(s.subtitle).slice(0, 6), M = c.M, f = mainFill(c), on = onFill(c, f), pw = Math.round(c.W * 0.46)
  if (s.layout === 'section-divider') {
    const h = Math.round(c.H * 0.46), y = Math.round(c.H * 0.24)
    shape(c, f, 0, y, c.W, h, { decorative: true }); shape(c, pal(c).accent, 0, y + h, c.W, 10, { decorative: true })
    titleIn(c, s.title, M, y + 50, inner(c), h - (s.subtitle ? 190 : 100), 80, { color: on, valign: s.subtitle ? 'bottom' : 'middle' })
    if (s.subtitle) put(c, 'subtitle', s.subtitle, M, y + h - 124, inner(c), 90, oneSize(c, 'subtitle', [{ t: s.subtitle, w: inner(c), h: 90 }], 32, 18), { color: mix(f, on, 0.85) })
    return
  }
  if (!isTitle(s)) { // the closing page: the panel across the head, the facts under it, the footer on the plain page
    const h = Math.round(c.H * 0.46), lines = ps.slice(0, 5)
    shape(c, f, 0, 0, c.W, h, { decorative: true }); shape(c, pal(c).accent, 0, h, c.W, 10, { decorative: true })
    titleIn(c, s.title, M, M, inner(c), h - M - 48, 80, { color: on, valign: 'bottom' })
    if (lines.length) facts(c, lines, M, h + 56, inner(c) * 0.7, { rowH: Math.min(76, (c.H - M - 40 - h - 56) / lines.length), ruleTop: false })
    return
  }
  shape(c, f, 0, 0, pw, c.H, { decorative: true }); shape(c, pal(c).accent, pw, 0, 10, c.H, { decorative: true })
  const x = pw + 10 + 80, w = c.W - M - x, top = M + 20, bottom = c.H - M - 40
  titleIn(c, s.title, M, top, pw - M - 72, bottom - top, 76, { color: on, valign: 'middle' })
  const rowH = 74, th = ps.length * rowH, pic = !!c.photo, ph = pic ? bottom - top - (th ? th + 40 : 0) : 0, y = pic ? top + ph + 40 : Math.round(top + (bottom - top - th) / 2)
  if (pic) framed(c, x, top, w, ph)
  if (!ps.length) return
  const lw = ps.some((p) => labelled(p)) ? Math.round(w * 0.36) : 0, vp = oneSize(c, 'body', ps.map((p) => ({ t: labelled(p)?.value ?? p, w: w - (labelled(p) ? lw : 0) - 44, h: rowH - 14 })), 26, 15), lp = oneSize(c, 'heading', ps.map((p) => ({ t: labelled(p)?.label ?? '', w: Math.max(80, lw - 36), h: rowH - 14 })), 25, 15)
  if (lw) shape(c, shade(c), x, y, lw, th)
  box(c, x, y, w, th)
  ps.forEach((p, i) => { const m = labelled(p), by = y + i * rowH; if (i) line(c, x, by, w); if (m) put(c, 'heading', m.label, x + 22, by + 6, lw - 36, rowH - 12, lp, { valign: 'middle' }); put(c, 'body', m?.value ?? p, x + (m ? lw : 0) + 22, by + 6, w - (m ? lw : 0) - 44, rowH - 12, vp, { valign: 'middle' }) })
}
/** Project Status: the index band of every slide, wider; the title; the facts as cells along the foot, a status word filled in its own colour */
export function statusCover(c: Ctx, s: S) {
  const ps = parts(s.subtitle).slice(0, 4), M = c.M, b = Math.round(M * 0.42), x = M, W = inner(c)
  shape(c, mix(c.bodyBg, ink(c), 0.12), 0, 0, b, c.H, { decorative: true })
  if (s.layout === 'section-divider') {
    shape(c, pal(c).primary, 0, c.H * 0.32, b, c.H * 0.3, { decorative: true })
    titleIn(c, s.title, x, c.H * 0.32, W * 0.84, c.H * 0.3, 84, { valign: 'middle' }); line(c, x, c.H * 0.62 + 30, W)
    if (s.subtitle) put(c, 'subtitle', s.subtitle, x, c.H * 0.62 + 56, W * 0.8, c.H * 0.2, oneSize(c, 'subtitle', [{ t: s.subtitle, w: W * 0.8, h: c.H * 0.2 }], 34, 20), { color: quiet(c) })
    return
  }
  const top = M, foot = c.H - M - 40, ch = ps.length ? 148 : 0, pic = !!c.photo, pw = pic ? Math.round(W * 0.36) : 0, th = foot - ch - 40 - top, tw = W - (pw ? pw + 72 : 0)
  if (pic) framed(c, c.W - M - pw, top, pw, th)
  shape(c, pal(c).primary, 0, top, b, th, { decorative: true })
  titleIn(c, s.title, x, top, tw, th, 86, { valign: 'middle' })
  if (!ps.length) return
  const g = 16, w = (W - g * (ps.length - 1)) / ps.length, any = ps.some((p) => labelled(p)), vp = oneSize(c, 'heading', ps.map((p) => ({ t: labelled(p)?.value ?? p, w: w - 56, h: any ? 66 : 110 })), 28, 16)
  ps.forEach((p, i) => {
    const m = labelled(p), v = m?.value ?? p, cx = x + i * (w + g), y = foot - ch, st = statusFill(c, v)
    shape(c, plate(c), cx, y, w, ch, { animate: 'card' }); shape(c, st ?? pal(c).primary, cx, y, w, 6, { decorative: true })
    if (m) put(c, 'caption', m.label, cx + 28, y + 24, w - 56, 34, 23, { color: quiet(c, plate(c)) })
    if (st) shape(c, st, cx + 28, y + (any ? 78 : 60), 26, 26, { decorative: true })
    put(c, 'heading', v, cx + 28 + (st ? 42 : 0), y + (any ? 60 : 20), w - 56 - (st ? 42 : 0), any ? 66 : 110, vp, { valign: 'middle' })
  })
}
/** Official Briefing: a formal title page, centred inside a double border; the closing page keeps the border and may carry the picture beside the words */
export function officialCover(c: Ctx, s: S) {
  const ps = parts(s.subtitle).slice(0, 5), a = 48, k = pal(c).primary, foot = isTitle(s) ? a : 96, bh = c.H - a - foot
  shape(c, 'none', a, a, c.W - 2 * a, bh, { stroke: k, strokeWidth: 8, decorative: true }); shape(c, 'none', a + 16, a + 16, c.W - 2 * a - 32, bh - 32, { stroke: k, strokeWidth: 2, decorative: true })
  const pic = s.layout === 'thank-you' && !!c.photo, pad = 72, pw = pic ? Math.round(c.W * 0.32) : 0, x = a + pad + (pw ? pw + 72 : 0), w = c.W - a - pad - x, top = a + pad, bottom = a + bh - pad
  if (pic) framed(c, a + pad, top, pw, bottom - top)
  const cw = w * (pic ? 1 : 0.84), cx = x + (w - cw) / 2, kicker = isTitle(s) && ps.length > 1 ? ps[0]! : '', rest = kicker ? ps.slice(1) : ps
  const rp = oneSize(c, 'subtitle', rest.map((p) => ({ t: p, w: cw, h: 54 })), 30, 17), rh = rest.length * 54, kh = kicker ? 84 : 0
  if (kicker) put(c, 'heading', kicker, cx, top, cw, 56, oneSize(c, 'heading', [{ t: kicker, w: cw, h: 56 }], 32, 18), { color: acc(c), align: 'center', valign: 'middle' })
  const room = bottom - top - kh - rh - (rh ? 120 : 0), px = oneSize(c, 'title', [{ t: s.title, w: cw, h: room }], 84, 34), th = need(c, 'title', s.title, cw, px)
  const y = top + kh + (room - th) * 0.5
  put(c, 'title', s.title, cx, y, cw, th, px, { color: pri(c), align: 'center' })
  if (!rest.length) return
  const ly = y + th + 44, lw = 320
  shape(c, k, x + (w - lw) / 2, ly, lw, 5, { decorative: true }); shape(c, k, x + (w - lw) / 2, ly + 10, lw, 2, { decorative: true })
  rest.forEach((p, i) => put(c, 'subtitle', p, cx, ly + 40 + i * 54, cw, 54, rp, { align: 'center', valign: 'middle', color: i === 0 ? ink(c) : quiet(c) }))
}
