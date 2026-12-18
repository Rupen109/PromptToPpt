import { describe, expect, it } from 'vitest'
import { brandKitLimit, collaboratorLimit, type PlanView } from '@prompttoppt/validation'
import { currentPlanNote, formatMoney, freePlanLine, morphPlansPhrase, planActionLabel, planHighlights, planStanding, priceFor, standingBuys, upgradeCarryLines } from './plans'

// the v5 plans (docs/PLANS_AND_FEATURES_V5.md), as the server sends them
const base = { watermark: false, exportFormats: ['pdf', 'pptx', 'jpg'], aiEdits: true, advancedEditor: false, premiumTemplates: true, advancedSharing: true, modelTiers: ['starter'], brandKit: false, knowledgeBase: false, support: 'whatsapp', speed: 'fast', projects: true, askDeck: true, webData: 'wikipedia', livePreview: true, modelChoice: false, fixedModels: ['a'] } as unknown as PlanView['features']
const starter: PlanView = { id: 'starter', name: 'Starter', monthlyCredits: 150, maxSlides: 10, maxPresentationsPerMonth: 5, maxImagesPerPresentation: 0, maxImagesPerMonth: 0, features: { ...base, watermark: true, exportFormats: [], aiEdits: false, premiumTemplates: false, advancedSharing: false, support: 'community', speed: 'standard', projects: false, askDeck: false, webData: 'none', livePreview: false }, prices: [{ interval: 'month', amountMinor: 0, currency: 'USD' }, { interval: 'year', amountMinor: 0, currency: 'USD' }] }
const pro: PlanView = { id: 'pro', name: 'Pro', monthlyCredits: 1150, maxSlides: 15, maxPresentationsPerMonth: 15, maxImagesPerPresentation: 10, maxImagesPerMonth: 60, features: base, prices: [{ interval: 'month', amountMinor: 1500, currency: 'USD' }, { interval: 'year', amountMinor: 14400, currency: 'USD' }] }
const gold: PlanView = { ...pro, id: 'gold', name: 'Gold', monthlyCredits: 2000, maxSlides: 25, maxPresentationsPerMonth: 50, maxImagesPerPresentation: 20, maxImagesPerMonth: 100, features: { ...base, exportFormats: ['pdf', 'pptx', 'png', 'jpg', 'html'], brandKit: true, speed: 'ultra', webData: 'web' }, prices: [{ interval: 'month', amountMinor: 3000, currency: 'USD' }, { interval: 'year', amountMinor: 28800, currency: 'USD' }] }
const premium: PlanView = { ...gold, id: 'premium', name: 'Premium', monthlyCredits: 3700, maxSlides: 100, features: { ...gold.features, modelTiers: ['starter', 'premium', 'frontier'], modelChoice: true } }

describe('pricing copy is derived from plan data', () => {
  it('Starter says exactly what Starter is: no export, no preview or share links, watermark, no AI edits or pictures', () => {
    const items = planHighlights(starter).items
    expect(items).toEqual(expect.arrayContaining(['150 credits / month', '5 presentations / month', 'Up to 10 slides per presentation', 'Watermark on presentations', 'No export — upgrade to export', 'Build and edit in the editor (no preview)', 'No share links']))
    expect(items.some((i) => /AI images/.test(i))).toBe(false) // 0 pictures: not advertised
    expect(items).not.toContain('AI edits')
  })
  it('Pro lists the agreed features, with the model picked for the person', () => {
    const items = planHighlights(pro).items
    expect(items).toEqual(expect.arrayContaining(['1,150 credits / month', '15 presentations / month', 'Up to 15 slides per presentation', 'Premium templates', 'No watermark', 'Export in PDF, PPTX, JPG', 'AI edits', 'Live preview, present mode and share links', 'AI models chosen for each job: fast for edits, our best for writing slides', 'Up to 10 AI images per presentation']))
    expect(items).not.toContain('Wikipedia & live web search data')
    expect(items.join(' ')).not.toMatch(/Google Slides|Clone/) // deferred features are never advertised
  })
  it('brand kits and editing together are promised exactly as the server allows them (one number each, shared with the API)', () => {
    // Pro has no brand kits (features.brandKit false; the server refuses them: services/api src/brand/kits.ts), so its copy must not offer one
    expect(planHighlights(pro).items.some((i) => /brand kit/i.test(i))).toBe(false)
    for (const p of [pro, gold, premium]) {
      const items = planHighlights(p).items
      const kits = brandKitLimit(p.id, p.features)
      expect(items.some((i) => /brand kit/i.test(i))).toBe(kits > 0)
      if (kits > 1) expect(items).toContain(`Up to ${kits} brand kits (logo, colours, fonts)`)
      expect(items).toContain(`Edit together: invite up to ${collaboratorLimit(p.id, p.features)} people per presentation`)
    }
    expect(planHighlights({ ...gold, features: { ...gold.features, brandKit: false } }).items.some((i) => /brand kit/i.test(i))).toBe(false) // the flag decides, not the plan's name
    expect(planHighlights(starter).items).toContain('No share links')
  })
  it('Gold shows only what is new over Pro', () => {
    const h = planHighlights(gold, pro)
    expect(h.lead).toBe('All Pro features, plus:')
    expect(h.items).not.toContain('Shared knowledge base') // not built: not advertised
    expect(h.items).toEqual(expect.arrayContaining(['Up to 5 brand kits (logo, colours, fonts)', 'Top of the queue: your decks are built first, however busy we are', 'Wikipedia & live web search data', '50 presentations / month']))
    expect(h.items).not.toContain('AI edits')
  })
  it('Premium is the only plan that may say "most capable" (it is the only one with the frontier models)', () => {
    const h = planHighlights(premium, gold)
    expect(h.lead).toBe('All Gold features, plus:')
    expect(h.items).toEqual(expect.arrayContaining(['3,700 credits / month', 'Up to 100 slides per presentation', 'Best AI models: fast and most capable for each deck']))
  })
  it('formats money per locale', () => {
    expect(formatMoney(14400, 'USD')).toBe('$144')
    expect(formatMoney(30000, 'INR')).toBe('₹300')
    expect(formatMoney(624000, 'INR')).toBe('₹6,240')
  })
  it('monthly vs annual: annual shows the per-month equivalent and the saving computed from the two prices', () => {
    // rupees are subscriptions ("billed"); dollars are paid once (tested below)
    const inr = (p: PlanView): PlanView => ({ ...p, prices: p.prices.map((x) => ({ ...x, currency: 'INR' as const })) })
    expect(priceFor(inr(pro), 'month')).toEqual({ text: '₹15', billed: 'Billed monthly', saving: null })
    expect(priceFor(inr(pro), 'year')).toEqual({ text: '₹12', billed: 'Billed annually (₹144/yr)', saving: 'Save 20%' })
    expect(priceFor(inr(gold), 'year')).toEqual({ text: '₹24', billed: 'Billed annually (₹288/yr)', saving: 'Save 20%' })
    expect(priceFor(pro, 'year')!.saving).toBe('Save 20%')
    expect(priceFor(starter, 'year')?.billed).toBe('Free forever')
  })
  it('falls back to whichever interval exists', () => {
    const onlyYear = { ...pro, prices: [{ interval: 'year' as const, amountMinor: 14400, currency: 'USD' as const }] }
    expect(priceFor(onlyYear, 'month')?.text).toBe('$12')
  })
})

describe('plan cards know the plan the person already has', () => {
  const sub = (planId: 'pro' | 'gold' | 'premium', interval: 'month' | 'year', provider = 'razorpay') => ({ planId, interval, provider })
  it('their own plan is "current" and never offered again; the other billing period is a switch', () => {
    expect(planStanding('gold', 'month', sub('gold', 'month'))).toBe('current')
    expect(planActionLabel(gold, 'current', 'month')).toBe('Your current plan')
    expect(planStanding('gold', 'year', sub('gold', 'month'))).toBe('other-interval')
    expect(planActionLabel(gold, 'other-interval', 'year')).toBe('Switch to annual billing')
  })
  it('a granted plan is current on both billing periods (it is not billed)', () => {
    expect(planStanding('pro', 'month', sub('pro', 'month', 'grant'))).toBe('current')
    expect(planStanding('pro', 'year', sub('pro', 'month', 'grant'))).toBe('current')
  })
  it('other plans say upgrade or switch; signed-out and free visitors see the usual offer', () => {
    expect(planActionLabel(premium, planStanding('premium', 'month', sub('pro', 'month')), 'month')).toBe('Upgrade to Premium')
    // plans only go up (owner 2026-12-18): a lower plan is never offered, it says the current plan already includes it
    expect(planStanding('pro', 'month', sub('gold', 'year'))).toBe('downgrade')
    expect(standingBuys('downgrade')).toBe(false)
    expect(planActionLabel(pro, 'downgrade', 'month')).toBe('Included in your plan')
    expect(planStanding('gold', 'month', sub('gold', 'year'))).toBe('downgrade') // yearly → monthly
    expect(planStanding('gold', 'month', { ...sub('gold', 'month'), cancelAtPeriodEnd: true })).toBe('ending')
    expect(standingBuys('ending')).toBe(false)
    expect(standingBuys('upgrade') && standingBuys('other-interval') && standingBuys('none') && standingBuys('extend')).toBe(true)
    expect(planStanding('gold', 'month', null)).toBe('none')
    expect(planActionLabel(gold, 'none', 'month')).toBe('Get Gold')
  })
  it('the note says when it renews, ends, or when a grant runs out', () => {
    const end = '2026-12-12T10:00:00.000Z'
    expect(currentPlanNote({ interval: 'month', provider: 'razorpay', currentPeriodEnd: end, cancelAtPeriodEnd: false })).toBe('Renews 12 Dec 2026')
    expect(currentPlanNote({ interval: 'year', provider: 'razorpay', currentPeriodEnd: end, cancelAtPeriodEnd: true })).toBe('Ends 12 Dec 2026 (not renewing)')
    expect(currentPlanNote({ interval: 'month', provider: 'grant', currentPeriodEnd: end, cancelAtPeriodEnd: true })).toBe('Granted until 12 Dec 2026')
  })
  it('the free-plan line lists only what the free plan has, from its data', () => {
    expect(freePlanLine([starter, pro, gold])).toBe('Free to start: 150 credits a month · 5 decks of up to 10 slides · 100+ languages')
    const withEdit = { ...starter, features: { ...starter.features, aiEdits: true, advancedEditor: true } }
    expect(freePlanLine([withEdit, pro])).toBe('Free to start: 150 credits a month · 5 decks of up to 10 slides · the full editor · Edit with AI · 100+ languages')
    expect(freePlanLine([{ ...withEdit, maxPresentationsPerMonth: null as unknown as number }])).toContain('decks of up to 10 slides')
  })
  it('no free plan (or an empty list) gives no line', () => {
    expect(freePlanLine([pro, gold])).toBeNull()
    expect(freePlanLine([])).toBeNull()
  })
})

describe('plans paid once (US dollars through PayPal: no subscription)', () => {
  const usd = (p: PlanView): PlanView => ({ ...p, prices: [{ interval: 'month', amountMinor: 1000, currency: 'USD' }, { interval: 'year', amountMinor: 9600, currency: 'USD' }] as PlanView['prices'] })
  it('a dollar price says it is paid once, never "billed"', () => {
    expect(priceFor(usd(pro), 'month')!.billed).toBe('Paid once for 1 month, no auto-renewal')
    expect(priceFor(usd(pro), 'year')!.billed).toBe('Paid once: $96 for 1 year, no auto-renewal')
    expect(priceFor({ ...pro, prices: pro.prices.map((x) => ({ ...x, currency: 'INR' as const })) }, 'month')!.billed).toBe('Billed monthly') // rupees stay a subscription
  })
  it('the plan the person bought once can be extended, a month or a year at a time', () => {
    const sub = { planId: 'pro' as const, interval: 'month' as const, provider: 'razorpay_once' }
    expect(planStanding('pro', 'month', sub)).toBe('extend')
    expect(planStanding('pro', 'year', sub)).toBe('extend')
    expect(planStanding('gold', 'month', sub)).toBe('upgrade')
    expect(planActionLabel({ name: 'Pro' }, 'extend', 'year')).toBe('Add a year of Pro')
    expect(currentPlanNote({ interval: 'month', provider: 'razorpay_once', currentPeriodEnd: '2027-01-10T00:00:00Z', cancelAtPeriodEnd: true })).toBe('Paid until 10 Jan 2027 (does not renew by itself)')
  })
})

describe('the Morph plans phrase (the quotable answer on /morph-animation-templates)', () => {
  it('names the plans that include Morph and their monthly decks, from the plan data', () => {
    const m = (p: PlanView, n: number): PlanView => ({ ...p, features: { ...p.features, morph: n > 0, morphDecksPerMonth: n } })
    expect(morphPlansPhrase([m(starter, 0), m(pro, 0), m(gold, 10), m({ ...gold, id: 'premium', name: 'Premium' }, 30)])).toBe('the Gold plan (10 AI-built Morph decks a month) and the Premium plan (30 a month)')
    expect(morphPlansPhrase([m(gold, 10)])).toBe('the Gold plan (10 AI-built Morph decks a month)')
    expect(morphPlansPhrase([m(starter, 0), m(pro, 0)])).toBeNull()
  })
})

describe('the promise shown before an upgrade (owner 2026-12-18)', () => {
  it('names the credits that move and the months still to come; says nothing when nothing moves', () => {
    expect(upgradeCarryLines({ moveCredits: 575, monthly: null }, 'Pro', 'Gold')).toEqual(['Your 575 unused Pro credits move to Gold and never expire.', 'No credits you paid for are lost.'])
    const l = upgradeCarryLines({ moveCredits: 1500, monthly: { credits: 2000, months: 10, last: '2027-12-01T00:00:00.000Z' } }, 'Gold', 'Premium')
    expect(l[1]).toBe('The 10 months of Gold you already paid for still arrive: +2,000 credits each month, until 1 Dec 2027.')
    expect(upgradeCarryLines({ moveCredits: 0, monthly: null }, 'Pro', 'Gold')).toEqual([])
  })
})
