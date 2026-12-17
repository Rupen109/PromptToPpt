import type { PlansResponse } from '@prompttoppt/api-client'
import { loadPlans } from './plans'

type Plan = PlansResponse['plans'][number]

/**
 * What the free plan does and which paid plans add export and Morph, in words, read from the live plan data: the pages that say "free" (the AI PPT maker, the
 * students page, the Hinglish guide) state only this, so their claims change when the plans change. Owner rule (2026-12-17): making and editing decks with AI is
 * free; downloading a deck (PowerPoint, PDF) is on paid plans. Null when the plan data cannot be read: the pages then fall back to wording with no numbers.
 */
export interface PlanFacts {
  /** "150" */
  credits: string
  /** decks a month on the free plan, when it has a limit */
  decks: number | null
  /** the longest deck on the free plan */
  slides: number
  /** Edit with AI on the free plan */
  aiEdits: boolean
  /** the free plan downloads nothing (no export formats) */
  freeExports: boolean
  /** the first paid plan that exports PowerPoint ("Pro") */
  exportFrom: string | null
  /** the plans that include Morph ("Gold and Premium") */
  morphPlans: string
  /** "150 credits a month, 5 decks of up to 10 slides, the full editor and Edit with AI" */
  freeSummary: string
}

const isFree = (p: Plan) => p.prices.length > 0 && p.prices.every((x) => x.amountMinor === 0)
const list = (xs: string[]) => (xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)

export function planFacts(plans: Plan[] | null | undefined): PlanFacts | null {
  const free = plans?.find(isFree)
  if (!plans || !free) return null
  const paid = plans.filter((p) => !isFree(p))
  const credits = free.monthlyCredits.toLocaleString('en-US')
  const decks = free.maxPresentationsPerMonth || null
  const parts = [`${credits} credits a month`, decks ? `${decks} decks of up to ${free.maxSlides} slides` : `decks of up to ${free.maxSlides} slides`]
  if (free.features.advancedEditor) parts.push('the full editor')
  if (free.features.aiEdits) parts.push('Edit with AI')
  return {
    credits, decks, slides: free.maxSlides, aiEdits: free.features.aiEdits, freeExports: free.features.exportFormats.length > 0,
    exportFrom: paid.find((p) => p.features.exportFormats.includes('pptx'))?.name ?? null,
    morphPlans: list(plans.filter((p) => p.features.morph).map((p) => p.name)),
    freeSummary: list(parts),
  }
}

export async function loadPlanFacts(): Promise<PlanFacts | null> {
  return planFacts((await loadPlans())?.plans)
}

/** the export sentence every "free" page carries: what is free and what is not, from the plan data */
export function exportLine(f: PlanFacts | null): string {
  if (f?.freeExports) return 'Every plan, the free one included, can download decks.'
  return f?.exportFrom
    ? `Downloading a deck as a PowerPoint (.pptx) or PDF file is on the paid plans, from ${f.exportFrom}.`
    : 'Downloading a deck as a PowerPoint (.pptx) or PDF file is on the paid plans.'
}
