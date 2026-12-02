import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Layers, ListTree, Paintbrush, Play, Plus, Square, X } from '@prompttoppt/ui/icons'
import { EFFECT_INFO } from '@prompttoppt/ui'
import type { Effect, Presentation, Slide } from '@prompttoppt/validation'
import * as E from '@/editor/effect-commands'
import { activeEffect } from '@/editor/animation-model'
import { useDoc } from '@/editor/store'
import { useUi } from '@/editor/ui'
import { EffectGallery } from './EffectGallery'
import { EffectOptions } from './EffectOptions'
import { MoreTimingFields, TimingFields } from './TimingFields'
import { RibbonPopover } from './RibbonPopover'
import { Portal } from '@/components/Portal'
import { SelectField, groupLabel } from './fields'
import { elementLabel } from './labels'
import { newId } from './ids'

const Group = ({ label, children, className = '' }: { label: string; children: React.ReactNode; className?: string }) => (
  <section aria-label={label} className={`flex flex-col justify-between px-2.5 py-1 border-r border-border last:border-r-0 ${className}`}>
    <div className="flex-1 flex items-center">{children}</div>
    <div className={groupLabel}>{label}</div>
  </section>
)
const tool = 'h-7 px-2 rounded-md border border-border bg-white text-xs hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white inline-flex items-center gap-1 whitespace-nowrap [&>svg]:shrink-0'

/**
 * The Animations tab: ONE compact row under the toolbar, like PowerPoint's: Preview | the effect gallery (scrolls sideways) | Effect Options ▾ | Add Animation, Animation Pane,
 * Painter, Selection | Start, Duration, Delay, Earlier / Later, More timing ▾ (Easing, Repeat, Rewind, Trigger). It is about 120 px tall whatever the screen, so the slide, the slide list and
 * the side panels keep their room (it used to wrap onto two tall rows and take a third of the window).
 * A gallery click applies the effect to every selected object (one undo step) and plays it in place; the Timing group and Effect Options edit the active effect, the one the
 * Animation Pane or the canvas has selected. Open to every plan (only Morph is Gold).
 */
export function AnimationsRibbon({ slide }: { doc: Presentation; slide: Slide }) {
  const apply = useDoc((s) => s.apply)
  const selection = useUi((s) => s.selection)
  const activeId = useUi((s) => s.activeEffectId)
  const painterFrom = useUi((s) => s.painterFrom)
  const preview = useUi((s) => s.preview)
  const pathEditId = useUi((s) => s.pathEditId)
  const drawer = useUi((s) => s.drawer)
  const ui = useUi.getState
  const sid = slide.id
  /** where the Add animation panel opens (under its button; drawn in a portal so the ribbon, which scrolls sideways, never cuts it off), or null when closed */
  const [addAt, setAddAt] = useState<{ left: number; top: number } | null>(null)
  const addOpen = !!addAt
  const closeAdd = () => setAddAt(null)
  const targets = useMemo(() => selection.map((id) => slide.elements.find((e) => e.id === id)).filter((e): e is NonNullable<typeof e> => !!e && !e.decorative), [selection, slide.elements])
  const active = activeEffect(slide, activeId, selection)
  const activeEl = active ? slide.elements.find((e) => e.id === active.elementId) : undefined
  const locked = !!slide.locked
  const idx = active ? (slide.effects ?? []).findIndex((e) => e.id === active.id) : -1
  const total = slide.effects?.length ?? 0

  const change = (patch: Partial<Effect>) => { if (active) apply('Edit effect', (d) => { E.updateEffect(d, sid, active.id, patch) }, { mergeKey: `fx:${active.id}` }) }

  function pick(type: Effect['type']) {
    if (targets.length === 0) return
    let made: string[] = []
    apply('Apply effect', (d) => { made = E.applyEffect(d, sid, targets.map((t) => t.id), type, newId) })
    if (made.length) {
      ui().setActiveEffect(made[0]!)
      if (type === 'path-custom') ui().setPathEdit(made[0]!, true)
      else ui().startPreview(targets.map((t) => t.id))
    }
  }
  function add(type: Effect['type']) {
    const el = targets[0]
    if (!el) return
    let id: string | null = null
    apply('Add animation', (d) => { id = E.addAnimation(d, sid, el.id, type, newId) })
    closeAdd()
    if (id) { ui().setActiveEffect(id); if (type === 'path-custom') ui().setPathEdit(id, true); else ui().startPreview([el.id]) }
  }

  // Animation Painter: while it is armed, selecting another object paints the animations of the source onto it
  useEffect(() => {
    if (!painterFrom) return
    const others = selection.filter((id) => id !== painterFrom)
    if (others.length === 0) return
    let made = 0
    useDoc.getState().apply('Animation painter', (d) => { made = E.paintAnimation(d, sid, painterFrom, others, newId) })
    ui().setPainter(null)
    if (made) ui().startPreview(others)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection, painterFrom])
  useEffect(() => { if (painterFrom && !slide.elements.some((e) => e.id === painterFrom)) ui().setPainter(null) }, [slide.elements, painterFrom]) // eslint-disable-line react-hooks/exhaustive-deps

  // the gallery scrolls sideways when the window is narrow: arrows at its ends say so (and scroll it), shown only when there is more to see that way
  const strip = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState({ left: false, right: false })
  useEffect(() => {
    const el = strip.current
    if (!el) return
    const check = () => setMore({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 })
    check()
    const ro = new ResizeObserver(check); ro.observe(el)
    el.addEventListener('scroll', check, { passive: true })
    return () => { ro.disconnect(); el.removeEventListener('scroll', check) }
  }, [])
  const slideStrip = (d: 1 | -1) => strip.current?.scrollBy({ left: d * Math.max(200, strip.current.clientWidth * 0.8), behavior: 'smooth' })
  const sourceHasFx = targets.length === 1 && (slide.effects ?? []).some((e) => e.elementId === targets[0]!.id)
  const triggerOptions = [{ value: '', label: 'On click (in sequence)' }, ...slide.elements.filter((e) => !e.decorative && e.id !== active?.elementId).map((e) => ({ value: e.id, label: `On click of ${elementLabel(e)}` }))]

  return (
    <div role="region" aria-label="Animations tab" data-testid="ribbon-animations" className="border-b border-border bg-slate-50/80 flex flex-nowrap items-stretch h-[118px] overflow-x-auto overflow-y-hidden">
      <Group label="Preview" className="shrink-0">
        {preview ? (
          <button type="button" data-testid="fx-stop" className={tool} onClick={() => ui().stopPreview()}><Square aria-hidden size={13} />Stop</button>
        ) : (
          <button type="button" data-testid="fx-preview" className={tool} disabled={total === 0} onClick={() => ui().startPreview()}><Play aria-hidden size={13} />Preview</button>
        )}
      </Group>
      <section aria-label="Animation" className="flex flex-col justify-between px-2 py-1 border-r border-border flex-1 min-w-[220px]">
        <div className="relative min-w-0">
          {more.left && <button type="button" aria-label="Earlier effects" data-testid="fx-gallery-left" onClick={() => slideStrip(-1)} className="absolute left-0 top-1/2 -translate-y-1/2 z-10 h-9 w-6 grid place-items-center rounded-md border border-border bg-white/95 shadow-sm hover:bg-slate-50"><ChevronLeft aria-hidden size={14} /></button>}
          {more.right && <button type="button" aria-label="More effects" data-testid="fx-gallery-right" onClick={() => slideStrip(1)} className="absolute right-0 top-1/2 -translate-y-1/2 z-10 h-9 w-6 grid place-items-center rounded-md border border-border bg-white/95 shadow-sm hover:bg-slate-50"><ChevronRight aria-hidden size={14} /></button>}
        <div ref={strip} className="overflow-x-auto overflow-y-hidden min-w-0 [scrollbar-width:thin]" data-testid="fx-gallery-scroll">
          <EffectGallery targets={targets} disabled={locked} current={active && targets.some((t) => t.id === active.elementId) ? active.type : undefined} onPick={pick} onNone={() => { apply('Remove animation', (d) => { E.clearEffects(d, sid, targets.map((t) => t.id)) }) }} />
        </div>
        </div>
        <div className={groupLabel}>{targets.length === 0 ? <span data-testid="fx-hint" className="text-slate-500">Select an object on the slide, then choose an effect</span> : 'Animation'}</div>
      </section>
      <Group label="Effect options" className="shrink-0">
        <RibbonPopover label="Options" testId="fx-options-open" width={300} disabled={!active} title={active ? `Options of ${EFFECT_INFO[active.type].label}` : 'Select an animated object first'}>
          {active && <EffectOptions effect={active} target={activeEl} disabled={locked} onChange={change} onPath={(shape) => { apply('Edit path', (d) => { E.setPathShape(d, sid, active.id, shape) }, { mergeKey: `fx:${active.id}` }) }} onEditPath={() => ui().setPathEdit(pathEditId === active.id ? null : active.id, active.type === 'path-custom')} />}
        </RibbonPopover>
      </Group>
      <Group label="Advanced animation" className="shrink-0">
        <div className="grid grid-cols-2 gap-1 relative">
          <button type="button" data-testid="fx-add-animation" aria-expanded={addOpen} className={tool} disabled={locked || targets.length !== 1} onClick={(e) => { if (addAt) return setAddAt(null); const r = e.currentTarget.getBoundingClientRect(); setAddAt({ left: Math.max(8, Math.min(r.left, window.innerWidth - Math.min(1200, window.innerWidth * 0.9) - 8)), top: r.bottom + 6 }) }}><Plus aria-hidden size={13} />Add animation</button>
          <button type="button" data-testid="fx-open-pane" aria-pressed={drawer === 'animations'} className={`${tool} ${drawer === 'animations' ? 'bg-primary/10 border-primary/40' : ''}`} onClick={() => ui().setDrawer('animations')}><ListTree aria-hidden size={13} />Animation pane</button>
          <button type="button" data-testid="fx-painter" aria-pressed={!!painterFrom} className={`${tool} ${painterFrom ? 'bg-primary/10 border-primary/40' : ''}`} disabled={locked || (!painterFrom && !sourceHasFx)} onClick={() => ui().setPainter(painterFrom ? null : targets[0]!.id)}><Paintbrush aria-hidden size={13} />Painter</button>
          <button type="button" data-testid="fx-open-selection" aria-pressed={drawer === 'selection'} className={`${tool} ${drawer === 'selection' ? 'bg-primary/10 border-primary/40' : ''}`} onClick={() => ui().setDrawer('selection')}><Layers aria-hidden size={13} />Selection pane</button>
          {painterFrom && <p role="status" data-testid="fx-painter-hint" className="absolute -bottom-4 left-0 whitespace-nowrap text-[11px] text-primary">Click the object to copy the animation onto.</p>}
          {addAt && (
            <Portal>
              <div role="dialog" aria-label="Add animation" data-testid="fx-add-popover" className="fixed z-50 bg-white border border-border rounded-xl shadow-xl p-2 max-w-[calc(100vw-16px)] overflow-x-auto" style={{ left: addAt.left, top: addAt.top, width: 'min(1200px, 90vw)' }}>
                <div className="flex items-start gap-2"><EffectGallery testPrefix="fx-add" compact targets={targets} onPick={add} /><button type="button" aria-label="Close" onClick={() => closeAdd()} className="ml-auto text-slate-500 hover:text-slate-800"><X aria-hidden size={16} /></button></div>
              </div>
            </Portal>
          )}
        </div>
      </Group>
      <Group label="Timing" className="shrink-0">
        <div className="flex items-start gap-2.5">
          <TimingFields effect={active} disabled={locked} onChange={change} />
          <div className="flex flex-col gap-1">
            <div className="flex gap-1" role="group" aria-label="Reorder animation">
              <button type="button" data-testid="fx-earlier" title="Play earlier" className={tool} disabled={locked || idx <= 0} onClick={() => active && apply('Reorder effect', (d) => { E.nudgeEffect(d, sid, active.id, -1) })}><ArrowUp aria-hidden size={13} />Earlier</button>
              <button type="button" data-testid="fx-later" title="Play later" className={tool} disabled={locked || idx < 0 || idx >= total - 1} onClick={() => active && apply('Reorder effect', (d) => { E.nudgeEffect(d, sid, active.id, 1) })}><ArrowDown aria-hidden size={13} />Later</button>
            </div>
            <RibbonPopover label="More timing" testId="fx-more-timing" width={300} disabled={!active} title={active ? 'Easing, repeat, rewind and trigger' : 'Select an animated object first'}>
              <MoreTimingFields effect={active} disabled={locked} onChange={change}>
                <SelectField label="Trigger" testId="fx-trigger" width="w-[200px]" disabled={locked || !active} value={active?.trigger ?? ''} options={triggerOptions} onChange={(v) => { if (active) apply('Set trigger', (d) => { E.setTrigger(d, sid, active.id, v || null) }) }} />
              </MoreTimingFields>
            </RibbonPopover>
          </div>
        </div>
      </Group>
      {slide.locked && <p className="self-center px-3 text-xs text-amber-700 shrink-0">This slide is locked. Unlock it to change its animation.</p>}
      {pathEditId && <p className="hidden" data-testid="fx-path-editing">{EFFECT_INFO[active?.type ?? 'path-line'].label}</p>}
    </div>
  )
}
