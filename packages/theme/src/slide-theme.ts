import type { Slide, Theme } from '@prompttoppt/validation'
import { applyBrandToTheme } from './brand'
import { isDark } from './color'
import { makeColors } from './palette'

/**
 * The theme as it applies to ONE slide: the deck's theme, with the slide's own brand on it (a brand applied to some slides only), in the slide's own light/dark mode
 * when it has one, then the slide's own look (`themeOverrides`, a hand-picked background and the text colours that go with it) on top. ONE rule for the screen,
 * the PowerPoint file, the checks, colour resolving and re-layout: a slide is always drawn, measured and checked in the theme it is really shown in.
 *
 * `slideBase` is the theme before the own look: what an own look is worked out against, and what a slide is composed with (its own look is put back after).
 */
type SlideLike = Pick<Slide, 'brand' | 'themeOverrides' | 'mode'> | undefined | null
export type SlideMode = NonNullable<Slide['mode']>

/** a theme's light/dark mode: it is not stored, it IS how dark the background is (the same test as the deck's mode switch) */
export const themeMode = (t: Theme): SlideMode => (isDark(t.colors.background) ? 'dark' : 'light')

/**
 * The same design in the other mode: its own seed colours (primary, accent) built again by the palette engine, which guarantees every text/fill pair reads.
 * The ground is the design's own one when the design itself is in that mode (`theme.look`: its warm paper, its navy…), otherwise a plain white / near-black, the
 * same rule as the deck's own light/dark switch.
 */
export function themeInMode(t: Theme, mode: SlideMode): Theme {
  if (themeMode(t) === mode) return t
  const ground = t.look && t.look.mode === mode ? { ...(t.look.bg ? { bg: t.look.bg } : {}), ...(t.look.ground ? { ground: t.look.ground } : {}) } : { bg: 'white' as const }
  return { ...t, colors: makeColors({ primary: t.colors.primary, accent: t.colors.accent, ...ground, mode }) }
}

const memo = new WeakMap<Theme, Map<string, Theme>>()

const build = (deck: Theme, b: Slide['brand'], mode: Slide['mode']): Theme => {
  const branded = b ? applyBrandToTheme(deck, b, { colors: !!(b.primary && b.accent), fonts: !!(b.headingFont && b.bodyFont), logo: !!b.logo }) : deck
  return mode ? themeInMode(branded, mode) : branded
}

export function slideBase(deck: Theme, slide: SlideLike): Theme {
  const b = slide?.brand
  const mode = slide?.mode
  if (!b && (!mode || themeMode(deck) === mode)) return deck
  // remembered only for a settled (frozen) theme: an editing draft changes under the key, and a theme built from it would hold the draft's parts
  if (!Object.isFrozen(deck)) return build(deck, b, mode)
  const key = JSON.stringify([b ?? null, mode ?? null])
  let per = memo.get(deck)
  if (!per) memo.set(deck, (per = new Map()))
  const hit = per.get(key)
  if (hit) return hit
  const t = build(deck, b, mode)
  per.set(key, t)
  return t
}

export function slideTheme(deck: Theme, slide: SlideLike): Theme {
  const base = slideBase(deck, slide)
  const own = slide?.themeOverrides
  if (!own || !Object.keys(own).length) return base
  return { ...base, colors: { ...base.colors, ...(Object.fromEntries(Object.entries(own).filter(([, v]) => typeof v === 'string')) as Partial<Theme['colors']>) } }
}

/** the slides that carry a brand of their own (for the editor's list and the assistant's replies) */
export const brandedSlides = (slides: Pick<Slide, 'brand'>[]): number[] => slides.flatMap((s, i) => (s.brand ? [i] : []))

/** the slides (0-based) shown in a mode other than the deck's (for the assistant's replies and the editor) */
export const modedSlides = (deck: Theme, slides: Pick<Slide, 'mode'>[]): number[] => slides.flatMap((s, i) => (s.mode && s.mode !== themeMode(deck) ? [i] : []))
