import { useRef, useState } from 'react'
import { ApiError, isGateError } from '@prompttoppt/api-client'
import { api } from '@/lib/api'
import { useDialog } from '@/lib/useDialog'
import { useEntitlements } from '@/lib/entitlements'
import { openPdf, parsePages, renderPage } from '@/lib/pdf-pages'

/**
 * "Read the charts on these pages" of a PDF source. The server does not keep uploaded files, so the person chooses the PDF again; their browser draws the pages they name and sends
 * those pictures (never the file). The values PRINTED on a chart or table are read into the source (never estimated), one picture's price per page that has something, nothing
 * charged for a page that has nothing.
 */
export function ReadPdfPages({ source, initialFile, initialPages = '', chartPages = [], onDone, onClose }: { source: { id: string; title: string }; /** the PDF is already chosen (a scan just uploaded) */ initialFile?: File; initialPages?: string; /** pages whose text names a figure or chart that has not been read yet */ chartPages?: number[]; onDone: () => void; onClose: () => void }) {
  const dialogRef = useDialog<HTMLDivElement>(true, onClose)
  const { upgrade, refresh } = useEntitlements()
  const file = useRef<HTMLInputElement>(null)
  const [pages, setPages] = useState(initialPages)
  const [busy, setBusy] = useState(false)
  const [log, setLog] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)

  async function run(chartList?: number[]) {
    const f = initialFile ?? file.current?.files?.[0]
    const list = chartList ?? parsePages(pages)
    if (!f) return setError('Choose the PDF this source was made from.')
    if (!list) return setError('Type up to 5 page numbers, for example 9 or 12-14.')
    if (chartList && !confirm(`Read ${list.length} page${list.length === 1 ? '' : 's'} as pictures?\n\nEach page that has a chart or table uses the credits of one picture; a page with nothing is free. You can stop at any time: pages already read are kept.`)) return
    setBusy(true); setError(null); setLog([])
    try {
      const pdf = await openPdf(f)
      let done = 0, found = 0
      for (const n of list) {
        setLog((l) => [...(chartList ? l.slice(-6) : l), `Page ${n}: reading… (${done + 1} of ${list.length})`])
        try {
          const pg = await renderPage(pdf, n)
          const r = await api.readPdfPage(source.id, pg)
          if (r.tables || r.text) found++
          setLog((l) => [...l.slice(0, -1), `Page ${n}: ${r.message}${r.charged ? ` (${r.charged} credits)` : ''}`])
        } catch (e) {
          // one page failing does not stop the rest (a refused or failed page is not charged); a limit or a credit problem does
          if (isGateError(e)) throw e
          setLog((l) => [...l.slice(0, -1), `Page ${n}: ${e instanceof Error ? e.message : 'could not be read'}`])
        }
        done++
      }
      if (chartList) setLog((l) => [...l, `Done: ${found} of ${list.length} pages had something to read.`])
      void refresh(); onDone()
    } catch (e) {
      if (isGateError(e)) upgrade.show(e.message, e.code)
      else setError(e instanceof ApiError || e instanceof Error ? e.message : 'Something went wrong. Pages that were not read were not charged.')
    } finally { setBusy(false) }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 grid place-items-center p-4" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose() }}>
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Read charts on PDF pages" className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl outline-none space-y-3">
        <h2 className="text-lg font-bold">{initialFile ? 'This PDF has no text: read its pages as pictures' : `Read the charts on pages of “${source.title}”`}</h2>
        <p className="text-sm text-slate-600">{initialFile ? 'It is a scan, so there is no text to take. Name the pages to read (up to 5 at a time; you can come back for the rest from the sources panel). ' : 'Charts drawn as pictures are not part of a PDF\'s text. Choose the same PDF again and name the pages: '} Your browser draws those pages, and only those pictures are sent. Only values printed on the chart or table are read, never estimated. Each page that has something uses the credits of one picture; a page with nothing is free.</p>
        {initialFile ? <p className="text-sm font-medium">The PDF: {initialFile.name}</p> : <label className="block text-sm font-medium">The PDF<input ref={file} type="file" accept="application/pdf,.pdf" disabled={busy} className="mt-1 block w-full text-sm" /></label>}
        <label className="block text-sm font-medium">Pages (up to 5, like 9 or 12-14)<input value={pages} onChange={(e) => setPages(e.target.value)} disabled={busy} inputMode="numeric" className="mt-1 block w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
        {chartPages.length > 0 && <div className="rounded-lg border border-border p-2 text-sm" data-testid="chart-pages"><p>{chartPages.length} page{chartPages.length === 1 ? '' : 's'} name a figure or chart that is drawn as a picture (pages {chartPages.slice(0, 12).join(', ')}{chartPages.length > 12 ? '…' : ''}).</p><button type="button" disabled={busy} onClick={() => void run(chartPages.slice(0, 60))} className="mt-1 font-semibold text-primary hover:underline disabled:opacity-40">Read {Math.min(60, chartPages.length)} chart page{chartPages.length === 1 ? '' : 's'}</button>{chartPages.length > 60 && <span className="text-slate-600"> (the rest next time)</span>}</div>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {log.length > 0 && <ul className="text-sm space-y-0.5" data-testid="pdf-page-log" aria-live="polite">{log.map((l, i) => <li key={i}>{l}</li>)}</ul>}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} disabled={busy} className="px-3 py-2 text-sm rounded-lg border border-border disabled:opacity-40">Close</button>
          <button type="button" onClick={() => void run()} disabled={busy} className="px-3 py-2 text-sm rounded-lg bg-primary text-white font-semibold disabled:opacity-40">{busy ? 'Reading…' : 'Read these pages'}</button>
        </div>
      </div>
    </div>
  )
}
