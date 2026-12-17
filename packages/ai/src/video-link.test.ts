import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { AIGateway, AIInputError, AI_STUDIO, GeminiProvider, KeyRingProvider, MockProvider, ModelRegistry, OllamaProvider, OpenRouterProvider, ProviderError, VERTEX, computeCostUsd, restFor, type AnswerInfo, type ModelDefinition, type UsageRecord } from './index'

const URL_OK = 'https://www.youtube.com/watch?v=aircAruvnKk'
const schema = z.object({ ok: z.boolean() })
const lite: ModelDefinition = {
  id: 'gemini:lite', provider: 'gemini', model: 'gemini-3.1-flash-lite', tier: 'fast', accessTier: 'starter',
  capabilities: { text: true, vision: true, structuredOutput: true, toolUse: false, imageGeneration: false, contextWindow: 1_000_000 },
  pricing: { inputPerMTokUsd: 0.25, outputPerMTokUsd: 1.5, audioInputPerMTokUsd: 0.5, sourceUrl: 'x', verifiedOn: '2026-12-17' },
}
const viaOpenRouter: ModelDefinition = { ...lite, id: 'openrouter:lite', provider: 'openrouter', model: 'google/gemini-3.1-flash-lite', pricing: { ...lite.pricing, audioInputPerMTokUsd: undefined as never } }

function setup(o: { watching?: MockProvider; other?: MockProvider; chain?: ModelDefinition[] } = {}) {
  const watching = o.watching ?? new MockProvider(() => '{"ok":true}', undefined, { videoSeconds: () => 600 })
  const other = o.other ?? new MockProvider(() => '{"ok":true}')
  const chain = o.chain ?? [lite, viaOpenRouter]
  const ledger: UsageRecord[] = []
  const gateway = new AIGateway({
    providers: { gemini: watching, openrouter: other },
    registry: new ModelRegistry(chain, { chains: { fast: chain.map((d) => d.id!), quality: chain.map((d) => d.id!) } }),
    recordUsage: async (r) => void ledger.push(r), sleep: async () => {}, retriesPerModel: 2,
  })
  return { gateway, ledger, watching, other }
}
const runVideo = (g: AIGateway, extra: Partial<Parameters<AIGateway['run']>[0]> = {}) =>
  g.run({ route: 'fast', requestType: 'free_youtube', system: '[task:youtube_notes]', prompt: 'notes', schema, videoLink: { url: URL_OK, endSec: 1860 }, mediaResolution: 'low', ...extra })

describe('video links through the gateway', () => {
  it('reaches only a provider that can watch links, with the canonical URL, the cut-off and low resolution; the ledger row has the video tokens and their cost', async () => {
    const t = setup()
    const answers: AnswerInfo[] = []
    expect(await runVideo(t.gateway, { onAnswer: (a) => answers.push(a) })).toEqual({ ok: true })
    expect(t.watching.calls).toHaveLength(1)
    expect(t.watching.calls[0]).toMatchObject({ videoLink: { url: URL_OK, endSec: 1860 }, mediaResolution: 'low' })
    expect(t.other.calls).toHaveLength(0)
    expect(t.ledger).toHaveLength(1)
    const row = t.ledger[0]!
    expect(row).toMatchObject({ status: 'success', provider: 'gemini', requestType: 'free_youtube' })
    expect(row.usage.videoTokens).toBe(600 * 91)
    expect(row.usage.inputTokens).toBeGreaterThan(600 * 91)
    expect(row.providerCostUsd).toBeCloseTo((row.usage.inputTokens * 0.25 + row.usage.outputTokens * 1.5) / 1e6, 7)
    expect(answers).toHaveLength(1)
    expect(answers[0]!.providerCostUsd).toBeCloseTo(row.providerCostUsd, 8)
    expect(answers[0]!.usage.videoTokens).toBe(600 * 91)
  })

  it('the mock watches no further than the cut-off', async () => {
    const t = setup({ watching: new MockProvider(() => '{"ok":true}', undefined, { videoSeconds: () => 7200 }) })
    await runVideo(t.gateway)
    expect(t.ledger[0]!.usage.videoTokens).toBe(1860 * 91)
  })

  it('fails with a typed error, and calls nobody, when no provider in the chain can watch a link (no silent fallback to a model that would not see the video)', async () => {
    const t = setup({ chain: [viaOpenRouter] })
    const err: any = await runVideo(t.gateway).catch((e) => e)
    expect(err).toBeInstanceOf(AIInputError)
    expect(err.code).toBe('input_unsupported')
    expect(err.causes.join(' ')).toMatch(/cannot watch video links/)
    expect(t.other.calls).toHaveLength(0)
    expect(t.ledger).toHaveLength(0)
  })

  it('a mock without the option refuses a link like any provider that cannot watch one', async () => {
    const t = setup({ watching: new MockProvider(() => '{"ok":true}') })
    const err: any = await runVideo(t.gateway).catch((e) => e)
    expect(err).toBeInstanceOf(AIInputError)
    expect(err.code).toBe('input_unsupported')
  })

  it('refuses any link that is not the canonical watch link before a model is asked', async () => {
    const t = setup()
    for (const url of ['https://youtu.be/aircAruvnKk', 'https://www.youtube.com/watch?v=aircAruvnKk&t=1', 'https://evil.example/watch?v=aircAruvnKk', 'https://www.youtube.com/watch?v=short']) {
      const err = await runVideo(t.gateway, { videoLink: { url } }).catch((e) => e)
      expect(err).toBeInstanceOf(AIInputError)
    }
    expect(t.watching.calls).toHaveLength(0)
  })

  it('a video the provider cannot open stops the chain at once (no retry, no next model) and says so', async () => {
    const watching = new MockProvider(() => { throw new ProviderError('video link not readable (HTTP 403): private', 'input_unreadable', false) }, undefined, { videoSeconds: () => 60 })
    const second: ModelDefinition = { ...lite, id: 'gemini:flash', model: 'gemini-3.6-flash' }
    const t = setup({ watching, chain: [lite, second] })
    const err: any = await runVideo(t.gateway).catch((e) => e)
    expect(err).toBeInstanceOf(AIInputError)
    expect(err.code).toBe('input_unreadable')
    expect(watching.calls).toHaveLength(1)
    expect(t.ledger.map((r) => r.errorCode)).toEqual(['input_unreadable'])
  })

  it('a per-call retry count replaces the gateway default (a dear call is tried fewer times)', async () => {
    const watching = new MockProvider(() => { throw new ProviderError('busy', 'UNAVAILABLE', true, 503) }, undefined, { videoSeconds: () => 60 })
    const t = setup({ watching, chain: [lite] })
    await runVideo(t.gateway, { retries: 0 }).catch(() => {})
    expect(watching.calls).toHaveLength(1)
  })
})

describe('providers and video links', () => {
  const ok = (body: unknown, status = 200) => (async () => new Response(JSON.stringify(body), { status })) as never

  it('Gemini on AI Studio sends the link as fileData with the cut-off, low resolution in generationConfig, and reads the audio / video token counts', async () => {
    let sent: any
    const p = new GeminiProvider('KEY', AI_STUDIO, (async (_url: string, init: RequestInit) => {
      sent = JSON.parse(String(init.body))
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }], usageMetadata: { promptTokenCount: 1000, candidatesTokenCount: 10, promptTokensDetails: [{ modality: 'TEXT', tokenCount: 40 }, { modality: 'VIDEO', tokenCount: 640 }, { modality: 'AUDIO', tokenCount: 320 }] } }), { status: 200 })
    }) as never)
    expect(p.watchesVideoLinks).toBe(true)
    const res = await p.generateText({ model: 'gemini-3.1-flash-lite', system: 's', prompt: 'p', videoLink: { url: URL_OK, endSec: 1860 }, mediaResolution: 'low', json: true })
    expect(sent.contents[0].parts[0]).toEqual({ fileData: { fileUri: URL_OK }, videoMetadata: { startOffset: '0s', endOffset: '1860s' } })
    expect(sent.contents[0].parts.at(-1)).toEqual({ text: 'p' })
    expect(sent.generationConfig.mediaResolution).toBe('MEDIA_RESOLUTION_LOW')
    expect(res.usage).toMatchObject({ inputTokens: 1000, audioTokens: 320, videoTokens: 640 })
  })

  it('Gemini maps a video Google cannot open to "input_unreadable" without a status (so no key rests and no model pauses); a bad key keeps its own handling', async () => {
    const p = new GeminiProvider('KEY', AI_STUDIO, ok({ error: { code: 403, message: 'The caller does not have permission to access this video', status: 'PERMISSION_DENIED' } }, 403))
    const err = await p.generateText({ model: 'm', system: 's', prompt: 'p', videoLink: { url: URL_OK } }).catch((e) => e)
    expect(err).toBeInstanceOf(ProviderError)
    expect(err.code).toBe('input_unreadable')
    expect(err.status).toBeUndefined()
    expect(restFor(err)).toBeNull()
    const badKey = new GeminiProvider('KEY', AI_STUDIO, ok({ error: { code: 400, message: 'API key not valid. Please pass a valid API key.', status: 'INVALID_ARGUMENT' } }, 400))
    const k = await badKey.generateText({ model: 'm', system: 's', prompt: 'p', videoLink: { url: URL_OK } }).catch((e) => e)
    expect(k.code).not.toBe('input_unreadable')
    expect(restFor(k)).not.toBeNull()
  })

  it('Gemini on Vertex, OpenRouter and Ollama refuse a link with "input_unsupported" and send nothing', async () => {
    let fetched = 0
    const count = (async () => { fetched++; return new Response('{}') }) as never
    const vertex = new GeminiProvider('KEY', VERTEX, count)
    expect(vertex.watchesVideoLinks).toBe(false)
    const req = { model: 'm', system: 's', prompt: 'p', videoLink: { url: URL_OK } }
    for (const p of [vertex, new OpenRouterProvider({ apiKey: 'k', fetchImpl: count }), new OllamaProvider({ apiKey: 'k', fetchImpl: count })]) {
      const err = await p.generateText(req).catch((e) => e)
      expect(err.code).toBe('input_unsupported')
    }
    expect(fetched).toBe(0)
  })

  it('Gemini refuses a non-canonical link even if a caller skipped the gateway', async () => {
    const p = new GeminiProvider('KEY', AI_STUDIO, ok({}))
    const err = await p.generateText({ model: 'm', system: 's', prompt: 'p', videoLink: { url: 'https://evil.example/x' } }).catch((e) => e)
    expect(err.code).toBe('input_unsupported')
  })

  it('a key ring watches links only when its keys do', () => {
    const studio = new KeyRingProvider([{ name: 'A', provider: new GeminiProvider('a', AI_STUDIO) }, { name: 'B', provider: new GeminiProvider('b', AI_STUDIO) }])
    const vertex = new KeyRingProvider([{ name: 'A', provider: new GeminiProvider('a', VERTEX) }])
    expect(studio.watchesVideoLinks).toBe(true)
    expect(vertex.watchesVideoLinks).toBe(false)
  })
})

describe('computeCostUsd with sound', () => {
  it('bills audio tokens at the audio rate and falls back to the input rate when a model has none', () => {
    const usage = { inputTokens: 1_000_000, cachedTokens: 0, outputTokens: 0, reasoningTokens: 0, imageCount: 0, audioTokens: 400_000 }
    expect(computeCostUsd(usage, { inputPerMTokUsd: 0.25, outputPerMTokUsd: 1.5, audioInputPerMTokUsd: 0.5 })).toBeCloseTo(0.6 * 0.25 + 0.4 * 0.5, 8)
    expect(computeCostUsd(usage, { inputPerMTokUsd: 0.25, outputPerMTokUsd: 1.5 })).toBeCloseTo(0.25, 8)
  })
})
