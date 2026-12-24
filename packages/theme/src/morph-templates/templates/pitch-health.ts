import { authored, at, rect } from '../author'
import type { Place } from '../author'

/**
 * Healthtech Pitch: rows of long soft pills, some holding a photograph and some only a colour, that slide past each other like beads on a string. The coral one floods the slide for the
 * silence after a hospital stay; then the same pills are bars, a ten-day plan, the two sides of a phone call, before and after, nested markets, a chain of payments and columns of growth.
 * Three photographs round into the founders. The rows come back in the opposite order for the last word. Every pill keeps one corner radius, so a change of size never shows two outlines.
 * Original choreography for SlidesDone.
 */
const C = { bg: '#FBF6F0', ink: '#22304A', soft: '#55617A', coral: '#F0805F', sky: '#CFE0EE', blush: '#F6D9CC', sage: '#C6D8C4', sun: '#F4CF8B' }
const R = 400
const HEAD = { brand: rect(80, 52, 500, 36), page: rect(1240, 54, 600, 32) }
/** covers the whole slide with the rounded corners outside it */
const FLOOD = rect(-120, -120, 2160, 1320)
const CALL = 'pitch-health-call.webp', SMILE = 'pitch-health-smile.webp', HANDS = 'pitch-health-hands.webp', WALK = 'pitch-health-walk.webp'
const ctr = (x: number, y: number, w: number, h: number, text: string, more: Partial<Place> = {}): Place => ({ ...rect(x, y, w, h), text, ...more })

export const PITCH_HEALTH = authored(
  {
    id: 'pitch-health', category: 'pitch', addedOn: '2026-12-24', fillPictures: ['p1', 'p2', 'p3'], name: 'Healthtech Pitch', tagline: 'Soft rows of colour and people that slide into every chart',
    description: 'A warm, light investor deck for health and care companies. Long rounded shapes with calm photographs slide past each other and become the numbers, a ten-day care plan, a phone conversation, the market, the business model, growth and the founders.',
    audience: 'The Healthtech Pitch template suits founders of digital health, telehealth, home care, medtech and wellness companies who present to investors, hospital partners, insurers or grant panels and want to keep people at the centre.',
    topics: ['healthtech', 'health startup', 'digital health', 'telehealth', 'home care', 'patient care', 'medtech', 'healthcare pitch', 'wellness startup', 'hospital partnership', 'care platform', 'investor pitch', 'investor deck', 'investor', 'startup', 'seed', 'series a', 'fundraising', 'pitch deck'],
    fonts: { heading: 'Lora', body: 'DM Sans' }, background: C.bg,
    colors: { background: C.bg, surface: '#FFFFFF', textPrimary: C.ink, textSecondary: C.soft, primary: C.coral, secondary: C.sky, accent: C.coral, onPrimary: C.ink },
  },
  {
    objects: {
      p1: { kind: 'image', art: CALL, alt: 'An older woman smiling while she talks on the phone at home', fit: 'cover', radius: R, park: 'l' },
      p2: { kind: 'image', art: SMILE, alt: 'An older woman smiling at her front door', fit: 'cover', radius: R, park: 'r' },
      p3: { kind: 'image', art: HANDS, alt: 'A doctor gently holding the hand of a patient', fit: 'cover', radius: R, park: 'r' },
      q1: { kind: 'shape', fill: C.coral, radius: R, park: 'r' }, q2: { kind: 'shape', fill: C.sky, radius: R, park: 'l' }, q3: { kind: 'shape', fill: C.blush, radius: R, park: 'r' },
      q4: { kind: 'shape', fill: C.sage, radius: R, park: 'l' }, q5: { kind: 'shape', fill: C.sun, radius: R, park: 'r' },
      brand: { kind: 'text', text: 'Homeward', px: 30, weight: 600, color: C.ink, face: 'heading' },
      page: { kind: 'text', text: 'Investor deck, 2026', px: 22, weight: 500, color: C.soft, align: 'r' },
      title: { kind: 'text', text: '', px: 84, weight: 500, color: C.ink, face: 'heading', lh: 1.08, spc: -1.5 },
      body: { kind: 'text', text: '', px: 32, weight: 400, color: C.soft, lh: 1.45 },
      stat1: { kind: 'text', text: '', px: 76, weight: 500, color: C.ink, face: 'heading', lh: 1 }, stat2: { kind: 'text', text: '', px: 76, weight: 500, color: C.ink, face: 'heading', lh: 1 }, stat3: { kind: 'text', text: '', px: 76, weight: 500, color: C.ink, face: 'heading', lh: 1 },
      h1: { kind: 'text', text: '', px: 34, weight: 500, color: C.ink, lh: 1.3 }, h2: { kind: 'text', text: '', px: 34, weight: 500, color: C.ink, lh: 1.3 }, h3: { kind: 'text', text: '', px: 34, weight: 500, color: C.ink, lh: 1.3 }, h4: { kind: 'text', text: '', px: 34, weight: 500, color: C.ink, lh: 1.3 },
      b1: { kind: 'text', text: '', px: 28, color: C.soft, lh: 1.42 }, b2: { kind: 'text', text: '', px: 28, color: C.soft, lh: 1.42 }, b3: { kind: 'text', text: '', px: 28, color: C.soft, lh: 1.42 },
      num1: { kind: 'text', text: '', px: 52, weight: 500, color: C.ink, face: 'heading', align: 'ctr', lh: 1.1 }, num2: { kind: 'text', text: '', px: 52, weight: 500, color: C.ink, face: 'heading', align: 'ctr', lh: 1.1 }, num3: { kind: 'text', text: '', px: 52, weight: 500, color: C.ink, face: 'heading', align: 'ctr', lh: 1.1 },
      num4: { kind: 'text', text: '', px: 52, weight: 500, color: C.ink, face: 'heading', align: 'ctr', lh: 1.1 }, num5: { kind: 'text', text: '', px: 52, weight: 500, color: C.ink, face: 'heading', align: 'ctr', lh: 1.1 },
      label1: { kind: 'text', text: '', px: 26, weight: 500, color: C.soft, align: 'ctr', lh: 1.4 }, label2: { kind: 'text', text: '', px: 26, weight: 500, color: C.soft, align: 'ctr', lh: 1.4 }, label3: { kind: 'text', text: '', px: 26, weight: 500, color: C.soft, align: 'ctr', lh: 1.4 },
      label4: { kind: 'text', text: '', px: 26, weight: 500, color: C.soft, align: 'ctr', lh: 1.4 }, label5: { kind: 'text', text: '', px: 26, weight: 500, color: C.soft, align: 'ctr', lh: 1.4 },
      name1: { kind: 'text', text: '', px: 40, weight: 500, color: C.ink, face: 'heading', align: 'ctr' }, name2: { kind: 'text', text: '', px: 40, weight: 500, color: C.ink, face: 'heading', align: 'ctr' }, name3: { kind: 'text', text: '', px: 40, weight: 500, color: C.ink, face: 'heading', align: 'ctr' },
      amount: { kind: 'text', text: '', px: 200, weight: 500, color: C.ink, face: 'heading', align: 'ctr', lh: 1 }, plan: { kind: 'text', text: '', px: 34, color: C.ink, align: 'ctr', lh: 1.4 },
      note: { kind: 'text', text: '', px: 24, color: C.soft, lh: 1.4 },
      contact: { kind: 'text', text: '', px: 32, weight: 500, color: C.ink, lh: 1.5, align: 'r' },
    },
    order: ['p2', 'q2', 'q3', 'q4', 'q5', 'q1', 'p1', 'p3', 'brand', 'page', 'title', 'body', 'stat1', 'stat2', 'stat3', 'h1', 'h2', 'h3', 'h4', 'b1', 'b2', 'b3', 'num1', 'num2', 'num3', 'num4', 'num5', 'label1', 'label2', 'label3', 'label4', 'label5',
      'name1', 'name2', 'name3', 'amount', 'plan', 'note', 'contact'],
    scenes: [
      {
        id: 's1', title: 'Cover', purpose: 'The opening: the company name above two long rows of soft pills, some holding a photograph, some only a colour.',
        place: {
          page: HEAD.page, title: { ...rect(80, 120, 1080, 210), text: 'Homeward', px: 180 }, body: { ...rect(1240, 190, 600, 100), text: 'Recovery care that comes home with the patient.', px: 34 },
          q2: rect(-260, 420, 520, 290), p1: rect(284, 420, 900, 290), q1: rect(1208, 420, 290, 290), q3: rect(1522, 420, 700, 290),
          q4: rect(-300, 734, 860, 290), q5: rect(584, 734, 290, 290), p3: rect(898, 734, 1200, 290),
        },
      },
      {
        id: 's2', title: 'Problem', purpose: 'The coral pill floods the slide and one photograph stays at the edge: the silence after leaving hospital, in one large sentence.',
        place: {
          brand: HEAD.brand, page: at(HEAD.page, { color: C.ink }), q1: FLOOD, p1: rect(1240, 730, 1000, 290), q5: rect(926, 730, 290, 290),
          title: { ...rect(80, 190, 1740, 510), text: 'The hospital sends you home. Then it goes quiet.', px: 146 }, body: { ...rect(80, 780, 760, 200), text: 'Healing carries on long after the discharge letter. That is the part with nobody on the line.', color: C.ink },
        },
      },
      {
        id: 's3', title: 'What goes wrong', purpose: 'The flood shrinks to the longest of three bars: the three things that go wrong at home, by how often.',
        place: {
          ...HEAD, title: { ...rect(80, 150, 1700, 110), text: 'What goes wrong in the first ten days' },
          q1: rect(80, 350, 1640, 170), q2: rect(80, 550, 1200, 170), q3: rect(80, 750, 840, 170),
          stat1: { ...rect(140, 398, 230, 80), text: '41%' }, stat2: { ...rect(140, 598, 230, 80), text: '30%' }, stat3: { ...rect(140, 798, 230, 80), text: '21%' },
          h1: { ...rect(400, 410, 900, 50), text: 'miss or mix up a medicine' }, h2: { ...rect(400, 610, 800, 50), text: 'do not know who to call' }, h3: { ...rect(400, 810, 500, 50), text: 'stop moving out of worry' },
          note: { ...rect(80, 968, 900, 40), text: 'Sample figures, share of patients.' },
        },
      },
      {
        id: 's4', title: 'Solution', purpose: 'The bars shorten into three labels and a tall photograph of a patient at her own front door slides up beside the answer.',
        place: {
          ...HEAD, p2: rect(1360, 116, 480, 904), q4: rect(1120, 380, 216, 640),
          title: { ...rect(80, 220, 1000, 220), text: 'A nurse on the phone, every day, for ten days', px: 92 }, body: { ...rect(80, 490, 920, 150), text: 'The same nurse, at a time the patient chose, with the hospital notes already open.' },
          q1: rect(80, 780, 270, 110), h1: { ...rect(130, 813, 200, 48), text: 'Daily call' }, q2: rect(374, 780, 350, 110), h2: { ...rect(424, 813, 280, 48), text: 'Medicine check' }, q3: rect(748, 780, 340, 110), h3: { ...rect(798, 813, 280, 48), text: 'Same-day visit' },
        },
      },
      {
        id: 's5', title: 'How it works', purpose: 'The labels stretch along a line of ten days into the care plan: what happens, and for how long.',
        place: {
          ...HEAD, title: { ...rect(80, 150, 1500, 110), text: 'Ten days, planned in advance' },
          label1: ctr(80, 330, 176, 40, 'Day 1'), label2: ctr(432, 330, 176, 40, 'Day 3'), label3: ctr(1136, 330, 176, 40, 'Day 7'), label4: ctr(1664, 330, 176, 40, 'Day 10'),
          q1: rect(80, 400, 528, 120), h1: { ...rect(135, 437, 430, 48), text: 'Home safely, set up' }, q2: rect(80, 544, 1760, 120), h2: { ...rect(135, 581, 1200, 48), text: 'A call from the same nurse, every day' },
          q3: rect(432, 688, 880, 120), h3: { ...rect(487, 725, 780, 48), text: 'A visit whenever a call raises a worry' }, q4: rect(1136, 832, 704, 120), h4: { ...rect(1191, 869, 610, 48), text: 'Handover to the family doctor' },
        },
      },
      {
        id: 's6', title: 'The product', purpose: 'The plan breaks into the two sides of a phone call beside the patient, who is smiling: this is what the product sounds like.',
        place: {
          ...HEAD, p1: rect(80, 170, 780, 830), title: { ...rect(940, 150, 900, 100), text: 'One call, four minutes', px: 76 },
          q2: rect(940, 300, 720, 140), h1: { ...rect(995, 347, 620, 48), text: 'How did you sleep, Mrs Adair?' }, q1: rect(1180, 468, 660, 140), h2: { ...rect(1235, 515, 570, 48), text: 'Better. The knee is less angry.' },
          q4: rect(940, 636, 760, 140), h3: { ...rect(995, 683, 670, 48), text: 'Good. Shall we try the gate today?' }, q3: rect(1360, 804, 480, 140), h4: { ...rect(1415, 851, 390, 48), text: 'Yes. With the dog.' },
        },
      },
      {
        id: 's7', title: 'Results', purpose: 'Two bubbles stand up as tall columns, before and after, drawn to scale; a photograph of two hands lies under the sentence.',
        place: {
          ...HEAD, title: { ...rect(80, 200, 1020, 230), text: 'Fewer people had to go back to hospital', px: 96 }, body: { ...rect(80, 470, 900, 100), text: 'Return stays within thirty days, in our first pilot with one hospital.' },
          p3: rect(80, 650, 900, 290), q2: rect(1180, 200, 280, 720), num1: ctr(1200, 280, 240, 90, '18%', { px: 80 }), label1: ctr(1160, 940, 320, 44, 'Before'), q1: rect(1520, 480, 280, 440), num2: ctr(1540, 560, 240, 90, '11%', { px: 80 }), label2: ctr(1500, 940, 320, 44, 'With Homeward'),
          note: { ...rect(80, 1004, 900, 38), text: 'Sample figures. Columns are drawn to scale.' },
        },
      },
      {
        id: 's8', title: 'Market', purpose: 'The columns lie down inside each other: the whole market, the part we can reach, and where we start.',
        place: {
          ...HEAD, title: { ...rect(80, 150, 1600, 110), text: 'A large market, and a clear front door' },
          q2: rect(80, 330, 1760, 620), q3: rect(670, 420, 1110, 440), q1: rect(1240, 510, 480, 260),
          stat1: { ...rect(230, 540, 380, 80), text: '$24B' }, b1: { ...rect(230, 632, 380, 90), text: 'Care after a hospital stay' }, stat2: { ...rect(830, 540, 360, 80), text: '$3.2B' }, b2: { ...rect(830, 632, 380, 90), text: 'Joint and heart surgery' },
          stat3: { ...rect(1330, 560, 330, 80), text: '$210M' }, b3: { ...rect(1330, 652, 330, 48), text: 'Our first cities', color: C.ink }, note: { ...rect(80, 984, 900, 40), text: 'Sample figures, per year.' },
        },
      },
      {
        id: 's9', title: 'Business model', purpose: 'The three shapes slide out into a chain, left to right: who pays, what we do, and what they save.',
        place: {
          ...HEAD, title: { ...rect(80, 150, 1600, 110), text: 'Hospitals pay. Patients never do.' },
          q2: rect(80, 360, 680, 280), q1: rect(620, 360, 680, 280), q3: rect(1160, 360, 680, 280),
          num1: ctr(130, 465, 460, 80, '$190', { px: 68 }), num2: ctr(700, 465, 520, 80, '10 days', { px: 68 }), num3: ctr(1240, 465, 520, 80, '$1,400', { px: 68 }),
          b1: { ...rect(130, 690, 460, 130), text: 'What a hospital pays us for each patient sent home.' }, b2: { ...rect(700, 690, 460, 130), text: 'What the patient gets: a nurse, a plan and a visit if needed.' }, b3: { ...rect(1270, 690, 480, 130), text: 'What the hospital saves, on average, when a return stay is avoided.' },
          note: { ...rect(80, 968, 900, 40), text: 'Sample figures.' },
        },
      },
      {
        id: 's10', title: 'Traction', purpose: 'The chain stands up as five growing columns: patients cared for, half-year by half-year.',
        place: {
          ...HEAD, title: { ...rect(80, 220, 660, 300), text: 'From one ward to fourteen hospitals' }, body: { ...rect(80, 560, 560, 200), text: 'Nine of them came to us because another hospital told them to.' },
          q2: rect(800, 872, 184, 38), q3: rect(1014, 808, 184, 102), q4: rect(1228, 694, 184, 216), q5: rect(1442, 503, 184, 407), q1: rect(1656, 210, 184, 700),
          num1: ctr(800, 804, 184, 60, '90', { px: 44 }), num2: ctr(1014, 740, 184, 60, '240', { px: 44 }), num3: ctr(1228, 626, 184, 60, '510', { px: 44 }), num4: ctr(1442, 435, 184, 60, '960', { px: 44 }), num5: ctr(1656, 142, 184, 60, '1,650', { px: 44 }),
          label1: ctr(790, 930, 204, 44, 'Pilot'), label2: ctr(1004, 930, 204, 44, 'Early 25'), label3: ctr(1218, 930, 204, 44, 'Late 25'), label4: ctr(1432, 930, 204, 44, 'Early 26'), label5: ctr(1646, 930, 204, 44, 'Late 26'),
          note: { ...rect(80, 932, 680, 40), text: 'Sample figures, patients per half-year, drawn to scale.' },
        },
      },
      {
        id: 's11', title: 'Competition', purpose: 'The columns fall over into three bars of very different length: how many of the first ten days a patient hears from someone.',
        place: {
          ...HEAD, title: { ...rect(80, 150, 1760, 110), text: 'Days with a human voice, out of ten' },
          h1: { ...rect(80, 320, 700, 48), text: 'A leaflet and a website' }, q2: rect(80, 380, 24, 130), num1: ctr(130, 416, 120, 64, '0'),
          h2: { ...rect(80, 540, 700, 48), text: 'The hospital phone line' }, q3: rect(80, 600, 176, 130), num2: ctr(108, 636, 120, 64, '1'),
          h3: { ...rect(80, 760, 700, 48), text: 'Homeward' }, q1: rect(80, 820, 1760, 130), num3: ctr(1640, 856, 140, 64, '10'),
          b2: { ...rect(320, 620, 1100, 90), text: 'If the patient calls, and if somebody picks up.' }, note: { ...rect(80, 984, 900, 40), text: 'Sample comparison.' },
        },
      },
      {
        id: 's12', title: 'Team', purpose: 'Three photographs roll in and round into portraits of the founders, with their names and what they did before.',
        place: {
          ...HEAD, title: { ...rect(80, 140, 1600, 110), text: 'Two nurses and an engineer' },
          p1: { ...rect(160, 310, 420, 420), art: 'pitch-health-face-b.webp' }, p2: { ...rect(750, 310, 420, 420), art: 'pitch-health-face-c.webp' }, p3: { ...rect(1340, 310, 420, 420), art: 'pitch-health-face-a.webp' },
          name1: ctr(110, 770, 520, 56, 'Carla Benitz'), name2: ctr(700, 770, 520, 56, 'Samuel Oduro'), name3: ctr(1290, 770, 520, 56, 'Annika Strand'),
          label1: ctr(110, 836, 520, 90, 'CEO. Twelve years as a ward nurse.'), label2: ctr(700, 836, 520, 90, 'Head of care. Built a home visit team.'), label3: ctr(1290, 836, 520, 90, 'CTO. Made booking tools for clinics.'),
          note: { ...rect(80, 984, 900, 40), text: 'Sample team.' },
        },
      },
      {
        id: 's13', title: 'The ask', purpose: 'One portrait opens into a photograph of two people walking together that fills the slide; a pale round panel holds the amount.',
        place: {
          p2: { ...FLOOD, art: WALK }, q3: rect(80, 150, 900, 780, { fill: C.bg }),
          title: { ...rect(330, 250, 480, 70), text: 'We are raising', px: 56 }, amount: ctr(130, 350, 800, 220, '$3.5M'), plan: ctr(220, 610, 620, 160, 'to hire forty nurses, open in three more cities and finish a full clinical study.'),
          label2: ctr(280, 800, 500, 40, 'Sample figures'),
        },
      },
      {
        id: 's14', title: 'Closing', purpose: 'The rows of pills slide back in, in the opposite order from the cover, under the last sentence and the contact details.',
        place: {
          brand: HEAD.brand, page: HEAD.page, title: { ...rect(80, 130, 1160, 240), text: 'Let us bring more\npeople home', px: 104 }, contact: { ...rect(1240, 160, 600, 160), text: 'hello@yourcompany.com\nyourcompany.com\n+00 000 000 0000' },
          p3: rect(-180, 420, 900, 290), q5: rect(744, 420, 290, 290), q4: rect(1058, 420, 1100, 290),
          q3: rect(-300, 734, 700, 290), q1: rect(424, 734, 290, 290), p1: rect(738, 734, 900, 290), q2: rect(1662, 734, 520, 290),
        },
      },
    ],
  },
)
