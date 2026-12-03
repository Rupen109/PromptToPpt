import { describe, expect, it } from 'vitest'
import { endRun, runConfig, startRun, stopRun, StopError } from './runs.ts'
import { ASSIST_LIMITS } from '@prompttoppt/validation'

/** pass C: one abort signal per assistant request, for the person's Stop and the deadline; a request is stopped only before its answer is committed */
describe('assistant runs: Stop and the deadline', () => {
  it('Stop aborts the signal; the answer is then never committed, and a second Stop says the same', () => {
    const r = startRun('u1', 'req-stop-1')
    expect(stopRun('u1', 'req-stop-1')).toBe('stopping')
    expect(r.signal.aborted).toBe(true)
    expect(r.signal.reason).toBeInstanceOf(StopError)
    expect(r.stopped).toBe('person')
    expect(r.commit()).toBe(false)
    expect(stopRun('u1', 'req-stop-1')).toBe('stopping')
    expect(endRun('u1', 'req-stop-1')).toMatchObject({ stopped: 'person' })
  })

  it('a Stop after the answer was committed is told "finished" and aborts nothing; after it ended too', () => {
    const r = startRun('u1', 'req-late-1')
    expect(r.commit()).toBe(true)
    expect(stopRun('u1', 'req-late-1')).toBe('finished')
    expect(r.signal.aborted).toBe(false)
    endRun('u1', 'req-late-1')
    expect(stopRun('u1', 'req-late-1')).toBe('finished')
  })

  it('only the person who sent it can stop it; an id never sent is unknown', () => {
    const r = startRun('u1', 'req-own-1')
    expect(stopRun('u2', 'req-own-1')).toBe('unknown')
    expect(r.signal.aborted).toBe(false)
    expect(stopRun('u1', 'req-never-sent')).toBe('unknown')
    endRun('u1', 'req-own-1')
  })

  it('the deadline aborts a request that is still running, the same way; a committed one is never aborted by it', async () => {
    const slow = startRun('u1', 'req-dl-1', 30)
    const quick = startRun('u1', 'req-dl-2', 30)
    expect(quick.commit()).toBe(true)
    await new Promise((res) => setTimeout(res, 60))
    expect(slow.signal.aborted).toBe(true)
    expect(slow.stopped).toBe('deadline')
    expect(slow.commit()).toBe(false)
    expect(quick.signal.aborted).toBe(false)
    endRun('u1', 'req-dl-1'); endRun('u1', 'req-dl-2')
  })

  it('one deadline, shared with the browser (which waits a margin longer, then asks by id)', () => {
    expect(runConfig.deadlineMs).toBe(ASSIST_LIMITS.deadlineMs)
    expect(ASSIST_LIMITS.answerMarginMs).toBeGreaterThan(0)
  })
})
