'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import type { FreeTextOutline } from '@prompttoppt/api-client'
import { ImageUp, Sparkles, Trash2 } from '@prompttoppt/ui/icons'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useViewer } from '@/components/layout/AuthActions'
import { api } from '@/lib/api'
import { openInEditor, outlineToPrompt, toolError } from '@/lib/free-tools'
import { OCR_DOWNLOAD_MB, OCR_LANGUAGES, defaultOcrLanguage } from '@/lib/pdf-editor/ocr-info'
import { OutlineResult } from './OutlineResult'
import { useToolRuns } from './ToolRuns'

const MAX_PICTURES = 10
const MAX_MB = 8
type Pic = { id: string; file: File; url: string; text: string; state: 'waiting' | 'reading' | 'read' | 'ai' | 'failed'; progress: number; note?: string }

/** the pictures' text as one document: each picture under its own heading (its first short line, which on a photo of a slide is its title) */
export function picturesText(pics: { file: File; text: string }[]): string {
  return pics.filter((p) => p.text.trim()).map((p, i) => {
    const lines = p.text.trim().split('\n')
    const first = lines[0]!.trim()
    const head = first.length <= 80 && !/[.!?]$/.test(first) ? first : `Picture ${i + 1}`
    // each line of a picture is a point of its own (a photo of a slide is a list of short lines); a bullet the reader saw as a symbol is dropped
    const body = (head === first ? lines.slice(1) : lines).map((l) => l.trim().replace(/^[^\p{L}\p{N}"“(]+\s*/u, '')).filter(Boolean).map((l) => `- ${l}`)
    return `## ${head}\n${body.join('\n')}`
  }).join('\n\n')
}

/**
 * Image to PPT: pictures (photos of slides, whiteboards, printed pages, screenshots, infographics) are read IN THE BROWSER with the free text finder (nothing is
 * uploaded, no AI); the visitor checks and edits each picture's words, then gets an outline and "Make slides". Handwriting, charts and diagrams need a vision model:
 * that is "Read with AI", for signed-in people (credits), and a sign-up step for visitors, said plainly on the page.
 */
export function ImageTool() {
  const count = useToolRuns()
  const input = useRef<HTMLInputElement>(null)
  const [pics, setPics] = useState<Pic[]>([])
  const [lang, setLang] = useState(() => (typeof document === 'undefined' ? 'eng' : defaultOcrLanguage(document.documentElement.lang)))
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [out, setOut] = useState<FreeTextOutline | null>(null)
  const viewer = useViewer()
  const queue = useRef(false)

  const patch = (id: string, p: Partial<Pic>) => setPics((xs) => xs.map((x) => (x.id === id ? { ...x, ...p } : x)))
  useEffect(() => () => { for (const p of pics) URL.revokeObjectURL(p.url); void import('@/lib/picture-ocr').then((m) => m.stopPictureOcr()) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // read the waiting pictures one at a time, in the browser
  useEffect(() => {
    const next = pics.find((p) => p.state === 'waiting')
    if (!next || queue.current) return
    queue.current = true
    patch(next.id, { state: 'reading', progress: 0 })
    void (async () => {
      try {
        const { readPictureText } = await import('@/lib/picture-ocr')
        const text = await readPictureText(next.file, lang, (f) => patch(next.id, { progress: f }))
        patch(next.id, { state: 'read', text, progress: 1, ...(text.trim() ? {} : { note: 'No printed words were found in this picture. If it is handwriting, a chart or a diagram, read it with AI.' }) })
      } catch {
        patch(next.id, { state: 'failed', note: 'Could not read this picture in your browser. Try again, or read it with AI.' })
      } finally { queue.current = false; setPics((xs) => [...xs]) }
    })()
  }, [pics, lang])

  function add(files: FileList | File[] | null | undefined) {
    setError(null); setOut(null)
    const list = [...(files ?? [])]
    const room = MAX_PICTURES - pics.length
    const ok: Pic[] = []
    for (const f of list) {
      if (/\.(heic|heif)$/i.test(f.name)) { setError('iPhone HEIC photos cannot be read here. In Photos choose Share, then Save as JPG (or take a screenshot of it), and add that.'); continue }
      if (!/\.(jpe?g|png|webp)$/i.test(f.name)) { setError('Choose JPG, PNG or WebP pictures.'); continue }
      if (f.size > MAX_MB * 1024 * 1024) { setError(`${f.name} is larger than ${MAX_MB} MB. Save a smaller copy and try again.`); continue }
      if (ok.length >= room) { setError(`Up to ${MAX_PICTURES} pictures at a time.`); break }
      ok.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, file: f, url: URL.createObjectURL(f), text: '', state: 'waiting', progress: 0 })
    }
    if (ok.length) setPics((xs) => [...xs, ...ok])
  }
  async function readWithAi(p: Pic) {
    patch(p.id, { state: 'reading', progress: 0.5, note: undefined })
    try {
      const r = await api.freePicture(p.file)
      patch(p.id, { state: 'ai', text: r.text, progress: 1, note: `Read with AI${r.credits ? ` (${r.credits} credits)` : ''}. Check the words; [unclear] marks what could not be read.` })
    } catch (e) { patch(p.id, { state: 'read', progress: 1, note: toolError(e, 'Could not read this picture with AI. Please try again.') }) }
  }
  function remove(p: Pic) { URL.revokeObjectURL(p.url); setPics((xs) => xs.filter((x) => x.id !== p.id)); setOut(null) }
  async function outline() {
    setBusy(true); setError(null); setOut(null)
    try { setOut(await api.freeTextOutline({ text: picturesText(pics), from: 'pictures' })); count('run') }
    catch (e) { setError(toolError(e, 'Could not make the outline. Please try again.')) }
    finally { setBusy(false) }
  }

  const reading = pics.some((p) => p.state === 'waiting' || p.state === 'reading')
  const words = picturesText(pics).length
  return (
    <div className="flex flex-col gap-6 text-start">
      <Card tone="white" radius="3xl" shadow="md" border hover={false} className="p-5 md:p-7" wrapperClassName="h-auto">
        <button type="button" onClick={() => input.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); add(e.dataTransfer.files) }}
          className="w-full rounded-2xl border-2 border-dashed border-foreground bg-[#f8f9fc] px-6 py-10 text-center hover:bg-[#f0f4f8] focus:outline-none focus:ring-2 focus:ring-primary">
          <ImageUp aria-hidden size={28} className="mx-auto text-primary" />
          <span className="mt-2 block font-heading font-extrabold text-lg text-foreground">Drop pictures here, or click to choose</span>
          <span className="mt-1 block text-sm font-medium text-[#64748b]">JPG, PNG or WebP · up to {MAX_PICTURES} pictures, {MAX_MB} MB each · read in your browser</span>
        </button>
        <input ref={input} type="file" multiple accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" className="sr-only" aria-label="Choose pictures" onChange={(e) => { add(e.target.files); e.target.value = '' }} />
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-heading font-extrabold uppercase text-foreground">Language of the text
            <select value={lang} onChange={(e) => setLang(e.target.value)} className="rounded-lg border-2 border-foreground bg-white px-2 py-1 text-sm font-medium normal-case">{OCR_LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}</select>
          </label>
          <span className="text-xs font-medium text-[#64748b]">The first picture downloads the free text finder (about {OCR_DOWNLOAD_MB} MB, once).</span>
        </div>
        {error && <p role="alert" className="mt-4 text-sm font-bold text-red-700">{error}</p>}
        <p className="mt-4 text-xs font-medium text-[#64748b]">
          Printed text is read on your device: the pictures are not uploaded. Handwriting, charts and diagrams need AI:{' '}
          {viewer ? 'use Read with AI on a picture (a few credits each).' : <><Link href="/signup" className="font-bold text-primary underline">sign up free</Link> to read them with AI (a few credits a picture), or use <Link href="/free-tools/notes-to-ppt" className="font-bold text-primary underline">Notes to PPT</Link> for a photo of handwritten notes.</>}
        </p>
      </Card>

      {pics.length > 0 && (
        <Card tone="white" radius="3xl" shadow="md" border hover={false} className="p-5 md:p-7" wrapperClassName="h-auto">
          <h2 className="font-heading font-extrabold text-2xl text-foreground">What it read</h2>
          <ol className="mt-4 flex flex-col gap-5" aria-label="Pictures">
            {pics.map((p, i) => (
              <li key={p.id} className="list-none grid gap-3 sm:grid-cols-[160px_1fr]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={`Picture ${i + 1}: ${p.file.name}`} width={160} height={120} className="h-[120px] w-[160px] rounded-xl border-2 border-foreground object-cover" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="font-heading font-extrabold text-sm text-foreground">Picture {i + 1}</span>
                    {p.state === 'reading' && <span role="status" className="text-xs font-bold text-[#475569]">Reading… {Math.round(p.progress * 100)}%</span>}
                    {p.state === 'waiting' && <span className="text-xs font-medium text-[#64748b]">Waiting</span>}
                    {viewer && (p.state === 'read' || p.state === 'failed') && <button type="button" onClick={() => void readWithAi(p)} className="inline-flex items-center gap-1 font-heading font-extrabold text-xs text-primary hover:underline"><Sparkles aria-hidden size={13} />Read with AI</button>}
                    <button type="button" onClick={() => remove(p)} aria-label={`Remove picture ${i + 1}`} className="ms-auto rounded-lg p-1 hover:bg-[#fee2e2]"><Trash2 aria-hidden size={15} /></button>
                  </div>
                  {p.note && <p className="mt-1 text-xs font-bold text-[#92400e]">{p.note}</p>}
                  <textarea value={p.text} onChange={(e) => patch(p.id, { text: e.target.value })} disabled={p.state === 'waiting' || p.state === 'reading'} rows={5} aria-label={`Text read from picture ${i + 1}`} className="mt-2 w-full rounded-lg border-2 border-[#cbd5e1] bg-white px-3 py-2 text-sm font-medium leading-6 text-foreground focus:border-foreground focus:outline-none" />
                </div>
              </li>
            ))}
          </ol>
          <Button variant="accent" size="lg" arrow disabled={busy || reading || words < 40} onClick={() => void outline()} className="mt-6">{busy ? 'Making the outline…' : reading ? 'Reading the pictures…' : 'Make my slide outline'}</Button>
          {!reading && words > 0 && words < 40 && <p className="mt-2 text-xs font-medium text-[#64748b]">There is very little text so far. Add pictures, type the missing words, or read a picture with AI.</p>}
        </Card>
      )}

      {out && (
        <OutlineResult
          out={out} onChange={(o) => setOut({ ...out, ...o })}
          before={<p className="mt-1 text-xs font-medium text-[#64748b]">From {pics.filter((p) => p.text.trim()).length} picture{pics.length === 1 ? '' : 's'} · {out.words.toLocaleString('en-US')} words · made by code, with no AI</p>}
          toDeck={(o) => openInEditor(outlineToPrompt(o, 'Use the attached text, read from the person’s pictures, as the source: keep its facts and numbers exactly.'), [out.attachmentId])}
          deckLabel="Make slides from my pictures" note="Free to start, no credit card. The text is kept for one hour so the editor can use it; the pictures themselves never left your device unless you used Read with AI."
        />
      )}
    </div>
  )
}
