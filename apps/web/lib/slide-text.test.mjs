// Plain Node test runner: `pnpm --filter @prompttoppt/web test`
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { firstSlides, formatSeconds, notesText, splitSlides, withSpeakerNotes } from './slide-text.ts'
import { ideaPrompt, TOPIC_TYPE_LABEL } from './topic-ideas.ts'

test('pasted slides with "Slide N" markers keep their numbers; text before the first marker and "---" lines are dropped', () => {
  const s = splitSlides('My talk\nSlide 1: Welcome\nWhy we are here\n\nSlide 2 - Results\nSales up\n---\nSLIDE 5\nThank you')
  assert.deepEqual(s, [{ n: 1, text: 'Welcome\nWhy we are here' }, { n: 2, text: 'Results\nSales up' }, { n: 5, text: 'Thank you' }])
})

test('without markers, each paragraph (or block between "---" lines) is one slide, numbered from 1', () => {
  assert.deepEqual(splitSlides('Title slide\nSubtitle\n\n\nAgenda\n- one\n- two\n---\nClose'), [{ n: 1, text: 'Title slide\nSubtitle' }, { n: 2, text: 'Agenda\n- one\n- two' }, { n: 3, text: 'Close' }])
  assert.deepEqual(splitSlides('   \n\n '), [])
})

test('a repeated slide number is renumbered in order, and a slide is cut at the limit', () => {
  assert.deepEqual(splitSlides('Slide 1: a\nSlide 1: b').map((x) => x.n), [1, 2])
  assert.equal(splitSlides('x'.repeat(2000), 1500)[0].text.length, 1500)
})

test('timings read naturally', () => {
  assert.equal(formatSeconds(42), '42 s')
  assert.equal(formatSeconds(80), '1 min 20 s')
  assert.equal(formatSeconds(720), '12 min')
})

test('notes as text: number, time, the slide and what to say', () => {
  const t = notesText([{ n: 2, text: 'Results\nSales up' }], [{ slide: 2, text: 'Sales grew.', seconds: 30 }])
  assert.equal(t, 'Slide 2 (about 30 s)\nOn the slide: Results / Sales up\nSay: Sales grew.')
  assert.equal(notesText([], [{ slide: 1, text: 'Hi.', seconds: 5 }], false), 'Slide 1 (about 5 s)\nSay: Hi.')
})

test('notes go into the deck by slide number; a note past the end of the deck is reported, other slides keep their notes', () => {
  const deck = [{ id: 'a', speakerNotes: 'old' }, { id: 'b', speakerNotes: 'keep' }, { id: 'c', speakerNotes: '' }]
  const r = withSpeakerNotes(deck, [{ slide: 1, text: 'new 1' }, { slide: 3, text: 'new 3' }, { slide: 7, text: 'none' }])
  assert.deepEqual(r.slides.map((s) => s.speakerNotes), ['new 1', 'keep', 'new 3'])
  assert.equal(r.written, 2)
  assert.deepEqual(r.skipped, [7])
  assert.equal(deck[0].speakerNotes, 'old', 'the deck passed in is not changed')
})

test('a topic becomes the editor prompt with its angle and audience; every kind has a label', () => {
  const p = ideaPrompt({ title: 'Solar pumps for small farms', angle: 'How a pump pays for itself in three seasons.', type: 'case-study' }, { audience: 'college', level: 'B.Tech electrical', country: 'India' })
  assert.match(p, /^Create a presentation on "Solar pumps for small farms"/)
  assert.match(p, /How a pump pays for itself in three seasons\./)
  assert.match(p, /college students \(B\.Tech electrical\) in India/)
  assert.match(p, /case study/)
  for (const k of ['informative', 'persuasive', 'case-study', 'how-to', 'debate', 'research', 'comparison', 'story']) assert.ok(TOPIC_TYPE_LABEL[k], k)
})

test('a summary sends only the slides it reads: 60 slides or 30,000 characters, like the API', () => {
  const many = Array.from({ length: 80 }, (_, i) => ({ n: i + 1, text: 'short' }))
  assert.equal(firstSlides(many).length, 60)
  const big = Array.from({ length: 12 }, (_, i) => ({ n: i + 1, text: 'x'.repeat(4000) }))
  assert.equal(firstSlides(big).length, 7)
  assert.equal(firstSlides([{ n: 1, text: 'y'.repeat(31000) }])[0].text.length, 30000)
})
