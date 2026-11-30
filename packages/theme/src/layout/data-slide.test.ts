import { describe, expect, it } from 'vitest'
import { ASPECT_RATIOS, presentationSchema, slideContentSchema, type Presentation, type SlideContent } from '@prompttoppt/validation'
import { applyValidation, composeSlide } from '../index'
import { THEMES } from '../themes'
import { DESIGNS } from '../templates/build'
import { dataFitsTogether } from './index'

/** The data slide (docs/AI_DATA_VISUALS.md): figure cards, a chart and a table from one dataset, laid out clean in every design and every slide shape. */
const MONTHS = ['May 2026', 'Jun 2026', 'Jul 2026', 'Aug 2026', 'Sep 2026', 'Oct 2026']
const CASES: Record<string, SlideContent> = {
  sideBySide: slideContentSchema.parse({ layout: 'data', title: 'Tata car sales, May to October 2026', intro: 'Total monthly sales rose every month', chart: { chartType: 'line', labels: MONTHS, series: [{ name: 'Total', values: [59090, 62076, 62593, 65253, 68810, 73894] }] }, table: { header: ['Month', 'Total'], rows: MONTHS.map((m, i) => [m, ['59,090', '62,076', '62,593', '65,253', '68,810', '73,894'][i]!]) }, note: 'Source: v3cars.com — Tata Monthly Car Sales Figures in India (table 1)', datasetId: 'd1' }),
  stacked: slideContentSchema.parse({ layout: 'data', title: 'Top models by month', chart: { chartType: 'bar', labels: MONTHS, series: [{ name: 'Nexon', values: [19100, 18335, 17471, 18431, 20456, 21966] }, { name: 'Punch', values: [20208, 21006, 21313, 21320, 20333, 20525] }] }, table: { header: ['Model', ...MONTHS], rows: [['Nexon', '19,100', '18,335', '17,471', '18,431', '20,456', '21,966'], ['Punch', '20,208', '21,006', '21,313', '21,320', '20,333', '20,525']] }, note: 'Source: v3cars.com' }),
  bigTable: slideContentSchema.parse({ layout: 'data', title: 'Tata monthly car sales by model', table: { header: ['Model', ...MONTHS], rows: Array.from({ length: 11 }, (_, i) => [`Model ${i + 1}`, ...MONTHS.map((_, j) => `${(i + 1) * 1000 + j * 37}`)]) }, note: 'Source: v3cars.com' }),
  kpisChart: slideContentSchema.parse({ layout: 'data', title: 'October 2026 at a glance', kpis: [{ value: '73,894', label: 'Cars sold in October' }, { value: '+7.4%', label: 'Change from September' }, { value: 'Nexon', label: 'Best seller' }], chart: { chartType: 'bar', horizontal: true, labels: ['Nexon', 'Punch', 'Tiago', 'Sierra'], series: [{ name: 'October', values: [21966, 20525, 8043, 7205] }] } }),
  strip: slideContentSchema.parse({ layout: 'data', title: 'Total sales by month', chart: { chartType: 'line', labels: MONTHS, series: [{ name: 'Total', values: [59090, 62076, 62593, 65253, 68810, 73894] }] }, table: { header: ['Model', ...MONTHS], rows: [['Total', '59,090', '62,076', '62,593', '65,253', '68,810', '73,894']] }, note: 'Source: v3cars.com — table 1' }),
  negative: slideContentSchema.parse({ layout: 'data', title: 'Profit by year', chart: { chartType: 'bar', labels: ['2022', '2023', '2024'], series: [{ name: 'Profit', values: [12, -8, 20] }], unit: 'M' } }),
}

describe('the data slide', () => {
  it('a chart and a small table share a slide; a big table does not (the assistant then makes two slides)', () => {
    expect(dataFitsTogether(CASES['sideBySide'] as never)).toBe(true)
    expect(dataFitsTogether({ chart: {}, table: { header: Array(7).fill('x'), rows: [[], [], []] } })).toBe(false)
    expect(dataFitsTogether({ chart: {}, table: { header: Array(8).fill('x'), rows: [[]] } })).toBe(true) // a strip of totals by month reads under the chart
    expect(dataFitsTogether({ chart: {}, table: { header: ['a', 'b'], rows: Array(9).fill([]) } })).toBe(false)
    expect(dataFitsTogether({ table: { header: Array(8).fill('x'), rows: Array(16).fill([]) } })).toBe(true) // a table alone always has its slide
  })
  it('draws what it is given, keeps the figures exactly, and names its dataset on the chart and the table', () => {
    let n = 0
    const sl = composeSlide(CASES['sideBySide']!, THEMES[0]!, '16:9', () => `e${n++}`)
    const ch = sl.elements.find((e) => e.type === 'chart')!, tb = sl.elements.find((e) => e.type === 'table')!
    expect(ch).toMatchObject({ chartType: 'line', labels: MONTHS, series: [{ name: 'Total', values: [59090, 62076, 62593, 65253, 68810, 73894] }], datasetId: 'd1' })
    expect(tb).toMatchObject({ header: ['Month', 'Total'], datasetId: 'd1' })
    expect(ch.x + ch.width).toBeLessThanOrEqual(tb.x) // side by side
    expect(sl.elements.some((e) => e.type === 'text' && e.paragraphs.some((p) => p.runs.some((r) => r.text.startsWith('Source:'))))).toBe(true)
  })
  for (const [name, content] of Object.entries(CASES)) {
    it(`${name}: every design and base theme × every slide shape composes clean (nothing off the slide, no overflow, readable)`, () => {
      const bad: string[] = []
      for (const theme of [...THEMES, ...DESIGNS.map((d) => d.theme)]) {
        for (const aspect of ASPECT_RATIOS) {
          let n = 0
          const doc: Presentation = { schemaVersion: 1, id: 'p', title: 'T', aspectRatio: aspect, language: 'en', theme, sources: [], slides: [{ id: 's0', locked: false, validation: { status: 'pending', issues: [] }, ...composeSlide(content, theme, aspect, () => `e${n++}`) }] }
          const parsed = presentationSchema.safeParse(doc)
          if (!parsed.success) { bad.push(`${theme.id} ${aspect}: schema ${JSON.stringify(parsed.error.issues[0])}`); continue }
          const issues = applyValidation(doc).report.slides.flatMap((s) => s.issues).filter((i) => i.severity === 'error' || i.code === 'contrast')
          if (issues.length) bad.push(`${theme.id} ${aspect}: ${issues.map((i) => i.code + ' ' + i.message).join('; ').slice(0, 200)}`)
          const data = doc.slides[0]!.elements.filter((e) => e.type === 'chart' || e.type === 'table')
          if (!data.length) bad.push(`${theme.id} ${aspect}: no chart or table drawn`)
        }
      }
      expect(bad.slice(0, 5), `${bad.length} problems`).toEqual([])
    }, 60_000)
  }
})
