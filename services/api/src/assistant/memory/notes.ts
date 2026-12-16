/**
 * WHAT THE ASSISTANT REMEMBERS, decided by code (docs/ASSISTANT_MEMORY.md). The read step PROPOSES lasting notes from a message; this file decides what is kept, with no
 * database and no model, so every rule is tested on its own:
 *  - only the person's OWN words: a note's content words must be in their message (a source, a pasted page or the assistant's reply can never plant one);
 *  - "for all my decks" only when the message says so, and only when personal memory is on;
 *  - a duplicate is merged, a note that replaces another takes its place, "forget" removes; at most MAX_NOTES per deck and per person, oldest unused first out.
 */
export type NoteKind = 'about' | 'style' | 'rule'
export type NoteScope = 'deck' | 'all'
export interface MemoryNote { id: string; kind: NoteKind; text: string; scope: NoteScope; lastUsedAt?: number }
export interface Proposal { text: string; kind: NoteKind; scope: NoteScope; replaces?: string | undefined }

export const MAX_NOTES = 12
export const NOTE_CHARS = 160

const STOP = new Set(['the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'on', 'for', 'with', 'is', 'are', 'be', 'it', 'this', 'that', 'my', 'our', 'your', 'i', 'we', 'you', 'me', 'us',
  'please', 'always', 'never', 'all', 'every', 'decks', 'deck', 'presentation', 'presentations', 'slides', 'slide', 'keep', 'use', 'make', 'should', 'must', 'do', 'not', 'dont', "don't", 'no', 'from', 'now', 'on', 'any', 'them', 'their', 'its', 'will', 'want', 'like'])
const wordsOf = (t: string) => t.toLowerCase().normalize('NFKC').split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1 && !STOP.has(w))
const stem = (w: string) => { const b = w.length > 4 ? w.replace(/(es|s)$/u, '') : w; return b.length > 5 ? b.replace(/(ing|ed|ly)$/u, '') : b }

/** the note says what the person said: at least two thirds of its content words (and at least one) are in their message (a word's simple stem counts: "formal" ~ "formally") */
export function inOwnWords(note: string, message: string): boolean {
  const mine = new Set(wordsOf(message).map(stem))
  const want = wordsOf(note)
  if (!want.length) return false
  // a message in another script: the note (in English) cannot be matched word for word; the note must then be short and the message must say something lasting
  if (/[^\p{Script=Latin}\P{L}]/u.test(message)) return want.length <= 8 // (letters of another script; symbols such as ₹ or curly quotes do not count)
  const hit = want.filter((w) => mine.has(stem(w))).length
  return hit >= 1 && hit / want.length >= 2 / 3
}

/** the message says the note is for EVERYTHING the person makes, not only this deck */
export const SAYS_FOR_ALL = /\b(all|every|each)\s+(of\s+)?(my|our)?\s*(decks?|presentations?|slides?\s+decks?|ppts?)\b|\balways\b|\bfrom\s+now\s+on\b|\bin\s+general\b|\bby\s+default\b|\bevery\s*time\b/i

const norm = (t: string) => wordsOf(t).map(stem).sort().join(' ')

export interface Planned { keep: MemoryNote[]; saved: Proposal[]; removed: MemoryNote[] }

/**
 * The notes after one message. `current` = the notes in play (this deck's and the personal ones); `newId` names new notes. The proposals that pass the rules are `saved`;
 * `removed` lists notes forgotten or replaced (and the oldest pushed out by the cap), so the store deletes exactly those.
 */
export function planNotes(current: MemoryNote[], proposals: Proposal[], forget: string[], message: string, personalOn: boolean, newId: () => string, now = Date.now()): Planned {
  let keep = current.slice()
  const removed: MemoryNote[] = []
  const drop = (id: string) => { const n = keep.find((x) => x.id === id); if (n) { removed.push(n); keep = keep.filter((x) => x.id !== id) } }
  for (const id of forget) drop(id)
  const saved: Proposal[] = []
  for (const p0 of proposals) {
    const text = p0.text.replace(/\s+/g, ' ').trim().slice(0, NOTE_CHARS)
    if (!text || !inOwnWords(text, message)) continue
    const scope: NoteScope = p0.scope === 'all' && personalOn && SAYS_FOR_ALL.test(message) ? 'all' : 'deck'
    const p: Proposal = { ...p0, text, scope }
    if (p.replaces) drop(p.replaces)
    const same = keep.find((x) => norm(x.text) === norm(text))
    if (same) { // said again: it is still true, and now freshly used (and promoted to "all" when said for everything)
      same.lastUsedAt = now
      if (scope === 'all' && same.scope === 'deck') { removed.push({ ...same }); keep = keep.filter((x) => x !== same); keep.push({ ...same, id: newId(), scope: 'all' }); saved.push(p) }
      continue
    }
    keep.push({ id: newId(), kind: p.kind, text, scope, lastUsedAt: now })
    saved.push(p)
  }
  // the cap, per scope: the oldest unused go first
  for (const scope of ['deck', 'all'] as const) {
    const of = keep.filter((x) => x.scope === scope).sort((a, b) => (a.lastUsedAt ?? 0) - (b.lastUsedAt ?? 0))
    for (const n of of.slice(0, Math.max(0, of.length - MAX_NOTES))) drop(n.id)
  }
  return { keep, saved, removed }
}

/** what the answer says about memory: never silent */
export function memoryLines(planned: Planned, forgotten: MemoryNote[]): string[] {
  const out: string[] = []
  const deck = planned.saved.filter((p) => p.scope === 'deck').map((p) => p.text), all = planned.saved.filter((p) => p.scope === 'all').map((p) => p.text)
  if (deck.length) out.push(`I'll remember for this deck: ${deck.join('; ')}.`)
  if (all.length) out.push(`I'll remember for all your decks: ${all.join('; ')}.`)
  if (forgotten.length) out.push(`Forgotten: ${forgotten.map((n) => n.text).join('; ')}.`)
  return out
}

/**
 * The person's EXPLICIT memory phrasings, read by code (the read step is optional: on a slow key it is skipped, and "remember that …" must not be lost then):
 * "remember / keep in mind / note that X", "never use X", "always X (in all my decks)". Proposals only: planNotes still applies every rule.
 */
const EXPLICIT = [
  { re: /\b(?:please\s+)?(?:remember|keep in mind|bear in mind|note)\s+(?:that\s+)?([^.;!?\n]{3,150})/i, kind: 'about' as const },
  { re: /\b((?:never|don'?t ever|do not ever)\s+(?:use|add|put|change|touch)\s+[^.;!?\n]{2,120})/i, kind: 'rule' as const },
  { re: /\b(always\s+(?:use|write|keep|make|add|put)\s+[^.;!?\n]{2,120})/i, kind: 'style' as const },
  // (MEM01, 2026-12-16) who the deck is for, and how it should read, said as a fact about the deck: "this deck is for first-year students, so keep the language simple"
  { re: /\b((?:this|the|my|our)\s+(?:deck|presentation|talk)\s+is\s+for\s+[^,.;!?\n]{3,100}|(?:my|our|the)\s+audience\s+(?:is|are)\s+[^,.;!?\n]{3,100})/i, kind: 'about' as const },
  { re: /\b(keep\s+(?:the\s+)?(?:language|tone|wording|words|text|sentences|writing)\s+[^,.;!?\n]{2,80})/i, kind: 'style' as const },
]
export function explicitNotes(message: string): Proposal[] {
  const out: Proposal[] = []
  for (const { re, kind } of EXPLICIT) {
    const m = re.exec(message)
    if (!m) continue
    const text = m[1]!.replace(/\s+in\s+(all|every)\s+(of\s+)?(my|our)\s+(decks?|presentations?)\s*$/i, '').trim()
    if (text && !out.some((p) => p.text === text)) out.push({ text, kind, scope: SAYS_FOR_ALL.test(message) ? 'all' : 'deck' })
  }
  return out
}

/** a message that ONLY tells the assistant something to remember ("remember that our company is called Zentora"): nothing on the slides changes, it is acknowledged */
export function onlyToRemember(message: string): boolean {
  const remember = /^\s*(please\s+)?(remember|keep in mind|bear in mind|note|fyi|for your information)\b/i.test(message)
    && !/\b(and|then|also)\s+(please\s+)?(rewrite|add|make|change|update|delete|remove|move|put|use|apply|create|turn|translate|shorten)\b/i.test(message)
  // a message that only DESCRIBES the deck ("this deck is for first-year students, so keep the language simple"): a note to keep, not every slide rewritten (MEM01, 2026-12-16)
  const describes = /^\s*(this|the|my|our)\s+(deck|presentation|talk|audience)\s+(is|are)\b/i.test(message)
    && !/\b(rewrite|redo|make|change|update|add|delete|remove|move|apply|create|turn|translate|shorten|simplify|fix|now)\b/i.test(message)
  return remember || describes
}

/**
 * The notes of one message: the read step's proposals and what code reads from the person's own words ("this deck is for…", "never use…", "keep the language…"), always
 * both. A proposal that is only a piece of a note code found ("the language simple" inside "keep the language simple") is the same note, kept once, in the person's words.
 */
export function withExplicit(proposals: Proposal[], message: string): Proposal[] {
  const found = explicitNotes(message)
  const wordsIn = (t: string) => new Set(wordsOf(t).map(stem))
  // (covered by what code found, one note or several together: "this deck is for first-year students, so keep the language simple" said whole is the two notes already kept)
  const all = new Set(found.flatMap((f) => [...wordsIn(f.text)]))
  const covered = (p: Proposal) => { const w = [...wordsIn(p.text)]; return w.length > 0 && w.filter((x) => !all.has(x)).length <= 1 && found.length > 0 }
  return [...found, ...proposals.filter((p) => !covered(p))]
}

/**
 * "forget that" / "forget what I told you" / "forget everything", read by code when the read step is skipped: "that" / "it" = the note used last on this deck; "everything",
 * "all" or "what I told you" = every note of this deck (personal notes are forgotten only in the Memory panel or when the person names them).
 */
export function explicitForget(message: string, notes: MemoryNote[]): string[] {
  if (!/\bforget\b/i.test(message)) return []
  const deck = notes.filter((n) => n.scope === 'deck')
  if (/\bforget\s+(everything|all|what\s+(i|we)\s+(told|said|asked))/i.test(message)) return deck.map((n) => n.id)
  if (/\bforget\s+(that|it|this|the last)\b/i.test(message)) { const last = [...deck].sort((a, b) => (b.lastUsedAt ?? 0) - (a.lastUsedAt ?? 0))[0]; return last ? [last.id] : [] }
  return []
}
