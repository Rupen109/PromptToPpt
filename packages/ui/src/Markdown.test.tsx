import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { Markdown } from './Markdown'

const html = (md: string, o: { assetBase?: string; siteBase?: string } = {}) => renderToStaticMarkup(<Markdown {...o}>{md}</Markdown>)

describe('Markdown pictures and videos (guides)', () => {
  it('loads guide pictures from the website, with the quoted title as the caption', () => {
    const out = html('![The editor](/guide-media/editor-overview.jpg "Your new deck")', { siteBase: 'https://slidesdone.app' })
    expect(out).toContain('<img src="https://slidesdone.app/guide-media/editor-overview.jpg" alt="The editor" loading="lazy"/>')
    expect(out).toContain('<span class="sd-caption">Your new deck</span>')
  })

  it('turns an .mp4 address into a video that loads nothing until played, with its .jpg poster', () => {
    const out = html('![Making a deck](/guide-media/first-deck.mp4)')
    expect(out).toMatch(/<video controls="" preload="none" playsInline="" poster="\/guide-media\/first-deck.jpg" aria-label="Making a deck"><source src="\/guide-media\/first-deck.mp4" type="video\/mp4"\/><\/video>/)
    expect(out).not.toContain('sd-caption') // no title, no caption
  })

  it('keeps uploaded pictures on the API and refuses other addresses', () => {
    expect(html('![a](/api/v1/content/images/x.png)', { assetBase: 'https://api.example' })).toContain('src="https://api.example/api/v1/content/images/x.png"')
    expect(html('![A cover](/blog-media/my-article/cover.jpg "Caption")', { siteBase: 'https://slidesdone.app' })).toContain('<img src="https://slidesdone.app/blog-media/my-article/cover.jpg"')
    for (const bad of ['/blog-media/../secret.jpg', '/blog-media-x/a.jpg', '/guide-media/../secret.jpg', 'http://plain.example/a.jpg', 'javascript:alert(1)', '/other/a.jpg']) expect(html(`![a](${bad})`), bad).not.toMatch(/<img|<video/)
  })
})
