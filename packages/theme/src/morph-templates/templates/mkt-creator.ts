import { authored, rect } from '../author'
import type { ObjDef, Place } from '../author'

/**
 * Creator Campaign: six creators and six colours carry an influencer plan. On the cover they are a casting wall whose three columns scroll against each other; the colours open into full-height
 * chapter columns, one column swells into the audience panel, the portraits become a carousel of casting cards whose panel is the creator's own colour, then a line-up, then the avatars of a
 * calendar. The same six colour blocks are the calendar's bars, the tiles of the budget map and the columns of the results chart, with the creators riding on top. Original choreography for SlidesDone.
 */
const C = { paper: '#FFF7EC', ink: '#1D1426', mute: '#5F5468', white: '#FFFFFF', pinkD: '#C4246B' }
const COL = ['#FF7DB2', '#FFC933', '#2B5BEA', '#35C98A', '#BBA2FF', '#FF8A47']
const ON = [C.ink, C.ink, C.white, C.ink, C.ink, C.ink]
const N = [1, 2, 3, 4, 5, 6]
type Txt = Extract<ObjDef, { kind: 'text' }>
const T = (px: number, o: Partial<Txt> = {}): ObjDef => ({ kind: 'text', text: '', px, weight: 500, color: C.ink, lh: 1.4, ...o })
const H = (px: number, o: Partial<Txt> = {}): ObjDef => T(px, { weight: 800, face: 'heading', lh: 1.04, spc: -px * 0.03, ...o })
const each = (f: (n: number, i: number) => Record<string, Place>): Record<string, Place> => Object.assign({}, ...N.map((n, i) => f(n, i)))
const HEAD = { brand: rect(80, 52, 260, 32), page: rect(340, 52, 560, 32) }
const kt = (k: string, title: string, o: { x?: number; y?: number; w?: number; h?: number; px?: number } = {}): Record<string, Place> => {
  const x = o.x ?? 80, y = o.y ?? 140, w = o.w ?? 1240
  return { kick: { ...rect(x, y, w, 34), text: k }, title: { ...rect(x, y + 46, w, o.h ?? 100), text: title, px: o.px ?? 78 } }
}

/** the casting wall: three columns of portraits and colours running off the top and the bottom; `d` scrolls each column */
const wall = (d: [number, number, number]): Record<string, Place> => {
  const c = (k: number, y: number, h: number) => rect([1000, 1324, 1648][k]!, y + d[k]!, 300, h, { radius: 36 })
  return {
    b1: c(0, -150, 210), p1: c(0, 84, 410), b4: c(0, 518, 190), p4: c(0, 732, 410), p2: c(1, -210, 410), b5: c(1, 224, 180), p5: c(1, 428, 410), b2: c(1, 862, 300),
    b3: c(2, -80, 270), p3: c(2, 214, 410), b6: c(2, 648, 170), p6: c(2, 842, 410),
  }
}
const ava = (x: number, y: number, d: number, step: number) => each((n, i) => ({ [`p${n}`]: rect(x + i * step, y, d, d, { radius: 36 }) }))
/** a thin ribbon of colours along the bottom edge, from the blocks named */
const ribbon = (ids: number[]): Record<string, Place> => Object.fromEntries(ids.map((n, i) => [`b${n}`, rect((i * 1920) / ids.length, 1048, 1920 / ids.length, 80, { radius: 36 })]))

const PEOPLE = [
  { n: 'Nia Okoro', r: 'Everyday rituals', q: 'My followers know the four o\'clock slump. I would pour this on camera and mean it.', f: ['Short video', '84K followers (sample)', 'Lead voice, weeks 1 to 3'] },
  { n: 'Tobi Mensah', r: 'Style and city', q: 'Show the walk home, not the studio. The drink should be in my hand, not in my face.', f: ['Photo and carousel', '61K followers (sample)', 'Lead voice, weeks 2 to 4'] },
  { n: 'Ama Sefa', r: 'Travel light' }, { n: 'Lena Brandt', r: 'Wellbeing' }, { n: 'Mara Duarte', r: 'Food at home' }, { n: 'Cole Harris', r: 'Dad humour' },
]
/** the casting carousel with creator `k` in front: photo, coloured panel with the facts, and the next two waiting */
const cast = (k: number): Record<string, Place> => {
  const p = PEOPLE[k]!, a = k + 1, on = ON[k]!, out: Record<string, Place> = {
    [`p${a}`]: rect(80, 140, 620, 860, { radius: 44 }), [`b${a}`]: rect(640, 200, 680, 740, { radius: 44 }),
    [`name${a}`]: { ...nm(760, 252, 64), text: p.n, color: on }, role: { ...rect(760, 342, 520, 40), text: p.r, color: on },
    quote: { ...rect(760, 420, 510, 220), text: p.q!, color: on }, line: rect(760, 672, 500, 3, { fill: on, a: 0.35 }),
    fact1: { ...rect(760, 702, 510, 44), text: p.f![0]!, color: on }, fact2: { ...rect(760, 766, 510, 44), text: p.f![1]!, color: on }, fact3: { ...rect(760, 830, 510, 44), text: p.f![2]!, color: on },
  }
  for (const [j, x] of [[a + 1, 1370], [a + 2, 1690]] as const) {
    out[`p${j}`] = rect(x, 330, 290, 400, { radius: 32 }); out[`b${j}`] = rect(x, 700, 290, 150, { radius: 32 })
    if (x === 1370) out[`name${j}`] = { ...nm(x + 26, 764, 30), text: PEOPLE[j - 1]!.n, color: ON[j - 1]! }
  }
  return out
}
const CH = ['Audience', 'Creators', 'Content', 'Calendar', 'Budget', 'Results']
/** a creator's name keeps the same box shape at every size, so it scales cleanly while the cards move */
const nm = (x: number, y: number, px: number): Place => ({ ...rect(x, y, 8.2 * px, 1.35 * px), px })
const COLX = (i: number) => 80 + i * 296
const WK = 226, WX = 484
const BARS: [number, number, string][] = [[0, 3, 'First pour, daily'], [1, 3, 'The walk home'], [0, 2, 'On the road'], [2, 3, 'Calm hour'], [3, 3, 'Three recipes'], [4, 2, 'Dad tries it']]
const TREE: [number, number, number, number, string, string][] = [
  [760, 150, 380, 850, '36%', 'Creator fees'], [1152, 150, 422, 462, '22%', 'Filming and editing'], [1152, 624, 422, 376, '18%', 'Paid boost of the best posts'],
  [1586, 150, 254, 420, '12%', 'Product and post'], [1586, 582, 254, 234, '7%', 'Meet-ups'], [1586, 828, 254, 172, '5%', 'Kept spare'],
]
const CHART = [180, 250, 350, 430, 520, 460]

const photo = (art: string, alt: string, radius: number, park: 'l' | 'r' | 't' | 'b'): ObjDef => ({ kind: 'image', art: `mkt-creator-${art}.webp`, alt, fit: 'cover', radius, park })
const objects: Record<string, ObjDef> = {
  ...Object.fromEntries(N.map((n, i) => [`b${n}`, { kind: 'shape', fill: COL[i], radius: 36, park: i % 2 ? 'b' : 'r' } as ObjDef])),
  p1: photo('pink', 'A smiling woman looking up against a pink wall', 36, 'l'), p2: photo('yellow', 'A man in a checked jumper against a yellow wall', 36, 'l'), p3: photo('blue', 'A laughing woman with her eyes closed under a blue sky', 36, 'r'),
  p4: photo('green', 'A smiling woman with long braids against a painted green wall', 36, 'r'), p5: photo('lilac', 'A laughing woman with dark curls against a lilac wall', 36, 'r'), p6: photo('cyan', 'A bearded man in a white shirt posing against a bright blue wall', 36, 'r'),
  studio: photo('studio', 'A creator sitting on the floor at home and talking to a camera on a tripod', 36, 'l'), phone: photo('phone', 'A phone on a small tripod filming a person on a sofa', 36, 'b'), table: photo('table', 'Glasses of iced lemon tea with mint on a sunny table', 36, 'r'),
  tea: photo('tea', 'A glass of iced tea with lemon seen from above on a blue table', 200, 't'),
  line: { kind: 'shape', fill: C.ink }, ...Object.fromEntries(N.map((n) => [`gl${n}`, { kind: 'shape', fill: C.ink } as ObjDef])),
  brand: T(24, { text: 'Mellow Tea', weight: 800, face: 'heading' }), page: T(22, { text: 'Creator plan  ·  Sample deck', color: C.mute }),
  kick: T(24, { weight: 700, color: C.pinkD, spc: 0.5 }), title: H(78), body: T(32, { color: C.mute, lh: 1.45 }),
  stat: H(136, { color: C.white }), statLabel: T(30, { color: C.white }),
  role: T(28, { weight: 600 }), quote: T(32, { weight: 500, lh: 1.42 }), fact1: T(28, { weight: 700 }), fact2: T(28, { weight: 700 }), fact3: T(28, { weight: 700 }),
  ...Object.fromEntries(N.map((n) => [`name${n}`, T(30, { weight: 800, face: 'heading', lh: 1.15 })])),
  ...Object.fromEntries(N.map((n) => [`num${n}`, H(64)])), ...Object.fromEntries(N.map((n) => [`label${n}`, T(26, { weight: 700, lh: 1.25 })])),
  ...Object.fromEntries(N.map((n) => [`week${n}`, T(24, { weight: 700, color: C.mute })])),
  ...Object.fromEntries([1, 2, 3].flatMap((n) => [[`head${n}`, H(38, { spc: -0.6, lh: 1.15 })], [`text${n}`, T(28, { color: C.mute })], [`metric${n}`, H(84)]])),
  do: H(60), dont: H(60), doList: T(32, { weight: 600, lh: 2.1 }), dontList: T(32, { weight: 600, lh: 2.1 }),
}

export const MKT_CREATOR = authored({
  id: 'mkt-creator', category: 'marketing', addedOn: '2026-12-24', fillPictures: ['studio', 'phone', 'table', 'tea'], name: 'Creator Campaign', tagline: 'Six creators, six colours, one plan that keeps moving',
  description: 'A bright influencer and creator campaign plan: a casting wall that scrolls, portrait cards in a carousel, and six colour blocks that turn from chapters into a calendar, a budget map and a results chart.',
  audience: 'Marketing teams, agencies and founders who plan a campaign with creators or influencers and need the audience, the line-up, the brief, the calendar, the budget and the targets in one deck.',
  topics: ['influencer marketing', 'influencer campaign', 'creator campaign', 'creators', 'content creators', 'ugc', 'user generated content', 'brand ambassadors', 'social media campaign', 'campaign plan', 'content plan', 'creator brief', 'marketing plan', 'campaign budget'],
  fonts: { heading: 'DM Sans', body: 'DM Sans' }, background: C.paper,
  colors: { background: C.paper, surface: '#FFFFFF', textPrimary: C.ink, textSecondary: C.mute, primary: '#2B5BEA', secondary: '#FF7DB2', accent: '#FFC933', onPrimary: '#FFFFFF' },
}, {
  objects,
  order: [...N.map((n) => `gl${n}`), ...N.map((n) => `b${n}`), ...N.slice().reverse().map((n) => `p${n}`), 'studio', 'phone', 'table', 'tea', ...Object.keys(objects).filter((k) => !/^(gl|b|p)\d$|^(studio|phone|table|tea)$/.test(k))],
  scenes: [
    { id: 's1', title: 'Cover', purpose: 'The opening: the campaign name on the left and a casting wall of six creators and six colours running off the right side.', place: { ...HEAD, ...wall([0, 0, 0]),
      kick: { ...rect(80, 330, 800, 34), text: 'Summer campaign with six creators' }, title: { ...rect(80, 384, 880, 330), text: 'Creator\nCampaign', px: 160 }, body: { ...rect(80, 750, 760, 100), text: 'Who we work with, what they make, when it goes live and what it costs.' } } },
    { id: 's2', title: 'The idea', purpose: 'One creator grows out of the wall to fill the right side, the others gather as small tiles, and the colours stack into a stripe beside her: the campaign idea in two lines.', place: { ...HEAD, ...ava(-68, 830, 132, 148), p1: rect(1140, -40, 820, 1160, { radius: 36 }),
      ...each((n, i) => ({ [`b${n}`]: rect(1080, i * 180, 40, 180, { radius: 36 }) })), ...kt('The idea', 'A small pause,\ntold by real people', { y: 230, w: 980, h: 210, px: 92 }),
      body: { ...rect(80, 530, 900, 190), text: 'Six creators each share the one moment in their day when they stop for an iced tea. No scripts and no studio: their kitchen, their street, their words.' } } },
    { id: 's3', title: 'What is inside', purpose: 'The colour stripe opens into six tall chapter columns, each with a creator at its foot.', place: { ...HEAD, ...kt('What is inside', 'Six steps from idea to result'),
      ...each((n, i) => ({ [`b${n}`]: rect(COLX(i), 330, 280, 820, { radius: 36 }), [`p${n}`]: rect(COLX(i) + 30, 790, 220, 220, { radius: 36 }), [`num${n}`]: { ...rect(COLX(i) + 30, 368, 220, 80), text: String(n), color: ON[i]! }, [`label${n}`]: { ...rect(COLX(i) + 30, 460, 230, 48), text: CH[i]!, px: 34, color: ON[i]! } })) } },
    { id: 's4', title: 'Audience', purpose: 'The blue column swells into a panel with the core audience while the other columns squeeze into thin stripes on the right; three habits sit beside it.', place: { ...HEAD,
      b3: rect(80, 140, 800, 860, { radius: 44 }), ...Object.fromEntries([1, 2, 4, 5, 6].map((n, i) => [`b${n}`, rect(1704 + i * 31, 140, 20, 860, { radius: 36 })])), p3: rect(440, 520, 400, 440, { radius: 32 }),
      stat: { ...rect(130, 190, 700, 150), text: '18 to 29' }, statLabel: { ...rect(130, 360, 660, 90), text: 'Our core audience: city people who buy a cold drink on most working days.' }, label3: { ...rect(130, 840, 280, 110), text: 'Sample audience, replace with yours', color: C.white, px: 26 },
      kick: { ...rect(960, 160, 680, 34), text: 'Audience' }, title: { ...rect(960, 206, 690, 160), text: 'They follow people,\nnot brands', px: 66 },
      p1: rect(960, 446, 120, 120, { radius: 36 }), p5: rect(960, 636, 120, 120, { radius: 36 }), p6: rect(960, 826, 120, 120, { radius: 36 }),
      ...Object.fromEntries((['They save it for later|Useful posts beat pretty ones.', 'They read the comments|A reply matters more than a caption.', 'They buy on the way home|Shelf and feed must match.'] as const).flatMap((s, i) => { const [a, b] = s.split('|'); return [[`head${i + 1}`, { ...rect(1116, 452 + i * 190, 550, 48), text: a }], [`text${i + 1}`, { ...rect(1116, 506 + i * 190, 550, 44), text: b }]] })) } },
    { id: 's5', title: 'Creator one', purpose: 'The casting carousel starts: the first creator is a full-height card, her own colour slides out as the fact panel, and the next two wait on the right.', place: { ...HEAD, ...cast(0) } },
    { id: 's6', title: 'Creator two', purpose: 'The carousel moves one step: the waiting card grows to the front with its own colour panel and the next ones move up.', place: { ...HEAD, ...cast(1) } },
    { id: 's7', title: 'The line-up', purpose: 'The carousel settles into a line-up of all six creators standing on their colours, with name and subject.', place: { ...HEAD, ...kt('The line-up', 'Six voices that do not sound alike'),
      ...each((n, i) => ({ [`p${n}`]: rect(COLX(i), 330, 280, 470, { radius: 36 }), [`b${n}`]: rect(COLX(i), 700, 280, 270, { radius: 36 }), [`name${n}`]: { ...nm(COLX(i) + 26, 834, 30), text: PEOPLE[i]!.n, color: ON[i]! }, [`label${n}`]: { ...rect(COLX(i) + 26, 884, 240, 40), text: PEOPLE[i]!.r, color: ON[i]!, px: 26 } })) } },
    { id: 's8', title: 'Content plan', purpose: 'The creators shrink to a row of avatars, the colours flatten into a ribbon, and three pictures slide in for the three content formats.', place: { ...HEAD, ...ava(1192, 158, 100, 110), ...ribbon(N), ...kt('Content plan', 'Three formats, made at home', { w: 1080, px: 72 }),
      studio: rect(80, 320, 800, 450, { radius: 36 }), phone: rect(912, 320, 448, 450, { radius: 36 }), table: rect(1392, 320, 448, 450, { radius: 36 }),
      head1: { ...rect(80, 806, 780, 50), text: 'The four o\'clock video' }, text1: { ...rect(80, 862, 780, 130), text: 'One short film per creator each week: the moment, the pour, the first sip. Up to 40 seconds.' },
      head2: { ...rect(912, 806, 440, 50), text: 'Day in stories' }, text2: { ...rect(912, 862, 440, 130), text: 'Five quick frames, posted the same day they are filmed.' },
      head3: { ...rect(1392, 806, 440, 50), text: 'Recipe cards' }, text3: { ...rect(1392, 862, 440, 130), text: 'Simple serves people can save and make this weekend.' } } },
    { id: 's9', title: 'Creative brief', purpose: 'Green and pink rise from the ribbon into two panels, always and never, with a round glass of tea turning in on the seam between them.', place: { ...HEAD, ...ava(1192, 158, 100, 110), ...ribbon([2, 3, 5, 6]), ...kt('Creative brief', 'Freedom, with four fences', { w: 1080, px: 72 }),
      b4: rect(80, 330, 870, 650, { radius: 44 }), b1: rect(970, 330, 870, 650, { radius: 44 }), tea: rect(750, 445, 420, 420, { radius: 400 }),
      do: { ...rect(140, 390, 560, 80), text: 'Always' }, doList: { ...rect(140, 510, 570, 330), text: 'Say it is a paid partnership\nFilm where you really drink it\nShow the pour in one take\nAnswer the first 20 comments' },
      dont: { ...rect(1220, 390, 560, 80), text: 'Never' }, dontList: { ...rect(1220, 510, 570, 330), text: 'Read from a script\nMake a health claim\nName another drink\nPost without our quick check' } } },
    { id: 's10', title: 'Calendar', purpose: 'The avatars drop into a column and every colour stretches into that creator\'s bar on a six-week calendar.', place: { ...HEAD, ...kt('Calendar', 'Six weeks, always two voices live', { px: 72 }),
      ...each((n, i) => { const y = 344 + i * 108, [s, l, t] = BARS[i]!; return { [`p${n}`]: rect(80, y, 88, 88, { radius: 36 }), [`name${n}`]: { ...nm(192, y + 24, 30), text: PEOPLE[i]!.n }, [`b${n}`]: rect(WX + s * WK, y + 6, l * WK - 12, 76, { radius: 38 }), [`label${n}`]: { ...rect(WX + s * WK + 32, y + 26, l * WK - 60, 38), text: t, color: ON[i]!, px: 26 }, [`week${n}`]: { ...rect(WX + i * WK, 292, 200, 34), text: `Week ${n}` }, [`gl${n}`]: rect(WX - 8 + i * WK, 344, 2, 640, { a: 0.12 }) } }) } },
    { id: 's11', title: 'Budget', purpose: 'The calendar bars swing together into a map of the budget: each colour is as big as its share.', place: { ...HEAD, ...kt('Budget  ·  sample split', 'Most of it\ngoes to the\npeople', { y: 170, w: 620, h: 270, px: 84 }),
      body: { ...rect(80, 540, 580, 200), text: 'Fees come first. We only put money behind posts that already do well on their own, from week two.' }, ...ava(80, 880, 88, 98),
      ...each((n, i) => { const [x, y, w, h, v, l] = TREE[i]!; const s = i < 3; return { [`b${n}`]: rect(x, y, w, h, { radius: 32 }), [`num${n}`]: { ...rect(x + 32, y + 28, w - 50, s ? 124 : 70), text: v, px: s ? 112 : 58, color: ON[i]! }, [`label${n}`]: { ...rect(x + 32, y + (s ? 160 : 98), w - 56, 72), text: l, px: s ? 30 : 26, color: ON[i]! } } }) } },
    { id: 's12', title: 'Results', purpose: 'The budget tiles stand up as six weekly columns with a creator riding on each; three targets sit on the right.', place: { ...HEAD, ...kt('Results  ·  sample targets', 'Saves tell us it worked', { px: 72 }),
      ...each((n, i) => { const h = CHART[i]!, x = 80 + i * 164; return { [`b${n}`]: rect(x, 950 - h, 140, h, { radius: 28 }), [`p${n}`]: rect(x + 10, 950 - h - 132, 120, 120, { radius: 36 }), [`num${n}`]: { ...rect(x + 38, 950 - h + 22, 100, 54), text: `${[2, 3, 5, 6, 9, 7][i]}K`, px: 44, color: ON[i]! }, [`week${n}`]: { ...rect(x + 12, 968, 130, 34), text: `Week ${n}` } } }),
      metric1: { ...rect(1180, 320, 640, 96), text: '32K' }, text1: { ...rect(1180, 420, 640, 80), text: 'saves across all posts, our first sign that people plan to come back' },
      metric2: { ...rect(1180, 540, 640, 96), text: '$0.40' }, text2: { ...rect(1180, 640, 640, 80), text: 'per engaged view, fees included, or we rethink the format' },
      metric3: { ...rect(1180, 760, 640, 96), text: '1 in 5' }, text3: { ...rect(1180, 860, 640, 80), text: 'codes used a second time within a month of the campaign' } } },
    { id: 's13', title: 'Next steps', purpose: 'The columns and creators climb back into the casting wall, now scrolled on, with three next steps and the sign-off.', place: { ...HEAD, ...wall([-90, 110, -140]),
      kick: { ...rect(80, 270, 800, 34), text: 'Next steps' }, title: { ...rect(80, 324, 880, 260), text: 'Ready when\nyou are', px: 124 }, body: { ...rect(80, 630, 800, 200), text: 'This week: agree the line-up.\nNext week: send contracts and the brief.\nIn three weeks: the first pour goes live.', px: 34 }, text1: { ...rect(80, 900, 760, 44), text: 'hello@mellowtea.example', color: C.ink } } },
  ],
})
