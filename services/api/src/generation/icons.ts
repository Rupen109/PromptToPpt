import { itemAnchors } from '@prompttoppt/theme'
import { iconFields, pickIcon, type IconKind } from '@prompttoppt/icons'
import type { ContentIcon, Presentation, SlideContent } from '@prompttoppt/validation'

/**
 * A new deck "with icons" (docs/ICONS.md): the analysis reads that the person wants icons (and which kind); code then picks one for each point of every slide that has points,
 * from what the point says. No extra AI call. A point nothing fits gets a plain check mark (said), and a slide whose design has no room for an icon on every point keeps its design
 * (the layout engine places them all or none) and is named in the deck's notes.
 */
export function withPointIcons(contents: SlideContent[], kind: IconKind, base: string): SlideContent[] {
  return contents.map((c) => {
    const points = itemAnchors(c)
    if (points.length < 2) return c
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
    ...(!shown.length && !room.length ? [`None of the slides has a list of points to put ${word} on.`] : []),
  ]
}
