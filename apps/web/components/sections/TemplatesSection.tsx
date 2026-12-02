import { CATEGORIES, DESIGNS_NEWEST_FIRST, templateContents, type CategoryId } from '@prompttoppt/theme'
import { TemplatesSectionClient, type TemplateCardData, type TemplateFilter } from './TemplatesSectionClient'

/** how many designs each tab shows: two rows of three on a wide screen, a carousel on a small one; the rest are one click away in the gallery */
const PER_TAB = 6
/** the tabs, in this order; each shows its category's NEWEST designs (DESIGNS_NEWEST_FIRST), so a template added to the catalogue appears here on its own, never picked by hand */
const TABS: { id: CategoryId; label: string }[] = [
  { id: 'strategy', label: 'Business' },
  { id: 'pitch', label: 'Pitch' },
  { id: 'education', label: 'Education' },
  { id: 'marketing', label: 'Marketing' },
]
const FILTERS: TemplateFilter[] = TABS.map((t) => ({ id: t.id, label: t.label, ids: DESIGNS_NEWEST_FIRST.filter((d) => d.category === t.id).slice(0, PER_TAB).map((d) => d.id) }))

/** Server side: reads the catalogue and hands the browser only the few cards this section shows (names, taglines, counts), not the template engine behind them. */
export function TemplatesSection() {
  const cards: Record<string, TemplateCardData> = {}
  for (const id of new Set(FILTERS.flatMap((f) => f.ids))) {
    const d = DESIGNS_NEWEST_FIRST.find((x) => x.id === id)!
    const cat = CATEGORIES.find((c) => c.id === d.category)!
    cards[id] = { id, name: d.name, tagline: d.tagline, category: cat.name, blurb: cat.blurb, slides: templateContents(d.id)!.length }
  }
  return <TemplatesSectionClient filters={FILTERS} cards={cards} />
}

export default TemplatesSection
