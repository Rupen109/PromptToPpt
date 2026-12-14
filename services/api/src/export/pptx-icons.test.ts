import sharp from 'sharp'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { unzipSync } from 'fflate'
import { iconFields } from '@prompttoppt/icons'
import { elementSchema, type Presentation } from '@prompttoppt/validation'
import { buildPptx, fetchImageLoader, lineIconPng, type ImageLoader } from './pptx.ts'
import { env } from '../env.ts'
import { makeDeck, signUp } from '../test-utils.ts'

/** Icons and stickers in the PowerPoint file (docs/ICONS.md): a picture that looks as the slide shows it; an older typed emoji stays text. */
const icon = (o: object) => elementSchema.parse({ type: 'icon', id: 'ic', x: 300, y: 300, width: 160, height: 160, name: 'rocket', ...o })
const export1 = async (elements: object[], load: ImageLoader = async () => null) => {
  const u = await signUp('icons'); const { doc } = await makeDeck(u.id, 1)
  const deck: Presentation = { ...doc, slides: [{ ...doc.slides[0]!, elements: elements as never }] }
  const files = unzipSync(new Uint8Array(await buildPptx(deck, load)))
  const media = Object.entries(files).filter(([n, b]) => n.startsWith('ppt/media/') && b.length > 0).map(([, b]) => Buffer.from(b))
  const xml = new TextDecoder().decode(files['ppt/slides/slide1.xml']!)
  return { media, xml, theme: deck.theme }
}

describe('PowerPoint export: icons and stickers', () => {
  it('a line icon is a picture of its drawing, in the colour the slide shows, sharp (twice its size), with its name as alt text', async () => {
    const f = iconFields('line', 'rocket')!
    const { media, xml, theme } = await export1([icon({ ...f, color: 'accent' })])
    expect(media).toHaveLength(1)
    const m = await sharp(media[0]!).metadata()
    expect(m.format).toBe('png'); expect(m.width).toBe(320); expect(m.hasAlpha).toBe(true)
    // its inked pixels are the deck's accent colour
    const { data, info } = await sharp(media[0]!).raw().toBuffer({ resolveWithObject: true })
    const accent = theme.colors.accent.replace('#', '')
    const want = [0, 2, 4].map((i) => parseInt(accent.slice(i, i + 2), 16))
    let inked = 0, close = 0
    for (let i = 0; i < data.length; i += info.channels) if (data[i + 3]! > 250) { inked++; if (want.every((v, k) => Math.abs(data[i + k]! - v) < 6)) close++ }
    expect(inked).toBeGreaterThan(200); expect(close / inked).toBeGreaterThan(0.95)
    expect(xml).toContain('descr="rocket"')
  })
  it('a 3D icon and a sticker are their picture, whole in the box', async () => {
    const png = (await sharp({ create: { width: 400, height: 400, channels: 4, background: { r: 10, g: 120, b: 200, alpha: 1 } } }).png().toBuffer()).toString('base64')
    const urls: string[] = []
    const { media } = await export1([icon(iconFields('3d', 'rocket', { look: 'clay' })!), icon({ ...iconFields('sticker', 'party-popper')!, id: 'st' })], async (u: string) => { urls.push(u); return { data: `image/png;base64,${png}`, w: 400, h: 400 } })
    expect(urls.map((u) => new URL(u).pathname)).toEqual(['/icons3d/rocket-clay.webp', '/stickers/party-popper.webp'])
    expect(media.length).toBeGreaterThanOrEqual(1)
  })
  it('a 3D picture that cannot be read leaves no grey box (an icon is decoration)', async () => {
    const { media, xml } = await export1([icon(iconFields('3d', 'rocket')!)])
    expect(media).toHaveLength(0); expect(xml).not.toContain('E5E7EB')
  })
  it('an older typed emoji stays text', async () => {
    const { media, xml } = await export1([icon({ name: '⭐' })])
    expect(media).toHaveLength(0); expect(xml).toContain('⭐')
  })
  it('lineIconPng keeps a wide box\'s shape (the drawing centred in it)', async () => {
    const png = await lineIconPng(icon({ ...iconFields('line', 'rocket')!, width: 300, height: 150 }) as never, '#112233')
    expect(await sharp(png).metadata()).toMatchObject({ width: 600, height: 300 })
  })
})

describe('the export reads OUR art on the website (3D icons, stickers, Morph pictures) as PNG; nothing else may be WebP', () => {
  afterEach(() => vi.unstubAllGlobals())
  const webp = async () => sharp({ create: { width: 40, height: 40, channels: 4, background: { r: 1, g: 2, b: 3, alpha: 1 } } }).webp().toBuffer()
  const stubFetch = (body: Buffer, type = 'image/webp') => vi.stubGlobal('fetch', vi.fn(async () => new Response(new Uint8Array(body), { status: 200, headers: { 'content-type': type } })))
  it('a 3D icon, a sticker and a Morph template picture from our origin come back as PNG', async () => {
    stubFetch(await webp())
    for (const path of ['/icons3d/rocket-clay.webp?v=1', '/stickers/party-popper.webp?v=1', '/morph-templates/circuit-board.webp?v=3']) {
      const img = await fetchImageLoader()(`${env.WEB_URL}${path}`)
      expect(img?.data.startsWith('image/png;base64,'), path).toBe(true)
      expect(img).toMatchObject({ w: 40, h: 40 })
    }
  })
  it('anything else on our origin, or a look-alike path, is not decoded as our art', async () => {
    stubFetch(await webp())
    expect(await fetchImageLoader()(`${env.WEB_URL}/icons3d/../secret.webp`)).toBeNull()
    expect(await fetchImageLoader()(`${env.WEB_URL}/uploads/x.webp`)).toBeNull()
  })
})
