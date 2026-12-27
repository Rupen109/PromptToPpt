import type { z } from 'zod'
import { bestSpot, composeSlide, itemAnchors, itemWords, placeItemIcons } from '@prompttoppt/theme'
import { slideTheme } from '@prompttoppt/theme/render'
import { iconFields, iconTitle, pickIcon, sameSubject, type IconKind, type Look3d } from '@prompttoppt/icons'
import { CANVAS, type ContentIcon, type ElementChange, type Slide, type SlideContent, type SlideElement, type TextElement } from '@prompttoppt/validation'
import { env } from '../../env.ts'
import { VALUES } from '../understand.ts'
import { numberOf } from '../state.ts'
import { colourWord } from './colour-words.ts'
import type { Capability, RunCtx, Step } from './types.ts'

/**
 * Icons and stickers (docs/ICONS.md). The model only says WHAT an icon shows ("a rocket", "growth"); code picks it from our catalogues (an icon that does not exist can never be
 * placed), works out where it goes, and says plainly what it could not do. Every plan, no extra AI call.
 *   add     one icon (or sticker) at a place on the slides named
 *   each    an icon on each point of a slide: kept in a designed slide's content (redraws keep it on its point), placed once on a hand-made slide (the same rule: layout/item-icons.ts)
 *   change  another icon in place of the one selected (or the slide's only one)
 *   style   the icons there as line icons, 3D icons or stickers; a 3D look; a line icon's colour
 *   remove  the icons there taken off
 */
type V = z.infer<typeof VALUES.icons>
type Icon = Extract<SlideElement, { type: 'icon' }>
const BASE = () => env.WEB_URL
const KIND_WORD: Record<IconKind, string> = { line: 'line icon', '3d': '3D icon', sticker: 'sticker' }
const designed = (s: Slide) => !!s.content && !s.manual && !s.fromFile && s.content.layout !== 'morph' && s.content.layout !== 'morph-template'
/** what the set_icons op carries for one icon: only which icon (the compiler rebuilds it from the catalogue) */
const slim = (x: ContentIcon | null) => (x ? { kind: x.kind, name: x.name, ...(x.look ? { look: x.look } : {}), ...(x.color ? { color: x.color } : {}) } : null)
const iconsOn = (s: Slide) => s.elements.filter((e): e is Icon => e.type === 'icon' && !e.hidden && !!e.kind)

/** the kind asked for: the model's, else the person's words, else the kind already on the slide, else line icons */
function kindOf(ctx: RunCtx, v: V, slide?: Slide): IconKind {
  if (v.kind) return v.kind
  const t = ctx.instruction.toLowerCase()
  if (/\b(sticker|stickers|emoji|emojis)\b/.test(t)) return 'sticker'
  if (/\b3\s?-?d\b|three[- ]d/.test(t)) return '3d'
  return (slide && iconsOn(slide)[0]?.kind) ?? (slide?.content?.icons?.items.find(Boolean)?.kind) ?? 'line'
}

/** one icon for these words: the kind asked for, else (said) a line icon; null = nothing fits */
function choose(words: string, kind: IconKind, avoid: Set<string>, look: Look3d | undefined): { fields: ContentIcon; note?: string } | null {
  const r = pickIcon(words, kind, { avoid })
  if (r) { avoid.add(r.id); return { fields: iconFields(kind, r.id, { base: BASE(), ...(look ? { look } : {}) }) as ContentIcon } }
  if (kind !== 'line') {
    const l = pickIcon(words, 'line', { avoid })
    if (l) { avoid.add(l.id); return { fields: iconFields('line', l.id, { base: BASE() }) as ContentIcon, note: `There is no ${KIND_WORD[kind]} for "${words}", so I used a line icon (${iconTitle('line', l.id)}).` } }
  }
  return null
}

/** the points of a hand-made slide: the slide's own content when it has some, else its card headings, else the lines of its biggest list */
function pointsOf(s: Slide): string[] {
  if (s.content) { const a = itemAnchors(s.content); if (a.length) return a }
  const texts = s.elements.filter((e): e is TextElement => e.type === 'text' && !e.hidden)
  const txt = (p: TextElement['paragraphs'][number]) => p.runs.map((r) => r.text).join('').trim()
  const heads = texts.filter((t) => t.role === 'heading').map((t) => txt(t.paragraphs[0]!)).filter(Boolean)
  if (heads.length >= 2) return heads
  const list = texts.filter((t) => t.role === 'body' && t.paragraphs.length >= 2).sort((a, b) => b.paragraphs.length - a.paragraphs.length)[0]
  return list ? list.paragraphs.map(txt).filter(Boolean) : []
}

/** a hand-made slide's elements with icons placed, turned into object changes (new icons, words moved over, numbers taken off), each checked like any object change */
function asChanges(ctx: RunCtx, s: Slide, after: SlideElement[]): ElementChange[] {
  const out: ElementChange[] = []
  const was = new Map(s.elements.map((e) => [e.id, e]))
  for (const e of after) {
    const old = was.get(e.id)
    if (!old && e.type === 'icon') out.push({ slideId: s.id, elementId: e.id, addIcon: { kind: e.kind!, name: e.name, ...(e.draw ? { draw: e.draw } : {}), ...(e.look ? { look: e.look } : {}), ...(e.src ? { src: e.src } : {}), alt: e.alt ?? e.name, color: e.color, x: e.x, y: e.y, width: e.width, height: e.height }, verb: 'Added {}', desc: `a ${e.alt ?? e.name} ${e.kind === 'sticker' ? 'sticker' : 'icon'}` })
    else if (old && old.type === 'text' && e.type === 'text') {
      const patch: NonNullable<ElementChange['patch']> = {}
      for (const k of ['x', 'y', 'width', 'height', 'fontSize'] as const) if (old[k] !== e[k]) patch[k] = e[k]
      if (old.align !== e.align) patch.align = e.align
      if (JSON.stringify(old.paragraphs) !== JSON.stringify(e.paragraphs)) patch.paragraphs = e.paragraphs
      if (Object.keys(patch).length) out.push({ slideId: s.id, elementId: e.id, patch, verb: 'Made room for the icons beside {}', desc: 'the words' })
    }
  }
  const kept = new Set(after.map((e) => e.id))
  for (const e of s.elements) if (!kept.has(e.id)) out.push({ slideId: s.id, elementId: e.id, remove: true, verb: 'Took {} off (the icons stand for them now)', desc: 'the number' })
  void ctx
  return out
}

export const icons: Capability<V> = {
  family: 'icons', values: VALUES.icons, scope: 'slides', cost: 'action',
  async run(ctx, ids, v): Promise<Step> {
    const doc = ctx.virtual
    const { width: W, height: H } = CANVAS[doc.aspectRatio]
    const slides = ids.map((id) => doc.slides.find((s) => s.id === id)).filter((s): s is Slide => !!s)
    const ops: Step['ops'] = [], changes: ElementChange[] = [], notes: string[] = [], refused: string[] = [], already: string[] = []
    const n = (s: Slide) => numberOf(ctx.state, s.id)
    const colour = (c: string | undefined): string | null => { if (!c) return null; const r = colourWord(ctx, c, 'token'); if (r.ok) return r.value; refused.push(r.why); return null }
    const selected = (s: Slide) => iconsOn(s).filter((e) => ctx.selection.elementIds.includes(e.id))

    for (const s of slides) {
      if (s.locked) { refused.push(`Slide ${n(s)} is locked, so I left it as it is. Unlock it first.`); continue }
      const kind = kindOf(ctx, v, s)
      const look = v.look ?? (kind === '3d' ? 'color' : undefined)

      if (v.action === 'add') {
        const words = v.subject?.trim() || ''
        if (!words) { refused.push('Which icon should I add? Tell me what it should show, for example "a rocket icon" or "a light bulb".'); continue }
        const pick = choose(words, kind, new Set(), look)
        if (!pick) { refused.push(`I have no icon for "${words}". Try other words (for example growth, team, security, idea), or pick one yourself in Insert → Icons.`); continue }
        if (pick.note) notes.push(pick.note)
        const scale = v.size === 'small' ? 0.05 : v.size === 'large' ? 0.11 : 0.075
        const sz = Math.round(W * scale * (pick.fields.kind === 'line' ? 1 : 1.25))
        const m = Math.round(W * 0.04)
        const at = v.at
        const box = at ? {
          x: at.endsWith('left') || at === 'left' ? m : at.endsWith('right') || at === 'right' ? W - m - sz : (W - sz) / 2,
          y: at.startsWith('top') || at === 'top' ? m : at.startsWith('bottom') || at === 'bottom' ? H - m - sz : (H - sz) / 2,
        } : bestSpot(doc, s, sz, sz)
        const c = colour(v.color)
        changes.push({ slideId: s.id, elementId: ctx.newId(), addIcon: { ...pick.fields, alt: pick.fields.alt ?? pick.fields.name, color: c ?? 'primary', x: Math.round(box.x), y: Math.round(box.y), width: sz, height: sz }, verb: 'Added {}', desc: `a ${pick.fields.alt ?? pick.fields.name} ${pick.fields.kind === 'sticker' ? 'sticker' : 'icon'}` })
        continue
      }

      if (v.action === 'each') {
        const points = pointsOf(s)
        const whole = s.content && itemAnchors(s.content).length === points.length ? itemWords(s.content) : points
        if (points.length < 2) { refused.push(`Slide ${n(s)} has no list of points to put icons on. I can add one icon at a place instead ("add a rocket icon top right").`); continue }
        const avoid = new Set<string>()
        const c = colour(v.color)
        const items = points.map((p, i) => {
          const meaning = v.subjects?.length === points.length ? `${v.subjects[i]} ${p}` : p
          // the point's name first, then the point in full (its name and what the slide says about it), and a tick only when neither says anything an icon shows
          const full = whole[i] && whole[i] !== p ? whole[i]! : null
          const got = choose(meaning, kind, avoid, look) ?? (full ? choose(full, kind, avoid, look) : null) ?? choose('check', kind, avoid, look)
          if (got?.note) notes.push(got.note)
          return got ? { ...got.fields, ...(c && got.fields.kind === 'line' ? { color: c } : {}) } : null
        })
        if (designed(s)) {
          const content = { ...s.content!, icons: { items } } as SlideContent
          // drawn here first, the way the editor will draw it: a slide where one point has no room keeps its design, and the person is told why
          const prior = doc.slides.slice(0, doc.slides.indexOf(s)).filter((x) => x.layoutId === 'title-body').length
          const drawn = composeSlide(content, slideTheme(doc.theme, s), doc.aspectRatio, ctx.newId, s.layoutId === 'title-body' ? { variant: prior } : {})
          if (drawn.elements.filter((e) => e.type === 'icon').length < items.filter(Boolean).length) { refused.push(`Slide ${n(s)}: this design has no room for an icon on every point, so I left it as it is. A layout with cards or a list (Layout…) has room.`); continue }
          ops.push({ op: 'set_icons', slideId: s.id, icons: { items: items.map(slim) } })
          // the design puts each icon where its point's number was ("01" in a step): said, so the numbers going is never a surprise, with the way back
          const numbers = (els: Slide['elements']) => els.filter((e) => e.type === 'text' && !e.hidden && /^\s*(?:step\s+)?0?\d{1,2}\.?\s*$/i.test(e.paragraphs.map((p) => p.runs.map((r) => r.text).join('')).join(' '))).length
          if (numbers(drawn.elements) < numbers(s.elements)) notes.push(`Slide ${n(s)}: each icon sits where its point's number was. Say "take the icons off slide ${n(s)}" to bring the numbers back.`)
        } else {
          const r = placeItemIcons(s.elements, points, items, { theme: slideTheme(doc.theme, s), aspect: doc.aspectRatio, idGen: ctx.newId })
          if (!r.placed.length) { refused.push(`Slide ${n(s)}: ${r.missed.some((x) => x.why === 'not-found') ? 'I could not find its points as separate lines or cards' : 'there is no room beside its points'}, so I left it as it is. I can add one icon at a place instead.`); continue }
          changes.push(...asChanges(ctx, s, r.elements))
        }
        continue
      }

      // change / style / remove: the icons there (the selected ones, else all of the slide's)
      const free = selected(s).length ? selected(s) : iconsOn(s)
      const fromContent = designed(s) && (s.content!.icons?.items.some(Boolean) ?? false)
      if (!free.length && !fromContent) { refused.push(`Slide ${n(s)} has no icons to ${v.action === 'remove' ? 'take off' : 'change'}.`); continue }

      if (v.action === 'remove') {
        if (fromContent && !selected(s).length) { ops.push({ op: 'set_icons', slideId: s.id, icons: null }); continue }
        for (const e of free) changes.push({ slideId: s.id, elementId: e.id, remove: true, verb: 'Took {} off', desc: `the ${e.alt ?? e.name} ${e.kind === 'sticker' ? 'sticker' : 'icon'}` })
        continue
      }

      if (v.action === 'change') {
        const targets = selected(s).length ? selected(s) : free.length === 1 ? free : []
        if (!targets.length) { refused.push(`Slide ${n(s)} has ${free.length} icons. Select the one to change (click it), then ask again.`); continue }
        const words = v.subject?.trim() || ''
        if (!words) { refused.push('What should the new icon show? For example "change it to a light bulb".'); continue }
        for (const e of targets) {
          const k = v.kind ?? e.kind!
          const pick = choose(words, k, new Set(), v.look ?? e.look)
          if (!pick) { refused.push(`I have no icon for "${words}". Try other words, or pick one in Insert → Icons.`); continue }
          if (pick.note) notes.push(pick.note)
          if (fromContent && !s.manual) {
            // an icon of the slide's points: changed in the content (its point keeps it through redraws)
            const order = iconsOn(s).indexOf(e), live = s.content!.icons!.items.map((x, i) => (x ? i : -1)).filter((i) => i >= 0)
            const at = live[order]
            if (at === undefined) continue
            const items = s.content!.icons!.items.map((x, i) => (i === at ? pick.fields : x))
            ops.push({ op: 'set_icons', slideId: s.id, icons: { items: items.map(slim) } })
          } else changes.push({ slideId: s.id, elementId: e.id, icon: { ...pick.fields }, verb: 'Changed {}', desc: `the ${e.alt ?? e.name} icon to ${pick.fields.alt ?? pick.fields.name}` })
        }
        continue
      }

      // style: the kind, the 3D look, a line icon's colour
      const c = colour(v.color)
      const want = v.kind
      const restyle = (ic: { kind: IconKind; name: string; look?: Look3d | undefined; color?: string | undefined }): { fields: Record<string, unknown>; same: boolean } | null => {
        let fields: Record<string, unknown> = {}
        if (want && want !== ic.kind) {
          const r = sameSubject(ic.kind, ic.name, want)
          if (!r) { notes.push(`There is no ${KIND_WORD[want]} for ${iconTitle(ic.kind, ic.name)}, so that one stays as it is.`); return null }
          fields = { ...iconFields(want, r.id, { base: BASE(), ...(v.look ? { look: v.look } : {}) }) }
        } else if (v.look && ic.kind === '3d' && ic.look !== v.look) fields = { ...iconFields('3d', ic.name, { base: BASE(), look: v.look }) }
        if (c && (want ?? ic.kind) === 'line') fields['color'] = c
        return { fields, same: !Object.keys(fields).length }
      }
      if (fromContent && !selected(s).length) {
        let changed = false
        const items = s.content!.icons!.items.map((x) => { if (!x) return x; const r = restyle(x); if (!r || r.same) return x; changed = true; return { ...x, ...r.fields } as ContentIcon })
        if (changed) ops.push({ op: 'set_icons', slideId: s.id, icons: { items: items.map(slim) } })
        else already.push(`The icons on slide ${n(s)} already look like that.`)
        continue
      }
      for (const e of free) {
        const r = restyle({ kind: e.kind!, name: e.name, look: e.look, color: e.color })
        if (!r) continue
        if (r.same) { already.push(`The ${e.alt ?? e.name} icon already looks like that.`); continue }
        changes.push({ slideId: s.id, elementId: e.id, icon: r.fields as NonNullable<ElementChange['icon']>, verb: 'Restyled {}', desc: `the ${e.alt ?? e.name} icon` })
      }
    }
    if (!ops.length && !changes.length) return { ops: [], notes, refused, already }
    // what was done with objects, one line per slide (the content changes are said by their own checks: "Put an icon on each point of slide N")
    const applied: string[] = []
    for (const id of [...new Set(changes.map((c) => c.slideId))]) {
      const here = changes.filter((c) => c.slideId === id), no = numberOf(ctx.state, id)
      const added = here.filter((c) => c.addIcon), restyled = here.filter((c) => c.icon), gone = here.filter((c) => c.remove && c.desc !== 'the number')
      if (added.length === 1 && !restyled.length) applied.push(`Added ${added[0]!.desc} on slide ${no}`)
      else if (added.length) applied.push(`Put ${added.length} ${added.every((c) => c.addIcon!.kind === 'sticker') ? 'stickers' : 'icons'} on slide ${no}`)
      if (restyled.length) applied.push(`Changed ${restyled.length === 1 ? restyled[0]!.desc : `${restyled.length} icons`} on slide ${no}`)
      if (gone.length) applied.push(`Took ${gone.length === 1 ? gone[0]!.desc : `${gone.length} icons`} off slide ${no}`)
    }
    return { ops, applied, slideOps: { elementChanges: changes }, notes, refused, already }
  },
}
