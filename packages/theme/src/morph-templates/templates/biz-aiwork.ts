import { authored, at, rect, W, H } from '../author'
import type { Place } from '../author'

/**
 * AI at Work: people first, lamps on. One wall of photographs of people working late, and a camera: it stands beside the wall on the cover, flies into one picture until that picture is the
 * slide, pulls back out as the pictures re-flow into a row, a split screen, a tall panel, and returns to the wall at the end. The small amber lamp beside every section label swells until it
 * floods the slide for the one big decision, shrinks back to its place, and comes back as the disc that holds the budget. Four panels are the pilot steps, the training levels, the house rules,
 * the bars of the 90-day plan and the columns of the results. Original choreography for SlidesDone.
 */
const C = { bg: '#0B1416', panel: '#16272B', line: '#2C454A', ink: '#F4EFE6', mute: '#A9BBBC', amber: '#FFB84D', aqua: '#86CDC6', dark: '#1A1408' }
const HEAD = { brand: rect(80, 48, 500, 32), page: rect(1240, 48, 600, 32) }
const ART = { lamp: 'biz-aiwork-lamp.webp', night: 'biz-aiwork-night.webp', pair: 'biz-aiwork-pair.webp', call: 'biz-aiwork-call.webp', stock: 'biz-aiwork-stock.webp', draft: 'biz-aiwork-draft.webp', desk: 'biz-aiwork-desk.webp' }
/** the photo wall, in its own coordinates (1720 wide, 1080 high); the lamp picture has exactly the slide's shape, so the camera can fly into it */
const WALL: Record<string, Place> = { t2: rect(0, 0, 440, 500), t3: rect(0, 520, 440, 560), t1: rect(460, 0, 800, 450), t4: rect(460, 470, 390, 610), t5: rect(870, 470, 390, 610), t6: rect(1280, 0, 440, 620), t7: rect(1280, 640, 440, 440) }
/** the wall seen by a camera: zoom k, with the wall's corner at (x, y) */
const wall = (k: number, x: number, y: number): Record<string, Place> => Object.fromEntries(Object.entries(WALL).map(([id, p]) => [id, { x: x + p.x * k, y: y + p.y * k, w: p.w * k, h: p.h * k }]))
/** the amber lamp, a dot in front of the section label */
const dot = (x: number, y: number, d = 26): Place => rect(x, y, d, d)
const LX = 122 // the label starts after the dot
const VIEW = { x: -460 * 2.4, y: 0 }

export const BIZ_AIWORK = authored(
  {
    id: 'biz-aiwork', category: 'business', addedOn: '2026-12-24', fillPictures: ['t1', 't2', 't3', 't4', 't5', 't6', 't7'], name: 'AI at Work', tagline: 'A wall of people, and one lamp switched on',
    description: 'A dark, human deck for bringing AI into a company. A camera flies over one wall of photographs, into a picture and back out, while a small amber lamp grows into the big decision and four panels become the pilot, the training, the rules, the 90-day plan and the results.',
    audience: 'The AI at Work template suits leaders and project teams who are bringing AI into a company: adoption plans, pilot proposals, staff briefings, training kick-offs, policy talks and digital transformation updates.',
    topics: ['ai adoption', 'ai at work', 'ai transformation', 'ai strategy', 'ai assistant rollout', 'digital transformation', 'automation', 'generative ai', 'ai training', 'ai policy', 'change management', 'future of work'],
    fonts: { heading: 'Manrope', body: 'Inter' }, background: C.bg,
    colors: { background: C.bg, surface: C.panel, textPrimary: C.ink, textSecondary: C.mute, primary: C.amber, secondary: C.aqua, accent: C.amber, onPrimary: C.dark },
  },
  {
    objects: {
      t2: { kind: 'image', art: ART.call, alt: 'A man on a customer call at his desk', fit: 'cover', radius: 24, park: 'l' },
      t3: { kind: 'image', art: ART.stock, alt: 'A warehouse worker checking stock on a shelf', fit: 'cover', radius: 24, park: 'b' },
      t5: { kind: 'image', art: ART.desk, alt: 'Two people reviewing work under a desk lamp in the evening', fit: 'cover', radius: 24, park: 'b' },
      t6: { kind: 'image', art: ART.draft, alt: 'A designer drawing under a desk lamp', fit: 'cover', radius: 24, park: 'r' },
      t7: { kind: 'image', art: ART.night, alt: 'A team seen through an office window at night', fit: 'cover', radius: 24, park: 'r' },
      t4: { kind: 'image', art: ART.pair, alt: 'Two colleagues solving a problem at one screen', fit: 'cover', radius: 24, park: 'b' },
      t1: { kind: 'image', art: ART.lamp, alt: 'A woman working on a laptop beside a small warm lamp', fit: 'cover', radius: 24, park: 't' },
      veil: { kind: 'shape', fill: C.bg },
      v1: { kind: 'shape', fill: C.line, park: 't' }, v2: { kind: 'shape', fill: C.line, park: 't' }, v3: { kind: 'shape', fill: C.line, park: 't' },
      p1: { kind: 'shape', radius: 24, fill: C.panel, park: 'b' }, p2: { kind: 'shape', radius: 24, fill: C.panel, park: 'b' }, p3: { kind: 'shape', radius: 24, fill: C.panel, park: 'b' }, p4: { kind: 'shape', radius: 24, fill: C.panel, park: 'b' },
      lamp: { kind: 'shape', shape: 'ellipse', fill: C.amber },
      brand: { kind: 'text', text: 'Halden & Co', px: 24, weight: 700, color: C.ink },
      page: { kind: 'text', text: 'AI at work, 2026', px: 22, weight: 500, color: C.mute, align: 'r' },
      k: { kind: 'text', text: '', px: 26, weight: 600, color: C.amber },
      title: { kind: 'text', text: '', px: 72, weight: 700, color: C.ink, face: 'heading', lh: 1.08, spc: -2 },
      body: { kind: 'text', text: '', px: 30, weight: 400, color: C.mute, lh: 1.5 },
      stat1: { kind: 'text', text: '', px: 84, weight: 700, color: C.ink, face: 'heading', lh: 1, spc: -2 }, stat2: { kind: 'text', text: '', px: 84, weight: 700, color: C.ink, face: 'heading', lh: 1, spc: -2 },
      stat3: { kind: 'text', text: '', px: 84, weight: 700, color: C.ink, face: 'heading', lh: 1, spc: -2 }, stat4: { kind: 'text', text: '', px: 84, weight: 700, color: C.ink, face: 'heading', lh: 1, spc: -2 },
      h1: { kind: 'text', text: '', px: 36, weight: 700, color: C.ink, face: 'heading', lh: 1.15 }, b1: { kind: 'text', text: '', px: 27, weight: 400, color: C.mute, lh: 1.45 },
      h2: { kind: 'text', text: '', px: 36, weight: 700, color: C.ink, face: 'heading', lh: 1.15 }, b2: { kind: 'text', text: '', px: 27, weight: 400, color: C.mute, lh: 1.45 },
      h3: { kind: 'text', text: '', px: 36, weight: 700, color: C.ink, face: 'heading', lh: 1.15 }, b3: { kind: 'text', text: '', px: 27, weight: 400, color: C.mute, lh: 1.45 },
      h4: { kind: 'text', text: '', px: 36, weight: 700, color: C.ink, face: 'heading', lh: 1.15 }, b4: { kind: 'text', text: '', px: 27, weight: 400, color: C.mute, lh: 1.45 },
      day1: { kind: 'text', text: '', px: 32, weight: 700, color: C.amber, face: 'heading' }, day2: { kind: 'text', text: '', px: 32, weight: 700, color: C.amber, face: 'heading' }, day3: { kind: 'text', text: '', px: 32, weight: 700, color: C.amber, face: 'heading' },
      budget: { kind: 'text', text: '', px: 190, weight: 700, color: C.dark, face: 'heading', lh: 1, spc: -8, align: 'ctr' }, budgetNote: { kind: 'text', text: '', px: 32, weight: 500, color: C.dark, lh: 1.4, align: 'ctr' },
      note: { kind: 'text', text: '', px: 24, weight: 400, color: C.mute, lh: 1.4 },
      contact: { kind: 'text', text: '', px: 32, weight: 500, color: C.ink, lh: 1.6 },
    },
    order: ['t2', 't3', 't5', 't6', 't7', 't4', 't1', 'veil', 'v1', 'v2', 'v3', 'p1', 'p2', 'p3', 'p4', 'lamp', 'brand', 'page', 'k', 'title', 'body', 'stat1', 'stat2', 'stat3', 'stat4', 'h1', 'b1', 'h2', 'b2', 'h3', 'b3', 'h4', 'b4', 'day1', 'day2', 'day3', 'budget', 'budgetNote', 'note', 'contact'],
    scenes: [
      {
        id: 's1', title: 'Cover', purpose: 'The opening: the camera stands beside a wall of photographs of people at work; the name is on the left with a small lit lamp.',
        place: {
          ...wall(0.96, 800, 22), brand: HEAD.brand,
          lamp: dot(80, 337), k: { ...rect(LX, 332, 560, 36), text: 'A plan for people' }, title: { ...rect(80, 390, 660, 370), text: 'AI at\nwork', px: 170, },
          body: { ...rect(80, 790, 600, 140), text: 'Where it helps, how we start, and what stays with us.', px: 34 },
        },
      },
      {
        id: 's2', title: 'Why now', purpose: 'The camera flies into one picture until it fills the slide; the reason to act now is written in its dark corner.',
        place: {
          ...wall(2.4, VIEW.x, VIEW.y), veil: rect(0, 0, W, H, { a: 0.25 }), ...HEAD,
          lamp: dot(80, 157), k: { ...rect(LX, 152, 560, 36), text: 'Why now' }, title: { ...rect(80, 210, 1160, 320), text: 'The tools are ready.\nOur habits are not.', px: 104 },
          body: { ...rect(80, 462, 580, 150), text: 'Half of us already use AI at our desks (sample). Nobody has agreed how.', px: 30, color: C.ink },
        },
      },
      {
        id: 's3', title: 'Where it helps first', purpose: 'The camera pulls back and the pictures re-flow into four equal columns, one for each kind of work that gains first.',
        place: {
          ...HEAD, t2: rect(80, 340, 410, 420), t3: rect(530, 340, 410, 420), t6: rect(980, 340, 410, 420), t4: rect(1430, 340, 410, 420),
          lamp: dot(80, 157), k: { ...rect(LX, 152, 560, 36), text: 'Where it helps first' }, title: { ...rect(80, 206, 1600, 90), text: 'Four jobs that eat our week' },
          h1: { ...rect(80, 800, 400, 46), text: 'Answering' }, b1: { ...rect(80, 856, 390, 130), text: 'First replies to common customer questions.' },
          h2: { ...rect(530, 800, 400, 46), text: 'Checking' }, b2: { ...rect(530, 856, 390, 130), text: 'Stock lists and delivery notes against orders.' },
          h3: { ...rect(980, 800, 400, 46), text: 'Drafting' }, b3: { ...rect(980, 856, 390, 130), text: 'Quotes, briefs and first sketches to react to.' },
          h4: { ...rect(1430, 800, 400, 46), text: 'Finding' }, b4: { ...rect(1430, 856, 390, 130), text: 'The one paragraph we need in years of files.' },
        },
      },
      {
        id: 's4', title: 'One job up close', purpose: 'One picture grows to fill the left half; two panels compare the job before and after; the other pictures wait in a small row.',
        place: {
          t2: rect(0, 0, 900, H, { radius: 0 }), ...HEAD, t3: rect(1000, 860, 200, 140), t6: rect(1230, 860, 200, 140), t4: rect(1460, 860, 200, 140),
          lamp: dot(1000, 157), k: { ...rect(1042, 152, 560, 36), text: 'Up close: answering' }, title: { ...rect(1000, 206, 800, 170), text: 'A first reply in minutes,\nnot days', px: 68 },
          p1: rect(1000, 430, 405, 330), p2: rect(1435, 430, 405, 330, { fill: C.aqua }),
          stat1: { ...rect(1040, 475, 340, 90), text: '2 days' }, b1: { ...rect(1040, 590, 330, 130), text: 'Today: every message waits in one inbox.' },
          stat2: { ...rect(1475, 475, 340, 90), text: '20 min', color: C.dark }, b2: { ...rect(1475, 590, 330, 130), text: 'With AI: a draft is ready, a person sends it.', color: C.dark },
          note: { ...rect(1000, 792, 840, 40), text: 'Sample figures. Next in line:' },
        },
      },
      {
        id: 's5', title: 'The decision', purpose: 'The small lamp swells until its light floods the whole slide; one short decision stands in it.',
        place: {
          lamp: rect(-240, -660, 2400, 2400), brand: at(HEAD.brand, { color: C.dark }), page: at(HEAD.page, { color: C.dark }),
          k: { ...rect(80, 300, 900, 36), text: 'The decision we need today', color: C.dark }, title: { ...rect(80, 360, 1700, 490), text: 'One team.\nOne task. Six weeks.', px: 176, color: C.dark },
          body: { ...rect(80, 800, 1200, 100), text: 'Small enough to stop, long enough to learn from.', px: 36, color: C.dark },
        },
      },
      {
        id: 's6', title: 'The pilot', purpose: 'The light shrinks back to the lamp; three panels rise as the steps of the pilot under a wide picture of the office at night.',
        place: {
          ...HEAD, t7: rect(1280, 130, 560, 330),
          lamp: dot(80, 157), k: { ...rect(LX, 152, 560, 36), text: 'The pilot' }, title: { ...rect(80, 206, 900, 250), text: 'Six weeks with the support team', px: 76 },
          p1: rect(80, 520, 560, 400), p2: rect(680, 520, 560, 400), p3: rect(1280, 520, 560, 400),
          stat1: { ...rect(125, 565, 470, 66), text: 'Week 1', px: 56, color: C.amber }, h1: { ...rect(125, 660, 470, 46), text: 'Watch' }, b1: { ...rect(125, 720, 470, 170), text: 'Sit with the team. Write down which questions come back again and again.' },
          stat2: { ...rect(725, 565, 470, 66), text: 'Weeks 2-5', px: 56, color: C.amber }, h2: { ...rect(725, 660, 470, 46), text: 'Try' }, b2: { ...rect(725, 720, 470, 170), text: 'AI drafts, people check and send. We note every fix they make.' },
          stat3: { ...rect(1325, 565, 470, 66), text: 'Week 6', px: 56, color: C.amber }, h3: { ...rect(1325, 660, 470, 46), text: 'Decide' }, b3: { ...rect(1325, 720, 470, 170), text: 'Keep it, change it or stop it, with the numbers on one page.' },
        },
      },
      {
        id: 's7', title: 'People and training', purpose: 'A picture of two colleagues opens on the right; the panels turn into three training levels, each longer than the last.',
        place: {
          brand: HEAD.brand, page: at(HEAD.page, { color: C.ink }), t4: rect(1080, 0, 840, H, { radius: 0 }),
          lamp: dot(80, 157), k: { ...rect(LX, 152, 560, 36), text: 'People and training' }, title: { ...rect(80, 206, 780, 170), text: 'Nobody learns this from an email', px: 68 },
          p1: rect(80, 440, 620, 150), p2: rect(80, 615, 760, 150), p3: rect(80, 790, 900, 150),
          h1: { ...rect(120, 468, 540, 46), text: 'Everyone: 2 hours' }, b1: { ...rect(120, 520, 540, 44), text: 'What it can do, and what it gets wrong' },
          h2: { ...rect(120, 643, 680, 46), text: 'Team leads: 1 day' }, b2: { ...rect(120, 695, 680, 44), text: 'Choosing tasks and checking results' },
          h3: { ...rect(120, 818, 820, 46), text: 'Builders: 5 days' }, b3: { ...rect(120, 870, 820, 44), text: 'Setting up helpers for their own team' },
        },
      },
      {
        id: 's8', title: 'House rules', purpose: 'The three levels fold into a two-by-two grid of house rules beside a tall picture of someone checking the work.',
        place: {
          ...HEAD, t5: rect(80, 420, 620, 520),
          lamp: dot(80, 157), k: { ...rect(LX, 152, 560, 36), text: 'House rules' }, title: { ...rect(80, 206, 520, 170), text: 'Four rules on one page', px: 68 },
          p1: rect(780, 160, 515, 375), p2: rect(1325, 160, 515, 375), p3: rect(780, 565, 515, 375), p4: rect(1325, 565, 515, 375),
          stat1: { ...rect(825, 200, 200, 66), text: '1', px: 56, color: C.amber }, h1: { ...rect(825, 286, 430, 48), text: 'A person sends it' }, b1: { ...rect(825, 344, 430, 170), text: 'AI may draft. Someone with a name reads it and presses send.' },
          stat2: { ...rect(1370, 200, 200, 66), text: '2', px: 56, color: C.amber }, h2: { ...rect(1370, 286, 430, 48), text: 'No private data' }, b2: { ...rect(1370, 344, 430, 170), text: 'Customer and staff details stay in our own approved tools.' },
          stat3: { ...rect(825, 605, 200, 66), text: '3', px: 56, color: C.amber }, h3: { ...rect(825, 691, 430, 48), text: 'Say when you used it' }, b3: { ...rect(825, 749, 430, 170), text: 'A short note is enough. It keeps trust easy.' },
          stat4: { ...rect(1370, 605, 200, 66), text: '4', px: 56, color: C.amber }, h4: { ...rect(1370, 691, 430, 48), text: 'Report the odd ones' }, b4: { ...rect(1370, 749, 430, 170), text: 'Wrong answers teach us the most. Share them, blame nobody.' },
        },
      },
      {
        id: 's9', title: 'The first 90 days', purpose: 'The rules stretch into the bars of a 90-day plan, one row for each team, crossing three columns of thirty days.',
        place: {
          ...HEAD, lamp: dot(80, 157), k: { ...rect(LX, 152, 560, 36), text: 'The plan' }, title: { ...rect(80, 206, 1300, 90), text: 'The first 90 days' },
          v1: rect(420, 360, 3, 600), v2: rect(900, 360, 3, 600), v3: rect(1380, 360, 3, 600),
          day1: { ...rect(440, 350, 380, 44), text: 'Days 1-30' }, day2: { ...rect(920, 350, 380, 44), text: 'Days 31-60' }, day3: { ...rect(1400, 350, 380, 44), text: 'Days 61-90' },
          p1: rect(440, 430, 700, 110, { fill: C.amber }), p2: rect(900, 560, 700, 110, { fill: C.aqua }), p3: rect(1140, 690, 700, 110), p4: rect(440, 820, 1400, 110),
          h1: { ...rect(80, 462, 330, 46), text: 'Support' }, b1: { ...rect(475, 464, 640, 44), text: 'Pilot, then daily use', color: C.dark },
          h2: { ...rect(80, 592, 330, 46), text: 'Warehouse' }, b2: { ...rect(935, 594, 640, 44), text: 'Order checks on two sites', color: C.dark },
          h3: { ...rect(80, 722, 330, 46), text: 'Design' }, b3: { ...rect(1175, 724, 640, 44), text: 'Drafts for quotes and briefs', color: C.ink },
          h4: { ...rect(80, 852, 330, 46), text: 'Everyone' }, b4: { ...rect(475, 854, 1300, 44), text: 'Two-hour training, a new group each week', color: C.ink },
        },
      },
      {
        id: 's10', title: 'How we measure it', purpose: 'The plan bars stand up and become four columns, each the share of a target reached in the pilot.',
        place: {
          ...HEAD, t5: rect(80, 640, 560, 300),
          lamp: dot(80, 157), k: { ...rect(LX, 152, 560, 36), text: 'How we measure it' }, title: { ...rect(80, 206, 620, 250), text: 'Four numbers, every Friday', px: 68 }, body: { ...rect(80, 470, 570, 140), text: 'Share of each target reached at the end of the pilot. Sample figures.' },
          p1: rect(800, 380, 230, 480, { fill: C.amber }), p2: rect(1070, 500, 230, 360, { fill: C.aqua }), p3: rect(1340, 290, 230, 570, { fill: C.line }), p4: rect(1610, 620, 230, 240, { fill: C.line }),
          stat1: { ...rect(800, 290, 250, 76), text: '80%', px: 68 }, stat2: { ...rect(1070, 410, 250, 76), text: '60%', px: 68 }, stat3: { ...rect(1340, 200, 250, 76), text: '95%', px: 68 }, stat4: { ...rect(1610, 530, 250, 76), text: '40%', px: 68 },
          b1: { ...rect(800, 880, 240, 90), text: 'Time saved' }, b2: { ...rect(1070, 880, 240, 90), text: 'Fewer fixes needed' }, b3: { ...rect(1340, 880, 240, 90), text: 'Want to carry on' }, b4: { ...rect(1610, 880, 230, 90), text: 'Happier customers' },
        },
      },
      {
        id: 's11', title: 'What we need', purpose: 'The lamp grows again, this time into a large disc that holds the budget; three plain asks stand beside it.',
        place: {
          ...HEAD, lamp: rect(1080, 180, 760, 760), budget: { ...rect(1120, 420, 680, 200), text: '$60k' }, budgetNote: { ...rect(1200, 640, 520, 100), text: 'for the first 90 days\n(sample)' },
          k: { ...rect(80, 152, 560, 36), text: 'What we need' }, title: { ...rect(80, 206, 800, 170), text: 'Three yeses and we start on Monday', px: 68 },
          p1: rect(80, 450, 900, 150), p2: rect(80, 625, 900, 150), p3: rect(80, 800, 900, 150),
          h1: { ...rect(120, 478, 820, 46), text: 'A budget' }, b1: { ...rect(120, 530, 820, 44), text: 'Licences, training and one outside review' },
          h2: { ...rect(120, 653, 820, 46), text: 'Six people for six weeks' }, b2: { ...rect(120, 705, 820, 44), text: 'Half their time, from the support team' },
          h3: { ...rect(120, 828, 820, 46), text: 'One sponsor' }, b3: { ...rect(120, 880, 820, 44), text: 'A director who joins us every Friday' },
        },
      },
      {
        id: 's12', title: 'Closing', purpose: 'The camera pulls back to the wall, now on the left; the lamp is small and lit beside the closing words and the contact details.',
        place: {
          ...wall(0.96, -531, 22), page: HEAD.page,
          lamp: dot(1200, 287), k: { ...rect(1242, 282, 560, 36), text: 'Thank you' }, title: { ...rect(1200, 340, 660, 270), text: 'Leave the\nlight on', px: 116 },
          contact: { ...rect(1200, 650, 640, 170), text: 'aiteam@yourcompany.com\nyourcompany.com/ai\n+00 000 000 0000' },
        },
      },
    ],
  },
)
