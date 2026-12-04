import { describe, expect, it } from 'vitest'
import { UPLOAD_MAX_BYTES, uploadKindOf, uploadTooBig } from '@prompttoppt/validation/source-limits'
import { ApiError } from '@prompttoppt/api-client'
import { uploadPicture, uploadRoute } from './source-upload'

/** The browser checks every upload against the server's own limits before sending it (packages/validation/src/source-limits.ts). */
const file = (name: string, bytes: number) => ({ name, size: bytes }) as File
const MB = 1024 * 1024

describe('upload limits are the server limits', () => {
  it('a PDF over 10 MB is refused before sending (the server refuses it; other documents may be 15 MB)', () => {
    expect(uploadTooBig('report.pdf', 12 * MB)).toMatch(/PDF is larger than 10 MB/)
    expect(uploadTooBig('report.pdf', 9 * MB)).toBeNull()
    expect(uploadTooBig('deck.pptx', 12 * MB)).toBeNull()
    expect(uploadTooBig('deck.pptx', 16 * MB)).toMatch(/15 MB/)
    expect(uploadTooBig('notes.md', 2 * MB)).toMatch(/1 MB/)
    expect(uploadTooBig('mail.eml', 11 * MB)).toMatch(/10 MB/)
    expect(uploadTooBig('book.xlsm', 16 * MB)).toMatch(/workbook/)
  })
  it('pictures 8 MB; a recording over the quick limit goes the background way, refused only over 200 MB', () => {
    expect(uploadTooBig('board.JPG', 9 * MB)).toMatch(/8 MB/)
    expect(uploadTooBig('voice.m4a', 30 * MB)).toBeNull()
    expect(uploadTooBig('voice.m4a', 201 * MB)).toMatch(/200 MB/)
    expect(uploadTooBig('logo.png', 9 * MB, 'picture')).toMatch(/8 MB/)
  })
  it('an unknown type is left to the server (it names the supported types)', () => {
    expect(uploadKindOf('thing.xyz')).toBeNull()
    expect(uploadTooBig('thing.xyz', 900 * MB)).toBeNull()
  })
  it('the route follows the type and size', () => {
    expect(uploadRoute(file('a.png', MB))).toBe('image')
    expect(uploadRoute(file('a.mp3', 5 * MB))).toBe('audio')
    expect(uploadRoute(file('a.mp3', UPLOAD_MAX_BYTES.audio + 1))).toBe('video')
    expect(uploadRoute(file('a.mov', MB))).toBe('video')
    expect(uploadRoute(file('a.docx', MB))).toBe('file')
  })
})

describe('a picture over the limit is refused before it is sent, with words a person can act on', () => {
  it('a 9 MB PNG: the same TOO_LARGE error the server gives, so the toolbar and Media library show its words (not "Could not add that picture")', async () => {
    const e = await uploadPicture('deck', file('large.png', 9 * MB)).catch((x: unknown) => x)
    expect(e).toBeInstanceOf(ApiError)
    expect((e as ApiError).code).toBe('TOO_LARGE')
    expect((e as ApiError).message).toMatch(/larger than 8 MB/)
  })
})
