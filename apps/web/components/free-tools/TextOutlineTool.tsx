'use client'

import { useRef, useState, type FormEvent } from 'react'
import type { FreeTextOutline } from '@prompttoppt/api-client'
import { Camera } from '@prompttoppt/ui/icons'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useViewer } from '@/components/layout/AuthActions'
import { api } from '@/lib/api'
import { openInEditor, outlineToPrompt, toolError } from '@/lib/free-tools'
import { chosenDeckLanguage } from '@/lib/language'
import { OutlineResult } from './OutlineResult'
import { useToolRuns } from './ToolRuns'

const FIELD = 'w-full rounded-xl border-2 border-foreground bg-white px-4 py-3 text-sm font-medium text-foreground placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-primary'
const MAX = 30_000

/**
 * Pasted text → a slide outline (ChatGPT to PPT, Notes to PPT). The server cleans an AI chat answer and outlines it from its own headings and lists by code;
 * notes with no shape get one cheap AI outline (within the free tools' limits). `photo`: Notes to PPT also reads a photo of handwritten notes into the box first.
 */
export function TextOutlineTool({ from, label, placeholder, example, button, busyLabel, source, photo = false }: {
  from: 'chat' | 'notes'; label: string; placeholder: string
  /** a sample the visitor can load to see what the tool does */
  example: string; button: string; busyLabel: string
  /** what the attached text is called in the editor's prompt ("ChatGPT answer", "notes") */
  source: string; photo?: boolean
}) {
  const count = useToolRuns()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [reading, setReading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [out, setOut] = useState<FreeTextOutline | null>(null)
  const pic = useRef<HTMLInputElement>(null)
  const viewer = useViewer()

  async function run(e: FormEvent) {
    e.preventDefault()
    setBusy(true); setError(null); setOut(null)
    const language = chosenDeckLanguage()
    try { setOut(await api.freeTextOutline({ text: text.trim(), from, ...(language ? { language } : {}) })); count('run') }
    catch (err) { setError(toolError(err, 'Something went wrong. Please try again.')) }
    finally { setBusy(false) }
  }
  async function readPhoto(f: File | undefined) {
    if (!f) return
    setError(null); setNote(null)
    if (!/\.(jpe?g|png|webp)$/i.test(f.name)) return setError('Choose a JPG, PNG or WebP photo. On an iPhone, a screenshot of the photo works.')
    if (f.size > 8 * 1024 * 1024) return setError('That photo is larger than 8 MB. Save a smaller copy and try again.')
    setReading(true)
    try {
      const r = await api.freePicture(f)
      setText((t) => `${t.trim() ? `${t.trim()}\n\n` : ''}${r.text}`.slice(0, MAX))
      setNote(`Read from your photo${r.credits ? ` (${r.credits} credits)` : ''}. Check the words below (fix anything marked [unclear]), then make the outline.`)
    } catch (err) { setError(toolError(err, 'Could not read that photo. Please try again, or type the notes.')) }
    finally { setReading(false) }
  }

  return (
    <div className="flex flex-col gap-6 text-start">
      <Card tone="white" radius="3xl" shadow="md" border hover={false} className="p-5 md:p-7" wrapperClassName="h-auto">
        <form onSubmit={run} className="flex flex-col gap-4">
          {photo && (
            <div className="flex flex-wrap items-center gap-3">
              <Button type="button" variant="white" size="md" disabled={reading || busy} onClick={() => pic.current?.click()}><Camera aria-hidden size={16} className="me-2" />{reading ? 'Reading your photo…' : 'Read a photo of my notes'}</Button>
              <input ref={pic} type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" className="sr-only" aria-label="Choose a photo of your notes" onChange={(e) => { void readPhoto(e.target.files?.[0]); e.target.value = '' }} />
              <span className="text-xs font-medium text-[#64748b]">{viewer ? 'Uses a few credits per photo.' : 'Handwriting too: 3 photos a day free, no sign-up.'}</span>
            </div>
          )}
          {note && <p role="status" className="rounded-xl border-2 border-foreground bg-[#fff8e1] px-4 py-2 text-sm font-bold text-foreground">{note}</p>}
          <label className="flex flex-col gap-2 text-xs font-heading font-extrabold uppercase text-foreground">{label}
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={10} maxLength={MAX} placeholder={placeholder} className={`${FIELD} normal-case leading-6`} />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button type="button" onClick={() => { setText(example); setOut(null); setError(null) }} className="font-heading font-extrabold text-sm text-primary hover:underline">Try an example</button>
            <span className="text-xs font-medium text-[#64748b]">{text.length.toLocaleString('en-US')} / {MAX.toLocaleString('en-US')} characters</span>
          </div>
          <Button type="submit" variant="accent" size="lg" arrow disabled={busy || reading || text.trim().length < 40} className="self-start">{busy ? busyLabel : button}</Button>
        </form>
        {error && <p role="alert" className="mt-4 text-sm font-bold text-red-700">{error}</p>}
        <p className="mt-4 text-xs font-medium text-[#64748b]">Paste only text you may use. It is kept for one hour so the editor can use it, then removed if you don’t continue.</p>
      </Card>
      {out && (
        <OutlineResult
          out={out} onChange={(o) => setOut({ ...out, ...o })}
          before={<p className="mt-1 text-xs font-medium text-[#64748b]">{out.words.toLocaleString('en-US')} words · {out.ai ? 'organised by AI, from your words' : out.structured ? 'made from your own headings and lists, with no AI' : 'no headings or lists found, so each paragraph became a slide'}{out.more ? ` · ${out.more} more section${out.more === 1 ? '' : 's'} not shown: the deck can still use them` : ''}</p>}
          toDeck={(o) => openInEditor(outlineToPrompt(o, `Use the attached ${source} as the source: keep its facts, names and numbers exactly.`), [out.attachmentId])}
          deckLabel="Make slides from this outline" note="Free to start, no credit card. Change the outline first if you like: the deck follows it."
        />
      )}
    </div>
  )
}
