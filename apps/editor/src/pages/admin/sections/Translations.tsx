import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { int } from '@/lib/format'
import { DataTable, ErrorBox, Panel, SectionPage, dateTime } from '../ui'

interface Row { lang: string; name: string; sentences: number; lastAt: string | null }

/**
 * System → Health → Website translations: the sentences of the website kept per language (each is translated once and then shown to every visitor in that language).
 * Clearing a language is the remedy for a wrong translation: the next visitor's page is translated afresh.
 */
export default function Translations() {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const load = () => api.admin.get<Row[]>('/translations').then(setRows).catch((e: Error) => setError(e.message))
  useEffect(() => { void load() }, [])
  const clear = async (lang: string, label: string) => {
    if (!confirm(`Clear the saved ${label} translations? The next visitor's pages are translated again.`)) return
    setBusy(lang)
    try { await api.admin.send('DELETE', `/translations/${lang}`); await load() } catch (e) { setError((e as Error).message) } finally { setBusy(null) }
  }
  const total = rows?.reduce((n, r) => n + r.sentences, 0) ?? 0
  return (
    <SectionPage title="Website translations" subtitle="Sentences of the website saved per language, shown to every visitor who picks that language. Clear a language if a translation is wrong." noRange loading={!rows && !error}>
      {error && <ErrorBox message={error} />}
      {rows && (
        <Panel title={`${int(total)} sentences in ${int(rows.length)} languages`} right={rows.length > 0 && <button type="button" disabled={!!busy} onClick={() => clear('all', 'website')} className="h-9 px-3 rounded-lg border border-red-300 text-red-700 text-sm font-semibold hover:bg-red-50 disabled:opacity-50">Clear all</button>}>
          <DataTable rows={rows} rowKey={(r) => r.lang} empty="No page has been translated yet." columns={[
            { header: 'Language', cell: (r) => r.name },
            { header: 'Sentences', cell: (r) => int(r.sentences), align: 'right' },
            { header: 'Last added', cell: (r) => (r.lastAt ? dateTime(r.lastAt) : '—') },
            { header: '', cell: (r) => <button type="button" disabled={!!busy} onClick={() => clear(r.lang, r.name)} className="text-sm font-semibold text-red-700 hover:underline disabled:opacity-50">{busy === r.lang ? 'Clearing…' : 'Clear'}</button>, align: 'right' },
          ]} />
        </Panel>
      )}
    </SectionPage>
  )
}
