// The blog cover pictures (cards on /blog, top of each article), drawn fresh 2026-12-24 and approved by the owner on the students cover: a dark SlidesDone-theme scene with a 3D icon
// and a label on the left, a dotted arrow, three tilted slides on the right (the third dark, with a lime tick) and a cream pill at the bottom. Big text only, so it reads at card size.
// Everything is ours: shapes and text drawn here, the CC0 3D icons shipped in apps/web/public/icons3d. No photos, no AI pictures, no other company's logo or screens, no made-up figures
// (the only numbers are the plan prices and step counts the articles themselves give).
//   node e2e/make-blog-media-5.mjs      rewrites apps/web/public/blog-media/<slug>/cover.jpg (1200x630)
import { mkdirSync, readFileSync } from 'node:fs'
import { launch } from './lib.mjs'

const PUB = new URL('../apps/web/public/', import.meta.url).pathname
const ROOT = `${PUB}blog-media/`
const Y = '#ffdf00', O = '#cf3f0d', L = '#d4f933', INK = '#181b25', CREAM = '#fffbe6'
const icon = (n) => `data:image/webp;base64,${readFileSync(`${PUB}icons3d/${n}-premium.webp`).toString('base64')}`

const lines = (...w) => `<div style="margin-top:16px">${w.map((x) => `<div style="margin-top:12px;height:14px;width:${x}%;background:#e5e7eb;border-radius:7px"></div>`).join('')}</div>`
const bars = (v = [40, 62, 50, 88]) => `<div style="display:flex;align-items:flex-end;gap:16px;margin-top:18px;height:110px">${v.map((h, i) => `<div style="flex:1;height:${h}%;background:${i === v.length - 1 ? O : INK};border-radius:6px 6px 0 0"></div>`).join('')}</div>`
const bubble = (t) => `<div style="margin-top:16px;background:${Y};border:3px solid ${INK};border-radius:16px 16px 4px 16px;padding:12px 16px;font-weight:800;font-size:24px;line-height:1.2">${t}</div>`
const split = () => `<div style="display:flex;gap:14px;margin-top:18px;height:100px"><div style="flex:1;border-radius:10px;background:#d9dce3;color:#bfc4cf;font-weight:900;font-size:26px;padding:12px">Aa</div><div style="flex:1;border-radius:10px;background:${INK};color:${Y};font-weight:900;font-size:26px;padding:12px">Aa</div></div>`
const big = (t) => `<div style="margin-top:18px;font-weight:900;font-size:54px;letter-spacing:-.02em;line-height:1">${t}</div>`

const slide = (left, top, rot, title, body) => `<div style="position:absolute;left:${left}px;top:${top}px;width:400px;height:225px;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 30px 60px rgba(0,0,0,.55),0 0 0 3px ${INK};transform:perspective(1200px) rotateY(-18deg) rotateX(6deg) rotate(${rot}deg)"><div style="padding:26px 30px"><div style="font-weight:900;font-size:32px">${title}</div>${body}</div></div>`
const lastSlide = (title, sub, tick = '✓') => `<div style="position:absolute;left:760px;top:360px;width:400px;height:225px;border-radius:16px;overflow:hidden;background:${INK};color:#fff;box-shadow:0 30px 60px rgba(0,0,0,.55),0 0 0 5px ${Y};transform:perspective(1200px) rotateY(-18deg) rotateX(6deg) rotate(4deg)"><div style="padding:26px 30px"><div style="font-weight:900;font-size:38px;line-height:1.05">${title}</div><div style="margin-top:14px;font-weight:700;font-size:22px;color:${Y}">${sub}</div></div><div style="position:absolute;right:26px;bottom:20px;width:54px;height:54px;border-radius:50%;background:${L};color:${INK};font-weight:900;font-size:34px;display:flex;align-items:center;justify-content:center">${tick}</div></div>`

const scene = ({ ico, label, s1, s2, s3, pill }) => `<style>*{box-sizing:border-box}body{margin:0;font-family:Inter,-apple-system,"Segoe UI",Roboto,sans-serif;color:${INK}}</style><body>
<div style="position:relative;width:1200px;height:630px;overflow:hidden;background:radial-gradient(900px 500px at 78% 55%,#2b2f45 0%,#161924 60%,#0f1118 100%)">
  <div style="position:absolute;left:600px;top:60px;width:560px;height:560px;border-radius:50%;background:radial-gradient(circle,rgba(255,223,0,.22),transparent 65%)"></div>
  <div style="position:absolute;left:-60px;top:330px;width:520px;height:420px;border-radius:50%;background:radial-gradient(circle,rgba(207,63,13,.28),transparent 65%)"></div>
  <div style="position:absolute;inset:0;background:radial-gradient(circle,rgba(255,255,255,.07) 1.5px,transparent 2px) 0 0/30px 30px"></div>
  <img src="${icon(ico)}" style="position:absolute;left:64px;top:118px;width:260px;transform:rotate(-8deg);filter:drop-shadow(0 28px 30px rgba(0,0,0,.6))">
  <div style="position:absolute;left:64px;top:410px;background:${Y};border:3px solid ${INK};border-radius:14px;padding:10px 20px;font-weight:900;font-size:30px;box-shadow:5px 6px 0 #000">${label}</div>
  <svg style="position:absolute;left:300px;top:150px" width="250" height="260" viewBox="0 0 250 260" fill="none"><path d="M10 200 C 90 230, 120 70, 230 90" stroke="${Y}" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 16"/><path d="M212 62 L238 90 L206 108" stroke="${Y}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>
  ${slide(640, 70, -4, s1[0], s1[1])}${slide(700, 215, 0, s2[0], s2[1])}${lastSlide(...s3)}
  <div style="position:absolute;left:520px;top:520px;display:flex;align-items:center;gap:12px;background:${CREAM};border:3px solid ${INK};border-radius:999px;padding:10px 24px 10px 12px;box-shadow:5px 6px 0 #000;font-weight:900;font-size:26px"><span style="width:38px;height:38px;border-radius:50%;background:${L};border:3px solid ${INK};display:flex;align-items:center;justify-content:center;font-size:22px">✓</span>${pill}</div>
</div></body>`

const covers = {
  'ai-presentation-maker-for-students': scene({ ico: 'notebook', label: 'Your rubric', s1: ['1  Question', lines(80, 60, 70)], s2: ['2  Evidence', bars()], s3: ['3  Conclusion', 'Your own words'], pill: 'Every fact checked' }),
  'how-to-create-a-presentation-with-ai': scene({ ico: 'target', label: 'Your goal', s1: ['1  Goal', lines(80, 55, 70)], s2: ['5  Design', bars([30, 46, 70, 92])], s3: ['9  Present', 'Rehearse first'], pill: '9 steps, start to finish' }),
  'how-to-turn-a-pdf-into-a-presentation': scene({ ico: 'file-text', label: 'Your PDF', s1: ['Convert', lines(85, 60, 75)], s2: ['Rebuild', bars([88, 62, 40, 24])], s3: ['Your PPT', 'Editable, ready'], pill: 'Convert it or rebuild it' }),
  'magicslides-alternatives': scene({ ico: 'magic-trick', label: 'Edit by asking', s1: ['Ask', bubble('Make slide 3 shorter')], s2: ['Add a chart', bars()], s3: ['Done', 'Change any slide'], pill: 'Free plan, from ₹300 a month' }),
  'presentation-design-principles': scene({ ico: 'color-palette', label: '7 rules', s1: ['One idea', lines(70, 45)], s2: ['Contrast', split()], s3: ['Room to breathe', 'Clear, readable slides'], pill: 'Slides people can read' }),
  'prompt-to-ppt-how-to-write-a-presentation-prompt': scene({ ico: 'chat-text', label: 'Your prompt', s1: ['1  Audience', lines(75, 50, 65)], s2: ['2  Goal', lines(65, 80, 45)], s3: ['3  Length', '+ material, leave out'], pill: '5 parts, every time' }),
  'slidesdone-pricing': scene({ ico: 'rupee', label: 'Free to start', s1: ['Pro', big('₹300')], s2: ['Gold', big('₹700')], s3: ['Premium', '₹1,300 a month'], pill: 'Free plan: ₹0' }),
  'slidesdone-vs-beautiful-ai': scene({ ico: 'trophy', label: 'SlidesDone', s1: ['Free plan', lines(70, 50)], s2: ['Rupee prices', big('₹300')], s3: ['Edit with AI', 'On every plan'], pill: 'Free, in rupees, editable' }),
  'how-to-download-ppt-from-slideshare': scene({ ico: 'folder', label: 'Slides you need', s1: ['Open it', lines(80, 55, 70)], s2: ['Ask the author', bubble('May I have a copy?')], s3: ['Make your own', 'Your notes, your deck'], pill: 'Download or make your own' }),
  'how-to-use-chatgpt-for-powerpoint-presentations': scene({ ico: 'chat-bubble', label: 'Your prompt', s1: ['Ask', bubble('Make a deck')], s2: ['Build', bars()], s3: ['Check', 'Every fact'], pill: '4 ways to a deck' }),
  'how-to-make-a-presentation-with-gemini': scene({ ico: 'star', label: 'Your prompt', s1: ['Canvas', lines(80, 60, 70)], s2: ['Google Slides', bars([34, 52, 70, 92])], s3: ['PowerPoint', 'Download and edit'], pill: '3 ways to slides' }),
  'presentation-skills': scene({ ico: 'mic', label: 'Your voice', s1: ['Plan', lines(75, 55, 65)], s2: ['Practise', bars([30, 46, 70, 92])], s3: ['Present', '10 skills'], pill: '10 skills, one checklist' }),
  'how-to-maintain-eye-contact-during-a-presentation': scene({ ico: 'zoom', label: 'Look up', s1: ['One person', lines(70, 50)], s2: ['One thought', lines(80, 60, 45)], s3: ['Move on', 'Then the next'], pill: '9 techniques' }),
  'thank-you-slide-for-presentation': scene({ ico: 'heart', label: 'The last slide', s1: ['Thanks', big('Thank you')], s2: ['Next step', lines(80, 60, 45)], s3: ['Contact', 'Name and email'], pill: '12 thank you slide ideas' }),
  'types-of-presentations': scene({ ico: 'puzzle', label: 'Pick the type', s1: ['Inform', lines(75, 55, 65)], s2: ['Persuade', bars([30, 46, 70, 92])], s3: ['Teach', 'Step by step'], pill: '8 types of presentations' }),
  'what-is-an-executive-summary': scene({ ico: 'file-text', label: 'One page', s1: ['The problem', lines(80, 55, 70)], s2: ['The answer', bars([88, 62, 40, 24])], s3: ['The ask', 'One clear step'], pill: 'How to write one' }),
  'how-to-choose-presentation-software': scene({ ico: 'tick', label: 'Your checklist', s1: ['Edit', lines(70, 50)], s2: ['Export', lines(80, 60, 45)], s3: ['Cost', 'Check it yourself'], pill: '7 checks before you choose' })
}

const b = await launch()
const p = await (await b.newContext({ deviceScaleFactor: 2 })).newPage()
await p.setViewportSize({ width: 1200, height: 630 })
for (const [slug, html] of Object.entries(covers)) {
  mkdirSync(`${ROOT}${slug}`, { recursive: true })
  await p.setContent(html)
  await p.waitForTimeout(250)
  await p.screenshot({ path: `${ROOT}${slug}/cover.jpg`, type: 'jpeg', quality: 86, clip: { x: 0, y: 0, width: 1200, height: 630 } })
  console.log('  ', slug, 'cover')
}
await b.close()
