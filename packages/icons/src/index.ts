/**
 * Icons and stickers for slides (docs/ICONS.md): what exists, how to find one by its words, and the icon element that draws it.
 * Three kinds: `line` (lucide, ISC: a drawing in the deck's colours), `3d` (3dicons v1, CC0: a picture in one of four looks), `sticker` (Fluent Emoji 3D, MIT: a picture).
 * The catalogues are big (about 650 KB of JSON): the editor loads this module only when its icon panel opens; slides never need it to be drawn (an icon element carries its drawing or its picture).
 */
import line from './data/line.json'
import stickers from './data/stickers.json'
import { CONCEPTS, type Concept } from './concepts'
import { THREE_D, THREE_D_BY_ID } from './three-d'
import { iconPictureUrl, type IconKind, type Look3d } from './urls'

export { CONCEPTS, type Concept } from './concepts'

export { THREE_D, type ThreeD } from './three-d'
export { ICON_ART_VERSION, LOOKS_3D, LOOK_3D_LABEL, iconPictureUrl, type IconKind, type Look3d } from './urls'

export type IconPart = [tag: 'path' | 'circle' | 'rect' | 'line' | 'polyline' | 'polygon' | 'ellipse', attrs: Record<string, string | number>]

const LINE = line as unknown as Record<string, [string[], IconPart[]]>
export interface Sticker { id: string; name: string; group: string; glyph: string; words: string[] }
export const STICKERS = stickers as Sticker[]
const STICKER_BY_ID = new Map(STICKERS.map((s) => [s.id, s]))
/** the groups in the order the picker shows them */
export const STICKER_GROUPS = ['Smileys & Emotion', 'People & Body', 'Animals & Nature', 'Food & Drink', 'Travel & Places', 'Activities', 'Objects', 'Symbols'] as const

export const LINE_NAMES: string[] = Object.keys(LINE)

/** one icon or sticker as the picker and the planners see it */
export interface IconRef { kind: IconKind; id: string; title: string }

export const lineDrawing = (name: string): IconPart[] | undefined => LINE[name]?.[1]
export const hasIcon = (kind: IconKind, id: string): boolean => (kind === 'line' ? id in LINE : kind === '3d' ? THREE_D_BY_ID.has(id) : STICKER_BY_ID.has(id))
export const iconTitle = (kind: IconKind, id: string): string => (kind === 'line' ? id.replace(/-/g, ' ') : kind === '3d' ? THREE_D_BY_ID.get(id)?.title ?? id : STICKER_BY_ID.get(id)?.name ?? id)

/* ---------- words ---------- */
const STOP = new Set('a an and are as at be by for from has have in into is it its of on or our the their this to was we were will with your you add put make icon icons sticker stickers emoji 3d three line picture symbol each every point points slide please some'.split(' '))
/** "Growing revenues" -> ["growing", "grow", "revenues", "revenue"]: lower case, no stop words, with simple plural and -ing forms so "launches" finds "launch" */
export function wordsOf(text: string): string[] {
  const out: string[] = []
  for (const w of text.toLowerCase().replace(/[^a-z0-9& -]+/g, ' ').split(/\s+/)) {
    if (w.length < 2 || STOP.has(w)) continue
    out.push(w)
    if (w.length > 4 && w.endsWith('ies')) out.push(`${w.slice(0, -3)}y`)
    else if (w.length > 4 && /(ches|shes|xes|sses)$/.test(w)) out.push(w.slice(0, -2))
    else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) out.push(w.slice(0, -1))
    if (w.length > 5 && w.endsWith('ing')) { out.push(w.slice(0, -3)); out.push(`${w.slice(0, -3)}e`) }
    if (w.length > 4 && w.endsWith('ed')) { out.push(w.slice(0, -2)); out.push(w.slice(0, -1)) }
  }
  return [...new Set(out)]
}

/** stickers as an emoji keyboard shows them: by group (smileys first), then in Unicode order inside a group */
const stickerOrder = (a: Sticker, b: Sticker) => (STICKER_GROUPS as readonly string[]).indexOf(a.group) - (STICKER_GROUPS as readonly string[]).indexOf(b.group) || (a.glyph.codePointAt(0) ?? 0) - (b.glyph.codePointAt(0) ?? 0) || a.id.localeCompare(b.id)

interface Entry { ref: IconRef; name: string; words: string[] }
let cache: Partial<Record<IconKind, Entry[]>> = {}
function entries(kind: IconKind): Entry[] {
  const hit = cache[kind]
  if (hit) return hit
  const list: Entry[] = kind === 'line'
    ? LINE_NAMES.map((n) => ({ ref: { kind, id: n, title: n.replace(/-/g, ' ') }, name: n.replace(/-/g, ' '), words: LINE[n]![0].map((w) => w.toLowerCase()) }))
    : kind === '3d'
      ? THREE_D.map((x) => ({ ref: { kind, id: x.id, title: x.title }, name: x.title.toLowerCase(), words: x.words }))
      : [...STICKERS].sort(stickerOrder).map((s) => ({ ref: { kind, id: s.id, title: s.name }, name: s.name, words: s.words }))
  cache = { ...cache, [kind]: list }
  return list
}

/**
 * How well one icon fits these words. A whole name or a listed phrase found in the text counts most ("light bulb", "thumbs up"), then single words. The FIRST listed words of a 3D
 * subject are what it is (rocket), the later ones what it stands for (growth), so an earlier word counts a little more.
 */
function score(e: Entry, text: string, words: string[]): number {
  if (!words.length) return 0
  const padded = ` ${text.toLowerCase().replace(/[^a-z0-9& ]+/g, ' ').replace(/\s+/g, ' ')} `
  let s = 0
  if (padded.includes(` ${e.name} `)) s += 12
  const nameWords = e.name.split(' ')
  for (const w of words) if (nameWords.includes(w)) s += 5
  e.words.forEach((p, i) => {
    const early = i < 3 ? 1.5 : 0
    if (p.includes(' ')) { if (padded.includes(` ${p} `)) s += 7 + early }
    else if (words.includes(p)) s += 4 + early
  })
  return s
}

const picksOf = (cp: Concept, kind: IconKind): string[] => (kind === 'line' ? cp.line : kind === '3d' ? cp.d3 : cp.st)
const padOf = (text: string) => ` ${text.toLowerCase().replace(/[^a-z0-9&@ -]+/g, ' ').replace(/\s+/g, ' ')} `

/** the idea these words are about (concepts.ts), and where in the words it was first named: a phrase counts more than one word; on a tie the idea named first wins */
export function conceptOf(text: string): Concept | null {
  const padded = padOf(text)
  const words = new Set(wordsOf(text))
  let best: { cp: Concept; s: number; at: number } | null = null
  for (const cp of CONCEPTS) {
    let s = 0, at = Infinity
    for (const w of cp.w) {
      const i = padded.indexOf(` ${w} `)
      if (w.includes(' ') || w.includes('-')) { if (i >= 0) { s += 6; at = Math.min(at, i) } }
      else if (words.has(w)) { s += 4; at = Math.min(at, i >= 0 ? i : padded.length) }
    }
    if (s > 0 && (!best || s > best.s || (s === best.s && at < best.at))) best = { cp, s, at }
  }
  return best?.cp ?? null
}

/** the icons whose words match, best first (the picker's search box); the icons of an idea the search names come first ("growth" finds the rising chart) */
export function searchIcons(query: string, kind: IconKind, limit = 120): IconRef[] {
  const q = query.trim().toLowerCase()
  if (!q) {
    // nothing typed: the icons business slides use most (every idea's picks) first, then the rest of the set
    const common = [...new Set(CONCEPTS.flatMap((cp) => picksOf(cp, kind)))]
    const at = new Map(common.map((id, i) => [id, i]))
    const all = entries(kind)
    return [...all.filter((e) => at.has(e.ref.id)).sort((a, b) => at.get(a.ref.id)! - at.get(b.ref.id)!), ...all.filter((e) => !at.has(e.ref.id))].slice(0, limit).map((e) => e.ref)
  }
  const words = wordsOf(q)
  const cp = conceptOf(q)
  const first = cp ? picksOf(cp, kind) : []
  const scored = entries(kind).map((e) => {
    let s = score(e, q, words)
    if (e.name.startsWith(q)) s += 6
    else if (q.length >= 3 && (e.name.includes(q) || e.words.some((w) => w.startsWith(q)))) s += 3
    const k = first.indexOf(e.ref.id)
    if (k >= 0) s += 30 - k
    return { e, s }
  }).filter((x) => x.s > 0)
  scored.sort((a, b) => b.s - a.s || a.e.name.length - b.e.name.length)
  return scored.slice(0, limit).map((x) => x.e.ref)
}

/**
 * The icon that best stands for some words ("Reduce churn with better onboarding", or a subject the model named: "growth"). Code chooses from what exists, so an icon that does not exist
 * can never be placed. First the IDEA the words name (concepts.ts: "cut costs" is a piggy bank, not scissors), then the sets' own words for a plain subject ("a guitar"). `avoid`: icons
 * already used nearby (a second pick of the same idea is taken when there is one). `null` when nothing fits well enough: the caller says so instead of placing a random picture.
 */
export function pickIcon(text: string, kind: IconKind, o: { avoid?: ReadonlySet<string> } = {}): IconRef | null {
  const words = wordsOf(text)
  // a thing named outright ("a guitar", "light bulb") is that thing; an idea only when no icon is called by those very words
  let best: { e: Entry; s: number } | null = null
  for (const e of entries(kind)) {
    const s = score(e, text, words) - (o.avoid?.has(e.ref.id) ? 3 : 0)
    if (s > (best?.s ?? 0) || (best && s === best.s && e.name.length < best.e.name.length)) best = { e, s }
  }
  const named = best && padOf(text).includes(` ${best.e.name} `) && best.e.name.length >= 3 ? best.e.ref : null
  if (named && words.every((w) => best!.e.name.split(' ').some((n) => n.startsWith(w) || w.startsWith(n)))) return named // every word is the thing's own name: "a guitar", not "expand into Europe"
  const cp = conceptOf(text)
  if (cp) {
    const ids = picksOf(cp, kind).filter((id) => hasIcon(kind, id))
    const id = ids.find((x) => !o.avoid?.has(x)) ?? ids[0]
    if (id) return { kind, id, title: iconTitle(kind, id) }
  }
  if (named) return named
  return best && best.s >= 8 ? best.e.ref : null // the sets' own words alone: only a clear match (two words, or a phrase), never "cut" -> "cut of meat"
}


/** what an icon element carries for one icon (the box, colour and animation are the caller's) */
export function iconFields(kind: IconKind, id: string, o: { look?: Look3d; base?: string } = {}): { kind: IconKind; name: string; draw?: IconPart[]; look?: Look3d; src?: string; alt: string } | null {
  if (!hasIcon(kind, id)) return null
  const alt = iconTitle(kind, id)
  if (kind === 'line') return { kind, name: id, draw: lineDrawing(id)!, alt }
  if (kind === '3d') { const look = o.look ?? 'color'; return { kind, name: id, look, src: iconPictureUrl('3d', id, look, o.base), alt } }
  return { kind, name: id, src: iconPictureUrl('sticker', id, 'color', o.base), alt }
}

/** the same subject in another kind ("make the icons 3D"): by the icon's own name and words; null when that kind has nothing for it */
export function sameSubject(kind: IconKind, id: string, to: IconKind): IconRef | null {
  if (kind === to) return hasIcon(kind, id) ? { kind, id, title: iconTitle(kind, id) } : null
  const e = entries(kind).find((x) => x.ref.id === id)
  if (!e) return null
  return pickIcon(`${e.name} ${e.words.slice(0, 4).join(' ')}`, to)
}
