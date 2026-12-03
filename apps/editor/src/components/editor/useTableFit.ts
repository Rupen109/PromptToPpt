import { useLayoutEffect, useRef, type RefObject } from 'react'
import type { Slide } from '@prompttoppt/validation'
import * as C from '@/editor/commands'
import { useDoc } from '@/editor/store'
import { notify } from '@/lib/notify'

/** what decides how tall a table is drawn */
const shapeOf = (t: Extract<Slide['elements'][number], { type: 'table' }>) => JSON.stringify([t.header, t.rows, t.fontSize, t.width, t.columnWidths, t.merges])

/**
 * A table's frame follows its rows, as in PowerPoint: after a change of this copy that made a table on the slide taller than its box (longer words, a row added,
 * a bigger text size, a narrower table), the box grows to the drawn table, in the same undo step (store.amend). The drawn table is measured, so the box is
 * exactly what the browser drew (its column widths follow the words, which no estimate matches). Opening a deck, a collaborator's version, undo and redo
 * never resize anything: only a table whose content just changed here. A box is never made smaller (the person may have made it roomy on purpose).
 */
export function useTableFit(slide: Slide, stage: RefObject<HTMLElement | null>, slideHeight: number) {
  const seen = useRef(new Map<string, string>())
  useLayoutEffect(() => {
    const st = useDoc.getState()
    const ownChange = !st.readOnly && st.past.at(-1)?.after === st.doc
    const grow: { id: string; height: number; past: boolean }[] = []
    for (const el of slide.elements) {
      if (el.type !== 'table') continue
      const key = `${slide.id}:${el.id}`
      const now = shapeOf(el)
      const before = seen.current.get(key)
      seen.current.set(key, now)
      if (!ownChange || before === undefined || before === now || el.locked || slide.locked) continue
      const drawn = stage.current?.querySelector<HTMLElement>(`[data-table="${CSS.escape(el.id)}"] table`)?.offsetHeight ?? 0 // (canvas units: the stage is scaled with a transform, which offsetHeight ignores)
      if (drawn > el.height + 1) grow.push({ id: el.id, height: Math.ceil(drawn), past: el.y + drawn > slideHeight })
    }
    if (!grow.length) return
    st.amend((d) => { for (const g of grow) C.updateElement(d, slide.id, g.id, { height: g.height }) })
    if (grow.some((g) => g.past)) notify('The table is now taller than the slide. Make the text smaller, or move some rows to another slide.', { key: 'table-past-slide' })
  }, [slide, stage, slideHeight])
}
