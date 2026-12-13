import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { paletteOfPixels, picturePalette } from './picture-palette.ts'

/** n pixels of each colour, as raw RGB */
const px = (...parts: [string, number][]) => new Uint8Array(parts.flatMap(([hex, n]) => Array.from({ length: n }, () => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))).flat()))

describe('the colours of a picture, read from its pixels (no model)', () => {
  it('the colour covering most of the picture is the main colour, a clearly different one the second; a bright picture is light', () => {
    const p = paletteOfPixels(px(['#E8603C', 500], ['#1F6F8B', 300], ['#F4F1EA', 900]))
    expect(p.primary).toBe('#E8603C'); expect(p.accent).toBe('#1F6F8B'); expect(p.accentDerived).toBe(false); expect(p.mode).toBe('light')
  })
  it('a neighbouring hue is the SAME colour family, never the second colour; one family only gives a shade of it as the second', () => {
    const p = paletteOfPixels(px(['#E8603C', 500], ['#E86A3C', 200], ['#FFFFFF', 300]))
    expect(p.accentDerived).toBe(true)
    expect(p.accent).not.toBe(p.primary)
  })
  it('a dark picture is dark; a black-and-white one gives no colours, only the mode', () => {
    expect(paletteOfPixels(px(['#0B0B14', 900], ['#C0392B', 60])).mode).toBe('dark')
    expect(paletteOfPixels(px(['#111111', 400], ['#888888', 400], ['#EEEEEE', 400]))).toEqual({ primary: null, accent: null, accentDerived: false, mode: 'light' })
  })
  it('reads a real PNG and JPEG through sharp; bytes that are not a picture give null', async () => {
    const raw = px(['#2E86DE', 2000], ['#F39C12', 1000], ['#FFFFFF', 1000])
    const png = await sharp(Buffer.from(raw), { raw: { width: 80, height: 50, channels: 3 } }).png().toBuffer()
    const p = await picturePalette(png)
    const near = (a: string | null | undefined, b: string) => !!a && [1, 3, 5].every((i) => Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)) <= 4) // (resizing blends a pixel or two)
    expect(near(p?.primary, '#2E86DE'), String(p?.primary)).toBe(true); expect(near(p?.accent, '#F39C12'), String(p?.accent)).toBe(true)
    const jpg = await sharp(Buffer.from(raw), { raw: { width: 80, height: 50, channels: 3 } }).jpeg({ quality: 95 }).toBuffer()
    expect(near((await picturePalette(jpg))?.primary, '#2E86DE')).toBe(true)
    expect(await picturePalette(new TextEncoder().encode('not a picture'))).toBeNull()
  })
})
