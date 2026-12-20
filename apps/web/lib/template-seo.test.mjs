// Template titles for search (2026-12-21: "PPT" in the title, seven templates re-pointed). Plain Node test runner.
// template-seo.ts imports './text-fit' without an extension (as Next does), so a tiny resolve hook adds ".ts" for this test only.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'

register('data:text/javascript,' + encodeURIComponent(`
export async function resolve(specifier, context, next) {
  if (specifier.startsWith('./') && !/\\.[a-z]+$/.test(specifier)) specifier += '.ts'
  return next(specifier, context)
}`))
const { SEARCH_PHRASE, templateTitle, templateHeading, templateDescription, pptTopic } = await import('./template-seo.ts')

const ids = Object.keys(SEARCH_PHRASE)
const mk = (id, over = {}) => ({ id, name: 'Style', premium: false, tagline: 'A tagline', category: id.split('-')[0], ...over })

test('every search phrase belongs to one template only', () => {
  const seen = new Map()
  for (const id of ids) {
    const p = SEARCH_PHRASE[id].toLowerCase()
    assert.ok(!seen.has(p), `"${SEARCH_PHRASE[id]}" is used by ${seen.get(p)} and ${id}`)
    seen.set(p, id)
  }
})

test('the seven re-pointed templates carry their new phrase', () => {
  assert.deepEqual(
    ['pitch-seedling', 'pitch-raise', 'strategy-annual-review', 'strategy-keystone', 'strategy-horizon-plan', 'tech-circuit', 'sales-proposal-brief'].map(id => SEARCH_PHRASE[id]),
    ['Startup Pitch Deck', 'Investor Pitch Deck', 'Annual Report and Review', 'Business Strategy Plan', 'Strategic Plan', 'Technical Presentation', 'Project Proposal'],
  )
})

test('pptTopic drops a trailing "Presentation" and nothing else', () => {
  assert.equal(pptTopic('Business Plan Presentation'), 'Business Plan')
  assert.equal(pptTopic('Presentation Skills'), 'Presentation Skills')
  assert.equal(pptTopic('Seed Round Pitch Deck'), 'Seed Round Pitch Deck')
})

test('every title is within 47 characters, says PPT where it fits, and never doubles the word', () => {
  let withPpt = 0
  for (const id of ids) {
    for (const over of [{}, { premium: true }, { freeDownload: true }]) {
      const t = templateTitle(mk(id, over), 'Category')
      assert.ok(t.length <= 47, `${id}: "${t}" is ${t.length} characters`)
      assert.ok(!/Presentation PPT|PPT PPT/i.test(t), `${id}: "${t}"`)
      if (!over.premium && !over.freeDownload && /\bPPT\b/.test(t)) withPpt++
    }
  }
  assert.ok(withPpt / ids.length > 0.8, `only ${withPpt} of ${ids.length} titles say PPT`)
})

test('a one-word topic keeps "Presentation" instead of becoming "Technical PPT"', () => {
  assert.equal(templateTitle(mk('tech-circuit', { freeDownload: true }), 'C'), 'Free Technical Presentation Template Download')
  assert.equal(templateTitle(mk('education-thesis-ready'), 'C'), 'Free Thesis Presentation Template')
  assert.equal(templateTitle(mk('strategy-business-plan'), 'C'), 'Free Business Plan PPT Template')
})

test('"Free" only on a free template, "Download" only on a free download', () => {
  for (const id of ids) {
    assert.ok(!/\bFree\b/.test(templateTitle(mk(id, { premium: true }), 'C')), id)
    assert.ok(!/Download/.test(templateTitle(mk(id), 'C')), id)
    assert.ok(!/Download/.test(templateTitle(mk(id, { premium: true }), 'C')), id)
  }
})

test('a style-named template keeps its name and adds the category phrase', () => {
  const t = templateTitle({ id: 'x-style', name: 'Orbit', premium: false, tagline: 't', category: 'pitch' }, 'Pitch')
  assert.match(t, /^Free Orbit/)
  assert.match(t, /Template$/)
  assert.ok(t.length <= 47)
})

test('the descriptions fit and never promise Google Slides or "no watermark"', () => {
  for (const id of ids) {
    for (const over of [{}, { premium: true }, { freeDownload: true }]) {
      const d = templateDescription(mk(id, over), ['title', 'content', 'chart', 'closing'])
      assert.ok(d && d.length <= 158, `${id}: ${d && d.length}`)
      assert.ok(!/google slides|no watermark/i.test(d), `${id}: ${d}`)
      if (over.premium) assert.ok(!/^Free\b/.test(d), id)
    }
  }
  assert.match(templateDescription(mk('pitch-seedling', { freeDownload: true }), ['title', 'content']), /PowerPoint file, without sign-up or login/)
})

test('the heading is unchanged in spirit: topic led, no PPT stuffing', () => {
  for (const id of ids) assert.ok(!/PPT PPT/.test(templateHeading(mk(id))), id)
})
