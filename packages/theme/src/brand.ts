import type { Theme } from '@prompttoppt/validation'
import { contrastRatio, hexToHsl, hslToHex, isDark, readableOn } from './color'
import { makeColors } from './palette'
import { recolor } from './palettes'

/** What a brand contributes to a deck's theme: colours, fonts, and the logo drawn on every slide. */
export interface BrandInput {
  primary?: string | null | undefined
  accent?: string | null | undefined
  headingFont?: string | null | undefined
  bodyFont?: string | null | undefined
  name?: string | null | undefined
  logo?: { url: string; aspect: number } | null | undefined
  /** a website's look where its CSS says it (brand/extract.ts detectSiteLook): a dark or light page, its buttons' corner roundness in px */
  look?: { mode?: 'light' | 'dark' | null | undefined; radius?: number | null | undefined } | null | undefined
}
/**
 * A brand's main colour, as close to the brand as legibility allows, on a light OR a dark deck. The generic palette maker always moves any mid-tone (Dropbox blue #0061FF
 * became #004ECC on light decks; Acme's #E4572E became #EA7C5C on dark ones), so the brand colour never appeared. Here the exact colour is kept when it already meets the
 * same two bars (readable as text on both grounds; a fill that white or near-black text reads on); otherwise it is moved just enough, starting from the brand's own colour:
 * darker on a light deck, lighter on a dark one.
 */
export function faithfulPrimary(brand: string, background: string, surface: string): string {
  const ok = (c: string) => contrastRatio(c, background) >= 3.4 && contrastRatio(c, surface) >= 3.4 && Math.max(contrastRatio('#FFFFFF', c), contrastRatio('#0B0F1A', c)) >= 4.8
  const exact = brand.toUpperCase()
  if (ok(exact)) return exact
  const step = isDark(background) ? 0.012 : -0.012
  const [h, s, l0] = hexToHsl(exact)
  for (let l = l0, i = 0; i < 80; i++, l = Math.min(0.95, Math.max(0.05, l + step))) { const c = hslToHex(h, s, l); if (ok(c)) return c }
  return exact
}

export interface BrandPick { colors: boolean; fonts: boolean; logo: boolean; /** the site's light/dark and corner roundness (on a new deck, from the Brand tab and from Edit with AI alike) */ look?: boolean | undefined }

/** a site's corner roundness as the deck's (the theme allows 0-80; a site's pill buttons are capped at 40 so cards do not turn into capsules) */
export const siteRadius = (px: number): number => Math.max(0, Math.min(40, Math.round(px)))
/** what a site's look would change on this theme (nothing when it already is so): the light/dark to switch to and the radius to set */
export function siteLookChange(theme: Theme, look: BrandInput['look']): { mode: 'light' | 'dark' | null; radius: number | null } {
  const now = isDark(theme.colors.background) ? 'dark' : 'light'
  return { mode: look?.mode && look.mode !== now ? look.mode : null, radius: look?.radius !== null && look?.radius !== undefined && siteRadius(look.radius) !== theme.radius ? siteRadius(look.radius) : null }
}

/**
 * The theme with (the chosen parts of) a brand applied. Colours go through the accessible palette generator (the deck keeps its
 * light/dark mode, layout and style), fonts replace the pairing, and the logo is stored on the theme so every slide shows it.
 * Used by the editor ("Apply") and by deck generation (a new deck built in the user's brand kit).
 */
export function applyBrandToTheme(theme: Theme, b: BrandInput, pick: BrandPick = { colors: true, fonts: true, logo: true }): Theme {
  let t: Theme = theme
  // the site's light or dark first, so its colours are then worked out for that ground (the deck's own colours carried over when the brand gives none)
  const look = pick.look ? siteLookChange(t, b.look) : { mode: null, radius: null }
  if (look.mode) t = { ...t, colors: makeColors({ primary: t.colors.primary, accent: t.colors.accent, mode: look.mode, bg: 'white' }) }
  if (look.radius !== null) t = { ...t, radius: look.radius }
  if (pick.colors && b.primary && b.accent) {
    t = recolor(t, { primary: b.primary, accent: b.accent })
    // the brand's own main colour wherever it is legible, on light and dark decks alike (otherwise the nearest legible shade of it)
    const primary = faithfulPrimary(b.primary, t.colors.background, t.colors.surface)
    t = { ...t, colors: { ...t.colors, primary, onPrimary: readableOn(primary, ['#FFFFFF', '#0B0F1A'], 4.5) } }
  }
  if (pick.fonts && b.headingFont && b.bodyFont) t = { ...t, fonts: { heading: b.headingFont, body: b.bodyFont } }
  if (pick.logo && b.logo) t = { ...t, brand: { ...(b.name ? { name: b.name } : {}), logo: { src: b.logo.url, aspect: b.logo.aspect } } }
  return t
}
