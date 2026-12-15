import { describe, expect, it } from 'vitest'
import sharp from 'sharp'
import jsQR from 'jsqr'
import { qrAddress, qrPng, QR_PX } from './qr.ts'

/** A QR code from a typed web address (docs/EDIT_WITH_AI_NEXT_FEATURES.md §2): it scans back to the same address; only safe web addresses are encoded. */
describe('a QR code', () => {
  it('only a safe web address is encoded (a plain domain becomes https)', () => {
    expect(qrAddress('https://slidesdone.app/pricing')).toBe('https://slidesdone.app/pricing')
    expect(qrAddress('slidesdone.app')).toBe('https://slidesdone.app/')
    expect(qrAddress('javascript:alert(1)')).toBeNull()
    expect(qrAddress('ftp://x.com')).toBeNull()
    expect(qrAddress('not a link')).toBeNull()
  })
  it('scans back to exactly the same address, in the deck\'s colour', async () => {
    const png = await qrPng('https://slidesdone.app/pricing?ref=deck', '#1A237E')
    const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    expect(info.width).toBe(QR_PX)
    const code = jsQR(new Uint8ClampedArray(data.buffer, data.byteOffset, data.length), info.width, info.height)
    expect(code?.data).toBe('https://slidesdone.app/pricing?ref=deck')
  })
})
