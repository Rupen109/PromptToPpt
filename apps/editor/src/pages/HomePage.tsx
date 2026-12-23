import { Clapperboard, FileSpreadsheet, FileText, Globe, Image as ImageIcon, LayoutTemplate, Link2, Mail, Mic, NotebookPen, Paperclip, PencilRuler, Presentation, Send, Sparkles, Table, X, type LucideIcon } from '@prompttoppt/ui/icons'
import { useEffect, useRef, useState, type ClipboardEvent, type DragEvent, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { MORPH_TEMPLATES } from '@prompttoppt/theme/morph-templates'
import { ApiError, type PresentationSummary, type SourceSummary } from '@prompttoppt/api-client'
import { DECK_PROMPT_LIMIT, OFFERED_DECK_LANGUAGES, deckPromptTooLong } from '@prompttoppt/validation'
import { SourcesDialog, isYouTubeLink } from '@/components/SourcesDialog'
import { StartFromMenu } from '@/components/StartFromMenu'
import { FileTemplatePicker, asPending, uploadDesign } from '@/components/FileTemplatePicker'
import { RemixFileDialog } from '@/components/RemixFileDialog'
import { useEntitlements } from '@/lib/entitlements'
import { api } from '@/lib/api'
import { MaintenanceBanner } from '@/lib/flags'
import { uploadProblem, uploadRoute, uploadSource } from '@/lib/source-upload'
import { DeckThumb } from '@/components/DeckThumb'
import { Sidebar } from '@/components/Sidebar'
import { clearPending, setPendingDesignFiles, setPendingFileTemplate, setPendingLanguage, setPendingMorphTemplate, setPendingPrompt, setPendingSources, type PendingFileTemplate } from '@/lib/pending-prompt'

const MAX_SOURCES = 10
const FILE_TYPES = /\.(pdf|pptx|docx|docm|xlsx|xlsm|csv|tsv|eml|txt|md|markdown|jpe?g|png|webp|srt|vtt|mp3|m4a|wav|ogg|flac|aac|mp4|mov|webm)$/i
/** old Office formats and Outlook's .msg are recognised only to say what to do instead */
const OLD_FORMATS: Record<string, string> = { doc: 'Old .doc files are not supported — open it in Word and save as .docx.', xls: 'Old .xls files are not supported — open it in Excel and save as .xlsx (or CSV).', ppt: 'Old .ppt files are not supported — open it in PowerPoint and save as .pptx.', avi: 'AVI video is not supported — export it as MP4, or just the audio as MP3 or M4A.', mkv: 'MKV video is not supported — export it as MP4, or just the audio as MP3 or M4A.', wmv: 'WMV video is not supported — export it as MP4, or just the audio as MP3 or M4A.', opus: 'Opus files are not supported — export the audio as MP3, M4A or OGG.', msg: 'Outlook .msg files are not supported — save the email as .eml, or paste its text.', heic: 'iPhone HEIC photos are not supported — in Photos choose Share → Save as JPG, then add that.', heif: 'iPhone HEIF photos are not supported — in Photos choose Share → Save as JPG, then add that.', gif: 'GIF files are not supported — add a JPG or PNG (a screenshot of the GIF works).', svg: 'SVG drawings are not supported — export it as PNG or take a screenshot.' }
const SOURCE_ICON: Record<SourceSummary['type'], LucideIcon> = { transcript: Clapperboard, image: ImageIcon, url: Link2, pdf: FileText, pptx: Presentation, text: NotebookPen, docx: FileText, xlsx: FileSpreadsheet, csv: Table, email: Mail }
const EXAMPLES = [
  'Make a deck on Chandrayaan-3 and India’s moon mission',
  'Pitch deck for a specialty coffee startup',
  'Quarterly business review for the sales team',
  'Explain how photosynthesis works, for class 8',
  'Go-to-market plan for launching a fitness app',
]
const IDEAS = ['Startup pitch deck', 'Quarterly business review', 'Lesson plan', 'Marketing plan']

/** The placeholder "types" example prompts, one after another, while the box is empty (static when the user prefers reduced motion). */
function useTypedExamples(active: boolean) {
  const [text, setText] = useState(EXAMPLES[0]!)
  useEffect(() => {
    if (!active || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    let i = 0, n = 0, dir = 1
    let t: ReturnType<typeof setTimeout>
    const tick = () => {
      const full = EXAMPLES[i]!
      n += dir
      setText(n === 0 ? '' : full.slice(0, n))
      if (dir === 1 && n >= full.length) { dir = -1; t = setTimeout(tick, 1800) }
      else if (dir === -1 && n <= 0) { dir = 1; i = (i + 1) % EXAMPLES.length; t = setTimeout(tick, 450) }
      else t = setTimeout(tick, dir === 1 ? 42 : 16)
    }
    t = setTimeout(tick, 700)
    return () => clearTimeout(t)
  }, [active])
  return text
}

const hostOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return u } }

export function HomePage() {
  const [prompt, setPrompt] = useState('')
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  /** `/?morphTemplate=<id>` (the website's "Use this template"): the deck will be built from this Morph template */
  const morphTpl = MORPH_TEMPLATES.find((t) => t.id === params.get('morphTemplate')) ?? null
  const [sources, setSources] = useState<SourceSummary[]>([])
  const { ent, upgrade } = useEntitlements()
  /** "Use a file's design": the uploaded design the new deck will be made in (its look, fonts and layouts) */
  const [fileTpl, setFileTpl] = useState<PendingFileTemplate | null>(null)
  const [picker, setPicker] = useState(false)
  const [remixFile, setRemixFile] = useState(false)
  const [designBusy, setDesignBusy] = useState<string | null>(null)
  /** the .pptx files attached as sources this visit, by source id: "Use its design too" uploads the same file as a design */
  const pptxFiles = useRef(new Map<string, File>())
  const [pptxIds, setPptxIds] = useState<string[]>([])
  const LOCKED = "Building a presentation in your own file's design is available on Pro, Gold and Premium."
  const openRemixFile = () => { if (ent?.plan.id === 'starter') return upgrade.show('Remixing a presentation is available on Pro, Gold and Premium.'); setRemixFile(true) }
  const openPicker = () => { if (ent && !ent.features.templateFromFile) return upgrade.show(LOCKED); setPicker(true) }
  const [dialog, setDialog] = useState(false)
  /** a pasted YouTube link opens the dialog on the transcript tab with the link filled in */
  const [ytLink, setYtLink] = useState<string | null>(null)
  /** language of the deck: English unless changed; '' = detect it from what is typed */
  const [language, setLanguage] = useState('en')
  /** attachments the server is still checking: shown as normal chips (no spinner), settled in the background */
  const [pending, setPending] = useState<{ key: string; label: string; icon: LucideIcon; note?: string }[]>([])
  const aborts = useRef(new Map<string, AbortController>())
  const [attachError, setAttachError] = useState<string | null>(null)
  /** said when a paste was too long for the box and became a source instead */
  const [pasteNote, setPasteNote] = useState<string | null>(null)
  const sourcesRef = useRef<SourceSummary[]>([])
  const jobs = useRef(new Set<Promise<boolean>>())
  const cancelled = useRef(new Set<string>())
  const submitting = useRef(false)
  const typed = useTypedExamples(prompt === '')
  const box = useRef<HTMLTextAreaElement>(null)
  const keep = (next: SourceSummary[]) => { sourcesRef.current = next; setSources(next) }
  const [decks, setDecks] = useState<PresentationSummary[] | null>(null)
  useEffect(() => {
    api.listPresentations().then(setDecks).catch(() => setDecks([]))
  }, [])

  /** Checks a link or file on the server in the background. The chip is there at once; it becomes the page title when done and is dropped (with a message) if the check fails. */
  function attach(label: string, icon: LucideIcon, run: (note: (t: string) => void, signal: AbortSignal) => Promise<SourceSummary>) {
    if (sourcesRef.current.length + pending.length >= MAX_SOURCES) return setAttachError(`You can attach up to ${MAX_SOURCES} sources.`)
    setAttachError(null)
    const key = crypto.randomUUID()
    setPending((p) => [...p, { key, label, icon }])
    const ac = new AbortController()
    aborts.current.set(key, ac)
    const job = run((note) => setPending((p) => p.map((x) => (x.key === key ? { ...x, note } : x))), ac.signal)
      .then((s) => {
        if (cancelled.current.has(key)) { if (!s.reused) void api.deleteSource(s.id); return true } // removed by the user while it was being checked: nothing to wait for or report (a source they had before is kept)
        if (!sourcesRef.current.some((x) => x.id === s.id)) keep([...sourcesRef.current, s])
        return true
      })
      .catch((e) => {
        if (cancelled.current.has(key)) return true
        setAttachError(`${label}: ${e instanceof ApiError ? e.message : 'could not be added. Please try again.'}`)
        return false
      })
      .finally(() => { aborts.current.delete(key); setPending((p) => p.filter((x) => x.key !== key)); jobs.current.delete(job) })
    jobs.current.add(job)
  }
  function attachFile(f: File) {
    const old = OLD_FORMATS[/\.([a-z0-9]+)$/i.exec(f.name)?.[1]?.toLowerCase() ?? '']
    if (old) return setAttachError(old)
    if (!FILE_TYPES.test(f.name)) return setAttachError(`${f.name}: use a PDF, Word (.docx), PowerPoint (.pptx), Excel (.xlsx), CSV, email (.eml), text/Markdown file, a JPG / PNG picture, or an audio / video recording.`)
    const tooBig = uploadProblem(f)
    if (tooBig) return setAttachError(`${f.name}: ${tooBig}`) // the server's own limit, checked before anything is sent
    const route = uploadRoute(f)
    const video = /\.(mp4|mov|webm)$/i.test(f.name)
    // a picture is read by AI (4 credits), a short recording transcribed (6 credits per 4 MB), a video or long recording prepared in the background (3 credits per minute); refunded if it fails
    const icon = route === 'image' ? ImageIcon : route !== 'file' ? (video ? Clapperboard : Mic) : /\.(docx|docm)$/i.test(f.name) ? FileText : /\.(xlsx|xlsm)$/i.test(f.name) ? FileSpreadsheet : /\.(csv|tsv)$/i.test(f.name) ? Table : /\.eml$/i.test(f.name) ? Mail : /\.pptx$/i.test(f.name) ? Presentation : FileText
    attach(f.name, icon, async (note, signal) => {
      const s = await uploadSource(f, { onNote: note, signal })
      if (/\.pptx$/i.test(f.name)) { pptxFiles.current.set(s.id, f); setPptxIds((x) => [...x, s.id]) }
      if (/\.pdf$/i.test(f.name)) pptxFiles.current.set(s.id, f) // (a PDF's design can be asked for in words too: the create screen sends it to "Use a file's design")
      return s
    })
  }
  /** one click on an attached .pptx: the same file also becomes the design (the source flow is untouched) */
  async function designToo(s: SourceSummary) {
    const f = pptxFiles.current.get(s.id)
    if (!f) return
    if (ent && !ent.features.templateFromFile) return upgrade.show(LOCKED)
    setDesignBusy(s.id); setAttachError(null)
    const r = await uploadDesign(f, upgrade.show)
    setDesignBusy(null)
    if (r.ok) setFileTpl(asPending(r.summary)); else setAttachError(r.message)
  }
  /** A pasted file, or a paste that is nothing but web links, becomes an attachment instead of text in the box. Other text pastes normally. */
  function onPaste(e: ClipboardEvent<HTMLTextAreaElement>) {
    const files = [...e.clipboardData.files]
    if (files.length) { e.preventDefault(); files.forEach(attachFile); return }
    const pasted = e.clipboardData.getData('text')
    // text that cannot fit in the box is NEVER cut off: it becomes a source, which is read in full (and costs less than a long prompt)
    const el = e.currentTarget
    if (prompt.length - (el.selectionEnd - el.selectionStart) + pasted.length > DECK_PROMPT_LIMIT && pasted.trim().length >= 20) {
      e.preventDefault()
      setAttachError(null)
      setPasteNote(deckPromptTooLong(pasted.length))
      attach('Pasted text', NotebookPen, () => api.addTextSource(pasted, 'Pasted text'))
      return
    }
    const parts = pasted.trim().split(/\s+/).filter(Boolean)
    if (parts.length === 1 && isYouTubeLink(parts[0]!)) { e.preventDefault(); setYtLink(parts[0]!); setDialog(true); return }
    if (parts.length > 0 && parts.length <= MAX_SOURCES && parts.every((u) => /^https?:\/\/\S+$/i.test(u))) {
      e.preventDefault()
      parts.forEach((u) => attach(hostOf(u), Link2, () => api.addUrlSource(u)))
    }
  }
  const hasFiles = (e: DragEvent) => [...e.dataTransfer.types].includes('Files')

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (submitting.current) return
    submitting.current = true
    try {
      // attachments still being checked finish quietly first, so they are sent with the prompt; if one failed the message stays on screen
      if (jobs.current.size) { const ok = await Promise.all([...jobs.current]); if (ok.includes(false)) return }
      const list = sourcesRef.current
      const text = prompt.trim()
      if (!text && !fileTpl) return // attachments alone don't start a deck: the user says what it should be about (a chosen design may stand alone: the person then adds the data in the editor)
      clearPending() // a new request must never inherit a previous run's job/sources
      setPendingPrompt(text || `New presentation in the design of ${fileTpl!.name}`)
      setPendingFileTemplate(fileTpl ? { ...fileTpl, preferManual: !text } : null)
      setPendingSources(list.map((s) => s.id))
      setPendingDesignFiles(new Map(list.flatMap((s) => { const f = pptxFiles.current.get(s.id); return f ? [[s.id, f] as const] : [] })))
      setPendingLanguage(language)
      setPendingMorphTemplate(morphTpl?.id ?? null) // picked on the website's template pages: the creation screen starts on it
      navigate(morphTpl ? `/create?morphTemplate=${encodeURIComponent(morphTpl.id)}` : '/create')
    } finally {
      submitting.current = false
    }
  }

  return (
    <div className="flex min-h-screen pt-14 lg:pt-0">
      <Sidebar />
      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-10 pb-12 lg:pb-16">
        <MaintenanceBanner />
        <div className="max-w-[860px] mx-auto mt-8 sm:mt-14 lg:mt-20">
          {/* the two ways to start, visible at once: AI builds it, or you build it yourself */}
          <div className="flex justify-center mb-6">
            <div role="group" aria-label="How do you want to start?" className="inline-flex p-1 rounded-full bg-white ring-1 ring-black/10 shadow-sm text-[13px] min-[400px]:text-sm font-semibold whitespace-nowrap">
              <span aria-current="true" className="inline-flex items-center gap-1.5 px-3 min-[400px]:px-4 h-9 pointer-coarse:h-11 rounded-full bg-primary text-white"><Sparkles aria-hidden size={16} />Create with AI</span>
              <Link to="/scratch" data-testid="home-scratch-top" className="inline-flex items-center gap-1.5 px-3 min-[400px]:px-4 h-9 pointer-coarse:h-11 rounded-full text-slate-700 hover:bg-slate-100"><PencilRuler aria-hidden size={16} />Create from scratch</Link>
            </div>
          </div>
          <h1 className="font-heading font-extrabold text-2xl sm:text-4xl text-center text-foreground tracking-tight">What will you present today?</h1>
          <p className="text-center text-slate-500 mt-2 text-sm sm:text-base">Describe it, add a link or a file, and we’ll build the deck.</p>
          <form
            onSubmit={submit}
            onDragOver={(e) => hasFiles(e) && e.preventDefault()}
            onDrop={(e) => { if (hasFiles(e)) { e.preventDefault(); [...e.dataTransfer.files].forEach(attachFile) } }}
            className="mt-6 sm:mt-8 bg-white rounded-3xl ring-1 ring-black/10 shadow-[0_10px_40px_-14px_rgba(30,64,200,0.35)] transition focus-within:ring-2 focus-within:ring-primary/50 focus-within:shadow-[0_14px_50px_-14px_rgba(30,64,200,0.5)]"
          >
            <textarea
              ref={box}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onPaste={onPaste}
              maxLength={DECK_PROMPT_LIMIT}
              placeholder={typed ? `${typed}|` : '|'}
              aria-label="Presentation prompt"
              className="block w-full h-28 sm:h-32 resize-none bg-transparent rounded-t-3xl px-5 sm:px-7 pt-5 sm:pt-6 text-base sm:text-[17px] leading-relaxed text-foreground placeholder:text-slate-400 focus:outline-none"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void submit(e)
              }}
            />
            {/* what the deck will be built from — the chosen design, a Morph template, attached files and links — only when there is something */}
            {(fileTpl || morphTpl || sources.length > 0 || pending.length > 0) && (
              <div className="flex flex-wrap items-center gap-2 px-4 sm:px-6 pb-3" aria-label="Attached sources">
                {morphTpl && (
                  <span data-testid="home-morph-template" className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 text-slate-800 pl-2.5 pr-1 py-1 text-xs max-w-[240px] !bg-primary/10 !text-primary">
                    <Sparkles aria-hidden size={14} className="shrink-0" /><span className="truncate">Morph template: <b>{morphTpl.name}</b> · {morphTpl.scenes.length} slides</span>
                    <button type="button" aria-label="Remove the template" onClick={() => { params.delete('morphTemplate'); setParams(params, { replace: true }) }} className="grid h-5 w-5 place-items-center rounded-full hover:bg-primary/20"><X aria-hidden size={13} /></button>
                  </span>
                )}
                {fileTpl && (
                  <span data-testid="home-file-template" className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 text-slate-800 pl-2.5 pr-1 py-1 text-xs max-w-[240px] !max-w-full flex-wrap !bg-primary/10 !text-slate-800">
                    <LayoutTemplate aria-hidden size={14} className="shrink-0 text-primary" />
                    <span>Design: <b className="break-all">{fileTpl.name}</b> · {fileTpl.slideCount} slide{fileTpl.slideCount === 1 ? '' : 's'}</span>
                    {fileTpl.fontsReplaced.length > 0 && <span className="text-amber-700" data-testid="home-file-template-fonts">fonts replaced: {fileTpl.fontsReplaced.map((f) => `${f.original} → ${f.mapped}`).join(', ')}</span>}
                    <button type="button" aria-label="Remove the design" data-testid="home-file-template-remove" onClick={() => setFileTpl(null)} className="grid h-5 w-5 place-items-center rounded-full hover:bg-primary/20"><X aria-hidden size={13} /></button>
                  </span>
                )}
                {sources.map((s) => (
                  <span key={s.id} title={s.title} className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 text-slate-800 pl-2.5 pr-1 py-1 text-xs max-w-[240px]">
                    {(() => { const I = SOURCE_ICON[s.type]; return <I aria-hidden size={14} className="shrink-0 text-slate-500" /> })()}
                    <span className="truncate">{s.title}</span>
                    {pptxIds.includes(s.id) && !morphTpl && !fileTpl && <button type="button" data-testid="use-design-too" disabled={designBusy === s.id} onClick={() => void designToo(s)} className="rounded-full bg-primary text-white px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap disabled:opacity-60">{designBusy === s.id ? 'Reading…' : 'Use its design too'}</button>}
                    <button type="button" aria-label={`Remove ${s.title}`} onClick={() => { keep(sourcesRef.current.filter((x) => x.id !== s.id)); if (!s.reused) void api.deleteSource(s.id) }} className="grid h-5 w-5 place-items-center rounded-full hover:bg-slate-200"><X aria-hidden size={13} /></button>
                  </span>
                ))}
                {pending.map((c) => (
                  <span key={c.key} title={c.label} className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 text-slate-800 pl-2.5 pr-1 py-1 text-xs max-w-[240px]">
                    <c.icon aria-hidden size={14} className="shrink-0 text-slate-500" />
                    <span className="truncate">{c.label}</span>
                    {c.note && <span className="text-slate-500 whitespace-nowrap" role="status">{c.note}</span>}
                    <button type="button" aria-label={`Remove ${c.label}`} onClick={() => { cancelled.current.add(c.key); aborts.current.get(c.key)?.abort(); setPending((p) => p.filter((x) => x.key !== c.key)) }} className="grid h-5 w-5 place-items-center rounded-full hover:bg-slate-200"><X aria-hidden size={13} /></button>
                  </span>
                ))}
              </div>
            )}
            {/* one quiet bar: add sources · how the deck starts · language · create */}
            <div className="flex items-center gap-2 border-t border-slate-100 px-3 sm:px-4 py-2.5 sm:py-3">
              {/* a phone: one row of small round controls (labels went to two rows); their names stay for screen readers */}
              <div className="flex min-w-0 flex-1 flex-wrap max-sm:flex-nowrap items-center gap-2 max-sm:gap-1.5">
                <button type="button" onClick={() => setDialog(true)} title="Add a PDF, Word, PowerPoint or Excel file, a web page, a YouTube video, a recording or notes"
                  className="inline-flex h-10 max-sm:h-9 max-sm:w-9 max-sm:justify-center max-sm:px-0 max-sm:rounded-full shrink-0 items-center gap-2 rounded-xl border border-border bg-white px-3 text-sm font-medium text-slate-700 hover:border-slate-400 transition">
                  <Paperclip aria-hidden size={16} className="shrink-0" /><span className="max-sm:sr-only">Add files or links</span>
                </button>
                <StartFromMenu
                  value={morphTpl ? 'morph' : fileTpl ? 'design' : 'prompt'}
                  name={morphTpl?.name ?? fileTpl?.name}
                  designLocked={!!ent && !ent.features.templateFromFile}
                  remixLocked={ent?.plan.id === 'starter'}
                  designUnavailable={morphTpl ? 'Not available together with a Morph template.' : null}
                  onPrompt={() => { setFileTpl(null); if (morphTpl) { params.delete('morphTemplate'); setParams(params, { replace: true }) } }}
                  onDesign={openPicker}
                  onRemix={openRemixFile}
                />
                <label className="inline-flex h-10 max-sm:h-9 max-sm:rounded-full max-sm:pl-2.5 min-w-0 items-center gap-1.5 rounded-xl border border-border bg-white pl-3 pr-1 text-sm text-slate-700 hover:border-slate-400 transition" title="The language the deck is written in">
                  <Globe aria-hidden size={16} className="shrink-0" />
                  <select value={language} onChange={(e) => setLanguage(e.target.value)} aria-label="Deck language" className="bg-transparent py-1 sm:pointer-coarse:py-2.5 pr-1 text-sm font-medium focus:outline-none max-w-[140px] max-sm:max-w-[104px] min-w-0">
                    <option value="">Auto-detect language</option>
                    {OFFERED_DECK_LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name === l.native ? l.name : `${l.name} — ${l.native}`}</option>)}
                  </select>
                </label>
              </div>
              <button
                type="submit"
                disabled={!prompt.trim() && !fileTpl}
                aria-label="Create Presentation"
                title={!prompt.trim() && !fileTpl ? 'Type what your presentation should be about' : 'Create Presentation'}
                className="shrink-0 grid h-11 w-11 max-sm:h-10 max-sm:w-10 place-items-center rounded-full bg-primary text-white shadow-sm hover:brightness-110 transition disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none disabled:cursor-not-allowed"
              >
                <Send size={20} strokeWidth={2} aria-hidden />
              </button>
            </div>
            {fileTpl && !prompt.trim() && <p className="px-5 sm:px-7 pb-4 -mt-1 text-sm text-slate-500">Your new presentation keeps this file&apos;s colours, fonts and layouts. Describe the new content above, or press Create to add it yourself in the editor.</p>}
            {(sources.length + pending.length > 0 && !prompt.trim() && !fileTpl) && <p className="px-5 sm:px-7 pb-4 -mt-1 text-sm text-slate-500">Add a line about what the presentation should be — then press Create.</p>}
            {prompt.length > DECK_PROMPT_LIMIT * 0.8 && (
              <p aria-live="polite" data-testid="prompt-count" className={`px-5 sm:px-7 pb-4 -mt-1 text-xs ${prompt.length >= DECK_PROMPT_LIMIT ? 'text-red-700 font-medium' : 'text-slate-500'}`}>
                {prompt.length.toLocaleString('en')} / {DECK_PROMPT_LIMIT.toLocaleString('en')} characters{prompt.length >= DECK_PROMPT_LIMIT ? ' — that is as much as one prompt holds. Attach the rest as a source (Add files or links → Paste text).' : ' · longer text belongs in a source, not the prompt'}
              </p>
            )}
            {pasteNote && <p role="status" data-testid="paste-note" className="px-5 sm:px-7 pb-4 -mt-1 text-sm text-slate-700">{pasteNote} <button type="button" onClick={() => setPasteNote(null)} className="underline">Got it</button></p>}
            {attachError && <p role="alert" className="px-5 sm:px-7 pb-4 -mt-1 text-sm font-medium text-red-700">{attachError}</p>}
          </form>
          <div className="mt-4 flex flex-wrap justify-center gap-2 max-sm:flex-nowrap max-sm:justify-start max-sm:overflow-x-auto max-sm:snap-x max-sm:-mx-4 max-sm:px-4 max-sm:scroll-px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Ideas to start from">
            {IDEAS.map((idea) => <button key={idea} type="button" onClick={() => { setPrompt((p) => p || `${idea} on `); box.current?.focus() }} className="shrink-0 snap-start rounded-full border border-border bg-white px-3.5 py-1.5 max-sm:px-3 text-sm max-sm:text-[13px] text-slate-600 hover:border-primary/50 hover:text-primary transition">{idea}</button>)}
          </div>
          <p className="mt-5 text-center text-sm text-slate-500">Prefer to build it yourself? <Link to="/scratch" data-testid="home-scratch" className="text-primary font-semibold hover:underline">Create from scratch</Link></p>
        </div>

        <div className="max-w-[960px] mx-auto mt-10 sm:mt-14">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h2 className="text-[15px] font-semibold">Recent presentations</h2>
            <Link to="/created" className="text-sm text-primary">View all</Link>
          </div>
          {decks && decks.length === 0 ? (
            <p className="py-16 text-center text-slate-500">No presentations yet. Your decks will appear here.</p>
          ) : (
            <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 pt-6">
              {(decks ?? []).map((d) => (
                <li key={d.id} className="min-w-0">
                  <Link to={`/edit/${d.id}`} className="block bg-white border border-border rounded-xl p-5 hover:shadow-md transition">
                    <DeckThumb deck={d} />
                    <div className="font-semibold truncate">{d.title}</div>
                    <div className="text-xs text-slate-500 mt-1">Updated {new Date(d.updatedAt).toLocaleDateString()}</div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
      {remixFile && <RemixFileDialog onClose={() => setRemixFile(false)} />}
      {picker && <FileTemplatePicker onPick={(t) => { setFileTpl(t); setPicker(false) }} onClose={() => setPicker(false)} />}
      {dialog && <SourcesDialog count={sources.length} language={language} {...(ytLink ? { initialTab: 'youtube' as const, initialUrl: ytLink } : {})} onAdd={(s, f) => { if (f && /\.pptx$/i.test(f.name)) { pptxFiles.current.set(s.id, f); setPptxIds((x) => [...x, s.id]) } keep(sourcesRef.current.some((x) => x.id === s.id) ? sourcesRef.current : [...sourcesRef.current, s]) }} onClose={() => { setDialog(false); setYtLink(null) }} />}
    </div>
  )
}
