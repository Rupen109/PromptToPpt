import { CircleCheck, TriangleAlert, Wand2 } from '@prompttoppt/ui/icons'
import { useMemo, useState } from 'react'
import { ATTENTION_TEXT, FIX_TEXT, attentionAction, slideAttention, type Attention, type AttentionAction } from '@prompttoppt/theme'
import type { Presentation } from '@prompttoppt/validation'
import { orderFixes, runAttentionFix } from '@/editor/attention'
import { useDoc } from '@/editor/store'
import { useUi } from '@/editor/ui'
import { notify } from '@/lib/notify'

/**
 * "Needs your attention" under an answer (Edit with AI, pass E): the problems that answer brought into the slides it changed (theme/assist/after-edit.ts), each with
 * "Show" (goes to the slide and selects the object) and, where the fix is certain, a fix button: one undoable step, worked out on the deck as it is NOW. An item the deck no
 * longer has (fixed by hand, by a fix, or its slide removed) shows as fixed, so the list stays true after a reload or later edits.
 */
const FIRST = 5
const keyOf = (a: Attention) => `${a.code}|${a.slideId}|${a.elementId ?? ''}|${a.otherId ?? ''}`

/** still in the deck: the slide exists and the same problem is on it */
function isOpen(doc: Presentation, a: Attention): boolean {
  const s = doc.slides.find((x) => x.id === a.slideId)
  if (!s) return false
  const k = keyOf(a)
  return slideAttention(s, doc.theme, doc.aspectRatio).some((x) => keyOf(x) === k || (x.code === a.code && x.slideId === a.slideId && x.elementId === a.otherId && x.otherId === a.elementId))
}

export function AiAttention({ items: saved }: { items: Attention[] }) {
  // a saved chat is read back as data: only items this editor knows how to say (and fixes it knows) are shown
  const items = useMemo(() => saved.filter((a) => a.code in ATTENTION_TEXT).map((a) => (a.fix && !(a.fix in FIX_TEXT) ? { ...a, fix: undefined } : a)) as Attention[], [saved])
  const doc = useDoc((s) => s.doc)
  const apply = useDoc((s) => s.apply)
  const [all, setAll] = useState(false)
  const live = useMemo(() => (doc ? items.map((a) => ({ a, open: isOpen(doc, a), n: doc.slides.findIndex((s) => s.id === a.slideId) + 1 })) : []), [doc, items])
  if (!doc || !items.length) return null
  const open = live.filter((x) => x.open)
  const fixable = open.filter((x) => x.a.fix && attentionAction(doc, x.a))

  const show = (a: Attention) => {
    const s = useDoc.getState().doc?.slides.find((x) => x.id === a.slideId)
    if (!s) return
    useUi.getState().setActiveSlide(s.id)
    const ids = [a.elementId, a.otherId].filter((id): id is string => !!id && s.elements.some((e) => e.id === id))
    useUi.getState().select(ids)
  }
  const fix = (list: Attention[]) => {
    const now = useDoc.getState().doc
    if (!now) return
    const acts = list.map((a) => attentionAction(now, a)).filter((x): x is AttentionAction => !!x)
    const once = orderFixes(acts)
    if (!once.length) { notify('That has already been fixed.', { key: 'ai-fix' }); return }
    apply(once.length === 1 ? `Fix: ${FIX_TEXT[list[0]!.fix!].toLowerCase()}` : `Fix ${once.length} problems`, (d) => { for (const act of once) runAttentionFix(d, act) })
  }

  if (!open.length) {
    return (
      <p data-testid="ai-attention-clear" className="flex items-center gap-1.5 text-xs text-green-800">
        <CircleCheck aria-hidden size={14} className="shrink-0" />{items.length === 1 ? 'The problem this change caused is fixed.' : `All ${items.length} problems this change caused are fixed.`}
      </p>
    )
  }
  const list = all ? live : live.slice(0, FIRST)
  return (
    <div data-testid="ai-attention" role="group" aria-label="Needs your attention" className="rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs space-y-1.5">
      <p className="flex items-center gap-1.5 font-semibold text-amber-900"><TriangleAlert aria-hidden size={14} className="shrink-0" />Needs your attention</p>
      <ul className="space-y-1">
        {list.map(({ a, open: o, n }) => (
          <li key={keyOf(a)} data-testid="ai-attention-item" data-code={a.code} data-open={o ? 'yes' : 'no'} className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {o ? <span className="text-amber-900">Slide {n}: {ATTENTION_TEXT[a.code]}</span> : <span className="flex items-center gap-1 text-green-800 line-through decoration-green-800/40"><CircleCheck aria-hidden size={12} className="shrink-0" />{n > 0 ? `Slide ${n}: ` : ''}{ATTENTION_TEXT[a.code]}</span>}
            {o && <button type="button" onClick={() => show(a)} className="font-semibold text-amber-900 underline underline-offset-2 hover:no-underline">Show</button>}
            {o && a.fix && fixable.some((x) => x.a === a) && <button type="button" data-testid="ai-attention-fix" onClick={() => fix([a])} className="inline-flex items-center gap-1 rounded-md border border-amber-400 bg-white px-2 py-0.5 font-semibold text-amber-900 hover:bg-amber-100"><Wand2 aria-hidden size={12} />{FIX_TEXT[a.fix]}</button>}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        {live.length > FIRST && <button type="button" onClick={() => setAll((v) => !v)} className="font-semibold text-amber-900 underline underline-offset-2">{all ? 'Show fewer' : `Show all ${live.length}`}</button>}
        {fixable.length > 1 && <button type="button" data-testid="ai-attention-fix-all" onClick={() => fix(fixable.map((x) => x.a))} className="inline-flex items-center gap-1 rounded-md bg-amber-600 px-2 py-0.5 font-semibold text-white hover:bg-amber-700"><Wand2 aria-hidden size={12} />Fix all {fixable.length}</button>}
      </div>
      <p className="text-[11px] text-amber-800">Nothing was changed by this check. A fix is one step you can undo.</p>
    </div>
  )
}
