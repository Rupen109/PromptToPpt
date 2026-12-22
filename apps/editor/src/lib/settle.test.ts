import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '@prompttoppt/api-client'

vi.mock('./api', () => ({ api: { entitlements: vi.fn() } }))
import { api } from './api'
import { settle } from './checkout'

const ent = (plan: string) => ({ plan: { id: plan }, credits: { balance: 1, bought: 0 } }) as never

describe('settle: a payment is done when the new plan is on screen', () => {
  it('returns the verified entitlements at once when they already show the plan', async () => {
    expect(await settle(async () => ent('gold'), (e) => e.plan.id === 'gold')).toEqual(ent('gold'))
  })
  it('a provider that has not finished ("not complete yet") is waited for, not shown as an error', async () => {
    vi.useFakeTimers()
    const asks = vi.mocked(api.entitlements).mockResolvedValueOnce(ent('pro')).mockResolvedValueOnce(ent('gold'))
    const p = settle(async () => { throw new ApiError(400, 'PAYMENT_INVALID', 'This payment is not complete yet. If you were charged, your plan will activate automatically.') }, (e) => e.plan.id === 'gold')
    await vi.advanceTimersByTimeAsync(3200)
    expect((await p).plan.id).toBe('gold')
    expect(asks).toHaveBeenCalledTimes(2)
    vi.useRealTimers()
  })
  it('a payment the server refuses (a bad signature) is thrown at once', async () => {
    await expect(settle(async () => { throw new ApiError(400, 'PAYMENT_INVALID', 'Payment signature could not be verified.') }, () => true)).rejects.toThrow(/signature/)
  })
  it('a plan that never switches on says the person has paid and need not pay again', async () => {
    vi.useFakeTimers()
    vi.mocked(api.entitlements).mockResolvedValue(ent('pro'))
    const p = settle(async () => ent('pro'), (e) => e.plan.id === 'gold', 4000)
    const caught = p.catch((e: Error) => e)
    await vi.advanceTimersByTimeAsync(6000)
    expect(((await caught) as Error).message).toMatch(/you do not need to pay again/)
    vi.useRealTimers()
  })
})
