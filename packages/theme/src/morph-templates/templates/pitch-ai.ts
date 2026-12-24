import { authored, at, rect, W, H } from '../author'
import type { Place } from '../author'

/**
 * AI Startup Pitch: one picture, cut in three. The port photograph on the cover is three slices hung slightly out of line; they squeeze into strips beside the problem, close into one clean
 * panorama for the solution, part into the three steps of the product, turn into the three founders, and hang out of line again for the last word. Six cobalt slats do the figures: two time
 * bars, three nested market blocks, six quarters of growth, three price panels, the winning column of the comparison, and one that floods the slide for the ask and splits into the use of
 * funds. Original choreography for SlidesDone.
 */
const C = { bg: '#07090F', panel: '#141926', line: '#2A3245', ink: '#F6F4EF', mute: '#A6AEBF', blue: '#3F6BFF', deep: '#1B2F7A', mid: '#2A49B8', ice: '#C9D8FF', night: '#0A1030' }
const HEAD = { brand: rect(80, 48, 206, 34), page: rect(1240, 50, 600, 32) }
const PORT = ['pitch-ai-port-a.webp', 'pitch-ai-port-b.webp', 'pitch-ai-port-c.webp'] as const
const ROAD = ['pitch-ai-road-a.webp', 'pitch-ai-road-b.webp', 'pitch-ai-road-c.webp'] as const
const FACE = ['pitch-ai-face-a.webp', 'pitch-ai-face-b.webp', 'pitch-ai-face-c.webp'] as const
/** the three slices, each in its own place, showing the matching third of a picture */
const slices = (art: readonly [string, string, string], places: [Place, Place, Place], extra: Partial<Place> = {}): Record<string, Place> => ({ s1: { ...places[0], art: art[0], ...extra }, s2: { ...places[1], art: art[1], ...extra }, s3: { ...places[2], art: art[2], ...extra } })
/** three equal slices of one band: with no gap they are one picture */
const band = (x: number, y: number, w: number, h: number, gap = 0): [Place, Place, Place] => { const cw = (w - 2 * gap) / 3; return [rect(x, y, cw, h), rect(x + cw + gap, y, cw, h), rect(x + 2 * (cw + gap), y, cw, h)] }

export const PITCH_AI = authored(
  {
    id: 'pitch-ai', category: 'pitch', addedOn: '2026-12-24', fillPictures: ['wide'], name: 'AI Startup Pitch', tagline: 'One picture, cut in three, that keeps falling into place',
    description: 'A dark investor deck in the order investors read: problem, solution, how it works, proof, market, traction, model, competition, moat, team and ask. One photograph cut into three slices parts, closes and turns into the team, while cobalt slats become every chart.',
    audience: 'The AI Startup Pitch template suits founders of AI products, agents and platforms who are raising a round: seed and series A investor decks, demo days, accelerator applications and partner pitches for software that does real work.',
    topics: ['ai startup', 'ai agent', 'ai agents', 'ai platform', 'machine learning startup', 'ai company', 'ai product', 'ai investor deck', 'pitch deck', 'seed round', 'fundraising', 'investor pitch', 'investor deck', 'investor', 'startup', 'seed', 'series a', 'automation startup'],
    fonts: { heading: 'DM Sans', body: 'IBM Plex Sans' }, background: C.bg,
    colors: { background: C.bg, surface: C.panel, textPrimary: C.ink, textSecondary: C.mute, primary: C.blue, secondary: C.ice, accent: C.blue, onPrimary: '#FFFFFF' },
  },
  {
    objects: {
      wide: { kind: 'image', art: 'pitch-ai-truck.webp', alt: 'A delivery truck crossing a dark street', fit: 'cover', park: 'l' },
      s1: { kind: 'image', art: PORT[0], alt: 'Harbour cranes standing over a lit quay at dusk', fit: 'cover', park: 't' },
      s2: { kind: 'image', art: PORT[1], alt: 'Harbour cranes standing over a lit quay at dusk', fit: 'cover', park: 'b' },
      s3: { kind: 'image', art: PORT[2], alt: 'Harbour cranes standing over a lit quay at dusk', fit: 'cover', park: 't' },
      row1: { kind: 'shape', fill: C.line }, row2: { kind: 'shape', fill: C.line }, row3: { kind: 'shape', fill: C.line }, row4: { kind: 'shape', fill: C.line },
      v1: { kind: 'shape', fill: C.blue, park: 'b' }, v2: { kind: 'shape', fill: C.blue, park: 'b' }, v3: { kind: 'shape', fill: C.blue, park: 'b' },
      v4: { kind: 'shape', fill: C.blue, park: 'b' }, v5: { kind: 'shape', fill: C.blue, park: 'b' }, v6: { kind: 'shape', fill: C.blue, park: 'b' },
      brand: { kind: 'text', text: 'Portline', px: 28, weight: 700, color: C.ink },
      page: { kind: 'text', text: 'Seed round, 2026', px: 22, weight: 500, color: C.mute, align: 'r' },
      k: { kind: 'text', text: '', px: 26, weight: 500, color: C.ice },
      title: { kind: 'text', text: '', px: 76, weight: 600, color: C.ink, face: 'heading', lh: 1.04, spc: -2.5 },
      body: { kind: 'text', text: '', px: 32, weight: 400, color: C.mute, lh: 1.45 },
      stat1: { kind: 'text', text: '', px: 88, weight: 600, color: C.ink, face: 'heading', lh: 1, spc: -3 }, stat2: { kind: 'text', text: '', px: 88, weight: 600, color: C.ink, face: 'heading', lh: 1, spc: -3 }, stat3: { kind: 'text', text: '', px: 88, weight: 600, color: C.ink, face: 'heading', lh: 1, spc: -3 },
      stat4: { kind: 'text', text: '$4M', px: 320, weight: 600, color: '#FFFFFF', face: 'heading', lh: 1, spc: -10 },
      h1: { kind: 'text', text: '', px: 38, weight: 600, color: C.ink, face: 'heading', lh: 1.15, spc: -0.5 }, b1: { kind: 'text', text: '', px: 28, weight: 400, color: C.mute, lh: 1.42 },
      h2: { kind: 'text', text: '', px: 38, weight: 600, color: C.ink, face: 'heading', lh: 1.15, spc: -0.5 }, b2: { kind: 'text', text: '', px: 28, weight: 400, color: C.mute, lh: 1.42 },
      h3: { kind: 'text', text: '', px: 38, weight: 600, color: C.ink, face: 'heading', lh: 1.15, spc: -0.5 }, b3: { kind: 'text', text: '', px: 28, weight: 400, color: C.mute, lh: 1.42 },
      q1: { kind: 'text', text: '', px: 26, weight: 500, color: C.mute, align: 'ctr' }, q2: { kind: 'text', text: '', px: 26, weight: 500, color: C.mute, align: 'ctr' }, q3: { kind: 'text', text: '', px: 26, weight: 500, color: C.mute, align: 'ctr' },
      q4: { kind: 'text', text: '', px: 26, weight: 500, color: C.mute, align: 'ctr' }, q5: { kind: 'text', text: '', px: 26, weight: 500, color: C.mute, align: 'ctr' }, q6: { kind: 'text', text: '', px: 26, weight: 500, color: C.mute, align: 'ctr' },
      col1: { kind: 'text', text: '', px: 30, weight: 600, color: C.mute, face: 'heading' }, col2: { kind: 'text', text: '', px: 30, weight: 600, color: C.mute, face: 'heading' }, col3: { kind: 'text', text: '', px: 34, weight: 700, color: '#FFFFFF', face: 'heading' },
      label1: { kind: 'text', text: '', px: 30, weight: 500, color: C.ink }, label2: { kind: 'text', text: '', px: 30, weight: 500, color: C.ink }, label3: { kind: 'text', text: '', px: 30, weight: 500, color: C.ink }, label4: { kind: 'text', text: '', px: 30, weight: 500, color: C.ink },
      x11: { kind: 'text', text: '', px: 28, color: C.mute }, x21: { kind: 'text', text: '', px: 28, color: C.mute }, x31: { kind: 'text', text: '', px: 28, color: C.mute }, x41: { kind: 'text', text: '', px: 28, color: C.mute },
      x12: { kind: 'text', text: '', px: 28, color: C.mute }, x22: { kind: 'text', text: '', px: 28, color: C.mute }, x32: { kind: 'text', text: '', px: 28, color: C.mute }, x42: { kind: 'text', text: '', px: 28, color: C.mute },
      x13: { kind: 'text', text: '', px: 30, weight: 600, color: '#FFFFFF' }, x23: { kind: 'text', text: '', px: 30, weight: 600, color: '#FFFFFF' }, x33: { kind: 'text', text: '', px: 30, weight: 600, color: '#FFFFFF' }, x43: { kind: 'text', text: '', px: 30, weight: 600, color: '#FFFFFF' },
      note: { kind: 'text', text: '', px: 24, weight: 400, color: C.mute, lh: 1.4 },
      contact: { kind: 'text', text: '', px: 32, weight: 500, color: C.ink, lh: 1.5, align: 'r' },
    },
    order: ['wide', 'v1', 'v2', 'v3', 'v4', 'v5', 'v6', 's1', 's2', 's3', 'row1', 'row2', 'row3', 'row4', 'brand', 'page', 'k', 'title', 'body', 'stat1', 'stat2', 'stat3', 'stat4', 'h1', 'b1', 'h2', 'b2', 'h3', 'b3', 'q1', 'q2', 'q3', 'q4', 'q5', 'q6',
      'col1', 'col2', 'col3', 'label1', 'label2', 'label3', 'label4', 'x11', 'x21', 'x31', 'x41', 'x12', 'x22', 'x32', 'x42', 'x13', 'x23', 'x33', 'x43', 'note', 'contact'],
    scenes: [
      {
        id: 's1', title: 'Cover', purpose: 'The opening: one port photograph cut into three slices that hang slightly out of line; the company name is very large across the evening sky.',
        place: {
          ...slices(PORT, [rect(0, -190, 636, 1194), rect(642, -120, 636, 1194), rect(1284, -50, 636, 1194)]), page: at(HEAD.page, { color: C.ink }),
          brand: { ...rect(80, 140, 1760, 290), px: 240 }, title: { ...rect(92, 430, 1300, 80), text: 'AI agents that clear freight paperwork', px: 60 },
        },
      },
      {
        id: 's2', title: 'Problem', purpose: 'The slices squeeze into three narrow strips on the right; the problem takes the space they leave, with two sample figures.',
        place: {
          ...slices(PORT, [rect(1300, 0, 190, 860), rect(1506, 110, 190, 860), rect(1712, 220, 208, 860)]), brand: HEAD.brand,
          k: { ...rect(80, 200, 700, 36), text: 'Problem' }, title: { ...rect(80, 250, 1160, 320), text: 'Freight moves by ship. Its paperwork still moves by hand.', px: 96 },
          stat1: { ...rect(80, 700, 480, 92), text: '4 h' }, b1: { ...rect(80, 806, 460, 90), text: 'of typing for each shipment, across 40 documents' },
          stat2: { ...rect(640, 700, 480, 92), text: '1 in 6' }, b2: { ...rect(640, 806, 460, 90), text: 'filings is sent back to be fixed' },
          note: { ...rect(80, 968, 900, 40), text: 'Sample figures.' },
        },
      },
      {
        id: 's3', title: 'Solution', purpose: 'The three slices close without a gap into one panorama of moving traffic; one sentence says what the product does.',
        place: {
          ...slices(ROAD, [rect(0, 0, 642, 600), rect(640, 0, 642, 600), rect(1280, 0, 640, 600)]), v1: rect(0, 600, 640, 12),
          k: { ...rect(80, 680, 400, 36), text: 'Solution' }, title: { ...rect(80, 730, 1080, 250), text: 'Portline reads, checks and files every document', px: 80 },
          body: { ...rect(1240, 742, 600, 240), text: 'Drop in the papers for a shipment. Agents fill the forms, catch the mistakes and ask a person only when they are not sure.', px: 30 },
        },
      },
      {
        id: 's4', title: 'How it works', purpose: 'The panorama parts into three equal pictures, one for each step; cobalt lines grow under them.',
        place: {
          ...slices(ROAD, band(80, 330, 1760, 390, 40)), ...HEAD,
          k: { ...rect(80, 140, 700, 36), text: 'How it works' }, title: { ...rect(80, 190, 1500, 90), text: 'Three agents, one shipment file' },
          v1: rect(80, 720, 560, 12), v2: rect(680, 720, 560, 12), v3: rect(1280, 720, 560, 12),
          h1: { ...rect(80, 772, 540, 50), text: 'The reader' }, b1: { ...rect(80, 832, 520, 130), text: 'Turns scans, emails and PDFs into clean, linked data.' },
          h2: { ...rect(680, 772, 540, 50), text: 'The checker' }, b2: { ...rect(680, 832, 520, 130), text: 'Compares every line with the order and the customs rules.' },
          h3: { ...rect(1280, 772, 540, 50), text: 'The filer' }, b3: { ...rect(1280, 832, 520, 130), text: 'Sends the filing and keeps a record a person can follow.' },
        },
      },
      {
        id: 's5', title: 'Proof', purpose: 'Two of the lines swell into time bars: the long one is the work by hand, the short one is the work with the product.',
        place: {
          ...HEAD, k: { ...rect(80, 140, 700, 36), text: 'Proof: one filing, timed' }, title: { ...rect(80, 190, 1300, 180), text: 'An afternoon of work becomes a coffee break', px: 80 },
          h1: { ...rect(80, 430, 700, 50), text: 'By hand' }, v1: rect(80, 490, 1760, 150, { fill: C.line }), stat1: { ...rect(120, 521, 600, 90), text: '4 h 10 min', px: 80 },
          h2: { ...rect(80, 690, 700, 50), text: 'With Portline' }, v2: rect(80, 750, 70, 150), stat2: { ...rect(190, 781, 500, 90), text: '9 min', px: 80 },
          b2: { ...rect(690, 786, 900, 84), text: 'Seven minutes of agents, two minutes of a person looking it over and pressing send.' },
          note: { ...rect(80, 968, 900, 40), text: 'Sample figures. Bars are drawn to scale.' },
        },
      },
      {
        id: 's6', title: 'Market', purpose: 'The bars grow into three nested blocks: the whole market, the part we can serve, and the part we can win first.',
        place: {
          ...HEAD, k: { ...rect(80, 200, 700, 36), text: 'Market' }, title: { ...rect(80, 250, 700, 270), text: 'We start where the forms are worst', px: 80 },
          body: { ...rect(80, 560, 640, 200), text: 'Cold food and medicine need the most papers and lose the most when a truck waits.', px: 30 },
          v1: rect(880, 160, 960, 800, { fill: C.deep }), v2: rect(1120, 390, 720, 570, { fill: C.mid }), v3: rect(1380, 640, 460, 320, { fill: C.blue }),
          stat1: { ...rect(925, 195, 420, 76), text: '$18B', px: 70 }, b1: { ...rect(925, 280, 860, 44), text: 'All freight paperwork services', color: C.ice },
          stat2: { ...rect(1165, 425, 420, 76), text: '$4B', px: 70 }, b2: { ...rect(1165, 510, 640, 44), text: 'Mid-size freight forwarders', color: C.ice },
          stat3: { ...rect(1425, 675, 390, 76), text: '$600M', px: 70 }, b3: { ...rect(1425, 760, 390, 90), text: 'Cold chain in Europe and the Gulf', color: '#FFFFFF' },
          note: { ...rect(80, 916, 700, 40), text: 'Sample figures, per year.' },
        },
      },
      {
        id: 's7', title: 'Traction', purpose: 'The three blocks slim down into columns and three more rise beside them: six quarters of growth.',
        place: {
          ...HEAD, k: { ...rect(80, 200, 640, 36), text: 'Traction' }, title: { ...rect(80, 250, 640, 270), text: 'Shipments double every quarter', px: 80 },
          stat1: { ...rect(80, 640, 560, 92), text: '12,400' }, b1: { ...rect(80, 746, 560, 130), text: 'shipments cleared last quarter for 31 paying customers' },
          v1: rect(860, 874, 140, 26, { fill: C.deep }), v2: rect(1028, 856, 140, 44, { fill: C.deep }), v3: rect(1196, 812, 140, 88, { fill: C.mid }), v4: rect(1364, 724, 140, 176, { fill: C.mid }), v5: rect(1532, 550, 140, 350, { fill: C.blue }), v6: rect(1700, 200, 140, 700, { fill: C.blue }),
          q1: { ...rect(850, 920, 160, 36), text: 'Q3' }, q2: { ...rect(1018, 920, 160, 36), text: 'Q4' }, q3: { ...rect(1186, 920, 160, 36), text: 'Q1' }, q4: { ...rect(1354, 920, 160, 36), text: 'Q2' }, q5: { ...rect(1522, 920, 160, 36), text: 'Q3' }, q6: { ...rect(1690, 920, 160, 36), text: 'Q4' },
          note: { ...rect(80, 916, 640, 40), text: 'Sample figures.' },
        },
      },
      {
        id: 's8', title: 'Business model', purpose: 'The columns merge into three price panels; the middle one, the plan most customers choose, lights up.',
        place: {
          ...HEAD, k: { ...rect(80, 140, 700, 36), text: 'Business model' }, title: { ...rect(80, 190, 1700, 90), text: 'Customers pay for each shipment we clear' },
          v1: rect(80, 370, 560, 520, { fill: C.panel }), v2: rect(680, 330, 560, 600, { fill: C.blue }), v3: rect(1280, 370, 560, 520, { fill: C.panel }),
          h1: { ...rect(125, 420, 470, 50), text: 'Pay as you go' }, stat1: { ...rect(125, 510, 470, 110), text: '$14', px: 100 }, b1: { ...rect(125, 660, 460, 180), text: 'for each shipment, with no contract. Good for trying us out.' },
          h2: { ...rect(725, 385, 470, 50), text: 'Team' }, stat2: { ...rect(725, 475, 470, 110), text: '$9', px: 100 }, b2: { ...rect(725, 625, 460, 220), text: 'for each shipment, from 500 a month. Most customers move here within a quarter.', color: '#FFFFFF' },
          h3: { ...rect(1325, 420, 470, 50), text: 'Network' }, stat3: { ...rect(1325, 510, 470, 110), text: 'Custom', px: 100 }, b3: { ...rect(1325, 660, 460, 180), text: 'for groups with many offices, their own rules and their own record keeping.' },
          note: { ...rect(80, 968, 900, 40), text: 'Sample prices.' },
        },
      },
      {
        id: 's9', title: 'Competition', purpose: 'The lit panel slides to the right and becomes our column in a plain comparison with the two other ways of doing the job.',
        place: {
          ...HEAD, k: { ...rect(80, 140, 700, 36), text: 'Competition' }, title: { ...rect(80, 190, 1500, 90), text: 'What a forwarder can choose today' },
          v2: rect(1380, 330, 460, 620, { fill: C.blue }),
          col1: { ...rect(560, 370, 340, 42), text: 'Doing it by hand' }, col2: { ...rect(960, 370, 380, 42), text: 'Form software' }, col3: { ...rect(1420, 368, 380, 46), text: 'Portline' },
          row1: rect(80, 440, 1760, 2), row2: rect(80, 566, 1760, 2), row3: rect(80, 692, 1760, 2), row4: rect(80, 818, 1760, 2),
          label1: { ...rect(80, 484, 440, 42), text: 'Time for one shipment' }, x11: { ...rect(560, 485, 360, 40), text: 'About 4 hours' }, x12: { ...rect(960, 485, 380, 40), text: 'About 2 hours' }, x13: { ...rect(1420, 484, 390, 42), text: '9 minutes' },
          label2: { ...rect(80, 610, 440, 42), text: 'Reads any document' }, x21: { ...rect(560, 611, 360, 40), text: 'Yes, slowly' }, x22: { ...rect(960, 611, 380, 40), text: 'Fixed templates only' }, x23: { ...rect(1420, 610, 390, 42), text: 'Yes, any layout' },
          label3: { ...rect(80, 736, 440, 42), text: 'Catches mistakes' }, x31: { ...rect(560, 737, 360, 40), text: 'Sometimes' }, x32: { ...rect(960, 737, 380, 40), text: 'Missing fields only' }, x33: { ...rect(1420, 736, 390, 42), text: 'Before it is filed' },
          label4: { ...rect(80, 862, 440, 42), text: 'Set-up time' }, x41: { ...rect(560, 863, 360, 40), text: 'None' }, x42: { ...rect(960, 863, 380, 40), text: 'Three months' }, x43: { ...rect(1420, 862, 390, 42), text: 'One afternoon' },
          note: { ...rect(80, 990, 900, 40), text: 'Sample comparison.' },
        },
      },
      {
        id: 's10', title: 'Why it lasts', purpose: 'A truck rolls in from the left and fills half the slide; three reasons on the right say why the product gets harder to copy.',
        place: {
          wide: rect(0, 0, 940, H), brand: HEAD.brand, page: HEAD.page, v2: rect(940, 0, 12, H, { fill: C.blue }),
          k: { ...rect(1040, 150, 700, 36), text: 'Why it lasts' }, title: { ...rect(1040, 200, 800, 170), text: 'Every filing makes the next one better', px: 72 },
          h1: { ...rect(1040, 440, 780, 50), text: 'Answers nobody else has' }, b1: { ...rect(1040, 496, 780, 84), text: 'We see which filings pass and which come back, and why.' },
          h2: { ...rect(1040, 620, 780, 50), text: 'Built into the working day' }, b2: { ...rect(1040, 676, 780, 84), text: 'Portline sits in the inbox and the booking system.' },
          h3: { ...rect(1040, 800, 780, 50), text: 'A record people can trust' }, b3: { ...rect(1040, 856, 780, 84), text: 'Each step is logged, so a person can check or undo it.' },
        },
      },
      {
        id: 's11', title: 'Team', purpose: 'The three slices return as three portraits of the founders, side by side, with names and what each has done.',
        place: {
          ...slices(FACE, band(80, 310, 1760, 440, 40)), ...HEAD,
          k: { ...rect(80, 140, 700, 36), text: 'Team' }, title: { ...rect(80, 190, 1500, 90), text: 'We have stood on that quay at 3 am' },
          v1: rect(80, 750, 560, 12), v2: rect(680, 750, 560, 12), v3: rect(1280, 750, 560, 12),
          h1: { ...rect(80, 796, 540, 50), text: 'Marek Dolan' }, b1: { ...rect(80, 852, 540, 90), text: 'CEO. Ran a freight desk for eight years.' },
          h2: { ...rect(680, 796, 540, 50), text: 'Tilda Rowe' }, b2: { ...rect(680, 852, 540, 90), text: 'CTO. Built document models for banks.' },
          h3: { ...rect(1280, 796, 540, 50), text: 'Idris Vane' }, b3: { ...rect(1280, 852, 540, 90), text: 'Product. Former customs officer.' },
          note: { ...rect(80, 990, 900, 40), text: 'Sample team.' },
        },
      },
      {
        id: 's12', title: 'The ask', purpose: 'One cobalt line floods the whole slide; the amount is as large as it can be, and three lighter slats split it into what it pays for.',
        place: {
          v1: rect(0, 0, W, H, { fill: C.blue }), brand: at(HEAD.brand, { color: '#FFFFFF' }), page: at(HEAD.page, { color: '#FFFFFF' }),
          k: { ...rect(80, 150, 900, 36), text: 'The ask', color: '#FFFFFF' }, title: { ...rect(80, 196, 1300, 90), text: 'We are raising a seed round', color: '#FFFFFF' }, stat4: { ...rect(80, 290, 1000, 360) },
          body: { ...rect(1140, 390, 700, 190), text: 'to reach 200 customers and three new countries in the next eighteen months.', px: 40, color: '#FFFFFF' },
          v2: rect(80, 680, 880, 200, { fill: C.night }), v3: rect(960, 680, 528, 200, { fill: C.deep }), v4: rect(1488, 680, 352, 200, { fill: C.ice }),
          stat1: { ...rect(115, 712, 400, 74), text: '50%', px: 68, color: '#FFFFFF' }, b1: { ...rect(115, 800, 800, 44), text: 'Product and agents', color: '#FFFFFF' },
          stat2: { ...rect(995, 712, 400, 74), text: '30%', px: 68, color: '#FFFFFF' }, b2: { ...rect(995, 800, 460, 44), text: 'Sales in new countries', color: '#FFFFFF' },
          stat3: { ...rect(1523, 712, 290, 74), text: '20%', px: 68, color: C.night }, b3: { ...rect(1523, 800, 290, 44), text: 'Safety and rules', color: C.night },
          note: { ...rect(80, 920, 900, 40), text: 'Sample figures.', color: '#FFFFFF' },
        },
      },
      {
        id: 's13', title: 'Closing', purpose: 'The blue drains away and the three slices of the port hang out of line again, the other way round, behind the last words and the contact details.',
        place: {
          ...slices(PORT, [rect(0, -50, 636, 1194), rect(642, -120, 636, 1194), rect(1284, -190, 636, 1194)]), ...HEAD, page: at(HEAD.page, { color: C.ink }),
          title: { ...rect(80, 150, 1140, 260), text: 'Let us get\nthings moving', px: 116 }, contact: { ...rect(1310, 160, 530, 160), text: 'raise@yourcompany.com\nyourcompany.com\n+00 000 000 0000' },
        },
      },
    ],
  },
)
