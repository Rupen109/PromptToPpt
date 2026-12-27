import type { z } from 'zod'
import { stackUnder, alreadyAsked, alreadyState, effectAlready, groupAlready, layerAlready, planDistribute, planGroup, newOverlaps, describeElement, planChartFromTable, planCopy, planElementChange, planLayer, planShapeAdd, planTextBox, planShapeRow, planNewChart, planCrop, planCopyLook, type ElementOp, planSourceLine, SIDES, type Beside } from '@prompttoppt/theme'
import { planEffect } from '../effects-plan.ts'
import { figuresInTextNotIn, figuresOf } from '../../generation/policy.ts'
import { cardUnder, emptyCard } from '@prompttoppt/theme'
import type { ElementChange, PaintedEffect, SlideElement, TextElement } from '@prompttoppt/validation'
import { numberOf, type DeckState } from '../state.ts'
import { COLOUR_NAMES, needsObjects, resolveElements } from '../resolve.ts'
import { z as zod } from 'zod'
import { VALUES } from '../understand.ts'
import { inOwnWords } from '../memory/notes.ts'
import type { Capability, RunCtx, Step } from './types.ts'
import { lockedSlides } from './preflight.ts'
import { rewriteInPlace } from './in-place.ts'
import { colourWord } from './colour-words.ts'
import { familyOf } from './unwanted-colour.ts'

/** Two operations on the same object as ONE change: the later values win (they were planned from the earlier result), and the wording keeps both. */
function mergeChange(a: ElementChange, c: ElementChange): ElementChange {
  const patch = { ...(a.patch ?? {}), ...(c.patch ?? {}) }
  const icon = a.icon || c.icon ? { ...(a.icon ?? {}), ...(c.icon ?? {}) } : undefined // (an icon's colour asked with another change of the same icon)
  return { ...a, ...(Object.keys(patch).length ? { patch } : {}), ...(icon ? { icon } : {}), ...(c.bold !== undefined ? { bold: c.bold } : {}), ...(c.italic !== undefined ? { italic: c.italic } : {}), ...(c.underline !== undefined ? { underline: c.underline } : {}), ...(c.remove ? { remove: true as const } : {}), ...(c.layer ? { layer: c.layer } : {}), alsoVerbs: [...(a.alsoVerbs ?? []), c.verb] }
}

/**
 * Objects on a slide: bigger, smaller, moved, aligned, a text size, bold, a colour, deleted. The operations are a closed set; the NUMBERS are worked out here by one shared pure function
 * (packages/theme/src/assist/element-ops.ts) and the editor applies them with its own commands, so no model ever writes a coordinate. Whatever cannot be done is said, per object, with the reason.
 */
/** at most this many pictures are cropped in one request (each may need a vision step) */
const MAX_CROPS = 6

/** a decoration the layout locked itself (so a click on the slide never grabs it): when the person NAMES the decorations, that lock is not theirs and does not stop a delete, hide or show */
const DESIGN_LOCK_OPS = new Set(['delete', 'hide', 'show'])
const designLockOpen = (v: { elements: { by: string }[]; ops: { op: string }[] }) => v.elements.some((r) => r.by === 'decorative') && v.ops.every((o) => DESIGN_LOCK_OPS.has(o.op))
/** "make all the pictures look like THIS one": the selection names the object copied FROM, so it does not narrow the objects changed ("the pictures" stays all of them) */
const targetState = (state0: DeckState, v: { ops: { op: string; from?: unknown }[] }, virtual?: DeckState['doc']): DeckState => { const state = virtual ? { ...state0, doc: virtual } : state0; return (v.ops.some((o) => o.op === 'copy_look' && (o.from as { by?: string } | undefined)?.by === 'selected') && v.ops.every((o) => o.op === 'copy_look') ? { ...state, selection: { ...state.selection, elementIds: [] } } : state) }
/**
 * "make the founders' photos round": the person named PICTURES, so a plan that reaches for every SHAPE on the slide is held to pictures. As shapes it turned an accent line and two name cards into
 * circles on a slide with no photo at all (round 7, 2026-12-25). Only when the words name pictures and no shape-like thing (a box, a circle, a card, an icon…).
 */
const PICTURE_WORDS = /\b(?:photos?|pictures?|images?|pics?|headshots?|portraits?|photographs?)\b/i
const SHAPE_WORDS = /\b(?:shapes?|box(?:es)?|circles?|cards?|badges?|initials|avatars?|icons?|logos?|rectangles?|squares?|lines?|bars?|backgrounds?)\b/i
export function picturesAsSaid<R extends { by: string }>(refs: R[], instruction: string): R[] {
  if (!PICTURE_WORDS.test(instruction) || SHAPE_WORDS.test(instruction.replace(/\bround(?:ed)?\b/gi, ''))) return refs
  return refs.map((r) => (r.by === 'type' && (r as { type?: string }).type === 'shape' ? { ...r, type: 'image' } : r))
}
/**
 * "make the step headings centred": the person named a KIND in the plural; a plan that lists some of them by words the person never typed (three of four headings, round 7, 2026-12-25) is
 * held to the whole kind. A list the person typed ("make Open and Sell bold") stays as it is.
 */
const KIND_PLURALS: [RegExp, string][] = [[/\bheadings\b/i, 'heading'], [/\bsubtitles\b/i, 'subtitle'], [/\bcaptions\b/i, 'caption'], [/\b(?:numbers|figures|metrics|stats)\b/i, 'metric'], [/\bquotes\b/i, 'quote']]
export function kindAsSaid<R extends { by: string }>(refs: R[], instruction: string): R[] {
  const texts = refs.map((r) => (r.by === 'text' ? String((r as { text?: unknown }).text ?? '') : null))
  if (refs.length < 2 || texts.some((t) => t === null || !t.trim())) return refs
  const said = instruction.toLowerCase()
  if (texts.some((t) => said.includes(t!.toLowerCase()))) return refs
  const role = KIND_PLURALS.find(([re]) => re.test(instruction))?.[1]
  return role ? [{ by: 'role', role } as unknown as R] : refs
}
/** references that name a SET of objects ("all the objects", "all the text"): members with nothing to change are not part of the request */
const SET_NAMES = new Set(['all_objects', 'all_text', 'decorative', 'hidden'])
/** the values an operation types into data: each must be the person's own */
/** the person asked for a LINE (a series drawn as a line), not a trend line or a line chart */
export const lineSaid = (t: string): boolean => /\blines?\b/i.test(t.replace(/\btrend\s*-?\s*lines?\b/gi, '').replace(/\blines?\s+(?:chart|graph)s?\b/gi, ''))
const typedValues = (op: ElementOp): string => op.op === 'table_cell' ? op.text : op.op === 'chart_value' ? String(op.value) : op.op === 'chart_add' ? op.values.join(' ') : op.op === 'table_rows' && op.action === 'add' ? (op.cells ?? []).map((x) => (typeof x === 'string' ? x : x.text)).join(' ') : ''
/** the operations that take rows or columns out of a table or put them in */
const REBUILDS = new Set(['table_rows', 'table_columns'])
/** why a request that takes rows (or columns) OUT and puts others IN cannot be done in full; null when it can, or when it is not such a rebuild */
function brokenRebuild(doc: DeckState['doc'], slide: DeckState['doc']['slides'][number], el: SlideElement, ops: ElementOp[], madeUp: (typed: string) => string[]): string | null {
  const steps = ops.filter((o) => REBUILDS.has(o.op)) as Extract<ElementOp, { op: 'table_rows' | 'table_columns' }>[]
  if (!steps.some((o) => o.action === 'remove') || !steps.some((o) => o.action === 'add')) return null
  let now = el
  for (const op of steps) {
    const bad = madeUp(typedValues(op))
    if (bad.length) return `the figure ${bad.join(', ')} is not in your message, your deck or your sources`
    const planned = planElementChange(doc, slide, now, op, false)
    if (!planned.ok) return planned.why
    now = { ...now, ...(planned.change.patch ?? {}) } as SlideElement
  }
  return null
}
/** an outline, a shadow or rounded corners belong to the box a text stands on, not to its words ("make our side stand out" = a border on that side's card: refused as "a heading is not a shape", 2026-12-24) */
const ofTheBox = (x: { op: string }) => { const o = x as Extract<ElementOp, { op: 'shape_style' }>; return o.op === 'shape_style' && o.fill === undefined && o.gradient === undefined && o.opacity === undefined && (o.stroke !== undefined || o.strokeWidth !== undefined || o.shadow !== undefined || o.radius !== undefined || o.dash !== undefined) }
type Item = { slideId: string; element: SlideElement }
/** the kind of object an operation is only for: "put the pro plan first in the table" found the title "Our plans" by its words too, and the title was then reported as a part not done (2026-12-24) */
const kindFor = (op: string) => (op.startsWith('table_') || op === 'chart_from_table' ? 'table' : op.startsWith('chart_') ? 'chart' : null)
const ofTheirKind = (items: Item[], ops: { op: string }[]): Item[] => {
  const kinds = new Set(ops.map((o) => kindFor(o.op))), kind = kinds.size === 1 ? [...kinds][0] : null
  return kind && items.some((i) => i.element.type === kind) ? items.filter((i) => i.element.type === kind) : items
}
/** each object with the operations that are really its own: a text's box operations go to the card under it (once, however many of its texts were named), and a text deleted takes the card only it stood on */
function eachWithItsOps<O extends { op: string }>(doc: DeckState['doc'], items: Item[], ops: O[]): (Item & { ops: O[] })[] {
  if (!ops.some((o) => o.op !== 'group' && o.op !== 'ungroup')) return []
  const out: (Item & { ops: O[] })[] = [], cards = new Set(items.map((i) => i.element.id)), boxed = ops.filter(ofTheBox)
  for (const it of items) {
    const slide = doc.slides.find((s) => s.id === it.slideId), card = boxed.length && slide && it.element.type === 'text' ? cardUnder(doc, slide, it.element) : null
    if (!card) { out.push({ ...it, ops }); continue }
    const own = ops.filter((o) => !ofTheBox(o))
    if (own.length) out.push({ ...it, ops: own })
    if (!cards.has(card.id)) { cards.add(card.id); out.push({ slideId: it.slideId, element: card, ops: boxed }) }
  }
  if (ops.length === 1 && ops[0]!.op === 'delete') for (const slide of doc.slides) for (const e of emptyCard(doc, slide, items.filter((i) => i.slideId === slide.id).map((i) => i.element))) if (!cards.has(e.id)) { cards.add(e.id); out.push({ slideId: slide.id, element: e, ops }) }
  return out
}
const isDesignLocked = (e: { decorative?: boolean | undefined; locked: boolean }) => !!e.decorative && e.locked

/** a word taken out of a line, with the space it leaves closed up; a line that began with it keeps its capital letter */
function withoutWord<R extends { text: string }>(runs: R[], re: RegExp): { runs: R[]; hits: number } {
  let hits = 0
  const began = runs.map((r) => r.text).join('').trimStart()
  const cut = runs.map((r) => { const n = r.text.match(re)?.length ?? 0; hits += n; return n ? { ...r, text: r.text.replace(re, '').replace(/ {2,}/g, ' ').replace(/ +([,.;:!?])/g, '$1') } : r })
  const at = cut.findIndex((r) => r.text.trim())
  if (at >= 0 && new RegExp(re.source, 'iu').exec(began)?.index === 0) {
    const first = cut[at]!, capital = /^\p{Lu}/u.test(began)
    const t = first.text.replace(/^[\s,;:·-]+/, '')
    cut[at] = { ...first, text: capital ? t.charAt(0).toUpperCase() + t.slice(1) : t }
  }
  return { runs: cut, hits }
}

export const element: Capability<z.infer<typeof VALUES.element>> = {
  family: 'element', values: VALUES.element, scope: 'slides', cost: 'action',
  // PREFLIGHT: the objects the request is about that sit on a locked slide or are locked themselves (a new shape: the locked slides); worked out before anything runs
  preflight(ctx, ids, v) {
    if (!needsObjects(v.ops)) return lockedSlides(ctx, ids)
    const r = resolveElements(targetState(ctx.state, v, ctx.virtual), ids, v.elements, v.ops.map((o) => o.op))
    if (!r.ok) return { blocked: [], doable: 0, unit: 'objects' } // a question or a refusal: said by the run itself
    const slideLocked = (id: string) => !!ctx.virtual.slides.find((s) => s.id === id)?.locked
    const forLocks = v.ops.every((o) => o.op === 'unlock' || o.op === 'lock' || o.op === 'select')
    const open = designLockOpen(v)
    const blocked = r.items.filter((i) => slideLocked(i.slideId) || (i.element.locked && !forLocks && !(open && isDesignLocked(i.element)))).map((i) => ({ slideId: i.slideId, elementId: i.element.id, why: slideLocked(i.slideId) ? 'it is locked' : 'the object is locked' }))
    return { blocked, doable: r.items.length - blocked.length, unit: 'objects' }
  },
  async run(ctx, ids, v): Promise<Step> {
    // a NEW shape is not an operation on an object: it is planned per slide (or around the objects named, behind them); everything else works on the objects named
    const adds = v.ops.filter((o): o is Extract<ElementOp, { op: 'add_shape' }> => o.op === 'add_shape')
    const newTexts = v.ops.filter((o): o is Extract<ElementOp, { op: 'add_text' }> => o.op === 'add_text')
    const copies = v.ops.filter((o): o is Extract<ElementOp, { op: 'copy_object' }> => o.op === 'copy_object')
    const newCharts = v.ops.filter((o): o is Extract<ElementOp, { op: 'add_chart' }> => o.op === 'add_chart')
    // the WORDS of the objects named: one writing call, before the planning loop (everything else here is worked out by code)
    const rewrites = v.ops.filter((o): o is { op: 'rewrite_text'; request: string; text?: string | null } => o.op === 'rewrite_text') // (its own op: it never reaches the geometry planner)
    const replaces = v.ops.filter((o): o is { op: 'replace_words'; find: string; with: string } => o.op === 'replace_words') // (done by code, below: never the geometry planner, never a model)
    // (the play order and "remove the Nth animation" are about the SLIDE's list of animations: done below, never planned on each object named)
    let rest = v.ops.filter((o) => o.op !== 'add_shape' && o.op !== 'add_text' && o.op !== 'source_line' && o.op !== 'copy_object' && o.op !== 'add_chart' && o.op !== 'rewrite_text' && o.op !== 'replace_words' && o.op !== 'animate_sequence' && o.op !== 'animate_remove_at')
    // everything a typed value (a cell, a figure) may be traced to: the person's own words, the deck as it is, the sources and pages
    const deckText = JSON.stringify(ctx.state.doc.slides.map((s) => s.elements.map((e) => (e.type === 'text' ? e.paragraphs.map((p) => p.runs.map((x) => x.text).join('')) : e.type === 'table' ? [e.header, e.rows] : e.type === 'chart' ? [e.labels, e.series] : ''))))
    const corpus = [ctx.instruction, ...ctx.material.map((m) => m.text), deckText].join('\n')
    const needObjects = needsObjects(v.ops)
    const r = needObjects ? resolveElements(targetState(ctx.state, v, ctx.virtual), ids, kindAsSaid(picturesAsSaid(v.elements, ctx.instruction), ctx.instruction), v.ops.map((o) => o.op), { wholeObjects: !v.ops.some((o) => o.op === 'replace_words' || o.op === 'rewrite_text' || ('words' in o && !!o.words)) }) : { ok: true as const, items: [] as { slideId: string; element: import('@prompttoppt/validation').SlideElement }[], notes: [] as string[] }
    if (!r.ok) return { ops: [], refused: ['refuse' in r ? [r.refuse] : [r.ask.text]].flat() }
    const notes = [...r.notes], refused: string[] = [], already: string[] = []
    // "already so" is said ONCE per kind of object and state, with all its slides ("The title on slides 1 to 10 already is like that"), never one line per slide
    // an object that is one of many of its kind ("a heading", "a number") is named by its words, so "the headings "Open", "Sell" and "Snap" on slide 4" is said, never "a heading on slide 4" for three of them
    const same = new Map<string, { ns: number[]; names: string[] }>()
    const alreadyAt = (desc: string, state: string, n: number, el?: import('@prompttoppt/validation').SlideElement) => {
      const words = el?.type === 'text' && /^(a |the text box$)/.test(desc) ? el.paragraphs.map((p) => p.runs.map((x) => x.text).join('')).join(' ').replace(/\s+/g, ' ').trim() : ''
      const kind = words ? desc.replace(/^(a|the) /, '') : desc
      const k = `${kind}|${state}`, g = same.get(k) ?? { ns: [], names: [] }
      g.ns.push(n); if (words) g.names.push(`"${words.length > 40 ? `${words.slice(0, 39)}…` : words}"`)
      same.set(k, g)
    }
    // "make them all the same size": the size is chosen HERE from what the matched text already has (the most common one, the larger on a tie), never by the model
    rest = rest.map((o) => {
      if (o.op !== 'font_size' || !o.same) return o
      const sizes = r.items.flatMap((i) => (i.element.type === 'text' ? [Math.round(i.element.fontSize)] : []))
      if (sizes.length < 2) { already.push('There is only one piece of text there, so there is nothing to match.'); return { op: 'font_size' as const } }
      const count = new Map<number, number>()
      for (const z of sizes) count.set(z, (count.get(z) ?? 0) + 1)
      const best = [...count.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]![0]
      if (count.size > 1) notes.push(`I used ${best} pt for all ${sizes.length}: the size most of them already had.`)
      return { op: 'font_size' as const, size: best }
    })
    // colours named by word ("our brand colour", "the accent colour"): turned into the deck's token or the saved brand's colour by code, or refused with the reason
    const colourRefused: string[] = []
    // "our brand colour" is the SAVED brand's colour, even when the model wrote the deck's own word for it (owner QA 2026-12-13, BR07: the title got the deck's primary)
    const saidBrand = /\bbrand(?:'s)?\s+(?:main\s+|primary\s+|second(?:ary)?\s+)?colou?rs?\b/i.test(ctx.instruction)
    const saidSecond = /\bsecond(?:ary)?\s+brand\b|\bbrand(?:'s)?\s+second/i.test(ctx.instruction)
    const word = (c0: string | undefined, as: 'token' | 'hex' = 'token'): string | undefined => {
      if (c0 === undefined) return undefined
      const c = saidBrand && ['primary', 'accent', 'secondary'].includes(c0) ? (saidSecond ? 'brand_accent' : 'brand_primary') : c0
      const r = colourWord(ctx, c, as)
      if (!r.ok) { colourRefused.push(`I did not change the colour: ${r.why}.`); return undefined }
      return r.value
    }
    // a colour the person NAMED ("make this icon orange") is that colour, even when the model wrote a deck word for it (IC08, 2026-12-16: "accent"): the deck colour's own
    // shade when it is that colour, else the named one. Only with exactly one plain colour named and no deck or brand word in the message.
    const named = [...new Set((ctx.instruction.toLowerCase().match(/[a-z]+/g) ?? []).filter((w) => w in COLOUR_NAMES))]
    const plainColour = named.length === 1 && !/\b(accent|primary|secondary|theme|deck|brand|same colou?r)\b/i.test(ctx.instruction) ? COLOUR_NAMES[named[0]!]! : null
    const asNamed = (c: string | undefined): string | undefined => {
      if (!plainColour || c === undefined || !['primary', 'secondary', 'accent', 'text', 'surface'].includes(c)) return c
      const r = colourWord(ctx, c, 'hex')
      return r.ok && familyOf(r.value) !== null && familyOf(r.value) === familyOf(plainColour) ? r.value : plainColour
    }
    if (plainColour) rest = rest.map((o) => (o.op === 'text_style' && o.color !== undefined ? { ...o, color: asNamed(o.color) } : o.op === 'shape_style' ? { ...o, ...(o.fill !== undefined ? { fill: asNamed(o.fill as string) } : {}), ...(o.stroke !== undefined ? { stroke: asNamed(o.stroke as string) } : {}) } : o) as typeof o)
    rest = rest.flatMap((o) => {
      if (o.op === 'text_style' && o.color !== undefined) { const c = word(o.color); if (c === undefined && Object.keys(o).length === 2) return []; return [{ ...o, color: c }] }
      if (o.op === 'chart_style' && (o.seriesColor || o.highlightColor)) {
        // a colour WORD ("purple") is the shared named colour; a brand word is the brand's; anything else is checked by the planner
        const colourOf = (raw: string) => { const k = raw.trim().toLowerCase(); return COLOUR_NAMES[k] ?? (/^brand_/.test(k) ? word(k, 'hex') : raw) }
        const s = o.seriesColor ? colourOf(o.seriesColor.color) : undefined, h = o.highlightColor ? colourOf(o.highlightColor) : undefined
        if ((o.seriesColor && s === undefined) || (o.highlightColor && h === undefined)) return []
        return [{ ...o, ...(o.seriesColor ? { seriesColor: { ...o.seriesColor, color: s! } } : {}), ...(o.highlightColor ? { highlightColor: h! } : {}) }]
      }
      if (o.op === 'shape_style' && (o.fill !== undefined || o.stroke !== undefined)) { const f = o.fill !== undefined && /^brand_/.test(o.fill) ? word(o.fill, 'hex') : o.fill, k = o.stroke !== undefined && /^brand_/.test(o.stroke) ? word(o.stroke, 'hex') : o.stroke; return [{ ...o, fill: f, stroke: k }] }
      return [o]
    })
    for (const a of adds) if (a.fill && /^brand_/.test(a.fill)) a.fill = word(a.fill, 'hex')
    refused.push(...new Set(colourRefused))
    const elementChanges: NonNullable<Step['slideOps']>['elementChanges'] = []
    let crops = 0, sourceOnly = 0, quietSkips = 0
    let written = 0
    // THE WORDS OF THE OBJECTS NAMED (a selected text box): one call for all of them together (capabilities/in-place.ts); each result keeps the box's own styling and
    // every figure it had, or that box is left exactly as it was and said. The person's TYPED words ("change the title to \"Q3 results\"") are written by code, exactly.
    if (rewrites.length) {
      const given = rewrites.map((x) => x.text?.trim()).filter((t): t is string => !!t)
      const texts = r.items.filter((i) => i.element.type === 'text')
      // the person's exact words go into ONE box (or the boxes they selected), never into many: one wording in every box wiped a whole deck (HN45, 2026-12-16)
      const oneBox = texts.length <= 1 || (ctx.selection?.elementIds?.length ?? 0) >= texts.length
      const exact = given.length && oneBox ? given[given.length - 1]!.split(/\r?\n/).map((l) => l.trim()).filter(Boolean) : null
      if (!exact && texts.length) ctx.progress?.(texts.length === 1 ? 'Rewriting the text you selected' : `Rewriting ${texts.length} pieces of text`)
      const done = await rewriteInPlace(ctx, r.items, rewrites.map((x) => x.request).join('; '), { exact })
      elementChanges.push(...done.elementChanges); refused.push(...done.refused); already.push(...done.already); written += done.written
    }
    // FIND AND REPLACE, by code: whole words, the case kept ("Team" → "Crew"), each run's own formatting kept; nowhere found = said, nothing changed (HN45, 2026-12-16)
    for (const rp of replaces) {
      const esc = rp.find.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      if (!esc) continue
      const re = new RegExp(`(?<![\\p{L}\\p{N}])${esc}(?![\\p{L}\\p{N}])`, 'giu')
      // (a name typed in small letters is still a name: "Rosa Delgado" becomes "Rosa Delgado-Ruiz", never "Rosa delgado-ruiz")
      const names = (m: string) => /\s/.test(m) && m.split(/\s+/).every((w) => /^\p{Lu}/u.test(w)) && rp.with === rp.with.toLowerCase()
      const cased = (m: string) => (names(m) ? rp.with.replace(/(?<![\p{L}\p{N}'’])\p{Ll}/gu, (x) => x.toUpperCase()) : m === m.toUpperCase() && m !== m.toLowerCase() ? rp.with.toUpperCase() : m[0] && m[0] === m[0].toUpperCase() && m[0] !== m[0].toLowerCase() ? rp.with.charAt(0).toUpperCase() + rp.with.slice(1) : rp.with)
      let found = 0
      for (const it of r.items) {
        const el = it.element
        if (el.type !== 'text') continue
        let hits = 0
        const paragraphs = rp.with ? el.paragraphs.map((p) => ({ ...p, runs: p.runs.map((x) => ({ ...x, text: x.text.replace(re, (m) => { hits++; return cased(m) }) })) }))
          : el.paragraphs.map((p) => { const cut = withoutWord(p.runs, re); hits += cut.hits; return cut.hits ? { ...p, runs: cut.runs } : p })
        if (!hits) continue
        found += hits
        if (!rp.with && !paragraphs.some((p) => p.runs.some((x) => x.text.trim()))) { refused.push(`Slide ${numberOf(ctx.state, it.slideId)}: "${rp.find.trim()}" is all ${describeElement(el)} says, so I left it. Say "delete it" to take the box away.`); continue }
        elementChanges.push({ slideId: it.slideId, elementId: el.id, patch: { paragraphs }, verb: rp.with ? `Replaced "${rp.find.trim()}" with "${rp.with}" in {}` : `Took "${rp.find.trim()}" out of {}`, desc: describeElement(el) })
      }
      if (!found) refused.push(`The word "${rp.find.trim()}" is not in ${ids.length > 1 ? 'your deck' : 'this slide'}, so nothing was changed.`)
    }
    // objects of slides this message added (a Morph copy) are found too
    const st = { ...ctx.state, doc: ctx.virtual }
    /** the animations to paint on `el`: from one object, or (from all_objects) from the object of the source slide in the same place of the same kind; null = this IS the source */
    const paintFor = (slideId: string, el: SlideElement, op: Extract<ElementOp, { op: 'copy_animation' }>): { paint: PaintedEffect[]; from: string } | { why: string } | null => {
      const from = op.from as { by: string }
      const srcSlide = op.fromSlide ? ctx.virtual.slides[op.fromSlide - 1] : ctx.virtual.slides.find((x) => x.id === slideId)
      if (!srcSlide) return { why: `there is no slide ${op.fromSlide} to copy the animations from` }
      let src: SlideElement | undefined
      if (from.by === 'all_objects') {
        // slide to slide: the object of the same kind (and text role) in the same order
        const kind = (e: SlideElement) => (e.type === 'text' ? `text:${e.role}` : e.type)
        const mine = (ctx.virtual.slides.find((x) => x.id === slideId)?.elements ?? []).filter((e) => kind(e) === kind(el))
        const theirs = srcSlide.elements.filter((e) => kind(e) === kind(el) && (srcSlide.effects ?? []).some((x) => x.elementId === e.id))
        src = theirs[mine.findIndex((e) => e.id === el.id)]
        if (!src) return { why: `slide ${op.fromSlide ?? ''} has no animated ${describeElement(el).replace(/^(the|a) /, '')} to match ${describeElement(el)}` }
        if (srcSlide.id === slideId && src.id === el.id) return null
      } else {
        if (from.by === 'selected' && ctx.selection.elementIds.includes(el.id) && !op.fromSlide) return null
        const f = resolveElements(st, [srcSlide.id], [from as never], ['copy_animation'])
        const list = f.ok ? f.items.map((i) => i.element).filter((x) => x.id !== el.id || srcSlide.id !== slideId) : []
        if (list.length !== 1) return { why: 'I could not tell which object\'s animations to copy' }
        src = list[0]!
      }
      const fx = (srcSlide.effects ?? []).filter((x) => x.elementId === src!.id && !x.trigger)
      if (!fx.length) return { why: `${describeElement(src)} has no animation to copy` }
      const paint: PaintedEffect[] = fx.map((x) => ({ type: x.type, start: x.start, duration: x.duration, delay: x.delay, repeat: x.repeat, ...(x.loop ? { loop: true } : {}), ...(x.distance !== undefined ? { distance: x.distance } : {}), ...(x.direction ? { direction: x.direction } : {}), ...(x.textBy ? { textBy: x.textBy } : {}), ...(x.easing ? { easing: x.easing } : {}), ...(x.reverse ? { reverse: true } : {}) }))
      return { paint, from: `${describeElement(src)}${op.fromSlide ? ` on slide ${op.fromSlide}` : ''}` }
    }
    // SELECT: the objects found are selected in the editor (one slide at a time, the one on screen first); nothing in the deck changes, so nothing is charged
    if (rest.some((o) => o.op === 'select')) {
      const slides = [...new Set(r.items.map((i) => i.slideId))]
      const sid = slides.includes(ctx.state.focus.current ?? '') ? ctx.state.focus.current! : slides[0]
      if (!sid) return { ops: [], refused: ['I found nothing to select.'] }
      const picked = r.items.filter((i) => i.slideId === sid).map((i) => i.element)
      const n = numberOf(ctx.state, sid)
      const kinds = [...new Set(picked.map(describeElement))]
      const say = `Selected ${picked.length === 1 ? kinds[0] : `${picked.length} objects (${kinds.slice(0, 3).map((k) => k.replace(/^(the|a) /, '')).join(', ')})`} on slide ${n}.`
      const more = slides.length > 1 ? [`I can select on one slide at a time, so I selected on slide ${n}; there are more on slide${slides.length > 2 ? 's' : ''} ${slides.filter((x) => x !== sid).map((x) => numberOf(ctx.state, x)).join(', ')}.`] : []
      return { ops: [], notes: more, slideOps: { select: [{ slideId: sid, elementIds: picked.map((e) => e.id), say }] } }
    }
    // DELETE three or more objects at once: shown first and confirmed (Ctrl+Z puts them back right after)
    const deletable = r.items.filter((i) => !ctx.virtual.slides.find((x) => x.id === i.slideId)?.locked && (!i.element.locked || (designLockOpen(v) && isDesignLocked(i.element))))
    if (rest.some((o) => o.op === 'delete') && deletable.length >= 3 && ctx.confirm?.kind !== 'proceed') {
      const kinds = [...new Set(deletable.map((i) => describeElement(i.element).replace(/^(the|a) /, '')))]
      return { ops: [], ask: { text: `This deletes ${deletable.length} objects (${kinds.slice(0, 4).join(', ')}) on ${[...new Set(deletable.map((i) => numberOf(ctx.state, i.slideId)))].length === 1 ? `slide ${numberOf(ctx.state, deletable[0]!.slideId)}` : 'several slides'}. Ctrl+Z puts them back right after. Delete them?`, options: [{ label: 'Yes, delete them', reply: 'Yes, delete them', confirm: { kind: 'proceed', tasks: [{ family: 'element', targets: ids.map((id) => ({ by: 'number', n: numberOf(ctx.state, id) })), values: v as Record<string, unknown> }] } }, { label: 'No, keep them', reply: 'No, keep them' }] } }
    }
    // a copy of objects of ANOTHER slide: the objects are found on that slide, the copies go onto the slides named
    for (const cp of copies) {
      const src = ctx.resolveAnchor([{ by: 'number', n: cp.fromSlide }])
      if (!src.ok) { refused.push('refuse' in src ? src.refuse : src.ask.text); continue }
      const srcId = src.ids[0]!
      const found = resolveElements(ctx.state, [srcId], v.elements, ['copy_object'])
      if (!found.ok) { if ('ask' in found) return { ops: [], ask: found.ask }; refused.push(found.refuse); continue }
      const from = ctx.virtual.slides.find((x) => x.id === srcId)!
      for (const to of ids.filter((id) => id !== srcId).map((id) => ctx.virtual.slides.find((x) => x.id === id)!).filter(Boolean)) {
        for (const it of found.items) {
          const planned = planCopy(ctx.virtual, from, it.element, to, ctx.newId())
          if (!planned.ok) refused.push(`Slide ${numberOf(ctx.state, to.id)}: ${planned.why}, so I copied nothing there.`)
          else elementChanges.push(planned.change)
        }
      }
      if (ids.every((id) => id === srcId)) refused.push(`Say which slide to copy it to: slide ${cp.fromSlide} is the one it comes from.`)
    }
    // "a thin line UNDER THE TITLE": an object named together with a side is where the new one goes, never the slide's own edge. (An object only selected is not named: "add a line at the bottom")
    const besideOf = (slideId: string, at: string | undefined): Beside | undefined => {
      const side = at === 'under_title' ? 'bottom' : at
      if (!side || !(side in SIDES) || !v.elements.length || v.elements.some((e) => e.by === 'selected')) return undefined
      const found = resolveElements(targetState(ctx.state, v, ctx.virtual), [slideId], v.elements, [])
      return found.ok && found.items.length === 1 ? { el: found.items[0]!.element, side: side as Beside['side'] } : undefined
    }
    for (const a of adds) {
      const targets = a.around ? r.items.map((i) => ({ slideId: i.slideId, around: i.element })) : ids.map((slideId) => ({ slideId, around: undefined }))
      for (const t of targets) {
        const slide = ctx.virtual.slides.find((x) => x.id === t.slideId)
        if (!slide) continue
        const n = numberOf(ctx.state, t.slideId) || ctx.virtual.slides.indexOf(slide) + 1
        // several equal shapes in a row: one plan for the whole row (one size, equal gaps, free room)
        if (a.count && a.count >= 2 && !t.around) { const row = planShapeRow(ctx.virtual, slide, a, ctx.newId); if (!row.ok) refused.push(`Slide ${n}: ${row.why}, so I added nothing there.`); else elementChanges.push(...row.changes); continue }
        const planned = planShapeAdd(ctx.virtual, slide, a, ctx.newId(), t.around, t.around ? undefined : besideOf(t.slideId, a.at))
        if (!planned.ok) refused.push(`Slide ${n}: ${planned.why}, so I added nothing there.`)
        else elementChanges.push(planned.change)
      }
    }
    // a NEW text box: its words are the person's own (never the model's), found in the message; none given = an empty box, as the editor's Text button makes
    for (const tx of newTexts) {
      const norm = (t: string) => t.toLowerCase().replace(/[\s"'“”‘’]+/g, ' ').trim()
      // (a line to fill in by hand, "Signature: ______", and a quote with the name they gave ("…" - Ravi) are the person's words, put in order: nothing is said that they did not say)
      const toFillIn = (s: string) => { const w = s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [], said = new Set(ctx.instruction.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []); return (/_{3,}|\.{4,}/.test(s) || ctx.instruction.match(/["“][^"“”]{3,}["”]/g)?.some((q) => norm(s).includes(norm(q)))) && w.length > 0 && w.every((x) => said.has(x)) }
      if (tx.text && !norm(ctx.instruction).includes(norm(tx.text)) && !toFillIn(tx.text)) { refused.push(`I did not add the text box: the words "${tx.text.slice(0, 60)}" are not in your message, and I never put words in your mouth. Tell me the words and I will add the box.`); continue }
      for (const sid of ids) {
        const slide = ctx.virtual.slides.find((x) => x.id === sid)
        if (!slide) continue
        const n = numberOf(ctx.state, sid) || ctx.virtual.slides.indexOf(slide) + 1
        const beside = besideOf(sid, tx.at)
        // the words already under it are part of the new words ("to reach launch" → "write 'to reach launch and first hires' under $500K"): those words are rewritten, never said twice
        const under = beside?.side === 'bottom' && tx.text ? stackUnder(ctx.virtual, slide, beside.el).find((e) => e.type === 'text') : undefined
        const was = under?.type === 'text' ? under.paragraphs.map((p) => p.runs.map((x) => x.text).join('')).join(' ').replace(/\s+/g, ' ').trim() : ''
        if (under?.type === 'text' && was && norm(tx.text!) !== norm(was) && ` ${norm(tx.text!)} `.includes(` ${norm(was)} `)) {
          const first = under.paragraphs[0]?.runs[0]
          const { text: _t, ...look } = first ?? { text: '' }
          elementChanges.push({ slideId: sid, elementId: under.id, patch: { paragraphs: [{ ...(under.paragraphs[0] ?? {}), runs: [{ ...look, text: tx.text!.trim() }] }] }, verb: `Changed "${was}" to "${tx.text!.trim()}" in {}`, desc: describeElement(under) })
          continue
        }
        const planned = planTextBox(ctx.virtual, slide, tx, ctx.newId(), beside)
        if (!planned.ok) refused.push(`Slide ${n}: ${planned.why}, so I added no text box there.`)
        else elementChanges.push(planned.change)
      }
    }
    // a SOURCE LINE, in the person's OWN words (never a source the model made up): under the chart or table named, selected or alone on the slide; with none there, the source of the slide itself
    for (const op of v.ops) if (op.op === 'source_line') for (const sid of ids) {
      const slide = ctx.virtual.slides.find((x) => x.id === sid)
      if (!slide) continue
      const n = numberOf(ctx.state, sid) || ctx.virtual.slides.indexOf(slide) + 1
      const data = (els: SlideElement[]) => els.filter((e) => e.type === 'chart' || e.type === 'table')
      const named = v.elements.length && !v.elements.every((e) => e.by === 'selected') ? resolveElements(targetState(ctx.state, v, ctx.virtual), [sid], v.elements, []) : null
      const all = data(slide.elements), picked = data(slide.elements.filter((e) => ctx.selection.elementIds.includes(e.id)))
      const under = named?.ok && data(named.items.map((i) => i.element)).length ? data(named.items.map((i) => i.element)) : picked.length ? picked : all
      const said = op.text.replace(/^\s*source[s]?\s*[:\-]\s*/i, '')
      if (!inOwnWords(said, ctx.instruction)) { refused.push(`Slide ${n}: tell me the source to write${under.length === 1 ? ` under ${describeElement(under[0]!)}` : ''} (for example "add a source under the chart: Annual report 2025"), and I will add it.`); continue }
      if (under.length > 1) { refused.push(`Slide ${n} has ${under.length} charts and tables: select the one the source belongs to and ask again.`); continue }
      const planned = planSourceLine(ctx.virtual, slide, under[0] ?? null, said, ctx.newId())
      if (!planned.ok) refused.push(`Slide ${n}: ${planned.why}, so I added no source line there.`)
      else elementChanges.push(planned.change)
    }
    // a NEW chart from figures the person typed: every figure must be in their message (never made up), and it goes in free room on each slide named
    for (const ch of newCharts) {
      const bad = figuresInTextNotIn(ch.series.flatMap((x) => x.values).join(' '), [ctx.instruction, ...ctx.material.map((m) => m.text)].join('\n'))
      if (bad.length) { refused.push(`I did not add the chart: the figure${bad.length === 1 ? '' : 's'} ${bad.slice(0, 5).join(', ')} ${bad.length === 1 ? 'is' : 'are'} not in your message or your sources, and I never make up numbers. Tell me the figures and I will chart them.`); continue }
      for (const sid of ids) {
        const slide = ctx.virtual.slides.find((x) => x.id === sid)
        if (!slide) continue
        const n = numberOf(ctx.state, sid) || ctx.virtual.slides.indexOf(slide) + 1
        const planned = planNewChart(ctx.virtual, slide, ch, ctx.newId())
        if (!planned.ok) refused.push(`Slide ${n}: ${planned.why}, so I added no chart there.`)
        else elementChanges.push(planned.change)
      }
    }
    // spreading objects evenly works on the objects of a slide TOGETHER
    for (const d of rest.filter((o): o is Extract<ElementOp, { op: 'distribute' }> => o.op === 'distribute')) {
      for (const sid of [...new Set(r.items.map((i) => i.slideId))]) {
        const slide = ctx.virtual.slides.find((x) => x.id === sid)
        if (!slide) continue
        const n = numberOf(ctx.state, sid) || ctx.virtual.slides.indexOf(slide) + 1
        const planned = planDistribute(ctx.virtual, slide, r.items.filter((i) => i.slideId === sid).map((i) => i.element), d.axis)
        if (!planned.ok) { refused.push(`Slide ${n}: ${planned.why}, so I left it.`); continue }
        notes.push(...planned.notes.map((t) => `Slide ${n}: ${t}`))
        if (!planned.changes.length) already.push(`Slide ${n}: those objects are already spread evenly.`)
        elementChanges.push(...planned.changes)
      }
    }
    // grouping works on the objects of a slide TOGETHER too
    for (const g of rest.filter((o): o is Extract<ElementOp, { op: 'group' | 'ungroup' }> => o.op === 'group' || o.op === 'ungroup')) {
      for (const sid of [...new Set(r.items.map((i) => i.slideId))]) {
        const slide = ctx.virtual.slides.find((x) => x.id === sid)
        if (!slide) continue
        const n = numberOf(ctx.state, sid) || ctx.virtual.slides.indexOf(slide) + 1
        const planned = planGroup(slide, r.items.filter((i) => i.slideId === sid).map((i) => i.element), g.op, ctx.newId())
        if (!planned.ok) { refused.push(`Slide ${n}: ${planned.why}, so I left it.`); continue }
        if (groupAlready(planned.change.group!, slide)) already.push(`Slide ${n}: ${g.op === 'group' ? 'those objects are already one group' : 'none of those objects is in a group'}.`)
        else elementChanges.push(planned.change)
      }
    }
    const asked = rest
    for (const { slideId, element: el, ops: rest } of eachWithItsOps(ctx.virtual, ofTheirKind(r.items, asked), asked)) {
      const slide = ctx.virtual.slides.find((x) => x.id === slideId)
      if (!slide) continue
      const n = numberOf(ctx.state, slideId) || ctx.virtual.slides.indexOf(slide) + 1
      const templateText = slide.layoutId === 'morph-template' || slide.layoutId === 'morph'
      // an object's operations are planned ONE AFTER THE OTHER, each from what the previous one made ("make it bigger and move it right"), and merged into one change for that object
      // a design-locked decoration the person named: planned as unlocked, and the change unlocks it first (the editor's own lock command)
      const openLock = designLockOpen(v) && isDesignLocked(el)
      let working = openLock ? { ...structuredClone(el), locked: false } : structuredClone(el)
      let merged = null as ElementChange | null
      let alreadyPart: { desc: string; state: string } | null = null // (one of several asks that already holds: left out of the change, never claimed as done)
      // "already is bold" when the words name all of it, else "already is like that"
      const stateOf = (c: import('@prompttoppt/validation').ElementChange) => { const w = alreadyState(c); return !w ? 'is like that' : /^with /.test(w) && !w.includes(', ') ? `+has ${w.slice(5)}` : `+is ${w}` }
      // objects an operation moved to make room (they swap places with it): later operations and the overlap check see them where they went
      let workSlide = slide
      const roomMade: ElementChange[] = []
      // animations are planned from the effect catalogue and kept as their OWN change each (an object can get an entrance and then an exit)
      for (const op of rest.filter((o) => o.op === 'animate' || o.op === 'animate_clear' || o.op === 'animate_order' || o.op === 'animate_start')) {
        // "when the button is clicked": the object that starts it is found on the SAME slide by code (one object, or a question); the editor's own trigger command sets it
        let trig: { id: string; desc: string } | undefined
        const wc = op.op === 'animate' ? op.whenClicked : undefined
        if (wc) {
          const t = resolveElements(ctx.state, [slideId], [wc as never], ['trigger_object'])
          if (!t.ok) { refused.push(`Slide ${n}: ${'ask' in t ? t.ask.text : t.refuse}`); continue }
          const found = t.items.filter((i) => i.slideId === slideId)
          if (found.length !== 1) { refused.push(`Slide ${n}: I could not tell which object should start it when clicked. Select it and ask again.`); continue }
          trig = { id: found[0]!.element.id, desc: describeElement(found[0]!.element) }
        }
        // "make all the animations start automatically": objects named as a set that have no animation are simply not part of it
        if (op.op === 'animate_start' && !(slide.effects ?? []).some((x) => x.elementId === el.id) && v.elements.some((x) => SET_NAMES.has(x.by))) { quietSkips++; continue }
        // an object this same answer animates ("animate the icons one after another"): moving its animation in the order means nothing (the new ones are added in the order
        // named), and when it starts is set on the new animation itself (below); neither is a refusal
        const animatedHere = !(slide.effects ?? []).some((x) => x.elementId === el.id) && v.ops.some((x) => x.op === 'animate')
        if (animatedHere && (op.op === 'animate_order' || op.op === 'animate_start')) { quietSkips++; continue }
        // "make the title appear before everything else": an object with no animation yet GETS an entrance (a fade in) and its place in the play order; never "has no animation to move" (suite 176 A10, 2026-12-22)
        // (only when NONE of the objects the words name has an animation: "the body first" with one body box animated already is about that one, never an entrance on the others)
        if (op.op === 'animate_order' && (op.to === 'first' || op.to === 'last') && !r.items.some((i) => i.slideId === slideId && (slide.effects ?? []).some((x) => x.elementId === i.element.id))) {
          const entrance = planEffect(slide, el, { op: 'animate', effect: 'fade-in', start: 'click' } as Extract<ElementOp, { op: 'animate' }>, undefined)
          if (!entrance.ok) { refused.push(`Slide ${n}: ${entrance.why}, so I left it.`); continue }
          elementChanges.push(entrance.change)
          const others = [...new Set((slide.effects ?? []).map((x) => x.elementId))]
          if (others.length) elementChanges.push({ slideId, elementId: el.id, desc: 'the animations', effect: { sequence: op.to === 'first' ? [el.id, ...others] : [...others, el.id] }, verb: `Put ${describeElement(el)} ${op.to === 'first' ? 'first' : 'last'} in the animations of slide ${n}` })
          continue
        }
        const fx = planEffect(slide, el, op as Extract<ElementOp, { op: 'animate' | 'animate_clear' | 'animate_order' | 'animate_start' }>, trig)
        if (!fx.ok) { refused.push(`Slide ${n}: ${fx.why}, so I left it.`); continue }
        notes.push(...fx.notes.map((t) => `Slide ${n}: ${t}`))
        if (effectAlready(slide, fx.change)) alreadyAt(fx.change.desc, 'clear' in fx.change.effect! ? 'has no animation' : 'has that animation', n, el)
        else elementChanges.push(fx.change)
      }
      // "… start automatically / one after another" said with a NEW animation: the start goes on the new animation
      const startAsked = v.ops.find((x) => x.op === 'animate_start') as { start?: 'click' | 'with' | 'after' } | undefined
      if (startAsked?.start) for (const c of elementChanges) if (c.slideId === slideId && c.effect && 'type' in c.effect && !c.effect.start) c.effect.start = startAsked.start
      for (const op of rest.filter((o) => o.op === 'chart_from_table')) {
        const made = planChartFromTable(ctx.virtual, slide, el, op as Extract<ElementOp, { op: 'chart_from_table' }>, ctx.newId())
        if (!made.ok) refused.push(`Slide ${n}: ${made.why}, so I left it.`)
        else { if (made.also) elementChanges.push(made.also); elementChanges.push(made.change) }
      }
      // the Animation Painter: this object gets the animations of another (same slide, another slide, or object by object from a whole slide)
      for (const op of rest.filter((o) => o.op === 'copy_animation')) {
        const p = paintFor(slideId, el, op as Extract<ElementOp, { op: 'copy_animation' }>)
        if (p === null) continue // (the object copied FROM keeps its own)
        if ('why' in p && (op as { from: { by: string } }).from.by === 'all_objects' && p.why.includes('to match')) { quietSkips++; continue } // (slide to slide: an object with nothing to match on the source slide simply has nothing to copy)
        if ('why' in p) { refused.push(`Slide ${n}: ${p.why}, so I left it.`); continue }
        const ch = { slideId, elementId: el.id, desc: describeElement(el), effect: { paint: p.paint }, verb: `Gave {} the animations of ${p.from}` }
        if (effectAlready(slide, ch)) alreadyAt(describeElement(el), `has those animations`, n, el)
        else elementChanges.push(ch)
      }
      const broken = brokenRebuild(ctx.virtual, workSlide, working, rest as ElementOp[], (t) => figuresInTextNotIn(t, corpus))
      if (broken) refused.push(`Slide ${n}: I left the rows and columns of ${describeElement(el)} as they were, because a part of that change could not be done: ${broken}.`)
      for (const op of rest.filter((o) => o.op !== 'animate' && o.op !== 'animate_clear' && o.op !== 'animate_order' && o.op !== 'animate_start' && o.op !== 'copy_animation' && o.op !== 'chart_from_table' && o.op !== 'distribute' && o.op !== 'group' && o.op !== 'ungroup')) {
        // rows or columns taken out AND put in are one rebuild of the table: when a part of it cannot be done, none of it is (the rows taken out would be lost)
        if (broken && REBUILDS.has(op.op)) continue
        // a value typed into data must be the person's own: a number that is nowhere in their message, the deck or the sources is refused
        const typed = typedValues(op as ElementOp)
        if (typed) {
          const bad = figuresInTextNotIn(typed, corpus)
          if (bad.length) { refused.push(`Slide ${n}: I did not set that: the figure ${bad.join(', ')} is not in your message, your deck or your sources, and I never make up numbers. Tell me the figure and I will use it.`); continue }
        }
        // a name is the person's own words: one that is not in their message is never set
        if (op.op === 'chart_rename' && !ctx.instruction.toLowerCase().includes(op.to.trim().toLowerCase())) { refused.push(`Slide ${n}: I did not rename it: the new name must be your own words, written in your message. Tell me exactly what to call it.`); continue }
        // a new series said as a LINE ("add a second line to the chart for Paying traders") on a bar chart: drawn as a line over the bars (a combo chart). Read by code from the person's
        // words, never left to the model: round 8 (2026-12-25) added a fourth bar instead. "trend line" and "line chart" are other things.
        if (op.op === 'chart_add' && op.kind === 'series' && !op.as && el.type === 'chart' && el.chartType === 'bar' && lineSaid(ctx.instruction)) op.as = 'line'
        if (op.op === 'rename' && !ctx.instruction.toLowerCase().includes(op.name.trim().toLowerCase())) { refused.push(`Slide ${n}: I did not rename it: the name must be your own words, written in your message. Tell me exactly what to call it.`); continue }
        let planned
        if (op.op === 'crop') {
          // a crop needs the picture's own shape (and, for a subject, where the subject is): read from the STORED picture by the server, never guessed
          if (el.type !== 'image' || !el.src) { refused.push(`Slide ${n}: ${describeElement(el)} is not a picture, so I left it.`); continue }
          if (++crops > MAX_CROPS) { refused.push(`Slide ${n}: I crop up to ${MAX_CROPS} pictures in one request, so I left ${describeElement(el)}. Ask again for the rest.`); continue }
          const info = ctx.picture ? await ctx.picture(el.src) : null
          if (!info) { refused.push(`Slide ${n}: I could not open that picture (I can crop your uploads, AI pictures, template pictures and the free photos added here), so I left ${describeElement(el)}.`); continue }
          const box = op.subject ? (ctx.findSubject ? await ctx.findSubject(info, op.subject).catch(() => null) : null) : undefined // (a vision step that fails is "not found" for that picture, never a failed request)
          planned = planCrop(ctx.virtual, workSlide, working, op, info.aspect, box, templateText)
        } else if (op.op === 'match_size' || op.op === 'same_size') {
          // a size taken from other objects, done as a RESIZE (so it grows only into free room, like any resize): "as big as the picture" = that object's size; "the same size" = the largest of those named on this slide
          let size: { width: number; height: number; desc: string } | null = null
          if (op.op === 'match_size') {
            const near = resolveElements(ctx.state, [slideId], [op.of as never], ['match_size'])
            let other = near.ok ? near.items.map((i) => i.element).filter((x) => x.id !== el.id) : []
            if (!other.length) { const all = resolveElements(ctx.state, ctx.state.doc.slides.map((x) => x.id), [op.of as never], ['match_size']); other = all.ok ? all.items.map((i) => i.element).filter((x) => x.id !== el.id) : [] }
            if (other.length !== 1) { refused.push(`Slide ${n}: I could not tell which object's size to use. Select it (or name it: the picture, the title) and say it again.`); continue }
            size = { width: other[0]!.width, height: other[0]!.height, desc: describeElement(other[0]!) }
          } else {
            const mates = r.items.filter((i) => i.slideId === slideId).map((i) => i.element)
            if (mates.length < 2) { refused.push(`Slide ${n}: "the same size" needs two or more objects: select them, or name them (all the shapes, the cards).`); continue }
            const big = [...mates].sort((a, b) => b.width * b.height - a.width * a.height)[0]!
            if (big.id === el.id) continue // (the largest keeps its size: the others take it)
            size = { width: big.width, height: big.height, desc: describeElement(big) }
          }
          const dim = op.dimension ?? 'both'
          planned = planElementChange(ctx.virtual, workSlide, working, { op: 'resize', width: dim === 'height' ? working.width : size.width, height: dim === 'width' ? working.height : size.height } as ElementOp, templateText)
          if (planned.ok) planned.change.verb = `Made {} ${dim === 'both' ? 'the same size as' : dim === 'width' ? 'as wide as' : 'as tall as'} ${size.desc}`
        } else if (op.op === 'copy_look') {
          // the object whose look is copied: on the slide named, else on this slide, else the one object the reference names in the deck; never the object itself
          const from = op.from as { by: string }
          if (from.by === 'selected' && ctx.selection.elementIds.includes(el.id)) { sourceOnly++; continue } // (the selected object is the one copied FROM: it keeps its own look)
          const look = (slides: string[]) => { const f = resolveElements(ctx.state, slides, [from as never], ['copy_look']); return f.ok ? f.items.map((i) => i.element).filter((x) => x.id !== el.id) : [] }
          const named = op.fromSlide ? ctx.resolveAnchor([{ by: 'number', n: op.fromSlide }]) : null
          if (named && !named.ok) { refused.push(`Slide ${n}: there is no slide ${op.fromSlide} to copy the look from.`); continue }
          let src = named ? look(named.ids) : look([slideId])
          if (!src.length && !named) src = look(ctx.state.doc.slides.map((x) => x.id))
          if (src.length !== 1) { refused.push(`Slide ${n}: I could not tell which object's look to copy. Select it (or name it: the first picture, the title) and say it again.`); continue }
          planned = planCopyLook(workSlide, working, src[0]!, templateText)
        } else if (op.op === 'layer' && op.to !== 'front' && op.to !== 'back') {
          // the other object ("behind the picture") is found on the SAME slide by code: exactly one, or a question
          let other: typeof el | undefined
          if (op.to === 'behind' || op.to === 'above') {
            const found = op.of ? resolveElements(ctx.state, [slideId], [op.of as never], ['trigger_object']) : null
            let list = found && found.ok ? found.items.filter((i) => i.slideId === slideId && i.element.id !== el.id) : []
            // "behind the text" names a KIND, and two of that kind on the slide is not a question here: behind all of them (W11)
            const kind = (op.of as { by?: string; type?: string } | undefined)?.by === 'type' ? (op.of as { type: string }).type : null
            if (!list.length && kind) list = (ctx.virtual.slides.find((x) => x.id === slideId)?.elements ?? []).filter((e) => e.type === kind && !e.decorative && e.id !== el.id).map((element) => ({ slideId, element })) as typeof list
            if (!list.length) { refused.push(`Slide ${n}: I could not tell which object to put ${describeElement(el)} ${op.to === 'behind' ? 'behind' : 'in front of'}. Select both and say it again, or name the other one (the title, the picture).`); continue }
            // several ("behind the text": the title and the body): behind ALL of them = behind the back-most; in front of all = in front of the front-most (W11, 2026-12-15)
            other = [...list].sort((a, b) => (op.to === 'behind' ? a.element.zIndex - b.element.zIndex : b.element.zIndex - a.element.zIndex))[0]!.element
          }
          planned = planLayer(ctx.virtual, workSlide, working, op.to, other, templateText)
        } else planned = planElementChange(ctx.virtual, workSlide, working, op as ElementOp, templateText)
        if (planned.ok && openLock) planned.change.patch = { ...(planned.change.patch ?? {}), locked: false }
        if (!planned.ok) { refused.push(`Slide ${n}: ${planned.why}, so I left it.`); continue }
        if (planned.note) notes.push(`Slide ${n}: ${planned.note}.`)
        if (planned.others?.length) {
          const moved = planned.others
          roomMade.push(...moved)
          workSlide = { ...workSlide, elements: workSlide.elements.map((e) => { const o = moved.find((x) => x.elementId === e.id); return o ? ({ ...e, ...o.patch } as typeof e) : e }) }
        }
        const c = planned.change
        // a part of the ask that is already true of the object as it stands now ("a bar chart" that is one) is not a change: leaving it out keeps the reply to what was really done
        if (!planned.others?.length && alreadyAsked(working, c)) { alreadyPart = { desc: c.desc, state: stateOf(c) }; continue }
        merged = merged ? mergeChange(merged, c) : { ...c }
        if (c.remove) break
        working = { ...working, ...(c.patch ?? {}) } as typeof working
      }
      if (!merged) { if (alreadyPart) alreadyAt(alreadyPart.desc, alreadyPart.state, n, el); continue }
      if (merged.layer && !merged.patch && layerAlready(slide, merged)) { alreadyAt(merged.desc, merged.layer === 'above' || merged.layer === 'behind' ? `is ${merged.layer === 'above' ? 'in front of' : 'behind'} that object` : `is at the ${merged.layer}`, n, el); continue }
      // something that already is as asked is not "changed": no step, no history entry, and the person is told
      if (alreadyAsked(el, merged)) alreadyAt(merged.desc, stateOf(merged), n, el)
      else {
        elementChanges.push(...roomMade, merged)
        // moving or growing something onto another object only happens when the person said so ("anyway"), and never silently
        const hit = merged.remove || !merged.patch ? [] : newOverlaps(ctx.virtual, workSlide, el, merged.patch)
        if (hit.length) notes.push(`Slide ${n}: ${merged.desc} now overlaps ${[...new Set(hit.map(describeElement))].slice(0, 3).join(' and ')}. Say if you want it moved somewhere else.`)
      }
    }
    const andList = (xs: string[]) => (xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
    for (const [k, { ns, names }] of same) {
      const [kind, state] = k.split('|') as [string, string]
      const u = [...new Set(ns)].sort((a, b) => a - b)
      const where = u.length === 1 ? `slide ${u[0]}` : u.length > 2 && u.every((x, i) => i === 0 || x === u[i - 1]! + 1) ? `slides ${u[0]} to ${u.at(-1)}` : `slides ${u.slice(0, -1).join(', ')} and ${u.at(-1)}`
      const named = [...new Set(names)], many = named.length > 1
      const who = !named.length ? kind : `the ${many ? (/(x|s)$/.test(kind) ? `${kind}es` : `${kind}s`) : kind} ${andList(named.length > 5 ? [...named.slice(0, 4), `${named.length - 4} more`] : named)}`
      // ("is already bold", "already has a soft shadow"; the general ones: "already is like that"; several named: "are already bold")
      const verb = state.startsWith('+is ') ? `${many ? 'are' : 'is'} already ${state.slice(4)}` : state.startsWith('+has ') ? `already ${many ? 'have' : 'has'} ${state.slice(5)}` : `already ${many ? state.replace(/^is /, 'are ').replace(/^has /, 'have ') : state}`
      already.push(`${who.charAt(0).toUpperCase()}${who.slice(1)} on ${where} ${verb}.`)
    }
    if (sourceOnly && !elementChanges.length && !refused.length && !already.length) refused.push('The only object named is the one whose look you want copied. Say which objects should get its look (for example "all the other pictures").')
    // the play order of a slide in one go ("title, then subtitle, then picture"), and "remove the 3rd animation": slide-level, worked out from the slide's own list of animations
    for (const op of v.ops) {
      if (op.op !== 'animate_sequence' && op.op !== 'animate_remove_at') continue
      for (const sid of ids) {
        const slide = ctx.virtual.slides.find((x) => x.id === sid)
        if (!slide) continue
        const n = numberOf(ctx.state, sid) || ctx.virtual.slides.indexOf(slide) + 1
        if (slide.locked) { refused.push(`Slide ${n} is locked, so I left it.`); continue }
        const all = slide.effects ?? []
        if (op.op === 'animate_remove_at') {
          const fx = all[op.position - 1]
          if (!fx) { refused.push(`Slide ${n} has ${all.length} animation${all.length === 1 ? '' : 's'}, so there is no number ${op.position}.`); continue }
          const owner = slide.elements.find((e) => e.id === fx.elementId)
          elementChanges.push({ slideId: sid, elementId: fx.elementId, desc: owner ? describeElement(owner) : 'an object', effect: { clear: true, effectId: fx.id }, verb: `Removed animation ${op.position} (${fx.type.replace(/-/g, ' ')} on {})` })
          continue
        }
        const order: string[] = []
        for (const ref of op.order) {
          const f = resolveElements(st, [sid], [ref as never], ['animate_sequence'])
          // an object animated by THIS answer counts too (its new animation is added before the order is set: the changes apply in turn)
          const fresh = new Set(elementChanges.filter((c) => c.slideId === sid && c.effect && 'type' in c.effect).map((c) => c.elementId))
          const named = f.ok ? f.items.filter((i) => i.slideId === sid) : []
          // "show the title first, then the picture, then the text": an object with no animation yet GETS an entrance (a fade in) in the order named, the first on a click and the rest right after the one before; never "has no animation to put in order"
          for (const i of named) {
            if (all.some((x) => x.elementId === i.element.id) || fresh.has(i.element.id) || order.includes(i.element.id)) continue
            const fx = planEffect(slide, i.element, { op: 'animate', effect: 'fade-in', start: order.length || elementChanges.some((c) => c.slideId === sid && c.effect && 'type' in c.effect) ? 'after' : 'click' } as Extract<ElementOp, { op: 'animate' }>, undefined)
            if (fx.ok) { elementChanges.push(fx.change); fresh.add(i.element.id) }
          }
          const found = named.filter((i) => all.some((x) => x.elementId === i.element.id) || fresh.has(i.element.id))
          if (!found.length) { refused.push(`Slide ${n}: ${f.ok && f.items.length ? `${describeElement(f.items[0]!.element)} has no animation to put in order` : 'I could not find one of the objects named'}, so I left the order as it was.`); order.length = 0; break }
          // (a name that matches several objects, "the body text", takes its place in the order together, in their own order)
          for (const i of found) if (!order.includes(i.element.id)) order.push(i.element.id)
        }
        if (order.length < 2) continue
        const ch = { slideId: sid, elementId: order[0]!, desc: 'the animations', effect: { sequence: order }, verb: `Put the animations of slide ${n} in the order asked` }
        if (effectAlready(slide, ch)) already.push(`The animations of slide ${n} already play in that order.`)
        else elementChanges.push(ch)
      }
    }
    if (quietSkips && !elementChanges.length && !refused.length && !already.length) refused.push('None of those objects has an animation to change or to copy.')
    // a numbered list across SEPARATE one-line boxes would show "1." in every box (each box is its own list): said, never done (owner QA 2026-12-15, HN52)
    for (const sid of new Set(elementChanges.map((c) => c.slideId))) {
      const numbered = elementChanges.filter((c) => c.slideId === sid && c.patch?.paragraphs?.length === 1 && c.patch.paragraphs[0]!.list === 'number')
      if (numbered.length < 2) continue
      for (const c of numbered) elementChanges.splice(elementChanges.indexOf(c), 1)
      refused.push(`Slide ${numberOf(ctx.state, sid)}: its points are separate text boxes, so a numbered list would show 1 in each one. I left them as they are (the slide's layout can number them: try "make this a numbered list layout" or another layout).`)
    }
    const bySlide = new Map<string, number>()
    for (const c of elementChanges) bySlide.set(c.slideId, (bySlide.get(c.slideId) ?? 0) + 1)
    const applied = [...bySlide].map(([id, k]) => `Changed ${k} object${k === 1 ? '' : 's'} on slide ${numberOf(ctx.state, id)}`)
    return { ops: [], notes, refused, already, applied, slideOps: { elementChanges }, ...(written ? { written } : {}) }
  },
}


export { rebuiltParagraphs } from './in-place.ts'
