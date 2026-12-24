import { CATEGORIES, DESIGNS_NEWEST_FIRST, pickDesign, type CategoryId, type TemplateDesign } from '@prompttoppt/theme'
import { stems } from '../pictures/helpers.ts'

export interface DesignWish { about: string; category: CategoryId; mode?: 'light' | 'dark' | undefined; premiumAllowed: boolean }

/** The kinds of deck, with what each is for: whoever knows the request (a person, or the app writing for them) names the kind; words alone guess it badly ("benefits of solar energy" is not about staff benefits). */
export const DECK_KINDS = CATEGORIES.map((c) => c.id)
export const DECK_KINDS_EXPLAINED = CATEGORIES.map((c) => `${c.id}: ${c.name} (${c.covers})`).join('; ')

/** each design's own words, and how many designs use a word: "clean" is in many taglines and says little, "solar" is in one and says a lot */
const OWN = new Map(DESIGNS_NEWEST_FIRST.map((d) => [d.id, new Set(stems(`${d.name} ${d.tagline}`))]))
const USED_BY = new Map<string, number>()
for (const words of OWN.values()) for (const w of words) USED_BY.set(w, (USED_BY.get(w) ?? 0) + 1)
const weight = (w: string) => Math.log(OWN.size / (USED_BY.get(w) ?? OWN.size))

/**
 * The template designs of one kind of deck this person may use, the ones that share the most telling words with the subject first. The rest follow a stable order that
 * differs from subject to subject, so decks nobody chose a design for do not all look the same. No model is asked.
 */
export function designsFor({ about, category, mode, premiumAllowed }: DesignWish): TemplateDesign[] {
  const want = stems(about)
  const fitting = DESIGNS_NEWEST_FIRST.filter((d) => d.category === category && (premiumAllowed || !d.premium) && (!mode || d.look.mode === mode))
  const start = Math.max(0, fitting.indexOf(pickDesign(category, premiumAllowed, about)))
  return [...fitting.slice(start), ...fitting.slice(0, start)]
    .map((d) => ({ d, score: want.reduce((n, w) => n + (OWN.get(d.id)!.has(w) ? weight(w) : 0), 0) }))
    .sort((a, b) => b.score - a.score) // (stable)
    .map((x) => x.d)
}
