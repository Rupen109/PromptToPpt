import { bestSpot } from '@prompttoppt/theme'
import { iconPictureUrl, type Look3d } from '@prompttoppt/icons/urls'
import { CANVAS, type IconPart, type SlideElement } from '@prompttoppt/validation'
import { WEB_URL } from '@/lib/env'
import { addElement, makeElement, newId, type D, type IdGen } from './commands'

/**
 * Icons and stickers in the editor (docs/ICONS.md): Insert → Icons & stickers, and the controls of a selected icon. Pure mutators like commands.ts (the store makes undo / redo).
 * They take the icon's fields ready-made (the picker, which loads the catalogues on demand, makes them), so this file never pulls the catalogues into the editor's first download.
 */
export interface IconPick { kind: 'line' | '3d' | 'sticker'; name: string; draw?: IconPart[] | undefined; look?: Look3d | undefined; src?: string | undefined; alt: string }
type Icon = Extract<SlideElement, { type: 'icon' }>

const findSlide = (d: D, slideId: string) => d.slides.find((s) => s.id === slideId)
/** the unlocked icon, its slide marked hand-edited (as every object edit does: commands.ts touch) */
const iconOf = (d: D, slideId: string, id: string): Icon | null => { const s = findSlide(d, slideId); const e = s?.elements.find((x) => x.id === id); if (e?.type !== 'icon' || e.locked) return null; s!.manual = true; return e }

/** the size a new icon gets: a line icon about the height of a heading, a picture a little larger (it has its own margin) */
export const iconSize = (d: D, kind: IconPick['kind']) => Math.round(CANVAS[d.aspectRatio].width * (kind === 'line' ? 0.07 : 0.09))

/** a new icon in the free spot nearest the middle; a line icon in the deck's main colour (it follows the theme and the brand) */
export function addIcon(d: D, slideId: string, pick: IconPick, gen: IdGen = newId): string | null {
  const s = findSlide(d, slideId)
  if (!s || s.locked) return null
  const id = gen()
  const size = iconSize(d, pick.kind)
  addElement(d, slideId, makeElement({ id, rotation: 0, locked: false, zIndex: 0, opacity: 1, type: 'icon', ...bestSpot(d, s, size, size), color: 'primary', ...fields(pick) }))
  return id
}

const fields = (p: IconPick) => ({ kind: p.kind, name: p.name, alt: p.alt, ...(p.kind === 'line' ? { draw: p.draw } : { src: p.src, ...(p.kind === '3d' ? { look: p.look ?? 'color' } : {}) }) })

/** another icon in the same place: its box, turn, animation and (a line icon's) colour and weight stay; what it shows changes */
export function replaceIcon(d: D, slideId: string, id: string, pick: IconPick): boolean {
  const e = iconOf(d, slideId, id)
  if (!e) return false
  for (const k of ['draw', 'src', 'look'] as const) delete e[k]
  Object.assign(e, fields(pick))
  return true
}

/** a line icon's colour (a deck colour name or #RRGGBB) and line weight; pictures ignore both */
export function setIconLine(d: D, slideId: string, ids: readonly string[], set: { color?: string; strokeWidth?: number }): number {
  let n = 0
  for (const id of ids) {
    const e = iconOf(d, slideId, id)
    if (!e || e.kind !== 'line') continue
    if (set.color) e.color = set.color
    if (set.strokeWidth) e.strokeWidth = Math.min(4, Math.max(0.5, set.strokeWidth))
    n++
  }
  return n
}

/** a 3D icon's look (colour, clay, gradient, glass): the same subject, another picture */
export function setIconLook(d: D, slideId: string, ids: readonly string[], look: Look3d, base = WEB_URL): number {
  let n = 0
  for (const id of ids) {
    const e = iconOf(d, slideId, id)
    if (!e || e.kind !== '3d') continue
    e.look = look
    e.src = iconPictureUrl('3d', e.name, look, base)
    n++
  }
  return n
}
