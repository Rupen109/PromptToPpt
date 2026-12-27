import type { Slide, Theme } from '@prompttoppt/validation'
import { slideBase, slideTheme } from './slide-theme'

/**
 * What DRAWING a slide needs from the theme package, and nothing else: '@prompttoppt/theme/render'. The slide renderer (@prompttoppt/ui) imports only this entry, so a page
 * that shows slides does not download the template catalogue, sample decks and layout engine behind the main entry (about 2 MB of script). render.test.ts keeps it that way.
 */
export { slideBase, slideTheme }
export { footerBoxes, footerOnDark, showsFooter, type FooterBox } from './footer'

/** A colour token ('text', 'accent', …) or a hex colour, as it is shown on this slide (the slide's own brand and own look count: slide-theme.ts). */
export function resolveColor(token: string, theme: Theme, slide?: Slide): string {
  if (token.startsWith('#')) return token
  const colors = slideTheme(theme, slide).colors as Record<string, string>
  const map: Record<string, string | undefined> = { text: colors['textPrimary'], background: colors['background'], none: undefined }
  return (map[token] ?? colors[token]) as string
}
