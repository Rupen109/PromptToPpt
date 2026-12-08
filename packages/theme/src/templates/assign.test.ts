import { describe, expect, it } from 'vitest'
import type { SlideContent, Theme } from '@prompttoppt/validation'
import { composeSlide } from '../layout'
import { VARIANT_NAMES } from '../layout/variants'
import { POOL_COVERS } from '../layout/pool'
import { ALL_COVERS } from '../layout/rounds'
import { DATA_SAMPLE, SAMPLES } from '../samples'
import { CONTENT_TYPES, assignLayouts, sharedLayouts, templateMood, type AssignTemplate } from './assign'
import { DESIGNS, OWN_LAYOUTS } from './build'
import { LAYOUT_ASSIGNMENTS } from './layout-assignments'
import { assignInput, sharedPools } from './pools'
import { SKELETONS } from './skeletons'

/**
 * EVERY TEMPLATE, EVERY SLIDE TYPE (docs/TEMPLATE_REDESIGN_PLAN.md "Round 8"): switching from any template to any other changes how the slides are BUILT, not only their colours.
 */
describe('every template draws every content slide type its own way', () => {
  it('every template names a composition that exists for every content slide type', () => {
    for (const d of DESIGNS) for (const l of CONTENT_TYPES) {
      const name = d.theme.style?.layouts?.[l]
      expect(name, `${d.id} has no composition for ${l}`).toBeDefined()
      expect(VARIANT_NAMES[l], `${d.id}: ${l}/${name}`).toContain(name)
    }
  })

  it('every template has a cover of its own or one from the shared pool (title, section and closing slides follow the template, not only its kit)', () => {
    if (!Object.keys(POOL_COVERS).length) return // (until the cover pool exists)
    for (const d of DESIGNS) {
      const name = d.theme.style?.layouts?.['title']
      expect(name && name in ALL_COVERS, `${d.id} has no cover: ${name}`).toBe(true)
    }
  })

  it('the committed table is complete and up to date (a new template or a removed composition needs WRITE_LAYOUT_ASSIGNMENTS=fill)', () => {
    expect(assignLayouts(assignInput(), sharedPools(), LAYOUT_ASSIGNMENTS, 'fill')).toEqual(LAYOUT_ASSIGNMENTS)
  })

  it('a template\'s own compositions always win over the pool, and the pool never hands out one that belongs to another template', () => {
    const pools = sharedPools()
    for (const d of DESIGNS) for (const [l, name] of Object.entries(LAYOUT_ASSIGNMENTS[d.id] ?? {})) {
      expect(OWN_LAYOUTS[d.id]?.[l], `${d.id}: ${l} is its own and was also assigned`).toBeUndefined()
      expect(pools[l as keyof typeof pools].map((o) => o.name), `${d.id}: ${l}/${name}`).toContain(name)
    }
  })

  it('no two templates are alike: any two share only a few slide layouts, and two of the same category even fewer', () => {
    const lay = DESIGNS.map((d) => ({ id: d.id, cat: d.category, l: d.theme.style?.layouts ?? {} }))
    let worst = 0, worstSame = 0, total = 0, pairs = 0
    for (let i = 0; i < lay.length; i++) for (let j = i + 1; j < lay.length; j++) {
      const s = sharedLayouts(lay[i]!.l, lay[j]!.l)
      total += s; pairs++
      if (lay[i]!.cat === lay[j]!.cat) worstSame = Math.max(worstSame, s); else worst = Math.max(worst, s)
    }
    // the bounds stop a later change from quietly making templates alike again
    expect({ worst: worst <= MAX_SHARED, worstSame: worstSame <= MAX_SHARED_SAME_CATEGORY, mean: total / pairs <= MAX_MEAN }).toEqual({ worst: true, worstSame: true, mean: true })
  })

  it('every pool composition really draws its own arrangement: with ordinary content on a 16:9 slide, no two compositions of a slide type come out the same', () => {
    const theme = DESIGNS.find((d) => d.id === 'pitch-seed-round')!.theme
    const content = (l: string): SlideContent => (l === 'data' ? DATA_SAMPLE : (Object.values(SKELETONS).flat().find((s) => s.layout === l) ?? SAMPLES.find((s) => s.layout === l))!)
    const clashes: string[] = []
    for (const [l, pool] of Object.entries(sharedPools())) {
      const seen = new Map<string, string>()
      for (const o of pool) {
        const t: Theme = { ...theme, style: { ...theme.style!, layouts: { [l]: o.name } } }
        let n = 0
        const el = composeSlide(content(l), t, '16:9', () => `e${n++}`).elements.filter((e) => !e.decorative)
        const geo = el.map((e) => `${e.type}:${Math.round(e.x / 24)},${Math.round(e.y / 24)},${Math.round(e.width / 24)},${Math.round(e.height / 24)}`).sort().join(' ')
        if (seen.has(geo)) clashes.push(`${l}: ${o.name} draws the same as ${seen.get(geo)}`)
        else seen.set(geo, o.name)
      }
    }
    expect(clashes).toEqual([])
  })
})

/** of the 23 slots (22 content slide types and the cover), measured on the committed table when the pool was built (round 8: mean 2.85, worst pair 8, worst pair in one category 5) */
const MAX_SHARED = 8
const MAX_SHARED_SAME_CATEGORY = 5
const MAX_MEAN = 3

describe('the assignment itself', () => {
  const t = (id: string, category: string, own: Record<string, string> = {}, mood: AssignTemplate['mood'] = 'clean'): AssignTemplate => ({ id, category, mood, own })
  const pools = { metrics: [{ name: 'a', mood: ['clean'] as const }, { name: 'b', mood: ['bold'] as const }, { name: 'c', mood: ['editorial'] as const }] }

  it('spreads the pool: three templates and three compositions, each takes a different one; a template\'s own composition is left alone', () => {
    const out = assignLayouts([t('x', 'p'), t('y', 'p'), t('z', 'p'), t('w', 'p', { metrics: 'own-1' })], pools, {}, 'rebalance')
    expect(new Set(['x', 'y', 'z'].map((id) => out[id]!.metrics)).size).toBe(3)
    expect(out['w']).toBeUndefined()
  })

  it('prefers a composition whose mood suits the template', () => {
    const out = assignLayouts([t('x', 'p', {}, 'bold'), t('y', 'q', {}, 'editorial')], pools, {}, 'rebalance')
    expect(out['x']!.metrics).toBe('b')
    expect(out['y']!.metrics).toBe('c')
  })

  it('fill keeps every existing choice (templates people use do not change) and only fills the gaps; same input, same table', () => {
    const prev = { x: { metrics: 'a' }, y: { metrics: 'a' } }
    const out = assignLayouts([t('x', 'p'), t('y', 'p'), t('z', 'p')], pools, prev, 'fill')
    expect(out['x']!.metrics).toBe('a')
    expect(out['y']!.metrics).toBe('a')
    expect(out['z']!.metrics).not.toBe('a')
    expect(assignLayouts([t('x', 'p'), t('y', 'p'), t('z', 'p')], pools, prev, 'fill')).toEqual(out)
  })

  it('reads a template\'s character from how it is styled', () => {
    expect(templateMood({ card: 'sticker', uppercaseHeadings: true }, 'Bebas Neue')).toBe('bold')
    expect(templateMood({ header: 'duo', card: 'outline', decor: 'rules' }, 'Playfair Display')).toBe('editorial')
    expect(templateMood({ card: 'tint', header: 'accent' }, 'Inter')).toBe('clean')
  })
})
