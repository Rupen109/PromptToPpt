import { describe, expect, it } from 'vitest'
import { customLengthMax, lengthCap, parseCustomLength, presetLengths } from './deck-length'

// the plans' slides per deck (services/api billing/seed.ts): Starter 10, Pro 15, Gold 25, Premium 100
describe('create page lengths', () => {
  it('only a plan with decks longer than the ready-made lengths gets a custom length, up to its own limit', () => {
    for (const max of [10, 15, 25]) expect(customLengthMax(max, false)).toBeNull()
    expect(customLengthMax(100, false)).toBe(100)
    expect(customLengthMax(100, true)).toBe(60) // a Morph deck is planned in one call
    expect(customLengthMax(60, false)).toBe(60)
  })
  it('the ready-made lengths are what they were on every plan', () => {
    expect(presetLengths({ suggested: 10, cap: lengthCap(15, false) })).toEqual([['Short', 6], ['Standard', 10], ['Detailed', 15]])
    expect(presetLengths({ suggested: 10, cap: lengthCap(10, false) })).toEqual([['Short', 6], ['Standard', 10], ['Detailed', 10]])
    expect(presetLengths({ suggested: 8, cap: lengthCap(25, true) })).toEqual([['Short', 6], ['Standard', 8], ['Detailed', 13]])
    expect(presetLengths({ asked: 40, suggested: 10, cap: lengthCap(25, false) })).toEqual([['As you asked', 25]])
  })
  it('a number asked for in the request is offered up to the plan, and a Morph deck up to 60', () => {
    expect(presetLengths({ asked: 80, suggested: 10, cap: lengthCap(100, false) })).toEqual([['As you asked', 80]])
    expect(presetLengths({ asked: 120, suggested: 10, cap: lengthCap(100, false) })).toEqual([['As you asked', 100]])
    expect(presetLengths({ asked: 80, suggested: 10, cap: lengthCap(100, true) })).toEqual([['As you asked', 60]])
  })
  it('a custom length is a whole number from 3 to the limit', () => {
    expect(parseCustomLength('100', 100)).toBe(100)
    expect(parseCustomLength(' 42 ', 100)).toBe(42)
    for (const bad of ['', '2', '101', '12.5', '-5', 'abc', '1e2']) expect(parseCustomLength(bad, 100), bad).toBeNull()
  })
})
