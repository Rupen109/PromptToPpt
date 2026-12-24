import { z } from 'zod'

/**
 * Plans & entitlements — shared by the API (enforcement), the pricing page and the editor (display only).
 * The client never decides anything from these: every gated action is re-checked on the server.
 */

export const ACCESS_TIERS = ['starter', 'premium', 'frontier'] as const
export const accessTierSchema = z.enum(ACCESS_TIERS)
export type AccessTier = z.infer<typeof accessTierSchema>

export const EXPORT_FORMATS = ['pptx', 'pdf', 'png', 'jpg', 'html'] as const
export const exportFormatSchema = z.enum(EXPORT_FORMATS)
export type ExportFormat = z.infer<typeof exportFormatSchema>

export const planFeaturesSchema = z.object({
  watermark: z.boolean(),
  exportFormats: z.array(exportFormatSchema),
  aiEdits: z.boolean(),
  advancedEditor: z.boolean(),
  premiumTemplates: z.boolean(),
  /** password-protected / expiring / editable share links */
  advancedSharing: z.boolean(),
  modelTiers: z.array(accessTierSchema).min(1),
  brandKit: z.boolean(),
  knowledgeBase: z.boolean(),
  support: z.enum(['community', 'email', 'whatsapp']),
  /** queue priority + slide-batch parallelism */
  speed: z.enum(['standard', 'fast', 'ultra']),
  /** organise presentations into projects (folders) */
  projects: z.boolean(),
  /** "Chat with your presentation": ask questions about a deck and get answers that point to slides */
  askDeck: z.boolean().default(false),
  /** facts to build decks from: none, Wikipedia (free), or Wikipedia + live web search (costs credits) */
  webData: z.enum(['none', 'wikipedia', 'web']).default('none'),
  /** present full screen and share links ("live preview"); off on Starter, which can build and edit but not show or share */
  livePreview: z.boolean().default(true),
  /** the person picks the AI model (Premium). Off = the plan uses its own models below and is never asked */
  modelChoice: z.boolean().default(false),
  /** the models this plan writes decks with, best first, as model names without the provider ("gemini-3.6-flash"); the first one the deployment serves is used */
  fixedModels: z.array(z.string().max(80)).default([]),
  /** Morph animation (Gold and Premium): Morph slide transitions, Morph templates and the editor's Morph tools. Normal animation (object effects, the basic slide transitions) is on every plan and is not a feature flag. */
  morph: z.boolean().default(false),
  /** how many Morph decks the AI may build for the person in a billing period (0 = none). Counted from the jobs on the server, never from what the browser says. */
  morphDecksPerMonth: z.number().int().min(0).default(0),
  /** "Use a file's design": upload a PowerPoint and build new decks in its exact look (theme, fonts, layouts). One value per plan; enforced on the server on upload and on starting a deck from it. */
  templateFromFile: z.boolean().default(false),
  /** "Copy a design from a picture" in Edit with AI (Gold and Premium, owner 2026-12-03): one vision read of an attached slide picture, its layout put on the person's slides with their own words (docs/EDIT_WITH_AI_DESIGN_COPY_AND_SLIDE_MODE.md, part B). */
  referenceDesign: z.boolean().default(false),
  /** "One deck, many customers": how many customers a deck's list may hold (0 = the plan does not have it). Enforced on the server (services/api src/customers). */
  customersPerList: z.number().int().min(0).default(0),
})
export type PlanFeatures = z.infer<typeof planFeaturesSchema>

export const PLAN_IDS = ['starter', 'pro', 'gold', 'premium'] as const
export const planIdSchema = z.enum(PLAN_IDS)
export type PlanId = z.infer<typeof planIdSchema>

/** The plans a person can pay for (Starter is the free plan every account starts on). */
export const PAID_PLAN_IDS = ['pro', 'gold', 'premium'] as const
export const paidPlanIdSchema = z.enum(PAID_PLAN_IDS)
export type PaidPlanId = z.infer<typeof paidPlanIdSchema>

/**
 * Two per-plan numbers that are not columns of the plan table: how many brand kits a plan keeps, and how many people may be invited to edit a deck.
 * ONE place for each, because the server enforces them (services/api src/brand/kits.ts, src/collab/access.ts) and the pricing copy prints them
 * (planHighlights): if they lived twice they could disagree. The plan's flag decides whether the feature exists at all (`brandKit`, `advancedSharing`).
 */
// owner 2026-12-18: Premium keeps 15 brand kits; editors per deck are Pro 2, Gold 3, Premium 5 (decks shared before keep their people, only new invites are checked)
const BRAND_KITS: Record<string, number> = { gold: 5, premium: 15 }
const COLLABORATORS: Record<string, number> = { pro: 2, gold: 3, premium: 5 }
export const brandKitLimit = (planId: string, features: Pick<PlanFeatures, 'brandKit'>): number => (features.brandKit === true ? (BRAND_KITS[planId] ?? 5) : 0)
export const collaboratorLimit = (planId: string, features: Pick<PlanFeatures, 'advancedSharing'>): number => (features.advancedSharing === true ? (COLLABORATORS[planId] ?? 0) : 0)

export const CURRENCIES = ['INR', 'USD'] as const
export const currencySchema = z.enum(CURRENCIES)
export type Currency = z.infer<typeof currencySchema>

/**
 * Currencies sold as a month or a year PAID ONCE instead of a subscription that renews by itself (services/api billing/once.ts). US dollars: international payments go
 * through PayPal on Razorpay (the owner is not a registered business), and Razorpay subscriptions cannot charge PayPal again. One rule for the server, the editor and
 * the website (owner decision 2026-12-10).
 */
export const ONE_TIME_CURRENCIES: readonly Currency[] = ['USD']
export const soldOnce = (currency: Currency | string) => (ONE_TIME_CURRENCIES as readonly string[]).includes(currency)
/** how a plan held this way is written in `subscription.provider` */
export const ONCE_PROVIDER = 'razorpay_once'

export const planViewSchema = z.object({
  id: planIdSchema,
  name: z.string(),
  monthlyCredits: z.number().int(),
  maxSlides: z.number().int(),
  maxPresentationsPerMonth: z.number().int().nullable(),
  /** AI image limits (cost control): per deck and per billing period */
  maxImagesPerPresentation: z.number().int(),
  maxImagesPerMonth: z.number().int(),
  features: planFeaturesSchema,
  /** amounts in minor units (cents / paise) for the requested currency */
  prices: z.array(z.object({ interval: z.enum(['month', 'year']), amountMinor: z.number().int(), currency: currencySchema })),
})
export type PlanView = z.infer<typeof planViewSchema>

export interface Entitlements {
  plan: { id: PlanId; name: string }
  features: PlanFeatures
  limits: { maxSlides: number; maxPresentationsPerMonth: number | null; maxImagesPerPresentation: number; maxImagesPerMonth: number }
  /** `balance` is everything spendable; `bought` is the part of it that was paid for as a top-up and does NOT expire at the reset */
  credits: { balance: number; bought: number; monthlyAllowance: number; resetsAt: string }
  usage: { presentationsThisPeriod: number; imagesThisPeriod: number; morphDecksThisPeriod: number }
}

/** Stable machine-readable reasons for 402/403 so the UI can show the right upgrade prompt. */
export const GATE_CODES = ['UPGRADE_REQUIRED', 'INSUFFICIENT_CREDITS', 'LIMIT_REACHED'] as const
export type GateCode = (typeof GATE_CODES)[number]

/** What the Billing page shows about the user's paid subscription (null = Starter). */
export interface SubscriptionSummary {
  planId: PaidPlanId
  status: string
  interval: 'month' | 'year'
  currency: Currency
  currentPeriodEnd: string
  /** renewals are off; access continues until currentPeriodEnd */
  cancelAtPeriodEnd: boolean
  provider: string
}

/** Plans from lowest to highest. A plan change goes UP only (owner 2026-12-18: there is no downgrade; a smaller plan is bought after the current one ends). */
export const PLAN_RANK: Record<string, number> = { starter: 0, pro: 1, gold: 2, premium: 3 }

/**
 * What buying `target` means for someone whose running paid plan is `current` (null = none). ONE rule for the server (which refuses what is not allowed),
 * the website's pricing cards and the editor's plan window (which only offer what is allowed):
 *  · `new`: no running paid plan.
 *  · `extend`: the same plan held as a plan paid once (US dollars): more time is added after its end.
 *  · `upgrade`: a higher plan, or the same plan billed yearly instead of monthly. Allowed: the plan's unused credits move with the person (billing/plan-change.ts).
 *  · `current`: the plan they have (a granted plan counts whatever the billing period: it is not billed). Never sold twice.
 *  · `ending`: the plan they have, renewal cancelled, still running: buying it again now would charge for time already paid, so it is offered after the end.
 *  · `downgrade`: a lower plan, or yearly → monthly of the same plan. Never offered and refused by the server.
 */
export type PlanChange = 'new' | 'extend' | 'upgrade' | 'current' | 'ending' | 'downgrade'
export function planChange(current: Pick<SubscriptionSummary, 'planId' | 'interval' | 'provider' | 'cancelAtPeriodEnd'> | null | undefined, target: { planId: string; interval: 'month' | 'year' }): PlanChange {
  if (!current) return 'new'
  const from = PLAN_RANK[current.planId] ?? 0, to = PLAN_RANK[target.planId] ?? 0
  if (to > from) return 'upgrade'
  if (to < from) return 'downgrade'
  if (current.provider === ONCE_PROVIDER) return 'extend'
  if (current.provider === 'grant') return 'current'
  if (current.interval === target.interval) return current.cancelAtPeriodEnd ? 'ending' : 'current'
  return target.interval === 'year' ? 'upgrade' : 'downgrade'
}

/**
 * What a credit top-up would be for this person: their own plan's credits, at their own plan's monthly price, bought now.
 * `bought` is how many of `balance` were bought earlier (those never expire at the monthly reset).
 */
export interface TopUpOffer {
  available: boolean
  /** why not, when `available` is false */
  reason?: string
  planId: PlanId
  planName: string
  credits: number
  amountMinor: number
  currency: Currency
  balance: number
  bought: number
}

/** Web links in a chat message (max `limit`), de-duplicated, trailing punctuation trimmed. Shared so the UI can show the extra cost the server will charge. */
export function findUrls(text: string, limit = 2): string[] {
  const found = text.match(/https?:\/\/[^\s<>"')\]]+/gi) ?? []
  return [...new Set(found.map((u) => u.replace(/[.,;:!?]+$/, '')))].slice(0, limit)
}
