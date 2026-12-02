import { describe, expect, it } from 'vitest'
import { parsePages, samePdf, storedPages } from './pdf-page.ts'

describe('the page of a PDF is the same document as the source', () => {
  const stored = storedPages([
    { locator: 'p. 1', text: 'Annual report overview revenue profit customers growth market' },
    { locator: 'p. 2', text: 'Quarterly revenue chart shows growth across regions and products' },
    { locator: 'p. 3', text: 'Notes' },
    { locator: 'section', text: 'ignored' },
  ])
  it('reads the stored pages', () => { expect(stored.lastPage).toBe(3); expect([...stored.pages.keys()]).toEqual([1, 2, 3]) })
  it('accepts the same page text, refuses a different file or a page that is not there', () => {
    expect(samePdf(stored, 2, 10, 'Quarterly revenue chart shows growth across regions and products plus a figure 9')).toBeNull()
    expect(samePdf(stored, 2, 10, 'A recipe for lemon cake with butter sugar and eggs baked slowly')).toMatch(/different file/)
    expect(samePdf(stored, 11, 10, '')).toMatch(/not in the file/)
    expect(samePdf(stored, 1, 2, 'x')).toMatch(/has 2 pages but the source has text from page 3/)
  })
  it('a page with almost no stored text (a picture page) is checked by the page count only', () => { expect(samePdf(stored, 3, 3, 'whatever the chart says')).toBeNull() })
})

describe('pages the person asks for', () => {
  it('lists and ranges, at most five, in order, no repeats', () => {
    expect(parsePages('9, 12-14')).toEqual([9, 12, 13, 14])
    expect(parsePages('3 3 4')).toEqual([3, 4])
    expect(parsePages('1-6')).toBeNull() // (six pages)
    expect(parsePages('0')).toBeNull(); expect(parsePages('five')).toBeNull(); expect(parsePages('')).toBeNull(); expect(parsePages('5-3')).toBeNull()
  })
})
