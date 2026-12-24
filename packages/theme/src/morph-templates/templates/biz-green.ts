import { authored, at, rect, W, H } from '../author'
import type { Place } from '../author'

/**
 * Sustainability Report: a landscape that keeps opening. Photographs are arched windows standing on one forest-green ground band; the band rises and falls from scene to scene and carries
 * the figures. The tallest window opens until the river (and later the forest) IS the slide, then closes again. A clay sun travels along the horizon and becomes the 2030 target in the
 * footprint chart; four soft shapes are the nested footprint circles, the energy mix, the stations of the material loop, the water bars and the scorecard. On the road to 2030 the four
 * windows grow out of the ground like trees. Original choreography for SlidesDone.
 */
const C = { paper: '#F5F0E6', ink: '#1C2B21', body: '#4C5A50', forest: '#22422D', moss: '#7F9F5F', sand: '#E3D7BF', mist: '#BFD2C4', clay: '#CC6B42', clayInk: '#A9502B', cream: '#F8F4EA', soft: '#C4D3C6' }
const HEAD = { brand: rect(80, 48, 600, 32), page: rect(1240, 48, 600, 32) }
/** as round as the box allows, on every scene: a pill stays a pill while it changes size (a different radius per scene would show both outlines during the Morph) */
const ROUND = 400
/** a window standing on the ground: round at the top, its foot hidden behind the ground band (or below the slide) */
const arch = (cx: number, top: number, w: number, ground: number, extra: Partial<Place> = {}): Place => ({ x: cx - w / 2, y: top, w, h: ground - top + w / 2, radius: ROUND, ...extra })
const band = (y: number): Place => rect(0, y, W, H - y + 40)
/** a circle of diameter d centred on (cx, cy) */
const disc = (cx: number, cy: number, d: number, extra: Partial<Place> = {}): Place => ({ x: cx - d / 2, y: cy - d / 2, w: d, h: d, radius: ROUND, ...extra })
const bar = (x: number, y: number, w: number, h: number, extra: Partial<Place> = {}): Place => ({ x, y, w, h, radius: ROUND, ...extra })
const ART = { river: 'biz-green-river.webp', forest: 'biz-green-forest.webp', terraces: 'biz-green-terraces.webp', wind: 'biz-green-wind.webp', solar: 'biz-green-solar.webp', water: 'biz-green-water.webp', leaf: 'biz-green-leaf.webp', seedling: 'biz-green-seedling.webp', planting: 'biz-green-planting.webp', paper: 'biz-green-paper.webp' }

export const BIZ_GREEN = authored(
  {
    id: 'biz-green', category: 'business', addedOn: '2026-12-24', fillPictures: ['a1', 'a2', 'a3', 'a4'], name: 'Sustainability Report', tagline: 'Windows that open onto the land',
    description: 'A warm paper-and-green report where arched photo windows stand on one moving horizon. A window opens until the landscape fills the slide, a clay sun becomes the 2030 target, and the same shapes turn into footprint circles, the energy mix, a material loop, water bars and a scorecard.',
    audience: 'The Sustainability Report template suits ESG and climate progress reports, net zero plans, impact updates for boards and partners, environmental teams, and any organisation that wants to show its results with calm, honest nature photography.',
    topics: ['sustainability', 'sustainability report', 'esg', 'climate', 'net zero', 'carbon footprint', 'renewable energy', 'circular economy', 'green business', 'environmental impact', 'biodiversity', 'impact report'],
    fonts: { heading: 'DM Serif Display', body: 'Work Sans' }, background: C.paper,
    colors: { background: C.paper, surface: '#FFFFFF', textPrimary: C.ink, textSecondary: C.body, primary: C.forest, secondary: C.moss, accent: C.clay, onPrimary: C.cream },
  },
  {
    objects: {
      a1: { kind: 'image', art: ART.river, alt: 'A river winding through green wetland at sunrise', fit: 'cover', park: 'b' },
      a2: { kind: 'image', art: ART.leaf, alt: 'The soft folds of a large sage green leaf', fit: 'cover', park: 'b' },
      a3: { kind: 'image', art: ART.terraces, alt: 'Green tea terraces below distant mountains', fit: 'cover', park: 'b' },
      a4: { kind: 'image', art: ART.seedling, alt: 'Two hands holding a maple seedling in soil', fit: 'cover', park: 'b' },
      veil: { kind: 'shape', fill: '#0F1E15' },
      loop: { kind: 'shape', shape: 'ellipse', stroke: C.moss, strokeW: 5 },
      t1: { kind: 'shape', fill: C.sand }, t2: { kind: 'shape', fill: C.sand }, t3: { kind: 'shape', fill: C.sand }, t4: { kind: 'shape', fill: C.sand },
      d1: { kind: 'shape', fill: C.sand, park: 'b' }, d2: { kind: 'shape', fill: C.mist, park: 'b' }, d3: { kind: 'shape', fill: C.moss, park: 'b' }, d4: { kind: 'shape', fill: C.clay, park: 'b' },
      sun: { kind: 'shape', shape: 'ellipse', fill: C.clay },
      ground: { kind: 'shape', fill: C.forest },
      brand: { kind: 'text', text: 'FERNHILL FOODS', px: 22, weight: 600, color: C.ink, caps: true, spc: 3 },
      page: { kind: 'text', text: 'Sustainability report 2026', px: 22, weight: 500, color: C.body, align: 'r' },
      k: { kind: 'text', text: '', px: 24, weight: 600, color: C.clayInk, caps: true, spc: 3 },
      title: { kind: 'text', text: '', px: 76, weight: 400, color: C.ink, face: 'heading', lh: 1.06 },
      body: { kind: 'text', text: '', px: 30, weight: 400, color: C.body, lh: 1.5 },
      note: { kind: 'text', text: '', px: 26, weight: 500, color: C.soft, lh: 1.4 },
      stat: { kind: 'text', text: '', px: 150, weight: 400, color: C.ink, face: 'heading', lh: 1 },
      statLabel: { kind: 'text', text: '', px: 28, weight: 500, color: C.body, lh: 1.4 },
      n1: { kind: 'text', text: '', px: 92, weight: 400, color: C.cream, face: 'heading', lh: 1 }, n2: { kind: 'text', text: '', px: 92, weight: 400, color: C.cream, face: 'heading', lh: 1 },
      n3: { kind: 'text', text: '', px: 92, weight: 400, color: C.cream, face: 'heading', lh: 1 }, n4: { kind: 'text', text: '', px: 92, weight: 400, color: C.cream, face: 'heading', lh: 1 },
      l1: { kind: 'text', text: '', px: 28, weight: 500, color: C.soft, lh: 1.35 }, l2: { kind: 'text', text: '', px: 28, weight: 500, color: C.soft, lh: 1.35 },
      l3: { kind: 'text', text: '', px: 28, weight: 500, color: C.soft, lh: 1.35 }, l4: { kind: 'text', text: '', px: 28, weight: 500, color: C.soft, lh: 1.35 },
      v1: { kind: 'text', text: '', px: 42, weight: 400, color: C.ink, face: 'heading', lh: 1.1, align: 'ctr' }, v2: { kind: 'text', text: '', px: 42, weight: 400, color: C.ink, face: 'heading', lh: 1.1, align: 'ctr' }, v3: { kind: 'text', text: '', px: 42, weight: 400, color: C.ink, face: 'heading', lh: 1.1, align: 'ctr' },
      c1: { kind: 'text', text: '', px: 28, weight: 500, color: C.ink, lh: 1.35, align: 'ctr' }, c2: { kind: 'text', text: '', px: 28, weight: 500, color: C.ink, lh: 1.35, align: 'ctr' }, c3: { kind: 'text', text: '', px: 28, weight: 500, color: C.ink, lh: 1.35, align: 'ctr' }, c4: { kind: 'text', text: '', px: 28, weight: 500, color: C.ink, lh: 1.35, align: 'ctr' },
      r1: { kind: 'text', text: '', px: 44, weight: 400, color: C.ink, face: 'heading', lh: 1.1, align: 'r' }, r2: { kind: 'text', text: '', px: 44, weight: 400, color: C.ink, face: 'heading', lh: 1.1, align: 'r' }, r3: { kind: 'text', text: '', px: 44, weight: 400, color: C.ink, face: 'heading', lh: 1.1, align: 'r' }, r4: { kind: 'text', text: '', px: 44, weight: 400, color: C.clayInk, face: 'heading', lh: 1.1, align: 'r' },
      quoteName: { kind: 'text', text: '', px: 30, weight: 600, color: C.ink }, quoteRole: { kind: 'text', text: '', px: 26, weight: 400, color: C.body },
      contact: { kind: 'text', text: '', px: 32, weight: 500, color: C.ink, lh: 1.6 },
    },
    order: ['a4', 'a3', 'a1', 'a2', 'veil', 'loop', 't1', 't2', 't3', 't4', 'd1', 'd2', 'd3', 'd4', 'sun', 'ground', 'brand', 'page', 'k', 'title', 'body', 'note', 'stat', 'statLabel', 'n1', 'l1', 'n2', 'l2', 'n3', 'l3', 'n4', 'l4', 'v1', 'v2', 'v3', 'c1', 'c2', 'c3', 'c4', 'r1', 'r2', 'r3', 'r4', 'quoteName', 'quoteRole', 'contact'],
    scenes: [
      {
        id: 's1', title: 'Cover', purpose: 'The opening: three arched photo windows stand on the green ground, a clay sun beside them, the report name on the left.',
        place: {
          ...HEAD, a2: arch(1090, 420, 260, 880), a1: arch(1440, 150, 400, 880), a3: arch(1790, 330, 260, 880), sun: disc(1090, 270, 190), ground: band(880),
          k: { ...rect(80, 210, 760, 34), text: 'Progress and plans' }, title: { ...rect(80, 250, 860, 410), text: 'Good\nground', px: 190 }, body: { ...rect(80, 722, 740, 100), text: 'What we changed this year, what it did, and what we will do next.', px: 32 },
          note: { ...rect(80, 948, 1500, 44), text: 'Fernhill Foods is a made-up company. Every figure in this deck is a sample.', px: 28 },
        },
      },
      {
        id: 's2', title: 'Our promise', purpose: 'The tallest window opens until the river fills the slide; the ground rises to carry the promise in large type.',
        place: {
          a1: rect(0, -200, W, 1280, { radius: 0 }), sun: disc(1540, 160, 170), ground: band(620), brand: at(HEAD.brand, { color: C.ink }), page: at(HEAD.page, { color: C.cream }),
          k: { ...rect(80, 690, 760, 34), text: 'Our promise', color: '#E9B79E' }, title: { ...rect(80, 742, 1120, 220), text: 'We measure what we change, and we publish all of it.', px: 84, color: C.cream },
          note: { ...rect(1290, 752, 550, 210), text: 'Good news and bad news sit side by side in this report, with the same size of type.', px: 30 },
        },
      },
      {
        id: 's3', title: 'The year in four numbers', purpose: 'The river closes back into one of four equal windows; each stands over its number on the ground.',
        place: {
          ...HEAD, a1: arch(285, 230, 410, 640, { art: ART.wind }), a2: arch(735, 230, 410, 640, { art: ART.water }), a3: arch(1185, 230, 410, 640, { art: ART.paper }), a4: arch(1635, 230, 410, 640, { art: ART.planting }), sun: disc(1790, 175, 90), ground: band(640),
          title: { ...rect(80, 112, 1300, 84), text: 'The year in four numbers', px: 68 },
          n1: { ...rect(80, 710, 410, 100), text: '61%' }, l1: { ...rect(80, 824, 400, 120), text: 'of our electricity came from wind and sun' },
          n2: { ...rect(530, 710, 410, 100), text: '18%' }, l2: { ...rect(530, 824, 400, 120), text: 'less water used for each tonne we make' },
          n3: { ...rect(980, 710, 410, 100), text: '84%' }, l3: { ...rect(980, 824, 400, 120), text: 'of packaging came back to be used again' },
          n4: { ...rect(1430, 710, 410, 100), text: '1,240' }, l4: { ...rect(1430, 824, 400, 120), text: 'hours given to local land by our teams' },
          note: { ...rect(80, 992, 1200, 40), text: 'Sample figures' },
        },
      },
      {
        id: 's4', title: 'Carbon footprint', purpose: 'The windows sink into the ground; three circles rise in their place, one inside the other: where we started, today, and the sun as the 2030 target.',
        place: {
          ...HEAD, d1: disc(1390, 540, 680), d2: disc(1390, 630, 500), sun: disc(1390, 735, 290), ground: band(880),
          k: { ...rect(80, 210, 800, 34), text: 'Carbon footprint' }, title: { ...rect(80, 262, 780, 170), text: 'A third smaller, and still shrinking', px: 76 },
          body: { ...rect(80, 470, 800, 190), text: 'Heat and refrigeration made up most of our emissions in 2020. New heat pumps at three plants did most of the work since then.' },
          v1: { ...rect(1190, 236, 400, 50), text: '48,000 t' }, c1: { ...rect(1190, 290, 400, 40), text: '2020' },
          v2: { ...rect(1190, 416, 400, 50), text: '32,000 t' }, c2: { ...rect(1190, 470, 400, 40), text: 'Today' },
          v3: { ...rect(1240, 684, 300, 50), text: '19,000 t' }, c3: { ...rect(1240, 738, 300, 40), text: '2030 target' },
          note: { ...rect(80, 948, 1760, 44), text: 'Tonnes of CO2e a year, from our own sites and the energy we buy. Sample figures.', px: 28 },
        },
      },
      {
        id: 's5', title: 'Energy mix', purpose: 'The circles stretch into one stacked bar of the energy mix while a solar window rises on the left.',
        place: {
          ...HEAD, a1: arch(400, 150, 640, 880, { art: ART.solar }), d1: bar(1494, 520, 346, 130), d2: bar(1184, 520, 298, 130), d3: bar(800, 520, 372, 130), sun: disc(1770, 220, 140), ground: band(880),
          k: { ...rect(800, 210, 700, 34), text: 'Energy' }, title: { ...rect(800, 262, 880, 170), text: 'Most of our power now comes from wind and sun', px: 72 },
          n3: { ...rect(800, 676, 360, 66), text: '36%', px: 60, color: C.ink }, l3: { ...rect(800, 748, 360, 40), text: 'Our own roofs', color: C.body },
          n2: { ...rect(1184, 676, 290, 66), text: '29%', px: 60, color: C.ink }, l2: { ...rect(1184, 748, 290, 40), text: 'Wind contract', color: C.body },
          n1: { ...rect(1494, 676, 340, 66), text: '35%', px: 60, color: C.ink }, l1: { ...rect(1494, 748, 340, 40), text: 'Public grid', color: C.body },
          note: { ...rect(80, 948, 1760, 44), text: 'Next: batteries at two plants, so roof power lasts into the evening. Sample figures.', px: 28 },
        },
      },
      {
        id: 's6', title: 'Nature', purpose: 'The window opens again, this time onto a dark forest that fills the slide behind one large statement.',
        place: {
          a1: rect(0, 0, W, H, { radius: 0, art: ART.forest }), veil: rect(0, 0, W, H, { a: 0.3 }), sun: disc(1660, 300, 150), ground: band(990), brand: at(HEAD.brand, { color: C.cream }), page: at(HEAD.page, { color: C.cream }),
          k: { ...rect(80, 270, 800, 34), text: 'Nature', color: '#E9B79E' }, title: { ...rect(80, 322, 1300, 400), text: 'Leave the land better than we found it', px: 136, color: C.cream },
          stat: { ...rect(80, 760, 420, 110), text: '1,200', px: 104, color: C.cream }, statLabel: { ...rect(500, 780, 700, 84), text: 'hectares of wetland and woodland now in our care (sample)', color: C.cream },
        },
      },
      {
        id: 's7', title: 'Materials that come back', purpose: 'The forest closes into a round window at the centre of a loop; four shapes settle around it as its stations.',
        place: {
          ...HEAD, a1: disc(1350, 530, 380, { art: ART.paper }), loop: rect(1030, 210, 640, 640), d1: disc(1350, 210, 200), d2: disc(1670, 530, 200), d3: disc(1350, 850, 200), d4: disc(1030, 530, 200, { fill: '#E2A184' }), sun: disc(1720, 190, 90), ground: band(990),
          k: { ...rect(80, 210, 760, 34), text: 'Circular materials' }, title: { ...rect(80, 262, 760, 250), text: 'Packaging that comes back to work', px: 76 },
          body: { ...rect(80, 540, 720, 150), text: 'Crates and trays go out with the order, come home on the same truck, and are washed for the next one.' },
          stat: { ...rect(80, 740, 330, 130), text: '84%', px: 128 }, statLabel: { ...rect(420, 762, 420, 90), text: 'came back last year, up from 57% (sample)' },
          c1: { ...rect(1250, 191, 200, 40), text: 'Design' }, c2: { ...rect(1570, 511, 200, 40), text: 'Fill' }, c3: { ...rect(1250, 831, 200, 40), text: 'Return' }, c4: { ...rect(930, 511, 200, 40), text: 'Wash' },
        },
      },
      {
        id: 's8', title: 'Water', purpose: 'The round window widens into half the slide; the loop unrolls into three bars that get shorter each year.',
        place: {
          brand: HEAD.brand, a1: rect(1060, 0, 860, H, { art: ART.water, radius: 0 }), sun: disc(1060, 210, 150), ground: band(990),
          k: { ...rect(80, 210, 760, 34), text: 'Water' }, title: { ...rect(80, 262, 860, 170), text: 'Every tonne now needs less water', px: 76 },
          d1: bar(80, 520, 800, 90), d2: bar(80, 660, 736, 90), d3: bar(80, 800, 656, 90),
          l1: { ...rect(120, 546, 160, 40), text: '2024', color: C.ink }, r1: { ...rect(560, 540, 280, 52), text: '5.0 m³' },
          l2: { ...rect(120, 686, 160, 40), text: '2025', color: C.ink }, r2: { ...rect(496, 680, 280, 52), text: '4.6 m³' },
          l3: { ...rect(120, 826, 160, 40), text: '2026', color: C.ink }, r3: { ...rect(416, 820, 280, 52), text: '4.1 m³' },
          note: { ...rect(80, 1012, 900, 40), text: 'Cubic metres for each tonne we make. Sample figures.' },
        },
      },
      {
        id: 's9', title: 'People and place', purpose: 'Two windows of different heights stand together on the left; a quote from the community sits on the right.',
        place: {
          ...HEAD, a1: arch(350, 180, 500, 880, { art: ART.planting }), a3: arch(790, 420, 320, 880, { art: ART.terraces }), sun: disc(790, 290, 130), ground: band(880),
          k: { ...rect(1030, 230, 760, 34), text: 'People and place' }, title: { ...rect(1030, 282, 810, 330), text: '“They asked what the river needed before they asked us for land.”', px: 60 },
          quoteName: { ...rect(1030, 670, 780, 42), text: 'Ines Marlow' }, quoteRole: { ...rect(1030, 716, 780, 40), text: 'Hollow River Trust (sample quote)' },
          note: { ...rect(80, 948, 1760, 44), text: 'Nine local groups helped to plan this year\'s planting (sample).', px: 28 },
        },
      },
      {
        id: 's10', title: 'Scorecard', purpose: 'Four progress tracks fill from the left, one for each target; a single leaf window stands at the side.',
        place: {
          ...HEAD, a2: arch(1640, 210, 400, 990, { art: ART.leaf }), sun: disc(1360, 165, 90), ground: band(990),
          title: { ...rect(80, 120, 1180, 90), text: 'How far along are we?', px: 76 },
          t1: bar(80, 340, 1240, 36), t2: bar(80, 510, 1240, 36), t3: bar(80, 680, 1240, 36), t4: bar(80, 850, 1240, 36),
          d1: bar(80, 340, 682, 36, { fill: C.moss }), d2: bar(80, 510, 756, 36, { fill: C.moss }), d3: bar(80, 680, 1042, 36, { fill: C.moss }), d4: bar(80, 850, 446, 36),
          l1: { ...rect(80, 284, 900, 42), text: 'Carbon cut by 60%', px: 30, color: C.ink }, r1: { ...rect(1020, 276, 300, 52), text: '55%' },
          l2: { ...rect(80, 454, 900, 42), text: 'All electricity renewable', px: 30, color: C.ink }, r2: { ...rect(1020, 446, 300, 52), text: '61%' },
          l3: { ...rect(80, 624, 900, 42), text: 'All packaging returned', px: 30, color: C.ink }, r3: { ...rect(1020, 616, 300, 52), text: '84%' },
          l4: { ...rect(80, 794, 900, 42), text: 'Suppliers reporting: behind plan', px: 30, color: C.clayInk }, r4: { ...rect(1020, 786, 300, 52), text: '36%' },
          note: { ...rect(80, 1012, 1200, 40), text: 'Share of each 2030 target reached so far. Sample figures.' },
        },
      },
      {
        id: 's11', title: 'The road to 2030', purpose: 'Four windows grow out of the ground like trees, each taller than the last: one for every year to come.',
        place: {
          ...HEAD, a4: arch(285, 520, 330, 730, { art: ART.seedling }), a1: arch(735, 430, 330, 730, { art: ART.river }), a2: arch(1185, 320, 330, 730, { art: ART.wind }), a3: arch(1635, 170, 330, 730, { art: ART.terraces }), sun: disc(1390, 210, 110), ground: band(730),
          k: { ...rect(80, 140, 760, 34), text: 'The road to 2030' }, title: { ...rect(80, 192, 720, 180), text: 'One bigger step each year', px: 80 },
          n1: { ...rect(120, 786, 380, 68), text: '2027', px: 60 }, l1: { ...rect(120, 866, 380, 130), text: 'Heat pumps at the last two plants' },
          n2: { ...rect(570, 786, 380, 68), text: '2028', px: 60 }, l2: { ...rect(570, 866, 380, 130), text: 'Every key supplier reports its carbon' },
          n3: { ...rect(1020, 786, 380, 68), text: '2029', px: 60 }, l3: { ...rect(1020, 866, 380, 130), text: 'All electricity from wind and sun' },
          n4: { ...rect(1470, 786, 380, 68), text: '2030', px: 60 }, l4: { ...rect(1470, 866, 380, 130), text: 'Footprint cut by 60 percent' },
        },
      },
      {
        id: 's12', title: 'Closing', purpose: 'The three windows of the cover return on the left with the sun high above them; thanks and contact details on the right.',
        place: {
          ...HEAD, a3: arch(210, 330, 260, 880), a1: arch(560, 150, 400, 880), a2: arch(910, 420, 260, 880), sun: disc(910, 270, 190), ground: band(880),
          k: { ...rect(1130, 210, 700, 34), text: 'Thank you' }, title: { ...rect(1130, 262, 740, 290), text: 'Walk it\nwith us', px: 136 },
          contact: { ...rect(1130, 590, 700, 170), text: 'earth@yourcompany.com\nyourcompany.com/report\n+00 000 000 0000' },
          note: { ...rect(80, 948, 1500, 44), text: 'Ask us for the full data tables behind every page.', px: 28 },
        },
      },
    ],
  },
)
