import { CHECKED_ON_LABEL, ROWS, type Competitor } from '@/lib/competitors'

const hostOf = (u: string) => new URL(u).hostname.replace(/^www\./, '')

/**
 * SlidesDone against one tool, row by row. A row where the vendor's own site does not say is shown as "Not stated on their site", never guessed. Every vendor cell names the official
 * page(s) it was read on (a nofollow link). On a phone each row stacks, with the product name above each answer; from md up it is a three-column grid.
 */
export function ComparisonTable({ them, ours }: { them: Competitor; ours: Record<string, string> }) {
  return (
    <div className="rounded-2xl border-2 border-foreground bg-white overflow-hidden" role="table" aria-label={`SlidesDone compared with ${them.name}`}>
      <div role="row" className="hidden md:grid md:grid-cols-[170px_1fr_1fr] bg-secondary border-b-2 border-foreground font-heading font-extrabold text-sm">
        <div role="columnheader" className="p-4"><span className="sr-only">Feature</span></div>
        <div role="columnheader" className="p-4 border-l-2 border-foreground">SlidesDone</div>
        <div role="columnheader" className="p-4 border-l-2 border-foreground">{them.name}</div>
      </div>
      {ROWS.map(([key, label]) => {
        const f = them.facts[key]
        return (
          <div role="row" key={key} className="grid md:grid-cols-[170px_1fr_1fr] border-b border-border last:border-b-0">
            <div role="rowheader" className="px-4 pt-4 md:py-4 font-heading font-extrabold text-sm text-foreground">{label}</div>
            <div role="cell" className="px-4 py-2 md:py-4 md:border-l-2 border-foreground text-sm leading-6 text-[#475569]"><span className="md:hidden block font-heading font-extrabold text-xs uppercase tracking-wide text-primary">SlidesDone</span>{ours[key]}</div>
            <div role="cell" className="px-4 pb-4 pt-2 md:py-4 md:border-l-2 border-foreground text-sm leading-6 text-[#475569]">
              <span className="md:hidden block font-heading font-extrabold text-xs uppercase tracking-wide text-primary">{them.name}</span>
              {f ? (
                <>
                  {f.text}{' '}
                  <span className="text-xs text-slate-500">Source: {f.src.map((u, i) => <span key={u}>{i > 0 ? ', ' : ''}<a href={u} rel="nofollow noopener noreferrer" target="_blank" className="underline underline-offset-2">{hostOf(u)}</a></span>)}</span>
                </>
              ) : <span className="text-slate-500">Not stated on their site as of {CHECKED_ON_LABEL}.</span>}
            </div>
          </div>
        )
      })}
    </div>
  )
}
