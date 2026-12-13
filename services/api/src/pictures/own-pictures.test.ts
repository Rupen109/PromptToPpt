import { describe, expect, it } from 'vitest'
import { bestOwnPicture, openPictureSession, type PictureRequest, type PickerDeps } from './pick.ts'

const req = (i: number, intent: string): PictureRequest => ({ slideIndex: i, layout: 'split-image-text', title: intent, text: '', intent, topic: 'Bakery', category: 'marketing', aspect: 'wide' })
const own = [{ url: 'https://x.test/ovens.jpg', alt: 'Bakers at the ovens. Two bakers loading bread into a stone oven' }, { url: 'https://x.test/cafe.jpg', alt: 'Cafe counter. A counter with pastries and coffee cups' }]
const deps = () => { const calls: string[] = []; const d: Partial<PickerDeps> = { fetch: (async (u: string) => { calls.push(String(u)); return new Response('{"results":[],"photos":[]}', { status: 200 }) }) as typeof fetch, gateway: null, now: Date.now, timeoutMs: 2000, searchBudgetMs: 200, config: { unsplashKey: 'k', webUrl: 'http://localhost:3100', stockLimits: { total: 1000, perUser: 1000 } } }; return { d, calls } }

describe("the person's own pictures go on the slides first", () => {
  it('each own picture goes to the slide whose picture matches it best, once; the slides left get stock lookups', async () => {
    const { d, calls } = deps()
    const s = await openPictureSession({ userId: 'u1', jobId: 'j1', own }, d)
    s.add(req(0, 'coffee cups on a cafe counter')); s.add(req(2, 'bread in a stone oven')); s.add(req(4, 'shop front at night'))
    expect((await s.result(0))?.src).toBe('https://x.test/cafe.jpg')
    expect((await s.result(2))?.src).toBe('https://x.test/ovens.jpg')
    expect((await s.result(0))?.source).toBe('own')
    await s.result(4)
    expect(calls.length).toBeGreaterThan(0) // (only the third slide searched stock)
    expect(calls.every((u) => !/cafe|oven/.test(u))).toBe(true)
    s.close()
  })
  it('a slide written again keeps its own picture (no second picture handed out); no stock warm-up while own pictures are left', async () => {
    const { d, calls } = deps()
    const s = await openPictureSession({ userId: 'u1', jobId: 'j1', own }, d)
    s.warm(req(0, 'anything')); expect(calls).toEqual([])
    s.add(req(0, 'bread in a stone oven')); s.add({ ...req(0, 'rewritten slide about coffee'), text: 'new words' })
    expect((await s.result(0))?.src).toBe('https://x.test/ovens.jpg')
    s.add(req(1, 'something else'))
    expect((await s.result(1))?.src).toBe('https://x.test/cafe.jpg')
    s.close()
  })
  it('with no stock keys or picker at all, own pictures still go on', async () => {
    const s = await openPictureSession({ userId: 'u1', own: [own[0]!] }, { fetch: (async () => { throw new Error('no network') }) as typeof fetch, gateway: null, now: Date.now, timeoutMs: 500, config: { webUrl: 'x', stockLimits: { total: 1, perUser: 1 } } })
    s.add(req(3, 'oven')); expect((await s.result(3))?.src).toBe('https://x.test/ovens.jpg'); s.close()
  })
  it('bestOwnPicture: most shared words wins, ties go to the first attached', () => {
    expect(bestOwnPicture({ intent: 'coffee', title: '', text: '' }, own)?.url).toBe('https://x.test/cafe.jpg')
    expect(bestOwnPicture({ intent: 'mountains', title: '', text: '' }, own)?.url).toBe('https://x.test/ovens.jpg')
    expect(bestOwnPicture({ intent: 'x', title: '', text: '' }, [])).toBeUndefined()
  })
})
