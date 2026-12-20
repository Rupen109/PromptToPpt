// The free tool run counter (2026-12-21). Plain Node test runner.
// Besides the helper itself, this keeps the counter complete: a free tool page that is added (or renamed) without being on the list, or a tool component that never
// counts its result, fails here instead of silently going uncounted.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { register } from 'node:module'
import { FREE_TOOL_IDS } from '../../../packages/validation/src/free-tool-runs.ts'

register('data:text/javascript,' + encodeURIComponent(`
export async function resolve(specifier, context, next) {
  if (specifier.startsWith('./') && !/\\.[a-z]+$/.test(specifier)) specifier += '.ts'
  return next(specifier, context)
}`))
const { toolIdOf } = await import('./track-tool.ts')

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('a tool is named by the last part of its address', () => {
  assert.equal(toolIdOf('/free-tools/pdf-to-ppt'), 'pdf-to-ppt')
  assert.equal(toolIdOf('/free-tools/merge-pdf/'), 'merge-pdf')
  assert.equal(toolIdOf('/free-tools/merge-pdf?x=1'), 'merge-pdf')
  assert.equal(toolIdOf('/free-tools'), undefined)
  assert.equal(toolIdOf('/free-tools/not-a-tool'), undefined)
  assert.equal(toolIdOf('/templates/pitch-seedling'), undefined)
})

test('every counted tool has a page whose ToolShell carries its address', () => {
  for (const id of FREE_TOOL_IDS) {
    assert.ok(existsSync(new URL(`../app/free-tools/${id}/page.tsx`, import.meta.url)), `no page for ${id}`)
    assert.ok(read(`app/free-tools/${id}/page.tsx`).includes(`path="/free-tools/${id}"`), `${id}: its ToolShell path is not /free-tools/${id}`)
  }
})

test('every free tool page (not a redirect) is on the list', () => {
  const dirs = readdirSync(new URL('../app/free-tools', import.meta.url), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)
  for (const d of dirs) {
    const page = read(`app/free-tools/${d}/page.tsx`)
    if (/permanentRedirect|redirect\(/.test(page) && !page.includes('<ToolShell')) continue // an old address that moved
    if (page.includes('<ToolShell') && /path="\/free-tools\/[a-z-]+"/.test(page)) assert.ok(FREE_TOOL_IDS.includes(d), `/free-tools/${d} is a tool page but is not in FREE_TOOL_IDS (packages/validation/src/free-tool-runs.ts)`)
  }
})

test('every tool component on those pages counts its result (and a use)', () => {
  const seen = new Set()
  for (const id of FREE_TOOL_IDS) {
    const page = read(`app/free-tools/${id}/page.tsx`)
    const comps = [...page.matchAll(/from '@\/components\/free-tools\/([A-Za-z/-]+)'/g)].map((m) => m[1]).filter((c) => !['ToolShell', 'TopicIdeaList'].includes(c))
    assert.ok(comps.length > 0, `${id}: no tool component found on its page`)
    for (const c of comps) {
      const src = read(`components/free-tools/${c}.tsx`)
      assert.ok(src.includes('useToolRuns()'), `${c} (used by ${id}) never asks for the counter`)
      assert.match(src, /\b(count|track)\('run'\)/, `${c} (used by ${id}) never counts a run`)
      seen.add(c)
    }
  }
  assert.ok(seen.size >= 18, `only ${seen.size} tool components were checked`)
})

test('the tools that give a result to take count a use too', () => {
  for (const c of ['PdfToPptTool', 'PdfToJpgTool', 'SitemapTool', 'OutlineResult', 'TranscriptResult', 'pdf-kit', 'pdf-editor/PdfEditorTool', 'SpeakerNotesTool', 'SummaryTool', 'ExcelTool', 'TopicTool', 'TopicIdeaList']) {
    assert.match(read(`components/free-tools/${c}.tsx`), /\b(count|track)\('use'\)/, `${c} never counts a use`)
  }
})
