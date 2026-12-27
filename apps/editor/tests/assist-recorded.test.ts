import { beforeEach, describe, expect, it } from 'vitest'
import { doc, resetIds, run, startDoc, type Run } from './assist-run'
import { modelSide, RECORD, storeOf } from './assist-model'
import { NINTH_LIST } from '../../../services/api/src/assistant/scenarios-ninth.ts'
import { useDoc } from '../src/editor/store'

/**
 * WHAT THE REAL MODEL MAKES OF THE PROMPTS (2026-12-24). The scripted scenarios prove our side with a given understanding; here the understanding, the operations and the words are the model's own,
 * asked ONCE and kept (packages/ai recorder.ts), then replayed for free: the same deck, pipeline, editor and checks (assist-run.ts), the same routes, limits and answer shapes as the chat (model-deps.ts).
 *   replay (the normal `pnpm test`): no key, no network. A scenario with no recording, or whose instructions to the model changed since, is SKIPPED and counted, never passed.
 *   RECORD=1 pnpm vitest run tests/assist-recorded.test.ts   asks the FREE Gemini keys only (never the paid one) for what is missing; when their daily quota is used up it stops, and the next run goes on.
 *   ONLY=reds,outline limits it to those ids.
 */
const only = (process.env['ONLY'] ?? '').split(',').filter(Boolean)

describe(`the real model on the ninth prompt list (${RECORD ? 'recording with the free keys' : 'replayed'})`, () => {
  beforeEach(resetIds)
  let usedUp = false
  for (const sc of NINTH_LIST.filter((s) => !only.length || only.includes(s.id.replace(/^n9-/, '')))) {
    it(`${sc.id}: "${sc.say}"`, async (t) => {
      if (usedUp) return t.skip('the free quota is used up for today')
      const store = storeOf(sc.id)
      const { side, missing } = modelSide(store)
      useDoc.getState().load(startDoc(sc), 1)
      const before = structuredClone(doc())
      let r: Run
      try { r = await run(sc, side) } catch (e) {
        if (missing.some((m) => /not_recorded/.test(m))) return t.skip('not recorded yet, or the instructions changed: run with RECORD=1')
        if (missing.some((m) => /RESOURCE_EXHAUSTED|resting|quota/i.test(m))) { usedUp = true; return t.skip('the free quota is used up for today') }
        throw e
      } finally { if (RECORD) store.save() }
      if (!RECORD && missing.some((m) => /not_recorded/.test(m))) return t.skip('partly recorded: run with RECORD=1')
      const x = sc.expect, told = `${r.outcome} | applied: ${r.applied.join(' / ')} | notes: ${r.notes.join(' / ')} | text: ${r.text.slice(0, 200)}${missing.length ? ` | failed calls: ${missing.join('; ').slice(0, 300)}` : ''}`
      expect(r.collateral, `changed what was not asked for: ${told}`).toEqual([])
      if (r.outcome === 'done' || r.outcome === 'partial') expect(r.changed, `said done, nothing changed: ${told}`).toBe(true)
      expect(r.outcome, told).toBe(x.outcome)
      if (x.check) expect(x.check(doc(), before), told).toBeNull()
    }, 240_000)
  }
})
