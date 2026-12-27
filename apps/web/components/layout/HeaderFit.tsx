'use client'

import { useEffect, useRef } from 'react'

/**
 * The header's row, which always fits its own words. A translated menu can be much wider than the English one ("Créer une présentation gratuitement"), so no fixed screen width is
 * right for every language: the row is measured, and only when its words do not fit it steps down.
 *   data-fit="menu"   the links go behind the menu button (as on a tablet)
 *   data-fit="small"  the sign-in buttons go there too (as on a phone; MobileNav has both)
 * English fits at every width as it is, so nothing changes for it and nothing moves while the page loads.
 */
export function HeaderFit({ className, children }: { className: string; children: React.ReactNode }) {
  const row = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = row.current
    if (!el) return
    const tooWide = () => el.scrollWidth > el.clientWidth + 1
    const fit = () => {
      // measured from the full row each time, before anything is painted
      delete el.dataset.fit
      for (const step of ['menu', 'small']) { if (!tooWide()) return; el.dataset.fit = step }
    }
    fit()
    const size = new ResizeObserver(fit)
    size.observe(el)
    for (const part of el.children) size.observe(part)
    // a new language changes words that are hidden at that moment, which no size change tells
    const lang = new MutationObserver(fit)
    lang.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] })
    void document.fonts?.ready.then(fit)
    return () => { size.disconnect(); lang.disconnect() }
  }, [])
  return <div ref={row} className={`group/fit ${className}`}>{children}</div>
}
