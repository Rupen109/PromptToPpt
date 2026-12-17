// Plain Node test runner (Node strips the TypeScript types itself): `pnpm --filter @prompttoppt/web test`
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { firstFit, sentences, sentencesFit, titleFit } from './text-fit.ts'

test('a "." between digits never ends a sentence (G9: the news description became "1 billion dollars.")', () => {
  const summary = 'Goodfire raised 200 million dollars in new funding, reaching a valuation of 2.1 billion dollars. The round was led by a large fund. It will hire more researchers.'
  assert.deepEqual(sentences(summary).slice(0, 1), ['Goodfire raised 200 million dollars in new funding, reaching a valuation of 2.1 billion dollars.'])
  const d = sentencesFit(summary, 140)
  assert.ok(d.startsWith('Goodfire raised'), d)
  assert.ok(d.includes('2.1 billion dollars.'), d)
  assert.notEqual(d, '1 billion dollars.')
})

test('a "." inside a word or an address does not end a sentence either', () => {
  assert.deepEqual(sentences('Compare Presentations.ai and slidesdone.app today. Then decide!'), ['Compare Presentations.ai and slidesdone.app today.', 'Then decide!'])
  assert.deepEqual(sentences('Version 4.2.1 ships now. Really? Yes.'), ['Version 4.2.1 ships now.', 'Really?', 'Yes.'])
})

test('sentencesFit keeps whole sentences, and cuts with "…" only when the first one is too long', () => {
  assert.equal(sentencesFit('Short one. Second one here.', 200), 'Short one. Second one here.')
  assert.equal(sentencesFit('First sentence is here. Second sentence is a bit longer than that.', 30), 'First sentence is here.')
  const long = sentencesFit('A very long first sentence that goes on and on without a single full stop for quite some time', 40)
  assert.ok(long.endsWith('…') && long.length <= 40, long)
})

test('titleFit and firstFit never leave a joining word or a "…"', () => {
  const t = titleFit('Nothing introduces Ear (note) wireless earbuds featuring a new design', 47)
  assert.ok(!/…/.test(t) && !/\s(featuring|a)$/.test(t) && t.length <= 47, t)
  assert.equal(firstFit(['A title that is far too long for the limit given', 'Short title'], 20), 'Short title')
})
