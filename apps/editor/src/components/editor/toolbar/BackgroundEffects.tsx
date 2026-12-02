import { isDark } from '@prompttoppt/theme'
import type { Presentation } from '@prompttoppt/validation'
import { readBackground } from '@/editor/background'
import { useDoc } from '@/editor/store'
import * as T from '@/editor/toolbar-commands'

/**
 * The Background menu's controls for what goes ON the background, as it is now (read by the background engine, so a designed slide's own wash over its picture shows here as its
 * overlay): an overlay over a picture, a gradient or a template's background panel (on or off, dark or light, how strong), how the picture sits (filling the slide or shown whole,
 * which part stays in view) and a gradient's direction. Each is one undo step; dragging a slider is one.
 */
const seg = (on: boolean) => `px-2 py-0.5 ${on ? 'bg-slate-100 text-slate-900 font-semibold' : 'hover:bg-slate-50'}`
const DIRECTIONS = [{ angle: 90, label: '→', name: 'Left to right' }, { angle: 180, label: '↓', name: 'Top to bottom' }, { angle: 135, label: '↘', name: 'Diagonal' }, { angle: 270, label: '←', name: 'Right to left' }] as const
const POSITIONS = [{ y: 0, label: 'Top' }, { y: 0.5, label: 'Centre' }, { y: 1, label: 'Bottom' }] as const

export function BackgroundEffects({ doc, slideId }: { doc: Presentation; slideId: string }) {
  const apply = useDoc((s) => s.apply)
  const st = readBackground(doc, slideId)
  if (!st) return null
  const canOverlay = st.kind !== 'color' || !!st.cover
  const tone = st.overlay ? (isDark(st.overlay.color) ? 'dark' : 'light') : 'none'
  const pct = st.overlay ? Math.round(st.overlay.opacity * 100) : 45
  const overlay = (to: 'none' | 'dark' | 'light') => apply('Background overlay', (d) => T.setBackgroundOverlay(d, slideId, to === 'none' ? null : { color: to === 'dark' ? '#000000' : '#FFFFFF', opacity: pct / 100 }))
  return (
    <div data-testid="bg-effects">
      {canOverlay && <>
        <div className="px-3 pt-1 pb-1 text-xs font-semibold text-slate-500 flex items-center">Overlay
          <span role="group" aria-label="Background overlay" className="ml-auto inline-flex rounded-md border border-border overflow-hidden font-normal">
            {(['none', 'dark', 'light'] as const).map((k) => <button key={k} type="button" data-testid={`bg-overlay-${k}`} aria-pressed={tone === k} onClick={() => { if (tone !== k) overlay(k) }} className={`capitalize ${seg(tone === k)}`}>{k}</button>)}
          </span>
        </div>
        {st.overlay && (
          <label className="mx-3 mb-2 flex items-center gap-2 text-xs text-slate-600">
            <span className="shrink-0">Strength</span>
            <input type="range" aria-label="Overlay strength" data-testid="bg-overlay-strength" min={5} max={95} step={5} value={pct} onChange={(e) => apply('Background overlay', (d) => T.setBackgroundOverlay(d, slideId, { color: st.overlay!.color, opacity: Number(e.target.value) / 100 }), { mergeKey: `bgov:${slideId}` })} className="flex-1" />
            <span className="w-10 text-right tabular-nums">{pct}%</span>
          </label>
        )}
      </>}
      {st.kind === 'image' && st.image && (
        <div className="px-3 pb-2 flex items-center gap-2 text-xs text-slate-600">
          <span role="group" aria-label="Picture fit" className="inline-flex rounded-md border border-border overflow-hidden">
            {(['cover', 'contain'] as const).map((f) => <button key={f} type="button" data-testid={`bg-fit-${f}`} aria-pressed={st.image!.fit === f} title={f === 'cover' ? 'Fill the slide (edges may be cut)' : 'Show the whole picture'} onClick={() => apply('Background picture', (d) => T.setBackgroundFit(d, slideId, f))} className={seg(st.image!.fit === f)}>{f === 'cover' ? 'Fill' : 'Whole'}</button>)}
          </span>
          <span role="group" aria-label="Picture position" className="ml-auto inline-flex rounded-md border border-border overflow-hidden">
            {POSITIONS.map((p) => { const on = Math.abs(st.image!.focus.y - p.y) < 0.01 && Math.abs(st.image!.focus.x - 0.5) < 0.01; return <button key={p.label} type="button" data-testid={`bg-pos-${p.label.toLowerCase()}`} aria-pressed={on} onClick={() => apply('Background picture', (d) => T.setBackgroundFit(d, slideId, st.image!.fit, { x: 0.5, y: p.y }))} className={seg(on)}>{p.label}</button> })}
          </span>
        </div>
      )}
      {st.kind === 'gradient' && st.gradient && !st.gradient.radial && (
        <div className="px-3 pb-2 flex items-center gap-2 text-xs text-slate-600">
          <span className="shrink-0">Direction</span>
          <span role="group" aria-label="Gradient direction" className="ml-auto inline-flex rounded-md border border-border overflow-hidden">
            {DIRECTIONS.map((g) => <button key={g.angle} type="button" data-testid={`bg-dir-${g.angle}`} aria-pressed={st.gradient!.angle === g.angle} title={g.name} aria-label={g.name} onClick={() => apply('Slide background', (d) => T.setBackgroundGradient(d, slideId, st.gradient!.from, st.gradient!.to, g.angle))} className={`w-7 ${seg(st.gradient!.angle === g.angle)}`}>{g.label}</button>)}
          </span>
        </div>
      )}
    </div>
  )
}
