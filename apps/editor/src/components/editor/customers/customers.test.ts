import { unzipSync } from 'fflate'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '@prompttoppt/api-client'
import { inZips, makeFiles, uniqueNames, zipOf } from './batch'
import { csvOf } from '@/lib/csv'
import { nameColumnOf, sampleList } from './list'

const file = (n: string) => ({ blob: new Blob([n]), filename: `${n}.pptx` })
const run = (ids: string[], get: (id: string) => Promise<ReturnType<typeof file>>, more: Partial<Parameters<typeof makeFiles>[2]> = {}) => makeFiles(ids, get, { signal: new AbortController().signal, onDone: () => {}, waitMs: 1, ...more })

describe('a file for every customer', () => {
  it('two at a time, with progress', async () => {
    let now = 0, most = 0
    const onDone = vi.fn()
    const r = await run(['a', 'b', 'c', 'd', 'e'], async (id) => { most = Math.max(most, ++now); await new Promise((x) => setTimeout(x, 2)); now--; return file(id) }, { onDone })
    expect(most).toBe(2); expect(r.files.size).toBe(5); expect(onDone).toHaveBeenLastCalledWith(5, 5)
  })
  it('a busy server is asked again; a file that cannot be made is named and the others go on', async () => {
    let busy = 2
    const r = await run(['a', 'b', 'c'], async (id) => {
      if (id === 'a' && busy-- > 0) throw new ApiError(429, 'RATE_LIMITED', 'Slow down')
      if (id === 'b') throw new ApiError(500, 'EXPORT_FAILED', 'Export failed.')
      return file(id)
    })
    expect([...r.files.keys()].sort()).toEqual(['a', 'c']); expect(r.failed).toEqual([{ id: 'b', why: 'Export failed.' }])
  })
  it('an answer that would be the same for everyone ends it', async () => {
    const get = vi.fn(async () => { throw new ApiError(403, 'UPGRADE_REQUIRED', 'Gold') })
    await expect(run(['a', 'b', 'c', 'd', 'e'], get, { fatal: () => true })).rejects.toThrow('Gold')
    expect(get.mock.calls.length).toBeLessThanOrEqual(2)
  })
  it('stopped: keeps what is made', async () => {
    const stop = new AbortController()
    const r = await run(['a', 'b', 'c', 'd', 'e', 'f'], async (id) => { if (id === 'b') stop.abort(); return file(id) }, { signal: stop.signal })
    expect(r.stopped).toBe(true); expect(r.files.size).toBeLessThan(6); expect(r.files.has('a')).toBe(true)
  })
  it('one zip, no file over another; big ones are split', async () => {
    expect(uniqueNames(['Acme.pptx', 'ACME.pptx', 'Acme (2).pptx', 'B'])).toEqual(['Acme.pptx', 'ACME (2).pptx', 'Acme (2) (2).pptx', 'B'])
    expect(Object.keys(unzipSync(new Uint8Array(await (await zipOf([file('é'), file('é')])).arrayBuffer())))).toEqual(['é.pptx', 'é (2).pptx'])
    expect(inZips([5, 5, 5, 20].map((size) => ({ blob: { size } })), 10).map((z) => z.length)).toEqual([2, 1, 1])
  })
})
describe('the list', () => {
  it('finds the column that names the customer', () => {
    expect([['Id', 'First name', 'Company'], ['Customer ID', 'Full Name'], ['Client name', 'City'], ['X', 'Y']].map(nameColumnOf)).toEqual(['Company', 'Full Name', 'Client name', 'X'])
  })
  it('CSV: quotes, languages, and no cell that runs as a formula', () => {
    expect(csvOf([['a,b', 'c"d', '=HYPERLINK(1)', '-5', '+91 98']])).toBe('\ufeff"a,b","c""d",\'=HYPERLINK(1),-5,+91 98\r\n')
    expect(sampleList([{ key: 'city', name: 'City', slides: [1] }])).toBe('\ufeffCity\r\nYour city\r\n')
  })
})
