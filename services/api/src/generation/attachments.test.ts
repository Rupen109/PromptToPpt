import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { DESIGNS, getTheme } from '@prompttoppt/theme'
import type { PromptAnalysis } from '@prompttoppt/validation'
import type { AttachmentItem } from '../attachments/roles.ts'
import type { SiteBrand } from '../assistant/site-brand.ts'
import { chooseDesign } from './design-pick.ts'
import { analysisWithLook, ownPictureNotes, preferredMode, prepareAttachments, themeWithSite } from './attachments.ts'

const analysis = (o: Partial<PromptAnalysis> = {}): PromptAnalysis => ({ topic: 'Bakery', language: 'en', requiredSections: [], facts: [], specificity: 'detailed', missing: [], ...o })
const photo = (n: number, title: string, kind = 'photo'): AttachmentItem => ({ id: `p${n}`, ref: `A${n}`, type: 'image', pictureKind: kind, title, url: `https://x.test/own-${n}.jpg` })
const stripe: SiteBrand = { host: 'stripe.com', name: 'Stripe', primary: '#533AFD', accent: '#D563FB', accentDerived: false, heading: { family: 'Plus Jakarta Sans', original: 'sohne-var', exact: false }, body: { family: 'Plus Jakarta Sans', original: 'sohne-var', exact: false }, logo: { url: 'https://x.test/logo.png', aspect: 1 }, confidence: 'high', look: { mode: 'light', radius: 6 } }
const sunset = async () => new Uint8Array(await sharp(Buffer.from(new Uint8Array(Array.from({ length: 1600 }, (_, i) => (i < 1000 ? [232, 96, 60] : [31, 111, 139])).flat())), { raw: { width: 40, height: 40, channels: 3 } }).png().toBuffer())

describe('what a NEW deck does with its attachments (prepareAttachments)', () => {
  it('P1: photos to show become the own pictures, described by title and the reader\'s first words; nothing else is touched', async () => {
    const a = await prepareAttachments('u1', 'deck about our bakery, use these photos', analysis({ attachmentUses: [{ ref: 'A1', use: 'show' }, { ref: 'A2', use: 'show' }] }), ['p1', 'p2'], new Map([['p1', '[picture] Two bakers at a stone oven.']]), { items: async () => [photo(1, 'Bakers'), photo(2, 'Counter')] })
    expect(a.own.map((o) => o.url)).toEqual(['https://x.test/own-1.jpg', 'https://x.test/own-2.jpg'])
    expect(a.own[0]!.alt).toBe('Bakers. Two bakers at a stone oven.')
    expect(a.picture).toBeUndefined(); expect(a.site).toBeUndefined()
  })
  it('P5: "the colours of this picture" → its colours from the pixels, said in a note; the picture itself is not shown', async () => {
    const a = await prepareAttachments('u1', 'use the colours of this picture', analysis({ attachmentUses: [{ ref: 'A1', use: 'look' }] }), ['p1'], new Map(), { items: async () => [photo(1, 'Sunset')], bytes: async () => sunset() })
    expect(a.own).toEqual([])
    expect(a.picture).toMatchObject({ primary: '#E8603C', accent: '#1F6F8B', title: 'Sunset' })
    expect(a.notes.join(' ')).toMatch(/Took the colours from Sunset: #E8603C and #1F6F8B/)
  })
  it('B5: a website named for its brand is read (colours, fonts, logo, light look), with honest notes; the address must be in the request', async () => {
    let read = ''
    const a = await prepareAttachments('u1', 'pitch deck for Acme in the brand of stripe.com', analysis({ lookSite: 'stripe.com' }), [], new Map(), { items: async () => [], brandAllowed: async () => true, site: async (_u, url) => { read = url; return { ok: true, brand: stripe } } })
    expect(read).toBe('stripe.com')
    expect(a.site).toMatchObject({ primary: '#533AFD', heading: 'Plus Jakarta Sans', mode: 'light', radius: 6 })
    expect(a.notes.join(' ')).toMatch(/Built in the brand of stripe\.com: its colours, fonts, logo and light look\. Slide layouts cannot come from a website/)
    expect(a.notes.join(' ')).toMatch(/uses "sohne-var", which I do not have/)
    const guessed = await prepareAttachments('u1', 'deck in the brand of my company', analysis({ lookSite: 'acme.com' }), [], new Map(), { items: async () => [], brandAllowed: async () => true, site: async () => { throw new Error('must not read a guessed address') } })
    expect(guessed.site).toBeUndefined()
  })
  it('a website brand on a plan without Brand: not read, and said', async () => {
    const a = await prepareAttachments('u1', 'in the brand of stripe.com', analysis({ lookSite: 'stripe.com' }), [], new Map(), { items: async () => [], brandAllowed: async () => false, site: async () => { throw new Error('not allowed') } })
    expect(a.site).toBeUndefined()
    expect(a.notes.join(' ')).toMatch(/Gold and Premium/)
  })
  it('a PowerPoint\'s design asked in words that reached the deck builder: its words are used and the way to its design is said', async () => {
    const a = await prepareAttachments('u1', 'in the design of this file', analysis({ attachmentUses: [{ ref: 'A1', use: 'look' }] }), ['f1'], new Map(), { items: async () => [{ id: 'f1', ref: 'A1', type: 'pptx', pictureKind: null, title: 'Brand.pptx', url: null }] })
    expect(a.notes.join(' ')).toMatch(/design of Brand\.pptx, choose "Use its design too"/)
  })
})

describe('the look on the design', () => {
  it('a picture\'s colours replace the topic palette; its light/dark applies unless the person asked for one', () => {
    const att = { own: [], notes: [], picture: { title: 'S', primary: '#E8603C', accent: '#1F6F8B', mode: 'dark' as const } }
    expect(analysisWithLook(analysis({ palette: { primary: '#000000', accent: '#111111' } }), att)).toMatchObject({ palette: { primary: '#E8603C', accent: '#1F6F8B' }, darkMode: true })
    expect(analysisWithLook(analysis({ lightMode: true }), att)).toMatchObject({ lightMode: true })
    expect(preferredMode(analysis(), att)).toBe('dark')
    expect(preferredMode(analysis({ lightMode: true }), att)).toBeUndefined()
  })
  it('a website gives the deck its exact main colour (where readable), its fonts, its logo and its corner roundness', () => {
    const t = themeWithSite(getTheme('cobalt'), { host: 'stripe.com', name: 'Stripe', primary: '#533AFD', accent: '#D563FB', heading: 'Plus Jakarta Sans', body: 'Plus Jakarta Sans', logo: { url: 'https://x.test/logo.png', aspect: 1 }, mode: 'light', radius: 6 })
    expect(t.fonts).toEqual({ heading: 'Plus Jakarta Sans', body: 'Plus Jakarta Sans' })
    expect(t.brand?.logo?.src).toBe('https://x.test/logo.png')
    expect(t.radius).toBe(6)
  })
  it('the design picker keeps to templates already made for the look\'s light or dark', async () => {
    const d = await chooseDesign({ analysis: analysis({ category: 'pitch' }), prompt: 'x', premiumAllowed: true, ctx: { userId: 'u', jobId: 'j' }, preferMode: 'light', ask: async (_a, _p, pool) => { expect(pool.every((x) => x.look.mode === 'light')).toBe(true); return pool[0]!.id } })
    expect(d.look.mode).toBe('light')
    expect(DESIGNS.some((x) => x.category === 'pitch' && x.look.mode === 'dark')).toBe(true) // (so the filter really removed some)
  })
})

describe('what happened to the person\'s photos, in plain words', () => {
  const own = [{ url: 'a', alt: 'Ovens. Two bakers' }, { url: 'b', alt: 'Counter. Pastries' }, { url: 'c', alt: 'Shop front. At night' }]
  it('where they went, and which found no place', () => {
    expect(ownPictureNotes(own, new Map([['a', [1]], ['b', [3]]]))).toEqual(['Used your 2 photos on slides 1 and 3.', '1 of your photos found no place for a picture in this deck (Shop front). Add it from Media → My uploads, or ask Edit with AI to put it on a slide.'])
    expect(ownPictureNotes(own.slice(0, 1), new Map([['a', [2]]]))).toEqual(['Used your photo on slide 2.'])
    expect(ownPictureNotes([], new Map())).toEqual([])
  })
})
