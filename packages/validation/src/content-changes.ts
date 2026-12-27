import { slideContentSchema, type SlideContent } from './presentation'

/**
 * EXACT CHANGES TO A SLIDE'S CONTENT (2026-12-24). "Rosa is now Chief Executive, and add Meera as Head of Design" names two things on a slide; a writer that sends the WHOLE slide back also re-words the
 * title and the other people, and the added person was cut off without a word. So a request about particular words, items or fields is answered with the changes alone, and code makes them: what is not
 * named here cannot change, and a change that does not fit the slide is a reason said to the person, never a part dropped.
 *
 * Every path is read on the slide AS IT WAS (places from 0), so the order of the changes does not matter: "steps[2].label", "people", "metrics[2]", "left.bullets[0]", "series[0].values".
 */
export type ContentChange =
  | { do: 'set'; path: string; to: unknown }
  /** a new item in a list; `at` = the place it takes among the items there now (absent = the end) */
  | { do: 'add'; path: string; item: unknown; at?: number | undefined }
  | { do: 'remove'; path: string }
  /** an item to another place: `to` = the place it ends up in */
  | { do: 'move'; path: string; to: number }
  /** two parts change places, each with everything in it: the sides of a comparison, two people, two quadrants. `keep` = a field that stays where it is (the quarter of a phase) */
  | { do: 'swap'; path: string; with: string; keep?: string | undefined }

export type ContentChanged =
  /** `lists`: the lists whose length changed on purpose; `said`: what was done, in words for the person */
  | { ok: true; content: SlideContent; lists: string[]; said: string[] }
  | { ok: false; why: string }

/** what a change of WORDS never touches: how the slide is drawn, its picture and its icons (icons follow their items) */
const NOT_WORDS = new Set(['layout', 'icons', 'imageUrl', 'imageAttribution', 'chartType', 'scene', 'sources', '__proto__', 'constructor', 'prototype'])

type Step = string | number
function stepsOf(path: string): Step[] | null {
  const p = path.trim()
  if (!/^[A-Za-z_]\w*(?:\[\d{1,3}\]|\.[A-Za-z_]\w*|\.\d{1,3})*$/.test(p)) return null
  return [...p.matchAll(/[A-Za-z_]\w*|\d+/g)].map((m) => (/^\d+$/.test(m[0]) ? Number(m[0]) : m[0]))
}
const get = (o: unknown, steps: Step[]): unknown => steps.reduce<unknown>((v, k) => (v && typeof v === 'object' ? (v as Record<Step, unknown>)[k] : undefined), o)
const pathOf = (steps: Step[]) => steps.reduce<string>((s, k) => (typeof k === 'number' ? `${s}[${k}]` : s ? `${s}.${k}` : k), '')

/** an item as a person would name it: its name, heading or first words */
export function itemName(x: unknown): string {
  if (typeof x === 'string' || typeof x === 'number') return String(x).slice(0, 60)
  if (!x || typeof x !== 'object') return 'an item'
  const o = x as Record<string, unknown>
  // (a number card is its label: "120" says nothing; a phase is its quarter AND what happens in it)
  if (typeof o['value'] === 'string' && typeof o['label'] === 'string') return `${o['value']} ${o['label']}`.slice(0, 60)
  if (typeof o['label'] === 'string' && typeof o['heading'] === 'string') return `${o['label']} ${o['heading']}`.slice(0, 60)
  const first = ['name', 'heading', 'label', 'title', 'text'].map((k) => o[k]).find((v) => typeof v === 'string' && v.trim())
  return typeof first === 'string' ? first.slice(0, 60) : 'an item'
}
const FIELD: Record<string, string> = { title: 'the title', subtitle: 'the subtitle', takeaway: 'the takeaway', quote: 'the quote', attribution: 'the name under the quote', speakerNotes: 'the speaker notes', headline: 'the headline', caption: 'the caption' }
const q = (v: unknown) => `"${String(v).slice(0, 60)}${String(v).length > 60 ? '…' : ''}"`

/** the reason a changed slide does not fit its layout, in plain words ("this process slide needs at least 2 steps") */
function plainIssue(c: SlideContent, issue: { code?: string; path: PropertyKey[]; message: string; minimum?: unknown; maximum?: unknown; origin?: string }): string {
  const kind = `this ${c.layout.replace(/-/g, ' ')} slide`, last = String([...issue.path].reverse().find((k) => typeof k === 'string') ?? 'items')
  if (issue.origin === 'array' && issue.code === 'too_small') return `${kind} needs at least ${Number(issue.minimum) === 1 ? `one of its ${last}` : `${String(issue.minimum)} ${last}`}`
  if (issue.origin === 'array' && issue.code === 'too_big') return `${kind} holds at most ${String(issue.maximum)} ${last}`
  if (issue.origin === 'string' && issue.code === 'too_big') return `the words for "${last}" are too long (at most ${String(issue.maximum)} letters)`
  // a field the layout cannot show without words (every person on a team slide has a role): said in words, never as the checker's own message
  if ((issue.origin === 'string' && issue.code === 'too_small') || (issue.code === 'invalid_type' && /received undefined/.test(issue.message))) return `${kind} needs words for every "${last}", so it cannot be left empty`
  return `${pathOf(issue.path.map((k) => (typeof k === 'number' ? k : String(k))))}: ${issue.message}`
}

export function applyContentChanges(before: SlideContent, changes: readonly ContentChange[]): ContentChanged {
  if (!changes.length) return { ok: false, why: 'no change was given' }
  const next = JSON.parse(JSON.stringify(before)) as unknown as Record<string, unknown>
  const said: string[] = []
  /** the lists that change, with what happens to the items they had */
  const lists = new Map<string, { steps: Step[]; gone: Set<number>; moves: { from: number; to: number }[]; adds: { item: unknown; at: number | undefined }[] }>()
  /** done last, on the slide as the other changes leave it: a part takes its own changes with it */
  const swaps: { a: Step[]; b: Step[]; keep?: string | undefined }[] = []
  const listAt = (steps: Step[]) => { const k = pathOf(steps); if (!lists.has(k)) lists.set(k, { steps, gone: new Set(), moves: [], adds: [] }); return lists.get(k)! }
  for (const ch of changes) {
    const steps = stepsOf(ch.path)
    if (!steps || steps.some((k) => typeof k === 'string' && NOT_WORDS.has(k))) return { ok: false, why: `"${ch.path}" is not something on this slide that can be changed` }
    if (ch.do === 'set') {
      const holder = get(next, steps.slice(0, -1)), last = steps.at(-1)!, was = get(before, steps)
      if (!holder || typeof holder !== 'object' || (Array.isArray(holder) && (typeof last !== 'number' || last >= holder.length))) return { ok: false, why: `there is no "${ch.path}" on this slide` }
      // a whole list or item is replaced item by item, so nothing in it goes without being named
      if (Array.isArray(was)) return { ok: false, why: `"${ch.path}" is a list: name the items to add, remove, move or set` }
      if (was && typeof was === 'object' && !(ch.to && typeof ch.to === 'object' && !Array.isArray(ch.to))) return { ok: false, why: `"${ch.path}" has several fields: name the one to set` }
      const to = was && typeof was === 'object' ? { ...was, ...(ch.to as object) } : typeof was === 'number' && typeof ch.to === 'string' && ch.to.trim() !== '' && Number.isFinite(Number(ch.to)) ? Number(ch.to) : ch.to
      if (to === null || to === '') { if (Array.isArray(holder)) return { ok: false, why: `"${ch.path}" cannot be empty: remove the item instead` }; delete (holder as Record<Step, unknown>)[last] } else (holder as Record<Step, unknown>)[last] = to
      if (JSON.stringify(was) === JSON.stringify(to)) continue
      const owner = steps.length > 1 && typeof steps.at(-2) === 'number' ? itemName(get(before, steps.slice(0, -1))) : null
      const name = FIELD[String(last)]
      said.push(to === null || to === '' ? `took off ${name ?? `the ${String(last)}`}${owner ? ` of ${q(owner)}` : ''}` : typeof to === 'object' ? `changed ${q(itemName(was))} to ${q(itemName(to))}` : was === undefined ? `added ${name ?? `the ${String(last)}`} ${q(to)}${owner ? ` to ${q(owner)}` : ''}` : name && steps.length === 1 ? `changed ${name} to ${q(to)}` : `changed ${q(was)} to ${q(to)}${owner && owner !== String(was) ? ` (${owner})` : ''}`)
      continue
    }
    if (ch.do === 'swap') {
      const other = stepsOf(ch.with), a = get(before, steps), b = other ? get(before, other) : undefined
      if (!other || other.some((k) => typeof k === 'string' && NOT_WORDS.has(k)) || a === undefined || b === undefined) return { ok: false, why: `there is no "${a === undefined ? ch.path : ch.with}" on this slide` }
      if (JSON.stringify(a) === JSON.stringify(b)) continue
      swaps.push({ a: steps, b: other, keep: ch.keep })
      const name = (x: unknown) => itemName(ch.keep && x && typeof x === 'object' ? { ...x, [ch.keep]: undefined } : x)
      said.push(`swapped ${q(name(a))} and ${q(name(b))}`)
      continue
    }
    if (ch.do === 'add') {
      const list = get(before, steps)
      // (a list the layout has and this slide left out starts here)
      if (list !== undefined && !Array.isArray(list)) return { ok: false, why: `"${ch.path}" is not a list on this slide` }
      listAt(steps).adds.push({ item: ch.item, at: ch.at })
      if (!(typeof ch.item === 'number')) said.push(`added ${q(itemName(ch.item))}`) // (a figure goes with the bar it belongs to)
      continue
    }
    const i = steps.at(-1), list = get(before, steps.slice(0, -1))
    if (typeof i !== 'number' || !Array.isArray(list) || i >= list.length) return { ok: false, why: `there is no "${ch.path}" on this slide` }
    const l = listAt(steps.slice(0, -1))
    if (ch.do === 'remove') { l.gone.add(i); if (typeof list[i] !== 'number') said.push(`removed ${q(itemName(list[i]))}`) }
    // (places are read on the slide AS IT WAS: one item moved twice is two answers for one item, and it came out as that item twice and two others gone)
    else if (l.moves.some((m) => m.from === i)) return { ok: false, why: `${q(itemName(list[i]))} was moved twice: give each item its new place once` }
    else { l.moves.push({ from: i, to: ch.to }); if (typeof list[i] !== 'number') said.push(`moved ${q(itemName(list[i]))} to ${ch.to <= 0 ? 'the start' : ch.to >= list.length - 1 ? 'the end' : `place ${ch.to + 1}`}`) }
  }
  // the lists, deepest first (a list inside an item that itself moves or goes is settled before its item is)
  for (const l of [...lists.values()].sort((a, b) => b.steps.length - a.steps.length)) {
    const holder = get(next, l.steps.slice(0, -1)) as Record<Step, unknown> | undefined
    if (!holder || typeof holder !== 'object') return { ok: false, why: `there is no "${pathOf(l.steps)}" on this slide` }
    const items = (holder[l.steps.at(-1)!] as unknown[] | undefined) ?? []
    const order = arranged(items.length, l)
    holder[l.steps.at(-1)!] = order.map((k) => (typeof k === 'number' ? items[k] : k.item))
    // an icon belongs to its item: it goes where the item goes
    const icons = next['icons'] as { items?: unknown[] } | undefined
    if (l.steps.length === 1 && icons?.items?.length === items.length) icons.items = order.map((k) => (typeof k === 'number' ? icons.items![k] : null))
  }
  for (const { a, b, keep } of swaps) {
    // (places in a list that also loses, gains or moves items are not the places named)
    if ([a, b].some((x) => [...lists.values()].some((l) => x.length > l.steps.length && l.steps.every((k, i) => k === x[i])))) return { ok: false, why: 'items of one list were swapped and also added, removed or moved: name the new places with moves only' }
    const x = get(next, a), y = get(next, b), put = (steps: Step[], v: unknown) => { (get(next, steps.slice(0, -1)) as Record<Step, unknown>)[steps.at(-1)!] = v }
    const stay = (moved: unknown, here: unknown) => (keep && moved && here && typeof moved === 'object' && typeof here === 'object' ? { ...moved, [keep]: (here as Record<string, unknown>)[keep] } : moved)
    put(a, stay(y, x)); put(b, stay(x, y))
    const icons = (next['icons'] as { items?: unknown[] } | undefined)?.items
    const i = iconPlace(before, a), j = iconPlace(before, b)
    if (icons && i !== null && j !== null && i < icons.length && j < icons.length) [icons[i], icons[j]] = [icons[j], icons[i]]
  }
  const parsed = slideContentSchema.safeParse(next)
  if (!parsed.success) return { ok: false, why: plainIssue(before, parsed.error.issues[0] as never) }
  if (!said.length) return { ok: false, why: 'the slide already is like that' }
  return { ok: true, content: parsed.data as SlideContent, lists: [...lists.keys()], said }
}

/** the place of a part's icon among the slide's icons: an item's place in its list, a comparison's left side first */
const iconPlace = (c: SlideContent, steps: Step[]): number | null => (steps.length === 2 && typeof steps[1] === 'number' ? steps[1] : c.layout === 'comparison' && steps.length === 1 ? (steps[0] === 'left' ? 0 : steps[0] === 'right' ? 1 : null) : null)

/** the items there were (by their old place) and the new ones, in their new order */
function arranged(count: number, l: { gone: Set<number>; moves: { from: number; to: number }[]; adds: { item: unknown; at: number | undefined }[] }): (number | { item: unknown })[] {
  const out: (number | { item: unknown })[] = Array.from({ length: count }, (_, i) => i).filter((i) => !l.gone.has(i) && !l.moves.some((m) => m.from === i))
  for (const m of [...l.moves].sort((a, b) => a.to - b.to)) if (!l.gone.has(m.from)) out.splice(Math.max(0, Math.min(m.to, out.length)), 0, m.from)
  for (const a of l.adds) {
    // before the item that has that place now; at the end when none is named, or that item is gone
    const k = a.at === undefined || a.at >= count ? -1 : out.indexOf(a.at)
    if (k < 0) out.push({ item: a.item }); else out.splice(k, 0, { item: a.item })
  }
  return out
}

/** the parts of a slide that say something, for the sentence below */
const SILENT = new Set([...NOT_WORDS, 'speakerNotes', 'imagePrompt', 'imageAlt'])
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const shares = (a: unknown, b: unknown) => { const words = (x: unknown) => (x && typeof x === 'object' ? Object.values(x).filter((v): v is string => typeof v === 'string') : []); return words(a).some((w) => words(b).includes(w)) }

/** which item of a list is which after a change: letter for letter, then by its name, then by a field it kept; what is left on both sides pairs in order when it is as many */
function paired(was: unknown[], now: unknown[]): Map<number, number> {
  const pair = new Map<number, number>(), free = new Set(now.map((_, k) => k))
  const take = (fits: (i: number, k: number) => boolean) => { for (const i of was.keys()) { if (pair.has(i)) continue; const k = [...free].find((x) => fits(i, x)); if (k !== undefined) { pair.set(i, k); free.delete(k) } } }
  const named = (x: unknown) => !!x && typeof x === 'object'
  take((i, k) => i === k && equal(was[i], now[k]))
  take((i, k) => equal(was[i], now[k]))
  take((i, k) => named(was[i]) && itemName(was[i]) === itemName(now[k]))
  take((i, k) => shares(was[i], now[k]))
  if (was.length - pair.size === free.size) take(() => true)
  return pair
}

/**
 * WHAT IS DIFFERENT between a slide before and after, in words ('changed "CEO" to "Chief Executive"', 'added "Meera Shah"'), read from the two contents and never from the request. null when it is a
 * rewrite (more than a few things, or more than half of the slide): "Rewrote the text" says that better.
 */
export function contentDifferences(before: SlideContent, after: SlideContent, most = 4): string[] | null {
  if (before.layout !== after.layout) return null
  const said: string[] = []
  let leaves = 0, changed = 0
  const walk = (a: unknown, b: unknown, key: string, depth: number): void => {
    if (SILENT.has(key) || (a === undefined && b === undefined)) return
    if (Array.isArray(a) || Array.isArray(b)) {
      const was = Array.isArray(a) ? a : [], now = Array.isArray(b) ? b : []
      // two items that exchanged what they hold while each kept its label (the plans of Q1 and Q2, the quarters in order): one change, said so, never "changed Beta to Launch" four times
      if (was.length === now.length && was.length > 1) {
        const lab = (x: unknown) => (x && typeof x === 'object' && typeof (x as Record<string, unknown>)['label'] === 'string' ? (x as Record<string, unknown>)['label'] as string : null)
        const rest = (x: unknown) => { const { label: _l, ...r } = x as Record<string, unknown>; return r }
        const swapped = new Set<number>()
        for (let i = 0; i < was.length; i++) for (let j = i + 1; j < was.length; j++) {
          if (swapped.has(i) || swapped.has(j) || lab(was[i]) === null || lab(was[j]) === null || lab(was[i]) !== lab(now[i]) || lab(was[j]) !== lab(now[j])) continue
          if (!equal(rest(was[i]), rest(was[j])) && equal(rest(was[i]), rest(now[j])) && equal(rest(was[j]), rest(now[i]))) { swapped.add(i).add(j); leaves += 2; changed++; said.push(`swapped what is under ${q(lab(was[i]))} and ${q(lab(was[j]))} (${q(itemName(rest(was[i])))} is now under ${q(lab(was[j]))}; the labels stay in order)`) }
        }
        if (swapped.size) { for (const [i, x] of was.entries()) if (!swapped.has(i)) walk(x, now[i], key, depth + 1); return }
      }
      const pair = paired(was, now)
      // (a chart's figures are said as figures only when one is exchanged for another; a new bar is said by its label)
      const figures = [...was, ...now].every((x) => typeof x === 'number'), kept = [...pair.keys()].sort((x, y) => x - y).map((i) => pair.get(i)!)
      for (const [i, x] of was.entries()) { const k = pair.get(i); if (k !== undefined) walk(x, now[k], key, depth + 1); else { leaves++; changed++; if (!figures) said.push(`removed ${q(itemName(x))}`) } }
      for (const [k, x] of now.entries()) if (!kept.includes(k)) { leaves++; changed++; if (!figures) said.push(`added ${q(itemName(x))}`) }
      if (!figures && kept.some((k, i) => i > 0 && k < kept[i - 1]!)) { changed++; said.push(`changed the order to ${now.map(itemName).join(', ').slice(0, 160)}`) }
      return
    }
    if ((a && typeof a === 'object') || (b && typeof b === 'object')) {
      const x = (a ?? {}) as Record<string, unknown>, y = (b ?? {}) as Record<string, unknown>
      const keys = [...new Set([...Object.keys(x), ...Object.keys(y)])], done = new Set<string>()
      // two parts that changed places are one change, not every word of both
      for (const [i, k] of keys.entries()) for (const m of keys.slice(i + 1)) if (x[k] && typeof x[k] === 'object' && !SILENT.has(k) && !SILENT.has(m) && !equal(x[k], x[m]) && equal(x[k], y[m]) && equal(x[m], y[k])) { done.add(k).add(m); leaves += 2; changed++; said.push(`swapped ${q(itemName(x[k]))} and ${q(itemName(x[m]))}`) }
      for (const k of keys) if (!done.has(k)) walk(x[k], y[k], k, depth + 1)
      return
    }
    leaves++
    if (equal(a, b)) return
    changed++
    const field = depth === 1 ? FIELD[key] : undefined
    said.push(b === undefined ? `took off ${field ?? q(a)}` : a === undefined ? `added ${field ? `${field} ` : ''}${q(b)}` : field ? `changed ${field} to ${q(b)}` : `changed ${q(a)} to ${q(b)}`)
  }
  walk(before, after, '', 0)
  return said.length > 0 && said.length <= most && changed * 2 <= leaves + 1 ? said : null
}
