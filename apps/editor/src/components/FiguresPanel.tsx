import { BarChart3, Globe, Loader2 } from '@prompttoppt/ui/icons'
import type { FiguresReport } from '@prompttoppt/api-client'

/**
 * The figures for the charts a request asks for, on the create screen (owner decisions 2026-12-19; server generation/figures.ts). Charts only show real figures, so before
 * the deck is built the person sees what was found (and where), what was not, and, on Gold and Premium, a web search for the rest at its price: it runs only on their click.
 * Nothing here is ever silent: what stays missing is said again when the deck opens.
 */
export type FiguresState =
  | { kind: 'looking' }
  | { kind: 'done'; report: FiguresReport }
  | { kind: 'searching'; report: FiguresReport }
  | { kind: 'failed'; report: FiguresReport; message: string }

const sourceName = (r: FiguresReport, id: string) => (id === 'request' ? 'your request' : r.sources.find((s) => s.id === id)?.title ?? 'your file')

export function FiguresPanel({ state, onSearchWeb }: { state: FiguresState; onSearchWeb: () => void }) {
  if (state.kind === 'looking') {
    return (
      <div data-testid="figures-panel" className="mt-6 flex items-center gap-2 bg-white border border-border rounded-xl px-4 py-3 text-sm text-slate-700 w-fit max-w-full">
        <Loader2 aria-hidden size={16} className="animate-spin shrink-0" /> Finding real figures for your charts (Wikipedia, free)…
      </div>
    )
  }
  const r = state.report
  if (!r.needed) return null
  return (
    <section data-testid="figures-panel" aria-label="Figures for your charts" className="mt-6 bg-white border border-border rounded-xl px-4 py-3 text-sm max-w-2xl">
      <div className="flex items-center gap-2 font-semibold"><BarChart3 aria-hidden size={16} /> Figures for your charts</div>
      <p className="text-slate-600 mt-0.5">Charts only show real figures, never made-up ones.</p>
      {!r.checked && <p className="mt-2 text-slate-700">The figures could not be checked just now, so the deck is built without the charts it has no figures for (it will say which).</p>}
      {r.found.length > 0 && (
        <ul data-testid="figures-found" className="mt-2 space-y-1">
          {r.found.map((f) => (
            <li key={f.about}>
              <span className="font-medium">{f.about.charAt(0).toUpperCase() + f.about.slice(1)}:</span>{' '}
              {f.figures.slice(0, 4).map((x, k) => <span key={k}>{k ? '; ' : ''}{x.label} {x.value}{x.period ? ` (${x.period})` : ''}</span>)}
              <span className="text-slate-500"> · from {[...new Set(f.figures.map((x) => sourceName(r, x.sourceId)))].join(', ')}</span>
            </li>
          ))}
        </ul>
      )}
      {r.missing.length > 0 && (
        <div data-testid="figures-missing" className="mt-2">
          <span className="font-medium">Not found:</span> {r.missing.join(', ')}.
          {r.web
            ? <span className="text-slate-600"> A deep web search can look for {r.missing.length === 1 ? 'it' : 'them'}.</span>
            : <span className="text-slate-600"> Attach a file or paste the figures to chart {r.missing.length === 1 ? 'it' : 'them'}; otherwise {r.missing.length === 1 ? 'this chart is' : 'these charts are'} left out, and the deck says so.</span>}
        </div>
      )}
      {r.missing.length > 0 && r.web && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" data-testid="figures-web" disabled={state.kind === 'searching'} onClick={onSearchWeb} className="inline-flex items-center gap-2 rounded-lg bg-primary text-white px-3 py-1.5 font-medium disabled:opacity-60">
            {state.kind === 'searching' ? <Loader2 aria-hidden size={15} className="animate-spin" /> : <Globe aria-hidden size={15} />}
            {state.kind === 'searching' ? 'Searching the web…' : `Search the web for the rest (${r.web.price} credits)`}
          </button>
          <span className="text-slate-500">Or pick a length to build without {r.missing.length === 1 ? 'that chart' : 'those charts'}.</span>
        </div>
      )}
      {state.kind === 'failed' && <p role="alert" className="mt-2 text-red-700">{state.message}</p>}
    </section>
  )
}
