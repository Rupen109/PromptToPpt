import type { Presentation, SlideElement } from '@prompttoppt/validation'
import { stackUnder } from '@prompttoppt/theme'
import { COLOUR_NAMES, namedColour, sameColourFamily } from './resolve.ts'
import type { Ref, Task } from './understand.ts'

/**
 * WHAT THE MESSAGE SAYS FOR CERTAIN (2026-12-24, ninth prompt list). A fast model reads the gist well and loses exact things: the slide number, "before" for "after", "keep only" for "delete", the second
 * of two slides, how many copies, "half", which row, ten PERCENT. Those are facts of the sentence and of the deck, so code reads them here and holds the plan to them. Each reader returns null when the
 * words do not settle the matter, and then the plan stays the model's. The arithmetic itself is never done here nor by the model: it is an operation the element planner works out from the deck
 * (packages/theme element-ops.ts: table_math, table_total, chart_math…). Latin script only, like every word rule; the common Hinglish forms ("slide 5 se pehle", "slide 7 me") are read too.
 */
export interface SaidContext { doc: Presentation; /** the slide on screen, from 1 */ current: number | null; selected: number; attached: number; /** the slides a title or a kind names ("the roadmap"), as numbers */ titled?: ((text: string) => number[]) | undefined }
type Plan = { tasks: Task[]; unsupported: string[]; unread?: string[] | undefined; say?: string[] | undefined }

const COUNT_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, ek: 1, do: 2, teen: 3, char: 4, paanch: 5 }
const countOf = (w: string): number | null => (/^\d+$/.test(w) ? Number(w) : COUNT_WORDS[w.toLowerCase()] ?? null)
const COUNT = '(\\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)'
const numbers = (ns: number[]): Ref[] => ns.map((n) => ({ by: 'number', n }))
const opsOf = (x: Task) => ((x.values as { ops?: Record<string, unknown>[] }).ops ?? [])
const make = (family: Task['family'], targets: Ref[], values: Record<string, unknown>, t: string) => ({ family, targets, values, phrase: t.slice(0, 160) }) as unknown as Task

// ── which slides ────────────────────────────────────────────────────────────────────────────────────────────────────────
export interface Mention { n: number[]; at: number; end: number; text: string; /** target: a slide to change; before / after: a place; source: the slide something is taken from or compared with */ as: 'target' | 'before' | 'after' | 'source' }
/** a number that counts something else ("slide 3 2 columns", "slide 5 10%") is not one more slide */
const NOT_A_UNIT = '(?!\\d|\\s*(?:%|percent|pt\\b|px\\b|mb\\b|points?\\b|bullets?\\b|columns?\\b|words?\\b|lines?\\b|rows?\\b|parts?\\b|slides?\\b|times?\\b|sec|min|photos?\\b|pictures?\\b|cop(?:y|ies)\\b|x\\b|[.,]\\d))'
const NUMBERS = new RegExp(`\\b(?:slides?|pages?)\\s*(?:no\\.?|numbers?|num|#)?\\s*(\\d{1,3}${NOT_A_UNIT}(?:(?:\\s*(?:,|and|&|aur|or|to|till|-|–|se)\\s*|\\s+)(?:slides?\\s*)?\\d{1,3}${NOT_A_UNIT})*)|\\b(\\d{1,3})(?:st|nd|rd|th)\\s+(?:slide|page)\\b`, 'gi')
const PLACES: Record<string, (total: number) => number> = { first: () => 1, second: () => 2, third: () => 3, fourth: () => 4, fifth: () => 5, last: (n) => n, final: (n) => n }
const NAMED = /\b(first|second|third|fourth|fifth|last|final)(?:\s+(?:and|&|aur)\s+(?:the\s+)?(first|second|third|fourth|fifth|last|final))?\s+(?:slide|page)s?\b/gi
export function slidesSaid(raw: string, total: number): Mention[] {
  const t = raw.replace(/"[^"\n]*"|“[^”\n]*”|‘[^’\n]*’|(?<![\p{L}\p{N}])'[^'\n]*'(?![\p{L}\p{N}])/gu, (q) => '"'.repeat(q.length)) // words in quotes are words for a slide, never a slide meant
  const out: Mention[] = []
  const role = (at: number, end: number): Mention['as'] => {
    const pre = t.slice(Math.max(0, at - 28), at), post = t.slice(end, end + 24)
    if (/^\s*(?:se|ke)\s+(?:pehle|pahle)\b/i.test(post) || /\b(?:before|above)\s+(?:the\s+)?$/i.test(pre)) return 'before'
    if (/^\s*ke\s+baad\b/i.test(post) || /\b(?:after|below|behind|following)\s+(?:the\s+)?$/i.test(pre)) return 'after'
    if (/^\s*(?:jais[aei]|ki\s+tarah)\b/i.test(post) || /\b(?:like|as|than|matching|match|between|into|to|see|repeats?|duplicates?\s+of)\s+(?:the\s+)?$/i.test(pre)) return 'source'
    if (/\b(?:from|of|on)\s+(?:the\s+)?$/i.test(pre) && /\b(?:copy|copied|same|bring|take|pick|re-?us(?:e|ing)|us(?:e|ing)|based|with\s+the\s+\w+\s+(?:from|of))\b/i.test(t.slice(0, at))) return 'source'
    return 'target'
  }
  for (const m of t.matchAll(NUMBERS)) {
    const list = m[2] ? [Number(m[2])] : []
    if (m[1]) {
      const parts = [...m[1].matchAll(/(to|till|-|–|se)?\s*(?:slides?\s*)?(\d{1,3})/gi)]
      for (const p of parts) { const n = Number(p[2]), last = list.at(-1); if (p[1] && last !== undefined) for (let k = last + Math.sign(n - last); k !== n && Math.abs(k) <= 500; k += Math.sign(n - last)) list.push(k); if (n !== last) list.push(n) }
    }
    out.push({ n: list, at: m.index!, end: m.index! + m[0].length, text: m[0], as: role(m.index!, m.index! + m[0].length) })
  }
  for (const m of t.matchAll(NAMED)) out.push({ n: [m[1]!, ...(m[2] ? [m[2]] : [])].map((w) => PLACES[w.toLowerCase()]!(total)), at: m.index!, end: m.index! + m[0].length, text: m[0], as: role(m.index!, m.index! + m[0].length) })
  return out.sort((a, b) => a.at - b.at)
}

/** the message is about the whole deck: it says so, or names the thing every slide has one of ("every heading") */
const EVERYWHERE = /\b(?:all|every|each)\s+(?:of\s+)?(?:the\s+|my\s+|our\s+)?(?:slides?|pages?)\b|\b(?:whole|entire|full|complete)\s+(?:deck|ppt|presentation|file)\b|\b(?:in|from|of|across|on|through)\s+(?:this|the|my|our)\s+(?:deck|ppt|presentation)\b(?!['’\s]+(?:s\s+)?(?:colou?rs?|fonts?|titles?|theme|style|design|palette))|\b(?:everywhere|anywhere|throughout)\b|\b(?:every|each|all)\s+(?:the\s+|my\s+|our\s+)?(?:slide\s+|speaker\s+)?(?:headings?|titles?|notes)\b|\bsa(?:b|bhi|are|ari)\s+slides?\b/i
const ONE_THING = /\b(?:this|that|selected)\s+(?:slide|page|one|title|heading|box|text|picture|photo|table|chart)\b/i
/** "leave first and last as it is", "all slides except 1 and 3": the slides NOT to change */
const EXCEPT = /\b(?:except(?:ing)?|excluding|apart\s+from|other\s+than|but\s+not|leave|leaving|skip|not\s+on)\b(?:\s+(?:for|on|out|only|the))*\s+([^.;\n]{0,60})/gi
export function exceptSaid(t: string, total: number): number[] {
  const out: number[] = []
  for (const m of t.matchAll(EXCEPT)) {
    const clause = m[1]!.replace(/\b(?:and|but)\s+(?:make|change|put|set|add)\b.*$/i, '')
    const named = slidesSaid(clause.replace(/^(?=\d)/, 'slide '), total)
    // (only the slides said right after the word: "leave space … on the last slide" leaves no slide out)
    if (named[0]?.at === 0) out.push(...named.flatMap((x) => x.n))
    else { const w = /^(first|last)(?:\s+(?:and|&|aur)\s+(?:the\s+)?(first|last))?\s*(?:one|ones|slide|slides|as|alone|untouched|$|[,.])/i.exec(clause); if (w) out.push(...[w[1], w[2]].filter((x): x is string => !!x).map((x) => PLACES[x.toLowerCase()]!(total))) }
  }
  return [...new Set(out)]
}
/**
 * ONE REQUEST THE MODEL SPLIT. A plan often comes back in pieces: a reversed order as four moves, "the colours from the photo" as a new photo and a palette. A reader that knows what the message asks
 * for replaces the PIECES by the one task and keeps the rest. A piece is the only task there is; or one of the same family on no other slide; or one whose own words are the request (`says`).
 * null = nothing here is a piece of it, or another task points at a slide a piece makes (then the plan stays as the model wrote it).
 */
function whole<I extends Plan>(intent: I, one: Task, slides: number[], says: RegExp | null, c: SaidContext): I | null {
  const within = (x: Task) => { const a = aimedAt(x, c); return !slides.length || !!a?.every((n) => slides.includes(n)) }
  const piece = (x: Task) => intent.tasks.length === 1 || (x.family === one.family ? within(x) : !!says && !!x.phrase && says.test(x.phrase))
  const at = intent.tasks.findIndex(piece)
  if (at < 0 && intent.tasks.length) return null
  if (intent.tasks.length > 1 && intent.tasks.some((x) => x.targets.some((r) => r.by === 'added_by_task'))) return null
  return { ...intent, ...(intent.tasks.length <= 1 ? { unsupported: [] } : {}), tasks: intent.tasks.length ? intent.tasks.flatMap((x, i) => (i === at ? [one] : piece(x) ? [] : [x])) : [one] }
}
/** the slides to change, as named, without repeats and without the ones to leave out */
const targetsSaid = (t: string, total: number): number[] => { const out = exceptSaid(t, total); return [...new Set(slidesSaid(t, total).filter((m) => m.as === 'target').flatMap((m) => m.n))].filter((n) => !out.includes(n)) }
/** where the message says a change goes: every slide but the ones left out, the slides named, or every slide; null = it does not say */
function whereSaid(t: string, c: SaidContext): Ref[] | null {
  const total = c.doc.slides.length, out = exceptSaid(t, total), said = targetsSaid(t, total)
  if (out.length && !said.length) return EVERYWHERE.test(t) || /\ball\b|\brest\b/i.test(t) ? numbers(c.doc.slides.map((_, i) => i + 1).filter((n) => !out.includes(n))) : null
  return said.length ? numbers(said) : EVERYWHERE.test(t) ? [{ by: 'all' }] : null
}

/** the families that change what is ON the slides named: their slides are held to the ones the message names */
const ON_SLIDES = new Set(['text', 'element', 'layout', 'background', 'picture', 'icons', 'polish', 'readability', 'slide_mode', 'lock_slide', 'hide_slide', 'transition', 'remove_slide', 'duplicate_slide'])
/** the slides a task is aimed at, as numbers; null when they are named another way (a title, a section, the slide just added) */
function aimedAt(x: Task, c: SaidContext): number[] | null {
  const total = c.doc.slides.length, out: number[] = []
  if (!x.targets.length) return c.current ? [c.current] : []
  for (const r of x.targets) {
    if (r.by === 'number') out.push(r.n)
    else if (r.by === 'range') for (let k = Math.min(r.from, r.to); k <= Math.max(r.from, r.to); k++) out.push(k)
    else if (r.by === 'all') out.push(...c.doc.slides.map((_, i) => i + 1))
    else if (r.by === 'current') { if (c.current) out.push(c.current) }
    else if (r.by === 'last') for (let k = total - r.count + 1; k <= total; k++) out.push(k)
    else if (r.by === 'first') for (let k = 1; k <= r.count; k++) out.push(k)
    else if (r.by === 'title' && c.titled?.(r.text).length === 1) out.push(c.titled(r.text)[0]!) // (a slide named by its title is that slide: "convert the roadmap into a table" went past every rule, 2026-12-24)
    else return null
  }
  return [...new Set(out)]
}
/** the slides a task takes something from ("like slide 2", "copy … from slide 3") are part of it too */
const reads = (x: Task): number[] => { const v = x.values as { like?: number; from?: number; after?: { n?: number }; slides?: unknown }; return [v.like, v.from, v.after?.n, ...opsOf(x).map((o) => o['fromSlide'])].filter((k): k is number => typeof k === 'number') }

/**
 * ONE change, and the slides named for it: a plan that lost the number (the slide on screen), read another one, or took the whole deck for "slide 1" is put on the slides said. A plan on SOME of the
 * slides said is left as it is (the others may be named for another reason), and so is a message with several changes: which number belongs to which is the model's to read.
 */
function holdSlides<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  const mine = intent.tasks.filter((x) => ON_SLIDES.has(x.family))
  const same = mine.length === 1 || (mine.length > 1 && mine.every((x) => JSON.stringify(x.targets) === JSON.stringify(mine[0]!.targets)))
  if (!same || mine.length !== intent.tasks.length || !mine.length || /\b(?:keep|keeping|retain|rakh\w*)\b/i.test(t)) return intent // ("keep slide 3" names a slide NOT to touch)
  const at = aimedAt(mine[0]!, c)
  if (!at || mine.some((x) => reads(x).length)) return intent
  const total = c.doc.slides.length, ms = slidesSaid(t, total), out = exceptSaid(t, total), said = targetsSaid(t, total)
  const everywhere = EVERYWHERE.test(t) || /\ball\b|\brest\b/i.test(t)
  const put = (targets: Ref[]): I => ({ ...intent, tasks: intent.tasks.map((x) => ({ ...x, targets }) as Task) })
  if (out.length && everywhere && !said.length) {
    const want = c.doc.slides.map((_, i) => i + 1).filter((n) => !out.includes(n))
    return at.length === want.length && at.every((n) => want.includes(n)) ? intent : put(numbers(want))
  }
  if (out.length) return intent
  if (said.length && /\b(?:this|current)\s+(?:slide|page)\b/i.test(t) && at.length === 1 && at[0] === c.current) return intent // ("this slide says the same as slide 2")
  if (said.length) return EVERYWHERE.test(t) || (at.length && at.every((n) => said.includes(n))) ? intent : put(numbers(said))
  if (ms.length || ONE_THING.test(t) || c.selected) return intent
  return EVERYWHERE.test(t) && at.length <= 1 && mine[0]!.family !== 'remove_slide' && mine[0]!.family !== 'duplicate_slide' ? put([{ by: 'all' }]) : intent
}

/** several changes, and a slide the message names that no task touches or reads: that part is said as not done, in the person's own words, never dropped without a word */
function untouchedSlide<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  if (!intent.tasks.length || intent.unsupported.length || intent.unread?.length) return intent
  const total = c.doc.slides.length, aims = intent.tasks.map((x) => aimedAt(x, c))
  if (aims.some((a) => a === null) || !intent.tasks.every((x) => ON_SLIDES.has(x.family)) || exceptSaid(t, total).length) return intent
  const done = new Set([...aims.flatMap((a) => a!), ...intent.tasks.flatMap(reads)])
  const missed = slidesSaid(t, total).filter((m) => m.as === 'target' && m.n.every((n) => n <= total && !done.has(n)))
  if (!missed.length || !slidesSaid(t, total).some((m) => m.as === 'target' && m.n.some((n) => done.has(n)))) return intent
  // the part, from its slide to the next one named (or from the word that joins it)
  const parts = missed.map((m) => { const from = Math.max(0, ...[...t.slice(0, m.at).matchAll(/[.;\n,]|\b(?:and|then|also|aur)\b/gi)].map((j) => j.index! + j[0].length)); const next = slidesSaid(t, total).find((x) => x.at > m.at); const stop = /[.;\n]/.exec(t.slice(m.end)); return t.slice(from, Math.min(stop ? m.end + stop.index : t.length, next ? next.at : t.length)).replace(/\s+(?:and|then|on|in)\s*$/i, '').trim().slice(0, 160) })
  return { ...intent, unread: [...(intent.unread ?? []), ...parts] }
}

/** "keep only slide 1 3 5 and 9": the slides named stay, every OTHER one is what is deleted (shown and confirmed by the delete itself) */
function keepOnly<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  const m = /\b(?:keep|retain|rakho|rakhna)\s+(?:only|just)\b|\bonly\s+(?:keep|retain)\b|\bsirf\b(?=[^.]*\brakh)/i.exec(t)
  // ("make all light, keep only slide 3 dark", "no animations, keep only slide 1": what stays there is a look or an object, and nothing is deleted)
  if (!m || /\b(?:animat\w*|transitions?|motion|pictures?|photos?|images?|icons?|logo|notes?|footer|text|titles?|dark|light|colou?r\w*|bold|background|numbers?|unlocked|locked|visible|hidden)\b/i.test(t)) return intent
  const total = c.doc.slides.length, first = slidesSaid(t, total).find((x) => x.at >= m.index + m[0].length)
  if (!first || t.slice(m.index + m[0].length, first.at).trim().split(/\s+/).filter(Boolean).length > 1 || /^\s*(?:'s|ka|ki|ke)\b/i.test(t.slice(first.end))) return intent
  const go = c.doc.slides.map((_, i) => i + 1).filter((n) => !first.n.includes(n))
  if (!go.length || first.n.some((n) => n > total)) return intent
  return { ...intent, unsupported: [], tasks: [...intent.tasks.filter((x) => !['remove_slide', 'restructure', 'hide_slide', 'text'].includes(x.family)), make('remove_slide', numbers(go), {}, t)] }
}

/** a place among the slides as "after slide k", counted without the slides that move ("before slide 5" = after the last one before it that stays) */
const placed = (m: Mention, moving: number[]): Record<string, unknown> => {
  if (m.as === 'after') return { where: 'after', after: { by: 'number', n: Math.max(...m.n) } }
  let k = Math.min(...m.n) - 1; while (k > 0 && moving.includes(k)) k--
  return k > 0 ? { where: 'after', after: { by: 'number', n: k } } : { where: 'start' }
}
/** slides moved: every slide named, to the place named (before or after a slide), or put in the opposite order */
function moveSaid<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  const moves = intent.tasks.filter((x) => x.family === 'move_slide' || (x.family === 'restructure' && (x.values as { action?: string }).action === 'reorder'))
  if (!moves.length || moves.length !== intent.tasks.length) return intent
  const ms = slidesSaid(t, c.doc.slides.length), said = targetsSaid(t, c.doc.slides.length)
  if (/\b(?:reverse|ulta|opposite)\b[^.]{0,20}\border\b|\border\b[^.]{0,20}\breverse/i.test(t)) {
    const which: Ref[] = said.length >= 2 ? numbers(said) : !ms.length && /\b(?:all|every|whole|deck|the\s+slides)\b/i.test(t) ? [{ by: 'all' }] : []
    return which.length ? { ...intent, unsupported: [], tasks: [make('move_slide', which, { where: 'reverse' }, t)] } : intent
  }
  const place = ms.filter((m) => m.as === 'before' || m.as === 'after')
  if (place.length !== 1 || !said.length || said.includes(place[0]!.n[0]!) || (moves.length > 1 && !whole(intent, moves[0]!, [...said, place[0]!.n[0]!], null, c))) return intent
  return { ...intent, tasks: [make('move_slide', numbers(said), placed(place[0]!, said), t)] }
}

/** "make 3 copies of slide 9", "duplicate this slide twice": how many, of which slide */
function copiesSaid<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  const dup = intent.tasks.filter((x) => x.family === 'duplicate_slide')
  if (!dup.length) return intent
  const m = new RegExp(`\\b${COUNT}\\s+(?:more\\s+|extra\\s+)?(?:copies|duplicates)\\b|\\b(?:copy|duplicate|clone)\\b[^.]{0,40}?\\b(?:${COUNT}\\s+times|(twice))\\b`, 'i').exec(t)
  const n = m ? (m[3] ? 2 : countOf(m[1] ?? m[2] ?? '')) : null
  if (!n || n > 10) return intent
  const said = targetsSaid(t, c.doc.slides.length)
  const copies = { ...dup[0]!, targets: said.length ? numbers(said) : dup[0]!.targets, values: { count: n } } as Task
  // the rest of the plan: changes to the copies themselves. "One for each city" with no city named gives nothing to write: the copies are made, and the names are asked for, never made up
  const rest = intent.tasks.filter((x) => x.family !== 'duplicate_slide'), toCopies = (x: Task) => x.targets.length > 0 && x.targets.every((r) => r.by === 'added_by_task')
  if (!rest.length) return { ...intent, tasks: [copies] }
  const per = /\bone\s+(?:for|per)\s+(?:each|every)?\s*([\p{L}]+)\s*[.!]?\s*$/iu.exec(t)
  if (!per || !rest.every(toCopies)) return intent
  return { ...intent, tasks: [copies], say: [...(intent.say ?? []), `The copies are the same for now: tell me the ${per[1]!.toLowerCase()} for each one and I will put it on.`] }
}

/** new slides for one place, planned one by one, are ONE task that writes them together (each knows the others, and three slides of one list are never "3 changes" to confirm) */
function addsJoined(adds: Task[]): Task[] {
  if (adds.length < 2) return adds
  const vs = adds.map((x) => x.values as { count?: number; where?: string; after?: Ref; about?: string; layout?: string; blank?: boolean })
  const place = (v: (typeof vs)[number]) => JSON.stringify([v.where ?? 'end', v.after ?? null])
  if (vs.some((v) => !v.about || v.layout || v.blank || place(v) !== place(vs[0]!))) return adds
  const about = vs.map((v) => v.about).join('; ')
  return about.length > 300 ? adds : [{ ...adds[0]!, values: { ...adds[0]!.values, count: vs.reduce((a, v) => a + (v.count ?? 1), 0), about } } as Task]
}
/** a slide the deck does not have ("slide 14" of 12): the change stays on the slide named, so the answer says it is not there; slides are never added to get to it */
function slideNotThere<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  const total = c.doc.slides.length, ms = slidesSaid(t, total), rest = intent.tasks.filter((x) => x.family !== 'add_slide')
  if (!ms.length || !ms.every((m) => m.as === 'target' && m.n.every((n) => n > total)) || rest.length === intent.tasks.length || !rest.length) return intent
  if (/\b(?:add|insert|create|new|make|extra|jod\w*|banao|nay[aie])\b[^.]{0,24}\b(?:slides?|pages?)\b/i.test(t)) return intent
  return { ...intent, tasks: rest.map((x) => ({ ...x, targets: numbers(ms.flatMap((m) => m.n)) }) as Task) }
}

/** new slides: how many ("2 blank slides", "a references slide", one for each line of the list), where, and whether they are to be left empty */
function newSlidesSaid<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  const adds = addsJoined(intent.tasks.filter((x) => x.family === 'add_slide'))
  if (adds.length !== 1 || intent.tasks.some((x) => x.family !== 'add_slide')) return intent
  const v = adds[0]!.values as { count?: number; where?: string; after?: Ref; blank?: boolean }, next: Record<string, unknown> = { ...v }
  const blank = /\b(?:blank|empty|khali)\s+(?:new\s+)?(?:slides?|pages?)\b/i.test(t) && !/\b(?:delete|remove|fill\s+the|hata)\b/i.test(t)
  const counted = new RegExp(`\\b(?:add|insert|put|create|make|need|want|give\\s+me)\\s+(?:me\\s+)?${COUNT}\\s+(?:(?:new|more|extra|blank|empty)\\s+)*(?:slides|pages)\\b`, 'i').exec(t)
  const lines = t.split(/\n/).filter((l) => /^\s*(?:\d{1,2}[.)]|[-•*])\s*\S/.test(l)).length
  const oneSlide = /\b(?:a|an|one|single)\s+(?:[\w-]+\s+){0,3}(?:slide|page)\b/i.test(t) && !/\b(?:slides|pages|each|every|per)\b|\b(?:and|then)\s+(?:another|one\s+more|one|a)\b/i.test(t)
  if (counted) next['count'] = Math.min(15, countOf(counted[1]!)!)
  else if (lines >= 2 && lines <= 15 && /\b(?:slides|pages)\s+(?:from|for|on|with|out\s+of)\b|\b(?:slide|page)\s+(?:for\s+)?each\b/i.test(t)) next['count'] = lines
  else if (oneSlide) next['count'] = 1
  const place = slidesSaid(t, c.doc.slides.length).filter((m) => m.as === 'before' || m.as === 'after')
  if (place.length === 1 && (v.where !== 'after' || !v.after)) { delete next['after']; Object.assign(next, placed(place[0]!, [])) }
  if (blank) next['blank'] = true
  return intent.tasks.length === 1 && JSON.stringify(next) === JSON.stringify(v) ? intent : { ...intent, tasks: [{ ...adds[0]!, values: next } as Task] }
}

/** a slide that IS locked, and a message that says it is locked and wants it open ("slide 9 is locked, open it"): unlock, never a second lock (the value a model leaves out means lock) */
function unlockSaid<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  if (intent.tasks.length > 1 || !/\bunlock\w*\b|\block(?:ed)?\b[^.]*\b(?:open|remove|off|edit|khol\w*|hata\w*)\b|\b(?:open|remove|take)\b[^.]*\block\b/i.test(t)) return intent
  const said = targetsSaid(t, c.doc.slides.length), at = said.length ? said : c.current ? [c.current] : []
  const x = intent.tasks[0]
  const near = !x || x.family === 'lock_slide' || (x.family === 'element' && opsOf(x).every((o) => o['op'] === 'unlock'))
  if (!near || !at.length || !at.every((n) => c.doc.slides[n - 1]?.locked) || c.selected) return intent
  return { ...intent, unsupported: [], tasks: [make('lock_slide', numbers(at), { locked: false }, t)] }
}

/** "i deleted the team slide by mistake, get it back": something put BACK, never a new slide written about it */
function bringBack<I extends Plan>(intent: I, t: string): I {
  if (!/\b(?:deleted|removed|lost)\b/i.test(t) || !/\b(?:get|bring|put|want|need)\b[^.]{0,20}\bback\b|\brestore\b|\bundo\b|\bwapas\b/i.test(t) || !intent.tasks.some((x) => x.family === 'add_slide' || x.family === 'rewrite_deck')) return intent
  return { ...intent, tasks: [make('undo', [], { change: 0, part: 'all' }, t)] }
}

// ── figures and tables ───────────────────────────────────────────────────────────────────────────────────────────────────
type TableEl = Extract<SlideElement, { type: 'table' }>
type ChartEl = Extract<SlideElement, { type: 'chart' }>
/** the slide the message is about, and the one table (or chart) on it; null when there is none or several */
function onSlide<K extends 'table' | 'chart'>(kind: K, t: string, c: SaidContext, x?: Task): { n: number; el: K extends 'table' ? TableEl : ChartEl } | null {
  const said = targetsSaid(t, c.doc.slides.length), at = said.length ? said : (x && aimedAt(x, c)) ?? (c.current ? [c.current] : [])
  if (at.length !== 1) return null
  const els = (c.doc.slides[at[0]! - 1]?.elements ?? []).filter((e) => e.type === kind && !e.decorative)
  return els.length === 1 ? { n: at[0]!, el: els[0] as never } : null
}
/** the plan is about the table or chart of the slide (or nothing was planned at all): the only plans the readers below rewrite */
const dataPlan = (x: Task) => ['visual', 'text'].includes(x.family) || (x.family === 'element' && opsOf(x).every((o) => /^(table_|chart_|move$|align$|layer$|rewrite_text$|text_style$|shape_style$)/.test(String(o['op']))))
const onlyData = (intent: Plan) => intent.tasks.length <= 1 && intent.tasks.every(dataPlan)
const dataTask = (kind: 'table' | 'chart', n: number, op: Record<string, unknown>, t: string) => make('element', numbers([n]), { elements: [{ by: 'type', type: kind }], ops: [op] }, t)
const put = <I extends Plan>(intent: I, task: Task): I => ({ ...intent, unsupported: [], tasks: [task] })

/** words of the message, whole and lower case, and whether a cell's own words are all among them */
const wordSet = (t: string) => new Set(t.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
const holds = (have: Set<string>, cell: string) => { const w = cell.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []; return w.length > 0 && w.every((x) => have.has(x)) }
/** the one row the message means, from 1: "the last row", "row 3", or its first cell by name ("the pro plan row") */
export function rowSaid(t: string, el: TableEl): number | null {
  const nth = /\b(?:row\s+(?:no\.?\s*)?(\d{1,2})|(\d{1,2})(?:st|nd|rd|th)\s+row|(first|second|third|last)\s+row)\b/i.exec(t)
  if (nth) { const n = nth[3] ? PLACES[nth[3].toLowerCase()]!(el.rows.length) : Number(nth[1] ?? nth[2]); return n >= 1 && n <= el.rows.length ? n : null }
  const have = wordSet(t), named = el.rows.flatMap((r, i) => (holds(have, r[0] ?? '') ? [i + 1] : []))
  return named.length === 1 ? named[0]! : null
}
/** "by 10%", "10% more than shown", "reduce … by 5": the change, signed; null when the words give no direction or both */
export function relativeSaid(t: string): { percent?: number; add?: number } | null {
  const m = /\bby\s+(?:rs\.?|₹|\$|€|£)?\s*(\d+(?:\.\d+)?)\s*(%|percent|per\s?cent)?|\b(\d+(?:\.\d+)?)\s*(%|percent|per\s?cent)\s+(?:more|higher|extra|less|lower|increase|hike|up|down|off|discount|zyada|jyada|kam|badha\w*|ghata\w*)\b/i.exec(t)
  if (!m) return null
  const up = /\b(?:increas\w*|rais\w*|hik\w*|grow\w*|add|up|more|higher|extra|zyada|jyada|badha\w*)\b/i.test(t), down = /\b(?:reduc\w*|decreas\w*|cut|lower\w*|drop\w*|less|down|off|discount|kam|ghata\w*)\b/i.test(t)
  if (up === down) return null
  const n = Number(m[1] ?? m[3]) * (up ? 1 : -1)
  return m[2] || m[4] ? { percent: n } : { add: n }
}
const stem = (w: string) => w.toLowerCase().replace(/(?:ies|es|s|e)$/, '')
function figuresSaid<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  const by = relativeSaid(t)
  if (!by || !onlyData(intent) || /\b(?:font|letters?|bigger|smaller|size|width|height|opacity|volume)\b/i.test(t)) return intent
  const said = [...wordSet(t)].filter((w) => w.length > 2)
  const chart = onSlide('chart', t, c, intent.tasks[0])
  if (chart && chart.el.series.length === 1) {
    const labels = chart.el.labels.filter((l) => said.some((w) => { const a = l.toLowerCase(); return a.length > 2 && (w === a || w.startsWith(a) || (w.length > 2 && a.startsWith(w))) }))
    if (labels.length === 1) return put(intent, dataTask('chart', chart.n, { op: 'chart_math', label: labels[0], ...by }, t))
  }
  const table = onSlide('table', t, c, intent.tasks[0])
  if (!table) return intent
  const cols = table.el.header.filter((h, i) => i > 0 && (h.toLowerCase().match(/\p{L}+/gu) ?? []).some((w) => w.length > 2 && said.some((s) => stem(s) === stem(w))))
  if (cols.length !== 1) return intent
  const have = wordSet(t.replace(new RegExp(`\\b${cols[0]!.replace(/[^\p{L}\p{N} ]/gu, '.')}s?\\b`, 'giu'), ' '))
  const rows = /\ball\b|\bevery\b|\beach\b/i.test(t) ? [] : table.el.rows.flatMap((r, i) => (holds(have, r[0] ?? '') ? [i + 1] : []))
  return put(intent, dataTask('table', table.n, { op: 'table_math', column: cols[0], ...(rows.length ? { rows } : {}), ...by }, t))
}

/** the rows of the table on the slide: a total added up, one row moved or made to stand out, every second row coloured */
function rowsSaid<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  if (!onlyData(intent) || !/\brows?\b|\blines?\b/i.test(t)) return intent
  const table = onSlide('table', t, c, intent.tasks[0])
  if (!table) return intent
  if (/\btotals?\s+row\b|\brow\b[^.]{0,30}\b(?:totals?|sum)\b/i.test(t) && /\b(?:add|insert|put|give|make|show|need|want|laga\w*)\b/i.test(t) && !/\bmake\s+the\s+totals?\s+row\b/i.test(t) && !table.el.rows.some((r) => /^\s*(?:grand\s+)?total\b/i.test(r[0] ?? ''))) return put(intent, dataTask('table', table.n, { op: 'table_total' }, t))
  // ("make the total row bold" styles a row, it adds none)
  // "every second row light mustard" is the alternate rows' own colour, never every row's
  if (/\b(?:every|each)\s+(?:second|other|alternate|2nd)\s+rows?\b|\balternat\w+\s+rows?\b/i.test(t)) return { ...intent, tasks: intent.tasks.map((x) => (x.family === 'element' ? { ...x, values: { ...x.values, ops: opsOf(x).map((o) => { if (o['op'] !== 'table_style' || o['rowFill'] === undefined || o['altRowFill'] !== undefined) return o; const { rowFill, ...rest } = o; return { ...rest, altRowFill: rowFill } }) } } as Task : x)) }
  const row = rowSaid(t, table.el)
  if (!row) return intent
  const to = /\b(?:to|at|on)\s+(?:the\s+)?(top|first|start|beginning|bottom|last|end)\b|\b(upar|neeche)\b/i.exec(t)
  if (to && /\b(?:bring|move|put|shift|take|push|place|keep|le\s+jao|rakh\w*)\b/i.test(t)) return put(intent, dataTask('table', table.n, { op: 'table_row_move', row, to: /top|first|start|beginning|upar/i.test(to[1] ?? to[2]!) ? 'start' : 'end' }, t))
  if (/\bstands?\s+out\b|\bhighlight\w*\b|\bemphasi[sz]e\b|\bpop\b|\bnoticeable\b/i.test(t) && !/\b(?:cell|column|highest|lowest|best|largest|maximum|minimum)\b/i.test(t)) {
    const colour = Object.keys(COLOUR_NAMES).filter((w) => wordSet(t).has(w))
    return put(intent, dataTask('table', table.n, { op: 'table_row_highlight', row, ...(colour.length === 1 ? { color: COLOUR_NAMES[colour[0]!] } : {}) }, t))
  }
  return intent
}

// ── words ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const NTH: Record<string, number> = { first: 1, '1st': 1, second: 2, '2nd': 2, third: 3, '3rd': 3, fourth: 4, '4th': 4, fifth: 5, '5th': 5, sixth: 6, '6th': 6, last: -1, final: -1, 'second last': -2, 'third last': -3, pehla: 1, pehle: 1, doosra: 2, dusra: 2, teesra: 3, aakhri: -1 }
const ORD = '(second\\s+last|third\\s+last|first|second|third|fourth|fifth|sixth|last|final|[1-6](?:st|nd|rd|th)|pehla|doosra|dusra|teesra|aakhri)'
const POINT = '(?:bullet\\s+points?|bullets?|points?|items?|steps?)'
/** the points a message names by place: "the last point", "the first and second bullet", "bullets 2 and 4" */
export function pointsNamed(t: string): number[] {
  const a = new RegExp(`\\b${ORD}(?:\\s+(?:and|&|aur|with)\\s+(?:the\\s+)?${ORD})?\\s+${POINT}\\b(?:\\s+(?:and|&|with)\\s+(?:the\\s+)?${ORD}(?:\\s+${POINT})?\\b(?!\\s+slide))?`, 'i').exec(t)
  if (a) return [a[1], a[2], a[3]].filter((x): x is string => !!x).map((x) => NTH[x.toLowerCase().replace(/\s+/g, ' ')]!)
  const b = new RegExp(`\\b${POINT}\\s+(?:no\\.?\\s*|number\\s+)?(\\d{1,2})(?:\\s*(?:,|and|&|with)\\s*(?:${POINT}\\s+)?(\\d{1,2}))?\\b(?!\\s*(?:%|pt|px|words?))`, 'i').exec(t)
  return b ? [b[1], b[2]].filter((x): x is string => !!x).map(Number) : []
}
/** a point taken out, two exchanged, one moved to the top or bottom: the words are not rewritten, so no model writes (and nothing else on the slide, nor the slide itself, can go) */
function pointEdit<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  if (intent.tasks.length > 1 || c.selected || /\b(?:icons?|colou?r|bold|italic|bigger|smaller|animat\w*|shorte\w*|rewrite|reword|replace|change|short)\b/i.test(t)) return intent
  const at = pointsNamed(t)
  if (!at.length) return intent
  // "the last bullet is too long, cut it to five words" makes it SHORTER; it was taken out, and called done (2026-12-24). The writer changes that one point of the slide's list
  if (/\bcut\b[^.]{0,40}\b(?:to|down|by|in\s+half)\b|\btoo\s+(?:long|wordy)\b|\btrim\b/i.test(t)) { const one = theOneSlide(intent, c); return one && !one.slide.manual && ['text', 'element'].includes(one.task.family) ? put(intent, make('text', numbers([one.n]), { request: t.slice(0, 400) }, t)) : intent }
  const swap = /\b(?:swap|exchange|interchange|switch)\b/i.test(t), out = /\b(?:remove|delete|drop|erase|cut|hata\w*|nikal\w*)\b|\btake\b[^.]{0,20}\b(?:out|off|away)\b/i.test(t)
  const to = /\b(?:to|at)\s+(?:the\s+)?(top|first|start|beginning|bottom|end|last)\b/i.exec(t)
  const points = swap && at.length === 2 ? { do: 'swap', at } : out && !swap ? { do: 'remove', at } : to && !swap && /\b(?:move|bring|put|shift|push)\b/i.test(t) ? { do: 'move', at, to: /top|first|start|beginning/i.test(to[1]!) ? 'start' : 'end' } : null
  if (!points) return intent
  const said = targetsSaid(t, c.doc.slides.length), x = intent.tasks[0]
  const where: Ref[] = said.length ? numbers(said) : x && ['text', 'element'].includes(x.family) ? x.targets : []
  return put(intent, make('text', where, { request: t.slice(0, 400), points }, t))
}
/** "add one more point: works offline": the point as it was typed, by code (a writer made it "Works offline whenever you need it", 2026-12-24). Words that only say what it should be about ("about pricing") are a writer's */
const POINT_TYPED = /^(?=[^:]*\b(?:add|include|insert|put|jod\w*|daal\w*|dal\w*|likh\w*)\b)(?=[^:]*\b(?:bullet\s+point|bullet|point)\b)[^:]*:\s*["“]?([^"”\n]{2,160}?)["”]?\s*$/i
function pointTyped<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  const m = POINT_TYPED.exec(t), one = m && theOneSlide(intent, c)
  if (!one || !['text', 'element'].includes(one.task.family) || !Array.isArray((one.slide.content as { bullets?: unknown }).bullets) || /\b(?:remove|delete|replace|change|new\s+slide|under|sub-?\s*points?|before|after|between|about)\b/i.test(t.slice(0, t.indexOf(':')))) return intent
  const typed = m[1]!.trim().replace(/\.$/, ''), all = (one.slide.content as { bullets: string[] }).bullets
  const text = all.every((b) => /^[^\p{Ll}]/u.test(b)) ? typed.charAt(0).toUpperCase() + typed.slice(1) : typed
  return put(intent, make('text', numbers([one.n]), { request: t.slice(0, 400), points: { do: 'add', at: [-1], text: [text], ...(/\b(?:at|on)\s+(?:the\s+)?(?:top|start|beginning)\b/i.test(t.slice(0, t.indexOf(':'))) ? { to: 'start' } : {}) } }, t))
}
/** the one slide a plan is about, when the design draws it (its content is what is changed) */
function theOneSlide(intent: Plan, c: SaidContext) {
  const at = intent.tasks.length === 1 && !c.selected ? aimedAt(intent.tasks[0]!, c) : null, n = at?.length === 1 ? at[0]! : null
  const slide = n ? c.doc.slides[n - 1] : undefined
  return n && slide?.content ? { n, slide, task: intent.tasks[0]! } : null
}
/** "swap the left and right sides of the comparison": the two sides change places with everything in them. As object moves it was four boxes pushed over each other, and refused (2026-12-24) */
function sidesSwap<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  const one = theOneSlide(intent, c)
  if (!one || one.slide.layoutId !== 'comparison' || !/\b(?:swap|switch|exchange|interchange|flip|reverse|trade)\b/i.test(t) || /\b(?:slides\s+\d|colou?rs?|fonts?|icons?|points?|bullets?|headings?|titles?|words?|mirror\w*|to\s+an?\b|with\s+an?\b)/i.test(t)) return intent
  const both = /\b(?:sides|columns|halves|cards|parts)\b|\bleft\b[^.]{0,20}\bright\b|\bright\b[^.]{0,20}\bleft\b/i.test(t)
  return both ? put(intent, make('text', numbers([one.n]), { request: t.slice(0, 400), exact: [{ do: 'swap', path: 'left', with: 'right' }] }, t)) : intent
}
/**
 * "swap q2 and q3 on the roadmap", "swap rosa and kwame": two items the words NAME change places, each with everything in it. A label that says WHEN (Q2, March, Step 2) stays where it is: what is
 * planned for it moves. As object moves it had no answer at all (2026-12-24).
 */
const SWAP_TWO = /\b(?:swap|switch|exchange|interchange|trade)\s+(?:the\s+)?(?:places?\s+of\s+)?(.{2,40}?)\s+(?:and|with|&|aur)\s+(?:the\s+)?(.{2,40}?)(?=\s+(?:on|in|around|over|please|places?|cards?|steps?|phases?|slide)\b|\s*[.!,]|\s*$)/i
const WHEN = /^(?:q[1-4]|h[12]|\d{4}|(?:week|month|day|year|phase|step|stage|quarter)\s*\d+|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?(?:\s+\d{4})?|(?:q[1-4]|h[12])\s+\d{4})$/i
function itemsSwap<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  const m = SWAP_TWO.exec(t), one = m && theOneSlide(intent, c)
  if (!one || one.slide.manual || /\b(?:slides\s+\d|colou?rs?|fonts?|icons?|sizes?|positions?|words?)\b/i.test(t)) return intent
  const content = one.slide.content as Record<string, unknown>, kind = ITEMS[one.slide.layoutId]
  const parts: { path: string; item: unknown }[] = one.slide.layoutId === 'comparison' ? ['left', 'right'].map((path) => ({ path, item: content[path] })) : kind && kind.path !== 'labels' ? ((content[kind.path] ?? []) as unknown[]).map((item, i) => ({ path: `${kind.path}[${i}]`, item })) : []
  const nameOf = (x: unknown) => wordSet(typeof x === 'string' ? x : ['label', 'name', 'heading'].map((k) => (x as Record<string, unknown>)?.[k]).filter((v) => typeof v === 'string').join(' '))
  const named = (said: string) => { const w = [...wordSet(said)].filter((x) => !LITTLE.has(x)), hits = parts.filter((p) => { const have = nameOf(p.item); return w.length > 0 && w.every((x) => have.has(x)) }); return hits.length === 1 ? hits[0]! : null }
  const a = named(m[1]!), b = named(m[2]!)
  if (!a || !b || a === b) return intent
  const label = (p: { item: unknown }) => (p.item as { label?: unknown } | null)?.label
  const keep = [a, b].every((p) => typeof label(p) === 'string' && WHEN.test((label(p) as string).trim())) ? 'label' : undefined
  return put(intent, make('text', numbers([one.n]), { request: t.slice(0, 400), exact: [{ do: 'swap', path: a.path, with: b.path, ...(keep ? { keep } : {}) }] }, t))
}
/**
 * "put the metrics in reverse order": the items of the slide's own list, last first, as exact moves made by code. Planned by a model it was the third card "moved" twice from its old place
 * (one card twice, two gone: fresh round 3, 2026-12-25), or a table operation on number cards. Slides named or the whole deck: the SLIDES are reversed (moveSaid), not this.
 */
function itemsReverse<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  if (!/\b(?:reverse|ulta|opposite|backwards?)\b[^.]{0,20}\border\b|\border\b[^.]{0,20}\b(?:reverse|reversed)\b|\breverse\s+(?:the\s+)?(?:\w+\s+)?order\b/i.test(t) || /\b(?:slides|deck|presentation)\b/i.test(t) || targetsSaid(t, c.doc.slides.length).length > 1) return intent
  const one = theOneSlide(intent, c), kind = one && ITEMS[one.slide.layoutId]
  if (!one || !kind || kind.path === 'labels' || one.slide.manual) return intent
  const items = ((one.slide.content as Record<string, unknown>)[kind.path] ?? []) as unknown[]
  if (items.length < 2) return intent
  const exact = items.flatMap((_, i) => (items.length - 1 - i === i ? [] : [{ do: 'move', path: `${kind.path}[${i}]`, to: items.length - 1 - i }]))
  return put(intent, make('text', numbers([one.n]), { request: t.slice(0, 400), exact }, t))
}
/**
 * "rename the Signups series to New traders", "call the Apr bar April": a series or an item of a chart gets another name, its figures kept. With no such operation a model set a FIGURE instead and
 * the answer said the chart had no item "Signups" (round 6, 2026-12-25). Only when the old name IS a series or an item of a chart: on the slide named, else the slide on screen, else the one slide
 * of the deck whose chart has it. The new name is the person's own words.
 */
const CHART_KIND = '(series|legend|bars?|items?|categor(?:y|ies)|labels?|lines?|slices?|columns?)'
const CHART_RENAMES = [
  new RegExp(`\\b(?:rename|re-name)\\s+(?:the\\s+)?(?:${CHART_KIND}\\s+)?["“']?(.{1,40}?)["”']?(?:\\s+${CHART_KIND})?(?:\\s+(?:on|in)\\s+(?:the\\s+)?(?:chart|graph|slide\\s+\\d+))?\\s+(?:to|as|into)\\s+["“']?(.{1,60}?)["”']?\\s*[.!]?\\s*$`, 'i'),
  new RegExp(`\\b(?:call|name)\\s+the\\s+["“']?(.{1,40}?)["”']?\\s+${CHART_KIND}\\s+["“']?(.{1,60}?)["”']?\\s*[.!]?\\s*$`, 'i'),
  new RegExp(`\\bchange\\s+the\\s+(?:name\\s+of\\s+the\\s+)?["“']?(.{1,40}?)["”']?\\s+${CHART_KIND}(?:\\s+name)?\\s+to\\s+["“']?(.{1,60}?)["”']?\\s*[.!]?\\s*$`, 'i'),
]
function chartRename<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  let from = '', to = '', word = ''
  for (const re of CHART_RENAMES) {
    const m = re.exec(t.trim())
    if (!m) continue
    const g = m.slice(1)
    // the rename pattern has the kind word before or after the old name; the others after it
    if (re === CHART_RENAMES[0]) { word = g[0] ?? g[2] ?? ''; from = g[1]!; to = g[3]! } else { from = g[0]!; word = g[1]!; to = g[2]! }
    break
  }
  from = from.trim(); to = to.trim()
  if (!from || !to || from.toLowerCase() === to.toLowerCase() || intent.tasks.length > 1) return intent
  const kind = /^(?:series|legend|lines?)$/i.test(word) ? 'series' : word ? 'item' : undefined
  const has = (n: number) => c.doc.slides[n - 1]?.elements.some((e) => e.type === 'chart' && (kind !== 'item' && e.series.some((x) => x.name.toLowerCase() === from.toLowerCase()) || kind !== 'series' && e.labels.some((x) => x.toLowerCase() === from.toLowerCase()))) ?? false
  const said = targetsSaid(t, c.doc.slides.length)
  const all = c.doc.slides.map((_, i) => i + 1).filter(has)
  const n = said.length ? (said.length === 1 && has(said[0]!) ? said[0]! : null) : c.current && has(c.current) ? c.current : all.length === 1 ? all[0]! : null
  if (!n) return intent
  return put(intent, make('element', numbers([n]), { elements: [{ by: 'type', type: 'chart' }], ops: [{ op: 'chart_rename', from, to, ...(kind ? { kind } : {}) }] }, t))
}
/**
 * "show Paying traders as a line", "make the Costs series bars again": one series of a bar chart drawn as a line over the bars, or as bars (a combo chart: chart-style.ts lineSeries). Only when
 * the name IS a series of a bar chart: on the slide named, else the slide on screen, else the one slide of the deck whose chart has it.
 */
const SERIES_AS = /\b(?:show|draw|make|turn|display|change|put|have)\s+(?:the\s+)?["“']?(.{1,40}?)["”']?(?:\s+series)?\s+(?:as|into|to|in)\s+(?:a\s+|the\s+)?(line|bars?|columns?)(?:\s+again)?(?:\s+(?:on|in)\s+(?:the\s+)?(?:chart|graph|slide\s+\d+))?\s*[.!]?\s*$/i
function chartSeriesAs<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  const m = SERIES_AS.exec(t.trim())
  if (!m || intent.tasks.length > 1) return intent
  const name = m[1]!.trim(), as = /^line$/i.test(m[2]!) ? 'line' : 'bar'
  const has = (n: number) => c.doc.slides[n - 1]?.elements.some((e) => e.type === 'chart' && e.chartType === 'bar' && e.series.length >= 2 && e.series.some((x) => x.name.toLowerCase() === name.toLowerCase())) ?? false
  const said = targetsSaid(t, c.doc.slides.length)
  const all = c.doc.slides.map((_, i) => i + 1).filter(has)
  const n = said.length ? (said.length === 1 && has(said[0]!) ? said[0]! : null) : c.current && has(c.current) ? c.current : all.length === 1 ? all[0]! : null
  if (!n) return intent
  return put(intent, make('element', numbers([n]), { elements: [{ by: 'type', type: 'chart' }], ops: [{ op: 'chart_series_as', series: name, as }] }, t))
}
/**
 * "add a point to the Larkspur side: Works offline": a point added to a GROUP named by its heading (a side of a comparison, a phase of a roadmap, a quadrant), on the slide on screen when it has
 * that group, else on the one slide of the deck that has it. A model took "Larkspur" for the slide about Larkspur and put it on slide 3 twice (round 5, 2026-12-25). The words are the person's.
 */
const POINT_TO = /\b(?:add|put|include|insert|write)\s+(?:a\s+|another\s+|one\s+more\s+|this\s+|new\s+)?(?:point|bullet|line|item)\s+(?:to|in|into|under|on|for)\s+(?:the\s+)?(.{1,40}?)(?:\s+(?:side|column|card|box|phase|quarter|list|part|quadrant))?\s*[:\-–]\s*["“']?(.{1,120}?)["”']?\s*[.!]?\s*$/i
function groupsOf(slide: Presentation['slides'][number]): { path: string; names: Set<string> }[] {
  const c = slide.content as Record<string, unknown> | undefined
  if (!c || slide.manual) return []
  const named = (x: unknown, ...keys: string[]) => wordSet(keys.map((k) => (x as Record<string, unknown>)?.[k]).filter((v) => typeof v === 'string').join(' '))
  if (slide.layoutId === 'comparison') return ['left', 'right'].map((k) => ({ path: k, names: named(c[k], 'heading') }))
  if (slide.layoutId === 'roadmap') return ((c['phases'] ?? []) as unknown[]).map((x, i) => ({ path: `phases[${i}]`, names: named(x, 'heading', 'label') }))
  if (slide.layoutId === 'matrix') return ((c['quadrants'] ?? []) as unknown[]).map((x, i) => ({ path: `quadrants[${i}]`, names: named(x, 'heading') }))
  return []
}
function pointToGroup<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  const m = POINT_TO.exec(t.trim())
  if (!m || intent.tasks.length > 1 || c.selected) return intent
  const want = [...wordSet(m[1]!)].filter((x) => !LITTLE.has(x) && !/^(?:side|column|card|box|phase|quarter|list|part|quadrant|slide)$/.test(x))
  if (!want.length) return intent
  const hits = (n: number) => groupsOf(c.doc.slides[n - 1]!).filter((g) => want.every((w) => g.names.has(w))).map((g) => ({ n, path: g.path }))
  const said = targetsSaid(t, c.doc.slides.length)
  const here = said.length === 1 ? hits(said[0]!) : c.current ? hits(c.current) : []
  const found = here.length ? here : said.length ? [] : c.doc.slides.flatMap((_, i) => hits(i + 1))
  if (found.length !== 1) return intent
  return put(intent, make('text', numbers([found[0]!.n]), { request: t.slice(0, 400), exact: [{ do: 'add', path: `${found[0]!.path}.bullets`, item: m[2]!.trim() }] }, t))
}
/**
 * "put Close before Snap": one item of the slide's own list put before or after another, both named by their words, on the slide named or on screen. Read by a model it was "the SLIDE called Close"
 * and nothing was found (round 4, 2026-12-25). A message that names slides is about slides.
 */
const BEFORE_AFTER = /^(?:please\s+)?(?:put|move|place|bring|shift)\s+(?:the\s+)?(.{1,40}?)\s+(before|after|ahead\s+of|in\s+front\s+of|above|below|behind)\s+(?:the\s+)?(.{1,40}?)(?:\s+on\s+(?:this|the)\s+slide)?\s*[.!]?\s*$/i
function itemBeforeItem<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  const m = BEFORE_AFTER.exec(t.trim())
  if (!m || intent.tasks.length > 1 || c.selected || /\bslides?\b|\bpages?\b/i.test(t) || targetsSaid(t, c.doc.slides.length).length) return intent
  const one = theOneSlide(intent, c) ?? (c.current && c.doc.slides[c.current - 1]?.content ? { n: c.current, slide: c.doc.slides[c.current - 1]! } : null), kind = one && ITEMS[one.slide.layoutId]
  if (!one || !kind || kind.path === 'labels' || one.slide.manual) return intent
  const items = ((one.slide.content as Record<string, unknown>)[kind.path] ?? []) as unknown[]
  const nameOf = (x: unknown) => wordSet(typeof x === 'string' ? x : ['label', 'name', 'heading'].map((k) => (x as Record<string, unknown>)?.[k]).filter((v) => typeof v === 'string').join(' '))
  const named = (said: string) => { const w = [...wordSet(said)].filter((x) => !LITTLE.has(x)), hits = items.flatMap((x, i) => (w.length && w.every((y) => nameOf(x).has(y)) ? [i] : [])); return hits.length === 1 ? hits[0]! : -1 }
  const a = named(m[1]!), b = named(m[3]!)
  if (a < 0 || b < 0 || a === b) return intent
  const order = items.map((_, i) => i).filter((i) => i !== a)
  order.splice(order.indexOf(b) + (/^(?:after|below|behind)$/i.test(m[2]!.trim()) ? 1 : 0), 0, a)
  const exact = order.flatMap((from, place) => (from === place ? [] : [{ do: 'move', path: `${kind.path}[${from}]`, to: place }]))
  return exact.length ? put(intent, make('text', numbers([one.n]), { request: t.slice(0, 400), exact }, t)) : intent
}
/**
 * "the launch moves to Q4": an item of a roadmap or timeline, named by its words, is now planned for another time. Its label (the WHEN) becomes that time and the items stay in time order;
 * when another item already has that time, the two plans change places and the labels stay. As a model's plan it was the heading renamed "Q4 Launch", left in the Q2 column (round 2, 2026-12-25).
 */
const MOVES_TO = /^(?:so\s+|and\s+|now\s+)?(?:the\s+)?(.{2,40}?)\s+(?:now\s+)?(?:moves?|is\s+moved|shifts?|slips?|goes|is\s+pushed|gets\s+pushed|is\s+delayed|is\s+planned|will\s+happen|happens|comes)\s+(?:back\s+|out\s+)?(?:to|into|in|until|for)\s+(?:the\s+)?["“']?([^"”'.!]{2,20}?)["”']?\s*[.!]?\s*$/i
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
/** a time as a month number to sort by (Q3 2027 → 2027·12 + 7); null when it is not a time */
function whenKey(label: string): number | null {
  const t = label.trim().toLowerCase(), y = /\b(\d{4})\b/.exec(t), rest = t.replace(/\b\d{4}\b/, '').trim()
  const q = /^q([1-4])$/.exec(rest), h = /^h([12])$/.exec(rest), m = MONTHS.findIndex((x) => rest.startsWith(x))
  const month = q ? (Number(q[1]) - 1) * 3 + 1 : h ? (Number(h[1]) - 1) * 6 + 1 : m >= 0 ? m + 1 : !rest ? 1 : null
  return month === null || (!y && !rest) ? null : (y ? Number(y[1]) : 0) * 12 + month
}
function itemToWhen<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  const m = MOVES_TO.exec(t.trim()), one = m && theOneSlide(intent, c)
  if (!one || one.slide.manual || !WHEN.test(m[2]!.trim()) || /\bslides?\b/i.test(m[1]!)) return intent
  const kind = one.slide.layoutId === 'roadmap' ? { path: 'phases', name: 'heading' } : one.slide.layoutId === 'timeline' ? { path: 'steps', name: 'detail' } : null
  if (!kind) return intent
  const items = ((one.slide.content as Record<string, unknown>)[kind.path] ?? []) as { label: string; [k: string]: unknown }[]
  const stem = (w: string) => w.replace(/(?:es|s)$/, '')
  const want = [...wordSet(m[1]!)].filter((x) => !LITTLE.has(x)).map(stem)
  const hits = items.flatMap((x, i) => { const have = new Set([...wordSet(String(x[kind.name] ?? ''))].map(stem)); return want.length && want.every((w) => have.has(w)) ? [i] : [] })
  if (hits.length !== 1) return intent
  const i = hits[0]!, to = /^[qh][1-4]\b/i.test(m[2]!.trim()) ? m[2]!.trim().toUpperCase() : m[2]!.trim()
  if (items[i]!.label.trim().toLowerCase() === to.toLowerCase()) return intent // (already then: the planner says so)
  const there = items.findIndex((x, k) => k !== i && x.label.trim().toLowerCase() === to.toLowerCase())
  if (there >= 0) return put(intent, make('text', numbers([one.n]), { request: t.slice(0, 400), exact: [{ do: 'swap', path: `${kind.path}[${i}]`, with: `${kind.path}[${there}]`, keep: 'label' }] }, t))
  const labels = items.map((x, k) => (k === i ? to : x.label)), keys = labels.map(whenKey)
  const order = keys.every((k) => k !== null) ? labels.map((_, k) => k).sort((a, b) => keys[a]! - keys[b]! || a - b) : labels.map((_, k) => k)
  const exact: Record<string, unknown>[] = [{ do: 'set', path: `${kind.path}[${i}].label`, to }]
  order.forEach((from, place) => { if (from !== place) exact.push({ do: 'move', path: `${kind.path}[${from}]`, to: place }) })
  return put(intent, make('text', numbers([one.n]), { request: t.slice(0, 400), exact }, t))
}
/**
 * "change 9 in 10 to 87%": a figure WRITTEN on the slide, exchanged for another as typed. It was read as "the 9 on slide 10" (2026-12-24). Only words that stand in the slide's text just so, and in no
 * chart or table of it (their figures are changed as data: figuresSaid).
 */
const FIGURE_TO = /\b(?:change|make|update|set|correct|edit|replace)\s+(?:the\s+)?["“']?([^"”'\n]{1,40}?)["”']?\s+(?:to|with|into)\s+["“']?([^"”'\n]{1,40}?)["”']?(?=\s+(?:on|in)\s+(?:the\s+)?(?:slide|this)\b|\s*[.!]?\s*$)/i
function figureWritten<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  const m = FIGURE_TO.exec(t), find = m?.[1]!.trim() ?? '', to = m?.[2]!.trim() ?? ''
  if (!m || intent.tasks.length > 1 || c.selected || !/\d/.test(find) || !/\d/.test(to) || /^(?:slides?|points?|steps?|bullets?|rows?|columns?|q[1-4]|h[12])\b/i.test(find) || /\b(?:pt|px|points?|words?|bullets?|slides?|seconds?|columns?|rows?)\b/i.test(to)) return intent
  const edge = (s: string) => new RegExp(`(?<![\\p{L}\\p{N}.,])${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}]|[.,]\\d)`, 'iu')
  const re = edge(find), data = (e: SlideElement) => (e.type === 'table' ? [e.header, ...e.rows].flat() : e.type === 'chart' ? [...e.labels, ...e.series.flatMap((x) => x.values.map(String))] : [])
  const on = c.doc.slides.flatMap((s, i) => (s.elements.some((e) => re.test(textOf(e))) ? [i + 1] : [])), said = targetsSaid(t, c.doc.slides.length)
  const n = said.length ? (said.length === 1 && on.includes(said[0]!) ? said[0]! : null) : c.current && on.includes(c.current) ? c.current : on.length === 1 ? on[0]! : null
  if (!n || c.doc.slides[n - 1]!.elements.some((e) => data(e).some((x) => re.test(x)))) return intent
  return put(intent, make('element', numbers([n]), { elements: [{ by: 'all_text' }], ops: [{ op: 'replace_words', find, with: figureOnly(c.doc, n, re, to) }] }, t))
}
/**
 * "change 120 to 135 weekly testers": a number's box takes the FIGURE; the words after it name what is counted, and when the label under that number already says them ("Weekly active testers")
 * they stay out of the number (it read "135 weekly testers" in big type above "Weekly active testers": fresh round 3, 2026-12-25). Words the label does not say are kept as typed.
 */
const FIGURE_THEN_WORDS = /^([$€£₹]?\s?\d[\d,.]*\s?(?:%|k|m|bn|x|\/\s?\d+)?)\s+(\p{L}[\p{L}\s'-]*)$/iu
function figureOnly(doc: Presentation, n: number, re: RegExp, to: string): string {
  const m = FIGURE_THEN_WORDS.exec(to.trim())
  if (!m) return to
  const slide = doc.slides[n - 1]!, box = slide.elements.find((e) => e.type === 'text' && re.test(textOf(e)))
  if (!box) return to
  const stem = (w: string) => w.toLowerCase().replace(/(?:es|s)$/, '')
  const label = new Set(stackUnder(doc, slide, box).filter((e) => e.type === 'text').flatMap((e) => (textOf(e).match(/\p{L}+/gu) ?? []).map(stem)))
  const words = (m[2]!.match(/\p{L}+/gu) ?? []).map(stem)
  return words.length && words.every((w) => label.has(w)) ? m[1]!.trim() : to
}
/** "convert the roadmap into a table": the slide itself becomes a table with its own words, never a second slide beside it (it came back as a new slide of blanks, called done: 2026-12-24) */
const INTO_A_TABLE = /\b(?:convert|turn|change|transform|make|show|put|redo|rebuild|reformat)\b[^.]{0,60}\b(?:in(?:to)?|to|as)\s+(?:an?\s+)?(?:\w+\s+)?table\b|\btable\s+(?:me|mein|main)\s+(?:badal|convert|kar|bana|dikha)\w*/i
function intoATable<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  const one = theOneSlide(intent, c)
  if (!one || one.task.family !== 'visual' || !INTO_A_TABLE.test(t) || /\b(?:add|new|next\s+to|beside|below|under|also|insert|another|keep|chart|graph|csv|file|sheet|excel|attached)\b/i.test(t)) return intent
  const v = one.task.values as { make?: string[]; from?: string }
  return v.make?.join() === 'table' && ['any', 'slides'].includes(v.from ?? 'any') && !['table', 'chart', 'data', 'title', 'section-divider', 'thank-you'].includes(one.slide.layoutId) ? put(intent, make('layout', numbers([one.n]), { layout: 'table' }, t)) : intent
}
/** "remove all my speaker notes": emptied by code, everywhere unless a slide is named, never a rewrite of the slides */
function notesOut<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  if (intent.tasks.length > 1 || !/\b(?:remove|delete|clear|erase|wipe|hata\w*|strip)\b[^.]{0,30}\b(?:(?:speaker|presenter)\s+notes?|notes)\b|\btake\b[^.]{0,30}\bnotes\b[^.]{0,10}\b(?:out|off|away)\b/i.test(t) || /\b(?:sticky|foot)\s*notes?\b|\bnotes?\s+(?:slide|page|box|icon|about|saying|at\s+the|section)\b|\b(?:write|add|new|rewrite|replace)\b/i.test(t)) return intent
  if (/\bnotes?\b[^.]{0,20}\b(?:from|in|of)\s+(?:the\s+)?(?:table|chart|title|picture)\b/i.test(t)) return intent
  return put(intent, make('text', whereSaid(t, c) ?? (/\bthis\s+(?:slide|page)\b/i.test(t) ? [] : [{ by: 'all' }]), { request: t.slice(0, 400), clearNotes: true }, t))
}
/** "remove the word pre-seed (from slide 1)": that word alone, found and taken out by code */
function wordOut<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  const m = /\b(?:remove|delete|drop|erase|take\s+out|hata\s+do)\s+(?:the\s+)?(?:word|words|phrase)\s+(?!(?:from|on|in|at|that|which|and|under|below|above|about|next|beside|inside)\b)["“'‘]?([^"”\n]{1,60}?)["”'’]?(?=\s+(?:from|on|in|everywhere|throughout)\b|\s*[.!]?\s*$)/i.exec(t)
  if (!m || intent.tasks.length > 1 || c.selected) return intent
  const where = whereSaid(t, c) ?? []
  return put(intent, make('element', where, { elements: [{ by: 'all_text' }], ops: [{ op: 'replace_words', find: m[1]!.trim(), with: '' }] }, t))
}
// ── the items of a slide ───────────────────────────────────────────────────────────────────────────────────────────────────
/** what the items of each layout are called, and where they are in its content (people have names, months are the labels of a chart) */
const ITEMS: Record<string, { path: string; noun: string }> = {
  team: { path: 'people', noun: 'team|person|people|member|founder|colleague' }, process: { path: 'steps', noun: 'step|stage' }, timeline: { path: 'steps', noun: 'step|milestone|event|date|year' },
  roadmap: { path: 'phases', noun: 'phase|quarter|milestone|stage' }, metrics: { path: 'metrics', noun: 'number|metric|stat|figure|card|kpi' }, pricing: { path: 'tiers', noun: 'plan|tier|package' },
  pillars: { path: 'pillars', noun: 'pillar|card' }, funnel: { path: 'stages', noun: 'stage|step' }, agenda: { path: 'items', noun: 'item|topic|point' }, chart: { path: 'labels', noun: 'month|bar|year|quarter|week|day|column|category' },
}
/** how things look or where they stand is about OBJECTS, whatever they say */
const LOOKS = /\b(?:colou?rs?|bold|italic|underline|fonts?|sizes?|bigger|smaller|larger|align\w*|cent(?:re|er)\w*|left|right|up|down|shapes?|box(?:es)?|icons?|stickers?|photos?|pictures?|images?|animat\w*|borders?|shadows?|backgrounds?|highlight\w*|legend|axis|axes|hide|gridlines?|slides?\s+after|new\s+slide)\b/i
const ITEM_VERB = /\b(?:add|insert|include|remove|delete|drop|take\s+(?:out|off|away)|move|shift|keep|hata\w*|jod\w*)\b/i
const CHANGE_VERB = /\b(?:change|replace|rename|call|make|set|update|should\s+(?:be|say)|is\s+now)\b/i
/**
 * ONE ITEM of a slide's list: a person added to the team, a step renamed, a month added to the chart, "move beta to q4". A plan of object changes for it leaves holes (a name deleted, its card still
 * there) or moves a box; a whole plan of pieces loses parts. It is one change of the slide's CONTENT, written as exact changes and laid out again by the design (capabilities/writing.ts form A).
 * Only on a slide the design draws, with nothing selected, and when the words name an item, its kind or its place; every task on that slide becomes the one.
 */
function itemsSaid<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  if (c.selected || !intent.tasks.length) return intent
  const on = new Map<number, Task[]>()
  for (const x of intent.tasks) { const a = aimedAt(x, c); if (a?.length === 1 && (ON_SLIDES.has(x.family) || x.family === 'visual')) { const n = a[0]!; on.set(n, [...(on.get(n) ?? []), x]) } }
  const one = new Map<Task, Task | null>()
  for (const [n, xs] of on) {
    // the words about this slide: the whole message when it is about nothing else, the parts' own words when it is
    const said = xs.length === intent.tasks.length ? t : xs.every((x) => x.phrase) ? [...new Set(xs.map((x) => x.phrase!))].join('; ') : ''
    if (said && aboutItems(xs, said, c.doc.slides[n - 1])) xs.forEach((x, i) => one.set(x, i ? null : make('text', numbers([n]), { request: said.slice(0, 400) }, said)))
  }
  return one.size ? { ...intent, tasks: intent.tasks.flatMap((x) => { const y = one.get(x); return y === undefined ? [x] : y ? [y] : [] }) } : intent
}
function aboutItems(xs: Task[], t: string, slide: Presentation['slides'][number] | undefined): boolean {
  const kind = slide && !slide.manual && slide.content ? ITEMS[slide.layoutId] : undefined
  // (the words typed for the slide are not about its looks: "step 3 is Scan and say Take a photo of the bill")
  if (!kind || LOOKS.test(t.replace(/["“][^"”\n]*["”]|\b(?:say|says|saying|reads?)\b.*$/gi, ' '))) return false
  // the numbers a design draws on its steps ("remove the numbers 01 02 03 from the steps") are objects of the slide, no words of its content
  if (ITEM_VERB.test(t) && /\bnumber(?:s|ing)\b/i.test(t) && !/\b(?:metrics|chart|pricing)\b/.test(slide!.layoutId)) return false
  const OBJECT_OPS = ['delete', 'rewrite_text', 'move', 'chart_add', 'add_text']
  const mine = (x: Task) => (x.family === 'element' && opsOf(x).every((o) => OBJECT_OPS.includes(String(o['op'])))) || (x.family === 'text' && !('points' in x.values) && !('notesOnly' in x.values)) || (x.family === 'visual' && (x.values as { where?: string }).where === 'update')
  if (!xs.every(mine) || xs.every((x) => x.family === 'text')) return false
  const items = ((slide!.content as Record<string, unknown>)[kind.path] ?? []) as (string | { name?: string; heading?: string; label?: string })[]
  const have = wordSet(t), named = items.some((x) => [...wordSet(typeof x === 'string' ? x : [x.name, x.heading, x.label].filter(Boolean).join(' '))].some((w) => w.length > 2 && !LITTLE.has(w) && have.has(w)))
  const nth = new RegExp(`\\b(?:${kind.noun})s?\\s+(?:no\\.?\\s*|number\\s+)?\\d{1,2}\\b|\\b${ORD}\\s+(?:${kind.noun})s?\\b`, 'i').test(t), noun = new RegExp(`\\b(?:${kind.noun})s?\\b`, 'i').test(t)
  return (ITEM_VERB.test(t) && (named || noun)) || (CHANGE_VERB.test(t) && nth)
}
/**
 * "the grow phase should come with two points": the count is of ONE item's own points, not of the slide's items (read as the slide's, a roadmap of three phases was to be cut to two and was refused,
 * 2026-12-24). The words stay as the request, and the writer makes exact changes inside that item.
 */
function pointsOfOneItem<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  const have = wordSet(t)
  return { ...intent, tasks: intent.tasks.map((x) => {
    const { totalPoints, addPoints, ...values } = x.values as Record<string, unknown>
    const at = x.family === 'text' && (totalPoints || addPoints) ? aimedAt(x, c) : null, content = at?.length === 1 ? c.doc.slides[at[0]! - 1]?.content : null
    if (!content) return x
    // the items that hold a list of their own: phases, plans, quadrants
    const holders = Object.values(content).flatMap((v) => (Array.isArray(v) ? v : [])).filter((v): v is Record<string, unknown> => !!v && typeof v === 'object' && Object.values(v).some(Array.isArray))
    const named = holders.filter((h) => [h['heading'], h['name'], h['label']].some((s) => typeof s === 'string' && [...wordSet(s)].some((w) => (w.length > 2 || /\d/.test(w)) && !LITTLE.has(w) && have.has(w))))
    return named.length === 1 ? { ...x, values: { ...values, request: t.slice(0, 400) } } as unknown as Task : x
  }) }
}
/** words for ONE slide planned as several tasks are written in one go: each knows the others, and none is written over by the next */
function oneText<I extends Plan>(intent: I): I {
  const plain = (x: Task) => x.family === 'text' && Object.keys(x.values).every((k) => k === 'request')
  const key = (x: Task) => JSON.stringify(x.targets), first = new Map<string, Task>()
  const tasks = intent.tasks.flatMap((x) => {
    if (!plain(x) || !x.targets.length) return [x]
    const was = first.get(key(x)), mine = (x.values as { request: string }).request
    const joined = was ? `${(was.values as { request: string }).request}; ${mine}` : ''
    if (!was || joined.length > 400) { const own = { ...x, values: { ...x.values } } as Task; first.set(key(x), own); return [own] }
    ;(was.values as { request: string }).request = joined
    if (x.phrase && was.phrase) (was as { phrase?: string }).phrase = `${was.phrase}; ${x.phrase}`.slice(0, 300)
    return []
  })
  return tasks.length === intent.tasks.length || tasks.some((x) => x.targets.some((r) => r.by === 'added_by_task')) ? intent : { ...intent, tasks }
}

const textOf = (e: SlideElement) => (e.type === 'text' ? e.paragraphs.map((p) => p.runs.map((r) => r.text).join('')).join(' ') : '')
/** words every sentence has: sharing one says nothing about which box is meant */
const LITTLE = new Set(['the', 'and', 'for', 'with', 'you', 'your', 'our', 'are', 'was', 'from', 'that', 'this', 'has', 'have', 'its', 'not', 'all', 'can', 'will', 'into', 'over', 'per', 'day', 'new', 'one'])
/**
 * New words the person typed go into the box they are the new version OF: "his full name is Kwame Owusu Mensah" belongs to the box that says "Kwame Mensah", never to the title. Only when the message
 * names no box itself, the box the plan picked shares no word with the new ones, and exactly one other box of the slide shares the most.
 */
function wordsToTheirBox<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  if (c.selected || /\b(?:title|heading|headline|subtitle|sub-title|caption|quote|label)s?\b/i.test(t)) return intent
  return { ...intent, tasks: intent.tasks.map((x) => {
    const typed = x.family === 'element' ? opsOf(x).find((o) => o['op'] === 'rewrite_text' && typeof o['text'] === 'string') : undefined
    const at = typed ? aimedAt(x, c) : null
    if (!typed || at?.length !== 1) return x
    const boxes = (c.doc.slides[at[0]! - 1]?.elements ?? []).filter((e): e is Extract<SlideElement, { type: 'text' }> => e.type === 'text' && !e.decorative && !!textOf(e).trim())
    // (words that say something: "Take a photo of the bill" went to "Start the day" for its "the", away from the box the plan had right, 2026-12-24)
    const telling = (s: string) => [...wordSet(s)].filter((w) => w.length > 2 && !LITTLE.has(w)), want = telling(typed['text'] as string)
    const share = (e: SlideElement) => { const h = telling(textOf(e)); return want.filter((w) => h.includes(w)).length / Math.max(1, h.length) }
    const refs = (x.values as { elements?: { by: string; role?: string; text?: string }[] }).elements ?? []
    const picked = boxes.filter((e) => refs.some((r) => (r.by === 'role' && r.role === e.role) || (r.by === 'text' && !!r.text && textOf(e).toLowerCase().includes(r.text.toLowerCase()))))
    if (picked.some((e) => share(e) > 0)) return x
    const best = Math.max(0, ...boxes.map(share)), top = boxes.filter((e) => share(e) === best)
    return best >= 0.5 && top.length === 1 ? { ...x, values: { ...x.values, elements: [{ by: 'text', text: textOf(top[0]!).slice(0, 120) }] } } as Task : x
  }) }
}
/**
 * "the heading on slide 6 should be: Why traders switch" is the slide's title. The model picked the first heading inside a card, by its words, and the card lost its name (2026-12-24). One heading named,
 * no card or column, and the words of the box picked are nowhere in the message: the title it is, when the slide has one.
 */
function headingIsTheTitle<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  if (c.selected || (t.match(/\b(?:title|heading|headline)\b/gi) ?? []).length !== 1 || /\b(?:headings|headlines|titles|sub-?\s?(?:title|heading)|cards?|columns?|boxe?s|tiles?|sections?|items?|steps?|left|right|chart|table)\b/i.test(t)) return intent
  const have = wordSet(t)
  return { ...intent, tasks: intent.tasks.map((x) => {
    const refs = x.family === 'element' ? (x.values as { elements?: { by: string; text?: string }[] }).elements ?? [] : [], at = refs.length === 1 && refs[0]!.by === 'text' ? aimedAt(x, c) : null
    const slide = at?.length === 1 ? c.doc.slides[at[0]! - 1] : undefined
    if (!slide || holds(have, refs[0]!.text ?? '') || !slide.elements.some((e) => e.type === 'text' && e.role === 'title')) return x
    return { ...x, values: { ...x.values, elements: [{ by: 'role', role: 'title' }] } } as Task
  }) }
}
/** Words TYPED for the slide (after a colon, in quotation marks) reach the writer: "add a founder: Lena Ortiz, head of design" was passed on as "add Lena Ortiz as a founder", and the writer made up the role (2026-12-24). */
const TYPED = /:\s+([^:\n]{2,300})$|["“]([^"”\n]{2,300})["”]/g
function typedKept<I extends Plan>(intent: I, t: string): I {
  return { ...intent, tasks: intent.tasks.map((x) => {
    const v = x.values as { request?: string }, own = intent.tasks.length === 1 ? t : x.phrase ?? ''
    if (x.family !== 'text' || !v.request) return x
    const has = wordSet(v.request), lost = [...own.matchAll(TYPED)].some((m) => !holds(has, m[1] ?? m[2]!))
    return lost ? { ...x, values: { ...x.values, request: own.slice(0, 400) } } as Task : x
  }) }
}
/** words for the bottom of ONE slide ("space for signature at the bottom of the last slide") are a text box there; the footer is every slide's */
function footerIsEverySlide<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  const said = targetsSaid(t, c.doc.slides.length)
  if (!said.length || EVERYWHERE.test(t) || said.length > 3) return intent
  return { ...intent, tasks: intent.tasks.map((x) => { const v = x.values as { text?: string; mode?: string; logo?: string }; return x.family === 'footer' && v.text?.trim() && !v.logo ? make('element', numbers(said), { elements: [{ by: 'selected' }], ops: [{ op: 'add_text', text: v.text.trim(), at: 'bottom' }] }, x.phrase ?? t) : x }) }
}

// ── size, colour, pictures ───────────────────────────────────────────────────────────────────────────────────────────────
/** "reduce it by 4 points", said about how big the words are: 4 less than each has now, never size 4 and never fewer words */
function pointsLess<I extends Plan>(intent: I, t: string): I {
  const m = /\bby\s+(\d{1,2})\s*(?:points?|pts?|px|sizes?)?\b(?!\s*(?:%|percent))/i.exec(t)
  if (!m || intent.tasks.length !== 1 || !/\b(?:big|small|bigger|smaller|size|fonts?|letters?)\b/i.test(t) || !/\b(?:words?|text|fonts?|letters?|titles?|headings?|bullets?|size)\b/i.test(t)) return intent
  const less = /\b(?:reduc\w*|decreas\w*|smaller|less|lower|shrink|down|kam|chh?ota)\b/i.test(t), more = /\b(?:increas\w*|bigger|larger|enlarge|raise|up|badha\w*|bada)\b/i.test(t)
  if (less === more) return intent
  const x = intent.tasks[0]!, op = { op: 'font_size', delta: Number(m[1]) * (less ? -1 : 1) }
  if (x.family === 'text') return { ...intent, tasks: [make('element', x.targets, { elements: [{ by: 'all_text' }], ops: [op] }, t)] }
  if (x.family !== 'element' || opsOf(x).length !== 1 || !['font_size', 'resize'].includes(String(opsOf(x)[0]!['op']))) return intent
  return { ...intent, tasks: [{ ...x, values: { ...x.values, ops: [op] } } as Task] }
}
/** "half of its size", "twice as big": the factor the words give, never its opposite */
function factorSaid<I extends Plan>(intent: I, t: string): I {
  const f = /\bhalf\s+(?:of\s+)?(?:(?:the|its|it's|their|current|original|present)\s+)*size\b|\bhalf\s+as\s+(?:big|large|wide)\b|\baadh[ae]\b/i.test(t) ? 0.5 : /\b(?:double|twice)\s+(?:of\s+)?(?:(?:the|its|it's|their|current|original)\s+)*size\b|\btwice\s+as\s+(?:big|large)\b/i.test(t) ? 2 : null
  if (!f) return intent
  return { ...intent, tasks: intent.tasks.map((x) => (x.family === 'element' && opsOf(x).filter((o) => o['op'] === 'resize').length === 1 ? { ...x, values: { ...x.values, ops: opsOf(x).map((o) => (o['op'] === 'resize' && o['scale'] !== undefined && o['scale'] !== f ? { ...o, scale: f } : o)) } } as Task : x)) }
}
/** "remove bold from all slides": the style taken OFF, when the plan put it on */
function styleOff<I extends Plan>(intent: I, t: string): I {
  const off = (['bold', 'italic', 'underline'] as const).filter((k) => new RegExp(`\\b(?:remove|without|no|not|un-?|take\\s+off|turn\\s+off|stop)\\s*(?:the\\s+|all\\s+(?:the\\s+)?)?${k}`, 'i').test(t) && !new RegExp(`\\b(?:make|set|add)\\b[^.]{0,30}\\b${k}`, 'i').test(t))
  if (!off.length) return intent
  return { ...intent, tasks: intent.tasks.map((x) => (x.family === 'element' ? { ...x, values: { ...x.values, ops: opsOf(x).map((o) => (o['op'] === 'text_style' ? { ...o, ...Object.fromEntries(off.filter((k) => o[k] === true).map((k) => [k, false])) } : o)) } } as Task : x)) }
}
/** a colour taken back in the same breath ("green, no wait, make it teal"): the last one said is the one meant */
export function colourTakenBack(t: string): { from: string; to: string } | null {
  const names = Object.keys(COLOUR_NAMES).sort((a, b) => b.length - a.length).join('|')
  const m = new RegExp(`\\b((?:light\\s+|dark\\s+)?(?:${names}))\\b[^.\\n]{0,12}?\\b(?:no\\s+wait|no\\s+no|wait|no|actually|sorry|nahi|rather|scratch\\s+that|i\\s+mean)\\b[^.\\n]{0,24}?\\b((?:light\\s+|dark\\s+)?(?:${names}))\\b`, 'i').exec(t)
  const from = m && namedColour(m[1]!), to = m && namedColour(m[2]!)
  return from && to && from !== to ? { from, to } : null
}
function lastColour<I extends Plan>(intent: I, t: string): I {
  const c = colourTakenBack(t)
  if (!c) return intent
  const fix = (v: unknown): unknown => (typeof v === 'string' ? (/^#[0-9a-f]{6}$/i.test(v) && sameColourFamily(v, c.from) && !sameColourFamily(v, c.to) ? c.to : v) : Array.isArray(v) ? v.map(fix) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fix(x)])) : v)
  return { ...intent, tasks: intent.tasks.map((x) => ({ ...x, values: fix(x.values) }) as Task) }
}
/** "change whatever is red to blue": the THINGS of that colour, wherever they are; new deck colours would leave them red */
function colourToColour<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  const names = Object.keys(COLOUR_NAMES).join('|')
  const m = new RegExp(`\\b(?:whatever|everything|anything|all\\s+things?|all\\s+that)\\s+(?:that\\s+|which\\s+)?(?:is\\s+|are\\s+)?(?:in\\s+)?(${names})\\s+(?:colou?r\\s+)?(?:in)?to\\s+(${names})\\b`, 'i').exec(t)
  if (!m || intent.tasks.length > 1 || c.selected) return intent
  const x = intent.tasks[0]
  if (x && !['palette', 'element', 'template'].includes(x.family)) return intent
  return put(intent, make('element', whereSaid(t, c) ?? (ONE_THING.test(t) ? [] : [{ by: 'all' }]), { elements: [{ by: 'color', color: m[1]!.toLowerCase() }], ops: [{ op: 'shape_style', fill: COLOUR_NAMES[m[2]!.toLowerCase()] }] }, t))
}
/** "heads are getting cut, show the full photo": the same photo, shown whole; never another photo and never a tighter crop */
function wholePicture<I extends Plan>(intent: I, t: string): I {
  const pic = '(?:photo|picture|image|pic)s?'
  if (!new RegExp(`\\b(?:show|see|display|want|need|dikha\\w*)\\b[^.]{0,20}\\b(?:full|whole|entire|complete|poor[ai])\\s+${pic}\\b|\\b(?:heads?|faces?|${pic})\\b[^.]{0,20}\\b(?:getting|is|are|gets?)\\s+(?:cut|cropped|chopped)\\b`, 'i').test(t) || !new RegExp(`\\b${pic}\\b`, 'i').test(t)) return intent
  return { ...intent, tasks: intent.tasks.map((x) => {
    const v = x.values as { remove?: boolean; replace?: string; cutout?: boolean; attached?: unknown[]; elements?: unknown[] }
    const guess = (x.family === 'picture' && !v.remove && !v.replace && !v.cutout && !v.attached?.length) || (x.family === 'element' && opsOf(x).length > 0 && opsOf(x).every((o) => ['crop', 'picture_style', 'resize'].includes(String(o['op']))))
    return guess ? { ...x, family: 'element', values: { elements: x.family === 'element' ? v.elements : [{ by: 'type', type: 'image' }], ops: [{ op: 'picture_style', fit: 'contain' }] } } as unknown as Task : x
  }) }
}
/** "exchange the photos of slide 2 and slide 3": the pictures trade places, never the slides */
function photosSwap<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  const says = /\b(?:swap|exchange|interchange|switch)\b[^.]{0,20}\b(?:photos?|pictures?|images?|pics?)\b/i
  const verb = says.exec(t)
  if (!verb) return intent
  // the slides named right after it: the first two (a later one belongs to another request of the message)
  const said: number[] = []
  for (const m of slidesSaid(t, c.doc.slides.length)) if (m.at >= verb.index && said.length < 2) said.push(...m.n)
  if (said.length !== 2 && !(said.length <= 1 && /\b(?:two|2|both)\s+(?:photos|pictures|images|pics)\b/i.test(t))) return intent
  return whole(intent, make('picture', numbers(said), { exchange: true }, t), said, says, c) ?? intent
}
/** "pick the colours from the photo on slide 3": read from that photo's pixels, never two colours the model thinks it has */
function coloursOfPhoto<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  const says = /\b(?:colou?rs?|palette|shades?)\b[^.]{0,30}\bfrom\b[^.]{0,20}\b(?:photo|picture|image|pic)\b/i
  if (c.attached || !says.test(t)) return intent
  const ms = slidesSaid(t, c.doc.slides.length), named = [...new Set(ms.flatMap((m) => m.n))]
  const n = named.length === 1 ? named[0]! : !named.length && /\b(?:this|the)\s+(?:photo|picture|image|pic)\b/i.test(t) ? c.current : null
  const slide = n ? c.doc.slides[n - 1] : undefined
  if (!slide || !slide.elements.some((e) => e.type === 'image' && !e.decorative)) return intent
  return whole(intent, make('palette', [], { fromSlidePicture: slide.id }, t), [], says, c) ?? intent
}
/** "change the icon …" is that icon changed, never one more beside it */
function iconChange<I extends Plan>(intent: I, t: string): I {
  if (!/\b(?:change|replace|swap|update)\b[^.]{0,20}\bicons?\b/i.test(t) || /\badd\b/i.test(t)) return intent
  return { ...intent, tasks: intent.tasks.map((x) => (x.family === 'icons' && (x.values as { action?: string }).action === 'add' ? { ...x, values: { ...x.values, action: 'change' } } as Task : x)) }
}

/** something taken back in the same breath ("round the numbers? no wait, just hide the axis"): what is no longer asked for is not answered with "I can't do that" either */
export const TAKEN_BACK = /\b(?:no\s+wait|wait\s+no|no\s+no|actually\s+(?:no|just|only)|scratch\s+that|forget\s+(?:that|it)|never\s*mind|leave\s+(?:that|it),?\s+(?:just|only))\b/i
export function takenBack(said: string, t: string): boolean {
  const m = TAKEN_BACK.exec(t)
  if (!m) return false
  const telling = (s: string) => [...wordSet(s)].filter((w) => w.length > 2 && !LITTLE.has(w) && w !== 'slide'), now = new Set(telling(t.slice(m.index + m[0].length))), was = new Set(telling(t.slice(0, m.index))), mine = telling(said)
  return mine.length > 0 && mine.some((w) => was.has(w)) && !mine.some((w) => now.has(w))
}

/** "remove the numbers 01 02 03 04 from the steps": every number the design drew on them. The model named three of the four (2026-12-24) */
function stepNumbers<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  const at = intent.tasks.length === 1 && !c.selected && ['element', 'text'].includes(intent.tasks[0]!.family) ? aimedAt(intent.tasks[0]!, c) : null
  if (at?.length !== 1 || !/\b(?:remove|delete|drop|erase|hide|lose|hata\w*|take\s+(?:out|off|away))\b/i.test(t) || !/\bnumber(?:s|ing)\b/i.test(t) || !/\b(?:steps?|cards?|boxe?s|items?|points?|columns?|stages?)\b/i.test(t)) return intent
  const drawn = (c.doc.slides[at[0]! - 1]?.elements ?? []).filter((e) => /^0?\d{1,2}[.)]?$/.test(textOf(e).trim())).map((e) => textOf(e).trim())
  if (drawn.length < 2 || !drawn.every((x, i) => parseInt(x, 10) === i + 1)) return intent
  return put(intent, make('element', numbers(at), { elements: drawn.map((text) => ({ by: 'text', text })), ops: [{ op: /\bhide\b/i.test(t) ? 'hide' : 'delete' }] }, t))
}
/** "the chart should start from february", "only show feb to apr": which bars it shows, and never where its axis begins (it was refused as that, 2026-12-24) */
function chartSpan<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  const one = onlyData(intent) ? theOneSlide(intent, c) : null, content = one?.slide.content as { labels?: string[]; series?: { values: unknown[] }[] } | undefined
  if (!one || one.slide.manual || one.slide.layoutId !== 'chart' || !content?.labels || !content.series) return intent
  const labels = content.labels, place = (w: string | undefined) => { const x = w?.toLowerCase() ?? '', hit = labels.flatMap((l, i) => { const a = l.toLowerCase(); return x.length > 2 && (x === a || (a.length > 2 && x.startsWith(a)) || a.startsWith(x)) ? [i] : [] }); return hit.length === 1 ? hit[0]! : null }
  const W = '(?:the\\s+)?([\\p{L}\\p{N}]{3,20})', find = (re: string) => new RegExp(re, 'iu').exec(t)
  const span = find(`\\b(?:only|just|show|from|between)\\s+(?:show\\s+)?(?:from\\s+)?${W}\\s+(?:to|till|until|through|and|-|–)\\s+${W}`)
  const from = place(span?.[1]) ?? place(find(`\\b(?:start|begin)\\w*\\s+(?:from|at|with|in|on)\\s+${W}`)?.[1]), to = span && place(span[1]) !== null ? place(span[2]) : place(find(`\\b(?:end|stop|finish)\\w*\\s+(?:at|with|in|on|after)\\s+${W}`)?.[1])
  if ((from === null && to === null) || (span && place(span[1]) !== null && to === null)) return intent
  const gone = labels.flatMap((_, i) => (i < (from ?? 0) || i > (to ?? labels.length - 1) ? [i] : []))
  if (!gone.length || gone.length > labels.length - 2) return intent
  const exact = gone.flatMap((i) => [{ do: 'remove', path: `labels[${i}]` }, ...content.series!.map((_, k) => ({ do: 'remove', path: `series[${k}].values[${i}]` }))])
  return exact.length <= 24 ? put(intent, make('text', numbers([one.n]), { request: t.slice(0, 400), exact }, t)) : intent
}
const latin = (t: string) => !/[^\p{Script=Latin}\P{L}]/u.test(t)
/** "move the picture to the left side and the text to the right": the two trade sides. The words were ALIGNED right and the picture stayed (2026-12-24); the picture's move takes the words to its old side */
const PIC = '(?:picture|photo|image|pic)', TXT = '(?:text|words?|bullets?|points|list|content)'
const TRADE = new RegExp(`\\b${PIC}\\b[^.]{0,30}\\b(left|right)\\b[^.]{0,30}\\b${TXT}\\b[^.]{0,30}\\b(left|right)\\b`, 'i'), TRADE_BACK = new RegExp(`\\b${TXT}\\b[^.]{0,30}\\b(left|right)\\b[^.]{0,30}\\b${PIC}\\b[^.]{0,30}\\b(left|right)\\b`, 'i')
function pictureSide<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  const a = TRADE.exec(t), b = a ? null : TRADE_BACK.exec(t), to = (a?.[1] ?? b?.[2])?.toLowerCase(), other = (a?.[2] ?? b?.[1])?.toLowerCase()
  if (!to || !other || to === other || c.selected || !intent.tasks.length || !intent.tasks.every((x) => x.family === 'element' || x.family === 'layout') || /\b(?:align\w*|slides\s+\d)\b/i.test(t)) return intent
  const at = aimedAt(intent.tasks[0]!, c), pics = at?.length === 1 ? (c.doc.slides[at[0]! - 1]?.elements ?? []).filter((e) => e.type === 'image' && !e.decorative) : []
  return pics.length === 1 ? put(intent, make('element', numbers(at!), { elements: [{ by: 'type', type: 'image' }], ops: [{ op: 'move', to }] }, t)) : intent
}
/** "titles in dark blue, everything else stays black": what is to STAY is no change. It was planned as one more change, and 55 texts were repainted (2026-12-24) */
const STAYS = /\b(?:everything\s+else|anything\s+else|(?:the\s+)?rest|(?:all\s+)?(?:the\s+)?others?)\b[^.;]{0,30}\b(?:stays?|remains?|unchanged|untouched|alone|as\s+(?:it|they)\s+(?:is|are|was|were))\b|\b(?:keep|leave)\b[^.;]{0,20}\b(?:everything\s+else|(?:the\s+)?rest|others?)\b/i
function restStays<I extends Plan>(intent: I, t: string): I {
  // (one task taken apart by the objects step carries no words of its own: the part about ALL the text, beside one about some of it, is what was to stay)
  const wide = (x: Task) => x.family === 'element' && ((x.values as { elements?: { by: string }[] }).elements ?? []).some((r) => ['all_text', 'all_objects'].includes(r.by)), some = STAYS.test(t) && latin(t) ? intent.tasks.filter((x) => x.family === 'element' && !wide(x)) : []
  if (some.length && some.length < intent.tasks.length) { const kept = intent.tasks.filter((x) => !wide(x)); if (kept.length < intent.tasks.length) return { ...intent, tasks: kept } }
  const tasks = intent.tasks.filter((x) => !(x.phrase && STAYS.test(x.phrase) && !/\b(?:make|change|turn|set|move|add|remove|delete)\b/i.test(x.phrase)))
  return tasks.length && tasks.length < intent.tasks.length ? { ...intent, tasks } : intent
}
/** a colour said with its shade ("dark blue") is that shade, never the deck's nearest blue */
function shadeSaid<I extends Plan>(intent: I, t: string): I {
  const re = new RegExp(`\\b(?:light|pale|soft|pastel|dark|deep)\\s+(?:${Object.keys(COLOUR_NAMES).join('|')})\\b`, 'gi')
  return { ...intent, tasks: intent.tasks.map((x) => {
    const said = [...new Set((intent.tasks.length === 1 ? t : x.phrase ?? '').match(re) ?? [])], hex = said.length === 1 ? namedColour(said[0]!) : null
    if (!hex || x.family !== 'element') return x
    const colours = opsOf(x).flatMap((o) => (['color', 'fill'] as const).filter((k) => typeof o[k] === 'string' && ((o['op'] === 'text_style' && k === 'color') || (o['op'] === 'shape_style' && k === 'fill'))))
    return colours.length === 1 ? { ...x, values: { ...x.values, ops: opsOf(x).map((o) => (o['op'] === 'text_style' && colours[0] === 'color' && o['color'] ? { ...o, color: hex } : o['op'] === 'shape_style' && colours[0] === 'fill' && o['fill'] ? { ...o, fill: hex } : o)) } } as Task : x
  }) }
}
/**
 * "move the waitlist number to the end" with no word of a slide in it, and planned as a whole SLIDE moved (another one than the slide that says "waitlist"): when the words name an item and its kind on
 * the slide on screen, or on the only slide that has it, it is that item (2026-12-24).
 */
function itemNotSlide<I extends Plan>(intent: I, t: string, c: SaidContext): I {
  const x = intent.tasks[0]
  if (intent.tasks.length !== 1 || c.selected || !['move_slide', 'remove_slide', 'duplicate_slide'].includes(x!.family) || /\b(?:slides?|pages?|sections?)\b/i.test(t)) return intent
  const has = c.doc.slides.flatMap((s, i) => (itemNamed(t, s) ? [i + 1] : [])), n = c.current && has.includes(c.current) ? c.current : has.length === 1 ? has[0]! : null
  return n ? put(intent, make('text', numbers([n]), { request: t.slice(0, 400) }, t)) : intent
}
/** the words name one of the slide's items AND what kind of thing it is ("the waitlist number") */
function itemNamed(t: string, slide: Presentation['slides'][number]): boolean {
  const kind = !slide.manual && slide.content ? ITEMS[slide.layoutId] : undefined
  if (!kind || !new RegExp(`\\b(?:${kind.noun})s?\\b`, 'i').test(t)) return false
  const nouns = new RegExp(`^(?:${kind.noun})s?$`, 'i'), have = new Set([...wordSet(t)].filter((w) => w.length > 2 && !LITTLE.has(w) && !nouns.test(w)))
  const items = ((slide.content as Record<string, unknown>)[kind.path] ?? []) as (string | { name?: string; heading?: string; label?: string })[]
  return items.filter((i) => [...wordSet(typeof i === 'string' ? i : [i.name, i.heading, i.label].filter(Boolean).join(' '))].some((w) => have.has(w))).length === 1
}

/** the readers, in order: the slides a plan is held to, then what the request IS (a reader that knows it writes the whole task, its slides too), then its values, and last what is still missing */
const READERS: (<I extends Plan>(x: I, t: string, c: SaidContext) => I)[] = [
  restStays, itemNotSlide, slideNotThere, holdSlides, keepOnly, moveSaid, copiesSaid, newSlidesSaid, unlockSaid, bringBack,
  figuresSaid, rowsSaid, chartSpan, stepNumbers, pictureSide,
  notesOut, wordOut, pointEdit, pointTyped, figureWritten, sidesSwap, itemsSwap, itemsReverse, itemToWhen, itemBeforeItem, pointToGroup, chartRename, chartSeriesAs, intoATable, itemsSaid, photosSwap, coloursOfPhoto, colourToColour, wholePicture, footerIsEverySlide,
  pointsLess, pointsOfOneItem, factorSaid, styleOff, shadeSaid, lastColour, iconChange,
  headingIsTheTitle, wordsToTheirBox, typedKept, oneText, untouchedSlide,
]
export const heldToTheWords = <I extends Plan>(intent: I, t: string, c: SaidContext): I => READERS.reduce((x, read) => read(x, t, c), intent)

/** the figures and rows of a table or chart the words settle on their own ("all the prices by 10%"): read BEFORE the model is asked which operation it is, so it is never a question back (a real answer, 2026-12-24: "which column contains the prices?") */
export const figuresFromTheWords = <I extends Plan>(intent: I, t: string, c: SaidContext): I => [restStays, itemNotSlide, figuresSaid, rowsSaid, chartSpan, stepNumbers, pictureSide, figureWritten, sidesSwap, itemsSwap, itemsReverse, itemToWhen, itemBeforeItem, pointToGroup, chartRename, chartSeriesAs, intoATable, itemsSaid].reduce((x, read) => read(x, t, c), intent)
