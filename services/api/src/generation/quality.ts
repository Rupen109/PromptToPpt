import { ALL_SAMPLE_DECKS } from '@prompttoppt/theme'
import type { PromptAnalysis, SlideContent } from '@prompttoppt/validation'
import { figuresNotInSources } from './policy.ts'

/**
 * Stage 6 of docs/AI_GENERATION_PLAN.md — the deterministic quality gate. Everything that must NEVER ship is checked here in code
 * (not trusted to a prompt): invented numbers, template sample text, empty/duplicate slides, uncovered topics.
 * Pure: same input → same issues.
 */
export type IssueKind = 'invented_number' | 'sample_leak' | 'empty' | 'duplicate_title' | 'missing_topic' | 'too_complex'
export interface QualityIssue { slide: number; kind: IssueKind; problem: string }

/** Every string a viewer could read on a slide (speaker notes included — a made-up figure in the notes is still made up). */
export function textOf(c: SlideContent): string[] {
  const out: string[] = []
  const walk = (v: unknown, key = '') => {
    if (typeof v === 'string') { if (!['layout', 'scene', 'chartType', 'imageUrl', 'sourceId', 'locator'].includes(key) && key !== 'imagePrompt') out.push(v) }
    else if (Array.isArray(v)) v.forEach((x) => walk(x, key))
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, k)
  }
  walk(c)
  return out
}

const NUM = /\d[\d,.]*\s?(?:%|[kKmMbB]\b|x\b)?/g
const norm = (t: string) => t.replace(/[,\s]/g, '').toLowerCase()
export const numberTokens = (t: string) => (t.match(NUM) ?? []).map(norm).filter((x) => /\d/.test(x))

/** Numbers the user actually supplied (request, facts, sources). */
const DATA_KINDS = new Set(['chart', 'table', 'metrics', 'big-number', 'funnel', 'data'])
export function allowedNumbers(userTexts: string[]): Set<string> {
  return new Set(userTexts.flatMap(numberTokens))
}

/** A bare small integer (1–12, e.g. "3 steps", "Phase 2") is structure, not a claim. Anything else must come from the user. */
const isStructural = (tok: string) => /^\d{1,2}$/.test(tok) && Number(tok) <= 12

/** Fictional names/places used by our own sample decks. Seeing one in a user's deck means sample copy leaked. */
const SAMPLE_NAMES = ['northwind', 'contoso', 'fabrikam', 'acme corporation', 'priya nair', 'daniel okafor', 'mei tanaka', 'sam reyes', 'orbit 2.0', 'springfield',
  // the templates' own sample decks (packages/theme templates/template-samples.ts)
  'harbourline', 'brightwell logistics', 'fernhill foods', 'tidepool', 'loomly', 'quillstone', 'aldergrove', 'marlowe systems', 'sprout juice', 'volt audio', 'maison ora',
  'larchmont', 'kestrel freight', 'orbitel', 'sprigly', 'ferrovia', 'halo grid', 'hollis & reed', 'brightline payroll', 'clearwater analytics', 'marrow bank', 'talon logistics', 'wildflower tea', 'kiln coffee', 'lumen skincare']
const gram = (t: string, n: number) => { const w = t.toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, ' ').split(/\s+/).filter(Boolean); return new Set(Array.from({ length: Math.max(0, w.length - n + 1) }, (_, i) => w.slice(i, i + n).join(' '))) }
let sampleGrams: Set<string> | null = null
const samples = () => (sampleGrams ??= new Set(ALL_SAMPLE_DECKS.flat().flatMap((s) => textOf(s as SlideContent)).flatMap((t) => [...gram(t, 6)])))

const words = (t: string) => t.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3)
const STOP = new Set(['with', 'that', 'this', 'from', 'about', 'what', 'have', 'your', 'their', 'will', 'into', 'over', 'make', 'cover', 'everything'])

/**
 * A required section named only by its ROLE in any deck (an introduction, a conclusion) is covered by the deck's own opening and closing slides, not by a slide that happens
 * to use that word: a "History" section needs a slide about history, an "Introduction" does not need the word "introduction" (owner trace 2026-12-23: false alarm).
 */
const OPENING_ROLE = /^(?:an?\s+|the\s+)?(?:intro(?:duction)?|overview|background|welcome|about(?: us| the topic)?|agenda|outline|context|opening)$/i
const CLOSING_ROLE = /^(?:an?\s+|the\s+)?(?:conclusions?|summary|recap|closing|wrap[- ]?up|thank you|thanks|q\s?&\s?a|questions)$/i
/** A "fact" that is really an instruction about how the deck should look or read ("Include relevant visuals", "Use simple English") is not material to cover. The analysis prompt keeps these out of facts; this is the second line. */
const STYLE_WISH = /^(?:please\s+)?(?:use|include|add|make|keep|write|with|show)\b.{0,60}\b(?:english|language|visuals?|images?|pictures?|photos?|icons?|short|simple|plain|colou?rful|clear|professional|concise|brief|easy)\b/i
const roleOf = (need: string) => { const t = need.trim().replace(/[.:!]+$/, ''); return OPENING_ROLE.test(t) ? 'opening' : CLOSING_ROLE.test(t) ? 'closing' : null }

/**
 * Does the writing match the reading level the person asked for? ONLY "simple" is checked in code: long sentences or a pile of long words are hard to read for a school student.
 * (Words, not meaning: it catches the clear misses, and the repair pass rewrites the slide with the exact problem named.)
 */
export function readingProblem(texts: string[]): string | null {
  const lines = texts.map((t) => t.trim()).filter((t) => t.split(/\s+/).length >= 4)
  if (!lines.length) return null
  const sentenceWords = lines.flatMap((t) => t.split(/(?<=[.!?])\s+/)).map((s) => s.split(/\s+/).filter(Boolean).length)
  const longest = Math.max(...sentenceWords)
  const all = lines.join(' ').split(/[^\p{L}'-]+/u).filter(Boolean)
  const hard = all.filter((w) => w.length >= 13)
  if (longest > 24) return `a sentence is ${longest} words long; write short sentences of about 12 words`
  if (hard.length >= 3 && hard.length / all.length > 0.08) return `too many long, hard words (${[...new Set(hard)].slice(0, 3).join(', ')}); use plain everyday words`
  return null
}

export interface GateInput { userTexts: string[]; analysis: Pick<PromptAnalysis, 'requiredSections' | 'facts'> & { readingLevel?: PromptAnalysis['readingLevel'] } }

export function checkContents(contents: SlideContent[], input: GateInput): QualityIssue[] {
  const issues: QualityIssue[] = []
  const allowed = allowedNumbers([...input.userTexts, ...(input.analysis.facts ?? [])])
  const userBlob = [...input.userTexts, ...(input.analysis.facts ?? [])].join(' ').toLowerCase()
  const corpus = [...input.userTexts, ...(input.analysis.facts ?? [])].join('\n')
  const seenTitles = new Map<string, number>()

  contents.forEach((c, idx) => {
    const slide = idx + 1
    const texts = textOf(c)
    const blob = texts.join(' \n ')
    const visible = texts.join(' ').trim()
    if (visible.length < 8) issues.push({ slide, kind: 'empty', problem: 'the slide has no readable content' })

    // a DATA slide (chart, table, figure cards, big number…) is checked strictly, its NUMBER fields included: a chart's values are numbers, not words, and were never read here
    // (suite 164 F3, 2026-12-19: a chart of made-up monthly sales passed this gate)
    const bad = [...new Set([...numberTokens(blob).filter((t) => !allowed.has(t) && !isStructural(t)), ...figuresNotInSources(c, corpus)])]
    if (bad.length) issues.push({ slide, kind: 'invented_number', problem: `contains figures the user never gave (${bad.slice(0, 4).join(', ')}); remove them or say it without numbers` })

    const low = blob.toLowerCase()
    const name = SAMPLE_NAMES.find((n) => low.includes(n) && !userBlob.includes(n))
    const sampleGram = !name && [...gram(blob, 6)].some((g) => samples().has(g))
    if (name || sampleGram) issues.push({ slide, kind: 'sample_leak', problem: `uses sample/template wording${name ? ` ("${name}")` : ''}; write it from the user's own details` })

    // only the body is read for plainness: titles and speaker notes may use the topic's own terms
    if (input.analysis.readingLevel === 'simple' && !['title', 'thank-you'].includes(c.layout)) {
      const body = textOf({ ...c, speakerNotes: '', sources: [] } as SlideContent).filter((t) => t !== ('title' in c ? c.title : undefined))
      const why = readingProblem(body)
      if (why) issues.push({ slide, kind: 'too_complex', problem: `the person asked for simple English, but ${why}` })
    }

    const title = ('title' in c && typeof c.title === 'string' ? c.title : '').trim().toLowerCase()
    if (title) { if (seenTitles.has(title)) issues.push({ slide, kind: 'duplicate_title', problem: `same title as slide ${seenTitles.get(title)}` }); else seenTitles.set(title, slide) }
  })

  // coverage: every required section / fact should show up somewhere (≥ half of its meaningful words)
  const deckWords = new Set(contents.flatMap((c) => textOf(c).flatMap(words)))
  for (const need of [...input.analysis.requiredSections, ...(input.analysis.facts ?? [])]) {
    if (STYLE_WISH.test(need.trim()) || (roleOf(need) && contents.length >= 2)) continue // covered by the deck's own opening / closing slides
    const w = words(need).filter((x) => !STOP.has(x))
    if (w.length === 0) continue
    const hit = w.filter((x) => deckWords.has(x) || [...deckWords].some((d) => d.length > 4 && x.length > 4 && (d.startsWith(x.slice(0, 5)) || x.startsWith(d.slice(0, 5))))).length
    if (hit / w.length < 0.5) issues.push({ slide: 0, kind: 'missing_topic', problem: `"${need.slice(0, 80)}" is not covered anywhere in the deck` })
  }
  return issues
}

/** Last-resort deterministic fix for invented numbers the model would not remove: drop the offending bullets (keeps ≥ 1). */
export function stripInventedNumbers(c: SlideContent, allowed: Set<string>, corpus = ''): SlideContent {
  const bad = (t: string) => numberTokens(t).some((x) => !allowed.has(x) && !isStructural(x))
  // a data slide whose figures nobody gave (a chart of made-up values) is never kept with other numbers: it becomes a plain slide with what it says in words, no figures
  if (DATA_KINDS.has(c.layout) && figuresNotInSources(c, corpus).length) {
    const clean = (t: string) => t.replace(NUM, '').replace(/\s+([,.;:)])/g, '$1').replace(/\(\s*\)/g, '').replace(/\s{2,}/g, ' ').trim()
    const words = textOf({ ...c, speakerNotes: '', sources: [] } as SlideContent).filter((t) => t !== ('title' in c ? c.title : undefined) && !/^(bar|line|pie|area|scatter|doughnut)$/.test(t))
    const said = [...new Set(words.filter((t) => !bad(t)).concat(words.filter(bad).map(clean)).filter((t) => t.split(/\s+/).length >= 3).map((t) => t.slice(0, 180)))].slice(0, 4)
    const title = 'title' in c && typeof c.title === 'string' && c.title ? c.title : 'Overview'
    const notes = ('speakerNotes' in c && c.speakerNotes ? c.speakerNotes : '').split(/(?<=[.!?])\s+/).filter((x) => !bad(x)).join(' ')
    return { layout: 'title-body', title: title.slice(0, 90), bullets: said.length ? said : [`${title}: no published figures were given for this`], speakerNotes: notes, sources: 'sources' in c ? c.sources : [] } as SlideContent
  }
  if (c.layout === 'title-body' || c.layout === 'split-image-text') {
    const keep = c.bullets.filter((b) => !bad(b))
    return { ...c, bullets: keep.length ? keep : c.bullets.map((b) => b.replace(NUM, '').replace(/\s{2,}/g, ' ').trim()).filter(Boolean).slice(0, 1) }
  }
  return c
}

/** Slides (1-based) the repair pass should rewrite, with the problems to tell the model. */
export const repairRequests = (issues: QualityIssue[]) =>
  issues.filter((i) => i.slide > 0 && i.kind !== 'duplicate_title').map((i) => ({ slide: i.slide, problem: i.problem }))
