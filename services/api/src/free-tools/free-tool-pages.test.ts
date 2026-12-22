import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { OUTLINE_KINDS, PDF_MODES, PDF_TEXT_CHARS } from './prompts.ts'
import { YT_BLOCK_SEC, YT_FREE_MINUTES, YT_PLAN_MINUTES } from './youtube.ts'
import { cleanChatText, outlineFromMarkdown, OUTLINE_MAX_SLIDES, OUTLINE_MAX_POINTS } from './outline-from.ts'
import { FREE_OFFICE_MAX_BYTES, TEXT_OUTLINE_MAX_CHARS } from '../routes/free-make.ts'
import { env } from '../env.ts'
import { NOTES_BLOCK, NOTES_MAX_SLIDES, NOTES_SLIDE_CHARS, NOTES_TONES, NOTES_WORDS, WORDS_PER_MINUTE } from './speaker-notes.ts'
import { SOURCE_MAX_BYTES } from '@prompttoppt/validation/source-limits'
import { SUMMARY_MAX_SLIDES, SUMMARY_TEXT_CHARS } from './ppt-summary.ts'
import { TOPIC_AUDIENCES, TOPIC_AVOID_MAX, TOPIC_COUNT, TOPIC_TYPES } from './topic-ideas.ts'

/**
 * The free tool pages (apps/web/app/free-tools/...) state what the tools do: how many slides, how much of a PDF is read, which kinds and results exist. Those statements are kept equal
 * to the code here (SEO audit #18, 2026-12-10): change the tool and this fails until the page says the new thing.
 */
const page = (name: string) => readFileSync(new URL(`../../../../apps/web/app/free-tools/${name}/page.tsx`, import.meta.url), 'utf8')
const route = readFileSync(new URL('../routes/free-tools.ts', import.meta.url), 'utf8')

describe('what the free tool pages say matches the tools', () => {
  it('the outline generator: the slide range, the kinds and the topic length', () => {
    const p = page('presentation-outline-generator')
    const m = /slides: z\.number\(\)\.int\(\)\.min\((\d+)\)\.max\((\d+)\)\.default\((\d+)\)/.exec(route)!
    expect(m, 'the outline route no longer takes a slide count in this form').toBeTruthy()
    const [, min, max, def] = m
    expect(p).toContain(`outline of ${min} to ${max} slides (${def} by default)`)
    expect(p).toContain(`Yes, from ${min} to ${max}. The default is ${def}.`)
    const topicMax = /topic: z\.string\(\)\.trim\(\)\.min\(\d+[^)]*\)\.max\((\d+)\)/.exec(route)![1]
    expect(p).toContain(`up to ${topicMax} characters`)
    // every kind has a row in the table, and the table has no row for a kind that does not exist
    for (const k of OUTLINE_KINDS) expect(p, k).toContain(`['${k[0]!.toUpperCase()}${k.slice(1)}',`)
    expect((p.match(/\['(General|Business|Sales|Marketing|Pitch|Education|Research|Proposal)',/g) ?? []).length).toBe(OUTLINE_KINDS.length)
  })

  it('the YouTube to PPT page: the free length, the plans\' lengths and the credit block are what the tool does; the old address moves for good', () => {
    const p = page('youtube-to-ppt')
    expect(p).toContain(`videos up to ${YT_FREE_MINUTES} minutes`)
    expect(p).toContain(`(${YT_PLAN_MINUTES.starter} minutes on the free plan, up to ${YT_PLAN_MINUTES.premium / 60} hours on Premium)`)
    expect(p).toContain(`each started ${YT_BLOCK_SEC / 60} minutes uses credits`)
    expect(p).toContain("canonical: '/free-tools/youtube-to-ppt'")
    expect(page('youtube-transcript-to-slides')).toContain("permanentRedirect('/free-tools/youtube-to-ppt')")
  })

  it('the PDF to presentation page: how much text is read, the five results, the size limit and the hour', () => {
    const p = page('pdf-to-presentation')
    expect(p).toContain(`first ${PDF_TEXT_CHARS.toLocaleString('en-US')} characters`)
    expect(p).toContain(`first ${PDF_TEXT_CHARS.toLocaleString('en-US')} characters of the text are read`)
    expect(PDF_MODES).toHaveLength(5)
    for (const row of ['Professional presentation', 'Summary in slides', 'Executive briefing', 'Academic talk', 'Business deck']) expect(p, row).toContain(`['${row}',`)
    expect(route).toContain('const FREE_PDF_MAX_BYTES = 5 * 1024 * 1024')
    expect(p).toContain('up to 5 MB')
    expect(route).toMatch(/Keep the parsed document for an hour/)
    expect(p).toContain('kept for an hour')
  })

  it('the PDF to PPT page: what stays and what changes is what the converter does, every other converter has its own page as source, the pictures exist', () => {
    const p = page('pdf-to-ppt')
    const conv = readFileSync(new URL('../../../../apps/web/lib/pdf-to-pptx.ts', import.meta.url), 'utf8')
    // fonts: the four faces named on the page are exactly the faces the converter writes
    const faces = new Set([...(/const FACE[^=]*= \{([^}]*)\}/.exec(conv)![1]!.matchAll(/'([^']+)'/g))].map((m) => m[1]))
    expect([...faces].sort()).toEqual(['Arial', 'Courier New', 'Georgia', 'Times New Roman'])
    expect(p).toContain('Arial, Times New Roman, Georgia or Courier New')
    // the slide has the page's size, and one text box per paragraph (a heading keeps its lines)
    expect(conv).toMatch(/defineLayout\(\{ name: 'PDF', width: W \/ 72, height: H \/ 72 \}\)/)
    expect(p).toContain('The slide has the same size and shape as the page')
    expect(conv).toMatch(/paragraphs, one text box each/)
    expect(p).toContain('one per paragraph (a heading keeps its lines)')
    // links are not written, so the page says they are not kept
    expect(conv).not.toMatch(/hyperlink/i)
    expect(p).toContain("['Links', 'Not kept")
    // the comparison: every other converter links its own page, and the date is there
    const data = readFileSync(new URL('../../../../apps/web/lib/pdf-converters.ts', import.meta.url), 'utf8')
    const others = [...data.matchAll(/\{ name: '([^']+)', signUp[^}]*\}/g)]
    expect(others.length).toBeGreaterThanOrEqual(5)
    for (const o of others) expect(o[0], o[1]).toMatch(/source: 'https:\/\//)
    expect(data).toMatch(/CONVERTERS_CHECKED_ON = '\d{1,2} \w+ 20\d\d'/)
    // the before/after pictures exist with the size the page declares (no layout shift)
    for (const [f, w, h] of [['before', 960, 540], ['after', 960, 542]] as const) {
      const b = readFileSync(new URL(`../../../../apps/web/public/free-tools/pdf-to-ppt/${f}.webp`, import.meta.url))
      expect(b.subarray(12, 16).toString(), f).toBe('VP8 ')
      expect([b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff], f).toEqual([w, h])
      expect(p).toContain(`/free-tools/pdf-to-ppt/${f}.webp`)
    }
  })

  it('the old tool addresses move for good to the names people search for', () => {
    expect(page('script-to-slides')).toContain("permanentRedirect('/free-tools/text-to-ppt')")
    expect(page('video-to-slides')).toContain("permanentRedirect('/free-tools/video-to-ppt')")
    expect(page('text-to-ppt')).toContain("canonical: '/free-tools/text-to-ppt'")
    expect(page('video-to-ppt')).toContain("canonical: '/free-tools/video-to-ppt'")
  })

  it('the "make a deck from X" pages state the limits the routes keep', () => {
    expect(FREE_OFFICE_MAX_BYTES).toBe(10 * 1024 * 1024)
    for (const p of ['word-to-ppt', 'excel-to-ppt']) expect(page(p), p).toContain('up to 10 MB')
    expect(page('chatgpt-to-ppt')).toContain(`Up to ${TEXT_OUTLINE_MAX_CHARS.toLocaleString('en-US')} characters`)
    expect(page('chatgpt-to-ppt')).toContain(`up to ${OUTLINE_MAX_SLIDES} slides of up to ${OUTLINE_MAX_POINTS} points`)
    expect(page('word-to-ppt')).toContain(`at most ${OUTLINE_MAX_SLIDES} slides`)
    expect(page('notes-to-ppt')).toContain(`${env.FREE_PICTURE_IP_DAY} photos a day`)
  })

  it('the ChatGPT to PPT worked example is what the tool really returns for the sample the page loads', () => {
    const src = page('chatgpt-to-ppt')
    const example = /const EXAMPLE = `([\s\S]*?)`/.exec(src)![1]!
    const o = outlineFromMarkdown(cleanChatText(example), 'x')
    expect(o.title).toBe('Less Waste, Better Lunches')
    expect(o.slides).toHaveLength(5)
    expect(o.slides[0]).toEqual({ title: 'The problem', points: ['Our canteen throws away about 45 kg of food every school day', 'Most of it is rice and dal left on plates'] })
    expect(o.slides[3]!.points).toEqual(['Two portion sizes from June', 'Lunch break extended to 35 minutes', 'A student waste team in every class'])
    for (const quoted of ['Our canteen throws away about 45 kg of food every school day', 'Two portion sizes from June']) expect(src).toContain(quoted)
  })

  it('the Notes to PPT worked example is what the tool really returns for the sample the page loads (by code, no AI)', () => {
    const src = page('notes-to-ppt')
    const example = /const EXAMPLE = `([\s\S]*?)`/.exec(src)![1]!
    const o = outlineFromMarkdown(example, 'Notes')
    expect(o.structured).toBe(true)
    expect(o.title).toBe('Biology lecture 4: cells')
    expect(o.slides.map((s) => s.title)).toEqual(['Cells', 'Organelles', 'Cell membrane', 'Exam'])
    expect(o.slides[0]!.points).toEqual(['smallest unit of life', '2 kinds: prokaryote (no nucleus) and eukaryote', 'most cells 10-100 micrometres'])
    expect(o.slides[3]!.points).toEqual(['12 March, chapters 3-5', 'bring a labelled cell diagram'])
  })

  it('the speaker notes page: slides per run, characters per slide, the three lengths, the tones, the speaking speed, the file sizes and the credit block', () => {
    const p = page('speaker-notes-generator')
    const tool = readFileSync(new URL('../../../../apps/web/components/free-tools/SpeakerNotesTool.tsx', import.meta.url), 'utf8')
    expect(p).toContain(`Up to ${NOTES_MAX_SLIDES} slides a run and ${NOTES_SLIDE_CHARS.toLocaleString('en-US')} characters of text per slide`)
    expect(tool).toContain(`const MAX_SLIDES = ${NOTES_MAX_SLIDES}`)
    for (const [k, [a, b]] of Object.entries(NOTES_WORDS)) {
      expect(p, k).toContain(`${k[0]!.toUpperCase()}${k.slice(1)} (${a}–${b}`)
      expect(tool, k).toContain(`['${k}', '${k[0]!.toUpperCase()}${k.slice(1)}', '${a}–${b} words']`)
    }
    for (const t of NOTES_TONES) expect(tool, t).toContain(`['${t}', '${t[0]!.toUpperCase()}${t.slice(1)}']`)
    expect(p).toContain(`an average ${WORDS_PER_MINUTE} words a minute`)
    expect(p).toContain(`PowerPoint (.pptx) up to ${SOURCE_MAX_BYTES.pptx / 1024 / 1024} MB and PDFs up to ${SOURCE_MAX_BYTES.pdf / 1024 / 1024} MB`)
    expect(NOTES_BLOCK).toBe(10)
    expect(p).toContain('a few credits for every started 10 slides')
    expect(p).toContain("canonical: '/free-tools/speaker-notes-generator'")
  })

  it('the topic generator page: 20 ideas a list, up to 60 on screen, the eight kinds, the audiences, and the web\'s idea kinds are the API\'s', () => {
    const p = page('presentation-topic-generator')
    const tool = readFileSync(new URL('../../../../apps/web/components/free-tools/TopicTool.tsx', import.meta.url), 'utf8')
    const lib = readFileSync(new URL('../../../../apps/web/lib/topic-ideas.ts', import.meta.url), 'utf8')
    const client = readFileSync(new URL('../../../../packages/api-client/src/index.ts', import.meta.url), 'utf8')
    expect(p).toContain(`${TOPIC_COUNT} ideas a list, and up to ${TOPIC_AVOID_MAX} on screen`)
    expect(tool).toContain(`const AVOID_MAX = ${TOPIC_AVOID_MAX}`)
    expect(p).toContain('informative, persuasive, case study, how-to, debate, research, comparison or story')
    expect(TOPIC_TYPES).toHaveLength(8)
    for (const t of TOPIC_TYPES) { expect(lib, t).toMatch(new RegExp(`'?${t}'?: '`)); expect(client, t).toContain(`'${t}'`) }
    for (const a of TOPIC_AUDIENCES) expect(tool, a).toContain(`['${a}', '`)
    expect(p).toContain("canonical: '/free-tools/presentation-topic-generator'")
  })

  it('the PPT summarizer page: how much is read, the file sizes, the shorter deck sizes; the browser sends the same part the API reads', () => {
    const p = page('ppt-summarizer')
    const tool = readFileSync(new URL('../../../../apps/web/components/free-tools/SummaryTool.tsx', import.meta.url), 'utf8')
    const lib = readFileSync(new URL('../../../../apps/web/lib/slide-text.ts', import.meta.url), 'utf8')
    expect(p).toContain(`The first ${SUMMARY_MAX_SLIDES} slides with text, and the first ${SUMMARY_TEXT_CHARS.toLocaleString('en-US')} characters of their text, are read`)
    expect(tool).toContain(`The first ${SUMMARY_MAX_SLIDES} slides (${SUMMARY_TEXT_CHARS.toLocaleString('en-US')} characters of text) are read`)
    expect(lib).toContain(`export function firstSlides(slides: SlideText[], maxChars = ${SUMMARY_TEXT_CHARS.toLocaleString('en-US').replace(/,/g, '_')}, maxSlides = ${SUMMARY_MAX_SLIDES})`)
    expect(p).toContain(`PowerPoint (.pptx) up to ${SOURCE_MAX_BYTES.pptx / 1024 / 1024} MB and PDFs up to ${SOURCE_MAX_BYTES.pdf / 1024 / 1024} MB`)
    const sizes = JSON.parse(/const SIZES = (\[[\d, ]+\])/.exec(tool)![1]!) as number[]
    expect(p).toContain(`a designed, editable deck of ${Math.min(...sizes)} to ${Math.max(...sizes)} slides`)
    expect(p).toContain(`pick ${Math.min(...sizes)} to ${Math.max(...sizes)} slides`)
    expect(p).toContain("canonical: '/free-tools/ppt-summarizer'")
  })
})
