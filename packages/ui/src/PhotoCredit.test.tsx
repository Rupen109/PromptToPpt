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
})
