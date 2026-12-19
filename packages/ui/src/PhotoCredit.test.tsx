import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PhotoCreditLabel, creditParts } from './PhotoCredit'

describe('the credit of a stock photo (Unsplash API terms, section 9)', () => {
  it('names the photographer (linked to their profile) and Unsplash (linked), both tagged with our UTM', () => {
    const html = renderToStaticMarkup(<PhotoCreditLabel fontFamily="Inter" credit={{ source: 'Photo by Annie Spratt on Unsplash', license: 'Unsplash License', provider: 'unsplash', author: 'Annie Spratt', authorUrl: 'https://unsplash.com/@anniespratt?utm_source=slidesdone&utm_medium=referral' }} />)
    expect(html).toContain('Photo by ')
    expect(html).toContain('href="https://unsplash.com/@anniespratt?utm_source=slidesdone&amp;utm_medium=referral"')
    expect(html).toContain('>Annie Spratt</a>')
    expect(html).toContain('href="https://unsplash.com/?utm_source=slidesdone&amp;utm_medium=referral"')
    expect(html).toContain('>Unsplash</a>')
    expect(html).toContain('target="_blank"')
    expect(html).toContain('rel="noopener noreferrer"')
  })
  it('reads a credit saved before the profile link was kept: the name links to the photo page', () => {
    const p = creditParts({ source: 'Photo by Ola Nordmann on Unsplash', license: 'Unsplash License', url: 'https://unsplash.com/photos/abc?utm_source=slidesdone&utm_medium=referral' })
    expect(p).toMatchObject({ author: 'Ola Nordmann', provider: 'Unsplash', authorHref: 'https://unsplash.com/photos/abc?utm_source=slidesdone&utm_medium=referral' })
    expect(p!.providerHref).toContain('utm_source=slidesdone')
  })
  it('does not invent a name when the photographer is unknown', () => {
    const html = renderToStaticMarkup(<PhotoCreditLabel fontFamily="Inter" credit={{ source: 'Photo by an Unsplash photographer on Unsplash', license: 'Unsplash License', provider: 'unsplash' }} />)
    expect(html).toContain('an Unsplash photographer on')
  })
  it('shows an unknown source as the saved sentence, without links', () => {
    const html = renderToStaticMarkup(<PhotoCreditLabel fontFamily="Inter" credit={{ source: 'Our own photo', license: 'Ours' }} />)
    expect(html).toContain('Our own photo')
    expect(html).not.toContain('<a ')
  })
  it('on a small picture the credit stays ONE line, sized to fit; too small for the sentence, it says "Name / Unsplash" with both links (a Morph cover\'s corner photo, 2026-12-19)', () => {
    const credit = { source: 'Photo by Tim Mossholder on Unsplash', license: 'Unsplash License', provider: 'unsplash' as const, author: 'Tim Mossholder', authorUrl: 'https://unsplash.com/@timmossholder' } as never
    const big = renderToStaticMarkup(<PhotoCreditLabel fontFamily="Inter" credit={credit} boxWidth={1200} />)
    expect(big).toContain('white-space:nowrap'); expect(big).toContain('font-size:20px'); expect(big).toContain('Photo by')
    const small = renderToStaticMarkup(<PhotoCreditLabel fontFamily="Inter" credit={credit} boxWidth={180} />)
    expect(small).toContain('white-space:nowrap'); expect(small).not.toContain('Photo by')
    expect(small).toMatch(/Tim Mossholder<\/a> \/ <a[^>]*>Unsplash/)
    expect(Number(/font-size:(\d+)px/.exec(small)![1])).toBeGreaterThanOrEqual(11)
  })
})
