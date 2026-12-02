import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronDown } from '@prompttoppt/ui/icons'
import { Portal } from '@/components/Portal'

/**
 * A ribbon button that opens a small panel under it (PowerPoint's "Effect Options ▾"). The panel is drawn in a portal, so the ribbon (which scrolls sideways on a narrow screen) never
 * cuts it off; it stays inside the window, closes on Escape or a click elsewhere, and gives the focus back to its button.
 */
export function RibbonPopover({ label, icon, testId, disabled, title, children, width = 320 }: { label: string; icon?: ReactNode; testId: string; disabled?: boolean; title?: string; children: ReactNode; width?: number }) {
  const [placed, setAt] = useState<{ left: number; top: number } | null>(null)
  // a button that becomes disabled (the animated object was deselected) shows no panel
  const at = disabled ? null : placed
  const btn = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const place = () => { const r = btn.current?.getBoundingClientRect(); if (r) setAt({ left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)), top: r.bottom + 6 }) }
  useEffect(() => {
    if (!at) return
    const away = (e: PointerEvent) => { if (!btn.current?.contains(e.target as Node) && !panel.current?.contains(e.target as Node)) setAt(null) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setAt(null); btn.current?.focus() } }
    const move = () => place()
    window.addEventListener('pointerdown', away); window.addEventListener('keydown', esc); window.addEventListener('resize', move)
    return () => { window.removeEventListener('pointerdown', away); window.removeEventListener('keydown', esc); window.removeEventListener('resize', move) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at])
  useLayoutEffect(() => { if (at) panel.current?.querySelector<HTMLElement>('select, input, button')?.focus() }, [at])
  return (
    <>
      <button ref={btn} type="button" data-testid={testId} title={title} aria-haspopup="dialog" aria-expanded={!!at} disabled={disabled}
        onClick={() => (at ? setAt(null) : place())}
        className={`h-7 px-2 rounded-md border text-xs inline-flex items-center gap-1 whitespace-nowrap disabled:opacity-40 [&>svg]:shrink-0 ${at ? 'bg-primary/10 border-primary/40' : 'bg-white border-border hover:bg-slate-50'}`}>
        {icon}{label}<ChevronDown aria-hidden size={12} />
      </button>
      {at && (
        <Portal>
          <div ref={panel} role="dialog" aria-label={label} data-testid={`${testId}-panel`} className="fixed z-50 bg-white border border-border rounded-xl shadow-xl p-3" style={{ left: at.left, top: at.top, width }}>
            {children}
          </div>
        </Portal>
      )}
    </>
  )
}
