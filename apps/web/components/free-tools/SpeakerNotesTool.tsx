'use client'

import { useEffect, useRef, useState } from 'react'
import type { FreeSpeakerNotes, PresentationSummary } from '@prompttoppt/api-client'
import { Check, Copy, Download, FilePlus2, Timer } from '@prompttoppt/ui/icons'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useViewer } from '@/components/layout/AuthActions'
import { api } from '@/lib/api'
import { EDITOR_URL } from '@/lib/env'
import { openInEditor, toolError } from '@/lib/free-tools'
import { chosenDeckLanguage } from '@/lib/language'
import { downloadText, fileNameOf, formatSeconds, notesText, withSpeakerNotes } from '@/lib/slide-text'
import { SlidesInput, type SlidesSource } from './SlidesInput'
import { useToolRuns } from './ToolRuns'

/** the API's limits (services/api free-tools/speaker-notes.ts): 30 slides a run, 1,500 characters a slide, 300 about the talk */
const MAX_SLIDES = 30
const LENGTHS = [['short', 'Short', '35–60 words'], ['normal', 'Normal', '70–110 words'], ['detailed', 'Detailed', '130–180 words']] as const
const TONES = [['conversational', 'Conversational'], ['professional', 'Professional'], ['academic', 'Academic'], ['persuasive', 'Persuasive'], ['inspiring', 'Inspiring']] as const
const FIELD = 'w-full rounded-xl border-2 border-foreground bg-white px-4 py-3 text-sm font-medium text-foreground placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-primary'
const LINK = 'inline-flex items-center gap-1.5 font-heading font-extrabold text-sm text-primary hover:underline disabled:opacity-40 disabled:no-underline'

/**
 * AI speaker notes generator: slides (pasted or a .pptx / PDF) → what to say on each slide, with a time for each. Copy, download, make a designed deck from the slides
 * and notes, or (signed in) write the notes into one of the person's own decks (their own save route, as a new version they can undo from Version history).
 */
export function SpeakerNotesTool() {
  const count = useToolRuns()
  const [source, setSource] = useState<SlidesSource | null>(null)
  const [length, setLength] = useState<string>('normal')
  const [tone, setTone] = useState<string>('conversational')
  const [context, setContext] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [out, setOut] = useState<(FreeSpeakerNotes & { used: SlidesSource }) | null>(null)
  const viewer = useViewer()

  const slides = source?.slides.slice(0, MAX_SLIDES) ?? []
  async function run() {
    if (!source || slides.length === 0) return setError('Add your slides first: paste their text or upload the file.')
    setBusy(true); setError(null)
    try {
      const language = chosenDeckLanguage()
      const r = await api.freeSpeakerNotes({ slides, length: length as 'normal', tone, ...(source.title ? { title: source.title } : {}), ...(context.trim() ? { context: context.trim() } : {}), ...(language ? { language } : {}) })
      setOut({ ...r, used: { ...source, slides } })
      count('run')
    } catch (e) { setError(toolError(e, 'Something went wrong. Please try again.')) }
    finally { setBusy(false) }
  }

  return (
    <div className="flex flex-col gap-6 text-start">
      <Card tone="white" radius="3xl" shadow="md" border hover={false} className="p-5 md:p-7" wrapperClassName="h-auto">
        <form onSubmit={(e) => { e.preventDefault(); if (!busy) void run() }} className="flex flex-col gap-5">
          <SlidesInput idPrefix="notes" onChange={(s) => { setSource(s); setError(null) }} />
          {source && source.slides.length > MAX_SLIDES && <p role="status" className="text-sm font-bold text-foreground">Your deck has {source.slides.length} slides with text: notes are written for the first {MAX_SLIDES}. Run it again with the rest.</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <fieldset>
              <legend className="text-xs font-heading font-extrabold uppercase text-foreground">Length of each note</legend>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {LENGTHS.map(([v, label, hint]) => (
                  <label key={v} className={`cursor-pointer rounded-xl border-2 border-foreground px-2 py-2 text-center ${length === v ? 'bg-secondary' : 'bg-white hover:bg-[#f8f9fc]'}`}>
                    <input type="radio" name="length" value={v} checked={length === v} onChange={() => setLength(v)} className="sr-only" />
                    <span className="block font-heading font-extrabold text-sm text-foreground">{label}</span>
                    <span className="block text-[11px] font-medium text-[#475569]">{hint}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="flex flex-col gap-2 text-xs font-heading font-extrabold uppercase text-foreground">Tone
              <select value={tone} onChange={(e) => setTone(e.target.value)} className={FIELD}>{TONES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            </label>
          </div>
          <label className="flex flex-col gap-2 text-xs font-heading font-extrabold uppercase text-foreground">About the talk (optional)
            <input value={context} onChange={(e) => setContext(e.target.value)} maxLength={300} placeholder="e.g. a 10-minute class presentation for first-year students" className={FIELD} />
          </label>
          <Button type="submit" variant="accent" size="lg" arrow disabled={busy || slides.length === 0} className="self-start">{busy ? 'Writing your speaker notes…' : 'Write speaker notes'}</Button>
        </form>
        <p className="mt-3 text-xs font-medium text-[#64748b]">
          {viewer
            ? 'You are signed in: this uses your credits (a few for every started 10 slides), shown with the result.'
            : 'Free, no sign-up: a few runs a day, up to 30 slides each. Notes are written in the language of your slides, or in the language you pick at the top of the page.'}
        </p>
        {error && <p role="alert" className="mt-4 text-sm font-bold text-red-700">{error}</p>}
      </Card>
      {out && <NotesResult out={out} signedIn={!!viewer} />}
    </div>
  )
}

function NotesResult({ out, signedIn }: { out: FreeSpeakerNotes & { used: SlidesSource }; signedIn: boolean }) {
  const count = useToolRuns()
  const [withSlides, setWithSlides] = useState(true)
  const [copied, setCopied] = useState<number | 'all' | null>(null)
  const [opening, setOpening] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const title = out.used.title || 'Speaker notes'
  const all = () => notesText(out.used.slides, out.notes, withSlides)
  const top = useRef<HTMLDivElement>(null)
  useEffect(() => { top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, [out])

  async function copy(what: number | 'all', text: string) {
    try { await navigator.clipboard.writeText(text); count('use'); setCopied(what); setTimeout(() => setCopied(null), 2000) } catch { setError('Your browser blocked copying. Use Download instead.') }
  }
  async function toDeck() {
    setOpening(true); setError(null); count('use')
    try { await openInEditor(`Create a presentation with exactly ${out.notes.length} slides from the attached slides${out.used.title ? ` ("${out.used.title}")` : ''}. Keep each slide's points, and use the speaker notes given for each slide as that slide's speaker notes.`, [out.attachmentId]) }
    catch (e) { setError(toolError(e, 'Could not open the editor. Please try again.')); setOpening(false) }
  }

  return (
    <div ref={top} className="scroll-mt-24">
    <Card tone="white" radius="3xl" shadow="md" border hover={false} className="p-5 md:p-7" wrapperClassName="h-auto">
      <h2 className="font-heading font-extrabold text-2xl text-foreground">Your speaker notes</h2>
      <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-foreground"><Timer aria-hidden size={16} />About {formatSeconds(out.totalSeconds)} to say, at {out.wordsPerMinute} words a minute · {out.notes.length} slide{out.notes.length === 1 ? '' : 's'}{out.credits ? ` · ${out.credits} credits` : ''}</p>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        <button type="button" onClick={() => void copy('all', all())} className={LINK}>{copied === 'all' ? <><Check aria-hidden size={15} />Copied</> : <><Copy aria-hidden size={15} />Copy all</>}</button>
        <button type="button" onClick={() => downloadText(all(), fileNameOf(title, 'speaker-notes'))} className={LINK}><Download aria-hidden size={15} />Download .txt</button>
        <label className="flex items-center gap-2 text-sm font-bold text-foreground"><input type="checkbox" checked={withSlides} onChange={(e) => setWithSlides(e.target.checked)} />Include slide text</label>
      </div>
      <ol className="mt-5 flex flex-col gap-4" aria-label="Speaker notes by slide">
        {out.notes.map((x) => {
          const s = out.used.slides.find((y) => y.n === x.slide)
          return (
            <li key={x.slide} className="list-none flex gap-4">
              <span className="shrink-0 w-8 h-8 rounded-lg bg-secondary border-2 border-foreground flex items-center justify-center font-heading font-extrabold text-sm">{x.slide}</span>
              <div className="min-w-0 flex-1">
                {s && <p className="text-xs font-bold uppercase text-[#64748b] truncate">{s.text.split('\n')[0]}</p>}
                <p className="mt-1 text-sm leading-6 font-medium text-[#334155]">{x.text}</p>
                <div className="mt-1 flex items-center gap-4 text-xs font-medium text-[#64748b]">
                  <span>About {formatSeconds(x.seconds)}</span>
                  <button type="button" onClick={() => void copy(x.slide, x.text)} className="font-heading font-extrabold text-primary hover:underline">{copied === x.slide ? 'Copied' : 'Copy'}</button>
                </div>
              </div>
            </li>
          )
        })}
      </ol>
      <div className="mt-7 flex flex-col gap-3">
        <div><Button variant="accent" size="lg" arrow disabled={opening} onClick={() => void toDeck()}>{opening ? 'Opening the editor…' : 'Make a designed deck from these slides'}</Button></div>
        {signedIn && <AddToDeck notes={out.notes} />}
      </div>
      {error && <p role="alert" className="mt-4 text-sm font-bold text-red-700">{error}</p>}
      <p className="mt-3 text-xs font-medium text-[#64748b]">Free to start. Your slides and notes are kept for one hour for the editor, then removed if you don’t continue.</p>
    </Card>
    </div>
  )
}

/** signed in: write the notes into one of the person's own decks (note for slide n → the deck's n-th slide), saved as a new version */
function AddToDeck({ notes }: { notes: FreeSpeakerNotes['notes'] }) {
  const count = useToolRuns()
  const [decks, setDecks] = useState<PresentationSummary[] | null>(null)
  const [pick, setPick] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<{ id: string; title: string; written: number; skipped: number[] } | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function load() {
    setError(null)
    try { const d = await api.listPresentations(); setDecks(d); setPick(d[0]?.id ?? '') } catch (e) { setError(toolError(e, 'Could not load your decks.')) }
  }
  async function add() {
    if (!pick) return
    setBusy(true); setError(null)
    try {
      const p = await api.getPresentation(pick)
      const r = withSpeakerNotes(p.document.slides, notes)
      if (!r.written) throw new Error('none')
      await api.savePresentation(p.id, p.revision, { ...p.document, slides: r.slides }, true)
      setDone({ id: p.id, title: p.title, written: r.written, skipped: r.skipped })
      count('use')
    } catch (e) { setError(e instanceof Error && e.message === 'none' ? 'That deck has fewer slides than the first note: pick another deck.' : toolError(e, 'Could not add the notes. Please try again.')) }
    finally { setBusy(false) }
  }

  if (done) return (
    <p role="status" className="text-sm font-bold text-foreground">
      Notes added to {done.written} slide{done.written === 1 ? '' : 's'} of “{done.title}”{done.skipped.length ? ` (the deck has no slide ${done.skipped.join(', ')})` : ''}. The previous notes are in Version history.{' '}
      <a href={`${EDITOR_URL}/edit/${encodeURIComponent(done.id)}`} className="text-primary underline">Open the deck</a>
    </p>
  )
  if (!decks) return <div><button type="button" onClick={() => void load()} className={LINK}><FilePlus2 aria-hidden size={15} />Add these notes to one of my decks</button>{error && <p role="alert" className="mt-2 text-sm font-bold text-red-700">{error}</p>}</div>
  return (
    <div className="flex flex-col gap-2">
      {decks.length === 0 ? <p className="text-sm font-medium text-[#475569]">You have no decks yet. Use “Make a designed deck” above.</p> : (
        <div className="flex flex-col sm:flex-row gap-3">
          <label className="sr-only" htmlFor="notes-deck">Deck to add the notes to</label>
          <select id="notes-deck" value={pick} onChange={(e) => setPick(e.target.value)} className={`${FIELD} sm:max-w-sm`}>{decks.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}</select>
          <Button variant="primary" size="md" disabled={busy || !pick} onClick={() => void add()}>{busy ? 'Adding…' : 'Add notes'}</Button>
        </div>
      )}
      <p className="text-xs font-medium text-[#64748b]">The note for slide 1 goes on the deck’s first slide, and so on. Each slide’s old note is replaced; the deck keeps the old version in Version history.</p>
      {error && <p role="alert" className="text-sm font-bold text-red-700">{error}</p>}
    </div>
  )
}
