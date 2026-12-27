'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Download, RotateCw } from '@prompttoppt/ui/icons'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useViewer } from '@/components/layout/AuthActions'
import { api } from '@/lib/api'
import { toolError } from '@/lib/free-tools'
import { chosenDeckLanguage } from '@/lib/language'
import { downloadText, fileNameOf } from '@/lib/slide-text'
import { TOPIC_TYPE_LABEL, type TopicAudience, type TopicContext, type TopicIdea } from '@/lib/topic-ideas'
import { TopicIdeaList } from './TopicIdeaList'
import { useToolRuns } from './ToolRuns'

const FIELD = 'w-full rounded-xl border-2 border-foreground bg-white px-4 py-3 text-sm font-medium text-foreground placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-primary'
const LINK = 'inline-flex items-center gap-1.5 font-heading font-extrabold text-sm text-primary hover:underline disabled:opacity-40 disabled:no-underline'
const AUDIENCES: [TopicAudience, string][] = [['school', 'School'], ['college', 'College'], ['work', 'Work'], ['general', 'Anyone']]
const CLASSES = Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`)
const LEVEL: Record<Exclude<TopicAudience, 'school' | 'general'>, { label: string; placeholder: string }> = {
  college: { label: 'Stream or course (optional)', placeholder: 'e.g. B.Tech computer science, BBA, nursing' },
  work: { label: 'Field or team (optional)', placeholder: 'e.g. sales team, HR, hospital administration' },
}
/** the API keeps at most this many shown titles to avoid (services/api free-tools/topic-ideas.ts TOPIC_AVOID_MAX) */
const AVOID_MAX = 60

const asText = (ideas: TopicIdea[], subject: string) => `Presentation topics: ${subject}\n\n${ideas.map((x, i) => `${i + 1}. ${x.title} (${TOPIC_TYPE_LABEL[x.type]})\n   ${x.angle}`).join('\n\n')}`

/** Presentation topic generator: a subject and who it is for → 20 topic ideas, each one click from a deck. "More ideas" asks for 20 new ones. */
export function TopicTool() {
  const count = useToolRuns()
  const [subject, setSubject] = useState('')
  const [audience, setAudience] = useState<TopicAudience>('school')
  const [klass, setKlass] = useState('Class 8')
  const [level, setLevel] = useState('')
  const [country, setCountry] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [ideas, setIdeas] = useState<TopicIdea[]>([])
  const [asked, setAsked] = useState<{ subject: string; ctx: TopicContext } | null>(null)
  const [credits, setCredits] = useState(0)
  const [copied, setCopied] = useState(false)
  const viewer = useViewer()
  const result = useRef<HTMLDivElement>(null)
  const first = useRef(0)

  useEffect(() => { if (asked && ideas.length === first.current) result.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, [asked, ideas.length])

  async function run(more: boolean) {
    const s = more && asked ? asked.subject : subject.trim()
    if (s.length < 2) return setError('Type a subject first, for example “renewable energy” or “marketing”.')
    const ctx: TopicContext = more && asked ? asked.ctx : { audience, ...(audience === 'school' ? { level: klass } : audience !== 'general' && level.trim() ? { level: level.trim() } : {}), ...(country.trim() ? { country: country.trim() } : {}) }
    setBusy(true); setError(null)
    try {
      const language = chosenDeckLanguage()
      const r = await api.freeTopicIdeas({ subject: s, audience: ctx.audience, ...(ctx.level ? { level: ctx.level } : {}), ...(ctx.country ? { country: ctx.country } : {}), ...(more ? { avoid: ideas.map((x) => x.title).slice(-AVOID_MAX) } : {}), ...(language ? { language } : {}) })
      if (more) setIdeas((x) => [...x, ...r.ideas])
      else { first.current = r.ideas.length; setIdeas(r.ideas); setAsked({ subject: s, ctx }) }
      setCredits((c) => (more ? c : 0) + r.credits)
      count('run')
    } catch (e) { setError(toolError(e, 'Something went wrong. Please try again.')) }
    finally { setBusy(false) }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(asText(ideas, asked?.subject ?? '')); count('use'); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { setError('Your browser blocked copying. Use Download instead.') }
  }

  const tab = (a: TopicAudience) => `rounded-xl border-2 border-foreground px-3 h-11 font-heading font-extrabold text-sm ${audience === a ? 'bg-foreground text-white' : 'bg-white text-foreground hover:bg-[#f8f9fc]'}`
  return (
    <div className="flex flex-col gap-6 text-start">
      <Card tone="white" radius="3xl" shadow="md" border hover={false} className="p-5 md:p-7" wrapperClassName="h-auto">
        <form onSubmit={(e) => { e.preventDefault(); if (!busy) void run(false) }} className="flex flex-col gap-4">
          <label className="flex flex-col gap-2 text-xs font-heading font-extrabold uppercase text-foreground">Subject
            <input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={120} placeholder="e.g. renewable energy, the French Revolution, customer service" className={FIELD} />
          </label>
          <fieldset>
            <legend className="text-xs font-heading font-extrabold uppercase text-foreground">Who is it for?</legend>
            <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
              {AUDIENCES.map(([a, l]) => <button key={a} type="button" aria-pressed={audience === a} onClick={() => setAudience(a)} className={tab(a)}>{l}</button>)}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            {audience === 'school' ? (
              <label className="flex flex-col gap-2 text-xs font-heading font-extrabold uppercase text-foreground">Class
                <select value={klass} onChange={(e) => setKlass(e.target.value)} className={FIELD}>{CLASSES.map((c) => <option key={c}>{c}</option>)}</select>
              </label>
            ) : audience !== 'general' ? (
              <label className="flex flex-col gap-2 text-xs font-heading font-extrabold uppercase text-foreground">{LEVEL[audience].label}
                <input value={level} onChange={(e) => setLevel(e.target.value)} maxLength={60} placeholder={LEVEL[audience].placeholder} className={FIELD} />
              </label>
            ) : <div className="hidden sm:block" />}
            <label className="flex flex-col gap-2 text-xs font-heading font-extrabold uppercase text-foreground">Country (optional)
              <input value={country} onChange={(e) => setCountry(e.target.value)} maxLength={56} placeholder="e.g. India" autoComplete="country-name" className={FIELD} />
            </label>
          </div>
          <Button type="submit" variant="accent" size="lg" arrow disabled={busy} className="self-start">{busy && !ideas.length ? 'Finding topic ideas…' : 'Get 20 topic ideas'}</Button>
        </form>
        <p className="mt-3 text-xs font-medium text-[#64748b]">
          {viewer ? 'You are signed in: each list of 20 ideas uses a couple of credits, shown with the result.' : 'Free, no sign-up: a few lists a day. Ideas are written in the language you pick at the top of the page, or in the language of your subject.'}
        </p>
        {error && <p role="alert" className="mt-4 text-sm font-bold text-red-700">{error}</p>}
      </Card>

      {asked && ideas.length > 0 && (
        <div ref={result} className="scroll-mt-24">
          <Card tone="white" radius="3xl" shadow="md" border hover={false} className="p-5 md:p-7" wrapperClassName="h-auto">
            <h2 className="font-heading font-extrabold text-2xl text-foreground">{ideas.length} presentation topics: {asked.subject}</h2>
            <p className="mt-1 text-xs font-medium text-[#64748b]">Pick one and click “Make this PPT”: the editor opens with the topic filled in.{credits ? ` · ${credits} credits` : ''}</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
              <button type="button" onClick={() => void copy()} className={LINK}>{copied ? <><Check aria-hidden size={15} />Copied</> : <><Copy aria-hidden size={15} />Copy all</>}</button>
              <button type="button" onClick={() => downloadText(asText(ideas, asked.subject), fileNameOf(`${asked.subject} presentation topics`, 'presentation-topics'))} className={LINK}><Download aria-hidden size={15} />Download .txt</button>
            </div>
            <div className="mt-5"><TopicIdeaList ideas={ideas} ctx={asked.ctx} label="Topic ideas" /></div>
            <div className="mt-6"><Button variant="primary" size="md" disabled={busy || ideas.length >= AVOID_MAX} onClick={() => void run(true)}><RotateCw aria-hidden size={16} />{busy ? 'Finding more…' : ideas.length >= AVOID_MAX ? 'That is plenty of ideas' : '20 more ideas'}</Button></div>
          </Card>
        </div>
      )}
    </div>
  )
}
