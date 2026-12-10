'use client'

import { ArrowLeft, ArrowRight, Play } from '@prompttoppt/ui/icons'
import type { Slide, Theme } from '@prompttoppt/validation'
import type { ComponentType } from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { EDITOR_URL } from '@/lib/env'
import { THUMB_PX } from '@/lib/template-thumbs'

/** the few colours and words the page needs to show the deck before the live preview is loaded (sent by the server page; no template code in the browser) */
export type PreviewLook = { background: string; text: string; accent: string }
type Deck = { theme: Theme; slides: Slide[] }
type Live = ComponentType<{ slide: Slide; theme: Theme; play?: boolean }>

/** Load the live preview by itself only on a computer with a mouse and no data saving; everywhere else (phones) it loads when the visitor first uses the preview. */
function loadsByItself(): boolean {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return false
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
  return !c?.saveData && !/(^|-)2g$/.test(c?.effectiveType ?? '')
}

/**
 * The big preview on a template's own page, in two steps so the page is light:
 * 1. as sent: the cover picture (public/template-thumbs, made ahead of time) and every slide's title in the design's colours. No slide engine, no fonts.
 * 2. live: the renderer (LiveSlide, its own small file) and the composed deck (/template-deck/<id>, made at build time) are fetched together, on idle on a computer,
 *    or on the first touch, click, key or hover of the preview. Then every slide is drawn and its animation can be played.
 * The browser never receives the template catalogue: that stays on the server (the deck file is composed there). thumbs.test.ts guards it.
 */
export function TemplatePreview({ designId, name, titles, look, cover }: { designId: string; name: string; titles: string[]; look: PreviewLook; cover?: string }) {
  const [i, setI] = useState(0)
  const [play, setPlay] = useState(0)
  const [live, setLive] = useState<{ Live: Live; deck: Deck } | null>(null)
  const [loading, setLoading] = useState(false)
  const started = useRef(false)

  const load = useCallback(() => {
    if (started.current) return
    started.current = true
    setLoading(true)
    Promise.all([import('./LiveSlide'), fetch(`/template-deck/${encodeURIComponent(designId)}`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Deck> })])
      .then(([m, deck]) => setLive({ Live: m.default, deck }))
      .catch(() => { started.current = false }) // the still view stays; the next use of the preview tries again
      .finally(() => setLoading(false))
  }, [designId])

  useEffect(() => {
    if (!loadsByItself()) return
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void }
    if (w.requestIdleCallback) { const id = w.requestIdleCallback(load, { timeout: 4000 }); return () => w.cancelIdleCallback?.(id) }
    const t = setTimeout(load, 2000)
    return () => clearTimeout(t)
  }, [load])

  const n = titles.length
  const go = (k: number) => { load(); setI(Math.max(0, Math.min(n - 1, k))) }
  const Live = live?.Live
  const slide = live?.deck.slides[i]

  return (
    <div onPointerEnter={load} onPointerDown={load} onFocusCapture={load} data-live={live ? '' : undefined}>
      <div data-preview-frame className="border-2 border-foreground rounded-3xl overflow-hidden shadow-[7px_9px_0_0_#181b25] bg-white">
        {Live && slide ? (
          <Live key={`${i}-${play}`} slide={slide} theme={live.deck.theme} play={play > 0} />
        ) : i === 0 && cover ? (
          // the first view, and the page's largest picture: sent ready-made, no script needed
          // eslint-disable-next-line @next/next/no-img-element
          <img data-preview-cover src={`/template-thumbs/${designId}.webp?v=${cover}`} width={THUMB_PX.width} height={THUMB_PX.height} alt={`Cover slide of the ${name} template`} fetchPriority="high" decoding="async" className="block aspect-video w-full object-cover" />
        ) : (
          <TitleCard look={look} title={titles[i] ?? ''} big busy={loading} />
        )}
      </div>
      <div className="flex items-center justify-center gap-3 mt-5 flex-wrap">
        <Button size="sm" variant="white" onClick={() => go(i - 1)} disabled={i === 0} aria-label="Previous slide"><ArrowLeft aria-hidden size={14} />Prev</Button>
        <span className="font-heading font-extrabold text-sm tabular-nums">{i + 1} / {n}</span>
        <Button size="sm" variant="white" onClick={() => go(i + 1)} disabled={i === n - 1} aria-label="Next slide">Next<ArrowRight aria-hidden size={14} /></Button>
        <Button size="sm" variant="yellow" onClick={() => { load(); setPlay((p) => p + 1) }}><Play aria-hidden size={14} fill="currentColor" />Play animation</Button>
      </div>
      <div className="flex gap-3 overflow-x-auto py-5" role="tablist" aria-label="Slides">
        {titles.map((t, k) => (
          <button key={k} type="button" role="tab" aria-selected={k === i} aria-label={`Slide ${k + 1}: ${t}`} onClick={() => go(k)} className={`shrink-0 w-40 rounded-lg overflow-hidden border-2 ${k === i ? 'border-primary' : 'border-foreground/20'}`}>
            {Live && live.deck.slides[k] ? <Live slide={live.deck.slides[k]!} theme={live.deck.theme} /> : <TitleCard look={look} title={t} number={k + 1} />}
          </button>
        ))}
      </div>
    </div>
  )
}

/** a slide shown by its title in the design's own colours, until the live preview is loaded */
function TitleCard({ look, title, number, big = false, busy = false }: { look: PreviewLook; title: string; number?: number; big?: boolean; busy?: boolean }) {
  return (
    <div className={`aspect-video w-full flex flex-col justify-center text-left ${big ? 'p-8 md:p-12' : 'p-2'}`} style={{ background: look.background, color: look.text }} aria-busy={busy || undefined}>
      <span aria-hidden className={`block rounded-full ${big ? 'h-1.5 w-16 mb-4' : 'h-0.5 w-6 mb-1'}`} style={{ background: look.accent }} />
      {number !== undefined && <span className="block text-[10px] font-bold opacity-70">{number}</span>}
      <span className={`block font-heading font-extrabold leading-tight ${big ? 'text-2xl md:text-4xl' : 'text-[11px] line-clamp-3'}`}>{title}</span>
    </div>
  )
}

export function UseTemplateButton({ designId, premium }: { designId: string; premium: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      <Button href={`${EDITOR_URL}/templates?open=${encodeURIComponent(designId)}`} variant="accent" size="lg" arrow>Use this template</Button>
      <p className="text-xs text-slate-600">{premium ? 'A Pro template — included with every paid plan.' : 'Free on every plan.'} You’ll sign in (or sign up free) and it opens in the editor.</p>
    </div>
  )
}
