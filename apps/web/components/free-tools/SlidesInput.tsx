'use client'

import { useMemo, useRef, useState } from 'react'
import type { FreeReadSlides, FreeSlideText } from '@prompttoppt/api-client'
import { ClipboardPaste, FileUp } from '@prompttoppt/ui/icons'
import { api } from '@/lib/api'
import { toolError } from '@/lib/free-tools'
import { splitSlides } from '@/lib/slide-text'

/** what the tools read: the slides, and where they came from (a read file keeps its title and its one-hour hand-off id) */
export interface SlidesSource { slides: FreeSlideText[]; title: string; file: FreeReadSlides | null }
type Tab = 'paste' | 'file'
const FIELD = 'w-full rounded-xl border-2 border-foreground bg-white px-4 py-3 text-sm font-medium text-foreground placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-primary'
/** the readers' own limits (services/api source-limits): a PowerPoint up to 15 MB, a PDF up to 10 MB */
const MAX_MB = { pptx: 15, pdf: 10 }

/**
 * The slides a text AI free tool works on: pasted slide text (split into slides as it is typed: lib/slide-text.ts) or a .pptx / PDF of slides read on our server
 * (read-slides, no AI). `paste` false = upload only (the summarizer). Calls `onChange` with the slides found, or null while there are none.
 */
export function SlidesInput({ onChange, paste = true, maxSlideChars = 1500, idPrefix }: { onChange: (s: SlidesSource | null) => void; paste?: boolean; maxSlideChars?: number; idPrefix: string }) {
  const [tab, setTab] = useState<Tab>(paste ? 'paste' : 'file')
  const [text, setText] = useState('')
  const [file, setFile] = useState<FreeReadSlides | null>(null)
  const [name, setName] = useState('')
  const [reading, setReading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const pasted = useMemo(() => splitSlides(text, maxSlideChars), [text, maxSlideChars])

  function typed(t: string) {
    setText(t)
    const s = splitSlides(t, maxSlideChars)
    onChange(s.length ? { slides: s, title: '', file: null } : null)
  }
  async function pick(f: File | undefined) {
    setError(null)
    if (!f) return
    const kind = /\.pptx$/i.test(f.name) ? 'pptx' : /\.pdf$/i.test(f.name) ? 'pdf' : null
    if (!kind) return setError(/\.ppt$/i.test(f.name) ? 'Old .ppt files cannot be read: open it in PowerPoint and save it as .pptx.' : 'Choose a PowerPoint file (.pptx) or a PDF of your slides.')
    if (f.size > MAX_MB[kind] * 1024 * 1024) return setError(`That file is larger than ${MAX_MB[kind]} MB. Save a copy with smaller pictures and try again.`)
    setReading(true); setName(f.name); setFile(null); onChange(null)
    try {
      const r = await api.freeReadSlides(f)
      setFile(r); onChange({ slides: r.slides, title: r.title, file: r })
    } catch (e) { setError(toolError(e, 'Could not read that file. Please try again, or paste the text of your slides.')) }
    finally { setReading(false) }
  }
  function switchTo(t: Tab) {
    setTab(t); setError(null)
    onChange(t === 'paste' ? (pasted.length ? { slides: pasted, title: '', file: null } : null) : file ? { slides: file.slides, title: file.title, file } : null)
  }

  const tabClass = (t: Tab) => `inline-flex items-center gap-2 rounded-xl border-2 border-foreground px-4 h-11 font-heading font-extrabold text-sm ${tab === t ? 'bg-foreground text-white' : 'bg-white text-foreground hover:bg-[#f8f9fc]'}`
  return (
    <div>
      {paste && (
        <div role="tablist" aria-label="How to give your slides" className="flex flex-wrap gap-3">
          <button type="button" role="tab" id={`${idPrefix}-tab-paste`} aria-controls={`${idPrefix}-panel`} aria-selected={tab === 'paste'} className={tabClass('paste')} onClick={() => switchTo('paste')}><ClipboardPaste aria-hidden size={16} />Paste slide text</button>
          <button type="button" role="tab" id={`${idPrefix}-tab-file`} aria-controls={`${idPrefix}-panel`} aria-selected={tab === 'file'} className={tabClass('file')} onClick={() => switchTo('file')}><FileUp aria-hidden size={16} />Upload .pptx or PDF</button>
        </div>
      )}
      <div id={`${idPrefix}-panel`} role={paste ? 'tabpanel' : undefined} aria-labelledby={paste ? `${idPrefix}-tab-${tab}` : undefined} className={paste ? 'mt-4' : ''}>
        {tab === 'paste' ? (
          <div className="flex flex-col gap-2">
            <label htmlFor={`${idPrefix}-text`} className="text-xs font-heading font-extrabold uppercase text-foreground">Your slides</label>
            <textarea id={`${idPrefix}-text`} aria-describedby={`${idPrefix}-hint`} value={text} onChange={(e) => typed(e.target.value)} rows={8} maxLength={60_000} placeholder={'Slide 1: Why we switched to UPI\nCash handling cost us time every day\n\nSlide 2: What changed in three months\nFaster checkout, fewer errors at closing'} className={`${FIELD} leading-6`} />
            <p id={`${idPrefix}-hint`} className="text-xs font-medium text-[#64748b]">{pasted.length ? `${pasted.length} slide${pasted.length === 1 ? '' : 's'} found. ` : ''}Start each slide with “Slide 1”, “Slide 2”… or leave an empty line between slides.</p>
          </div>
        ) : (
          <>
            <button type="button" onClick={() => input.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void pick(e.dataTransfer.files[0]) }}
              className="w-full rounded-2xl border-2 border-dashed border-foreground bg-[#f8f9fc] px-6 py-8 text-center hover:bg-[#f0f4f8] focus:outline-none focus:ring-2 focus:ring-primary">
              <span className="block font-heading font-extrabold text-lg text-foreground">{reading ? `Reading ${name}…` : file ? name : 'Drop your .pptx or PDF here, or click to choose'}</span>
              <span className="mt-1 block text-sm font-medium text-[#64748b]">{file
                ? `${file.slides.length} slide${file.slides.length === 1 ? '' : 's'} with text read${file.withNotes ? ` · ${file.withNotes} already had speaker notes` : ''}`
                : `PowerPoint up to ${MAX_MB.pptx} MB, PDF up to ${MAX_MB.pdf} MB · the words on each slide are read`}</span>
            </button>
            <input ref={input} type="file" accept=".pptx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation" className="sr-only" aria-label="Choose a PowerPoint or PDF file" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = '' }} />
          </>
        )}
      </div>
      {error && <p role="alert" className="mt-3 text-sm font-bold text-red-700">{error}</p>}
    </div>
  )
}
