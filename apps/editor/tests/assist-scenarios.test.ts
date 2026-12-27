import { beforeEach, describe, expect, it } from 'vitest'
import { doc, resetIds, run, startDoc, type Run } from './assist-run'
import { META } from '../../../services/api/src/assistant/capabilities/meta.ts'
import { isReady } from '../../../services/api/src/assistant/registry.ts'
import { SCENARIOS, SCENARIO_CASES, SCENARIO_FAMILIES } from '../../../services/api/src/assistant/scenarios.ts'
import { FAMILIES } from '../../../services/api/src/assistant/understand.ts'
import { useDoc } from '../src/editor/store'

/**
 * Every scenario of the catalogue (assistant/scenarios.ts), end to end and offline: a PERFECT understanding goes through the real pipeline (resolve, admit, capabilities, validation), the
 * answer is assembled as the server does, applied with the editor's own commands as one transaction, verified on the document, and the message is composed from the verified results.
 * What is checked is the honesty rule itself: the message says "Done" only when the deck changed, "nothing" leaves the deck and its history untouched, notes say why.
 */
beforeEach(() => { resetIds() })

describe('the scenario catalogue, end to end through the real pipeline, editor commands, verifier and composer', () => {
  for (const sc of SCENARIO_CASES) {
    it(`${sc.cls.padEnd(11)} ${sc.id}: "${sc.say}"${sc.given ? ` (misread: ${sc.given.why})` : ''}`, async () => {
      useDoc.getState().load(startDoc(sc), 1)
      const startDeck = structuredClone(doc())
      const startJson = JSON.stringify(doc())
      const r = await run(sc)
      const x = sc.expect
      expect(r.outcome, `outcome (applied: ${r.applied.join(' | ')}; notes: ${r.notes.join(' | ')}; text: ${r.text.slice(0, 120)})`).toBe(x.outcome)
      for (const re of x.applied ?? []) expect(r.applied.some((a) => re.test(a)), `applied should match ${re}: ${r.applied.join(' | ')}`).toBe(true)
      for (const re of x.notes ?? []) expect(r.notes.some((a) => re.test(a)), `notes should match ${re}: ${r.notes.join(' | ')}`).toBe(true)
      for (const re of x.notNotes ?? []) expect(r.notes.filter((a) => re.test(a)), `no note may match ${re}`).toEqual([])
      for (const re of x.text ?? []) expect(re.test(r.text), `text should match ${re}: ${r.text}`).toBe(true)
      for (const re of x.notText ?? []) expect(re.test(r.text), `text must not match ${re}`).toBe(false)
      if (x.check) expect(x.check(doc(), startDeck), `the deck (applied: ${r.applied.join(' | ')}; notes: ${r.notes.join(' | ')})`).toBeNull()
      if (x.noWriting) expect(r.writes, 'the model was asked to write although nothing could be done').toBe(0)
      // a partly blocked request was asked about FIRST, with the reasons, before anything changed (owner rule 2026-11-21: ask first)
      if (sc.proceed) { expect(r.asked, 'a partly blocked request must ask "do the rest?" first').toMatch(/but not on slides? .+\(.+\)\. Nothing was changed yet\. Shall I do the rest\?$/) }
      // the honesty rule itself
      expect(r.collateral, 'nothing that was not asked for may change (R6)').toEqual([])
      if (x.outcome === 'nothing' || x.outcome === 'already' || x.outcome === 'answer' || x.outcome === 'info' || x.outcome === 'ask') {
        expect(r.applied, 'nothing was done, so nothing may be ticked').toEqual([])
        if (!sc.prior && !sc.between) expect(JSON.stringify(doc()), 'the deck must be untouched').toBe(startJson)
      }
      if (x.outcome === 'done' || x.outcome === 'partial') { expect(r.changed, 'a "Done" must mean the deck really changed').toBe(true); expect(r.historyAdded, 'one undo step for the whole request').toBe(1) }
    })
  }

  it('C36: "replace this image with a better one" leaves ONE picture, the same object in the same frame, now showing the new photo', async () => {
    const sc = SCENARIOS.find((s) => s.id === 'picture-replace-selected-with-photo')!
    useDoc.getState().load(startDoc(sc), 1)
    const before = doc().slides[0]!.elements.find((e) => e.id === 'pic')!
    await run(sc)
    const pics = doc().slides[0]!.elements.filter((e) => e.type === 'image' && !e.decorative)
    expect(pics.map((e) => e.id)).toEqual(['pic'])
    expect(pics[0]).toMatchObject({ src: 'https://x.test/better.jpg', x: before.x, y: before.y, width: before.width, height: before.height })
  })

  it('undo then redo of a whole multi-change request moves the deck back and forth exactly (one history step)', async () => {
    const sc = SCENARIOS.find((s) => s.id === 'multi-step')!
    useDoc.getState().load(startDoc(sc), 1)
    const start = JSON.stringify(doc())
    await run(sc)
    const done = JSON.stringify(doc())
    expect(done).not.toBe(start)
    useDoc.getState().undo()
    expect(JSON.stringify(doc())).toBe(start)
    useDoc.getState().redo()
    expect(JSON.stringify(doc())).toBe(done)
  })
})

describe('the registry cannot promise what is not proven', () => {
  it('every capability family is declared, and every one declared ready is covered by a success (or undo) scenario and names what verifies it', () => {
    for (const f of FAMILIES) {
      expect(META[f], `${f} has no metadata`).toBeDefined()
      if (META[f].ready) {
        expect(SCENARIO_FAMILIES.has(f), `${f} is declared ready but no scenario covers it`).toBe(true)
        if (!META[f].changesNothing) expect(META[f].verifiedBy.length, `${f} names no verifier`).toBeGreaterThan(0) // (a family that never changes the deck has nothing on it to verify: the person's click is the confirmation)
        expect(isReady(f)).toBe(true)
      }
    }
  })
  it('the catalogue exercises every outcome class the owner asked for', () => {
    const classes = new Set(SCENARIOS.map((s) => s.cls))
    for (const c of ['success', 'partial', 'already', 'locked', 'missing', 'failed', 'unsupported', 'plan', 'template', 'flag', 'owner', 'multi', 'undo', 'discovery'] as const) expect(classes.has(c), `no ${c} scenario`).toBe(true)
  })
})

/**
 * The honesty PROPERTY (section 3.7b of docs/AI_EDIT_HONESTY_AND_SCENARIOS.md): whatever state the deck is in, no answer may claim a change that did not happen or change what it did not name.
 * Every scenario runs on decks that are randomly made worse (slides locked, objects missing, slides hand-edited), from a fixed seed so a failure can be replayed. The expected outcome of a scenario no longer
 * holds on such a deck, so only the rules that must ALWAYS hold are checked.
 */
const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const SEEDS = [1, 2, 3, 4, 5, 6]
describe('honesty property: random locks, missing objects and hand-edited slides never produce a false claim or a stray change', () => {
  for (const seed of SEEDS) {
    it(`seed ${seed}: every scenario and misreading (${SCENARIO_CASES.length})`, async () => {
      const bad: string[] = []
      for (const sc of SCENARIO_CASES) {
        const r0 = rng(seed * 1000 + SCENARIO_CASES.indexOf(sc))
        resetIds()
        const d = startDoc(sc)
        // make the deck worse, at random
        for (const s of d.slides) { if (r0() < 0.18) s.locked = true; else if (r0() < 0.12) s.manual = true }
        if (r0() < 0.4) { const s = d.slides[Math.floor(r0() * d.slides.length)]!; if (s.elements.length > 1) s.elements.splice(Math.floor(r0() * s.elements.length), 1) }
        useDoc.getState().load(d, 1)
        const startJson = JSON.stringify(doc())
        let r: Run
        try { r = await run(sc) } catch (e) { bad.push(`${sc.id}: threw ${(e as Error).message.slice(0, 120)}`); continue }
        if (r.collateral.length) bad.push(`${sc.id}: slides ${r.collateral.join(',')} changed without being named`)
        if (r.applied.length && !r.changed && r.outcome !== 'kit' && r.outcome !== 'answer') bad.push(`${sc.id}: ticked ${r.applied.length} change(s) but the deck did not change`)
        if ((r.outcome === 'done' || r.outcome === 'partial') && !r.changed) bad.push(`${sc.id}: said ${r.outcome} but nothing changed`)
        if ((r.outcome === 'done' || r.outcome === 'partial') && !sc.prior && !sc.between && r.historyAdded !== 1) bad.push(`${sc.id}: ${r.historyAdded} undo steps for one request`)
        if (['nothing', 'already', 'answer', 'info', 'ask'].includes(r.outcome) && !sc.prior && !sc.between) {
          if (r.applied.length) bad.push(`${sc.id}: ticked changes although the outcome was ${r.outcome}`)
          if (JSON.stringify(doc()) !== startJson) bad.push(`${sc.id}: the deck changed although the outcome was ${r.outcome}`)
        }
      }
      expect(bad, bad.join('\n')).toEqual([])
    }, 120_000)
  }
})
