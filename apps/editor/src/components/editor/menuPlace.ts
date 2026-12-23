/**
 * Where a menu of its REAL measured size goes so that all of it is on screen (phones and tablets included).
 * `anchor`: the button that opened it (viewport pixels). The menu prefers to open above the button (the dock sits low on the screen),
 * opens below when there is more room there, and when neither side holds it whole it takes the larger side and scrolls inside
 * (`maxHeight`). It is centred on the button and kept `MARGIN` from every edge. Pure, so it is tested without a browser.
 */
export const MARGIN = 8
const GAP = 10

type Box = { left: number; top: number; width: number; height: number }

export function placeMenu(anchor: Box, menu: { w: number; h: number }, view: { w: number; h: number }, prefer: 'above' | 'below' = 'above'): { left: number; top: number; maxHeight: number } {
  const w = Math.min(menu.w, view.w - 2 * MARGIN)
  const left = Math.max(MARGIN, Math.min(anchor.left + anchor.width / 2 - w / 2, view.w - w - MARGIN))
  const roomAbove = anchor.top - GAP - MARGIN
  const roomBelow = view.h - (anchor.top + anchor.height) - GAP - MARGIN
  const above = () => { const h = Math.min(menu.h, roomAbove); return { left, top: anchor.top - GAP - h, maxHeight: h } }
  const below = () => { const h = Math.min(menu.h, roomBelow); return { left, top: anchor.top + anchor.height + GAP, maxHeight: h } }
  if (prefer === 'above' && menu.h <= roomAbove) return above()
  if (prefer === 'below' && menu.h <= roomBelow) return below()
  if (menu.h <= roomAbove) return above()
  if (menu.h <= roomBelow) return below()
  // neither side holds it whole: the larger side, scrolling inside; with almost no room either side, over the button, on screen
  if (Math.max(roomAbove, roomBelow) >= 160) return roomAbove >= roomBelow ? above() : below()
  const h = Math.min(menu.h, view.h - 2 * MARGIN)
  return { left, top: Math.max(MARGIN, Math.min(anchor.top - h / 2, view.h - h - MARGIN)), maxHeight: h }
}
