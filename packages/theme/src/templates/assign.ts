import type { ThemeStyle } from '@prompttoppt/validation'
import type { Mood } from '../layout/pool'

/**
 * EVERY TEMPLATE, EVERY SLIDE TYPE (docs/TEMPLATE_REDESIGN_PLAN.md "Round 8"). A template's own compositions (rounds 3 to 7, `style.layouts` in its row) stay; every other content
 * slide type gets one from the shared pool (layout/pool + the shareable older ones), chosen so that:
 *  · two templates share as few slide layouts as possible (the cost grows with the SQUARE of what a pair shares, so no pair ends up much alike; pairs in the same category count
 *    three times, because those are the templates a person compares and switches between);
 *  · the composition's mood suits the template (bold / clean / editorial, from its card, header, fonts and ornament).
 * The result is a committed table (layout-assignments.ts), not computed at run time: adding a composition later never reshuffles the templates people already use.
 * `fill` keeps every existing choice and only fills what is missing; `rebalance` starts again (used once, when the pool was built).
 */

/** the content slide types every template draws its own way (covers: title, section-divider and thank-you, come from the template's cover) */
export const CONTENT_TYPES = ['title-body', 'agenda', 'split-image-text', 'pillars', 'process', 'timeline', 'roadmap', 'comparison', 'metrics', 'big-number', 'chart', 'data', 'table', 'funnel', 'matrix', 'swot', 'pricing', 'team', 'case-study', 'architecture', 'quote', 'quiz'] as const
/** what the assignment fills: every content slide type and the cover ('title' names the cover, which draws the title, section and closing slides) */
export const ASSIGN_TYPES = [...CONTENT_TYPES, 'title'] as const
export type ContentType = (typeof ASSIGN_TYPES)[number]

export interface AssignTemplate { id: string; category: string; mood: Mood; own: Partial<Record<string, string>> }
export interface PoolOption { name: string; mood: readonly Mood[] }
export type Assignment = Record<string, Partial<Record<ContentType, string>>>

/** the template's character, from how it is styled */
export function templateMood(style: Partial<ThemeStyle>, headingFont: string): Mood {
  const serif = /Playfair|Fraunces|Lora|Merriweather|DM Serif|Source Serif/.test(headingFont)
  let bold = 0, editorial = 0
  if (style.card === 'sticker' || style.card === 'shadow') bold += 2
  if (style.uppercaseHeadings) bold += 2
  if ((style.headingWeight ?? 0) >= 900) bold += 1
  if (['stripes', 'chevrons', 'halftone', 'diagonal', 'blobs', 'circles'].includes(style.decor ?? '')) bold += 1
  if (/Bebas|Oswald|Montserrat/.test(headingFont)) bold += 1
  if (serif) editorial += 2
  if (style.header === 'duo' || style.header === 'italic' || style.header === 'rule') editorial += 2
  if (style.card === 'outline' || style.card === 'paper') editorial += 1
  if (['rules', 'corner', 'none'].includes(style.decor ?? '')) editorial += 1
  if (bold >= 3 && bold > editorial) return 'bold'
  if (editorial >= 3 && editorial >= bold) return 'editorial'
  return 'clean'
}

/**
 * Chooses a pool composition for every (template, slide type) the template does not draw its own way. Deterministic: same input, same table.
 * @param pools  per slide type, the compositions any template may take
 * @param prev   the committed table (its still-valid choices are kept in `fill` mode)
 */
export function assignLayouts(templates: readonly AssignTemplate[], pools: Partial<Record<ContentType, readonly PoolOption[]>>, prev: Assignment, mode: 'fill' | 'rebalance'): Assignment {
  const n = templates.length
  const types = ASSIGN_TYPES
  // final[t][L] = the composition template t draws L with (own or pooled); pairs share a layout when the names are equal
  const final: Record<string, string>[] = templates.map((t) => Object.fromEntries(types.filter((l) => t.own[l]).map((l) => [l, t.own[l]!])))
  const free: [number, ContentType][] = []
  for (let i = 0; i < n; i++) for (const l of types) if (!templates[i]!.own[l] && pools[l]?.length) free.push([i, l])
  // members[L][name] = the templates drawing L with `name`; agree[i][j] = how many slide types i and j draw alike
  const members: Record<string, Map<string, Set<number>>> = Object.fromEntries(types.map((l) => [l, new Map()]))
  const agree = Array.from({ length: n }, () => new Int32Array(n))
  const weight = (i: number, j: number) => (templates[i]!.category === templates[j]!.category ? 3 : 1)
  const put = (i: number, l: ContentType, name: string) => {
    const set = members[l]!.get(name) ?? new Set<number>()
    for (const j of set) { agree[i]![j]!++; agree[j]![i]!++ }
    set.add(i); members[l]!.set(name, set); final[i]![l] = name
  }
  const take = (i: number, l: ContentType) => {
    const name = final[i]![l]; if (!name) return
    const set = members[l]!.get(name)!; set.delete(i)
    for (const j of set) { agree[i]![j]!--; agree[j]![i]!-- }
    delete final[i]![l]
  }
  const moodCost = (i: number, o: PoolOption) => (o.mood.includes(templates[i]!.mood) ? 0 : 2)
  /** what drawing L with `o` would add to the cost, for template i (with its cell empty) */
  const cost = (i: number, l: ContentType, o: PoolOption) => {
    let c = moodCost(i, o)
    for (const j of members[l]!.get(o.name) ?? []) { const a = agree[i]![j]!; c += weight(i, j) * ((a + 1) ** 2 - a ** 2) }
    return c
  }
  for (let i = 0; i < n; i++) for (const l of types) if (final[i]![l]) put(i, l, final[i]![l]!) // own ones first (round-3 names are shared between templates)
  const valid = (l: ContentType, name: string | undefined) => !!name && !!pools[l]?.some((o) => o.name === name)
  const keep = new Set<string>()
  if (mode === 'fill') for (const [i, l] of free) { const was = prev[templates[i]!.id]?.[l]; if (valid(l, was)) { put(i, l, was!); keep.add(`${i}/${l}`) } }
  const open = free.filter(([i, l]) => !keep.has(`${i}/${l}`))
  const best = (i: number, l: ContentType) => {
    let pick: PoolOption | undefined, low = Infinity
    for (const o of pools[l]!) { const c = cost(i, l, o); if (c < low) { low = c; pick = o } }
    return { pick: pick!, low }
  }
  // greedy: the slide types with the smallest pools first (they are the hardest to keep apart)
  const order = [...open].sort((a, b) => (pools[a[1]]!.length - pools[b[1]]!.length) || a[1].localeCompare(b[1]) || a[0] - b[0])
  for (const [i, l] of order) put(i, l, best(i, l).pick.name)
  // then improve one cell at a time until nothing gets better
  for (let sweep = 0; sweep < 40; sweep++) {
    let moved = false
    for (const [i, l] of order) {
      const cur = pools[l]!.find((o) => o.name === final[i]![l])!
      take(i, l)
      const now = cost(i, l, cur), { pick, low } = best(i, l)
      put(i, l, low < now ? pick.name : cur.name)
      if (low < now) moved = true
    }
    if (!moved) break
  }
  const out: Assignment = {}
  for (const [i, l] of free) (out[templates[i]!.id] ??= {})[l] = final[i]![l]!
  // a stable, readable file: templates and slide types in catalogue order
  return Object.fromEntries(templates.filter((t) => out[t.id]).map((t) => [t.id, Object.fromEntries(ASSIGN_TYPES.filter((l) => out[t.id]![l]).map((l) => [l, out[t.id]![l]!]))]))
}

/** how many slide types (the content ones and the cover) two templates draw with the same composition (for the checks and the report) */
export function sharedLayouts(a: Partial<Record<string, string>>, b: Partial<Record<string, string>>): number {
  return ASSIGN_TYPES.filter((l) => a[l] && a[l] === b[l]).length
}
