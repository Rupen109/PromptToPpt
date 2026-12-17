import type { ModelPricing, Usage } from './types'

/**
 * USD cost from normalised usage and a pricing snapshot.
 * Gemini semantics: promptTokenCount INCLUDES cached tokens; thinking tokens are billed at the output rate.
 * Sound tokens (part of the uncached input) are billed at the audio rate when the model has one (Gemini 3.1 Flash-Lite bills audio at twice its text/video rate).
 */
export function computeCostUsd(usage: Usage, p: Pick<ModelPricing, 'inputPerMTokUsd' | 'outputPerMTokUsd' | 'cachedInputPerMTokUsd' | 'perImageUsd' | 'audioInputPerMTokUsd'>): number {
  const uncachedInput = Math.max(0, usage.inputTokens - usage.cachedTokens)
  const audio = Math.min(uncachedInput, Math.max(0, usage.audioTokens ?? 0))
  const cachedRate = p.cachedInputPerMTokUsd ?? p.inputPerMTokUsd
  const cost =
    ((uncachedInput - audio) * p.inputPerMTokUsd) / 1e6 +
    (audio * (p.audioInputPerMTokUsd ?? p.inputPerMTokUsd)) / 1e6 +
    (usage.cachedTokens * cachedRate) / 1e6 +
    ((usage.outputTokens + usage.reasoningTokens) * p.outputPerMTokUsd) / 1e6 +
    usage.imageCount * (p.perImageUsd ?? 0)
  return Math.round(cost * 1e8) / 1e8
}
