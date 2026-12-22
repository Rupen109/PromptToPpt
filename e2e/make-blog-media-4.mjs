// Picture for the blog article written 2026-12-23 (content/blog/slidesdone-vs-beautiful-ai.ts): a graphic WE draw (HTML rendered to JPEG). Not AI-generated; no other company's
// logo or screens (the tool is named in plain text only).
//   node e2e/make-blog-media-4.mjs      writes into apps/web/public/blog-media/slidesdone-vs-beautiful-ai/
import { mkdirSync } from 'node:fs'
import { launch } from './lib.mjs'

const ROOT = new URL('../apps/web/public/blog-media/', import.meta.url).pathname
const INK = '#181b25', ACCENT = '#d13f0f', BLUE = '#1d3fd1', MUTED = '#475569', BG = '#f4f6fb'
const CSS = `*{box-sizing:border-box}body{margin:0;font-family:Inter,-apple-system,"Segoe UI",Roboto,sans-serif;color:${INK}}`
const b = await launch()
const p = await (await b.newContext({ deviceScaleFactor: 2 })).newPage()
const card = (style, inner) => `<div style="position:absolute;background:#fff;border:3px solid ${INK};border-radius:16px;box-shadow:6px 7px 0 ${INK};${style}">${inner}</div>`
const dot = (n, c, size = 46) => `<div style="flex:none;width:${size}px;height:${size}px;border-radius:50%;background:${c};color:#fff;font-weight:800;font-size:${Math.round(size * 0.48)}px;display:flex;align-items:center;justify-content:center">${n}</div>`
const things = [['Free plan', '5 decks a month, no card'], ['Prices in rupees', 'Pro from ₹300 a month'], ['Edit with AI', 'change any slide by asking'], ['Your own files', 'PDF, Word, a link or a video'], ['Real PowerPoint', 'editable text, tables and charts'], ['100+ languages', 'decks in your language']]
const D = 'slidesdone-vs-beautiful-ai'
mkdirSync(`${ROOT}${D}`, { recursive: true })
await p.setViewportSize({ width: 1200, height: 630 })
await p.setContent(`<style>${CSS}</style><body><div style="position:relative;width:1200px;height:630px;background:${BG}">
  <div style="position:absolute;left:60px;top:44px;font-weight:800;font-size:46px">SlidesDone vs Beautiful.ai</div>
  <div style="position:absolute;left:60px;top:116px;font-size:24px;color:${MUTED}">What a free, rupee-priced AI presentation maker gives you.</div>
  ${things.map(([t, d], i) => card(`left:${60 + (i % 3) * 365}px;top:${190 + Math.floor(i / 3) * 170}px;width:335px;height:140px;padding:22px 24px`, `<div style="display:flex;gap:16px;align-items:center">${dot(i + 1, i % 2 ? ACCENT : BLUE)}<div style="font-weight:800;font-size:24px;line-height:1.2">${t}</div></div><div style="margin-top:12px;font-size:19px;line-height:1.3;color:${MUTED}">${d}</div>`)).join('')}
  <div style="position:absolute;left:60px;top:560px;font-weight:800;font-size:22px;color:${BLUE}">SlidesDone</div>
</div></body>`)
await p.waitForTimeout(150)
await p.screenshot({ path: `${ROOT}${D}/cover.jpg`, type: 'jpeg', quality: 82, clip: { x: 0, y: 0, width: 1200, height: 630 } })
console.log('  ', D, 'cover')
await b.close()
