import { readFileSync } from 'node:fs'
import { and, eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { db } from '../db/index.ts'
import { presentationVersion } from '../db/schema.ts'
import { linkTransport } from '../sources/link.ts'
import { renderAvailable, renderTransport } from '../sources/render.ts'
import { api, json, makeDeck, signUp } from '../test-utils.ts'

const FIX = (f: string) => readFileSync(new URL(`../sources/render-fixtures/${f}`, import.meta.url), 'utf8')
const LIB = (p: string) => readFileSync(new URL(`../../node_modules/${p}`, import.meta.url))
const page = (name: string) => new Response(FIX(name), { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } })
const FILES: Record<string, () => Response> = {
  '/chartjs': () => page('chartjs.html'), '/xhr': () => page('xhr.html'), '/spa': () => page('spa.html'), '/canvas-only': () => page('canvas-only.html'), '/canvas-json': () => page('canvas-json.html'),
  '/static/chart.umd.js': () => new Response(LIB('chart.js/dist/chart.umd.js'), { headers: { 'content-type': 'text/javascript' } }),
  '/api/revenue-history': () => new Response(JSON.stringify({ rows: [{ period: 'Q1', revenue: 4206 }, { period: 'Q2', revenue: 5405 }, { period: 'Q3', revenue: 5533 }] }), { headers: { 'content-type': 'application/json' } }),
}
const serve = async (url: string) => { const r = FILES[new URL(url).pathname]; return r ? r() : new Response('{}', { headers: { 'content-type': 'application/json' } }) }
const oldRender = renderTransport.fetch, oldLink = linkTransport.fetch
beforeAll(() => { renderTransport.fetch = (u) => serve(u); linkTransport.fetch = (u) => serve(u) as never })
afterAll(() => { renderTransport.fetch = oldRender; linkTransport.fetch = oldLink })

const available = await renderAvailable()
describe.skipIf(!available)('web pages that draw with script, added as sources', () => {
  it('"read it with a browser": the chart library\'s exact data becomes a chart table; the registry says it was read with a browser', async () => {
    const u = await signUp('rnd1')
    const made = await api(u.cookie, 'POST', '/sources/url', { url: 'https://charts.example.com/chartjs', render: true })
    expect(made.status).toBe(201)
    const id = (await json(made)).data.id
    const tables = (await json(await api(u.cookie, 'GET', `/sources/${id}/tables`))).data
    const t = tables.find((x: any) => /Chart\.js/.test(x.locator))
    expect(t.origin).toBe('render'); expect(t.header).toEqual(['label', 'Revenue', 'Profit']); expect(t.rows).toEqual([['2023', '120.5', '18'], ['2024', '150', '24.5'], ['2025', '171.25', '36.4']])
    const deck = await makeDeck(u.id, 2)
    await db.update(presentationVersion).set({ document: { ...deck.doc, sources: [{ id, type: 'url', title: 'Acme results (Chart.js)', url: 'https://charts.example.com/chartjs' }] } as never }).where(and(eq(presentationVersion.presentationId, deck.id), eq(presentationVersion.version, 1)))
    const reg = (await json(await api(u.cookie, 'GET', `/presentations/${deck.id}/sources`))).data[0]
    expect(reg).toMatchObject({ readMode: 'browser', canRender: true, canRefetch: true }); expect(reg.charts).toBeGreaterThanOrEqual(1)
  })

  it('a page first read as fetched (no figures) and then with a browser: a NEW version holds what the script drew and the limits; the first version is untouched', async () => {
    const u = await signUp('rnd2')
    const v1 = (await json(await api(u.cookie, 'POST', '/sources/url', { url: 'https://charts.example.com/xhr' }))).data.id
    expect((await json(await api(u.cookie, 'GET', `/sources/${v1}/tables`))).data).toEqual([]) // (as fetched: a loading message, no table)
    const r = await api(u.cookie, 'POST', `/sources/${v1}/render`)
    expect(r.status).toBe(201)
    const d = (await json(r)).data
    expect(d).toMatchObject({ changed: true, version: 2 })
    // no credits yet (the allowance is granted on first use of the app): the chart picture is NOT read, said with the reason, nothing charged, nothing estimated
    expect(d.limitations.join(' ')).toMatch(/1 chart drawn on a canvas could not be read \(there are not enough credits to read them\); nothing was estimated/)
    expect(d.creditsCharged).toBe(0)
    const t2 = (await json(await api(u.cookie, 'GET', `/sources/${d.id}/tables`))).data
    expect(t2.some((t: any) => t.rows.some((row: string[]) => row[0] === 'Q2' && row[1] === '5405'))).toBe(true)
    expect((await json(await api(u.cookie, 'GET', `/sources/${v1}/tables`))).data).toEqual([])
    const again = (await json(await api(u.cookie, 'POST', `/sources/${d.id}/render`))).data
    expect(again).toMatchObject({ changed: false, version: 2 })
  })

  it('a page with nothing readable as fetched is tried in the browser by itself; a stranger cannot read another person\'s page', async () => {
    const u = await signUp('rnd3'); const other = await signUp('rnd4')
    const r = await api(u.cookie, 'POST', '/sources/url', { url: 'https://charts.example.com/spa' })
    expect(r.status).toBe(201)
    const id = (await json(r)).data.id
    const t = (await json(await api(u.cookie, 'GET', `/sources/${id}/tables`))).data
    expect(t[0].rows).toEqual([['Jan', '1200'], ['Feb', '1500'], ['Mar', '1900']])
    expect((await api(other.cookie, 'POST', `/sources/${id}/render`)).status).toBe(404)
  })

  it('a chart drawn on a canvas with no data is photographed and its PRINTED values read (one picture charged); a picture with nothing is free', async () => {
    const u = await signUp('rnd5'); await api(u.cookie, 'GET', '/me/entitlements')
    const balance = async () => (await json(await api(u.cookie, 'GET', '/me/entitlements'))).data.credits?.balance
    const before = await balance()
    const r = await api(u.cookie, 'POST', '/sources/url', { url: 'https://charts.example.com/canvas-only', render: true })
    expect(r.status).toBe(201)
    const d = (await json(r)).data
    expect(d.creditsCharged).toBe(4)
    expect(d.limitations.join(' ')).toMatch(/1 chart was read from a picture of the chart: only the values printed on it were taken/)
    expect(d.limitations.join(' ')).not.toMatch(/does not expose its data/)
    const t = (await json(await api(u.cookie, 'GET', `/sources/${d.id}/tables`))).data
    const pic = t.find((x: any) => x.locator === 'chart picture 1')
    expect(pic.rows).toEqual([['Alpha', '42'], ['Beta', '35'], ['Gamma', '23']])
    if (before !== undefined) expect(await balance()).toBe(before - 4)
  })

  it('a canvas chart drawn from data the page loaded: the loaded data is taken exactly and the picture is NOT read again (no credits, said)', async () => {
    const u = await signUp('rnd6'); await api(u.cookie, 'GET', '/me/entitlements')
    const d = (await json(await api(u.cookie, 'POST', '/sources/url', { url: 'https://charts.example.com/canvas-json', render: true }))).data
    expect(d.creditsCharged).toBe(0)
    expect(d.limitations.join(' ')).toMatch(/The page's 1 canvas chart was not read as pictures: the chart data the page itself loaded \(1 series table\) was taken instead, exactly/)
    const t = (await json(await api(u.cookie, 'GET', `/sources/${d.id}/tables`))).data
    expect(t.find((x: any) => x.locator.startsWith('chart data:')).rows).toEqual([['Q1', '4206'], ['Q2', '5405'], ['Q3', '5533']])
  })
}, 300_000)
