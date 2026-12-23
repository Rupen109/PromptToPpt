import test from 'node:test'
import assert from 'node:assert/strict'

// the data file is TypeScript: node strips its types (node >= 22.18)
const { TOPIC_LISTS, topicCount } = await import('./ppt-topic-lists.ts')

test('every list has a unique slug, a short title, a description of 110-160 characters and its own FAQ', () => {
  const slugs = new Set()
  for (const l of TOPIC_LISTS) {
    assert.ok(!slugs.has(l.slug), `duplicate slug ${l.slug}`); slugs.add(l.slug)
    assert.ok(l.seoTitle.length <= 47, `${l.slug}: title ${l.seoTitle.length} chars`)
    assert.ok(l.description.length >= 110 && l.description.length <= 160, `${l.slug}: description ${l.description.length} chars`)
    assert.ok(l.faqs.length >= 4, `${l.slug}: needs FAQs`)
  }
})

test('every topic has a title, an angle and a known type, with no figures that would need a source, and no topic repeats', () => {
  const types = new Set(['informative', 'persuasive', 'case-study', 'how-to', 'debate', 'research', 'comparison', 'story'])
  const seen = new Set()
  for (const l of TOPIC_LISTS) for (const g of l.groups) for (const i of g.ideas) {
    assert.ok(i.title.length >= 10 && i.title.length <= 110, `${l.slug}: title length "${i.title}"`)
    assert.ok(i.angle.length >= 30 && i.angle.length <= 200, `${l.slug}: angle length "${i.title}"`)
    assert.ok(types.has(i.type), `${l.slug}: type of "${i.title}"`)
    assert.ok(!/\d/.test(i.angle), `${l.slug}: "${i.title}" angle has a figure`)
    assert.ok(!seen.has(i.title.toLowerCase()), `duplicate topic "${i.title}"`); seen.add(i.title.toLowerCase())
  }
})

test('the list sizes match what the page titles promise', () => {
  const by = Object.fromEntries(TOPIC_LISTS.map((l) => [l.slug, topicCount(l)]))
  assert.equal(by['easy-presentation-topics'], 60)
  assert.equal(by['funny-presentation-topics'], 30)
  assert.equal(by['seminar-topics-for-students'], 50)
  assert.equal(by['science-presentation-topics'], 40)
  assert.equal(by['it-and-technology-presentation-topics'], 40)
  assert.equal(by['presentation-topics-in-hindi'], 30)
})
