import type { Family } from '../understand.ts'
import { element } from './elements.ts'
import { background, brand, fonts, motion, palette, picture, readability, refreshPictures, template } from './look.ts'
import { qrCode } from './qr.ts'
import { slideMode } from './slide-mode.ts'
import { copyDesign } from './copy-design.ts'
import { duplicateSlide, enrich, hideSlide, lockSlide, moveSlide, removeSlide, rewriteDeck, undo } from './slides.ts'
import type { Capability } from './types.ts'
import { addSlide, combine, layout, text } from './writing.ts'
import { transition } from './transitions.ts'
import { restructure } from './restructure.ts'
import { transform } from './transform.ts'
import { repair } from './repair.ts'
import { footer } from './footer.ts'
import { workflow } from './workflow.ts'
import { brandKit } from './brand-kit.ts'
import { commentCap, historyCap } from './comments.ts'
import { sourceText } from './source-text.ts'
import { visual } from './visual.ts'
import { polish } from './polish.ts'
import { icons } from './icons.ts'

/** The registry: every task family the assistant can do, and the one capability that does it. */
export const CAPABILITIES: Record<Family, Capability<any>> = {
  text, layout, add_slide: addSlide,
  remove_slide: removeSlide, move_slide: moveSlide, duplicate_slide: duplicateSlide, lock_slide: lockSlide, hide_slide: hideSlide, qr_code: qrCode, slide_mode: slideMode, copy_design: copyDesign,
  background, readability, polish, picture, refresh_pictures: refreshPictures,
  palette, template, fonts, motion, transition, restructure, combine, repair, footer,
  undo, rewrite_deck: rewriteDeck, enrich, transform,
  element, brand, workflow, brand_kit: brandKit, comment: commentCap, history: historyCap, visual, source_text: sourceText, icons,
}
