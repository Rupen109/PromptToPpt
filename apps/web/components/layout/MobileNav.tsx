'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, Menu, X } from '@prompttoppt/ui/icons'
import { Logo } from '@prompttoppt/ui/logo'
import { MobileAuth } from './AuthActions'
import { LanguageSelect } from './LanguageSelect'
import { ALL_TOOLS_LINK, FEATURE_GROUPS, RESOURCE_LINKS } from './nav-data'

export interface MobileCollection { href: string; label: string }

const ROW = 'flex min-h-12 items-center rounded-xl px-3 font-heading font-bold text-base text-foreground hover:bg-[#f1f5f9] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary'
const SUB = 'flex min-h-11 items-center rounded-lg px-3 py-1.5 font-heading font-bold text-sm text-[#334155] hover:bg-[#f1f5f9] hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary'
const FOCUSABLE = 'a[href],button:not([disabled]),select,input,textarea,[tabindex]:not([tabindex="-1"])'

const noop = () => () => {}
/** true once the page runs in the browser (the menu is drawn into <body>, which the server does not have) */
const useMounted = () => useSyncExternalStore(noop, () => true, () => false)

/** locks the page behind the open menu (no scrolling under it), keeping the scrollbar's room so nothing jumps sideways */
function useScrollLock(on: boolean) {
  useEffect(() => {
    if (!on) return
    const html = document.documentElement
    const gap = window.innerWidth - html.clientWidth
    const prev = { overflow: html.style.overflow, pad: html.style.paddingRight }
    html.style.overflow = 'hidden'
    if (gap > 0) html.style.paddingRight = `${gap}px`
    return () => { html.style.overflow = prev.overflow; html.style.paddingRight = prev.pad }
  }, [on])
}

/** A link row that also opens a list under it (Features, Templates): the label still goes to its page; the chevron shows what is inside. */
function Expandable({ label, href, open, onToggle, onNavigate, children }: { label: string; href: string; open: boolean; onToggle: () => void; onNavigate: () => void; children: React.ReactNode }) {
  const id = useId()
  return (
    <li className="list-none">
      <div className="flex items-center gap-1">
        <Link href={href} onClick={onNavigate} className={`${ROW} flex-1`}>{label}</Link>
        <button type="button" aria-expanded={open} aria-controls={id} aria-label={`${open ? 'Hide' : 'Show'} ${label.toLowerCase()} list`} onClick={onToggle} className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-foreground hover:bg-[#f1f5f9] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <ChevronDown aria-hidden size={20} className={`transition-transform duration-200 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>
      <div id={id} hidden={!open} className="mb-2 ms-3 border-s-2 border-[#e2e8f0] ps-2">{children}</div>
    </li>
  )
}

/**
 * Below `xl`, and wherever the header's words do not fit (HeaderFit), its links live behind this button: a sheet that slides in from the right (leaving a strip of the page to tap to close it) with every header item —
 * the Features and Templates lists, the other links, the language picker and sign-in or the account actions.
 * It locks the page behind it, keeps Tab inside, and closes on Escape, on the backdrop, on the close button and on any link (and on any page change).
 */
export function MobileNav({ collections }: { collections: MobileCollection[] }) {
  const pathname = usePathname()
  // open for one page only: going anywhere else (a link, the back button) closes it without an effect
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn !== null && openOn === pathname
  const [section, setSection] = useState<'features' | 'templates' | null>(null)
  const mounted = useMounted()
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const close = (refocus = true) => { setOpenOn(null); if (refocus) trigger.current?.focus({ preventScroll: true }) }
  const navigate = () => close(false)
  useScrollLock(open)

  useEffect(() => {
    if (!open) return
    // focus moves into the menu (it turns visible at once on opening; only closing waits for the slide-out before hiding)
    const t = window.setTimeout(() => closeBtn.current?.focus({ preventScroll: true }), 30)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); setOpenOn(null); trigger.current?.focus({ preventScroll: true }); return }
      if (e.key !== 'Tab' || !panel.current) return
      const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null || el === document.activeElement)
      if (!items.length) return
      const first = items[0]!, last = items[items.length - 1]!
      if (e.shiftKey && (document.activeElement === first || !panel.current.contains(document.activeElement))) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && (document.activeElement === last || !panel.current.contains(document.activeElement))) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    // turned to a width with the full header (a tablet rotated): the menu is not needed any more, and must not keep the page locked
    const wide = window.matchMedia('(min-width: 1280px)')
    const onWide = () => { if (wide.matches) setOpenOn(null) }
    wide.addEventListener('change', onWide)
    return () => { window.clearTimeout(t); document.removeEventListener('keydown', onKey); wide.removeEventListener('change', onWide) }
  }, [open])

  const toggle = (s: 'features' | 'templates') => setSection((v) => (v === s ? null : s))

  const sheet = (
    <div className={`fixed inset-0 z-[70] overflow-hidden ${open ? '' : 'xl:hidden pointer-events-none'}`} aria-hidden={!open || undefined}>
      {/* the page behind is dimmed; a tap on it closes the menu */}
      <div onClick={() => close()} className={`absolute inset-0 bg-slate-900/50 backdrop-blur-[2px] transition-opacity duration-300 motion-reduce:transition-none ${open ? 'opacity-100' : 'opacity-0'}`} />
      <div
        ref={panel}
        id="mobile-nav"
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        inert={!open}
        className={`absolute inset-y-0 end-0 flex w-[calc(100%-3rem)] max-w-[400px] flex-col border-s-2 border-foreground bg-white shadow-2xl duration-300 ease-out motion-reduce:transition-none ${open ? 'visible translate-x-0 transition-transform' : 'invisible translate-x-full rtl:-translate-x-full transition-[transform,visibility]'}`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b-2 border-foreground px-5">
          <Link href="/" onClick={navigate} aria-label="SlidesDone home" translate="no"><Logo size={32} /></Link>
          <button ref={closeBtn} type="button" aria-label="Close menu" onClick={() => close()} className="grid h-11 w-11 place-items-center rounded-xl border-2 border-foreground bg-white text-foreground hover:bg-[#f1f5f9] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
            <X aria-hidden size={22} strokeWidth={2.25} />
          </button>
        </div>

        <nav aria-label="Mobile" className="flex-1 overflow-y-auto overscroll-contain px-3 py-3">
          <ul className="flex flex-col">
            <Expandable label="Features" href="/ai-ppt-maker" open={section === 'features'} onToggle={() => toggle('features')} onNavigate={navigate}>
              {FEATURE_GROUPS.map((g) => (
                <div key={g.title} className="pt-2">
                  <p className="px-3 pb-1 font-heading font-extrabold text-[11px] uppercase tracking-wide text-primary">{g.title}</p>
                  <ul>{g.items.map((i) => <li key={i.href + i.label} className="list-none"><Link href={i.href} onClick={navigate} className={SUB}>{i.label}</Link></li>)}</ul>
                </div>
              ))}
              <div className="pt-2"><Link href={ALL_TOOLS_LINK.href} onClick={navigate} className={SUB}>{ALL_TOOLS_LINK.label}</Link></div>
            </Expandable>
            <Expandable label="Templates" href="/templates" open={section === 'templates'} onToggle={() => toggle('templates')} onNavigate={navigate}>
              <ul className="pt-1">{collections.map((c, i) => <li key={c.href} className="list-none"><Link href={c.href} onClick={navigate} className={i === 0 ? SUB.replace("font-bold", "font-extrabold").replace("text-[#334155]", "text-foreground") : SUB}>{c.label}</Link></li>)}</ul>
            </Expandable>
            <li className="list-none"><Link href="/morph-animation-templates" onClick={navigate} className={ROW}>Morph animation templates</Link></li>
            <li className="list-none"><Link href="/pricing" onClick={navigate} className={ROW}>Pricing</Link></li>
            <li aria-hidden className="list-none my-2 border-t border-[#e2e8f0]" />
            {RESOURCE_LINKS.map((r) => <li key={r.href} className="list-none"><Link href={r.href} onClick={navigate} className={ROW}>{r.label}</Link></li>)}
            <li className="list-none"><Link href="/support" onClick={navigate} className={ROW}>Support</Link></li>
            <li className="list-none"><Link href="/faq" onClick={navigate} className={ROW}>FAQ</Link></li>
          </ul>
        </nav>

        <div className="shrink-0 border-t-2 border-foreground bg-[#f8fafc] px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <LanguageSelect variant="full" />
          <MobileAuth onNavigate={navigate} />
        </div>
      </div>
    </div>
  )

  return (
    <div className="xl:hidden xl:group-data-[fit]/fit:block">
      <button
        ref={trigger}
        type="button"
        aria-label="Open menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="mobile-nav"
        onClick={() => setOpenOn(pathname)}
        className="grid h-11 w-11 place-items-center rounded-xl border-2 border-foreground bg-white text-foreground shadow-[2px_3px_0_0_#181b25] transition-[transform,box-shadow] hover:bg-[#f8f9fc] active:translate-y-[2px] active:shadow-none motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      >
        <Menu aria-hidden size={22} strokeWidth={2.25} />
      </button>
      {/* drawn into <body> in the browser (the header's blur would otherwise trap a fixed sheet); in the page as served it sits here, closed (invisible, inert, aria-hidden),
          so its links are in the HTML that search engines read (SEO keyword audit 2026-12-17, G1) */}
      {mounted ? createPortal(sheet, document.body) : sheet}
    </div>
  )
}
