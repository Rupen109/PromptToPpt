import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import type { TextRequest } from '@prompttoppt/ai'
import { normaliseDesignPlan, placeIntoDesign, getTheme, type DesignPlan } from '@prompttoppt/theme'
import type { Slide } from '@prompttoppt/validation'
import { mockRespond } from '../ai/mock-model.ts'
import { coloursOfPixels, designColours, type RawPicture } from './design-pixels.ts'
import { designVisionOutput, planFromVision, readDesignPlan, type GatewayRun } from './design-vision.ts'

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number]
/** a slide picture drawn pixel by pixel: a cream ground, a navy band on top, dark text lines on the left, an orange card with white text lines on the right */
function slidePicture(width: number, height: number): RawPicture {
  const data = new Uint8Array(width * height * 3)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const fx = x / width, fy = y / height
    let c = '#F4F1EA'
    if (fy < 0.1) c = '#1F2A44'
    else if (fx >= 0.55 && fx < 0.95 && fy >= 0.3 && fy < 0.9) c = Math.floor(fy * 40) % 3 === 0 && fx > 0.6 && fx < 0.9 ? '#FFFFFF' : '#E8603C'
    else if (fx >= 0.06 && fx < 0.45 && fy >= 0.3 && fy < 0.85 && Math.floor(fy * 40) % 3 === 0) c = '#222222'
    data.set(rgb(c), (y * width + x) * 3)
  }
  return { width, height, data }
}
const plan: DesignPlan = normaliseDesignPlan({ background: { kind: 'color' }, regions: [
  { role: 'shape', x: 0, y: 0, w: 1, h: 0.1, shape: 'rect', order: 0 },
  { role: 'bullets', x: 0.06, y: 0.3, w: 0.39, h: 0.55, order: 1 },
  { role: 'shape', x: 0.55, y: 0.3, w: 0.4, h: 0.6, shape: 'rounded', order: 2 },
  { role: 'body', x: 0.58, y: 0.33, w: 0.34, h: 0.54, order: 3 },
] })
const near = (a: string | undefined, b: string, tol = 12) => !!a && rgb(a).every((v, i) => Math.abs(v - rgb(b)[i]!) <= tol)

describe('copy a design: the colours come from the picture\'s pixels', () => {
  it('the background, the band, the card and the inks, from raw pixels; text straight on the ground gets no box of its own', () => {
    const c = coloursOfPixels(slidePicture(192, 108), plan)
    expect(c.background?.from).toBe('#F4F1EA')
    expect(c.regions?.[0]?.fill).toBe('#1F2A44')
    // the left list sits on the ground: no fill, dark ink
    expect(c.regions?.[1]?.fill).toBeUndefined()
    expect(c.regions?.[1]?.ink).toBe('#222222')
    // the card is a shape; the text area on it has the card's colour as its own (it differs from the ground around the card) and white letters
    expect(c.regions?.[2]?.fill).toBe('#E8603C')
    expect(c.regions?.[3]?.ink).toBe('#FFFFFF')
  })

  it('a box drawn tightly around bold letters (a kicker) is text on the ground: its ink is the letters\' colour and it gets NO panel of its own', () => {
    const width = 200, height = 100, data = new Uint8Array(width * height * 3)
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const fx = x / width, fy = y / height
      // orange letter strokes cover about 45 % of the box from (0.05, 0.1) to (0.3, 0.16)
      const inBox = fx >= 0.05 && fx < 0.3 && fy >= 0.1 && fy < 0.16
      data.set(rgb(inBox && x % 9 < 4 ? '#E8603C' : '#F4F1EA'), (y * width + x) * 3)
    }
    const kicker = normaliseDesignPlan({ background: { kind: 'color' }, regions: [{ role: 'title', x: 0.05, y: 0.1, w: 0.25, h: 0.06, size: 'm', order: 0 }] })
    const c = coloursOfPixels({ width, height, data }, kicker)
    expect(c.regions?.[0]?.fill).toBeUndefined()
    expect(near(c.regions?.[0]?.ink, '#E8603C')).toBe(true)
  })
  it('thin letters blurred into their ground (one in-between colour over the whole box) are still not a panel', () => {
    const width = 200, height = 100, data = new Uint8Array(width * height * 3)
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const fx = x / width, fy = y / height
      const inBox = fx >= 0.05 && fx < 0.3 && fy >= 0.1 && fy < 0.16
      // the box is mostly the blend of the dark green ground and gold letters; a few letter pixels keep the gold
      data.set(rgb(!inBox ? '#0F3D3E' : x % 11 === 0 ? '#E2B44B' : '#3B5644'), (y * width + x) * 3)
    }
    const kicker = normaliseDesignPlan({ background: { kind: 'color' }, regions: [{ role: 'caption', x: 0.05, y: 0.1, w: 0.25, h: 0.06, size: 'xs', order: 0 }] })
    expect(coloursOfPixels({ width, height, data }, kicker).regions?.[0]?.fill).toBeUndefined()
  })
  it('reads a real PNG and JPEG through sharp (resized), and bytes that are not a picture give null', async () => {
    const raw = slidePicture(640, 360)
    const png = await sharp(Buffer.from(raw.data), { raw: { width: 640, height: 360, channels: 3 } }).png().toBuffer()
    const c = await designColours(png, plan)
    expect(near(c?.background?.from, '#F4F1EA'), String(c?.background?.from)).toBe(true)
    expect(near(c?.regions?.[0]?.fill, '#1F2A44')).toBe(true)
    expect(near(c?.regions?.[2]?.fill, '#E8603C')).toBe(true)
    const jpg = await sharp(Buffer.from(raw.data), { raw: { width: 640, height: 360, channels: 3 } }).jpeg({ quality: 92 }).toBuffer()
    expect(near((await designColours(jpg, plan))?.regions?.[0]?.fill, '#1F2A44', 20)).toBe(true)
    expect(await designColours(new TextEncoder().encode('not a picture'), plan)).toBeNull()
  })

  it('a gradient background gives its two ends along the plan\'s angle', () => {
    const w = 120, h = 60, data = new Uint8Array(w * h * 3)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.set(x < w / 2 ? rgb('#102040') : rgb('#4080C0'), (y * w + x) * 3)
    const c = coloursOfPixels({ width: w, height: h, data }, { background: { kind: 'gradient', angle: 90 }, regions: [] })
    expect(c.background).toEqual({ from: '#102040', to: '#4080C0' })
  })
})

describe('copy a design: the vision answer becomes a plan', () => {
  // the gateway, played by the mock model (the same answer the API tests get): the reply is parsed and validated against the call's own schema
  const run: GatewayRun = async (input) => {
    expect(input.requestType).toBe('assist_design')
    expect(input.images).toHaveLength(1)
    expect(input.system).not.toMatch(/<user_request>/)
    return input.schema.parse(JSON.parse(mockRespond({ system: input.system, prompt: input.prompt } as TextRequest)))
  }

  it('reads the mock two-column answer into a normalised plan, and the slide is placed into it with the picture\'s colours', async () => {
    const read = await readDesignPlan(run, { mime: 'image/png', bytes: new Uint8Array([1]) })
    if (!read || read === 'not_a_slide') throw new Error('expected a plan')
    const p = read
    expect(p!.regions.map((r) => r.role)).toEqual(['shape', 'title', 'bullets', 'bullets', 'caption'])
    expect(p!.regions[2]).toMatchObject({ x: 0.06, y: 0.28, w: 0.42, h: 0.58 })
    const raw = slidePicture(192, 108)
    const colours = coloursOfPixels(raw, p!)
    const slide = { id: 's', layoutId: 'blank', manual: true, locked: false, speakerNotes: '', sources: [], validation: { status: 'passed', issues: [] }, elements: [
      { id: 't', type: 'text', role: 'title', x: 96, y: 60, width: 1500, height: 120, rotation: 0, locked: false, zIndex: 1, opacity: 1, fontSize: 60, align: 'left', color: 'textPrimary', valign: 'top', bullet: '•', paragraphs: [{ runs: [{ text: 'Two sides of the plan' }] }] },
      { id: 'b', type: 'text', role: 'body', x: 96, y: 260, width: 1500, height: 600, rotation: 0, locked: false, zIndex: 2, opacity: 1, fontSize: 32, align: 'left', color: 'textPrimary', valign: 'top', bullet: '•', paragraphs: ['Grow sales', 'Cut costs', 'Hire well', 'Ship faster'].map((t) => ({ runs: [{ text: t }], list: 'bullet' })) },
    ] } as unknown as Slide
    const r = placeIntoDesign({ slide, plan: p!, colours, theme: getTheme('cobalt'), aspect: '16:9' })
    expect(r.refused).toBeUndefined()
    expect(r.background).toEqual({ type: 'color', value: '#F4F1EA' })
    expect(r.elements.filter((e) => e.type === 'text')).toHaveLength(3)
  })

  it('boxes are turned into fractions safely: swapped corners fixed, a box with no width dropped, too many regions refused by the schema', () => {
    const p = planFromVision({ background: { kind: 'color' }, regions: [
      { role: 'title', box_2d: [220, 940, 80, 60] },
      { role: 'picture', box_2d: [100, 500, 900, 500] },
    ] })
    expect(p.regions).toHaveLength(1)
    expect(p.regions[0]).toMatchObject({ role: 'title', x: 0.06, y: 0.08, w: 0.88, h: 0.14 })
    expect(designVisionOutput.safeParse({ background: { kind: 'color' }, regions: Array.from({ length: 40 }, () => ({ role: 'body', box_2d: [0, 0, 10, 10] })) }).success).toBe(false)
  })
})

describe('copy a design: a picture that is not a slide, and a slide inside a photo', () => {
  it('"not a slide" (a product photo): no plan, said by the caller; nothing is guessed', async () => {
    const run: GatewayRun = async (input) => input.schema.parse({ slide: false, regions: [] })
    expect(await readDesignPlan(run, { mime: 'image/png', bytes: new Uint8Array([1]) })).toBe('not_a_slide')
  })
  it('a phone photo of a slide: the areas become fractions of the SLIDE inside the photo, and the colours are read inside it only', () => {
    // the slide is the box from (0.2, 0.1) to (0.8, 0.7) of the photo; its title sits at its top-left quarter
    const p = planFromVision({ slide: true, slide_box: [100, 200, 700, 800], background: { kind: 'color' }, regions: [{ role: 'title', box_2d: [160, 260, 280, 560], size: 'l' }] })
    expect(p.crop).toEqual({ x: 0.2, y: 0.1, w: 0.6, h: 0.6 })
    expect(p.regions[0]).toMatchObject({ role: 'title', x: 0.1, y: 0.1, w: 0.5, h: 0.2 })
    // a box that is nearly the whole picture is no crop at all
    expect(planFromVision({ slide: true, slide_box: [0, 0, 1000, 1000], background: { kind: 'color' }, regions: [{ role: 'title', box_2d: [100, 100, 200, 600] }] }).crop).toBeUndefined()
  })
})

