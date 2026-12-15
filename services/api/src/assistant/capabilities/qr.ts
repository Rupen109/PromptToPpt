import { z } from 'zod'
import { resolveColor } from '@prompttoppt/theme'
import { addressIsInMessage } from '../../attachments/roles.ts'
import { numberOf } from '../state.ts'
import { VALUES } from '../understand.ts'
import { qrAddress } from '../qr.ts'
import type { Capability } from './types.ts'

/**
 * "add a QR code for https://… on the last slide" (docs/EDIT_WITH_AI_NEXT_FEATURES.md §2): made by code from the address the person TYPED (never one the model made up),
 * in the deck's text colour on white, placed on the slide like a picture of their own (floating, where there is room). No address in the message = asked for.
 */
export const qrCode: Capability<z.infer<typeof VALUES.qr_code>> = {
  family: 'qr_code', values: VALUES.qr_code, scope: 'slides', cost: 'action',
  async run(ctx, ids, v) {
    const address = v.url ? qrAddress(v.url) : null
    if (!address || !addressIsInMessage(v.url!, ctx.instruction)) return { ops: [], refused: ['Tell me the web address the QR code should open (for example "add a QR code for https://yourcompany.com"), and I will add it.'] }
    if (!ctx.makeQr) return { ops: [], refused: ['I could not make the QR code just now, so nothing was changed. Please try again.'] }
    const uploads = [], applied: string[] = [], refused: string[] = []
    for (const id of ids.slice(0, 3)) {
      const s = ctx.virtual.slides.find((x) => x.id === id)
      const n = numberOf(ctx.state, id)
      if (!s) continue
      if (s.locked) { refused.push(`Slide ${n} is locked; no QR code was added to it.`); continue }
      const dark = resolveColor('textPrimary', ctx.virtual.theme, s)
      const url = await ctx.makeQr(address, /^#[0-9a-f]{6}$/i.test(dark) && dark.toLowerCase() !== '#ffffff' ? dark : '#111111').catch(() => null)
      if (!url) { refused.push(`Slide ${n}: I could not make the QR code, so nothing was added.`); continue }
      uploads.push({ slideId: id, placement: 'floating' as const, url, alt: `QR code for ${address}` })
      applied.push(`Added a QR code for ${address} on slide ${n}`)
    }
    return { ops: [], applied, refused, slideOps: { uploads } }
  },
}
