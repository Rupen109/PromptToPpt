import { near, osa } from './distance.ts'
import { REAL_WORDS_NEAR_VOCABULARY } from './real-words.generated.ts'
import { VOCABULARY } from './vocabulary.ts'

/**
 * THE MESSAGE, MADE READABLE FOR THE ASSISTANT. People type with typos ("persuasve"), stray characters ("sl*ide 3", "sl1de"), missing or extra spaces ("sl ide", "slide3",
 * "make    it   bigger"), invisible characters pasted from other apps, and shouting punctuation. The assistant's rules are written for clean words, so every message is repaired ONCE, at the
 * door (pipeline.ts runAssistant), and the rules, the planner and the writers all see the repaired text.
 *
 * Two steps, each safe on its own:
 *  1. cleanMessage: invisible and control characters, odd spaces, runs of spaces and punctuation, markdown marks around words. Changes no word.
 *  2. repairWords: ONLY words of the assistant's own vocabulary (vocabulary.ts: slide, title, background, persuasive…) are repaired. A topic, a name, a product, a quoted text, a number, a colour,
 *     an address and any word that is a real English word is left exactly as typed (the real words that sit one typo away from a vocabulary word are listed in real-words.generated.ts).
 * Text in quotes is never touched. A message that is not in Latin letters (Hindi, Arabic, Chinese…) only gets step 1.
 */
const VOCAB = new Set<string>(VOCABULARY)
/** a vocabulary word with a normal English ending is a real word, not a typo: "i deleted the slide by mistake" was read as "delete the slide" (ninth list, 2026-12-24) */
const INFLECTED = new Set(VOCABULARY.flatMap((v) => (v.endsWith('e') ? [`${v}d`, `${v}s`, `${v.slice(0, -1)}ing`] : /[^aeiou]y$/.test(v) ? [`${v.slice(0, -1)}ied`, `${v.slice(0, -1)}ies`, `${v}ing`] : [`${v}ed`, `${v}s`, `${v}ing`])))
const latin = (t: string) => !/[^\p{Script=Latin}\P{L}]/u.test(t)

export function cleanMessage(raw: string): string {
  let t = raw.normalize(latin(raw) ? 'NFKC' : 'NFC')
  t = t.replace(/[\u200B-\u200D\u2060\uFEFF\u00AD\u202A-\u202E\u2066-\u2069]/g, '') // invisible marks (zero-width, soft hyphen, direction marks)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ') // control characters (a newline stays: it can separate a list)
    .replace(/\r\n?/g, '\n')
    .replace(/[^\S\n]+/g, ' ') // every kind of space, and tabs, become one space
    .replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n')
  // markdown marks around words ("**make** it bigger"): the words only
  t = t.replace(/(\*\*|__|~~|`)(?=\S)([^\n]*?\S)\1/g, '$2')
  t = t.replace(/(?<=\S) +([,.;!?])(?=\s|$)/g, '$1') // "slide 3 ." -> "slide 3."
    .replace(/([!?,;])\1+/g, '$1').replace(/\.{4,}/g, '...') // "!!!" -> "!", "......" -> "..."
  return t.trim()
}

const QUOTED = /("[^"\n]*"|\u201c[^\u201d\n]*\u201d|\u2018[^\u2019\n]*\u2019|(?<![\p{L}\p{N}])'[^'\n]*'(?![\p{L}\p{N}]))/u
/** words that are never the first or second half of a split word ("the me" is not "theme") */
const SMALL = new Set(['a', 'an', 'the', 'to', 'of', 'in', 'on', 'at', 'is', 'it', 'be', 'by', 'do', 'go', 'he', 'i', 'if', 'me', 'my', 'no', 'or', 'so', 'up', 'us', 'we', 'and', 'for', 'you', 'are', 'can', 'not', 'but', 'all', 'as', 'am', 'its', 'our', 'out', 'new', 'now', 'one', 'two', 'too', 'was', 'with', 'this', 'that', 'them', 'then', 'than', 'also', 'make', 'into', 'from'])
const LEET: Record<string, string[]> = { '0': ['o'], '1': ['l', 'i'], '3': ['e'], '4': ['a'], '5': ['s'], '7': ['t'], '8': ['b'], '@': ['a'], $: ['s'], '!': ['i', 'l'] }

const withCase = (original: string, fixed: string) => (original === original.toUpperCase() && original.length > 1 ? fixed.toUpperCase() : original[0] === original[0]!.toUpperCase() && original[0] !== original[0]!.toLowerCase() ? fixed[0]!.toUpperCase() + fixed.slice(1) : fixed)

/** the one vocabulary word a typo stands for, or null (two candidates, a real word, or no vocabulary word near it all mean "leave it") */
function closest(lower: string): string | null {
  if (VOCAB.has(lower) || INFLECTED.has(lower) || REAL_WORDS_NEAR_VOCABULARY.has(lower) || lower.length < 4) return null
  const hits = VOCABULARY.filter((v) => near(lower, v))
  if (hits.length <= 1) return hits[0] ?? null
  // "bakground" is one letter from "background" and two from "backgrounds": the nearest one, when it is the only nearest
  const best = Math.min(...hits.map((v) => osa(lower, v)))
  const nearest = hits.filter((v) => osa(lower, v) === best)
  return nearest.length === 1 ? nearest[0]! : null
}

function fixWord(w: string): string {
  if (/[a-z][A-Z]/.test(w)) return w // CamelCase: a product name
  let lower = w.toLowerCase()
  if (/(.)\1{2,}/.test(lower)) { // "sliiide", "makeee": no English word has three of one letter in a row
    const one = lower.replace(/(.)\1{2,}/g, '$1'), two = lower.replace(/(.)\1{2,}/g, '$1$1')
    if (VOCAB.has(one)) return withCase(w, one)
    if (VOCAB.has(two)) return withCase(w, two)
    lower = one
    if (!closest(lower) && !VOCAB.has(lower)) return w
  }
  const hit = closest(lower)
  return hit ? withCase(w, hit) : lower === w.toLowerCase() ? w : withCase(w, lower)
}

/** one whitespace-free chunk of the message: its leading and trailing punctuation stay, its core is repaired when it is a vocabulary word written wrongly */
function fixChunk(chunk: string): string {
  const m = /^([("[]*)(.*?)([)\]"',.;:!?]*)$/.exec(chunk)
  if (!m || !m[2]) return chunk
  const [, lead, core, tail] = m as unknown as [string, string, string, string]
  if (/^[A-Za-z]+$/.test(core)) return lead + fixWord(core) + tail
  // stray characters inside a word: "sl*ide", "re-write", "back_ground"
  if (/^[A-Za-z]+(?:[-_*~^|\\][A-Za-z]+)+$/.test(core)) {
    const joined = core.replace(/[-_*~^|\\]/g, '')
    const fixed = fixWord(joined)
    if (VOCAB.has(fixed.toLowerCase())) return lead + fixed + tail
    return chunk
  }
  // look-alike digits and symbols inside a word: "sl1de", "b@ckground"
  if (/^[A-Za-z0-9@$!]+$/.test(core) && /[0134578@$!]/.test(core) && (core.match(/[A-Za-z]/g) ?? []).length >= 3 && !/^\d/.test(core)) {
    // every reading of the look-alikes ("1" is an l or an i): the first that is a vocabulary word
    let tries: string[] = ['']
    for (const c of core) tries = tries.flatMap((x) => (LEET[c] ?? [c]).map((r) => x + r)).slice(0, 16)
    for (const mapped of tries) {
      const fixed = fixWord(mapped)
      if (VOCAB.has(fixed.toLowerCase())) return lead + withCase(core, fixed.toLowerCase()) + tail
    }
  }
  return chunk
}

function repairPlain(seg: string): string {
  // "slide3", "slide #3", "slide-3" -> "slide 3"; "3to5" -> "3 to 5"
  let t = seg.replace(/\b(slides?|pages?)(?:\s*[#_:-]\s*|(?=\d))(?=\d)/gi, '$1 ').replace(/\b(\d+)(to|through|and)(\d+)\b/gi, '$1 $2 $3')
  const parts = t.split(/(\s+)/)
  const out = parts.map((p) => (/^\s+$/.test(p) || !p ? p : fixChunk(p)))
  // a vocabulary word split by a space ("sli de", "back ground"): joined when neither half is a small word on its own
  for (let i = 0; i + 2 < out.length; i += 1) {
    const a = out[i]!, sp = out[i + 1]!, b = out[i + 2]!
    if (sp !== ' ' || !/^[A-Za-z]{2,}$/.test(a) || !/^[A-Za-z]{2,}[,.;:!?]*$/.test(b)) continue
    const bw = b.replace(/[,.;:!?]+$/, ''), tail = b.slice(bw.length)
    const joined = (a + bw).toLowerCase()
    if (joined.length < 5 || !VOCAB.has(joined) || SMALL.has(a.toLowerCase()) || SMALL.has(bw.toLowerCase()) || (VOCAB.has(a.toLowerCase()) && VOCAB.has(bw.toLowerCase()))) continue
    out.splice(i, 3, withCase(a, joined) + tail)
  }
  return out.join('')
}

/** step 2: see the file header. Text in quotes, numbers, addresses, colours and every word outside the vocabulary are returned as typed. */
export function repairWords(text: string): string {
  if (!latin(text)) return text
  return text.split(QUOTED).map((seg, i) => (i % 2 === 1 ? seg : repairPlain(seg))).join('')
}

export const repairMessage = (raw: string): string => repairWords(cleanMessage(raw))
