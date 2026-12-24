import { int, pct } from '@/lib/format'
import { DataTable, EmptyNote, Panel, SectionPage, Stat, Stats, TimeBars, useSection } from '../ui'

interface Data {
  apps: { clientId: string; app: string; connected: number; active: number }[]
  byTool: { app: string; tool: string; calls: number; worked: number; broke: number }[]
  byDay: { day: string; calls: number }[]
  stopped: { tool: string; result: string; calls: number }[]
  totals: { connected: number; active: number; calls: number; worked: number; broke: number }
}

/** What a result code of the connector (services/api/src/connector/tool.ts) means in plain words. */
const WHY: Record<string, string> = {
  failed: 'Something broke on our side', refused: 'Could not be done (for example no such presentation)', to_correct: 'The app had to correct its slides', changed_since: 'The person changed the deck meanwhile',
  UPGRADE_REQUIRED: 'Not in the person\'s plan', LIMIT_REACHED: 'The person reached a plan limit',
}

/** Owner section: Claude and ChatGPT connected to SlidesDone. Counts per app, tool and day; no person's name, request or slide is kept. */
export default function ConnectedApps() {
  const r = useSection<Data>('/connected-apps')
  const d = r.data
  return (
    <SectionPage title="Connected apps" subtitle="People who use SlidesDone from Claude or ChatGPT, and how well each tool works there." error={r.error} loading={r.loading && !d}>
      {d && (
        <>
          <Stats>
            <Stat title="People connected" value={int(d.totals.connected)} sub="Now, whatever the dates above" />
            <Stat title="Active" value={int(d.totals.active)} sub="Used it in the last 30 days" />
            <Stat title="Calls" value={int(d.totals.calls)} sub="Things the apps asked for in this range" />
            <Stat title="Worked" value={d.totals.calls ? pct(d.totals.worked / d.totals.calls) : '—'} sub={`${int(d.totals.broke)} broke on our side`} />
          </Stats>
          <Panel title="Calls per day" note="Days are UTC. Your own tests are counted too.">
            {d.byDay.length ? <TimeBars label="Calls per day" points={d.byDay.map((x) => ({ t: x.day, v: x.calls }))} format={int} /> : <EmptyNote>No app has asked for anything in this range.</EmptyNote>}
          </Panel>
          <Panel title="Apps" note="“Connected” = people who pressed Allow and have not disconnected.">
            {d.apps.length ? <DataTable rows={d.apps} rowKey={(a) => a.clientId} columns={[
              { header: 'App', cell: (a) => <span title={a.clientId}>{a.app}</span> },
              { header: 'Connected', cell: (a) => int(a.connected), align: 'right' },
              { header: 'Active in 30 days', cell: (a) => int(a.active), align: 'right' },
            ]} /> : <EmptyNote>Nobody has connected an app yet.</EmptyNote>}
          </Panel>
          {d.byTool.length > 0 && (
            <Panel title="By tool">
              <DataTable rows={d.byTool} rowKey={(t) => `${t.app} ${t.tool}`} columns={[
                { header: 'Tool', cell: (t) => t.tool },
                { header: 'App', cell: (t) => t.app },
                { header: 'Calls', cell: (t) => int(t.calls), align: 'right' },
                { header: 'Worked', cell: (t) => pct(t.worked / t.calls), align: 'right' },
              ]} />
            </Panel>
          )}
          {d.stopped.length > 0 && (
            <Panel title="What stopped a call" note="Refusals are normal: the app reads the reason and tries again. “Broke on our side” should be zero; the server log has the details (connector_failed).">
              <DataTable rows={d.stopped} rowKey={(s) => `${s.tool} ${s.result}`} columns={[
                { header: 'Tool', cell: (s) => s.tool },
                { header: 'Why', cell: (s) => WHY[s.result] ?? s.result },
                { header: 'Times', cell: (s) => int(s.calls), align: 'right' },
              ]} />
            </Panel>
          )}
        </>
      )}
    </SectionPage>
  )
}
