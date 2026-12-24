import { authored, rect } from '../author'
import type { ObjDef, Place } from '../author'

/**
 * Beauty Launch: a skincare range presented as one slow morning. Every photograph is a capsule window, the shape of the bottles themselves: a small capsule swells until it is the whole scene and
 * shrinks back to a window. A soft sun travels a low arc across the deck, from dawn on the cover to evening on the last slide. Four drops of colour are the ingredients, then the numbered steps of
 * the routine, then stretch into labels, stand up as the columns of the trial and lie down as the launch calendar. Original choreography for SlidesDone.
 */
const C = { paper: '#FCF3EC', ink: '#3A211B', mute: '#725A51', clay: '#9A4630', white: '#FFFFFF' }
const DROP = ['#F3DCAE', '#E7A98D', '#D3D2A6', '#EFC2BA']
type Txt = Extract<ObjDef, { kind: 'text' }>
const T = (px: number, o: Partial<Txt> = {}): ObjDef => ({ kind: 'text', text: '', px, weight: 400, color: C.mute, lh: 1.48, ...o })
const F = (px: number, o: Partial<Txt> = {}): ObjDef => T(px, { face: 'heading', color: C.ink, lh: 1.08, spc: -px * 0.018, ...o })
const X = (x: number, y: number, w: number, h: number, text: string, o: Partial<Place> = {}): Place => ({ ...rect(x, y, w, h), text, ...o })
/** a capsule: a box with fully rounded ends (a circle when it is square). One radius for every size: it is held to half the short side, so the ends stay round while the box changes size */
const cap = (x: number, y: number, w: number, h: number, o: Partial<Place> = {}): Place => rect(x, y, w, h, { radius: 400, ...o })
const sun = (cx: number, cy: number, d: number, a = 1): Record<string, Place> => ({ sun: rect(cx - d / 2, cy - d / 2, d, d, { a }) })
const drops = (f: (i: number) => Place): Record<string, Place> => Object.fromEntries([0, 1, 2, 3].map((i) => [`drop${i + 1}`, f(i)]))
const HEAD = { brand: rect(80, 52, 420, 32), page: rect(1240, 52, 600, 32) }
const pic = (id: string, alt: string, park: 'l' | 'r' | 't' | 'b'): ObjDef => ({ kind: 'image', art: `launch-glow-${id}.webp`, alt, fit: 'cover', radius: 200, park })

const objects: Record<string, ObjDef> = {
  petals: pic('petals', 'Pale peony petals in soft light', 't'), texture: pic('texture', 'Swatches of gel, cream and serum on a peach surface', 'b'), veil: { kind: 'shape', fill: C.paper },
  sun: { kind: 'shape', shape: 'ellipse', gradient: { from: '#FBDDB0', to: '#F2AE94', angle: 150 } },
  profile: pic('profile', 'A woman with curly hair in profile against white cloth in daylight', 'l'), smile: pic('smile', 'A laughing woman with a touch of cream on her cheek', 'r'), face: pic('face', 'A woman smoothing cream onto her cheek', 'r'), cream: pic('cream', 'Whipped peach cream in soft folds', 'r'),
  tube: pic('tube', 'Two plain white skincare tubes on a peach step', 'l'), jars: pic('jars', 'Plain blush pink cosmetic jars stacked on a warm brown stage', 'r'), serum: pic('serum', 'An unlabelled glass dropper bottle with amber serum on a clay background', 'r'),
  card: { kind: 'shape', fill: C.paper, radius: 60, park: 'l' }, ...Object.fromEntries(DROP.map((fill, i) => [`drop${i + 1}`, { kind: 'shape', fill, park: 'b' } as ObjDef])),
  brand: T(24, { text: 'Fenn & Dew', weight: 700, color: C.ink }), page: T(22, { text: 'Morning Veil launch  ·  Sample deck', align: 'r' }),
  kick: T(26, { weight: 700, color: C.clay }), title: F(84), titleC: F(80, { align: 'ctr' }), titleB: F(142), bodyB: T(33), body: T(33), bodyC: T(32, { align: 'ctr' }), contact: T(30, { weight: 600, color: C.ink }),
  quote: F(60, { lh: 1.22 }), note: T(26),
  ...Object.fromEntries([1, 2, 3].flatMap((n) => [[`nameC${n}`, F(42, { align: 'ctr', spc: 0 })], [`textC${n}`, T(28, { align: 'ctr' })], [`price${n}`, F(60, { align: 'ctr', color: C.clay })]])),
  ...Object.fromEntries([1, 2, 3, 4].flatMap((n) => [[`head${n}`, F(40, { spc: 0, lh: 1.15 })], [`text${n}`, T(28)], [`label${n}`, T(28, { weight: 600, color: C.ink, lh: 1.3 })], [`stat${n}`, F(72, { align: 'ctr' })], [`time${n}`, T(28, { weight: 700, color: C.clay })]])),
}
const MONTH = 280, MX = 520
const PLAN: [number, number, string, string][] = [[0, 1.3, 'Quiet weeks', 'Texture films, no name yet'], [1, 1.2, 'First look', 'Samples to 200 editors'], [2, 1.2, 'Launch', 'Online and in 40 shops'], [2.7, 1.6, 'Stay', 'Refills and morning club']]

export const LAUNCH_GLOW = authored({
  id: 'launch-glow', category: 'launch', addedOn: '2026-12-24', fillPictures: ['serum', 'tube', 'jars', 'texture', 'cream', 'face', 'smile'],
  swap: { pictures: ['serum', 'tube', 'jars', 'cream', 'face', 'smile', 'texture'], hide: [], dropScenes: ['s5'], radius: 120 },
  name: 'Beauty Launch', tagline: 'A product range told as one slow morning',
  description: 'A light, calm launch deck for skincare and beauty: capsule windows that swell into full scenes, a soft sun that crosses the deck from dawn to evening, and four drops of colour that become ingredients, steps, a trial chart and the calendar.',
  audience: 'Skincare, cosmetics, fragrance and wellness brands who present a new product or range to shops, press, investors or their own team, with the range, texture, routine, trial, plan and prices.',
  topics: ['beauty', 'skincare', 'skin care', 'cosmetics', 'makeup', 'serum', 'face cream', 'fragrance', 'perfume', 'beauty launch', 'beauty brand', 'self care', 'spa', 'wellness product'],
  fonts: { heading: 'Fraunces', body: 'DM Sans' }, background: C.paper,
  colors: { background: C.paper, surface: '#FFFFFF', textPrimary: C.ink, textSecondary: C.mute, primary: C.clay, secondary: '#E7A98D', accent: '#F3DCAE', onPrimary: '#FFFFFF' },
}, {
  objects,
  scenes: [
    { id: 's1', title: 'Cover', purpose: 'Dawn: the name of the range on the left, the serum in a tall capsule window on the right and a soft sun rising behind it.', place: { ...HEAD, ...sun(1150, 710, 580), serum: cap(1250, 90, 560, 900), petals: cap(1010, 100, 170, 330),
      title: X(80, 300, 900, 450, 'Morning\nVeil', { px: 200 }), body: X(80, 790, 780, 100, 'A three-step range for people who like their mornings slow.') } },
    { id: 's2', title: 'The feeling', purpose: 'The small petal capsule swells until it fills the slide, the sun climbs to the top and one calm line sits in the light.', place: { ...HEAD, petals: rect(-60, -40, 2040, 1160, { radius: 0 }), veil: rect(0, 0, 1920, 1080, { a: 0.5 }), ...sun(960, 200, 260), serum: cap(870, 740, 180, 280),
      titleC: X(260, 400, 1400, 270, 'Five quiet minutes\nbefore the day begins', { px: 112 }) } },
    { id: 's3', title: 'The range', purpose: 'The petals drift away and the serum is joined by two more capsules: cleanser, serum and cream in a row, with the sun behind the middle one.', place: { ...HEAD, ...sun(960, 540, 560), titleC: X(260, 122, 1400, 96, 'Three steps, one shelf'),
      tube: cap(230, 270, 380, 540), serum: cap(770, 270, 380, 540), jars: cap(1310, 270, 380, 540), ...Object.assign({}, ...([['Soft Start', 'Cream cleanser, 100 ml'], ['Morning Veil', 'Light face serum, 30 ml'], ['Day Blanket', 'Everyday cream, 50 ml']] as const).map(([a, b], i) => ({ [`nameC${i + 1}`]: X(170 + i * 540, 846, 500, 56, a), [`textC${i + 1}`]: X(170 + i * 540, 908, 500, 46, b) }))) } },
    { id: 's4', title: 'The hero product', purpose: 'The serum\'s capsule grows to take the right half while the other two shrink to small windows at the foot of the page.', place: { ...HEAD, ...sun(1010, 250, 300), serum: cap(1080, 120, 740, 880), kick: X(80, 200, 800, 40, 'Step two: Morning Veil'), title: X(80, 252, 860, 200, 'Three drops.\nThat is the whole step.', { px: 82 }),
      body: X(80, 490, 800, 200, 'A light serum you press in with your palms. It sits well under cream and make-up, and the glass bottle can be filled again.'), tube: cap(80, 780, 130, 210), jars: cap(230, 780, 130, 210) } },
    { id: 's5', title: 'Texture', purpose: 'A close view of the textures rises to fill the whole slide and a soft card slides in with three words for how it feels.', place: { ...HEAD, page: { ...HEAD.page, color: C.ink }, texture: rect(0, 0, 1920, 1080, { radius: 0 }), card: rect(80, 130, 800, 870), ...sun(1700, 900, 240), serum: cap(1430, 600, 220, 380),
      kick: X(150, 200, 640, 40, 'Texture'), title: X(150, 250, 660, 100, 'How it feels', { px: 80 }), ...Object.assign({}, ...([['Like water', 'Thin at first, then it holds.'], ['Like silk', 'No film on your fingers.'], ['Like nothing', 'Gone before the kettle boils.']] as const).map(([a, b], i) => ({ [`head${i + 1}`]: X(150, 420 + i * 178, 660, 54, a), [`text${i + 1}`]: X(150, 480 + i * 178, 660, 48, b) }))) } },
    { id: 's6', title: 'Ingredients', purpose: 'The slide clears to paper and four large drops of colour settle in a row, one for each main ingredient, under a capsule of whipped cream.', place: { ...HEAD, ...sun(1240, 230, 240), cream: cap(1290, 130, 550, 200), kick: X(80, 150, 800, 40, 'Ingredients'), title: X(80, 200, 1040, 110, 'Four things we can name'),
      ...drops((i) => cap(80 + i * 460, 420, 300, 300)), ...Object.assign({}, ...([['Oat milk', 'Pressed in small batches from northern oats.'], ['Rosehip oil', 'Cold pressed, with its own warm colour.'], ['Olive squalane', 'A light oil that spreads easily.'], ['Rice water', 'Left to stand for two days, then filtered.']] as const).map(([a, b], i) => ({ [`head${i + 1}`]: X(80 + i * 460, 756, 400, 54, a), [`text${i + 1}`]: X(80 + i * 460, 818, 380, 130, b) }))) } },
    { id: 's7', title: 'Routine', purpose: 'The drops shrink to the markers of a three-step morning routine and a face appears in a tall capsule on the right.', place: { ...HEAD, ...sun(1200, 860, 340), face: cap(1240, 90, 580, 900), kick: X(80, 170, 800, 40, 'Routine'), title: X(80, 220, 1000, 110, 'Done by ten past seven'),
      ...Object.fromEntries([0, 1, 2].map((i) => [`drop${i + 1}`, cap(80, 410 + i * 190, 120, 120)])), ...Object.assign({}, ...([['7:00', 'Wash with Soft Start', 'Warm water, one minute, pat dry.'], ['7:04', 'Press in Morning Veil', 'Three drops, palms flat, no rubbing.'], ['7:08', 'Finish with Day Blanket', 'A small amount, from the middle out.']] as const).map(([t, a, b], i) => ({ [`time${i + 1}`]: X(102, 448 + i * 190, 90, 44, t, { color: C.ink }), [`head${i + 1}`]: X(240, 412 + i * 190, 860, 54, a), [`text${i + 1}`]: X(240, 472 + i * 190, 860, 48, b) }))) } },
    { id: 's8', title: 'Who it is for', purpose: 'A portrait fills the left side and the drops stretch into four soft labels that describe the customer.', place: { ...HEAD, brand: rect(1000, 52, 240, 32), ...sun(900, 1010, 300), profile: rect(0, 0, 880, 1080, { radius: 0 }), kick: X(1000, 170, 800, 40, 'Who it is for'), quote: X(1000, 224, 850, 250, 'She has a full bathroom shelf\nand uses three things on it.'),
      ...drops((i) => cap(1000, 500 + i * 124, [560, 660, 620, 720][i]!, 96)), ...Object.fromEntries(['Short on time, not on care', 'Reads the back of the bottle first', 'Prefers a light, natural scent', 'Buys the refill, keeps the bottle'].map((t, i) => [`label${i + 1}`, X(1044, 530 + i * 124, 640, 40, t)])) } },
    { id: 's9', title: 'Trial', purpose: 'The labels stand up as four rounded columns of different heights: what a sample panel said after four weeks, beside a laughing face.', place: { ...HEAD, ...sun(1240, 300, 320), smile: cap(1220, 120, 620, 870), kick: X(80, 150, 900, 40, 'Trial  ·  sample panel, replace with your own'), title: X(80, 200, 1060, 190, '48 people tried it\nfor four weeks', { px: 78 }),
      ...drops((i) => { const h = [440, 410, 370, 340][i]!; return cap(80 + i * 275, 890 - h, 150, h) }), ...Object.fromEntries([44, 41, 37, 34].map((v, i) => [`stat${i + 1}`, X(80 + i * 275, 890 - v * 10 + 50, 150, 84, String(v))])), ...Object.fromEntries(['liked the feel', 'kept using it', 'liked the scent', 'would gift it'].map((t, i) => [`label${i + 1}`, X(80 + i * 275, 916, 250, 44, t)])) } },
    { id: 's10', title: 'Launch plan', purpose: 'The columns lie down as the four phases of a launch calendar and the sun becomes the marker of launch day.', place: { ...HEAD, cream: cap(1290, 130, 550, 160), kick: X(80, 150, 800, 40, 'Launch plan'), title: X(80, 200, 1100, 110, 'Four months, one sunrise'),
      ...Object.fromEntries(['February', 'March', 'April', 'May'].map((m, i) => [`time${i + 1}`, X(MX + i * MONTH, 380, 240, 44, m)])), ...sun(MX + 2 * MONTH, 757, 170),
      ...drops((i) => cap(MX + PLAN[i]![0] * MONTH, 450 + i * 130, PLAN[i]![1] * MONTH, 94)), ...Object.assign({}, ...PLAN.map((p, i) => ({ [`head${i + 1}`]: X(80, 470 + i * 130, 400, 54, p[2]), [`label${i + 1}`]: X(MX + p[0] * MONTH + (i === 3 ? -368 : p[1] * MONTH + 28), 478 + i * 130, 400, 40, p[3]) }))) } },
    { id: 's11', title: 'Prices', purpose: 'The three products return as capsules that step upwards, each with its price underneath and the sun behind the tallest.', place: { ...HEAD, ...sun(1660, 330, 440), kick: X(80, 300, 600, 40, 'Prices  ·  sample'), petals: cap(730, -360, 170, 330), title: X(80, 350, 640, 190, 'Start with one,\nor take all three', { px: 72 }), body: X(80, 570, 600, 200, 'The set costs less than the three on their own and arrives in one refill box.'),
      tube: cap(780, 420, 320, 400), serum: cap(1140, 300, 320, 520), jars: cap(1500, 180, 320, 640), ...Object.fromEntries(['€24', '€46', '€38'].map((v, i) => [`price${i + 1}`, X(780 + i * 360, 844, 320, 76, v)])), ...Object.fromEntries(['Soft Start', 'Morning Veil', 'Day Blanket'].map((v, i) => [`textC${i + 1}`, X(780 + i * 360, 924, 320, 46, v)])) } },
    { id: 's12', title: 'Closing', purpose: 'Evening: the cover in reverse, with the serum\'s capsule on the left, the petals beside it, a lower sun and the invitation on the right.', place: { ...HEAD, brand: rect(1000, 52, 240, 32), ...sun(690, 740, 540), serum: cap(110, 90, 560, 900), petals: cap(730, 100, 170, 330), titleB: X(1000, 300, 860, 320, 'See you in\nthe morning'), bodyB: X(1000, 660, 780, 100, 'Samples are ready. Tell us where to send yours.'), contact: X(1000, 860, 780, 48, 'hello@fennanddew.example') } },
  ],
})
