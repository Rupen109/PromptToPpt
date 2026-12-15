import { CANVAS, type ElementChange, type Presentation, type Slide, type SlideElement, type TextElement, type Theme } from '@prompttoppt/validation'
import { SMALL_TEXT_PX } from '../validate'
import { estimateTextHeight, metricOptsFor } from '../text-metrics'
import { slideTheme } from '../slide-theme'
import { describeElement } from './element-ops'
import { fitTextSize, slideAttention } from './after-edit'

/**
 * POLISH ONE SLIDE (Edit with AI, pass F): "make slide 3 more professional", "tidy this slide", "make it look cleaner". One job, done by code, every word kept:
 *
 *  A slide arranged by hand (or imported) is tidied in place:
 *   1. on the slide: anything partly off it comes back inside the margins
 *   2. fits:         words that overflow their box get the largest size that fits (never under 11 pt); reading text under 11 pt goes up to it when it fits
 *   3. alignment:    left edges that nearly line up (within a small step) are lined up exactly; an edge just off the slide's margin goes to the margin
 *   4. consistency:  body text boxes in nearly the same size get the same size (the most used one), when every box still fits
 *   5. hierarchy:    a title no bigger than its body text is made clearly bigger, when it fits
 *   6. spacing:      three or more boxes stacked in one column get even gaps (the first top and the last bottom stay)
 *   7. readable:     the slide's readability pass (colours only where text is hard to read): the caller adds it
 *  A slide its design laid out keeps its layout (spacing, alignment and sizes come from the template and are tested); only real problems are fixed (2, 7).
 *
 * Nothing is moved that is locked, rotated, grouped or decoration; a change that would make two boxes overlap is not made. Pure: same slide, same plan.
 */
export interface PolishPlan {
  changes: ElementChange[]
  /** what was done, in words a person reads ("lined up 3 boxes on the left") */
  did: string[]
  /** the slide is laid out by its design: only real problems were looked at */
  designed: boolean
}

const STEP = 28 // how near two left edges must be to count as "meant to line up" (canvas units)
const NEAR_MARGIN = 48
const SIMILAR = 1.3 // body sizes within this ratio of each other are "meant to be the same"

interface Box { x: number; y: number; width: number; height: number }
const overlaps = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
const words = (t: TextElement) => t.paragraphs.map((p) => p.runs.map((r) => r.text).join('')).join('\n').trim()

export function planPolish(slide: Slide, theme: Theme, aspect: Presentation['aspectRatio'] = '16:9'): PolishPlan {
  const { width: W, height: H } = CANVAS[aspect] ?? CANVAS['16:9']
  const M = Math.round(Math.min(W, H) * 0.09)
  const designed = !slide.manual && !!slide.content && slide.layoutId !== 'blank'
  const out: PolishPlan = { changes: [], did: [], designed }
  if (slide.locked || slide.layoutId === 'morph-template' || slide.writing) return out

  // the working copy: every planned value is applied here first, so later rules see earlier ones
  const els = new Map<string, SlideElement>(slide.elements.map((e) => [e.id, { ...e } as SlideElement]))
  const patches = new Map<string, Record<string, unknown>>()
  const set = (e: SlideElement, patch: Record<string, unknown>) => {
    Object.assign(els.get(e.id)!, patch)
    patches.set(e.id, { ...(patches.get(e.id) ?? {}), ...patch })
  }
  const now = (): Slide => ({ ...slide, elements: slide.elements.map((e) => els.get(e.id)!) })
  const movable = (e: SlideElement) => !e.hidden && !e.decorative && !e.locked && !e.rotation && !e.groupId
  const content = () => [...els.values()].filter((e) => !e.hidden && !e.decorative)
  const text = (e: SlideElement): e is TextElement => e.type === 'text' && !!words(e as TextElement)
  /** would this box overlap another content box it did not overlap before? */
  const clashes = (e: SlideElement, to: Box) => content().some((o) => o.id !== e.id && o.type !== 'image' && overlaps(to, o) && !overlaps(e, o))
  const fontsOf = slideTheme(theme, slide)
  const need = (t: TextElement, fs: number) => estimateTextHeight(t.paragraphs, fs, t.width, metricOptsFor(t, fontsOf))
  const n = { moved: 0, fitted: 0, aligned: 0, sized: 0, spaced: 0, title: false }

  // 2. words that do not fit / are too small (both kinds of slide)
  for (const e of [...els.values()]) {
    if (!text(e) || e.locked || e.hidden) continue
    const s = now()
    if (need(e, e.fontSize) > e.height * 1.02) { const fs = fitTextSize(e, theme, s, e.fontSize - 1, Math.min(e.fontSize, SMALL_TEXT_PX)); if (fs !== null) { set(e, { fontSize: fs }); n.fitted++ } }
    else if (e.role !== 'metric' && e.fontSize < SMALL_TEXT_PX && (!designed || e.role !== 'caption') && need(e, SMALL_TEXT_PX) <= e.height) { set(e, { fontSize: SMALL_TEXT_PX }); n.fitted++ }
  }

  if (!designed) {
    // 1. back on the slide
    for (const e of [...els.values()].filter(movable)) {
      if (e.width > W || e.height > H) continue
      const x = Math.min(Math.max(e.x, e.width <= W - 2 * M ? M : 0), e.width <= W - 2 * M ? W - M - e.width : W - e.width)
      const y = Math.min(Math.max(e.y, 0), H - e.height)
      if ((e.x < -2 || e.y < -2 || e.x + e.width > W + 2 || e.y + e.height > H + 2) && (x !== e.x || y !== e.y)) { set(e, { x: Math.round(x), y: Math.round(y) }); n.moved++ }
    }
    // 3. left edges that nearly line up: lined up (to the smallest of them, or to the margin when they are near it)
    const cols = [...els.values()].filter((e) => movable(e) && e.type !== 'shape').sort((a, b) => a.x - b.x)
    const groups: SlideElement[][] = []
    for (const e of cols) { const g = groups[groups.length - 1]; if (g && e.x - g[0]!.x <= STEP) g.push(e); else groups.push([e]) }
    for (const g of groups) {
      const xs = g.map((e) => e.x)
      let to = Math.min(...xs)
      // (a pixel off is lined up already: never a nudge nobody sees, which the check after the edit would count as no change)
      if (Math.abs(to - M) <= NEAR_MARGIN && Math.abs(to - M) > 1) to = M
      if (g.length < 2 && Math.abs(to - g[0]!.x) <= 1) continue
      for (const e of g) if (Math.abs(e.x - to) > 1 && to + e.width <= W && !clashes(e, { ...e, x: to })) { set(e, { x: to }); n.aligned++ }
    }
    // 4. body text in nearly the same size: one size (the most used), when every box still fits
    const bodies = [...els.values()].filter((e): e is TextElement => text(e) && movable(e) && (e as TextElement).role === 'body')
    if (bodies.length >= 2) {
      const sizes = bodies.map((b) => b.fontSize)
      const lo = Math.min(...sizes), hi = Math.max(...sizes)
      if (hi !== lo && hi / lo <= SIMILAR) {
        const count = new Map<number, number>(); for (const s of sizes) count.set(s, (count.get(s) ?? 0) + 1)
        const to = [...count.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]![0]
        if (bodies.every((b) => need(b, to) <= b.height)) for (const b of bodies) if (b.fontSize !== to) { set(b, { fontSize: to }); n.sized++ }
      }
    }
    // 5. a title no bigger than the body text: made clearly bigger
    const title = [...els.values()].find((e): e is TextElement => text(e) && movable(e) && (e as TextElement).role === 'title')
    const biggest = Math.max(0, ...[...els.values()].filter((e): e is TextElement => text(e) && (e as TextElement).role === 'body').map((b) => b.fontSize))
    if (title && biggest && title.fontSize <= biggest * 1.2) {
      const want = Math.round(biggest * 1.5)
      const fs = fitTextSize({ ...title, fontSize: want } as TextElement, theme, now(), want, Math.round(biggest * 1.25))
      if (fs !== null && fs > title.fontSize) { set(title, { fontSize: fs }); n.title = true }
    }
    // 6. three or more boxes stacked in one column: even gaps between the first top and the last bottom (a title keeps its own gap above the points)
    const byX = new Map<number, SlideElement[]>()
    for (const e of [...els.values()].filter((x) => movable(x) && x.type !== 'shape' && (x.type !== 'text' || (x as TextElement).role !== 'title'))) byX.set(e.x, [...(byX.get(e.x) ?? []), e])
    for (const col of byX.values()) {
      const st = col.sort((a, b) => a.y - b.y)
      if (st.length < 3 || st.some((e, i) => i > 0 && e.y < st[i - 1]!.y + st[i - 1]!.height)) continue
      const total = st.reduce((a, e) => a + e.height, 0)
      const gap = (st[st.length - 1]!.y + st[st.length - 1]!.height - st[0]!.y - total) / (st.length - 1)
      const gaps = st.slice(1).map((e, i) => e.y - st[i]!.y - st[i]!.height)
      if (gap < 8 || Math.max(...gaps) - Math.min(...gaps) < 12) continue
      let y = st[0]!.y
      const plan = st.map((e) => { const at = Math.round(y); y += e.height + gap; return [e, at] as const })
      if (plan.some(([e, at]) => at !== e.y && clashes(e, { ...e, y: at }))) continue
      for (const [e, at] of plan) if (Math.abs(at - e.y) > 1) { set(e, { y: at }); n.spaced++ }
    }
  }

  for (const [id, patch] of patches) {
    const before = slide.elements.find((e) => e.id === id)!
    // a nudge of a pixel is no change anyone sees, and the check after the edit counts it as none: never made, so a tidy that finds nothing really changes nothing
    const GEOMETRY = new Set(['x', 'y', 'width', 'height'])
    const real = Object.fromEntries(Object.entries(patch).filter(([k, v]) => { const was = (before as unknown as Record<string, unknown>)[k]; return GEOMETRY.has(k) && typeof v === 'number' && typeof was === 'number' ? Math.abs(v - was) > 1 : was !== v }))
    if (Object.keys(real).length) out.changes.push({ slideId: slide.id, elementId: id, patch: real as NonNullable<ElementChange['patch']>, verb: 'Tidied {}', desc: describeElement(before) })
  }
  const say = (k: number, one: string, many: string) => (k ? [k === 1 ? one : many.replace('#', String(k))] : [])
  out.did = [
    ...say(n.moved, 'brought a box back onto the slide', 'brought # boxes back onto the slide'),
    ...say(n.aligned, 'lined up a box with the others', 'lined up # boxes'),
    ...(n.spaced ? ['evened out the gaps between the boxes'] : []),
    ...(n.sized ? ['gave the body text one size'] : []),
    ...(n.title ? ['made the title stand out more'] : []),
    ...say(n.fitted, 'made words fit their box', 'made words fit their boxes in # places'),
  ]
  return out
}

/** the problems a polish cannot fix by code, said plainly (overlaps, an empty slide, squeezed pictures) */
export function polishLeftovers(slide: Slide, theme: Theme, aspect: Presentation['aspectRatio'] = '16:9'): string[] {
  const left = slideAttention(slide, theme, aspect).filter((a) => !a.fix)
  return [...new Set(left.map((a) => a.code))]
}

/** the size step between a title and its body text that reads as a clear hierarchy */
export const HIERARCHY_RATIO = 1.6

/**
 * "IMPROVE THE HIERARCHY" of a slide (docs/EDIT_WITH_AI_NEXT_FEATURES.md §2; R29): the title clearly larger than the body text (at least HIERARCHY_RATIO), by code, on a
 * designed or a hand-arranged slide. The title grows within its box first (never past what fits); if it cannot, the body text comes down, never below readable type.
 * Already so = `already` with the real numbers. Locked boxes, and a slide with no title or no body, are said.
 */
export function planHierarchy(slide: Slide, theme: Theme): { changes: ElementChange[]; did: string[]; already?: string; why?: string } {
  if (slide.locked) return { changes: [], did: [], why: 'the slide is locked' }
  const live = slide.elements.filter((e): e is TextElement => e.type === 'text' && !e.hidden && !!words(e as TextElement))
  const title = live.find((e) => e.role === 'title')
  const bodies = live.filter((e) => e.role === 'body' || e.role === 'caption' || e.role === 'heading')
  if (!title) return { changes: [], did: [], why: 'the slide has no title to make stand out' }
  if (!bodies.length) return { changes: [], did: [], why: 'the slide has only a title, so there is nothing for it to stand out from' }
  const biggest = Math.max(...bodies.map((b) => b.fontSize))
  const ratio = title.fontSize / biggest
  if (ratio >= HIERARCHY_RATIO) return { changes: [], did: [], already: `The title is already ${ratio.toFixed(1)}× the size of the body text (${title.fontSize} and ${biggest}), so it stands out.` }
  const changes: ElementChange[] = []
  const did: string[] = []
  const want = Math.ceil(biggest * HIERARCHY_RATIO)
  // the title up, as far as its box lets it (never past what fits)
  const fs = title.locked ? null : fitTextSize({ ...title, fontSize: want } as TextElement, theme, slide, want, title.fontSize + 1)
  if (fs !== null && fs > title.fontSize) {
    changes.push({ slideId: slide.id, elementId: title.id, desc: describeElement(title), patch: { fontSize: fs }, verb: `Made {} larger (${title.fontSize} → ${fs})` })
    did.push(`the title grew from ${title.fontSize} to ${fs}`)
  }
  const titleNow = fs ?? title.fontSize
  // still not enough: the body text down to the ratio, never below readable
  const bodyTarget = Math.max(SMALL_TEXT_PX, Math.floor(titleNow / HIERARCHY_RATIO))
  for (const b of bodies) {
    if (b.locked || b.fontSize <= bodyTarget) continue
    changes.push({ slideId: slide.id, elementId: b.id, desc: describeElement(b), patch: { fontSize: bodyTarget }, verb: `Made {} a little smaller (${b.fontSize} → ${bodyTarget})` })
  }
  if (changes.length > (fs !== null && fs > title.fontSize ? 1 : 0)) did.push(`the body text went to ${bodyTarget}`)
  if (!changes.length) return { changes: [], did: [], why: `the title cannot grow in its box and the body text is already as small as reads well (${biggest})` }
  return { changes, did }
}
