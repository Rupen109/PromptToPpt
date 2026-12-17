import type { AIRequestType } from '@prompttoppt/types'

export type { AIRequestType }

/** Normalised usage — identical shape regardless of provider (spec §14). */
export interface Usage {
  inputTokens: number
  cachedTokens: number
  outputTokens: number
  reasoningTokens: number
  imageCount: number
  /** the part of `inputTokens` that was sound (Gemini counts 32 a second and may bill it at its own rate: `ModelPricing.audioInputPerMTokUsd`) */
  audioTokens?: number
  /** the part of `inputTokens` that was video frames */
  videoTokens?: number
}
export const ZERO_USAGE: Usage = { inputTokens: 0, cachedTokens: 0, outputTokens: 0, reasoningTokens: 0, imageCount: 0 }

/** An input picture for vision-capable models. `data` is raw bytes or a base64 string. */
export interface ImageInput {
  mimeType: string
  data: Uint8Array | string
}

/** A recording for models that can listen (audio) or watch (video). Sent inline, so keep it small. */
export interface MediaInput {
  kind: 'audio' | 'video'
  mimeType: string
  data: Uint8Array | string
}

/**
 * A PUBLIC video the provider fetches and watches itself: we never download it. Only Gemini on AI Studio takes one (Google reads YouTube links through its own API),
 * and only as the canonical link `https://www.youtube.com/watch?v=<11-character id>` (YOUTUBE_WATCH_URL): the caller builds it from the id, never from what a person typed.
 */
export interface VideoLinkInput {
  url: string
  /** watch only up to this second: bounds what a long video can cost (Gemini "videoMetadata.endOffset") */
  endSec?: number
}
export const YOUTUBE_WATCH_URL = /^https:\/\/www\.youtube\.com\/watch\?v=[A-Za-z0-9_-]{11}$/

/** how finely the model looks at pictures and video frames: low = fewest tokens (Gemini "MEDIA_RESOLUTION_LOW"; about 100 tokens a second of video with its sound) */
export type MediaResolution = 'low' | 'medium' | 'high'

export interface TextRequest {
  model: string
  system: string
  prompt: string
  /** pictures the model should look at (providers without vision ignore them) */
  images?: ImageInput[]
  /** audio or video the model should listen to / watch (providers without that ability fail the call) */
  media?: MediaInput[]
  /** a public video link the PROVIDER fetches (only providers with `watchesVideoLinks`; any other fails the call with code "input_unsupported") */
  videoLink?: VideoLinkInput
  mediaResolution?: MediaResolution
  /** ask the model for a JSON document (we validate it ourselves; providers differ in schema support) */
  json?: boolean
  temperature?: number
  maxOutputTokens?: number
  /** cap on hidden "thinking" tokens (billed as output). 0 disables thinking. Omit to let the model decide. */
  thinkingBudget?: number
  /** let the model search the web for this one call (Gemini: Google Search grounding; OpenRouter: web plugin). Not combined with `json`. */
  webSearch?: boolean
  signal?: AbortSignal
}

export interface TextResponse {
  text: string
  usage: Usage
  /** cost the provider itself reported (OpenRouter returns it). Stored beside OUR computed cost for reconciliation. */
  reportedCostUsd?: number | undefined
  /** provider-reported concrete version, when different from the requested alias */
  modelVersion?: string | undefined
  /** pages the model's web search actually used (only with `webSearch`) */
  citations?: { url: string; title: string }[] | undefined
  /** the search fee on top of tokens, estimated by us (Google grounding / the OpenRouter web plugin bill per search) */
  extraCostUsd?: number | undefined
}

export type ImageAspect = '1:1' | '4:3' | '3:4' | '16:9' | '9:16'

export interface ImageRequest {
  model: string
  prompt: string
  aspectRatio: ImageAspect
  signal?: AbortSignal
}

export interface ImageResponse {
  bytes: Uint8Array
  /** image/png | image/jpeg | image/webp — anything else is rejected by the gateway */
  mime: string
  usage: Usage
  reportedCostUsd?: number | undefined
  modelVersion?: string | undefined
}

export interface AIProvider {
  readonly id: string
  /** true only where the provider can fetch and watch a public video link itself (Gemini on AI Studio). The gateway never sends a `videoLink` to any other. */
  readonly watchesVideoLinks?: boolean
  generateText(req: TextRequest): Promise<TextResponse>
  /** optional: only providers that serve image models implement it */
  generateImage?(req: ImageRequest): Promise<ImageResponse>
}

export const IMAGE_MIMES = ['image/png', 'image/jpeg', 'image/webp'] as const

/** Thrown by providers. `retryable` drives retry/fallback policy. */
export class ProviderError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly retryable: boolean,
    public readonly status?: number,
    /** how long the provider asked us to wait (Retry-After), when it said */
    public readonly retryAfterMs?: number,
    /**
     * The model's quota for a LONG window is used up (a daily cap, e.g. the Gemini free tier's requests per day, or a model the key's tier may not use at all):
     * asking again in seconds cannot help, so the gateway passes this model over for this long and lets the next one answer.
     */
    public readonly exhaustedForMs?: number,
  ) {
    super(message)
  }
}

// ─── Registry types ──────────────────────────────────────────────────────────

export type ModelTier = 'fast' | 'quality' | 'vision' | 'image' | 'embedding'

export interface ModelPricing {
  inputPerMTokUsd: number
  outputPerMTokUsd: number
  cachedInputPerMTokUsd?: number
  /** sound input, when the provider bills it at its own rate (Gemini 3.1 Flash-Lite: $0.50 vs $0.25); absent = the input rate */
  audioInputPerMTokUsd?: number
  perImageUsd?: number
  sourceUrl: string
  /** when a human last verified this against the official page */
  verifiedOn: string
  note?: string
}

export type AccessTier = 'starter' | 'premium' | 'frontier'
export const ACCESS_ORDER: AccessTier[] = ['starter', 'premium', 'frontier']

export interface ModelDefinition {
  /** stable catalog id shown to users and stored in jobs, e.g. "vertex:gemini-3.6-flash" */
  id?: string | undefined
  displayName?: string | undefined
  vendor?: string | undefined
  description?: string | undefined
  /** which plans may use it (enforced by the API, not here) */
  accessTier?: AccessTier | undefined
  provider: string
  model: string
  tier: ModelTier
  capabilities: { text: boolean; vision: boolean; structuredOutput: boolean; toolUse: boolean; imageGeneration: boolean; contextWindow: number }
  pricing: ModelPricing
  /** the least hidden thinking the model accepts (some refuse 0); every call sends at least this */
  minThinkingBudget?: number | undefined
}

/** What a task needs; the router maps it to an ordered chain of models (primary → fallbacks). */
export type RouteClass = 'fast' | 'quality'

/** base64 → bytes without Buffer (this package also runs where Buffer doesn't exist). */
export const base64ToBytes = (b64: string): Uint8Array => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))

/** bytes → base64 without Buffer. */
export const bytesToBase64 = (b: Uint8Array): string => {
  let bin = ''
  for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode(...b.subarray(i, i + 0x8000))
  return btoa(bin)
}
export const imageToBase64 = (i: ImageInput | MediaInput): string => (typeof i.data === 'string' ? i.data : bytesToBase64(i.data))

/** Retry-After header → milliseconds (seconds or an HTTP date), capped at two minutes */
export function retryAfterMs(res: { headers: { get(name: string): string | null } }): number | undefined {
  const h = res.headers.get('retry-after')
  if (!h) return undefined
  const secs = Number(h)
  const ms = Number.isFinite(secs) ? secs * 1000 : Date.parse(h) - Date.now()
  return Number.isFinite(ms) && ms > 0 ? Math.min(ms, 120_000) : undefined
}
