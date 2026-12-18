import { MORPH_MAX_SLIDES, SUGGESTED_SLIDES_MAX } from '@prompttoppt/validation'

/** The longest deck this person may ask for here: the plan's slides per deck (from /me/entitlements via the analysis answer), and a Morph deck never more than MORPH_MAX_SLIDES (the server applies the same). */
export const lengthCap = (maxSlides: number, morph: boolean) => (morph ? Math.min(maxSlides, MORPH_MAX_SLIDES) : maxSlides)

/**
 * The ready-made lengths on the create page. A slide count the person wrote in the request is an instruction, not a suggestion: offer exactly that (within the cap).
 * Otherwise Short / Standard / Detailed around the suggested length.
 */
export function presetLengths(o: { asked?: number | undefined; suggested: number; cap: number }): readonly (readonly [string, number])[] {
  if (o.asked) return [['As you asked', Math.min(o.cap, o.asked)]] as const
  const std = o.suggested
  return [['Short', Math.max(4, Math.min(6, std - 2))], ['Standard', std], ['Detailed', Math.min(o.cap, std + 5)]] as const
}

/**
 * Whether the create page also offers a "custom" length, and up to how many slides: only on a plan whose decks may be longer than the ready-made lengths and the suggested
 * directions ever go (SUGGESTED_SLIDES_MAX). Plans with shorter decks keep exactly the choices they had. Null = no custom length.
 */
export const customLengthMax = (maxSlides: number, morph: boolean): number | null => (maxSlides > SUGGESTED_SLIDES_MAX ? lengthCap(maxSlides, morph) : null)

/** A custom length as typed: a whole number from 3 to `max`, else null (nothing is started with it). */
export function parseCustomLength(text: string, max: number): number | null {
  if (!/^\s*\d+\s*$/.test(text)) return null
  const n = Number(text)
  return n >= 3 && n <= max ? n : null
}
