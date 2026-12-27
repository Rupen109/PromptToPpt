import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'

// The website is also shown in Arabic, right to left. Spacing and alignment written as left/right would stay on the wrong side there, so the pages use start/end:
// ms- me- ps- pe- text-start text-end border-s border-e rounded-s rounded-e. (The PDF editor and drawn slides are a canvas: left is left in every language.)
const root = new URL('../', import.meta.url)
const CANVAS = /pdf-editor|\/dev\/|template-thumb\/|TemplatePreview|ThumbSlide|\.test\./
const SIDED = /(?<![\w-])(?:-?m[lr]-[\d[a]|p[lr]-[\d[s]|text-(?:left|right)(?![\w-])|border-[lr](?=[\s"'`-])|rounded-[lr](?=[\s"'`-]))/

test('spacing and alignment classes say start/end, not left/right', () => {
  const found = []
  for (const dir of ['app', 'components']) for (const f of readdirSync(new URL(dir, root), { recursive: true })) {
    const path = `${dir}/${f}`
    if (!path.endsWith('.tsx') || CANVAS.test(path)) continue
    readFileSync(new URL(path, root), 'utf8').split('\n').forEach((line, i) => { if (/className|cn\(|['"`]/.test(line) && SIDED.test(line)) found.push(`${path}:${i + 1} ${SIDED.exec(line)[0]}`) })
  }
  assert.deepEqual(found, [])
})
