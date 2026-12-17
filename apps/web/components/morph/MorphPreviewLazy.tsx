'use client'

import { ChevronLeft, ChevronRight, Maximize, Play } from '@prompttoppt/ui/icons'
import type { Presentation, Slide } from '@prompttoppt/validation'
import type { ComponentType } from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'

type Scenes = { slides: Slide[]; theme: Presentation['theme']; titles: string[] }
type Live = ComponentType<{ name: string } & Scenes>

/** On a computer with a mouse and no data saving the live preview loads by itself when the browser is idle; on a phone it loads on the first touch (as on the template pages). */
function loadsByItself(): boolean {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return false
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
  return !c?.saveData && !/(^|-)2g$/.test(c?.effectiveType ?? '')
}

const BTN = 'grid place-items-center w-10 h-10 rounded-lg border-2 border-foreground bg-white hover:bg-secondary'

/**
 * A Morph template's preview in two steps, so a family page is light (SEO keyword audit 2026-12-17, G5; the same pattern as components/templates/TemplatePreview.tsx):
 * 1. as sent: the template's still (public/morph-posters) and its scene titles, in the same carousel frame and controls as the live preview. No Morph engine, no scenes.
 * 2. live: the Morph engine (MorphPreview) and the composed scenes (/morph-deck/<id>, made at build time) are fetched together, on idle on a computer, or on the first
 *    touch, click, key or hover of the preview; then it plays.
 */
export function MorphPreviewLazy({ id, name, titles, background }: { id: string; name: string; titles: string[]; background?: string }) {
  const [live, setLive] = useState<{ Live: Live; scenes: Scenes } | null>(null)
  const [loading, setLoading] = useState(false)
  const started = useRef(false)

  const load = useCallback(() => {
    if (started.current) return
    started.current = true
    setLoading(true)
    Promise.all([import('./MorphPreview'), fetch(`/morph-deck/${encodeURIComponent(id)}`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Scenes> })])
      .then(([m, scenes]) => setLive({ Live: m.MorphPreview, scenes }))
      .catch(() => { started.current = false }) // the still stays; the next use of the preview tries again
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    if (!loadsByItself()) return
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void }
    if (w.requestIdleCallback) { const h = w.requestIdleCallback(load, { timeout: 4000 }); return () => w.cancelIdleCallback?.(h) }
    const t = setTimeout(load, 2000)
    return () => clearTimeout(t)
  }, [load])

  if (live) return <live.Live name={name} {...live.scenes} />

  return (
    <div className="min-w-0" onPointerEnter={load} onPointerDown={load} onFocusCapture={load}>
      <div role="group" aria-roledescription="carousel" aria-label={`${name} Morph template preview`} aria-busy={loading || undefined} className="relative w-full overflow-hidden rounded-2xl border-2 border-foreground shadow-solid bg-black" style={{ aspectRatio: '16 / 9', background }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/morph-posters/${id}.webp`} alt={`${name}: ${titles[0] ?? 'first scene'}`} width={480} height={270} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button type="button" onClick={load} aria-label={`Play the ${name} preview`} className={BTN}><Play aria-hidden size={18} /></button>
          <button type="button" onClick={load} aria-label="Previous scene" className={BTN}><ChevronLeft aria-hidden size={18} /></button>
          <button type="button" onClick={load} aria-label="Next scene" className={BTN}><ChevronRight aria-hidden size={18} /></button>
          <button type="button" onClick={load} aria-label={`Show the ${name} preview full screen`} className="inline-flex items-center gap-2 h-10 px-3 rounded-lg border-2 border-foreground bg-white hover:bg-secondary text-sm font-semibold"><Maximize aria-hidden size={18} />Full screen</button>
        </div>
        <p className="text-sm font-medium text-[#475569]" aria-live="polite"><span className="font-semibold text-foreground">{titles[0]}</span> · 1 / {titles.length}</p>
      </div>
    </div>
  )
}
