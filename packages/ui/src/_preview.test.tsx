// @ts-nocheck — a developer tool (e2e/shoot-template-slides.mjs runs it), not part of the shipped package: it needs Node APIs this package does not type
import { writeFileSync } from 'node:fs'
import { it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { DESIGNS, templateSlides } from '@prompttoppt/theme'
import { SlideCanvas } from './SlideCanvas'

/** TEMPLATE_PREVIEW_IDS="marketing-brand-book,sales-x" TEMPLATE_PREVIEW_OUT=/path/out.html → every slide of those templates' sample decks, drawn for real (16:9), one page */
it('writes the template preview page', () => {
  const ids = (process.env['TEMPLATE_PREVIEW_IDS'] ?? '').split(',').filter(Boolean)
  const out = process.env['TEMPLATE_PREVIEW_OUT']
  if (!ids.length || !out) return
  const cards = ids.flatMap((id) => {
    const d = DESIGNS.find((x) => x.id === id)
    if (!d) return [`<h2>${id}: not found</h2>`]
    let n = 0
    const t = templateSlides(id, '16:9', () => `e${++n}`, 'http://localhost:3100/template-assets')!
    return [`<h2 style="font:700 22px Arial;margin:30px 0 8px">${d.name} (${d.look.mode}) — ${t.slides.length} slides</h2>`, ...t.slides.map((s, i) => `<div style="display:inline-block;margin:6px;border:1px solid #bbb;vertical-align:top"><div style="font:12px Arial;padding:2px 6px;background:#eee">${i + 1}. ${s.layoutId ?? ''}</div>${renderToStaticMarkup(<SlideCanvas slide={s as never} theme={d.theme} aspect="16:9" width={620} />)}</div>`)]
  })
  writeFileSync(out, `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:16px;background:#fff">${cards.join('')}</body></html>`) // (a doctype: without it the browser's quirks mode draws tables far too small)
})
