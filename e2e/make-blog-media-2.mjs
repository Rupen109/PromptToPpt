// Pictures for blog articles 2 and 3 (content/blog/prompt-to-ppt.ts and content/blog/design-principles.ts): graphics WE draw (HTML rendered to JPEG). None is AI-generated, none shows a
// real customer or a real statistic. The contrast figures printed on the picture are computed here from the actual colours (WCAG relative luminance), not typed.
//   node e2e/make-blog-media-2.mjs      writes into apps/web/public/blog-media/<article>/
import { mkdirSync } from 'node:fs'
import { launch } from './lib.mjs'

const ROOT = new URL('../apps/web/public/blog-media/', import.meta.url).pathname
const INK = '#181b25', ACCENT = '#d13f0f', BLUE = '#1d3fd1'
const CSS = `*{box-sizing:border-box}body{margin:0;font-family:Inter,-apple-system,"Segoe UI",Roboto,sans-serif;color:${INK}}`

/** WCAG 2 contrast ratio of two #rrggbb colours */
const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] }
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return ((x + 0.05) / (y + 0.05)).toFixed(1) }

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
const hl = (label, text) => `<span style="background:#fde7c8;border-bottom:3px solid ${ACCENT};padding:0 3px;border-radius:3px">${text}</span><sup style="color:${ACCENT};font-weight:800;font-size:14px"> ${label}</sup>`

// ── article 2: the prompt ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const P = 'prompt-to-ppt-how-to-write-a-presentation-prompt'
const parts = [['1', 'Audience', 'who is listening', BLUE], ['2', 'Goal', 'what they should decide or do', ACCENT], ['3', 'Length', 'slides or minutes', BLUE], ['4', 'Material', 'the facts and files to use', ACCENT], ['5', 'Leave out', 'what to skip', BLUE]]
await render(P, 'cover', 1200, 630, `<div style="position:relative;width:1200px;height:630px;background:#f4f6fb">
  <div style="position:absolute;left:60px;top:44px;font-weight:800;font-size:42px">Five things a good presentation prompt says</div>
  <div style="position:absolute;left:60px;top:112px;font-size:23px;color:#475569">A one-line topic makes the AI guess all five.</div>
  ${parts.map(([n, t, d, c], i) => card(`left:${60 + i * 222}px;top:200px;width:204px;height:290px;padding:22px 18px`, `<div style="width:46px;height:46px;border-radius:50%;background:${c};color:#fff;font-weight:800;font-size:24px;display:flex;align-items:center;justify-content:center">${n}</div><div style="margin-top:22px;font-weight:800;font-size:28px">${t}</div><div style="margin-top:10px;font-size:20px;line-height:1.35;color:#475569">${d}</div>`)).join('')}
  <div style="position:absolute;left:60px;top:540px;font-weight:800;font-size:22px;color:${BLUE}">SlidesDone</div>
</div>`)
await render(P, 'vague-and-specific-prompt', 1600, 820, `<div style="position:relative;width:1600px;height:820px;background:#f4f6fb">
  <div style="position:absolute;left:60px;top:44px;font-weight:800;font-size:40px">The same talk, two prompts</div>
  ${card('left:60px;top:130px;width:620px;height:600px;padding:34px 40px', `<div style="font-weight:800;font-size:24px;color:#64748b;letter-spacing:.04em;text-transform:uppercase">Vague</div>
    <div style="margin-top:26px;font-size:34px;line-height:1.45;background:#f8fafc;border:2px solid #cbd5e1;border-radius:12px;padding:24px 28px">Make a presentation about climate change.</div>
    <div style="margin-top:34px;font-size:26px;line-height:1.5;color:#475569">The AI has to guess who is listening, how long you have, what you want from them, which facts to use, and what to skip.</div>`)}
  ${card('left:760px;top:130px;width:780px;height:600px;padding:34px 40px', `<div style="font-weight:800;font-size:24px;color:${BLUE};letter-spacing:.04em;text-transform:uppercase">Specific</div>
    <div style="margin-top:26px;font-size:31px;line-height:1.7;background:#f8fafc;border:2px solid #cbd5e1;border-radius:12px;padding:24px 28px">Make a ${hl('3', '6 slide')} talk for ${hl('1', 'year 9 students')} on how climate change affects farming. ${hl('2', 'By the end they can name two causes and one action.')} ${hl('4', 'Use only the notes I attach.')} ${hl('5', 'Leave out politics.')}</div>
    <div style="margin-top:30px;font-size:24px;line-height:1.5;color:#475569">1 audience · 2 goal · 3 length · 4 material · 5 leave out</div>`)}
  <div style="position:absolute;left:60px;top:760px;font-size:20px;color:#64748b">An example we wrote to show the difference, not output from a real run.</div>
</div>`)

// ── article 3: slide design ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const D = 'presentation-design-principles'
const slide = (style, inner) => `<div style="position:absolute;width:640px;height:360px;background:#fff;border:3px solid ${INK};border-radius:14px;box-shadow:6px 7px 0 ${INK};overflow:hidden;${style}">${inner}</div>`
const tag = (left, text, color) => `<div style="position:absolute;left:${left}px;top:120px;font-weight:800;font-size:24px;letter-spacing:.04em;text-transform:uppercase;color:${color}">${text}</div>`
await render(D, 'cover', 1200, 630, `<div style="position:relative;width:1200px;height:630px;background:#f4f6fb">
  <div style="position:absolute;left:60px;top:44px;font-weight:800;font-size:42px">The same slide, before and after</div>
  ${tag(60, 'Before', '#64748b')}${tag(660, 'After', BLUE)}
  ${slide('left:60px;top:170px;width:500px;height:300px;padding:20px 24px', `<div style="font-weight:800;font-size:22px">Quarterly results overview</div><ul style="margin:10px 0 0;padding-left:20px;font-size:13px;line-height:1.5;color:#334155"><li>Revenue was up in all four regions compared with the previous quarter</li><li>Costs rose because of hiring, marketing and the new office lease</li><li>Customer numbers grew, although churn also went up slightly</li><li>The product team shipped three releases and fixed 40 bugs</li><li>Support response times improved in most but not all regions</li><li>Next quarter we plan to expand to two more markets</li></ul>`)}
  ${slide('left:660px;top:170px;width:500px;height:300px;padding:34px 36px', `<div style="font-weight:800;font-size:38px;line-height:1.15">Revenue grew in every region</div><div style="margin-top:24px;display:flex;align-items:flex-end;gap:16px;height:110px">${[48, 66, 82, 100].map((h, i) => `<div style="width:62px;height:${h}px;background:${i === 3 ? ACCENT : '#cbd5e1'};border-radius:6px 6px 0 0"></div>`).join('')}</div><div style="margin-top:10px;font-size:15px;color:#64748b">Illustration, not real figures</div>`)}
  <div style="position:absolute;left:60px;top:520px;font-size:22px;color:#475569;width:1080px">Same facts. One idea, a clear title, one picture of it.</div>
</div>`)
const weak = '#9ca3af', weakBg = '#f1f5f9', strong = '#1f2937'
await render(D, 'contrast-low-and-high', 1600, 700, `<div style="position:relative;width:1600px;height:700px;background:#f4f6fb">
  <div style="position:absolute;left:60px;top:44px;font-weight:800;font-size:40px">Contrast: can the back row read it?</div>
  ${card(`left:60px;top:130px;width:700px;height:420px;padding:0;background:${weakBg};overflow:hidden`, `<div style="padding:44px"><div style="font-weight:800;font-size:44px;color:${weak}">Customers stay longer</div><div style="margin-top:20px;font-size:28px;line-height:1.5;color:${weak}">Renewals rose across the year, in every plan we sell.</div></div>`)}
  ${card(`left:840px;top:130px;width:700px;height:420px;padding:0;background:#fff;overflow:hidden`, `<div style="padding:44px"><div style="font-weight:800;font-size:44px;color:${strong}">Customers stay longer</div><div style="margin-top:20px;font-size:28px;line-height:1.5;color:#374151">Renewals rose across the year, in every plan we sell.</div></div>`)}
  <div style="position:absolute;left:60px;top:578px;font-size:26px;color:#475569;width:700px"><b style="color:#b91c1c">Contrast ${ratio(weak, weakBg)} : 1.</b> Fails the 4.5 : 1 minimum for body text.</div>
  <div style="position:absolute;left:840px;top:578px;font-size:26px;color:#475569;width:700px"><b style="color:#15803d">Contrast ${ratio(strong, '#ffffff')} : 1.</b> Passes, with room to spare.</div>
  <div style="position:absolute;left:60px;top:640px;font-size:20px;color:#64748b">Ratios computed from the colours shown, with the WCAG 2 formula. The wording is an example we wrote.</div>
</div>`)
await b.close()
console.log('drawn')
