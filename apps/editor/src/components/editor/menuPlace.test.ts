import { describe, expect, it } from 'vitest'
import { MARGIN, placeMenu } from './menuPlace'

const onScreen = (p: { left: number; top: number; maxHeight: number }, w: number, view: { w: number; h: number }) =>
  p.left >= MARGIN && p.top >= MARGIN && p.left + w <= view.w - MARGIN && p.top + p.maxHeight <= view.h - MARGIN

describe('placeMenu: every menu is whole and on screen, on a phone too', () => {
  const phone = { w: 390, h: 844 }
  it('room above the dock: above it, whole', () => {
    const p = placeMenu({ left: 150, top: 700, width: 44, height: 44 }, { w: 290, h: 480 }, phone)
    expect(p.top + p.maxHeight).toBe(700 - 10)
    expect(p.maxHeight).toBe(480)
    expect(onScreen(p, 290, phone)).toBe(true)
  })
  it('the dock pushed up by an open sheet (the phone bug of 2026-12-24): below it when it fits there', () => {
    const p = placeMenu({ left: 200, top: 385, width: 44, height: 44 }, { w: 290, h: 420 }, phone)
    expect(p.top).toBe(385 + 44 + 10)
    expect(onScreen(p, 290, phone)).toBe(true)
  })
  it('too tall for either side: the larger side, scrolling inside, never off the top', () => {
    const p = placeMenu({ left: 200, top: 385, width: 44, height: 44 }, { w: 290, h: 700 }, phone)
    expect(p.top).toBeGreaterThanOrEqual(MARGIN)
    expect(p.maxHeight).toBeLessThan(700)
    expect(onScreen(p, 290, phone)).toBe(true)
  })
  it('kept off the side edges, and never wider than the screen', () => {
    const p = placeMenu({ left: 360, top: 700, width: 30, height: 44 }, { w: 290, h: 200 }, phone)
    expect(p.left + 290).toBeLessThanOrEqual(phone.w - MARGIN)
    const narrow = placeMenu({ left: 10, top: 600, width: 30, height: 44 }, { w: 500, h: 200 }, { w: 320, h: 640 })
    expect(narrow.left).toBe(MARGIN)
  })
  it('phone held sideways (very little height): still all on screen', () => {
    const land = { w: 844, h: 390 }
    const p = placeMenu({ left: 400, top: 330, width: 44, height: 44 }, { w: 290, h: 480 }, land)
    expect(onScreen(p, 290, land)).toBe(true)
  })
  it('a context menu asked to open below a point opens below it when it fits', () => {
    const p = placeMenu({ left: 100, top: 100, width: 0, height: 0 }, { w: 224, h: 300 }, { w: 1280, h: 800 }, 'below')
    expect(p.top).toBe(110)
  })
})
