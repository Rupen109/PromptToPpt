'use client'

import { useState } from 'react'
import { ArrowRight } from '@prompttoppt/ui/icons'
import { openInEditor, toolError } from '@/lib/free-tools'
import { DECK_LANGUAGES } from '@prompttoppt/validation/languages'
import { ideaPrompt, TOPIC_TYPE_LABEL, type TopicContext, type TopicIdea } from '@/lib/topic-ideas'
import { useToolRuns } from './ToolRuns'

/**
 * A list of presentation topic ideas, each with its kind, its angle and a "Make this PPT" button that opens the editor with the topic (and who it is for) filled in.
 * The same list draws the AI generator's answer and the written example lists (lib/topic-ideas.ts EXAMPLE_TOPICS, the "PPT topics" pages next): drawn on the server
 * too, so the topics are readable without JavaScript.
 */
export function TopicIdeaList({ ideas, ctx, label, start = 1 }: { ideas: TopicIdea[]; ctx: TopicContext; label: string; start?: number }) {
  const count = useToolRuns()
  const [opening, setOpening] = useState<number | null>(null)
  const [error, setError] = useState<{ at: number; message: string } | null>(null)

  async function make(i: number) {
    setOpening(i); setError(null); count('use')
    try { await openInEditor(ideaPrompt(ideas[i]!, ctx), [], DECK_LANGUAGES.find((l) => l.name === ctx.language || l.name.startsWith(`${ctx.language} (`))?.code) } catch (e) { setError({ at: i, message: toolError(e, 'Could not open the editor. Please try again.') }); setOpening(null) }
  }
  return (
    <ol start={start} aria-label={label} className="grid gap-3 md:grid-cols-2">
      {ideas.map((idea, i) => (
        <li key={`${idea.title}-${i}`} className="list-none flex flex-col rounded-2xl border-2 border-foreground bg-white p-4">
          <div className="flex items-start gap-3">
            <span aria-hidden className="shrink-0 w-7 h-7 rounded-lg bg-secondary border-2 border-foreground flex items-center justify-center font-heading font-extrabold text-xs">{start + i}</span>
            <div className="min-w-0">
              <h3 className="font-heading font-extrabold text-base leading-snug text-foreground">{idea.title}</h3>
              <p className="mt-1 text-sm leading-6 font-medium text-[#475569]">{idea.angle}</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 ps-10">
            <span className="rounded-full border border-[#cbd5e1] bg-[#f8f9fc] px-2.5 py-0.5 text-xs font-bold text-[#334155]">{TOPIC_TYPE_LABEL[idea.type]}</span>
            <button type="button" onClick={() => void make(i)} disabled={opening !== null} aria-label={`Make this PPT: ${idea.title}`} className="inline-flex items-center gap-1.5 font-heading font-extrabold text-sm text-primary hover:underline disabled:opacity-50">
              {opening === i ? 'Opening…' : <>Make this PPT<ArrowRight aria-hidden size={15} /></>}
            </button>
          </div>
          {error?.at === i && <p role="alert" className="mt-2 ps-10 text-sm font-bold text-red-700">{error.message}</p>}
        </li>
      ))}
    </ol>
  )
}
