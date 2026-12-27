import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { AIGateway, MockProvider, ModelRegistry, NOT_RECORDED, ProviderError, RecordedProvider, requestKey, type AnswerStore, type ModelDefinition, type RecordedAnswer, type TextRequest } from './index'

const memory = () => { const m = new Map<string, RecordedAnswer>(); return { m, get: (k: string) => m.get(k), put: (a: RecordedAnswer) => { m.set(a.key, a) } } satisfies AnswerStore & { m: unknown } }
const req = (o: Partial<TextRequest> = {}): TextRequest => ({ model: 'a', system: 's', prompt: 'p', ...o })
const model = (id: string): ModelDefinition => ({ id, provider: 'p', model: id, tier: 'fast', capabilities: { text: true, vision: false, structuredOutput: true, toolUse: false, imageGeneration: false, contextWindow: 1000 }, pricing: { inputPerMTokUsd: 0, outputPerMTokUsd: 0, sourceUrl: '', verifiedOn: '' } })
const gatewayOn = (provider: RecordedProvider) => new AIGateway({ providers: { p: provider }, registry: new ModelRegistry([model('a'), model('b')], { chains: { fast: ['a', 'b'], quality: ['a'] } }), recordUsage: async () => {}, sleep: async () => {} })
const ask = (g: AIGateway) => g.run({ route: 'fast', requestType: 'assist_understand', system: 's', prompt: 'p', schema: z.object({ n: z.number() }) })

describe('RecordedProvider: a real answer is asked for once and replayed after that', () => {
  it('asks live once, then replays the same request without a call', async () => {
    const live = new MockProvider((_r, n) => `answer ${n}`), store = memory()
    const p = new RecordedProvider(store, live)
    expect((await p.generateText(req())).text).toBe('answer 1')
    expect((await p.generateText(req())).text).toBe('answer 1')
    expect(live.calls).toHaveLength(1)
  })
  it('without a live provider a request that was never recorded fails, and says so', async () => {
    await expect(new RecordedProvider(memory()).generateText(req())).rejects.toMatchObject({ code: NOT_RECORDED, retryable: false })
  })
  it('anything the model is given changes the fingerprint; the abort signal and the order of the fields do not', async () => {
    const base = await requestKey(req({ temperature: 0 }))
    expect(await requestKey({ temperature: 0, prompt: 'p', system: 's', model: 'a', signal: new AbortController().signal })).toBe(base)
    for (const o of [{ model: 'b' }, { system: 's2' }, { prompt: 'p2' }, { temperature: 1 }, { thinkingBudget: 0 }, { images: [{ mimeType: 'image/png', data: new Uint8Array([1]) }] }]) expect(await requestKey(req({ temperature: 0, ...o }))).not.toBe(base)
    expect(await requestKey(req({ images: [{ mimeType: 'image/png', data: new Uint8Array([1]) }] }))).not.toBe(await requestKey(req({ images: [{ mimeType: 'image/png', data: new Uint8Array([2]) }] })))
  })
  it('a refusal is not recorded: the next attempt asks again', async () => {
    const store = memory(), p = new RecordedProvider(store, new MockProvider((_r, n) => { if (n === 1) throw new ProviderError('busy', 'UNAVAILABLE', true, 503); return 'ok' }))
    await expect(p.generateText(req())).rejects.toThrow('busy')
    expect(store.m.size).toBe(0)
    expect((await p.generateText(req())).text).toBe('ok')
  })
})

describe('through the gateway', () => {
  it('a rejected answer and its repair are both replayed: the whole path is tested, not only the last answer', async () => {
    const store = memory(), live = new MockProvider((_r, n) => (n === 1 ? '{"n":"many"}' : '{"n":4}'))
    expect(await ask(gatewayOn(new RecordedProvider(store, live)))).toEqual({ n: 4 })
    expect(live.calls).toHaveLength(2)
    expect(await ask(gatewayOn(new RecordedProvider(store)))).toEqual({ n: 4 })
  })
  it('an answer recorded from the second model is found again although the first model has none', async () => {
    const store = memory(), live = new MockProvider((r) => { if (r.model === 'a') throw new ProviderError('used up', 'RESOURCE_EXHAUSTED', true, 429, undefined, 3_600_000); return '{"n":2}' })
    expect(await ask(gatewayOn(new RecordedProvider(store, live)))).toEqual({ n: 2 })
    expect(await ask(gatewayOn(new RecordedProvider(store)))).toEqual({ n: 2 })
  })
})
