import { type Ctx, type ShapeFill, deco, onBg, duo, emphasised, pal, rect, shape, text, para } from './primitives'
import { contrastRatio, mix } from '../color'
import { solid } from './ink'

/** the classic corporate frames: the title at one size and one place on every slide (round 16, templates/r16) */
const FRAMES = new Set(['title-line', 'action-title', 'title-bar', 'index-band', 'letterhead'])

/**
 * A classic frame: what a printed corporate report does. The title box never moves or changes size (two lines of a full-length title fit it), its line, band or bar is always at the same
 * height, and a hairline closes the page above the footer. A narrow title (a split layout asks for one) keeps its line inside its own column; a full-width bar would run behind the other half.
 */
function frame(c: Ctx, title: string, o: { width?: number; x?: number }): number {
  const { M, W, H } = c
  const k = pal(c)
  const kind = c.style.header
  const narrow = o.width !== undefined
  const x = o.x ?? M, w = o.width ?? W - 2 * M
  const hair = mix(c.bodyBg, k.textPrimary, 0.22)
  const size = 50, top = 42, h = 124
  const t = (color: string, tx: number, tw: number, ty: number, th: number, o2: { align?: 'left' | 'center'; valign?: 'top' | 'middle' | 'bottom' } = {}) =>
    text(c, 'title', [para(title)], tx, ty, tw, th, size, { min: 26, lineHeight: 1.16, color, valign: o2.valign ?? 'bottom', align: o2.align ?? 'left' })
  // the title's own line, band or bar: part of the title (never an ornament, so a new blank slide keeps it), under the words and locked in its place
  const own = (fill: ShapeFill, x: number, y: number, w: number, h: number) => { shape(c, fill, x, y, w, h, { z: -10 }).locked = true }
  // the page's furniture: not on a new blank slide (index.ts composePlaceholderSlide), which starts plain
  if (c.style.footer !== 'none' && !narrow && !c.plain) deco(c, hair, M, H - Math.round(M * 0.86), W - 2 * M, 2)
  switch (kind) {
    case 'title-line': { // a board paper: a strong line under the title and a hairline under that
      t(k.textPrimary, x, w, top, h)
      own(k.primary, x, top + h + 14, w, 6)
      own(hair, x, top + h + 25, w, 2)
      return top + h + 25 + 2 + 36
    }
    case 'action-title': { // a consulting report: the message, a hairline, a short piece of it in the accent colour
      t(k.textPrimary, x, w, top, h, { valign: 'middle' })
      own(hair, x, top + h + 14, w, 2)
      own(k.accent, x, top + h + 11, 120, 6)
      return top + h + 16 + 38
    }
    case 'title-bar': { // a finance pack: the title in a solid bar across the slide
      if (narrow) { t(k.textPrimary, x, w, top, h); own(k.accent, x, top + h + 14, w, 6); return top + h + 20 + 36 }
      const fill = solid(k.primary)
      own(fill, 0, 0, W, 146)
      own(k.accent, 0, 146, W, 8)
      t(onBg(c, fill), M, W - 2 * M, 12, 124, { valign: 'middle' })
      return 154 + 42
    }
    case 'index-band': { // a status report: a band down the left edge, marked beside the title
      const b = Math.round(M * 0.42)
      if (!c.plain) deco(c, mix(c.bodyBg, k.textPrimary, 0.12), 0, 0, b, H)
      own(k.primary, 0, top, b, h)
      t(k.textPrimary, x, w, top, h, { valign: 'middle' })
      own(hair, x, top + h + 14, w, 2)
      return top + h + 16 + 36
    }
    default: { // an institution's letterhead: a double line at the head of the page, the title centred, a line under it
      if (!narrow) { own(k.primary, x, 26, w, 8); own(k.primary, x, 39, w, 2) }
      t(k.textPrimary, x, w, top + 8, h - 4, { valign: 'middle', align: narrow ? 'left' : 'center' })
      own(k.primary, x, top + h + 14, w, 2)
      return top + h + 16 + 38
    }
  }
}

/**
 * Title treatment for a content slide (the template's `header` style). Returns the y where the slide body should start.
 * `width` narrows the title for split layouts. Titles bottom-anchor in their box where an ornament sits below them, so
 * the ornament hugs the text whether the title is one line or two.
 */
export function header(c: Ctx, title: string, o: { width?: number; size?: number; x?: number } = {}): number {
  if (FRAMES.has(c.style.header)) return frame(c, title, o)
  const { M } = c
  const k = pal(c)
  const x = o.x ?? M
  const w = o.width ?? c.W - 2 * M
  const size = o.size ?? 68
  const ornament = c.style.header === 'bar' || c.style.header === 'underline' ? k.secondary : k.accent
  switch (c.style.header) {
    case 'underline': {
      text(c, 'title', [para(title)], x, M, w, 140, size, { valign: 'bottom', min: 34 })
      rect(c, ornament, x, M + 152, 160, 8, { radius: 4, animate: 'accent' })
      return M + 152 + 8 + 36
    }
    case 'rule': {
      text(c, 'title', [para(title)], x, M, w, 140, size, { valign: 'bottom', min: 34 })
      rect(c, mix(k.textSecondary, c.bodyBg, 0.8), x, M + 152, w, 3)
      return M + 152 + 3 + 32
    }
    case 'side': {
      deco(c, k.primary, 0, 0, 22, c.H, { opacity: 1 })
      text(c, 'title', [para(title)], x + 14, M + 6, w - 14, 150, size, { min: 34 })
      return M + 6 + 150 + 20
    }
    case 'dot': {
      shape(c, ornament, x, M + 14, 30, 30, { shape: 'ellipse', animate: 'accent' })
      text(c, 'title', [para(title)], x + 54, M, w - 54, 150, size, { min: 34 })
      return M + 150 + 16
    }
    case 'accent': {
      // the key words of the heading in the accent colour, over a hairline rule
      const col = [k.accent, k.primary, k.secondary].find((x) => contrastRatio(x, c.bodyBg) >= 3) ?? k.textPrimary
      rect(c, mix(k.textSecondary, c.bodyBg, 0.8), 0, M * 0.5, c.W, 2)
      text(c, 'title', [emphasised(title, col)], x, M + 8, w, 150, size, { valign: 'middle', min: 34 })
      return M + 8 + 150 + 20
    }
    case 'duo': {
      // editorial: a hairline across the top, then a title whose closing words are italic and coloured
      const col = [k.accent, k.primary, k.secondary].find((x) => contrastRatio(x, c.bodyBg) >= 3) ?? k.textPrimary
      rect(c, mix(k.textSecondary, c.bodyBg, 0.8), x, M * 0.55, w, 2)
      text(c, 'title', [duo(title, col)], x, M + 8, w, 150, size, { valign: 'middle', min: 34 })
      return M + 8 + 150 + 20
    }
    case 'italic': {
      // editorial: the last word is set in italic, with a short accent rule beneath
      const words = title.trim().split(/\s+/)
      const last = words.length > 1 ? words.pop()! : ''
      const runs = last ? [{ text: words.join(' ') + ' ' }, { text: last, italic: true }] : [{ text: title }]
      text(c, 'title', [{ runs }], x, M, w, 140, size, { valign: 'bottom', min: 34 })
      rect(c, ornament, x, M + 152, 120, 6, { radius: 3, animate: 'accent' })
      return M + 152 + 6 + 36
    }
    case 'none': {
      text(c, 'title', [para(title)], x, M, w, 160, Math.round(size * 1.08), { min: 34 })
      return M + 160 + 16
    }
    default: {
      rect(c, ornament, x, M, 96, 10, { radius: 5, animate: 'accent' })
      text(c, 'title', [para(title)], x, M + 36, w, 150, size, { min: 34 })
      return M + 36 + 150 + 24
    }
  }
}
