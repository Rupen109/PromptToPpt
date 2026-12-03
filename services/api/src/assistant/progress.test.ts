import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { KNOWN_STAGE_WORDS, keptSteps, pastOf, timing } from './progress.ts'

/** every file that reports a stage of an assistant request */
const SOURCES = [...readdirSync(join(__dirname, 'capabilities')).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts')).map((f) => join(__dirname, 'capabilities', f)), join(__dirname, 'pipeline.ts'), join(__dirname, '../routes/presentations.ts')]

describe('progress steps kept on the answer (pass C)', () => {
  it('a stage said while it runs is kept in the past, each once, in order', () => {
    const at = 0
    expect(keptSteps([{ text: 'Reading your request', at }, { text: 'Reading your request', at }, { text: 'Rewriting 3 slides', done: 0, total: 2, at }, { text: 'Rewriting 3 slides', done: 1, total: 2, at }, { text: 'Retrying what the first try missed', at }]))
      .toEqual(['Read your request', 'Rewrote 3 slides', 'Retried what the first try missed'])
    expect(pastOf('Working on change 2 of 3: duplicate slide 2')).toBe('Worked on change 2 of 3: duplicate slide 2')
    // a task's "Working on" is kept only when the task said nothing more exact itself
    expect(keptSteps([{ text: 'Reading your request', at }, { text: 'Working on: shorten slide 2', at }, { text: 'Rewriting 1 slide', at }])).toEqual(['Read your request', 'Rewrote 1 slide'])
    expect(keptSteps([{ text: 'Reading your request', at }, { text: 'Working on: duplicate slide 2', at }])).toEqual(['Read your request', 'Worked on: duplicate slide 2'])
    expect(keptSteps([{ text: 'Working on change 1 of 2: delete slide 3', at }, { text: 'Working on change 2 of 2: duplicate slide 2', at }])).toEqual(['Worked on change 1 of 2: delete slide 3', 'Worked on change 2 of 2: duplicate slide 2'])
    expect(pastOf('Something else')).toBe('Something else')
  })

  it('EVERY stage text the code reports starts with a word that has a past form (so no step reads "Rewriting" on a finished answer)', () => {
    const firsts = new Set<string>()
    for (const f of SOURCES) {
      const src = readFileSync(f, 'utf8')
      // progress?.('…'), progress?.(`…`), .stage('…') and the ternaries inside them: every quoted string that starts such a call or a branch of it
      for (const m of src.matchAll(/(?:progress\?\.\(|\.stage\()([^\n]*)/g)) {
        const call = m[1]!.split(/\)\s*(?:$|[;}])/)[0]!
        for (const q of call.matchAll(/(?:^|[(?:]\s*)[`'"]([A-Z][a-z]+)/g)) firsts.add(q[1]!)
      }
    }
    expect(firsts.size).toBeGreaterThan(5)
    expect([...firsts].filter((w) => !KNOWN_STAGE_WORDS.includes(w))).toEqual([])
  })

  it('one log line per request: the total and the time per stage, a stage named by its first word only (the person\'s words are never logged)', () => {
    expect(timing([{ text: 'Reading your request', at: 1000 }, { text: 'Working on make it sound like Acme Corp (slide 2)', at: 2500 }, { text: 'Rewriting 2 slides', at: 3000 }, { text: 'Rewriting 2 slides', done: 1, at: 4000 }], 0, 6000))
      .toEqual({ totalMs: 6000, stages: [{ stage: 'Reading', ms: 1500 }, { stage: 'Working', ms: 500 }, { stage: 'Rewriting', ms: 3000 }] })
  })
})
