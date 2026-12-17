import { base64ToBytes, imageToBase64, ProviderError, retryAfterMs, YOUTUBE_WATCH_URL, type AIProvider, type ImageRequest, type ImageResponse, type MediaResolution, type TextRequest, type TextResponse } from './types'

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean; inlineData?: { mimeType?: string; data?: string } }[] }; finishReason?: string; groundingMetadata?: { groundingChunks?: { web?: { uri?: string; title?: string } }[] } }[]
  usageMetadata?: { promptTokenCount?: number; cachedContentTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number; promptTokensDetails?: { modality?: string; tokenCount?: number }[] }
  modelVersion?: string
  promptFeedback?: { blockReason?: string }
  error?: { code?: number; message?: string; status?: string; details?: { '@type'?: string; retryDelay?: string; violations?: { quotaId?: string }[] }[] }
}

/** a model is passed over at most this long for a used-up long-window quota, then tried again (a quota raised or a new day is picked up) */
const MAX_EXHAUSTED_MS = 6 * 60 * 60_000

/**
 * A 429 that says a DAILY quota is used up (Google's QuotaFailure names a "...PerDay..." quota): how long to pass the model over, from Google's RetryInfo
 * (e.g. "75110s"), else an hour, capped. A per-minute 429 returns undefined: that one is a busy moment the limiter waits out.
 */
export function exhaustedFor(error: GeminiResponse['error']): number | undefined {
  const details = error?.details ?? []
  const daily = details.some((d) => d.violations?.some((v) => /PerDay/i.test(v.quotaId ?? '')))
  if (!daily) return undefined
  const delay = details.map((d) => d.retryDelay).find(Boolean)
  const secs = delay ? Number(/^([\d.]+)s$/.exec(delay)?.[1]) : NaN
  return Math.min(MAX_EXHAUSTED_MS, Number.isFinite(secs) && secs > 0 ? secs * 1000 : 60 * 60_000)
}

export interface GeminiBackend {
  /** ledger/provider id: 'gemini' (AI Studio) or 'vertex' (Vertex AI / Agent Platform) */
  id: string
  baseUrl: string
  /** AI Studio takes the key in a header; Vertex "express" keys only work as a query parameter */
  auth: 'header' | 'query'
}

export const AI_STUDIO: GeminiBackend = { id: 'gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta', auth: 'header' }
/** Google Search grounding is billed per grounded prompt (about $35 per 1,000). Re-check on the Google pricing page before relying on margins. */
export const GEMINI_SEARCH_USD = 0.035

export const VERTEX: GeminiBackend = { id: 'vertex', baseUrl: 'https://aiplatform.googleapis.com/v1/publishers/google', auth: 'query' }

const RESOLUTION: Record<MediaResolution, string> = { low: 'MEDIA_RESOLUTION_LOW', medium: 'MEDIA_RESOLUTION_MEDIUM', high: 'MEDIA_RESOLUTION_HIGH' }
/** Gemini counts sound at a fixed 32 tokens a second, so the audio tokens of an answer say how many seconds of a recording were heard */
export const GEMINI_AUDIO_TOKENS_PER_SEC = 32
/**
 * A YouTube link at MEDIA_RESOLUTION_LOW is reported as VIDEO tokens only (frames and sound together, no AUDIO entry): measured 2026-12-17 on gemini-3.1-flash-lite,
 * 102,282 tokens for an 18:40 video and 169,620 for a 31-minute cut = 91 a second both times. Another model or resolution may count differently: callers use it as an estimate.
 */
export const GEMINI_LOW_VIDEO_TOKENS_PER_SEC = 91
const modality = (u: GeminiResponse['usageMetadata'], m: string) => u?.promptTokensDetails?.find((d) => d.modality === m)?.tokenCount

/**
 * The video-link part (AI Studio only: Google fetches the public video itself). The link must be the canonical watch link the caller built from a checked id;
 * anything else is refused here too, so text a person typed can never become the URI.
 */
function videoPart(req: TextRequest, backend: GeminiBackend) {
  const v = req.videoLink
  if (!v) return []
  if (backend.id !== AI_STUDIO.id) throw new ProviderError(`the ${backend.id} backend cannot watch video links`, 'input_unsupported', false)
  if (!YOUTUBE_WATCH_URL.test(v.url)) throw new ProviderError('only a canonical YouTube watch link can be sent', 'input_unsupported', false)
  return [{ fileData: { fileUri: v.url }, ...(v.endSec ? { videoMetadata: { startOffset: '0s', endOffset: `${Math.max(1, Math.floor(v.endSec))}s` } } : {}) }]
}

/** Google Gemini (AI Studio or Vertex). Direct REST — no SDK, so the response shape stays behind this file. Both backends speak the same request/response format. */
export class GeminiProvider implements AIProvider {
  readonly id: string
  /** AI Studio fetches public YouTube links itself (Vertex is not offered it here) */
  readonly watchesVideoLinks: boolean
  private readonly backend: GeminiBackend
  constructor(
    private readonly apiKey: string,
    backend: GeminiBackend = AI_STUDIO,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {
    this.backend = backend
    this.id = backend.id
    this.watchesVideoLinks = backend.id === AI_STUDIO.id
  }

  /** Keys can end up in URLs (Vertex): never let one reach logs, ledger rows or user-visible errors. */
  private scrub(s: string): string {
    return s.split(this.apiKey).join('***')
  }

  async generateText(req: TextRequest): Promise<TextResponse> {
    const video = videoPart(req, this.backend)
    let res: Response
    try {
      const url = `${this.backend.baseUrl}/models/${encodeURIComponent(req.model)}:generateContent${this.backend.auth === 'query' ? `?key=${encodeURIComponent(this.apiKey)}` : ''}`
      res = await this.fetchImpl(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(this.backend.auth === 'header' ? { 'x-goog-api-key': this.apiKey } : {}) },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: req.system }] },
          contents: [{ role: 'user', parts: [...video, ...(req.images ?? []).map((i) => ({ inlineData: { mimeType: i.mimeType, data: imageToBase64(i) } })), ...(req.media ?? []).map((m) => ({ inlineData: { mimeType: m.mimeType, data: imageToBase64(m) } })), { text: req.prompt }] }],
          ...(req.webSearch ? { tools: [{ googleSearch: {} }] } : {}),
          generationConfig: {
            temperature: req.temperature ?? 0.7,
            ...(req.maxOutputTokens ? { maxOutputTokens: req.maxOutputTokens } : {}),
            ...(req.json && !req.webSearch ? { responseMimeType: 'application/json' } : {}),
            ...(req.thinkingBudget !== undefined ? { thinkingConfig: { thinkingBudget: req.thinkingBudget } } : {}),
            ...(req.mediaResolution ? { mediaResolution: RESOLUTION[req.mediaResolution] } : {}),
          },
        }),
        ...(req.signal ? { signal: req.signal } : {}),
      })
    } catch (e) {
      const aborted = e instanceof Error && (e.name === 'AbortError' || e.name === 'TimeoutError')
      throw new ProviderError(aborted ? 'request timed out' : this.scrub(`network error: ${(e as Error).message}`), aborted ? 'timeout' : 'network', true)
    }

    const body = (await res.json().catch(() => ({}))) as GeminiResponse
    if (!res.ok) {
      // a video link Google could not open (private, removed, age-restricted, not a video): every model would fail the same way, so the gateway stops there.
      // A refused key (400 API_KEY_INVALID) or a model that does not exist ("models/x is not found") keeps its own handling (key ring, circuit breaker, limiter pause).
      // The HTTP status is left off on purpose: a 403 / 404 about the VIDEO must not rest a key or pause a model.
      const message = body.error?.message ?? res.statusText
      if (video.length && [400, 403, 404].includes(res.status) && !/api key|API_KEY|models\//i.test(`${message} ${body.error?.status ?? ''}`)) {
        throw new ProviderError(this.scrub(`video link not readable (HTTP ${res.status}): ${message}`).slice(0, 300), 'input_unreadable', false)
      }
      // Vertex answers a wrong path/model with an HTML 404 → body is {} → fall through to statusText
      const retryable = res.status === 429 || res.status >= 500
      // Never echo the key; Google's messages don't include it, but cap length defensively.
      throw new ProviderError(this.scrub(body.error?.message ?? res.statusText).slice(0, 300), body.error?.status ?? `http_${res.status}`, retryable, res.status, retryAfterMs(res), res.status === 429 ? exhaustedFor(body.error) : undefined)
    }
    if (body.promptFeedback?.blockReason) throw new ProviderError(`blocked: ${body.promptFeedback.blockReason}`, 'blocked', false)

    const parts = body.candidates?.[0]?.content?.parts ?? []
    const text = parts.filter((p) => !p.thought).map((p) => p.text ?? '').join('')
    const u = body.usageMetadata ?? {}
    const citations = req.webSearch
      ? [...new Map((body.candidates?.[0]?.groundingMetadata?.groundingChunks ?? []).flatMap((g) => (g.web?.uri ? [[g.web.uri, { url: g.web.uri, title: (g.web.title ?? '').slice(0, 200) }] as const] : [])))].map(([, v]) => v)
      : undefined
    return {
      text,
      modelVersion: body.modelVersion,
      ...(req.webSearch ? { citations, extraCostUsd: GEMINI_SEARCH_USD } : {}),
      usage: {
        inputTokens: u.promptTokenCount ?? 0,
        cachedTokens: u.cachedContentTokenCount ?? 0,
        outputTokens: u.candidatesTokenCount ?? 0,
        reasoningTokens: u.thoughtsTokenCount ?? 0,
        imageCount: 0,
        ...(modality(u, 'AUDIO') !== undefined ? { audioTokens: modality(u, 'AUDIO')! } : {}),
        ...(modality(u, 'VIDEO') !== undefined ? { videoTokens: modality(u, 'VIDEO')! } : {}),
      },
    }
  }

  /** Image models answer generateContent with an `inlineData` part (base64). Aspect ratio goes in generationConfig.imageConfig. */
  async generateImage(req: ImageRequest): Promise<ImageResponse> {
    let res: Response
    try {
      const url = `${this.backend.baseUrl}/models/${encodeURIComponent(req.model)}:generateContent${this.backend.auth === 'query' ? `?key=${encodeURIComponent(this.apiKey)}` : ''}`
      res = await this.fetchImpl(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(this.backend.auth === 'header' ? { 'x-goog-api-key': this.apiKey } : {}) },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: req.prompt }] }],
          generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: req.aspectRatio } },
        }),
        ...(req.signal ? { signal: req.signal } : {}),
      })
    } catch (e) {
      const aborted = e instanceof Error && (e.name === 'AbortError' || e.name === 'TimeoutError')
      throw new ProviderError(aborted ? 'request timed out' : this.scrub(`network error: ${(e as Error).message}`), aborted ? 'timeout' : 'network', true)
    }
    const body = (await res.json().catch(() => ({}))) as GeminiResponse
    if (!res.ok) throw new ProviderError(this.scrub(body.error?.message ?? res.statusText).slice(0, 300), body.error?.status ?? `http_${res.status}`, res.status === 429 || res.status >= 500, res.status, retryAfterMs(res), res.status === 429 ? exhaustedFor(body.error) : undefined)
    if (body.promptFeedback?.blockReason) throw new ProviderError(`blocked: ${body.promptFeedback.blockReason}`, 'blocked', false)
    const cand = body.candidates?.[0]
    const part = cand?.content?.parts?.find((p) => p.inlineData?.data)
    if (!part?.inlineData?.data) {
      // finishReason IMAGE_SAFETY / PROHIBITED_CONTENT / no image → not retryable (same prompt would fail again)
      throw new ProviderError(cand?.finishReason && cand.finishReason !== 'STOP' ? `blocked: ${cand.finishReason}` : 'model returned no image', cand?.finishReason && cand.finishReason !== 'STOP' ? 'blocked' : 'no_image', false)
    }
    const u = body.usageMetadata ?? {}
    return {
      bytes: base64ToBytes(part.inlineData.data),
      mime: part.inlineData.mimeType ?? 'image/png',
      modelVersion: body.modelVersion,
      usage: { inputTokens: u.promptTokenCount ?? 0, cachedTokens: 0, outputTokens: u.candidatesTokenCount ?? 0, reasoningTokens: 0, imageCount: 1 },
    }
  }
}
