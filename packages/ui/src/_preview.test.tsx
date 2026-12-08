// @ts-nocheck — a developer tool (e2e/shoot-template-slides.mjs runs it), not part of the shipped package: it needs Node APIs this package does not type
import { writeFileSync } from 'node:fs'
import { it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { DATA_SAMPLE, DESIGNS, SKELETONS, TEMPLATE_SAMPLES, composeSlide, templateSlides } from '@prompttoppt/theme'
import { SlideCanvas } from './SlideCanvas'

/** TEMPLATE_PREVIEW_IDS="marketing-brand-book,sales-x" TEMPLATE_PREVIEW_OUT=/path/out.html → every slide of those templates' sample decks, drawn for real (16:9), one page */
/**
 * POOL MODE (round 8): TEMPLATE_PREVIEW_IDS="pool:metrics/sl-ribbon,quote/sp-margin" → each named composition drawn with the shortest and the longest sample content of its slide
 * type, in six contrasting templates (light and dark, several card, header and font styles), so a shared composition can be checked in any template.
 */
const POOL_THEMES = ['pitch-seed-round', 'pitch-momentum', 'sales-proposal-letter', 'sales-quota-crusher', 'education-' , 'strategy-']
function poolPage(list: string[]) {
  const all = [...Object.values(TEMPLATE_SAMPLES).flat(), ...Object.values(SKELETONS).flat(), DATA_SAMPLE] as { layout: string }[]
  const themes = POOL_THEMES.map((p) => DESIGNS.find((d) => d.id === p) ?? DESIGNS.find((d) => d.id.startsWith(p) && d.look.mode === (p.startsWith('education') ? 'light' : 'dark') && !d.added)!).filter(Boolean)
  return list.flatMap((key) => {
    const [layout, name] = key.split('/') as [string, string]
    const pool = all.filter((s) => s.layout === layout).sort((a, b) => JSON.stringify(a).length - JSON.stringify(b).length)
    if (!pool.length) return [`<h2>${key}: no sample content for ${layout}</h2>`]
    // a cover (title/<name>) draws the title slide with and without a picture, a section divider and the closing slide
    const cover = layout === 'title'
    const firstOf = (l: string) => all.find((s) => s.layout === l)!
    const photo = { src: 'http://localhost:3100/template-assets/case-studies-3.jpg', alt: 'A photograph' }
    const samples: { s: unknown; tag: string; photo?: typeof photo }[] = cover
      ? [{ s: pool[pool.length - 1]!, tag: 'title, picture', photo }, { s: pool[0]!, tag: 'title' }, { s: firstOf('section-divider'), tag: 'section' }, { s: firstOf('thank-you'), tag: 'closing' }]
      : [{ s: pool[0]!, tag: 'shortest' }, { s: pool[pool.length - 1]!, tag: 'longest' }]
    let n = 0
    return [`<h2 style="font:700 22px Arial;margin:30px 0 8px">${key}</h2>`, ...themes.flatMap((d) => samples.map(({ s, tag, photo: ph }) => {
      const theme = { ...d.theme, style: { ...d.theme.style, layouts: { ...(d.theme.style?.layouts ?? {}), [layout]: name } } }
      const slide = composeSlide(s as never, theme as never, '16:9', () => `p${++n}`, ph ? { photo: ph } : {})
      return `<div style="display:inline-block;margin:6px;border:1px solid #bbb;vertical-align:top"><div style="font:12px Arial;padding:2px 6px;background:#eee">${d.name} (${d.look.mode}) — ${tag}</div>${renderToStaticMarkup(<SlideCanvas slide={slide as never} theme={theme as never} aspect="16:9" width={620} />)}</div>`
    }))]
  })
}

it('writes the template preview page', () => {
  const ids = (process.env['TEMPLATE_PREVIEW_IDS'] ?? '').split(',').filter(Boolean)
  const out = process.env['TEMPLATE_PREVIEW_OUT']
  if (!ids.length || !out) return
  if (ids[0]!.startsWith('pool:')) {
    writeFileSync(out, `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:16px;background:#fff">${poolPage([ids[0]!.slice(5), ...ids.slice(1)]).join('')}</body></html>`)
    return
  }
  const cards = ids.flatMap((id) => {
    const d = DESIGNS.find((x) => x.id === id)
    if (!d) return [`<h2>${id}: not found</h2>`]
    let n = 0
    const t = templateSlides(id, '16:9', () => `e${++n}`, 'http://localhost:3100/template-assets')!
    return [`<h2 style="font:700 22px Arial;margin:30px 0 8px">${d.name} (${d.look.mode}) — ${t.slides.length} slides</h2>`, ...t.slides.map((s, i) => `<div style="display:inline-block;margin:6px;border:1px solid #bbb;vertical-align:top"><div style="font:12px Arial;padding:2px 6px;background:#eee">${i + 1}. ${s.layoutId ?? ''}</div>${renderToStaticMarkup(<SlideCanvas slide={s as never} theme={d.theme} aspect="16:9" width={620} />)}</div>`)]
  })
  writeFileSync(out, `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:16px;background:#fff">${cards.join('')}</body></html>`) // (a doctype: without it the browser's quirks mode draws tables far too small)
})
