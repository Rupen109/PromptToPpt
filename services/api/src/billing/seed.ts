import { db } from '../db/index.ts'
import { creditCost, plan, planPrice } from '../db/schema.ts'
import type { PlanFeatures } from '@prompttoppt/validation'
import { seedCatalog } from '../ai/catalog-seed.ts'

const base: PlanFeatures = {
  watermark: true, exportFormats: [], aiEdits: false, advancedEditor: true, premiumTemplates: false, advancedSharing: false,
  modelTiers: ['starter'], brandKit: false, knowledgeBase: false, support: 'community', speed: 'standard', projects: false, askDeck: false, webData: 'none',
  livePreview: false, modelChoice: false, fixedModels: [], morph: false, morphDecksPerMonth: 0, templateFromFile: false, referenceDesign: false, customersPerList: 0,
}
/**
 * AI-built Morph decks a month. Measured on 11 real Morph jobs: one planning call (about 1,000 tokens in, 1,300 out) plus a tiny design pick = $0.0058 a deck on the default Gemini model
 * ($0.0077 at worst), less than half of a normal deck; $0.037 on Opus 4.8 (Premium's dearest model); both double from 2027-01-01. The limit is a product limit, not a cost limit: at 10
 * (Gold) and 30 (Premium) the worst case is under 4 % and about 10 % of net revenue. Details and the table: docs/PLANS_AND_FEATURES_V5.md section 11.
 */
const MORPH_DECKS = { gold: 10, premium: 30 } as const
/** customers in one deck's list ("One deck, many customers"). No AI is used, so the limit is about the server's time, not cost: each customer's file is built when it is downloaded. */
const CUSTOMERS = { gold: 50, premium: 200 } as const
const ALL_EXPORTS = ['pptx', 'pdf', 'png', 'jpg', 'html'] as const
/** the Gemini models the plans write decks with, as names without the provider (the first one the deployment serves is used) */
const STARTER_MODELS = ['gemini-3.6-flash', 'gemini-3.1-flash-lite'] // 2.5 Flash is closed to new Google accounts
const PAID_MODELS = ['gemini-3.6-flash', 'gemini-3.8-flash']

/**
 * Plan catalogue v5 (2026-11-03): the owner's spec, docs/PLANS_AND_FEATURES_V5.md. Inserted only if missing: owner edits survive restarts, and an existing database gets
 * these values from migration 0037 (seeds never overwrite).
 *  · Starter is free and not shown on the pricing page: it can build a deck and watch it being written, and build or edit one in the editor, but cannot present or share it
 *    ("live preview"), and cannot export (asking shows the upgrade prompt); the watermark stays. It has Edit with AI on its 150 credits (owner 2026-12-03,
 *    migration 0065): free users try it, then buy a plan for more.
 *  · Pro, Gold and Premium are paid. Pro and Gold write with fixed Gemini models and are never asked which model; Premium writes with Gemini 3.6 Flash unless the person
 *    picks another Gemini model (Gemini 3.1 Pro: the "Pro AI models"). Customers get Gemini models only (owner 2026-11-24; migration 0048).
 *  · Google Slides export and Clone Slide (image → editable slide, counted per month) are decided but deferred: not in the data until they exist.
 *  · Premium (owner 2026-12-18, migration 0074): 100 slides a deck (the system's ceiling), 150 decks and 300 AI pictures a month, 40 a deck.
 */
export const PLAN_SEED = [
  { id: 'starter', name: 'Starter', sortOrder: 0, monthlyCredits: 150, maxSlides: 10, maxPresentationsPerMonth: 5, maxImagesPerPresentation: 0, maxImagesPerMonth: 0, features: { ...base, aiEdits: true, fixedModels: STARTER_MODELS } },
  {
    id: 'pro', name: 'Pro', sortOrder: 1, monthlyCredits: 1150, maxSlides: 15, maxPresentationsPerMonth: 15, maxImagesPerPresentation: 10, maxImagesPerMonth: 60,
    features: { ...base, watermark: false, exportFormats: ['pdf', 'pptx', 'jpg'], aiEdits: true, premiumTemplates: true, advancedSharing: true, support: 'whatsapp', speed: 'fast', projects: true, askDeck: true, webData: 'wikipedia', livePreview: true, fixedModels: PAID_MODELS, templateFromFile: true },
  },
  {
    id: 'gold', name: 'Gold', sortOrder: 2, monthlyCredits: 2000, maxSlides: 25, maxPresentationsPerMonth: 50, maxImagesPerPresentation: 20, maxImagesPerMonth: 100,
    features: { ...base, watermark: false, exportFormats: [...ALL_EXPORTS], aiEdits: true, premiumTemplates: true, advancedSharing: true, brandKit: true, knowledgeBase: true, support: 'whatsapp', speed: 'ultra', projects: true, askDeck: true, webData: 'web', livePreview: true, fixedModels: PAID_MODELS, morph: true, morphDecksPerMonth: MORPH_DECKS.gold, templateFromFile: true, referenceDesign: true, customersPerList: CUSTOMERS.gold },
  },
  {
    id: 'premium', name: 'Premium', sortOrder: 3, monthlyCredits: 3700, maxSlides: 100, maxPresentationsPerMonth: 150, maxImagesPerPresentation: 40, maxImagesPerMonth: 300,
    features: { ...base, watermark: false, exportFormats: [...ALL_EXPORTS], aiEdits: true, premiumTemplates: true, advancedSharing: true, modelTiers: ['starter', 'premium', 'frontier'], brandKit: true, knowledgeBase: true, support: 'whatsapp', speed: 'ultra', projects: true, askDeck: true, webData: 'web', livePreview: true, modelChoice: true, fixedModels: PAID_MODELS, morph: true, morphDecksPerMonth: MORPH_DECKS.premium, templateFromFile: true, referenceDesign: true, customersPerList: CUSTOMERS.premium },
  },
] as const

/**
 * Minor units. Monthly India as stated by the owner (₹300 / ₹700 / ₹1,300, migration 0052); annual = monthly × 12 × 0.80 (two months free).
 * The US-dollar prices ($10 / $19 / $35) and all annual prices are PROVISIONAL (not yet decided by the owner). Create the matching Razorpay plans before going live.
 */
export const PRICE_SEED = [
  { planId: 'starter', currency: 'USD', interval: 'month', amountMinor: 0 },
  { planId: 'starter', currency: 'USD', interval: 'year', amountMinor: 0 },
  { planId: 'starter', currency: 'INR', interval: 'month', amountMinor: 0 },
  { planId: 'starter', currency: 'INR', interval: 'year', amountMinor: 0 },
  { planId: 'pro', currency: 'USD', interval: 'month', amountMinor: 1000 },
  { planId: 'pro', currency: 'USD', interval: 'year', amountMinor: 9600 },
  { planId: 'pro', currency: 'INR', interval: 'month', amountMinor: 30000 },
  { planId: 'pro', currency: 'INR', interval: 'year', amountMinor: 288000 },
  { planId: 'gold', currency: 'USD', interval: 'month', amountMinor: 1900 },
  { planId: 'gold', currency: 'USD', interval: 'year', amountMinor: 18240 },
  { planId: 'gold', currency: 'INR', interval: 'month', amountMinor: 70000 },
  { planId: 'gold', currency: 'INR', interval: 'year', amountMinor: 672000 },
  { planId: 'premium', currency: 'USD', interval: 'month', amountMinor: 3500 },
  { planId: 'premium', currency: 'USD', interval: 'year', amountMinor: 33600 },
  { planId: 'premium', currency: 'INR', interval: 'month', amountMinor: 130000 },
  { planId: 'premium', currency: 'INR', interval: 'year', amountMinor: 1248000 },
] as const

/**
 * Credits per action × model tier. Priced by docs/MARGIN_POLICY.md (2026-11-26): credits = ceil(measured cost ÷ $0.00115), so a plan spent in full keeps its margin.
 * Credits per action × model tier. The tier is the model's CREDIT CLASS (docs/PLANS_AND_FEATURES_V5.md, section 5): starter = the Gemini Flash models (3 a slide), premium = Gemini 3.1 Pro
 * (12 a slide), frontier = no text model now (Sonnet/Opus switched off 2026-11-24; 12 a slide kept for the Studio picture model's class).
 */
export const CREDIT_COST_SEED = [
  { action: 'generate_slide', tier: 'starter', credits: 3 },
  { action: 'generate_slide', tier: 'premium', credits: 12 }, // Gemini 3.1 Pro: measured $0.0115-0.0205 a slide (its thinking tokens); was 5 (migration 0052)
  { action: 'generate_slide', tier: 'frontier', credits: 12 },
  { action: 'ai_edit', tier: 'starter', credits: 4 },
  { action: 'ai_edit', tier: 'premium', credits: 12 },
  { action: 'ai_edit', tier: 'frontier', credits: 10 },
  // each slide the assistant writes after the first (the first is inside ai_edit): the same work as a deck slide, so the same price (docs/MARGIN_POLICY.md)
  { action: 'ai_write_slide', tier: 'starter', credits: 3 },
  { action: 'ai_write_slide', tier: 'premium', credits: 12 },
  { action: 'ai_write_slide', tier: 'frontier', credits: 12 },
  { action: 'ask_deck', tier: 'starter', credits: 1 },
  { action: 'ask_deck', tier: 'premium', credits: 2 },
  { action: 'ask_deck', tier: 'frontier', credits: 5 },
  { action: 'read_image', tier: 'starter', credits: 4 },
  { action: 'read_image', tier: 'premium', credits: 4 },
  { action: 'read_image', tier: 'frontier', credits: 4 },
  { action: 'read_media', tier: 'starter', credits: 6 },
  { action: 'read_media', tier: 'premium', credits: 6 },
  { action: 'read_media', tier: 'frontier', credits: 6 },
  { action: 'read_video', tier: 'starter', credits: 3 },
  { action: 'read_video', tier: 'premium', credits: 3 },
  { action: 'read_video', tier: 'frontier', credits: 3 },
  // a YouTube link watched by Gemini (free-tools/youtube.ts), per STARTED 10 minutes of video: measured 2026-12-17 on Gemini 3.1 Flash-Lite at low media resolution,
  // $0.0137-0.0185 per 10 minutes + the answer (YT_BLOCK_COST_USD there). Seeds are insert-if-missing and run at every start, so existing databases get the row.
  { action: 'youtube_link', tier: 'starter', credits: 17 },
  { action: 'youtube_link', tier: 'premium', credits: 17 },
  { action: 'youtube_link', tier: 'frontier', credits: 17 },
  // the text AI free tools for a signed-in person (free-tools/charge.ts), on the fast route (Gemini 3.1 Flash-Lite, $0.25 in / $1.50 out per million tokens):
  //  - speaker notes, per STARTED 10 slides: at most ~1,500 tokens in and ~2,600 out at "detailed" length ($0.0043), with room for one re-ask → 5
  //  - 20 topic ideas: ~900 in, ~1,100 out ($0.0019) → 2
  //  - PPT summary: at most ~8,200 in (30,000 characters of slides) and ~2,300 out ($0.0055) → 5
  // (the real runs are recorded in the usage ledger: re-check them with the other prices on 2027-01-01)
  { action: 'speaker_notes', tier: 'starter', credits: 5 },
  { action: 'speaker_notes', tier: 'premium', credits: 5 },
  { action: 'speaker_notes', tier: 'frontier', credits: 5 },
  { action: 'topic_ideas', tier: 'starter', credits: 2 },
  { action: 'topic_ideas', tier: 'premium', credits: 2 },
  { action: 'topic_ideas', tier: 'frontier', credits: 2 },
  { action: 'ppt_summary', tier: 'starter', credits: 5 },
  { action: 'ppt_summary', tier: 'premium', credits: 5 },
  { action: 'ppt_summary', tier: 'frontier', credits: 5 },
  { action: 'web_research', tier: 'starter', credits: 60 },
  { action: 'web_research', tier: 'premium', credits: 60 },
  { action: 'web_research', tier: 'frontier', credits: 60 },
  { action: 'image', tier: 'starter', credits: 30 },
  { action: 'image', tier: 'premium', credits: 60 },
  { action: 'image', tier: 'frontier', credits: 200 },
] as const

export async function seedBilling(): Promise<void> {
  await db.insert(plan).values(PLAN_SEED.map((p) => ({ ...p, features: p.features as PlanFeatures }))).onConflictDoNothing()
  await db.insert(planPrice).values(PRICE_SEED.map((p) => ({ id: `${p.planId}-${p.currency}-${p.interval}`, ...p }))).onConflictDoNothing()
  await db.insert(creditCost).values(CREDIT_COST_SEED.map((c) => ({ id: `${c.action}-${c.tier}`, ...c }))).onConflictDoNothing()
  await seedCatalog()
}
