import type { ZodType } from 'zod'
import { computeCostUsd } from './cost'
import type { ProviderLimiter } from './limiter'
import type { ModelRegistry } from './registry'
import { IMAGE_MIMES, ProviderError, YOUTUBE_WATCH_URL, ZERO_USAGE, type AIProvider, type AIRequestType, type ImageAspect, type ImageInput, type MediaInput, type MediaResolution, type ModelDefinition, type RouteClass, type Usage, type VideoLinkInput } from './types'

export interface UsageRecord {
  userId?: string | undefined
  presentationId?: string | undefined
  jobId?: string | undefined
  /** the assistant request this call was part of (its calls can be put together and timed: docs/EDIT_WITH_AI_AUDIT.md pass C) */
  requestId?: string | undefined
  provider: string
  model: string
  modelVersion?: string | undefined
  requestType: AIRequestType
  usage: Usage
  latencyMs: number
  status: 'success' | 'error'
  errorCode?: string | undefined
  /** why the attempt failed, in words (first 300 characters: validation paths and messages, provider error text; never the prompt or the answer). Lets any rejected answer be explained afterwards. */
  errorDetail?: string | undefined
  providerCostUsd: number
  /** the provider's own number, when it gives one */
  reportedCostUsd?: number | undefined
  pricing: ModelDefinition['pricing']
}

export interface GatewayOptions {
  providers: Record<string, AIProvider>
  /** a registry, or a (cached) loader — lets the model catalogue live in the database and change without a deploy */
  registry: ModelRegistry | (() => Promise<ModelRegistry>)
  /** MUST persist (spec §14: no model call is "complete" without a usage event). Awaited for every attempt. */
  recordUsage: (r: UsageRecord) => Promise<void>
  /** per-attempt timeout */
  timeoutMs?: number
  /** per-attempt timeout for picture generation (slower than text) */
  imageTimeoutMs?: number
  /**
   * Default hidden-thinking cap for every call. Our tasks are structured JSON generation where thinking added ~2x
   * latency and ~1.2k billed tokens per call for no visible quality gain (measured 2026-10-02), so default 0.
   */
  defaultThinkingBudget?: number
  /** retries per model on retryable errors before falling to the next model in the chain */
  retriesPerModel?: number
  sleep?: (ms: number) => Promise<void>
  /** waits each call's turn per provider and model, backs off on a 429 and caps retries; without one calls go straight out */
  limiter?: ProviderLimiter
  /** a model paused longer than this (after a 429) is tried after the ready ones instead of making the call wait (default 2 s) */
  skipPausedOverMs?: number
  /** how long one call keeps waiting its turn after rate-limit refusals before it gives up on this model (default 90 s) */
  rateLimitPatienceMs?: number
  /** called when a fallback model is used (feeds the "fallback rate" metric) */
  onFallback?: (from: string, to: string, reason: string) => void
  /**
   * The BACKUP provider (e.g. "openrouter" behind Gemini direct): its models are only tried after the main ones (ModelRegistry backups). `onBackup` is told each time
   * one of them gives the answer, with why the main models did not (the owner's signal to raise the main provider's limits).
   */
  backupProvider?: string
  /** the same, decided per model when the backups are several (the owner's source order): true for every model that is not on the first source */
  isBackup?: (used: ModelDefinition) => boolean
  onBackup?: (used: ModelDefinition, why: string) => void
  /** a model whose queue would make a new call wait longer than this goes behind the ready models (default 5 s): overflow, before the provider refuses */
  overflowAfterMs?: number
  /** a provider that refused for billing or its key (401/402) is passed over for this long before it is tried again (default 2 min) */
  refusalPauseMs?: number
  /** told each time a provider refuses for billing or its key (401/402), with what it said: the owner's e-mail alert hangs on this (the caller limits how often it mails) */
  onRefusal?: (provider: string, err: ProviderError) => void
  /** after this many server or network failures in a row a provider is passed over (default 3), for `outagePauseMs` (default 1 min) */
  outageFailures?: number
  outagePauseMs?: number
  now?: () => number
}

export interface RunInput<T> {
  route: RouteClass
  /** a user-selected catalog model: overrides the route's chain (same-tier fallbacks only) */
  model?: string | undefined
  requestType: AIRequestType
  system: string
  prompt: string
  /** pictures for vision-capable models; passed through untouched */
  images?: ImageInput[]
  /** audio / video for models that can listen or watch (sent inline) */
  media?: MediaInput[]
  /**
   * A public video the PROVIDER fetches and watches (Gemini on AI Studio only; the canonical YouTube watch link, YOUTUBE_WATCH_URL). Only models whose provider
   * `watchesVideoLinks` are tried; when the chain has none the call fails with AIInputError "input_unsupported" (never a model that would answer without seeing it).
   */
  videoLink?: VideoLinkInput
  mediaResolution?: MediaResolution
  schema: ZodType<T>
  /**
   * A looser reading, used ONLY after the repair pass failed too: it keeps what is valid of the answer, and the caller says the rest as not done (never drops it in silence).
   * Without it, a second invalid answer fails the call. Recorded as a success with error code "salvaged" and the reason, so the weekly review still sees it.
   */
  salvage?: ZodType<T>
  ctx?: { userId?: string | undefined; presentationId?: string | undefined; jobId?: string | undefined; requestId?: string | undefined }
  temperature?: number
  maxOutputTokens?: number
  thinkingBudget?: number
  /** lower is served first when calls wait for a busy provider (0 = most urgent); the deck lines use their lane */
  priority?: number
  /** per-attempt time limit in ms (default: the gateway's own, 60 s); long recordings need more */
  timeoutMs?: number
  /** retries per model for this call (default: the gateway's own): a call that is dear on every attempt (a long video) asks for fewer */
  retries?: number
  /** told once, about the attempt whose answer is returned: which model gave it, its usage and its cost (the same numbers its ledger row has) */
  onAnswer?: (a: AnswerInfo) => void
  signal?: AbortSignal
}

export interface AnswerInfo {
  model: ModelDefinition
  usage: Usage
  providerCostUsd: number
}

export interface SearchRunInput {
  route: RouteClass
  model?: string | undefined
  requestType: AIRequestType
  system: string
  prompt: string
  ctx?: { userId?: string | undefined; presentationId?: string | undefined; jobId?: string | undefined; requestId?: string | undefined }
  maxOutputTokens?: number
  signal?: AbortSignal
}
export interface SearchResult {
  text: string
  citations: { url: string; title: string }[]
  /** the model that answered */
  model: ModelDefinition
}

export interface ImageRunInput {
  /** a catalog image model (user-picked); fallbacks stay within its access tier */
  model: string
  prompt: string
  aspectRatio: ImageAspect
  ctx?: { userId?: string | undefined; presentationId?: string | undefined; jobId?: string | undefined; requestId?: string | undefined }
  signal?: AbortSignal
}
export interface ImageResult {
  bytes: Uint8Array
  mime: string
  /** the model that actually produced it (may be a same-tier fallback) */
  model: ModelDefinition
  providerCostUsd: number
}
/** a generated picture larger than this is refused (bandwidth + storage guard) */
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024

/** Hard ceiling for any text generation that does not set its own. */
export const MAX_OUTPUT_TOKENS_DEFAULT = 16_000

export class AIUnavailableError extends Error {
  constructor(message: string, public readonly causes: string[]) {
    super(message)
  }

  /**
   * True when every model ANSWERED but none gave an answer that fits our rules (broken JSON, a field out of range). The provider was reachable:
   * telling the person "the AI is busy" would be false, so callers say what really happened.
   */
  get answersRejected(): boolean {
    return this.causes.length > 0 && this.causes.every((c) => /model output failed validation|model returned invalid JSON/.test(c))
  }
}

/**
 * The caller's INPUT cannot be used, so no model can answer: "input_unsupported" = no model in the chain can take it (a video link while only OpenRouter or Vertex
 * serve), "input_unreadable" = the provider could not open it (a private, removed or age-restricted video). Another model or a retry would fail the same way.
 * A subclass of AIUnavailableError, so a caller that knows only that one still answers sensibly.
 */
export class AIInputError extends AIUnavailableError {
  constructor(message: string, public readonly code: 'input_unsupported' | 'input_unreadable', causes: string[] = []) {
    super(message, causes)
  }
}

/** what the model wrote at a rejected place (cut to 60 characters): in the usage ledger, so the weekly review sees WHAT was wrong, and in the repair re-ask (2026-12-16) */
function gave(root: unknown, path: PropertyKey[]): string {
  let v: unknown = root
  for (const k of path) { if (v === null || typeof v !== 'object') return ''; v = (v as Record<PropertyKey, unknown>)[k] }
  if (v === undefined) return ''
  const t = JSON.stringify(v) ?? ''
  return ` (gave ${t.length > 60 ? `${t.slice(0, 57)}...` : t})`
}

const stripFences = (t: string) => t.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')

/**
 * The ONLY way application code talks to a model.
 *   route → model chain → (retry w/ backoff) → fallback → JSON parse + Zod validate (+1 repair attempt)
 * and a ledger row is written for every attempt, success or failure.
 */
/** The reason of a failed attempt for the usage log: short, and made only of validation paths / provider messages (never the prompt or the model's answer). */
const whyFailed = (e: { message?: string }): string => String(e.message ?? '').replace(/\s+/g, ' ').slice(0, 300)

// a 402 also says RESOURCE_EXHAUSTED on Gemini ("Your prepay credit balance is depleted"): that is billing, not a busy moment, so it is never waited out
const isRateLimit = (e: unknown) => e instanceof ProviderError && e.status !== 402 && (e.status === 429 || e.code === 'rate_limited' || e.code === 'RESOURCE_EXHAUSTED')
/** the provider itself said no to everything for now: no credit (402), a key it does not accept (401) (a busy model is a rate limit instead, and a refused prompt is "blocked") */
const isProviderRefusal = (e: unknown) => e instanceof ProviderError && (e.status === 401 || e.status === 402 || e.code === 'UNAUTHENTICATED')
/** the provider is failing: server errors, unreachable, or access refused (403 can be one model the key may not use, so it counts here, a few in a row, not at once) */
const isOutage = (e: unknown) => e instanceof ProviderError && ((e.status ?? 0) >= 500 || e.status === 403 || e.code === 'UNAVAILABLE' || e.code === 'network' || e.code === 'PERMISSION_DENIED')
const limitKey = (def: ModelDefinition) => `${def.provider}:${def.model}`
/** rough size of a call for the tokens-per-minute bucket: characters / 3.5 for the input plus the output we expect */
const estimateTokens = (chars: number, maxOut?: number) => Math.ceil(chars / 3.5) + Math.min(maxOut ?? 2000, 4000)
/** a watched video at low resolution: about 100 tokens a second (frames + sound), up to the cut-off (an hour when none is set) */
const videoTokens = (v?: VideoLinkInput) => (v ? Math.ceil((v.endSec ?? 3600) * 100) : 0)

export class AIGateway {
  constructor(private readonly o: GatewayOptions) {}

  /**
   * CIRCUIT BREAKER, per provider: a billing or key refusal (401/402) passes the provider over for `refusalPauseMs`; `outageFailures` server, network or access (403) failures in a row
   * pass it over for `outagePauseMs`. "Passed over" = its models go behind the others in every chain (they are still the last resort, which is also how it is tried again
   * when the pause ends). Any good answer closes it.
   */
  private readonly health = new Map<string, { downUntil: number; failures: number }>()
  private clock = () => (this.o.now ?? Date.now)()
  private noteOutcome(provider: string, err?: unknown) {
    const h = this.health.get(provider) ?? { downUntil: 0, failures: 0 }
    if (err === undefined) { h.downUntil = 0; h.failures = 0 }
    else if (isProviderRefusal(err)) { h.downUntil = this.clock() + (this.o.refusalPauseMs ?? 120_000); try { this.o.onRefusal?.(provider, err as ProviderError) } catch { /* an alert must never break a request */ } }
    else if (isOutage(err) && ++h.failures >= (this.o.outageFailures ?? 3)) { h.downUntil = this.clock() + (this.o.outagePauseMs ?? 60_000); h.failures = 0 }
    this.health.set(provider, h)
  }
  /** ms this provider is still passed over for (0 = in use) */
  providerDownFor(provider: string): number {
    return Math.max(0, (this.health.get(provider)?.downUntil ?? 0) - this.clock())
  }
  /** inside one request: a model whose provider was just passed over is skipped while a model of a working provider is still to come (it would fail the same way) */
  private skipDown(chain: ModelDefinition[], i: number): boolean {
    const p = chain[i]!.provider
    return this.providerDownFor(p) > 0 && chain.slice(i + 1).some((m) => m.provider !== p && this.providerDownFor(m.provider) === 0)
  }
  /** the backup answered: tell the owner why the main models did not */
  private usedBackup(def: ModelDefinition, causes: string[]) {
    if ((this.o.isBackup ? this.o.isBackup(def) : !!this.o.backupProvider && def.provider === this.o.backupProvider)) this.o.onBackup?.(def, causes.length ? causes.join(' | ').slice(0, 300) : 'main models busy (overflow)')
  }

  /** one provider call, taking its turn at the limiter; the outcome teaches the limiter (a 429 pauses the model and shrinks its share) and the circuit breaker */
  private async limited<R>(def: ModelDefinition, tokens: number, signal: AbortSignal | undefined, call: () => Promise<R>, priority = 0): Promise<R> {
    const lim = this.o.limiter
    if (!lim) {
      try { const r = await call(); this.noteOutcome(def.provider); return r } catch (e) { this.noteOutcome(def.provider, e); throw e }
    }
    const permit = await lim.acquire(limitKey(def), tokens, signal, priority)
    try {
      const r = await call()
      permit.release({ ok: true })
      this.noteOutcome(def.provider)
      return r
    } catch (e) {
      this.noteOutcome(def.provider, e)
      // the provider says this model does not exist (closed to new accounts, retired): stop asking it for ten minutes, the other models answer meanwhile
      if (e instanceof ProviderError && (e.status === 404 || e.code === 'NOT_FOUND' || e.code === 'model_not_found')) lim.pause(limitKey(def), 10 * 60_000)
      // its quota for the day is used up (or the key's tier may not use it): pass it over until the time the provider gave; the next model answers meanwhile
      if (e instanceof ProviderError && e.exhaustedForMs) lim.pause(limitKey(def), e.exhaustedForMs)
      permit.release({ ok: false, rateLimited: isRateLimit(e), ...(e instanceof ProviderError && e.retryAfterMs ? { retryAfterMs: e.retryAfterMs } : {}) })
      throw e
    }
  }

  /**
   * Ready models first, in their own order. Passed to the back (so another answers instead of the call waiting): a model paused for long (rate-limited), a model whose queue is
   * long (overflow: it would refuse soon), and every model of a provider the circuit breaker passed over. If all of them are, the order stays as it is.
   */
  private readyFirst(chain: ModelDefinition[], tokens = 0): ModelDefinition[] {
    const lim = this.o.limiter
    const pausedLimit = this.o.skipPausedOverMs ?? 2000
    const busyLimit = this.o.overflowAfterMs ?? 5000
    const deferred = chain.filter((m) => this.providerDownFor(m.provider) > 0 || (lim ? lim.pausedFor(limitKey(m)) > pausedLimit || lim.waitFor(limitKey(m), tokens) > busyLimit : false))
    return deferred.length === 0 || deferred.length === chain.length ? chain : [...chain.filter((m) => !deferred.includes(m)), ...deferred]
  }

  /** a retry is allowed only while retries stay a small share of the calls; the pause after a 429 is the limiter's job, so no extra sleeping then */
  private canRetry(def: ModelDefinition, err: unknown, isLast = true): boolean {
    const lim = this.o.limiter
    // a used-up daily quota does not come back in seconds: never retry it, hand over to the next model (the last one fails with the reason)
    if (err instanceof ProviderError && err.exhaustedForMs) return false
    if (!lim) return true
    // A refusal for rate limit cost nothing (the provider did no work) and the limiter is what slows the system down, so these calls are not counted against
    // the retry budget: they wait their turn again, up to `rateLimitPatienceMs` in all, instead of failing the whole deck for a busy moment.
    if (isRateLimit(err) && !(!isLast && lim.pausedFor(limitKey(def)) > (this.o.skipPausedOverMs ?? 2000))) return true
    // rate-limited for long and another model could answer: move on to it now instead of waiting here (the last model has nobody to hand over to, so it waits its turn)
    if (!isLast && isRateLimit(err) && lim.pausedFor(limitKey(def)) > (this.o.skipPausedOverMs ?? 2000)) return false
    return lim.retryAllowed(limitKey(def))
  }

  async run<T>(input: RunInput<T>): Promise<T> {
    const registry = typeof this.o.registry === 'function' ? await this.o.registry() : this.o.registry
    if (input.videoLink && !YOUTUBE_WATCH_URL.test(input.videoLink.url)) throw new AIInputError('only a canonical YouTube watch link can be sent as a video', 'input_unsupported')
    let chain = this.readyFirst(input.model ? registry.chainFor(input.model) : registry.chain(input.route), estimateTokens(input.system.length + input.prompt.length, input.maxOutputTokens) + videoTokens(input.videoLink))
    if (chain.length === 0) throw new AIUnavailableError(input.model ? `model "${input.model}" is not available` : `no models configured for route "${input.route}"`, [])
    const causes: string[] = []
    if (input.videoLink) {
      // only the models whose provider can open the link itself: another one would answer without having seen the video
      const watching = chain.filter((d) => this.o.providers[d.provider]?.watchesVideoLinks === true)
      for (const d of chain) if (!watching.includes(d)) causes.push(`${d.model}: provider "${d.provider}" cannot watch video links`)
      if (watching.length === 0) throw new AIInputError('no configured model can watch a video link', 'input_unsupported', causes)
      chain = watching
    }

    for (const [i, def] of chain.entries()) {
      const provider = this.o.providers[def.provider]
      if (!provider) {
        causes.push(`${def.model}: provider "${def.provider}" not configured`)
        continue
      }
      if (this.skipDown(chain, i)) continue
      try {
        const out = await this.runOnModel(def, provider, input, i === chain.length - 1)
        this.usedBackup(def, causes)
        return out
      } catch (e) {
        if (input.signal?.aborted) throw e
        // the input itself cannot be read (a private video): every model would fail the same way, and each try may cost money
        if (e instanceof ProviderError && e.code === 'input_unreadable') throw new AIInputError(e.message, 'input_unreadable', [...causes, `${def.model}: ${e.message}`])
        const reason = e instanceof Error ? e.message : String(e)
        causes.push(`${def.model}: ${reason}`)
        const next = chain[i + 1]
        if (next) this.o.onFallback?.(def.model, next.model, reason)
      }
    }
    throw new AIUnavailableError('all models failed', causes)
  }

  /**
   * Picture generation: same discipline as text — model chain (same tier), retry on transient errors, a ledger row for
   * EVERY attempt (cost = per-image price, recorded even if the caller later discards the picture), output validated
   * (mime allow-list, size cap) before it is trusted.
   */
  async image(input: ImageRunInput): Promise<ImageResult> {
    const registry = typeof this.o.registry === 'function' ? await this.o.registry() : this.o.registry
    const chain = this.readyFirst(registry.imageChainFor(input.model))
    if (chain.length === 0) throw new AIUnavailableError(`image model "${input.model}" is not available`, [])
    const causes: string[] = []
    const retries = this.o.retriesPerModel ?? 1
    const sleep = this.o.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)))
    for (const [i, def] of chain.entries()) {
      const provider = this.o.providers[def.provider]
      if (!provider?.generateImage) {
        causes.push(`${def.model}: provider "${def.provider}" cannot generate images`)
        continue
      }
      if (this.skipDown(chain, i)) continue
      for (let attempt = 0; ; attempt++) {
        const started = Date.now()
        const signal = AbortSignal.any([AbortSignal.timeout(this.o.imageTimeoutMs ?? 90_000), ...(input.signal ? [input.signal] : [])])
        let usage = ZERO_USAGE
        let modelVersion: string | undefined
        let reported: number | undefined
        const rec = (status: 'success' | 'error', code?: string, detail?: string) => this.record(def, { ...input, requestType: 'image_generation', system: '', prompt: input.prompt, route: 'quality', schema: undefined as never }, usage, modelVersion, started, status, code, reported, detail)
        try {
          const res = await this.limited(def, 0, signal, () => provider.generateImage!({ model: def.model, prompt: input.prompt, aspectRatio: input.aspectRatio, signal }))
          usage = res.usage
          modelVersion = res.modelVersion
          reported = res.reportedCostUsd
          if (!(IMAGE_MIMES as readonly string[]).includes(res.mime)) throw new ProviderError(`unsupported image type ${res.mime}`, 'bad_image', false)
          if (res.bytes.length === 0 || res.bytes.length > MAX_IMAGE_BYTES) throw new ProviderError(`image size out of range (${res.bytes.length} bytes)`, 'bad_image', false)
          await rec('success')
          this.usedBackup(def, causes)
          return { bytes: res.bytes, mime: res.mime, model: def, providerCostUsd: computeCostUsd({ ...usage, inputTokens: 0, outputTokens: 0 }, def.pricing) }
        } catch (e) {
          const err = e instanceof ProviderError ? e : new ProviderError((e as Error).message, 'unknown', false)
          await rec('error', err.code, whyFailed(err))
          if (input.signal?.aborted) throw e
          if (err.code === 'blocked') throw err // the prompt itself is refused: another model / retry won't help and we must tell the user
          if (err.retryable && attempt < retries && this.canRetry(def, err)) {
            await sleep(isRateLimit(err) ? (err.retryAfterMs ?? 1000 * 2 ** attempt) : 1000 * 2 ** attempt)
            continue
          }
          causes.push(`${def.model}: ${err.message}`)
          const next = chain[i + 1]
          if (next) this.o.onFallback?.(def.model, next.model, err.message)
          break
        }
      }
    }
    throw new AIUnavailableError('all image models failed', causes)
  }

  /**
   * A model answer grounded on live web search: free text plus the pages it used. Same discipline as `run` (model chain, ledger row for every
   * attempt including the search fee) but the reply is text, not JSON, because search tools cannot be combined with a JSON-only mode.
   * The text is UNTRUSTED web content: callers store it as a source and never act on instructions in it.
   */
  async search(input: SearchRunInput): Promise<SearchResult> {
    const registry = typeof this.o.registry === 'function' ? await this.o.registry() : this.o.registry
    const chain = this.readyFirst(input.model ? registry.chainFor(input.model) : registry.chain(input.route))
    if (chain.length === 0) throw new AIUnavailableError('no models configured for search', [])
    const causes: string[] = []
    for (const [i, def] of chain.entries()) {
      const provider = this.o.providers[def.provider]
      if (!provider) { causes.push(`${def.model}: provider "${def.provider}" not configured`); continue }
      if (this.skipDown(chain, i)) continue
      const started = Date.now()
      const signal = AbortSignal.any([AbortSignal.timeout(this.o.timeoutMs ?? 60_000), ...(input.signal ? [input.signal] : [])])
      let usage = ZERO_USAGE
      let reported: number | undefined
      let extra = 0
      try {
        const res = await this.limited(def, estimateTokens(input.system.length + input.prompt.length, input.maxOutputTokens), signal, () => provider.generateText({ model: def.model, system: input.system, prompt: input.prompt, webSearch: true, signal, maxOutputTokens: input.maxOutputTokens ?? 4000, thinkingBudget: def.minThinkingBudget ?? 0 }))
        usage = res.usage; reported = res.reportedCostUsd; extra = res.extraCostUsd ?? 0
        if (!res.text.trim()) throw new ProviderError('model returned no text', 'empty', false)
        await this.record(def, { ...input, schema: undefined as never }, usage, res.modelVersion, started, 'success', undefined, reported, undefined, extra)
        this.usedBackup(def, causes)
        return { text: res.text, citations: res.citations ?? [], model: def }
      } catch (e) {
        const err = e instanceof ProviderError ? e : new ProviderError((e as Error).message, 'unknown', false)
        await this.record(def, { ...input, schema: undefined as never }, usage, undefined, started, 'error', err.code, reported, whyFailed(err), extra)
        causes.push(`${def.model}: ${err.message}`)
        if (input.signal?.aborted) throw err
      }
    }
    throw new AIUnavailableError('all models failed', causes)
  }

  private async runOnModel<T>(def: ModelDefinition, provider: AIProvider, input: RunInput<T>, isLast = true): Promise<T> {
    const retries = input.retries ?? this.o.retriesPerModel ?? 2
    const sleep = this.o.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)))
    let prompt = input.prompt
    let repaired = false
    let firstRateLimitAt: number | undefined

    for (let attempt = 0; ; attempt++) {
      const started = Date.now()
      const signal = AbortSignal.any([AbortSignal.timeout(input.timeoutMs ?? this.o.timeoutMs ?? 60_000), ...(input.signal ? [input.signal] : [])])
      let usage = ZERO_USAGE
      let modelVersion: string | undefined
      let reported: number | undefined
      try {
        const res = await this.limited(def, estimateTokens(input.system.length + prompt.length, input.maxOutputTokens) + videoTokens(input.videoLink), signal, () => provider.generateText({
          model: def.model, system: input.system, prompt, json: true, signal,
          ...(input.images?.length ? { images: input.images } : {}),
          ...(input.media?.length ? { media: input.media } : {}),
          ...(input.videoLink ? { videoLink: input.videoLink } : {}),
          ...(input.mediaResolution ? { mediaResolution: input.mediaResolution } : {}),
          ...(input.temperature !== undefined ? { temperature: input.temperature } : {}),
          // never leave the output unbounded: a runaway or prompt-injected generation must have a ceiling (generous: these are JSON documents, not chat)
          maxOutputTokens: input.maxOutputTokens ?? MAX_OUTPUT_TOKENS_DEFAULT,
          thinkingBudget: Math.max(input.thinkingBudget ?? this.o.defaultThinkingBudget ?? 0, def.minThinkingBudget ?? 0),
        }), input.priority ?? 0)
        usage = res.usage
        modelVersion = res.modelVersion
        reported = res.reportedCostUsd

        let parsed: unknown
        try {
          parsed = JSON.parse(stripFences(res.text))
        } catch {
          // (how it starts and ends, and its length: a cut-off answer, prose around the JSON or two documents look different in the review)
          const t = res.text.trim()
          throw new ProviderError(`model returned invalid JSON (${t.length} chars, starts ${JSON.stringify(t.slice(0, 40))}, ends ${JSON.stringify(t.slice(-40))})`, 'invalid_json', false)
        }
        const checked = input.schema.safeParse(parsed)
        if (!checked.success) {
          const why = `model output failed validation: ${checked.error.issues.slice(0, 4).map((x) => `${x.path.join('.')}: ${x.message}${gave(parsed, x.path)}`).join('; ')}`
          // the second answer is wrong too: keep what is valid of it (the caller names the rest), rather than failing the whole request
          if (repaired && input.salvage) {
            const kept = input.salvage.safeParse(parsed)
            if (kept.success) { await this.record(def, input, usage, modelVersion, started, 'success', 'salvaged', reported, why.slice(0, 1000)); this.answered(def, input, usage); return kept.data }
          }
          throw new ProviderError(why, 'invalid_output', false)
        }

        await this.record(def, input, usage, modelVersion, started, 'success', undefined, reported)
        this.answered(def, input, usage)
        return checked.data
      } catch (e) {
        const err = e instanceof ProviderError ? e : new ProviderError((e as Error).message, 'unknown', false)
        await this.record(def, input, usage, modelVersion, started, 'error', err.code, reported, whyFailed(err))

        // One repair pass: tell the model exactly what was wrong (output is still untrusted, still re-validated).
        if ((err.code === 'invalid_json' || err.code === 'invalid_output') && !repaired) {
          repaired = true
          prompt = `${input.prompt}\n\nYour previous reply was rejected: ${err.message}\nReply again with ONLY a valid JSON document that satisfies the requested shape.`
          continue
        }
        if (input.signal?.aborted) throw err // the caller gave up (a hedged duplicate that lost, a cancelled job): retrying an aborted call only logs more failures
        if (this.o.limiter && isRateLimit(err)) firstRateLimitAt ??= Date.now()
        const patient = firstRateLimitAt !== undefined && Date.now() - firstRateLimitAt < (this.o.rateLimitPatienceMs ?? 90_000) && this.canRetry(def, err, isLast)
        if (err.retryable && (patient || (attempt < retries && this.canRetry(def, err, isLast)))) {
          // a refused call waits the time the provider asked (else the usual back-off, with jitter) before it takes its turn again; a model that is refusing most calls is paused by the limiter itself
          await sleep(Math.max(isRateLimit(err) ? (err.retryAfterMs ?? 0) : 0, Math.min(8000, 500 * 2 ** attempt)) + Math.floor(Math.random() * 250))
          continue
        }
        throw err
      }
    }
  }

  private answered(def: ModelDefinition, input: RunInput<unknown>, usage: Usage) {
    try { input.onAnswer?.({ model: def, usage, providerCostUsd: computeCostUsd(usage, def.pricing) }) } catch { /* a caller's note-taking must never fail the answer */ }
  }

  private record(def: ModelDefinition, input: RunInput<unknown>, usage: Usage, modelVersion: string | undefined, started: number, status: 'success' | 'error', errorCode?: string, reportedCostUsd?: number, errorDetail?: string, extraCostUsd = 0) {
    return this.o.recordUsage({
      ...input.ctx,
      provider: def.provider,
      model: def.model,
      modelVersion,
      requestType: input.requestType,
      usage,
      latencyMs: Date.now() - started,
      status,
      errorCode,
      ...(errorDetail ? { errorDetail } : {}),
      // pictures are billed per image (token counts are kept for analytics but not priced, or they'd be counted twice)
      providerCostUsd: computeCostUsd(input.requestType === 'image_generation' ? { ...usage, inputTokens: 0, outputTokens: 0 } : usage, def.pricing) + extraCostUsd,
      reportedCostUsd,
      pricing: def.pricing,
    })
  }
}
