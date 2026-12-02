import { readFileSync } from 'node:fs'
import { and, eq, sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { profileColumns } from '@prompttoppt/validation'
import { app } from '../app.ts'
import { db } from '../db/index.ts'
import { extractionLock, presentationVersion, sourceDocument } from '../db/schema.ts'
import { VALUES } from '../assistant/understand.ts'
import { visual } from '../assistant/capabilities/visual.ts'
import type { DataTable } from '../assistant/capabilities/types.ts'
import { loadSources } from '../generation/sources.ts'
import { linkTransport } from './link.ts'
import { searchChunks } from './search.ts'
import { sourceTables } from './source-tables.ts'
import { api, json, makeDeck, origin, rid, setPlan, signUp } from '../test-utils.ts'

/**
 * The scenarios of docs/SOURCE_AWARE_EDITING.md §Phase 3, run on REAL documents through the real routes and database: a generated 150-page PDF with its ground truth (25 figure tables, 40
 * charts, an exact paragraph, a deep fact), two reports, a pricing page that changes. The AI model is the only thing replaced (the project's standard test model); every figure compared
 * below comes from a file or a page, never from the test.
 */
const FIX = (f: string) => readFileSync(new URL(`./fixtures/${f}`, import.meta.url))
const TRUTH = JSON.parse(FIX('large-report.truth.json').toString()) as { pages: number; tables: { page: number; title: string; header: string[]; rows: string[][] }[]; charts: { page: number; title: string }[]; verbatim: { page: number; text: string }; deep: { page: number; text: string } }
const norm = (s: string) => s.replace(/\s+/g, ' ').trim()
const CAN_DRAW = ['title', 'title-body', 'chart', 'table', 'data', 'metrics', 'big-number']
const ask = async (cookie: string, deckId: string, instruction: string, extra: object = {}) => {
  const res = await api(cookie, 'POST', `/presentations/${deckId}/ai-assist`, { instruction, requestId: `req-${rid()}-${rid()}`, canDraw: CAN_DRAW, ...extra })
  return { status: res.status, body: await json(res) }
}
const upload = async (cookie: string, path: string, name: string, bytes: Buffer | string, type: string) => {
  const form = new FormData(); form.set('file', new File([typeof bytes === 'string' ? bytes : new Uint8Array(bytes)], name, { type }))
  return app.request(`/api/v1${path}`, { method: 'POST', headers: { Origin: origin, Cookie: cookie }, body: form })
}
const citeSources = (deckId: string, doc: object, sources: object[], datasets: unknown[] = []) =>
  db.update(presentationVersion).set({ document: { ...doc, sources, datasets } as never }).where(and(eq(presentationVersion.presentationId, deckId), eq(presentationVersion.version, 1)))

describe('1 + 7 + 9 + 10: a large PDF (150 pages, 25 tables, 40 charts)', () => {
  it('is read within limits and completely: 150 of 150 pages, all 25 tables exactly as printed, the 40 chart pages named, a deep fact findable', async () => {
    const u = await signUp('big1'); await setPlan(u.id, 'pro')
    const t0 = Date.now()
    const up = await upload(u.cookie, '/sources/pdf', 'large-report.pdf', FIX('large-report.pdf'), 'application/pdf')
    expect(up.status).toBe(201)
    const sid = (await json(up)).data.id
    expect(Date.now() - t0).toBeLessThan(25_000)
    const [row] = await db.select().from(sourceDocument).where(eq(sourceDocument.id, sid))
    expect(row).toMatchObject({ pagesTotal: 150, pagesRead: 150, truncated: false, status: 'ready', version: 1 })

    const tables = (await json(await api(u.cookie, 'GET', `/sources/${sid}/tables`))).data as { locator: string; header: string[]; rows: string[][] }[]
    expect(tables).toHaveLength(25)
    for (const t of TRUTH.tables) {
      const got = tables.find((x) => x.locator.startsWith(`p. ${t.page} `))
      expect(got, `table of page ${t.page}`).toBeTruthy()
      expect(got!.header).toEqual(t.header); expect(got!.rows).toEqual(t.rows) // every cell exactly as printed
    }

    const deck = await makeDeck(u.id, 2)
    await citeSources(deck.id, deck.doc, [{ id: sid, type: 'pdf', title: 'Zorvex integrated annual report' }])
    const reg = (await json(await api(u.cookie, 'GET', `/presentations/${deck.id}/sources`))).data[0]
    expect(reg).toMatchObject({ status: 'ready', tables: 25, charts: 0 })
    expect(reg.chartPages).toEqual(TRUTH.charts.map((c) => c.page)) // the 40 pages whose caption names a figure, exactly
    expect(reg.can).toMatch(/40 pages name a figure or chart that is drawn as a picture/)

    const hits = await searchChunks(u.id, [sid], 'how many new stores did the Zorvex retail division open in fiscal 2025', 3)
    expect(hits[0]!.locator).toBe(`p. ${TRUTH.deep.page}`); expect(hits[0]!.text).toContain('3,417 new stores')
  })

  it('7: the EXACT words of page 12 are added unchanged with their place; a page that is not there is said, not invented', async () => {
    const u = await signUp('big2'); await setPlan(u.id, 'pro')
    const sid = (await json(await upload(u.cookie, '/sources/pdf', 'large-report.pdf', FIX('large-report.pdf'), 'application/pdf'))).data.id
    const deck = await makeDeck(u.id, 2)
    await citeSources(deck.id, deck.doc, [{ id: sid, type: 'pdf', title: 'Zorvex integrated annual report' }])
    const confirm = (page: number) => ({ confirm: { kind: 'proceed', tasks: [{ family: 'source_text', targets: [], values: { page, sourceId: sid } }], later: [] } })
    const r = await ask(u.cookie, deck.id, 'Add the exact text of page 12', { activeSlideId: deck.doc.slides[0]!.id, ...confirm(12) })
    expect(r.body.data.additions).toHaveLength(1)
    const slide = r.body.data.additions[0].content
    expect(slide.layout).toBe('title-body'); expect(slide.title).toMatch(/^Page 12: large-report/)
    expect(norm(slide.bullets.join(' '))).toContain(norm(TRUTH.verbatim.text)) // the paragraph, word for word
    expect(slide.sources).toEqual([{ sourceId: sid, locator: 'p. 12' }])
    expect(r.body.data.notes.join(' ')).toMatch(/nothing changed or summarised/)
    const none = await ask(u.cookie, deck.id, 'Add the exact text of page 500', { activeSlideId: deck.doc.slides[0]!.id, ...confirm(500) })
    expect(none.body.data.additions ?? []).toEqual([]); expect((none.body.data.refused ?? []).join(' ')).toMatch(/found no text for page 500/)
  })

  it('10 + 9: every table is added exactly once, in parts of 5, with accurate counts; a part asked twice before it is saved gives the same items (a refresh or a failed save loses nothing and duplicates nothing); a part in progress blocks a second click; a crashed holder is taken over', async () => {
    const u = await signUp('big3'); await setPlan(u.id, 'premium') // (25 tables + the deck: more slides than a Pro deck may hold)
    const sid = (await json(await upload(u.cookie, '/sources/pdf', 'large-report.pdf', FIX('large-report.pdf'), 'application/pdf'))).data.id
    const deck = await makeDeck(u.id, 2)
    const sources = [{ id: sid, type: 'pdf', title: 'Zorvex integrated annual report' }]
    await citeSources(deck.id, deck.doc, sources)
    const part = () => ask(u.cookie, deck.id, 'Continue', { activeSlideId: deck.doc.slides[0]!.id, confirm: { kind: 'proceed', tasks: [{ family: 'visual', targets: [], values: { make: ['table'], all: true, from: 'sources', sourceId: sid } }], later: [] } })
    const locs = (b: any) => (b.data.datasets as { sources: { locator: string }[] }[]).map((d) => d.sources[0]!.locator)
    const saved: unknown[] = []

    const first = await part()
    expect(first.body.data.continuation).toMatchObject({ part: 1, parts: 5, total: 25, done: 5, remaining: 20, tables: 5 })
    const again = await part() // (the browser was refreshed before the first part was saved: the same part comes back)
    expect(locs(again.body)).toEqual(locs(first.body))
    saved.push(...first.body.data.datasets)
    await citeSources(deck.id, deck.doc, sources, saved)

    // a part is in progress (another click, another tab): the second request is refused politely, not run
    await db.insert(extractionLock).values({ presentationId: deck.id })
    const blocked = await part()
    expect(blocked.body.data.additions ?? []).toEqual([]); expect(blocked.body.data.reply).toMatch(/still being added/)
    // …and a holder that crashed two minutes ago is taken over
    await db.update(extractionLock).set({ lockedAt: sql`now() - interval '3 minutes'` }).where(eq(extractionLock.presentationId, deck.id))

    const seen = new Set(locs(first.body))
    let parts = 1, last: any = first
    for (; parts < 8; parts++) {
      const r = await part()
      if (!(r.body.data.additions ?? []).length) { last = r; break }
      const l = locs(r.body)
      for (const x of l) { expect(seen.has(x), `duplicate ${x}`).toBe(false); seen.add(x) }
      saved.push(...r.body.data.datasets)
      await citeSources(deck.id, deck.doc, sources, saved)
      last = r
      if (r.body.data.continuation.remaining === 0) { parts++; break }
    }
    expect(parts).toBe(5)
    expect(last.body.data.continuation).toMatchObject({ finished: true, done: 25, total: 25, remaining: 0 })
    expect(seen.size).toBe(25)
    // every table slide carries the page's own cells
    const afterAll = await part()
    expect((afterAll.body.data.already ?? []).join(' ')).toMatch(/already in this deck/)
    expect(afterAll.body.data.additions ?? []).toEqual([])
    expect(saved).toHaveLength(25)
    const byLoc = new Map((saved as { sources: { locator: string }[]; rows: unknown[][] }[]).map((d) => [d.sources[0]!.locator, d]))
    for (const t of TRUTH.tables) expect(byLoc.get(`p. ${t.page} — table 1`)!.rows.length).toBe(t.rows.length)
  })

  it('10: two clicks at the same moment add one part, not two', async () => {
    const u = await signUp('big4'); await setPlan(u.id, 'premium')
    const sid = (await json(await upload(u.cookie, '/sources/pdf', 'large-report.pdf', FIX('large-report.pdf'), 'application/pdf'))).data.id
    const deck = await makeDeck(u.id, 2)
    await citeSources(deck.id, deck.doc, [{ id: sid, type: 'pdf', title: 'Zorvex integrated annual report' }])
    const click = () => ask(u.cookie, deck.id, 'Continue', { activeSlideId: deck.doc.slides[0]!.id, confirm: { kind: 'proceed', tasks: [{ family: 'visual', targets: [], values: { make: ['table'], all: true, from: 'sources', sourceId: sid } }], later: [] } })
    const [a, b] = await Promise.all([click(), click()])
    const sets = [a, b].map((r) => ((r.body.data.datasets ?? []) as { sources: { locator: string }[] }[]).map((d) => d.sources[0]!.locator))
    const added = sets.filter((s) => s.length > 0)
    expect(added.length).toBeGreaterThanOrEqual(1)
    for (const s of added) expect(s).toEqual(added[0]) // (whatever ran, it is the same first part: applying either adds the same five tables once)
    expect(added[0]).toHaveLength(5)
  })
})

describe('2: comparing two reports', () => {
  it('both reports\' own figures, side by side, never mixed: each series from its own file, with its unit and period', async () => {
    const u = await signUp('cmp1'); await setPlan(u.id, 'pro')
    const a = (await json(await upload(u.cookie, '/sources/file', 'acme-report.csv', 'Year,Revenue (USD m)\n2023,1200\n2024,1350\n2025,1500\n', 'text/csv'))).data.id
    const b = (await json(await upload(u.cookie, '/sources/file', 'beta-report.csv', 'Year,Revenue (USD m)\n2023,900\n2024,1100\n2025,1250\n', 'text/csv'))).data.id
    const found = await sourceTables(u.id, [a, b])
    const tables: DataTable[] = found.map((t) => ({ id: t.id, title: t.title, where: `${t.sourceTitle} — ${t.locator}`, header: t.header, rows: t.rows, columns: profileColumns(t.header, t.rows), origin: 'source', sourceId: t.sourceId, locator: t.locator, attached: true }))
    expect(tables).toHaveLength(2)
    const [ta, tb] = [tables.find((t) => t.sourceId === a)!, tables.find((t) => t.sourceId === b)!]
    let seen: any = null
    const ctx = {
      virtual: { aspectRatio: '16:9', theme: { colors: { primary: '#112233', secondary: '#445566', accent: '#778899', textPrimary: '#000000' } }, sources: [{ id: a, type: 'csv', title: 'acme-report' }, { id: b, type: 'csv', title: 'beta-report' }], datasets: [], slides: [{ id: 's1', layoutId: 'blank', locked: false, elements: [] }] },
      state: { focus: { current: 's1' } }, instruction: 'compare the revenue from both reports', dataTables: async () => tables, dataTexts: async () => [], newId: (() => { let n = 0; return () => `c${++n}` })(),
      write: async (req: { input: any }) => { seen = req.input; return { table: 'combine', items: 'rows', series: [], tableView: 'same', title: 'Revenue compared', combine: [{ table: ta.id, items: 'rows', label: 'Year', series: ['Revenue (USD m)'], as: ['Acme'] }, { table: tb.id, items: 'rows', label: 'Year', series: ['Revenue (USD m)'], as: ['Beta'] }] } },
    } as never
    const step = await visual.run(ctx, [], VALUES.visual.parse({ make: ['chart', 'table'], from: 'sources' }))
    expect(step.refused ?? []).toEqual([]); expect(step.ask).toBeUndefined()
    const chart = (step.ops[0] as { content: { chart: { labels: string[]; series: { name: string; values: number[] }[] } } }).content.chart
    expect(chart.labels).toEqual(['2023', '2024', '2025'])
    expect(chart.series).toEqual([{ name: 'Acme', values: [1200, 1350, 1500] }, { name: 'Beta', values: [900, 1100, 1250] }])
    const ds = step.slideOps!.datasets![0]!
    expect(ds.sources.map((s) => s.sourceId).sort()).toEqual([a, b].sort()) // both sources cited
    expect(seen.tables.length).toBe(2)
  })
})

describe('3 + 4 + 5: a pricing page that changes, and the version history', () => {
  const page = (pro: string) => `<!doctype html><html><head><title>Acme pricing</title></head><body><main><article><h1>Acme pricing</h1><p>Simple pricing for every team that wants to present better, with no hidden fees at all.</p><table><caption>Plans</caption><thead><tr><th>Plan</th><th>Price (₹ per month)</th></tr></thead><tbody><tr><td>Pro</td><td>${pro}</td></tr><tr><td>Gold</td><td>700</td></tr><tr><td>Premium</td><td>1300</td></tr></tbody></table></article></main></body></html>`
  it('the pricing table is added exactly; after the page changes the newer version is detected, the first stays, and the newer figures are added only when the deck is moved to it', async () => {
    let html = page('300')
    const was = linkTransport.fetch
    linkTransport.fetch = async () => new Response(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } })
    try {
      const u = await signUp('prc1'); await setPlan(u.id, 'pro')
      const v1 = (await json(await api(u.cookie, 'POST', '/sources/url', { url: 'https://shop.example.com/pricing' }))).data.id
      const deck = await makeDeck(u.id, 2)
      await citeSources(deck.id, deck.doc, [{ id: v1, type: 'url', title: 'Acme pricing', url: 'https://shop.example.com/pricing' }])
      const addAll = (sid: string) => ask(u.cookie, deck.id, 'Continue', { activeSlideId: deck.doc.slides[0]!.id, confirm: { kind: 'proceed', tasks: [{ family: 'visual', targets: [], values: { make: ['table'], all: true, from: 'sources', sourceId: sid } }], later: [] } })
      const first = await addAll(v1)
      expect(first.body.data.additions).toHaveLength(1)
      expect(first.body.data.additions[0].content.table.rows).toEqual([['Pro', '300'], ['Gold', '700'], ['Premium', '1300']])
      expect(first.body.data.datasets[0].sources).toEqual([{ sourceId: v1, locator: expect.stringMatching(/table/) }])

      html = page('350')
      const changed = (await json(await api(u.cookie, 'POST', `/sources/${v1}/refetch`))).data
      expect(changed).toMatchObject({ changed: true, version: 2 })
      const reg = (await json(await api(u.cookie, 'GET', `/presentations/${deck.id}/sources`))).data[0]
      expect(reg).toMatchObject({ id: v1, version: 1 }); expect(reg.newer).toMatchObject({ id: changed.id, version: 2 })
      // the deck still has the ORIGINAL: nothing new is added for it, the saved slide keeps 300
      await citeSources(deck.id, deck.doc, [{ id: v1, type: 'url', title: 'Acme pricing', url: 'https://shop.example.com/pricing' }], first.body.data.datasets)
      expect((await addAll(v1)).body.data.additions ?? []).toEqual([])
      // the person moves the deck to version 2: now the 350 is what is added, citing version 2
      await citeSources(deck.id, deck.doc, [{ id: changed.id, type: 'url', title: 'Acme pricing', url: 'https://shop.example.com/pricing' }], first.body.data.datasets)
      const second = await addAll(changed.id)
      expect(second.body.data.additions[0].content.table.rows).toEqual([['Pro', '350'], ['Gold', '700'], ['Premium', '1300']])
      expect(second.body.data.datasets[0].sources[0].sourceId).toBe(changed.id)
      // 4: the historical version is still there with its own words
      const old = (await loadSources(u.id, [v1]))[0]!
      expect(old.text).toContain('300'); expect(old.text).not.toContain('350')
      expect((await loadSources(u.id, [changed.id]))[0]!.text).toContain('350')
      // 5: what changed, from the diff
      const diff = (await json(await api(u.cookie, 'GET', `/sources/${changed.id}/diff`))).data
      expect(diff.tablesChanged[0].examples).toEqual([{ row: 'Pro', column: 'Price (₹ per month)', before: '300', after: '350' }])
    } finally { linkTransport.fetch = was }
  })
})
