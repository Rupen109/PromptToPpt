import { authored, rect } from '../author'
import type { ObjDef, Place } from '../author'

/**
 * Collection Drop: a streetwear launch in black, bone and one signal red. Six black slats stand in front of the cover photograph like a shutter and open to reveal it, while the two giant words of
 * the collection slide apart to either side of the model. The looks are full-height strips that trade width like an accordion, shrink to thumbnails, then fan out like a hand of cards. The slats
 * come back as the rules of the price list and as the bars of the sales plan, and a red block swells from a small mark until it is the whole slide for the date. Original choreography for SlidesDone.
 */
const C = { black: '#0A0A0B', bone: '#F4F0E8', mute: '#ABA59D', red: '#FF4326', coal: '#2B2929' }
type Txt = Extract<ObjDef, { kind: 'text' }>
const T = (px: number, o: Partial<Txt> = {}): ObjDef => ({ kind: 'text', text: '', px, weight: 500, color: C.bone, lh: 1.42, ...o })
const B = (px: number, o: Partial<Txt> = {}): ObjDef => T(px, { face: 'heading', weight: 400, caps: true, lh: 0.95, ...o })
const X = (x: number, y: number, w: number, h: number, text: string, o: Partial<Place> = {}): Place => ({ ...rect(x, y, w, h), text, ...o })
const pic = (id: string, alt: string, park: 'l' | 'r' | 't' | 'b'): ObjDef => ({ kind: 'image', art: `launch-drop-${id}.webp`, alt, fit: 'cover', park })
const HEAD = { brand: rect(80, 48, 420, 32), page: rect(1240, 48, 600, 32), mark: rect(40, 54, 14, 14) }
/** a giant word keeps one box shape at every size, so it scales cleanly */
const word = (x: number, y: number, px: number, text: string): Place => ({ ...rect(x, y, 2.3 * px, px), px, text })
/** six slats over the photograph, each covering `w` of its 320 px, from the left or the right of its cell */
const shutter = (w: number, side: 'l' | 'r' = 'l', a = 1): Record<string, Place> => Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [`slat${i + 1}`, rect(i * 320 + (side === 'l' ? 0 : 320 - w), 0, w, 1080, { fill: C.black, a })]))
const L = [1, 2, 3, 4, 5]
/** the accordion: look `open` is wide with an empty panel to its right, the rest are narrow strips */
const accordion = (open: number): Record<string, Place> => {
  let x = 0
  return Object.fromEntries(L.map((n) => { const w = n === open ? 780 : 146, p = rect(x, 110, w, 970); x += w + 4 + (n === open ? 552 : 0); return [`look${n}`, p] }))
}
const panel = (x: number, no: string, name: string, items: string[], price: string): Record<string, Place> => ({
  kick: X(x, 210, 440, 40, `Look ${no}`), title: X(x, 260, 460, 220, name, { px: 112 }),
  item1: X(x, 540, 440, 44, items[0]!, { px: 30 }), item2: X(x, 600, 440, 44, items[1]!, { px: 30 }), item3: X(x, 660, 440, 44, items[2]!, { px: 30 }), price: X(x, 800, 440, 120, price, { px: 120 }),
})
const thumbs: Record<string, Place> = Object.fromEntries(L.map((n, i) => [`look${n}`, rect(80 + i * 112, 870, 100, 130)]))
const RANGE: [string, string][] = [['Signal hoodie', '140'], ['Yard overshirt', '165'], ['Wide seam jean', '150'], ['Late bus parka', '290'], ['Corner shirt', '110']]
const SELL = [560, 400, 300, 220, 170, 130]

const objects: Record<string, ObjDef> = {
  cloth: pic('cloth', 'Folds of heavy black cotton cloth', 'l'), hero: pic('hero', 'A person in a plain orange-red hoodie, head down, against black tiles', 'r'), profile: pic('profile', 'A person in an orange-red hoodie seen from the side in the dark', 'r'),
  hood: pic('hood', 'Close view of an orange-red hood in low light', 'l'), rail: pic('rail', 'Clothes on a dark wardrobe rail with one shirt caught by warm light', 'r'), stitch: pic('stitch', 'Close view of a double seam on dark denim', 'r'),
  look1: pic('look1', 'A model in an open utility shirt and dark trousers under warm light', 'b'), look2: pic('look2', 'A man in a pale shirt and wide trousers beside a red door', 't'), look3: pic('look3', 'A model in a cream overshirt and washed wide denim on an orange-lit floor', 'b'),
  look4: pic('look4', 'A man in a dark hooded parka and sunglasses at night', 't'), look5: pic('look5', 'A man in a dark hoodie against a deep red wall', 'b'),
  dim: { kind: 'shape', fill: C.black }, ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => [`slat${n}`, { kind: 'shape', fill: C.black } as ObjDef])), mark: { kind: 'shape', fill: C.red },
  brand: T(22, { text: 'Kessel Row', weight: 700 }), page: T(22, { text: 'Collection 01  ·  Sample deck', align: 'r', color: C.mute }),
  word1: B(440, { lh: 1 }), word2: B(440, { lh: 1 }), kick: T(28, { weight: 700, color: C.red }), title: B(150), body: T(32, { color: C.mute }), when: T(34, { weight: 600 }), where: T(34, { weight: 600, align: 'r' }),
  ...Object.fromEntries([1, 2, 3, 4, 5].flatMap((n) => [[`num${n}`, B(110, { lh: 1 })], [`name${n}`, T(28, { weight: 600 })], [`item${n}`, T(40, { weight: 500 })], [`cost${n}`, B(56, { align: 'r', lh: 1 })]])),
  price: B(120, { color: C.red, lh: 1 }), detail: T(30, { color: C.bone }),
  ...Object.fromEntries([1, 2, 3].flatMap((n) => [[`spec${n}`, B(130, { lh: 1 })], [`text${n}`, T(30, { color: C.mute })]])),
  date: B(560, { color: C.black, lh: 1 }), time: T(44, { weight: 700, color: C.black }), note: T(32, { weight: 500, color: C.black }),
  ticker: B(76, { color: C.black, lh: 1, text: Array.from({ length: 12 }, () => 'Set an alarm').join('  •  ') }),
  ...Object.fromEntries([1, 2, 3, 4, 5, 6].flatMap((n) => [[`val${n}`, B(56, { lh: 1 })], [`hour${n}`, T(26, { weight: 600, color: C.mute })]])),
}

export const LAUNCH_DROP = authored({
  id: 'launch-drop', category: 'launch', addedOn: '2026-12-24', fillPictures: ['hero', 'profile', 'hood', 'look1', 'look2', 'look3', 'look4', 'look5', 'rail'],
  swap: { pictures: ['hero', 'profile', 'hood', 'look1', 'look2', 'look3', 'look4', 'look5', 'rail'], hide: ['cloth', 'stitch'], dropScenes: ['s7'], radius: 0 },
  name: 'Collection Drop', tagline: 'A shutter opens on the new collection',
  description: 'A dark, editorial launch for a fashion or streetwear collection: a shutter that opens on the cover photograph, looks that trade width like an accordion, a price list, a full red date slide and a first-night sales plan.',
  audience: 'Fashion and streetwear brands, designers, shops and their marketing teams who present a new collection, capsule or limited drop to buyers, press, partners or the team.',
  topics: ['fashion', 'streetwear', 'clothing', 'apparel', 'collection launch', 'capsule collection', 'limited drop', 'product drop', 'lookbook', 'fashion brand', 'new season', 'collaboration', 'fashion marketing', 'merch'],
  fonts: { heading: 'Bebas Neue', body: 'Work Sans' }, background: C.black,
  colors: { background: C.black, surface: '#1C1B1C', textPrimary: C.bone, textSecondary: C.mute, primary: C.red, secondary: '#7A736B', accent: C.red, onPrimary: C.black },
}, {
  objects,
  scenes: [
    { id: 's1', title: 'Cover', purpose: 'The opening: six black slats stand like a half-closed shutter in front of the model, with the two giant words of the collection across them.', place: { ...HEAD, hero: rect(0, 0, 1920, 1080), dim: rect(0, 0, 1920, 1080, { a: 0.3 }), ...shutter(170),
      word1: word(80, 320, 460, 'Night'), word2: word(1000, 320, 460, 'Shift'), when: X(80, 960, 900, 50, 'Drops 14 November at 20:00'), where: X(1140, 960, 700, 50, 'Ten pieces, one night') } },
    { id: 's2', title: 'Reveal', purpose: 'The shutter opens to nothing and the two words slide apart to either side of the model, who fills the middle.', place: { ...HEAD, hero: rect(-60, -34, 2040, 1148), dim: rect(0, 0, 1920, 1080, { a: 0.12 }), ...shutter(4, 'l', 0),
      word1: word(80, 740, 300, 'Night'), word2: word(1290, 740, 300, 'Shift'), title: X(80, 190, 560, 220, 'For the hours\nafter ten', { px: 104 }), body: X(1380, 200, 470, 190, 'Our first collection, made for bar staff, bus drivers, dancers and everyone awake.', { color: C.bone }) } },
    { id: 's3', title: 'The idea', purpose: 'The full photograph narrows to a tall window on the right and the idea behind the collection takes the space it leaves.', place: { ...HEAD, hero: rect(1160, 110, 760, 970), dim: rect(1160, 110, 760, 970, { a: 0 }),
      kick: X(80, 230, 700, 40, 'The idea'), title: X(80, 290, 1040, 440, 'Clothes for people\nwho start when\nthe city stops', { px: 150 }), body: X(80, 780, 900, 150, 'Warm enough for the walk home. Plain enough for work. Bright in one place only, so your friends can find you.') } },
    { id: 's4', title: 'Five looks', purpose: 'The window splits into five full-height strips that drop in from above and below, one for each look, with a number and a name.', place: { ...HEAD, hero: rect(1920, 0, 300, 1080, { a: 0 }), ...Object.fromEntries(L.map((n, i) => [`look${n}`, rect(i * 385, 260, 380, 820)])), dim: rect(0, 760, 1920, 320, { a: 0.42 }),
      title: X(80, 126, 900, 110, 'Five looks', { px: 110 }), ...Object.assign({}, ...['The late shift', 'Stage door', 'Loading bay', 'Last bus', 'Basement'].map((t, i) => ({ [`num${i + 1}`]: X(40 + i * 385, 826, 300, 110, `0${i + 1}`), [`name${i + 1}`]: X(40 + i * 385, 950, 310, 44, t) }))) } },
    { id: 's5', title: 'Look one', purpose: 'The first strip swells and the others squeeze to slivers; its pieces and price stand in the gap that opens.', place: { ...HEAD, ...accordion(1), ...panel(836, '01', 'The late\nshift', ['Open utility shirt', 'Ribbed vest', 'Straight work trouser'], '€345') } },
    { id: 's6', title: 'Look three', purpose: 'The accordion shifts along: the first strip closes, the third opens and the panel follows it to the right.', place: { ...HEAD, ...accordion(3), ...panel(1136, '03', 'Loading\nbay', ['Yard overshirt', 'Cut-out tee', 'Wide seam jean'], '€365') } },
    { id: 's7', title: 'Fabric', purpose: 'The strips shrink to a row of thumbnails, a close view of a seam slides in and three facts about the cloth stack on the left.', place: { ...HEAD, cloth: rect(0, 0, 1920, 1080), dim: rect(0, 0, 1920, 1080, { a: 0.45 }), stitch: rect(1100, 0, 820, 1080), ...thumbs,
      kick: X(80, 150, 700, 40, 'Fabric and make'), spec1: X(80, 220, 420, 130, '480 g'), text1: X(500, 244, 540, 90, 'heavy brushed cotton in every hoodie'), spec2: X(80, 420, 420, 130, '2 rows'), text2: X(500, 444, 540, 90, 'of stitching on every seam that takes weight'), spec3: X(80, 620, 420, 130, '1 mill'), text3: X(500, 644, 540, 90, 'weaves, dyes and cuts the whole collection') } },
    { id: 's8', title: 'The key piece', purpose: 'One piece takes the whole slide: the red hoodie from the side, its name on the left and the price on the right.', place: { ...HEAD, profile: rect(0, 0, 1920, 1080), dim: rect(0, 0, 1920, 1080, { a: 0.15 }), kick: X(80, 330, 560, 40, 'The key piece'), title: X(80, 386, 620, 420, 'Signal\nhoodie', { px: 220 }),
      price: X(1480, 386, 380, 180, '€140', { px: 180 }), detail: X(1480, 580, 370, 220, 'One colour. No logo outside, only a number inside the hood.') } },
    { id: 's9', title: 'Range and prices', purpose: 'The looks fan out like a hand of cards on the right while the slats return as thin rules between the five prices.', place: { ...HEAD, dim: rect(0, 0, 1920, 1080, { a: 0 }), title: X(80, 150, 900, 130, 'The range', { px: 130 }), kick: X(80, 296, 900, 40, 'Five of the ten pieces, sample prices in euros'),
      ...Object.fromEntries(L.map((n, i) => { const d = i - 2; return [`look${n}`, rect(1308 + d * 160, 330 + d * d * 20, 270, 480, { rot: d * 5 })] })),
      ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [`slat${i + 1}`, rect(80, 380 + i * 112, 820, 2, { fill: '#5A5552' })])),
      ...Object.assign({}, ...RANGE.map(([a, b], i) => ({ [`item${i + 1}`]: X(80, 408 + i * 112, 600, 58, a, { px: 40 }), [`cost${i + 1}`]: X(700, 408 + i * 112, 200, 60, b) }))) } },
    { id: 's10', title: 'The date', purpose: 'The small red mark swells until it is the whole slide; the date is as big as it can be, with a line of alarms running underneath.', place: { ...HEAD, mark: rect(0, 0, 1920, 1080), brand: rect(80, 48, 420, 32, { color: C.black }), page: rect(1240, 48, 600, 32, { color: C.black }),
      date: X(80, 170, 1400, 560, '14 Nov'), time: X(1460, 330, 400, 130, '20:00 online,\n20:30 in store'), note: X(1460, 490, 380, 190, 'Members get the link one hour early. There is no second run.'), ticker: rect(-120, 890, 5200, 80) } },
    { id: 's11', title: 'Where to buy', purpose: 'The red shrinks to a bar between a dark clothes rail and three ways to buy.', place: { ...HEAD, mark: rect(1000, 0, 14, 1080), rail: rect(1014, 0, 906, 1080), title: X(80, 160, 860, 130, 'Three ways in', { px: 130 }), ticker: rect(-900, 1120, 5200, 80, { a: 0 }),
      ...Object.assign({}, ...([['Members', 'The private link opens at 19:00. Two pieces each.'], ['Online', 'Open to everyone at 20:00, shipped the next morning.'], ['Store', 'Kessel Row 12 from 20:30, first come, first served.']] as const).map(([a, b], i) => ({ [`spec${i + 1}`]: X(80, 370 + i * 205, 820, 72, a, { px: 72 }), [`text${i + 1}`]: X(80, 450 + i * 205, 820, 50, b) }))) } },
    { id: 's12', title: 'First-night plan', purpose: 'The slats stand up as six bars, one for each hour of the first night, with the first hour in red.', place: { ...HEAD, mark: rect(80, 1000, 1760, 6), title: X(80, 150, 1100, 130, 'The first six hours', { px: 130 }), kick: X(80, 296, 900, 40, 'Pieces sold per hour, sample plan'), body: X(1240, 170, 600, 190, 'Half the run should be gone by 22:00. If it is not, the second film goes out at 22:30.'),
      ...Object.assign({}, ...SELL.map((h, i) => ({ [`slat${i + 1}`]: rect(80 + i * 298, 940 - h, 270, h, { fill: i ? C.coal : C.red }), [`val${i + 1}`]: X(108 + i * 298, 940 - h + 24, 200, 58, String([420, 300, 225, 165, 125, 95][i]), { color: i ? C.bone : C.black }), [`hour${i + 1}`]: X(80 + i * 298, 954, 200, 38, `${String((20 + i) % 24).padStart(2, '0')}:00`) }))) } },
    { id: 's13', title: 'Closing', purpose: 'The bars grow back into the shutter, half closed over the hood, and the two giant words slide together again above the call to set an alarm.', place: { ...HEAD, hood: rect(0, 0, 1920, 1080), dim: rect(0, 0, 1920, 1080, { a: 0.3 }), ...shutter(170, 'r'),
      word1: word(80, 320, 460, 'Night'), word2: word(1000, 320, 460, 'Shift'), when: X(80, 960, 900, 50, '14 November, 20:00. Set an alarm.'), where: X(1140, 960, 700, 50, 'kesselrow.example') } },
  ],
})
