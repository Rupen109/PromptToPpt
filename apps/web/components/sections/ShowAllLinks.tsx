'use client'

import { useState } from 'react'
import { ChevronDown } from '@prompttoppt/ui/icons'

/** the phone and tablet "Show all N" under a LinkRow: it marks the list (data-all) so its folded links show; nothing else comes to the browser */
export function ShowAllLinks({ list, count }: { list: string; count: number }) {
  const [open, setOpen] = useState(false)
  if (open) return null
  return (
    <button type="button" aria-controls={list} aria-expanded={false} onClick={() => { document.getElementById(list)?.setAttribute('data-all', ''); setOpen(true) }} className="lg:hidden mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-primary">
      Show all {count}<ChevronDown aria-hidden size={16} />
    </button>
  )
}
