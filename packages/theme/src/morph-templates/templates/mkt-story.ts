import { authored, rect } from '../author'
import type { ObjDef, Place } from '../author'

/**
 * Brand Story: a brand told like a short film. Two black bars are the letterbox: they close to a slit for the opening line, settle to widescreen for the acts and open completely for the one big
 * moment in the middle. Photographs behave like shots: the slit becomes four act frames, a frame zooms until it is the scene, the cut moves on, the frames tilt into a strip of film. A playhead
 * runs along the bottom of every scene and, near the end, its line rises to become the timeline of the next chapter. Original choreography for SlidesDone.
 */
const C = { black: '#0B0A09', bone: '#F3EADC', mute: '#BDB1A0', amber: '#E8A95B' }
type Txt = Extract<ObjDef, { kind: 'text' }>
const T = (px: number, o: Partial<Txt> = {}): ObjDef => ({ kind: 'text', text: '', px, weight: 400, color: C.mute, lh: 1.45, ...o })
const D = (px: number, o: Partial<Txt> = {}): ObjDef => T(px, { weight: 500, face: 'heading', color: C.bone, lh: 1.08, spc: -px * 0.012, ...o })
const N = 13
/** the letterbox: how much is covered from the top and from the bottom */
const bars = (t: number, b: number): Record<string, Place> => ({ barT: rect(0, t - 700, 1920, 700), barB: rect(0, 1080 - b, 1920, 700) })
/** the playhead of scene n along the bottom */
const head = (n: number): Record<string, Place> => { const x = 80 + ((n - 1) / (N - 1)) * 1760; return { track: rect(80, 1034, 1760, 3, { a: 0.28 }), played: rect(80, 1034, Math.max(6, x - 80), 3), knob: rect(x - 9, 1026, 18, 18) } }
const chrome = { brand: rect(80, 48, 420, 32), page: rect(1180, 48, 660, 32) }
const S = (n: number, t: number, b: number, place: Record<string, Place>): Record<string, Place> => ({ ...bars(t, b), ...head(n), ...chrome, ...place })
const X = (x: number, y: number, w: number, h: number, text: string, o: Partial<Place> = {}): Place => ({ ...rect(x, y, w, h), text, ...o })
const pic = (id: string, alt: string, park: 'l' | 'r' | 't' | 'b'): ObjDef => ({ kind: 'image', art: `mkt-story-${id}.webp`, alt, fit: 'cover', park })

const objects: Record<string, ObjDef> = {
  dusk: pic('dusk', 'Small boats at anchor under a violet and gold evening sky', 'r'), harbour: pic('harbour', 'Fishing boats in a dark harbour under storm clouds', 'l'),
  timber: pic('timber', 'Offcuts of reclaimed timber stacked in a dark rack', 'l'), plane: pic('plane', 'A wooden hand plane among curls of wood shavings', 'r'), hands: pic('hands', 'Hands in a leather apron smoothing a wide board', 'r'),
  bench: pic('bench', 'A furniture maker working at his bench in a dark workshop', 'l'), maker: pic('maker', 'A woman sanding a plank in a timber workshop', 'r'), apprentice: pic('apprentice', 'A young man with tied-back hair in a dark workshop', 'r'),
  founder: pic('founder', 'An older craftsman smiling in front of his wall of tools', 'l'), table: pic('table', 'A long wooden table in a low shaft of evening light', 'r'), supper: pic('supper', 'Friends sharing supper around a long wooden table at night', 't'),
  shade: { kind: 'shape', fill: C.black }, barT: { kind: 'shape', fill: C.black }, barB: { kind: 'shape', fill: C.black },
  track: { kind: 'shape', fill: C.bone }, played: { kind: 'shape', fill: C.amber }, knob: { kind: 'shape', shape: 'ellipse', fill: C.amber },
  ...Object.fromEntries([1, 2, 3, 4].map((n) => [`mark${n}`, { kind: 'shape', shape: 'ellipse', fill: C.black, stroke: C.amber, strokeW: 4 } as ObjDef])),
  brand: T(22, { text: 'Alder & Tide', weight: 700, color: C.bone, caps: true, spc: 5 }), page: T(22, { text: 'A brand film in four acts  ·  Sample', weight: 500, align: 'r' }),
  name: D(200, { align: 'ctr', lh: 1 }), sub: T(38, { align: 'ctr', color: C.bone, weight: 600 }), contact: T(28, { align: 'ctr', color: C.bone }),
  kick: T(26, { weight: 700, color: C.amber }), title: D(76), body: T(32), line: D(64, { lh: 1.25 }), big: D(120, { align: 'ctr' }),
  year: D(210, { color: C.amber, lh: 1 }), hours: D(300, { color: C.amber, lh: 1 }), label: T(32, { color: C.bone }), quote: D(56, { lh: 1.28 }), who: T(28, { weight: 700, color: C.amber }),
  ...Object.fromEntries([1, 2, 3, 4].flatMap((n) => [[`act${n}`, T(26, { weight: 700, color: C.amber })], [`head${n}`, D(42, { lh: 1.15 })], [`text${n}`, T(28)]])),
}
const cols = (n: number, x: number, y: number, step: number, w: number, items: [string, string, string][], o: { th?: number; hy?: number; ty?: number } = {}): Record<string, Place> => Object.assign({}, ...items.slice(0, n).map(([a, b, c], i) => ({
  ...(a ? { [`act${i + 1}`]: X(x + i * step, y, w, 36, a) } : {}), [`head${i + 1}`]: X(x + i * step, y + (o.hy ?? 42), w, 54, b), [`text${i + 1}`]: X(x + i * step, y + (o.ty ?? 102), w, o.th ?? 84, c),
})))
const strip = (ids: string[]): Record<string, Place> => Object.fromEntries(ids.map((id, i) => [id, rect(-60 + i * 418, 404 - i * 37, 400, 290, { rot: -5 })]))

export const MKT_STORY = authored({
  id: 'mkt-story', category: 'marketing', addedOn: '2026-12-24', fillPictures: ['harbour', 'timber', 'bench', 'plane', 'hands', 'table', 'supper', 'dusk'], name: 'Brand Story', tagline: 'Your brand told like a short film',
  description: 'A dark, cinematic brand story in four acts: letterbox bars that close and open, shots that zoom until they become the scene, a tilted strip of film, and a playhead that becomes the timeline of the next chapter.',
  audience: 'Brand, marketing and communication teams, founders and agencies who want to present where a brand comes from, how it works, the people behind it, its promise and the next campaign.',
  topics: ['brand story', 'brand storytelling', 'our story', 'brand film', 'brand purpose', 'brand values', 'origin story', 'heritage brand', 'craft', 'company story', 'brand campaign', 'brand marketing', 'about us', 'founder story'],
  fonts: { heading: 'Playfair Display', body: 'Manrope' }, background: C.black,
  colors: { background: C.black, surface: '#1B1815', textPrimary: C.bone, textSecondary: C.mute, primary: C.amber, secondary: '#6F7F8C', accent: C.amber, onPrimary: C.black },
}, {
  objects,
  scenes: [
    { id: 's1', title: 'Cover', purpose: 'The opening shot: a dark harbour in widescreen with the brand name across the sky and the playhead at the start.', place: S(1, 130, 130, {
      harbour: rect(-60, -40, 2040, 1148), shade: rect(0, 0, 1920, 1080, { a: 0.42 }), name: X(160, 300, 1600, 230, 'Alder & Tide'), sub: X(460, 560, 1000, 60, 'The story of a furniture maker by the sea') }) },
    { id: 's2', title: 'Opening line', purpose: 'The letterbox closes to a narrow slit while the camera moves in on the harbour; the first line of the story sits in the dark below it.', place: S(2, 230, 500, {
      harbour: rect(-420, -290, 2760, 1552), shade: rect(0, 0, 1920, 1080, { a: 0.1 }), line: X(120, 640, 1640, 180, 'In the winter of 1987 a storm broke eleven boats\nin our harbour. Nobody wanted to burn the wood.'), who: X(120, 860, 900, 44, 'Opening scene, Halden Bay') }) },
    { id: 's3', title: 'Four acts', purpose: 'The slit breaks into four frames, one for each act of the story: origin, craft, people and promise.', place: S(3, 110, 80, {
      title: X(80, 126, 1200, 90, 'A story in four acts', { px: 68 }), harbour: rect(80, 250, 425, 450), bench: rect(525, 250, 425, 450), founder: rect(970, 250, 425, 450), supper: rect(1415, 250, 425, 450),
      ...cols(4, 80, 730, 445, 415, [['Act one', 'Origin', 'Where the first table came from.'], ['Act two', 'Craft', 'What happens at the bench.'], ['Act three', 'People', 'The hands you never see.'], ['Act four', 'Promise', 'What we will always repair.']]) }) },
    { id: 's4', title: 'Act one: origin', purpose: 'The camera cuts to the timber: one tall shot fills the right side while the frames slide away, with the year in large amber figures.', place: S(4, 110, 80, {
      timber: rect(960, 110, 960, 890), kick: X(80, 190, 780, 40, 'Act one: origin'), title: X(80, 244, 820, 190, 'Wood that had\nalready lived', { px: 84 }),
      body: X(80, 470, 760, 240, 'Our founder carried the broken planks up the hill and made one long table for the people who had lost their boats. They ate at it all winter.'), year: X(80, 748, 760, 220, '1987') }) },
    { id: 's5', title: 'Act two: craft', purpose: 'Three shots of the workshop slide in side by side, wide, close and closer, for the three steps of the craft.', place: S(5, 110, 80, {
      kick: X(80, 130, 900, 40, 'Act two: craft'), title: X(80, 174, 1500, 90, 'Slow on purpose', { px: 68 }), bench: rect(80, 290, 800, 480), plane: rect(900, 290, 460, 480), hands: rect(1380, 290, 460, 480),
      head1: X(80, 800, 780, 54, 'Choose'), text1: X(80, 860, 780, 84, 'Every board is picked by eye. We read the grain before we draw a single line.'), head2: X(900, 800, 440, 54, 'Plane'), text2: X(900, 860, 450, 84, 'Thin curls, light hands, no rush to finish.'), head3: X(1380, 800, 440, 54, 'Oil'), text3: X(1380, 860, 450, 84, 'Three coats, with a full day of rest between.') }) },
    { id: 's6', title: 'Inside the workshop', purpose: 'The wide shot zooms in until it is the whole scene; one large figure stands in the dark beside the maker.', place: S(6, 110, 80, {
      bench: rect(-80, 40, 2000, 1125), shade: rect(0, 0, 1920, 1080, { a: 0.12 }), hours: X(1450, 270, 420, 320, '41'), label: X(1460, 610, 390, 190, 'hours of handwork in one dining table (sample figure)') }) },
    { id: 's7', title: 'Act three: people', purpose: 'The camera cuts to three portraits that step down across the scene, each with a name and a part in the story.', place: S(7, 110, 80, {
      kick: X(80, 130, 900, 40, 'Act three: people'), title: X(80, 174, 1500, 90, 'Three pairs of hands', { px: 68 }), founder: rect(80, 290, 560, 500), maker: rect(680, 290, 560, 500), apprentice: rect(1280, 290, 560, 500),
      ...cols(3, 80, 778, 600, 540, [['', 'Henrik Alder', 'Founder. Still signs every table.'], ['', 'Noor Halvari', 'Head maker. Runs the wood store.'], ['', 'Jonas Lie', 'Apprentice. Asks the best questions.']], { th: 44 }) }) },
    { id: 's8', title: 'The founder speaks', purpose: 'The founder\'s frame grows to fill the left side and the other portraits leave; his words take the right.', place: S(8, 110, 80, {
      founder: rect(0, 110, 860, 890), quote: X(960, 300, 860, 370, 'A table is not finished\nwhen it leaves us.\nIt is finished when it has\na few good stains.'), head1: X(960, 740, 800, 54, 'Henrik Alder'), who: X(960, 802, 800, 44, 'Founder') }) },
    { id: 's9', title: 'The big moment', purpose: 'The letterbox opens completely for the only time in the film: supper around the table, edge to edge, with one line.', place: S(9, 0, 0, {
      supper: rect(-40, -22, 2000, 1125), shade: rect(0, 0, 1920, 1080, { a: 0.3 }), big: X(160, 836, 1600, 150, 'Made to be sat around') }) },
    { id: 's10', title: 'Act four: promise', purpose: 'The bars return and the camera moves to the empty table in evening light; three promises stand on the left.', place: S(10, 110, 80, {
      table: rect(1040, 110, 880, 890), kick: X(80, 170, 800, 40, 'Act four: promise'), title: X(80, 216, 900, 90, 'Three things we sign', { px: 68 }),
      ...Object.assign({}, ...([['Wood with a past', 'Every table uses reclaimed boat or barn timber.'], ['Repaired for life', 'Bring it back and we mend it, whoever owns it now.'], ['Signed underneath', 'The maker\'s name and the date are cut by hand.']] as const).map(([h, t], i) => ({ [`mark${i + 1}`]: rect(80, 378 + i * 196, 28, 28), [`head${i + 1}`]: X(140, 360 + i * 196, 820, 54, h), [`text${i + 1}`]: X(140, 422 + i * 196, 830, 84, t) }))) }) },
    { id: 's11', title: 'The campaign', purpose: 'The shots return as a tilted strip of film running across the scene, above the three parts of the new campaign.', place: S(11, 110, 80, {
      kick: X(80, 150, 900, 40, 'The campaign'), title: X(80, 194, 1000, 90, 'Set one more place', { px: 68 }), ...strip(['harbour', 'hands', 'supper', 'maker', 'dusk']),
      ...cols(3, 80, 736, 600, 540, [['October', 'The film', 'Ninety seconds, one table, eleven boats. Cinema and online.'], ['November', 'Open workshop', 'Four Saturdays when anyone can plane a board.'], ['December', 'The long table', 'One free supper in each of five harbour towns.']]) }) },
    { id: 's12', title: 'Next chapter', purpose: 'The film strip becomes one wide evening shot and the playhead\'s line rises to be a timeline with four moments.', place: S(12, 110, 660, {
      dusk: rect(-60, -480, 2040, 1148), title: X(80, 462, 1500, 100, 'The next chapter', { px: 76 }), track: rect(80, 660, 1760, 3, { a: 0.35 }), played: rect(80, 660, 225, 3), knob: rect(296, 652, 18, 18),
      ...Object.fromEntries([0, 1, 2, 3].map((i) => [`mark${i + 1}`, rect(80 + i * 450, 646, 32, 32)])),
      ...cols(4, 80, 710, 450, 410, [['Spring', 'Second workshop', 'A bigger wood store and four new benches.'], ['Summer', 'Chairs', 'The first seat made for the table.'], ['Autumn', 'Repair van', 'We come to you, twice a month.'], ['Winter', 'Boat eleven', 'The last hull from the storm becomes ten tables.']], { th: 124 }) }) },
    { id: 's13', title: 'The end', purpose: 'The same widescreen frame as the opening, now at dusk with calm water: the name, the invitation and how to get in touch, with the playhead at the end.', place: S(13, 130, 130, {
      dusk: rect(-60, -40, 2040, 1148), shade: rect(0, 0, 1920, 1080, { a: 0.46 }), name: X(160, 300, 1600, 230, 'Alder & Tide'), sub: X(460, 560, 1000, 60, 'Come and sit down'), contact: X(460, 968, 1000, 44, 'hello@alderandtide.example') }) },
  ],
})
