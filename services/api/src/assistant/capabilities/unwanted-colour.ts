import { hexToHsl, hslToHex } from '@prompttoppt/theme'

/**
 * A colour the person REJECTS ("the green is not good", "no green", "get rid of the red", "change the green to blue"): after the change no deck colour may still be in that
 * colour family. The model often replaces only the main colour and keeps the accent (and the secondary colour made from it), and the answer said Done with green still on every
 * slide (R26, 2026-12-15). Read by code from the message; the colours are then corrected by code, and said.
 */
export type Family = 'red' | 'orange' | 'yellow' | 'green' | 'teal' | 'blue' | 'purple' | 'pink'

const WORD: Record<string, Family> = {
  red: 'red', maroon: 'red', crimson: 'red', orange: 'orange', yellow: 'yellow', gold: 'yellow', green: 'green', olive: 'green', lime: 'green', teal: 'teal', turquoise: 'teal', cyan: 'teal',
  blue: 'blue', navy: 'blue', purple: 'purple', violet: 'purple', lavender: 'purple', pink: 'pink', magenta: 'pink',
}
const NAMES = Object.keys(WORD).join('|')
const AFTER_WORD = new RegExp(`\\b(${NAMES})\\b(?:\\s+(?:colou?rs?|shades?|tones?|theme|one))?\\s+(?:is|are|looks?|seems?)?\\s*(?:not\\s+(?:good|nice|great|working|right)|bad|ugly|awful|terrible|too\\s+(?:much|bright|strong|loud))`, 'i')
const BEFORE_WORD = new RegExp(`\\b(?:no|remove|without|instead\\s+of|get\\s+rid\\s+of|hate|dislike|don'?t\\s+(?:like|want)|do\\s+not\\s+(?:like|want)|not\\s+a\\s+fan\\s+of|replace|change|swap|less)\\s+(?:the\\s+|all\\s+(?:the\\s+)?|any\\s+|this\\s+|that\\s+)?(${NAMES})\\b`, 'i')

/** the colour family the message rejects, if any ("change the green to blue" rejects green, not blue) */
export function unwantedFamily(message: string): Family | null {
  const m = AFTER_WORD.exec(message) ?? BEFORE_WORD.exec(message)
  return m ? WORD[m[1]!.toLowerCase()]! : null
}

/** the family a colour is in; greys, near-whites and near-blacks are in none */
export function familyOf(hex: string): Family | null {
  const [h, s, l] = hexToHsl(hex)
  if (s < 0.25 || l < 0.08 || l > 0.95) return null
  return h < 15 || h >= 345 ? 'red' : h < 40 ? 'orange' : h < 68 ? 'yellow' : h < 165 ? 'green' : h < 192 ? 'teal' : h < 258 ? 'blue' : h < 290 ? 'purple' : 'pink'
}

/** a colour away from the rejected family: the person's main colour turned around the colour wheel (an accent that goes with it), skipping the rejected family */
export function awayFrom(primary: string, family: Family): string {
  const [h, s, l] = hexToHsl(primary)
  for (const turn of [150, 210, 120, 240, 180, 90, 270]) {
    const c = hslToHex(h + turn, Math.max(s, 0.6), Math.min(0.55, Math.max(0.42, l)))
    // the secondary colour is made from the accent turned by 28°: it must stay out of the family too
    const sib = hslToHex(h + turn - 28, 0.7, 0.58), sib2 = hslToHex(h + turn + 28, 0.7, 0.62)
    if (familyOf(c) !== family && familyOf(sib) !== family && familyOf(sib2) !== family) return c.toUpperCase()
  }
  return family === 'blue' ? '#E4572E' : '#2563EB'
}

/** a colour family the person rejected in an earlier message and asked to be remembered ("no green"); the current message wins: naming that colour now asks for it */
export function rememberedUnwanted(notes: { text: string; kind: string }[], message: string): Family | null {
  for (const n of notes) {
    const f = n.kind === 'rule' || n.kind === 'style' ? unwantedFamily(n.text) ?? (/^\s*(no|never|avoid|without)\b/i.test(n.text) ? familyWord(n.text) : null) : null
    if (f && !mentionsFamily(message, f)) return f
  }
  return null
}
const familyWord = (t: string): Family | null => { const m = new RegExp(`\\b(${NAMES})\\b`, 'i').exec(t); return m ? WORD[m[1]!.toLowerCase()]! : null }
const mentionsFamily = (t: string, f: Family) => Object.entries(WORD).some(([w, fam]) => fam === f && new RegExp(`\\b${w}\\b`, 'i').test(t))
