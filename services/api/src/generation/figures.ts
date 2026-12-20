import { z } from 'zod'
import type { PromptAnalysis, SlideContent } from '@prompttoppt/validation'
import { neutralise } from '../ai/prompts.ts'
import { searchWikipedia } from '../research/wikipedia.ts'
import { fromText } from '../sources/extract.ts'
import { saveSource } from '../sources/store.ts'
import { loadSources } from './sources.ts'

/**
 * FIGURES FOR THE CHARTS A REQUEST ASKS FOR (owner bug report and decisions, 2026-12-19; docs/CHARTS_NEED_REAL_FIGURES.md).
 * "…latest revenue, profit and loss, and Blinkit growth with clear charts" gave a deck with no chart and no word why: a chart may only show real figures, and none were
 * given, so the chart slides were turned into text in silence (generation/policy.ts). Now, before the deck is built:
 *  1. the figures the person wants charted (analysis.figures.about) are looked for in what they gave (the request, attached files);
 *  2. what is missing is looked up on Wikipedia, FREE and on every plan (an article's infobox holds its key figures: research/wikipedia.ts), saved as the deck's sources;
 *  3. ONE fast model call says which wanted figures those texts really contain, QUOTING them; code keeps a figure only when its quote is in that source and its number is in
 *     the quote (a model cannot add a figure);
 *  4. what is still missing is said: the create screen offers Gold and Premium a web search at its price (only on their click), and the deck notes what was left out.
 */

export interface FigureSource { id: string; title: string; url: string | null }
export interface FoundFigure { label: string; value: string; period?: string | undefined; sourceId: string; /** the source's own words that hold it (checked: re-checked when the deck is built) */ quote: string }
export interface FiguresReport {
  /** the request asks for charts of figures */
  needed: boolean
  /** each wanted set of figures with what was found for it (verified against its source) */
  found: { about: string; figures: FoundFigure[] }[]
  /** the wanted sets with no figure found anywhere */
  missing: string[]
  /** sources the figures come from (the free lookup's pages included): the deck is built from these */
  sources: FigureSource[]
}

/** what the check call answers: for each wanted set, the figures with the exact words of the source they come from */
export const figuresCheckOutput = z.object({
  wanted: z.array(z.object({
    about: z.string().max(160),
    figures: z.array(z.object({ label: z.string().max(120), value: z.string().max(60), period: z.string().max(40).optional(), source: z.string().max(40), quote: z.string().max(400) })).max(12).default([]),
  })).max(8),
})
export type FiguresCheck = z.infer<typeof figuresCheckOutput>

export function figuresCheckPrompt(wanted: string[], texts: { id: string; title: string; text: string }[]) {
  return {
    system: `[task:figures_check]
You find FIGURES in the texts below for each set of figures a person wants charted. Report only figures that are written in a text: never estimate, never compute, never use what you know.
For each wanted set give the figures you found, each with: "label" (what it is, short), "value" (as written, with its unit or currency), "period" (the year or quarter it is for, when the text says), "source" (the id of the text), "quote" (the exact words of that text that contain the figure, copied character for character, at most a sentence).
A wanted set with nothing in the texts gets "figures": [].
Return JSON: {"wanted": [{"about": "<the wanted set, as given>", "figures": [...]}]}`,
    prompt: [`<wanted>\n${wanted.map((w) => `- ${neutralise(w)}`).join('\n')}\n</wanted>`, ...texts.map((t) => `<text id="${t.id}" title="${neutralise(t.title).replace(/"/g, "'")}">\n${neutralise(t.text).slice(0, 7000)}\n</text>`)].join('\n'),
  }
}

// formatting is not wording: a web brief is markdown ("revenue of **₹75 crore**", "### Revenue", "[1]") and the check call quotes the words without the marks (live check
// 2026-12-20: every figure of a found web search was dropped and the person was told "not found"). Both sides lose the marks; the words must still match exactly.
const squash = (s: string) => s.toLowerCase().replace(/\[\d{1,3}\]/g, '').replace(/[*`#]+|(?<![\p{L}\p{N}])_+|_+(?![\p{L}\p{N}])/gu, '').replace(/[\s ]+/g, ' ').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').trim()
const digitsOf = (s: string) => (s.match(/\d+(?:[.,]\d+)*/g) ?? []).map((d) => d.replace(/,/g, ''))

/**
 * The check call's answer kept only where it is TRUE: the quote is in the text it names and the figure's number is in the quote. Pure (tested).
 * A wanted set is found when at least one of its figures stands.
 */
export function verifyFigures(answer: FiguresCheck, wanted: string[], texts: { id: string; text: string }[]): { found: FiguresReport['found']; missing: string[] } {
  const byId = new Map(texts.map((t) => [t.id, squash(t.text)]))
  const found: FiguresReport['found'] = []
  const missing: string[] = []
  for (const about of wanted) {
    const row = answer.wanted.find((w) => squash(w.about) === squash(about)) ?? answer.wanted[wanted.indexOf(about)]
    const figures = (row?.figures ?? []).filter((f) => {
      const text = byId.get(f.source)
      const quote = squash(f.quote)
      if (!text || quote.length < 4 || !text.includes(quote)) return false
      const nums = digitsOf(f.value)
      return nums.length > 0 && nums.every((n) => digitsOf(f.quote).includes(n))
    }).map((f) => ({ label: f.label, value: f.value, ...(f.period ? { period: f.period } : {}), sourceId: f.source, quote: f.quote }))
    if (figures.length) found.push({ about, figures }); else missing.push(about)
  }
  return { found, missing }
}

/** The plain sentence for the deck about the charts that could not be made (shown when the deck opens; never a silent drop). */
export function missingFiguresNote(missing: string[]): string | null {
  if (!missing.length) return null
  const list = missing.length === 1 ? missing[0] : `${missing.slice(0, -1).join(', ')} and ${missing.at(-1)}`
  return `No chart for ${list}: no published figures were found in what you gave or on Wikipedia, and charts only show real figures. Attach a file or paste the figures to add ${missing.length === 1 ? 'it' : 'them'}.`
}

type Run = <T>(input: { route: 'fast'; requestType: 'figures_check'; system: string; prompt: string; schema: z.ZodType<T>; maxOutputTokens?: number; thinkingBudget?: number }) => Promise<T>

/**
 * Looks for the figures a request wants charted: in what the person gave, then (when `lookup`) on Wikipedia for each subject, free. One small check call; the Wikipedia pages
 * that were read are saved as the person's sources (the deck is then built from them and cites them).
 */
export async function findFigures(i: { userId: string; prompt: string; analysis: Pick<PromptAnalysis, 'figures' | 'language' | 'topic'>; sourceIds: string[]; lookup: boolean; run: Run }): Promise<FiguresReport> {
  const want = i.analysis.figures
  if (!want?.charts || !want.about.length) return { needed: false, found: [], missing: [], sources: [] }
  const given = await loadSources(i.userId, i.sourceIds)
  const sources: FigureSource[] = given.map((s) => ({ id: s.id, title: s.title, url: s.url ?? null }))
  const texts = [{ id: 'request', title: 'The request', text: i.prompt }, ...given.map((s) => ({ id: s.id, title: s.title, text: s.text }))]
  if (i.lookup) {
    // one article per subject (the subjects the person named; else the deck's topic): the best match is the article about it
    const subjects = (want.subjects.length ? want.subjects : [i.analysis.topic]).slice(0, 3)
    const pages = (await Promise.all(subjects.map((s) => searchWikipedia(s, i.analysis.language, 1).catch(() => [])))).flat()
    const seen = new Set<string>()
    for (const pg of pages) {
      if (seen.has(pg.url) || given.some((g) => g.url === pg.url)) continue
      seen.add(pg.url)
      const saved = await saveSource(i.userId, 'url', fromText(pg.title, pg.text), pg.url).catch(() => null)
      if (!saved) continue
      sources.push({ id: saved.id, title: pg.title, url: pg.url })
      texts.push({ id: saved.id, title: pg.title, text: pg.text })
    }
  }
  const wanted = want.about.slice(0, 6)
  let answer: FiguresCheck = { wanted: [] }
  try { answer = await i.run({ route: 'fast', requestType: 'figures_check', ...figuresCheckPrompt(wanted, texts), schema: figuresCheckOutput, maxOutputTokens: 1500, thinkingBudget: 0 }) } catch { /* nothing verified: every wanted set is missing, and that is said */ }
  const { found, missing } = verifyFigures(answer, wanted, texts)
  // only the sources a figure was found in are the deck's material (a page that held nothing for the charts would only add noise)
  const used = new Set(found.flatMap((f) => f.figures.map((x) => x.sourceId)))
  return { needed: true, found, missing, sources: sources.filter((s) => used.has(s.id) || i.sourceIds.includes(s.id)) }
}

/**
 * The figures a job was given, kept only where their quote is still in their source (the request or a source the person owns, loaded on the server): what the browser sends
 * is never trusted for a figure on a slide. Pure (tested).
 */
export function recheckFigures(found: FiguresReport['found'], texts: { id: string; text: string }[]): FiguresReport['found'] {
  const byId = new Map(texts.map((t) => [t.id, squash(t.text)]))
  return found.map((set) => ({ about: set.about, figures: set.figures.filter((f) => {
    const text = byId.get(f.sourceId), quote = squash(f.quote)
    const nums = digitsOf(f.value)
    return !!text && quote.length >= 4 && text.includes(quote) && nums.length > 0 && nums.every((n) => digitsOf(f.quote).includes(n))
  }) })).filter((set) => set.figures.length > 0)
}

/** "₹20,243 crore" → 20243 in "₹ crore"; "US$2.2 billion" → 2.2 in "US$ billion"; "14%" → 14 in "%". null when the value has no single readable number. */
export function numberOf(value: string): { n: number; unit: string } | null {
  const m = /^(.*?)(-?\d[\d,]*(?:\.\d+)?)\s*(.*)$/.exec(value.trim())
  if (!m) return null
  const n = Number(m[2]!.replace(/,/g, ''))
  if (!Number.isFinite(n)) return null
  const unit = `${m[1]!.trim()} ${m[3]!.replace(/[()]/g, '').trim()}`.trim()
  return { n, unit }
}

const SPECIAL = new Set(['title', 'thank-you', 'section-divider', 'agenda', 'quote'])
/** a figure for a card (at most 16 letters there): as written when it fits, else its number with the unit moved to the label. A figure is never cut short. */
export function cardValue(value: string, label: string): { value: string; label: string } | null {
  if (value.length <= 16) return { value, label }
  const x = numberOf(value)
  const n = x ? String(x.n) : ''
  if (!x || n.length > 16) return null
  return { value: n, label: `${label}, ${x.unit}`.trim() }
}
const FILLER = new Set(['the', 'and', 'for', 'with', 'from', 'into', 'over', 'its', 'our', 'your', 'their', 'this', 'that', 'year', 'latest', 'last', 'current', 'clear', 'chart', 'charts', 'graph', 'graphs', 'figures', 'data'])
const words = (s: string) => new Set((s.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []).filter((w) => !FILLER.has(w)))
const titleOfContent = (c: SlideContent) => ('title' in c && typeof c.title === 'string' ? c.title : '')

/**
 * PUTS THE ASKED-FOR CHARTS ON THE SLIDES, by code (owner bug report 2026-12-19: the request asked for charts, the figures were found, and the deck still had none because
 * the model chose text layouts). Each set of figures goes on the content slide whose title shares words with it (never the cover, an agenda, a section page or the
 * closing); when no slide is about it, a new slide is added before the closing one, so no other topic's slide is lost:
 *  - two or more figures in one unit → a bar chart of exactly those figures;
 *  - figures in different units → figure cards (two to four);
 *  - one figure → a big number;
 * the slide keeps its title; the source of the figures is said on the slide and in the speaker notes. A chart, figure-card or big-number slide that already shows all of
 * a set's figures is left as it is. Returns the new contents and where each set is (for the deck's note). Pure (tested).
 */
export function placeFigures(contents: SlideContent[], found: FiguresReport['found'], sourceTitle: (id: string) => string): { contents: SlideContent[]; placed: { about: string; slide: number }[] } {
  const out = [...contents]
  const used = new Set<number>()
  const at = new Map<string, number>() // about → index in `out` (replaced or already there)
  const added: { about: string; content: SlideContent }[] = []
  const NUMERIC = new Set(['chart', 'metrics', 'big-number'])
  for (const set of found) {
    const nums = set.figures.map((f) => numberOf(f.value))
    const digits = set.figures.flatMap((f) => digitsOf(f.value))
    const already = out.findIndex((c) => NUMERIC.has(c.layout) && digits.every((d) => JSON.stringify(c).replace(/,(?=\d{3})/g, '').includes(d)))
    if (already >= 0) { at.set(set.about, already); used.add(already); continue }
    const want = words(set.about) // the topic's own words: a label such as "revenue" would pull Blinkit's revenue onto the company's revenue slide
    const scored = out.map((c, i) => ({ c, i })).filter(({ c, i }) => i > 0 && i < out.length - 1 && !SPECIAL.has(c.layout) && !used.has(i))
      .map(({ c, i }) => ({ i, score: [...words(titleOfContent(c))].filter((w) => want.has(w)).length })).sort((a, b) => b.score - a.score || a.i - b.i)
    const best = scored[0] && scored[0].score > 0 ? scored[0].i : -1
    const old = best >= 0 ? out[best]! : null
    const title = (old && titleOfContent(old)) || set.about.charAt(0).toUpperCase() + set.about.slice(1)
    const from = [...new Set(set.figures.map((f) => sourceTitle(f.sourceId)))].join(', ')
    const sourceLine = `Source: ${from}`
    const refs = [...new Set(set.figures.map((f) => f.sourceId))].filter((id) => id !== 'request').slice(0, 4).map((sourceId) => ({ sourceId, quote: set.figures.find((f) => f.sourceId === sourceId)!.quote.slice(0, 400) }))
    const notes = `${old && 'speakerNotes' in old && old.speakerNotes ? `${old.speakerNotes}\n\n` : ''}Figures (${from}): ${set.figures.map((f) => `${f.label} ${f.value}${f.period ? ` (${f.period})` : ''}`).join('; ')}.`.slice(0, 1500)
    const sameUnit = nums.every((x) => x && x.unit === nums[0]!.unit)
    const label = (f: FoundFigure) => `${f.label}${f.period ? ` ${f.period}` : ''}`.slice(0, 30)
    let next: SlideContent
    if (set.figures.length >= 2 && sameUnit) {
      const figs = set.figures.slice(0, 12)
      next = { layout: 'chart', title: title.slice(0, 90), chartType: 'bar', labels: figs.map(label), series: [{ name: set.about.slice(0, 40), values: figs.map((_, k) => nums[k]!.n) }], ...(nums[0]!.unit ? { unit: nums[0]!.unit.slice(0, 16) } : {}), takeaway: sourceLine.slice(0, 200), speakerNotes: notes, sources: refs } as SlideContent
    } else {
      const cards = set.figures.slice(0, 4).map((f) => ({ f, card: cardValue(f.value, `${f.label}${f.period ? ` (${f.period})` : ''}`) })).filter((x): x is { f: FoundFigure; card: { value: string; label: string } } => !!x.card)
      if (!cards.length) continue // (no figure that can be shown whole: the caller says the set is missing)
      next = cards.length >= 2
        ? { layout: 'metrics', title: title.slice(0, 90), metrics: cards.map(({ f, card }) => ({ value: card.value, label: card.label.slice(0, 80), detail: `Source: ${sourceTitle(f.sourceId)}`.slice(0, 120) })), speakerNotes: notes, sources: refs } as SlideContent
        : { layout: 'big-number', title: title.slice(0, 90), value: cards[0]!.card.value, label: cards[0]!.card.label.slice(0, 80), context: [sourceLine.slice(0, 120)], speakerNotes: notes, sources: refs } as SlideContent
    }
    if (best >= 0) { out[best] = next; used.add(best); at.set(set.about, best) } else added.push({ about: set.about, content: next })
  }
  // new slides go before the closing slide (or at the end of a deck too short to have one)
  const cut = out.length > 1 ? out.length - 1 : out.length
  const final = [...out.slice(0, cut), ...added.map((a) => a.content), ...out.slice(cut)]
  const placed = found.flatMap((set) => {
    if (at.has(set.about)) return [{ about: set.about, slide: at.get(set.about)! + 1 }]
    const k = added.findIndex((a) => a.about === set.about)
    return k >= 0 ? [{ about: set.about, slide: cut + k + 1 }] : []
  })
  return { contents: final, placed }
}
