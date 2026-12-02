import type { SourceDiff } from '@prompttoppt/api-client'
import { useDialog } from '@/lib/useDialog'

/** What a newer version of a source changed: paragraphs added, changed and removed, and the tables, cell by cell. The first version is never altered. */
export function VersionDiffDialog({ title, diff, onClose }: { title: string; diff: SourceDiff; onClose: () => void }) {
  const ref = useDialog<HTMLDivElement>(true, onClose)
  const day = (iso: string) => new Date(iso).toLocaleDateString()
  return (
    <div className="fixed inset-0 z-50 bg-black/40 grid place-items-center p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="What changed" className="bg-white rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6 shadow-xl outline-none space-y-3 text-sm">
        <h2 className="text-lg font-bold">What changed in “{title}”</h2>
        <p className="text-slate-600">Version {diff.older.version} (read {day(diff.older.retrievedAt)}) → version {diff.newer.version} (read {day(diff.newer.retrievedAt)}): {diff.description}.</p>
        {diff.same && <p>Nothing differs.</p>}
        {diff.modified.length > 0 && <section><h3 className="font-semibold">Changed</h3><ul className="space-y-2">{diff.modified.map((m, i) => <li key={i} className="rounded border border-border p-2"><p className="text-red-800 line-through decoration-red-300">{m.before.text}</p><p className="text-emerald-800">{m.after.text}</p></li>)}</ul></section>}
        {diff.added.length > 0 && <section><h3 className="font-semibold">Added</h3><ul className="list-disc pl-5 text-emerald-800">{diff.added.map((p, i) => <li key={i}>{p.text}</li>)}</ul></section>}
        {diff.removed.length > 0 && <section><h3 className="font-semibold">Removed</h3><ul className="list-disc pl-5 text-red-800">{diff.removed.map((p, i) => <li key={i}>{p.text}</li>)}</ul></section>}
        {(diff.tablesChanged.length > 0 || diff.tablesAdded.length > 0 || diff.tablesRemoved.length > 0) && (
          <section>
            <h3 className="font-semibold">Tables</h3>
            <ul className="space-y-1">
              {diff.tablesAdded.map((t) => <li key={`a${t.title}`} className="text-emerald-800">Added: {t.title}</li>)}
              {diff.tablesRemoved.map((t) => <li key={`r${t.title}`} className="text-red-800">Removed: {t.title}</li>)}
              {diff.tablesChanged.map((t) => <li key={t.title}><b>{t.title}</b>: {t.cellsChanged} cell{t.cellsChanged === 1 ? '' : 's'} changed{t.rowsAdded ? `, ${t.rowsAdded} row${t.rowsAdded === 1 ? '' : 's'} added` : ''}{t.rowsRemoved ? `, ${t.rowsRemoved} removed` : ''}<ul className="pl-4">{t.examples.map((x, i) => <li key={i}>{x.row} · {x.column}: <s>{x.before}</s> → <b>{x.after}</b></li>)}</ul></li>)}
            </ul>
          </section>
        )}
        <div className="flex justify-end"><button type="button" onClick={onClose} className="px-3 py-2 rounded-lg border border-border">Close</button></div>
      </div>
    </div>
  )
}
