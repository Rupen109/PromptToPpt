'use client'

import { FitSlide } from '@prompttoppt/ui'
import type { Slide, Theme } from '@prompttoppt/validation'

/**
 * The slide renderer, in its own file so TemplatePreview can fetch it only when the live preview is wanted. It draws slides it is GIVEN: it never imports
 * '@prompttoppt/theme' (the template catalogue); thumbs.test.ts fails if it starts to.
 */
export default function LiveSlide({ slide, theme, play = false }: { slide: Slide; theme: Theme; play?: boolean }) {
  return <FitSlide slide={slide} theme={theme} aspect="16:9" play={play} />
}
