import type { z } from 'zod'
import { themeStyleSchema } from '@prompttoppt/validation'
import { VALUES } from '../understand.ts'
import type { Capability, Step } from './types.ts'

const WORD = { number: 'slide numbers', brand: 'the deck title and slide numbers', none: 'no footer' } as const

/**
 * Whether the person wants the footer on the TITLE slide too, read by code from their own words (never the model): true for "on every slide", "on all slides", "on the cover / title slide too";
 * false for "not on the cover", "except the title slide", "skip the first slide"; null when the words do not say. Only the sentences about the footer count ("bold titles on every slide and add
 * slide numbers" says nothing about the cover). By default a title slide has no footer, the way a book's cover has no page number (theme style footerOnTitle).
 */
const FOOTER_WORDS = /\b(?:footers?|slide\s+numbers?|page\s+numbers?|numbering|numbers?)\b/i
const COVER = String.raw`(?:cover(?:\s+slide|\s+page)?|title\s+(?:slide|page)s?|first\s+(?:slide|page)|front\s+page|opening\s+slide)`
export function coverSaid(message: string): boolean | null {
  const parts = message.split(/(?<=[.;!?])\s+|\n+/).filter((x) => FOOTER_WORDS.test(x))
  // a message about the LOGO only ("remove the logo from all slides") says nothing about the footer's place; with no footer words only the cover named outright counts ("show it on the cover too")
  if (!parts.length && /\blogos?\b/i.test(message)) return null
  const t = (parts.length ? parts.join(' ') : message).toLowerCase()
  const everyCounts = parts.length > 0
  if (new RegExp(String.raw`\b(?:not|never|no)\s+(?:on|in)\s+(?:the\s+)?${COVER}|\b(?:except|excluding|apart\s+from|other\s+than|but\s+not|skip(?:ping)?|leave\s+out|without)\s+(?:on\s+|for\s+)?(?:the\s+)?${COVER}|\b(?:off|from)\s+(?:the\s+)?${COVER}`).test(t)) return false
  if (new RegExp(String.raw`\b(?:on|to|in|including|include)\s+(?:the\s+)?${COVER}|\b${COVER}\s+(?:too|as\s+well|also)\b`).test(t)) return true
  if (everyCounts && /\b(?:every|each|all)\s+(?:single\s+|of\s+the\s+|the\s+)?(?:slides?|pages?)\b|\b(?:whole|entire)\s+(?:deck|presentation)\b/.test(t)) return true
  return null
}

/**
 * Slide numbers (and the deck's title) at the bottom of every slide, or none, and where the company logo sits along the bottom margin. The footer is the deck's own footer style, drawn the same way on
 * screen, in PDF/PNG exports and in the PowerPoint file; it is never stored on a slide, so it stays right after reordering. The logo is drawn by the layout engine, so its place is a theme setting too.
 * Applied as a theme change and checked on the deck like any other design change.
 */
export const footer: Capability<z.infer<typeof VALUES.footer>> = {
  family: 'footer', values: VALUES.footer, scope: 'deck', cost: 'action', deckWide: true,
  async run(ctx, _ids, v0): Promise<Step> {
    const theme = ctx.virtual.theme
    const cover = coverSaid(ctx.instruction)
    // "take the numbers off the cover" is about the title slide only: read as "no footer" it took the numbers off every slide
    const v = cover === false && v0.mode === 'none' && (theme.style?.footer ?? 'none') !== 'none' ? { ...v0, mode: undefined } : v0
    const nowMode = theme.style?.footer ?? 'none'
    const mode = v.mode ?? nowMode
    const notes: string[] = [], refused: string[] = [], already: string[] = [], applied: string[] = []
    let next = structuredClone(theme)
    if (v.mode !== undefined) {
      if (nowMode === v.mode) already.push(`The deck already shows ${WORD[nowMode]}.`)
      else { next = { ...next, style: themeStyleSchema.parse({ ...(theme.style ?? {}), footer: v.mode }) }; applied.push(`Set the footer to ${WORD[v.mode]}`) }
    }
    if (v.text !== undefined) {
      // the words must be the person's own (a model never writes what goes on every slide)
      const norm = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
      const text = v.text.trim()
      const had = theme.style?.footerText ?? ''
      if (text && !norm(ctx.instruction).includes(norm(text))) refused.push('I did not set the footer text: the words must be yours, written in your message. Tell me exactly what it should say.')
      else if (text === had) already.push(text ? `The footer already says "${text}".` : 'There is no footer text to take away.')
      else {
        const style = themeStyleSchema.parse({ ...(next.style ?? {}), ...(text ? { footerText: text, ...((next.style?.footer ?? 'none') !== 'brand' ? { footer: 'brand' } : {}) } : { footerText: undefined }) })
        if (!text) delete (style as { footerText?: string }).footerText
        next = { ...next, style }
        applied.push(text ? `Set the footer text to "${text}"` : 'Took the footer text away')
        if (text && (theme.style?.footer ?? 'none') !== 'brand') notes.push('The footer now shows your text on the left and the slide number on the right.')
      }
    }
    // the title slide: shown there too only when the person's words ask for it; when a footer is put on and they did not say, the answer tells them it is not on the title slide
    const footerAfter = next.style?.footer ?? 'none', onTitle = !!theme.style?.footerOnTitle
    if (cover !== null && cover !== onTitle) {
      if (cover && footerAfter === 'none') refused.push('There is no footer to show on the title slide. Say which footer you want: slide numbers, or your words and slide numbers.')
      else {
        const style = themeStyleSchema.parse({ ...(next.style ?? {}), footerOnTitle: cover })
        if (!cover) delete (style as { footerOnTitle?: boolean }).footerOnTitle
        next = { ...next, style }
        applied.push(cover ? 'Showed the footer on the title slide too' : 'Took the footer off the title slide')
      }
    } else if (cover !== null) already.push(cover ? 'The footer is already shown on the title slide too.' : 'The title slide already has no footer.')
    if (cover === null && footerAfter !== 'none' && !onTitle && applied.length) notes.push('It is not shown on the title slide. Say "show the footer on the title slide too" if you want it there.')
    if (v.logo !== undefined) {
      // the company logo is part of the deck (drawn on every slide by the layout engine), never an object on a slide: it is put on, moved along the bottom, or taken off HERE
      const logo = next.brand?.logo
      const where = (a: 'left' | 'center' | 'right') => (a === 'center' ? 'bottom centre' : `bottom ${a}`)
      if (v.logo === 'none') {
        if (!logo) already.push('The deck shows no company logo, so there was nothing to take off.')
        else { const { logo: _gone, ...rest } = next.brand ?? {}; next = { ...next, brand: rest }; /* (kept, even empty: a theme with no brand at all keeps the deck's old one in the editor) */ applied.push('Took the company logo off every slide') }
      } else {
        const clash = v.logo === 'right' && mode !== 'none' ? 'the slide numbers are at the bottom right' : v.logo === 'left' && mode === 'brand' ? 'the deck title is at the bottom left' : null
        // no logo on the deck yet: the person's SAVED brand logo is the one they mean (brand is a Gold and Premium feature, the same rule as "use my brand")
        const saved = !logo && ctx.ent.features.brandKit && ctx.brand?.logo ? ctx.brand.logo : null
        if (!logo && !saved) refused.push(ctx.ent.features.brandKit ? 'The deck has no company logo yet, and your saved brand has none. Add a logo to your brand kit in the Brand tab (Style), then ask again.' : 'A company logo on the slides is part of brand, on the Gold and Premium plans.')
        else if (clash) refused.push(`I left the logo ${logo ? 'where it is' : 'off'}: ${clash}, and they would sit on top of each other. Put the logo in the centre, or change the footer first.`)
        else if (saved) { next = { ...next, brand: { ...(next.brand ?? {}), ...(ctx.brand?.name ? { name: ctx.brand.name } : {}), logo: { src: saved.url, aspect: saved.aspect, align: v.logo } } }; applied.push(`Put your logo at the ${where(v.logo)} of every slide`) }
        else if ((logo!.align ?? 'left') === v.logo) already.push(`The logo is already at the ${where(v.logo)}.`)
        else { next = { ...next, brand: { ...(next.brand ?? {}), logo: { ...logo!, align: v.logo } } }; applied.push(`Moved the logo to the ${where(v.logo)}`) }
      }
    }
    return applied.length ? { ops: [], applied, notes, refused, already, slideOps: { brandThemes: [next] } } : { ops: [], notes, refused, already }
  },
}
