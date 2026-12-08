import { effectSchema, type SlideContent } from '@prompttoppt/validation'
import type { PoolSet } from './kit'
import { accentOn, contrastRatio, header, initialsOf, inner, mix, n2, onBg, pal, para, picture, shape, solid, strong, strong2, text, textNeed, type Ctx } from './kit'
import { animationFor, card, cardBgHex } from '../primitives'
import { cardMuted, cardText, hairline, stepFill } from '../content'

/**
 * Pool group "people" (docs/TEMPLATE_REDESIGN_PLAN.md "Round 8"): shared compositions for quote, team, split-image-text, case-study, architecture, pricing, quiz.
 * Each is drawn by many templates, so every colour, font, corner and card treatment comes from the template (k(c), card(), header()), and each one checks its own fit.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
const k = pal
/** a 16:9 canvas */
const wide = (c: Ctx) => c.W >= c.H * 1.6
/** 16:9 or 4:3 (side-by-side arrangements still read) */
const roomy = (c: Ctx) => c.W >= c.H * 1.3
/** how far a colour field may run down: to the slide's edge, or to the content floor when the template draws a footer there */
const floorY = (c: Ctx) => (c.style.footer === 'none' ? c.H : c.bottom)
const darkBody = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
/** a face a little raised from the slide body (lighter on a dark slide, darker on a light one) */
const raise = (c: Ctx, t: number) => mix(c.bodyBg, darkBody(c) ? '#FFFFFF' : '#000000', t)
/** a soft tint of a brand colour on the slide body */
const wash = (c: Ctx, color: string, t = 0.86) => mix(color, c.bodyBg, t)
const paras = (xs: readonly string[], list?: 'bullet' | 'number') => xs.map((x) => para(x, list))
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

/** an initials disc in a solid brand colour (the text on it always reads) */
function avatar(c: Ctx, name: string, x: number, y: number, d: number, i = 0) {
  const fill = solid(i % 2 ? k(c).accent : k(c).primary)
  shape(c, fill, x, y, d, d, { shape: 'ellipse', animate: 'image' })
  text(c, 'metric', [para(initialsOf(name))], x, y, d, d, Math.round(d * 0.36), { color: onBg(c, fill), align: 'center', valign: 'middle', min: 14, animate: false })
}

/** the slide's picture as an editable image (the same element the default split slide makes: prompt, alt, attribution; framed in the template's photo style when it has one) */
function slidePic(c: Ctx, s: C<'split-image-text'>, x: number, y: number, w: number, h: number, o: { radius?: number; clip?: 'none' | 'circle' | 'arch' } = {}) {
  const styled = c.style.photo !== 'none' && !!s.imageUrl
  const anim = animationFor(c, 'image')
  const radius = o.radius ?? 0
  c.els.push({
    type: 'image', id: c.id(), x, y, width: w, height: h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, alt: s.imageAlt, fit: 'cover', clip: o.clip ?? 'none', prompt: s.imagePrompt,
    ...(radius ? { radius } : {}), ...(s.imageUrl ? { src: s.imageUrl } : {}), ...(s.imageAttribution ? { attribution: s.imageAttribution } : {}),
    ...(styled ? { animation: { type: 'kenburns' as const, delay: 0, duration: 24000 } } : anim ? { animation: anim } : {}),
  } as never)
}
/** can header() set this title in a column this wide (its box holds about two lines at the smallest title size)? */
const headerFits = (c: Ctx, title: string, w: number) => textNeed(c, 'title', [para(title)], w - 60, 34) <= 130
const picRadius = (c: Ctx) => Math.min(c.theme.radius, 28)

/** the right answer of a knowledge check appears on the presenter's click (the same rule as layout/variants.ts) */
function reveal(c: Ctx, ids: string[]) {
  c.effects ??= []
  ids.forEach((elementId, i) => c.effects!.push(effectSchema.parse({ id: c.id(), elementId, category: 'entrance', type: 'fade-in', start: i === 0 ? 'click' : 'with', duration: 500 })))
}
const LETTERS = ['A', 'B', 'C', 'D']
/** a quote's type size by its length: a short line is set large, a long one stays readable (the fitter only shrinks) */
const qsize = (q: string, big = 1) => Math.round(big * (q.length <= 60 ? 100 : q.length <= 120 ? 84 : q.length <= 190 ? 70 : 62))

// ═════════════════════════════ QUOTE ═════════════════════════════
// (a quote slide sits on the template's surface colour: c.bodyBg)

/** A narrow margin column (a large mark at the top, the speaker in spaced capitals at the foot) ruled off from the words, which are set large and open beside it. */
function quoteMargin(c: Ctx, s: C<'quote'>) {
  const mw = Math.round(inner(c) * (wide(c) ? 0.24 : 0.28))
  const x2 = c.M + mw + 64
  const w2 = c.W - c.M - x2
  shape(c, hairline(c), c.M + mw + 24, c.M, 3, c.bottom - c.M, { animate: 'accent' })
  text(c, 'metric', [para('“')], c.M, c.M - 40, mw, 320, 300, { color: strong(c), min: 140, animate: false })
  if (s.attribution) {
    shape(c, strong(c), c.M, c.bottom - 196, 56, 6)
    text(c, 'caption', [para(s.attribution)], c.M, c.bottom - 174, mw - 8, 174, 22, { color: 'textSecondary', min: 16, uppercase: true, tracking: 2, weight: 700, animate: false })
  }
  text(c, 'quote', [para(s.quote)], x2, c.M, w2, c.bottom - c.M, qsize(s.quote), { valign: 'middle', min: 28 })
}

/** A solid field of the brand colour runs off the top and left edges and carries the words; the closing mark and the speaker stand in the open strip beside it. */
function quoteSlab(c: Ctx, s: C<'quote'>) {
  const sw = Math.round(c.W * (wide(c) ? 0.63 : 0.66))
  const fy = floorY(c)
  const fill = solid(k(c).primary)
  const fg = onBg(c, fill)
  shape(c, fill, 0, 0, sw, fy, { animate: 'card' })
  shape(c, solid(k(c).accent), sw - 16, 0, 16, Math.round(fy * 0.38), { animate: 'accent' })
  text(c, 'quote', [para(s.quote)], c.M, c.M, sw - c.M - 80, c.bottom - c.M, qsize(s.quote), { color: fg, valign: 'middle', min: 28 })
  const rx = sw + 56, rw = c.W - c.M - rx
  text(c, 'metric', [para('”')], rx, c.M - 40, rw, 380, 360, { color: strong(c), min: 160, animate: false })
  if (s.attribution) {
    shape(c, strong(c), rx, c.bottom - 220, 64, 6)
    text(c, 'heading', [para(s.attribution)], rx, c.bottom - 196, rw, 196, 34, { min: 18 })
  }
}

/** A testimonial: the words in a speech bubble (the template's card with a tail), the speaker's picture (or initials) and name under the tail. */
function quoteBubble(c: Ctx, s: C<'quote'>) {
  const who = !!s.attribution || !!c.photo
  const D = who ? Math.round(Math.min(150, c.H * 0.14)) : 0
  const tail = who ? 56 : 0
  const bx = c.M, bw = inner(c)
  const bh = c.bottom - c.M - (who ? D + tail + 24 : 0)
  const pad = card(c, bx, c.M, bw, bh)
  const bg = cardBgHex(c)
  if (who) {
    const tx = bx + 90
    const outline = c.style.card === 'outline' || c.style.card === 'shadow' || c.style.card === 'sticker' || c.style.card === 'paper'
    shape(c, bg, tx, c.M + bh - 4, 90, tail + 4, { shape: 'polygon', points: [[0, 0], [1, 0], [0.1, 1]], ...(outline ? { stroke: c.style.card === 'sticker' ? k(c).textPrimary : mix(k(c).textSecondary, c.bodyBg, 0.55), strokeWidth: 3 } : {}) })
    if (outline) shape(c, bg, tx + 3, c.M + bh - 10, 84, 12)
  }
  const mark = accentOn(c, bg)
  text(c, 'metric', [para('“')], bx + pad, c.M + pad - 30, 150, 220, 200, { color: mark, min: 100, animate: false })
  text(c, 'quote', [para(s.quote)], bx + pad + 130, c.M + pad, bw - 2 * pad - 130, bh - 2 * pad, qsize(s.quote, 0.92), { color: cardText(c), valign: 'middle', min: 26 })
  if (!who) return
  const ay = c.bottom - D
  const ax = bx + 70
  if (c.photo) picture(c, c.photo, ax, ay, D, D, { clip: 'circle', kb: false })
  else avatar(c, s.attribution!, ax, ay, D)
  if (s.attribution) text(c, 'heading', [para(s.attribution)], ax + D + 32, ay, c.W - c.M - (ax + D + 32), D, 32, { valign: 'middle', min: 18 })
}

/** The words centred on a tinted band that runs the full width of the slide; a mark on a disc sits on its top edge, the speaker on a pill on its bottom edge. */
function quoteBand(c: Ctx, s: C<'quote'>) {
  const D = 150
  const pillH = s.attribution ? (s.attribution.length > 48 ? 104 : 68) : 0
  const qw = inner(c) * 0.84
  const room = c.bottom - c.M - D / 2 - pillH / 2 - 40
  const need = textNeed(c, 'quote', [para(s.quote)], qw, qsize(s.quote)) + 2 * 90
  const bh = Math.round(Math.min(room, Math.max(room * 0.6, need)))
  const by = Math.round(c.M + D / 2 + (room - bh) * 0.5)
  shape(c, wash(c, k(c).primary, 0.85), 0, by, c.W, bh, { animate: 'card' })
  const disc = solid(k(c).accent)
  shape(c, disc, c.W / 2 - D / 2, by - D / 2, D, D, { shape: 'ellipse', animate: false })
  text(c, 'metric', [para('“')], c.W / 2 - D / 2, by - D / 2 + 12, D, D, 170, { color: onBg(c, disc), align: 'center', valign: 'middle', min: 80, animate: false })
  text(c, 'quote', [para(s.quote)], (c.W - qw) / 2, by + D / 2 + 10, qw, bh - D / 2 - 10 - (pillH ? pillH / 2 + 16 : 40), qsize(s.quote), { align: 'center', valign: 'middle', min: 26 })
  if (s.attribution) {
    const pw = Math.min(inner(c) * 0.72, Math.max(360, Math.min(s.attribution.length, 52) * 19 + 140))
    const fill = solid(k(c).primary)
    shape(c, fill, (c.W - pw) / 2, by + bh - pillH / 2, pw, pillH, { radius: pillH / 2, animate: false })
    text(c, 'caption', [para(s.attribution)], (c.W - pw) / 2 + 40, by + bh - pillH / 2, pw - 80, pillH, 24, { color: onBg(c, fill), align: 'center', valign: 'middle', min: 15, weight: 700, animate: false })
  }
}

/** The speaker's picture runs off the left edge, full height (without one: a field of the accent with their initials); the words large beside it, the name on a tab that bridges the two. */
function quoteBleed(c: Ctx, s: C<'quote'>) {
  const pw = Math.round(c.W * (wide(c) ? 0.38 : 0.4))
  const fy = floorY(c)
  if (c.photo) picture(c, c.photo, 0, 0, pw, fy)
  else {
    const fill = solid(k(c).accent)
    shape(c, fill, 0, 0, pw, fy, { animate: 'card' })
    text(c, 'metric', [para(s.attribution ? initialsOf(s.attribution) : '“')], c.M * 0.5, 0, pw - c.M, fy * 0.8, 300, { color: onBg(c, fill), align: 'center', valign: 'middle', min: 120, weight: 900, animate: false })
  }
  const x = pw + 88, w = c.W - c.M - x
  const tabH = s.attribution ? (s.attribution.length > 40 ? 120 : 84) : 0
  text(c, 'quote', [para(`“${s.quote}”`)], x, c.M, w, c.bottom - c.M - (tabH ? tabH + 56 : 0), qsize(s.quote), { valign: 'middle', min: 26 })
  if (s.attribution) {
    const fill = solid(k(c).primary)
    const tw = Math.min(c.W - c.M - (pw - 48), Math.max(420, Math.min(s.attribution.length, 40) * 19 + 160))
    shape(c, fill, pw - 48, c.bottom - tabH, tw, tabH, { radius: Math.min(c.theme.radius, 12), animate: false })
    text(c, 'heading', [para(s.attribution)], pw - 48 + 36, c.bottom - tabH, tw - 72, tabH, 28, { color: onBg(c, fill), valign: 'middle', min: 16, animate: false })
  }
}

/** Set like a page: the words large and open at the top, a footnote figure after them, and the speaker as the footnote under a short rule at the foot. */
function quoteFootnote(c: Ctx, s: C<'quote'>) {
  const ink = strong(c)
  const fnH = s.attribution ? 120 : 0
  shape(c, ink, c.M, c.M, 96, 8, { radius: 4, animate: 'accent' })
  const runs = s.attribution ? [{ text: s.quote }, { text: ' ¹', color: ink }] : [{ text: s.quote }]
  text(c, 'quote', [{ runs }], c.M, c.M + 44, inner(c) * 0.86, c.bottom - (c.M + 44) - fnH - 40, qsize(s.quote, 1.12), { valign: 'middle', min: 28 })
  if (s.attribution) {
    shape(c, hairline(c), c.M, c.bottom - fnH, Math.round(inner(c) * 0.32), 3)
    text(c, 'caption', [{ runs: [{ text: '¹  ', color: ink }, { text: s.attribution }] }], c.M, c.bottom - fnH + 22, inner(c) * 0.7, fnH - 22, 28, { color: 'textSecondary', min: 16, animate: false })
  }
}

// ═════════════════════════════ TEAM ═════════════════════════════

type Person = C<'team'>['people'][number]
/** a person's name, role and line about them stacked in a box (the line about them only where it fits); returns the height used */
function personText(c: Ctx, p: Person, x: number, y: number, w: number, h: number, o: { align?: 'left' | 'center' | 'right'; fg?: string; muted?: string; role?: string; name?: number; valign?: 'top' | 'middle'; animate?: boolean; f?: number } = {}) {
  const align = o.align ?? 'left'
  // the largest of a few type steps at which name, role and the line about them all fit the box
  let ns = o.name ?? 34, rs = 22
  let nameH = 0, roleH = 0, bioH = 0
  for (const f of [o.f ?? 1, ...STEPS.filter((x) => x < (o.f ?? 1))]) {
    ns = Math.round((o.name ?? 34) * f); rs = Math.max(13, Math.round(22 * f))
    nameH = textNeed(c, 'heading', [para(p.name)], w, ns) + 6
    roleH = textNeed(c, 'caption', [para(p.role)], w * 0.88, rs) + 6
    bioH = p.bio ? textNeed(c, 'caption', [para(p.bio)], w, rs) + 6 : 0
    if (nameH + roleH + (bioH ? bioH + 12 : 0) <= h) break
  }
  nameH = Math.min(nameH, h * 0.42); roleH = Math.min(roleH, h * 0.3)
  bioH = Math.min(bioH, h - nameH - roleH - 12)
  const showBio = !!p.bio && bioH >= 40 && bioH >= textNeed(c, 'caption', [para(p.bio)], w, 13)
  const total = nameH + roleH + (showBio ? bioH + 12 : 0)
  let ty = y + (o.valign === 'middle' ? Math.max(0, Math.round((h - total) / 2)) : 0)
  text(c, 'heading', [para(p.name)], x, ty, w, nameH, ns, { color: o.fg ?? 'textPrimary', align, min: 18, valign: 'bottom', animate: o.animate === false ? false : 'body' })
  ty += nameH
  text(c, 'caption', [para(p.role)], x, ty, w, roleH, rs, { color: o.role ?? strong(c), align, min: 16, weight: 700, animate: false })
  ty += roleH + 12
  if (showBio) text(c, 'caption', [para(p.bio!)], x, ty, w, bioH, rs, { color: o.muted ?? 'textSecondary', align, min: 16, animate: false })
  return total
}

/** the height personText wants for a person at a column width (name at `ns`, the rest at `rs`) */
const personNeed = (c: Ctx, p: Person, w: number, ns = 34, rs = 22) => textNeed(c, 'heading', [para(p.name)], w, ns) + textNeed(c, 'caption', [para(p.role)], w * 0.88, rs) + (p.bio ? textNeed(c, 'caption', [para(p.bio)], w, rs) + 18 : 0) + 18
const STEPS = [1.3, 1.15, 1, 0.9, 0.8, 0.7, 0.62]
/** one type step for everybody on the slide: the largest at which every person's words fit a box (sparse slides set larger, every name the same size) */
const teamScale = (c: Ctx, people: Person[], w: number, h: number, ns = 34) => STEPS.find((f) => people.every((p) => personNeed(c, p, w, Math.round(ns * f), Math.max(13, Math.round(22 * f))) <= h)) ?? 0.62

/** one person as a row: the name and role on the left, the line about them beside it (stacked when the row is narrow) */
function personRow(c: Ctx, p: Person, x: number, y: number, w: number, h: number, o: { name?: number; align?: 'left' | 'right'; f?: number } = {}) {
  if (w < 640 || !p.bio) return personText(c, p, x, y, w, h, { valign: 'middle', name: o.name ?? 32, align: o.align ?? 'left', ...(o.f ? { f: o.f } : {}) })
  const nw = Math.round(w * 0.42)
  const bx = o.align === 'right' ? x : x + nw + 28
  const nx = o.align === 'right' ? x + w - nw : x
  personText(c, { name: p.name, role: p.role }, nx, y, nw, h, { valign: 'middle', name: o.name ?? 32, align: o.align ?? 'left', ...(o.f ? { f: o.f } : {}) })
  text(c, 'caption', [para(p.bio)], bx, y, w - nw - 28, h, Math.max(13, Math.round(22 * Math.min(1, o.f ?? 1))), { color: 'textSecondary', valign: 'middle', min: 16, animate: false, align: o.align ?? 'left' })
  return h
}

/** The first person leads: a full-height panel in the brand colour with large initials, the name, the role and the line about them; the others as rows ruled off beside it. */
function teamLead(c: Ctx, s: C<'team'>) {
  let y = header(c, s.title)
  const [lead, ...rest] = s.people
  const pw = Math.round(inner(c) * (wide(c) ? 0.36 : 0.42))
  const room = c.bottom - y
  const D0 = Math.round(Math.min(170, room * 0.3, pw * 0.4))
  const h = Math.round(Math.min(room, Math.max(room * 0.62, 44 + D0 + 28 + personNeed(c, lead!, pw - 88, 40) + 44)))
  const y0 = y
  y = y + Math.round((room - h) * 0.35)
  const fill = solid(k(c).primary)
  const fg = onBg(c, fill)
  shape(c, fill, c.M, y, pw, h, { radius: c.theme.radius, animate: 'card' })
  const D = D0
  const disc = solid(k(c).accent)
  const discOk = contrastRatio(disc, fill) >= 1.6
  shape(c, discOk ? disc : c.bodyBg, c.M + 44, y + 44, D, D, { shape: 'ellipse', animate: false })
  text(c, 'metric', [para(initialsOf(lead!.name))], c.M + 44, y + 44, D, D, Math.round(D * 0.36), { color: onBg(c, discOk ? disc : c.bodyBg), align: 'center', valign: 'middle', min: 18, animate: false })
  personText(c, lead!, c.M + 44, y + 44 + D + 28, pw - 88, h - D - 44 - 28 - 40, { fg, muted: fg, role: fg, name: 40 })
  const x2 = c.M + pw + 56, w2 = c.W - c.M - x2
  const n = rest.length
  const cols = n > 3 ? 2 : 1
  const rows = Math.ceil(n / cols)
  const cw = (w2 - 40 * (cols - 1)) / cols
  const rh = Math.min(260, room / rows)
  const top = Math.max(y0, y + Math.round((h - rh * rows) / 2))
  const lf = teamScale(c, rest, cols > 1 ? cw - 108 : Math.round((cw - 124) * 0.42), rh - 20, 32)
  rest.forEach((p, i) => {
    const r = Math.floor(i / cols), x = x2 + (i % cols) * (cw + 40)
    const ry = top + r * rh
    if (r > 0) shape(c, hairline(c), x, ry, cw, 2)
    const d = Math.round(Math.min(cols > 1 ? 80 : 96, rh - 36))
    avatar(c, p.name, x, ry + (rh - d) / 2, d, i + 1)
    personRow(c, p, x + d + 28, ry + 10, cw - d - 28, rh - 20, { f: Math.min(lf, 1.15) })
  })
}

/** The slide's title in a ring at the centre; the people around it, half on each side, each joined to the ring by a line. */
function teamHub(c: Ctx, s: C<'team'>) {
  const n = s.people.length
  const top = c.M, h = c.bottom - c.M
  const D = Math.round(Math.min(h * 0.56, inner(c) * 0.3, 520))
  const cx = c.W / 2, cy = top + h / 2
  const ring = strong(c)
  const gap = wide(c) ? 96 : 64
  const sideW = (inner(c) - D - 2 * gap) / 2
  const left = Math.ceil(n / 2)
  shape(c, raise(c, 0.04), cx - D / 2, cy - D / 2, D, D, { shape: 'ellipse', animate: 'card' })
  shape(c, 'none', cx - D / 2, cy - D / 2, D, D, { shape: 'ellipse', stroke: ring, strokeWidth: 6 })
  const tw = D * 0.72
  text(c, 'title', [para(s.title)], cx - tw / 2, cy - tw / 2, tw, tw, 56, { align: 'center', valign: 'middle', min: 26 })
  const hubRh = h / Math.max(left, n - left)
  const hubF = teamScale(c, s.people, sideW - Math.min(100, hubRh * 0.5) - 24, Math.min(hubRh, 340) - 16, 28)
  s.people.forEach((p, i) => {
    const onLeft = i < left
    const m = onLeft ? left : n - left
    const j = onLeft ? i : i - left
    const rh = h / m
    const ry = top + j * rh
    const d = Math.round(Math.min(100, rh * 0.5))
    const ax = onLeft ? c.M + sideW - d : c.W - c.M - sideW
    const ay = ry + (rh - d) / 2
    // the line from the avatar to the ring
    const ex = onLeft ? cx - D / 2 : cx + D / 2
    const lx = onLeft ? ax + d : ex
    shape(c, hairline(c), lx, ay + d / 2 - 1, Math.max(0, onLeft ? ex - lx : ax - ex), 3)
    avatar(c, p.name, ax, ay, d, i)
    const tw = sideW - d - 24
    personText(c, p, onLeft ? c.M : ax + d + 24, ry + 8, tw, rh - 16, { align: onLeft ? 'right' : 'left', name: 28, valign: 'middle', f: hubF })
  })
}

/** A directory: a large numeral, the name, the role in spaced capitals and the line about them, in two or three columns under hairlines; no boxes. */
function teamIndex(c: Ctx, s: C<'team'>) {
  const y = header(c, s.title)
  const n = s.people.length
  const cols = n <= 3 ? n : n === 4 ? 2 : wide(c) ? 3 : 2
  const rows = Math.ceil(n / cols)
  const gx = 56, gy = 36
  const cw = (inner(c) - gx * (cols - 1)) / cols
  const numW = Math.min(120, cw * 0.26)
  const availH = (c.bottom - y - gy * (rows - 1)) / rows
  const f = teamScale(c, s.people, cw - numW - 20, Math.min(availH, 420) - 30)
  const need = Math.max(...s.people.map((p) => personNeed(c, p, cw - numW - 20, Math.round(34 * f), Math.max(13, Math.round(22 * f))))) + 50
  const rh = Math.min(need, availH)
  const top = y + Math.round((c.bottom - y - (rh * rows + gy * (rows - 1))) * 0.42)
  s.people.forEach((p, i) => {
    const x = c.M + (i % cols) * (cw + gx)
    const ry = top + Math.floor(i / cols) * (rh + gy)
    shape(c, i % cols === 0 ? strong(c) : hairline(c), x, ry, cw, i % cols === 0 ? 4 : 2, { animate: i === 0 ? 'accent' : false })
    text(c, 'metric', [para(n2(i))], x, ry + 16, numW, 84, 60, { color: i % 2 ? strong2(c) : strong(c), min: 30, animate: false })
    const tx = x + numW + 20
    personText(c, p, tx, ry + 22, x + cw - tx, rh - 30, { f })
  })
}

/** Contact cards in a grid: the initials beside the words (not above them), the role in the accent. */
function teamPairs(c: Ctx, s: C<'team'>) {
  const y = header(c, s.title)
  const n = s.people.length
  const cols = n === 4 || (!wide(c) && n > 2) ? 2 : Math.min(n, 3)
  const rows = Math.ceil(n / cols)
  const g = 28
  const cw = (inner(c) - g * (cols - 1)) / cols
  const avail = (c.bottom - y - g * (rows - 1)) / rows
  const d = Math.round(Math.min(rows > 1 ? 84 : 120, cw * 0.2))
  const tw = cw - 2 * 36 - d - 28
  const pf = teamScale(c, s.people, tw, Math.min(avail, 420) - 72, 30)
  const need = Math.max(...s.people.map((p) => personNeed(c, p, tw, Math.round(30 * pf), Math.max(13, Math.round(22 * pf))))) + 72
  const ch = Math.round(Math.min(avail, Math.max(d + 80, need)))
  const top = y + Math.round((c.bottom - y - (ch * rows + g * (rows - 1))) * 0.35)
  s.people.forEach((p, i) => {
    const r = Math.floor(i / cols)
    const inRow = Math.min(cols, n - r * cols)
    const x = c.M + (inner(c) - (inRow * cw + (inRow - 1) * g)) / 2 + (i % cols) * (cw + g)
    const cy = top + r * (ch + g)
    const pad = card(c, x, cy, cw, ch, { tone: i % 2 ? 'accent' : 'primary' })
    const tone = i % 2 ? 'accent' : 'primary'
    avatar(c, p.name, x + pad, cy + pad, d, i)
    personText(c, p, x + pad + d + 28, cy + pad - 4, cw - 2 * pad - d - 28, ch - 2 * pad + 8, { fg: cardText(c, tone), muted: cardMuted(c, tone), role: accentOn(c, cardBgHex(c, tone)), name: 30, valign: 'middle', f: pf })
  })
}

/** A band of the brand colour runs across the slide; the people's initials sit on its lower edge, their names and words beneath. */
function teamStrip(c: Ctx, s: C<'team'>) {
  const y = header(c, s.title)
  const n = s.people.length
  const g = n > 4 ? 24 : 48
  const cw = (inner(c) - g * (n - 1)) / n
  const D = Math.round(Math.min(170, cw * 0.62, (c.bottom - y) * 0.3))
  const bandH = Math.round(D * 0.62)
  const fill = solid(k(c).primary)
  shape(c, fill, 0, y, c.W, bandH, { animate: 'card' })
  const sf = teamScale(c, s.people, cw, Math.min(c.bottom - (y + bandH + D / 2 + 20), 420), n > 4 ? 26 : 30)
  s.people.forEach((p, i) => {
    const x = c.M + i * (cw + g)
    const ay = y + bandH - D / 2
    shape(c, c.bodyBg, x + (cw - D) / 2 - 8, ay - 8, D + 16, D + 16, { shape: 'ellipse', animate: false })
    avatar(c, p.name, x + (cw - D) / 2, ay, D, i + 1)
    personText(c, p, x, ay + D + 20, cw, c.bottom - (ay + D + 20), { align: 'center', name: n > 4 ? 26 : 30, f: sf })
  })
}

/** A spine down the middle with each person's initials on it; the people alternate left and right of it, the left ones set against the spine. */
function teamSpine(c: Ctx, s: C<'team'>) {
  const y = header(c, s.title)
  const n = s.people.length
  const cx = c.W / 2
  const h = c.bottom - y
  const blockH = Math.round((2 * h) / (n + 1) - 10)
  const step = (h - blockH) / (n - 1)
  const d = Math.round(Math.min(84, step * 0.7))
  const sideW = inner(c) / 2 - d / 2 - 40
  shape(c, hairline(c), cx - 1.5, y, 3, h, { animate: 'accent' })
  const spf = teamScale(c, s.people, sideW, Math.min(blockH, 360), 30)
  s.people.forEach((p, i) => {
    const ry = y + i * step
    const right = i % 2 === 1
    const ink = i % 2 ? strong2(c) : strong(c)
    shape(c, c.bodyBg, cx - d / 2, ry + (blockH - d) / 2, d, d, { shape: 'ellipse', stroke: ink, strokeWidth: 4, animate: false })
    text(c, 'caption', [para(initialsOf(p.name))], cx - d / 2, ry + (blockH - d) / 2, d, d, Math.round(d * 0.3), { color: ink, align: 'center', valign: 'middle', min: 14, weight: 700, animate: false })
    const bh = blockH
    const tx = right ? cx + d / 2 + 40 : c.M
    personText(c, p, tx, ry, sideW, bh, { align: right ? 'left' : 'right', name: 30, f: spf, valign: 'middle' })
  })
}

// ═════════════════════════════ SPLIT IMAGE + TEXT ═════════════════════════════

const bulletsOf = (s: C<'split-image-text'>) => s.bullets.map((b) => para(b, 'bullet'))

/** The picture as a band across the top of the slide, edge to edge; the title on a panel of the brand colour that overlaps its lower edge; the points in columns beneath, each under a short rule. */
function splitBand(c: Ctx, s: C<'split-image-text'>) {
  const bandH = Math.round(c.H * 0.44)
  slidePic(c, s, 0, 0, c.W, bandH)
  const pw = Math.round(inner(c) * (wide(c) ? 0.62 : 0.8))
  const th = Math.min(230, Math.round(textNeed(c, 'title', [para(s.title)], (pw - 80) * 0.86, 56) * 1.12) + 8)
  const ph = th + 64
  const py = bandH - Math.round(ph * 0.55)
  const fill = solid(k(c).primary)
  shape(c, fill, c.M, py, pw, ph, { radius: Math.min(c.theme.radius, 16), animate: 'card' })
  text(c, 'title', [para(s.title)], c.M + 40, py + 32, pw - 80, ph - 64, 56, { color: onBg(c, fill), valign: 'middle', min: 30 })
  const n = s.bullets.length
  const cols = wide(c) ? (n === 4 ? 2 : Math.min(n, 3)) : Math.min(n, 2)
  const rows = Math.ceil(n / cols)
  const top = py + ph + 40
  const g = 48
  const cw = (inner(c) - g * (cols - 1)) / cols
  const rh = (c.bottom - top - 24 * (rows - 1)) / rows
  s.bullets.forEach((b, i) => {
    const x = c.M + (i % cols) * (cw + g), ry = top + Math.floor(i / cols) * (rh + 24)
    shape(c, i % 2 ? strong2(c) : strong(c), x, ry, 56, 6, { radius: 3 })
    text(c, 'body', [para(b)], x, ry + 22, cw, rh - 22, 28, { min: 18, animate: i === 0 ? 'body' : false })
  })
}

/** The picture fills the right of the slide to its edges; a solid panel in the brand colour overlaps it from the left, holding the title and the points. */
function splitOverlap(c: Ctx, s: C<'split-image-text'>) {
  const px = Math.round(c.W * 0.42)
  slidePic(c, s, px, 0, c.W - px, floorY(c))
  const pw = Math.round(c.W * (wide(c) ? 0.5 : 0.56))
  const iw = pw - 112
  const th = Math.min(260, Math.round(textNeed(c, 'title', [para(s.title)], iw * 0.86, 54) * 1.12) + 8)
  const room = c.bottom - c.M
  const bn = textNeed(c, 'body', bulletsOf(s), iw, 28)
  const ph = Math.round(Math.min(room, Math.max(room * 0.62, 56 + th + 28 + bn + 56)))
  const py = c.M + Math.round((room - ph) / 2)
  const fill = solid(k(c).primary)
  const fg = onBg(c, fill)
  shape(c, fill, c.M, py, pw, ph, { radius: Math.min(c.theme.radius, 20), animate: 'card' })
  shape(c, solid(k(c).accent), c.M + 56, py + 40, 72, 8, { radius: 4 })
  text(c, 'title', [para(s.title)], c.M + 56, py + 64, iw, th, 54, { color: fg, min: 30 })
  text(c, 'body', bulletsOf(s), c.M + 56, py + 64 + th + 24, iw, ph - (64 + th + 24) - 48, 28, { color: fg, min: 18, byParagraph: true })
}

/** The picture as a tall column in the middle of the slide; the points on either side of it, each with a numbered dot, those on the left set against the picture. */
function splitCentre(c: Ctx, s: C<'split-image-text'>) {
  const y = header(c, s.title)
  const pw = Math.round(inner(c) * (wide(c) ? 0.3 : 0.3))
  const px = Math.round((c.W - pw) / 2)
  slidePic(c, s, px, y, pw, c.bottom - y, { radius: picRadius(c), clip: c.style.photo === 'arch' ? 'arch' : 'none' })
  const n = s.bullets.length
  const left = Math.ceil(n / 2)
  const gap = 48
  const sideW = px - c.M - gap
  const D = 52
  const sides = [s.bullets.slice(0, left), s.bullets.slice(left)]
  sides.forEach((list, side) => {
    if (!list.length) return
    const tw = sideW - D - 24
    const needs = list.map((b) => textNeed(c, 'body', [para(b)], tw, 28) + 8)
    const room = c.bottom - y - 28 * (list.length - 1)
    const f = Math.min(1, room / sum(needs))
    const total = sum(needs) * f + 28 * (list.length - 1)
    let ry = y + Math.max(0, (c.bottom - y - total) / 2)
    list.forEach((b, j) => {
      const i = side ? left + j : j
      const h = needs[j]! * f
      const fill = solid(i % 2 ? k(c).accent : k(c).primary)
      const dx = side ? px + pw + gap : px - gap - D
      shape(c, fill, dx, ry, D, D, { shape: 'ellipse', animate: false })
      text(c, 'caption', [para(String(i + 1))], dx, ry, D, D, 20, { color: onBg(c, fill), align: 'center', valign: 'middle', min: 14, weight: 700, animate: false })
      const tx = side ? dx + D + 24 : c.M
      text(c, 'body', [para(b)], tx, ry + 4, tw, Math.max(h, D), 28, { min: 18, align: side ? 'left' : 'right', animate: i === 0 ? 'body' : false })
      ry += Math.max(h, D) + 28
    })
  })
}

/** The title over the picture in a left column; the points as numbered rows between hairlines in the right column, from the top of the slide. */
function splitColumn(c: Ctx, s: C<'split-image-text'>) {
  const lw = Math.round(inner(c) * 0.4)
  const y = header(c, s.title, { width: lw })
  slidePic(c, s, c.M, y, lw, c.bottom - y, { radius: picRadius(c) })
  const x2 = c.M + lw + 72, w2 = c.W - c.M - x2
  const numW = 96
  const tw = w2 - numW
  const needs = s.bullets.map((b) => Math.max(80, textNeed(c, 'body', [para(b)], tw, 28) + 12))
  const room = c.bottom - c.M - 40 * (s.bullets.length - 1)
  const f = Math.min(1.3, room / sum(needs))
  let ry = c.M + Math.max(0, (room - sum(needs) * f) * 0.3)
  s.bullets.forEach((b, i) => {
    const h = needs[i]! * f
    if (i > 0) shape(c, hairline(c), x2, ry - 20, w2, 2)
    text(c, 'metric', [para(n2(i))], x2, ry, numW - 16, 64, 44, { color: i % 2 ? strong2(c) : strong(c), min: 24, animate: false })
    text(c, 'body', [para(b)], x2 + numW, ry + 4, tw, h - 4, 28, { min: 18, valign: 'top', animate: i === 0 ? 'body' : false })
    ry += h + 40
  })
}

/** An L: the picture large in the top right, running off the top and right edges; the title beside it; the points as a row of columns across the foot. */
function splitEll(c: Ctx, s: C<'split-image-text'>) {
  const ph = Math.round(c.H * (s.bullets.length > 3 ? 0.44 : 0.52))
  const pw = Math.round(inner(c) * (wide(c) ? 0.6 : 0.56)) + c.M
  const px = c.W - pw
  slidePic(c, s, px, 0, pw, ph)
  const tw = px - c.M - 56
  shape(c, strong(c), c.M, c.M, 96, 8, { radius: 4, animate: 'accent' })
  text(c, 'title', [para(s.title)], c.M, c.M + 32, tw, ph - c.M - 32, 60, { valign: 'bottom', min: 30 })
  const n = s.bullets.length
  const g = 40
  const cw = (inner(c) - g * (n - 1)) / n
  const top = ph + 48
  s.bullets.forEach((b, i) => {
    const x = c.M + i * (cw + g)
    shape(c, i % 2 ? strong2(c) : strong(c), x, top, cw, 4, { animate: false })
    text(c, 'body', [para(b)], x, top + 24, cw, c.bottom - top - 24, n > 3 ? 22 : 28, { min: n > 3 ? 16 : 18, animate: i === 0 ? 'body' : false })
  })
}

/** A narrow sliver of the picture runs down the right edge; the title and the points set like a page in two columns with a rule between. */
function splitSliver(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(c.W * 0.22)
  slidePic(c, s, c.W - pw, 0, pw, floorY(c))
  const w = c.W - pw - 72 - c.M
  const y = header(c, s.title, { width: w })
  const n = s.bullets.length
  const cols = n >= 3 ? 2 : 1
  const left = Math.ceil(n / cols)
  const g = 72
  const cw = (w - g * (cols - 1)) / cols
  for (let col = 0; col < cols; col++) {
    const list = col ? s.bullets.slice(left) : s.bullets.slice(0, left)
    const x = c.M + col * (cw + g)
    if (col) shape(c, hairline(c), x - g / 2 - 1, y, 2, c.bottom - y)
    text(c, 'body', list.map((b) => para(b, 'bullet')), x, y, cw, c.bottom - y, 30, { min: 18, byParagraph: true, animate: col ? false : 'body' })
  }
}

/** A field of the accent runs down the left edge; the picture floats on it and crosses its edge; the title and the points to the right. */
function splitMat(c: Ctx, s: C<'split-image-text'>) {
  const fw = Math.round(c.W * 0.34)
  const fill = solid(k(c).accent)
  shape(c, fill, 0, 0, fw, floorY(c), { animate: 'card' })
  const over = Math.round(c.W * 0.07)
  slidePic(c, s, c.M, c.M + 40, fw - c.M + over, c.bottom - c.M - 80, { radius: picRadius(c) })
  const x2 = fw + over + 88
  const w2 = c.W - c.M - x2
  const y = header(c, s.title, { x: x2, width: w2 })
  text(c, 'body', bulletsOf(s), x2, y, w2, c.bottom - y, 30, { min: 18, byParagraph: true })
}

// ═════════════════════════════ CASE STUDY ═════════════════════════════

/** the case study's three parts, with the same headings the default composition uses */
const caseParts = (s: C<'case-study'>) => [
  { label: 'Challenge', paras: [para(s.challenge)] },
  { label: 'Approach', paras: paras(s.approach, 'bullet') },
  { label: 'Results', paras: paras(s.results, 'bullet') },
]
/** heights for blocks that want `needs`, in `room`: as asked when they fit, shrunk in proportion when they do not */
const fitHeights = (needs: number[], room: number) => { const t = sum(needs); return t <= room ? needs : needs.map((x) => (x * room) / t) }
/** how many characters the three parts of a case study hold */
const caseLoad = (s: C<'case-study'>) => s.challenge.length + sum(s.approach.map((x) => x.length)) + sum(s.results.map((x) => x.length))
/** as fitHeights, but no block goes below its floor (the height its words need at the smallest size); the rest of the room is shared by what each wants beyond that */
function fitFloors(needs: number[], floors: number[], room: number) {
  if (sum(needs) <= room) return needs
  const spare = Math.max(0, room - sum(floors)), want = sum(needs.map((n, i) => Math.max(0, n - floors[i]!)))
  return needs.map((n, i) => floors[i]! + (want ? (Math.max(0, n - floors[i]!) * spare) / want : 0))
}
const figSize = (v: string) => (v.length <= 4 ? 170 : v.length <= 7 ? 130 : v.length <= 11 ? 96 : 76)
/** a figure's size that keeps it on one line in a box `w` wide (heavy digits are about 0.6 em wide) */
const figFit = (v: string, w: number, max = figSize(v)) => Math.max(40, Math.min(max, Math.floor(w / (v.length * 0.62 + 0.3))))
/** the largest of the body sizes at which the words fit (the fitter only ever shrinks, so a sparse slide asks for more) */
const BODY = [30, 28, 26, 24, 22, 20]
const pickSize = (ok: (z: number) => boolean) => BODY.find(ok) ?? BODY[BODY.length - 1]!

/** A ledger: the client and the result figure in a left margin, ruled off; the challenge, the approach and the results as labelled rows between hairlines on the right. */
function caseLedger(c: Ctx, s: C<'case-study'>) {
  const y = header(c, s.title)
  const lw = Math.round(inner(c) * 0.27)
  let ly = y
  if (s.client) {
    text(c, 'caption', [para(s.client)], c.M, ly, lw, 76, 20, { color: 'textSecondary', uppercase: true, tracking: 2, weight: 700, min: 15, animate: false })
    ly += 92
  }
  text(c, 'metric', [para(s.headline.value)], c.M, ly, lw, 200, figFit(s.headline.value, lw), { color: strong(c), min: 44, weight: 900, valign: 'bottom' })
  shape(c, strong(c), c.M, ly + 220, 72, 6, { radius: 3 })
  text(c, 'heading', [para(s.headline.label)], c.M, ly + 246, lw, c.bottom - (ly + 246), 30, { min: 18 })
  shape(c, hairline(c), c.M + lw + 36, y, 2, c.bottom - y)
  const x2 = c.M + lw + 72, w2 = c.W - c.M - x2
  const labW = Math.round(Math.min(230, w2 * 0.24))
  const tw = w2 - labW
  const parts = caseParts(s)
  const room = c.bottom - y
  const z = pickSize((z) => sum(parts.map((p) => textNeed(c, 'body', p.paras, tw, z) + 10)) + 96 <= room)
  const hs = fitHeights(parts.map((p) => textNeed(c, 'body', p.paras, tw, z) + 10), room - 96)
  const gap = 48 + Math.min(40, Math.max(0, (room - 96 - sum(hs)) / 2))
  let ry = y + Math.max(0, Math.round((room - sum(hs) - 2 * gap) * 0.3))
  parts.forEach((p, i) => {
    if (i) shape(c, hairline(c), x2, ry - gap / 2, w2, 2)
    text(c, 'caption', [para(p.label)], x2, ry + 2, labW - 24, 40, 20, { color: i === 2 ? strong2(c) : strong(c), uppercase: true, tracking: 2, weight: 700, min: 14, animate: false })
    text(c, 'body', p.paras, x2 + labW, ry, tw, hs[i]!, z, { min: 16, byParagraph: i > 0, animate: i ? false : 'body' })
    ry += hs[i]! + gap
  })
}

/** A band of the brand colour across the slide carries the result figure, its label and the client; the challenge as a lead line under it; the approach and the results in two columns. */
function caseBanner(c: Ctx, s: C<'case-study'>) {
  const y = header(c, s.title)
  const bh = 190
  const fill = solid(k(c).primary)
  const fg = onBg(c, fill)
  shape(c, fill, 0, y, c.W, bh, { animate: 'card' })
  const vw = Math.round(inner(c) * 0.32)
  text(c, 'metric', [para(s.headline.value)], c.M, y + 16, vw, bh - 32, figFit(s.headline.value, vw, 130), { color: fg, valign: 'middle', min: 40, weight: 900 })
  const cw = s.client ? Math.round(inner(c) * 0.24) : 0
  shape(c, mix(fill, fg, 0.4), c.M + vw + 20, y + 40, 3, bh - 80)
  text(c, 'heading', [para(s.headline.label)], c.M + vw + 52, y + 20, inner(c) - vw - 52 - cw - (cw ? 40 : 0), bh - 40, 34, { color: fg, valign: 'middle', min: 18, animate: false })
  if (s.client) text(c, 'caption', [para(s.client)], c.W - c.M - cw, y + 20, cw, bh - 40, 20, { color: fg, valign: 'middle', align: 'right', uppercase: true, tracking: 2, weight: 700, min: 14, animate: false })
  const parts = caseParts(s)
  let ty = y + bh + 36
  const g = 64, colW = (inner(c) - g) / 2
  const z = pickSize((z) => textNeed(c, 'body', parts[0]!.paras, inner(c) - 36, z + 2) + 10 + 36 + 48 + Math.max(...parts.slice(1).map((p) => textNeed(c, 'body', p.paras, colW, z))) <= c.bottom - ty)
  const leadH = Math.min(textNeed(c, 'body', parts[0]!.paras, inner(c) - 36, z + 2) + 10, (c.bottom - ty) * 0.34)
  shape(c, strong(c), c.M, ty, 8, leadH, { radius: 4 })
  text(c, 'body', parts[0]!.paras, c.M + 36, ty, inner(c) - 36, leadH, z + 2, { min: 17, color: 'textPrimary' })
  ty += leadH + 36
  parts.slice(1).forEach((p, i) => {
    const x = c.M + i * (colW + g)
    text(c, 'caption', [para(p.label)], x, ty, colW, 40, 20, { color: i ? strong2(c) : strong(c), uppercase: true, tracking: 2, weight: 700, min: 14, animate: false })
    text(c, 'body', p.paras, x, ty + 48, colW, c.bottom - ty - 48, z, { min: 16, byParagraph: true })
  })
}

/** A bento of the template's cards: a tall tile with the client and the result figure; the challenge across the top right; the approach and the results side by side beneath it. */
function caseTiles(c: Ctx, s: C<'case-study'>) {
  const y = header(c, s.title)
  const g = 28
  const lw = Math.round(inner(c) * 0.28)
  const h = c.bottom - y
  const pad = card(c, c.M, y, lw, h, { tone: 'accent' })
  const bg = cardBgHex(c, 'accent')
  let ly = y + pad
  if (s.client) {
    text(c, 'caption', [para(s.client)], c.M + pad, ly, lw - 2 * pad, 72, 20, { color: cardMuted(c, 'accent'), uppercase: true, tracking: 2, weight: 700, min: 14, animate: false })
    ly += 84
  }
  const fs = figFit(s.headline.value, lw - 2 * pad)
  const fh = Math.round(Math.min((y + h - pad - ly) * 0.5, fs * 1.3))
  ly += Math.round(Math.max(0, (y + h - pad - ly) * 0.5 - fh) * 0.6)
  text(c, 'metric', [para(s.headline.value)], c.M + pad, ly, lw - 2 * pad, fh, fs, { color: accentOn(c, bg), valign: 'bottom', min: 40, weight: 900 })
  text(c, 'heading', [para(s.headline.label)], c.M + pad, ly + fh + 20, lw - 2 * pad, y + h - pad - (ly + fh + 20), 30, { color: cardText(c, 'accent'), min: 18 })
  const x2 = c.M + lw + g, w2 = c.W - c.M - x2
  const parts = caseParts(s)
  const half = (w2 - g) / 2
  const needAt = (z: number) => [textNeed(c, 'body', parts[0]!.paras, w2 - 80, z) + 120, Math.max(...parts.slice(1).map((p) => textNeed(c, 'body', p.paras, half - 80, z))) + 120]
  const z = pickSize((z) => sum(needAt(z)) <= h - g)
  const [topNeed, botNeed] = needAt(z) as [number, number]
  const [th0] = fitHeights([topNeed, botNeed], h - g)
  const th = Math.min(topNeed, Math.max(th0!, textNeed(c, 'body', parts[0]!.paras, w2 - 80, 11) + 110))
  const bh = h - g - th
  const tile = (p: (typeof parts)[number], x: number, ty: number, w: number, hh: number, i: number) => {
    const pd = card(c, x, ty, w, hh, { tone: 'primary' })
    text(c, 'caption', [para(p.label)], x + pd, ty + 24, w - 2 * pd, 40, 20, { color: accentOn(c, cardBgHex(c)), uppercase: true, tracking: 2, weight: 700, min: 14, animate: false })
    text(c, 'body', p.paras, x + pd, ty + 72, w - 2 * pd, hh - 72 - 24, z, { color: cardText(c), min: 16, byParagraph: i > 0, animate: i === 0 ? 'body' : false })
  }
  tile(parts[0]!, x2, y, w2, th, 0)
  tile(parts[1]!, x2, y + th + g, half, bh, 1)
  tile(parts[2]!, x2 + half + g, y + th + g, half, bh, 2)
}

/** A journey: a track runs across the slide through the challenge, the approach and the results; it ends in a ring that holds the result figure. */
function caseJourney(c: Ctx, s: C<'case-study'>) {
  const y = header(c, s.title)
  const h = c.bottom - y
  const D = Math.round(Math.min(340, h * 0.56, inner(c) * 0.22))
  const dx = c.W - c.M - D
  const ink = strong(c)
  const trackY = y + 24
  shape(c, hairline(c), c.M, trackY - 1.5, dx - c.M + D / 2, 3, { animate: 'accent' })
  const g = 48
  const cw = (dx - 56 - c.M - g * 2) / 3
  const jz = pickSize((z) => Math.max(...caseParts(s).map((p) => textNeed(c, 'body', p.paras, cw, z))) <= c.bottom - trackY - 44)
  caseParts(s).forEach((p, i) => {
    const x = c.M + i * (cw + g)
    const col = i === 2 ? strong2(c) : ink
    shape(c, c.bodyBg, x, trackY - 14, 28, 28, { shape: 'ellipse', stroke: col, strokeWidth: 5, animate: false })
    text(c, 'caption', [para(p.label)], x + 44, trackY - 20, cw - 44, 40, 20, { color: col, uppercase: true, tracking: 2, weight: 700, min: 14, animate: false })
    text(c, 'body', p.paras, x, trackY + 44, cw, c.bottom - trackY - 44, jz, { min: 16, byParagraph: i > 0, color: i ? 'textSecondary' : 'textPrimary', animate: i === 0 ? 'body' : false })
  })
  // the destination: a ring with the figure, its label (and the client) under it
  const ry = trackY - D / 2 + Math.round(h * 0.28)
  shape(c, hairline(c), dx + D / 2 - 1.5, trackY, 3, ry - trackY)
  shape(c, c.bodyBg, dx, ry, D, D, { shape: 'ellipse', stroke: ink, strokeWidth: 10, animate: 'card' })
  const iw = D * 0.74
  text(c, 'metric', [para(s.headline.value)], dx + (D - iw) / 2, ry + D * 0.2, iw, D * 0.6, figFit(s.headline.value, iw, Math.round(D * 0.3)), { color: ink, align: 'center', valign: 'middle', min: 28, weight: 900, animate: false })
  const ly = ry + D + 20
  text(c, 'heading', [para(s.headline.label)], dx - 40, ly, D + 40, Math.max(60, c.bottom - ly - (s.client ? 72 : 0)), 26, { align: 'center', min: 16 })
  if (s.client) text(c, 'caption', [para(s.client)], dx - 40, c.bottom - 64, D + 40, 64, 18, { color: 'textSecondary', align: 'center', uppercase: true, tracking: 1, weight: 700, min: 15, animate: false })
}

// ═════════════════════════════ ARCHITECTURE ═════════════════════════════

type Layer = C<'architecture'>['layers'][number]
const noteBlock = (c: Ctx, s: C<'architecture'>) => {
  if (!s.note) return 0
  const h = Math.min(110, textNeed(c, 'caption', [para(s.note)], inner(c), 22) + 12)
  text(c, 'caption', [para(s.note)], c.M, c.bottom - h, inner(c), h, 22, { color: 'textSecondary', min: 16, animate: 'body' })
  return h + 24
}

/** The layers as columns from left to right, each a card headed by a coloured cell with the layer's name and its parts listed under rules; arrows lead from one column to the next. */
function archColumns(c: Ctx, s: C<'architecture'>) {
  const y = header(c, s.title)
  const noteH = noteBlock(c, s)
  const n = s.layers.length
  const g = 72
  const cw = (inner(c) - g * (n - 1)) / n
  const h = c.bottom - noteH - y
  const headH = 100
  s.layers.forEach((l, i) => {
    const x = c.M + i * (cw + g)
    const pad = card(c, x, y, cw, h, { tone: i % 2 ? 'accent' : 'primary' })
    const tone = i % 2 ? 'accent' : 'primary'
    const fill = solid(stepFill(c, i, n))
    shape(c, fill, x, y, cw, headH, { radius: Math.min(c.theme.radius, 16), animate: false })
    text(c, 'heading', [para(l.name)], x + 24, y + 8, cw - 48, headH - 16, 28, { color: onBg(c, fill), align: 'center', valign: 'middle', min: 16, animate: false })
    const m = l.items.length
    const ih = (h - headH - 2 * 16) / m
    l.items.forEach((it, j) => {
      const iy = y + headH + 16 + j * ih
      if (j) shape(c, mix(cardText(c, tone), cardBgHex(c, tone), 0.82), x + pad, iy, cw - 2 * pad, 2)
      text(c, 'body', [para(it)], x + pad, iy, cw - 2 * pad, ih, 24, { color: cardText(c, tone), align: 'center', valign: 'middle', min: 16, animate: false })
    })
    if (i < n - 1) shape(c, strong(c), x + cw + g / 2 - 18, y + h / 2 - 22, 36, 44, { shape: 'chevron', animate: false })
  })
}

/** The layers stacked as solid slabs, the top one narrowest and the base the widest, each with its name and its parts. */
function archPyramid(c: Ctx, s: C<'architecture'>) {
  const y = header(c, s.title)
  const noteH = noteBlock(c, s)
  const n = s.layers.length
  const g = 14
  const room = c.bottom - noteH - y
  const bh = Math.min(190, (room - g * (n - 1)) / n)
  const top = y + Math.round((room - (bh * n + g * (n - 1))) / 2)
  s.layers.forEach((l, i) => {
    const w = inner(c) * (n === 1 ? 1 : 0.62 + (0.38 * i) / (n - 1))
    const x = (c.W - w) / 2
    const ly = top + i * (bh + g)
    const fill = solid(stepFill(c, i, n))
    const fg = onBg(c, fill)
    shape(c, fill, x, ly, w, bh, { radius: Math.min(c.theme.radius, 10), animate: 'card' })
    const nw = Math.round(w * 0.3)
    text(c, 'heading', [para(l.name)], x + 36, ly + 10, nw - 36, bh - 20, 30, { color: fg, valign: 'middle', min: 16, animate: false })
    shape(c, mix(fill, fg, 0.4), x + nw + 8, ly + 24, 2, bh - 48)
    text(c, 'body', [para(l.items.join('   ·   '))], x + nw + 40, ly + 10, w - nw - 76, bh - 20, 22, { color: fg, valign: 'middle', min: 16, animate: false })
  })
}

/** A spine of numbered nodes runs down the left; each layer is a row between hairlines: its name, then its parts as outlined pills. */
function archSpine(c: Ctx, s: C<'architecture'>) {
  const y = header(c, s.title)
  const noteH = noteBlock(c, s)
  const n = s.layers.length
  const room = c.bottom - noteH - y
  const rh = Math.min(200, room / n)
  const top = y + Math.round((room - rh * n) / 2)
  const D = Math.round(Math.min(64, rh * 0.45))
  shape(c, hairline(c), c.M + D / 2 - 1.5, top + rh / 2, 3, rh * (n - 1))
  const nx = c.M + D + 32
  const nw = Math.round(inner(c) * 0.22)
  const px = nx + nw + 24
  const pw = c.W - c.M - px
  s.layers.forEach((l: Layer, i) => {
    const ly = top + i * rh
    const ink = i % 2 ? strong2(c) : strong(c)
    if (i) shape(c, hairline(c), nx, ly, c.W - c.M - nx, 2)
    shape(c, c.bodyBg, c.M, ly + (rh - D) / 2, D, D, { shape: 'ellipse', stroke: ink, strokeWidth: 4, animate: false })
    text(c, 'caption', [para(String(i + 1))], c.M, ly + (rh - D) / 2, D, D, 22, { color: ink, align: 'center', valign: 'middle', weight: 700, min: 14, animate: false })
    text(c, 'heading', [para(l.name)], nx, ly + 12, nw, rh - 24, 28, { valign: 'middle', min: 16, animate: i ? false : 'body' })
    const m = l.items.length
    const pg = 16
    const iw = (pw - pg * (m - 1)) / m
    const ph = Math.min(rh - 36, 96)
    l.items.forEach((it, j) => {
      const ix = px + j * (iw + pg)
      shape(c, 'none', ix, ly + (rh - ph) / 2, iw, ph, { radius: ph / 2, stroke: mix(ink, c.bodyBg, 0.2), strokeWidth: 3, animate: false })
      text(c, 'body', [para(it)], ix + 18, ly + (rh - ph) / 2 + 4, iw - 36, ph - 8, 22, { align: 'center', valign: 'middle', min: 14, animate: false })
    })
  })
}

/** Containers inside containers: the first layer is the outer box, each next layer a box nested inside it; a layer's name and parts sit along the top of its box. */
function archNested(c: Ctx, s: C<'architecture'>) {
  const y = header(c, s.title)
  const noteH = noteBlock(c, s)
  const n = s.layers.length
  const inset = wide(c) ? 44 : 32
  const bottom = c.bottom - noteH
  const sh = (bottom - y - 20 * (n - 1)) / n
  s.layers.forEach((l, i) => {
    const x = c.M + i * inset, w = inner(c) - 2 * i * inset
    const by = y + i * sh, bh = bottom - i * 20 - by
    const fill = mix(stepFill(c, i, n), c.bodyBg, 0.9 - i * 0.05)
    shape(c, fill, x, by, w, bh, { radius: Math.min(c.theme.radius, 20), stroke: mix(stepFill(c, i, n), c.bodyBg, 0.45), strokeWidth: 3, animate: 'card' })
    const ink = readable(c, fill)
    const nw = Math.round(w * 0.24)
    const rowH = Math.min(sh - 16, 120)
    text(c, 'heading', [para(l.name)], x + 32, by + 8, nw - 32, rowH, 28, { color: ink, valign: 'middle', min: 16, animate: false })
    const m = l.items.length
    const ix0 = x + nw + 16, iw = (w - nw - 48) / m
    l.items.forEach((it, j) => {
      const ix = ix0 + j * iw
      shape(c, mix(ink, fill, 0.7), ix, by + 8 + rowH / 2 - 20, 2, 40)
      text(c, 'body', [para(it)], ix + 16, by + 8, iw - 28, rowH, 24, { color: ink, valign: 'middle', min: 14, animate: false })
    })
  })
}
const readable = (c: Ctx, bg: string) => [k(c).textPrimary, '#FFFFFF', '#0B0F1A'].find((x) => contrastRatio(x, bg) >= 4.5) ?? k(c).textPrimary

// ═════════════════════════════ PRICING ═════════════════════════════

type Tier = C<'pricing'>['tiers'][number]
const priceSize = (t: Tier, w: number, max = 76) => Math.max(28, Math.min(max, Math.floor(w / (t.price.length * 0.6 + 0.3))))
const pricingNote = (c: Ctx, s: C<'pricing'>) => {
  if (!s.note) return 0
  const h = Math.min(100, textNeed(c, 'caption', [para(s.note)], inner(c), 22) + 12)
  text(c, 'caption', [para(s.note)], c.M, c.bottom - h, inner(c), h, 22, { color: 'textSecondary', align: 'center', min: 16, animate: false })
  return h + 20
}
const ticks = (t: Tier) => t.features.map((f) => para(f, 'bullet'))

/** Each plan as a hanging price tag in the brand colour (the recommended one in the accent, hung a little lower): name, price and period on the tag, what is in it beneath. */
function pricingTags(c: Ctx, s: C<'pricing'>) {
  const y = header(c, s.title)
  const noteH = pricingNote(c, s)
  const n = s.tiers.length
  const g = n > 3 ? 28 : 48
  const cw = (inner(c) - g * (n - 1)) / n
  const room = c.bottom - noteH - y
  const tagH = Math.round(Math.min(300, room * 0.4))
  const fz = pickSize((z) => Math.max(...s.tiers.map((t) => textNeed(c, 'body', ticks(t), cw - 16, z))) <= room - tagH - 48)
  const used = 20 + tagH + 28 + Math.max(...s.tiers.map((t) => textNeed(c, 'body', ticks(t), cw - 16, fz)))
  const y0 = y + Math.max(0, Math.round((room - used) * 0.35))
  s.tiers.forEach((t, i) => {
    const x = c.M + i * (cw + g)
    const drop = t.featured ? 0 : 20
    const ty = y0 + drop
    const fill = solid(t.featured ? k(c).accent : k(c).primary)
    const fg = onBg(c, fill)
    shape(c, fill, x, ty, cw, tagH, { shape: 'polygon', points: [[0, 0.16], [0.5, 0], [1, 0.16], [1, 1], [0, 1]], animate: 'card' })
    shape(c, c.bodyBg, x + cw / 2 - 14, ty + tagH * 0.08, 28, 28, { shape: 'ellipse', animate: false })
    const iw = cw - 56
    text(c, 'caption', [para(t.name)], x + 28, ty + tagH * 0.24, iw, tagH * 0.2, 22, { color: fg, align: 'center', uppercase: true, tracking: 2, weight: 700, min: 15, animate: false })
    text(c, 'metric', [para(t.price)], x + 28, ty + tagH * 0.44, iw, tagH * 0.3, priceSize(t, iw), { color: fg, align: 'center', valign: 'middle', min: 26, animate: false })
    if (t.period) text(c, 'caption', [para(t.period)], x + 28, ty + tagH * 0.75, iw, tagH * 0.22, 18, { color: fg, align: 'center', min: 14, animate: false })
    const fy = y0 + 20 + tagH + 28
    text(c, 'body', ticks(t), x + 8, fy, cw - 16, c.bottom - noteH - fy, fz, { min: 16, byParagraph: true, bullet: '✓', animate: i ? false : 'body' })
  })
}

/** One sheet (the template's card) ruled into a column per plan; a strip across its top holds the names and prices, the recommended plan's part of it in the brand colour. */
function pricingSheet(c: Ctx, s: C<'pricing'>) {
  const y = header(c, s.title)
  const noteH = pricingNote(c, s)
  const n = s.tiers.length
  const h = c.bottom - noteH - y
  const pad = card(c, c.M, y, inner(c), h)
  const ix = c.M + pad * 0.5, iw = inner(c) - pad
  const cw = iw / n
  const stripH = Math.round(Math.min(240, h * 0.38))
  const fz = pickSize((z) => Math.max(...s.tiers.map((t) => textNeed(c, 'body', ticks(t), cw - 48, z))) <= h - stripH - pad - 48)
  const tint = mix(k(c).primary, cardBgHex(c), 0.88)
  shape(c, tint, ix, y + pad * 0.5, iw, stripH, { radius: Math.min(c.theme.radius, 14), animate: false })
  s.tiers.forEach((t, i) => {
    const x = ix + i * cw
    let fg = readable(c, tint)
    if (t.featured) {
      const fill = solid(k(c).primary)
      shape(c, fill, x, y + pad * 0.5 - 12, cw, stripH + 24, { radius: Math.min(c.theme.radius, 14), animate: false })
      fg = onBg(c, fill)
    }
    const tw = cw - 48
    text(c, 'caption', [para(t.name)], x + 24, y + pad * 0.5 + 20, tw, stripH * 0.28, 22, { color: fg, uppercase: true, tracking: 2, weight: 700, min: 15, animate: false })
    text(c, 'metric', [para(t.price)], x + 24, y + pad * 0.5 + stripH * 0.34, tw, stripH * 0.36, priceSize(t, tw, 68), { color: fg, valign: 'middle', min: 26, animate: false })
    if (t.period) text(c, 'caption', [para(t.period)], x + 24, y + pad * 0.5 + stripH * 0.72, tw, stripH * 0.26, 18, { color: fg, min: 14, animate: false })
    if (i) shape(c, mix(cardText(c), cardBgHex(c), 0.82), x, y + pad * 0.5 + stripH + 24, 2, h - stripH - pad - 24)
    const fy = y + pad * 0.5 + stripH + 36
    text(c, 'body', ticks(t), x + 24, fy, tw, y + h - pad * 0.5 - fy, fz, { color: cardText(c), min: 16, byParagraph: true, bullet: '✓', animate: i ? false : 'body' })
  })
}

/** A scale: one line across the slide with a mark for each plan, cheapest first; the price stands above its mark, the name and what is in it below; the recommended mark is solid. */
function pricingScale(c: Ctx, s: C<'pricing'>) {
  const y = header(c, s.title)
  const noteH = pricingNote(c, s)
  const n = s.tiers.length
  const cw = inner(c) / n
  const room = c.bottom - noteH - y
  const above = Math.round(Math.min(210, room * 0.3))
  const ay = y + above
  shape(c, hairline(c), c.M, ay - 1.5, inner(c), 3, { animate: 'accent' })
  const fz = pickSize((z) => Math.max(...s.tiers.map((t) => textNeed(c, 'caption', t.features.map((f) => para(f)), cw - 48, z))) <= c.bottom - noteH - ay - 120)
  s.tiers.forEach((t, i) => {
    const cx = c.M + cw * (i + 0.5)
    const ink = t.featured ? strong(c) : k(c).textPrimary
    const D = t.featured ? 40 : 26
    if (t.featured) shape(c, strong(c), cx - D / 2, ay - D / 2, D, D, { shape: 'ellipse', animate: false })
    else shape(c, c.bodyBg, cx - D / 2, ay - D / 2, D, D, { shape: 'ellipse', stroke: k(c).textPrimary, strokeWidth: 4, animate: false })
    const tw = cw - 48
    const ph = t.period ? above * 0.66 : above - 30
    text(c, 'metric', [para(t.price)], cx - tw / 2, y, tw, ph, priceSize(t, tw, 84), { color: ink, align: 'center', valign: 'bottom', min: 28, animate: false })
    if (t.period) text(c, 'caption', [para(t.period)], cx - tw / 2, y + ph, tw, above - ph - 30, 18, { color: 'textSecondary', align: 'center', min: 14, animate: false })
    const ny = ay + D / 2 + 24
    text(c, 'heading', [para(t.name)], cx - tw / 2, ny, tw, 64, 30, { color: ink, align: 'center', min: 18, animate: i ? false : 'body' })
    text(c, 'caption', t.features.map((f) => para(f)), cx - tw / 2, ny + 76, tw, c.bottom - noteH - ny - 76, fz, { color: 'textSecondary', align: 'center', min: 16, animate: false })
    if (i) shape(c, hairline(c), c.M + cw * i - 1, ny + 8, 2, c.bottom - noteH - ny - 16)
  })
}

// ═════════════════════════════ QUIZ ═════════════════════════════

type Box = { x: number; y: number; w: number; h: number }
/** an option on the template's card: a letter disc and the words */
function optionCard(c: Ctx, i: number, words: string, b: Box, size = 24) {
  const tone = i % 2 ? 'accent' : 'primary'
  const pad = card(c, b.x, b.y, b.w, b.h, { tone })
  const fill = solid(i % 2 ? k(c).accent : k(c).primary)
  const D = Math.min(60, b.h - 24)
  shape(c, fill, b.x + pad * 0.7, b.y + (b.h - D) / 2, D, D, { shape: 'ellipse', animate: false })
  text(c, 'metric', [para(LETTERS[i]!)], b.x + pad * 0.7, b.y + (b.h - D) / 2, D, D, Math.round(D * 0.5), { color: onBg(c, fill), align: 'center', valign: 'middle', min: 14, animate: false })
  const tx = b.x + pad * 0.7 + D + 20
  text(c, 'body', [para(words)], tx, b.y + 8, b.x + b.w - pad * 0.6 - tx, b.h - 16, size, { color: cardText(c, tone), valign: 'middle', min: 16, animate: i === 0 ? 'body' : false })
}
/** the ring round the right option (revealed first, on the presenter's click), then whatever else `more` adds */
function revealAnswer(c: Ctx, s: C<'quiz'>, right: Box | undefined, more: string[] = []) {
  const ids: string[] = []
  if (right) ids.push(shape(c, 'none', right.x - 8, right.y - 8, right.w + 16, right.h + 16, { radius: c.theme.radius + 6, stroke: strong(c), strokeWidth: 8 }).id)
  reveal(c, [...ids, ...more])
}

/** The question on a solid panel in the middle of the slide; the options on cards to its left and right; the explanation appears on the panel with the answer. */
function quizCorners(c: Ctx, s: C<'quiz'>) {
  const y = header(c, s.title, { size: 52 })
  const h = c.bottom - y
  const pw = Math.round(inner(c) * 0.36)
  const px = Math.round((c.W - pw) / 2)
  const g = 36
  const fill = solid(k(c).primary)
  const fg = onBg(c, fill)
  shape(c, fill, px, y, pw, h, { radius: c.theme.radius, animate: 'card' })
  const expH = s.explanation ? Math.round(h * 0.4) : 0
  text(c, 'heading', [para(s.question)], px + 40, y + 36, pw - 80, h - 72 - expH, 40, { color: fg, valign: 'middle', min: 20 })
  const sideW = px - c.M - g
  const boxes: Box[] = []
  const cols = [s.options.map((_, i) => i).filter((i) => i % 2 === 0), s.options.map((_, i) => i).filter((i) => i % 2 === 1)]
  cols.forEach((idx, side) => {
    const m = idx.length
    const bh = Math.min(260, (h - 28 * (m - 1)) / m)
    const top = y + (h - (bh * m + 28 * (m - 1))) / 2
    idx.forEach((i, j) => { boxes[i] = { x: side ? px + pw + g : c.M, y: top + j * (bh + 28), w: sideW, h: bh } })
  })
  s.options.forEach((o, i) => optionCard(c, i, o, boxes[i]!, 22))
  const more: string[] = []
  if (s.explanation) {
    const ey = y + h - expH
    more.push(shape(c, mix(fill, fg, 0.45), px + 40, ey, pw - 80, 3).id)
    more.push(text(c, 'body', [para(s.explanation)], px + 40, ey + 20, pw - 80, expH - 52, 22, { color: fg, valign: 'middle', min: 16, animate: false }).id)
  }
  revealAnswer(c, s, boxes[s.answer], more)
}

/** A chat: the question arrives as a bubble from the left, the options are replies stacked on the right; the explanation comes back as a second bubble with the answer. */
function quizChat(c: Ctx, s: C<'quiz'>) {
  const y = header(c, s.title, { size: 52 })
  const h = c.bottom - y
  const lw = Math.round(inner(c) * 0.44)
  const g = 64
  const rw = inner(c) - lw - g
  const bubble = raise(c, darkBody(c) ? 0.1 : 0.05)
  const ink = readable(c, bubble)
  const qNeed = textNeed(c, 'heading', [para(s.question)], lw - 80, 44) + 72
  const eNeed = s.explanation ? textNeed(c, 'body', [para(s.explanation)], lw - 80, 22) + 64 : 0
  const qMin = textNeed(c, 'heading', [para(s.question)], lw - 80, 17) + 76, eMin = s.explanation ? textNeed(c, 'body', [para(s.explanation)], lw - 80, 11) + 60 : 0
  const [qh, eh] = fitFloors([qNeed, eNeed], [qMin, eMin], h - 60 - (s.explanation ? 36 : 0))
  shape(c, bubble, c.M, y, lw, qh!, { radius: 28, animate: 'card' })
  shape(c, bubble, c.M + 40, y + qh! - 2, 56, 40, { shape: 'polygon', points: [[0, 0], [1, 0], [0, 1]], animate: false })
  text(c, 'heading', [para(s.question)], c.M + 40, y + 36, lw - 80, qh! - 72, 44, { color: ink, valign: 'middle', min: 20 })
  const n = s.options.length
  const rx = c.M + lw + g
  const needs = s.options.map((o) => Math.max(104, textNeed(c, 'body', [para(o)], rw - 160, 28) + 40))
  const hs = fitFloors(needs, s.options.map((o) => textNeed(c, 'body', [para(o)], rw - 160, 11) + 24), h - 24 * (n - 1))
  const total = sum(hs) + 24 * (n - 1)
  let ry = y + Math.max(0, Math.round((h - total) * 0.4))
  const boxes: Box[] = []
  s.options.forEach((o, i) => {
    const b = { x: rx, y: ry, w: rw, h: hs[i]! }
    boxes.push(b)
    const fill = wash(c, i % 2 ? k(c).accent : k(c).primary, 0.84)
    shape(c, fill, b.x, b.y, b.w, b.h, { radius: Math.min(b.h / 2, 48), animate: 'card' })
    const D = Math.min(56, b.h - 24)
    const disc = solid(i % 2 ? k(c).accent : k(c).primary)
    shape(c, disc, b.x + b.w - D - 24, b.y + (b.h - D) / 2, D, D, { shape: 'ellipse', animate: false })
    text(c, 'metric', [para(LETTERS[i]!)], b.x + b.w - D - 24, b.y + (b.h - D) / 2, D, D, Math.round(D * 0.48), { color: onBg(c, disc), align: 'center', valign: 'middle', min: 14, animate: false })
    text(c, 'body', [para(o)], b.x + 40, b.y + 8, b.w - D - 100, b.h - 16, 28, { color: readable(c, fill), valign: 'middle', min: 16, animate: false })
    ry += hs[i]! + 24
  })
  const more: string[] = []
  if (s.explanation) {
    const ey = c.bottom - eh!
    const accent = solid(k(c).accent)
    more.push(shape(c, bubble, c.M, ey, lw, eh!, { radius: 28, stroke: accent, strokeWidth: 3 }).id)
    more.push(text(c, 'body', [para(s.explanation)], c.M + 40, ey + 28, lw - 80, eh! - 56, 22, { color: ink, valign: 'middle', min: 16, animate: false }).id)
  }
  revealAnswer(c, s, boxes[s.answer], more)
}

/** A margin holds a large question mark under the title; the question is set large beside it, the options open in two columns under hairlines with outlined letters; the explanation appears at the foot with the answer. */
function quizMargin(c: Ctx, s: C<'quiz'>) {
  const mw = Math.round(inner(c) * 0.2)
  const ink = strong(c)
  text(c, 'caption', [para(s.title)], c.M, c.M, mw - 16, 170, 20, { color: 'textSecondary', weight: 700, min: 16, animate: false })
  text(c, 'metric', [para('?')], c.M, c.M + 170, mw - 16, 360, 340, { color: ink, min: 120, weight: 900, animate: 'accent' })
  shape(c, hairline(c), c.M + mw + 16, c.M, 2, c.bottom - c.M)
  const x2 = c.M + mw + 56, w2 = c.W - c.M - x2
  const expH = s.explanation ? Math.min(150, textNeed(c, 'body', [para(s.explanation)], w2 - 40, 22) + 16) : 0
  const qh = Math.min(240, textNeed(c, 'title', [para(s.question)], w2, 48) + 10)
  text(c, 'title', [para(s.question)], x2, c.M, w2, qh, 48, { min: 26 })
  const n = s.options.length
  const cols = n > 2 && wide(c) ? 2 : 1
  const rows = Math.ceil(n / cols)
  const gx = 48, gy = 24
  const ow = (w2 - gx * (cols - 1)) / cols
  const top = c.M + qh + 36
  const oh = Math.min(200, (c.bottom - expH - (expH ? 36 : 0) - top - gy * (rows - 1)) / rows)
  const boxes: Box[] = []
  s.options.forEach((o, i) => {
    const b = { x: x2 + (i % cols) * (ow + gx), y: top + Math.floor(i / cols) * (oh + gy), w: ow, h: oh }
    boxes.push(b)
    shape(c, hairline(c), b.x, b.y, b.w, 2)
    const D = Math.min(64, oh - 32)
    const col = i % 2 ? strong2(c) : ink
    shape(c, c.bodyBg, b.x, b.y + 20, D, D, { shape: 'ellipse', stroke: col, strokeWidth: 4, animate: false })
    text(c, 'caption', [para(LETTERS[i]!)], b.x, b.y + 20, D, D, Math.round(D * 0.4), { color: col, align: 'center', valign: 'middle', weight: 700, min: 14, animate: false })
    text(c, 'body', [para(o)], b.x + D + 24, b.y + 16, b.w - D - 32, b.h - 24, 24, { min: 16, animate: i === 0 ? 'body' : false })
  })
  const more: string[] = []
  if (s.explanation) {
    const ey = c.bottom - expH
    more.push(shape(c, ink, x2, ey, 8, expH, { radius: 4 }).id)
    more.push(text(c, 'body', [para(s.explanation)], x2 + 36, ey, w2 - 36, expH, 22, { valign: 'middle', min: 16, animate: false }).id)
  }
  revealAnswer(c, s, boxes[s.answer], more)
}

// ═════════════════════════════ registry ═════════════════════════════

export const PEOPLE: PoolSet = {
  quote: {
    'sp-margin-quote': { draw: quoteMargin, fits: roomy, mood: ['editorial'] },
    'sp-quote-slab': { draw: quoteSlab, fits: roomy, mood: ['bold'] },
    'sp-quote-bubble': { draw: quoteBubble, fits: roomy, own: true, mood: ['clean'] },
    'sp-quote-band': { draw: quoteBand, mood: ['clean'] },
    'sp-quote-bleed': { draw: quoteBleed, fits: roomy, own: true, mood: ['bold'] },
    'sp-quote-footnote': { draw: quoteFootnote, mood: ['editorial'] },
  },
  'split-image-text': {
    'sp-split-band': { draw: splitBand, fits: roomy, mood: ['bold'] },
    'sp-split-overlap': { draw: splitOverlap, fits: roomy, mood: ['bold'] },
    'sp-split-centre': { draw: splitCentre, fits: (c: Ctx, s: C<'split-image-text'>) => roomy(c) && s.bullets.length >= 2, mood: ['clean'] },
    'sp-split-column': { draw: splitColumn, fits: (c: Ctx, s: C<'split-image-text'>) => roomy(c) && headerFits(c, s.title, Math.round(inner(c) * 0.4)), mood: ['editorial'] },
    'sp-split-ell': { draw: splitEll, fits: roomy, mood: ['clean'] },
    'sp-split-sliver': { draw: splitSliver, fits: roomy, mood: ['editorial'] },
    'sp-split-mat': { draw: splitMat, fits: (c: Ctx, s: C<'split-image-text'>) => roomy(c) && headerFits(c, s.title, c.W - c.M - Math.round(c.W * 0.41) - 72), mood: ['bold'] },
  },
  'case-study': {
    'sp-case-ledger': { draw: caseLedger, fits: (c: Ctx, s: C<'case-study'>) => roomy(c) && (wide(c) || caseLoad(s) <= 1200), mood: ['editorial'] },
    'sp-case-banner': { draw: caseBanner, fits: (c: Ctx, s: C<'case-study'>) => roomy(c) && caseLoad(s) <= (wide(c) ? 1700 : 1200), mood: ['bold'] },
    'sp-case-tiles': { draw: caseTiles, fits: (c: Ctx, s: C<'case-study'>) => roomy(c) && caseLoad(s) <= 1200, mood: ['clean'] },
    'sp-case-journey': { draw: caseJourney, fits: wide, mood: ['editorial'] },
  },
  architecture: {
    'sp-arch-columns': { draw: archColumns, fits: roomy, mood: ['clean'] },
    'sp-arch-pyramid': { draw: archPyramid, fits: roomy, mood: ['bold'] },
    'sp-arch-spine': { draw: archSpine, fits: roomy, mood: ['editorial'] },
    'sp-arch-nested': { draw: archNested, fits: roomy, mood: ['clean'] },
  },
  pricing: {
    'sp-price-tags': { draw: pricingTags, fits: (c: Ctx, s: C<'pricing'>) => roomy(c) && (wide(c) || s.tiers.length <= 3), mood: ['bold'] },
    'sp-price-sheet': { draw: pricingSheet, fits: (c: Ctx, s: C<'pricing'>) => roomy(c) && (wide(c) || s.tiers.length <= 3), mood: ['clean'] },
    'sp-price-scale': { draw: pricingScale, fits: (c: Ctx, s: C<'pricing'>) => roomy(c) && (wide(c) || s.tiers.length <= 3), mood: ['editorial'] },
  },
  quiz: {
    'sp-quiz-corners': { draw: quizCorners, fits: roomy, mood: ['bold'] },
    'sp-quiz-chat': { draw: quizChat, fits: roomy, mood: ['clean'] },
    'sp-quiz-margin': { draw: quizMargin, fits: roomy, mood: ['editorial'] },
  },
  team: {
    'sp-team-lead': { draw: teamLead, fits: (c: Ctx, s: C<'team'>) => roomy(c) && s.people.length <= (s.people.some((p) => p.bio) ? (wide(c) ? 4 : 3) : wide(c) ? 6 : 4), mood: ['bold'] },
    'sp-team-hub': { draw: teamHub, fits: (c: Ctx, s: C<'team'>) => roomy(c) && s.people.length <= (wide(c) ? 6 : 4), mood: ['clean'] },
    'sp-team-index': { draw: teamIndex, fits: (c: Ctx, s: C<'team'>) => roomy(c) && (wide(c) || s.people.length <= 4 || !s.people.some((p) => p.bio)), mood: ['editorial'] },
    'sp-team-pairs': { draw: teamPairs, fits: (c: Ctx, s: C<'team'>) => roomy(c) && (wide(c) || s.people.length <= 4 || !s.people.some((p) => p.bio)), mood: ['clean'] },
    'sp-team-strip': { draw: teamStrip, fits: (c: Ctx, s: C<'team'>) => roomy(c) && s.people.length <= (wide(c) ? 6 : 4), mood: ['bold'] },
    'sp-team-spine': { draw: teamSpine, fits: (c: Ctx, s: C<'team'>) => roomy(c) && (wide(c) || s.people.length <= 5 || !s.people.some((p) => p.bio)), mood: ['editorial'] },
  },
}
