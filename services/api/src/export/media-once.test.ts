import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { demoSlides } from '@prompttoppt/theme/morph-templates'
import type { Presentation } from '@prompttoppt/validation'
import { mediaOnce } from './media-once.ts'
import { buildPptx } from './pptx.ts'
import sharp from 'sharp'

const rel = (...t: string[]) => strToU8(`<Relationships>${t.map((x, i) => `<Relationship Id="rId${i + 1}" Target="${x}"/>`).join('')}</Relationships>`)
const targets = (f: Record<string, Uint8Array>) => Object.entries(f).filter(([p]) => p.endsWith('.rels')).flatMap(([, b]) => [...strFromU8(b).matchAll(/Target="[^"]*\/media\/([^"]+)"/g)].map((m) => m[1]!))

describe('every picture is in the PowerPoint file once', () => {
  it('drops the copies, keeps one, and every link still leads to a picture with the same bytes', () => {
    const a = strToU8('picture A'), b = strToU8('picture B')
    const file = Buffer.from(zipSync({
      'ppt/media/image-1-1.png': a, 'ppt/media/image-2-1.png': a, 'ppt/media/image-2-2.png': b, 'ppt/media/image-3-1.jpg': a,
      'ppt/slides/_rels/slide1.xml.rels': rel('../media/image-1-1.png'), 'ppt/slides/_rels/slide2.xml.rels': rel('../media/image-2-1.png', '../media/image-2-2.png', '../slideLayouts/slideLayout1.xml'), 'ppt/slides/_rels/slide3.xml.rels': rel('../media/image-3-1.jpg'),
    }))
    const out = unzipSync(new Uint8Array(mediaOnce(file)))
    expect(Object.keys(out).filter((p) => p.startsWith('ppt/media/')).sort()).toEqual(['ppt/media/image-1-1.png', 'ppt/media/image-2-2.png', 'ppt/media/image-3-1.jpg'])
    expect(targets(out)).toEqual(['image-1-1.png', 'image-1-1.png', 'image-2-2.png', 'image-3-1.jpg'])
    expect(strFromU8(out['ppt/slides/_rels/slide2.xml.rels']!)).toContain('../slideLayouts/slideLayout1.xml')
  })
  it('leaves a file with no copies exactly as it is', () => {
    const file = Buffer.from(zipSync({ 'ppt/media/image-1-1.png': strToU8('one'), 'ppt/slides/_rels/slide1.xml.rels': rel('../media/image-1-1.png') }))
    expect(mediaOnce(file)).toBe(file)
  })
  it('a Morph deck, whose pictures are on many slides, is saved with no picture twice and no broken link', async () => {
    const d = demoSlides('mkt-creator', 'https://example.test')
    const doc: Presentation = { schemaVersion: 1, id: 'p', title: 'T', aspectRatio: '16:9', language: 'en', theme: d.theme, sources: [], slides: d.slides.slice(0, 4) }
    const shade = (u: string) => [...u].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7)
    const load = async (u: string) => { const n = shade(u); const png = await sharp({ create: { width: 40, height: 30, channels: 3, background: { r: n & 255, g: (n >> 8) & 255, b: (n >> 16) & 255 } } }).png().toBuffer(); return { data: `image/png;base64,${png.toString('base64')}`, w: 40, h: 30 } }
    const out = unzipSync(new Uint8Array(await buildPptx(doc, load)))
    const media = Object.entries(out).filter(([p]) => p.startsWith('ppt/media/') && !p.endsWith('/')).map(([, b]) => Buffer.from(b).toString('base64'))
    const links = targets(out)
    expect(links.length).toBeGreaterThan(media.length)
    expect(new Set(media).size).toBe(media.length)
    for (const n of links) expect(out[`ppt/media/${n}`], n).toBeDefined()
  }, 60_000)
})
