import { checkedLabel, rowsOf, type Competitor } from '@/lib/competitors'

/**
 * A source named by the page it is (owner 2026-12-16: "magicslides.app, magicslides.app, magicslides.app" read as the same link three times): the home page, the pricing page, a help
 * article. The same name twice in one cell is numbered, so every link in a cell reads differently.
 */
export function sourceNames(urls: string[]): string[] {
  const name = (u: string) => {
    const { hostname, pathname } = new URL(u)
    const path = pathname.replace(/\/+$/, '')
    if (!path) return 'home page'
    if (/^(help|support)\./.test(hostname) || /\/articles?\//.test(path)) return 'help article'
    const last = decodeURIComponent(path.split('/').pop()!).replace(/-/g, ' ').replace(/^addon$/, 'add-on')
    return /page$/.test(last) ? last : `${last} page`
  }
  const names = urls.map(name)
  return names.map((n, i) => (names.filter((x) => x === n).length > 1 ? `${n} ${names.slice(0, i + 1).filter((x) => x === n).length}` : n))
}

/**
 * SlidesDone against one tool, row by row. A row where the vendor's own site does not say is shown as "Not stated on their site", never guessed. Every vendor cell names the official
 * page(s) it was read on, each by what it is (a nofollow link). On a phone each row stacks, with the product name above each answer; from md up it is a three-column grid.
 */
export function ComparisonTable({ them, ours }: { them: Competitor; ours: Record<string, string> }) {
  return (
    <div className="rounded-2xl border-2 border-foreground bg-white overflow-hidden" role="table" aria-label={`SlidesDone compared with ${them.name}`}>
      <div role="row" className="hidden md:grid md:grid-cols-[170px_1fr_1fr] bg-secondary border-b-2 border-foreground font-heading font-extrabold text-sm">
        <div role="columnheader" className="p-4"><span className="sr-only">Feature</span></div>
        <div role="columnheader" className="p-4 border-l-2 border-foreground">SlidesDone</div>
        <div role="columnheader" className="p-4 border-l-2 border-foreground">{them.name}</div>
      </div>
      {rowsOf(them).map(([key, label]) => {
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
                  <span className="text-xs text-slate-500">Source ({them.name}): {sourceNames(f.src).map((n, i) => <span key={f.src[i]}>{i > 0 ? ', ' : ''}<a href={f.src[i]} rel="nofollow noopener noreferrer" target="_blank" className="underline underline-offset-2">{n}</a></span>)}</span>
                </>
              ) : <span className="text-slate-500">Not stated on their site as of {checkedLabel(them)}.</span>}
            </div>
          </div>
        )
      })}
    </div>
  )
}
