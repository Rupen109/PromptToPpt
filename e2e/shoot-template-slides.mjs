// Draws every slide of the given templates' sample decks (16:9, the real renderer) and screenshots the page, for visual review of NEW templates.
//   node e2e/shoot-template-slides.mjs <out.png> <template-id>[,<template-id>…]      e.g.  node e2e/shoot-template-slides.mjs /tmp/a.png marketing-brand-book
//   node e2e/shoot-template-slides.mjs <out.png> pool:<layout>/<name>[,<layout>/<name>…]   one shared pool composition (round 8) in six contrasting templates, shortest and longest content
// Needs the website dev server on E2E_WEB (it serves the template pictures: /template-assets). Steps: a vitest file renders the slides to HTML, Playwright photographs it.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { launch } from './lib.mjs'

const [out, ids] = process.argv.slice(2)
if (!out || !ids) { console.error('usage: node e2e/shoot-template-slides.mjs <out.png> <id,id,…>'); process.exit(1) }
const html = out.replace(/\.png$/, '.html')
const ui = new URL('../packages/ui/', import.meta.url).pathname
execFileSync('npx', ['vitest', 'run', 'src/_preview.test.tsx'], { cwd: ui, env: { ...process.env, TEMPLATE_PREVIEW_IDS: ids, TEMPLATE_PREVIEW_OUT: html }, stdio: 'ignore' })
if (!existsSync(html)) { console.error('nothing rendered (is the id right?)'); process.exit(1) }
const b = await launch()
const p = await (await b.newContext({ viewport: { width: 2000, height: 1000 } })).newPage()
await p.goto('file://' + html, { waitUntil: 'load' }); await p.waitForTimeout(2500)
await p.screenshot({ path: out, fullPage: true })
console.log('saved', out)
await b.close()
