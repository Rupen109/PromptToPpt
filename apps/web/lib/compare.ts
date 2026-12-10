import { DESIGNS } from '@prompttoppt/theme'
import { formatMoney, type PlansResponse } from '@prompttoppt/api-client'
import type { Competitor, RowKey } from './competitors'

type Plan = PlansResponse['plans'][number]

const FORMAT_NAMES: Record<string, string> = { pptx: 'PowerPoint', pdf: 'PDF', png: 'PNG', jpg: 'JPG', html: 'HTML' }
const list = (xs: string[]) => (xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)
const isFree = (p: Plan) => p.prices.length > 0 && p.prices.every((x) => x.amountMinor === 0)
const monthly = (p: Plan) => p.prices.find((x) => x.interval === 'month')

/**
 * SlidesDone's own column. Everything that can change (plan prices, credits, limits, export formats, who gets Edit with AI) is read from the live plan data, so this page cannot disagree with
 * the pricing page; the rest is what the product does today (inputs as on /ai-ppt-maker, languages as in planHighlights). With no plan data it falls back to a pointer to the pricing page.
 */
export function ourFacts(plans: Plan[] | null): Record<RowKey, string> {
  const free = plans?.find(isFree)
  const paid = (plans ?? []).filter((p) => !isFree(p) && monthly(p))
  const everyPlanEdits = !!plans?.length && plans.every((p) => p.features.aiEdits)
  const common = paid.length ? (['pptx', 'pdf', 'png', 'jpg', 'html'] as const).filter((f) => paid.every((p) => p.features.exportFormats.includes(f))) : []
  return {
    kind: 'A web app: you write, edit, design and export in your browser, with nothing to install.',
    free: free
      ? `${free.monthlyCredits.toLocaleString('en-US')} credits every month, ${free.maxPresentationsPerMonth ? `${free.maxPresentationsPerMonth} decks a month of ` : 'decks of '}up to ${free.maxSlides} slides, the full editor${free.features.aiEdits ? ' and Edit with AI' : ''}.`
      : 'See the pricing page for the free plan.',
    paid: paid.length
      ? `${list(paid.map((p) => `${p.name} ${formatMoney(monthly(p)!.amountMinor, monthly(p)!.currency)} (${p.monthlyCredits.toLocaleString('en-US')} credits)`))} a month. Visitors in India see rupee prices.`
      : 'See the pricing page.',
    inputs: 'A prompt, or a PDF, Word, Excel or PowerPoint file, an email, a web link, a Google Doc, your own recording or a YouTube transcript.',
    export: common.length ? `${list(common.map((f) => FORMAT_NAMES[f]))} on every paid plan; more formats on the higher plans.` : 'See the pricing page for the export formats of each plan.',
    edit: everyPlanEdits ? 'A full editor in your browser, and Edit with AI on every plan, the free one included.' : 'A full editor in your browser, and Edit with AI on paid plans.',
    // the same "100+ languages" the pricing page shows (planHighlights), with how it works: a comparison beside a rival's "14+ languages" must not hide that our picker lists 14
    // (OFFERED_LANGUAGE_CODES) and the rest come from "Auto-detect language", which writes in the language of the request (DECK_LANGUAGES: 120)
    languages: '100+ languages: 14 in the language picker, and any other when you choose Auto-detect and write in it.',
  }
}

/** the numbers the "choose SlidesDone" reasons mention: read from our data, never typed */
export function ourTokens(plans: Plan[] | null): { templates: string; maxSlides: string } {
  return { templates: String(DESIGNS.length), maxSlides: String(Math.max(0, ...(plans ?? []).map((p) => p.maxSlides)) || 60) }
}
export const fill = (text: string, t: Record<string, string>) => text.replace(/\{(\w+)\}/g, (m, k) => t[k] ?? m)

/** the lowest monthly price of a paid SlidesDone plan, for the hub */
export function ourEntryPrice(plans: Plan[] | null): string | null {
  const prices = (plans ?? []).filter((p) => !isFree(p)).map((p) => monthly(p)).filter(Boolean) as { amountMinor: number; currency: string }[]
  if (!prices.length) return null
  const low = prices.reduce((a, b) => (b.amountMinor < a.amountMinor ? b : a))
  return formatMoney(low.amountMinor, low.currency)
}

export const sourceHosts = (c: Competitor) => [...new Set(Object.values(c.facts).flatMap((f) => f!.src))]
