import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { OUTLINE_KINDS, PDF_MODES, PDF_TEXT_CHARS } from './prompts.ts'
import { YT_BLOCK_SEC, YT_FREE_MINUTES, YT_PLAN_MINUTES } from './youtube.ts'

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
    // the slide has the page's size, and one text box per line
    expect(conv).toMatch(/defineLayout\(\{ name: 'PDF', width: W \/ 72, height: H \/ 72 \}\)/)
    expect(p).toContain('The slide has the same size and shape as the page')
    expect(conv).toMatch(/One text box per line/)
    expect(p).toContain('one per line')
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
})
