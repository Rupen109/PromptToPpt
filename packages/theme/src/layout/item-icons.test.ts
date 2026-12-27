import { describe, expect, it } from 'vitest'
import type { ContentIcon, SlideContent, SlideElement } from '@prompttoppt/validation'
import { composeDeck } from '../templates/deck'
import { DESIGNS } from '../templates/build'
import { getTheme } from '../themes'
import { validateSlide } from '../validate'
import { composeSlide } from './index'
import { itemAnchors, itemWords, placeItemIcons } from './item-icons'

/** "An icon for each point" (docs/ICONS.md): one placement rule for every design, all or none on a slide, words never smaller, nothing covered, the numbers become icons. */
const n = { speakerNotes: '', sources: [] }
const line = (name: string): ContentIcon => ({ kind: 'line', name, draw: [['circle', { cx: 12, cy: 12, r: 9 }]], alt: name })
const pic = (name: string): ContentIcon => ({ kind: '3d', name, look: 'clay', src: `https://slidesdone.app/icons3d/${name}-clay.webp?v=1`, alt: name })
const REAL: SlideContent[] = [
  { layout: 'title-body', title: 'Why we win', bullets: ['Grow revenue by 30% this year', 'Cut operating costs', 'Secure customer data', 'Hire twenty engineers'], ...n },
  { layout: 'process', title: 'How onboarding works', steps: [{ label: 'Sign up', detail: 'Create an account in a minute' }, { label: 'Connect data', detail: 'Link your bank and payment tools' }, { label: 'Automate', detail: 'Rules file every receipt' }, { label: 'Report', detail: 'A tax summary at year end' }], ...n },
  { layout: 'agenda', title: 'Agenda', items: [{ label: 'Market opportunity' }, { label: 'Our product' }, { label: 'Business model' }, { label: 'Team' }, { label: 'Next steps' }], ...n },
  { layout: 'pillars', title: 'Our three pillars', pillars: [{ heading: 'Security', detail: 'Bank-grade encryption everywhere' }, { heading: 'Speed', detail: 'Receipts filed in seconds' }, { heading: 'Support', detail: 'Humans on call every day' }], ...n },
  { layout: 'metrics', title: 'Results so far', metrics: [{ value: '42%', label: 'Faster close' }, { value: '3x', label: 'Revenue growth' }, { value: '98', label: 'Customer satisfaction' }], ...n },
  { layout: 'timeline', title: 'Rollout', steps: [{ label: 'Q1 launch', detail: 'Public beta in India' }, { label: 'Q2 growth', detail: 'Paid plans and partners' }, { label: 'Q3 expand', detail: 'Into Europe' }, { label: 'Q4 scale', detail: 'Enterprise features' }], ...n },
  { layout: 'roadmap', title: 'Roadmap', phases: [{ label: 'Q1', heading: 'Launch the app', bullets: ['Beta'] }, { label: 'Q2', heading: 'Grow the team', bullets: ['Hiring'] }, { label: 'Q3', heading: 'Expand to Europe', bullets: ['EU entity'] }, { label: 'Q4', heading: 'Security audit', bullets: ['SOC 2'] }], ...n },
  { layout: 'funnel', title: 'Sales funnel', stages: [{ label: 'Visitors' }, { label: 'Sign-ups' }, { label: 'Trials' }, { label: 'Customers' }], ...n },
] as SlideContent[]
const withIcons = (c: SlideContent, ic: (i: number) => ContentIcon) => ({ ...c, icons: { items: itemAnchors(c).map((_, i) => ic(i)) } }) as SlideContent
let k = 0
const gen = () => `t${k++}`
const textOf = (e: SlideElement) => (e.type === 'text' ? e.paragraphs.map((p) => p.runs.map((r) => r.text).join('')).join(' ') : '')

describe('an icon on each point, across every design', () => {
  for (const kind of ['line', '3d'] as const) {
    it(`${kind}: every point or none on each slide; nothing new for the checker; words keep their size; no icon covers words or leaves the slide; most slides get them`, () => {
      let withAll = 0, total = 0
      for (const d of DESIGNS) {
        const plain = composeDeck(REAL, d, '16:9', gen)
        const shown = composeDeck(REAL.map((c) => withIcons(c, (i) => (kind === 'line' ? line(`i${i}`) : pic(`i${i}`)))), d, '16:9', gen)
        shown.forEach((s, i) => {
          const want = itemAnchors(REAL[i]!).length
          const icons = s.elements.filter((e) => e.type === 'icon')
          total++
          expect([0, want], `${d.id} slide ${i}`).toContain(icons.length)
          if (icons.length === want) withAll++
          const before = new Set(validateSlide({ ...plain[i]!, id: 'x', locked: false } as never, d.theme).map((x) => x.code))
          expect(validateSlide({ ...s, id: 'x', locked: false } as never, d.theme).filter((x) => !before.has(x.code)), `${d.id} slide ${i}`).toEqual([])
          // words keep their size (texts that are not lists, paired in slide order; a number that became an icon is gone)
          const sized = (els: SlideElement[]) => els.filter((e): e is Extract<SlideElement, { type: 'text' }> => e.type === 'text' && !e.paragraphs.some((p) => p.list) && !/^(step\s*)?0?\d{1,2}[.)]?$/i.test(textOf(e).trim()))
          // (checked on the slide as it is drawn: in a whole deck the type scale is then made one size per level for all slides, layout/harmonize.ts)
          const one = composeSlide(REAL[i]!, d.theme, '16:9', gen).elements, oneIc = composeSlide(withIcons(REAL[i]!, (j) => (kind === 'line' ? line(`i${j}`) : pic(`i${j}`))), d.theme, '16:9', gen).elements
          const a = sized(one), b = sized(oneIc)
          if (oneIc.some((e) => e.type === 'icon')) { expect(b.length).toBe(a.length); a.forEach((t, j) => expect(b[j]!.fontSize, `${d.id} ${textOf(t)}`).toBe(t.fontSize)) }
          for (const e of icons) {
            expect(e.x >= 0 && e.y >= 0 && e.x + e.width <= 1920 && e.y + e.height <= 1080, `${d.id} slide ${i} off the slide`).toBe(true)
          }
        })
      }
      expect(withAll / total).toBeGreaterThan(0.85)
    })
  }
})

describe('the rule, slide by slide', () => {
  const t = getTheme('cobalt')
  it('a numbered agenda: the numbers become the icons (no number left), a line icon in the number\'s colour', () => {
    const agenda = REAL[2]!
    const plain = composeSlide(agenda, t, '16:9', gen)
    const nums = plain.elements.filter((e) => e.type === 'text' && /^0?[1-5]$/.test(textOf(e).trim()))
    if (!nums.length) return // (this design does not number its agenda)
    const s = composeSlide(withIcons(agenda, (i) => line(`i${i}`)), t, '16:9', gen)
    expect(s.elements.filter((e) => e.type === 'text' && /^0?[1-5]$/.test(textOf(e).trim()))).toHaveLength(0)
    expect(s.elements.filter((e) => e.type === 'icon')).toHaveLength(5)
  })
  it('a figure is never a marker: a metric of "98" stays on the slide', () => {
    for (const d of DESIGNS.slice(0, 60)) {
      const [s] = composeDeck([withIcons(REAL[4]!, (i) => line(`i${i}`))], d, '16:9', gen)
      expect(s!.elements.some((e) => textOf(e).trim() === '98'), d.id).toBe(true)
      expect(s!.elements.some((e) => textOf(e).trim() === '42%'), d.id).toBe(true)
    }
  })
  it('kept in the content: a new theme draws them again on the points', () => {
    const c = withIcons(REAL[1]!, (i) => line(`i${i}`))
    for (const id of ['cobalt', 'midnight', 'aurora']) expect(composeSlide(c, getTheme(id), '16:9', gen).elements.filter((e) => e.type === 'icon').length, id).toBe(4)
  })
  it('only the points that have an icon get one; a point named nowhere on the slide is reported, and then the slide gets none', () => {
    const c = REAL[3]!
    const base = composeSlide(c, t, '16:9', gen).elements
    const one = placeItemIcons(base, itemAnchors(c), [null, line('a'), null], { theme: t, aspect: '16:9', idGen: gen })
    expect(one.placed).toEqual([1]); expect(one.elements.filter((e) => e.type === 'icon')).toHaveLength(1)
    const lost = placeItemIcons(base, [...itemAnchors(c), 'A point that is not on this slide'], [line('a'), line('b'), line('c'), line('d')], { theme: t, aspect: '16:9', idGen: gen })
    expect(lost.elements.filter((e) => e.type === 'icon')).toHaveLength(0)
    expect(lost.missed.map((m) => m.index)).toEqual([0, 1, 2, 3]); expect(lost.missed[3]!.why).toBe('not-found')
    const some = placeItemIcons(base, [...itemAnchors(c), 'A point that is not on this slide'], [line('a'), line('b'), line('c'), line('d')], { theme: t, aspect: '16:9', idGen: gen, partial: true })
    expect(some.placed).toEqual([0, 1, 2])
  })
  it('a list: one icon per listed line in place of its bullet, the list moved over', () => {
    const c: SlideContent = { layout: 'title-body', title: 'Plain list', bullets: ['One', 'Two'], ...n } as SlideContent
    const base: SlideElement[] = [{ type: 'text', id: 'l', x: 100, y: 300, width: 1200, height: 400, rotation: 0, locked: false, zIndex: 2, opacity: 1, role: 'body', fontSize: 40, align: 'left', color: 'textPrimary', valign: 'top', paragraphs: [{ runs: [{ text: 'One' }], list: 'bullet' }, { runs: [{ text: 'Two' }], list: 'bullet' }] } as SlideElement]
    const r = placeItemIcons(base, itemAnchors(c), [line('a'), line('b')], { theme: t, aspect: '16:9', idGen: gen })
    const icons = r.elements.filter((e) => e.type === 'icon'), list = r.elements.find((e) => e.id === 'l')!
    expect(icons).toHaveLength(2); expect(icons[0]!.x).toBe(100); expect(icons[1]!.y).toBeGreaterThan(icons[0]!.y)
    expect(list.x).toBeGreaterThan(100 + icons[0]!.width)
    expect(list.type === 'text' && list.paragraphs.every((p) => !p.list)).toBe(true)
  })
})

describe('icons follow their points', () => {
  it('another slide type keeps each icon on its point (agenda → process with details, title-body → agenda)', async () => {
    const { convertContent } = await import('./convert')
    const agenda = withIcons({ layout: 'agenda', title: 'Plan', items: [{ label: 'Sign up', detail: 'In a minute' }, { label: 'Connect', detail: 'Your bank' }, { label: 'Report', detail: 'At year end' }], ...n } as SlideContent, (i) => line(`i${i}`))
    const asProcess = convertContent(agenda, 'process')!
    expect(asProcess.icons?.items.map((x) => x?.name)).toEqual(['i0', 'i1', 'i2'])
    const asBullets = convertContent(agenda, 'title-body')!
    expect(asBullets.icons?.items.map((x) => x?.name)).toEqual(['i0', 'i1', 'i2'])
  })
  it('carryIcons: by the point\'s words when points are reordered, added or removed; a gone point takes its icon with it', async () => {
    const { carryIcons } = await import('./item-icons')
    const from = withIcons({ layout: 'title-body', title: 'T', bullets: ['Alpha', 'Beta', 'Gamma'], ...n } as SlideContent, (i) => line(`i${i}`))
    const to = carryIcons(from, { layout: 'title-body', title: 'T', bullets: ['Gamma', 'Delta', 'Alpha'], ...n } as SlideContent)
    expect(to.icons?.items.map((x) => x?.name ?? null)).toEqual(['i2', null, 'i0'])
    const reworded = carryIcons(from, { layout: 'title-body', title: 'T', bullets: ['Alpha!', 'Beta!', 'Gamma!'], ...n } as SlideContent)
    expect(reworded.icons?.items.map((x) => x?.name)).toEqual(['i0', 'i1', 'i2']) // (as many points: by place)
    expect('icons' in carryIcons(from, { layout: 'quote', quote: 'Q', ...n } as SlideContent)).toBe(false)
  })
  it('withoutIcons: what a model reads never carries an icon\'s drawing', async () => {
    const { withoutIcons } = await import('@prompttoppt/validation')
    const c = withIcons(REAL[0]!, (i) => line(`i${i}`))
    expect(JSON.stringify(withoutIcons(c))).not.toContain('icons')
    expect(withoutIcons(REAL[0]!)).toBe(REAL[0])
  })
})

describe('itemWords', () => {
  it('gives each point its name and what the slide says about it (an icon is picked from both)', () => {
    const c = { layout: 'process', title: 'A day', steps: [{ label: 'Open', detail: 'Start the day' }, { label: 'Snap', detail: 'Photograph receipts' }], speakerNotes: '', sources: [] } as unknown as SlideContent
    expect(itemWords(c)).toEqual(['Open Start the day', 'Snap Photograph receipts'])
    const cmp = { layout: 'comparison', title: 'Then and now', left: { heading: 'Paper', bullets: ['Slow'] }, right: { heading: 'App', bullets: ['Fast'] }, speakerNotes: '', sources: [] } as unknown as SlideContent
    expect(itemWords(cmp)).toEqual(['Paper', 'App'])
  })
})
