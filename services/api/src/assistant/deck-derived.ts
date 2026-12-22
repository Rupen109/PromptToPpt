import type { SlideContent } from '@prompttoppt/validation'
import type { SlideRow } from './state.ts'

/**
 * Parts of a new slide that are FACTS ABOUT THE DECK, not writing: an agenda lists the deck's own slides, so CODE fills it from the slide titles (the model only decides that an agenda is wanted).
 * A model asked to write an agenda re-words the sections and adds claims of its own (E16, 2026-12-21: "How our platform simplifies daily financial tasks" was not a slide of the deck).
 * Pure and tested: the same deck always gives the same agenda.
 */
const FRAME = new Set(['title', 'thank-you', 'agenda', 'blank', 'quiz'])
export const MAX_AGENDA = 8
export const MIN_AGENDA = 3

/** the titles the agenda lists: the deck's section dividers when it has three or more, else every content slide (frame slides never) */
export function agendaTitles(rows: readonly Pick<SlideRow, 'layout' | 'title'>[]): { titles: string[]; total: number } {
  const named = rows.filter((r) => r.title.trim())
  const sections = named.filter((r) => r.layout === 'section-divider')
  const pool = sections.length >= MIN_AGENDA ? sections : named.filter((r) => !FRAME.has(r.layout) && r.layout !== 'section-divider')
  const titles = pool.map((r) => r.title.trim().replace(/\s+/g, ' ').slice(0, 60)).filter((t, i, all) => all.indexOf(t) === i)
  return { titles: titles.slice(0, MAX_AGENDA), total: titles.length }
}

/** an agenda slide made by the writer, with its items replaced by the deck's own slide titles; every other slide, and an agenda of items the person listed, are left as they are */
export function agendaFromDeck(content: SlideContent, rows: readonly Pick<SlideRow, 'layout' | 'title'>[], personListed: boolean): { content: SlideContent; note?: string } {
  if (content.layout !== 'agenda' || personListed) return { content }
  const { titles, total } = agendaTitles(rows)
  if (titles.length < MIN_AGENDA) return { content }
  // (the writer's item icons belonged to its own items: dropped, the items are the deck's titles now)
  const { icons: _icons, ...rest } = content
  return { content: { ...rest, items: titles.map((label) => ({ label })) } as SlideContent, ...(total > titles.length ? { note: `The agenda lists the first ${titles.length} of the ${total} slide titles in your deck.` } : {}) }
}
