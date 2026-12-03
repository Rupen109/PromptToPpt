import { describe, expect, it } from 'vitest'
import { strFromU8, unzipSync } from 'fflate'
import { elementSchema, type Presentation } from '@prompttoppt/validation'
import { buildPptx } from './pptx.ts'
import { makeDeck, signUp } from '../test-utils.ts'

/** area and scatter charts in the .pptx are PowerPoint's own (areaChart, scatterChart with the labels as x values); a scatter's trend line is PowerPoint's own linear trendline */
const chartsOf = async (els: object[]) => {
  const u = await signUp('as'); const { doc } = await makeDeck(u.id, 1)
  const elements = els.map((o, i) => elementSchema.parse({ type: 'chart', id: `c${i}`, x: 100, y: 100 + i * 300, width: 900, height: 280, labels: ['1', '2', '4'], series: [{ name: 'Sales', values: [10, 20, 30] }], ...o }))
  const deck: Presentation = { ...doc, slides: [{ ...doc.slides[0]!, elements }] }
  const files = unzipSync(new Uint8Array(await buildPptx(deck, async () => null)))
  return Object.keys(files).filter((f) => /^ppt\/charts\/chart\d+\.xml$/.test(f)).sort((a, b) => Number(/(\d+)/.exec(a)![1]) - Number(/(\d+)/.exec(b)![1])).map((f) => strFromU8(files[f]!))
}

describe('PowerPoint export of area and scatter charts', () => {
  it('an area chart is PowerPoint\'s area chart', async () => {
    const [x] = await chartsOf([{ chartType: 'area' }])
    expect(x).toContain('<c:areaChart>')
  })
  it('a scatter is an XY chart with the labels as numeric x values; its trend line is PowerPoint\'s own, on the right chart even after another chart', async () => {
    const [bar, sc] = await chartsOf([{ chartType: 'bar', trendline: true }, { chartType: 'scatter', trendline: true, labels: ['1.5', '3', '7'] }])
    expect(bar).toContain('<c:barChart>'); expect(bar).not.toContain('<c:trendline>')
    expect(sc).toContain('<c:scatterChart>')
    expect(sc).toMatch(/<c:xVal>[\s\S]*<c:v>1\.5<\/c:v>[\s\S]*<c:v>7<\/c:v>/)
    expect(sc).toMatch(/<c:trendline>[\s\S]*<c:trendlineType val="linear"\/>[\s\S]*<\/c:trendline><c:xVal>/)
  })
  it('a scatter without a trend line has none; a scatter whose labels are not numbers is drawn as a line chart (as on screen)', async () => {
    const [plain, text] = await chartsOf([{ chartType: 'scatter' }, { chartType: 'scatter', labels: ['A', 'B', 'C'] }])
    expect(plain).toContain('<c:scatterChart>'); expect(plain).not.toContain('<c:trendline>')
    expect(text).toContain('<c:lineChart>')
  })
  it('sideways bars are PowerPoint\'s own bar chart drawn sideways, first item at the top (categories reversed, value axis kept at the bottom), no trend line', async () => {
    const [side, up] = await chartsOf([{ chartType: 'bar', horizontal: true, trendline: true }, { chartType: 'bar' }])
    expect(side).toContain('<c:barDir val="bar"/>'); expect(side).toContain('<c:orientation val="maxMin"/>'); expect(side).toContain('<c:crosses val="max"/>')
    expect(side).not.toContain('<c:lineChart>')
    expect(up).toContain('<c:barDir val="col"/>')
  })
  it('a scatter with a negative figure is not cut off at zero', async () => {
    const [pos, neg] = await chartsOf([{ chartType: 'scatter' }, { chartType: 'scatter', series: [{ name: 'S', values: [5, -3, 8] }] }])
    expect(pos).toMatch(/<c:min val="0"\/>/)
    expect(neg).not.toMatch(/<c:min val="0"\/>/)
  })
})

describe('PowerPoint export of a highlighted bar', () => {
  it('a one-series bar chart with a highlight is PowerPoint\'s own per-bar colours (the highlighted bar in the second colour); without one, one colour for the series', async () => {
    const [lit, plain] = await chartsOf([{ chartType: 'bar', labels: ['North', 'South', 'East'], colors: ['#1D4ED8', '#7C3AED'], highlight: ['East'] }, { chartType: 'bar', labels: ['North', 'South', 'East'], colors: ['#1D4ED8', '#7C3AED'] }])
    const points = [...lit!.matchAll(/<c:dPt>[\s\S]*?<a:srgbClr val="([0-9A-F]{6})"\/>[\s\S]*?<\/c:dPt>/gi)].map((m) => m[1]!.toUpperCase())
    expect(points).toEqual(['1D4ED8', '1D4ED8', '7C3AED'])
    expect(plain).not.toContain('<c:dPt>')
  })
})

describe('PowerPoint export of 3D charts', () => {
  it('a 3D column chart is PowerPoint\'s own bar3D; a 3D pie is its own pie3DChart with a 3D view; flat charts stay flat; doughnuts and sideways bars ignore 3D', async () => {
    const [col, pie, flat, side, dough] = await chartsOf([
      { chartType: 'bar', threeD: true }, { chartType: 'pie', threeD: true, labels: ['A', 'B', 'C'] }, { chartType: 'bar' },
      { chartType: 'bar', threeD: true, horizontal: true }, { chartType: 'doughnut', threeD: true },
    ])
    expect(col).toContain('<c:bar3DChart>'); expect(col).toContain('<c:view3D>')
    expect(pie).toContain('<c:pie3DChart>'); expect(pie).toContain('<c:view3D>'); expect(pie).not.toContain('<c:pieChart>'); expect(pie).not.toContain('firstSliceAng')
    expect(flat).toContain('<c:barChart>'); expect(flat).not.toContain('3D')
    expect(side).toContain('<c:barChart>'); expect(side).not.toContain('bar3DChart')
    expect(dough).toContain('<c:doughnutChart>')
  })
  it('axis titles (pass F) are PowerPoint\'s own axis titles: the items\' title on the category axis, the figures\' on the value axis (so sideways bars and a scatter\'s x land where the screen draws them); none on a pie', async () => {
    const [bar, side, pie, none] = await chartsOf([
      { chartType: 'bar', axisTitles: { category: 'Region', value: 'Sales' } },
      { chartType: 'bar', horizontal: true, axisTitles: { category: 'Region' } },
      { chartType: 'pie', axisTitles: { category: 'Region', value: 'Sales' } },
      { chartType: 'line' },
    ])
    expect(bar).toMatch(/<c:catAx>[\s\S]*<c:title>[\s\S]*Region[\s\S]*<\/c:title>[\s\S]*<\/c:catAx>/)
    expect(bar).toMatch(/<c:valAx>[\s\S]*<c:title>[\s\S]*Sales[\s\S]*<\/c:title>[\s\S]*<\/c:valAx>/)
    expect(side).toMatch(/<c:catAx>[\s\S]*Region[\s\S]*<\/c:catAx>/); expect(side).not.toMatch(/<c:valAx>[\s\S]*<c:title>[\s\S]*<\/c:valAx>/)
    expect(pie).not.toContain('Region</a:t>')
    expect(none).not.toMatch(/<c:(cat|val)Ax>[\s\S]*<c:title>/)
  })
})
