'use client'

import { useEffect, useRef, useState } from 'react'
import type { FreePptSummary } from '@prompttoppt/api-client'
import { Check, Copy, Download } from '@prompttoppt/ui/icons'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useViewer } from '@/components/layout/AuthActions'
import { api } from '@/lib/api'
import { openInEditor, toolError } from '@/lib/free-tools'
import { chosenDeckLanguage } from '@/lib/language'
import { downloadText, fileNameOf, firstSlides } from '@/lib/slide-text'
import { SlidesInput, type SlidesSource } from './SlidesInput'
import { useToolRuns } from './ToolRuns'

const LINK = 'inline-flex items-center gap-1.5 font-heading font-extrabold text-sm text-primary hover:underline disabled:opacity-40 disabled:no-underline'
const FIELD = 'rounded-xl border-2 border-foreground bg-white px-3 py-2 text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary'
const SIZES = [4, 5, 6, 8, 10]

/** the summary as plain text (copy and download use the same words) */
export const summaryText = (s: FreePptSummary) =>
  `${s.title}\n\nSummary\n${s.summary}\n\nKey points\n${s.keyPoints.map((k) => `- ${k}`).join('\n')}\n\nSlide by slide\n${s.slides.map((x) => `Slide ${x.slide}: ${x.line}`).join('\n')}`
/** a shorter deck: about a third of the slides read, from 4 to 10 */
const shorterSize = (read: number) => SIZES.reduce((best, n) => (Math.abs(n - read / 3) < Math.abs(best - read / 3) ? n : best), 4)

/** PPT summarizer: a .pptx or PDF of slides → key points, a one-paragraph summary and one line per slide; "Make a shorter deck" opens the editor with the summary and the file. */
export function SummaryTool() {
  const count = useToolRuns()
  const [source, setSource] = useState<SlidesSource | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [out, setOut] = useState<(FreePptSummary & { attachmentId: string }) | null>(null)
  const viewer = useViewer()

  async function run() {
    if (!source?.file) return setError('Choose your PowerPoint or PDF first.')
    setBusy(true); setError(null)
    try {
      const language = chosenDeckLanguage()
      const r = await api.freePptSummary({ slides: firstSlides(source.slides), total: source.slides.length, title: source.title, ...(language ? { language } : {}) })
      setOut({ ...r, attachmentId: source.file.attachmentId })
      count('run')
    } catch (e) { setError(toolError(e, 'Something went wrong. Please try again.')) }
    finally { setBusy(false) }
  }

  return (
    <div className="flex flex-col gap-6 text-start">
      <Card tone="white" radius="3xl" shadow="md" border hover={false} className="p-5 md:p-7" wrapperClassName="h-auto">
        <SlidesInput idPrefix="summary" paste={false} maxSlideChars={4000} onChange={(s) => { setSource(s); setOut(null); setError(null) }} />
        <Button variant="accent" size="lg" arrow disabled={busy || !source?.file} onClick={() => void run()} className="mt-5">{busy ? 'Summarizing your slides…' : 'Summarize presentation'}</Button>
        <p className="mt-3 text-xs font-medium text-[#64748b]">
          {viewer ? 'You are signed in: each summary uses a few credits, shown with the result.' : 'Free, no sign-up: a few summaries a day. The first 60 slides (30,000 characters of text) are read.'}
        </p>
        {error && <p role="alert" className="mt-4 text-sm font-bold text-red-700">{error}</p>}
      </Card>
      {out && <SummaryResult out={out} />}
    </div>
  )
}

function SummaryResult({ out }: { out: FreePptSummary & { attachmentId: string } }) {
  const count = useToolRuns()
  const [copied, setCopied] = useState(false)
  const [size, setSize] = useState(() => shorterSize(out.slidesRead))
  const [opening, setOpening] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const top = useRef<HTMLDivElement>(null)
  useEffect(() => { top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, [out])

  async function copy() {
    try { await navigator.clipboard.writeText(summaryText(out)); count('use'); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { setError('Your browser blocked copying. Use Download instead.') }
  }
  async function shorter() {
    setOpening(true); setError(null); count('use')
    const prompt = `Create a shorter presentation of exactly ${size} slides that summarises "${out.title}". Keep its message: ${out.summary}\nCover these key points:\n${out.keyPoints.map((k) => `- ${k}`).join('\n')}\nUse the attached presentation as the source; keep its numbers and names exactly.`
    try { await openInEditor(prompt.length <= 3900 ? prompt : `${prompt.slice(0, 3890)}…`, [out.attachmentId]) }
    catch (e) { setError(toolError(e, 'Could not open the editor. Please upload the file again.')); setOpening(false) }
  }

  return (
    <div ref={top} className="scroll-mt-24">
      <Card tone="white" radius="3xl" shadow="md" border hover={false} className="p-5 md:p-7" wrapperClassName="h-auto">
        <h2 className="font-heading font-extrabold text-2xl text-foreground">{out.title}</h2>
        <p className="mt-1 text-xs font-medium text-[#64748b]">{out.slidesRead} of {out.slidesTotal} slide{out.slidesTotal === 1 ? '' : 's'} with text read{out.truncated ? ' (a long deck: the first part was used)' : ''}{out.credits ? ` · ${out.credits} credits` : ''}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
          <button type="button" onClick={() => void copy()} className={LINK}>{copied ? <><Check aria-hidden size={15} />Copied</> : <><Copy aria-hidden size={15} />Copy summary</>}</button>
          <button type="button" onClick={() => downloadText(summaryText(out), fileNameOf(`${out.title} summary`, 'summary'))} className={LINK}><Download aria-hidden size={15} />Download .txt</button>
        </div>
        <h3 className="mt-6 font-heading font-extrabold text-sm uppercase text-foreground">Summary</h3>
        <p className="mt-2 text-sm leading-6 font-medium text-[#334155]">{out.summary}</p>
        <h3 className="mt-6 font-heading font-extrabold text-sm uppercase text-foreground">Key points</h3>
        <ul className="mt-2 list-disc ps-5 text-sm leading-6 font-medium text-[#475569]">{out.keyPoints.map((k, i) => <li key={i}>{k}</li>)}</ul>
        <h3 className="mt-6 font-heading font-extrabold text-sm uppercase text-foreground">Slide by slide</h3>
        <ol aria-label="Slide by slide" className="mt-2 flex flex-col gap-2">
          {out.slides.map((x) => (
            <li key={x.slide} className="list-none flex gap-3 text-sm leading-6 font-medium text-[#475569]">
              <span className="shrink-0 w-8 font-heading font-extrabold text-foreground">{x.slide}</span><span>{x.line}</span>
            </li>
          ))}
        </ol>
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm font-bold text-foreground">Slides
            <select value={size} onChange={(e) => setSize(Number(e.target.value))} className={FIELD}>{SIZES.map((n) => <option key={n} value={n}>{n}</option>)}</select>
          </label>
          <Button variant="accent" size="lg" arrow disabled={opening} onClick={() => void shorter()}>{opening ? 'Opening the editor…' : 'Make a shorter deck'}</Button>
        </div>
        {error && <p role="alert" className="mt-4 text-sm font-bold text-red-700">{error}</p>}
        <p className="mt-3 text-xs font-medium text-[#64748b]">Free to start. Your file is kept for one hour so the editor can use it, then removed if you don’t continue.</p>
      </Card>
    </div>
  )
}
