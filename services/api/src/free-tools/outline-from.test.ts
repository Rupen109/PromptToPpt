import { describe, expect, it } from 'vitest'
import { OUTLINE_MAX_SLIDES, cleanChatText, outlineFromMarkdown, outlineFromPageSections, outlineFromParts, shorten } from './outline-from.ts'

const CHATGPT = `Sure! Here's a presentation outline on solar energy for schools:

---

# Solar Energy for Schools

### **Slide 1: Introduction**
- Schools spend **₹4 lakh** a year on electricity 💡
- Rooftop solar can cut that bill by [up to 60%](https://example.com/report)
- *Visual:* a photo of panels on a school roof

### Slide 2: How rooftop solar works
- Panels turn sunlight into DC power
- An inverter changes it to AC for the building
- Speaker notes: explain net metering slowly

### Slide 3: Costs and savings
| Item | Cost |
|---|---|
| 10 kW system | ₹5.5 lakh |
| Yearly saving | ₹2.4 lakh |

### Slide 4: Next steps
1. Survey the roof
2. Ask for three quotes
3. Apply for the subsidy【4:0†source】

Let me know if you'd like speaker notes for each slide!`

describe('cleanChatText', () => {
  it('drops the chat opener and closer, designer directions, speaker notes and rules; keeps the content', () => {
    const t = cleanChatText(CHATGPT)
    expect(t).not.toMatch(/Sure! Here's/)
    expect(t).not.toMatch(/Let me know/)
    expect(t).not.toMatch(/Visual:/)
    expect(t).not.toMatch(/Speaker notes/)
    expect(t).not.toMatch(/^---$/m)
    expect(t).toMatch(/Survey the roof/)
  })
  it('keeps only the answers of a copied whole chat', () => {
    const t = cleanChatText('You said:\nMake slides about tea\nChatGPT said:\n# Tea\n## Origins\n- China, 2737 BC')
    expect(t).not.toMatch(/Make slides about tea/)
    expect(t).toMatch(/Origins/)
  })
  it('a first line that is a heading is never taken for chatter', () => {
    expect(cleanChatText('# Here is why we win\n- Faster\n- Cheaper')).toMatch(/Here is why we win/)
  })
})

describe('outlineFromMarkdown', () => {
  it('a ChatGPT slide outline: the lone H1 is the deck title, each "Slide N" is a slide without its number, Markdown is gone, figures stay exact', () => {
    const o = outlineFromMarkdown(cleanChatText(CHATGPT), 'Pasted answer')
    expect(o.title).toBe('Solar Energy for Schools')
    expect(o.structured).toBe(true)
    expect(o.slides.map((s) => s.title)).toEqual(['Introduction', 'How rooftop solar works', 'Costs and savings', 'Next steps'])
    expect(o.slides[0]!.points).toEqual(['Schools spend ₹4 lakh a year on electricity', 'Rooftop solar can cut that bill by up to 60%'])
    expect(o.slides[2]!.points).toContain('10 kW system — ₹5.5 lakh')
    expect(o.slides[3]!.points).toEqual(['Survey the roof', 'Ask for three quotes', 'Apply for the subsidy'])
    expect(JSON.stringify(o)).not.toMatch(/\*\*|💡|https?:|【/)
  })

  it('numbered sections with a bold lead ("1. **Market**: text") become slides', () => {
    const o = outlineFromMarkdown('1. **Market size**: India has 1.5 million schools. Most pay commercial rates.\n2. **Our product**: A rooftop kit.\n   - Installs in 2 days\n3. **Pricing**: ₹5.5 lakh per school.', 'Pitch')
    expect(o.slides.map((s) => s.title)).toEqual(['Market size', 'Our product', 'Pricing'])
    expect(o.slides[0]!.points).toEqual(['India has 1.5 million schools.'])
    expect(o.slides[1]!.points).toEqual(['Installs in 2 days'])
  })

  it('cuts at the shallowest heading level that gives 3 slides; deeper headings become points', () => {
    const md = '# Report\n## Sales\nSales rose 12% in 2025.\n### North\nUp 20%.\n### South\nFlat.\n## Costs\nCosts fell.\n## Plan\nHire two people.'
    const o = outlineFromMarkdown(md, 'x')
    expect(o.title).toBe('Report')
    expect(o.slides.map((s) => s.title)).toEqual(['Sales', 'Costs', 'Plan'])
    expect(o.slides[0]!.points).toEqual(['North: Up 20%.', 'South: Flat.'])
  })

  it('text with no headings is split by paragraph and marked unstructured', () => {
    const o = outlineFromMarkdown('Our club grew fast this year. We now have 140 members. Most joined in March.\n\nWe need a bigger hall. The current one holds 60 people. Two halls nearby are free on Sundays.', 'Club update')
    expect(o.structured).toBe(false)
    expect(o.title).toBe('Club update')
    expect(o.slides).toHaveLength(2)
    expect(o.slides[0]).toEqual({ title: 'Our club grew fast this year', points: ['We now have 140 members.', 'Most joined in March.'] })
  })

  it('never more slides than the result card edits, and says how many more there were', () => {
    const md = Array.from({ length: 20 }, (_, i) => `## Part ${i + 1} title\nText for part ${i + 1}.`).join('\n\n')
    const o = outlineFromMarkdown(md, 'Long')
    expect(o.slides).toHaveLength(OUTLINE_MAX_SLIDES)
    expect(o.more).toBe(20 - OUTLINE_MAX_SLIDES)
  })

  it('at most 5 points, each shortened at a sentence or word end', () => {
    const o = outlineFromMarkdown(`## A\n${Array.from({ length: 8 }, (_, i) => `- point ${i} ${'word '.repeat(60)}`).join('\n')}\n## B\n- x y\n## C\n- z w`, 't')
    expect(o.slides[0]!.points).toHaveLength(5)
    expect(o.slides[0]!.points.every((p) => p.length <= 180 && p.endsWith('…'))).toBe(true)
  })
})

describe('outlineFromParts (a read Word document)', () => {
  it('each section is a slide, its heading is not repeated as a point, sub-headings and lists are kept, notes are left out', () => {
    const parts = [
      { locator: 'Background', text: 'Background\n\nThe clinic opened in 2019. It serves 3 villages.' },
      { locator: 'Findings', text: 'Findings\n\n### Waiting times\nWaiting fell from 40 to 25 minutes.\n\n- Staff rose to 9\n- Hours extended to 8 pm' },
      { locator: 'Next steps', text: 'Next steps\n\n1. Add a pharmacy\n2. Hire a nurse' },
      { locator: 'Notes', text: '1. A footnote' },
    ]
    const o = outlineFromParts(parts, 'Clinic report')
    expect(o.title).toBe('Clinic report')
    expect(o.slides.map((s) => s.title)).toEqual(['Background', 'Findings', 'Next steps'])
    expect(o.slides[0]!.points).toEqual(['The clinic opened in 2019.', 'It serves 3 villages.'].slice(0, 1))
    expect(o.slides[1]!.points).toEqual(['Waiting times: Waiting fell from 40 to 25 minutes.', 'Staff rose to 9', 'Hours extended to 8 pm'])
    expect(o.slides[2]!.points).toEqual(['Add a pharmacy', 'Hire a nurse'])
  })
})

describe('outlineFromPageSections (a web page or Wikipedia article)', () => {
  it('the intro opens, each section is a slide with its first sentences', () => {
    const o = outlineFromPageSections([
      { heading: 'History', level: 2, text: 'Tea was first drunk in China. It spread to Japan in the 9th century.' },
      { heading: 'Production', level: 2, text: 'India and China grow most of the world\'s tea.' },
      { heading: 'Health', level: 2, text: 'Tea contains caffeine.' },
    ], 'Tea', 'Tea is an aromatic drink made from the leaves of Camellia sinensis.')
    expect(o.slides.map((s) => s.title)).toEqual(['About Tea', 'History', 'Production', 'Health'])
    expect(o.slides[1]!.points).toEqual(['Tea was first drunk in China.'])
  })
})

describe('shorten', () => {
  it('keeps short text, cuts long text at a sentence end, else a word', () => {
    expect(shorten('Short one.', 50)).toBe('Short one.')
    expect(shorten('First sentence is here. Second sentence goes on and on and on.', 40)).toBe('First sentence is here.')
    expect(shorten('one two three four five six seven eight', 20)).toBe('one two three four…')
  })
})
