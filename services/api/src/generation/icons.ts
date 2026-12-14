import { itemAnchors } from '@prompttoppt/theme'
import { iconFields, pickIcon, type IconKind } from '@prompttoppt/icons'
import type { ContentIcon, Presentation, SlideContent } from '@prompttoppt/validation'

/**
 * A new deck "with icons" (docs/ICONS.md; owner 2026-12-14: "only if necessary, not on every slide, keep it minimal"): the analysis reads that the person wants icons (and which
 * kind); code then puts them only on the slides where an icon helps a reader: short, separate points (an agenda, steps, pillars, a roadmap, cards…), never long sentences, a
 * picture slide, a chart, a table, a quote or a cover, and on at most half of the deck's slides (the best-suited first). Picked from what each point says, no extra AI call. Never
 * added when the person did not ask. A point nothing fits gets a plain check mark, and a slide whose design has no room keeps its design (all or none) and is named in the notes.
 */
/** the slide types where icons help, best first: points that are separate items, each a few words */
const SUITED = ['agenda', 'process', 'pillars', 'timeline', 'roadmap', 'swot', 'metrics', 'funnel', 'matrix', 'comparison', 'pricing', 'title-body'] as const
const SHORT = 48
export function iconSlides(contents: SlideContent[]): Set<number> {
  const fits = contents.map((c, i) => {
    const points = itemAnchors(c)
    const rank = (SUITED as readonly string[]).indexOf(c.layout)
    if (rank < 0 || points.length < 2 || points.some((p) => p.length > SHORT)) return null
    if (c.layout === 'title-body' && points.length > 6) return null
    return { i, rank }
  }).filter((x): x is { i: number; rank: number } => !!x)
  const most = Math.max(1, Math.floor(contents.length / 2))
  return new Set(fits.sort((a, b) => a.rank - b.rank || a.i - b.i).slice(0, most).map((x) => x.i))
}

export function withPointIcons(contents: SlideContent[], kind: IconKind, base: string): SlideContent[] {
  const chosen = iconSlides(contents)
  return contents.map((c, i) => {
    if (!chosen.has(i)) return c
    const points = itemAnchors(c)
    const used = new Set<string>()
    const items: (ContentIcon | null)[] = points.map((p) => {
      const r = pickIcon(p, kind, { avoid: used }) ?? (kind !== 'line' ? pickIcon(p, 'line', { avoid: used }) : null) ?? pickIcon('check', kind)
      if (!r) return null
      used.add(r.id)
      return iconFields(r.kind, r.id, { base }) as ContentIcon
    })
    return items.some(Boolean) ? ({ ...c, icons: { items } } as SlideContent) : c
  })
}

const list = (ns: number[]) => (ns.length === 1 ? `slide ${ns[0]}` : `slides ${ns.slice(0, -1).join(', ')} and ${ns.at(-1)}`)

/** what the deck's notes say: where the icons are, and which slides had no room (judged on the drawn deck, never the plan) */
export function iconNotes(doc: Presentation, kind: IconKind): string[] {
  const shown: number[] = [], room: number[] = []
  doc.slides.forEach((s, i) => {
    const want = s.content?.icons?.items.filter(Boolean).length ?? 0
    if (!want) return
    if (s.elements.filter((e) => e.type === 'icon').length >= want) shown.push(i + 1)
    else room.push(i + 1)
  })
  const word = kind === '3d' ? '3D icons' : kind === 'sticker' ? 'stickers' : 'icons'
  return [
    ...(shown.length ? [`Put ${word} on the points of ${list(shown)}.`] : []),
    ...(room.length ? [`${list(room).replace(/^s/, 'S')} ${room.length === 1 ? 'has' : 'have'} no room for one on every point in this design, so ${room.length === 1 ? 'it has' : 'they have'} none (a list or cards layout has room).`] : []),
    ...(!shown.length && !room.length ? [`None of the slides has short separate points where ${word} would help, so the deck has none. Ask me to add them to a slide you choose.`] : []),
  ]
}
