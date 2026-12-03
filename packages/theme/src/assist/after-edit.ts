import { CANVAS, type Presentation, type Slide, type SlideElement, type TextElement, type Theme } from '@prompttoppt/validation'
import { SMALL_TEXT_PX, validateSlide } from '../validate'
import { estimateTextHeight, metricOptsFor } from '../text-metrics'
import { slideTheme } from '../slide-theme'

/**
 * THE CHECK AFTER EVERY EDIT (Edit with AI, pass E). After an answer is applied, the slides it changed are checked by code, and only the problems THIS answer brought in are reported:
 * a problem the slide already had before is not the answer's doing and is not repeated. Nothing is changed by the check itself; where a fix is certain (one obvious result, nothing
 * of the person's lost) the item offers it, and the editor applies it as one undoable step when the person clicks.
 *
 * A slide our layout engine composed (not hand-arranged) is trusted for its geometry: its compositions are checked by the theme tests, and they place captions, metrics and
 * pictures close together by design (measured: 190 "overlaps", 58 "off the slide" and 20 small captions on 2,139 freshly composed template slides, none of them a real problem).
 * So the geometry checks (overlap, off_slide, table_too_big, picture_shape) and small captions are looked at only on a hand-arranged slide (`manual`: moved or added by a person or by
 * an answer's object changes); the words checks (overflow, small reading text, contrast, empty) on every changed slide.
 *
 * What is looked at, per changed slide:
 *  - overflow: words that need more room than their box (the editor's own measure, validate.ts)            fix: the largest text size that fits (never under the readable size)
 *  - small_text: reading text under 11 pt                                                                    fix: the readable size, when it still fits
 *  - contrast: text hard to read on what is really behind it                                                 fix: the slide's text recoloured for its background (the readability command)
 *  - empty_slide: a slide left with nothing on it
 *  - empty_box: a new slide's "Click to add…" box left empty                                                 fix: remove the empty box
 *  - off_slide: an object partly off the slide                                                               fix: moved back on (when it fits)
 *  - overlap: words, a chart or a table on top of other words, a chart or a table (pictures and decoration under text are design, not a problem)
 *  - table_too_big: a table whose rows run past the bottom of the slide (the editor grows a table's box to its rows)   fix: the largest text size at which it fits
 *  - picture_shape: a picture squeezed into a sliver (pictures are never stretched: they are cropped to their box, so a sliver is the only way one looks wrong)
 */
export type AttentionCode = 'overflow' | 'small_text' | 'contrast' | 'empty_slide' | 'empty_box' | 'off_slide' | 'overlap' | 'table_too_big' | 'picture_shape'
export type AttentionFix = 'shrink_text' | 'enlarge_text' | 'readable' | 'into_slide' | 'shrink_table' | 'remove_box'

export interface Attention {
  code: AttentionCode
  slideId: string
  elementId?: string
  /** the other object of an overlap */
  otherId?: string
  /** offered only when certain */
  fix?: AttentionFix
}

/** what the editor does for a fix: a change to one object, the slide's readability pass, or removing one object */
export type AttentionAction =
  | { kind: 'patch'; slideId: string; elementId: string; patch: Partial<SlideElement> }
  | { kind: 'readable'; slideId: string }
  | { kind: 'remove'; slideId: string; elementId: string }

const TEXTISH = new Set(['text', 'chart', 'table'])
const shown = (e: SlideElement) => !e.hidden && !e.decorative
const plainText = (t: TextElement) => t.paragraphs.map((p) => p.runs.map((r) => r.text).join('')).join('\n')
const isEmptyText = (t: TextElement) => !plainText(t).trim()
const skipped = (s: Slide) => s.layoutId === 'morph-template' || !!s.writing
/** a part of an object off the slide smaller than this (canvas units) is a bleed, not a problem */
const BLEED = 12
/** an overlap smaller than this share of the smaller object is a touch, not a problem */
const OVERLAP_SHARE = 0.12
/** a table's own line height (the browser's normal) */
const TABLE_LINE = 1.25
/** the smallest text a fix may set a table to (canvas units) */
const TABLE_MIN = 20

interface Box { x: number; y: number; w: number; h: number }

/** where the words of a text box really are (top, middle or bottom of the box), so a tall box with two lines in it does not count as covering its whole box */
function inkBox(t: TextElement, theme: Theme, slide: Slide): Box {
  const need = Math.min(t.height, estimateTextHeight(t.paragraphs, t.fontSize, t.width, metricOptsFor(t, slideTheme(theme, slide))))
  const y = t.valign === 'middle' ? t.y + (t.height - need) / 2 : t.valign === 'bottom' ? t.y + t.height - need : t.y
  return { x: t.x, y, w: t.width, h: need }
}
const boxOf = (e: SlideElement, theme: Theme, slide: Slide): Box => (e.type === 'text' ? inkBox(e, theme, slide) : { x: e.x, y: e.y, w: e.width, h: e.height })
const overlapArea = (a: Box, b: Box) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))

/**
 * The LEAST height a table needs at a text size: every row on one line (its own line breaks counted), with the renderer's padding (SlideCanvas). A lower bound on purpose:
 * word wrapping in a cell cannot be measured exactly here (a test against the browser showed a wrapping estimate 40% too tall), and a report must never be a false alarm.
 * The editor grows a table's box to its real rows (EditorCanvas useTableFit), so a box already past the bottom is caught as well.
 */
export function tableNeed(t: Extract<SlideElement, { type: 'table' }>, fontSize = t.fontSize ?? 30): number {
  const k = fontSize / 30
  const row = (cells: readonly string[], padY: number) => Math.max(1, ...cells.map((c) => String(c ?? '').split('\n').length)) * fontSize * TABLE_LINE + 2 * padY * k
  return row(t.header, 16) + t.rows.reduce((a, r) => a + row(r, 14), 0)
}

/** the largest text size, from `from` down to `floor`, at which the words fit their box; null when none does */
export function fitTextSize(t: TextElement, theme: Theme, slide: Slide, from: number, floor: number): number | null {
  const o = metricOptsFor(t, slideTheme(theme, slide))
  for (let fs = Math.floor(from); fs >= floor; fs--) if (estimateTextHeight(t.paragraphs, fs, t.width, o) <= t.height) return fs
  return null
}

/** Every problem of one slide, with the fix that is certain for it (none when there is no certain one). Pure. */
export function slideAttention(slide: Slide, theme: Theme, aspect: Presentation['aspectRatio'] = '16:9'): Attention[] {
  if (skipped(slide)) return []
  const { width: W, height: H } = CANVAS[aspect] ?? CANVAS['16:9']
  const out: Attention[] = []
  const at = (code: AttentionCode, e?: SlideElement, fix?: AttentionFix, other?: SlideElement) => out.push({ code, slideId: slide.id, ...(e ? { elementId: e.id } : {}), ...(other ? { otherId: other.id } : {}), ...(fix ? { fix } : {}) })
  const byId = new Map(slide.elements.map((e) => [e.id, e]))
  const free = (e: SlideElement | undefined) => !!e && !e.locked && !slide.locked
  const arranged = !!slide.manual
  for (const i of validateSlide(slide, theme)) {
    const e = i.elementId ? byId.get(i.elementId) : undefined
    if (e && !shown(e)) continue
    if (i.code === 'overflow' && e?.type === 'text') at('overflow', e, free(e) && fitTextSize(e, theme, slide, e.fontSize - 1, Math.min(e.fontSize, SMALL_TEXT_PX)) !== null ? 'shrink_text' : undefined)
    else if (i.code === 'small_text' && e?.type === 'text' && !isEmptyText(e) && (arranged || e.role !== 'caption')) at('small_text', e, free(e) && fitTextSize(e, theme, slide, SMALL_TEXT_PX, SMALL_TEXT_PX) !== null ? 'enlarge_text' : undefined)
    else if (i.code === 'contrast' && e?.type === 'text' && !isEmptyText(e)) at('contrast', e, slide.locked ? undefined : 'readable')
    else if (i.code === 'missing_content') at('empty_slide')
    else if (i.code === 'image_ratio' && e && arranged) at('picture_shape', e)
  }
  const content = slide.elements.filter(shown)
  for (const e of content) {
    if (e.type === 'text' && e.hint && isEmptyText(e)) { at('empty_box', e, free(e) ? 'remove_box' : undefined); continue }
    if (!arranged) continue
    if (!e.rotation) {
      const off = Math.max(-e.x, -e.y, e.x + e.width - W, e.y + e.height - H)
      if (off > BLEED) at('off_slide', e, free(e) && e.width <= W && e.height <= H ? 'into_slide' : undefined)
    }
    if (e.type === 'table' && Math.max(e.y + e.height, e.y + tableNeed(e)) > H + BLEED) at('table_too_big', e, free(e) && e.y + tableNeed(e, TABLE_MIN) <= H ? 'shrink_table' : undefined)
  }
  // overlaps: words, charts and tables on top of each other (not pictures, not decoration, not the parts of one group, not empty boxes)
  if (!arranged) return out
  const solid = content.filter((e) => TEXTISH.has(e.type) && !(e.type === 'text' && isEmptyText(e)) && !e.rotation)
  for (let a = 0; a < solid.length; a++) for (let b = a + 1; b < solid.length; b++) {
    const x = solid[a]!, y = solid[b]!
    if (x.groupId && x.groupId === y.groupId) continue
    const bx = boxOf(x, theme, slide), by = boxOf(y, theme, slide)
    if (overlapArea(bx, by) > OVERLAP_SHARE * Math.min(bx.w * bx.h, by.w * by.h)) at('overlap', x, undefined, y)
  }
  return out
}

const keyOf = (a: Attention) => `${a.code}|${[a.elementId ?? '', a.otherId ?? ''].sort().join('|')}`
const sameSlide = (a: Slide, b: Slide) => a === b || JSON.stringify({ ...a, validation: undefined }) === JSON.stringify({ ...b, validation: undefined })

/**
 * The problems an answer brought in: on every slide the answer changed or added, the problems it has now that it did not have before (by kind and object).
 * In deck order; a slide the answer did not touch is not looked at.
 */
export function introducedAttention(before: Presentation, after: Presentation): Attention[] {
  const was = new Map(before.slides.map((s) => [s.id, s]))
  const out: Attention[] = []
  for (const s of after.slides) {
    const old = was.get(s.id)
    if (old && sameSlide(old, s)) continue
    const had = new Set(old ? slideAttention(old, before.theme, before.aspectRatio).map(keyOf) : [])
    out.push(...slideAttention(s, after.theme, after.aspectRatio).filter((a) => !had.has(keyOf(a))))
  }
  return out
}

/**
 * The fix for an item, worked out on the deck AS IT IS NOW (the person may have changed it since): null when the problem is gone, or no certain fix exists any more.
 */
export function attentionAction(doc: Presentation, a: Attention): AttentionAction | null {
  const slide = doc.slides.find((s) => s.id === a.slideId)
  if (!slide || !a.fix) return null
  const still = slideAttention(slide, doc.theme, doc.aspectRatio).find((x) => keyOf(x) === keyOf(a))
  if (!still?.fix) return null
  const e = slide.elements.find((x) => x.id === a.elementId)
  const { width: W, height: H } = CANVAS[doc.aspectRatio] ?? CANVAS['16:9']
  switch (still.fix) {
    case 'readable': return { kind: 'readable', slideId: slide.id }
    case 'remove_box': return e ? { kind: 'remove', slideId: slide.id, elementId: e.id } : null
    case 'into_slide': return e ? { kind: 'patch', slideId: slide.id, elementId: e.id, patch: { x: Math.min(Math.max(0, e.x), W - e.width), y: Math.min(Math.max(0, e.y), H - e.height) } } : null
    case 'shrink_text': { if (e?.type !== 'text') return null; const fs = fitTextSize(e, doc.theme, slide, e.fontSize - 1, Math.min(e.fontSize, SMALL_TEXT_PX)); return fs === null ? null : { kind: 'patch', slideId: slide.id, elementId: e.id, patch: { fontSize: fs } } }
    case 'enlarge_text': return e?.type === 'text' ? { kind: 'patch', slideId: slide.id, elementId: e.id, patch: { fontSize: SMALL_TEXT_PX } } : null
    case 'shrink_table': {
      if (e?.type !== 'table') return null
      for (let fs = Math.floor((e.fontSize ?? 30) - 1); fs >= TABLE_MIN; fs--) { const need = tableNeed(e, fs); if (e.y + need <= H) return { kind: 'patch', slideId: slide.id, elementId: e.id, patch: { fontSize: fs, height: Math.min(H - e.y, Math.max(Math.ceil(need), Math.min(e.height, H - e.y))) } } }
      return null
    }
  }
}

/** What a person reads, per item ("Slide 3: words don't fit their box"), and on the fix button */
export const ATTENTION_TEXT: Record<AttentionCode, string> = {
  overflow: "words don't fit their box",
  small_text: 'text is too small to read comfortably',
  contrast: 'text is hard to read on its background',
  empty_slide: 'the slide is empty',
  empty_box: 'an empty "Click to add" box is left',
  off_slide: 'something is partly off the slide',
  overlap: 'two things sit on top of each other',
  table_too_big: 'the table runs past the bottom of the slide',
  picture_shape: 'a picture is squeezed into a thin strip',
}
export const FIX_TEXT: Record<AttentionFix, string> = {
  shrink_text: 'Make it fit',
  enlarge_text: 'Make it larger',
  readable: 'Make it readable',
  into_slide: 'Move it back on',
  shrink_table: 'Make it fit',
  remove_box: 'Remove the box',
}
