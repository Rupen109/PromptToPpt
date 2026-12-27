import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { SITE_LANGUAGE_CODES } from '../../../packages/validation/src/languages.ts'

// The translations the website ships (public/i18n, made by `pnpm i18n:sync`): every language offered has its file, so picking one never waits for a model.
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const sentences = JSON.parse(read('i18n/sentences.json'))
const versions = JSON.parse(read('lib/site-catalogue.generated.json'))
const offered = SITE_LANGUAGE_CODES.filter((c) => c !== 'en')

test('every offered language has a file, and its version is the file\'s own (an old copy is never served from a cache)', () => {
  assert.ok(offered.length >= 5)
  assert.deepEqual(readdirSync(new URL('../public/i18n/', import.meta.url)).sort(), offered.map((l) => `${l}.json`).sort(), 'only released languages are shipped')
  assert.deepEqual(Object.keys(versions).sort(), [...offered].sort())
  for (const l of offered) assert.equal(versions[l], createHash('sha256').update(read(`public/i18n/${l}.json`)).digest('hex').slice(0, 10), l)
})

test('each file has nearly every sentence of the main pages, and nothing else', () => {
  const known = new Set(sentences)
  for (const l of offered) {
    const words = JSON.parse(read(`public/i18n/${l}.json`))
    const have = Object.keys(words).filter((s) => known.has(s))
    assert.ok(have.length >= sentences.length * 0.97, `${l}: ${have.length} of ${sentences.length} (run pnpm i18n:sync)`)
    assert.equal(have.length, Object.keys(words).length, l)
    for (const [s, t] of Object.entries(words)) { assert.ok(t.trim(), `${l}: ${s}`); assert.equal(t.includes('SlidesDone'), s.includes('SlidesDone'), `${l}: ${s}`) }
  }
})
