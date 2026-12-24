import { estimateTextHeight, fitFontSize, metricOptsFor, slideTheme, textWidth } from '@prompttoppt/theme'
import type { Presentation, Slide, TextElement, Theme } from '@prompttoppt/validation'

/**
 * One deck, many customers. A deck holds gaps written as {Company} (or {{Company}}); a list holds one row per customer; this file puts a row's words into the gaps.
 * Pure functions, used by the editor (the preview) and the server (the PowerPoint files and each customer's link), so what is previewed is what the customer gets.
 *
 * A gap is matched to a column by NAME: the choice the person made (`mapping`), else the column with the same name. A gap chosen to be left alone (null: the braces
 * are part of the text, a code sample for example) stays as written; a gap nobody matched is blank, because a customer must never read "{Company}".
 */
export interface Gap { /** what the choices are stored under: the name without case, spaces or punctuation */ key: string; /** the name as first written in the deck */ name: string; /** slide numbers (from 1) it is on; empty = only in the title */ slides: number[] }
export type GapMapping = Record<string, string | null>
export interface PersonaliseProblem { kind: 'empty' | 'unmatched' | 'too_long'; /** the gap's name */ gap: string; /** slide number, from 1 (0 = the title) */ slide: number }

const GAP = /\{\{\s*(\p{L}[\p{L}\p{M}\p{N} _.&'’/-]{0,39}?)\s*\}\}|\{\s*(\p{L}[\p{L}\p{M}\p{N} _.&'’/-]{0,39}?)\s*\}/gu
export const gapKey = (name: string) => name.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '')
interface Hit { at: number; end: number; name: string; key: string }
const hits = (text: string): Hit[] => (text.includes('{') ? [...text.matchAll(GAP)].map((m) => { const name = (m[1] ?? m[2])!; return { at: m.index, end: m.index + m[0].length, name, key: gapKey(name) } }) : [])

/** every text of a slide a person reads: text boxes, tables, chart words, diagram steps, picture descriptions, speaker notes. Web addresses and figures are not texts. */
function textsOf(s: Slide): string[] {
  const out: string[] = [s.speakerNotes ?? '']
  for (const e of s.elements) {
    if (e.type === 'text') for (const p of e.paragraphs) out.push(p.runs.map((r) => r.text).join(''))
    else if (e.type === 'table') out.push(...e.header, ...e.rows.flat())
    else if (e.type === 'chart') out.push(...e.labels, ...e.series.map((x) => x.name), e.axisTitles?.category ?? '', e.axisTitles?.value ?? '')
    else if (e.type === 'diagram') for (const n of e.nodes) out.push(n.label, n.detail ?? '')
    else if (e.type === 'image') out.push(e.alt)
  }
  return out
}

/** The gaps of a deck, in the order they are met. */
export function gapsIn(doc: Pick<Presentation, 'title' | 'slides'>): Gap[] {
  const found = new Map<string, Gap>()
  const add = (text: string, slide: number) => {
    for (const h of hits(text)) {
      const g = found.get(h.key) ?? { key: h.key, name: h.name, slides: [] }
      if (slide > 0 && !g.slides.includes(slide)) g.slides.push(slide)
      found.set(h.key, g)
    }
  }
  add(doc.title, 0)
  doc.slides.forEach((s, i) => textsOf(s).forEach((t) => add(t, i + 1)))
  return [...found.values()]
}

/** Which column fills a gap: its position, null = leave the text as written, undefined = nobody has matched it. */
export function columnFor(key: string, columns: readonly string[], mapping: GapMapping): number | null | undefined {
  if (Object.hasOwn(mapping, key)) {
    const chosen = mapping[key]!
    if (chosen === null) return null
    const i = columns.indexOf(chosen)
    if (i >= 0) return i // a chosen column that is no longer in the list falls through to the same-name rule
  }
  const same = columns.findIndex((c) => gapKey(c) === key)
  return same >= 0 ? same : undefined
}

/** a stretch of a text and the words put in its place */
interface Cut { at: number; end: number; put: string }
type Cutter = (text: string) => Cut[]
const cutText = (text: string, cuts: readonly Cut[]): string => { let s = '', from = 0; for (const w of cuts) { s += text.slice(from, w.at) + w.put; from = w.end } return s + text.slice(from) }

type Paragraph = TextElement['paragraphs'][number]
/** What is replaced may be split over several runs (half of it was made bold): the new words take the look of the run it starts in. */
function cutParagraph(p: Paragraph, cutter: Cutter): Paragraph {
  const cuts = cutter(p.runs.map((r) => r.text).join(''))
  if (cuts.length === 0) return p
  let start = 0
  const runs = p.runs.map((r) => {
    const from = start, to = (start += r.text.length)
    let text = '', at = from
    for (const w of cuts) {
      if (w.end <= from || w.at >= to) continue
      text += r.text.slice(at - from, Math.max(w.at, from) - from)
      if (w.at >= from) text += w.put
      at = Math.min(w.end, to)
    }
    return { ...r, text: text + r.text.slice(at - from) }
  })
  const kept = runs.filter((r) => r.text !== '')
  return { ...p, runs: kept.length ? kept : [runs[0]!] }
}

/** The slide with every text in `textsOf` put through `cutter`. A slide, and a text box, with nothing to replace is the same object. */
function rewrite(s: Slide, cutter: Cutter): Slide {
  if (!textsOf(s).some((t) => cutter(t).length > 0)) return s
  const put = (t: string, max = Infinity) => { const cuts = cutter(t); return cuts.length ? cutText(t, cuts).slice(0, max) : t }
  const elements = s.elements.map((e): Slide['elements'][number] => {
    if (e.type === 'text') { const paragraphs = e.paragraphs.map((p) => cutParagraph(p, cutter)); return paragraphs.every((p, k) => p === e.paragraphs[k]) ? e : { ...e, paragraphs } }
    if (e.type === 'table') return { ...e, header: e.header.map((t) => put(t)), rows: e.rows.map((r) => r.map((t) => put(t))) }
    if (e.type === 'chart') return { ...e, labels: e.labels.map((t) => put(t)), series: e.series.map((x) => ({ ...x, name: put(x.name) })), ...(e.axisTitles ? { axisTitles: { ...(e.axisTitles.category ? { category: put(e.axisTitles.category, 60) } : {}), ...(e.axisTitles.value ? { value: put(e.axisTitles.value, 60) } : {}) } } : {}) }
    if (e.type === 'diagram') return { ...e, nodes: e.nodes.map((x) => ({ ...x, label: put(x.label, 80), ...(x.detail !== undefined ? { detail: put(x.detail, 160) } : {}) })) }
    if (e.type === 'image') return { ...e, alt: put(e.alt, 300) }
    return e
  })
  return { ...s, elements, speakerNotes: put(s.speakerNotes ?? '', 5000) }
}

/** What replaces each gap of a text. An empty value takes a space with it, so "Dear {Name}, hello" never reads "Dear , hello". `of` answers null for a gap left as written. */
const fills = (of: (key: string) => string | null): Cutter => (text) => {
  const out: Cut[] = []
  for (const h of hits(text)) {
    const put = of(h.key)
    if (put === null) continue
    let { at, end } = h
    if (put === '') {
      if (at > 0 && /\s/.test(text[at - 1]!) && (end >= text.length || /[\s,.;:!?)]/.test(text[end]!))) at--
      else if (at === 0 && /\s/.test(text[end] ?? '')) end++
      at = Math.max(at, out.at(-1)?.end ?? 0)
    }
    out.push({ at, end, put })
  }
  return out
}

const WORD = /[\p{L}\p{M}\p{N}]/u
/**
 * Turns words of the deck into a gap: every "Acme" becomes "{Company}", so a deck written for one customer can be made for all of them. Whole words only ("Acme" in
 * "Acmetron" stays), exactly as typed. Gives the slides that changed and how many times the words were found.
 */
export function wordsToGap(doc: Pick<Presentation, 'title' | 'slides'>, phrase: string, name: string): { title: string; slides: { index: number; slide: Slide }[]; found: number } {
  const find = phrase.trim(), put = `{${name}}`
  const cutter: Cutter = (text) => {
    const out: Cut[] = []
    const gaps = hits(text)
    for (let at = find ? text.indexOf(find) : -1; at >= 0; at = text.indexOf(find, at + find.length)) {
      const end = at + find.length
      if (WORD.test(find[0]!) && WORD.test(text[at - 1] ?? '') || WORD.test(find.at(-1)!) && WORD.test(text[end] ?? '')) continue
      if (!gaps.some((g) => at < g.end && end > g.at)) out.push({ at, end, put }) // (not inside a gap that is already there)
    }
    return out
  }
  const found = [doc.title, ...doc.slides.flatMap(textsOf)].reduce((n, t) => n + cutter(t).length, 0)
  return { title: cutText(doc.title, cutter(doc.title)).slice(0, 200), found, slides: doc.slides.flatMap((s, index) => { const slide = rewrite(s, cutter); return slide === s ? [] : [{ index, slide }] }) }
}

const words = (e: Pick<TextElement, 'paragraphs'>) => e.paragraphs.flatMap((p) => p.runs.map((r) => r.text).join('').split(/\s+/))
/** letters are never made smaller than this share of the size chosen for them, nor (for reading text) under a readable size */
const SMALLEST = 0.6, READABLE_PX = 22

/** The box with its new words, in the largest size (up to its own) that still fits; `fits` = false when even the smallest allowed size does not. */
function refit(before: TextElement, after: TextElement, theme: Theme): { el: TextElement; fits: boolean } {
  const o = metricOptsFor(before, theme)
  // a box whose own words already stood outside it, or broke in the middle of a word, is measured against that and not made worse
  const room = Math.max(before.height * 1.02, estimateTextHeight(before.paragraphs, before.fontSize, before.width, o))
  const widest = (e: TextElement, size: number) => Math.max(0, ...words(e).map((w) => textWidth(w, size, o)))
  const across = Math.max(before.width, widest(before, before.fontSize))
  const ok = (size: number) => estimateTextHeight(after.paragraphs, size, after.width, o) <= room && widest(after, size) <= across
  if (ok(before.fontSize)) return { el: after, fits: true }
  const min = Math.min(before.fontSize, Math.max(Math.ceil(before.fontSize * SMALLEST), READABLE_PX))
  let size = fitFontSize(after.paragraphs, after.width, room, before.fontSize, min, o)
  while (size > min && !ok(size)) size = Math.max(min, size - 2)
  return { el: { ...after, fontSize: size }, fits: ok(size) }
}

/**
 * The deck for one customer. `columns` and `values` are the list's column names and this customer's cells, in the same order.
 * The deck given is not changed; slides without a gap are the same objects, so a preview redraws only what differs.
 */
export function personalise(doc: Presentation, columns: readonly string[], values: readonly string[], mapping: GapMapping = {}): { doc: Presentation; problems: PersonaliseProblem[] } {
  const valueOf = (key: string): string | null | undefined => { const c = columnFor(key, columns, mapping); return typeof c === 'number' ? (values[c] ?? '').trim() : c }
  const cutter = fills((key) => { const v = valueOf(key); return v === undefined ? '' : v })
  const problems: PersonaliseProblem[] = []
  const report = (slide: number, texts: string[]) => {
    const met = new Map(texts.flatMap(hits).map((h) => [h.key, h.name]))
    for (const [key, gap] of met) { const v = valueOf(key); if (v === undefined) problems.push({ kind: 'unmatched', gap, slide }); else if (v === '') problems.push({ kind: 'empty', gap, slide }) }
  }
  report(0, [doc.title])
  const slides = doc.slides.map((s, i): Slide => {
    const filled = rewrite(s, cutter)
    report(i + 1, textsOf(s))
    if (filled === s) return s
    const theme = slideTheme(doc.theme, s)
    const long = new Set<string>()
    const elements = filled.elements.map((e, k) => {
      const before = s.elements[k]!
      if (e === before || e.type !== 'text' || before.type !== 'text') return e
      // a line that held only a gap with no value goes away (an empty bullet would be left), unless it is the only line
      const lines = e.paragraphs.filter((p, n) => p === before.paragraphs[n] || p.runs.some((r) => r.text.trim() !== ''))
      const { el, fits } = refit(before, { ...e, paragraphs: lines.length ? lines : [e.paragraphs[0]!] }, theme)
      // of the gaps in a box that does not fit, the one with the longest words is the cell to shorten
      if (!fits) long.add(before.paragraphs.flatMap((p) => hits(p.runs.map((r) => r.text).join(''))).sort((a, b) => (valueOf(b.key) ?? '').length - (valueOf(a.key) ?? '').length)[0]!.name)
      return el
    })
    for (const gap of long) problems.push({ kind: 'too_long', gap, slide: i + 1 })
    return { ...filled, elements }
  })
  return { doc: { ...doc, title: cutText(doc.title, cutter(doc.title)).trim().slice(0, 200) || 'Presentation', slides }, problems }
}
