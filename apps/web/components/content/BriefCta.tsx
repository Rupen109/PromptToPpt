'use client'

import { useState } from 'react'
import { Sparkles } from '@prompttoppt/ui/icons'
import { openInEditor, toolError } from '@/lib/free-tools'

/** the prompt the editor starts from: our own written text of the story (never the publisher's), and what a briefing for a working team needs */
export const briefPrompt = (title: string, summary: string): string =>
  `Create a short briefing deck of about 6 slides for IT leaders, business analysts, sales teams and executives on this news: "${title}".\nWhat is known: ${summary}\nCover: what happened, the background a non-specialist needs, what it could mean for businesses and IT teams, and questions to ask or next steps. Keep it factual and do not invent figures, dates or quotes.`.slice(0, 3900)

/**
 * The conversion step of a news page: the reader is already here for the story, so the next step is one click: the story becomes a briefing deck in the editor
 * (the draft is stored on our server and the editor picks it up: no text in the address). Same path as the home page's prompt box.
 */
export function BriefCta({ title, summary }: { title: string; summary: string }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function go() {
    setBusy(true)
    setError(null)
    try { await openInEditor(briefPrompt(title, summary)) } catch (e) { setError(toolError(e, 'Could not start your deck. Please try again.')); setBusy(false) }
  }
  return (
    <aside className="mt-14 rounded-3xl border-2 border-foreground bg-[#fffbe6] p-6 md:p-8 shadow-[4px_5px_0_0_#181b25] text-center">
      <p className="font-heading font-extrabold text-2xl text-foreground text-balance">Brief your team on this in minutes</p>
      <p className="mt-2 mx-auto max-w-xl text-sm font-medium text-[#475569]">Turn this story into a ready-to-present briefing deck for your team, your clients or your board. SlidesDone writes and designs it; you edit it and share it.</p>
      <button type="button" onClick={go} disabled={busy} className="mt-5 inline-flex items-center gap-2 rounded-2xl border-2 border-foreground bg-accent px-6 py-3 font-heading font-extrabold text-sm uppercase tracking-wide text-white shadow-[3px_3px_0_0_#181b25] hover:-translate-y-0.5 transition-transform disabled:opacity-60 disabled:cursor-wait">
        <Sparkles aria-hidden size={16} />{busy ? 'Starting your deck…' : 'Create a briefing deck from this story'}
      </button>
      {error && <p role="alert" className="mt-3 text-sm font-bold text-red-700">{error}</p>}
      <p className="mt-3 text-xs font-medium text-[#64748b]">Start free. No design skills needed.</p>
    </aside>
  )
}
