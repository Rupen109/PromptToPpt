import type { Slide, Theme } from '@prompttoppt/validation'
import { slideTheme } from './slide-theme'

/**
 * THE DECK FOOTER (slide number on the right, the deck's name or the person's words on the left), in one place: where it is drawn, on which slides, and in what colour. The editor's
 * canvas (packages/ui SlideCanvas), the PowerPoint export and the layout engine all read it here, so they never disagree. It is drawn at view time, never stored on a slide.
 */
export interface FooterBox { x: number; y: number; width: number; height: number }

/** the two places the footer's words sit in, on a slide W × H (CANVAS of the deck's aspect ratio): the number at the bottom right, the deck's name (or the person's words) at the bottom left */
export function footerBoxes(W: number, H: number): { number: FooterBox; brand: FooterBox } {
  const M = Math.round(W * 0.05), y = H - M * 0.55 - 14, height = 34
  return { number: { x: W - M - 360, y, width: 360, height }, brand: { x: M, y, width: W * 0.6, height } }
}

/** the footer is drawn on this slide: the deck has one, and the slide is not a title slide unless the person asked for it there too (style.footerOnTitle) */
export function showsFooter(theme: Theme, slide: Pick<Slide, 'layoutId'>): boolean {
  const mode = theme.style?.footer ?? 'none'
  return mode !== 'none' && (slide.layoutId !== 'title' || !!theme.style?.footerOnTitle)
}

const lightness = (hex: string) => (/^#[0-9a-f]{6}/i.test(hex) ? parseInt(hex.slice(1, 3), 16) * 0.299 + parseInt(hex.slice(3, 5), 16) * 0.587 + parseInt(hex.slice(5, 7), 16) * 0.114 : 255)

/**
 * Whether what is UNDER a part of the footer is dark: the topmost filled shape that covers most of it (a cover's panel, a band along the bottom), else the slide's background. Read from the
 * slide's background alone, the number was dark grey on a dark panel of a cover (2026-12-25). Pictures and words are looked through: they are not a ground.
 */
export function footerOnDark(theme: Theme, slide: Slide, box: FooterBox): boolean {
  const colors = slideTheme(theme, slide).colors as unknown as Record<string, string>
  const colour = (token: string) => (token.startsWith('#') ? token : token === 'text' ? colors['textPrimary'] : colors[token]) ?? colors['background']!
  const covered = (e: { x: number; y: number; width: number; height: number }) => {
    const w = Math.min(e.x + e.width, box.x + box.width) - Math.max(e.x, box.x), h = Math.min(e.y + e.height, box.y + box.height) - Math.max(e.y, box.y)
    return w > 0 && h > 0 && w * h >= 0.6 * box.width * box.height
  }
  const top = slide.elements.map((e, i) => ({ e, i })).filter(({ e }) => !e.hidden).sort((a, b) => (b.e.zIndex ?? 0) - (a.e.zIndex ?? 0) || b.i - a.i)
  for (const { e } of top) {
    if (e.type !== 'shape' || e.fill === 'none' || (e.opacity ?? 1) < 0.5 || ['line', 'ring'].includes(e.shape) || !covered(e)) continue
    const l = e.gradient ? (lightness(e.gradient.from) + lightness(e.gradient.to)) / 2 : lightness(colour(e.fill))
    return l < 128
  }
  const bg = slide.background?.type === 'color' ? slide.background.value : colors['background']!
  return lightness(bg) < 128
}
