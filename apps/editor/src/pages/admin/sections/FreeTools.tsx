import { WEB_URL } from '@/lib/env'
import { int, pct } from '@/lib/format'
import { DataTable, EmptyNote, Panel, SectionPage, Stat, Stats, TimeBars, useSection } from '../ui'

interface Row { tool: string; run: number; use: number }
interface Day { day: string; run: number; use: number }
interface Data { byTool: Row[]; byDay: Day[]; totals: { run: number; use: number } }

/** The tool's address as the visitor sees it. */
const href = (tool: string) => `/free-tools/${tool}`

/**
 * Owner section: which free tools people really use (counted since 2026-12-21). "Results" = the tool produced its result; "Taken" = the visitor downloaded, copied or carried it into the
 * editor. Anonymous counts per tool and day: no one's name, file or text is stored. Use it to decide which tools deserve more work (and which neighbours to build).
 */
export default function FreeTools() {
  const r = useSection<Data>('/free-tools')
  const d = r.data
  const used = d?.byTool.filter((t) => t.run + t.use > 0) ?? []
  return (
    <SectionPage title="Free tools" subtitle="How often each free tool gave a result, and how often the visitor took it (downloaded, copied or sent it to the editor)." error={r.error} loading={r.loading && !d}>
      {d && (
        <>
          <Stats>
            <Stat title="Results" value={int(d.totals.run)} sub="Times a tool produced its result" />
            <Stat title="Taken" value={int(d.totals.use)} sub="Downloaded, copied or sent to the editor" />
            <Stat title="Tools used" value={`${used.length} of ${d.byTool.length}`} sub="With at least one count in this range" />
            <Stat title="Busiest tool" value={used[0] ? used[0].tool : '—'} sub={used[0] ? `${int(used[0].run)} results` : 'Nothing counted yet'} />
          </Stats>
          <Panel title="Results per day" note="Counting started on 21 December 2026, so earlier days are empty. Days are UTC. Your own tests are counted too.">
            {d.byDay.length ? <TimeBars label="Results per day" points={d.byDay.map((x) => ({ t: x.day, v: x.run }))} format={int} /> : <EmptyNote>No tool has been used in this range.</EmptyNote>}
          </Panel>
          <Panel title="By tool" note="Sorted by use. “Taken” is the share of results the visitor took away: a low share means the result is not what they wanted.">
            <DataTable rows={d.byTool} rowKey={(t) => t.tool} columns={[
              { header: 'Tool', cell: (t) => <a href={`${WEB_URL}${href(t.tool)}`} target="_blank" rel="noreferrer" className="text-primary underline">{t.tool}</a> },
              { header: 'Results', cell: (t) => int(t.run), align: 'right' },
              { header: 'Taken', cell: (t) => int(t.use), align: 'right' },
              { header: 'Taken ÷ results', cell: (t) => (t.run ? pct(Math.min(1, t.use / t.run)) : '—'), align: 'right' },
            ]} />
          </Panel>
        </>
      )}
    </SectionPage>
  )
}
