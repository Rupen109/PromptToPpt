'use client'

import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, BookOpen, ChevronDown, Clapperboard, Combine, Download, FileOutput, FileText, Flame, Gem, Layers, Lightbulb, LayoutTemplate, ListOrdered, MessageSquare, PenLine, Presentation, Rocket, Scale, Sparkles, Type, WandSparkles, Wrench, Youtube } from '@prompttoppt/ui/icons'
import { MORPH_CATEGORIES } from '@/lib/morph-categories'
import { ALL_TOOLS_LINK, FEATURE_GROUPS, RESOURCE_LINKS } from './nav-data'
import type { MenuDesign } from './MenuDesignThumbs'

/** the live thumbnails need the whole template design system: they are fetched the first time a menu opens, never with the page */
const MenuDesignThumbs = dynamic(() => import('./MenuDesignThumbs'), {
  ssr: false,
  loading: () => <ul aria-hidden className="mt-3 grid grid-cols-2 gap-x-3 gap-y-3">{Array.from({ length: 6 }, (_, i) => <li key={i} className="list-none"><div className="aspect-video rounded-lg border-2 border-foreground/20 bg-slate-100" /><div className="mx-auto mt-1 h-3 w-16 rounded bg-slate-100" /></li>)}</ul>,
})

const TRIGGER = 'relative inline-flex items-center gap-1.5 rounded-lg px-3 py-2 font-heading font-bold text-sm whitespace-nowrap transition-colors'

/**
 * A header link that also opens a panel: on hover (with a short delay so the pointer can travel into the panel), on keyboard focus, or on click/tap.
 * The label itself still links to `href`, so it works without the panel too. Escape and clicking elsewhere close it.
 */
function HoverMenu({ label, href, children, width, align = 'center' }: { label: string; href: string; children: (close: () => void, open: boolean) => ReactNode; width: string; align?: 'center' | 'page' }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const show = () => { clearTimeout(timer.current); setOpen(true) }
  const hideSoon = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(false), 140) }
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown); document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])
  useEffect(() => () => clearTimeout(timer.current), [])
  // the room under the header, measured while the menu is open (a banner above the header, a short laptop screen, a zoomed page all change it): the panel never grows past the bottom of the window
  useEffect(() => {
    if (!open) return
    const fit = () => {
      const top = panel.current?.getBoundingClientRect().top ?? 80
      // 8 = the gap above the panel, 28 = its padding and border, 12 = a little air at the bottom of the window
      panel.current?.style.setProperty('--menu-room', `${Math.max(240, Math.floor(window.innerHeight - top - 8 - 28 - 12))}px`)
    }
    fit(); window.addEventListener('resize', fit); window.addEventListener('scroll', fit, { passive: true })
    return () => { window.removeEventListener('resize', fit); window.removeEventListener('scroll', fit) }
  }, [open])
  return (
    <div ref={box} className={align === 'page' ? '' : 'relative'} onMouseEnter={show} onMouseLeave={hideSoon} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false) }}>
      <div className={`${TRIGGER} ${open ? 'bg-[#f1f5f9] text-primary' : 'text-[#475569] hover:bg-[#f1f5f9] hover:text-primary'}`}>
        <Link href={href} onClick={() => setOpen(false)} className="text-inherit focus:outline-none focus-visible:underline">{label}</Link>
        <button type="button" aria-label={`${label} menu`} aria-haspopup="true" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="!bg-transparent !border-0 grid h-6 w-6 place-items-center -mr-1 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <ChevronDown aria-hidden size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>
      {/* the page behind an open menu is dimmed and blurred so the menu is the focus; it starts right under the header and lets the pointer through (so leaving the menu still closes it) */}
      {open && <div aria-hidden className="pointer-events-none fixed left-0 right-0 top-full z-40 h-screen bg-slate-900/30 backdrop-blur-[5px] motion-safe:animate-[menu-dim_160ms_ease-out]" />}
      {/* the panel's links are always in the page as served (search engines follow them: SEO keyword audit 2026-12-17, G1); closed, it is not shown, not read out and not focusable */}
      <div ref={panel} role="region" aria-label={`${label} links`} aria-hidden={!open || undefined} inert={!open} className={`absolute left-1/2 -translate-x-1/2 top-full pt-2 z-50 ${width} ${open ? '' : 'hidden'}`}>
        <div className="max-h-[calc(var(--menu-room,100vh)+28px)] overflow-y-auto overscroll-contain rounded-2xl border-2 border-foreground bg-white p-3 shadow-[4px_5px_0_0_#181b25]">{children(() => setOpen(false), open)}</div>
      </div>
    </div>
  )
}

const RESOURCE_ICONS: Record<string, typeof FileText> = { '/free-tools': Wrench, '/blog': FileText, '/trending': Flame, '/guides': BookOpen, '/alternatives': Scale }

/** one picture per Features link, so the eye finds the right one before reading */
const FEATURE_ICONS: Record<string, typeof FileText> = {
  '/ai-ppt-maker': Sparkles, '/ai-slide-maker': Layers, '/gemini-ppt-maker': Gem, '/free-tools/pdf-to-presentation': FileText, '/free-tools/text-to-ppt': Type, '/free-tools/chatgpt-to-ppt': MessageSquare, '/free-tools/youtube-to-ppt': Youtube, '/ai-pitch-deck-generator': Rocket,
  '/free-tools/pdf-to-ppt': FileOutput, '/free-tools/pdf-editor': PenLine, '/free-tools/merge-pdf': Combine, '/free-tools/presentation-outline-generator': ListOrdered, '/free-tools/presentation-topic-generator': Lightbulb, '/ppt-topics': BookOpen,
  '/#studio': WandSparkles, '/morph-animation-templates': Clapperboard, '/templates': LayoutTemplate, '/pricing': Download,
}

const ROW = 'flex gap-3 rounded-xl p-3 hover:bg-[#f1f5f9] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary'

const MORPH_HREF = '/morph-animation-templates'
/** the six Morph templates whose stills (apps/web/public/morph-posters) introduce the family in the menu */
const MORPH_SHOWCASE = [{ id: 'pitch-orbit', name: 'Orbit Pitch' }, { id: 'launch-countdown', name: 'Countdown' }, { id: 'edu-atlas', name: 'Learning Atlas' }, { id: 'mkt-billboard', name: 'Billboard Campaign' }, { id: 'tech-neural', name: 'Neural Network' }, { id: 'biz-roadmap', name: 'Roadmap' }]

export interface TemplateCollection { href: string; label: string; blurb: string; designs: MenuDesign[] }

/**
 * Templates: on the left, first the free downloadable templates (the .pptx with no sign-up), then the Morph animation templates and the collections people look for; on the right a
 * preview of whatever is hovered or focused (real template slides for a collection or the free downloads, stills of the Morph templates and their six families for Morph), then a clear
 * "View all templates" button.
 */
export function TemplatesMenu({ items, free }: { items: TemplateCollection[]; free: TemplateCollection }) {
  const [active, setActive] = useState<string>(free.href)
  // the six stills are small (about 35 KB each) but only needed once the menu opens: fetch them in the browser's idle time after the page is ready, so the first hover already finds them in the cache
  useEffect(() => {
    // the stills only ever appear in this hover menu: a phone (nothing to hover with), a data-saver visitor or a slow link never opens it, so they never pay for the stills (about 200 KB on every
    // page). Anyone else gets them in idle time, as before. (Measured 2026-12-10 on every page of a phone: 209 KB of images before anything was asked for.)
    const nav = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const slow = !!nav.connection?.saveData || /^(slow-2g|2g|3g)$/.test(nav.connection?.effectiveType ?? '')
    if (!canHover || slow) return
    const load = () => MORPH_SHOWCASE.forEach((t) => { const img = new Image(); img.decoding = 'async'; img.src = `/morph-posters/${t.id}.webp` })
    if ('requestIdleCallback' in window) { const h = window.requestIdleCallback(load, { timeout: 1500 }); return () => window.cancelIdleCallback(h) }
    const h = setTimeout(load, 1000); return () => clearTimeout(h)
  }, [])
  const row = (key: string) => ({ onMouseEnter: () => setActive(key), onFocus: () => setActive(key) })
  const on = (key: string) => (active === key ? 'bg-[#f1f5f9] text-primary' : 'text-foreground')
  const item = [free, ...items].find((i) => i.href === active)
  // the panel is never taller than the screen under the header: the collections scroll inside the left column, the two top links and "View all templates" stay in view
  return (
    <HoverMenu label="Templates" href="/templates" width="w-[min(1040px,calc(100vw-48px))]" align="page">
      {(close, open) => (
        <div className="grid max-h-[var(--menu-room,calc(100vh-150px))] grid-cols-[minmax(0,540px)_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] gap-4">
          <div className="flex min-h-0 flex-col">
            <div className="mb-2 grid shrink-0 grid-cols-2 gap-2">
            <Link href={free.href} onClick={close} {...row(free.href)} className={`flex items-center gap-2.5 rounded-xl border-2 border-foreground px-3 py-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${active === free.href ? 'bg-[#fffbe6]' : 'bg-white'}`}>
              <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border-2 border-foreground bg-secondary"><Download size={16} /></span>
              <span><span className="block font-heading font-extrabold text-[13px] leading-tight text-foreground">{free.label}</span><span className="block text-xs font-medium text-[#475569]">Free .pptx, no sign-up</span></span>
            </Link>
            <Link href={MORPH_HREF} onClick={close} {...row(MORPH_HREF)} className={`flex items-center gap-2.5 rounded-xl border-2 border-foreground px-3 py-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${active === MORPH_HREF ? 'bg-[#fffbe6]' : 'bg-white'}`}>
              <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border-2 border-foreground bg-secondary"><Sparkles size={16} /></span>
              <span><span className="block font-heading font-extrabold text-[13px] leading-tight text-foreground">Morph animation templates</span><span className="block text-xs font-medium text-[#475569]">Every slide flows into the next</span></span>
            </Link>
            </div>
            <p className="shrink-0 px-3 pt-3 pb-1 font-heading font-extrabold text-[11px] uppercase tracking-wide text-[#64748b]">Popular collections</p>
            <ul className="grid min-h-0 flex-1 grid-cols-2 content-start gap-x-2 overflow-y-auto overscroll-contain pr-1">
              {items.map((i) => <li key={i.href} className="list-none"><Link href={i.href} onClick={close} {...row(i.href)} className={`block rounded-lg px-3 py-2 font-heading font-bold text-sm hover:bg-[#f1f5f9] hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${on(i.href)}`}>{i.label}</Link></li>)}
            </ul>
            <div className="mt-2 shrink-0 border-t border-[#e2e8f0] px-1 pt-3">
              <Link href="/templates" onClick={close} className="flex items-center justify-center gap-2 rounded-xl border-2 border-foreground bg-accent px-4 py-2.5 font-heading font-extrabold text-sm text-white shadow-[2px_3px_0_0_#181b25] hover:translate-y-px">View all templates <ArrowRight aria-hidden size={16} /></Link>
            </div>
          </div>
          {/* the preview (pictures, live thumbnails) is drawn only while the menu is open: a closed menu downloads nothing */}
          <div className="min-h-0 overflow-y-auto overscroll-contain rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4">
            {!open ? null : active === MORPH_HREF || !item ? (
              <>
                <h3 className="font-heading font-extrabold text-lg text-foreground">Morph animation templates</h3>
                <p className="mt-1 text-sm font-medium text-[#475569]">Objects glide, grow and turn from one slide to the next. Six families, each with its own kind of movement.</p>
                <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-3">
                  {MORPH_SHOWCASE.map((t) => (
                    <li key={t.id} className="list-none">
                      <Link href={MORPH_HREF} onClick={close} className="block overflow-hidden rounded-lg border-2 border-foreground bg-white" aria-label={`${t.name} Morph template`}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`/morph-posters/${t.id}.webp`} alt={`${t.name} Morph template`} width={480} height={270} decoding="async" className="aspect-video w-full object-cover" />
                      </Link>
                      <span className="mt-1 block text-center text-xs font-semibold text-[#475569]">{t.name}</span>
                    </li>
                  ))}
                </ul>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {MORPH_CATEGORIES.map((c) => <li key={c.id} className="list-none"><Link href={`${MORPH_HREF}/${c.slug}`} onClick={close} className="inline-block rounded-full border-2 border-foreground bg-white px-3 py-1 text-xs font-semibold text-foreground hover:bg-secondary">{c.name}</Link></li>)}
                </ul>
                <Link href={MORPH_HREF} onClick={close} className="mt-4 inline-flex items-center gap-2 font-heading font-extrabold text-sm text-primary">Watch them play <ArrowRight aria-hidden size={15} /></Link>
              </>
            ) : (
              <>
                <h3 className="font-heading font-extrabold text-lg text-foreground">{item.label}</h3>
                <p className="mt-1 text-sm font-medium text-[#475569]">{item.blurb}</p>
                <MenuDesignThumbs key={item.href} designs={item.designs} onNavigate={close} />
                <Link href={item.href} onClick={close} className="mt-4 inline-flex items-center gap-2 font-heading font-extrabold text-sm text-primary">See all {item.label.toLowerCase()} <ArrowRight aria-hidden size={15} /></Link>
              </>
            )}
          </div>
        </div>
      )}
    </HoverMenu>
  )
}

/** Resources: the blog, trending, the how-to guides and the free tools */
export function ResourcesMenu() {
  const items = RESOURCE_LINKS.map((r) => ({ ...r, Icon: RESOURCE_ICONS[r.href] ?? FileText }))
  return (
    <HoverMenu label="Resources" href="/guides" width="w-[320px]">
      {(close) => (
        <ul>
          {items.map(({ href, label, text, Icon }) => (
            <li key={href} className="list-none">
              <Link href={href} onClick={close} className={ROW}>
                <span aria-hidden className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg border-2 border-foreground bg-[#fffbe6]"><Icon size={16} /></span>
                <span><span className="block font-heading font-extrabold text-sm text-foreground">{label}</span><span className="block text-xs font-medium text-[#475569]">{text}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </HoverMenu>
  )
}

export function FeaturesMenu() {
  return (
    <HoverMenu label="Features" href="/ai-ppt-maker" width="w-[min(960px,calc(100vw-48px))]" align="page">
      {(close) => (
        <div>
          <div className="grid grid-cols-3 gap-4">
            {FEATURE_GROUPS.map((g) => (
              <div key={g.title}>
                <p className="px-3 pt-2 pb-2 font-heading font-extrabold text-[11px] uppercase tracking-wide text-primary">{g.title}</p>
                <ul className="flex flex-col gap-0.5">
                  {g.items.map((i) => {
                    const Icon = FEATURE_ICONS[i.href] ?? Presentation
                    return (
                      <li key={i.href + i.label} className="list-none">
                        <Link href={i.href} onClick={close} className={ROW}>
                          <span aria-hidden className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg border-2 border-foreground bg-[#fffbe6]"><Icon size={16} /></span>
                          <span><span className="block font-heading font-extrabold text-sm text-foreground">{i.label}</span><span className="block text-xs font-medium text-[#475569]">{i.text}</span></span>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-2 border-t border-[#e2e8f0] px-3 pt-3 pb-1">
            <Link href={ALL_TOOLS_LINK.href} onClick={close} className="inline-flex items-center gap-2 font-heading font-extrabold text-sm text-primary focus:outline-none focus-visible:underline">{ALL_TOOLS_LINK.label} <ArrowRight aria-hidden size={15} /></Link>
          </div>
        </div>
      )}
    </HoverMenu>
  )
}
