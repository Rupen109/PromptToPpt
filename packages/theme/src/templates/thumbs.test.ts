// @ts-nocheck — reads files with Node APIs this browser package does not type (like _assign-layouts.test.ts); vitest still runs it
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CATEGORIES } from './categories'
import { DESIGNS, DESIGNS_NEWEST_FIRST } from './build'
import { THUMB_SIZE, THUMB_VERSION, thumbKey } from './thumb'

/**
 * Every template has a cover picture that was made from its CURRENT design and cover slide (apps/web/public/template-thumbs/<id>.webp, list in apps/web/lib/template-thumbs.generated.json).
 * If this fails you added or changed a template, its cover slide, the photo pool, or raised THUMB_VERSION: run the website (`pnpm dev`) and then `pnpm templates:thumbs`
 * (add `-- --all` after raising THUMB_VERSION), and commit the pictures and the list. Why: a gallery card shows this small picture instead of drawing the cover live, which
 * would load the whole template engine in the visitor's browser (see components/templates/TemplateThumb.tsx).
 */
const WEB = new URL('../../../../apps/web/', import.meta.url)
const FIX = 'run the website (pnpm dev) and then `pnpm templates:thumbs` (with `-- --all` after raising THUMB_VERSION), and commit the pictures and apps/web/lib/template-thumbs.generated.json'

describe('template cover pictures', () => {
  const list: Record<string, string> = JSON.parse(readFileSync(new URL('lib/template-thumbs.generated.json', WEB), 'utf8'))
  const dir = new URL('public/template-thumbs/', WEB)

  it('every template has one, made from what it looks like now', () => {
    const stale = DESIGNS.filter((d) => list[d.id] !== thumbKey(d.id) || !existsSync(new URL(`${d.id}.webp`, dir))).map((d) => d.id)
    expect(stale, `${stale.length} cover pictures are missing or out of date (${stale.slice(0, 8).join(', ')}${stale.length > 8 ? ', …' : ''}): ${FIX}`).toEqual([])
  })

  it('each is a real, small WebP picture', () => {
    for (const d of DESIGNS) {
      const file = new URL(`${d.id}.webp`, dir)
      if (!existsSync(file)) continue // reported by the test above
      const head = readFileSync(file).subarray(0, 12)
      expect(head.subarray(0, 4).toString('latin1'), `${d.id} is not a WebP file`).toBe('RIFF')
      expect(head.subarray(8, 12).toString('latin1'), `${d.id} is not a WebP file`).toBe('WEBP')
      const kb = statSync(file).size / 1024
      expect(kb, `${d.id} is ${Math.round(kb)} KB: a card picture should be under 60 KB`).toBeLessThan(60)
      expect(kb, `${d.id} is only ${kb.toFixed(1)} KB: it looks empty`).toBeGreaterThan(2)
    }
  })

  it('nothing is left over from a template that no longer exists', () => {
    const ids = new Set(DESIGNS.map((d) => d.id))
    const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.webp')) : []
    expect(files.filter((f) => !ids.has(f.slice(0, -5))), `pictures of removed templates: ${FIX}`).toEqual([])
    expect(Object.keys(list).filter((id) => !ids.has(id)), `the list names removed templates: ${FIX}`).toEqual([])
  })

  it('the gallery\'s small catalogue file is current (names, taglines, categories, free or Pro, newest first)', () => {
    const file: { categories: unknown[]; designs: unknown[] } = JSON.parse(readFileSync(new URL('lib/template-catalog.generated.json', WEB), 'utf8'))
    const now = { categories: CATEGORIES.map((c) => ({ id: c.id, name: c.name, blurb: c.blurb })), designs: DESIGNS_NEWEST_FIRST.map((d) => ({ id: d.id, name: d.name, tagline: d.tagline, category: d.category, premium: d.premium })) }
    expect(file, `apps/web/lib/template-catalog.generated.json is out of date: ${FIX}`).toEqual(now)
  })

  it('the website writes the picture size the same as the theme does', () => {
    const web = readFileSync(new URL('lib/template-thumbs.ts', WEB), 'utf8')
    expect(web).toContain(`width: ${THUMB_SIZE.width}, height: ${THUMB_SIZE.height}`)
  })

  it('no code that runs in the browser imports the theme package, except the three that draw slides (it would bring the whole template engine, about 600 KB compressed, into the page)', () => {
    // only the live fallbacks for a template that has no cover picture yet (ThumbSlide) and the dev-only lab; the template page's preview gets its deck from /template-deck/<id>
    const ALLOWED = ['components/templates/ThumbSlide.tsx', 'components/templates/TemplateLab.tsx']
    const root = new URL('./', WEB).pathname
    const files: string[] = []
    const walk = (dir: string) => { for (const e of readdirSync(dir, { withFileTypes: true })) { const p = `${dir}/${e.name}`; if (e.isDirectory()) { if (!['node_modules', '.next', 'public'].includes(e.name)) walk(p) } else if (/\.tsx?$/.test(e.name)) files.push(p) } }
    for (const d of ['app', 'components', 'lib']) walk(`${root}${d}`)
    const bad = files.filter((f) => { const t = readFileSync(f, 'utf8'); return /^\s*['"]use client['"]/.test(t.slice(0, 200)) && /from ['"]@prompttoppt\/theme['"]/.test(t) && !ALLOWED.some((a) => f.endsWith(a)) }).map((f) => f.slice(root.length))
    expect(bad, `a component that runs in the browser imports @prompttoppt/theme: read names from lib/template-catalog.ts instead (docs/WEB_PERFORMANCE.md)`).toEqual([])
  })

  it('the key follows the design, the cover and THUMB_VERSION, and the size is 16:9', () => {
    expect(thumbKey('tech-tech-radar')).toBe(thumbKey('tech-tech-radar'))
    expect(thumbKey('tech-tech-radar')).not.toBe(thumbKey('tech-system-design'))
    expect(thumbKey('no-such-template')).toBeNull()
    expect(THUMB_VERSION).toBeGreaterThanOrEqual(1)
    expect(THUMB_SIZE.width / THUMB_SIZE.height).toBeCloseTo(16 / 9, 2)
  })
})
