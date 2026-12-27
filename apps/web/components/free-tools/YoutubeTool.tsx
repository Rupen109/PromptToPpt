'use client'

import { useState } from 'react'
import { ApiError, type FreeYoutubeNotes } from '@prompttoppt/api-client'
import { FileText, Link2 } from '@prompttoppt/ui/icons'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useViewer } from '@/components/layout/AuthActions'
import { api } from '@/lib/api'
import { toolError } from '@/lib/free-tools'
import { chosenDeckLanguage } from '@/lib/language'
import { TranscriptResult } from './TranscriptResult'
import { TranscriptTool } from './TranscriptTool'
import { useToolRuns } from './ToolRuns'

type Tab = 'link' | 'transcript'
/** answers that mean "this video cannot be done from its link": the transcript tab is the way on */
const TRY_TRANSCRIPT = new Set(['VIDEO_UNREADABLE', 'TOO_LONG', 'YOUTUBE_UNAVAILABLE', 'DAILY_LIMIT', 'RATE_LIMITED', 'BUSY'])

/**
 * "YouTube to PPT": paste a YouTube link (Google's Gemini API watches the public video; the API sends it only the canonical link) and get the key points with their
 * times, then "Make slides" exactly as with a pasted transcript. The second tab is the paste-transcript / caption-file tool, for private videos and anyone who prefers it.
 */
export function YoutubeTool() {
  const count = useToolRuns()
  const [tab, setTab] = useState<Tab>('link')
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<{ message: string; tryTranscript: boolean } | null>(null)
  const [out, setOut] = useState<FreeYoutubeNotes | null>(null)
  const viewer = useViewer()

  async function run() {
    setBusy(true); setError(null); setOut(null)
    try {
      const language = chosenDeckLanguage()
      setOut(await api.freeYoutubeNotes({ url: url.trim(), ...(language ? { language } : {}) }))
      count('run')
    } catch (e) {
      setError({ message: toolError(e, 'Could not read that video. Please try again, or paste its transcript instead.'), tryTranscript: e instanceof ApiError && TRY_TRANSCRIPT.has(e.code) })
    } finally { setBusy(false) }
  }

  const tabClass = (t: Tab) => `inline-flex items-center gap-2 rounded-xl border-2 border-foreground px-4 h-11 font-heading font-extrabold text-sm ${tab === t ? 'bg-foreground text-white' : 'bg-white text-foreground hover:bg-[#f8f9fc]'}`
  return (
    <div className="flex flex-col gap-6 text-start">
      <div role="tablist" aria-label="How to bring the video" className="flex flex-wrap gap-3">
        <button type="button" role="tab" id="yt-tab-link" aria-controls="yt-panel-link" aria-selected={tab === 'link'} className={tabClass('link')} onClick={() => setTab('link')}><Link2 aria-hidden size={16} />YouTube link</button>
        <button type="button" role="tab" id="yt-tab-transcript" aria-controls="yt-panel-transcript" aria-selected={tab === 'transcript'} className={tabClass('transcript')} onClick={() => setTab('transcript')}><FileText aria-hidden size={16} />No link? Paste the transcript</button>
      </div>

      {tab === 'link' ? (
        <div role="tabpanel" id="yt-panel-link" aria-labelledby="yt-tab-link" className="flex flex-col gap-6">
          <Card tone="white" radius="3xl" shadow="md" border hover={false} className="p-5 md:p-7" wrapperClassName="h-auto">
            <form onSubmit={(e) => { e.preventDefault(); if (!busy && url.trim()) void run() }}>
              <label className="block text-xs font-heading font-extrabold uppercase text-foreground" htmlFor="yt-url">Paste a YouTube link</label>
              <div className="mt-2 flex flex-col sm:flex-row gap-3">
                <input id="yt-url" type="url" inputMode="url" autoComplete="off" value={url} onChange={(e) => { setUrl(e.target.value); setError(null) }} maxLength={500} placeholder="https://www.youtube.com/watch?v=…" className="min-w-0 flex-1 h-12 rounded-xl border-2 border-foreground bg-white px-4 text-base font-medium focus:outline-none focus:ring-2 focus:ring-primary" />
                <Button type="submit" variant="accent" size="lg" arrow disabled={busy || !url.trim()}>{busy ? 'Watching the video…' : 'Get key points'}</Button>
              </div>
            </form>
            <p className="mt-3 text-xs font-medium text-[#64748b]">
              {viewer
                ? 'You are signed in: this uses your credits, charged for each started 10 minutes of video, and you see the cost with the result. Your plan sets the longest video.'
                : 'Free for public videos up to 30 minutes, no sign-up. Google’s Gemini watches the video through its public link: we never download it.'}
            </p>
            {busy && <p role="status" className="mt-3 text-sm font-bold text-foreground">Watching the video and writing the key points. This can take a minute for a long video.</p>}
            {error && (
              <div role="alert" className="mt-4 text-sm font-bold text-red-700">
                <p>{error.message}</p>
                {error.tryTranscript && <button type="button" onClick={() => setTab('transcript')} className="mt-2 font-heading font-extrabold text-sm text-primary hover:underline">Paste the transcript instead</button>}
              </div>
            )}
          </Card>
          {out && (
            <TranscriptResult
              out={out} what="video" label="Key points"
              meta={`${out.points.length} key points${out.minutes ? ` · about ${out.minutes} minute${out.minutes === 1 ? '' : 's'} of video` : ''}${out.credits ? ` · ${out.credits} credits` : ''}`}
              notice={out.note}
            />
          )}
        </div>
      ) : (
        <div role="tabpanel" id="yt-panel-transcript" aria-labelledby="yt-tab-transcript"><TranscriptTool /></div>
      )}
    </div>
  )
}
