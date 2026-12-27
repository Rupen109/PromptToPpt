'use client'

import { LanguageSelect } from '@/components/layout/LanguageSelect'
import { AlertTriangle, BarChart3, Clapperboard, FileSpreadsheet, FileText, Link2, Loader2, Mail, NotebookPen, Paperclip, Presentation, Rocket, Send, Sparkles, Table, Wrench, X, type LucideIcon } from '@prompttoppt/ui/icons'
import React, { useEffect, useLayoutEffect, useRef, useState, type RefObject, useSyncExternalStore } from 'react'
import { ApiError } from '@prompttoppt/api-client'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { DEFAULT_LANGUAGE, editorStartUrl, getDeckLanguage, onDeckLanguageChange } from '@/lib/language'

export const QUICK_PROMPTS: [LucideIcon, string, string][] = [
  [Rocket, '$8.5M Series A Pitch', 'Series A pitch deck for a B2B AI operations startup raising $8.5M'],
  [BarChart3, 'Q3 Board Governance', 'Q3 board governance update covering performance, risks and decisions needed'],
  [Wrench, 'GTM Product Launch', 'Go-to-market launch plan for a new B2B SaaS product'],
] as const

const MAX_ATTACHMENTS = 5
const ACCEPT = '.pdf,.docx,.docm,.pptx,.xlsx,.xlsm,.csv,.tsv,.eml,.txt,.md'
const KIND_ICON = { pdf: FileText, pptx: Presentation, docx: FileText, xlsx: FileSpreadsheet, csv: Table, email: Mail, text: NotebookPen, url: Link2, transcript: Clapperboard } as const

/** A source the visitor attached: uploaded + read by the server immediately, so problems are reported while they're still here. */
interface Attachment {
  key: string
  label: string
  kind?: keyof typeof KIND_ICON
  id?: string
  status: 'uploading' | 'ready' | 'error'
  error?: string
}

const STATIC_PLACEHOLDER = "Describe your presentation: topic, audience, goal… or just a topic and we'll suggest directions."
export const EXAMPLES = [
  'A 10-slide pitch deck for my AI note-taking startup, for seed investors',
  'Quarterly business review for the sales team, with revenue and pipeline charts',
  'Go-to-market plan for launching a fitness app in India',
  'Explain how photosynthesis works, for class 8 students',
  'Turn the attached report into a clear board update',
]

/**
 * The empty prompt box "types" example prompts one after another, so a first-time visitor sees what to write. The server renders the plain description (no hydration mismatch); typing
 * starts after the page loads and stops as soon as the person writes something. It writes the placeholder straight into the box and does NOT use component state: it used to set state on
 * every letter, which re-drew the whole hero about 26 times a second for as long as the box was empty (measured 2026-12-10: 1.4 s of processor time in every 3 idle seconds on a phone
 * with a 4x slower processor, against 1 ms with it off). Not animated for people who prefer reduced motion, and not on touch phones (nothing to look at while holding the phone, and
 * a timer that never stops costs battery): they see the plain description.
 */
function useTypedExamples(box: RefObject<HTMLTextAreaElement | null>, active: boolean, examples: readonly string[]) {
  useEffect(() => {
    const el = box.current
    if (!el || !active) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || window.matchMedia?.('(pointer: coarse)').matches) return
    let i = 0, n = 0, dir = 1
    let t: ReturnType<typeof setTimeout>
    const tick = () => {
      const full = examples[i]!
      n += dir
      el.placeholder = `${full.slice(0, n)}|`
      if (dir === 1 && n >= full.length) { dir = -1; t = setTimeout(tick, 1800) }
      else if (dir === -1 && n <= 0) { dir = 1; i = (i + 1) % examples.length; t = setTimeout(tick, 450) }
      else t = setTimeout(tick, dir === 1 ? 38 : 14)
    }
    t = setTimeout(tick, 900)
    return () => { clearTimeout(t); el.placeholder = STATIC_PLACEHOLDER }
  }, [box, active, examples])
}

/** the two way-to-start tabs on a phone: compact pills (the 44 px touch size made the card look heavy) */
const PHONE_TAB = 'max-sm:!h-8 max-sm:!px-3 max-sm:text-[11px]'

/** the attach and link buttons on a phone: a small round 36 px circle with a light edge (not a chunky ink box), drawn inside a 44 px tap area (the
 *  finger-size target, suite 146) so it looks light and is still easy to hit */
const PHONE_TOOL = 'max-sm:!h-11 max-sm:!w-11 max-sm:!px-0 max-sm:!rounded-full max-sm:!border-0 max-sm:!bg-transparent max-sm:!shadow-none max-sm:isolate max-sm:text-slate-700 max-sm:before:absolute max-sm:before:inset-1 max-sm:before:-z-10 max-sm:before:rounded-full max-sm:before:border max-sm:before:border-slate-300 max-sm:before:bg-white max-sm:hover:before:bg-slate-50'

/**
 * The prompt box: type a prompt (or attach files / a link) and the editor starts the deck. Shared by the home hero and the landing pages that start from a prompt
 * (/gemini-ppt-maker, the "Create" links of the topic lists). `freeLine`: what the free plan includes, built from the plan data on the server (null: no line is shown).
 * `initialPrompt` fills the box (the landing page's own starting idea); `examples` are the typed placeholders and `quick` the one-click prompts under the box.
 */
export function PromptBox({ freeLine = null, initialPrompt = '', examples = EXAMPLES, quick = QUICK_PROMPTS }: { freeLine?: string | null; initialPrompt?: string; examples?: readonly string[]; quick?: readonly (readonly [LucideIcon, string, string])[] } = {}) {
  const [prompt, setPrompt] = useState(initialPrompt)
  const [focused, setFocused] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [atts, setAtts] = useState<Attachment[]>([])
  const [linkOpen, setLinkOpen] = useState(false)
  const [link, setLink] = useState('')
  const [drag, setDrag] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const linkInput = useRef<HTMLInputElement>(null)
  const promptInput = useRef<HTMLTextAreaElement>(null)
  // the writing area grows with what is written (its CSS keeps it between its least height and 240 px, past which it scrolls)
  useLayoutEffect(() => {
    const el = promptInput.current
    if (!el) return
    el.style.height = '0px'
    el.style.height = `${el.scrollHeight}px`
  }, [prompt])
  // the examples are typed in English only: on a translated page the box shows the plain description, in that language (lib/site-translate.ts)
  const english = useSyncExternalStore(onDeckLanguageChange, getDeckLanguage, () => DEFAULT_LANGUAGE) === DEFAULT_LANGUAGE
  useTypedExamples(promptInput, prompt === '' && !focused && english, examples) // while the person is in the box their own cursor is the only one
  const uploading = atts.some((a) => a.status === 'uploading')
  const patch = (key: string, p: Partial<Attachment>) => setAtts((cur) => cur.map((a) => (a.key === key ? { ...a, ...p } : a)))
  const room = () => MAX_ATTACHMENTS - atts.length

  async function addFiles(files: File[]) {
    setError(null)
    const take = files.slice(0, Math.max(0, room()))
    if (files.length > take.length) setError(`You can attach up to ${MAX_ATTACHMENTS} sources.`)
    for (const f of take) {
      const key = `${Date.now()}-${Math.random().toString(36).slice(2)}`
      const tooBig = f.size > 15 * 1024 * 1024
      // pictures are read by AI and cost credits, so they need an account: sign in, then add the picture on the home screen
      const isPicture = /\.(jpe?g|png|webp|heic|heif|gif)$/i.test(f.name)
      const refusal = isPicture ? 'Pictures need a free account — sign up, then add it on your home screen' : tooBig ? 'Larger than 15 MB' : null
      setAtts((cur) => [...cur, { key, label: f.name, status: refusal ? 'error' : 'uploading', ...(refusal ? { error: refusal } : {}) }])
      if (refusal) continue
      try {
        const a = await api.addDraftFile(f)
        patch(key, { status: 'ready', id: a.id, kind: a.kind, label: f.name })
      } catch (e) {
        patch(key, { status: 'error', error: e instanceof ApiError ? e.message : 'Could not read that file' })
      }
    }
  }

  async function addLink() {
    const raw = link.trim()
    if (!raw) return
    if (room() <= 0) return setError(`You can attach up to ${MAX_ATTACHMENTS} sources.`)
    const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
    setError(null)
    setLink('')
    const key = `${Date.now()}-${Math.random().toString(36).slice(2)}`
    setAtts((cur) => [...cur, { key, label: url.replace(/^https?:\/\/(www\.)?/i, ''), kind: 'url', status: 'uploading' }])
    try {
      const a = await api.addDraftLink(url)
      patch(key, { status: 'ready', id: a.id, label: a.title || url })
    } catch (e) {
      patch(key, { status: 'error', error: e instanceof ApiError ? e.message : 'Could not read that page' })
    }
  }

  // Store the prompt server-side and hand the editor an opaque id — never put prompt text in a URL.
  async function generate() {
    const ready = atts.filter((a) => a.status === 'ready' && a.id)
    const text = prompt.trim() || (ready.length ? 'Create a presentation from the attached sources' : '')
    if (!text) return setError('Describe your presentation first.')
    if (uploading) return setError('Still reading your attachments — one moment.')
    setBusy(true)
    setError(null)
    try {
      const { id } = await api.createDraft(text, ready.map((a) => a.id!))
      window.location.assign(editorStartUrl(id))
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not start your presentation. Please try again.')
      setBusy(false)
    }
  }

  return (
    <div className="relative max-w-[900px] mx-auto">
      <div className="absolute -top-[15px] left-0 right-0 flex justify-between px-4 sm:px-12 z-10 pointer-events-none">
      </div>
      
      <div className="bg-white border-2 sm:border-4 border-foreground rounded-2xl sm:rounded-3xl shadow-[4px_4px_0px_0px_var(--color-text-primary)] sm:shadow-[8px_8px_0px_0px_var(--color-text-primary)] text-start overflow-hidden">
        <div className="flex gap-2 p-3 sm:p-4 sm:px-6 pt-4 sm:pt-4 bg-slate-50 border-b border-border flex-wrap" role="group" aria-label="Ways to start">
          <Button pill size="sm" variant="softActive" onClick={() => promptInput.current?.focus()} className={PHONE_TAB}><Sparkles aria-hidden size={14} /><span className="sm:hidden">Prompt</span><span className="hidden sm:inline">Prompt to deck</span></Button>
          <Button pill size="sm" variant="soft" onClick={() => fileInput.current?.click()} className={PHONE_TAB}><FileText aria-hidden size={14} /><span className="sm:hidden">PDF, PPT, TXT</span><span className="hidden sm:inline">PDF, PPT &amp; TXT files</span></Button>
        </div>

        <div
          className={`p-3 sm:p-6 bg-slate-50 transition-colors ${drag ? 'bg-highlight/30 outline-dashed outline-2 outline-primary -outline-offset-8' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); void addFiles([...e.dataTransfer.files]) }}
        >
          {/* Attached sources sit ABOVE the prompt card, so you can see exactly what the AI will read */}
          {(atts.length > 0 || linkOpen) && (
            <div className="mb-4">
              {atts.length > 0 && (
                <ul className="flex flex-wrap gap-2" aria-label="Attached sources">
                  {atts.map((a) => (
                    <li key={a.key} className={`inline-flex items-center gap-2 max-w-full sm:max-w-[300px] border max-sm:text-[12px] sm:border-2 ps-3 pe-1.5 py-1 text-xs font-heading font-semibold sm:font-bold ${a.status === 'error' ? 'rounded-xl border-red-300 sm:border-red-600 bg-red-50 text-red-800' : 'rounded-full border-slate-300 sm:border-foreground bg-white text-foreground'}`} title={a.error ?? a.label}>
                      {(() => { const I = a.status === 'uploading' ? Loader2 : a.status === 'error' ? AlertTriangle : KIND_ICON[a.kind ?? 'text']; return <I aria-hidden size={14} className={`shrink-0 ${a.status === 'uploading' ? 'animate-spin motion-reduce:animate-none' : ''}`} /> })()}
                      <span className="min-w-0"><span className="block truncate">{a.label}</span>{a.status === 'error' && <span className="block font-sans font-normal text-[11px] leading-snug text-red-700">{a.error}</span>}</span>
                      {a.status === 'uploading' && <span className="text-slate-500 font-normal">reading…</span>}
                      <button type="button" aria-label={`Remove ${a.label}`} onClick={() => setAtts((cur) => cur.filter((x) => x.key !== a.key))} className="w-5 h-5 rounded-full hover:bg-slate-200 leading-none shrink-0 grid place-items-center"><X aria-hidden size={12} /></button>
                    </li>
                  ))}
                </ul>
              )}
              {linkOpen && (
                <form className={`flex items-center gap-1 rounded-xl border border-slate-300 sm:border-2 sm:border-foreground bg-white p-1 ps-2.5 transition-colors focus-within:border-primary ${atts.length > 0 ? 'mt-3' : ''}`} onSubmit={(e) => { e.preventDefault(); void addLink() }}>
                  <Link2 aria-hidden size={16} className="shrink-0 text-slate-400" />
                  <input ref={linkInput} value={link} onChange={(e) => setLink(e.target.value)} type="text" inputMode="url" placeholder="Paste a website link, e.g. www.tata.com/newsroom/…" aria-label="Reference website link" className="flex-1 min-w-0 h-9 bg-transparent px-1.5 text-base sm:text-sm placeholder:text-slate-400 focus:outline-none" />
                  <button type="submit" disabled={!link.trim() || room() <= 0} className="h-8 shrink-0 rounded-lg bg-primary px-3 font-heading text-[11px] font-extrabold uppercase tracking-wide text-white hover:bg-primary-hover disabled:bg-slate-200 disabled:text-slate-500">Add link</button>
                  <button type="button" onClick={() => setLinkOpen(false)} aria-label="Close link box" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-foreground"><X aria-hidden size={16} /></button>
                </form>
              )}
            </div>
          )}

          <div className="border border-slate-300 sm:border-foreground rounded-xl sm:rounded-lg p-3 sm:p-4 bg-white shadow-sm transition-colors focus-within:border-primary sm:focus-within:border-foreground">
            {/* <label className="font-heading text-xs font-extrabold text-slate-500 mb-2 block">
              <Settings aria-hidden size={14} className="text-primary me-1 inline" /> CONVERSATIONAL SYNTHESIS PROMPT
            </label> */}
            <textarea
              ref={promptInput}
              className="w-full text-base py-2 border-none bg-transparent font-sans resize-none min-h-[120px] sm:min-h-[96px] max-h-[240px] max-sm:leading-snug text-foreground focus:outline-none"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              maxLength={4000}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              placeholder={STATIC_PLACEHOLDER}
              aria-label="Presentation prompt"
            />
            {/* tools bottom-left, primary action bottom-right */}
            <div className="mt-2 sm:mt-3 flex items-center justify-between gap-2.5 sm:gap-3 flex-wrap">
              <div className="flex items-center gap-2 max-sm:gap-1 max-sm:-ms-1 flex-wrap max-sm:flex-nowrap w-full sm:w-auto">
                <input ref={fileInput} type="file" multiple accept={ACCEPT} className="hidden" aria-label="Attach files" onChange={(e) => { void addFiles([...(e.target.files ?? [])]); e.target.value = '' }} />
                <Button size="sm" variant="white" onClick={() => fileInput.current?.click()} disabled={room() <= 0} title="PDF, Word, PowerPoint, Excel, CSV, email (.eml), text or Markdown" className={PHONE_TOOL}><Paperclip aria-hidden size={14} className="max-sm:w-4 max-sm:h-4" /><span className="sr-only sm:not-sr-only">Attach files</span></Button>
                <Button size="sm" variant="white" onClick={() => { setLinkOpen((v) => !v); setTimeout(() => linkInput.current?.focus(), 0) }} disabled={room() <= 0} className={PHONE_TOOL}><Link2 aria-hidden size={14} className="max-sm:w-4 max-sm:h-4" /><span className="sr-only sm:not-sr-only">Add website link</span></Button>
                <LanguageSelect variant="chip" />
              </div>
              <button type="button" onClick={generate} disabled={uploading || busy} aria-label="Generate Presentation" title={uploading ? 'Reading your files…' : 'Generate presentation'} className="sm:ms-auto max-sm:inline-flex max-sm:w-full max-sm:justify-center max-sm:gap-2 max-sm:rounded-xl max-sm:h-11 max-sm:shadow-[2px_2px_0_0_#181b25] sm:grid sm:h-12 sm:w-12 shrink-0 items-center place-items-center rounded-full border-2 border-foreground bg-primary text-white sm:shadow-[3px_4px_0_0_#181b25] transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-[4px_6px_0_0_#181b25] hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:translate-y-0.5 disabled:opacity-60 disabled:pointer-events-none">
                <span aria-hidden className="sm:hidden font-heading font-extrabold text-[13px] uppercase tracking-wide">Create deck</span>
                {busy || uploading ? <Loader2 aria-hidden size={20} className="animate-spin max-sm:w-4 max-sm:h-4" /> : <Send aria-hidden size={20} className="-ms-0.5 mt-0.5 max-sm:w-4 max-sm:h-4" />}
              </button>
            </div>
          </div>

          {error && <p role="alert" className="mt-4 text-sm font-bold text-red-700">{error}</p>}

          {freeLine && <p data-testid="free-plan-line" className="mt-3 sm:mt-4 flex items-start gap-2 text-[13px] leading-snug sm:text-sm font-semibold sm:font-bold text-slate-600 sm:text-slate-700"><Sparkles aria-hidden size={16} className="mt-px shrink-0 text-primary" />{freeLine}</p>}

          {/* phones: one row that slides sideways (three stacked chips took a screen of their own); wider screens: one wrapped line after the label */}
          <div className="mt-4 sm:mt-6 sm:flex sm:gap-3 sm:items-center sm:flex-wrap">
            <span className="block mb-2 sm:mb-0 font-heading text-[11px] sm:text-xs font-extrabold text-slate-500 tracking-wide">QUICK TEMPLATES:</span>
            <div className="flex gap-2 sm:gap-3 sm:flex-wrap max-sm:overflow-x-auto max-sm:snap-x max-sm:scroll-px-3 max-sm:-mx-3 max-sm:px-3 max-sm:pb-1 max-sm:[scrollbar-width:none] max-sm:[&::-webkit-scrollbar]:hidden">
              {quick.map(([Icon, label, text]) => (
                <Button key={label} pill size="xs" variant="soft" onClick={() => setPrompt(text)} className="!normal-case !tracking-normal shrink-0 snap-start max-sm:bg-white max-sm:!border max-sm:!border-slate-200 max-sm:!h-8 max-sm:!px-3 max-sm:text-[11px]"><Icon aria-hidden size={14} />{label}</Button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
