import { FONT_PAIRS } from '@prompttoppt/theme'

/**
 * A KIND of font ("a serif font", "something rounded", "monospace headings") is its own request, apart from a font the person NAMED ("use Montserrat"). The model only says the kind;
 * CODE picks the pair, from this table, so the same words always give the same fonts and a kind is never refused for "not being named" (E21, 2026-12-21).
 * The first pair of each kind is the default; the others are the next ones tried when the deck already uses it.
 */
export const FONT_STYLES = {
  serif: ['playfair', 'dmserif', 'merri', 'lora', 'fraunces'],
  sans: ['jakarta', 'dmsans', 'plex', 'worksans', 'manrope'],
  modern: ['grotesk', 'sora', 'outfit', 'manrope'],
  rounded: ['nunito', 'poppins', 'outfit'],
  mono: ['mono'],
  display: ['bebas', 'oswald'],
} as const satisfies Record<string, readonly (keyof typeof FONT_PAIRS)[]>
export type FontStyle = keyof typeof FONT_STYLES
export const FONT_STYLE_KEYS = Object.keys(FONT_STYLES) as [FontStyle, ...FontStyle[]]

/** the kind of font the message asks for in plain words, or null (checked in this order: "sans serif" before "serif") */
export function styleFromWords(message: string): FontStyle | null {
  const t = message.toLowerCase()
  if (/\bsans[\s-]?serif\b|\bsans\b|\bclean (?:and )?simple\b/.test(t)) return 'sans'
  if (/\bserif\b|\bclassic\b|\bbook[\s-]?like\b|\btraditional\b/.test(t)) return 'serif'
  if (/\bmono(?:space|spaced)?\b|\btypewriter\b|\bcode[\s-]?style\b|\bcoding\b/.test(t)) return 'mono'
  if (/\brounded\b|\bfriendly\b|\bsoft\b/.test(t)) return 'rounded'
  if (/\bmodern\b|\btech(?:nical)?\b|\bfuturistic\b/.test(t)) return 'modern'
  if (/\bdisplay\b|\bposter\b|\bcondensed\b|\bbold headline/.test(t)) return 'display'
  return null
}

/** the pair for a kind: the default, or the next one when the deck's headings already use it */
export function pairForStyle(style: FontStyle, currentHeading: string): keyof typeof FONT_PAIRS {
  const keys = FONT_STYLES[style] as readonly (keyof typeof FONT_PAIRS)[]
  return keys.find((k) => FONT_PAIRS[k][0] !== currentHeading) ?? keys[0]!
}
