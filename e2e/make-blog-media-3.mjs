// Pictures for blog articles written 2026-12-16 (content/blog/magicslides-alternatives.ts, create-presentation-with-ai.ts, ai-presentation-maker-for-students.ts): graphics WE draw
// (HTML rendered to JPEG). None is AI-generated, none shows a real customer, a real statistic or another company's logo or screens (a tool is named in plain text only).
//   node e2e/make-blog-media-3.mjs      writes into apps/web/public/blog-media/<article>/
import { mkdirSync } from 'node:fs'
import { launch } from './lib.mjs'

const ROOT = new URL('../apps/web/public/blog-media/', import.meta.url).pathname
const INK = '#181b25', ACCENT = '#d13f0f', BLUE = '#1d3fd1', MUTED = '#475569', BG = '#f4f6fb'
const CSS = `*{box-sizing:border-box}body{margin:0;font-family:Inter,-apple-system,"Segoe UI",Roboto,sans-serif;color:${INK}}`

const b = await launch()
const ctx = await b.newContext({ deviceScaleFactor: 2 })
const p = await ctx.newPage()
async function render(dir, name, w, h, html) {
  mkdirSync(`${ROOT}${dir}`, { recursive: true })
  await p.setViewportSize({ width: w, height: h })
  await p.setContent(`<style>${CSS}</style><body>${html}</body>`)
  await p.waitForTimeout(150)
  await p.screenshot({ path: `${ROOT}${dir}/${name}.jpg`, type: 'jpeg', quality: 82, clip: { x: 0, y: 0, width: w, height: h } })
  console.log('  ', dir, name)
}
const card = (style, inner) => `<div style="position:absolute;background:#fff;border:3px solid ${INK};border-radius:16px;box-shadow:6px 7px 0 ${INK};${style}">${inner}</div>`
const dot = (n, c, size = 46) => `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${c};color:#fff;font-weight:800;font-size:${Math.round(size * 0.48)}px;display:flex;align-items:center;justify-content:center;flex:none">${n}</div>`
const brand = (top) => `<div style="position:absolute;left:60px;top:${top}px;font-weight:800;font-size:22px;color:${BLUE}">SlidesDone</div>`

// ── MagicSlides alternatives ─────────────────────────────────────────────────────────────
const M = 'magicslides-alternatives'
const checks = [['Input', 'topic, file, link, video'], ['Where you edit', 'own editor, Slides or PowerPoint'], ['Edit by asking', 'change slides in plain words'], ['Your facts', 'sources kept, nothing invented'], ['Output', 'editable PPTX, PDF, sharing'], ['Plan limits', 'free plan, marks, credits']]
await render(M, 'cover', 1200, 630, `<div style="position:relative;width:1200px;height:630px;background:${BG}">
  <div style="position:absolute;left:60px;top:44px;font-weight:800;font-size:46px">MagicSlides alternatives</div>
  <div style="position:absolute;left:60px;top:116px;font-size:24px;color:${MUTED}">Six things to compare before you choose an AI presentation maker.</div>
  ${checks.map(([t, d], i) => card(`left:${60 + (i % 3) * 365}px;top:${190 + Math.floor(i / 3) * 170}px;width:335px;height:140px;padding:22px 24px`, `<div style="display:flex;gap:16px;align-items:center">${dot(i + 1, i % 2 ? ACCENT : BLUE)}<div style="font-weight:800;font-size:26px">${t}</div></div><div style="margin-top:14px;font-size:20px;color:${MUTED}">${d}</div>`)).join('')}
  ${brand(560)}
</div>`)
// the way the tools differ: where the deck is made and edited
const lanes = [['Add-on inside Slides or PowerPoint', 'The AI writes slides into the app you already use. Editing is that app\'s own.', BLUE], ['Its own editor and format', 'A web editor with its own designs; export to PowerPoint or PDF to share it elsewhere.', ACCENT], ['AI built into the office app', 'The assistant lives inside PowerPoint or Google Slides, with the office subscription.', BLUE]]
await render(M, 'three-kinds-of-tools', 1600, 760, `<div style="position:relative;width:1600px;height:760px;background:${BG}">
  <div style="position:absolute;left:60px;top:44px;font-weight:800;font-size:40px">Three kinds of AI presentation tools</div>
  <div style="position:absolute;left:60px;top:106px;font-size:24px;color:${MUTED}">The biggest difference is not the AI. It is where your deck lives and where you edit it.</div>
  ${lanes.map(([t, d, c], i) => card(`left:${60 + i * 505}px;top:180px;width:470px;height:470px;padding:34px 32px`, `${dot(i + 1, c, 58)}<div style="margin-top:26px;font-weight:800;font-size:31px;line-height:1.25">${t}</div><div style="margin-top:20px;font-size:24px;line-height:1.5;color:${MUTED}">${d}</div>`)).join('')}
  <div style="position:absolute;left:60px;top:690px;font-size:20px;color:#64748b">Our own summary, for choosing. Each tool's current features are in the article, checked on the date shown there.</div>
</div>`)

// ── How to create a presentation with AI ────────────────────────────────────────────────
const W = 'how-to-create-a-presentation-with-ai'
const steps = ['Goal, audience, time', 'Gather material', 'Write the prompt', 'Review the outline', 'Generate and design', 'Add your own facts', 'Edit by asking', 'Check numbers and names', 'Rehearse and present']
await render(W, 'cover', 1200, 630, `<div style="position:relative;width:1200px;height:630px;background:${BG}">
  <div style="position:absolute;left:60px;top:44px;font-weight:800;font-size:44px">How to create a presentation with AI</div>
  <div style="position:absolute;left:60px;top:114px;font-size:24px;color:${MUTED}">Nine steps, from the goal of the talk to the moment you present.</div>
  ${steps.map((t, i) => card(`left:${60 + (i % 3) * 365}px;top:${178 + Math.floor(i / 3) * 112}px;width:335px;height:92px;padding:0 20px;display:flex;align-items:center;gap:16px`, `${dot(i + 1, i < 4 ? BLUE : ACCENT, 44)}<div style="font-weight:800;font-size:22px;line-height:1.2">${t}</div>`)).join('')}
  ${brand(565)}
</div>`)
await render(W, 'workflow', 1600, 900, `<div style="position:relative;width:1600px;height:900px;background:${BG}">
  <div style="position:absolute;left:60px;top:44px;font-weight:800;font-size:40px">The workflow at a glance</div>
  <div style="position:absolute;left:60px;top:104px;font-size:24px;color:${MUTED}"><span style="color:${BLUE};font-weight:800">Before any slide exists</span> (1 to 4) &nbsp;·&nbsp; <span style="color:${ACCENT};font-weight:800">Making it yours</span> (5 to 9)</div>
  ${steps.map((t, i) => { const col = i % 3, row = Math.floor(i / 3); const x = 60 + col * 505, y = 180 + row * 230
    const sub = ['who, what they should do, how long', 'files, links, notes, research', 'audience, goal, length, material, leave out', 'check what the AI understood', 'a template that suits the room', 'real figures, named examples', 'shorter, a timeline, a new slide', 'every figure against its source', 'out loud, with a timer'][i]
    return card(`left:${x}px;top:${y}px;width:470px;height:190px;padding:26px 28px`, `<div style="display:flex;gap:18px;align-items:center">${dot(i + 1, i < 4 ? BLUE : ACCENT, 54)}<div style="font-weight:800;font-size:28px;line-height:1.2">${t}</div></div><div style="margin-top:20px;font-size:22px;line-height:1.45;color:${MUTED}">${sub}</div>`) }).join('')}
</div>`)

// ── AI presentation maker for students ──────────────────────────────────────────────────
const S = 'ai-presentation-maker-for-students'
const rubric = [['Research question', 'clear and focused'], ['Background', 'uses course sources'], ['Evidence', 'accurate, cited'], ['Analysis', 'your own reasoning'], ['Conclusion', 'answers the question'], ['Sources', 'full references']]
const outline = ['1  Question', '2  Background', '3  Evidence', '4  Two examples', '5  What it means', '6  Conclusion', '7  Sources']
await render(S, 'cover', 1200, 630, `<div style="position:relative;width:1200px;height:630px;background:${BG}">
  <div style="position:absolute;left:60px;top:44px;font-weight:800;font-size:44px">AI presentations for students</div>
  <div style="position:absolute;left:60px;top:112px;font-size:24px;color:${MUTED}">Start from the rubric. Use your own sources. Check every fact.</div>
  ${card('left:60px;top:180px;width:470px;height:340px;padding:24px 28px', `<div style="font-weight:800;font-size:22px;color:#64748b;letter-spacing:.04em;text-transform:uppercase">Rubric</div>${rubric.slice(0, 5).map(([t]) => `<div style="margin-top:16px;font-size:24px;display:flex;gap:12px;align-items:center"><span style="width:14px;height:14px;border:3px solid ${INK};border-radius:4px;display:inline-block"></span>${t}</div>`).join('')}`)}
  <div style="position:absolute;left:560px;top:320px;font-size:56px;font-weight:800;color:${ACCENT}">→</div>
  ${card('left:650px;top:180px;width:490px;height:340px;padding:24px 28px', `<div style="font-weight:800;font-size:22px;color:${BLUE};letter-spacing:.04em;text-transform:uppercase">Slide outline</div>${outline.slice(0, 6).map((t) => `<div style="margin-top:12px;font-size:23px;font-weight:600">${t}</div>`).join('')}`)}
  ${brand(560)}
</div>`)
await render(S, 'rubric-to-outline', 1600, 860, `<div style="position:relative;width:1600px;height:860px;background:${BG}">
  <div style="position:absolute;left:60px;top:44px;font-weight:800;font-size:40px">Each criterion becomes a slide or a section</div>
  ${card('left:60px;top:130px;width:640px;height:640px;padding:30px 34px', `<div style="font-weight:800;font-size:24px;color:#64748b;letter-spacing:.04em;text-transform:uppercase">The rubric</div>${rubric.map(([t, d]) => `<div style="margin-top:24px;display:flex;gap:16px;align-items:flex-start"><span style="margin-top:6px;width:20px;height:20px;border:3px solid ${INK};border-radius:5px;flex:none"></span><div><div style="font-weight:800;font-size:27px">${t}</div><div style="font-size:21px;color:${MUTED}">${d}</div></div></div>`).join('')}`)}
  <div style="position:absolute;left:730px;top:410px;font-size:72px;font-weight:800;color:${ACCENT}">→</div>
  ${card('left:840px;top:130px;width:700px;height:640px;padding:30px 34px', `<div style="font-weight:800;font-size:24px;color:${BLUE};letter-spacing:.04em;text-transform:uppercase">The slide outline</div>${outline.map((t) => `<div style="margin-top:22px;font-size:28px;font-weight:700;padding:10px 18px;background:#f8fafc;border:2px solid #cbd5e1;border-radius:10px">${t}</div>`).join('')}`)}
  <div style="position:absolute;left:60px;top:800px;font-size:20px;color:#64748b">An example we made: a typical rubric for a research presentation, not a real course.</div>
</div>`)

await b.close()
