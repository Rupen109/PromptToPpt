import { PLACEHOLDER_KINDS, PLACEHOLDER_LABEL, composeSlide, designById, layoutChoices, layoutLabel, slideBase, templateLayouts } from '@prompttoppt/theme'
import type { Presentation, Slide } from '@prompttoppt/validation'
import { SlideCanvas } from '@prompttoppt/ui'
import { useMemo } from 'react'
import * as C from '@/editor/commands'
import { useDoc } from '@/editor/store'

const previewIds = () => { let n = 0; return () => `lp${n++}` }

/**
 * The Layouts list of the Style panel: what THIS slide can be shown as in the deck's template, each drawn with the slide's own words (and picture) in that template.
 * Only layouts that keep every word are offered (packages/theme layout/convert.ts); the template's own layouts come first and are marked. A new slide of empty, prompted
 * boxes gets the PowerPoint layouts instead. Every choice is one undo step.
 */
export function LayoutsTab({ doc, slide }: { doc: Presentation; slide: Slide }) {
  const apply = useDoc((s) => s.apply)
  const design = doc.theme.templateId ? designById(doc.theme.templateId) : undefined
  const name = design?.name ?? doc.theme.name
  const own = useMemo(() => templateLayouts(doc.theme), [doc.theme])
  const theme = useMemo(() => slideBase(doc.theme, { ...(slide.brand ? { brand: slide.brand } : {}), ...(slide.mode ? { mode: slide.mode } : {}) }), [doc.theme, slide.brand, slide.mode])
  const choices = useMemo(() => {
    if (!slide.content) return []
    const photo = C.slidePhoto(slide)
    const backgroundImage = slide.background?.type === 'image' ? slide.background.value : undefined
    return layoutChoices(slide.content, theme).map((c) => ({ ...c, preview: { id: `preview-${c.layout}`, locked: false, validation: { status: 'pending' as const, issues: [] }, ...composeSlide(c.content, theme, doc.aspectRatio, previewIds(), { photo, backgroundImage, keepPhoto: true }) } as Slide }))
  }, [slide, theme, doc.aspectRatio])
  const placeholders = useMemo(() => (C.canChangeLayout(slide) ? PLACEHOLDER_KINDS.map((k) => ({ kind: k, preview: C.previewSlide(k, theme, doc.aspectRatio) })) : []), [slide, theme, doc.aspectRatio])

  const ownList = own.length ? <p data-testid="template-layouts" className="text-xs text-slate-500"><span className="font-semibold">{name}</span> has its own layouts for: {own.map(layoutLabel).join(', ')}.</p> : null
  if (slide.locked) return <p className="text-sm text-slate-500">This slide is locked. Unlock it to change its layout.</p>

  if (placeholders.length) {
    return (
      <div className="space-y-3" aria-label="Layouts">
        <div className="text-xs font-semibold text-slate-500">Layouts for this new slide</div>
        <div className="grid grid-cols-2 gap-2">
          {placeholders.map(({ kind, preview }) => (
            <button key={kind} type="button" data-testid={`layout-choice-${kind}`} aria-label={`Use the ${PLACEHOLDER_LABEL[kind]} layout`} onClick={() => apply('Change layout', (d) => C.changeLayout(d, slide.id, kind))} className="text-left rounded-lg border border-border hover:border-primary p-1">
              <span className="block rounded overflow-hidden"><SlideCanvas slide={preview} theme={theme} aspect={doc.aspectRatio} width={136} /></span>
              <span className="block text-xs mt-1 px-0.5 text-slate-700">{PLACEHOLDER_LABEL[kind]}</span>
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-500">The words you have typed move to the new layout&rsquo;s boxes.</p>
        {ownList}
      </div>
    )
  }

  const stale = slide.manual && !!slide.content && !C.canRedrawHandSlide(doc, slide)
  if (!choices.length || stale) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-slate-500">{stale ? `You changed this slide by hand in a way a layout cannot redraw without losing some of your words, so it keeps its own arrangement. It still takes the colours and fonts of ${name}.` : `This slide was built by hand, so there is no layout to choose for it. Add a new slide to use the layouts of ${name}.`}</p>
        {ownList}
      </div>
    )
  }

  return (
    <div className="space-y-3" aria-label="Layouts">
      <div className="text-xs font-semibold text-slate-500">Layouts for this slide in {name}</div>
      {choices.map((c) => {
        const active = c.current && !slide.manual // the slide already shows this layout: nothing to change
        const label = c.current && slide.manual ? `${c.label}: back to the ${name} layout` : c.label
        return (
          <button key={c.layout} type="button" disabled={active} aria-pressed={active} data-testid={`layout-choice-${c.layout}`} aria-label={active ? `${c.label} (current layout)` : `Use the ${label} layout`}
            onClick={() => apply('Change layout', (d) => C.relayout(d, slide.id, c.layout))}
            className={`block w-full text-left rounded-xl p-1.5 ${active ? 'border-2 border-foreground cursor-default' : 'border border-border hover:border-primary'}`}>
            <SlideCanvas slide={c.preview} theme={theme} aspect={doc.aspectRatio} width={290} />
            <div className="flex items-center justify-between gap-2 mt-1.5 px-1 text-sm">
              <span className="font-medium">{label}</span>
              {active ? <span className="text-[10px] font-bold text-slate-600">Current</span> : c.own ? <span className="text-[10px] font-bold text-primary bg-primary/10 rounded-full px-1.5 py-0.5">{name} layout</span> : null}
            </div>
          </button>
        )
      })}
      {choices.length === 1 && !slide.manual && <p className="text-xs text-slate-500">The words on this slide fit no other layout without losing some of them.</p>}
      {slide.manual && <p className="text-xs text-amber-700">You arranged this slide by hand. Choosing a layout draws it again in {name} with its words and picture, and replaces your own arrangement (Undo brings it back).</p>}
      {ownList}
    </div>
  )
}
