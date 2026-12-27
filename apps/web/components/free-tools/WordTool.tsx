'use client'

import { useRef, useState } from 'react'
import type { FreeWordOutline } from '@prompttoppt/api-client'
import { FileText } from '@prompttoppt/ui/icons'
import { Card } from '@/components/ui/Card'
import { api } from '@/lib/api'
import { openInEditor, outlineToPrompt, toolError } from '@/lib/free-tools'
import { OutlineResult } from './OutlineResult'
import { useToolRuns } from './ToolRuns'

const MAX_MB = 10

/**
 * Word to PPT: the visitor picks a .docx; the server reads it (no AI) and returns an outline made from its own headings, shown and editable here for free.
 * "Make slides" opens the editor with the outline and the whole document (text and tables) as the source.
 */
export function WordTool() {
  const count = useToolRuns()
  const input = useRef<HTMLInputElement>(null)
  const [name, setName] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [out, setOut] = useState<FreeWordOutline | null>(null)

  async function pick(f: File | undefined) {
    setOut(null); setError(null)
    if (!f) return
    if (/\.(doc|rtf|odt|pages)$/i.test(f.name)) return setError('That is an older or other document type. Open it in Word (or Google Docs) and save it as a .docx file, then choose that.')
    if (!/\.(docx|docm)$/i.test(f.name)) return setError('Choose a Word document (.docx).')
    if (f.size > MAX_MB * 1024 * 1024) return setError(`That file is larger than ${MAX_MB} MB. Save a copy with smaller pictures, or sign up free to use files up to 15 MB.`)
    setName(f.name); setBusy(true)
    try { setOut(await api.freeWord(f)); count('run') } catch (e) { setError(toolError(e, 'Could not read that document. Please try again.')) } finally { setBusy(false) }
  }

  const meta = out && `${out.sections} section${out.sections === 1 ? '' : 's'} · ${out.words.toLocaleString('en-US')} words${out.tables ? ` · ${out.tables} table${out.tables === 1 ? '' : 's'}` : ''}`
  return (
    <div className="flex flex-col gap-6 text-start">
      <Card tone="white" radius="3xl" shadow="md" border hover={false} className="p-5 md:p-7" wrapperClassName="h-auto">
        <button type="button" disabled={busy} onClick={() => input.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void pick(e.dataTransfer.files[0]) }}
          className="w-full rounded-2xl border-2 border-dashed border-foreground bg-[#f8f9fc] px-6 py-10 text-center hover:bg-[#f0f4f8] focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-60">
          <FileText aria-hidden size={28} className="mx-auto text-primary" />
          <span className="mt-2 block font-heading font-extrabold text-lg text-foreground">{busy ? `Reading ${name}…` : name ?? 'Drop your Word document here, or click to choose'}</span>
          <span className="mt-1 block text-sm font-medium text-[#64748b]">.docx · up to {MAX_MB} MB · no sign-up</span>
        </button>
        <input ref={input} type="file" accept=".docx,.docm,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="sr-only" aria-label="Choose a Word document" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = '' }} />
        {busy && <p role="status" className="mt-3 text-sm font-medium text-[#475569]">Reading the headings, lists and tables…</p>}
        {error && <p role="alert" className="mt-4 text-sm font-bold text-red-700">{error}</p>}
        <p className="mt-4 text-xs font-medium text-[#64748b]">The outline below is made from your document’s own headings, with no AI. The document is kept for one hour so the editor can use it, then removed if you don’t continue.</p>
      </Card>
      {out && (
        <OutlineResult
          out={out} onChange={(o) => setOut({ ...out, ...o })}
          before={<p className="mt-1 text-xs font-medium text-[#64748b]">{meta}{out.more ? ` · ${out.more} more section${out.more === 1 ? '' : 's'} not shown here: the deck can still use them` : ''}{out.structured ? '' : ' · no headings found, so each paragraph became a slide (add Heading 1 styles in Word for a better outline)'}</p>}
          toDeck={(o) => openInEditor(outlineToPrompt(o, 'Use the attached Word document as the source: keep its facts, names, numbers and tables exactly.'), [out.attachmentId])}
          deckLabel="Make slides from this document" note="Free to start, no credit card. Change the outline first if you like: the deck follows it, and AI writes each slide from your whole document."
        />
      )}
    </div>
  )
}
