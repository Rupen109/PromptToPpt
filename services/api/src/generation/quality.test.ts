import { describe, expect, it } from 'vitest'
import type { SlideContent } from '@prompttoppt/validation'
import { allowedNumbers, checkContents, numberTokens, readingProblem, stripInventedNumbers } from './quality.ts'

const tb = (title: string, bullets: string[], extra: Partial<SlideContent> = {}): SlideContent => ({ layout: 'title-body', title, bullets, speakerNotes: '', sources: [], ...extra }) as SlideContent
const input = (userTexts: string[], requiredSections: string[] = [], facts: string[] = []) => ({ userTexts, analysis: { requiredSections, facts } })

describe('quality gate', () => {
  it('flags figures the user never gave, but allows ones they did and small structural integers', () => {
    const issues = checkContents([tb('Results', ['We cut bugs by 40%', 'Step 3 of the process']), tb('Scale', ['Tested 12 modules'])], input(['I tested 12 modules during my internship']))
    expect(issues.filter((i) => i.kind === 'invented_number').map((i) => i.slide)).toEqual([1])
    expect(issues[0]!.problem).toContain('40%')
  })
  it('does not treat the deck-size instruction as data when it is not in the allowed text', () => {
    expect(numberTokens('Q3 grew 1,200 units')).toEqual(['3', '1200'])
    expect([...allowedNumbers(['revenue 1,200 units'])]).toEqual(['1200'])
  })
  it('detects sample/template leakage (names and copied sentences) unless the user wrote it', () => {
    const leak = checkContents([tb('Intro', ['Northwind builds logistics software'])], input(['my internship']))
    expect(leak.some((i) => i.kind === 'sample_leak')).toBe(true)
    expect(checkContents([tb('Intro', ['Northwind is my employer'])], input(['I work at Northwind'])).some((i) => i.kind === 'sample_leak')).toBe(false)
    const copied = checkContents([tb('Problem', ['Small carriers plan routes by hand and customers get vague delivery windows'])], input(['x']))
    expect(copied.some((i) => i.kind === 'sample_leak')).toBe(true)
  })
  it('flags empty slides and duplicate titles, and uncovered required topics', () => {
    const issues = checkContents([tb('Same', ['one point here']), tb('Same', ['another point here']), tb('', [''])], input(['x'], ['bug reporting lifecycle']))
    expect(issues.map((i) => i.kind).sort()).toEqual(['duplicate_title', 'empty', 'missing_topic'])
    const ok = checkContents([tb('Bug reporting', ['Writing clear bug reports across the lifecycle'])], input(['x'], ['bug reporting lifecycle']))
    expect(ok.some((i) => i.kind === 'missing_topic')).toBe(false)
  })
  it('an Introduction / Conclusion section is covered by the deck\'s own opening and closing; a style wish is not a topic', () => {
    const deck = [tb('Artificial Intelligence', ['What machines can learn to do']), tb('Where it is used', ['Hospitals, banks and schools use it daily'])]
    const gate = (sections: string[], facts: string[] = []) => checkContents(deck, { userTexts: ['x'], analysis: { requiredSections: sections, facts } }).filter((i) => i.kind === 'missing_topic')
    expect(gate(['Introduction', 'Conclusion', 'Summary'])).toEqual([])
    expect(gate(['Include relevant visuals', 'Use simple English'])).toEqual([])
    // a real, named section that is absent is still caught
    expect(gate(['History of computing']).length).toBe(1)
    expect(gate([], ['I built a weather station with a Raspberry Pi']).length).toBe(1)
  })
  it('reading level "simple" flags long sentences and piles of long words, and only then', () => {
    const hard = tb('Uses', ['Organisations increasingly operationalise interdisciplinary infrastructure, revolutionising institutional decision-making', 'Contemporary implementations necessitate comprehensive standardisation'])
    const easy = tb('Uses', ['Doctors use it to read scans', 'Banks use it to spot fraud'])
    const gate = (c: SlideContent, level?: 'simple' | 'advanced') => checkContents([c], { userTexts: ['x'], analysis: { requiredSections: [], facts: [], readingLevel: level } }).filter((i) => i.kind === 'too_complex')
    expect(gate(hard, 'simple').length).toBe(1)
    expect(gate(hard).length).toBe(0)
    expect(gate(hard, 'advanced').length).toBe(0)
    expect(gate(easy, 'simple').length).toBe(0)
    expect(readingProblem(['One short line here please', 'Another short line follows here ' + 'word '.repeat(30)])).toMatch(/words long/)
  })
  it('a clean, grounded deck passes', () => {
    expect(checkContents([tb('Test cases', ['Writing test cases from requirements', 'Covering normal and edge inputs'])], input(['I learned to write test cases'], ['test cases']))).toEqual([])
  })
  it('stripInventedNumbers drops offending bullets but never empties the slide', () => {
    const a = stripInventedNumbers(tb('t', ['Found 87 bugs', 'Wrote clear reports']), new Set())
    expect(a).toMatchObject({ bullets: ['Wrote clear reports'] })
    const b = stripInventedNumbers(tb('t', ['Found 87 bugs']), new Set())
    expect((b as { bullets: string[] }).bullets[0]).toBe('Found bugs')
  })
})

describe('a chart of made-up figures never passes (suite 164 F3, 2026-12-19)', () => {
  const chart = { layout: 'chart', title: '2025 Sales Performance', chartType: 'bar', labels: ['Jan', 'Feb', 'Mar'], series: [{ name: 'Sales (bags)', values: [120, 135, 150] }], unit: 'bags', takeaway: 'Consistent monthly sales growth through the year', speakerNotes: 'Sales rose from 120 bags. The roastery grew steadily.', sources: [] } as never
  it('the gate reads a chart\'s VALUES (numbers, not words) and flags the ones nobody gave', () => {
    const issues = checkContents([{ layout: 'title', title: 'Aroma Coffee', subtitle: 'x' } as never, chart], { userTexts: ['A presentation on Aroma Coffee Roasters with charts of its monthly coffee sales in 2025'], analysis: { facts: [], requiredSections: [] } as never })
    expect(issues.find((i) => i.kind === 'invented_number')?.slide).toBe(2)
  })
  it('a chart of figures the person gave passes', () => {
    const issues = checkContents([{ layout: 'title', title: 'Aroma Coffee', subtitle: 'x' } as never, chart], { userTexts: ['Sales in 2025: Jan 120, Feb 135, Mar 150 bags'], analysis: { facts: [], requiredSections: [] } as never })
    expect(issues.filter((i) => i.kind === 'invented_number')).toEqual([])
  })
  it('stripped: it becomes a plain slide in words, keeping its title, with no figure and no made-up sentence in the notes', () => {
    const out = stripInventedNumbers(chart, allowedNumbers(['monthly sales in 2025']), 'monthly sales in 2025') as any
    expect(out.layout).toBe('title-body')
    expect(out.title).toBe('2025 Sales Performance')
    expect(out.bullets).toContain('Consistent monthly sales growth through the year')
    expect(JSON.stringify(out.bullets)).not.toMatch(/120|135|150/)
    expect(out.speakerNotes).toBe('The roastery grew steadily.')
  })
})
