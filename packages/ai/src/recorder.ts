import { ProviderError, imageToBase64, type AIProvider, type TextRequest, type TextResponse } from './types'

/**
 * RECORD ONCE, REPLAY FREE (2026-12-24): a provider that keeps the raw answer of every text call and gives it back when the very same request is made again.
 * It sits BELOW the gateway, so a replayed answer goes through the same JSON reading, validation, repair and salvage as a live one: what is tested is our whole side.
 *  - with a `live` provider (recording): a request already recorded is replayed, a new one is asked live and kept;
 *  - without one (replaying): a request that was never recorded fails with code "not_recorded". It can never reach a network, a key or a quota.
 * A request is recognised by ALL of it (model, instructions, message, pictures, settings): when our prompt changes, its old answers no longer match and must be
 * recorded again, so a recording can never vouch for a prompt it was not given for. Only answers are kept: a refusal or an outage says nothing about the prompt.
 */
export interface RecordedAnswer { key: string; model: string; text: string; modelVersion?: string | undefined; usage: TextResponse['usage'] }
export interface AnswerStore {
  get(key: string): RecordedAnswer | undefined
  put(answer: RecordedAnswer): void | Promise<void>
}

export const NOT_RECORDED = 'not_recorded'

/** the fingerprint of a request: everything the model is given, nothing about how we wait for it */
export async function requestKey(req: TextRequest): Promise<string> {
  const { signal: _signal, images, media, ...rest } = req
  const given = { ...rest, images: images?.map((i) => [i.mimeType, imageToBase64(i)]), media: media?.map((m) => [m.kind, m.mimeType, imageToBase64(m)]) }
  const sorted = JSON.stringify(given, (_k, v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v))
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sorted))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export class RecordedProvider implements AIProvider {
  readonly id: string
  constructor(private readonly store: AnswerStore, private readonly live?: AIProvider) {
    this.id = live?.id ?? 'recorded'
  }

  async generateText(req: TextRequest): Promise<TextResponse> {
    const key = await requestKey(req)
    const kept = this.store.get(key)
    if (kept) return { text: kept.text, usage: kept.usage, modelVersion: kept.modelVersion }
    if (!this.live) throw new ProviderError(`no recorded answer of ${req.model} for this request`, NOT_RECORDED, false)
    const out = await this.live.generateText(req)
    await this.store.put({ key, model: req.model, text: out.text, usage: out.usage, ...(out.modelVersion ? { modelVersion: out.modelVersion } : {}) })
    return out
  }
}
