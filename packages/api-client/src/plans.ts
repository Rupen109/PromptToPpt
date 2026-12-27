import { brandKitLimit, collaboratorLimit, ONCE_PROVIDER, planChange, soldOnce, type PlanView, type SubscriptionSummary } from '@prompttoppt/validation'

/** "$20", "₹1,499" — Intl handles grouping/symbols; amounts are stored in minor units. */
export function formatMoney(amountMinor: number, currency: string): string {
  const major = amountMinor / 100
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', { style: 'currency', currency, maximumFractionDigits: major % 1 === 0 ? 0 : 2 }).format(major)
}

export type BillingInterval = 'month' | 'year'

/**
 * Price to display for an interval. Yearly plans show the per-month equivalent plus the yearly total and the saving vs
 * paying monthly (computed from the two prices, never typed).
 */
export function priceFor(plan: PlanView, interval: BillingInterval): { text: string; billed: string; saving: string | null } | null {
  const monthly = plan.prices.find((p) => p.interval === 'month')
  const yearly = plan.prices.find((p) => p.interval === 'year')
  const chosen = interval === 'year' ? (yearly ?? monthly) : (monthly ?? yearly)
  if (!chosen) return null
  if (chosen.amountMinor === 0) return { text: formatMoney(0, chosen.currency), billed: 'Free forever', saving: null }
  // a currency sold as time paid once (validation soldOnce: US dollars through PayPal) is not "billed": nothing is charged again by itself
  const once = soldOnce(chosen.currency)
  if (chosen.interval === 'month') return { text: formatMoney(chosen.amountMinor, chosen.currency), billed: once ? 'Paid once for 1 month, no auto-renewal' : 'Billed monthly', saving: null }
  const saving = monthly ? Math.round((1 - chosen.amountMinor / (monthly.amountMinor * 12)) * 100) : 0
  return { text: formatMoney(Math.round(chosen.amountMinor / 12), chosen.currency), billed: once ? `Paid once: ${formatMoney(chosen.amountMinor, chosen.currency)} for 1 year, no auto-renewal` : `Billed annually (${formatMoney(chosen.amountMinor, chosen.currency)}/yr)`, saving: saving > 0 ? `Save ${saving}%` : null }
}

/** @deprecated kept for older callers: yearly view. */
export const monthlyDisplay = (plan: PlanView) => priceFor(plan, 'year')

/**
 * Which plans include AI-built Morph decks, and how many a month, from the live plan data: "the Gold plan (10 AI-built Morph decks a month) and the Premium plan (30 a month)".
 * Used in the quotable answer on /morph-animation-templates, so the numbers there cannot drift from what the plans really give. Null when no plan has Morph.
 */
export function morphPlansPhrase(plans: PlanView[]): string | null {
  const withMorph = plans.filter((p) => p.features.morph && p.features.morphDecksPerMonth > 0)
  if (!withMorph.length) return null
  const parts = withMorph.map((p, i) => `the ${p.name} plan (${p.features.morphDecksPerMonth}${i === 0 ? ' AI-built Morph decks' : ''} a month)`)
  return parts.length === 1 ? parts[0]! : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`
}

/**
 * One line about what the free plan includes, built from the plan data (so it can never disagree with the pricing page). Only things the plan really has are listed;
 * a plan that has no free tier, or whose numbers are missing, gives null and the page shows no line at all.
 */
export function freePlanLine(plans: PlanView[]): string | null {
  const free = plans.find((p) => p.monthlyCredits > 0 && p.prices.length > 0 && p.prices.every((x) => x.amountMinor === 0))
  if (!free) return null
  const parts = [`${free.monthlyCredits.toLocaleString('en-US')} credits a month`]
  if (free.maxPresentationsPerMonth) parts.push(`${free.maxPresentationsPerMonth} decks of up to ${free.maxSlides} slides`)
  else parts.push(`decks of up to ${free.maxSlides} slides`)
  if (free.features.advancedEditor) parts.push('the full editor')
  if (free.features.aiEdits) parts.push('Edit with AI')
  parts.push('100+ languages')
  return `Free to start: ${parts.join(' · ')}`
}

const FORMATS: Record<string, string> = { pptx: 'PPTX', pdf: 'PDF', png: 'PNG', jpg: 'JPG', html: 'HTML' }

/**
 * Feature bullets generated FROM the plan data, so the marketing copy and the pricing in the DB cannot disagree.
 * (If a plan flag changes, the page changes; nothing is typed twice.)
 */
export function planHighlights(plan: PlanView, previous?: PlanView): { lead: string | null; items: string[] } {
  const f = plan.features
  const items: string[] = [`${plan.monthlyCredits.toLocaleString('en-US')} credits / month`]
  // Editing never asks which model: we route each job ourselves (a fast model reads your message, our best writes the slides, an image model makes the pictures).
  // Premium is the only plan that may ALSO pick the model a whole deck is written with, in the create flow (`modelChoice` + the frontier tier,
  // services/api/src/billing/seed.ts and routes/models.ts) — so it is the only plan whose line may say "most capable".
  items.push(f.modelTiers.includes('frontier') ? 'Best AI models: fast and most capable for each deck' : 'AI models chosen for each job: fast for edits, our best for writing slides')
  // the queue really has lanes (laneOfSpeed, services/api/src/generation/queue.ts): ultra is served first, then fast, then everyone else
  if (f.speed !== 'standard') items.push(f.speed === 'ultra' ? 'Top of the queue: your decks are built first, however busy we are' : 'Fast lane: your decks are built ahead of free ones')
  items.push(plan.maxPresentationsPerMonth ? `${plan.maxPresentationsPerMonth} presentations / month` : `Up to ${plan.maxSlides} slides per presentation`)
  if (plan.maxPresentationsPerMonth) items.push(`Up to ${plan.maxSlides} slides per presentation`)
  if (f.premiumTemplates) items.push('Premium templates')
  if (plan.maxImagesPerPresentation > 0) items.push(`Up to ${plan.maxImagesPerPresentation} AI images per presentation`)
  items.push(f.livePreview ? 'Live preview, present mode and share links' : 'Build and edit in the editor (no preview)')
  items.push(f.watermark ? 'Watermark on presentations' : 'No watermark')
  items.push(f.exportFormats.length ? `Export in ${f.exportFormats.map((x) => FORMATS[x] ?? x).join(', ')}` : 'No export — upgrade to export')
  items.push(f.advancedSharing ? `Edit together: invite up to ${collaboratorLimit(plan.id, f)} people per presentation` : f.livePreview ? 'Share view-only links' : 'No share links')
  if (f.advancedSharing) items.push('Share links with a password, an end date or an email question')
  if (f.advancedEditor) items.push('Advanced editor')
  if (f.aiEdits) items.push('AI edits')
  items.push('Object animations and slide transitions')
  if (f.morph) items.push(`Morph animation: ${f.morphDecksPerMonth} AI-built Morph decks a month`)
  if (f.templateFromFile) items.push("Use your own PowerPoint's design: upload a .pptx and make new decks in the same look")
  if (f.referenceDesign) items.push('Copy a design from a picture: attach a slide picture and Edit with AI lays your slides out like it')
  if (f.customersPerList) items.push(`One deck, many customers: fill a deck from an Excel list of up to ${f.customersPerList} customers, with a file and a link for each`)
  items.push('Write decks in 100+ languages')
  if (f.askDeck) items.push('Chat with your presentation (AskPPT)')
  if (f.webData === 'web') items.push('Wikipedia & live web search data')
  else if (f.webData === 'wikipedia') items.push('Wikipedia data with citations')
  // brand kits: only plans with the `brandKit` flag, as many as the server allows (brandKitLimit, shared with services/api src/brand/kits.ts). The shared knowledge base is not built yet, so it is not advertised.
  const kits = brandKitLimit(plan.id, f)
  if (kits) items.push(kits === 1 ? 'Brand kit: your logo, colours and fonts' : `Up to ${kits} brand kits (logo, colours, fonts)`)
  if (f.support === 'whatsapp') items.push('24/7 support · WhatsApp')

  if (!previous) return { lead: null, items }
  // For higher tiers show only what's new (the page says "All <previous> features, plus:")
  const prev = new Set(planHighlights(previous).items)
  return { lead: `All ${previous.name} features, plus:`, items: items.filter((i) => !prev.has(i)) }
}

/**
 * Where a plan card stands for the person looking at it, so every pricing surface (the website's pricing cards, the editor's upgrade window) says the same thing.
 * It is `planChange` (packages/validation plans.ts), the same rule the server enforces, put in card terms:
 *  · `current`: the plan they have now (a granted plan counts whatever billing period is shown: it is not billed). Shown as "Current plan", never offered again.
 *  · `other-interval`: their plan billed yearly instead of monthly: offered as a billing switch (an upgrade: unused credits move over).
 *  · `upgrade`: a higher plan. `extend`: more time on a plan paid once.
 *  · `ending`: their plan, renewal cancelled, still running: offered again only after it ends (no paying twice for the same days).
 *  · `downgrade`: a lower plan, or yearly → monthly. NOT offered (owner 2026-12-18): the card shows that their plan already includes it, with no button.
 *  · `none`: signed out or on the free plan: offered as usual.
 * `sub` is GET /billing/subscription's `subscription` (null = no running paid plan).
 */
export type PlanStanding = 'current' | 'other-interval' | 'extend' | 'upgrade' | 'downgrade' | 'ending' | 'none'

export function planStanding(planId: string, interval: BillingInterval, sub: Pick<SubscriptionSummary, 'planId' | 'interval' | 'provider'> & { cancelAtPeriodEnd?: boolean } | null | undefined): PlanStanding {
  const change = planChange(sub ? { ...sub, cancelAtPeriodEnd: sub.cancelAtPeriodEnd ?? false } : null, { planId, interval })
  if (change === 'new') return 'none'
  if (change === 'upgrade' && sub?.planId === planId) return 'other-interval'
  return change
}

/** Whether a card with this standing gets a buy button at all (a downgrade, the current plan and a plan that is ending get none). */
export const standingBuys = (s: PlanStanding): boolean => s === 'none' || s === 'upgrade' || s === 'other-interval' || s === 'extend'

/** The button (or, for a card without one, the short line) text for a plan card, from its standing ("Get Gold" when nobody is signed in). */
export function planActionLabel(plan: Pick<PlanView, 'name'>, standing: PlanStanding, interval: BillingInterval): string {
  switch (standing) {
    case 'current': return 'Your current plan'
    case 'extend': return `Add ${interval === 'year' ? 'a year' : 'a month'} of ${plan.name}`
    case 'other-interval': return 'Switch to annual billing'
    case 'upgrade': return `Upgrade to ${plan.name}`
    case 'downgrade': return 'Included in your plan'
    case 'ending': return 'Ends soon: buy again after it ends'
    default: return `Get ${plan.name}`
  }
}

/** The line a card without a buy button shows under the price: why there is no button. */
export function standingNote(standing: PlanStanding, sub: Pick<SubscriptionSummary, 'planId' | 'currentPeriodEnd'> | null | undefined, planNames: Record<string, string> = {}): string | null {
  if (!sub) return null
  const when = new Date(sub.currentPeriodEnd).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  if (standing === 'downgrade') return `Your ${planNames[sub.planId] ?? 'current'} plan already includes everything here.`
  if (standing === 'ending') return `Your plan ends ${when}. You can subscribe again after that.`
  return null
}

/** One line under the current plan: when it renews or ends ("Renews 12 Dec 2026", "Ends 12 Dec 2026", "Granted until 12 Dec 2026"; the billing period is already under the price). */
export function currentPlanNote(sub: Pick<SubscriptionSummary, 'interval' | 'provider' | 'currentPeriodEnd' | 'cancelAtPeriodEnd'>): string {
  const when = new Date(sub.currentPeriodEnd).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  if (sub.provider === 'grant') return `Granted until ${when}`
  if (sub.provider === ONCE_PROVIDER) return `Paid until ${when} (does not renew by itself)`
  if (sub.cancelAtPeriodEnd) return `Ends ${when} (not renewing)`
  return `Renews ${when}`
}

/**
 * The promise the plan window makes BEFORE an upgrade is paid (owner 2026-12-18: tell people their credits are not lost). From GET /billing/change-preview.
 * Empty when nothing moves.
 */
export function upgradeCarryLines(p: { moveCredits: number; monthly: { credits: number; months: number; last: string } | null }, fromPlan: string, toPlan: string): string[] {
  const n = (x: number) => x.toLocaleString('en-US')
  const out: string[] = []
  if (p.moveCredits > 0) out.push(`Your ${n(p.moveCredits)} unused ${fromPlan} credits move to ${toPlan} and never expire.`)
  if (p.monthly) {
    const last = new Date(p.monthly.last).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    out.push(p.monthly.months === 1
      ? `The month of ${fromPlan} you already paid for still arrives: +${n(p.monthly.credits)} credits on ${last}.`
      : `The ${p.monthly.months} months of ${fromPlan} you already paid for still arrive: +${n(p.monthly.credits)} credits each month, until ${last}.`)
  }
  if (out.length) out.push('No credits you paid for are lost.')
  return out
}
