import { applyBrandToTheme, type BrandInput } from '@prompttoppt/theme'
import type { Theme } from '@prompttoppt/validation'
import type { KitView } from './kits.ts'

type KitLike = Pick<KitView, 'name' | 'colors' | 'fonts' | 'logo'> & { look?: KitView['look'] | undefined }

/** A saved kit as a brand to apply: its colours, fonts, logo and its look (light/dark page, corner roundness), the one mapping every server path uses. */
export const kitBrand = (kit: KitLike): BrandInput => ({ primary: kit.colors.primary, accent: kit.colors.accent, headingFont: kit.fonts.heading, bodyFont: kit.fonts.body, name: kit.name, logo: kit.logo, look: kit.look ?? null })

/**
 * A deck's theme in the user's brand kit: the kit's colours, fonts and logo (any part the kit does not have is left as the design had it), and its look: its light or dark and its
 * corners (the same rule as a website's: packages/theme brand.ts). A light or dark the person asked for themselves stands.
 */
export function themeWithKit(theme: Theme, kit: KitLike, o: { modeAsked?: boolean } = {}): Theme {
  const b = kitBrand(kit)
  return applyBrandToTheme(theme, { ...b, look: b.look ? { mode: o.modeAsked ? null : b.look.mode, radius: b.look.radius } : null }, { colors: true, fonts: true, logo: true, look: true })
}
