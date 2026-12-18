import { and, eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { getTheme } from '@prompttoppt/theme'
import { MAX_DECK_SLIDES, presentationSchema, type AccessTier } from '@prompttoppt/validation'
import { db } from '../db/index.ts'
import { aiUsageEvent, creditBalance, creditLedger, generationJob, plan } from '../db/schema.ts'
import { estimateGeneration } from '../billing/credits.ts'
import { api, json, makeDeck, rid, setPlan, signUp } from '../test-utils.ts'
import { processOne } from './worker.ts'

/**
 * Premium's 100 slides per deck, end to end on the mock model (no real AI): the plan row is set to 100 here (the owner's seed change sets it for real) and put back after,
 * so the other test files see the plan exactly as seeded.
 */
let premiumMax = 0
beforeAll(async () => {
  const [p] = await db.select({ maxSlides: plan.maxSlides }).from(plan).where(eq(plan.id, 'premium'))
  premiumMax = p!.maxSlides
  await db.update(plan).set({ maxSlides: 100 }).where(eq(plan.id, 'premium'))
})
afterAll(async () => { await db.update(plan).set({ maxSlides: premiumMax }).where(eq(plan.id, 'premium')) })

const balanceOf = async (userId: string) => { const [b] = await db.select().from(creditBalance).where(eq(creditBalance.userId, userId)); return (b?.balance ?? 0) + (b?.extra ?? 0) }
async function drain(jobId: string) {
  for (let i = 0; i < 20; i++) {
    const [job] = await db.select().from(generationJob).where(eq(generationJob.id, jobId))
    if (['completed', 'failed', 'cancelled'].includes(job!.status)) return job!
    await processOne()
  }
  throw new Error('job did not finish')
}

describe('a 100-slide deck on Premium', () => {
  it('the analysis proposes the 100 slides the request asks for, within the plan', async () => {
    const u = await signUp('long')
    await setPlan(u.id, 'premium')
    const body = await json(await api(u.cookie, 'POST', '/generation/analyze', { prompt: 'Create a 100 slides training course on workplace safety for new warehouse staff, covering every procedure' }))
    expect(body.data).toMatchObject({ maxSlides: 100, suggestedSlideCount: 100 })
    expect(body.data.analysis.slideCount).toBe(100)
  })

  it('builds all 100 slides: the outline in parts, the slides in batches, a valid deck; the credits reserved are 100 slides at the plan model\'s price', async () => {
    const u = await signUp('long')
    await setPlan(u.id, 'premium')
    await api(u.cookie, 'GET', '/me/entitlements') // the period's credits are granted on first use
    const before = await balanceOf(u.id)
    const res = await api(u.cookie, 'POST', '/generation/jobs', { prompt: 'A complete onboarding course for new support engineers: tools, processes, escalation and customer care', slideCount: 100, idempotencyKey: `long-${rid()}-${rid()}` })
    expect(res.status).toBe(201)
    const jobId = (await json(res)).data.id as string
    const [job] = await db.select().from(generationJob).where(eq(generationJob.id, jobId))
    const opts = job!.options as { slideCount: number; tier: AccessTier; creditsReserved: number }
    expect(opts.slideCount).toBe(100)
    expect(opts.creditsReserved).toBe(await estimateGeneration(opts.tier, 100))
    expect(await estimateGeneration('starter', 100)).toBe(300) // 3 credits a slide on the standard models
    expect(await balanceOf(u.id)).toBe(before - opts.creditsReserved)

    const done = await drain(jobId)
    expect(done.status).toBe('completed')
    const deck = await json(await api(u.cookie, 'GET', `/presentations/${done.presentationId}`))
    const doc = presentationSchema.parse(deck.data.document)
    expect(doc.slides).toHaveLength(100)
    expect(doc.slides[0]!.content?.layout).toBe('title')
    expect(doc.slides.slice(1).filter((s) => s.content?.layout === 'title')).toHaveLength(0) // the parts did not each open with a title slide
    expect(doc.slides.slice(0, -1).filter((s) => s.content?.layout === 'thank-you')).toHaveLength(0)

    const calls = await db.select({ type: aiUsageEvent.requestType }).from(aiUsageEvent).where(eq(aiUsageEvent.jobId, jobId))
    const count = (t: string) => calls.filter((c) => c.type === t).length
    expect(count('outline_generation')).toBe(5) // the parts plan + 4 parts of 25 slides: no single call writes the outline of 100 slides
    expect(count('slide_content')).toBeGreaterThanOrEqual(26) // 2 + 24 batches of 4 slides (plus any repair rewrites)
    // finished: the reservation stays (it is the charge), nothing was refunded
    const refunds = await db.select().from(creditLedger).where(and(eq(creditLedger.refId, jobId), eq(creditLedger.reason, 'refund')))
    expect(refunds).toHaveLength(0)
  }, 120_000)

  it('cancelling a 100-slide deck before its slides are written gives every reserved credit back', async () => {
    const u = await signUp('long')
    await setPlan(u.id, 'premium')
    await api(u.cookie, 'GET', '/me/entitlements')
    const before = await balanceOf(u.id)
    const created = await json(await api(u.cookie, 'POST', '/generation/jobs', { prompt: 'A complete onboarding course for new support engineers', slideCount: 100, idempotencyKey: `long-${rid()}-${rid()}` }))
    expect(await balanceOf(u.id)).toBeLessThan(before)
    const cancelled = await json(await api(u.cookie, 'POST', `/generation/jobs/${created.data.id}/cancel`))
    expect(cancelled.data.creditsRefunded).toBe(true)
    expect(await balanceOf(u.id)).toBe(before)
  })

  it('101 slides is past the system ceiling: refused before anything is reserved', async () => {
    const u = await signUp('long')
    await setPlan(u.id, 'premium')
    const res = await api(u.cookie, 'POST', '/generation/jobs', { prompt: 'A complete onboarding course for new support engineers', slideCount: MAX_DECK_SLIDES + 1, idempotencyKey: `long-${rid()}-${rid()}` })
    expect(res.status).toBe(400)
  })

  it('a Morph deck stays within 60 slides even on Premium (its scenes are planned in one call)', async () => {
    const u = await signUp('long')
    await setPlan(u.id, 'premium')
    const created = await json(await api(u.cookie, 'POST', '/generation/jobs', { prompt: 'Our product strategy for the next year, told as one story', slideCount: 100, morph: true, idempotencyKey: `long-${rid()}-${rid()}` }))
    const [job] = await db.select().from(generationJob).where(eq(generationJob.id, created.data.id))
    expect((job!.options as { slideCount: number }).slideCount).toBe(60)
    await api(u.cookie, 'POST', `/generation/jobs/${created.data.id}/cancel`)
  })

  it('a 100-slide deck saves; a 101st slide is refused by the document schema', async () => {
    const u = await signUp('long')
    await setPlan(u.id, 'premium')
    const { id, doc } = await makeDeck(u.id, 100)
    expect(doc.slides).toHaveLength(100)
    const ok = await api(u.cookie, 'PUT', `/presentations/${id}`, { baseRevision: 1, document: { ...doc, title: 'Saved at 100' } })
    expect(ok.status).toBe(200)
    const over = await api(u.cookie, 'PUT', `/presentations/${id}`, { baseRevision: 2, document: { ...doc, slides: [...doc.slides, { ...doc.slides[1]!, id: 'one-too-many' }] } })
    expect(over.status).toBe(400)
    expect((await json(over)).error.code).toBe('INVALID_DOCUMENT')
  })
})

describe('the other plans are unchanged', () => {
  it('Gold still stops at 25 slides; a Gold request for 40 is offered 25', async () => {
    const u = await signUp('long')
    await setPlan(u.id, 'gold')
    const res = await api(u.cookie, 'POST', '/generation/jobs', { prompt: 'A complete onboarding course for new support engineers', slideCount: 26, idempotencyKey: `long-${rid()}-${rid()}` })
    expect(res.status).toBe(403)
    expect((await json(res)).error.code).toBe('UPGRADE_REQUIRED')
    const body = await json(await api(u.cookie, 'POST', '/generation/analyze', { prompt: 'Create a 40 slides training course on workplace safety for new warehouse staff, covering every procedure' }))
    expect(body.data).toMatchObject({ maxSlides: 25, suggestedSlideCount: 25 })
  })

  it('a deck of 30 slides or fewer is outlined in ONE call, as before', async () => {
    const u = await signUp('long')
    await setPlan(u.id, 'gold')
    const res = await api(u.cookie, 'POST', '/generation/jobs', { prompt: 'A complete onboarding course for new support engineers: tools and processes', slideCount: 25, idempotencyKey: `long-${rid()}-${rid()}` })
    const jobId = (await json(res)).data.id as string
    expect((await drain(jobId)).status).toBe('completed')
    const calls = await db.select({ type: aiUsageEvent.requestType }).from(aiUsageEvent).where(eq(aiUsageEvent.jobId, jobId))
    expect(calls.filter((c) => c.type === 'outline_generation')).toHaveLength(1)
  }, 60_000)

  it('a Pro deck still saves under its 15-slide limit', async () => {
    const u = await signUp('long')
    await setPlan(u.id, 'pro')
    const { id, doc } = await makeDeck(u.id, 15)
    const theme = getTheme('cobalt')
    expect((await api(u.cookie, 'PUT', `/presentations/${id}`, { baseRevision: 1, document: { ...doc, theme } })).status).toBe(200)
    const grown = await api(u.cookie, 'PUT', `/presentations/${id}`, { baseRevision: 2, document: { ...doc, theme, slides: [...doc.slides, { ...doc.slides[1]!, id: 'sixteenth' }] } })
    expect(grown.status).toBe(403)
  })
})
