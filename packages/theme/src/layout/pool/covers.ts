import { card, duo, scaledSize } from '../primitives'
import { metricOptsFor, textWidth } from '../../text-metrics'
import { accentOn, inkOn, k, mix, onBg, para, picture, shape, solid, strong, text, textNeed, type Cover, type Ctx, type Mood } from './kit'

/**
 * Pool group "covers" (docs/TEMPLATE_REDESIGN_PLAN.md "Round 8"): shared covers. A cover draws the template's title slide, its section dividers and its closing slide
 * (one composition, the same words: a title and an optional subtitle), with the slide's picture when there is one (`c.photo`).
 * Every one takes its colours, fonts and card style from the template, and is drawn on 16:9 and 4:3 (1:1 and 9:16 use the kit's own cover).
 */

type Kind = 'title' | 'section-divider' | 'thank-you'
/** which of the three cover slides is being drawn (the content's own layout) */
const kindOf = (s: Cover): Kind => ((s as { layout?: Kind }).layout ?? 'title')
/** landscape canvases: 16:9 and 4:3 */
const land = (c: Ctx) => c.W / c.H >= 1.3
/** the title size: biggest on the title slide, a step smaller on section and closing slides, scaled down on the narrower 4:3 canvas */
const tSize = (c: Ctx, s: Cover, max = 88) => Math.round((kindOf(s) === 'title' ? max : max - 8) * Math.min(1, (c.W / 1920) * 1.15))
/** the title's runs: plain, or the template's 'duo' treatment (the closing words italic and in a brand colour that reads on `bg`) */
const tParas = (c: Ctx, t: string, bg: string) => (c.style.header === 'duo' ? [duo(t, accentOn(c, bg))] : [para(t)])
/** height the title / subtitle needs at `size` in `w` (never more than `room`) */
// capitals are measured a little narrower than the box: some heavy fonts set them wider than the width table says, and the spare line height keeps them off the subtitle
const tNeed = (c: Ctx, t: string, w: number, size: number, room: number) => Math.min(room, Math.ceil(textNeed(c, 'title', [para(t)], c.style.uppercaseHeadings ? w * 0.9 : w, size) * 1.06))
const sNeed = (c: Ctx, t: string | undefined, w: number, size: number, room: number) => (t ? Math.min(room, Math.ceil(textNeed(c, 'subtitle', [para(t)], w, size) * 1.04)) : 0)

interface CopyOpts {
  size?: number
  /** the colour behind the words (for the duo run and the readable ink) */
  bg?: string
  color?: string
  subColor?: string
  align?: 'left' | 'center' | 'right'
  valign?: 'top' | 'middle' | 'bottom'
  gap?: number
  rotation?: number
  /** a short rule between the title and the subtitle, in this colour */
  rule?: string
  subSize?: number
}
/**
 * The title with its subtitle under it, as one block placed in a room (top, middle or bottom): the title takes the height it needs at its size (shrinking only when the room is short),
 * the subtitle follows it. Returns where the block starts and ends.
 */
function copy(c: Ctx, s: Cover, x: number, top: number, w: number, room: number, o: CopyOpts = {}) {
  const size = o.size ?? tSize(c, s)
  const subSize = o.subSize ?? 30
  const gap = s.subtitle ? (o.gap ?? 28) + (o.rule ? 30 : 0) : 0
  const subH = sNeed(c, s.subtitle, w, subSize, Math.round(room * 0.36))
  const tH = tNeed(c, s.title, w, size, room - subH - gap)
  const block = tH + gap + subH
  const y0 = Math.round(o.valign === 'top' ? top : o.valign === 'bottom' ? top + room - block : top + (room - block) / 2)
  const bg = o.bg ?? c.bodyBg
  const align = o.align ?? 'left'
  const rot = o.rotation ? { rotation: o.rotation } : {}
  text(c, 'title', tParas(c, s.title, bg), x, y0, w, tH, size, { color: o.color ?? 'textPrimary', valign: 'top', min: Math.min(44, size), align, ...rot })
  if (o.rule && s.subtitle) shape(c, o.rule, align === 'center' ? x + w / 2 - 40 : align === 'right' ? x + w - 80 : x, y0 + tH + 22, 80, 8, { radius: 4, animate: 'accent', ...rot })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], x, y0 + tH + gap, w, subH, subSize, { color: o.subColor ?? o.color ?? 'textSecondary', min: 20, align, animate: 'body', ...rot })
  return { y0, end: y0 + block, tH }
}

// ═════════════════════════════ BOLD ═════════════════════════════

/**
 * A wide ribbon of the brand colour tilted across the slide, the title and subtitle set on it at the same angle; the picture fills the slide behind it
 * (without one, a thin accent ribbon runs parallel under the main one on the plain page).
 */
function tiltedBand(c: Ctx, s: Cover) {
  const ang = -4
  const fill = solid(k(c).primary)
  const fg = onBg(c, fill)
  if (c.photo) picture(c, c.photo, 0, 0, c.W, c.H)
  const bh = Math.round(c.H * 0.5), by = Math.round((c.H - bh) / 2)
  shape(c, solid(k(c).accent), -c.W * 0.1, c.photo ? by - 46 : by + bh + 30, c.W * 1.2, 22, { rotation: ang, decorative: true })
  shape(c, fill, -c.W * 0.1, by, c.W * 1.2, bh, { rotation: ang, animate: 'card' })
  copy(c, s, c.M + 20, by + 76, c.W - 2 * c.M - 40, bh - 152, { size: tSize(c, s, 96), bg: fill, color: fg, rotation: ang, gap: 20 })
}

/**
 * A giant disc of the brand colour bleeds off the left of the slide and holds the title; the picture sits in a smaller circle that overlaps the disc's right edge
 * (without one, an accent ring and a dot in its place).
 */
function giantDisc(c: Ctx, s: Cover) {
  const r = Math.round(Math.min(c.H * 0.75, c.W * 0.4)), cx = Math.round(c.W * 0.3), cy = Math.round(c.H / 2)
  const fill = solid(k(c).primary)
  const fg = onBg(c, fill)
  shape(c, fill, cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', decorative: true })
  const d = Math.round(Math.min(c.H * 0.5, c.W * 0.3))
  const px = Math.min(c.W - c.M - d, Math.round(cx + r - d * 0.35)), py = Math.round(c.H * 0.6 - d / 2)
  if (c.photo) {
    shape(c, c.bodyBg, px - 14, py - 14, d + 28, d + 28, { shape: 'ellipse', decorative: true })
    picture(c, c.photo, px, py, d, d, { clip: 'circle' })
  } else {
    shape(c, 'none', px, py, d, d, { shape: 'ring', stroke: strong(c), strokeWidth: 10, decorative: true })
    shape(c, solid(k(c).accent), px + d * 0.62, py - d * 0.06, d * 0.3, d * 0.3, { shape: 'ellipse', decorative: true })
  }
  const x = c.M, w = Math.min(px - 50, cx + Math.round(r * 0.62)) - x
  copy(c, s, x, Math.round(c.H * 0.2), w, Math.round(c.H * 0.6), { size: tSize(c, s, 92), bg: fill, color: fg, rule: accentOn(c, fill), subSize: 32 })
}

/**
 * The upper part of the slide is a field of the brand colour with the title standing on its lower edge; the picture is a block that straddles that edge
 * at the right, over an accent block offset behind it (without one, an accent disc sinks into the edge like a setting sun); the subtitle sits on the page under the field.
 */
function fieldOverlap(c: Ctx, s: Cover) {
  const fy = Math.round(c.H * 0.6)
  const fill = solid(k(c).primary)
  const fg = onBg(c, fill)
  const bx = Math.round(c.W * 0.6), bw = c.W - c.M - bx
  const acc = solid(k(c).accent)
  if (!c.photo) {
    const d = Math.round(Math.min(bw, c.H * 0.44))
    shape(c, acc, bx + (bw - d) / 2, fy - d / 2, d, d, { shape: 'ellipse', decorative: true })
  }
  shape(c, fill, 0, 0, c.W, fy, { animate: false })
  if (c.photo) {
    const py = Math.round(c.H * 0.24), ph = c.bottom - py - 18
    const r = Math.min(c.theme.radius, 16)
    shape(c, acc, bx + 18, py + 18, bw, ph, { radius: r })
    picture(c, c.photo, bx, py, bw, ph, { radius: r })
  }
  const x = c.M, w = bx - 70 - x
  text(c, 'title', tParas(c, s.title, fill), x, c.M, w, fy - 56 - c.M, tSize(c, s, 92), { color: fg, valign: 'bottom', min: 40 })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], x, fy + 44, w, c.bottom - fy - 44, 32, { color: 'textSecondary', min: 20, animate: 'body' })
}

/**
 * A great arrow of the brand colour runs in from the left edge and points right, the title and subtitle inside it; the picture fills the right of the slide,
 * the arrow's tip cutting into it (without one, three outlined chevrons carry the arrow on).
 */
function arrowField(c: Ctx, s: Cover) {
  const ay = Math.round(c.H * 0.17), ah = Math.round(c.H * 0.66), aw = Math.round(c.W * 0.72)
  const tip = Math.round(ah * 0.36)
  const fill = solid(k(c).primary)
  const fg = onBg(c, fill)
  if (c.photo) picture(c, c.photo, Math.round(c.W * 0.58), 0, c.W - Math.round(c.W * 0.58), c.H)
  else {
    const cw = Math.round(ah * 0.26), step = Math.round(cw * 0.7)
    for (let i = 0; i < 3; i++) {
      const x = aw + 34 + i * step
      if (x + cw > c.W - c.M * 0.4) break
      shape(c, 'none', x, ay + ah * 0.22, cw, ah * 0.56, { shape: 'polygon', points: [[0, 0], [0.45, 0], [1, 0.5], [0.45, 1], [0, 1], [0.55, 0.5]], stroke: strong(c), strokeWidth: 4, opacity: 1 - i * 0.3, decorative: true })
    }
  }
  shape(c, fill, 0, ay, aw, ah, { shape: 'polygon', points: [[0, 0], [1 - tip / aw, 0], [1, 0.5], [1 - tip / aw, 1], [0, 1]], animate: 'card' })
  copy(c, s, c.M, ay + 56, aw - tip - 30 - c.M, ah - 112, { bg: fill, color: fg })
}

/**
 * The picture in the template's own photo frame, fitted to a box: a circle or hexagon (square, centred in the box), an arch, a diagonal cut, a tilted white-bordered print,
 * an outlined frame offset behind it, or a plain picture with the template's corner radius.
 */
function framed(c: Ctx, ph: NonNullable<Ctx['photo']>, x: number, y: number, w: number, h: number) {
  const st = c.style.photo
  const r = Math.min(c.theme.radius, 24)
  if (st === 'circle' || st === 'hex') {
    const d = Math.min(w, h)
    picture(c, ph, x + (w - d) / 2, y + (h - d) / 2, d, d, { clip: st })
  } else if (st === 'arch') picture(c, ph, x, y, w, h, { clip: 'arch' })
  else if (st === 'diagonal' || st === 'split') picture(c, ph, x, y, w, h, { clip: st === 'split' ? 'diagonal-flip' : 'diagonal' })
  else if (st === 'polaroid') {
    const b = Math.round(Math.min(w, h) * 0.05)
    shape(c, '#FFFFFF', x, y, w, h, { radius: 6, rotation: 2, stroke: mix(k(c).textSecondary, '#FFFFFF', 0.8), strokeWidth: 2 })
    picture(c, ph, x + b, y + b, w - 2 * b, h - 3 * b, { rotation: 2, radius: 2 })
  } else if (st === 'frame') {
    shape(c, 'none', x + 22, y + 22, w - 22, h - 22, { radius: r, stroke: strong(c), strokeWidth: 4, decorative: true })
    picture(c, ph, x, y, w - 22, h - 22, { radius: r })
  } else picture(c, ph, x, y, w, h, { radius: r })
}
/** a sheet: the template's card, over a plain patch of the page so a picture never shows through an outlined card */
function sheet(c: Ctx, x: number, y: number, w: number, h: number) {
  shape(c, c.bodyBg, x, y, w, h, { radius: c.style.card === 'paper' ? 6 : c.theme.radius, animate: false })
  return card(c, x, y, w, h)
}

// ═════════════════════════════ CLEAN ═════════════════════════════

/**
 * The picture fills the upper two thirds of the slide (a soft tint of the brand colour without one); a sheet in the template's card style rises over its lower part,
 * the title on its left and the subtitle in a column on its right.
 */
function bottomSheet(c: Ctx, s: Cover) {
  const fh = Math.round(c.H * 0.66)
  if (c.photo) picture(c, c.photo, 0, 0, c.W, fh)
  else {
    shape(c, mix(k(c).primary, c.bodyBg, 0.84), 0, 0, c.W, fh, { animate: false })
    const d = Math.round(c.H * 0.5)
    shape(c, 'none', c.W - c.M - d * 0.8, -d * 0.3, d, d, { shape: 'ring', stroke: mix(k(c).primary, c.bodyBg, 0.55), strokeWidth: 3, decorative: true })
  }
  const y = Math.round(c.H * 0.42), x = c.M + 40, w = c.W - 2 * x, h = c.bottom - y
  const pad = sheet(c, x, y, w, h) + 24
  const iw = w - 2 * pad, ih = h - 2 * pad
  shape(c, strong(c), x + pad, y + pad - 4, 64, 8, { radius: 4, animate: 'accent' })
  const tw = Math.round(iw * 0.6)
  if (!s.subtitle || hasLongWord(c, s.subtitle, iw - tw - 90, 30)) { copy(c, s, x + pad, y + pad + 20, iw, ih - 20, { size: tSize(c, s, 84) }); return }
  text(c, 'title', tParas(c, s.title, c.bodyBg), x + pad, y + pad + 20, tw, ih - 20, tSize(c, s, 84), { valign: 'middle', min: 40 })
  const sx = x + pad + tw + 50
  shape(c, mix(k(c).textSecondary, c.bodyBg, 0.7), sx, y + pad + 20, 3, ih - 20, { decorative: true })
  text(c, 'subtitle', [para(s.subtitle)], sx + 40, y + pad + 20, x + w - pad - sx - 40, ih - 20, 30, { color: 'textSecondary', valign: 'middle', min: 20, animate: 'body' })
}

/**
 * A Z across the slide: the title large at the top left, the picture at the bottom right in the template's photo frame, the subtitle at the bottom left on the picture's foot line
 * (without a picture, a quarter disc of the brand colour fills the bottom-right corner, an accent ring on its edge).
 */
function staggeredPair(c: Ctx, s: Cover) {
  const top = c.M + 10
  const tw = Math.round(c.W * 0.7) - c.M
  const size = tSize(c, s, 96)
  const tH = tNeed(c, s.title, tw, size, Math.round(c.H * 0.4))
  text(c, 'title', tParas(c, s.title, c.bodyBg), c.M, top, tw, tH, size, { valign: 'top', min: 40 })
  const px = Math.round(c.W * 0.52), py = Math.max(top + tH + 60, Math.round(c.H * 0.42)), pw = c.W - c.M - px, ph = c.bottom - py
  const lw = px - 70 - c.M
  if (c.photo) framed(c, c.photo, px, py, pw, ph)
  else {
    const R = Math.round(Math.min(c.H * 0.52, c.W * 0.36))
    shape(c, solid(k(c).primary), c.W - R, c.H - R, 2 * R, 2 * R, { shape: 'ellipse', decorative: true })
    const d = Math.round(R * 0.34)
    shape(c, 'none', c.W - R - d / 2 + R * 0.02, c.H - R * 0.72 - d / 2, d, d, { shape: 'ring', stroke: strong(c), strokeWidth: 6, decorative: true })
  }
  const sw = c.photo ? lw : Math.min(lw, c.W - Math.round(Math.min(c.H * 0.52, c.W * 0.36)) - 90 - c.M)
  if (s.subtitle) {
    const sh = sNeed(c, s.subtitle, sw, 32, ph)
    shape(c, strong(c), c.M, c.bottom - sh - 40, 110, 8, { radius: 4, animate: 'accent' })
    text(c, 'subtitle', [para(s.subtitle)], c.M, c.bottom - sh, sw, sh, 32, { color: 'textSecondary', valign: 'bottom', min: 20, animate: 'body' })
  } else shape(c, strong(c), c.M, c.bottom - 8, 110, 8, { radius: 4, animate: 'accent' })
}

/**
 * One large card in the template's style frames the whole slide; inside it the title and subtitle on the left and, past a hairline, the picture in the template's
 * photo frame (without one, the subtitle takes the right-hand side in larger type; with neither, the title is centred in the card).
 */
function framedPair(c: Ctx, s: Cover) {
  const x = c.M, y = c.M, w = c.W - 2 * c.M, h = c.bottom - c.M
  const pad = sheet(c, x, y, w, h) + 30
  const ix = x + pad, iy = y + pad, iw = w - 2 * pad, ih = h - 2 * pad
  if (!c.photo && !s.subtitle) {
    shape(c, strong(c), ix + iw / 2 - 50, iy + ih * 0.22, 100, 8, { radius: 4, animate: 'accent' })
    copy(c, s, ix + iw * 0.08, iy + ih * 0.22 + 30, iw * 0.84, ih * 0.6, { align: 'center', size: tSize(c, s, 92) })
    return
  }
  const lw = Math.round(iw * 0.5)
  const dx = ix + lw + 50
  shape(c, mix(k(c).textSecondary, c.bodyBg, 0.72), dx, iy, 3, ih, { decorative: true })
  shape(c, strong(c), ix, iy, 64, 8, { radius: 4, animate: 'accent' })
  const rx = dx + 50, rw = ix + iw - rx
  if (c.photo) {
    copy(c, s, ix, iy + 40, lw, ih - 40, { size: tSize(c, s, 80) })
    framed(c, c.photo, rx, iy, rw, ih)
  } else {
    // the right-hand pane: a soft panel of the brand colour with the subtitle at its foot
    const pane = mix(k(c).primary, c.bodyBg, 0.76)
    shape(c, pane, rx, iy, rw, ih, { radius: Math.min(c.theme.radius, 20), animate: false })
    const d = Math.round(Math.min(rw, ih) * 0.34)
    shape(c, 'none', rx + rw - d - 40, iy + 40, d, d, { shape: 'ring', stroke: mix(k(c).primary, pane, 0.4), strokeWidth: 4, decorative: true })
    if (hasLongWord(c, s.subtitle, rw - 88, 32)) { copy(c, s, ix, iy + 40, lw, ih - 40, { size: tSize(c, s, 88) }); return }
    text(c, 'title', tParas(c, s.title, c.bodyBg), ix, iy + 40, lw, ih - 40, tSize(c, s, 88), { valign: 'middle', min: 40 })
    text(c, 'subtitle', [para(s.subtitle ?? '')], rx + 44, iy + ih * 0.4, rw - 88, ih * 0.6 - 44, 32, { color: 'textPrimary', valign: 'bottom', min: 20, animate: 'body' })
  }
}

/**
 * A single upright page stands in the middle of the slide on a soft vertical band of the brand colour: the picture at its head, the title and subtitle centred under it
 * (without a picture, the words sit in the middle of the page under an accent rule).
 */
function centrePage(c: Ctx, s: Cover) {
  const cw = Math.round(Math.min(c.W * 0.52, Math.max(c.W * 0.44, 806)))
  const x = Math.round((c.W - cw) / 2), y = c.M, h = c.bottom - c.M
  shape(c, mix(k(c).primary, c.bodyBg, 0.86), x - 70, 0, cw + 140, c.H, { decorative: true })
  const pad = sheet(c, x, y, cw, h) + 14
  const ix = x + pad, iw = cw - 2 * pad
  if (c.photo) {
    // the picture gives way to a long title (the words keep their size and some slack, the picture gets shorter, never below a quarter of the page)
    const size = tSize(c, s, 76)
    const need = tNeed(c, s.title, iw, size, h) + (s.subtitle ? sNeed(c, s.subtitle, iw, 30, h) + 28 : 0) + 30
    const ph = Math.round(Math.max(h * 0.26, Math.min(h * (s.subtitle ? 0.4 : 0.46), h - 2 * pad - 48 - need)))
    picture(c, c.photo, ix, y + pad, iw, ph, { radius: Math.min(c.theme.radius, 20) })
    copy(c, s, ix, y + pad + ph + 48, iw, h - 2 * pad - ph - 48, { align: 'center', size })
  } else {
    shape(c, strong(c), x + cw / 2 - 50, y + h * 0.2, 100, 8, { radius: 4, animate: 'accent' })
    copy(c, s, ix, y + h * 0.2 + 40, iw, h * 0.66 - 40, { align: 'center', size: tSize(c, s, 88), gap: 34 })
  }
}

/**
 * Three overlapping circles on the right: the picture in the largest (a solid disc of the brand colour without one), a soft tint circle behind it and a small accent disc
 * in front; the title and subtitle on the left.
 */
function bubbleCluster(c: Ctx, s: Cover) {
  const x0 = Math.round(c.W * 0.53)
  const d1 = Math.round(Math.min(c.H * 0.6, (c.W - c.M - x0) * 0.82))
  const cx = c.W - c.M - d1 / 2 - 10, cy = c.H * 0.54
  const d2 = Math.round(d1 * 0.62), d3 = Math.round(d1 * 0.3)
  shape(c, mix(k(c).accent, c.bodyBg, 0.78), cx - d1 / 2 - d2 * 0.3, cy - d1 / 2 - d2 * 0.28, d2, d2, { shape: 'ellipse', decorative: true })
  if (c.photo) picture(c, c.photo, cx - d1 / 2, cy - d1 / 2, d1, d1, { clip: 'circle' })
  else shape(c, solid(k(c).primary), cx - d1 / 2, cy - d1 / 2, d1, d1, { shape: 'ellipse', animate: 'card' })
  shape(c, solid(k(c).accent), cx + d1 * 0.5 - d3 * 0.75, cy + d1 * 0.5 - d3 * 0.95, d3, d3, { shape: 'ellipse', decorative: true })
  shape(c, 'none', cx - d1 * 0.5 - d3 * 0.6 - 24, cy + d1 * 0.16, d3 * 0.6, d3 * 0.6, { shape: 'ring', stroke: strong(c), strokeWidth: 4, decorative: true })
  copy(c, s, c.M, c.M, x0 - 100 - c.M, c.bottom - c.M, { rule: strong(c) })
}

/** the title's measuring options (font, weight, capitals, tracking), as text() draws a title */
const titleMetrics = (c: Ctx) => metricOptsFor({ role: 'title', uppercase: c.style.uppercaseHeadings, letterSpacing: c.style.headingTracking, lineHeight: undefined, weight: c.style.headingWeight }, c.theme)
/** a word too wide for a narrow column (an e-mail address, a long compound) would break mid-word there; `size` is the size asked of text() (the subtitle scale applies) */
const hasLongWord = (c: Ctx, t: string | undefined, w: number, size: number, caps = false) => {
  if (!t) return false
  const o = metricOptsFor({ role: 'subtitle', uppercase: caps, letterSpacing: caps ? 3 : 0, lineHeight: undefined }, c.theme)
  return t.split(/\s+/).some((x) => textWidth(x, scaledSize('subtitle', size), o) > w)
}

/**
 * The title broken into short lines, each on its own block of the brand colour (a ragged stack of highlight bars, centred); the subtitle under the stack.
 * The picture fills the left of the slide; without one the stack stands in the middle of the page.
 */
function highlightStack(c: Ctx, s: Cover) {
  const pw = c.photo ? Math.round(c.W * 0.4) : 0
  if (c.photo) picture(c, c.photo, 0, 0, pw, c.H)
  const x0 = pw + c.M, x1 = c.W - c.M, cx = Math.round((x0 + x1) / 2)
  const fill = solid(k(c).primary)
  const o = titleMetrics(c)
  const subW = Math.min(x1 - x0, 1100)
  const subH = sNeed(c, s.subtitle, subW, 30, Math.round(c.H * 0.24))
  const room = c.bottom - c.M - (subH ? subH + 50 : 0)
  const LH = 1.34
  const words = s.title.trim().split(/\s+/)
  let size = tSize(c, s, 96), lines: string[] = []
  for (; size >= 40; size -= 4) {
    const px = size * 0.34, maxW = Math.min(x1 - x0 - 2 * px, size * 8.2) // short lines: the stack is the look
    lines = []
    let cur = ''
    for (const w of words) {
      const next = cur ? `${cur} ${w}` : w
      if (cur && textWidth(next, size, o) > maxW) { lines.push(cur); cur = w } else cur = next
    }
    if (cur) lines.push(cur)
    if (lines.length <= 5 && lines.every((l) => textWidth(l, size, o) <= maxW) && lines.length * size * LH <= room) break
  }
  size = Math.max(size, 40)
  const px = Math.round(size * 0.34), pitch = Math.round(size * LH)
  const widths = lines.map((l) => Math.ceil(textWidth(l, size, o) * 1.06) + 8)
  const tw = Math.min(x1 - x0 - 2 * px, Math.max(...widths))
  const block = lines.length * pitch + (subH ? subH + 50 : 0)
  const y0 = Math.round(c.M + (c.bottom - c.M - block) / 2)
  lines.forEach((_, i) => {
    const bw = Math.min(x1 - x0, widths[i]! + 2 * px)
    shape(c, fill, cx - bw / 2, y0 + i * pitch, bw, pitch + 1, { animate: i === 0 ? 'card' : false })
  })
  const el = text(c, 'title', lines.map((l) => para(l)), cx - tw / 2, y0, tw, lines.length * pitch, size, { color: onBg(c, fill), align: 'center', valign: 'middle', lineHeight: LH, min: size })
  ;(el as { paraGap?: number }).paraGap = 0
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], cx - subW / 2, y0 + lines.length * pitch + 50, subW, subH, 30, { color: 'textSecondary', align: 'center', min: 20, animate: 'body' })
}

// ═════════════════════════════ EDITORIAL ═════════════════════════════

/**
 * A long vertical hairline divides a narrow margin from the page: the subtitle stands in the margin as a note at the top, the title large at the foot of the page,
 * the picture above it (without one the title takes the whole height).
 */
function marginalia(c: Ctx, s: Cover) {
  const vx = c.M + Math.round(Math.max(c.W * 0.24, 400))
  const rx = vx + 64, rw = c.W - c.M - rx
  const noteW = vx - 50 - c.M
  const inMargin = !!s.subtitle && !hasLongWord(c, s.subtitle, noteW, 28)
  shape(c, mix(k(c).textSecondary, c.bodyBg, 0.55), vx, c.M, 2, c.bottom - c.M, { decorative: true })
  const size = tSize(c, s, c.photo ? 84 : 96)
  const picH = c.photo ? Math.round(c.H * 0.42) : 0
  if (c.photo) picture(c, c.photo, rx, c.M, rw, picH)
  const top = c.M + (picH ? picH + 50 : 0), room = c.bottom - top
  // with a picture the words stand at the foot of the page; without one the title sits a little below the middle, the note level with it
  const tH = tNeed(c, s.title, rw, size, inMargin || !s.subtitle ? room : room - sNeed(c, s.subtitle, rw, 30, room * 0.36) - 28)
  const ty = c.photo ? top : Math.round(top + (room - tH) * 0.6)
  const noteY = c.photo ? c.M : ty
  if (inMargin || !s.subtitle) shape(c, strong(c), c.M, noteY + 6, 22, 22, { radius: 2, animate: 'accent' })
  if (inMargin) text(c, 'subtitle', [para(s.subtitle!)], c.M, noteY + 56, noteW, c.bottom - noteY - 56, 28, { color: 'textSecondary', min: 20, animate: 'body' })
  if (inMargin || !s.subtitle) text(c, 'title', tParas(c, s.title, c.bodyBg), rx, c.photo ? top : ty, rw, c.photo ? room : tH, size, { valign: c.photo ? 'bottom' : 'top', min: 40 })
  else copy(c, s, rx, c.photo ? top : ty, rw, c.photo ? room : c.bottom - ty, { valign: c.photo ? 'bottom' : 'top', size })
}

/**
 * A book's title page: the title centred between double rules (a thick and a thin line), a small diamond over them, the subtitle in spaced capitals under them;
 * with a picture, the page takes the right of the slide and the picture fills the left.
 */
function titlePage(c: Ctx, s: Cover) {
  const pw = c.photo ? Math.round(c.W * 0.42) : 0
  if (c.photo) picture(c, c.photo, 0, 0, pw, c.H)
  const x0 = pw + c.M * (c.photo ? 1 : 2), x1 = c.W - c.M * (c.photo ? 1 : 2), w = x1 - x0
  const ink = strong(c), soft = mix(k(c).textPrimary, c.bodyBg, 0.25)
  const size = tSize(c, s, c.photo ? 80 : 96)
  const subH = s.subtitle ? sNeed(c, s.subtitle.toUpperCase(), (w - 80) * 0.88, 26, 200) + 6 : 0
  const A = 60, B = 56, C = 36, D = 64 // diamond → rules → title → rules → subtitle
  const room = c.bottom - c.M - A - B - C - 16 - (subH ? D + subH : 0)
  const tH = tNeed(c, s.title, w - 80, size, room)
  const block = A + B + tH + C + 16 + (subH ? D + subH : 0)
  let y = Math.round(c.M + (c.bottom - c.M - block) / 2)
  const cx = x0 + w / 2
  shape(c, ink, cx - 13, y, 26, 26, { rotation: 45, decorative: true })
  y += A
  const rw = Math.min(w, 900)
  shape(c, soft, cx - rw / 2, y, rw, 6, { animate: 'accent' })
  shape(c, soft, cx - rw / 2, y + 14, rw, 2, { decorative: true })
  y += B
  text(c, 'title', tParas(c, s.title, c.bodyBg), x0 + 40, y, w - 80, tH, size, { align: 'center', valign: 'middle', min: 40 })
  y += tH + C
  shape(c, soft, cx - rw / 2, y, rw, 2, { decorative: true })
  shape(c, soft, cx - rw / 2, y + 10, rw, 6, { decorative: true })
  y += 16 + D
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], x0 + 40, y, w - 80, subH, 26, { color: 'textSecondary', align: 'center', min: 20, uppercase: true, tracking: 3, animate: 'body' })
}

/**
 * Set flush right: the title large at the bottom right under a hairline that crosses the slide, the subtitle under it; the picture at the top left above the hairline
 * (without one, a thick accent rule marks that corner and the title rises higher).
 */
function rightFlush(c: Ctx, s: Cover) {
  const x = Math.round(c.W * (c.photo ? 0.3 : 0.16)), w = c.W - c.M - x
  const size = tSize(c, s, 96)
  const sw = Math.min(w, 1000)
  const subH = sNeed(c, s.subtitle, sw, 30, Math.round(c.H * 0.2))
  const rule = (ly: number) => {
    shape(c, mix(k(c).textSecondary, c.bodyBg, 0.5), c.M, ly, c.W - 2 * c.M, 2, { decorative: true })
    shape(c, strong(c), c.W - c.M - 16, ly - 7, 16, 16, { shape: 'ellipse', decorative: true })
  }
  if (c.photo) {
    // the words under the hairline at the foot, the picture above it at the top left
    const tH = tNeed(c, s.title, w, size, Math.round(c.H * 0.36))
    const sy = c.bottom - subH, ty = sy - (subH ? 30 : 0) - tH, ly = ty - 44
    rule(ly)
    picture(c, c.photo, c.M, c.M, Math.round(c.W * 0.46), ly - 40 - c.M)
    text(c, 'title', tParas(c, s.title, c.bodyBg), x, ty, w, tH, size, { align: 'right', valign: 'bottom', min: 40 })
    if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.W - c.M - sw, sy, sw, subH, 30, { color: 'textSecondary', align: 'right', min: 20, animate: 'body' })
    return
  }
  // the title stands on the hairline a little above the middle, the subtitle hangs under it; a thick accent rule marks the top left corner
  shape(c, strong(c), c.M, c.M, 150, 12, { animate: 'accent' })
  const tH = tNeed(c, s.title, w, size, Math.round(c.H * 0.5))
  const ly = Math.max(c.M + 60 + tH + 36, Math.round(c.H * 0.56))
  rule(ly)
  text(c, 'title', tParas(c, s.title, c.bodyBg), x, ly - 36 - tH, w, tH, size, { align: 'right', valign: 'bottom', min: 40 })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.W - c.M - sw, ly + 36, sw, Math.min(subH, c.bottom - ly - 36), 30, { color: 'textSecondary', align: 'right', min: 20, animate: 'body' })
}

/**
 * Printer's crop marks at the four corners of the page: the subtitle as a spaced-capital label at the top right, the title large at the bottom left,
 * the picture standing at the right between them (without one the title takes the width).
 */
function cropMarks(c: Ctx, s: Cover) {
  const x0 = c.M, y0 = c.M, x1 = c.W - c.M, y1 = c.bottom
  const ink = mix(k(c).textPrimary, c.bodyBg, 0.2), L = 64
  for (const [x, y, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]] as const) {
    shape(c, ink, dx > 0 ? x - 20 : x - L + 20, y - 1, L, 3, { decorative: true })
    shape(c, ink, x - 1, dy > 0 ? y - 20 : y - L + 20, 3, L, { decorative: true })
  }
  const pad = 56, ix = x0 + pad, iw = x1 - x0 - 2 * pad, iy = y0 + pad, ih = y1 - y0 - 2 * pad
  const lw = hasLongWord(c, s.subtitle, Math.round(iw * 0.46), 22, true) ? iw : Math.round(iw * 0.46)
  const subH = s.subtitle ? sNeed(c, s.subtitle.toUpperCase(), lw * 0.88, 22, 200) + 6 : 0
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], x1 - pad - lw, iy, lw, subH, 22, { color: 'textSecondary', align: 'right', min: 18, uppercase: true, tracking: 3, animate: 'body' })
  const tw = Math.round(iw * 0.58)
  const px = ix + tw + 60, py = iy + (subH ? subH + 36 : 0), pw = x1 - pad - px, ph = iy + ih - py
  if (c.photo) picture(c, c.photo, px, py, pw, ph)
  else {
    // a printer's registration target where the picture would stand
    const d = Math.round(Math.min(pw, ph) * 0.62), tx = px + (pw - d) / 2, ty = py + (ph - d) / 2
    shape(c, 'none', tx, ty, d, d, { shape: 'ring', stroke: ink, strokeWidth: 3, decorative: true })
    shape(c, 'none', tx + d * 0.25, ty + d * 0.25, d * 0.5, d * 0.5, { shape: 'ring', stroke: strong(c), strokeWidth: 3, decorative: true })
    shape(c, ink, tx - 30, ty + d / 2 - 1, d + 60, 3, { decorative: true })
    shape(c, ink, tx + d / 2 - 1, ty - 30, 3, d + 60, { decorative: true })
  }
  const size = tSize(c, s, 92)
  const room = iy + ih - (c.photo ? iy : py) - 50
  const tH = tNeed(c, s.title, tw, size, room)
  shape(c, strong(c), ix, iy + ih - tH - 40, 60, 8, { animate: 'accent' })
  text(c, 'title', tParas(c, s.title, c.bodyBg), ix, iy + ih - tH, tw, tH, size, { valign: 'bottom', min: 40 })
}

const COVER = (draw: (c: Ctx, s: Cover) => void, mood: readonly Mood[]) => ({ draw, fits: land, mood })

export const POOL_COVERS: Record<string, { draw: (c: Ctx, s: Cover) => void; fits: (c: Ctx) => boolean; mood: readonly Mood[] }> = {
  'sc-tilted-band': COVER(tiltedBand, ['bold']),
  'sc-giant-disc': COVER(giantDisc, ['bold']),
  'sc-field-overlap': COVER(fieldOverlap, ['bold', 'clean']),
  'sc-arrow-field': COVER(arrowField, ['bold']),
  'sc-bottom-sheet': COVER(bottomSheet, ['clean']),
  'sc-staggered-pair': COVER(staggeredPair, ['clean']),
  'sc-framed-pair': COVER(framedPair, ['clean']),
  'sc-centre-page': COVER(centrePage, ['clean', 'editorial']),
  'sc-bubble-cluster': COVER(bubbleCluster, ['clean']),
  'sc-highlight-stack': COVER(highlightStack, ['bold']),
  'sc-marginalia': COVER(marginalia, ['editorial']),
  'sc-title-page': COVER(titlePage, ['editorial']),
  'sc-right-flush': COVER(rightFlush, ['editorial']),
  'sc-crop-marks': COVER(cropMarks, ['editorial', 'clean']),
}
void inkOn
