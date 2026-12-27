'use client'

import { useState, type FormEvent } from 'react'
import type { FreeOutline } from '@prompttoppt/api-client'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { api } from '@/lib/api'
import { openInEditor, outlineToPrompt, toolError } from '@/lib/free-tools'
import { chosenDeckLanguage } from '@/lib/language'
import { OutlineResult } from './OutlineResult'
import { useToolRuns } from './ToolRuns'

const KINDS = [['general', 'Any topic'], ['business', 'Business'], ['sales', 'Sales'], ['marketing', 'Marketing'], ['pitch', 'Startup pitch'], ['proposal', 'Project proposal'], ['education', 'Education'], ['research', 'Research']] as const
const FIELD = 'w-full rounded-xl border-2 border-foreground bg-white px-4 py-3 text-sm font-medium text-foreground placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-primary'

/** Free AI outline generator. The outline is shown first; turning it into a full deck is the one call to action. */
export function OutlineTool({ initialTopic = '', initialKind = 'general' }: { initialTopic?: string; initialKind?: string }) {
  const count = useToolRuns()
  const [topic, setTopic] = useState(initialTopic)
  const [kind, setKind] = useState(initialKind)
  const [audience, setAudience] = useState('')
  const [slides, setSlides] = useState(8)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  /** a refused "Try again": shown in the result card, where it was clicked */
  const [againError, setAgainError] = useState<string | null>(null)
  const [out, setOut] = useState<FreeOutline | null>(null)

  /** `again`: asked from the result card ("Try again"), so a refusal is shown there */
  async function generate(again = false) {
    const fail = again ? setAgainError : setError
    if (topic.trim().length < 3) return fail('Tell us what the presentation is about.')
    setBusy(true); setError(null); setAgainError(null)
    const language = chosenDeckLanguage()
    try { setOut(await api.freeOutline({ topic: topic.trim(), kind, slides, ...(audience.trim() ? { audience: audience.trim() } : {}), ...(language ? { language } : {}) })); count('run') }
    catch (err) { fail(toolError(err, 'Something went wrong. Please try again.')) }
    finally { setBusy(false) }
  }
  const run = (e: FormEvent) => { e.preventDefault(); void generate() }

  return (
    <div className="flex flex-col gap-6 text-start">
      <Card tone="white" radius="3xl" shadow="md" border hover={false} className="p-5 md:p-7" wrapperClassName="h-auto">
        <form onSubmit={run} className="flex flex-col gap-4">
          <label className="flex flex-col gap-2 text-xs font-heading font-extrabold uppercase text-foreground">What is your presentation about?
            <input value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={300} placeholder="e.g. Salesforce Agentforce for a retail leadership team" className={FIELD} />
          </label>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="flex flex-col gap-2 text-xs font-heading font-extrabold uppercase text-foreground">Type
              <select value={kind} onChange={(e) => setKind(e.target.value)} className={FIELD}>{KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            </label>
            <label className="flex flex-col gap-2 text-xs font-heading font-extrabold uppercase text-foreground">Audience (optional)
              <input value={audience} onChange={(e) => setAudience(e.target.value)} maxLength={100} placeholder="e.g. board members" className={FIELD} />
            </label>
            <label className="flex flex-col gap-2 text-xs font-heading font-extrabold uppercase text-foreground">Slides
              <select value={slides} onChange={(e) => setSlides(Number(e.target.value))} className={FIELD}>{[5, 6, 7, 8, 9, 10, 12].map((n) => <option key={n} value={n}>{n} slides</option>)}</select>
            </label>
          </div>
          <Button type="submit" variant="accent" size="lg" arrow disabled={busy} className="self-start">{busy ? 'Writing your outline…' : 'Generate outline'}</Button>
        </form>
        {error && <p role="alert" className="mt-4 text-sm font-bold text-red-700">{error}</p>}
      </Card>

      {out && <OutlineResult toolError={againError} out={out} onChange={setOut} toDeck={(o) => openInEditor(outlineToPrompt(o))} onAgain={() => void generate(true)} again={busy}
        deckLabel="Turn this outline into a full presentation" note="Free to start, no credit card. Change anything above first: the deck follows the outline as it is." />}
    </div>
  )
}
