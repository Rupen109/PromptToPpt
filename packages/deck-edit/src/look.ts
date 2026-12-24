import type { Draft } from 'immer'
import { contrastRatio, effectiveBackground, isDark, mix, readableOn, resolveColor, slideTheme } from '@prompttoppt/theme'
import { defaultPattern, type Slide, type TextElement, type Theme } from '@prompttoppt/validation'
import { baseOf, findSlide, plain, type D } from './draft'

/**
 * A slide's OWN LOOK: the background (colour, gradient or picture) and the text colours that go with it, chosen for THIS slide by a person or by the
 * assistant. It is not "hand-edited" (that is about moved or edited elements, and stops the slide from being laid out again): the slide stays a designed
 * slide, its words and layout can still change, and whenever it is composed again (new words, new layout, new theme) the chosen look is put back on
 * top of the fresh layout. One mechanism for every place a slide is composed again.
 */
export interface OwnLook { background: NonNullable<Slide['background']>; themeOverrides: Slide['themeOverrides'] }

export const ownLookOf = (s: Draft<Slide> | Slide): OwnLook | null => (s.ownLook && s.background ? { background: plain(s.background) as OwnLook['background'], themeOverrides: s.themeOverrides ? plain(s.themeOverrides) : undefined } : null)

/** Puts the chosen look back on a slide that was just composed again. A colour is applied afresh (its text colours are worked out against the theme in force); a gradient or picture is restored as it was. */
export function reapplyOwnLook(d: D, s: Draft<Slide>, look: OwnLook | null, mapColor: (value: string) => string = (v) => v) {
  if (!look) return
  if (look.background.type === 'color') { setSlideBackground(d, s.id, mapColor(look.background.value)); return }
  s.background = look.background as Draft<Slide>['background']
  if (look.themeOverrides) s.themeOverrides = look.themeOverrides as Draft<Slide>['themeOverrides']
  else delete s.themeOverrides
  s.ownLook = true
  makeSlideReadable(d, s.id)
}

export function setSlideBackground(d: D, slideId: string, value: string) {
  const s = findSlide(d, slideId)
  if (!s) return
  // a pattern stays when the colour changes, re-tinted for the new colour (a faint white on dark, black on light) so it stays as quiet as it was
  const had = s.background?.type === 'color' ? s.background.pattern : undefined
  s.background = { type: 'color', value, ...(had && /^#[0-9a-f]{6}$/i.test(value) ? { pattern: { ...defaultPattern(had.kind, value), size: had.size } } : {}) }
  // text colours are theme tokens: on a hand-picked colour the deck's normal text can vanish (dark text on navy), so this one slide gets readable colours of its own
  const isHexColour = /^#[0-9a-f]{6}$/i.test(value)
  const light = isDark(value)
  const own = baseOf(d, s) // (worked out against the slide's own brand, when it has one)
  const overrides: Record<string, string | undefined> = { ...s.themeOverrides }
  const setOrClear = (key: string, fix: string | null) => { if (fix) overrides[key] = fix; else delete overrides[key] }
  for (const [key, fallback] of [['textPrimary', light ? '#FFFFFF' : '#111827'], ['textSecondary', light ? '#D6D6E0' : '#4B5563']] as const) {
    setOrClear(key, isHexColour && contrastRatio(own.colors[key], value) < 4.5 ? fallback : null)
  }
  // brand colours also draw text (kickers, numbers) and panels: move them toward white/black only as far as needed, and keep the text ON them readable
  let moved = false
  for (const key of ['primary', 'accent'] as const) {
    const base = own.colors[key]
    let fix: string | null = null
    if (isHexColour && contrastRatio(base, value) < 3) {
      const toward = light ? '#FFFFFF' : '#000000'
      for (let t = 0.1; t <= 1.001 && !fix; t += 0.1) { const c = mix(base, toward, t); if (contrastRatio(c, value) >= 3.5) fix = c }
    }
    setOrClear(key, fix); if (fix && key === 'primary') moved = true
  }
  setOrClear('onPrimary', moved ? readableOn(overrides['primary']!, ['#FFFFFF', '#111827']) : null)
  if (Object.keys(overrides).length) s.themeOverrides = overrides as typeof s.themeOverrides
  else delete s.themeOverrides
  makeSlideReadable(d, slideId)
  s.ownLook = true // the slide's own look, not hand-editing: its words and layout can still be changed (see OwnLook)
}

/**
 * Makes every piece of text on a slide readable on what is ACTUALLY behind it (the slide's background and any panel or card under the text). Slides such as a cover or a
 * thank-you page set their text to fixed colours chosen for their own background, so moving the background (a hand-picked colour, "same as the other slides") can leave
 * dark text on dark: theme tokens cannot fix that. Text that already reads is left exactly as it was; text that does not gets the closest colour that does.
 * Returns how many text boxes it recoloured.
 */
export function makeSlideReadable(d: D, slideId: string): number {
  const s = findSlide(d, slideId)
  if (!s) return 0
  const theme = plain(d.theme) as Theme
  const colors = slideTheme(theme, plain(s) as Slide).colors // (the slide's own brand and own look)
  let fixed = 0
  for (const e of s.elements) {
    if (e.type !== 'text' || e.decorative) continue
    const t = e as TextElement
    const bg = effectiveBackground(s as Slide, theme, t)
    const fg = resolveColor(t.color, theme, s as Slide)
    const need = t.fontSize >= 32 || ((t.weight ?? 400) >= 700 && t.fontSize >= 24) ? 3 : 4.5
    if (fg && contrastRatio(fg, bg) >= need) continue
    // the closest readable choice: the deck's own text colours first (so the slide still looks like the deck), then plain white / near-black
    const soft = t.role === 'subtitle' || t.role === 'caption'
    const fix = readableOn(bg, soft ? [colors.textSecondary, colors.textPrimary, '#FFFFFF', '#111827'] : [colors.textPrimary, '#FFFFFF', '#111827'], Math.max(need, 4.5))
    if (fix && fix.toLowerCase() !== (fg ?? '').toLowerCase()) { t.color = fix as TextElement['color']; fixed++ }
  }
  // words with a colour of their own (a blue "Classical Physics" in a title): moved toward white / black only as far as needed, so they keep their colour and their
  // emphasis and stay readable on the new background (a highlighted word sits on its own marker and is left as it is)
  for (const e of s.elements) {
    if (e.type !== 'text' || e.decorative) continue
    const t = e as TextElement
    const bg = effectiveBackground(s as Slide, theme, t)
    const need = t.fontSize >= 32 || ((t.weight ?? 400) >= 700 && t.fontSize >= 24) ? 3 : 4.5
    const toward = isDark(bg) ? '#FFFFFF' : '#000000'
    for (const p of t.paragraphs) for (const r of p.runs) {
      if (!r.color || r.highlight) continue
      const fg = resolveColor(r.color, theme, s as Slide)
      if (!fg || contrastRatio(fg, bg) >= need) continue
      let fix: string | null = null
      for (let k = 0.1; k <= 1.001 && !fix; k += 0.1) { const c = mix(fg, toward, k); if (contrastRatio(c, bg) >= need) fix = c }
      if (fix) { r.color = fix.toUpperCase() as typeof r.color; fixed++ }
    }
  }
  return fixed
}
