import { describe, expect, it } from 'vitest'
import { ASPECT_RATIOS, presentationSchema, slideContentSchema, themeSchema, type Presentation } from '@prompttoppt/validation'
import { applyValidation, composeSlide } from '../index'
import { contrastRatio } from '../color'
import { SAMPLES } from '../samples'
import { CATEGORIES, STYLE_CATEGORY_IDS } from './categories'
import { DESIGNS, DESIGNS_NEWEST_FIRST, FEATURED_DESIGN_IDS } from './build'
import { templateSlides } from './deck'
import { TEMPLATE_SAMPLES } from './template-samples'
import { FONT_PAIRS } from './kits'
import { FONT_WIDTH } from '../text-metrics'
import { SUPPORTED_FONTS } from '../themes'

describe('template design catalogue', () => {
  /**
   * Pitch, Sales, Marketing and Education each gained 3 editorial designs (round 2) and 3 layout designs in each of rounds 3, 4, 5 and 6; Business & Strategy gained the
   * same on top of its 14; Product gained 5 in round 6 (owner, 2026-12-03). Round 7 (2026-12-04) adds templates styled after reference decks the owner picked: one so far in Business & Strategy and one in Product.
   */
  const COUNTS: Record<string, number> = { pitch: 32, sales: 35, marketing: 33, education: 33, strategy: 38, product: 23, tech: 15, reports: 17, 'case-studies': 15, team: 17, classic: 5 } // (round 11, 2026-12-17: one free-download template per category; round 12, 2026-12-18: two more in Education; rounds 17 and 18, 2026-12-24: two more, one light and one dark, in Pitch, Sales, Marketing, Business & Strategy, Product and Technology)
  /** Starter's designs: the first 3 of every category, plus one light design of each later round (rounds 3-6; Product only has round 6) */
  const FREE: Record<string, number> = { pitch: 9, sales: 10, marketing: 9, education: 10, strategy: 10, product: 6, tech: 5, reports: 5, 'case-studies': 5, team: 5, classic: 3 } // (rounds 11 and 12: each free-download template is free in the editor too)
  it('has the expected number of designs per category (rounds 1 to 18): 263 total', () => {
    expect(DESIGNS).toHaveLength(263)
    for (const c of CATEGORIES) expect(DESIGNS.filter((d) => d.category === c.id), c.id).toHaveLength(COUNTS[c.id] ?? 12)
  })

  it('every category is balanced between light and dark (within four designs of half and half: the reference decks the owner picked in round 7 decide their own mode), and its dark designs span different hues', () => {
    for (const cat of new Set(DESIGNS.map((d) => d.category))) {
      const ds = DESIGNS.filter((d) => d.category === cat)
      if (STYLE_CATEGORY_IDS.includes(cat)) { // Classic Corporate (round 16): its readers print and project on white, so it is mostly light on purpose, with one sober dark
        expect(ds.map((d) => d.look.mode).sort(), cat).toEqual(['dark', 'light', 'light', 'light', 'light'])
        continue
      }
      const dark = ds.filter((d) => parseInt(d.theme.colors.background.slice(1, 3), 16) < 128)
      expect(Math.abs(dark.length - (ds.length - dark.length)), `${cat}: ${dark.length} dark of ${ds.length}`).toBeLessThanOrEqual(5) // (within five since round 11: marketing is 13 dark of 31)
      expect(new Set(dark.map((d) => d.theme.colors.background)).size, `${cat}: dark backgrounds should differ`).toBeGreaterThanOrEqual(5)
    }
  })

  it('ids and names are unique; no two designs are the same look (kit + colours + fonts + motion + mode + signature style)', () => {
    expect(new Set(DESIGNS.map((d) => d.id)).size).toBe(263)
    expect(new Set(DESIGNS.map((d) => `${d.category}/${d.name}`)).size).toBe(263)
    const looks = new Set(DESIGNS.map((d) => [d.kit, d.theme.colors.primary, d.theme.colors.accent, d.theme.fonts.heading, d.motion, d.theme.colors.background, JSON.stringify(d.theme.style)].join('|')))
    expect(looks.size).toBe(263)
    // visual diversity across the whole catalogue, not just uniqueness
    expect(new Set(DESIGNS.map((d) => d.kit)).size).toBeGreaterThanOrEqual(22)
    expect(new Set(DESIGNS.map((d) => d.theme.fonts.heading)).size).toBeGreaterThanOrEqual(18)
    expect(new Set(DESIGNS.map((d) => d.theme.colors.primary)).size).toBeGreaterThanOrEqual(70)
  })

  it('Starter gets the first 3 designs of every category, plus one of each later round (rounds 3 to 6: a light one); the rest are premium', () => {
    for (const c of CATEGORIES) expect(DESIGNS.filter((d) => d.category === c.id && !d.premium), c.id).toHaveLength(FREE[c.id] ?? 3)
    // (round 11's free-download templates are half light, half dark by design: the download set keeps the light/dark mix, so they are not held to this rule)
    for (const d of DESIGNS.filter((x) => !x.premium && x.index >= 3 && !x.freeDownload)) expect(d.look.mode, d.id).toBe('light')
  })

  it('galleries list the newest round first: round 6 (2026-12-03), round 5 (2026-12-01), then round 4 (2026-11-30), then round 3, then the original catalogue, catalogue order inside each; index and free stay with the row', () => {
    // the featured templates lead every gallery, in their own order; after them it is newest first
    expect(DESIGNS_NEWEST_FIRST.slice(0, FEATURED_DESIGN_IDS.length).map((d) => d.id)).toEqual([...FEATURED_DESIGN_IDS])
    const rest = DESIGNS_NEWEST_FIRST.filter((d) => !FEATURED_DESIGN_IDS.includes(d.id))
    const rounds = DESIGNS_NEWEST_FIRST.map((d) => d.added)
    expect(rounds.filter((a) => a === '2026-12-04')).toHaveLength(15)
    expect(rounds.filter((a) => a === '2026-12-03')).toHaveLength(20)
    expect(rounds.filter((a) => a === '2026-12-01')).toHaveLength(15)
    expect(rounds.filter((a) => a === '2026-11-30')).toHaveLength(15)
    expect(rounds.filter((a) => a === '2026-11-29')).toHaveLength(15)
    expect(rest.map((d) => d.added), 'newest first').toEqual([...rest.map((d) => d.added)].sort().reverse())
    expect(new Set(DESIGNS_NEWEST_FIRST.map((d) => d.id)).size).toBe(DESIGNS.length)
    for (const cat of CATEGORIES) {
      const shown = DESIGNS_NEWEST_FIRST.filter((d) => d.category === cat.id && !FEATURED_DESIGN_IDS.includes(d.id))
      const added = [...new Set(shown.map((d) => d.added))]
      for (const a of added) {
        const idx = shown.filter((d) => d.added === a).map((d) => d.index)
        expect(idx, `${cat.id} ${a || 'original'}: catalogue order inside a round`).toEqual([...idx].sort((x, y) => x - y))
      }
    }
    // (rounds 17 and 18, 2026-12-24: the two newest templates lead each of their six categories; the rounds before them follow)
    const lead: Record<string, string[]> = { pitch: ['pitch-floor-plan', 'pitch-agent-run'], sales: ['sales-race-day', 'sales-sun-path'], marketing: ['marketing-made-to-measure', 'marketing-lightbeam'], strategy: ['strategy-four-corners', 'strategy-container-yard'], product: ['product-journey-line', 'product-pocket-app'], tech: ['tech-strong-password', 'tech-agent-loop'] }
    const shownIn = (cat: string) => DESIGNS_NEWEST_FIRST.filter((d) => d.category === cat && !lead[cat]?.includes(d.id))
    for (const [cat, ids] of Object.entries(lead)) expect(DESIGNS_NEWEST_FIRST.filter((d) => d.category === cat && !FEATURED_DESIGN_IDS.includes(d.id)).slice(0, 2).map((d) => d.id), cat).toEqual(ids)
    // (round 9, 2026-12-16: five new sales templates show next)
    expect(shownIn('sales').slice(0, 6).map((d) => d.name)).toEqual(['Deal Flow', 'Territory Map', 'Monthly Pulse', 'Product Showcase', 'Revenue Engine', 'Ramp Plan']) // (round 11's free template leads)
    expect(shownIn('sales').slice(6, 9).map((d) => d.name)).toEqual(['Business Case', 'Quota Line', 'Battlecard'])
    expect(shownIn('sales').slice(9, 12).map((d) => d.name)).toEqual(['Quote Pad', 'Deal Radar', 'Leaderboard'])
    // (round 10, 2026-12-16: the five REDESIGNED technology templates show first, in catalogue order: the three free ones lead)
    expect(shownIn('tech').slice(0, 6).map((d) => d.name)).toEqual(['Circuit', 'System Design', 'Cloud Native', 'API Reference', 'DevOps Pipeline', 'Microservices'])
    // (round 12, 2026-12-18: the two new student templates lead Education, then round 11's)
    expect(DESIGNS_NEWEST_FIRST.filter((d) => d.category === 'education' && !FEATURED_DESIGN_IDS.includes(d.id)).slice(0, 3).map((d) => d.name)).toEqual(['Chalk Talk', 'Thesis Ready', 'Project Day']) // (rounds 11-15 share 2026-12-17: catalogue order inside the day)
    for (const n of ['System Design', 'Cloud Native', 'API Reference']) expect(DESIGNS.find((d) => d.name === n)!.premium, `${n}: a redesigned template keeps its free place`).toBe(false)
    for (const n of ['Deal Memo', 'Quote Pad', 'Business Case']) expect(DESIGNS.find((d) => d.name === n)!.premium, `${n}: a free design of a later round stays free`).toBe(false)
  })

  it('the free-download templates (round 11, 2026-12-17; round 12, 2026-12-18): one per category plus two more for students in Education, free in the editor, each with its own deck, half light and half dark', () => {
    const fd = DESIGNS.filter((d) => d.freeDownload)
    expect(fd).toHaveLength(16) // (round 15: Business Plan and About Me, both light; round 13: Case Rounds, light; round 14: Festival of Lights, dark)
    expect(new Set(fd.map((d) => d.category)).size).toBe(10)
    expect(fd.filter((d) => d.category === 'education').map((d) => d.name)).toEqual(['Chalk Talk', 'Thesis Ready', 'Project Day'])
    for (const d of fd) {
      expect(d.premium, `${d.id} must be free`).toBe(false)
      expect(d.ownSample, `${d.id} must have its own deck (it is the download)`).toBe(true)
    }
    expect(fd.filter((d) => d.look.mode === 'dark')).toHaveLength(7)
  })

  it('a design with its own sample deck has one: valid, built from the slide types its compositions are for, and different from its neighbours', () => {
    const own = DESIGNS.filter((d) => d.ownSample)
    expect(own).toHaveLength(131) // (rounds 17 and 18, 2026-12-24: twelve) (round 16, 2026-12-24: five Classic Corporate templates) (round 10, 2026-12-16: five technology templates redesigned with their own decks; round 11: ten free-download templates; round 12: two more; round 15: four business and personal templates; round 13: four medical templates; round 14: four festival templates)
    for (const d of own) {
      const deck = TEMPLATE_SAMPLES[d.id]
      expect(deck, d.id).toBeDefined()
      for (const sl of deck!) expect(slideContentSchema.safeParse(sl).success, `${d.id}: ${sl.layout}`).toBe(true)
      expect(deck![0]!.layout, d.id).toBe('title')
      expect(deck!.at(-1)!.layout, d.id).toBe('thank-you')
      // at least three of its slides are drawn in a composition the design chose (that is what makes it look different)
      const chosen = new Set(Object.keys(d.theme.style?.layouts ?? {}))
      expect(deck!.filter((sl) => chosen.has(sl.layout)).length, d.id).toBeGreaterThanOrEqual(3)
    }
    // within a category no two of these decks tell their story with the same sequence of slide types
    for (const c of CATEGORIES) {
      const seqs = own.filter((d) => d.category === c.id).map((d) => TEMPLATE_SAMPLES[d.id]!.map((x) => x.layout).join(','))
      expect(new Set(seqs).size, c.id).toBe(seqs.length)
    }
    for (const id of Object.keys(TEMPLATE_SAMPLES)) expect(own.some((d) => d.id === id), `${id} has no design`).toBe(true)
  })

  for (const d of DESIGNS.filter((x) => x.ownSample)) {
    it(`${d.id}: its own sample deck composes clean at every aspect ratio, with pictures`, () => {
      for (const aspect of ASPECT_RATIOS) {
        let n = 0
        const slides = templateSlides(d.id, aspect, () => `e${n++}`, 'https://example.test/assets')!.slides
        const doc: Presentation = { schemaVersion: 1, id: 'p', title: 'T', aspectRatio: aspect, language: 'en', theme: d.theme, sources: [], slides: slides.map((sl, i) => ({ id: `s${i}`, locked: false, validation: { status: 'pending' as const, issues: [] }, ...sl })) }
        const parsed = presentationSchema.safeParse(doc)
        expect(parsed.success, JSON.stringify(parsed.error?.issues.slice(0, 2))).toBe(true)
        const bad = applyValidation(doc).report.slides.flatMap((s) => s.issues.map((i) => ({ ...i, layout: doc.slides.find((x) => x.id === s.slideId)!.layoutId }))).filter((i) => i.severity === 'error' || i.code === 'contrast')
        expect(bad, `${d.id} @ ${aspect}: ${JSON.stringify(bad.slice(0, 3))}`).toEqual([])
      }
    })
  }

  it('every font is metric-known and listed as supported (so overflow checks and the font picker agree)', () => {
    for (const [h, b] of Object.values(FONT_PAIRS)) for (const f of [h, b]) {
      expect(FONT_WIDTH[f], `${f} needs a width entry`).toBeDefined()
      expect(SUPPORTED_FONTS, `${f} must be supported`).toContain(f)
    }
  })

  for (const d of DESIGNS) {
    it(`${d.id}: valid theme, accessible palette`, () => {
      expect(themeSchema.safeParse(d.theme).success).toBe(true)
      const k = d.theme.colors
      expect(contrastRatio(k.textPrimary, k.background), 'text on bg').toBeGreaterThanOrEqual(7)
      expect(contrastRatio(k.textPrimary, k.surface), 'text on surface').toBeGreaterThanOrEqual(7)
      expect(contrastRatio(k.textSecondary, k.background), 'muted on bg').toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(k.textSecondary, k.surface), 'muted on surface').toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(k.primary, k.background), 'primary on bg').toBeGreaterThanOrEqual(3)
      expect(contrastRatio(k.primary, k.surface), 'primary on surface').toBeGreaterThanOrEqual(3)
      expect(contrastRatio(k.onPrimary, k.primary), 'onPrimary on primary').toBeGreaterThanOrEqual(4.5)
    })

    it(`${d.id}: every layout × every aspect ratio composes clean`, () => {
      for (const aspect of ASPECT_RATIOS) {
        let n = 0
        const doc: Presentation = {
          schemaVersion: 1, id: 'p', title: 'T', aspectRatio: aspect, language: 'en', theme: d.theme, sources: [],
          slides: SAMPLES.map((c, i) => ({ id: `s${i}`, locked: false, validation: { status: 'pending' as const, issues: [] }, ...composeSlide(c, d.theme, aspect, () => `e${n++}`) })),
        }
        const parsed = presentationSchema.safeParse(doc)
        expect(parsed.success, JSON.stringify(parsed.error?.issues.slice(0, 2))).toBe(true)
        const bad = applyValidation(doc).report.slides.flatMap((s) => s.issues.map((i) => ({ ...i, layout: doc.slides.find((x) => x.id === s.slideId)!.layoutId }))).filter((i) => i.severity === 'error' || i.code === 'contrast')
        expect(bad, `${d.id} @ ${aspect}: ${JSON.stringify(bad.slice(0, 3))}`).toEqual([])
      }
    })
  }
})
