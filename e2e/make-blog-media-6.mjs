// The blog cover pictures (cards on /blog, top of each article). Round 6 (2026-12-24): the owner asked for more creative covers than the one "icon + three tilted cards"
// scene of round 5, e.g. "your prompt > a strong example prompt, slides you need > the best slide images on the right". So each article now gets one of seven layouts
// (prompt to slides, steps, before and after, checklist on a laptop, big number with a wall of slides, edit by chat, a labelled grid), all on the approved dark scene with
// yellow / orange / lime (no blue). The slide images are OUR OWN template covers (apps/web/public/template-thumbs, drawn by our template engine); shapes and words are drawn
// here; the 3D icons are the CC0 set in apps/web/public/icons3d. No AI pictures, no other company's logo or screens, no made-up figures (the only numbers are the counts
// and plan prices the articles themselves give).
//   node e2e/make-blog-media-6.mjs [slug ...]     rewrites apps/web/public/blog-media/<slug>/cover.jpg (1200x630 at 2x); a key with a slash is a
//                                                  second picture of that slug (gemini-notebook/news = the Trending item's picture)
import { mkdirSync, readFileSync } from 'node:fs'
import { launch } from './lib.mjs'

const PUB = new URL('../apps/web/public/', import.meta.url).pathname
const ROOT = `${PUB}blog-media/`
const Y = '#ffdf00', O = '#ff7a1a', L = '#d4f933', INK = '#181b25', CREAM = '#fffbe6'
const data = (path, type) => `data:${type};base64,${readFileSync(path).toString('base64')}`
const icon = (n) => data(`${PUB}icons3d/${n}-premium.webp`, 'image/webp')
const thumb = (id) => data(`${PUB}template-thumbs/${id}.webp`, 'image/webp')

// ---- pieces ----------------------------------------------------------------------------------------------------------------------------------------------------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
const tag = (text, { bg = Y, rot = -3, size = 24, x, y } = {}) =>
  `<div style="position:absolute;left:${x}px;top:${y}px;transform:rotate(${rot}deg);background:${bg};color:${INK};border:3px solid ${INK};border-radius:12px;padding:6px 16px;font-weight:900;font-size:${size}px;box-shadow:4px 5px 0 #000;white-space:nowrap;z-index:5">${text}</div>`
const slideImg = (id, w, { rot = 0, ring = 'rgba(255,255,255,.14)', extra = '' } = {}) =>
  `<img src="${thumb(id)}" style="display:block;width:${w}px;height:${Math.round((w * 9) / 16)}px;object-fit:cover;border-radius:${Math.max(6, w / 40)}px;box-shadow:0 22px 44px rgba(0,0,0,.55),0 0 0 3px ${ring};transform:rotate(${rot}deg);${extra}">`
const tick = (size = 44, bg = L) =>
  `<span style="flex:none;width:${size}px;height:${size}px;border-radius:50%;background:${bg};border:3px solid ${INK};color:${INK};display:inline-flex;align-items:center;justify-content:center;font-weight:900;font-size:${size * 0.55}px">✓</span>`
const pill = (text, x, y) =>
  `<div style="position:absolute;left:${x}px;top:${y}px;display:flex;align-items:center;gap:12px;background:${CREAM};border:3px solid ${INK};border-radius:999px;padding:8px 22px 8px 10px;box-shadow:5px 6px 0 #000;font-weight:900;font-size:24px;color:${INK};z-index:6">${tick(36)}${text}</div>`
const curve = (x, y, w, h, flip = false) =>
  `<svg style="position:absolute;left:${x}px;top:${y}px;z-index:4" width="${w}" height="${h}" viewBox="0 0 120 80" preserveAspectRatio="none" fill="none"><path d="${flip ? 'M6 14 C 50 0, 70 70, 108 58' : 'M6 66 C 40 80, 60 10, 108 22'}" stroke="${Y}" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 9" vector-effect="non-scaling-stroke"/></svg>` +
  `<svg style="position:absolute;left:${x + w - 30}px;top:${y + (flip ? h * 0.72 : h * 0.27) - 18}px;z-index:4" width="36" height="36" viewBox="0 0 36 36" fill="none"><path d="M8 6 L28 18 L8 30" stroke="${Y}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`
const ico = (n, x, y, w, rot = -8) =>
  `<img src="${icon(n)}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;transform:rotate(${rot}deg);filter:drop-shadow(0 22px 24px rgba(0,0,0,.6));z-index:3">`
const hl = (t) => `<span style="color:${Y}">${t}</span>`

const scene = (inner) => `<style>*{box-sizing:border-box}body{margin:0;font-family:Inter,-apple-system,"Segoe UI",Roboto,sans-serif;color:#fff}</style><body>
<div style="position:relative;width:1200px;height:630px;overflow:hidden;background:radial-gradient(900px 520px at 72% 50%,#2a2d3f 0%,#171a25 58%,#0f1118 100%)">
  <div style="position:absolute;left:560px;top:-40px;width:640px;height:640px;border-radius:50%;background:radial-gradient(circle,rgba(255,223,0,.16),transparent 65%)"></div>
  <div style="position:absolute;left:-120px;top:300px;width:560px;height:460px;border-radius:50%;background:radial-gradient(circle,rgba(255,122,26,.22),transparent 65%)"></div>
  <div style="position:absolute;inset:0;background:radial-gradient(circle,rgba(255,255,255,.06) 1.5px,transparent 2px) 0 0/30px 30px"></div>
  ${inner}
</div></body>`

// ---- layouts ---------------------------------------------------------------------------------------------------------------------------------------------------
// 1. A prompt card on the left ("Your prompt" + a real example), slides it gives on the right.
const promptToSlides = ({ label = 'Your prompt', prompt, chips = [], card, right = 'Slides you get', thumbs, pill: p }) => scene(`
  ${tag(label, { x: 60, y: 112 })}
  <div style="position:absolute;left:56px;top:142px;width:478px;background:${CREAM};color:${INK};border:3px solid ${INK};border-radius:24px;padding:34px 30px 22px;box-shadow:8px 10px 0 #000;transform:rotate(-2deg);z-index:2">
    ${card ?? `<div style="font-weight:800;font-size:31px;line-height:1.22;letter-spacing:-.01em">“${esc(prompt)}”<span style="display:inline-block;width:4px;height:30px;margin-left:4px;background:${O};vertical-align:-4px"></span></div>`}
    <div style="display:flex;align-items:center;gap:8px;margin-top:22px">
      ${chips.map((c) => `<span style="border:2px solid ${INK};border-radius:999px;padding:4px 12px;font-weight:800;font-size:17px;background:#fff">${c}</span>`).join('')}
      <span style="margin-left:auto;width:52px;height:52px;border-radius:50%;background:${L};border:3px solid ${INK};display:flex;align-items:center;justify-content:center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M12 20V5M5 11l7-7 7 7" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
    </div>
  </div>
  ${curve(520, 250, 110, 120)}
  ${tag(right, { x: 652, y: 86, bg: L, rot: 2 })}
  <div style="position:absolute;left:630px;top:132px;display:grid;grid-template-columns:repeat(2,262px);gap:18px;transform:perspective(1400px) rotateY(-12deg) rotateX(4deg)">
    ${thumbs.slice(0, 4).map((t, i) => slideImg(t, 262, { ring: i === 3 ? Y : 'rgba(255,255,255,.16)' })).join('')}
  </div>
  ${p ? pill(p, 660, 500) : ''}`)

// 2. A headline over three numbered steps, each with a slide.
const steps = ({ title, sub, items, icon: n }) => scene(`
  ${n ? ico(n, 1010, 26, 150, 10) : ''}
  <div style="position:absolute;left:60px;top:46px;width:940px;font-weight:900;font-size:56px;line-height:1.04;letter-spacing:-.025em">${title}</div>
  ${sub ? `<div style="position:absolute;left:62px;top:${title.length > 60 ? 178 : 118}px;font-weight:700;font-size:24px;color:#cfd3dc">${sub}</div>` : ''}
  ${items.map(([cap, t], i) => `
    <div style="position:absolute;left:${60 + i * 372}px;top:${300 - (i % 2) * 26}px;width:332px;z-index:2">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px"><span style="width:50px;height:50px;border-radius:50%;background:${i === items.length - 1 ? L : Y};color:${INK};border:3px solid ${INK};display:flex;align-items:center;justify-content:center;font-weight:900;font-size:26px">${i + 1}</span><span style="font-weight:900;font-size:28px">${cap}</span></div>
      ${slideImg(t, 332, { rot: [-2, 1.5, -1][i], ring: i === items.length - 1 ? Y : 'rgba(255,255,255,.16)' })}
    </div>${i < items.length - 1 ? curve(340 + i * 372, 236 + (i % 2 ? 0 : -6), 96, 60, i % 2 === 1) : ''}`).join('')}`)

// 3. Before (a page, a viewer, a stack) to after (a real slide).
const beforeAfter = ({ before, beforeLabel, afterLabel, t, pill: p, icon: n }) => scene(`
  ${tag(beforeLabel, { x: 70, y: 70, bg: CREAM })}
  <div style="position:absolute;left:66px;top:112px;width:390px;height:400px;transform:rotate(-5deg);z-index:2">${before}</div>
  <svg style="position:absolute;left:468px;top:250px;z-index:4" width="150" height="90" viewBox="0 0 150 90" fill="none"><path d="M8 45 H118" stroke="${Y}" stroke-width="14" stroke-linecap="round"/><path d="M96 14 L134 45 L96 76" stroke="${Y}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/></svg>
  ${tag(afterLabel, { x: 660, y: 72, bg: L, rot: 2 })}
  <div style="position:absolute;left:640px;top:122px;z-index:2">${slideImg(t, 510, { rot: 3, ring: Y })}</div>
  <div style="position:absolute;left:1086px;top:368px;z-index:5">${tick(64)}</div>
  ${n ? ico(n, 34, 430, 130, -12) : ''}
  ${p ? pill(p, 650, 486) : ''}`)

const paper = (inner, { rot = 0, x = 0, y = 0, w = 360, h = 400, z = 1 } = {}) =>
  `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:#fff;color:${INK};border-radius:14px;padding:26px 28px;box-shadow:0 26px 50px rgba(0,0,0,.55),0 0 0 3px ${INK};transform:rotate(${rot}deg);z-index:${z};overflow:hidden">${inner}</div>`
const lines = (...w) => w.map((x) => `<div style="margin-top:13px;height:12px;width:${x}%;background:#e3e5ea;border-radius:6px"></div>`).join('')

// 4. A checklist card on the left, one slide on a laptop on the right.
const checklist = ({ title, items, t, icon: n }) => scene(`
  <div style="position:absolute;left:56px;top:110px;width:470px;background:${CREAM};color:${INK};border:3px solid ${INK};border-radius:24px;padding:28px 30px 24px;box-shadow:8px 10px 0 #000;transform:rotate(-2deg);z-index:2">
    <div style="font-weight:900;font-size:34px;line-height:1.08;letter-spacing:-.02em">${title}</div>
    ${items.map((it, i) => `<div style="display:flex;align-items:center;gap:14px;margin-top:${i ? 12 : 20}px;font-weight:800;font-size:24px">${tick(38, i === items.length - 1 ? Y : L)}${it}</div>`).join('')}
  </div>
  ${n ? ico(n, 452, 40, 130, 12) : ''}
  <div style="position:absolute;left:600px;top:150px;width:560px;transform:perspective(1500px) rotateY(-14deg) rotateX(4deg);z-index:1">
    <div style="background:#0b0c10;border:3px solid #3a3d4a;border-radius:20px 20px 6px 6px;padding:14px">${slideImg(t, 526, { ring: 'transparent', extra: 'box-shadow:none;border-radius:6px' })}</div>
    <div style="height:22px;margin:0 -34px;background:linear-gradient(#4a4d5a,#2a2c35);border-radius:0 0 26px 26px;box-shadow:0 30px 50px rgba(0,0,0,.6)"></div>
  </div>`)

// 5. A big number and two lines, a tilted wall of slides.
const bigType = ({ big, line1, line2, thumbs, icon: n }) => scene(`
  <div style="position:absolute;left:60px;top:70px;z-index:3">
    <div style="font-weight:900;font-size:${big.length > 2 ? 150 : 210}px;line-height:.9;letter-spacing:-.05em;color:${Y};text-shadow:6px 8px 0 #000">${big}</div>
    <div style="margin-top:22px;font-weight:900;font-size:50px;line-height:1.05;letter-spacing:-.02em;max-width:500px">${line1}</div>
    <div style="margin-top:14px;font-weight:700;font-size:26px;color:#cfd3dc;max-width:470px">${line2}</div>
  </div>
  ${n ? ico(n, 400, 60, 130, 12) : ''}
  <div style="position:absolute;left:590px;top:-30px;display:grid;grid-template-columns:repeat(3,230px);gap:16px;transform:perspective(1600px) rotateY(-24deg) rotateX(10deg) rotate(-6deg)">
    ${thumbs.slice(0, 12).map((t, i) => slideImg(t, 230, { ring: i === 4 ? Y : 'rgba(255,255,255,.14)' })).join('')}
  </div>`)

// 6. Edit by chat: the ask, the answer, the slide before and after.
const chatEdit = ({ ask, reply, beforeT, afterT, pill: p }) => scene(`
  <div style="position:absolute;left:56px;top:140px;width:500px;z-index:3">
    <div style="margin-left:60px;background:${Y};color:${INK};border:3px solid ${INK};border-radius:22px 22px 6px 22px;padding:18px 22px;font-weight:900;font-size:30px;line-height:1.18;box-shadow:6px 7px 0 #000">${ask}</div>
    <div style="margin-top:22px;margin-right:50px;background:#252836;border:3px solid #3a3e50;border-radius:22px 22px 22px 6px;padding:16px 20px;font-weight:700;font-size:24px;line-height:1.3;color:#eef0f4;display:flex;gap:14px;align-items:flex-start">${tick(36)}<span>${reply}</span></div>
  </div>
  <div style="position:absolute;left:640px;top:58px;z-index:1;opacity:.85">${tag('Before', { x: 0, y: -14, bg: CREAM, size: 20 })}${slideImg(beforeT, 330, { rot: -4 })}</div>
  ${curve(860, 220, 90, 110, true)}
  <div style="position:absolute;left:720px;top:290px;z-index:2">${tag('After', { x: 0, y: -16, bg: L, size: 20, rot: 2 })}${slideImg(afterT, 420, { rot: 3, ring: Y })}</div>
  ${p ? pill(p, 60, 500) : ''}`)

// 7. A headline beside a grid of slides, each with its own label.
const labelledGrid = ({ big, line1, items }) => scene(`
  <div style="position:absolute;left:60px;top:150px;width:360px;z-index:3">
    <div style="font-weight:900;font-size:200px;line-height:.9;letter-spacing:-.05em;color:${Y};text-shadow:6px 8px 0 #000">${big}</div>
    <div style="margin-top:22px;font-weight:900;font-size:48px;line-height:1.05;letter-spacing:-.02em">${line1}</div>
  </div>
  <div style="position:absolute;left:430px;top:150px;display:grid;grid-template-columns:repeat(4,174px);gap:26px 14px;z-index:2">
    ${items.map(([cap, t], i) => `<div style="transform:rotate(${[-2, 1, -1, 2][i % 4]}deg)">${slideImg(t, 174, { ring: i === 1 ? Y : 'rgba(255,255,255,.16)' })}<div style="margin-top:10px;display:inline-block;background:${i % 3 === 0 ? Y : i % 3 === 1 ? L : CREAM};color:${INK};border:2px solid ${INK};border-radius:8px;padding:2px 10px;font-weight:900;font-size:19px">${cap}</div></div>`).join('')}
  </div>`)

// 8. The plan prices the pricing article gives, as three tall cards.
const plans = ({ items, label }) => scene(`
  ${ico('rupee', 56, 120, 230, -8)}
  ${tag(label, { x: 70, y: 410, size: 30 })}
  ${items.map(([name, price, note], i) => `<div style="position:absolute;left:${440 + i * 245}px;top:${100 + [30, 0, 30][i]}px;width:225px;height:${[380, 430, 380][i]}px;border-radius:22px;padding:28px 24px;background:${i === 1 ? Y : i === 2 ? INK : CREAM};color:${i === 2 ? '#fff' : INK};border:3px solid ${i === 2 ? Y : INK};box-shadow:8px 10px 0 #000;transform:rotate(${[-3, 0, 3][i]}deg)">
    <div style="font-weight:900;font-size:32px">${name}</div>
    <div style="margin-top:30px;font-weight:900;font-size:62px;letter-spacing:-.03em">${price}</div>
    <div style="font-weight:700;font-size:22px;opacity:.8">a month</div>
    <div style="position:absolute;left:24px;bottom:26px;right:24px;font-weight:800;font-size:22px;line-height:1.2">${note}</div>
  </div>`).join('')}`)

// 9. A news headline over a row of dated steps (Trending items).
const timeline = ({ kicker, title, items }) => scene(`
  ${tag(kicker, { x: 62, y: 52, bg: O, rot: -2 })}
  <div style="position:absolute;left:60px;top:110px;width:1080px;font-weight:900;font-size:64px;line-height:1.02;letter-spacing:-.03em">${title}</div>
  <div style="position:absolute;left:84px;right:84px;top:420px;height:6px;border-radius:3px;background:linear-gradient(90deg,${O},${Y},${L})"></div>
  ${items.map(([when, what], i) => `<div style="position:absolute;left:${60 + i * 222}px;${i % 2 ? 'top:446px' : 'bottom:236px'};width:206px;background:${i === items.length - 1 ? L : CREAM};color:${INK};border:3px solid ${INK};border-radius:16px;padding:12px 14px;box-shadow:5px 6px 0 #000;transform:rotate(${[-2, 1.5, -1, 2, -1.5][i % 5]}deg)">
    <div style="font-weight:800;font-size:17px;opacity:.7">${when}</div><div style="margin-top:4px;font-weight:900;font-size:23px;line-height:1.12">${what}</div></div>
    <div style="position:absolute;left:${152 + i * 222}px;top:412px;width:22px;height:22px;border-radius:50%;background:${INK};border:4px solid ${[O, Y, Y, L, L][i % 5]}"></div>`).join('')}`)

// 10. A request card on the left, the space an agent builds on a phone on the right (articles about AI agents; drawn here, no other company's screens or logo).
const phoneSpace = ({ label, request, space, rows, pill: p }) => scene(`
  ${tag(label, { x: 60, y: 112 })}
  <div style="position:absolute;left:56px;top:142px;width:470px;background:${CREAM};color:${INK};border:3px solid ${INK};border-radius:24px;padding:32px 30px 24px;box-shadow:8px 10px 0 #000;transform:rotate(-2deg);z-index:2">
    <div style="font-weight:800;font-size:31px;line-height:1.22;letter-spacing:-.01em">“${esc(request)}”</div>
    <div style="display:flex;justify-content:flex-end;margin-top:18px"><span style="width:52px;height:52px;border-radius:50%;background:${L};border:3px solid ${INK};display:flex;align-items:center;justify-content:center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M12 20V5M5 11l7-7 7 7" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span></div>
  </div>
  ${curve(530, 250, 120, 120)}
  <div style="position:absolute;left:700px;top:34px;width:300px;height:600px;background:#0b0c10;border:4px solid #3a3d4a;border-radius:46px;padding:16px;box-shadow:0 40px 70px rgba(0,0,0,.6);transform:rotate(4deg);z-index:2">
    <div style="width:90px;height:22px;margin:0 auto 14px;background:#000;border-radius:12px"></div>
    <div style="background:${CREAM};color:${INK};border-radius:28px;height:510px;padding:20px 18px;overflow:hidden">
      <div style="font-weight:900;font-size:26px;letter-spacing:-.01em">${space}</div>
      ${rows.map(([k, v], i) => `<div style="margin-top:12px;background:#fff;border:2px solid ${INK};border-radius:14px;padding:9px 12px;display:flex;gap:10px;align-items:center"><span style="flex:none;width:34px;height:34px;border-radius:10px;background:${[O, Y, L, Y, O, L][i % 6]};border:2px solid ${INK};display:flex;align-items:center;justify-content:center;font-weight:900;font-size:15px">${k}</span><span style="font-weight:800;font-size:18px;line-height:1.15">${v}</span></div>`).join('')}
    </div>
  </div>
  ${p ? pill(p, 80, 480) : ''}`)

// ---- before-side pictures ---------------------------------------------------------------------------------------------------------------------------------------
const pdfPage = paper(`<div style="display:flex;justify-content:space-between;align-items:center"><div style="font-weight:900;font-size:24px">Annual report</div><span style="background:${O};color:#fff;font-weight:900;font-size:16px;border-radius:6px;padding:3px 8px">PDF</span></div>
  ${lines(95, 88, 92, 70)}<div style="display:flex;align-items:flex-end;gap:12px;height:96px;margin:22px 0 8px">${[40, 62, 50, 88].map((h, i) => `<div style="flex:1;height:${h}%;background:${i === 3 ? O : '#c9ccd5'};border-radius:5px 5px 0 0"></div>`).join('')}</div>${lines(90, 84, 60)}`, { w: 360, h: 400 })
const viewer = `<div style="position:absolute;left:0;top:30px;width:390px;background:#f3f4f6;border-radius:14px;box-shadow:0 26px 50px rgba(0,0,0,.55),0 0 0 3px ${INK};overflow:hidden">
  <div style="display:flex;gap:7px;padding:12px 14px;background:#e3e5ea">${['#ff6b5b', '#ffc93c', '#7bd389'].map((c) => `<span style="width:13px;height:13px;border-radius:50%;background:${c}"></span>`).join('')}<span style="margin-left:10px;flex:1;height:14px;background:#fff;border-radius:7px"></span></div>
  <div style="padding:18px"><div style="background:#fff;border-radius:8px;height:190px;padding:20px;color:${INK}"><div style="font-weight:900;font-size:24px">A public deck</div>${lines(85, 60, 72)}</div>
  <div style="display:flex;justify-content:center;align-items:center;gap:12px;margin-top:14px;color:${INK};font-weight:900;font-size:20px">‹ <span style="background:${INK};color:#fff;border-radius:6px;padding:2px 10px;font-size:16px">4 / 22</span> ›</div></div></div>`
const reportStack = [2, 1, 0].map((i) => paper(`<div style="font-weight:900;font-size:22px">${i === 0 ? 'Full report' : ''}</div>${i === 0 ? lines(92, 86, 90, 74, 88, 80, 92, 66, 84, 90, 70) : ''}`, { rot: [0, 4, 8][i] - 4, x: i * 16, y: i * 10, w: 340, h: 390, z: 3 - i })).join('')

// ---- one cover per article ---------------------------------------------------------------------------------------------------------------------------------------
const covers = {
  'ai-presentation-maker-for-students': promptToSlides({ prompt: 'Make 10 slides on the water cycle for my class project. Simple words, one idea per slide.', chips: ['10 slides', 'Class project'], thumbs: ['education-chalk-talk', 'education-lesson-plan', 'education-study-card', 'education-art-room'], right: 'Slides you need', pill: 'Your words, facts checked' }),
  'how-to-create-a-presentation-with-ai': steps({ title: `Create a presentation ${hl('with AI')}`, sub: 'Nine steps, from your goal to the day you present', icon: 'target', items: [['Write your goal', 'strategy-golden-brief'], ['Pick a design', 'marketing-sticker-sheet'], ['Present it', 'product-launch-keynote']] }),
  'how-to-turn-a-pdf-into-a-presentation': beforeAfter({ beforeLabel: 'Your PDF', afterLabel: 'Your slides', before: pdfPage, t: 'strategy-annual-review', pill: 'Convert it or rebuild it' }),
  'magicslides-alternatives': chatEdit({ ask: 'Make slide 3 shorter and add a chart', reply: 'Done: three short points and a bar chart on slide 3.', beforeT: 'sales-quota-line', afterT: 'sales-revenue-engine', pill: 'Edit any slide by asking' }),
  'presentation-design-principles': bigType({ big: '7', line1: 'design rules for clear slides', line2: 'One idea, strong contrast, room to breathe', icon: 'color-palette', thumbs: ['marketing-launch-memo', 'strategy-golden-brief', 'pitch-momentum', 'education-capstone', 'marketing-sticker-sheet', 'sales-revenue-engine', 'product-red-label', 'strategy-town-hall', 'pitch-seedling', 'education-safety-briefing', 'marketing-spotlight', 'sales-leaderboard'] }),
  'prompt-to-ppt-how-to-write-a-presentation-prompt': promptToSlides({ prompt: 'For first-year students, explain how UPI works in 8 slides. Use my notes and leave out the history.', chips: ['Audience', 'Goal', 'Length'], thumbs: ['pitch-momentum', 'marketing-launch-memo', 'sales-revenue-engine', 'strategy-town-hall'], pill: '5 parts, every time' }),
  'slidesdone-pricing': plans({ label: 'Free plan to start', items: [['Pro', '₹300', 'For your own decks'], ['Gold', '₹700', 'More decks, Morph'], ['Premium', '₹1,300', 'For heavy use']] }),
  'slidesdone-vs-beautiful-ai': checklist({ title: 'Why people pick SlidesDone', items: ['A free plan to start', 'Prices in rupees', 'Edit any slide by asking', 'Templates for every topic'], t: 'marketing-sticker-sheet', icon: 'trophy' }),
  'how-to-download-ppt-from-slideshare': beforeAfter({ beforeLabel: 'Slides you found', afterLabel: 'Your own deck', before: viewer, t: 'education-capstone', pill: 'Download it or make your own' }),
  'how-to-use-chatgpt-for-powerpoint-presentations': promptToSlides({ prompt: 'Write a 10-slide outline on electric cars for a college seminar, one idea per slide.', chips: ['Outline', 'Seminar'], thumbs: ['pitch-momentum', 'education-workshop', 'sales-close-plan', 'pitch-afterglow'], right: 'Slides you need', pill: '4 ways to a deck' }),
  'how-to-make-a-presentation-with-gemini': steps({ title: `Make a presentation ${hl('with Gemini')}`, sub: 'Three ways to get from a prompt to slides', icon: 'star', items: [['Ask in Canvas', 'marketing-launch-day'], ['Build the slides', 'strategy-annual-review'], ['Download, edit', 'pitch-afterglow']] }),
  'presentation-skills': bigType({ big: '10', line1: 'presentation skills to practise', line2: 'Plan, practise, present, and handle questions', icon: 'mic', thumbs: ['product-launch-keynote', 'team-all-hands', 'education-workshop', 'sales-closer', 'pitch-momentum', 'strategy-town-hall', 'education-seminar', 'sales-sales-kickoff', 'marketing-launch-day', 'team-culture-deck', 'pitch-countdown', 'sales-leaderboard'] }),
  'how-to-maintain-eye-contact-during-a-presentation': checklist({ title: 'Eye contact, step by step', items: ['Find one friendly face', 'Finish one thought', 'Move to the next person', 'Glance at notes, then look up'], t: 'team-all-hands', icon: 'zoom' }),
  'thank-you-slide-for-presentation': bigType({ big: '12', line1: 'thank you slide ideas', line2: 'What to write on the last slide, with examples', icon: 'heart', thumbs: ['team-farewell', 'team-festival-of-lights', 'team-year-end', 'marketing-sticker-sheet', 'team-recognition', 'team-tricolour', 'team-welcome-aboard', 'marketing-launch-memo', 'pitch-seedling', 'team-team-huddle', 'marketing-spotlight', 'education-storybook'] }),
  'types-of-presentations': labelledGrid({ big: '8', line1: 'types of presentations', items: [['Inform', 'reports-monthly-metrics'], ['Persuade', 'pitch-momentum'], ['Teach', 'education-chalk-talk'], ['Pitch', 'sales-revenue-engine'], ['Report', 'strategy-annual-review'], ['Update', 'team-all-hands'], ['Train', 'education-safety-briefing'], ['Celebrate', 'team-festival-of-lights']] }),
  'what-is-an-executive-summary': beforeAfter({ beforeLabel: 'The long report', afterLabel: 'The one-page summary', before: reportStack, t: 'strategy-executive-brief', pill: 'Problem, answer, the ask' }),
  'gemini-notebook': promptToSlides({ label: 'Your sources', card: `<div style="font-weight:900;font-size:30px;letter-spacing:-.01em">My notebook</div>${[['PDF', 'Research paper.pdf'], ['DOC', 'Class notes'], ['LINK', 'An article you saved']].map(([k, v], i) => `<div style="display:flex;align-items:center;gap:12px;margin-top:14px;font-weight:800;font-size:23px"><span style="flex:none;width:62px;text-align:center;background:${[O, Y, L][i]};border:2px solid ${INK};border-radius:8px;padding:3px 0;font-size:16px;font-weight:900">${k}</span>${v}</div>`).join('')}`, chips: ['Key points', 'Outline'], thumbs: ['education-notebook', 'reports-research-report', 'education-thesis-defense', 'strategy-golden-brief'], right: 'Slides you need', pill: 'Notes in, a deck out' }),
  'gemini-notebook/news': timeline({ kicker: 'Trending', title: `NotebookLM is now ${hl('Gemini Notebook')}`, items: [['16 July', 'The new name'], ['21 October', 'More control over slide decks'], ['18 November', 'Sites from your notes'], ['24 November', 'Flashcards'], ['18 December', 'Immersive audio and comics']] }),
  'meta-muse-ai-agent': phoneSpace({ label: 'Your request', request: 'Plan 3 days in Goa: flights, a hotel near the beach and a day-by-day plan.', space: 'Goa trip planner', rows: [['✈', 'Flights: Fri out, Mon back'], ['H', 'Hotel near the beach'], ['1', 'Day 1: beach and dinner'], ['2', 'Day 2: old town walk'], ['3', 'Day 3: market, then home']], pill: 'You approve every booking' }),
  'meta-muse-ai-agent/news': timeline({ kicker: 'Trending', title: `Meta's Muse agent is now ${hl('in India')}`, items: [['8 September', 'Muse launches'], ['6 November', 'Spaces you design'], ['15 December', 'Now in India'], ['16 December', 'New image and video models'], ['21 December', 'Muse Network']] }),
  'how-to-choose-presentation-software': checklist({ title: '7 checks before you choose', items: ['Easy to edit', 'Works on your phone', 'Opens in PowerPoint', 'Fair price', 'Help when stuck'], t: 'strategy-golden-brief', icon: 'tick' })
}

const only = process.argv.slice(2)
const b = await launch()
const p = await (await b.newContext({ deviceScaleFactor: 2 })).newPage()
await p.setViewportSize({ width: 1200, height: 630 })
for (const [slug, html] of Object.entries(covers)) {
  if (only.length && !only.includes(slug)) continue
  const out = slug.includes('/') ? `${ROOT}${slug}.jpg` : `${ROOT}${slug}/cover.jpg`
  mkdirSync(out.replace(/\/[^/]+$/, ''), { recursive: true })
  await p.setContent(html)
  await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))))
  await p.screenshot({ path: out, type: 'jpeg', quality: 86 })
  console.log('cover', slug)
}
await b.close()
