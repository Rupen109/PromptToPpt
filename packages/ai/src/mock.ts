import { ProviderError, type AIProvider, type ImageRequest, type ImageResponse, type TextRequest, type TextResponse } from './types'

export interface MockOptions {
  /**
   * Pretend to be Gemini on AI Studio for video links: the call is accepted and the "watched" seconds become usage the way Gemini reports a YouTube link
   * (VIDEO tokens only, frames and sound together: 91 a second at low resolution; `endSec` cuts it). Without this option a video link is refused like any
   * provider that cannot watch one. Return the length of the video the link points to.
   */
  videoSeconds?: (req: TextRequest) => number
}

const VIDEO_PER_SEC = 91

/**
 * Deterministic provider for tests and key-less local dev. `respond` receives the request and returns text
 * (or throws a ProviderError to simulate outages). Token counts are estimated (~4 chars/token).
 */
export class MockProvider implements AIProvider {
  readonly id = 'gemini' // pretends to be the real provider so registry/pricing/ledger paths are exercised
  readonly watchesVideoLinks: boolean
  readonly calls: TextRequest[] = []
  readonly imageCalls: ImageRequest[] = []
  constructor(
    private readonly respond: (req: TextRequest, n: number) => string | Promise<string>,
    private readonly respondImage?: (req: ImageRequest, n: number) => { bytes: Uint8Array; mime: string } | Promise<{ bytes: Uint8Array; mime: string }>,
    private readonly options: MockOptions = {},
  ) {
    if (respondImage) this.generateImage = async (req) => this.image(req)
    this.watchesVideoLinks = !!options.videoSeconds
  }

  generateImage?: (req: ImageRequest) => Promise<ImageResponse>
  private async image(req: ImageRequest): Promise<ImageResponse> {
    this.imageCalls.push(req)
    const out = await this.respondImage!(req, this.imageCalls.length)
    return { ...out, modelVersion: `${req.model}-mock`, usage: { inputTokens: Math.ceil(req.prompt.length / 4), cachedTokens: 0, outputTokens: 1290, reasoningTokens: 0, imageCount: 1 } }
  }

  async generateText(req: TextRequest): Promise<TextResponse> {
    if (req.videoLink && !this.options.videoSeconds) throw new ProviderError('this provider cannot watch video links', 'input_unsupported', false)
    this.calls.push(req)
    const text = await this.respond(req, this.calls.length)
    const seconds = req.videoLink ? Math.max(0, Math.min(this.options.videoSeconds!(req), req.videoLink.endSec ?? Infinity)) : 0
    const videoTokens = Math.round(seconds * VIDEO_PER_SEC)
    return {
      text,
      ...(req.webSearch ? { citations: [{ url: 'https://example.com/mock-page', title: 'Mock page' }], extraCostUsd: 0.035 } : {}),
      modelVersion: `${req.model}-mock`,
      usage: {
        inputTokens: Math.ceil((req.system.length + req.prompt.length) / 4) + videoTokens, cachedTokens: 0, outputTokens: Math.ceil(text.length / 4), reasoningTokens: 0, imageCount: 0,
        ...(req.videoLink ? { videoTokens } : {}),
      },
    }
  }
}

export { ProviderError }
