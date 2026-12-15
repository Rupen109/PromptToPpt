import { useState } from 'react'
import { API_URL } from '@/lib/env'
import { int, pct } from '@/lib/format'
import { Badge, DataTable, Panel, SectionPage, Stat, Stats, TimeBars, useSection } from '../ui'
import { useFilters } from '../useUsage'

/**
 * The weekly Edit with AI review (docs/EDIT_WITH_AI_NEXT_FEATURES.md §3): real requests that were not fully met, grouped, so they become catalogue examples, QA cases and the
 * next features. Built from the chats already stored; only the words of each message and answer are shown, never a person, an e-mail address or a deck.
 */
type Outcome = 'done' | 'partial' | 'nothing' | 'refused' | 'asked' | 'failed' | 'info'
interface Pair { at: string; message: string; answer: string; note: string; outcome: Outcome }
interface Review {
  answers: number
  totals: Record<Outcome, number>
  perDay: ({ t: string } & Partial<Record<Outcome, number>>)[]
  topUnmet: { key: string; count: number; outcomes: Partial<Record<Outcome, number>>; examples: Pair[] }[]
  recentUnmet: Pair[]
}
const LABEL: Record<Outcome, string> = { done: 'Done', partial: 'Partly done', nothing: 'Nothing needed', refused: "Can't do", asked: 'Asked first', failed: 'Failed', info: 'Answered' }
const TONE: Record<Outcome, 'green' | 'amber' | 'red' | 'blue' | 'slate'> = { done: 'green', partial: 'amber', nothing: 'slate', refused: 'red', asked: 'blue', failed: 'red', info: 'slate' }
const UNMET: Outcome[] = ['partial', 'refused', 'asked', 'failed', 'nothing']

export default function AssistReview() {
  const r = useSection<Review>('/assist-review')
  const { filters } = useFilters()
  const [show, setShow] = useState<Outcome | 'unmet'>('unmet')
  const [csvError, setCsvError] = useState<string | null>(null)
  const d = r.data
  const share = (n: number) => (d && d.answers ? pct(n / d.answers) : '0%')
  const series = (d?.perDay ?? []).map((p) => ({ t: p.t, v: show === 'unmet' ? UNMET.reduce((a, o) => a + (p[o] ?? 0), 0) : (p[show] ?? 0) }))

  async function downloadCsv() {
    setCsvError(null)
    try {
      const p = new URLSearchParams()
      for (const [k, v] of Object.entries({ from: filters.from, to: filters.to })) if (v) p.set(k, String(v))
      const res = await fetch(`${API_URL}/api/v1/admin/assist-review/csv?${p}`, { credentials: 'include' })
      if (!res.ok) throw new Error(`Download failed (${res.status})`)
      const url = URL.createObjectURL(await res.blob())
      const a = document.createElement('a'); a.href = url; a.download = `edit-with-ai-review-${new Date().toISOString().slice(0, 10)}.csv`; a.click()
      URL.revokeObjectURL(url)
    } catch (e) { setCsvError((e as Error).message) }
  }

  return (
    <SectionPage title="Edit with AI review" subtitle="Requests the assistant did not fully meet, grouped: turn them into examples, tests and the next features." error={r.error ?? csvError} loading={r.loading && !d}
      actions={<button onClick={() => void downloadCsv()} className="text-sm border border-border rounded-lg px-3 py-1.5 hover:bg-slate-50" data-testid="assist-review-csv">Download CSV</button>}>
      <p className="text-xs text-slate-700 bg-amber-50 border border-amber-200 rounded-lg p-3 mb-6">
        <strong>Privacy:</strong> only the words of each message and of the answer are shown here (an answer shown in another language is read in its English original). Never the person, their e-mail address or the deck.
      </p>
      {d && (
        <>
          <Stats>
            <Stat title="Answers" value={int(d.answers)} />
            <Stat title="Done" value={int(d.totals.done)} sub={share(d.totals.done)} tone="good" />
            <Stat title="Not fully met" value={int(UNMET.reduce((a, o) => a + d.totals[o], 0))} sub={`can't ${int(d.totals.refused)} · partly ${int(d.totals.partial)} · asked ${int(d.totals.asked)} · failed ${int(d.totals.failed)}`} tone={d.totals.failed ? 'bad' : undefined} />
            <Stat title="Nothing needed" value={int(d.totals.nothing)} sub={share(d.totals.nothing)} />
          </Stats>
          <Panel title="Per day" right={
            <label className="text-sm flex items-center gap-2">Show
              <select value={show} onChange={(e) => setShow(e.target.value as Outcome | 'unmet')} className="border border-border rounded-lg px-2 py-1 text-sm bg-white">
                <option value="unmet">Not fully met</option>
                {(Object.keys(LABEL) as Outcome[]).map((o) => <option key={o} value={o}>{LABEL[o]}</option>)}
              </select>
            </label>}>
            <TimeBars points={series} format={int} label={`Answers per day: ${show === 'unmet' ? 'not fully met' : LABEL[show]}`} />
          </Panel>
          <Panel title="Most frequent requests not fully met" note="The same request in other words is grouped (numbers count as one). Each comes with up to two real examples.">
            <DataTable rows={d.topUnmet} rowKey={(g) => g.key} empty="Nothing unmet in this range."
              columns={[
                { header: 'Request', cell: (g) => <span className="font-medium">{g.examples[0]?.message ?? g.key}</span>, className: 'max-w-md' },
                { header: 'Times', cell: (g) => int(g.count), align: 'right' },
                { header: 'How it went', cell: (g) => <span className="flex flex-wrap gap-1">{(Object.entries(g.outcomes) as [Outcome, number][]).map(([o, n]) => <Badge key={o} tone={TONE[o]}>{LABEL[o]} {n}</Badge>)}</span> },
                { header: 'What it said', cell: (g) => <span className="text-slate-600">{g.examples[0]?.answer}{g.examples[0]?.note ? ` · ${g.examples[0].note}` : ''}</span>, className: 'max-w-lg' },
              ]} />
          </Panel>
          <Panel title="Latest not fully met">
            <DataTable rows={d.recentUnmet} rowKey={(p, i) => `${p.at}${i}`} empty="Nothing unmet in this range."
              columns={[
                { header: 'When', cell: (p) => p.at.slice(0, 16).replace('T', ' ') },
                { header: 'Message', cell: (p) => p.message, className: 'max-w-md' },
                { header: 'Outcome', cell: (p) => <Badge tone={TONE[p.outcome]}>{LABEL[p.outcome]}</Badge> },
                { header: 'Answer', cell: (p) => <span className="text-slate-600">{p.answer}{p.note ? ` · ${p.note}` : ''}</span>, className: 'max-w-lg' },
              ]} />
          </Panel>
        </>
      )}
    </SectionPage>
  )
}
