import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { produce } from 'immer'
import { composeSlide, getTheme } from '@prompttoppt/theme'
import { recoverDocs, type Presentation, type SlideContent } from '@prompttoppt/validation'
import type { RequestOutcome } from '@prompttoppt/api-client'
import { saveStatusMessage, saveStatusText, type LocalCopy, type SaveStatus } from './autosave'
import { RESTORED_MS, probeNow, reportOutcome, resetConnectivity, useConnectivity } from '@/lib/connectivity'
import { isChunkError } from '@/components/AppErrorBoundary'

/**
 * The editor's reliability rules that do not need a browser: what the save status may claim, how edits from an earlier session are put back,
 * and how the connection monitor reads what really happens. The browser side (offline, server down, a closed tab) is driven in e2e.
 */

let n = 0
const gen = () => `id${++n}`
const contents: SlideContent[] = [
  { layout: 'title', title: 'Deck', subtitle: 'Sub', speakerNotes: '', sources: [] },
  { layout: 'title-body', title: 'Body', bullets: ['a', 'b'], speakerNotes: '', sources: [] },
  { layout: 'title-body', title: 'More', bullets: ['x', 'y'], speakerNotes: '', sources: [] },
]
const mk = (): Presentation => {
  const theme = getTheme('cobalt')
  return { schemaVersion: 1, id: 'p1', title: 'T', aspectRatio: '16:9', language: 'en', theme, sources: [], slides: contents.map((c, i) => ({ id: `s${i}`, locked: false, validation: { status: 'pending' as const, issues: [] }, ...composeSlide(c, theme, '16:9', gen) })) }
}
const titleId = (d: Presentation, si: number) => d.slides[si]!.elements.find((e) => e.type === 'text' && e.role === 'title')!.id
const moveTitle = (d: Presentation, si: number, x: number) => produce(d, (z) => { z.slides[si]!.elements.find((e) => e.id === titleId(d, si))!.x = x })

describe('recoverDocs: edits from an earlier session on top of a newer server copy', () => {
  beforeEach(() => { n = 0 })

  it('nothing of mine changed: the server copy stays, nothing to save', () => {
    const base = mk()
    const theirs = moveTitle(base, 1, 300)
    const r = recoverDocs(base, base, theirs)
    expect(r.changed).toBe(false)
    expect(r.doc).toBe(theirs)
  })

  it('different slides changed on each side: both kept, no conflict', () => {
    const base = mk()
    const mine = moveTitle(base, 0, 111)
    const theirs = moveTitle(base, 2, 222)
    const r = recoverDocs(base, mine, theirs)
    expect(r.conflicts).toBe(0)
    expect(r.changed).toBe(true)
    expect(r.doc.slides[0]!.elements.find((e) => e.id === titleId(base, 0))!.x).toBe(111)
    expect(r.doc.slides[2]!.elements.find((e) => e.id === titleId(base, 2))!.x).toBe(222)
  })

  it('the same slide changed on both sides: mine wins for what I changed, and it is counted as a conflict', () => {
    const base = mk()
    const mine = moveTitle(base, 1, 111)
    const theirs = produce(moveTitle(base, 1, 222), (d) => { d.slides[1]!.speakerNotes = 'their note' })
    const r = recoverDocs(base, mine, theirs)
    expect(r.conflicts).toBe(1)
    expect(r.doc.slides[1]!.elements.find((e) => e.id === titleId(base, 1))!.x).toBe(111)
    expect(r.doc.slides[1]!.speakerNotes).toBe('their note') // what they changed and I did not stays theirs
  })

  it('a slide I edited that they deleted comes back, after the slide it followed', () => {
    const base = mk()
    const mine = moveTitle(base, 1, 111)
    const theirs = produce(base, (d) => { d.slides.splice(1, 1) })
    const r = recoverDocs(base, mine, theirs)
    expect(r.doc.slides.map((s) => s.id)).toEqual(['s0', 's1', 's2'])
    expect(r.conflicts).toBe(1)
  })

  it('a slide they added and a slide I added are both there', () => {
    const base = mk()
    const mine = produce(base, (d) => { const s = JSON.parse(JSON.stringify(d.slides[1]!)); s.id = 'mineNew'; s.elements.forEach((e: { id: string }) => { e.id = `m-${e.id}` }); d.slides.push(s) })
    const theirs = produce(base, (d) => { const s = JSON.parse(JSON.stringify(d.slides[2]!)); s.id = 'theirNew'; s.elements.forEach((e: { id: string }) => { e.id = `t-${e.id}` }); d.slides.splice(1, 0, s) })
    const r = recoverDocs(base, mine, theirs)
    const ids = r.doc.slides.map((s) => s.id)
    expect(ids).toContain('mineNew')
    expect(ids).toContain('theirNew')
    expect(r.conflicts).toBe(0)
  })

  it('a slide I deleted that they did not touch is deleted', () => {
    const base = mk()
    const mine = produce(base, (d) => { d.slides.splice(2, 1) })
    const theirs = moveTitle(base, 0, 50)
    const r = recoverDocs(base, mine, theirs)
    expect(r.doc.slides.map((s) => s.id)).toEqual(['s0', 's1'])
  })
})

describe('save status: only true statements', () => {
  const statuses: SaveStatus[] = ['saved', 'dirty', 'saving', 'offline', 'retrying', 'auth', 'conflict', 'error']
  const locals: LocalCopy[] = ['none', 'written', 'failed']

  it('"Saved" is said only for the server-confirmed state', () => {
    for (const s of statuses) for (const l of locals) {
      const t = saveStatusText(s, l).text
      if (s !== 'saved') expect(t, `${s}/${l}`).not.toMatch(/^Saved$/)
    }
    expect(saveStatusText('saved', 'none').text).toBe('Saved')
  })

  it('"on this device" appears only when the local write worked', () => {
    for (const s of statuses) for (const l of locals) {
      const words = `${saveStatusText(s, l).text} ${saveStatusMessage(s, l, null) ?? ''}`
      if (l !== 'written') expect(words, `${s}/${l}`).not.toMatch(/on this device/)
    }
    expect(saveStatusText('offline', 'written').text).toMatch(/saved on this device/)
    expect(saveStatusMessage('offline', 'written', null)).toMatch(/saved on this device/)
  })

  it('when nothing but the tab holds the edits, the person is told to keep it open', () => {
    expect(saveStatusText('offline', 'failed')).toEqual({ text: 'Offline · not saved', tone: 'bad' })
    for (const s of ['offline', 'retrying', 'auth', 'error'] as const) expect(saveStatusMessage(s, 'failed', null)).toMatch(/Keep this tab open/)
  })

  it('a refusal says why (the server sentence)', () => {
    expect(saveStatusMessage('error', 'written', 'This presentation is too large to save.')).toMatch(/^This presentation is too large to save\./)
  })
})

describe('connection monitor', () => {
  const answer = (o: Partial<RequestOutcome> = {}): RequestOutcome => ({ kind: 'answer', status: 200, fromApi: true, ms: 120, method: 'GET', limitMs: 20_000, ...o })
  const noAnswer = (kind: 'network' | 'timeout' = 'network'): RequestOutcome => ({ kind, status: 0, fromApi: false, ms: 50, method: 'PUT', limitMs: 60_000 })
  let health: 'ok' | 'none' | 502 = 'ok'
  let site = true
  beforeEach(() => {
    vi.useFakeTimers()
    resetConnectivity()
    health = 'ok'; site = true
    vi.stubGlobal('location', { origin: 'http://editor.test' })
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (url.endsWith('/health')) { if (health === 'none') throw new TypeError('Failed to fetch'); return new Response('{}', { status: health === 'ok' ? 200 : health }) }
      if (!site) throw new TypeError('Failed to fetch')
      return new Response(null, { status: 200 })
    }))
  })
  afterEach(() => { resetConnectivity(); vi.useRealTimers(); vi.unstubAllGlobals() })

  it('normal answers keep it online and send nothing extra', () => {
    for (let i = 0; i < 6; i++) reportOutcome(answer())
    expect(useConnectivity.getState().state).toBe('online')
    expect(fetch).not.toHaveBeenCalled()
  })

  it('slow answers make it unstable; quick ones bring it back', () => {
    for (let i = 0; i < 3; i++) reportOutcome(answer({ ms: 9000 }))
    expect(useConnectivity.getState().state).toBe('unstable')
    for (let i = 0; i < 5; i++) reportOutcome(answer())
    expect(useConnectivity.getState().state).toBe('online')
  })

  it('a long AI answer is not "slow" for its kind (judged against its own time limit)', () => {
    for (let i = 0; i < 4; i++) reportOutcome(answer({ ms: 40_000, limitMs: 240_000 }))
    expect(useConnectivity.getState().state).toBe('online')
  })

  it('a proxy 502 (not our API envelope) means the server is down; an API 503 answer does not', () => {
    reportOutcome(answer({ status: 503, fromApi: true }))
    expect(useConnectivity.getState().state).toBe('online')
    reportOutcome(answer({ status: 502, fromApi: false }))
    expect(useConnectivity.getState().state).toBe('server_down')
    expect(useConnectivity.getState().reconnecting).toBe(true)
  })

  it('no answer: the probe tells "our API is down" (the site answers) from "nothing of ours answers"', async () => {
    health = 'none'; site = true
    expect(await probeNow()).toBe('server_down')
    resetConnectivity()
    health = 'none'; site = false
    expect(await probeNow()).toBe('unreachable')
  })

  it('a request without an answer probes once; a healthy probe clears it', async () => {
    reportOutcome(noAnswer())
    expect(useConnectivity.getState().state).toBe('unstable')
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(1))
    await vi.waitFor(() => expect(useConnectivity.getState().state).toBe('online'))
  })

  it('while down it retries with backoff, then reports the way back', async () => {
    health = 'none'; site = false
    await probeNow()
    expect(useConnectivity.getState().state).toBe('unreachable')
    const calls = () => (fetch as unknown as { mock: { calls: unknown[] } }).mock.calls.length
    const before = calls()
    await vi.advanceTimersByTimeAsync(1000)
    expect(calls()).toBe(before) // not before the first wait (2 s)
    await vi.advanceTimersByTimeAsync(2000)
    expect(calls()).toBeGreaterThan(before)
    health = 'ok'
    await vi.waitFor(async () => { await vi.advanceTimersByTimeAsync(500); expect(useConnectivity.getState().state).toBe('online') })
    expect(useConnectivity.getState().restoredAt).not.toBeNull() // "back online" shows…
    expect(useConnectivity.getState().reconnecting).toBe(false)
    await vi.advanceTimersByTimeAsync(RESTORED_MS + 10)
    expect(useConnectivity.getState().restoredAt).toBeNull() // …for a few seconds
  })
})

describe('crash screen', () => {
  it('knows a missing page file (a new version was deployed) from a real failure', () => {
    expect(isChunkError(new TypeError('Failed to fetch dynamically imported module: https://app.slidesdone.app/assets/EditorPage-abc.js'))).toBe(true)
    expect(isChunkError(new TypeError('Importing a module script failed.'))).toBe(true)
    expect(isChunkError(new Error("Cannot read properties of undefined (reading 'x')"))).toBe(false)
  })
})

describe('one id per action (lib/stable-key.ts)', () => {
  it('the same inputs keep their id; new inputs or a finished action get a new one', async () => {
    const { stableKey } = await import('@/lib/stable-key')
    const k = stableKey()
    const a = k.for('{"prompt":"a cat"}')
    expect(k.for('{"prompt":"a cat"}')).toBe(a) // "Try again" after a lost answer: same id, the server returns the first result
    const b = k.for('{"prompt":"a dog"}')
    expect(b).not.toBe(a)
    k.done()
    expect(k.for('{"prompt":"a dog"}')).not.toBe(b)
  })

  it('untilAnswered resends while there is no answer or it is still in progress, and stops at once on a real answer', async () => {
    vi.useFakeTimers()
    const { untilAnswered } = await import('@/lib/stable-key')
    const { ApiError } = await import('@prompttoppt/api-client')
    let n = 0
    const p = untilAnswered(async () => { n++; if (n === 1) throw new ApiError(0, 'NETWORK_UNREACHABLE', 'no'); if (n === 2) throw new ApiError(409, 'IN_PROGRESS', 'busy'); return 'picture' })
    await vi.advanceTimersByTimeAsync(10_000)
    expect(await p).toBe('picture')
    expect(n).toBe(3)
    let m = 0
    await expect(untilAnswered(async () => { m++; throw new ApiError(402, 'INSUFFICIENT_CREDITS', 'no credits') })).rejects.toMatchObject({ code: 'INSUFFICIENT_CREDITS' })
    expect(m).toBe(1)
    vi.useRealTimers()
  })
})
