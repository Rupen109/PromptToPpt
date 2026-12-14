import { describe, expect, it } from 'vitest'
import { applyBrandToTheme, faithfulPrimary, siteLookChange } from './brand'
import { contrastRatio, isDark } from './color'
import { getTheme } from './themes'

const light = () => getTheme('cobalt')
const bars = (t: ReturnType<typeof light>) => ({
  asText: Math.min(contrastRatio(t.colors.primary, t.colors.background), contrastRatio(t.colors.primary, t.colors.surface)),
  asFill: Math.max(contrastRatio('#FFFFFF', t.colors.primary), contrastRatio('#0B0F1A', t.colors.primary)),
  onFill: contrastRatio(t.colors.onPrimary, t.colors.primary),
})

describe('a brand on a light deck keeps its own main colour wherever it is legible', () => {
  it('brand colours that are already legible stay EXACT (Dropbox blue); near-misses move only a hair (Stripe purple)', () => {
    expect(faithfulPrimary('#0061FF', '#FFFFFF', '#F5F8FF')).toBe('#0061FF')
    for (const hex of ['#0061FF', '#1D4ED8']) expect(applyBrandToTheme(light(), { primary: hex, accent: '#FF8800' }).colors.primary).toBe(hex)
    const near = (a: string, b: string) => Math.hypot(...[1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)) as [number, number, number])
    for (const hex of ['#635BFF', '#533AFD']) expect(near(applyBrandToTheme(light(), { primary: hex, accent: '#FF8800' }).colors.primary, hex)).toBeLessThan(20)
  })
  it('colours that are too light to read are darkened just enough, starting from the brand colour (hue kept)', () => {
    for (const hex of ['#FFE01B', '#1DB954', '#FF7A59', '#F06A6A', '#58CC02', '#FC8019']) {
      const t = applyBrandToTheme(light(), { primary: hex, accent: '#112233' })
      const b = bars(t)
      expect(b.asText, hex).toBeGreaterThanOrEqual(3.4); expect(b.asFill, hex).toBeGreaterThanOrEqual(4.8); expect(b.onFill, hex).toBeGreaterThanOrEqual(4.5)
      expect(t.colors.primary.toUpperCase()).not.toBe('#FFFFFF')
    }
  })
  it('every result stays accessible for a broad set of brand colours, and never ends up lighter than the generic palette maker\'s answer would be dark', () => {
    for (const hex of ['#E50914', '#E60023', '#FF385C', '#4A154B', '#387ED1', '#2874F0', '#7D2AE8', '#0B3D91', '#007CC3', '#008060', '#FF4800', '#883EFF']) {
      const t = applyBrandToTheme(light(), { primary: hex, accent: '#17BEBB' }); const b = bars(t)
      expect(b.asText, hex).toBeGreaterThanOrEqual(3.4); expect(b.asFill, hex).toBeGreaterThanOrEqual(4.8)
    }
  })
  it('the accent is always the brand\'s exact accent; fonts and the logo are untouched by colours', () => {
    const t = applyBrandToTheme(light(), { primary: '#0061FF', accent: '#B4DC19' }); expect(t.colors.accent).toBe('#B4DC19'); expect(t.fonts).toEqual(light().fonts)
  })
})

describe('a brand on a DARK deck keeps its own main colour too (owner QA 2026-12-13: Acme #E4572E came out #EA7C5C)', () => {
  const dark = () => getTheme('midnight')
  it('a colour already legible on the dark ground stays EXACT', () => {
    expect(isDark(dark().colors.background)).toBe(true)
    expect(applyBrandToTheme(dark(), { primary: '#E4572E', accent: '#17BEBB' }).colors.primary).toBe('#E4572E')
  })
  it('a colour too dark to read there is LIGHTENED just enough (hue kept), and every result stays accessible', () => {
    for (const hex of ['#0B3D91', '#4A154B', '#0061FF', '#E50914', '#008060', '#1DB954', '#FFE01B', '#7D2AE8']) {
      const t = applyBrandToTheme(dark(), { primary: hex, accent: '#B4DC19' }); const b = bars(t)
      expect(b.asText, hex).toBeGreaterThanOrEqual(3.4); expect(b.asFill, hex).toBeGreaterThanOrEqual(4.8); expect(b.onFill, hex).toBeGreaterThanOrEqual(4.5)
    }
  })
})

describe('a website\'s LOOK (light/dark page, corner roundness): one rule for new decks, the Brand tab and Edit with AI (owner 2026-12-13)', () => {
  const dark = () => getTheme('midnight'), light = () => getTheme('cobalt')
  const raycast = { primary: '#FF6363', accent: '#5E5CE6', look: { mode: 'dark' as const, radius: 10 } }
  it('a light deck in a dark site\'s brand turns dark, takes its corners, and keeps the brand colour readable there', () => {
    const t = applyBrandToTheme(light(), raycast, { colors: true, fonts: false, logo: false, look: true })
    expect(isDark(t.colors.background)).toBe(true)
    expect(t.radius).toBe(10)
    expect(contrastRatio(t.colors.primary, t.colors.background)).toBeGreaterThanOrEqual(3.4)
  })
  it('a dark deck in a light site\'s brand turns light; a pill radius is capped at 40', () => {
    const t = applyBrandToTheme(dark(), { primary: '#0061FF', accent: '#B4DC19', look: { mode: 'light', radius: 999 } }, { colors: true, fonts: false, logo: false, look: true })
    expect(isDark(t.colors.background)).toBe(false)
    expect(t.radius).toBe(40)
  })
  it('without the look chosen (or with only the look), nothing else moves', () => {
    expect(applyBrandToTheme(light(), raycast, { colors: true, fonts: false, logo: false }).radius).toBe(light().radius)
    expect(isDark(applyBrandToTheme(light(), raycast, { colors: true, fonts: false, logo: false }).colors.background)).toBe(false)
    const only = applyBrandToTheme(light(), raycast, { colors: false, fonts: false, logo: false, look: true })
    expect(isDark(only.colors.background)).toBe(true); expect(only.fonts).toEqual(light().fonts)
  })
  it('siteLookChange says only what would change', () => {
    expect(siteLookChange(dark(), { mode: 'dark', radius: dark().radius })).toEqual({ mode: null, radius: null })
    expect(siteLookChange(light(), { mode: 'dark', radius: null })).toEqual({ mode: 'dark', radius: null })
  })
})

describe('a theme made from a kit takes the kit\'s corners, never its light/dark (the theme\'s mode is chosen)', () => {
  it('radius from the kit, mode as asked', async () => {
    const { brandTheme } = await import('./brand-theme')
    const { DESIGNS } = await import('./templates')
    const d = DESIGNS.find((x) => x.look.mode === 'light')!
    const t = brandTheme(d, 'light', { primary: '#FF6363', accent: '#5E5CE6', look: { mode: 'dark', radius: 12 } }, 'Mine')
    expect(t.radius).toBe(12)
    expect(isDark(t.colors.background)).toBe(false)
  })
})
