// Plain Node test runner: `pnpm --filter @prompttoppt/web test`
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clusterGraphics } from './pdf-graphics-core.ts'

const PW = 960, PH = 540
const bar = (i, h) => ({ x: 100 + i * 60, y: 400 - h, w: 50, h })

test('bars, grid lines and an axis that touch make ONE object; the lone panel at the page edge and a row of tiny dots do not', () => {
  const bars = [bar(0, 200), bar(1, 150), bar(2, 100), bar(3, 60)]
  const grid = [{ x: 90, y: 200, w: 220, h: 1 }, { x: 90, y: 300, w: 220, h: 1 }]
  const panel = { x: 900, y: 0, w: 60, h: 540 } // runs off the page: furniture
  const dots = [0, 1, 2, 3].map((i) => ({ x: 800 + i * 14, y: 60, w: 10, h: 10 })) // four dots: too small to be an object
  const out = clusterGraphics([...bars, ...grid, panel, ...dots], PW, PH)
  assert.equal(out.length, 1)
  assert.ok(out[0].x <= 100 && out[0].x + out[0].w >= 310 && out[0].y <= 200 && out[0].y + out[0].h >= 399)
})

test('the page colour (a shape as big as the page) is never an object, and a lone card stays part of the background', () => {
  const page = { x: 0, y: 0, w: PW, h: PH }
  const card = { x: 100, y: 100, w: 400, h: 200 }
  assert.deepEqual(clusterGraphics([page, card], PW, PH), [])
})

test('two charts far apart are two objects, sorted top to bottom', () => {
  const a = [0, 1, 2].map((i) => ({ x: 60 + i * 50, y: 300, w: 40, h: 100 }))
  const b = [0, 1, 2].map((i) => ({ x: 560 + i * 50, y: 80, w: 40, h: 120 }))
  const out = clusterGraphics([...a, ...b], PW, PH)
  assert.equal(out.length, 2)
  assert.ok(out[0].y < out[1].y)
})
