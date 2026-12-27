'use client'

import { useState } from 'react'
import type { FreeUrlOutline } from '@prompttoppt/api-client'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { api } from '@/lib/api'
import { openInEditor, outlineToPrompt, toolError } from '@/lib/free-tools'
import { OutlineResult } from './OutlineResult'
import { useToolRuns } from './ToolRuns'

/**
 * URL / Wikipedia to PPT: a public page (or a Wikipedia article, read through Wikipedia's own API) becomes an outline from its own headings, with no AI;
 * "Make slides" opens the editor with the read page as a source.
 */
export function UrlTool() {
  const count = useToolRuns()
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [out, setOut] = useState<FreeUrlOutline | null>(null)

  async function run() {
    setBusy(true); setError(null); setOut(null)
    try { setOut(await api.freeUrl({ url: url.trim() })); count('run') } catch (e) { setError(toolError(e, 'Could not read that page. Please try again.')) } finally { setBusy(false) }
  }
  return (
    <div className="flex flex-col gap-6 text-start">
      <Card tone="white" radius="3xl" shadow="md" border hover={false} className="p-5 md:p-7" wrapperClassName="h-auto">
        <form onSubmit={(e) => { e.preventDefault(); if (!busy && url.trim()) void run() }}>
          <label className="block text-xs font-heading font-extrabold uppercase text-foreground" htmlFor="page-url">Paste a web page or Wikipedia link</label>
          <div className="mt-2 flex flex-col sm:flex-row gap-3">
            <input id="page-url" type="url" inputMode="url" autoComplete="off" value={url} onChange={(e) => { setUrl(e.target.value); setError(null) }} maxLength={2000} placeholder="https://en.wikipedia.org/wiki/…" className="min-w-0 flex-1 h-12 rounded-xl border-2 border-foreground bg-white px-4 text-base font-medium focus:outline-none focus:ring-2 focus:ring-primary" />
            <Button type="submit" variant="accent" size="lg" arrow disabled={busy || !url.trim()}>{busy ? 'Reading the page…' : 'Get the outline'}</Button>
          </div>
        </form>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-[#64748b]">
          <span>Try:</span>
          {[['Wikipedia: Solar power', 'https://en.wikipedia.org/wiki/Solar_power'], ['Wikipedia: Photosynthesis', 'https://en.wikipedia.org/wiki/Photosynthesis']].map(([l, u]) => <button key={u} type="button" onClick={() => { setUrl(u!); setError(null) }} className="font-bold text-primary hover:underline">{l}</button>)}
        </div>
        {busy && <p role="status" className="mt-3 text-sm font-bold text-foreground">Reading the page and its headings…</p>}
        {error && <p role="alert" className="mt-4 text-sm font-bold text-red-700">{error}</p>}
        <p className="mt-4 text-xs font-medium text-[#64748b]">Public pages only: pages behind a login or a paywall cannot be read. The outline is made from the page’s own headings, with no AI. The text is kept for one hour for the editor, then removed.</p>
      </Card>
      {out && (
        <OutlineResult
          out={out} onChange={(o) => setOut({ ...out, ...o })}
          before={<p className="mt-1 text-xs font-medium text-[#64748b]">{out.wikipedia ? 'Wikipedia article' : 'Read from'} <a href={out.url} rel="nofollow noopener" target="_blank" className="font-bold underline">{out.site}</a> · {out.words.toLocaleString('en-US')} words{out.tables ? ` · ${out.tables} table${out.tables === 1 ? '' : 's'}` : ''}{out.more ? ` · ${out.more} more section${out.more === 1 ? '' : 's'} not shown: the deck can still use them` : ''}{out.structured ? '' : ' · the page has no headings, so it was split by paragraph'}</p>}
          toDeck={(o) => openInEditor(outlineToPrompt(o, `Use the attached web page (${out.site}) as the source: keep its facts and numbers exactly, and name the source on the last slide.`), [out.attachmentId])}
          deckLabel="Make slides from this page" note="Free to start, no credit card. Change the outline first if you like: the deck follows it and is written from the whole page."
        />
      )}
    </div>
  )
}
