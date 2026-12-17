/**
 * Cutting text to fit a title or a description, with no imports: lib/seo.ts re-exports these, and lib/text-fit.test.mjs runs them under plain Node (`pnpm --filter @prompttoppt/web test`).
 */

/** Text cut at a word boundary to at most `max` characters, so search results show a whole sentence instead of a cut-off one. */
export function fit(text: string, max: number): string {
  const t = text.replace(/\s+/g, ' ').trim()
  if (t.length <= max) return t
  const cut = t.slice(0, max - 1)
  const at = cut.lastIndexOf(' ')
  return `${(at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,;:.\-–—]+$/, '')}…`
}

/** words a cut title must not end on (a headline cut after "featuring" reads as a mistake) */
const DANGLING = /\s(?:a|an|the|of|and|or|but|with|for|to|in|on|at|by|as|from|into|that|its|their|is|are|featuring|including|over|after|amid)$/i
/**
 * A title cut at a word boundary to at most `max` characters, never with "…": a search result adds its own, and a "…" typed into a title tag is part of the title.
 * It does not end on a joining word or inside a bracket ("Nothing introduces Ear (note) wireless earbuds featuring…" becomes "Nothing introduces Ear (note) wireless earbuds").
 * Use firstFit with real alternatives first; this is for text we do not write ourselves (a news headline).
 */
export function titleFit(text: string, max: number): string {
  const t = text.replace(/\s+/g, ' ').trim()
  if (t.length <= max) return t
  const sliced = t.slice(0, max + 1)
  let cut = (t[max] === ' ' ? t.slice(0, max) : sliced.slice(0, sliced.lastIndexOf(' ') > max * 0.5 ? sliced.lastIndexOf(' ') : max)).replace(/[\s,;:.\-–—(]+$/, '')
  for (let i = 0; i < 4 && DANGLING.test(cut); i++) cut = cut.replace(DANGLING, '').replace(/[\s,;:.\-–—(]+$/, '')
  if ((cut.match(/\(/g) ?? []).length > (cut.match(/\)/g) ?? []).length) cut = cut.slice(0, cut.lastIndexOf('(')).replace(/[\s,;:.\-–—]+$/, '')
  return cut
}

/**
 * The sentences of a text. A sentence ends at ".", "!" or "?" followed by a space or the end of the text, so a full stop INSIDE a word or a number never ends one:
 * "2.1 billion", "slidesdone.app", "Presentations.ai". (The old splitter, /[^.!?]+[.!?]+(?=\s|$)/, skipped a first sentence that held "2.1" and started the
 * description after the decimal point: "1 billion dollars." — SEO keyword audit 2026-12-17, G9.)
 */
export function sentences(text: string): string[] {
  return (text.replace(/\s+/g, ' ').trim().match(/(?:[^.!?]|[.!?](?! |$))+[.!?]+(?= |$)/g) ?? []).map((s) => s.trim())
}

/**
 * A description of whole sentences that fits in `max` characters: as many of the text's sentences as fit, never a cut-off one. Only when even the first sentence is
 * too long is it cut at a word (with "…", as `fit` does).
 */
export function sentencesFit(text: string, max: number): string {
  const t = text.replace(/\s+/g, ' ').trim()
  if (t.length <= max) return t
  let out = ''
  for (const s of sentences(t)) {
    const next = out ? `${out} ${s}` : s
    if (next.length > max) break
    out = next
  }
  return out || fit(t, max)
}

/** "Team and HR": lower case for running text, but acronyms (two or more capitals) stay as they are */
export const sentenceCase = (s: string): string => s.split(' ').map((w) => (/^[A-Z]{2,}$/.test(w) ? w : w.toLowerCase())).join(' ')

/** The first wording that fits in `max` characters (a title is rewritten shorter, never cut off with "…"); the last one is cut only if none fits. */
export function firstFit(options: readonly string[], max: number): string {
  return options.find((o) => o.length <= max) ?? fit(options[options.length - 1]!, max)
}
