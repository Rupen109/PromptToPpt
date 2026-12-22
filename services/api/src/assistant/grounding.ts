import { z } from 'zod'
import type { SlideContent } from '@prompttoppt/validation'
import { figureCorpus } from '../ai/ai-assist.ts'
import { memoryWords } from './memory/blocks.ts'
import type { RunCtx } from './capabilities/types.ts'

/**
 * GROUNDING: what a slide this assistant WRITES may say about the person's own business. Numbers were always checked by code (the figure check); words were only asked for in a prompt, and a
 * new slide "about our paying customers" came back as "Substantial", "strong adoption", "positive feedback"; a slide against a named competitor came back with made-up facts about it
 * (real run 2026-12-21, docs/EDIT_WITH_AI_PROMPT_COVERAGE.md §7).
 *
 * One shared step for every writer that makes NEW content (a new slide, the slides a deck plan adds): after the writer, a second small call reads the new slide's statements against the
 * LEDGER (the person's words, their deck, their sources) and names the ones nothing supports; CODE then puts a visible blank in their place ("[your paying customers]"), never a guess, and the answer says
 * where the blanks are. The check never blocks: if it cannot run, the slide stays as written and the answer says it was not double-checked.
 */
const AUDIT_RULES = `You audit the text of a NEW slide for invented facts. input.ledger holds everything the person has said or given: ledger.request (their words), ledger.deck (their deck), ledger.sources (their documents). input.statements lists the new slide's texts as {"id","field","text"}.
Return {"unsupported":[{"id":<id>,"blank":"[<what the person has to fill in>]"}]}: every statement nothing in the ledger supports, and no other.
- A named company, product or person is known only if it is a household name or the ledger describes it: every statement about an unknown one (what it offers, who it is for, how it works, its weaknesses) is unsupported, and so is every statement of what the person's own product does that the ledger does not say.
- UNSUPPORTED: a specific fact about the person's OWN business, product, team, customers or results, or about a named company, product or person, that the ledger does not hold and the public does not know: a feature, a result, growth, a customer count, a price, a date, a comparison, or a claim that something is "strong", "growing", "substantial", "positive" with nothing behind it. A made-up name is unsupported.
- SUPPORTED (leave out): a heading or label that only names the subject they asked for or a tier or item they named; wording that frames without asserting a fact; a well-known public fact about a public topic (what a pie chart is, what solar power does); anything the ledger says in other words.
- A QUESTION a reader might ask (an FAQ's questions, a quiz, a discussion prompt) asserts no fact: supported, even about the person's own business; only an ANSWER that states a fact about it is unsupported (suite 175 E7, 2026-12-22: the three questions of a pricing FAQ were all blanked).
- When unsure whether the person's own business has it: unsupported. When a statement merely frames or repeats the request: supported.
- "blank" says what is missing in 2 to 6 words, in the language of the slide, inside square brackets, with no digits, for example "[your paying customers]" or "[what PaperBooks offers]".`

const auditOut = z.object({ unsupported: z.array(z.object({ id: z.number().int().min(0), blank: z.string().max(80) })).max(60).default([]) })

/** the fields that are not statements: the slide's kind, its notes and sources, picture details, the chart's type and unit, ids */
const SKIP_KEYS = new Set(['layout', 'speakerNotes', 'sources', 'icons', 'imageUrl', 'imageAlt', 'imagePrompt', 'imageAttribution', 'unit', 'chartType', 'datasetId', 'note', 'colors', 'highlight', 'period', 'title'])
/** slides that say nothing about the business (a cover, a closing, a divider, a list of topics) */
const FRAME_LAYOUTS = new Set(['title', 'thank-you', 'section-divider', 'agenda', 'blank', 'quiz'])

export interface Statement { path: (string | number)[]; field: string; text: string }

/** the texts of a slide that can state a fact, each with where it sits */
export function statementsOf(c: SlideContent): Statement[] {
  if (FRAME_LAYOUTS.has(c.layout)) return []
  const out: Statement[] = []
  const walk = (v: unknown, path: (string | number)[], field: string) => {
    // a QUESTION asserts no fact (an FAQ's questions, a discussion prompt): decided here by code, not left to the audit model (suite 175 E7, 2026-12-22)
    if (typeof v === 'string') { if (/\p{L}/u.test(v) && v.trim().length >= 3 && !/\?\s*$/.test(v)) out.push({ path, field, text: v.trim() }) }
    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, [...path, i], field))
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!SKIP_KEYS.has(k)) walk(x, [...path, k], k)
  }
  walk(c, [], '')
  return out.slice(0, 60)
}

/** the fields that name WHO is behind a statement (a quote's author): true only when those words are written somewhere the person gave (their message, memory, the deck or the sources) */
/** (a quote's author, and a team member's name: NOT every "name", a chart series or a pricing tier has one) */
const isWho = (s: { field: string; path: (string | number)[] }) => s.field === 'attribution' || (s.field === 'name' && s.path[0] === 'people')
const plain = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
export function whoIsUnsupported(text: string, ledger: { request: string; deck: string; sources: string }): boolean {
  const w = plain(text)
  return !!w && ![ledger.request, ledger.deck, ledger.sources].some((l) => ` ${plain(l)} `.includes(` ${w} `))
}

/**
 * A side of a comparison that is ANOTHER COMPANY the person named ("a competitor called PaperBooks"): its name is written, as typed, in their message and nowhere in their deck or sources, so
 * nothing the writer says about it can come from them. Each of its points stays only when its own words are in their message; otherwise it is blank. The audit model let such a profile through
 * one run in three (D27, 2026-12-21), so this is decided by code. "Before / After" are not names: they are not written that way (capital, as typed) in the message.
 */
const WORDS = (t: string) => plain(t).split(' ').filter((w) => w.length >= 3 && !['the', 'and', 'for', 'with', 'our', 'your', 'are', 'from', 'that', 'this', 'has', 'have', 'its'].includes(w))
export function outsiderSides(c: SlideContent, ledger: { request: string; deck: string; sources: string }): Map<string, string> {
  const out = new Map<string, string>()
  if (c.layout !== 'comparison') return out
  for (const side of ['left', 'right'] as const) {
    const h = String((c as unknown as Record<string, { heading?: string }>)[side]?.heading ?? '').trim()
    if (h.length < 3 || !/^\p{Lu}/u.test(h) || !ledger.request.includes(h)) continue
    if (` ${plain(ledger.deck)} ${plain(ledger.sources)} `.includes(` ${plain(h)} `)) continue
    out.set(side, h)
  }
  return out
}
export const supportedByRequest = (point: string, request: string): boolean => {
  const w = WORDS(point)
  if (!w.length) return true
  const have = new Set(WORDS(request))
  return w.filter((x) => have.has(x)).length / w.length >= 0.6
}

/** a blank the model proposed, made safe: bracketed, short, no figures (a blank must never carry a number in) */
const safeBlank = (b: string) => { const t = b.trim(); return /^\[[^\[\]\d]{2,60}\]$/u.test(t) ? t : '[add your own detail]' }

export interface Grounded { content: SlideContent; blanks: string[] }

/** everything the person has given, as text (capped: a ledger that does not fit is not audited, never half-audited) */
function ledgerOf(ctx: RunCtx): { request: string; deck: string; sources: string } | null {
  const sources = ctx.material.map((m) => `[${m.title ?? 'source'}] ${m.text}`).join('\n')
  if (sources.length > 60_000) return null
  return { request: `${ctx.instruction}\n${memoryWords(ctx.memory)}`.slice(0, 4000), deck: figureCorpus(ctx.virtual, '', []).slice(0, 14_000), sources }
}

/**
 * Audits the slides a writer made and blanks what nothing supports. `unchecked` is true when the check could not run (said in the answer, the slides unchanged).
 */
export async function groundSlides(ctx: RunCtx, slides: SlideContent[]): Promise<{ slides: Grounded[]; unchecked: boolean }> {
  const ledger = ledgerOf(ctx)
  const todo = slides.map((c) => ({ c, st: statementsOf(c) }))
  if (!todo.some((x) => x.st.length)) return { slides: slides.map((content) => ({ content, blanks: [] })), unchecked: false }
  if (!ledger) return { slides: slides.map((content) => ({ content, blanks: [] })), unchecked: true }
  let unchecked = false
  const results = await Promise.all(todo.map(async ({ c, st }): Promise<Grounded> => {
    if (!st.length) return { content: c, blanks: [] }
    // WHO said or did something is decided by CODE (whoIsUnsupported), not by the audit model: the model let "Satisfied Larkspur User" pass as a testimonial's author on one run in three (E31)
    const bad = new Map<number, string>()
    st.forEach((s, id) => { if (isWho(s) && whoIsUnsupported(s.text, ledger)) bad.set(id, s.field === 'name' ? '[their name]' : '[who said this]') })
    // a person on a team slide whose NAME nobody gave is all blank: their role and background are made up with the name ("Domain Advisor, Retail & Market Expert", E32)
    const unnamed = new Set(st.filter((s, id) => bad.has(id) && s.field === 'name').map((s) => s.path.slice(0, -1).join('.')))
    st.forEach((s, id) => { if ((s.field === 'role' || s.field === 'bio') && s.path[0] === 'people' && unnamed.has(s.path.slice(0, -1).join('.'))) bad.set(id, s.field === 'role' ? '[their role]' : '[their background]') })
    const outsiders = outsiderSides(c, ledger)
    st.forEach((s, id) => { const h = outsiders.get(String(s.path[0])); if (h && s.field === 'bullets' && !bad.has(id) && !supportedByRequest(s.text, ledger.request)) bad.set(id, /\d/.test(h) || h.length > 28 ? '[their details]' : `[what ${h} offers]`) })
    const forModel = st.map((s, id) => ({ s, id })).filter((x) => !isWho(x.s) && !bad.has(x.id))
    let verdict: z.infer<typeof auditOut> | undefined
    if (forModel.length) {
      // TWO independent audits; a statement stays only when BOTH find it supported (one audit let an invented competitor profile through one run in three, D27 2026-12-21). One of them failing
      // leaves the other; both failing is "unchecked", said in the answer.
      const audit = () => ctx.write({ card: 'ground_audit', rules: AUDIT_RULES, route: 'fast', schema: auditOut, input: { ledger, statements: forModel.map(({ s, id }) => ({ id, field: s.field, text: s.text.slice(0, 300) })) } })
      const both = await Promise.allSettled([audit(), audit()])
      const ok = both.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))
      if (!ok.length) { unchecked = true; return { content: c, blanks: [] } }
      verdict = { unsupported: [...new Map(ok.flatMap((v) => v.unsupported).map((u) => [u.id, u])).values()] } as z.infer<typeof auditOut>
    }
    if (process.env['ASSIST_TRACE'] === '1') console.error('[assist-trace] ground_audit', JSON.stringify({ statements: st.map((s) => s.text), verdict }))
    for (const u of verdict?.unsupported ?? []) if (u.id < st.length && !isWho(st[u.id]!) && !bad.has(u.id)) bad.set(u.id, safeBlank(u.blank))
    if (!bad.size) return { content: c, blanks: [] }
    const next = structuredClone(c) as unknown as Record<string, unknown>
    const touched = new Set<unknown[]>()
    for (const [id, blank] of bad) {
      const { path } = st[id]!
      let at: any = next
      for (const k of path.slice(0, -1)) at = at[k]
      at[path[path.length - 1]!] = blank
      if (Array.isArray(at)) touched.add(at)
    }
    // a list that ended up with the same blank twice keeps it once
    for (const arr of touched) { const seen = new Set<string>(); for (let i = 0; i < arr.length; i++) { const x = arr[i]; if (typeof x === 'string' && /^\[.*\]$/.test(x)) { if (seen.has(x)) { arr.splice(i, 1); i-- } else seen.add(x) } } }
    return { content: next as unknown as SlideContent, blanks: [...new Set(bad.values())] }
  }))
  return { slides: results, unchecked }
}

/** what the answer says about the blanks (nothing when there are none) */
export function groundNotes(r: { slides: Grounded[]; unchecked: boolean }): string[] {
  const blanks = [...new Set(r.slides.flatMap((s) => s.blanks))]
  return [
    ...(blanks.length ? [`I had no facts from you for ${blanks.length === 1 ? 'one thing' : `${blanks.length} things`}, so I left ${blanks.length === 1 ? 'a blank' : 'blanks'} to fill in instead of making something up: ${blanks.slice(0, 6).join(', ')}. Type ${blanks.length === 1 ? 'it' : 'them'} in, or tell me the facts and I will write them.`] : []),
    ...(r.unchecked ? ['I could not double-check the facts on the new slide just now: please read it before you use it.'] : []),
  ]
}
