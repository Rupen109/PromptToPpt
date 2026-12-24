import type { Presentation, Slide } from '@prompttoppt/validation'

/** What draw_presentation answers (services/api/src/connector/tools/show.ts): a part of the deck, and where the next part starts. */
export interface DeckPart {
  id: string; title: string; url: string; revision: number; slideCount: number; nextSlide?: number
  aspectRatio: Presentation['aspectRatio']; theme: Presentation['theme']; watermark: boolean; slides: Slide[]
}
export type Deck = Omit<DeckPart, 'nextSlide'>
type Answer = { isError?: boolean | undefined; structuredContent?: unknown }
export type CallTool = (name: string, args: Record<string, unknown>) => Promise<Answer>

/** The presentation an answer is about; null for a refusal or an answer without one. */
export function deckOf(answer: Answer): string | null {
  const id = (answer.structuredContent as { id?: unknown } | undefined)?.id
  return !answer.isError && typeof id === 'string' ? id : null
}

/**
 * Reads a deck part by part and shows what is there after each one, so the first slides do not wait for a long deck's last. A deck saved by someone in between starts
 * again (at most twice), so the card never shows half of one version and half of another. `wanted` turns false when the card moved on to another answer.
 */
export async function readDeck(call: CallTool, id: string, show: (d: Deck) => void, wanted: () => boolean): Promise<void> {
  for (let tries = 0; ; tries++) {
    let deck = null as Deck | null, from: number | undefined = 1, changed = false
    while (from !== undefined) {
      const a = await call('draw_presentation', { presentationId: id, fromSlide: from })
      if (!wanted()) return
      if (a.isError || !a.structuredContent) throw new Error('refused')
      const { nextSlide, ...p } = a.structuredContent as DeckPart
      const before: Deck | null = deck
      if (before && before.revision !== p.revision && tries < 2) { changed = true; break }
      const now: Deck = before ? { ...before, slides: [...before.slides, ...p.slides] } : p
      deck = now
      show(now)
      from = nextSlide
    }
    if (!changed) return
  }
}

/** The width a slide gets: as wide as the card, and never so tall that the chat cuts it off. */
export function slideWidth(space: { width: number; height?: number | undefined }, slide: { width: number; height: number }): number {
  const tallest = space.height ?? 560
  return Math.max(120, Math.floor(Math.min(space.width, (tallest * slide.width) / slide.height)))
}
