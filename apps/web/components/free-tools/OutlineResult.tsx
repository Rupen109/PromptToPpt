'use client'

import { useState, type ReactNode } from 'react'
import type { FreeOutline } from '@prompttoppt/api-client'
import { ArrowDown, ArrowUp, Check, Copy, Download, Pencil, Plus, RotateCw, Trash2 } from '@prompttoppt/ui/icons'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { toolError } from '@/lib/free-tools'
import { useToolRuns } from './ToolRuns'

/** the outline as plain text (copy and download use the same words) */
export const outlineText = (o: FreeOutline) => `${o.title}\n\n${o.slides.map((s, i) => `${i + 1}. ${s.title}\n${s.points.map((p) => `   - ${p}`).join('\n')}`).join('\n\n')}`
const MAX_SLIDES = 14 // (the most the tools' outlines have, free-tools/prompts.ts)
const FIELD = 'w-full rounded-lg border-2 border-[#cbd5e1] bg-white px-3 py-2 text-sm font-medium text-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-primary'

/**
 * The outline every AI free tool returns (outline generator, script to slides, PDF to presentation): read it, change it (titles, points, order, slides added or
 * removed), copy or download it, ask again, and turn THIS version (with the changes) into the full deck. `before` is what the tool shows above the slides (a PDF's summary).
 */
export function OutlineResult({ out, onChange, toDeck, deckLabel, note, onAgain, again, before, toolError: refused }: {
  out: FreeOutline; onChange: (o: FreeOutline) => void
  /** opens the editor with the outline as it is now */
  toDeck: (o: FreeOutline) => Promise<void>; deckLabel: string; note: string
  /** a new outline for the same input (absent where asking again would not differ) */
  onAgain?: () => void; again?: boolean; before?: ReactNode
  /** the tool's own error while this result is on screen (a refused "Try again" is shown here, where the visitor clicked) */
  toolError?: string | null
}) {
  const count = useToolRuns()
  const [editing, setEditing] = useState(false)
  const [copied, setCopied] = useState(false)
  const [opening, setOpening] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const clean = (o: FreeOutline): FreeOutline => ({ title: o.title.trim() || 'Presentation', slides: o.slides.map((s) => ({ title: s.title.trim(), points: s.points.map((p) => p.trim()).filter(Boolean) })).filter((s) => s.title || s.points.length) })
  const setSlide = (i: number, s: FreeOutline['slides'][number]) => onChange({ ...out, slides: out.slides.map((x, k) => (k === i ? s : x)) })
  const move = (i: number, to: number) => { if (to < 0 || to >= out.slides.length) return; const n = [...out.slides]; const [s] = n.splice(i, 1); n.splice(to, 0, s!); onChange({ ...out, slides: n }) }
  const remove = (i: number) => onChange({ ...out, slides: out.slides.filter((_, k) => k !== i) })
  const add = () => onChange({ ...out, slides: [...out.slides, { title: '', points: [''] }] })

  async function copy() {
    try { await navigator.clipboard.writeText(outlineText(clean(out))); count('use'); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { setError('Your browser blocked copying. Use Download instead.') }
  }
  function download() {
    const o = clean(out)
    const url = URL.createObjectURL(new Blob([outlineText(o)], { type: 'text/plain;charset=utf-8' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: `${o.title.replace(/[^\p{L}\p{N}\- ]+/gu, '').trim().slice(0, 60) || 'outline'}.txt` })
    a.click(); count('use'); setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }
  async function deck() {
    const o = clean(out)
    if (o.slides.length < 1) return setError('Add at least one slide first.')
    onChange(o); setEditing(false); setOpening(true); setError(null)
    count('use')
    try { await toDeck(o) } catch (e) { setError(toolError(e, 'Could not open the editor. Please try again.')); setOpening(false) }
  }

  const link = 'inline-flex items-center gap-1.5 font-heading font-extrabold text-sm text-primary hover:underline disabled:opacity-40 disabled:no-underline'
  const icon = 'rounded-lg p-1.5 hover:bg-[#f1f5f9] disabled:opacity-30'
  return (
    <Card tone="white" radius="3xl" shadow="md" border hover={false} className="p-5 md:p-7" wrapperClassName="h-auto">
      {editing
        ? <input value={out.title} onChange={(e) => onChange({ ...out, title: e.target.value })} maxLength={140} aria-label="Presentation title" className={`${FIELD} font-heading font-extrabold text-xl`} />
        : <h2 className="font-heading font-extrabold text-2xl text-foreground">{out.title}</h2>}
      {before}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        <button type="button" onClick={() => setEditing((e) => !e)} aria-pressed={editing} className={link}>{editing ? <><Check aria-hidden size={15} />Done editing</> : <><Pencil aria-hidden size={15} />Edit outline</>}</button>
        <button type="button" onClick={() => void copy()} className={link}>{copied ? <><Check aria-hidden size={15} />Copied</> : <><Copy aria-hidden size={15} />Copy</>}</button>
        <button type="button" onClick={download} className={link}><Download aria-hidden size={15} />Download .txt</button>
        {onAgain && <button type="button" onClick={onAgain} disabled={again} className={link}><RotateCw aria-hidden size={15} />{again ? 'Writing a new one…' : 'Try again'}</button>}
      </div>
      {refused && <p role="alert" className="mt-3 text-sm font-bold text-red-700">{refused}</p>}
      <ol className="mt-5 flex flex-col gap-4" aria-label="Slides">
        {out.slides.map((s, i) => (
          <li key={i} className="list-none flex gap-4">
            <span className="shrink-0 w-8 h-8 rounded-lg bg-secondary border-2 border-foreground flex items-center justify-center font-heading font-extrabold text-sm">{i + 1}</span>
            {editing ? (
              <div className="flex-1 min-w-0 flex flex-col gap-2">
                <div className="flex items-center gap-1">
                  <input value={s.title} onChange={(e) => setSlide(i, { ...s, title: e.target.value })} maxLength={120} placeholder="Slide title" aria-label={`Slide ${i + 1} title`} className={`${FIELD} font-bold`} />
                  <button type="button" className={icon} onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`Move slide ${i + 1} up`}><ArrowUp aria-hidden size={16} /></button>
                  <button type="button" className={icon} onClick={() => move(i, i + 1)} disabled={i === out.slides.length - 1} aria-label={`Move slide ${i + 1} down`}><ArrowDown aria-hidden size={16} /></button>
                  <button type="button" className={`${icon} hover:bg-[#fee2e2]`} onClick={() => remove(i)} disabled={out.slides.length <= 1} aria-label={`Delete slide ${i + 1}`}><Trash2 aria-hidden size={16} /></button>
                </div>
                <textarea value={s.points.join('\n')} onChange={(e) => setSlide(i, { ...s, points: e.target.value.split('\n').slice(0, 6) })} rows={Math.max(2, s.points.length)} placeholder="One point per line" aria-label={`Slide ${i + 1} points, one per line`} className={`${FIELD} leading-6`} />
              </div>
            ) : (
              <div><h3 className="font-heading font-extrabold text-base text-foreground">{s.title}</h3>
                <ul className="mt-1 list-disc pl-5 text-sm leading-6 font-medium text-[#475569]">{s.points.map((p, j) => <li key={j}>{p}</li>)}</ul></div>
            )}
          </li>
        ))}
      </ol>
      {editing && out.slides.length < MAX_SLIDES && <button type="button" onClick={add} className={`${link} mt-4`}><Plus aria-hidden size={15} />Add a slide</button>}
      <div className="mt-7"><Button variant="accent" size="lg" arrow disabled={opening} onClick={() => void deck()}>{opening ? 'Opening the editor…' : deckLabel}</Button></div>
      {error && <p role="alert" className="mt-4 text-sm font-bold text-red-700">{error}</p>}
      <p className="mt-3 text-xs font-medium text-[#64748b]">{note}</p>
    </Card>
  )
}
