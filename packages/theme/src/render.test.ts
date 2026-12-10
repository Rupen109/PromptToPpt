// @ts-nocheck — reads files with Node APIs this browser package does not type (like _assign-layouts.test.ts); vitest still runs it
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { resolveColor as fromMain } from './index'
import { resolveColor } from './render'

/**
 * '@prompttoppt/theme/render' is what the slide renderer downloads in every browser (website, editor, share viewer). It must stay small: the main entry also
 * carries 217 template designs, their sample decks and the layout engine (about 2 MB of script on a template page before this entry existed).
 */
const SRC = dirname(fileURLToPath(import.meta.url))
const UI_SRC = join(SRC, '../../ui/src')

/** every file of this package that `file` reaches through relative imports */
function reach(file: string, seen = new Set<string>()): Set<string> {
  if (seen.has(file)) return seen
  seen.add(file)
  const text = readFileSync(file, 'utf8')
  for (const m of text.matchAll(/^\s*(?:import|export)\s[^'"]*?from\s+'(\.[^']+)'/gm)) {
    if (/^\s*import\s+type\s/.test(m[0])) continue
    const base = join(dirname(file), m[1]!)
    const next = [`${base}.ts`, `${base}.tsx`, join(base, 'index.ts')].find(existsSync)
    if (next) reach(next, seen)
  }
  return seen
}

describe('the renderer entry', () => {
  it('reaches only the few small files drawing needs (no templates, samples, layout engine, Morph or assistant code)', () => {
    const files = [...reach(join(SRC, 'render.ts'))].map((f) => relative(SRC, f)).sort()
    expect(files.filter((f) => /^(templates|layout|morph-templates|assist)\/|^(samples|deck|font-widths|text-metrics|validate)\.ts$/.test(f))).toEqual([])
    const bytes = files.reduce((n, f) => n + readFileSync(join(SRC, f)).length, 0)
    expect(bytes).toBeLessThan(25_000)
  })

  it('is the same colour rule as the main entry', () => {
    expect(fromMain).toBe(resolveColor)
  })

  it('is the only way the slide renderer package reaches the theme package', () => {
    const offenders = readdirSync(UI_SRC, { recursive: true, encoding: 'utf8' })
      .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$|_preview/.test(f))
      .filter((f) => /from '@prompttoppt\/theme'/.test(readFileSync(join(UI_SRC, f), 'utf8')))
    expect(offenders).toEqual([])
  })
})
