import { useState } from 'react'
import { MonitorSmartphone, X } from '@prompttoppt/ui/icons'

const KEY = 'sd-phone-edit-note'
const seen = () => { try { return localStorage.getItem(KEY) === '1' } catch { return false } }

/**
 * On a phone (below `sm`) the editor works, but moving and resizing objects by finger on a small slide is fiddly. This says so once, kindly,
 * and points to what works well there (reading, presenting, Edit with AI). Closing it is remembered on this device. Wider screens never see it.
 */
export function PhoneEditNote() {
  const [hidden, setHidden] = useState(seen)
  if (hidden) return null
  const close = () => { try { localStorage.setItem(KEY, '1') } catch { /* storage blocked: hidden for this visit */ } setHidden(true) }
  return (
    <div role="note" data-testid="phone-edit-note" className="sm:hidden flex items-start gap-2.5 border-b border-amber-200 bg-amber-50 px-3 py-2 text-[13px] leading-5 text-amber-950">
      <MonitorSmartphone aria-hidden size={18} className="mt-0.5 shrink-0" />
      <p className="flex-1">Detailed editing works best on a tablet or computer. On your phone you can look through the slides, present them and use Edit with AI.</p>
      <button type="button" onClick={close} aria-label="Dismiss this note" className="-mr-1 -my-1 grid h-11 w-11 shrink-0 place-items-center rounded-lg hover:bg-amber-100"><X aria-hidden size={18} /></button>
    </div>
  )
}
